---
name: review
description: Review somebody else's pull request — against its ticket, its design and this repo's own decisions. Fans the reading out cold across dimensions, sends an adversarial verifier at every finding before it is allowed to be yours, walks the preview for what code alone can't settle, and hands you the comments to post in your voice. Fixes nothing, pushes nothing, posts nothing without your word. Use when the user asks to review a teammate's PR, somebody else's PR, or a PR by number or URL.
argument-hint: "<PR number or URL> [one dimension]"
---

# Review

Reviewing somebody else's work is a different job from reviewing your own. You can't
fix it, you can't push to it, and every sentence goes out under your name to a person
who has to live with it.

So the bar is higher than a finding's. A comment has to be **true, reproducible, and
worth the author's afternoon** — which is why stage 4 exists and why half of what the
readers find never reaches the PR.

## 1. Get the PR

1. `gh pr view <pr> --json number,url,title,body,author,headRefName,baseRefName,isDraft,additions,deletions,changedFiles,reviewDecision`.
   No argument: the PR for the current branch, and say whose it is before going on —
   if it is the user's own, this is the wrong skill and `/selfie` is the right one.
2. **Read it in a worktree, never in their branch.** A checkout over the user's own
   work, or a stray commit on somebody else's branch, is not recoverable with an
   apology:

   ```bash
   git fetch origin pull/<n>/head:pr-<n>
   git worktree add ../review-pr-<n> pr-<n>
   ```

   Every agent gets that path. `git worktree remove ../review-pr-<n>` at the end.
3. **The ticket.** The key from the branch name, the PR title, or a
   `gathern.atlassian.net/browse/<KEY>` link in the body, read with the Atlassian MCP
   `getJiraIssue`, cloudId `gathern.atlassian.net`: summary, description, acceptance
   criteria. No ticket: the PR body is the spec, and a PR with neither is the first
   comment.
4. **The design**, when the PR renders anything: the digest at
   `.claude/ledger/<KEY>/design.md` if the ticket has one. No digest and frames on
   the ticket: run `/figma-digester` at level 1 for the frames this PR touches, and
   no further — you are reviewing, not building.
5. **Read what has already been said.** Existing review threads and the bot's
   comments:

   ```bash
   gh api graphql -F owner=<owner> -F repo=<repo> -F number=<n> -f query='query($owner:String!,$repo:String!,$number:Int!){repository(owner:$owner,name:$repo){pullRequest(number:$number){reviews(first:50){nodes{author{login} body}} reviewThreads(first:100){nodes{isResolved path line comments(first:5){nodes{author{login} body}}}}}}}'
   ```

   A comment that repeats one already there reads as piling on, however right it is.
6. **A draft PR is not a request for a review.** Say so and ask once before reading
   it.

## 2. Size it

| The PR | What runs |
| --- | --- |
| Under 50 lines, one or two files | **bugs** and **ticket** only, verify, no preview walk |
| Normal — a feature, a few files | All four dimensions, security, the triggered specialists, verify, the preview walk |
| Over 600 lines, over 15 files, a shared file or a migration | All of the above plus `impact-scout`, and the walk is not optional |
| Too big to review honestly | **Say that first.** Review what you can hold, name every file you did not read, and say the review is partial. A review that implies it read 2,000 lines it skimmed is worse than no review |

`$ARGUMENTS` names one dimension: run only that, and say the rest was skipped.

## 3. Read it cold, all at once

Spawn four **cold-reviewer** agents in one message — **bugs**, **ticket**,
**design**, **patterns** — each with the worktree path, the base, the diff command,
the ticket text and its dimension. The **design** one also gets the digest path.
Nothing else: a reviewer handed your opinion returns your opinion.

A **security-scout** goes out in the same message, every time. Its findings keep
their own block and their attack sentence.

Then the specialists, each only on its trigger, in the same message:

| Trigger in the diff | Send |
| --- | --- |
| A mutation, a query key, a cache write | `cache-scout` |
| A changed API call, response type or parse | `contract-scout` |
| A file with many importers, a shared helper, a provider | `impact-scout` |
| A public route, metadata, a sitemap | `seo-scout` |
| `package.json` or the lock file | `dep-auditor` |
| A guard, a workaround or a constant nobody can explain | `git-archaeologist` |

That last one is the most underrated agent in a review. "Why is this here?" is the
most common review comment and the most expensive, because the answer is usually a
hotfix for a ticket nobody has read. Ask the history before you ask the author.

Eight agents in flight is the ceiling. The browser ones — `a11y-walker`,
`perf-scout` — wait for stage 5, because they need the preview and they share a
window.

## 4. Verify every finding before it is yours

This is the stage that makes it a review rather than a list of guesses, and it is not
optional on somebody else's PR.

Send one **finding-verifier** per finding, in parallel, each handed the claim and
nothing else — not who found it, not how severe they thought it was, not how many
agreed. Its job is to break the claim. It comes back with one of three:

