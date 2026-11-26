---
name: hammer
description: Beat on a finished feature until something gives — the whole feature, not the diff. Inventories every control and state, then runs the abuse catalogue against it in a real browser: the same button clicked three times, back pressed mid-request, the network cut, ten thousand characters pasted into a name. A fixture watches every test for console errors, duplicate requests, stuck spinners, raw keys and sideways scroll, screenshots every step, and every case ends up a Playwright spec that runs forever after. Thirty cases minimum, none of them the happy path. Use when the user asks to break a feature, to test the weird, edge, abnormal or unhappy cases, to test double-clicks or rapid clicking, or says bugs got through tests that only walked the happy path.
argument-hint: "<ticket key or URL> [a family, like again or network]"
---

# Hammer

Everything that works, works on the happy path. Bugs live one click to the side of
it: the same button pressed twice, the back arrow at the wrong moment, a name with
an emoji in it, a 500 nobody stubbed.

This skill goes looking for them on purpose, in a real browser, against the whole
feature — and then leaves a suite behind so the same hole can't open twice.

Two things come out of a run: a Playwright file per abuse family under the repo's
spec folder, and an evidence folder of screenshots for every case, passed or
failed.

Run it after the feature works and after `/write-tests` has covered what the ticket
promised. This is the pass that covers what the ticket forgot to say.

## The four rules

**1 · The feature, not the diff.** The diff is where you worked. The feature is
what the user touches — including the parts you didn't edit this week, because a
user doesn't know where your branch starts. A control on the screen is in scope
whether or not it appears in `git diff`.

**2 · Every case carries its oracle.** What must be true afterwards, written down
before the browser opens. Without one you are clicking around, and clicking around
finds nothing twice.

**3 · Found by hand, kept by a spec.** The hunt is where a bug is discovered; the
spec is what stops it coming back. A bug this run found and didn't pin will be back
in six weeks and nobody will remember this afternoon.

**4 · Nothing gets loosened to go green.** A failing abuse case is the skill
working. Widening a timeout, masking the assertion or deleting the case puts the
bug back and hides it this time.

## The board

A run is thirty to a hundred cases — most of an hour on the base lane alone, well
under that across the three parallel lanes. A line per case buries the one that
matters; nothing at all makes a quiet twenty minutes look like a hang. So the run
shows two things, and they are deliberately not the same thing.

**The card, once, before anything runs.** The hit list from stage 3, in full — every
case that is going to be tried, with its oracle. This is the only place the names
appear, and it is what makes the glyphs underneath readable.

**The board, reprinted as the run moves.** Every case as one glyph, in family order,
so the whole run is on screen at once — and the case being tried right now, named
in full under it.

```text
🔨 GG-822 · hammering · 14/38 · 🟢 11 · 🐛 1 · 📐 1 · ✋ 1 · streak 9

A again      🟢🟢🐛🟢🟢🟢✋🟢🟢🟢      10/10 · 1 crack
B interrupt  🟢🟢📐🟢▶⬜⬜⬜             4/8
C input      ⬜ ×12 · waiting
D network    ⬜ ×8 · waiting
J reconcile  runs inside every case above, never on its own

▶ case 15 · catalogue 18 · refresh while the request is in flight
  oracle: the record is there once, or not at all — never half
  shots: .claude/ledger/GG-822/hammer/interrupt/15-*.png
```

| Glyph | |
| --- | --- |
| 🟢 | held |
| 🐛 | broke — the app is wrong |
| 📐 | the oracle was wrong, corrected and kept |
| 🧪 | the case was wrong, fixed and re-run |
| ✋ | manual, nobody can automate it |
| ⏭️ | skipped, with a reason on the card |
| ▶ | being tried right now |
| ⬜ | not yet |

Two numbers on the pointer line, the same two the card carries: the run's own case
number and the catalogue's. The oracle is on the board rather than only on the card
because a case in flight is the one moment the oracle is worth re-reading.

A family nobody has started yet collapses to `⬜ ×12 · waiting` instead of twelve
squares. All the cases are still accounted for; the board just doesn't spend five
lines saying nothing has happened.

