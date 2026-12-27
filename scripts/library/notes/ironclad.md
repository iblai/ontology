# Ironclad

Verified: sources

## What the customer provides

- **The environment's API address:** `https://ironcladapp.com/public/api/v1` (most customers), `https://eu1.ironcladapp.com/public/api/v1` (EU) or `https://demo.ironcladapp.com/public/api/v1` (demo), the three servers in the OpenAPI document. A separately purchased sandbox may have its own address (authentication page).
- **An OAuth client app.** Company Settings > API > Create new app; the API tab shows only if the instance has the API add-on. Ironclad shows the client ID and secret once. In the app's details, allow the **Client Credentials** grant and the resource scopes the definition asks for. Apps exist per environment and cannot be moved between them. Source: https://developer.ironcladapp.com/reference/register-oauth-client
- **The email of the Ironclad user the agent acts as**, entered as the second key (`x-as-user-email`). Every call is scoped to that user's permissions and the records they can see.

## How sign-in works

- **Client credentials**, which the host supports: `POST https://ironcladapp.com/oauth/token` with `grant_type=client_credentials`, `scope`, and the client ID and secret, which "can be optionally included in the Authorization header prepended with the "Basic" keyword". Tokens last 6 hours; there is no refresh token. Source: https://developer.ironcladapp.com/reference/client-credentials-grant . The definition's `tokenUrl` is `/oauth/token`, on the base URL's origin, so EU and demo work too; `clientAuth` is `basic`.
- **The scope** asked for is the space-separated list of the tools' scopes, each taken from the operation's "OAuth Scope required" line: `public.records.readRecords public.records.readSchemas public.workflows.readWorkflows public.workflows.readSchemas public.workflows.readApprovals public.workflows.readParticipants public.workflows.readComments public.workflows.readDocuments public.workflows.createComments public.obligations.readObligations public.entities.readEntities`. Ironclad says requested scopes must be equal to or a subset of the app's registered scopes.
- **The acting user.** "Requests made with access tokens resulting from the client credentials grant must be made with either the `x-as-user-id` or `x-as-user-email` header" (https://developer.ironcladapp.com/reference/authenticate-a-request ). The host sends it as the OAuth sign-in's second header.
- Legacy access tokens are deprecated and "will be disabled in the near future" (https://developer.ironcladapp.com/reference/legacy-access-token ), so they were not used.
- Unauthenticated `GET /public/api/v1/records` on ironcladapp.com and `GET /public/api/v1/workflows` on demo.ironcladapp.com answered 401 `{"code":"UNAUTHORIZED","message":"invalid authentication token"}` (2026-12-26).

## Quirks

- **Token request encoding (uncertain).** Ironclad's OAuth OpenAPI document (https://developer.ironcladapp.com/openapi/ironclad-oauth-20-api.json ) lists only `application/json` for the token request body, and the client-credentials page says the parameters go "in JSON format" while printing them as `key=value` lines. The host sends the RFC 6749 form encoding (`application/x-www-form-urlencoded`). Whether Ironclad accepts the form was not tested; if it does not, the sign-in fails at the token step (see "Host support needed").
- **One write.** `add_workflow_comment` posts to a workflow's activity feed as the acting user. `<@email>` mentions a user.
- **Filters.** `list_records` and `list_workflows` take `filter` (Ironclad's filter expression), `search`, `lastUpdated`, `types`/`status`/`template`, and `page`/`pageSize`.
- Scopes are per endpoint; a tool whose scope is missing from the app answers an error for that tool only.

## What was verified and how

- **Source:** all 14 tools are cut from Ironclad's own OpenAPI document, https://developer.ironcladapp.com/openapi/ironclad-public-api.json , listed at https://developer.ironcladapp.com/openapi . (Ironclad's GitHub repository https://github.com/ironclad/openapi says it is deprecated and points to that address.) Each `says` was checked against the operation's description and response schema (record and workflow properties).
- Sign-in facts: the pages linked above, read through https://developer.ironcladapp.com/llms.txt.
- `node scripts/library.mjs ironclad --check` passes (14 endpoints).
- **Live:** only the unauthenticated 401s above. 0 of 14 tools returned data.

## Not verified

- That the token endpoint accepts a form-encoded body with a Basic header.
- Every tool's response with a real token.
- That `x-as-user-email` is accepted on every chosen endpoint (Ironclad says it is required with client-credentials tokens).

## Free test access

Ironclad runs a demo environment, https://demo.ironcladapp.com , with its own client apps, and mentions separately purchased sandbox instances. No page read offers a free developer account; API access needs the API add-on on an Ironclad instance.

## Host support needed

None if Ironclad accepts the form-encoded token request. If it does not, the host would need an option to send the token request as JSON (`{"grant_type": "client_credentials", "client_id", "client_secret", "scope"}`).
