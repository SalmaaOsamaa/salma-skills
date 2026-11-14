# The practices

What a front-end feature of a given kind has to get right in code, as headlines you
can hand to whoever builds it.

Every row is a bug that has already happened, written as the thing you do instead —
which is why each one carries the bug it prevents. A row with no bug beside it is a
preference, and preferences belong in the linter, not in a plan.

**None of this outranks the design.** Not one headline here is a reason to build a
screen differently from the frame drawn for it, to argue with a layout, or to offer
a better interaction than the one in the file. Where a headline and the design
disagree, the design wins and the headline is dropped with the frame as the reason.
What the design doesn't cover is a question for the designer, never a gap for this
file to fill. `CLAUDE.md` is where that rule lives; this is the file most likely to
break it.

## How to use it

1. **Name the kinds.** A feature is usually two or three of the kinds below at once.
   A booking summary is a form and a write that costs money. A search page is a list
   and often a map.
2. **Take every headline from every kind you named**, plus the always-true set. Then
   drop the ones that genuinely don't apply — and **say which, with the reason.**
   The dropped list is the evidence the table was read rather than skimmed.
3. **Each headline becomes something downstream**: a scenario in `/write-tests`, a
   case in `/hammer`, a row the reviewer checks in `/selfie`. A headline that can't
   become one of those three is too vague to be useful — rewrite it until it can.

## The kinds

| Kind | It is | Where it bites |
| --- | --- | --- |
| A list | Anything that renders many of something: results, cards, a table, a feed | The seam between the filter and the rows |
| A form | Anything a user types into and submits | What happens to what they typed |
| A write that costs | A booking, a payment, a submit that creates a record | The second click |
| A flow | Two or more steps before the thing is done | What step three remembers from step one |
| A layer | A modal, a sheet, a drawer, a popover | Focus, escape, and the scroll underneath |
| A map | A map, a canvas, anything with a viewport | The viewport as state |
| An upload | A file leaves the device | The slow network and the big file |
| A gate | Signed in, a role, a permission, a flag | The three answers, not two |
| A live thing | A countdown, a poll, availability, a price that moves | Time, and the hidden tab |
| A move | A navigation or a layout change | What survives it |

## Always true

### Logic

| The headline | The bug it prevents |
| --- | --- |
| One source of truth per piece of state, and name it out loud | The chip says one filter and the list shows another |
| State a user can refresh, share or bookmark lives in the URL | A link sent on WhatsApp that opens the wrong screen |
| Derive, never sync — no effect that copies a prop into state | The stale value nobody can reproduce |
| Every mutation declares what it invalidates, in the file that fires it | The list that still shows the deleted row |
| Every write is guarded against arriving twice | The double booking from the button clicked twice |
| Parse what the server sends at the boundary; don't trust the type | A field that went nullable on Thursday takes the page down |
| Cancel what the user walked away from — abort in flight on change and unmount | The older search result that overwrites the newer one |
| One place decides the auth answer, and it resumes where the user was | The 401 at step three that dumps them at the start |
| Money is minor units and a currency, never a float, and the charge comes from the server | A total off by a halala, computed twice, differently |
| A date carries its timezone, and "today" is the user's day | A booking on the wrong night |
| Nothing retries by itself except a read | Two records from one failed write |
| The error that reaches a user has been mapped — no raw message, no raw code | "Request failed with status code 500" on a booking screen |

### Fidelity

Holding the frame under the conditions a frame can't show. Not one row is a change
to what was drawn.

| The headline | The bug it prevents |
| --- | --- |
| Every value comes off the frame — spacing, size, radius, weight, colour — through the token the design uses | The 14px that was drawn at 16, and the grey that is nearly the grey |
| Every state the screen can reach is built from the frame drawn for it; a state with no frame is a question, not a guess | The screen nobody drew, shipped as whatever the code happened to render |
| The copy is the design's copy, character for character, in both languages | The string improved on its way into the locale file |
| The layout holds its drawn position while content lands — the space is reserved, nothing jumps | The mis-tap on a button that shifted down 40px |
| Loading, disabled and errors appear where the design puts them, not somewhere global | A page-wide spinner over a screen that drew a button-level one |
| Real data in the drawn layout: a 60-character name, a seven-digit price, an empty string, Arabic-Indic digits | The card that was drawn with "Villa" in it |
| Both directions in the same pass, and numbers never mirror | The Arabic screen that shipped a week later, broken |
| Optimistic only where a rollback is visible and cheap — never on money | A confirmed booking that was never written |
| The keyboard reaches everything the mouse does, and a layer hands focus back | The keyboard user left behind the dialog |
| The error frame carries a mapped message, never a raw one from the server | "Request failed with status code 500" inside the drawn error card |

