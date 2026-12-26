# How to connect ibl.ai to ClassLink Roster Server

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves ClassLink Roster Server as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read ClassLink Roster Server with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The ClassLink Roster Server tile picked under Systems, beside the HTTP API form it fills: name `classlink`, a base URL of the shape `https://oneroster-proxy.classlink.io/YOUR_APP_ID/ims/oneroster/v1p1`, the sign-in fields, the hint and the first endpoints](screenshots/classlink.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_schools` | `GET /schools` | Lists the district's schools. |
| `get_school` | `GET /schools/{id}` | Returns one school. |
| `list_school_classes` | `GET /schools/{id}/classes` | Lists the classes taught at a school. |
| `list_users` | `GET /users` | Lists users of every role; filter narrows them, e.g. role='teacher' or email='a@school.org'. |
| `get_user` | `GET /users/{id}` | Returns one user: name, role, email, identifiers and the orgs they belong to. |
| `list_user_classes` | `GET /users/{id}/classes` | Lists the classes a user attends or teaches. |
| `list_students` | `GET /students` | Lists students. |
| `list_student_classes` | `GET /students/{id}/classes` | Lists the classes a student is taking. |
| `list_classes` | `GET /classes` | Lists classes (sections). |
| `get_class` | `GET /classes/{id}` | Returns one class: title, course, school, terms and periods. |
| `list_class_students` | `GET /classes/{id}/students` | Lists the students in a class. |
| `list_class_teachers` | `GET /classes/{id}/teachers` | Lists the teachers of a class. |
| `list_enrollments` | `GET /enrollments` | Lists enrollments: who is in which class, in which role; filter narrows them, e.g. role='student'. |
| `list_academic_sessions` | `GET /academicSessions` | Lists terms, semesters, grading periods and school years with their dates. |
| `list_courses` | `GET /courses` | Lists courses. |

In a deployment each tool's name starts with the system's, e.g. `classlink_list_schools`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `classlink_list_schools`

`GET /schools` · reads

Lists the district's schools.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | How many records to return; the OneRoster default is 100. |
| `offset` | query | no | The index of the first record to return, from 0; with limit, pages through the list. |
| `filter` | query | no | A OneRoster filter, e.g. familyName='Rivera' or role='student'; join two with AND or OR. |
| `sort` | query | no | A field to sort on, e.g. familyName. |
| `orderBy` | query | no | asc or desc, with sort. |
| `fields` | query | no | A comma-separated list of the fields to return, e.g. givenName,familyName. |

### `classlink_get_school`

`GET /schools/{id}` · reads

Returns one school.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The school's sourcedId. |

### `classlink_list_school_classes`

`GET /schools/{id}/classes` · reads

Lists the classes taught at a school.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The school's sourcedId. |
| `limit` | query | no | How many records to return; the OneRoster default is 100. |
| `offset` | query | no | The index of the first record to return, from 0; with limit, pages through the list. |
| `filter` | query | no | A OneRoster filter, e.g. familyName='Rivera' or role='student'; join two with AND or OR. |
| `sort` | query | no | A field to sort on, e.g. familyName. |
| `orderBy` | query | no | asc or desc, with sort. |
| `fields` | query | no | A comma-separated list of the fields to return, e.g. givenName,familyName. |

### `classlink_list_users`

`GET /users` · reads

Lists users of every role; filter narrows them, e.g. role='teacher' or email='a@school.org'.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | How many records to return; the OneRoster default is 100. |
| `offset` | query | no | The index of the first record to return, from 0; with limit, pages through the list. |
| `filter` | query | no | A OneRoster filter, e.g. familyName='Rivera' or role='student'; join two with AND or OR. |
| `sort` | query | no | A field to sort on, e.g. familyName. |
| `orderBy` | query | no | asc or desc, with sort. |
| `fields` | query | no | A comma-separated list of the fields to return, e.g. givenName,familyName. |

### `classlink_get_user`

`GET /users/{id}` · reads

Returns one user: name, role, email, identifiers and the orgs they belong to.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The user's sourcedId. |

### `classlink_list_user_classes`

`GET /users/{id}/classes` · reads

Lists the classes a user attends or teaches.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The user's sourcedId. |
| `limit` | query | no | How many records to return; the OneRoster default is 100. |
| `offset` | query | no | The index of the first record to return, from 0; with limit, pages through the list. |
| `filter` | query | no | A OneRoster filter, e.g. familyName='Rivera' or role='student'; join two with AND or OR. |
| `sort` | query | no | A field to sort on, e.g. familyName. |
| `orderBy` | query | no | asc or desc, with sort. |
| `fields` | query | no | A comma-separated list of the fields to return, e.g. givenName,familyName. |

### `classlink_list_students`

`GET /students` · reads

Lists students.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | How many records to return; the OneRoster default is 100. |
| `offset` | query | no | The index of the first record to return, from 0; with limit, pages through the list. |
| `filter` | query | no | A OneRoster filter, e.g. familyName='Rivera' or role='student'; join two with AND or OR. |
| `sort` | query | no | A field to sort on, e.g. familyName. |
| `orderBy` | query | no | asc or desc, with sort. |
| `fields` | query | no | A comma-separated list of the fields to return, e.g. givenName,familyName. |

### `classlink_list_student_classes`

`GET /students/{id}/classes` · reads

Lists the classes a student is taking.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The student's sourcedId. |
| `limit` | query | no | How many records to return; the OneRoster default is 100. |
| `offset` | query | no | The index of the first record to return, from 0; with limit, pages through the list. |
| `filter` | query | no | A OneRoster filter, e.g. familyName='Rivera' or role='student'; join two with AND or OR. |
| `sort` | query | no | A field to sort on, e.g. familyName. |
| `orderBy` | query | no | asc or desc, with sort. |
| `fields` | query | no | A comma-separated list of the fields to return, e.g. givenName,familyName. |

### `classlink_list_classes`

`GET /classes` · reads

Lists classes (sections).

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | How many records to return; the OneRoster default is 100. |
| `offset` | query | no | The index of the first record to return, from 0; with limit, pages through the list. |
| `filter` | query | no | A OneRoster filter, e.g. familyName='Rivera' or role='student'; join two with AND or OR. |
| `sort` | query | no | A field to sort on, e.g. familyName. |
| `orderBy` | query | no | asc or desc, with sort. |
| `fields` | query | no | A comma-separated list of the fields to return, e.g. givenName,familyName. |

### `classlink_get_class`

`GET /classes/{id}` · reads

Returns one class: title, course, school, terms and periods.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The class's sourcedId. |

### `classlink_list_class_students`

`GET /classes/{id}/students` · reads

Lists the students in a class.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The class's sourcedId. |
| `limit` | query | no | How many records to return; the OneRoster default is 100. |
| `offset` | query | no | The index of the first record to return, from 0; with limit, pages through the list. |
| `filter` | query | no | A OneRoster filter, e.g. familyName='Rivera' or role='student'; join two with AND or OR. |
| `sort` | query | no | A field to sort on, e.g. familyName. |
| `orderBy` | query | no | asc or desc, with sort. |
| `fields` | query | no | A comma-separated list of the fields to return, e.g. givenName,familyName. |

### `classlink_list_class_teachers`

`GET /classes/{id}/teachers` · reads

Lists the teachers of a class.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The class's sourcedId. |
| `limit` | query | no | How many records to return; the OneRoster default is 100. |
| `offset` | query | no | The index of the first record to return, from 0; with limit, pages through the list. |
| `filter` | query | no | A OneRoster filter, e.g. familyName='Rivera' or role='student'; join two with AND or OR. |
| `sort` | query | no | A field to sort on, e.g. familyName. |
| `orderBy` | query | no | asc or desc, with sort. |
| `fields` | query | no | A comma-separated list of the fields to return, e.g. givenName,familyName. |

### `classlink_list_enrollments`

`GET /enrollments` · reads

Lists enrollments: who is in which class, in which role; filter narrows them, e.g. role='student'.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | How many records to return; the OneRoster default is 100. |
| `offset` | query | no | The index of the first record to return, from 0; with limit, pages through the list. |
| `filter` | query | no | A OneRoster filter, e.g. familyName='Rivera' or role='student'; join two with AND or OR. |
| `sort` | query | no | A field to sort on, e.g. familyName. |
| `orderBy` | query | no | asc or desc, with sort. |
| `fields` | query | no | A comma-separated list of the fields to return, e.g. givenName,familyName. |

### `classlink_list_academic_sessions`

`GET /academicSessions` · reads

Lists terms, semesters, grading periods and school years with their dates.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | How many records to return; the OneRoster default is 100. |
| `offset` | query | no | The index of the first record to return, from 0; with limit, pages through the list. |
| `filter` | query | no | A OneRoster filter, e.g. familyName='Rivera' or role='student'; join two with AND or OR. |
| `sort` | query | no | A field to sort on, e.g. familyName. |
| `orderBy` | query | no | asc or desc, with sort. |
| `fields` | query | no | A comma-separated list of the fields to return, e.g. givenName,familyName. |

### `classlink_list_courses`

`GET /courses` · reads

Lists courses.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | How many records to return; the OneRoster default is 100. |
| `offset` | query | no | The index of the first record to return, from 0; with limit, pages through the list. |
| `filter` | query | no | A OneRoster filter, e.g. familyName='Rivera' or role='student'; join two with AND or OR. |
| `sort` | query | no | A field to sort on, e.g. familyName. |
| `orderBy` | query | no | asc or desc, with sort. |
| `fields` | query | no | A comma-separated list of the fields to return, e.g. givenName,familyName. |

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: The access token and application ID from the OneRoster module of the ClassLink Developer Console, once the district has granted your application access to its Roster Server.

What the form asks for once the tile is picked:

- **Upstream Auth Header**, filled with `Authorization: Bearer `: add the key after it. On save the key goes to the platform's env file on the server (mode 0600) as `CLASSLINK_API_KEY`; the stored definition keeps only `Authorization: Bearer ${CLASSLINK_API_KEY}`.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `classlink_list_schools` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/classlink/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"classlink_list_schools","arguments":{}}}'
```

The server makes `GET /schools` on ClassLink Roster Server with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<ClassLink Roster Server's JSON answer, as text>"
      }
    ]
  }
}
```

The text is ClassLink Roster Server's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

The definition reads a district's OneRoster 1.1 data through the ClassLink OneRoster proxy, which takes a plain bearer token. Two things are needed, both from the ClassLink Developer Console:

1. A OneRoster application. ClassLink's guide: "Create the application from Manage Applications in the developer console." The district then provisions access to that application in its Roster Server and chooses the REST API (not CSV) as the delivery method.
2. In the console's OneRoster module, the application ID and the access token. ClassLink: "You can get your application id from the developer console under OneRoster. This has an access token which is used in the API request as a bearer token." The token does not expire; it can be refreshed from the console.

The base URL is `https://oneroster-proxy.classlink.io/<application id>/ims/oneroster/v1p1`. `GET https://oneroster-proxy.classlink.io/applications`, with the same bearer token, lists the districts that have provisioned the application and their `oneroster_application_id`.

