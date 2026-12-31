#!/usr/bin/env node
// Builds data/history.json from the raw Wikidata downloads (tools/fetch-history.mjs)
// and the hand-curated lists in tools/history-lists.mjs.
//   node tools/build-history.mjs --raw path/to/raw-history [--data data]
//
// Fame comes from how many Wikipedia (and sister) sites have a page on each
// entry, on a log scale: 1 page is fame 0, 350 pages is fame 100.

import fs from 'node:fs';
import { applyHistoryAudit } from './apply-history-audit.mjs';
import { FOLD, foldHistory } from './fold-countries.mjs';
import path from 'node:path';
import { editDistance, key } from '../js/text.js';
import { cityContinents } from '../js/engine.js';
import { isLatin, tidy, uniq, fameOf, yearOf, span, shortDesc, okAlias, pointOf, contsOfPoint, useRoughDates, addTitles, saysWhen, centuryOf } from './wiki-helpers.mjs';
import { COUNTRY_TAGS, NICKNAMES, SHORT_NAMES, NATIONALITY, OLYMPICS_SUMMER, OLYMPICS_WINTER, ROLE_TEXT, SITE_EXCLUDE, SITE_SHORT_NAMES, FORMER_CAPITALS_EXTRA } from './history-lists.mjs';
import { EXTRA_PEOPLE, EXTRA_SITES, EXTRA_SITE_ALIASES, EXTRA_SITE_FIXES, FORMER_NAMES, EMPIRES, STATE_CONTINENTS, STATE_ALIASES, CLIO_STATES, KNOWN_EXPLORERS } from './history-extras.mjs';
import { ANCIENT_TOO, NOT_ANCIENT, ANCIENT_COUNTRIES, ANCIENT_TODAY, ANCIENT_ADDED } from './ancient-places.mjs';
import { FAMOUS_STATES } from './famous-states.mjs';
import { descSays, linesSay, withNationality, asNational } from './people-roles.mjs';
import { rowsOf } from '../js/columns.js';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const rawDir = arg('--raw');
const dataDir = arg('--data') || path.join(root, 'data');
if (!rawDir) {
  console.error('usage: node tools/build-history.mjs --raw <folder>');
  process.exit(1);
}
useRoughDates(rawDir);
const readRaw = (prefix) => fs.readdirSync(rawDir).filter((f) => f.startsWith(prefix) && f.endsWith('.json')).sort()
  .flatMap((f) => JSON.parse(fs.readFileSync(path.join(rawDir, f), 'utf8')));
const readData = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));

const countries = readData('countries.json');
const cities = { rows: rowsOf(readData('cities.json')) };
const countryBy2 = new Map(countries.map((c) => [c.a2, c]));
// Wikidata's codes for places counted with another country: folded at the end.
for (const [from, to] of Object.entries(FOLD)) countryBy2.set(from, countryBy2.get(to));
const countryBy3 = new Map(countries.map((c) => [c.a3, c]));
const countryConts = new Map(countries.map((c) => [c.a2, c.continents]));

// ----------------------------------------------------------------- helpers
// Initials ("J. Barry", "CH Dörrien") and library abbreviations ("Doerr."), dropped
// for lesser-known people only: "John F. Kennedy" and "JFK" stay.
const INITIALS = /\b[A-Z]\.|^[A-Z]{2,3}\s|\b(?!(?:Jr|Sr|St)\.)\p{L}{2,6}\.(?:\s|$)/u;

const CONTINENT_QS = {
  Q46: ['EU'], Q48: ['AS'], Q15: ['AF'], Q49: ['NA'], Q18: ['SA'], Q538: ['OC'], Q55643: ['OC'], Q3960: ['OC'],
  Q51: ['AN'], Q27611: ['NA'], Q5401: ['EU', 'AS'], Q828: ['NA', 'SA'], Q27449: ['AF'],
};
const contsOfCountries = (ccs) => uniq(ccs.flatMap((cc) => countryBy2.get(cc)?.continents || []));
// Roman numerals for regnal names ("Henry VIII" also as "Henry 8", "Henry the Eighth").
const ROMAN = { I: 1, V: 5, X: 10, L: 50 };
const fromRoman = (s) => {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const v = ROMAN[s[i]];
    n += v < (ROMAN[s[i + 1]] || 0) ? -v : v;
  }
  return n;
};
const ORDINAL = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth',
  'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth'];
