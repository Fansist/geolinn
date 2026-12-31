#!/usr/bin/env node
// Downloads the raw history data from Wikidata into a folder, one JSON file per
// query. tools/build-history.mjs turns it into data/history.json.
//   node tools/fetch-history.mjs --out path/to/raw-history
// Uses curl, so it works behind an HTTPS proxy. Each query takes a few seconds
// to a minute; files that already exist are skipped (delete them to refetch).

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { HERITAGE_LANDMARKS } from './history-lists.mjs';
import { EXTRA_PEOPLE, EXTRA_SITES, EXTRA_STATES } from './history-extras.mjs';
import { ANCIENT_ADDED } from './ancient-places.mjs';
import { FAMOUS_STATES } from './famous-states.mjs';
import { LINE_LANGS, descSays, linesCount } from './people-roles.mjs';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const out = arg('--out');
if (!out) {
  console.error('usage: node tools/fetch-history.mjs --out <folder>');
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
      // A few labels hold raw control characters, which JSON.parse rejects.
      const text = body.toString('utf8').replace(/[\u0000-\u001f]/g, ' ');
      return JSON.parse(text).results.bindings.map((b) =>
        Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value.replace('http://www.wikidata.org/entity/', '')])));
    } catch (err) {
      if (attempt >= 4) throw new Error(`query failed: ${err.message.split('\n')[0]}`);
      console.warn(`  retrying (${err.message.split('\n')[0]})`);
      execFileSync('sleep', [String(10 * attempt)]);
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

// ---------------------------------------------------------------- people
// Positions held (P39). Each id may list several Wikidata items.
export const POSITIONS = {
  uspres: ['Q11696'],
  usvp: ['Q11699'],
  usfirstlady: ['Q7166256'],
  ukpm: ['Q14211'],
  frpres: ['Q191954'],
  dechancellor: ['Q56022', 'Q4970706'],
  capm: ['Q839078'],
  aupm: ['Q319145'],
  inpm: ['Q192711'],
  jppm: ['Q274948'],
  mxpres: ['Q628004'],
  brpres: ['Q5176750'],
  engmonarch: ['Q18810062', 'Q9134365', 'Q111722535'],
  scotmonarch: ['Q12716207'],
  roman: ['Q842606'],
  byzantine: ['Q18577504'],
  hre: ['Q181765'],
  pope: ['Q19546'],
  pharaoh: ['Q37110'],
  chinaemp: ['Q268218'],
  japanemp: ['Q208233'],
  mughal: ['Q15390704'],
  ottoman: ['Q15315411'],
  russia: ['Q2618625', 'Q12370489'],
  inca: ['Q165948'],
  caliph: ['Q65997'],
};
// Occupations (P106) and awards (P166), with a floor on fame. Any era: the
// builder keeps a modern person in a role only when their own description
// says so (Dalí the painter, not a pop star who also paints).
export const GROUPS = {
  explorer: { prop: 'P106', item: 'Q11900058', minLinks: 4 },
  composer: { prop: 'P106', item: 'Q36834', minLinks: 8 },
  painter: { prop: 'P106', item: 'Q1028181', minLinks: 8 },
  philosopher: { prop: 'P106', item: 'Q4964182', minLinks: 8 },
  inventor: { prop: 'P106', item: 'Q205375', minLinks: 6 },
  nobelpeace: { prop: 'P166', item: 'Q35637', minLinks: 1 },
  nobelphysics: { prop: 'P166', item: 'Q38104', minLinks: 1 },
  nobellit: { prop: 'P166', item: 'Q37922', minLinks: 1 },
};

const positionValues = Object.entries(POSITIONS).flatMap(([role, ids]) => ids.map((id) => `("${role}" wd:${id})`)).join(' ');
const roleRows = [
  ...fetchTo('people-positions', `
SELECT DISTINCT ?p ?role WHERE {
  VALUES (?role ?pos) { ${positionValues} }
  ?p p:P39/ps:P39 ?pos ; wdt:P31 wd:Q5 .
}`),
];
for (const [role, g] of Object.entries(GROUPS)) {
  const rows = fetchTo(`people-${role}`, `
SELECT DISTINCT ?p WHERE {
  ?p p:${g.prop}/ps:${g.prop} wd:${g.item} ; wdt:P31 wd:Q5 ; wikibase:sitelinks ?sl .
  FILTER(?sl >= ${g.minLinks})
  ${g.bornBefore ? `?p wdt:P569 ?born . FILTER(YEAR(?born) < ${g.bornBefore})` : ''}
}`);
  for (const r of rows) roleRows.push({ p: r.p, role });
}
// Explorers Wikidata files under something narrower (Nansen is a "polar
// explorer", Sven Hedin a "scientific explorer", Pizarro a "conquistador"), or
// only calls one in its description (John Cabot, Bougainville). Its adventurers
// (Casanova) and navigators (of wartime bombers) are mostly something else. The
// other occupations have gaps too: Pascal is an inventor by his description only.
const EXPLORER_KINDS = ['Q11900058', 'Q13382749', 'Q126236', 'Q1937330', 'Q10498147', 'Q47670178', 'Q138851612', 'Q806283', 'Q2308103', 'Q10370560'];
const explorerKinds = `VALUES ?kind { ${EXPLORER_KINDS.map((q) => `wd:${q}`).join(' ')} }`;
roleRows.push(...fetchTo('people-explorer-kinds', `
SELECT DISTINCT ?p ("explorer" AS ?role) WHERE {
  ${explorerKinds}
  ?p p:P106/ps:P106 ?kind ; wdt:P31 wd:Q5 ; wikibase:sitelinks ?sl .
  FILTER(?sl >= ${GROUPS.explorer.minLinks})
}`));
for (const [role, word] of [['explorer', 'explorer'], ['explorer', 'conquistador'], ['inventor', 'inventor'], ['painter', 'painter'], ['philosopher', 'philosopher'], ['composer', 'composer']]) {
  roleRows.push(...fetchTo(`people-${role}-said-${word}`, `
SELECT DISTINCT ?p ("${role}" AS ?role) WHERE {
  hint:Query hint:optimizer "None" .
  SERVICE wikibase:mwapi {
    bd:serviceParam wikibase:endpoint "www.wikidata.org" ; wikibase:api "Search" ;
      mwapi:srsearch "${word} haswbstatement:P31=Q5 -haswbstatement:P106=${GROUPS[role].item}" ; mwapi:srlimit "max" .
    ?title wikibase:apiOutput mwapi:title .
  }
  BIND(IRI(CONCAT("http://www.wikidata.org/entity/", ?title)) AS ?p)
  ?p wikibase:sitelinks ?sl .
  FILTER(?sl >= 8)
  ?p schema:description ?desc .
  FILTER(lang(?desc) = "en" && CONTAINS(LCASE(?desc), "${word}")
    && !REGEX(LCASE(?desc), "(food|oil|castle|urban) explorer|chess|(wife|fianc[ée]e|daughter|son|sister|brother|husband|friend|father|mother|pupil) of")
    && !REGEX(?desc, "${word} [A-Z]"))
  ${role === 'composer' ? '?p wdt:P569 ?born . FILTER(YEAR(?born) < 1900) # not the pop singers' : ''}
}`));
}

// Wikidata now keeps many names only as a "mul" (all-languages) label, with
// no English copy (Marie Curie, for one), so labels and aliases are read from
// English or mul.
const label = (v) => `
  OPTIONAL { ${v} rdfs:label ?enLabel FILTER(lang(?enLabel) = "en") }
  OPTIONAL { ${v} rdfs:label ?mulLabel FILTER(lang(?mulLabel) = "mul") }
  BIND(COALESCE(?enLabel, ?mulLabel) AS ?label)
  FILTER(BOUND(?label))`;
const ALT_LANGS = 'lang(?a) IN ("en", "mul")';
// Anyone an earlier download skipped gets their details in extra files, so the
// files already on disk stay valid.
function fillMissing(family, wanted, fetchPart, chunk) {
  const have = new Set(fs.readdirSync(out).filter((f) => f.startsWith(`${family}-details-`))
    .flatMap((f) => JSON.parse(fs.readFileSync(path.join(out, f), 'utf8')).map((r) => r.p ?? r.s)));
  const missing = [...new Set(wanted)].filter((id) => !have.has(id)).sort();
  for (let i = 0; i < missing.length; i += chunk) {
    const part = missing.slice(i, i + chunk);
    fetchPart(`${family}-details-m${String(i / chunk).padStart(3, '0')}-${missing[i]}-${missing.length}-${listId(part)}`, part);
  }
}

// Details for every person, in chunks.
const ids = [...new Set(roleRows.map((r) => r.p))].sort();
const CHUNK = 350;
for (let i = 0; i < ids.length; i += CHUNK) personDetails(`people-details-${String(i / CHUNK).padStart(3, '0')}`, ids.slice(i, i + CHUNK));

// Positions added after the first download live in their own files, so the
// earlier files stay valid; anyone new gets their details in extra chunks.
export const EXTRA_POSITIONS = {
  frmonarch: ['Q18384454', 'Q3439798', 'Q3439814', 'Q5373953'],
};
const extraValues = Object.entries(EXTRA_POSITIONS).flatMap(([role, list]) => list.map((id) => `("${role}" wd:${id})`)).join(' ');
roleRows.push(...fetchTo('people-positions-2', `
SELECT DISTINCT ?p ?role WHERE {
  VALUES (?role ?pos) { ${extraValues} }
  ?p p:P39/ps:P39 ?pos ; wdt:P31 wd:Q5 .
}`));
// Offices Wikidata files some holders under instead: Bismarck as "Imperial
// chancellor", the Weimar chancellors, the last Western emperors, the Kings of
// Great Britain, Louis the Pious, Japan's empresses regnant.
export const EXTRA_POSITIONS_3 = {
  dechancellor: ['Q7618907', 'Q7050658', 'Q29034484', 'Q885840'],
  roman: ['Q111841409', 'Q100740654'],
  engmonarch: ['Q110324075'],
  scotmonarch: ['Q110324075'],
  hre: ['Q111841382'],
  japanemp: ['Q5374675'],
  pharaoh: ['Q110518305', 'Q110550681', 'Q110550696', 'Q110551384', 'Q110552024', 'Q110644534'],
};
const extraValues3 = Object.entries(EXTRA_POSITIONS_3).flatMap(([role, list]) => list.map((id) => `("${role}" wd:${id})`)).join(' ');
roleRows.push(...fetchTo('people-positions-3', `
SELECT DISTINCT ?p ?role WHERE {
  VALUES (?role ?pos) { ${extraValues3} }
  ?p p:P39/ps:P39 ?pos ; wdt:P31 wd:Q5 .
}`));
// The kings of France before Philip II, whom Wikidata files as kings of the
// Franks and of West Francia: Hugh Capet, Louis VI, Charles the Bald.
export const EXTRA_POSITIONS_4 = { frmonarch: ['Q22923081', 'Q29168087'] };
const extraValues4 = Object.entries(EXTRA_POSITIONS_4).flatMap(([role, list]) => list.map((id) => `("${role}" wd:${id})`)).join(' ');
roleRows.push(...fetchTo('people-positions-4', `
SELECT DISTINCT ?p ?role WHERE {
  VALUES (?role ?pos) { ${extraValues4} }
  ?p p:P39/ps:P39 ?pos ; wdt:P31 wd:Q5 .
}`));
// Rulers who may not have lived aren't "humans" there: the first emperors of
// Japan. (Those who are characters in fiction stay out.)
roleRows.push(...fetchTo('people-positions-legendary', `
SELECT DISTINCT ?p ?role WHERE {
  VALUES (?role ?pos) { ${positionValues} }
  VALUES ?kind { wd:Q124710051 wd:Q21070568 }
  ?p p:P39/ps:P39 ?pos ; wdt:P31 ?kind .
}`));
// Famous people the lists above miss (Julius Caesar, astronauts), by English
// Wikipedia title.
const listId = (titles) => crypto.createHash('sha1').update(titles.join('|')).digest('hex').slice(0, 6); // another list, another file
const byTitle = (name, titles) => fetchTo(`${name}-${listId(titles)}`, `
SELECT ?s ?title WHERE {
  VALUES ?title { ${titles.map((t) => `"${t.replace(/"/g, '\\"')}"@en`).join(' ')} }
  ?a schema:about ?s ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?title .
}`);
const peopleExtra = byTitle('people-extra', Object.keys(EXTRA_PEOPLE));
for (const r of peopleExtra) for (const role of EXTRA_PEOPLE[r.title].split(' ')) roleRows.push({ p: r.s, role });
fillMissing('people', roleRows.map((r) => r.p), personDetails, CHUNK);

// Wikidata's lines in other languages say what the English one leaves out
// (tools/people-roles.mjs reads them): Magritte is a "Belgian surrealist", but a
// "peintre" in French. Asked for everyone who has a role their English line
// doesn't bear out.
const details = new Map(fs.readdirSync(out).filter((f) => f.startsWith('people-details-'))
  .flatMap((f) => JSON.parse(fs.readFileSync(path.join(out, f), 'utf8'))).map((r) => [r.p, r]));
const unsaid = [...new Set(roleRows.filter(({ p, role }) => {
  const d = details.get(p);
  const person = d && { desc: d.desc || '', born: parseInt(d.born, 10) || null, links: +d.sl };
  return d && linesCount(role, person) && !descSays(role, person);
}).map((r) => r.p))].sort();
for (let i = 0; i < unsaid.length; i += 400) {
  const part = unsaid.slice(i, i + 400);
  fetchTo(`people-lines-${String(i / 400).padStart(3, '0')}-${listId(part)}`, `
