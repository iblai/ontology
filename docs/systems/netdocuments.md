# NetDocuments and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**NetDocuments has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

**No pick file has been written for `netdocuments`.** NetDocuments' REST API reference is not publicly readable. Its API documentation article (https://support.netdocuments.com/s/article/205219850 , the old `/hc/en-us/articles/205219850-API-Documentation` link) is a support-portal page that renders no content without a session, and the Developer Portal is not self-serve: NetDocuments' certified connector readme says to "open a ticket with API Support" for access. NetDocuments' GitHub organization (https://github.com/NetDocuments) holds no API reference: a fork of the MCP reference servers, two unrelated forks, and an Antigravity plugin that points at NetDocuments' hosted MCP server (`https://web-api.<region>.netdocuments.app/connect/mcp`, OAuth with PKCE), not the REST API.

NetDocuments' certified Power Automate connector (https://github.com/microsoft/PowerPlatformConnectors/tree/dev/certified-connectors/NetDocuments ) does list REST paths on `api.vault.netvoyage.com` (e.g. `GET /v1/User/info`, `GET /v1/Search/{cabId}`, `GET /v1/Document/{id}/info`, `GET /v2/Search`), but its metadata names no publisher, it sits in Microsoft's repository rather than NetDocuments', and it signs in with the authorization-code flow. It was not treated as NetDocuments' own specification.

## What the customer provides

Not verified from a NetDocuments source. From the connector readme: access to the NetDocuments Developer Portal, a client ID and secret made there, and a redirect URI.

## How sign-in works

From the certified connector's definition (not a NetDocuments page): OAuth 2.0 authorization code, authorize at `https://vault.netvoyage.com/neWeb2/OAuth.aspx`, token at `https://api.vault.netvoyage.com/v1/OAuth`, scopes `read`, `organize`, `edit`, `delete_doc`, `delete_container`, `lookup`, `admin`, with per-region hosts (US, EU, AU, DE). Partner guides (1Password SaaS Manager, ActiveNav, Onit) describe a repository "Service Account" mapping that lets a client ID act as one user without a browser sign-in, and a token request with the client ID and secret in a Basic header. Neither the grant type nor the scope format for that route could be confirmed from NetDocuments' own pages.

If NetDocuments' documentation confirms either (a) a client-credentials grant with Basic client auth and a fixed scope, or (b) an authorization-code app whose refresh token keeps working, the host's `client_credentials` or `refresh_token` grant could express it.

## Quirks

- `GET https://api.vault.netvoyage.com/v1/User/info` without a token answered 401 with XML `An Authorization header must be provided.` (checked 2026-12-26), confirming the US host.
- Regions have separate hosts (EU, AU, DE, CA per NetDocuments' Antigravity plugin readme), so the base address is per customer.

## What was verified and how

- The support article and the GitHub organization were checked as above (2026-12-26). The connector's `apiDefinition.swagger.json` and `apiProperties.json` were read.
- **No live read of data was made.**

## Not verified

Every path and parameter from a NetDocuments source, the token grant for unattended access, scope format, paging and rate limits.

## Free test access

None self-serve. The connector readme says Developer Portal access is requested through NetDocuments API Support; NetDocuments customers can ask there.

## Host support needed

None identified yet; depends on the confirmed sign-in.
