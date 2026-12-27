# USAspending.gov

Verified: live-all

## What the customer provides

Nothing. The USAspending.gov API is public, takes no key and no account. The base URL is fixed: `https://api.usaspending.gov`. Reference: https://api.usaspending.gov/docs/endpoints

## How sign-in works

There is no sign-in. The definition's auth is an empty header.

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
