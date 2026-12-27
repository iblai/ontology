# Blackbaud Raiser's Edge NXT (SKY API)

Verified: sources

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
