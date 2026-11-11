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
🗺️ /kickoff · GG-822 · 5 stages to clear
```

After each stage, one progress line:

```text
🟩🟩🟨⬜⬜  3/5 🌱 Planting the branch…
```

🟩 cleared, 🟨 in progress, ⬜ to do, ⏭️ skipped, 🟥 stopped.

| # | Stage | Cleared |
| --- | --- | --- |
| 1 | 📜 Ticket | Ticket read |
| 2 | 🧹 Clean start | Staging pulled |
| 3 | 🌱 Branch | Branch planted |
| 4 | 🎫 Jira | Dev started |
| 5 | 🧭 Map | Map drawn |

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

- **Where the work lives**: search the code for the ticket's nouns: routes,
  component names, flag names, API endpoints. Read the closest files enough to say
  what each one does. For a wide search, use a fresh Explore agent and keep only
  its conclusion.
- **What came before**: PRs for the parent and related tickets
  (`gh search prs <KEY> --repo <owner>/<repo>`), and notes in `docs/` or `plans/`
  that name them.
- **What the design says**: run the **figma-digester** skill at level 1 with the
  ticket's Figma link. It banks the frame table, the states nobody drew and the
  frames that contradict a criterion to `.claude/ledger/<KEY>/design.md` — the file
  `/sharpen`, the build and `/write-tests` then read instead of each reopening
  Figma and reading the design three different ways. No design link on the ticket:
  say so, because that is the first thing to ask for.
- **What to ask**: run the **sharpen** skill. It goes back over the ticket and the
  design for the questions whose answer would change the code, splits them into the
  ones that block and the ones you can build on as a stated assumption, and offers
  to post the blocking ones on the ticket. Its two lists are the last two blocks of
  the card below.
- **Where the work will report**: open `.claude/ledger/<KEY>.md` with what this card
  already knows — the branch, the done-when list as the plan, and `/sharpen`'s
  assumptions seeded under `open`. Everything `/prove` and `/done` learn gets
  appended there, so the ticket's own reasoning outlives this session instead of
  being retold from memory in the next one. The **ledger** skill has the format.

## Final card

```markdown
### 🗺️ Quest accepted · GG-822

| | | |
| --- | --- | --- |
| 🎫 | Ticket | 3.5 — Viewport & Navigation Continuity · Story · P2 |
| 🌱 | Branch | `feature/GG-822/keep-map-view-while-browsing` |
| 📍 | Status | To Do → In Development |
| 🎨 | Design | [Figma](<link>) · 9 frames · 2 states nobody drew |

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

Under **Ask before coding**, only what blocks the work, and whether it was posted on
the ticket. Under **Building on**, the assumptions the code will carry until someone
answers — each one a sentence, so the PR description can quote it later.

Then name the rest of the quest in one line, so the next two commands aren't
remembered from nowhere: build it, `/prove` it, `/done` ships it.

End with one bold line, fresh each time, such as
**🗺️ Map's drawn. Go build — /prove is the next stop, /done waits at the finish
line.**
