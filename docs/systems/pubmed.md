# How to connect ibl.ai to PubMed (NCBI E-utilities)

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves PubMed (NCBI E-utilities) as 14 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read PubMed (NCBI E-utilities) with the credentials you gave the server, which stay on it.

**How it was checked:** Live, every tool: every tool was called against a live system and answered. Details under [What was verified and how](#what-was-verified-and-how).

![The PubMed (NCBI E-utilities) tile picked under Systems, beside the HTTP API form it fills: name `pubmed`, base URL `https://eutils.ncbi.nlm.nih.gov`, the sign-in fields, the hint and the first endpoints](screenshots/pubmed.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `search_articles` | `GET /entrez/eutils/esearch.fcgi?db=pubmed&retmode=json` | Searches PubMed with PubMed's query syntax (e.g. asthma[mh] AND children[tiab]) and returns the matching PMIDs and the total count; get_summaries or fetch_abstracts reads them. |
| `get_summaries` | `GET /entrez/eutils/esummary.fcgi?db=pubmed&retmode=json` | Returns each article's summary: title, authors, journal, publication dates, DOI and other IDs, publication types. |
| `fetch_abstracts` | `GET /entrez/eutils/efetch.fcgi?db=pubmed&rettype=abstract&retmode=text` | Returns articles as plain text as PubMed shows them: citation, title, authors with affiliations, abstract and IDs. |
| `fetch_records` | `GET /entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml` | Returns the full PubMed XML records: abstract sections, MeSH headings, keywords, affiliations, grants, publication types and references where deposited. |
| `find_similar_articles` | `GET /entrez/eutils/elink.fcgi?dbfrom=pubmed&db=pubmed&cmd=neighbor_score&retmode=json` | Lists articles PubMed computes as similar to each given article, with a score, highest first. |
| `find_citing_articles` | `GET /entrez/eutils/elink.fcgi?dbfrom=pubmed&db=pubmed&linkname=pubmed_pubmed_citedin&retmode=json` | Lists the PubMed articles that cite a given article, as PMIDs (citations PubMed Central knows of). |
| `find_references` | `GET /entrez/eutils/elink.fcgi?dbfrom=pubmed&db=pubmed&linkname=pubmed_pubmed_refs&retmode=json` | Lists the PubMed articles a given article cites, as PMIDs, where its reference list was deposited. |
| `find_pmc_articles` | `GET /entrez/eutils/elink.fcgi?dbfrom=pubmed&db=pmc&linkname=pubmed_pmc&retmode=json` | Returns the PubMed Central IDs of the free full-text copies of given articles, where one exists. |
| `get_full_text_links` | `GET /entrez/eutils/elink.fcgi?dbfrom=pubmed&cmd=prlinks&retmode=json` | Returns the publisher and other full-text links for given articles, each with its provider and whether access is free or paid. |
| `get_database_info` | `GET /entrez/eutils/einfo.fcgi?db=pubmed&retmode=json` | Returns PubMed's record count, last update and its search fields and link names, which search_articles' [field] tags may use. |
| `spell_check` | `GET /entrez/eutils/espell.fcgi?db=pubmed` | Returns PubMed's spelling suggestion for a query, as XML in CorrectedQuery. |
| `match_citations` | `GET /entrez/eutils/ecitmatch.cgi?db=pubmed&retmode=xml` | Finds the PMIDs of citations given as journal\|year\|volume\|first page\|author\|your key\|, one per line; each line comes back with the PMID added. |
| `search_pmc` | `GET /entrez/eutils/esearch.fcgi?db=pmc&retmode=json` | Searches the full text of PubMed Central's free articles and returns PMC IDs and the total count. |
| `fetch_pmc_article` | `GET /entrez/eutils/efetch.fcgi?db=pmc` | Returns a PubMed Central article's full text as JATS XML: body sections, figures' captions, tables and references. |

In a deployment each tool's name starts with the system's, e.g. `pubmed_search_articles`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `pubmed_search_articles`

`GET /entrez/eutils/esearch.fcgi?db=pubmed&retmode=json` · reads

Searches PubMed with PubMed's query syntax (e.g. asthma[mh] AND children[tiab]) and returns the matching PMIDs and the total count; get_summaries or fetch_abstracts reads them.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `term` | query | no | The query, in PubMed syntax: words, [field] tags, AND, OR, NOT. |
| `field` | query | no | A search field the whole term is limited to, e.g. title or mesh. |
| `sort` | query | no | relevance, pub_date, Author or JournalName; most recently added first when left out. |
| `datetype` | query | no | The date mindate, maxdate and reldate apply to: pdat (published), edat (Entrez), crdt (created) or mhda (MeSH). |
| `reldate` | query | no | Only items dated in the last this many days. |
| `mindate` | query | no | The first date, YYYY, YYYY/MM or YYYY/MM/DD; needs maxdate. |
| `maxdate` | query | no | The last date, in the same form; needs mindate. |
| `retstart` | query | no | The offset of the first PMID returned, from 0. |
| `retmax` | query | no | PMIDs to return, 20 by default; PubMed returns only the first 9,999 of a search, whatever retstart says. |
| `rettype` | query | no | count to return only the count. |

### `pubmed_get_summaries`

`GET /entrez/eutils/esummary.fcgi?db=pubmed&retmode=json` · reads

Returns each article's summary: title, authors, journal, publication dates, DOI and other IDs, publication types.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | query | no | PubMed IDs (PMIDs), comma-separated, e.g. 33301246,32109013. |
| `retstart` | query | no | — |
| `retmax` | query | no | — |

### `pubmed_fetch_abstracts`

`GET /entrez/eutils/efetch.fcgi?db=pubmed&rettype=abstract&retmode=text` · reads

Returns articles as plain text as PubMed shows them: citation, title, authors with affiliations, abstract and IDs.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | query | no | PubMed IDs (PMIDs), comma-separated, e.g. 33301246,32109013. |

### `pubmed_fetch_records`

`GET /entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml` · reads

Returns the full PubMed XML records: abstract sections, MeSH headings, keywords, affiliations, grants, publication types and references where deposited.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | query | no | PubMed IDs (PMIDs), comma-separated, e.g. 33301246,32109013. |
| `retstart` | query | no | — |
| `retmax` | query | no | — |

### `pubmed_find_similar_articles`

`GET /entrez/eutils/elink.fcgi?dbfrom=pubmed&db=pubmed&cmd=neighbor_score&retmode=json` · reads

Lists articles PubMed computes as similar to each given article, with a score, highest first.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | query | no | PubMed IDs (PMIDs), comma-separated, e.g. 33301246,32109013. |

### `pubmed_find_citing_articles`

`GET /entrez/eutils/elink.fcgi?dbfrom=pubmed&db=pubmed&linkname=pubmed_pubmed_citedin&retmode=json` · reads

Lists the PubMed articles that cite a given article, as PMIDs (citations PubMed Central knows of).

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | query | no | PubMed IDs (PMIDs), comma-separated, e.g. 33301246,32109013. |

### `pubmed_find_references`

`GET /entrez/eutils/elink.fcgi?dbfrom=pubmed&db=pubmed&linkname=pubmed_pubmed_refs&retmode=json` · reads

Lists the PubMed articles a given article cites, as PMIDs, where its reference list was deposited.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | query | no | PubMed IDs (PMIDs), comma-separated, e.g. 33301246,32109013. |

### `pubmed_find_pmc_articles`

`GET /entrez/eutils/elink.fcgi?dbfrom=pubmed&db=pmc&linkname=pubmed_pmc&retmode=json` · reads

Returns the PubMed Central IDs of the free full-text copies of given articles, where one exists.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | query | no | PubMed IDs (PMIDs), comma-separated, e.g. 33301246,32109013. |

### `pubmed_get_full_text_links`

`GET /entrez/eutils/elink.fcgi?dbfrom=pubmed&cmd=prlinks&retmode=json` · reads

Returns the publisher and other full-text links for given articles, each with its provider and whether access is free or paid.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | query | no | PubMed IDs (PMIDs), comma-separated, e.g. 33301246,32109013. |

### `pubmed_get_database_info`

`GET /entrez/eutils/einfo.fcgi?db=pubmed&retmode=json` · reads

Returns PubMed's record count, last update and its search fields and link names, which search_articles' [field] tags may use.

It takes no parameters.

### `pubmed_spell_check`

`GET /entrez/eutils/espell.fcgi?db=pubmed` · reads

Returns PubMed's spelling suggestion for a query, as XML in CorrectedQuery.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `term` | query | no | The query to check. |

### `pubmed_match_citations`

`GET /entrez/eutils/ecitmatch.cgi?db=pubmed&retmode=xml` · reads

Finds the PMIDs of citations given as journal|year|volume|first page|author|your key|, one per line; each line comes back with the PMID added.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `bdata` | query | no | Citations as journal_title\|year\|volume\|first_page\|author_name\|your_key\| with a %0D between citations, e.g. proc natl acad sci u s a\|1991\|88\|3248\|mann bj\|Art1\|. |

### `pubmed_search_pmc`

`GET /entrez/eutils/esearch.fcgi?db=pmc&retmode=json` · reads

Searches the full text of PubMed Central's free articles and returns PMC IDs and the total count.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `term` | query | no | The query, in Entrez syntax. |
| `field` | query | no | A search field the whole term is limited to. |
| `datetype` | query | no | The date mindate and maxdate apply to, e.g. pdat. |
| `mindate` | query | no | The first date, YYYY, YYYY/MM or YYYY/MM/DD; needs maxdate. |
| `maxdate` | query | no | The last date; needs mindate. |
| `retstart` | query | no | The offset of the first ID returned, from 0. |
| `retmax` | query | no | IDs to return, 20 by default. |

### `pubmed_fetch_pmc_article`

`GET /entrez/eutils/efetch.fcgi?db=pmc` · reads

Returns a PubMed Central article's full text as JATS XML: body sections, figures' captions, tables and references.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | query | no | PMC IDs without the PMC prefix, e.g. 7745181, comma-separated. |

## How does the server sign in?

The API takes no key.

What to have ready: No key: the E-utilities are public. Without a key NCBI allows three requests a second; an NCBI account's API key raises that to ten, but the host does not send one here.

What the form asks for once the tile is picked:

- **Upstream Auth Header** stays empty: the API takes no key.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `pubmed_search_articles` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/pubmed/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"pubmed_search_articles","arguments":{"term":"crispr sickle cell","retmax":"3","sort":"relevance","datetype":"pdat","mindate":"2023","maxdate":"2025"}}}'
```

The server makes `GET /entrez/eutils/esearch.fcgi` on PubMed (NCBI E-utilities) with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<PubMed (NCBI E-utilities)'s JSON answer, as text>"
      }
    ]
  }
}
```