const suffix = (n) => (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const PARTICLES = new Set(['van', 'von', 'de', 'da', 'di', 'du', 'del', 'della', 'der', 'den', 'le', 'la', 'ten', 'ter', 'dos', 'das', 'al', 'el', 'bin', 'ibn', 'y', 'af']);

function personAliases(name, roles) {
  const out = [];
  const regnal = /^(.*?\b([IVXL]+))\b(?: of .+)?$/.exec(name);
  if (regnal && /^[IVXL]+$/.test(regnal[2])) {
    const base = regnal[1];
    out.push(base);
    const n = fromRoman(regnal[2]);
    const head = base.slice(0, -regnal[2].length).trim();
    if (n > 0 && n <= 40) {
      out.push(`${head} ${n}`, `${head} ${n}${suffix(n)}`);
      if (ORDINAL[n]) out.push(`${head} the ${ORDINAL[n]}`);
    }
  } else if (!/\b(of|the)\b/i.test(name)) {
    const words = name.replace(/,? (Jr|Sr)\.?$/, '').split(' ');
    if (words.length >= 2) {
      const last = words[words.length - 1];
      const before = words[words.length - 2];
      if (PARTICLES.has(before.toLowerCase())) out.push(`${before} ${last}`);
      else if (last.length >= 3 && !/^[A-Z]\.?$/.test(last)) out.push(last);
    }
  }
  if (roles.includes('pope') && !/^Pope /.test(name)) out.push(`Pope ${name}`);
  return out;
}

// ------------------------------------------------------------------ people
// Occupations and prizes come from Wikidata's long occupation lists, where Goethe
// is a painter and Leonardo a composer. A role stays when the person's own
// one-line description says so; when only their descriptions in other languages
// do (tools/people-roles.mjs), they are better known for something else.
// Known for it, though their one-line description doesn't say so.
const ROLE_ANYWAY = { 'Leonardo da Vinci': ['painter', 'inventor'], 'René Magritte': ['painter'], 'John Harrison': ['inventor'], 'Elisha Otis': ['inventor'] };
for (const name of KNOWN_EXPLORERS) (ROLE_ANYWAY[name] ??= []).push('explorer');
// Travelled with explorers, and known for something else. Named here, as their
// lines on Wikidata tip the vote (linesSay) one way or the other as they are edited.
const ALSO_EXPLORERS = ['Pehr Kalm', 'William Westall', 'John Webber', 'Paul Kane'];
for (const name of ALSO_EXPLORERS) (ROLE_ANYWAY[name] ??= []).push('explorer');
// Known for an office their one-line description leaves out.
const OFFICE_KNOWN = {
  'Adolf Hitler': ['dechancellor'], 'Gustav Stresemann': ['dechancellor'], 'Theobald von Bethmann Hollweg': ['dechancellor'],
  'Hermann Müller': ['dechancellor'],
};
// Famous for something else, so rarely given for this role.
const ROLE_MINOR = {
  'Johann Wolfgang von Goethe': ['painter'], 'Jean-Jacques Rousseau': ['composer'], 'Yuri Gagarin': ['explorer'],
  'Albert Einstein': ['inventor'], 'Winston Churchill': ['nobellit', 'painter'],
  ...Object.fromEntries(ALSO_EXPLORERS.map((name) => [name, ['explorer']])),
};
// Offices held: always kept, but when the description doesn't mention the office
// (Alexander the Great as pharaoh), it counts as a rare answer for that office.
const OFFICE_TEXT = {
  uspres: /president/i, usvp: /president/i, usfirstlady: /first lady|wife|spouse|hostess/i,
  ukpm: /prime minister/i, frpres: /president/i, dechancellor: /chancellor/i, capm: /prime minister/i,
  aupm: /prime minister/i, inpm: /prime minister/i, jppm: /prime minister/i, mxpres: /president/i,
  brpres: /president/i, engmonarch: /king|queen|monarch/i, scotmonarch: /king|queen|monarch|scot/i,
  frmonarch: /king|emperor|france|french/i, roman: /emperor/i, byzantine: /emperor|byzantine/i,
  hre: /emperor|king/i, pope: /pope|bishop of rome/i, pharaoh: /pharaoh|egypt/i, chinaemp: /emperor|china|chinese/i,
  japanemp: /emperor/i, mughal: /mughal|emperor/i, ottoman: /sultan|ottoman/i, russia: /tsar|czar|emperor|empress|russia/i,
  inca: /inca|sapa/i, caliph: /caliph/i,
};
const otherLines = new Map(); // person -> language -> line
for (const r of readRaw('people-lines-')) {
  if (!otherLines.has(r.p)) otherLines.set(r.p, {});
  otherLines.get(r.p)[r.lang] = r.line;
}
const roles = new Map();
for (const f of fs.readdirSync(rawDir).filter((f) => /^people-(?!details|extra|lines)/.test(f))) {
  const group = f.replace(/^people-|\.json$/g, '');
  for (const r of JSON.parse(fs.readFileSync(path.join(rawDir, f), 'utf8'))) {
    const role = r.role || group;
    if (!roles.has(r.p)) roles.set(r.p, new Set());
    roles.get(r.p).add(role);
  }
}
// Famous people the lists miss, with roles given by hand: kept in those roles
// whatever their one-line description says.
const curated = new Map();
for (const r of readRaw('people-extra-')) {
  for (const role of EXTRA_PEOPLE[r.title]?.split(' ') || []) {
    if (!roles.has(r.s)) roles.set(r.s, new Set());
    roles.get(r.s).add(role);
    if (!curated.has(r.s)) curated.set(r.s, new Set());
    curated.get(r.s).add(role);
  }
}
// Offices Wikidata doesn't record: Stresemann was chancellor in 1923, and the
// lists of Byzantine emperors begin with Constantine the Great.
const MANUAL_ROLES = { Q103955: ['dechancellor'], Q8413: ['byzantine'] };
for (const [p, list] of Object.entries(MANUAL_ROLES)) {
  if (!roles.has(p)) roles.set(p, new Set());
  for (const role of list) roles.get(p).add(role);
}
// Someone downloaded twice has the names of both: the first downloads left out
// those Wikidata files under every language ("Lao Tzu").
const details = new Map();
for (const r of readRaw('people-details-')) {
  const was = details.get(r.p);
  if (!was) details.set(r.p, { ...r });
  else if (r.alts) was.alts = was.alts ? `${was.alts}|${r.alts}` : r.alts;
}
// How many names to keep, by fame, and which come first: plain ones, and ones
// that aren't just another spelling of a name already kept, which the game
// reads as a slip anyway.
const namesKept = (fame) => (fame >= 80 ? 30 : fame >= 70 ? 20 : fame >= 60 ? 12 : 5);
const awkward = (a) => (/[^A-Za-z .'’-]/.test(a) ? 2 : 0) + (/^[^A-Z]/.test(a) ? 2 : 0) + (INITIALS.test(a) ? 2 : 0) + (a.split(' ').length > 4 || a.length > 30 ? 1 : 0);
function pickNames(name, aliases, most) {
  const kept = [key(name)];
  const rank = aliases.map((a, i) => {
    const k = key(a);
    const twin = kept.some((x) => x[0] === k[0] && editDistance(x, k, 1) <= 1);
    kept.push(k);
    return [awkward(a) + (twin ? 3 : 0), i, a];
  });
  return rank.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, most).map((x) => x[2]);
}
const people = [];
for (const r of details.values()) {
  if (!roles.has(r.p)) continue;
  const name = SHORT_NAMES[r.p] || tidy(r.label);
  if (!isLatin(name) || name.length > 48 || /^Q\d+$/.test(name)) continue;
  const wikiDesc = tidy(r.desc);
  let born = yearOf(r.born, r.p);
  const died = yearOf(r.died, r.p);
  // "Born in the 3rd century" says nothing about a pope who died in 257.
  if (born != null && died != null && (born > died || (born % 1 && died - born < 30 && died !== born))) born = null;
  const handPicked = curated.get(r.p) || new Set();
  const person = { desc: wikiDesc, born, links: +r.sl };
  const known = (t) => handPicked.has(t) || ROLE_ANYWAY[name]?.includes(t) || descSays(t, person);
  const all = [...roles.get(r.p)].sort()
    .filter((t) => known(t) || linesSay(t, Object.values(otherLines.get(r.p) || {}), person))
    // A trailing "-" marks a minor role: the person held it but isn't known for it.
    .map((t) => (!handPicked.has(t) && (!known(t) || ROLE_MINOR[name]?.includes(t)
      || (OFFICE_TEXT[t] && wikiDesc && !OFFICE_TEXT[t].test(wikiDesc) && !OFFICE_KNOWN[name]?.includes(t))) ? `${t}-` : t));
  // "known" (KNOWN_PEOPLE) is only for those with no role at all.
  const tags = all.length > 1 ? all.filter((t) => t !== 'known') : all;
  if (!tags.length) continue;
  const [bornIn, diedIn] = [centuryOf(r.born, r.p), centuryOf(r.died, r.p)];
  const years = bornIn && bornIn === diedIn ? bornIn : born != null && born === died && born % 1 === 0 ? `c. ${span(born, died)}` : span(born, died);
  const told = NATIONALITY[name] ? asNational(NATIONALITY[name], r.desc || '') : withNationality(r.desc || '');
  let desc = told ? shortDesc(told) : ROLE_TEXT[tags[0].replace(/-$/, '')] || 'historical figure';
  if (years && !saysWhen(desc) && !(years === bornIn && /century/.test(desc)) && desc.length < 60) desc = `${desc} (${years})`;
  const fame = fameOf(r.sl);
  // Keep names people would type: no initials ("J. Barry", "CH Dörrien"), library
  // abbreviations ("Doerr.") or spellings that only differ by accents or case.
  const seenKeys = new Set([key(name)]);
  const own = [];
  const aliases = [];
  const take = (list, into) => {
    for (const a of list) {
      if (!okAlias(a, name) || (fame < 60 && INITIALS.test(a)) || /\(/.test(a)) continue;
      const k = key(a);
      if (seenKeys.has(k)) continue;
      seenKeys.add(k);
      into.push(a);
    }
  };
  take([...(NICKNAMES[name] || []), ...personAliases(name, tags)], own);
  take(String(r.alts || '').split('|').map(tidy), aliases);
  people.push(Object.assign([name, [...own, ...pickNames(name, aliases, Math.max(0, (tags[0] === 'known' ? 6 : namesKept(fame)) - own.length))].join('|'), tags.join(' '), born, died, fame, shortDesc(desc, 60)], { q: r.p }));
}

// ---------------------------------------------------- lost countries/empires
const STATE_PREFIX = /^(?:the )?(?:(?:First|Second|Third|Old|New|Great|Later|Early|Northern|Southern|Eastern|Western|Socialist|People's|Democratic|Federal|Federative|United|Free|Grand|Holy|Royal) )*(?:Kingdom|Empire|Republic|Duchy|Principality|Sultanate|Caliphate|Emirate|Khanate|County|Margraviate|Electorate|Archduchy|Tsardom|State|Commonwealth|Dominion|Colony|Protectorate|Union|Confederation|Federation|Khaganate|Despotate|Imamate|Shogunate|Dynasty) of (?:the )?/i;
const STATE_SUFFIX = / (?:Empire|Kingdom|Republic|Caliphate|Sultanate|Khanate|Khaganate|Dynasty|Confederation|Federation|Union|Shogunate|state|kingdom|empire|dynasty)$/;
function stateAliases(name) {
  const out = [];
  const a = name.replace(/ \([^)]*\)$/, '');
  if (a !== name) out.push(a);
  const b = a.replace(STATE_PREFIX, '');
  if (b !== a && b.length >= 3) out.push(b);
  const c = a.replace(STATE_SUFFIX, '');
  if (c !== a && c.length >= 3 && !/^(the|of)$/i.test(c)) out.push(c);
  // "Samanid Empire" is the Samanids, too.
  if (/^\p{L}+id$/u.test(c)) out.push(`${c}s`);
  return out;
}
const empireClasses = new Set(readRaw('empire-classes').map((r) => r.t));
const isEmpire = (name, types) => types.some((t) => empireClasses.has(t)) || /\b(?:empire|caliphate|khaganate)\b/i.test(name) || EMPIRES.includes(name);
// Names of countries that exist today: "Russia" must not count as a lost country.
const todayKeys = new Set(countries.flatMap((c) => [c.name, ...(c.aliases || [])]).map(key));
const CITYLIKE = /\b(city|commune|town|capital|municipality|region|province|district|period|village|county)\b/i;
// Seshat's Cliopatria (CC BY 4.0) maps the world's states from 3400 BCE to
// 2024: tools/cliopatria.mjs writes the first and last year each is on its
// maps, and the countries of today it covered. It gives dates to states
// Wikidata has none for, and adds the states Wikidata's lists miss (the
// Hittites, the Etruscans, the Olmecs). A date Wikidata has stays: Cliopatria
// ends a state when it stops being independent on its maps (Scotland in 1608,
// Prussia in 1863), which isn't when it ceased to exist.
const clioFile = path.join(rawDir, 'cliopatria.json');
const clio = fs.existsSync(clioFile) ? new Map(JSON.parse(fs.readFileSync(clioFile, 'utf8')).polities.map((p) => [p.q, p])) : new Map();
// Its last map year; for a round BC period (1500–1101 BC) that is the year before the end.
const clioEnd = (c) => (c && c.to < 2024 ? c.to + (c.to < 0 && (c.to + 1) % 50 === 0 ? 1 : 0) : null);
// Wikidata's year, with its BC put back where it was left out: an Egyptian
// dynasty "ending" in 715 that Cliopatria ends in 701 BC.
const lostBC = (wd, cl) => Math.sign(wd) !== Math.sign(cl) && Math.abs(wd) > 100 && Math.abs(wd + cl) < Math.abs(wd) / 10 + 30;
const wdOrClio = (wd, cl) => (wd == null ? cl ?? null : cl != null && lostBC(wd, cl) ? -wd : wd);
let clioDated = 0;
const states = [];
const seenStates = new Set();
// Added by hand (Sparta, Zaire): kept without the checks below.
const extraStates = new Set(readRaw('states-extra-').map((r) => r.s));
// Described by hand (tools/famous-states.mjs), by Wikidata item.
const famousStates = new Map(readRaw('states-famous-').filter((r) => FAMOUS_STATES.has(r.title)).map((r) => [r.s, FAMOUS_STATES.get(r.title)]));
for (const [title, f] of FAMOUS_STATES) if (![...famousStates.values()].includes(f)) console.log(`tools/famous-states.mjs: ${title} isn't downloaded`);
for (const r of readRaw('states-details-')) {
  if (seenStates.has(r.s)) continue;
  seenStates.add(r.s);
  const famous = famousStates.get(r.s);
  if (famous) {
    states.push(famousState(r, famous));
    continue;
  }
  // "county of Anjou" is the County of Anjou (but al-Andalus stays al-Andalus).
  const name = tidy(r.label).replace(/^[a-z](?![a-z]*-)/, (c) => c.toUpperCase());
  // A today's country's former name (Zaire, Siam) is allowed; its name today is not.
  if (!isLatin(name) || name.length > 60 || /^Q\d+$/.test(name) || (todayKeys.has(key(name)) && !FORMER_NAMES[name])) continue;
  // Wikidata calls Hamburg and Venice "historical countries" too. Without an end
  // date, keep only entries whose description says they are gone.
  if (!extraStates.has(r.s) && !r.end && (!/\b(former|historical|historic|ancient|defunct|medieval)\b/i.test(r.desc || '') || CITYLIKE.test(r.desc || ''))) continue;
  const today = uniq(String(r.today || '').split(' ').filter((cc) => countryBy2.has(cc)));
  const c = clio.get(r.s);
  // Cliopatria's countries of today (core first) for a state Wikidata places
  // nowhere.
  const clioCcs = (c?.ccs || []).filter((cc) => countryBy2.has(cc));
  const wdCcs = today.length ? today : r.capcc && countryBy2.has(r.capcc) ? [r.capcc] : [];
  const ccs = wdCcs.length ? wdCcs : clioCcs;
  const at = pointOf(r.coord);
  let conts = uniq([...String(r.conts || '').split(' ').flatMap((q) => CONTINENT_QS[q] || []), ...contsOfCountries(wdCcs)]);
  // Wikidata files some Asian states under "Insular Oceania" (Taiwan under the Qing):
  // keep Oceania only where the place or its country today really is there.
  if (at && conts.includes('OC') && !contsOfCountries(ccs).includes('OC') && !contsOfPoint(at).includes('OC')) conts = conts.filter((c) => c !== 'OC');
  if (!conts.length) conts = contsOfPoint(at);
  if (!conts.length) conts = contsOfCountries(clioCcs);
  if (STATE_CONTINENTS[name]) conts = uniq([...conts, ...STATE_CONTINENTS[name].split(' ')]);
  let start = wdOrClio(yearOf(r.start, r.s), c?.from);
  const end = wdOrClio(yearOf(r.end, r.s), clioEnd(c));
  if (start % 1 && end != null && start > end) start = null; // "3rd century BC", ended 261 BC
  if (c && (yearOf(r.start, r.s) == null || yearOf(r.end, r.s) == null)) clioDated++;
  const years = span(start, end);
  let desc = r.desc ? shortDesc(r.desc) : 'former country';
  if (years && !saysWhen(desc) && desc.length < 60) desc = `${desc} (${years})`;
  const tags = [];
  if (isEmpire(name, String(r.types || '').split(' '))) tags.push('empire');
  const aliases = uniq([...String(r.alts || '').split('|').map(tidy), ...stateAliases(name)]
    .filter((a) => okAlias(a, name) && !todayKeys.has(key(a))).slice(0, 12)
    .concat((FORMER_NAMES[name] || []).filter((a) => key(a) !== key(name))));
  states.push(Object.assign([name, aliases.join('|'), tags.join(' '), start, end, ccs.join(' '), conts.join(' '), fameOf(r.sl), desc], { q: r.s }));
}

/** A state from tools/famous-states.mjs: what the list leaves open is Wikidata's. */
function famousState(r, f) {
  const c = clio.get(r.s);
  const today = uniq(String(r.today || '').split(' ').filter((cc) => countryBy2.has(cc)));
  const wdCcs = today.length ? today : r.capcc && countryBy2.has(r.capcc) ? [r.capcc] : (c?.ccs || []).filter((cc) => countryBy2.has(cc));
  const ccs = f.ccs ? f.ccs.split(' ') : wdCcs;
  const conts = f.conts ? f.conts.split(' ') : contsOfCountries(ccs);
  if (!ccs.length || !conts.length || ccs.some((cc) => !countryBy2.has(cc))) throw new Error(`tools/famous-states.mjs: ${f.name} is in no country the atlas has`);
  const start = f.start !== undefined ? f.start : wdOrClio(yearOf(r.start, r.s), c?.from);
  const end = f.end !== undefined ? f.end : wdOrClio(yearOf(r.end, r.s), clioEnd(c));
  const years = span(start, end);
  let desc = f.desc || (r.desc ? shortDesc(r.desc) : 'former state');
  if (years && !saysWhen(desc) && desc.length < 60) desc = `${desc} (${years})`;
  const have = new Set([key(f.name), ...f.aliases.map(key)]);
  const more = uniq([...String(r.alts || '').split('|').map(tidy), ...stateAliases(f.name)])
    .filter((a) => okAlias(a, f.name) && !have.has(key(a)) && !todayKeys.has(key(a))).slice(0, 8);
  const tags = f.tags || (isEmpire(f.name, String(r.types || '').split(' ')) ? 'empire' : '');
  return Object.assign([f.name, [...f.aliases.filter((a) => key(a) !== key(f.name)), ...more].join('|'), tags, start, end, ccs.join(' '), conts.join(' '), f.fame ?? fameOf(r.sl), desc], { q: r.s });
}

// States only Cliopatria has. Its Wikidata links also name peoples, cities,
// parties and periods for some shapes, so only these kinds of item count:
// civilizations, archaeological cultures, peoples of the past (the Huns),
// kingdoms, Egyptian dynasties, leagues, confederations, colonies,
// federations, empires, principalities, military orders and dynasties.
const CLIO_TYPES = new Set(['Q8432', 'Q465299', 'Q4204501', 'Q417175', 'Q11876947', 'Q1778834', 'Q170156', 'Q133156',
  'Q43702', 'Q48349', 'Q208500', 'Q474717', 'Q164950', 'Q3024240', 'Q1250464']);
const stateKeys = new Map();
const addStateKeys = (row, i) => {
  for (const n of [row[0], ...(row[1] ? row[1].split('|') : [])]) if (!stateKeys.has(key(n))) stateKeys.set(key(n), i);
};
states.forEach(addStateKeys);
let clioAdded = 0;
let clioMerged = 0;
for (const r of readRaw('clio-details-')) {
  const c = clio.get(r.s);
  if (!c || seenStates.has(r.s) || c.to >= 2024) continue;
  seenStates.add(r.s);
  const label = tidy(r.label);
  const types = String(r.types || '').match(/Q\d+/g) || [];
  const extra = CLIO_STATES[label];
  if (extra?.skip) continue;
  if (!extra && (!types.some((t) => CLIO_TYPES.has(t)) || /^House of /.test(label) || types.includes('Q5'))) continue;
  // Listed under Wikidata's name; Cliopatria's are aliases ("Khazaria" for the
  // Khazars). Its names in brackets are groups of states.
  const own = c.names.filter((n) => !/[()]/.test(n) && !/^House of /.test(n));
  const name = extra?.name || label;
  if (!isLatin(name) || todayKeys.has(key(name))) continue;
  const names = uniq([name, label, ...own, ...(extra?.aliases || [])]);
  // A state the lists already have under one of these names in the same
  // centuries, or that a hand entry names: these names become its aliases.
  // (The Etruscans are not the Kingdom of Etruria of 1801.)
  const overlaps = (i) => {
    const [, , , s0, e0] = states[i];
    return (s0 == null || s0 <= c.to + 100) && (e0 == null || e0 >= c.from - 100);
  };
  const same = extra?.same ?? names.map((n) => stateKeys.get(key(n))).find((i) => i != null && overlaps(i));
  const sameIndex = typeof same === 'string' ? stateKeys.get(key(same)) : same;
  if (extra?.same && sameIndex == null) throw new Error(`CLIO_STATES: no state named ${extra.same}`);
  if (sameIndex != null) {
    const row = states[sameIndex];
    const have = new Set([row[0], ...(row[1] ? row[1].split('|') : [])].map(key));
    const add = names.filter((n) => okAlias(n, row[0]) && !have.has(key(n)) && !todayKeys.has(key(n)));
    if (add.length) row[1] = [...(row[1] ? row[1].split('|') : []), ...add].join('|');
    // As well known as the better known of the two (the Hittites, filed by
    // Wikidata as a people, have more articles than Hatti).
    row[7] = Math.max(row[7], fameOf(r.sl));
    // A state Wikidata places nowhere takes Cliopatria's countries.
    const clioCcs = c.ccs.filter((cc) => countryBy2.has(cc));
    if (!row[5]) row[5] = clioCcs.join(' ');
    if (!row[6]) row[6] = contsOfCountries(clioCcs).join(' ');
    addStateKeys(row, sameIndex);
    clioMerged++;
    continue;
  }
  const today = uniq(String(r.today || '').split(' ').filter((cc) => countryBy2.has(cc)));
  const ccs = today.length ? today : c.ccs.filter((cc) => countryBy2.has(cc));
  let conts = uniq([...String(r.conts || '').split(' ').flatMap((q) => CONTINENT_QS[q] || []), ...contsOfCountries(ccs)]);
  if (!conts.length) conts = contsOfPoint({ lat: c.lat, lon: c.lon });
  if (STATE_CONTINENTS[name]) conts = uniq([...conts, ...STATE_CONTINENTS[name].split(' ')]);
  let start = wdOrClio(yearOf(r.start, r.s), c.from);
  const end = wdOrClio(yearOf(r.end, r.s), clioEnd(c));
  if (start % 1 && end != null && start > end) start = null;
  const years = span(start, end);
  let desc = extra?.desc || (r.desc ? shortDesc(r.desc) : 'former state');
  if (years && !saysWhen(desc) && desc.length < 60) desc = `${desc} (${years})`;
  const tags = [];
  if (isEmpire(name, types)) tags.push('empire');
  // "Minoan civilization" is also typed "Minoans" and "Minoan".
  const stems = names.flatMap((n) => {
    const m = /^(\p{L}+) (?:civili[sz]ation|culture)$/iu.exec(n);
    return m ? [m[1], /s$/.test(m[1]) ? m[1] : `${m[1]}s`] : [];
  });
  const aliases = uniq([...names, ...stems, ...String(r.alts || '').split('|').map(tidy), ...stateAliases(name)])
    .filter((a) => okAlias(a, name) && !/[()]/.test(a) && !todayKeys.has(key(a))).slice(0, 12);
  const row = Object.assign([name, aliases.join('|'), tags.join(' '), start, end, ccs.join(' '), conts.join(' '), fameOf(r.sl), desc], { q: r.s });
  addStateKeys(row, states.length);
  states.push(row);
  clioAdded++;
}
for (const [name, more] of Object.entries(STATE_ALIASES)) {
  // Several states can share a name (Kingdom of Italy): it's the best known one.
  const row = states.filter((r) => r[0] === name).sort((a, b) => b[7] - a[7])[0];
  if (!row) throw new Error(`STATE_ALIASES: no state named ${name}`);
  const list = row[1] ? row[1].split('|') : [];
  const have = new Set([name, ...list].map(key));
  row[1] = [...list, ...more.split('|').filter((n) => !have.has(key(n)))].join('|');
}
console.log(`Cliopatria: ${clioDated} states dated, ${clioAdded} states added, ${clioMerged} merged as aliases`);

// ------------------------------------------------------- ancient and heritage
// Living cities that Wikidata also files as ancient sites (Cairo, Calais): still
// accepted, but ranked as if far less known, so ruins lead the lists.
const bigCity = new Set();
for (const row of cities.rows) {
  // Towns of 10,000+ and national capitals; cities of 100,000+ even when the
  // site has no country on record.
  if (row[4] < 10000 && !(row[8] & 1)) continue;
  for (const label of [row[0], ...(row[1] ? row[1].split('|') : [])]) {
    bigCity.add(`${row[2]}:${key(label)}`);
    if (row[4] >= 100000) bigCity.add(`*:${key(label)}`);
  }
}
// Every name of a town of 10,000+, by country and name.
const cityLabels = new Map();
for (const row of cities.rows) {
  if (row[4] < 10000 && !(row[8] & 1)) continue;
  const labels = [row[0], ...(row[1] ? row[1].split('|') : [])];
  const names = labels.filter((l) => isLatin(l) && /^\p{Lu}/u.test(l)).slice(0, 6);
  for (const label of labels) if (!cityLabels.has(`${row[2]}:${key(label)}`)) cityLabels.set(`${row[2]}:${key(label)}`, names);
}
const ADMIN_AREA = /\b(Prefecture|Oblast|Governorate|Voivodeship|Okrug)\b|\b(Region|Province|District|Department|County|Municipality)$/;
const pacific = (p) => p && (p.lon < -125 || p.lon > 165) && p.lat < 50 && p.lat > -60;
// A World Heritage Site that Wikidata doesn't file as archaeological but
// describes as ancient (the Acropolis, the Parthenon, the Pantheon) is one.
const NOT_ANCIENT_TEXT = /\b(national park|memorial)\b/i;
const ANCIENT_TEXT = /\b(ancient|archaeological|ruins?|prehistoric|neolithic|paleolithic|palaeolithic|mesolithic|bronze age|iron age|hellenistic|etruscan|acropolis|megalith(?:ic)?|petroglyphs?|cave paintings?|rock art|BCE)\b|\bRoman\b(?![- ]Catholic)/i;
// The everyday short name inside a listing's official one: "Archaeological Site
// of Delphi" is Delphi, "Yosemite National Park" Yosemite, "Historic Centre of
// Florence" Florence, "Rock-Hewn Churches, Lalibela" Lalibela.
const SITE_PREFIX = /^(?:the )?(?:Archaeological (?:Sites?|Zone|Ensemble|Area|Park|Complex) of|Ancient (?:City|Town) of|Historic (?:Centre|Center|City|Town|Area|Quarter|District|Monuments|Ensemble|Inner City) of|Historic Monuments of Ancient|Old (?:City|Town) of|Old and New Towns of|Medieval (?:City|Town) of|(?:Historic )?Fortified City of|Walled City of|Medina of|Cultural Landscape of|Historic Town of|(?:Maya |Mayan |Roman |Greek |Inca )?Ruins of|Pre-Hispanic (?:City|Town) of|Caves? of|Site of) (?:the )?/i;
const SITE_SUFFIX = / (?:National Park|National Historical Park|Historical Park|National Monument|Archaeological (?:Site|Zone|Park|Complex)|Historic (?:Centre|Center|District|Site)|Old Town|Group of Monuments|World Heritage Site)$/i;
// The town in "Rock-Hewn Churches, Lalibela" or "Monolithic churches in
// Lalibela": not the region in "Eumeneia, Phrygia", "Olympus in Lycia" or
// "Mint of Aphrodisias, Caria" (one name before it, or a coin mint's label),
// nor a past state's name.
function placeAfter(m) {
  if (!m) return null;
  const [, front, place] = m;
  if (!/ /.test(front) || /^Mint of /i.test(front) || stateKeys.has(key(place))) return null;
  return place;
}
function siteShortNames(name) {
  const out = [];
  let cur = [name];
  for (let pass = 0; pass < 3 && cur.length; pass++) {
    const next = [];
    for (const n of cur) {
      const forms = [
        n.replace(/ \([^)]*\)$/, ''),
        n.replace(SITE_PREFIX, ''),
        n.replace(SITE_SUFFIX, ''),
        n.replace(/ (?:and|with) (?:the |its )?(?:[A-Z]|rock|nec|ass|sur|rel).+$/i, ''),
        n.replace(/^Ancient /, ''),
        n.replace(/: .*$/, ''),
        placeAfter(/^(.+), ((?:[A-Z][\p{L}'’.-]+)(?: [A-Z][\p{L}'’.-]+){0,2})$/u.exec(n)),
      ];
      for (const f of forms) {
        if (f && f !== n && f.length >= 4 && !out.includes(f) && !todayKeys.has(key(f))) {
          out.push(f);
          next.push(f);
        }
      }
    }
    cur = next;
  }
  return out;
}
// The place a monument stands in, accepted when typed but never used to merge
// entries: "Monolithic churches in Lalibela" is Lalibela, "Cathedral of
// Santiago de Compostela" Santiago de Compostela (a town people know it by).
const PLACE_IN = / in ((?:[A-Z][\p{L}'’.-]+)(?: (?:de |del |la |of )?[A-Z][\p{L}'’.-]+){0,3})$/u;
const CITY_CATHEDRAL = /^(?:(?:Cathedral|Basilica|Old Cathedral) of (.+)|(.+?) (?:Cathedral|Minster|Basilica))$/;
function placeNames(n, ccs) {
  const out = [];
  const isTown = (t) => (ccs.length ? ccs : ['*']).some((cc) => bigCity.has(`${FOLD[cc] || cc}:${key(t)}`));
  const m0 = PLACE_IN.exec(n);
  const inPlace = m0 && (isTown(m0[1]) ? m0[1] : placeAfter([m0[0], n.slice(0, m0.index), m0[1]]));
  if (inPlace) out.push(inPlace);
  const m = CITY_CATHEDRAL.exec(n);
  const city = m && (m[1] || m[2]);
  if (city && isTown(city)) out.push(city);
  return out;
}
// Wikidata files some listings by a part with a bare name ("Old Town"): the
// entry takes its fuller name ("Old Town of Edinburgh").
const GENERIC_SITE = /^(?:the )?(?:Old Town|New Town|Old City|Historic (?:Centre|Center)|Medina|Old Quarter|Upper Town|Lower Town)$/i;
const extraSites = readRaw('sites-extra-');
const extraSiteTags = new Map(extraSites.map((r) => [r.s, EXTRA_SITES[r.title] || (ANCIENT_ADDED[r.title] ? 'ancient' : '')]));
// Its other names, and the title it was asked for by: Wikidata's "Danebury Hill Camp" is Danebury.
const extraSiteNames = new Map(extraSites.map((r) => [r.s, ANCIENT_ADDED[r.title] ? uniq([r.title.replace(/ \([^)]*\)$|, .*$/, ''), ...ANCIENT_ADDED[r.title]]) : []]));
// The hand-made lists of ancient places (tools/ancient-places.mjs), by name or
// "name@country". Each name has to be used: a list that has gone stale stops the build.
const ancientToo = new Set(ANCIENT_TOO);
const notAncient = new Set(NOT_ANCIENT);
const ancientCountry = new Map(Object.entries(ANCIENT_COUNTRIES).flatMap(([cc, names]) => names.map((n) => [n, cc])));
const unused = new Set([...ancientToo, ...notAncient, ...ancientCountry.keys()]);
const listed = (list, name, ccs) => {
  for (const n of [name, ...ccs.map((cc) => `${name}@${cc}`)]) if (list.has(n)) return unused.delete(n) || true;
  return false;
};
const builtIn = new Map(readRaw('sites-inception-').map((r) => [r.s, yearOf(r.start)]));
// "Human settlement" says less than the game's own line, "historic site in Jordan".
const BARE_TYPE = /^(?:(?:human |ancient )?settlement|city|town|village|commune|municipality|place|building|ruins?|locality|archaeological site)$/i;
const sites = new Map();
for (const [prefix, tag] of [['ancient-details-', 'ancient'], ['heritage-details-', 'whs'], ['heritagex-details-', 'whs'], ['sitesx-details-', null]]) {
  for (const r of readRaw(prefix)) {
    const given = tag ? [tag] : String(extraSiteTags.get(r.s) || '').split(' ').filter(Boolean);
    const cur = sites.get(r.s);
    if (cur) {
      for (const t of given) cur.tags.add(t);
      if (given.length) cur.aliases = uniq([...(extraSiteNames.get(r.s) || []).filter((a) => a !== cur.name), ...cur.aliases]);
      continue;
    }
    const alts = String(r.alts || '').split('|').map(tidy).filter(Boolean);
    let name = tidy(r.label);
    if (GENERIC_SITE.test(name)) {
      name = alts.find((a) => !GENERIC_SITE.test(a) && /(?: of |, )[A-Z]/.test(a) && a.length <= 64 && isLatin(a));
      if (!name) continue;
    }
    if (!isLatin(name) || name.length > 64 || /^Q\d+$/.test(name) || ADMIN_AREA.test(name) || /^[a-z]/.test(name)) continue;
    // Not a country's own name ("Australia"), Vatican City aside.
    if (SITE_EXCLUDE.includes(name) || (todayKeys.has(key(name)) && name !== 'Vatican City')) continue;
    let ccs = uniq(String(r.ccs || '').split(' ').filter((cc) => countryBy2.has(cc)));
    // Corrections by hand (history-extras.mjs), by name or "name@country".
    const fix = EXTRA_SITE_FIXES[`${name}@${ccs[0] || ''}`] || EXTRA_SITE_FIXES[name] || {};
    if (fix.ccs) ccs = fix.ccs.split(' ');
    if (!ccs.length && listed(ancientCountry, name, [])) ccs = [ancientCountry.get(name)];
    const p = pointOf(r.coord);
    let conts = uniq(ccs.flatMap((cc) => (p ? cityContinents(countryConts, cc, p.lat, p.lon) : countryBy2.get(cc)?.continents || [])));
    if (!conts.length) conts = contsOfPoint(p);
    // French Polynesia is not in Europe, whatever its country.
    if (pacific(p) && !conts.includes('OC')) conts = ['OC'];
    const short = siteShortNames(name);
    // Short names hidden in its other names ("Historic Fortified City of
    // Carcassonne"), and the place it stands in: accepted, not merged on.
    const typed = uniq([
      ...alts.filter((a) => SITE_PREFIX.test(a) || /, [A-Z]/.test(a)).flatMap(siteShortNames),
      ...[name, ...alts].flatMap((n) => placeNames(n, ccs)),
    ]).filter((f) => f.length >= 4 && f !== name && !short.includes(f) && !todayKeys.has(key(f)));
    // A listing named after its town is typed as the town is: "Historic
    // Centre of Brugge" is Bruges, "Medina of Marrakech" Marrakesh.
    for (const n of [...short, ...typed]) {
      for (const cc of ccs) {
        const town = cityLabels.get(`${FOLD[cc] || cc}:${key(n)}`);
        if (town) for (const t of town) if (t !== name && !typed.includes(t) && !short.includes(t)) typed.push(t);
      }
    }
    // A town people live in today, under its own name or a listing of its old
    // centre ("Historic Centre of Florence"). Not "Maya Ruins of Tulum".
    const ruins = /\b(?:Ruins?|Archaeological|Ancient|Necropolis|Temple|Amphitheatre|Pyramids?)\b/i.test(name);
    const living = [name, ...(ruins ? [] : short)].some((n) => (ccs.length ? ccs : ['*']).some((cc) => bigCity.has(`${FOLD[cc] || cc}:${key(n)}`)));
    const desc = r.desc || '';
    const tags = new Set([...given, ...String(fix.tags || '').split(' ').filter(Boolean)]);
    if (ANCIENT_TEXT.test(desc) && !NOT_ANCIENT_TEXT.test(desc)) tags.add('ancient');
    // Built or founded before 500 AD (the Aqueduct of Segovia, the Great Wall):
    // ancient, unless it is a living town.
    const built = builtIn.get(r.s);
    if (built != null && built < 500 && !living && !NOT_ANCIENT_TEXT.test(desc)) tags.add('ancient');
    const too = listed(ancientToo, name, ccs);
    if (too) tags.add('ancient');
    if (listed(notAncient, name, ccs)) tags.delete('ancient');
    const aliases = uniq([...(SITE_SHORT_NAMES[name] || []), ...(EXTRA_SITE_ALIASES[name] || []), ...(fix.aliases || []), ...(extraSiteNames.get(r.s) || []), ...short, ...typed,
      ...alts].filter((a) => a && okAlias(a, name) && !GENERIC_SITE.test(a)));
    sites.set(r.s, { qs: [r.s], name, aliases, short, tags, ccs, conts, sl: +r.sl, living: living && !too, desc: desc && !BARE_TYPE.test(desc) ? shortDesc(desc) : '', ancientText: ANCIENT_TEXT.test(desc) || /\bancient\b/.test(`${fix.tags || ''} ${extraSiteTags.get(r.s) || ''}`) });
  }
}
// One entry per place: a city's own entry and its World Heritage listing, or a
// listing whose short name is another entry's name in the same country
// ("Archaeological Site of Delphi" and Delphi), become one.
const sameCountry = (a, b) => (!a.ccs.length && !b.ccs.length) || a.ccs.some((cc) => b.ccs.includes(cc));
const byName = new Map();
for (const site of sites.values()) {
  const k = key(site.name);
  if (!byName.has(k)) byName.set(k, []);
  byName.get(k).push(site);
}
const gone = new Set();
const ordered = [...sites.values()].sort((a, b) => b.sl - a.sl);
for (const b of ordered) {
  if (gone.has(b)) continue;
  for (const k of [key(b.name), ...b.short.map(key)]) {
    const a = (byName.get(k) || []).find((x) => x !== b && !gone.has(x) && sameCountry(x, b));
    if (!a) continue;
    // The entry under the short (or better-known) name stays.
    const [keep, drop] = key(a.name) === k && key(b.name) !== k ? [a, b] : a.sl >= b.sl ? [a, b] : [b, a];
    for (const t of drop.tags) keep.tags.add(t);
    keep.aliases = uniq([...keep.aliases, drop.name, ...drop.aliases].filter((x) => key(x) !== key(keep.name)));
    keep.sl = Math.max(keep.sl, drop.sl);
    keep.qs.push(...drop.qs);
    keep.ancientText ||= drop.ancientText;
    if (!keep.desc) keep.desc = drop.desc;
    gone.add(drop);
    if (drop === b) break;
  }
}
if (unused.size) throw new Error(`tools/ancient-places.mjs: not in the download: ${[...unused].join('; ')}`);
// What people call an ancient city today: "York" for Eboracum. A big city's own
// fame counts too, or "Paris" would score as a rare find for Lutetia.
const cityFame = new Map();
for (const row of cities.rows) for (const label of [row[0], ...(row[1] ? row[1].split('|') : [])]) {
  const k = `${row[2]}:${key(label)}`;
  cityFame.set(k, Math.max(cityFame.get(k) || 0, row[7]));
}
for (const [at, names] of Object.entries(ANCIENT_TODAY)) {
  const [name, cc] = at.split('@');
  const site = (byName.get(key(name)) || []).find((s) => s.name === name && !gone.has(s) && s.tags.has('ancient') && (!cc || s.ccs.includes(cc)));
  if (!site) throw new Error(`tools/ancient-places.mjs: no ancient site called ${at}`);
  site.aliases = uniq([...names, ...site.aliases]);
  site.floor = Math.max(...names.flatMap((n) => site.ccs.map((c) => (cityFame.get(`${FOLD[c] || c}:${key(n)}`) || 0) - 35)));
}
const siteRows = [...sites.values()].filter((s) => !gone.has(s)).map((s) => {
  // Living cities that Wikidata also files as ancient sites (Cairo, Calais):
  // still accepted, but ranked as if far less known, so ruins lead the lists.
  // Less so when the entry itself is about the ancient city (Tyre, Byblos).
  const penalty = s.living && s.tags.has('ancient') ? (s.ancientText ? 15 : 35) : 0;
  const fame = Math.max(1, fameOf(s.sl) - penalty, s.floor || 0);
  const where = s.ccs.slice(0, 2).map((cc) => countryBy2.get(cc)?.name).filter(Boolean).join(', ');
  const fallback = s.tags.has('ancient') ? `ancient site${where ? ` in ${where}` : ''}` : `World Heritage Site${where ? ` in ${where}` : ''}`;
  return Object.assign([s.name, s.aliases.slice(0, 12).join('|'), [...s.tags].sort().join(' '), s.ccs.join(' '), s.conts.join(' '), fame, s.desc || fallback], { qs: s.qs });
});

// ------------------------------------------------------------- country tags
const countryTags = {};
for (const [tag, codes] of Object.entries(COUNTRY_TAGS)) {
  for (const a3 of codes) {
    if (!countryBy3.has(a3)) throw new Error(`unknown country ${a3} in ${tag}`);
    (countryTags[a3] ||= []).push(tag);
  }
}

// ---------------------------------------------------------------- city tags
const cityKeys = new Map(); // `${cc}:${key}` -> [row]
for (const row of cities.rows) {
  const [name, al, cc] = row;
  for (const label of [name, ...(al ? al.split('|') : [])]) {
    const k = `${cc}:${key(label)}`;
    if (!cityKeys.has(k)) cityKeys.set(k, []);
    cityKeys.get(k).push(row);
  }
}
const findCity = (name, from) => {
  const cc = FOLD[from] || from;
  const rows = cityKeys.get(`${cc}:${key(name)}`) || cityKeys.get(`${cc}:${key(name.replace(/^St\.? /, 'Saint '))}`);
  return rows ? rows.slice().sort((a, b) => b[4] - a[4])[0] : null;
};
const cityTagMap = new Map();
const tagCity = (name, cc, tag) => {
  const row = findCity(name, cc);
  if (!row) return false;
  const k = `${row[2]}:${row[0]}`;
  if (!cityTagMap.has(k)) cityTagMap.set(k, new Set());
  cityTagMap.get(k).add(tag);
  return true;
};
const missing = [];
for (const [n, cc] of OLYMPICS_SUMMER) if (!tagCity(n, cc, 'olysummer')) missing.push(`${n} (${cc})`);
for (const [n, cc] of OLYMPICS_WINTER) if (!tagCity(n, cc, 'olywinter')) missing.push(`${n} (${cc})`);
if (missing.length) console.warn(`Olympic cities not found: ${missing.join(', ')}`);

// Former capitals: cities that used to be a country's capital and aren't one now.
let formerCount = 0;
for (const r of [...readRaw('former-capitals-'), ...FORMER_CAPITALS_EXTRA.map(([label, cc]) => ({ label, cc }))]) {
  const row = findCity(r.label, r.cc);
  if (!row || row[8] & 1) continue; // gone, or still a national capital
  if (tagCity(row[0], row[2], 'formercap')) formerCount++;
}
const cityTags = [...cityTagMap].map(([k, tags]) => {
  const i = k.indexOf(':');
  return [k.slice(i + 1), k.slice(0, i), [...tags].sort().join(' ')];
});

// Everything also counts by its English article's title, unless that is
// another one's own name (Wikidata's "Neville Francis Fitzgerald Chamberlain",
// who thought up snooker, isn't who people mean by Neville Chamberlain).
const ownNames = (rows) => {
  const by = new Map();
  for (const row of rows) by.set(key(row[0]), [...(by.get(key(row[0])) || []), row]);
  return (name, row) => (by.get(key(name)) || []).filter((other) => other !== row);
};
const [person, state, site] = [people, states, siteRows].map(ownNames);
const titled = [
  // "Henry Addington, 1st Viscount Sidmouth" is Henry Addington. A surname
  // counts already where the person's own name has it.
  addTitles(rawDir, people, { more: (title, row) => {
    const bare = title.replace(/, .*$/, '');
    const own = key(row[0]);
    return [bare, ...personAliases(bare, row[2].split(' ')).filter((a) => / /.test(a) || !own.includes(key(a)))];
  }, skip: (name, row) => person(name, row).length }),
  addTitles(rawDir, states, { more: stateAliases, skip: (name, row) => todayKeys.has(key(name)) || state(name, row).length }),
  // "White City, Tel Aviv" is also the White City.
  addTitles(rawDir, siteRows, { more: (title) => [title.replace(/, [^,]+$/, '')], skip: (name, row) => todayKeys.has(key(name)) || GENERIC_SITE.test(name) || site(name, row).some((o) => !o[3] || !row[3] || o[3].split(' ').some((cc) => row[3].split(' ').includes(cc))) }),
];
console.log(`Names from article titles: ${titled[0]} for people, ${titled[1]} for states, ${titled[2]} for sites`);

const out = {
  note: 'Generated by tools/build-history.mjs from Wikidata (CC0) and hand-curated lists. Fame is from Wikipedia sitelink counts.',
  people: { cols: ['name', 'aliases', 'tags', 'born', 'died', 'fame', 'desc'], rows: people },
  states: { cols: ['name', 'aliases', 'tags', 'start', 'end', 'ccs', 'conts', 'fame', 'desc'], rows: states },
  sites: { cols: ['name', 'aliases', 'tags', 'ccs', 'conts', 'fame', 'desc'], rows: siteRows },
  countryTags,
  cityTags,
};
// First the countries: the corrections name them as the game has them.
foldHistory(out);
applyHistoryAudit(out);
fs.writeFileSync(path.join(dataDir, 'history.json'), JSON.stringify(out));
const size = fs.statSync(path.join(dataDir, 'history.json')).size;
console.log(`history.json: ${people.length} people, ${states.length} former states, ${siteRows.length} sites, ${Object.keys(countryTags).length} tagged countries, ${cityTags.length} tagged cities (${formerCount} former capitals), ${(size / 1e6).toFixed(2)} MB`);
