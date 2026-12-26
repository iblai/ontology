# How to connect ibl.ai to Blackboard Learn

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Blackboard Learn as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Blackboard Learn with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The Blackboard Learn tile picked under Systems, beside the HTTP API form it fills: name `blackboard`, a base URL of the shape `https://learn.school.edu`, the sign-in fields, the hint and the first endpoints](screenshots/blackboard.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_courses` | `GET /learn/api/public/v3/courses` | Lists courses, filtered by name, course ID or term. |
| `get_course` | `GET /learn/api/public/v3/courses/{courseId}` | Returns one course. Its ID may be written courseId:<id> or externalId:<id>. |
| `list_course_members` | `GET /learn/api/public/v1/courses/{courseId}/users` | Lists a course’s members and their roles. |
| `list_user_courses` | `GET /learn/api/public/v1/users/{userId}/courses` | Lists the courses a user is a member of. |
| `list_users` | `GET /learn/api/public/v1/users` | Lists users, filtered by user name or family name. |
| `get_user` | `GET /learn/api/public/v1/users/{userId}` | Returns one user. The ID may be written userName:<name> or externalId:<id>. |
| `list_grade_columns` | `GET /learn/api/public/v2/courses/{courseId}/gradebook/columns` | Lists a course’s grade columns, its assignments among them. |
| `list_column_grades` | `GET /learn/api/public/v2/courses/{courseId}/gradebook/columns/{columnId}/users` | Lists every member’s grade in one column. |
| `list_user_grades` | `GET /learn/api/public/v2/courses/{courseId}/gradebook/users/{userId}` | Lists one member’s grades in a course. |
| `list_contents` | `GET /learn/api/public/v1/courses/{courseId}/contents` | Lists a course’s content items. |
| `list_announcements` | `GET /learn/api/public/v1/courses/{courseId}/announcements` | Lists a course’s announcements. |
| `list_terms` | `GET /learn/api/public/v1/terms` | Lists terms. |
| `set_grade` | `PATCH /learn/api/public/v2/courses/{courseId}/gradebook/columns/{columnId}/users/{userId}` | Sets or changes a member’s grade in a column. Body: {"score", "text", "feedback"}. |
| `create_assignment` | `POST /learn/api/public/v1/courses/{courseId}/contents/createAssignment` | Creates an assignment and its grade column. Body: {"parentId", "title", "instructions", "grading": {"due"}, "score": {"possible"}}. |
| `create_announcement` | `POST /learn/api/public/v1/courses/{courseId}/announcements` | Posts an announcement in a course. Body: {"title", "body"}. |

In a deployment each tool's name starts with the system's, e.g. `blackboard_list_courses`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `blackboard_list_courses`

`GET /learn/api/public/v3/courses` · reads

Lists courses, filtered by name, course ID or term.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `name` | query | no | Search for courses with name properties that contain this value. **Since**: 3100.0.0 |
| `courseId` | query | no | Search for courses with courseId properties that contain this value. **Since**: 3100.0.0 |
| `termId` | query | no | Search for courses with this termId. This may optionally be the term's externalId using the syntax "externalId:spring2015". **Since**: 3100.0.0 |
| `limit` | query | no | The maximum number of results to be returned. There may be less if the query returned less than the maximum. |
| `offset` | query | no | The number of rows to skip before beginning to return rows. An offset of 0 is the same as omitting the offset parameter. |
| `sort` | query | no | Properties to sort by. This is a comma-delimited list of JSON properties, with an optional "(desc)" suffix to request a descending sort for that property. e.g. "name(desc),created" Supported fields are: - courseId - name - externalId - created - modified **Since**: 3400.8.0 |

### `blackboard_get_course`

`GET /learn/api/public/v3/courses/{courseId}` · reads

Returns one course. Its ID may be written courseId:<id> or externalId:<id>.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `courseId` | path | yes | The course or organization ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:math101 \| \| courseId \| courseId:math101 \| \| uuid \| uuid:915c75 |

### `blackboard_list_course_members`

`GET /learn/api/public/v1/courses/{courseId}/users` · reads

Lists a course’s members and their roles.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `courseId` | path | yes | The course or organization ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:math101 \| \| courseId \| courseId:math101 \| \| uuid \| uuid:915c75 |
| `role` | query | no | Search for memberships with a course role id that matches this value. **Since**: 3500.5.0 |
| `limit` | query | no | The maximum number of results to be returned. There may be less if the query returned less than the maximum. |
| `offset` | query | no | The number of rows to skip before beginning to return rows. An offset of 0 is the same as omitting the offset parameter. |

### `blackboard_list_user_courses`

`GET /learn/api/public/v1/users/{userId}/courses` · reads

Lists the courses a user is a member of.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `userId` | path | yes | The user ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:jsmith \| \| userName \| userName:jsmith \| \| uuid \| uuid:915c7567d76d444abf1eed56aa |
| `role` | query | no | Search for memberships with a course role id that matches this value. **Since**: 3500.5.0 |
| `limit` | query | no | The maximum number of results to be returned. There may be less if the query returned less than the maximum. |
| `offset` | query | no | The number of rows to skip before beginning to return rows. An offset of 0 is the same as omitting the offset parameter. |

### `blackboard_list_users`

`GET /learn/api/public/v1/users` · reads

Lists users, filtered by user name or family name.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `userName` | query | no | Search for users with userName properties that contain this value. **Since**: 3000.11.0 |
| `name.family` | query | no | Search for users with name.family properties that contain this value. **Since**: 3000.11.0 |
| `limit` | query | no | The maximum number of results to be returned. There may be less if the query returned less than the maximum. |
| `offset` | query | no | The number of rows to skip before beginning to return rows. An offset of 0 is the same as omitting the offset parameter. |

### `blackboard_get_user`

`GET /learn/api/public/v1/users/{userId}` · reads

Returns one user. The ID may be written userName:<name> or externalId:<id>.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `userId` | path | yes | The user ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:jsmith \| \| userName \| userName:jsmith \| \| uuid \| uuid:915c7567d76d444abf1eed56aa |

### `blackboard_list_grade_columns`

`GET /learn/api/public/v2/courses/{courseId}/gradebook/columns` · reads

Lists a course’s grade columns, its assignments among them.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `courseId` | path | yes | The course or organization ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:math101 \| \| courseId \| courseId:math101 \| \| uuid \| uuid:915c75 |
| `displayName` | query | no | The 'displayName' value to use as search criteria. Currently only supports 'contains' searches. **Since**: 3300.2.0 |
| `name` | query | no | The 'name' value to use as search criteria. Currently only supports 'contains' searches. **Since**: 3900.11.0 |
| `limit` | query | no | The maximum number of results to be returned. There may be less if the query returned less than the maximum. |
| `offset` | query | no | The number of rows to skip before beginning to return rows. An offset of 0 is the same as omitting the offset parameter. |

### `blackboard_list_column_grades`

`GET /learn/api/public/v2/courses/{courseId}/gradebook/columns/{columnId}/users` · reads

Lists every member’s grade in one column.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `courseId` | path | yes | The course or organization ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:math101 \| \| courseId \| courseId:math101 \| \| uuid \| uuid:915c75 |
| `columnId` | path | yes | The grade column ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. The ID may also be the keyword 'finalGrade', which indicates that the course's final grade column is specified. \| ID type \| Example \| \|------------\|---------------------------------------\| \| prima |
| `limit` | query | no | The maximum number of results to be returned. There may be less if the query returned less than the maximum. |
| `offset` | query | no | The number of rows to skip before beginning to return rows. An offset of 0 is the same as omitting the offset parameter. |

### `blackboard_list_user_grades`

`GET /learn/api/public/v2/courses/{courseId}/gradebook/users/{userId}` · reads

Lists one member’s grades in a course.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `courseId` | path | yes | The course or organization ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:math101 \| \| courseId \| courseId:math101 \| \| uuid \| uuid:915c75 |
| `userId` | path | yes | The user ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:jsmith \| \| userName \| userName:jsmith \| \| uuid \| uuid:915c7567d76d444abf1eed56aa |
| `limit` | query | no | The maximum number of results to be returned. There may be less if the query returned less than the maximum. |
| `offset` | query | no | The number of rows to skip before beginning to return rows. An offset of 0 is the same as omitting the offset parameter. |

### `blackboard_list_contents`

`GET /learn/api/public/v1/courses/{courseId}/contents` · reads

Lists a course’s content items.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `courseId` | path | yes | The course or organization ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:math101 \| \| courseId \| courseId:math101 \| \| uuid \| uuid:915c75 |
| `title` | query | no | Search for content title. Will return all Content items whose title contains the supplied search value. **Since**: 3900.10.0 |
| `recursive` | query | no | Search for child content recursively. A value of 'true' indicates that search results should include all content descendants within the hierarchy of the specified parent. A value of 'false' indicates results should be limited to immediate children only. Not setting this field defaults to 'false' beh |
| `limit` | query | no | The maximum number of results to be returned. There may be less if the query returned less than the maximum. |
| `offset` | query | no | The number of rows to skip before beginning to return rows. An offset of 0 is the same as omitting the offset parameter. |

### `blackboard_list_announcements`

`GET /learn/api/public/v1/courses/{courseId}/announcements` · reads

Lists a course’s announcements.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `courseId` | path | yes | The course or organization ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:math101 \| \| courseId \| courseId:math101 \| \| uuid \| uuid:915c75 |
| `limit` | query | no | The maximum number of results to be returned. There may be less if the query returned less than the maximum. |
| `offset` | query | no | The number of rows to skip before beginning to return rows. An offset of 0 is the same as omitting the offset parameter. |
| `sort` | query | no | Properties to sort by. This is a comma-delimited list of JSON properties, with an optional "(desc)" suffix to request a descending sort for that property. e.g. "title(desc),created" Supported fields are: - title - modified **Since**: 3500.3.0 |

### `blackboard_list_terms`

`GET /learn/api/public/v1/terms` · reads

Lists terms.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | The maximum number of results to be returned. There may be less if the query returned less than the maximum. |
| `offset` | query | no | The number of rows to skip before beginning to return rows. An offset of 0 is the same as omitting the offset parameter. |

### `blackboard_set_grade`

`PATCH /learn/api/public/v2/courses/{courseId}/gradebook/columns/{columnId}/users/{userId}` · writes: left unticked when the tile fills the form

Sets or changes a member’s grade in a column. Body: {"score", "text", "feedback"}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `courseId` | path | yes | The course or organization ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:math101 \| \| courseId \| courseId:math101 \| \| uuid \| uuid:915c75 |
| `columnId` | path | yes | The grade column ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. The ID may also be the keyword 'finalGrade', which indicates that the course's final grade column is specified. \| ID type \| Example \| \|------------\|---------------------------------------\| \| prima |
| `userId` | path | yes | The user ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:jsmith \| \| userName \| userName:jsmith \| \| uuid \| uuid:915c7567d76d444abf1eed56aa |
| `body` | body | yes | The JSON body to send, as one object. |

### `blackboard_create_assignment`

`POST /learn/api/public/v1/courses/{courseId}/contents/createAssignment` · writes: left unticked when the tile fills the form

Creates an assignment and its grade column. Body: {"parentId", "title", "instructions", "grading": {"due"}, "score": {"possible"}}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `courseId` | path | yes | The course or organization ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:math101 \| \| courseId \| courseId:math101 \| \| uuid \| uuid:915c75 |
| `body` | body | yes | The JSON body to send, as one object. |

### `blackboard_create_announcement`

`POST /learn/api/public/v1/courses/{courseId}/announcements` · writes: left unticked when the tile fills the form

Posts an announcement in a course. Body: {"title", "body"}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `courseId` | path | yes | The course or organization ID. This may be the primary ID, or any of the secondary IDs prefixed with the ID type. \| ID type \| Example \| \|------------\|---------------------------------------\| \| primary \| _123_1 \| \| externalId \| externalId:math101 \| \| courseId \| courseId:math101 \| \| uuid \| uuid:915c75 |
| `body` | body | yes | The JSON body to send, as one object. |

## How does the server sign in?

OAuth 2.0 client credentials; token address `/learn/api/public/v1/oauth2/token`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: A REST application’s key and secret from developer.blackboard.com, enabled by your Learn admin under REST API Integrations.

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Client credentials**.
- **Token URL**, filled with `/learn/api/public/v1/oauth2/token`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `BLACKBOARD_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**.
- **Refresh Token (optional)**: left empty for this sign-in.
- **Credentials in the body** unticked: the client ID and secret go in a Basic header.
- **Second Key Header (optional)**: left empty.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `blackboard_list_courses` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/blackboard/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"blackboard_list_courses","arguments":{}}}'
```

The server makes `GET /learn/api/public/v3/courses` on Blackboard Learn with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<Blackboard Learn's JSON answer, as text>"
      }
    ]
  }
}
```

