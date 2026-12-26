# How to connect ibl.ai to Workday

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Workday as 13 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Workday with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_workers` | `GET /workers` | Lists workers with their current job; search matches a name. |
| `get_worker` | `GET /workers/{ID}` | Returns one worker and their current staffing information. |
| `list_service_dates` | `GET /workers/{ID}/serviceDates` | Lists a worker’s service dates: hire date, continuous service and the like. |
| `list_worker_skills` | `GET /workers/{ID}/skillItems` | Lists a worker’s skills. |
| `list_supervisory_orgs` | `GET /supervisoryOrganizations` | Lists supervisory organizations. |
| `get_supervisory_org` | `GET /supervisoryOrganizations/{ID}` | Returns one supervisory organization. |
| `list_org_members` | `GET /supervisoryOrganizations/{ID}/members` | Lists the members of a supervisory organization. |
| `get_org_chart` | `GET /supervisoryOrganizations/{ID}/orgChart` | Returns the organization chart under a supervisory organization. |
| `list_jobs` | `GET /jobs` | Lists jobs. |
| `get_job` | `GET /jobs/{ID}` | Returns one job. |
| `list_job_profiles` | `GET /jobProfiles` | Lists job profiles. |
| `get_job_profile` | `GET /jobProfiles/{ID}` | Returns one job profile. |
| `list_job_families` | `GET /jobFamilies` | Lists job families. |

In a deployment each tool's name starts with the system's, e.g. `workday_list_workers`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 with a refresh token the server keeps and renews; token address `the customer's own`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: An API client for integrations and its refresh token; View API Clients in Workday shows both addresses.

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

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Workday** tile.
2. Enter the address, of the shape `https://wd2-impl-services1.workday.com/ccx/api/staffing/v7/acme` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "workday",
    "baseUrl": "https://wd2-impl-services1.workday.com/ccx/api/staffing/v7/acme",
    "tokenUrl": "https://wd2-impl-services1.workday.com/ccx/oauth2/acme/token",
    "clientId": "…",
    "clientSecret": "${WORKDAY_SECRET}",
    "refreshToken": "${WORKDAY_REFRESH_TOKEN}"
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

## Vendor documents the tools were cut from

- https://community.workday.com/sites/default/files/file-hosting/restapi/staffing_v7_20261121_oas2.json (version v7)
