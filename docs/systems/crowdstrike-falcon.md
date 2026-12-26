# How to connect ibl.ai to CrowdStrike Falcon

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves CrowdStrike Falcon as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read CrowdStrike Falcon with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `search_hosts` | `GET /devices/combined/devices/v1` | Searches hosts by an FQL filter, e.g. platform_name:'Windows'+hostname:'WS*', and returns full host records: hostname, OS, agent version, IPs, last seen, policies and groups. |
| `get_hosts` | `GET /devices/entities/devices/v2` | Returns one host's full record by its host ID (device_id), as search_hosts gives it. |
| `get_online_state` | `GET /devices/entities/online-state/v1` | Returns whether a host is online, offline or unknown. |
| `list_host_groups` | `GET /devices/combined/host-groups/v1` | Lists host groups with their type, assignment rule and description; filter by FQL, e.g. name:'Servers'. |
| `list_host_group_members` | `GET /devices/combined/host-group-members/v1` | Lists the hosts in a host group, with their details. |
| `search_alert_ids` | `GET /alerts/queries/alerts/v2` | Searches alerts (endpoint detections and others) by an FQL filter or free text and returns their composite IDs, which get_alerts reads; up to 10000 by offset. |
| `get_alerts` | `POST /alerts/entities/alerts/v2` | Returns full alerts by their composite IDs: severity, tactic and technique, host, user, process tree, command line and status. Body: {"composite_ids": ["…"]}. |
| `search_alerts` | `POST /alerts/combined/alerts/v1` | Searches alerts by an FQL filter and returns the full alerts, paged with an after token for large result sets. Body: {"filter": "status:'new'+severity:>=70", "sort": "created_timestamp\|desc", "limit": 100, "after": "…"}. |
| `get_network_address_history` | `POST /devices/combined/devices/network-address-history/v1` | Returns the history of a host's IP and MAC addresses. Body: {"ids": ["<host ID>"]}. |
| `get_login_history` | `POST /devices/combined/devices/login-history/v2` | Returns recent interactive logins on up to ten hosts, with user and time. Body: {"ids": ["<host ID>"]}. |
| `search_vulnerabilities` | `GET /spotlight/combined/vulnerabilities/v1` | Searches Falcon Spotlight vulnerabilities on hosts by an FQL filter, e.g. status:'open'+cve.severity:'CRITICAL'; facet adds host, CVE and remediation details. A filter is required. |
| `get_remediations` | `GET /spotlight/entities/remediations/v2` | Returns a Spotlight remediation's details: the action to take, the patch or upgrade, and its reference. |
| `list_installed_patches` | `GET /spotlight/combined/installed-patches/v1` | Lists the patches installed on hosts, and whether a reboot is required; filter by aid, hostname or reboot_required. |
| `search_indicators` | `GET /intel/combined/indicators/v1` | Searches CrowdStrike threat-intelligence indicators (domains, IPs, hashes) with their malicious confidence, actors and malware families; needs a Falcon Intelligence subscription. |
| `search_actors` | `GET /intel/combined/actors/v1` | Searches CrowdStrike's threat-actor profiles: names, motivations, targeted industries and countries, first and last activity; needs a Falcon Intelligence subscription. |

In a deployment each tool's name starts with the system's, e.g. `crowdstrike_falcon_search_hosts`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 client credentials; token address `/oauth2/token`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: Your Falcon cloud's API address (api.crowdstrike.com for US-1, api.us-2, api.eu-1 or api.laggar.gcw for US-GOV-1) and an API client made on the API clients and keys page of the Falcon console, with Read scope only on Hosts, Host groups, Alerts, Vulnerabilities and, if licensed, Indicators and Actors (Falcon Intelligence).

## What the customer provides

- **The API address of the customer's Falcon cloud**: `https://api.crowdstrike.com` (US-1), `https://api.us-2.crowdstrike.com`, `https://api.us-3.crowdstrike.com`, `https://api.eu-1.crowdstrike.com` or `https://api.laggar.gcw.crowdstrike.com` (US-GOV-1). Source: CrowdStrike's FalconPy SDK, https://github.com/CrowdStrike/falconpy/blob/main/src/falconpy/_enum/_base_url.py
- **An API client** (client ID and secret) made by a Falcon administrator on the **API Clients and Keys** page of the Falcon console (FalconPy README: "Use the API Clients and Keys page within your Falcon console to generate credentials"), with **Read** scope only on Hosts, Host groups, Alerts and Vulnerabilities (Spotlight), and on Indicators and Actors if the customer licenses Falcon Intelligence. The secret is shown once. CrowdStrike's own step-by-step documentation is inside the Falcon console and was not read.

