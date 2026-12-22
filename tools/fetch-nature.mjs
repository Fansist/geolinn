#!/usr/bin/env node
// Downloads natural features from Wikidata into a folder: first the ids of
// everything of a kind (islands, lakes, rivers...) that three Wikipedias cover,
// or fewer with the English one among them, then their names, countries and
// coordinates in batches. tools/build-gazetteer.mjs turns them into the
// lookup files for places the atlas itself doesn't list.
//   node tools/fetch-nature.mjs --out path/to/raw-nature
// Uses curl, so it works behind an HTTPS proxy. Files that exist are skipped,
// so an interrupted download carries on where it stopped.

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const out = arg('--out');
if (!out) {
  console.error('usage: node tools/fetch-nature.mjs --out <folder>');
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });

const ENDPOINT = 'https://query.wikidata.org/sparql';
const AGENT = 'map-quiz-data-build/1.0 (static game data)';
/** The game's kinds of feature, by their main Wikidata class. */
const CLASSES = {
  island: 'Q23442', lake: 'Q23397', river: 'Q4022', mountain: 'Q8502', range: 'Q46831', waterfall: 'Q34038',
  desert: 'Q8514', peninsula: 'Q34763', bay: 'Q39594', strait: 'Q37901', sea: 'Q165', plateau: 'Q75520',
};
/** More main classes that aren't subclasses of the ones above. */
const EXTRA = { island: ['Q33837', 'Q1402592', 'Q207524', 'Q42523'], mountain: ['Q8072', 'Q54050', 'Q207326'], river: ['Q47521', 'Q55659167'], lake: ['Q131681', 'Q187971'], bay: ['Q1322134', 'Q45776'] };
const MIN_SITELINKS = 3;
const LANGS = ['en', 'es', 'pt', 'fr', 'de', 'id', 'ru', 'el', 'hi', 'he'];
const BATCH = 600;
const WORKERS = 3;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let seq = 0;

/** Runs a query and returns its rows as arrays, or null when it fails. */
function sparql(query, seconds = 58) {
  const file = path.join(out, `.query-${process.pid}-${++seq}.rq`);
  fs.writeFileSync(file, query);
  return new Promise((resolve) => {
    const p = spawn('curl', ['-sS', '-f', '-m', String(seconds), ENDPOINT, '-H', 'Accept: text/tab-separated-values', '-H', `User-Agent: ${AGENT}`, '--data-urlencode', `query@${file}`], { stdio: ['ignore', 'pipe', 'ignore'] });
    const chunks = [];
    p.stdout.on('data', (c) => chunks.push(c));
    p.on('close', (code) => {
      fs.rmSync(file, { force: true });
      if (code !== 0) return resolve(null);
      const text = Buffer.concat(chunks).toString('utf8');
      if (/java\.|TimeoutException/.test(text.slice(-4000))) return resolve(null);
      const [head, ...lines] = text.split('\n').filter(Boolean).map((l) => l.split('\t'));
      // An answer cut off half way ends in a line that is too short.
      resolve(!head || lines.some((l) => l.length !== head.length) ? null : lines);
    });
  });
}

async function retry(query, tries = 4) {
  for (let i = 1; ; i++) {
    const rows = await sparql(query);
    if (rows || i >= tries) return rows;
    await sleep(6000 * i);
  }
}

