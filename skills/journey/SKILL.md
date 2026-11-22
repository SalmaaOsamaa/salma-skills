---
name: journey
description: Write the guest journey for a ticket before it is recorded — one realistic visit where a person searches, filters, opens stays and moves around the app the way they really would, with the ticket's feature (or, for a bug, the path that used to break) happening inside that visit. Writes it as a narrated Playwright spec that runs at a person's pace when filmed, proves it green, and sorts every other case the ticket owes into the categories a normal visit can't show, for /record. Use when the user asks for a user journey, a realistic flow, a demo path, or what the video should show.
argument-hint: "<ticket key> [entry page]"
---

# Journey

A spec proves a control does what the ticket said. A journey proves it does it in
the middle of somebody's evening — after a search, between two stays, before they
change their mind about the dates. That is where features actually break: GG-855's
marker passed every scenario and vanished the moment a guest had opened a stay
first.

So the journey is two things at once. It is the first part of the video QA watches,
and it is the one test that walks the feature the way nobody writes a scenario.

```text
the visit       a guest arrives, searches, filters, browses, opens a stay,
                comes back, carries on — real data, real pace, a caption per step
the ticket      woven in where a real guest would meet it, every moment asserted
the rest        each case the visit can't reach, sorted into a category and
                traced to the ticket — Part 2 of the video
```

## 1. Read who this is for

- The ticket with the Atlassian MCP `getJiraIssue`, cloudId `gathern.atlassian.net`:
  its description, its acceptance criteria, its parent. Ticket descriptions here
  often carry the real criteria as subtasks while the Acceptance Criteria field is
  still the template — read both.
- `.claude/ledger/<KEY>.md`: the 🎯 routes, the 🎨 design digest, `decided` and
  `open`.
- The coverage note `docs/test-cases/<KEY>-<slug>.md`: every scenario, its
  criterion and its spec.
- The repo's e2e helpers and the test ids on the routes the journey crosses. Reuse
  what exists; a journey with its own copy of `grantLocation` is a second truth.

Then write the guest down in one line — who, where, after what:
`A guest in Riyadh, one night this weekend, wants an apartment near where they are
standing.` Every step after has to be something that guest would do.

**A bug ticket** has a guest already: the one in the report. Their path to the bug
is the spine of the journey, and the moment it used to break is a step that now
asserts it doesn't. Read the repro steps, the ledger's 🔎 block from `/repro`, and
the `/regress` spec if there is one.

## 2. Draw the visit

Eight to fourteen steps, written as a table before any code:

| # | The guest… | Caption (≤ 50 chars) | It proves |
| --- | --- | --- | --- |
| 1 | lands on the home page | `1/10 · A guest lands on Gathern.` | the page loads |
| 2 | searches Riyadh for one night | `2/10 · They search Riyadh for one night.` | the results match |

The rules that make it look like a person and not a test:

- **Start where a real visit starts.** The home page, or the page a guest lands on
  from a search engine or a shared link — never deep inside the feature, unless the
  ticket is about the deep link.
- **Some ordinary use before the feature.** At least two of: a search, dates, a
  filter, a scroll down the list, a stay opened and closed. The feature meets a page
  that has already been used, which is the page real guests have.
- **The ticket's moments where a guest would meet them**, not all in a row. Each one
  is a step with its own assertion.
- **Carry on after it.** Another filter, another stay, back, a reload or a return
  visit — and the feature's state still holds. This is the part that finds the bugs
  no scenario does, because a scenario starts clean.
- **Every recording looks different.** Randomise the choices a guest makes: which
  filters, which direction to drag, which stay to tap. Decide at the top of the
  test (`shuffle`, `pick`, `randomBetween`), derive the total step count from
  the choices, and use a helper like `const s = (n) => \`${n}/${total}\`` for
  captions. The assertions stay the same; only the path through them varies.
- **Mobile and desktop are the same visit.** Where the page behaves differently —
  a sheet on the phone, the list on desktop — the step branches and so does its
  caption. Never a second journey.
- **Arabic, right to left.** It's the app's default and what most guests see. The
  journey opens pages in `sceneLocale` from the repo's support helpers, and
  `/record` films with `E2E_LOCALE=ar`. English is the 🌐 Language case in Part 2.
  The caption bar stays English, for QA.
