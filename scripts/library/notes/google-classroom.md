# Google Classroom

Verified: sources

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
