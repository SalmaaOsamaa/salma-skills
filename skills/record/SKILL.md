---
name: record
description: Film the ticket on the PR's Vercel preview as one MP4 for QA — a guest's visit from /journey with the feature (or the fixed bug) happening inside it, then one clip per acceptance criterion the visit didn't already show, then a card of the criteria nothing on screen can show. Only the journey and the AC scenarios are run and filmed, never the rest of the suite. Films only a run where everything is green; a red run is sent back to be fixed and nothing is recorded. Every clip is a spec passing in a window the user watches. /update-ticket puts the video on the Jira ticket. Use when the user asks to record the ticket, for a video for QA, a demo video, or video evidence for the ticket.
argument-hint: "[ticket key] [preview URL or PR number]"
---

# Record

The preview link says the build is up. The video shows QA a guest using it, and then
each acceptance criterion proved on screen — so they know what they're about to
test, and what has already been proved, before they touch it.

It films the ticket, not the suite. The scenarios, flows and abuse cases
`/write-tests` and `hammer` wrote are proved on every PR; filming them all is how a
video reaches an hour nobody watches. The video is the journey and, for each AC the
journey doesn't already show, the one scenario that proves it. Nothing else is run
here and nothing else is filmed.

It films a green run and nothing else. A failure on camera isn't evidence for QA,
it's a bug that shouldn't have reached them: it goes back to be fixed, and the video
is made after.

```text
[Opening card]   key · Part 1 · Part 2 · projects · commit
Part 1           A guest's visit — the journey /journey wrote, one unbroken run,
                 a one-line caption bar naming each step, the ACs it shows on its card
Part 2           The acceptance criteria — one clip per AC the visit didn't show,
                 in AC order, a card naming the criterion before each
[Closing cards]  ACs checked in this run but not visible on screen ·
                 ACs not in the video — checked by hand, or no spec yet
```

## 1. Find the ticket, the preview and the commit

- **Ticket key**: `$ARGUMENTS`, else the branch name, found the way the
  update-ticket skill does.
- **Preview**: a URL in `$ARGUMENTS`, or the `[Preview](https://...)` link in the
  PR's `vercel[bot]` comment, found the way the update-ticket skill does. Not
  `Ready`: say so and stop.
- **Built from `HEAD`**: the preview deployment for `git rev-parse HEAD` is
  `success` — the query in step 7 of the done skill. Built from an older commit, or
  still building: say which, and stop. The specs on disk would be filmed against an
  app that isn't theirs.
- **Specs as pushed**: `git status --porcelain` on the spec folder and the
  Playwright config shows nothing, apart from the video line step 3 adds. Anything
  else: say so and stop. The video would show tests the PR doesn't contain.

## 2. What gets filmed

`/journey` decided it, and it's in two places: the ledger's 🧭 block and
`.claude/ledger/<KEY>/record/plan.json`. The plan lists every acceptance criterion
on the ticket exactly once, with what proves it:

```json
{
  "criteria": [
    { "id": "AC1", "text": "A guest who allows location sees their position", "proof": "journey", "step": 4 },
    { "id": "AC2", "text": "A refusal shows a toast, never an empty search", "proof": "film",
      "title": "a refused press shows the permission toast and no marker",
      "spec": "e2e/map/GG-855-location.spec.ts" },
    { "id": "AC3", "text": "The marker is the same size on phone and desktop", "proof": "film",
      "bothViewports": true, "title": "the marker keeps its size at every zoom",
      "spec": "e2e/map/GG-855-location.spec.ts" },
    { "id": "AC4", "text": "The button has an accessible name", "proof": "offscreen",
      "title": "the locate button is announced as find my location",
      "spec": "e2e/map/GG-855-a11y.spec.ts" },
    { "id": "AC5", "text": "The phone asks for location once per install", "proof": "manual" },
    { "id": "AC6", "text": "A timeout tells the guest so", "proof": "gap" }
  ],
  "captions": {
    "a guest in Riyadh finds a stay near them": "One evening on the map, from search to a stay",
    "a refused press shows the permission toast and no marker": "Refuse location, press the button: a toast, no marker, no search",
    "the marker keeps its size at every zoom": "Zoom in and out on both screens; the marker holds"
  }
}
```

- **`journey`** — a step of the visit asserts it. Part 1's card names it and its
  `step`.
- **`film`** — the one scenario that proves it most directly, not every scenario
  traced to it. That clip is its Part 2 entry. `bothViewports` keeps both projects'
  footage, for an AC that is about the viewport.
