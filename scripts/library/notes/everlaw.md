# Everlaw

Verified: sources

## What the customer provides

- **The API address of the region** the organization is hosted in: `https://api.everlaw.com/v1` in the US (the OpenAPI document's server is `/v1` under the docs host https://api.everlaw.com/docs/ ). A UK host, https://api.everlaw.co.uk , serves the same docs; the other regions were not looked up.
- **An Everlaw API key.** Organization Admins view and manage keys on the API keys tab of the Organizations page. Each endpoint has its own permission and a key can call only the endpoints it was granted (e.g. `GetProjects`, `PostProjectSearch`, `GetProjectSearchResult`), so the key should get only the read permissions of the tools used. Source: the "Authentication" and "API Key Permissions" sections of the OpenAPI document's description, https://api.everlaw.com/docs/everlaw-openapi.yaml

## How sign-in works

One fixed header, which the host supports: `Authorization: Bearer everlaw-api.XXXX.YYYYYYYY` (OpenAPI document, "API Key Authentication", and its `ApiKeyAuth` security scheme). Unauthenticated calls to `/v1/status`, `/v1/me` and `/v1/projects` answered 403 `{"status":403,"title":"Not authorized."}` (2026-12-26).

Everlaw also supports OAuth2 (authorization code with PKCE, and client credentials for an organization service account: `POST https://<your-everlaw-domain>/oauth2/token`, `client_id` and `client_secret` in the body, no refresh token). Its discovery document at https://app.everlaw.com/.well-known/openid-configuration answered 200 and names `https://app.everlaw.com/oauth2/token` with `client_secret_post` and `client_secret_basic`. The host could use that grant, but it works only for organizations that have enabled OAuth2, so the definition uses the API key, which every organization can issue.

## Quirks

- **OAuth2-only endpoints were left out.** Deep Dive (`/deepDive/availableProjects`, `POST /projects/{projectId}/deepDive/questions`, `GET .../deepDive/questions/{id}`) and the homepage search list (`GET /projects/{projectId}/searches`) say API-key callers are rejected with 403. With the client-credentials sign-in they could be added.
- **Search is two steps.** `search_documents` (a POST that only reads, so it is in `ask`) returns counts and a search id; `get_search_results` pages the matching documents. Results may be stale if documents or the search change after the first page is read (operation description).
- **Search body.** `{"term": "...", "query": {...}}`, with terms such as `CONTENTS` (`{"value": "Cow"}` or `{"hasAnyText": true}`), `METADATA`, `CODED`, `BINDER`, `BATES` and `LOGICAL` to combine (`operator` AND/OR, `operands`). From the request body schema and the "Contents term" section of the document.
- **Paging** is cursor-style: `after` (an id) and `limit`.
- **Document text** comes as a link (an S3 link that expires in 24 hours on `get_document`), not inline.
- **Rate limit:** 25 requests per second per authenticating account, and keys unused for 90 days are disabled, per Everlaw's support article https://support.everlaw.com/hc/en-us/articles/360053498791 (as quoted by a search result; the article itself was not opened).
- **No writes.** The API has writes (metadata edits, text and image overlays, users, invitations); none was included.

## What was verified and how

- **Source:** all 13 tools are cut from Everlaw's own OpenAPI document, https://api.everlaw.com/docs/everlaw-openapi.yaml , which the docs page https://api.everlaw.com/docs/ loads (`spec-url="everlaw-openapi.yaml"`). Each `says` was checked against the operation's description and response schema (Project, Binder and Production properties, the search body schema).
- `node scripts/library.mjs everlaw --check` passes (13 endpoints).
- **Live:** only the unauthenticated 403s above and the OpenID discovery document. 0 of 13 tools returned data.

## Not verified

- Every tool's response with a real key.
- The API hosts of regions other than the US and UK.
- The exact permission names each tool's key needs beyond those shown in the descriptions.

## Free test access

The OpenAPI examples use `api.sandbox.everlaw.com`, but no page read says how to get a sandbox or a free developer account. API keys are made by an Organization Admin of an Everlaw customer.

## Host support needed

None.
