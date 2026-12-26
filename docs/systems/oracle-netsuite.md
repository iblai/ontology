# How to connect ibl.ai to Oracle NetSuite

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Oracle NetSuite as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Oracle NetSuite with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_customers` | `GET /record/v1/customer` | Lists customers: each item is only an id and a link, so read one with its get tool; q filters. |
| `get_customer` | `GET /record/v1/customer/{id}` | Returns one customer: name, contact details, terms, balance and credit limit. |
| `list_vendors` | `GET /record/v1/vendor` | Lists vendors: each item is only an id and a link, so read one with its get tool; q filters. |
| `get_vendor` | `GET /record/v1/vendor/{id}` | Returns one vendor: name, contact details, terms and balance. |
| `list_invoices` | `GET /record/v1/invoice` | Lists customer invoices: each item is only an id and a link, so read one with its get tool; q filters. |
| `get_invoice` | `GET /record/v1/invoice/{id}` | Returns one customer invoice: customer, dates, status, totals and, with expandSubResources, its lines. |
| `list_vendor_bills` | `GET /record/v1/vendorBill` | Lists vendor bills: each item is only an id and a link, so read one with its get tool; q filters. |
| `get_vendor_bill` | `GET /record/v1/vendorBill/{id}` | Returns one vendor bill: vendor, dates, status, totals and, with expandSubResources, its lines. |
| `list_sales_orders` | `GET /record/v1/salesOrder` | Lists sales orders: each item is only an id and a link, so read one with its get tool; q filters. |
| `list_purchase_orders` | `GET /record/v1/purchaseOrder` | Lists purchase orders: each item is only an id and a link, so read one with its get tool; q filters. |
| `list_accounts` | `GET /record/v1/account` | Lists the chart of accounts: each item is only an id and a link, so read one with its get tool; q filters. |
| `list_journal_entries` | `GET /record/v1/journalEntry` | Lists journal entries: each item is only an id and a link, so read one with its get tool; q filters. |
| `list_records` | `GET /record/v1/{recordType}` | Lists the records of any type, e.g. customerPayment, vendorPayment, creditMemo, employee or item: each item is only an id and a link; q filters. |
| `get_record` | `GET /record/v1/{recordType}/{id}` | Returns one record of any type, e.g. a sales order, purchase order, journal entry or account. |
| `list_record_types` | `GET /record/v1/metadata-catalog` | Lists the record types REST web services exposes in this account, custom records included. |

In a deployment each tool's name starts with the system's, e.g. `oracle_netsuite_list_customers`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 with a refresh token the server keeps and renews; token address `/services/rest/auth/oauth2/v1/token`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: An OAuth 2.0 integration record’s client ID and secret, a refresh token from its authorization code grant issued to a read-only role, and your account ID in the base address.

## What the customer provides

- **REST web services and OAuth 2.0 turned on** in the account (Setup > Company > Enable Features > SuiteCloud: REST Web Services and OAuth 2.0). Named from NetSuite's setup; not confirmed on a page fetched for this note.
- **A read-only role** for the integration: View-level permissions on Customers, Vendors, Transactions (Invoice, Bills, Sales Order, Purchase Order, Make Journal Entry) and Accounts, plus the setup permissions REST Web Services and Log in using OAuth 2.0 Access Tokens. NetSuite enforces the role's permissions on every call, so a View-only role is what keeps the agent read-only.
- **An integration record:** Setup > Integration > Manage Integrations > New. On the Authentication subtab tick **Authorization Code Grant** (and, for the future host path below, **Client Credentials (Machine to Machine Grant)**), tick the **REST Web Services** scope, and enter an `https://` redirect URI. The client ID and secret are shown only the first time the record is saved. Source: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157771733782.html
- **A refresh token,** from one run of the authorization code grant by a user signed in with the read-only role: authorize at `https://<accountID>.app.netsuite.com/app/login/oauth2/authorize.nl` with `response_type=code&client_id=…&redirect_uri=…&scope=rest_webservices&state=…`, then trade the code at the token endpoint (`grant_type=authorization_code`). Source for the token endpoint: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_158082518856.html; the authorize URL is from NetSuite's Step One page, not fetched for this note.
- **The account ID** for the base URL `https://<accountID>.suitetalk.api.netsuite.com/services/rest` (a sandbox ID like `1234567_SB1` is written `1234567-sb1` in the host). Example host form from https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_156414087576.html (`demo123.suitetalk.api.netsuite.com/services/rest/...`).

## How sign-in works

- **What this definition does today: the OAuth 2.0 refresh-token grant**, which the host supports:

  ```
  POST https://<accountID>.suitetalk.api.netsuite.com/services/rest/auth/oauth2/v1/token
  Authorization: Basic base64(CLIENT_ID:CLIENT_SECRET)
  Content-Type: application/x-www-form-urlencoded

  grant_type=refresh_token&refresh_token=<refresh token>
  ```

  The access token lasts 60 minutes (`expires_in` is always 3600). Source: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_158082518856.html

