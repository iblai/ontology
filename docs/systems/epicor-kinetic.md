# Epicor Kinetic and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**Epicor Kinetic has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

Not built: no pick file. Two reasons, either enough on its own:

1. **No vendor reference readable without a login.** Epicor documents the Kinetic REST API in each customer's own REST help page (`https://<server>/<instance>/apps/resthelp/`, which needs a Kinetic sign-in) and in guides on EpicCare / EpicWeb, Epicor's customer portals. Epicor's public "Open REST API" product page (https://www.epicor.com/en-us/products/enterprise-resource-planning-erp/kinetic/tools-and-technology/open-rest-api/) refused an automated fetch with 403 on 2026-12-26 and was not read; a search summary of it says only that Kinetic includes built-in interactive REST help. Everything else found was third-party (integration vendors, the EpiUsers community forum), which the brief does not accept as a source.
2. **The sign-in does not fit the host**, as far as the third-party material describes it: REST API v2 needs an **API key on every call** (an `x-api-key` header, or an `api-key` query parameter) **and** a user identity (an `Authorization: Basic` header, or a bearer token from `TokenResource.svc`). That is two secrets on every call. The host sends one fixed header or one query key, or an OAuth token plus one extra header; Epicor's token call, by the same accounts, takes the user's name and password as request headers, which none of the host's grants sends.

## What the customer provides

Not applicable until a definition can be written. By third-party accounts (not confirmed with Epicor): an API key from API Key Maintenance with an access scope limiting the services it reaches, a Kinetic user, the server address, the instance name and the company ID.

## How sign-in works

Not confirmed from an Epicor source; see reason 2 above.

## Quirks

- Kinetic v2 paths are reported as `/<instance>/api/v2/odata/<company>/<service>/<entity set>`, OData v4. Not confirmed with Epicor.

## What was verified and how

- Searched Epicor's own sites (epicor.com) for public REST v2 reference material: none found beyond the product page above, which answered 403 to an automated fetch.
- No live call was made: every Kinetic server is the customer's own (or Epicor's cloud per tenant) and the paths could not be confirmed.

## Not verified

Everything about paths, parameters and sign-in.

## Free test access

None found on Epicor's pages. The REST help and API key set-up need a Kinetic instance, from a customer or Epicor partner.

## Host support needed

1. **Two secrets per call**: a fixed key header (`x-api-key`) or key query parameter (`api-key`) together with `Authorization: Basic`. Or the reverse: OAuth with a second header already exists, so a grant that sends the user's name and password as headers to a token URL (Epicor's `TokenResource.svc`, as reported) plus the existing `oauth.header` for `x-api-key` would also cover it.
2. A vendor reference readable for the paths: a customer's REST help export (Kinetic serves a Swagger/OpenAPI document per service in its REST help, by third-party accounts) could be supplied by a customer and used as the `sources` document.
