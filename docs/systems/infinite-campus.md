# How to connect ibl.ai to Infinite Campus

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Infinite Campus as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Infinite Campus with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The Infinite Campus tile picked under Systems, beside the HTTP API form it fills: name `infinite-campus`, a base URL of the shape `https://district.infinitecampus.org/campus/api/oneroster/v1p2/district/ims/oneroster`, the sign-in fields, the hint and the first endpoints](screenshots/infinite-campus.png)

The pick file reads Infinite Campus through its **OneRoster 1.2 rostering API (OAuth 2)**. This is the route Infinite Campus documents for third-party systems; it has no other public REST API. The paths and parameters come from the official 1EdTech OneRoster 1.2 rostering OpenAPI document, and Infinite Campus's documentation confirms them (below). The pick file covers rostering only, not gradebook (see Quirks).

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_schools` | `GET /rostering/v1p2/schools` | Lists the district's schools; filter finds one by name, e.g. name~'Plainview'. |
| `get_school` | `GET /rostering/v1p2/schools/{sourcedId}` | Returns one school; its sourcedId is the Campus School GUID. |
| `list_school_classes` | `GET /rostering/v1p2/schools/{schoolSourcedId}/classes` | Lists a school's classes (Campus sections). |
| `list_school_students` | `GET /rostering/v1p2/schools/{schoolSourcedId}/students` | Lists a school's students. |
| `list_students` | `GET /rostering/v1p2/students` | Lists students; filter finds one, e.g. familyName~'Smi' or email='a@school.org'. |
| `get_student` | `GET /rostering/v1p2/students/{sourcedId}` | Returns one student; in 1.2 the sourcedId is the Campus Person GUID. |
| `list_teachers` | `GET /rostering/v1p2/teachers` | Lists teachers; filter finds one by name, email or username. |
| `get_teacher` | `GET /rostering/v1p2/teachers/{sourcedId}` | Returns one teacher by Person GUID. |
| `list_users` | `GET /rostering/v1p2/users` | Lists users of every role (students, teachers, staff, guardians, relatives); filter narrows them. |
| `list_classes` | `GET /rostering/v1p2/classes` | Lists classes; filter finds one by course and section number, e.g. title~'1001 3a'. |
| `get_class` | `GET /rostering/v1p2/classes/{sourcedId}` | Returns one class; its sourcedId is the Campus Section ID. |
| `list_class_students` | `GET /rostering/v1p2/classes/{classSourcedId}/students` | Lists the students in a class. |
| `list_class_teachers` | `GET /rostering/v1p2/classes/{classSourcedId}/teachers` | Lists the teachers of a class. |
| `list_enrollments` | `GET /rostering/v1p2/enrollments` | Lists who is in which class and in which role; filter e.g. userSourcedId='<Person GUID>' AND role='student' gives a student's schedule. |
| `list_terms` | `GET /rostering/v1p2/terms` | Lists terms with their dates; filter finds one by name, e.g. title~'Q1'. |

In a deployment each tool's name starts with the system's, e.g. `infinite_campus_list_schools`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `infinite_campus_list_schools`

`GET /rostering/v1p2/schools` · reads

Lists the district's schools; filter finds one by name, e.g. name~'Plainview'.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_get_school`

`GET /rostering/v1p2/schools/{sourcedId}` · reads

Returns one school; its sourcedId is the Campus School GUID.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `sourcedId` | path | yes | The unique identifier, GUID, for this school. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_list_school_classes`

`GET /rostering/v1p2/schools/{schoolSourcedId}/classes` · reads

Lists a school's classes (Campus sections).

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `schoolSourcedId` | path | yes | The unique identifier, GUID, for the specific school. |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_list_school_students`

`GET /rostering/v1p2/schools/{schoolSourcedId}/students` · reads

Lists a school's students.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `schoolSourcedId` | path | yes | The unique identifier, GUID, for the specific school. |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_list_students`

`GET /rostering/v1p2/students` · reads

Lists students; filter finds one, e.g. familyName~'Smi' or email='a@school.org'.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_get_student`

`GET /rostering/v1p2/students/{sourcedId}` · reads

Returns one student; in 1.2 the sourcedId is the Campus Person GUID.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `sourcedId` | path | yes | The unique identifier, GUID, for this student. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_list_teachers`

`GET /rostering/v1p2/teachers` · reads

Lists teachers; filter finds one by name, email or username.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_get_teacher`

`GET /rostering/v1p2/teachers/{sourcedId}` · reads

Returns one teacher by Person GUID.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `sourcedId` | path | yes | The unique identifier, GUID, for this teacher. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_list_users`

`GET /rostering/v1p2/users` · reads

Lists users of every role (students, teachers, staff, guardians, relatives); filter narrows them.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_list_classes`

`GET /rostering/v1p2/classes` · reads

Lists classes; filter finds one by course and section number, e.g. title~'1001 3a'.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_get_class`

