# How to connect ibl.ai to ClinicalTrials.gov

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves ClinicalTrials.gov as 9 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read ClinicalTrials.gov with the credentials you gave the server, which stay on it.

**How it was checked:** Live, every tool: every tool was called against a live system and answered. Details under [What was verified and how](#what-was-verified-and-how).

![The ClinicalTrials.gov tile picked under Systems, beside the HTTP API form it fills: name `clinicaltrials-gov`, base URL `https://clinicaltrials.gov/api/v2`, the sign-in fields, the hint and the first endpoints](screenshots/clinicaltrials-gov.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `search_studies` | `GET /studies` | Searches registered clinical studies by condition, intervention, place, sponsor, outcome or free text, with filters on overall status and distance from a point; returns a page and a nextPageToken while more remain. |
| `get_study` | `GET /studies/{nctId}` | Returns one study by its NCT number (NCT01234567): its protocol, eligibility, locations, contacts and, where posted, results. |
| `get_data_model` | `GET /studies/metadata` | Returns the study data model: every field's name, piece name and type, which fields and sort may name. |
| `list_search_areas` | `GET /studies/search-areas` | Lists the search areas behind each query.* parameter and the fields each one searches. |
| `list_enums` | `GET /studies/enums` | Lists every enumerated field's allowed values, e.g. the overall statuses filter.overallStatus takes. |
| `get_size_stats` | `GET /stats/size` | Returns statistics on study record sizes: the total count, average size and the largest studies. |
| `get_field_value_stats` | `GET /stats/field/values` | Returns the most frequent values of given fields across all studies, with counts, e.g. fields=Phase or OverallStatus. |
| `get_field_size_stats` | `GET /stats/field/sizes` | Returns how many items list fields hold across studies, e.g. how many locations or conditions studies list. |
| `get_version` | `GET /version` | Returns the API version and the date the study data was last refreshed. |

In a deployment each tool's name starts with the system's, e.g. `clinicaltrials_gov_search_studies`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `clinicaltrials_gov_search_studies`

`GET /studies` · reads

Searches registered clinical studies by condition, intervention, place, sponsor, outcome or free text, with filters on overall status and distance from a point; returns a page and a nextPageToken while more remain.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `query.cond` | query | no | "Conditions or disease" query in [Essie expression syntax](/find-studies/constructing-complex-search-queries). See "ConditionSearch Area" on [Search Areas](/data-api/about-api/search-areas#ConditionSearch) for more details. |
| `query.term` | query | no | "Other terms" query in [Essie expression syntax](/find-studies/constructing-complex-search-queries). See "BasicSearch Area" on [Search Areas](/data-api/about-api/search-areas#BasicSearch) for more details. |
| `query.locn` | query | no | "Location terms" query in [Essie expression syntax](/find-studies/constructing-complex-search-queries). See "LocationSearch Area" on [Search Areas](/data-api/about-api/search-areas#LocationSearch) for more details. |
| `query.titles` | query | no | "Title / acronym" query in [Essie expression syntax](/find-studies/constructing-complex-search-queries). See "TitleSearch Area" on [Search Areas](/data-api/about-api/search-areas#TitleSearch) for more details. |
| `query.intr` | query | no | "Intervention / treatment" query in [Essie expression syntax](/find-studies/constructing-complex-search-queries). See "InterventionSearch Area" on [Search Areas](/data-api/about-api/search-areas#InterventionSearch) for more details. |
| `query.outc` | query | no | "Outcome measure" query in [Essie expression syntax](/find-studies/constructing-complex-search-queries). See "OutcomeSearch Area" on [Search Areas](/data-api/about-api/search-areas#OutcomeSearch) for more details. |
| `query.spons` | query | no | "Sponsor / collaborator" query in [Essie expression syntax](/find-studies/constructing-complex-search-queries). See "SponsorSearch Area" on [Search Areas](/data-api/about-api/search-areas#SponsorSearch) for more details. |
| `query.lead` | query | no | Searches in "LeadSponsorName" field. See [Study Data Structure](/data-api/about-api/study-data-structure#LeadSponsorName) for more details. The query is in [Essie expression syntax](/find-studies/constructing-complex-search-queries). |
| `query.id` | query | no | "Study IDs" query in [Essie expression syntax](/find-studies/constructing-complex-search-queries). See "IdSearch Area" on [Search Areas](/data-api/about-api/search-areas#IdSearch) for more details. |
| `filter.overallStatus` | query | no | Filter by comma- or pipe-separated list of statuses |
| `filter.geo` | query | no | Filter by geo-function. Currently only distance function is supported. Format: `distance(latitude,longitude,distance)` |
| `filter.ids` | query | no | Filter by comma- or pipe-separated list of NCT IDs (a.k.a. ClinicalTrials.gov identifiers). The provided IDs will be searched in [NCTId](data-api/about-api/study-data-structure#NCTId) and [NCTIdAlias](data-api/about-api/study-data-structure#NCTIdAlias) fields. |
| `filter.advanced` | query | no | Filter by query in [Essie expression syntax](/find-studies/constructing-complex-search-queries) |
| `fields` | query | no | If specified, must be non-empty comma- or pipe-separated list of fields to return. If unspecified, all fields will be returned. Order of the fields does not matter. For `csv` format, specify list of columns. The column names are available on [CSV Download](/data-api/about-api/csv-download). For `jso |
| `sort` | query | no | Comma- or pipe-separated list of sorting options of the studies. The returning studies are not sorted by default for a performance reason. Every list item contains a field/piece name and an optional sort direction (`asc` for ascending or `desc` for descending) after colon character. All piece and fi |
| `countTotal` | query | no | Count total number of studies in all pages and return `totalCount` field with first page, if `true`. For CSV, the result can be found in `x-total-count` response header. The parameter is ignored for the subsequent pages. |
| `pageSize` | query | no | Page size is maximum number of studies to return in response. It does not have to be the same for every page. If not specified or set to 0, the default value will be used. It will be coerced down to 1,000, if greater than that. |
| `pageToken` | query | no | Token to get next page. Set it to a `nextPageToken` value returned with the previous page in JSON format. For CSV, it can be found in `x-next-page-token` response header. Do not specify it for first page. |

### `clinicaltrials_gov_get_study`

`GET /studies/{nctId}` · reads

Returns one study by its NCT number (NCT01234567): its protocol, eligibility, locations, contacts and, where posted, results.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `nctId` | path | yes | NCT Number of a study. If found in [NCTIdAlias](data-api/about-api/study-data-structure#NCTIdAlias) field, 301 HTTP redirect to the actual study will be returned. |
| `fields` | query | no | If specified, must be non-empty comma- or pipe-separated list of fields to return. If unspecified, all fields will be returned. Order of the fields does not matter. For `csv` format, specify list of columns. The column names are available on [CSV Download](/data-api/about-api/csv-download). For `jso |
| `markupFormat` | query | no | Format of `markup` type fields: * `markdown`- [markdown](https://spec.commonmark.org/0.28/) format * `legacy`- compatible with classic PRS Applicable only to `json` format. |

### `clinicaltrials_gov_get_data_model`

`GET /studies/metadata` · reads

Returns the study data model: every field's name, piece name and type, which fields and sort may name.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `includeIndexedOnly` | query | no | Include indexed-only fields, if `true` |
| `includeHistoricOnly` | query | no | Include fields available only in historic data, if `true` |

### `clinicaltrials_gov_list_search_areas`

`GET /studies/search-areas` · reads

Lists the search areas behind each query.* parameter and the fields each one searches.

It takes no parameters.

### `clinicaltrials_gov_list_enums`

`GET /studies/enums` · reads

Lists every enumerated field's allowed values, e.g. the overall statuses filter.overallStatus takes.

It takes no parameters.

### `clinicaltrials_gov_get_size_stats`

`GET /stats/size` · reads

Returns statistics on study record sizes: the total count, average size and the largest studies.

It takes no parameters.

### `clinicaltrials_gov_get_field_value_stats`

`GET /stats/field/values` · reads

Returns the most frequent values of given fields across all studies, with counts, e.g. fields=Phase or OverallStatus.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `fields` | query | no | Filter by piece names or field paths of leaf fields. See [Data Structure](/data-api/about-api/study-data-structure) for the available values. If specified, must be non-empty comma- or pipe-separated list of fields to return. |
| `types` | query | no | Filter by field types |

### `clinicaltrials_gov_get_field_size_stats`

`GET /stats/field/sizes` · reads

Returns how many items list fields hold across studies, e.g. how many locations or conditions studies list.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `fields` | query | no | Filter by piece names or field paths of leaf fields. See [Data Structure](/data-api/about-api/study-data-structure) for the available values. If specified, must be non-empty comma- or pipe-separated list of fields to return. If unspecified, all available stats will be returned. |

### `clinicaltrials_gov_get_version`

`GET /version` · reads

Returns the API version and the date the study data was last refreshed.

It takes no parameters.

## How does the server sign in?

The API takes no key.

What to have ready: No key: the ClinicalTrials.gov API is public and takes none.

What the form asks for once the tile is picked:

- **Upstream Auth Header** stays empty: the API takes no key.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `clinicaltrials_gov_get_study` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/clinicaltrials-gov/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"clinicaltrials_gov_get_study","arguments":{"nctId":"NCT04280705","fields":"NCTId,BriefTitle,OverallStatus"}}}'
```

The server makes `GET /studies/{nctId}` on ClinicalTrials.gov with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<ClinicalTrials.gov's JSON answer, as text>"
      }
    ]
  }
}
```

Recorded answer: the ACTT trial, NCT04280705, with status COMPLETED, in the live read of 2026-12-26 recorded below.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

Nothing. The ClinicalTrials.gov API v2 is public, takes no key and no account. The base URL is fixed: `https://clinicaltrials.gov/api/v2`. Reference: https://clinicaltrials.gov/data-api/api

## How sign-in works

There is no sign-in. The definition's auth is an empty header (`{"header": ""}`), so the host sends nothing extra.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **ClinicalTrials.gov** tile.
2. Enter the address (`https://clinicaltrials.gov/api/v2` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "clinicaltrials-gov"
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

Once ClinicalTrials.gov's tools are in a deployed server (here named `clinicaltrials-gov`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/clinicaltrials-gov/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `clinicaltrials_gov_search_studies` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http clinicaltrials-gov https://ontology.school.edu/<platform>/clinicaltrials-gov/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"clinicaltrials-gov": {"type": "http", "url": "https://ontology.school.edu/<platform>/clinicaltrials-gov/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `ClinicalTrials.gov` and the URL `https://ontology.school.edu/<platform>/clinicaltrials-gov/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "clinicaltrials-gov": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/clinicaltrials-gov/mcp",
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
  "input": "Which tools do you have from ClinicalTrials.gov?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "clinicaltrials_gov",
      "server_url": "https://ontology.school.edu/<platform>/clinicaltrials-gov/mcp",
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
    "clinicaltrials-gov": {
      "httpUrl": "https://ontology.school.edu/<platform>/clinicaltrials-gov/mcp",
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
      "clinicaltrials-gov": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/clinicaltrials-gov/mcp",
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
    "clinicaltrials-gov": {
      "url": "https://ontology.school.edu/<platform>/clinicaltrials-gov/mcp",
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
    "clinicaltrials-gov": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/clinicaltrials-gov/mcp",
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

- **Paging.** `search_studies` returns a page of studies and a `nextPageToken` while more remain; the next call passes it as `pageToken` with every other parameter unchanged except `countTotal`, `pageSize` and `pageToken` (stated in the OpenAPI document's description of `GET /studies`). The last page has no token.
- **countTotal=true** adds `totalCount` to the first page only.
- **fields** trims each study to the named pieces (e.g. `NCTId,BriefTitle,OverallStatus`); without it each study is the full record, which can be large (the average record is about 17 KB, per `get_size_stats`).
- **Query syntax.** `query.*` parameters take Essie expressions; if a query holds only NCT IDs, the filters are ignored (OpenAPI document).
- **filter.geo** takes `distance(lat,lon,radius)`, e.g. `distance(40.7,-74.0,10mi)`.
- **Rate limits:** none stated in the OpenAPI document; none hit during testing.
- **Version:** the document is API version 2.0.5; `get_version` returns the version and the data timestamp.

## What was verified and how

- **Source:** every tool is cut from the vendor's own OpenAPI 3.0.3 document, https://clinicaltrials.gov/api/oas/v2 (version 2.0.5). The document holds nine operations; the definition uses all nine. `node scripts/library.mjs clinicaltrials-gov --check` passes.
- **Live reads, no credentials, 2026-12-26, all against https://clinicaltrials.gov/api/v2 — 9 of 9 tools returned data:**
  - `search_studies`: `GET /studies?query.cond=asthma&filter.overallStatus=RECRUITING&pageSize=2&countTotal=true&fields=NCTId,BriefTitle` answered `totalCount: 381` and two studies; a second call with the returned `pageToken` returned the next page; `filter.geo=distance(40.7,-74.0,10mi)` answered `totalCount: 28208`.
  - `get_study`: `GET /studies/NCT04280705?fields=NCTId,BriefTitle,OverallStatus` answered the ACTT trial, status COMPLETED.
  - `get_data_model`: `GET /studies/metadata` answered the field tree (protocolSection and children).
  - `list_search_areas`: `GET /studies/search-areas` answered the areas (BasicSearch and others).
  - `list_enums`: `GET /studies/enums` answered enum types (OrgStudyIdType and others).
  - `get_size_stats`: `GET /stats/size` answered `totalStudies: 617293`, `averageSizeBytes`, `percentiles`, `ranges`, `largestStudies`.
  - `get_field_value_stats`: `GET /stats/field/values?fields=Phase` answered the phase counts.
  - `get_field_size_stats`: `GET /stats/field/sizes?fields=Condition` answered list-size counts.
  - `get_version`: `GET /version` answered `apiVersion 2.0.5`, `dataTimestamp 2026-12-22T10:00:05`.

## Not verified

- Parameters not exercised live: `query.locn`, `query.titles`, `query.intr`, `query.outc`, `query.spons`, `query.lead`, `query.id`, `filter.ids`, `filter.advanced`, `sort`, `markupFormat`, `includeIndexedOnly`, `includeHistoricOnly`, `types`. Their names come from the OpenAPI document.
- No published rate limit was found.

## Free test access

Free and open: https://clinicaltrials.gov/api/v2/version answers without any account.

## Vendor documents the tools were cut from

- https://clinicaltrials.gov/api/oas/v2 (version 2.0.5)
