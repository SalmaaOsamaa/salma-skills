---
name: done
description: Ship the current work end to end — branch, run the repo's checks, commit, push, open the PR, wait for the Gemini review, check it, wait for the Vercel preview, record the ticket's scenarios on it, then comment on the Jira ticket with the links and the video. Built on the branch-name, gate, commit-message, pr-description, check-review, record and update-ticket skills.
disable-model-invocation: true
argument-hint: "[ticket ID] [what the work does]"
---

# Done

Take the work from the working tree to a reviewed PR and an updated Jira ticket.
Run each step with the skill it names, so the output matches running that skill on
its own. Pass `$ARGUMENTS` to `branch-name` and use the same ticket ID all the way
through.

## Quest board

Show the run as a quest, in the session only. Never put emoji or badges in a
commit, the PR, a review reply or Jira.

Start with one line:

```text
🚀 /done · GG-732 · 9 stages to clear
```

After each stage, and when a wait starts, print one progress line and nothing
around it:

```text
🟩🟩🟩🟩🟨⬜⬜⬜⬜  5/9 🤖 Waiting for Gemini to read your code…
```

🟩 cleared, 🟨 in progress, ⬜ to do, ⏭️ skipped, 🟥 failed. When check-review
stops for the go-ahead, say so:
`🟩🟩🟩🟩🟩🟨⬜⬜⬜  6/9 🔍 Your move: approve the plan above`

| # | Stage | Cleared |
| --- | --- | --- |
| 1 | 🌱 Branch | Branch planted |
| 2 | 🚦 Gate | Checks green |
| 3 | 📦 Ship | Code pushed |
| 4 | 🚪 PR | PR opened |
| 5 | 🤖 Gemini | Gemini has spoken |
| 6 | 🔍 Review | Review checked |
| 7 | 🌐 Preview | Preview is live |
| 8 | 🎬 Record | Scenarios on tape |
| 9 | 🎫 Jira | Ticket updated |

Badges, when earned:

- 🚦 **Green light**: the gate passed on the first run, nothing to fix.
- 🧼 **Spotless**: the review had nothing to fix or decline.
- 🛡️ **Bouncer**: declined at least one comment.
- 🔧 **Fixer**: fixed three or more comments.
- 🆕 **Opening move**: the ticket got "This ticket is ready to be tested."
- 🔁 **Round two**: the ticket got "The required changes have been deployed…"
- 💨 **Smoke-tested**: the smoke test ran and came back clean.
- 🎬 **On tape**: the journey and every AC scenario passed on the preview, and the
  video went on the ticket.

## 1. Branch

- `git branch --show-current`. On `main`, `staging` or the repo's default branch:
  run the **branch-name** skill, then `git switch -c <name>`. Uncommitted changes
  come along.
- Already on a work branch: keep it.

## 2. Gate

Run the **gate** skill. Types, lint, unit tests and the build, before any of this
leaves the machine.

- All green: carry on.
- Red and it belongs to this change: the gate fixes what it can. Nothing left red
  gets pushed — stop the quest at this stage rather than opening a PR that Gemini
  and CI will both fail. `🟥` and the reason.
- Red but pre-existing on the base branch: the gate says so. Carry on, and put that
  line in the final card so it isn't mistaken for this PR's.
- The user says to push anyway: that's their call. Push, and say in the PR
  description's own words what is failing and why it went up.

Whether `/prove` ran is in `.claude/ledger/<KEY>.md`, not in your memory of the
session — its plan says which stages cleared and which skipped themselves, and this
is often a different session or a different day. No ledger and no 🧪 block, and the
change touches shared code or a locale file: say so once, in one line, and offer it. Don't run it from here — it has its
own quest and its own stops. The user says no: carry on, and the PR goes up
untested by anything but the gate.

## 3. Commit and push

- Uncommitted changes: check `git status` first and leave out anything that looks
  like secrets, local config or build output. Ask if unsure. Stage the rest, write
  the message with the **commit-message** skill and commit with it.
- `git push -u origin <branch>`. Never force-push.
- Nothing to commit or push: carry on.

## 4. Pull request

`gh pr view` first.

