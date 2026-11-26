---
name: vv
description: Produce a V&V (Verification & Validation) video for a ticket — make sure the journey and a scenario for every AC exist, prove them green, then film the journey and one clip per AC on the preview with a spotlight on what each proves, and hand back the MP4. Never films the rest of the suite. Chains write-tests → journey → record so none of the prerequisites are forgotten. Use when the user asks for a V&V video, a verification video, a validation video, proof-of-ticket, or "verify and film this ticket".
argument-hint: "<ticket key> [preview URL or PR number]"
---

# V&V

Produce a single video that proves a ticket meets its acceptance criteria, end to
end: a guest journey that validates the feature in a realistic visit, and one clip
per AC the visit didn't already show — with a spotlight on every element being
proved.

Verification is "did we build it right": each AC has a scenario, and it passes.
Validation is "did we build the right thing": a real guest's visit that uses the
feature the way nobody writes a test for. The video is the evidence of both, and
nothing more: the rest of the suite — the other scenarios, the flows, the abuse
cases — is proved on every PR and never run or filmed here.

```text
[check]       journey and AC map exist, an AC scenario per criterion, preview live
              and built from HEAD
[verify]      each AC's scenario green on the preview, headed, watched
[validate]    the journey green on the preview, headed, watched
[film]        stitch Part 1 + one clip per AC, hand off
```

## 1. Read the ticket

- **Ticket key**: `$ARGUMENTS`, else the branch name, found the way the
  update-ticket skill does.
- Read the ticket with the Atlassian MCP `getJiraIssue`, cloudId
  `gathern.atlassian.net`: its description, acceptance criteria, parent and
  subtasks.
- Read `.claude/ledger/<KEY>.md` for the plan, `decided`, `open`, and which
  stages have already cleared.

## 2. Check the journey and the AC map

The journey is the validation half — a realistic visit with the feature woven in.
Look for the 🧭 block in the ledger and the journey spec it names.

- **🧭 block exists and says green twice**: carry on.
- **🧭 block exists but says red or lists a bug**: stop — fix first.
- **No 🧭 block**: say so once — `/journey` writes it. Stop.

Check that the journey spec randomises its choices (filters, drag direction,
stay selection) so each recording looks different.

The 🧭 block points at `.claude/ledger/<KEY>/record/plan.json`, the AC map: every
AC on the ticket once, proved by a journey step, one scenario to film, an offscreen
check, or by hand. The **record** skill's step 2 has the shape.

- **Every AC on the ticket is in it**: carry on.
- **An AC marked `gap`**, or one missing from the map: say which, offer
  `/write-tests`, and stop. A V&V video can't verify a criterion nothing tests.
- **No `criteria` list**: the plan predates AC-only recording. Rewrite it in that
  shape from the ACs, the 🧭 block and the coverage note, then carry on.

## 3. Check the AC scenarios

The scenarios are the verification half — one per AC the journey doesn't show.
Look for the coverage note `docs/test-cases/<KEY>-<slug>.md`, and for each `film`
and `offscreen` scenario the plan names, its test in its `spec` file under that
exact title.

- **All there**: carry on.
- **Missing**: say which AC — `/write-tests` or `/prove` writes it. Stop.

Check only the files and tests the plan names — nothing else is filmed:
- `test.beforeEach(({ page }) => showRecordingCursor(page))` — the cursor.
- `test.afterEach(({ page }) => holdCaseResult(page))` — the 10-second hold.
- A `spotlight(locator)` call after the key assertion in each `film` scenario —
  the 20% dim with the proved element bright. Add where missing; it's a one-line
  change per test, and it's a no-op outside a recording.
- `test.skip` on viewport-specific tests that call `setViewportSize` for the
  wrong project.

Say what was added, since these are uncommitted test changes.

## 4. Check the preview

- The preview URL: in `$ARGUMENTS`, or the `[Preview](https://...)` link in the
  PR's `vercel[bot]` comment, found the way the update-ticket skill does.
- **Built from `HEAD`**: the preview deployment for `git rev-parse HEAD` is
  `success`. Built from an older commit: say which, and stop.
- **Specs as pushed**: `git status --porcelain` on the spec folder and the
  Playwright config shows nothing apart from the video line and the spotlight
  additions from step 3. Anything else: say so. The changes from step 3 are
  expected and do not need a push since they are recording-only no-ops.

## 5. Verify — run the AC scenarios

Run only the plan's `film` and `offscreen` scenarios — never the coverage note's
spec files whole. The stitcher prints the files and the grep:

