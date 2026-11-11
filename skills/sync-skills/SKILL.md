---
name: sync-skills
description: Bring this machine's Claude Code setup up to date from the salma-skills repo — pull it, copy every skill into ~/.claude/skills, hooks into ~/.claude/hooks and CLAUDE.md into ~/.claude, merge settings.json into ~/.claude/settings.json, and clear out skills the repo renamed or removed. Use when the user asks to sync, install or update their skills.
---

# Sync skills

Make `~/.claude` match the salma-skills repo.

## 1. Find the repo

Use the first that exists and whose `git -C <path> remote get-url origin` is
`SalmaaOsamaa/salma-skills`: the current repo, `~/salma-skills`,
`~/Desktop/salma-skills`. None: clone it with
`gh repo clone SalmaaOsamaa/salma-skills ~/salma-skills`.

## 2. Pull

- Uncommitted changes in the repo: say so and ask whether to sync them as they are
  or stop.
- `git -C <repo> pull --ff-only`. If it can't fast-forward, say so and stop.

## 3. Compare

For each `skills/<name>/` in the repo, compare it with `~/.claude/skills/<name>/`
using `diff -rq`:

- 🆕 **new**: not installed yet.
- 🔄 **updated**: installed but different.
- ✅ **same**: nothing to do.

Compare `CLAUDE.md` with `~/.claude/CLAUDE.md` the same way.

For `settings.json`, compare only the keys the repo file has with the same keys
in `~/.claude/settings.json`. Every other key there belongs to this machine.

Compare `hooks/` with `~/.claude/hooks/` the same way as a skill folder. The
scripts there are what `settings.json`'s hooks run, so they travel together.

Compare `agents/` with `~/.claude/agents/` the same way. Those are the role agents
the skills spawn — `impact-scout`, `copy-scout`, `cold-reviewer` and the rest — so a
skill that arrives without them will spawn an agent that doesn't exist.

Skills the repo used to have:
`git -C <repo> log --no-renames --diff-filter=D --name-only --format= -- skills/`.
Any of those still installed, and no longer in the repo, are 🗑️ **stale**, like an
old name left behind by a rename.

Installed skills that were never in the repo belong to something else. Leave them
alone.

## 4. Copy

- `CLAUDE.md` differs: show the diff and ask before overwriting, since this machine
  may hold changes worth keeping. If so, copy them into the repo instead.
- `settings.json` differs: set each of the repo's keys in `~/.claude/settings.json`
  and leave every other key as it is. Create the file if it's missing. Never
  replace the whole file — it holds this machine's model, theme and plugins.
- `hooks/` differs: copy the repo's scripts into `~/.claude/hooks/`, creating the
  folder if needed. Copy these before `settings.json`, so no hook points at a
  script that isn't there yet.
- `agents/` differs: copy the repo's definitions into `~/.claude/agents/`, creating
  the folder if needed. Copy these before the skills, so no skill lands before the
  agents it spawns. An agent file the repo removed is stale the same way a skill is
  — list it and remove it after the go-ahead.
- New and updated skills: replace the whole folder so files removed in the repo go
  too: `rm -rf ~/.claude/skills/<name> && cp -r <repo>/skills/<name> ~/.claude/skills/`.
- Stale skills: list them and remove them after the go-ahead.
- Never copy `.mcp.json`. It stays in the repo.

## Output

One line, then one table of everything that changed:

```text
🔄 Skills synced · 2 new · 3 updated · 1 removed
```

| | Skill |
| --- | --- |
| 🆕 | `release` |
| 🗑️ | `tame-review` |

If a new skill doesn't show up under `/`, start a new session.

End with one bold line, fresh each time, such as
**🔄 All 11 skills in sync. This machine is ready.**
