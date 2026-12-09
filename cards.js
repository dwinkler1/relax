// Card builders and the session recipe. A card is { el, start(pal), stop() }:
// start runs when the card glides in, stop when it has left.

import { h, pick, shell } from './dom.js';
import { sound } from './audio.js';
import { GAMES, GAME_INFO } from './games.js';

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
  { title: 'Only this hour', hint: 'after Marcus Aurelius', lines: [
    'Your mind is carrying the whole week at once.',
    'Put it down.',
    'Ask only: what, in this hour, can I not bear?',
    'Often the answer is nothing.',
    'The rest has not arrived.'] },
  { title: 'The quiet place', hint: 'after Marcus Aurelius', lines: [
    'People look for peace at the sea, or in the hills.',
    'You carry a quieter place than those.',
    'It is the part of you that watches and chooses.',
    'Little reaches it without your leave.',
    'You can go there now.'] },
  { title: 'The second arrow', hint: 'from an early Buddhist teaching, the Sallatha Sutta', lines: [
    'Something hurt today. That was the first arrow.',
    'The second is what we add: the replaying, the blame, the why me.',
    'The first one you could not dodge.',
    'The second you can set down, at least for tonight.'] },
  { title: 'The empty boat', hint: 'after the Zhuangzi, chapter 20', lines: [
    'A boat drifts across the river and bumps into yours.',
    'If it is empty, you push off and carry on.',
    'If someone is in it, you shout.',
    'The bump was the same.',
    'Cross tomorrow a little emptier yourself.'] },
  { title: 'Kind to yourself', hint: 'self-compassion break',
    more: 'https://ggia.berkeley.edu/practice/self_compassion_break', lines: [
    'This is a hard moment.',
    'Hard moments are part of being a person. Others feel this tonight too.',
    'Rest a hand somewhere comforting, if you like.',
    'What would you say to a friend who felt this way?',
    'Try saying it to yourself. If it feels like too much, skip it.'] },
  { title: 'Riding the urge', hint: 'urge surfing',
    more: 'https://healthy.kaiserpermanente.org/health-wellness/health-encyclopedia/he.learning-about-urge-surfing.aco0045', lines: [
    'There may be a pull right now, to check something or scroll on.',
    'Where do you feel it in your body?',
    'An urge rises like a wave, peaks, and passes.',
    'You do not have to fight it or obey it. Just watch it move.'] },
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
    el.querySelector('footer span').replaceChildren(hint ? hint + ' · ' : '',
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
  { title: 'Fears ahead of time', hint: 'after Seneca',
    lead: 'Is there something you are dreading?',
    ease: NOTHING,
    lines: [
      'Is this happening now, or only expected?',
      'What is my actual evidence it will happen?',
      'If it is uncertain, which reading is kinder?',
      'Can it wait until morning?'] },
  { title: 'The good around you', hint: 'after Marcus Aurelius',
    lead: 'Who around you has something you admire?',
    ease: NOTHING,
    lines: [
      'Who near me is patient?',
      'Who is generous without making a show of it?',
      'Who keeps going quietly?',
      'Which of these could I borrow tomorrow?'] },
  { title: 'Enough for tonight', hint: 'after Epicurus',
    lead: 'What did you want today?',
    ease: NOTHING,
    lines: [
      'What did I want that I truly needed?',
      'What was pleasant, but fine to go without?',
      'Which want has no finish line, however much I get?',
      'What do I already have tonight that is enough?'] },
  { title: 'Not yet decided', hint: 'after Sextus Empiricus',
    lead: 'Is there something you feel you must decide tonight?',
    ease: NOTHING,
    lines: [
      'What am I sure of that I cannot really know?',
      'What would the opposite case sound like?',
      'Could I leave this one open until morning?'] },
  { title: 'Glad for them', hint: 'mudita, a Buddhist word for joy in others’ joy',
    lead: 'Did someone you know have something go well lately?',
    ease: NOTHING,
    lines: [
      'Can I picture their face when it happened?',
      'Is there a little envy here? It is allowed to stay.',
      'Can I be glad alongside them, for one breath?'] },
  { title: 'Just a thought', hint: 'ACT: defusion',
    more: 'https://contextualscience.org/cognitive_defusion_deliteralization',
    lead: 'What is your mind telling you right now?',
    ease: NOTHING,
    lines: [
      'Can I put “I’m having the thought that” in front of it?',
      'Does it feel any different said that way?',
      'Is this thought useful tonight, whether or not it is true?',
      'Could I let it sit there without answering it?'] },
  { title: 'From a step back', hint: 'self-distancing',
    more: 'https://ggia.berkeley.edu/practice/gaining_perspective_on_negative_events',
    lead: 'Is something from today still close to you?',
    ease: NOTHING,
    lines: [
      'Using my own name: what is this person upset about?',
      'What would I tell them if they were a friend?',
      'How might they see tonight a year from now?'] },
  { title: 'Tomorrow’s list', hint: 'CBT for sleep',
    more: 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-fall-asleep-faster-and-sleep-better/',
    lead: 'Is anything still open from today?',
    ease: NOTHING,
    lines: [
      'Which one thing is my mind most afraid of forgetting?',
      'What is the very first step, small enough to do tomorrow?',
      'When tomorrow will I do it?',
      'Can the rest wait for paper in the morning?'] },
  { title: 'Three good things', hint: 'positive psychology',
    more: 'https://ggia.berkeley.edu/practice/three-good-things',
    lead: 'Did anything go well today, even something small?',
    ease: NOTHING,
    lines: [
      'What was better than it could have been?',
      'Why did it happen?',
      'Who or what helped?',
      'Is there a second one, or a third?'] },
];

