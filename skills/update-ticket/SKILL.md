---
name: update-ticket
description: Post a short comment on the Jira ticket with the pull request link, its Vercel preview link and, when /record made one for the PR's head commit, the video of the ticket's scenarios — addressed to Samah Hamed, once per PR — then move the ticket to In QA and assign it to Samah. Gathern work only — repos in the gathernHolding GitHub org, tickets on gathern.atlassian.net. Use when the user asks to update the ticket, to drop the PR and preview links on Jira, or to hand a ticket to QA.
argument-hint: "[PR number or URL] [ticket key]"
---

# Update ticket

Post a short status line, then the preview link and the PR link, on the Jira
ticket, each on its own line. When `/record` filmed the PR's head commit, the
recording goes under them. Then hand the ticket to QA: move it to **In QA** and
assign it to Samah. Nothing else.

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
  link to the ticket, then go straight to **Hand it to QA** — a ticket sent back
  with Code Rejected comes here after the fix, and still has to reach In QA.
  When there is a recording of a newer commit than the one that comment shows,
  first edit that comment, as **Replace the recording** says.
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

The mention is an ADF `mention` node carrying her account ID. Never type her
name as plain text instead — plain text notifies nobody — and never substitute
another name or ID for hers. Markdown can't carry a mention at all:
`[~accountid:<id>]` comes back escaped and notifies nobody.

## Write through REST, never the connector

Everything this skill writes to the ticket — the comment, an edit to it, the
status moves and the assignee — goes through the Jira REST API with the user's
own token, never the Atlassian MCP connector. Anything the connector writes shows
on the ticket as "Claude with Salma"; the ticket must show only the user's name.
The connector stays fine for reading: `atlassianUserInfo`,
`listJiraIssueComments`, and the phase 1 upload of a recording, which only puts
the file in Jira's media store and adds nothing to the ticket.

The token and email are **Machine-scope** environment variables, `JIRA_EMAIL` and
`JIRA_API_TOKEN`. Never print the token. If either variable is missing, say so
and stop — don't fall back to the connector. Each snippet below reads them
itself, because each shell call starts fresh.

## Post

`POST https://gathern.atlassian.net/rest/api/3/issue/<KEY>/comment` with an ADF
body. Fill the first five variables and run it as it is:

```powershell
$key = '<KEY>'
$firstLine = '<first line>'
$previewUrl = '<preview-url>'
$prUrl = '<pr-url>'
$recording = $null
$email = [Environment]::GetEnvironmentVariable('JIRA_EMAIL','Machine')
$token = [Environment]::GetEnvironmentVariable('JIRA_API_TOKEN','Machine')
if (-not $email -or -not $token) { throw 'JIRA_EMAIL or JIRA_API_TOKEN is not set at Machine scope' }
$auth = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("${email}:${token}"))
$h = @{ Authorization = "Basic $auth"; Accept = 'application/json' }
$samah = '712020:52dd00c0-37a0-4dc7-a572-1dff460b6063'
function New-LinkLine($label, $url) {
  @{ type = 'paragraph'; content = @(
    @{ type = 'text'; text = "${label}: " },
    @{ type = 'text'; text = $url; marks = @(@{ type = 'link'; attrs = @{ href = $url } }) }
  ) }
}
$content = @(
  @{ type = 'paragraph'; content = @(
    @{ type = 'mention'; attrs = @{ id = $samah; text = '@Samah Hamed' } },
    @{ type = 'text'; text = " $firstLine" }
  ) }
)
if ($previewUrl) { $content += New-LinkLine 'Preview' $previewUrl }
$content += New-LinkLine 'PR' $prUrl
if ($recording) {
  $content += @{ type = 'paragraph'; content = @(@{ type = 'text'; text = $recording.line }) }
  $content += @{ type = 'mediaSingle'; attrs = @{ layout = 'center' }; content = @(
    @{ type = 'media'; attrs = @{ type = 'file'; id = $recording.fileId; collection = $recording.collection; alt = $recording.alt } }
  ) }
}
$body = @{ body = @{ type = 'doc'; version = 1; content = $content } } | ConvertTo-Json -Depth 20
$posted = Invoke-RestMethod -Method Post -Uri "https://gathern.atlassian.net/rest/api/3/issue/$key/comment" -Headers $h -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($body))
"comment $($posted.id)"
```

