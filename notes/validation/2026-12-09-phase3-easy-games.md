# Phase 3: eight easy games (2026-12-09)

## Findings

The feed draws from 66 cards, up from 58, with 12 games in place of 4. All checks ran in a desktop Chromium pane at 375x812 with real pointer clicks and drags.

| Check | Observed | Expected |
|---|---|---|
| Games in the catalogue | 12: 5 marked early (Sand garden, Bubbles, Mirror petals, Wind grass, Cairn), 7 not | 4 existing + 8 new |
| 80 generated sessions | 0 errors, 9 cards each, 57 distinct titles | 57: the 56 cards that can appear on one day (66 minus the 10 Stoic steps not due) plus the end screen's heading |
| Mirror petals | a starting flower is drawn; one dragged stroke appears 8 times | 8-fold symmetry |
| Wind grass | blades drawn along the bottom, leaning after a drag | bends and springs back |
| Cairn | 2 starting stones; after 6 taps a stack of 7 stands and the lowest is sinking | lowest sinks once there are more than 7 |
| Tide | water edge moves between screenshots; two taps on dry sand left two prints | 10 s cycle, prints on dry sand |
| Fireflies | 16 glows drifting and blinking | gathering round a still finger was not exercised |
| Embers | 13 coals glowing | warming under a held finger was not exercised |
| Constellation | three touched stars joined by two lines | each touched star joins the one before |
| Lights out | 20 lit windows; two touched windows went dark and stars appeared | stars increase as windows go out |
| `cards.html` | "66 cards in 7 groups", Games group lists 12 | 66 |
| Offline cache | `dusk-v4`; install now requests each file with `cache: 'reload'` | replaces `dusk-v3` |

One console error appeared during testing, `GAMES.filter is not a function`, from a page load that mixed the old `games.js` from the browser's HTTP cache with the new `cards.js`. It did not recur after the files were refetched. The service worker's install step now bypasses the HTTP cache so a new cache version cannot be built from mixed files.

The pane's tools cannot hold a pointer down, so the two games that respond to a held, still finger (Fireflies, Embers) were seen only in their untouched state.

## Change impact

Origin: [card-plan.md](../card-plan.md), phase 3. No research data or producers exist in this project.

## Decisions

| Choice | Alternatives | Reason | Paths |
|---|---|---|---|
| The first play slot draws from five games drawn in dark ink for a light sky; the second from the other seven plus "Five notes" and "Hand on heart" | a third game slot late in the session | keeps sessions at nine cards; glowing games need a dark sky | `games.js`, `cards.js` |
| Tide uses the breathing card's noise band as surf | a separate surf sound | same sound shape, already built and level-checked | `games.js` |
| Reduced motion halves the speed of every game | also replace drift with fades | one change covers all games | `games.js` |
| `GAMES` is now a list of `{ title, hint, early, make }` | keep the keyed object and a separate info list | the session recipe filters by `early` | `games.js`, `cards.js` |

## Closeout table

| Row | Content |
|---|---|
| Result | Eight games built, run and committed |
| Needs you | Try Fireflies and Embers with a held finger; say whether late games should get a slot nearer the end |
| Changed | `games.js`, `cards.js`, `styles.css`, `sw.js`, `notes/card-plan.md` |
| Checked | The table above |
| Cold read | Hints follow the plan's wording |
| Not checked | Held-finger behaviour in Fireflies and Embers; touch on a real phone; the long-press menu block on iOS; the reduced-motion setting; frame rate on a phone; Tide's surf by ear |
| Empirical effect | None |
| Lessons | None |