const id = (v) => v.replace(/^<http:\/\/www\.wikidata\.org\/entity\/(Q\d+)>$/, '$1');
const num = (v) => Number(String(v).replace(/^"([^"]*)".*$/, '$1'));
/** "Name"@en -> ['Name', 'en'] */
const text = (v) => {
  const m = /^"(.*)"(?:@([a-z-]+))?$/.exec(v || '');
  return m ? [m[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\'), m[2] || ''] : ['', ''];
};

const save = (name, value) => fs.writeFileSync(path.join(out, name), JSON.stringify(value));
const have = (name) => fs.existsSync(path.join(out, name));
const load = (name) => JSON.parse(fs.readFileSync(path.join(out, name), 'utf8'));

async function pool(jobs, n = WORKERS) {
  const queue = jobs.slice();
  await Promise.all(Array.from({ length: n }, async () => {
    while (queue.length) await queue.shift()();
  }));
}

async function ids(kind) {
  const file = `ids-${kind}.json`;
  if (have(file)) return load(file);
  const t = Date.now();
  const subs = await retry(`SELECT DISTINCT ?c WHERE { ?c wdt:P279* wd:${CLASSES[kind]} }`);
  if (!subs) return console.warn(`GAVE UP on the classes of ${kind}`), {};
  const main = [CLASSES[kind], ...(EXTRA[kind] || [])];
  const rest = [...new Set(subs.map((r) => id(r[0])))].filter((c) => /^Q\d+$/.test(c) && !main.includes(c));
  const found = {};
  const failed = [];
  const run = async (list) => {
    const rows = await retry(`SELECT ?i ?sl ?c WHERE { hint:Query hint:optimizer "None" . VALUES ?c { ${list.map((c) => `wd:${c}`).join(' ')} } ?i wdt:P31 ?c . ?i wikibase:sitelinks ?sl . FILTER(?sl >= ${MIN_SITELINKS}) }`, list.length > 1 ? 2 : 4);
    if (!rows) {
      if (list.length > 1) {
        const mid = list.length >> 1;
        await run(list.slice(0, mid));
        await run(list.slice(mid));
      } else failed.push(list[0]);
      return;
    }
    for (const [i, sl, c] of rows) {
      const q = id(i);
      (found[q] ||= [num(sl), []])[1].push(id(c));
    }
  };
  await pool([...main.map((c) => () => run([c])), ...Array.from({ length: Math.ceil(rest.length / 40) }, (_, k) => () => run(rest.slice(k * 40, k * 40 + 40)))], 2);
  if (failed.length) console.warn(`${kind}: classes that failed: ${failed.join(' ')}`);
  save(file, found);
  console.log(`${kind}: ${Object.keys(found).length} ids from ${rest.length + main.length} classes in ${((Date.now() - t) / 1000).toFixed(0)} s`);
  return found;
}

/** Countries to go through one by one when a class is too big to ask for at once. */
const COUNTRIES = ['Q30', 'Q16', 'Q145', 'Q27', 'Q408', 'Q664', 'Q668', 'Q258', 'Q218', 'Q928', 'Q114', 'Q1033', 'Q117', 'Q843', 'Q837', 'Q854',
  'Q902', 'Q1036', 'Q924', 'Q954', 'Q953', 'Q766', 'Q691', 'Q712', 'Q17', 'Q148', 'Q159', 'Q155', 'Q96', 'Q414', 'Q298', 'Q739', 'Q419', 'Q43', 'Q794',
  'Q38', 'Q142', 'Q183', 'Q29', 'Q20', 'Q34', 'Q33', 'Q189', 'Q252', 'Q833', 'Q869', 'Q881', 'Q36', 'Q212', 'Q974', 'Q115', 'Q1020', 'Q836'];

/** Features with one or two Wikipedias, the English one among them (Shaver Lake). */
async function englishIds(kind) {
  const file = `ids-${kind}.en.json`;
  if (have(file)) return load(file);
  const t = Date.now();
  const subs = await retry(`SELECT DISTINCT ?c WHERE { ?c wdt:P279* wd:${CLASSES[kind]} }`);
  if (!subs) return console.warn(`GAVE UP on the classes of ${kind}`), {};
  const main = [CLASSES[kind], ...(EXTRA[kind] || [])];
  const rest = [...new Set(subs.map((r) => id(r[0])))].filter((c) => /^Q\d+$/.test(c) && !main.includes(c));
  const found = {};
  const failed = [];
  const ask = (list, country) => `SELECT ?i ?sl ?c WHERE { hint:Query hint:optimizer "None" . VALUES ?c { ${list.map((c) => `wd:${c}`).join(' ')} }
    ${country ? `?i wdt:P17 wd:${country} . ?i wdt:P31 ?c .` : '?i wdt:P31 ?c .'} ?i wikibase:sitelinks ?sl . FILTER(?sl = 1 || ?sl = 2)
    ?a schema:about ?i . ?a schema:isPartOf <https://en.wikipedia.org/> . }`;
  const take = (rows) => {
    for (const [i, sl, c] of rows) (found[id(i)] ||= [num(sl), []])[1].push(id(c));
  };
  const run = async (list) => {
    const rows = await retry(ask(list), 2);
    if (rows) take(rows);
    else if (list.length > 1) {
      await run(list.slice(0, list.length >> 1));
      await run(list.slice(list.length >> 1));
    } else {
      for (const c of COUNTRIES) {
        const some = await retry(ask(list, c), 3);
        if (some) take(some);
        else failed.push(`${list[0]} in ${c}`);
      }
    }
  };
  await pool([...main.map((c) => () => run([c])), ...Array.from({ length: Math.ceil(rest.length / 40) }, (_, k) => () => run(rest.slice(k * 40, k * 40 + 40)))], 2);
  if (failed.length) console.warn(`${kind}: failed: ${failed.join(', ')}`);
  save(file, found);
  console.log(`${kind}, English only: ${Object.keys(found).length} ids in ${((Date.now() - t) / 1000).toFixed(0)} s`);
  return found;
}

async function details(all) {
  const list = [...all].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  const jobs = [];
  for (let k = 0; k * BATCH < list.length; k++) {
    const part = list.slice(k * BATCH, (k + 1) * BATCH);
    const file = `more-${part[0]}-${part.length}.json`;
    if (have(file)) continue;
    jobs.push(async () => {
      const values = `VALUES ?i { ${part.map((q) => `wd:${q}`).join(' ')} }`;
      const names = await retry(`SELECT ?i ?n WHERE { ${values} ?i rdfs:label ?n . FILTER(LANG(?n) IN (${LANGS.map((l) => `"${l}"`).join(', ')})) }`);
      const alts = await retry(`SELECT ?i ?a WHERE { ${values} ?i skos:altLabel ?a . FILTER(LANG(?a) = "en") }`);
      const where = await retry(`SELECT ?i ?cc ?at WHERE { ${values} OPTIONAL { ?i wdt:P17/wdt:P297 ?cc } OPTIONAL { ?i wdt:P625 ?at } }`);
      if (!names || !alts || !where) return console.warn(`failed: ${file}`);
      const rows = {};
      for (const [i, n] of names) {
        const [value, lang] = text(n);
        ((rows[id(i)] ||= {}).n ||= {})[lang] = value;
      }
      for (const [i, a] of alts) ((rows[id(i)] ||= {}).a ||= []).push(text(a)[0]);
      for (const [i, cc, at] of where) {
        const r = (rows[id(i)] ||= {});
        const c = text(cc)[0];
        if (c && !(r.cc ||= []).includes(c)) r.cc.push(c);
        const m = /Point\(([-\d.eE]+) ([-\d.eE]+)\)/.exec(at || '');
        if (m && !r.at) r.at = [Number(Number(m[2]).toFixed(3)), Number(Number(m[1]).toFixed(3))];
      }
      save(file, rows);
      done += part.length;
      if (jobs.length && ++batches % 20 === 0) console.log(`${done} of ${list.length} places`);
    });
  }
  let done = list.length - jobs.length * BATCH;
  let batches = 0;
  console.log(`${list.length} places, ${jobs.length} batches to fetch`);
  await pool(jobs);
}

/** English names of the classes, so the builder can leave out the odd ones ("fictional island"). */
async function classNames(used, file = 'classes.json') {
  if (have(file)) return;
  const names = {};
  const list = [...used];
  for (let k = 0; k < list.length; k += 400) {
    const rows = await retry(`SELECT ?c ?n WHERE { VALUES ?c { ${list.slice(k, k + 400).map((c) => `wd:${c}`).join(' ')} } ?c rdfs:label ?n . FILTER(LANG(?n) = "en") }`);
    for (const [c, n] of rows || []) names[id(c)] = text(n)[0];
  }
  save(file, names);
}

/** Heights of mountains, in metres. */
async function heights(list, file = 'heights.json') {
  if (have(file)) return;
  const out = {};
  const jobs = [];
  for (let k = 0; k < list.length; k += 900) {
    jobs.push(async () => {
      const rows = await retry(`SELECT ?i ?h WHERE { VALUES ?i { ${list.slice(k, k + 900).map((q) => `wd:${q}`).join(' ')} } ?i p:P2044/psn:P2044/wikibase:quantityAmount ?h }`);
      for (const [i, h] of rows || []) out[id(i)] = Math.round(num(h));
    });
  }
  await pool(jobs);
  save(file, out);
  console.log(`heights of ${Object.keys(out).length} of ${list.length} mountains`);
}

const all = new Set();
const used = new Set();
const mountains = [];
for (const kind of Object.keys(CLASSES)) {
  for (const [q, [, classes]] of Object.entries(await ids(kind))) {
    all.add(q);
    for (const c of classes) used.add(c);
    if (kind === 'mountain') mountains.push(q);
  }
}
await classNames(used);
await heights(mountains);
await details(all);
// The lesser-covered ones come after, in batches of their own.
const lesser = new Set();
const lesserMountains = [];
for (const kind of Object.keys(CLASSES)) {
  for (const [q, [, classes]] of Object.entries(await englishIds(kind))) {
    if (all.has(q)) continue;
    lesser.add(q);
    for (const c of classes) used.add(c);
    if (kind === 'mountain') lesserMountains.push(q);
  }
}
await classNames(used, 'classes.en.json');
await heights(lesserMountains, 'heights.en.json');
await details(lesser);
console.log('done');
