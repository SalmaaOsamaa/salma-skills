---
name: selfie
description: Review your own branch the way Claude would, before the PR goes up, in a fresh agent that hasn't seen this session. Checks the changes against the Jira ticket and the project's rules, then fixes what the user picks. Use when the user asks to review their own changes before opening a PR.
---

# Selfie

Take a good look at your own changes before anyone else does, the way Claude would
review them.

Your own branch only. Somebody else's pull request is `/review`, which verifies
every finding before it is allowed to be a comment and posts nothing without being
told to.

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
at once: **bugs**, **ticket**, **design**, **patterns**. Four reads of the same diff
along four axes beat one agent trying to hold all four, which quietly drops two.

Each brief carries the repo path, the base, the diff command, the ticket text, and
its dimension — nothing else. The **design** dimension also gets the path to the
ticket's design digest, `.claude/ledger/<KEY>/design.md`: the frame is the standard
it reviews against and no diff shows it. That is the designer's spec, not this
session's reasoning, so it doesn't warm the read. In particular, **not this session's views on the
code**: the point is a read that isn't anchored on yours, and an agent handed your
hypothesis returns it confirmed.

That also means not the ledger. Every other agent in this setup reads it first; a
cold reviewer doesn't, because `decided` and `open` are this session's reasoning and
reading them is what makes the read warm. The ticket is the standard it reviews
against, and the ticket is enough.

**One more agent goes out in the same message, and it is not a cold reviewer.**
Send a **security-scout** over the same diff. It reads for the front-end leak
classes nobody catches by reading for bugs — a token in storage, a booking
reference in a query string that reaches analytics and the logs, HTML from an API
rendered raw, a redirect target taken from a parameter, a check that only exists on
the client — and it returns each one as the attack: who sends what, and gains what.
It exploits nothing and fixes nothing.

Its findings go on the card as their own block, not mixed into the four dimensions,
and a 🔴 from it outranks everything else there. A security finding that scrolls
past under four headings is a security finding nobody read.

## 3. Check and show

Merge the four reports, then earn your keep as the parent:

- **Dedupe.** The same missing test id shows up under design and patterns. Keep one.
- **Drop every finding that argues with the design.** A reviewer who would have
  drawn it differently has found nothing. A difference from the frame stays; a
  better idea than the frame doesn't reach the user.
- **The security findings keep their own block**, above the table and in the same
  order the scout returned them, with the attack sentence intact. Rewriting one as a
  one-line finding loses the thing that makes somebody act on it.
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

The security block sits above that table, or says `no findings` with what was read:

```text
🔒 1 🔴 · 1 🟠
🔴 utils/auth.ts:19 — any XSS on the origin reads the token from localStorage and keeps the session
🟠 ReviewCard.tsx:33 — a review body from the API is rendered as raw HTML
```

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