**The streak** is consecutive cases held. A 🐛 resets it to zero — that is the whole
point of it. ✋ and 📐 neither add nor reset. The longest streak of the run goes on
the final board, and it is the number worth bragging about: it says how far you can
abuse this feature before it gives.

### When to print it

- Once after the card, with everything ⬜. That board is the promise of the run.
- When a family starts, and again when it finishes.
- **Immediately on a 🐛**, with the case named. A crack is news and it does not wait
  for the family to end.
- Once at the end, as the final board.

Never two boards in a row with nothing changed between them, and never a board
instead of the finding underneath it. In the session only — no glyph, no streak and
no trophy ever goes in a spec, a commit, a PR or Jira.

### How live it can honestly be

Inside a family driven by an **abuse-walker**, the parent cannot tick per case: an
agent's output doesn't reach the session until it reports. So pick the mode on
purpose and say which one the first board is in.

| Mode | How it ticks | When |
| --- | --- | --- |
| **Walkers** | Per family — the glyphs for a whole family fill in at once when it reports, up to three families at once on their own lanes | The default. Thirty-plus cases across several families |
| **In session** | Per case, between your own tool calls | A single family in `$ARGUMENTS`, or under about fifteen cases — and when the user asks to watch it go |
| **Tailed** | Per case, in a file | Either of the above. The walker appends a line to `.claude/ledger/<KEY>/hammer/board.md` after every case, so it can be left open in the editor while the run goes |

The walker writes that file whatever mode you are in, because it costs it one line
per case and it is the only per-case record that survives the run.

### Trophies

Earned, named on the final board, and left out when they aren't:

- 🔨 **Unbreakable** — the whole floor of ten held, first run.
- 🏅 **Held** — a family where every case held. One per family, so it means something.
- 🔍 **Hunter** — the hunt added a case nobody listed and that case found something.
- 📐 **Honest** — an oracle turned out to be wrong and was corrected rather than
  quietly deleted.
- 🐛 **Crack** — not a trophy. A bug a user can hit today, and it is the headline of
  the run whatever else is on the board.

## 1. The feature, not the diff

The ticket key comes from `$ARGUMENTS` or the branch. A bare URL in `$ARGUMENTS`
means hammer whatever is at that URL and skip the ticket.

Build the surface from five places. Read all five — the first four are cheap
because somebody already wrote them down, and the fifth is the only one that is
complete:

| Where | What it gives |
| --- | --- |
| `.claude/ledger/<KEY>/design.md` | The frame table — every state somebody drew, and the test ids |
| The ticket, Atlassian MCP `getJiraIssue`, cloudId `gathern.atlassian.net`, view `evidence` | The acceptance criteria, and the **Out of Scope** that keeps this run honest |
| `.claude/ledger/<KEY>.md` | The 🔴 routes from `/impact`, the Arabic that was approved, what is still assumed |
| `docs/test-cases/<KEY>-<slug>.md` | What `/write-tests` already covers, so this run doesn't re-run the happy path |
| The route itself, in the browser | Every control actually on screen, which is the only list that is complete |

The last row is the one people skip. Load the feature's main route, take a
`browser_snapshot`, and read off every interactive node: buttons, links, inputs,
selects, toggles, tabs, pagination, the modal's close and confirm, anything
clickable. The snapshot is the surface. The design is what it was meant to be.

Then write the surface down — this table is the run's spine:

| Control | Test id | What it promises | What it changes | Server call |
| --- | --- | --- | --- | --- |
| Confirm booking | `booking-summary-confirm` | Creates the booking | A record, the route, the badge count | `POST /api/bookings` |
| Category chips | `search-filter-category` | Filters the list | The list, the URL | `GET /api/search` |

A control with a server call in its row owes families A, B, D and J. One without
owes A, F, H and J. `~/.claude/skills/hammer/catalogue.md` opens with the picking
table that has the rest.

**Then the flows.** The surface is not only controls: `/write-tests` pass 6 left a
spine with numbered steps and thirty paths through it, in
`docs/test-cases/<KEY>-<slug>.md`. Take the spine, because the most valuable abuse
in this whole skill is abuse **at a seam** rather than at a control — back pressed
at step three of five, refreshed at step four, the network cut between two steps
that each work perfectly alone.

