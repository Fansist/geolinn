#!/usr/bin/env node
// Builds data/more/: every place the atlas leaves out, in small files by the
// first letters of its names. js/more.js fetches one when a guess isn't found.
//   node tools/build-gazetteer.mjs --gnc <geonamescache data folder> --nature <raw nature folder> --borders <ne_10m_admin_0_countries.geojson>
// Towns come from GeoNames (500 people and up), natural features from Wikidata
// (tools/fetch-nature.mjs), as do the towns of the Northeastern US
// (tools/fetch-towns.mjs). The other names of the cities the atlas does have are
// here as well ("Corinth" for Kórinthos), each on a line that leads to the city.
// Run it after tools/build-data.mjs.

import fs from 'node:fs';
import path from 'node:path';
import { key, normalize } from '../js/text.js';
import { SHARDS, placeKey, shardOf } from '../js/more.js';
import { FOLD } from './fold-countries.mjs';
import { CITY_NICKNAMES, MORE_PLACES, NOT_ITS_NAME } from './more-places.mjs';
import { loadNature, fameFrom } from './nature-places.mjs';
import { rowsOf, threeDigits } from '../js/columns.js';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const gnc = arg('--gnc');
const nature = arg('--nature');
const borders = arg('--borders');
if (!gnc || !nature || !borders) {
  console.error('usage: node tools/build-gazetteer.mjs --gnc <geonamescache data folder> --nature <raw nature folder> --borders <ne_10m_admin_0_countries.geojson>');
  process.exit(1);
}
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'data', 'more');
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const data = (f) => read(path.join(ROOT, 'data', f));
const uniq = (list) => [...new Set(list)];
const fold = (cc) => FOLD[cc] || cc;
const countries = data('countries.json');

const rows = []; // { name, aliases, kinds, ccs, admin1, conts, size, lat, lon, volcano, fame }

