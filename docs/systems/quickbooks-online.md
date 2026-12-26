# How to connect ibl.ai to QuickBooks Online

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves QuickBooks Online as 12 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read QuickBooks Online with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The QuickBooks Online tile picked under Systems, beside the HTTP API form it fills: name `quickbooks-online`, a base URL of the shape `https://quickbooks.api.intuit.com/v3/company/1234567890`, the sign-in fields, the hint and the first endpoints](screenshots/quickbooks-online.png)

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

## Tools in detail

### `quickbooks_online_query`

`GET /query` · reads

Reads any entity with QuickBooks’ query language, one entity per query: SELECT * FROM Invoice WHERE TxnDate >= '2026-01-01' AND Balance > '0' ORDERBY TxnDate DESC STARTPOSITION 1 MAXRESULTS 100. No OR, JOIN or GROUP BY; SELECT COUNT(*) counts. Entities include Invoice, Bill, Customer, Vendor, Account, Item, Payment, BillPayment, Purchase, Deposit, JournalEntry, Estimate, CompanyInfo.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `query` | query | no | The select statement. Up to 1000 results per query, 100 if MAXRESULTS is left out; page with STARTPOSITION. Only = and IN work on Id; LIKE takes % only. |

### `quickbooks_online_get_invoice`

`GET /invoice/{id}` · reads

Returns one invoice with its lines, customer, due date, balance and linked payments.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The invoice’s Id, as a query returns it. |

### `quickbooks_online_get_bill`

`GET /bill/{id}` · reads

Returns one vendor bill with its lines, due date and balance.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The bill’s Id. |

### `quickbooks_online_get_payment`

`GET /payment/{id}` · reads

Returns one customer payment and the invoices it was applied to.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The payment’s Id. |

### `quickbooks_online_get_customer`

`GET /customer/{id}` · reads

Returns one customer: names, contact details, terms and open balance.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The customer’s Id. |

### `quickbooks_online_get_vendor`

`GET /vendor/{id}` · reads

Returns one vendor: names, contact details, terms and open balance.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The vendor’s Id. |

### `quickbooks_online_get_account`

`GET /account/{id}` · reads

Returns one account of the chart of accounts with its type and current balance.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The account’s Id. |

### `quickbooks_online_report_profit_and_loss`

`GET /reports/ProfitAndLoss` · reads

Returns the profit and loss report for start_date to end_date (YYYY-MM-DD) or a date_macro such as This Fiscal Year-to-date; summarize_column_by splits columns by Month, Quarter, Customers, Classes and more.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `start_date` | query | no | — |
| `end_date` | query | no | — |
| `date_macro` | query | no | — |
| `accounting_method` | query | no | Cash or Accrual. |
| `summarize_column_by` | query | no | Total, Month, Week, Days, Quarter, Year, Customers, Vendors, Classes, Departments, Employees or ProductsAndServices. |
| `customer` | query | no | Comma-separated customer Ids to narrow the report to. |
| `vendor` | query | no | — |
| `item` | query | no | — |
| `class` | query | no | — |
| `department` | query | no | — |
| `sort_order` | query | no | — |

### `quickbooks_online_report_balance_sheet`

`GET /reports/BalanceSheet` · reads

Returns the balance sheet for start_date to end_date (YYYY-MM-DD) or a date_macro; summarize_column_by splits columns by period or segment.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `start_date` | query | no | — |
| `end_date` | query | no | — |
| `date_macro` | query | no | — |
| `accounting_method` | query | no | Cash or Accrual. |
| `summarize_column_by` | query | no | — |
| `customer` | query | no | — |
| `vendor` | query | no | — |
| `item` | query | no | — |
| `class` | query | no | — |
| `department` | query | no | — |
| `sort_order` | query | no | — |

### `quickbooks_online_report_cash_flow`

`GET /reports/CashFlow` · reads

Returns the statement of cash flows for start_date to end_date (YYYY-MM-DD) or a date_macro.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `start_date` | query | no | — |
| `end_date` | query | no | — |
| `date_macro` | query | no | — |
| `summarize_column_by` | query | no | — |
| `customer` | query | no | — |
| `vendor` | query | no | — |
| `item` | query | no | — |
| `class` | query | no | — |
| `department` | query | no | — |
| `sort_order` | query | no | — |

### `quickbooks_online_report_aged_receivables`

`GET /reports/AgedReceivables` · reads

Returns the accounts receivable aging summary as at report_date (YYYY-MM-DD): what each customer owes, by age bucket.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `report_date` | query | no | — |
| `date_macro` | query | no | — |
| `aging_method` | query | no | Report_Date or Current: the date the ages are counted from. |
| `customer` | query | no | — |
| `department` | query | no | — |
| `sort_order` | query | no | — |

### `quickbooks_online_report_aged_payables`

`GET /reports/AgedPayables` · reads

Returns the accounts payable aging summary as at report_date (YYYY-MM-DD): what is owed to each vendor, by age bucket.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `report_date` | query | no | — |
| `date_macro` | query | no | — |
| `aging_method` | query | no | Report_Date or Current: the date the ages are counted from. |
| `vendor` | query | no | — |
| `department` | query | no | — |
| `sort_order` | query | no | — |

## How does the server sign in?

OAuth 2.0 with a refresh token the server keeps and renews; token address `https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: An Intuit Developer app’s client ID and secret, a refresh token from its authorization code grant with the com.intuit.quickbooks.accounting scope, and your company’s realm ID at the end of the base address.

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Refresh token**.
- **Token URL**, filled with `https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `QUICKBOOKS_ONLINE_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**.
- **Refresh Token**: required; it goes to the platform's env file on the server (mode 0600) as `QUICKBOOKS_ONLINE_OAUTH_REFRESH_TOKEN`, read by the gateway alone, which renews it.
- **Credentials in the body** unticked: the client ID and secret go in a Basic header.
- **Second Key Header (optional)**: left empty.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `quickbooks_online_query` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/quickbooks-online/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"quickbooks_online_query","arguments":{}}}'
```

