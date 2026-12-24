#!/usr/bin/env node
// Downloads battles, wars and other historical events from Wikidata into a
// folder, one JSON file per query. tools/build-events.mjs turns them into
// data/events.json.
//   node tools/fetch-events.mjs --out path/to/raw-history
// Uses curl, so it works behind an HTTPS proxy. Files that already exist are
// skipped (delete them to refetch), so an interrupted run can be resumed.

import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { EVENT_GROUPS, ANCESTORS, EXCLUDED_CLASSES, FAMOUS_EVENTS } from './event-lists.mjs';
import { EXTRA_EVENTS } from './history-extras.mjs';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const out = arg('--out');
if (!out) {
  console.error('usage: node tools/fetch-events.mjs --out <folder>');
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });

const ENDPOINT = 'https://query.wikidata.org/sparql';
const AGENT = 'map-quiz-data-build/1.0 (static game data)';

function sparql(query) {
  const file = path.join(out, '.query.rq');
  fs.writeFileSync(file, query);
  for (let attempt = 1; ; attempt++) {
    try {
      const body = execFileSync('curl', [
        '-sS', '-f', '-m', '300', ENDPOINT,
        '-H', 'Accept: application/sparql-results+json',
        '-H', `User-Agent: ${AGENT}`,
        '--data-urlencode', `query@${file}`,
      ], { maxBuffer: 1 << 30 });
      const text = body.toString('utf8').replace(/[\u0000-\u001f]/g, ' ');
      return JSON.parse(text).results.bindings.map((b) =>
        Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value.replace('http://www.wikidata.org/entity/', '')])));
    } catch (err) {
      if (attempt >= 5) throw new Error(`query failed: ${err.message.split('\n')[0]}`);
      console.warn(`  retrying (${err.message.split('\n')[0]})`);
      execFileSync('sleep', [String(15 * attempt)]);
    }
  }
}