// ----------------------------------------------------------------- towns
const cities = rowsOf(data('cities.json'));
const haveCity = new Set();
for (const [name, al, cc, admin1] of cities) for (const n of [name, ...(al ? al.split('|') : [])]) haveCity.add(`${cc}:${cc === 'US' ? admin1 : ''}:${key(n)}`);
// Another name that is really a famous place's (Funkstown, Maryland, was once called Jerusalem).
const famousName = new Set([...countries.map((c) => key(c.name)), ...cities.filter((r) => r[7] >= 60).map((r) => key(r[0]))]);
const SCRIPTS = [/^[\u0400-\u04ff\s-]+$/, /^[\u0370-\u03ff\s-]+$/, /^[\u05d0-\u05ea\s'"-]+$/, /^[\u0900-\u097f\s-]+$/];
const isName = (a) => /^\p{Lu}/u.test(a) && /^[\p{Script=Latin}\s.'’-]+$/u.test(a) && !/^[A-Z]{2,4}$/.test(a);
const byKey = (list) => [...new Map(list.map((a) => [key(a), a])).values()];
const gnTowns = Object.values(read(path.join(gnc, 'cities500.json')));

// Other names of the atlas's own cities, by GeoNames' record of each: in Latin
// letters and in the scripts of the game's languages. Not for the US, where they
// are the names of old villages (Willard, Ohio, was once Chicago), nor names that
// belong to a better-known place, unless the city's own name starts with them
// (Santiago de Compostela).
const otherNames = []; // [other name, row of the city]
{
  const at = (cc, pop, lat, lon) => `${cc}|${threeDigits(pop)}|${Math.round(lat * 100)}|${Math.round(lon * 100)}`;
  const recordAt = new Map(gnTowns.map((c) => [at(fold(c.countrycode), c.population, c.latitude, c.longitude), c]));
  // Those with a population of our own (CITY_POPS) by name: the biggest of that name.
  const recordOf = new Map();
  for (const c of gnTowns) {
    const k = `${fold(c.countrycode)}:${key(c.name)}`;
    if (!(recordOf.get(k)?.population >= c.population)) recordOf.set(k, c);
  }
  const wellKnown = new Map(countries.map((c) => [key(c.name), null]));
  for (const r of cities) if (r[7] >= 50 && !wellKnown.has(key(r[0]))) wellKnown.set(key(r[0]), r);
  const cityOf = new Map(); // 'GR:korinthos' -> the best-known city of that name there
  for (const r of cities) if (!cityOf.has(`${r[2]}:${key(r[0])}`)) cityOf.set(`${r[2]}:${key(r[0])}`, r);
  for (const r of cities) {
    const [name, , cc, , pop, lat, lon] = r;
    const record = recordAt.get(at(cc, pop, lat, lon)) || (cityOf.get(`${cc}:${key(name)}`) === r && recordOf.get(`${cc}:${key(name)}`));
    const alts = (cc !== 'US' && record?.alternatenames) || [];
    for (const a of byKey(alts.filter((x) => x.length > 2 && x.length < 40 && (isName(x) || SCRIPTS.some((re) => re.test(x)))))) {
      const k = key(a);
      if (k.length < 3 || haveCity.has(`${cc}::${k}`) || NOT_ITS_NAME[`${cc}:${name}`]?.includes(a)) continue;
      if (wellKnown.has(k) && wellKnown.get(k) !== r && !normalize(name).startsWith(`${normalize(a)} `)) continue;
      otherNames.push([a, r]);
    }
  }
  for (const [at, names] of Object.entries(CITY_NICKNAMES)) {
    const [cc, name] = at.split(':');
    const r = cityOf.get(`${cc}:${key(name)}`);
    if (!r) throw new Error(`CITY_NICKNAMES: no city ${at}`);
    for (const a of names) otherNames.push([a, r]);
  }
}

for (const c of gnTowns) {
  const cc = fold(c.countrycode);
  let name = c.name.trim();
  if (cc === 'JP') name = name.replace(/-shi$/, '');
  if (/\d/.test(name) || !/\p{L}/u.test(name)) continue;
  const at = `${cc}:${cc === 'US' ? c.admin1code : ''}:`;
  if (haveCity.has(at + key(name))) continue;
  haveCity.add(at + key(name));
  const alts = (c.alternatenames || []).filter((a) => a.length > 2 && a.length < 40 && !/\d/.test(a));
  const latin = byKey(alts.filter((a) => isName(a) && !famousName.has(placeKey(a)))).filter((a) => key(a) !== key(name)).slice(0, cc === 'US' ? 4 : 12);
  const other = SCRIPTS.map((re) => alts.find((a) => re.test(a))).filter(Boolean);
  rows.push({
    name, aliases: [...latin, ...other], kinds: ['city'], ccs: [cc], admin1: cc === 'US' ? c.admin1code || '' : '', conts: [],
    size: c.population || 0, lat: c.latitude, lon: c.longitude, volcano: false, fame: 1,
  });
}
for (const f of fs.readdirSync(nature).filter((n) => /^towns-[A-Z]{2}\.json$/.test(n))) {
  for (const [name, state, pop, lat, lon] of read(path.join(nature, f))) {
    const at = `US:${state}:${key(name)}`;
    if (haveCity.has(at) || /\d/.test(name)) continue;
    haveCity.add(at);
    rows.push({ name, aliases: [], kinds: ['city'], ccs: ['US'], admin1: state, conts: [], size: pop, lat, lon, volcano: false, fame: pop >= 5000 ? 2 : 1 });
  }
}
const towns = rows.length;

// ---------------------------------------------------------------- nature
const contsOf = new Map(countries.map((c) => [c.a2, c.continents]));
const havePlace = new Map(); // kind:name without generic words -> list of country lists
const known = (kind, name, ccs) => (havePlace.get(`${kind}:${placeKey(name)}`) || [])
  .some((have) => !have.length || !ccs.length || have.some((cc) => ccs.includes(cc)));
for (const [name, al, kind, ccs] of rowsOf(data('physical.json'))) {
  for (const n of [name, ...(al ? al.split('|') : [])]) {
    const k = `${kind}:${placeKey(n)}`;
    if (!havePlace.has(k)) havePlace.set(k, []);
    havePlace.get(k).push(ccs ? ccs.split(' ') : []);
  }
}
const seen = new Set();
const famous = [];
for (const p of loadNature(nature, { countries, borders })) {
  const kinds = p.kinds.filter((kind) => {
    const id = `${kind}:${key(p.name)}:${p.ccs[0] || ''}`;
    if (seen.has(id) || known(kind, p.name, p.ccs) || p.aliases.some((a) => known(kind, a, p.ccs))) return false;
    seen.add(id);
    return true;
  });
  if (!kinds.length) continue;
  const usual = uniq(p.ccs.flatMap((cc) => contsOf.get(cc) || []));
  rows.push({
    name: p.name, kinds, ccs: p.ccs, admin1: '', conts: p.conts.join(' ') === usual.join(' ') ? [] : p.conts,
    aliases: [...p.aliases.slice(0, 6), ...Object.entries(p.local).filter(([, n]) => n !== p.name).map(([lang, n]) => `${lang}:${n}`)],
    size: p.elev, lat: p.lat, lon: p.lon, volcano: p.volcano, fame: Math.min(20, fameFrom(p.sl)),
  });
  if (p.sl >= 25) famous.push(`${p.sl} ${kinds.join('+')} ${p.name} (${p.ccs.join(' ')} | ${p.conts.join(' ')})`);
}
for (const p of MORE_PLACES) rows.push({ aliases: [], admin1: '', conts: [], size: 0, lat: null, lon: null, volcano: false, fame: 3, ...p });

// ------------------------------------------------------------------ files
const tidy = (v) => String(v).replace(/[\t\n|]+/g, ' ').trim();
const num = (v, d) => (v == null ? '' : String(Number(Number(v).toFixed(d))));
const lineOf = (r) => {
  const dup = new Set([normalize(r.name)]);
  const aliases = r.aliases.filter((a) => {
    // A local name spelled just like the English one is only kept when it would show differently.
    const m = /^([a-z]{2}):(.+)$/.exec(a);
    const n = `${m ? `${m[1]}:` : ''}${normalize(m ? m[2] : a)}`;
    if (dup.has(n) || (m && dup.has(normalize(m[2])) && normalize(m[2]) === normalize(r.name))) return false;
    dup.add(n);
    return true;
  });
  return [tidy(r.name), aliases.map(tidy).join('|'), r.kinds.join(' '), r.ccs.join(' '), r.admin1, r.conts.join(' '), r.size || '', num(r.lat, 2), num(r.lon, 2), r.volcano ? 1 : '', r.fame]
    .join('\t').replace(/\t+$/, '');
};
const shards = Array.from({ length: SHARDS }, () => new Set());
for (const [a, r] of otherNames) shards[shardOf(placeKey(a))].add([tidy(a), '', `=${tidy(r[0])}`, r[2], r[3]].join('\t'));
for (const r of rows) {
  const line = lineOf(r);
  for (const a of [r.name, ...r.aliases]) {
    const m = /^([a-z]{2}):(.+)$/.exec(a);
    const k = placeKey(m ? m[2] : a, m ? m[1] : null);
    if (k.length >= 2 || a.length === 1) shards[shardOf(k)].add(line);
  }
}
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const sizes = shards.map((lines, n) => {
  const json = JSON.stringify([...lines].sort());
  fs.writeFileSync(path.join(OUT, `${n}.json`), json);
  return json.length;
});
const sorted = sizes.slice().sort((a, b) => b - a);
console.log(`${otherNames.length} other names of ${new Set(otherNames.map(([, r]) => r)).size} cities`);
console.log(`${rows.length} places (${towns} towns, ${rows.length - towns} natural features) in ${SHARDS} files, ${(sorted.reduce((a, b) => a + b) / 1e6).toFixed(1)} MB; half are over ${(sorted[SHARDS / 2] / 1024).toFixed(0)} KB, the largest are ${sorted.slice(0, 5).map((n) => (n / 1024).toFixed(0)).join(', ')} KB`);
if (process.argv.includes('--famous')) console.log(famous.length, famous.slice(0, 400).join('\n'));
