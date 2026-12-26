# How to connect ibl.ai to PayPal

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves PayPal as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read PayPal with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_transactions` | `GET /v1/reporting/transactions` | Lists the account’s transactions between start_date and end_date (RFC 3339, at most 31 days apart, within the last three years); fields=all returns payer, cart and shipping details too. |
| `get_balances` | `GET /v1/reporting/balances` | Returns the account’s balances by currency, now or as_of_time. |
| `list_invoices` | `GET /v2/invoicing/invoices` | Lists the account’s invoices. |
| `search_invoices` | `POST /v2/invoicing/search-invoices` | Finds invoices matching every criterion given; it changes nothing. Body: {"status": ["SENT", "UNPAID"], "recipient_email", "invoice_number", "due_date_range": {"start": "2026-01-01", "end": "2026-01-31"}}. |
| `get_invoice` | `GET /v2/invoicing/invoices/{invoice_id}` | Returns one invoice with its items, payments and refunds. |
| `list_disputes` | `GET /v1/customer/disputes` | Lists disputes in summary; start_time (within the last 180 days) and disputed_transaction_id cannot be used together; the next page’s token is in the answer’s links. |
| `get_dispute` | `GET /v1/customer/disputes/{id}` | Returns one dispute in full: reason, amount, messages, evidence and offers. |
| `get_capture` | `GET /v2/payments/captures/{capture_id}` | Returns one captured payment, with its fees and net amount. |
| `get_refund` | `GET /v2/payments/refunds/{refund_id}` | Returns one refund. |
| `get_authorization` | `GET /v2/payments/authorizations/{authorization_id}` | Returns one authorized payment and its status. |
| `get_order` | `GET /v2/checkout/orders/{id}` | Returns one order with its purchase units and payments. |
| `list_plans` | `GET /v1/billing/plans` | Lists subscription plans, for one product or all. |
| `get_plan` | `GET /v1/billing/plans/{id}` | Returns one subscription plan with its billing cycles and prices. |
| `get_subscription` | `GET /v1/billing/subscriptions/{id}` | Returns one subscription: its status, plan, subscriber and next billing time. |
| `list_subscription_transactions` | `GET /v1/billing/subscriptions/{id}/transactions` | Lists the payments made on a subscription between start_time and end_time (RFC 3339). |

In a deployment each tool's name starts with the system's, e.g. `paypal_list_transactions`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 client credentials; token address `/v1/oauth2/token`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: A REST app’s client ID and secret from the PayPal Developer Dashboard, under Apps & Credentials, Live, with Transaction search turned on.

## What the customer provides

- **A REST app's client ID and secret, live.** The PayPal Business account owner logs in to the PayPal Developer Dashboard (https://developer.paypal.com/dashboard/), opens **Apps & Credentials**, switches to **Live**, and either uses the default application or chooses **Create App**. They copy the client ID and the secret. Source: https://developer.paypal.com/api/rest/ ("Get client ID and secret").
- **Turn on Transaction search.** In the same app's settings, tick **Transaction search** under the app's features and save; `list_transactions` and `get_balances` need it. The OpenAPI document names the scopes it brings: `https://uri.paypal.com/services/reporting/search/read` and `.../reporting/balances/read`. A token issued before the change does not carry the new scope; a new token is needed.
- **No read-only credential exists.** A PayPal REST app's client credentials can call every API the app is enabled for, including ones that move money. The tools in this definition are all reads, but the credential itself is not restricted: the customer should create a dedicated app for this purpose and turn off every feature it does not need (for example Payouts).
- **Base URL.** Live is `https://api-m.paypal.com`; the sandbox is `https://api-m.sandbox.paypal.com` (both from the `servers` of each OpenAPI document).

## How sign-in works

- **OAuth 2.0 client credentials**, which the host supports as is:

  ```
  POST https://api-m.paypal.com/v1/oauth2/token
  Authorization: Basic base64(CLIENT_ID:CLIENT_SECRET)
  Content-Type: application/x-www-form-urlencoded

  grant_type=client_credentials
  ```

