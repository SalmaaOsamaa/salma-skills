---
name: update-ticket
description: Post a short comment on the Jira ticket with the pull request link, its Vercel preview link and, when /record made one for the PR's head commit, the video of the ticket's scenarios — addressed to Samah Hamed, once per PR. Gathern work only — repos in the gathernHolding GitHub org, tickets on gathern.atlassian.net. Use when the user asks to update the ticket, or to drop the PR and preview links on Jira.
argument-hint: "[PR number or URL] [ticket key]"
---

# Update ticket

Post a short status line, then the preview link and the PR link, on the Jira
ticket, each on its own line. When `/record` filmed the PR's head commit, the
recording goes under them. Nothing else.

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
  link to the ticket, and stop — unless there is a recording of a newer commit
  than the one that comment shows. Then edit that comment, as **Replace the
  recording** says.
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

## Find the recording

Read the newest 🎬 block in `.claude/ledger/<KEY>.md`. The **record** skill wrote
it.

- Its commit is the PR's head (`gh pr view --json headRefOid`) and its `video:` is a
  file: post with the recording.
- No block, `video: none`, or another commit: post without it, and say why in the
  output line. A video of an older commit shows QA code that's already gone.

Upload it with the Atlassian MCP: `executeWrite` with `uploadAttachmentToJiraIssue`,
cloudId `gathern.atlassian.net`, the ticket key, and the video's absolute
`filePath`. That's phase 1. Run the `uploadCommand` it returns from the shell, and
keep the `fileId` and the collection it prints. Don't run phase 2: the comment
embeds the file, and attaching it as well puts the same video on the ticket twice.

The upload is refused, for size or permission: give the reason and ask whether to
post the links alone. Never post half a comment without saying so.

## Who it goes to

Every update is addressed to Samah Hamed, account ID
`712020:52dd00c0-37a0-4dc7-a572-1dff460b6063`. She is the one person the comment
mentions, and the mention leads the first line so the notification she gets
carries the status with it.

Send the mention as Jira's own account-ID markup, `[~accountid:<id>]`, so Jira
resolves it to her name. Never type her name as plain text instead — plain text
notifies nobody — and never substitute another name or ID for hers.

## Post

Use the Atlassian MCP `addOrEditJiraIssueComment`, cloudId `gathern.atlassian.net`,
with exactly these lines:

```text
[~accountid:712020:52dd00c0-37a0-4dc7-a572-1dff460b6063] <first line>

Preview: <preview-url>

PR: <pr-url>
```

Or, only when the user agreed to post without a preview:

```text
[~accountid:712020:52dd00c0-37a0-4dc7-a572-1dff460b6063] <first line>

PR: <pr-url>
```

- Keep the blank lines between the lines. Without them, markdown joins the lines
  into one.
- Full URLs as they are, no link text. Jira turns them into links.
- No greeting, summary, status words, emoji or sign-off. No mention of anyone
  other than Samah, and none of AI or tools.

### With a recording

A markdown body can't carry a video, so this one goes as HTML, with
`contentFormat: "html"`. Same lines, plus the recording:

```html
<p><span data-type="mention" data-user-id="712020:52dd00c0-37a0-4dc7-a572-1dff460b6063">@Samah Hamed</span> <first line></p>
<p>Preview: <a href="<preview-url>"><preview-url></a></p>
<p>PR: <a href="<pr-url>"><pr-url></a></p>
<p>Recording: a guest's visit and <n> acceptance criteria, commit <short sha></p>
<figure data-type="media-single" data-layout="center" data-width="100" data-width-type="percentage"><div data-type="media" data-media-type="file" data-id="<fileId>" data-collection="<collection>" data-alt="<KEY>-<short sha>.mp4"></div></figure>
```

- The mention node is the HTML form of `[~accountid:...]`. Same account ID, and
  never her name typed in its place.
- The link text is the full URL, so the comment reads the same as the markdown one.
- `<n>` is the count of ACs the video shows on screen — in the journey plus
  filmed — from the 🎬 block, not the clip count.

### Replace the recording

The ticket already has this PR's comment, and the 🎬 block filmed a newer commit
than the one it shows. Read that comment back as HTML and edit it with its
`commentId`. Replace the `Recording:` paragraph and the `figure`, or add them under
the PR line when it has none, and keep every other node as it was — the first line
and the mention included. Still one comment per PR.

Jira sends no notification for an edit. Say so in the output, so the user can tell
QA themselves if it matters.

## Check the mention resolved

Read the comment back with `listJiraIssueComments` and look at the one you just
posted.

- It shows her name: done.
- It still shows the raw `[~accountid:...]` text: the ID did not resolve. Say the
  comment is up but the mention is broken, and stop there. Don't guess at another
  ID, don't retype her name as plain text, and don't post a second comment — the
  ticket keeps one comment per PR.
- Posted with a recording: the media node is in it too. Missing: say the comment is
  up without its video, and don't post a second comment to fix it.

## Output

One line back to the user: `Posted on <KEY>: <the comment>`, ending
`· with the recording of <short sha>` when there was one. Without one, say why:
`· no recording: <reason>`. After an edit:
`Recording of <short sha> replaced on <KEY> · Jira sent no notification`.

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

With a recording, the video plays in the comment:

```text
@Samah Hamed This ticket is ready to be tested.

Preview: https://gathern-git-feature-gg-732map-pins-v3-gathern.vercel.app

PR: https://github.com/gathernHolding/GathernApp/pull/981

Recording: a guest's visit and 9 more cases on mobile and desktop, commit a1b2c3d

[ ▶ GG-732-a1b2c3d.mp4 ]
```