- **`offscreen`** — proved by a scenario with nothing to watch: an analytics call,
  an attribute. It runs, it isn't filmed, and it's on the closing card.
- **`manual`** and **`gap`** — nothing here proves it, by hand or not yet. The last
  card names them, so nobody takes the video for the whole of the testing.
- **`text`** is one short English line whatever language the ticket is written in.
  The cards are drawn by ffmpeg, which doesn't join Arabic letters.
- **`title`** is the test title with `@tags` removed, **`spec`** the file it lives
  in, no line number. **`captions`** is keyed the same way: the journey's and each
  `film` scenario's.

Everything else in the coverage note — the other scenarios, the flows, hammer's
cases — is neither run nor filmed here.

- **Part 1** is the journey spec the 🧭 block names. No 🧭 block: say so, offer
  `/journey`, and stop — the journey is code, so it has to be written, proved and
  pushed before this preview can film it.
- **A `plan.json` with no `criteria` list** predates AC-only recording, and the
  stitcher refuses it. Rewrite it in the shape above from the ticket's ACs, the 🧭
  block and the coverage note. The journey doesn't need to run again for that.
- The 🧭 block says the journey was **not** green twice, or it lists a bug: stop.
  Nothing is filmed until it's fixed.

Count the `manual` and `gap` ACs, and the coverage-note scenarios the video leaves
to the suite, for the output.

Signed-in scenarios film whatever the test account shows. The video goes on a ticket
the whole project can open, so if the auth fixture signs in as a real person rather
than a test account, stop and ask.

## 3. Switch video on

Playwright has no `--video` flag. The switch has to be in the config, in `use`:

```ts
video: process.env.E2E_VIDEO ? 'on' : 'off',
```

`/write-tests` puts that line in. Missing: add it, and say it's uncommitted and
belongs in the next commit. Don't commit or push it here. This runs after the push,
and a push now would rebuild the preview the video is meant to show.

Playwright films with its own ffmpeg, not the one on the machine. Once per machine:
`yarn playwright install ffmpeg`. A run where every test fails inside a second with
`Executable doesn't exist at ...ms-playwright\ffmpeg-...` is that, not the app.

The preview URL reaches the specs through the env var the config reads `baseURL`
from — `E2E_BASE_URL` in GathernApp. The config hard-codes `baseURL` instead: say so
and stop. Playwright has no flag for that either.

## 4. Run them, watched

**This is the one run in the whole lifecycle that stays `--headed --workers=1`.**
`/write-tests`, `hammer` and `/journey`'s own proving runs are headless and
parallel now, on purpose — this stage is the exception, not a leftover: it's the
pass that gets filmed, so it's the one moment actually meant to be watched.

Two runs, one after the other, with the repo's own e2e script (`yarn e2e` in
GathernApp). Each gets its own output folder and JSON report under
`.claude/ledger/<KEY>/record/`. The ledger folder is git-ignored, so the videos
never reach git.

```bash
E2E_BASE_URL=<preview> E2E_VIDEO=on E2E_LOCALE=ar \
PLAYWRIGHT_JSON_OUTPUT_FILE=.claude/ledger/<KEY>/record/journey.json \
yarn e2e <journey spec> \
  --project=mobile-chrome --project=desktop-chrome \
  --output=.claude/ledger/<KEY>/record/journey --retries=0 \
  --headed --workers=1 --reporter=list,json
```

The AC run is the same command with `scenarios.json`, `--output=.../scenarios`, and
only the plan's `film` and `offscreen` scenarios in place of the journey — never the
coverage note's spec files whole. The stitcher prints the files and the grep from
the plan:

```bash
node ~/.claude/skills/record/stitch.mjs \
  --plan .claude/ledger/<KEY>/record/plan.json --print-run
```

```bash
E2E_BASE_URL=<preview> E2E_VIDEO=on E2E_LOCALE=ar \
PLAYWRIGHT_JSON_OUTPUT_FILE=.claude/ledger/<KEY>/record/scenarios.json \
yarn e2e <files> --grep "<grep>" \
  --project=mobile-chrome --project=desktop-chrome \
  --output=.claude/ledger/<KEY>/record/scenarios --retries=0 \
  --headed --workers=1 --reporter=list,json
```

The grep holds only letters, digits, spaces, dots and bars, so it's safe inside
double quotes in any shell. `files` empty means every AC is in the journey or has no
spec to run: skip this run and stitch from the journey alone.

