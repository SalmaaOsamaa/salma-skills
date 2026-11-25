---
name: kickoff
description: Start a ticket the right way — read it and its parent, take it, move it to In Development, pull the latest staging, make the branch with branch-name, and map out what "done" means, where to start in the code and what to ask before coding. The opening of the quest that /done finishes.
disable-model-invocation: true
argument-hint: "<ticket ID>"
---

# Kickoff

Turn a ticket into a clear start: a fresh branch, a moved ticket and a map of the
work.

## Quest board

Show the run as a quest, in the session only. Never put emoji in Jira or git.

```text
🗺️ /kickoff · GG-822 · 6 stages to clear
```

After each stage, one progress line:

```text
🟩🟩🟨⬜⬜⬜  3/6 🌱 Planting the branch…
```

🟩 cleared, 🟨 in progress, ⬜ to do, ⏭️ skipped, 🟥 stopped.

| # | Stage | Cleared |
| --- | --- | --- |
| 1 | 📜 Ticket | Ticket read |
| 2 | 🧹 Clean start | Staging pulled |
| 3 | 🌱 Branch | Branch planted |
| 4 | 🎫 Jira | Dev started |
| 5 | 🧭 Map | Map drawn |
| 6 | 🎨 Match | Screen matched, or ⏭️ nothing built yet |

Stage 6 is ⏭️ on a fresh branch, which is most runs: there is no screen to compare
until something renders. It earns its place on the board anyway, because a branch
picked back up mid-work is exactly when nobody remembers to check the design.

## 1. Ticket

- The key comes from `$ARGUMENTS`. None given: ask for it.
- Read it with the Atlassian MCP `getJiraIssue`, cloudId `gathern.atlassian.net`,
  view `evidence`: summary, type, priority, status, assignee, sprint, description,
  the Acceptance Criteria field, parent and links.
