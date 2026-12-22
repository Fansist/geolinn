#!/usr/bin/env node
// Builds data/shapes.json: a detailed outline of every country the Outline
// daily and the picture questions can ask for. The world map (data/world.json)
// is cut down for its size on screen, so a small country there is only a few
// points: Mauritius came out as a triangle.
//   node tools/build-outlines.mjs --ne <dir with ne_10m_admin_0_countries.geojson>
// Sources: Natural Earth 1:10m (public domain), and tools/outline-extras.json
// for two countries it draws with only a handful of points.
//
// Each country gets its own map, centred on it (Lambert azimuthal equal-area),
// framed on the islands that belong to its familiar shape, and scaled so that
// the longer side is 1000 units.

import fs from 'node:fs';
import path from 'node:path';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const src = JSON.parse(fs.readFileSync(path.join(arg('--ne'), 'ne_10m_admin_0_countries.geojson'), 'utf8'));
const { codes } = JSON.parse(fs.readFileSync(path.join(root, 'data/outlines.json'), 'utf8'));
const extras = JSON.parse(fs.readFileSync(path.join(root, 'tools/outline-extras.json'), 'utf8'));

const SIZE = 1000;
const TOLERANCE = 1.9; // about half a pixel on a phone
const RAD = Math.PI / 180;
const KM = 6371;

// Areas drawn with the country the atlas lists their towns under.
const JOIN = { CY: ['CY-N', 'Cyprus U.N. Buffer Zone', 'Akrotiri', 'Dhekelia'], SO: ['SO-S'], IL: ['PS'] };
// Single pieces that move: a point inside, from, to.
const MOVE = [{ at: [34.3, 45.2], from: 'RU', to: 'UA' }]; // Crimea
// Cut along a parallel: the atlas lists Western Sahara's towns separately.
const SOUTH_EDGE = { MA: 27.6667 };
// Countries known by their mainland: far parts stay out of the frame.
const MAINLAND = new Set(['US', 'FR', 'NL', 'ES', 'PT', 'NO', 'EC', 'CL', 'ZA', 'BR', 'CO', 'AU', 'CR', 'VE', 'IN', 'YE', 'HN', 'NI', 'UA', 'RU', 'CA']);
// How far apart islands may be and still share the frame, in frame sizes. Default 0.3.
const REACH = { KI: 0.9, MH: 1.5, CV: 1.5, KM: 1.6, ST: 4, GQ: 1, MY: 0.8, FJ: 0.5, VU: 0.5, SB: 0.5, BS: 0.5, GD: 0.8, TT: 0.8, NZ: 0.15 };
// Atolls too small to see at this scale are drawn as dots of this radius.
const DOTS = { MH: 11 };

const codeOf = (p) => {
  const a = p.ISO_A2_EH && p.ISO_A2_EH !== '-99' ? p.ISO_A2_EH : p.ISO_A2;
  return a && a !== '-99' ? a : { Kosovo: 'XK', 'N. Cyprus': 'CY-N', Somaliland: 'SO-S' }[p.NAME] || p.NAME;
};
const inside = ([x, y], ring) => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

const polysOf = new Map();
for (const f of src.features) {
  const code = codeOf(f.properties);
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  polysOf.set(code, [...(polysOf.get(code) || []), ...polys]);
}
for (const [to, list] of Object.entries(JOIN)) for (const from of list) polysOf.set(to, [...polysOf.get(to), ...(polysOf.get(from) || [])]);
for (const { at, from, to } of MOVE) {
  const hit = polysOf.get(from).filter((p) => inside(at, p[0]));
  if (hit.length !== 1) throw new Error(`${hit.length} pieces of ${from} at ${at}`);
  polysOf.set(from, polysOf.get(from).filter((p) => p !== hit[0]));
  polysOf.set(to, [...polysOf.get(to), hit[0]]);
}

for (const code of ['VA', 'NR']) polysOf.set(code, extras[code]);
for (const [code, lat] of Object.entries(SOUTH_EDGE)) {
  // Keep the part of each ring north of the parallel (Sutherland-Hodgman).
  polysOf.set(code, polysOf.get(code).map((poly) => poly.map((ring) => {
    const out = [];
    for (let i = 0; i + 1 < ring.length; i++) {
      const [a, b] = [ring[i], ring[i + 1]];
      if (a[1] >= lat) out.push(a);
      if ((a[1] >= lat) !== (b[1] >= lat)) out.push([a[0] + ((b[0] - a[0]) * (lat - a[1])) / (b[1] - a[1]), lat]);
    }
    return out.length ? [...out, out[0]] : out;
  }).filter((r) => r.length > 3)).filter((poly) => poly.length));
}