Sources: ClassLink's former developer reference, "Accessing Data" and "Obtaining a List of Applications" and "Getting Started with OneRoster", as archived on 2023-12-11: https://web.archive.org/web/20231211002448/https://developer.classlink.com/reference/accessing-data, https://web.archive.org/web/20231211002448/https://developer.classlink.com/reference/obtaining-list-of-districts-and-servers, https://web.archive.org/web/20231211002448/https://developer.classlink.com/reference/getting-started-with-oneroster-1. The live addresses now redirect to ClassLink's partner help site (https://help.classlink.com/s/classlink-partners-home), which renders only with JavaScript and could not be read.

## How sign-in works

A fixed header on every request; no token exchange:

```
GET https://oneroster-proxy.classlink.io/<application id>/ims/oneroster/v1p1/classes?limit=100&offset=0
Authorization: Bearer <access token from the console>
```

The proxy routes the call to the district's own Roster Server and signs it there with OAuth 1. The alternative, calling the district's Roster Server directly, uses the server URL, client ID and secret shown under the key icon in the console and needs an OAuth 1.0a signature on every request; the host cannot make those (see Quirks), which is why the proxy was chosen.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **ClassLink Roster Server** tile.
2. Enter the address, of the shape `https://oneroster-proxy.classlink.io/YOUR_APP_ID/ims/oneroster/v1p1` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "classlink",
    "baseUrl": "https://oneroster-proxy.classlink.io/YOUR_APP_ID/ims/oneroster/v1p1",
    "key": "${CLASSLINK_KEY}"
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

Once ClassLink Roster Server's tools are in a deployed server (here named `classlink`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/classlink/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `classlink_list_schools` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http classlink https://ontology.school.edu/<platform>/classlink/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"classlink": {"type": "http", "url": "https://ontology.school.edu/<platform>/classlink/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `ClassLink Roster Server` and the URL `https://ontology.school.edu/<platform>/classlink/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "classlink": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/classlink/mcp",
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
  "input": "Which tools do you have from ClassLink Roster Server?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "classlink",
      "server_url": "https://ontology.school.edu/<platform>/classlink/mcp",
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
    "classlink": {
      "httpUrl": "https://ontology.school.edu/<platform>/classlink/mcp",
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
      "classlink": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/classlink/mcp",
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
    "classlink": {
      "url": "https://ontology.school.edu/<platform>/classlink/mcp",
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
    "classlink": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/classlink/mcp",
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

- Paging is OneRoster 1.1's: `limit` (default 100) and `offset` (default 0); servers should return the total in `X-Total-Count` and next/prev links in the `Link` header.
- `filter` takes `field<predicate>'value'`, joined by `AND` or `OR`, e.g. `role='student' AND status='active'`; `sort` and `orderBy=asc|desc`; `fields` picks the fields returned.
- Rate limits: ClassLink says Roster Servers limit requests and answer 429 when exceeded, and asks for exponential backoff with jitter on 429 and 5xx (https://web.archive.org/web/20231211002448/https://developer.classlink.com/reference/oneroster-api-request-limits).
- Only OneRoster 1.1 (`v1p1`) is routed by the proxy; `v1p2` answers "No Endpoint registered".
- The proxy does not route the gradebook: `lineItems`, `results` and class line items and results all answered "No Endpoint registered", so no grades tool is included. Grades would need the direct OAuth 1 route, if the district's server serves them.
- An unknown or deprovisioned application ID answers 400 "Tenant Inactive".

## What was verified and how

- Proxy base URL, bearer token from the console, token never expires: ClassLink "Accessing Data" (archived link above).
- `/applications` listing and its response shape: ClassLink "Obtaining a List of Applications" (archived link above).
- 429 behaviour: ClassLink "OneRoster API Request Limits" (archived link above).
- Paths, `limit`/`offset` defaults, `filter`, `sort`, `orderBy`, `fields`: the 1EdTech OneRoster 1.1 specification, https://www.imsglobal.org/oneroster-v11-final-specification (endpoint tables 3.1a and 3.1b; paging, sorting and filtering sections).
- Which paths the proxy routes: on 2026-12-26, unauthenticated GETs to `https://oneroster-proxy.classlink.io/test/ims/oneroster/v1p1/<path>` for every path in the pick file answered 422 with `routeSignature` `GET /:appId/ims/oneroster/v1p1/<path>` (the route exists, the header is missing), while the gradebook paths and `v1p2` answered 404 "No Endpoint registered". One request with a dummy bearer token answered 400 "Tenant Inactive". No authenticated read was made.

## Not verified

- No read with a real token, so the answers' shapes were not seen.
- ClassLink's current documentation could not be read (JavaScript-only help site); the steps above are from the archived developer reference, dated before April 2024. The console labels may have changed.
- Whether the application ID in the proxy URL is the same value as `oneroster_application_id` from `/applications` (that value is shown URL-encoded, e.g. `MoYPlyQWmG0%3D`).
- Whether query parameters (`filter`, `fields`, …) pass through the proxy unchanged; the routes were confirmed, their parameters only from the OneRoster standard.
- ClassLink's OneClick API (`/v2/my/info` and similar) uses per-user OAuth 2.0 authorization-code sign-in at launchpad.classlink.com and was left out: it reads the signed-in person, not the district.
- The tile colour.

## Free test access

ClassLink's guide: "After you create your OneRoster application, click 'Request Sandbox Access' in the OneRoster section of the Dev Console to receive credentials for our developer Sandbox." The Developer Console is reached from https://help.classlink.com/s/classlink-partners-home; a partner account is required and whether it is free was not confirmed.
