# Flows and journeys

A scenario proves a control. A flow proves the seam between two controls. A journey
proves the seam between two sittings.

Most of what QA sends back lives in the seams. The button worked, the list worked,
and the filter the user picked on step one was gone by step three — which no test of
the button and no test of the list was ever going to catch.

This file is how 30 of them get enumerated without padding.

## The three levels

| | Scenario | Flow | Journey |
| --- | --- | --- | --- |
| Scope | One control, one state | One goal, several steps, one sitting | One person, one goal, across sittings |
| Example | The empty state shows when nothing matches | Guest filters to chalets, opens a card, saves it | Guest browses Monday on mobile, returns Thursday on desktop, books |
| Length | One assertion and its setup | Four to eight steps | Two or more contexts |
| Proves | The control does what it promises | What carries over, and what is lost | What survives a closed tab, a new device, a week |
| Where | **write-tests** passes 1 to 4 | **write-tests** pass 6 | **write-tests** pass 6 |
| Spec shape | One `test` | One `test`, one `test.step` per step | One `test`, two contexts |

A journey is not a long flow. The difference is the handover — a new context, a new
device, a token that aged, storage that was written by the version of the app that
shipped last month.

## The rule that stops ninety duplicates

A feature carries three floors: 30 scenarios, 30 abuse cases, 30 flows and
journeys. That only adds up to coverage instead of to ninety near-identical tests
if each level stays in its own lane.

**A flow never re-asserts what a scenario proved.** It asserts at the seams, and
only there:

- what carried over from the previous step, and what was dropped;
- what the URL says after each step;
- what the server has, once the flow is finished;
- what the back button does from here;
- how long the whole thing took, when the ticket gives a budget.

If a flow's only possible failure is one a scenario already covers, it is not a
flow. Delete it and keep the count honest. A list of thirty near-identical rows
fails the floor as surely as a list of six.

## The generator

Don't invent thirty flows. Derive them. Take the spine, then apply the eight
multipliers to it — this is the same move pass 2 makes with a transition table, one
level up.

**0 · The spine.** The one path the ticket is about, end to end, as a user would
describe it. Number its steps; everything below is `at step N`.

```text
S1 land on /search → S2 pick a category → S3 set dates → S4 open a card
→ S5 save it
```

**1 · The entries.** Every way a user arrives at S1. This is where the state bugs
are, because the cold entry has no client-side history to lean on.

| Entry | What it breaks |
| --- | --- |
| Cold deep link — pasted URL, new tab, no history | State the app expected to already be in memory |
| From the home page | The default nobody sets explicitly |
| From search results | Params carried in the URL |
| A link shared in WhatsApp | No referrer, and often an in-app browser |
| An email or push link | A URL built weeks ago by another system |
| Back into the flow from a later step | The step rendering from a popped history entry |
| A bookmark from a month ago | Stale or removed query params |
| From Google, locale in the URL | The locale the app would otherwise have guessed |

**2 · The abandonments.** Leave at each step. Close the tab, navigate away, lock the
phone for ten minutes, switch apps. One per step.

**3 · The resumptions.** Come back to each step — same URL, back button, or the
app's own resume. Is the step restored, and is what was typed still there? One per
step, and this is the half people forget.

**4 · The detours.** At each step, go sideways and come back: open a photo, read the
policy, open the filter sheet, switch locale, rotate the phone, open a second tab on
the same flow. Then continue. One per step, picking the detour that step actually
offers.

**5 · The reversals.** Back up and change an earlier decision, then carry on. Does
the later step update, or is it still showing what the first pass decided? One per
decision in the spine, plus one that changes the decision through the URL instead of
the UI.

**6 · The failures.** At each step that talks to the server: it 500s and the user
retries; it 401s and the user signs in and comes back; it times out and the user
presses the button again. The 401-resume is the single highest-value flow in most
apps and the one least likely to have a test.

**7 · The personas.** The same spine as somebody else:

| Persona | What it changes |
| --- | --- |
| First-ever visit | Empty storage, no consent given, no defaults |
| Guest with history | Previous searches, saved items, a stale filter |
| Signed in | The authenticated branch of every step |
| Signed in but restricted | Unverified, blocked, no payment method — the guard mid-flow |

**8 · The journeys.** Multi-session, and at least four of the thirty must be these:

- Abandon at the last step, return next day through an email link.
- Start on mobile, finish on desktop, signed in on both.
- Complete the flow, then come back later to view, change or cancel what was made.
- The second-time user: the whole spine with everything already filled from last
  time, which is a different screen from the one anybody designed.

### Where thirty comes from

A five-step spine, counted honestly:

| Source | Flows |
| --- | --- |
| The spine | 1 |
| Entries | 8 |
| Abandonments | 5 |
| Resumptions | 5 |
| Detours | 5 |
| Reversals | 4 |
| Failures | 3 |
| Personas | 4 |
| Journeys | 4 |
| | **39** |

Thirty-nine distinct paths, none of them a restatement, from one spine and no
imagination. Cut the ones the feature genuinely doesn't have — a flow with no server
call has no failure rows — and say which you cut.

## Writing a flow spec

