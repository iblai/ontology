# How to connect ibl.ai to Blackbaud Raiser's Edge NXT

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Blackbaud Raiser's Edge NXT as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Blackbaud Raiser's Edge NXT with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The Blackbaud Raiser's Edge NXT tile picked under Systems, beside the HTTP API form it fills: name `raisers-edge-nxt`, base URL `https://api.sky.blackbaud.com`, the sign-in fields, the hint and the first endpoints](screenshots/raisers-edge-nxt.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `search_constituents` | `GET /constituent/v1/constituents/search` | Finds constituents by name, email, phone or lookup ID. |
| `list_constituents` | `GET /constituent/v1/constituents` | Lists constituents; narrows by constituent code, list, postal code or change date. |
| `get_constituent` | `GET /constituent/v1/constituents/{constituent_id}` | Returns one constituent: name, type, primary address, email and phone. |
| `get_lifetime_giving` | `GET /constituent/v1/constituents/{constituent_id}/givingsummary/lifetimegiving` | Returns a constituent's lifetime giving totals. |
| `list_relationships` | `GET /constituent/v1/constituents/{constituent_id}/relationships` | Lists a constituent's relationships to people and organizations. |
| `list_educations` | `GET /constituent/v1/constituents/{constituent_id}/educations` | Lists a constituent's education records: schools, class years and degrees. |
| `list_constituent_codes` | `GET /constituent/v1/constituents/{constituent_id}/constituentcodes` | Lists a constituent's codes, such as Alumni, Parent or Board Member. |
| `list_notes` | `GET /constituent/v1/constituents/{constituent_id}/notes` | Lists the notes recorded on a constituent. |
| `list_actions` | `GET /constituent/v1/constituents/{constituent_id}/actions` | Lists a constituent's actions: calls, meetings, tasks and other contacts. |
| `list_gifts` | `GET /gift/v1/gifts` | Lists gifts; narrows by constituent, date, amount, type, fund, campaign or appeal. |
| `get_gift` | `GET /gift/v1/gifts/{gift_id}` | Returns one gift: amount, date, type, splits across funds, and soft credits. |
| `list_opportunities` | `GET /opportunity/v1/opportunities` | Lists major-gift opportunities; narrows to one constituent or by text. |
| `get_opportunity` | `GET /opportunity/v1/opportunities/{opportunity_id}` | Returns one opportunity: ask and expected amounts, status, purpose and fundraisers. |
| `list_campaigns` | `GET /fundraising/v1/campaigns` | Lists fundraising campaigns. |
| `list_funds` | `GET /fundraising/v1/funds` | Lists funds that gifts are designated to. |

In a deployment each tool's name starts with the system's, e.g. `raisers_edge_nxt_search_constituents`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `raisers_edge_nxt_search_constituents`

`GET /constituent/v1/constituents/search` · reads

Finds constituents by name, email, phone or lookup ID.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `search_text` | query | no | The text to search for. If the search_text is a lookup_id, set the search_field to "lookup_id". If the search_text is an email address, set the search_field to "email_address". |
| `search_field` | query | no | Represents a field to search on. Currently, it supports lookup_id and email_address. Set search_field to lookup_id or email_address and then set search_text to the lookup_id or email_address to find. By default, setting the search_field to email_address will return both constituent and non-constitue |
| `strict_search` | query | no | Set this parameter to "true" to exclude constituents whose names sound like the search text but are spelled differently. |
| `include_inactive` | query | no | Set this parameter to "true" to include inactive constituents in the response. |
| `fundraiser_status` | query | no | Represents a comma-separated list of fundraiser statuses. Returns constituents if any of the specified fundraiser statuses match the constituent's fundraiser status. For example, "fundraiser_status=Active,None" returns constituents whose fundraiser status that matches Active or None. Valid values fo |
| `limit` | query | no | Represents the number of records to return. The default is 500. The maximum is 5000. |
| `offset` | query | no | Represents the number of records to skip. For use with pagination. |

### `raisers_edge_nxt_list_constituents`

