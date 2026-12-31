// Writes the names of the game's answers in each of its other languages, from
// what tools/fetch-names.mjs downloaded:
//
//   node tools/build-names.mjs --names <cache folder>
//
// One file per language and data file, lang/<code>-names-<file>.json, loaded
// with that data file when the game is in that language. Each entry is
// [name to show, other names...], by country code (countries), state code
// (states) or row number (the rest). An empty first name means the English
// name is shown. `rows` and `check` say which version of the data file the rows
// belong to: run this again whenever a data file changes.

import fs from 'node:fs';
import path from 'node:path';
import { key, normalize } from '../js/text.js';
import { namesCheck } from '../js/local-names.js';
import { rowsOf } from '../js/columns.js';
import { EVERYDAY_STATES, STATE_NAMES } from './i18n/state-names.mjs';
import { EVENT_NAMES, EVERYDAY_NAMES } from './i18n/event-names.mjs';

const LANGS = ['es', 'pt', 'fr', 'de', 'id', 'ru', 'el', 'hi', 'he'];
const SCRIPT = {
  ru: /[\u0400-\u04ff]/,
  el: /[\u0370-\u03ff\u1f00-\u1fff]/,
  hi: /[\u0900-\u097f]/,
  he: /[\u05d0-\u05ea]/,
};
const OTHER_SCRIPTS = /[\u0370-\u03ff\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u0900-\u097f\u3000-\u9fff\uac00-\ud7af]/;
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const cacheDir = arg('--names');
if (!cacheDir) {
  console.error('usage: node tools/build-names.mjs --names <folder>');
  process.exit(1);
}
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const readJSON = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const data = (f) => readJSON(path.join(root, 'data', `${f}.json`));
const ids = readJSON(path.join(cacheDir, 'ids.json'));
const names = readJSON(path.join(cacheDir, 'names.json'));
// Wikipedia article titles (tools/fetch-names.mjs), if downloaded.
const titlesFile = path.join(cacheDir, 'titles.json');
const titles = fs.existsSync(titlesFile) ? readJSON(titlesFile) : {};
// Countries are shown by their usual short name (CLDR: "Chine", not "République
// populaire de Chine"); Portuguese in Brazil's spelling, as the menus are.
const CLDR_LOCALE = { pt: 'pt-BR' };
const PREFER_LABEL = { CI: ['es', 'de', 'id'], US: ['ru', 'el', 'hi'], NL: ['el'], CD: ['de'], CG: ['de'] };
function countryName(a2, lang) {
  if (!a2) return '';
  try {
    const n = new Intl.DisplayNames([CLDR_LOCALE[lang] || lang], { type: 'region', fallback: 'none' }).of(a2) || '';
    // Qualified names ("Congo - Kinshasa", "RAE de Hong Kong (China)", "о-ва Кайман")
    // read badly as answers; there the usual label is better.
    if (/[(),.–]| - |RAE|SAR|САР|ΕΔΠ|DAK|Sonderverwaltung|Kinshasa|Brazzaville|Киншаса|Браззавиль|Darussalam|\bо-в/.test(n)) return '';
    // Where players use another name than the standard one (Costa de Marfil, США).
    if (PREFER_LABEL[a2]?.includes(lang)) return '';
    return n;
  } catch {
    return '';
  }
}

