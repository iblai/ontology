# Enterprise: the `enterprise` MCP server

Companies: CRM, work tracking, code, chat, identity, service desks, HR, ERP, data warehouses, e-signature, payments, maps, and Google Workspace and Microsoft 365.

Seeding this sector saves each of its 29 systems that has its credentials, then saves and deploys one MCP server named `enterprise` with their toolsets. Together the systems hold 388 tools. A system whose credentials are not set is skipped with a line saying which to set, so you seed only what you have.

## What the server contains

Tools that read are the system's GET calls. Other tools are POST, PUT, PATCH or DELETE calls; most change data, a few only ask a question (a search sent as a POST). By default the server gets each system's `-reads` toolset, and its `-writes` toolset only when every tool in it only asks a question. With writes asked for (`--writes`, or `ONTOLOGY_SEED_WRITES=1` at install) it gets every `-writes` toolset. The gateway treats any `-writes` toolset as writing: only a platform admin, or a grant that names it, reaches it ([permissions](../guides/permissions.md)).

| System | Tools that read | Other tools | Toolsets by default | Environment variables |
| --- | ---: | ---: | --- | --- |
| [Salesforce](../systems/salesforce.md) | 8 | 2 | `salesforce-reads` | `SALESFORCE_BASE_URL`, `SALESFORCE_CLIENT_ID`, `SALESFORCE_SECRET` |
| [HubSpot CRM](../systems/hubspot.md) | 9 | 5 | `hubspot-reads` | `HUBSPOT_KEY` |
| [Jira Cloud](../systems/jira.md) | 13 | 5 | `jira-reads` | `JIRA_BASE_URL`, `JIRA_KEY` |
| [Confluence Cloud](../systems/confluence.md) | 12 | 3 | `confluence-reads` | `CONFLUENCE_BASE_URL`, `CONFLUENCE_KEY` |
| [GitHub](../systems/github.md) | 15 | 3 | `github-reads` | `GITHUB_KEY` |
| [Slack](../systems/slack.md) | 12 | 3 | `slack-reads` | `SLACK_KEY` |
| [Okta](../systems/okta.md) | 11 | 3 | `okta-reads` | `OKTA_BASE_URL`, `OKTA_KEY` |
| [ServiceNow](../systems/servicenow.md) | 11 | 2 | `servicenow-reads` | `SERVICENOW_BASE_URL`, `SERVICENOW_CLIENT_ID`, `SERVICENOW_SECRET` |
| Zendesk | 11 | 2 | `zendesk-reads` | `ZENDESK_BASE_URL`, `ZENDESK_KEY` |
| [Workday](../systems/workday.md) | 13 | 0 | `workday-reads` | `WORKDAY_BASE_URL`, `WORKDAY_TOKEN_URL`, `WORKDAY_CLIENT_ID`, `WORKDAY_SECRET`, `WORKDAY_REFRESH_TOKEN` |
| [Oracle NetSuite](../systems/oracle-netsuite.md) | 15 | 0 | `oracle-netsuite-reads` | `ORACLE_NETSUITE_BASE_URL`, `ORACLE_NETSUITE_CLIENT_ID`, `ORACLE_NETSUITE_SECRET`, `ORACLE_NETSUITE_REFRESH_TOKEN` |
| [SAP S/4HANA Cloud](../systems/sap-s4hana.md) | 12 | 0 | `sap-s4hana-reads` | `SAP_S4HANA_BASE_URL`, `SAP_S4HANA_KEY` |
| [Snowflake](../systems/snowflake.md) | 11 | 2 | `snowflake-reads` | `SNOWFLAKE_BASE_URL`, `SNOWFLAKE_KEY` |
| [Databricks](../systems/databricks.md) | 14 | 2 | `databricks-reads` | `DATABRICKS_BASE_URL`, `DATABRICKS_CLIENT_ID`, `DATABRICKS_SECRET` |
| [DocuSign eSignature](../systems/docusign.md) | 12 | 1 | `docusign-reads` | `DOCUSIGN_BASE_URL`, `DOCUSIGN_CLIENT_ID`, `DOCUSIGN_SECRET`, `DOCUSIGN_REFRESH_TOKEN` |
| [Stripe](../systems/stripe.md) | 16 | 0 | `stripe-reads` | `STRIPE_KEY` |
| [PayPal](../systems/paypal.md) | 14 | 1 | `paypal-reads`, `paypal-writes` | `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET` |
| [Esri ArcGIS](../systems/esri-arcgis.md) | 9 | 0 | `esri-arcgis-reads` | `ESRI_ARCGIS_BASE_URL`, `ESRI_ARCGIS_KEY` |
| Gmail ([Google guide](../guides/connect-google-workspace.md)) | 9 | 4 | `gmail-reads` | `GMAIL_CLIENT_ID`, `GMAIL_SECRET`, `GMAIL_REFRESH_TOKEN` |
| Google Calendar ([Google guide](../guides/connect-google-workspace.md)) | 5 | 4 | `google-calendar-reads` | `GOOGLE_CALENDAR_CLIENT_ID`, `GOOGLE_CALENDAR_SECRET`, `GOOGLE_CALENDAR_REFRESH_TOKEN` |
| Google Drive ([Google guide](../guides/connect-google-workspace.md)) | 8 | 4 | `google-drive-reads` | `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_SECRET`, `GOOGLE_DRIVE_REFRESH_TOKEN` |
| Google Sheets ([Google guide](../guides/connect-google-workspace.md)) | 2 | 3 | `google-sheets-reads` | `GOOGLE_SHEETS_CLIENT_ID`, `GOOGLE_SHEETS_SECRET`, `GOOGLE_SHEETS_REFRESH_TOKEN` |
| Google Workspace Admin ([Google guide](../guides/connect-google-workspace.md)) | 14 | 1 | `google-admin-reads` | `GOOGLE_ADMIN_CLIENT_ID`, `GOOGLE_ADMIN_SECRET`, `GOOGLE_ADMIN_REFRESH_TOKEN` |
| Microsoft Outlook ([Microsoft guide](../guides/connect-microsoft-365.md)) | 13 | 5 | `outlook-reads` | `OUTLOOK_TOKEN_URL`, `OUTLOOK_CLIENT_ID`, `OUTLOOK_SECRET` |
| Microsoft OneDrive ([Microsoft guide](../guides/connect-microsoft-365.md)) | 7 | 3 | `onedrive-reads` | `ONEDRIVE_TOKEN_URL`, `ONEDRIVE_CLIENT_ID`, `ONEDRIVE_SECRET` |
| Microsoft SharePoint ([Microsoft guide](../guides/connect-microsoft-365.md)) | 11 | 3 | `sharepoint-reads` | `SHAREPOINT_TOKEN_URL`, `SHAREPOINT_CLIENT_ID`, `SHAREPOINT_SECRET` |
| Microsoft Teams ([Microsoft guide](../guides/connect-microsoft-365.md)) | 12 | 2 | `teams-reads` | `TEAMS_TOKEN_URL`, `TEAMS_CLIENT_ID`, `TEAMS_SECRET` |
| Microsoft Planner ([Microsoft guide](../guides/connect-microsoft-365.md)) | 9 | 2 | `planner-reads` | `PLANNER_TOKEN_URL`, `PLANNER_CLIENT_ID`, `PLANNER_SECRET` |
| Microsoft Entra ID ([Microsoft guide](../guides/connect-microsoft-365.md)) | 15 | 0 | `entra-id-reads` | `ENTRA_ID_TOKEN_URL`, `ENTRA_ID_CLIENT_ID`, `ENTRA_ID_SECRET` |

