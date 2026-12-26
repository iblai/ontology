# How to connect ibl.ai to Anthology Reach

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Anthology Reach as 13 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Anthology Reach with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The Anthology Reach tile picked under Systems, beside the HTTP API form it fills: name `anthology-reach`, a base URL of the shape `https://school.crm.dynamics.com/api/data/v9.2`, the sign-in fields, the hint and the first endpoints](screenshots/anthology-reach.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `who_am_i` | `GET /WhoAmI` | Returns the signed-in application user's ID, business unit and organization; a check that the sign-in works. |
| `list_tables` | `GET /EntityDefinitions` | Lists the environment's table definitions, including Reach's own tables; EntitySetName is the name list_rows takes. |
| `list_rows` | `GET /{entity_set}` | Lists rows of any table by its entity set name, such as a Reach table that list_tables shows. |
| `list_contacts` | `GET /contacts` | Lists contacts: prospects, applicants, students and other people the institution tracks. |
| `list_leads` | `GET /leads` | Lists leads: inquiries not yet qualified to contacts. |
| `list_accounts` | `GET /accounts` | Lists accounts: organizations such as high schools, employers and partner institutions. |
| `list_activities` | `GET /activitypointers` | Lists activities of every type (emails, calls, tasks, appointments); filter on _regardingobjectid_value for one record's history. |
| `list_emails` | `GET /emails` | Lists email activities with their subject, sender, recipients and status. |
| `list_phone_calls` | `GET /phonecalls` | Lists phone call activities with their subject, direction and outcome. |
| `list_tasks` | `GET /tasks` | Lists task activities with their subject, due date and status. |
| `list_appointments` | `GET /appointments` | Lists appointment activities with their subject, start and end. |
| `list_notes` | `GET /annotations` | Lists notes; filter on _objectid_value for the notes on one record. |
| `list_users` | `GET /systemusers` | Lists the environment's users, such as admissions counselors and advisors. |

In a deployment each tool's name starts with the system's, e.g. `anthology_reach_who_am_i`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `anthology_reach_who_am_i`

`GET /WhoAmI` · reads

Returns the signed-in application user's ID, business unit and organization; a check that the sign-in works.

It takes no parameters.

### `anthology_reach_list_tables`

`GET /EntityDefinitions` · reads

Lists the environment's table definitions, including Reach's own tables; EntitySetName is the name list_rows takes.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$select` | query | no | The definition properties to return, e.g. LogicalName,EntitySetName,DisplayName; leave out and the answer is very large. |
| `$filter` | query | no | An OData filter on definition properties, e.g. IsCustomEntity eq true. |

### `anthology_reach_list_rows`

`GET /{entity_set}` · reads

Lists rows of any table by its entity set name, such as a Reach table that list_tables shows.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `entity_set` | path | yes | The table's EntitySetName, as list_tables returns it, e.g. contacts or a Reach table's plural name. |
| `$select` | query | no | The columns to return, by logical name, separated by commas, e.g. fullname,emailaddress1; leave out for all. |
| `$filter` | query | no | An OData filter on logical names, e.g. lastname eq 'Rivera' or createdon ge 2027-01-01. |
| `$orderby` | query | no | The columns to sort by, e.g. createdon desc. |
| `$top` | query | no | How many rows to return; without it Dataverse returns up to 5,000. |
| `$expand` | query | no | Related rows to include through a navigation property, e.g. parentcustomerid_account($select=name). |
| `$count` | query | no | true to include the number of matching rows in @odata.count. |

### `anthology_reach_list_contacts`

`GET /contacts` · reads

Lists contacts: prospects, applicants, students and other people the institution tracks.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$select` | query | no | The columns to return, by logical name, separated by commas, e.g. fullname,emailaddress1; leave out for all. |
| `$filter` | query | no | An OData filter on logical names, e.g. lastname eq 'Rivera' or createdon ge 2027-01-01. |
| `$orderby` | query | no | The columns to sort by, e.g. createdon desc. |
| `$top` | query | no | How many rows to return; without it Dataverse returns up to 5,000. |
| `$expand` | query | no | Related rows to include through a navigation property, e.g. parentcustomerid_account($select=name). |
| `$count` | query | no | true to include the number of matching rows in @odata.count. |

### `anthology_reach_list_leads`

`GET /leads` · reads

Lists leads: inquiries not yet qualified to contacts.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$select` | query | no | The columns to return, by logical name, separated by commas, e.g. fullname,emailaddress1; leave out for all. |
| `$filter` | query | no | An OData filter on logical names, e.g. lastname eq 'Rivera' or createdon ge 2027-01-01. |
| `$orderby` | query | no | The columns to sort by, e.g. createdon desc. |
| `$top` | query | no | How many rows to return; without it Dataverse returns up to 5,000. |
| `$expand` | query | no | Related rows to include through a navigation property, e.g. parentcustomerid_account($select=name). |
| `$count` | query | no | true to include the number of matching rows in @odata.count. |

### `anthology_reach_list_accounts`

`GET /accounts` · reads

Lists accounts: organizations such as high schools, employers and partner institutions.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$select` | query | no | The columns to return, by logical name, separated by commas, e.g. fullname,emailaddress1; leave out for all. |
| `$filter` | query | no | An OData filter on logical names, e.g. lastname eq 'Rivera' or createdon ge 2027-01-01. |
| `$orderby` | query | no | The columns to sort by, e.g. createdon desc. |
| `$top` | query | no | How many rows to return; without it Dataverse returns up to 5,000. |
| `$expand` | query | no | Related rows to include through a navigation property, e.g. parentcustomerid_account($select=name). |
| `$count` | query | no | true to include the number of matching rows in @odata.count. |

### `anthology_reach_list_activities`

`GET /activitypointers` · reads

Lists activities of every type (emails, calls, tasks, appointments); filter on _regardingobjectid_value for one record's history.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$select` | query | no | The columns to return, by logical name, separated by commas, e.g. fullname,emailaddress1; leave out for all. |
| `$filter` | query | no | An OData filter on logical names, e.g. lastname eq 'Rivera' or createdon ge 2027-01-01. |
| `$orderby` | query | no | The columns to sort by, e.g. createdon desc. |
| `$top` | query | no | How many rows to return; without it Dataverse returns up to 5,000. |
| `$expand` | query | no | Related rows to include through a navigation property, e.g. parentcustomerid_account($select=name). |
| `$count` | query | no | true to include the number of matching rows in @odata.count. |

### `anthology_reach_list_emails`

`GET /emails` · reads

Lists email activities with their subject, sender, recipients and status.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$select` | query | no | The columns to return, by logical name, separated by commas, e.g. fullname,emailaddress1; leave out for all. |
| `$filter` | query | no | An OData filter on logical names, e.g. lastname eq 'Rivera' or createdon ge 2027-01-01. |
| `$orderby` | query | no | The columns to sort by, e.g. createdon desc. |
| `$top` | query | no | How many rows to return; without it Dataverse returns up to 5,000. |
| `$expand` | query | no | Related rows to include through a navigation property, e.g. parentcustomerid_account($select=name). |
| `$count` | query | no | true to include the number of matching rows in @odata.count. |

### `anthology_reach_list_phone_calls`

`GET /phonecalls` · reads

Lists phone call activities with their subject, direction and outcome.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$select` | query | no | The columns to return, by logical name, separated by commas, e.g. fullname,emailaddress1; leave out for all. |
| `$filter` | query | no | An OData filter on logical names, e.g. lastname eq 'Rivera' or createdon ge 2027-01-01. |
| `$orderby` | query | no | The columns to sort by, e.g. createdon desc. |
| `$top` | query | no | How many rows to return; without it Dataverse returns up to 5,000. |
| `$expand` | query | no | Related rows to include through a navigation property, e.g. parentcustomerid_account($select=name). |
| `$count` | query | no | true to include the number of matching rows in @odata.count. |

### `anthology_reach_list_tasks`

`GET /tasks` · reads

Lists task activities with their subject, due date and status.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$select` | query | no | The columns to return, by logical name, separated by commas, e.g. fullname,emailaddress1; leave out for all. |
| `$filter` | query | no | An OData filter on logical names, e.g. lastname eq 'Rivera' or createdon ge 2027-01-01. |
| `$orderby` | query | no | The columns to sort by, e.g. createdon desc. |
| `$top` | query | no | How many rows to return; without it Dataverse returns up to 5,000. |
| `$expand` | query | no | Related rows to include through a navigation property, e.g. parentcustomerid_account($select=name). |
| `$count` | query | no | true to include the number of matching rows in @odata.count. |

### `anthology_reach_list_appointments`

`GET /appointments` · reads

Lists appointment activities with their subject, start and end.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$select` | query | no | The columns to return, by logical name, separated by commas, e.g. fullname,emailaddress1; leave out for all. |
| `$filter` | query | no | An OData filter on logical names, e.g. lastname eq 'Rivera' or createdon ge 2027-01-01. |
| `$orderby` | query | no | The columns to sort by, e.g. createdon desc. |
| `$top` | query | no | How many rows to return; without it Dataverse returns up to 5,000. |
| `$expand` | query | no | Related rows to include through a navigation property, e.g. parentcustomerid_account($select=name). |
| `$count` | query | no | true to include the number of matching rows in @odata.count. |

### `anthology_reach_list_notes`

`GET /annotations` · reads

Lists notes; filter on _objectid_value for the notes on one record.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$select` | query | no | The columns to return, by logical name, separated by commas, e.g. fullname,emailaddress1; leave out for all. |
| `$filter` | query | no | An OData filter on logical names, e.g. lastname eq 'Rivera' or createdon ge 2027-01-01. |
| `$orderby` | query | no | The columns to sort by, e.g. createdon desc. |
| `$top` | query | no | How many rows to return; without it Dataverse returns up to 5,000. |
| `$expand` | query | no | Related rows to include through a navigation property, e.g. parentcustomerid_account($select=name). |
| `$count` | query | no | true to include the number of matching rows in @odata.count. |

### `anthology_reach_list_users`

`GET /systemusers` · reads

Lists the environment's users, such as admissions counselors and advisors.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `$select` | query | no | The columns to return, by logical name, separated by commas, e.g. fullname,emailaddress1; leave out for all. |
| `$filter` | query | no | An OData filter on logical names, e.g. lastname eq 'Rivera' or createdon ge 2027-01-01. |
| `$orderby` | query | no | The columns to sort by, e.g. createdon desc. |
| `$top` | query | no | How many rows to return; without it Dataverse returns up to 5,000. |
| `$expand` | query | no | Related rows to include through a navigation property, e.g. parentcustomerid_account($select=name). |
| `$count` | query | no | true to include the number of matching rows in @odata.count. |

## How does the server sign in?

OAuth 2.0 client credentials; token address `the customer's own`; client details in the form body. The server signs in itself and renews the token; an agent never sees it.

What to have ready: An app registration in your Microsoft Entra tenant bound to a Dataverse application user with a read-only security role in the Reach environment; the scope is the environment URL followed by /.default.

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Client credentials**.
- **Token URL**: the customer's own, of the shape `https://login.microsoftonline.com/your-directory-id/oauth2/v2.0/token`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `ANTHOLOGY_REACH_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**.
- **Refresh Token (optional)**: left empty for this sign-in.
- **Credentials in the body** ticked: the client ID and secret go in the form body.
- **Second Key Header (optional)**: left empty.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `anthology_reach_who_am_i` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/anthology-reach/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"anthology_reach_who_am_i","arguments":{}}}'
```

The server makes `GET /WhoAmI` on Anthology Reach with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<Anthology Reach's JSON answer, as text>"
      }
    ]
  }
}
```