- **`E2E_LOCALE=ar`** — the video is Arabic, right to left. A spec that isn't about
  one language opens its pages in `sceneLocale`, which reads it; one that is — "the
  marker is drawn in en" — keeps its own, and that is what an AC about language
  plays. A spec that hard-codes a locale for no reason gets `sceneLocale` before
  filming; that's a test change, so say so.
- **A cursor in every clip.** The journey gets it from `narrate`; a scenario file
  gets it from `test.beforeEach(({ page }) => showRecordingCursor(page))`. Add that
  line where it's missing — a Part 2 clip with taps and no cursor shows things
  happening by themselves.
- **Hold the result for ten seconds.** Every file holding a `film` scenario gets
  `test.afterEach(({ page }) => holdCaseResult(page))` so QA can see the final
  state before the next card. It's a no-op outside a recording.
- **Spotlight the proof.** Each `film` scenario calls `spotlight(locator)` after its
  key assertion, dimming the page at 20% and leaving the proved element bright.
  Only those tests — the rest of the file isn't filmed.
  The spotlight stays during the 10-second hold, then `clearSpotlight(page)` in
  the `afterEach` removes it. QA sees exactly where to look.
- **Badge every device action.** A test that presses back, reloads, goes
  offline or any other browser/physical action uses the wrapper from
  `narration.ts` instead of calling Playwright directly: `pressBack`,
  `pressForward`, `pressReload`, `goOffline`, `goOnline`, `closeTab`,
  `rotateDevice`, `clearStorage`. Each one flashes a small pill at bottom
  centre ("Back", "Offline", …) at 55% opacity for two seconds so QA sees
  what the test did. `showActionBadge(page, label)` handles custom labels.
  Navigating actions (back, forward, reload) pause one second before firing
  so the badge is readable; `closeTab` waits the full two seconds so the
  badge is captured before the clip ends. All are no-ops outside a recording.
- **`--headed --workers=1 --reporter=list`**, the rule in `CLAUDE.md`. The user
  watches the recording being made, and it's the same run the video shows.
- **`--retries=0`**. A retry that passes films a clean clip of a flaky test, and
  then the video tells QA something the suite doesn't believe.
- **Mobile, then desktop.** In GathernApp those are `mobile-chrome` and
  `desktop-chrome`. In another repo, take the mobile and desktop projects
  `/write-tests` pass 7 chose; more than one of each: ask once which pair.

Send one **suite-runner** with both commands in order, and the dump path
`.claude/ledger/<KEY>/record/run.md`. It comes back with the count, or with one line
per failure saying whether the test or the app is wrong.

The first navigation lands on Vercel's sign-in instead of the app: the preview has
deployment protection. The specs would need the `x-vercel-protection-bypass` header
in `extraHTTPHeaders`, fed from a secret. That's a config change and a secret, so it
goes to the user as a question.

## 5. Red means fix, not film

Anything red on the preview — the journey or a single AC scenario — and nothing is
stitched and nothing goes to Jira. `stitch.mjs` refuses on its own: exit code 3,
with the failures listed.

- **The test is wrong** — something the preview does differently from the local app,
  a wait too tight for real data: fix it, push, and record again once the new
  preview is up.
- **The app is wrong**: it passed in `/prove` and fails on the preview, or it was
  never proved at all. Say which step and which criterion, offer `/repro` and then
  `/regress`, and stop. The ledger's 🎬 block says `video: none` and why.

Never reorder the journey, skip a case or retry until green to get a video out. A
video made that way tells QA the build is fine when the suite knows it isn't.

## 6. Stitch

Dry-run first. `failed`, `withoutVideo`, `withoutCaption` and `unproved` must be
empty, and `inJourney` + `filmed` + `offscreen` + `manual` + `gaps` must hold every
AC on the ticket — one missing is a criterion that fell out of the video without
anyone deciding it should. An `unproved` entry is nearly always a plan `title` that
doesn't match the test's title exactly. `notInPlan` is what the run picked up that
the plan doesn't name, usually a longer title the grep also matched: it isn't
filmed, but say so, since it ran.

```bash
node ~/.claude/skills/record/stitch.mjs \
  --journey .claude/ledger/<KEY>/record/journey.json \
  --report .claude/ledger/<KEY>/record/scenarios.json \
  --plan .claude/ledger/<KEY>/record/plan.json \
  --heading "<KEY> · <branch slug as words>" \
  --commit <short sha> \
  --out .claude/ledger/<KEY>/record/<KEY>-<short sha>.mp4 \
  --dry-run
```

