// lang/<code>-empires.json: the names of the Lost empires rounds' states in each
// language, by their English name. Run after tools/build-empires.py and
// tools/build-names.mjs, whose names it picks from.
//   node tools/build-empire-names.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));

const wanted = new Set();
for (const s of read('data/empires.json').states) for (const n of [s.n, ...(s.a || [])]) wanted.add(n);
for (const f of fs.readdirSync(path.join(root, 'data/empires'))) {
  if (/^-?\d+\.json$/.test(f)) for (const [name] of read(`data/empires/${f}`).shapes) wanted.add(name);
}

const past = read('data/history.json').states.rows.map((r) => r[0]);
const today = read('data/countries.json');
const sizes = [];
for (const lang of fs.readdirSync(path.join(root, 'lang')).map((f) => /^(\w+)-names-history\.json$/.exec(f)?.[1]).filter(Boolean)) {
  const out = {};
  const countries = read(`lang/${lang}-names-countries.json`).countries;
  for (const c of today) if (wanted.has(c.name) && countries[c.a3]?.[0]) out[c.name] = countries[c.a3][0];
  // A state of the past wins over a country of the same name.
  const states = read(`lang/${lang}-names-history.json`).pastcountries;
  past.forEach((name, i) => { if (wanted.has(name) && states[i]?.[0]) out[name] = states[i][0]; });
  const text = JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1))));
  fs.writeFileSync(path.join(root, `lang/${lang}-empires.json`), text);
  sizes.push(`${lang} ${Object.keys(out).length} (${(text.length / 1024).toFixed(0)}K)`);
}
console.log(`${wanted.size} names; ${sizes.join(', ')}`);
