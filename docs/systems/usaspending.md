# How to connect ibl.ai to USAspending.gov

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves USAspending.gov as 13 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read USAspending.gov with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `search_awards` | `POST /api/v2/search/spending_by_award/` | Searches federal awards (contracts, grants, loans and others) by keyword, time period, agency, recipient, place or award type; returns the fields asked for. award_type_codes must name types of one group only. Body: {"filters": {\"time_period\": [{\"start_date\": \"2024-10-01\", \"end_date\": \"2025-09-30\"}], "award_type_codes": ["A","B","C","D"], "keywords": ["cybersecurity"]}, "fields": ["Award ID","Recipient Name","Award Amount","Awarding Agency"], "sort": "Award Amount", "order": "desc", "limit": 10, "page": 1}. |
| `count_awards` | `POST /api/v2/search/spending_by_award_count/` | Counts the awards matching a search, by type: contracts, IDVs, grants, loans, direct payments and other. Body: {"filters": {\"time_period\": [{\"start_date\": \"2024-10-01\", \"end_date\": \"2025-09-30\"}], "keywords": ["cybersecurity"]}}. |
| `spending_by_category` | `POST /api/v2/search/spending_by_category/{category}/` | Totals the spending that matches a search by one category, largest first, e.g. the top recipients of an agency's contracts. Body: {"filters": {\"time_period\": [{\"start_date\": \"2024-10-01\", \"end_date\": \"2025-09-30\"}], "agencies": [{"type": "awarding", "tier": "toptier", "name": "Department of Education"}]}, "limit": 10, "page": 1}. |
| `spending_over_time` | `POST /api/v2/search/spending_over_time/` | Totals the obligations that match a search by fiscal year, quarter, month or calendar year, split by contracts, grants, loans and other. Body: {"group": "fiscal_year", "filters": {"recipient_search_text": ["Johns Hopkins"], \"time_period\": [{\"start_date\": \"2024-10-01\", \"end_date\": \"2025-09-30\"}]}}. |
| `get_award` | `GET /api/v2/awards/{award_id}/` | Returns one award: recipient, agencies, amounts obligated and outlaid, period of performance, place of performance and, for contracts, NAICS and PSC. |
| `list_award_transactions` | `POST /api/v2/transactions/` | Lists an award's transactions (its modifications), each with its date, obligation and description. Body: {"award_id": "CONT_AWD_…", "sort": "action_date", "order": "desc", "limit": 10, "page": 1}. |
| `search_recipients` | `POST /api/v2/recipient/` | Lists recipients by name, UEI or DUNS with each one's level and amount; each has the id get_recipient takes. Body: {"keyword": "Lockheed", "award_type": "all", "sort": "amount", "order": "desc", "limit": 10, "page": 1}. |
| `get_recipient` | `GET /api/v2/recipient/{recipient_id}/` | Returns one recipient's profile: alternate names, UEI, parent, address, business types and its totals for the year asked. |
| `find_recipients` | `POST /api/v2/autocomplete/recipient/` | Suggests recipient names matching some text, for a search's recipient_search_text. Body: {"search_text": "Johns Hopkins", "limit": 10}. |
| `find_agencies` | `POST /api/v2/autocomplete/awarding_agency/` | Suggests awarding agencies matching some text, with each one's toptier code and name. Body: {"search_text": "Education", "limit": 10}. |
| `list_agencies` | `GET /api/v2/references/toptier_agencies/` | Lists every top-tier federal agency with its toptier code, budget authority, obligations and outlays for the current fiscal year. |
| `get_agency` | `GET /api/v2/agency/{toptier_code}/` | Returns an agency's overview: name, abbreviation, mission, website and number of sub-agencies. |
| `list_sub_agencies` | `GET /api/v2/agency/{toptier_code}/sub_agency/` | Lists an agency's sub-agencies with each one's obligations, transaction count and new awards in a fiscal year. |

In a deployment each tool's name starts with the system's, e.g. `usaspending_search_awards`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

The API takes no key.

What to have ready: No key: the USAspending.gov API is public and takes none.

## What the customer provides

Nothing. The USAspending.gov API is public, takes no key and no account. The base URL is fixed: `https://api.usaspending.gov`. Reference: https://api.usaspending.gov/docs/endpoints

## How sign-in works

There is no sign-in. The definition's auth is an empty header.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **USAspending.gov** tile.
2. Enter the address (`https://api.usaspending.gov` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "usaspending"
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

- **Most searches are POSTs with a JSON body.** `search_awards`, `count_awards`, `spending_by_category`, `spending_over_time`, `list_award_transactions`, `search_recipients`, `find_recipients` and `find_agencies` only ask questions, so they are listed in `ask`; each tool's description carries a body example.
- **Trailing slash required.** `GET /api/v2/awards/{award_id}` without the final `/` answered `301`; every path in the definition ends in `/`, as the contracts write them.
- **award_type_codes** in `search_awards` must name types of one group only (contracts A–D, IDVs, grants 02–05, loans 07–08 and so on), per the spending_by_award contract.
- **Time periods** start no earlier than 2007-10-01 for searches; the API says so in `messages` on every search response.
- **Paging.** Searches take `limit` and `page` and answer `page_metadata.hasNext`; `search_recipients` takes up to 1000 per page.
- **Recipient IDs** are hashes with a level suffix (`-P` parent, `-C` child, `-R` recipient); the example ID in the recipient contract (`45700e3c-…-C`) answered "Recipient ID not found", so IDs should come from `search_recipients`.
- **Rate limits:** none published in the contracts read; none hit during testing.

## What was verified and how

- **No OpenAPI document.** The API is documented as API Blueprint contracts in the vendor's repository, https://github.com/fedspendingtransparency/usaspending-api/tree/master/usaspending_api/api_contracts/contracts/v2 . Each tool was checked against its contract: `search/spending_by_award.md`, `search/spending_by_award_count.md`, `search/spending_by_category/recipient.md` (and the category list in `search/spending_by_category/`), `search/spending_over_time.md`, `awards/award_id.md`, `transactions.md`, `recipient.md`, `recipient/recipient_id.md`, `autocomplete/recipient.md`, `autocomplete/awarding_agency.md`, `references/toptier_agencies.md`, `agency/toptier_code.md`, `agency/toptier_code/sub_agency.md`.
- `node scripts/library.mjs usaspending --check` passes.
- **Live calls, no credentials, 2026-12-26 — 13 of 13 tools returned data:**
  - `search_awards`: POST with FY2025 contracts and keyword "cybersecurity", sorted by Award Amount: top result a Lockheed Martin award of $673,293,501.78.
  - `count_awards`: same filters answered `contracts: 945`.
  - `spending_by_category`: `recipient` answered Amentum Technology first; `awarding_subagency` filtered to the Department of Education answered one row.
  - `spending_over_time`: `group=fiscal_year` answered FY2025 aggregated amount.
  - `get_award`: `GET /api/v2/awards/CONT_AWD_H907_9700_SPE2DX16D1500_9700/` answered the delivery order.
  - `list_award_transactions`: POST with that award answered its transaction.
  - `search_recipients`: keyword "Lockheed" answered 287 recipients.
  - `get_recipient`: `GET /api/v2/recipient/b97d19b0-833c-8d8f-3a2c-157d04ea55ef-P/?year=latest` answered Lockheed Martin Corp's profile.
  - `find_recipients`: "Johns Hopkins" answered two names.
  - `find_agencies`: "Education" answered the Department of Education, toptier code 091.
  - `list_agencies`: answered every toptier agency.
  - `get_agency`: `GET /api/v2/agency/091/?fiscal_year=2025` answered the Department of Education's overview.
  - `list_sub_agencies`: `GET /api/v2/agency/091/sub_agency/?fiscal_year=2025&limit=2` answered one sub-agency with obligations.

## Not verified

- Category values other than `recipient` and `awarding_subagency` in `spending_by_category` were not called; the list comes from the contract file names.
- `agency_type=funding` and the sort values of `list_sub_agencies`, and the sort values of `list_award_transactions`, were not exercised; they come from the contracts.

## Free test access

No account needed: https://api.usaspending.gov/api/v2/references/toptier_agencies/ answers openly.
