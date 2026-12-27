# iManage Work and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**iManage Work has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

**No pick file has been written for `imanage`.** iManage publishes its Work REST API (v2, "Universal API") reference only to signed-in customers and partners: https://help.imanage.com/hc/en-us answers 302 to `/hc/en-us/restricted` (checked 2026-12-26). iManage has no public GitHub organization (`github.com/iManage` does not exist) and no public OpenAPI document. iManage's certified Power Automate connector definition (https://github.com/microsoft/PowerPlatformConnectors/tree/dev/certified-connectors/iManage%20Work , contact iManage LLC) describes iManage's own connector service at `cloudimanage.com/automate/work` (`/getLibraries`, `/searchWorkspaces`, …), not the Work API, so it cannot stand in for it. The paths, token request and parameters that turn up in search (Stitchflow, Nango, Supergood, apis.io, partner setup guides) are third-party; under this library's rule none of them can confirm a path or the sign-in.

## What the customer provides

Not verified from an iManage source. Partner guides describe: an application registered in iManage Control Center (Security > Applications) giving a client ID and secret, and an iManage user account the integration signs in as.

## How sign-in works

Not verified from an iManage source. iManage's own help says OAuth 2.0 needs Work Server 10.4.2 or later (https://docs.imanage.com/wdw-custom-help/10.9.5/en/Persisting_the_oAuth2_refresh_token.html , as quoted by a search result). Partner guides (Forcepoint, ServiceNow) describe a password grant at `https://cloudimanage.com/auth/oauth2/token` that sends `username`, `password`, `client_id` and, depending on the app, `client_secret`. If that is right it does **not** fit the host's `password` grant, which sends the user name and password and no client ID or secret; and secret-in-body variants beyond that are not supported.

## Quirks

- `GET https://cloudimanage.com/api` answers without sign-in (200) with `auth_status: not-authenticated`, `capabilities` including `oauth`, `dms_version` 10.3.1215 and a `versions` entry `v2` at `https://cloudimanage.com/work/api/v2` (checked 2026-12-26). This confirms the host and the API's v2 root, nothing more.
- Each customer is on cloudimanage.com (or a regional cloud) or on a self-hosted Work Server, so the base address is per customer. A Stack Overflow answer says licensed on-premises servers serve version-specific docs at `https://<server>/api-docs/`; on cloudimanage.com that path answered 404.

## What was verified and how

- help.imanage.com redirects to its restricted page; GitHub has no `iManage` organization (API answered Not Found); the Power Platform connector's swagger (host `cloudimanage.com`, base path `/automate/work`, OAuth authorization-code flow) was read and found not to be the Work API.
- `GET https://cloudimanage.com/api` as above; `GET https://cloudimanage.com/work/api/v2/customers` answered 404 `NRC_NO_RECORD`.
- **No live read of data was made.**

## Not verified

Every Work API path and parameter, the token endpoint, the grant types and where the client ID and secret go, scopes, paging and rate limits.

## Free test access

None found. iManage's developer resources sit behind its customer and partner portals; partner guides say client IDs come through the iManage Technology Partner program or a request to iManage.

## Host support needed

Probably: a `password` grant that also sends `client_id` and `client_secret` in the form (RFC 6749 allows client authentication beside the resource owner's credentials). To be confirmed against iManage's own documentation.