Pick the riskiest seam in the spine, usually the step before the one that writes to
the server, and run the floor of ten there as well as at the controls. Those ten
rows get `· at S3` on the card so the board and the note say where they ran.

**No test id on a control.** Report it and add it — in the component, in the same
pass, named the way `CLAUDE.md` names them. Don't reach for a text selector; the
copy moves with the locale file and the spec breaks in Arabic only.

## 2. The oracles

For every row of the surface, three things must be true after any abuse. Write all
three before picking a single case.

**The promise.** What the control does, worded as the criterion words it. One
booking. The list filtered to that category. The sheet open.

**The invariants.** What must never happen, whatever you do to it. These are the
harness's job, not the scenario's, and they are on for every test:

| # | Invariant | How it's caught |
| --- | --- | --- |
| 1 | No uncaught exception, no console error | The `watch` fixture |
| 2 | No duplicate mutation — one click, one `POST` | `expectOneMutation` |
| 3 | No request to the app's own API returning 4xx or 5xx unless the case asked for it | The `watch` fixture |
| 4 | No spinner without an end, on success, error or abort | `expectSettled` |
| 5 | No raw translation key on screen, in either locale | `expectNoRawKeys` |
| 6 | No horizontal scroll at any viewport | `expectNoOverflow` |
| 7 | No control left disabled after the error path | Asserted per case |
| 8 | No focus thrown to `body` after a re-render | `expectFocusInside` |

**The reconciliation.** After the abuse, three things have to agree: what is on
screen, what is in the URL, and what the server has. Reload and look again. This is
the one that catches logic bugs rather than UI bugs — a double-submit that renders
one confirmation and wrote two rows passes every assertion except this one.

`~/.claude/skills/hammer/harness.md` has the fixture and the checks. Install it
before stage 5, not after.

## 3. The hit list

Open `~/.claude/skills/hammer/catalogue.md` and pick. The rules of the pick:

- **The floor is the ten**, whatever the feature is. A skipped one gets a reason on
  its row, not a silent absence.
- **Then every family the surface table owes**, per control.
- **Thirty cases minimum.** Under thirty on a real feature means the surface table
  is short, not that the feature is simple — go back to stage 1.
- **A family in `$ARGUMENTS`** narrows the run to that one. `/hammer GG-822 again`
  is the repeat family and nothing else, for when a fix needs re-proving.
- Anything behind a payment, a signup, a real booking or data the team will find
  later is ✋ manual. Say so on its row; a test never pays for anything.

This table is **the card**, and it goes up before the browser opens — every case
that is going to be tried, named, with its oracle:

| # | Cat | Case | Control | Family | The abuse | The oracle |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | Confirm double-clicked | `booking-summary-confirm` | A · again | Double-click inside 300 ms | One `POST`, one reference, one row after reload |

Two numbers per row on purpose: the run's own, and the catalogue's, so a finding
traces back to the case that found it six months from now.

Then print the board underneath it with everything ⬜, and say which mode it will
tick in. The card is read once; the board is what the rest of the run speaks in.

## 4. The harness

Before anything runs, the fixture from `harness.md` is in the repo's fixture folder
and imported. Check what's already there first — a repo with its own console-error
fixture doesn't need a second one; extend it.

**The repo has no Playwright at all.** Then stop and ask once, the way
`/write-tests` stage 4 asks. A runner, its config and its CI job outlive this
ticket, and the answer holds for every run after this one.

## 5. Hunt

Now go find the ones nobody listed. The hit list is the known unknowns; the hunt is
where the surprise lives.

Send an **abuse-walker** per family, each with: the family, its cases from stage 3
in the order they run, the surface table, the oracles, the evidence folder, the
board file at `.claude/ledger/<KEY>/hammer/board.md`, the ledger path, and a lane.
It drives the live browser through the Playwright MCP, screenshots before, during
and after every case, and comes back with at most twenty lines of findings.