**One `test`, one `test.step` per step.** Not five tests sharing a fixture.

The whole value of a flow is that step 4 only runs if steps 1 to 3 worked. Split it
into five tests and you have five scenarios again, each starting from a state you
set up by hand — which is the state you believed in, not the state the previous step
actually leaves behind.

```ts
test('@flow guest keeps the category and dates from search through to saving', async ({ page, shoot }) => {
  test.setTimeout(90_000)

  await test.step('lands on search', async () => {
    await page.goto('/search')
    await shoot('s1-search')
  })

  await test.step('picks a category', async () => {
    await page.getByTestId('search-filter-category-chalet').click()
    await expect(page).toHaveURL(/category=chalet/)
    await shoot('s2-category')
  })

  await test.step('sets dates', async () => {
    await page.getByTestId('search-filter-dates').click()
    await page.getByTestId('search-filter-dates-apply').click()
    await expect(page).toHaveURL(/category=chalet/)
    await shoot('s3-dates')
  })

  await test.step('opens a card and the filters survived', async () => {
    await page.getByTestId('property-card-1').click()
    await expect(page.getByTestId('property-detail-dates')).toContainText('2')
    await shoot('s4-detail')
  })
})
```

The rules:

- **A seam assertion after every step**, not only at the end. `toHaveURL` after the
  step that changed the URL, and a check that the earlier choice is still applied.
  A flow that only asserts at the end tells you it broke, never where.
- **`test.step` names the failure.** The report and the trace both say
  `sets dates`, which is the difference between a finding and an afternoon.
- **Shoot every step.** A flow is the one place where the screenshot sequence *is*
  the explanation. Name them `s1-`, `s2-` so the folder reads in order.
- **A longer timeout is correct here.** `test.setTimeout(90_000)` on an eight-step
  flow is not a smell, and nobody should "fix" it by splitting the test. Say so in
  the coverage note.
- **No `waitForTimeout`, ever.** Wait for the thing the step produced.
- **The harness fixture from `hammer` goes on these too.** A flow crossing five
  screens is the best console-error detector in the suite.

## Writing a journey spec

The handover is the test. Two contexts in one test, and what crosses between them is
`storageState` and nothing else.

```ts
test('@journey starts on mobile, finishes on desktop', async ({ browser }) => {
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ar' })
  const onPhone = await phone.newPage()
  await onPhone.goto('/search')
  await onPhone.getByTestId('search-filter-category-chalet').click()
  await onPhone.getByTestId('property-card-1').click()
  await onPhone.getByTestId('property-detail-save').click()
  const carried = await phone.storageState()
  await phone.close()

  const desk = await browser.newContext({ storageState: carried, viewport: { width: 1440, height: 900 }, locale: 'ar' })
  const onDesk = await desk.newPage()
  await onDesk.goto('/saved')
  await expect(onDesk.getByTestId('saved-list-row')).toHaveCount(1)
  await desk.close()
})
```

- **The second context gets a different viewport, and often a different locale.**
  That is the point of the journey: the same person, a different screen.
- **Age the session where the journey says a week passed.** Expire or rewrite the
  token in the carried state rather than sleeping — a journey about a token that
  aged is a journey about what the app does with an aged token.
- **Write storage the previous version of the app would have written** for the
  returning-user journey. That is where the migration bugs are, and nothing else in
  the suite looks for them.
- **Close every context.** A journey that leaks contexts takes the whole suite's
  memory with it.

## For a bug

A bug gets thirty too, generated from the other end: the bug's own path is the
spine.

| # | Flow | Why |
| --- | --- | --- |
| 1 | The exact path from the ticket, pinned step for step | It fails first, before any fix. This is `/regress` stage 3 |
| 2 | The path that should have worked | The oracle, stated as a flow |
| 3–10 | The bug reached from each entry | A bug that only happens on a cold deep link is the commonest shape there is |
| 11–15 | The bug at each step of the flow it lives in | It was reported at one step; it rarely lives at only one |
| 16–20 | Abandon and resume through the bug | The resumed state is often the cause rather than the symptom |
| 21–25 | The bug's siblings from `~/.claude/skills/hammer/catalogue.md` | Same family, same oracle shape |
| 26–30 | The mirror: the other locale, the other viewport, the other auth state | One of these is usually where it is worse |

Row 1 is the only one that has to fail before the fix. The other twenty-nine are
what stop the next one.

## The floor, and the thing too small for it

Thirty flows and journeys per feature, thirty per bug. The floor is a forcing
function: it exists to make you look for the twenty-ninth flow, which is almost
always the cold deep-link entry or the 401 mid-flow that nobody has ever run.

A change that genuinely has no thirty in it — one string, one config value, a
component nothing routes to yet — says so in one line **and lists the multipliers it
ruled out, by name, with the reason**. That list is the evidence the floor was
applied, and it takes two minutes. Silence is not the same thing, and neither is
thirty rows that differ by a word.

Then say what the thirty cost: flows are the slowest tests in the suite, and
thirty of them is not a pull-request check. The spine, the cold deep link and the
401-resume get `@critical` and run on every PR; the rest run nightly, sharded.
