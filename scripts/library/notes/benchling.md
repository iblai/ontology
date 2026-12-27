# Benchling

Verified: sources

## What the customer provides

- **The tenant's address**, e.g. `https://acme.benchling.com`. The tools' paths start with `/api/v3/...`, so the base URL is the bare tenant origin, with no `/api/v2` or `/api/v3` after it.
- **The client ID and client secret of a Benchling App**, made like this (source: https://docs.benchling.com/docs/getting-started-benchling-apps):
  1. A user with the "Developer Platform" capability (a tenant admin grants it in Capability Management) opens user menu > Feature Settings > Developer Console > Apps and clicks Create, "From scratch", Private.
  2. On the app's settings page, copy the client ID and generate the client secret. Benchling shows the secret once; generating a new one deletes the old one.
  3. Install the app: click "Install" on a version in the Version History tab. An app that is not installed cannot call the API.
  4. Give it data: a new app can see nothing. Add it as a collaborator on the projects it needs (project > Manage collaborators), or to an organization or team through its APPS tab. Read access is enough for every tool except `search`, which also only reads.

## How sign-in works

- **OAuth 2.0 client credentials, client ID and secret in the form body.** The host POSTs `grant_type=client_credentials&client_id=…&client_secret=…` to `https://{tenant}.benchling.com/oauth/token` and sends the answer as `Authorization: Bearer …`. Tokens last 15 minutes (`expires_in: 900`) and no refresh token is issued, so the host asks again. Source: https://docs.benchling.com/docs/authentication and the `/oauth/token` operation in Benchling's OpenAPI document ("available at the absolute URL `/oauth/token` (not relative to the versioned API base path)"). The definition's `tokenUrl` is `/oauth/token`, which the host resolves on the base URL's origin.
- **Why not the personal API key.** Benchling also accepts a user's API key as HTTP Basic user name with an empty password (`curl -u sk_KEY: …`). That fits the host's fixed header only if the customer enters the Base64 of `sk_KEY:` (key, then a colon) after `Authorization: Basic `, as the Jira definition does. It was not chosen because the same page says "API keys created after August 7, 2026 expire 30 days after they are created", so the integration would stop every month, and because a key acts as the person who made it. A customer who still prefers it can switch the form's sign-in to the header `Authorization: Basic ` and enter `printf 'sk_KEY:' | base64`.

## Quirks

- **API v3, not v2.** The authentication page says to use v3 for new development, and the same token works on both. The tools use Benchling's v3 document, https://docs.benchling.com/openapi/benchling-api.yaml (servers: `https://{tenant_name}.benchling.com`). The older v2 document is at https://benchling.com/api/v2/openapi.yaml.
- **Filters are dotted query names:** `project.eq`, `name.anyOf`, `modifiedAt.gte` and so on, as the v3 document writes them. `anyOf` takes a comma-separated list.
- **Paging** is `pageSize` (at most 100 on search; list defaults per the document) and an opaque `nextToken` from the previous answer.
- **IDs are Benchling's own** (e.g. `etr_…` entries, `seq_…` sequences, `bfi_…` custom entities, `con_…` containers); registry IDs such as `PL001` are matched with `entityRegistryIds.anyOf`, not as path IDs.
- **`search` is a POST that only reads**, so it is listed in `ask`. Its matching runs on an eventually consistent index (the document says recent changes may not show at once). The document's search operation accepts an optional `EARLY-ACCESS` header for beta object types; the host does not send it, so only stable types are searched.
- **No writes** were included. Benchling is often a regulated (GxP) record; creating entries, entities or results from an agent is left out on purpose.
- **Rate limits:** answers 429 with a `TooManyRequestsError` body, per the document; no figure was confirmed.

## What was verified and how

- **Every path and query parameter** comes from Benchling's own v3 OpenAPI document, https://docs.benchling.com/openapi/benchling-api.yaml (read 2026-12-26), and `node scripts/library.mjs benchling --check` passes against it (16 endpoints).
- **The sign-in** (token URL, body client auth, 15-minute token, no refresh token) and the API-key Basic form and 30-day expiry: https://docs.benchling.com/docs/authentication, read 2026-12-26.
- **App creation, install and project access:** https://docs.benchling.com/docs/getting-started-benchling-apps, read 2026-12-26.
- **Live, unauthenticated, 2026-12-26** (a made-up tenant such as `acme.benchling.com` does not resolve in DNS, so `benchling.com`, which serves the same API, was used):
  - `GET https://benchling.com/api/v3/project/items` and `GET https://benchling.com/api/v3/entry/items` answered 401 `{"error": {"type": "authentication_error", "message": "Failed to authenticate"}}`: the paths exist and want a token.
  - `POST https://benchling.com/oauth/token` with `grant_type=client_credentials` and no client answered 401 `{"error": {"type": "invalid_client", …}}`: the token address is where the document says.

## Not verified

- **No authenticated call** was made: no tool has returned data, and the shape of a real token answer was taken from the docs page, not seen.
- The token endpoint's error answer puts `error` as an object, not a string; the host then shows only the status code in its refusal message. Not a blocker, but the customer will see "refused the sign-in (401)" without Benchling's words.
- Whether every tenant has all v3 object types used here (results, workflow tasks) depends on its Benchling modules; not checked.

## Free test access

None found on Benchling's own pages. Benchling's help centre says API access and Benchling Apps are for enterprise tenants (https://help.benchling.com/hc/en-us/articles/9714802977805-Access-the-Benchling-Developer-Platform). Benchling's academic plan is free, but its own pages describe that offer for Benchling AI (https://www.benchling.com/ai), not the Developer Platform. Ask Benchling whether a sandbox tenant comes with the customer's contract.

## Host support needed

None. Client credentials with the secret in the body is supported. (The personal-key route would need the customer to Base64-encode `key:` themselves; a host field that builds a Basic header from a user name and an empty password would remove that step.)
