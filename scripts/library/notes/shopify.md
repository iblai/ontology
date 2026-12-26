# Shopify

Verified: sources

## What the customer provides

- **An Admin API access token** (`shpat_…`) for the store, and the store's address with the API version as the base address: `https://<store>.myshopify.com/admin/api/2026-10`.
- **Read scopes only:** `read_orders`, `read_customers`, `read_locations`, `read_inventory`. `read_orders` reaches only the last 60 days of orders; older ones need `read_all_orders`, which has its own approval requirements. Source: https://shopify.dev/docs/api/usage/access-scopes
- **Where the token comes from.** A store that already has a custom app created in its admin can copy that app's Admin API access token; those tokens do not expire. Shopify no longer lets merchants create new admin-created custom apps; new apps are created in the Dev Dashboard and get tokens through the client credentials grant, which last 24 hours (see "Host support needed"). Sources: https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens and https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/client-credentials-grant
- Customer and order data is protected customer data; an app needs Shopify's approval for it beyond a development store.

## How sign-in works

- The token is sent in the `X-Shopify-Access-Token` header on every call, never as a bearer token.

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
