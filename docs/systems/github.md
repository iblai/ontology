# How to connect ibl.ai to GitHub

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves GitHub as 18 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read GitHub with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `search_issues` | `GET /search/issues` | Searches issues and pull requests with GitHub’s search syntax, e.g. repo:acme/app is:open is:issue label:bug. |
| `search_code` | `GET /search/code` | Searches code on default branches, e.g. AuthProvider repo:acme/app language:typescript. |
| `list_org_repos` | `GET /orgs/{org}/repos` | Lists an organization’s repositories. |
| `get_repo` | `GET /repos/{owner}/{repo}` | Returns one repository: description, default branch, visibility, open issue count. |
| `get_readme` | `GET /repos/{owner}/{repo}/readme` | Returns a repository’s README, its text Base64-encoded in content. |
| `get_content` | `GET /repos/{owner}/{repo}/contents/{path}` | Returns a file (Base64-encoded in content) or a directory listing, at a branch, tag or commit given as ref. |
| `list_commits` | `GET /repos/{owner}/{repo}/commits` | Lists commits, newest first, on a branch or touching a path. |
| `list_issues` | `GET /repos/{owner}/{repo}/issues` | Lists a repository’s issues; pull requests come back too, marked by a pull_request key. |
| `get_issue` | `GET /repos/{owner}/{repo}/issues/{issue_number}` | Returns one issue or pull request by its number. |
| `list_issue_comments` | `GET /repos/{owner}/{repo}/issues/{issue_number}/comments` | Lists the comments on an issue or pull request, oldest first. |
| `list_pulls` | `GET /repos/{owner}/{repo}/pulls` | Lists a repository’s pull requests. |
| `get_pull` | `GET /repos/{owner}/{repo}/pulls/{pull_number}` | Returns one pull request: branches, mergeable state, additions and deletions. |
| `list_pull_files` | `GET /repos/{owner}/{repo}/pulls/{pull_number}/files` | Lists the files a pull request changes, each with its patch. |
| `list_releases` | `GET /repos/{owner}/{repo}/releases` | Lists a repository’s releases, newest first. |
| `list_workflow_runs` | `GET /repos/{owner}/{repo}/actions/runs` | Lists a repository’s GitHub Actions runs, newest first, with each one’s status and conclusion. |
| `create_issue` | `POST /repos/{owner}/{repo}/issues` | Opens an issue. Body: {"title", "body" (Markdown), "labels": [], "assignees": []}. |
| `add_issue_comment` | `POST /repos/{owner}/{repo}/issues/{issue_number}/comments` | Comments on an issue or pull request. Body: {"body"} in Markdown. |
| `update_issue` | `PATCH /repos/{owner}/{repo}/issues/{issue_number}` | Changes an issue: closes or reopens it, relabels or reassigns it. Body: {"state": "closed", "state_reason", "labels", "assignees", "title", "body"}. |

In a deployment each tool's name starts with the system's, e.g. `github_search_issues`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: A fine-grained personal access token, or a GitHub App installation token, with read access to the repositories (and Issues and Pull requests write access for the writes), from Settings, Developer settings.

## What the customer provides

- **A fine-grained personal access token** for a machine or integration account, made like this:
  1. Profile picture, Settings, Developer settings, Personal access tokens, Fine-grained tokens, Generate new token.
  2. Name it and choose an expiration (an organization policy may cap the lifetime).
  3. Pick the resource owner: the organization whose repositories the agent reads.
  4. Under Repository access, choose only the repositories needed.
  5. Under Permissions, grant read on Contents, Metadata, Issues, Pull requests and Actions; add write on Issues (and Pull requests, for commenting on them) only if the agent should open, comment on and close issues.
  6. Generate the token and copy it.
  - If the organization requires approval for fine-grained tokens, the token stays pending, able to read only public resources, until an organization owner approves it.
  - Source: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- **Or a GitHub App installation token.** Those last one hour and must be minted from the app's private key, which the host does not do today (see below).
- **GitHub Enterprise Server** customers use their own API root, `https://HOST/api/v3`, as the base URL instead of `https://api.github.com`.

## How sign-in works

- **A fixed header:** `Authorization: Bearer <token>`. No refresh; the token lasts until its expiration or revocation.
- **API version:** without an `X-GitHub-Api-Version` header GitHub serves `2022-11-28` (the live response header `x-github-api-version-selected` said so). `GET /versions` answered `["2026-03-10", "2022-11-28"]` on 2026-12-26. The pick file is built from the 2022-11-28 description to match what is served by default.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **GitHub** tile.
2. Enter the address (`https://api.github.com` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "github",
    "key": "${GITHUB_KEY}"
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

- **Paging:** `per_page` (max 100) and `page`; follow the `Link` header.
- **Rate limits:** 60 requests an hour unauthenticated (per IP), 5,000 with a personal token, 5,000 to 15,000 for app installations. Secondary limits: at most 100 concurrent requests, 900 points a minute per endpoint (writes cost 5), about 80 content-creating requests a minute and 500 an hour. Search has stricter limits of its own. Source: https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
- **Issues include pull requests.** `list_issues` and `search_issues` return pull requests too; they carry a `pull_request` key. Comments on a pull request's conversation go through the issue comment tools.
- **File contents are Base64.** `get_content` and `get_readme` return `content` Base64-encoded; a directory path returns a list instead.
- **Nested paths.** `get_content`'s `{path}` may contain slashes; a live call with the slash encoded (`cmd%2Fgh`) returned the directory, as did the unencoded form for a single segment.
- **Code search needs a token.** `search_code` answered 401 "Requires authentication" without one.

## What was verified and how

- **Every path and query parameter** comes from GitHub's own OpenAPI description, https://raw.githubusercontent.com/github/rest-api-description/main/descriptions/api.github.com/api.github.com.2022-11-28.json; `node scripts/library.mjs github --check` passes.
- **Live, unauthenticated reads on 2026-12-26** against public repositories (cli/cli, octocat/Hello-World, the github organization), all 200 with real data: `search_issues`, `list_org_repos`, `get_repo`, `get_readme`, `get_content` (a file and two directories), `list_commits` (with `path`), `list_issues`, `get_issue`, `list_issue_comments`, `list_pulls`, `get_pull`, `list_pull_files`, `list_releases`, `list_workflow_runs`.
- `search_code` answered 401 without a token, as GitHub documents.

## Not verified

- **No authenticated call**, so `search_code` and the three writes (`create_issue`, `add_issue_comment`, `update_issue`) were not exercised, nor private-repository access.
- **GitHub Enterprise Server** paths were not tried.

## Free test access

- **A free GitHub account** with a free organization and private repositories: https://github.com/signup (the page refused the fetcher; it is GitHub's standard sign-up).
- Public repositories can be read with no account at all, within 60 requests an hour.

## Host support needed

- Only for GitHub App installation tokens, which need a JWT signed with the app's private key exchanged at `POST /app/installations/{installation_id}/access_tokens`. A personal access token fits the host as it is.

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/github/rest-api-description/main/descriptions/api.github.com/api.github.com.2022-11-28.json (version 1.1.4)
