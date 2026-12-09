// Card builders and the session recipe. A card is { el, start(pal), stop() }:
// start runs when the card glides in, stop when it has left.

import { h, pick, shell } from './dom.js';
import { sound } from './audio.js';
import { GAMES } from './games.js';

// ---------- breathing ----------

// Each phase: [label, seconds, orb scale from, orb scale to].
const SMALL = 0.55;
const BREATHS = {
  box: { title: 'Box breath', hint: 'four counts each side', phases: [
    ['breathe in', 4, SMALL, 1], ['hold', 4, 1, 1], ['breathe out', 4, 1, SMALL], ['rest', 4, SMALL, SMALL]] },
  even: { title: 'Even breath', hint: 'five in, five out', phases: [
    ['breathe in', 5, SMALL, 1], ['breathe out', 5, 1, SMALL]] },
  long: { title: 'Long exhale', hint: 'four in, six out', phases: [
    ['breathe in', 4, SMALL, 1], ['let it go', 6, 1, SMALL]] },
  '478': { title: 'Four, seven, eight', hint: 'in four, hold seven, out eight', phases: [
    ['breathe in', 4, SMALL, 1], ['hold', 7, 1, 1], ['breathe out', 8, 1, SMALL]] },
};

function breath(key) {
  const { title, hint, phases } = BREATHS[key];
  const total = phases.reduce((s, p) => s + p[1], 0);
  const orb = h('div', { class: 'orb' });
  const label = h('div', { class: 'phase' });
  const el = shell({ kicker: 'breathe', title, hint },
    h('div', { class: 'breath' }, h('div', { class: 'halo' }, orb), label));
  let raf, t0, shown;

  function frame(now) {
    let t = ((now - t0) / 1000) % total;
    let i = 0;
    while (t > phases[i][1]) t -= phases[i++][1];
    const [text, secs, from, to] = phases[i];
    const p = (1 - Math.cos(Math.PI * t / secs)) / 2; // ease in and out of each phase
    orb.style.transform = `scale(${from + (to - from) * p})`;
    if (shown !== i) {
      shown = i;
      label.textContent = text;
      label.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900 });
    }
    raf = requestAnimationFrame(frame);
  }

  return {
    el,
    start() { t0 = performance.now(); shown = -1; raf = requestAnimationFrame(frame); },
    stop() { cancelAnimationFrame(raf); },
  };
}

// ---------- text meditations ----------

const TEXTS = [
  { title: 'Arrive', lines: [
    'You don’t have to catch up on anything here.',
    'Feel the weight of the phone in your hand.',
    'Now the weight of the hand itself.',
    'Let your shoulders drop a little.',
    'That is enough for this minute.'] },
  { title: 'Four small things', lines: [
    'Find one thing you can see that is not a screen.',
    'One sound, near or far.',
    'One place where your body rests on something soft.',
    'One slow breath through the nose.',
    'You are here. That is the whole task.'] },
  { title: 'Soften', lines: [
    'Unclench your jaw.',
    'Let your tongue rest.',
    'Loosen the space between your eyebrows.',
    'Let your belly be round.',
    'Nothing needs holding right now.'] },
  { title: 'One good thing', lines: [
    'Think of one small good thing from today.',
    'It can be very small. A warm drink. A kind word.',
    'Stay with it for one breath.',
    'Let that be what the day ends on.'] },
  { title: 'Let it pass', lines: [
    'A thought is arriving. Let it.',
    'You don’t have to follow it.',
    'Watch it drift by like a cloud at dusk.',
    'Another will come. That is fine too.'] },
];

const LINE_GAP = 4200; // ms between lines, slower than reading speed on purpose
const QUESTION_GAP = 7000; // questions get longer, so there is time to answer inwardly

const LEAD_HOLD = 9000; // ms the framing question stands alone before the rest begins

