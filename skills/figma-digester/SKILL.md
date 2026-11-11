---
name: figma-digester
description: Read a Figma design through the Figma MCP in three levels — the frames and the states, then the tokens, components, copy, test ids and the recipe for reaching each state, then a cold re-read plus a browser loop that screenshots what was built, has a fresh agent judge it against the frame, fixes what it proves and goes round again. Banks every level in the ticket's ledger, so the build, the specs and the review read one digest instead of each reopening Figma. Use when the user gives a Figma link or a design screenshot, asks what the design says, asks to digest or re-read a design, or asks whether what was built matches the design.
argument-hint: "<ticket key or Figma URL> [1 | 2 | 3] [--design <path>] [--frame <node>] [--rounds <n>]"
---

# Figma digester

A design read once, in one pass, is a design half read.

One `get_design_context` comes back looking like an answer, so nobody looks again —
and the empty state, the Arabic frame and the token behind the blue were never in
it. Then the next agent reopens Figma, reads it differently, and now the specs, the
component and the review each measure against a different design.

This skill reads in **three levels**, each one checking what the level before it
claimed, and writes the result where every following agent reads it.

**The levels are cumulative and banked.** Level 2 reads level 1 out of the ledger
instead of calling `get_metadata` again. Nothing is read from Figma twice.

## Where it lands

```text
.claude/ledger/GG-822.md              the 🎨 block — six lines, what the next stage needs
.claude/ledger/GG-822/design.md       the digest — the tables, the recipes, never loaded whole
.claude/ledger/GG-822/design/         the frame screenshots and the exported assets
.claude/ledger/GG-822/built/          level 3's screenshots and readouts, numbered by round
.claude/ledger/GG-822/match.md        level 3's log — four lines a round, per frame
```

The **ledger** skill has the format, and two of its rules decide this one: the
digest is a dump, so it never comes back into the session whole, and a following
agent is handed `.claude/ledger/<KEY>/design.md` rather than a design pasted into
its brief.

## Opening a session

Whatever the level:

- From `figma.com/design/<fileKey>/<name>?node-id=<nodeId>` take the file key and
  the node id, turning `-` into `:`. On a `/branch/<branchKey>/` URL the branch key
  is the file key.
- The link comes from `$ARGUMENTS`, the ticket's Design field, or the description.
  None, or the Figma MCP isn't connected: say so, stop, and name what the ticket
  alone cannot settle. Don't guess a design.
- `create_session` with the file key and the ticket in the task description, once.
  Reuse that session id for every call in every level, including a level run an
  hour later.
- The level comes from `$ARGUMENTS`. None given: level 1, and say the next level is
  one word away.
- Level 3 also needs the Playwright MCP and the app running. Neither is needed for
  levels 1 and 2, so a missing browser never blocks a digest — say the `playwright`
  server needs to connect (`/mcp`), or ask for the dev URL, and bank what you have.

## Who does the reading

Three frames or fewer: read them here. More: one **design-scout** per frame, all in
a single message, each one running the level you are running.

Both levels earn it, for different reasons. A `get_design_context` is the biggest
payload in this skill, and `get_screenshot` puts a real image in the window — nine
frames of that and the digest is written in whatever room is left. The scouts read,
the dumps hold it, and the session keeps the conclusions.

Each brief carries four things and nothing else:

- the one frame — file key, node id, session id, and the level;
- the ledger path, `.claude/ledger/<KEY>.md`, to read first;
- its own dump path, `.claude/ledger/<KEY>/design-<frame>.md`;
- the token and component names found so far, so four scouts don't invent four
  names for the same spacing.

Level 3 reads differently, because its two agents are there to be independent
rather than to be parallel. One **screen-walker** owns the browser for one frame's
round and hands back paths; one **screen-matcher** judges two images and has no
other tools at all. Both are spawned fresh per round, both are sequential — one
browser — and neither is ever handed what the other knows.

Merging is yours: one token name per value, one component per Figma component, the
union of their gaps, and the shorter reading when two disagree. A scout that
couldn't map a component says so confidently — open the one you would act on.

## Level 1 · 🖼️ Shape

**The question: what states exist.** No `get_design_context` at this level, and the
whole answer for `/sharpen` and `/write-tests`.

- `get_metadata` on the node: every frame the designer drew, with its id and size.
  All of them, not the first few.
- `get_screenshot` per frame, saved under `design/`. What it shows and in what
  order, read off the image rather than off the layer name.
- `get_comments` on the node. The note saying which frame is the hover state is
  usually a comment, not a name.

One row per frame, and the row is a state:

| Frame | Node | Size → viewport | The state it is | Locale |
| --- | --- | --- | --- | --- |
| Map · list open | `412:88` | 1440 → desktop | list over the map, zoom kept | en |
| Map · no results | `412:96` | 390 → mobile | empty, with Change filters | ar |

