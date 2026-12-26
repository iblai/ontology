# How to connect ibl.ai to Google Classroom

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Google Classroom as 16 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Google Classroom with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_courses` | `GET /v1/courses` | Lists the courses this account may see, newest first: a teacher or student sees their own, a domain administrator every course in the domain. teacherId or studentId (a user id, an email or me, never both) narrows it; courseStates takes one of ACTIVE, ARCHIVED, PROVISIONED, DECLINED, SUSPENDED. |
| `get_course` | `GET /v1/courses/{id}` | Returns one course: name, section, courseState, ownerId and alternateLink; id is the course’s id or an alias. |
| `list_students` | `GET /v1/courses/{courseId}/students` | Lists a course’s students, each with a userId and a profile holding their name; a profile’s email comes back only if the refresh token was granted the classroom.profile.emails scope. |
| `list_teachers` | `GET /v1/courses/{courseId}/teachers` | Lists a course’s teachers, each with a userId and a profile holding their name; a profile’s email comes back only if the refresh token was granted the classroom.profile.emails scope. |
| `list_coursework` | `GET /v1/courses/{courseId}/courseWork` | Lists a course’s coursework, last updated first; only PUBLISHED items unless courseWorkStates is DRAFT or DELETED. orderBy takes updateTime or dueDate, each with asc or desc, e.g. dueDate asc. |
| `get_coursework` | `GET /v1/courses/{courseId}/courseWork/{id}` | Returns one piece of coursework: title, description, workType, state, dueDate and dueTime in UTC, and maxPoints. associatedWithDeveloper is true when it belongs to this OAuth client’s Cloud project, the only project Google lets edit it or grade and return its submissions. |
| `list_submissions` | `GET /v1/courses/{courseId}/courseWork/{courseWorkId}/studentSubmissions` | Lists the submissions to one piece of coursework, or to all of a course’s coursework when courseWorkId is -, each with its state, late flag and grades. userId (a user id, an email or me) narrows it to one student; states takes one of NEW, CREATED, TURNED_IN, RETURNED, RECLAIMED_BY_STUDENT; late takes LATE_ONLY or NOT_LATE_ONLY. |
| `get_submission` | `GET /v1/courses/{courseId}/courseWork/{courseWorkId}/studentSubmissions/{id}` | Returns one student submission: state, late, draftGrade and assignedGrade; draftGrade is seen only by the course’s teachers. |
| `list_announcements` | `GET /v1/courses/{courseId}/announcements` | Lists a course’s announcements, last updated first; only PUBLISHED ones unless announcementStates is DRAFT or DELETED. |
| `list_topics` | `GET /v1/courses/{courseId}/topics` | Lists a course’s topics, each a topicId and a name; coursework and materials name their topic by topicId. |
| `list_coursework_materials` | `GET /v1/courses/{courseId}/courseWorkMaterials` | Lists a course’s material posts, each with a title, a description and attached links, Drive files, videos or forms, last updated first; only PUBLISHED ones unless courseWorkMaterialStates is DRAFT or DELETED. |
| `list_guardians` | `GET /v1/userProfiles/{studentId}/guardians` | Lists a student’s guardians; studentId is a user id, an email or me. Guardians must be enabled for the domain, whoever asks; then a teacher reads the guardians of students in their own classes and a domain administrator any student’s, and studentId - (every student’s) is for administrators only. |
| `create_coursework` | `POST /v1/courses/{courseId}/courseWork` | Creates coursework, a draft unless state is PUBLISHED; title and workType are required, dueDate and dueTime are in UTC, and only this OAuth client’s Cloud project may later edit it or grade and return its submissions. Body: {"title", "workType": "ASSIGNMENT", "description", "state": "PUBLISHED", "maxPoints", "dueDate": {"year", "month", "day"}, "dueTime": {"hours", "minutes"}, "topicId", "materials": [{"link": {"url"}}]}. |
| `create_announcement` | `POST /v1/courses/{courseId}/announcements` | Posts an announcement in a course, a draft unless state is PUBLISHED. Body: {"text", "state": "PUBLISHED", "materials": [{"link": {"url"}}]}. |
| `grade_submission` | `PATCH /v1/courses/{courseId}/courseWork/{courseWorkId}/studentSubmissions/{id}` | Grades a submission as a teacher of the course, only on coursework this OAuth client’s Cloud project created (associatedWithDeveloper true). updateMask is draftGrade (seen only by teachers) or assignedGrade,draftGrade (the grade returned to the student), never assignedGrade alone. Body: {"draftGrade": 90, "assignedGrade": 90}. |
| `return_submission` | `POST /v1/courses/{courseId}/courseWork/{courseWorkId}/studentSubmissions/{id}:return` | Returns a turned-in submission to its student, as a teacher of the course and only on coursework this OAuth client’s Cloud project created (associatedWithDeveloper true). It does not copy draftGrade into assignedGrade, so set assignedGrade first. Body: {}. |

In a deployment each tool's name starts with the system's, e.g. `google_classroom_list_courses`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 with a refresh token the server keeps and renews; token address `https://oauth2.googleapis.com/token`; client details in the form body. The server signs in itself and renews the token; an agent never sees it.

