# How to connect ibl.ai to CrowdStrike Falcon

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves CrowdStrike Falcon as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read CrowdStrike Falcon with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The CrowdStrike Falcon tile picked under Systems, beside the HTTP API form it fills: name `crowdstrike-falcon`, a base URL of the shape `https://api.crowdstrike.com`, the sign-in fields, the hint and the first endpoints](screenshots/crowdstrike-falcon.png)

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

## Tools in detail

### `crowdstrike_falcon_search_hosts`

`GET /devices/combined/devices/v1` · reads

Searches hosts by an FQL filter, e.g. platform_name:'Windows'+hostname:'WS*', and returns full host records: hostname, OS, agent version, IPs, last seen, policies and groups.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `filter` | query | no | An FQL expression, e.g. hostname:'web-01' or last_seen:>='2026-12-01'. |
| `sort` | query | no | A field and direction, e.g. hostname.asc or last_seen.desc; device_id.asc by default. |
| `limit` | query | no | Records to return, 1 to 10000. |
| `offset` | query | no | The next value from the previous call's meta.pagination; leave out on the first call. |
| `fields` | query | no | Fields to return, comma-separated, e.g. hostname,device_id. |

### `crowdstrike_falcon_get_hosts`

`GET /devices/entities/devices/v2` · reads

Returns one host's full record by its host ID (device_id), as search_hosts gives it.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `ids` | query | no | A host ID (device_id / aid); one per call. |

### `crowdstrike_falcon_get_online_state`

`GET /devices/entities/online-state/v1` · reads

Returns whether a host is online, offline or unknown.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `ids` | query | no | A host ID (device_id / aid); one per call. |

### `crowdstrike_falcon_list_host_groups`

`GET /devices/combined/host-groups/v1` · reads

Lists host groups with their type, assignment rule and description; filter by FQL, e.g. name:'Servers'.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `filter` | query | no | An FQL expression, e.g. name:'Servers'. |
| `sort` | query | no | — |
| `limit` | query | no | Records to return, 1 to 5000. |
| `offset` | query | no | — |

### `crowdstrike_falcon_list_host_group_members`

`GET /devices/combined/host-group-members/v1` · reads

Lists the hosts in a host group, with their details.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | query | no | The host group's ID, from list_host_groups. |
| `filter` | query | no | — |
| `sort` | query | no | — |
| `limit` | query | no | Records to return, 1 to 5000. |
| `offset` | query | no | — |

### `crowdstrike_falcon_search_alert_ids`

`GET /alerts/queries/alerts/v2` · reads

Searches alerts (endpoint detections and others) by an FQL filter or free text and returns their composite IDs, which get_alerts reads; up to 10000 by offset.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `filter` | query | no | An FQL expression on alert fields, e.g. status:'new'+severity:>=70+product:'epp'. |
| `q` | query | no | Text searched across all alert metadata. |
| `sort` | query | no | A field and direction, e.g. created_timestamp\|desc. |
| `limit` | query | no | IDs to return, 100 by default, 10000 at most. |
| `offset` | query | no | The first ID to return, from 0. |
| `include_hidden` | query | no | true to include hidden alerts. |

### `crowdstrike_falcon_get_alerts`

`POST /alerts/entities/alerts/v2` · reads (a question sent as a POST, ticked as a read)

Returns full alerts by their composite IDs: severity, tactic and technique, host, user, process tree, command line and status. Body: {"composite_ids": ["…"]}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `include_hidden` | query | no | true to include hidden alerts. |
| `body` | body | yes | The JSON body to send, as one object. |

### `crowdstrike_falcon_search_alerts`

`POST /alerts/combined/alerts/v1` · reads (a question sent as a POST, ticked as a read)

Searches alerts by an FQL filter and returns the full alerts, paged with an after token for large result sets. Body: {"filter": "status:'new'+severity:>=70", "sort": "created_timestamp|desc", "limit": 100, "after": "…"}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `body` | body | yes | The JSON body to send, as one object. |

### `crowdstrike_falcon_get_network_address_history`

`POST /devices/combined/devices/network-address-history/v1` · reads (a question sent as a POST, ticked as a read)

Returns the history of a host's IP and MAC addresses. Body: {"ids": ["<host ID>"]}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `body` | body | yes | The JSON body to send, as one object. |

### `crowdstrike_falcon_get_login_history`

`POST /devices/combined/devices/login-history/v2` · reads (a question sent as a POST, ticked as a read)

Returns recent interactive logins on up to ten hosts, with user and time. Body: {"ids": ["<host ID>"]}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | Logins to return, 1 to 100. |
| `from` | query | no | The start of the window, inclusive. |
| `to` | query | no | The end of the window, inclusive. |
| `body` | body | yes | The JSON body to send, as one object. |

