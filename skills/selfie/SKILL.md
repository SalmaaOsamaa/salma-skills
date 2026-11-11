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

## 2. Send it out cold

Spawn four **cold-reviewer** agents in one message, one per dimension, so they run
at once: **bugs**, **ticket**, **ux**, **patterns**. Four reads of the same diff
along four axes beat one agent trying to hold all four, which quietly drops two.

Each brief carries the repo path, the base, the diff command, the ticket text, and
its dimension — nothing else. In particular, **not this session's views on the
code**: the point is a read that isn't anchored on yours, and an agent handed your
hypothesis returns it confirmed.

That also means not the ledger. Every other agent in this setup reads it first; a
cold reviewer doesn't, because `decided` and `open` are this session's reasoning and
reading them is what makes the read warm. The ticket is the standard it reviews
against, and the ticket is enough.

## 3. Check and show

Merge the four reports, then earn your keep as the parent:

- **Dedupe.** The same missing test id shows up under ux and patterns. Keep one.
- **Check every finding against the code yourself** and drop the ones that don't
  hold. A reviewer that misread a caller is confidently wrong, and showing the user
  a finding you haven't opened is how the next selfie stops being read.
- **Keep the worst version.** Where two reviewers found the same bug at different
  severities, take the one with the concrete scenario.
- A dimension that came back `clean` gets a line of its own, so the user knows it
  ran rather than that it found nothing.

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
- Append the 🤳 block to `.claude/ledger/<KEY>.md`: found, fixed, and each one
  declined with the reason in a sentence. A finding the user waved off will come
  back from a reviewer, and the ledger is where the answer already is.

End with one bold line, fresh each time, such as
**🤳 Looking sharp: 3 fixed, ready for /done.**
Nothing found: **🤳 Flawless selfie. Nothing to touch up.**
