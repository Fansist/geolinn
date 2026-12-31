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
import { buildAtlas, compileRule, answerGroups, pickGem, matchGuess, dailyPrompts, historyDailyPrompts, HISTORY_DAILY_FROM, themeDailyPrompts, THEME_DAILY_FROM, LAUNCH, CONTINENTS, MAP_FROM, PICTURE_FROM, weightOf } from '../js/engine.js';
import { key } from '../js/text.js';
import { letters } from '../js/text.js';
import { viewFor } from '../js/geo.js';
import { WORLD_CUP_HOSTS, OLYMPIC_HOSTS, CARIBBEAN_ISLAND_COUNTRIES, US_PRESIDENTS_BY_ERA } from './prompt-lists.mjs';
import { OLYMPIC_LIKELY, FORMER_CAPITAL_KNOWN, worldWarsBoost } from './history-lists.mjs';
import { coloniesOf } from './colonies.mjs';
import { GROUPS, REALMS, MONARCHIES, INDEPENDENCE, COASTS, RIVERS, RANGES, FLAG_SYMBOLS, MORE_CAPITALS } from './country-lists.mjs';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const dataDir = process.argv.includes('--data') ? process.argv[process.argv.indexOf('--data') + 1] : path.join(root, 'data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));
const raw = { countries: read('countries.json'), states: read('states.json'), cities: read('cities.json'), physical: read('physical.json') };
if (fs.existsSync(path.join(dataDir, 'history.json'))) raw.history = read('history.json');
if (fs.existsSync(path.join(dataDir, 'events.json'))) raw.events = read('events.json');
const atlas = buildAtlas(raw);

const prompts = [];
function add(cat, family, id, text, rule, { hint = '', min = 8, since = null, base = null, of = null, show = null } = {}) {
  prompts.push({ cat, family, id, text, hint, rule, min, since, base, of, show });
}
const slug = (s) => letters(s).slice(0, 24);
// Countries whose question about ancient sites came with the second batch
// (h-anc2-JP). It keeps that id however many sites are added: h-ancient-JP would
// ask the same thing again, and h-ancient-AF and -SA are Africa and South America.
const ANCIENT_LATER = ['AF', 'AM', 'AT', 'CA', 'CY', 'HR', 'ID', 'IE', 'JP', 'LY', 'MA', 'MT', 'RS', 'SA', 'SD', 'TH'];
const byKey = (likely) => likely && Object.fromEntries(Object.entries(likely).map(([name, times]) => [key(name), times]));
// Olympic hosts come up as often as OLYMPIC_LIKELY says, whatever their fame.
function hostBoost(...seasons) {
  const share = new Map();
  // By name: the smaller Atlantas count as Atlanta.
  const hosts = new Map();
  for (const e of atlas.byKind.get('city')) if (e.tags && e.w > (hosts.get(key(e.name))?.w || 0)) hosts.set(key(e.name), e);
  for (const season of seasons) {
    const likely = OLYMPIC_LIKELY[season.slice(3)];
    for (const e of hosts.values()) {
      if (!e.tags.includes(season)) continue;
      const winterToo = seasons.length > 1 && season === 'olywinter' ? 0.5 : 1;
      share.set(e, (share.get(e) || 0) + (likely[e.name] ?? OLYMPIC_LIKELY.other) * winterToo);
    }
  }
  const top = Math.max(...[...share.keys()].map((e) => e.w));
  return Object.fromEntries([...share].map(([e, times]) => [key(e.name), +((times * top) / e.w / 10).toPrecision(2)]));
}
const CONT_LIST = ['EU', 'AS', 'AF', 'NA', 'SA', 'OC'];
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');
const U = (l) => l.toUpperCase();
const countries = raw.countries.filter((c) => c.kind === 'country');
const country = (a3) => countries.find((c) => c.a3 === a3);
const countryNameIn = (c) => (['USA', 'GBR', 'NLD', 'PHL', 'ARE', 'COD', 'CAF', 'DOM', 'GMB', 'BHS'].includes(c.a3) ? `the ${c.name}` : c.name);
const C = ['country'];
const CITY = ['city'];
const NEW_FAMILIES_FROM = 6; // 20 December 2026
// The big batch of new families (flags, languages, more countries and
// history) joins on this day. It must still be at least two days ahead when
// the batch is merged.
const MORE_FROM = 10; // 24 December 2026
const FLAG_COLOURS = JSON.parse(fs.readFileSync(path.join(root, 'tools/flag-colours.json'), 'utf8'));
// The measurement misses a large star or emblem in another colour and misreads
// a few shades: fixed by hand against each flag.
const FLAG_FIXES = {
  ARM: ['-yellow', '+orange'], // red, blue and apricot
  BFA: ['+yellow'], CHN: ['+yellow'], SSD: ['+yellow'], // big yellow stars
  GHA: ['+black'], GNB: ['+black'], // the black star
  MAR: ['+green'], // the green pentagram
  DJI: ['+white'], TWN: ['+white'], WSM: ['+white'],
  KAZ: ['-green'], // sky blue and gold
  MOZ: ['-blue', '+green'], // green, black, yellow, red and white
};
for (const [a3, fixes] of Object.entries(FLAG_FIXES)) {
  for (const f of fixes) {
    const k = f.slice(1);
    FLAG_COLOURS[a3] = f[0] === '+' ? [...new Set([...(FLAG_COLOURS[a3] || []), k])] : (FLAG_COLOURS[a3] || []).filter((x) => x !== k);
  }
}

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
  ['MidEast', 'the Middle East', { in: 'BHR CYP EGY IRN IRQ ISR JOR KWT LBN OMN QAT SAU SYR TUR ARE YEM'.split(' ') }],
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
// Winter sports countries come to mind more than their fame says.
const WINTER_BOOST = { NOR: 4, CHE: 2.5, AUT: 2.5, CAN: 1.5 };
for (const [slug, text, hosts, boost] of [
  ['worldcup-men', "Name a country that has hosted the men's FIFA World Cup", WORLD_CUP_HOSTS.men],
  ['worldcup-women', "Name a country that has hosted the women's FIFA World Cup", WORLD_CUP_HOSTS.women],
  ['olympics-summer', 'Name a country that has hosted the Summer Olympics', OLYMPIC_HOSTS.summer],
  ['olympics-winter', 'Name a country that has hosted the Winter Olympics', OLYMPIC_HOSTS.winter, WINTER_BOOST],
]) {
  add('countries', 'c-sports-hosts', `c-host-${slug}`, text,
    { kinds: C, where: { in: hosts }, keepKnownNames: true, ...(boost ? { boost } : {}) },
    { since: NEW_FAMILIES_FROM, hint: "Co-hosts count. Use the venue's country today." });
}
add('countries', 'c-island-regions', 'c-island-caribbean', 'Name an island country in the Caribbean',
  { kinds: C, where: { in: CARIBBEAN_ISLAND_COUNTRIES }, keepKnownNames: true },
  { since: NEW_FAMILIES_FROM, hint: 'Independent countries that lie on islands, including shared islands' });

// ------------------------------------------------- more countries (MORE_FROM)
{
  const more = (family, id, text, where, o = {}) => add('countries', family, id, text, { kinds: C, where }, { since: MORE_FROM, min: 3, ...o });
  const a3s = (f) => countries.filter(f).map((c) => c.a3);
  const inCont = (ct) => (c) => c.continents.includes(ct);
  const CONTS = { EU: 'Europe', AS: 'Asia', AF: 'Africa', NA: 'North America', SA: 'South America', OC: 'Oceania' };

  // Neighbours of every country not already asked about.
  for (const c of countries) {
    if (c.borders.length >= 3 && !(c.borders.length >= 4 && c.fame >= 72)) {
      more('c-borders-more', `c-border2-${c.a3}`, `Name a country that borders ${countryNameIn(c)}`, { borders: c.a3 }, { hint: 'Land borders' });
    }
  }
  // Letters, by continent.
  for (const [ct, name] of Object.entries(CONTS)) {
    for (const l of LETTERS) {
      const n = countries.filter((c) => c.continents.includes(ct) && letters(c.name).startsWith(l)).length;
      if (n >= 3) more('c-start-continent', `c-start-${ct}-${l}`, `Name a country in ${name} starting with ${U(l)}`, { continent: ct, start: l });
    }
  }
  for (const e of ['a', 'e', 'i', 'n', 's', 'ria', 'nia', 'ana', 'go']) {
    more('c-end-more', `c-end2-${e}`, `Name a country ending in "${e}"`, { end: e }, { min: 5 });
  }
  for (const l of ['z', 'k', 'j', 'v', 'w', 'x', 'q']) {
    more('c-contains', `c-has-${l}`, `Name a country with the letter ${U(l)} in its name`, { contains: l }, { min: 4 });
  }
  // Capitals by their first letter (a country with two capitals counts for both).
  for (const l of LETTERS) {
    const list = a3s((c) => c.a3 !== 'ISR' && [...(c.capital || []), ...(MORE_CAPITALS[c.a3] || [])].some((cap) => letters(cap).startsWith(l)));
    if (list.length >= 5) more('c-capital-letter', `c-cap-start-${l}`, `Name a country whose capital starts with ${U(l)}`, { in: list }, { hint: 'The capital city, not the country' });
  }
  // Regions.
  const SUBREGIONS = [
    // UN M49 regions for Europe (https://unstats.un.org/unsd/methodology/m49/).
    ['WEurope', 'Western Europe', { in: 'AUT BEL FRA DEU LIE LUX MCO NLD CHE'.split(' ') }],
    ['EEurope', 'Eastern Europe', { in: 'BLR BGR CZE HUN MDA POL ROU RUS SVK UKR'.split(' ') }],
    ['SEurope', 'Southern Europe', { in: 'ALB AND BIH HRV GRC ITA UNK MLT MNE MKD PRT SMR SRB SVN ESP VAT'.split(' ') }],
    ['NEurope', 'Northern Europe', { in: 'DNK EST FIN ISL IRL LVA LTU NOR SWE GBR'.split(' ') }],
    ['SAfrica', 'Southern Africa', { subregion: 'Southern Africa' }], ['MAfrica', 'Central Africa', { subregion: 'Middle Africa' }],
    ['WAsia', 'Western Asia', { in: a3s((c) => c.subregion === 'Western Asia' || c.a3 === 'CYP') }], ['Melanesia', 'Melanesia', { subregion: 'Melanesia' }],
    ['Polynesia', 'Polynesia', { subregion: 'Polynesia' }], ['Micronesia', 'the Micronesia region', { subregion: 'Micronesia' }],
    ['Balkans', 'the Balkans', { in: 'ALB BIH BGR HRV GRC UNK MNE MKD ROU SRB SVN'.split(' ') }],
    ['Baltics', '', { in: ['EST', 'LVA', 'LTU'] }],
    ['Benelux', '', { in: ['BEL', 'NLD', 'LUX'] }],
    ['Scandinavia', 'Scandinavia', { in: ['DNK', 'NOR', 'SWE'] }],
    ['HornAfrica', 'the Horn of Africa', { in: ['DJI', 'ERI', 'ETH', 'SOM'] }],
    ['Maghreb', 'the Maghreb', { in: ['DZA', 'LBY', 'MRT', 'MAR', 'TUN'] }],
    ['Levant', 'the Levant', { in: ['ISR', 'JOR', 'LBN', 'SYR'] }],
    ['Caucasus', 'the Caucasus', { in: ['ARM', 'AZE', 'GEO'] }],
  ];
  const REGION_TEXT = { Baltics: 'Name one of the Baltic states', Benelux: 'Name a Benelux country', Scandinavia: 'Name a Scandinavian country' };
  for (const [id, name, where] of SUBREGIONS) {
    more('c-region-more', `c-reg2-${id}`, REGION_TEXT[id] || `Name a country in ${name}`, where, { hint: /Europe$/.test(name) ? 'UN geographic regions' : '' });
  }
  // Languages: more of them, and by continent.
  for (const lang of ['Italian', 'Swahili', 'Dutch', 'Malay', 'Chinese', 'Tamil', 'Serbian', 'Tswana', 'Guaraní', 'Quechua', 'Greek', 'Turkish', 'Korean', 'Swedish', 'Albanian', 'Croatian', 'Afrikaans']) {
    more('c-language-more', `c-lang2-${slug(lang)}`, `Name a country where ${lang} is an official language`, { language: lang }, { min: 2, hint: 'Official at the national level' });
  }
  for (const [lang, cts] of [['English', ['AF', 'AS', 'NA', 'OC', 'EU']], ['French', ['AF', 'EU', 'NA']], ['Spanish', ['SA', 'NA']], ['Arabic', ['AF', 'AS']], ['Portuguese', ['AF']], ['German', ['EU']]]) {
    for (const ct of cts) more('c-language-more', `c-lang2-${slug(lang)}-${ct}`, `Name a country in ${CONTS[ct]} where ${lang} is an official language`, { language: lang, continent: ct }, { min: 3 });
  }
  // Currencies by name (ISO 4217 names): the country's own or one it uses officially.
  const CURRENCY_NAMES = {
    dollar: 'USD CAD AUD NZD SGD HKD TWD JMD BSD BBD BZD BMD BND FJD GYD LRD NAD SBD SRD TTD XCD ZWL KYD TVD KID',
    franc: 'CHF XOF XAF XPF BIF CDF DJF GNF KMF RWF MGA',
    pound: 'GBP EGP LBP SDG SSP SYP FKP GIP SHP',
    dinar: 'DZD BHD IQD JOD KWD LYD RSD TND', // the Macedonian denar is not a dinar
    peso: 'ARS CLP COP CUP DOP MXN PHP UYU',
    rupee: 'INR PKR LKR NPR MUR SCR',
    shilling: 'KES UGX TZS SOS',
    krone: 'DKK NOK SEK ISK',
    riyal: 'SAR QAR OMR YER IRR',
    dirham: 'AED MAD',
  };
  // Malagasy ariary is not a franc.
  CURRENCY_NAMES.franc = CURRENCY_NAMES.franc.replace(' MGA', '');
  const CURRENCY_TEXT = { krone: 'a krone or krona', riyal: 'a riyal or rial', dirham: 'a dirham' };
  for (const [name, list] of Object.entries(CURRENCY_NAMES)) {
    more('c-currency-name', `c-cur2-${name}`, `Name a country whose currency is ${CURRENCY_TEXT[name] || `a ${name}`}`, { currency: list.split(' ') }, { hint: 'Its own, or one it uses officially', min: 4 });
  }
  // Groups and alliances.
  const GROUP_TEXT = [
    ['nato', 'Name a member of NATO', ''], ['commonwealth', 'Name a member of the Commonwealth of Nations', ''],
    ['opec', 'Name a member of OPEC', 'Oil exporters, current members'], ['asean', 'Name a member of ASEAN', 'Association of Southeast Asian Nations'],
    ['arableague', 'Name a member of the Arab League', ''], ['g20', 'Name a country in the G20', 'The 19 member countries'],
    ['g7', 'Name a country in the G7', ''], ['unscPermanent', 'Name a permanent member of the UN Security Council', ''],
    ['schengen', 'Name a country in the Schengen Area', 'Passport-free travel in Europe'], ['gcc', 'Name a member of the Gulf Cooperation Council', ''],
  ];
  for (const [g, text, hint] of GROUP_TEXT) more('c-groups-more', `c-group-${g}`, text, { in: GROUPS[g] }, { hint, min: 4 });
  for (const ct of ['AF', 'AS', 'NA', 'OC']) {
    more('c-groups-more', `c-group-commonwealth-${ct}`, `Name a Commonwealth country in ${CONTS[ct]}`, { in: GROUPS.commonwealth, continent: ct }, { min: 4 });
  }
  more('c-groups-more', 'c-group-nato-east', 'Name a NATO member that was in the Warsaw Pact or the Soviet Union', { in: 'ALB BGR CZE EST HUN LVA LTU POL ROU SVK'.split(' ') }, { min: 4 });
  // Government.
  more('c-government', 'c-gov-monarchy', 'Name a country with a king, queen or other monarch', { in: MONARCHIES }, { hint: 'As head of state today, Charles III\'s realms included' });
  more('c-government', 'c-gov-realm', 'Name a country where Charles III is king', { in: REALMS }, { hint: 'The United Kingdom and the Commonwealth realms' });
  for (const ct of ['EU', 'AS']) more('c-government', `c-gov-monarchy-${ct}`, `Name a monarchy in ${CONTS[ct]}`, { in: MONARCHIES, continent: ct }, { hint: 'A king, queen, emir, sultan or other monarch as head of state' });
  for (const ct of ['EU', 'AF', 'AS', 'SA', 'NA', 'OC']) {
    more('c-government', `c-gov-republic-${ct}`, `Name a republic in ${CONTS[ct]}`, { in: a3s((c) => !MONARCHIES.includes(c.a3)), continent: ct }, { hint: 'A country with no monarch as head of state' });
  }
  // Seas, rivers and mountain ranges.
  const COAST_TEXT = {
    mediterranean: 'the Mediterranean Sea', baltic: 'the Baltic Sea', black: 'the Black Sea', caspian: 'the Caspian Sea', red: 'the Red Sea',
    persian: 'the Persian Gulf', north: 'the North Sea', adriatic: 'the Adriatic Sea',
  };
  for (const [k, sea] of Object.entries(COAST_TEXT)) more('c-coast', `c-coast-${k}`, `Name a country with a coast on ${sea}`, { in: COASTS[k] });
  more('c-coast', 'c-coast-pacificAmericas', 'Name a country in the Americas with a Pacific coast', { in: COASTS.pacificAmericas });
  more('c-coast', 'c-coast-atlanticAfrica', 'Name an African country with an Atlantic coast', { in: COASTS.atlanticAfrica }, { hint: 'Island countries count' });
  for (const [river, list] of Object.entries(RIVERS)) more('c-river-range', `c-river-${slug(river)}`, `Name a country the ${river} flows through`, { in: list }, { hint: 'Its main stream' });
  for (const [range, list] of Object.entries(RANGES)) more('c-river-range', `c-range-${slug(range)}`, `Name a country the ${range} run through`, { in: list });
  // Size, by continent.
  for (const ct of ['EU', 'AS', 'AF', 'SA']) more('c-size-more', `c-pop50-${ct}`, `Name a country in ${CONTS[ct]} with over 50 million people`, { continent: ct, minPop: 50e6 });
  for (const ct of ['EU', 'NA', 'OC', 'AF']) more('c-size-more', `c-popsmall-${ct}`, `Name a country in ${CONTS[ct]} with fewer than 1 million people`, { continent: ct, maxPop: 1e6 });
  for (const ct of ['AF', 'AS', 'SA']) more('c-size-more', `c-area1m-${ct}`, `Name a country in ${CONTS[ct]} larger than 1 million km²`, { continent: ct, minArea: 1e6 }, { hint: 'About 386,000 square miles' });
  more('c-size-more', 'c-area-small', 'Name a country smaller than 1,000 km²', { in: a3s((c) => c.area > 0 && c.area < 1000) }, { hint: 'About 386 square miles' });
  // Flags: colours (measured from the flag drawings) and what is on them.
  const COLOUR_TEXT = { red: 'red', orange: 'orange', yellow: 'yellow or gold', green: 'green', blue: 'blue', white: 'white', black: 'black' };
  const FLAG_HINT = 'As one of its main colours or a big star, not just in a small emblem';
  const hasColours = (...ks) => a3s((c) => ks.every((k) => FLAG_COLOURS[c.a3]?.includes(k)));
  for (const [k, words] of Object.entries(COLOUR_TEXT)) {
    more('c-flag-colour', `c-flag-${k}`, `Name a country whose flag has ${words} on it`, { in: hasColours(k) }, { hint: FLAG_HINT });
  }
  for (const [ct, ks] of Object.entries({ EU: ['red', 'blue', 'green', 'yellow', 'white'], AF: ['red', 'green', 'yellow', 'blue', 'black'], AS: ['red', 'green', 'blue', 'white', 'yellow'], NA: ['red', 'blue', 'yellow', 'green'], SA: ['red', 'blue', 'yellow'], OC: ['red', 'blue', 'white'] })) {
    for (const k of ks) more('c-flag-colour', `c-flag-${k}-${ct}`, `Name a country in ${CONTS[ct]} whose flag has ${COLOUR_TEXT[k]} on it`, { in: hasColours(k), continent: ct }, { hint: FLAG_HINT });
  }
  const only = (...ks) => a3s((c) => FLAG_COLOURS[c.a3] && FLAG_COLOURS[c.a3].length === ks.length && ks.every((k) => FLAG_COLOURS[c.a3].includes(k)));
  more('c-flag-mix', 'c-flag-rwb', 'Name a country whose flag is red, white and blue', { in: only('red', 'white', 'blue') }, { hint: 'Those three main colours and no others' });
  more('c-flag-mix', 'c-flag-rw', 'Name a country whose flag is only red and white', { in: only('red', 'white') }, { hint: 'Its main colours, small emblems aside' });
  more('c-flag-mix', 'c-flag-two', 'Name a country whose flag has just two colours', { in: a3s((c) => FLAG_COLOURS[c.a3]?.length === 2) }, { hint: 'Its main colours, small emblems aside' });
  more('c-flag-mix', 'c-flag-gyr', 'Name a country whose flag has green, yellow and red', { in: hasColours('green', 'yellow', 'red') }, { hint: 'The Pan-African colours, among others' });
  more('c-flag-mix', 'c-flag-gw', 'Name a country whose flag is only green and white', { in: only('green', 'white') });
  more('c-flag-mix', 'c-flag-by', 'Name a country whose flag is only blue and yellow', { in: only('blue', 'yellow') });
  const SYMBOL_TEXT = {
    star: ['Name a country with a star on its flag', 'Stars of any shape, in emblems too'],
    crescent: ['Name a country with a crescent moon on its flag', ''],
    sun: ['Name a country with a sun on its flag', 'A sun drawn with rays'],
    nordicCross: ['Name a country whose flag has a Nordic cross', 'The cross set towards the pole'],
    unionJack: ['Name a country with the Union Jack on its flag', ''],
    cross: ['Name a country with a cross on its flag', "Crosses of any shape, the Union Jack's included"],
    bird: ['Name a country with a bird on its flag', 'Eagles, parrots and others, in emblems too'],
    animal: ['Name a country with an animal on its flag', 'Birds, lions, dragons and more, in emblems too'],
    weapon: ['Name a country with a weapon on its flag', 'Swords, spears, guns and more'],
    triangle: ['Name a country with a triangle on its flag', 'Usually at the side by the pole'],
    plant: ['Name a country with a tree, leaf or plant on its flag', 'In emblems too'],
    verticalThree: ['Name a country whose flag has three vertical stripes', 'Three bands side by side, emblems included'],
    horizontalThree: ['Name a country whose flag has three horizontal stripes', 'Three bands across, emblems included'],
  };
  for (const [k, [text, hint]] of Object.entries(SYMBOL_TEXT)) more('c-flag-symbol', `c-flag-${k}`, text, { in: FLAG_SYMBOLS[k] }, { hint });
  for (const ct of ['AF', 'AS']) more('c-flag-symbol', `c-flag-star-${ct}`, `Name a country in ${CONTS[ct]} with a star on its flag`, { in: FLAG_SYMBOLS.star, continent: ct }, { hint: 'Stars of any shape, in emblems too' });
}

// ---------------------------------------------------------------- cities
const CITY_HINT = 'Small towns count too';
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
add('us', 'us-city', 'us-city-any', 'Name a US city', USC, { hint: CITY_HINT });
// States that share their name with a country or a bigger city.
const SHARED_NAME = new Set(['GA', 'NY', 'WA']);
const STATE_HINT = 'The US state. Small towns count too';
for (const s of raw.states) add('us', 'us-city-state', `us-city-${s.code}`, `Name a city in ${s.name}`, { kinds: CITY, where: { country: 'US', state: s.code } }, { hint: SHARED_NAME.has(s.code) ? STATE_HINT : CITY_HINT, min: 30 });
for (const l of LETTERS) add('us', 'us-city-start', `us-city-start-${l}`, `Name a US city starting with ${U(l)}`, { kinds: CITY, where: { country: 'US', start: l } }, { hint: CITY_HINT, min: 60 });
add('us', 'us-city', 'us-city-100k', 'Name a US city with over 100,000 people', { kinds: CITY, where: { country: 'US', minPop: 100000 } }, { hint: 'City proper' });
for (const e of ['ville', 'ton', 'burg', 'field', 'wood', 'port', 'dale', 'land', 'view', 'ford', 'city']) {
  add('us', 'us-city-end', `us-city-end-${e}`, `Name a US city ending in "-${e}"`, { kinds: CITY, where: { country: 'US', end: e } }, { hint: CITY_HINT, min: 20 });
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
  add('history', 'h-lost-era', 'h-lost-medieval', 'Name a medieval kingdom or state', { kinds: PC, where: { yearTo: 1499, endFrom: 500 } }, { hint: 'Founded before 1500 and still there after 500' });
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
  add('history', 'h-olympics', 'h-oly-summer', 'Name a city that has hosted the Summer Olympics', { kinds: CITY, where: { tag: 'olysummer' }, boost: hostBoost('olysummer') }, { hint: 'Past and planned hosts', min: 5 });
  add('history', 'h-olympics', 'h-oly-winter', 'Name a city that has hosted the Winter Olympics', { kinds: CITY, where: { tag: 'olywinter' }, boost: hostBoost('olywinter') }, { hint: 'Past and planned hosts', min: 5 });
  add('history', 'h-olympics', 'h-oly-any', 'Name an Olympic host city', { kinds: CITY, where: { anyTag: ['olysummer', 'olywinter'] }, boost: hostBoost('olysummer', 'olywinter') }, { hint: 'Summer or Winter, past and planned', min: 5 });
  add('history', 'h-formercap', 'h-formercap', 'Name a former capital city', { kinds: CITY, where: { tag: 'formercap' }, boost: byKey(FORMER_CAPITAL_KNOWN) }, { hint: 'A city that used to be a national capital and is not now' });
  for (const ct of ['EU', 'AS', 'AF']) add('history', 'h-formercap', `h-formercap-${ct}`, `Name a former capital city in ${CONTINENTS[ct]}`, { kinds: CITY, where: { tag: 'formercap', continent: ct }, boost: byKey(FORMER_CAPITAL_KNOWN) }, { hint: 'A city that used to be a national capital and is not now', min: 6 });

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
  const DISPUTED_SITES = ['IL'];
  for (const c of countries) {
    // Countries whose Wikidata ancient-site lists are mostly modern towns.
    if ((siteCount.get(`ancient:${c.a2}`) || 0) >= 25 && !ANCIENT_LATER.includes(c.a2) && !['AL', 'BG', 'PT', 'RO', 'RU', 'UA', 'US', ...DISPUTED_SITES].includes(c.a2)) {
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
  const AT_WAR = ['UA', 'IL', 'SY', 'YE', 'SD', 'SS', 'MM', 'LB', 'SO', 'LY', 'ML', 'CD', 'HT'];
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
      add('history', 'h-battle-place', `h-bt-in-${c.a2}`, `Name a battle fought in ${countryNameIn(c)}`, { kinds: B, where: { country: c.a2 } }, ev({ hint: c.a2 === 'GE' ? 'The country, within its borders today' : 'Within its borders today' }));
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
      add('history', 'h-war-place', `h-war-in-${c.a2}`, `Name a war fought in ${countryNameIn(c)}`, { kinds: W, where: { country: c.a2 }, boost: byKey(worldWarsBoost(c.a2)) }, ev({ hint: 'At least partly within its borders today' }));
    }
  }
  for (const ct of CONT_LIST) add('history', 'h-war-place', `h-war-cont-${ct}`, `Name a war fought in ${CONTINENTS[ct]}`, { kinds: W, where: { continent: ct }, boost: byKey(worldWarsBoost(ct)) }, ev());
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

// --------------------------------------------------- more history (MORE_FROM)
if (raw.history && raw.events) {
  const more = (family, id, text, rule, o = {}) => add('history', family, id, text, rule, { since: MORE_FROM, min: 6, ...o });
  const byA2 = new Map(countries.map((c) => [c.a2, c]));
  const CONTS = { EU: 'Europe', AS: 'Asia', AF: 'Africa', NA: 'North America', SA: 'South America', OC: 'Oceania' };
  const ANY = ['battle', 'war', 'event'];
  const P = ['person'];
  const PC = ['pastcountry'];
  // Never places at war now, nor where a quarter of the battles are from this century.
  const AT_WAR = ['UA', 'IL', 'SY', 'YE', 'SD', 'SS', 'MM', 'LB', 'SO', 'LY', 'ML', 'CD', 'HT', 'AF', 'IQ', 'KP'];
  const battles = atlas.byKind.get('battle') || [];
  const count = (list, keyf) => {
    const m = new Map();
    for (const e of list) for (const k of keyf(e)) m.set(k, (m.get(k) || 0) + 1);
    return m;
  };
  const allBattles = count(battles, (e) => e.ccs);
  const recentBattles = count(battles.filter((e) => (e.start ?? e.end) >= 2000), (e) => e.ccs);
  const settled = (cc) => !AT_WAR.includes(cc) && (recentBattles.get(cc) || 0) < 0.25 * (allBattles.get(cc) || 1);
  const ERAS = [
    ['ancient', 'before 500 AD', null, 499, 'Before 500 AD'],
    ['medieval', 'in the Middle Ages', 500, 1499, 'Between 500 and 1499'],
    ['1500s', 'in the 1500s', 1500, 1599], ['1600s', 'in the 1600s', 1600, 1699], ['1700s', 'in the 1700s', 1700, 1799],
    ['1800s', 'in the 1800s', 1800, 1899], ['1900s', 'in the 20th century', 1900, 1999, 'Between 1900 and 1999'],
  ];
  const yearRule = (from, to) => ({ ...(from != null ? { yearFrom: from } : {}), ...(to != null ? { yearTo: to } : {}) });
  const eraOf = (y) => (y == null ? null : ERAS.find(([, , from, to]) => (from == null || y >= from) && y <= to)?.[0]);
  const yr = (e) => e.start ?? e.end;
  const name = (cc) => countryNameIn(byA2.get(cc));

  // Battles by country (those the first batch left out) and by country and era.
  for (const [cc, n] of allBattles) {
    if (!byA2.get(cc) || !settled(cc)) continue;
    if (n >= 10 && n < 25) more('h-battle-place-more', `h-bt2-in-${cc}`, `Name a battle fought in ${name(cc)}`, { kinds: ['battle'], where: { country: cc } }, { hint: 'Within its borders today' });
  }
  const btInEra = count(battles, (e) => e.ccs.map((cc) => `${cc}:${eraOf(yr(e))}`));
  for (const [k, n] of btInEra) {
    const [cc, era] = k.split(':');
    const e = ERAS.find(([id]) => id === era);
    if (!e || n < 10 || !byA2.get(cc) || !settled(cc)) continue;
    more('h-battle-place-era', `h-bt-in-${cc}-${era}`, `Name a battle fought in ${name(cc)} ${e[1]}`, { kinds: ['battle'], where: { country: cc, ...yearRule(e[2], e[3]) } }, { hint: `Within its borders today, ${era === 'ancient' ? 'before 500 AD' : `between ${e[2]} and ${e[3]}`}` });
  }
  // Battles by continent and era. (Wars span too many places in the data to sort by continent and era.)
  for (const ct of Object.keys(CONTS)) {
    for (const [id, words, from, to, hint] of ERAS) {
      more('h-battle-cont-era', `h-bt-${ct}-${id}`, `Name a battle fought in ${CONTS[ct]} ${words}`, { kinds: ['battle'], where: { continent: ct, ...yearRule(from, to) } }, { hint: hint || `Between ${from} and ${to}`, min: 20 });
    }
  }
  // Historic sites by country, for those the first batch left out.
  const sites = atlas.byKind.get('site') || [];
  const whsIn = count(sites.filter((e) => e.tags.includes('whs')), (e) => e.ccs);
  const ancIn = count(sites.filter((e) => e.tags.includes('ancient')), (e) => e.ccs);
  for (const [cc, n] of whsIn) {
    if (n >= 8 && n < 20 && byA2.get(cc) && cc !== 'IL') more('h-heritage-more', `h-whs2-${cc}`, `Name a World Heritage Site in ${name(cc)}`, { kinds: ['site'], where: { tag: 'whs', country: cc } }, { hint: 'UNESCO World Heritage Sites' });
  }
  for (const [cc, n] of ancIn) {
    if (n >= 10 && (n < 25 || ANCIENT_LATER.includes(cc)) && byA2.get(cc) && !['AL', 'BG', 'PT', 'RO', 'RU', 'UA', 'US', 'IL'].includes(cc)) more('h-ancient-more', `h-anc2-${cc}`, `Name an ancient site in ${name(cc)}`, { kinds: ['site'], where: { tag: 'ancient', country: cc } }, { hint: 'Ancient cities, archaeological sites and ruins' });
  }
  // Former countries by continent and the era they ended. (Not by today's country:
  // the data places many states under a single, sometimes wrong, country.)
  const pcs = atlas.byKind.get('pastcountry') || [];
  for (const ct of Object.keys(CONTS)) {
    for (const [id, , from, to] of ERAS) {
      const text = id === 'ancient' ? `Name an ancient state in ${CONTS[ct]}` : id === 'medieval' ? `Name a medieval kingdom or state in ${CONTS[ct]}` : `Name a former country in ${CONTS[ct]} that ended in the ${id === '1900s' ? '20th century' : id}`;
      const where = id === 'ancient' ? { continent: ct, yearTo: 499 } : id === 'medieval' ? { continent: ct, yearTo: 1499, endFrom: 500 } : { continent: ct, endFrom: from, endTo: to };
      more('h-lost-cont-era', `h-lost-${ct}-${id}`, text, { kinds: PC, where }, { min: 12, hint: id === 'ancient' ? 'Founded before 500 AD' : id === 'medieval' ? 'Founded before 1500 and still there after 500' : `Ended between ${from} and ${to}` });
    }
  }
  // Dynasties.
  const dynasties = (cc) => pcs.filter((e) => /dynasty/i.test(e.name) && e.ccs.includes(cc)).map((e) => e.name);
  more('h-dynasty', 'h-dyn-china', 'Name a Chinese dynasty', { kinds: PC, where: { names: dynasties('CN').filter((n) => !/Tây Sơn|Nguyen|Lohara/i.test(n)) } }, { hint: 'Dynasties that ruled China' });
  const INDIA_DYNASTIES = [
    'Maurya empire', 'Gupta Empire', 'Mughal Empire', 'Maratha Empire', 'Vijayanagara Empire', 'Sikh Empire', 'Delhi Sultanate',
    'Chola Empire', 'Chola dynasty', 'Kushan Empire', 'Nanda Empire', 'Shunga Empire', 'Kanva dynasty', 'Satavahana dynasty',
    'Pala Empire', 'Hoysala Empire', 'Western Chalukya Empire', 'Chalukya dynasty', 'Eastern Chalukyas', 'Pallava dynasty',
    'Rashtrakuta dynasty', 'Pandya dynasty', 'Chera dynasty', 'Kakatiya dynasty', 'Gurjara-Pratihara', 'Vakataka empire',
    'Khalji dynasty', 'Tughlaq dynasty', 'Lodi dynasty', 'Mamluk dynasty of Delhi', 'Sur Empire', 'Bahmani Sultanate',
    'Kingdom of Mysore', 'Ahom Kingdom', 'Magadha',
  ];
  more('h-dynasty', 'h-dyn-india', 'Name a dynasty or empire of India', { kinds: PC, where: { names: INDIA_DYNASTIES } }, { hint: 'Before British rule' });
  more('h-dynasty', 'h-dyn-islamic', 'Name a caliphate or Islamic dynasty', { kinds: PC, where: { names: pcs.filter((e) => /caliphate|sultanate|emirate|ayyubid|fatimid|umayyad|abbasid|mamluk|seljuk|almohad|almoravid|safavid|ghaznavid|timurid/i.test(e.name) && (e.end ?? 0) < 1950).map((e) => e.name) } });
  // Independence, by decade.
  const DECADE_TEXT = { '1940s': 'in the 1940s', '1950s': 'in the 1950s', '1960s': 'in the 1960s', '1970s': 'in the 1970s', '1980s': 'in the 1980s', '1990s': 'in the 1990s', since2000: 'since 2000' };
  for (const [k, list] of Object.entries(INDEPENDENCE)) {
    more('h-independence', `h-indep-${k}`, `Name a country that became independent ${DECADE_TEXT[k]}`, { kinds: C, where: { in: list }, keepKnownNames: true }, { min: 3, hint: 'From a colonial power or a larger state' });
  }
  more('h-independence', 'h-indep-africa-1960', 'Name an African country that became independent in 1960', { kinds: C, where: { in: 'CMR SEN TGO MDG COD SOM BEN NER BFA CIV TCD CAF COG GAB MLI NGA MRT'.split(' ') }, keepKnownNames: true }, { hint: 'The Year of Africa' });
  more('h-independence', 'h-indep-ussr', 'Name a country that became independent when the Soviet Union broke up', { kinds: C, where: { in: 'EST LVA LTU UKR BLR MDA GEO ARM AZE KAZ KGZ TJK TKM UZB'.split(' ') }, keepKnownNames: true }, { hint: 'In 1990 and 1991. Russia, its successor, does not count' });
  // Former colonies by continent.
  for (const [tag, who, cts] of [['british', 'British', ['AF', 'AS', 'NA', 'OC']], ['french', 'French', ['AF', 'AS']], ['spanish', 'Spanish', ['SA', 'NA']], ['portuguese', 'Portuguese', ['AF']]]) {
    for (const ct of cts) more('h-part-more', `h-part-${tag}-${ct}`, `Name a former ${who} colony in ${CONTS[ct]}`, { kinds: ['country', 'territory'], where: { tag, continent: ct } }, { min: 4, hint: 'Including protectorates and mandates' });
  }
  // Famous people by country.
  const NATIONS = {
    FR: [['French'], 'France'], IT: [['Italian', 'Venetian', 'Florentine', 'Genoese'], 'Italy'], DE: [['German', 'Prussian'], 'Germany'], ES: [['Spanish', 'Catalan'], 'Spain'],
    GB: [['English', 'British', 'Scottish', 'Welsh', 'Anglo', 'Royal Navy'], 'Britain'], US: [['American', 'from the United States'], 'the United States'], RU: [['Russian', 'Soviet'], 'Russia'],
    NL: [['Dutch', 'Netherlandish'], 'the Netherlands'], BE: [['Flemish', 'Belgian', 'Netherlandish'], 'Belgium'], AT: [['Austrian'], 'Austria'], PL: [['Polish'], 'Poland'],
    JP: [['Japanese'], 'Japan'], CN: [['Chinese'], 'China'], GR: [['Greek', 'Ancient Greek'], 'Greece'], NO: [['Norwegian'], 'Norway'],
    SE: [['Swedish'], 'Sweden'], PT: [['Portuguese'], 'Portugal'], CZ: [['Czech', 'Bohemian'], 'Czechia'], HU: [['Hungarian'], 'Hungary'],
    MX: [['Mexican'], 'Mexico'], IN: [['Indian'], 'India'], DK: [['Danish'], 'Denmark'], FI: [['Finnish'], 'Finland'], CH: [['Swiss'], 'Switzerland'],
    IE: [['Irish'], 'Ireland'], CA: [['Canadian'], 'Canada'], BR: [['Brazilian'], 'Brazil'], AR: [['Argentine'], 'Argentina'], AU: [['Australian'], 'Australia'],
  };
  // Pairs whose best-known answers few players would know.
  const THIN = new Set(['painter-AR', 'painter-PT', 'painter-HU', 'painter-FI', 'painter-CA', 'painter-IN', 'composer-NL', 'composer-CA', 'composer-AU',
    'composer-IN', 'composer-IE', 'philosopher-BE', 'philosopher-SE', 'philosopher-PT', 'philosopher-JP', 'philosopher-CA', 'philosopher-ES',
    'philosopher-PL', 'philosopher-HU', 'philosopher-CH', 'inventor-IE', 'inventor-DK', 'inventor-CZ', 'inventor-JP', 'inventor-CH', 'inventor-NL',
    'inventor-AT', 'inventor-PL', 'explorer-BE', 'explorer-HU', 'explorer-GR', 'explorer-CH', 'explorer-CA', 'explorer-AT', 'explorer-DE', 'explorer-FR', 'explorer-DK', 'explorer-SE', 'explorer-IN', 'inventor-CN']);
  const ROLE_TEXT = { painter: 'a painter', composer: 'a composer', philosopher: 'a philosopher', inventor: 'an inventor', explorer: 'an explorer' };
  for (const [role, words] of Object.entries(ROLE_TEXT)) {
    for (const [cc, [nation, place]] of Object.entries(NATIONS)) {
      if (THIN.has(`${role}-${cc}`)) continue;
      more('h-people-from', `h-p-${role}-${cc}`, `Name ${words} from ${place}`, { kinds: P, where: { tag: role, nation } }, { hint: 'By the nationality they are usually given' });
    }
    for (const [id, from, to, born] of [['early', null, 1499, 'born before 1500'], ['1500s', 1500, 1599, 'born in the 1500s'], ['1600s', 1600, 1699, 'born in the 1600s'], ['1700s', 1700, 1799, 'born in the 1700s'], ['1800s', 1800, 1899, 'born in the 1800s'], ['1900s', 1900, 1999, 'born in the 20th century']]) {
      more('h-people-era', `h-p-${role}-${id}`, `Name ${words} ${born}`, { kinds: P, where: { tag: role, ...(from != null ? { bornFrom: from } : {}), bornTo: to } });
    }
  }
}

// -------------------------------------------------------------------- map
// Tap-the-map versions of prompts whose answers are all countries: the same
// rule, answered by tapping a country. They join the dailies on MAP_FROM
// (one in the main daily, one in the History daily) and Free roam's Map topic.
// Prompts about spelling and flags stay typed: the map adds nothing to them.
const MAP_FAMILIES = new Set([
  'c-continent', 'c-region', 'c-region-more', 'c-borders', 'c-borders-more', 'c-landlocked', 'c-island', 'c-island-regions',
  'c-language', 'c-language-more', 'c-currency', 'c-currency-name', 'c-groups', 'c-groups-more', 'c-government',
  'c-size', 'c-size-more', 'c-sports-hosts', 'c-coast', 'c-river-range',
  'h-part', 'h-part-more', 'h-independence',
]);
{
  const world = read('world.json');
  // A territory can be tapped only where the map draws it.
  const tappable = (e) => e.kind === 'country' || (e.kind === 'territory' && world.countries[e.a2]);
  for (const p of prompts.slice()) {
    if (!MAP_FAMILIES.has(p.family) || !p.text.startsWith('Name ')) continue;
    const es = [...answerGroups(atlas, compileRule(p.rule)).values()].map((g) => g.e);
    if (es.length < 3 || !es.every(tappable)) continue;
    // Mostly microstates (no outline, only a marker) is no fun to find by tapping.
    if (es.filter((e) => !world.countries[e.a2]).length > es.length * 0.3) continue;
    add('map', `m-${p.family}`, `m-${p.id}`, `Tap ${p.text.slice(5)}`, { ...p.rule }, { hint: p.hint, min: 3, since: MAP_FROM, base: p.cat, of: p.id });
  }
}

// Picture prompts: a flag or a country's outline stands in for its name, so
// "Name a city in France" becomes "Name a city in the country with this flag".
// The player works out the country, then answers as usual. They join the main
// daily on PICTURE_FROM (flag one day, outline the next) and Free roam's
// Pictures topic. Outlines only for countries big and known enough to recognise.
{
  const world = read('world.json');
  const flagDir = path.join(root, 'img', 'flags');
  const byA2 = new Map(countries.map((c) => [c.a2, c]));
  const byA3 = new Map(countries.map((c) => [c.a3, c]));
  // Outlines only for "a city in the country with this outline": naming the
  // country from its shape is the Outline daily's game, with no rarity to it.
  const outlineOk = (c, slugName) => slugName === 'city' && c.area >= 100000 && c.fame >= 75 && world.countries[c.a2];
  const PICTURES = [
    ['ci-country', (p) => byA2.get(p.rule.where?.country), 'city', 'a city in the country with this'],
    ['c-borders', (p) => byA3.get(p.rule.where?.borders), 'border', 'a country that borders the country with this'],
  ];
  for (const [family, countryOf, slugName, object] of PICTURES) {
    for (const p of prompts.slice()) {
      if (p.family !== family) continue;
      const c = countryOf(p);
      if (!c) continue;
      if (fs.existsSync(path.join(flagDir, `${c.a2.toLowerCase()}.svg`))) {
        add('picture', `p-flag-${slugName}`, `pf-${p.id}`, `Name ${object} flag`, { ...p.rule },
          { hint: 'Work out the country from its flag first', min: p.min, since: PICTURE_FROM, base: p.cat, of: p.id, show: { flag: c.a2 } });
      }
      if (outlineOk(c, slugName)) {
        add('picture', `p-outline-${slugName}`, `po-${p.id}`, `Name ${object} outline`, { ...p.rule },
          { hint: 'Work out the country from its shape first', min: p.min, since: PICTURE_FROM, base: p.cat, of: p.id, show: { outline: c.a2 } });
      }
    }
  }
}

// The Outline daily names countries from their shape: any country the world
// map draws. Its order is worked out in the browser (outlineDailyCodes), and
// the shapes themselves come from tools/build-outlines.mjs. Every small island
// nation says that it is one, and the smallest other countries say so too.
{
  const world = read('world.json');
  const codes = countries.filter((c) => world.countries[c.a2] && world.boxes[c.a2]).map((c) => c.a2).sort();
  const REGIONS = { AF: 'Africa', AS: 'Asia', EU: 'Europe', OC: 'Oceania' };
  const clues = {};
  for (const c of countries) {
    if (!codes.includes(c.a2)) continue;
    // Timor-Leste shares its island, so it does have a land border.
    const island = c.area < 30000 && (!c.borders.length || c.a2 === 'TL');
    const region = c.a2 === 'CY' ? 'the Mediterranean' : c.subregion === 'Caribbean' ? 'the Caribbean' : REGIONS[c.continents[0]];
    if (island) clues[c.a2] = `A small island nation in ${region}`;
    else if (c.area < 6000) clues[c.a2] = `A small country in ${region}`;
  }
  fs.writeFileSync(path.join(dataDir, 'outlines.json'), `${JSON.stringify({ codes, clues })}\n`);
  console.log(`outlines: ${codes.length} countries, ${Object.keys(clues).length} with a clue`);
}

// Lists of countries name only countries in the atlas (see tools/fold-countries.mjs).
const atlasCodes = new Set(raw.countries.map((c) => c.a3));
const onlyAtlasCodes = (rule) => {
  const list = rule.where?.in;
  if (rule.kinds?.includes('country') && list) rule.where.in = list.filter((c) => !/^[A-Z]{3}$/.test(c) || atlasCodes.has(c));
};
for (const p of prompts) onlyAtlasCodes(p.rule);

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
  else kept.push({ id: p.id, cat: p.cat, family: p.family, text: p.text, hint: p.hint || undefined, rule: p.rule, n, top: topFame, since: p.since || undefined, base: p.base || undefined, of: p.of || undefined, show: p.show || undefined });
}
// Freeze the categories that are already live (see the note at the top).
const outFile = path.join(dataDir, 'prompts.json');
const lastOut = Math.max(1, Math.floor((Date.now() - LAUNCH) / 86400000) + 1) + 1;
const before = !process.argv.includes('--unfreeze') && fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, 'utf8')) : [];
for (const b of before) onlyAtlasCodes(b.rule);
const frozenCats = new Set(before.map((p) => p.cat));
const fresh = new Map(kept.map((p) => [p.id, p]));
const beforeIds = new Set(before.map((b) => b.id));
// Only new families can add prompts to a frozen category, after the release horizon.
const familiesBefore = new Set(before.map((p) => p.family));
const joining = kept.filter((p) => frozenCats.has(p.cat) && !beforeIds.has(p.id)
  && p.since > lastOut && !familiesBefore.has(p.family));
