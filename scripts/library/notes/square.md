# Square

Verified: sources

## What the customer provides

- **A Square access token**, sent as `Authorization: Bearer`. For one seller's own account, the production access token of an application in the Developer Console (https://developer.squareup.com/apps) works; it carries the full permissions of that account. Square's OAuth flow issues tokens limited to chosen permissions, and the read-only set this definition needs is `MERCHANT_PROFILE_READ`, `PAYMENTS_READ`, `ORDERS_READ`, `CUSTOMERS_READ`, `ITEMS_READ`, `INVENTORY_READ`, and `INVOICES_READ`, the permissions the spec names on these operations; the spec names none on the two payout operations, and Square's payouts guide was not opened to confirm `PAYOUTS_READ`. Recommend a token limited to those where the seller can get one.

## How sign-in works

- A fixed bearer token in `Authorization: Bearer <token>`. OAuth tokens from Square's code flow expire and need refreshing; this definition does not do that, so a token that expires must be replaced by hand.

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
