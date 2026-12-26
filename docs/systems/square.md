# How to connect ibl.ai to Square

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Square as 16 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Square with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_locations` | `GET /v2/locations` | Lists the seller’s locations, with their IDs, addresses, currency and status; most other tools filter by a location ID. |
| `list_payments` | `GET /v2/payments` | Lists payments, newest first by default; begin_time and end_time are RFC 3339 and default to the last year; without location_id only the main location’s; the answer’s cursor fetches the next page. |
| `get_payment` | `GET /v2/payments/{payment_id}` | Returns one payment: amount, fees, card details, status and the order it paid for. |
| `list_refunds` | `GET /v2/refunds` | Lists refunds of payments; begin_time and end_time are RFC 3339; the answer’s cursor fetches the next page. |
| `search_orders` | `POST /v2/orders/search` | Finds orders at up to 10 locations; it changes nothing. Body: {"location_ids": ["<location ID>"], "query": {"filter": {"state_filter": {"states": ["COMPLETED"]}, "date_time_filter": {"closed_at": {"start_at": "2026-01-01T00:00:00Z"}}}, "sort": {"sort_field": "CLOSED_AT", "sort_order": "DESC"}}, "limit": 50, "cursor"}. |
| `get_order` | `GET /v2/orders/{order_id}` | Returns one order with its line items, taxes, discounts, tenders and fulfillments. |
| `list_customers` | `GET /v2/customers` | Lists customer profiles in the seller’s directory; the answer’s cursor fetches the next page. |
| `search_customers` | `POST /v2/customers/search` | Finds customer profiles; it changes nothing. Body: {"query": {"filter": {"email_address": {"fuzzy": "rivera"}}}, "limit": 50, "cursor"}; phone_number, created_at and group_ids filter too. |
| `get_customer` | `GET /v2/customers/{customer_id}` | Returns one customer profile: name, contact details, groups and notes. |
| `list_catalog` | `GET /v2/catalog/list` | Lists catalog objects; types narrows to a comma-separated list such as ITEM,CATEGORY,DISCOUNT,TAX; the answer’s cursor fetches the next page. |
| `get_catalog_object` | `GET /v2/catalog/object/{object_id}` | Returns one catalog object, such as an item with its variations; include_related_objects=true brings its categories, taxes and images along. |
| `get_inventory_counts` | `POST /v2/inventory/counts/batch-retrieve` | Returns current stock counts; it changes nothing. Body: {"catalog_object_ids": ["<item variation ID>"], "location_ids": ["<location ID>"], "states": ["IN_STOCK"], "cursor"}. |
| `list_invoices` | `GET /v2/invoices` | Lists the invoices of one location, given by location_id; the answer’s cursor fetches the next page. |
| `get_invoice` | `GET /v2/invoices/{invoice_id}` | Returns one invoice with its payment requests, recipient and status. |
| `list_payouts` | `GET /v2/payouts` | Lists payouts to the seller’s bank account; begin_time and end_time are RFC 3339; the answer’s cursor fetches the next page. |
| `list_payout_entries` | `GET /v2/payouts/{payout_id}/payout-entries` | Lists the entries a payout is made of: the payments, refunds and fees it settled. |

In a deployment each tool's name starts with the system's, e.g. `square_list_locations`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: A production access token from the Square Developer Console, under your app’s Credentials; use connect.squareupsandbox.com and the sandbox token to try it first.

## What the customer provides

- **A Square access token**, sent as `Authorization: Bearer`. For one seller's own account, the production access token of an application in the Developer Console (https://developer.squareup.com/apps) works; it carries the full permissions of that account. Square's OAuth flow issues tokens limited to chosen permissions, and the read-only set this definition needs is `MERCHANT_PROFILE_READ`, `PAYMENTS_READ`, `ORDERS_READ`, `CUSTOMERS_READ`, `ITEMS_READ`, `INVENTORY_READ`, and `INVOICES_READ`, the permissions the spec names on these operations; the spec names none on the two payout operations, and Square's payouts guide was not opened to confirm `PAYOUTS_READ`. Recommend a token limited to those where the seller can get one.

## How sign-in works

- A fixed bearer token in `Authorization: Bearer <token>`. OAuth tokens from Square's code flow expire and need refreshing; this definition does not do that, so a token that expires must be replaced by hand.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Square** tile.
2. Enter the address (`https://connect.squareup.com` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "square",
    "key": "${SQUARE_KEY}"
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

- **Searches are POSTs that only read.** `search_orders`, `search_customers` and `get_inventory_counts` are POSTs with a JSON body; they change nothing and are listed in `ask`.
- **Orders search** takes at most 10 `location_ids`; filtering on `closed_at` needs `sort_field` `CLOSED_AT`.
- **Payments without a location** return only the main location's payments.
- **Paging** is by `cursor`, in the query for GET lists and in the body for searches.
- **Versioning.** The host sends no `Square-Version` header; Square is understood to answer such calls at the application's API version set in the Developer Console (not confirmed, see below).
- Base address `https://connect.squareup.com`; sandbox `https://connect.squareupsandbox.com`.

## What was verified and how

- **All 16 operations, paths, parameters and the permissions above** (each operation's `security` entry) come from Square's OpenAPI document, https://raw.githubusercontent.com/square/connect-api-specification/master/api.json (OpenAPI 3.0.0), filtered with the builder. `node scripts/library.mjs square --check` passes with 16 endpoints.
- **No tool creates, changes or cancels a payment, refund, order, invoice or payout.** Thirteen are GETs; the three POSTs are searches.
- **No live read was made.** No Square account or token was used.

## Not verified

- The permission the payout operations need.
- Square's rate limits: the spec states none and no limits page was opened.
- The `Square-Version` default behaviour was not read from a current Square page.
- The sandbox base address was not opened.

## Free test access

- A free Square Developer account, with sandbox test accounts: https://developer.squareup.com/us/en (sign up from there). The sign-up flow itself was not opened.

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/square/connect-api-specification/master/api.json (version 2.0)
