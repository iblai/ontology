# Schoology

Verified: sources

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

## Host support needed

Uses the host's two-legged OAuth 1.0a grant (`oauth1`, PLAINTEXT): the gateway makes the `Authorization` header on every call, with a fresh nonce and timestamp, from the consumer key and the secret in the server's env file.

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