`GET /rostering/v1p2/classes/{sourcedId}` · reads

Returns one class; its sourcedId is the Campus Section ID.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `sourcedId` | path | yes | The unique identifier, GUID, for this class. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_list_class_students`

`GET /rostering/v1p2/classes/{classSourcedId}/students` · reads

Lists the students in a class.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `classSourcedId` | path | yes | The unique identifier, GUID, for the class. |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_list_class_teachers`

`GET /rostering/v1p2/classes/{classSourcedId}/teachers` · reads

Lists the teachers of a class.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `classSourcedId` | path | yes | The unique identifier, GUID, for the class. |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_list_enrollments`

`GET /rostering/v1p2/enrollments` · reads

Lists who is in which class and in which role; filter e.g. userSourcedId='<Person GUID>' AND role='student' gives a student's schedule.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

### `infinite_campus_list_terms`

`GET /rostering/v1p2/terms` · reads

Lists terms with their dates; filter finds one by name, e.g. title~'Q1'.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |
| `fields` | query | no | To identify the range of fields that should be supplied in the response message. |

## How does the server sign in?

OAuth 2.0 client credentials; token address `the customer's own`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: The Client ID, Client Secret, Token URL and Base URL from a OneRoster 1.2 (OAuth 2) connection's Information to Share, in Campus's Digital Learning Applications Configuration tool.

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Client credentials**.
- **Token URL**: the customer's own, of the shape `https://district.infinitecampus.org/campus/oauth2/token`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `INFINITE_CAMPUS_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**, filled with `https://purl.imsglobal.org/spec/or/v1p2/scope/roster.readonly`.
- **Refresh Token (optional)**: left empty for this sign-in.
- **Credentials in the body** unticked: the client ID and secret go in a Basic header.
- **Second Key Header (optional)**: left empty.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `infinite_campus_list_schools` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/infinite-campus/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"infinite_campus_list_schools","arguments":{}}}'
```

The server makes `GET /rostering/v1p2/schools` on Infinite Campus with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<Infinite Campus's JSON answer, as text>"
      }
    ]
  }
}
```

The text is Infinite Campus's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

A district administrator with rights to **Digital Learning Applications Configuration** (formerly Learning Interoperability) does the following:

1. Open Digital Learning Applications Configuration. Choose the application, or click **Add Application**, then click **Generate New OneRoster Connection** (or **Add OneRoster Connection**).
2. In the pop-up, choose **OneRoster 1.2 with OAuth 2**. OAuth 1 connections can no longer be created.
3. Leave Grade Book off; this tool only reads rosters. Mark Demographics only if the district intends to share it.
4. Optional: limit the connection to some schools with **Use School Scoping**.
5. Copy every field in **Information to Share**: the **Client ID**, **Client Secret**, **Token URL** and **Base URL**.

Infinite Campus supports connections only for its Digital Learning Partners. A non-partner may still receive a **roster-sync-only** connection, which is all this tool needs, but Campus Support will not troubleshoot it.

Sources: "Configuring OneRoster Connections" https://kb.infinitecampus.com/help/configuring-oneroster-connections and "OneRoster API" https://kb.infinitecampus.com/help/oneroster-api

## How sign-in works

The connection uses the OAuth 2.0 client-credentials grant. The district's Token URL has the form `https://<district host>/campus/oauth2/token` (Infinite Campus, "Verifying OneRoster Assessments Connections", which gives `Oauth2 Endpoint: https://{{EXTERNAL_URL_LINK}}.infinitecampus.com/campus/oauth2/token` and points to the 1EdTech security framework). The request the host sends is:

```
POST <Token URL>
Authorization: Basic base64(<Client ID>:<Client Secret>)
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&scope=https://purl.imsglobal.org/spec/or/v1p2/scope/roster.readonly
```

Calls then carry `Authorization: Bearer <access_token>` and go to `<Base URL>/rostering/v1p2/...`. Infinite Campus writes every OneRoster endpoint as beginning with `/api/oneroster/v1p2/{appName}/ims/oneroster`, followed by `rostering` or `gradebook`, then `v1p2`, then the endpoint. The pick file's example base URL puts that path behind the district's host and `/campus`. **Use the Base URL from Information to Share exactly as Campus shows it.**

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Infinite Campus** tile.
2. Enter the address, of the shape `https://district.infinitecampus.org/campus/api/oneroster/v1p2/district/ims/oneroster` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "infinite-campus",
    "baseUrl": "https://district.infinitecampus.org/campus/api/oneroster/v1p2/district/ims/oneroster",
    "tokenUrl": "https://district.infinitecampus.org/campus/oauth2/token",
    "clientId": "…",
    "clientSecret": "${INFINITE_CAMPUS_SECRET}"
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

