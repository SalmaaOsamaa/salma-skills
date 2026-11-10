---
name: rebase-prs
description: Find the user's open GitHub PRs that have merge conflicts, rebase each one onto its base branch, resolve the conflicts, push, then send the user a one-line Slack message with how many PRs were rebased. Use when the user asks to rebase, unblock or fix the conflicts on their PRs.
disable-model-invocation: true
argument-hint: "[dry]"
---

# Rebase PRs

Rebase every open PR of the user's that has conflicts onto its base, so none is
blocked, then tell them in one Slack line.

`$ARGUMENTS` can hold:

- `dry`: do everything up to the push, then show what would have been pushed and
  sent, and stop.
- `scheduled`: `run.ps1` started this run. No one is watching, and `run.ps1` sends
  the Slack line itself.

Work only in `<clone>` = `$HOME/.cache/rebase-prs/repos/<owner>/<repo>`, never in
the user's own checkouts, and never under `~/.claude`, where Claude Code blocks
edits. Run every git command as `git -C "<clone>"` in Bash, and quote branch names:
some have brackets in them. A command that fails with `fork: Resource temporarily
unavailable` or a network error: run it once more before giving up.

## 1. Find the conflicting PRs

```bash
gh api graphql -f query='query{search(query:"is:pr is:open author:@me archived:false",type:ISSUE,first:100){nodes{... on PullRequest{number url mergeable baseRefName headRefName isCrossRepository repository{nameWithOwner}}}}}'
```

`mergeable` is `UNKNOWN` while GitHub works it out. Ask again after 10 seconds, up
to three times. Still unknown: leave it for the next run.

Take every PR that is `CONFLICTING`, except these, which are **needs you**:

- The head branch is shared: the repo's default branch, `main`, `master`,
  `staging`, `develop`, `release/*`, or protected
  (`gh api "repos/<repo>/branches/<head>" --jq .protected`). Never rewrite it.
- The PR comes from a fork (`isCrossRepository`).

None conflicting: say so and stop. No Slack message.

## 2. Get the clone

- Missing: clone it, push with the gh login so nothing waits on a password, and
  commit as the user, with the name and email on their PR's latest commit from
  `git -C "<clone>" log -1 --format='%an%n%ae' "origin/<head>"`:

  ```bash
  gh repo clone <owner>/<repo> "<clone>"
  git -C "<clone>" config credential.helper ''
  git -C "<clone>" config --add credential.helper '!gh auth git-credential'
  git -C "<clone>" config user.name "<name>"
  git -C "<clone>" config user.email "<email>"
  ```

- There: `git -C "<clone>" rebase --abort` in case a run stopped halfway, then
  `git -C "<clone>" fetch --prune origin`.

## 3. Rebase

For each PR, keep `<old>` = `git -C "<clone>" rev-parse "origin/<head>"`, then:

```bash
git -C "<clone>" switch --discard-changes -C "<head>" "origin/<head>"
git -C "<clone>" rebase "origin/<base>"
```

On a conflict, for each file in `git -C "<clone>" diff --name-only --diff-filter=U`:

- In a rebase, `--ours` is the base and `--theirs` is the PR's commit.
- Read the whole file and what each side changed in it. Keep both: the base's
  change and the PR's, joined the way the code needs.
- A lockfile (`yarn.lock`, `package-lock.json`, `pnpm-lock.yaml`): resolve
  `package.json` first, take the base's lockfile with `checkout --ours`, and when
  the PR changes `package.json`, rebuild it with scripts off:
  - yarn 1: `yarn --cwd "<clone>" install --ignore-scripts --non-interactive`
  - npm: `npm --prefix "<clone>" install --package-lock-only --ignore-scripts`
  - pnpm: `pnpm -C "<clone>" install --lockfile-only --ignore-scripts`
- `git -C "<clone>" add "<file>"`, and once every file is staged,
  `git -C "<clone>" -c core.editor=true rebase --continue`.

Give up on the PR with `git -C "<clone>" rebase --abort` and count it as **needs
you** when the two sides change the same logic in different ways, one side
deletes a file the other changes, a binary file conflicts, or anything else would
take a guess. A PR left as it was beats a broken one.

### Check before pushing

1. No conflict markers left: `git -C "<clone>" grep -nE '^(<<<<<<<|>>>>>>>)( |$)'`
   finds nothing.
2. The PR still changes the same files: compare
   `git -C "<clone>" diff --name-only "origin/<base>...<old>"` with
   `git -C "<clone>" diff --name-only "origin/<base>...HEAD"`. A new file in the
   list fails. A file gone from it is fine only when the base already has the
   PR's version (`git -C "<clone>" diff --quiet "<old>" "origin/<base>" -- "<file>"`).