- The answer carries `access_token` and `expires_in` in seconds (the example shows 31668, about 8.8 hours). The host sends `Authorization: Bearer <access_token>` and asks again when it nears expiry. Source: https://developer.paypal.com/api/rest/authentication/

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **PayPal** tile.
2. Enter the address (`https://api-m.paypal.com` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "paypal",
    "clientId": "…",
    "clientSecret": "${PAYPAL_SECRET}"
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

- **Transaction search:** `start_date` and `end_date` are RFC 3339 with seconds, at most 31 days apart; only the last three years are searchable; a transaction can take up to three hours to appear. `page_size` is 1 to 500 (default 100), `page` starts at 1. Filtering by any optional parameter empties `ending_balance`. Source: the parameter and operation descriptions in https://raw.githubusercontent.com/paypal/paypal-rest-api-specifications/main/openapi/reporting_transactions_v1.json
- **Invoices:** `page_size` 1 to 100 (default 20), `page` 1 to 1000. `search_invoices` is a POST that only reads; it takes up to five statuses and date ranges as `{"start": "YYYY-MM-DD", "end": "YYYY-MM-DD"}`. Source: invoicing_v2.json in the same repository.
- **Disputes:** `start_time` must be within the last 180 days and cannot be combined with `disputed_transaction_id`. The next page is a `next_page_token` taken from the answer's HATEOAS links. Source: customer_disputes_v1.json.
- **No per-object list for captures, refunds or orders.** PayPal offers no list endpoint for them; find their IDs through `list_transactions` (the transaction ID of a capture is the capture ID) or an invoice's payments.
- **Rate limits:** PayPal does not publish numeric limits; it answers 429 `RATE_LIMIT_REACHED` when they are passed. Not confirmed on a page fetched for this note.

## What was verified and how

- **Every path and query parameter** comes from PayPal's own OpenAPI documents in https://github.com/paypal/paypal-rest-api-specifications (files reporting_transactions_v1, invoicing_v2, customer_disputes_v1, payments_payment_v2, checkout_orders_v2, billing_subscriptions_v1), read by `node scripts/library.mjs paypal --check`, which passes.
- **All 15 tools read.** 14 are GET; `search_invoices` is a POST marked in `ask` as a question. None captures, refunds, pays out or creates an invoice.
- **Token request and lifetime:** https://developer.paypal.com/api/rest/authentication/
- **Credential steps:** https://developer.paypal.com/api/rest/
- **Paging limits and scopes:** read from the OpenAPI documents' parameter schemas and `securitySchemes`.
- **No live read was made.** No PayPal account or credential was used.

## Not verified

- **The Transaction search checkbox.** PayPal's former integration guide for it (https://developer.paypal.com/docs/integration/direct/transaction-search/) now answers 404; the step is described here from search-result summaries of that guide and from the scope names in the OpenAPI document, not from a PayPal page read in full. Third-party guides report that the new scope can take hours to reach a token.
- **Rate limits** and whether an app can have Payouts and other money-moving features turned off entirely.
- **No live call** to any endpoint.

## Free test access

- **Free sandbox.** A free PayPal developer account comes with a sandbox business and a sandbox personal account and sandbox app credentials; calls go to `https://api-m.sandbox.paypal.com`. Sign up at https://developer.paypal.com/ (Log in to Dashboard, then sign up). Sandbox accounts are under Testing Tools, Sandbox Accounts. Source: https://developer.paypal.com/api/rest/

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/paypal/paypal-rest-api-specifications/main/openapi/reporting_transactions_v1.json (version 1.9)
- https://raw.githubusercontent.com/paypal/paypal-rest-api-specifications/main/openapi/invoicing_v2.json (version 2.6)
- https://raw.githubusercontent.com/paypal/paypal-rest-api-specifications/main/openapi/customer_disputes_v1.json (version 1.11)
- https://raw.githubusercontent.com/paypal/paypal-rest-api-specifications/main/openapi/payments_payment_v2.json (version 2.12)
- https://raw.githubusercontent.com/paypal/paypal-rest-api-specifications/main/openapi/checkout_orders_v2.json (version 2.32)
- https://raw.githubusercontent.com/paypal/paypal-rest-api-specifications/main/openapi/billing_subscriptions_v1.json (version 1.8)
