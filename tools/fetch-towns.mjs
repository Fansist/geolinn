#!/usr/bin/env node
// Downloads the towns and townships of the Northeastern US from Wikidata for
// tools/build-gazetteer.mjs. They cover the whole land, so GeoNames files many
// as areas rather than places: Dartmouth, Massachusetts, has 34,000 people but
// a dot on its map with no one in it.
//   node tools/fetch-towns.mjs --out <raw nature folder>
// One file per state, towns-MA.json; those that exist are skipped.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : null;
if (!out) {
  console.error('usage: node tools/fetch-towns.mjs --out <raw nature folder>');
  process.exit(1);
}
const STATES = { MA: 'Q771', CT: 'Q779', RI: 'Q1387', NH: 'Q759', VT: 'Q16551', ME: 'Q724', NY: 'Q1384', NJ: 'Q1408', PA: 'Q1400' };
const STATE_NAMES = 'Massachusetts|Connecticut|Rhode Island|New Hampshire|Vermont|Maine|New York|New Jersey|Pennsylvania';
for (const [state, item] of Object.entries(STATES)) {
  const done = path.join(out, `towns-${state}.json`);
  if (fs.existsSync(done)) continue;
  const query = `
SELECT ?q ?label (SAMPLE(?c) AS ?at) (MAX(?p) AS ?pop) (GROUP_CONCAT(DISTINCT ?tl; separator="/") AS ?types) WHERE {
  ?county wdt:P131 wd:${item} . ?q wdt:P131 ?county ; wdt:P774 ?fips ; wdt:P625 ?c ; rdfs:label ?label ; wdt:P31 ?t . ?t rdfs:label ?tl .
  FILTER(lang(?label) = "en" && lang(?tl) = "en")
  OPTIONAL { ?q wdt:P1082 ?p }
} GROUP BY ?q ?label`;
  const file = path.join(out, 'towns.rq');
  fs.writeFileSync(file, query);
  const body = execFileSync('curl', ['-sS', '-f', '-m', '60', '--retry', '3', 'https://query.wikidata.org/sparql', '-H', 'Accept: application/sparql-results+json',
    '-H', 'User-Agent: map-quiz-data-build/1.0 (static game data)', '--data-urlencode', `query@${file}`], { maxBuffer: 1 << 28 }).toString('utf8');
  fs.rmSync(file);
  const towns = [];
  for (const b of JSON.parse(body).results.bindings) {
    if (!/\b(?:towns?|townships?|city|borough|plantation)\b/i.test(b.types.value)) continue;
    const [lon, lat] = b.at.value.replace(/^Point\(|\)$/g, '').split(' ').map(Number);
    towns.push([b.label.value.replace(new RegExp(`, (?:${STATE_NAMES})$`), '').replace(/ (?:Plantation|Township)$/, ''), state, Number(b.pop?.value || 0), lat, lon]);
  }
  fs.writeFileSync(done, JSON.stringify(towns));
  console.log(`${state}: ${towns.length} towns`);
}
