# How to connect ibl.ai to Esri ArcGIS

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Esri ArcGIS as 9 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Esri ArcGIS with the credentials you gave the server, which stay on it.

**How it was checked:** Live, partly: some tools were called against a live system and answered; the others stand on the vendor's documents. Details under [What was verified and how](#what-was-verified-and-how).

![The Esri ArcGIS tile picked under Systems, beside the HTTP API form it fills: name `esri-arcgis`, a base URL of the shape `https://services3.arcgis.com/AbC123xyz/arcgis`, the sign-in fields, the hint and the first endpoints](screenshots/esri-arcgis.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_services` | `GET /rest/services?f=json` | Lists the folders and services at the server’s root, each service with its name and type (FeatureServer, MapServer and others). |
| `list_folder_services` | `GET /rest/services/{folder}?f=json` | Lists the services in one folder. |
| `get_feature_service` | `GET /rest/services/{serviceName}/FeatureServer?f=json` | Describes a feature service: its layers and tables with their IDs, its spatial reference and what it supports. |
| `get_layer` | `GET /rest/services/{serviceName}/FeatureServer/{layerId}?f=json` | Describes one layer or table: its fields and their types, geometry type, relationships and maxRecordCount. |
| `query_layer` | `GET /rest/services/{serviceName}/FeatureServer/{layerId}/query?f=json` | Returns the features or rows of a layer or table that match where (SQL, e.g. STATUS = 'Open'), a geometry or a time; returnCountOnly counts them, and outStatistics with groupByFieldsForStatistics sums or averages them; page with resultOffset and resultRecordCount while exceededTransferLimit is true. |
| `query_related_records` | `GET /rest/services/{serviceName}/FeatureServer/{layerId}/queryRelatedRecords?f=json` | Returns the records related to given features through one of the layer’s relationships, e.g. the inspections of a hydrant. |
| `query_service` | `GET /rest/services/{serviceName}/FeatureServer/query?f=json` | Queries several layers of a feature service at once, each with its own where clause in layerDefs, optionally within a geometry. |
| `get_map_service` | `GET /rest/services/{serviceName}/MapServer?f=json` | Describes a map service: its layers and tables with their IDs, extent and spatial reference. |
| `query_map_layer` | `GET /rest/services/{serviceName}/MapServer/{layerId}/query?f=json` | Returns the features of a map service layer that match where; returnCountOnly counts them. |

In a deployment each tool's name starts with the system's, e.g. `esri_arcgis_list_services`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `esri_arcgis_list_services`

`GET /rest/services?f=json` · reads

Lists the folders and services at the server’s root, each service with its name and type (FeatureServer, MapServer and others).

It takes no parameters.

### `esri_arcgis_list_folder_services`

`GET /rest/services/{folder}?f=json` · reads

Lists the services in one folder.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `folder` | path | yes | The folder’s name, from list_services. |

### `esri_arcgis_get_feature_service`

`GET /rest/services/{serviceName}/FeatureServer?f=json` · reads

Describes a feature service: its layers and tables with their IDs, its spatial reference and what it supports.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `serviceName` | path | yes | The service’s name as list_services gives it; one in a folder is folder/name. |

### `esri_arcgis_get_layer`

`GET /rest/services/{serviceName}/FeatureServer/{layerId}?f=json` · reads

Describes one layer or table: its fields and their types, geometry type, relationships and maxRecordCount.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `serviceName` | path | yes | The service’s name as list_services gives it; one in a folder is folder/name. |
| `layerId` | path | yes | The layer’s or table’s number, from the service’s layers and tables. |

### `esri_arcgis_query_layer`

`GET /rest/services/{serviceName}/FeatureServer/{layerId}/query?f=json` · reads

Returns the features or rows of a layer or table that match where (SQL, e.g. STATUS = 'Open'), a geometry or a time; returnCountOnly counts them, and outStatistics with groupByFieldsForStatistics sums or averages them; page with resultOffset and resultRecordCount while exceededTransferLimit is true.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `serviceName` | path | yes | The service’s name as list_services gives it; one in a folder is folder/name. |
| `layerId` | path | yes | The layer’s or table’s number, from the service’s layers and tables. |
| `where` | query | no | A SQL WHERE clause on the layer’s fields; 1=1 for all. |
| `objectIds` | query | no | — |
| `outFields` | query | no | Fields to return, comma-separated, or *. |
| `returnGeometry` | query | no | false to return attributes only. |
| `orderByFields` | query | no | — |
| `resultOffset` | query | no | — |
| `resultRecordCount` | query | no | — |
| `returnCountOnly` | query | no | — |
| `returnDistinctValues` | query | no | — |
| `groupByFieldsForStatistics` | query | no | — |
| `outStatistics` | query | no | JSON, e.g. [{"statisticType":"sum","onStatisticField":"AMOUNT","outStatisticFieldName":"total"}]. |
| `geometry` | query | no | For an envelope: xmin,ymin,xmax,ymax; for a point: x,y. |
| `geometryType` | query | no | e.g. esriGeometryEnvelope or esriGeometryPoint. |
| `spatialRel` | query | no | e.g. esriSpatialRelIntersects (the default). |
| `inSR` | query | no | The geometry’s spatial reference, e.g. 4326. |
| `outSR` | query | no | The spatial reference to return geometry in, e.g. 4326. |
| `time` | query | no | — |

### `esri_arcgis_query_related_records`

`GET /rest/services/{serviceName}/FeatureServer/{layerId}/queryRelatedRecords?f=json` · reads

Returns the records related to given features through one of the layer’s relationships, e.g. the inspections of a hydrant.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `serviceName` | path | yes | The service’s name as list_services gives it; one in a folder is folder/name. |
| `layerId` | path | yes | The layer’s or table’s number, from the service’s layers and tables. |
| `objectIds` | query | no | The source features’ object IDs, comma-separated. |
| `relationshipId` | query | no | The relationship’s ID, from get_layer. |
| `outFields` | query | no | — |
| `definitionExpression` | query | no | A SQL WHERE clause on the related records. |
| `returnGeometry` | query | no | — |
| `orderByFields` | query | no | — |
| `resultOffset` | query | no | — |
| `resultRecordCount` | query | no | — |
| `returnCountOnly` | query | no | — |

### `esri_arcgis_query_service`

`GET /rest/services/{serviceName}/FeatureServer/query?f=json` · reads

Queries several layers of a feature service at once, each with its own where clause in layerDefs, optionally within a geometry.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `serviceName` | path | yes | The service’s name as list_services gives it; one in a folder is folder/name. |
| `layerDefs` | query | no | Per-layer where clauses, e.g. {"0":"STATUS = 'Open'","2":"1=1"}. |
| `geometry` | query | no | For an envelope: xmin,ymin,xmax,ymax; for a point: x,y. |
| `geometryType` | query | no | e.g. esriGeometryEnvelope or esriGeometryPoint. |
| `inSR` | query | no | — |
| `spatialRel` | query | no | — |
| `time` | query | no | — |
| `outSR` | query | no | — |
| `returnGeometry` | query | no | — |
| `returnIdsOnly` | query | no | — |
| `returnCountOnly` | query | no | — |

### `esri_arcgis_get_map_service`

`GET /rest/services/{serviceName}/MapServer?f=json` · reads

Describes a map service: its layers and tables with their IDs, extent and spatial reference.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `serviceName` | path | yes | The service’s name as list_services gives it; one in a folder is folder/name. |

### `esri_arcgis_query_map_layer`

`GET /rest/services/{serviceName}/MapServer/{layerId}/query?f=json` · reads

Returns the features of a map service layer that match where; returnCountOnly counts them.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `serviceName` | path | yes | The service’s name as list_services gives it; one in a folder is folder/name. |
| `layerId` | path | yes | The layer’s or table’s number, from the service’s layers and tables. |
| `where` | query | no | A SQL WHERE clause on the layer’s fields; 1=1 for all. |
| `outFields` | query | no | Fields to return, comma-separated, or *. |
| `returnGeometry` | query | no | — |
| `orderByFields` | query | no | — |
| `resultOffset` | query | no | — |
| `resultRecordCount` | query | no | — |
| `returnCountOnly` | query | no | — |

## How does the server sign in?

One fixed header on every call: `X-Esri-Authorization: Bearer <key>`.

What to have ready: Your ArcGIS Server or hosted-services address (up to /arcgis or the web adaptor’s name) and an API key from API key credentials in your portal, granted access to the layers the agent may read.

What the form asks for once the tile is picked:

- **Upstream Auth Header**, filled with `X-Esri-Authorization: Bearer `: add the key after it. On save the key goes to the platform's env file on the server (mode 0600) as `ESRI_ARCGIS_API_KEY`; the stored definition keeps only `X-Esri-Authorization: Bearer ${ESRI_ARCGIS_API_KEY}`.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `esri_arcgis_query_layer` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/esri-arcgis/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"esri_arcgis_query_layer","arguments":{"serviceName":"2020_Census_State_Apportionment","layerId":"0","where":"1=1","returnCountOnly":"true"}}}'
```

The server makes `GET /rest/services/{serviceName}/FeatureServer/{layerId}/query` on Esri ArcGIS with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<Esri ArcGIS's JSON answer, as text>"
      }
    ]
  }
}
```

Recorded answer: `{"count": 52, …}` from Esri's public sample organization, in the live read of 2026-12-26 recorded below.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

- **The services address.** The tools call the ArcGIS REST services directory, so the base URL is the part before `/rest/services`:
  - ArcGIS Online hosted layers: `https://services<N>.arcgis.com/<orgId>/arcgis` (the host and org ID appear in any hosted layer's URL in the item page).
  - ArcGIS Enterprise or ArcGIS Server: `https://<host>/<web adaptor name>`, e.g. `https://gis.example.com/server`.
