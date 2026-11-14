---
name: shape
description: Decide how a feature gets built before any of it is — name what kind of feature it is, land the nine decisions everything else follows from, pull the headlines that apply to that kind, and cut the work into small tasks in the order that keeps nobody blocked. A staff front-end engineer in an agent, reading the repo's own prior art rather than general advice. Writes no code. Use when the user asks how to build something, for a plan, an approach, an architecture, a breakdown, subtasks, or the practices for a feature of this kind.
argument-hint: "<ticket key> [a kind, like form or flow]"
---

# Shape

A feature's bugs are mostly decided before it is written — in where the state lives,
in what the second click does, in which component owns the error. By the time the
code exists those decisions are load-bearing and nobody remembers making them.

This skill makes them on purpose, in one pass, and writes them down: what kind of
feature this is, the nine decisions it turns on, what good looks like for a feature
of that kind, and the tasks in the order that gets built without anybody waiting.

**It writes no code and it never writes to Jira.** It ends with a plan in the
session, a file in the ledger, and any blocking question in the user's hands.

It sits between `/sharpen`, which finds what nobody has decided, and the build.
`/kickoff` stage 5 calls it as the last half of the map.

## 1. The requirement

- The key comes from `$ARGUMENTS` or the current branch. None: ask for it.
- Read the ticket with the Atlassian MCP `getJiraIssue`, cloudId
  `gathern.atlassian.net`, view `evidence` — summary, type, description, the
  Acceptance Criteria field, parent, links and comments. A sub-task: read the
  parent, because the shape is usually the parent's.
- **Read what the ticket's own run has already banked**, and do not re-derive it:
  `.claude/ledger/<KEY>.md` for the plan and the decisions, and
  `.claude/ledger/<KEY>/design.md` for the frames, the states nobody drew, the
  tokens, the components and the test ids the markup owes. No digest: run
  **figma-digester** at levels 1 and 2 first. Reading Figma twice, two different
  ways, is how two parts of one feature end up disagreeing.
- `/sharpen` has not run and the criteria have holes in them: run it first. A plan
  built on a guess hides the guess inside a task, which is the one place nobody
  will look for it.

## 2. The kind

Say out loud what kind of feature this is, from the table at the top of
`~/.claude/skills/shape/practices.md`: a list, a form, a write that costs, a flow,
a layer, a map, an upload, a gate, a live thing, a move.

Most features are two or three at once, and the kinds are what the rest of the run
hangs on — they decide which headlines apply, which decisions are sharp, and where
the seams are. A kind named in `$ARGUMENTS` is the user telling you one of them;
find the others yourself rather than taking it as the whole answer.

## 3. The plan

Run one **staff-engineer** agent. It reads the rules, the repo's nearest existing
screen of the same kind, one PR that built something like it, and the digest — then
lands the nine decisions, pulls the headlines and cuts the tasks.

The brief it needs, because it sees none of this window:

- the ticket key, its summary, and the acceptance criteria **as text**;
- the kinds from stage 2, and why you named them;
- the paths: `.claude/ledger/<KEY>/design.md`, `.claude/ledger/<KEY>.md`, and the
  file to write — `.claude/ledger/<KEY>/shape.md`;
- the repo and the nouns worth grepping for — routes, components, endpoints, flags;
- the stated assumptions `/sharpen` left open, so it builds on them rather than
  re-asking;
- what is already built, if the branch has commits: `git diff staging...HEAD --stat`.

One agent, not three. The nine decisions interlock — where the state lives decides
what the mutation invalidates, which decides who owns the error — and three agents
holding one third of that each will hand back three plans that contradict.

A ticket that genuinely covers two surfaces with little between them is the one
exception: one agent per surface, each told what the other owns, and you reconcile
the two task lists into one order.

**Two reads go with it, in parallel, where they apply.**

- **contract-scout**, whenever a decision depends on what an endpoint returns. It
  checks the real response against the types and against what the plan assumes — a
  field that is nullable in practice, a number sent as a string, a total nobody
  returns, a filter parameter that does not exist. Decision 5 is usually a guess
  until it runs, and three of the tasks hang off that guess.
- **analytics-scout**, whenever the feature has anything worth counting. It crosses
  the events this kind of feature owes against what the code fires and what the
  Amplitude taxonomy already has, so the events land in the tasks instead of in a
  follow-up ticket a quarter later. It proposes and never writes to Amplitude.

Both come back in twenty lines and both can stop a task cold, which is why they run
here and not after the build.

## 4. Check it before you show it