/** Rings with every border shared by two pieces taken out, so joined areas have no line between them. */
function dissolve(rings) {
  const id = ([x, y]) => `${x.toFixed(6)},${y.toFixed(6)}`;
  const edges = new Map();
  for (const ring of rings) {
    for (let i = 0; i + 1 < ring.length; i++) {
      const a = id(ring[i]);
      const b = id(ring[i + 1]);
      if (a === b) continue;
      const back = `${b}|${a}`;
      if (edges.has(back)) edges.delete(back);
      else edges.set(`${a}|${b}`, [ring[i], ring[i + 1]]);
    }
  }
  const from = new Map();
  for (const [k, [p]] of edges) {
    const a = id(p);
    if (!from.has(a)) from.set(a, []);
    from.get(a).push(k);
  }
  const out = [];
  for (const start of [...edges.keys()]) {
    if (!edges.has(start)) continue;
    const ring = [];
    let k = start;
    while (k && edges.has(k)) {
      const [p, q] = edges.get(k);
      edges.delete(k);
      ring.push(p);
      k = (from.get(id(q)) || []).find((e) => edges.has(e));
    }
    if (ring.length >= 3) out.push([...ring, ring[0]]);
  }
  return out;
}

const laea = (lon0, lat0) => {
  const s0 = Math.sin(lat0 * RAD);
  const c0 = Math.cos(lat0 * RAD);
  return ([lon, lat]) => {
    const l = (lon - lon0) * RAD;
    const s = Math.sin(lat * RAD);
    const c = Math.cos(lat * RAD);
    const k = Math.sqrt(2 / Math.max(1e-9, 1 + s0 * s + c0 * c * Math.cos(l)));
    return [KM * k * c * Math.sin(l), -KM * k * (c0 * s - s0 * c * Math.cos(l))];
  };
};
const unproject = (lon0, lat0, [x, y]) => {
  const rho = Math.hypot(x, y) / KM;
  if (rho < 1e-9) return [lon0, lat0];
  const c = 2 * Math.asin(Math.min(1, rho / 2));
  const s0 = Math.sin(lat0 * RAD);
  const c0 = Math.cos(lat0 * RAD);
  const Y = -y / KM;
  const X = x / KM;
  return [
    lon0 + Math.atan2(X * Math.sin(c), rho * c0 * Math.cos(c) - Y * s0 * Math.sin(c)) / RAD,
    Math.asin(Math.cos(c) * s0 + (Y * Math.sin(c) * c0) / rho) / RAD,
  ];
};
const areaOf = (pts) => {
  let s = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) s += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1]);
  return s / 2;
};
const boxOf = (pts) => {
  let b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of pts) b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)];
  return b;
};
const join = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
const sizeOf = (b) => Math.max(b[2] - b[0], b[3] - b[1]);
const gapOf = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));

function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const dx = pts[b][0] - ax;
    const dy = pts[b][1] - ay;
    const len = Math.hypot(dx, dy);
    let best = -1;
    let far = 0;
    for (let i = a + 1; i < b; i++) {
      const d = len > 1e-9 ? Math.abs(dy * (pts[i][0] - ax) - dx * (pts[i][1] - ay)) / len : Math.hypot(pts[i][0] - ax, pts[i][1] - ay);
      if (d > far) { far = d; best = i; }
    }
    if (far > tol) {
      keep[best] = 1;
      stack.push([a, best], [best, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}
function simplifyRing(pts, tol) {
  let k = 1;
  let far = -1;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]);
    if (d > far) { far = d; k = i; }
  }
  return [...simplify(pts.slice(0, k + 1), tol), ...simplify(pts.slice(k), tol).slice(1, -1)];
}
function ringPath(pts) {
  let [px, py] = pts[0].map(Math.round);
  let d = `M${px} ${py}l`;
  const parts = [];
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i].map(Math.round);
    if (x === px && y === py) continue;
    parts.push(`${x - px} ${y - py}`);
    [px, py] = [x, y];
  }
  return parts.length >= 2 ? { d: `${d}${parts.join(' ').replace(/ -/g, '-')}z`, n: parts.length + 1 } : null;
}

