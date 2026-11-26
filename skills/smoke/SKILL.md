---
name: smoke
description: Smoke-test a PR's Vercel preview in a real browser through the Playwright MCP — load the pages the change touches on desktop and mobile, in Arabic and English, walk the ticket's main path, and catch console errors, failed requests and broken pages, with screenshots. Use when the user asks to smoke test, check or click through the preview.
argument-hint: "[preview URL or PR number]"
---

# Smoke

Click through the preview before QA does, and see if anything smokes.

## 1. Find the preview

- A URL in `$ARGUMENTS`, or the PR's Vercel preview: the `[Preview](https://...)`
  link in the `vercel[bot]` comment, found the way the update-ticket skill does.
- The preview isn't `Ready`: say so and stop.
- The Playwright MCP tools aren't available: say the `playwright` server needs to
  connect (`/mcp`) and stop.

## 2. Pick the pages

- **What the change touches**: files under `src/pages/` map straight to routes. For
  a component or container, follow its imports up to the pages that use it. The
  **impact** skill does that trace and ranks what comes out of it — when it has run
  on this branch, take its 🔴 rows instead of tracing again, and when it hasn't and
  the change is in shared code, run it first.
- **What the ticket names**: the pages and steps in its acceptance criteria, read
  with the Atlassian MCP `getJiraIssue`, cloudId `gathern.atlassian.net`.
- **Always**: `/` and `/search`. For dynamic pages, take the real URLs from `ROUTES`
  in `lighthouserc.js`.
- Six pages at most.

## 3. Run the checks

Each page gets three loads — Arabic on desktop (1440×900), Arabic on mobile
(390×844), and English on desktop (1440×900) — plus the ticket's main path, walked
once in Arabic on mobile. One page carries that walk: the one the acceptance
criteria's steps start on, usually `/` or `/search`.

Spawn one **smoke-walker** per page, in a single message, each with: the page's
URL, the screenshot folder for this run, and whether it carries the main path —
and if it does, the acceptance criteria's steps, read with the Atlassian MCP
`getJiraIssue`, cloudId `gathern.atlassian.net`. Six pages is six walkers; they
don't share a browser, so they run together.

A walker that comes back `blocked` on a headless or hidden browser is reported
as-is, not retried quietly — that is the rule in `CLAUDE.md` and it binds the
walker, not just this session.

Each walker screenshots, reads its own console and network, and never signs in,
books, pays or submits a form that creates data — if the main path needs that, it
stops one step before and says so.

## 4. Report

Build the table from the walkers' own returns — one row per walker, nothing
re-read from the pages yourself. Show one line, then the table:

```text
💨 Smoke test · GG-732 · 4 pages · 12 checks
```

| Page | 🖥️ AR | 📱 AR | 🖥️ EN | Notes |
| --- | --- | --- | --- | --- |
| `/map` | 🟢 | 🔴 | 🟢 | 2 console errors on mobile |

🟢 clean, 🟡 warnings only, 🔴 something broke. Under the table, give each 🔴 its
page, device, what broke and the screenshot path, and give the main path its own
line — held, or what broke and where. Don't fix anything: offer to look into the
🔴 ones.

All 🟢 means the pages load and the main path walks. It does not mean the feature
holds — nothing here clicked anything twice, cut the network or pressed back at the
wrong moment. Say that in one line and offer `/hammer`, which does all three and
leaves specs behind instead of a screenshot folder.

End with one bold line, fresh each time, such as
**💨 No smoke, no fire. The preview is clean.** or
**🔥 Smoke on `/map` mobile. Worth a look before QA finds it.**
