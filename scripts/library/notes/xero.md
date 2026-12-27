# Xero

Verified: sources

## What the customer provides

- **A client ID and secret of a Xero app that signs in with client credentials.** From 1 December 2026 Xero no longer lets anyone create a Custom Connection; existing ones keep working until September 2027. The replacement for a single company's own integration is a Single Organisation App ("Just my organisation" when creating the app at https://developer.xero.com/app/manage). Xero says client credentials need a paid plan and that only the organisation's owner can create the connection. Sources: https://developer.xero.com/documentation/guides/oauth2/custom-connections/ and https://developer.xero.com/faq/custom-integration
- **Read scopes only.** Select exactly the scopes in the definition's `scope`: `accounting.settings.read`, `accounting.contacts.read`, `accounting.invoices.read`, `accounting.payments.read`, `accounting.banktransactions.read` and the six `accounting.reports.*.read` scopes. These are Xero's granular scopes; the broad `accounting.transactions` style is being retired (until September 2027). Source: https://developer.xero.com/documentation/guides/oauth2/scopes

## How sign-in works

- `client_credentials` grant at `https://identity.xero.com/connect/token`, client ID and secret as HTTP Basic, the scopes in the body. The access token lasts 30 minutes and goes in `Authorization: Bearer`. Source: https://developer.xero.com/documentation/guides/oauth2/client-credentials

## Quirks

- **JSON needs an Accept header.** The Accounting API answers XML by default; JSON needs `Accept: application/json`. The host sends no Accept header (see "Host support needed"). Source: https://developer.xero.com/documentation/api/accounting/requests-and-responses
- **Tenant header.** Xero's FAQ says a custom connection does not need the `xero-tenant-id` header, because the token is bound to one organisation. Whether a Single Organisation App needs it was not confirmed.
- **Paging.** List endpoints take `page`, and `pageSize` (default 100, up to 1,000).
- **Rate limits.** 5 concurrent calls, 60 a minute and 1,000 a day per organisation on free plans, 5,000 a day on paid plans, 10,000 a minute across an app; a 429 carries `Retry-After`. Source: https://developer.xero.com/documentation/guides/oauth2/limits/
- **Aged receivables needs a contact.** `report_aged_receivables` (and payables) take a required `contactId`, per the spec.

## What was verified and how

- **All 15 operations, paths and parameters** come from Xero's own OpenAPI document, https://raw.githubusercontent.com/XeroAPI/Xero-OpenAPI/master/xero_accounting.yaml (version 21.0.0), read and filtered with the builder. `node scripts/library.mjs xero --check` passes with 15 endpoints.
- **All 15 tools are GET.** None creates or changes an invoice, payment, bank transaction or journal.
- Sign-in, scopes, limits and the Custom Connection retirement: the developer.xero.com pages linked above, read in a browser.
- **No live read was made.** No Xero account or token was used.

## Not verified

- Whether a Single Organisation App's token needs `xero-tenant-id` on each call.
- The JSON-versus-XML behaviour without an Accept header against the live API.
- That the Demo Company can be connected through a Single Organisation App with client credentials.

## Free test access

- A free developer account at https://developer.xero.com comes with the Demo Company for development. Client credentials are said to need a paid plan, so a free test may need the authorization code flow instead, which this definition does not use.

## Host support needed

- **An `Accept: application/json` header on every call**, without which Xero answers XML.
- **Possibly a `xero-tenant-id` header** holding the organisation ID, if a Single Organisation App needs it.
