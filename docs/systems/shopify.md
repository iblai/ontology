# How to connect ibl.ai to Shopify

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Shopify as 13 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Shopify with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `get_shop` | `GET /shop.json` | Returns the store’s configuration: name, domain, currency, time zone, plan and address. |
| `list_orders` | `GET /orders.json` | Lists orders, 50 to a page or up to 250 by limit; status defaults to open, so pass any for every order; only the last 60 days unless the app has read_all_orders. Page with since_id set to the last order’s id. |
| `get_order` | `GET /orders/{order_id}.json` | Returns one order with its line items, customer, addresses, discounts, taxes, shipping lines and fulfillments. |
| `count_orders` | `GET /orders/count.json` | Counts the orders that match; status defaults to open, so pass any to count every order. |
| `list_order_transactions` | `GET /orders/{order_id}/transactions.json` | Lists the payment transactions on one order: authorizations, captures, sales, voids and refunds, with gateway and amounts. |
| `list_order_refunds` | `GET /orders/{order_id}/refunds.json` | Lists the refunds on one order, with the line items and amounts refunded. |
| `list_customers` | `GET /customers.json` | Lists customers, 50 to a page or up to 250 by limit; page with since_id set to the last customer’s id. |
| `search_customers` | `GET /customers/search.json` | Searches customers by field:value, e.g. email:ana@example.com, last_name:Rivera or tag:wholesale; a field Shopify does not support returns every customer. |
| `get_customer` | `GET /customers/{customer_id}.json` | Returns one customer: names, email, phone, addresses, order count, amount spent and tags. |
| `list_customer_orders` | `GET /customers/{customer_id}/orders.json` | Lists one customer’s orders; status defaults to open, so pass any for every order. |
| `count_customers` | `GET /customers/count.json` | Counts customers, optionally created or updated within a range. |
| `list_locations` | `GET /locations.json` | Lists the store’s locations: shops, warehouses and pop-ups, with their IDs and addresses. |
| `list_inventory_levels` | `GET /inventory_levels.json` | Lists available stock by inventory item and location; give inventory_item_ids, location_ids or both (up to 50 IDs each, comma-separated). |

In a deployment each tool's name starts with the system's, e.g. `shopify_get_shop`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `X-Shopify-Access-Token: <key>`.

What to have ready: An Admin API access token (shpat_…) of a custom app on your store with only read_orders, read_customers, read_locations and read_inventory, and your store’s address with the API version in the base address.

## What the customer provides

- **An Admin API access token** (`shpat_…`) for the store, and the store's address with the API version as the base address: `https://<store>.myshopify.com/admin/api/2026-10`.
- **Read scopes only:** `read_orders`, `read_customers`, `read_locations`, `read_inventory`. `read_orders` reaches only the last 60 days of orders; older ones need `read_all_orders`, which has its own approval requirements. Source: https://shopify.dev/docs/api/usage/access-scopes
- **Where the token comes from.** A store that already has a custom app created in its admin can copy that app's Admin API access token; those tokens do not expire. Shopify no longer lets merchants create new admin-created custom apps; new apps are created in the Dev Dashboard and get tokens through the client credentials grant, which last 24 hours (see "Host support needed"). Sources: https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens and https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/client-credentials-grant
- Customer and order data is protected customer data; an app needs Shopify's approval for it beyond a development store.

## How sign-in works

- The token is sent in the `X-Shopify-Access-Token` header on every call, never as a bearer token.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Shopify** tile.
2. Enter the address, of the shape `https://your-store.myshopify.com/admin/api/2026-10` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "shopify",
    "baseUrl": "https://your-store.myshopify.com/admin/api/2026-10",
    "key": "${SHOPIFY_KEY}"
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

- **REST is legacy.** Shopify marked the REST Admin API legacy on 1 October 2024 and requires GraphQL for new public apps from April 2025. REST still works for custom apps, and 2026-10 is a current REST version, so this definition uses REST. Product endpoints are left out because REST product listing was deprecated in version 2024-04; this definition has no product tools for that reason. Source: https://shopify.dev/docs/api/admin-rest
- **Orders default to open.** `status` defaults to `open`; `any` returns every order, archived included.
- **Paging.** Lists return 50 by default, up to 250 with `limit`. Shopify pages with a `Link` response header (`page_info`), which the agent may not see, so the tools page with `since_id`, set to the last ID of the page before.
- **Rate limit.** A bucket of 40 requests per app per store, refilling at 2 a second; a 429 carries `Retry-After`. Source: https://shopify.dev/docs/api/usage/limits (read through the REST reference).
- **Inventory levels** need `inventory_item_ids` or `location_ids` (up to 50 each).

## What was verified and how

- **All 13 paths and every query parameter** were read from the REST reference for version 2026-10 in a browser: https://shopify.dev/docs/api/admin-rest/2026-10/resources/order, …/customer, …/transaction, …/refund, …/location, …/inventorylevel, …/shop. Shopify publishes no OpenAPI document for REST, so these are hand-written `extra` entries. `node scripts/library.mjs shopify --check` passes with 13 endpoints.
- The `status` values (open, closed, cancelled, any) and the customer search fields were read from the expanded parameter lists on those pages.
- **All 13 tools are GET.** None creates or changes an order, refund, payout or customer.
- **No live read was made.** No Shopify store or token was used.

## Not verified

- That REST version 2026-10 will stay supported for the year Shopify normally gives a version.
- The exact admin screens for finding an existing custom app's token.

## Free test access

- A free Shopify Partner account creates development stores: https://www.shopify.com/partners. The sign-up flow itself was not opened.

## Host support needed

- **A Dev Dashboard app's client credentials token in `X-Shopify-Access-Token`.** The grant is a POST to `https://<store>.myshopify.com/admin/oauth/access_token` with `client_id`, `client_secret` and `grant_type=client_credentials` in the body, answering a token that lasts 24 hours. The host fetches such a token but sends it as `Authorization: Bearer`, which Shopify does not read. Until the host can put an OAuth token in a named header, only a non-expiring token from an existing admin-created custom app works.
