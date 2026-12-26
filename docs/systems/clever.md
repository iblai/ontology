# How to connect ibl.ai to Clever

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Clever as 14 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Clever with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_districts` | `GET /districts` | Returns the district this token belongs to. |
| `list_schools` | `GET /schools` | Lists the district’s schools. |
| `get_school` | `GET /schools/{id}` | Returns one school. |
| `list_school_users` | `GET /schools/{id}/users` | Lists a school’s staff, students and teachers; role picks one kind. |
| `list_users` | `GET /users` | Lists users: students, teachers, staff, district admins and contacts; role picks one kind. |
| `get_user` | `GET /users/{id}` | Returns one user. |
| `list_user_sections` | `GET /users/{id}/sections` | Lists the sections (classes) a student or teacher is in. |
| `list_students_of` | `GET /users/{id}/mystudents` | Lists the students of a teacher or a contact. |
| `list_teachers_of` | `GET /users/{id}/myteachers` | Lists a student’s teachers. |
| `list_sections` | `GET /sections` | Lists sections (classes). |
| `get_section` | `GET /sections/{id}` | Returns one section. |
| `list_section_users` | `GET /sections/{id}/users` | Lists a section’s students and teachers; role picks one kind. |
| `list_courses` | `GET /courses` | Lists courses. |
| `list_terms` | `GET /terms` | Lists terms. |

In a deployment each tool's name starts with the system's, e.g. `clever_list_districts`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: A district-app token from your Clever App Dashboard.

## What the customer provides

- **A district-app token,** created when a district authorizes the app. Two ways to get it:
  - **From the App Dashboard:** take it from the district's overview.
  - **Programmatically (Clever recommends this):**
    - `GET https://clever.com/oauth/tokens` with the app's client ID and secret lists every district token granted to the app.
    - `?district=<id>` picks one district.
  - Source: https://dev.clever.com/docs/onboarding
- **Secure Sync.** Without it, a district token reaches only `/districts` and related endpoints. Section data needs Secure Sync. Source: https://dev.clever.com/docs/api-overview

## How sign-in works

- **A fixed header:** `Authorization: Bearer <district-app token>`.
- **No refresh.** The token stays valid until rotated or revoked.
- **Tokens can be rotated.** Clever advises storing the district ID, because `/oauth/tokens` "always returns the active token". Sources:
  - https://dev.clever.com/docs/onboarding
  - https://dev.clever.com/docs/build-district-roster-sync-events
- **A 401 means the token is invalid.** Fix it; do not retry. Source: https://dev.clever.com/docs/error-messages

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Clever** tile.
2. Enter the address (`https://api.clever.com/v3.0` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "clever",
    "key": "${CLEVER_KEY}"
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

- **Paging:**
  - `limit` defaults to 100, maximum 10,000.
  - Pages run by `starting_after` and `ending_before` in ascending ID order. Follow `links` `rel: next` until it is absent; a `next` page can be empty.
  - Paging works only with Secure Sync district tokens.
  - Source: https://dev.clever.com/docs/paging-and-limits
- **Users:**
  - v3 has one `/users` endpoint filtered by `role`: `student`, `teacher`, `staff` or `district_admin`.
  - Read the record's `roles` object.
  - Source: https://dev.clever.com/docs/api-v3-upgrade-guide
  - `list_students_of` needs a teacher's ID.
- **Rate limits:**
  - 1,200 requests per minute per token. Clever's example header shows 1,800, so the figure is inconsistent in its docs.
  - Over the limit you get an empty 429, with `X-RateLimit-*` headers.
  - Source: https://dev.clever.com/docs/error-messages

## What was verified and how

- **All 14 tools returned 200** against Clever's live API, using the public demo token Clever documents.
- **`list_students_of` needs a teacher's ID.**

## Not verified

- **District data.** Behaviour with a real district's token, as opposed to sandbox data, including which fields a district shares.
- **Token expiry.** Whether district tokens ever expire on their own; Clever's pages describe rotation, not expiry.

## Free test access

- **The sandbox district:**
  - Every developer app gets a sandbox district, "{app name} Sandbox". Source: https://dev.clever.com/docs/sync-testing
  - Its token is in App Dashboard > Data Sources > Sandbox District > API Token. Source: https://dev.clever.com/docs/secure-sync-rostering
- **Custom "#DEMO" districts** come from Clever Support: https://dev.clever.com/docs/custom-sandbox-districts
- **Sign-up:** developer sign-up at https://www.clever.com/developer-signup.
- **Live districts** need Clever certification.

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/Clever/swagger-api/master/v3.0.yml (version 3.0.0)