`GET /constituent/v1/constituents` · reads

Lists constituents; narrows by constituent code, list, postal code or change date.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `constituent_code` | query | no | Represents a list of constituent codes. Returns constituents if any of the specified constituent codes match any of their assigned constituent codes, even if the current date is not within the date range for that constituent code. For example, "constituent_code=Board Member&amp;constituent_code=Volu |
| `list_id` | query | no | Defines a list identifier used to filter the set of constituents to those included in the specified list. If this value is set, other specified filters will be ignored. |
| `postal_code` | query | no | Represents a comma-separated list of postal codes. Returns constituents if any of the specified postal codes match the postal code for their preferred address. For example, "postal_code=99577,14623" returns constituents whose preferred address has a postal code that matches or starts with 99577 or 1 |
| `include_inactive` | query | no | Set this parameter to "true" to include inactive constituents in the response. Default value is "false". |
| `include_deceased` | query | no | Set this parameter to "true" to include deceased constituents in the response. Default value is "false". |
| `date_added` | query | no | Represents a filter for results created on or after the specified date. Adds the sort_token parameter to the next_link URL to ensure that constituents are stably sorted. The filter respects time offsets from UTC per the ISO-8601 format: 2016-05-05T17:59:31.1600745-04:00. |
| `last_modified` | query | no | Represents a filter for results modified on or after the specified date. Adds the sort_token parameter to the next_link URL to ensure that constituents are stably sorted. The filter respects time offsets from UTC per the ISO-8601 format: 2016-05-05T17:59:31.1600745-04:00. |
| `sort_token` | query | no | Represents a token filter to provide the next stable-sorted list of results and to ensure that the order persists even if changes occur while working through a paginated list. The token is provided on the next_link collection response property when the request specifies the sort_token filter. The la |
| `sort` | query | no | Represents a list of fields to sort the results by. Returns a list that sorts constituents based on the supplied fields. Results are in ascending order by default, and a '-' sign denotes descending order. For example, "sort=date_added,-last" sorts constituents by the "date_added" field in ascending  |
| `limit` | query | no | Represents the number of records to return. The default is 500. The maximum is 5000. |
| `offset` | query | no | Represents the number of records to skip. For use with pagination. |

### `raisers_edge_nxt_get_constituent`

`GET /constituent/v1/constituents/{constituent_id}` · reads

Returns one constituent: name, type, primary address, email and phone.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `constituent_id` | path | yes | The immutable system record ID of the constituent for whom information is to be retrieved. |

### `raisers_edge_nxt_get_lifetime_giving`

`GET /constituent/v1/constituents/{constituent_id}/givingsummary/lifetimegiving` · reads

Returns a constituent's lifetime giving totals.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `constituent_id` | path | yes | The immutable system record ID of the constituent to retrieve the lifetime giving information for. |

### `raisers_edge_nxt_list_relationships`

`GET /constituent/v1/constituents/{constituent_id}/relationships` · reads

Lists a constituent's relationships to people and organizations.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `constituent_id` | path | yes | The immutable system record ID of the constituent to retrieve the relationships for. |
| `limit` | query | no | Represents the number of relationship records to return. The default is 500. There is no maximum. |
| `offset` | query | no | Represents the number of relationship records to skip. |

### `raisers_edge_nxt_list_educations`

`GET /constituent/v1/constituents/{constituent_id}/educations` · reads

Lists a constituent's education records: schools, class years and degrees.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `constituent_id` | path | yes | The immutable system record ID of the constituent to retrieve the education items for. |

### `raisers_edge_nxt_list_constituent_codes`

`GET /constituent/v1/constituents/{constituent_id}/constituentcodes` · reads

Lists a constituent's codes, such as Alumni, Parent or Board Member.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `constituent_id` | path | yes | The immutable system record ID of the constituent to retrieve the constituent codes for. |

### `raisers_edge_nxt_list_notes`

`GET /constituent/v1/constituents/{constituent_id}/notes` · reads

Lists the notes recorded on a constituent.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `constituent_id` | path | yes | The immutable system record ID of the constituent to retrieve the notes for. |

