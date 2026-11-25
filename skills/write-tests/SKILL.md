---
name: write-tests
description: Turn a Jira ticket into Playwright specs — read its acceptance criteria, digest the states from its Figma design, then enumerate against three floors with named test design techniques: 30 scenarios, 30 flows and user journeys, and the abuse floor. Writes the specs where this repo keeps them, runs them, wires them into CI, and leaves a coverage note under docs/test-cases/. Use when the user asks for test cases, tests, user flows, user journeys or Playwright specs for a ticket.
argument-hint: "<ticket key> [Figma or preview URL]"
---

# Write tests

Turn a ticket into tests that fail when the feature breaks.

Two things come out of a run: spec files wherever this repo keeps them, and a
coverage note under `docs/test-cases/` saying what each one proves and what stayed
manual.

Run it after the feature works, or before it exists — then the specs fail until it
does, and stage 6 says which.

## 0. Send the scout

Stages 1 and 4 don't depend on each other or on anything below — do both
yourself, in either order, first: stage 1's quick Jira read, and stage 4's folder
and convention check. Everything in stages 2 and 3 is bulk reading and a long
enumeration with nothing to ask about along the way, so a **scenario-scout** does
it instead of you.

Brief it with: the ticket summary and acceptance criteria from stage 1 (a few
lines, not the whole issue); the design digest path from `.claude/ledger/<KEY>/design.md`
(run `figma-digester` level 1 first yourself if it's missing — that's a quick,
one-time call, not something to hand off); the ledger path; the spec folder and
the two files to match conventions from, from stage 4; and the coverage note path,
`docs/test-cases/<KEY>-<slug>.md`, for it to write directly. Its method is stages
2 and 3 below — it runs both and reports back; you don't re-run them.

It comes back having read the design, enumerated every pass, written the coverage
note, and named which rows go to `unit-tests`. Pick this skill back up at stage 5.

## 1. The ticket

- The key comes from `$ARGUMENTS` or the current branch. None: ask for it.
- Read it with the Atlassian MCP `getJiraIssue`, cloudId `gathern.atlassian.net`,
  view `evidence`: summary, type, description, the Acceptance Criteria field,
  parent, links and attachments.