- **An API key** from **API key credentials** in the customer's portal:
  1. The creating account must be Creator or higher with the privileges "Assign privileges to OAuth 2.0 applications" and "Generate API keys" (ArcGIS Enterprise 11.4 or later).
  2. Create an API key credentials item, set no privileges beyond what is needed, and under **item access** add only the hosted layers the agent may read (at most 100 items the account owns).
  3. Set an expiration date (keys are valid for up to one year), generate the key and copy it at once: it is shown only when generated.
  - Changing the credential's privileges, item access or expiration invalidates every key generated from it.
  - Source: https://developers.arcgis.com/documentation/security-and-authentication/api-key-authentication/
- **Public layers need nothing.** A layer shared publicly answers without a key; the header is then ignored.

## How sign-in works

- **One fixed header**, which the host supports: `X-Esri-Authorization: Bearer <API key>`. Esri lists two headers, `Authorization` and `X-Esri-Authorization`, both taking `Bearer <access token>`; `X-Esri-Authorization` is the one for services behind web-tier authentication and avoids clashes with other systems that use `Authorization`. ArcGIS Server accepts header tokens from version 10.5.1. Source: https://developers.arcgis.com/documentation/security-and-authentication/reference/http-authorization-headers/
- If a server refuses the custom header, the customer can switch the definition's header to `Authorization: Bearer `. Esri's API key page shows the key as a `token` parameter instead (https://developers.arcgis.com/documentation/security-and-authentication/api-key-authentication/how-to-use-an-api-key/); the host does not add query parameters for sign-in, so the header is used.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Esri ArcGIS** tile.
2. Enter the address, of the shape `https://services3.arcgis.com/AbC123xyz/arcgis` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "esri-arcgis",
    "baseUrl": "https://services3.arcgis.com/AbC123xyz/arcgis",
    "key": "${ESRI_ARCGIS_KEY}"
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

Once Esri ArcGIS's tools are in a deployed server (here named `esri-arcgis`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/esri-arcgis/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `esri_arcgis_list_services` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http esri-arcgis https://ontology.school.edu/<platform>/esri-arcgis/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"esri-arcgis": {"type": "http", "url": "https://ontology.school.edu/<platform>/esri-arcgis/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `Esri ArcGIS` and the URL `https://ontology.school.edu/<platform>/esri-arcgis/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "esri-arcgis": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/esri-arcgis/mcp",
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
  "input": "Which tools do you have from Esri ArcGIS?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "esri_arcgis",
      "server_url": "https://ontology.school.edu/<platform>/esri-arcgis/mcp",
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
    "esri-arcgis": {
      "httpUrl": "https://ontology.school.edu/<platform>/esri-arcgis/mcp",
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
      "esri-arcgis": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/esri-arcgis/mcp",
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
    "esri-arcgis": {
      "url": "https://ontology.school.edu/<platform>/esri-arcgis/mcp",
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
    "esri-arcgis": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/esri-arcgis/mcp",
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

- **`f=json` on every call.** Every resource answers HTML unless `f` says otherwise (`query` also takes `geojson` and `pbf`). Each tool sends `f=json` as a fixed query value the agent never sees, which relies on the `fixed` endpoint field newly added to `scripts/library.mjs` and the host in the same working tree; without it every answer would be an HTML page. Sources: the Query pages below.
- **Paging.** A query returns at most the layer's `maxRecordCount` (often 1000 or 2000; `get_layer` shows it) and sets `exceededTransferLimit: true` when more remain; page with `resultOffset` and `resultRecordCount`. `orderByFields` and `resultOffset` need the layer to support advanced queries and pagination. Source: https://developers.arcgis.com/rest/services-reference/enterprise/query-feature-service-layer/ and https://developers.arcgis.com/rest/services-reference/enterprise/query-map-service-layer/
- **Services in folders.** A service in a folder is named `folder/name`; the slash must reach the server as a path separator, and whether the host encodes it as `%2F` in a path parameter was not tested. ArcGIS Online hosted services sit at the root, with no folders.
- **Portal content is on another host.** Searching items, users and groups (`/sharing/rest/search` and the like) is the portal's API, on `www.arcgis.com` or the Enterprise portal, not on the services host, so it is not part of this definition; it would be a second definition with the portal as its base URL.
- **Rate limits:** no published numeric limit was found for querying hosted feature layers.

## What was verified and how

- **No OpenAPI document.** Esri publishes the REST API as reference pages, so every tool is an `extra` entry checked against them:
  - Catalog (`/rest/services`, `f`): https://developers.arcgis.com/rest/services-reference/enterprise/catalog/
  - Layer resource (fields, geometryType, relationships, maxRecordCount): https://developers.arcgis.com/rest/services-reference/enterprise/layer-feature-service/
  - Query (Feature Service/Layer) and every parameter name used: https://developers.arcgis.com/rest/services-reference/enterprise/query-feature-service-layer/
  - Query Related Records: https://developers.arcgis.com/rest/services-reference/enterprise/query-related-records-feature-service/
  - Query (Feature Service), `layerDefs` format: https://developers.arcgis.com/rest/services-reference/enterprise/query-feature-service/
  - Query (Map Service/Layer): https://developers.arcgis.com/rest/services-reference/enterprise/query-map-service-layer/
- **Live reads, no credentials,** against Esri's public sample organization on ArcGIS Online, `https://services.arcgis.com/P3ePLMYs2RVChkJx/arcgis`, on 2026-12-26:
  - `GET /rest/services?f=json` answered with `services[]` (name, type, url): confirms `list_services` and the hosted base-URL form.
  - `GET /rest/services/2020_Census_State_Apportionment/FeatureServer?f=json` answered with the service description: `get_feature_service`.
  - `GET …/FeatureServer/0?f=json` answered with `name`, `maxRecordCount` (2000), `fields` (22) and `geometryType`: `get_layer`.
  - `GET …/FeatureServer/0/query?where=1=1&returnCountOnly=true&f=json` answered `{"count": 52, …}`: `query_layer`.
  - A layer not shared publicly answered `{"error": {"code": 499, "message": "Token Required"}}`, which is what a missing or wrong key looks like.
- `node scripts/library.mjs esri-arcgis --check` passes.

## Not verified

- **No call with a key.** That ArcGIS Online hosted services accept `X-Esri-Authorization` (rather than only `Authorization` or `token`) was not tried.
- **No live call** to `list_folder_services`, `query_related_records`, `query_service`, `get_map_service` or `query_map_layer`.
- **The API key steps** are from Esri's overview page; the step-by-step tutorial it links was not read.

## Free test access

- **ArcGIS Location Platform** offers a free account with a monthly free tier, including hosted feature layers and API key credentials: https://location.arcgis.com/sign-up/
- **ArcGIS Online** has a 21-day free trial: https://www.esri.com/en-us/arcgis/products/arcgis-online/trial
- Many public layers need no account at all, as the live reads above show. The sign-up pages' current terms were not checked.