| | What it means | What you do with it |
| --- | --- | --- |
| **confirmed** | It has the input or the state, and the line that does it | It can be a comment |
| **plausible** | True from the code, unprovable without the browser or the API | Prove it at stage 5, or post it as the question it is |
| **dropped** | The line that disproves it — a caller that guards, a type that can't be null, a default three files up | It never reaches the author |

**You post what is confirmed and ask about what is plausible.** A confident wrong
comment costs more than a missed bug: the bug can be found next week, the comment
can't be unsaid, and the author now reads every later review of yours expecting one.

Then do the parent's work on what survived: dedupe across dimensions, keep the
version with the concrete scenario, drop everything that argues with the design, and
say which dimensions came back `clean` so the user knows they ran.

## 5. Walk the preview

The Vercel preview on the PR, through `/smoke`'s mechanics: the ticket's main path,
both locales, desktop and mobile, console errors and failed requests, screenshots.
The browser is **visible** — `CLAUDE.md` has the rule.

- Every `plausible` finding gets its attempt here first. Proved in the browser, it
  becomes a comment with a screenshot, which is the only kind of comment nobody
  argues with.
- No preview, or a preview that doesn't build: that is comment number one, and the
  rest of the review is code-only. Say so.
- `a11y-walker` and `perf-scout` go out now, if stage 2 called for them.

## 6. Write the comments

- **Ten at most**, ranked, and fewer is better. A review with twenty-three nits gets
  argued with instead of acted on, and the two real ones go down with the rest.
- **Two lines each**, the shape `/review-reply` uses, pointed the other way: what
  breaks and the input that breaks it, then what it costs users or the code.
- Every comment carries `path:line` and the reproduction. A comment nobody can
  reproduce is a comment the author is entitled to ignore.
- Severity sets the verb: 🔴 has to change before merge · 🟠 should change, the
  author's call · 🟡 said once, never twice, and only if it still matters in six
  months.
- **Say the one good thing, if it is real** — the helper that stopped a duplicate,
  the test that covers the ugly case. One line, once, and never as a cushion for the
  criticism.
- Plain words. No "consider", no "maybe we should", no rhetorical questions, no
  stacked `nit:`, no teaching, no link to an article. A real question is asked as a
  question.
- The code is the subject of every sentence. Never the author.

## What never goes in a comment

- **The design.** Not the layout, not the interaction, not the copy. A difference
  from the frame is a finding; a better idea than the frame is not a review comment
  at all. `CLAUDE.md` is explicit and this is the skill most likely to break it.
- Anything the linter, Prettier or `tsc` already says. The CI said it for free.
- Taste the repo doesn't follow — a name you'd have picked, a pattern you prefer.
- A refactor the ticket didn't ask for. That is a ticket, not a comment.
- Anything already said by another reviewer or the bot. Agree in one line in the
  thread that exists, or say nothing.
- "While you're in here." No.
- **Never `--approve`, never `REQUEST_CHANGES`, never merge, never push to their
  branch, never resolve somebody else's thread.** The verdict on a teammate's work is
  the user's to give, by hand, as themselves.

## 7. Show it, then post only what the user picks

The card first:

```text
🔎 Review · PR #412 · GG-818 · 6 comments · 4 dropped · preview walked
```

| # | | Where | The comment | Proved by |
| --- | --- | --- | --- | --- |
| 1 | 🔴 | `useBooking.ts:88` | a second click sends the booking twice — no guard while in flight | verifier, and twice in the preview |
| 2 | 🟠 | `SearchList.tsx:40` | the deleted row stays until a hard refresh — the mutation invalidates nothing | cache-scout, confirmed |
| 3 | 🟡 | `filters.ts:12` | `price \|\| 100` shows 100 for a free night | verifier |

```text
🔒 1 🟠 — ReviewCard.tsx:33 renders an API review body as raw HTML
⏭️ seo, deps — nothing public and no dependency changed
dropped: 4 — nullable total (guarded in the caller), 3 others in the file
not read: nothing
dump: .claude/reviews/412.md
```

Then **one `AskUserQuestion`**: post all of them · post the 🔴 and 🟠 only · post
none, hand me the list · let me edit first. Never Jira, never a question on the PR.

On a go-ahead, post it as **one review with inline comments**, not fifteen separate
comments that each email the author:

```bash
gh api repos/<owner>/<repo>/pulls/<n>/reviews -f event=COMMENT -f body='<the summary line>' \
  -F 'comments[][path]=<path>' -F 'comments[][line]=<line>' -F 'comments[][body]=<two lines>'
```

`event` is always `COMMENT`.

## 8. Bank it, and re-review cheaply

Write `.claude/reviews/<PR>.md`: what was posted, what was dropped and the line that
disproved it, what the walk showed, and what is still a question. That file is the
whole point when the author pushes again — read it first, review only the new
commits, and never repeat a comment you already posted or already dropped. A reviewer
who re-litigates is a reviewer people stop requesting.

Remove the worktree. End with one bold line, fresh each time, such as
**🔎 Six comments on #412 — two of them questions, not verdicts.**
Nothing to say: **🔎 Read #412 end to end. Nothing worth the author's time.**
