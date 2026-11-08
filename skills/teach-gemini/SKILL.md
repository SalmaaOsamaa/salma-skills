---
name: teach-gemini
description: Teach the Gemini Code Assist bot to stop repeating comments the team keeps declining. Mines Gemini's review threads on recent PRs, finds the patterns people pushed back on, drafts the repo's `.gemini/styleguide.md` with the reason for each rule, and opens a PR for the team. Use when the user asks to teach Gemini, cut Gemini's noise, or write a Gemini style guide.
---

# Teach Gemini

Turn the comments the team keeps declining into rules Gemini reads before every
review.

## 1. Read what's there

- The repo: `gh repo view --json nameWithOwner`.
- The current `.gemini/styleguide.md` and `.gemini/config.yaml` on `staging`, if
  any: `gh api "repos/<owner>/<repo>/contents/.gemini/styleguide.md?ref=staging" --jq .content | base64 -d`.
  Keep every rule already there.
- The project's written decisions: `CLAUDE.md`, `AGENTS.md`, `docs/`, the lint
  config (rules switched off), `tsconfig`, and the versions pinned in
  `package.json`.

## 2. Mine the threads

Gemini's threads on the last 50 PRs that someone replied to:

```bash
gh api graphql -f q='repo:<owner>/<repo> is:pr sort:updated-desc' -f query='query($q:String!){search(query:$q,type:ISSUE,first:50){nodes{... on PullRequest{number reviewThreads(first:50){nodes{path comments(first:5){nodes{author{login} body}}}}}}}}' --jq '[.data.search.nodes[] | .number as $n | .reviewThreads.nodes[] | select(.comments.nodes[0].author.login == "gemini-code-assist") | {pr: $n, path, gemini: .comments.nodes[0].body, replies: [.comments.nodes[1:][] | select(.author.login != "gemini-code-assist") | .body]} | select(.replies | length > 0)]'
```

Sort each thread by its reply:

- **Declined**: the reply says Gemini was wrong or the change isn't needed. This is
  the evidence.
- **Fixed**: Gemini was right. Never write a rule against it.
- **Out of scope**: the code left the PR or belongs elsewhere. Ignore it.

Threads without a reply say nothing either way. Skip them.

## 3. Find the patterns

- Group declined threads by why they were declined, not by file.
- A rule needs two or more declines, or one decline backed by a written project
  decision such as the lint config. One-offs are not rules.
- Every rule says why: "Don't suggest ESLint disables for missing hook
  dependencies: `react-hooks/exhaustive-deps` is off for the whole repo."
- Never write a rule that would hide the kind of bug Gemini caught in a **Fixed**
  thread.

## 4. Draft the style guide

```markdown
# Gemini review guide

## Don't flag
- <what not to suggest>: <why>.

## Check before flagging
- <claim to verify first>: <why>.

## Project conventions
- <convention>: <why>.
```

- Short, plain sentences. Gemini reads the file as extra review instructions.
- Merge with the existing file and never drop a rule.
- Leave `.gemini/config.yaml` alone unless the user asks.

## 5. Show the lesson plan

Show one line, then one table, then the full draft:

```text
🎓 Gemini lesson plan · 3 rules from 7 declined comments
```

| Rule | Declines | Seen on |
| --- | --- | --- |

Wait for the go-ahead and apply any changes the user asks for.

## 6. Open the PR

This changes how Gemini reviews for the whole team, so it goes through a PR, never
a direct push.

1. Make the branch with the **branch-name** skill, type `enhancement`.
2. Write the file, commit with the **commit-message** skill, and push.
3. `gh pr create --base staging`, filling the repo's PR template. List each rule
   with links to the PRs that taught it. No mention of AI or tools.

End with one bold line, fresh each time, such as
**🎓 Class dismissed. Once this merges, Gemini stops repeating these.**