Once Infinite Campus's tools are in a deployed server (here named `infinite-campus`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/infinite-campus/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `infinite_campus_list_schools` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http infinite-campus https://ontology.school.edu/<platform>/infinite-campus/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"infinite-campus": {"type": "http", "url": "https://ontology.school.edu/<platform>/infinite-campus/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `Infinite Campus` and the URL `https://ontology.school.edu/<platform>/infinite-campus/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "infinite-campus": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/infinite-campus/mcp",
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
  "input": "Which tools do you have from Infinite Campus?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "infinite_campus",
      "server_url": "https://ontology.school.edu/<platform>/infinite-campus/mcp",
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
    "infinite-campus": {
      "httpUrl": "https://ontology.school.edu/<platform>/infinite-campus/mcp",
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
      "infinite-campus": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/infinite-campus/mcp",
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
    "infinite-campus": {
      "url": "https://ontology.school.edu/<platform>/infinite-campus/mcp",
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
    "infinite-campus": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/infinite-campus/mcp",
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

- **Paging.** `limit` defaults to 100, and values of 50,000 or more are refused. `offset` must be a multiple of `limit`, or the call fails with a 422. The response header `x-total-count` gives the total. The Consumer Guidelines recommend a page size of 10,000 for bulk pulls.
- **Filters.** The form is `field='value'`; `~` means contains, and clauses join with `AND`/`OR`. Field names are case-sensitive and values are not. `fields` limits the returned fields.
- **Load rules (Consumer Guidelines).** Serial requests only during peak hours, at most 5 concurrent requests off-peak, and full syncs weekly with nightly `dateLastModified` deltas.
- **IDs.** In 1.2, a user's sourcedId is the **Person GUID**, a class's is the **Section ID**, and a school's is the **School GUID**.
- **Scope of the data.** Only the **active school year** is served. Records marked External LMS Exclude are left out. Data refreshes on a daily cache, so changes may appear the next day.
- **Gradebook is not picked.** Grade-book endpoints require a second header, `x-vendor-authorization: {vendorKey}:{vendorSecret}`, issued only to Digital Learning Partners. Without it they answer 401. The host cannot send an OAuth token and a second secret header together.
- **Infinite Campus-only endpoints** (`/studentEnrollments`, `/teacherEnrollments`, `/guardians`, `/relatives`, `/administrators`) are named in the Consumer Guidelines, but they are not in the 1EdTech document the builder checks against, so they are left out.

## What was verified and how

- **Paths, query parameters and operation names:** the official 1EdTech document https://purl.imsglobal.org/spec/or/v1p2/schema/openapi/onerosterv1p2rostersservice_openapi3_v1p0.json. The builder checks every pick against it.
- **That Campus serves these 1.2 endpoints, the URL prefix, parameter behaviour, defaults, the 50,000 limit, the offset rule, `x-total-count` and the ID meanings:** "OneRoster API Documentation (OAuth 2)" https://kb.infinitecampus.com/help/oneroster-12-api-documentation (Last Modified 11/20/2026).
- **The token endpoint form and client-credentials grant:** "Verifying OneRoster Assessments Connections" (PDF export) https://kb.infinitecampus.com/help/pdfexport/id/627c1cbbaa5981160848bb3c
- **The vendor-authorization header for gradebook:** "Connecting to OneRoster Grade Book Endpoints" https://kb.infinitecampus.com/help/pdfexport/id/5f3ee90f8e121c791e743fcb
- **Load guidance and Campus-specific endpoints:** "OneRoster API Consumer Guidelines" https://kb.infinitecampus.com/help/oneroster-api-consumer-guidelines
- **Credential steps, OAuth 2 only, and non-partner limits:** the two articles under "What the customer provides".
- **No live read was made.**

## Not verified

- Whether the Basic header is the only client-authentication method Campus accepts. Basic is what the OneRoster 1.2 spec recommends, and Campus cites the 1EdTech security framework.
- Whether Campus requires, or rejects, the `roster.readonly` scope in the token request. Campus's Swagger asks the user to "check the scopes", so scopes exist, but their exact names on Campus are not published.
- Whether the Token URL carries an `appName` query.
- That the example base URL (`…/campus/api/oneroster/v1p2/<appName>/ims/oneroster`) matches the exact string Campus prints. It is assembled from two Campus documents, which spell the prefix differently (one omits `oneroster/v1p2/{appName}`).
- Rate limits beyond the concurrency guidance.

## Free test access

There is none. Credentials come only from a district's Campus site. Each connection's **Troubleshooting Documentation** section links a per-district Swagger page (`https://<host>/campus/interactive-documentation/?url=/campus/api/ims/oneroster/rostering/v1p2/openapi.json?appName=<appName>`) where an administrator can try GET requests.

## Vendor documents the tools were cut from

- https://purl.imsglobal.org/spec/or/v1p2/schema/openapi/onerosterv1p2rostersservice_openapi3_v1p0.json (version 1.2)