- `$previewUrl` stays empty only when the user agreed to post the PR link alone.
- Full URLs as the link text, so the comment reads the same as the URL it opens.
- No greeting, summary, status words, emoji or sign-off. No mention of anyone
  other than Samah, and none of AI or tools.
- `ConvertTo-Json` needs `-Depth 20`: at its default depth it flattens the nested
  nodes into strings and Jira rejects the body.

### With a recording

Set `$recording` before the rest of the snippet runs:

```powershell
$recording = @{
  line = "Recording: a guest's visit and <n> acceptance criteria, commit <short sha>"
  fileId = '<fileId>'
  collection = '<collection>'
  alt = '<KEY>-<short sha>.mp4'
}
```

- `<n>` is the count of ACs the video shows on screen — in the journey plus
  filmed — from the 🎬 block, not the clip count.
- `fileId` and `collection` are the ones the phase 1 upload printed.

### Replace the recording

The ticket already has this PR's comment, and the 🎬 block filmed a newer commit
than the one it shows. Edit that comment in place — still one comment per PR.
Read it back with `GET .../issue/<KEY>/comment/<commentId>`, drop the paragraph
that starts `Recording:` and the `mediaSingle` node from `body.content`, append
the new pair, and send the whole body back with
`PUT .../issue/<KEY>/comment/<commentId>?notifyUsers=false`. Every other node
stays exactly as it was — the first line and the mention included.

```powershell
$key = '<KEY>'
$commentId = '<commentId>'
$recording = @{
  line = "Recording: a guest's visit and <n> acceptance criteria, commit <short sha>"
  fileId = '<fileId>'
  collection = '<collection>'
  alt = '<KEY>-<short sha>.mp4'
}
$email = [Environment]::GetEnvironmentVariable('JIRA_EMAIL','Machine')
$token = [Environment]::GetEnvironmentVariable('JIRA_API_TOKEN','Machine')
if (-not $email -or -not $token) { throw 'JIRA_EMAIL or JIRA_API_TOKEN is not set at Machine scope' }
$auth = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("${email}:${token}"))
$h = @{ Authorization = "Basic $auth"; Accept = 'application/json' }
$url = "https://gathern.atlassian.net/rest/api/3/issue/$key/comment/$commentId"
$doc = (Invoke-RestMethod -Uri $url -Headers $h).body
$kept = @($doc.content | Where-Object {
  $_.type -ne 'mediaSingle' -and -not ($_.type -eq 'paragraph' -and $_.content -and $_.content[0].text -like 'Recording:*')
})
$kept += @{ type = 'paragraph'; content = @(@{ type = 'text'; text = $recording.line }) }
$kept += @{ type = 'mediaSingle'; attrs = @{ layout = 'center' }; content = @(
  @{ type = 'media'; attrs = @{ type = 'file'; id = $recording.fileId; collection = $recording.collection; alt = $recording.alt } }
) }
$body = @{ body = @{ type = 'doc'; version = 1; content = $kept } } | ConvertTo-Json -Depth 20
Invoke-RestMethod -Method Put -Uri "${url}?notifyUsers=false" -Headers $h -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($body)) | Out-Null
"comment $commentId edited"
```

The edit sends no notification. Say so in the output, so the user can tell QA
themselves if it matters. If Jira refuses `notifyUsers=false` with a 403, send
the same body without it and say the edit notified the ticket's watchers.

## Check what landed

Read the comment back with `GET .../issue/<KEY>/comment/<commentId>` and look
in its ADF body, not at what was sent.

- A `mention` node whose `attrs.id` is Samah's ID: done.
- No such node: the mention didn't land. Say the comment is up but the mention is
  broken, and stop there. Don't guess at another ID, don't retype her name as
  plain text, and don't post a second comment — the ticket keeps one comment per
  PR.
- Posted with a recording: a `mediaSingle` node with the uploaded `fileId` is in
  it too. Missing: say the comment is up without its video, and don't post a
  second comment to fix it.

## Hand it to QA

Once the ticket has this PR's comment — just posted, or already there — move it
to **In QA** and assign it to Samah. Skip this step when nothing was posted
because the run stopped early (preview not ready, no PR, upload refused): a
ticket goes to QA only with its links on it. Like the comment, both writes go
through REST, as **Write through REST, never the connector** says.

