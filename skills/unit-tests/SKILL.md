---
name: unit-tests
description: Test the logic in the current change at the cheapest level that proves it — pick out the functions, hooks and mappers worth testing, write the specs where this repo keeps them, run them, and hand everything that needs a browser to /write-tests. Use when the user asks for unit tests, Vitest or Jest tests, or tests for a function, hook or utility.
argument-hint: "[a file, a function or a ticket key]"
---

# Unit tests

Prove the logic here, where a test costs milliseconds, so the browser suite only
has to prove what a guest sees.

A price that rounds wrong, a date range that accepts its own end, a mapper that
dies on a null the API really sends — each is one assertion at this level and a
four-project Playwright run at the other.

## 1. What is worth testing

Take the change: `git diff origin/staging...HEAD` plus anything uncommitted. A
path or a name in `$ARGUMENTS` narrows it to that. Then split it.

| Worth a unit test | Why |
| --- | --- |
| A function with inputs and a return | The whole contract fits in a table of cases |
| Money, dates, durations, distances | Rounding, timezones and off-by-ones live here |
| Validation and guards | Every branch is a case, and the negative ones are the point |
| Sorting, filtering, grouping, paging | Empty, one, ties, everything filtered out |
| An API mapper or response normaliser | The nulls and missing fields the API really sends |
| A reducer or a state machine | Each transition, plus the action it must ignore |
| A hook holding real logic | Initial state, the transition the ticket needs, cleanup |
| Formatting that differs by locale | Arabic and English, plural and singular |

| Not worth one | Where it belongs instead |
| --- | --- |
| A component that only lays out props | Nowhere, or `/write-tests` if the ticket is about it |
| Styling, spacing, direction | `/write-tests` — it needs a real viewport |
| A route, a redirect, a page load | `/write-tests` |
| A fetch wrapper with no logic of its own | `/write-tests`, against the real response |
| Config, constants, barrel files | Nowhere. The build is the test |
| A snapshot of anything | Nowhere. A snapshot fails on every edit and proves none |

Nothing in the change holds logic: say that plainly, name what `/write-tests`
should cover instead, and stop. Padding this out with tests of nothing costs the
next person time on every unrelated edit.

## 2. Where they go

Follow this repo. Look, in order:

1. `vitest.config.*`, or `jest.config.*`, or the `test` block in `vite.config.*`.
2. The existing tests: `*.test.ts(x)`, `*.spec.ts(x)`, `__tests__/`. Note whether
   they sit beside the file they test or in a folder of their own.
3. The `test` or `test:unit` script in `package.json`.

Read the two newest test files there. Their naming, setup, mocks, helpers and
import aliases win over anything below — match them and stop reading here.

**The repo has no unit runner.** Then propose Vitest — one config, the same
transform as Vite, `jsdom` for hooks — and ask once before adding it. A runner and
its CI job outlive this ticket, so the answer holds for every run after this one.

## 3. The cases

For each thing from stage 1, write down the cases before the code.

- **The contract**: what the name promises, for ordinary input.
- **The boundaries**: zero, one, empty, the first value in range, the last, one
  past the end, the longest allowed.
- **The negatives**: `null`, `undefined`, the wrong type when it can arrive from the
  network, the refused action. Say what it should do — a fallback or a throw — and
  assert that, not "it doesn't crash".
- **The bug**: when this change came from a ticket, the exact input that was wrong
  before, named so it reads as the bug it closes.

Then the ones specific to this app:

| Logic | Cases it must have |
| --- | --- |
| A price or a total | Zero, rounding at the half, the currency's decimals, a discount bigger than the price |
| A date range | Same day, end before start, crossing midnight, crossing a month, the guest's timezone against the server's |
| A night or duration count | One night, the check-out day not counted twice |
| Arabic or English output | Both locales, and a count of zero, one and many |
| A list operation | Empty in, one in, ties, and nothing left after filtering |
| A mapper | A field missing, a field null, a field the type doesn't declare |

## 4. Write them

- One `describe` per unit, one `it` per case. The `it` title says the input and the
  expected result — it is the only explanation the file gets, and there are no
  comments in these files.
- Table cases go in `it.each`, never copied four times with one number changed.
- Assert the value, not the call. `toHaveBeenCalledWith` on something you could
  have called for real tests the mock, not the code.
- Mock only what crosses a boundary: the network, time, randomness, storage. Fake
  time with the runner's own fake timers rather than a sleep.
- No test depends on another, or on the order they run in. Shared setup goes in
  `beforeEach` or a factory, not a module-level object every test mutates.
- Build inputs with a small factory with overrides, so a new required field is one
  edit instead of forty.

## 5. Run them

Run the whole unit suite with the repo's own command, not only the new files. These
have no browser, so there is nothing to watch and no `--headed` to pass — the rule
in `CLAUDE.md` is about the browser suites. Past a
few seconds of output, send a **suite-runner** with the command instead: it comes
back with the count, or one line per failure saying whether the test or the code is
the wrong one. A unit suite in this repo prints every file it touched, and the three
failures are the only part worth your window.

- Green: say how many tests, and how long the suite now takes.
- Red on a new test: read it. The code really is wrong — that is the point of the
  run. Say which case fails and what it returned instead, and fix the code, not the
  assertion.
- Red on a test that already existed: this change broke it. Never edit an old test
  to match new behaviour without saying so and asking — that test was somebody's
  acceptance criterion.
- Never reach green by loosening an assertion, deleting a case or skipping a test.

## 6. What's left

End by naming what this level cannot prove, so it does not quietly fall through:

- The scenarios that need a browser, a route, a viewport or a locale rendered —
  hand them to `/write-tests`, which counts them in its own enumeration.
- When a coverage note already exists at `docs/test-cases/<KEY>-<slug>.md`, add the
  unit tests to it as their own rows, so the note stays the one place that says
  what is covered and at which level.

## Output

One line, then the table:

```text
🔬 Unit · 6 units · 31 tests · 31 passing · 1.9s
```

| Unit | Tests | Result | Spec |
| --- | --- | --- | --- |
| `getNightCount` | 7 | 🟢 | `src/utils/dates/getNightCount.test.ts` |
| `mapPropertyResponse` | 9 | 🔴 1 | same folder |

🟢 passing, 🔴 failing. Give each 🔴 its case, what it returned, and whether the
code or the test was wrong. Then the spec paths, and the list handed to
`/write-tests`.

End with one bold line, fresh each time, such as
**🔬 Thirty-one tests in two seconds. The browser suite can stay small.**
