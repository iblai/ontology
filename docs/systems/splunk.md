# How to connect ibl.ai to Splunk

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Splunk as 13 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Splunk with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `get_current_user` | `GET /services/authentication/current-context?output_mode=json` | Returns the token's user, roles and capabilities; a check that the sign-in works. |
| `get_server_info` | `GET /services/server/info?output_mode=json` | Returns the Splunk instance's version, build, server name, roles and license state. |
| `list_indexes` | `GET /services/data/indexes?output_mode=json` | Lists the indexes the user may see, with each one's event count, size and earliest and latest event time. |
| `run_search` | `POST /services/search/jobs?exec_mode=oneshot&output_mode=json` | Runs an SPL search and returns its results in the same call (exec_mode=oneshot); search must start with search or a generating command, e.g. search index=main error \| stats count by host. |
| `create_search_job` | `POST /services/search/jobs?output_mode=json` | Starts an SPL search as a background job and returns its sid; poll get_search_job until dispatchState is DONE, then read get_job_results. For long or large searches. |
| `list_search_jobs` | `GET /services/search/jobs?output_mode=json` | Lists the current search jobs with their sid, search, state (dispatchState), progress and result counts. |
| `get_search_job` | `GET /services/search/jobs/{search_id}?output_mode=json` | Returns one search job's state (dispatchState: QUEUED, RUNNING, DONE, FAILED and others), progress, event and result counts and any messages. |
| `get_job_results` | `GET /services/search/v2/jobs/{search_id}/results?output_mode=json` | Returns a finished job's results, the table after every command in the search has run, a page at a time. |
| `get_job_events` | `GET /services/search/v2/jobs/{search_id}/events?output_mode=json` | Returns the raw events a job matched, before transforming commands, a page at a time. |
| `list_saved_searches` | `GET /services/saved/searches?output_mode=json` | Lists saved searches, reports and alerts with their SPL, schedule, alert conditions and actions. |
| `get_saved_search` | `GET /services/saved/searches/{name}?output_mode=json` | Returns one saved search, report or alert: its SPL, schedule, time range, alert conditions and actions. |
| `get_saved_search_history` | `GET /services/saved/searches/{name}/history?output_mode=json` | Lists the search jobs a saved search has run, each with its sid for get_job_results. |
| `list_fired_alerts` | `GET /services/alerts/fired_alerts?output_mode=json` | Lists the alerts that have fired, grouped by alert, with each one's count of triggered instances. |

