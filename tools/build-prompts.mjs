#!/usr/bin/env node
// Generates data/prompts.json: every prompt the game can ask, with its rule
// and how many valid answers the atlas has for it.
//   node tools/build-prompts.mjs [--data data] [--unfreeze]
//
// Daily rounds are picked from this list, replayed from day 1, so changing the
// prompts of a category would change past and future dailies. Categories that
// already have prompts are therefore frozen: their prompts stay exactly as they
// are in the current prompts.json (only the answer counts are refreshed) and
// new prompts for them are held back. --unfreeze rebuilds everything.
//
// The exception: prompts in a new family with a `since` day. Their family joins
// the daily rotation on that day (see dailyPrompts), so earlier days are unchanged.

import fs from 'node:fs';
import path from 'node:path';
import { buildAtlas, compileRule, answerGroups, pickGem, matchGuess, dayNumber, dailyPrompts, historyDailyPrompts, HISTORY_DAILY_FROM, CONTINENTS } from '../js/engine.js';
import { key } from '../js/text.js';
import { letters } from '../js/text.js';
import { WORLD_CUP_HOSTS, OLYMPIC_HOSTS, CARIBBEAN_ISLAND_COUNTRIES, US_PRESIDENTS_BY_ERA } from './prompt-lists.mjs';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const dataDir = process.argv.includes('--data') ? process.argv[process.argv.indexOf('--data') + 1] : path.join(root, 'data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));
const raw = { countries: read('countries.json'), states: read('states.json'), cities: read('cities.json'), physical: read('physical.json') };
if (fs.existsSync(path.join(dataDir, 'history.json'))) raw.history = read('history.json');
if (fs.existsSync(path.join(dataDir, 'events.json'))) raw.events = read('events.json');
const atlas = buildAtlas(raw);

const prompts = [];
function add(cat, family, id, text, rule, { hint = '', min = 8, since = null } = {}) {
  prompts.push({ cat, family, id, text, hint, rule, min, since });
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
const NEW_FAMILIES_FROM = 6; // 20 December 2026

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

// Completed editions only, with every co-host credited.
for (const [slug, text, hosts] of [
  ['worldcup-men', "Name a country that has hosted the men's FIFA World Cup", WORLD_CUP_HOSTS.men],
  ['worldcup-women', "Name a country that has hosted the women's FIFA World Cup", WORLD_CUP_HOSTS.women],
  ['olympics-summer', 'Name a country that has hosted the Summer Olympics', OLYMPIC_HOSTS.summer],
  ['olympics-winter', 'Name a country that has hosted the Winter Olympics', OLYMPIC_HOSTS.winter],
]) {
  add('countries', 'c-sports-hosts', `c-host-${slug}`, text,
    { kinds: C, where: { in: hosts }, keepKnownNames: true },
    { since: NEW_FAMILIES_FROM, hint: "Co-hosts count. Use the venue's country today." });
}
add('countries', 'c-island-regions', 'c-island-caribbean', 'Name an island country in the Caribbean',
  { kinds: C, where: { in: CARIBBEAN_ISLAND_COUNTRIES }, keepKnownNames: true },
  { since: NEW_FAMILIES_FROM, hint: 'Independent countries that lie on islands, including shared islands' });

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

// --------------------------------------------------------------- history
if (raw.history) {
  const P = ['person'];
  const roleCount = new Map();
  for (const e of atlas.byKind.get('person') || []) for (const t of e.tags) roleCount.set(t, (roleCount.get(t) || 0) + 1);
  const people = [
    ['h-leaders', 'uspres', 'Name a US president', ''],
    ['h-leaders', 'usvp', 'Name a US vice president', ''],
    ['h-leaders', 'usfirstlady', 'Name a US first lady', ''],
    ['h-leaders', 'ukpm', 'Name a British prime minister', 'Prime ministers of Great Britain and the UK'],
    ['h-leaders', 'frpres', 'Name a president of France', ''],
    ['h-leaders', 'dechancellor', 'Name a German chancellor', 'Chancellors of Germany since 1871'],
    ['h-leaders', 'capm', 'Name a Canadian prime minister', ''],
    ['h-leaders', 'aupm', 'Name an Australian prime minister', ''],
    ['h-leaders', 'inpm', 'Name a prime minister of India', ''],
    ['h-leaders', 'jppm', 'Name a prime minister of Japan', ''],
    ['h-leaders', 'mxpres', 'Name a president of Mexico', ''],
    ['h-leaders', 'brpres', 'Name a president of Brazil', ''],
    ['h-rulers', 'engmonarch', 'Name a king or queen of England', 'English and British monarchs'],
    ['h-rulers', 'scotmonarch', 'Name a king or queen of Scotland', ''],
    ['h-rulers', 'frmonarch', 'Name a king or emperor of France', ''],
    ['h-rulers', 'roman', 'Name a Roman emperor', ''],
    ['h-rulers', 'byzantine', 'Name a Byzantine emperor', ''],
    ['h-rulers', 'hre', 'Name a Holy Roman Emperor', ''],
    ['h-rulers', 'pope', 'Name a pope', ''],
    ['h-rulers', 'pharaoh', 'Name a pharaoh of Egypt', ''],
    ['h-rulers', 'chinaemp', 'Name an emperor of China', ''],
    ['h-rulers', 'japanemp', 'Name an emperor of Japan', ''],
    ['h-rulers', 'mughal', 'Name a Mughal emperor', ''],
    ['h-rulers', 'ottoman', 'Name an Ottoman sultan', ''],
    ['h-rulers', 'russia', 'Name a Russian tsar or empress', 'Rulers of Russia before 1917'],
    ['h-rulers', 'inca', 'Name an Inca emperor', ''],
    ['h-people', 'explorer', 'Name a famous explorer', ''],
    ['h-people', 'composer', 'Name a classical composer', ''],
    ['h-people', 'painter', 'Name a famous painter', ''],
    ['h-people', 'philosopher', 'Name a philosopher', ''],
    ['h-people', 'inventor', 'Name an inventor', ''],
    ['h-people', 'nobelpeace', 'Name a Nobel Peace Prize winner', 'People, not organisations'],
    ['h-people', 'nobelphysics', 'Name a Nobel Prize winner in physics', ''],
    ['h-people', 'nobellit', 'Name a Nobel Prize winner in literature', ''],
  ];
  for (const [family, tag, text, hint] of people) {
    if (!roleCount.get(tag)) continue;
    add('history', family, `h-p-${tag}`, text, { kinds: P, where: { tag } }, { hint, min: 5 });
  }

  for (const [slug, text, names] of [
    ['before-1900', 'Name a US president who served before 1900', US_PRESIDENTS_BY_ERA.before1900],
    ['1900s', 'Name a US president who served from 1900 through 1999', US_PRESIDENTS_BY_ERA.from1900],
  ]) {
    add('history', 'h-uspres-era', `h-uspres-${slug}`, text,
      { kinds: P, where: { tag: 'uspres', names }, keepKnownNames: true },
      { since: NEW_FAMILIES_FROM, hint: 'Any part of a term in this period counts' });
  }

  // Countries and empires that no longer exist.
  const PC = ['pastcountry'];
  const LOST_HINT = 'Former countries, kingdoms and empires';
  add('history', 'h-lost', 'h-lost-any', 'Name a country that no longer exists', { kinds: PC }, { hint: LOST_HINT });
  for (const ct of CONT_LIST) add('history', 'h-lost', `h-lost-${ct}`, `Name a former country in ${CONTINENTS[ct]}`, { kinds: PC, where: { continent: ct } }, { hint: LOST_HINT });
  add('history', 'h-lost-era', 'h-lost-1900s', 'Name a country that ceased to exist in the 1900s', { kinds: PC, where: { endFrom: 1900, endTo: 1999 } }, { hint: 'Ended between 1900 and 1999' });
  add('history', 'h-lost-era', 'h-lost-1800s', 'Name a country that ceased to exist in the 1800s', { kinds: PC, where: { endFrom: 1800, endTo: 1899 } }, { hint: 'Ended between 1800 and 1899' });
  add('history', 'h-lost-era', 'h-lost-medieval', 'Name a medieval kingdom or state', { kinds: PC, where: { yearFrom: 300, yearTo: 1499, endFrom: 500 } }, { hint: 'Founded before 1500 and still there after 500' });
  add('history', 'h-lost-era', 'h-lost-ancient', 'Name an ancient kingdom or state', { kinds: PC, where: { yearTo: 499 } }, { hint: 'Founded before 500 AD' });
  add('history', 'h-empire', 'h-empire-any', 'Name an empire that no longer exists', { kinds: PC, where: { tag: 'empire' } });
  for (const ct of ['EU', 'AS', 'AF']) add('history', 'h-empire', `h-empire-${ct}`, `Name an empire of ${CONTINENTS[ct]}`, { kinds: PC, where: { tag: 'empire', continent: ct } }, { hint: 'Empires that no longer exist', min: 5 });

  // Today's countries with a past.
  const CT = [
    ['ussr', 'Name a country that was part of the Soviet Union', ''],
    ['yugoslavia', 'Name a country that was part of Yugoslavia', 'Kosovo counts'],
    ['roman', 'Name a country that was once part of the Roman Empire', 'At its height, around 117 AD'],
    ['ottoman', 'Name a country once ruled by the Ottoman Empire', 'Including vassal states'],
    ['british', 'Name a former British colony', 'Including protectorates and mandates'],
    ['spanish', 'Name a former Spanish colony', ''],
    ['french', 'Name a former French colony', 'Including protectorates and mandates'],
    ['portuguese', 'Name a former Portuguese colony', ''],
    ['austrohungary', 'Name a country that was part of Austria-Hungary', 'In whole or in part'],
    ['renamed', 'Name a country that has changed its name', 'Since 1900'],
  ];
  // Colonies include today's territories: Hong Kong was British, Macau Portuguese.
  const COLONY = new Set(['british', 'spanish', 'french', 'portuguese']);
  for (const [tag, text, hint] of CT) add('history', 'h-part', `h-part-${tag}`, text, { kinds: COLONY.has(tag) ? ['country', 'territory'] : C, where: { tag } }, { hint, min: 5 });

  // Cities.
  add('history', 'h-olympics', 'h-oly-summer', 'Name a city that has hosted the Summer Olympics', { kinds: CITY, where: { tag: 'olysummer' } }, { hint: 'Past and planned hosts', min: 5 });
  add('history', 'h-olympics', 'h-oly-winter', 'Name a city that has hosted the Winter Olympics', { kinds: CITY, where: { tag: 'olywinter' } }, { hint: 'Past and planned hosts', min: 5 });
  add('history', 'h-olympics', 'h-oly-any', 'Name an Olympic host city', { kinds: CITY, where: { anyTag: ['olysummer', 'olywinter'] } }, { hint: 'Summer or Winter, past and planned', min: 5 });
  add('history', 'h-formercap', 'h-formercap', 'Name a former capital city', { kinds: CITY, where: { tag: 'formercap' } }, { hint: 'A city that used to be a national capital and is not now' });
  for (const ct of ['EU', 'AS', 'AF']) add('history', 'h-formercap', `h-formercap-${ct}`, `Name a former capital city in ${CONTINENTS[ct]}`, { kinds: CITY, where: { tag: 'formercap', continent: ct } }, { hint: 'A city that used to be a national capital and is not now', min: 6 });

  // Ancient and historic places.
  const SITE = ['site'];
  add('history', 'h-ancient', 'h-ancient-any', 'Name an ancient city or ruin', { kinds: SITE, where: { tag: 'ancient' } }, { hint: 'Ancient cities, archaeological sites and ruins' });
  for (const ct of ['EU', 'AS', 'AF', 'NA', 'SA']) add('history', 'h-ancient', `h-ancient-${ct}`, `Name an ancient site in ${CONTINENTS[ct]}`, { kinds: SITE, where: { tag: 'ancient', continent: ct } }, { hint: 'Ancient cities, archaeological sites and ruins' });
  const siteCount = new Map();
  for (const e of atlas.byKind.get('site') || []) {
    for (const cc of e.ccs) {
      for (const t of e.tags) siteCount.set(`${t}:${cc}`, (siteCount.get(`${t}:${cc}`) || 0) + 1);
    }
  }
  // Jerusalem's sites are filed under both: no country-level site prompts there.
  const DISPUTED_SITES = ['IL', 'PS'];
  for (const c of countries) {
    // Countries whose Wikidata ancient-site lists are mostly modern towns.
    if ((siteCount.get(`ancient:${c.a2}`) || 0) >= 25 && !['AL', 'BG', 'PT', 'RO', 'RU', 'UA', 'US', ...DISPUTED_SITES].includes(c.a2)) {
      add('history', 'h-ancient-country', `h-ancient-${c.a2}`, `Name an ancient site in ${countryNameIn(c)}`, { kinds: SITE, where: { tag: 'ancient', country: c.a2 } }, { hint: 'Ancient cities, archaeological sites and ruins' });
    }
  }
  add('history', 'h-heritage', 'h-whs-any', 'Name a UNESCO World Heritage Site', { kinds: SITE, where: { tag: 'whs' } });
  for (const ct of CONT_LIST) add('history', 'h-heritage', `h-whs-${ct}`, `Name a World Heritage Site in ${CONTINENTS[ct]}`, { kinds: SITE, where: { tag: 'whs', continent: ct } }, { hint: 'UNESCO World Heritage Sites' });
  for (const c of countries) {
    if ((siteCount.get(`whs:${c.a2}`) || 0) >= 20 && !DISPUTED_SITES.includes(c.a2)) {
      add('history', 'h-heritage-country', `h-whs-${c.a2}`, `Name a World Heritage Site in ${countryNameIn(c)}`, { kinds: SITE, where: { tag: 'whs', country: c.a2 } }, { hint: 'UNESCO World Heritage Sites' });
    }
  }
}

// ------------------------------------------------- battles, wars and events
// Added after launch, so these families join the daily rotation on day
// EVENTS_SINCE and the dailies already out stay as they were.
const EVENTS_SINCE = 4;
if (raw.events) {
  const B = ['battle'];
  const W = ['war'];
  const EV = ['event'];
  const ANY = ['battle', 'war', 'event'];
  const ev = (o = {}) => ({ since: EVENTS_SINCE, ...o });
  const BH = 'Battles, sieges, campaigns and operations';
  add('history', 'h-battle', 'h-bt-any', 'Name a battle', { kinds: B }, ev({ hint: BH }));
  add('history', 'h-battle', 'h-bt-siege', 'Name a siege', { kinds: B, where: { tag: 'siege' } }, ev({ hint: 'Any siege of a city or fortress' }));
  add('history', 'h-battle', 'h-bt-naval', 'Name a naval battle', { kinds: B, where: { tag: 'naval' } }, ev({ hint: 'Battles fought at sea' }));
  const ERAS = [
    ['ancient', 'fought before 500 AD', null, 499, 'Ancient battles'],
    ['medieval', 'of the Middle Ages', 500, 1499, 'Fought between 500 and 1499'],
    ['1500s', 'of the 1500s', 1500, 1599, 'Fought between 1500 and 1599'],
    ['1600s', 'of the 1600s', 1600, 1699, 'Fought between 1600 and 1699'],
    ['1700s', 'of the 1700s', 1700, 1799, 'Fought between 1700 and 1799'],
    ['1800s', 'of the 1800s', 1800, 1899, 'Fought between 1800 and 1899'],
    ['1900s', 'of the 20th century', 1900, 1999, 'Fought between 1900 and 1999'],
  ];
  const yearRule = (from, to) => ({ ...(from != null ? { yearFrom: from } : {}), ...(to != null ? { yearTo: to } : {}) });
  for (const [id, words, from, to, hint] of ERAS) {
    add('history', 'h-battle-era', `h-bt-${id}`, `Name a battle ${words}`, { kinds: B, where: yearRule(from, to) }, ev({ hint }));
  }
  const WARS = [
    ['ww2', 'World War II'], ['ww1', 'World War I'], ['acw', 'the American Civil War'], ['napoleonic', 'the Napoleonic Wars'],
    ['frrevwars', 'the French Revolutionary Wars'], ['amrevwar', 'the American Revolutionary War'],
    ['hundredyears', "the Hundred Years' War"], ['thirtyyears', "the Thirty Years' War"], ['sevenyears', "the Seven Years' War"],
    ['crusades', 'the Crusades'], ['roses', 'the Wars of the Roses'], ['englishcivil', 'the English Civil War'],
    ['war1812', 'the War of 1812'], ['punic', 'the Punic Wars'], ['peloponnesian', 'the Peloponnesian War'],
    ['grecopersian', 'the Greco-Persian Wars'], ['korean', 'the Korean War'], ['vietnam', 'the Vietnam War'],
    ['francoprussian', 'the Franco-Prussian War'], ['spanishcivil', 'the Spanish Civil War'], ['russojapanese', 'the Russo-Japanese War'],
    ['russiancivil', 'the Russian Civil War'], ['chinesecivil', 'the Chinese Civil War'], ['sinojapanese2', 'the Second Sino-Japanese War'],
    ['boer2', 'the Second Boer War'], ['indianwars', 'the American Indian Wars'], ['italianwars', 'the Italian Wars'],
    ['eightyyears', "the Eighty Years' War"], ['greatnorthern', 'the Great Northern War'], ['spanishsuccession', 'the War of the Spanish Succession'],
    ['austriansuccession', 'the War of the Austrian Succession'], ['crimean', 'the Crimean War'], ['reconquista', 'the Reconquista'],
    ['mongol', 'the Mongol conquests'], ['sengoku', "Japan's Sengoku period"], ['threekingdoms', "China's Three Kingdoms period"],
    ['warringstates', "China's Warring States period"], ['alexander', 'Alexander the Great'], ['romanpersian', 'the Roman–Persian Wars'],
    ['byzantineottoman', 'the Byzantine–Ottoman wars'], ['balkanwars', 'the Balkan Wars'], ['winterwar', 'the Winter War'],
    ['pacificwar', 'the Pacific War (World War II)'], ['anglodutch', 'the Anglo-Dutch Wars'], ['hussite', 'the Hussite Wars'],
    ['frenchreligion', 'the French Wars of Religion'], ['greekindependence', 'the Greek War of Independence'],
    ['spanishamerican', 'the Spanish–American War'], ['paraguayan', 'the Paraguayan War'], ['warofthepacific', 'the War of the Pacific (1879–1884)'],
    ['latamindependence', 'the Spanish American wars of independence'], ['falklands', 'the Falklands War'], ['gulfwar', 'the Gulf War'],
    ['iraniraq', 'the Iran–Iraq War'], ['normanconquest', 'the Norman conquest of England'], ['taiping', 'the Taiping Rebellion'],
    ['boshin', 'the Boshin War'], ['opium', 'the Opium Wars'], ['northafrica', 'the North African campaign (World War II)'],
  ];
  for (const [tag, name] of WARS) add('history', 'h-battle-war', `h-bt-${tag}`, `Name a battle of ${name}`, { kinds: B, where: { tag } }, ev({ hint: BH }));
  // Where battles and wars were fought, by today's countries. None for places
  // at war now.
  const AT_WAR = ['UA', 'IL', 'PS', 'SY', 'YE', 'SD', 'SS', 'MM', 'LB', 'SO', 'LY', 'ML', 'CD', 'HT'];
  const tally = (kind) => {
    const m = new Map();
    for (const e of atlas.byKind.get(kind) || []) for (const cc of e.ccs) m.set(cc, (m.get(cc) || 0) + 1);
    return m;
  };
  const battlesIn = tally('battle');
  // Nor where a quarter of the battles are from this century: those are
  // today's wars, not history yet.
  const recentIn = new Map();
  for (const e of atlas.byKind.get('battle') || []) {
    if ((e.start ?? e.end) >= 2000) for (const cc of e.ccs) recentIn.set(cc, (recentIn.get(cc) || 0) + 1);
  }
  const settledIn = (cc) => !AT_WAR.includes(cc) && (recentIn.get(cc) || 0) < 0.25 * (battlesIn.get(cc) || 0);
  const warsIn = tally('war');
  for (const c of countries) {
    if ((battlesIn.get(c.a2) || 0) >= 25 && settledIn(c.a2)) {
      add('history', 'h-battle-place', `h-bt-in-${c.a2}`, `Name a battle fought in ${countryNameIn(c)}`, { kinds: B, where: { country: c.a2 } }, ev({ hint: `Within its borders today` }));
    }
  }
  for (const ct of CONT_LIST) add('history', 'h-battle-place', `h-bt-cont-${ct}`, `Name a battle fought in ${CONTINENTS[ct]}`, { kinds: B, where: { continent: ct } }, ev({ hint: BH }));
  add('history', 'h-war', 'h-war-any', 'Name a war', { kinds: W }, ev({ hint: 'Any war, ancient or modern' }));
  add('history', 'h-war', 'h-war-civil', 'Name a civil war', { kinds: W, where: { tag: 'civilwar' } }, ev());
  add('history', 'h-war', 'h-war-independence', 'Name a war of independence', { kinds: W, where: { tag: 'independence' } }, ev({ min: 6 }));
  for (const [id, words, from, to] of ERAS) {
    const text = id === 'ancient' ? 'Name a war that began before 500 AD' : id === 'medieval' ? 'Name a medieval war' : `Name a war that began in the ${id === '1900s' ? '20th century' : id}`;
    add('history', 'h-war-era', `h-war-${id}`, text, { kinds: W, where: yearRule(from, to) }, ev({ hint: from == null ? 'Ancient wars' : `Began between ${from} and ${to}` }));
  }
  for (const c of countries) {
    if ((warsIn.get(c.a2) || 0) >= 20 && settledIn(c.a2)) {
      add('history', 'h-war-place', `h-war-in-${c.a2}`, `Name a war fought in ${countryNameIn(c)}`, { kinds: W, where: { country: c.a2 } }, ev({ hint: 'At least partly within its borders today' }));
    }
  }
  for (const ct of CONT_LIST) add('history', 'h-war-place', `h-war-cont-${ct}`, `Name a war fought in ${CONTINENTS[ct]}`, { kinds: W, where: { continent: ct } }, ev());
  // Any historical event: wars and battles count too.
  add('history', 'h-event-any', 'h-ev-any', 'Name a famous event in history', { kinds: ANY }, ev({ hint: 'Wars, revolutions, treaties, disasters and more' }));
  // Never "not a war or battle": a prompt says what counts, not what doesn't.
  add('history', 'h-event-any', 'h-ev-nonmil', 'Name a moment that changed history', { kinds: ANY }, ev({ hint: 'Revolutions, treaties, discoveries, wars and more' }));
  const EVENT_ERAS = [
    ['ancient', 'Name an event of ancient history', null, 499, 'Before 500 AD'],
    ['medieval', 'Name an event of the Middle Ages', 500, 1499, 'Between 500 and 1499'],
    ['1500s', 'Name a historical event of the 1500s', 1500, 1599],
    ['1600s', 'Name a historical event of the 1600s', 1600, 1699],
    ['1700s', 'Name a historical event of the 1700s', 1700, 1799],
    ['1800s', 'Name a historical event of the 1800s', 1800, 1899],
    ['1900s', 'Name a historical event of the 20th century', 1900, 1999],
    ['1900-1945', 'Name a historical event between 1900 and 1945', 1900, 1945],
    ['1946-1999', 'Name a historical event between 1946 and 1999', 1946, 1999],
  ];
  for (const [id, text, from, to, hint] of EVENT_ERAS) {
    add('history', 'h-event-era', `h-ev-era-${id}`, text, { kinds: ANY, where: yearRule(from, to) }, ev({ hint: hint || `Wars, battles, treaties, disasters and more from ${from} to ${to}` }));
  }
  // Other events.
  add('history', 'h-event', 'h-ev-revolution', 'Name a revolution', { kinds: ANY, where: { tag: 'revolution' } }, ev({ hint: 'Political revolutions' }));
  add('history', 'h-event', 'h-ev-rebellion', 'Name a rebellion or uprising', { kinds: ANY, where: { anyTag: ['rebellion', 'mutiny'], yearTo: 1999 } }, ev({ hint: 'Before 2000' }));
  add('history', 'h-event', 'h-ev-coup', "Name a coup d'état", { kinds: ANY, where: { tag: 'coup', yearTo: 1999 } }, ev({ hint: 'Successful or not, before 2000' }));
  add('history', 'h-event', 'h-ev-assassination', 'Name a famous assassination', { kinds: EV, where: { tag: 'assassination', yearTo: 1999 } }, ev({ hint: 'Before 2000' }));
  add('history', 'h-event', 'h-ev-expedition', 'Name a famous expedition', { kinds: EV, where: { tag: 'expedition' } }, ev({ hint: 'Voyages, explorations and treks' }));
  add('history', 'h-event', 'h-ev-goldrush', 'Name a gold rush', { kinds: EV, where: { tag: 'goldrush' } }, ev({ min: 5 }));
  add('history', 'h-event', 'h-ev-mutiny', 'Name a mutiny', { kinds: ANY, where: { tag: 'mutiny', yearTo: 1999 } }, ev({ min: 6, hint: 'Before 2000' }));
  add('history', 'h-treaty', 'h-ev-treaty', 'Name a treaty', { kinds: ANY, where: { tag: 'treaty' } }, ev({ hint: 'Treaties, pacts and conventions' }));
  add('history', 'h-treaty', 'h-ev-peace', 'Name a peace treaty', { kinds: ANY, where: { tag: 'peace' } }, ev({ hint: 'Treaties that ended a war' }));
  add('history', 'h-treaty', 'h-ev-treaty-old', 'Name a treaty signed before 1800', { kinds: ANY, where: { tag: 'treaty', yearTo: 1799 } }, ev());
  add('history', 'h-treaty', 'h-ev-treaty-1900s', 'Name a treaty of the 20th century', { kinds: ANY, where: { tag: 'treaty', yearFrom: 1900, yearTo: 1999 } }, ev({ hint: 'Signed between 1900 and 1999' }));
  add('history', 'h-disaster', 'h-ev-earthquake', 'Name a historic earthquake', { kinds: EV, where: { tag: 'earthquake' } }, ev({ hint: 'Earthquakes with their own names in history' }));
  add('history', 'h-disaster', 'h-ev-eruption', 'Name a famous volcanic eruption', { kinds: EV, where: { tag: 'eruption' } }, ev());
  add('history', 'h-disaster', 'h-ev-tsunami', 'Name a historic tsunami', { kinds: EV, where: { tag: 'tsunami' } }, ev({ min: 6 }));
  add('history', 'h-disaster', 'h-ev-epidemic', 'Name an epidemic or pandemic', { kinds: EV, where: { tag: 'epidemic' } }, ev({ hint: 'Outbreaks, plagues and pandemics' }));
  add('history', 'h-disaster', 'h-ev-shipwreck', 'Name a famous shipwreck', { kinds: ANY, where: { tag: 'shipwreck' } }, ev({ hint: 'Before 1950' }));
  add('history', 'h-disaster', 'h-ev-fire', 'Name a great fire', { kinds: EV, where: { tag: 'fire' } }, ev({ hint: 'City and building fires before 1950' }));
  add('history', 'h-era-events', 'h-ev-coldwar', 'Name an event of the Cold War', { kinds: ANY, where: { tag: 'coldwar' } }, ev({ hint: 'Crises, wars, treaties and more, 1947–1991' }));
  add('history', 'h-era-events', 'h-ev-frenchrev', 'Name an event of the French Revolution', { kinds: ANY, where: { tag: 'frenchrev' } }, ev());
  add('history', 'h-era-events', 'h-ev-russianrev', 'Name an event of the Russian Revolution', { kinds: ANY, where: { tag: 'russianrev' } }, ev({ min: 6 }));
  add('history', 'h-era-events', 'h-ev-amrev', 'Name an event of the American Revolution', { kinds: ANY, where: { anyTag: ['amrevolution', 'amrevwar'] } }, ev());
}

// ------------------------------------------------------------------ count
const kept = [];
const dropped = [];
// A prompt needs enough answers, and at least one that players would know:
// otherwise "most common answers" is just a list of equally obscure names.
const MIN_TOP_FAME = 20;
// History prompts need an answer most players would know (a famous battle,
// not a skirmish in a war few have heard of). Below this they're retired.
const EASY_FAME = { history: 61 };
const easyEnough = (p, top) => top >= (EASY_FAME[p.cat] ?? MIN_TOP_FAME);
const obscure = [];
for (const p of prompts) {
  const groups = answerGroups(atlas, compileRule(p.rule));
  const n = groups.size;
  let topFame = 0;
  for (const g of groups.values()) topFame = Math.max(topFame, g.e.fame);
  if (n < p.min) dropped.push(`${p.id}(${n})`);
  else if (!easyEnough(p, topFame)) obscure.push(`${p.id}(${topFame})`);
  else kept.push({ id: p.id, cat: p.cat, family: p.family, text: p.text, hint: p.hint || undefined, rule: p.rule, n, top: topFame, since: p.since || undefined });
}
// Freeze the categories that are already live (see the note at the top).
const outFile = path.join(dataDir, 'prompts.json');
const before = !process.argv.includes('--unfreeze') && fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, 'utf8')) : [];
const frozenCats = new Set(before.map((p) => p.cat));
const fresh = new Map(kept.map((p) => [p.id, p]));
const beforeIds = new Set(before.map((b) => b.id));
// A family is in use once its start day has come. (Every daily already out,
// and tomorrow's, is checked below to come out the same.)
const familySince = new Map();
for (const b of before) familySince.set(b.family, Math.min(familySince.get(b.family) ?? Infinity, b.since ?? 1));
const historyFamilies = new Set(before.filter((b) => b.cat === 'history').map((b) => b.family));
// The History daily uses every history family from its first day.
const inUse = (family) => familySince.has(family)
  && (familySince.get(family) <= dayNumber() || (historyFamilies.has(family) && dayNumber() >= HISTORY_DAILY_FROM));
