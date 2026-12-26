# How to connect ibl.ai to Xero

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Xero as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Xero with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `get_organisation` | `GET /Organisation` | Returns the connected organisation: its name, legal name, base currency, country, financial year end and tax settings. |
| `list_accounts` | `GET /Accounts` | Lists the chart of accounts; where filters, e.g. Type=="BANK" or Status=="ACTIVE", and order sorts, e.g. Name ASC. |
| `list_contacts` | `GET /Contacts` | Lists customers and suppliers, 100 to a page or up to 1000 by pageSize; searchTerm matches name, first and last name, contact number and email; summaryOnly=true leaves out heavy fields. |
| `get_contact` | `GET /Contacts/{ContactID}` | Returns one contact with its addresses, phones, balances and payment terms. |
| `list_invoices` | `GET /Invoices` | Lists sales invoices (Type ACCREC) and purchase bills (ACCPAY), 100 to a page or up to 1000 by pageSize; Statuses takes a comma-separated list such as AUTHORISED,PAID; where filters, e.g. Date>=DateTime(2026,01,01). |
| `get_invoice` | `GET /Invoices/{InvoiceID}` | Returns one invoice or bill with its line items, payments, credit notes and amount due. |
| `list_credit_notes` | `GET /CreditNotes` | Lists credit notes, 100 to a page or up to 1000 by pageSize. |
| `list_payments` | `GET /Payments` | Lists payments made against invoices and credit notes, 100 to a page or up to 1000 by pageSize; where filters, e.g. Status=="AUTHORISED". |
| `list_bank_transactions` | `GET /BankTransactions` | Lists spend-money and receive-money transactions on bank accounts, 100 to a page or up to 1000 by pageSize. |
| `report_profit_and_loss` | `GET /Reports/ProfitAndLoss` | Returns the profit and loss report between fromDate and toDate (YYYY-MM-DD); periods and timeframe (MONTH, QUARTER, YEAR) add comparison columns. |
| `report_balance_sheet` | `GET /Reports/BalanceSheet` | Returns the balance sheet as at date (YYYY-MM-DD); periods and timeframe add comparison columns. |
| `report_trial_balance` | `GET /Reports/TrialBalance` | Returns the trial balance as at date (YYYY-MM-DD). |
| `report_aged_receivables` | `GET /Reports/AgedReceivablesByContact` | Returns what one customer owes, aged into periods, for contactId; date is the as-at date. |
| `report_aged_payables` | `GET /Reports/AgedPayablesByContact` | Returns what is owed to one supplier, aged into periods, for contactId; date is the as-at date. |
| `report_bank_summary` | `GET /Reports/BankSummary` | Returns each bank account’s opening balance, cash received, cash spent and closing balance between fromDate and toDate. |

In a deployment each tool's name starts with the system's, e.g. `xero_get_organisation`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 client credentials; token address `https://identity.xero.com/connect/token`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: A Single Organisation App’s client ID and secret from Xero’s My Apps (Just my organisation, client credentials), authorised once for your organisation, with only the read scopes below.

## What the customer provides

- **A client ID and secret of a Xero app that signs in with client credentials.** From 1 December 2026 Xero no longer lets anyone create a Custom Connection; existing ones keep working until September 2027. The replacement for a single company's own integration is a Single Organisation App ("Just my organisation" when creating the app at https://developer.xero.com/app/manage). Xero says client credentials need a paid plan and that only the organisation's owner can create the connection. Sources: https://developer.xero.com/documentation/guides/oauth2/custom-connections/ and https://developer.xero.com/faq/custom-integration
- **Read scopes only.** Select exactly the scopes in the definition's `scope`: `accounting.settings.read`, `accounting.contacts.read`, `accounting.invoices.read`, `accounting.payments.read`, `accounting.banktransactions.read` and the six `accounting.reports.*.read` scopes. These are Xero's granular scopes; the broad `accounting.transactions` style is being retired (until September 2027). Source: https://developer.xero.com/documentation/guides/oauth2/scopes

## How sign-in works

- `client_credentials` grant at `https://identity.xero.com/connect/token`, client ID and secret as HTTP Basic, the scopes in the body. The access token lasts 30 minutes and goes in `Authorization: Bearer`. Source: https://developer.xero.com/documentation/guides/oauth2/client-credentials

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Xero** tile.
2. Enter the address (`https://api.xero.com/api.xro/2.0` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "xero",
    "clientId": "…",
    "clientSecret": "${XERO_SECRET}"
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

- **JSON needs an Accept header.** The Accounting API answers XML by default; JSON needs `Accept: application/json`. The host sends no Accept header (see "Host support needed"). Source: https://developer.xero.com/documentation/api/accounting/requests-and-responses
- **Tenant header.** Xero's FAQ says a custom connection does not need the `xero-tenant-id` header, because the token is bound to one organisation. Whether a Single Organisation App needs it was not confirmed.
- **Paging.** List endpoints take `page`, and `pageSize` (default 100, up to 1,000).
- **Rate limits.** 5 concurrent calls, 60 a minute and 1,000 a day per organisation on free plans, 5,000 a day on paid plans, 10,000 a minute across an app; a 429 carries `Retry-After`. Source: https://developer.xero.com/documentation/guides/oauth2/limits/
- **Aged receivables needs a contact.** `report_aged_receivables` (and payables) take a required `contactId`, per the spec.

## What was verified and how

- **All 15 operations, paths and parameters** come from Xero's own OpenAPI document, https://raw.githubusercontent.com/XeroAPI/Xero-OpenAPI/master/xero_accounting.yaml (version 21.0.0), read and filtered with the builder. `node scripts/library.mjs xero --check` passes with 15 endpoints.
- **All 15 tools are GET.** None creates or changes an invoice, payment, bank transaction or journal.
- Sign-in, scopes, limits and the Custom Connection retirement: the developer.xero.com pages linked above, read in a browser.
- **No live read was made.** No Xero account or token was used.

## Not verified

- Whether a Single Organisation App's token needs `xero-tenant-id` on each call.
- The JSON-versus-XML behaviour without an Accept header against the live API.
- That the Demo Company can be connected through a Single Organisation App with client credentials.

## Free test access

- A free developer account at https://developer.xero.com comes with the Demo Company for development. Client credentials are said to need a paid plan, so a free test may need the authorization code flow instead, which this definition does not use.

## Host support needed

- **An `Accept: application/json` header on every call**, without which Xero answers XML.
- **Possibly a `xero-tenant-id` header** holding the organisation ID, if a Single Organisation App needs it.

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/XeroAPI/Xero-OpenAPI/master/xero_accounting.yaml (version 21.0.0)
