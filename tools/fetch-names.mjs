// Downloads the names of the game's answers in its other languages, from Wikidata.
//
//   node tools/fetch-names.mjs --raw <history downloads> --ne <Natural Earth folder> \
//     --gnc <geonamescache data folder> --nature <nature downloads> --out <cache folder>
//
// --raw is the folder tools/fetch-history.mjs filled (its qids-events.json is
// written by tools/build-events.mjs). Every query's answer is kept in --out, so a
// second run only asks for what is missing. The result, <out>/names.json, is what
// tools/build-names.mjs reads.
//
// Each answer is tied to its Wikidata item:
//   countries      Natural Earth's WIKIDATAID, by ISO code
//   US states      their ISO 3166-2 code (P300)
//   cities         Natural Earth's WIKIDATAID, else the item with their GeoNames id (P1566)
//   physical       the item tools/build-data.mjs matched the row to (atlas-ids.json in
//                  --nature), else Natural Earth's wikidataid, else the natural
//                  feature with that English name
//   people, former countries, sites   the item with that English label in the downloads
//   events         the item tools/build-events.mjs built the row from

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { key } from '../js/text.js';
import { rowsOf, threeDigits } from '../js/columns.js';
import { fameOf, yearOf, useRoughDates } from './wiki-helpers.mjs';
import { HERITAGE_ADDED } from './world-heritage.mjs';
import { ADDED_SITES, HISTORY_AUDIT } from './history-extras.mjs';
import { FAMOUS_STATES } from './famous-states.mjs';
import { EXTRA_CITIES } from './extra-cities.mjs';

const LANGS = ['es', 'pt', 'fr', 'de', 'id', 'ru', 'el', 'hi', 'he'];
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const rawDir = arg('--raw');
const neDir = arg('--ne');
const gncDir = arg('--gnc');
const natureDir = arg('--nature');
const outDir = arg('--out');
if (!rawDir || !neDir || !gncDir || !natureDir || !outDir) {
  console.error('usage: node tools/fetch-names.mjs --raw <folder> --ne <folder> --gnc <folder> --nature <folder> --out <folder>');
  process.exit(1);
}
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const data = (f) => JSON.parse(fs.readFileSync(path.join(root, 'data', `${f}.json`), 'utf8'));
const readJSON = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const ne = (f) => readJSON(path.join(neDir, `${f}.geojson`)).features.map((x) => x.properties);
const prop = (p, k) => p[k] ?? p[k.toUpperCase()] ?? p[k.toLowerCase()];
const QID = /^Q\d+$/;
fs.mkdirSync(path.join(outDir, 'q'), { recursive: true });

// Cities worth naming in other languages: the bigger and better known ones.
const CITY_MIN_POP = 50000;
const CITY_MIN_FAME = 50;
// Physical features searched by name when Natural Earth has no item for them.
const PHYSICAL_MIN_FAME = 10;

// ------------------------------------------------------------------ queries

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function sparql(query) {
  const file = path.join(outDir, 'q', crypto.createHash('sha1').update(query).digest('hex') + '.json');
  if (fs.existsSync(file)) return readJSON(file);
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch('https://query.wikidata.org/sparql', {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          accept: 'application/sparql-results+json',
          'user-agent': 'map-quiz-data-build/1.0 (static game data)',
        },
        body: new URLSearchParams({ query }),
      });
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
      // A name's language comes as xml:lang; kept as <field>Lang.
      const rows = (await res.json()).results.bindings.map((b) => Object.fromEntries(Object.entries(b)
        .flatMap(([k, v]) => (v['xml:lang'] ? [[k, v.value], [`${k}Lang`, v['xml:lang']]] : [[k, v.value]]))));
      fs.writeFileSync(file, JSON.stringify(rows));
      return rows;
    } catch (err) {
      if (attempt >= 6 || /HTTP 4\d\d:/.test(err.message)) throw err;
      await sleep(2000 * attempt * attempt);
    }
  }
}
const qOf = (uri) => uri.replace(/^.*\//, '');
const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, (i + 1) * n));
async function inBatches(list, size, run, label) {
  const parts = chunks(list, size);
  const out = [];
  let done = 0;
  const workers = Array.from({ length: 3 }, async () => {
    while (parts.length) {
      const part = parts.shift();
      out.push(...(await run(part)));
      done++;
      if (done % 20 === 0) console.log(`  ${label}: ${done} queries`);
    }
  });
  await Promise.all(workers);
  return out;
}
const str = (s) => JSON.stringify(s);

