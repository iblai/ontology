# Rapid7 InsightVM (Cloud Integrations API v4)

Verified: sources

## What the customer provides

- **The region's API address**: `https://<region>.api.insight.rapid7.com/vm`, where region is `us`, `us2`, `us3`, `eu`, `ca`, `au`, `ap`, `aps2` or `me1` (the region table in the API document's overview). It is the region the customer's Insight Platform organisation lives in.
- **An API key.** Rapid7's key page (https://docs.rapid7.com/insight/managing-platform-api-keys/) describes two kinds: an **organization key** (platform administrators only, Administration > Administrator API Keys) and a **user key** (any user, Administration > User API Keys), which "inherit[s] the specific permissions of the owner at the time of use". A user key belonging to a user who can only view InsightVM data is the narrower choice. The key is shown once.

## How sign-in works

- One header, `X-Api-Key: <key>`. The document's security scheme is `apiKey` in header `X-Api-Key`, and its overview says "Authorization requires the `X-Api-Key` token header, which can be generated from the Insight Platform key management page." The host supports this exactly.

## Quirks

- **A small API.** The Cloud Integrations API v4 has 13 operations in all. This definition takes its 8 reads; it leaves out starting and stopping scans and changing scan-engine configuration, which are not low-risk. (The fuller InsightVM v3 API runs on the customer's own Security Console, not on the cloud address, and is not covered.)
- **Read-only POSTs.** `search_assets`, `search_vulnerabilities` and `list_sites` are POSTs that only read, listed in `ask`.
- **Search expressions.** `search_assets` takes two optional strings: `asset` picks which assets are returned and `vulnerability` filters the findings shown within each asset. A `vulnerability` chunk alone does not reduce the number of assets; to filter assets by vulnerability, put `vulnerability.*` conditions in `asset`. Examples from the document: `{"asset": "os.arch = 'x86_64' && vulnerability.risk > 0.0"}`, `{"vulnerability": "cvss_score >= 9"}`.
- **Change detection.** `comparisonTime` (and optionally `currentTime`) on the asset tools returns vulnerabilities new, remediated or unchanged (`includeSame`) between the two times; the document recommends a page size of 50 when using it. `includeInterSnapshotRemediations` is left out.
- **Paging.** `page` (zero-based) and `size`, at most 500 a page and 10,000 results in all; beyond that, follow `metadata.cursor` with `cursor`.
- **Unauthenticated calls answer 401 for any path**, existing or not, per the document's permission table, so a 401 does not prove a path exists.

## What was verified and how

- **All 8 operations, paths and query parameters** come from Rapid7's own OpenAPI 3.1 document, https://help.rapid7.com/insightvm/en-us/api/insightvm-api-v4.json (info.version `PUBLIC_V4`, server `https://{region}.api.insight.rapid7.com/vm/`), the file Rapid7's reference page https://help.rapid7.com/insightvm/en-us/api/integrations.html renders. Descriptions were checked against each operation's description, request body and response schema (scans: `id`, `name`, `status`, `engine_id`, `asset_ids`, `started`, `finished`, `details`; engines: `name`, `host_name`, `status`, `profile`, `registered`, `last_seen`; sites: `name`, `type`).
- `node scripts/library.mjs rapid7 --check` passes with 8 endpoints.
- **Live, no credentials, 2026-12-26:** `GET https://us.api.insight.rapid7.com/vm/v4/integration/scan`, `GET .../vm/admin/health` and `POST .../vm/v4/integration/vulnerabilities` each answered **401** `{"message":"Unauthorized"}`; a made-up path (`.../v4/integration/zzz`) also answered 401, as the document says it will. This shows the host and that the API refuses unsigned calls, not that each path exists. No call returned data.

## Not verified

- Any response body or call with a key.
- The full list of fields the search expressions accept (the document gives examples, not a grammar).
- Rate limits: none found in the document.

## Free test access

Rapid7 offers an InsightVM free trial from its website (https://www.rapid7.com/try/insight/ , not opened); whether a trial organisation can make API keys was not checked. Nothing was signed up for. There is no public sandbox API.

## Host support needed

None.
