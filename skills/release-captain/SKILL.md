---
name: release-captain
description: Start the release captain watcher for today — monitors staging for merged PRs and automatically drafts and posts Slack release confirmations and follow-ups.
disable-model-invocation: true
---

# Release captain

Run this at the start of each working day to activate the release captain watcher.

```bash
node "C:\Users\LENOVO\.claude\release-captain\captain.js" on
```

Then report the status it prints (the repo it is watching, the interval, and the off time).

That is the whole skill. Nothing else to do — the watcher runs in the background.

## What the script does

1. **Registers a Windows Scheduled Task** (`GathernReleaseCaptain`) that fires every 5 minutes and stops itself automatically at 3:30 PM Cairo time today.

2. **Every 5 minutes** it checks GitHub for PRs merged into `staging` since the watcher started. For each new PR it:
   - Resolves the developer's display name from their GitHub login.
   - Extracts the Jira ticket key from the branch name or PR title.
   - Looks up the team's EM, PM, and QA from `teams.json`.
   - Checks the Jira changelog to find who last moved the ticket out of In QA (the feature tester).
   - Finds the current open `staging → main` release PR.
   - Writes the confirmation message to the outbox and shows a Windows toast notification.

3. **One hour after the confirmation** it writes the follow-up message and shows another toast.

4. **At every Claude session start** (via the UserPromptSubmit hook) it surfaces any unsent outbox messages as a system reminder, so Claude can offer to post them to `#frontend-production-releases`.

## Other commands

```bash
node "C:\Users\LENOVO\.claude\release-captain\captain.js" status   # see what is queued
node "C:\Users\LENOVO\.claude\release-captain\captain.js" off      # stop the watcher early
```
