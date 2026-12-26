# How to connect ibl.ai to Gusto

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Gusto as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Gusto with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `get_token_info` | `GET /v1/token_info` | Returns the access token’s scopes and the company it belongs to: start here for the company UUID every other tool takes. |
| `get_company` | `GET /v1/companies/{company_id}` | Returns the company: names, entity type, locations and status; some fields need further read scopes. |
| `list_employees` | `GET /v1/companies/{company_id}/employees` | Lists a company’s employees, 25 to a page by default; search_term matches names; terminated=false leaves out former employees. |
| `get_employee` | `GET /v1/employees/{employee_id}` | Returns one employee: names, email, jobs and employment status; pay rates come back only with the compensations:read scope. |
| `list_employee_jobs` | `GET /v1/employees/{employee_id}/jobs` | Lists an employee’s jobs with their titles and current compensation (rates need compensations:read); include=all_compensations brings every effective-dated compensation. |
| `list_contractors` | `GET /v1/companies/{company_uuid}/contractors` | Lists a company’s contractors, individuals and businesses, 25 to a page by default. |
| `list_payrolls` | `GET /v1/companies/{company_id}/payrolls` | Lists a company’s payrolls, by default the processed regular ones of the past six months; start_date and end_date (YYYY-MM-DD) bound the pay periods; include=totals adds amounts. |
| `get_payroll` | `GET /v1/companies/{company_id}/payrolls/{payroll_id}` | Returns one payroll with its pay period, check date and, once calculated, totals and each employee’s compensation (up to 100 a page); include adds taxes, benefits and deductions. |
| `list_pay_periods` | `GET /v1/companies/{company_id}/pay_periods` | Lists a company’s pay periods between start_date and end_date (YYYY-MM-DD; by default the last six months), with the payroll each belongs to. |
| `list_pay_schedules` | `GET /v1/companies/{company_id}/pay_schedules` | Lists a company’s pay schedules with their frequency and anchor dates. |
| `list_contractor_payments` | `GET /v1/companies/{company_id}/contractor_payments` | Lists payments to contractors between start_date and end_date (YYYY-MM-DD), for one contractor by contractor_uuid or all. |
| `list_locations` | `GET /v1/companies/{company_id}/locations` | Lists a company’s locations, the addresses employees work at or the company files from. |
| `list_departments` | `GET /v1/companies/{company_uuid}/departments` | Lists a company’s departments and the employees and contractors in each. |
| `list_time_off_requests` | `GET /v1/companies/{company_id}/time_off_requests` | Lists time off requests, starting on or after start_date and ending on or before end_date (YYYY-MM-DD). |
| `list_company_benefits` | `GET /v1/companies/{company_id}/company_benefits` | Lists the benefits a company offers; active=true leaves out ended ones; enrollment_count=true adds how many employees are enrolled. |

In a deployment each tool's name starts with the system's, e.g. `gusto_get_token_info`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 with a refresh token the server keeps and renews; token address `/oauth/token`; client details in the form body. The server signs in itself and renews the token; an agent never sees it.

What to have ready: An approved Gusto app’s client ID and secret from the Developer Portal (dev.gusto.com), a refresh token from its OAuth grant by a company admin, read scopes only; api.gusto-demo.com while testing.

## What the customer provides

- **A Gusto app's client ID and secret.** Apps are created in the Developer Portal at https://dev.gusto.com. Gusto reviews and approves every integration before it can reach production data, and assigns its scopes during that review. Ask for read scopes only: `companies:read`, `employees:read`, `jobs:read`, `contractors:read`, `payrolls:read`, `pay_schedules:read`, `departments:read`, `time_off_requests:read`, `company_benefits:read`, and `compensations:read` only if pay rates are wanted. Source for each scope: the operation pages under https://docs.gusto.com/app-integrations/reference/
- **A refresh token** from the app's authorization code flow, approved by a company admin. Gusto's strict access mode ties one token to one company.
- **The base address:** `https://api.gusto.com`, or `https://api.gusto-demo.com` for the demo environment.

## How sign-in works

- `refresh_token` grant at `/oauth/token` on the base address's origin, client ID and secret in the body. Access tokens last two hours. **Refresh tokens are single-use:** every refresh returns a new one and the old one stops working. The host stores the new refresh token when the token endpoint returns one, which this depends on. Source: https://docs.gusto.com/app-integrations/docs/oauth2.md ("You may exchange your refresh token for a new access token once").
- Gusto's token reference documents the refresh body as JSON (`client_id`, `client_secret`, `grant_type`, `refresh_token`, with `redirect_uri` optional): https://docs.gusto.com/app-integrations/reference/oauth-access-token.md. The host sends a form-encoded body. See "Host support needed".

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Gusto** tile.
2. Enter the address, of the shape `https://api.gusto.com` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "gusto",
    "baseUrl": "https://api.gusto.com",
    "clientId": "…",
    "clientSecret": "${GUSTO_SECRET}",
    "refreshToken": "${GUSTO_REFRESH_TOKEN}"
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