```bash
node ~/.claude/skills/record/stitch.mjs \
  --plan .claude/ledger/<KEY>/record/plan.json --print-run
```

Then run them on the preview, headed, watched, with video on:

```bash
E2E_BASE_URL=<preview> E2E_VIDEO=on E2E_LOCALE=ar \
PLAYWRIGHT_JSON_OUTPUT_FILE=.claude/ledger/<KEY>/record/scenarios.json \
yarn e2e <files> --grep "<grep>" \
  --project=mobile-chrome --project=desktop-chrome \
  --output=.claude/ledger/<KEY>/record/scenarios --retries=0 \
  --headed --workers=1 --reporter=list,json
```

`files` empty means every AC is in the journey: skip to step 6.

Send a **suite-runner** with the command. All green: carry on. Any red: stop —
say which AC failed and whether the test or the app is wrong. Nothing gets
filmed.

## 6. Validate — run the journey

Run the journey spec on the preview, headed, watched, with video on:

```bash
E2E_BASE_URL=<preview> E2E_VIDEO=on E2E_LOCALE=ar \
PLAYWRIGHT_JSON_OUTPUT_FILE=.claude/ledger/<KEY>/record/journey.json \
yarn e2e <journey spec> \
  --project=mobile-chrome --project=desktop-chrome \
  --output=.claude/ledger/<KEY>/record/journey --retries=0 \
  --headed --workers=1 --reporter=list,json
```

Send a **suite-runner** with the command. All green: carry on. Any red: stop —
say which step broke. Nothing gets filmed.

## 7. Film — stitch the video

Dry-run the stitch, check it the way the **record** skill's step 6 says — every
AC accounted for, every list empty — and stitch for real. Leave `--report` out
when step 5 was skipped:

```bash
node ~/.claude/skills/record/stitch.mjs \
  --journey .claude/ledger/<KEY>/record/journey.json \
  --report .claude/ledger/<KEY>/record/scenarios.json \
  --plan .claude/ledger/<KEY>/record/plan.json \
  --heading "<KEY> · <branch slug as words>" \
  --commit <short sha> \
  --out .claude/ledger/<KEY>/record/<KEY>-<short sha>.mp4
```

The slides sit on a darkened screenshot from the journey. The clips show the
cursor on every tap and the spotlight on every proved element, with 10 seconds
of hold after each AC clip.

**The video is the journey and the ACs, and nothing gets dropped from it to hit
a length.** The journey and every AC scenario still run on both projects —
proving the AC on both devices is never skipped — but only one project's
footage is filmed, the first one passed to the run (mobile-chrome, by this
repo's convention), except an AC marked `bothViewports`, which keeps both
because the viewport is the point. Every AC clip plays only its last 60
seconds — the spotlight, the assertion, the hold, and whatever setup is still
inside that minute — not the whole test's navigation and waiting. No AC is cut
from the video and no overall ceiling is enforced. By construction this keeps
most tickets human-watchable: the journey is a single 2–3 minute take, and even
the longest ticket's acceptance criteria (5–10 of them, each at most a minute
filmed) add well under 10 minutes on top of it. A ticket with an unusually long
AC list will run a little over that, and that's expected — `stitch.mjs`'s own
`seconds` in its output says exactly how long it came out, so say the final
length in the output rather than guessing at it.

## 8. Hand off

Append the 🎬 block to `.claude/ledger/<KEY>.md`. The **ledger** skill has the
format.

Run on its own: offer `/update-ticket` to post the video on Jira.
Run from `/done`: stage 8 picks it up.

## Output

One header line:

```text
🔬 V&V · GG-855 · verified 6 ACs · validated 1 journey · 4m 10s · 2.4 MB
```

Then a two-part table:

**Verification** — every AC on the ticket and what proved it:

| AC | Proved by | 📱 | 🖥️ | Spotlight |
| --- | --- | --- | --- | --- |
| AC1 | the journey, step 4 | 🟢 | 🟢 | — |
| AC2 | a refused press never reads as a failed search | 🟢 | 🟢 | toast |
| AC4 | the locate button is announced · closing card | 🟢 | 🟢 | — |
| AC5 | by hand | — | — | — |

**Validation** — the journey:

| # | The guest… | 📱 | 🖥️ |
| --- | --- | --- | --- |
| 1 | opens the map of Riyadh | 🟢 | 🟢 |

Then the video path, and how many coverage-note scenarios the video leaves to the
suite.

End with one bold line:

**🔬 Nine criteria verified, one evening validated, all on tape.** or
**🔴 AC4 failed on the preview. Fix first — nothing filmed.**
