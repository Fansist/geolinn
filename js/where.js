// "Where and when": a small world map and a timeline shown with each result.
// Your answer is pinned (or its countries shaded) in your tier's colour, the
// most common answers are grey dots, and the buried treasure is an X.

import { project } from './geo.js';
import { t } from './i18n.js';

let world = null;
let loading = null;
let landPath = null;
let gridPath = null;

export function loadWorld(url) {
  if (!loading) {
    loading = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`world.json: HTTP ${res.status}`);
        return res.json();
      })
      .then((w) => (world = w))
      .catch((err) => {
        loading = null;
        throw err;
      });
  }
  return loading;
}

export const worldReady = () => !!world;

// Detailed outlines (data/shapes.json: [width, height, path] per country), for
// questions that show one. The world map's are far too rough to be recognised
// on their own: a small island there is three points.
let shapes = null;
let shapesLoading = null;
export function loadShapes(url) {
  shapesLoading ||= fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(`shapes.json: HTTP ${res.status}`);
      return res.json();
    })
    .then((s) => (shapes = s))
    .catch((err) => {
      shapesLoading = null;
      throw err;
    });
  return shapesLoading;
}
export const shapesReady = () => !!shapes;

/** A country's outline path and its box: the detailed one, or the world map's if that didn't load. */
export function outlineShape(a2) {
  const s = shapes?.[a2];
  if (s) return { d: s[2], box: [0, 0, s[0], s[1]] };
  const d = world?.countries[a2];
  const box = world?.boxes[a2];
  return d && box ? { d, box } : null;
}

/** A country's outline alone, for a picture question: no name, no neighbours. */
export function outlineHtml(a2, small = false) {
  const shape = outlineShape(a2);
  return shape ? shapeSvg(shape, small, t('A country’s outline')) : '';
}

/** An outline as a picture that draws itself in: `d` its path, `box` its frame. */
export function shapeSvg({ d, box: b }, small, label) {
  const size = Math.max(b[2] - b[0], b[3] - b[1]);
  const pad = size * (small ? 0.08 : 0.04);
  const vb = [b[0] - pad, b[1] - pad, b[2] - b[0] + 2 * pad, b[3] - b[1] + 2 * pad].map((v) => v.toFixed(1)).join(' ');
  // The line is sized to the map, not the screen, so it can draw itself in (pathLength).
  const sw = (size * (small ? 0.024 : 0.009)).toFixed(3);
  return `<svg class="pic-shape" viewBox="${vb}" role="img" aria-label="${label}"><path d="${d}" pathLength="1" stroke-width="${sw}"/></svg>`;
}

/**
 * A faint map behind a question: the outlines of `codes` (country codes), drawing
 * themselves in, with a ring at `pin` (a US state's centre) if given. Big groups
 * (a continent) are framed on their largest members, so far-flung islands don't
 * shrink the rest to nothing.
 */
export function watermarkHtml(codes, pin = null) {
  const have = codes.filter((c) => world?.countries[c] && world?.boxes[c]);
  if (!have.length) return '';
  const area = (b) => (b[2] - b[0]) * (b[3] - b[1]);
  const frame = have.length > 6 ? [...have].sort((a, b) => area(world.boxes[b]) - area(world.boxes[a])).slice(0, 12) : have;
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const c of frame) {
    const b = world.boxes[c];
    x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
  }
  // Shapes that wrap round the map (Russia, Oceania) would be thin slivers: leave them out.
  if (x1 - x0 > world.w * 0.6) return '';
  const size = Math.max(x1 - x0, y1 - y0);
  const pad = size * 0.06;
  const vb = [x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad].map((v) => v.toFixed(1)).join(' ');
  const sw = (size * 0.006).toFixed(3);
  const ring = pin ? `<circle class="mark-pin" cx="${pin[0].toFixed(1)}" cy="${pin[1].toFixed(1)}" r="${(size * 0.035).toFixed(2)}" stroke-width="${(size * 0.008).toFixed(3)}"/>` : '';
  return `<svg class="card-mark" viewBox="${vb}" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${have.map((c) => `<path d="${world.countries[c]}" pathLength="1" stroke-width="${sw}"/>`).join('')}${ring}</svg>`;
}

