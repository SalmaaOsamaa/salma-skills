---
name: figma-digester
description: Read a Figma design through the Figma MCP in three levels — the frames and the states, then the tokens, components, copy and test ids the code owes, then a cold re-read and a built-against-drawn comparison that proves the screen matches. Banks every level in the ticket's ledger, so the build, the specs and the review read one digest instead of each reopening Figma. Use when the user gives a Figma link, asks what the design says, asks to digest or re-read a design, or asks whether what was built matches the design.
argument-hint: "<ticket key or Figma URL> [1 | 2 | 3]"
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
.claude/ledger/GG-822/design.md       the digest — the tables, never loaded whole
.claude/ledger/GG-822/design/         the frame screenshots and the exported assets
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
- Frames in one locale or one viewport only, where the ticket asks for both.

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

## Level 3 · 🔍 Match

**The question: is what we built exactly what was drawn.** Two reads, and neither
of them is this session's.

This is the level the skill is for, and it is not part of `/prove`. `/prove` proves
the behaviour; this proves the screen.

### The cold re-read

A fresh **design-checker** agent gets the Figma URL, the session id and the digest
path — and nothing this session believes. It reads the node itself, writes its own
frame table and token list, *then* diffs against the digest, and returns only the
mismatches.

That order is the whole trick. An agent handed the digest first confirms it; an
agent that reads before it compares finds the frame we skipped. Every mismatch it
returns is corrected in the digest, with a line saying what the first read got
wrong.

### Built against drawn

Once the screen renders, through the Playwright MCP:

- the frame's own viewport — 390, 1440, whatever level 1 recorded, never a guess;
- the frame's locale, and Arabic right to left;
- the frame's state, forced: the empty list, the failed request, the disabled
  button. A state the app can't be put into is a manual row, named as one.

Then compare it against that frame's screenshot, frame by frame, a row per
difference:

| Frame | Drawn | Built | Which is wrong |
| --- | --- | --- | --- |
| Map · no results | `--spacing-6` under the title | hardcoded 16px | build |
| Filters · ar | Apply on the left | on the right | build — RTL not mirrored |

Not a pixel diff. A judged comparison of what matters: order, the spacing scale,
token values, the exact copy, the component variant, RTL mirroring. A difference
the designer drew by accident is a row too, with `design` in the last column and a
question for them.

The Playwright MCP drives one browser, so this walk is sequential — in this session
or in one agent, never fanned out. The cold re-read touches Figma only, so that one
can run as an agent while the walk waits.

## The design that moved

Designers change Figma mid-ticket, and a digest from Monday is a confident lie by
Thursday.

Re-running level 1 diffs the new frame inventory against the banked one. A frame
added, renamed, resized or removed is 🟥: say which, re-digest that frame at level
2, and check whether a spec or a component was written against the old one. The
read date and every node id are in the digest, so the check costs one call.

## Hand it on

| Who | Level | What it takes |
| --- | --- | --- |
| `/kickoff` | 1 | the frame table for its map, the design link for its card |
| `/sharpen` | 1 | the missing states and the contradictions — most of its holes |
| the build | 2 | tokens, components, copy, test ids, gaps |
| `/i18n` | 2 | the copy table, both languages, already written down |
| `/write-tests` | 1, and 2 where exact copy decides a scenario | one frame is one state is one scenario, with the test ids already fixed |
| `/selfie` | 2 | the thing the code is read against |
| `/smoke` | 3 | the rows it re-walks on the preview |
| `/pr-description` | 2 | the gaps, as the decisions the PR defends |

All of them read the digest path. A following agent that opens Figma itself has
forked the design, and two agents with two readings is the failure this skill
exists to stop.

Then append the 🎨 block to `.claude/ledger/<KEY>.md` — six lines at most: the
levels banked, the frame count, the states with no frame, the gaps, the dump path.
The **ledger** skill has the format.

## Output

Fifteen lines back to the session at most. One line, then the state:

```text
🎨 GG-822 · level 2 · 9 frames · 3 gaps · 2 states nobody drew
```

| | Level | Result |
| --- | --- | --- |
| 🖼️ | Shape | 9 frames · 2 states missing · 1 contradiction |
| 🧩 | Contract | 14 tokens · 6 components · 11 test ids · 3 gaps |
| 🔍 | Match | — |

Then the gaps and the missing states as lists, because those are the two the user
acts on, and the digest path. Never the tables themselves — they are a dump, and
the next agent reads them from the file.

Emoji here, in the session. Never in a spec, a component, a commit, a PR or Jira.

End with one bold line, fresh each time, such as
**🎨 Nine frames digested, two states nobody drew. /sharpen asks about those.** or
**🎨 Level 3: the Arabic Apply sits on the wrong side. That one's ours, not theirs.**