// ---------- resilience: a Stoic practice a day ----------

// Eleven practices in a fixed order. The feed shows one per session and moves
// to the next on a new calendar day, so the course builds over weeks. The last
// line of each is something to try the next day.
const STOIC = [
  { title: 'What is yours', hint: 'after Epictetus', lines: [
    'Some things are up to you: your judgments and your choices. Most other things are not.',
    'Take one worry. Which part is up to you?',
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
  { title: 'On loan', hint: 'after Epictetus', lines: [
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
    'Now close the account without scolding, and sleep.'] },
  { title: 'If nothing prevents', hint: 'after Seneca', lines: [
    'Every plan has a quiet second half: if nothing prevents it.',
    'You choose the aim and the effort. The outcome was never promised.',
    'Held this way, a change is a turn in the road.',
    'Tomorrow: pick one plan and add, under your breath, “if nothing prevents it.”'] },
  { title: 'Plain description', hint: 'after Marcus Aurelius', lines: [
    'The thing you crave or dread has a plain description.',
    'A message is words on glass. A meeting is people talking in a room.',
    'Described plainly, things take up the room they deserve.',
    'Tomorrow: when something looms large, describe it in the plainest words you can.'] },
  { title: 'Fuel for the fire', hint: 'after Marcus Aurelius', lines: [
    'Something stood in your way today.',
    'A fire does not go around what is thrown on it. It burns it and grows.',
    'The delay asks for patience. The hard person asks for fairness.',
    'Tomorrow: when you are blocked, ask what the block is asking you to practise.'] },
  { title: 'Drawing circles in', hint: 'after Hierocles', lines: [
    'Picture yourself at the centre of rings: family, friends, neighbours, strangers, everyone.',
    'Care fades as the rings widen. That is ordinary.',
    'The practice is to pull each ring one step closer.',
    'Tomorrow: treat one stranger as you would a neighbour.'] },
];

// ---------- other practices ----------

// Same shape as a Stoic step (three lines and something to try the next day)
// but drawn at random, not in sequence.
const PRACTICES = [
  { title: 'One time, one meeting', hint: 'ichi-go ichi-e, from the Japanese tea tradition', lines: [
    'This evening has never happened before.',
    'Tea hosts in Japan prepare each gathering as if it were the only one.',
    'It will not come again in quite this way, and it is here now.',
    'Tomorrow: treat one ordinary meeting as if it will not come round again.'] },
  { title: 'Worry can wait', hint: 'CBT: worry time',
    more: NHS_CBT + 'tackling-your-worries/', lines: [
    'Worries feel urgent at night. Most of them keep until daylight.',
    'You do not have to solve this one now.',
    'Tell it: not now, I will come back to you.',
    'Tomorrow: pick fifteen minutes in the day to worry on purpose, well before bed.'] },
  { title: 'If, then', hint: 'if-then planning',
    more: 'https://en.wikipedia.org/wiki/Implementation_intention', lines: [
    'Staying up later than you meant to is common. It is not a character flaw.',
    'A plan works better than a promise when it names the moment.',
    'Pick your moment: after brushing your teeth, or when the clock shows a time.',
    'Tomorrow: when that moment comes, the phone goes on the charger, away from the bed.'] },
  { title: 'One small thing', hint: 'behavioural activation',
    more: 'https://en.wikipedia.org/wiki/Behavioral_activation', lines: [
    'Mood often follows what we do, more than the other way round.',
    'Think of one small thing that usually leaves you a little better.',
    'Make it tiny: ten minutes outside, a call, something you like.',
    'Tomorrow: do that one thing, at a time you choose now.'] },
];

// Picks a card that was not shown recently. The titles of recent picks are
// kept per pool in localStorage key "dusk.recent"; a card can return once
// about 60% of its pool has been shown since.
function fresh(pool, key) {
  let recent = {};
  try { recent = JSON.parse(localStorage.getItem('dusk.recent')) || {}; } catch { /* private mode or bad data: no memory */ }
  const seen = Array.isArray(recent[key]) ? recent[key] : [];
  const unseen = pool.filter((c) => !seen.includes(c.title));
  const card = pick(unseen.length ? unseen : pool);
  recent[key] = [...seen, card.title].slice(-Math.floor(pool.length * 0.6));
  try { localStorage.setItem('dusk.recent', JSON.stringify(recent)); } catch { /* not persisted */ }
  return card;
}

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
      btn,
      h('nav', { class: 'faint' },
        h('a', { href: 'cards.html' }, 'all cards'), ' · ',
        h('a', { href: 'references.html' }, 'references')))),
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

