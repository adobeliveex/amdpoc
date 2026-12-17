# AEM Form block: proof of concept

The opt-in AEM Form block uses Universal Editor child components instead of a
separate form JSON file. The existing Form block is unchanged. The backend
servlet and validation run in the `common-ui` AEM bundle.

For the proposed shared gateway, protected action authoring and publication
design, see [ARCHITECTURE.md](./ARCHITECTURE.md). Except for the limited native
action selection described below, these capabilities are not implemented.

## Authoring

1. Add **AEM Form (Proof of Concept)** to a page section. Enter the same-origin
   HTTPS submit URL, such as `/forms/contact.submit.json`. To send a form path
   in the request, enter the published form's AEM resource path in **Published
   AEM form path**. This is a manual PoC setting, not an automatically generated
   locator.
2. Inside the form, add **Text Field**, **Email Field** or **Text Area**
   components. For each, enter a unique field name and label, select Required
   if applicable, and select a supported validation. Email fields must use
   Email validation. For example:

   | Component | Field name | Label | Required | Validation |
   | --- | --- | --- | --- | --- |
   | Text Field | `name` | Name | Yes | Alphanumeric |
   | Email Field | `email` | Email | Yes | Email |

3. In the **AEM Form** properties, optionally select **Form action** and enter
   its approved profile ID in the corresponding conditional field. Profile
   IDs must start with a letter and contain only letters, digits, hyphens or
   underscores, up to 64 characters. They are public identifiers: do not
   enter recipients, connection details, secrets or other private settings.
   The backend must explicitly authorize the profile as described below.
   Only Send Email is implemented; other choices are authoring placeholders
   and their submissions are rejected.
4. Add exactly one **Form reCAPTCHA** component. Enter the public reCAPTCHA
   Enterprise score-based site key and an action such as `contact`. The key
   must match the backend reCAPTCHA configuration.
5. Add exactly one **Form Submit** component and enter its button label.
6. Publish the page. The form filter permits the field components only inside
   the form container in Universal Editor. Server-side validation remains
   mandatory: editor filters are not a security boundary.

In Universal Editor, fields remain visible while their properties are
incomplete. The editor displays a non-submitting preview; test submissions
outside the editor after completing the configuration.

The block renders these authored components and submits field values and a
fresh reCAPTCHA token. It displays field and general errors. Supported field
validations are required, email and the existing alphanumeric rule; the latter
also permits certain punctuation and whitespace. Only the email action is
implemented in the backend prototype.

## Backend configuration

Create and publish an opt-in `eds-poc` resource on the backend, as documented
in the `common-ui` `eds-poc/README.md`. For a single form, configure
`editorFormPath` to its exact published resource path. If the browser supplies
`formPath`, it must match that fixed path.

For a form with an action selection, also set `approvedActionProfile`
on the trusted backend resource to the same email profile ID. The backend
requires an exact `editorFormPath`, the approved profile and the Send Email
action before sending email. The ID is only an authorization binding: the
actual email settings remain on the backend resource. Missing, mismatched,
duplicate, unsupported or shared-root-only action selections fail closed.
To require action selection for a fixed form, configure
`approvedActionProfile` even before an action is selected. Existing forms
without either the selection or that backend property retain the legacy PoC
behavior. The earlier **Form Action (Legacy)** child remains supported for
existing forms; do not configure both a parent action and a child action.

Alternatively, explicitly configure `editorFormRoot` to accept a submitted
`formPath` beneath that root. **This grants every readable form under the root
access to the same configured email action.** The PoC does not implement
per-form action authorization: do not use this mode where different forms
require different action permissions or recipients. A path is an untrusted
locator, not proof of authorization.

The gateway walks supported children without a query and takes the reCAPTCHA
action from the authored reCAPTCHA component. The backend configuration retains
the private email action settings; do not put recipients or secrets in the block.

For example, the backend resource can be configured as follows (paths are
illustrative, not automatically created):

```text
/content/example/form-config/contact
  sling:resourceType = common-ui/components/form/eds-poc
  edsPocEnabled = true (Boolean)
  editorFormPath = /content/example/contact/jcr:content/root/section/form
  approvedActionProfile = contact
  recaptchaHostname = www.example.test
  subject = Contact request
  mailto = [approved recipient] (String array)
  from = approved sender address
```

For shared-root testing, replace `editorFormPath` with
`editorFormRoot = /content/example` and submit the exact block resource path as
`formPath`. The submitted path must be a strict descendant of the configured
root. The block resource path is not the page, the EDS URL, or the backend
configuration resource.

The backend supports bounded traversal of explicitly marked PoC layout and
column resources (`aem-form-layout` / `aem-form-column`, both using the
Franklin block-item resource type). Unknown components are rejected. This
contract has only been tested with mocked resources: **the EDS block does not
yet author or render nested columns**, and compatibility with real Universal
Editor resources has not been verified. Standard EDS Columns blocks support
default content, not arbitrary form field blocks; do not assume they produce
this PoC structure.

The configured backend resource and the published form definition must both
be readable to the request's AEM resource resolver. The published definition
must be the same revision rendered by EDS; this prototype does not implement
revision checks or synchronization.

## Testing when EDS and the backend are in different environments

1. Deploy the EDS code and the AEM bundle and component to test environments.
   Author and publish a test form. The EDS project uses an AEM authoring source
   that may be separate from the on-premises backend.
2. Arrange an approved, secure publication or synchronization process that
   makes the exact authored Form block and its children available at the form
   path on the on-prem AEM publish instance. **This process is not
   implemented here.** Confirm the backend sees the intended revision.
3. Configure an infrastructure-owned HTTPS route on the EDS site's origin to
   the backend resource's `.submit.json` URL. The block rejects cross-origin
   URLs. This route, its availability on the chosen EDS/CDN setup, origin
   isolation, CSRF, authentication, and authorization must be verified by the
   deployment team. Do not expose unrestricted AEM repository paths.
4. Configure the backend reCAPTCHA service, the real EDS hostname, and its mail
   service. Allow the reCAPTCHA SDK in the site's CSP and consent policy.
5. Submit a valid form and confirm one email action in AEM. Submit missing and
   invalid values, an unknown field, and a bad CAPTCHA token; confirm the
   action does not run. Browser validation may prevent some invalid requests,
   so use an authorized test client to exercise server checks independently.
   Also test unavailable or stale published definitions, network failures,
   authenticated and anonymous access as applicable, and duplicate requests.

This is not production-ready. No publication bridge, revision check, action
adapters, identity authorization, distributed rate limiting, idempotency, or
CSRF integration is implemented. Conditional authoring, Universal Editor
serialization and cross-environment end-to-end behavior require validation
against the actual deployment.
