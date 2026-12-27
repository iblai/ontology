# Relativity

Verified: sources

## What the customer provides

- **The instance address** followed by `/Relativity.REST/api`, e.g. `https://yourfirm.relativity.one/Relativity.REST/api`. Every REST page writes URLs as `<host>/Relativity.Rest/api/<service>/...` (Object Manager REST page, https://platform.relativity.com/RelativityaiR/Content/BD_Object_Manager/Object_Manager_service.md ), and each OpenAPI document names `/Relativity.REST/api` as its server prefix.
- **An OAuth2 client with the Client Credentials flow.** In Relativity: Home > Authentication > OAuth2 Client Manager > New OAuth2 Client, Flow Grant Type **Client Credentials**, and a **Context User** whose permissions the calls run under (Relativity suggests a member of the Relativity Administrators group; for an agent, a user who may see only the workspaces it should read is safer). Relativity recommends a 60-minute access token lifetime. Source: https://platform.relativity.com/RelativityOne/Content/REST_API/REST_API_authentication.htm

## How sign-in works

- **Client credentials, secret in the body**, which the host supports: `POST <host>/Relativity/Identity/connect/token`, `application/x-www-form-urlencoded`, with `grant_type=client_credentials`, `scope=SystemUserInfo`, `client_id` and `client_secret` in the form; the answer is a bearer token sent as `Authorization: Bearer <token>` (REST API authentication page above). The definition's `tokenUrl` is `/Relativity/Identity/connect/token`, which the host resolves on the base URL's origin.
- **X-CSRF-Header.** Relativity's HTTP headers page says the CSRF header "must be included in requests", set "to any value except an empty string", and that a request without it fails; its example value is `-` (https://platform.relativity.com/RelativityOne/Content/REST_API/HTTP_headers.htm ). The definition sends it itself as a fixed header on every tool (`X-CSRF-Header: ontology`), so the customer enters nothing for it. It is not a secret.
- Basic authentication is being retired in 2027 (sandbox from March 15, production by March 31, 2027) per the authentication page; the definition does not use it.

## Quirks

- **Most reads are POSTs.** Object Manager query, query-slim, read and stream-long-text, the saved-search list and the workspace user query take a JSON body, so they are in `ask`. Their bodies follow the vendor's samples on the Object Manager REST page and the Workspace Manager REST page (https://platform.relativity.com/RelativityaiR/Content/BD_Environment/Workspace_Manager_service.md ).
- **start and length go in the body.** The OpenAPI documents list `start` and `length` as query parameters of `query`, `queryslim` and `query-eligible-saved-searches`, but the vendor's REST page samples and its C# sample send them in the JSON body (`"start": 1, "length": 100`). The definition follows the samples and exposes no query parameters for those tools; the descriptions show them in the body.
- **Listing workspaces** has no dedicated tool: Object Manager query in the admin context, `workspaceID` -1 (the Workspace Manager page: "To indicate the admin-level context, set the {workspaceID} path parameter to -1"), with object type artifact type ID 8. The 8 is Relativity's workspace artifact type as generally used, not checked on a page read here; documents are artifact type 10 (Object Manager page).
- **Artifact IDs.** A user's Artifact ID can differ between workspaces (users/me description).
- **Text.** `stream_long_text` answers a text stream, UTF-16 for Unicode fields (Object Manager page).
- **Rate limit.** Object Manager has a dynamic global rate limit and answers 429 with `RateLimit-*` headers; consumers are told apart by an `X-Kepler-Referrer` header, which the host does not send (Object Manager page, "Rate limit").
- **Deprecations.** Workspace Manager create and update are marked deprecated (August 1 and December 9, 2026) in favour of a Workspace Service API; the read and summary endpoints used here are not marked.
- **Keyword Search Manager was left out**: its REST paths contain a space (`/Relativity.Services.Search.ISearchModule/Keyword%20Search%20Manager/QueryAsync`), which is not a path the host's tools can carry.
- **No writes.** Object Manager `update` (coding a document) was left out on purpose.
- **Product name.** The developer site now calls RelativityOne "Relativity aiR" (https://platform.relativity.com/RelativityaiR/llms.txt ); the OpenAPI files are under that path.

## What was verified and how

- **Sources:** the tools are cut from three of Relativity's own OpenAPI 3.0.1 documents, linked from its REST reference pages (e.g. https://platform.relativity.com/RelativityaiR/Content/BD_Object_Manager/ObjectManagerRESTAPI.html ):
  - https://platform.relativity.com/RelativityaiR/Content/OASFiles/Relativity.ObjectManager.Server.ObjectManager.V1.json
  - https://platform.relativity.com/RelativityaiR/Content/OASFiles/Relativity.Environment.Services.Interfaces.Environment.V1.json
  - https://platform.relativity.com/RelativityaiR/Content/OASFiles/Relativity.Identity.V1.json
- The documents' own descriptions are mostly empty (`[Public] IObjectManager - `), so each `says` was written from the REST pages: Object Manager (query body, read, streamlongtext body and UTF-16 note), Workspace Manager (read fields, summary's DocumentCount and FileSize, saved searches for production restrictions, the -1 admin context), and the Identity document's own descriptions for the user endpoints.
- Sign-in: the REST API authentication page and the HTTP headers page, both linked above.
- `node scripts/library.mjs relativity --check` passes (12 endpoints).
- **Live:** none. Relativity has no public instance; no call was made.

## Not verified

- Every tool's response with a real token.
- Whether Kepler also accepts `start`/`length` as query parameters, as the OpenAPI documents say.
- That the token endpoint and `SystemUserInfo` scope are the same on every RelativityOne / aiR instance as on the page read; the page is for RelativityOne, and Server versions have their own pages.
- The query body field casing (`objectType`/`ObjectType`); the vendor's samples mix both.
- `query_workspace_users`' condition syntax beyond the request shape in the Identity document (`RetrieveUsersBy`: `query`, `start`, `length`).

## Free test access

None found on the pages read. Relativity's developer site describes no free sandbox; RelativityOne instances (including sandbox instances, which the authentication page mentions) belong to customers. A firm that is a customer can create the OAuth2 client in its own sandbox instance.

## Host support needed

None for the definition as built. Nice to have: an `X-Kepler-Referrer` header so Object Manager can tell this consumer apart under its rate limit.
