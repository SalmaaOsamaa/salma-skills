# salma-skills

My Claude Code setup — coding style and skills — so every machine works the same way.

| In this repo | What it is | Goes to |
| --- | --- | --- |
| `CLAUDE.md` | Global working agreements (coding style, no Claude credit in commits and PRs) | `~/.claude/CLAUDE.md` |
| `settings.json` | Shared settings — attribution off, and the hooks below | Merged into `~/.claude/settings.json` |
| `hooks/` | Scripts the hooks run — `no-code-comments.js` blocks comments Claude adds | `~/.claude/hooks/` |
| `skills/<name>/SKILL.md` | One folder per skill | `~/.claude/skills/<name>/` |
| `for-projects/` | Drop-in files for a repo the team shares | A project repo, committed |
| `.mcp.json` | GitHub MCP server, reads the token from `GITHUB_TOKEN` | Stays in this repo |

## The ticket lifecycle

Three commands cover a ticket. Each one fires a chain of skills, so the ones that
catch bugs don't depend on anyone remembering them.

```text
/kickoff GG-822     branch-name → sharpen
      ↓             ticket read, branch planted, Jira moved, map drawn
   [build it]
/prove              impact → i18n → write-tests → unit-tests → selfie
      ↓             blast radius, both languages, the specs, a cold read
/done               branch-name → gate → commit-message → pr-description
                    → check-review → smoke → update-ticket
                    checks green, PR up, Gemini answered, preview walked, Jira told
```

`/prove` sizes itself from the diff and skips what doesn't apply, so a copy change
doesn't pay for a four-stage run. Every skill in a chain still runs on its own when
you want just that one.

Outside the lifecycle: `/repro` → `/regress` for a bug that escaped, `/release` for
staging to main, `/rebase-prs` for conflicted PRs, `/standup` for the morning.

## Setting up a new machine

From Git Bash:

```bash
gh repo clone SalmaaOsamaa/salma-skills ~/salma-skills
cp ~/salma-skills/CLAUDE.md ~/.claude/CLAUDE.md
mkdir -p ~/.claude/skills && cp -r ~/salma-skills/skills/*/ ~/.claude/skills/
```

Then run `/sync-skills` in Claude Code once to merge `settings.json` into
`~/.claude/settings.json`. Don't copy it over — that file also holds this
machine's own model, theme and plugins.

To update later, run `/sync-skills` again.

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

Only `CLAUDE.md`, `settings.json`, `skills/`, `hooks/`, `for-projects/` and `.mcp.json` belong here. Never commit anything else from
`~/.claude` — `.credentials.json` holds the login token, and `history.jsonl`
and `projects/` hold session history.