- **Never assume where things sit on screen.** In Arabic the desktop map is on the
  left and the list on the right. Find the map from its own element (`.gm-style`),
  and empty patches and pins at run time.

What it never does:

- **Create anything.** No sign-in unless the repo has a test account in
  `storageState`; never book, pay, send a message, leave a review or save a
  favourite. Stop one step before, and let the caption say so.
- **Stub the network.** The visit runs on the preview's real data. Conditions it
  can't meet honestly belong in Part 2.
- **Pick or assert by content.** "The first stay in the list", "the pin nearest the
  guest" — never a stay by its name or its price, and never "the title changed"
  either: stays share names like "Apartment With two Bed Rooms". The data changes;
  the journey mustn't.

## 3. Sort everything else

Every scenario in the coverage note, and every sentence of the ticket that promises
behaviour, lands in exactly one row:

| Where | What goes there |
| --- | --- |
| **In the journey**, step n | the journey's own assertions prove it, at that step |
| **Part 2**, a category | a condition a normal visit can't produce on camera |
| **Closing card** | checked by a spec, but nothing happens on screen |
| **Manual** | needs a real device, a real OS prompt or a person — QA's list |

Part 2 is sorted into these categories, and a category only appears when the ticket
puts a case in it:

| Category | The cases | Hammer family |
| --- | --- | --- |
| 🔐 **Permissions** | refused, blocked, taken away mid-visit, never asked — location, camera, notifications | — |
| 📶 **Network** | offline, slow, a request that fails, the connection coming back | D |
| 👤 **Session** | signed in against guest, a session that expires mid-flow, storage cleared, back days later | E |
| ↩️ **Interruptions** | back mid-request, reload mid-flow, a deep link into the middle, a second tab | B |
| 🌐 **Language** | the ticket's main moment in the other language and direction | I |
| 📱 **Device** | the other layout, rotation, browser zoom | G |
| 📭 **Data** | no results, one result, a very long name, a missing photo, a huge number | C, J |
| 🧪 **Experiments** | the control arm, the flag switched off | — |
| 👆 **Repeats** | the same tap twice, fast | A, F |

**Related to the ticket, or it isn't in the video.** Each Part 2 case names the
criterion or the sentence of the ticket it comes from. A category the ticket never
touches is left out, not padded — GG-855 has no 📶 case because nothing it does goes
to the network. **🌐 Language** is the exception that always applies: everything here
ships in both directions, so the ticket's main moment in the other language is
always a case.

A promise in the ticket with no spec behind it is a **gap**, not a row. GG-855 says
position-unavailable and timeout errors get feedback, and nothing tests it. List the
gaps and offer `/write-tests` or `/hammer` for them; don't write them here.

## 4. Write the spec

`e2e/<area>/<KEY>-guest-journey.spec.ts`, beside the ticket's other specs and in the
repo's own conventions. Not to be confused with `/write-tests`' `-journeys` file,
which proves multi-session seams and is never filmed.

- **One `test`, one `test.step` per row** of the table. The test title is the guest
  line from step 1; the `describe` names the criteria the visit covers.
- **Every step:** `narrate(page, '<caption>')`, then the action, then the assertion
  the table's last column promised. A step with no assertion is footage, not a test.
- **Every step also proves nothing else happened.** After a drag, nothing is open;
  after My Location, no sheet. GG-855's first journey passed while a stay's sheet sat
  open from step 2 to step 6, because no step said it shouldn't be — and the video
  showed it to QA.
- **A drag starts on empty map, found at run time** — never a fixed point. With a
  mouse, a drag that starts on a pin is a tap on that pin. The same goes for a tap
  meant to close something: find an empty patch, clear of pins, buttons and the
  feature's own marker.
- **Only pins comfortably on screen**, clear of the filter bar and the floating
  buttons, and polled until one has loaded — the map that just moved hasn't drawn
  its new pins yet.