// ---------- catalogue ----------

// Every card by group, for the index and references pages. Each entry has a
// title and may have hint (the footer credit) and more (an explainer link).
export const CATALOG = [
  { group: 'Games', cards: GAME_INFO },
  { group: 'Breathing', cards: Object.values(BREATHS) },
  { group: 'Ask yourself', cards: QUESTIONS },
  { group: 'Resilience: the Stoic course', cards: STOIC, ordered: true },
  { group: 'Try tomorrow', cards: PRACTICES },
  { group: 'Read slowly', cards: TEXTS },
];

// ---------- session ----------

// Nine cards that get calmer: play and plain breathing while the sky is light,
// then looking inward, then the day's Stoic practice, then rest. The last slot
// before the end is a text meditation or, about one time in four, a practice.
export function makeSession(restart) {
  const step = stoicStep();
  const closing = Math.random() < 0.25
    ? text(fresh(PRACTICES, 'practices'), 'try tomorrow', QUESTION_GAP)
    : text(fresh(TEXTS, 'texts'));
  return [
    arrival(),
    GAMES[pick(['bubbles', 'sand'])](),
    breath(pick(['box', 'even'])),
    text(fresh(QUESTIONS, 'questions'), 'ask yourself', QUESTION_GAP),
    GAMES[pick(['pond', 'lanterns'])](),
    breath(pick(['long', '478'])),
    text(STOIC[step], `resilience · ${step + 1} of ${STOIC.length}`, QUESTION_GAP),
    closing,
    ending(restart),
  ];
}
