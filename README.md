# salma-skills

My Claude Code setup — coding style and skills — so every machine works the same way.

| In this repo | What it is | Goes to |
| --- | --- | --- |
| `CLAUDE.md` | Global working agreements (coding style, no Claude credit in commits and PRs) | `~/.claude/CLAUDE.md` |
| `settings.json` | Shared settings — attribution off, and the hooks below | Merged into `~/.claude/settings.json` |
| `hooks/` | Scripts the hooks run — comments blocked, the ledger loaded, agent reports capped | `~/.claude/hooks/` |
| `skills/<name>/SKILL.md` | One folder per skill | `~/.claude/skills/<name>/` |
| `agents/<name>.md` | The role agents the skills spawn, one file each | `~/.claude/agents/` |
| `install.ps1` | The installer — copies all of the above into `~/.claude` and merges the settings keys. Runs with nothing installed yet | — |
| `for-projects/` | Drop-in files for a repo the team shares | A project repo, committed |
| `.mcp.json` | GitHub MCP server, reads the token from `GITHUB_TOKEN` | Stays in this repo |

## The ticket lifecycle

Three commands cover a ticket. Each one fires a chain of skills, so the ones that
catch bugs don't depend on anyone remembering them.

```text
/kickoff GG-822     branch-name → figma-digester → sharpen
      ↓             ticket read, branch planted, Jira moved, design digested,
      ↓             match recipes banked, map drawn
   [build it]
/figma-digester 3   the match loop — screenshot, judge, fix, round again
      ↓             the screen matches the frame, or you get asked why not
/prove              impact → i18n → write-tests → unit-tests → selfie
      ↓             blast radius, both languages, the specs, a cold read
/done               branch-name → gate → commit-message → pr-description
                    → check-review → smoke → update-ticket
                    checks green, PR up, Gemini answered, preview walked, Jira told
```

`/prove` sizes itself from the diff and skips what doesn't apply, so a copy change
doesn't pay for a four-stage run. Every skill in a chain still runs on its own when
you want just that one.

The match loop is level 3 of `figma-digester`, and `/kickoff` runs it itself when
the branch already has the screen on it — so picking a ticket back up checks the
design before anything else. On a fresh branch it banks the recipes instead and
hands you the one command.

Designs here are drawn in one direction and shipped in two. `/mirror` takes the
direction that exists and makes the other explicit — it restates every frame with
no left and no right in it, names what must never flip, and then proves the built
pair differs exactly where the rules say and nowhere else. Its `rules.md` is the
one place that says whether a chevron mirrors and a phone number doesn't, and
`/i18n`, the match loop and `CLAUDE.md` all point at it rather than each keeping a
shorter, slightly different version.

Outside the lifecycle: `/repro` → `/regress` for a bug that escaped, `/release` for
staging to main, `/rebase-prs` for conflicted PRs, `/standup` for the morning,
`/ledger` to see where a ticket stands, and `/figma-digester <KEY> 3 --design <png>`
to match a screen against a design screenshot when there's no Figma link.
`/sync` keeps the machine current.

## Where the work remembers things

A `/prove` run reads diffs, two locale files, a Figma node and a test suite. Left in
the session that's well over a hundred thousand tokens, of which maybe two thousand
are worth keeping — the 🔴 routes, the Arabic that was approved, what is still
assumed. Compaction can't tell those two apart, so it throws out both.

Three pieces keep them apart.

**The ledger** — `.claude/ledger/<KEY>.md` in the project repo, one file per ticket.
The plan, a block per stage, what was decided, what is still open. `/kickoff` opens
it, every stage appends to it, `/ledger` shows it, and `/done` reads it instead of
re-deriving the smoke list. Each stage returns fifteen lines to the session and puts
the rest in `.claude/ledger/<KEY>/<stage>.md`, which nobody reads until a question
comes up that only it answers.

