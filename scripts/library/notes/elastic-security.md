# Elastic Security (Kibana API)

Verified: sources

## What the customer provides

- **The Kibana address** of the deployment, e.g. `https://my-deployment.kb.us-east-1.aws.elastic.cloud` on Elastic Cloud, or a self-managed Kibana. For a Kibana space other than Default, the address ends in `/s/<space-id>`: Elastic's reference gives every operation as `/s/{space_id}/api/...` for non-default spaces.
- **An API key**, created in Kibana under Stack Management > API keys (or with Elasticsearch's create-API-key API), for a user or with role descriptors that can read Security: detection rules and alerts, Cases, exception lists, and Elastic Defend endpoint metadata if `list_endpoints` is wanted; `add_case_comment` needs write access to Cases. The customer enters the **encoded** key, the base64 value Kibana shows once.
- Elastic's exact privilege names per operation were not read; the hint describes the access in general terms.

## How sign-in works

- One header: `Authorization: ApiKey <encoded key>`. Elastic's Kibana API authentication page: "You must create an API key and use the encoded value in the request header. For example: Authorization: ApiKey base64AccessApiKey" (https://www.elastic.co/docs/api/doc/kibana/authentication). The OpenAPI document lists `apiKeyAuth` and `basicAuth`. The host supports the header exactly.

## Quirks

- **kbn-xsrf on POST.** Kibana refuses a POST without a `kbn-xsrf` (or `kbn-version`) header with 400 "Request must contain a kbn-xsrf header." (Kibana's own source, `src/core/packages/http/server-internal/src/lifecycle_handlers.ts`, `createXsrfPostAuthHandler`, which checks only that the header is present; the document's introduction: "Write operations (POST, PUT, DELETE) require the kbn-xsrf: true header"). The two POST tools, `search_alerts` and `add_case_comment`, send the fixed header `kbn-xsrf: true`, so they do not depend on a deployment exempting API keys. The other 12 tools are GETs, which Kibana does not check.
- **search_alerts** is a POST that only reads (in `ask`); its body is an Elasticsearch query with `query`, `aggs`, `size`, `sort`, `fields`, `_source`, `runtime_mappings` and `track_total_hits`. It searches the space's alert index, so it is the "search" for this system.
- **Rule filters** use `alert.attributes.<field>:<value>` on name, enabled, tags, createdBy, interval or updatedBy (from the parameter's description).
- **list_endpoints** requires `hostStatuses`; the document defines it as an array, and the host sends one value per call.
- **Case owner.** Cases belong to an application: `securitySolution`, `observability` or `cases`. `find_cases` takes `owner=securitySolution`; `add_case_comment`'s body must name the case's owner.
- **Array filters** (`status` aside, also `tags`, `assignees`, `severity`) take one value per call through the host.
- **Version.** The source is the `9.5` branch's document. All 14 operations are also in the `8.19` branch's document, with the same paths and these query parameters, checked with `--list` against https://raw.githubusercontent.com/elastic/kibana/8.19/oas_docs/output/kibana.yaml (8.19 also has an `includeComments` option on `get_case`, not used).

## What was verified and how

- **All 14 operations, paths and query parameters** come from Elastic's own Kibana OpenAPI document in its repository, https://raw.githubusercontent.com/elastic/kibana/9.5/oas_docs/output/kibana.yaml, filtered with the builder. Descriptions were checked against each operation's description, parameters and response schema there (e.g. `Cases_alert_response_properties` has `id`, `index`, `attached_at`; `Cases_sortField` defaults to `createdAt` and `Cases_sort_order` to `desc`; `Security_Endpoint_Management_API_HostStatuses` lists healthy, offline, updating, inactive, unenrolled; the `add_case_comment` body is `Cases_add_user_comment_request_properties` with required `type`, `comment`, `owner`).
- The `search_alerts` example body follows the document's own example for `SearchAlerts`.
- `node scripts/library.mjs elastic-security --check` passes with 14 endpoints.
- **No live call.** Every customer has a different Kibana address, and Elastic has no public unauthenticated Kibana to call. No call returned data.

## Not verified

- Any response body or call with a key.
- That the POST tools are accepted with `kbn-xsrf: true` on a live deployment (read from Kibana's source, not called).
- The privilege names needed for each tool.
- That a single value for an array-typed query parameter (`hostStatuses`, `tags`, `assignees`) is accepted as sent.

## Free test access

Elastic offers a 14-day free trial of Elastic Cloud, including Security, per https://www.elastic.co/cloud/cloud-trial-overview ("Start your free 14-day trial"). Nothing was signed up for.

## Host support needed

None. The fixed `kbn-xsrf: true` header on the two POST tools is a plain value the host sends.
