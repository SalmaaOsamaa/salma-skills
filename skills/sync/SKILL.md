---
name: sync
description: Put this machine's whole Claude Code setup in step with the salma-skills repo — the skills, the agents, the hooks, CLAUDE.md and the shared settings keys, all into ~/.claude so every project on the machine gets them. Pulls the repo first and runs its own installer, so one command covers a new machine and a Monday morning alike. Use when the user asks to sync, to update or install their setup, their skills or their agents, or to set up a new machine.
argument-hint: "[dry run]"
---

# Sync

One command for everything this machine takes from the repo.

It all lands in `~/.claude`, which is user-level, so it applies to **every project on
the machine**. There is nothing to run per repo and nothing to add to a project to
make the skills or the agents available in it.

## 1. Find the repo

The first of these that exists and whose `git -C <path> remote get-url origin`
contains `salma-skills`: the current repo, `~/salma-skills`,
`~/Desktop/salma-skills`, `~/Documents/salma-skills`. Still nothing — a machine
that has never had it — clone it:

```bash
gh repo clone SalmaaOsamaa/salma-skills ~/salma-skills
```

Say which path you found, because on this machine it is usually the Desktop one and
the command in the README assumes the home folder.

## 2. Pull

- Uncommitted changes in the repo: say so and ask whether to install them as they
  are or stop. A half-written skill installed across the machine is worse than an
  old one.
- `git -C <repo> pull --ff-only`. It can't fast-forward: say so and stop. Don't
  merge or rebase on the user's behalf.

## 3. Install

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "<repo>\install.ps1"
```

`$ARGUMENTS` mentions a dry run: add `-DryRun` and nothing is written.

The installer is in the repo, not in this skill, on purpose: it is read from the
repo every time it runs, so it can't go stale the way an installed copy of these
instructions can. That staleness is the bug this whole skill exists to stop.

What it does, in this order:

1. `hooks/*.js` into `~/.claude/hooks/` — first, so no hook is registered before
   its script exists.
2. `agents/*.md` into `~/.claude/agents/`.
3. Each `skills/<name>/` into `~/.claude/skills/<name>/`, replacing the folder
   whole, so a file the repo deleted goes too. Scripts inside a skill come along.
4. `CLAUDE.md` into `~/.claude/CLAUDE.md`.
5. The repo's keys in `settings.json` into `~/.claude/settings.json` — `hooks`
   merged **one event at a time**. Every other key in that file is left exactly as
   it is: the model, the theme, the plugins, and any hook event this machine added
   itself.

It never deletes. Before overwriting `CLAUDE.md` or `settings.json` it writes a
`.bak-<timestamp>` beside them and names it in the row, so nothing it does needs
undoing by hand. Anything in `~/.claude` that isn't in the repo comes back as 🗑️
and stays where it is.

Not on Windows: there's no PowerShell for the installer. Copy `hooks/*.js`,
`agents/*.md` and each `skills/<name>/` into the matching `~/.claude` folders, copy
`CLAUDE.md`, and add the repo's `settings.json` keys to `~/.claude/settings.json`
yourself, leaving every other key alone.

## 4. The leftovers

The installer leaves 🗑️ rows alone because it can't tell a skill from a plugin from
one the repo renamed. Sort them out here, for skills only:

`git -C <repo> log --no-renames --diff-filter=D --name-only --format= -- skills/`
lists the skills the repo used to have. A 🗑️ row that appears there is the old half
of a rename — list those, and remove them after the go-ahead. A 🗑️ row that doesn't
belongs to something else: leave it, and don't mention it twice.

## Output

One line, then one table of what moved. The `same` rows are a count, not rows:

```text
🔄 Synced · 2 skills · 1 agent · 1 hook · 38 already in step
```

| | What | Name |
| --- | --- | --- |
| 🆕 | skill | `ledger` |
| 🔄 | skill | `prove` |
| 🆕 | agent | `design-scout` |
| 🔄 | settings | `hooks.SessionStart`, `hooks.SubagentStop` |
| 🗑️ | skill | `tame-review` — renamed, removed |

🆕 new, 🔄 updated, 🗑️ gone or left alone. Name the repo path and the backups, if any
were written.

Then, whenever anything changed: **start a new session.** Hooks are read when a
session starts and a new skill shows up under `/` on the next one, so a sync that
looks like it did nothing is usually just this.

Nothing per project: say it once if the user asks, and don't repeat it every run.
`~/.claude` is machine-wide.

End with one bold line, fresh each time, such as
**🔄 This machine matches the repo. New session and you have the lot.**
Nothing moved: **🔄 Already in step, all forty-two of them.**