// --------------------------------------------------------------- the items

const ids = { countries: {}, states: {}, cities: {}, physical: {}, people: {}, pastcountries: {}, sites: {}, events: {} };

// Countries.
const neAdmin = [...ne('ne_10m_admin_0_countries'), ...ne('ne_50m_admin_0_countries')];
for (const c of data('countries')) {
  const hit = neAdmin.find((p) => [p.ISO_A3, p.ADM0_A3, p.ISO_A3_EH, p.SOV_A3].includes(c.a3) && QID.test(p.WIKIDATAID || ''))
    || neAdmin.find((p) => key(p.NAME_EN || p.NAME || '') === key(c.name) && QID.test(p.WIKIDATAID || ''));
  if (hit) ids.countries[c.a3] = hit.WIKIDATAID;
}

// US states.
{
  const rows = await sparql(`SELECT ?item ?code WHERE { ?item wdt:P300 ?code . FILTER(STRSTARTS(?code, "US-") && STRLEN(?code) = 5) ?item wdt:P31 wd:Q35657 . }`);
  const byCode = new Map(rows.map((r) => [r.code.slice(3), qOf(r.item)]));
  for (const s of data('states')) if (byCode.has(s.code)) ids.states[s.code] = byCode.get(s.code);
}

// Cities: find each one's GeoNames record by country, population and place.
{
  const cities = rowsOf(data('cities'));
  const gn = Object.values(readJSON(path.join(gncDir, 'cities500.json')));
  const byPlace = new Map();
  for (const c of gn) byPlace.set(`${c.countrycode}|${threeDigits(c.population)}|${(+c.latitude).toFixed(2)}|${(+c.longitude).toFixed(2)}`, c.geonameid);
  const byName = new Map();
  for (const c of gn) {
    const k = `${c.countrycode}|${key(c.name)}`;
    if (!byName.has(k) || (byName.get(k).population || 0) < (c.population || 0)) byName.set(k, c);
  }
  const nePlaces = ne('ne_10m_populated_places');
  const neByGn = new Map(nePlaces.filter((p) => QID.test(p.WIKIDATAID || '')).map((p) => [String(p.GEONAMESID), p.WIKIDATAID]));
  const want = [];
  const extra = new Map(EXTRA_CITIES.map((c) => [`${c.countrycode}|${key(c.name)}`, c.q]));
  cities.forEach((r, i) => {
    const [name, , cc, , pop, lat, lon, fame, flags] = r;
    if (extra.has(`${cc}|${key(name)}`)) {
      ids.cities[i] = extra.get(`${cc}|${key(name)}`);
      return;
    }
    if (!(pop >= CITY_MIN_POP || fame >= CITY_MIN_FAME || flags)) return;
    const gid = byPlace.get(`${cc}|${pop}|${(+lat).toFixed(2)}|${(+lon).toFixed(2)}`) ?? byName.get(`${cc}|${key(name)}`)?.geonameid;
    if (gid == null) return;
    if (neByGn.has(String(gid))) ids.cities[i] = neByGn.get(String(gid));
    else want.push([i, String(gid)]);
  });
  // Several items can carry the same GeoNames id (a city and its municipality):
  // the one with the most Wikipedia articles is the city people know.
  const found = await inBatches(want, 300, (part) => sparql(`SELECT ?gn ?item ?sl WHERE {
    VALUES ?gn { ${part.map(([, g]) => str(g)).join(' ')} }
    ?item wdt:P1566 ?gn ; wikibase:sitelinks ?sl . }`), 'cities by GeoNames id');
  const best = new Map();
  for (const r of found) if (!best.has(r.gn) || +r.sl > best.get(r.gn).sl) best.set(r.gn, { q: qOf(r.item), sl: +r.sl });
  for (const [i, g] of want) if (best.has(g)) ids.cities[i] = best.get(g).q;
}

