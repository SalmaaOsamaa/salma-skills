---
name: pr-description
description: Write the pull request description for the current branch using the repo's own template — pick the right variant, fill every section with the least that covers it, and keep the auto-fill bot from overwriting it. Built for GathernApp's templates. Use when the user asks for a PR description, a PR body, or to fill in the PR template.
argument-hint: "[PR number or URL] [extra context about the change]"
---

# PR description

Fill the repo's pull request template for this branch, with the least content that
covers it: what broke, what changed, how to check it.

## 1. Find the PR and the template

1. `gh pr view [<pr>] --json number,url,title,body,headRefName,baseRefName` — with no
   PR given, this is the PR for the current branch. No PR yet: write the body for one
   about to be opened.
2. Read the repo's templates: `.github/PULL_REQUEST_TEMPLATE/*.md`, or
   `.github/pull_request_template.md` when there is no folder.
3. Not a `gathernHolding/` repo: use whatever template that repo has, or plain
   **What & Why / Changes / Testing** when it has none, and keep the rules below. The
   rest of this skill is GathernApp's setup.

## 2. Pick the variant

Pick by **what the work is**, not by the branch prefix. A bug fixed on a
`feature/` branch still takes `bugfix.md` — GG-858 did.

| Variant | For | Sections |
| --- | --- | --- |
| `feature.md` | new behaviour | What & Why · Related Issue · Changes · Screenshots · Testing · Checklist |
| `bugfix.md` | something broken | Issue · Root Cause · Fix · Testing · Checklist |
| `hotfix.md` | urgent production fix | Incident · Impact · Fix · Validation · Rollback Plan · Checklist |
| `refactor.md` | no behaviour change | What & Why · Approach · Risk · Testing · Checklist |
| `docs.md` | documentation only | What · Why · Checklist |
| `dependency-upgrade.md` | package bumps | Packages · Reason · Breaking Changes · Testing · Checklist |

The Jira issue type decides it: Bug is `bugfix`, Improvement on existing code with no
behaviour change is `refactor`, everything else is `feature`. `hotfix` only when the
branch is `hotfix/` or the user says it's a production issue.

## 3. Never trip the auto-fill bot

`.github/workflows/auto-fill-pr-template.yml` rewrites the PR body on open **and on
every push** when the body still looks unfilled. It fires on any of these, so none of
them may survive into the body:

- the footer line, `_✨ This PR description…_` or `_⚠️ AI generation unavailable…_`
- a placeholder: `[AI: …]`
- the word `TBD`
- a bare `Closes #` with no number

Delete the footer, replace every placeholder, and write the ticket under **Related
Issue** as `GG-725 — epic GG-705` or a `https://gathern.atlassian.net/browse/<KEY>`
link instead of `Closes #`. A filled body is left alone from then on.

## 4. Gather the material

- **The ticket**: the key from the branch, the PR title or a `browse/<KEY>` link.
  Read it with the Atlassian MCP `getJiraIssue`, cloudId `gathern.atlassian.net` —
  summary, description, acceptance criteria.
- **The diff**: `gh pr diff`, or `git diff <base>...HEAD` before the PR exists. The
  base is `staging`, or `main` for a hotfix.
- **The commits**: `git log <base>..HEAD --format='%s%n%b'`.
- **A feature doc** added on this branch under `docs/`: link it instead of repeating
  it. That is where the long reasoning belongs, not in the PR body.

## 5. Write it

Keep every section the template has, add no sections of your own, and write the least
that fills each one. The one addition is the preview line in the Checklist.

**One sentence per section.** Add a second only when one genuinely cannot carry it.
Anything longer belongs in the ticket or a `docs/` file, linked from here.

- **Issue** / **What & Why** — the ticket key, then what the guest saw or what this
  adds.
- **Root Cause** (bugfix) — which value, built where, read where, and why that broke.
- **Fix** / **Changes** — a flat list, one bullet per file: the file in backticks and
  a few words on what it now does. No prose, no grouping.
- **Testing** — the fewest numbered steps that prove it: the URL, what to do, what to
  see. Both locales and both viewports only when the change is visible. An
  `Automated:` line with the command when there are tests.
- **Screenshots** — keep the heading for a visible change and say what to attach.
  Drop it when nothing is visible.
- **Checklist** — every box ticked, none left empty. An item that genuinely doesn't
  apply is still ticked, with the reason on the line: `- [x] i18n keys added (if
  needed) — not needed, no user-facing copy`. An item that is simply not done yet is
  not a writing problem: say so to the user and offer to do it — add the test, add
  the key — before the PR goes up. Never tick something that isn't true.
- **Tested on the preview** — one extra line at the end of every checklist, carrying
  the preview URL so a reviewer can open it from there:

  ```text
  - [x] Tested on the preview — <preview-url>
  ```

  Take the URL from Vercel's comment on the PR, the `[Preview]` link in its table,
  and only when that row says `Ready`. Tick it when the preview was actually walked
  through — the **smoke** skill counts, so does the user saying they checked it.
  Not checked yet: offer to run **smoke** rather than ticking it. No preview yet,
  because the body is being written before the PR or the deploy is still building:
  leave the line out and say it goes in once the preview is live.
- **Stacked on another PR** — one line at the top naming the PR and the merge order.
  The only line allowed outside the template's sections.

## Style

- Simple English, concrete nouns, short sentences. No hype and no filler.
- Say what changed and why in a sentence. Don't restate the diff.
- Name Arabic copy and RTL explicitly when the change touches either.
- No emoji and no badges.

**Never credit Claude or any AI.** No `Co-Authored-By`, no "🤖 Generated with Claude
Code", and no mention of Claude, Copilot, Anthropic, AI or any tool in the body, the
title or a comment. The PR goes out under the author's name. This holds even when a
template or a bot already put such a line there — delete it.

## Tone

Factual and neutral. The PR describes the work, not how the author feels about it.

- No self-criticism, no apologies, no volunteering what wasn't done. Never write that
  something wasn't tested, wasn't finished or wasn't checked locally.
- No hedging. "This should work", "hopefully", "I think" — say what it does instead.
- Nothing disparaging about the code, the old code or anyone's work. "The header
  built the link from the current URL", not "the header was doing this wrong".
- Something the reviewer genuinely needs to know — a known limit, work left for
  later — goes in as a neutral fact with its ticket, `Riyadh-season links follow in
  GG-860`, never as a confession. Leave out anything that is only self-criticism.

## 6. Show, then apply

Show the full body and wait for the go-ahead. Then:

```bash
gh pr edit <number> --body-file <file>
gh pr create --base <base> --title '<title>' --body-file <file>
```

Write the body to a temp file, never inline — the text has backticks and newlines.

## Output

The body in one markdown block, then one line: the variant used and the ticket, such
as `bugfix.md · GG-858`. After applying, the PR link.
