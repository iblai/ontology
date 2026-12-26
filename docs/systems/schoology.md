# How to connect ibl.ai to Schoology

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Schoology as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Schoology with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `get_me` | `GET /users/me` | Returns the user the API key belongs to. |
| `list_users` | `GET /users` | Lists the school's users, a page at a time; school_uids finds people by their student or staff number. |
| `get_user` | `GET /users/{id}` | Returns one user: names, email, role, grad year, and parents where permitted. |
| `list_user_grades` | `GET /users/{user_id}/grades` | Lists a user's grades in their active enrollments, by section and grading period. |
| `list_courses` | `GET /courses` | Lists the school's courses, a page at a time. |
| `get_course` | `GET /courses/{id}` | Returns one course: title, code, department and grade range. |
| `list_course_sections` | `GET /courses/{course_id}/sections` | Lists a course's sections, a page at a time. |
| `get_section` | `GET /sections/{section_id}` | Returns one course section: title, codes, grading periods and whether it is active. |
| `list_section_enrollments` | `GET /sections/{section_id}/enrollments` | Lists a section's enrollments: its students and admins (teachers), a page at a time. |
| `list_section_assignments` | `GET /sections/{section_id}/assignments` | Lists a section's assignments, ordered by type and due date. |
| `get_section_assignment` | `GET /sections/{section_id}/assignments/{id}` | Returns one assignment: title, description, due date and maximum points. |
| `list_section_grade_items` | `GET /sections/{section_id}/grade_items` | Lists everything in a section that can be graded, assignments and discussions alike. |
| `list_section_grades` | `GET /sections/{section_id}/grades` | Lists a section's grades, a page at a time; narrows to one assignment or one enrollment. |
| `list_section_attendance` | `GET /sections/{section_id}/attendance` | Lists a section's attendance records other than present; a day with records means everyone else was present. |
| `list_grading_periods` | `GET /gradingperiods` | Lists the school's grading periods. |

In a deployment each tool's name starts with the system's, e.g. `schoology_get_me`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

Two-legged OAuth 1.0a with the PLAINTEXT signature: the server signs every call itself from the consumer key and secret, with a fresh nonce and timestamp, and asks for no token; an agent never sees the key or the secret.

What to have ready: A consumer key and secret from an administrator's Integration page (the role needs the Access Schoology API permission); the host signs every request with two-legged OAuth 1.0a (PLAINTEXT), a fresh nonce and timestamp each time.

## What the customer provides

A consumer key and consumer secret for two-legged OAuth. Schoology's authentication page says: "Consumer keys for two-legged OAuth can be obtained by clicking on the Integration menu item on the left after logging in as an administrator", and only users whose role has the "Access Schoology API" permission can get one (https://developers.schoology.com/api-documentation/authentication/). The Design & Architecture page also points to https://www.schoology.com/api for generating credentials while signed in (https://developers.schoology.com/api-documentation/design-architecture/).

Use a key issued to a school administrator (or a dedicated API user with an administrator role), not a teacher's personal key: since 25 June 2025 a personal API key can no longer read other users' data and gets a 401, and an app that reads another school's data must be approved by Schoology (https://developers.schoology.com/api-documentation/important-api-authentication-update/). What the key can read follows that user's role permissions, for example "View user parents" for the `parents` field.

## How sign-in works

There is no token exchange. Every request carries an OAuth 1.0a `Authorization` header with a fresh nonce and timestamp. With the PLAINTEXT method Schoology recommends for two-legged calls over HTTPS, the signature is the consumer secret followed by `%26`, and `oauth_token` is an empty string:

```
GET https://api.schoology.com/v1/users/me
Accept: application/json
Authorization: OAuth realm="Schoology API",
  oauth_consumer_key="<key>",
  oauth_token="",
  oauth_nonce="<random, unique for this timestamp>",
  oauth_timestamp="<unix seconds now>",
  oauth_signature_method="PLAINTEXT",
  oauth_version="1.0",
  oauth_signature="<secret>%26"
```