- **The person's pace** comes from `e2e/support/narration.ts` — copy
  `~/.claude/skills/journey/narration.ts` there if the repo doesn't have it:
  `test.use({ launchOptions: { slowMo: recordingSlowMo } })`, `typeLikeAPerson` for
  anything typed, `lookAt` before a click a viewer should follow, `holdLastFrame` at
  the end. The first `narrate` also puts a pointer cursor on the page that glides to
  every move and ripples on every click and tap — Playwright's video shows no cursor
  of its own. All of it is a no-op unless `E2E_VIDEO` is set, so on every PR the
  journey runs at full speed with nothing on the page.
- **`captureSlideBackdrop(page)` once**, at the step that shows the feature best —
  the video's cards are drawn over that screenshot, darkened. Not the last step by
  default: GG-855's ended on a filter with no results, and every card sat on an
  empty list until the capture moved to the moment the guest's dot was on a full
  map.
- **Captions:** one line, at most 50 characters, `<n>/<total> · ` then what the
  guest does. English, for QA. The caption says what is about to happen; the step's
  assertion is what proves it did.
- Selectors, waits and test ids by the house rules `/write-tests` follows. A control
  with no test id gets one in the component, in this change.
- `test.setTimeout` generous enough for a filmed run — a recorded visit takes two or
  three minutes, and that is not a smell.

## 5. Prove it green

Run it the way every browser test runs here — `--headed --workers=1
--reporter=list`, both projects, against the local app, or the preview when it was
built from `HEAD` and only spec files differ. Twice, because a journey on real data
that passes once has not proved it isn't flaky.

**Look before you call a bug.** Open the failure screenshot and step through the
frames around the failing step before blaming the app. On GG-855 two "bugs" were
the journey's own doing — a drag that tapped a pin, and a sheet that step had
opened — and a third turned out to be the test browser's simulated location going
silent after a reload, which no real phone does. A finding the frames don't support
goes to the user as a question with the evidence, not as a bug.

- **Green twice**: done.
- **Red because the journey is wrong** — a selector, a wait, a step that assumed the
  phone's behaviour on desktop: fix the journey.
- **Red because the app is wrong**: that is a bug the scenarios missed, and the
  journey just paid for itself. It is 🟥: nothing gets recorded until it's fixed.
  Name the step and the criterion, narrow it down — which earlier step makes the
  difference — and offer `/repro`, then `/regress`. Never reorder the visit so it
  walks around the bug.

## 6. Hand off

Write `.claude/ledger/<KEY>/record/plan.json` — what `/record` stitches from:

```json
{
  "shownInJourney": ["a granted guest sees the marker on open"],
  "categories": {
    "a refused press shows the permission toast and no marker": "Permissions",
    "the marker is drawn in ar": "Language"
  },
  "offscreen": ["it is hidden from assistive technology"],
  "captions": {
    "<the journey's title>": "<one or two sentences: the guest and their evening>",
    "a refused press shows the permission toast and no marker": "Location is blocked in the browser. Pressing My Location shows the location-permission message, and no marker appears."
  }
}
```

- Keys are test titles as the report has them, `@tags` removed, everything else
  kept. Captions are written from the spec body and promise nothing the test
  doesn't assert.
- Every scenario the coverage note lists is in exactly one of `shownInJourney`,
  `categories` or `offscreen`, or on the manual list.

Then add a **Journey** section to the coverage note — the guest line, the table
from step 2, the sort from step 3 and the gaps — because QA reads that file. And
append the 🧭 block to the ledger:

```markdown
## 🧭 journey · 23 Nov
10 steps · mobile + desktop · green twice · e2e/map/GG-855-guest-journey.spec.ts
in the journey: 4 · Part 2: 🔐 3 · 🌐 2 · 📱 2 · 🧪 1 · closing card: 3 · manual: 2
gaps: position unavailable and timeout feedback has no spec
plan: .claude/ledger/GG-855/record/plan.json
```

## Output

One line, then the visit:

```text
🧭 GG-855 · 10 steps · 4 cases in the visit · 8 in Part 2 · 3 on the closing card · 1 gap
```

| # | The guest… | Proves |
| --- | --- | --- |

Then Part 2 by category, the closing card, the manual rows and the gaps.

End with one bold line, fresh each time, such as
**🧭 One evening on the map, ten steps, green twice. Ready for the camera.** or
**🧭 Step 7 broke what every scenario passed. That's a bug — /repro it before anything's filmed.**
