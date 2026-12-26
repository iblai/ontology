# How to connect ibl.ai to Stripe

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Stripe as 16 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Stripe with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The Stripe tile picked under Systems, beside the HTTP API form it fills: name `stripe`, base URL `https://api.stripe.com`, the sign-in fields, the hint and the first endpoints](screenshots/stripe.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `get_balance` | `GET /v1/balance` | Returns the account’s balance: what is available and what is pending, by currency. |
| `list_balance_transactions` | `GET /v1/balance_transactions` | Lists the movements in the account’s balance, newest first: charges, refunds, fees, payouts; payout narrows to the ones a payout settled. |
| `list_charges` | `GET /v1/charges` | Lists charges, newest first. |
| `search_charges` | `GET /v1/charges/search` | Searches charges with Stripe’s search syntax, e.g. status:'failed' AND created>1735689600; page takes the next_page of the answer before. |
| `get_charge` | `GET /v1/charges/{charge}` | Returns one charge. |
| `list_customers` | `GET /v1/customers` | Lists customers, newest first; email matches one address exactly. |
| `search_customers` | `GET /v1/customers/search` | Searches customers with Stripe’s search syntax, e.g. name~'Rivera' or email:'ana@example.com'; page takes the next_page of the answer before. |
| `get_customer` | `GET /v1/customers/{customer}` | Returns one customer. |
| `list_invoices` | `GET /v1/invoices` | Lists invoices, newest first; status is draft, open, paid, uncollectible or void. |
| `search_invoices` | `GET /v1/invoices/search` | Searches invoices with Stripe’s search syntax, e.g. status:'open' AND total>100000; page takes the next_page of the answer before. |
| `get_invoice` | `GET /v1/invoices/{invoice}` | Returns one invoice. |
| `list_subscriptions` | `GET /v1/subscriptions` | Lists subscriptions; without status it leaves out canceled ones, and status=all returns every one. |
| `list_payouts` | `GET /v1/payouts` | Lists payouts to the account’s bank accounts and cards, newest first. |
| `get_payout` | `GET /v1/payouts/{payout}` | Returns one payout. |
| `list_refunds` | `GET /v1/refunds` | Lists refunds, newest first. |
| `list_disputes` | `GET /v1/disputes` | Lists disputes (chargebacks), newest first. |

In a deployment each tool's name starts with the system's, e.g. `stripe_get_balance`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `stripe_get_balance`

`GET /v1/balance` · reads

Returns the account’s balance: what is available and what is pending, by currency.

It takes no parameters.

### `stripe_list_balance_transactions`

`GET /v1/balance_transactions` · reads

Lists the movements in the account’s balance, newest first: charges, refunds, fees, payouts; payout narrows to the ones a payout settled.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `type` | query | no | Only returns transactions of the given type. One of: `tax_fund`, `adjustment`, `advance`, `advance_funding`, `anticipation_repayment`, `application_fee`, `application_fee_refund`, `charge`, `climate_order_purchase`, `climate_order_refund`, `connect_collection_transfer`, `contribution`, `inbound_tran |
| `currency` | query | no | Only return transactions in a certain currency. Three-letter [ISO currency code](https://www.iso.org/iso-4217-currency-codes.html), in lowercase. Must be a [supported currency](https://stripe.com/docs/currencies). |
| `payout` | query | no | For automatic Stripe payouts only, only returns transactions that were paid out on the specified payout ID. |
| `source` | query | no | Only returns transactions associated with the given object. |
| `limit` | query | no | A limit on the number of objects to be returned. Limit can range between 1 and 100, and the default is 10. |
| `starting_after` | query | no | A cursor for use in pagination. `starting_after` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, ending with `obj_foo`, your subsequent call can include `starting_after=obj_foo` in order to fetch the next page of the list. |
| `ending_before` | query | no | A cursor for use in pagination. `ending_before` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, starting with `obj_bar`, your subsequent call can include `ending_before=obj_bar` in order to fetch the previous page of the list. |

### `stripe_list_charges`

`GET /v1/charges` · reads

Lists charges, newest first.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `customer` | query | no | Only return charges for the customer specified by this customer ID. |
| `payment_intent` | query | no | Only return charges that were created by the PaymentIntent specified by this PaymentIntent ID. |
| `limit` | query | no | A limit on the number of objects to be returned. Limit can range between 1 and 100, and the default is 10. |
| `starting_after` | query | no | A cursor for use in pagination. `starting_after` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, ending with `obj_foo`, your subsequent call can include `starting_after=obj_foo` in order to fetch the next page of the list. |
| `ending_before` | query | no | A cursor for use in pagination. `ending_before` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, starting with `obj_bar`, your subsequent call can include `ending_before=obj_bar` in order to fetch the previous page of the list. |

### `stripe_search_charges`

`GET /v1/charges/search` · reads

Searches charges with Stripe’s search syntax, e.g. status:'failed' AND created>1735689600; page takes the next_page of the answer before.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `query` | query | no | The search query string. See [search query language](https://docs.stripe.com/search#search-query-language) and the list of supported [query fields for charges](https://docs.stripe.com/search#query-fields-for-charges). |
| `limit` | query | no | A limit on the number of objects to be returned. Limit can range between 1 and 100, and the default is 10. |
| `page` | query | no | A cursor for pagination across multiple pages of results. Don't include this parameter on the first call. Use the next_page value returned in a previous response to request subsequent results. |

### `stripe_get_charge`

`GET /v1/charges/{charge}` · reads

Returns one charge.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `charge` | path | yes | — |

### `stripe_list_customers`

`GET /v1/customers` · reads

Lists customers, newest first; email matches one address exactly.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `email` | query | no | A case-sensitive filter on the list based on the customer's `email` field. The value must be a string. |
| `limit` | query | no | A limit on the number of objects to be returned. Limit can range between 1 and 100, and the default is 10. |
| `starting_after` | query | no | A cursor for use in pagination. `starting_after` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, ending with `obj_foo`, your subsequent call can include `starting_after=obj_foo` in order to fetch the next page of the list. |
| `ending_before` | query | no | A cursor for use in pagination. `ending_before` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, starting with `obj_bar`, your subsequent call can include `ending_before=obj_bar` in order to fetch the previous page of the list. |

### `stripe_search_customers`

`GET /v1/customers/search` · reads

Searches customers with Stripe’s search syntax, e.g. name~'Rivera' or email:'ana@example.com'; page takes the next_page of the answer before.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `query` | query | no | The search query string. See [search query language](https://docs.stripe.com/search#search-query-language) and the list of supported [query fields for customers](https://docs.stripe.com/search#query-fields-for-customers). |
| `limit` | query | no | A limit on the number of objects to be returned. Limit can range between 1 and 100, and the default is 10. |
| `page` | query | no | A cursor for pagination across multiple pages of results. Don't include this parameter on the first call. Use the next_page value returned in a previous response to request subsequent results. |

### `stripe_get_customer`

`GET /v1/customers/{customer}` · reads

Returns one customer.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `customer` | path | yes | — |

### `stripe_list_invoices`

`GET /v1/invoices` · reads

Lists invoices, newest first; status is draft, open, paid, uncollectible or void.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `customer` | query | no | Only return invoices for the customer specified by this customer ID. |
| `status` | query | no | The status of the invoice, one of `draft`, `open`, `paid`, `uncollectible`, or `void`. [Learn more](https://docs.stripe.com/billing/invoices/workflow#workflow-overview) |
| `subscription` | query | no | Only return invoices for the subscription specified by this subscription ID. |
| `collection_method` | query | no | The collection method of the invoice to retrieve. Either `charge_automatically` or `send_invoice`. |
| `limit` | query | no | A limit on the number of objects to be returned. Limit can range between 1 and 100, and the default is 10. |
| `starting_after` | query | no | A cursor for use in pagination. `starting_after` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, ending with `obj_foo`, your subsequent call can include `starting_after=obj_foo` in order to fetch the next page of the list. |
| `ending_before` | query | no | A cursor for use in pagination. `ending_before` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, starting with `obj_bar`, your subsequent call can include `ending_before=obj_bar` in order to fetch the previous page of the list. |

### `stripe_search_invoices`

`GET /v1/invoices/search` · reads

Searches invoices with Stripe’s search syntax, e.g. status:'open' AND total>100000; page takes the next_page of the answer before.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `query` | query | no | The search query string. See [search query language](https://docs.stripe.com/search#search-query-language) and the list of supported [query fields for invoices](https://docs.stripe.com/search#query-fields-for-invoices). |
| `limit` | query | no | A limit on the number of objects to be returned. Limit can range between 1 and 100, and the default is 10. |
| `page` | query | no | A cursor for pagination across multiple pages of results. Don't include this parameter on the first call. Use the next_page value returned in a previous response to request subsequent results. |

### `stripe_get_invoice`

`GET /v1/invoices/{invoice}` · reads

Returns one invoice.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `invoice` | path | yes | — |

### `stripe_list_subscriptions`

`GET /v1/subscriptions` · reads

Lists subscriptions; without status it leaves out canceled ones, and status=all returns every one.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `customer` | query | no | The ID of the customer whose subscriptions you're retrieving. |
| `status` | query | no | The status of the subscriptions to retrieve. Passing in a value of `canceled` will return all canceled subscriptions, including those belonging to deleted customers. Pass `ended` to find subscriptions that are canceled and subscriptions that are expired due to [incomplete payment](https://docs.strip |
| `price` | query | no | Filter for subscriptions that contain this recurring price ID. |
| `collection_method` | query | no | The collection method of the subscriptions to retrieve. Either `charge_automatically` or `send_invoice`. |
| `limit` | query | no | A limit on the number of objects to be returned. Limit can range between 1 and 100, and the default is 10. |
| `starting_after` | query | no | A cursor for use in pagination. `starting_after` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, ending with `obj_foo`, your subsequent call can include `starting_after=obj_foo` in order to fetch the next page of the list. |
| `ending_before` | query | no | A cursor for use in pagination. `ending_before` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, starting with `obj_bar`, your subsequent call can include `ending_before=obj_bar` in order to fetch the previous page of the list. |

### `stripe_list_payouts`

`GET /v1/payouts` · reads

Lists payouts to the account’s bank accounts and cards, newest first.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `status` | query | no | Only return payouts that have the given status: `pending`, `paid`, `failed`, or `canceled`. |
| `destination` | query | no | The ID of an external account - only return payouts sent to this external account. |
| `limit` | query | no | A limit on the number of objects to be returned. Limit can range between 1 and 100, and the default is 10. |
| `starting_after` | query | no | A cursor for use in pagination. `starting_after` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, ending with `obj_foo`, your subsequent call can include `starting_after=obj_foo` in order to fetch the next page of the list. |
| `ending_before` | query | no | A cursor for use in pagination. `ending_before` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, starting with `obj_bar`, your subsequent call can include `ending_before=obj_bar` in order to fetch the previous page of the list. |

### `stripe_get_payout`

`GET /v1/payouts/{payout}` · reads

Returns one payout.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `payout` | path | yes | — |

### `stripe_list_refunds`

`GET /v1/refunds` · reads

Lists refunds, newest first.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `charge` | query | no | Only return refunds for the charge specified by this charge ID. |
| `payment_intent` | query | no | Only return refunds for the PaymentIntent specified by this ID. |
| `limit` | query | no | A limit on the number of objects to be returned. Limit can range between 1 and 100, and the default is 10. |
| `starting_after` | query | no | A cursor for use in pagination. `starting_after` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, ending with `obj_foo`, your subsequent call can include `starting_after=obj_foo` in order to fetch the next page of the list. |
| `ending_before` | query | no | A cursor for use in pagination. `ending_before` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, starting with `obj_bar`, your subsequent call can include `ending_before=obj_bar` in order to fetch the previous page of the list. |

### `stripe_list_disputes`

`GET /v1/disputes` · reads

Lists disputes (chargebacks), newest first.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `charge` | query | no | Only return disputes associated to the charge specified by this charge ID. |
| `payment_intent` | query | no | Only return disputes associated to the PaymentIntent specified by this PaymentIntent ID. |
| `limit` | query | no | A limit on the number of objects to be returned. Limit can range between 1 and 100, and the default is 10. |
| `starting_after` | query | no | A cursor for use in pagination. `starting_after` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, ending with `obj_foo`, your subsequent call can include `starting_after=obj_foo` in order to fetch the next page of the list. |
| `ending_before` | query | no | A cursor for use in pagination. `ending_before` is an object ID that defines your place in the list. For instance, if you make a list request and receive 100 objects, starting with `obj_bar`, your subsequent call can include `ending_before=obj_bar` in order to fetch the previous page of the list. |

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: A restricted API key (rk_live_…) with Read access to the resources below, from Developers, API keys in the Stripe Dashboard.

What the form asks for once the tile is picked:

- **Upstream Auth Header**, filled with `Authorization: Bearer `: add the key after it. On save the key goes to the platform's env file on the server (mode 0600) as `STRIPE_API_KEY`; the stored definition keeps only `Authorization: Bearer ${STRIPE_API_KEY}`.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `stripe_get_balance` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/stripe/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"stripe_get_balance","arguments":{}}}'
```

The server makes `GET /v1/balance` on Stripe with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<Stripe's JSON answer, as text>"
      }
    ]
  }
}
```

The text is Stripe's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

- **A restricted secret key, read-only.** In the Stripe Dashboard, open the API keys page (https://dashboard.stripe.com/apikeys) and choose **Create secret key**.
  1. On **Choose how you'll use this key**, pick the option that fits. Stripe offers one for giving an AI agent access; keys tagged that way are subject to Stripe's approval rules.
  2. On **Assign permissions to your key**, choose custom permissions and give **Read** (never Write) to: Balance, Balance transactions, Charges, Customers, Invoices, Subscriptions, Payouts, Refunds and Disputes. Leave everything else at None.
  3. Name the key, create it and copy it at once: in live mode Stripe shows it one time only.
  - Such a key starts with `rk_live_` (or `rk_test_` in a sandbox).
  - Stripe recommends attaching an **access policy** (allowed IPs or ASNs) to every live key.
  - Source: https://docs.stripe.com/keys (sections "Create a secret key", "Assign permissions to a secret key", "Access policies").
- **No base URL to choose.** Every account uses `https://api.stripe.com`.

