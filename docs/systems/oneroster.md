# How to connect ibl.ai to OneRoster 1.2

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves OneRoster 1.2 as 21 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read OneRoster 1.2 with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The OneRoster 1.2 tile picked under Systems, beside the HTTP API form it fills: name `oneroster`, a base URL of the shape `https://sis.school.edu/ims/oneroster`, the sign-in fields, the hint and the first endpoints](screenshots/oneroster.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_orgs` | `GET /rostering/v1p2/orgs` | Lists the districts, schools and departments. |
| `list_schools` | `GET /rostering/v1p2/schools` | Lists schools. |
| `get_school` | `GET /rostering/v1p2/schools/{sourcedId}` | Returns one school. |
| `list_school_classes` | `GET /rostering/v1p2/schools/{schoolSourcedId}/classes` | Lists a school’s classes. |
| `list_school_students` | `GET /rostering/v1p2/schools/{schoolSourcedId}/students` | Lists a school’s students. |
| `list_users` | `GET /rostering/v1p2/users` | Lists users of every role; filter narrows them, e.g. familyName='Lovelace'. |
| `get_user` | `GET /rostering/v1p2/users/{sourcedId}` | Returns one user. |
| `list_students` | `GET /rostering/v1p2/students` | Lists students. |
| `list_teachers` | `GET /rostering/v1p2/teachers` | Lists teachers. |
| `list_classes` | `GET /rostering/v1p2/classes` | Lists classes. |
| `get_class` | `GET /rostering/v1p2/classes/{sourcedId}` | Returns one class. |
| `list_class_students` | `GET /rostering/v1p2/classes/{classSourcedId}/students` | Lists a class’s students. |
| `list_class_teachers` | `GET /rostering/v1p2/classes/{classSourcedId}/teachers` | Lists a class’s teachers. |
| `list_enrollments` | `GET /rostering/v1p2/enrollments` | Lists enrollments: who is in which class, in which role. |
| `list_academic_sessions` | `GET /rostering/v1p2/academicSessions` | Lists terms, semesters, grading periods and school years. |
| `list_courses` | `GET /rostering/v1p2/courses` | Lists courses. |
| `list_class_line_items` | `GET /gradebook/v1p2/classes/{classSourcedId}/lineItems` | Lists a class’s line items: its assignments and other graded work. |
| `list_class_results` | `GET /gradebook/v1p2/classes/{classSourcedId}/results` | Lists every result (score) in a class. |
| `list_student_results` | `GET /gradebook/v1p2/classes/{classSourcedId}/students/{studentSourcedId}/results` | Lists one student’s results in a class. |
| `put_line_item` | `PUT /gradebook/v1p2/lineItems/{sourcedId}` | Creates or replaces a line item; needs the gradebook.createput scope. Body: {"lineItem": {"title", "class": {"sourcedId"}, "dueDate", "resultValueMin", "resultValueMax"}}. |
| `put_result` | `PUT /gradebook/v1p2/results/{sourcedId}` | Creates or replaces a student’s result; needs the gradebook.createput scope. Body: {"result": {"lineItem": {"sourcedId"}, "student": {"sourcedId"}, "score", "scoreStatus", "scoreDate"}}. |

In a deployment each tool's name starts with the system's, e.g. `oneroster_list_orgs`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `oneroster_list_orgs`

`GET /rostering/v1p2/orgs` · reads

Lists the districts, schools and departments.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_list_schools`

`GET /rostering/v1p2/schools` · reads

Lists schools.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_get_school`

`GET /rostering/v1p2/schools/{sourcedId}` · reads

Returns one school.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `sourcedId` | path | yes | The unique identifier, GUID, for this school. |

### `oneroster_list_school_classes`

`GET /rostering/v1p2/schools/{schoolSourcedId}/classes` · reads

Lists a school’s classes.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `schoolSourcedId` | path | yes | The unique identifier, GUID, for the specific school. |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_list_school_students`

`GET /rostering/v1p2/schools/{schoolSourcedId}/students` · reads

Lists a school’s students.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `schoolSourcedId` | path | yes | The unique identifier, GUID, for the specific school. |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_list_users`

`GET /rostering/v1p2/users` · reads

Lists users of every role; filter narrows them, e.g. familyName='Lovelace'.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_get_user`

`GET /rostering/v1p2/users/{sourcedId}` · reads

Returns one user.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `sourcedId` | path | yes | The unique identifier, GUID, for this user. |

### `oneroster_list_students`

`GET /rostering/v1p2/students` · reads

Lists students.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_list_teachers`

`GET /rostering/v1p2/teachers` · reads

Lists teachers.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_list_classes`

`GET /rostering/v1p2/classes` · reads

Lists classes.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_get_class`

`GET /rostering/v1p2/classes/{sourcedId}` · reads

Returns one class.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `sourcedId` | path | yes | The unique identifier, GUID, for this class. |

### `oneroster_list_class_students`

`GET /rostering/v1p2/classes/{classSourcedId}/students` · reads

Lists a class’s students.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `classSourcedId` | path | yes | The unique identifier, GUID, for the class. |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_list_class_teachers`

`GET /rostering/v1p2/classes/{classSourcedId}/teachers` · reads

Lists a class’s teachers.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `classSourcedId` | path | yes | The unique identifier, GUID, for the class. |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_list_enrollments`

`GET /rostering/v1p2/enrollments` · reads

Lists enrollments: who is in which class, in which role.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_list_academic_sessions`

`GET /rostering/v1p2/academicSessions` · reads

Lists terms, semesters, grading periods and school years.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_list_courses`

`GET /rostering/v1p2/courses` · reads

Lists courses.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. The sort order should follow the [UNICODE, 16] standard. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_list_class_line_items`

`GET /gradebook/v1p2/classes/{classSourcedId}/lineItems` · reads

Lists a class’s line items: its assignments and other graded work.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `classSourcedId` | path | yes | The unique identifier, GUID, for the class. |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_list_class_results`

`GET /gradebook/v1p2/classes/{classSourcedId}/results` · reads

Lists every result (score) in a class.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `classSourcedId` | path | yes | The unique identifier, GUID, for the class. |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_list_student_results`

`GET /gradebook/v1p2/classes/{classSourcedId}/students/{studentSourcedId}/results` · reads

Lists one student’s results in a class.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `classSourcedId` | path | yes | The unique identifier, GUID, for the class. |
| `studentSourcedId` | path | yes | The unique identifier, GUID, for the student. |
| `limit` | query | no | To define the download segmentation value i.e. the maximum number of records to be contained in the response. |
| `offset` | query | no | The number of the first record to be supplied in the segmented response message. |
| `filter` | query | no | The filtering rules to be applied when identifying the records to be supplied in the response message. |
| `sort` | query | no | Identifies the sort criteria to be used for the records in the response message. Use with the orderBy parameter. The sort order should follow the [UNICODE, 16] standard. |
| `orderBy` | query | no | The form of ordering for response to the sorted request i.e. ascending (asc) or descending (desc). The sort order should follow the [UNICODE, 16] standard. |

### `oneroster_put_line_item`

`PUT /gradebook/v1p2/lineItems/{sourcedId}` · writes: left unticked when the tile fills the form

Creates or replaces a line item; needs the gradebook.createput scope. Body: {"lineItem": {"title", "class": {"sourcedId"}, "dueDate", "resultValueMin", "resultValueMax"}}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `sourcedId` | path | yes | The unique identifier, GUID, to be allocated to this new lineItem. |
| `body` | body | yes | The JSON body to send, as one object. |

### `oneroster_put_result`

`PUT /gradebook/v1p2/results/{sourcedId}` · writes: left unticked when the tile fills the form

Creates or replaces a student’s result; needs the gradebook.createput scope. Body: {"result": {"lineItem": {"sourcedId"}, "student": {"sourcedId"}, "score", "scoreStatus", "scoreDate"}}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `sourcedId` | path | yes | The unique identifier, GUID, to be allocated to this new result. |
| `body` | body | yes | The JSON body to send, as one object. |

## How does the server sign in?

OAuth 2.0 client credentials; token address `the customer's own`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: A client ID, secret and token address from your SIS or rostering hub, such as Infinite Campus, PowerSchool, ClassLink or Skyward.

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Client credentials**.
- **Token URL**: the customer's own, of the shape `https://sis.school.edu/oauth2/token`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `ONEROSTER_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**, filled with `https://purl.imsglobal.org/spec/or/v1p2/scope/roster.readonly https://purl.imsglobal.org/spec/or/v1p2/scope/gradebook.readonly`.
- **Refresh Token (optional)**: left empty for this sign-in.
- **Credentials in the body** unticked: the client ID and secret go in a Basic header.
- **Second Key Header (optional)**: left empty.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `oneroster_list_orgs` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/oneroster/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"oneroster_list_orgs","arguments":{}}}'
```

The server makes `GET /rostering/v1p2/orgs` on OneRoster 1.2 with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<OneRoster 1.2's JSON answer, as text>"
      }
    ]
  }
}
```