What to have ready: A web OAuth client in your Google Cloud project with the Google Classroom API enabled, and a teacher’s or a Workspace for Education admin’s refresh token for these scopes under https://www.googleapis.com/auth/: classroom.courses.readonly, classroom.rosters.readonly, classroom.coursework.students, classroom.announcements, classroom.topics.readonly, classroom.courseworkmaterials.readonly, classroom.guardianlinks.students.readonly, classroom.profile.emails, for example from the OAuth 2.0 Playground; an External app left in Testing gets tokens that end after 7 days.

## What the customer provides

- **A Google Cloud project** with the Google Classroom API enabled, and an OAuth client of type "Web application".
- **A refresh token** from a teacher, or from a Workspace for Education admin, consented for the scopes the pick file's hint lists, e.g. with the OAuth 2.0 Playground set to use that client. The scopes sit under `https://www.googleapis.com/auth/`:
  - `classroom.courses.readonly`, `classroom.rosters.readonly`;
  - `classroom.coursework.students`, `classroom.announcements`;
  - `classroom.topics.readonly`, `classroom.courseworkmaterials.readonly`;
  - `classroom.guardianlinks.students.readonly`, `classroom.profile.emails`.
- **Account type.** Personal Gmail accounts can use Classroom. Behaviour specific to Workspace for Education needs an Education domain. Source: https://developers.google.com/workspace/classroom/guides/onboarding/prerequisites
- **Consent screen.**
  - Classroom scopes are Sensitive, so a consent screen used beyond testers needs Google's verification. Source: https://developers.google.com/workspace/classroom/add-ons/developer-guides/project-configuration
  - An internal app (Workspace users only) avoids that.

## How sign-in works

- **The token request:** OAuth 2.0 refresh-token grant at `https://oauth2.googleapis.com/token`, client ID and secret in the form body.
- **Getting a refresh token:** it is issued only with `access_type=offline`, and `prompt=consent` re-issues one. Access tokens last about an hour; read `expires_in`. Source: https://developers.google.com/identity/protocols/oauth2/web-server
- **Refresh-token limits:** Source: https://developers.google.com/identity/protocols/oauth2
  - **An External app left in Testing gets refresh tokens that end after 7 days.**
  - Each account keeps at most 100 refresh tokens per client.
  - A token dies after 6 months unused.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Google Classroom** tile.
2. Enter the address (`https://classroom.googleapis.com` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "google-classroom",
    "clientId": "…",
    "clientSecret": "${GOOGLE_CLASSROOM_SECRET}",
    "refreshToken": "${GOOGLE_CLASSROOM_REFRESH_TOKEN}"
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
  - `pageSize` and `pageToken`; follow `nextPageToken` until it is empty.
  - The server may return fewer items than asked.
  - Source: https://developers.google.com/workspace/classroom/reference/rest/v1/courses/list
- **Quotas:**
  - 4,000,000 queries a day per project, 3,000 a minute per client and 1,200 a minute per user.
  - Over the limit the API returns `RESOURCE_EXHAUSTED`; back off exponentially.
  - Source: https://developers.google.com/workspace/classroom/limits
- **Results are scoped.** Data is what the consenting user can see: a teacher's token sees that teacher's classes.
- **Guardians.** Guardian data needs a Workspace for Education domain with guardian access turned on.
- **The pick file also writes.** It holds four tools that change data: `create_coursework`, `create_announcement`, `grade_submission` and `return_submission`. This is why two of the scopes are not read-only.
- **Premium features** need Plus licences: rubrics, grading periods, student groups. Source: https://developers.google.com/workspace/classroom/guides/manage-student-groups

## What was verified and how

- **Built from Google's Discovery document**, the source the pick file names: https://classroom.googleapis.com/$discovery/rest?version=v1.
- **No live read was made this round.**

## Not verified

- **No live call.** Not tested against a real Classroom account.
- **Refresh tokens:** whether a refresh ever returns a new refresh token for this client.

## Free test access

- **Personal account:** a personal Google account can create classes at classroom.google.com and consent to the scopes. A free Google Cloud project is enough for the client.
- **Education domain:** a Workspace for Education demo domain covers education-only behaviour, as a trial (prerequisites page above).

## Vendor documents the tools were cut from

- https://classroom.googleapis.com/$discovery/rest?version=v1 (version 20261122)
