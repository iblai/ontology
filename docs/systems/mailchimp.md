# How to connect ibl.ai to Mailchimp

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Mailchimp as 16 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Mailchimp with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `ping` | `GET /ping` | Checks that the key and data center work; answers with a health status only. |
| `list_audiences` | `GET /lists` | Lists the account’s audiences (lists) with their member counts and campaign defaults, 10 to a page or up to 1000 by count; offset skips. |
| `get_audience` | `GET /lists/{list_id}` | Returns one audience with its stats: members, unsubscribes, open and click rates. |
| `list_members` | `GET /lists/{list_id}/members` | Lists an audience’s contacts, 10 to a page or up to 1000 by count; status is subscribed, unsubscribed, cleaned, pending, transactional or archived; since_last_changed takes ISO 8601. |
| `get_member` | `GET /lists/{list_id}/members/{subscriber_hash}` | Returns one contact of an audience; subscriber_hash is the MD5 hash of the lowercase email address, the address itself, or the contact_id. |
| `list_member_activity` | `GET /lists/{list_id}/members/{subscriber_hash}/activity-feed` | Lists a contact’s recent activity, newest first: opens, clicks, bounces, sign-ups and more. |
| `list_member_tags` | `GET /lists/{list_id}/members/{subscriber_hash}/tags` | Lists the tags on one contact. |
| `search_members` | `GET /search-members` | Searches contacts by an email address or a first or last name across the account, or in one audience by list_id. |
| `list_segments` | `GET /lists/{list_id}/segments` | Lists an audience’s segments and tags, with their member counts. |
| `list_campaigns` | `GET /campaigns` | Lists campaigns, 10 to a page or up to 1000 by count; status is save, paused, schedule, sending or sent; since_send_time takes ISO 8601. |
| `get_campaign` | `GET /campaigns/{campaign_id}` | Returns one campaign: its audience, settings, send time and summary. |
| `search_campaigns` | `GET /search-campaigns` | Searches campaigns by a text query. |
| `list_reports` | `GET /reports` | Lists the reports of sent campaigns, with opens, clicks, bounces and unsubscribes. |
| `get_report` | `GET /reports/{campaign_id}` | Returns one sent campaign’s report: opens, clicks, bounces, unsubscribes, abuse reports and e-commerce revenue. |
| `list_email_activity` | `GET /reports/{campaign_id}/email-activity` | Lists what each recipient of a campaign did with it: opens, clicks and bounces, with times. |
| `list_automations` | `GET /automations` | Lists the account’s classic automations and their status. |

In a deployment each tool's name starts with the system's, e.g. `mailchimp_ping`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: A Marketing API key from Profile, Extras, API keys; its ending after the dash (us21) is your data center, which goes in the base address.

## What the customer provides

- **A Mailchimp Marketing API key**, created in the Mailchimp account's profile under Extras, API keys. Mailchimp's guide: https://mailchimp.com/developer/marketing/guides/quick-start/
- **The base address with the account's data center**, the suffix of the key after the dash: a key ending in `-us21` uses `https://us21.api.mailchimp.com/3.0`.
- Mailchimp API keys have no read-only variant: a key can do anything the account can. The definition holds only reads, but the key itself is not limited. Create a key for this use alone, so it can be revoked without touching anything else.

## How sign-in works

- The key is sent as `Authorization: Bearer <key>`. Mailchimp's authentication docs accept either HTTP Basic (any username, the key as password) or a bearer token; the spec declares Basic. Source: https://mailchimp.com/developer/marketing/docs/fundamentals/#api-structure (read in a browser).

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Mailchimp** tile.
2. Enter the address, of the shape `https://us21.api.mailchimp.com/3.0` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "mailchimp",
    "baseUrl": "https://us21.api.mailchimp.com/3.0",
    "key": "${MAILCHIMP_KEY}"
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

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/mailchimp/mailchimp-client-lib-codegen/main/spec/marketing.json (version 3.0.91)
