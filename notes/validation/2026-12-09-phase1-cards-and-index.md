# Phase 1 cards and index pages (2026-12-09)

## Findings

The feed now draws from 48 cards, up from 25, and has two new pages linked faintly from the first card: `cards.html` lists every card by group and `references.html` lists each card's sources with links.

| Check | Observed | Expected |
|---|---|---|
| Cards per group | games 4, breathing 4, ask yourself 14, Stoic course 11, try tomorrow 4, read slowly 11; total 48 | 25 existing + 23 new |
| Cards per session | 9 | 9 |
| Variety over 40 generated sessions | 14 distinct question cards; 15 distinct closing cards, including all 4 practices | 14; 15 |
| Repeat list sizes in `localStorage` key `dusk.recent` | questions 8, texts 6, practices 2 | 60% of each pool, rounded down |
| `references.html` | 35 cards with at least one source, 50 links, 0 that are not https; no console warning for unmatched titles | every title in `references.js` matches a card |
| Reference URLs fetched with `curl` | 25 of 31 returned 200; 6 returned 403 | 31 |
| Explainer links on the new psychology cards | 10 of 10 returned 200 | 10 |
| Offline cache | `dusk-v2`, replacing `dusk-v1` | new cache holds the four new files |

The six 403 responses are DOI links that resolve to the American Psychological Association, Sage and Taylor & Francis, which refuse automated requests. Five of those six DOIs were matched to their papers in the scite database earlier; `10.1037/a0017127` (Bowen & Marlatt 2009) was read from PubMed by a research pass and not rechecked.

Source locations confirmed by reading the public-domain page: Enchiridion 1, 4, 11 and 20; Seneca Letters 18 and 91; Meditations 9.30; On Anger book 3 (the nightly review); Zhuangzi chapter 20 in the Giles translation. That check found "On loan" comes from Epictetus, so its credit was corrected.

## Change impact

Origin: [card-plan.md](../card-plan.md), phase 1. No research data or producers exist in this project.

## Decisions

| Choice | Alternatives | Reason | Paths |
|---|---|---|---|
| Skip P9 "Five things here" | build it; replace "Four small things" with it | it repeats an existing card | `cards.js` |
| Non-Stoic practices share the last slot before the end, shown about one session in four | a tenth card per session | keeps sessions at nine cards | `cards.js` |
| Recently shown titles kept per pool in `localStorage` | no memory; random only | with 14 questions a repeat within days was likely | `cards.js` |
| Index pages are separate HTML files rendered from the feed's own card data | overlays inside the feed; hand-written lists | plain scrolling pages; cannot drift from the cards | `cards.html`, `references.html`, `pages.js` |
| Sources live in `references.js`, keyed by card title, with a console warning for a title that matches no card | a `refs` field on every card | keeps `cards.js` readable | `references.js`, `pages.js` |
| "Closing the account" no longer says the course begins again | leave it | it is now step 7 of 11 | `cards.js` |

## Closeout table

| Row | Content |
|---|---|
| Result | Done. `python3 -m http.server 8765 --bind 127.0.0.1`, then open `http://localhost:8765`. |
| Needs you | Whether to replace "Four small things" with the 5-4-3-2-1 version. Nothing was pushed. |
| Changed | One commit with the cards, pages and this record. |
| Checked | The table under Findings. |
| Cold read | Cold read: no open items. |
| Not checked | The 23 new cards were not each viewed on a phone-sized screen; the longest may crowd a small phone. Links were not clicked from inside the page. Not run on a phone, in Safari or Firefox. |
| Empirical effect | None. |
| Lessons | None. |
