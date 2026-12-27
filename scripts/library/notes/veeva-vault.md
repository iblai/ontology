# Veeva Vault

Verified: sources

## What the customer provides

- **The Vault's API address with the version**, e.g. `https://myvault.veevavault.com/api/v26.3`. The tools' paths are written after `/api/{version}`, so the version sits in the base URL and the customer can change it there (for example to `v26.2`) without touching the tools. Endpoint structure: https://general.veevavault.dev/vault-api/getting-started/endpoint-structure/
- **An API access token** (its value starts `veeva-vault-`) for a dedicated integration user whose security profile grants API access and read permission on the documents and objects the agent needs. Source: https://general.veevavault.dev/vault-api/explanation/api-access-tokens/
  - A user can generate one for themselves in the Vault UI (their profile page) or through the API: authenticate once with user name and password (`POST /api/{version}/auth`), then `POST /api/{version}/objects/users/me/api_access_token__sys` with `name__v` and an optional `expiry_date__v`. Sources: https://general.veevavault.dev/vault-api/getting-started/authenticating/ and https://general.veevavault.dev/vault-api/api-reference/26.3/users/api-access-tokens/generate-my-api-access-token/
  - The value is shown once. Each user may hold up to 25 active tokens. The getting-started page says a token "may be valid for up to 90 days", so plan a renewal.
  - Tokens are tied to one Vault: they are not copied into a new sandbox or a production Vault promoted from pre-production, and are deleted if the user is converted to VeevaID (same explanation page).

## How sign-in works

- **A fixed header: `Authorization: Bearer veeva-vault-…`.** The explanation page: "The Authorization HTTP header accepts the access token value preceded by the Bearer keyword", with the example `curl -X GET -H "Authorization: Bearer veeva-vault-B5A79AAD..." https://myvault.veevavault.com/api/v26.2/metadata/vobjects/product__v`. The user-name-and-password reference now says "We recommend using API access tokens to authenticate to Vault API."
- **Why not the session sign-in.** `POST /api/{version}/auth` takes `username` and `password` as a form and answers `{"responseStatus": "SUCCESS", "sessionId": "…"}`, sent later as `Authorization: {sessionId}` with no Bearer word. The host's `password` grant expects `access_token` in the answer and sends `Bearer`, so it does not fit. Sessions also end after the Vault's inactivity timeout and at 48 hours at most (https://general.veevavault.dev/vault-api/explanation/session-management/).
- **Why not OAuth 2.0 / OIDC.** Vault's OAuth route (`POST https://login.veevavault.com/auth/oauth/session/{oath_oidc_profile_id}` with the customer's IdP access token as a bearer) also returns a Vault `sessionId`, not an OAuth token, so no supported grant fits it (https://general.veevavault.dev/vault-api/api-reference/26.3/authentication/oauth-20-openid-connect/). Vault has no client-credentials grant of its own.

## Quirks

- **No OpenAPI document.** Veeva publishes its reference as web pages and a Postman collection, not an OpenAPI document, so every tool is hand-written under `extra`, each checked against its reference page (listed below).
- **Listing records is done with VQL.** The reference pages for "Retrieve Object Records" and binders say to use VQL (or Direct Data API) to list records, e.g. `SELECT id, name__v FROM product__v` or `SELECT id FROM binders`; there is no plain list endpoint. The `query` tool is the way to find documents and records, and it only reads, so it is listed in `ask`.
- **`query` sends `q` as a query parameter.** The reference documents `q` as a form body field (`application/x-www-form-urlencoded`) and adds that "submitting the query as a query parameter instead may cause you to exceed the maximum URL length", i.e. the query-parameter form is accepted but long queries may not fit. The host sends POST bodies as JSON, which Vault's query endpoint does not list, hence the query parameter.
- **Paging:** VQL answers carry `responseDetails` with `next_page` / `previous_page` URLs; workflow lists take `offset` and `page_size` (200 by default, up to 1000); annotations take `limit` (up to 500) and `pagination_id`.
- **Document versions** are addressed by `major_version` and `minor_version` (the document's `major_version_number__v` and `minor_version_number__v`), which `get_document` and `list_document_versions` return.
- **Workflow lists need a filter:** either `object__v` with `record_id__v`, or `participant` (workflows) / `assignee__v` (tasks); `me()` means the token's user.
- **No writes** were included (Vault is usually a validated GxP system).
- **Authentication rate limits** apply per user name and domain to `/auth`; with a token the host does not call `/auth`.

## What was verified and how

- **Every path and parameter** was read from Veeva's own Vault API v26.3 reference at https://general.veevavault.dev/vault-api/api-reference/26.3/ on 2026-12-26: Submitting a Query (`vault-query-language-vql/submitting-a-query`), Retrieve Document, Retrieve Document Versions, Retrieve Document Version Text (`documents/retrieve-documents/…`), Retrieve Document Relationships (`documents/document-relationships/retrieve-document-relationships`), Read Annotations by Document Version and Type (`documents/document-annotations/…`), Retrieve Complete Audit History for a Single Document (`logs/audit-history/…`), Retrieve All Document Types, Retrieve Object Collection, Retrieve Object Metadata, Retrieve Object Record (`vault-objects/…`), Retrieve Binder (`binders/retrieve-binders/retrieve-binder`), Retrieve Workflows, Retrieve Workflow Tasks, Retrieve Workflow Task Details (`workflows/…`) and Validate Session User (`users/validate-session-user`).
- `node scripts/library.mjs veeva-vault --check` passes (16 endpoints).
- **The token header** and token lifetime: the explanation and getting-started pages above.
- **No live call** reached a Vault: there is no public Vault, and a made-up Vault host does not resolve. `https://login.veevavault.com/api/v26.3/objects/users/me` answered 404 (login.veevavault.com is Veeva's sign-in host, not a Vault), which says nothing about the paths.

## Not verified

- **No call was made with or without a token** against a real Vault, so no tool has returned data and no 401 was observed.
- Whether `POST /query` with `q` as a query parameter and a JSON content type (or an empty body) is accepted: the reference implies the query-parameter form works but documents only form-encoded bodies. If it is refused, the query tool needs host support for a form body (below).
- Whether an access token is accepted on API versions older than the one the explanation's example uses (v26.2). The "Generate My API Access Token" endpoints appear in the v26.3 reference and not in v26.1 or v25.3, so keep the base URL on v26.2 or later.
- The 90-day figure comes from the getting-started page's wording ("may be valid for up to 90 days"); the exact maximum was not checked elsewhere.

## Free test access

Veeva's own pages describe no free developer Vault that can be had without a contract. Sandboxes are created from a customer's own Vault against its sandbox entitlements (https://general.veevavault.dev/vault-api/api-reference/26.2/sandbox-vaults/retrieve-sandboxes/), and an access token for a sandbox is made with "Generate API Access Token for Sandbox". The customer should use a sandbox Vault for testing.

## Host support needed

- None for the token sign-in.
- For long VQL queries: a way to send a POST body as `application/x-www-form-urlencoded` (`q=…`), which is how Veeva documents the query endpoint.
