# Changelog

## [1.6.1](https://github.com/iblai/ontology/compare/v1.6.0...v1.6.1) (2026-12-27)

### Bug Fixes

* vendor HTML tables and vendor-relative links in system pages become plain words ([0333375](https://github.com/iblai/ontology/commit/0333375651609840a4f84156f8c24b67dd68d23a))

## [1.6.0](https://github.com/iblai/ontology/compare/v1.5.0...v1.6.0) (2026-12-27)

### Features

* 14 more ready-made systems for health, public data, security and small business ([561dcc3](https://github.com/iblai/ontology/commit/561dcc3fbee6bc96abad85f96c4a0fe803cec3d1))
* 22 more ready-made systems, four more sectors, and fixed headers on a tool ([2553086](https://github.com/iblai/ontology/commit/2553086054b30fbe248d08cec3d696b68da92b3b))
* 23 more ready-made systems, four sign-in methods, seeding and a how-to per system ([08ad10f](https://github.com/iblai/ontology/commit/08ad10ff7a0290110df36f99e267f7b1228b022d))
* a sector's MCP server at install, detailed pages with screenshots, and opencode as proof ([23689f7](https://github.com/iblai/ontology/commit/23689f73a6ad7f25d89c6e030fc279b35c9473e8))
* **files:** read the pictures inside PDFs with Tesseract on the CPU; firewall guidance in SECURITY.md ([ed73f61](https://github.com/iblai/ontology/commit/ed73f61d3d43f1083adcefe2ae89d8ab84587a82))
* **filesystem:** find files by name and search their text, with fixed limits ([9f98a3b](https://github.com/iblai/ontology/commit/9f98a3be8eed42a333edf26e2990014d1cecc46e))
* **filesystem:** read PDF, Word, Excel, PowerPoint and OpenDocument files as text, safely ([900e93c](https://github.com/iblai/ontology/commit/900e93c803e06d7a76933705e64890338d91ce01))
* ready-made higher-education systems, and an API key traded for a token ([bf48498](https://github.com/iblai/ontology/commit/bf48498aa8adafb32943a57c8224f5c7ec898a61))
* vendor logos on 62 more tiles and on every system page, and a how-to for adding a system ([92f3a43](https://github.com/iblai/ontology/commit/92f3a43bab4913db525e2b5df24c8ad5e197596a))

### Bug Fixes

* a number or a true/false sent for a text parameter is accepted ([c0137e7](https://github.com/iblai/ontology/commit/c0137e70c5306bd97282dfd19e741194e36d4d7e))
* the Brightspace classlist takes searchTerm and roleId, not a bookmark ([655ff41](https://github.com/iblai/ontology/commit/655ff4144a67f2d79a47a12a030d713a2f5f364a))

### Documentation

* assistant names in system titles, a business filesystem example, more screenshots, neutral wording ([c5a3c00](https://github.com/iblai/ontology/commit/c5a3c0047c74cfe5f0b624065935c086c32e2dd8))
* every connector to Claude, ChatGPT, Gemini, Copilot and Grok, and one path from local to live ([e560d5a](https://github.com/iblai/ontology/commit/e560d5a51a5526ef17ccba9c10813c98286c0c18))
* link SECURITY.md from the README ([3007933](https://github.com/iblai/ontology/commit/3007933bbc361545ce0067e11b1aa68ade7d1a7b))
* SECURITY.md, the layers of protection in a single-customer deployment, linked from the README ([63ea8ee](https://github.com/iblai/ontology/commit/63ea8eea44af95132057cf9804e742ff66eebc24))
* serving a folder of files over MCP, a worked example with the security rules and tests ([d8a992b](https://github.com/iblai/ontology/commit/d8a992b55206f9da575c61b0217f1975f52b1db2))

### Tests

* a live test for any ready-made system, and Salesforce proven against a real org ([e3e59a3](https://github.com/iblai/ontology/commit/e3e59a304981699567a71acff2ee9f8d9bc8210d))

## [1.5.0](https://github.com/iblai/ontology/compare/v1.4.1...v1.5.0) (2026-12-23)

### Features

* issue API keys with Owner permissions by default ([013b4b6](https://github.com/iblai/ontology/commit/013b4b63d2fbaf28a250242c3712e6e5d02baaea))

### Bug Fixes

* let platform admins in without the grants call that Cloudflare blocks ([7d52053](https://github.com/iblai/ontology/commit/7d5205351b0462341b3c726ea7d461e2789621d1))
* say when a firewall blocks the call to ibl.ai instead of refusing the token ([f7e22f8](https://github.com/iblai/ontology/commit/f7e22f83d2a472ec1c9673530f9b7a440f70fbbb))
* sign out when a session ends instead of renewing it ([81fcc4a](https://github.com/iblai/ontology/commit/81fcc4a33a9128862d4e5fe797df02a4b5279f2e))

## [1.4.1](https://github.com/iblai/ontology/compare/v1.4.0...v1.4.1) (2026-12-23)

### Bug Fixes

* renew an expired session in place instead of signing out or stopping on 401 and 403 ([dfa5735](https://github.com/iblai/ontology/commit/dfa5735037273ea7dcfee1ee3a0a25ac113c10ad))

### Documentation

* tell agents to renew an ended session instead of signing out ([1099382](https://github.com/iblai/ontology/commit/10993820672ad783b5aa4c5592becb77c9f5c228))

## [1.4.0](https://github.com/iblai/ontology/compare/v1.3.4...v1.4.0) (2026-12-23)

### Features

* switch to the server's ONTOLOGY_PLATFORM on opening and sign out non-members ([62f709f](https://github.com/iblai/ontology/commit/62f709f1b5ebc0d8cdf9b4736f7adc316680376b))

## [1.3.4](https://github.com/iblai/ontology/compare/v1.3.3...v1.3.4) (2026-12-23)

### Documentation

* make agents ask for the platform key before they start the server ([6c1955c](https://github.com/iblai/ontology/commit/6c1955c5909b131ac135640d51465e65d8050cbf))

## [1.3.3](https://github.com/iblai/ontology/compare/v1.3.2...v1.3.3) (2026-12-23)

### Documentation

* keep AO_URL on by default and set ONTOLOGY_PLATFORM beside it ([0b34415](https://github.com/iblai/ontology/commit/0b34415eaf1d0d8a819018b9740a8f5044b49cab))

## [1.3.2](https://github.com/iblai/ontology/compare/v1.3.1...v1.3.2) (2026-12-23)

### Documentation

* say the server needs NVIDIA auto-ontology and how agents set it up ([40d9edc](https://github.com/iblai/ontology/commit/40d9edc823cbc6aabbe33d75905ad73733473fff))

## [1.3.1](https://github.com/iblai/ontology/compare/v1.3.0...v1.3.1) (2026-12-23)

### Bug Fixes

* move to SDK 3.6.0 so sign-in stops looping without an edX token ([440f7bc](https://github.com/iblai/ontology/commit/440f7bc3b48978a3e3f5358992440aa3f90dc0d7))

## [1.3.0](https://github.com/iblai/ontology/compare/v1.2.1...v1.3.0) (2026-11-27)

### Features

* add Google/Microsoft setup steps and guide, save demo servers, require a demo OAuth client ([d9c030c](https://github.com/iblai/ontology/commit/d9c030c40531227bafaf9b66e733d680b353eb1b))
* add Google/Microsoft setup steps and guides, save demo servers, require a demo OAuth client ([78b0bb2](https://github.com/iblai/ontology/commit/78b0bb22873880c00d61709ad6200b6acd39980b))

## [1.2.1](https://github.com/iblai/ontology/compare/v1.2.0...v1.2.1) (2026-11-27)

### Bug Fixes

* name a missing MCP server instead of an invisible 404, refuse demo deploys of new servers ([322e888](https://github.com/iblai/ontology/commit/322e88809d8fb69769e272fb1498202fb968f270))

## [1.2.0](https://github.com/iblai/ontology/compare/v1.1.2...v1.2.0) (2026-11-27)

### Features

* add 23 ready-made API systems with OAuth and logos, fold the connected list, fix pnpm audit ([2ac2808](https://github.com/iblai/ontology/commit/2ac2808958d21cf5fc3f547663d1d4a4fd98e995))

## [1.1.2](https://github.com/iblai/ontology/compare/v1.1.1...v1.1.2) (2026-11-20)

### Chores

* publish each release from the workflow once its install files are attached ([4632e98](https://github.com/iblai/ontology/commit/4632e988bd2a9ab0b28bf0d989ff572839f330e3))

## [1.1.1](https://github.com/iblai/ontology/compare/v1.1.0...v1.1.1) (2026-11-20)

### Bug Fixes

* grant a view instead of columns, say why ask_question's model gave no answer, correct the pool comment ([0c115db](https://github.com/iblai/ontology/commit/0c115db420122c5ca1bf6a8fdab400ee8eabce9c))
* problems found testing MCP servers against a local Canvas LMS ([2ba2dbf](https://github.com/iblai/ontology/commit/2ba2dbf1abc297c426c5aacbe891b4d9613f51d8))

## [1.1.0](https://github.com/iblai/ontology/compare/v1.0.1...v1.1.0) (2026-11-20)

### Features

* add the Filesystem source (local://), a local run without Caddy, the scheme fix, CLAUDE.md ([e2e85ab](https://github.com/iblai/ontology/commit/e2e85ab09a172335c8f9aa46708d071f6576e86c))
* read the home folder in the dev guide, keep the Filesystem picker on screen and restyle it ([b3f03ba](https://github.com/iblai/ontology/commit/b3f03bad78287359f717bde68d712fd4b021af52))

### Documentation

* turn the local guide into dev_local.md, run from the checkout with its files git-ignored ([f1148e0](https://github.com/iblai/ontology/commit/f1148e0c5b26e7c48f0b707adc5242d3ecc7343f))

## [1.0.1](https://github.com/iblai/ontology/compare/v1.0.0...v1.0.1) (2026-11-20)

### Bug Fixes

* apt-get command for docker compose ([269127b](https://github.com/iblai/ontology/commit/269127babcccd021362adc4bb56aedd69f48b92f))

## 1.0.0

The first release of the ontology console, which takes the place of the 0.2.x backend.

### Features

- the console in the ibl.ai shell, wired to a host layer and an MCP gateway per platform
- Docker Compose as the install: the console, NVIDIA auto-ontology as its engine, and Caddy, on one server
- one platform per server (`ONTOLOGY_PLATFORM`), an engine key the server makes itself, and a model route for the engine through an OpenAI key