SELECT ?p (LANG(?line) AS ?lang) ?line WHERE {
  VALUES ?p { ${part.map((id) => `wd:${id}`).join(' ')} }
  ?p schema:description ?line .
  FILTER(LANG(?line) IN (${LINE_LANGS.map((l) => `"${l}"`).join(', ')}))
}`);
}

function personDetails(name, part) {
  return fetchTo(name, `
SELECT ?p ?label ?desc ?sl ?born ?died ?alts WHERE {
  VALUES ?p { ${part.map((id) => `wd:${id}`).join(' ')} }
  ${label('?p')}
  ?p wikibase:sitelinks ?sl .
  OPTIONAL { ?p schema:description ?desc FILTER(lang(?desc) = "en") }
  OPTIONAL { SELECT ?p (MIN(?b) AS ?born) WHERE { VALUES ?p { ${part.map((id) => `wd:${id}`).join(' ')} } ?p wdt:P569 ?b } GROUP BY ?p }
  OPTIONAL { SELECT ?p (MAX(?d) AS ?died) WHERE { VALUES ?p { ${part.map((id) => `wd:${id}`).join(' ')} } ?p wdt:P570 ?d } GROUP BY ?p }
  OPTIONAL { SELECT ?p (GROUP_CONCAT(DISTINCT ?a; separator="|") AS ?alts) WHERE { VALUES ?p { ${part.map((id) => `wd:${id}`).join(' ')} } ?p skos:altLabel ?a FILTER(${ALT_LANGS}) } GROUP BY ?p }
}`);
}

// ------------------------------------------------- lost countries and empires
const STATE_FIELDS = `
  ?s rdfs:label ?label FILTER(lang(?label) = "en")
  OPTIONAL { ?s schema:description ?desc FILTER(lang(?desc) = "en") }
  OPTIONAL { SELECT ?s (MIN(?i) AS ?start) WHERE { ?s wdt:P571 ?i } GROUP BY ?s }
  OPTIONAL { SELECT ?s (MAX(?e) AS ?end) WHERE { ?s wdt:P576 ?e } GROUP BY ?s }`;
const states = fetchTo('states-list', `
SELECT DISTINCT ?s ?sl WHERE {
  ?s wdt:P31/wdt:P279* wd:Q3024240 ; wikibase:sitelinks ?sl .
  FILTER(?sl >= 4)
  FILTER NOT EXISTS { ?s wdt:P31 wd:Q6256 }
}`);
// Every kind of empire, so the details below only need each state's types.
fetchTo('empire-classes', `
SELECT DISTINCT ?t WHERE { ?t wdt:P279* wd:Q48349 }`);
const stateIds = states.map((r) => r.s).sort();
const STATE_CHUNK = 150;
for (let i = 0; i < stateIds.length; i += STATE_CHUNK) {
  stateDetails(`states-details-${String(i / STATE_CHUNK).padStart(3, '0')}`, stateIds.slice(i, i + STATE_CHUNK));
}
const statesExtra = [...byTitle('states-extra', Object.keys(EXTRA_STATES)), ...byTitle('states-famous', [...FAMOUS_STATES.keys()])];
for (const title of FAMOUS_STATES.keys()) if (!statesExtra.some((r) => r.title === title)) console.log(`tools/famous-states.mjs: no article called ${title}`);
fillMissing('states', [...stateIds, ...statesExtra.map((r) => r.s)], stateDetails, STATE_CHUNK);
// States on Cliopatria's maps that the lists above miss (the Hittites, the
// Etruscans). tools/cliopatria.mjs writes cliopatria.json into this folder;
// tools/build-history.mjs gives these states Cliopatria's dates.
const clioFile = path.join(out, 'cliopatria.json');
if (fs.existsSync(clioFile)) {
  const known = new Set([...stateIds, ...statesExtra.map((r) => r.s)]);
  const wanted = JSON.parse(fs.readFileSync(clioFile, 'utf8')).polities.filter((p) => p.to < 2024 && !known.has(p.q)).map((p) => p.q);
  fillMissing('clio', wanted, stateDetails, STATE_CHUNK);
}
function stateDetails(name, ids) {
  const part = ids.map((id) => `wd:${id}`).join(' ');
  return fetchTo(name, `
