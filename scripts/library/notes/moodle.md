# Moodle

Verified: live-all

## What the customer provides

The address of their Moodle site (for example `https://moodle.school.edu`) and a web-service token. A site administrator issues the token. Moodle walks through the steps on Site administration > Server > Web services > Overview ("Allow an external system to control Moodle"):

1. Site administration > General > Advanced features: turn on "Enable web services".
2. Site administration > Server > Web services > Manage protocols: enable REST, and only REST.
3. Create a dedicated web-services user, and give it a system role that allows `webservice/rest:use` plus the read capabilities the functions need (for example `moodle/user:viewalldetails` for `core_user_search_identity`, `gradereport/user:view` for the grade report, `moodle/course:view` or an enrolment in the courses to be read).
4. Site administration > Server > Web services > External services: add a service, mark it "Authorised users only", and add the 13 functions listed below.
5. Add the web-services user as an authorised user of that service.
6. Site administration > Server > Web services > Manage tokens: create a token for that user on that service.

Moodle's user guide for this is https://docs.moodle.org/en/Using_web_services (docs.moodle.org refused automated fetches with a 403, so the steps above were taken from Moodle's own source: the setup strings in `public/lang/en/webservice.php` and the menu in `public/admin/settings/server.php`, see below).

Functions to add to the service: `core_webservice_get_site_info`, `core_user_search_identity`, `core_course_get_courses_by_field`, `core_course_search_courses`, `core_course_get_contents`, `core_course_get_course_module`, `core_enrol_get_users_courses`, `core_enrol_get_enrolled_users`, `core_group_get_course_groups`, `gradereport_user_get_grade_items`, `gradereport_overview_get_course_grades`, `mod_assign_get_submission_status`, `core_completion_get_activities_completion_status`.

## How sign-in works

There is no sign-in exchange. Every call goes to one address and carries the token and the function's name as parameters:

```
GET https://moodle.school.edu/webservice/rest/server.php?wstoken=<token>&wsfunction=core_course_get_contents&moodlewsrestformat=json&courseid=42
```

The REST server reads `wstoken`, `wsfunction` and `moodlewsrestformat` from the merged GET and POST parameters (`array_merge($_GET, $_POST)` in `webservice_rest_server::parse_request`). It reads no header, so a token cannot be sent as `Authorization: Bearer`.

## How the pick file represents it

Every tool has the same method and path, `GET /webservice/rest/server.php`; what tells them apart is `wsfunction`. Each tool carries `wsfunction` and `moodlewsrestformat=json` in its `fixed` query values, which the server sends on every call and an agent never sees or sets.

Only functions whose useful parameters are plain values were chosen. Moodle passes lists as `name[0]=…` (for example `mod_assign_get_assignments` takes `courseids[0]`), and a query name with brackets is not a name the host accepts.

`auth` is `{ "query": "wstoken=" }`: the server appends the token to each request's query string from its own env file. The token is never a tool parameter.

## Host support needed

Uses the host's query-parameter key (`auth: { "query": "wstoken" }`, kept in the server's env file) and per-endpoint fixed query values (`fixed`: `wsfunction` and `moodlewsrestformat=json`); bracketed list names such as `courseids[0]` are still not taken.

## Quirks

- Errors come back as HTTP 200 with a JSON body `{"exception": …, "errorcode": …, "message": …}`, not as an HTTP error status.
- Without `moodlewsrestformat=json` the answer is XML.
- A token only reaches the functions added to its external service; `core_webservice_get_site_info` lists them in `functions`.
- Paging is per function: `core_course_search_courses` has `page` and `perpage`; most others return everything at once.
- `mod_assign_get_submission_status` takes the assignment's instance ID (`modules[].instance` in `core_course_get_contents`), not its course-module ID.
- No rate limit is built into Moodle's web services; a host's web server may add one.
- Since Moodle 5.1 the code lives under `public/` in the repository; paths below point there.

## What was verified and how

- Token, function and format are read only from GET/POST parameters, never a header: `public/webservice/rest/locallib.php`, https://github.com/moodle/moodle/blob/main/public/webservice/rest/locallib.php (lines around `parse_request`).
- Each function's class and method: `public/lib/db/services.php`, https://github.com/moodle/moodle/blob/main/public/lib/db/services.php, plus `public/grade/report/user/db/services.php`, `public/grade/report/overview/db/services.php`, `public/mod/assign/db/services.php`.
- Each parameter's name, type and default, read from the `*_parameters()` method in: `public/course/externallib.php` (get_courses_by_field: field, value; search_courses: criterianame, criteriavalue, page, perpage, limittoenrolled; get_course_contents: courseid; get_course_module: cmid), `public/enrol/externallib.php` (get_users_courses: userid, returnusercount; get_enrolled_users: courseid), `public/group/externallib.php` (get_course_groups: courseid), `public/completion/classes/external.php` (courseid, userid), `public/grade/report/user/classes/external/user.php` (get_grade_items: courseid, userid, groupid), `public/grade/report/overview/classes/external.php` (userid), `public/mod/assign/externallib.php` (get_submission_status: assignid, userid), `public/user/classes/external/search_identity.php` (query).
- Admin menu labels: `public/admin/settings/server.php` and `public/lang/en/webservice.php`, `public/lang/en/admin.php`.
- A live, authenticated read on 2026-12-26 against a local Moodle 4.5.17 (Build 20261207) in Docker, with a read-only web-service token, through the host's own save, runtime config and gateway (`lib/library/moodle.e2e.test.ts`, opt-in with `MOODLE_WS_TOKEN`): all 13 tools answered JSON with no `errorcode`, once `core_completion_get_activities_completion_status` was added to the site's external service, and no tool listed `wstoken`, `wsfunction` or `moodlewsrestformat` as a parameter. The token was found in the env file and in no other file the host wrote.
- One live, unauthenticated request was made to the public demo: `GET https://sandbox.moodledemo.net/webservice/rest/server.php?wsfunction=core_webservice_get_site_info&moodlewsrestformat=json` answered `{"errorcode":"invalidtoken","message":"Invalid token - token not found"}`, which confirms the endpoint and the JSON error shape.

## Not verified

- `core_completion_get_activities_completion_status` was not called on a site whose service holds it; the other twelve answers were seen only on a small test site (course 2, one student, one assignment), so their shapes with real data at scale were not.
- The source read is Moodle's `main` branch (5.3 era). The functions exist from Moodle 3.2 or earlier, except `core_user_search_identity`, which is newer (around 3.11/4.0); an older site may lack it.
- The exact capabilities each function needs beyond those named in `services.php`.

## Free test access

- The public sandbox https://sandbox.moodledemo.net/ (Moodle 5.3 at the time of writing) is a shared demo site whose demo sign-ins are printed on its own login page; they were not used here. How often it is reset was not confirmed.
- Self-host: Moodle's own Docker setup, https://github.com/moodlehq/moodle-docker, runs a full site locally where web services can be enabled and a token issued.
