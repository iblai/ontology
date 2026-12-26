# How to connect ibl.ai to PagerDuty

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves PagerDuty as 16 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read PagerDuty with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_incidents` | `GET /incidents` | Lists incidents created in a window: the last month by default, since and until for another (six months at most), date_range=all for every incident; incident_key finds one by its de-duplication key; sort_by e.g. created_at:desc. |
| `get_incident` | `GET /incidents/{id}` | Returns one incident: title, status, urgency, priority, service, escalation policy, assignees and when it was triggered, acknowledged or resolved. |
| `list_incident_alerts` | `GET /incidents/{id}/alerts` | Lists the alerts grouped into an incident, each with its status, severity and the event details that raised it. |
| `list_incident_log_entries` | `GET /incidents/{id}/log_entries` | Lists an incident's timeline: triggers, notifications, acknowledgements, escalations, reassignments, notes and resolution, each with who and when. |
| `list_incident_notes` | `GET /incidents/{id}/notes` | Lists the notes responders have added to an incident, with who wrote each and when. |
| `get_related_incidents` | `GET /incidents/{id}/related_incidents` | Returns the 20 most recent incidents related to this one that affect other responders and services (Event Intelligence package or Digital Operations plan only). |
| `get_past_incidents` | `GET /incidents/{id}/past_incidents` | Returns incidents of the past six months on the same service with similar metadata, five by default, each with a similarity score (Event Intelligence package or Digital Operations plan only). |
| `list_services` | `GET /services` | Lists services with their status, escalation policy and teams; query matches names. |
| `get_service` | `GET /services/{id}` | Returns one service: status, escalation policy, urgency rules, integrations and the time of its last incident. |
| `list_oncalls` | `GET /oncalls` | Lists the on-call entries overlapping since to until (now by default), each a user on an escalation policy level; earliest=true keeps only the earliest per policy, level and user, i.e. who is on call next. |
| `list_schedules` | `GET /schedules` | Lists on-call schedules; query matches names. |
| `get_schedule` | `GET /schedules/{id}` | Returns one schedule with its time zone, layers and users, and each layer's entries between since and until. |
| `list_schedule_users` | `GET /schedules/{id}/users` | Lists the users on call in a schedule between since and until. |
| `list_escalation_policies` | `GET /escalation_policies` | Lists escalation policies with their rules, targets and the services they cover; query matches names. |
| `list_users` | `GET /users` | Lists users with their role, email, time zone and teams; query matches names and emails. |
| `list_teams` | `GET /teams` | Lists teams; query matches names. |

In a deployment each tool's name starts with the system's, e.g. `pagerduty_list_incidents`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: Token token=<key>`.

What to have ready: A read-only general access REST API key, made by an account admin under Integrations > Developer Tools > API Access Keys with Read-only API Key ticked.

## What the customer provides

A **read-only general access REST API key**. An account admin or the account owner goes to **Integrations > Developer Tools > API Access Keys**, clicks **Create New API Key**, enters a description, ticks **Read-only API Key** (which limits the key to GET calls), clicks **Create Key** and copies it at once: it is shown in full only once. Source: https://docs.pagerduty.com/account-admin/api-access-keys

A user API token (User Icon > My Profile > User Settings > API Access > Create API User Token) also works; it can do what that user can, with Advanced Permissions limiting it to the user's own permissions (same page).

## How sign-in works

One fixed header, which the host supports: `Authorization: Token token=<key>`. PagerDuty says the format must be followed exactly or the call answers 401. Source: https://docs.pagerduty.com/developer/authentication . Unauthenticated calls to `/incidents` and `/oncalls` answered 401 during testing.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **PagerDuty** tile.
2. Enter the address (`https://api.pagerduty.com` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "pagerduty",
    "key": "${PAGERDUTY_KEY}"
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

- **Read-only by choice.** The definition has no writes. Adding a note (`POST /incidents/{id}/notes`) and acknowledging (`PUT /incidents/{id}`) both require a `From` header holding a PagerDuty user's email, marked required in the vendor's OpenAPI document; the host sends no such header, so those tools were left out (see "Host support needed").
- **Array filters are missing.** PagerDuty's filters by status, service, team, user and urgency are `statuses[]`, `service_ids[]`, `team_ids[]`, `user_ids[]`, `urgencies[]`, and `include[]` adds related objects. The host's parameter-name rule rejects `[]`, so the library's parser drops them and no tool takes them. `list_incidents` therefore cannot ask for only open incidents; it lists a time window (the last month by default, six months at most, `date_range=all` for all) and the agent reads `status` in the results.
- **Accept header.** The OpenAPI document marks `Accept: application/vnd.pagerduty+json;version=2` as required, as the versioning header; the authentication page does not say it is required and only shows it in an example. The host sends no such header; whether calls succeed without it was not tested with a key.
- **Paging.** `limit` and `offset`, with `more` in the answer telling whether records remain; `total` is null unless `total=true` is sent (OpenAPI `Pagination` schema and `total` parameter). Default and maximum page sizes are not stated in the document.
- **Add-ons.** `get_related_incidents` and `get_past_incidents` work only with the Event Intelligence package or Digital Operations plan (vendor OpenAPI descriptions).
- **Rate limits:** PagerDuty publishes them at https://docs.pagerduty.com/developer/rest-api-rate-limits (not read); `/oncalls` has its own operation-specific limits per the OpenAPI description.
- **Region:** the OpenAPI document names one server, https://api.pagerduty.com. EU-hosted accounts were not looked into.

## What was verified and how

- **Source:** all 16 tools are cut from the vendor's own OpenAPI 3 document, https://raw.githubusercontent.com/PagerDuty/api-schema/main/reference/REST/openapiv3.json (info.version 2.0.0). Each `says` was checked against that operation's description and parameter descriptions (e.g. since/until defaults, earliest, sort_by values).
- `node scripts/library.mjs pagerduty --check` passes.
- **Live:** no call with data was possible without a key. `GET https://api.pagerduty.com/incidents` and `/oncalls` answered 401 without credentials, confirming the host and that the paths require the key. 0 of 16 tools returned data.

## Not verified

- Every tool's response with a real key.
- Whether the API answers without the `Accept` versioning header.
- Whether PagerDuty accepts array filters without brackets (e.g. `statuses=triggered`); not tried.

## Free test access

PagerDuty offers a free trial and a free plan from https://www.pagerduty.com/sign-up/ ; their current terms, and whether the free plan includes REST API keys, were not checked.

## Host support needed

1. **Query names ending in `[]`** (`statuses[]`, `service_ids[]`, `team_ids[]`, `user_ids[]`, `urgencies[]`, `include[]`), repeated once per value. Without them incidents cannot be filtered to open ones or to a service.
2. **A second fixed header beside a header key** (today only OAuth carries one): `From: <user email>` for notes and acknowledgements, and optionally `Accept: application/vnd.pagerduty+json;version=2`.

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/PagerDuty/api-schema/main/reference/REST/openapiv3.json (version 2.0.0)
