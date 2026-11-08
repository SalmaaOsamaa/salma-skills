---
name: i18n
description: Make the user's changes ready in English and Arabic — find hard-coded text in the diff, move it into translation keys in both locale files, and check the layout still works right-to-left. Built for GathernApp's react-intl setup. Use when the user asks to add translations, i18n keys or Arabic text, or to check RTL.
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
  plurals, and Arabic has six forms (zero, one, two, few, many, other), so write
  the ones the count can reach.
- Write natural Arabic for the Saudi market, in the tone of the strings around it,
  not a word-for-word translation.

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

## 5. Check and show

- Run `yarn typecheck`, `yarn lint` and the locale tests in
  `src/__tests__/utils/locales.test.ts` and `src/__tests__/hooks/useLocales.test.tsx`.
  Fix what fails.
- Don't commit. That is left to `/done` or the user.

Show one line, then the new keys, then the RTL fixes:

```text
🌍 i18n · 3 strings moved · 1 RTL fix
```

| Key | English | Arabic | Where |
| --- | --- | --- | --- |
| `search.card.totalForNights` | Total for {nights} nights | الإجمالي لـ {nights} ليالٍ | `SearchCard.tsx:112` |

Ask the user to check the Arabic wording, and change any line they want.

End with one bold line, fresh each time, such as
**🌍 Ready in both languages. Switch to Arabic on the preview to see it.**
Nothing to move: **🌍 Already bilingual. Nothing hard-coded here.**