Then the same command without `--dry-run`. Leave `--report` out when the AC run was
skipped.

- **Short by construction, not by cutting.** Only the journey and one scenario per
  AC are filmed, so the length follows the ticket's AC count, not the size of the
  suite. Both projects still run and still have to be green — this is about what
  gets filmed, not what gets tested. Only one project's footage plays (the first
  one passed in, `--primary-project` to name another), except an AC marked
  `bothViewports`, which keeps both. Every Part 2 clip is trimmed to its last 60
  seconds — the spotlight, the assertion, the hold, and whatever setup still fits
  in that minute. No AC is ever dropped from the video and there is no overall
  length cap: a 2–3 minute journey plus a minute or less per filmed AC lands most
  tickets well under 10 minutes, and a ticket with an unusually long AC list will
  run a little past that — expected, not a bug. `stitch.mjs`'s own `seconds` in
  its JSON output is the actual length; read it rather than assuming.
- **Every card is a slide over the app**: the screenshot the journey took with
  `captureSlideBackdrop` — the desktop one when there is one — scaled to fill,
  lightly blurred and under a black overlay, with the text on top. No screenshot:
  a frame from the end of the journey's clip. No journey: plain colour.
  `--backdrop <png>` overrides it.
- The opening card names the two parts, the projects and the commit. Part 1's card
  names the ACs the visit shows and at which step; Part 2's lists the ACs it films.
  Before every Part 2 clip, a card with the AC, `n of total` and the project, the
  criterion's `text` large, the caption under it and the scenario's title small,
  up for as long as it takes to read — 3 to 8 seconds. The closing cards list the
  `offscreen` ACs with the projects they passed on, then the `manual` and `gap`
  ones.
- Every clip is fitted into 1280×800 with its aspect ratio kept. H.264, no audio,
  `+faststart` so Jira can start playing before the download ends.
- **The heading comes from the branch slug, not the Jira summary.** ffmpeg's text
  filter doesn't join Arabic letters, and a summary written in Arabic would come out
  as a row of disconnected letters.
- **Exit code 2** means ffmpeg isn't installed: pass on the install line it prints
  and stop, because installing software is the user's call. **Exit code 3** is step
  5. **Exit code 1** with a list of ACs is the dry run's `unproved`: the video
  would claim a criterion the run never proved, so it isn't made.

## 7. Hand off

Append the 🎬 block to `.claude/ledger/<KEY>.md`. The **ledger** skill has the
format.

```markdown
## 🎬 record · 23 Nov
a1b2c3d · journey 10 steps · 6 ACs: 1 in the journey · 2 filmed · 1 offscreen · 4m 10s · 3 MB
video: .claude/ledger/GG-855/record/GG-855-a1b2c3d.mp4
not in the video: AC5 by hand · AC6 no spec · 38 coverage-note scenarios left to the suite
```

`/update-ticket` reads `video:` from the newest 🎬 block, and only uses it when the
commit is the PR's head. A red run writes `video: none` and its reason.

Run on its own rather than from `/done`: offer `/update-ticket` in one line.
`/vv` checks the prerequisites and runs this skill, so use that when starting
from scratch.

## Output

One line, then the table:

```text
🎬 GG-855 · journey + 6 ACs (1 in the visit · 2 filmed · 1 offscreen · 2 not filmed) · 4m 10s · 3 MB · a1b2c3d
```

| Part | AC | Proved by | 📱 | 🖥️ |
| --- | --- | --- | --- | --- |
| 1 | AC1 | the journey, step 4 | 🟢 | 🟢 |
| 2 | AC2 | a refused press shows the permission toast and no marker | 🟢 | 🟢 |
| 2 | AC3 | the marker keeps its size at every zoom · both filmed | 🟢 | 🟢 |
| ✓ | AC4 | the locate button is announced as find my location | 🟢 | 🟢 |
| ✋ | AC5 | by hand | — | — |
| ⚠️ | AC6 | no spec yet | — | — |

Then the video path, the gaps, and how many coverage-note scenarios the video leaves
to the suite.

End with one bold line, fresh each time, such as
**🎬 One evening on the map and every criterion, all green on tape.** or
**🔴 The journey broke at step 7 on the preview. Nothing filmed — fix first.**
