---
name: prove
description: Prove the work between building it and shipping it — map the blast radius, move the hard-coded text into both languages, test it at the cheapest level that proves it, beat on it until something gives, walk it as a real guest would, check what no test sees — a keyboard, a slow phone, a crawler, a stale cache — then read it cold in a fresh agent. The middle of the quest /kickoff opens and /done finishes. Built on the impact, i18n, write-tests, unit-tests, hammer, journey and selfie skills.
disable-model-invocation: true
argument-hint: "[ticket key] [one stage, like impact]"
---

# Prove

The code works on your machine. This is everything between that and a reviewer.

Five stages, in the order their outputs feed each other: **impact** finds what the
change reaches, **i18n** settles the copy before a spec pins it, **write-tests** and
**unit-tests** prove it does what the ticket said, **hammer** proves it holds when
nobody follows the ticket, and **selfie** reads the finished thing cold. Run each
one with the skill it names, so the output matches running that skill on its own.

Run it once the feature does what the ticket asks. `/done` ships what this leaves.

## Quest board

Show the run as a quest, in the session only. Never put emoji or badges in a spec,
a commit, a PR or Jira.

Start with one line:

```text
🛡️ /prove · GG-822 · 7 stages to clear
```

After each stage, and when one waits on the user, one progress line:

```text
🟩🟩🟨⬜⬜⬜⬜  3/7 🧪 Writing the specs…
```

🟩 cleared, 🟨 in progress, ⬜ to do, ⏭️ skipped, 🟥 stopped.

| # | Stage | Cleared |
| --- | --- | --- |
| 1 | 🎯 Impact | Blast radius mapped |
| 2 | 🌍 Copy | Both languages |
| 3 | 🧪 Tests | Scenarios proved |
| 4 | 🔨 Hammer | Nothing gave |
| 5 | 🧭 Journey | A real visit, green |
| 6 | 🩺 Fit | Sound at the edges |
| 7 | 🤳 Selfie | Read cold |

Badges, when earned:

- 🎯 **Contained**: no 🔴 route the ticket doesn't already name.
- 🌍 **Bilingual**: nothing hard-coded left in the diff.
- 🔬 **Cheapskate**: more than half the scenarios proved without a browser.
- 🧪 **Thorough**: past 30 scenarios executed.
- 🔨 **Unbreakable**: the whole abuse floor held, first run.
- 🧭 **Real visit**: the journey went green twice on its first try, on both
  viewports.
- 🐛 **Exterminator**: hammer found a bug a user could hit, and it is fixed.
- 🩺 **Sound**: fit found nothing a keyboard, a slow phone, a crawler or a stale
  cache could trip over.
- 🤳 **Flawless**: selfie came back with nothing.
- 🏜️ **Right-sized**: a stage skipped itself, with a reason.

## How the run holds together

Seven stages reading diffs, locale files, a Figma node, a test suite and a live
browser will fill a window before the specs are written — and then compaction throws out the 🔴 list
along with the trace it can't tell apart. So the run is built the other way around.

**The stages read the ledger, not the scrollback.** Each one appends its block to
`.claude/ledger/<KEY>.md` and returns at most fifteen lines here. "Carry stage 1
forward" means stage 3 reads stage 1's block, which is still there after a compact,
a `/clear` or a night's sleep. The **ledger** skill has the format and the rules.

**The reading happens in agents.** A stage that sweeps — impact's traces, the locale
files, the design node, the suite — sends scouts and keeps their conclusions. A full
run is roughly a dozen agents and a few thousand lines of dump that never touch this
window. The skills name their own agents; don't second-guess them, and don't paste
context into a brief that a ledger path would carry.

**The questions come back to you.** An agent can't reach the user. It returns
`blocked` with the default it took, you batch the whole run's questions into as few
asks as possible, and every answer goes under `decided` so the next stage doesn't
ask it again. Four scouts asking the same thing is one question.

