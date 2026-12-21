// Special weeks' look: an emblem for each holiday or event, and the explorer
// cards collected by digging up a treasure during one (see specialWeekFor).
import { SPECIALS } from './engine.js';
import { t } from './i18n.js';

const PATHS = {
  xmas: '<path d="M12 2.5 16.5 9H14l3.5 5H15l3.5 5h-13L9 14H6.5L10 9H7.5z"/><path d="M12 19v3"/><circle cx="12" cy="2.6" r="1.2" class="fill"/>',
  lny: '<path d="M10 2.5h4M12 2.5V5"/><path d="M7 8.5C7 6.5 9 5 12 5s5 1.5 5 3.5v7c0 2-2 3.5-5 3.5s-5-1.5-5-3.5z"/><path d="M7 12h10M12 19v2.5M10.5 21.5h3"/>',
  halloween: '<path d="M12 6.5c-4.5 0-8 2.8-8 7s3.5 7 8 7 8-2.8 8-7-3.5-7-8-7z"/><path d="M12 6.5c-1.5 2-1.5 12 0 14M12 6.5c1.5 2 1.5 12 0 14M12 6.5V3.5l2.5-1"/>',
  easter: '<path d="M12 3c3.6 0 6.5 5 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8 8.4 3 12 3z"/><path d="m6 12 2.5-1.5L11 12l2.5-1.5L16 12l2.2-1.3M5.6 15.5l2.4 1.2 2.5-1.2 2.5 1.2 2.5-1.2 2.6 1.2"/>',
  passover: '<path d="M7 3h10l-1 6a4 4 0 0 1-8 0z"/><path d="M12 13v6M8.5 21h7"/>',
  eid: '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 15 7 7 0 1 1-5-15z"/><path d="m18 6.5.7 1.6 1.7.2-1.3 1.1.4 1.7-1.5-.9-1.5.9.4-1.7-1.3-1.1 1.7-.2z" class="fill"/>',
  diwali: '<path d="M4 14h16c-.5 3.5-3.8 6-8 6s-7.5-2.5-8-6z"/><path d="M12 5c1.6 1.8 2.2 3.4 2.2 4.6a2.2 2.2 0 0 1-4.4 0C9.8 8.4 10.4 6.8 12 5z" class="fill"/>',
  vesak: '<path d="M12 19c-2-2.5-2-7 0-11 2 4 2 8.5 0 11z"/><path d="M12 19c-3.5-.5-6.5-3.5-7-7.5 3 .5 5.5 2.5 7 7.5zM12 19c3.5-.5 6.5-3.5 7-7.5-3 .5-5.5 2.5-7 7.5z"/><path d="M4.5 20.5h15"/>',
  vaisakhi: '<path d="M12 21V5"/><path d="M12 8c-2-1-3-3-2.5-5 2 1 3 3 2.5 5zM12 8c2-1 3-3 2.5-5-2 1-3 3-2.5 5zM12 13c-2.3-.8-3.5-2.8-3.2-5 2.2.8 3.4 2.8 3.2 5zM12 13c2.3-.8 3.5-2.8 3.2-5-2.2.8-3.4 2.8-3.2 5zM12 18c-2.3-.8-3.5-2.8-3.2-5 2.2.8 3.4 2.8 3.2 5zM12 18c2.3-.8 3.5-2.8 3.2-5-2.2.8-3.4 2.8-3.2 5z"/>',
  nowruz: '<path d="M5 15h14l-1.5 5h-11z"/><path d="M12 15V9M12 11c-1.5-3-4-3.5-5.5-3 .5 2 2.5 3.5 5.5 3zM12 10c1-3.5 3.5-4.8 5.5-4.5-.2 2.3-2.4 4.2-5.5 4.5z"/>',
  ball: '<circle cx="12" cy="12" r="8.5"/><path d="m12 7.5 3.5 2.6-1.3 4.1H9.8l-1.3-4.1zM12 3.5v4M15.5 10.1l4-1.3M14.2 14.2l2.4 3.4M9.8 14.2l-2.4 3.4M8.5 10.1l-4-1.3"/>',
  torch: '<path d="M9 10h6l-1.5 11h-3z"/><path d="M12 2.5c2 2.3 3 4 3 5.5a3 3 0 0 1-6 0c0-1.5 1-3.2 3-5.5z" class="fill"/>',
};
const EMBLEM_OF = { wwc: 'ball', worldcup: 'ball', olympics: 'torch', winterolympics: 'torch' };

/** A special week's emblem (the first holiday's, when weeks are joined). */
export function specialEmblem(ids, cls = '') {
  const id = EMBLEM_OF[ids[0]] || ids[0];
  return `<svg class="special-emblem ${cls}" viewBox="0 0 24 24" aria-hidden="true">${PATHS[id] || PATHS.torch}</svg>`;
}

/** A week's name in the player's language: "Easter & Passover". */
export const specialLabel = (ids) => ids.map((id) => t(SPECIALS[id]?.label || id)).join(' & ');

/** Add a treasure's card to the passport. Returns the card, or null if it's there already. */
export function addCard(pp, week, { name, prompt, day, year }) {
  pp.cards ||= {};
  const k = `${week.ids.join('+')}:${year}:${name}`;
  if (pp.cards[k]) return null;
  pp.cards[k] = [week.ids.join('+'), year, name, prompt, day];
  return pp.cards[k];
}

/** The passport's cards, newest first. `nameOf` gives an answer's name in the player's language. */
export function cardsHtml(pp, nameOf = (n) => n) {
  const cards = Object.values(pp.cards || {}).sort((a, b) => (b[4] || 0) - (a[4] || 0));
  const body = cards.length
    ? `<ul class="xcards">${cards.map(([ids, year, name, prompt], i) => {
      const list = String(ids).split('+');
      return `
        <li class="xcard special-${list[0]}" style="--d:${i}">
          ${specialEmblem(list)}
          <span class="xcard-week">${specialLabel(list)} ${year}</span>
          <b class="xcard-name">${esc(nameOf(name))}</b>
          <span class="xcard-q">${esc(t(prompt))}</span>
        </li>`;
    }).join('')}</ul>`
    : `<p class="small">${t('Dig up a buried treasure during a special week, such as Christmas & New Year or Diwali, to collect its card.')}</p>`;
  return `<section class="pp-section cards-section"><h3>${t('Treasure cards')}</h3>${body}</section>`;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
