#!/usr/bin/env node
// Downloads the titles of the English Wikipedia articles about everything in the
// raw history folder: people, states, places, battles, wars and events. Wikidata's
// own label is often another name ("Burundi Civil War", "War of Dominican
// Independence") than the one people know a thing by. The builders add the title
// to its names.
//   node tools/fetch-titles.mjs --raw path/to/raw-history
// Kept in titles-en.json, { item: title or "" }; a second run only asks for the
// items it doesn't have.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const raw = arg('--raw');
if (!raw) {
  console.error('usage: node tools/fetch-titles.mjs --raw <folder>');
  process.exit(1);
}
const file = path.join(raw, 'titles-en.json');
const titles = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
const ids = new Set();
for (const f of fs.readdirSync(raw)) {
  if (!/-details-|^(?:heritage|heritagex|ancient|sites|sitesx|states)-/.test(f) || !f.endsWith('.json')) continue;
  for (const r of JSON.parse(fs.readFileSync(path.join(raw, f), 'utf8'))) for (const q of [r.s, r.p]) if (/^Q\d+$/.test(q || '')) ids.add(q);
}
const todo = [...ids].filter((q) => !(q in titles)).sort();
console.log(`${ids.size} items, ${todo.length} to ask for`);

const BATCH = 700;
for (let i = 0; i < todo.length; i += BATCH) {
  const part = todo.slice(i, i + BATCH);
  const query = `SELECT ?s ?t WHERE { VALUES ?s { ${part.map((q) => `wd:${q}`).join(' ')} } ?a schema:about ?s ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?t }`;
  for (let attempt = 1; ; attempt++) {
    try {
      const body = execFileSync('curl', ['-sS', '-f', '-m', '120', 'https://query.wikidata.org/sparql', '-H', 'Accept: application/sparql-results+json',
        '-H', 'User-Agent: map-quiz-data-build/1.0 (static game data)', '--data-urlencode', 'query@-'], { input: query, maxBuffer: 1 << 28 });
      for (const q of part) titles[q] = '';
      for (const b of JSON.parse(body.toString('utf8')).results.bindings) titles[b.s.value.replace('http://www.wikidata.org/entity/', '')] = b.t.value;
      break;
    } catch (err) {
      if (attempt >= 5) throw err;
      console.warn(`  retrying (${err.message.split('\n')[0]})`);
      execFileSync('sleep', [String(15 * attempt)]);
    }
  }
  fs.writeFileSync(file, JSON.stringify(titles));
  console.log(`${Math.min(i + BATCH, todo.length)} of ${todo.length}`);
  execFileSync('sleep', ['2']);
}
console.log(`${Object.values(titles).filter(Boolean).length} titles`);
