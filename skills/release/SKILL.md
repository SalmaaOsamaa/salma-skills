---
name: release
description: Release staging to main — open or refresh the release PR with every ticket in it and its Jira link, warn about tickets that aren't signed off, and once the release merges, move its tickets to Done. Shown as a quest, like /done.
disable-model-invocation: true
argument-hint: "[version, like v5.12.0]"
---

# Release

Take what's on `staging` to `main` as a release PR, and close its tickets once it
lands.

## Quest board

Show the run as a quest, in the session only. Never put emoji or badges in the PR
or Jira.

```text
🚀 /release · v5.12.0 · 5 stages to clear
```

After each stage, and when one waits on the user, one progress line:

```text
🟩🟩🟨⬜⬜  3/5 📝 Writing the release notes…
```

🟩 cleared, 🟨 in progress, ⬜ to do, ⏭️ skipped, 🟥 stopped.

| # | Stage | Cleared |
| --- | --- | --- |
| 1 | 🔎 Scan | Cargo counted |
| 2 | 🎫 Tickets | Tickets checked |
| 3 | 📝 Notes | Notes written |
| 4 | 🚀 PR | Release PR is up |
| 5 | 🏁 Release | Tickets closed |

## 1. Scan

1. `git fetch origin main staging`.
2. **Close the last release first.** Find the last merged release PR:
   `gh pr list --base main --head staging --state merged --limit 1`. If any of its
   tickets are still in **Ready for Deployment**, run stage 5 for them now.
3. What `staging` has that `main` doesn't:
   `gh api repos/<owner>/<repo>/compare/main...staging --jq '.commits[] | .commit.message | split("\n")[0]'`.
   Each squashed commit ends with its PR number, like `(#950)`.
4. Nothing ahead: say `staging and main are level, nothing to ship` and stop.
5. An open release PR (`gh pr list --base main --head staging --state open`): refresh
   it instead of opening a new one.

## 2. Tickets

For each PR in the release, read its title, branch, body and author with
`gh pr view <n> --json title,headRefName,body,author`, and find its ticket key the
way the update-ticket skill does. Read each ticket with the Atlassian MCP
`getJiraIssue`, cloudId `gathern.atlassian.net`: summary, status, assignee.

- Status **Ready for Deployment**: ✅ signed off.
- Any status before it (In QA, In Acceptance…): ⚠️ not signed off. Name it in the
  summary table so the user decides before the release goes up.
- No ticket: list the PR on its own.

## 3. Notes

- **Title**
  - One PR in the release: that PR's own title, the way single fixes are promoted.
  - More than one: `GC Release <version>`. Use the version in `$ARGUMENTS`, or
    suggest the next minor version after the highest one in past release titles
    and let the user confirm it.
- **Body**: follow the last versioned release PR (`GC Release ...`) section by
  section: Summary, Changes, Configuration, Testing, Checklist.
  - **Summary**: what is promoted and the version, then a **Tickets** table: ticket
    link (`https://gathern.atlassian.net/browse/<KEY>`), summary, PR link, status.
  - **Changes**: one `###` per PR with its title and number, then what changes for
    users, taken from the PR body.
  - **Configuration**: the feature flags the diff reads (`prod-fk-…`, `stg-fk-…`)
    with what each one turns on, and "Before merging, confirm each flag is at its
    production default."
  - **Testing**: the manual checks from each PR, run in `en` and `ar` with RTL.
  - No mention of AI or tools.

## 4. Release PR

Show the summary table and the title, and wait for the go-ahead. Then:

- New: `gh pr create --base main --head staging --title '<title>' --body-file <file>`.
- Open already: `gh pr edit <n> --title '<title>' --body-file <file>`.

Never merge it. Merging is the team's call.

## 5. Release

Only for tickets in a release PR that has merged.

1. List the tickets still in **Ready for Deployment** and wait for the go-ahead.
2. For each, find the transition that leads to **Done** with the Atlassian MCP
   operation `listJiraIssueTransitions` (through `executeRead`), then move it with
   `transitionJiraIssue`. If the transition asks for fields, read them with
   `expand: "transitions.fields"` and ask the user for the values.
3. Leave other people's tickets alone unless the user says to move them too.

## Final card

```markdown
### 🚀 Release ready · v5.12.0

🟩🟩🟩🟩⏭️

| | Ticket | What ships | PR |
| --- | --- | --- | --- |
| ✅ | [GG-732](<ticket-url>) | Map pins from the search | [#981](<pr-url>) |
| ⚠️ | [GG-742](<ticket-url>) | Full-stay price on first load, still In QA | [#958](<pr-url>) |

Release PR: [#990](<pr-url>)
```

After stage 5, the title becomes `### 🏁 Shipped · v5.12.0` and each row shows its
new status. If a stage stops, the title becomes `### 💥 Release stopped at <stage>` with
the reason.

End with one bold line that fits the run, fresh each time, such as
**🚀 v5.12.0 is on the launchpad: 4 tickets, 1 still in QA. Your call before it
merges.** or **🏁 Shipped! 4 tickets closed, v5.12.0 is live.**
