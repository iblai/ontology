# Stripe

Verified: sources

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
