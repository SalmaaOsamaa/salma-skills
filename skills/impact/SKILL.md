---
name: impact
description: Map what the current change can break — trace every importer of every changed file up to the pages a guest can reach, add the breakages tracing can't see, rank them by risk, and hand the list to /smoke and /write-tests. Changes no code. Use when the user asks what a change affects, what else uses this, or the blast radius or regression risk of their work.
argument-hint: "[a file, or a branch to compare against]"
---

# Impact

Find out what else this change renders on, before QA does.

A shared component in this app lands on pages nobody remembers. The regression that
comes back from QA is almost never in the file that was edited — it is three
imports up, on a page the ticket never mentioned.

**This skill changes no code.** It ends with a list.

## 1. What changed

- `git diff --name-only origin/staging...HEAD`, plus `git status --porcelain` for
  what isn't committed. A branch in `$ARGUMENTS` replaces the base; a path narrows
  it to that file.
- Then, per file, what changed inside it: `git diff origin/staging...HEAD -- <file>`.
  A new export breaks nothing. A changed signature, a removed prop, a renamed
  locale key or a different return shape is where the risk is.
- Group them: pages, components, hooks, utilities, the API layer, locale files,
  config and build.

## 2. Trace the consumers

For every changed file, find who imports it — by relative path, by the repo's `@/`
alias, and through any barrel `index` file that re-exports it. A barrel hides the
real importer, so follow through it rather than stopping at it.

Then climb: the importers of those importers, until every path ends at a page or a
layout. Keep the chain, not just the endpoint — `PriceTag → PropertyCard →
SearchResults → /search` is what makes the list reviewable.

For a file with many consumers, use a fresh Explore agent for the sweep and keep
only its conclusion, the way **kickoff** does.

Stop climbing at a page, a layout, a provider or a route file. Note anything that
ends somewhere else — a worker, a script, a server route, a test helper — because
those never show up in a browser check.

## 3. Resolve to pages

- Files under `src/pages/` are routes already.
- A dynamic route needs a URL that really exists: take it from `ROUTES` in
  `lighthouserc.js`, the same source **smoke** uses.
- A changed layout, provider, theme, interceptor or middleware reaches every route
  under it. Say so instead of listing two hundred pages, and name the few that are
  worth loading: `/`, `/search`, and one page per layout the change sits in.

## 4. What tracing cannot see

Imports only catch what the compiler catches. These break without one:

| The change | What it reaches |
| --- | --- |
| A locale key renamed or removed | Every usage of the old key — `grep` the key itself, both locale files |
| A translated string's length | The layouts it sits in, in Arabic, where it is usually longer |
| A prop's meaning changed while its type stayed | Every call site, by hand. The compiler says nothing |
| A default value changed | Every consumer that relied on the old default by not passing it |
| A query key, cache key or storage key | Everything reading that cache, including a guest's stale one |
| An API response shape | Every hook on that endpoint, and the mappers under them |
| A global style, a token, a Tailwind config value | Anything using it — say it cannot be bounded and name the surfaces |
| A route or redirect | Deep links, shared links, and anything hard-coding the old path |
| A feature flag's default | Both sides of the flag. The off path is still shipping |

Run through this table every time, even when the diff looks local.

## 5. Rank it

Risk is how many guests reach it, not how big the diff is.

- 🔴 **Check it**: on `/` or `/search`, on the guest path, or reached by more than a
  couple of pages. Also anything from stage 4, which has no compiler behind it.
- 🟡 **Worth a look**: one page away from the change, signed-in only, or a surface
  the ticket already covers.
- ⬜ **Compile-time only**: a type, a test, a constant, a comment in someone else's
  file. The build is the whole check.

## Output

One line, then the table:

```text
🎯 Impact · 7 files changed · 11 routes · 🔴 4 to check
```

| Route | Reached through | Risk | Why |
| --- | --- | --- | --- |
| `/search` | `PriceTag → PropertyCard → SearchResults` | 🔴 | Guest default, 2 locales |
| `/property/[id]` | `PriceTag → BookingBox` | 🔴 | Price is the point of the page |
| `/favourites` | `PropertyCard` | 🟡 | Signed in only |

Then two hand-offs, so this list is used instead of admired:

- **To `/smoke`**: the 🔴 routes, at most six, with the real URLs.
- **To `/write-tests`**: the same routes as risk class 7, plus every row from stage
  4, which is what its locale and first-load classes are for.

End with one bold line, fresh each time, such as
**🎯 One component, eleven routes. Four of them are the ones a guest lands on.** or
**🎯 Contained: this one never leaves `/booking`.**
