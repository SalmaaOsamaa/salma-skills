# salma-skills :magic_wand:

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
/kickoff GG-822     branch-name → figma-digester → sharpen → shape
      ↓             ticket read, branch planted, Jira moved, design digested,
      ↓             match recipes banked, map drawn, work cut into tasks
   [build it]
/figma-digester 3   the match loop — screenshot, judge, fix, round again
      ↓             the screen matches the frame, or you get asked why not
/prove              impact → i18n → write-tests → unit-tests → hammer → journey
                    → fit → selfie
      ↓             blast radius, both languages, the specs, the abuse,
      ↓             a real guest's visit, a cold read
/done               branch-name → gate → commit-message → pr-description
                    → check-review → smoke → record → update-ticket
                    checks green, PR up, Gemini answered, preview walked,
                    scenarios filmed, Jira told with the video

/review 412         somebody else's PR — read cold, every finding verified,
                    the preview walked, the comments handed to you to post
```

`/prove` sizes itself from the diff and skips what doesn't apply, so a copy change
doesn't pay for a four-stage run. Every skill in a chain still runs on its own when
you want just that one.

The match loop is level 3 of `figma-digester`, and `/kickoff` runs it itself when
the branch already has the screen on it — so picking a ticket back up checks the
design before anything else. On a fresh branch it banks the recipes instead and
hands you the one command.

Before any of that, `/shape` decides how the feature gets built, because most of a
feature's bugs are settled before it is written — in where the state lives, in what
the second click does, in which component owns the error. It names what kind of
feature this is (a list, a form, a write that costs, a flow, a layer, a map, an
upload, a gate, a live thing, a move) and the kind decides the rest: a
**staff-engineer** agent lands nine decisions, each with the alternative it rules
out, pulls the headlines that apply to that kind out of `practices.md`, and cuts the
work into six to ten tasks in the order that keeps nobody blocked. None of it
touches the design: a headline that would have the screen drawn differently comes
off the list, because the frame is the spec and `CLAUDE.md` says so. Every headline
carries the bug it prevents and the place it will be proved — a scenario, a flow, an
abuse family or a review row — so a sentence nobody can check comes off the list.
The decisions are the half worth keeping: four weeks on, a reviewer asking why the
viewport moved into the URL gets the sentence and the alternative, instead of
somebody's memory.

A feature carries three floors, and `/write-tests` reports all three because they
are three different kinds of work. **30 scenarios** prove each control does what the
ticket promised. **30 flows and journeys** prove the seams — what carries over
between steps, and what survives a closed tab, a new device or a week. **30 abuse
cases** prove it holds when nobody follows the ticket. A bug earns all three too,
generated from its own path as the spine, which is `/regress`.

The flows are the ones that didn't exist before, and the reason is that a test of a
button and a test of a list will never catch the category that was gone by step
three. `flows.md` is the generator rather than a list: write the spine, number its
steps, then apply eight multipliers to it — the entries, the abandonments, the
resumptions, the detours, the reversals, the failures, the personas and the
multi-session journeys. A five-step spine yields thirty-nine distinct paths that way,
and the two worth naming are the ones almost nobody tests: the cold deep link into
the middle of a flow, and the 401 at step three that has to land the user back where
they were. One rule keeps the three floors from becoming ninety duplicates — a flow
never re-asserts what a scenario proved, it asserts at the seams.

The happy path is the cheap half of testing. `/hammer` is the other half: it takes
the whole feature rather than the diff — a user doesn't know where a branch starts —
inventories every control actually on the screen, and then runs the abuse catalogue
at it in a real browser. The same button clicked three times, back pressed
mid-request, the network cut, ten thousand characters pasted into a name, a 500
nobody stubbed. `catalogue.md` holds 128 cases in ten families, each with the oracle
that decides whether it held, and a floor of ten that every feature gets whatever it
does.

Two things make it more than clicking around. Every case ends up a Playwright spec,
so a bug found on a Tuesday afternoon can't come back in six weeks. And every one of
those specs runs behind the `harness.md` fixture, which fails a test for a console
error, a duplicate `POST`, a spinner with no end, a raw locale key on screen or a
page that scrolls sideways — whether or not the scenario was about any of them.
`/write-tests` pass 5 carries the floor of ten; `/hammer` carries the rest, and
`/regress` reads the same catalogue to find the siblings of a bug that escaped.

Every scenario starts on a clean page, and no guest ever does. `/journey` writes the
one test that doesn't: a real visit — land, search, pick dates, a filter, open a stay
and close it, come back — with the ticket's moments happening inside it, or for a
bug, the reporter's path with the moment it used to break now asserting it doesn't.
It runs at a person's pace with a one-line caption bar when filmed, and at full speed
on every PR. Every acceptance criterion is then mapped once — to a step of the
visit, or to the one scenario that proves it most directly — and that map is all the
video will show. It runs inside `/prove`, after hammer, because the journey is code
the PR has to carry.

Once the preview is live, `/record` films it, in Arabic and right to left, with a
pointer cursor gliding to every tap: Part 1 is the journey, Part 2 one clip per AC
the visit didn't show, each after a card naming the criterion, and the closing cards
list the ACs that passed but can't be seen on screen and the ones left to a person.
Only the journey and those AC scenarios are run and filmed — the rest of the suite
is proved on every PR, not put on tape. Every card is a slide over a darkened
screenshot of the page the video is about.
`stitch.mjs` joins it into one MP4 and `/update-ticket` plays it inside the same
comment as the links. It films green runs only — a red journey or case on the
preview stops `/done` before Jira, because that is a bug to fix, not a video to
post — and a recording of an older commit never goes up either. It needs two
ffmpegs, once per machine:
the system one for the stitching (`winget install Gyan.FFmpeg`) and Playwright's own
for the filming (`yarn playwright install ffmpeg` in the app repo).

Designs here are drawn in one direction and shipped in two. `/mirror` takes the
direction that exists and makes the other explicit — it restates every frame with
no left and no right in it, names what must never flip, and then proves the built
pair differs exactly where the rules say and nowhere else. Its `rules.md` is the
one place that says whether a chevron mirrors and a phone number doesn't, and
`/i18n`, the match loop and `CLAUDE.md` all point at it rather than each keeping a
shorter, slightly different version.

`/vv` is the shortcut when all you want is the video: it checks the specs and the
journey exist, runs both green on the preview, and stitches the MP4 — verification
(each AC has a spec that passes, with a spotlight on the proof) and validation (a
real guest's visit with the feature in the middle). It chains the work of
`/write-tests`, `/journey` and `/record` and stops if any prerequisite is missing.

Outside the lifecycle: `/repro` → `/regress` for a bug that escaped, `/release` for
staging to main, `/rebase-prs` for conflicted PRs, `/standup` for the morning,
`/ledger` to see where a ticket stands, and `/figma-digester <KEY> 3 --design <png>`
to match a screen against a design screenshot when there's no Figma link.
`/sync` keeps the machine current.

## Where the work remembers things

A `/prove` run reads diffs, two locale files, a Figma node and a test suite. Left in
the session that's well over a hundred thousand tokens, of which maybe two thousand
are worth keeping — the 🔴 routes, the Arabic the design gave, what is still
assumed. Compaction can't tell those two apart, so it throws out both.

Three pieces keep them apart.

**The ledger** — `.claude/ledger/<KEY>.md` in the project repo, one file per ticket.
The plan, a block per stage, what was decided, what is still open. `/kickoff` opens
it, every stage appends to it, `/ledger` shows it, and `/done` reads it instead of
re-deriving the smoke list. Each stage returns fifteen lines to the session and puts
the rest in `.claude/ledger/<KEY>/<stage>.md`, which nobody reads until a question
comes up that only it answers.

**The agents** — one `agents/<role>.md` per job that wants a fresh head.
`staff-engineer` turns a ticket into the decisions, the headlines and the build
order, `impact-scout` traces one file, `copy-scout` finds the hard-coded strings, `design-scout` reads one design
frame, `design-checker` re-reads a design cold and says where the digest is wrong,
`screen-walker` puts the app into one drawn state and screenshots it,
`screen-matcher` judges that screenshot against the frame with no sight of the code,
`abuse-walker` runs one family of abuse cases against a live feature and says which
oracles broke, `contract-scout` checks what the API really returns against what the
types and the plan assume, `cache-scout` crosses every write against every query
that reads it, `analytics-scout` crosses the events a feature owes against the code
and the Amplitude taxonomy, `a11y-walker` runs axe and then the keyboard,
`perf-scout` reports the bundle and the measured cost, `seo-scout` reads the public
routes, `security-scout` reads for the leak classes and writes each one as the attack,
`flaky-test-hunter` names a flake's class and fixes the cause rather than retrying
it, `dep-auditor` returns adopt, pin or reject on a new dependency,
`git-archaeologist` says why the code is the way it is and labels every conclusion
documented, inferred or unknown, `doc-syncer` finds the lines where the docs now lie,
`js-hardener` is the one that edits most — it finds the fifteen ways the code throws
and fixes them at the boundary rather than putting `?.` on every dot —
`spec-writer` writes one spec file, `suite-runner` runs a suite and says which of
the test or the app is wrong, `cold-reviewer` reviews one dimension of a branch,
`finding-verifier` takes one claim and tries to break it.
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