The names follow one rule: the system's id in capitals with `_` for `-`, then `_BASE_URL` (its address, when each customer has their own), `_TOKEN_URL`, `_CLIENT_ID`, `_SECRET`, `_REFRESH_TOKEN` or `_KEY`. Each system's page or guide says where its vendor issues them.

## The environment variables to set

Set the lines of the systems you have; leave out the rest.

```bash
# salesforce
SALESFORCE_BASE_URL=
SALESFORCE_CLIENT_ID=
SALESFORCE_SECRET=
# hubspot
HUBSPOT_KEY=
# jira
JIRA_BASE_URL=
JIRA_KEY=
# confluence
CONFLUENCE_BASE_URL=
CONFLUENCE_KEY=
# github
GITHUB_KEY=
# slack
SLACK_KEY=
# okta
OKTA_BASE_URL=
OKTA_KEY=
# servicenow
SERVICENOW_BASE_URL=
SERVICENOW_CLIENT_ID=
SERVICENOW_SECRET=
# zendesk
ZENDESK_BASE_URL=
ZENDESK_KEY=
# workday
WORKDAY_BASE_URL=
WORKDAY_TOKEN_URL=
WORKDAY_CLIENT_ID=
WORKDAY_SECRET=
WORKDAY_REFRESH_TOKEN=
# oracle-netsuite
ORACLE_NETSUITE_BASE_URL=
ORACLE_NETSUITE_CLIENT_ID=
ORACLE_NETSUITE_SECRET=
ORACLE_NETSUITE_REFRESH_TOKEN=
# sap-s4hana
SAP_S4HANA_BASE_URL=
SAP_S4HANA_KEY=
# snowflake
SNOWFLAKE_BASE_URL=
SNOWFLAKE_KEY=
# databricks
DATABRICKS_BASE_URL=
DATABRICKS_CLIENT_ID=
DATABRICKS_SECRET=
# docusign
DOCUSIGN_BASE_URL=
DOCUSIGN_CLIENT_ID=
DOCUSIGN_SECRET=
DOCUSIGN_REFRESH_TOKEN=
# stripe
STRIPE_KEY=
# paypal
PAYPAL_CLIENT_ID=
PAYPAL_SECRET=
# esri-arcgis
ESRI_ARCGIS_BASE_URL=
ESRI_ARCGIS_KEY=
# gmail
GMAIL_CLIENT_ID=
GMAIL_SECRET=
GMAIL_REFRESH_TOKEN=
# google-calendar
GOOGLE_CALENDAR_CLIENT_ID=
GOOGLE_CALENDAR_SECRET=
GOOGLE_CALENDAR_REFRESH_TOKEN=
# google-drive
GOOGLE_DRIVE_CLIENT_ID=
GOOGLE_DRIVE_SECRET=
GOOGLE_DRIVE_REFRESH_TOKEN=
# google-sheets
GOOGLE_SHEETS_CLIENT_ID=
GOOGLE_SHEETS_SECRET=
GOOGLE_SHEETS_REFRESH_TOKEN=
# google-admin
GOOGLE_ADMIN_CLIENT_ID=
GOOGLE_ADMIN_SECRET=
GOOGLE_ADMIN_REFRESH_TOKEN=
# outlook
OUTLOOK_TOKEN_URL=
OUTLOOK_CLIENT_ID=
OUTLOOK_SECRET=
# onedrive
ONEDRIVE_TOKEN_URL=
ONEDRIVE_CLIENT_ID=
ONEDRIVE_SECRET=
# sharepoint
SHAREPOINT_TOKEN_URL=
SHAREPOINT_CLIENT_ID=
SHAREPOINT_SECRET=
# teams
TEAMS_TOKEN_URL=
TEAMS_CLIENT_ID=
TEAMS_SECRET=
# planner
PLANNER_TOKEN_URL=
PLANNER_CLIENT_ID=
PLANNER_SECRET=
# entra-id
ENTRA_ID_TOKEN_URL=
ENTRA_ID_CLIENT_ID=
ENTRA_ID_SECRET=
```

