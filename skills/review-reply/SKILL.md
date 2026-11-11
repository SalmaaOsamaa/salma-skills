---
name: review-reply
description: Write a two-line reply to each PR review comment after it was fixed or declined, on GitHub or Azure DevOps. Says what changed, or why it stays, from the product side when that is the reason. Use when the user asks to reply to review comments or wants the answer to give a reviewer.
argument-hint: "[PR number or URL, or the pasted review comment]"
---

# Review reply

Write the reply to each review comment the user handled, fixed or declined. Two
lines each — what was done, then why it matters.

## Find the comments

- A pasted comment, from any platform: use it.
- A GitHub PR, by number, URL or the current branch's PR: list the unresolved
  threads.

  ```bash
  gh api graphql -F owner=<owner> -F repo=<repo> -F number=<number> -f query='query($owner:String!,$repo:String!,$number:Int!){repository(owner:$owner,name:$repo){pullRequest(number:$number){reviewThreads(first:100){nodes{isResolved path line comments(first:1){nodes{databaseId author{login} body}}}}}}}' --jq '.data.repository.pullRequest.reviewThreads.nodes[] | select(.isResolved | not)'
  ```

- An Azure DevOps PR: work from the comments the user pasted. If there are none,
  ask them to paste the ones to answer.

## Fixed or declined

For each comment, find what was done:

- **Fixed**: the code it points at changed. Read the change with `git diff` or
  `git log -p -- <path>`, and take the short commit SHA if the fix is pushed.
- **Declined**: the code stays. Use the user's reason.
- **A question**: answer it.

If the user didn't say and the code doesn't show it, ask.

## Format

Fixed:

```text
Fixed in <sha> — <what changed, in plain words>.
<what it means for users, or for the code>
```

Declined:

```text
Keeping it as is — <what stays and the short reason>.
<the reason behind it>
```

- Always two lines: the first says what was done, the second says why it matters.
  Never one, never three. If the second line has nothing to add, it carries what the
  change means for users or for the code — not a restatement of the first.
- Give the product reason when there is one, the technical reason when that is the
  real one.
- Leave out the SHA when the fix isn't pushed yet: `Fixed — ...`
- Name code in backticks only when the reviewer needs it to follow.
- Simple English. Start with what was done: no thanks, praise, apologies, emoji or
  mention of AI.

## Output

One code block per comment, under a short heading with `path:line` and a few words
of the comment. Don't post unless the user asks. When they do on GitHub, reply in
the thread:

```bash
gh api repos/<owner>/<repo>/pulls/<number>/comments/<databaseId>/replies -f body='<reply>'
```

On Azure DevOps, the user posts it.

## Examples

```text
Fixed — the count now comes from `getExtraUnitsCount`, which already handles a missing `total_units`.
So the map never shows "+NaN" or a negative count on a pin.
```

```text
Keeping it as is — `react-hooks/exhaustive-deps` is off for the whole repo in `.eslintrc`.
A disable comment here would have nothing to turn off.
```