Then the three readings that are findings rather than rows:

- A state the code must handle with **no frame** — empty, error, loading, disabled,
  guest, longest content. That is a hole, and it goes to `/sharpen`.
- A frame that **contradicts a criterion**. Name both sides. Never pick a winner.
- Frames in one locale or one viewport only, where the ticket asks for both. One
  locale is the normal case rather than an oversight — the other direction is
  derived, not drawn, and the **mirror** skill is what derives it. Record which
  direction each frame is in; everything downstream needs to know which of the two
  it is looking at.

## Level 2 · 🧩 Contract

**The question: what the code is made of.** Run it before the component is written,
not after.

- `get_variable_defs` on the node: the tokens — colour, spacing, radius, type.
- `get_code_connect_map`, then `search_design_system` for whatever it doesn't
  cover: the Figma component to this repo's component.
- `get_design_context` per frame. **Load the figma-design-to-code skill first — the
  Figma MCP requires it.** What comes back is a reference to read, not code to
  paste.
- `download_assets` for an icon or an image that isn't a component.
- A frame that animates: `get_motion_context`, and the **figma-implement-motion**
  skill.

Four tables in the digest:

| Table | What a row is | Why it is the one that matters |
| --- | --- | --- |
| Tokens | `--spacing-4`, not `16px` | A raw value survives until the theme changes, then it is a bug nobody can find |
| Components | `Button/primary/lg` → `src/components/Button` | Stops a second button being built beside the first |
| Copy | the string, English and Arabic as drawn, the key once `/i18n` names it | `/i18n` and the specs both pin this, so it gets written down once |
| Test ids | `search-results-empty`, `property-card-price` | Named here, written in the same pass as the markup, the way `CLAUDE.md` asks |

The test id table is why this level runs before the build. It is the only document
that exists before the code and already knows every element a test will click or
read — the action elements and the getters, `<area>-<thing>`, English, never built
out of translated copy.

Then the **gaps**, worth as much as the tables: a value with no token, a component
with no code counterpart, copy in one language, an asset somebody has to export by
hand. Each gap is a decision someone makes, so each one is a line under the
ledger's `open` — not a silently hardcoded hex.

### The match recipe

The last thing level 2 writes, and the reason level 3 can run months later without
reopening anything. A frame is a state; the recipe is how the app is put into it.

One per frame, in the digest:

```text
frame:       Map · no results · 412:96
url:         /search?city=riyadh&maxPrice=1 · ar
viewport:    390 × 844
steps:       click search-filter-apply → wait for search-results-empty
reached when: search-results-empty is visible, 0 search-result-card rows
measure:     search-results-empty, search-filter-apply, search-results-count
volatile:    the map tiles, the "updated N min ago" line
```

- **url** carries the locale. Arabic is the default at `/`, English lives under
  `/en`, and the frame's locale from level 1 decides which one this frame is. Write
  the recipe for **both** directions — the same steps, the other URL. A state drawn
  once still has to be walked twice, because the direction nobody drew is the one
  nobody has looked at.
- **steps** are the clicks that surface the state, in the test ids level 2 just
  named — which is why this is written here and not guessed at level 3. A state
  that needs a filter, a tab, a hover, a scroll or an open drawer says so.
- **reached when** is the one assertion that proves the app is showing this frame
  and not its default. Without it a walker screenshots whatever loaded.
- **a data state the app can't produce** — the failed request, the empty list that
  needs an empty account — gets its lever here: the query that genuinely returns
  nothing, the seeded account, or a stubbed response through Playwright's own
  routing as the last resort. Name the lever; a state reached by faking the DOM
  proves nothing about the screen.
- **volatile** is what differs every run. Unnamed, it becomes a difference somebody
  investigates twice.
- A state no browser can reach — behind a payment, a push, a third-party widget —
  is written as `manual`, with the reason. Honest, and checked by a person.

Write a recipe for every frame in the table, including the ones already built. The
set of recipes is what `/kickoff` banks on a fresh branch, and the ones for frames
nobody has built yet work unchanged the day they are.

## Level 3 · 🔍 Match

**The question: is what we built exactly what was drawn.** Three reads, and not one
of them belongs to whoever wrote the code.

This is the level the skill is for, and the only one that changes code. It is not
part of `/prove` — `/prove` proves the behaviour, this proves the screen.

Run it once the screen renders. `/kickoff` runs it at the end of its own chain when
the branch already has the UI on it; on a fresh branch there is nothing to compare,
so it banks the recipes and names the command instead.

**Where the app is.** The recipes hold paths, not origins. The base URL comes from
`$ARGUMENTS`, or the dev server the repo starts with, or a PR's Vercel preview the
way `/smoke` finds one — asked once, written into `match.md`, and the same for every
frame in the run. A preview is the honest one to use after a push; a dev server is
the one that lets a fix land and be re-walked in the same round.