## Three ways to get it

**1. In the console.** Open **Systems**, choose **HTTP API**, pick each system's tile and save it with what its vendor issued. Then make a server under **MCP servers**, tick the toolsets above and deploy it.

**2. With the seed script, against a running deployment.** Set the variables above in the shell, then:

```bash
node scripts/seed.mjs --sector enterprise --dry   # what would be sent, secrets hidden
ONTOLOGY_URL=https://ontology.example.com ONTOLOGY_PLATFORM=<platform> ONTOLOGY_TOKEN=<session token> \
  node scripts/seed.mjs --sector enterprise
```

It saves each system that has its credentials through the console's own save (replacing one of the same name), then creates or updates the server `enterprise` and deploys it. A server already there keeps its sign-in, origins, hosts and toolsets and gains the new ones. `ONTOLOGY_TOKEN` must be the session token of a signed-in admin of the platform: `dm_token` in the browser's local storage for the console's address after signing in. A platform API key is refused by the console's management calls; it works only for agents calling a server. The session token expires, so this way suits a run by hand.

**3. At install, with no token.** Name the sector in the install's settings and the console seeds it in its own process each time it starts, for the platform it serves. See [seeding at install](README.md#seeding-at-install).

```bash
ONTOLOGY_SEED_SECTORS=enterprise
```

## Attach it to an agent

Once deployed, the server answers at `https://<host>/<platform>/enterprise/mcp`. On os.ibl.ai, open the server in the console, press **Attach** under **Connect**, pick the agent and the toolsets it may use, then ask the agent something only one of these systems can answer; the call shows under the server's **Activity** tab. Claude, Codex, Cursor and your own code connect to the same address: [connecting agents and clients](../guides/connect-agents.md).
