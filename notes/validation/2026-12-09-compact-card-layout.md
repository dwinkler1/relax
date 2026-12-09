# Compact card layout on short screens

## Findings

Dusk now uses less padding and smaller gaps on text cards when the browser viewport is 640 CSS pixels high or less. Just a thought now asks “Is this thought helpful right now?” Computed font sizes, game mechanics, and text reveal timing match the previous revision.

Chrome measured all 72 catalogue cards at five clock settings per viewport size (04:00, 05:00, 12:00, 17:00, and 22:00). An overflow means the main text extends beyond the space between the title and footer.

| Browser viewport in CSS pixels | Overflows before | Overflows after | Checks per revision |
|---|---:|---:|---:|
| 320 × 568 | 63 | 0 | 360 |
| 375 × 600 | 15 | 0 | 360 |
| 375 × 667 | 0 | 0 | 360 |

## Change impact

The comparison uses pre-edit revision `aa6db8a`. The stylesheet limits the spacing rule to cards with text in the main layout. The same card builders supply the session and catalogue links. Comparing the source files confirmed one changed prompt and one added group of spacing rules. The gesture, game, and reveal timer code matches the earlier revision. Chrome built each of the 72 cards at all 24 clock hours and measured identical font sizes in the header, main text, and footer at the five layout check times.

## Decisions

| Choice | Alternative | Reason | Files |
|---|---|---|---|
| Reduce padding and gaps at heights of 640 CSS pixels or less | Reduce type size or change the reveal sequence | Spacing alone gives most cards enough room and keeps the type and pacing. | `styles.css` |
| Shorten one prompt on Just a thought | Tighten spacing further across every text card | The earlier spacing trial left a single overflow on that card at 320 × 568. | `cards.js` |

## Closeout table

| Row | Result |
|---|---|
| Result | Done. To preview, run `python3 -m http.server 8765 --bind 127.0.0.1` from the directory containing `index.html` and open `http://127.0.0.1:8765`. |
| Needs you | None. The commit stays on local `main`. Publishing requires a separate push. |
| Changed | This commit contains `styles.css`, `cards.js`, and this validation record. |
| Checked | Chrome ran without a visible window and measured the table above against the pre-edit revision. Computed font sizes matched in all 1,080 card, clock, and viewport combinations. `node --check cards.js` and `git diff --check` returned no errors. |
| Cold read | Cold read: 2 rounds, 7 items fixed, 1 standard term kept, 0 open. |
| Not checked | Physical-phone appearance, browsers other than Chrome, touch and keyboard navigation, audio playback, and offline use. The browser measurements used no mouse or keyboard input. |
| Empirical effect | None. |
| Lessons | None. |
