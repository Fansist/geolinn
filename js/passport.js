// The explorer's passport: every place, person and event you have named, a
// world map that fills in as you go, and badges. Kept in this browser only.

import { CONTINENTS } from './engine.js';
import { fmtNum } from './i18n.js';

const LIVED = ['AF', 'AS', 'EU', 'NA', 'SA', 'OC']; // the six inhabited continents
export const TOPICS = ['countries', 'cities', 'us', 'nature', 'history'];
// Strengths and weak spots also count map questions as a topic of their own.
const PERF_TOPICS = [...TOPICS, 'map'];
const DATED = new Set(['war', 'battle', 'event', 'pastcountry']);

export function emptyPassport() {
  // e: 'kind:key' -> [name, countries, continents, day first named, year or null]
  // perf: how prompts went, by topic and region: 't:cities:n' prompts, 't:cities:p' points, 'c:EU:n', ...
  return { v: 1, e: {}, n: 0, gems: 0, uncharted: 0, cats: {}, perf: {}, done: {}, badges: {} };
}

export function normalizePassport(saved) {
  const base = emptyPassport();
  if (!saved || typeof saved !== 'object' || saved.v !== 1) return base;
  return { ...base, ...saved, e: saved.e || {}, cats: saved.cats || {}, perf: saved.perf || {}, done: saved.done || {}, badges: saved.badges || {} };
}

function yearOf(e) {
  if (e.kind === 'person') return e.born ?? null;
  if (DATED.has(e.kind)) return e.start ?? e.end ?? null;
  return null;
}

/** Record one accepted answer. Returns true if it is a new stamp. */
export function stamp(pp, e, { cat, tier, day }) {
  const k = `${e.kind}:${e.k ?? e.name.toLowerCase()}`;
  pp.n += 1;
  if (cat) pp.cats[cat] = (pp.cats[cat] || 0) + 1;
  if (tier === 'gem') pp.gems += 1;
  if (tier === 'uncharted') pp.uncharted += 1;
  if (pp.e[k]) return false;
  pp.e[k] = [e.name, (e.ccs || []).join(' '), (e.conts || []).join(' '), day, yearOf(e)];
  return true;
}

/** Record how one prompt went, answered or not, for strengths and weak spots. */
export function recordPerf(pp, { cat, region, points }) {
  pp.perf ||= {};
  const add = (k) => {
    pp.perf[`${k}:n`] = (pp.perf[`${k}:n`] || 0) + 1;
    pp.perf[`${k}:p`] = (pp.perf[`${k}:p`] || 0) + Math.max(0, Math.round(points || 0));
  };
  if (cat) add(`t:${cat}`);
  if (region) add(`c:${region}`);
}

export const PERF_MIN = 4; // prompts in a topic or region before it can be a strength or weak spot

/** Average points per prompt by topic and by region; the best and worst of each with enough prompts. */
export function strengths(pp) {
  const perf = pp.perf || {};
  const rows = (prefix, ids) => ids.map((id) => {
    const n = perf[`${prefix}:${id}:n`] || 0;
    return { id, n, avg: n ? (perf[`${prefix}:${id}:p`] || 0) / n : 0 };
  });
  const topics = rows('t', PERF_TOPICS);
  const regions = rows('c', ['EU', 'AS', 'AF', 'NA', 'SA', 'OC']);
  const pick = (list) => {
    const ok = list.filter((r) => r.n >= PERF_MIN).sort((a, b) => b.avg - a.avg);
    return ok.length >= 2 ? { best: ok[0], worst: ok[ok.length - 1] } : { best: null, worst: null };
  };
  return { topics, regions, topic: pick(topics), region: pick(regions) };
}

