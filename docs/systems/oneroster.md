# How to connect ibl.ai to OneRoster 1.2

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves OneRoster 1.2 as 21 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read OneRoster 1.2 with the credentials you gave the server, which stay on it.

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

## How does the server sign in?

OAuth 2.0 client credentials; token address `the customer's own`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: A client ID, secret and token address from your SIS or rostering hub, such as Infinite Campus, PowerSchool, ClassLink or Skyward.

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