// Physical features.
{
  const rows = rowsOf(data('physical'));
  const files = [
    ['river', ['ne_10m_rivers_europe', 'ne_10m_rivers_north_america']],
    ['lake', ['ne_10m_lakes', 'ne_10m_lakes_europe', 'ne_10m_lakes_north_america']],
    ['mountain', ['ne_10m_geography_regions_elevation_points']],
    ['region', ['ne_10m_geography_regions_polys', 'ne_10m_geography_regions_points']],
    ['marine', ['ne_10m_geography_marine_polys']],
  ];
  const group = (type) => (['river', 'lake', 'mountain'].includes(type) ? type
    : ['sea', 'bay', 'strait', 'ocean'].includes(type) ? 'marine' : 'region');
  const byName = new Map(); // group|key -> Set of items
  for (const [g, list] of files) {
    for (const f of list) {
      for (const p of ne(f)) {
        const q = prop(p, 'wikidataid');
        const name = prop(p, 'name');
        if (!QID.test(q || '') || !name) continue;
        const k = `${g}|${key(name)}`;
        if (!byName.has(k)) byName.set(k, new Set());
        byName.get(k).add(q);
      }
    }
  }
  const search = [];
  const matched = readJSON(path.join(natureDir, 'atlas-ids.json'));
  if (matched.length !== rows.length) throw new Error('atlas-ids.json is out of date: run tools/build-data.mjs');
  rows.forEach((r, i) => {
    const hits = byName.get(`${group(r[2])}|${key(r[0])}`);
    if (matched[i]) ids.physical[i] = matched[i];
    else if (hits?.size === 1) ids.physical[i] = [...hits][0];
    else if (r[5] >= PHYSICAL_MIN_FAME) search.push(i);
  });
  // By English name or one of its other names ("Amazon River"), among bodies of
  // water and landforms; the best known item wins.
  const ROOTS = 'wd:Q15324 wd:Q271669 wd:Q4022 wd:Q23397 wd:Q8502 wd:Q46831 wd:Q23442 wd:Q34763 wd:Q8514 wd:Q75520 wd:Q34038 wd:Q165 wd:Q39594 wd:Q37901 wd:Q9430 wd:Q8072 wd:Q33837 wd:Q1402592 wd:Q7944';
  const labelsOf = (i) => {
    const [name, al, type] = rows[i];
    const list = [name, ...(al ? al.split('|') : [])];
    if (type === 'river') list.push(`${name} River`);
    if (type === 'lake' && !/\blake\b/i.test(name)) list.push(`Lake ${name}`);
    return list.filter((l) => /^[\x20-\x7e\u00c0-\u024f]+$/.test(l));
  };
  const wanted = [...new Set(search.flatMap(labelsOf))];
  const found = await inBatches(wanted, 60, (part) => sparql(`SELECT ?name ?item ?sl (GROUP_CONCAT(DISTINCT ?iso) AS ?isos) WHERE {
    VALUES ?name { ${part.map((l) => `${str(l)}@en`).join(' ')} }
    ?item rdfs:label ?name ; wikibase:sitelinks ?sl .
    FILTER EXISTS { VALUES ?root { ${ROOTS} } ?item wdt:P31/wdt:P279* ?root . }
    OPTIONAL { ?item wdt:P17/wdt:P297 ?iso } } GROUP BY ?name ?item ?sl`), 'physical features by name');
  const byLabel = new Map();
  for (const r of found) {
    if (!byLabel.has(r.name)) byLabel.set(r.name, []);
    byLabel.get(r.name).push({ q: qOf(r.item), sl: +r.sl, isos: (r.isos || '').split(' ').filter(Boolean) });
  }
  for (const i of search) {
    // A namesake elsewhere doesn't count: the item must be in one of the row's
    // countries, when both say where they are.
    const ccs = (rows[i][3] || '').split(' ').filter(Boolean);
    const here = (h) => !ccs.length || !h.isos.length || h.isos.some((c) => ccs.includes(c));
    const best = labelsOf(i).flatMap((l) => byLabel.get(l) || []).filter(here).sort((a, b) => b.sl - a.sl)[0];
    if (best) ids.physical[i] = best.q;
  }
}

