---
name: regress
description: Turn a bug that escaped into a test that fails first and a fix that makes it pass — then write the siblings of that bug and say why the suite missed it. Use when the user asks for a regression test, to fix a bug properly, or to stop a bug coming back.
argument-hint: "<ticket key> [what the bug does]"
---

# Regress

A bug that escaped once will escape again unless something now fails when it
happens.

The order is the whole skill: **the test comes before the fix.** A test written
after the fix only proves the code you just wrote does what you just made it do. A
test that fails first, for the bug's own reason, proves it catches the bug.

## 1. The bug

Enough to write a failing test means: the exact input or steps, and the mechanism —
which value, built where, read where.

- A bug document under `docs/bugs/` from `/repro`: read it, it has both.
- A ticket key in `$ARGUMENTS` and no document: read the ticket with the Atlassian
  MCP `getJiraIssue`, cloudId `gathern.atlassian.net`, view `evidence`.
- Reproduced in this session, or the user describes it: use that.
- No mechanism, only a symptom: run `/repro` first. It changes no code and ends with
  the document this skill needs. Guessing at the cause here produces a test that
  passes for the wrong reason.

## 2. Pick the level

The mechanism decides, not the symptom.

| The mechanism | The test |
| --- | --- |
| A function returns the wrong value | A unit test, with the conventions from `/unit-tests` |
| A mapper breaks on what the API sends | A unit test, with that exact response |
| A guard lets through what it shouldn't | A unit test on the guard |
| The wrong thing is on screen, or nothing is | Playwright, with the conventions from `/write-tests` |
| It only breaks in Arabic, or right-to-left | Playwright, on that project |
| It only breaks on a hard refresh, or only after clicking in | Playwright, both navigations |
| Logic is the cause, and a guest sees the symptom | Both: the unit test for the cause, one Playwright test for the symptom |

Pick the cheapest level that fails on this bug. One test at the cause plus one at
the symptom is the most any single bug needs.

## 3. Write it failing

Write the test. Run it headed, and watch it fail. Read the failure.

- **It fails on the mechanism**: the right failure. The message names the wrong
  value, or the state that isn't on screen. Carry on.
- **It passes**: the test does not reach the bug. The selector, the input, the
  locale or the viewport is wrong — fix the test and run it again. Never fix the
  code while this test still passes; you would be fixing something else.
- **It fails for another reason**: a typo, a missing fixture, a bad wait. That is
  not the bug either. Fix the test first.

Say what the failure said before moving on. That line is the proof the rest of the
run rests on.

## 4. Fix the mechanism

The smallest change at the cause.

- Fix where the wrong value is built, not where it shows. A guard added at the
  render site leaves the bug in place for the next caller.
- The cause sits in shared code: run `/impact` on the fix before going further. A
  fix at the cause reaches everything that cause feeds, which is the point and also
  the risk.
- Then re-run: the new test green, the whole unit suite green, and `/gate`. A fix
  that breaks two other tests is not a fix yet.

## 5. Write the siblings

One escaped bug means its whole class was untested. The cheapest tests you will
ever write are the ones next to the one that just failed.

- The same function's other branches: the other boundary, the other locale, the
  null instead of the empty string.
- The same component's other states: the one that was wrong plus empty, loading and
  error.
- The same bug in the mirror: Arabic when it was found in English, mobile when it
  was found on desktop, hard refresh when it was found on a client navigation.
- The family it belongs to in `~/.claude/skills/hammer/catalogue.md`. A bug on the
  second click has siblings at the third, at two tabs, and at back-then-click; a bug
  on a null field has them at a missing field and at a string where a number was
  promised. The catalogue lists them with their oracles already, which is cheaper
  than deriving the same three twice.

Three or four siblings at that level. Stop where they stop being about this bug.

### Then the thirty

Siblings cover the bug's class at the cause. They do not cover the paths a user
takes to reach it, and a bug that only happens on a cold deep link or after a
resumed session has no siblings at the cause at all — it has entries and
resumptions.

So a bug earns the same floor a feature does: **thirty flows and journeys**, with
the bug's own path as the spine. `~/.claude/skills/write-tests/flows.md` has the
table that generates them from that spine — the bug reached from each entry, the
bug at each step of the flow it lives in, abandon-and-resume through it, and the
mirror in the other locale, viewport and auth state.

Row 1 is the only one that has to fail before the fix; it is the test stage 3
already wrote. The other twenty-nine are what stop the next one, and they are
written after the fix like any other coverage.

Hand them to `/write-tests` when there are more than a handful — it owns the
enumeration, the spec folder and the CI wiring, and it counts them into the same
coverage note instead of a second file nobody finds.

## 6. Why it escaped

Name it in one line, and be specific — this is the only part of the run that
prevents the next bug rather than this one.

Against the risk classes in **write-tests** pass 4 and the families in **hammer**'s
catalogue:

| It escaped because | Then |
| --- | --- |
| The class is in the list and nobody ran it | Say which class, and that the gap was coverage, not the list |
| The class is not in the list | Say which class is missing. It belongs in `write-tests` pass 4, and that is a change to the skill |
| It took a second click, a back button, a cut network or a strange input | Name the catalogue family and case number, and run `/hammer <KEY> <family>` — the rest of that family is untested too |
| The catalogue has no case for it | Add one, with its oracle. A bug that escapes and leaves no case behind escaped for nothing |
| The suite has it but doesn't run on every PR | The CI job in `write-tests` stage 7 is the fix |
| It needs data nobody can create in a test | It stays manual. Say so, and put it in the note |
| The ticket never said what should happen | `/sharpen` on the next one. An unasked question became a bug |

Then record it. In `docs/test-cases/<KEY>-<slug>.md`, add the new tests as rows, and
one line under **Covered** saying this came from an escaped bug and which class it
belongs to. When there is no note yet for the feature, add the file with these rows
in it.

## Output

One line, then the table:

```text
🪤 GG-901 · failed first · fixed · 4 siblings
```

| # | Test | Level | Before the fix | After |
| --- | --- | --- | --- | --- |
| 1 | `getNightCount` counts one night for a same-day checkout | unit | 🔴 returned 0 | 🟢 |
| 2 | Shows the price for a one-night stay | e2e · all 4 | 🔴 empty | 🟢 |

Then the fix in one sentence — the file, and what now happens instead — the suite
result, and the escaped-because line.

A test that never failed before the fix is reported as ⬜ **proves nothing**, not as
a pass. Say it plainly rather than counting it.

End with one bold line, fresh each time, such as
**🪤 Trap set. Same-day checkouts can't go quiet again.**