The direction rules are not a judgement call: `~/.claude/skills/mirror/rules.md` has
what mirrors, what must not, and the three properties that break Arabic without
touching the layout.

## A list

| The headline | The bug it prevents |
| --- | --- |
| Every filter maps to a parameter the server actually supports | A chip that quietly filters nothing |
| "Nothing yet" and "nothing matches" are two different empty states — each from its own frame, and a question when only one was drawn | The dead end rendered from the wrong frame |
| Responses are keyed to their query, and the last query wins — not the last response | Results from a filter the user already changed |
| The count and the rows come from the same response | 24 results, 10 rows, no explanation |
| Page and sort live in the URL; the total comes from the server, never from the page length | Page 3 that reloads as page 1 |
| Loading more never moves what is already on screen | The row that jumps under a finger mid-tap |
| Back into a list keeps the scroll and the results | The user who loses their place every time they open a card |
| Each row is keyed by its id, never by its index | The wrong card expanding after a sort |
| A debounce on the input, never on the submit | The search that fires on every keystroke, or the one that ignores Enter |

## A form

| The headline | The bug it prevents |
| --- | --- |
| Validate on blur, re-validate on change once a field has errored, and validate everything on submit | The error that appears on the first keystroke of an empty field |
| Normalise before validating — trim, strip, and accept Arabic-Indic digits as digits | The phone number that was valid until someone typed it in Arabic |
| Server errors land on the fields they belong to; the rest go to one summary | A field error shown as a toast that disappears before it is read |
| Nothing clears what the user typed — not a failure, not a re-render, not a locale switch | The twelve fields retyped |
| Leaving with unsaved input is confirmed, once, and only when there is input | The accidental back that costs the whole form |
| The submit disables while in flight and not before, and one submit means one request | Three submissions from an impatient user |
| Enter submits, the right keyboard appears, and autofill is not fought | The mobile user typing a phone number on a QWERTY keypad |
| Required and optional are marked the way the frame marks them, on every field | The field the design marked and the build didn't |

## A write that costs

| The headline | The bug it prevents |
| --- | --- |
| The request carries a key the server can recognise as the same attempt | Two bookings, one night, one guest |
| The amount shown is the amount the server will charge, including fees and tax | The price that changed at the payment gateway |
| The breakdown renders every line the frame has, from the server's numbers | The fee row that was drawn and never built |
| Confirm leads to the screen the design says it leads to, and back does not return to the form | The user who confirms twice because the form came back |
| "We don't know yet" is a real state, and it never renders as a failure | A paid booking shown as failed |
| After the write, refetch and show the server's version, with a link to the record | The optimistic confirmation of a record that was never created |
| A failure says whether anything was taken, and what happens next | The user who tries again and pays twice |

## A flow

| The headline | The bug it prevents |
| --- | --- |
| Every step has its own URL | A back button that leaves the flow entirely |
| Entering at a middle step cold either works or redirects with a reason | The blank step three from a pasted link |
| What was gathered survives a refresh, and the plan says where it is kept | Four steps retyped after a tab reload |
| Back is a step back, and forward does not skip a validation | A step five reached without a date |
| Progress says how many steps there are and does not lie when steps are conditional | Step 2 of 3 that turns into step 2 of 5 |
| Only the last step writes; anything earlier writes a draft or nothing | The half record from an abandoned flow |

The thirty flows and journeys in `~/.claude/skills/write-tests/flows.md` are
generated from exactly this: the spine, and what happens between its steps.

## A layer