Say the agent count on the board as a stage runs, so a quiet two minutes reads as
work rather than a hang: `🟩🟩🟨⬜⬜⬜⬜ 3/7 🧪 4 writers on 4 spec files…`.

## 0. Size the run

Read the change before running anything — `git diff origin/staging...HEAD --stat`
plus `git status --porcelain` — and decide which stages apply. A stage that doesn't
is ⏭️ with one line saying why, not a stage run for the look of it. This is the
judgement the skill is for: seven stages on a copy change teaches you to stop
running it.

| What changed | What runs |
| --- | --- |
| A shared component, a hook, a provider, a layout, a locale file | all seven |
| One page, imported nowhere else | ⏭️ impact, then the rest |
| Pure logic — a util, a mapper, a reducer, no markup | ⏭️ impact, ⏭️ copy, ⏭️ hammer, ⏭️ journey, ⏭️ fit, unit only at stage 3 |
| Copy or a locale key alone | ⏭️ impact, ⏭️ hammer, ⏭️ journey, ⏭️ fit, the locale test at stage 3, then selfie |
| Anything with a control that writes to the server | all seven, stage 4 in full, and cache-scout is not optional |
| Config, types, a build file, someone else's test | say the build is the whole check, and stop |

A single stage name in `$ARGUMENTS` runs that one and nothing else. The ticket key
comes from `$ARGUMENTS` or the branch name; without one, stage 3 asks, because a
spec written against a guess passes against the wrong behaviour.

Say the sized run before stage 1, so the board matches what will really happen:
`🛡️ /prove · GG-822 · 3 stages · ⏭️ impact — contained to /booking`.

Then write it down. Open `.claude/ledger/<KEY>.md` if `/kickoff` hasn't, and write
the sized run as the plan — the stages that will run, the ones that won't and why.
That file is where this run reports; the session is only where you watch it.

## 1. Impact

Run the **impact** skill. It changes no code and ends in a ranked list of routes.

Keep both of its hand-offs. They are inputs to the next stages, not a summary:

- The 🔴 routes become risk class 7 in stage 3, and the smoke list `/done` asks for.
- Every row from its stage 4 — the breakages no import can show, like a renamed
  locale key or a changed default — becomes its own scenario in stage 3.

Nothing 🔴: say so, take the 🎯 badge, and carry on. A contained change still gets
tested; it just gets tested where it lives.

## 2. Copy

Run the **i18n** skill, before any spec exists.

The order is the whole point. i18n moves hard-coded text into keys, which rewrites
the markup a spec would have pinned — run it after stage 3 and the specs get
written twice, the second time by you.

- Where the design gave no copy for a string, it comes back with that list and
  stops. That is a real stop and not a formality: the words belong to whoever owns
  the copy, and stage 3 writes its locale assertions against whatever lands here.
- Nothing hard-coded: ⏭️ with its own line, and the 🌍 badge.

## 3. Tests

**First, one check that isn't a stage.** The ticket has a design, the change renders
something, and the ledger's 🎨 block carries no 🎯 for the frames it touches: say so
and offer the match loop — `/figma-digester <KEY> 3` — before a single spec is
written. The reason is i18n's reason one stage earlier: that loop fixes spacing,
variants, copy and RTL in the markup, and a spec pinned to the markup it had before
gets written twice. It is an offer rather than a stage, because the screen matching
the design is not what `/prove` is for; writing the specs against a screen that is
about to change is squarely its problem.

Route by what stage 0 found, and never enumerate the same scenarios twice.

- **Anything a guest sees** — a route, a viewport, a rendered state: run the
  **write-tests** skill with the ticket key. Its stage 3 enumerates every scenario
  with the technique that produced it, and its altitude check hands the cheap rows
  down to **unit-tests** on its own. Let it do that. Don't also run unit-tests here.
  It carries three floors and reports all three: 30 scenarios, 30 flows and
  journeys, and the abuse floor of ten that stage 4 then takes up to thirty. A stage
  3 that reports one number has only done a third of itself.
