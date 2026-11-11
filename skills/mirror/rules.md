# The mirror rules

What changes between right-to-left and left-to-right, what must not, and what is a
decision somebody makes once for the whole app.

Read this file when you need the detail. The short version is three clauses:
**position is logical, meaning is directional, content is neither.** A thing that
sits at an edge mirrors. A thing that points forwards or backwards mirrors. A thing
that is content — a number, a logo, a photograph, a brand name — does not, whichever
side of the screen it lands on.

## 1. What mirrors

| | In LTR | In RTL | Why |
| --- | --- | --- | --- |
| the inline axis | left → right | right → left | everything below follows from this one |
| text alignment | starts left | starts right | `text-align: start`, never `left` |
| the inline edges | `margin-left`, `padding-right`, `left: 0` | the opposite edge | logical properties do this for free |
| border and radius on the inline axis | left border, top-left corner | right border, top-right corner | an asymmetric card flips its cut corner |
| flex and grid rows | first child leftmost | first child rightmost | `flex-direction: row` already follows `dir` |
| a drawer, a sheet, a sidebar | slides in from the left | from the right | it enters from the inline start |
| a dropdown, a menu, a popover | aligns to its trigger's left | to its trigger's right | and its arrow with it |
| the close or back control | top-left | top-right | the corner is the start corner |
| an icon beside a label | icon then label | label then icon | the icon stays at the inline start |
| a checkbox, a radio, a switch | box then label; knob travels right when on | label then box; knob travels left | both the pair order and the travel |
| next, previous, back, forward | → means next | ← means next | the glyph mirrors, not only its position |
| a breadcrumb, a stepper, a progress bar | fills left to right | fills right to left | progress runs toward the inline end |
| a carousel, a horizontal scroller | starts at the left | starts at the right | including which end it rests at on load |
| pagination | 1 2 3 left to right | 1 2 3 right to left | the numerals themselves still read LTR |
| a tree or accordion chevron | points right when collapsed | points left | it points at the block it opens |
| a slider's fill and its handle travel | from the left | from the right | the minimum sits at the inline start |
| an X-axis translate in an animation | enters from the left | from the right | a transition that ignores this reads backwards |
| a shadow with a horizontal offset | offset right | offset left | a deliberate side offset is a direction |
| ellipsis and truncation | cuts at the right | cuts at the left | it cuts at the inline end |
| a table's column order | first column leftmost | rightmost | header and body together, or neither |

## 2. What holds

Mirroring these is the most common way an RTL screen looks wrong to the people who
actually read it.

| | Why it holds |
| --- | --- |
| the logo and every brand mark | it is a picture of a name |
| a photograph, a screenshot, a map | mirroring a building is a lie about a place |
| a number, anywhere | one thousand two hundred reads left to right in Arabic too — digits never reverse |
| a phone number, an IBAN, a card number, a numeric date, a version | the same, and each also needs its own direction when it sits inside Arabic text |
| a price's digits | only the currency's **position** is a locale decision; the digits are not |
| an email, a URL, a file path, a code snippet, an equation | Latin runs that must stay intact and isolated |
| a brand name written in Latin inside Arabic copy | isolated, never reversed |
| media playback controls | play, pause and skip map to the medium, not to the reading order — the whole transport holds |
| a clock, a timer, time moving forward | time is not a reading direction |
| a checkmark, a star, a heart, a bell, a camera, settings | they point at nothing |
| a chevron that points down | the block axis doesn't mirror |
| up and down arrows, sort ascending and descending | the same |
| an avatar's own crop | the person is content |

Two that look like rules and are not. Each is one decision, made once for the app
and written where everyone can find it:

- **The numeral set.** Western or Arabic-Indic. One answer, app-wide. Most Saudi
  products ship Western digits.
- **A time axis on a chart.** Mirror it with the layout, or keep time running the
  same way in both. Either is defensible; only inconsistency isn't.

## 3. What Arabic changes that is not mirroring

These ride along with direction and break the same screens, so they belong here.

| | The rule |
| --- | --- |
| italics | Arabic has no italic form. A synthetic slant is a bug — drop it, don't angle it |
| `text-transform` | there is no case in Arabic. `uppercase` is a no-op at best and a smell at worst |
| `letter-spacing` | **the one that ships.** Tracking breaks the joins between Arabic letters and scatters a word into separate glyphs. Zero it for Arabic |
| line height | Arabic needs more of it: marks above, dots below, taller ascenders. The Latin value is usually too tight |
| font size | the same nominal size reads smaller in Arabic. A point or two up is normal, set once in the type scale |
| the font itself | a different family, loaded for real — check that it rendered, not that it was declared |
| truncation | a line of Arabic holds fewer characters. A label that fits in English can clip |
| `font-weight` | many Arabic families carry fewer weights, so 600 can silently render as 700 or 400 |

## 4. The bidi hazards

Mixed Arabic and Latin in one string is where the real bugs are, and none of them
look like layout bugs.

- **Punctuation jumps.** An Arabic sentence ending in a Latin word puts its full
  stop on the wrong side. Isolate the Latin run — `<bdi>`, `unicode-bidi: isolate`,
  or the formatter — rather than reordering the string by hand.
- **User content has no known direction.** A property title, a guest's name, a
  review somebody typed: `dir="auto"` on the element that renders it. An English
  title inside an Arabic page is shredded without it.
- **An input holds foreign content.** Phone, email, URL and card fields keep their
  value `dir="ltr"` while the field itself still aligns to the inline start.
- **Brackets and quotes mirror themselves.** The bidi algorithm already does it.
  Hand-swapping them gives you two bugs instead of none.
- **A string built by joining.** Concatenating a word, a number and another word is
  a bidi bug as well as a translation one: there is no ordering of the pieces that
  is right in both languages. It belongs in one ICU message with placeholders.

## 5. How this repo already does the easy half

GathernApp, and anything built the same way:

- Emotion styles flip by themselves — `stylis-plugin-rtl`, set up in
  `src/pages/_app.tsx`. Never hand-flip inside an Emotion block.
- Inline `style={{ … }}` and anything computed in JS do **not** flip. Use logical
  properties — `marginInlineStart`, `insetInlineEnd`, `paddingInline` — or
  `direction` from `useLocales()`.
- Tailwind's physical classes do not flip. `ms-` `me-` `ps-` `pe-` `start-` `end-`
  `text-start` `text-end`, never their left and right twins.
- Numbers, prices and dates go through the intl formatters and the currency helpers.
  A number formatted by hand is a number that will be wrong in one of the two.

What none of that covers is everything in sections 1 and 2 that isn't a CSS
property: which way a glyph points, which corner a control sits in, which end a
carousel rests at, and whether the thing that moved should have moved at all.
