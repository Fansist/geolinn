#!/usr/bin/env node
// Builds data/history.json from the raw Wikidata downloads (tools/fetch-history.mjs)
// and the hand-curated lists in tools/history-lists.mjs.
//   node tools/build-history.mjs --raw path/to/raw-history [--data data]
//
// Fame comes from how many Wikipedia (and sister) sites have a page on each
// entry, on a log scale: 1 page is fame 0, 350 pages is fame 100.

import fs from 'node:fs';
import path from 'node:path';
import { key } from '../js/text.js';
import { cityContinents } from '../js/engine.js';
import { COUNTRY_TAGS, NICKNAMES, OLYMPICS_SUMMER, OLYMPICS_WINTER, ROLE_TEXT, SITE_EXCLUDE, SITE_SHORT_NAMES } from './history-lists.mjs';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const rawDir = arg('--raw');
const dataDir = arg('--data') || path.join(root, 'data');
if (!rawDir) {
  console.error('usage: node tools/build-history.mjs --raw <folder>');
  process.exit(1);
}
const readRaw = (prefix) => fs.readdirSync(rawDir).filter((f) => f.startsWith(prefix) && f.endsWith('.json')).sort()
  .flatMap((f) => JSON.parse(fs.readFileSync(path.join(rawDir, f), 'utf8')));
const readData = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));

const countries = readData('countries.json');
const cities = readData('cities.json');
const countryBy2 = new Map(countries.map((c) => [c.a2, c]));
const countryBy3 = new Map(countries.map((c) => [c.a3, c]));
const countryConts = new Map(countries.map((c) => [c.a2, c.continents]));

