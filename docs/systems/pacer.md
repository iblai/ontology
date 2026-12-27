# PACER Case Locator and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**PACER Case Locator has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

**No pick file has been written for `pacer`.** The PACER Case Locator (PCL) API is documented by the federal judiciary itself, but its sign-in is a session log-in that fits none of the host's sign-ins, and every search is billed per page, which this library does not build tools for.

## What the customer provides

A PACER account: a production account from https://pacer.uscourts.gov , or a separate QA account from https://qa-pacer.uscourts.gov for testing, its user name and password, and a client code if the account requires one for searching. Sources: PACER Authentication API user guide (https://pacer.uscourts.gov/sites/default/files/files/PACER%20Authentication%20API-Document_0.pdf ) and PCL API user guide (https://pacer.uscourts.gov/sites/default/files/files/PCL-API-10-2026.pdf ), both linked from https://pacer.uscourts.gov/help/pacer/pacer-case-locator-pcl-api-user-guide .

## How sign-in works

- `POST https://pacer.login.uscourts.gov/services/cso-auth` (QA: `qa-login.uscourts.gov`) with a JSON or XML body holding `loginId`, `password`, an optional `clientCode`, and `redactFlag: "1"` for filers. The answer holds `loginResult`, `nextGenCSO` (a 128-character token) and `errorDescription` (authentication guide).
- PCL calls send the token in an `X-NEXT-GEN-CSO` header. It "is valid for an indeterminant period and should be used until it expires. Once the token expires, a new X-NEXT-GEN-CSO token is returned in the header of the response" (PCL guide, section 6). PACER asks scripts not to authenticate on every search.

Why it does not fit: the log-in is a custom JSON call with the password in the body, returning a custom token; none of the host's grants sends it. A header sign-in (`X-NEXT-GEN-CSO: ` with a pasted token) would work only until PACER re-issues the token, and the host does not pick up the new token from response headers.

## Quirks

- **Searches cost money.** Production searches are billable; each result carries `billablePages` and `searchFee` (".10" in the guide's samples). QA searches are not billable.
- **Searches are POSTs**: `POST https://pcl.uscourts.gov/pcl-public-api/rest/cases/find` and `/parties/find` with a JSON or XML criteria body and `?page=` for further pages; batch jobs use `POST /cases/download`, `GET /cases/download/status/{reportId}`, `GET /cases/download/{reportId}`, `GET /cases/reports` and `DELETE /cases/reports/{reportId}` (PCL guide). QA host: `qa-pcl.uscourts.gov`.
- Concurrent and stored batch jobs are limited (PCL guide).

## What was verified and how

- Both PDF guides were read (text extracted) on 2026-12-26; the hosts, paths, header name, token behaviour and fees above are from them.
- `GET https://pcl.uscourts.gov/pcl-public-api/rest/cases/reports` and the same on `qa-pcl.uscourts.gov` answered 401 `{"status":401,"message":"Unauthorized user"}` without a token, confirming hosts and path. No log-in was attempted and no search was run.

## Not verified

- Any response with a token.
- How long a `nextGenCSO` token lasts in practice.

## Free test access

PACER's QA environment is for API testing: it "contains a subset of test PCL data and searches are not billable", and a QA account, separate from production accounts, is registered at https://qa-pacer.uscourts.gov (PCL guide, section 2).

## Host support needed

1. A sign-in that posts a JSON body (user name, password, optional client code) to a log-in URL, reads the token from a named field of the answer (`nextGenCSO`), and sends it in a named header (`X-NEXT-GEN-CSO`), renewing it when the API returns a new one in that header or answers 401.
2. A policy decision on billed searches: even with the sign-in, every production `cases/find` or `parties/find` call costs the customer money, so tools would need to make that cost plain or be limited to QA.