/** Everything the page and the badges need, worked out from the stamps. */
export function summarize(pp, { bestStreak = 0 } = {}) {
  const byKind = {};
  const reached = new Set();
  const conts = new Set();
  const battleConts = new Set();
  let lo = Infinity;
  let hi = -Infinity;
  for (const [k, [, ccs, cs, , year]] of Object.entries(pp.e)) {
    const kind = k.slice(0, k.indexOf(':'));
    byKind[kind] = (byKind[kind] || 0) + 1;
    for (const c of ccs ? ccs.split(' ') : []) reached.add(c);
    for (const c of cs ? cs.split(' ') : []) {
      conts.add(c);
      if (kind === 'battle' || kind === 'war') battleConts.add(c);
    }
    if (year != null) {
      lo = Math.min(lo, year);
      hi = Math.max(hi, year);
    }
  }
  const lived = (set) => LIVED.filter((c) => set.has(c)).length;
  return {
    n: pp.n,
    stamps: Object.keys(pp.e).length,
    gems: pp.gems,
    uncharted: pp.uncharted,
    byKind,
    reached,
    conts,
    topics: TOPICS.filter((t) => pp.cats[t]).length,
    lived: lived(conts),
    battleConts: lived(battleConts),
    yearSpan: hi > lo ? hi - lo : 0,
    states: byKind.state || 0,
    bestStreak,
  };
}

export const BADGES = [
  { id: 'first', name: 'First steps', note: 'Give your first answer.', goal: 1, have: (s) => s.n },
  { id: 'polymath', name: 'Polymath', note: 'Answer in all five topics.', goal: 5, have: (s) => s.topics },
  { id: 'globe', name: 'Globetrotter', note: 'Name places on all six inhabited continents.', goal: 6, have: (s) => s.lived },
  { id: 'treasure', name: 'Treasure hunter', note: 'Dig up a buried treasure.', goal: 1, have: (s) => s.gems },
  { id: 'uncharted', name: 'Off the map', note: 'Score an Uncharted answer.', goal: 1, have: (s) => s.uncharted },
  { id: 'battles', name: 'Fought on every continent', note: 'Name battles or wars on all six inhabited continents.', goal: 6, have: (s) => s.battleConts },
  { id: 'time', name: 'Time traveller', note: 'Name people or events 2,000 years apart.', goal: 2000, have: (s) => s.yearSpan, unit: 'years' },
  { id: 'week', name: 'Week on the road', note: 'Play a daily seven days in a row.', goal: 7, have: (s) => s.bestStreak, unit: 'days' },
  { id: 'century', name: 'Century club', note: 'Reach 100 different countries.', goal: 100, have: (s) => s.reached.size },
  { id: 'fifty', name: 'Fifty states', note: 'Name all 50 US states.', goal: 50, have: (s) => s.states },
  { id: 'hoard', name: 'Treasure hoard', note: 'Dig up 10 buried treasures.', goal: 10, have: (s) => s.gems },
  { id: 'veteran', name: 'Seasoned explorer', note: 'Give 500 answers.', goal: 500, have: (s) => s.n },
];

/** Badges earned now that were not before; records them. */
export function newBadges(pp, s, day) {
  const fresh = [];
  for (const b of BADGES) {
    if (pp.badges[b.id] || b.have(s) < b.goal) continue;
    pp.badges[b.id] = day;
    fresh.push(b);
  }
  return fresh;
}

// ------------------------------------------------------------------- art

// Each badge is a round stamp with a small drawing in the middle (24-unit box).
const GLYPHS = {
  first: '<path d="M6.2 4.5c1.8-.4 3 1 3 3.4 0 2-.7 3.4-1 5H5.4c-.5-1.6-1.1-3.1-1.1-5 0-1.8.6-3.1 1.9-3.4z"/><path d="M5.6 15h2.7v1.2a1.35 1.35 0 0 1-2.7 0z"/><path d="M17.8 7.5c-1.8-.4-3 1-3 3.4 0 2 .7 3.4 1 5h2.8c.5-1.6 1.1-3.1 1.1-5 0-1.8-.6-3.1-1.9-3.4z"/><path d="M18.4 18h-2.7v1.2a1.35 1.35 0 0 0 2.7 0z"/>',
  polymath: '<path d="M12 6.5C9.5 5 6.5 4.8 4 5.5v12c2.5-.7 5.5-.5 8 1 2.5-1.5 5.5-1.7 8-1v-12c-2.5-.7-5.5-.5-8 1z"/><path d="M12 6.5v12"/>',
  globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.6 2.4 3.6 5 3.6 8s-1 5.6-3.6 8c-2.6-2.4-3.6-5-3.6-8s1-5.6 3.6-8z"/>',
  treasure: '<path d="M6 6l12 12M18 6 6 18"/>',
  uncharted: '<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/><circle cx="12" cy="12" r="1.4" class="fill"/>',
  battles: '<path d="M5 5l10 10M19 5 9 15M13.5 16.5l4 4M10.5 16.5l-4 4M15.5 13l3 3M8.5 13l-3 3"/>',
  time: '<path d="M7 4h10M7 20h10M8 4c0 4 8 4.5 8 8s-8 4-8 8M16 4c0 4-8 4.5-8 8s8 4 8 8"/>',
  week: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 10h16M8 4v4M16 4v4M8 14l2.5 2.5L16 13"/>',
  century: '<path d="M5.5 8.5 7.5 7v10M12.5 7a2.2 5 0 1 1 0 10 2.2 5 0 1 1 0-10zM18.2 7a2.2 5 0 1 1 0 10 2.2 5 0 1 1 0-10z"/>',
  fifty: '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z"/>',
  hoard: '<path d="M4 11a8 5 0 0 1 16 0v8H4z"/><path d="M4 11h16M10.5 11v3h3v-3"/>',
  veteran: '<path d="M3 19l6-10 3.5 5L15 10l6 9z"/><path d="M15 10V4l4 1.5-4 1.5"/>',
};

