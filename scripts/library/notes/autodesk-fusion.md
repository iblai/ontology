# Autodesk Fusion

Verified: sources

## What the customer provides

- **An APS application**: at https://aps.autodesk.com, **My Applications**, create a **Traditional Web App** with the Data Management API, set a callback URL, and copy its **client ID** and **client secret**.
- **A refresh token** for a Fusion user who can see the hubs and projects the agent should read: sign that user in to the app once through APS's authorization-code flow (`/authentication/v2/authorize`, then `/authentication/v2/token` with `grant_type=authorization_code`) asking for the `data:read` scope, and paste the refresh token from the answer. The host keeps the newest refresh token APS returns.
- Why a user's sign-in: APS's Data Management developer guide says that for Fusion Team, BIM 360 Team and A360 Personal hubs "end users need to provide a 3-legged OAuth token"; only BIM 360 Docs takes a 2-legged (client credentials) token (https://aps.autodesk.com/en/docs/data/v2/developers_guide/basics/). Fusion data is therefore read as that user, with that user's access.

## How sign-in works

- **OAuth 2.0 refresh token grant**, which the host supports: `POST https://developer.api.autodesk.com/authentication/v2/token` with `grant_type=refresh_token`, the refresh token and `scope=data:read`, the client ID and secret in a **Basic** header, as APS asks of Traditional Web Apps and server-to-server apps ("should use the Authorization header with Basic Authentication for this operation"). Source: Autodesk's own OpenAPI document for authentication, https://raw.githubusercontent.com/autodesk-platform-services/aps-sdk-openapi/main/authentication/authentication.yaml , `/authentication/v2/token`.
- Each answer carries a new refresh token (the document's `refresh-token-grant` example returns both), which the host writes back.
- **Lifetimes**: access tokens last 60 minutes and **refresh tokens 15 days** (same document, `/authentication/v2/authorize`). If no call is made for 15 days, the refresh token lapses and the customer must sign the user in again.

## Quirks

- **Filters and paging are dropped.** The Data Management document's filters and paging are `filter[...]` and `page[number]` / `page[limit]` query parameters; the host's parameter-name rule rejects `[]`, so no tool takes them. Lists return APS's default page; the answer's `links.next` names the next page, which the agent cannot follow.
- **IDs are URNs** such as `urn:adsk.wipprod:fs.folder:co.abc` and version IDs with `?version=3`; APS says version IDs must be URL-encoded in the path.
- **Hub IDs**: Fusion team hubs start `a.`; BIM 360 and Forma accounts start `b.` (`list_hubs` description in the document).
- **Read-only.** No creates (folders, items, versions, custom relationships) were picked.
- **Manufacturing Data Model API** (the GraphQL API with Fusion's bill of materials and properties) was left out: v3's endpoint is `POST https://developer.api.autodesk.com/mfg/v3/graphql/public`, it needs a 3-legged token with the scopes `data:create data:read data:write data:search`, and it takes mutations as well as queries (https://aps.autodesk.com/en/docs/mfgdataapi/v3/reference/graphqlendpoint). A tool for it could not be kept to reads, and v3 works only for hubs with collaborative editing (`hubDataVersion` 2.0.0; https://aps.autodesk.com/en/docs/mfgdataapi/v3/developers_guide/overview/).
- **Regions**: the MFG API takes a `region` header for India and Germany; the Data Management API in this definition was not checked for regional hosts.

## What was verified and how

- **Source**: all 13 tools are cut from Autodesk's own OpenAPI 3 document for Data Management in its `autodesk-platform-services` GitHub organisation, https://raw.githubusercontent.com/autodesk-platform-services/aps-sdk-openapi/main/datamanagement/datamanagement.yaml (info.version 1.0); each `says` follows that operation's summary and description. Each operation is marked `2-legged` or `3-legged` with `data:read` in the document.
- **Sign-in** from Autodesk's authentication OpenAPI document and the Data Management developer guide above.
- `node scripts/library.mjs autodesk-fusion --check` passes.
- **Live, without a token** (2026-12-26): `GET https://developer.api.autodesk.com/project/v1/hubs` and `GET .../data/v1/projects/x/folders/y/contents` answered **401** with `{"developerMessage":"Token is not provided in the request.","errorCode":"AUTH-010"}`, confirming the host and that the paths need a token. 0 of 13 tools returned data.

## Not verified

- Any tool's answer with a real token.
- Whether APS accepts `scope` on a refresh (the document lists `scope` among the token request's fields; if APS refuses it, clear the scope in the form).
- Whether APS rotates refresh tokens on every refresh (the examples return a new one each time).
- Which of these GET calls count as paid under APS's current pricing: search results quote APS saying folder details and folder contents are among a few metered GET endpoints (https://aps.autodesk.com/node/3881, not opened).

## Free test access

APS has a **Free tier** "for experimentation and creating proofs of concept", for non-commercial use, per APS blog posts seen in search results (https://aps.autodesk.com/node/3636, https://aps.autodesk.com/blog/aps-business-model-evolution); not opened. Creating an app needs an Autodesk account at https://aps.autodesk.com. Fusion itself has a free personal-use licence on Autodesk's site (not checked on a page for this note). The owner would sign up for an Autodesk account, create an app, sign in once as a Fusion user and copy the refresh token.

## Host support needed

1. **Query names ending in `[]`** (`filter[type]`, `filter[extension.type]`, `page[number]`, `page[limit]`), for filtering and paging folder contents.
2. Nothing else for these reads.
