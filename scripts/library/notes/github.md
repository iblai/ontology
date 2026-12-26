# GitHub

Verified: live-partly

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

## Example call

- Tool: `get_repo`
- Arguments: `{"owner": "cli", "repo": "cli"}`
- Answered: 200 with the repository's data (unauthenticated, a public repository), in the live read of 2026-12-26 recorded below.
