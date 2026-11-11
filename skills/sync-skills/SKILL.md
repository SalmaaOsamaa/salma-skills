---
name: sync-skills
description: Install just the skills and CLAUDE.md into ~/.claude from the salma-skills repo, and clear out the skills a rename left behind. The other narrow half of /sync, which also does the agents, the hooks and the settings. Use when the user asks to sync, install or update their skills specifically.
argument-hint: "[dry run]"
---

# Sync skills

Make `~/.claude/skills` and `~/.claude/CLAUDE.md` match the repo.

This is the narrow door: skills and `CLAUDE.md`, nothing else. **`/sync` does this
plus the agents, the hooks and the settings keys** — reach for that unless only a
skill moved. The agents are `/install-agents`, and a skill that lands here without
the agents it spawns will spawn one that doesn't exist.

## 1. Find the repo

The first of these that exists and whose `git -C <path> remote get-url origin`
contains `salma-skills`: the current repo, `~/salma-skills`,
`~/Desktop/salma-skills`, `~/Documents/salma-skills`. None: say so and offer
`/sync`, which clones it.

## 2. Pull

- Uncommitted changes in the repo: say so and ask whether to install them as they
  are or stop.
- `git -C <repo> pull --ff-only`. It can't fast-forward: say so and stop.

## 3. Run it

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "<repo>\install.ps1" -Only skills,claudemd
```

`$ARGUMENTS` mentions a dry run: add `-DryRun` and nothing is written.

Each `skills/<name>/` replaces the installed folder whole, so a file the repo
deleted goes too, and a script inside a skill comes along. `CLAUDE.md` is copied
over — and if this machine's copy differs, the installer keeps it as
`CLAUDE.md.bak-<timestamp>` first and says so in the row. That backup is why this
doesn't stop to ask: nothing is lost, and the answer is one `mv` away.

`settings.json` is not touched here. `-Only skills,claudemd` leaves it alone, so the
hooks stay registered as they were — `/install-agents` or `/sync` is what changes
them.

## 4. The leftovers

An installed skill the repo doesn't have comes back as 🗑️ and is left alone, because
the installer can't tell a plugin's skill from one the repo renamed. Sort it here:

`git -C <repo> log --no-renames --diff-filter=D --name-only --format= -- skills/`
lists the skills the repo used to have. A 🗑️ row that appears in that list is the old
half of a rename — list those, and remove them after the go-ahead. A 🗑️ row that
doesn't appear belongs to something else: leave it alone and don't raise it again.

## Output

One line, then one table of what moved. The `same` rows are a count, not rows:

```text
🔄 Skills synced · 2 new · 3 updated · 1 removed
```

| | What | Name |
| --- | --- | --- |
| 🆕 | skill | `ledger` |
| 🔄 | skill | `prove` |
| 🔄 | CLAUDE.md | kept this machine's as `CLAUDE.md.bak-20261111-173048` |
| 🗑️ | skill | `tame-review` — renamed, removed |

Then, whenever anything changed: **a new skill shows up under `/` in a new session.**

They go in `~/.claude`, which is machine-wide: nothing to run per project.

End with one bold line, fresh each time, such as
**🔄 All thirty skills in step. New session and they're yours.**
Nothing moved: **🔄 Already in sync.**
