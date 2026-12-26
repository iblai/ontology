# Mailchimp

Verified: sources

## What the customer provides

- **A Mailchimp Marketing API key**, created in the Mailchimp account's profile under Extras, API keys. Mailchimp's guide: https://mailchimp.com/developer/marketing/guides/quick-start/
- **The base address with the account's data center**, the suffix of the key after the dash: a key ending in `-us21` uses `https://us21.api.mailchimp.com/3.0`.
- Mailchimp API keys have no read-only variant: a key can do anything the account can. The definition holds only reads, but the key itself is not limited. Create a key for this use alone, so it can be revoked without touching anything else.

## How sign-in works

- The key is sent as `Authorization: Bearer <key>`. Mailchimp's authentication docs accept either HTTP Basic (any username, the key as password) or a bearer token; the spec declares Basic. Source: https://mailchimp.com/developer/marketing/docs/fundamentals/#api-structure (read in a browser).

## Quirks

- **Paging** is `count` (default 10, at most 1,000) and `offset`.
- **Members by hash.** `subscriber_hash` is the MD5 hash of the lowercase email address; the spec also accepts the address itself or the contact ID.
- **Member status** values are subscribed, unsubscribed, cleaned, pending, transactional and archived; campaign status values are save, paused, schedule, sending and sent (enums in the spec).
- **Automations** lists classic automations only; Customer Journeys are not in this endpoint.
- **Field selection.** `fields` and `exclude_fields` take dotted paths and keep answers small; lists of members are large without them.

## What was verified and how

- **All 16 operations, paths, parameters and enums** come from Mailchimp's own spec, https://raw.githubusercontent.com/mailchimp/mailchimp-client-lib-codegen/main/spec/marketing.json (version 3.0.91), filtered with the builder. `node scripts/library.mjs mailchimp --check` passes with 16 endpoints.
- **All 16 tools are GET.** None sends, schedules or changes a campaign, or adds, changes or removes a contact.
- **No live read was made.** No Mailchimp account or key was used.

## Not verified

- The exact menu path to the API keys page in the current Mailchimp interface.
- Mailchimp's rate limits: neither the spec nor the pages read state one, so no figure is given.

## Free test access

- Mailchimp's free plan includes API access: sign up at https://login.mailchimp.com/signup/. The sign-up flow itself was not opened, and the free plan's current limits were not checked.