Recorded answer: an ESearch result with `count` 255 and three PMIDs, in the live read of 2026-12-26 recorded below.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

Nothing for normal use. The E-utilities at `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/` are public and answer without a key.

An optional API key raises the limit from three to ten requests a second. It comes from an NCBI account: sign in, click the username at the top right of any NCBI page to open Settings, and under "API Key Management" click "Create an API Key"; one key per account. Source: https://ncbiinsights.ncbi.nlm.nih.gov/2017/11/02/new-api-keys-for-the-e-utilities/

## How sign-in works

There is none in this definition: auth is an empty header. NCBI takes its key only as the `api_key` query parameter, never a header. The host could send it with `{"query": "api_key"}`, but that would make a key mandatory for every customer, so the definition leaves it out; a customer with heavy use can switch the auth to `{"query": "api_key"}`.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **PubMed (NCBI E-utilities)** tile.
2. Enter the address (`https://eutils.ncbi.nlm.nih.gov` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "pubmed"
  }
]
```

```bash
ONTOLOGY_URL=https://ontology.school.edu ONTOLOGY_PLATFORM=<platform> ONTOLOGY_TOKEN=<admin token> \
  node scripts/seed.mjs systems.json
```

It then shows under **Systems** beside every other system. More in [seeding systems](README.md#seeding-systems-into-a-deployment).

## Connect an agent on os.ibl.ai

Open the deployed server in the console and press **Attach** under **Connect**, pick the agent and the toolsets it may use, then ask the agent a question only this system can answer. The call shows under the server's **Activity** tab. Steps, and the same from the agent's own settings: [connecting agents](../guides/connect-agents.md).

![A deployed server's page, the demo's `institution` server: its endpoint, its tool count and the Connect tab's snippets](screenshots/_deployed-server.png)

![A tool run in the demo server's Playground, with the same sign-in a client would use](screenshots/_playground.png)

## Connect it to Claude, ChatGPT, Gemini and other clients

Once PubMed (NCBI E-utilities)'s tools are in a deployed server (here named `pubmed`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/pubmed/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `pubmed_search_articles` and so on, only those in the toolsets the key reaches.

The examples use the host `ontology.school.edu`; put your own host, platform and key in their place. Keep the key in an environment variable where the client allows it.

| Client | Sends the header | Reaches a localhost server | Fits |
| --- | --- | --- | --- |
| Claude Code | yes | yes | yes |
| Claude Desktop, claude.ai (custom connector) | yes, as an API key | no: it connects from Anthropic's cloud | yes, on a public HTTPS address on port 443 |
| Claude Desktop (local config, through `mcp-remote`) | yes | yes | yes |
| ChatGPT (developer mode app) | no: OAuth or no sign-in only | no | no |
| OpenAI Responses API (`mcp` tool) | yes, in `headers` | no: it connects from OpenAI | yes, on a public HTTPS address |
| Gemini CLI | yes | yes | yes |
| opencode | yes | yes | yes |
| Cursor | yes | yes | yes |
| VS Code (Copilot agent mode) | yes | yes | yes |

### Claude Code

```bash
claude mcp add --transport http pubmed https://ontology.school.edu/<platform>/pubmed/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"pubmed": {"type": "http", "url": "https://ontology.school.edu/<platform>/pubmed/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `PubMed (NCBI E-utilities)` and the URL `https://ontology.school.edu/<platform>/pubmed/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "pubmed": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/pubmed/mcp",
        "--header",
        "Authorization:${AUTH_HEADER}"
      ],
      "env": {
        "AUTH_HEADER": "Api-Token <ibl.ai platform token>"
      }
    }
  }
}
```

Source: https://github.com/geelen/mcp-remote

### ChatGPT

ChatGPT's developer-mode apps (custom MCP servers) offer OAuth, no authentication, or either; they cannot send this server's `Api-Token` header, so ChatGPT itself cannot connect to it today. Source: https://developers.openai.com/api/docs/guides/developer-mode

With the OpenAI API, the Responses API's `mcp` tool does send a header. OpenAI calls the server from its own side, so it must be on a public HTTPS address:

```json
{
  "model": "<model>",
  "input": "Which tools do you have from PubMed (NCBI E-utilities)?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "pubmed",
      "server_url": "https://ontology.school.edu/<platform>/pubmed/mcp",
      "headers": {
        "Authorization": "Api-Token <ibl.ai platform token>"
      },
      "require_approval": "always"
    }
  ]
}
```

`require_approval` is `always` by default; `never`, or a list of tool names, relaxes it, and `allowed_tools` keeps the model to some tools. Sources: https://developers.openai.com/api/docs/guides/tools-connectors-mcp and https://developers.openai.com/api/reference/resources/responses/methods/create

### Gemini CLI

`~/.gemini/settings.json` (every project) or `.gemini/settings.json` (this project); `httpUrl` is streamable HTTP:

```json
{
  "mcpServers": {
    "pubmed": {
      "httpUrl": "https://ontology.school.edu/<platform>/pubmed/mcp",
      "headers": {
        "Authorization": "Api-Token <ibl.ai platform token>"
      }
    }
  }
}
```

Source: https://geminicli.com/docs/tools/mcp-server/

### opencode

`opencode.json` in the project, or the global config; current opencode puts servers under `mcp.servers` and needs `oauth: false` for a server signed in by a header, since it tries OAuth on remote servers otherwise:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "pubmed": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/pubmed/mcp",
        "oauth": false,
        "headers": {
          "Authorization": "Api-Token {env:ONTOLOGY_TOKEN}"
        }
      }
    }
  }
}
```

