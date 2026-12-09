// Feed engine: one card per screen, a slow glide between cards, and a session
// that ends. Native scroll-snap is not used because its speed cannot be set.

import { makeSession, single, only } from './cards.js';
import { sound } from './audio.js';

// Sky colours from late afternoon to night; cards are spread across them in order.
const SKY = [
  { bg1: '#f6e7d3', bg2: '#f0c9a4', ink: '#4a3328', accent: '#c9694a' },
  { bg1: '#f4dcc4', bg2: '#e9b391', ink: '#4a3026', accent: '#c25f45' },
  { bg1: '#efcdb4', bg2: '#dd9c85', ink: '#46291f', accent: '#b3503f' },
  { bg1: '#e2b3a4', bg2: '#c4837f', ink: '#3d2422', accent: '#9c4340' },
  { bg1: '#80607a', bg2: '#5f4666', ink: '#fbeee4', accent: '#f6cfa8' },
  { bg1: '#6a5279', bg2: '#4b3d63', ink: '#f7ebe4', accent: '#f2c79f' },
  { bg1: '#4a4268', bg2: '#322d4d', ink: '#f1e6e0', accent: '#eac09a' },
  { bg1: '#2a2740', bg2: '#1b1a2c', ink: '#ece2dc', accent: '#e3b88f' },
];

// How bright the stars behind the cards are under each sky colour, 0..1:
// none in the afternoon, a few at sunset, all of them at night.
const STARS = [0, 0, 0, 0.15, 0.45, 0.65, 0.85, 1];

const root = document.documentElement;
const feed = document.getElementById('feed');
const track = document.getElementById('track');
const dots = document.getElementById('dots');
const soundBtn = document.getElementById('sound');
const themeMeta = document.querySelector('meta[name="theme-color"]');

// Seventy stars at fixed random places, denser toward the top of the screen.
// Each glows and dims at its own pace (4 to 9 s); styles.css holds the rest.
const starLayer = document.getElementById('stars');
let starTimer;
starLayer.append(...Array.from({ length: 70 }, () => {
  const s = document.createElement('i');
  const size = 1 + Math.random() * 1.8;
  s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() ** 1.6 * 100}%;width:${size}px;height:${size}px;`
    + `animation-duration:${4 + Math.random() * 5}s;animation-delay:${-Math.random() * 9}s`;
  return s;
}));

const moveMs = () => parseFloat(getComputedStyle(root).getPropertyValue('--move')) || 1300;

let cards = [];
let index = 0;
let busy = false; // true while a glide is running; input is ignored until it ends

function place(dragPx = 0) {
  track.style.transform = `translate3d(0, calc(${-index * 100}dvh + ${dragPx}px), 0)`;
}

function show(i) {
  index = i;
  const card = cards[i];
  for (const [k, v] of Object.entries(card.pal)) root.style.setProperty(`--${k}`, v);
  // Background stars: on a card whose game draws its own stars (data-clear)
  // they are hidden while the card glides in, then come back everywhere but
  // the play area, which is cut out of the star layer.
  const glow = STARS[SKY.indexOf(card.pal)] ?? 0;
  const own = card.el.querySelector('[data-clear]');
  clearTimeout(starTimer);
  starLayer.style.clipPath = '';
  root.style.setProperty('--stars', own ? 0 : glow);
  if (own) starTimer = setTimeout(() => {
    const r = own.getBoundingClientRect();
    const [l, t, rt, b] = [r.left, r.top, r.right, r.bottom].map((v) => `${Math.round(v)}px`);
    // The whole screen, then the play area: with evenodd the second is a hole.
    starLayer.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${l} ${t}, ${rt} ${t}, ${rt} ${b}, ${l} ${b}, ${l} ${t})`;
    root.style.setProperty('--stars', glow);
  }, moveMs() + 100);
  themeMeta.content = card.pal.bg1;
  cards.forEach((c, j) => c.el.classList.toggle('active', j === i));
  [...dots.children].forEach((d, j) => d.classList.toggle('on', j === i));
  place();
  card.start(card.pal);
}

function go(dir) {
  if (busy) return;
  const next = index + dir;
  if (next < 0 || next >= cards.length) { place(); return; } // the feed ends; no wrap-around
  busy = true;
  const prev = cards[index];
  show(next);
  setTimeout(() => { prev.stop(); busy = false; }, moveMs());
}

function build() {
  cards.forEach((c) => c.stop());
  // A link from the all-cards page (?card=Title) opens that one card; "again"
  // on the ending then starts an ordinary session.
  // A group link on the front page (?group=key) opens up to nine cards from
  // that group.
  const query = new URLSearchParams(location.search);
  const want = query.get('card'), group = query.get('group');
  if (want || group) history.replaceState(null, '', location.pathname);
  cards = (want && single(want, build)) || (group && only(group, build)) || makeSession(build);
  track.classList.add('dragging'); // jump to the top without a glide
  track.replaceChildren(...cards.map((c) => c.el));
  dots.replaceChildren(...cards.map(() => document.createElement('i')));
  cards.forEach((c, i) => { c.pal = SKY[c.sky ?? Math.round(i * (SKY.length - 1) / (cards.length - 1))]; });
  busy = false;
  show(0);
  requestAnimationFrame(() => requestAnimationFrame(() => track.classList.remove('dragging')));
}

// ---------- input ----------

// Wheel and trackpad: one gesture moves one card, however long its inertia runs.
// A gesture is over once no wheel event has arrived for 180 ms.
let wheelSum = 0, wheelArmed = false, wheelQuiet = true, wheelTimer;
feed.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (wheelQuiet) { wheelArmed = true; wheelSum = 0; }
  wheelQuiet = false;
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => { wheelQuiet = true; }, 180);
  wheelSum += e.deltaY;
  if (wheelArmed && !busy && Math.abs(wheelSum) > 30) {
    wheelArmed = false;
    go(Math.sign(wheelSum));
  }
}, { passive: false });

// Touch and mouse drag. The card follows the finger at under half speed, which
// is what makes the feed feel heavy; games and buttons keep their own touches.
const DRAG_RATIO = 0.45;
const DRAG_COMMIT = 50; // px of card travel needed to move on
let drag = null;
feed.addEventListener('pointerdown', (e) => {
  if (busy || e.target.closest('[data-play], button, a')) return;
  drag = { y: e.clientY, dy: 0 };
  track.classList.add('dragging');
});
window.addEventListener('pointermove', (e) => {
  if (!drag) return;
  drag.dy = (e.clientY - drag.y) * DRAG_RATIO;
  place(drag.dy);
});
function endDrag() {
  if (!drag) return;
  const { dy } = drag;
  drag = null;
  track.classList.remove('dragging');
  if (dy < -DRAG_COMMIT) go(1);
  else if (dy > DRAG_COMMIT) go(-1);
  else place();
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);

window.addEventListener('keydown', (e) => {
  if (e.target.closest?.('button') && e.key === ' ') return;
  if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(1); }
  if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(-1); }
});

track.addEventListener('click', (e) => { if (e.target.closest('[data-next]')) go(1); });

soundBtn.addEventListener('click', () => sound.toggle());
window.addEventListener('soundchange', (e) => soundBtn.setAttribute('aria-pressed', String(e.detail)));

build();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js');
}
