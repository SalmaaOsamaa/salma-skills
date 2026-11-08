---
name: branch-name
description: Write a git branch name as type/TICKET-ID/what-it-does — type is feature, enhancement, fix or hotfix, then the Jira ticket ID, then up to six words on what the branch does for the product. Use when the user asks for a branch name or asks to create a branch.
argument-hint: "[ticket ID] [what the branch does]"
---

# Branch name

Write one branch name for the work the user describes.

## Format

```text
type/TICKET-ID/what-it-does
```

Without a ticket:

```text
type/what-it-does
```

## Ticket ID

1. Look for a ticket ID like `GG-732` in `$ARGUMENTS`.
2. None given: ask for it in one line, and say they can skip it.
3. They have none or skip it: leave the ticket section out.

Write the ID in upper case: `gg-732` becomes `GG-732`.

## Type

- `feature`: something new for users.
- `enhancement`: makes something that already works better.
- `fix`: a bug fix that ships the normal way.
- `hotfix`: a production issue that goes straight to `main`.

Use `hotfix` only when the user says it is a production issue or it goes straight
to `main`. If their words don't make the type clear, ask.

## What it does

- What the branch does for users, from the product side, not the code:
  `price-the-whole-stay`, not `fix-price-calc-hook`.
- Six words at most, lower case, joined with hyphens.
- Letters, digits and hyphens only.
- Take it from the user's words. If they gave only a ticket ID, read the ticket's
  summary with the Atlassian MCP `getJiraIssue`, cloudId `gathern.atlassian.net`,
  and write it from that.

## Output

Show only the branch name in a code block. Create the branch with
`git switch -c <name>` only when the user asks.

## Examples

```text
feature/GG-732/draw-map-pins-search-chose
enhancement/GG-801/stop-price-tags-overlapping-on-map
fix/GG-742/price-full-stay-not-one-night
hotfix/GG-815/stop-checkout-crash-on-ios
fix/keep-guest-filters-after-opening-unit
```
