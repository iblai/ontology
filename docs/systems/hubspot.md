# How to connect ibl.ai to HubSpot CRM

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves HubSpot CRM as 14 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read HubSpot CRM with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The HubSpot CRM tile picked under Systems, beside the HTTP API form it fills: name `hubspot`, base URL `https://api.hubapi.com`, the sign-in fields, the hint and the first endpoints](screenshots/hubspot.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `search_records` | `POST /crm/objects/2026-09/{objectType}/search` | Searches CRM records of one type (contacts, companies, deals, tickets, notes) by text or filters. Body: {"query": "acme", "filterGroups": [{"filters": [{"propertyName": "dealstage", "operator": "EQ", "value"}]}], "properties": ["dealname", "amount"], "sorts": [{"propertyName": "hs_lastmodifieddate", "direction": "DESCENDING"}], "limit": 100, "after"}. |
| `get_contact` | `GET /crm/objects/2026-09/contacts/{contactId}` | Returns one contact; only a few default properties come back unless properties names more, e.g. firstname,lastname,email,phone,jobtitle,hubspot_owner_id. associations names types to list alongside, e.g. companies,deals. |
| `get_company` | `GET /crm/objects/2026-09/companies/{companyId}` | Returns one company; properties names the fields, e.g. name,domain,industry,numberofemployees,annualrevenue. |
| `get_deal` | `GET /crm/objects/2026-09/0-3/{dealId}` | Returns one deal; properties names the fields, e.g. dealname,amount,dealstage,pipeline,closedate,hubspot_owner_id. |
| `get_ticket` | `GET /crm/objects/2026-09/tickets/{ticketId}` | Returns one ticket; properties names the fields, e.g. subject,content,hs_pipeline_stage,hs_ticket_priority. |
| `list_records` | `GET /crm/objects/2026-09/{objectType}` | Lists the records of one type (contacts, companies, deals, tickets), a page at a time; page with the after value of the response’s paging.next. |
| `list_associations` | `GET /crm/objects/2026-09/{objectType}/{objectId}/associations/{toObjectType}` | Lists the records of another type linked to one record, e.g. a company’s contacts or a contact’s deals. |
| `list_owners` | `GET /crm/owners/2026-09` | Lists the users who can own records, with the IDs that hubspot_owner_id holds. |
| `list_pipelines` | `GET /crm/pipelines/2026-09/{objectType}` | Lists the pipelines of deals or tickets, with each stage’s ID and label: what dealstage and hs_pipeline_stage hold. |
| `list_properties` | `GET /crm/properties/2026-09/{objectType}` | Lists the properties a record type has, built-in and custom, with their internal names and options. |
| `create_contact` | `POST /crm/objects/2026-09/contacts` | Creates a contact. Body: {"properties": {"email", "firstname", "lastname", "company", "phone"}}. |
| `update_record` | `PATCH /crm/objects/2026-09/{objectType}/{objectId}` | Changes a record’s properties, e.g. a deal’s stage. Body: {"properties": {"dealstage": "closedwon"}}. |
| `create_ticket` | `POST /crm/objects/2026-09/tickets` | Creates a ticket. Body: {"properties": {"subject", "content", "hs_pipeline": "0", "hs_pipeline_stage": "1", "hs_ticket_priority"}}. |
| `create_note` | `POST /crm/objects/2026-09/notes` | Logs a note on records. Body: {"properties": {"hs_note_body", "hs_timestamp"}, "associations": [{"to": {"id"}, "types": [{"associationCategory": "HUBSPOT_DEFINED", "associationTypeId": 202}]}]} (202 is note to contact). |

In a deployment each tool's name starts with the system's, e.g. `hubspot_search_records`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `hubspot_search_records`

`POST /crm/objects/2026-09/{objectType}/search` · reads (a question sent as a POST, ticked as a read)

Searches CRM records of one type (contacts, companies, deals, tickets, notes) by text or filters. Body: {"query": "acme", "filterGroups": [{"filters": [{"propertyName": "dealstage", "operator": "EQ", "value"}]}], "properties": ["dealname", "amount"], "sorts": [{"propertyName": "hs_lastmodifieddate", "direction": "DESCENDING"}], "limit": 100, "after"}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `objectType` | path | yes | The type of CRM object to search, such as contacts, companies, or deals. |
| `body` | body | yes | The JSON body to send, as one object. |

### `hubspot_get_contact`

`GET /crm/objects/2026-09/contacts/{contactId}` · reads

Returns one contact; only a few default properties come back unless properties names more, e.g. firstname,lastname,email,phone,jobtitle,hubspot_owner_id. associations names types to list alongside, e.g. companies,deals.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `contactId` | path | yes | — |
| `properties` | query | no | A comma separated list of the properties to be returned in the response. If any of the specified properties are not present on the requested object(s), they will be ignored. |
| `associations` | query | no | A comma separated list of object types to retrieve associated IDs for. If any of the specified associations do not exist, they will be ignored. |
| `idProperty` | query | no | The name of a property whose values are unique for this object type |

### `hubspot_get_company`

`GET /crm/objects/2026-09/companies/{companyId}` · reads

Returns one company; properties names the fields, e.g. name,domain,industry,numberofemployees,annualrevenue.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `companyId` | path | yes | — |
| `properties` | query | no | A comma separated list of the properties to be returned in the response. If any of the specified properties are not present on the requested object(s), they will be ignored. |
| `associations` | query | no | A comma separated list of object types to retrieve associated IDs for. If any of the specified associations do not exist, they will be ignored. |

### `hubspot_get_deal`

`GET /crm/objects/2026-09/0-3/{dealId}` · reads

Returns one deal; properties names the fields, e.g. dealname,amount,dealstage,pipeline,closedate,hubspot_owner_id.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `dealId` | path | yes | — |
| `properties` | query | no | A comma separated list of the properties to be returned in the response. If any of the specified properties are not present on the requested object(s), they will be ignored. |
| `associations` | query | no | A comma separated list of object types to retrieve associated IDs for. If any of the specified associations do not exist, they will be ignored. |

### `hubspot_get_ticket`

`GET /crm/objects/2026-09/tickets/{ticketId}` · reads

Returns one ticket; properties names the fields, e.g. subject,content,hs_pipeline_stage,hs_ticket_priority.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `ticketId` | path | yes | — |
| `properties` | query | no | A comma separated list of the properties to be returned in the response. If any of the specified properties are not present on the requested object(s), they will be ignored. |
| `associations` | query | no | A comma separated list of object types to retrieve associated IDs for. If any of the specified associations do not exist, they will be ignored. |

### `hubspot_list_records`

`GET /crm/objects/2026-09/{objectType}` · reads

Lists the records of one type (contacts, companies, deals, tickets), a page at a time; page with the after value of the response’s paging.next.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `objectType` | path | yes | The type of CRM object to list. This parameter specifies which object type's records will be retrieved. |
| `properties` | query | no | A comma separated list of the properties to be returned in the response. If any of the specified properties are not present on the requested object(s), they will be ignored. |
| `associations` | query | no | A comma separated list of object types to retrieve associated IDs for. If any of the specified associations do not exist, they will be ignored. |
| `limit` | query | no | The maximum number of results to display per page. |
| `after` | query | no | The paging cursor token of the last successfully read resource will be returned as the `paging.next.after` JSON property of a paged response containing more results. |
| `archived` | query | no | Whether to return only results that have been archived. |

### `hubspot_list_associations`

`GET /crm/objects/2026-09/{objectType}/{objectId}/associations/{toObjectType}` · reads

Lists the records of another type linked to one record, e.g. a company’s contacts or a contact’s deals.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `objectType` | path | yes | The type of the object for which associations are being listed. |
| `objectId` | path | yes | The unique identifier of the object for which associations are being listed. |
| `toObjectType` | path | yes | The type of the associated object to retrieve. |
| `limit` | query | no | The maximum number of results to display per page. |
| `after` | query | no | The paging cursor token of the last successfully read resource will be returned as the `paging.next.after` JSON property of a paged response containing more results. |

### `hubspot_list_owners`

`GET /crm/owners/2026-09` · reads

Lists the users who can own records, with the IDs that hubspot_owner_id holds.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `email` | query | no | Filter by email address (optional) |
| `limit` | query | no | The maximum number of results to display per page. |
| `after` | query | no | The paging cursor token of the last successfully read resource will be returned as the `paging.next.after` JSON property of a paged response containing more results. |

### `hubspot_list_pipelines`

`GET /crm/pipelines/2026-09/{objectType}` · reads

Lists the pipelines of deals or tickets, with each stage’s ID and label: what dealstage and hs_pipeline_stage hold.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `objectType` | path | yes | The type of object for which pipelines are being retrieved. This is a required parameter and must be specified in the path. |

### `hubspot_list_properties`

`GET /crm/properties/2026-09/{objectType}` · reads

Lists the properties a record type has, built-in and custom, with their internal names and options.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `objectType` | path | yes | The type of CRM object for which properties are being retrieved, such as 'contacts', 'companies', etc. |
| `archived` | query | no | Whether to return only results that have been archived. |

### `hubspot_create_contact`

`POST /crm/objects/2026-09/contacts` · writes: left unticked when the tile fills the form

Creates a contact. Body: {"properties": {"email", "firstname", "lastname", "company", "phone"}}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `body` | body | yes | The JSON body to send, as one object. |

### `hubspot_update_record`

`PATCH /crm/objects/2026-09/{objectType}/{objectId}` · writes: left unticked when the tile fills the form

Changes a record’s properties, e.g. a deal’s stage. Body: {"properties": {"dealstage": "closedwon"}}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `objectType` | path | yes | The type of the object to update. |
| `objectId` | path | yes | The unique identifier of the object to update. |
| `body` | body | yes | The JSON body to send, as one object. |

### `hubspot_create_ticket`

`POST /crm/objects/2026-09/tickets` · writes: left unticked when the tile fills the form

Creates a ticket. Body: {"properties": {"subject", "content", "hs_pipeline": "0", "hs_pipeline_stage": "1", "hs_ticket_priority"}}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `body` | body | yes | The JSON body to send, as one object. |

### `hubspot_create_note`

`POST /crm/objects/2026-09/notes` · writes: left unticked when the tile fills the form

Logs a note on records. Body: {"properties": {"hs_note_body", "hs_timestamp"}, "associations": [{"to": {"id"}, "types": [{"associationCategory": "HUBSPOT_DEFINED", "associationTypeId": 202}]}]} (202 is note to contact).

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `body` | body | yes | The JSON body to send, as one object. |

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: A service key from Development, Keys, Service keys in your HubSpot account, with the CRM read scopes (and write scopes for contacts, tickets and notes) the tools need; an existing legacy private app’s token works too.

What the form asks for once the tile is picked:

- **Upstream Auth Header**, filled with `Authorization: Bearer `: add the key after it. On save the key goes to the platform's env file on the server (mode 0600) as `HUBSPOT_API_KEY`; the stored definition keeps only `Authorization: Bearer ${HUBSPOT_API_KEY}`.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `hubspot_list_owners` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/hubspot/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"hubspot_list_owners","arguments":{}}}'
```

The server makes `GET /crm/owners/2026-09` on HubSpot CRM with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<HubSpot CRM's JSON answer, as text>"
      }
    ]
  }
}
```

The text is HubSpot CRM's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

- **A service key**, HubSpot's credential for single-account integrations, made like this by a super admin or a user with Developer tools access:
  1. In the HubSpot account, go to Development, then Keys, Service keys, and click Create service key.
  2. Name it, click Add new scope, and tick the scopes the tools need, then Update:
     - reading: `crm.objects.contacts.read`, `crm.objects.companies.read`, `crm.objects.deals.read`, `tickets`, `crm.objects.owners.read`, `crm.schemas.*.read` as offered for properties and pipelines;
     - writing: `crm.objects.contacts.write`, `crm.objects.deals.write` (for `update_record` on deals), `tickets`, and the notes write scope.
  3. Review, click Create and confirm. On the key's page click Show, then Copy.
  - A key can only hold scopes its creator has. Source: https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/account-service-keys
- **Legacy private apps** can no longer be created as of 2026-10-26; an existing one's access token (Development, Legacy apps, the app, Auth, Show token) works the same way. Source: https://developers.hubspot.com/docs/apps/legacy-apps/private-apps/overview
- The scope names above are HubSpot's usual CRM scope names; pick them by name in the scope picker, which searches them.

## How sign-in works

- **A fixed header:** `Authorization: Bearer <service key>`, base URL `https://api.hubapi.com` (same service-key page).
- **No refresh.** Keys last until rotated. Manual rotation can expire the old key now or in 7 days; automatic rotation (3, 6 or 12 months) can be turned on and would break a stored key without notice to the host, so leave it off or plan to re-enter the key. HubSpot recommends rotating every six months.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **HubSpot CRM** tile.
2. Enter the address (`https://api.hubapi.com` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "hubspot",
    "key": "${HUBSPOT_KEY}"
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

Once HubSpot CRM's tools are in a deployed server (here named `hubspot`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/hubspot/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `hubspot_search_records` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http hubspot https://ontology.school.edu/<platform>/hubspot/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"hubspot": {"type": "http", "url": "https://ontology.school.edu/<platform>/hubspot/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `HubSpot CRM` and the URL `https://ontology.school.edu/<platform>/hubspot/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "hubspot": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/hubspot/mcp",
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
  "input": "Which tools do you have from HubSpot CRM?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "hubspot",
      "server_url": "https://ontology.school.edu/<platform>/hubspot/mcp",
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
    "hubspot": {
      "httpUrl": "https://ontology.school.edu/<platform>/hubspot/mcp",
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
      "hubspot": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/hubspot/mcp",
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
    "hubspot": {
      "url": "https://ontology.school.edu/<platform>/hubspot/mcp",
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
    "hubspot": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/hubspot/mcp",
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

- **Date-based versions.** HubSpot now versions the CRM API by date in the path (`/crm/objects/2026-09/...`). The pick file uses `2026-09`, the version HubSpot's spec catalog marks LATEST and the one the service-key page's example calls. The older `/crm/v3/...` paths still answer (a live call gave an authentication error, not 404) but are not what these tools call.
- **Deals by type ID.** The deals document writes its paths with the object type ID `0-3` instead of `deals`; the generic tools take either the name (`deals`) or the ID.
- **Properties must be named.** Reads return a few default properties unless `properties` lists more; `list_properties` gives the internal names.
- **Search is a POST that only asks**, marked in `ask`. It returns at most 200 per page; page with `after`.
- **Notes need an association type ID.** 202 is note-to-contact, as HubSpot's 2026-03 notes guide uses: https://developers.hubspot.com/docs/api-reference/2026-03/crm/activities/notes/guide.md. Other pairs (note to company, deal, ticket) have their own IDs, readable from the associations labels endpoint.
- **Rate limits** for privately distributed apps: 100 requests per 10 seconds on Free and Starter, 190 on Professional and Enterprise; 250,000 to 1,000,000 a day per account. Service keys are subject to "the same limits" as privately distributed apps. Sources: https://developers.hubspot.com/docs/developer-tooling/platform/usage-guidelines and the service-key page. The CRM Search API has separate, stricter limits and sends no rate-limit headers.

## What was verified and how

- **Every path and query parameter** comes from HubSpot's own OpenAPI documents, listed by HubSpot's spec catalog https://api.hubspot.com/public/api/spec/v1/specs: Associations (also holding the generic objects paths), Contacts, Companies, Deals, Tickets, Notes, Owners, Pipelines and Properties, each at version 2026-09. `node scripts/library.mjs hubspot --check` passes.
- **Live, unauthenticated calls on 2026-12-26:** `GET /crm/objects/2026-09/contacts` answered 401 "Authentication credentials not found", while `/crm/objects/2026-99/contacts` answered 404: the 2026-09 path is live. No data was read.
- **Service keys, legacy private app sunset and rate limits:** the HubSpot pages above, read on 2026-12-26.

## Not verified

- **No authenticated call**, so no response shape and none of the three writes (`create_contact`, `create_ticket`, `create_note`) or `update_record` were exercised.
- **Exact scope names** for notes, pipelines and properties were not confirmed against the scope picker.
- **Search API numbers** (requests per second, the 10,000-result ceiling commonly cited) were not read from a HubSpot page.
- **Ticket pipeline defaults** (`hs_pipeline` "0", stage "1") are the usual defaults of a new account, not checked; `list_pipelines` gives the real IDs.

## Free test access

- **HubSpot's free CRM**: https://app.hubspot.com/signup-hubspot/crm. Whether a free account shows Development, Keys, Service keys was not checked.
- **A developer account** with test accounts: https://app.hubspot.com/signup-hubspot/developers (redirects to the CRM sign-up with `intent=developer`).

## Vendor documents the tools were cut from

- https://api.hubspot.com/public/api/spec/v2/specs/release/165139/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/165147/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/165146/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/165150/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/165172/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/165161/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/211252/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/165192/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/211231/version/2026-09 (version 2026-09)
