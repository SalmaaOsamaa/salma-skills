---
name: standup
description: Write the user's daily standup from what actually happened — their PRs, reviews and Jira ticket moves since the last working day — as Yesterday, Today and Blockers, and post it to the #standup-status Slack channel. Use when the user asks for their standup or a status update.
---

# Standup

Turn the last working day's PRs, reviews and ticket moves into a short standup, and
post it to `#standup-status`.

## 0. Already posted today?

Read `~/.standup/last-posted.txt`. If it starts with today's date, like
`2026-11-09`, today's standup already went out:

- Scheduled (`$ARGUMENTS` is `scheduled`): stop without writing anything.
- When the user ran it: say when it went out and ask whether to post again.

The webhook can only post, not read the channel, so this file is the record of
what was sent.

## 1. Which standup

The work week runs Sunday to Thursday.

- **End of day**, from 3 PM on, or when `$ARGUMENTS` is `eod`: look back to the
  start of today. Sections: ✅ Done today, 🎯 Tomorrow, 🚧 Blockers. Title:
  `*End of day · Mon 9 Nov*`.
- **Morning**, before 3 PM: look back to the start of the last working day, which
  on Sunday is Thursday. Sections: ✅ Yesterday, 🎯 Today, 🚧 Blockers. Title:
  `*Standup · Mon 9 Nov*`.

## 2. Gather

**GitHub**, across the `gathernHolding` org, with `gh search prs --owner gathernHolding`:

- PRs the user opened, pushed to or merged since then: `--author @me --updated ">=<date>"`.
- PRs they reviewed for others: `--reviewed-by @me --updated ">=<date>"`, leaving
  out their own.
- Their open PRs still waiting for a review, and any with failing checks.

**Jira**, with the Atlassian MCP `searchJiraIssuesUsingJql`, cloudId
`gathern.atlassian.net`:

- Moved since then: `assignee = currentUser() AND status CHANGED AFTER "<date> 00:00"`.
  Keep the time: with a bare date this Jira site returns nothing.
- Up next: `assignee = currentUser() AND status in ("To Do", "In Development") ORDER BY priority DESC, rank`.
  It leaves the sprint out on purpose, so it still works between sprints. Skip
  epics: they hold work, they aren't a day's work.
- Sent back from QA: tickets that moved from In QA back to In Development.

## 3. Write

Three sections, at most three bullets each, one line per bullet. Say what moved for
the product, by ticket, not which commits were pushed.

- **✅ Yesterday** or **Done today**: tickets that moved, PRs opened or merged,
  reviews given.
- **🎯 Today** or **Tomorrow**: tickets in development first, then the next one to
  pick up.
- **🚧 Blockers**: PRs waiting on review for more than a working day, tickets sent
  back from QA, failing checks. Nothing: `None`.

Slack format, with links as `<url|text>`:

```text
*Standup · Mon 9 Nov*

✅ *Yesterday*
• <https://gathern.atlassian.net/browse/GG-732|GG-732> Map pins from the search: PR <https://github.com/gathernHolding/GathernApp/pull/981|#981> up for review, preview on the ticket
• Reviewed <https://github.com/gathernHolding/GathernApp/pull/975|#975>

🎯 *Today*
• <https://gathern.atlassian.net/browse/GG-822|GG-822> Keep the map view while browsing: starting

🚧 *Blockers*
• None
```

## 4. Post to #standup-status

Scheduled (`$ARGUMENTS` is `scheduled`): only write `{"text": "<message>"}` to
`~/.standup/message.json` as valid JSON, escaping quotes, backslashes and
new lines, and stop. `run.ps1` posts it and records it, so the webhook never passes
through Claude.

Otherwise, use the first that is set up:

1. **The incoming webhook** in `SLACK_STANDUP_WEBHOOK_URL`, which posts to
   `#standup-status`. Write `{"text": "<message>"}` to
   `~/.standup/message.json` as valid JSON, escaping quotes, backslashes and
   new lines, then:

   ```bash
   curl -s -X POST -H 'Content-type: application/json; charset=utf-8' --data-binary @"$HOME/.standup/message.json" "$SLACK_STANDUP_WEBHOOK_URL"
   ```

   Slack answers `ok`. Never print the webhook URL.
2. **A Slack MCP** with a send-message tool: find `#standup-status`, create it if
   it's missing and the tools allow it, and post the message there.
3. **Neither**: show the message, say Slack isn't connected yet, and stop.

After a post goes through, record it in `~/.standup/last-posted.txt` as one
line, replacing what was there: `2026-11-09 18:02 end-of-day`.

## Running on a schedule

`run.ps1` in this folder runs `/standup scheduled` with no one watching, allowed
only the tools listed in `settings.json`. Claude writes the message; `run.ps1` posts
it through the webhook and records it. A Windows scheduled task, `Claude Standup`, runs it
Sunday to Thursday at 6 PM, or as soon as the laptop wakes if it was asleep. Its
output goes to `~/.standup/last-run.log`. When `last-posted.txt` already
has today's date, `run.ps1` exits before starting Claude at all.

With no one watching, never stop to ask. Post what could be gathered, and end the
message with one line naming anything that couldn't be read.

To set the task up on another machine, in PowerShell:

```powershell
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$env:USERPROFILE\.claude\skills\standup\run.ps1`""
$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Sunday,Monday,Tuesday,Wednesday,Thursday -At 6pm
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -RunOnlyIfNetworkAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
Register-ScheduledTask -TaskName 'Claude Standup' -Action $action -Trigger $trigger -Settings $settings
```

## Output

Show the message as it was posted, then one line:

```text
📣 Posted to #standup-status
```

End with one bold line, fresh each time, such as
**☕ Standup done before the coffee is.**
