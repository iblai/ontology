# How to connect ibl.ai to Stripe

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Stripe as 16 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Stripe with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `get_balance` | `GET /v1/balance` | Returns the account’s balance: what is available and what is pending, by currency. |
| `list_balance_transactions` | `GET /v1/balance_transactions` | Lists the movements in the account’s balance, newest first: charges, refunds, fees, payouts; payout narrows to the ones a payout settled. |
| `list_charges` | `GET /v1/charges` | Lists charges, newest first. |
| `search_charges` | `GET /v1/charges/search` | Searches charges with Stripe’s search syntax, e.g. status:'failed' AND created>1735689600; page takes the next_page of the answer before. |
| `get_charge` | `GET /v1/charges/{charge}` | Returns one charge. |
| `list_customers` | `GET /v1/customers` | Lists customers, newest first; email matches one address exactly. |
| `search_customers` | `GET /v1/customers/search` | Searches customers with Stripe’s search syntax, e.g. name~'Rivera' or email:'ana@example.com'; page takes the next_page of the answer before. |
| `get_customer` | `GET /v1/customers/{customer}` | Returns one customer. |
| `list_invoices` | `GET /v1/invoices` | Lists invoices, newest first; status is draft, open, paid, uncollectible or void. |
| `search_invoices` | `GET /v1/invoices/search` | Searches invoices with Stripe’s search syntax, e.g. status:'open' AND total>100000; page takes the next_page of the answer before. |
| `get_invoice` | `GET /v1/invoices/{invoice}` | Returns one invoice. |
| `list_subscriptions` | `GET /v1/subscriptions` | Lists subscriptions; without status it leaves out canceled ones, and status=all returns every one. |
| `list_payouts` | `GET /v1/payouts` | Lists payouts to the account’s bank accounts and cards, newest first. |
| `get_payout` | `GET /v1/payouts/{payout}` | Returns one payout. |
| `list_refunds` | `GET /v1/refunds` | Lists refunds, newest first. |
| `list_disputes` | `GET /v1/disputes` | Lists disputes (chargebacks), newest first. |

In a deployment each tool's name starts with the system's, e.g. `stripe_get_balance`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: A restricted API key (rk_live_…) with Read access to the resources below, from Developers, API keys in the Stripe Dashboard.

## What the customer provides

- **A restricted secret key, read-only.** In the Stripe Dashboard, open the API keys page (https://dashboard.stripe.com/apikeys) and choose **Create secret key**.
  1. On **Choose how you'll use this key**, pick the option that fits. Stripe offers one for giving an AI agent access; keys tagged that way are subject to Stripe's approval rules.
  2. On **Assign permissions to your key**, choose custom permissions and give **Read** (never Write) to: Balance, Balance transactions, Charges, Customers, Invoices, Subscriptions, Payouts, Refunds and Disputes. Leave everything else at None.
  3. Name the key, create it and copy it at once: in live mode Stripe shows it one time only.
  - Such a key starts with `rk_live_` (or `rk_test_` in a sandbox).
  - Stripe recommends attaching an **access policy** (allowed IPs or ASNs) to every live key.
  - Source: https://docs.stripe.com/keys (sections "Create a secret key", "Assign permissions to a secret key", "Access policies").
- **No base URL to choose.** Every account uses `https://api.stripe.com`.

## How sign-in works

- **One fixed header** on every request: `Authorization: Bearer rk_live_…`.
- Stripe's reference describes HTTP Basic with the key as the user name as the main method, and states that bearer auth works too: "use `-H "Authorization: Bearer <<YOUR_SECRET_KEY>>"` instead of `-u`". Source: https://docs.stripe.com/api/authentication
- No token exchange, nothing expires unless the customer rotates or expires the key.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Stripe** tile.
2. Enter the address (`https://api.stripe.com` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "stripe",
    "key": "${STRIPE_KEY}"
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

- **Cursor paging on the list tools.** `limit` is 1 to 100, default 10. Pass the last object's `id` as `starting_after` for the next page; the answer's `has_more` says whether there is one. Source: https://docs.stripe.com/api/pagination
- **Search paging is different.** The search tools take `page`, set to the `next_page` value of the answer before; `limit` is the same 1 to 100. Search takes up to 10 clauses joined by AND or OR (not both), and data is searchable "in under 1 minute" after it changes, so search is wrong for read-after-write. Search is not available to businesses in India. Source: https://docs.stripe.com/search
- **Date filters.** The list endpoints' `created` filter is a nested parameter (`created[gte]=…`), which a tool's flat query cannot carry, so it is left out. Filter by date through the search tools instead, e.g. `created>1735689600` (Unix seconds).
- **`expand` is left out** for the same reason: Stripe takes it as an array (`expand[]=customer`).
- **Rate limits.** 100 requests per second in live mode and 25 in a sandbox, account-wide; 25 per second per endpoint unless noted; search endpoints 20 reads per second. A 429 carries a `Stripe-Rate-Limited-Reason` header. Reads are also allocated: on average no more than 500 read requests per transaction over a rolling 30 days, with a floor of 10,000 a month. Source: https://docs.stripe.com/rate-limits
- **Versioning.** Requests run on the account's pinned API version unless a `Stripe-Version` header says otherwise; the host does not send one. Search needs version `2020-08-27` or later. The OpenAPI document read for this definition is version `2026-09-30.endive`.
- **Subscriptions.** Without `status`, the list leaves out canceled subscriptions; `status=all` returns every one (the parameter's own description in the OpenAPI document).
- **Test-clock objects** are left out of an unfiltered list; filter by customer or subscription to see them. Source: https://docs.stripe.com/search ("Test clock objects omitted in list all results").

## What was verified and how

- **Every path and query parameter** comes from Stripe's published OpenAPI document, https://raw.githubusercontent.com/stripe/openapi/master/openapi/spec3.json, read by `node scripts/library.mjs stripe --check`, which fails on any operation or parameter the document does not hold. It passes.
- **All 16 tools are GET.** None creates a charge, refund, payout, transfer or invoice.
- **Search fields used in the examples** (`status`, `created`, `name`, `email`, `total`) are listed for their resources at https://docs.stripe.com/search.
- **Key creation steps, prefixes and permission model:** https://docs.stripe.com/keys
- **Bearer header accepted:** https://docs.stripe.com/api/authentication
- **Rate limits:** https://docs.stripe.com/rate-limits
- **No live read was made.** No Stripe account or key was used.

## Not verified

- **No live call.** The exact names of the permission rows in the Dashboard's custom-permission screen are as the docs describe them, not seen in a Dashboard.
- **Whether a read-only restricted key with exactly these nine permissions answers all 16 tools** without a permission error. Stripe's permissions reference (https://docs.stripe.com/keys/permissions-reference) maps each endpoint to its permission; it was not checked row by row.

## Free test access

- **Free sandbox.** A new Stripe account gets sandbox (test) keys at once, with no business verification; sandbox data is simulated. Sign up at https://dashboard.stripe.com/register. Sandboxes: https://docs.stripe.com/sandboxes

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/stripe/openapi/master/openapi/spec3.json (version 2026-09-30.endive)