### Which status moves

Read the status first, then act on it:

| Status now | What to do |
| --- | --- |
| To Do, In Development, In Code Review | Move it forward to In QA, then assign Samah |
| In QA | Leave the status, assign Samah |
| Ready for Deployment, In Acceptance, Done, anything else | Change nothing. QA has finished with it; never move a ticket backwards |

On gathern.atlassian.net there is no direct move from In Development to In QA. It
takes two: `Code Review` → **In Code Review**, then `Ready for Testing` → **In QA**.
Match each transition on the **status it leads to** (`to.name`), never on its name
or its id, because both differ between projects. At each step take the
transition straight to In QA when one exists; otherwise take the one to the next
status on the path To Do → In Development → In Code Review → In QA. Stop after
three moves. If no transition leads anywhere on that path, stop and report the
status it is stuck in and the transitions it offers. Don't pick a different one.

### Assign Samah

`PUT /rest/api/3/issue/<KEY>/assignee` with Samah's account ID,
`712020:52dd00c0-37a0-4dc7-a572-1dff460b6063`. She is the squad's tester, so
this replaces whoever held the ticket, the developer included. If she already
has it, send nothing.

```powershell
$email = [Environment]::GetEnvironmentVariable('JIRA_EMAIL','Machine')
$token = [Environment]::GetEnvironmentVariable('JIRA_API_TOKEN','Machine')
if (-not $email -or -not $token) { throw 'JIRA_EMAIL or JIRA_API_TOKEN is not set at Machine scope' }
$auth = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("${email}:${token}"))
$h = @{ Authorization = "Basic $auth"; Accept = 'application/json' }
$key = '<KEY>'
$samah = '712020:52dd00c0-37a0-4dc7-a572-1dff460b6063'
$base = "https://gathern.atlassian.net/rest/api/3/issue/$key"
$path = 'In Development','In Code Review','In QA'
$moveFrom = 'To Do','In Development','In Code Review'
$status = (Invoke-RestMethod -Uri "${base}?fields=status" -Headers $h).fields.status.name
$moves = 0
while ($moveFrom -contains $status -and $moves -lt 3) {
  $offered = (Invoke-RestMethod -Uri "$base/transitions" -Headers $h).transitions
  $next = $offered | Where-Object { $_.to.name -eq 'In QA' } | Select-Object -First 1
  if (-not $next) {
    $ahead = $path[([array]::IndexOf($path, $status) + 1)..($path.Count - 1)]
    $next = $offered | Where-Object { $ahead -contains $_.to.name } | Select-Object -First 1
  }
  if (-not $next) { throw "$key is stuck in '$status'; offered: $(($offered | ForEach-Object { $_.to.name }) -join ', ')" }
  $body = @{ transition = @{ id = $next.id } } | ConvertTo-Json
  Invoke-RestMethod -Method Post -Uri "$base/transitions" -Headers $h -ContentType 'application/json' -Body $body | Out-Null
  $status = $next.to.name
  $moves++
}
if ($status -eq 'In QA') {
  $assignee = (Invoke-RestMethod -Uri "${base}?fields=assignee" -Headers $h).fields.assignee.accountId
  if ($assignee -ne $samah) {
    Invoke-RestMethod -Method Put -Uri "$base/assignee" -Headers $h -ContentType 'application/json' -Body (@{ accountId = $samah } | ConvertTo-Json) | Out-Null
  }
}
$now = (Invoke-RestMethod -Uri "${base}?fields=status,assignee" -Headers $h).fields
"$key : $($now.status.name), $($now.assignee.displayName)"
```

The last line re-reads the ticket: report what Jira says, not what was sent.

## Output

One line back to the user: `Posted on <KEY>: <the comment>`, ending
`· with the recording of <short sha>` when there was one. Without one, say why:
`· no recording: <reason>`. After an edit:
`Recording of <short sha> replaced on <KEY> · Jira sent no notification`.

Then the hand-off, read back from Jira: `<KEY> moved to In QA, assigned to Samah`,
or `<KEY> already in In QA, assigned to Samah`, or `<KEY> left in <status>:
<reason>` when it was past QA, stuck, or the token was missing.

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