- **A PR exists**: carry on to step 6. Gemini only reviews new PRs, so skip step 5.
- **No PR**: open one.
  - Base: `staging`. A `hotfix/` branch goes to `main`.
  - Title: the commit-message first line for the whole branch, with the ticket ID
    after the colon: `feat(map): GG-732 draw the map pins the search chose`.
  - Body: run the **pr-description** skill.
  - `gh pr create --base <base> --title '<title>' --body-file <file>`.

## 5. Wait for the Gemini review

Only for a PR opened in step 4. Gemini reviews in one to two minutes. Run this in the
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

## 6. Check the review

Run the **check-review** skill on the PR. It checks with the user before it
pushes, replies and resolves. Nothing to answer: carry on.

## 7. Wait for the preview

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

Once the preview is live, ask once:
`🟩🟩🟩🟩🟩🟩🟨⬜⬜  7/9 💨 Smoke test the preview before Jira? (yes / no)`

- **Yes**: run the **smoke** skill on it, over the routes the ledger's 🎯 block
  named and the manual rows its 🧪 block left — that list was built by `/prove` and
  re-deriving it here means tracing the whole change again. If it finds a 🔴, show
  it and ask whether to still update the ticket.
- **No**: carry on.

Then add the preview line to the PR's checklist, as the **pr-description** skill
describes.

## 8. Record

Run the **record** skill on the preview. It films the guest journey `/prove` wrote,
then one scenario for each acceptance criterion the visit didn't show — never the
rest of the suite — on mobile and desktop, in a window you watch, and leaves the
video in the ledger's 🎬 block for the next stage. Don't ask first — this stage is
why the preview was waited for.

- No 🧭 block in the ledger: mark it ⏭️, say
  `no journey for <KEY> — /journey writes it, then push`, and carry on. The ticket
  gets the links without a video.
- ffmpeg isn't installed: ⏭️, with the install line record printed.
- **Anything goes red on the preview: 🟥, and the quest stops here, before Jira.**
  A red journey or AC on the build QA is about to get is a bug handed to QA, not
  a video to post. Show it, offer `/repro` and `/regress`, and say that `/done`
  picks up right here once the fix is pushed and the new preview is live.

Print the wait line while it runs, since it takes minutes:
`🟩🟩🟩🟩🟩🟩🟩🟨⬜  8/9 🎬 Filming the journey and 6 ACs on mobile and desktop…`

## 9. Update the ticket

Run the **update-ticket** skill. It picks the recording up from the ledger. No
ticket ID, or the ticket already has this PR's links and there is no newer
recording: mark the stage ⏭️ skipped and say why.

## Final card

End with the scoreboard:

```markdown
### 🏆 Quest complete · GG-732

🟩🟩🟩🟩🟩🟩🟩🟩🟩

| | Stage | Result |
| --- | --- | --- |
| 🌱 | Branch | `feature/GG-732/draw-map-pins-search-chose` |
| 🚦 | Gate | 4 checks green |
| 📦 | Ship | 1 commit pushed |
| 🚪 | PR | [#982](<pr-url>) |
| 🤖 | Gemini | 3 comments |
| 🔍 | Review | 2 fixed · 1 declined |
| 🌐 | Preview | [Open preview](<preview-url>) |
| 🎬 | Record | journey + 6 ACs · 4m 10s |
| 🎫 | Jira | Posted on GG-732 with the recording |

🏅 🛡️ Bouncer · 🔁 Round two · 🎬 On tape
```

When the smoke test ran, add a `💨 | Smoke | <result>` row after Preview.

When a stage fails, the title becomes `### 💥 Quest stopped at <stage>` and the
table stops at that stage with the reason.

## Closing line

Finish with one bold line that fits how the run went, using a real detail from it:
the ticket, a number, a badge. Write a fresh one each time. These show the tone,
not text to copy:

| Run | Closing line |
| --- | --- |
| Nothing to fix | **✨ Flawless run. Gemini had nothing to say, GG-732 is with the testers.** |
| Fixed comments | **🔧 Three fixes in, zero drama. GG on GG-732 🎮** |
| Declined comments | **🛡️ You held the line: the real fixes are in, the noise stayed out.** |
| Second PR on the ticket | **🔁 Round two cleared. The changes are live, over to QA.** |
| No ticket | **🎉 Shipped! No ticket to update, so the PR speaks for itself.** |
| Stopped | **💥 So close. Fix the preview and run /done again, it picks up right here.** |