SELECT ?s ?label ?desc ?sl ?start ?end ?alts ?conts ?today ?capcc ?coord ?types WHERE {
  VALUES ?s { ${part} }
  ?s wikibase:sitelinks ?sl .
  ${label('?s')}
  OPTIONAL { ?s schema:description ?desc FILTER(lang(?desc) = "en") }
  OPTIONAL { SELECT ?s (MIN(?i) AS ?start) WHERE { VALUES ?s { ${part} } ?s wdt:P571 ?i } GROUP BY ?s }
  OPTIONAL { SELECT ?s (MAX(?e) AS ?end) WHERE { VALUES ?s { ${part} } ?s wdt:P576 ?e } GROUP BY ?s }
  OPTIONAL { SELECT ?s (GROUP_CONCAT(DISTINCT ?a; separator="|") AS ?alts) WHERE { VALUES ?s { ${part} } ?s skos:altLabel ?a FILTER(${ALT_LANGS}) } GROUP BY ?s }
  OPTIONAL { SELECT ?s (GROUP_CONCAT(DISTINCT ?c; separator=" ") AS ?conts) WHERE { VALUES ?s { ${part} } ?s wdt:P30 ?c } GROUP BY ?s }
  OPTIONAL { SELECT ?s (GROUP_CONCAT(DISTINCT ?iso; separator=" ") AS ?today) WHERE { VALUES ?s { ${part} } ?s wdt:P3842 ?t . ?t wdt:P297 ?iso } GROUP BY ?s }
  OPTIONAL { SELECT ?s (SAMPLE(?ci) AS ?capcc) WHERE { VALUES ?s { ${part} } ?s wdt:P36 ?cap . ?cap wdt:P17 ?cc . ?cc wdt:P297 ?ci } GROUP BY ?s }
  OPTIONAL { SELECT ?s (SAMPLE(?co) AS ?coord) WHERE { VALUES ?s { ${part} } ?s wdt:P625 ?co } GROUP BY ?s }
  OPTIONAL { SELECT ?s (GROUP_CONCAT(DISTINCT ?t; separator=" ") AS ?types) WHERE { VALUES ?s { ${part} } ?s wdt:P31 ?t } GROUP BY ?s }
}`);
}

// ------------------------------------------------- ancient and historic places
const PLACE_DETAILS = (part) => `
  ?s wikibase:sitelinks ?sl .
  ${label('?s')}
  OPTIONAL { ?s schema:description ?desc FILTER(lang(?desc) = "en") }
  OPTIONAL { SELECT ?s (GROUP_CONCAT(DISTINCT ?a; separator="|") AS ?alts) WHERE { VALUES ?s { ${part} } ?s skos:altLabel ?a FILTER(${ALT_LANGS}) } GROUP BY ?s }
  OPTIONAL { SELECT ?s (GROUP_CONCAT(DISTINCT ?iso; separator=" ") AS ?ccs) WHERE { VALUES ?s { ${part} } ?s wdt:P17 ?c . ?c wdt:P297 ?iso } GROUP BY ?s }
  OPTIONAL { SELECT ?s (SAMPLE(?co) AS ?coord) WHERE { VALUES ?s { ${part} } ?s wdt:P625 ?co } GROUP BY ?s }`;
const ancient = fetchTo('ancient-list', `
SELECT DISTINCT ?s WHERE {
  { ?s wdt:P31/wdt:P279* wd:Q15661340 ; wikibase:sitelinks ?sl . FILTER(?sl >= 3) }
  UNION { ?s wdt:P31 wd:Q839954 ; wikibase:sitelinks ?sl . FILTER(?sl >= 10) }
  UNION { ?s wdt:P31 wd:Q148837 ; wikibase:sitelinks ?sl . FILTER(?sl >= 3) }
}`);
const heritage = fetchTo('heritage-list', `
SELECT DISTINCT ?s WHERE { ?s wdt:P1435 wd:Q9259 ; wikibase:sitelinks ?sl . FILTER(?sl >= 3) }`);
const placeDetails = (name, ids) => {
  const part = ids.map((id) => `wd:${id}`).join(' ');
  return fetchTo(name, `
