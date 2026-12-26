# Gusto

Verified: sources

## What the customer provides

- **A Gusto app's client ID and secret.** Apps are created in the Developer Portal at https://dev.gusto.com. Gusto reviews and approves every integration before it can reach production data, and assigns its scopes during that review. Ask for read scopes only: `companies:read`, `employees:read`, `jobs:read`, `contractors:read`, `payrolls:read`, `pay_schedules:read`, `departments:read`, `time_off_requests:read`, `company_benefits:read`, and `compensations:read` only if pay rates are wanted. Source for each scope: the operation pages under https://docs.gusto.com/app-integrations/reference/
- **A refresh token** from the app's authorization code flow, approved by a company admin. Gusto's strict access mode ties one token to one company.
- **The base address:** `https://api.gusto.com`, or `https://api.gusto-demo.com` for the demo environment.

## How sign-in works

- `refresh_token` grant at `/oauth/token` on the base address's origin, client ID and secret in the body. Access tokens last two hours. **Refresh tokens are single-use:** every refresh returns a new one and the old one stops working. The host stores the new refresh token when the token endpoint returns one, which this depends on. Source: https://docs.gusto.com/app-integrations/docs/oauth2.md ("You may exchange your refresh token for a new access token once").
- Gusto's token reference documents the refresh body as JSON (`client_id`, `client_secret`, `grant_type`, `refresh_token`, with `redirect_uri` optional): https://docs.gusto.com/app-integrations/reference/oauth-access-token.md. The host sends a form-encoded body. See "Host support needed".

## Quirks

- **Start with `get_token_info`.** It returns the company UUID that every other tool takes.
- **Paging** is `page` and `per` (25 by default); totals come in response headers the agent may not see.
- **Payrolls** default to processed, regular payrolls for the past six months; `processing_statuses` and `payroll_types` widen that, and `include=totals` adds amounts. A single payroll returns at most 100 employee compensations a page.
- **Pay data is gated.** Employee pay rates come back only when the token has `compensations:read`.
- **Versioning.** An optional `X-Gusto-API-Version` header picks the API version; without it Gusto uses the minimum API version set in the Developer Portal; a version older than the oldest supported one answers 406. The reference pages are for version 2026-12-01. Source: https://docs.gusto.com/app-integrations/docs/api-versioning.md
- **Rate limit:** 200 requests in any rolling 60 seconds per OAuth grant. Source: https://docs.gusto.com/app-integrations/docs/rate-limits.md

## What was verified and how

- Gusto publishes no public OpenAPI document for the whole API (its partner spec repository is private), so all 15 tools are hand-written `extra` entries.
- **Each path, parameter, enum and scope** was read from the per-operation OpenAPI snippet on its reference page, for example https://docs.gusto.com/app-integrations/reference/get-v1-companies-company_id-payrolls, https://docs.gusto.com/app-integrations/reference/get-v1-companies-company_id-employees and https://docs.gusto.com/app-integrations/reference/get-v1-token-info. `node scripts/library.mjs gusto --check` passes with 15 endpoints.
- **All 15 tools are GET.** None creates, calculates, submits or cancels a payroll or a contractor payment.
- Token lifetime (two hours), single-use refresh tokens, strict access, rate limit and versioning: the Gusto doc pages linked above, read as markdown.
- **No live read was made.** No Gusto account or token was used.

## Not verified

- Whether Gusto's token endpoint accepts a form-encoded refresh body; the reference documents only `application/json`.
- The `flsa_status` filter on employees is left out because it takes bracketed array syntax.

## Free test access

- Sign up for a developer account at https://dev.gusto.com (the address refused an automated fetch, so it was not opened); demo companies live on `api.gusto-demo.com`. Production test accounts are not offered. The sign-up flow itself was not opened.

## Host support needed

- **The refresh request may need a JSON body.** Gusto's reference documents the token request as `application/json` only (`redirect_uri` is optional). If Gusto rejects the host's form-encoded refresh, the host needs a way to send the refresh as JSON.