The server makes `GET /query` on QuickBooks Online with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<QuickBooks Online's JSON answer, as text>"
      }
    ]
  }
}
```

The text is QuickBooks Online's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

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

![A deployed server's page, the demo's `institution` server: its endpoint, its tool count and the Connect tab's snippets](screenshots/_deployed-server.png)

![A tool run in the demo server's Playground, with the same sign-in a client would use](screenshots/_playground.png)

## Connect it to Claude, ChatGPT, Gemini and other clients

Once QuickBooks Online's tools are in a deployed server (here named `quickbooks-online`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/quickbooks-online/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `quickbooks_online_query` and so on, only those in the toolsets the key reaches.

The examples use the host `ontology.school.edu`; put your own host, platform and key in their place. Keep the key in an environment variable where the client allows it.

| Client | Sends the header | Reaches a localhost server | Fits |
| --- | --- | --- | --- |
| Claude Code | yes | yes | yes |
| Claude Desktop, claude.ai (custom connector) | yes, as an API key | no: it connects from Anthropic's cloud | yes, on a public HTTPS address on port 443 |
| Claude Desktop (local config, through `mcp-remote`) | yes | yes | yes |
| ChatGPT (developer mode app) | no: OAuth or no sign-in only | no | no |
| OpenAI Responses API (`mcp` tool) | yes, in `headers` | no: it connects from OpenAI | yes, on a public HTTPS address |
| Gemini CLI | yes | yes | yes |
| opencode | yes | yes | yes |
| Cursor | yes | yes | yes |
| VS Code (Copilot agent mode) | yes | yes | yes |

### Claude Code

```bash
claude mcp add --transport http quickbooks-online https://ontology.school.edu/<platform>/quickbooks-online/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"quickbooks-online": {"type": "http", "url": "https://ontology.school.edu/<platform>/quickbooks-online/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `QuickBooks Online` and the URL `https://ontology.school.edu/<platform>/quickbooks-online/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "quickbooks-online": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/quickbooks-online/mcp",
        "--header",
        "Authorization:${AUTH_HEADER}"
      ],
      "env": {
        "AUTH_HEADER": "Api-Token <ibl.ai platform token>"
      }
    }
  }
}
```

Source: https://github.com/geelen/mcp-remote

### ChatGPT

ChatGPT's developer-mode apps (custom MCP servers) offer OAuth, no authentication, or either; they cannot send this server's `Api-Token` header, so ChatGPT itself cannot connect to it today. Source: https://developers.openai.com/api/docs/guides/developer-mode

With the OpenAI API, the Responses API's `mcp` tool does send a header. OpenAI calls the server from its own side, so it must be on a public HTTPS address:

```json
{
  "model": "<model>",
  "input": "Which tools do you have from QuickBooks Online?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "quickbooks_online",
      "server_url": "https://ontology.school.edu/<platform>/quickbooks-online/mcp",
      "headers": {
        "Authorization": "Api-Token <ibl.ai platform token>"
      },
      "require_approval": "always"
    }
  ]
}
```

`require_approval` is `always` by default; `never`, or a list of tool names, relaxes it, and `allowed_tools` keeps the model to some tools. Sources: https://developers.openai.com/api/docs/guides/tools-connectors-mcp and https://developers.openai.com/api/reference/resources/responses/methods/create

### Gemini CLI

`~/.gemini/settings.json` (every project) or `.gemini/settings.json` (this project); `httpUrl` is streamable HTTP:

```json
{
  "mcpServers": {
    "quickbooks-online": {
      "httpUrl": "https://ontology.school.edu/<platform>/quickbooks-online/mcp",
      "headers": {
        "Authorization": "Api-Token <ibl.ai platform token>"
      }
    }
  }
}
```

Source: https://geminicli.com/docs/tools/mcp-server/

### opencode

`opencode.json` in the project, or the global config; current opencode puts servers under `mcp.servers` and needs `oauth: false` for a server signed in by a header, since it tries OAuth on remote servers otherwise:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "quickbooks-online": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/quickbooks-online/mcp",
        "oauth": false,
        "headers": {
          "Authorization": "Api-Token {env:ONTOLOGY_TOKEN}"
        }
      }
    }
  }
}
```

Source: https://opencode.ai/docs/mcp-servers/

### Cursor

`~/.cursor/mcp.json` (every project) or `.cursor/mcp.json` (this project):

```json
{
  "mcpServers": {
    "quickbooks-online": {
      "url": "https://ontology.school.edu/<platform>/quickbooks-online/mcp",
      "headers": {
        "Authorization": "Api-Token ${env:ONTOLOGY_TOKEN}"
      }
    }
  }
}
```

Source: https://cursor.com/docs/mcp

### VS Code (GitHub Copilot agent mode)

`.vscode/mcp.json` in the workspace, or the `mcp.json` of your user profile; VS Code asks for the key once and keeps it:

```json
{
  "inputs": [
    {
      "type": "promptString",
      "id": "ontology-token",
      "description": "ibl.ai platform token",
      "password": true
    }
  ],
  "servers": {
    "quickbooks-online": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/quickbooks-online/mcp",
      "headers": {
        "Authorization": "Api-Token ${input:ontology-token}"
      }
    }
  }
}
```

Source: https://code.visualstudio.com/docs/agents/reference/mcp-configuration

More, with Codex CLI and your own code: [connecting agents and clients](../guides/connect-agents.md).
A worked run with a real client, with screenshots: [connecting opencode](../guides/connect-opencode.md).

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