The text is OneRoster 1.2's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

- **What to ask the SIS or rostering hub for** (Infinite Campus, PowerSchool, ClassLink, Skyward and others):
  - a client ID and secret;
  - the token address;
  - the OneRoster base address.
- **What the spec requires.** OneRoster 1.2 requires OAuth 2.0 client credentials over TLS 1.2 or 1.3; 1.1's OAuth 1.0a signing was removed. Source: https://www.imsglobal.org/sites/default/files/spec/oneroster/v1p2/rostering-restbinding/OneRosterv1p2RosteringService_RESTBindv1p0.html
- **A vendor example, Infinite Campus:**
  - The admin creates a OneRoster connection in Digital Learning Applications Configuration, choosing the spec version and OAuth 2.0.
  - They share its "Information to Share" fields.
  - OAuth 1.0 connections can no longer be created.
  - Source: https://kb.infinitecampus.com/help/configuring-oneroster-connections

## How sign-in works

- **The token request:** POST to the provider's token address with `Authorization: Basic <key:secret>`, `grant_type=client_credentials` and the scopes.
- **Scopes:**
  - The pick file asks for `https://purl.imsglobal.org/spec/or/v1p2/scope/roster.readonly` and `.../gradebook.readonly`.
  - Narrower scopes exist: `roster-core.readonly` and `roster-demographics.readonly`.
  - Sources: the rostering binding above and https://www.imsglobal.org/sites/default/files/spec/oneroster/v1p2/gradebook-restbinding/OneRosterv1p2GradebookService_RESTBindv1p0.html