// lead: an opening question that frames the card; ease: a line saying it is
// fine if nothing comes up. Both appear before the numbered lines. more: a
// page that explains the skill, opened from the footer.
function text({ title, lines, hint = '', lead, ease, more }, kicker = 'read slowly', gap = LINE_GAP) {
  const intro = lead ? [h('p', { class: 'lead' }, lead), h('p', { class: 'ease' }, ease)] : [];
  const ps = lines.map((l) => h('p', {}, l));
  const el = shell({ kicker, title, hint }, h('div', { class: 'lines' }, ...intro, ...ps));
  if (more) {
    el.querySelector('footer span').replaceChildren(hint + ' · ',
      h('a', { href: more, target: '_blank', rel: 'noopener noreferrer' }, 'read about it'));
  }
  const all = [...intro, ...ps];
  let timers = [];
  return {
    el,
    start() {
      const wait = intro.length ? LEAD_HOLD : 0;
      timers = [
        ...intro.map((p, i) => setTimeout(() => p.classList.add('on'), 900 + i * 3000)),
        ...ps.map((p, i) => setTimeout(() => p.classList.add('on'), 900 + wait + i * gap)),
      ];
    },
    stop() { timers.forEach(clearTimeout); all.forEach((p) => p.classList.remove('on')); },
  };
}

// ---------- questions to ask yourself ----------

// Self-inquiry prompts adapted from dialectical behaviour therapy (DBT:
// observe and describe, check the facts, wise mind) and cognitive behavioural
// therapy (CBT: catching and reframing an automatic thought). Answered
// silently; nothing is typed or stored.
const NOTHING = 'If nothing comes up, that is fine. Rest here, or scroll on.';
const DBT_SITE = 'https://dialecticalbehaviortherapy.com/mindfulness/';
const NHS_CBT = 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/';

const QUESTIONS = [
  { title: 'Name it', hint: 'DBT: describing emotions',
    more: DBT_SITE + 'describe-your-emotions/',
    lead: 'Is any feeling here with you right now, even a faint one?',
    ease: 'Feeling nothing much is fine too. Then notice what calm or flat is like.',
    lines: [
      'What would I call it, in one word?',
      'Where does it sit in my body?',
      'If it had a weight or a temperature, what would it be?',
      'Can I let it be there for three breaths without fixing it?'] },
  { title: 'Check the facts', hint: 'DBT: emotion regulation',
    more: 'https://en.wikipedia.org/wiki/Dialectical_behavior_therapy#Emotion_regulation',
    lead: 'Is something from today still bothering you?',
    ease: NOTHING,
    lines: [
      'What happened? Only what a camera would have seen.',
      'What have I added to that?',
      'Does the size of the feeling fit the facts?',
      'What is the feeling urging me to do, and would that help?'] },
  { title: 'Two voices and a third', hint: 'DBT: wise mind',
    more: DBT_SITE + 'wise-mind/',
    lead: 'Is there something you feel torn about?',
    ease: NOTHING,
    lines: [
      'What does the feeling say?',
      'What do the plain facts say?',
      'What would the quiet part of me say, the part that has heard both?'] },
  { title: 'The thought behind it', hint: 'CBT: thought record',
    more: NHS_CBT + 'thought-record/',
    lead: 'Did a difficult feeling catch you at some point today?',
    ease: NOTHING,
    lines: [
      'What went through my mind just before the feeling grew?',
      'Is that a fact, or a guess?',
      'What would I say to a friend who thought this?',
      'What is a kinder version that is still true?'] },
  { title: 'What it wants', hint: 'CBT: reframing thoughts',
    more: NHS_CBT + 'reframing-unhelpful-thoughts/',
    lead: 'Is there a feeling you have been pushing away lately?',
    ease: NOTHING,
    lines: [
      'What is this feeling trying to protect?',
      'What do I need right now?',
      'What is the smallest kind thing I can do about it tonight?'] },
];

// ---------- resilience: a Stoic practice a day ----------

