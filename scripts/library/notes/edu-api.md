# 1EdTech Edu-API 1.0

Verified: sources

## What the customer provides

- **What to ask the student system for:**
  - a client ID and secret;
  - the token address;
  - the Edu-API base address.
- **The spec requires client credentials.** All REST implementations MUST support OAuth 2.0 client credentials; the provider hosts the token endpoint. Source: https://standards.1edtech.org/edu-api/specifications/standards/v1p0
- **A certified provider: PeopleSoft.**
  - Oracle PeopleSoft Campus Solutions v9.2.35 is certified as an Edu-API v1.0 Education Service Provider (REST). Source: https://site.imsglobal.org/certifications/oracle-corporation/oracle-peoplesoft-campus-solutions
  - Its setup is in `peoplesoft-campus-solutions.md` in this folder.

## How sign-in works

- **The token request:** POST to the provider's token address with `grant_type=client_credentials` and the scopes. The pick file sends the client ID and secret in HTTP Basic. The spec defers the details to the 1EdTech Security Framework: https://www.imsglobal.org/spec/security/v1p1
- **Lifetime:** set by provider policy, with 3,600 seconds recommended. There is no refresh token; ask again.
- **Errors:** 401 means a bad or expired token; 403 means a missing scope (spec above).

## Quirks

- **The spec's base path.** The spec says all paths MUST include `/1edtech/eduapi/base/v1p0`, and the OpenAPI document's server is `https://example.org/1edtech/eduapi/base/v1p0`. The pick file's example base, `https://sis.school.edu/ims/eduapi/v1p0`, does not follow that; the customer enters their provider's real base.
- **Scope URI mismatch.**
  - The OpenAPI document's scope is `http://purl.1edtech.org/spec/eduapi/v1p0/scope/core.readonly`.
  - The pick file asks for `https://purl.imsglobal.org/spec/eduapi/v1p0/scope/core.readonly`, a different string.
  - A strict provider would refuse the pick file's scope. I checked this by reading the document on 2026-12-26; the pick file was not changed (out of scope for this task).
- **Person operations and scope.** The document's scope text says `core.readonly` covers all GETs "except those in PersonManagement". Yet the document's own per-operation security lists `core.readonly` on `/persons`, `/students` and `/staff`. Providers may differ on this.
- **Paging:**
  - `limit` and `offset`.
  - The spec text gives `limit` a default of 100, while the example schema says 50, maximum 50.
  - There is no count header; a short or empty page ends the list.
- **Filters:** use OneRoster's predicates. Providers may support only some, declared through `x-imssf-supported-expressions`.
- Source for paging and filters: the spec page above.

## What was verified and how

- **15 endpoints pass the builder's check** against the public 1EdTech document, https://purl.imsglobal.org/spec/eduapi/v1p0/schema/openapi/eduapi_v1p0_openapi3.json.

## Not verified

- **No live call.** Not checked against any provider.
- **Scope and base.** Whether a provider such as PeopleSoft accepts the pick file's scope URI, and what base path it serves.

## Free test access

- **No public sandbox.** 1EdTech's Edu-API page lists no public reference implementation; it points members to 1EdTech support: https://www.1edtech.org/standards/edu-api
- **Conformance testing** is for members.
