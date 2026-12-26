# How to connect ibl.ai to Canvas LMS

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Canvas LMS as 16 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Canvas LMS with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_courses` | `GET /api/v1/courses` | Lists the courses the token’s user is enrolled in. |
| `get_course` | `GET /api/v1/courses/{id}` | Returns one course. |
| `list_course_users` | `GET /api/v1/courses/{course_id}/users` | Lists the people in a course: students, teachers, TAs and observers. |
| `list_enrollments` | `GET /api/v1/courses/{course_id}/enrollments` | Lists a course’s enrollments, with each one’s grades. |
| `list_assignments` | `GET /api/v1/courses/{course_id}/assignments` | Lists a course’s assignments with due dates and points. |
| `get_assignment` | `GET /api/v1/courses/{course_id}/assignments/{id}` | Returns one assignment. |
| `list_submissions` | `GET /api/v1/courses/{course_id}/assignments/{assignment_id}/submissions` | Lists the submissions to one assignment, with scores and grades. |
| `list_student_submissions` | `GET /api/v1/courses/{course_id}/students/submissions` | Lists submissions across assignments, for chosen students or all of them. |
| `list_missing_submissions` | `GET /api/v1/users/{user_id}/missing_submissions` | Lists the past-due assignments a student has not submitted. |
| `list_conversations` | `GET /api/v1/conversations` | Lists the inbox conversations of the token’s user, newest first. |
| `get_user_profile` | `GET /api/v1/users/{user_id}/profile` | Returns a user’s profile. |
| `create_assignment` | `POST /api/v1/courses/{course_id}/assignments` | Creates an assignment. Body: {"assignment": {"name", "points_possible", "due_at", "submission_types", "published"}}. |
| `update_assignment` | `PUT /api/v1/courses/{course_id}/assignments/{id}` | Edits an assignment. Body: {"assignment": {the fields to change}}. |
| `grade_submission` | `PUT /api/v1/courses/{course_id}/assignments/{assignment_id}/submissions/{user_id}` | Grades or comments on a student’s submission; the student sees both. Body: {"submission": {"posted_grade"}, "comment": {"text_comment"}}. |
| `enroll_user` | `POST /api/v1/courses/{course_id}/enrollments` | Enrolls a user in a course. Body: {"enrollment": {"user_id", "type": "StudentEnrollment", "enrollment_state": "active"}}. |
| `send_message` | `POST /api/v1/conversations` | Sends an inbox message. Body: {"recipients": [user ids], "subject", "body"}. |

In a deployment each tool's name starts with the system's, e.g. `canvas_list_courses`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: An access token from your Canvas profile: Account, Settings, New access token.

## What the customer provides

- **The school's Canvas address**, e.g. `https://school.instructure.com`.
- **A personal access token**, made like this:
  1. In Canvas, go to Account > Settings.
  2. Under "Approved Integrations", click "+ New Access Token".
  3. Give it a purpose and an expiry, then generate it.
  4. Copy the token at once: Canvas shows it a single time.
  - Instructure calls these tokens "password equivalent". Source: https://canvas.instructure.com/doc/api/file.oauth.html
- **Which account makes it matters.** The token carries the access of the user who made it. An account with an admin role, or one dedicated to the integration, sees the whole sub-account; a teacher's token sees only their own courses.
- **Canvas policy limits this setup.** Canvas's API policy says an app used by many people must use OAuth, not ask each user to paste a token (same page). One integration account holding one token is the case this setup covers.

## How sign-in works

- **A fixed header:** `Authorization: Bearer <token>`.
- **No refresh.** The token lasts until it expires or is deleted.
- **Expiry rules are tightening.** Instructure's community notes say a purpose is now required, instructor tokens default to 90 days, student tokens must expire, and existing user tokens for non-admin roles expired on 2026-07-18. These notes come from search summaries of https://community.instructure.com/en/en/kb/articles/662901-how-do-i-manage-api-access-tokens-in-my-user-account; the page did not render for me.
- **User tokens are being phased out.** Instructure plans to "move beyond user-generated access tokens" toward API keys in Canvas Apps, with early 2027 targeted: https://community.instructure.com/en/instructure/discussion/667667/security-first-api-access-our-plans-to-move-beyond-user-generated-access-tokens
- **Plan for renewal.** Expect to renew the token, and watch for the change to Canvas Apps keys.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Canvas LMS** tile.
2. Enter the address, of the shape `https://school.instructure.com` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "canvas",
    "baseUrl": "https://school.instructure.com",
    "key": "${CANVAS_KEY}"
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

- **Pagination:**
  - Default page size is 10; raise it with `per_page`.
  - The maximum is unspecified.
  - Always follow the `Link` header (`next`, `prev`, `first`, `last`) as opaque URLs; `last` may be absent.
  - Source: https://canvas.instructure.com/doc/api/file.pagination.html
- **Throttling:**
  - Each response carries `X-Request-Cost`.
  - `X-Rate-Limit-Remaining` appears when throttling applies, and a throttled request gets 429.
  - The quota is per token, and parallel requests pay a pre-flight penalty.
  - Source: https://canvas.instructure.com/doc/api/file.throttling.html
- **The pick file also writes.** It holds five tools that change data: `create_assignment`, `update_assignment`, `grade_submission`, `enroll_user` and `send_message`. A token from an account without those permissions makes them fail; the read tools still work.

## What was verified and how

- **Built from Instructure's own OpenAPI document**, the source the pick file names: https://instructure.instructure.com/doc/openapi/canvas.openapi.yaml.
- **No live read was made this round.**

## Not verified

- **No live call.** Response shapes and permissions were not checked against a real Canvas instance.
- **Token rules.** The current default and maximum token lifetimes come from community search summaries, not a page I could read.

## Free test access

- **Canvas Lite:** a free sign-up at https://www.instructure.com/try-canvas (it replaced Free-for-Teacher), logged in at canvaslite.instructure.com. A teacher account can make a token for its own courses.
- **Self-hosted:** open-source Canvas, AGPLv3: https://github.com/instructure/canvas-lms

## Vendor documents the tools were cut from

- https://instructure.instructure.com/doc/openapi/canvas.openapi.yaml (version 1.0.0)
