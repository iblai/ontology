# How to connect ibl.ai to DocuSign eSignature

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves DocuSign eSignature as 13 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read DocuSign eSignature with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_envelopes` | `GET /v2.1/accounts/{accountId}/envelopes` | Lists envelopes whose status changed since from_date (required, ISO 8601); status narrows to e.g. sent,delivered,completed,declined,voided, and search_text is free text. |
| `get_envelope` | `GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}` | Returns one envelope: its status, subject, sender and the times it was sent, delivered and completed; include adds e.g. recipients,documents,custom_fields. |
| `list_recipients` | `GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/recipients` | Lists an envelope’s recipients and where each stands: sent, delivered, signed, declined, with times and any decline reason. |
| `list_documents` | `GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/documents` | Lists an envelope’s documents: their IDs, names and order. |
| `get_form_data` | `GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/form_data` | Returns the values recipients entered into an envelope’s fields. |
| `get_envelope_custom_fields` | `GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/custom_fields` | Returns an envelope’s custom fields: the sender’s own metadata, such as a contract or deal number. |
| `list_audit_events` | `GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/audit_events` | Lists an envelope’s history: who sent, viewed, signed or changed it, and when. |
| `list_templates` | `GET /v2.1/accounts/{accountId}/templates` | Lists the account’s templates; search_text matches a template’s name. |
| `get_template` | `GET /v2.1/accounts/{accountId}/templates/{templateId}` | Returns one template with its roles and documents. |
| `list_folders` | `GET /v2.1/accounts/{accountId}/folders` | Lists the account’s folders: inbox, sent items, drafts and the ones users made. |
| `list_users` | `GET /v2.1/accounts/{accountId}/users` | Lists the account’s users; email_substring matches part of an address. |
| `get_account` | `GET /v2.1/accounts/{accountId}` | Returns the account: its name, plan and envelope usage. |
| `create_envelope` | `POST /v2.1/accounts/{accountId}/envelopes` | Creates an envelope from a template; status created keeps it a draft, status sent emails it to the signers at once. Body: {"templateId", "templateRoles": [{"roleName", "name", "email"}], "emailSubject", "status": "created"}. |

In a deployment each tool's name starts with the system's, e.g. `docusign_list_envelopes`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 with a refresh token the server keeps and renews; token address `https://account.docusign.com/oauth/token`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: An integration key and its secret, a refresh token granted with the signature and extended scopes, and the account’s ID and base URI (the base_uri from /oauth/userinfo, plus /restapi).

## What the customer provides

- **An integration key (app) with a secret.** A DocuSign account administrator opens eSignature Settings, **Apps and Keys**, chooses **Add App and Integration Key**, adds a **secret key** and a **redirect URI**, and saves. Source: https://developers.docusign.com/platform/configure-app/
- **A refresh token from the Authorization Code grant**, granted by the DocuSign user the agent should act as, with the scopes `signature extended`:
  1. The user opens `https://account.docusign.com/oauth/auth?response_type=code&scope=signature%20extended&client_id=<integration key>&redirect_uri=<redirect URI>` and consents.
  2. The `code` DocuSign sends to the redirect URI is traded once for tokens: `POST https://account.docusign.com/oauth/token` with `Authorization: Basic base64(integration_key:secret)` and `grant_type=authorization_code&code=<code>`.
  3. The answer's `refresh_token` is what the customer hands over.
  - `extended` matters: with it each refresh token issued on renewal gets a full lifetime (typically about 30 days); without it the chain expires about 30 days after the first login.
  - Source: https://developers.docusign.com/platform/auth/confidential-authcode-get-token/
- **The account ID and base URI.** `GET https://account.docusign.com/oauth/userinfo` with the access token returns `accounts[]`, each with `account_id` and `base_uri`. The tool base URL is `base_uri` plus `/restapi`, e.g. `https://na3.docusign.net/restapi`; every tool takes the `account_id` as `accountId`. Same source.
- **Least privilege.** DocuSign scopes are not read-only: `signature` reaches the whole eSignature API with the consenting user's rights. Use a dedicated DocuSign user whose permission profile allows only what the agent should do (for example, no sending, if the customer does not want `create_envelope` used).

## How sign-in works

- **OAuth 2.0 refresh-token grant**, which the host supports:

  ```
  POST https://account.docusign.com/oauth/token
  Authorization: Basic base64(INTEGRATION_KEY:SECRET)
  Content-Type: application/x-www-form-urlencoded

  grant_type=refresh_token&refresh_token=<refresh token>
  ```

