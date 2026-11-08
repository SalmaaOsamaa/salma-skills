---
name: selfie-gemini
description: Predict the comments the Gemini Code Assist bot will post on your PR, before it posts them, in a fresh agent that learns from Gemini's past comments on the repo. Fixes the real ones now and readies a reply for the rest. Use when the user asks what Gemini would say, or to review their changes the way Gemini does.
---

# Selfie Gemini

See your changes the way Gemini will, and deal with its comments before it posts
them.

## 1. Gather the changes

1. Base: the PR's base when a PR exists (`gh pr view --json baseRefName`), else
   `staging`. A `hotfix/` branch uses `main`.
2. `git fetch origin <base>`. The changes are
   `git diff $(git merge-base origin/<base> HEAD)`, which covers committed and
   uncommitted work, plus new files from `git status`.
3. No changes: say so and stop.

## 2. Send it to a fresh agent

Start a new general-purpose agent. Give it the repo path, the base, the diff command
and the brief below. Give it no ticket and no product context, because Gemini has
none, and none of this session's views on the code.

Brief:

- Predict the inline comments Gemini Code Assist will post on this PR.
- Learn its habits from its recent comments on the repo:

  ```bash
  gh api "repos/<owner>/<repo>/pulls/comments?per_page=100&sort=created&direction=desc" --jq '[.[] | select(.user.login == "gemini-code-assist[bot]")] | .[0:40][] | {path, body}'
  ```

- Follow `.gemini/styleguide.md` and `.gemini/config.yaml` when the repo has them.
- Gemini sees only the diff and the changed files. Predict what it would flag even
  when the app's context would make the comment wrong.
- Its usual targets: values that could be null, undefined or NaN; server rendering
  and hydration; side effects in `useMemo`, render or reducers; date and timezone
  parsing; missing imports or library APIs that don't exist; duplicated code; loose
  types; slow loops.
- Return each predicted comment: Gemini's severity (critical, high, medium or low),
  `path:line`, and the comment in Gemini's voice, in one or two sentences.

## 3. Judge and show

Now bring in what Gemini doesn't know: read the ticket (key from the branch name,
Atlassian MCP `getJiraIssue`, cloudId `gathern.atlassian.net`), the project's rules
and the code around each comment. Judge each predicted comment the way the
check-review skill does:

- **Fix now**: the problem is real.
- **Leave**: it misses the context. Write the reply now, in the review-reply
  format, ready for when Gemini posts it.

Show one line, then one table:

```text
🤳 Selfie Gemini · GG-742 · 3 comments coming
```

| # | | Where | Gemini will say | Verdict |
| --- | --- | --- | --- | --- |
| 1 | 🔴 | `dates.ts:22` | "`new Date(dateString)` parses date-only strings as UTC…" | Fix now |

🔴 critical or high, 🟠 medium, 🟡 low. Then ask: fix all, pick by number, or none.

## 4. Touch up

- Fix the chosen ones with the smallest change in the project's style.
- Run the project's lint, type check and the tests near the change. Fix what fails.
- Don't commit. That is left to `/done` or the user.

End with one bold line, fresh each time, such as
**🤳 2 fixed before Gemini even looks. 1 reply ready for when it posts.**
Nothing predicted: **🤳 Gemini will have nothing to say. Flawless.**