**The agents** — one `agents/<role>.md` per reading job. `impact-scout` traces one
file, `copy-scout` finds the hard-coded strings, `design-scout` reads one design
frame, `design-checker` re-reads a design cold and says where the digest is wrong,
`screen-walker` puts the app into one drawn state and screenshots it,
`screen-matcher` judges that screenshot against the frame with no sight of the code,
`spec-writer` writes one spec file, `suite-runner` runs a suite and says which of
the test or the app is wrong, `cold-reviewer` reviews one dimension of a branch.
Their tools are cut to the job — a scout can't edit, and the matcher has nothing but
`Read` — and each one returns a table of at most twenty lines with `path:line`
references instead of the code. A full `/prove` is about a dozen of them. None of
their reading reaches the session, which is the point: the report is the only leak,
so the ceiling is in the agent definition.

**The cold pair** — the two agents in the match loop exist to be ignorant of each
other. The walker never sees the design, the matcher never sees the code or the
round before it, and both are spawned fresh every round. An agent that watched
itself fix the padding reports the padding fixed; one handed two pictures and
nothing else reports what the pictures say. That is the whole reason the loop
converges on the design rather than on our opinion of it.

An agent can't ask you anything — it has no dialog and you only see its report. So
it returns `blocked` with the default it took, the parent batches the whole run's
questions into as few asks as possible, and the answers go under `decided` so the
same question doesn't come back three stages later.

**The hooks** — `ledger-context.js` injects the plan, `decided` and `open` at
session start, so a new window on a branch already knows what the ticket decided.
`agent-report-ceiling.js` fails a role agent's report when it runs long and tells it
to send conclusions instead; it identifies the role from the transcript and stays out
of the way of every other agent.

## Setting up a new machine

Clone it and run the installer once. It needs nothing installed to work, which is
the whole point of it:

```powershell
gh repo clone SalmaaOsamaa/salma-skills ~/salma-skills
powershell -NoProfile -ExecutionPolicy Bypass -File ~/salma-skills/install.ps1
```

Use the path you actually cloned to — on my own machine that's
`~/Desktop/salma-skills`.

That copies the skills, the agents and the hooks, puts `CLAUDE.md` in place, and
merges this repo's `settings.json` keys one at a time, leaving the machine's own
model, theme, plugins and hooks alone. It writes a `.bak-<timestamp>` before
overwriting `CLAUDE.md` or `settings.json`, and it never deletes anything. Add
`-DryRun` to see what it would do first.

Then start a new session: hooks load at session start, and the new skills show up
under `/` on the next one.

**Everything lands in `~/.claude`, which is machine-wide.** There is nothing to run
per repo and nothing to add to a project to use the skills or the agents in it.

To update later, run `/sync` — it finds the repo, pulls, runs the same installer and
clears out what a rename left behind. `/install-agents` (agents and hooks) and
`/sync-skills` (skills and `CLAUDE.md`) are each a half of it, for when only one
half moved.

Do this on every machine I work on. Once it's done, the setup applies to every
project on that machine — no per-project setup, and nothing to add to a repo
that only I touch.

## The no-comments guard

`CLAUDE.md` tells Claude not to write code comments. `hooks/no-code-comments.js`
makes it stick: after every Edit or Write it reads the lines that were *added*
to the file and fails if any of them is a comment, so Claude has to take them
out. Directives — `eslint-disable`, `@ts-expect-error`, shebangs, licence
headers — are allowed and never flagged, and comments already in the file are
left alone.

## Team repos

`~/.claude` is mine alone. To make a repo refuse AI credit for everyone who
clones it, commit the two files in [`for-projects/`](for-projects/) into it.

## Adding a skill

1. Create `skills/<name>/SKILL.md` with `name` and `description` frontmatter.
2. Commit and push.

A skill that sweeps files gets an agent to do the sweeping: `agents/<role>.md` with
`name`, `description`, the `tools` the role actually needs and a `model`, then the
return contract — the ceiling, `path:line` instead of contents, the dump path, and
the `blocked` shape for anything it can't decide on its own.

Only `CLAUDE.md`, `settings.json`, `install.ps1`, `skills/`, `agents/`, `hooks/`, `for-projects/` and `.mcp.json` belong here. Never commit anything else from
`~/.claude` — `.credentials.json` holds the login token, and `history.jsonl`
and `projects/` hold session history.
