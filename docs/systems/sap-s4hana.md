# How to connect ibl.ai to SAP S/4HANA Cloud

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves SAP S/4HANA Cloud as 12 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read SAP S/4HANA Cloud with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The SAP S/4HANA Cloud tile picked under Systems, beside the HTTP API form it fills: name `sap-s4hana`, a base URL of the shape `https://my123456-api.s4hana.cloud.sap`, the sign-in fields, the hint and the first endpoints](screenshots/sap-s4hana.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_business_partners` | `GET /sap/opu/odata/sap/API_BUSINESS_PARTNER/A_BusinessPartner` | Lists business partners: the people and organizations that are customers, suppliers or both. |
| `list_customers` | `GET /sap/opu/odata/sap/API_BUSINESS_PARTNER/A_Customer` | Lists customers. |
| `list_suppliers` | `GET /sap/opu/odata/sap/API_BUSINESS_PARTNER/A_Supplier` | Lists suppliers. |
| `list_journal_entry_items` | `GET /sap/opu/odata/sap/API_JOURNALENTRYITEMBASIC_SRV/A_JournalEntryItemBasic` | Lists general-ledger journal entry line items with their amounts, accounts, cost centers and profit centers. |
| `list_gl_accounts` | `GET /sap/opu/odata/sap/API_JOURNALENTRYITEMBASIC_SRV/A_GLAccountInChartOfAccounts` | Lists the general-ledger accounts of a chart of accounts. |
| `list_company_codes` | `GET /sap/opu/odata/sap/API_JOURNALENTRYITEMBASIC_SRV/A_CompanyCode` | Lists company codes: the legal entities the books are kept for. |
| `list_profit_centers` | `GET /sap/opu/odata/sap/API_JOURNALENTRYITEMBASIC_SRV/A_ProfitCenter` | Lists profit centers. |
| `list_cost_centers` | `GET /sap/opu/odata/sap/API_COSTCENTER_SRV/A_CostCenter` | Lists cost centers with their category, company code and validity. |
| `list_sales_orders` | `GET /sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder` | Lists sales orders with their customer, net amount and status. |
| `list_sales_order_items` | `GET /sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrderItem` | Lists sales order line items. |
| `list_billing_documents` | `GET /sap/opu/odata/sap/API_BILLING_DOCUMENT_SRV/A_BillingDocument` | Lists billing documents (customer invoices and credit memos) with their payer, net amount and posting status. |
| `list_purchase_orders` | `GET /sap/opu/odata/sap/API_PURCHASEORDER_PROCESS_SRV/A_PurchaseOrder` | Lists purchase orders with their supplier, company code and date. |

In a deployment each tool's name starts with the system's, e.g. `sap_s4hana_list_business_partners`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `sap_s4hana_list_business_partners`

`GET /sap/opu/odata/sap/API_BUSINESS_PARTNER/A_BusinessPartner` · reads

Lists business partners: the people and organizations that are customers, suppliers or both.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$filter` | query | no | An OData filter, e.g. BusinessPartnerCategory eq '2' and LastChangeDate ge datetime'2026-01-01T00:00:00'. |
| `$select` | query | no | Properties to return, comma-separated, e.g. BusinessPartner,BusinessPartnerFullName,BusinessPartnerCategory. |
| `$orderby` | query | no | — |
| `$top` | query | no | How many to return; keep it small, e.g. 50. |
| `$skip` | query | no | How many to skip, for the next page. |
| `$inlinecount` | query | no | allpages to include the total count. |
| `$format` | query | no | json; the default is XML. |

### `sap_s4hana_list_customers`

`GET /sap/opu/odata/sap/API_BUSINESS_PARTNER/A_Customer` · reads

Lists customers.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$filter` | query | no | An OData filter, e.g. CustomerName eq 'Acme Corp'. |
| `$select` | query | no | Properties to return, comma-separated, e.g. Customer,CustomerName,CreationDate. |
| `$orderby` | query | no | — |
| `$top` | query | no | How many to return; keep it small, e.g. 50. |
| `$skip` | query | no | How many to skip, for the next page. |
| `$inlinecount` | query | no | allpages to include the total count. |
| `$format` | query | no | json; the default is XML. |

### `sap_s4hana_list_suppliers`

`GET /sap/opu/odata/sap/API_BUSINESS_PARTNER/A_Supplier` · reads

Lists suppliers.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$filter` | query | no | An OData filter, e.g. SupplierName eq 'Acme Corp'. |
| `$select` | query | no | Properties to return, comma-separated, e.g. Supplier,SupplierName,CreationDate. |
| `$orderby` | query | no | — |
| `$top` | query | no | How many to return; keep it small, e.g. 50. |
| `$skip` | query | no | How many to skip, for the next page. |
| `$inlinecount` | query | no | allpages to include the total count. |
| `$format` | query | no | json; the default is XML. |

### `sap_s4hana_list_journal_entry_items`

`GET /sap/opu/odata/sap/API_JOURNALENTRYITEMBASIC_SRV/A_JournalEntryItemBasic` · reads

Lists general-ledger journal entry line items with their amounts, accounts, cost centers and profit centers.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$filter` | query | no | An OData filter, e.g. CompanyCode eq '1010' and LedgerFiscalYear eq '2026' and GLAccount eq '0000400000'. |
| `$select` | query | no | Properties to return, comma-separated, e.g. CompanyCode,GLAccount,GLAccountName,CostCenter,FiscalYearPeriod,AmountInCompanyCodeCurrency,CompanyCodeCurrency. |
| `$orderby` | query | no | — |
| `$top` | query | no | How many to return; keep it small, e.g. 50. |
| `$skip` | query | no | How many to skip, for the next page. |
| `$inlinecount` | query | no | allpages to include the total count. |
| `$format` | query | no | json; the default is XML. |

### `sap_s4hana_list_gl_accounts`

`GET /sap/opu/odata/sap/API_JOURNALENTRYITEMBASIC_SRV/A_GLAccountInChartOfAccounts` · reads

Lists the general-ledger accounts of a chart of accounts.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$filter` | query | no | An OData filter, e.g. ChartOfAccounts eq 'YCOA'. |
| `$select` | query | no | Properties to return, comma-separated, e.g. ChartOfAccounts,GLAccount. |
| `$orderby` | query | no | — |
| `$top` | query | no | How many to return; keep it small, e.g. 50. |
| `$skip` | query | no | How many to skip, for the next page. |
| `$inlinecount` | query | no | allpages to include the total count. |
| `$format` | query | no | json; the default is XML. |

### `sap_s4hana_list_company_codes`

`GET /sap/opu/odata/sap/API_JOURNALENTRYITEMBASIC_SRV/A_CompanyCode` · reads

Lists company codes: the legal entities the books are kept for.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$filter` | query | no | An OData filter, e.g. CompanyCode eq '1010'. |
| `$select` | query | no | Properties to return, comma-separated, e.g. CompanyCode,CompanyCodeName. |
| `$orderby` | query | no | — |
| `$top` | query | no | How many to return; keep it small, e.g. 50. |
| `$skip` | query | no | How many to skip, for the next page. |
| `$inlinecount` | query | no | allpages to include the total count. |
| `$format` | query | no | json; the default is XML. |

### `sap_s4hana_list_profit_centers`

`GET /sap/opu/odata/sap/API_JOURNALENTRYITEMBASIC_SRV/A_ProfitCenter` · reads

Lists profit centers.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$filter` | query | no | An OData filter, e.g. ControllingArea eq 'A000'. |
| `$select` | query | no | Properties to return, comma-separated, e.g. ControllingArea,ProfitCenter,ValidityEndDate. |
| `$orderby` | query | no | — |
| `$top` | query | no | How many to return; keep it small, e.g. 50. |
| `$skip` | query | no | How many to skip, for the next page. |
| `$inlinecount` | query | no | allpages to include the total count. |
| `$format` | query | no | json; the default is XML. |

### `sap_s4hana_list_cost_centers`

`GET /sap/opu/odata/sap/API_COSTCENTER_SRV/A_CostCenter` · reads

Lists cost centers with their category, company code and validity.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$filter` | query | no | An OData filter, e.g. ControllingArea eq 'A000' and CompanyCode eq '1010'. |
| `$select` | query | no | Properties to return, comma-separated, e.g. ControllingArea,CostCenter,CostCenterCategory,CompanyCode,ValidityEndDate. |
| `$orderby` | query | no | — |
| `$top` | query | no | How many to return; keep it small, e.g. 50. |
| `$skip` | query | no | How many to skip, for the next page. |
| `$inlinecount` | query | no | allpages to include the total count. |
| `$format` | query | no | json; the default is XML. |

### `sap_s4hana_list_sales_orders`

`GET /sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder` · reads

Lists sales orders with their customer, net amount and status.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$filter` | query | no | An OData filter, e.g. SoldToParty eq '17100001' and CreationDate ge datetime'2026-01-01T00:00:00'. |
| `$select` | query | no | Properties to return, comma-separated, e.g. SalesOrder,SoldToParty,CreationDate,TotalNetAmount,TransactionCurrency,OverallSDProcessStatus. |
| `$orderby` | query | no | — |
| `$top` | query | no | How many to return; keep it small, e.g. 50. |
| `$skip` | query | no | How many to skip, for the next page. |
| `$inlinecount` | query | no | allpages to include the total count. |
| `$format` | query | no | json; the default is XML. |

### `sap_s4hana_list_sales_order_items`

`GET /sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrderItem` · reads

Lists sales order line items.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$filter` | query | no | An OData filter, e.g. SalesOrder eq '1234'. |
| `$select` | query | no | Properties to return, comma-separated, e.g. SalesOrder,SalesOrderItem,Material,RequestedQuantity,NetAmount. |
| `$orderby` | query | no | — |
| `$top` | query | no | How many to return; keep it small, e.g. 50. |
| `$skip` | query | no | How many to skip, for the next page. |
| `$inlinecount` | query | no | allpages to include the total count. |
| `$format` | query | no | json; the default is XML. |

### `sap_s4hana_list_billing_documents`

`GET /sap/opu/odata/sap/API_BILLING_DOCUMENT_SRV/A_BillingDocument` · reads

Lists billing documents (customer invoices and credit memos) with their payer, net amount and posting status.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$filter` | query | no | An OData filter, e.g. BillingDocumentDate ge datetime'2026-01-01T00:00:00' and PayerParty eq '17100001'. |
| `$select` | query | no | Properties to return, comma-separated, e.g. BillingDocument,BillingDocumentDate,PayerParty,TotalNetAmount,TransactionCurrency,AccountingPostingStatus. |
| `$orderby` | query | no | — |
| `$top` | query | no | How many to return; keep it small, e.g. 50. |
| `$skip` | query | no | How many to skip, for the next page. |
| `$inlinecount` | query | no | allpages to include the total count. |
| `$format` | query | no | json; the default is XML. |

### `sap_s4hana_list_purchase_orders`

`GET /sap/opu/odata/sap/API_PURCHASEORDER_PROCESS_SRV/A_PurchaseOrder` · reads

Lists purchase orders with their supplier, company code and date.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$filter` | query | no | An OData filter, e.g. Supplier eq '17300001' and PurchaseOrderDate ge datetime'2026-01-01T00:00:00'. |
| `$select` | query | no | Properties to return, comma-separated, e.g. PurchaseOrder,Supplier,CompanyCode,PurchaseOrderDate. |
| `$orderby` | query | no | — |
| `$top` | query | no | How many to return; keep it small, e.g. 50. |
| `$skip` | query | no | How many to skip, for the next page. |
| `$inlinecount` | query | no | allpages to include the total count. |
| `$format` | query | no | json; the default is XML. |

## How does the server sign in?

One fixed header on every call: `Authorization: Basic <key>`.

What to have ready: A communication user’s name and password, base64-encoded as user:password, from a communication arrangement for each API below, and your system’s API host.

What the form asks for once the tile is picked:

- **Upstream Auth Header**, filled with `Authorization: Basic `: add the key after it. On save the key goes to the platform's env file on the server (mode 0600) as `SAP_S4HANA_API_KEY`; the stored definition keeps only `Authorization: Basic ${SAP_S4HANA_API_KEY}`.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `sap_s4hana_list_business_partners` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/sap-s4hana/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"sap_s4hana_list_business_partners","arguments":{}}}'
```

The server makes `GET /sap/opu/odata/sap/API_BUSINESS_PARTNER/A_BusinessPartner` on SAP S/4HANA Cloud with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<SAP S/4HANA Cloud's JSON answer, as text>"
      }
    ]
  }
}
```

The text is SAP S/4HANA Cloud's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

- **A communication user, system and arrangement** in S/4HANA Cloud (Public Edition), set up by an administrator in the Fiori launchpad:
  1. **Maintain Communication Users**: create a user with a long generated password.
  2. **Communication Systems**: create a system for the agent and add that user as its inbound user, authentication method User ID and Password.
  3. **Communication Arrangements**: for each API below, create an arrangement from the communication scenario the SAP Business Accelerator Hub names for that API (on each API's page at https://api.sap.com, "Configuration Details"), pointing at the system. Where the arrangement offers a read-only or restricted access option for an inbound service, choose it.
  - The base64 of `user:password` is what goes into the host (the hint says so).
  - These app names are from SAP's standard Fiori apps for communication management; not confirmed on a page fetched for this note.
- **The API host**, e.g. `https://my123456-api.s4hana.cloud.sap`; each arrangement's overview shows the service URL (older tenants use `https://my123456-api.s4hana.ondemand.com`). Not confirmed on a page fetched for this note.
- **Read-only.** All 12 tools are GET. What really keeps the agent from posting is the arrangements: only arrange the APIs listed here and, where offered, restrict them to read access.

