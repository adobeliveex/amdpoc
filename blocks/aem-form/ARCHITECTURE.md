# EDS form validation architecture

How a form authored in Universal Editor is validated on the server and how its messages get back
under the fields. The block is in this folder; the gateway is in the `common-ui` AEM bundle
(`common-ui/docs/EDS_FORM_GATEWAY.md` in the `amd-aem` repository).

## Flow

```text
 Universal Editor (AEM Cloud author)
   author adds the form, fields and rules, publishes
        |
        v
 EDS  <site>/<page>  and  <site>/<page>.plain.html
        |                          ^
        | page + block             | (2) server-to-server read of the published
        v                          |     form, cached for a minute
 Browser: aem-form block           |
   (1) POST page, formId,          |
       values, reCAPTCHA token     |
        |                          |
        v                          |
 Form gateway on AEM  -------------+
   (3) each field -> validator registered for its field type
   (4) reCAPTCHA, only when every field is valid
   (5) action profile, only when everything passed
   (6) JSON: ok | field errors | error code
        |
        v
 Browser: each message under its field
```

## Decisions

1. **The published page is the form definition.** The form's fields live in the AEM Cloud author
   repository, which the backend AEM cannot read. Instead of copying content between the two,
   the gateway reads the published `.plain.html` from an EDS origin taken from its own
   configuration. The browser supplies only the page path and form ID, so it cannot change which
   rules apply. Only someone who can publish the page can.
2. **Field type replaces resource type.** On AEM Sites a field's `sling:resourceType` selects its
   validation servlet. Here all fields share one resource type, so the first cell of each row
   carries a field type and the gateway dispatches on it.
3. **The server is the only implementation of the rules.** The block does not repeat them. It
   asks the server to check a field when the visitor changes it and again on submit.
4. **Private settings stay on the backend.** Everything in a block is public HTML. The form
   carries an action profile ID; recipients and other settings are backend configuration, and a
   profile lists the pages that may use it.
5. **Fail closed.** If any part of a form cannot be validated, the form is unavailable.

## Block markup

As published (`.plain.html`), one row per `div`, one cell per inner `div`:

```text
aem-form
  contact                      form ID
  contact-sales                action profile ID
  Thanks.                      success message
  text      | firstName | First name | true  | roman | 40 | | | Enter your first name. |
  text      | email     | Email      | true  | email
  options   | topic     | Topic      | false | radio | sales=Sales, Other |
  lookup    | country   | Country    | true  | country |
  recaptcha | <site key> | contact
  submit    | Send
```

| Field type | Cells after the type |
| --- | --- |
| `text`, `textarea` | fieldName, label, required, constraint, maxLength, placeholder, help, requiredMessage, constraintMessage |
| `options` | fieldName, label, required, display, options, requiredMessage |
| `lookup` | fieldName, label, required, source, requiredMessage |
| `recaptcha` | siteKey, captchaAction |
| `submit` | label |

Empty properties are published as empty cells. A row authored before a property was added has
fewer cells; missing trailing cells are read as empty.

## Contract

Base URL: the `form-gateway` metadata, default `/bin/public/amd/eds/forms`.

```http
POST <base>/submit
Content-Type: application/json

{
  "page": "/en/contact-sales",
  "formId": "contact",
  "lang": "en",
  "data": { "firstName": "Åsa", "email": "asa@example", "topic": "sales,Other" },
  "captchaToken": "<token>"
}
```

`POST <base>/validate` takes the same body without `captchaToken` and with
`"fields": ["firstName"]`; it checks only those fields and never runs the action.
`GET <base>/lookup?source=country` returns `{"options":[{"value":"US","label":"United States"}]}`.

| HTTP | Body | Meaning |
| --- | --- | --- |
| 200 | `{"status":"ok"}` | Submitted, or the checked fields are valid |
| 422 | `{"status":"invalid","errors":[{"field":"email","code":"email","message":"…"}]}` | Field errors. An error without `field` concerns the whole form (`code: "captcha"`) |
| 400 | `{"status":"error","code":"INVALID_REQUEST","message":"…"}` | Malformed request |
| 403 | `ORIGIN_NOT_ALLOWED` | The site origin is not configured on the backend |
| 404 | `FORM_NOT_FOUND` | No published form with that ID on that page |
| 409 | `FORM_OUTDATED` | The page the visitor has no longer matches the published form |
| 502 | `ACTION_FAILED` | Validation passed but the action failed |
| 503 | `FORM_UNAVAILABLE` | The form cannot be fully validated, or the published page cannot be read |

`message` is translated by the backend using `lang`. Checkbox groups send their selected values
comma-separated. `page` is the path of the document that contains the form: the page, or the
fragment when the form is in a fragment.

## Not built

- Authenticated forms and the composite account fields (password, user profile, arena, sponsor
  profile).
- Actions other than send email.
- Duplicate-submission protection, and rate limiting in the gateway itself (expected at the CDN).
- Production routing: the CDN route, dispatcher rules and Referrer Filter settings are
  environment configuration outside both repositories.
