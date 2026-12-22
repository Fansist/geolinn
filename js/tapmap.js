// Tap the map: the world map a map question is answered on. Drag to move,
// pinch, scroll or use the buttons to zoom, tap a country to pick it.
//
// Small countries are hard to hit with a finger, so a tap only picks a
// country that is comfortably big on screen; otherwise it zooms in on the
// spot. Countries too small to draw (and tiny islands) get a ring marker.
//
// It also shows the world as it was in one year (`past`), for the Lost empires
// rounds. With the keyboard, the arrow keys move the map and Enter taps what is
// under the crosshair.

import { t } from './i18n.js';

const MAX_ZOOM = 40; // the closest view is 1/40 of the map's width
const TAP_SLOP = 9; // px a finger may move and still count as a tap
const MARK_R = 4.5; // px, a marker's ring
const MARK_ON = 11; // px from a marker's centre that counts as tapping it
const COMFY = 12; // px: a country at least this wide and tall is picked by tapping it
const SMALL = 3; // map units: outlines smaller than this get a marker too
const SMALL_ISLAND = 8; // ... and islands smaller than this, alone in the sea (Fiji)
const OUTLINE_OK = 10; // px: once a small country's outline is this big, its marker goes
const NORTH = 84; // latitudes shown when zoomed right out
const SOUTH = -58;
const BAR = 64; // px at the bottom covered by the bar with the Dig here button
const TAG = 13; // px, the size of a name written on the map
// The whole world is too small to tap on a phone's tall map: there it opens on
// this many map units (Brazil to India), with the rest a drag away.
const PHONE_W = 450;
const PHONE_LON = 20;

const SVG = 'http://www.w3.org/2000/svg';

/**
 * `world` is data/world.json, `places` the countries (and drawn territories)
 * that can be picked: [{ a2, name, lon, lat, island }]. `project` is the map
 * projection. `start` is an optional [x0, y0, x1, y1] box to open on.
 * `onPick(a2)` is called when a country is picked. Returns a controller.
 *
 * With `past`, the shapes of data/empires/<year>.json, those are drawn over the
 * land instead of today's countries. `onPick` then gets a shape's number, and
 * `onLand` is called for a tap on land that no state held.
 */
