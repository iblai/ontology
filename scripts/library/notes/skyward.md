# Skyward SMS 2.0

Verified: sources

The pick file reads Skyward's **LMS API, version 1**, the REST API Skyward's API Server installs beside SMS 2.0 (Student Management or the combined School Management database). The same server also serves a OneRoster 1.1 API at `{API URL}/ims/oneroster/v1p1/`. This file does not cover that API, and it does not cover Skyward Qmlativ.

## What the customer provides

1. **The API Server must be installed.** It is a separate IIS web application. Self-hosted districts install it themselves from the Launch Kit. For cloud-hosted and Managed Services districts, Skyward IT Services installs it after the district opens a service call. Minimum version for the LMS API: 05.16.06.00.10 (2016 June Release + Addendum 10). Source: Skyward, _API Server Launch Kit_ (12.21.2023), https://support.skyward.com/DeptDocs/Corporate/IT%20Services/Public%20Website/Technical%20Information/system/current_requirements/Api%20Server%20Launch%20kit.pdf
2. **Create a secured user for the vendor.** Go to Product Setup > Skyward Contact Access > Security > Users > Secured User, then click Add. Choose the Organization radio button and enter the vendor's name. Save the address and demographic screens (both optional), then save the Security Info. The user must stay an Active Secured User.
3. **Generate the key and secret.** Highlight the new Organization user, click the **API** button in the lower right corner, and click **Generate a New Secret**. The key and secret on that screen are what we use. The password on the Security Information page is not used by the API. Source: the Launch Kit, pages 14–16, and Skyward, _API Quick Start Guide_ (05/21/2020), https://support.skyward.com/DeptDocs/Corporate/Documentation/Public%20Website/Tutorials/Software/4402515_API_Quick_Start_Guide.pdf
4. **Give us the API URL.** It is listed at Product Setup > Skyward Contact Access > District Setup > Configuration > API Configuration. Use the **LMS API URL**, not the OneRoster API URL. The Launch Kit's examples are `https://school.k12.state.us/api` (on premises) and `https://skyward.iscorp.com/APIdistrictnameSTU` (ISCorp hosted).

## How sign-in works

Skyward's own Swagger page gets a token like this (its `SAPI-SwaggerExtensions-onComplete` script, served at `{API URL}/swagger/ui/ext/SAPI-SwaggerExtensions-onComplete-js`):

```
POST {API URL}/token
Content-Type: application/x-www-form-urlencoded

grant_type=password&username=<Key>&password=<Secret>
```

The answer is JSON carrying `access_token`. Every call then sends `Authorization: Bearer <access_token>`.

This is the OAuth 2.0 resource-owner **password** grant, with the key and secret sent as username and password. The pick file uses the host's `password` grant with the token address `./token`, a path under the API URL, so the server signs in itself and renews the token.

## Quirks

- **Paging is cursor-based.** The parameters are `paging.limit` (items per page) and `paging.cursor` (the cursor to the next page). Where the next cursor is returned (response header or body) is not stated in the Swagger document.
- **Read-only unless licensed.** The LMS API is read-only unless the district buys the LMS/OneRoster API license. The pick file uses only GETs.
- **IDs.** People are keyed by a Skyward `nameId`. Sections, schools and assignments have their own unique IDs.
- **School year.** Year-scoped endpoints use the school's current year when `schoolYear` is left out (stated on the enrollment endpoints).
- **Per-district path.** A server hosting several districts serves one IIS application per district, e.g. `https://{DNSNAME}/DistrictOneAPI` (Launch Kit, "Advanced Configuration Options"). The API URL therefore differs per district, and the base URL is left blank.
- **State builds.** The demo document includes Florida-only endpoints (`/v1/students/florida`, …). A district's own build may differ. The district's own Swagger page at `{API URL}/swagger/ui/index` is authoritative.
- **Gradebook data.** `get_assignment_score` requires `studentNameId`. There is no attendance-record endpoint in the document; there are only absence reasons and absence types, which are not picked.

## What was verified and how

- **Endpoints, paths and query parameters:** read from Skyward's own Swagger 2.0 document, "Skyward API Version 1", served unauthenticated by Skyward's demo server at https://esdemo1.skyward.com/api/swagger/docs/1 (basePath `/API`). The builder checks every pick against this document. Fetched 2026-12-26.
- **The OneRoster 1.1 operation list** (not used here): https://esdemo1.skyward.com/api/swagger/docs/OneRoster. The demo URL `https://esdemo1.skyward.com/api/ims/oneroster/v1p1/` also appears in Google's Classroom SIS guide.
- **The token request:** Skyward's Swagger UI script at https://esdemo1.skyward.com/api/swagger/ui/ext/SAPI-SwaggerExtensions-onComplete-js.
- **Credential steps, API URL format, licensing and versions:** the Launch Kit and Quick Start Guide PDFs linked above.
- **What was fetched:** documentation only. No token was requested and no data endpoint was called. **No live read was made.** The host's password-grant request (form fields, no client header, `./token` resolved under the API URL) is checked by unit tests against a stub, not against Skyward.

## Not verified

- The token's lifetime, and whether `/token` also accepts `grant_type=client_credentials`.
- Rate limits: none are documented.
- How the next `paging.cursor` is handed back.
- Whether the OneRoster 1.1 endpoint signs in through the same `/token`.
- That a given district's build exposes every picked endpoint.
- Skyward Qmlativ, a separate product with its own API (Google's guide says Qmlativ offers OAuth 2.0 integration access).

## Free test access

There is no self-serve sandbox. Skyward's demo server publishes the Swagger documentation at https://esdemo1.skyward.com/api/swagger/ui/index, but a key and secret come only from a district (or from Skyward through its Partner Portal, per the Quick Start Guide).

## Host support needed

Uses the host's OAuth `password` grant (key and secret as username and password, form-encoded, no client header) with a token address under the API URL (`tokenUrl: "./token"`).