// Seven practices in a fixed order. The feed shows one per session and moves
// to the next on a new calendar day, so the course builds over weeks. The last
// line of each is something to try the next day.
const STOIC = [
  { title: 'What is yours', hint: 'after Epictetus', lines: [
    'Some things are up to you: your judgments and your choices. Most other things are not.',
    'Take one worry. Which part of it is yours to do?',
    'Plan to do that part. Set the rest down.',
    'Tomorrow: when something irritates you, ask “is this mine?”'] },
  { title: 'The pause', hint: 'after Epictetus', lines: [
    'A feeling arrives before you have decided anything.',
    'Between the feeling and your reply there is a gap. It is small, and it is yours.',
    'Recall one moment today when you could have used it.',
    'Tomorrow: once, wait a full breath before you answer.'] },
  { title: 'Rehearsal', hint: 'after Seneca', lines: [
    'Picture one small thing that could go wrong tomorrow.',
    'Now watch yourself meet it calmly.',
    'Most of what we dread never comes. What does come, you will have met once already.',
    'Tomorrow: if it happens, remember you have been here before.'] },
  { title: 'The view from above', hint: 'after Marcus Aurelius', lines: [
    'See this room from the ceiling. Then the street. Then the whole town at night.',
    'Keep rising until the coast is a line and the lights are dust.',
    'Your trouble is down there. It is real, and it is small.',
    'Tomorrow: when the day crowds in, rise once to this height.'] },
  { title: 'On loan', hint: 'after Seneca', lines: [
    'Think of someone or something you would miss.',
    'It was never owned, only lent, and it is here tonight.',
    'Let that land as warmth, not fear.',
    'Tomorrow: look at it once as if for the first time.'] },
  { title: 'A little cold', hint: 'after Seneca', lines: [
    'Comfort you can do without cannot be taken from you.',
    'Choose one small discomfort for tomorrow: a cool end to the shower, the stairs, an hour without the phone.',
    'While it lasts, notice that you are fine.',
    'Tomorrow: do it once, on purpose.'] },
  { title: 'Closing the account', hint: 'after Seneca', lines: [
    'What did I do well today?',
    'Where did I lose my calm?',
    'What would I do differently?',
    'Now close the account without scolding. Tomorrow begins the course again.'] },
];

// Which practice is due. Only the step and the day it was shown are stored
// (localStorage key "dusk.stoic"): no streaks, no counts.
function stoicStep() {
  const today = new Date().toDateString();
  let state = {};
  try { state = JSON.parse(localStorage.getItem('dusk.stoic')) || {}; } catch { /* private mode or bad data: start over */ }
  let step = Number.isInteger(state.step) ? state.step : 0;
  if (state.day && state.day !== today) step = (step + 1) % STOIC.length;
  try { localStorage.setItem('dusk.stoic', JSON.stringify({ step, day: today })); } catch { /* not persisted */ }
  return step;
}

// ---------- arrival and end ----------

function arrival() {
  const btn = h('button', { class: 'pill', type: 'button', 'aria-pressed': 'false', onclick: () => sound.toggle() }, 'soft sound');
  window.addEventListener('soundchange', (e) => btn.setAttribute('aria-pressed', String(e.detail)));
  btn.setAttribute('aria-pressed', String(sound.on));
  const el = h('section', { class: 'card' },
    h('header', {}),
    h('div', { class: 'stage' }, h('div', { class: 'plain' },
      h('h1', {}, 'Dusk'),
      h('p', {}, 'A few slow cards, and then it ends. Nothing to like, nothing to keep up with.'),
      btn)),
    h('footer', {}, h('span', {}, 'scroll slowly'),
      h('button', { class: 'next', type: 'button', 'aria-label': 'Next card', 'data-next': '' }, '↓')));
  return { el, start() {}, stop() {} };
}

function ending(restart) {
  const el = h('section', { class: 'card' },
    h('header', {}),
    h('div', { class: 'stage' }, h('div', { class: 'plain' },
      h('h2', {}, 'That’s enough for now.'),
      h('p', {}, 'The feed is over. Put the phone down and keep the quiet a little longer.'))),
    h('footer', {}, h('button', { class: 'pill', type: 'button', onclick: restart }, 'begin again')));
  return { el, start() {}, stop() {} };
}

// ---------- session ----------

// Nine cards that get calmer: play and plain breathing while the sky is light,
// then looking inward, then the day's Stoic practice, then rest.
export function makeSession(restart) {
  const step = stoicStep();
  return [
    arrival(),
    GAMES[pick(['bubbles', 'sand'])](),
    breath(pick(['box', 'even'])),
    text(pick(QUESTIONS), 'ask yourself', QUESTION_GAP),
    GAMES[pick(['pond', 'lanterns'])](),
    breath(pick(['long', '478'])),
    text(STOIC[step], `resilience · ${step + 1} of ${STOIC.length}`, QUESTION_GAP),
    text(pick(TEXTS)),
    ending(restart),
  ];
}
