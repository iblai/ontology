<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## The server needs NVIDIA auto-ontology: set it up before you start it

[NVIDIA auto-ontology](https://github.com/NVIDIA/auto-ontology) is the engine behind Systems, Map,
Ontology and every MCP server built here. Without one the process still starts and
`/api/host/health` still answers `{"ok":true}`, but those pages answer `502` or `503`. Only demo
mode (`NEXT_PUBLIC_DEMO=1 pnpm dev`, sample data) and pages hosted elsewhere
(`NEXT_PUBLIC_ONTOLOGY_RELAY=1`) run without an engine of their own. An engine on another machine
is set up as in [docs/network.md](docs/network.md#one-platform-or-any).

Asked to run the server on this machine, set the engine up yourself, without asking which way:

1. **Use the engine that is there.** `curl -fsS http://127.0.0.1:3001/api/health/live` answers when
   one is running. Never start a second one.
2. **Else pick the way.** If `docker compose version` prints 2.23.1 or later, follow
   [With Docker](docs/dev_local.md#with-docker) and skip its install block. If not, follow
   [Without Docker](docs/dev_local.md#without-docker); do not install Docker for this. If `.dev/engine`
   or `deploy/.env` exists, keep to the way that made it: never both on one machine.
3. **Keep `AO_URL` on.** In `.env.local`, as in `.env.example`, `AO_URL=http://127.0.0.1:3100` stays
   uncommented, with `ONTOLOGY_PLATFORM` set beside it. Without the platform the server refuses to
   start and `/api/host/health` answers `503`: set the platform, never comment `AO_URL` out.
4. **Ask only for what you cannot know**: the ibl.ai platform key (`ONTOLOGY_PLATFORM`), and `sudo`
   when it wants a password. Then the user runs that block.
5. **Check the engine, not only the console**: the `curl` of step 1 must answer, then
   `curl -fsS http://127.0.0.1:3000/api/host/health`.

Never print `.dev/secrets`, `.dev/console.env`, `.dev/engine/.env` or `/secrets/*`. For a server
people reach by a host name, follow [docs/install.md](docs/install.md): its engine runs in Docker.
