---
name: mirror
description: Make a design work in both directions when only one was drawn — restate each frame in logical terms, derive the other direction from it, name what must not flip, and prove the built screen differs from its twin exactly where the rules say and nowhere else. Use when the design is Arabic-only or English-only, when the user asks for the RTL or LTR version of a screen, or when something looks wrong in one language and fine in the other.
argument-hint: "<ticket key> [--check] [--url <url>]"
---

# Mirror

The design was drawn once, in one direction. The app ships in two.

Most designs here are Arabic, and the English version is nobody's artboard. Sometimes
it is the other way round. Either way one direction gets built from a picture and
the other gets built from a guess, and the guess is where the logo ends up mirrored,
the phone number reversed and the letter-spacing quietly shattering every Arabic
word on the screen.

This skill takes the direction that was drawn and makes the other one explicit —
not by flipping an image, but by rewriting the design in terms that have no left
and no right in them.

**`rules.md`, next to this file, is the rule set.** What mirrors, what holds, what
Arabic changes that isn't mirroring, and the bidi hazards. Read it when a specific
case comes up, and hand its path to any agent that needs it. Don't restate it here
and don't carry it in the window.

## Why not just flip the picture

Because a flipped screenshot has mirrored text in it, and mirrored text teaches
nothing and reviews worse. The flip you want is not of the image but of the
description: a frame read as "Apply on the right, back arrow on the left" is a frame
nobody can build twice, while "Apply at the inline end, back at the inline start"
is already both directions at once.

So the artifact this skill produces is a **logical restatement plus a list of
exceptions**, per frame. That restatement is what the build reads, what the match
loop walks and what a spec pins.

## 1. Which direction exists

From the digest's frame table at `.claude/ledger/<KEY>/design.md` — level 1 already
recorded each frame's locale. No digest: run **figma-digester** at level 1 first.

- Every frame in one direction, which is the usual case: that direction is the
  **drawn** one, the other is **derived**, and this skill writes the derivation.
- Both directions drawn for the same state: there is nothing to derive, so compare
  the two and report where the designer's own pair disagrees with `rules.md`. A
  drawn RTL frame that kept the logo mirrored is worth finding before it is built.
- Some frames in each: derive per frame, and say which ones were drawn.

Say which it is in one line before anything else, because it changes what the rest
of the run means.

## 2. Restate each frame

Rewrite the frame's layout with no physical words in it. This is the whole skill;
everything after it is checking.

| Drawn as | Restated as |
| --- | --- |
| the filter button on the right | at the inline end of the toolbar |
| back arrow top-left | at the block start, inline start corner |
| price right-aligned under the title | aligned to the inline end |
| the icon before the label | at the inline start of the pair |
| chevron pointing right | pointing toward the inline end |
| the drawer comes in from the left | enters from the inline start |

Three bans make the restatement honest: no `left`, no `right`, and no "same as the
design" — the design is one direction and the sentence has to serve two.

The restatement goes in the digest beside that frame's row, so the component is
written from it rather than from the picture. A frame restated is a frame that can
be built once.

## 3. Name the exceptions

The restatement makes everything mirror. Section 2 of `rules.md` is the list of what
must not, and each frame carries its own copy of the relevant lines — not the whole
table, the ones in this frame:

```text
holds: the logo, the map tile, the price digits, the phone number in the host card,
       the Latin property title (dir="auto"), the play control on the tour video
```

A frame with no exceptions says `holds: nothing` rather than leaving the line out,
so the next reader can tell a frame that was checked from one that was skipped.

Then the Arabic-side type deltas from section 3 — the line height, the size step,
the family, and `letter-spacing: 0` wherever the Latin style tracked. These are not
mirroring and they are the ones that reach QA as "the Arabic looks broken".

## 4. The decisions that aren't ours

Two live in `rules.md` section 2 and belong to the product, once, for the whole app:
the numeral set, and whether a time axis mirrors. A third turns up per feature: the
currency's position relative to the amount.

If the repo has already answered one, quote where. If it hasn't, it goes to the user
as a question and then under `decided` in the ledger — never guessed per frame,
because a guess made twice is two different screens.

## 5. The check

`--check`, once the screen is built. The claim being tested is sharper than "RTL
works":

> The two directions differ exactly where `rules.md` says they differ, and nowhere
> else.

That claim needs no drawn frame for the derived direction, which is the point — it
is checkable the day the component is written.

Per frame, through the match loop's own agents:

1. a **screen-walker** walks the frame in direction A and saves its shot and readout;
2. the same walker brief, direction B;
3. a **screen-matcher** in `mirror` mode gets both shots, both readouts and the path
   to `rules.md` — and no idea which direction the design was drawn in, so it can't
   favour the one we built first.

It returns three kinds of row, and the middle one is the one nobody finds by hand:

| Row | What it means |
| --- | --- |
| `should have flipped` | a rule in section 1 that the build ignores |
| `should have held` | a thing in section 2 the build mirrored anyway — the logo, the digits, the play button |
| `differs for no reason` | the two directions disagree somewhere no rule covers: a different spacing, a missing element, copy that only one of them has |

The last one is where the real regressions hide, because both screens can look fine
on their own.

A frame whose derived direction was never drawn still gets a verdict here. Against
the restatement, not against a picture — which is exactly as strong, because the
restatement is what we agreed the screen is.

## 6. Hand it on

- **the build** reads the restatement instead of the frame, and writes one component
  for both directions. A second block switched on the locale is the failure this
  skill exists to prevent.
- **`/i18n`** takes the type deltas and the bidi hazards; its stage 4 covers the
  repo's own mechanisms and `rules.md` section 5 is the same list.
- **`/figma-digester` level 3** walks both directions when a state has a drawn frame
  in only one, and uses `mirror` mode for the derived side.
- **`/write-tests`** gets one scenario per direction for anything in the `holds`
  list. A test that proves the logo didn't mirror is three lines and outlives all of
  us.
- **`/sharpen`** gets the undecided ones from stage 4 as questions.

Append the 🪞 block to `.claude/ledger/<KEY>.md`: the drawn direction, how many
frames were restated, the exceptions by frame, the decisions still open, and the
dump path. The **ledger** skill has the format.

## Output

One line, then the state:

```text
🪞 GG-822 · drawn in ar · 9 frames restated · 14 exceptions · 2 decisions open
```

| Frame | Drawn | Exceptions | Check |
| --- | --- | --- | --- |
| Map · no results | ar | the map tile, the result count digits | 🎯 both ways |
| Host card | ar | the logo, the phone number, the Latin name | 🟥 the phone number mirrored |
| Filters | ar | nothing | ⏭️ not built yet |

Then the two lists the user acts on — the rows that failed the check, and the
decisions nobody has made — and the digest path. Never the restatements themselves:
they live beside their frames in the digest and the build reads them there.

End with one bold line, fresh each time, such as
**🪞 Nine frames that now read the same in both directions. The host card's phone number doesn't — that one's real.** or
**🪞 Drawn in Arabic, derived for English, and the logo stays put in both.**