### `crowdstrike_falcon_search_vulnerabilities`

`GET /spotlight/combined/vulnerabilities/v1` · reads

Searches Falcon Spotlight vulnerabilities on hosts by an FQL filter, e.g. status:'open'+cve.severity:'CRITICAL'; facet adds host, CVE and remediation details. A filter is required.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `filter` | query | no | Required. An FQL expression, e.g. status:'open'+cve.id:'CVE-2024-3400' or aid:'<host ID>'; wildcards are not supported. |
| `sort` | query | no | e.g. updated_timestamp\|asc. |
| `limit` | query | no | Items to return, 100 by default, 5000 at most. |
| `after` | query | no | The after token from the previous response's meta.pagination. |
| `facet` | query | no | One of host_info, remediation, cve or evaluation_logic. |

### `crowdstrike_falcon_get_remediations`

`GET /spotlight/entities/remediations/v2` · reads

Returns a Spotlight remediation's details: the action to take, the patch or upgrade, and its reference.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `ids` | query | no | A remediation ID, as search_vulnerabilities returns it with facet=remediation; one per call. |

### `crowdstrike_falcon_list_installed_patches`

`GET /spotlight/combined/installed-patches/v1` · reads

Lists the patches installed on hosts, and whether a reboot is required; filter by aid, hostname or reboot_required.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `filter` | query | no | An FQL expression on aid, cid, hostname or reboot_required, e.g. hostname:'web-01'. |
| `sort` | query | no | hostname\|asc or hostname\|desc. |
| `limit` | query | no | — |
| `after` | query | no | The after token from the previous response. |

### `crowdstrike_falcon_search_indicators`

`GET /intel/combined/indicators/v1` · reads

Searches CrowdStrike threat-intelligence indicators (domains, IPs, hashes) with their malicious confidence, actors and malware families; needs a Falcon Intelligence subscription.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `filter` | query | no | An FQL expression, e.g. indicator:'evil.example.com' or malicious_confidence:'high'. |
| `q` | query | no | Text searched across all fields. |
| `sort` | query | no | e.g. published_date\|desc. |
| `limit` | query | no | Indicators to return, 1 to 10000. |
| `offset` | query | no | — |
| `include_deleted` | query | no | — |

### `crowdstrike_falcon_search_actors`

`GET /intel/combined/actors/v1` · reads

Searches CrowdStrike's threat-actor profiles: names, motivations, targeted industries and countries, first and last activity; needs a Falcon Intelligence subscription.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `filter` | query | no | An FQL expression, e.g. target_industries.value:'Education'. |
| `q` | query | no | Text searched across all fields. |
| `sort` | query | no | e.g. created_date\|desc. |
| `limit` | query | no | Actors to return, 1 to 5000. |
| `offset` | query | no | — |
| `fields` | query | no | Fields to return, or __full__ for every field; __basic__ by default. |

## How does the server sign in?

OAuth 2.0 client credentials; token address `/oauth2/token`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: Your Falcon cloud's API address (api.crowdstrike.com for US-1, api.us-2, api.eu-1 or api.laggar.gcw for US-GOV-1) and an API client made on the API clients and keys page of the Falcon console, with Read scope only on Hosts, Host groups, Alerts, Vulnerabilities and, if licensed, Indicators and Actors (Falcon Intelligence).

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Client credentials**.
- **Token URL**, filled with `/oauth2/token`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `CROWDSTRIKE_FALCON_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**.
- **Refresh Token (optional)**: left empty for this sign-in.
- **Credentials in the body** unticked: the client ID and secret go in a Basic header.
- **Second Key Header (optional)**: left empty.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `crowdstrike_falcon_search_hosts` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/crowdstrike-falcon/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"crowdstrike_falcon_search_hosts","arguments":{}}}'
```

