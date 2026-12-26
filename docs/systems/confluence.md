# How to connect ibl.ai to Confluence Cloud

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Confluence Cloud as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Confluence Cloud with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `search` | `GET /wiki/rest/api/search` | Searches pages, blog posts and attachments with CQL, e.g. type = page AND space = OPS AND text ~ "onboarding"; each result carries an excerpt and the content’s ID. |
| `list_spaces` | `GET /wiki/api/v2/spaces` | Lists the spaces the account can see, with each one’s ID and key. |
| `get_space` | `GET /wiki/api/v2/spaces/{id}` | Returns one space by its numeric ID, with its homepage ID. |
| `list_space_pages` | `GET /wiki/api/v2/spaces/{id}/pages` | Lists the pages in a space; depth=root gives only its top-level pages. |
| `list_pages` | `GET /wiki/api/v2/pages` | Lists pages, filtered by space IDs, an exact title or status. |
| `get_page` | `GET /wiki/api/v2/pages/{id}` | Returns one page; body-format=storage gives its body, and its version number is what update_page needs. |
| `list_child_pages` | `GET /wiki/api/v2/pages/{id}/children` | Lists a page’s direct child pages. |
| `list_page_ancestors` | `GET /wiki/api/v2/pages/{id}/ancestors` | Lists a page’s ancestors, for its place in the page tree. |
| `list_page_versions` | `GET /wiki/api/v2/pages/{id}/versions` | Lists a page’s versions: who edited it and when. |
| `list_page_comments` | `GET /wiki/api/v2/pages/{id}/footer-comments` | Lists the comments at the foot of a page. |
| `list_page_labels` | `GET /wiki/api/v2/pages/{id}/labels` | Lists a page’s labels. |
| `list_blog_posts` | `GET /wiki/api/v2/blogposts` | Lists blog posts, filtered by space IDs or an exact title. |
| `create_page` | `POST /wiki/api/v2/pages` | Creates a page. Body: {"spaceId", "status": "current", "title", "parentId", "body": {"representation": "storage", "value": "<p>…</p>"}}. |
| `update_page` | `PUT /wiki/api/v2/pages/{id}` | Replaces a page’s title and body. Body: {"id", "status": "current", "title", "body": {"representation": "storage", "value"}, "version": {"number": the current number plus one}}. |
| `add_page_comment` | `POST /wiki/api/v2/footer-comments` | Adds a comment to a page. Body: {"pageId", "body": {"representation": "storage", "value": "<p>…</p>"}}. |

In a deployment each tool's name starts with the system's, e.g. `confluence_search`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: Basic <key>`.

What to have ready: Your site’s address and an API token from id.atlassian.com (Security, Create and manage API tokens) for an integration account, given as the Base64 of email:token.

## What the customer provides

- **The site address**, e.g. `https://acme.atlassian.net`. Paths add `/wiki/...` themselves.
- **An API token for an integration account**, made the same way as for Jira:
  1. Sign in as the account the agent will act as, at https://id.atlassian.com/manage-profile/security/api-tokens.
  2. Click "Create API token" (unscoped). Name it, pick an expiry of 1 to 365 days.
  3. Click "Create" and copy the token at once.
  - Source: https://support.atlassian.com/atlassian-account/docs/manage-api-tokens-for-your-atlassian-account/
- **The credential the host stores** is the Base64 of `email:token`; the host sends it after `Authorization: Basic `.
- **Which account matters.** The token sees what that user sees: give the integration user view rights on the spaces the agent reads, and add/comment rights where it writes. It uses a Confluence licence seat.
- **Scoped tokens** work only on the gateway `https://api.atlassian.com/ex/confluence/{cloudId}`, not on the site address (same source).

## How sign-in works

- **A fixed header:** `Authorization: Basic base64(email:api_token)`. Source: https://developer.atlassian.com/cloud/confluence/basic-auth-for-rest-apis/ (the Jira page of the same name was read; Atlassian documents the same scheme for Confluence).
- **No refresh.** The token lasts until its expiry date or revocation.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Confluence Cloud** tile.
2. Enter the address, of the shape `https://acme.atlassian.net` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "confluence",
    "baseUrl": "https://acme.atlassian.net",
    "key": "${CONFLUENCE_KEY}"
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

- **Two API versions on purpose.** Pages, spaces, comments, labels and versions use REST v2 (`/wiki/api/v2/...`). v2 has no search, so `search` uses the v1 CQL endpoint `/wiki/rest/api/search`.
- **Spaces have two identifiers.** v2 filters by numeric `space-id`; people know spaces by key. `list_spaces?keys=OPS` turns a key into an ID.
- **Bodies.** `body-format=storage` returns the XHTML-based storage format; writes send `{"representation": "storage", "value": "<p>…</p>"}`. Without `body-format` a page comes back without its body.
- **Updates need the version.** `update_page` must carry `version.number` one higher than the current one (from `get_page`), or it fails with a conflict.
- **Paging:** v2 lists are cursor-paged: follow `_links.next` (or the `Link` header) and pass its `cursor`. Default and maximum `limit` differ by endpoint and are given in the document.
- **Rate limits:** as for Jira, API-token traffic is outside the 2026 points-based quotas and stays under burst limits; 429 carries `Retry-After`. Source: https://developer.atlassian.com/cloud/jira/platform/rate-limiting/ (the page names Jira and Confluence Cloud together).

## What was verified and how

- **Every path and query parameter** comes from Atlassian's own documents: REST v2, https://dac-static.atlassian.com/cloud/confluence/openapi-v2.v3.json (its server is `https://{your-domain}/wiki/api/v2`, so the pick file prefixes `/wiki/api/v2`), and REST v1, https://developer.atlassian.com/cloud/confluence/swagger.v3.json, for `search`. `node scripts/library.mjs confluence --check` passes.
- **No successful live read was made.** Several Confluence Cloud sites were tried unauthenticated; each answered 401, 403 or 404, so no public space was found to read.

## Not verified

- **No call returned data**, so response shapes, the write bodies and the v1 search cursor were not exercised.
- **The Confluence basic-auth page** was not fetched; the claim rests on the Jira page and the support article, which covers both products.
- **Scoped tokens through the gateway**, including whether its paths keep `/wiki`, were not tried.

## Free test access

- **Confluence Free plan:** up to 10 users, https://www.atlassian.com/software/confluence/free
- **Atlassian developer site:** a free cloud instance with Confluence, https://go.atlassian.com/cloud-dev

## Host support needed

- None strictly: the fixed header fits once the customer Base64-encodes `email:token`. A field that takes email and token separately would remove that step.

## Vendor documents the tools were cut from

- https://dac-static.atlassian.com/cloud/confluence/openapi-v2.v3.json (version 2.0.0)
- https://developer.atlassian.com/cloud/confluence/swagger.v3.json (version 1.0.0)