// The rows of each data file: [code or row number, English name, English aliases, kind].
const countries = data('countries');
const states = data('states');
const history = data('history');
const split = (al) => (al ? al.split('|').filter(Boolean) : []);
// From this fame on, a past state keeps its other names (RULES.paststate).
const KNOWN_STATE = 64;
const FILES = {
  countries: { countries: countries.map((c) => [c.a3, c.name, c.aliases, 'country', c.a2]) },
  states: { states: states.map((s) => [s.code, s.name, s.aliases, 'state']) },
  physical: { physical: rowsOf(data('physical')).map((r, i) => [i, r[0], split(r[1]), 'physical']) },
  cities: { cities: rowsOf(data('cities')).map((r, i) => [i, r[0], split(r[1]), 'city']) },
  history: {
    people: history.people.rows.map((r, i) => [i, r[0], split(r[1]), 'person']),
    pastcountries: history.states.rows.map((r, i) => [i, r[0], split(r[1]), r[7] >= KNOWN_STATE ? 'paststate' : 'history']),
    sites: history.sites.rows.map((r, i) => [i, r[0], split(r[1]), 'history']),
  },
  events: { events: data('events').rows.map((r, i) => [i, r[0], split(r[1]), 'event']) },
};
// How many other names to keep (in Latin-script languages / in the others), and
// whether they must share a word with a main name. Countries, states and nature
// keep theirs: "Эверест" is the Russian for Everest though Wikidata calls it
// "Джомолунгма". People in Latin-script languages keep none: their names barely
// change (Napoleón), typo matching covers the rest, and other names there are
// often vandalism.
const RULES = {
  country: { max: [6, 6], shared: false },
  state: { max: [3, 3], shared: false },
  physical: { max: [3, 3], shared: false },
  city: { max: [2, 3], shared: true },
  person: { max: [0, 2], shared: true },
  history: { max: [1, 2], shared: true },
  // The well-known ones: "Советский Союз" is what people call the "СССР", "Allemagne de l'Est" the RDA.
  paststate: { max: [6, 6], shared: false },
  event: { max: [1, 1], shared: true },
};

// Names that are wrong on Wikidata, by English name: these replace what it says.
const NAME_FIXES = {
  he: { 'Polish-Lithuanian-Teutonic War': ['המלחמה הפולנית-ליטאית-טווטונית'] }, // was "The Teutonic Order"
  ru: { 'Chu–Han Contention': ['Война Чу и Хань'] }, // was "Chu"
  id: { 'German occupation of Albania': ['Pendudukan Jerman di Albania'] }, // was "Kingdom of Albania"
};

// Names a country of today also goes by, that are the past state's all the same
// (FORMER_NAMES in tools/history-extras.mjs has the English ones).
const OLD_NAMES = new Set(['Grande-Bretagne', 'Ceylan', 'Корея', 'Персия', 'Голландия', 'Абиссиния', 'חבש']);

// Names of a site that don't say which: "Altstadt" is what Germans call the Old
// Town of Edinburgh, but only there. The fuller name is used, or the English one.
const BARE_NAMES = new Set(['Altstadt', 'Innenstadt', 'Amphitheater', 'Agora', 'Römisches Theater', 'Teatro Romano', 'Ciudad Vieja', 'Casco antiguo', 'Centro histórico',
  'Medina', 'Médina', 'Cidade Velha', 'Cidade Antiga', 'Vieille ville', 'Centre historique', 'Kota Lama', 'Kota Tua', 'Старый город', 'Исторический центр', 'Римский театр',
  'Римский мост', 'Медина', 'Παλιά Πόλη', 'Αγορά', 'העיר העתיקה'].map((n) => normalize(n)));