const shapes = {};
const report = [];
for (const code of codes) {
  // Longitudes run on past 180° so that nothing is cut at the date line.
  const all = polysOf.get(code);
  const mid = all.map((p) => p[0]).sort((a, b) => Math.abs(areaOf(b)) * Math.cos(b[0][1] * RAD) - Math.abs(areaOf(a)) * Math.cos(a[0][1] * RAD))[0];
  const b0 = boxOf(mid);
  let [lon0, lat0] = [(b0[0] + b0[2]) / 2, (b0[1] + b0[3]) / 2];
  const turn = ([lon, lat]) => [lon - lon0 > 180 ? lon - 360 : lon - lon0 < -180 ? lon + 360 : lon, lat];
  const rings = dissolve(all.flat().map((r) => r.map(turn)));
  let picked = null;
  let frame = null;
  for (let pass = 0; pass < 3; pass++) {
    const to = laea(lon0, lat0);
    const flat = rings.map((r) => { const pts = r.map(to); return { pts, a: areaOf(pts), box: boxOf(pts) }; });
    const outward = Math.sign(flat.reduce((m, r) => (Math.abs(r.a) > Math.abs(m.a) ? r : m)).a);
    const land = flat.filter((r) => Math.sign(r.a) === outward).sort((x, y) => Math.abs(y.a) - Math.abs(x.a));
    const holes = flat.filter((r) => Math.sign(r.a) !== outward);
    const reach = REACH[code] ?? 0.3;
    picked = [land[0]];
    frame = land[0].box;
    // Take in the islands around the biggest one, nearest first, as the frame grows.
    const rest = new Set(land.slice(1));
    for (let more = true; more;) {
      more = false;
      for (const r of [...rest].sort((x, y) => gapOf(x.box, frame) - gapOf(y.box, frame))) {
        const size = sizeOf(frame);
        const grown = join(frame, r.box);
        const share = Math.abs(r.a) / Math.abs(land[0].a);
        const near = gapOf(r.box, frame) <= size * reach;
        // On a mainland country, a small island may not stretch the frame much.
        const wider = Math.max(grown[2] - grown[0] - (frame[2] - frame[0]), grown[3] - grown[1] - (frame[3] - frame[1]));
        const ok = MAINLAND.has(code) || (share < 0.004 && !(code in REACH)) ? wider <= size * 0.02 : near;
        if (!ok) continue;
        picked.push(r);
        rest.delete(r);
        frame = grown;
        more = true;
        break;
      }
    }
    picked.push(...holes.filter((h) => picked.some((r) => h.box[0] >= r.box[0] && h.box[2] <= r.box[2] && h.box[1] >= r.box[1] && h.box[3] <= r.box[3])));
    [lon0, lat0] = pass < 2 ? unproject(lon0, lat0, [(frame[0] + frame[2]) / 2, (frame[1] + frame[3]) / 2]) : [lon0, lat0];
  }
  const k = SIZE / sizeOf(frame);
  const w = Math.round((frame[2] - frame[0]) * k);
  const h = Math.round((frame[3] - frame[1]) * k);
  const biggest = Math.abs(picked[0].a) * k * k;
  let points = 0;
  let parts = 0;
  let d = '';
  for (const r of picked) {
    if (DOTS[code] && sizeOf(r.box) * k < DOTS[code] * 2) {
      const [cx, cy] = [((r.box[0] + r.box[2]) / 2 - frame[0]) * k, ((r.box[1] + r.box[3]) / 2 - frame[1]) * k];
      const dot = ringPath(Array.from({ length: 10 }, (_, i) => [cx + DOTS[code] * Math.cos((i * Math.PI) / 5), cy + DOTS[code] * Math.sin((i * Math.PI) / 5)]));
      d += dot.d;
      points += dot.n;
      parts++;
      continue;
    }
    if (Math.abs(r.a) * k * k < Math.min(14, biggest * 0.02)) continue; // a speck
    const path = ringPath(simplifyRing(r.pts.map(([x, y]) => [(x - frame[0]) * k, (y - frame[1]) * k]), TOLERANCE));
    if (!path) continue;
    d += path.d;
    points += path.n;
    parts++;
  }
  shapes[code] = [w, h, d];
  report.push({ code, points, parts, bytes: d.length, km: Math.round(sizeOf(frame)) });
}
const file = path.join(root, 'data/shapes.json');
fs.writeFileSync(file, `${JSON.stringify(shapes)}\n`);
console.log(`shapes: ${codes.length} countries, ${Math.round(fs.statSync(file).size / 1024)} KB`);
report.sort((a, b) => a.points - b.points);
console.log(`fewest points: ${report.slice(0, 12).map((r) => `${r.code} ${r.points}`).join(', ')}`);
console.log(`most: ${report.slice(-6).map((r) => `${r.code} ${r.points} (${r.bytes} B)`).join(', ')}`);
