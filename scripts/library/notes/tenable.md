# Tenable Vulnerability Management

Verified: sources

## What the customer provides

- **An API key pair** from Tenable Vulnerability Management (formerly Tenable.io): sign in at https://cloud.tenable.com, profile icon > **My Account** > **API Keys** > **Generate**. The access key and secret key are shown once; generating new keys invalidates the old ones, since "each account can only have one API key at a time". Source: https://developer.tenable.com/docs/api-access.md
- **What to enter as the one key:** both keys in a single value, `accessKey=YOUR_ACCESS_KEY;secretKey=YOUR_SECRET_KEY` (no quotes, no spaces). The form's header is `X-ApiKeys: `, so the request carries `X-ApiKeys: accessKey=…;secretKey=…`.
- **A user role.** Every tool here is a read. Tenable's pages state the Basic [16] user role (or a custom role with the matching READ privilege) for assets, plugins and filters; scan history needs Scan Operator [24] with Can View [16] on the scan. A dedicated user with the least role that reads what the agent needs is the safe choice.
- The base address is fixed: `https://cloud.tenable.com`.

## How sign-in works

- One header, `X-ApiKeys`, holding both keys: "X-ApiKeys: accessKey=ACCESS_KEY; secretKey=SECRET_KEY;" (https://developer.tenable.com/docs/authorization.md, which also shows the form without spaces or a trailing `;` in its curl example). The document's security scheme says the same: `apiKey` in header `X-ApiKeys`, "Format - accessKey=ACCESS_KEY;secretKey=SECRET_KEY". The host sends the header with the customer's value as entered; the whole value is the secret.
- Tenable Security Center and Enclave Security use `x-apikey` instead and are a different product and address; this definition is for the cloud product only.

## Quirks

- **One filter per call.** The workbench tools take filters as `filter.0.filter`, `filter.0.quality` and `filter.0.value`; Tenable allows `filter.1.*` and more, but the document names only index 0, so each tool takes one filter. `list_vulnerability_filters` and `list_asset_filters` return the valid names, operators and values. `filter.search_type` (and/or) only matters with several filters and is left out.
- **5,000 and 15 months.** Workbench lists stop at 5,000 rows and cover data under 450 days old. Tenable's pages point to the export endpoints for more; exports are not included (they are multi-step jobs with large chunk downloads).
- **Asset IDs** are UUIDs from `search_assets`; plugin IDs come from `list_vulnerabilities`.
- **scan_id** takes either the scan's `schedule_uuid` or its integer `id`; Tenable recommends `schedule_uuid`.
- **Rate limiting:** a 429 with a `retry-after` header, per user, depending on load (https://developer.tenable.com/docs/rate-limiting.md). Tenable also recommends a User-Agent of the form `Integration/1.0 (VENDOR; PRODUCT; Build/VERSION)` (https://developer.tenable.com/docs/user-agent-header.md); the host sends its own User-Agent.
- **No writes.** The document's writes are scan launches, deletes, imports, ACR overrides and remediation projects, none of them low-risk notes, so the definition is read-only.

## What was verified and how

- **All 14 operations, paths and query parameters** come from Tenable's own OpenAPI 3.1 document, https://developer.tenable.com/openapi/vulnerability-management.json (title "Vulnerability Management", 119 paths, server `https://cloud.tenable.com`), read by the builder. Each description was checked against the operation's summary, description and 200-response schema in that document. The same per-operation definitions appear on Tenable's reference pages, e.g. https://developer.tenable.com/reference/assets-list-assets.md
- `node scripts/library.mjs tenable --check` passes with 14 endpoints.
- **Live, no credentials, 2026-12-26:** `GET https://cloud.tenable.com/scans` and `GET https://cloud.tenable.com/workbenches/vulnerabilities` each answered **401** `{"statusCode":401,"error":"Unauthorized","message":"Missing authentication"}`, which shows the host and that the API refuses unsigned calls. No call returned data.

## Not verified

- Any response body or call with keys.
- That the API accepts the key value without the spaces and trailing `;` that the Authorization page's first sample shows (its curl example has none, which is the form given to the customer).
- The exact roles for each tool beyond what the reference pages state.

## Free test access

Tenable's evaluation page (https://www.tenable.com/products/vulnerability-management/evaluate) offers a free trial of Tenable One Vulnerability Management that, per the page, also includes Web App Scanning; its length and whether API keys are available during the trial were not read. Nothing was signed up for. There is no public sandbox API.

## Host support needed

None. The two keys travel in one header, which the host supports.