const heldBack = kept.filter((p) => frozenCats.has(p.cat) && !beforeIds.has(p.id) && !joining.includes(p)).map((p) => p.id);

// The days already out (and tomorrow's) can't change. From the day after,
// prompts can be reworded or retired.
const released = new Set();
if (before.length) {
  for (let d = 1; d <= lastOut; d++) for (const p of dailyPrompts(before, d)) released.add(p.id);
  for (let d = HISTORY_DAILY_FROM; d <= lastOut; d++) for (const p of historyDailyPrompts(before, d)) released.add(p.id);
  for (let d = THEME_DAILY_FROM; d <= lastOut; d++) for (const p of themeDailyPrompts(before, d)) released.add(p.id);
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
// Prompts that a check by hand found can't be answered reliably (too few real
// answers, or the data can't tell them apart). Not asked from the day after tomorrow.
const RETIRE = new Set([
  // "A country that borders the country with this outline": outlines are now
  // only for cities; naming the country is the Outline daily.
  ...before.filter((b) => b.id.startsWith('po-c-border-')).map((b) => b.id),
  'c-lang2-afrikaans', // official only in South Africa
  'h-whs2-MK', 'h-whs2-BY', // too few inscribed sites once the rest are left out
  'h-anc2-CA', // mostly modern wrecks and islands
  'c-border2-PSE', 'm-c-border2-PSE', // Palestine's places count as Israel (tools/fold-countries.mjs)
  'c-start-AS-p', // only Pakistan and the Philippines without Palestine
  'h-lost-AF-1700s', // "a former country in Africa that ended in the 1700s": nobody has ever got one
  // Two right answers: the obvious one and the treasure.
  'c-lang2-guarani', 'c-lang2-quechua', 'c-lang2-greek', 'c-lang2-turkish', 'c-lang2-korean', 'c-lang2-swedish', 'c-lang2-croatian',
]);
// Answers that are right but too obscure, misspelled or arguable to be a
// treasure. Only for prompts no daily has used yet.
const NOT_GEM = {
  'h-bt-in-US-1800s': ['Siege of Yorktown'], // players mean 1781
  'h-bt-in-DE-ancient': ['Battle of Finnsburg'], // legendary
  'h-bt-in-JP-1900s': ['Operation Matterhorn'], // flown from India and China
  'h-bt-AF-ancient': ['Battle of the Nile'], // players mean 1798
  'h-bt-AF-1900s': ['United Nations Operation in Somalia II'],
  'h-lost-AF-1700s': ['Hispanic Monarchy'],
  'h-lost-EU-ancient': ['Goguryeo'],
  'h-p-painter-FR': ['Frédéric Auguste Bartholdi'], // a sculptor
  'h-p-painter-US': ['Edward Steichen'], // a photographer
  'h-p-painter-AT': ['Camillo Sitte'], // an architect
  'h-p-composer-DE': ['Jacques Offenbach'], // French
  'h-p-composer-ES': ['Isabella Colbran', 'Luis Eduardo Aute'], // singers
  'h-p-composer-RU': ['Alexander Griboyedov'], // a playwright
  'h-p-composer-GR': ['Giorgos Dalaras'], // a singer
  'h-p-composer-HU': ['Leopold Auer'], // a violinist
  'h-p-philosopher-early': ['Strabo'], // a geographer
  'h-p-philosopher-US': ['Elbert Green Hubbard'],
  'h-p-philosopher-NL': ['Cornelis Tiele'],
  'h-whs2-AZ': ['Baba Kuhi Bakuvi mosque'],
  // Typed as Vienna and Hallstatt: obvious answers.
  'h-whs2-AT': ['Historic Centre of Vienna', 'Hallstatt-Dachstein Salzkammergut cultural landscape', 'Hallstätter See', 'Innere Stadt'],
  'h-whs-PL': ['Auschwitz-Birkenau State Museum'], // not a treasure to dig for
  'h-ev-era-1900s': ['Agreement on Trade-Related Aspects of Intellectual Property Rights', 'USS Yorktown'],
  'h-p-inventor': ['Emmanuel Swedenborg'], // a mystic
  'h-ancient-IN': ['Vikramaśīla University'], // founded around 800
  'h-ancient-ES': ['Calatrava la Vieja'], // a medieval town
};
// Today's and yesterday's dailies keep the scoring their players had.
const beingPlayed = new Set(!before.length ? [] : [lastOut - 2, lastOut - 1].filter((d) => d > 0)
  .flatMap((d) => [...dailyPrompts(before, d), ...historyDailyPrompts(before, d), ...themeDailyPrompts(before, d)]).map((p) => p.id));
const retiredNow = [];
const final = [
  ...before.map((b) => {
    const now = fresh.get(b.id);
    const out = { ...b, rule: { ...b.rule } };
    // A released treasure stays put while it is still a valid answer.
    out.oldGem = out.rule.gem;
    delete out.rule.gem;
    // The small print under a question follows its definition: it changes no answer.
    if (defined.has(b.id)) out.hint = defined.get(b.id).hint || undefined;
    // A prompt no daily has used yet follows its definition as it is now.
    const unreleased = b.since > lastOut && !released.has(b.id) && defined.has(b.id);
    if ((REWORDED.has(b.id) || unreleased) && (b.text !== defined.get(b.id)?.text || JSON.stringify(b.rule.kinds) !== JSON.stringify(defined.get(b.id)?.rule.kinds) || JSON.stringify(b.rule.where) !== JSON.stringify(defined.get(b.id)?.rule.where))) {
      const d = defined.get(b.id);
      if (!d) throw new Error(`${b.id}: reworded but no longer defined`);
      if (released.has(b.id)) throw new Error(`${b.id}: already in a daily, so it can't be reworded`);
      if (d.cat !== b.cat || d.family !== b.family) throw new Error(`${b.id}: rewording can't move it to another family`);
      out.text = d.text;
      out.hint = d.hint || undefined;
      out.rule = { ...d.rule };
      delete out.oldGem;
    }
    const d = defined.get(b.id);
    // A corrected list may add countries (the Alps reach Hungary): more answers
    // count, and none that did stops counting.
    const list = d?.rule.where?.in;
    const had = out.rule.where?.in;
    if (list && had && list.length > had.length && had.every((a3) => list.includes(a3))) {
      console.log(`${b.id}: ${list.filter((a3) => !had.includes(a3)).join(' ')} count too`);
      out.rule = { ...out.rule, where: { ...out.rule.where, in: list } };
    }
    // So may one that has lost a limit (Silla is older than 300 and was still there after 500).
    const limits = d?.rule.where;
    const old = out.rule.where;
    if (limits && old && Object.keys(old).length > Object.keys(limits).length
      && Object.entries(limits).every(([k, v]) => JSON.stringify(old[k]) === JSON.stringify(v))) {
      console.log(`${b.id}: no more ${Object.keys(old).filter((k) => !(k in limits)).join(', ')}`);
      out.rule = { ...out.rule, where: { ...limits } };
    }
    // `boost` only tunes the rarity estimate: it follows the definition for any
    // prompt that isn't being played today.
    if (d && !beingPlayed.has(b.id) && JSON.stringify(out.rule.boost) !== JSON.stringify(d.rule.boost)) {
      if (d.rule.boost) out.rule.boost = d.rule.boost;
      else delete out.rule.boost;
    }
    if (RETIRE.has(b.id) && !out.retired) {
      if (released.has(b.id)) throw new Error(`${b.id}: already in a daily, so it can't be retired before it is out`);
      out.retired = lastOut + 1;
      retiredNow.push(`${b.id}(checked by hand)`);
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

// Former colonies that are no country today, or that few would think of, count
// as well (tools/colonies.mjs). On a map only what has a shape there can be tapped.
const shapes = read('world.json').countries;
const COLONY_ID = /^(m-)?h-part-(british|french|spanish|portuguese)(?:-([A-Z]{2}))?$/;
for (const p of kept) {
  delete p.rule.also;
  const [, onMap, power, continent] = COLONY_ID.exec(p.id) || [];
  if (!power) continue;
  const rule = compileRule(p.rule);
  const also = new Set();
  for (const [kind, name] of coloniesOf(power, continent)) {
    const e = atlas.byKind.get(kind)?.find((x) => x.name === name);
    if (!e) throw new Error(`tools/colonies.mjs: no ${kind} called ${name}`);
    if (rule.test(e)) console.log(`tools/colonies.mjs: ${name} is ${power} by its tag already`);
    else if (!onMap || kind === 'country' || (kind === 'territory' && shapes[e.a2])) also.add(`${kind}|${e.k ?? key(e.name)}`);
  }
  if (also.size) p.rule.also = [...also];
  p.n = answerGroups(atlas, compileRule(p.rule)).size;
}

// Kingdoms of the Middle Ages that are still there: no former country, but a
// right answer to "a medieval kingdom or state". Given as often as a former
// state of the fame that stands here.
const STILL_THERE = { EU: { Denmark: 69, Sweden: 69, Andorra: 56, 'San Marino': 56, Monaco: 54 }, AS: { Japan: 69 } };
for (const p of kept) {
  const [medieval, continent] = /^h-lost-(?:([A-Z]{2})-)?medieval$/.exec(p.id) || [];
  if (!medieval) continue;
  const fames = continent ? STILL_THERE[continent] : Object.assign({}, ...Object.values(STILL_THERE));
  if (fames) {
    p.rule.also = Object.keys(fames).map((name) => `country|${key(name)}`);
    const { weight } = compileRule({ ...p.rule, flat: undefined, boost: undefined });
    p.rule.boost = Object.fromEntries(Object.entries(fames).map(([name, fame]) => {
      const e = atlas.byKind.get('country').find((c) => c.name === name);
      return [e.a3, Number((weightOf(fame, 'pastcountry') / weight(e)).toPrecision(3))];
    }));
  }
  if (Object.values(p.rule.boost || {}).some((x) => !(x > 0))) throw new Error(`${p.id}: a boost that is no number`);
  p.n = answerGroups(atlas, compileRule(p.rule)).size;
}

// One answer can dwarf the rest (the Amazon for a river in South America), so
// that even the second best known would score 75 or more. Past this share of
// the estimate, every weight is raised to `flat`: the order stays, the gaps
// shrink. Not for the dailies being played (`beingPlayed`).
const MAX_TOP_SHARE = 0.6;
function flatFor(groups) {
  const ws = [...groups.values()].map((g) => g.w);
  const share = (x) => Math.max(...ws) ** x / ws.reduce((sum, w) => sum + w ** x, 0);
  if (ws.length < 3 || share(1) <= MAX_TOP_SHARE) return undefined;
  let lo = 0.05;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (share(mid) > MAX_TOP_SHARE) hi = mid;
    else lo = mid;
  }
  return Math.round(lo * 100) / 100;
}
let flattened = 0;
for (const p of kept) {
  const was = p.rule.flat;
  delete p.rule.flat;
  const flat = beingPlayed.has(p.id) ? was : flatFor(answerGroups(atlas, compileRule(p.rule)));
  if (flat) p.rule.flat = flat;
  flattened += flat ? 1 : 0;
}

// Map questions open on the part of the world that holds their answers.
for (const p of kept) {
  if (p.cat !== 'map') continue;
  p.view = viewFor([...answerGroups(atlas, compileRule(p.rule)).values()].map((g) => g.e));
}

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
  const banned = new Set((NOT_GEM[p.id] || []).map(key));
  const ok = (g) => settled(g) && reachable(g) && !banned.has(key(g.name));
  const gem = old && reachable(old) && !banned.has(key(old.name)) ? old.name : pickGem(p.id, groups, ok);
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
  for (let d = 1; d <= lastOut; d++) {
    const was = dailyPrompts(before, d).map((p) => p.id).join(' ');
    const now = dailyPrompts(kept, d).map((p) => p.id).join(' ');
    if (was !== now) throw new Error(`daily #${d} would change:\n  ${was}\n  ${now}`);
  }
  for (let d = HISTORY_DAILY_FROM; d <= lastOut; d++) {
    const was = historyDailyPrompts(before, d).map((p) => p.id).join(' ');
    const now = historyDailyPrompts(kept, d).map((p) => p.id).join(' ');
    // Before the History daily existed, there was nothing to keep the same.
    if (was && was !== now) throw new Error(`History daily for day ${d} would change:\n  ${was}\n  ${now}`);
  }
  for (let d = THEME_DAILY_FROM; d <= lastOut; d++) {
    const was = themeDailyPrompts(before, d).map((p) => p.id).join(' ');
    const now = themeDailyPrompts(kept, d).map((p) => p.id).join(' ');
    if (was !== now) throw new Error(`Themed daily for day ${d} would change:
  ${was}
  ${now}`);
  }
}
// Blitz (one question, sixty seconds, as many answers as you can type) only
// asks questions with at least fifteen answers that players know.
const BLITZ_ANSWERS = 15;
const BLITZ_FAME = { countries: 56, cities: 60, us: 45, nature: 40, history: 74 };
// Counting up "Pius I, Pius II, Pius III" isn't much of a game.
const NOT_BLITZ = new Set(['h-p-pope', 'h-p-ottoman']);
let blitz = 0;
for (const p of kept) {
  delete p.blitz;
  const enough = BLITZ_FAME[p.cat];
  if (!enough || p.retired || NOT_BLITZ.has(p.id)) continue;
  const fame = [...answerGroups(atlas, compileRule(p.rule)).values()].map((g) => g.e.fame).sort((a, b) => b - a);
  if (fame.length < 20 || fame[BLITZ_ANSWERS - 1] < enough) continue;
  p.blitz = 1;
  blitz += 1;
}
console.log(`blitz: ${blitz} prompts`);

fs.writeFileSync(outFile, JSON.stringify(kept, null, 0));
const byCat = {};
for (const p of kept) byCat[p.cat] = (byCat[p.cat] || 0) + 1;
const fams = new Set(kept.map((p) => p.family));
console.log(`prompts: ${kept.length} kept in ${fams.size} families`, byCat);
console.log(`dropped (too few answers): ${dropped.length}`);
console.log(`one answer capped at ${MAX_TOP_SHARE * 100}% of the estimate: ${flattened} prompts`);
console.log(`dropped (no well-known answer): ${obscure.join(' ') || 'none'}`);
if (frozenCats.size) console.log(`frozen categories: ${[...frozenCats].join(', ')}; held back: ${heldBack.join(' ') || 'none'}`);
if (retiredNow.length) console.log(`retired (no obvious answer) from day ${lastOut + 1}: ${retiredNow.join(' ')}`);
if (joining.length) console.log(`joining from a later day: ${joining.length} prompts in ${new Set(joining.map((p) => p.family)).size} new families`);
if (process.argv.includes('--verbose')) {
  console.log(dropped.join(' '));
  for (const p of kept) console.log(String(p.n).padStart(6), p.id, '|', p.text);
}
