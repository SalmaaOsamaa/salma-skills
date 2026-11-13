# The abuse catalogue

128 ways a user breaks a feature nobody meant them to break. Every row is a pair:
the **abuse** and the **oracle** — what you do, and what must be true afterwards.

A row without an oracle is clicking around. "It didn't crash" is not an oracle, and
neither is a screenshot nobody compares to anything.

Pick from here. Don't write from memory — the point of a list this long is that it
holds the cases nobody thinks of at 5pm.

## The floor

Ten cases every feature gets, whatever it does. A run that skips one says why.

**1, 4, 8, 15, 18, 22, 29, 56, 69, 120.**

## Picking by control

| The feature has | The families it owes |
| --- | --- |
| A button that changes anything on the server | A, B, D, J |
| A button that only changes the screen | A, F, H, J |
| A form | C, A, D, H, J |
| A list, a search or a filter | A, D, F, G, J |
| A modal, a sheet or a drawer | B, H, G, I |
| A step flow or a wizard | B, E, F, J |
| A price, a total or a count | C, D, J |
| Anything at all | G, H, I |

## A · Again (the same action, repeated)

| # | The abuse | The oracle |
| --- | --- | --- |
| 1 | Double-click the primary action inside 300 ms | One request on the wire, one record, one toast |
| 2 | Ten clicks in two seconds | Still one of everything, and the control disables or swallows the rest |
| 3 | Click, let it finish, click again | A no-op or a deliberate second action — the feature says which, and does that |
| 4 | Click while the first call is still in flight | Disabled, or the second is dropped. Never two spinners |
| 5 | Enter and a mouse click on the same control in one tick | One action |
| 6 | Hold Enter on the focused control for two seconds | Key repeat fires about thirty times; one action |
| 7 | Double-tap on touch | One action, and no ghost click 300 ms later on whatever moved under the finger |
| 8 | Toggle on and off ten times, fast | The final state is the last click's, not whichever response returned last |
| 9 | Add the same item twice | The count is one, or two with copy that says so |
| 10 | Remove the same thing twice | The second lands on a row that's gone and does nothing |
| 11 | Click next five times before page one lands | The page number and the rows agree |
| 12 | Submit, press back, submit again | No duplicate record |
| 13 | The same mutation from two tabs at once | One record, or a conflict message |
| 14 | Click a row while the list re-sorts under the cursor | The click applies to what was clicked, or to nothing — never to the row that slid into that spot |

## B · Interrupted (navigation and lifecycle)

| # | The abuse | The oracle |
| --- | --- | --- |
| 15 | Browser back immediately after the action | The state it created survives and is correct |
| 16 | Back, then forward | The same screen both times |
| 17 | Back twice inside a second | No blank route, no loop |
| 18 | Refresh while the request is in flight | The record is there once, or not at all — never half |
| 19 | Hard refresh on the deep state | The URL restores it, or the feature says that state isn't shareable |
| 20 | Deep-link in cold, against clicking in | Identical screen |
| 21 | Close the modal four ways — Esc, the X, the backdrop, back | Same result each time, focus back on the trigger |
| 22 | Navigate away mid-request | No console error, no orphan toast on the next page |
| 23 | Middle-click or ctrl-click the link | Opens in a tab, nothing breaks in this one |
| 24 | Back after a redirect | No bounce loop |
| 25 | Reload with the modal open | It reopens, or it doesn't — never a backdrop with no modal |
| 26 | Leave and return through the back/forward cache | Data refreshes, or is honestly stale |
| 27 | Back from an external page — payment, map, OAuth | The flow resumes where it was |
| 28 | Double-click a link | One navigation, one history entry |

## C · Input

