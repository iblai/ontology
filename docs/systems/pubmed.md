# How to connect ibl.ai to PubMed (NCBI E-utilities)

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves PubMed (NCBI E-utilities) as 14 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read PubMed (NCBI E-utilities) with the credentials you gave the server, which stay on it.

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

## How does the server sign in?

The API takes no key.

What to have ready: No key: the E-utilities are public. Without a key NCBI allows three requests a second; an NCBI account's API key raises that to ten, but the host does not send one here.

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
