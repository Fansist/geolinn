// Places Geolinn doesn't list as countries of their own, and the country
// their towns, sites and events count for instead.
//
// Each builder calls these on its output, and `node tools/fold-countries.mjs`
// applies them to the checked-in data files. Running it twice changes nothing.
import fs from 'node:fs';
import path from 'node:path';
import { packTable, rowsOf } from '../js/columns.js';

// By two-letter and three-letter code.
export const FOLD = { PS: 'IL' };
const FOLD3 = { PSE: 'ISR' };

const fold2 = (cc) => FOLD[cc] || cc;
const fold3 = (a3) => FOLD3[a3] || a3;
const unique = (list) => [...new Set(list)];
// "JO IL PS" -> "JO IL"
const foldList = (ccs) => unique((ccs || '').split(' ').filter(Boolean).map(fold2)).join(' ');
// Wikidata calls some of these places "in Palestine"; the game shows its own description instead.
const NAMES_FOLDED = /Palestin/;

export function foldCountries(countries) {
  const gone = new Set(Object.keys(FOLD3));
  const out = countries.filter((c) => !gone.has(c.a3));
  for (const c of out) {
    if (c.borders) c.borders = unique(c.borders.map(fold3)).filter((b) => b !== c.a3);
  }
  return out;
}

// cities.json, as rows: [name, aliases, country, admin1, population, lat, lon, fame, flags]
export function foldCities(cities) {
  for (const r of cities.rows) {
    if (!FOLD[r[2]]) continue;
    r[2] = fold2(r[2]);
    r[8] &= ~1; // not a national capital
  }
  return cities;
}

// physical.json, as rows: [name, aliases, type, countries, ...]
export function foldPhysical(physical) {
  for (const r of physical.rows) r[3] = foldList(r[3]);
  return physical;
}

function foldRows(table, describeAgain) {
  const ccs = table.cols.indexOf('ccs');
  const desc = table.cols.indexOf('desc');
  for (const r of table.rows) {
    const was = r[ccs] || '';
    r[ccs] = foldList(was);
    const moved = was.split(' ').some((cc) => FOLD[cc]);
    if (describeAgain && moved && desc >= 0 && NAMES_FOLDED.test(r[desc] || '')) r[desc] = '';
  }
}

// history.json: former states and sites have country lists; tables of
// country and city tags use three- and two-letter codes.
export function foldHistory(history) {
  foldRows(history.states, false);
  foldRows(history.sites, true);
  const tags = history.countryTags || {};
  for (const [from, to] of Object.entries(FOLD3)) {
    if (!tags[from]) continue;
    tags[to] = unique([...(tags[to] || []), ...tags[from]]);
    delete tags[from];
  }
  for (const row of history.cityTags || []) row[1] = fold2(row[1]);
  return history;
}

export function foldEvents(events) {
  foldRows(events, false);
  return events;
}

// world.json: one outline per country, with its centre and bounding box.
export function foldWorld(world) {
  for (const [from, to] of Object.entries(FOLD)) {
    if (!world.countries[from]) continue;
    world.countries[to] = `${world.countries[to] || ''}${world.countries[from]}`;
    const a = world.boxes[to];
    const b = world.boxes[from];
    if (a && b) world.boxes[to] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
    delete world.countries[from];
    delete world.centers[from];
    delete world.boxes[from];
  }
  return world;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'data');
  const edit = (file, fn) => {
    const f = path.join(dir, file);
    const before = fs.readFileSync(f, 'utf8');
    const after = JSON.stringify(fn(JSON.parse(before)));
    if (after !== before) fs.writeFileSync(f, after);
    console.log(`${file}: ${after === before ? 'unchanged' : 'updated'}`);
  };
  edit('countries.json', foldCountries);
  const byRow = (fn) => (table) => packTable(table.fields, fn({ rows: rowsOf(table) }).rows);
  edit('cities.json', byRow(foldCities));
  edit('physical.json', byRow(foldPhysical));
  edit('history.json', foldHistory);
  edit('events.json', foldEvents);
  edit('world.json', foldWorld);
}
