#!/usr/bin/env node
// Builds data/world.json: every country's outline as an SVG path on the
// Equal Earth map in js/geo.js, simplified for a small download.
//   node tools/build-world.mjs --ne <dir with ne_50m_admin_0_countries.geojson>
// Source: Natural Earth (public domain).

import fs from 'node:fs';
import path from 'node:path';
import { project, WIDTH, HEIGHT } from '../js/geo.js';
import { foldWorld } from './fold-countries.mjs';
import { rowsOf } from '../js/columns.js';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const ne = process.argv[process.argv.indexOf('--ne') + 1];
const src = JSON.parse(fs.readFileSync(path.join(ne, 'ne_50m_admin_0_countries.geojson'), 'utf8'));
const TOLERANCE = 0.45; // map units (the map is 1000 wide)
const MIN_AREA = 1.2; // drop islands smaller than this, unless they're all a country has

function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    let best = -1;
    let far = 0;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * (pts[i][0] - ax) - dx * (pts[i][1] - ay)) / len;
      if (d > far) {
        far = d;
        best = i;
      }
    }
    if (far > tol) {
      keep[best] = 1;
      stack.push([a, best], [best, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

// A closed ring starts and ends on the same point, so split it at the point
// farthest from the start and simplify the two halves.
function simplifyRing(pts, tol) {
  let k = 1;
  let far = -1;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]);
    if (d > far) {
      far = d;
      k = i;
    }
  }
  const a = simplify(pts.slice(0, k + 1), tol);
  const b = simplify(pts.slice(k), tol);
  return [...a, ...b.slice(1, -1)];
}

const area = (pts) => {
  let s = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) s += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1]);
  return Math.abs(s / 2);
};

// Relative path commands with one decimal: compact and exact enough.
function ringPath(pts) {
  const r = (v) => Math.round(v * 10);
  let [px, py] = [r(pts[0][0]), r(pts[0][1])];
  let d = `M${px / 10} ${py / 10}l`;
  const parts = [];
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = [r(pts[i][0]), r(pts[i][1])];
    if (x === px && y === py) continue;
    parts.push(`${(x - px) / 10} ${(y - py) / 10}`);
    [px, py] = [x, y];
  }
  return `${d}${parts.join(' ').replace(/ -/g, '-')}z`;
}

const countries = {};
const centers = {};
const boxes = {}; // each country's main landmass, for zooming the map to it
let raw = 0;
for (const f of src.features) {
  const pr = f.properties;
  let a2 = pr.ISO_A2_EH && pr.ISO_A2_EH !== '-99' ? pr.ISO_A2_EH : pr.ISO_A2;
  if (!a2 || a2 === '-99') a2 = { Kosovo: 'XK', 'N. Cyprus': 'CY-N', Somaliland: 'SO-S' }[pr.NAME] || null;
  if (!a2) continue;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const rings = [];
  for (const poly of polys) {
    for (const ring of poly) {
      raw += ring.length;
      const pts = simplifyRing(ring.map(([lon, lat]) => project(lon, Math.max(-89.9, Math.min(89.9, lat)))), TOLERANCE);
      if (pts.length >= 3) rings.push({ pts, a: area(pts) });
    }
  }
  if (!rings.length) continue;
  const biggest = Math.max(...rings.map((r) => r.a));
  const kept = rings.filter((r) => r.a >= MIN_AREA || r.a === biggest);
  const d = kept.map((r) => ringPath(r.pts)).join('');
  countries[a2] = (countries[a2] || '') + d;
  // A label point: the middle of the biggest ring's bounding box.
  const big = rings.find((r) => r.a === biggest).pts;
  const xs = big.map((p) => p[0]);
  const ys = big.map((p) => p[1]);
  const r1 = (v) => Math.round(v * 10) / 10;
  if (!centers[a2]) {
    centers[a2] = [r1((Math.min(...xs) + Math.max(...xs)) / 2), r1((Math.min(...ys) + Math.max(...ys)) / 2)];
    boxes[a2] = [r1(Math.min(...xs)), r1(Math.min(...ys)), r1(Math.max(...xs)), r1(Math.max(...ys))];
  }
}
// US states have no outlines here: they're placed at their capital.
const states = {};
const cities = rowsOf(JSON.parse(fs.readFileSync(path.join(root, 'data/cities.json'), 'utf8')));
for (const st of JSON.parse(fs.readFileSync(path.join(root, 'data/states.json'), 'utf8'))) {
  const c = cities.find((r) => r[2] === 'US' && r[3] === st.code && r[0] === st.capital);
  if (c) states[st.code] = project(c[6], c[5]).map((v) => Math.round(v * 10) / 10);
  else console.warn(`no capital found for ${st.name}`);
}
const out = foldWorld({ w: WIDTH, h: HEIGHT, countries, centers, boxes, states });
const file = path.join(root, 'data/world.json');
fs.writeFileSync(file, JSON.stringify(out));
console.log(`world.json: ${Object.keys(countries).length} countries from ${raw} points, ${fs.statSync(file).size} bytes`);