- A sub-task: read its parent too, for the bigger picture.
- The Acceptance Criteria field is empty or still the template ("Given:
  Precondition…"): take the criteria from the description's own Acceptance
  Criteria section, or from the parent.
- Note the description's **Out of Scope**, related stories, design links and
  platforms. Only Mobile Web and Desktop Web apply to this repo.

## 2. Clean start

- Uncommitted changes: stop and ask whether to commit, stash or carry them over.
  Never drop them.
- A branch for this ticket exists already (`git branch -a --list "*<KEY>*"`):
  switch to it, pull, and skip stage 3.
- Otherwise `git fetch origin`, `git switch staging`, `git pull --ff-only`. A
  production fix starts from `main` instead.
- Which of those two happened decides stage 6. A branch that already exists with
  commits on it may already render the screen; a branch planted at stage 3 cannot.

## 3. Branch

Run the **branch-name** skill with the ticket key and summary, then
`git switch -c <name>`. Type from the ticket: Story, Task or Sub-task is `feature`,
Bug is `fix` (`hotfix` only when the user says it's a production issue),
Improvement is `enhancement`. Don't push. `/done` does that.

## 4. Jira

- Unassigned: ask whether to take it. Yes: assign it to the user (their account
  from `atlassianUserInfo`) with `editJiraIssue`.
- Assigned to someone else: say so and ask before going on.
- In **To Do**: move it to **In Development** with the transition that leads there
  (today it is called "Dev Started"), found with `listJiraIssueTransitions` through
  `executeRead`, then `transitionJiraIssue`.
- Already past To Do: leave the status alone and say where it is.

## 5. Map

**The first three reads don't depend on each other.** Send the code search, the
git-archaeologist and the figma-digester call in the same message so they run
concurrently instead of one after another — nothing below reads any of their
outputs until `/sharpen`, and `/sharpen` only needs the design digest. Running
them one at a time is pure wall-clock lost for no reason.

- **Where the work lives**: search the code for the ticket's nouns: routes,
  component names, flag names, API endpoints. Read the closest files enough to say
  what each one does. For a wide search, use a fresh Explore agent and keep only
  its conclusion.
- **What came before**: PRs for the parent and related tickets
  (`gh search prs <KEY> --repo <owner>/<repo>`), and notes in `docs/` or `plans/`
  that name them. Where the ticket asks you to change something that already exists
  and looks odd, send a **git-archaeologist** with the question rather than reading
  the history yourself. It comes back with the commit, the PR and the ticket behind
  each line, every conclusion labelled documented, inferred or unknown — and, when
  there is one, the thing this repo is best at hiding: the attempt that was already
  made and reverted. "This was tried in March and reverted in April" belongs on the
  card before anybody writes the same code again.
- **What the design says**: run the **figma-digester** skill at **levels 1 and 2**
  with the ticket's Figma link. Level 1 banks the frame table, the states nobody
  drew and the frames that contradict a criterion; level 2 banks the tokens, the
  components, the copy, the test ids the markup owes and a match recipe per frame —
  the route, the viewport, the locale and the steps that put the app into that
  state. All of it lands in `.claude/ledger/<KEY>/design.md`, the file `/sharpen`,
  the build, `/write-tests` and stage 6 then read instead of each reopening Figma
  and reading the design three different ways. Level 2 belongs here rather than
  later for two reasons: the test ids have to exist before the markup is written,
  the way `CLAUDE.md` asks, and the recipes are what let stage 6 run on any day
  after this one without reading the design again. No design link on the ticket:
  say so, because that is the first thing to ask for.
- **What to ask**: run the **sharpen** skill. It goes back over the ticket and the
  design for the questions whose answer would change the code, splits them into the
  ones that block and the ones you can build on as a stated assumption, and brings
  the blocking ones to you in one dialog rather than to the ticket. Its two lists
  are the last two blocks of the card below.
- **How it gets built**: run the **shape** skill. A map says where the work lives;
  it does not say how the work is done, and that half is where the bugs get decided
  — where each piece of state lives, what the second click does, which component
  owns the error. A staff-engineer agent reads the digest and the repo's nearest
  existing screen of the same kind, lands those decisions with the alternative each
  one rules out, pulls the best-practice headlines for this kind of feature, and
  cuts the work into six to ten tasks in an order that keeps nobody blocked. It
  banks the long form in `.claude/ledger/<KEY>/shape.md` and gives this card its
  build order. Skip it only on a ticket with no build in it.
- **Where the work will report**: open `.claude/ledger/<KEY>.md` with what this card
  already knows — the branch, the done-when list as the plan, and `/sharpen`'s
  assumptions seeded under `open`. Everything `/prove` and `/done` learn gets
  appended there, so the ticket's own reasoning outlives this session instead of
  being retold from memory in the next one. The **ledger** skill has the format.

## 6. Match

Only when there is already a screen to compare. Decide it from stage 2, not from
hope:

- the branch was planted at stage 3, or `git diff staging...HEAD --stat` shows no
  UI files — **⏭️**, one line: the recipes are banked and the command that uses
  them. Nothing to compare is the normal state of a kickoff.
- the branch already existed and its commits touch the screen's own files — run it.
- no design, or no Playwright MCP, or the app isn't running — **⏭️** with which one,
  and ask for the dev URL once if that is the only thing missing.

Running it means the **figma-digester** skill at level 3, which is the loop: a
**screen-walker** puts the app into one frame's state and screenshots it at that
frame's viewport and locale, a fresh **screen-matcher** judges that screenshot
against the drawn frame without ever seeing the code, the measurable differences it
proves get fixed, and the frame goes round again until a fresh pair of eyes says it
matches. Level 3 owns the rules — what may be fixed between rounds, and the six
ways the loop stops. Don't re-litigate them here.

Two things stay true at kickoff specifically:

- **The work is in the agents.** The walking and the judging happen in their own
  agents, and only the verdict per frame comes back to this run. A kickoff that
  fills its window with screenshots has lost the map it exists to draw.
- **A structural difference is a question, not an edit.** The map isn't drawn yet
  and nobody has agreed what this screen is made of, so a `structure` row goes on
  the card under **Ask before coding** with its two screenshot paths, next to
  `/sharpen`'s questions. It is the same kind of thing: something only a person can
  settle.

## Final card

```markdown
### 🗺️ Quest accepted · GG-822

| | | |
| --- | --- | --- |
| 🎫 | Ticket | 3.5 — Viewport & Navigation Continuity · Story · P2 |
| 🌱 | Branch | `feature/GG-822/keep-map-view-while-browsing` |
| 📍 | Status | To Do → In Development |
| 🎨 | Design | [Figma](<link>) · 9 frames · 2 states nobody drew · 9 recipes |
| 🔍 | Match | ⏭️ nothing built yet — `/figma-digester GG-822 3` once it renders |
| 🧱 | Plan | a list · a move · 7 tasks · 1 → 2 → (3,4,5) → 6 → 7 |

**🎯 Done when**
- [ ] AC1 — the map keeps its view when the list opens or closes

**🧭 Start here**

| File | Why |
| --- | --- |

**🚫 Not this ticket**
- …

**❓ Ask before coding**
- …

**🤔 Building on**
- …
```

Under **Ask before coding**, only what blocks the work — with the answer beside it
when you gave one, and whose answer it is when you didn't. None of it goes on the
ticket. Under **Building on**, the assumptions the code will carry until someone
answers — each one a sentence, so the PR description can quote it later.

The **Match** row is the one that changes shape. ⏭️ carries the command, so the
loop is one line away the day the screen first renders; a run that did the loop
puts the verdict there instead — `7 🎯 · 1 🛑 price above the title · 12 rounds` —
and the 🛑 frames repeat under **Ask before coding** with their screenshot paths.

Then name the rest of the quest in one line, so the next two commands aren't
remembered from nowhere: build it, `/prove` it, `/done` ships it.

End with one bold line, fresh each time, such as
**🗺️ Map's drawn. Go build — /prove is the next stop, /done waits at the finish
line.**
or, on a branch that already had the screen on it,
**🗺️ Map's drawn and seven frames already match the design. One needs you.**