Source: https://opencode.ai/docs/mcp-servers/

### Cursor

`~/.cursor/mcp.json` (every project) or `.cursor/mcp.json` (this project):

```json
{
  "mcpServers": {
    "pubmed": {
      "url": "https://ontology.school.edu/<platform>/pubmed/mcp",
      "headers": {
        "Authorization": "Api-Token ${env:ONTOLOGY_TOKEN}"
      }
    }
  }
}
```

Source: https://cursor.com/docs/mcp

### VS Code (GitHub Copilot agent mode)

`.vscode/mcp.json` in the workspace, or the `mcp.json` of your user profile; VS Code asks for the key once and keeps it:

```json
{
  "inputs": [
    {
      "type": "promptString",
      "id": "ontology-token",
      "description": "ibl.ai platform token",
      "password": true
    }
  ],
  "servers": {
    "pubmed": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/pubmed/mcp",
      "headers": {
        "Authorization": "Api-Token ${input:ontology-token}"
      }
    }
  }
}
```

Source: https://code.visualstudio.com/docs/agents/reference/mcp-configuration

More, with Codex CLI and your own code: [connecting agents and clients](../guides/connect-agents.md).
A worked run with a real client, with screenshots: [connecting opencode](../guides/connect-opencode.md).

## Quirks

