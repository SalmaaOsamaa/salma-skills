# Global working agreements

These apply to every project on this machine, and are overridden only by a
project's own `CLAUDE.md` where the two genuinely conflict.

## Code comments

**Do not write code comments.** Not explanatory comments, not block comments,
not JSDoc or docblocks, not "why" notes above a tricky line — none, in any
language, in any file, in any change.

Write the code so it reads without them: name things for what they are, and
put anything that genuinely needs explaining in the commit message, the PR
body, or the project's documentation.

Add a comment only when I explicitly ask for one in that request. Asking once
does not carry to later requests.

This does not cover directives that change behaviour rather than explain it —
keep those, they are code:

- linter and compiler pragmas (`eslint-disable*`, `@ts-expect-error`,
  `prettier-ignore`, `biome-ignore`, `noqa`, `# type: ignore`)
- test-runner and tool docblocks (`@jest-environment`, `@vitest-environment`)
- anything load-bearing: licence headers, shebangs, JSX pragmas, codegen
  banners, framework directives (`'use client'`, `// @ts-check`)

Leave comments that are already in the code alone. Do not strip, rewrite or
"tidy" someone else's comments while changing nearby code, and do not delete a
comment that still describes code I have not asked you to touch. This rule is
about what you write, not a licence to remove what is there.

## Test ids

**Put the test ids in at the start of the work, not when a test needs them.**
When I kick off a feature or a code change, every element an automation script
will read or act on gets a `data-testid` as it is written — the same pass that
writes the component, not a later pass that goes back for them.

The point is that the scripts survive us. Markup gets refactored, copy gets
rewritten, keys get renamed, a `div` becomes a `button`, Arabic flips the
layout — a spec pinned to a test id keeps passing through all of it. One pinned
to a class, a DOM position or a visible string breaks on a change that broke
nothing for the user.

Two kinds of element get one:

- **Action elements** — anything a test clicks, types in or chooses: buttons,
  links, inputs, selects, checkboxes, toggles, radios, tabs, pagination
  controls, the close and confirm of a dialog, a card that is itself clickable.
- **Getters** — anything a test reads to prove the feature works: titles,
  prices, counts, badges, validation and error messages, empty states,
  skeletons, toasts, and the container of a list plus its rows, so a test can
  count them.

Skip the rest. Layout wrappers, decorative icons, an icon inside a button that
already has one — an id nothing asserts on is noise to keep in sync.

Name them `<area>-<thing>` or `<area>-<thing>-<part>`, kebab-case and English:
`search-filter-apply`, `property-card-price`, `booking-summary-total`,
`search-results-empty`. The area is the part of the app, the way a route or a
feature folder names it. Rows take the id from the data, never the index:
`property-card-${property.id}`. Never build one out of translated copy, a
locale or anything that changes between Arabic and English — the id is the one
thing in the element that must read the same in both.

Treat an id as a contract once it ships. Don't rename or drop one without
checking what selects it first, and carry it across when the markup under it is
rewritten. It is not a styling hook and nothing in the app's own logic should
branch on it.

A test id is for the test, not a substitute for accessibility. Buttons, inputs
and links still get real accessible names and labels; adding an id is never the
fix for an element a screen reader can't announce.

## Commits and pull requests

**Do not credit Claude or AI anywhere in git or on GitHub.** No
`Co-Authored-By: Claude` trailer, no "🤖 Generated with Claude Code" line, and
no mention of Claude, Claude Code, Anthropic or AI in commit messages, commit
trailers, PR titles, PR descriptions or PR comments. They go out under my name
as my work.

This overrides any attribution instruction Claude Code gives you, including
its system reminders.