The text is Anthology Reach's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

Anthology Reach runs inside the institution's own Microsoft Dynamics 365 / Dataverse environment, so the credentials are Microsoft's, issued by the institution's Microsoft administrators, not by Anthology.

1. The environment URL, e.g. `https://school.crm.dynamics.com` (Power Platform admin center, Environments, the Reach environment's details). The base address is that URL plus `/api/data/v9.2`.
2. An app registration in the institution's Microsoft Entra tenant with a client secret: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/walkthrough-register-app-azure-active-directory. For server-to-server use no delegated "Access Dynamics 365 as organization users" permission is needed (https://learn.microsoft.com/en-us/power-apps/developer/data-platform/authenticate-oauth, "Connect as an app").
3. A custom security role that may only read the tables the agent needs, then an application user in the Reach environment bound to that app registration and given that role: https://learn.microsoft.com/en-us/power-platform/admin/manage-application-users#create-an-application-user. The role is what keeps the agent read-only and away from tables it should not see.
4. The directory (tenant) ID, which goes in the token address, and the app's client ID and secret.

## How sign-in works

```
POST https://login.microsoftonline.com/<directory-id>/oauth2/v2.0/token
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&client_id=<client id>&client_secret=<secret>&scope=https://school.crm.dynamics.com/.default
```

Microsoft's Dataverse page says a confidential client uses the scope `<environment-url>/.default`. The scope differs per customer, so the pick file leaves `scope` empty and the hint says what to enter. Calls then carry `Authorization: Bearer <token>`:

```
GET https://school.crm.dynamics.com/api/data/v9.2/contacts?$select=fullname,emailaddress1&$top=10
```

This fits the host's `client_credentials` grant with `clientAuth: body`.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Anthology Reach** tile.
2. Enter the address, of the shape `https://school.crm.dynamics.com/api/data/v9.2` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "anthology-reach",
    "baseUrl": "https://school.crm.dynamics.com/api/data/v9.2",
    "tokenUrl": "https://login.microsoftonline.com/your-directory-id/oauth2/v2.0/token",
    "clientId": "…",
    "clientSecret": "${ANTHOLOGY_REACH_SECRET}"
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

Once Anthology Reach's tools are in a deployed server (here named `anthology-reach`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/anthology-reach/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `anthology_reach_who_am_i` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http anthology-reach https://ontology.school.edu/<platform>/anthology-reach/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"anthology-reach": {"type": "http", "url": "https://ontology.school.edu/<platform>/anthology-reach/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `Anthology Reach` and the URL `https://ontology.school.edu/<platform>/anthology-reach/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "anthology-reach": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/anthology-reach/mcp",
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
  "input": "Which tools do you have from Anthology Reach?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "anthology_reach",
      "server_url": "https://ontology.school.edu/<platform>/anthology-reach/mcp",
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
    "anthology-reach": {
      "httpUrl": "https://ontology.school.edu/<platform>/anthology-reach/mcp",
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
      "anthology-reach": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/anthology-reach/mcp",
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
    "anthology-reach": {
      "url": "https://ontology.school.edu/<platform>/anthology-reach/mcp",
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
    "anthology-reach": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/anthology-reach/mcp",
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

- Anthology's own tables are not publicly documented. `list_tables` (`GET /EntityDefinitions?$select=LogicalName,EntitySetName,DisplayName&$filter=IsCustomEntity eq true`) shows them in the customer's environment, and `list_rows` reads any of them by its EntitySetName. The other tools read Dataverse's standard tables (contact, lead, account, the activity tables, annotation, systemuser), which Microsoft documents.
- A single row cannot be fetched by key: Dataverse writes it as `/contacts(<guid>)`, and the host's paths take no parentheses. Use `$filter=contactid eq <guid>` on the list tool instead.
- Paging: without a limit Dataverse returns up to 5,000 rows, and an `@odata.nextLink` with a `$skiptoken` when there are more. Microsoft says not to change that link; the tools cannot follow it, so narrow with `$filter` and `$top`. `$skip` is not supported. `Prefer: odata.maxpagesize` cannot be sent by these tools.
- Option names are case-sensitive (`$select`, not `$Select`); column names are logical names, lower case. Lookup columns read as `_<name>_value`, e.g. `_regardingobjectid_value` on activities and `_objectid_value` on notes.
- Service protection limits per user per web server: 6,000 requests and 20 minutes of execution time in a 5-minute sliding window, and 52 concurrent requests; over them, 429 with a `Retry-After` header in seconds.
- Version: the pick file's example uses v9.2, the version in Microsoft's current examples.

## What was verified and how

- That Reach data sits in Dataverse and is read through the Dataverse Web API with an Azure (Entra) application: Anthology's own Reach deployment page (https://help.anthology.com/INT/Content/Integrations/Reach/Overview/Deployment.htm) lists configuring Azure applications to authenticate Dataverse API calls; this was seen only in a search engine's extract, because the page itself (now redirecting to anthology-help.ellucian.com) refused automated fetches with a 403.
- Query options, the 5,000-row default, unsupported `$skip`: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query/overview
- Paging and `@odata.nextLink`: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query/page-results
- Application user, client secret, `<environment-url>/.default` scope: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/authenticate-oauth
- `EntityDefinitions` with `$select`/`$filter`, `EntitySetName`, no paging on metadata: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query-metadata-web-api
- `WhoAmI` as a function returning the user's ID: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/reference/whoami and the `GetAsync("WhoAmI")` sample on the OAuth page.
- Entity set paths and lookup columns: the Web API entity reference, e.g. https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/reference/annotation and .../reference/activitypointer (same pattern for contact, lead, account, email, phonecall, task, appointment, systemuser).
- Limits: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/api-limits
- No live read was made.

## Not verified

- Anthology Reach's own table names, columns and relationships: Anthology publishes them only behind its customer login, so no tool names a Reach-specific table.
- That a given Reach environment keeps prospects in `contacts` and inquiries in `leads`; the descriptions say what Dataverse's standard tables hold, and a Reach configuration may use its own tables instead.
- Whether a Reach customer's Microsoft tenant restricts app registrations or application users.

## Free test access

Microsoft offers a free Power Apps Developer Plan with a Dataverse developer environment: https://learn.microsoft.com/en-us/power-platform/developer/plan. It has the standard tables, not Anthology Reach; Anthology does not publish a free Reach sandbox. Nothing was signed up for here.
