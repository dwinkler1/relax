# Dusk card wording

## Findings

Revised 53 of the 72 cards in the Dusk relaxation game catalogue, plus the opening and ending cards. Breathing instructions spell out the counts, games name the gesture, and reflection prompts use gentler, plainer language. Only displayed strings changed in the game code.

## Change impact

The 9 December card review and Daniel’s request to apply it authorized the copy changes. The starting revision was `35aeb06`. The card builders use the text in `cards.js` and `games.js` for the feed. The All Cards and References pages use the same catalogue. All 72 catalogue titles and their order matched the starting revision. A comparison of both JavaScript files after ignoring string literal values matched exactly. This covers phase durations, line reveal delays, card order, and game controls.

The clock rules use “this morning” from 05:00, “this afternoon” from noon, “this evening” from 17:00, and “tonight” from 22:00 through 04:59. In the morning, “tomorrow” becomes “today” and “until morning” becomes “until this afternoon”.

## Decisions

| Choice | Alternative | Reason | Files |
|---|---|---|---|
| Use short instructions with a named action | Keep the longer sample wording | Several long drafts extended the text beyond the middle of the card at 320 × 568 pixels. Shorter wording fit at least as well as the starting copy. | `cards.js`, `games.js` |
| Ask “When could I take that first step?” | Keep “When tomorrow will I do it?” | One line reads naturally both when the card is titled Today’s list and when it is titled Tomorrow’s list. | `cards.js` |

## Closeout table

| Row | Result |
|---|---|
| Result | Done. To open Dusk locally, run `python3 -m http.server 8765 --bind 127.0.0.1` from the directory containing `index.html` and open `http://127.0.0.1:8765`. |
| Needs you | None. The commit is local. Publishing it is a separate action. |
| Changed | This commit contains the card text in `cards.js` and `games.js`, plus this validation record. |
| Checked | `node --check` passed on both edited modules. `git diff --check` found zero whitespace errors. Chrome ran without a visible window, loaded the game and built all 72 catalogue cards at each of the 24 hours. At 05:00, 12:00, 17:00 and 22:00, respectively, 28, 6, 5 and 1 catalogue strings changed from their source wording, compared with 34, 10, 9 and 1 before the edits. All four clock transitions matched the existing rules. |
| Checked | On a 320 × 568 pixel screen, compared the height and position of the main text with the space below the title and above the footer. Text extended beyond that space in 63 of 360 combinations of 72 cards and five clock settings (04:00, 05:00, 12:00, 17:00 and 22:00), down from 68 of 360. No card’s text extended farther than before. The largest remaining overrun was 87 pixels on Just a thought, the same as before. |
| Cold read | Cold read: 2 rounds, 6 items fixed, 1 standard term kept, 0 open. |
| Not checked | Playing through with touch or keyboard, listening to audio, offline use, or appearance on a physical phone. The browser check used layout measurements and sent no mouse or keyboard input. |
| Empirical effect | None. |
| Lessons | None. |