- The Acceptance Criteria field is empty or still the template ("Given:
  Precondition…"): take the criteria from the description's own Acceptance Criteria
  section, or from the parent. A sub-task: read its parent for the bigger picture.
- A bug: the **Steps to Reproduce**, **Actual Result** and **Expected Result**
  fields are the criteria. A jam.dev or Loom link in those fields beats the prose —
  watch it before writing anything.
- Note the description's **Out of Scope** and the platforms. Only Mobile Web and
  Desktop Web apply to this repo.
- No criteria anywhere: say what's missing and ask. A test written against a guess
  passes against the wrong behaviour.

## 2. The design

*The scenario-scout's method, from its own brief — not re-run here.*

The ticket's Figma link — the Design field, a link in the description, or
`$ARGUMENTS`. None, or the Figma MCP isn't connected: say so, work from the ticket
and the code, and mark the scenarios a design would have settled as unverified.

The digest is usually already banked: `.claude/ledger/<KEY>/design.md`, written by
the **figma-digester** skill at `/kickoff`. Read that, not Figma. Its frame table is
this stage's state list, one frame to one state to one scenario, and its test ids
are the selectors the specs pin.

No digest, or one older than the design: run the **figma-digester** skill at level
1. It opens the session, sends a design-scout per frame, and banks the frame table,
the undesigned states and the contradictions. Ask it for level 2 only where the
exact copy, the component variant or the spacing decides a scenario.

Don't call `get_design_context` in this session. One node's payload is thousands of
tokens of node tree, a scenario needs a dozen lines of it, and you are about to
enumerate across five passes — which you'll be doing in whatever window the design
left you.

What the design gives that the ticket usually doesn't:

| In the design | The scenarios it forces |
| --- | --- |
| An empty state | No results, no items, nothing saved yet |
| A loading or skeleton frame | Slow response: skeleton first, then the content |
| An error frame | The request fails: that message, not a blank screen |
| A disabled button | The guard that keeps it disabled, and what frees it |
| Long names, long prices, two-line labels | The longest content the design allows |
| A zero, a one and a many | Singular and plural copy, in both languages |
| Separate mobile and desktop frames | Both viewports, wherever they differ |
| Arabic and English frames | Both locales, and right-to-left |

Go through every frame in the node, not the first few. A frame nobody tested is a
state nobody tested. A frame that contradicts the acceptance criteria: don't pick a
winner — say which two disagree and ask.

## 3. Enumerate the scenarios

*Also the scenario-scout's method — it runs every pass below and writes the
result straight to the coverage note.*

List every scenario before writing a line of code, and name the technique that
produced each one. Depth follows risk: a P1 on the booking or payment path earns
every pass below; a one-AC copy or config change earns pass 1 and the locale row,
and says so rather than padding itself out.

**Three floors, counted separately, because they are three different kinds of
work:**

| Floor | From | What it proves |
| --- | --- | --- |
| 30 scenarios | passes 1 to 4 | Each control does what the ticket promised |
| 30 abuse cases | pass 5, and **hammer** in full | It holds when nobody follows the ticket |
| 30 flows and journeys | pass 6 | The seams between controls, and between sittings |

A feature earns all three. So does a bug — `/regress` generates the third one from
the bug's own path. Keep the happy path under a third of the total: a suite that is
mostly happy path is a suite that agrees with the developer.

A change that genuinely has no thirty in it says so in one line **and names the
passes and multipliers it ruled out, with the reason**. The floor is there to make
you look for the twenty-ninth case, not to be padded — thirty rows that differ by a
word fail it as surely as six do.

### Pass 1 — partition, then push the edges

**Equivalence partitioning.** Group the inputs that travel the same code path. Read
the code to decide — don't assume either way. GG-858's four navbar categories
(شاليه / استراحات / منتجعات / فندقية) are *one* partition if a single handler routes
them all, and four if each has its own branch. This is what tells you whether a ×4
loop is coverage or padding.

Then per partition:

- the happy path, worded as the criterion words it;
- **boundary value analysis**: first value in range, last, one past each end, zero,
  empty, and the longest value the design allows;
- one negative: the wrong input, the refused action, the thing that must not happen.

Split a criterion holding two behaviours into two, then do all three for each.

### Pass 2 — the state machine

Trigger: the feature has modes, views, filters, steps or navigation. Most of the
Map Enhancements epic does.

List the states, list the events, then fill in the table — for every state and
event, the state it must land in:

| State ↓ / Event → | Category from navbar | List opens | Back |
| --- | --- | --- | --- |
| Map V2, no category | Map V2, category applied | Map V2, list open | previous page |
| Map V2, category applied | Map V2, other category | Map V2, list open | Map V2, no category |
| Map V2, list open | Map V2, list open, category applied | — | Map V2, list closed |

One scenario per transition the feature promises, and one per transition it
forbids. **Legacy map is a forbidden state on every row** — that cell is what
GG-858 was, and a transition table holds it whether or not anyone thought to test
it. A cell you can't fill is a question for the ticket, not a guess.

### Pass 3 — the decision table

Trigger: the ticket is rules rather than navigation — price, eligibility, discount,
permission, availability. GG-742's full-stay price is this shape.

Conditions down the side, one column per rule, the outcome at the bottom:

| | R1 | R2 | R3 | R4 |
| --- | --- | --- | --- | --- |
| Full stay selected | Y | Y | N | N |
| Weekend night in range | Y | N | Y | N |
| **Price shown** | full-stay | full-stay | nightly+weekend | nightly |

One scenario per column. A combination nobody can name the outcome for is a gap in
the ticket — ask rather than inventing the rule.

### Pass 4 — the risk classes

What sends tickets back from QA in this app. Take every row the change touches:

| # | Risk class | The scenario |
| --- | --- | --- |
| 1 | **Missing locale key** | Both locales render real copy — no raw `search.card.title` on screen |
| 2 | **RTL layout** | Arabic: direction, alignment, chevrons, carousels, anything with a left or a right — and its other half, the things that must **not** mirror: the logo, a photo, a phone number, a price's digits, a Latin name. `/mirror`'s `holds` list for the frame is that list, and each line on it is three lines of spec that outlive every refactor |
| 3 | **First load vs client nav** | Hard-refresh the page, then reach the same page by clicking into it |
| 4 | **Design states** | Every frame from stage 2 — empty, loading, error, disabled, longest content |
| 5 | **Viewport** | 390×844 and 1440×900, wherever the design differs between them |
| 6 | **Guest vs signed in** | The unauthenticated path, which is most of the traffic |
| 7 | **Regression on shared surfaces** | The pages the change really reaches — the 🔴 list from `/impact`, plus `/` and `/search` |
| 8 | **Console and network** | No new console errors, no 4xx or 5xx to the app's own API |

### Pass 5 — the abuse pass

Passes 1 to 4 enumerate what the ticket promised. This one enumerates what the user
does anyway: the button pressed three times, the back arrow at the wrong moment, the
pasted name with an emoji in it, the 500 nobody stubbed.

Open `~/.claude/skills/hammer/catalogue.md` and take, at minimum, **the floor of
ten** — cases 1, 4, 8, 15, 18, 22, 29, 56, 69 and 120 — plus every family its
picking table says this feature's controls owe. Each one arrives with its oracle
already written; carry the oracle, not just the abuse.

Ten is the floor for a ticket that renders anything at all. A feature with a control
that writes to the server — a booking, a payment, a favourite, a review — earns the
whole run instead: say so and hand it to **hammer**, which has the surface
inventory, the invariant fixture, the live hunt for the cases nobody listed, and
thirty-plus cases as its own minimum. Enumerating them here and there both is how
the same scenario gets tested twice and the expensive half gets tested never.

### Pass 6 — the flows and the journeys

Passes 1 to 5 enumerate controls. This one enumerates paths, because most of what
comes back from QA lives in the seam between two controls rather than in either of
them: the button worked, the list worked, and the category the user picked at step
one was gone by step three.

Three levels, and they are separate work:

| | Proves | Shape |
| --- | --- | --- |
| A scenario | One control does what it promises | Passes 1 to 4 |
| A flow | What carries over between steps, and what is lost | One `test`, one `test.step` per step |
| A journey | What survives a closed tab, a new device, a week | One `test`, two contexts, `storageState` between them |

**Thirty flows and journeys, minimum, of which at least four are journeys.** Don't
invent them — derive them. Write the spine, the one path the ticket is about, number
its steps, then apply the eight multipliers from
`~/.claude/skills/write-tests/flows.md`: the entries, the abandonments, the
resumptions, the detours, the reversals, the failures, the personas and the
multi-session journeys. A five-step spine yields thirty-nine distinct paths that way
and none of them is a restatement.

Two of the thirty-nine are worth naming here because they are the ones almost never
tested and the ones that break most often:

- **the cold deep link** — the URL pasted into a new tab, with no client-side
  history for the app to lean on;
- **the 401 mid-flow** — step three's call comes back unauthenticated, the user signs
  in, and has to land back where they were rather than at the start.

The rule that keeps this from being thirty duplicates: **a flow never re-asserts
what a scenario proved.** It asserts at the seams — what carried over, what the URL
says, what the server has at the end, and what the back button does from here. A
flow whose only possible failure is one a scenario already covers is a duplicate,
and it comes off the list.

`flows.md` has the generator, the spec shapes for both levels, the counting table,
and the bug variant — a bug gets its thirty too, with its own path as the spine.

### Pass 7 — combine the dimensions

The dimensions are locale (`ar`, `en`), viewport (390×844, 1440×900), auth (guest,
signed in) and anything pass 1 left as a real partition. Count the full grid first.

**At or under about 30 combinations**, run every scenario under every project:

| Runs under | Which scenarios |
| --- | --- |
| Arabic, mobile 390×844 | all — this is what a guest gets by default |
| Arabic, desktop 1440×900 | all |
| English, desktop 1440×900 | all |
| English, mobile 390×844 | the ones whose layout the ticket touches |

**Over that, go pairwise.** Generate a set where every pair of values from any two
dimensions appears in at least one combination — PICT or `allpairspy` — and make
those the projects. Four categories × two locales × two viewports × two auth states
is 64 combinations; all-pairs covers it in about ten. The premise is that
interaction defects need only two values to collide, so pairs buy most of the catch
for a fraction of the runtime. Say in the note which set was generated and why.

Never write the same assertion once per locale. The projects do the multiplying.

**Pass 6 does not multiply like this.** Thirty flows across four projects is a
hundred and twenty of the slowest tests in the suite, and it buys very little: a
flow's failure modes are in its seams, not in its locale. Run the whole flow set on
one project — Arabic mobile, which is what a guest gets — and pick the three or four
flows whose seams the ticket actually touches to run on the others. Say which, and
why those.

### Then check the altitude

Before any spec exists, push each scenario to the cheapest level that can prove it:

| Scenario | Level |
| --- | --- |
| Every key in `arabic.ts` exists in `english.ts` | unit |
| Price maths, date ranges, formatters, slug builders | unit |
| A component's empty, error and disabled render | component |
| Routing, navigation, the state machine, the risk classes | E2E |
| Every flow and every journey | E2E, and nowhere else |

A scenario that doesn't need a browser doesn't get one — risk class 1 is one unit
test over the locale files, not two E2E assertions per page. Say which scenarios
moved down and where they went.

Pass 6 is the exception that doesn't move. A flow is a statement about real
navigation, real storage and a real back button; the cheapest level that can prove
it is a browser, and a flow pushed down to a reducer test proves the reducer.

The unit and component rows go to the **unit-tests** skill, which owns the runner,
the file naming and the case tables at that level: hand it the list rather than
writing those here. Only the E2E row carries on into stage 4.

### Then show the list

Grouped by criterion, each scenario carrying the pass that produced it. Mark which
stay manual: anything that needs booking, paying, signing up or creating real data
is manual, and a test never makes it. Out of Scope stays out and goes in the note
as not covered, with the reason.

## 4. Where the specs go

Follow this repo. Look, in order:

1. `playwright.config.*` — the projects, the `baseURL`, the locale and viewport
   setup already defined.
2. The spec folder it points at: `e2e/`, `tests/`, `playwright/`, `src/__tests__/`.
3. The `test`, `e2e` or `test:e2e` script in `package.json`. That script is the
   command, and on this machine it always runs with `--headed --workers=1
   --reporter=list` on the end: the user watches the browser do it. `CLAUDE.md`
   has the rule, and it has the one exception, which is CI.

Read the two newest specs in that folder. Their location, file naming, fixtures,
helpers and setup win over anything below — match them and stop reading here.

**The repo has no Playwright.** Then there is nowhere to put the scripts yet, so
propose this and ask once before creating it. A runner, its config and its CI job
are a bigger decision than one ticket's tests, and the answer holds for every run
after this one.

```text
e2e/
├─ fixtures/
│  ├─ locale.ts                    the ar and en contexts the projects use
│  └─ auth.ts                      the storageState for guest and signed in
├─ <area>/
│  ├─ <KEY>-<slug>.spec.ts         the scenarios, passes 1 to 4
│  ├─ <KEY>-flows.spec.ts          the flows from pass 6
│  └─ <KEY>-journeys.spec.ts       the multi-session ones
playwright.config.ts               the projects from pass 7
```

`<area>` comes from the route the feature lives on — `search/`, `booking/`,
`property/` — so specs sit beside the ones for the same part of the app. The slug
matches the branch, the way `docs-write` does.

Whatever the config already carries, these six have to be in it:

- **`headless: !!process.env.CI`** in `use` — the browser is visible on this
  machine and headless only on a runner, so a forgotten `--headed` can't hide a run
  from the user. `CLAUDE.md` has the rule; this line is what enforces it.
- **Projects** — one per combination chosen in pass 7, each pinning its locale and
  viewport. `baseURL` from the config, or a preview URL in `$ARGUMENTS`.
- **`storageState`** — guest and signed-in as project settings, not a sign-in
  walked through the UI in every spec.
- **`trace: 'on-first-retry'`** — stage 6 has to tell flaky from broken, and a
  trace is what makes that a finding instead of a guess.
- **Per-project snapshot baselines** — Playwright scopes them by project already,
  so an Arabic mobile baseline never gets compared against English desktop.
- **`video: process.env.E2E_VIDEO ? 'on' : 'off'`** in `use` — off for every run
  except `/record`'s, which sets `E2E_VIDEO` to film these specs on the preview for
  the ticket. Playwright has no `--video` flag, so the switch has to live here.

## 5. Write the specs

Spawn one **spec-writer** per spec file, in a single message. Each brief carries its
one file, the scenarios from the coverage note the scout wrote that belong in it,
the folder to copy the repo's conventions from, the ledger path, and the rules
below — that list is the house style, and a writer that hasn't been given it will
invent its own.

Three things stay out of the fan-out, because splitting them is how it goes wrong:

- **The enumeration.** It's already done, by the scout. A writer that adds
  scenarios of its own breaks the coverage note's count and tests the same thing
  twice.
- **The markup.** A writer that needs a test id reports it and does not add it — and
  does not reach for a text selector instead. You add the id, in the component,
  where the rest of the app can see it.
- **The run.** Stage 6, once, for every file at once.

Under two spec files, write them here. Two briefs cost more than two files.

Then the rules, for them and for you:

- `test.describe` per acceptance criterion, one `test` per scenario from the coverage note.
  The projects supply the locale and the viewport — a test body never mentions
  either unless that scenario is specifically about one. Where the repo picks the
  locale in the URL instead, a scenario that isn't about a language takes
  `sceneLocale` from the support helpers — English unless `E2E_LOCALE` says
  otherwise — so `/record` can film it in Arabic without touching the test.
- A test that calls `setViewportSize` to a desktop size must
  `test.skip(testInfo.project.name === 'mobile-chrome', 'desktop-only layout')`,
  and one that sets a phone size must skip on `desktop-chrome`. Otherwise the
  video shows a desktop layout inside a phone canvas.
- Every spec file opens with `test.beforeEach(({ page }) => showRecordingCursor(page))`
  from `e2e/support/narration.ts`. It does nothing unless a recording is running,
  and when one is, the clip shows where each tap landed.
- The test title is the scenario: what it does and what should happen. It is the
  only explanation the file gets — no comments, in these files least of all.
- Selectors in order: `getByRole` with an accessible name, then `getByLabel`, then
  the repo's own test id. Never a CSS class, and never visible Arabic or English
  copy unless that test pins the locale — the words move with the locale files.
- **Stub the network for every design state.** Empty, slow and failing responses
  can't be produced reliably against a live API, so `page.route` them:

```ts
await page.route('**/api/map/units*', route => route.fulfill({ json: { units: [] } }))
await page.route('**/api/map/units*', route => route.abort('failed'))
```

- **Screenshot what DOM assertions read poorly.** `toHaveScreenshot()` for RTL
  layout, for the longest-content frames, and for "is this even the right
  component" — GG-858 was the old map rendering, and a baseline catches that with
  no knowledge of test ids at all.
- **`expect.soft()`** when one scenario makes several independent checks, so the
  run reports all of them instead of stopping at the first.
- **Tag `@critical`** on pass 1's happy paths, pass 2's forbidden transitions, and
  pass 6's three: the spine, the cold deep link and the 401 mid-flow. Stage 6 runs
  those on every PR and the rest nightly.
- An **axe pass** (`@axe-core/playwright`) on each page the ticket touches. It
  catches real defects and it hands you the accessible names `getByRole` depends
  on.
- Wait for state, not for time: `expect(...).toBeVisible()`, `toHaveURL`,
  `waitForResponse`. No `waitForTimeout`.
- Assert what the criterion promises, not that the page rendered. A test that only
  checks nothing crashed proves nothing.
- Shared setup goes in a fixture, not copied into every file. Thirty scenarios with
  copied setup is a file nobody will keep updated.
- Real URLs for dynamic routes come from `ROUTES` in `lighthouserc.js`.

Flow and journey files take four more rules, and a writer that hasn't been given
them will write thirty scenarios in a trench coat:

- **One `test` per flow, one `test.step` per step.** Never one test per step — a
  flow exists to prove that step four runs on the state step three really left, and
  five tests sharing a fixture each start from the state you believed in instead.
- **A seam assertion after every step**, not only at the end: `toHaveURL` where the
  step changed the URL, and a check that the earlier choice is still applied.
- **Shoot every step**, named `s1-`, `s2-`, so the folder reads in order. On a flow
  the screenshot sequence is the explanation.
- **A long timeout is correct here.** `test.setTimeout(90_000)` on an eight-step
  flow is not a smell and must not be "fixed" by splitting the test. Say so in the
  note.
- **None of these is the filmed one.** The visit QA watches is `/journey`'s
  `<KEY>-guest-journey.spec.ts` — a realistic visit with the ticket inside it — not
  the spine and not the `-journeys` file. The spine proves the steps join up; the
  guest journey proves they hold up in the middle of real use.

A journey file adds the handover: two contexts in one test, `storageState` carried
between them, a different viewport on the second, and every context closed.
`~/.claude/skills/write-tests/flows.md` has both shapes written out.

## 6. Run them

**This run is headless and parallel, by the user's own call** — this is the
proving run, not the one anybody watches. Send a **suite-runner** with the repo's
own command and a dump path, ending `--headed=false --workers=<as many as the
machine can spare> --reporter=list,json`, trace `on-first-retry` so a failure is
still readable without a re-run. It comes back with the count, or with one line
per failure saying whether the test or the app is the wrong one, read from the
report and the trace rather than off a screen. Act on that, exactly, by the rules
below.

`/record` is the one run in this whole lifecycle that stays `--headed --workers=1
--reporter=list`, slowMo and all — it's the pass meant to be watched, because it's
what gets filmed. Don't carry that flag set back here by habit.

- **Per PR**: `--grep @critical` across all projects. **Nightly**: the full suite,
  `--shard=1/4` in CI so the wall clock stays reasonable. Say which of the two this
  run was.
- **Thirty flows is not a pull-request check.** They are the slowest tests in the
  suite by an order of magnitude. `@critical` on the spine, the cold deep link and
  the 401 mid-flow; the other twenty-seven run nightly, sharded. Say what the two
  numbers are. Stage 7 is what makes both of them actually happen without you.
- **A spec that fails sometimes is neither green nor red**, and it is the most
  expensive thing you can leave behind: by next month everybody re-runs the suite on
  red out of habit. Don't re-run it until it passes. Send a **flaky-test-hunter**
  with the spec and the error — it measures the rate, names the class and fixes the
  cause, and it is banned from retrying, skipping or loosening anything.
- Green: how many scenarios, on which projects.
- Red: open the trace before touching anything. A wrong selector or a bad wait is
  the test's fault — fix it. The app doing what a criterion forbids is a bug — leave
  the test failing, name the criterion and the transition it breaks, and offer
  `/repro`.
- A changed screenshot is not automatically a pass or a fail. Look at the diff: an
  intended redesign updates the baseline, anything else is a finding.
- Never loosen an assertion, skip a test or widen a timeout to get green. A test
  that passes on broken behaviour is worse than no test at all.
- Flaky across runs: say so, name the scenario, and attach the trace. Don't retry
  it into passing.
- One project fails while the others pass — usually Arabic, usually mobile. Say
  which project, because that is the bug.

Green across every project is the end of this skill, not the end of the testing. It
means the feature does what the ticket said when it is used the way the ticket
imagined. Say so in one line and offer `/hammer` — the pass that uses it the way
nobody imagined.

## 7. Keep them running

A spec that only runs when someone asks for it protects nothing a week later. The
suite earns its keep in the PR checks, so wiring it there is part of writing it.

Look in `.github/workflows/` first.

- **A job already runs the suite**: check the new specs are inside what it runs —
  its path filter, its project list, its `--grep`. They aren't: widen it, and say
  what you widened.
- **No job**: propose one and ask once, the way stage 4 asks about the runner. CI
  minutes and a check everyone has to wait for are a team decision, not a ticket's.

What the job needs, when it's new:

- **On `pull_request`**: `--grep @critical` across every project from pass 7. This
  is the gate, so it has to come back inside about ten minutes — people learn to
  ignore anything slower. Over that, `--shard` it across a job matrix.
- **Nightly on a schedule**: the full suite, every project, no `--grep`.
- **Against what**: the Vercel preview for the commit — wait for the deployment,
  pass its URL as `baseURL` — or a production build served inside the job. Pick one
  and say which. Never point a PR run at production.
- **`retries: 2` in CI, `0` locally.** Locally a retry hides a test worth fixing; in
  CI it separates a flake from a failure, and `trace: 'on-first-retry'` from stage 4
  is what makes that readable. A spec that stays flaky gets fixed or deleted, never
  left retrying — and `/regress` when it turns out to be the app.
- **Upload the HTML report, the traces and the failure screenshots** as artifacts,
  on failure and on success. A red run with nothing to open gets rerun until it
  passes, which is how a real failure becomes a habit.
- **Pin and cache the browser install** — `npx playwright install --with-deps
  chromium` at the version in `package.json` — or the job spends most of its minutes
  downloading.

Then say what the suite costs: how long the PR run takes and how long nightly takes.
That number is why the next person keeps it or guts it.

Making the check **required** on the branch blocks every PR in the repo, including
other people's. Leave it last, say that's what it does, and let the user decide.

## 8. The coverage note

The scout already wrote this, at `docs/test-cases/<KEY>-<slug>.md` — slug from the
branch, matching what `docs-write` writes:
`feature/GG-822/keep-map-view-while-browsing` gives
`docs/test-cases/GG-822-keep-map-view-while-browsing.md`. Read it once to confirm
it's complete against stage 6's run — which specs are green, which are still red —
and fill in the result column; don't re-author the enumeration itself.

The full enumeration lives here — all of it, including the scenarios that never
became code. It is cheap to write down and it is the record QA reads.

```markdown
# <KEY> — <title>

Scenarios: 14 E2E · 3 unit · 52 executed across 4 projects · 6 manual · 2 not covered
Flows: 31 · journeys 5 · spine + deep link + 401 on every PR, the rest nightly
Projects: full grid · pairwise set from PICT, 64 combinations covered in 10

## Covered

| # | Scenario | Criterion | Technique | Level | Projects | Spec |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Keeps the viewport when the list opens | AC1 | state transition | E2E | all 4 | `e2e/search/GG-822-map-viewport.spec.ts` › keeps the viewport when the list opens |
| 2 | Shows the empty state with no results | AC1 | risk 4, design frame | E2E | all 4 | same file › shows the empty state with no results |
| 3 | Every Arabic key exists in English | AC1 | risk 1 | unit | — | `src/__tests__/utils/locales.test.ts` |

## State machine

The table from pass 2, with the transition each scenario covers.

## Flows and journeys

The spine with its steps numbered, then one row per flow: the multiplier that
produced it, the seam it asserts, and its spec. The journeys say what crossed the
handover and what was deliberately aged.

| # | Flow | Multiplier | Seam it asserts | Spec |
| --- | --- | --- | --- | --- |

Then the multipliers that were ruled out, with the reason — that list is the
evidence the floor of thirty was applied rather than guessed at.

## Manual only

| Scenario | Why it isn't automated |
| --- | --- |

## Not covered

| Scenario | Why |
| --- | --- |

## Written against
```

Under **Written against**, the design frames the scenarios came from, with their
node links, so the next person can see what the specs were measured by.

## Output

One line, then the table:

```text
🧪 GG-822 · 17 scenarios · 31 flows · 5 journeys · 52 executed · 50 passing · 6 manual
```

| # | Scenario | Criterion | Technique | Projects | Result |
| --- | --- | --- | --- | --- | --- |

🟢 passing, 🔴 failing, ✋ manual, ⬜ not covered. Then the spec paths and the note
path. Give each 🔴 its criterion, its project, its trace, and whether it's the test
or the app.

Then append the 🧪 block to `.claude/ledger/<KEY>.md`: the counts, the note path,
the agents spawned, anything still red, and the manual rows `/smoke` has to walk.
The coverage note is for the team; the ledger block is what the next stage and the
next session read. The **ledger** skill has the format.

End with one bold line, fresh each time, such as
**🧪 Fifty-two scenarios on the board. QA will have to work for it now.**