- **Pure logic, nothing rendered**: run the **unit-tests** skill alone. Its stage 6
  names what needs a browser. That list isn't empty: the change was never pure
  logic, so run write-tests on those rows after all.

Carry into it what the earlier stages and `/kickoff` already know: stage 1's 🔴
routes, stage 1's untraceable rows, and the assumptions `/sharpen` left on the
kickoff card. An assumption nobody answered becomes the test that pins the
behaviour you chose — which is how the PR defends it instead of hiding it.

- Red because a test is wrong: it fixes the test.
- Red because the app is wrong: it leaves the test failing and names the criterion.
  That is 🟥 and the quest stops here. A failing acceptance criterion is a bug to
  fix, not a thing to push, and `/regress` fixes it with the test still proving it.
- A runner or a CI job is missing: write-tests and unit-tests each ask once before
  adding one. Those answers outlive this ticket, so they are yours to give.

## 4. Hammer

Stage 3 proved the feature does what the ticket said. Run the **hammer** skill to
find out what it does when nobody reads the ticket.

The order matters as much as it did at stage 2. Hammer needs the specs to exist
first — it reads the coverage note so it doesn't spend an afternoon re-running the
happy path, and it writes its cases into the same suite, beside them.

What it is given, so it doesn't rediscover any of it:

- stage 1's 🔴 routes, which are the surfaces its cases have to hold on;
- the Arabic approved at stage 2, because half the abuse catalogue is in the other
  direction;
- `docs/test-cases/<KEY>-<slug>.md` from stage 3, as the list of what is already
  covered.

**It is scoped to the feature, not the diff.** That is the whole reason this stage
is separate from stage 3: a user doesn't know where your branch starts, so the
control you didn't touch is in scope anyway.

This is the one stage that prints something other than the quest line. Hammer has a
board of its own — every case as a glyph and the one in flight named — and it goes
under the quest line while the stage runs, because 38 cases don't fit in a 🟨. The
quest line still moves on its own when the stage clears.

Its findings split the same way a failing criterion does:

- 🐛 that a user can hit today — a duplicate booking, lost input, one user's data on
  another's screen — is 🟥 and the quest stops here. Same rule as stage 3: a bug is
  something to fix, not something to push, and `/regress` fixes it with the test
  still proving it.
- 📐 that the oracle was wrong: the case is corrected and kept, and the reasoning
  goes in `decided` so it isn't re-litigated next ticket.
- ❓ that nobody ever decided: it comes back to you batched with the rest of the
  run's questions, and the default taken goes in `open`.

⏭️ only on what stage 0 sized out. Even then, the floor of ten from **write-tests**
pass 5 already ran inside stage 3 — the floor is never skipped, the full run is
earned.

## 5. Journey

Stages 3 and 4 tested the feature one condition at a time, each from a clean page.
A guest never arrives on a clean page. Run the **journey** skill to write one real
visit — a search, a filter, a stay opened and closed — with the ticket's moments
inside it, and prove it green twice on both viewports.

It comes after hammer because it should walk a feature that has already held, and
before fit and selfie because the journey is code the cold read should see. It is
also the first part of the video `/done` films on the preview, so it has to be in
the branch before the push.

It is given the coverage note, so it can map each acceptance criterion to a step of
the visit or the one scenario that proves it — the only things `/record` films —
without re-reading the ticket's whole history.

- A step that fails because the app is wrong is 🟥 and the quest stops here, same as
  stages 3 and 4. It is usually the most valuable red in the run, because it is the
  one no clean-page scenario could produce — `/regress` fixes it with the journey
  still proving it.
- The gaps it lists — a promise in the ticket with no spec — go back to stage 3 or
  4, or to you if the promise itself is unclear.

⏭️ only on what stage 0 sized out: nothing a guest sees, nothing to walk.

