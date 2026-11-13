---
name: docs-write
description: Write the feature or bug document for the current work under docs/features/ or docs/bugs/ — what it does, how it works, the decisions behind it and what was ruled out — from the ticket, the diff and the repo's existing docs. Use when the user asks for a feature doc, a bug write-up, or to document the change.
argument-hint: "[ticket key] [extra context about the change]"
---

# Docs write

Write the document this change leaves behind. This is where the long reasoning
lives — the PR body links here and stays short.

## 1. Where it goes

| Work | Folder |
| --- | --- |
| A feature, a story, a sub-task | `docs/features/` |
| A bug | `docs/bugs/` |

The file name is `<KEY>-<slug>.md`, with the slug taken from the branch so the two
match: `feature/GG-858/navbar-unit-types-open-old-map` gives
`docs/bugs/GG-858-navbar-unit-types-open-old-map.md`.

A sub-task writes into its parent's document rather than getting one of its own.
GG-732 did, under GG-708.

## 2. Match what the repo already does

Read the two newest documents in that folder and follow their headings, depth and
tone. They win over the default shape below. The folder is empty or the repo has no
`docs/`: ask where documents belong before writing one.

## 3. Gather the material

- **The ticket**: the key from `$ARGUMENTS`, the branch or the PR title. Read it with
  the Atlassian MCP `getJiraIssue`, cloudId `gathern.atlassian.net` — summary,
  description, acceptance criteria, parent epic.
- **The diff**: `git diff <base>...HEAD`, base `staging` or `main` for a hotfix.
- **The commits**: `git log <base>..HEAD --format='%s%n%b'`.
- **What the user tells you**: the approaches tried and dropped are usually only in
  their head or in the session. Ask what was ruled out if the diff doesn't show it.

Then find what the change made untrue, before writing anything new. Send one
**doc-syncer** with the diff: it searches the docs for the names this change
renamed, moved, removed or re-defaulted, fixes the mechanical drift itself — a
script that no longer exists, a moved path, a changed default, an import in an
example — and reports what needs a person, such as a paragraph whose reasoning this
change inverts or a screenshot of a screen that no longer looks like that. It writes
no new documentation, which is this skill's job, and it adds no comments to code.

A new doc beside three that now lie is a folder nobody trusts, and the lying lines
are findable in a way prose rot is not.

## 4. Default shape

Only when the folder has nothing to copy.

A feature:

```markdown
# <KEY> — <title>

## What it does
## Why
## How it works
## Decisions
## Known gaps
## Follow-ups
```

A bug:

```markdown
# <KEY> — <title>

## What happened
## Root cause
## The fix
## How it was verified
## Follow-ups
```

## 5. Write it

Unlike the PR body, length is fine here — but every paragraph earns its place.

- **How it works** — the mechanism, concretely. Name the files, the functions and the
  values that move between them.
- **Decisions** — what was chosen and what it was chosen over. An approach that was
  built and thrown away is the most useful thing in the document: say what it did,
  why it was dropped, and what that cost.
- **Known gaps** — what this does not cover, as a neutral fact with its ticket where
  there is one.
- Numbers that have to change together with something else, values predicted rather
  than measured, caches that can go stale — name them here.
- Simple English, concrete nouns. No hype and no filler.
- No mention of Claude, Copilot, Anthropic, AI or any tool.

## Output

The path written, then one line on what the document covers. When a PR is open, say
whether its body links the document yet.
