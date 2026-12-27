# OneRoster 1.2 (1EdTech)

Verified: sources

## What the customer provides

- **What to ask the SIS or rostering hub for** (Infinite Campus, PowerSchool, ClassLink, Skyward and others):
  - a client ID and secret;
  - the token address;
  - the OneRoster base address.
- **What the spec requires.** OneRoster 1.2 requires OAuth 2.0 client credentials over TLS 1.2 or 1.3; 1.1's OAuth 1.0a signing was removed. Source: https://www.imsglobal.org/sites/default/files/spec/oneroster/v1p2/rostering-restbinding/OneRosterv1p2RosteringService_RESTBindv1p0.html
- **A vendor example, Infinite Campus:**
  - The admin creates a OneRoster connection in Digital Learning Applications Configuration, choosing the spec version and OAuth 2.0.
  - They share its "Information to Share" fields.
  - OAuth 1.0 connections can no longer be created.
  - Source: https://kb.infinitecampus.com/help/configuring-oneroster-connections

## How sign-in works

- **The token request:** POST to the provider's token address with `Authorization: Basic <key:secret>`, `grant_type=client_credentials` and the scopes.
- **Scopes:**
  - The pick file asks for `https://purl.imsglobal.org/spec/or/v1p2/scope/roster.readonly` and `.../gradebook.readonly`.
  - Narrower scopes exist: `roster-core.readonly` and `roster-demographics.readonly`.
  - Sources: the rostering binding above and https://www.imsglobal.org/sites/default/files/spec/oneroster/v1p2/gradebook-restbinding/OneRosterv1p2GradebookService_RESTBindv1p0.html
- **Lifetime:** the answer carries `expires_in`, with 3,600 seconds recommended. There is no refresh token; the host asks again.

## Quirks

- **The base path varies by vendor.**
  - The spec's paths are `/ims/oneroster/rostering/v1p2` and `/ims/oneroster/gradebook/v1p2`. The pick file adds `/rostering/v1p2` and `/gradebook/v1p2` to the base the customer enters, which usually ends in `/ims/oneroster`.
  - Infinite Campus, for example, puts `/api/oneroster/v1p2/{appName}` before `/ims/oneroster`. Source: https://kb.infinitecampus.com/help/oneroster-api-documentation-oauth-2
- **Paging:**
  - `limit` defaults to 100 and `offset` to 0.
  - A total, when given, is in `X-Total-Count`; a `Link` header (next, prev, first, last) is recommended.
  - Source: the rostering binding.
- **Filters, sorting and fields:**
  - `filter=<field><predicate>'<value>'`, with predicates `= != > >= < <= ~` and at most one `AND` or `OR`.
  - `sort` with `orderBy`, and `fields`, are also supported (same source).
- **The pick file also writes.** It holds two tools that change data: `put_line_item` and `put_result`. They need a gradebook write scope the pick file does not ask for, so they fail with the read-only scopes.

## What was verified and how

- **Built from 1EdTech's published OpenAPI documents**, the sources the pick file names:
  - https://purl.imsglobal.org/spec/or/v1p2/schema/openapi/onerosterv1p2rostersservice_openapi3_v1p0.json
  - https://purl.imsglobal.org/spec/or/v1p2/schema/openapi/onerosterv1p2gradebookservice_openapi3_v1p0.json
- **Scope names.** The rostering document's scope names match the pick file's `roster.readonly` URI. I checked this by reading the document on 2026-12-26.
- **No live read was made this round.**

## Not verified

- **No live call.** Not checked against any vendor's OneRoster server.
- **Vendor variation.** Which filters, sorts and page sizes a given vendor supports.

## Free test access

- **No public sandbox.** 1EdTech's conformance testing is for members: https://www.1edtech.org/standards/oneroster
- **No public reference server** was found. A customer's or vendor's test tenant is the path.