| The headline | The bug it prevents |
| --- | --- |
| Escape, the backdrop and the close button all do the same thing | The sheet that closes two different ways with two different results |
| Focus goes in, stays in, and comes back to what opened it | The tab key that walks behind the dialog |
| The page underneath does not scroll, and the layer scrolls on its own | The modal that scrolls the page behind it on a phone |
| Two layers never stack | The dialog above the dialog nobody can dismiss |
| If it must be shareable it is a route; if it is not a route, it is not shareable | The "copy link" that lands on the page behind |
| The phone frame is what a phone gets, and the keyboard never covers the submit | The confirm button under the keyboard |
| Closing with unsaved input asks first | The form closed by a stray backdrop tap |

## A map

| The headline | The bug it prevents |
| --- | --- |
| The viewport is state, and it belongs in the URL | The map that resets to the country on every interaction |
| Fetch by bounds, debounced, and cancel the request the user panned away from | Nine requests for one drag, and the results of the wrong one |
| Markers are keyed by id, and a cluster recomputing does not flash | The pin that jumps to another property |
| Results and pins come from one source — a result with no pin is a bug, and so is the reverse | 20 results, 14 pins |
| A result outside the viewport is unreachable; refit the bounds when the results change | The search that finds things nobody can see |
| The map itself never mirrors; its controls do | The Arabic map with the zoom buttons off screen |
| Tiles and geolocation fail visibly | The grey rectangle with no explanation |

## An upload

| The headline | The bug it prevents |
| --- | --- |
| Type and size are checked on the client as a courtesy and on the server as the rule | The 40MB photo that 502s the endpoint |
| Progress, cancel and retry are per file | One failed file that loses the other five |
| A slow network and a big file are the default case | The upload that looks frozen and gets clicked again |
| The preview is what will be saved — orientation included | The photo that was upright until it was uploaded |
| A failed upload does not block the rest of the form | The form nobody can submit because of one image |

## A gate

| The headline | The bug it prevents |
| --- | --- |
| Three answers, not two: signed out, signed in but not allowed, allowed | The permission error rendered as a sign-in prompt |
| The gate resolves once, as early as it can — no flash of the signed-in screen | The half second of somebody else's data |
| The resume target is relative and validated | An open redirect in the sign-in link |
| A token expiring mid-action means one refresh, one retry, then one prompt | The silent failure of everything the user does next |
| Nothing sensitive is in the URL, in storage, or in a log | A booking reference in a query string, in an analytics event, forever |

## A live thing

| The headline | The bug it prevents |
| --- | --- |
| Time comes from the server, not the device | The countdown that is an hour out because the phone clock is |
| A hidden tab does no work | The forty requests that ran while the tab was in the background |
| Polling backs off and has a stop condition | The infinite retry loop against a dead endpoint |
| Expiry is a state change with its own frame, not a redraw | The expired hold that still has a pay button |

## A move

| The headline | The bug it prevents |
| --- | --- |
| What survives the navigation is written down before it is built | The filters that only survive by accident, until a refactor |
| Scroll restoration is decided per route | The long list that reopens at the top |
| A layout change does not remount the subtree holding expensive state | The map that reloads every tile when the list opens |
| The thing that was on screen is still on screen after the change | The card the user was reading, now three rows up |

## Cutting the work

The tasks are not a translation of the acceptance criteria. They are the order in
which this gets built without anybody getting blocked.

- **One task is one review.** A reviewer holds it in their head, and pushing it
  does not break the screen for anybody else.
- **The first task is the one that makes the rest cheap** — the data shape, the
  state decision, the shared component. Never the pretty one.
- **The seams get their own task.** Where step three needs what step one chose, or
  where this feature meets another, that is where the bugs are, and a task that
  owns the seam is how it gets a test.
- **Test ids belong to the task that writes the markup**, named in the task, the way
  `CLAUDE.md` asks. A task that adds ids afterwards is a task that will be skipped.
- **Both directions in the same task** as the markup. There is no right-to-left
  task, ever — a feature with one is a feature that ships broken in Arabic and gets
  fixed in a second PR.
- Six to ten tasks for a feature. Past twelve the ticket wants splitting; under
  three, say so rather than padding it to look thorough.
- A task only a person can clear — copy from the designer, a param from the backend
  — is still a task. Mark it, and name who owns it.
