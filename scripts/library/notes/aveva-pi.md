# AVEVA PI System

Verified: sources

## What the customer provides

- **The PI Web API address**, ending in `/piwebapi`, e.g. `https://pi.example.com/piwebapi`. The tools add `/assetservers`, `/streams/...` and so on after it.
- **Basic authentication turned on** in PI Web API. AVEVA lists four methods, Kerberos, Basic, Bearer and Anonymous, set in the `AuthenticationMethods` configuration item; **Kerberos is the only one enabled by default**, so an administrator must add `Basic` (https://docs.aveva.com/bundle/pi-web-api/page/1023024.html).
- **A Windows account** (a service account is best) mapped in PI Data Archive and AF to identities that may only read, and the **base64 of `user:password`** for it. The user may be written `DOMAIN\user`, `user@domain` or `user` (AVEVA's User Identity topic, https://docs.aveva.com/bundle/pi-web-api-reference/page/help/topics/user-identity.html). That base64 string is what goes in the host's key field; the host sends `Authorization: Basic <it>`.
- Optionally, an administrator can set PI Web API to read-only mode; AVEVA strongly recommends it when Anonymous is on (same authentication page). All 14 tools are GET, so nothing here writes.

## How sign-in works

- **Basic**, one fixed header, which the host supports: `Authorization: Basic base64(user:password)` on every call. AVEVA's own Python sample sends it this way with `requests.auth.HTTPBasicAuth` (https://github.com/AVEVA/sample-pi_web_api-common_actions-python, `read_attributes.py`, `call_security_method`). AVEVA notes Basic sends Windows credentials with every request and should be used only over SSL on a server you trust (authentication page).
- **Kerberos** (the default) is a negotiation the host cannot do.
- **Bearer** also fits the host, as another choice the customer can make in the form: PI Web API 2023 and later take an access token from AVEVA Identity Manager (AIM), requested with `grant_type=client_credentials`, `client_id` and `client_secret` in the form body and `scope=system`; the token URL is the `token_endpoint` in `https://<host>/piwebapi/.well-known/openid-configuration` (https://docs.aveva.com/bundle/pi-web-api-reference/page/help/topics/bearer-authentication.html). That is OAuth client credentials with client authentication in the body, `scope` `system`, and the customer's own AIM token address. AVEVA says Bearer and Kerberos cannot be enabled together and the client needs `clientid` mappings on the AF and Data Archive resources. Basic is the definition's default because it needs no AIM server and no per-customer token address.

## Quirks

- **WebIds.** Every object is addressed by a WebId, an opaque URL-safe identifier found in answers (WebID topic, https://docs.aveva.com/bundle/pi-web-api-reference/page/help/topics/webid.html). The usual path is list_asset_servers → list_asset_databases → search_elements → list_element_attributes → get_recorded_values, or get_attribute_by_path / get_point_by_path when the agent knows a path.
- **Paths use backslashes**: `\\AFSERVER\Database\Element|Attribute` for an attribute, `\\DATASERVER\Tag` for a point (Path Syntax topic in the same reference).
- **Time strings** are PI's own: `*` now, `*-1d`, `t`, `y`, or an absolute date (Time Strings topic).
- **Page size** defaults to 1000 items (`maxCount`), with `startIndex` for the next page (GetElements, GetPoints pages).
- **`selectedFields`** trims answers, e.g. `Items.Timestamp;Items.Value`; worth using, as PI answers carry many links.
- **`summaryType`** may be given several times in PI Web API; the tool sends one value.
- **CSRF defense**: by default PI Web API requires an `X-Requested-With` header on POST, PUT, PATCH and DELETE (https://docs.aveva.com/bundle/pi-web-api/page/1023034.html). The host does not send it; every tool here is GET, which the defense does not touch.
- No writes are offered: writing a value to a stream changes process history.

## What was verified and how

- **Every path and parameter** was read on AVEVA's PI Web API Reference at docs.aveva.com. Its pages render with JavaScript, so their text was read from the same site's documentation backend, e.g. `https://docs-be.aveva.com/api/bundle/pi-web-api-reference/page/help/controllers/stream/actions/getrecorded.html`. Pages read (each under `.../page/help/controllers/`): `assetserver/actions/list`, `assetserver/actions/getdatabases`, `assetdatabase/actions/getelements`, `assetdatabase/actions/geteventframes`, `element/actions/getbypath`, `element/actions/getattributes`, `attribute/actions/getbypath`, `dataserver/actions/list`, `dataserver/actions/getpoints`, `point/actions/getbypath`, `stream/actions/getvalue`, `stream/actions/getrecorded`, `stream/actions/getinterpolated`, `stream/actions/getsummary`. Value lists in the notes come from the Search Mode, Boundary Type, Summary Type, Calculation Basis and Severity topics.
- **Sign-in**: the Authentication methods and Other security settings pages of the PI Web API admin guide (`https://docs.aveva.com/bundle/pi-web-api/page/1023024.html`, `.../1023034.html`), the Bearer Authentication topic, and AVEVA's GitHub sample above.
- `node scripts/library.mjs aveva-pi --check` passes (it checks names and path shapes, not AVEVA).
- **No live call was made.** PI Web API runs on the customer's own server; the old OSIsoft public demo host `devdata.osisoft.com` did not answer (connection failed, 2026-12-26).

## Not verified

- Any tool's answer against a real PI Web API.
- How the gateway encodes backslashes and `|` in `path` (AVEVA's URL Encoding topic, not read, covers what PI Web API expects).

## Free test access

AVEVA's community announced the end of the PI Developers Club, including removal of its free trial site (https://community.aveva.com/pi-square-community/f/annoucement-board/100597/product-news-pi-developers-club-end-of-life, seen in a search result, not opened). No free PI Web API sandbox was found on AVEVA's pages; AVEVA's feedback site says there are no plans for a community edition. The owner would need a customer's PI System, or evaluation licensing from AVEVA's account team.

## Host support needed

1. **Kerberos (Negotiate) sign-in**, PI Web API's default. Without it the customer must enable Basic or Bearer.
2. **A second fixed header**, `X-Requested-With: XMLHttpRequest`, before any write could be offered.