function fetchTo(name, query) {
  const file = path.join(out, `${name}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const t = Date.now();
  const rows = sparql(query);
  fs.writeFileSync(file, JSON.stringify(rows));
  console.log(`${name}: ${rows.length} rows in ${((Date.now() - t) / 1000).toFixed(1)} s`);
  execFileSync('sleep', ['2']);
  return rows;
}

const label = (v) => `
  OPTIONAL { ${v} rdfs:label ?enLabel FILTER(lang(?enLabel) = "en") }
  OPTIONAL { ${v} rdfs:label ?mulLabel FILTER(lang(?mulLabel) = "mul") }
  BIND(COALESCE(?enLabel, ?mulLabel) AS ?label)
  FILTER(BOUND(?label))`;
const ALT_LANGS = 'lang(?a) IN ("en", "mul")';

const lists = {};
for (const [group, cls, min] of EVENT_GROUPS) {
  lists[group] = fetchTo(`events-list-${group}`, `
SELECT DISTINCT ?s ?sl WHERE { ?s wdt:P31/wdt:P279* wd:${cls} ; wikibase:sitelinks ?sl . FILTER(?sl >= ${min}) }`);
}
// Well-known parts of the Cold War and the great revolutions that are none of
// the above (the Berlin Blockade, the Storming of the Bastille).
const ancestorValues = Object.keys(ANCESTORS).map((q) => `wd:${q}`).join(' ');
lists.partof = fetchTo('events-list-partof', `
SELECT DISTINCT ?s ?sl WHERE {
  VALUES ?a { wd:Q8683 wd:Q6534 wd:Q8729 wd:Q192769 }
  ?s wdt:P361+ ?a ; wikibase:sitelinks ?sl . FILTER(?sl >= 5)
}`);
// The hand-picked famous events (the Boston Tea Party, Apollo 11).
lists.famous = fetchTo('events-list-famous', `
SELECT DISTINCT ?s ?sl WHERE { VALUES ?s { ${Object.keys(FAMOUS_EVENTS).map((q) => `wd:${q}`).join(' ')} } ?s wikibase:sitelinks ?sl }`);
// Famous events the class lists miss or misfile (the 1905 Battle of Tsushima,
// Chernobyl), by English Wikipedia title, or by item where there is no article.
const extraItems = Object.keys(EXTRA_EVENTS).filter((t) => /^Q\d+$/.test(t));
const extraTitles = Object.keys(EXTRA_EVENTS).filter((t) => !/^Q\d+$/.test(t));
lists.extra = fetchTo(`events-list-extra-${extraTitles.length}`, `
SELECT ?s ?sl ?title WHERE {
  VALUES ?title { ${extraTitles.map((t) => `"${t.replace(/"/g, '\\"')}"@en`).join(' ')} }
  ?a schema:about ?s ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?title .
  ?s wikibase:sitelinks ?sl .
}`);
fetchTo('events-excluded-classes', `
SELECT DISTINCT ?t WHERE { VALUES ?c { ${EXCLUDED_CLASSES.map((q) => `wd:${q}`).join(' ')} } ?t wdt:P279* ?c }`);

lists.items = extraItems.map((q) => ({ s: q }));

const ids = [...new Set(Object.values(lists).flatMap((rows) => rows.map((r) => r.s)))].sort();
console.log(`${ids.length} events to describe`);
const CHUNK = 150;
const have = new Set(fs.readdirSync(out).filter((f) => f.startsWith('events-details-'))
  .flatMap((f) => JSON.parse(fs.readFileSync(path.join(out, f), 'utf8')).map((r) => r.s)));
const missing = ids.filter((id) => !have.has(id));
for (let i = 0; i < missing.length; i += CHUNK) {
  const part = missing.slice(i, i + CHUNK);
  // Named by content: a batch must never be mistaken for an older cached one.
  const tag = crypto.createHash('sha1').update(part.join(' ')).digest('hex').slice(0, 8);
  details(`events-details-${tag}-${part.length}`, part);
}

function details(name, part) {
  const v = part.map((id) => `wd:${id}`).join(' ');
  return fetchTo(name, `
SELECT ?s ?label ?desc ?sl ?alts ?types ?start ?time ?end ?ccs ?locccs ?coord ?loccoord ?anc WHERE {
  VALUES ?s { ${v} }
  ?s wikibase:sitelinks ?sl .
  ${label('?s')}
  OPTIONAL { ?s schema:description ?desc FILTER(lang(?desc) = "en") }
  OPTIONAL { SELECT ?s (GROUP_CONCAT(DISTINCT ?a; separator="|") AS ?alts) WHERE { VALUES ?s { ${v} } ?s skos:altLabel ?a FILTER(${ALT_LANGS}) } GROUP BY ?s }
  OPTIONAL { SELECT ?s (GROUP_CONCAT(DISTINCT ?t; separator=" ") AS ?types) WHERE { VALUES ?s { ${v} } ?s wdt:P31 ?t } GROUP BY ?s }
  OPTIONAL { SELECT ?s (MIN(?x) AS ?start) WHERE { VALUES ?s { ${v} } ?s wdt:P580|wdt:P571 ?x } GROUP BY ?s }
  OPTIONAL { SELECT ?s (MIN(?x) AS ?time) WHERE { VALUES ?s { ${v} } ?s wdt:P585|wdt:P577 ?x } GROUP BY ?s }
  OPTIONAL { SELECT ?s (MAX(?x) AS ?end) WHERE { VALUES ?s { ${v} } ?s wdt:P582|wdt:P576 ?x } GROUP BY ?s }
  OPTIONAL { SELECT ?s (GROUP_CONCAT(DISTINCT ?iso; separator=" ") AS ?ccs) WHERE { VALUES ?s { ${v} } ?s wdt:P17 ?c . ?c wdt:P297 ?iso } GROUP BY ?s }
  OPTIONAL { SELECT ?s (GROUP_CONCAT(DISTINCT ?iso; separator=" ") AS ?locccs) WHERE { VALUES ?s { ${v} } ?s wdt:P276 ?l . ?l wdt:P17 ?c . ?c wdt:P297 ?iso } GROUP BY ?s }
  OPTIONAL { SELECT ?s (SAMPLE(?co) AS ?coord) WHERE { VALUES ?s { ${v} } ?s wdt:P625 ?co } GROUP BY ?s }
  OPTIONAL { SELECT ?s (SAMPLE(?co) AS ?loccoord) WHERE { VALUES ?s { ${v} } ?s wdt:P276 ?l . ?l wdt:P625 ?co } GROUP BY ?s }
  OPTIONAL { SELECT ?s (GROUP_CONCAT(DISTINCT ?a; separator=" ") AS ?anc) WHERE {
    VALUES ?s { ${v} } VALUES ?a { ${ancestorValues} } ?s (wdt:P361|wdt:P607)+ ?a } GROUP BY ?s }
}`);
}
console.log('done');