The text is Blackboard Learn's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

- **The Learn site's address**, e.g. `https://learn.school.edu`.
- **A REST application registered by us**, the integrator:
  - We register at the Anthology developer portal, which gives an Application ID, a key and a secret.
  - "Signing up is free, and you can develop your integration at no cost".
  - Source: https://docs.blackboard.com/docs/blackboard/rest-apis/getting-started/first-steps
- **The school's Learn administrator enables the app:**
  1. Open System Admin > REST API Integrations, add an integration and enter our Application ID.
  2. Pick a Learn user for it to act as.
  3. Set **End User Access** to **No**, so the app always acts as that user. That is what client credentials need.
  - Anthology advises against choosing a user with the System Administrator role; use a user whose role grants only the entitlements the tools need.
  - Source: https://help.anthology.com/blackboard/administrator/en/integrations/three-legged-oauth.html, with the steps also on the first-steps page above.

## How sign-in works

- **The token request:**
  - OAuth 2.0 client credentials: POST `/learn/api/public/v1/oauth2/token` on the Learn host.
  - Key and secret go in HTTP Basic, with `grant_type=client_credentials`.
  - Source: https://docs.blackboard.com/docs/blackboard/rest-apis/getting-started/basic-authentication
- **No refresh token.** The example answer shows `expires_in: 3600`; read the value each time. There is no refresh token and no revoke.
- **One token per site.** Asking again returns the same token with a later expiry (same page).

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Blackboard Learn** tile.
2. Enter the address, of the shape `https://learn.school.edu` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "blackboard",
    "baseUrl": "https://learn.school.edu",
    "clientId": "…",
    "clientSecret": "${BLACKBOARD_SECRET}"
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