- **One host, fixed values.** Every tool calls one of `esearch.fcgi`, `esummary.fcgi`, `efetch.fcgi`, `elink.fcgi`, `einfo.fcgi`, `espell.fcgi` or `ecitmatch.cgi`; the database (`db=pubmed` or `db=pmc`), the link (`linkname`, `cmd`) and the format (`retmode`, `rettype`) are `fixed` values the agent never sees.
- **Formats.** ESearch, ESummary, ELink and EInfo are asked for JSON. EFetch for PubMed answers text (`fetch_abstracts`) or XML (`fetch_records`); `fetch_pmc_article` answers JATS XML; `spell_check` answers XML only; `match_citations` answers pipe-separated text.
- **Paging stops at 9,999.** `search_articles` returns up to `retmax` PMIDs (20 by default) from `retstart`, but PubMed serves only the first 9,999 PMIDs of any search: live, `retmax=20000` answered 9,999 IDs with "Restrictions achieved. start and count adjusted to 0, 9999", and `retstart=9998&retmax=5` answered one ID. The NLM page's 100,000 ceiling no longer holds for PubMed; narrow the query (dates) instead. ESummary and EFetch take at most 10,000 IDs.
- **sort** values that work were found live: `relevance`, `pub_date`, `Author`, `JournalName`. `journal` and `title` (listed on the NLM page) answered "Unknown sort schema ... ignored".
- **Rate limit:** three requests a second per IP without a key; ten with one (NCBI Insights post above). NCBI also asks large jobs to run on weekends or 9 PM–5 AM Eastern on weekdays.
- **`tool` and `email`** parameters are encouraged by NCBI; the definition does not send them.