The server makes `GET /devices/combined/devices/v1` on CrowdStrike Falcon with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<CrowdStrike Falcon's JSON answer, as text>"
      }
    ]
  }
}
```

The text is CrowdStrike Falcon's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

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

![A deployed server's page, the demo's `institution` server: its endpoint, its tool count and the Connect tab's snippets](screenshots/_deployed-server.png)

![A tool run in the demo server's Playground, with the same sign-in a client would use](screenshots/_playground.png)

## Connect it to Claude, ChatGPT, Gemini and other clients

Once CrowdStrike Falcon's tools are in a deployed server (here named `crowdstrike-falcon`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/crowdstrike-falcon/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `crowdstrike_falcon_search_hosts` and so on, only those in the toolsets the key reaches.

The examples use the host `ontology.school.edu`; put your own host, platform and key in their place. Keep the key in an environment variable where the client allows it.

| Client | Sends the header | Reaches a localhost server | Fits |
| --- | --- | --- | --- |
| Claude Code | yes | yes | yes |
| Claude Desktop, claude.ai (custom connector) | yes, as an API key | no: it connects from Anthropic's cloud | yes, on a public HTTPS address on port 443 |
| Claude Desktop (local config, through `mcp-remote`) | yes | yes | yes |
| ChatGPT (developer mode app) | no: OAuth or no sign-in only | no | no |
| OpenAI Responses API (`mcp` tool) | yes, in `headers` | no: it connects from OpenAI | yes, on a public HTTPS address |
| Gemini CLI | yes | yes | yes |
| opencode | yes | yes | yes |
| Cursor | yes | yes | yes |
| VS Code (Copilot agent mode) | yes | yes | yes |

### Claude Code

```bash
claude mcp add --transport http crowdstrike-falcon https://ontology.school.edu/<platform>/crowdstrike-falcon/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"crowdstrike-falcon": {"type": "http", "url": "https://ontology.school.edu/<platform>/crowdstrike-falcon/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `CrowdStrike Falcon` and the URL `https://ontology.school.edu/<platform>/crowdstrike-falcon/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "crowdstrike-falcon": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/crowdstrike-falcon/mcp",
        "--header",
        "Authorization:${AUTH_HEADER}"
      ],
      "env": {
        "AUTH_HEADER": "Api-Token <ibl.ai platform token>"
      }
    }
  }
}
```

Source: https://github.com/geelen/mcp-remote

### ChatGPT

ChatGPT's developer-mode apps (custom MCP servers) offer OAuth, no authentication, or either; they cannot send this server's `Api-Token` header, so ChatGPT itself cannot connect to it today. Source: https://developers.openai.com/api/docs/guides/developer-mode

With the OpenAI API, the Responses API's `mcp` tool does send a header. OpenAI calls the server from its own side, so it must be on a public HTTPS address:

```json
{
  "model": "<model>",
  "input": "Which tools do you have from CrowdStrike Falcon?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "crowdstrike_falcon",
      "server_url": "https://ontology.school.edu/<platform>/crowdstrike-falcon/mcp",
      "headers": {
        "Authorization": "Api-Token <ibl.ai platform token>"
      },
      "require_approval": "always"
    }
  ]
}
```

`require_approval` is `always` by default; `never`, or a list of tool names, relaxes it, and `allowed_tools` keeps the model to some tools. Sources: https://developers.openai.com/api/docs/guides/tools-connectors-mcp and https://developers.openai.com/api/reference/resources/responses/methods/create

### Gemini CLI

`~/.gemini/settings.json` (every project) or `.gemini/settings.json` (this project); `httpUrl` is streamable HTTP:

```json
{
  "mcpServers": {
    "crowdstrike-falcon": {
      "httpUrl": "https://ontology.school.edu/<platform>/crowdstrike-falcon/mcp",
      "headers": {
        "Authorization": "Api-Token <ibl.ai platform token>"
      }
    }
  }
}
```

Source: https://geminicli.com/docs/tools/mcp-server/

### opencode

`opencode.json` in the project, or the global config; current opencode puts servers under `mcp.servers` and needs `oauth: false` for a server signed in by a header, since it tries OAuth on remote servers otherwise:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "crowdstrike-falcon": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/crowdstrike-falcon/mcp",
        "oauth": false,
        "headers": {
          "Authorization": "Api-Token {env:ONTOLOGY_TOKEN}"
        }
      }
    }
  }
}
```

Source: https://opencode.ai/docs/mcp-servers/

### Cursor

`~/.cursor/mcp.json` (every project) or `.cursor/mcp.json` (this project):

```json
{
  "mcpServers": {
    "crowdstrike-falcon": {
      "url": "https://ontology.school.edu/<platform>/crowdstrike-falcon/mcp",
      "headers": {
        "Authorization": "Api-Token ${env:ONTOLOGY_TOKEN}"
      }
    }
  }
}
```

Source: https://cursor.com/docs/mcp

### VS Code (GitHub Copilot agent mode)

`.vscode/mcp.json` in the workspace, or the `mcp.json` of your user profile; VS Code asks for the key once and keeps it:

```json
{
  "inputs": [
    {
      "type": "promptString",
      "id": "ontology-token",
      "description": "ibl.ai platform token",
      "password": true
    }
  ],
  "servers": {
    "crowdstrike-falcon": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/crowdstrike-falcon/mcp",
      "headers": {
        "Authorization": "Api-Token ${input:ontology-token}"
      }
    }
  }
}
```

Source: https://code.visualstudio.com/docs/agents/reference/mcp-configuration

More, with Codex CLI and your own code: [connecting agents and clients](../guides/connect-agents.md).
A worked run with a real client, with screenshots: [connecting opencode](../guides/connect-opencode.md).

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
