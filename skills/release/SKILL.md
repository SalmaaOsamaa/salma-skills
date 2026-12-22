---
name: release
description: Release staging to main — open or refresh the release PR with every ticket in it and its Jira link, and warn about tickets that aren't signed off. Shown as a quest, like /done.
disable-model-invocation: true
argument-hint: "[b] [version, like v5.12.0]"
---

# Release

Take what's on `staging` to `main` as a release PR.

Jira moves the tickets to Done by itself once the release merges. This skill never
changes a ticket's status — it only reads them.

## Repo selection

If `$ARGUMENTS` starts with `b` (i.e. `/release b` or `/release b v5.12.0`):
- Target repo: `gathernHolding/GathernAppBusiness`
- Strip the leading `b` (and any space after it) from `$ARGUMENTS` before treating
  the rest as the version.
- Use `--repo gathernHolding/GathernAppBusiness` on every `gh` command.
- Skip `git fetch origin` — use the GitHub API only (no local clone assumed).

Otherwise target the current repo (`gathernHolding/GathernApp`) and use local git
as normal.

## Quest board

Show the run as a quest, in the session only. Never put emoji or badges in the PR
or Jira.

```text
🚀 /release · v5.12.0 · 4 stages to clear
```

After each stage, and when one waits on the user, one progress line:

```text
🟩🟩🟨⬜  3/4 📝 Writing the release notes…
```

🟩 cleared, 🟨 in progress, ⬜ to do, ⏭️ skipped, 🟥 stopped.

| # | Stage | Cleared |
| --- | --- | --- |
| 1 | 🔎 Scan | Cargo counted |
| 2 | 🎫 Tickets | Tickets checked |
| 3 | 📝 Notes | Notes written |
| 4 | 🚀 PR | Release PR is up |

## 1. Scan

For **GathernApp** (no `b`):
1. `git fetch origin main staging`.
2. What `staging` has that `main` doesn't:
   `gh api repos/<owner>/<repo>/compare/main...staging --jq '.commits[] | .commit.message | split("\n")[0]'`.
   Each squashed commit ends with its PR number, like `(#950)`.
3. Nothing ahead: say `staging and main are level, nothing to ship` and stop.
4. An open release PR (`gh pr list --base main --head staging --state open`): refresh
   it instead of opening a new one.

For **GathernAppBusiness** (`b`):
1. `gh api repos/gathernHolding/GathernAppBusiness/compare/main...staging --jq '.commits[] | .commit.message | split("\n")[0]'`.
2. Nothing ahead: say `staging and main are level on GathernAppBusiness, nothing to ship` and stop.
3. An open release PR (`gh pr list --repo gathernHolding/GathernAppBusiness --base main --head staging --state open`): refresh it instead of opening a new one.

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

For **GathernApp**:
- New: `gh pr create --base main --head staging --title '<title>' --body-file <file>`.
- Open already: `gh pr edit <n> --title '<title>' --body-file <file>`.

For **GathernAppBusiness** (`b`):
- New: `gh pr create --repo gathernHolding/GathernAppBusiness --base main --head staging --title '<title>' --body-file <file>`.
- Open already: `gh pr edit <n> --repo gathernHolding/GathernAppBusiness --title '<title>' --body-file <file>`.

Never merge it. Merging is the team's call.

## Final card

```markdown
### 🚀 Release ready · v5.12.0

🟩🟩🟩🟩

| | Ticket | What ships | PR |
| --- | --- | --- | --- |
| ✅ | [GG-732](<ticket-url>) | Map pins from the search | [#981](<pr-url>) |
| ⚠️ | [GG-742](<ticket-url>) | Full-stay price on first load, still In QA | [#958](<pr-url>) |

Release PR: [#990](<pr-url>)
```

If a stage stops, the title becomes `### 💥 Release stopped at <stage>` with the
reason.

End with one bold line that fits the run, fresh each time, such as
**🚀 v5.12.0 is on the launchpad: 4 tickets, 1 still in QA. Your call before it
merges.** or **🚀 One ticket, one PR, straight through to main. Merge when ready.**
