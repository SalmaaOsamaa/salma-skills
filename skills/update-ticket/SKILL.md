---
name: update-ticket
description: Post a short comment on the Jira ticket with the pull request link and its Vercel preview link, addressed to Samah Hamed, once per PR. Gathern work only — repos in the gathernHolding GitHub org, tickets on gathern.atlassian.net. Use when the user asks to update the ticket, or to drop the PR and preview links on Jira.
argument-hint: "[PR number or URL] [ticket key]"
---

# Update ticket

Post a short status line, then the preview link and the PR link, on the Jira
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

## Check what's on the ticket

Get your Jira name with the Atlassian MCP `atlassianUserInfo`, then read the
ticket's comments with `listJiraIssueComments`, cloudId `gathern.atlassian.net`.
Look only at your own comments with a `PR: https://github.com/gathernHolding/` link.

- One already has this PR's link: post nothing. The preview link follows the
  branch, so that comment stays right. Say `<KEY> already has the links` with a
  link to the ticket, and stop.
- None has a PR link: this is the first one. The first line is
  `This ticket is ready to be tested.`
- Only links to other PRs: the first line is
  `The required changes have been deployed and are ready to be tested.`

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

## Who it goes to

Every update is addressed to Samah Hamed, account ID
`712020:52dd00c0-37a0-4dc7-a572-1dff460b606`. She is the one person the comment
mentions, and the mention leads the first line so the notification she gets
carries the status with it.

Send the mention as Jira's own account-ID markup, `[~accountid:<id>]`, so Jira
resolves it to her name. Never type her name as plain text instead — plain text
notifies nobody — and never substitute another name or ID for hers.

## Post

Use the Atlassian MCP `addOrEditJiraIssueComment`, cloudId `gathern.atlassian.net`,
with exactly these lines:

```text
[~accountid:712020:52dd00c0-37a0-4dc7-a572-1dff460b606] <first line>

Preview: <preview-url>

PR: <pr-url>
```

Or, only when the user agreed to post without a preview:

```text
[~accountid:712020:52dd00c0-37a0-4dc7-a572-1dff460b606] <first line>

PR: <pr-url>
```

- Keep the blank lines between the lines. Without them, markdown joins the lines
  into one.
- Full URLs as they are, no link text. Jira turns them into links.
- No greeting, summary, status words, emoji or sign-off. No mention of anyone
  other than Samah, and none of AI or tools.

## Check the mention resolved

Read the comment back with `listJiraIssueComments` and look at the one you just
posted.

- It shows her name: done.
- It still shows the raw `[~accountid:...]` text: the ID did not resolve. Say the
  comment is up but the mention is broken, and stop there. Don't guess at another
  ID, don't retype her name as plain text, and don't post a second comment — the
  ticket keeps one comment per PR.

## Output

One line back to the user: `Posted on <KEY>: <the comment>`.

## Examples

First comment on the ticket, as Jira renders it:

```text
@Samah Hamed This ticket is ready to be tested.

Preview: https://gathern-git-feature-gg-732map-pins-v3-gathern.vercel.app

PR: https://github.com/gathernHolding/GathernApp/pull/981
```

After an earlier one:

```text
@Samah Hamed The required changes have been deployed and are ready to be tested.

Preview: https://gathern-git-feature-gg-732map-pins-v3-gathern.vercel.app

PR: https://github.com/gathernHolding/GathernApp/pull/981
```