| # | The abuse | The oracle |
| --- | --- | --- |
| 29 | Submit empty | The validation message from the design, on the field |
| 30 | Submit whitespace only | Treated as empty |
| 31 | Paste ten thousand characters | Truncated or refused with a message. No freeze, no overflow |
| 32 | Exactly max length, and one over | The boundary holds on both sides |
| 33 | Emoji, combining marks, a zero-width joiner | Stored and rendered as entered |
| 34 | A right-to-left override character in a free-text field | The rest of the page does not flip |
| 35 | An img tag with an onerror handler | Shown as text, never executed |
| 36 | A quoted SQL fragment ending in a comment marker | Handled as text |
| 37 | A template-expression payload in double braces | Handled as text |
| 38 | Leading and trailing spaces, mixed case on an email | Trimmed and case-folded where it must not matter |
| 39 | Arabic-Indic digits in a number or phone field | Accepted, or refused with a message — not silently zero |
| 40 | A number field given minus one, zero, a half, a billion, Infinity, NaN, negative zero | Each one clamped, refused or accepted on purpose |
| 41 | A stepper pushed below its minimum and above its maximum | It stops, and the button disables at the stop |
| 42 | Paste instead of typing | The change event fires, validation runs, the submit enables |
| 43 | Browser autofill | Same as 42 |
| 44 | Type, then clear | The error appears and goes; the submit returns to disabled |
| 45 | A range with the end before the start | Refused or swapped, said out loud |
| 46 | A same-day range, and a one-night range | Counts and prices are right at one |
| 47 | 29 February, a daylight-saving night, the last day of a month | No off-by-one |
| 48 | A date in the past, and one ten years out | Each refused or accepted on purpose |
| 49 | A phone as 0555, as +966555, as 00966555, with spaces | One normalised value |
| 50 | Arabic text in a field validated by a Latin pattern | Accepted, or a message that isn't a silent refusal |
| 51 | A query of one character, and of five hundred | A result, an empty state, or a refusal — never a hang |
| 52 | Upload: wrong type, zero bytes, 50 MB, a 300-character filename | Each its own message |
| 53 | An input method composing Arabic or Chinese | The value commits once, not per keystroke |
| 54 | A required select left on its placeholder | Refused with the field named |

## D · Network

| # | The abuse | The oracle |
| --- | --- | --- |
| 55 | Throttle to slow 3G | The skeleton from the design, then content. The control is disabled while in flight |
| 56 | 500 on the feature's own call | The error frame, and a retry that really retries |
| 57 | 401 mid-session | To sign-in with a way back. Never a white screen |
| 58 | 403, 404, 429 | Three different messages, not one generic |
| 59 | A request that never resolves | A timeout and a message. A spinner is not a destination |
| 60 | An aborted request | The offline branch |
| 61 | An empty list | The empty state from the design |
| 62 | Exactly one item | Singular copy, in both languages |
| 63 | Five hundred items | No freeze past 500 ms, no collapsed layout |
| 64 | Nulls in fields the type declares required | A fallback, not a blank row and not a crash |
| 65 | A field missing from the response entirely | Same |
| 66 | A string where a number was promised | Same |
| 67 | Two requests resolved out of order | The latest query's results win |
| 68 | The same mutation answered twice | One record |
| 69 | Offline, act, back online | A message while offline, recovery after |
| 70 | A redirect to a login page returned as an XHR body | Not rendered as data |

## E · Session and storage

| # | The abuse | The oracle |
| --- | --- | --- |
| 71 | Storage holding yesterday's shape of the state | Migrated or ignored, never a crash on read |
| 72 | Storage holding invalid JSON | Same |
| 73 | Storage that throws — private mode, blocked cookies | The feature works without it |
| 74 | The token expires while the page sits open | The next action recovers; it doesn't fail silently |
| 75 | Sign out in another tab, act in this one | Caught on the next call |
| 76 | Sign in as someone else in another tab | No other user's data on this screen |
| 77 | Every path above as a guest | Which is most of the traffic |
| 78 | A consent or cookie banner over the first control | The first click lands on what the user aimed at |
| 79 | Storage quota full | Degrades, doesn't break |
| 80 | A stale service worker serving the previous build | A new build takes over, or says to reload |

## F · Two at once

