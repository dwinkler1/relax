// Renders cards.html (every card by group) and references.html (sources per
// card), both from the same card data the feed uses.

import { CATALOG } from './cards.js';
import { REFS, RESEARCH } from './references.js';
import { h } from './dom.js';

const main = document.querySelector('main');
const link = (label, url) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, label);

function head(title, intro, other) {
  main.append(
    h('a', { class: 'back', href: './' }, '← back to Dusk'),
    h('h1', {}, title),
    h('p', { class: 'intro' }, intro, ' ', other));
}

function cardsPage() {
  const total = CATALOG.reduce((n, g) => n + g.cards.length, 0);
  head('All cards',
    `${total} cards in ${CATALOG.length} groups. A session shows seven of them.`,
    h('a', { href: 'references.html' }, 'References'));
  for (const { group, cards, ordered } of CATALOG) {
    main.append(h('h2', {}, `${group} · ${cards.length}`),
      h(ordered ? 'ol' : 'ul', {}, ...cards.map((c) =>
        h('li', {}, h('b', {}, h('a', { href: `./?card=${encodeURIComponent(c.title)}` }, c.title)), h('span', {}, [c.intro, c.hint].filter(Boolean).join(' · '))))));
  }
}

function referencesPage() {
  head('References',
    'Where each card comes from. The philosophy cards paraphrase their sources; they do not quote them. '
      + 'The studies tested longer or repeated practice, not one card, so a card is not a treatment.',
    h('a', { href: 'cards.html' }, 'All cards'));

  // Data check: a reference whose title matches no card would never be shown.
  const titles = new Set(CATALOG.flatMap((g) => g.cards.map((c) => c.title)));
  const orphans = Object.keys(REFS).filter((t) => !titles.has(t));
  if (orphans.length) console.warn(`references.js: ${orphans.length} title(s) match no card:`, orphans);

  for (const { group, cards } of CATALOG) {
    const rows = cards
      .map((c) => [c, [...(REFS[c.title] || []), ...(c.more ? [[`Explainer at ${new URL(c.more).hostname.replace('www.', '')}`, c.more]] : [])]])
      .filter(([, refs]) => refs.length);
    if (!rows.length) continue;
    main.append(h('h2', {}, group),
      h('ul', {}, ...rows.map(([c, refs]) =>
        h('li', {}, h('b', {}, c.title), ...refs.map(([label, url]) => h('span', {}, link(label, url)))))));
  }
  for (const { topic, items } of RESEARCH) {
    main.append(h('h2', {}, `Research: ${topic.toLowerCase()}`),
      h('ul', {}, ...items.map(([label, url, note]) =>
        h('li', {}, h('span', {}, link(label, url)), h('small', {}, note)))));
  }
}

if (document.body.dataset.page === 'cards') cardsPage();
else referencesPage();