**Up to three families at once, each on its own lane.** `playwright-2`,
`playwright-3` and `playwright-4` are separate, isolated, headless browsers set up
for exactly this — not the same connection as the base `playwright` lane, so
walkers on different lanes never fight over a tab. Hand out the three lanes to the
highest-risk families, in a single message so they run together; when a lane's
walker reports, its next family takes that lane. A run of three families or fewer
is one message and one wave.

Those three lanes aren't connected — an older setup, or a machine `/install-agents`
hasn't reached yet: fall back to the base `playwright` lane, one family at a time,
headed, the original way. Say which mode the run is in before stage 5 starts.

A family in `$ARGUMENTS` — the repeat-family run — stays on the base `playwright`
lane, headed, one family, because that is the run the user is watching in session.

Reprint the board as each family starts and again as it reports, so a quiet three
minutes reads as work rather than a hang. Three lanes means up to three families
can report close together — print the board for each as it lands, not batched.
A walker that comes back with a 🐛 gets its board printed the moment it reports,
not at the end of the hunt.

Highest-risk families first, so a run that gets cut short got the valuable half: the
ones that touch money or create records, then the ones the design has frames for,
then the rest.

Walkers find things nobody listed. A case born in the hunt is added to the hit list
with its own number and the note that the hunt produced it — that is the run's most
valuable row, and a run that doesn't grow its list probably wasn't looking.

## 6. Triage

Every finding is one of four things, and saying which is the whole job of this
stage:

| Verdict | What it means | Where it goes |
| --- | --- | --- |
| 🐛 **Bug** | The oracle is right and the app is wrong | Stays failing. `/regress` fixes it |
| 📐 **By design** | The app is right and the oracle was wrong | Fix the oracle, keep the case |
| ❓ **Nobody said** | The ticket never decided this | Ask. The default taken goes in `open` |
| 🧪 **The test** | A bad selector, a race the harness widened wrong | Fix the case and re-run it |

Rank the 🐛 rows: anything that charges money, creates a duplicate record, loses
what the user typed or shows one user another's data is severity one and goes
first. A layout that scrolls sideways at 320px is real and it is not that.

The ❓ rows come to the user — **one** `AskUserQuestion`, every question in the run
batched into it, each with the options the feature would actually build. Never on
the ticket. Jira hears about status, not about questions, and a run with nobody at
the keyboard takes the default, writes it under `open` and leaves the list.

## 7. Pin

Every case on the hit list becomes a spec, whether it found anything or not. The
ones that found nothing are the ones protecting what currently works.

Spawn one **spec-writer** per file, in a single message — these run together,
because each writes its own file. One file per family:

```text
e2e/<area>/<KEY>-abuse-again.spec.ts
e2e/<area>/<KEY>-abuse-network.spec.ts
e2e/<area>/<KEY>-abuse-input.spec.ts
```

Each brief carries its family's cases with their oracles, the harness import path,
the folder to copy conventions from, and the ledger path. The same three things stay
with you as in `/write-tests`: the enumeration, the markup, and the run.

The rules for these files, on top of `/write-tests` stage 5:

- **Tag every test `@abuse`.** The floor ten also get `@critical` — those run on
  every PR, the rest nightly.
- **The title is the case**: what was done and what must hold. `books once when the
  confirm button is double-clicked`, not `double click test`.
- **Stall the endpoint before any race case.** `stall(page, '**/api/…', 1500)`. A
  race against a 40 ms local API reproduces nothing and then flakes in CI once a
  month.
- **`spam()` dispatches, it doesn't click** — and that is deliberate.
  `locator.click()` waits for the button to be enabled, so ten of them queue up
  politely and the race never happens.
- **Shoot three times minimum**: before, in flight, after. Evidence shots never
  fail a test; they are what makes a 🔴 readable without a re-run.
- **Baseline narrowly.** `toHaveScreenshot` for layout, direction and
  longest-content only, with the volatile regions masked.
- **End the mutation cases with a reload** and assert the server, not the screen.
- A case that can't be driven in a browser at all is ✋ in the note, never a
  `test.skip` nobody revisits.

## 8. Run, and keep running