### `raisers_edge_nxt_list_actions`

`GET /constituent/v1/constituents/{constituent_id}/actions` · reads

Lists a constituent's actions: calls, meetings, tasks and other contacts.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `constituent_id` | path | yes | The immutable system record ID of the constituent to retrieve the actions for. |

### `raisers_edge_nxt_list_gifts`

`GET /gift/v1/gifts` · reads

Lists gifts; narrows by constituent, date, amount, type, fund, campaign or appeal.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `constituent_id` | query | no | Represents a list of constituent identifiers. Returns gifts if any of the specified constituent identifiers match any of their constituents. For example, "constituent_id=280&amp;constituent_id=1232" returns gifts with either "280" or "1232" constituent identifiers. |
| `start_gift_date` | query | no | Represents a filter for gifts with a gift date on or after the specified date. If used with end_gift_date, returns gifts with gift dates between both values. |
| `end_gift_date` | query | no | Represents a filter for gifts with a gift date on or before the specified date. If used with start_gift_date, returns gifts with gift dates between both values. |
| `start_gift_amount` | query | no | Represents a filter for gifts with an amount greater than or equal to the specified amount. If used with end_gift_amount, returns gifts with amounts between both values. |
| `end_gift_amount` | query | no | Represents a filter for gifts with an amount less than or equal to the specified amount. If used with start_gift_amount, returns gifts with amounts between both values. |
| `gift_type` | query | no | Represents a list of gift types. Returns gifts if their type matches any specified. For example, "gift_type=MatchingGiftPledge&amp;gift_type=RecurringGift" returns gifts of type MatchingGiftPledge or RecurringGift. Available values are <i>Donation</i>, <i>GiftInKind</i>, <i>MatchingGiftPledge</i>, < |
| `fund_id` | query | no | Represents a list of fund identifiers. Returns gifts if any of the specified fund identifiers match any of their funds. For example, "fund_id=280&amp;fund_id=1232" returns gifts with either "280" or "1232" fund identifiers. |
| `campaign_id` | query | no | Represents a list of campaign identifiers. Returns gifts if any of the specified campaign identifiers match any of their campaigns. For example, "campaign_id=280&amp;campaign_id=1232" returns gifts with either "280" or "1232" campaign identifiers. |
| `appeal_id` | query | no | Represents a list of appeal identifiers. Returns gifts if any of the specified appeal identifiers match any of their appeals. For example, "appeal_id=280&amp;appeal_id=1232" returns gifts with either "280" or "1232" appeal identifiers. |
| `list_id` | query | no | Defines a list identifier used to filter the set of gifts to those included in the specified list. If this value is set, other specified filters will be ignored. |
| `last_modified` | query | no | Represents a filter for gifts modified on or after the specified date. The filter respects time offsets from UTC per the ISO-8601 format: 2016-05-05T17:59:31.1600745-04:00. |
| `sort_token` | query | no | Represents a token filter to provide the next stable-sorted list of gifts. This will be provided on the next_link collection response property when last_modified or sort_token filters are specified on the request. |
| `sort` | query | no | Represents a list of fields to sort the results by. Returns a list that sorts gifts based on the supplied fields. Results are in ascending order by default, and a '-' sign denotes descending order. For example, "sort=date_added,-date" sorts gifts by the "date_added" field in ascending order and then |
| `limit` | query | no | Represents the number of records to return. The default is 500. The maximum is 5000. |
| `offset` | query | no | Represents the number of records to skip. For use with pagination. |

### `raisers_edge_nxt_get_gift`

`GET /gift/v1/gifts/{gift_id}` · reads

Returns one gift: amount, date, type, splits across funds, and soft credits.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `gift_id` | path | yes | The immutable system record ID of the gift to retrieve information for. |

### `raisers_edge_nxt_list_opportunities`

`GET /opportunity/v1/opportunities` · reads