// New prompts join a frozen category only as a new family with a start day,
// or in a family whose start day hasn't come yet. Others are held back: a new
// member would change its family's share of days, and so dailies already out.
const joining = kept.filter((p) => frozenCats.has(p.cat) && !beforeIds.has(p.id) && p.since && !inUse(p.family));
const heldBack = kept.filter((p) => frozenCats.has(p.cat) && !beforeIds.has(p.id) && !joining.includes(p)).map((p) => p.id);

// The days already out (and tomorrow's) can't change. From the day after,
// prompts can be reworded or retired.
const lastOut = dayNumber() + 1;
const released = new Set();
if (before.length) {
  for (let d = 1; d <= lastOut; d++) for (const p of dailyPrompts(before, d)) released.add(p.id);
  for (let d = HISTORY_DAILY_FROM; d <= lastOut; d++) for (const p of historyDailyPrompts(before, d)) released.add(p.id);
}
// Prompts whose wording was a trap or too narrow, fixed before any daily used
// them. Id, category and family stay the same, so the schedule does too.
const REWORDED = new Set([
  'h-p-painter', 'h-p-philosopher', 'h-p-composer', 'h-ev-nonmil', 'h-lost-ancient', 'h-lost-medieval',
  'h-part-british', 'h-part-spanish', 'h-part-french', 'h-part-portuguese',
]);
// Every prompt, fresh or frozen, with how famous its best-known answer is now.
const bestNow = new Map();
for (const p of prompts) {
  let top = 0;
  for (const g of answerGroups(atlas, compileRule(p.rule)).values()) top = Math.max(top, g.e.fame);
  bestNow.set(p.id, top);
}
const defined = new Map(prompts.map((p) => [p.id, p]));
const retiredNow = [];
const final = [
  ...before.map((b) => {
    const now = fresh.get(b.id);
    const out = { ...b, rule: { ...b.rule } };
    // A released treasure stays put while it is still a valid answer.
    out.oldGem = out.rule.gem;
    delete out.rule.gem;
    if (REWORDED.has(b.id) && (b.text !== defined.get(b.id)?.text || JSON.stringify(b.rule.kinds) !== JSON.stringify(defined.get(b.id)?.rule.kinds) || JSON.stringify(b.rule.where) !== JSON.stringify(defined.get(b.id)?.rule.where))) {
      const d = defined.get(b.id);
      if (!d) throw new Error(`${b.id}: reworded but no longer defined`);
      if (released.has(b.id)) throw new Error(`${b.id}: already in a daily, so it can't be reworded`);
      if (d.cat !== b.cat || d.family !== b.family) throw new Error(`${b.id}: rewording can't move it to another family`);
      out.text = d.text;
      out.hint = d.hint || undefined;
      out.rule = { ...d.rule };
      delete out.oldGem;
    }
    // `top` set the order a family's prompts are served in: it stays as it
    // was. `best` is how famous the best-known answer is today.
    out.best = bestNow.get(b.id) ?? out.top;
    if (now) out.n = now.n;
    // No obvious answer: not asked any more from the day after tomorrow.
    if (!out.retired && !easyEnough(out, out.best)) {
      out.retired = lastOut + 1;
      retiredNow.push(`${b.id}(${out.best})`);
    }
    return out;
  }),
  ...kept.filter((p) => !frozenCats.has(p.cat)).map((p) => ({ ...p, best: p.top })),
  ...joining.map((p) => ({ ...p, best: p.top })),
];
kept.length = 0;
kept.push(...final);