**This run is headless and parallel, by the user's own call** — hammer's own notes
call this stage "thirty to a hundred cases and most of an hour," and that hour is
the single biggest thing making a full lifecycle run slow. Send a **suite-runner**
with the repo's own command and a dump path, ending `--headed=false --workers=<as
many as the machine can spare> --reporter=list,json`, trace `on-first-retry`. It
comes back with the count, or one line per failure saying whether the test or the
app is the wrong one, read from the report and the trace rather than watched live.

Hammer's cases aren't in the video: `/record` runs and films only the journey and
one scenario per acceptance criterion, `--headed --workers=1`, slowMo and all. This
run, and CI after it, is the proof these cases get.

- 🔴 because the app is wrong: it stays 🔴. Name the case, the catalogue number and
  the oracle it broke, and offer `/regress` — which writes the test first, fixes the
  mechanism, and then writes the siblings of that bug.
- 🔴 because the case is wrong: fix the case, re-run, say what was wrong with it.
- Flaky across three runs: the case is not deterministic yet. The usual cause is a
  race that wasn't stalled. Fix that rather than retrying it into green.
- A changed baseline is a finding until somebody looks at the diff.

The board carries this stage as well — same families, same glyphs, filled from the
suite's own results instead of a walker's report. A case that broke in the hunt and
holds in the suite is 🧪 on the board, not 🟢: the case was wrong, and saying so is
how the next person trusts the other thirty-seven.

Then CI, the same way `/write-tests` stage 7 does it: `--grep @critical` on every
pull request, the full `@abuse` suite nightly, the HTML report and the traces
uploaded on success and on failure. A suite that only runs when someone remembers
it protects nothing in a fortnight.

## 9. The note

`docs/test-cases/<KEY>-<slug>-abuse.md`, slug from the branch so it sits beside
what `/write-tests` and `docs-write` already wrote.

```markdown
# <KEY> — <title> · abuse

Cases: 38 run · 🟢 33 · 🐛 3 · 📐 1 · ✋ 1 · 4 families · 112 screenshots
Floor: 10 of 10 · Found by the hunt: 4 · Longest streak: 25

## The surface

The table from stage 1.

## Cases

| # | Cat | Case | Family | Oracle | Result | Spec |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | Confirm double-clicked | A | one POST, one row after reload | 🐛 | `e2e/booking/GG-822-abuse-again.spec.ts` › books once when… |

## Bugs it found

| # | What breaks | Severity | Mechanism | Fixed in |
| --- | --- | --- | --- | --- |

## Manual only

| Case | Why a test can't do it |
| --- | --- |

## Not run

| Family | Why |
| --- | --- |
```

Then append the 🔨 block to `.claude/ledger/<KEY>.md`: the counts, the note path,
the bugs still open, the manual rows `/smoke` has to walk, and the evidence folder.
The **ledger** skill has the format. Fifteen lines to the session; everything else
in the file.

## Output

The final board, then the table:

```text
🔨 GG-822 · done · 38 cases · 🟢 33 · 🐛 3 · 📐 1 · ✋ 1 · longest streak 25

A again      🟢🟢🐛🟢🟢🟢✋🟢🟢🟢      10/10 · 1 crack
B interrupt  🟢🟢🟢🟢🟢🟢🟢🟢           8/8  · 🏅 held
C input      🟢🟢🟢🟢🟢🟢🟢🟢🟢🟢🟢🐛   12/12 · 1 crack
D network    🟢🟢🐛📐🟢🟢🟢🟢            8/8  · 1 crack

🏅 held: B interrupt · 🔍 Hunter · 📐 Honest · 112 shots · 4 cases the hunt added
```

Then the table, for the rows that aren't 🟢:

| # | Cat | Case | Family | The abuse | Oracle broken | Result |
| --- | --- | --- | --- | --- | --- | --- |

The glyphs are the board's. Give every 🐛 its severity, its mechanism, its
screenshots and its trace — and say plainly which of them a user can hit today.

Then the spec paths, the note path, and the evidence folder.

End with one bold line, fresh each time, such as
**🔨 Thirty-eight swings, three cracks. Two of them charge the card twice.** or
**🔨 Nothing gave. The floor is pinned now, so it stays that way.**
