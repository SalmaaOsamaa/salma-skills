---
name: done
description: Ship the current work end to end — branch, commit, push, open the PR, wait for the Gemini review, tame it, wait for the Vercel preview, then comment on the Jira ticket. Built on the branch-name, commit-message, tame-review and update-ticket skills.
disable-model-invocation: true
argument-hint: "[ticket ID] [what the work does]"
---

# Done

Take the work from the working tree to a reviewed PR and an updated Jira ticket.
Run each step with the skill it names, so the output matches running that skill on
its own. Pass `$ARGUMENTS` to `branch-name` and use the same ticket ID all the way
through.

## 1. Branch

- `git branch --show-current`. On `main`, `staging` or the repo's default branch:
  run the **branch-name** skill, then `git switch -c <name>`. Uncommitted changes
  come along.
- Already on a work branch: keep it.

## 2. Commit and push

- Uncommitted changes: check `git status` first and leave out anything that looks
  like secrets, local config or build output. Ask if unsure. Stage the rest, write
  the message with the **commit-message** skill and commit with it.
- `git push -u origin <branch>`. Never force-push.
- Nothing to commit or push: carry on.

## 3. Pull request

`gh pr view` first.

- **A PR exists**: carry on to step 5. Gemini only reviews new PRs, so skip step 4.
- **No PR**: open one.
  - Base: `staging`. A `hotfix/` branch goes to `main`.
  - Title: the commit-message first line for the whole branch, with the ticket ID
    after the colon: `feat(map): GG-732 draw the map pins the search chose`.
  - Body: fill the repo's PR template (`.github/pull_request_template.md`, or the
    matching one in `.github/PULL_REQUEST_TEMPLATE/`), following
    `.github/PR_TEMPLATE_GUIDE.md` when there is one. Link the ticket as
    `https://gathern.atlassian.net/browse/<KEY>`. No mention of AI or tools.
  - `gh pr create --base <base> --title '<title>' --body-file <file>`.

## 4. Wait for the Gemini review

Only for a PR opened in step 3. Gemini reviews in one to two minutes. Run this in the
background and wait for it to finish:

```bash
for i in $(seq 1 10); do
  n=$(gh api repos/<owner>/<repo>/pulls/<number>/reviews --jq '[.[] | select(.user.login == "gemini-code-assist[bot]")] | length')
  [ "$n" -gt 0 ] && break
  sleep 30
done
echo "$n"
```

No review after five minutes: say so and carry on.

## 5. Tame the review

Run the **tame-review** skill on the PR. It checks with the user before it
pushes, replies and resolves. Nothing to answer: carry on.

## 6. Wait for the preview

Wait for the Vercel preview of the last pushed commit. Run this in the background
and wait for it to finish:

```bash
sha=$(git rev-parse HEAD)
for i in $(seq 1 20); do
  id=$(gh api "repos/<owner>/<repo>/deployments?sha=$sha&environment=Preview" --jq '.[0].id // empty')
  state=$([ -n "$id" ] && gh api "repos/<owner>/<repo>/deployments/$id/statuses" --jq '.[0].state')
  case "$state" in success|failure|error) break ;; esac
  sleep 30
done
echo "$state"
```

- `success`: carry on.
- `failure` or `error`, or still not ready after ten minutes: say so and stop
  before Jira.

## 7. Update the ticket

Run the **update-ticket** skill. No ticket ID: skip it and say so.

## Output

End with five lines:

```text
Branch: <branch>
PR: <pr-url>
Review: <n> fixed, <n> declined
Preview: <preview-url>
Jira: <posted on KEY, or skipped and why>
```