export function tapMap(host, { world, places = [], past = null, project, start = null, label = '', onPick = () => {}, onLand = () => {} }) {
  const W = world.w;
  const top = project(0, NORTH)[1];
  const bottom = project(0, SOUTH)[1];
  const byA2 = new Map(places.map((p) => [p.a2, p]));
  // Outlines drawn as part of another country: Somaliland and Northern Cyprus.
  const OUTLINE_OF = { 'SO-S': 'SO', 'CY-N': 'CY' };

  const shapes = [];
  const boxOf = new Map();
  if (past) {
    past.forEach(([, colour, box, d], i) => {
      shapes.push({ a2: String(i), d, cls: ` p${colour}` });
      boxOf.set(String(i), box);
    });
  } else {
    for (const [code, d] of Object.entries(world.countries)) {
      const a2 = OUTLINE_OF[code] || code;
      if (!byA2.has(a2)) continue; // Antarctica and anything that can't be an answer
      const b = world.boxes[code];
      shapes.push({ a2, d, cls: '', area: (b[2] - b[0]) * (b[3] - b[1]) });
    }
    // Big countries first, so enclaves (Lesotho, the Vatican) sit on top.
    shapes.sort((a, b) => b.area - a.area);
    for (const s of shapes) if (!boxOf.has(s.a2) && world.boxes[s.a2]) boxOf.set(s.a2, world.boxes[s.a2]);
  }
  const marks = [];
  for (const p of places) {
    const b = world.boxes[p.a2];
    if (b && Math.max(b[2] - b[0], b[3] - b[1]) >= (p.island ? SMALL_ISLAND : SMALL)) continue;
    const [x, y] = world.centers[p.a2] || project(p.lon, p.lat);
    marks.push({ a2: p.a2, x, y, size: b ? Math.min(b[2] - b[0], b[3] - b[1]) : 0 });
    if (!boxOf.has(p.a2)) boxOf.set(p.a2, [x - 0.4, y - 0.4, x + 0.4, y + 0.4]);
  }

  host.innerHTML = '';
  host.classList.add('tapmap');
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', past ? 'tm-svg past' : 'tm-svg');
  svg.setAttribute('role', 'application');
  svg.setAttribute('tabindex', '0');
  svg.setAttribute('aria-label', `${label || t('World map. Tap a country to pick it.')} ${t('Arrow keys move it, plus and minus zoom, Enter picks what is in the middle.')}`);
  svg.innerHTML = `
    <rect class="tm-sea" x="-${W}" y="-${W}" width="${W * 3}" height="${W * 3}"/>
    ${past ? `<path class="tm-base" d="${Object.entries(world.countries).filter(([c]) => c !== 'AQ').map(([, d]) => d).join('')}"/>` : ''}
    <g class="tm-lands">${shapes.map((s) => `<path class="tm-c${s.cls}" data-a2="${s.a2}" d="${s.d}"/>`).join('')}</g>
    <g class="tm-marks">${marks.map((m) => `<circle class="tm-m" data-a2="${m.a2}" cx="${m.x.toFixed(2)}" cy="${m.y.toFixed(2)}" r="1"/>`).join('')}</g>
    <g class="tm-tags"></g>`;
  host.append(svg);
  const cross = document.createElement('div');
  cross.className = 'tm-cross';
  cross.setAttribute('aria-hidden', 'true');
  host.append(cross);
  const zoomBar = document.createElement('div');
  zoomBar.className = 'tm-zoom';
  zoomBar.innerHTML = `
    <button type="button" class="tm-btn" data-z="in" aria-label="Zoom in"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
    <button type="button" class="tm-btn" data-z="out" aria-label="Zoom out"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>
    <button type="button" class="tm-btn" data-z="all" aria-label="Show the whole map"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/></svg></button>`;
  host.append(zoomBar);
  const circles = [...svg.querySelectorAll('.tm-m')];
  const tags = svg.querySelector('.tm-tags');

  // The view: its left, top and width in map units; its height follows the box's shape.
  let view = { x: 0, y: top, w: W };
  let size = { w: 1, h: 1 };
  const minW = W / MAX_ZOOM;
  const aspect = () => size.h / size.w;
  const k = () => view.w / size.w; // map units per pixel

  function clamp(v) {
    const w = Math.min(Math.max(v.w, minW), W);
    const h = w * aspect();
    const x = Math.min(Math.max(v.x, -w * 0.25), W - w * 0.75);
    // Up and down: keep the land in view, above the bar; if there's more room than map, centre it.
    const seen = h - BAR * (w / size.w);
    let y;
    if (seen >= bottom - top) y = (top + bottom) / 2 - seen / 2;
    else y = Math.min(Math.max(v.y, top), bottom - seen);
    return { x, y, w };
  }

  let frame = 0;
  function apply() {
    view = clamp(view);
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const h = view.w * aspect();
      svg.setAttribute('viewBox', `${view.x.toFixed(3)} ${view.y.toFixed(3)} ${view.w.toFixed(3)} ${h.toFixed(3)}`);
      const r = (MARK_R * k()).toFixed(3);
      marks.forEach((m, i) => {
        circles[i].setAttribute('r', r);
        circles[i].style.display = shown(m) ? '' : 'none';
      });
      for (const el of tags.children) placeTag(el);
      zoomBar.querySelector('[data-z="in"]').disabled = view.w <= minW + 1e-6;
      zoomBar.querySelector('[data-z="out"]').disabled = view.w >= W - 1e-6;
    });
  }

  /** A marker shows until its country's own outline is big enough to tap. */
  const shown = (m) => m.size / k() < OUTLINE_OK;

  /** Zoom by `f` (above 1 zooms in) keeping the point at pixel (px, py) still. */
  function zoomAt(px, py, f) {
    const mx = view.x + px * k();
    const my = view.y + py * k();
    const w = Math.min(Math.max(view.w / f, minW), W);
    const kk = w / size.w;
    view = { x: mx - px * kk, y: my - py * kk, w };
    apply();
  }

  /** The view that fits a map box [x0, y0, x1, y1] with some room around it. */
  function around(b, pad = 0.3) {
    const bw = Math.max(b[2] - b[0], 8);
    const bh = Math.max(b[3] - b[1], 8);
    const seen = Math.max(size.h - BAR, size.h / 2) / size.w; // the part above the bar
    const w = Math.max(bw * (1 + pad * 2), (bh * (1 + pad * 2)) / seen);
    return { x: (b[0] + b[2]) / 2 - w / 2, y: (b[1] + b[3]) / 2 - (w * seen) / 2, w };
  }
  function fitBox(b, pad = 0.3) {
    view = around(b, pad);
    apply();
  }

  /** Glide to a view, unless the player would rather not have things move. */
  let glide = 0;
  function glideTo(to, ms = 900) {
    cancelAnimationFrame(glide);
    const from = view;
    const goal = clamp(to);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      view = goal;
      return apply();
    }
    const since = performance.now();
    const step = (now) => {
      if (!svg.isConnected) return;
      const p = Math.min(1, Math.max(0, (now - since) / ms));
      const e = 1 - (1 - p) ** 3;
      // The width changes by a factor, so a long zoom looks even.
      const w = from.w * (goal.w / from.w) ** e;
      const q = from.w === goal.w ? e : (from.w - w) / (from.w - goal.w);
      view = { x: from.x + (goal.x - from.x) * q, y: from.y + (goal.y - from.y) * q, w };
      apply();
      if (p < 1) glide = requestAnimationFrame(step);
    };
    glide = requestAnimationFrame(step);
  }

  function showAll() {
    view = { x: 0, y: top, w: W };
    apply();
  }

  let opened = false;
  function measure() {
    const r = svg.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    const cx = view.x + view.w / 2;
    const cy = view.y + (view.w * aspect()) / 2;
    size = { w: r.width, h: r.height };
    view = { x: cx - view.w / 2, y: cy - (view.w * aspect()) / 2, w: view.w };
    if (!opened) {
      // The first time the map has a size: open on the starting box, or the world.
      opened = true;
      if (start) return fitBox(start, 0.03);
      if (aspect() <= 1) return showAll();
      view = { x: project(PHONE_LON, 0)[0] - PHONE_W / 2, y: top, w: PHONE_W };
    }
    apply();
  }

  let picked = null;
  function mark(a2, cls, on) {
    for (const el of svg.querySelectorAll(`[data-a2="${a2}"]`)) el.classList.toggle(cls, on);
  }
  function pick(a2) {
    if (past) return onPick(Number(a2));
    if (!byA2.has(a2)) return;
    if (picked) mark(picked, 'sel', false);
    picked = a2;
    mark(a2, 'sel', true);
    onPick(a2);
  }

  /** A point well inside a shape, to write its name on: the inside point of a grid farthest from the outside. */
  function middle(id) {
    const el = svg.querySelector(`.tm-c[data-a2="${id}"]`);
    const b = boxOf.get(String(id));
    if (!el || !b) return null;
    const N = 16;
    const at = (i, j) => [b[0] + ((i + 0.5) * (b[2] - b[0])) / N, b[1] + ((j + 0.5) * (b[3] - b[1])) / N];
    const inside = (i, j) => i >= 0 && j >= 0 && i < N && j < N && el.isPointInFill(new DOMPoint(...at(i, j)));
    let on = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => inside(i, j)));
    let best = null;
    // Peel the shape, one ring of grid points at a time: what's left last is its middle.
    for (;;) {
      const left = [];
      on.forEach((row, i) => row.forEach((v, j) => { if (v) left.push([i, j]); }));
      if (!left.length) break;
      best = left[Math.floor(left.length / 2)];
      on = on.map((row, i) => row.map((v, j) => v && !!on[i - 1]?.[j] && !!on[i + 1]?.[j] && !!row[j - 1] && !!row[j + 1]));
    }
    return best ? at(...best) : [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
  }

  /** Write a name on the map: on a shape, or at a point on the screen that was just tapped. */
  let lastTap = null;
  function tag(id, text, cls = '') {
    const at = lastTap || middle(id);
    if (!at) return;
    const el = document.createElementNS(SVG, 'text');
    el.setAttribute('class', `tm-tag ${cls}`);
    el.setAttribute('font-size', (TAG * k()).toFixed(3));
    el.textContent = text;
    tags.append(el);
    tagAt.set(el, { at, wide: el.getComputedTextLength() / (TAG * k()) });
    placeTag(el);
  }

  const tagAt = new WeakMap(); // where each name belongs, and its width for one unit of height

  /** Keep a name whole while its place is in view: clear of the edges, the zoom buttons and the bar below. */
  function placeTag(el) {
    const size1 = TAG * k();
    const { at: [x, y], wide } = tagAt.get(el);
    const px = (x - view.x) / k();
    const py = (y - view.y) / k();
    let [nx, ny] = [px, py];
    if (px >= 0 && py >= 0 && px <= size.w && py <= size.h) {
      const half = (wide * TAG) / 2 + 6;
      ny = Math.min(Math.max(py, TAG + 6), size.h - BAR - 4);
      const z = { l: zoomBar.offsetLeft, t: zoomBar.offsetTop, r: zoomBar.offsetLeft + zoomBar.offsetWidth, b: zoomBar.offsetTop + zoomBar.offsetHeight };
      const beside = ny > z.t - 4 && ny - TAG < z.b + 4;
      const left = beside && z.l < size.w / 2 ? z.r : 0;
      const right = beside && z.l >= size.w / 2 ? z.l : size.w;
      nx = right - left > half * 2 ? Math.min(Math.max(px, left + half), right - half) : (left + right) / 2;
      // Below any name already written there.
      for (const other of tags.children) {
        if (other === el) break;
        const o = tagAt.get(other);
        if (o.shown && Math.abs(o.shown[1] - ny) < TAG + 2 && Math.abs(o.shown[0] - nx) < half + (o.wide * TAG) / 2) ny = o.shown[1] + TAG + 4;
      }
    }
    tagAt.get(el).shown = [nx, ny];
    el.setAttribute('font-size', size1.toFixed(3));
    el.setAttribute('x', (view.x + nx * k()).toFixed(2));
    el.setAttribute('y', (view.y + ny * k()).toFixed(2));
  }

  // ------------------------------------------------------------ gestures
  const pointers = new Map();
  let gesture = null; // { x, y, moved, multi }

  function outlineAt(cx, cy) {
    for (const el of document.elementsFromPoint(cx, cy)) {
      if (el.classList?.contains('tm-c')) return el.dataset.a2;
      if (el === svg) break;
    }
    return null;
  }

  function tap(cx, cy) {
    cancelAnimationFrame(glide);
    const r = svg.getBoundingClientRect();
    const px = cx - r.left;
    const py = cy - r.top;
    const mx = view.x + px * k();
    const my = view.y + py * k();
    lastTap = [mx, my];
    const near = marks
      .filter(shown)
      .map((m) => ({ a2: m.a2, d: Math.hypot(m.x - mx, m.y - my) / k() }))
      .filter((o) => o.d <= MARK_ON * 2)
      .sort((a, b) => a.d - b.d);
    const zoomable = view.w > minW + 1e-6;
    const zoom = () => zoomAt(px, py, 2.5);
    const under = outlineAt(cx, cy);
    const b = under && boxOf.get(under);
    const big = !!b && Math.min(b[2] - b[0], b[3] - b[1]) / k() >= COMFY;
    // 1. Right on a marker's ring, with no other ring close: that one. A ring
    // over a country hardly bigger than itself (Liechtenstein's, on Switzerland)
    // could mean either: a closer look settles it.
    const ring = near.filter((o) => o.d <= MARK_R + 3);
    if (ring.length === 1 && (near.length === 1 || near[1].d > MARK_ON * 1.5 || !zoomable)) {
      if (!under || under === ring[0].a2 || big || !zoomable) return pick(ring[0].a2);
      return zoom();
    }
    if (ring.length > 1) return zoomable ? zoom() : pick(ring[0].a2);
    // 2. A country big enough on screen to be sure of, with no other marker close by.
    const others = near.filter((o) => o.a2 !== under && o.d <= MARK_ON);
    if (under && big && !others.length) return pick(under);
    // 3. Open sea beside a single marker.
    if (!under && near.length && near[0].d <= MARK_ON && (near.length === 1 || near[1].d > MARK_ON * 1.5)) return pick(near[0].a2);
    // 4. Too close to call: zoom in on the spot.
    if (zoomable && (under || near.length)) return zoom();
    // 5. As close as the map goes: the best guess.
    if (near.length && near[0].d <= MARK_ON) return pick(near[0].a2);
    if (under) return pick(under);
    if (past && document.elementsFromPoint(cx, cy).some((el) => el.classList?.contains('tm-base'))) onLand();
    return null;
  }

  svg.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    cancelAnimationFrame(glide);
    host.classList.remove('by-key');
    svg.setPointerCapture?.(ev.pointerId);
    pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pointers.size === 1) gesture = { x: ev.clientX, y: ev.clientY, moved: false, multi: false };
    else if (gesture) gesture.multi = true;
  });
  svg.addEventListener('pointermove', (ev) => {
    const prev = pointers.get(ev.pointerId);
    if (!prev) return;
    const r = svg.getBoundingClientRect();
    if (pointers.size === 1) {
      if (gesture && !gesture.moved && Math.hypot(ev.clientX - gesture.x, ev.clientY - gesture.y) > TAP_SLOP) gesture.moved = true;
      if (gesture?.moved) {
        view = { ...view, x: view.x - (ev.clientX - prev.x) * k(), y: view.y - (ev.clientY - prev.y) * k() };
        apply();
      }
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.entries()].map(([id, p]) => (id === ev.pointerId ? { x: ev.clientX, y: ev.clientY } : p));
      const [a0, b0] = [...pointers.values()];
      const d0 = Math.hypot(a0.x - b0.x, a0.y - b0.y) || 1;
      const d1 = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const m0 = { x: (a0.x + b0.x) / 2 - r.left, y: (a0.y + b0.y) / 2 - r.top };
      const m1 = { x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top };
      zoomAt(m0.x, m0.y, d1 / d0);
      view = { ...view, x: view.x - (m1.x - m0.x) * k(), y: view.y - (m1.y - m0.y) * k() };
      apply();
      if (gesture) gesture.moved = true;
    }
    pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  });
  const end = (ev) => {
    if (!pointers.has(ev.pointerId)) return;
    pointers.delete(ev.pointerId);
    if (pointers.size === 0 && gesture) {
      const g = gesture;
      gesture = null;
      if (!g.moved && !g.multi && ev.type === 'pointerup') tap(ev.clientX, ev.clientY);
    }
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  svg.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const r = svg.getBoundingClientRect();
    const unit = ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? r.height : 1;
    zoomAt(ev.clientX - r.left, ev.clientY - r.top, Math.exp(-ev.deltaY * unit * 0.0022));
  }, { passive: false });
  // The keyboard: the map moves under a crosshair in the middle of its open part.
  const centre = () => [size.w / 2, Math.max(size.h - BAR, size.h / 2) / 2];
  svg.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
    const [cx, cy] = centre();
    if (step) view = { ...view, x: view.x + step[0] * view.w * 0.08, y: view.y + step[1] * view.w * 0.08 };
    else if (ev.key === '+' || ev.key === '=') zoomAt(cx, cy, 1.6);
    else if (ev.key === '-' || ev.key === '_') zoomAt(cx, cy, 1 / 1.6);
    else if (ev.key === 'Enter' || ev.key === ' ') {
      const r = svg.getBoundingClientRect();
      tap(r.left + cx, r.top + cy);
    } else return;
    ev.preventDefault();
    host.classList.add('by-key');
    cross.style.top = `${cy}px`;
    apply();
  });
  zoomBar.addEventListener('click', (ev) => {
    const z = ev.target.closest('[data-z]')?.dataset.z;
    if (z === 'in') zoomAt(size.w / 2, size.h / 2, 2);
    else if (z === 'out') zoomAt(size.w / 2, size.h / 2, 0.5);
    else if (z === 'all') showAll();
  });

  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => measure()) : null;
  ro?.observe(svg);
  measure();

  return {
    /** Pick a country from outside the map (the list), and bring it into view. */
    choose(a2) {
      const b = boxOf.get(a2);
      if (!b) return;
      fitBox(b, 1.2);
      pick(a2);
    },
    /** Light up shapes (their numbers), and glide until they fill the map. */
    light(ids, cls, pad = 0.35) {
      const boxes = ids.map((id) => boxOf.get(String(id))).filter(Boolean);
      for (const id of ids) mark(id, cls, true);
      // The one lit up is drawn last, so its border is whole.
      for (const id of ids) svg.querySelectorAll(`.tm-c[data-a2="${id}"]`).forEach((el) => el.parentNode.append(el));
      if (!boxes.length) return;
      const b = [0, 1, 2, 3].map((i) => Math[i < 2 ? 'min' : 'max'](...boxes.map((x) => x[i])));
      glideTo(around(b, pad));
    },
    /** Write a name on the map: where it was tapped, or (with `on`) in the middle of the shape. */
    name(id, text, { on = false, cls = '', alone = false } = {}) {
      if (on) lastTap = null;
      if (alone) tags.querySelectorAll('.passing').forEach((el) => el.remove());
      tag(id, text, `${cls}${alone ? ' passing' : ''}`);
    },
    /** Mark a country tried and wrong. */
    markWrong(a2) {
      mark(a2, 'no', true);
      if (picked === a2) {
        mark(a2, 'sel', false);
        picked = null;
      }
    },
    destroy() {
      ro?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      cancelAnimationFrame(glide);
      host.innerHTML = '';
    },
    get picked() {
      return picked;
    },
  };
}
