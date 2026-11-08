---
name: selfie
description: Review your own branch the way Claude would, before the PR goes up, in a fresh agent that hasn't seen this session. Checks the changes against the Jira ticket and the project's rules, then fixes what the user picks. Use when the user asks to review their own changes before opening a PR.
---

# Selfie

Take a good look at your own changes before anyone else does, the way Claude would
review them.

## 1. Gather the changes

1. Base: the PR's base when a PR exists (`gh pr view --json baseRefName`), else
   `staging`. A `hotfix/` branch uses `main`.
2. `git fetch origin <base>`. The changes are
   `git diff $(git merge-base origin/<base> HEAD)`, which covers committed and
   uncommitted work, plus new files from `git status`.
3. No changes: say so and stop.
4. Find the ticket key in the branch name and read the summary, description and
   acceptance criteria with the Atlassian MCP `getJiraIssue`, cloudId
   `gathern.atlassian.net`. No ticket: use the PR title and body, or the user's own
   words.

## 2. Send it to a fresh agent

Start a new general-purpose agent. Give it the repo path, the base, the diff
command, the ticket text and the brief below. Don't give it this session's views on
the code: the point is a read that isn't anchored on yours.

Brief:

- Review this branch as a senior engineer on this codebase would.
- Read the project's rules first: `CLAUDE.md`, `AGENTS.md`, the README, `docs/`,
  and the lint and TypeScript config.
- Read each changed file whole, and its callers, not only the changed lines.
- Look for: bugs with a concrete input that breaks them; parts of the ticket that
  aren't done; code that goes against the project's patterns or rebuilds a helper
  that exists; what users would hit (loading, empty and error states, mobile,
  Arabic and right-to-left, missing translation keys); slow code on hot paths.
- Skip style the linter doesn't enforce, and anything without a concrete scenario.
- Return at most ten findings, worst first: severity (high, medium or low),
  `path:line`, the problem in one sentence, the scenario that breaks, the fix.

## 3. Check and show

Check each finding against the code yourself and drop the ones that don't hold.
Show one line, then one table:

```text
🤳 Selfie · GG-742 · 3 things to touch up
```

| # | | Where | Finding | Verdict |
| --- | --- | --- | --- | --- |
| 1 | 🔴 | `unitCardTotals.ts:48` | `nights=0` in the URL shows a 0 SAR total | Fix now |

🔴 high, 🟠 medium, 🟡 low. Then ask: fix all, pick by number, or none.

## 4. Touch up

- Fix the chosen ones with the smallest change in the project's style.
- Run the project's lint, type check and the tests near the change. Fix what fails.
- Don't commit. That is left to `/done` or the user.

End with one bold line, fresh each time, such as
**🤳 Looking sharp: 3 fixed, ready for /done.**
Nothing found: **🤳 Flawless selfie. Nothing to touch up.**
