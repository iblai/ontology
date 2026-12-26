# How to connect ibl.ai to 1EdTech Edu-API

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves 1EdTech Edu-API as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read 1EdTech Edu-API with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_persons` | `GET /persons` | Lists people; filter finds one by a name or an identifier. |
| `get_person` | `GET /persons/{id}` | Returns one person. |
| `list_students` | `GET /students` | Lists students. |
| `list_staff` | `GET /staff` | Lists staff. |
| `list_academic_sessions` | `GET /academicSessions` | Lists terms and other academic sessions with their dates. |
| `list_session_course_offerings` | `GET /academicSessions/{id}/courseOfferings` | Lists the course offerings of one academic session. |
| `list_course_templates` | `GET /courseTemplates` | Lists catalog courses. |
| `list_course_offerings` | `GET /courseOfferings` | Lists course offerings: the sections taught in a session. |
| `get_course_offering` | `GET /courseOfferings/{id}` | Returns one course offering. |
| `list_course_offering_students` | `GET /courseOfferings/{id}/students` | Lists the students of one course offering. |
| `list_course_offering_staff` | `GET /courseOfferings/{id}/staff` | Lists the staff who teach one course offering. |
| `list_course_offering_enrollments` | `GET /courseOfferings/{id}/enrollments` | Lists the enrollments in one course offering. |
| `list_enrollments` | `GET /enrollments` | Lists enrollments; filter narrows to one person. |
| `list_organizations` | `GET /organizations` | Lists the institution's colleges, schools and departments. |
| `list_affiliations` | `GET /affiliations` | Lists people's affiliations with organizations. |

In a deployment each tool's name starts with the system's, e.g. `edu_api_list_persons`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 client credentials; token address `the customer's own`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: A client ID, secret and token address from a student system that serves Edu-API 1.0, such as PeopleSoft Campus Solutions.

## What the customer provides

- **What to ask the student system for:**
  - a client ID and secret;
  - the token address;
  - the Edu-API base address.
- **The spec requires client credentials.** All REST implementations MUST support OAuth 2.0 client credentials; the provider hosts the token endpoint. Source: https://standards.1edtech.org/edu-api/specifications/standards/v1p0
- **A certified provider: PeopleSoft.**
  - Oracle PeopleSoft Campus Solutions v9.2.35 is certified as an Edu-API v1.0 Education Service Provider (REST). Source: https://site.imsglobal.org/certifications/oracle-corporation/oracle-peoplesoft-campus-solutions
  - Its setup is in `peoplesoft-campus-solutions.md` in this folder.

## How sign-in works

- **The token request:** POST to the provider's token address with `grant_type=client_credentials` and the scopes. The pick file sends the client ID and secret in HTTP Basic. The spec defers the details to the 1EdTech Security Framework: https://www.imsglobal.org/spec/security/v1p1
- **Lifetime:** set by provider policy, with 3,600 seconds recommended. There is no refresh token; ask again.
- **Errors:** 401 means a bad or expired token; 403 means a missing scope (spec above).

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **1EdTech Edu-API** tile.
2. Enter the address, of the shape `https://sis.school.edu/1edtech/eduapi/base/v1p0` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "edu-api",
    "baseUrl": "https://sis.school.edu/1edtech/eduapi/base/v1p0",
    "tokenUrl": "https://sis.school.edu/oauth2/token",
    "clientId": "…",
    "clientSecret": "${EDU_API_SECRET}"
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

- **The spec's base path.** The spec says all paths MUST include `/1edtech/eduapi/base/v1p0`, and the OpenAPI document's server is `https://example.org/1edtech/eduapi/base/v1p0`. The pick file's example base, `https://sis.school.edu/ims/eduapi/v1p0`, does not follow that; the customer enters their provider's real base.
- **Scope URI mismatch.**
  - The OpenAPI document's scope is `http://purl.1edtech.org/spec/eduapi/v1p0/scope/core.readonly`.
  - The pick file asks for `https://purl.imsglobal.org/spec/eduapi/v1p0/scope/core.readonly`, a different string.
  - A strict provider would refuse the pick file's scope. I checked this by reading the document on 2026-12-26; the pick file was not changed (out of scope for this task).
- **Person operations and scope.** The document's scope text says `core.readonly` covers all GETs "except those in PersonManagement". Yet the document's own per-operation security lists `core.readonly` on `/persons`, `/students` and `/staff`. Providers may differ on this.
- **Paging:**
  - `limit` and `offset`.
  - The spec text gives `limit` a default of 100, while the example schema says 50, maximum 50.
  - There is no count header; a short or empty page ends the list.
- **Filters:** use OneRoster's predicates. Providers may support only some, declared through `x-imssf-supported-expressions`.
- Source for paging and filters: the spec page above.

## What was verified and how

- **15 endpoints pass the builder's check** against the public 1EdTech document, https://purl.imsglobal.org/spec/eduapi/v1p0/schema/openapi/eduapi_v1p0_openapi3.json.

## Not verified

- **No live call.** Not checked against any provider.
- **Scope and base.** Whether a provider such as PeopleSoft accepts the pick file's scope URI, and what base path it serves.

## Free test access

- **No public sandbox.** 1EdTech's Edu-API page lists no public reference implementation; it points members to 1EdTech support: https://www.1edtech.org/standards/edu-api
- **Conformance testing** is for members.

## Vendor documents the tools were cut from

- https://purl.imsglobal.org/spec/eduapi/v1p0/schema/openapi/eduapi_v1p0_openapi3.json (version 1.0)
