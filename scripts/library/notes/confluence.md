# Confluence Cloud (Atlassian)

Verified: sources

## What the customer provides

- **The site address**, e.g. `https://acme.atlassian.net`. Paths add `/wiki/...` themselves.
- **An API token for an integration account**, made the same way as for Jira:
  1. Sign in as the account the agent will act as, at https://id.atlassian.com/manage-profile/security/api-tokens.
  2. Click "Create API token" (unscoped). Name it, pick an expiry of 1 to 365 days.
  3. Click "Create" and copy the token at once.
  - Source: https://support.atlassian.com/atlassian-account/docs/manage-api-tokens-for-your-atlassian-account/
- **The credential the host stores** is the Base64 of `email:token`; the host sends it after `Authorization: Basic `.
- **Which account matters.** The token sees what that user sees: give the integration user view rights on the spaces the agent reads, and add/comment rights where it writes. It uses a Confluence licence seat.
- **Scoped tokens** work only on the gateway `https://api.atlassian.com/ex/confluence/{cloudId}`, not on the site address (same source).

## How sign-in works

- **A fixed header:** `Authorization: Basic base64(email:api_token)`. Source: https://developer.atlassian.com/cloud/confluence/basic-auth-for-rest-apis/ (the Jira page of the same name was read; Atlassian documents the same scheme for Confluence).
- **No refresh.** The token lasts until its expiry date or revocation.

## Quirks

- **Two API versions on purpose.** Pages, spaces, comments, labels and versions use REST v2 (`/wiki/api/v2/...`). v2 has no search, so `search` uses the v1 CQL endpoint `/wiki/rest/api/search`.
- **Spaces have two identifiers.** v2 filters by numeric `space-id`; people know spaces by key. `list_spaces?keys=OPS` turns a key into an ID.
- **Bodies.** `body-format=storage` returns the XHTML-based storage format; writes send `{"representation": "storage", "value": "<p>…</p>"}`. Without `body-format` a page comes back without its body.
- **Updates need the version.** `update_page` must carry `version.number` one higher than the current one (from `get_page`), or it fails with a conflict.
- **Paging:** v2 lists are cursor-paged: follow `_links.next` (or the `Link` header) and pass its `cursor`. Default and maximum `limit` differ by endpoint and are given in the document.
- **Rate limits:** as for Jira, API-token traffic is outside the 2026 points-based quotas and stays under burst limits; 429 carries `Retry-After`. Source: https://developer.atlassian.com/cloud/jira/platform/rate-limiting/ (the page names Jira and Confluence Cloud together).

## What was verified and how

- **Every path and query parameter** comes from Atlassian's own documents: REST v2, https://dac-static.atlassian.com/cloud/confluence/openapi-v2.v3.json (its server is `https://{your-domain}/wiki/api/v2`, so the pick file prefixes `/wiki/api/v2`), and REST v1, https://developer.atlassian.com/cloud/confluence/swagger.v3.json, for `search`. `node scripts/library.mjs confluence --check` passes.
- **No successful live read was made.** Several Confluence Cloud sites were tried unauthenticated; each answered 401, 403 or 404, so no public space was found to read.

## Not verified

- **No call returned data**, so response shapes, the write bodies and the v1 search cursor were not exercised.
- **The Confluence basic-auth page** was not fetched; the claim rests on the Jira page and the support article, which covers both products.
- **Scoped tokens through the gateway**, including whether its paths keep `/wiki`, were not tried.

## Free test access

- **Confluence Free plan:** up to 10 users, https://www.atlassian.com/software/confluence/free
- **Atlassian developer site:** a free cloud instance with Confluence, https://go.atlassian.com/cloud-dev

## Host support needed

- None strictly: the fixed header fits once the customer Base64-encodes `email:token`. A field that takes email and token separately would remove that step.