| # | The abuse | The oracle |
| --- | --- | --- |
| 81 | Two tabs editing the same record | Last write wins, or a conflict message. Not a silent overwrite of a field nobody touched |
| 82 | Filter and sort fired in the same tick | Both applied |
| 83 | A click during the enter animation | It lands on the control, not on what was there before |
| 84 | A click within 200 ms of first paint, before hydration | Queued or ignored — never a dead control the user clicks four more times |
| 85 | Typing while the list re-fetches | The query the user finished typing is the one that runs |
| 86 | Rotate the phone with the modal open | The modal survives the resize |
| 87 | A background poll landing mid-edit | It doesn't blow away what's typed |
| 88 | Reorder a row while the list refreshes | The order the user left it in |

## G · Viewport, zoom and font

| # | The abuse | The oracle |
| --- | --- | --- |
| 89 | 320 × 568 | No horizontal scroll, nothing clipped |
| 90 | 1440 × 900 and 1920 × 1080 | The desktop frame, not a stretched phone |
| 91 | Browser zoom at 200 %, then 400 % | Reflows. Nothing overlaps, nothing is lost |
| 92 | OS font size at 200 % | Same |
| 93 | Landscape, 844 × 390 | Usable, and the sticky footer isn't the whole screen |
| 94 | The on-screen keyboard over a fixed footer | The submit is still reachable |
| 95 | The longest content the design allows | Wraps or truncates by design — never pushes the layout out |
| 96 | The shortest — a one-word title, a price of zero | No collapsed card, no empty gap |
| 97 | Reduced motion | Nothing moves that doesn't have to |
| 98 | Forced colors | Text and controls still legible |

## H · Keyboard and focus

| # | The abuse | The oracle |
| --- | --- | --- |
| 99 | Tab through the feature | Every control reachable, focus always visible |
| 100 | Esc on the modal | Closed, focus back on the trigger |
| 101 | Tab inside the modal | It never reaches the page behind |
| 102 | Enter and Space on anything that isn't a real button | Both work, or it's a real button |
| 103 | Focus after the list re-renders | Not thrown back to the body |
| 104 | Shift-Tab back out of the feature | Leaves cleanly |
| 105 | An axe pass on every state | No new violations |
| 106 | An icon-only control | Has an accessible name |
| 107 | A validation error | Announced, not only coloured red |
| 108 | A failed submit | Focus moves to the first error |

## I · Direction and locale

Read `~/.claude/skills/mirror/rules.md` before judging any row here.

| # | The abuse | The oracle |
| --- | --- | --- |
| 109 | Every case above, in Arabic, at least once each | Same behaviour, mirrored layout |
| 110 | Switch locale mid-flow | The state survives the switch |
| 111 | The `holds` list — logo, photo, phone number, price digits, a Latin name | None of them mirrored |
| 112 | A chevron, a carousel, a drawer, a progress bar | All mirrored |
| 113 | Latin inside Arabic copy, Arabic inside English | Each reads in its own direction, in place |
| 114 | Counts at 0, 1, 2, 3, 11, 100 | Arabic has six plural forms and the copy uses them |
| 115 | Both locales, every state | No raw `search.card.title` on screen |
| 116 | A number, a date, a price | Formatted per locale, still reading left to right |
| 117 | Letter-spacing, italics, text-transform on Arabic-bearing text | None of the three |
| 118 | The same page at `/` and under `/en` | Same features, both directions |

## J · Reconcile (the logic net)

Run these after every case above, not as cases of their own. This family is what
turns "the screen looked fine" into a logic test.

| # | The check | The oracle |
| --- | --- | --- |
| 119 | Screen against URL | Filters, page, tab and open sheet all in the URL, all matching |
| 120 | Screen against server — reload after every mutation | What's rendered is what persisted |
| 121 | The total | Equals the sum of its lines, after every abuse |
| 122 | The badge count | Equals the rows in the list |
| 123 | A derived value after a locale or currency switch | Recomputed, not re-rendered stale |
| 124 | History depth | Matches the steps taken |
| 125 | A count query before and after a repeat case | Differs by exactly one |
| 126 | Every disabled control | Re-enables on the error path too |
| 127 | The empty state and the list | Never both on screen |
| 128 | Every spinner | Ends on success, on error and on abort |
