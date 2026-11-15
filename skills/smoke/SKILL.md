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

Load each page three times: Arabic on desktop (1440×900), Arabic on mobile
(390×844), and English on desktop. Arabic is the default at `/`; English lives
under `/en`.

For each load, with the Playwright MCP:

1. `browser_resize`, `browser_navigate`, then `browser_wait_for` the page to settle.
   The window is visible while you do it — that is the rule in `CLAUDE.md`. A
   headless MCP browser is a `blocked`, not a quieter run: say so and stop.
2. `browser_take_screenshot`, saved as `<page>-<lang>-<device>.png` in a folder for
   this run.
3. `browser_console_messages`: count the errors. Ignore warnings.
4. `browser_network_requests`: failed requests (4xx, 5xx) to the app or its API.
   Ignore third-party trackers.
5. `browser_snapshot`: the main content is there, not an error page, a blank
   screen or raw keys like `search.card.title`. Arabic pages are right-to-left.

Then walk the ticket's main path once in Arabic on mobile: the clicks and inputs
its acceptance criteria describe, checking what shows after each step.

Only look. Never sign in, book, pay or submit a form that creates data. If the
path needs that, stop one step before and say so. Close the browser with
`browser_close` at the end.

## 4. Report

Show one line, then one table:

```text
💨 Smoke test · GG-732 · 4 pages · 12 checks
```

| Page | 🖥️ AR | 📱 AR | 🖥️ EN | Notes |
| --- | --- | --- | --- | --- |
| `/map` | 🟢 | 🔴 | 🟢 | 2 console errors on mobile |

🟢 clean, 🟡 warnings only, 🔴 something broke. Under the table, give each 🔴 its
page, device, what broke and the screenshot path. Don't fix anything: offer to look
into the 🔴 ones.

All 🟢 means the pages load and the main path walks. It does not mean the feature
holds — nothing here clicked anything twice, cut the network or pressed back at the
wrong moment. Say that in one line and offer `/hammer`, which does all three and
leaves specs behind instead of a screenshot folder.

End with one bold line, fresh each time, such as
**💨 No smoke, no fire. The preview is clean.** or
**🔥 Smoke on `/map` mobile. Worth a look before QA finds it.**
