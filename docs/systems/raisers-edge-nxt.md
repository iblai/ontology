# How to connect ibl.ai to Blackbaud Raiser's Edge NXT

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Blackbaud Raiser's Edge NXT as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Blackbaud Raiser's Edge NXT with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `search_constituents` | `GET /constituent/v1/constituents/search` | Finds constituents by name, email, phone or lookup ID. |
| `list_constituents` | `GET /constituent/v1/constituents` | Lists constituents; narrows by constituent code, list, postal code or change date. |
| `get_constituent` | `GET /constituent/v1/constituents/{constituent_id}` | Returns one constituent: name, type, primary address, email and phone. |
| `get_lifetime_giving` | `GET /constituent/v1/constituents/{constituent_id}/givingsummary/lifetimegiving` | Returns a constituent's lifetime giving totals. |
| `list_relationships` | `GET /constituent/v1/constituents/{constituent_id}/relationships` | Lists a constituent's relationships to people and organizations. |
| `list_educations` | `GET /constituent/v1/constituents/{constituent_id}/educations` | Lists a constituent's education records: schools, class years and degrees. |
| `list_constituent_codes` | `GET /constituent/v1/constituents/{constituent_id}/constituentcodes` | Lists a constituent's codes, such as Alumni, Parent or Board Member. |
| `list_notes` | `GET /constituent/v1/constituents/{constituent_id}/notes` | Lists the notes recorded on a constituent. |
| `list_actions` | `GET /constituent/v1/constituents/{constituent_id}/actions` | Lists a constituent's actions: calls, meetings, tasks and other contacts. |
| `list_gifts` | `GET /gift/v1/gifts` | Lists gifts; narrows by constituent, date, amount, type, fund, campaign or appeal. |
| `get_gift` | `GET /gift/v1/gifts/{gift_id}` | Returns one gift: amount, date, type, splits across funds, and soft credits. |
| `list_opportunities` | `GET /opportunity/v1/opportunities` | Lists major-gift opportunities; narrows to one constituent or by text. |
| `get_opportunity` | `GET /opportunity/v1/opportunities/{opportunity_id}` | Returns one opportunity: ask and expected amounts, status, purpose and fundraisers. |
| `list_campaigns` | `GET /fundraising/v1/campaigns` | Lists fundraising campaigns. |
| `list_funds` | `GET /fundraising/v1/funds` | Lists funds that gifts are designated to. |

In a deployment each tool's name starts with the system's, e.g. `raisers_edge_nxt_search_constituents`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 with a refresh token the server keeps and renews; token address `https://oauth2.sky.blackbaud.com/token`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it. Every call also carries a second key, `Bb-Api-Subscription-Key: <key>`, from the server's secrets.

What to have ready: A SKY application's ID and secret, a refresh token from an environment admin's authorization of that app, and a SKY API subscription key, which the host sends as Bb-Api-Subscription-Key beside the token.

## What the customer provides

Four things: an application ID, its secret, a refresh token, and a SKY API subscription key.

