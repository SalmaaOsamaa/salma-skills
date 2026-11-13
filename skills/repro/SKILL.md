---
name: repro
description: Reproduce a bug from its Jira ticket in the browser, find what actually causes it, and write it up as a bug document through the docs-write skill. Investigation only — it changes no code. Use when the user asks to reproduce, investigate or dig into a bug.
argument-hint: "<ticket key> [preview or production URL]"
---

# Repro

Reproduce the bug, find the mechanism, write it down.

**This skill changes no code.** It ends with a document, not a fix.

## 1. The ticket

- The key comes from `$ARGUMENTS` or the current branch. None: ask for it.
- Read it with the Atlassian MCP `getJiraIssue`, cloudId `gathern.atlassian.net`, view
  `evidence`: summary, description, steps to reproduce, environment, expected against
  actual, and the attachments.
- Only Mobile Web and Desktop Web apply to this repo. Note which one the ticket means.
- The ticket has no steps: say what's missing and ask before guessing at them.

## 2. Where to reproduce it

- A URL in `$ARGUMENTS` wins.
- Otherwise production. Use a preview only when the ticket names one, or when the bug
  is on work that hasn't shipped.
- Take the locale and viewport from the ticket. When it doesn't say, start with Arabic
  on desktop — that is what a guest gets by default.

## 3. Reproduce it

Drive the browser with the Playwright MCP. Follow the ticket's steps exactly before
trying anything of your own.

At each step capture the URL, what's on screen, console errors and failed requests.
Screenshot the moment it goes wrong.

- **Reproduced**: note the smallest set of steps that does it, and the ones that turn
  out not to matter.
- **Not reproduced**: try the other locale and the other viewport, then stop. Say what
  was tried and what happened instead. Never write the document for a bug that didn't
  reproduce — a guess sends the next person down the wrong path.

Before you leave the browser, write down two things the write-up needs and nobody
can recover later: **which entry point you reproduced it from** — a cold deep link,
a click in from search, the back button, a resumed session — and **which step of the
flow it broke at**. Then try the one other entry point you'd bet on.

Those two facts are the spine `/regress` generates its thirty flows from, and an
entry point nobody recorded is the commonest reason a fixed bug comes back on a
path nobody tried.

## 4. Find the mechanism

From what reproduced, go into the code: which value, built where, read where, and why
that produces what the guest saw. Trace it to the line that does it rather than
stopping at a plausible suspect.

`git log -S '<the value or function>'` often names the commit or PR that introduced
it. Say which when it does.

Past one or two lines of history, send a **git-archaeologist** with the question
instead of reading the log here. It works from the lines rather than the file,
follows the commit to the PR conversation and the ticket, and labels every
conclusion documented, inferred or unknown — so a guess never reaches the write-up
as a cause. Two of its answers change a bug report completely: this was fixed once
and reverted, and this guard was a hotfix for a ticket nobody has read.

Read the files. Change nothing.

## 5. Write it up

Run the **docs-write** skill for a bug document. It reads the ticket and the branch
itself — give it what reproducing showed: the steps that do it, the mechanism, and the
paths of the screenshots.

A fix is obvious: put it under **Follow-ups** as what would change and where. Still
change nothing.

## Output

One line: reproduced or not, the document path, and the mechanism in a sentence.

To fix it, run `/kickoff` on the ticket, then `/regress` with this document. It
turns the mechanism above into a test that fails first, so the fix is proved rather
than assumed.
