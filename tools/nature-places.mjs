// Natural features from Wikidata (tools/fetch-nature.mjs), tidied for the game:
// the kinds it uses, today's countries, continents, heights and how many
// Wikipedias cover each one. tools/build-data.mjs adds the well-known ones to
// the atlas; tools/build-gazetteer.mjs puts the rest in the lookup files.

import fs from 'node:fs';
import path from 'node:path';
import { FOLD } from './fold-countries.mjs';
import { loadCountryAt } from './country-at.mjs';

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const uniq = (list) => [...new Set(list)];
const nonEmpty = (list) => (list.length ? list : null);
export const LANGS = ['es', 'pt', 'fr', 'de', 'id', 'ru', 'el', 'hi', 'he'];

/** Wikidata classes that aren't what the game means by a kind. */
const NOT = {
  bay: /port\b|harbor(?! )|harbou?r museum|naval|marina|terminal|submarine|station|dockyard|shelter|quay|pier|landing|anchorage|Hong Kong|plant|unit$/i,
  island: /former|island country|archipelagic state|shoal|reef(?! island)|submerged|cattle mound|crannog|castle|airport|floating|construction|polder|energy|burial|mound/i,
  lake: /wadi|ria$|salt pan|evaporation|ab anbar|retention|former|paleolake|naumachia|excavated|drained|quarry|mill pond|inundation|sabkha|harbou?r/i,
  mountain: /^mons$|hometown|seamount|guyot|eruptive|fissure|Q\d|shintaisan|submarine|central uplift|sand volcano/i,
  range: /sill|undersea|mesa|tepui|highland|Q\d/i,
  river: /wadi|former|palaeochannel|watercourse in|class [AB]|Q\d/i,
  strait: /choke|empoldered|former|reef/i,
  plateau: /ice dome|oceanic|mesa|tepui|upland/i,
  peninsula: /headland|^cape$|Q\d/i,
  waterfall: /artificial|former|Q\d/i,
  desert: /pavement/i,
  sea: /^$/,
};
const NO_COUNTRY = new Set(['sea', 'strait', 'bay']); // may lie between countries
const VOLCANO = /volcan|stratovolcano|caldera|lava dome|tuya|cinder cone|maar/i;
/** Political entities Wikidata also files as islands, and imaginary places. */
const NOT_A_PLACE = /^(?:Netherlands Antilles|Caribbean Netherlands|Principality of Sealand|United States Minor Outlying Islands|Scattered Islands in the Indian Ocean|Coral Sea Islands|Ashmore and Cartier Islands|Wallis and Futuna|Saint Helena, Ascension and Tristan da Cunha|South Georgia and the South Sandwich Islands|Heard Island and McDonald Islands|Atlantis|Hyperborea|Malte)$/;
/**
 * Countries with parts the game counts as places of their own (Bermuda, Hong
 * Kong): whether a point may be in one. [lat, lat, lon, lon] of the home country;
 * for China and Finland, of the part to check instead.
 */
const HOME = {
  GB: [49, 61, -9, 2.5], FR: [41, 51.5, -5.5, 10], NL: [50, 54, 3, 7.5], US: [24, 72, -180, -66], DK: [54, 58, 8, 15.5],
  NO: [57, 72, 4, 32], AU: [-44, -10, 112, 154], NZ: [-48, -34, 166, 179],
};
const PARTS = { CN: [22, 22.7, 113.4, 114.6], FI: [59.6, 60.8, 19, 21.3] };
const within = ([a, b, c, d], lat, lon) => lat >= a && lat <= b && lon >= c && lon <= d;
const mayBeTerritory = (cc, lat, lon) => (HOME[cc] ? !within(HOME[cc], lat, lon) : PARTS[cc] ? within(PARTS[cc], lat, lon) : false);
/** Far-off parts that map data draws as the home country: [home, its own code, lat, lat, lon, lon]. */
const OUTLYING = [
  ['FR', 'GF', 2, 6, -55, -51], ['FR', 'GP', 15.7, 16.6, -62, -60.9], ['FR', 'MQ', 14.3, 15, -61.4, -60.7],
  ['FR', 'RE', -21.5, -20.7, 55, 56], ['FR', 'YT', -13.2, -12.5, 44.9, 45.4], ['FR', 'MF', 18, 18.2, -63.2, -62.9],
  ['NL', 'BQ', 12, 12.4, -68.5, -68.1], ['NL', 'BQ', 17.4, 17.7, -63.3, -62.9],
  ['AU', 'CC', -12.4, -11.7, 96.7, 97], ['AU', 'CX', -10.7, -10.3, 105.4, 105.8],
  ['NO', 'SJ', 74, 81.5, 9, 35], ['NO', 'SJ', 70.7, 71.3, -9.2, -7.8], ['NO', 'BV', -54.6, -54.2, 3.2, 3.6],
  ['NZ', 'TK', -9.6, -8.4, -172.7, -171],
];
const outlying = (cc, lat, lon) => OUTLYING.find(([home, , ...box]) => home === cc && within(box, lat, lon))?.[1];

