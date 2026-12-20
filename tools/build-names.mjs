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

// The rows of each data file: [code or row number, English name, English aliases, kind].
const countries = data('countries');
const states = data('states');
const history = data('history');
const split = (al) => (al ? al.split('|') : []);
const FILES = {
  countries: { countries: countries.map((c) => [c.a3, c.name, c.aliases, 'country']) },
  states: { states: states.map((s) => [s.code, s.name, s.aliases, 'state']) },
  physical: { physical: data('physical').rows.map((r, i) => [i, r[0], split(r[1]), 'physical']) },
  cities: { cities: data('cities').rows.map((r, i) => [i, r[0], split(r[1]), 'city']) },
  history: {
    people: history.people.rows.map((r, i) => [i, r[0], split(r[1]), 'person']),
    pastcountries: history.states.rows.map((r, i) => [i, r[0], split(r[1]), 'history']),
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
  event: { max: [1, 1], shared: true },
};

const tidy = (s) => String(s || '').replace(/\s+/g, ' ').trim();
function usable(name, lang) {
  if (!name || name.length > 60 || /[(),/;:[\]{}"«»?!]|^\d+$/.test(name)) return false;
  if (SCRIPT[lang]) return SCRIPT[lang].test(name);
  return /[A-Za-zÀ-ɏ]/.test(name) && !OTHER_SCRIPTS.test(name);
}
const words = (s) => normalize(s).split(' ').filter((w) => w.length >= 3);

let total = 0;
for (const lang of LANGS) {
  for (const [file, groups] of Object.entries(FILES)) {
    const out = {};
    for (const [group, rows] of Object.entries(groups)) {
      const map = {};
      for (const [id, english, aliases, kind] of rows) {
        const q = ids[group]?.[id];
        const list = q && names[q]?.[lang];
        if (!list?.length) continue;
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
        for (const raw of list.slice(1)) {
          const n = tidy(raw);
          const k = key(n);
          if (more.length >= max || !usable(n, lang) || !k || seen.has(k)) continue;
          if (rule.shared && !words(n).some((w) => mainWords.has(w))) continue;
          seen.add(k);
          more.push(n);
        }
        if (shown || more.length) map[id] = [shown, ...more];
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
