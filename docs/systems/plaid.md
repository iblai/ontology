# Plaid and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**Plaid has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

Plaid is not a ready-made system yet. Its client ID and each bank connection's access token travel in the request body, and the server does not put stored secrets there, so an agent would have to write them. Until the server can, there are no tools here; the rest of this page records what was checked.

## What the customer provides

- **The Plaid client ID and secret** from the Plaid Dashboard, under Developers, Keys (https://dashboard.plaid.com). The secret differs per environment (Sandbox, Production).
- **An access token for each Item** (one connection to one bank or brokerage). Plaid issues it only through the customer's own Plaid Link flow: Link returns a `public_token`, which the customer's backend exchanges at `/item/public_token/exchange` for the `access_token`. This definition does not run Link or that exchange; the customer supplies the access token.
- **The base address:** `https://production.plaid.com`, or `https://sandbox.plaid.com` for test data.
- Plaid keys have no read-only variant. Every tool here only reads; the definition holds no transfer, payment, Item removal or refresh endpoint.

## How sign-in works

- Plaid authenticates each call by the client ID and secret, sent either in the JSON body (`client_id`, `secret`) or as the `PLAID-CLIENT-ID` and `PLAID-SECRET` headers; the Item's `access_token` always goes in the body. Source: https://plaid.com/docs/api/ and the spec's `clientId`/`secret` security schemes.
- This definition sends the secret as the `PLAID-SECRET` header, kept by the host as a secret. The client ID and the access token must be in each call's body, which today means the agent writes them, as the tools' descriptions show.

## Quirks

- **Every data endpoint is a POST that only reads.** All 11 tools are POSTs with a JSON body and are listed in `ask`.
- **Balance is billed per call.** `get_balances` (`/accounts/balance/get`) asks the institution for live balances, can take up to 30 seconds or more, and Plaid bills a flat fee for each successful call. `get_accounts` returns cached balances at no per-call fee. Source: https://plaid.com/docs/account/billing/ and the operation's description in the spec.
- **Transactions.** `sync_transactions` is Plaid's recommended way to read transactions: call it without `cursor` first, then keep `next_cursor` and repeat while `has_more` is true. `get_transactions` takes `start_date` and `end_date` and pages with `options.offset`; `count` is 100 by default, at most 500 on both.
- **Products must be enabled.** Each endpoint returns data only if the Item was linked with that product (Transactions, Liabilities, Investments, Statements) and the customer's Plaid account has it.
- **Versioning.** An optional `Plaid-Version` header picks the API version; the spec is version `2020-09-14`.

## What was verified and how

- **All 11 operations, paths and body fields** come from Plaid's OpenAPI document, https://raw.githubusercontent.com/plaid/plaid-openapi/master/2020-09-14.yml (version 2020-09-14_1.851.3): each request schema was read for its required fields (`access_token`, and `start_date`/`end_date` where named; `institution_id` and `country_codes` for `get_institution`). `node scripts/library.mjs plaid --check` passes with 11 endpoints.
- Client ID and secret placement: https://plaid.com/docs/api/ and the spec's security schemes.
- Billing per product: https://plaid.com/docs/account/billing/.
- **No live read was made.** No Plaid account, key or access token was used.

## Not verified

- How the host's agent will fare writing the client ID into each body; it works by Plaid's rules but puts a non-secret identifier in the agent's hands.
- That each tool returns data for a given Item; that depends on the products the customer enabled.

## Free test access

- A free Plaid account with Sandbox access: https://dashboard.plaid.com/signup. Sandbox Items can be created without Link through `/sandbox/public_token/create` (https://plaid.com/docs/sandbox/). The sign-up flow itself was not opened.

## Host support needed

- **A second fixed header, `PLAID-CLIENT-ID`.** The client ID is not a secret, but the host has one key slot per API; with a second header the agent would not need to write the client ID into each body.
- **A stored per-Item access token injected into the body.** The Item's `access_token` is a credential and today must come from the agent. The host would need a stored value it adds to the JSON body of every call (one per Item, so one connection per Item until then).
