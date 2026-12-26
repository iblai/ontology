# How to connect ibl.ai to Microsoft Defender & Sentinel

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Microsoft Defender & Sentinel as 9 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Microsoft Defender & Sentinel with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_incidents` | `GET /security/incidents` | Lists Microsoft Defender XDR incidents, newest first, including Microsoft Sentinel’s once Sentinel is onboarded to the Defender portal; filter on status, severity, classification, determination, assignedTo, createdDateTime or lastUpdateDateTime, e.g. status eq 'active'; expand=alerts brings each incident’s alerts. |
| `get_incident` | `GET /security/incidents/{incident_id}` | Returns one incident: severity, status, classification, assignee, tags and its incidentWebUrl in the Defender portal; expand=alerts brings its alerts. |
| `list_alerts` | `GET /security/alerts_v2` | Lists alerts from the Defender products, and Sentinel once onboarded to the Defender portal, newest first; filter on status, severity, classification, determination, serviceSource, assignedTo, createdDateTime or lastUpdateDateTime, e.g. severity eq 'high'. |
| `get_alert` | `GET /security/alerts_v2/{alert_id}` | Returns one alert with its evidence (devices, users, files, IPs, mailboxes), MITRE techniques and recommended actions. |
| `run_hunting_query` | `POST /security/microsoft.graph.security.runHuntingQuery` | Runs an advanced hunting query in KQL over the Defender XDR tables, and a Sentinel workspace’s tables given workspaceId; it changes nothing. Body: {"Query": "DeviceProcessEvents \| where InitiatingProcessFileName =~ 'powershell.exe' \| take 10", "Timespan": "P7D", "workspaceId"}; Timespan defaults to 30 days. |
| `list_secure_scores` | `GET /security/secureScores` | Lists the tenant’s daily Microsoft Secure Score snapshots, each with its current and maximum score and every control’s score. |
| `list_secure_score_controls` | `GET /security/secureScoreControlProfiles` | Lists the Secure Score controls: what each checks, its maximum score, the threats it mitigates and how to implement it. |
| `list_attack_simulations` | `GET /security/attackSimulation/simulations` | Lists attack simulation training campaigns (simulated phishing) with their technique, status and launch and completion dates. |
| `update_incident` | `PATCH /security/incidents/{incident_id}` | Updates an incident’s triage fields, e.g. to assign or resolve it. Body: {"status": "active" \| "resolved" \| "redirected", "assignedTo", "classification": "truePositive" \| "falsePositive" \| "informationalExpectedActivity", "determination", "customTags": [], "resolvingComment"}. |

In a deployment each tool's name starts with the system's, e.g. `microsoft_security_list_incidents`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 client credentials; token address `the customer's own`; client details in the form body. The server signs in itself and renews the token; an agent never sees it.

What to have ready: An app registration in Microsoft Entra with these application permissions, admin-consented: SecurityAlert.Read.All, SecurityIncident.Read.All, ThreatHunting.Read.All, SecurityEvents.Read.All, AttackSimulation.Read.All, and SecurityIncident.ReadWrite.All for the write; the token address holds your directory ID.

## What the customer provides

- **An app registration in Microsoft Entra** (https://entra.microsoft.com, App registrations, New registration) with a client secret, and these **application** permissions on Microsoft Graph, granted admin consent:
  - `SecurityAlert.Read.All` (alerts)
  - `SecurityIncident.Read.All` (incidents)
  - `ThreatHunting.Read.All` (advanced hunting)
  - `SecurityEvents.Read.All` (Secure Score)
  - `AttackSimulation.Read.All` (attack simulation training)
  - `SecurityIncident.ReadWrite.All` only if the agent may update incidents; leave it out for a read-only connection, and `update_incident` will then be refused by Graph.
- **The directory (tenant) ID**, which goes in the token address.
- **Sentinel data needs onboarding.** Graph returns Microsoft Sentinel alerts and incidents only once the Sentinel workspace is connected to the Microsoft Defender portal. Source: https://learn.microsoft.com/en-us/graph/api/resources/security-api-overview

## How sign-in works

- `client_credentials` grant at `https://login.microsoftonline.com/<directory-id>/oauth2/v2.0/token`, client ID and secret in the body, scope `https://graph.microsoft.com/.default`, the same as the other Microsoft Graph definitions here. The token goes in `Authorization: Bearer`.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Microsoft Defender & Sentinel** tile.
2. Enter the address (`https://graph.microsoft.com/v1.0` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "microsoft-security",
    "tokenUrl": "https://login.microsoftonline.com/your-directory-id/oauth2/v2.0/token",
    "clientId": "…",
    "clientSecret": "${MICROSOFT_SECURITY_SECRET}"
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

- **Paging.** Lists take `$top` and `$skip` and return `@odata.nextLink` when there are more; attack simulations page with a skip token instead.
- **Filters.** `$filter` takes OData, e.g. `status eq 'active'` on incidents or `severity eq 'high'` on alerts. `$expand=alerts` on incidents brings each incident's alerts.
- **Advanced hunting** is a POST that only reads, listed in `ask`. The body is `Query` (KQL), optional `Timespan` (ISO 8601, 30 days by default; the shorter of it and the query's own time filter applies) and optional `workspaceId` (a Log Analytics workspace; without it the caller's primary workspace). The spec names the action `/security/microsoft.graph.security.runHuntingQuery`; Microsoft's page shows the short form `/security/runHuntingQuery`. Graph accepts the qualified name for any action, so the spec's path is used.
- **Incident updates** take `status` (active, resolved, redirected), `assignedTo`, `classification`, `determination`, `customTags`, `resolvingComment`, `severity`, `displayName`, `description` and `summary`.

## What was verified and how

- **All 9 operations, paths and query parameters** come from Microsoft's Graph OpenAPI document for the security area, https://raw.githubusercontent.com/microsoftgraph/msgraph-sdk-powershell/main/openApiDocs/v1.0/Security.yml, filtered with the builder. `node scripts/library.mjs microsoft-security --check` passes with 9 endpoints.
- **Each permission** was read from the operation's page on Microsoft Learn, for example https://learn.microsoft.com/en-us/graph/api/security-list-incidents, https://learn.microsoft.com/en-us/graph/api/security-list-alerts_v2, https://learn.microsoft.com/en-us/graph/api/security-security-runhuntingquery, https://learn.microsoft.com/en-us/graph/api/security-list-securescores, https://learn.microsoft.com/en-us/graph/api/attacksimulationroot-list-simulations and https://learn.microsoft.com/en-us/graph/api/security-incident-update.
- **One write:** `update_incident` (PATCH). It changes triage fields only; no tool isolates a device, deletes anything or changes a policy.
- `lib/library/setup.ts` has a `microsoft-security` entry listing the five read permissions and the one write permission, each named in the hint.
- **No live read was made.** No Microsoft tenant or token was used.

## Not verified

- That `$expand=alerts` works on a single incident: the spec lists it, but Microsoft's page for getting one incident documents no query parameters.
- That the qualified action path answers the same as `/security/runHuntingQuery`.
- Graph throttling limits for the security endpoints were not read.

## Free test access

- The Microsoft 365 Developer Program (https://developer.microsoft.com/en-us/microsoft-365/dev-program) has offered a sandbox tenant to qualifying members; whether it includes Defender data was not checked. Microsoft Sentinel and Defender trials are otherwise per-tenant. The sign-up flow itself was not opened.

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/microsoftgraph/msgraph-sdk-powershell/main/openApiDocs/v1.0/Security.yml (version v1.0)