3. When you resolved a conflict by hand, the code still builds. Install the
   packages with scripts off, with the repo's package manager, then run its
   `typecheck` script, or `tsc --noEmit` when it has none:

   ```bash
   yarn --cwd "<clone>" install --frozen-lockfile --ignore-scripts --non-interactive
   yarn --cwd "<clone>" typecheck
   ```

A failed check: don't push it. Count it as **needs you**.

## 4. Stacked PRs

An open PR of the user's whose base is this PR's head sits on top of it. Once the
lower PR is rebased, move each PR above it onto it, lower ones first:

```bash
git -C "<clone>" switch --discard-changes -C "<child>" "origin/<child>"
git -C "<clone>" rebase --onto "<parent>" "<parent old>"
```

Same conflict rules, same checks, with `<parent old>...<old>` before and
`<parent>...HEAD` after. A child that was conflicting on its own is handled here,
once. When the parent is **needs you**, leave its children alone.

## 5. Push

Skip in a dry run. Push lower PRs first, each leased on the sha it was fetched at,
so a push nobody here has seen is never overwritten:

```bash
git -C "<clone>" push --force-with-lease="<head>:<old>" origin "<head>"
```

Rejected: someone pushed meanwhile. Count it as **needs you**, and don't push its
children.

## 6. Wait, then check

Wait 30 seconds after the last push, then ask GitHub about every pushed PR:
`gh pr view <number> --repo <repo> --json mergeable --jq .mergeable`. `UNKNOWN`:
ask again every 15 seconds, for up to two minutes.

- `MERGEABLE`: rebased.
- Still `CONFLICTING`, because the base moved again: **needs you**.

## 7. Tell the user on Slack

One line, with links as `<url|text>`. Count the PRs that had conflicts; PRs moved
along with a stack go in brackets. Name a PR `#<n>`, or `<repo>#<n>` when they span
more than one repo.

```text
🔀✨ Rebased 3 PRs onto their base, conflicts cleared: <url|#961> · <url|#951> (+2 stacked) · <url|#795> 🚀
```

When some need the user, add ` · ⚠️ 1 needs you: <url|#977>`. When none could be
rebased: `🧶 2 PRs have conflicts I couldn't untangle safely: <url|#961> · <url|#795> ⚠️`.

Write the line, and nothing else, to `~/.cache/rebase-prs/slack.txt`. In a `dry`
or `scheduled` run, stop there: `run.ps1` sends it, and never on a dry run.
Otherwise send it with the first that is set up:

1. **The incoming webhook** in `SLACK_REBASE_WEBHOOK_URL`, which posts to the
   user's own DM. It is set when `test -n "$SLACK_REBASE_WEBHOOK_URL"` succeeds.
   Write `{"text": "<line>"}` to `~/.cache/rebase-prs/message.json` as valid JSON,
   then:

   ```bash
   curl -s -X POST -H 'Content-type: application/json; charset=utf-8' --data-binary @"$HOME/.cache/rebase-prs/message.json" "$SLACK_REBASE_WEBHOOK_URL"
   ```

   Slack answers `ok`. Never print the webhook URL.
2. **A Slack MCP** with a send-message tool: send it to the user's own DM.
3. **Neither**: show the line, say Slack isn't connected yet, and stop.

## Running on a schedule

`run.ps1` in this folder runs `/rebase-prs scheduled` with no one watching, allowed
only the tools listed in `settings.json`. Afterwards it posts `slack.txt` to the
webhook in the user's `SLACK_REBASE_WEBHOOK_URL`, so the URL never reaches Claude. A
Windows scheduled task, `Claude Rebase PRs`, runs it Sunday to Thursday at 9 AM and
2 PM, or as soon as the laptop wakes if it was asleep. Its output goes to
`~/.cache/rebase-prs/last-run.log`. `run.ps1 dry` does a dry run.

With no one watching, never stop to ask: anything unclear is **needs you**.

To set the task up on another machine, in PowerShell:

```powershell
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$env:USERPROFILE\.claude\skills\rebase-prs\run.ps1`""
$days = 'Sunday','Monday','Tuesday','Wednesday','Thursday'
$triggers = @((New-ScheduledTaskTrigger -Weekly -DaysOfWeek $days -At 9am), (New-ScheduledTaskTrigger -Weekly -DaysOfWeek $days -At 2pm))
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 45)
Register-ScheduledTask -TaskName 'Claude Rebase PRs' -Action $action -Trigger $triggers -Settings $settings
```

## Output

The Slack line as sent, then one row per PR:

| PR | Result |
| --- | --- |
| [#961](<url>) | 🔀 Rebased |
| [#952](<url>) | 🧱 Moved with #951 |
| [#795](<url>) | ⚠️ Needs you: `src/otp.ts` changes the same check both ways |

Then `📣 Sent to your Slack DM`, `📝 Left for run.ps1 to send`, or
`🧪 Dry run: nothing pushed or sent`.

End with one bold line, fresh each time, such as
**🧹 Three PRs unknotted before the first coffee.**
