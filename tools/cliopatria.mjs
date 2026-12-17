#!/usr/bin/env node
// Turns Cliopatria (Seshat Global History Databank: the borders and dates of
// past states, 3400 BCE to 2024, CC BY 4.0) into a small list of states for
// tools/build-history.mjs. Download cliopatria.geojson.zip from
// github.com/Seshat-Global-History-Databank/cliopatria and unzip it, then:
//   node --max-old-space-size=6000 tools/cliopatria.mjs --in cliopatria.geojson \
//     --ne ne_10m_admin_0_countries.geojson --out raw-history/cliopatria.json
//
// For each Wikidata item it keeps the names Cliopatria uses, the first and last
// year a state of that item is on its maps, and the countries of today under
// its first shape (its core) and its largest one, core first (from points
// sampled inside each shape).

import fs from 'node:fs';
import { loadCountryAt } from './country-at.mjs';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const input = arg('--in');
const out = arg('--out');
const neFile = arg('--ne');
if (!input || !out || !neFile) {
  console.error('usage: node tools/cliopatria.mjs --in cliopatria.geojson --ne ne_10m_admin_0_countries.geojson --out cliopatria.json');
  process.exit(1);
}

const countryAt = loadCountryAt(neFile);
const geo = JSON.parse(fs.readFileSync(input, 'utf8'));

const byId = new Map();
for (const f of geo.features) {
  const p = f.properties;
  // RELATION rows are ties between states (vassals, unions), not states.
  if (p.Type !== 'POLITY' || !/^Q\d+$/.test(p.Wikidata || '') || !f.geometry) continue;
  const from = Number(p.FromYear);
  const to = Number(p.ToYear);
  const area = Number(p.Area) || 0;
  let e = byId.get(p.Wikidata);
  if (!e) byId.set(p.Wikidata, (e = { q: p.Wikidata, names: [], wiki: p.Wikipedia || '', from, to, area: -1, geometry: null, first: f.geometry }));
  if (!e.names.includes(p.Name)) e.names.push(p.Name);
  if (from < e.from) e.first = f.geometry;
  e.from = Math.min(e.from, from);
  e.to = Math.max(e.to, to);
  if (area > e.area) {
    e.area = area;
    e.geometry = f.geometry;
  }
}

const inRing = (ring, x, y) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

// Today's countries under a shape: a grid of points inside it, each placed in
// a country. Countries with at least a tenth of the points (or the top one).
function countriesUnder(geometry) {
  const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const rings of polys) for (const [x, y] of rings[0]) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  const N = 24;
  const counts = new Map();
  let total = 0;
  let sx = 0, sy = 0;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const x = x0 + ((i + 0.5) / N) * (x1 - x0);
      const y = y0 + ((j + 0.5) / N) * (y1 - y0);
      if (!polys.some((rings) => inRing(rings[0], x, y) && !rings.slice(1).some((h) => inRing(h, x, y)))) continue;
      total++;
      sx += x;
      sy += y;
      const cc = countryAt(x, y);
      if (cc) counts.set(cc, (counts.get(cc) || 0) + 1);
    }
  }
  // A shape too small for the grid: its first point.
  if (!total) {
    const [x, y] = polys[0][0][0];
    const cc = countryAt(x, y);
    return { ccs: cc ? [cc] : [], lon: x, lat: y };
  }
  const ranked = [...counts].sort((a, b) => b[1] - a[1]);
  const ccs = ranked.filter(([, n], i) => i === 0 || n >= total / 10).slice(0, 6).map(([cc]) => cc);
  return { ccs, lon: +(sx / total).toFixed(2), lat: +(sy / total).toFixed(2) };
}

const polities = [];
for (const e of byId.values()) {
  const core = countriesUnder(e.first);
  const { ccs, lon, lat } = countriesUnder(e.geometry);
  polities.push({ q: e.q, names: e.names, wiki: e.wiki, from: e.from, to: e.to, ccs: [...new Set([...core.ccs, ...ccs])], lon, lat });
}
polities.sort((a, b) => a.from - b.from || a.q.localeCompare(b.q));
fs.writeFileSync(out, JSON.stringify({ source: 'Cliopatria (Seshat Global History Databank), CC BY 4.0', polities }));
console.log(`${out}: ${polities.length} states from ${geo.features.length} map shapes`);
