// Small DOM helpers shared by the card modules.

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  }
  el.append(...children);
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
