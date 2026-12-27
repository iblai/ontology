# Palo Alto Networks Cortex XDR and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**Palo Alto Networks Cortex XDR has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

**No pick file has been written for `palo-alto-cortex`.** Every Cortex XDR API call needs two headers: `x-xdr-auth-id` (the API key's numeric ID) and `Authorization` (the key itself, or for an Advanced key a SHA-256 hash of key, nonce and timestamp, sent with `x-xdr-nonce` and `x-xdr-timestamp`). The host sends one header finished with the customer's key, or an OAuth token plus one header; it cannot send `x-xdr-auth-id` beside a plain `Authorization` key, and it cannot compute the Advanced key's per-request hash (request signing). So the sign-in cannot be expressed, and this is notes only.

## What the customer provides

- **The API address**, copied from Cortex XDR under Settings > Configurations > API Keys > Copy URL; the API is under `/public_api/v1` on it.
- **An API key and its Key ID**, made on the same page with **+New Key**, of type Standard or Advanced, with a role. For an agent, a custom role with View permissions only is the safe choice.
- Source for both: the README of Palo Alto Networks' own Cortex XSOAR integration for Cortex XDR, https://github.com/demisto/content/blob/master/Packs/CortexXDR/Integrations/CortexXDRIR/README.md (the `demisto` organisation is Palo Alto Networks' Cortex XSOAR content repository; its profile links https://www.paloaltonetworks.com/cortex/cortex-xsoar).

## How sign-in works

From the same integration's code, `get_headers()` in https://github.com/demisto/content/blob/master/Packs/CortexXDR/Integrations/CortexXDRIR/CortexXDRIR.py :

- **Advanced key:** `x-xdr-timestamp` (milliseconds), `x-xdr-nonce` (64 random characters), `x-xdr-auth-id` (Key ID) and `Authorization` = SHA-256 hex of key + nonce + timestamp, made fresh for each request.
- **Standard key:** the integration sends the raw key as `Authorization` (its "prevent only" branch sets the hash to the key itself) together with `x-xdr-auth-id`.

Either way two values are needed per request: the Key ID and the key (or its hash).

## Quirks

- **Reads are POSTs.** The integration calls `POST /public_api/v1/incidents/get_incidents/`, `/incidents/get_incident_extra_data/`, `/alerts/get_correlation_alert_data/` and similar, each with a `request_data` JSON body. If the host could sign in, these would go in `ask`.
- **Per-tenant address.** Each customer has its own API host, so `baseUrl` would be `""` with an example.

## What was verified and how

- The two-header scheme and the Advanced-key hash were read from Palo Alto Networks' own integration code and README in `demisto/content` (links above), 2026-12-26.
- Palo Alto's documentation site pages tried for the API's "Get Started" (`docs-cortex.paloaltonetworks.com/r/Cortex-XDR/...`, `cortex-panw.stoplight.io/docs/cortex-xdr/...`) answered 404 at the guessed addresses; the documentation portal renders with JavaScript and was not read further. Palo Alto's `pan.dev` repository (https://github.com/PaloAltoNetworks/pan.dev, `openapi-specs/`) holds OpenAPI documents for other products but none for Cortex XDR.
- No live call: every customer has a different API host, and no tenant address was available.

## Not verified

- Paths, bodies and filters of the Cortex XDR API beyond the few seen in the integration code.
- Whether a Standard key works without `x-xdr-auth-id` (Palo Alto's own code always sends it).
- Role and permission names.

## Free test access

No public sandbox was found. Palo Alto Networks offers Cortex XDR trials and demos through its sales pages (not opened, nothing signed up for).

## Host support needed

- **A second fixed-name secret header beside a plain header key**, i.e. sending `x-xdr-auth-id: <Key ID>` and `Authorization: <key>` together. With that, a Standard key would work, and a definition of about 12 tools (incidents, incident extra data, alerts, endpoints, audit logs, plus an update-incident write) could be built once the paths are confirmed from Palo Alto's reference.
- The Advanced key additionally needs per-request signing (nonce, timestamp, SHA-256), which is a larger change; Standard keys avoid it.