// "Burlington (Vermont)" is Burlington; Hebrew abbreviations keep their
// gershayim (ארה"ב as ארה״ב), which names can't otherwise contain.
const tidy = (s) => String(s || '')
  .replace(/\s*\([^()]*\)\s*$/, '')
  .replace(/([\u05d0-\u05ea])"(?=[\u05d0-\u05ea])/g, '$1\u05f4')
  .replace(/\s+/g, ' ')
  .trim();
function usable(name, lang) {
  if (!name || name.length > 60 || /[(),/;:[\]{}"«»?!]|^\d+$/.test(name)) return false;
  if (SCRIPT[lang]) return SCRIPT[lang].test(name);
  return /[A-Za-zÀ-ɏ]/.test(name) && !OTHER_SCRIPTS.test(name);
}
const words = (s) => normalize(s).split(' ').filter((w) => w.length >= 3);

const isCountry = new Set(countries.filter((c) => c.kind === 'country').map((c) => c.a3));

let total = 0;
for (const lang of LANGS) {
  // What today's countries are called here: no name for a past state, which
  // "Венгрия" would otherwise make a country that no longer exists. Their
  // other names ("Российская Федерация") can't be another name for one either,
  // but the name it goes by ("Zaïre", "Ceylan") stays.
  const today = new Set();
  const alsoToday = new Set();
  const isToday = (n) => today.has(key(tidy(n)));
  for (const [file, groups] of Object.entries(FILES)) {
    const out = {};
    for (const [group, rows] of Object.entries(groups)) {
      const map = {};
      for (const [id, english, aliases, kind, a2] of rows) {
        const q = ids[group]?.[id];
        const fixed = NAME_FIXES[lang]?.[english] || (kind === 'event' && EVENT_NAMES[english]?.[lang]);
        const known = fixed || (q && names[q]?.[lang]) || [];
        const past = group === 'pastcountries';
        const added = past && STATE_NAMES[english]?.[lang];
        const labels = added ? [added, ...known] : known;
        const article = fixed ? '' : tidy(q && titles[q]?.[lang]);
        const title = past && isToday(article) ? '' : article;
        const cldr = kind === 'country' ? countryName(a2, lang) : '';
        // The name to show first: a country's short name; a person's article
        // title ("Donald Trump", where the label is "Presidente Trump"); else the label.
        const first = cldr || (kind === 'person' && usable(title, lang) ? title : past ? labels.find((n) => !isToday(n)) : labels[0]);
        const list = [first || title || '', ...labels, title];
        const everyday = (kind === 'event' ? EVERYDAY_NAMES : past ? EVERYDAY_STATES : {})[english]?.[lang] || [];
        if (!list.some(Boolean) && !everyday.length) continue;
        const rule = RULES[kind];
        const max = rule.max[SCRIPT[lang] ? 1 : 0];
        const englishKeys = new Set([english, ...aliases].map(key));
        const mainWords = new Set([english, list[0], ...aliases].flatMap(words));
        const seen = new Set(englishKeys);
        let shown = '';
        const label = tidy(list[0]);
        // Shown whenever it is written differently from the English name, even if
        // it matches an English alias or differs only in accents (Alemania, París).
        if (usable(label, lang) && label !== english) {
          shown = label;
          seen.add(key(label));
        }
        const more = [];
        let left = fixed ? Infinity : max;
        for (const raw of list.slice(1)) {
          const n = tidy(raw);
          const k = key(n);
          if (!usable(n, lang) || !k || seen.has(k)) continue;
          // Names written by hand all count; Wikidata's lists hold odd ones.
          if (left <= 0 || (!fixed && rule.shared && !words(n).some((w) => mainWords.has(w)))) continue;
          left--;
          seen.add(k);
          if (!past || !(isToday(n) || (raw !== labels[0] && alsoToday.has(k) && !OLD_NAMES.has(n)))) more.push(n);
        }
        // The article title is a name people know: kept whatever the limits.
        const t = tidy(title);
        if (usable(t, lang) && !seen.has(key(t)) && t !== english) {
          seen.add(key(t));
          more.push(t);
        }
        for (const n of everyday) {
          if (seen.has(key(n))) continue;
          seen.add(key(n));
          more.push(n);
        }
        if (group === 'sites' && words(english).length > 1 && BARE_NAMES.has(normalize(shown))) {
          const fuller = more.findIndex((n) => normalize(n).split(' ').length > normalize(shown).split(' ').length);
          shown = fuller < 0 ? '' : more.splice(fuller, 1)[0];
        }
        if (shown || more.length) map[id] = [shown, ...more];
        if (kind === 'country' && isCountry.has(id)) {
          for (const n of [english, shown || english]) today.add(key(n));
          for (const n of more) alsoToday.add(key(n));
        }
      }
      out[group] = map;
    }
    out.rows = Object.fromEntries(Object.entries(groups).map(([g, rows]) => [g, rows.length]));
    out.check = namesCheck(Object.values(groups).flatMap((rows) => rows.map((r) => r[1])));
    const target = path.join(root, 'lang', `${lang}-names-${file}.json`);
    fs.writeFileSync(target, JSON.stringify(out));
    total += fs.statSync(target).size;
  }
  const sizes = Object.keys(FILES).map((f) => {
    const n = fs.statSync(path.join(root, 'lang', `${lang}-names-${f}.json`)).size;
    return `${f} ${(n / 1024).toFixed(0)}K`;
  });
  console.log(lang, sizes.join(', '));
}
console.log(`total ${(total / 1e6).toFixed(1)} MB`);
