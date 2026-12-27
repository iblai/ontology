# Wiz

Verified: sources

**No pick file has been written for `wiz`.** Wiz's API is GraphQL with an OAuth client-credentials sign-in, but none of it could be confirmed from a Wiz source this library may use. Wiz's API documentation lives on https://docs.wiz.io, which is for signed-in Wiz customers and refused automated fetches here (HTTP 429 on every request, 2026-12-26; no User-Agent was spoofed to get past it). Wiz's public GitHub organisation (https://github.com/wiz-sec) holds no API client, schema or samples: its own repositories are `open-cvdb` and `charts` (Helm charts for Wiz's Kubernetes components, which sign in their own way), the rest are forks. Wiz publishes no OpenAPI document (it is GraphQL) and no public GraphQL schema was found. Under the rule that every path, parameter and sign-in fact comes from the vendor's own public source, this is notes only.

## What the customer provides

Not confirmed from a Wiz page. What a definition would need: the tenant's API endpoint (a regional GraphQL address; `https://api.us1.app.wiz.io/graphql` answers, see below) and a Wiz service account's client ID and secret with read scopes.

## How sign-in works

Not confirmed from a Wiz page. Observed live: `POST https://auth.app.wiz.io/oauth/token` with only `grant_type=client_credentials` answered **401** "Unauthorized", so a token endpoint is there. Whether it also requires an extra form field such as an `audience` (which the host's `client_credentials` grant does not send: it sends `grant_type`, `scope`, `client_id`, `client_secret`) could not be read from Wiz's documentation. If it does, that is a host gap as well.

## Quirks

- **GraphQL.** The brief allows a GraphQL-only API as a single POST in `ask`, if honestly useful. Without Wiz's schema, an agent would have to write queries against types it cannot look up (introspection may be disabled; not tested), so a lone "run a GraphQL query" tool would not be honestly useful.
- Wiz's GitHub charts mention a Kubernetes secret named `wiz-api-token` (`charts/wiz-kubernetes-integration/values.yaml`), which shows Wiz components use API client credentials, but not how the API is called.

## What was verified and how

- **Live, no credentials, 2026-12-26:**
  - `POST https://api.us1.app.wiz.io/graphql` with `{"query":"{__typename}"}` answered **401** `{"data":null,"errors":[{"message":"Unauthorized","extensions":{"code":"UNAUTHORIZED"}}]}`: a GraphQL endpoint at that address.
  - `POST https://auth.app.wiz.io/oauth/token` with `grant_type=client_credentials` only answered **401** "Unauthorized".
  - `GET https://auth.app.wiz.io/.well-known/openid-configuration` answered **403**.
  - `https://docs.wiz.io/` answered **429** to every request.
- The GitHub API was used to list `wiz-sec`'s public repositories; the `charts` repository was searched for token or GraphQL addresses and held none for the public API.
- **No pick file, no --check, no call with credentials.**

## Not verified

Everything about the API's queries, the token request's required fields, scopes, regional endpoints, rate limits and paging.

## Free test access

None found on Wiz's public pages; Wiz sells through demos (https://www.wiz.io/demo , not opened). Nothing was signed up for.

## What would unblock it

A Wiz customer exports the relevant pages of Wiz's API documentation (the service-account and token page, and the GraphQL queries for issues, vulnerability findings and cloud resources). If the token request needs only the standard client-credentials fields, a definition of one GraphQL `ask` tool plus documented query examples per record type in its description could be written; if it needs `audience`, the host needs that first.

## Host support needed

Possibly: an extra fixed form field (e.g. `audience`) in the client-credentials token request. Unconfirmed, because Wiz's documentation could not be read.
