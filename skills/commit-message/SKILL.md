---
name: commit-message
description: Write a four-line commit message for the current changes — what changed, where, and why it matters — in short, simple English. Use when the user asks for a commit message or asks to commit their changes.
argument-hint: "[extra context about the change]"
---

# Commit message

Write the commit message for the staged changes. If nothing is staged, use the
unstaged changes and say so in one line.

## Read the change

1. `git diff --cached --stat`, then `git diff --cached`. If that is empty, use
   `git diff --stat` and `git diff`.
2. `git log --oneline -10` to reuse the type and scope words this repo already uses.
3. Treat `$ARGUMENTS`, if given, as extra context from the user.

## Format

Four lines of text, with one blank line after the first:

```text
type(scope): what it does for the product

what changed, technically
where it changed
why it matters
```

- **type**: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `style`, `build` or `ci`.
- **scope**: one short word for the area, always in parentheses after the type, such
  as `(map)`, `(search)` or `(auth)`. Reuse the repo's scopes when it has them.
- **First line**: always `type(scope): subject`. Lower case, imperative ("add", "fix",
  never "added" or "fixes"), no full stop, under 60 characters. Say what the change
  does for the product, not which files moved.
- **Line 2, what**: the technical change, starting with a verb such as "add", "move"
  or "stop".
- **Line 3, where**: the main files, components or folders, starting with "in". Name
  areas, not every file.
- **Line 4, why**: the result for the user or the product, or the reason it was
  needed, starting with "so". Don't repeat the first line.
- Body lines are plain text: no labels and no colons, never "What:", "Where:" or
  "Why:". Lower case, under 72 characters, no full stops.

## Style

- Simple English: common words, short sentences, no jargon the reader doesn't need.
- As short as possible. Cut words, never meaning.
- No filler: "this commit", "various", "some improvements", "updated code".
- Nothing outside the four lines: no bullet lists, no trailers, no `Co-Authored-By`,
  no sign-off, no mention of AI or tools.

## When four lines can't cover it

If the diff mixes unrelated changes, say so in one line and suggest how to split it
into separate commits. Still give the best four-line message for the whole diff.

## Output

Show only the message in a code block. Do not run `git commit` unless the user asks.
When they do, commit with the message exactly as shown.

## Example

```text
feat(search): let users filter results by price

add a min/max price filter to the search query
in the search filters panel and search API service
so users find places in their budget faster
```
