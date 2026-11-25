---
name: gate
description: Run the repo's own checks before the code goes anywhere — types, lint, unit tests, build — judge each failure as this change's or the branch's, fix the ones that are ours, and never silence one. Use when the user asks to check, validate or verify their changes before committing or pushing.
argument-hint: "[a single check, like lint or build]"
---

# Gate

Nothing leaves the machine red.

Four checks, cheapest first. A red one is a stop, not a note — `/done` runs this
before it pushes and will not push past a failure.

The Playwright suite is not part of the gate. It is slower than everything here put
together and belongs in CI, where **write-tests** stage 7 puts it.

## 1. Find the checks

Read the `scripts` in `package.json`. Names differ per repo, so match on what a
script runs, not what it is called:

| Check | The script | When there is no script |
| --- | --- | --- |
| Types | `typecheck`, `type-check`, `tsc` | `npx tsc --noEmit`, when there is a `tsconfig.json` |
| Lint | `lint`, `eslint` | `npx eslint <the changed files>` |
| Unit tests | `test`, `test:unit`, `vitest`, `jest` | nothing — mark it ⬜, say the repo has no unit runner, and that `/unit-tests` sets one up |
| Build | `build` | nothing to fall back to: mark it ⬜ |

The package manager comes from the lockfile — `pnpm-lock.yaml`, `yarn.lock`,
`package-lock.json`. Use the one that is there, never a different one.

`$ARGUMENTS` names a single check: run only that, and mark the rest ⏭️.

**`package.json` or the lockfile is in the diff: send a dep-auditor** before the
checks run, because a dependency is the one failure a green build does not catch.
It asks first whether the repo or the platform already does the job, then returns
adopt, adopt with a pin, or reject — with the kilobytes, the last publish, the
maintainer count, the install scripts, the licence and the advisories behind it. It
installs nothing. A licence that cannot ship in a commercial product, or an install
script in a package nobody has heard of, stops the gate the way a failing check
does.

## 2. Run them

**Types and lint don't depend on each other's output** — neither is a browser
window, so running them side by side costs nothing and saves real wall-clock.
Launch both in the background at once, then read types first and lint second
once they're both in: a type error usually explains the test failures below it,
so it still comes first in the reading, even though it didn't run first on the
clock.

1. **Types** — whole project.
2. **Lint** — the changed files when the repo's script allows a path argument, the
   whole project when it doesn't.
3. **Unit tests** — the whole suite, not only the new files, once types and lint
   are both read. The point is what this change broke somewhere else.
4. **Build** — last, and only when the three above are green. It is the slowest
   check and it rarely says anything new when types pass, so there's no point
   racing it against the others.

Never run them with a flag that hides a failure: no `--passWithNoTests` added by
you, no `--max-warnings` raised, no `|| true`.

A check takes longer than a couple of minutes: run it in the background and wait.
Keep the full output of whatever fails.

A green check is one line and a red one is the only part that matters, so send the
noisy ones — the unit suite and the build — through a **suite-runner** with a dump
path. It comes back with the count, or one line per failure saying whether the test
or the code is wrong, with the full log on disk for stage 3. Types and lint you can
run here: their output is already the finding.

## 3. Whose failure is it

A branch can inherit a failure that was already on staging. Fixing that in this PR
is scope creep; ignoring one that is ours is the bug we were trying to catch.

- The files this branch owns: `git diff --name-only origin/staging...HEAD`, plus
  anything in `git status --porcelain`.
- The failure names one of those files: **ours**. Fix it.
- It names a file the branch never touched: ask whether this change could still
  reach it — a renamed or deleted export, a changed type or prop, a locale key that
  moved, a mock that no longer matches. It could: **ours**. It couldn't:
  **pre-existing** — report it, don't fix it, and say it is worth telling whoever
  pushed it.
- Really unsure: re-run that one check on a clean worktree of the base
  (`git worktree add`), and say in the output that this cost a fresh install.

**A failure that doesn't reproduce is a third answer, not a pass.** Re-running until
it goes green is how a suite stops meaning anything, so don't: send a
**flaky-test-hunter** with the test and the error. It measures the rate before it
touches anything, names the class — shared state, order, time, race, randomness —
fixes the cause, and reports the rate after. Retries, longer timeouts,
`waitForTimeout`, skips and loosened assertions are banned, and if the only honest
fix is one of those it comes back and says so. When the race turns out to be the
app's rather than the test's, that is a bug at the same rate for users, and it goes
to `/regress`.

## 4. Fix, or stop

Fix what is ours at the cause. Then re-run the check that failed, and the ones
after it in the order above.

**Never silence a check to get green.** Not with a new `@ts-expect-error`, an added
`eslint-disable`, an `as any`, a `.skip` or `.only`, a widened timeout, a deleted
assertion, a lowered threshold, or `--no-verify` on the commit. A green gate that
was argued into passing is worse than a red one, because the next person believes
it.

The only exception is a directive the repo already uses for the same reason in the
same kind of place. Use it then, and say in the output that you did.

The failure turns out to be the app doing something a ticket forbids rather than a
mistake in the change: stop, name it, and offer `/repro`.

## Output

One line, then the table:

```text
🚦 Gate · 4 checks · 🔴 1 red
```

| Check | Result | Notes |
| --- | --- | --- |
| Types | 🟢 | — |
| Lint | 🟢 | 2 warnings, none new |
| Unit tests | 🔴 | 1 failing · `usePriceRange` · ours |
| Build | ⏭️ | not run: tests are red |

🟢 passed, 🔴 failed, ⬜ not configured in this repo, ⏭️ not run.

Under the table, give each 🔴 the first real error with its file and line, whether
it is ours or pre-existing, and what you changed if you fixed it.

End with one bold line, fresh each time, such as
**🚦 All four green. Push it.** or
**🔴 Held at the gate: one test, and it's ours. Fix that before the PR.**