/** A US state's centre on the world map. */
export const statePoint = (code) => world?.states?.[code] || null;

/**
 * The world as plain land, with one place picked out and no borders that would
 * name its neighbours: `hit` is its path, `box` its frame. It opens on the whole
 * world, ready to glide in (see zoomLocator) on a view `ratio` times as wide as
 * it is high, with at least a region's worth of coast around the place.
 */
export function placeSvg({ hit, box: b }, { ratio = 2, cls = '' } = {}) {
  if (!world) return '';
  const [bw, bh] = [b[2] - b[0], b[3] - b[1]];
  const w = Math.min(world.w, Math.max(bw, bh * ratio, 62) * 3);
  const h = w / ratio;
  const clamp = (v, max) => (max < 0 ? max / 2 : Math.min(Math.max(0, v), max));
  const [cx, cy] = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
  const zoom = [clamp(cx - w / 2, world.w - w), clamp(cy - h / 2, world.h - h), w, h];
  // A place too small to see at a glance has a ring around it.
  const tiny = Math.max(bw, bh) < w * 0.07;
  const r = tiny ? w * 0.055 : Math.max(bw, bh) * 0.6 + 2;
  // And one that would be no more than a speck is a dot.
  const speck = Math.max(bw, bh) < w * 0.014;
  return `<svg class="locator ${cls}" viewBox="0 0 ${world.w} ${world.h}" data-zoom="${zoom.map((v) => v.toFixed(1)).join(' ')}" aria-hidden="true">
    <path class="loc-coast" d="${land()}"/>
    <path class="loc-land" d="${land()}"/>
    <path class="loc-hit" d="${hit}"/>
    ${speck ? `<circle class="loc-hit" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(w * 0.013).toFixed(2)}"/>` : ''}
    ${tiny ? `<circle class="loc-ring" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}"/>` : ''}
    <circle class="loc-ping" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}"/>
  </svg>`;
}

/** Where a country is in the world. */
export function locatorHtml(a2, options) {
  const hit = world?.countries[a2];
  return hit && world.boxes[a2] ? placeSvg({ hit, box: world.boxes[a2] }, options) : '';
}

/** Glide a locator map from the whole world to its country. */
export function zoomLocator(svg, ms = 1200) {
  if (!svg?.dataset.zoom) return;
  const to = svg.dataset.zoom.split(' ').map(Number);
  const from = svg.getAttribute('viewBox').split(' ').map(Number);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    svg.setAttribute('viewBox', to.join(' '));
    return;
  }
  const start = performance.now();
  const ease = (k) => 1 - Math.pow(1 - k, 3);
  const step = (now) => {
    if (!svg.isConnected) return;
    const k = Math.min(1, Math.max(0, (now - start) / ms));
    svg.setAttribute('viewBox', from.map((v, i) => (v + (to[i] - v) * ease(k)).toFixed(2)).join(' '));
    if (k < 1) requestAnimationFrame(step);
    else svg.classList.add('zoomed');
  };
  requestAnimationFrame(step);
}
/** The loaded world outlines (data/world.json), or null. */
export const worldData = () => world;

const DATED = new Set(['war', 'battle', 'event', 'pastcountry']);
const THIS_YEAR = new Date().getFullYear();

/** Where an answer sits: a point, and the countries to shade, or null. */
const POINTS = new Set(['city', 'island', 'lake', 'mountain', 'waterfall', 'bay', 'strait', 'peninsula']);
export function placeOf(e) {
  if (!e || !world) return null;
  if (POINTS.has(e.kind) && e.lat != null) return { pt: project(e.lon, e.lat), shade: [], boxes: [] };
  if (e.kind === 'state') return world.states[e.code] ? { pt: world.states[e.code], shade: [], boxes: [] } : null;
  if (e.kind === 'country' || e.kind === 'territory') {
    const pt = world.centers[e.a2] || (e.lat != null ? project(e.lon, e.lat) : null);
    if (!pt) return null;
    return { pt, shade: world.countries[e.a2] ? [e.a2] : [], boxes: world.boxes[e.a2] ? [world.boxes[e.a2]] : [] };
  }
  const ccs = (e.ccs || []).filter((c) => world.centers[c]);
  if (!ccs.length) return null;
  return { pt: e.lat != null ? project(e.lon, e.lat) : world.centers[ccs[0]], shade: ccs.filter((c) => world.countries[c]), boxes: ccs.map((c) => world.boxes[c]).filter(Boolean) };
}

/** [start, end] years for things that have them, or null. */
export function yearsOf(e) {
  if (!e) return null;
  if (e.kind === 'person' && e.born != null) return [e.born, e.died ?? THIS_YEAR];
  if (!DATED.has(e.kind) || e.start == null) return null;
  // A state or war with no end year is left out rather than drawn as a dot.
  if (e.end == null && (e.kind === 'pastcountry' || e.kind === 'war')) return null;
  return [e.start, e.end ?? e.start];
  return null;
}

/** 1066, 490 BC, or "~450" for a date known only to its century (450.5 in the data). */
export function fmtYear(y) {
  const year = `${y % 1 ? '~' : ''}${Math.trunc(Math.abs(y))}`;
  return y < 0 ? t('{year} BC', { year }) : year;
}

/** "490 BC–479 BC", "1922–1991", and "27 BC–AD 395" for one that crosses over. */
export const fmtRange = (a, b) => `${fmtYear(a)}–${a < 0 && b > 0 ? t('AD {year}', { year: fmtYear(b) }) : fmtYear(b)}`;

function fmtSpan(e, [a, b]) {
  if (e.kind === 'person' && e.died == null) return t('born {year}', { year: fmtYear(a) });
  return a === b ? fmtYear(a) : fmtRange(a, b);
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function land() {
  if (!landPath) landPath = Object.values(world.countries).join('');
  return landPath;
}

function grid() {
  if (gridPath) return gridPath;
  const lines = [];
  for (let lon = -180; lon <= 180; lon += 30) {
    const pts = [];
    for (let lat = -90; lat <= 90; lat += 5) pts.push(project(lon, lat));
    lines.push(`M${pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}`);
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const pts = [];
    for (let lon = -180; lon <= 180; lon += 10) pts.push(project(lon, lat));
    lines.push(`M${pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}`);
  }
  gridPath = lines.join('');
  return gridPath;
}

/** The view box that fits everything to show, 2:1, inside the world. */
function fit(places) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  const take = (x, y) => {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  };
  for (const p of places) {
    if (!p) continue;
    if (p.pt) take(...p.pt);
    for (const b of p.boxes || []) {
      take(b[0], b[1]);
      take(b[2], b[3]);
    }
  }
  const W = world.w;
  const H = world.h;
  if (x0 === Infinity) return [0, 0, W, H];
  let w = Math.max(x1 - x0, 90) * 1.25;
  let h = Math.max(y1 - y0, 45) * 1.25;
  if (w / h < 2) w = h * 2;
  else h = w / 2;
  if (w >= W || h >= H) {
    w = W;
    h = W / 2;
  }
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const x = Math.min(Math.max(cx - w / 2, 0), W - w);
  const y = Math.min(Math.max(cy - h / 2, 0), Math.max(0, H - h));
  return [x, y, w, h];
}

/**
 * The map: `mine`, `common` and `treasure` are { e, name } (any may be missing),
 * `color` is your tier's CSS colour.
 */
export function mapHtml({ mine, common = [], treasure, color }) {
  if (!world) return '';
  const placed = (x) => (x?.e ? { ...x, place: placeOf(x.e) } : null);
  const me = placed(mine);
  const others = common.map(placed).filter((c) => c?.place);
  const gem = placed(treasure);
  if (!me?.place && !others.length && !gem?.place) return '';
  // Zoom to your answer and the treasure; the common answers widen it only a little.
  const focus = [me?.place, gem?.place].filter(Boolean);
  const vb = fit(focus.length ? [...focus, ...others.slice(0, 3).map((o) => o.place)] : others.map((o) => o.place));
  const u = vb[2] / 100; // one percent of the view's width
  // Leave room above your pin for its label.
  if (me?.place?.pt) {
    const top = me.place.pt[1] - 17 * u;
    if (top < vb[1]) vb[1] = Math.max(Math.min(top, vb[1]), Math.min(0, vb[1]));
  }
  const shade = (list, cls) => list.map((a2) => `<path class="${cls}" d="${world.countries[a2]}"/>`).join('');
  const dot = ([x, y], cls, r, name) => `<circle class="${cls}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * u).toFixed(2)}"><title>${esc(name)}</title></circle>`;
  // Labels stay inside the view and out of each other's way: each tries its
  // preferred side of the mark first, then the other.
  const fs = 3.6 * u;
  const taken = [];
  const overlaps = (b) => taken.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  const label = (x, ys, text, cls) => {
    const w = text.length * fs * 0.56 + fs * 0.4;
    const lo = vb[0] + 1.5 * u + w / 2;
    const hi = vb[0] + vb[2] - 1.5 * u - w / 2;
    const cx = lo > hi ? vb[0] + vb[2] / 2 : Math.min(Math.max(x, lo), hi);
    const box = (y) => [cx - w / 2, y - fs * 0.9, cx + w / 2, y + fs * 0.3];
    const inside = (y) => y - fs * 0.9 >= vb[1] + u && y + fs * 0.3 <= vb[1] + vb[3] - u;
    const y = ys.find((c) => inside(c) && !overlaps(box(c))) ?? ys.find(inside) ?? ys[0];
    taken.push(box(y));
    return `<text class="${cls}" x="${cx.toFixed(1)}" y="${y.toFixed(1)}" font-size="${fs.toFixed(2)}">${esc(text)}</text>`;
  };
  const pin = ([x, y]) => {
    const s = 1.1 * u;
    return `<path class="m-pin" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})" d="M0 0C-1.2-2.2-3.4-3.6-3.4-6.2a3.4 3.4 0 0 1 6.8 0C3.4-3.6 1.2-2.2 0 0z"/><circle class="m-pin-dot" cx="${x.toFixed(1)}" cy="${(y - 6.2 * s).toFixed(1)}" r="${(1.25 * s).toFixed(2)}"/>`;
  };
  const cross = ([x, y]) => {
    const s = 1.6 * u;
    return `<path class="m-x" d="M${x - s} ${y - s}L${x + s} ${y + s}M${x + s} ${y - s}L${x - s} ${y + s}"/>`;
  };
  const mineShade = me?.place?.shade?.length && me.e.kind !== 'city' ? shade(me.place.shade, 'm-mine') : '';
  const gemShade = gem?.place?.shade?.length && gem.e.kind !== 'city' && !mineShade.includes(gem.place.shade[0]) ? shade(gem.place.shade, 'm-gem') : '';
  const isGemMine = me && gem && me.e === gem.e;
  const commonDots = others.map((o) => dot(o.place.pt, 'm-common', 1.1, o.name)).join('');
  // The pin and the X are obstacles for the labels.
  const pinH = 10.6 * u;
  if (me?.place) taken.push([me.place.pt[0] - 3.8 * u, me.place.pt[1] - pinH, me.place.pt[0] + 3.8 * u, me.place.pt[1]]);
  if (gem?.place && !isGemMine) taken.push([gem.place.pt[0] - 1.8 * u, gem.place.pt[1] - 1.8 * u, gem.place.pt[0] + 1.8 * u, gem.place.pt[1] + 1.8 * u]);
  const mineLabel = me?.place ? label(me.place.pt[0], [me.place.pt[1] - pinH - 1.2 * u, me.place.pt[1] + 1.4 * u + fs], me.name, 'm-label m-label-mine') : '';
  const gemLabel = gem?.place && !isGemMine ? label(gem.place.pt[0], [gem.place.pt[1] + 2.2 * u + fs * 0.9, gem.place.pt[1] - 2.4 * u, gem.place.pt[1] + 2.2 * u + fs * 2.1], gem.name, 'm-label m-label-gem') : '';
  const parts = [
    `<path class="m-grid" d="${grid()}"/>`,
    `<path class="m-land" d="${land()}"/>`,
    gemShade,
    mineShade,
    commonDots,
    gem?.place && !isGemMine ? cross(gem.place.pt) : '',
    me?.place ? pin(me.place.pt) : '',
    gemLabel,
    mineLabel,
  ];
  const legend = [
    me?.place ? `<span><i class="lg-mine"></i>${esc(me.name)}</span>` : '',
    others.length ? '<span><i class="lg-common"></i>Most common answers</span>' : '',
    gem?.place && !isGemMine ? '<span><i class="lg-gem"></i>Buried treasure</span>' : '',
  ].join('');
  const title = me?.place ? t('{name} on the map', { name: me.name }) : 'Where explorers went';
  return `
    <figure class="where-map" style="--mc:${color}">
      <svg viewBox="${vb.map((v) => v.toFixed(1)).join(' ')}" role="img" aria-label="${esc(title)}" preserveAspectRatio="xMidYMid slice">${parts.join('')}</svg>
      <figcaption class="where-legend">${legend}</figcaption>
    </figure>`;
}

