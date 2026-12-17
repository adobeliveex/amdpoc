# EDS form gateway architecture

## Status and scope

This document describes a proposed production architecture and an incremental
proof of concept. It is not a description of a completed implementation.

The current [AEM Form block](./README.md) supports text, email, text area,
reCAPTCHA and submit components. It sends a manually configured optional form
path to a resource-based AEM servlet. The servlet validates supported fields
and sends email using one backend configuration. Native Universal Editor action
selection provides conditional public profile-ID fields. For that selection,
the servlet permits only an exact fixed form path and matching backend-approved
email profile. The prototype does not provide automatic form identification,
a protected action-settings UI, a general per-form action registry, multiple
action handlers, revision checks, or a publication integration.

The design targets AEM Sites with Universal Editor and Edge Delivery Services
(EDS), without Adaptive Forms. It must handle forms on arbitrary pages and
multiple forms on a page. An AEM Cloud Publish tier, when available, hosts the
Java gateway. If the EDS environment has no Publish tier, the gateway requires
another suitable backend; the EDS runtime does not run AEM servlets.

## Architecture

```text
 Universal Editor              Author-only configuration
       |                       action selection and settings
       v                               |
 AEM Author: form + fields             v
       |                       protected configuration store
       +---------------+---------------+
                       v
              Publication integration
                |                 |
                v                 v
       EDS public projection   Trusted published definition
                |                 |
                v                 v
       Visitor's browser --> CDN / proxy --> Gateway on AEM Publish
                                             |       |
                                      identity     validation
                                             \       /
                                              v     v
                                           action handler
```

EDS delivers the public form. A shared gateway resolves trusted form and action
configuration, authorizes the request, validates the fields and CAPTCHA, and
then invokes the appropriate action handler. An action or its settings are
never selected from submitted values.

## Authoring experience

The author adds a form, fields and supported layout components in Universal
Editor. The action authoring UI should offer a selection and show only the
selected action's settings, for example:

| Action | Example action-specific settings |
| --- | --- |
| Send Email | Subject, sender, approved recipients |
| Database Store | Report type, optional notification settings |
| Registration | Approved registration type, group and email templates |
| Account management | Approved operation and applicable access policy |

The existing AEM form action dialogs are Granite UI dialogs. Universal
Editor's [conditional model fields](https://experienceleague.adobe.com/en/docs/experience-manager-cloud-service/content/implementing/universal-editor/customizing#conditionally-hide)
can reproduce show/hide behavior for non-sensitive fields, but a hidden field
is not a confidentiality boundary. Action settings must not be added to the
public EDS block model merely by hiding them.

The current native **AEM Form** properties let authors select an action and
enter a corresponding public profile ID. The earlier action child remains
available for existing forms, but configuring both is rejected. This does not
configure private action settings or implement the non-email actions. The
email PoC requires the backend's exact form path and matching
`approvedActionProfile`.