## 6. Fit

Four things are true of code that works and wrong anyway: a keyboard cannot drive
it, it costs a quarter of a megabyte, nobody can find the page, and it shows data
that was true a minute ago. None of them fails a test, and all four reach users.

Four agents, in parallel, every one read-only, each back in twenty lines or fewer:

- **a11y-walker** — axe on the live screen, serious and critical only, then the half
  axe cannot do: tab order, focus visible at every stop, Escape, focus returned, and
  every control's accessible name. Needs the Playwright MCP and a URL.
- **perf-scout** — the bundle the change adds, measured from the repo's own build and
  compared against staging, plus the counted findings a read can prove: a layout that
  became a client component, a library imported whole, an image with no dimensions.
  It reports no number it did not measure.
- **seo-scout** — the public routes only: a `noindex` about to ship, a title that
  isn't per item, a relative canonical, missing `hreflang` for the other locale, a
  blank share card.
- **cache-scout** — every write in the diff against every query that reads what it
  changed, and the ones nothing invalidates. This is the stage's most valuable agent
  on anything that mutates, because a missing invalidation passes every test that
  reloads the page and fails for every user who doesn't.

Then, and only if a 🔴 is a crash rather than a judgement, the **js-hardener** — the
one agent in this stage that edits. It fixes at the boundary rather than putting `?.`
on every dot, says every behaviour change out loud, and runs types, lint and the
touched tests before it reports. A 🔴 that is a product decision does not go to it;
it goes to you.

⏭️ per agent, not per stage, and each one says why: no public route means ⏭️ seo, no
mutation in the diff means ⏭️ cache, no preview URL and no build in reasonable time
means perf reports its counted half and says the delta is unmeasured.

Everything found here is a finding, not a fix. Fixing is the next stage's question
or yours — except the crashes, which is what the hardener is for.

## 7. Selfie

Run the **selfie** skill last, so the fresh agent reads the specs as part of the
change rather than as the thing the change is measured by.

It asks which findings to fix. Anything fixed here landed after stages 3 to 6 ran,
so the suite is now stale: run it once more, the journey with it, and say whether
it still passes.

## Final card

```markdown
### 🛡️ Proved · GG-822

🟩🟩🟩🟩🟩🟩🟩

| | Stage | Result |
| --- | --- | --- |
| 🎯 | Impact | 11 routes · 🔴 4 |
| 🌍 | Copy | 3 strings moved · 1 RTL fix |
| 🧪 | Tests | 17 scenarios · 31 flows · 5 journeys · 52 executed · 6 manual |
| 🔨 | Hammer | 38 cases · 34 held · 3 🐛 · 1 ✋ |
| 🧭 | Journey | 11 steps · green twice · 6 ACs mapped · 1 gap |
| 🩺 | Fit | a11y 2 🔴 · perf +186 kB · seo 1 🔴 · cache 1 🔴 · 9 crashes hardened |
| 🤳 | Selfie | 3 found · 2 fixed · 1 declined |

🏅 🔬 Cheapskate · 🧪 Thorough · 🐛 Exterminator

Covered: `docs/test-cases/GG-822-keep-map-view-while-browsing.md`
Ledger: `.claude/ledger/GG-822.md` · 13 agents · 2 open
To `/done`: smoke `/search`, `/property/[id]`, `/map` · record the journey and 9 cases
```

Badges on one line, or leave the line out. End with what `/done` needs so it doesn't
rediscover it: the 🔴 routes for its smoke stage, and anything still red.

A stage that stops the quest makes the title `### 💥 Prove stopped at <stage>`, with
the reason and the one thing that would clear it.

End with one bold line, fresh each time, such as
**🛡️ Fifty-two scenarios and a cold read. /done is the easy part now.** or
**🛡️ Stopped at tests: AC2 fails in Arabic. That's a bug, not a flake — /regress it.**