/** The timeline: same inputs as the map; only things with years are drawn. */
export function timelineHtml({ mine, common = [], treasure, color }) {
  const items = [];
  const seen = new Set();
  const push = (x, cls) => {
    if (!x?.e || seen.has(x.e)) return;
    const ys = yearsOf(x.e);
    if (!ys) return;
    seen.add(x.e);
    items.push({ name: x.name, e: x.e, ys, cls });
  };
  push(mine, 'tl-mine');
  push(treasure, 'tl-gem');
  for (const c of common) if (items.length < 6) push(c, 'tl-common');
  if (!items.length || (!items.some((i) => i.cls === 'tl-mine') && items.length < 2)) return '';
  const first = Math.min(...items.map((i) => i.ys[0]));
  const last = Math.max(...items.map((i) => i.ys[1]));
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000].find((s) => Math.max(last - first, 20) / s <= 5) || 5000;
  // The axis starts and ends on a labelled year, so every answer sits between two labels.
  const from = Math.floor(first / step) * step;
  const to = Math.max(Math.ceil(last / step) * step, from + step);
  const lo = from - (to - from) * 0.04;
  const hi = to + (to - from) * 0.04;
  const pct = (y) => ((y - lo) / (hi - lo)) * 100;
  const ticks = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(`<span style="left:${pct(t).toFixed(2)}%">${fmtYear(t)}</span>`);
  const rows = items.map((i) => {
    const a = pct(i.ys[0]);
    const w = Math.max(pct(i.ys[1]) - a, 0);
    return `
      <li class="${i.cls}">
        <div class="tl-label"><b>${esc(i.name)}</b> <span>${fmtSpan(i.e, i.ys)}</span></div>
        <div class="tl-track"><span class="tl-bar ${w < 1.2 ? 'point' : ''}" style="left:${a.toFixed(2)}%;width:${w.toFixed(2)}%"></span></div>
      </li>`;
  }).join('');
  return `
    <figure class="where-time" style="--mc:${color}">
      <ol class="tl-rows">${rows}</ol>
      <div class="tl-axis" aria-hidden="true">${ticks.join('')}</div>
    </figure>`;
}

/** The whole world with the given countries (ISO alpha-2 codes) filled in. */
export function reachedMapHtml(codes, lonLatOf = () => null) {
  if (!world) return '';
  const fill = [...codes].filter((c) => world.countries[c]).map((c) => world.countries[c]).join('');
  // Small places with no outline get a dot instead.
  const dots = [...codes].filter((c) => !world.countries[c]).map((c) => {
    const ll = lonLatOf(c);
    if (!ll) return '';
    const [x, y] = project(ll[0], ll[1]);
    return `<circle class="pp-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>`;
  }).join('');
  return `
    <svg viewBox="0 0 ${world.w} ${Math.min(world.h, world.w / 2).toFixed(1)}" role="img" aria-label="World map of the countries you have reached">
      <path class="m-grid" d="${grid()}"/>
      <path class="m-land" d="${land()}"/>
      ${fill ? `<path class="pp-fill" d="${fill}"/>` : ''}
      ${dots}
    </svg>`;
}