## What was verified and how

- **No OpenAPI document exists**; every tool is an `extra` checked against the parameter reference. NCBI's own book (https://www.ncbi.nlm.nih.gov/books/NBK25499/) answered with a browser-check page to automated requests and was not read. Parameters were checked against NLM's E-utilities page, https://www.nlm.nih.gov/dataguide/eutilities/utilities.html (which says it is no longer updated), and every tool was then called live.
- `node scripts/library.mjs pubmed --check` passes.
- **Live reads, no key, 2026-12-26 — 14 of 14 tools returned data:**
  - `search_articles`: `esearch.fcgi?db=pubmed&retmode=json&term=crispr+sickle+cell&retmax=3&sort=relevance&datetype=pdat&mindate=2023&maxdate=2025` answered `count 255` and three PMIDs.
  - `get_summaries`: `esummary.fcgi?db=pubmed&retmode=json&id=33301246,32109013` answered both summaries.
  - `fetch_abstracts`: `efetch.fcgi?db=pubmed&rettype=abstract&retmode=text&id=33301246` answered the citation and abstract.
  - `fetch_records`: `efetch.fcgi?db=pubmed&retmode=xml&id=33301246` answered a PubmedArticleSet.
  - `find_similar_articles`: `elink.fcgi?dbfrom=pubmed&db=pubmed&cmd=neighbor_score&retmode=json&id=33301246` answered scored links.
  - `find_citing_articles`: `linkname=pubmed_pubmed_citedin` answered a list of citing PMIDs.
  - `find_references`: `linkname=pubmed_pubmed_refs` answered seven PMIDs (this link name is not on the NLM page; it works).
  - `find_pmc_articles`: `db=pmc&linkname=pubmed_pmc` answered PMC 7745181.
  - `get_full_text_links`: `cmd=prlinks&retmode=json` answered provider links (NEJM via Atypon, PMC).
  - `get_database_info`: `einfo.fcgi?db=pubmed&retmode=json` answered count 41,641,623 and the field list.
  - `spell_check`: `espell.fcgi?db=pubmed&term=asthmaa+childen` answered CorrectedQuery "asthma children".
  - `match_citations`: `ecitmatch.cgi?db=pubmed&retmode=xml&bdata=proc+natl+acad+sci+u+s+a|1991|88|3248|mann+bj|Art1|` answered PMID 2014248.
  - `search_pmc`: `esearch.fcgi?db=pmc&retmode=json&term=crispr+sickle+cell&retmax=2` answered count 6330.
  - `fetch_pmc_article`: `efetch.fcgi?db=pmc&id=7757073` answered a pmc-articleset with the article.

## Not verified

- NCBI's own E-utilities reference (NBK25499) was not read: it is behind a browser check for automated clients. The NLM page used instead says it is no longer maintained.
- `retmax` above 10,000 on ESearch, `reldate`, `field` and `rettype=count` were not exercised live.
- The api_key path was not tried (no key was made).

## Free test access

No account needed: https://eutils.ncbi.nlm.nih.gov/entrez/eutils/einfo.fcgi?db=pubmed&retmode=json answers openly. A free NCBI account (https://account.ncbi.nlm.nih.gov/) gives an API key.