/** Continents of a place. Lenient where people disagree (Hawaii, the Canaries, Socotra). */
export function continentsOf(contsOf, cc, lat, lon) {
  const usual = contsOf.get(cc) || [];
  if (lat == null) return usual;
  if (lat < -60) return ['AN'];
  if (cc === 'RU') return lon > 0 && lon < 60 ? ['EU'] : ['AS'];
  if (cc === 'TR') return lat > 40.6 && lon < 29.2 ? ['EU', 'AS'] : ['AS'];
  if (cc === 'KZ') return lon < 51.5 ? ['EU', 'AS'] : ['AS'];
  if (cc === 'EG') return lat > 27.7 && lon > (lat > 29.9 ? 32.4 : 32.55 + (29.9 - lat) * 0.8) ? ['AF', 'AS'] : ['AF']; // Sinai
  if (cc === 'US' && lat < 30 && (lon < -150 || lon > 140)) return ['OC', 'NA'];
  if (cc === 'ES' && lat < 36) return ['AF', 'EU'];
  if (cc === 'PT' && lat < 36 && lon < -12) return ['EU', 'AF'];
  if (cc === 'IT' && lat < 36) return ['EU', 'AF'];
  if (cc === 'GR' && lon > 26.5) return ['EU', 'AS'];
  if (cc === 'YE' && lon > 52) return ['AS', 'AF'];
  if (cc === 'ID' && lon > 125) return ['AS', 'OC'];
  if (cc === 'CL' && lon < -100) return ['OC', 'SA'];
  return usual;
}

/**
 * Every usable feature, best covered first: { q, kinds, name, aliases, local:
 * { lang: name }, ccs, conts, lat, lon, elev, volcano, sl }.
 */
export function loadNature(folder, { countries, borders }) {
  const contsOf = new Map(countries.map((c) => [c.a2, c.continents]));
  const known = (cc) => contsOf.has(cc);
  const countryAt = loadCountryAt(borders);
  // The ".en" files hold the features only one or two Wikipedias cover, the English one among them.
  const both = (name) => Object.assign({}, ...['', '.en'].map((x) => path.join(folder, `${name}${x}.json`)).filter((f) => fs.existsSync(f)).map(read));
  const classNames = both('classes');
  const heights = both('heights');
  const kindsOf = new Map();
  for (const f of fs.readdirSync(folder).filter((x) => /^ids-.*\.json$/.test(x))) {
    const kind = f.slice(4).replace(/(\.en)?\.json$/, '');
    for (const [q, [sl, classes]] of Object.entries(read(path.join(folder, f)))) {
      const names = classes.map((c) => classNames[c] || c);
      let good = names.filter((n) => !NOT[kind].test(n));
      // A hill is a mountain from 300 m up.
      if (kind === 'mountain' && good.every((n) => /hill|fell|outlier|inselberg|mesa/i.test(n)) && !(heights[q] >= 300)) good = [];
      if (!good.length) continue;
      const at = kindsOf.get(q) || { kinds: [], sl, volcano: false };
      at.kinds.push(kind);
      at.volcano ||= names.some((n) => VOLCANO.test(n));
      kindsOf.set(q, at);
    }
  }
  const out = [];
  const bare = (s) => String(s || '').replace(/\s*\([^)]*\)$/, '').replace(/[\t\n|]+/g, ' ').trim();
  for (const f of fs.readdirSync(folder).filter((x) => /^more-.*\.json$/.test(x))) {
    for (const [q, d] of Object.entries(read(path.join(folder, f)))) {
      const at = kindsOf.get(q);
      if (!at) continue;
      // Without an English name, the Latin-script name other languages use will do.
      const name = bare(d.n?.en || d.n?.de || d.n?.fr || d.n?.es);
      if (!name || name.length > 60 || !/\p{L}/u.test(name) || /^Q\d+$/.test(name) || NOT_A_PLACE.test(name)) continue;
      const [lat, lon] = d.at || [null, null];
      let ccs = uniq((d.cc || []).map((cc) => FOLD[cc] || cc).map((cc) => (lat != null && outlying(cc, lat, lon)) || cc)).filter(known);
      if (lat != null && (!ccs.length || (ccs.length === 1 && mayBeTerritory(ccs[0], lat, lon)))) {
        const there = countryAt(lon, lat);
        const cc = outlying(there, lat, lon) || FOLD[there] || there;
        if (cc && known(cc)) ccs = [cc];
      }
      const kinds = at.kinds.filter((kind) => ccs.length || NO_COUNTRY.has(kind));
      if (!kinds.length) continue;
      const local = {};
      for (const lang of LANGS) {
        const n = bare(d.n?.[lang]);
        if (n && n.length < 60) local[lang] = n;
      }
      out.push({
        q, kinds, name, local, ccs, lat, lon, sl: at.sl, volcano: at.volcano,
        aliases: (d.a || []).map(bare).filter((a) => a.length > 2 && a.length < 48 && !/\d{2}/.test(a)),
        conts: uniq((lat != null && ccs.length > 1 && nonEmpty(ccs.filter((cc) => !mayBeTerritory(cc, lat, lon)))) || ccs)
          .flatMap((cc) => continentsOf(contsOf, cc, lat, lon)).filter((c, i, all) => all.indexOf(c) === i),
        elev: kinds.includes('mountain') ? heights[q] || 0 : 0,
      });
    }
  }
  return out.sort((a, b) => b.sl - a.sl || Number(a.q.slice(1)) - Number(b.q.slice(1)));
}

/** How well known a feature is, from the number of Wikipedias covering it. */
export const fameFrom = (sl) => Math.round(Math.max(1, Math.min(30, 2 + 0.24 * sl)));
