# PubMed (NCBI E-utilities)

Verified: live-all

## What the customer provides

Nothing for normal use. The E-utilities at `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/` are public and answer without a key.

An optional API key raises the limit from three to ten requests a second. It comes from an NCBI account: sign in, click the username at the top right of any NCBI page to open Settings, and under "API Key Management" click "Create an API Key"; one key per account. Source: https://ncbiinsights.ncbi.nlm.nih.gov/2017/11/02/new-api-keys-for-the-e-utilities/

## How sign-in works

There is none in this definition: auth is an empty header. NCBI takes its key only as the `api_key` query parameter, never a header. The host could send it with `{"query": "api_key"}`, but that would make a key mandatory for every customer, so the definition leaves it out; a customer with heavy use can switch the auth to `{"query": "api_key"}`.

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

## Example call

- Tool: `search_articles`
- Arguments: `{"term": "crispr sickle cell", "retmax": "3", "sort": "relevance", "datetype": "pdat", "mindate": "2023", "maxdate": "2025"}`
- Answered: an ESearch result with `count` 255 and three PMIDs, in the live read of 2026-12-26 recorded below.
