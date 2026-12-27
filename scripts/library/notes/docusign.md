# DocuSign eSignature

Verified: sources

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
