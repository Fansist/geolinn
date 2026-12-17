#!/usr/bin/env node
// Builds data/events.json (battles, wars and other historical events) from the
// raw Wikidata downloads of tools/fetch-events.mjs.
//   node tools/build-events.mjs --raw path/to/raw-history [--data data]
//
// Fame comes from how many Wikipedia (and sister) sites have a page on each
// event, as for the rest of the history data.

import fs from 'node:fs';
import path from 'node:path';
import { key } from '../js/text.js';
import { cityContinents } from '../js/engine.js';
import { isLatin, tidy, uniq, fameOf, yearOf, span, shortDesc, okAlias, pointOf, contsOfPoint } from './wiki-helpers.mjs';
import { EVENT_GROUPS, ANCESTORS, FAMOUS_EVENTS } from './event-lists.mjs';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const rawDir = arg('--raw');
const dataDir = arg('--data') || path.join(root, 'data');
if (!rawDir) {
  console.error('usage: node tools/build-events.mjs --raw <folder>');
  process.exit(1);
}
const readRaw = (prefix) => fs.readdirSync(rawDir).filter((f) => f.startsWith(prefix) && f.endsWith('.json')).sort()
  .flatMap((f) => JSON.parse(fs.readFileSync(path.join(rawDir, f), 'utf8')));
const countries = JSON.parse(fs.readFileSync(path.join(dataDir, 'countries.json'), 'utf8'));
const countryBy2 = new Map(countries.map((c) => [c.a2, c]));
const countryConts = new Map(countries.map((c) => [c.a2, c.continents]));
const qid = (t) => t.replace(/^.*\//, '');

// Which download lists each event is on.
const groupsOf = new Map();
for (const g of [...EVENT_GROUPS.map(([group]) => group), 'partof', 'famous']) {
  for (const r of readRaw(`events-list-${g}.json`)) {
    if (!groupsOf.has(r.s)) groupsOf.set(r.s, new Set());
    groupsOf.get(r.s).add(g);
  }
}
const excludedClasses = new Set(readRaw('events-excluded-classes.json').map((r) => qid(r.t)));

// Direct types that add a tag.
const TYPE_TAGS = {
  Q188055: 'siege', Q1261499: 'naval', Q8465: 'civilwar', Q21994376: 'independence', Q2091563: 'independence',
  Q625298: 'peace', Q103495: 'worldwar',
};
// Atrocities are never answers, whatever Wikidata files them as.
const ATROCITY = /\b(massacres?|genocide|holocaust|pogroms?|atrocit(y|ies)|shootings?|killings?|famine|deportations?|death march|lynchings?|ethnic cleansing|bombings?|terror|terrorist|executions?|mass murder|extermination|rape of|slaughter|purge|persecution|concentration camp|internment)\b/i;
// Recent political events stay out of the game; wars, battles, treaties,
// disasters and expeditions are kept whenever they happened.
const POLITICAL = ['rebellion', 'coup', 'assassination', 'revolution', 'mutiny'];
const MILITARY = /\b(battles?|siege|attack|raids?|offensive|operation|landings?|assault|invasion|bombardment|strike|campaign|blockade|evacuation|airlift|engagement|skirmish|ambush|expedition|incursion|counter-?offensive|breakout|sortie|capture|conquest|defen[cs]e|liberation)\b/i;
const RECENT = 2000;
// Human disasters within living memory are not game answers either.
const DISASTER_CUTOFF = { fire: 1950, shipwreck: 1950 };

const PART_OF_WAR = { pacificwar: 'ww2', northafrica: 'ww2', atlantic: 'ww2' };
// Labels damaged on Wikidata at download time.
const LABEL_FIXES = { Q150995: 'Peace of Westphalia' };
// Military units Wikidata files as "expeditionary forces" (the Afrika Korps).
const UNIT = /\b(Army|Armies|Korps|Corps|Division|Brigade|Regiment|Forces?|Fleet|Legion|Squadron|Battalion|Detachment)\b/;
// Everyday names Wikidata does not list.
const EXTRA_ALIASES = {
  'Apollo 11': ['Moon landing', 'First Moon landing'],
  'Sputnik 1': ['Sputnik'],
  '1918–1920 flu pandemic': ['Spanish flu'],
  'United States Declaration of Independence': ['Declaration of Independence'],
  'Eruption of Mount Vesuvius in 79': ['Pompeii', 'Destruction of Pompeii'],
};

const ORDINALS = /^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth|1st|2nd|3rd|\d+th) /;
function eventAliases(name, kind) {
  const out = [];
  const bare = name.replace(/ \([^)]*\)$/, '');
  if (bare !== name) out.push(bare);
  // "Battle of Waterloo" is just "Waterloo"; "Second Battle of the Marne" is also "Battle of the Marne".
  // Matched after any leading year: "1883 eruption of Krakatoa".
  const core = bare.replace(/^\d{3,4}(?:[–-]\d{2,4})? /, '');
  const m = /^(?:(?:First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|1st|2nd|3rd|\d+th) )?(Battle|Siege|Sack|Fall|Capture|Relief|Storming|Treaty|Peace|Invasion|Assassination|Eruption|Sinking|Wreck|Attack|Raid|Bombardment|Burning|Liberation|Defen[cs]e|Evacuation) (?:of|on|at) (?:the )?(.+)$/i.exec(core);
  if (m) {
    out.push(core.replace(ORDINALS, ''));
    // "Eruption of Mount Vesuvius in 79" is Mount Vesuvius; "Sinking of the RMS Titanic", the Titanic.
    const place = m[2].replace(/ in -?\d+( BC)?$/, '');
    if (place.length >= 4) out.push(place);
    if (/^(RMS|HMS|SS|USS|MS|HMHS) /.test(place)) out.push(place.replace(/^\S+ /, ''));
  }
  // "Mount St. Helens eruption", "Lisbon earthquake".
  const what = /^(?:\d{3,4} )?(.{4,}?) (?:\d{3,4} )?(eruption|earthquake|tsunami|fire|epidemic|pandemic|outbreak|plague|shipwreck)$/i.exec(bare);
  if (what && /eruption|shipwreck/i.test(what[2])) out.push(what[1]);
  // "Gallipoli campaign", "Normandy landings", "Operation Barbarossa".
  const tail = /^(.{4,}) (campaign|landings?|offensive|expedition|uprising|rebellion|revolt|mutiny)$/i.exec(bare);
  if (tail && kind === 'battle') out.push(tail[1]);
  const op = /^Operation (.{4,})$/.exec(bare);
  if (op) out.push(op[1]);
  // "1906 San Francisco earthquake" is the San Francisco earthquake.
  const dated = /^(?:\d{3,4}(?:[–-]\d{2,4})?) (.{6,})$/.exec(bare);
  if (dated) out.push(dated[1]);
  if (/^The /.test(bare)) out.push(bare.slice(4));
  // "Spanish flu pandemic" is the Spanish flu.
  const sick = /^(.*[A-Z].{3,}) (pandemic|epidemic|outbreak)$/.exec(bare);
  if (sick) out.push(sick[1]);
  out.push(...(EXTRA_ALIASES[name] || []));
  return out;
}