Lists major-gift opportunities; narrows to one constituent or by text.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `constituent_id` | query | no | Represents a list of constituent identifiers. Returns opportunities if any of the specified constituent identifiers match any of their constituents. For example, "constituent_id=280&amp;constituent_id=1232" returns opportunities with either "280" or "1232" constituent identifiers. |
| `search_text` | query | no | Represents a filter for text value fields on each opportunity. |
| `include_inactive` | query | no | Set this parameter to "true" to include inactive opportunities in the response. |
| `list_id` | query | no | Defines a list identifier used to filter the set of opportunities to those included in the specified list. If this value is set, other specified filters will be ignored. |
| `last_modified` | query | no | Represents a filter for opportunities modified on or after the specified date. The filter respects time offsets from UTC per the ISO-8601 format: 2016-05-05T17:59:31.1600745-04:00. |
| `limit` | query | no | Represents the number of records to return. The default is 500. The maximum is 5000. |
| `offset` | query | no | Represents the number of records to skip. For use with pagination. |

### `raisers_edge_nxt_get_opportunity`

`GET /opportunity/v1/opportunities/{opportunity_id}` · reads

Returns one opportunity: ask and expected amounts, status, purpose and fundraisers.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `opportunity_id` | path | yes | The immutable system record ID of the opportunity to retrieve information for. |

### `raisers_edge_nxt_list_campaigns`

`GET /fundraising/v1/campaigns` · reads

Lists fundraising campaigns.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `include_inactive` | query | no | Set this parameter to "true" to include inactive campaigns in the response. |
| `limit` | query | no | Represents the number of records to return. The default is 500. The maximum is 5000. |
| `offset` | query | no | Represents the number of records to skip. For use with pagination. |

### `raisers_edge_nxt_list_funds`

`GET /fundraising/v1/funds` · reads

Lists funds that gifts are designated to.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `include_inactive` | query | no | Set this parameter to "true" to include inactive funds in the response. |
| `limit` | query | no | Represents the number of records to return. The default is 500. The maximum is 5000. |
| `offset` | query | no | Represents the number of records to skip. For use with pagination. |

## How does the server sign in?

OAuth 2.0 with a refresh token the server keeps and renews; token address `https://oauth2.sky.blackbaud.com/token`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it. Every call also carries a second key, `Bb-Api-Subscription-Key: <key>`, from the server's secrets.

What to have ready: A SKY application's ID and secret, a refresh token from an environment admin's authorization of that app, and a SKY API subscription key, which the host sends as Bb-Api-Subscription-Key beside the token.

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Refresh token**.
- **Token URL**, filled with `https://oauth2.sky.blackbaud.com/token`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `RAISERS_EDGE_NXT_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**.
- **Refresh Token**: required; it goes to the platform's env file on the server (mode 0600) as `RAISERS_EDGE_NXT_OAUTH_REFRESH_TOKEN`, read by the gateway alone, which renews it.
- **Credentials in the body** unticked: the client ID and secret go in a Basic header.
- **Second Key Header**, filled with `Bb-Api-Subscription-Key: `: add the key after it. It goes to the platform's env file on the server (mode 0600) as `RAISERS_EDGE_NXT_API_KEY`.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `raisers_edge_nxt_search_constituents` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/raisers-edge-nxt/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"raisers_edge_nxt_search_constituents","arguments":{}}}'
```

