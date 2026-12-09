// Small DOM helpers shared by the card modules.

// Card text is written for the evening. timely() rewords its time phrases
// for the hour on the device's clock:
//   "tonight" and "this evening" become this morning (05:00 to 11:59), this
//   afternoon (12:00 to 16:59), this evening (17:00 to 21:59) or tonight;
//   in the morning, "tomorrow" becomes "today", because the day is still
//   ahead, and "until morning" becomes "until this afternoon".
// A capital first letter is kept.
export function timely(text) {
  const hour = new Date().getHours();
  const now = hour < 5 || hour >= 22 ? 'tonight' : hour < 12 ? 'this morning' : hour < 17 ? 'this afternoon' : 'this evening';
  const swap = (re, to) => { text = text.replace(re, (m) => (m[0] === m[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to)); };
  if (now === 'this morning') {
    swap(/\buntil morning\b/gi, 'until this afternoon');
    swap(/\bin the morning\b/gi, 'this afternoon');
    swap(/\btomorrow\b/gi, 'today');
  }
  swap(/\b(tonight|this evening)\b/gi, now);
  return text;
}

// Text children pass through timely().
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  }
  el.append(...children.map((c) => (typeof c === 'string' ? timely(c) : c)));
  return el;
}

// '#rrggbb' plus alpha as a canvas colour string.
export function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${Math.max(0, Math.min(1, a))})`;
}

export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// The frame every card shares: kicker and title, a stage, and a footer hint.
// sub is an instruction that stays under the title for the whole card.
export function shell({ kicker, title, hint = '', sub }, stage) {
  return h('section', { class: 'card' },
    h('header', {}, h('p', { class: 'kicker' }, kicker), h('h2', {}, title), ...(sub ? [h('p', { class: 'sub' }, sub)] : [])),
    h('div', { class: 'stage' }, stage),
    h('footer', {}, h('span', {}, hint),
      h('button', { class: 'next', type: 'button', 'aria-label': 'Next card', 'data-next': '' }, '↓')));
}
