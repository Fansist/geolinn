#!/usr/bin/env node
// Generates data/prompts.json: every prompt the game can ask, with its rule
// and how many valid answers the atlas has for it.
//   node tools/build-prompts.mjs [--data data]

import fs from 'node:fs';
import path from 'node:path';
import { buildAtlas, compileRule, answerGroups, CONTINENTS } from '../js/engine.js';
import { letters } from '../js/text.js';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const dataDir = process.argv.includes('--data') ? process.argv[process.argv.indexOf('--data') + 1] : path.join(root, 'data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));
const raw = { countries: read('countries.json'), states: read('states.json'), cities: read('cities.json'), physical: read('physical.json') };
const atlas = buildAtlas(raw);

const prompts = [];
function add(cat, family, id, text, rule, { hint = '', min = 8 } = {}) {
  prompts.push({ cat, family, id, text, hint, rule, min });
}
const slug = (s) => letters(s).slice(0, 24);
const CONT_LIST = ['EU', 'AS', 'AF', 'NA', 'SA', 'OC'];
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');
const U = (l) => l.toUpperCase();
const countries = raw.countries.filter((c) => c.kind === 'country');
const country = (a3) => countries.find((c) => c.a3 === a3);
const countryNameIn = (c) => (['USA', 'GBR', 'NLD', 'PHL', 'ARE', 'COD', 'CAF', 'DOM', 'GMB', 'BHS'].includes(c.a3) ? `the ${c.name}` : c.name);
const C = ['country'];
const CITY = ['city'];

// ------------------------------------------------------------- countries
add('countries', 'c-any', 'c-any', 'Name a country', { kinds: C }, { hint: 'Any independent country' });
for (const ct of CONT_LIST) add('countries', 'c-continent', `c-cont-${ct}`, `Name a country in ${CONTINENTS[ct]}`, { kinds: C, where: { continent: ct } });
const REGIONS = [
  ['Caribbean', 'the Caribbean', { subregion: 'Caribbean' }],
  ['CentralAmerica', 'Central America', { subregion: 'Central America' }],
  ['SEAsia', 'Southeast Asia', { subregion: 'South-Eastern Asia' }],
  ['EAsia', 'East Asia', { subregion: 'Eastern Asia' }],
  ['SAsia', 'South Asia', { subregion: 'Southern Asia' }],
  ['CAsia', 'Central Asia', { subregion: 'Central Asia' }],
  ['WAfrica', 'West Africa', { subregion: 'Western Africa' }],
  ['EAfrica', 'East Africa', { subregion: 'Eastern Africa' }],
  ['NAfrica', 'North Africa', { subregion: 'Northern Africa' }],
  ['MidEast', 'the Middle East', { in: 'BHR CYP EGY IRN IRQ ISR JOR KWT LBN OMN PSE QAT SAU SYR TUR ARE YEM'.split(' ') }],
];
for (const [id, name, where] of REGIONS) add('countries', 'c-region', `c-reg-${id}`, `Name a country in ${name}`, { kinds: C, where }, { min: 5 });
add('countries', 'c-region', 'c-reg-nordic', 'Name a Nordic country', { kinds: C, where: { in: ['DNK', 'FIN', 'ISL', 'NOR', 'SWE'] } }, { min: 5 });
for (const c of countries) {
  if (c.borders.length >= 4 && c.fame >= 72) {
    add('countries', 'c-borders', `c-border-${c.a3}`, `Name a country that borders ${countryNameIn(c)}`, { kinds: C, where: { borders: c.a3 } }, { hint: 'Land borders', min: 4 });
  }
}
add('countries', 'c-landlocked', 'c-landlocked', 'Name a landlocked country', { kinds: C, where: { landlocked: true } }, { hint: 'No coastline (the Caspian Sea counts as a lake)' });
for (const ct of ['EU', 'AS', 'AF']) {
  add('countries', 'c-landlocked', `c-landlocked-${ct}`, `Name a landlocked country in ${CONTINENTS[ct]}`, { kinds: C, where: { landlocked: true, continent: ct } }, { min: 5 });
}
add('countries', 'c-island', 'c-island', 'Name a country with no land borders', { kinds: C, where: { island: true } }, { hint: 'Island nations and the like' });
for (const l of LETTERS) add('countries', 'c-start', `c-start-${l}`, `Name a country starting with ${U(l)}`, { kinds: C, where: { start: l } }, { min: 6 });
for (const e of ['ia', 'stan', 'land', 'o', 'y', 'an']) {
  add('countries', 'c-end', `c-end-${e}`, `Name a country ending in "${e}"`, { kinds: C, where: { end: e } }, { min: 6 });
}
add('countries', 'c-spelling', 'c-words', 'Name a country with more than one word in its name', { kinds: C, where: { minWords: 2 } });
add('countries', 'c-spelling', 'c-short', 'Name a country with 5 letters or fewer', { kinds: C, where: { maxLetters: 5 } });
add('countries', 'c-spelling', 'c-double', 'Name a country with a double letter in its name', { kinds: C, where: { double: true } }, { hint: 'Like the "pp" in Philippines' });
add('countries', 'c-spelling', 'c-samefl', 'Name a country that starts and ends with the same letter', { kinds: C, where: { sameFirstLast: true } }, { min: 5 });
for (const lang of ['Spanish', 'French', 'English', 'Arabic', 'Portuguese', 'German', 'Russian']) {
  add('countries', 'c-language', `c-lang-${slug(lang)}`, `Name a country where ${lang} is an official language`, { kinds: C, where: { language: lang } }, { min: 4 });
}
add('countries', 'c-currency', 'c-cur-eur', 'Name a country that uses the euro', { kinds: C, where: { currency: ['EUR'] } }, { hint: 'Official currency, EU member or not' });
add('countries', 'c-currency', 'c-cur-usd', 'Name a country that uses the US dollar', { kinds: C, where: { currency: ['USD'] } }, { hint: 'As an official currency', min: 5 });
add('countries', 'c-currency', 'c-cur-cfa', 'Name a country that uses a CFA franc', { kinds: C, where: { currency: ['XOF', 'XAF'] } }, { min: 5 });
add('countries', 'c-groups', 'c-eu', 'Name a country in the European Union', { kinds: C, where: { eu: true } });
add('countries', 'c-groups', 'c-equator', 'Name a country the Equator passes through', { kinds: C, where: { in: 'ECU COL BRA STP GAB COG COD UGA KEN SOM MDV IDN KIR'.split(' ') } }, { hint: 'Including its waters' });
add('countries', 'c-groups', 'c-capital-name', 'Name a country whose capital shares its name', { kinds: C, where: { in: 'MEX KWT SGP MCO LUX DJI PAN GTM VAT SMR AND STP'.split(' ') } }, { hint: 'Like Mexico and Mexico City', min: 6 });
add('countries', 'c-size', 'c-pop-100m', 'Name a country with over 100 million people', { kinds: C, where: { minPop: 100e6 } }, { min: 6 });
add('countries', 'c-size', 'c-pop-small', 'Name a country with fewer than 1 million people', { kinds: C, where: { maxPop: 1e6 } });
add('countries', 'c-size', 'c-area-1m', 'Name a country larger than 1 million km²', { kinds: C, where: { minArea: 1e6 } }, { hint: 'About 386,000 square miles' });
add('countries', 'c-size', 'c-south', 'Name a country in the Southern Hemisphere', { kinds: C, where: { hemisphere: 'S' } }, { hint: 'Its middle is south of the Equator' });

// ---------------------------------------------------------------- cities
const CITY_HINT = 'Towns of 5,000+ people count';
add('cities', 'ci-any', 'ci-any', 'Name a city', { kinds: CITY }, { hint: `Anywhere in the world. ${CITY_HINT}` });
for (const ct of CONT_LIST) add('cities', 'ci-continent', `ci-cont-${ct}`, `Name a city in ${CONTINENTS[ct]}`, { kinds: CITY, where: { continent: ct } }, { hint: CITY_HINT });
const cityCount = new Map();
for (const e of atlas.byKind.get('city')) cityCount.set(e.cc, (cityCount.get(e.cc) || 0) + 1);
for (const c of countries) {
  if (c.a2 === 'US' || (cityCount.get(c.a2) || 0) < 40 || c.fame < 76) continue;
  add('cities', 'ci-country', `ci-in-${c.a2}`, `Name a city in ${countryNameIn(c)}`, { kinds: CITY, where: { country: c.a2 } }, { hint: CITY_HINT, min: 20 });
}
add('cities', 'ci-capital', 'ci-capital', 'Name a capital city', { kinds: CITY, where: { capital: true } }, { hint: 'Of a country or territory' });
for (const ct of CONT_LIST) add('cities', 'ci-capital', `ci-capital-${ct}`, `Name a capital city in ${CONTINENTS[ct]}`, { kinds: CITY, where: { capital: true, continent: ct } }, { hint: 'National capitals' });
const REGIONAL = [
  ['CA', 'Name a Canadian provincial or territorial capital'], ['AU', 'Name an Australian state or territory capital'],
  ['DE', 'Name a German state capital'], ['IN', 'Name an Indian state capital'], ['BR', 'Name a Brazilian state capital'],
  ['MX', 'Name a Mexican state capital'], ['CN', 'Name a Chinese provincial capital'], ['IT', 'Name an Italian regional capital'],
  ['ES', 'Name a Spanish regional capital'], ['RU', 'Name a Russian regional capital'],
];
for (const [cc, text] of REGIONAL) add('cities', 'ci-regional', `ci-regcap-${cc}`, text, { kinds: CITY, where: { country: cc, regionalCapital: true } }, { min: 6 });
for (const l of LETTERS) add('cities', 'ci-start', `ci-start-${l}`, `Name a city starting with ${U(l)}`, { kinds: CITY, where: { start: l } }, { hint: CITY_HINT, min: 100 });
for (const e of ['burg', 'ville', 'ton', 'polis', 'grad', 'pur', 'abad', 'stadt', 'ford', 'field', 'mouth', 'port', 'haven', 'dorf', 'heim', 'berg', 'bury', 'chester', 'holm', 'sk']) {
  add('cities', 'ci-end', `ci-end-${e}`, `Name a city ending in "-${e}"`, { kinds: CITY, where: { end: e } }, { hint: CITY_HINT, min: 15 });
}
add('cities', 'ci-spelling', 'ci-words2', 'Name a city with a two-word name', { kinds: CITY, where: { words: 2 } }, { hint: CITY_HINT });
add('cities', 'ci-spelling', 'ci-words3', 'Name a city with three or more words in its name', { kinds: CITY, where: { minWords: 3 } }, { hint: 'Like Rio de Janeiro' });
add('cities', 'ci-spelling', 'ci-short', 'Name a city with 4 letters or fewer', { kinds: CITY, where: { maxLetters: 4 } }, { hint: CITY_HINT });
add('cities', 'ci-spelling', 'ci-samefl', 'Name a city that starts and ends with the same letter', { kinds: CITY, where: { sameFirstLast: true } }, { hint: 'Like Anchorage' });
add('cities', 'ci-spelling', 'ci-double', 'Name a city with a double letter in its name', { kinds: CITY, where: { double: true } }, { hint: 'Like the "nn" in Cannes' });
for (const l of ['z', 'x', 'q', 'j', 'k', 'w']) add('cities', 'ci-contains', `ci-has-${l}`, `Name a city with the letter ${U(l)} in its name`, { kinds: CITY, where: { contains: l } }, { hint: CITY_HINT });
add('cities', 'ci-lacks', 'ci-lacks-a', 'Name a city with no letter A in its name', { kinds: CITY, where: { lacks: 'a' } }, { hint: CITY_HINT });
add('cities', 'ci-lacks', 'ci-lacks-e', 'Name a city with no letter E in its name', { kinds: CITY, where: { lacks: 'e' } }, { hint: CITY_HINT });
add('cities', 'ci-geo', 'ci-south', 'Name a city in the Southern Hemisphere', { kinds: CITY, where: { hemisphere: 'S' } }, { hint: CITY_HINT });
add('cities', 'ci-geo', 'ci-arctic', 'Name a city north of the Arctic Circle', { kinds: CITY, where: { minLat: 66.56 } }, { min: 5 });
add('cities', 'ci-geo', 'ci-tropics', 'Name a city in the tropics', { kinds: CITY, where: { maxAbsLat: 23.44 } }, { hint: 'Between the Tropics of Cancer and Capricorn' });
add('cities', 'ci-big', 'ci-million', 'Name a city with over 1 million people', { kinds: CITY, where: { minPop: 1e6 } }, { hint: 'City proper, not metro area' });
for (const ct of ['EU', 'AS', 'AF', 'NA', 'SA']) {
  add('cities', 'ci-big', `ci-million-${ct}`, `Name a city in ${CONTINENTS[ct]} with over 1 million people`, { kinds: CITY, where: { minPop: 1e6, continent: ct } }, { hint: 'City proper, not metro area' });
}
add('cities', 'ci-saint', 'ci-saint', 'Name a city named after a saint', { kinds: CITY, where: { firstWord: ['san', 'santa', 'santo', 'sao', 'saint', 'sainte', 'sankt', 'santiago'] } }, { hint: 'Starts with San, Santa, São, Saint…' });

// -------------------------------------------------------------------- USA
const S = ['state'];
const USC = { kinds: CITY, where: { country: 'US' } };
add('us', 'us-state', 'us-state-any', 'Name a US state', { kinds: S });
for (const s of raw.states) {
  if (s.borders.length >= 4) add('us', 'us-borders', `us-border-${s.code}`, `Name a state that borders ${s.name}`, { kinds: S, where: { borders: s.code } }, { min: 4 });
}
for (const l of LETTERS) add('us', 'us-state-start', `us-start-${l}`, `Name a US state starting with ${U(l)}`, { kinds: S, where: { start: l } }, { min: 4 });
add('us', 'us-state-spelling', 'us-words2', 'Name a US state with a two-word name', { kinds: S, where: { words: 2 } });
add('us', 'us-state-spelling', 'us-end-a', 'Name a US state ending in A', { kinds: S, where: { end: 'a' } });
add('us', 'us-state-spelling', 'us-short', 'Name a US state with 6 letters or fewer', { kinds: S, where: { maxLetters: 6 } }, { min: 5 });
const FLAGS = [
  ['P', 'Name a state on the Pacific coast', ''], ['A', 'Name a state on the Atlantic coast', ''],
  ['G', 'Name a state on the Gulf Coast', 'The Gulf of Mexico shore'], ['L', 'Name a state that touches one of the Great Lakes', ''],
  ['M', 'Name a state on the Mississippi River', ''], ['C', 'Name a state that borders Canada', 'Land or water border'],
  ['X', 'Name a state that borders Mexico', ''], ['O', 'Name one of the original 13 colonies', 'As a state today'],
  ['N', 'Name a New England state', ''],
];
for (const [f, text, hint] of FLAGS) add('us', 'us-state-geo', `us-flag-${f}`, text, { kinds: S, where: { flag: f } }, { hint, min: 4 });
add('us', 'us-state-geo', 'us-no-coast', 'Name a state with no ocean coastline', { kinds: S, where: { noFlags: 'PAG' } }, { hint: "Great Lakes shores don't count" });
for (const r of ['Northeast', 'Midwest', 'South', 'West']) add('us', 'us-region', `us-region-${r}`, `Name a state in the ${r}`, { kinds: S, where: { region: r } }, { hint: 'US Census Bureau regions' });
add('us', 'us-capital', 'us-capital', 'Name a US state capital', { kinds: CITY, where: { stateCapital: true } });
add('us', 'us-city', 'us-city-any', 'Name a US city', USC, { hint: 'Towns of 1,000+ people count' });
for (const s of raw.states) add('us', 'us-city-state', `us-city-${s.code}`, `Name a city in ${s.name}`, { kinds: CITY, where: { country: 'US', state: s.code } }, { hint: 'Towns of 1,000+ people count', min: 30 });
for (const l of LETTERS) add('us', 'us-city-start', `us-city-start-${l}`, `Name a US city starting with ${U(l)}`, { kinds: CITY, where: { country: 'US', start: l } }, { hint: 'Towns of 1,000+ people count', min: 60 });
add('us', 'us-city', 'us-city-100k', 'Name a US city with over 100,000 people', { kinds: CITY, where: { country: 'US', minPop: 100000 } }, { hint: 'City proper' });
for (const e of ['ville', 'ton', 'burg', 'field', 'wood', 'port', 'dale', 'land', 'view', 'ford', 'city']) {
  add('us', 'us-city-end', `us-city-end-${e}`, `Name a US city ending in "-${e}"`, { kinds: CITY, where: { country: 'US', end: e } }, { hint: 'Towns of 1,000+ people count', min: 20 });
}
add('us', 'us-city', 'us-city-saint', 'Name a US city starting with San, Santa or Saint', { kinds: CITY, where: { country: 'US', firstWord: ['san', 'santa', 'saint', 'sainte'] } });
add('us', 'us-nature', 'us-river', 'Name a river in the United States', { kinds: ['river'], where: { country: 'US' } });
add('us', 'us-nature', 'us-lake', 'Name a lake in the United States', { kinds: ['lake'], where: { country: 'US' } }, { hint: 'Reservoirs count' });
add('us', 'us-nature', 'us-mountain', 'Name a mountain or mountain range in the US', { kinds: ['mountain', 'range'], where: { country: 'US' } });
add('us', 'us-nature', 'us-island', 'Name an island in the United States', { kinds: ['island'], where: { country: 'US' } });

// ---------------------------------------------------------------- nature
const T = (...k) => ({ kinds: k });
add('nature', 'n-river', 'n-river-any', 'Name a river', T('river'));
for (const ct of CONT_LIST) add('nature', 'n-river', `n-river-${ct}`, `Name a river in ${CONTINENTS[ct]}`, { kinds: ['river'], where: { continent: ct } });
const riverCount = new Map();
const lakeCount = new Map();
for (const e of atlas.byKind.get('river')) for (const cc of e.ccs) riverCount.set(cc, (riverCount.get(cc) || 0) + 1);
for (const e of atlas.byKind.get('lake')) for (const cc of e.ccs) lakeCount.set(cc, (lakeCount.get(cc) || 0) + 1);
for (const c of countries) {
  if (c.a2 === 'US') continue;
  if ((riverCount.get(c.a2) || 0) >= 20) add('nature', 'n-river-country', `n-river-in-${c.a2}`, `Name a river in ${countryNameIn(c)}`, { kinds: ['river'], where: { country: c.a2 } }, { min: 20 });
  if ((lakeCount.get(c.a2) || 0) >= 15) add('nature', 'n-lake-country', `n-lake-in-${c.a2}`, `Name a lake in ${countryNameIn(c)}`, { kinds: ['lake'], where: { country: c.a2 } }, { min: 15 });
}
add('nature', 'n-lake', 'n-lake-any', 'Name a lake', T('lake'), { hint: 'Reservoirs count' });
for (const ct of CONT_LIST) add('nature', 'n-lake', `n-lake-${ct}`, `Name a lake in ${CONTINENTS[ct]}`, { kinds: ['lake'], where: { continent: ct } }, { hint: 'Reservoirs count' });
add('nature', 'n-mountain', 'n-mountain-any', 'Name a mountain', T('mountain'), { hint: 'A peak, not a range' });
for (const ct of CONT_LIST) add('nature', 'n-mountain', `n-mountain-${ct}`, `Name a mountain in ${CONTINENTS[ct]}`, { kinds: ['mountain'], where: { continent: ct } }, { hint: 'A peak, not a range' });
add('nature', 'n-high', 'n-mountain-4000', 'Name a mountain over 4,000 m (13,123 ft)', { kinds: ['mountain'], where: { minElev: 4000 } });
add('nature', 'n-high', 'n-mountain-6000', 'Name a mountain over 6,000 m (19,685 ft)', { kinds: ['mountain'], where: { minElev: 6000 } });
add('nature', 'n-volcano', 'n-volcano', 'Name a volcano', { kinds: ['mountain'], where: { volcano: true } }, { hint: 'Active or not' });
add('nature', 'n-range', 'n-range-any', 'Name a mountain range', T('range'));
for (const ct of CONT_LIST) add('nature', 'n-range', `n-range-${ct}`, `Name a mountain range in ${CONTINENTS[ct]}`, { kinds: ['range'], where: { continent: ct } });
add('nature', 'n-island', 'n-island-any', 'Name an island', T('island'), { hint: 'Island groups count too' });
for (const ct of CONT_LIST) add('nature', 'n-island', `n-island-${ct}`, `Name an island in ${CONTINENTS[ct]}`, { kinds: ['island'], where: { continent: ct } }, { hint: 'Belonging to a country there' });
add('nature', 'n-desert', 'n-desert', 'Name a desert', T('desert'));
add('nature', 'n-waterfall', 'n-waterfall', 'Name a waterfall', T('waterfall'));
add('nature', 'n-sea', 'n-sea', 'Name a sea or ocean', T('sea', 'ocean'));
add('nature', 'n-sea', 'n-bay', 'Name a gulf or bay', T('bay'));
add('nature', 'n-sea', 'n-strait', 'Name a strait or channel', T('strait'));
add('nature', 'n-water', 'n-water', 'Name a body of water', T('sea', 'ocean', 'bay', 'strait', 'lake'), { hint: 'A sea, bay, strait or lake' });
add('nature', 'n-landform', 'n-peninsula', 'Name a peninsula', T('peninsula'));

// ------------------------------------------------------------------ count
const kept = [];
const dropped = [];
// A prompt needs enough answers, and at least one that players would know:
// otherwise "most common answers" is just a list of equally obscure names.
const MIN_TOP_FAME = 20;
const obscure = [];
for (const p of prompts) {
  const groups = answerGroups(atlas, compileRule(p.rule));
  const n = groups.size;
  let topFame = 0;
  for (const g of groups.values()) topFame = Math.max(topFame, g.e.fame);
  if (n < p.min) dropped.push(`${p.id}(${n})`);
  else if (topFame < MIN_TOP_FAME) obscure.push(`${p.id}(${topFame})`);
  else kept.push({ id: p.id, cat: p.cat, family: p.family, text: p.text, hint: p.hint || undefined, rule: p.rule, n, top: topFame });
}
const ids = new Set();
for (const p of kept) {
  if (ids.has(p.id)) throw new Error(`Duplicate prompt id ${p.id}`);
  ids.add(p.id);
}
fs.writeFileSync(path.join(dataDir, 'prompts.json'), JSON.stringify(kept, null, 0));
const byCat = {};
for (const p of kept) byCat[p.cat] = (byCat[p.cat] || 0) + 1;
const fams = new Set(kept.map((p) => p.family));
console.log(`prompts: ${kept.length} kept in ${fams.size} families`, byCat);
console.log(`dropped (too few answers): ${dropped.length}`);
console.log(`dropped (no well-known answer): ${obscure.join(' ') || 'none'}`);
if (process.argv.includes('--verbose')) {
  console.log(dropped.join(' '));
  for (const p of kept) console.log(String(p.n).padStart(6), p.id, '|', p.text);
}
