# QuickBooks Online

Verified: sources

## What the customer provides

- **An Intuit Developer app.** Sign in at https://developer.intuit.com, create an app for the QuickBooks Online Accounting API and select the `com.intuit.quickbooks.accounting` scope. Copy the production client ID and client secret from the app's Keys & credentials page. Source: https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0
- **A refresh token.** A QuickBooks admin of the company runs the app's authorization code flow once (Intuit's OAuth 2.0 Playground in the developer portal does this without code) and gives the refresh token it returns. There is no read-only scope: `com.intuit.quickbooks.accounting` covers reads and writes. The definition holds only reads, so nothing it can call changes data, but the token itself could. Use a dedicated QuickBooks user whose role is as narrow as the company allows.
- **The realm ID** (the company ID), which the authorization redirect returns as `realmId`. It goes at the end of the base address: `https://quickbooks.api.intuit.com/v3/company/<realmId>`.

## How sign-in works

- `refresh_token` grant against `https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer`, client ID and secret sent as HTTP Basic (`"Basic " + base64(client_id:client_secret)`), body `grant_type=refresh_token&refresh_token=…`. The access token lasts 3,600 seconds and goes in `Authorization: Bearer`.
- The refresh token has a rolling lifetime (`x_refresh_token_expires_in`, 8,640,000 seconds, 100 days, in Intuit's example) and a five-year hard limit; a refresh can return a new refresh token, and the latest one must be used. The host keeps a new refresh token when the token endpoint returns one.
- Source: https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0

## Quirks

- **Realm ID in the path.** Every operation is `/v3/company/<realmId>/…`; the definition puts that prefix in the base address so each tool's path is short (`/query`, `/invoice/{id}`, `/reports/ProfitAndLoss`).
- **One query tool for every list.** Lists are reads through `GET /query?query=<select statement>`: one entity per statement, no OR, JOIN, GROUP BY or projections; `STARTPOSITION` and `MAXRESULTS` page; at most 1,000 results, 100 by default; `SELECT COUNT(*)` counts. Only `=` and `IN` work on `Id`. Source: https://developer.intuit.com/app/developer/qbo/docs/learn/explore-the-quickbooks-online-api/data-queries
- **Minor versions.** Since 1 August 2025 Intuit ignores minor versions below 75 and answers as 75 when none is given; the definition sends none. Source: Intuit's announcement, https://blogs.intuit.com/?p=34635 (read through a search summary, not opened).
- **Response format.** Intuit documents `Accept: application/json` as the header for JSON and shows XML in its query examples. The host does not send an `Accept` header, so answers may come back as XML; see "Host support needed".
- **Report dates.** Each report takes `start_date`/`end_date` (YYYY-MM-DD) or a `date_macro` such as `This Fiscal Year-to-date`; aging reports take `report_date` and `aging_method` (`Report_Date` or `Current`).

## What was verified and how

- **Base URLs, request URI patterns and headers:** https://developer.intuit.com/app/developer/qbo/docs/learn/rest-api-features (read in a browser; the page renders client-side).
- **Single-entity read paths** `invoice`, `bill`, `payment`, `customer`, `vendor`, `account` `/<id>`: each entity's API reference, e.g. https://developer.intuit.com/app/developer/qbo/docs/api/accounting/all-entities/invoice, read in a browser for its `GET /v3/company/<realmID>/<entity>/<id>` line.
- **Report paths and every query parameter listed:** the report references for ProfitAndLoss, BalanceSheet, CashFlow, ARAgingSummary (`/reports/AgedReceivables`) and APAgingSummary (`/reports/AgedPayables`) under https://developer.intuit.com/app/developer/qbo/docs/api/accounting/report-entities/, parameter names copied from the "Query a report" section.
- **Query syntax and limits:** the data-queries page above.
- **Token endpoint, Basic client auth, lifetimes:** the OAuth 2.0 page above.
- `node scripts/library.mjs quickbooks-online --check` passes. Intuit publishes no OpenAPI document for this API, so all 12 tools are hand-written `extra` entries.
- **All 12 tools are GET.** None creates, changes, voids or deletes an invoice, bill, payment or journal entry.
- **No live read was made.** No Intuit account or token was used.

## Not verified

- Whether the API answers JSON or XML when no `Accept` header is sent.
- Rate limits: Intuit's throttling page was not opened, so no figure is given here.
- The exact screen names in the developer portal (Keys & credentials, OAuth 2.0 Playground).
- The minor-version change was read from search-result summaries of Intuit's blog post, not from the post itself.

## Free test access

- A free Intuit Developer account comes with sandbox companies. Sign up at https://developer.intuit.com; sandbox calls go to `https://sandbox-quickbooks.api.intuit.com/v3/company/<sandbox realmId>` (the sandbox base URL is on the report reference pages). The sign-up flow itself was not opened.

## Host support needed

- **An `Accept: application/json` header on every call**, so answers are JSON rather than XML. The `oauth.header` slot could carry it, but that slot is meant for a secret, so it is not used here.
