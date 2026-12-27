# Handshake and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**Handshake has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

No pick file was written: Handshake's API reference is not readable without an institutional login, so no path, parameter or sign-in method could be confirmed from a primary source.

## What the customer provides

Not confirmed. Handshake offers institutions an "EDU API". Its help article "Getting Started with EDU API" (https://support.joinhandshake.com/hc/en-us/articles/31061076506391-Getting-Started-with-EDU-API) is reported by a search engine's extract to say every request needs an API key, and that a regenerated key works only after Handshake's Technical Support Team enables it. The article itself returned a bot challenge (403) to an automated request, so the exact steps were not read.

## How sign-in works

Not confirmed. An API key is mentioned (above), but neither the header that carries it nor its format was read in a primary source.

## Quirks

Not known.

## What was verified and how

- Handshake's API developer portal is at https://edu-api.joinhandshake.com:444/. It answered 200 with a JavaScript application (a Boomi API Gateway developer portal) whose catalog was not readable without signing in; its code shows that each API's Swagger document sits at the gateway address plus the API's path plus `/swagger.json`, but neither the gateway address nor any API path is visible without the catalog. No paths were guessed.
- `https://edu-api.joinhandshake.com/` (port 443) answered 404 "No context-path matches the request URI", i.e. the gateway is there but no path was known.
- No live read was made and nothing was signed up for.

## Not verified

Everything about the API: base address, paths, parameters, paging, rate limits, the key's header.

## Free test access

None found. A customer institution with EDU API access can sign in to the developer portal; from there the API's `swagger.json` address could be used as a `sources` entry in a pick file, which `node scripts/library.mjs handshake --list` would then read.

## Host support needed

Unknown until the key's placement is known. If it is one fixed header, none.
