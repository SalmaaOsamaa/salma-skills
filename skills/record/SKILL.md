---
name: record
description: Film the ticket on the PR's Vercel preview as one MP4 for QA — a guest's visit from /journey with the feature (or the fixed bug) happening inside it, then the cases a normal visit can't show grouped by category, then a card of the checks nothing on screen can show. Films only a run where everything is green; a red run is sent back to be fixed and nothing is recorded. Every clip is a spec passing in a window the user watches. /update-ticket puts the video on the Jira ticket. Use when the user asks to record the ticket, for a video for QA, a demo video, or video evidence for the ticket.
argument-hint: "[ticket key] [preview URL or PR number]"
---

# Record

The preview link says the build is up. The video shows QA a guest using it, and then
everything that visit couldn't reach — so they know what they're about to test, and
what has already been proved, before they touch it.

It films a green run and nothing else. A failure on camera isn't evidence for QA,
it's a bug that shouldn't have reached them: it goes back to be fixed, and the video
is made after.

```text
[Opening card]   key · Part 1 · Part 2 · projects · commit
Part 1           A guest's visit — the journey /journey wrote, one unbroken run
                 per viewport, a one-line caption bar naming each step
Part 2           What a normal visit can't show — offline, a refused permission,
                 the other language, by category, a card before each clip
[Closing card]   Checked in this run, not visible on screen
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
`.claude/ledger/<KEY>/record/plan.json`.

- **Part 1** is the journey spec the 🧭 block names. No 🧭 block: say so, offer
  `/journey`, and stop — the journey is code, so it has to be written, proved and
  pushed before this preview can film it.
- **Part 2** is every scenario the plan's `categories` names, and the **closing
  card** every scenario under `offscreen`. Their spec files come from the coverage
  note.
- The 🧭 block says the journey was **not** green twice, or it lists a bug: stop.
  Nothing is filmed until it's fixed.

The **manual** rows and the **gaps** in the 🧭 block aren't in the video. Count them
for the output, so nobody takes the video for the whole of the testing.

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

Part 2 and the closing card are the same command with `scenarios.json`,
`--output=.../scenarios`, and their spec files in place of the journey, with
`--grep` on their titles when a file holds more than the plan names.

- **`E2E_LOCALE=ar`** — the video is Arabic, right to left. A spec that isn't about
  one language opens its pages in `sceneLocale`, which reads it; one that is — "the
  marker is drawn in en" — keeps its own, and that is what Part 2's 🌐 Language
  plays. A spec that hard-codes a locale for no reason gets `sceneLocale` before
  filming; that's a test change, so say so.
- **A cursor in every clip.** The journey gets it from `narrate`; a scenario file
  gets it from `test.beforeEach(({ page }) => showRecordingCursor(page))`. Add that
  line where it's missing — a Part 2 clip with taps and no cursor shows things
  happening by themselves.
- **Hold the result for ten seconds.** Every Part 2 scenario file gets
  `test.afterEach(({ page }) => holdCaseResult(page))` so QA can see the final
  state before the next card. It's a no-op outside a recording.
- **Spotlight the proof.** Each Part 2 test calls `spotlight(locator)` after its
  key assertion, dimming the page at 20% and leaving the proved element bright.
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

Anything red on the preview — the journey or a single Part 2 case — and nothing is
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

Dry-run first. Every list it prints — `failed`, `withoutVideo`, `withoutCaption`,
`withoutCategory`, `unmatchedPlanTitles` — must be empty, and `shownInJourney` +
`offscreen` + `remaining.scenarios` must add up to the scenario count of the report.
A gap there is a case that fell out of the video without anyone deciding it should.
A miss is nearly always a title with a suffix the plan's key dropped.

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

Then the same command without `--dry-run`.

- **Short by construction, not by cutting.** Both projects still run and still
  have to be green — this is about what gets filmed, not what gets tested.
  Only one project's footage plays (the first one passed in,
  `--primary-project` to name another), except a 📱 Device case, which keeps
  both. Every Part 2 clip is trimmed to its last 60 seconds — the spotlight,
  the assertion, the hold, and whatever setup still fits in that minute — so
  a test that spent extra time navigating doesn't inflate the clip. No case
  is ever dropped from the video and there is no overall length cap: the
  journey (one 2–3 minute take) plus a handful of minute-or-less Part 2 clips
  lands most tickets well under 10 minutes on its own, and a ticket with an
  unusually long Part 2 list will run a little past that — expected, not a
  bug. `stitch.mjs`'s own `seconds` in its JSON output is the actual length;
  read it rather than assuming.
- **Every card is a slide over the app**: the screenshot the journey took with
  `captureSlideBackdrop` — the desktop one when there is one — scaled to fill,
  lightly blurred and under a black overlay, with the text on top. No screenshot:
  a frame from the end of the journey's clip. No journey: plain colour.
  `--backdrop <png>` overrides it.
- The opening card names the two parts, the projects and the commit. Each part opens
  with its own card; Part 2's lists its categories. Before every clip, a card with
  the category, the project and `n of total`, the criterion, the title and the
  caption, up for as long as it takes to read — 3 to 8 seconds.
- Every clip is fitted into 1280×800 with its aspect ratio kept. H.264, no audio,
  `+faststart` so Jira can start playing before the download ends.
- **The heading comes from the branch slug, not the Jira summary.** ffmpeg's text
  filter doesn't join Arabic letters, and a summary written in Arabic would come out
  as a row of disconnected letters.
- **Exit code 2** means ffmpeg isn't installed: pass on the install line it prints
  and stop, because installing software is the user's call. **Exit code 3** is step
  5.

## 7. Hand off

Append the 🎬 block to `.claude/ledger/<KEY>.md`. The **ledger** skill has the
format.

```markdown
## 🎬 record · 23 Nov
a1b2c3d · journey 10 steps + 8 cases · 🔐 3 · 🌐 2 · 📱 2 · 🧪 1 · 3 offscreen · 6m 40s · 3 MB
video: .claude/ledger/GG-855/record/GG-855-a1b2c3d.mp4
manual, not filmed: 2 · gaps: 1
```

`/update-ticket` reads `video:` from the newest 🎬 block, and only uses it when the
commit is the PR's head. A red run writes `video: none` and its reason.

Run on its own rather than from `/done`: offer `/update-ticket` in one line.
`/vv` checks the prerequisites and runs this skill, so use that when starting
from scratch.

## Output

One line, then the table:

```text
🎬 GG-855 · journey + 8 cases + 3 offscreen · mobile + desktop · 6m 40s · 3 MB · a1b2c3d
```

| Part | Scenario | Category | 📱 | 🖥️ |
| --- | --- | --- | --- | --- |
| 1 | A guest in Riyadh finds a stay near them | — | 🟢 | 🟢 |
| 2 | A refused press shows the permission toast and no marker | 🔐 Permissions | 🟢 | 🟢 |
| ✓ | It is hidden from assistive technology | closing card | 🟢 | 🟢 |

Then the video path, the manual rows and the gaps the video doesn't show.

End with one bold line, fresh each time, such as
**🎬 One evening on the map and eight edge cases, all green on tape.** or
**🔴 The journey broke at step 7 on the preview. Nothing filmed — fix first.**
