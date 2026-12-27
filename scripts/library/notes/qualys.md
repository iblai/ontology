# Qualys VMDR (VM/PC API)

Verified: sources

## What the customer provides

- **The Qualys API server address for their platform**, e.g. `https://qualysapi.qualys.com` (US Platform 1). The guide: the API URL "depends on the Qualys platform where your account is located … log in to your Qualys account and go to Help > About. You'll see this information under Security Operations Center (SOC)."
- **A Qualys user name and password** for a user with API access. Every tool reads; a Reader or Scanner sees only the hosts and scans in its assigned asset groups, a Manager the whole subscription (permission notes in each API's section of the guide).
- **What to enter as the key:** the Base64 of `username:password`, after the form's `Authorization: Basic `, e.g. `printf 'user:password' | base64`, as the Jira definition does.

## How sign-in works

- Basic HTTP authentication on every call, plus the header `X-Requested-With`: "The following header parameter must be included in all API calls using basic HTTP authentication and session based authentication: "X-Requested-With: <user description, like a user agent>"" (Qualys API (VM, PC) User Guide, version 10.42, December 9, 2026, p. 25, https://cdn2.qualys.com/docs/qualys-api-vmpc-user-guide.pdf).
- The pick file sends `X-Requested-With: ibl.ai gateway` as a fixed, non-secret header on every endpoint (top-level `headers`), and the key in `Authorization: Basic`.
- The guide's other sign-ins (session cookie; JWTs from the customer's identity provider once Qualys Support enables it) are not used.

## Quirks

- **Answers are XML** (with a DTD reference), except `get_scan_results`, which sends a fixed `output_format=json`. The host passes XML through as text.
- **Path versions.** Qualys versions each API separately and lists end-of-service dates in the guide's "API Life Cycle - EOS/EOL" chapter (pp. 18–23) and in each API's "API Version History" table. The paths used are the ones those tables mark **Active**:
  - Host List `/api/6.0/fo/asset/host/` (5.0: EOS February 2027; 2.0–4.0: EOS December 2025)
  - Host List VM Detection `/api/6.0/fo/asset/host/vm/detection/` (5.0: EOS February 2027)
  - KnowledgeBase `/api/4.0/fo/knowledge_base/vuln/` (3.0: EOS August 2026; 2.0: EOS December 2025)
  - Scan list and scan results `/api/3.0/fo/scan/` (2.0: EOS December 2025)
  - Scan schedules `/api/5.0/fo/schedule/scan/` (2.0–4.0: EOS December 2025)
  - Report list `/api/3.0/fo/report/` (2.0: EOS December 2025)
  - Asset group list `/api/2.0/fo/asset/group/` and IP list `/api/2.0/fo/asset/ip/`: the guide documents only version 2.0 and lists no end-of-service for them, and live calls returned no EOS warning (below).
- **Scanner appliances left out.** The guide documents only `/api/2.0/fo/appliance/`, but a live call to it answered "EOS Warning: This API Path … /api/2.0/fo/appliance/index.php will be EOS in 62 days … Please use new API path … /api/3.0/fo/appliance/index.php", a version the guide does not describe, so no appliance tool was written.
- **action is fixed.** Each Qualys resource takes an `action` query value; every tool sends its own (`list`, or `fetch` for scan results) as a fixed value. `list_scans` and `get_scan_results` share the path `/api/3.0/fo/scan/` with different actions.
- **Paging.** Host, detection and asset-group lists return 1,000 records by default (`truncation_limit`); when there are more, the XML carries a `WARNING` with the next page's URL, which uses `id_min`.
- **Scan list window.** Without launch dates, `list_scans` returns scans from the past 30 days.
- **Comma lists** (`ids`, `ips`, `qids`, `severities`, `status`) take several values in one string.

## What was verified and how

- **Every path, action and parameter** was read in Qualys's own VM/PC API user guide (version 10.42, PDF linked above): Host List V6.0 (pp. 1082 ff.), Host List VM Detection V6.0 (pp. 1265 ff.), KnowledgeBase V4.0 (p. 510), Scan List V3.0 (pp. 41–42, with "Scan List Parameters", p. 124), scan fetch (the V3.0 sample `…/api/3.0/fo/scan/index.php?action=fetch&scan_ref=…&output_format=json`, and the fetch parameters `scan_ref`, `ips`, `mode`, `output_format`, pp. 56–57), Scan Schedule list V5.0 (p. 99), Report List V3.0 (pp. 1001 ff.), Asset Group List (p. 1332), IP List (p. 984).
- `node scripts/library.mjs qualys --check` passes with 9 endpoints. There is no Qualys OpenAPI document; all tools are hand-written `extra` entries.
- **Live, no credentials, 2026-12-26**, against `https://qualysapi.qualys.com`, each of the 9 tools' paths with its fixed `action`:
  - **without** `X-Requested-With`: every one answered **302** (body "Please see: /qwebhelp/fo_portal/api/notification1.htm");
  - **with** `X-Requested-With: ibl.ai gateway`: every one answered **401** with `SIMPLE_RETURN` "Bad Login/Password", none with an EOS warning;
  - a made-up path (`/api/9.0/fo/zzz/?action=list`) with the header answered **404**, so the 401s show the 9 paths exist and stop at the sign-in.
  - Earlier the same day, `/api/2.0/fo/asset/host/` answered with an EOS warning naming `/api/5.0/`; the guide marks 6.0 Active, and the 6.0 path answered without a warning.
- **No call returned data.** No Qualys account was used.

## Not verified

- Any response body; any call with credentials.
- That an authenticated call accepts the value `ibl.ai gateway` (the guide allows any "user description, like a user agent"; the unauthenticated check accepted it).
- The JSON shape of `get_scan_results` (the guide links a separate "Scan Results JSON" page, not read).
- The `/api/3.0/fo/appliance/` API the live warning recommends.

## Free test access

Qualys offers a free trial from its website (https://www.qualys.com/free-trial/ , not opened); whether trial accounts include API access was not checked. Nothing was signed up for. There is no public sandbox API.

## Host support needed

None. The fixed `X-Requested-With` header and the Basic header sign-in are both supported.