## How sign-in works

- **One fixed header**, which the host supports: `Authorization: Basic base64(user:password)` on every request. No token exchange.
- S/4HANA Cloud also accepts client certificates and OAuth 2.0 (authorization code or SAML bearer) for inbound communication; none of those is used here.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **SAP S/4HANA Cloud** tile.
2. Enter the address, of the shape `https://my123456-api.s4hana.cloud.sap` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "sap-s4hana",
    "baseUrl": "https://my123456-api.s4hana.cloud.sap",
    "key": "${SAP_S4HANA_KEY}"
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

Once SAP S/4HANA Cloud's tools are in a deployed server (here named `sap-s4hana`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/sap-s4hana/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `sap_s4hana_list_business_partners` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http sap-s4hana https://ontology.school.edu/<platform>/sap-s4hana/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"sap-s4hana": {"type": "http", "url": "https://ontology.school.edu/<platform>/sap-s4hana/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `SAP S/4HANA Cloud` and the URL `https://ontology.school.edu/<platform>/sap-s4hana/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "sap-s4hana": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/sap-s4hana/mcp",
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
  "input": "Which tools do you have from SAP S/4HANA Cloud?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "sap_s4hana",
      "server_url": "https://ontology.school.edu/<platform>/sap-s4hana/mcp",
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
    "sap-s4hana": {
      "httpUrl": "https://ontology.school.edu/<platform>/sap-s4hana/mcp",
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
      "sap-s4hana": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/sap-s4hana/mcp",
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
    "sap-s4hana": {
      "url": "https://ontology.school.edu/<platform>/sap-s4hana/mcp",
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
    "sap-s4hana": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/sap-s4hana/mcp",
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

- **OData v2.** Each tool is an entity set of an OData v2 service under `/sap/opu/odata/sap/<SERVICE>/`. Query options are `$filter`, `$select`, `$orderby`, `$top`, `$skip`, `$inlinecount=allpages` and `$format=json` (the default answer is XML unless JSON is asked for). Date literals look like `datetime'2026-01-01T00:00:00'`.
- **No get-by-key tools.** An OData v2 key read is `A_BusinessPartner('17100001')`, a path segment with parentheses and quotes that a tool's path cannot carry, so a single record is read by `$filter` on its key with `$top=1`.
- **Always `$select` and `$top`.** Entity sets such as `A_JournalEntryItemBasic` are very large; ask for few properties and page with `$skip`.
- **Rate limits:** SAP publishes no per-API numeric limit for S/4HANA Cloud inbound OData; not checked.

## What was verified and how

- **No OpenAPI document could be read.** The SAP Business Accelerator Hub (https://api.sap.com) serves its OpenAPI and EDMX files only after sign-in (an anonymous request is redirected to the login page), so every tool is an `extra` entry.
- **Service paths, entity sets and property names** were checked against SAP's own Virtual Data Model packages for the SAP Cloud SDK for JavaScript, which SAP generated from the Business Accelerator Hub's service definitions, version 2.1.0 on npm:
  - `@sap/cloud-sdk-vdm-business-partner-service`: path `/sap/opu/odata/sap/API_BUSINESS_PARTNER`, entity sets `A_BusinessPartner`, `A_Customer`, `A_Supplier`; properties used in the examples (`BusinessPartnerFullName`, `BusinessPartnerCategory`, `LastChangeDate`, `CustomerName`, `SupplierName`, `CreationDate`).
  - `@sap/cloud-sdk-vdm-journal-entry-item-basic-service` (published 2026-05-21): path `/sap/opu/odata/sap/API_JOURNALENTRYITEMBASIC_SRV`, entity sets `A_JournalEntryItemBasic`, `A_GLAccountInChartOfAccounts`, `A_CompanyCode`, `A_ProfitCenter`; properties `CompanyCode`, `LedgerFiscalYear`, `GLAccount`, `GLAccountName`, `CostCenter`, `FiscalYearPeriod`, `AmountInCompanyCodeCurrency`, `CompanyCodeCurrency`, `CompanyCodeName`, `ChartOfAccounts`, `ControllingArea`, `ProfitCenter`, `ValidityEndDate`.
  - `@sap/cloud-sdk-vdm-cost-center-service`: `/sap/opu/odata/sap/API_COSTCENTER_SRV`, `A_CostCenter`.
  - `@sap/cloud-sdk-vdm-sales-order-service`: `/sap/opu/odata/sap/API_SALES_ORDER_SRV`, `A_SalesOrder`, `A_SalesOrderItem`.
  - `@sap/cloud-sdk-vdm-billing-document-service`: `/sap/opu/odata/sap/API_BILLING_DOCUMENT_SRV`, `A_BillingDocument`.
  - `@sap/cloud-sdk-vdm-purchase-order-service`: `/sap/opu/odata/sap/API_PURCHASEORDER_PROCESS_SRV`, `A_PurchaseOrder`.
  - Each package's `*Api.js` sets `_defaultServicePath` and each entity class `_entityName`; property names were matched in the `*Api.js` field lists.
- **The sandbox exists and needs a key:** `GET https://sandbox.api.sap.com/s4hanacloud/sap/opu/odata/sap/API_BUSINESS_PARTNER/$metadata` without a key answered 401 on 2026-12-26.
- `node scripts/library.mjs sap-s4hana --check` passes (it checks names and path shapes, not SAP).
- **No live read with data was made.**

## Not verified

- **Whether each API is still active, not deprecated,** on the current Business Accelerator Hub. All but one of the npm packages date from November 2022; in particular SAP has been moving purchase orders to an OData v4 API, and `API_PURCHASEORDER_PROCESS_SRV` may be marked deprecated for S/4HANA Cloud Public Edition. Check each API's state on its Hub page before offering the definition.
- **The communication scenario IDs** for each API, and whether each offers read-only inbound access.
- **The API host format** and the Fiori app names above.
- **Example values** in the notes (company code `1010`, chart of accounts `YCOA`, controlling area `A000`, partner numbers) are typical of SAP's preconfigured content, not checked against a system.

## Free test access

- **SAP Business Accelerator Hub sandbox:** with a free SAP account, every S/4HANA Cloud API page offers "Try Out" against SAP's sandbox at `https://sandbox.api.sap.com/s4hanacloud` with an API key sent as the header `APIKey: <key>` (the key is shown under the account's settings on the Hub). That fits the host's one fixed header: base URL `https://sandbox.api.sap.com/s4hanacloud`, header `APIKey: `. The sandbox is read-mostly sample data. Sign-up: https://api.sap.com (Log On, then Register).
- **SAP S/4HANA Cloud Public Edition trial:** a free 14-day guided trial at https://www.sap.com/products/erp/s4hana/trial.html; whether a trial lets an administrator create communication arrangements was not checked.