The server makes `GET /constituent/v1/constituents/search` on Blackbaud Raiser's Edge NXT with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<Blackbaud Raiser's Edge NXT's JSON answer, as text>"
      }
    ]
  }
}
```

The text is Blackbaud Raiser's Edge NXT's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

Four things: an application ID, its secret, a refresh token, and a SKY API subscription key.

1. A SKY Developer account at https://developer.blackbaud.com/skyapi (sign in with a Blackbaud ID). Blackbaud's docs say access to a Blackbaud environment is required to sign up for an API subscription.
2. A subscription to SKY API's standard APIs: the developer account's "My subscriptions" page shows a primary and a secondary subscription key. Either works; Blackbaud recommends rotating them at least every 90 days.
3. An application registered under "My applications" (https://developer.blackbaud.com/skyapi/docs/applications/createapp). It gives an application ID (the OAuth client ID) and an application secret, and holds the redirect URI used once to sign in.
4. An environment administrator connects the application to the Raiser's Edge NXT environment: Blackbaud Marketplace, Manage (https://app.blackbaud.com/marketplace/manage), "Connect app", enter the application ID, "Connect".
5. A user of that environment signs in once through the authorization code flow (https://oauth2.sky.blackbaud.com/authorization, then the token endpoint) to produce the first refresh token. Docs: https://developer.blackbaud.com/skyapi/docs/authorization/auth-code-flow/confidential-application. The calls then run with that user's Raiser's Edge NXT rights, so a user with read-only rights is the right choice.

## How sign-in works

Renewal, which the host does:

```
POST https://oauth2.sky.blackbaud.com/token
Authorization: Basic base64(application_id:application_secret)
Content-Type: application/x-www-form-urlencoded

grant_type=refresh_token&refresh_token=<refresh token>
```

The answer holds an access token (60 minutes) and a new refresh token. Each call then needs two headers:

```
GET https://api.sky.blackbaud.com/constituent/v1/constituents/search?search_text=Rivera
Authorization: Bearer <access token>
Bb-Api-Subscription-Key: <subscription key>
```

The pick file says `oauth` with grant `refresh_token` and `clientAuth: basic`, which covers the first header. The second is the pick file's `oauth.header`, a second key header the host sends beside the token on every call.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Blackbaud Raiser's Edge NXT** tile.
2. Enter the address (`https://api.sky.blackbaud.com` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "raisers-edge-nxt",
    "clientId": "…",
    "clientSecret": "${RAISERS_EDGE_NXT_SECRET}",
    "refreshToken": "${RAISERS_EDGE_NXT_REFRESH_TOKEN}",
    "key": "${RAISERS_EDGE_NXT_KEY}"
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

