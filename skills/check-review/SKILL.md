---
name: check-review
description: Go through the unresolved review comments on the user's PR and judge each one against the app, the page, the component, the Jira ticket (or the PR itself when there is none) and the project's technical decisions. Fix the real ones, decline the rest, then reply to every thread in two lines and resolve it. Use when the user asks to handle, address, go through or fix the review comments on their PR.
argument-hint: "[PR number or URL]"
---

# Check review

Check every unresolved review comment, fix the real ones, decline the rest, reply
and resolve.

## 1. Get the PR and its threads

1. `gh pr view [<pr>] --json number,url,title,body,headRefName` — with no PR
   given, this is the PR for the current branch.
2. The local branch must be the PR's branch, up to date, with no uncommitted
   changes. If not, say so and stop.
3. List the unresolved threads with all their comments:

   ```bash
   gh api graphql -f owner=<owner> -f repo=<repo> -F number=<number> -f query='query($owner:String!,$repo:String!,$number:Int!){repository(owner:$owner,name:$repo){pullRequest(number:$number){reviewThreads(first:100){nodes{id isResolved isOutdated path line comments(first:20){nodes{author{login} body}}}}}}}' --jq '.data.repository.pullRequest.reviewThreads.nodes[] | select(.isResolved | not)'
   ```

4. None left: say so and stop.

## 2. Build the context

Read all of this before judging any comment:

- **The ticket**: find the key in the branch name, the PR title, or a
  `gathern.atlassian.net/browse/<KEY>` link in the PR body. Read it with the
  Atlassian MCP `getJiraIssue`, cloudId `gathern.atlassian.net`: summary,
  description, acceptance criteria. No ticket: the PR title and body are the spec.
- **The PR**: `gh pr diff` — what it changes and why.
- **The project's decisions**: `CLAUDE.md`, `AGENTS.md`, the README, `docs/` and any
  architecture or decision notes, the lint and TypeScript config, and the folder
  structure. These win over a reviewer's general advice.
- **Where the comment points**: the whole file, its callers, the page it shows up
  on and what users see there, and helpers that already do the same job.

## 3. Judge each comment

A comment is real when all of these hold:

- The problem really happens. Trace the real values through the types and the API
  instead of stopping at "this could be undefined".
- It matters for this ticket, for users, or for the health of the code.
- A fix fits the project's decisions and patterns.

Decline it when:

- It rests on a wrong assumption, such as a rule that is off for the whole repo or
  a value that can't be missing.
- It goes against the ticket, a product decision or the project's architecture.
- It is out of scope for this ticket. Say where it belongs.
- It is a matter of taste the project doesn't follow.

Bot reviewers such as gemini-code-assist don't know the context, so check their
claims hardest. For an outdated thread, check whether the current code still has
the problem.

## 4. Fix the real ones

- Make the smallest fix that solves it, in the project's style, reusing the helpers
  that already exist.
- Run the project's lint, type check and the tests near the change. Fix what fails.
  Never push a failing build.
- Commit each fix on its own, with a message in the commit-message skill's format,
  so each reply can name its commit.

## 5. Check with the user once

Before anything leaves the machine, show one table: the thread (`path:line` and a
few words of the comment), the verdict (Fix or Decline), the reason in one line,
and the reply. Wait for the go-ahead and apply any changes the user asks for.

## 6. Push, reply, resolve

1. `git push` to the PR branch. Never force-push.
2. For each thread, post the reply, then resolve the thread once the reply is up:

   ```bash
   gh api graphql -f thread=<thread id> -f body='<reply>' -f query='mutation($thread:ID!,$body:String!){addPullRequestReviewThreadReply(input:{pullRequestReviewThreadId:$thread,body:$body}){comment{url}}}'
   gh api graphql -f thread=<thread id> -f query='mutation($thread:ID!){resolveReviewThread(input:{threadId:$thread}){thread{isResolved}}}'
   ```

## Reply format

The same as the review-reply skill, always two lines — what was done, then why it
matters:

```text
Fixed in <sha> — <what changed, in plain words>.
<what it means for users, or for the code>
```

```text
Keeping it as is — <what stays and the short reason>.
<the reason behind it>
```

- Drop the second line when one line says it all.
- Give the product reason when there is one, the technical reason when that is the
  real one.
- Simple English. Start with what was done: no thanks, praise, apologies, emoji or
  mention of AI.

## Output

End with one line per thread, `path:line — Fixed in <sha>` or `path:line —
Declined`, then the PR link.

## Azure DevOps

Work from the comments the user pastes. Do steps 2 to 5, push only when the user
says so, and show the replies for them to post and resolve.
