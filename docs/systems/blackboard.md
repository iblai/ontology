# How to connect ibl.ai to Blackboard Learn

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Blackboard Learn as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Blackboard Learn with the credentials you gave the server, which stay on it.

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

## How does the server sign in?

OAuth 2.0 client credentials; token address `/learn/api/public/v1/oauth2/token`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: A REST application’s key and secret from developer.blackboard.com, enabled by your Learn admin under REST API Integrations.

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