Once Blackboard Learn's tools are in a deployed server (here named `blackboard`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/blackboard/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `blackboard_list_courses` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http blackboard https://ontology.school.edu/<platform>/blackboard/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"blackboard": {"type": "http", "url": "https://ontology.school.edu/<platform>/blackboard/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `Blackboard Learn` and the URL `https://ontology.school.edu/<platform>/blackboard/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "blackboard": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/blackboard/mcp",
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
  "input": "Which tools do you have from Blackboard Learn?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "blackboard",
      "server_url": "https://ontology.school.edu/<platform>/blackboard/mcp",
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
    "blackboard": {
      "httpUrl": "https://ontology.school.edu/<platform>/blackboard/mcp",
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
      "blackboard": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/blackboard/mcp",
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
    "blackboard": {
      "url": "https://ontology.school.edu/<platform>/blackboard/mcp",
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
    "blackboard": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/blackboard/mcp",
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

- **A daily request limit:**
  - Anthology's framework page gives "10,000 requests per 24 hour period" per institution integration.
  - Past the limit, all requests with that token fail.
  - Developers ask Anthology for higher limits.
  - The figure dates from the technical preview, so the current default may differ.
  - Source: https://docs.blackboard.com/docs/blackboard/rest-apis/getting-started/framework
- **Results are scoped.** Records come back limited by the entitlements of the Learn user the integration acts as.
- **The pick file also writes.** It holds three tools that change data: `set_grade`, `create_assignment` and `create_announcement`.

## What was verified and how

- **Built from Anthology's published Swagger document**, the source the pick file names: https://developer.anthology.com/portal/docs/apis/learn-swagger.json.
- **No live read was made this round.**

## Not verified

- **No live call.** Paging fields such as `paging.nextPage`, and current rate and site limits for developer apps, were not checked against a live site or a page I could read.

## Free test access

- **Developer portal:** registration is free (first-steps page above).
- **Learn instance:** the old local developer VM is retired. A Learn developer image is offered as a VMDK to run in your own AWS account. Its licence expires and it cannot be upgraded. Sources:
  - https://docs.blackboard.com/docs/blackboard/sandbox-envs/ami-config/config-overview
  - https://docs.blackboard.com/docs/blackboard/sandbox-envs/ami-config/faq
- **AWS charges** for running that image are yours.

## Vendor documents the tools were cut from

- https://developer.anthology.com/portal/docs/apis/learn-swagger.json (version 3900.23.0)
