---
name: i18n
description: Make the user's changes ready in English and Arabic — find hard-coded text in the diff, move it into translation keys in both locale files with the copy taken from the design rather than written here, and check the layout still works in both directions. Built for GathernApp's react-intl setup. Use when the user asks to add translations, i18n keys or Arabic text, or to check RTL.
---

# i18n

Make your changes speak both languages before anyone opens them in Arabic.

## 1. Gather the changes

1. Base: the PR's base when a PR exists (`gh pr view --json baseRefName`), else
   `staging`. A `hotfix/` branch uses `main`.
2. `git fetch origin <base>`. The changes are
   `git diff $(git merge-base origin/<base> HEAD)` plus new files from `git status`.
3. Only the changed lines count. Leave the rest of the app alone.

In a repo other than GathernApp, find its i18n setup first and follow it instead of
the GathernApp details below.

## 2. Find hard-coded text

Text a user sees that doesn't come from `t()`:

- text between JSX tags;
- user-facing props: `placeholder`, `title`, `alt`, `aria-label`, `label`, and
  toast or error messages;
- sentences built by joining words and values: `'for ' + nights + ' nights'`.

Skip tests, stories, class names, URLs, keys, analytics event names, logs, and text
that is the same in both languages, such as brand names.

### Send the search out

Both locale files are thousands of lines, and reading them here to find three
strings puts all of it in the window for the rest of the session.

Send one **copy-scout** instead. Its brief: the diff, the ledger path to read first,
and its dump path. It comes back with the strings, where each one sits, the key it
proposes, and — the finding worth the most — any key that already says the same
thing in both languages, so you don't add a duplicate that drifts.

It does not write the Arabic and it does not touch a locale file. That is stage 3 —
and stage 3 doesn't write the Arabic either. It moves the copy the design already
carries, because a string an agent invented is one a spec will pin forever.

A diff with one or two visible strings doesn't need a scout. Read those two lines.

## 3. Add the keys

How GathernApp does it:

- Components get text from `const { t } = useLocales()` (`src/hooks/useLocales.ts`)
  and call `t('key')` or `t('key', { nights })`.
- Keys live in `src/settings/locales/arabic.ts` and `english.ts`. The key type comes
  from Arabic (`LOCALES = keyof typeof arabic`), so every key goes in both files,
  at the same spot, next to the keys of the same area. Currency text lives in
  `src/settings/locales/currency/`.
- Name a key the way its neighbours are named. For a new area, use dotted lower
  camel case: `search.card.totalForNights`.
- Reuse a key that already says the same thing in both languages. Never add a
  duplicate.
- Values use ICU placeholders: `'Total for {nights} nights'`. Counts use ICU
  plurals, and Arabic has six forms (zero, one, two, few, many, other), so wire the
  ones the count can reach — the structure is code, the words inside it are not.

### The words are not yours to write

Copy is owned by the people who own copy, and the design is where it arrives — in
Arabic, in English, or in both. This skill moves it into keys. It does not author
it, translate it or improve it.

Every value comes from one of three places, in this order:

1. **the design** — the frame's own string, as drawn, out of the 🎨 block in
   `.claude/ledger/<KEY>.md` or the digest at `.claude/ledger/<KEY>/design.md`;
2. **the ticket** — a string written out in the acceptance criteria;
3. **a key that already exists** and says exactly this in both languages.

Copy it character for character, punctuation included. A string that reads awkwardly
is still the string somebody signed off, and a better one written here is a change
to the product that no reviewer asked for and no designer saw.

**No copy in the design means nothing to write.** When one side is missing — an
Arabic frame with no English twin, a count whose other plural forms were never
drawn — the key still goes into both files, the missing side carries the language
you were given so the screen never renders a raw key, and that key goes on the owed
list by name. Never an invented string, and never a comment in the locale file
saying so: the owed list lives in the report, the stage-5 question and the ledger's
`open` block.

One finding here is code, not copy: **a sentence built by joining two keys cannot be
translated into Arabic at all**, because the word order differs and no arrangement of
the fragments works in both languages. Rebuild it as one key with an ICU
placeholder.

## 4. Check right-to-left

Only in the changed code:

- Emotion styles flip on their own: `stylis-plugin-rtl` is set up in
  `src/pages/_app.tsx`, so `margin-left` becomes `margin-right` in Arabic. Don't
  add manual flips there.
- Inline `style={{ … }}` and values computed in JS don't flip. Use `direction` from
  `useLocales()`, or logical properties such as `marginInlineStart`.
- Tailwind classes don't flip. Use `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`,
  `text-start` and `text-end` instead of the left and right ones.
- Arrows and chevrons that mean forward or back mirror in Arabic.
- Numbers, prices and dates go through the intl formatters and the currency
  helpers, never through string joins.

The five above are the mechanisms. The rules themselves — what mirrors, what must
never mirror, what Arabic changes that isn't mirroring, and the bidi hazards — are
in `~/.claude/skills/mirror/rules.md`. Read it when the change puts a number, a
logo, a photo, a Latin brand name or a media control on screen, and when it adds
`letter-spacing`, `uppercase` or italics to anything that will hold Arabic. Those
are the five that reach QA as "the Arabic looks broken", and not one of them is a
CSS property that flips.

A design drawn in one direction only is the **mirror** skill's job, not this one's:
it derives the other direction and checks the pair. This stage stays on the changed
code — and with the wording out of this skill's hands, this stage and `/mirror` are
where its value now sits.

## 5. Check and show

- Run `yarn typecheck`, `yarn lint` and the locale tests in
  `src/__tests__/utils/locales.test.ts` and `src/__tests__/hooks/useLocales.test.tsx`.
  Fix what fails.
- Don't commit. That is left to `/done` or the user.

Show one line, then the new keys, then the RTL fixes:

```text
🌍 i18n · 3 strings moved · 1 RTL fix · 1 key awaiting copy
```

| Key | English | Arabic | Came from | Where |
| --- | --- | --- | --- | --- |
| `search.card.totalForNights` | Total for {nights} nights | الإجمالي لـ {nights} ليالٍ | design, frame 4 | `SearchCard.tsx:112` |
| `search.card.sortBy` | Sort by | ✋ owed — English in both for now | design has English only | `SortMenu.tsx:40` |

Then hand over the owed list, key by key, with where each one should have come from.
That list is what goes to whoever owns the copy, and it goes from the user, not from
the run. Batch it with anything the scout returned as `blocked`, so it is one
question and not two.

Then append the 🌍 block to `.claude/ledger/<KEY>.md`: the keys, the RTL fixes and
the dump path — the copy the design gave under `decided` with the frame it came
from, and every owed key under `open`. Stage 3 of `/prove` writes its locale
assertions against those lines, and it will be a different session by then. The
**ledger** skill has the format.

End with one bold line, fresh each time, such as
**🌍 Ready in both languages. Switch to Arabic on the preview to see it.**
Nothing to move: **🌍 Already bilingual. Nothing hard-coded here.**