SELECT ?s ?label ?desc ?sl ?alts ?ccs ?coord WHERE {
  VALUES ?s { ${part} }
  ${PLACE_DETAILS(part)}
}`);
};
for (const [name, list] of [['ancient', ancient], ['heritage', heritage]]) {
  const all = list.map((r) => r.s).sort();
  for (let i = 0; i < all.length; i += CHUNK) placeDetails(`${name}-details-${String(i / CHUNK).padStart(3, '0')}`, all.slice(i, i + CHUNK));
  fillMissing(name, all, placeDetails, CHUNK);
}

// Landmarks inside a World Heritage Site: they carry a site ID, or are part of
// one, or (for famous ones Wikidata doesn't link, like the Colosseum, inside
// the Historic Centre of Rome) are named in HERITAGE_LANDMARKS.
const heritageParts = fetchTo('heritage-parts', `
SELECT DISTINCT ?s WHERE {
  { ?s wdt:P757 [] ; wikibase:sitelinks ?sl . FILTER(?sl >= 8) }
  UNION { ?s wdt:P361 ?w . ?w wdt:P1435 wd:Q9259 . ?s wikibase:sitelinks ?sl . FILTER(?sl >= 15) }
}`);
const landmarkRows = fetchTo('heritage-landmarks', `
SELECT ?s ?label ?sl WHERE {
  VALUES ?label { ${HERITAGE_LANDMARKS.map((l) => `"${l}"@en`).join(' ')} }
  ?s rdfs:label ?label ; wikibase:sitelinks ?sl . FILTER(?sl >= 20)
}`);
const bestByLabel = new Map();
for (const r of landmarkRows) if (!bestByLabel.has(r.label) || +r.sl > +bestByLabel.get(r.label).sl) bestByLabel.set(r.label, r);
const known = new Set(heritage.map((r) => r.s));
const extraHeritage = [...new Set([...heritageParts.map((r) => r.s), ...[...bestByLabel.values()].map((r) => r.s)])]
  .filter((id) => !known.has(id)).sort();
for (let i = 0; i < extraHeritage.length; i += CHUNK) {
  placeDetails(`heritagex-details-${String(i / CHUNK).padStart(3, '0')}`, extraHeritage.slice(i, i + CHUNK));
}
fillMissing('heritagex', extraHeritage, placeDetails, CHUNK);
// Famous places the lists above miss (the Lighthouse of Alexandria), by title.
const sitesExtra = byTitle('sites-extra', Object.keys(EXTRA_SITES));
const ancientAdded = byTitle('sites-extra', Object.keys(ANCIENT_ADDED));
fillMissing('sitesx', [...sitesExtra, ...ancientAdded].map((r) => r.s), placeDetails, CHUNK);
// When each place was built or founded: anything from before 500 AD is ancient,
// whatever its one-line description says (the Aqueduct of Segovia).
const allSites = [...new Set([...ancient, ...heritage].map((r) => r.s).concat(extraHeritage, sitesExtra.map((r) => r.s)))].sort();
const INCEPTION_CHUNK = 1500;
for (let i = 0; i < allSites.length; i += INCEPTION_CHUNK) {
  const part = allSites.slice(i, i + INCEPTION_CHUNK);
  fetchTo(`sites-inception-${part[0]}-${part.length}`, `
