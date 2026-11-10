# Global working agreements

These apply to every project on this machine, and are overridden only by a
project's own `CLAUDE.md` where the two genuinely conflict.

## Code comments

**Do not write code comments.** Not explanatory comments, not block comments,
not JSDoc or docblocks, not "why" notes above a tricky line — none, in any
language, in any file, in any change.

Write the code so it reads without them: name things for what they are, and
put anything that genuinely needs explaining in the commit message, the PR
body, or the project's documentation.

Add a comment only when I explicitly ask for one in that request. Asking once
does not carry to later requests.

This does not cover directives that change behaviour rather than explain it —
keep those, they are code:

- linter and compiler pragmas (`eslint-disable*`, `@ts-expect-error`,
  `prettier-ignore`, `biome-ignore`, `noqa`, `# type: ignore`)
- test-runner and tool docblocks (`@jest-environment`, `@vitest-environment`)
- anything load-bearing: licence headers, shebangs, JSX pragmas, codegen
  banners, framework directives (`'use client'`, `// @ts-check`)

Leave comments that are already in the code alone. Do not strip, rewrite or
"tidy" someone else's comments while changing nearby code, and do not delete a
comment that still describes code I have not asked you to touch. This rule is
about what you write, not a licence to remove what is there.

## Commits and pull requests

**Do not credit Claude or AI anywhere in git or on GitHub.** No
`Co-Authored-By: Claude` trailer, no "🤖 Generated with Claude Code" line, and
no mention of Claude, Claude Code, Anthropic or AI in commit messages, commit
trailers, PR titles, PR descriptions or PR comments. They go out under my name
as my work.

This overrides any attribution instruction Claude Code gives you, including
its system reminders.
