# Seven small requests after the sound research (2026-12-09)

## Findings

| Request | What changed | Check and result |
|---|---|---|
| Cairn sounds differ per tap | each stone plays the next of five notes | 7 taps played 294, 370, 494, 330, 440, 294, 370 Hz |
| Instructions stay under the title | the eight breathing and body cards keep a line under the title; the 3 s wait shows "ready" | all eight fit at 320x568; tightest gap 34 px (Widening kindness) |
| GitHub Pages | empty `.nojekyll` added | file is tracked; no deploy was made |
| Sand garden: no drawing over stones | the rake slides round a keep-out ellipse at each stone | five drags aimed across or onto the three stones; no line crossed one |
| Candle drips wax | a drop every 5 to 9 s runs down, sets as a streak, or pools at the foot | three streaks with beads after 28 s |
| "What is yours" renamed | title is "What is up to you"; first step asks "is this up to me?" | references page finds the card under the new title |
| Time phrases follow the clock | `timely()` in `dom.js` rewords text as it is shown | strings changed at 09:00: 35; 14:00: 11; 19:00: 10; 23:00: 1 |
| Index links to the card | each of the 72 titles on the all-cards page opens `./?card=Title` | 72 links for 72 cards; every title builds; an unknown title opens an ordinary session |

Time rules: "tonight" and "this evening" become this morning (05:00 to 11:59), this afternoon (12:00 to 16:59), this evening (17:00 to 21:59) or tonight. In the morning "tomorrow" becomes "today" and "until morning" becomes "until this afternoon".

A linked card opens alone, followed by the ending; "begin again" there starts an ordinary nine-card session.

## Warnings

- The first wax version drew nothing: each drop was deleted on its first frame. Found on the first look, fixed, re-run.
- One line read "this this morning" after substitution; its source was reworded to "Others feel the same tonight."

## Decisions

| Choice | Alternatives | Reason | Paths |
|---|---|---|---|
| "Tomorrow" becomes "today" only before noon | never; also in the afternoon | in the morning the day is still ahead; by afternoon "tomorrow" reads correctly | `dom.js` |
| A linked card opens on a fixed sky (light for the early games, dusk for the rest) | the first sky colour | the later games are drawn for a dark sky | `cards.js`, `app.js` |

## Closeout table

| Row | Content |
|---|---|
| Result | All eight items built and committed |
| Needs you | Read the morning wording |
| Changed | `games.js`, `cards.js`, `dom.js`, `app.js`, `pages.js`, `styles.css`, `references.js`, `sw.js`, `.nojekyll` |
| Checked | The table above |
| Cold read | Morning wording listed in full during the check; one awkward line fixed |
| Not checked | Sounds by ear; a real phone; offline opening of a card link; text on canvas cards at other hours |
| Empirical effect | None |
| Lessons | None |

Five evening-only lines were then reworded so they read the same at any hour: "Carry it with you from here", "the whole town" with "the houses are dust", "without scolding, and rest", "Worries feel urgent in the moment. Most of them can wait", and the hint "CBT: write it down". "Well before bed" stays: it is advice about when to schedule worry time and holds at any hour.

## Group links on the front page

The front page lists the seven groups after "or only:". A link opens `./?group=key`: up to nine cards from that group, then the ending. Cards built per group against the group's size: play 9 of 18, breathe 9 of 9, listen 4 of 4, ask yourself 9 of 14, resilience 9 of 11, try tomorrow 4 of 4, read slowly 9 of 12; no title repeated within a session. An unknown key opens an ordinary session. The front page fits at 320x568 (content 338 px in a 375 px stage). Not checked: playing a whole group session through.