## How sign-in works

OAuth 2 client credentials, which the host supports: the host posts the client ID and secret to `{base}/oauth2/token` and sends the bearer token on each call. The server's own metadata, `GET https://api.crowdstrike.com/.well-known/oauth-authorization-server` (read live, no credentials), lists `client_credentials` among `grant_types_supported` and `client_secret_basic` among `token_endpoint_auth_methods_supported`, so the definition sends the client by HTTP Basic (`clientAuth: basic`). FalconPy itself sends `client_id` and `client_secret` in the form body, which the operation's definition (`oauth2AccessToken`, formData parameters) also allows. Scopes belong to the API client, so no `scope` is requested. The host requests a new token when one expires.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **CrowdStrike Falcon** tile.
2. Enter the address, of the shape `https://api.crowdstrike.com` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "crowdstrike-falcon",
    "baseUrl": "https://api.crowdstrike.com",
    "clientId": "…",
    "clientSecret": "${CROWDSTRIKE_FALCON_SECRET}"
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

- **IDs are a repeated parameter.** `get_hosts`, `get_online_state` and `get_remediations` take `ids` as a multi-value query parameter (`ids=a&ids=b`, collectionFormat `multi`); the host sends one value, so each call reads one ID. `get_hosts` accepts up to 100 IDs upstream.
- **FQL.** Filters are Falcon Query Language: `field:'value'`, `+` for AND, `,` for OR, `>=` and the like on ranges, `!` for negation, `*` wildcards where a field allows them. Spotlight's `filter` is required and takes no wildcards.
- **Paging.** Hosts and alerts IDs page by `offset`; `search_alerts`, vulnerabilities and installed patches page by an `after` token from `meta.pagination`.
- **Alerts replaced detections.** The definition uses the Alerts API (`/alerts/...`). The Incidents API (`/incidents/...`) was marked "DEPRECATED: the incidentapi will be removed in March 2026" in FalconPy's endpoint map, and `GET https://api.crowdstrike.com/incidents/queries/incidents/v1` answered 404 on 2026-12-26 (live paths answer 401), so incidents, behaviors and CrowdScore are not included.
- **Read-only POSTs.** `get_alerts`, `search_alerts`, `get_network_address_history` and `get_login_history` are POSTs that only read, listed in `ask`; each description carries the body.
- **Intelligence tools** (`search_indicators`, `search_actors`) need a Falcon Intelligence subscription.
- **Rate limits:** CrowdStrike documents them inside the console; not read.

## What was verified and how

- **No public OpenAPI document.** CrowdStrike's Swagger is behind the Falcon console login, and the `specs/` folder of CrowdStrike's gofalcon repository holds no Swagger file (checked through the GitHub API). Every tool is an `extra` checked against CrowdStrike's own FalconPy SDK endpoint maps, which carry each operation's ID, method, path and parameters as generated from the Swagger: https://github.com/CrowdStrike/falconpy/tree/main/src/falconpy/_endpoint (`_hosts.py`, `_host_group.py`, `_alerts.py`, `_spotlight_vulnerabilities.py`, `_intel.py`, `_oauth2.py`). Body keys come from FalconPy's service classes: `composite_ids` (`alerts.py`, `get_alerts_v2`), `filter`/`sort`/`limit`/`after` (`alerts.py`, combined alerts), `ids` (`hosts.py`).
- `node scripts/library.mjs crowdstrike-falcon --check` passes.
- **Live route checks, no credentials, 2026-12-26.** Every tool's path on `https://api.crowdstrike.com` answered **401 Unauthorized** (GETs as GET, the four POSTs as POST with `{}`), while made-up paths (`/devices/nonexistent/zzz/v1`, `/alerts/zzz/alerts/v9`) answered **404**: so all 15 routes exist with the method given. 0 of 15 tools returned data; none can without a client.

## Not verified

- Any response body; any call with a token.
- That a single `ids` value is accepted where several are expected (it is in FalconPy usage, but not tried here).
- Rate limits and the console's API-client steps.
- FQL field examples in the notes come from the parameter descriptions in FalconPy's maps (`last_seen`, `status`, `severity`, `product`, `cve.severity`, `target_industries`); none were run.

## Free test access

CrowdStrike offers a Falcon trial from https://www.crowdstrike.com/products/trials/ ; whether a trial includes API clients was not checked. There is no public sandbox API.

## Host support needed

Not for sign-in. Optional: repeated query parameters (`ids=a&ids=b`) so one call can read many hosts or remediations.