The page states that "this header cannot be used more than once" and that timestamps must stay in sequence, so a fixed header saved once cannot work. HMAC-SHA1 is also accepted.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Schoology** tile.
2. Enter the address (`https://api.schoology.com/v1` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "schoology",
    "clientId": "…",
    "clientSecret": "${SCHOOLOGY_SECRET}"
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

- Paging: lists are paged with `start` and `limit` (the Assignments page calls them "the standard 'start' and 'limit' key pairs"; responses carry `links.self` and `links.next` with them). The Courses page documents `limit` up to 50 and `start_id` as a faster alternative to large `start` values.
- Assignments apply `start`/`limit` separately to non-final and final assignments, so `limit=2` returns up to 4.
- Attendance uses `start` and `end` as dates (YYYY-MM-DD), not paging, and omits PRESENT records: a day with any record means everyone else was present.
- `GET /users/{user_id}/grades`: the Grades page says `section_id` is required and a request without it returns 403; the User Grades page lists it as optional. Pass it when you can.
- The format of the answer follows the `Accept` header (Design & Architecture page). Whether the host's gateway sends `Accept: application/json` was not checked; if it sends none, Schoology may answer in XML. The OAuth 1 change above could set it in the same place.
- Schoology's documentation names no request rate limit.
- OAuth 1 access tokens for three-legged apps now expire after 90 days; two-legged consumer keys are not described as expiring.

## What was verified and how

All paths and parameters were read from Schoology's own REST API v1 reference pages, fetched on 2026-12-26:

- `GET /users`, `/users/{id}`, `/users/me` (building_id, role_ids, school_uids): https://developers.schoology.com/api-documentation/rest-api-v1/user/
- `GET /courses`, `/courses/{id}` (building_id, limit, start, start_id): https://developers.schoology.com/api-documentation/rest-api-v1/course/
- `GET /courses/{course_id}/sections` (include_past), `/sections/{id}`: https://developers.schoology.com/api-documentation/rest-api-v1/course-section/
- `GET /sections/{id}/enrollments` (uid, enrollment_status, type): https://developers.schoology.com/api-documentation/rest-api-v1/enrollment/ (realm `sections/{id}`)
- `GET /sections/{section_id}/assignments`, `/assignments/{id}`, `/grade_items` (with_attachments, limit): https://developers.schoology.com/api-documentation/rest-api-v1/assignment/
- `GET /sections/{section_id}/grades` (assignment_id, enrollment_id, timestamp): https://developers.schoology.com/api-documentation/rest-api-v1/grade/
- `GET /users/{user_id}/grades` (section_id, grading_period_ids, timestamp, include_all_enrollments): https://developers.schoology.com/api-documentation/rest-api-v1/user-grades/
- `GET /sections/{section_id}/attendance` (start, end, enrollment_id): https://developers.schoology.com/api-documentation/rest-api-v1/attendance/
- `GET /gradingperiods` (title, startswith): https://developers.schoology.com/api-documentation/rest-api-v1/grading-period/
- Base URL `https://api.schoology.com/v1`: every path on those pages is written in full with that host.
- An unauthenticated `GET https://api.schoology.com/v1/users/me` answered 401, which confirms the host and that a signature is required. No signed, live read was made.

## Not verified

- No call was signed, so the response shapes were taken from the documented examples only. The header the host makes is checked by unit tests only; it carries no `realm` (optional in RFC 5849, shown in Schoology's example) and the host sends no `Accept` header, and whether Schoology takes the header without `realm` was not tried.
- `start` and `limit` on `/users`, `/sections/{id}/enrollments`, `/courses/{id}/sections` and `/sections/{id}/grades` are inferred from those pages saying "paged" and from the `start=0&limit=20` links in their example responses, not from a parameter list on each page.
- The maximum `limit` outside courses (50) was not found.
- The "user sections" page (https://developers.schoology.com/api-documentation/rest-api-v1/user-info-sections/) has no path written on it, so a "sections a user is in" tool was left out.

## Free test access

Schoology's "Testing Your App" page says a developer gets "your own Schoology installation where you can create roles, users, courses, or groups like a regular Schoology administrator" (https://developers.schoology.com/app-platform/testing-your-app/); the page does not say how to request it. A free individual account can be registered at https://app.schoology.com/register.php, but since June 2025 a personal API key from such an account can read only its own data.

## Host support needed

Uses the host's two-legged OAuth 1.0a grant (`oauth1`, PLAINTEXT): the gateway makes the `Authorization` header on every call, with a fresh nonce and timestamp, from the consumer key and the secret in the server's env file.