1. A SKY Developer account at https://developer.blackbaud.com/skyapi (sign in with a Blackbaud ID). Blackbaud's docs say access to a Blackbaud environment is required to sign up for an API subscription.
2. A subscription to SKY API's standard APIs: the developer account's "My subscriptions" page shows a primary and a secondary subscription key. Either works; Blackbaud recommends rotating them at least every 90 days.
3. An application registered under "My applications" (https://developer.blackbaud.com/skyapi/docs/applications/createapp). It gives an application ID (the OAuth client ID) and an application secret, and holds the redirect URI used once to sign in.
4. An environment administrator connects the application to the Raiser's Edge NXT environment: Blackbaud Marketplace, Manage (https://app.blackbaud.com/marketplace/manage), "Connect app", enter the application ID, "Connect".
5. A user of that environment signs in once through the authorization code flow (https://oauth2.sky.blackbaud.com/authorization, then the token endpoint) to produce the first refresh token. Docs: https://developer.blackbaud.com/skyapi/docs/authorization/auth-code-flow/confidential-application. The calls then run with that user's Raiser's Edge NXT rights, so a user with read-only rights is the right choice.

## How sign-in works

Renewal, which the host does:

```
POST https://oauth2.sky.blackbaud.com/token
Authorization: Basic base64(application_id:application_secret)
Content-Type: application/x-www-form-urlencoded

grant_type=refresh_token&refresh_token=<refresh token>
```

The answer holds an access token (60 minutes) and a new refresh token. Each call then needs two headers:

```
GET https://api.sky.blackbaud.com/constituent/v1/constituents/search?search_text=Rivera
Authorization: Bearer <access token>
Bb-Api-Subscription-Key: <subscription key>
```

The pick file says `oauth` with grant `refresh_token` and `clientAuth: basic`, which covers the first header. The second is the pick file's `oauth.header`, a second key header the host sends beside the token on every call.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Blackbaud Raiser's Edge NXT** tile.
2. Enter the address (`https://api.sky.blackbaud.com` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "raisers-edge-nxt",
    "clientId": "…",
    "clientSecret": "${RAISERS_EDGE_NXT_SECRET}",
    "refreshToken": "${RAISERS_EDGE_NXT_REFRESH_TOKEN}",
    "key": "${RAISERS_EDGE_NXT_KEY}"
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

- Base address `https://api.sky.blackbaud.com`; each API sits under its own prefix with a version: `/constituent/v1`, `/gift/v1`, `/fundraising/v1`, `/opportunity/v1`. The pick file joins each document's paths to its prefix, as the documents' own `servers` entries say.
- Paging is `limit` and `offset`. On `GET /constituents` the default limit is 500 and the maximum 5000 (the parameter's own description in the Constituent document). List answers carry `count`, `value` and `next_link` (the collection schemas in the documents).
- `last_modified` plus `sort_token` is the documented way to page through changes in a stable order: with `last_modified` (or `sort_token`) set, the answer's `next_link` carries a `sort_token`, which the next request passes as `sort_token` (on `list_constituents` and `list_gifts`). A tool cannot follow `next_link` itself; the agent reads `offset` or `sort_token` out of it.
- Rate limit: 10 calls per second; over it, 429 with a wait in the body. A daily quota per subscription tier resets at 0:00 UTC, not on a rolling window.
- Refresh tokens are single-use with a sliding expiry (365 days per Blackbaud's 2019 changelog); every renewal returns a new one, which must replace the old. The host's refresh_token grant keeps the newest one.
- Blackbaud states it may change its OpenAPI definitions without treating that as a breaking change; a rebuild of this definition can shift names in the documents.
- `search_field` takes only `lookup_id` or `email_address`; without it `search_text` matches names, email, phone, address or lookup ID, including sound-alike names.

## What was verified and how

- **Routes, with a real subscription key, 2026-12-26.** With a SKY developer account's free-tier subscription key in `Bb-Api-Subscription-Key` and a dummy bearer token, all 15 tool routes on `https://api.sky.blackbaud.com` answered 401 (the token was refused), while a made-up path under the same API answered 404. `search_constituents` answers 404 without `search_text` and 401 with it, so the route exists and the parameter is required. No record was read: that needs an environment, and the SKY Developer Sandbox request for Raiser's Edge NXT was pending Blackbaud's review on that date.

- The four OpenAPI 3 documents and every path and query parameter in the pick file: fetched from Blackbaud's own API Management export, the address the developer portal's own code uses (`https://bbapiprod.developer.azure-api.net/developer/apis/<api id>?export=true&format=openapi%2Bjson&api-version=2022-04-01-preview`; Constituent 56b76470069a0509c8f1c5b3, Gift 58bdd5edd7dcde06046081d6, Fundraising 58bdd6c8d7dcde06046081d7, Opportunity 58e3b2597c1af25c58b9c4e3). `node scripts/library.mjs raisers-edge-nxt --check` resolves every picked operation and parameter against them.
- Server addresses and the `Bb-Api-Subscription-Key` header (or `subscription-key` query parameter): the `servers` and `securitySchemes` of those same documents.
- Token endpoint, Basic client authentication on renewal, single-use refresh tokens, the 365-day sliding expiry, the 10-calls-per-second limit, the 0:00 UTC quota reset, limit/offset paging, the primary/secondary keys and the Marketplace "Connect app" step: the text of Blackbaud's developer documentation at https://developer.blackbaud.com/skyapi (read from the documentation site's own published bundle, since the pages render in the browser).
- Response fields named in tool descriptions (gift splits and soft credits, opportunity ask and expected amounts): the GiftRead and OpportunityRead schemas in the documents.
- No live read was made: no credentials were used.

## Not verified

- That the four documents' paths answer as written on a live environment.
- The exact daily quota of each subscription tier.
- Whether `next_link` is filled on every page of every list operation picked.

## Free test access

A SKY Developer account is free at https://developer.blackbaud.com/skyapi. Blackbaud runs SKY Developer Cohort sandbox environments, Raiser's Edge NXT among them, for developers without an environment of their own; access is requested by email to the SKY Developer team, as the developer documentation's changelog describes. Nothing was signed up for here.

## Host support needed

Uses the host's second key header beside OAuth (`auth.oauth.header`: `Bb-Api-Subscription-Key: `), its key kept in the server's env file and sent with the refresh-token grant's bearer token on every call.

## Vendor documents the tools were cut from

- https://bbapiprod.developer.azure-api.net/developer/apis/56b76470069a0509c8f1c5b3?export=true&format=openapi%2Bjson&api-version=2022-04-01-preview (version 1.0)
- https://bbapiprod.developer.azure-api.net/developer/apis/58bdd5edd7dcde06046081d6?export=true&format=openapi%2Bjson&api-version=2022-04-01-preview (version 1.0)
- https://bbapiprod.developer.azure-api.net/developer/apis/58bdd6c8d7dcde06046081d7?export=true&format=openapi%2Bjson&api-version=2022-04-01-preview (version 1.0)
- https://bbapiprod.developer.azure-api.net/developer/apis/58e3b2597c1af25c58b9c4e3?export=true&format=openapi%2Bjson&api-version=2022-04-01-preview (version 1.0)
