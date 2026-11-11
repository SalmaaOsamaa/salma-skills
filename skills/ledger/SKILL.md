---
name: ledger
description: The one file per ticket that holds what the work decided — the plan, each stage's hand-off, the questions answered and the assumptions still open — so the session window carries the conclusions and never the trace. Read it to pick a ticket back up, append to it at the end of a stage, show it to see where the work stands. Use when the user asks where the work stands, what was decided, or what a stage handed to the next one.
argument-hint: "[ticket key] [show | open | append]"
---

# Ledger

Context holds two things that behave nothing alike.

**Dump** is diffs, importer traces, locale files, design payloads, test logs. Huge,
needed for one decision, then dead weight. **Smart zone** is the plan, the 🔴
routes, the Arabic that was approved, what was skipped and why, what still has no
answer. Tiny, and needed for the whole ticket and the next session.

A session window mixes them, so compaction can't tell them apart — it throws out
the two kilobytes that mattered along with the hundred that didn't. The ledger is
where the small half lives instead: a file, so it survives `/clear`, compaction,
and tomorrow morning.

## Where it lives

```text
.claude/ledger/GG-822.md              the ledger — the smart zone
.claude/ledger/GG-822/impact.md       the dumps — one per stage, nobody reads these
.claude/ledger/GG-822/questions.md    what the agents need answered
```

In the project repo, not this one, and not in `docs/`. `docs/features/` and
`docs/test-cases/` are written for the team and reviewed; the ledger is working
memory and reads like it.

First use in a repo: check `.gitignore` for `.claude/ledger/`, and add it if it's
missing. Ask once, then never again — it's one line and it stops a stale ledger
turning up in somebody's review.

## The format

```markdown
# GG-822 · keep the map view while browsing
branch: feature/GG-822/keep-map-view-while-browsing
opened: 2026-11-11

## plan
4 stages · ⏭️ none · shared component + hook + both locales
- [x] 🎯 impact
- [x] 🌍 copy
- [ ] 🧪 tests
- [ ] 🤳 selfie

## 🎯 impact · 11 Nov
🔴 /search · /property/[id] · /map
untraceable: `search.filters.apply` renamed · `mapView` default flipped
4 scouts · dump: .claude/ledger/GG-822/impact.md

## 🌍 copy · 11 Nov
3 keys added · 1 RTL fix in Filters.tsx
dump: .claude/ledger/GG-822/copy.md

## decided
- arabic for the toggle: «احتفظ بالخريطة» — approved 11 Nov
- zoom persists across pagination — user, 11 Nov

## open
- does the map reset on a new search, or keep the view? assumed keeps
```

Five sections, in this order: **plan**, a block per stage, **decided**, **open**.

- **plan** is written once, by `/kickoff` or by stage 0 of `/prove`, and ticked as
  stages clear. A stage skipped gets ⏭️ and the reason on the same line.
- **a stage block** is at most six lines. The hand-off the next stage needs, the
  agent count, and the dump path. Not a summary of the work — the thing the next
  stage would otherwise have to rediscover.
- **decided** is every answer the user gave, dated. This is the section that stops
  the same question being asked twice, three stages apart.
- **open** is the assumptions the code is carrying. Each one a sentence, so
  `/pr-description` can quote it and the PR defends the choice instead of hiding
  it.

## The three operations

**open** — at `/kickoff`, or the first stage that finds no ledger. Write the
header, the plan, and `open` seeded with whatever `/sharpen` left unanswered.

**append** — at the end of every stage. The stage block, then any new rows under
`decided` and `open`. Never rewrite an earlier block: the ledger is a log, and a
stage that corrects an earlier one says so in its own block.

**show** — `/ledger` with no argument. Read the branch, find the ticket, print the
plan, `decided` and `open`. Not the stage blocks unless asked, and never a dump.

The ticket key comes from `$ARGUMENTS` or the branch name. Neither: say which
ledgers exist under `.claude/ledger/` and ask.

## The two rules that make it work

**A stage returns at most fifteen lines to the session.** Everything else goes in
the ledger and the dump. A stage that prints its trace at the user has put the dump
back in the window and the file was written for nothing.

**An agent is given the ledger path, not the context.** Every brief says: read
`.claude/ledger/GG-822.md` first. Pasting the ticket, the diff and the decisions
into thirteen briefs pays for them thirteen times; a path costs one line. This is
what makes a fan-out affordable rather than just invisible.

## The questions the agents can't ask

An agent has no way to reach the user. It can't open a dialog, and the user sees
nothing but its final report. So asking is a thing agents **return**, and the parent
is the only one that talks to the user.

Every role agent reports a `blocked` block with four fields — the question, the
options, `why` it changes the output, and the `default` it took meanwhile. It
finishes everything that doesn't depend on the answer rather than parking.

**Spool them.** As each agent reports, append its blocked items to
`.claude/ledger/<KEY>/questions.md`:

```text
[impact-scout:MapView]      zoom across pagination?  default: keeps
[impact-scout:search/page]  zoom across pagination?  default: keeps   ← dupe
[copy-scout]                «احتفظ» or «إبقاء»?       default: احتفظ
```

**Ask once.** Dedupe the spool — four scouts asking the same thing is one question —
then put the whole batch in a single `AskUserQuestion`. It takes four questions per
call, so past four, rank by `why`: ask the four that change the most, take the
defaults on the rest, and list those as assumptions. A drip of one dialog per agent
is how a fan-out becomes worse than doing it in the session.

**Then resume, don't respawn.** A finished agent stays addressable: `SendMessage` the
answer to the one that was blocked and it carries on with everything it already
read. Spawning a fresh one re-pays the whole brief to learn what the first one knew.

**Write it down.** Every answer goes under `decided` with the date, and every default
taken goes under `open`. An answer that lives only in the window gets asked again
three stages later, which is the thing the user notices.

**Nobody at the keyboard.** A scheduled or non-interactive run has no dialog at all.
Take every `default` and record each one under `open`; the ones that genuinely block
go under `open` too, marked `blocking`, and into the run's own output. They do not go
on the ticket — no run posts a question to Jira, scheduled or not. The run finishes
with a list of what it assumed and what it needs answered, for the user to read when
they're back, instead of thirteen agents parked on a question.

An agent that keeps returning `blocked` was scoped wrong: it was handed a decision
instead of a task. Scouts read and report; the choices — the Arabic wording, which
findings to fix — stay with the parent, where the dialog works.

## Reading a dump

Only when a question comes up that the ledger can't answer — "which of the eleven
routes was it that went through the barrel?" Read the slice, not the file:
`grep` it first, and open the lines around the hit.

A dump is never loaded to refresh your memory of a stage. That's what the stage
block is.

## Output

`/ledger show`, one line then the state:

```text
📒 GG-822 · 2 of 4 stages · 2 decided · 1 open
```

| | Stage | Hand-off |
| --- | --- | --- |
| 🎯 | impact | 🔴 /search, /property/[id], /map |
| 🌍 | copy | 3 keys · ar approved |
| 🧪 | tests | — |
| 🤳 | selfie | — |

Then `decided` and `open` as lists, because those are the two the user actually
acts on.

End with one bold line, fresh each time, such as
**📒 Two stages in. The tests still owe you four scenarios from stage 1.**
No ledger yet: **📒 Nothing written for GG-822 — /kickoff opens it.**