export function badgeIcon(id, earned) {
  return `
    <svg class="badge-art ${earned ? 'earned' : 'locked'}" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="21.5" class="ring"/>
      <circle cx="24" cy="24" r="17.5" class="ring-in"/>
      <g transform="translate(12 12)" class="glyph">${GLYPHS[id] || ''}</g>
    </svg>`;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => fmtNum(n);

/** The collections shown as rows: [label, count, goal or null]. */
function collections(s, totals) {
  const k = s.byKind;
  const physical = ['river', 'lake', 'mountain', 'range', 'island', 'peninsula', 'desert', 'plateau', 'waterfall', 'sea', 'bay', 'strait', 'ocean', 'region'];
  const sumOf = (list) => list.reduce((a, x) => a + (k[x] || 0), 0);
  const rows = [
    ['Countries named', k.country || 0, totals.countries],
    ['US states', k.state || 0, 50],
    ['Cities', k.city || 0, null],
    ['Rivers and lakes', sumOf(['river', 'lake']), null],
    ['Mountains and ranges', sumOf(['mountain', 'range']), null],
    ['Islands, seas and more', sumOf(physical.filter((x) => !['river', 'lake', 'mountain', 'range'].includes(x))), null],
    ['People', k.person || 0, null],
    ['Battles and wars', sumOf(['battle', 'war']), null],
    ['Historic events', k.event || 0, null],
    ['Lost countries and empires', k.pastcountry || 0, null],
    ['Ancient and historic sites', k.site || 0, null],
  ];
  if (k.territory) rows.splice(1, 0, ['Territories', k.territory, null]);
  return rows;
}

/**
 * The passport page. `mapHtml` draws the reached countries (empty if the
 * world map has not loaded yet); `totals.countries` is how many countries exist.
 */
const TOPIC_LABEL = { countries: 'Countries', cities: 'Cities', us: 'USA', nature: 'Nature', history: 'History', map: 'Map' };

function perfRowsHtml(list, label, best, worst) {
  return list.map((r) => {
    const tag = r.n < PERF_MIN ? '' : best && r.id === best.id ? '<em class="sw-tag strong">Strongest</em>' : worst && r.id === worst.id ? '<em class="sw-tag weak">Weak spot</em>' : '';
    return `
      <li class="${r.n < PERF_MIN ? 'thin' : ''}">
        <span class="sw-label">${esc(label(r.id))}${tag}</span>
        <span class="sw-bar"><span style="width:${Math.min(100, r.avg).toFixed(1)}%"></span></span>
        <span class="sw-avg">${r.n ? Math.round(r.avg) : '–'}<small>${r.n ? ` · ${fmt(r.n)}` : ''}</small></span>
      </li>`;
  }).join('');
}

/** The strengths and weak spots section: average points per prompt by topic and continent. */
export function strengthsHtml(pp) {
  const st = strengths(pp);
  const total = st.topics.reduce((a, r) => a + r.n, 0);
  if (!total) return '';
  const lines = [];
  if (st.topic.best) lines.push(`Your strongest topic is <b>${TOPIC_LABEL[st.topic.best.id]}</b>, at ${Math.round(st.topic.best.avg)} points a prompt. Your weakest is <b>${TOPIC_LABEL[st.topic.worst.id]}</b>, at ${Math.round(st.topic.worst.avg)}.`);
  if (st.region.best) lines.push(`By continent you do best in <b>${CONTINENTS[st.region.best.id]}</b> and worst in <b>${CONTINENTS[st.region.worst.id]}</b>.`);
  const practise = st.topic.worst
    ? `<button type="button" class="btn btn-ghost btn-small" data-action="practise-topic" data-topic="${st.topic.worst.id}">Practise ${TOPIC_LABEL[st.topic.worst.id]} in Free roam</button>`
    : '';
  return `
    <h3>Strengths and weak spots</h3>
    <p class="small">${lines.length ? lines.join(' ') : `After ${PERF_MIN} prompts in at least two topics, your strongest and weakest show up here.`}</p>
    <div class="sw-grid">
      <div><h4>By topic</h4><ul class="sw-list">${perfRowsHtml(st.topics, (id) => TOPIC_LABEL[id], st.topic.best, st.topic.worst)}</ul></div>
      <div><h4>By continent</h4><ul class="sw-list">${perfRowsHtml(st.regions, (id) => CONTINENTS[id], st.region.best, st.region.worst)}</ul></div>
    </div>
    <p class="sw-key">Average points per prompt, with the number of prompts. Misses count as 0.</p>
    ${practise}`;
}

export function passportHtml(pp, s, { mapHtml = '', totals = { countries: 197 }, nameOf = (kind, name) => name } = {}) {
  const earned = BADGES.filter((b) => pp.badges[b.id]).length;
  const contChips = ['EU', 'AS', 'AF', 'NA', 'SA', 'OC', 'AN'].map((c) =>
    `<li class="${s.conts.has(c) ? 'on' : ''}"><span class="dot"></span>${CONTINENTS[c]}</li>`).join('');
  const rows = collections(s, totals).map(([label, n, goal]) => `
    <li>
      <span class="pp-label">${label}</span>
      <span class="pp-count">${fmt(n)}${goal ? `<span class="of"> / ${goal}</span>` : ''}</span>
      ${goal ? `<span class="pp-bar"><span style="width:${Math.min(100, (n / goal) * 100).toFixed(1)}%"></span></span>` : ''}
    </li>`).join('');
  const badges = BADGES.map((b) => {
    const have = Math.min(b.have(s), b.goal);
    const got = !!pp.badges[b.id];
    const prog = got ? 'Earned' : `${fmt(have)} / ${fmt(b.goal)}${b.unit ? ` ${b.unit}` : ''}`;
    return `
      <li class="badge ${got ? 'earned' : ''}" title="${esc(b.note)}">
        ${badgeIcon(b.id, got)}
        <b>${esc(b.name)}</b>
        <span class="badge-note">${esc(b.note)}</span>
        <span class="badge-prog">${prog}</span>
      </li>`;
  }).join('');
  // nameOf shows each stamp in the player's language (stamps keep the English name).
  const latest = Object.entries(pp.e).slice(-10).reverse().map(([k, [name]]) => [nameOf(k.split(':')[0], name)]);
  return `
    <div class="pp-stats">
      <div class="stat"><b>${fmt(s.stamps)}</b><span>Stamps</span></div>
      <div class="stat" title="Every country your answers are in, from cities to battles"><b>${fmt(s.reached.size)}</b><span>Countries visited</span></div>
      <div class="stat"><b>${fmt(s.gems)}</b><span>Treasures</span></div>
      <div class="stat"><b>${earned}<span class="of">/${BADGES.length}</span></b><span>Badges</span></div>
    </div>
    ${mapHtml ? `<figure class="pp-map">${mapHtml}<figcaption>Shaded: every country your answers have taken you to</figcaption></figure>` : ''}
    <ul class="pp-conts" aria-label="Continents reached">${contChips}</ul>
    ${latest.length ? `<h3>Latest stamps</h3><ul class="pp-latest">${latest.map(([name]) => `<li>${esc(name)}</li>`).join('')}</ul>` : '<p class="small">Every answer you get right is stamped here. Play a round to start your collection.</p>'}
    ${strengthsHtml(pp)}
    <h3>Collections</h3>
    <ul class="pp-coll">${rows}</ul>
    <h3>Badges</h3>
    <ul class="badges">${badges}</ul>
    <p class="small" style="margin-top:16px">Your passport is stored in this browser only.</p>`;
}