**No Figma, just a picture.** A design screenshot dropped in a chat is a legitimate
drawn side: `/figma-digester <KEY> 3 --design <path>`. The loop runs identically
with the image as the frame, minus the token column — there is no variable behind a
PNG, so those rows read as values and the digest says the drawn side was a picture.

### The cold re-read

A fresh **design-checker** agent gets the Figma URL, the session id and the digest
path — and nothing this session believes. It reads the node itself, writes its own
frame table and token list, *then* diffs against the digest, and returns only the
mismatches.

That order is the whole trick. An agent handed the digest first confirms it; an
agent that reads before it compares finds the frame we skipped. Every mismatch it
returns is corrected in the digest, with a line saying what the first read got
wrong.

It touches Figma only, so it runs while the first walk is still loading the page.

### The loop

One frame at a time, and a frame is done when a fresh pair of eyes says it matches.

| | What runs | What it is handed | What it may not see |
| --- | --- | --- | --- |
| 1 | a **screen-walker** agent | the recipe, the round's two paths, the test ids | the design |
| 2 | a **screen-matcher** agent | the two images, the readout, the frame's row | the code, the diff, the last round |
| 3 | the fix | the matcher's rows, this repo's token table | — |
| 4 | round again | — | — |

The agents are fresh every round, and that is the point rather than the overhead.
An agent that watched itself fix the padding reports the padding fixed. One spawned
into a round knowing nothing but two pictures reports what the pictures say — which
is the only reason this loop converges on the design instead of on our opinion of
it.

The Playwright MCP drives one browser, so walks are sequential: one frame's round
at a time, never a fan-out. The matcher is just reading two files, so it can judge
the frame you have finished walking while nothing else waits on it.

### Both directions

A state is drawn in one direction and shipped in two, so a frame is not done when
the drawn direction matches.

- **The drawn direction** runs as above: walk it, judge it against its frame.
- **The other direction** has no frame to judge against, so it is walked too and
  the matcher runs in `mirror` mode — both shots, both readouts, and the path to
  the **mirror** skill's `rules.md`. It answers a different question: do these two
  differ exactly where the rules say they differ, and nowhere else.
- **Both drawn** for the same state, which is rare: judge each against its own
  frame, then run `mirror` mode over the pair anyway. A designer's own pair
  disagreeing with the rules is worth finding before it is built.

Mirror mode's three rows are fixed in the same loop as everything else, under the
same autonomy rule: a `should have flipped` or `should have held` row marked `sure`
is a `rtl` class fix — logical properties, or the thing that should never have
mirrored put back. A `differs for no reason` row is structural until proven
otherwise: stop and ask.

A frame that matches its drawn direction and fails mirror mode is the common
result, not an odd one. It is also the whole reason this runs: nobody opens the
other language until QA does.

### What you may fix between rounds

Only what the matcher marked `sure`, and only in these classes:

| class | the edit | the rule that governs it |
| --- | --- | --- |
| `spacing`, `colour`, `type`, `token` | the token from level 2's table | never the raw value that happens to match today |
| `copy` | the locale file, both languages | through `/i18n`'s keys, never a string in the markup |
| `variant` | the component's own prop | never a one-off override beside it |
| `rtl` | logical properties, or the mirrored case | never a second block switched on the locale |
| `asset` | the export from level 2 | never a redraw in CSS |

Everything else stops the loop for that frame and comes to the user with both
screenshots side by side:

- **`structure`** — an element in a different order or place, missing, or extra.
  That is a decision about the markup, and the matcher can't see what else renders
  it. One line on what moved, both images, and the question.
- **anything `unsure`** — it goes in the final report as a row for the user to look
  at, never an edit. The matcher is told to be honest about this so that it stays
  worth trusting; fixing its guesses teaches it nothing and breaks the screen.
- **`whose: design`** — never an edit. It is a question for the designer and a line
  under the ledger's `open`.
- **an edit that lands in a shared component** — the frame is one of thirty callers.
  Say which component and how many files import it, and ask before the round. This
  is the one place where a correct fix for this screen is a regression everywhere
  else, and `/impact` is the skill that knows the number.

Never rename, drop or invent a `data-testid` to make a frame match — those are a
contract the specs hold, and `CLAUDE.md` has the rules.

### When the loop stops

Not an infinite loop — a loop with six ways out, and only the first is the good one.

