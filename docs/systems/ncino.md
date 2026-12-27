# nCino and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**nCino has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

**No pick file has been written for `ncino`.** nCino's Bank Operating System runs on Salesforce: its loans, relationships, deposits and documents are records in the customer's Salesforce org. The way to reach them is this library's existing **`salesforce`** system (`scripts/library/salesforce.json`, notes in `scripts/library/notes/salesforce.md`), pointed at the bank's nCino org. nCino's own developer portal does have API references, but the ones for the Bank Operating System are behind an nCino sign-in.

## What the customer provides

For the `salesforce` system, against the bank's nCino org (see `notes/salesforce.md` for the steps):

- The org's My Domain address with the API version, e.g. `https://bank.my.salesforce.com/services/data/v68.0`.
- The consumer key and secret of an External Client App with the client-credentials flow, and a run-as user whose profile and permission sets give read access to the nCino objects the agent needs (nCino's managed-package objects and fields need the nCino permission sets as well as object access).

## How sign-in works

Salesforce OAuth client credentials, exactly as `notes/salesforce.md` describes (verified live there against a Developer Edition org).

## Quirks

- **Find the nCino objects first.** nCino's objects are custom objects of its managed package, with the package's namespace prefix on their API names. Run `salesforce_list_objects`, then `salesforce_describe_object` on the loan, relationship or deposit object, then `salesforce_query` with SOQL over the fields found. The object and field names were not confirmed from an nCino source here, so none are listed.
- **Writes** through `salesforce_create_record` / `salesforce_update_record` bypass nCino's own screens and automation only as far as Salesforce validation rules and triggers allow; on loan records keep the run-as user read-only.

## What was verified and how

- https://developer.ncino.com (a ReadMe portal) answered 200 on 2026-12-26 and lists "U.S. Mortgage", "Platform APIs", "AI Platform", "Consumer Banking", "E-Vault" and "UK Companies & Identity Verification".
- The Bank Operating System references, `https://developer.ncino.com/ncino-external` and `https://developer.ncino.com/ncino-sandbox`, answered 401 and redirected to nCino's sign-in (`ncino.my.site.com/idp/login`), 2026-12-26.
- The E-Vault docs (`https://developer.ncino.com/e-vault/docs/getting-started`) and the nCino Mortgage docs (`https://developer.ncinomortgage.com/mortgage/docs/welcome-beta-testers`) answered 200 without a sign-in. These are separate products (digital promissory-note vault, and the mortgage point-of-sale platform), not the loan-origination system on Salesforce, so they were not built here.
- nCino's GitHub organisation (https://github.com/ncino) holds old forks of front-end libraries and no API document.
- **No live call was made** for nCino; the `salesforce` system itself was verified live (see its notes).

## Not verified

- The nCino object and field API names and the permission sets a read-only integration user needs.
- Anything in the signed-in Consumer Banking or Platform API references.

## Free test access

None found on nCino's pages; the portal's Bank Operating System sections need an nCino customer or partner login. Salesforce offers free Developer Edition orgs (see `notes/salesforce.md`), but they do not include the nCino package.

## Host support needed

None for the Salesforce route. If nCino's signed-in Consumer Banking or Platform APIs are wanted, a customer with portal access should export their OpenAPI documents and sign-in page so they can be checked.
