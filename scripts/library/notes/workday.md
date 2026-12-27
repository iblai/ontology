# Workday

Verified: sources

## What the customer provides

- **Register an API client.** A Workday security administrator runs the **Register API Client for Integrations** task:
  - Leave **Non-Expiring Refresh Tokens** ticked; it is the default and "Prevents the refresh token from timing out".
  - Choose the functional areas to cover as the scope. Staffing is the one these tools use.
  - Workday recommends **Include Workday Owned Scope**.
- **Make a refresh token.**
  1. From the client's related actions, choose API Client > **Manage Refresh Tokens for Integrations**.
  2. Pick the Workday account (an integration system user).
  3. Click **Generate New Refresh Token** and copy it.
  - Workday notes "You can't perform these steps as an Integration System User".
  - Source: https://doc.workday.com/admin-guide/en-us/workday-studio/integration-design/common-components/the-prismanalytics-subassembly/tzr1533120600898.html
  - Another example of the same flow: https://doc.workday.com/admin-guide/en-us/workday-data-cloud/data-out/workday-data-lake/register-api-client-for-data-lake--refresh-token-g.html
- **Find the addresses.** The **View API Clients** report shows the "Workday REST API Endpoint" and the token endpoint. Source: https://doc.workday.com/admin-guide/en-us/workday-studio/integration-design/common-components/the-prismanalytics-subassembly/qjw1533213809425.html
- **Hand over** to us:
  - the client ID and secret;
  - the refresh token;
  - the token endpoint;
  - the Staffing REST base, e.g. `https://<host>/ccx/api/staffing/v7/<tenant>`.

## How sign-in works

- **The token request:** OAuth 2.0 refresh-token grant at the tenant's token endpoint, client ID and secret in HTTP Basic.
- **Token rotation:** with non-expiring refresh tokens, the same refresh token keeps working.
- **Access token lifetime:** not stated on a public page I found for integration clients. The host renews when a token is near expiry, or on a 401.

## Quirks

- **Paging:**
  - `limit` defaults to 20, maximum 100; `offset` defaults to 0.
  - Answers carry `data` and `total`.
  - Source: https://developer.workday.com/documentation/GUID-85810465-bcfb-4fdf-a26d-55eaff3968a8-enHYPHENus/WorkdayRESTAPIFundamentals
- **Throttling:** Workday may answer 429 under load; back off and retry. Source: https://developer.workday.com/documentation/dan1370797408285/ReferenceIntegrationsEIBandWebServiceLimits
- **Versions in the URL:**
  - The service and its version are in the base address (`staffing/v7`).
  - The tenant name is the last segment.
  - Hosts differ by data centre and environment, e.g. `wd2-impl-services1` for an implementation tenant.
- **Results are scoped.** What comes back depends on the security groups of the Workday account the refresh token belongs to.

## What was verified and how

- **Built from Workday's published OpenAPI document**, the source the pick file names: the Staffing v7 OAS2 file at https://community.workday.com/sites/default/files/file-hosting/restapi/staffing_v7_20261121_oas2.json.
- **No live read was made this round.**

## Not verified

- **No live call.**
- **The token endpoint path** `/ccx/oauth2/<tenant>/token` used as the example is not confirmed on a public Workday page.
- **Access token lifetime** for integration clients.

## Free test access

- **No public sandbox.** Workday's documentation assumes a customer tenant; customers test in their implementation or sandbox tenants. No self-service developer tenant was found.
