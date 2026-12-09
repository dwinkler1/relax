# Phase 4: six games, lead-ins and tap-to-reveal (2026-12-09)

## Findings

The app has 72 cards, up from 66, with 18 games. Every breathing card now waits before it starts, and a tap on a text card reveals its next line. Checks ran in a desktop Chromium pane at 375x812. Held and dragged touches were sent as pointer events from page script, which works because a pointer that cannot be captured no longer stops a game.

| Check | Observed | Expected |
|---|---|---|
| Catalogue | 72 cards; 18 games, 8 of them marked early | 66 + 6 |
| 100 generated sessions | 0 errors, 9 cards each, 63 distinct titles | 63: the 62 cards that can appear on one day (72 minus the 10 Stoic steps not due) plus the end screen's heading |
| Branch, pointer held 17 s and moved once | a trunk that forks into a crown of about 20 tips bending toward both pointer positions | grows toward the finger and forks |
| Singing bowl, one turn in 5 s (1.3 rad/s) | rim glows and ripples run inward | full effect between 0.2 and 2.5 rad/s |
| Singing bowl, 14 turns in 4 s (22 rad/s) | no glow, no ripples | nothing above 4.5 rad/s |
| Candle after 4 s with a pointer to the left of the flame | flame lit, smoke leaning right | smoke bends away from the finger |
| Like water, two stones added | three stones, leaves and streaks crossing, both lines shown along the top | leaves flow around stones |
| Mend with gold, two horizontal passes | every touched crack segment gold, untouched ends still dark | gold where traced |
| Name and let pass, grid of taps | five thoughts labelled worrying, judging, wanting, remembering, planning | labels in turn |
| Fireflies, pointer held still 6 s | all glows clustered round the pointer | gather after 0.6 s of stillness |
| Embers, pointer held 5 s | coals near the pointer brighter, two sparks rising | warm near the finger |
| Tense and let go, label and orb scale over time | "make two fists" still at 1.00 until 3 s, 0.74 at 6 s; "let go" 0.60 at 8.5 s; "lift your shoulders" still at 1.00 at 24.5 s, 0.86 at 26 s | 3 s before the first count, 1 s before the others |
| Long exhale, label over time | "four in, six out" at 2.8 s, "breathe in" at 3.3 s | summary for 3 s, then the exercise |
| Tap on "One slow sigh" | lines shown 0, then 1 and 2 after two taps; a 100 px drag added none; the third came by timer 4.6 s later | a tap reveals one line; a drag does not |
| New reference URLs fetched with `curl` | 3 of 3 returned 200 | 3 |
| Console errors | none | none |

Two Branch runs showed almost no growth. A frame counter on the third run read 1,079 frames in 9 s and the tree grew fully, so the short runs are attributed to the test tab not drawing frames at the time; this was not confirmed directly.

The first Branch drawing had every fork turning back onto the trunk's line, so the tree was one beaded stroke. Forks now aim to one side of the finger and segments are drawn opaque.

## Change impact

Origin: [card-plan.md](../card-plan.md), phase 4, plus three requests made during the build. No research data or producers exist in this project.

## Decisions

| Choice | Alternatives | Reason | Paths |
|---|---|---|---|
| Lead-in is 3 s on every breathing card and shows a summary such as "four in, six out" | show the first instruction; a countdown | the summary explains the whole pattern, which the first instruction does not | `cards.js` |
| No pause between phases of the plain breathing patterns | 1 s between phases as in "Tense and let go" | a pause would change the tested breathing pace | `cards.js` |
| Tap-to-reveal applies to text cards only | also canvas cards and breathing lines | a tap on a canvas is game input; breathing lines follow the breath | `cards.js` |
| "Name and let pass" gives its labels in turn | let the user choose a label | choosing needs a menu; the naming is done in the head | `games.js` |
| The bowl's tone is two sines 1.1 Hz apart and a third harmonic, peak gain 0.05 | a sampled bowl | no audio files in this app | `audio.js` |

## Closeout table

| Row | Content |
|---|---|
| Result | Six games, lead-ins and tap-to-reveal built, run and committed |
| Needs you | Listen to the singing bowl; say whether 3 s is the right lead-in |
| Changed | `games.js`, `cards.js`, `audio.js`, `styles.css`, `references.js`, `sw.js`, `notes/card-plan.md` |
| Checked | The table above |
| Cold read | Hints and lines follow the plan's wording |
| Not checked | Any sound by ear, including the bowl; a real finger on a phone; the candle's full 90 s and the dark card after it; the lead-in on the other six breathing cards one by one; the references page reopened; Safari and Firefox |
| Empirical effect | None |
| Lessons | None |