// ----------------------------------------------------------------- helpers
const LATIN = /^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]+$/u;
const isLatin = (s) => LATIN.test(s) && /[A-Za-z]/.test(s);
const tidy = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const uniq = (list) => [...new Set(list)];
const fameOf = (links) => Math.max(1, Math.min(110, Math.round((100 * Math.log10(Math.max(1, +links))) / Math.log10(350))));
const yearOf = (iso) => {
  if (!iso) return null;
  const m = /^(-?)0*(\d+)-/.exec(iso);
  return m ? (m[1] ? -Number(m[2]) : Number(m[2])) : null;
};
const fmtYear = (y) => (y == null ? '?' : y < 0 ? `${-y} BC` : String(y));
const span = (a, b) => (a == null && b == null ? '' : `${fmtYear(a)}–${b == null ? '' : fmtYear(b)}`);
const shortDesc = (d, max = 72) => {
  d = tidy(d).replace(/\.$/, '');
  if (d.length <= max) return d;
  const cut = d.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 30 ? cut.lastIndexOf(' ') : max)}…`;
};
// Initials ("J. Barry", "CH Dörrien") and library abbreviations ("Doerr."), dropped
// for lesser-known people only: "John F. Kennedy" and "JFK" stay.
const INITIALS = /\b[A-Z]\.|^[A-Z]{2,3}\s|\b(?!(?:Jr|Sr|St)\.)\p{L}{2,6}\.(?:\s|$)/u;
const okAlias = (a, name) => a && a !== name && isLatin(a) && a.length <= 48 && !/^Q\d+$/.test(a) && /[a-z]/i.test(a);

const CONTINENT_QS = {
  Q46: ['EU'], Q48: ['AS'], Q15: ['AF'], Q49: ['NA'], Q18: ['SA'], Q538: ['OC'], Q55643: ['OC'], Q3960: ['OC'],
  Q51: ['AN'], Q27611: ['NA'], Q5401: ['EU', 'AS'], Q828: ['NA', 'SA'], Q27449: ['AF'],
};
const contsOfCountries = (ccs) => uniq(ccs.flatMap((cc) => countryBy2.get(cc)?.continents || []));
const pointOf = (wkt) => {
  const m = /Point\(([-\d.eE]+) ([-\d.eE]+)\)/.exec(wkt || '');
  return m ? { lon: +m[1], lat: +m[2] } : null;
};
function contsOfPoint(p) {
  if (!p) return [];
  const { lat, lon } = p;
  if (lat < -60) return ['AN'];
  // Oceania: Australia, New Guinea and the Pacific islands. Java, Bali,
  // Sulawesi, Timor and the Philippines stay in Asia.
  if ((lon > 131 && lat < 25) || (lon > 110 && lat < -11) || (lon < -125 && lat < 30)) return ['OC'];
  if (lon < -25) return lat > 12 || (lat > 7 && lon > -83) && lon < -77 ? ['NA'] : ['SA'];
  if (lat > 36 && lon < 27) return ['EU'];
  if (lat > 45 && lon < 60) return ['EU'];
  if (lon < 33 && lat < 36) return ['AF'];
  if (lon < 52 && lat < 12 && lon > 33) return ['AF'];
  return ['AS'];
}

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
// is a painter and Leonardo a composer. Keep those roles only when the person's
// own one-line description says so.
const OCCUPATION_TEXT = {
  explorer: /explor|navigat|voyag|conquistador|astronaut|cosmonaut|mountaineer|travell?er|circumnavig|seafar|sailor|admiral|polar|aviat|missionary|sea captain|privateer|pirate|cartograph/i,
  composer: /compos|music|songwriter|organist|pianist|violinist|cellist|conductor|kapellmeister|lutenist|harpsichord|cantor|opera/i,
  painter: /paint|artist|illustrat|draughts|drafts|printmaker|engraver|miniaturist|watercolo|portrait|muralist|fresco/i,
  philosopher: /philosoph|theolog|thinker|sage|logician|ethicist|metaphysic|scholastic|confucian|stoic/i,
  inventor: /invent|engineer|polymath|mechanic|industrialist|scientist|physicist|chemist|designer|innovator|entrepreneur|pioneer|aviat|manufacturer|mathematician|clockmaker|gunsmith|astronomer/i,
};
// Known for it, though their one-line description doesn't say so.
const ROLE_ANYWAY = { 'Leonardo da Vinci': ['painter', 'inventor'] };
// Famous for something else, so rarely given for this role.
const ROLE_MINOR = {
  'Johann Wolfgang von Goethe': ['painter'], 'Jean-Jacques Rousseau': ['composer'], 'Yuri Gagarin': ['explorer'],
  'Albert Einstein': ['inventor'], 'Winston Churchill': ['nobellit', 'painter'],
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
const roles = new Map();
for (const f of fs.readdirSync(rawDir).filter((f) => /^people-(?!details)/.test(f))) {
  const group = f.replace(/^people-|\.json$/g, '');
  for (const r of JSON.parse(fs.readFileSync(path.join(rawDir, f), 'utf8'))) {
    const role = r.role || group;
    if (!roles.has(r.p)) roles.set(r.p, new Set());
    roles.get(r.p).add(role);
  }
}
const people = [];
const seenPeople = new Set();
for (const r of readRaw('people-details-')) {
  if (seenPeople.has(r.p) || !roles.has(r.p)) continue;
  seenPeople.add(r.p);
  const name = tidy(r.label);
  if (!isLatin(name) || name.length > 48 || /^Q\d+$/.test(name)) continue;
  const wikiDesc = tidy(r.desc);
  const tags = [...roles.get(r.p)].sort()
    .filter((t) => !OCCUPATION_TEXT[t] || !wikiDesc || OCCUPATION_TEXT[t].test(wikiDesc) || ROLE_ANYWAY[name]?.includes(t))
    // A trailing "-" marks a minor role: the person held it but isn't known for it.
    .map((t) => ((OFFICE_TEXT[t] && wikiDesc && !OFFICE_TEXT[t].test(wikiDesc)) || ROLE_MINOR[name]?.includes(t) ? `${t}-` : t));
  if (!tags.length) continue;
  const born = yearOf(r.born);
  const died = yearOf(r.died);
  const years = span(born, died);
  let desc = r.desc ? shortDesc(r.desc) : ROLE_TEXT[tags[0].replace(/-$/, '')] || 'historical figure';
  if (years && !/\d{3}/.test(desc) && desc.length < 60) desc = `${desc} (${years})`;
  const fame = fameOf(r.sl);
  // Keep names people would type: no initials ("J. Barry", "CH Dörrien"), library
  // abbreviations ("Doerr.") or spellings that only differ by accents or case.
  const seenKeys = new Set([key(name)]);
  const aliases = [];
  for (const a of [...(NICKNAMES[name] || []), ...personAliases(name, tags), ...String(r.alts || '').split('|').map(tidy)]) {
    if (!okAlias(a, name) || (fame < 60 && INITIALS.test(a)) || /\(/.test(a)) continue;
    const k = key(a);
    if (seenKeys.has(k)) continue;
    seenKeys.add(k);
    aliases.push(a);
  }
  people.push([name, aliases.slice(0, fame >= 60 ? 12 : 5).join('|'), tags.join(' '), born, died, fame, shortDesc(desc, 60)]);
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
  return out;
}
const empireClasses = new Set(readRaw('empire-classes').map((r) => r.t));
// Names of countries that exist today: "Russia" must not count as a lost country.
const todayKeys = new Set(countries.flatMap((c) => [c.name, ...(c.aliases || [])]).map(key));
const CITYLIKE = /\b(city|commune|town|capital|municipality|region|province|district|period|village|county)\b/i;
const states = [];
const seenStates = new Set();
for (const r of readRaw('states-details-')) {
  if (seenStates.has(r.s)) continue;
  seenStates.add(r.s);
  const name = tidy(r.label);
  if (!isLatin(name) || name.length > 60 || /^Q\d+$/.test(name) || todayKeys.has(key(name))) continue;
  // Wikidata calls Hamburg and Venice "historical countries" too. Without an end
  // date, keep only entries whose description says they are gone.
  if (!r.end && (!/\b(former|historical|historic|ancient|defunct|medieval)\b/i.test(r.desc || '') || CITYLIKE.test(r.desc || ''))) continue;
  const today = uniq(String(r.today || '').split(' ').filter((cc) => countryBy2.has(cc)));
  const ccs = today.length ? today : r.capcc && countryBy2.has(r.capcc) ? [r.capcc] : [];
  const at = pointOf(r.coord);
  let conts = uniq([...String(r.conts || '').split(' ').flatMap((q) => CONTINENT_QS[q] || []), ...contsOfCountries(ccs)]);
  // Wikidata files some Asian states under "Insular Oceania" (Taiwan under the Qing):
  // keep Oceania only where the place or its country today really is there.
  if (at && conts.includes('OC') && !contsOfCountries(ccs).includes('OC') && !contsOfPoint(at).includes('OC')) conts = conts.filter((c) => c !== 'OC');
  if (!conts.length) conts = contsOfPoint(at);
  const start = yearOf(r.start);
  const end = yearOf(r.end);
  const years = span(start, end);
  let desc = r.desc ? shortDesc(r.desc) : 'former country';
  if (years && !/\d{3}/.test(desc) && desc.length < 60) desc = `${desc} (${years})`;
  const tags = [];
  if (String(r.types || '').split(' ').some((t) => empireClasses.has(t)) || /\b(Empire|Caliphate|Khaganate)\b/.test(name)) tags.push('empire');
  const aliases = uniq([...String(r.alts || '').split('|').map(tidy), ...stateAliases(name)]
    .filter((a) => okAlias(a, name) && !todayKeys.has(key(a)))).slice(0, 12);
  states.push([name, aliases.join('|'), tags.join(' '), start, end, ccs.join(' '), conts.join(' '), fameOf(r.sl), desc]);
}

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
const ADMIN_AREA = /\b(Prefecture|Oblast|Governorate|Voivodeship|Okrug)\b|\b(Region|Province|District|Department|County|Municipality)$/;
const pacific = (p) => p && (p.lon < -125 || p.lon > 165) && p.lat < 50 && p.lat > -60;
// A World Heritage Site that Wikidata doesn't file as archaeological but
// describes as ancient (the Acropolis, the Parthenon, the Pantheon) is one.
const NOT_ANCIENT_TEXT = /\b(national park|memorial)\b/i;
const ANCIENT_TEXT = /\b(ancient|archaeological|ruins?|prehistoric|neolithic|bronze age|iron age|hellenistic|etruscan|acropolis|BCE)\b|\bRoman\b(?![- ]Catholic)/i;
const sites = new Map();
for (const [prefix, tag] of [['ancient-details-', 'ancient'], ['heritage-details-', 'whs'], ['heritagex-details-', 'whs']]) {
  for (const r of readRaw(prefix)) {
    const cur = sites.get(r.s);
    if (cur) {
      cur.tags.add(tag);
      continue;
    }
    const name = tidy(r.label);
    if (!isLatin(name) || name.length > 64 || /^Q\d+$/.test(name) || ADMIN_AREA.test(name) || /^[a-z]/.test(name)) continue;
    // Not a country's own name ("Australia"), Vatican City aside.
    if (SITE_EXCLUDE.includes(name) || (todayKeys.has(key(name)) && name !== 'Vatican City')) continue;
    const ccs = uniq(String(r.ccs || '').split(' ').filter((cc) => countryBy2.has(cc)));
    const p = pointOf(r.coord);
    let conts = uniq(ccs.flatMap((cc) => (p ? cityContinents(countryConts, cc, p.lat, p.lon) : countryBy2.get(cc)?.continents || [])));
    if (!conts.length) conts = contsOfPoint(p);
    // French Polynesia is not in Europe, whatever its country.
    if (pacific(p) && !conts.includes('OC')) conts = ['OC'];
    const living = (ccs.length ? ccs : ['*']).some((cc) => bigCity.has(`${cc}:${key(name)}`)) || todayKeys.has(key(name));
    const fame = Math.max(1, fameOf(r.sl) - (living ? 35 : 0));
    const aliases = uniq([...(SITE_SHORT_NAMES[name] || []), ...String(r.alts || '').split('|').map(tidy), name.replace(/ \([^)]*\)$/, '')]
      .filter((a) => a && okAlias(a, name))).slice(0, 10);
    const tags = new Set([tag]);
    if (ANCIENT_TEXT.test(r.desc || '') && !NOT_ANCIENT_TEXT.test(r.desc || '')) tags.add('ancient');
    sites.set(r.s, { name, aliases, tags, ccs, conts, fame, desc: r.desc ? shortDesc(r.desc) : '' });
  }
}
const siteRows = [...sites.values()].map((s) => {
  const where = s.ccs.slice(0, 2).map((cc) => countryBy2.get(cc)?.name).filter(Boolean).join(', ');
  const fallback = s.tags.has('ancient') ? `ancient site${where ? ` in ${where}` : ''}` : `World Heritage Site${where ? ` in ${where}` : ''}`;
  return [s.name, s.aliases.join('|'), [...s.tags].sort().join(' '), s.ccs.join(' '), s.conts.join(' '), s.fame, s.desc || fallback];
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
const findCity = (name, cc) => {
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
for (const r of readRaw('former-capitals-')) {
  const row = findCity(r.label, r.cc);
  if (!row || row[8] & 1) continue; // gone, or still a national capital
  if (tagCity(row[0], row[2], 'formercap')) formerCount++;
}
const cityTags = [...cityTagMap].map(([k, tags]) => {
  const i = k.indexOf(':');
  return [k.slice(i + 1), k.slice(0, i), [...tags].sort().join(' ')];
});

const out = {
  note: 'Generated by tools/build-history.mjs from Wikidata (CC0) and hand-curated lists. Fame is from Wikipedia sitelink counts.',
  people: { cols: ['name', 'aliases', 'tags', 'born', 'died', 'fame', 'desc'], rows: people },
  states: { cols: ['name', 'aliases', 'tags', 'start', 'end', 'ccs', 'conts', 'fame', 'desc'], rows: states },
  sites: { cols: ['name', 'aliases', 'tags', 'ccs', 'conts', 'fame', 'desc'], rows: siteRows },
  countryTags,
  cityTags,
};
fs.writeFileSync(path.join(dataDir, 'history.json'), JSON.stringify(out));
const size = fs.statSync(path.join(dataDir, 'history.json')).size;
console.log(`history.json: ${people.length} people, ${states.length} former states, ${siteRows.length} sites, ${Object.keys(countryTags).length} tagged countries, ${cityTags.length} tagged cities (${formerCount} former capitals), ${(size / 1e6).toFixed(2)} MB`);