For private settings, use a protected authoring interface, potentially a
[Universal Editor extension](https://experienceleague.adobe.com/en/docs/experience-manager-cloud-service/content/implementing/universal-editor/extending),
backed by an author-only API and protected configuration store. An extension,
its author authentication, its deployment project and the supported
publication hooks must be established before implementation. The API must
authorize both action selection and changes to individual settings; hiding
options in the editor is not authorization. Policies such as approved email
recipients, permitted report types, registration groups and redirect targets
must be enforced server-side.

The selected authorization approach is dedicated, initially empty groups for
action configuration. Define action-specific privileges so permission to edit
email settings does not automatically permit account-management settings.
Assign membership only through the approved administration process. Existing
`xcq-author` and `xcq-email-authors` groups are present in the AEM repository,
but their checked-in group-node read ACLs do not establish permission to manage
these settings. The groups, protected store and action-specific ACLs are not
implemented by this PoC.

When an action changes, validate its required settings against that action's
schema. Do not retain or execute stale settings from a previously selected
action. The published EDS projection must not contain recipients, internal
configuration, credentials or other private action settings.

## Form identity and publication

Each form receives a generated opaque ID and each published version receives a
revision. Authors do not enter a repository path or submission URL per form.
The publication integration must:

1. Assign an ID when a form is created and retain it across moves.
2. Assign a new ID when a form is copied, without inheriting action authority.
3. Validate its fields, action and access policy before publishing.
4. Publish an immutable trusted revision and its protected action settings.
5. Publish the matching ID, revision and public fields to EDS.
6. Disable the form on unpublish or explicit revocation.

The backend maps the ID to the authoritative form definition directly, without
a repository query or one OSGi configuration per form. Multiple forms on a
page have separate IDs and settings. The browser need not send a JCR path. If
compatibility requires a path, it must be generated during publication and
checked against the trusted mapping; it is never authorization.

Do not derive an instance path from the page URL, DOM position, or
editor-only instrumentation. The actual supported mechanism for injecting
metadata into published EDS output is an open implementation dependency.
Publishing to EDS does not establish that the matching resource is available
on AEM Publish. The integration must explicitly make the trusted revision
available to the gateway.

Publication across EDS and the gateway is not inherently atomic. Stage the
trusted revision before activating it, and reject mismatched revisions with a
reload response. Decide explicitly how to recover if EDS publication fails
after activation. Immediate disable and revocation across gateway instances
require an appropriately consistent shared authority; local caches alone do
not guarantee it.

## Example request and response

The following routes and contract are proposed; the current PoC uses a
different resource-based `.submit.json` URL and payload.

```http
POST /api/forms/public/submit
Content-Type: application/json
```

```json
{
  "formId": "f_example",
  "revision": "r_42",
  "submissionId": "unique-id-for-this-attempt",
  "data": {
    "name": "Alex",
    "email": "alex@example.test"
  },
  "captchaToken": "<token>"
}
```

```json
{
  "success": false,
  "code": "VALIDATION_FAILED",
  "errors": {
    "email": "Please enter a valid email address."
  }
}
```

Success must mean the action completed, unless an explicitly documented
asynchronous contract returns a pending status. Use stable error codes for
invalid fields, authentication or authorization failure, stale revisions,
rate limiting and service failures. Do not expose private configuration,
downstream errors or account existence.

## Gateway processing

1. Accept requests only on the approved public or authenticated route. Apply
   request size and method restrictions and distributed rate limits.
2. Resolve the form ID through the trusted registry and check that the form is
   enabled and its submitted revision is active.
3. Authenticate where required, enforce the form's access policy and reject
   requests sent through the wrong route.
4. Read the authoritative field definition and validate missing as well as
   submitted fields. Reject unknown fields and unsupported configurations.
5. Verify CAPTCHA according to the trusted policy, including the expected
   hostname, action and score. Fail closed if verification is unavailable.
6. Resolve the action from the trusted configuration, then invoke its
   allowlisted handler with validated values and verified identity.
7. Return a result without leaking sensitive information.

The gateway must not accept action types, recipient addresses, database
targets, authorization policies or user identities from the request payload.
Each action handler also performs its own business and authorization checks.

## Layouts and submitted data

Layouts do not necessarily imply nested submitted values:

```text
form -> columns -> column -> name
                -> column -> email
```

For non-repeating layouts, `data` may be a flat map of unique field names.
Traverse the published definition recursively through explicitly supported
layout components; enforce limits on nesting, total components, fields,
request size and value length. Reject duplicate field names and unknown
components. Repeating groups, arrays, conditional fields and truly nested
values need a separate explicit schema and validation contract. Standard EDS
Columns must not be assumed to support form-field children without a
compatible authoring model and live verification.

## Authentication and action handlers

The proposed same-origin routes are:

```text
POST /api/forms/public/submit
POST /api/forms/protected/submit
```

The protected route may reuse the existing authentication infrastructure only
after confirming its Cloud deployment boundary. The existing AEM code reads
`USER_KEY` from a request header; it is trusted only if an approved proxy
authenticates the visitor, strips client-supplied identity headers, injects a
verified identity and prevents origin bypass. A cookie-based authenticated
flow requires CSRF protection. Public endpoints also need abuse controls.

Handlers for email, database storage, registration and account management
implement a shared interface and are selected using trusted configuration.
Refactor or adapt existing action business services; do not blindly invoke
legacy servlets with fabricated requests. Keep handlers in their owning
modules to avoid new dependency cycles. Legacy routes that remain accessible
must retain their own security controls.

## Infrastructure and operations

* Route only approved form paths and methods through the site origin to the
  gateway. Do not expose authoring or unrestricted repository paths.
* Verify CDN, Dispatcher, authentication, origin isolation, CSRF, TLS and CORS
  behavior in the target environment. Adobe documents
  [CDN routing to AEM Cloud](https://experienceleague.adobe.com/en/docs/experience-manager-cloud-service/content/implementing/content-delivery/cdn-configuring-traffic);
  actual configuration depends on the deployed topology.
* Use service identities with least privilege for protected definitions and
  action configuration. Store credentials in approved secret management.
* Use shared durable idempotency state for side-effecting submissions.
  Exactly-once execution cannot be assumed for external systems: reconcile
  uncertain outcomes instead of blindly retrying.
* Log correlation ID, form ID, action type and outcome, but not submitted
  values, passwords, CAPTCHA tokens, credentials or private configuration.
* Monitor validation failures, stale revisions, handler failures, CAPTCHA
  outages and abnormal request rates. Invalidate caches on publish/unpublish.

## Implementation and verification

1. Establish Cloud deployment, the authoring extension and publication hooks.
2. Implement protected action authoring, permissions and schema validation.
3. Implement form IDs, versioned publication and direct trusted lookup.
4. Implement gateway authorization, field validation and CAPTCHA.
5. Add and test each action adapter independently, starting with email and
   database store; add registration and account actions only with their
   required identity and business controls.
6. Configure routing, service access, CSRF, rate limits and secrets.
7. Test multiple forms, nested layouts, copies and moves, unpublish and
   revocation, stale versions, forged headers, cross-user access, duplicate
   requests, failures and real author-to-EDS-to-gateway publication.

No phase is production-ready solely because unit tests pass; the live
authoring, publication and deployment boundaries require end-to-end testing.
