# Technolutions Slate and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**Technolutions Slate has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

Slate has no tile because it has no fixed endpoints to put on one: each school builds its own from queries. Add it from **Systems**, **HTTP API** by hand, with one tool per endpoint the school built: `GET /manage/service/api/{api_key}/{endpoint_key}` on the school's Slate address, signed with the header `Authorization: Bearer <grantee token>`.

## What the customer provides

Slate has no fixed set of REST endpoints. Every endpoint an outside system may call is one the institution's Slate team builds from a query, so the customer hands over the names of the endpoints their team built.

Through the Slate Configurable API (https://knowledge.technolutions.net/docs/slate-configurable-api), which needs the Administrator (All Access) role:

1. Database, Slate Configurable API, New API: enter a key (part of the URL) and a name.
2. New Endpoint: a lowercase key, a name, a query base (Person, Application, Gift and so on; it cannot be changed later), then the exports and filters that decide what the endpoint returns. Keep each endpoint to the fields the agent needs.
3. Edit Permissions, Add Grantee: Active, Type "User Token", a name, optionally Allowed Networks (the host's public IP addresses), Permissions "Access API". Copy the token.
4. Hand over: the Slate database's address, the token, and the API key and endpoint keys.

## How sign-in works

One fixed header, which the host supports:

```
GET https://slate.school.edu/manage/service/api/<api key>/<endpoint key>
Authorization: Bearer <grantee token>
```

## Quirks

- An endpoint can declare custom parameters (`<param id="person" type="uniqueidentifier" />`) that filter it, passed as `?person=<guid>`. They differ per endpoint, so the generic tool carries no query parameters. An endpoint with parameters is better added by hand in the console's HTTP API form as its own tool, path `/manage/service/api/<api key>/<endpoint key>` with its parameters, or copied from the endpoint's Documentation page in Slate.
- The List operation returns a JSON array, `[]` when nothing matches. No paging is documented for Configurable API endpoints.
- Slate's older query web services (`/manage/query/process?id=<query id>&h=<token>&output=json`, https://knowledge.technolutions.net/docs/custom-rest-web-services-from-queries and https://knowledge.technolutions.net/docs/exporting-data-with-web-services) put the token in the `h` query parameter. A tool would have to hand that token to the agent as a parameter, so this definition does not use them. Their documented limit is 300 requests and 300 seconds of processing per database in any 5-minute interval.
- Slate's Open API (https://knowledge.technolutions.net/docs/open-api) has standard Get/List endpoints per object, but Technolutions states it accepts only a signed-in Slate administrator session, not Bearer or Basic authentication, so a server cannot call it.

## What was verified and how

- Endpoint URL form `/manage/service/api/{API KEY}/{ENDPOINT KEY}`, the grantee token in `Authorization: Bearer`, the steps to create the API, endpoint and grantee, parameters as query strings, the array answer: https://knowledge.technolutions.net/docs/slate-configurable-api and https://knowledge.technolutions.net/docs/configurable-api-parameter-support
- Open API's session-only authentication: https://knowledge.technolutions.net/docs/open-api
- Query web service URL, the `h` token, the rate limit: the two web-service pages above.
- No live read was made.

## Not verified

- A rate limit for the Configurable API specifically (the 300-per-5-minutes figure is documented for query web services).
- Paging or a row cap on Configurable API endpoints.
- The host name pattern of Slate databases: the example address is a placeholder; each institution's Slate database has its own.

## Free test access

None from Technolutions to outsiders. A Slate customer can provision a test environment, a copy of production, under Database, Test & Other Environments (https://knowledge.technolutions.net/docs/test-environments); test environments expire after 30 days without use. Nothing was signed up for here.

## Host support needed

None for the Configurable API tool. Two changes would make Slate fuller:

- One tool per customer endpoint, with its declared parameters, is the natural shape; that is the console's existing hand-written HTTP API form, not a host change.
- To use the older query web services safely, the host would need a secret query parameter fixed per endpoint (kept in the env file and appended by the gateway, never shown to the agent), the query-string counterpart of today's fixed header in `lib/host/apis.ts`.
