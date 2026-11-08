# salma-skills

My Claude Code setup — coding style and skills — so every machine works the same way.

| In this repo | What it is | Goes to |
| --- | --- | --- |
| `CLAUDE.md` | Global working agreements (coding style) | `~/.claude/CLAUDE.md` |
| `skills/<name>/SKILL.md` | One folder per skill | `~/.claude/skills/<name>/` |
| `.mcp.json` | GitHub MCP server, reads the token from `GITHUB_TOKEN` | Stays in this repo |

## Setting up a new machine

From Git Bash:

```bash
gh repo clone SalmaaOsamaa/salma-skills ~/salma-skills
cp ~/salma-skills/CLAUDE.md ~/.claude/CLAUDE.md
mkdir -p ~/.claude/skills && cp -r ~/salma-skills/skills/*/ ~/.claude/skills/
```

To update later: `git -C ~/salma-skills pull`, then run the two `cp` lines again.

## Adding a skill

1. Create `skills/<name>/SKILL.md` with `name` and `description` frontmatter.
2. Commit and push.

Only `CLAUDE.md`, `skills/` and `.mcp.json` belong here. Never commit anything else from
`~/.claude` — `.credentials.json` holds the login token, and `history.jsonl`
and `projects/` hold session history.