Once Blackbaud Raiser's Edge NXT's tools are in a deployed server (here named `raisers-edge-nxt`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/raisers-edge-nxt/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `raisers_edge_nxt_search_constituents` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http raisers-edge-nxt https://ontology.school.edu/<platform>/raisers-edge-nxt/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"raisers-edge-nxt": {"type": "http", "url": "https://ontology.school.edu/<platform>/raisers-edge-nxt/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `Blackbaud Raiser's Edge NXT` and the URL `https://ontology.school.edu/<platform>/raisers-edge-nxt/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "raisers-edge-nxt": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/raisers-edge-nxt/mcp",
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
  "input": "Which tools do you have from Blackbaud Raiser's Edge NXT?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "raisers_edge_nxt",
      "server_url": "https://ontology.school.edu/<platform>/raisers-edge-nxt/mcp",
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
    "raisers-edge-nxt": {
      "httpUrl": "https://ontology.school.edu/<platform>/raisers-edge-nxt/mcp",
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
      "raisers-edge-nxt": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/raisers-edge-nxt/mcp",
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
    "raisers-edge-nxt": {
      "url": "https://ontology.school.edu/<platform>/raisers-edge-nxt/mcp",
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
    "raisers-edge-nxt": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/raisers-edge-nxt/mcp",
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

- Base address `https://api.sky.blackbaud.com`; each API sits under its own prefix with a version: `/constituent/v1`, `/gift/v1`, `/fundraising/v1`, `/opportunity/v1`. The pick file joins each document's paths to its prefix, as the documents' own `servers` entries say.
- Paging is `limit` and `offset`. On `GET /constituents` the default limit is 500 and the maximum 5000 (the parameter's own description in the Constituent document). List answers carry `count`, `value` and `next_link` (the collection schemas in the documents).
- `last_modified` plus `sort_token` is the documented way to page through changes in a stable order: with `last_modified` (or `sort_token`) set, the answer's `next_link` carries a `sort_token`, which the next request passes as `sort_token` (on `list_constituents` and `list_gifts`). A tool cannot follow `next_link` itself; the agent reads `offset` or `sort_token` out of it.
- Rate limit: 10 calls per second; over it, 429 with a wait in the body. A daily quota per subscription tier resets at 0:00 UTC, not on a rolling window.
- Refresh tokens are single-use with a sliding expiry (365 days per Blackbaud's 2019 changelog); every renewal returns a new one, which must replace the old. The host's refresh_token grant keeps the newest one.
- Blackbaud states it may change its OpenAPI definitions without treating that as a breaking change; a rebuild of this definition can shift names in the documents.
- `search_field` takes only `lookup_id` or `email_address`; without it `search_text` matches names, email, phone, address or lookup ID, including sound-alike names.

## What was verified and how

- **Routes, with a real subscription key, 2026-12-26.** With a SKY developer account's free-tier subscription key in `Bb-Api-Subscription-Key` and a dummy bearer token, all 15 tool routes on `https://api.sky.blackbaud.com` answered 401 (the token was refused), while a made-up path under the same API answered 404. `search_constituents` answers 404 without `search_text` and 401 with it, so the route exists and the parameter is required. No record was read: that needs an environment, and the SKY Developer Sandbox request for Raiser's Edge NXT was pending Blackbaud's review on that date.

- The four OpenAPI 3 documents and every path and query parameter in the pick file: fetched from Blackbaud's own API Management export, the address the developer portal's own code uses (`https://bbapiprod.developer.azure-api.net/developer/apis/<api id>?export=true&format=openapi%2Bjson&api-version=2022-04-01-preview`; Constituent 56b76470069a0509c8f1c5b3, Gift 58bdd5edd7dcde06046081d6, Fundraising 58bdd6c8d7dcde06046081d7, Opportunity 58e3b2597c1af25c58b9c4e3). `node scripts/library.mjs raisers-edge-nxt --check` resolves every picked operation and parameter against them.
- Server addresses and the `Bb-Api-Subscription-Key` header (or `subscription-key` query parameter): the `servers` and `securitySchemes` of those same documents.
- Token endpoint, Basic client authentication on renewal, single-use refresh tokens, the 365-day sliding expiry, the 10-calls-per-second limit, the 0:00 UTC quota reset, limit/offset paging, the primary/secondary keys and the Marketplace "Connect app" step: the text of Blackbaud's developer documentation at https://developer.blackbaud.com/skyapi (read from the documentation site's own published bundle, since the pages render in the browser).
- Response fields named in tool descriptions (gift splits and soft credits, opportunity ask and expected amounts): the GiftRead and OpportunityRead schemas in the documents.
- No live read was made: no credentials were used.

## Not verified

- That the four documents' paths answer as written on a live environment.
- The exact daily quota of each subscription tier.
- Whether `next_link` is filled on every page of every list operation picked.

## Free test access

A SKY Developer account is free at https://developer.blackbaud.com/skyapi. Blackbaud runs SKY Developer Cohort sandbox environments, Raiser's Edge NXT among them, for developers without an environment of their own; access is requested by email to the SKY Developer team, as the developer documentation's changelog describes. Nothing was signed up for here.

## Host support needed

Uses the host's second key header beside OAuth (`auth.oauth.header`: `Bb-Api-Subscription-Key: `), its key kept in the server's env file and sent with the refresh-token grant's bearer token on every call.

## Vendor documents the tools were cut from

- https://bbapiprod.developer.azure-api.net/developer/apis/56b76470069a0509c8f1c5b3?export=true&format=openapi%2Bjson&api-version=2022-04-01-preview (version 1.0)
- https://bbapiprod.developer.azure-api.net/developer/apis/58bdd5edd7dcde06046081d6?export=true&format=openapi%2Bjson&api-version=2022-04-01-preview (version 1.0)
- https://bbapiprod.developer.azure-api.net/developer/apis/58bdd6c8d7dcde06046081d7?export=true&format=openapi%2Bjson&api-version=2022-04-01-preview (version 1.0)
- https://bbapiprod.developer.azure-api.net/developer/apis/58e3b2597c1af25c58b9c4e3?export=true&format=openapi%2Bjson&api-version=2022-04-01-preview (version 1.0)
