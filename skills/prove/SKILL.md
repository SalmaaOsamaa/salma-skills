---
name: prove
description: Prove the work between building it and shipping it — map the blast radius, move the hard-coded text into both languages, test it at the cheapest level that proves it, then read it cold in a fresh agent. The middle of the quest /kickoff opens and /done finishes. Built on the impact, i18n, write-tests, unit-tests and selfie skills.
disable-model-invocation: true
argument-hint: "[ticket key] [one stage, like impact]"
---

# Prove

The code works on your machine. This is everything between that and a reviewer.

Four stages, in the order their outputs feed each other: **impact** finds what the
change reaches, **i18n** settles the copy before a spec pins it, **write-tests** and
**unit-tests** prove it, and **selfie** reads the finished thing cold. Run each one
with the skill it names, so the output matches running that skill on its own.

Run it once the feature does what the ticket asks. `/done` ships what this leaves.

## Quest board

Show the run as a quest, in the session only. Never put emoji or badges in a spec,
a commit, a PR or Jira.

Start with one line:

```text
🛡️ /prove · GG-822 · 4 stages to clear
```

After each stage, and when one waits on the user, one progress line:

```text
🟩🟩🟨⬜  3/4 🧪 Writing the specs…
```

🟩 cleared, 🟨 in progress, ⬜ to do, ⏭️ skipped, 🟥 stopped.

| # | Stage | Cleared |
| --- | --- | --- |
| 1 | 🎯 Impact | Blast radius mapped |
| 2 | 🌍 Copy | Both languages |
| 3 | 🧪 Tests | Scenarios proved |
| 4 | 🤳 Selfie | Read cold |

Badges, when earned:

- 🎯 **Contained**: no 🔴 route the ticket doesn't already name.
- 🌍 **Bilingual**: nothing hard-coded left in the diff.
- 🔬 **Cheapskate**: more than half the scenarios proved without a browser.
- 🧪 **Thorough**: past 30 scenarios executed.
- 🤳 **Flawless**: selfie came back with nothing.
- 🏜️ **Right-sized**: a stage skipped itself, with a reason.

## 0. Size the run

Read the change before running anything — `git diff origin/staging...HEAD --stat`
plus `git status --porcelain` — and decide which stages apply. A stage that doesn't
is ⏭️ with one line saying why, not a stage run for the look of it. This is the
judgement the skill is for: four stages on a copy change teaches you to stop
running it.

| What changed | What runs |
| --- | --- |
| A shared component, a hook, a provider, a layout, a locale file | all four |
| One page, imported nowhere else | ⏭️ impact, then the rest |
| Pure logic — a util, a mapper, a reducer, no markup | ⏭️ impact, ⏭️ copy, unit only at stage 3 |
| Copy or a locale key alone | ⏭️ impact, the locale test at stage 3, then selfie |
| Config, types, a build file, someone else's test | say the build is the whole check, and stop |

A single stage name in `$ARGUMENTS` runs that one and nothing else. The ticket key
comes from `$ARGUMENTS` or the branch name; without one, stage 3 asks, because a
spec written against a guess passes against the wrong behaviour.

Say the sized run before stage 1, so the board matches what will really happen:
`🛡️ /prove · GG-822 · 3 stages · ⏭️ impact — contained to /booking`.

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

- It asks you to check the Arabic wording. That is a real stop: stage 3 writes its
  locale assertions against what you approve here.
- Nothing hard-coded: ⏭️ with its own line, and the 🌍 badge.

## 3. Tests

Route by what stage 0 found, and never enumerate the same scenarios twice.

- **Anything a guest sees** — a route, a viewport, a rendered state: run the
  **write-tests** skill with the ticket key. Its stage 3 enumerates every scenario
  with the technique that produced it, and its altitude check hands the cheap rows
  down to **unit-tests** on its own. Let it do that. Don't also run unit-tests here.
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

## 4. Selfie

Run the **selfie** skill last, so the fresh agent reads the specs as part of the
change rather than as the thing the change is measured by.

It asks which findings to fix. Anything fixed here landed after stage 3 ran, so the
suite is now stale: run it once more and say whether it still passes.

## Final card

```markdown
### 🛡️ Proved · GG-822

🟩🟩🟩🟩

| | Stage | Result |
| --- | --- | --- |
| 🎯 | Impact | 11 routes · 🔴 4 |
| 🌍 | Copy | 3 strings moved · 1 RTL fix |
| 🧪 | Tests | 17 written · 52 executed · 50 passing · 6 manual |
| 🤳 | Selfie | 3 found · 2 fixed · 1 declined |

🏅 🔬 Cheapskate · 🧪 Thorough

Covered: `docs/test-cases/GG-822-keep-map-view-while-browsing.md`
To `/done`: smoke `/search`, `/property/[id]`, `/map`
```

Badges on one line, or leave the line out. End with what `/done` needs so it doesn't
rediscover it: the 🔴 routes for its smoke stage, and anything still red.

A stage that stops the quest makes the title `### 💥 Prove stopped at <stage>`, with
the reason and the one thing that would clear it.

End with one bold line, fresh each time, such as
**🛡️ Fifty-two scenarios and a cold read. /done is the easy part now.** or
**🛡️ Stopped at tests: AC2 fails in Arabic. That's a bug, not a flake — /regress it.**
