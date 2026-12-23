#!/usr/bin/env node
// Which dates in the raw Wikidata downloads are only known to a century or a
// decade? Run after fetch-history.mjs and fetch-events.mjs:
//   node tools/fetch-rough-dates.mjs --out path/to/raw-history
//
// It matters twice. "5th century" comes out of the query service as the year
// 500, which is no use as a year of birth. And BC years come out the
// astronomer's way, with a year 0, so 490 BC is -0489, but only for dates known
// to the year: a century keeps its number (-0400). The downloads don't say which
// is which, so this asks, and writes rough-dates.json: {"Q123|-0400": 7, ...},
// with Wikidata's precision (8 a decade, 7 a century, 6 a millennium).
// tools/wiki-helpers.mjs uses it to give every date its real year.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const dir = arg('--out');
if (!dir) {
  console.error('usage: node tools/fetch-bc-dates.mjs --out <folder>');
  process.exit(1);
}

const BC = /^-\d{4,}-\d\d-\d\dT/;
const ROUND = /^\d\d00-01-01T/;
const asked = (v) => BC.test(v) || ROUND.test(v);
const wanted = new Set();
for (const file of fs.readdirSync(dir)) {
  if (!file.endsWith('.json') || /^(cliopatria|qids-|rough-)/.test(file)) continue;
  const rows = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  if (!Array.isArray(rows)) continue;
  for (const r of rows) {
    if (!r || typeof r !== 'object' || !Object.values(r).some(asked)) continue;
    const q = r.s || r.p || r.e;
    if (/^Q\d+$/.test(q)) wanted.add(q);
  }
}

const PROPS = ['P585', 'P580', 'P582', 'P569', 'P570', 'P571', 'P576'];
const sparql = (query) => {
  const file = path.join(dir, '.rough-query.rq');
  fs.writeFileSync(file, query);
  for (let attempt = 1; ; attempt++) {
    try {
      const body = execFileSync('curl', ['-sS', '-f', '-m', '120', 'https://query.wikidata.org/sparql', '-H', 'Accept: application/sparql-results+json',
        '-H', 'User-Agent: map-quiz-data-build/1.0 (static game data)', '--data-urlencode', `query@${file}`], { maxBuffer: 1 << 28 });
      return JSON.parse(body.toString('utf8')).results.bindings;
    } catch (err) {
      if (attempt >= 5) throw err;
      execFileSync('sleep', [String(10 * attempt)]);
    }
  }
};

const ids = [...wanted].sort();
const rough = {};
let exact = 0;
for (let i = 0; i < ids.length; i += 350) {
  const rows = sparql(`SELECT ?s ?t ?n WHERE {
    VALUES ?s { ${ids.slice(i, i + 350).map((q) => `wd:${q}`).join(' ')} }
    VALUES (?p ?v) { ${PROPS.map((p) => `(p:${p} psv:${p})`).join(' ')} }
    ?s ?p ?st . ?st ?v ?node . ?node wikibase:timeValue ?t ; wikibase:timePrecision ?n .
    FILTER(YEAR(?t) <= 0 || STRENDS(STR(YEAR(?t)), "00"))
  }`);
  for (const r of rows) {
    const t = r.t.value;
    if (Number(r.n.value) < 9) rough[`${r.s.value.split('/').pop()}|${t.slice(0, t.indexOf('-', 1))}`] = Number(r.n.value);
    else exact++;
  }
  console.log(`${Math.min(i + 350, ids.length)} of ${ids.length} items: ${exact} exact dates, ${Object.keys(rough).length} rough ones`);
  execFileSync('sleep', ['1']);
}
fs.rmSync(path.join(dir, '.rough-query.rq'), { force: true });
fs.writeFileSync(path.join(dir, 'rough-dates.json'), JSON.stringify(Object.fromEntries(Object.entries(rough).sort())));