The agent's plan is a proposal, and an unchecked plan is worse than none because
everything downstream treats it as settled.

- **Every path it named must exist.** Open each one. A prior-art file that isn't
  there means the pattern it copied is imagined — drop that part and say so.
- **Every decision must have a ruled-out half.** One that doesn't is an opinion
  wearing a decision's clothes; send it back or decide it yourself, in a sentence.
- **Every task must have done-when that somebody else could check.** "Implement the
  filters" is not a task.
- **Anything new it introduced** — a library, a pattern, a folder, a rename — comes
  out of the tasks and goes into the questions. The ticket did not ask for it.
- **Nothing in the plan may contradict `CLAUDE.md`**: no comments in the code it
  describes, test ids in the same task as the markup, both directions in that same
  task, logical properties only.
- **Nothing in the plan changes the design.** Not a layout, not an interaction, not
  a component swapped for a better one, not a headline that would have the screen
  drawn differently — that headline comes off the list with the frame as its reason.
  A state the design doesn't have is a question, never a task that invents it.

## 5. The questions

Whatever the plan could not decide goes to the user, in the session, in **one
`AskUserQuestion`** with the options you would actually build. Never to Jira, never
as a draft of a Jira comment — the user decides what reaches the ticket.

Four questions per call: past four, rank by how much the answer changes the build,
ask those four, take the sensible default on the rest and list them as assumptions.
Nobody at the keyboard: take the default on all of them, write each one down as an
assumption with what it would cost to be wrong, and leave the list.

## 6. Bank it

The long form stays in `.claude/ledger/<KEY>/shape.md` — the agent wrote it there.
Append the short form to the ticket's own ledger at `.claude/ledger/<KEY>.md`, in
the **ledger** skill's format:

```markdown
## 🧱 shape

- kinds: a list · a move
- prior art: src/features/search/SearchResults.tsx
- decisions: 9 landed, 2 answered by the user, 0 open
- tasks: 7 · build order 1 → 2 → (3,4,5) → 6 → 7
- headlines: 21 apply, 9 ruled out — the full list is in GG-822/shape.md
- not this ticket: the date-picker duplication, the search endpoint's missing total
```

The decisions are the half that matters later. A reviewer asking why the viewport
moved into the URL gets the sentence and the ruled-out alternative, four weeks on,
without anybody remembering.

## 7. Hand it on

- **To the build**: the task list, in order. One task at a time, and the test ids
  with the markup.
- **To `/write-tests`**: every headline is a scenario, and the decisions are what
  its state table is made of. The seam tasks are where pass 6's flows come from.
- **To `/hammer`**: the kinds map onto the catalogue's families — a write that costs
  owes family A, a flow owes B and E, a form owes C. Say which, so the abuse run
  starts from the plan instead of from the diff.
- **To `/selfie`**: the headlines that were ruled out, with the reason, so a cold
  reviewer does not report a decision as a finding.
- **To `/pr-description`**: the decisions and the assumptions, which is most of what
  a reviewer needs and none of what they can see in the diff.

## Output

The card, and nothing else — no plan in prose, no code.

```markdown
### 🧱 GG-822 · a list with filters, and a navigation change

| | | |
| --- | --- | --- |
| 🧩 | Kinds | a list · a move |
| 🪞 | Prior art | `src/features/search/SearchResults.tsx` — same params, same hook |
| ⚖️ | Decisions | 9 landed · 2 were yours |
| 📐 | Headlines | 21 apply · 9 ruled out |
| 🧱 | Tasks | 7 · one needs the designer |
| ⚠️ | Riskiest | the map viewport lives in two places today — task 2 deletes one |

**⚖️ The decisions**

| # | What was decided | What it rules out |
| --- | --- | --- |

**📐 What good looks like here**

| # | Headline | Becomes |
| --- | --- | --- |

**🧱 The build order**

| # | Task | Files | Test ids | Blocked on | Done when |
| --- | --- | --- | --- | --- | --- |

**🚫 Not this ticket**
- …

**❓ Ask before coding**
- …
```

In **Becomes**, name where each headline is going to be proved — `scenario`,
`flow`, `abuse A`, `review` or `manual`. A headline with nothing in that column is
a sentence nobody will ever check, and it comes off the list.

Keep the decisions to the nine and the headlines to what fits on a screen. The file
in the ledger is the long version; this card is what somebody reads before they
start typing.

End with one bold line, fresh each time, such as
**🧱 Seven tasks, in that order. Task 2 is the one that makes the other five
boring.**
or
**🧱 The plan holds except for one thing nobody has decided — that question is
yours, and it blocks task 3.**