// Known by another label there than here, or with a namesake as well known.
const ITEMS = {
  people: {
    'Lou Andreas-Salomé': 'Q38873', 'Alexander Glazunov': 'Q25872', 'Lázaro Cárdenas': 'Q296718', 'Henryk Wieniawski': 'Q272184',
    'Pavel Sukhoi': 'Q310347', 'Bernal Díaz del Castillo': 'Q315795', "Juan O'Gorman": 'Q1378325',
  },
  pastcountries: { 'Olmec civilization': 'Q135364', 'New Kingdom of Egypt': 'Q180568', 'Mamluk dynasty of Delhi': 'Q847420' },
  sites: {
    'Syracuse@IT': 'Q13670', 'Gela@IT': 'Q39971', 'Tyre@LB': 'Q82070', 'Larissa@GR': 'Q178405', 'Side@TR': 'Q152405', 'Edessa@TR': 'Q1190403',
    'Sebastia@IL': 'Q2918480', 'Golden Gate@IL': 'Q1367167', 'Stećci': 'Q63724', 'The Dolomites': 'Q1283', 'Hiraizumi': 'Q1203004',
    'Old Town of Prague': 'Q748211', 'Old Town of Edinburgh': 'Q591133', 'Historic Quarter of Valparaíso': 'Q33986', 'Heard and McDonald Islands': 'Q131198',
  },
};
// People, former countries and sites: by their label in the downloads.
{
  const raw = (prefix) => fs.readdirSync(rawDir).filter((f) => f.startsWith(prefix) && f.endsWith('.json'))
    .flatMap((f) => {
      const d = readJSON(path.join(rawDir, f));
      return Array.isArray(d) ? d : [];
    });
  const index = (records, idOf, when) => {
    const m = new Map();
    for (const r of records) {
      const q = idOf(r);
      if (!QID.test(q || '') || !r.label) continue;
      const k = key(r.label);
      if (!m.has(k)) m.set(k, []);
      if (!m.get(k).some((x) => x.q === q)) m.get(k).push({ q, y: when(r), ccs: String(r.ccs || '').split(' ').filter(Boolean), fame: fameOf(r.sl) });
    }
    return m;
  };
  // Several of one name (Petra in Jordan and in Georgia): the one of that year,
  // or else the one there that is about as well known.
  const pick = (m, name, y, fame, ccs = '') => {
    const list = m.get(key(name)) || [];
    if (list.length === 1) return list[0].q;
    const same = list.filter((x) => y != null && x.y === y);
    if (same.length === 1) return same[0].q;
    const there = String(ccs).split(' ').filter(Boolean);
    const off = (x) => Math.abs(x.fame - fame);
    const near = (same.length ? same : list).filter((x) => off(x) <= 8 && (!there.length || !x.ccs.length || x.ccs.some((cc) => there.includes(cc)))).sort((a, b) => off(a) - off(b));
    return near.length && (near.length === 1 || off(near[0]) < off(near[1])) ? near[0].q : null;
  };
  useRoughDates(rawDir);
  const history = data('history');
  const people = index(raw('people-details-'), (r) => r.p, (r) => yearOf(r.born, r.p));
  for (const r of raw('people-extra-')) if (r.title && QID.test(r.s || '')) people.set(key(r.title), [{ q: r.s, y: null }]);
  history.people.rows.forEach((r, i) => {
    const q = pick(people, r[0], r[3], r[5]);
    if (ITEMS.people[r[0]] || q) ids.people[i] = ITEMS.people[r[0]] || q;
  });
  const states = index([...raw('states-details-'), ...raw('clio-details-')], (r) => r.s, (r) => yearOf(r.start, r.s));
  for (const r of raw('states-extra-')) if (r.title && QID.test(r.s || '')) states.set(key(r.title), [{ q: r.s, y: null }]);
  for (const r of raw('states-famous-')) if (FAMOUS_STATES.has(r.title) && QID.test(r.s || '')) states.set(key(FAMOUS_STATES.get(r.title).name), [{ q: r.s, y: null }]);
  // Those the audit gave another name, by the one they had.
  for (const [was, { name }] of Object.entries(HISTORY_AUDIT.states)) {
    const known = name && !states.has(key(name)) && states.get(key(was.split('@')[0]));
    if (known) states.set(key(name), known);
  }
  history.states.rows.forEach((r, i) => {
    const q = pick(states, r[0], r[3], r[7], r[5]);
    if (ITEMS.pastcountries[r[0]] || q) ids.pastcountries[i] = ITEMS.pastcountries[r[0]] || q;
  });
  const sites = index(['ancient-details-', 'heritage-details-', 'heritagex-details-', 'sitesx-details-'].flatMap(raw), (r) => r.s, () => null);
  for (const r of raw('sites-extra-')) if (r.title && QID.test(r.s || '') && !sites.has(key(r.title))) sites.set(key(r.title), [{ q: r.s, y: null }]);
  for (const [, name, , , , , , q] of HERITAGE_ADDED) if (QID.test(q) && !sites.has(key(name))) sites.set(key(name), [{ q, y: null }]);
  for (const [name, , , , , , , q] of ADDED_SITES) if (q) sites.set(key(name), [{ q, y: null }]);
  history.sites.rows.forEach((r, i) => {
    const q = pick(sites, r[0], null, r[5], r[3]);
    const known = ITEMS.sites[`${r[0]}@${r[3]}`] || ITEMS.sites[r[0]];
    if (known || q) ids.sites[i] = known || q;
  });
}

