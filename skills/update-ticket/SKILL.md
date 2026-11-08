---
name: update-ticket
description: Post a short comment on the Jira ticket with the pull request link and its Vercel preview link. Gathern work only — repos in the gathernHolding GitHub org, tickets on gathern.atlassian.net. Use when the user asks to update the ticket, or to drop the PR and preview links on Jira.
argument-hint: "[PR number or URL] [ticket key]"
---

# Update ticket

Post a short status line, then the PR link and the preview link, on the Jira
ticket, each on its own line. Nothing else.

## Gathern only

Take the repo from the PR URL in `$ARGUMENTS`, or else from
`gh repo view --json nameWithOwner --jq .nameWithOwner`.

If it is not under `gathernHolding/`, say "update-ticket only works on
gathernHolding repos" and stop.

## Find the PR

1. `$ARGUMENTS` may hold a PR number or URL, a ticket key like `GG-732`, or both.
2. `gh pr view [<pr>] --json number,url,title,body,headRefName` — with no PR given,
   this is the open PR for the current branch.
3. No PR found: say so and stop.

## Find the ticket key

Look in this order and use the first key found, upper-cased:

1. `$ARGUMENTS`
2. the branch name: `feature/GG-732/map-pins-v3`, `fix/gg-774/...`
3. the PR title: `feat(map): GG-732 ...`, `fix(GG-781): ...`
4. a `gathern.atlassian.net/browse/<KEY>` link in the PR body

A key looks like `[A-Za-z][A-Za-z0-9]+-[0-9]+`. If the branch and the title name
different keys, or no key is found, ask for it.

## Find the preview link

Read Vercel's comment on the PR:

```bash
gh api repos/<owner>/<repo>/issues/<number>/comments --jq '.[] | select(.user.login == "vercel[bot]") | .body'
```

Take the `[Preview](https://...)` link from its table. That is the branch preview,
so it keeps pointing at the newest push.

- The row's status is not `Ready` (Building, Error, Canceled): say the preview is
  not ready and stop. Never post half a comment.
- More than one `Preview` link: ask which one.
- No Vercel comment: say the PR has no preview and ask whether to post the PR link
  alone.

## Pick the first line

Get your Jira name with the Atlassian MCP `atlassianUserInfo`, then read the
ticket's comments with `listJiraIssueComments`, cloudId `gathern.atlassian.net`.

- None of your comments has a `PR: https://github.com/gathernHolding/` link, so this
  is the first one: `This ticket is ready to be tested.`
- One of your comments already has one:
  `The required changes have been deployed and are ready to be tested.`

## Post

Use the Atlassian MCP `addOrEditJiraIssueComment`, cloudId `gathern.atlassian.net`,
with exactly these lines:

```text
<first line>

PR: <pr-url>

Preview: <preview-url>
```

Or, only when the user agreed to post without a preview:

```text
<first line>

PR: <pr-url>
```

- Keep the blank lines between the lines. Without them, markdown joins the lines
  into one.
- Full URLs as they are, no link text. Jira turns them into links.
- No greeting, summary, status words, mentions, emoji or sign-off. No mention of AI
  or tools.

## Output

One line back to the user: `Posted on <KEY>: <the comment>`.

## Examples

First comment on the ticket:

```text
This ticket is ready to be tested.

PR: https://github.com/gathernHolding/GathernApp/pull/981

Preview: https://gathern-git-feature-gg-732map-pins-v3-gathern.vercel.app
```

After an earlier one:

```text
The required changes have been deployed and are ready to be tested.

PR: https://github.com/gathernHolding/GathernApp/pull/981

Preview: https://gathern-git-feature-gg-732map-pins-v3-gathern.vercel.app
```
