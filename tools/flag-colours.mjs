#!/usr/bin/env node
// Measures the main colours of each country's flag and writes
// tools/flag-colours.json, used by build-prompts for the flag prompts.
//   node tools/flag-colours.mjs --flags path/to/flag-icons/flags/4x3 --resvg path/to/node_modules/@resvg/resvg-js
// Flags are the flag-icons drawings (https://github.com/lipis/flag-icons, MIT).
// Each flag is drawn at 160 px wide and every pixel sorted into a colour;
// a colour counts when it covers at least 3% of the flag, so a small
// emblem's colours don't.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const arg = (k) => process.argv[process.argv.indexOf(k) + 1];
const { Resvg } = createRequire(import.meta.url)(path.resolve(arg('--resvg')));
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const countries = JSON.parse(fs.readFileSync(path.join(root, 'data/countries.json'), 'utf8')).filter((c) => c.kind === 'country');

function colour(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2 / 255;
  const s = mx === mn ? 0 : (mx - mn) / (255 - Math.abs(mx + mn - 255));
  if (l > 0.85 && s < 0.35) return 'white';
  if (mx < 55) return 'black';
  if (s < 0.18) return l > 0.6 ? 'white' : l < 0.3 ? 'black' : 'grey';
  const d = mx - mn;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  if (h < 15 || h >= 335) return 'red';
  if (h < 40) return l < 0.4 ? 'brown' : 'orange';
  if (h < 70) return l < 0.35 ? 'brown' : 'yellow';
  if (h < 170) return 'green';
  if (h < 260) return 'blue';
  return 'purple';
}
// Gold emblems and suns that measure as orange: counted as yellow (gold).
const GOLD = new Set(['ARG', 'AND', 'MDA', 'MNE', 'TKM', 'KGZ']);
const out = {};
for (const c of countries) {
  const file = path.join(arg('--flags'), `${c.a2.toLowerCase()}.svg`);
  const img = new Resvg(fs.readFileSync(file), { fitTo: { mode: 'width', value: 160 } }).render();
  const px = img.pixels;
  const n = {};
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    let k = colour(px[i], px[i + 1], px[i + 2]);
    if (k === 'orange' && GOLD.has(c.a3)) k = 'yellow';
    n[k] = (n[k] || 0) + 1;
  }
  const total = img.width * img.height;
  out[c.a3] = ['red', 'orange', 'yellow', 'green', 'blue', 'white', 'black'].filter((k) => (n[k] || 0) / total >= 0.03);
}
fs.writeFileSync(path.join(root, 'tools/flag-colours.json'), JSON.stringify(out, null, 0).replace(/\],/g, '],\n') + '\n');
console.log(`${Object.keys(out).length} flags measured`);
