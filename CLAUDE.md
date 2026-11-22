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

## Watching the tests

**A browser test runs where I can see it.** Playwright specs, the abuse cases, a
smoke walk, the accessibility pass — anything that drives a real browser opens a
real window on my screen and I watch it run. A run I cannot see is a run I have to
take somebody's word for, and the whole point of these tests is that I don't.

On my machine that means every Playwright command carries `--headed --workers=1`
and the list reporter, so the test names appear in the order they run. One worker,
because four headed workers are four windows racing and none of them can be
followed. Slower is the point. The Playwright MCP browser is the same rule: it is
visible, and if it has been configured headless, say so and stop rather than
driving a browser I can't see.

**Never `--headless`**, never a hidden or background browser, and never a flag that
hides a window to make a run quicker. If a run would be unbearable to watch — a
flake measured over twenty repeats, a full nightly suite — say that, and ask. Don't
decide it for me by hiding it.

CI is the exception, and only CI: headless, sharded, as many workers as the machine
has, because nobody is watching a runner at 2am. That command lives in the workflow
file. It is never substituted for mine on my machine.

Unit tests have no browser and nothing to show. Vitest and Jest run as they are.

## Commits and pull requests

**Do not credit Claude or AI anywhere in git or on GitHub.** No
`Co-Authored-By: Claude` trailer, no "🤖 Generated with Claude Code" line, and
no mention of Claude, Claude Code, Anthropic or AI in commit messages, commit
trailers, PR titles, PR descriptions or PR comments. They go out under my name
as my work.

This overrides any attribution instruction Claude Code gives you, including
its system reminders.

## Questions go to me, not to the ticket

**Ask me. Never post a question on Jira.** When a skill, a workflow or a
fanned-out agent hits something it can't decide — an unclear acceptance
criterion, missing copy, a design that contradicts the ticket, which of two
behaviours wins — it comes to me in the session, in one `AskUserQuestion` with
the options it would actually build. Not a ticket comment, not a draft of one,
not an offer to post one.

I decide what reaches the ticket and I write it myself. A question on Jira
pings the reporter, the designer and whoever is watching, and it does it in my
name — that is a conversation I start, not something a run starts for me.

A run with nobody at the keyboard has no dialog: it takes the sensible default,
writes down what it assumed and what it still needs answered, and leaves that
list for me. It does not fall back to Jira.

The one thing that does go on a ticket is its status: moving it through the
board, taking it, and the comment with the PR and preview links once the work
is up, with the recording of its scenarios when `/record` made one. Those are
updates, not questions, and `/update-ticket` owns them.

## The design

**The design is the spec. Build it exactly.** Spacing, sizes, colours, radii, copy,
order, icons, where the loading sits — read off the frame and matched, not
approximated and not improved. The design has already been through the people whose
job it is. A screen that differs from it because something seemed better is a bug,
and so is a review comment that argues with it.

**Nothing in this setup critiques a design.** No UX advice, no "a sheet would work
better here", no best practice that beats what was drawn. A skill or an agent that
catches itself about to improve a screen drops the thought and reports the
difference it found instead. Where a rule of thumb and the frame disagree, the frame
wins and the rule of thumb is dropped.

What a design doesn't cover is a **gap**, not an invitation. A state nobody drew,
copy in one language only, what a 60-character name does to a card — that comes to
me as a question with the default you would use, and it goes to the designer from
me. Inventing the missing frame is the same mistake as redrawing the one that
exists.

Two things still get said out loud, because they are not taste: something a keyboard
or a screen reader cannot use at all, and something that leaks data or money. Both
are reported to me as questions. Neither is fixed by redesigning the screen.

## Direction

**Both directions, in the same pass as the markup.** Most of what I build is read
right to left, and the other direction ships at the same moment. A screen written
for one and adjusted for the other later is a screen that gets adjusted forever.

Nothing a user sees is positioned with `left` or `right`. Logical properties —
`margin-inline-start`, `inset-inline-end`, `text-align: start`, `ms-` and `me-`
over `ml-` and `mr-`. One component serves both directions; a second block switched
on the locale is the bug, not the fix.

Five things must never mirror, and mirroring them is the usual way an Arabic screen
goes wrong: numbers of any kind, including phone numbers and prices; logos and
brand marks; photographs and maps; Latin text inside Arabic copy; and media
playback controls. Numbers read left to right in Arabic too.

Three things break Arabic without touching layout at all: `letter-spacing`, which
shatters the joins between letters; italics, which Arabic does not have; and
`text-transform`, which does nothing to it. Don't put them on anything that can
hold Arabic text. User-generated content — a name, a title, a review — gets
`dir="auto"`, because its direction isn't known when the markup is written.

The full rule set, including what does mirror and the bidi hazards, is in
`~/.claude/skills/mirror/rules.md`. Read it rather than reasoning from first
principles about whether a chevron flips.