In a deployment each tool's name starts with the system's, e.g. `splunk_get_current_user`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: Your Splunk management address (port 8089; on Splunk Cloud Platform, https://<stack>.splunkcloud.com:8089 once REST access is allowed for your IPs) and an authentication token from Settings > Tokens, for a user whose role may search only the indexes the agent should read.

## What the customer provides

- **The management address**, port 8089: `https://splunk.example.com:8089` for Splunk Enterprise; on Splunk Cloud Platform `https://<stack>.splunkcloud.com:8089`, which answers only once REST API access has been enabled for the calling IP addresses (a Splunk Cloud administrative step; its exact current procedure was not read).
- **An authentication token.** In Splunk Web: **Settings > Tokens > New Token**, choose the user, an audience and an expiration, and copy the token (Cisco/Splunk support article: https://www.cisco.com/c/en/us/support/docs/observability/splunk-platform/splunk-cloud/3/SPLK048878-make-rest-api-calls-with-authentication-tokens-in.html ). Token authentication must be enabled and needs Splunk Enterprise 7.3 or later. The token's user should hold a role that may search only the indexes the agent should read. Reference: https://docs.splunk.com/Documentation/Splunk/9.4.1/Security/UseAuthTokens

## How sign-in works

One fixed header, which the host supports: `Authorization: Bearer <token>`. Splunk also takes `Authorization: Splunk <session key>` for session keys from a username/password login; the definition does not use that, since a session key expires and needs a password to renew. Using `Bearer` with a session key, or the reverse, answers 401 (Cisco troubleshooting article).

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Splunk** tile.
2. Enter the address, of the shape `https://splunk.example.com:8089` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "splunk",
    "baseUrl": "https://splunk.example.com:8089",
    "key": "${SPLUNK_KEY}"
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

- **JSON output.** Splunk answers XML (Atom) unless told otherwise; every tool sends `output_mode=json` as a fixed value.
- **Running a search is a POST, and Splunk reads POST parameters as a form.** `run_search` (`exec_mode=oneshot`, results in the same call) and `create_search_job` (`exec_mode` left to its default, `normal`: returns a `sid`) post to `/services/search/jobs`. The host sends the agent's parameters (`search`, `earliest_time`, `latest_time`, `max_count`) and the fixed ones in the **query string**, and any body as JSON. Splunk's reference documents these as POST request parameters and shows them sent as form data (`curl -d search=...`). That splunkd reads them from the query string on a POST was **not verified**; see "Not verified" and "Host support needed".
- **The v2 export endpoint takes no GET.** `search/v2/jobs/export` is POST-only ("The GET operation is not available in the v2 iteration of this endpoint"), and the v1 `search/jobs/export` is deprecated, so the definition does not use export. `GET search/v2/jobs/{search_id}/results` does not take the `search` parameter either.
- **SPL.** A search must begin with `search` or a generating command (`| tstats …`, `| inputlookup …`); `earliest_time` and `latest_time` take relative times such as `-24h` or `-7d@d`.
- **Jobs.** For long searches: `create_search_job`, then `get_search_job` until `dispatchState` is `DONE`, then `get_job_results` (100 results by default; `count=0` for all) and `offset` to page.
- **Pagination and filtering** (`count`, `offset`, `search`, `sort_key`, `sort_dir`) are Splunk's common parameters for list endpoints ("Pagination and filtering parameters can be used with this method" on each list endpoint's reference).
- **Namespaces.** Saved searches are read through `/services/...`, which sees objects shared to the user; private objects in another user's or app's namespace sit under `/servicesNS/{user}/{app}/...`, not covered here.
- **Certificates.** Splunk Enterprise often serves 8089 with a self-signed certificate; the host's handling of that was not checked.

## What was verified and how

- **No OpenAPI document.** Every tool is an `extra` checked against Splunk's REST API reference:
  - Search endpoints (search/jobs GET and POST with `exec_mode` blocking|oneshot|normal and `max_count` default 10000, search/jobs/{search_id}, search/v2/jobs/{search_id}/results and /events with their parameters, saved/searches, saved/searches/{name}, saved/searches/{name}/history, alerts/fired_alerts, the v2 export note): https://help.splunk.com/en/splunk-cloud-platform/leverage-rest-apis/rest-api-reference/9.3.2411/search-endpoints/search-endpoint-descriptions
  - authentication/current-context (Access endpoints): https://help.splunk.com/en/splunk-cloud-platform/leverage-rest-apis/rest-api-reference/9.3.2411/access-endpoints/access-endpoint-descriptions
  - server/info and data/indexes in the endpoint list: https://help.splunk.com/en/splunk-enterprise/rest-api-reference/10.0/introduction/endpoints-reference-list and the introspection page https://help.splunk.com/en/splunk-enterprise/leverage-rest-apis/rest-api-reference/10.9/introspection-endpoints/introspection-endpoint-descriptions
- `node scripts/library.mjs splunk --check` passes.
- **No live read was made.** Splunk has no public instance; 0 of 13 tools were called.

## Not verified

- **Every tool against a running Splunk.** In particular, whether `run_search` and `create_search_job` work with their parameters in the query string of a POST rather than a form body. If splunkd ignores them, both tools fail and only the GET tools (reading existing jobs, saved searches and their history, indexes, fired alerts) are usable.
- That `GET /services/authentication/current-context` answers with a token (the reference shows its POST for session keys and lists GET for the current user).
- Splunk Cloud's steps to open port 8089.

## Free test access

Splunk Enterprise has a free trial download and Splunk Cloud Platform a free trial, both from https://www.splunk.com/en_us/download.html (needs a splunk.com account; terms not checked). The official `splunk/splunk` container image runs locally once its license is accepted; it was not run for this definition.

## Host support needed

**Form-encoded POST bodies** (`application/x-www-form-urlencoded`), so that `search`, `exec_mode` and the time range reach splunkd the way its reference sends them. Needed only if a live test shows splunkd ignores query-string parameters on POST.