## How sign-in works

- **One fixed header** on every request: `Authorization: Bearer rk_live_…`.
- Stripe's reference describes HTTP Basic with the key as the user name as the main method, and states that bearer auth works too: "use `-H "Authorization: Bearer <<YOUR_SECRET_KEY>>"` instead of `-u`". Source: https://docs.stripe.com/api/authentication
- No token exchange, nothing expires unless the customer rotates or expires the key.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Stripe** tile.
2. Enter the address (`https://api.stripe.com` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "stripe",
    "key": "${STRIPE_KEY}"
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

Once Stripe's tools are in a deployed server (here named `stripe`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/stripe/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `stripe_get_balance` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http stripe https://ontology.school.edu/<platform>/stripe/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"stripe": {"type": "http", "url": "https://ontology.school.edu/<platform>/stripe/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `Stripe` and the URL `https://ontology.school.edu/<platform>/stripe/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "stripe": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/stripe/mcp",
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
  "input": "Which tools do you have from Stripe?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "stripe",
      "server_url": "https://ontology.school.edu/<platform>/stripe/mcp",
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
    "stripe": {
      "httpUrl": "https://ontology.school.edu/<platform>/stripe/mcp",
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
      "stripe": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/stripe/mcp",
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
    "stripe": {
      "url": "https://ontology.school.edu/<platform>/stripe/mcp",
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
    "stripe": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/stripe/mcp",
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

- **Cursor paging on the list tools.** `limit` is 1 to 100, default 10. Pass the last object's `id` as `starting_after` for the next page; the answer's `has_more` says whether there is one. Source: https://docs.stripe.com/api/pagination
- **Search paging is different.** The search tools take `page`, set to the `next_page` value of the answer before; `limit` is the same 1 to 100. Search takes up to 10 clauses joined by AND or OR (not both), and data is searchable "in under 1 minute" after it changes, so search is wrong for read-after-write. Search is not available to businesses in India. Source: https://docs.stripe.com/search
- **Date filters.** The list endpoints' `created` filter is a nested parameter (`created[gte]=…`), which a tool's flat query cannot carry, so it is left out. Filter by date through the search tools instead, e.g. `created>1735689600` (Unix seconds).
- **`expand` is left out** for the same reason: Stripe takes it as an array (`expand[]=customer`).
- **Rate limits.** 100 requests per second in live mode and 25 in a sandbox, account-wide; 25 per second per endpoint unless noted; search endpoints 20 reads per second. A 429 carries a `Stripe-Rate-Limited-Reason` header. Reads are also allocated: on average no more than 500 read requests per transaction over a rolling 30 days, with a floor of 10,000 a month. Source: https://docs.stripe.com/rate-limits
- **Versioning.** Requests run on the account's pinned API version unless a `Stripe-Version` header says otherwise; the host does not send one. Search needs version `2020-08-27` or later. The OpenAPI document read for this definition is version `2026-09-30.endive`.
- **Subscriptions.** Without `status`, the list leaves out canceled subscriptions; `status=all` returns every one (the parameter's own description in the OpenAPI document).
- **Test-clock objects** are left out of an unfiltered list; filter by customer or subscription to see them. Source: https://docs.stripe.com/search ("Test clock objects omitted in list all results").

## What was verified and how

- **Every path and query parameter** comes from Stripe's published OpenAPI document, https://raw.githubusercontent.com/stripe/openapi/master/openapi/spec3.json, read by `node scripts/library.mjs stripe --check`, which fails on any operation or parameter the document does not hold. It passes.
- **All 16 tools are GET.** None creates a charge, refund, payout, transfer or invoice.
- **Search fields used in the examples** (`status`, `created`, `name`, `email`, `total`) are listed for their resources at https://docs.stripe.com/search.
- **Key creation steps, prefixes and permission model:** https://docs.stripe.com/keys
- **Bearer header accepted:** https://docs.stripe.com/api/authentication
- **Rate limits:** https://docs.stripe.com/rate-limits
- **No live read was made.** No Stripe account or key was used.

## Not verified

- **No live call.** The exact names of the permission rows in the Dashboard's custom-permission screen are as the docs describe them, not seen in a Dashboard.
- **Whether a read-only restricted key with exactly these nine permissions answers all 16 tools** without a permission error. Stripe's permissions reference (https://docs.stripe.com/keys/permissions-reference) maps each endpoint to its permission; it was not checked row by row.

## Free test access

- **Free sandbox.** A new Stripe account gets sandbox (test) keys at once, with no business verification; sandbox data is simulated. Sign up at https://dashboard.stripe.com/register. Sandboxes: https://docs.stripe.com/sandboxes

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/stripe/openapi/master/openapi/spec3.json (version 2026-09-30.endive)