const rows = [];
const seen = new Set();
const skipped = { atrocity: 0, recent: 0, name: 0, nodetail: 0 };
for (const r of readRaw('events-details-')) {
  if (seen.has(r.s)) continue;
  seen.add(r.s);
  const groups = groupsOf.get(r.s) || new Set();
  let name = tidy(LABEL_FIXES[r.s] || r.label);
  // "fall of the Berlin Wall": a lowercase label that names something.
  if (/^[a-z]/.test(name) && /\s[A-Z]/.test(name)) name = name[0].toUpperCase() + name.slice(1);
  if (!isLatin(name) || name.length > 70 || /^Q\d+$/.test(name) || /^[a-z]/.test(name)) {
    skipped.name++;
    continue;
  }
  const types = String(r.types || '').split(' ').filter(Boolean).map(qid);
  if (types.some((t) => excludedClasses.has(t)) || ATROCITY.test(name) || ATROCITY.test(r.desc || '')) {
    skipped.atrocity++;
    continue;
  }
  // Undated, but named with its year: "Fall of Mocha (2026)".
  const namedYear = /\((\d{4})\)$/.exec(name);
  let start = yearOf(r.start) ?? yearOf(r.time) ?? (r.end ? null : namedYear ? Number(namedYear[1]) : null);
  const end = yearOf(r.end);
  if (start != null && end != null && end < start) start = end;
  // A wrecked ship's own dates run from its launch to its loss: the loss is the event.
  if (groups.has('shipwreck') && end != null) start = end;
  const year = start ?? end;
  if (year != null && year > 2026) continue;
  // Coups, plots and revolts that Wikidata also files as "military operations"
  // are events, not battles (the 20 July plot).
  const political = POLITICAL.some((g) => groups.has(g));
  // Wikidata's "military operation" also covers a few states and movements
  // (Transnistria): an operation has to sound like one.
  const text = `${name} ${r.desc || ''}`;
  const opLike = groups.has('operation') && !political && MILITARY.test(text);
  const military = ['battle', 'invasion', 'campaign'].some((g) => groups.has(g)) || opLike;
  // "Battle of …" or "Sinking of …" is never a whole war, whatever it is filed under.
  const sinking = /^Sinking of /.test(name);
  const notWar = sinking || /^(Battle|Siege|Operation|Invasion|Raid|Attack|Capture|Fall|Sack)\b/.test(name);
  const warLike = !notWar && (groups.has('war') || (!military && groups.has('operation') && /\bwar\b/i.test(r.desc || '')));
  const kind = warLike ? 'war' : military ? 'battle' : 'event';
  if (kind === 'event' && groups.has('expedition') && UNIT.test(name)) {
    skipped.name++;
    continue;
  }
  if (kind === 'event' && groups.size === 1 && groups.has('operation') && !sinking) {
    skipped.name++;
    continue;
  }
  // Recent political events and strikes stay out; recent wars and battles are kept.
  if (kind !== 'war' && year != null && year >= RECENT && (political || groups.has('war') || (kind === 'battle' && !groups.has('battle') && !groups.has('invasion')))) {
    skipped.recent++;
    continue;
  }
  if (Object.entries(DISASTER_CUTOFF).some(([g, y]) => groups.has(g) && !groups.has('war') && (year == null || year >= y))) {
    skipped.recent++;
    continue;
  }
  // A "part of the Cold War" item must at least have a date: that leaves out
  // organisations, places and people filed under it.
  if (kind === 'event' && groups.size === 1 && groups.has('partof') && year == null) {
    skipped.nodetail++;
    continue;
  }
  const tags = new Set([...groups].filter((g) => g !== 'partof' && g !== 'famous'));
  for (const t of String(FAMOUS_EVENTS[r.s] || '').split(' ')) if (t) tags.add(t);
  for (const t of types) if (TYPE_TAGS[t]) tags.add(TYPE_TAGS[t]);
  if (/^Siege of /.test(name)) tags.add('siege');
  if (sinking) tags.add('shipwreck');
  if (/\bnaval\b/i.test(r.desc || '') && kind === 'battle') tags.add('naval');
  if (/^Treaty of |^Peace of /.test(name)) tags.add('treaty');
  for (const a of String(r.anc || '').split(' ')) if (ANCESTORS[a]) tags.add(ANCESTORS[a]);
  // Theatres of a war are part of it, whether or not Wikidata links them.
  for (const [part, whole] of Object.entries(PART_OF_WAR)) if (tags.has(part)) tags.add(whole);
  // Where it happened, by today's countries; a location's countries only when
  // it is in one or two (not "the Caribbean Sea", in twenty).
  const located = String(r.locccs || '').split(' ').filter((cc) => countryBy2.has(cc));
  let where = uniq(String(r.ccs || '').split(' ').filter((cc) => countryBy2.has(cc)).concat(located.length <= 2 ? located : []));
  // The US state of Georgia read as the country (Sherman's March to the Sea).
  if (where.includes('US') && where.includes('GE')) where = where.filter((cc) => cc !== 'GE');
  // A pandemic "in" 150 countries is just a pandemic.
  if (kind === 'event' && where.length > 12) where = [];
  const p = pointOf(r.coord) || pointOf(r.loccoord);
  let conts = uniq(where.flatMap((cc) => (p ? cityContinents(countryConts, cc, p.lat, p.lon) : countryConts.get(cc) || [])));
  if (!conts.length) conts = contsOfPoint(p);
  // The short everyday forms first ("Waterloo", "Spanish flu"), then Wikidata's
  // own; an all-lowercase alias ("plague", "unification") is too vague to count.
  const aliases = uniq([...eventAliases(name, kind), ...String(r.alts || '').split('|').map(tidy)])
    .filter((a) => okAlias(a, name) && a.length >= 4 && /[A-Z0-9]/.test(a) && !ATROCITY.test(a) && !/^Tour:|\bAct \d{4}$/.test(a)).slice(0, 10);
  const when = span(start, end && end !== start ? end : null).replace(/–$/, '');
  let desc = r.desc ? shortDesc(r.desc) : `${kind === 'event' ? [...tags][0] || 'event' : kind}${where.length ? ` in ${countryBy2.get(where[0]).name}` : ''}`;
  if (when && !/\d{3}/.test(desc) && desc.length < 60) desc = `${desc} (${when})`;
  rows.push([name, aliases.join('|'), kind, [...tags].sort().join(' '), start, end, where.join(' '), conts.join(' '), fameOf(r.sl), desc]);
}
rows.sort((a, b) => b[8] - a[8] || (a[0] < b[0] ? -1 : 1));

const out = {
  note: 'Generated by tools/build-events.mjs from Wikidata (CC0). Fame is from Wikipedia sitelink counts.',
  cols: ['name', 'aliases', 'kind', 'tags', 'start', 'end', 'ccs', 'conts', 'fame', 'desc'],
  rows,
};
fs.writeFileSync(path.join(dataDir, 'events.json'), JSON.stringify(out));
const size = fs.statSync(path.join(dataDir, 'events.json')).size;
const count = (k) => rows.filter((r) => r[2] === k).length;
console.log(`events.json: ${count('battle')} battles, ${count('war')} wars, ${count('event')} other events, ${(size / 1e6).toFixed(2)} MB`);
console.log(`skipped: ${Object.entries(skipped).map(([k, v]) => `${v} ${k}`).join(', ')}`);