SELECT ?s (MIN(?i) AS ?start) WHERE {
  VALUES ?s { ${part.map((id) => `wd:${id}`).join(' ')} }
  ?s wdt:P571|wdt:P580 ?i .
} GROUP BY ?s`);
}

// Cities that used to be the capital of a country (current or former). Split by
// kind of country, and without labels for the countries, to stay under the
// query service's time limit.
for (const [part, type] of [['a', 'Q6256'], ['b', 'Q3624078']]) {
  fetchTo(`former-capitals-${part}`, `
SELECT DISTINCT ?city ?label ?cc WHERE {
  ?state wdt:P31 wd:${type} .
  ?city p:P1376 ?st . ?st ps:P1376 ?state ; pq:P582 [] .
  ?city wdt:P17/wdt:P297 ?cc .
  ?city rdfs:label ?label FILTER(lang(?label) = "en")
}`);
}
// Capitals of the lost countries above (St Petersburg, Bonn), in chunks.
const capitalsOf = (ids) => `
SELECT DISTINCT ?city ?label ?cc WHERE {
  VALUES ?state { ${ids.map((id) => `wd:${id}`).join(' ')} }
  ?state wdt:P36 ?city .
  ?city wdt:P17/wdt:P297 ?cc .
  ?city rdfs:label ?label FILTER(lang(?label) = "en")
}`;
for (let i = 0; i < stateIds.length; i += STATE_CHUNK) {
  const name = `former-capitals-c${String(i / STATE_CHUNK).padStart(3, '0')}`;
  if (fs.existsSync(path.join(out, `${name}.json`))) continue;
  // The query service sometimes refuses a whole chunk: try it in thirds, and
  // skip a third it still refuses (former capitals are a nice-to-have).
  for (let j = 0; j < 3; j++) {
    const ids = stateIds.slice(i, i + STATE_CHUNK).slice(j * 50, j * 50 + 50);
    if (!ids.length) continue;
    try {
      fetchTo(`${name}-${j}`, capitalsOf(ids));
    } catch {
      console.warn(`skipped ${name}-${j}`);
    }
  }
}

console.log('done');
