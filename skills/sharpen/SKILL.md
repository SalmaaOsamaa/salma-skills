---
name: sharpen
description: Find the holes in a ticket before any code is written — the questions whose answer would change what you build — split them into the ones that block and the ones you can assume, and put the blocking ones to the user. Use when the user asks what's unclear or missing in a ticket, what to ask before coding, or to sharpen the acceptance criteria.
argument-hint: "<ticket key> [Figma URL]"
---

# Sharpen

Most of what comes back from QA as a bug was a question nobody asked.

A ticket says what should happen when everything goes right. The code has to decide
what happens the rest of the time, and whoever writes it decides by guessing. This
skill finds those guesses while they are still cheap, and brings the ones that matter
back to the user as questions.

**This skill changes no code, and it never writes to Jira.** It reads the ticket and
ends with questions in the session and stated assumptions.

## 1. The ticket

- The key comes from `$ARGUMENTS` or the current branch. None: ask for it.
- Read it with the Atlassian MCP `getJiraIssue`, cloudId `gathern.atlassian.net`,
  view `evidence`: summary, type, description, the Acceptance Criteria field,
  parent, links, comments and attachments.
- Read the comments. Half the answers are already there, and a question that was
  answered in a comment must not be asked again.
- The Acceptance Criteria field is empty or still the template ("Given:
  Precondition…"): take the criteria from the description's own Acceptance Criteria
  section, or from the parent.
- Note **Out of Scope** and the platforms. Only Mobile Web and Desktop Web apply to
  this repo.

## 2. The design

The Figma link from the Design field, the description, or `$ARGUMENTS`. None, or the
Figma MCP isn't connected: say so and work from the ticket — and say that every
state question below is then unanswered rather than fine.

Read the digest at `.claude/ledger/<KEY>/design.md` if it is there. No digest: run
the **figma-digester** skill at level 1, which banks the frame table rather than
leaving the design read in this window.

Each frame is a state the code has to handle. A state with no frame and no criterion
is a hole, and that is most of what this skill finds — the digest's own list of
undesigned states and contradictions is the first half of stage 3, already done.

## 3. Find the holes

Go through these against the criteria and the frames. Each row is a question only
when the ticket and the design both leave it open.

| The hole | The question |
| --- | --- |
| A list, a count or a search with no empty frame | What shows when there is nothing — copy, and is there an action |
| No error frame, and a request that can fail | What the guest sees when it fails, and can they retry |
| No loading frame on something slow | Skeleton, spinner or the old content, while it loads |
| A number with no bound: "nearby", "recent", "top" | How many, within what distance, over what period |
| Copy in one language only | The other language's wording, from whoever owns the copy |
| A design frame that contradicts a criterion | Which one wins — never pick one yourself |
| Desktop frames only, and the platform says Mobile Web | What mobile shows where the layout can't hold it |
| "Same as X" or "like the old one" | Where X's behaviour is written down, because "same" never survives contact |
| A signed-in action with no guest frame | What a guest sees — sign-in prompt, hidden, or disabled |
| Data the API doesn't return yet | Which endpoint, does it exist, and who is building it |
| A criterion you cannot fail: "fast", "smooth", "clear" | The version with a number in it, or drop it from the criteria |
| Nothing under Out of Scope | What this ticket explicitly does not include |
| A parent or linked story covering the same surface | Which of the two owns the behaviour where they meet |
| A permission, a role or a flag mentioned once | Both sides of it, and which is the default today |

Then the one that matters most in this app: for every criterion, ask what happens in
Arabic, right to left, on a 390-wide screen, on a hard refresh. When the ticket and
the design answer none of those, that is one question, not four.

## 4. Blocking, or assumed

Not every hole is worth stopping for. Sort each one:

- **Blocking** — you cannot write the code without the answer, or writing it the
  wrong way means throwing the work away. Missing copy for a whole screen, a
  contradiction between design and criteria, an endpoint that may not exist.
- **Assumed** — there is an obvious reasonable answer and being wrong costs a small
  edit. Write the assumption down as a sentence, build on it, and let the answer
  arrive while the code does.

Be strict about this split. Six blocking questions stops a ticket for a day; one
does not. Most holes are assumptions, and a stated assumption that turns out wrong
is a normal day — an unstated one is the bug.

## 5. Ask them

**The blocking questions go to the user, in the session. Never to Jira.** Don't
comment on the ticket, don't offer to, and don't draft a comment for one — the user
decides what reaches the ticket, and does it themselves.

- One `AskUserQuestion` for the whole batch. It takes four questions per call, so
  past four, rank by how much the answer changes: ask those four, take the obvious
  answer on the rest and move them down to the assumed list.
- Each question answerable in a sentence: not "what about the empty state" but
  "with no saved properties, does the tab show the empty frame or hide itself".
  Give the options you'd actually build, so the answer is a click.
- No preamble and no restating of the ticket. The user has read it.
- Name who owns the answer when it isn't the user's to give — the reporter, or the
  designer for a frame — so they know who to go and ask.
- An answered question is settled: it goes under `decided` in the ledger with the
  date, so no later stage asks it again.
- "I don't know yet" keeps it blocking. It stays in the output as a question with
  its owner, for the user to carry to Jira or Slack as they see fit.

## 6. Hand it on

- To `/kickoff`: the blocking questions are its **Ask before coding** list, and the
  assumptions belong in the map.
- To `/shape`: the answers and the assumptions are what the plan is built on, and it
  runs next. A hole that reaches the build as a task instead of a question is a hole
  nobody will look for again.
- To the PR later: every assumption that was never answered goes in the PR
  description, so the reviewer sees the decision rather than discovering it.
- To `/write-tests`: every answer becomes a scenario, and every assumption becomes
  a test that pins the behaviour you chose.

## Output

One line, then the two lists:

```text
🔎 GG-822 · 3 blocking · 5 assumed · 1 contradiction
```

**🛑 Blocking**

| # | Question | Who answers | Answer |
| --- | --- | --- | --- |

**🤔 Assumed**

| Assumption | If it's wrong |
| --- | --- |

Give the contradiction its own line with both sides — the criterion as worded and
the frame that disagrees, with its node link — because that one is not a question,
it is a decision somebody has to make.

Then the ticket link, and the still-open questions as one short list the user can
take to whoever owns them — their words, not a Jira comment.

End with one bold line, fresh each time, such as
**🔎 Three questions now beats three bugs in QA. Two are yours to chase.** or
**🔎 Nothing left open — that's a rare ticket. Go build it.**