| Stop | What it means | What you do |
| --- | --- | --- |
| 🎯 the matcher says `match` | done, and a fresh agent said so | bank it, next frame |
| ⏹️ five rounds | the cap, raised with `--rounds <n>` | report the rows still standing |
| 🧱 a round fixed nothing | every row left is structural or unsure | stop, ask, don't re-walk |
| 🔁 the same row twice | a row that survived an edit aimed at it isn't what it looks like — a parent's rule, a token resolving somewhere else, a cached build | stop and read the element, don't fix it a third way |
| 🟥 a new row appeared | this round's edit broke something the last round had right | revert that edit, stop, and say which |
| 🛑 a `structure` row | a markup decision | the user's call |

A walker that reports `state: not reached` is a recipe bug, not a code bug: fix the
recipe and walk again, and that doesn't spend a round. Twice not reached and the
frame is a manual row — write it down as one and move on, rather than teaching the
loop to screenshot whatever is on screen.

Every round appends four lines to `.claude/ledger/<KEY>/match.md` — the round, the
rows, what was fixed, what the next round is for. The screenshots stay under
`built/`, numbered by round, so the pair the user is asked about is two paths
rather than two images in the window.

### What comes back

A row per frame, not per round:

| Frame | Dir | Rounds | Verdict | Still standing |
| --- | --- | --- | --- | --- |
| Map · no results | ar drawn | 3 | 🎯 match | — |
| Map · no results | en derived | 1 | 🎯 mirror ok | — |
| Host card | en derived | 2 | 🟥 mirror | the phone number's digits reversed |
| Filters · ar | ar drawn | 5 | ⏹️ cap | Apply still left-aligned |
| Property card | ar drawn | 1 | 🛑 structure | price above the title, drawn below |

Then the structural rows and the `unsure` rows as the two lists the user acts on,
each with its two screenshot paths. Never the matcher's full reports — those are a
dump, and `match.md` has them.

## The design that moved

Designers change Figma mid-ticket, and a digest from Monday is a confident lie by
Thursday.

Re-running level 1 diffs the new frame inventory against the banked one. A frame
added, renamed, resized or removed is 🟥: say which, re-digest that frame at level
2, and check whether a spec or a component was written against the old one. The
read date and every node id are in the digest, so the check costs one call.

A frame that moved takes its recipe and its match verdict with it: a 🎯 from before
the change proves nothing about the frame as it is drawn now, so clear it and walk
that frame again at level 3.

## Hand it on

| Who | Level | What it takes |
| --- | --- | --- |
| `/kickoff` | 1, 2, and 3 when the branch already renders it | the frame table for its map, the recipes to bank, the design link for its card |
| `/sharpen` | 1 | the missing states and the contradictions — most of its holes |
| the build | 2 | tokens, components, copy, test ids, gaps |
| `/i18n` | 2 | the copy table, both languages, already written down |
| `/mirror` | 1 | which direction each frame is drawn in — the whole input to deriving the other |
| level 3 | 2 | the recipes, the test ids to measure, the tokens a row is fixed with |
| `/write-tests` | 1, and 2 where exact copy decides a scenario | one frame is one state is one scenario, with the test ids already fixed |
| `/selfie` | 2 | the thing the code is read against |
| `/smoke` | 3 | the frames that ended 🛑 or ⏹️, as the rows it re-walks on the preview |
| `/pr-description` | 2, 3 | the gaps and the design-side rows, as the decisions the PR defends |

All of them read the digest path. A following agent that opens Figma itself has
forked the design, and two agents with two readings is the failure this skill
exists to stop.

Then append the 🎨 block to `.claude/ledger/<KEY>.md` — six lines at most: the
levels banked, the frame count, the states with no frame, the gaps, the match
verdict per frame once level 3 has run, and the dump path. The **ledger** skill has
the format, and every fix the loop made goes under `decided` with the round it
landed in — so the next session knows the screen was matched and doesn't re-walk it.

## Output

Fifteen lines back to the session at most. One line, then the state:

```text
🎨 GG-822 · level 3 · 9 frames · 7 🎯 · 1 🛑 · 12 rounds · 9 fixes
```

| | Level | Result |
| --- | --- | --- |
| 🖼️ | Shape | 9 frames · 2 states missing · 1 contradiction |
| 🧩 | Contract | 14 tokens · 6 components · 11 test ids · 3 gaps · 9 recipes |
| 🔍 | Match | 7 matched · 1 capped · 1 structural · 2 manual |

Then the lists the user acts on, and nothing else: the gaps, the missing states,
the frames that didn't reach 🎯 with their two screenshot paths, and the digest
path. Never the tables, the recipes or a matcher's report — those are a dump, and
the next agent reads them from the file.

Emoji here, in the session. Never in a spec, a component, a commit, a PR or Jira.

End with one bold line, fresh each time, such as
**🎨 Nine frames digested, two states nobody drew. /sharpen asks about those.** or
**🎨 Seven frames match in three rounds. The eighth needs you: the price moved.** or
**🎨 Level 3: the Arabic Apply sits on the wrong side. That one's ours, not theirs.**
