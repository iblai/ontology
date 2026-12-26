# How to connect ibl.ai to QuickBooks Online

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves QuickBooks Online as 12 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read QuickBooks Online with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `query` | `GET /query` | Reads any entity with QuickBooks’ query language, one entity per query: SELECT * FROM Invoice WHERE TxnDate >= '2026-01-01' AND Balance > '0' ORDERBY TxnDate DESC STARTPOSITION 1 MAXRESULTS 100. No OR, JOIN or GROUP BY; SELECT COUNT(*) counts. Entities include Invoice, Bill, Customer, Vendor, Account, Item, Payment, BillPayment, Purchase, Deposit, JournalEntry, Estimate, CompanyInfo. |
| `get_invoice` | `GET /invoice/{id}` | Returns one invoice with its lines, customer, due date, balance and linked payments. |
| `get_bill` | `GET /bill/{id}` | Returns one vendor bill with its lines, due date and balance. |
| `get_payment` | `GET /payment/{id}` | Returns one customer payment and the invoices it was applied to. |
| `get_customer` | `GET /customer/{id}` | Returns one customer: names, contact details, terms and open balance. |
| `get_vendor` | `GET /vendor/{id}` | Returns one vendor: names, contact details, terms and open balance. |
| `get_account` | `GET /account/{id}` | Returns one account of the chart of accounts with its type and current balance. |
| `report_profit_and_loss` | `GET /reports/ProfitAndLoss` | Returns the profit and loss report for start_date to end_date (YYYY-MM-DD) or a date_macro such as This Fiscal Year-to-date; summarize_column_by splits columns by Month, Quarter, Customers, Classes and more. |
| `report_balance_sheet` | `GET /reports/BalanceSheet` | Returns the balance sheet for start_date to end_date (YYYY-MM-DD) or a date_macro; summarize_column_by splits columns by period or segment. |
| `report_cash_flow` | `GET /reports/CashFlow` | Returns the statement of cash flows for start_date to end_date (YYYY-MM-DD) or a date_macro. |
| `report_aged_receivables` | `GET /reports/AgedReceivables` | Returns the accounts receivable aging summary as at report_date (YYYY-MM-DD): what each customer owes, by age bucket. |
| `report_aged_payables` | `GET /reports/AgedPayables` | Returns the accounts payable aging summary as at report_date (YYYY-MM-DD): what is owed to each vendor, by age bucket. |

In a deployment each tool's name starts with the system's, e.g. `quickbooks_online_query`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 with a refresh token the server keeps and renews; token address `https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: An Intuit Developer app’s client ID and secret, a refresh token from its authorization code grant with the com.intuit.quickbooks.accounting scope, and your company’s realm ID at the end of the base address.

## What the customer provides

- **An Intuit Developer app.** Sign in at https://developer.intuit.com, create an app for the QuickBooks Online Accounting API and select the `com.intuit.quickbooks.accounting` scope. Copy the production client ID and client secret from the app's Keys & credentials page. Source: https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0
- **A refresh token.** A QuickBooks admin of the company runs the app's authorization code flow once (Intuit's OAuth 2.0 Playground in the developer portal does this without code) and gives the refresh token it returns. There is no read-only scope: `com.intuit.quickbooks.accounting` covers reads and writes. The definition holds only reads, so nothing it can call changes data, but the token itself could. Use a dedicated QuickBooks user whose role is as narrow as the company allows.
- **The realm ID** (the company ID), which the authorization redirect returns as `realmId`. It goes at the end of the base address: `https://quickbooks.api.intuit.com/v3/company/<realmId>`.

## How sign-in works

- `refresh_token` grant against `https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer`, client ID and secret sent as HTTP Basic (`"Basic " + base64(client_id:client_secret)`), body `grant_type=refresh_token&refresh_token=…`. The access token lasts 3,600 seconds and goes in `Authorization: Bearer`.
- The refresh token has a rolling lifetime (`x_refresh_token_expires_in`, 8,640,000 seconds, 100 days, in Intuit's example) and a five-year hard limit; a refresh can return a new refresh token, and the latest one must be used. The host keeps a new refresh token when the token endpoint returns one.
- Source: https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **QuickBooks Online** tile.
2. Enter the address, of the shape `https://quickbooks.api.intuit.com/v3/company/1234567890` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "quickbooks-online",
    "baseUrl": "https://quickbooks.api.intuit.com/v3/company/1234567890",
    "clientId": "…",
    "clientSecret": "${QUICKBOOKS_ONLINE_SECRET}",
    "refreshToken": "${QUICKBOOKS_ONLINE_REFRESH_TOKEN}"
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
