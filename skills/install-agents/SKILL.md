---
name: install-agents
description: Install just the role agents and the hooks they run on into ~/.claude from the salma-skills repo, and register the hooks in settings.json without touching this machine's other keys. The narrow half of /sync, for when a skill spawned an agent that doesn't exist. Use when the user asks to install or update the agents or the hooks specifically.
argument-hint: "[dry run]"
---

# Install agents

The skills spawn agents — `impact-scout`, `copy-scout`, `cold-reviewer` and the
rest. On a machine where those files don't exist, the skill spawns nothing and the
stage quietly does its reading in the session instead, which is the exact thing the
agents were there to prevent. It looks like the skill is working.

This is the narrow door: agents, hooks, and the settings keys that register the
hooks. **`/sync` does this and the skills and `CLAUDE.md`** — reach for that unless
only the agents moved.

## 1. Find the repo

The first of these that exists and whose `git -C <path> remote get-url origin`
contains `salma-skills`: the current repo, `~/salma-skills`,
`~/Desktop/salma-skills`, `~/Documents/salma-skills`. None: say so and offer
`/sync`, which clones it.

Uncommitted changes in the repo: say so and ask whether to install them as they are.

## 2. Run it

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "<repo>\install.ps1" -Only agents,hooks
```

`$ARGUMENTS` mentions a dry run: add `-DryRun` and nothing is written.

`-Only agents,hooks` is what makes this the narrow door — same installer as `/sync`,
told to do two parts of five. The hooks go in before the settings that point at
them, and only the `hooks` key in `settings.json` is touched: not `attribution`, not
the model, the theme, the plugins, or a hook event this machine added itself.

It never deletes, and it backs up `settings.json` before writing. An agent file in
`~/.claude/agents/` that isn't in the repo comes back as 🗑️ and stays put — it might
be from somewhere else, and removing one is a look and a decision, not a copy.

## 3. Show it

One line, then the rows that moved:

```text
🔌 Agents installed · 2 new · 1 updated · 8 already in place
```

| | What | Name |
| --- | --- | --- |
| 🆕 | agent | `design-scout` |
| 🔄 | hook | `ledger-context` |
| 🔄 | settings | `hooks.SessionStart` registered |

Then, whenever anything changed: **start a new session.** Hooks are read at session
start and an agent definition is looked up when it's spawned, so without this the
next `/prove` runs against the old setup and the install looks like it failed.

They go in `~/.claude`, which is machine-wide: nothing to run per project.

End with one bold line, fresh each time, such as
**🔌 Seven scouts in place. New session and /prove has its agents.**
Nothing to do: **🔌 All present. Nothing moved.**
