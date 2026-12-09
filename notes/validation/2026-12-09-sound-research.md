# Sound tuned to the research on relaxing sound (2026-12-09)

## Findings

Two research passes (music and ambient sound; touch-feedback sounds) found that the supported levers are low-arousal cues: quiet, no sudden level changes, few events and no pulse, a dark spectrum, consonance. They found no support for a special tempo, a special noise colour, or any tuning. How much a listener likes a sound predicted "sleep-inducing" ratings far better than its acoustic features did (77% of variance against 33%, Kirk 2025), so a choice of sounds has more support than further tuning.

Touch sounds are kept. The research found the existing touch note (sine, 294 to 988 Hz, 60 ms attack, decaying) already where the evidence points.

| Change | Before | After | Basis |
|---|---|---|---|
| Brook body low-pass | 2400 Hz | 1800 Hz | brightness predicts tension and less sleep-inducing ratings (McAdams 2017; Kirk 2025) |
| Brook trickle band | centred 3200 Hz | centred 1900 Hz, cut above 2500 Hz | sounds rated harshest at 2.5 to 5.5 kHz (Kumar 2008) |
| Brook bubbles | 1.5 to 6 a second | 0.8 to 3 a second | sleep music is sparser, with no pulse (Scarratt 2023) |
| Pad notes | D4, A4, D5, E5 | D4, A4, D5 | E5 was 72 Hz from D5, inside one critical band (roughness; textbook psychoacoustics, no source checked) |
| Pad swell depth | 60% of each voice | 40% | loudness change drives arousal (Dean 2011) |
| Touch and chime notes | equal gain at all pitches | 3 dB quieter per octave above D4 | ear more sensitive toward 2 to 5 kHz; the slope is an estimate |
| Touch notes at once | unlimited | at most 4, at least 120 ms apart | listeners follow about three same-timbre voices (Huron 1989); the 120 ms is an estimate |
| Bell partials | 440, 880, 1214 Hz | 440, 880, 1320 Hz | harmonic spectra preferred (McDermott 2010) |
| Auto-off | none | fades over 1 minute after 30 minutes | all-night pink noise cut REM sleep (Basner 2026, n = 25); 30 minutes is a choice, not a finding |

Measured on a 40 s offline render of brook, pad and bubbles at master gain 0.5:

| Measure | Before | After |
|---|---|---|
| Peak (full scale 1.0) | 0.055 | 0.047 |
| RMS | 0.0141 | 0.0131 |
| Largest sample-to-sample jump | 0.0068 | 0.0056 |
| Share of energy between 2.5 and 5.5 kHz | 4.64% | 3.27% |

Every sound call (toggle, eight notes in quick succession, pluck, bell, bowl, breath, hold, release) ran without an exception or console error. The references page lists 10 sound studies.

## Reference checks

All 8 newly cited DOIs matched their papers in the scite database; none is retracted or in a flagged journal. Five return a page to `curl` and three (JASA, JSTOR, Oxford) refuse automated requests. Scite flagged later work disagreeing with three: for McAdams 2017 the disagreement is about pleasantness by register, not arousal; for McDermott 2010 it is a preprint, which the journal-rank rule sets below Current Biology; for Huron 1989 it concerns error detection in ensembles. None changes a decision here.

The research reports rest mostly on abstracts. One conflict was left unresolved by leaving the setting alone: whether lower pitch is calmer (Dickson & Schubert 2020, Musicae Scientiae) or more arousing (Gomez & Danuser 2007, Emotion). Emotion is the higher-ranked journal, and phone speakers rule out lower notes in any case.

## Decisions

| Choice | Alternatives | Reason | Paths |
|---|---|---|---|
| Touch notes stay pure sines | add a 2nd and 3rd harmonic, as one research pass suggested | harmonics raise brightness, which the same evidence links to tension; the suggestion's levels were that pass's own estimates | `audio.js` |
| No echo or reverb | a short room echo | one study of 20 people | `audio.js` |
| No tempo slowing | slow the bubbles across a session | heart rate did not follow tempo (Van Dyck 2017) | none |
| No choice of sounds yet | brook, rain, pad only, silence | needs a control whose design is not decided | none |

## Closeout table

| Row | Content |
|---|---|
| Result | Nine sound changes applied, measured and committed; touch sounds kept |
| Needs you | Listen; decide whether to add a choice of sounds; say whether 30 minutes is the right auto-off |
| Changed | `audio.js`, `references.js`, `sw.js` |
| Checked | The tables above |
| Cold read | Reference notes say what each study found and what was done about it |
| Not checked | Anything by ear; the auto-off timer was not waited out; phone speakers; the papers' full texts |
| Empirical effect | None |
| Lessons | None |
