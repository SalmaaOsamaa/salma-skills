---
name: journey
description: Write the guest journey for a ticket before it is recorded — one realistic visit where a person searches, filters, opens stays and moves around the app the way they really would, with the ticket's feature (or, for a bug, the path that used to break) happening inside that visit. Writes it as a narrated Playwright spec that runs at a person's pace when filmed, proves it green, and sorts every other case the ticket owes into the categories a normal visit can't show, for /record. Use when the user asks for a user journey, a realistic flow, a demo path, or what the video should show.
argument-hint: "<ticket key> [entry page]"
---

# Journey

A spec proves a control does what the ticket said. A journey proves it does it in
the middle of somebody's evening — after a search, between two stays, before they
change their mind about the dates. That is where features actually break: GG-855's
marker passed every scenario and vanished the moment a guest had opened a stay
first.

So the journey is two things at once. It is the first part of the video QA watches,
and it is the one test that walks the feature the way nobody writes a scenario.

```text
the visit       a guest arrives, searches, filters, browses, opens a stay,
                comes back, carries on — real data, real pace, a caption per step
the ticket      woven in where a real guest would meet it, every moment asserted
the rest        each case the visit can't reach, sorted into a category and
                traced to the ticket — Part 2 of the video
```

## 1. Send the scout

Read the ticket yourself, with the Atlassian MCP `getJiraIssue`, cloudId
`gathern.atlassian.net` — just its summary and acceptance criteria, enough for a
few lines in the brief below. Ticket descriptions here often carry the real
criteria as subtasks while the Acceptance Criteria field is still the template —
check both before you summarise it. A bug ticket's guest is the reporter: note
their repro steps and the ledger's 🔎 block from `/repro` the same way.

Everything bulkier than that — the ledger, the coverage note, the e2e helpers and
conventions — is read by a **journey-scout**, not here. Send one, with:

- the ticket summary and acceptance criteria you just read (a few lines, not the
  whole issue);
- the ledger path, `.claude/ledger/<KEY>.md`;
- the coverage note path, `docs/test-cases/<KEY>-<slug>.md`;
- the folder to copy this repo's e2e conventions from;
- its own dump path, `.claude/ledger/<KEY>/journey-draft.md`.

It comes back having read the rest, drawn the visit, sorted everything else into
Part 2's categories, and written the spec file and `plan.json` already — the work
in stages below is proving what it wrote, not re-deriving it.

## 2. Spot-check what it drew

The scout wrote the visit, the sort and the spec to its dump and the paths above —
read them before you run anything, against the rules it was briefed on:

- **The visit** starts where a real visit starts, puts at least two ordinary
  actions before the ticket's own moments, carries on past them rather than
  ending there, and never creates, pays for or stubs anything. Eight to fourteen
  steps, each asserting something, including that nothing else was left open.
- **The sort** only puts a Part 2 category in if the ticket actually touches it —
  except 🌐 Language, which always applies — and every gap it names is a real
  promise with no spec behind it, not padding.
- **The spec** matches this repo's own conventions (selectors, test ids, the
  person's-pace helpers from `narration.ts`), randomises its choices so no two
  recordings look the same, and branches mobile and desktop rather than
  duplicating the file.

A mismatch here is the scout's brief being wrong, not a reason to rewrite its work
yourself — fix the brief and send it again, or fix the specific line and say so.

## 3. Prove it green

**This proving run is headless and parallel, by the user's own call** —
`--headed=false --workers=<as many as the machine can spare> --reporter=list,json`,
both projects, against the local app, or the preview when it was built from `HEAD`
and only spec files differ. Twice, because a journey on real data that passes once
has not proved it isn't flaky. `/record`'s own pass of this same spec is the
watched one — `--headed --workers=1`, slowMo, a person's pace — because that pass
is what gets filmed, not this one.

**Look before you call a bug.** Open the failure screenshot and step through the
frames around the failing step before blaming the app. On GG-855 two "bugs" were
the journey's own doing — a drag that tapped a pin, and a sheet that step had
opened — and a third turned out to be the test browser's simulated location going
silent after a reload, which no real phone does. A finding the frames don't support
goes to the user as a question with the evidence, not as a bug.

- **Green twice**: done.
- **Red because the journey is wrong** — a selector, a wait, a step that assumed the
  phone's behaviour on desktop: fix the journey.
- **Red because the app is wrong**: that is a bug the scenarios missed, and the
  journey just paid for itself. It is 🟥: nothing gets recorded until it's fixed.
  Name the step and the criterion, narrow it down — which earlier step makes the
  difference — and offer `/repro`, then `/regress`. Never reorder the visit so it
  walks around the bug.

## 4. Hand off

`plan.json` is already written, at `.claude/ledger/<KEY>/record/plan.json` — what
`/record` stitches from. Spot-check it the way stage 2 says: every scenario the
coverage note lists is in exactly one of `shownInJourney`, `categories` or
`offscreen`, or on the manual list.

Copy the scout's `## Journey section` block from its dump into the coverage note
as-is — the guest line, the visit table, the sort and the gaps — because QA reads
that file, not the dump. Then append the 🧭 block to the ledger:

```markdown
## 🧭 journey · 23 Nov
10 steps · mobile + desktop · green twice · e2e/map/GG-855-guest-journey.spec.ts
in the journey: 4 · Part 2: 🔐 3 · 🌐 2 · 📱 2 · 🧪 1 · closing card: 3 · manual: 2
gaps: position unavailable and timeout feedback has no spec
plan: .claude/ledger/GG-855/record/plan.json
```

## Output

One line, then the visit:

```text
🧭 GG-855 · 10 steps · 4 cases in the visit · 8 in Part 2 · 3 on the closing card · 1 gap
```

| # | The guest… | Proves |
| --- | --- | --- |

Then Part 2 by category, the closing card, the manual rows and the gaps.

End with one bold line, fresh each time, such as
**🧭 One evening on the map, ten steps, green twice. Ready for the camera.** or
**🧭 Step 7 broke what every scenario passed. That's a bug — /repro it before anything's filmed.**