// Events: tools/build-events.mjs wrote each row's item.
{
  const file = path.join(rawDir, 'qids-events.json');
  const qids = fs.existsSync(file) ? readJSON(file) : [];
  const rows = data('events').rows;
  if (qids.length !== rows.length) throw new Error(`qids-events.json has ${qids.length} rows, events.json ${rows.length}: run tools/build-events.mjs, or tools/apply-history-audit.mjs with --raw`);
  else qids.forEach((q, i) => QID.test(q || '') && (ids.events[i] = q));
}

for (const [k, v] of Object.entries(ids)) console.log(`${k}: ${Object.keys(v).length} items`);
fs.writeFileSync(path.join(outDir, 'ids.json'), JSON.stringify(ids));

// ---------------------------------------------------------------- the names

const all = [...new Set(Object.values(ids).flatMap((m) => Object.values(m)))];
// Items already in names.json keep their names (delete the file to fetch them all
// again), so new items don't shift every later batch and miss the cache.
const namesFile = path.join(outDir, 'names.json');
const before = fs.existsSync(namesFile) ? readJSON(namesFile) : {};
const todo = all.filter((q) => !before[q]);
console.log(`names of ${all.length} items, ${todo.length} not fetched before`);
const got = await inBatches(todo, 150, (part) => sparql(`SELECT ?item ?l ?t WHERE {
  VALUES ?item { ${part.map((q) => `wd:${q}`).join(' ')} }
  { ?item rdfs:label ?l . BIND("l" AS ?t) } UNION { ?item skos:altLabel ?l . BIND("a" AS ?t) }
  FILTER(LANG(?l) IN (${LANGS.map(str).join(', ')})) }`), 'names');
// { item: { lang: [label, ...other names] } }
const names = {};
for (const q of all) if (before[q]) names[q] = before[q];
for (const r of got) {
  if (!LANGS.includes(r.lLang)) continue;
  const q = qOf(r.item);
  names[q] ||= {};
  const list = (names[q][r.lLang] ||= []);
  if (r.t === 'l') list.unshift(r.l);
  else list.push(r.l);
}
fs.writeFileSync(namesFile, JSON.stringify(names));
console.log(`names.json: ${Object.keys(names).length} items`);

// ---------------------------------------------------------- article titles

// The title of each item's Wikipedia article: often the name a language's
// readers know best ("Εκουαδόρ", where Wikidata's label is "Ισημερινός").
// Kept in <out>/titles.json, { item: { lang: title } }; a second run only asks
// for items it hasn't seen.
const titlesFile = path.join(outDir, 'titles.json');
const titlesBefore = fs.existsSync(titlesFile) ? readJSON(titlesFile) : {};
const titleTodo = all.filter((q) => !titlesBefore[q]);
console.log(`article titles of ${all.length} items, ${titleTodo.length} not fetched before`);
const sites = LANGS.map((l) => `<https://${l}.wikipedia.org/>`).join(' ');
const gotTitles = await inBatches(titleTodo, 150, (part) => sparql(`SELECT ?item ?t WHERE {
  VALUES ?item { ${part.map((q) => `wd:${q}`).join(' ')} }
  VALUES ?site { ${sites} }
  ?article schema:about ?item ; schema:isPartOf ?site ; schema:name ?t }`), 'titles');
const titles = {};
for (const q of all) titles[q] = titlesBefore[q] || {};
for (const r of gotTitles) if (LANGS.includes(r.tLang)) titles[qOf(r.item)][r.tLang] = r.t;
fs.writeFileSync(titlesFile, JSON.stringify(titles));
console.log(`titles.json: ${Object.values(titles).filter((t) => Object.keys(t).length).length} items with an article`);