- The answer carries `access_token`, `expires_in` (the example shows 28800 seconds, 8 hours) and a **new** `refresh_token`; the host keeps the new one for next time.
- For the developer (demo) environment the token URL is `https://account-d.docusign.com/oauth/token` and base URIs are `https://demo.docusign.net/restapi`; the customer must change the definition's token URL.
- Sources: https://developers.docusign.com/platform/auth/confidential-authcode-get-token/ and https://developers.docusign.com/platform/auth/reference/obtain-access-token/

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **DocuSign eSignature** tile.
2. Enter the address, of the shape `https://na3.docusign.net/restapi` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "docusign",
    "baseUrl": "https://na3.docusign.net/restapi",
    "clientId": "…",
    "clientSecret": "${DOCUSIGN_SECRET}",
    "refreshToken": "${DOCUSIGN_REFRESH_TOKEN}"
  }
]
```

```bash
ONTOLOGY_URL=https://ontology.school.edu ONTOLOGY_PLATFORM=<platform> ONTOLOGY_TOKEN=<admin token> \
  node scripts/seed.mjs systems.json
```

It then shows under **Systems** beside every other system. More in [seeding systems](README.md#seeding-systems-into-a-deployment).

## Connect an agent on os.ibl.ai

Open the deployed server in the console and press **Attach** under **Connect**, pick the agent and the toolsets it may use, then ask the agent a question only this system can answer. The call shows under the server's **Activity** tab. Steps, and the same from the agent's own settings: [connecting agents](../guides/connect-agents.md).

## Quirks

- **Paging.** Lists take `count` and `start_position` (zero-based); `list_envelopes` allows `count` up to 1000 and returns `nextUri`. `from_date` is required on `list_envelopes` unless envelope or transaction IDs are given. Source: the parameter descriptions in the OpenAPI document.
- **Rate limits.** 3,000 API calls per hour per account by default (all integrations together), resetting on the hour; a burst cap of 500 calls per 30 seconds in production (200 in the developer environment); and **one status GET per envelope per 15 minutes** per app. Document downloads have their own small caps. Source: https://developers.docusign.com/docs/esign-rest-api/esign101/rules-and-limits/
- **Version** is in the path (`/v2.1/`). The OpenAPI document's version is `v2.1`.
- **Refresh-token expiry.** If no call is made for the refresh token's lifetime (about 30 days), it expires and the user must consent again. JWT Grant avoids this; see "Host support needed".

## What was verified and how

- **Every path and query parameter** comes from DocuSign's published OpenAPI (Swagger 2) document, https://raw.githubusercontent.com/docusign/OpenAPI-Specifications/master/esignature.rest.swagger-v2.1.json, read by `node scripts/library.mjs docusign --check`, which passes.
- **12 of 13 tools read.** `create_envelope` writes: with `status: "sent"` it emails signers. The task did not require eSignature to be read-only; remove that tool if the customer wants no writes.
- **Token requests, scopes, userinfo:** https://developers.docusign.com/platform/auth/confidential-authcode-get-token/
- **Refresh token lifetime and renewal:** https://developers.docusign.com/platform/auth/reference/obtain-access-token/
- **Limits:** https://developers.docusign.com/docs/esign-rest-api/esign101/rules-and-limits/
- **No live read was made.**

## Not verified

- **No live call.** The Apps and Keys steps are as the configure-app page names them; the page was not fetched for this note.
- **The example base URI** `na3.docusign.net` is illustrative; each account's comes from userinfo.

## Free test access

- **Free developer account** with a demo environment (envelopes there are not legally binding), sign-up at https://developers.docusign.com/ ("Create Developer Account"; the form is at https://go.docusign.com/o/sandbox/). Demo token host `account-d.docusign.com`, API host `demo.docusign.net`.

## Host support needed

- **Optional, for unattended use: JWT Grant.** DocuSign's recommended sign-in for a service acting as a user is the JWT Grant: the integration holds an RSA key pair, signs a JWT (`iss` integration key, `sub` user ID, `aud` `account.docusign.com`, `scope` `signature impersonation`) with RS256, and posts it as `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=<jwt>` to `/oauth/token`. It needs no refresh token and does not lapse after 30 days idle. The host does not support signing a JWT today, so this definition uses the refresh-token grant instead. Source: https://developers.docusign.com/platform/auth/jwt-get-token/ (not fetched for this note; the grant type is the one named on https://developers.docusign.com/platform/auth/reference/obtain-access-token/).

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/docusign/OpenAPI-Specifications/master/esignature.rest.swagger-v2.1.json (version v2.1)