- **Lifetime:** the answer carries `expires_in`, with 3,600 seconds recommended. There is no refresh token; the host asks again.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **OneRoster 1.2** tile.
2. Enter the address, of the shape `https://sis.school.edu/ims/oneroster` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "oneroster",
    "baseUrl": "https://sis.school.edu/ims/oneroster",
    "tokenUrl": "https://sis.school.edu/oauth2/token",
    "clientId": "…",
    "clientSecret": "${ONEROSTER_SECRET}"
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

Once OneRoster 1.2's tools are in a deployed server (here named `oneroster`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/oneroster/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `oneroster_list_orgs` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http oneroster https://ontology.school.edu/<platform>/oneroster/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"oneroster": {"type": "http", "url": "https://ontology.school.edu/<platform>/oneroster/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `OneRoster 1.2` and the URL `https://ontology.school.edu/<platform>/oneroster/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "oneroster": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/oneroster/mcp",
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
  "input": "Which tools do you have from OneRoster 1.2?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "oneroster",
      "server_url": "https://ontology.school.edu/<platform>/oneroster/mcp",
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
    "oneroster": {
      "httpUrl": "https://ontology.school.edu/<platform>/oneroster/mcp",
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
      "oneroster": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/oneroster/mcp",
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
    "oneroster": {
      "url": "https://ontology.school.edu/<platform>/oneroster/mcp",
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
    "oneroster": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/oneroster/mcp",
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

- **The base path varies by vendor.**
  - The spec's paths are `/ims/oneroster/rostering/v1p2` and `/ims/oneroster/gradebook/v1p2`. The pick file adds `/rostering/v1p2` and `/gradebook/v1p2` to the base the customer enters, which usually ends in `/ims/oneroster`.
  - Infinite Campus, for example, puts `/api/oneroster/v1p2/{appName}` before `/ims/oneroster`. Source: https://kb.infinitecampus.com/help/oneroster-api-documentation-oauth-2
- **Paging:**
  - `limit` defaults to 100 and `offset` to 0.
  - A total, when given, is in `X-Total-Count`; a `Link` header (next, prev, first, last) is recommended.
  - Source: the rostering binding.
- **Filters, sorting and fields:**
  - `filter=<field><predicate>'<value>'`, with predicates `= != > >= < <= ~` and at most one `AND` or `OR`.
  - `sort` with `orderBy`, and `fields`, are also supported (same source).
- **The pick file also writes.** It holds two tools that change data: `put_line_item` and `put_result`. They need a gradebook write scope the pick file does not ask for, so they fail with the read-only scopes.

## What was verified and how

- **Built from 1EdTech's published OpenAPI documents**, the sources the pick file names:
  - https://purl.imsglobal.org/spec/or/v1p2/schema/openapi/onerosterv1p2rostersservice_openapi3_v1p0.json
  - https://purl.imsglobal.org/spec/or/v1p2/schema/openapi/onerosterv1p2gradebookservice_openapi3_v1p0.json
- **Scope names.** The rostering document's scope names match the pick file's `roster.readonly` URI. I checked this by reading the document on 2026-12-26.
- **No live read was made this round.**

## Not verified

- **No live call.** Not checked against any vendor's OneRoster server.
- **Vendor variation.** Which filters, sorts and page sizes a given vendor supports.

## Free test access

- **No public sandbox.** 1EdTech's conformance testing is for members: https://www.1edtech.org/standards/oneroster
- **No public reference server** was found. A customer's or vendor's test tenant is the path.

## Vendor documents the tools were cut from

- https://purl.imsglobal.org/spec/or/v1p2/schema/openapi/onerosterv1p2rostersservice_openapi3_v1p0.json (version 1.2)
- https://purl.imsglobal.org/spec/or/v1p2/schema/openapi/onerosterv1p2gradebookservice_openapi3_v1p0.json (version 1.2)