- **Its limit, stated plainly:** the refresh token expires. For public clients the validity is set on the integration record, 1 to 720 hours (default 48), and each refresh token is single-use with a new one returned. For a confidential client (client ID and secret, as here) the page's example answer carries no new refresh token, and an older NetSuite page gives seven days' validity. When it lapses the endpoint answers `invalid_grant` and a person must repeat the authorization code grant. Sources: the page above and https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157771733782.html. So this path suits a trial, not unattended production use; see "Host support needed".

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Oracle NetSuite** tile.
2. Enter the address, of the shape `https://1234567.suitetalk.api.netsuite.com/services/rest` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "oracle-netsuite",
    "baseUrl": "https://1234567.suitetalk.api.netsuite.com/services/rest",
    "clientId": "…",
    "clientSecret": "${ORACLE_NETSUITE_SECRET}",
    "refreshToken": "${ORACLE_NETSUITE_REFRESH_TOKEN}"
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

- **Lists return IDs only.** A collection GET returns `items` holding just `id` and a `self` link, plus `count`, `hasMore`, `offset`, `totalResults`; read each record with its get tool. `limit` defaults to and tops out at 1000; `offset` must be a multiple of `limit`; at most 1000 pages (100,000 results without SuiteAnalytics Connect). Source: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_156414087576.html
- **Filtering (`q`)** works on body fields marked `x-ns-filterable`, with operators such as `START_WITH`, `IS`, `ON_OR_AFTER`, `BEFORE`, `GREATER_OR_EQUAL`, `ANY_OF`; values with spaces are quoted, dates are written `"1/1/2026"`, AND binds tighter than OR, and joins are not supported. Source: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1545222128.html
- **Sublists** (invoice lines and the like) come as links unless `expandSubResources=true`; `fields` narrows the answer. Source: the REST API Browser entries for `GET /{record}/{id}` (below).
- **No SuiteQL tool.** SuiteQL (`POST /services/rest/query/v1/suiteql`) is the best way to read NetSuite in bulk, but NetSuite requires the header `Prefer: transient` on it, which the host cannot send today. Source: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157909186990.html (per search-result summary; the page itself was not read in full).
- **Concurrency.** NetSuite governs concurrent web-services requests per account by its service tier and answers 429 past the limit; the exact numbers were not checked.
- **Version** is in the path (`record/v1`); record fields follow the account's release.

## What was verified and how

- **No public OpenAPI document.** Each account serves its own (`GET /record/v1/metadata-catalog` with `Accept: application/swagger+json`), which needs a sign-in, so every tool is an `extra` entry.
- **Every record path and query parameter** was checked against Oracle's NetSuite REST API Browser, Record API, release 2026.1: https://system.netsuite.com/help/helpcenter/en_US/APIs/REST_API_Browser/record/v1/2026.1/index.html (its content loads from `chunks/data00.part` … `data27.part` beside it, which were read). For each of customer, vendor, invoice, vendorBill, salesOrder, purchaseOrder, account and journalEntry it lists `GET /{record}` with `q`, `limit`, `offset` and `GET /{record}/{id}` with `expandSubResources`, `simpleEnumFormat`, `fields`; customerPayment, vendorPayment, creditMemo and employee follow the same pattern, which `list_records` and `get_record` rely on.
- **The metadata catalog** and its `select` parameter: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1540810174.html
- **All 15 tools are GET.** None creates or changes an invoice, bill, payment or journal entry.
- `node scripts/library.mjs oracle-netsuite --check` passes.
- **No live read was made.**

## Not verified

- **No live call.**
- **The confidential-client refresh token's lifetime and whether it rotates** (see above).
- **The Enable Features path, the role permission names and the authorize URL** are from NetSuite's documentation set as commonly cited, not from pages fetched for this note.

## Free test access

- **None self-service.** NetSuite has no public free trial or sandbox. Customers can test in a sandbox account (a paid add-on) or a release-preview account; software partners get development accounts through the SuiteCloud Developer Network. Not confirmed on an Oracle page fetched for this note.

## Host support needed

- **For unattended use: OAuth 2.0 client credentials with a signed JWT assertion** (NetSuite's machine-to-machine flow). Exactly what the host would have to do:
  1. Hold a private key (RSA for PS256/384/512, or EC for ES256/384/512) whose certificate the customer uploads under Setup > Integration > OAuth 2.0 Client Credentials (M2M) Setup, mapping it to the integration record, a user and the read-only role; NetSuite returns a **Certificate ID**.
  2. For each token, build a JWT with header `typ: JWT`, `alg` one of `PS256`, `PS384`, `PS512`, `ES256`, `ES384`, `ES512`, `kid` = the Certificate ID; payload `iss` = the integration's client ID, `scope` = `rest_webservices`, `aud` = the token endpoint URL, `iat` = now, `exp` less than 60 minutes after `iat`; sign it with the private key. Source: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_162790605110.html
  3. Post `grant_type=client_credentials&client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer&client_assertion=<jwt>` (form-encoded) to `https://<accountID>.suitetalk.api.netsuite.com/services/rest/auth/oauth2/v1/token`; the access token lasts 60 minutes and there is no refresh token. Source: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_162755359851.html
  - The host's `HostApiOAuth` has no grant for this and no place for a private key or certificate ID today.
- **Token-based authentication (OAuth 1.0a)**, NetSuite's older method, signs every request with HMAC-SHA256 from four secrets (consumer key and secret, token ID and secret) plus the account ID as realm; the host does not do per-request signing either. The M2M flow above is the better target.
- **For SuiteQL: a fixed extra header per endpoint** (`Prefer: transient`), which would let a `run_suiteql` tool be added.