// X marks the spot: one buried treasure per prompt, picked from the estimate.
for (const p of kept) {
  const rule = compileRule(p.rule);
  // Only names that typing them reaches: "Sudbury" must not mean Greater Sudbury.
  const reachable = (g) => {
    const m = matchGuess(atlas, rule, g.name);
    return m.status === 'correct' && (m.e.k ?? key(m.e.name)) === key(g.name);
  };
  const groups = answerGroups(atlas, rule);
  const old = p.oldGem && groups.get(key(p.oldGem));
  delete p.oldGem;
  // No treasure from this century's wars and events.
  const settled = (g) => !['battle', 'war', 'event'].includes(g.e.kind) || (g.e.start ?? g.e.end ?? 0) < 2000;
  const gem = old && reachable(old) ? old.name : pickGem(p.id, groups, (g) => settled(g) && reachable(g));
  if (gem) p.rule.gem = gem;
}

// A treasure in a daily already out (or tomorrow's) can't move.
const beforeById = new Map(before.map((b) => [b.id, b]));
for (const p of kept) {
  const was = released.has(p.id) && beforeById.get(p.id)?.rule.gem;
  if (was && p.rule.gem !== was) throw new Error(`${p.id}: released treasure would change from ${was} to ${p.rule.gem}`);
}

