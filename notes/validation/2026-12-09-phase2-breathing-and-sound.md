# Phase 2: breathing, body and listening cards; brook sound (2026-12-09)

## Findings

The feed draws from 58 cards, up from 48, and the default sound is a synthesised brook over a higher pad. All checks ran in a desktop Chromium pane; nobody has listened to the sound.

| Check | Observed | Expected or comparison |
|---|---|---|
| Cards per group | games 4, breathing and body 9, listen 4, ask yourself 14, Stoic course 11, try tomorrow 4, read slowly 12; total 58 | 48 existing + 10 new |
| 60 generated sessions | 0 errors, 9 cards each, 49 distinct titles | 49: the 48 cards that can appear on one day (58 minus the 10 Stoic steps not due) plus the end screen's heading |
| 40 s offline render of brook, pad and bubbles at master gain 0.5 | peak 0.054, RMS 0.014, largest sample-to-sample jump 0.007 | previous pad and hush: peak 0.107, jump 0.0055; full scale is 1.0 |
| New cards at 375x812, all lines shown | content height at most 373 px in a 567 px stage | content fits the stage |
| New cards at 320x568, all lines shown | "Follow it down" 324 px and "The space between" 313 px in a 323 px stage, after shrinking the circle; "Widening kindness" 339 px, of which the surplus is reserved blank space | content fits the stage |
| "Follow it down" tap logic | first tap shows the last line; turning sound on hides the button and rings the bell again | as designed |
| Sound calls (`toggle`, `note`, `pluck`, `bell`, `breath`, `hum`, `hold`, `release`) | no exception, no console error | none |
| `cards.html` | 58 list items in 7 groups | 58 |
| `references.html` | 41 cards with a source, 59 links, "Research: sound" section present, no console warning for unmatched titles | 6 new cards with a source |
| New reference URLs fetched with `curl` | 7 of 9 returned 200; 2 returned 403 | 9 |
| Offline cache | `dusk-v3` | replaces `dusk-v2` |

The two 403 responses are DOI links to Hindawi (Toussaint 2021) and PNAS (Buxton 2021), which refuse automated requests. Both DOIs were matched to their papers in the scite database during planning.

The first measurement at 320x568 found "Follow it down" 50 px taller than its stage, with the sound button overlapping the footer. The circle and dot are now sized from the screen height (`min(7rem, 11vh)` and `min(5rem, 9vh)`).

## Change impact

Origin: [card-plan.md](../card-plan.md), phase 2. No research data or producers exist in this project.

## Decisions

| Choice | Alternatives | Reason | Paths |
|---|---|---|---|
| Brook replaces the pad-and-hush as the default sound; the pad stays underneath, above 290 Hz | keep the old sound; make the brook optional | water is the best-supported calming sound in the plan's sources; phone speakers carry little below 300 Hz | `audio.js` |
| Rain alternative not built | add a sound picker | the picker's design is not specified | none |
| Box breath and 4-7-8 kept, with a line about skipping the hold | remove them | removal was an open question in the plan | `cards.js` |
| Listening cards take the last slot about one session in five | a tenth card | keeps sessions at nine cards | `cards.js` |
| "Five notes" and "Hand on heart" share the second play slot with two games | a separate slot | same reason | `cards.js` |
| Listening cards show a "turn sound on" button and a visual for each note when sound is off | skip them when sound is off | sound can be switched on after the session is built | `cards.js` |
| The end card fades the ambient sound to silence | leave it playing | the plan's sound change 5 | `cards.js`, `audio.js` |

## Closeout table

| Row | Content |
|---|---|
| Result | Ten cards and the sound changes are built and committed |
| Needs you | Listen to the brook on a laptop and a phone; decide whether to add rain and a sound picker |
| Changed | `audio.js`, `cards.js`, `games.js`, `styles.css`, `references.js`, `pages.js`, `sw.js`, `notes/card-plan.md` |
| Checked | The table above |
| Cold read | Card copy follows the plan's drafts; hints carry the safety lines |
| Not checked | The sound by ear; audible output of each note and the hum; any phone, Safari or Firefox; the new cards inside a real swiped session; links clicked from the page |
| Empirical effect | None |
| Lessons | None |