const ids = new Set();
for (const p of kept) {
  if (ids.has(p.id)) throw new Error(`Duplicate prompt id ${p.id}`);
  ids.add(p.id);
}
// Every daily already out, and tomorrow's, must come out exactly as before.
if (before.length) {
  for (let d = 1; d <= dayNumber() + 1; d++) {
    const was = dailyPrompts(before, d).map((p) => p.id).join(' ');
    const now = dailyPrompts(kept, d).map((p) => p.id).join(' ');
    if (was !== now) throw new Error(`daily #${d} would change:\n  ${was}\n  ${now}`);
  }
  for (let d = HISTORY_DAILY_FROM; d <= dayNumber() + 1; d++) {
    const was = historyDailyPrompts(before, d).map((p) => p.id).join(' ');
    const now = historyDailyPrompts(kept, d).map((p) => p.id).join(' ');
    // Before the History daily existed, there was nothing to keep the same.
    if (was && was !== now) throw new Error(`History daily for day ${d} would change:\n  ${was}\n  ${now}`);
  }
}
fs.writeFileSync(outFile, JSON.stringify(kept, null, 0));
const byCat = {};
for (const p of kept) byCat[p.cat] = (byCat[p.cat] || 0) + 1;
const fams = new Set(kept.map((p) => p.family));
console.log(`prompts: ${kept.length} kept in ${fams.size} families`, byCat);
console.log(`dropped (too few answers): ${dropped.length}`);
console.log(`dropped (no well-known answer): ${obscure.join(' ') || 'none'}`);
if (frozenCats.size) console.log(`frozen categories: ${[...frozenCats].join(', ')}; held back: ${heldBack.join(' ') || 'none'}`);
if (retiredNow.length) console.log(`retired (no obvious answer) from day ${lastOut + 1}: ${retiredNow.join(' ')}`);
if (joining.length) console.log(`joining from a later day: ${joining.length} prompts in ${new Set(joining.map((p) => p.family)).size} new families`);
if (process.argv.includes('--verbose')) {
  console.log(dropped.join(' '));
  for (const p of kept) console.log(String(p.n).padStart(6), p.id, '|', p.text);
}
