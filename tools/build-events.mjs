#!/usr/bin/env node
// Builds data/events.json (battles, wars and other historical events) from the
// raw Wikidata downloads of tools/fetch-events.mjs.
//   node tools/build-events.mjs --raw path/to/raw-history [--data data]
//
// Fame comes from how many Wikipedia (and sister) sites have a page on each
// event, as for the rest of the history data.

import fs from 'node:fs';
import { applyEventAudit } from './apply-history-audit.mjs';
import { foldEvents, FOLD } from './fold-countries.mjs';
import path from 'node:path';
import { key, eventShortKeys } from '../js/text.js';
import { cityContinents } from '../js/engine.js';
import { isLatin, tidy, uniq, fameOf, yearOf, span, shortDesc, okAlias, pointOf, contsOfPoint, useRoughDates, addTitles, saysWhen } from './wiki-helpers.mjs';
import { EVENT_GROUPS, ANCESTORS, FAMOUS_EVENTS, EXCLUDED_FAMOUS, SAME_PLACES, RENAMED_PLACES } from './event-lists.mjs';
import { EXTRA_EVENTS } from './history-extras.mjs';
import { loadCountryAt } from './country-at.mjs';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const rawDir = arg('--raw');
const dataDir = arg('--data') || path.join(root, 'data');
if (!rawDir) {
  console.error('usage: node tools/build-events.mjs --raw <folder>');
  process.exit(1);
}
useRoughDates(rawDir);
const readRaw = (prefix) => fs.readdirSync(rawDir).filter((f) => f.startsWith(prefix) && f.endsWith('.json')).sort()
  .flatMap((f) => JSON.parse(fs.readFileSync(path.join(rawDir, f), 'utf8')));
const countries = JSON.parse(fs.readFileSync(path.join(dataDir, 'countries.json'), 'utf8'));
const countryBy2 = new Map(countries.map((c) => [c.a2, c]));
const countryConts = new Map(countries.map((c) => [c.a2, c.continents]));
const qid = (t) => t.replace(/^.*\//, '');
const countryAt = loadCountryAt(arg('--ne') || path.join(rawDir, '..', 'ne', 'ne_10m_admin_0_countries.geojson'));

// Which download lists each event is on.
const groupsOf = new Map();
for (const g of [...EVENT_GROUPS.map(([group]) => group), 'partof', 'famous']) {
  for (const r of readRaw(`events-list-${g}.json`)) {
    if (!groupsOf.has(r.s)) groupsOf.set(r.s, new Set());
    groupsOf.get(r.s).add(g);
  }
}
const excludedClasses = new Set(readRaw('events-excluded-classes.json').map((r) => qid(r.t)));
// Added or corrected by hand (tools/history-extras.mjs), by Wikidata item.
const extras = new Map(readRaw('events-list-extra-').map((r) => [r.s, { title: r.title, ...EXTRA_EVENTS[r.title] }]));
for (const [q, e] of Object.entries(EXTRA_EVENTS)) if (/^Q\d+$/.test(q)) extras.set(q, { title: e.name, ...e });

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
// Fights that Wikidata doesn't file as battles. Only the siege is also a tag.
const FIGHTS = ['siege', 'sack', 'storming', 'blockade', 'offensive', 'landing', 'raid', 'conquest'];
const FIGHT_NAME = /\b(?:sieges?|sack|storming|blockade|bombardment|offensives?|landings?|raids?|(?:re)?capture|fall|assault|attack|burning|relief|defen[cs]e)\b/i;
// Filed with them, but no battle: police raids, hostage sieges, protests, strikes from the air.
const NO_FIGHT = new RegExp('\\b(?:police|hostages?|gunm[ae]n|cult|sect|standoff|prison(?:ers)? (?:siege|riot|escape)|protest\\w*|activists?|gay|nightclub|bar raid|polygam\\w*|kidnap\\w*|robbery|suspects?|'
  + 'drones?|missiles?|air ?strikes?|rockets?|shelling|friendly fire|shootdown|hospital|embassy|consulate|church|mosque|masjid|university|airport|bomber offensive|blitz|klan|paramilitar\\w*|incursion into)\\b', 'i');
// Human disasters within living memory are not game answers either.
const DISASTER_CUTOFF = { fire: 1950, shipwreck: 1950 };

const PART_OF_WAR = { pacificwar: 'ww2', northafrica: 'ww2', atlantic: 'ww2' };
// What an event's own name (or, for some, its description) says it is, when
// Wikidata's classes don't: the Inca Civil War is filed as a "war of
// succession", the American Revolutionary War not as a war of independence.
// [tag, test on the name and aliases, kinds it applies to, test on the description]
const NAMED_TAGS = [
  ['civilwar', /\bcivil war\b/i, ['war'], /^(?:\d{3,4}(?:[–-]\d{2,4})? )?civil war\b|\bcivil war (?:in|of|between|among|fought)\b/i],
  // Descriptions only when they open by saying so: "…following the Irish War of
  // Independence" is about a different war.
  ['independence', /\b(?:wars? of (?:[\w'’-]+ ){0,2}independence|independence war|revolutionary war)\b/i, ['war'],
    /^(?:[\w–-]+ ){0,4}(?:war|struggle|conflict|revolt|rebellion|uprising) (?:of|for) (?:\w+ )?independence\b|^(?:[\w–-]+ ){0,4}independence war\b/i],
  ['revolution', null, null, null],
  ['rebellion', null, null, null],
  ['coup', null, ['event'], null],
  ['mutiny', null, ['event', 'war'], null],
  ['tsunami', null, ['event'], null],
];
// Only the name itself, not every alias: "Syrian Revolution" is one name for a civil war.
const NAME_ONLY_TAGS = {
  independence: /\b(?:Liberation War|War of Liberation)\b/,
  revolution: /\bRevolution\b/,
  rebellion: /\b(?:Rebellion|Revolt|Uprising|Insurrection|Rising)\b/,
  coup: /\b(?:[Cc]oup|[Pp]utsch)\b/,
  mutiny: /\b[Mm]utiny\b/,
  tsunami: /[Tt]sunami\b/,
};
// Battles whose description names the war they were part of.
const WAR_IN_DESC = [
  [/\bWorld War II\b|\bSecond World War\b|\bWWII\b/, 'ww2'], [/\bWorld War I\b|\bFirst World War\b|\bWWI\b|\bGreat War\b/, 'ww1'],
  [/\bAmerican Civil War\b/, 'acw'], [/\bNapoleonic Wars?\b/, 'napoleonic'], [/\bFrench Revolutionary Wars?\b|\bWar of the (?:First|Second|Third) Coalition\b/, 'frrevwars'],
  [/\bAmerican Revolutionary War\b|\bAmerican War of Independence\b/, 'amrevwar'], [/\bHundred Years'? War\b/, 'hundredyears'],
  [/\bThirty Years'? War\b/, 'thirtyyears'], [/\bSeven Years'? War\b/, 'sevenyears'], [/\bCrusades?\b/, 'crusades'],
  [/\bWars of the Roses\b/, 'roses'], [/\bEnglish Civil Wars?\b|\bWars of the Three Kingdoms\b/, 'englishcivil'], [/\bWar of 1812\b/, 'war1812'],
  [/\bPunic War\b/, 'punic'], [/\bPeloponnesian War\b/, 'peloponnesian'], [/\bGreco-Persian Wars?\b|\bPersian Wars\b(?! of)/, 'grecopersian'],
  [/\bKorean War\b/, 'korean'], [/\bVietnam War\b/, 'vietnam'], [/\bFranco-Prussian War\b/, 'francoprussian'], [/\bSpanish Civil War\b/, 'spanishcivil'],
  [/\bRusso-Japanese War\b/, 'russojapanese'], [/\bRussian Civil War\b/, 'russiancivil'], [/\bChinese Civil War\b/, 'chinesecivil'],
  [/\bSecond Sino-Japanese War\b/, 'sinojapanese2'], [/\bSecond Boer War\b/, 'boer2'], [/\bAmerican Indian Wars\b/, 'indianwars'],
  [/\bItalian Wars?\b/, 'italianwars'], [/\bEighty Years'? War\b/, 'eightyyears'], [/\bGreat Northern War\b/, 'greatnorthern'],
  [/\bWar of the Spanish Succession\b/, 'spanishsuccession'], [/\bWar of the Austrian Succession\b/, 'austriansuccession'],
  [/\bCrimean War\b/, 'crimean'], [/\bReconquista\b/, 'reconquista'], [/\bMongol (?:invasions?|conquests?)\b/, 'mongol'],
  [/\bSengoku\b/, 'sengoku'], [/\bRoman[–-]Persian Wars?\b/, 'romanpersian'], [/\bByzantine[–-]Ottoman Wars?\b/i, 'byzantineottoman'],
  [/\bBalkan Wars?\b/, 'balkanwars'], [/\bWinter War\b/, 'winterwar'], [/\bPacific War\b/, 'pacificwar'], [/\bAnglo-Dutch Wars?\b/, 'anglodutch'],
  [/\bHussite Wars?\b/, 'hussite'], [/\bFrench Wars of Religion\b/, 'frenchreligion'], [/\bGreek War of Independence\b/, 'greekindependence'],
  [/\bSpanish[–-]American War\b/, 'spanishamerican'], [/\bParaguayan War\b/, 'paraguayan'], [/\bWar of the Pacific\b/, 'warofthepacific'],
  [/\bFalklands War\b/, 'falklands'], [/(?<!(?:First|Second|Third) )\bGulf War\b/, 'gulfwar'], [/\bIran[–-]Iraq War\b/, 'iraniraq'],
  [/\bNorman [Cc]onquest of England\b/, 'normanconquest'], [/\bTaiping Rebellion\b/, 'taiping'], [/\bBoshin War\b/, 'boshin'], [/\bOpium Wars?\b/, 'opium'],
  [/\bNorth African [Cc]ampaign\b/, 'northafrica'],
];
// A name that says it is a war ("German Peasants' War", "Wars of the Roses"),
// but not one that is only set in a war ("Allied intervention in the Russian Civil War").
// A war's name inside a longer one ("Ottoman–Persian Wars", "Russo-Crimean War")
// is a different war.
for (const row of WAR_IN_DESC) row[0] = new RegExp(`(?<![\\p{L}–-])(?:${row[0].source})`, 'u');
const WAR_NAMED = /\b[Ww]ars?$|\b[Ww]ars? of\b/;
const SET_IN_WAR = /\b(?:in|during|after|before|of|from|into|on) (?:the )?(?:[^ ]+ ){0,4}[Ww]ars?$|\b(?:in|during) (?:the )?World War|\bof the [^ ]+ (?:[^ ]+ )?Wars?\b/;
// Labels damaged on Wikidata at download time.
const LABEL_FIXES = {
  Q150995: 'Peace of Westphalia',
  // Vandalised when they were downloaded ("Battle of Deez Nutz"), or in Arabic.
  Q2265575: 'Siege of Brest (1342)', Q2717440: 'Battle of Acosta Ñu', Q2890450: 'Battle of the Acul',
  Q4560858: '1920 Mendoza earthquake', Q18071930: 'Siege of Kobanî',
  // Labels that were damaged, or in another language ("Tratado de Puno").
  Q15542964: 'Italian War of 1542–1546', Q3240757: '1985 Algarrobo earthquake', Q7573336: 'Spanish conquest of Petén',
  Q4577217: '1976 Moro Gulf earthquake', Q9360733: 'Treaty of the Three Black Eagles', Q495202: 'Peruvian–Bolivian War of 1841–42',
  Q884161: 'Treaty of Tsarskoye Selo', Q876806: 'Treaty of Nymphenburg', Q25052814: 'Sleeping sickness of Kalachi',
  Q59420732: "1964 Sailors' Revolt", Q3538416: '1843 Guadeloupe earthquake', Q21888117: 'Boundary Treaty of 1874 between Chile and Bolivia',
  Q49202540: 'Treaty of Puno', Q2890782: 'Battle of Lircay', Q31190798: 'Battle of Karaharman', Q1606520: 'Plan of Iguala',
  Q20016751: 'Battle of Purutué Bank', Q2340910: 'Battle of Brailov (1666)', Q11156122: 'Battle of Panský Bor',
  Q17001408: 'Battle of Dhu al-Qassah', Q3485925: 'Siege of Lille (1792)', Q55710028: 'Battle of São Borja',
  Q10369351: 'Juazeiro Sedition', Q17629318: 'Great Fire of Quebec City', Q106080075: "1971 Dutch farmers' revolt",
  Q10718136: 'Västergötland rebellion', Q2511385: 'Primera Junta',
  // Two peasant wars of one name: this one is Basel's, of 1591.
  Q670984: 'Rappenkrieg (Basel)',
};
// Military units Wikidata files as "expeditionary forces" (the Afrika Korps).
const UNIT = /\b(Army|Armies|Korps|Corps|Division|Brigade|Regiment|Forces?|Fleet|Legion|Squadron|Battalion|Detachment)\b/;
// Everyday names Wikidata does not list.
const EXTRA_ALIASES = {
  'Apollo 11': ['Moon landing', 'First Moon landing'],
  'Sputnik 1': ['Sputnik'],
  '1918–1920 flu pandemic': ['Spanish flu'],
  'United States Declaration of Independence': ['Declaration of Independence'],
  'Eruption of Mount Vesuvius in 79': ['Pompeii', 'Destruction of Pompeii'],
  '2004 Indian Ocean earthquake': ['Boxing Day tsunami', '2004 tsunami', 'Indian Ocean tsunami'],
  'October Revolution': ['Storming of the Winter Palace', 'Bolshevik Revolution'],
  'Bay of Pigs invasion': ['Bay of Pigs', 'Bay of Pigs Invasion'],
  'Gallipoli Campaign': ['Çanakkale', 'Battle of Çanakkale', 'Dardanelles campaign'],
};
// Campaigns named after something else than where they were fought.
const FOUGHT_IN = { 'Pingjin Campaign': ['Beijing', 'Tianjin'], 'Huaihai Campaign': ['Xuzhou'], 'Liaoshen Campaign': ['Shenyang', 'Jinzhou'] };

// "Battle of Stalingrad" was fought in today's Volgograd, "Siege of Danzig" in
// Gdańsk: a battle also answers to its place's other names, old and modern.
const FOUGHT_AT = /^(?:(?:First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|1st|2nd|3rd|\d+th) )?(Battle|Siege|Sack|Fall|Capture|Relief|Storming|Bombardment|Liberation|Defen[cs]e|Conquest|Occupation|Recapture|Blockade|(?:\p{L}+ )?(?:capture|conquest|siege|sack|landing|occupation|bombardment|liberation))s? (?:of|at) (?:the )?(.+)$/u;
// "Pusan Perimeter" is the Busan Perimeter as well.
const AT_SPOT = /^(.{3,}) (Perimeter|Pocket|Cauldron|Ridge|Pass|Heights|Hills?|Forest|Bridge|Bay|Harbou?r)$/;
const PLACE_NAMES = new Map(); // 'CN|peking' -> ['Beijing', 'Peking', 'Beiping']
for (const [ccs, ...names] of SAME_PLACES) for (const cc of ccs.split(' ')) for (const n of names) PLACE_NAMES.set(`${cc}|${key(n)}`, names);
for (const [cc, today, ...olds] of RENAMED_PLACES) {
  const now = PLACE_NAMES.get(`${cc}|${key(today)}`) || [today];
  for (const n of olds.flatMap((o) => PLACE_NAMES.get(`${cc}|${key(o)}`) || [o])) {
    PLACE_NAMES.set(`${cc}|${key(n)}`, uniq([...(PLACE_NAMES.get(`${cc}|${key(n)}`) || [n]), ...now]));
  }
}
function placeAliases(names, where) {
  const out = [];
  const cities = FOUGHT_IN[names[0]] || [];
  out.push(...cities);
  for (const said of [...names, ...cities.map((x) => `Battle of ${x}`)]) {
    if (!names.includes(said)) out.push(said);
    const bare = said.replace(/ \([^)]*\)$/, '');
    const m = FOUGHT_AT.exec(bare);
    const place = (m ? m[2] : bare).replace(/ in -?\d+( BC)?$/, '');
    // "Battle of Beiping–Tianjin", "Battle of Jena–Auerstedt": fought at both.
    const parts = m && /^\p{Lu}[^ –]+–\p{Lu}[^ –]+$/u.test(place) ? place.split('–') : [];
    if (m && place.length === 3) out.push(place); // Ulm, Kut, Hue
    if (m) for (const x of parts) if (x.length >= 4) out.push(x, `${m[1]} of ${x}`);
    const spot = AT_SPOT.exec(place);
    for (const cc of spot ? where : []) {
      for (const other of PLACE_NAMES.get(`${cc}|${key(spot[1])}`) || []) if (key(other) !== key(spot[1])) out.push(`${other} ${spot[2]}`);
    }
    for (const x of [place, ...parts]) {
      for (const cc of where) {
        for (const other of PLACE_NAMES.get(`${cc}|${key(x)}`) || []) {
          if (key(other) !== key(x)) out.push(other, ...(m && /^\p{Lu}\p{L}+$/u.test(m[1]) ? [`${m[1]} of ${other}`] : []));
        }
      }
    }
  }
  return uniq(out);
}

const ORDINALS = /^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth|1st|2nd|3rd|\d+th) /;
function eventAliases(name, kind, tags) {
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
  const incident = kind === 'battle' ? /^(\p{Lu}.{5,}) [Ii]ncident$/u.exec(bare) : null;
  if (incident && !/\d/.test(incident[1])) out.push(incident[1]);
  const op = /^Operation (.{4,})$/.exec(bare);
  if (op) out.push(op[1]);
  // "1906 San Francisco earthquake" is the San Francisco earthquake.
  const dated = /^(?:(?:January|February|March|April|May|June|July|August|September|October|November|December) )?(?:\d{3,4}(?:[–-]\d{2,4})?) (.{6,})$/.exec(bare);
  if (dated) out.push(dated[1]);
  if (/^The /.test(bare)) out.push(bare.slice(4));
  // "Spanish flu pandemic" is the Spanish flu.
  const sick = /^(.*[A-Z].{3,}) (pandemic|epidemic|outbreak)$/.exec(bare);
  if (sick) out.push(sick[1]);
  // "Eruption of Mount Vesuvius in 79" is also the eruption of Mount Vesuvius.
  const inYear = /^(.+) in -?\d+(?: BCE?| AD)?$/.exec(core);
  if (inYear && /^(Eruption|Siege|Battle|Sack|Fall|Burning) of /.test(inYear[1])) out.push(inYear[1]);
  // "2010 eruptions of Eyjafjallajökull".
  const erupts = /^(?:\d{3,4} )?eruptions of (.{4,})$/i.exec(bare);
  if (erupts) out.push(erupts[1], `Eruption of ${erupts[1]}`);
  // "2004 Indian Ocean earthquake", tagged a tsunami, is the 2004 Indian Ocean tsunami too.
  if (/ earthquake$/i.test(bare) && tags?.has('tsunami')) out.push(bare.replace(/ earthquake$/i, ' tsunami'));
  // "2004 Indian Ocean earthquake and tsunami" is the 2004 Indian Ocean tsunami too.
  const quake = /^(.+) earthquake and tsunami$/i.exec(bare);
  if (quake) {
    out.push(`${quake[1]} tsunami`, `${quake[1]} earthquake`);
    const undated = quake[1].replace(/^\d{3,4} /, '');
    if (undated !== quake[1]) out.push(`${undated} tsunami`, `${undated} earthquake`);
  }
  // "Eighth Russo-Turkish War" is a Russo-Turkish War; "Social War of 91-87 BCE",
  // "Russo-Turkish War of 1806-1812" the Social War, a Russo-Turkish War.
  if (kind === 'war') {
    const plain = bare.replace(ORDINALS, '');
    if (plain !== bare && plain.length >= 6) out.push(plain, plain.replace(/\b([Ww])ar$/, '$1ars'));
    const ofYears = /^(.{4,}?) of (?:\d{1,4}(?:\s?(?:BCE?|AD))?(?:\s?[–-]\s?\d{1,4})?(?:\s?(?:BCE?|AD))?)$/.exec(bare);
    if (ofYears) out.push(ofYears[1]);
  }
  // "Irish Rebellion of 1798", "German Revolution of 1918–1919"; not "Panic of 1837".
  if (kind === 'event') {
    const ofYears = /^(\S+ .+?) of \d{3,4}(?:[–-]\d{1,4})?$/.exec(bare);
    if (ofYears && eventShortKeys(ofYears[1]).length) out.push(ofYears[1]);
  }
  // "Battles of Lexington and Concord": the Battle of Lexington, of Concord.
  const pair = /^Battles of (.+?) and (.+)$/.exec(bare);
  if (pair) out.push(`Battle of ${pair[1]}`, `Battle of ${pair[2]}`, pair[1]);
  // "Murder of John Lennon" is called his assassination too, and the reverse.
  const killed = /^(?:Murder|Killing|Assassination|Death) of (.{4,})$/.exec(bare);
  if (killed) out.push(`Assassination of ${killed[1]}`, `Murder of ${killed[1]}`, `Death of ${killed[1]}`);
  // "1973 Chilean coup d'état" is the Chilean coup.
  const coup = /^(?:\d{4} )?(.{3,}?) coup(?: d['’]état)?$/i.exec(bare);
  if (coup) out.push(`${coup[1]} coup`, `${coup[1]} coup d'état`);
  out.push(...(EXTRA_ALIASES[name] || []));
  return out;
}

/** "JO PS" -> ['JO', 'IL']: the countries the game has, with folded places under the country they count for. */
const countryCodes = (list) => uniq(String(list || '').split(' ').map((cc) => FOLD[cc] || cc).filter((cc) => countryBy2.has(cc)));

const rows = [];
const seen = new Set();
const leftOut = [];
const warTagOf = new Map(); // row -> the tag its own battles carry (World War II: ww2)
const skipped = { atrocity: 0, recent: 0, name: 0, nodetail: 0 };
for (const r of readRaw('events-details-')) {
  if (seen.has(r.s)) continue;
  seen.add(r.s);
  const groups = groupsOf.get(r.s) || new Set();
  const extra = extras.get(r.s);
  // A hand-picked item with a lowercase label ("space race") takes its Wikipedia title.
  let name = tidy(extra?.name || (extra && /^[a-z]/.test(r.label || '') ? extra.title : null) || LABEL_FIXES[r.s] || r.label);
  // "fall of the Berlin Wall": a lowercase label that names something.
  if (/^[a-z]/.test(name) && /\s[A-Z]/.test(name)) name = name[0].toUpperCase() + name.slice(1);
  if (!isLatin(name) || name.length > 70 || /^Q\d+$/.test(name) || /^[a-z]/.test(name)) {
    skipped.name++;
    continue;
  }
  const types = String(r.types || '').split(' ').filter(Boolean).map(qid);
  if (!extra && (types.some((t) => excludedClasses.has(t)) || ATROCITY.test(name) || ATROCITY.test(r.desc || ''))) {
    skipped.atrocity++;
    // Kept by name, so the game can say why it doesn't count rather than
    // that it has never heard of it.
    if (+r.sl >= 15) leftOut.push(name);
    continue;
  }
  // Undated, but named with its year: "Fall of Mocha (2026)".
  const namedYear = /\((\d{4})\)$/.exec(name);
  // "1863 cavalry raid during the Vicksburg campaign": the description opens with the year.
  const toldYear = FIGHTS.some((g) => groups.has(g)) ? /^(?:the )?(\d{3,4})\b(?! ?(?:BC|AD))|\((\d{4})(?:[–-]\d{2,4})?\)/.exec(r.desc || '') : null;
  let start = extra?.start !== undefined ? extra.start : yearOf(r.start, r.s) ?? yearOf(r.time, r.s) ?? (r.end ? null : namedYear ? Number(namedYear[1]) : toldYear ? Number(toldYear[1] || toldYear[2]) : null);
  const end = extra?.end ?? (extra?.start !== undefined ? null : yearOf(r.end, r.s));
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
  // One that is filed as something else besides has to sound like a fight as well.
  const alone = ![...groups].some((g) => !FIGHTS.includes(g) && g !== 'extra');
  const fight = !political && !/^Sinking of |\beconomic\b/.test(name) && FIGHTS.some((g) => groups.has(g)) && (alone || FIGHT_NAME.test(name));
  if (!fight) for (const g of FIGHTS) groups.delete(g);
  const military = ['battle', 'invasion', 'campaign'].some((g) => groups.has(g)) || opLike || fight;
  // "Battle of …" or "Sinking of …" is never a whole war, whatever it is filed under.
  const sinking = /^Sinking of /.test(name);
  const notWar = sinking || /^(Battle|Siege|Operation|Invasion|Raid|Attack|Capture|Fall|Sack)\b/.test(name);
  const bareName = name.replace(/ \([^)]*\)$/, '');
  const warNamed = WAR_NAMED.test(bareName) && !SET_IN_WAR.test(bareName);
  const warLike = !notWar && (groups.has('war') || warNamed || (!military && groups.has('operation') && /\bwar\b/i.test(r.desc || '')));
  // "Battle of Athens" is a battle, whatever Wikidata files it under.
  // A conquest that took years was a war: the Norman conquest of Sicily.
  const conquest = groups.has('conquest') && !groups.has('battle') && /\b[Cc]onquests?\b/.test(name) && start != null && end != null && end - start >= 2;
  const kind = extra?.kind || (warLike || conquest ? 'war' : military || /^(?:Battle|Siege) of\b/.test(bareName) ? 'battle' : 'event');
  if (!extra && kind === 'event' && groups.has('expedition') && UNIT.test(name)) {
    skipped.name++;
    continue;
  }
  if (!extra && kind === 'event' && groups.size === 1 && groups.has('operation') && !sinking) {
    skipped.name++;
    continue;
  }
  // Recent political events and strikes stay out; recent wars and battles are kept.
  if (!extra && kind !== 'war' && year != null && year >= RECENT && (political || groups.has('war') || (kind === 'battle' && !['battle', 'invasion', 'siege'].some((g) => groups.has(g))))) {
    skipped.recent++;
    continue;
  }
  // Only in a class of its own: it needs a date, and to be a fight between armies.
  const minor = !extra && FIGHTS.some((g) => groups.has(g)) && ![...EVENT_GROUPS.map(([g]) => g), 'famous'].some((g) => groups.has(g) && !FIGHTS.includes(g));
  if (minor && (year == null || (year >= 1900 && NO_FIGHT.test(text)) || (year >= RECENT && !/^(?:Siege|Battle|Fall) of /.test(name)))) {
    skipped[year == null ? 'nodetail' : 'recent']++;
    continue;
  }
  if (!extra && Object.entries(DISASTER_CUTOFF).some(([g, y]) => groups.has(g) && !groups.has('war') && (year == null || year >= y))) {
    skipped.recent++;
    continue;
  }
  // A "part of the Cold War" item must at least have a date: that leaves out
  // organisations, places and people filed under it.
  if (!extra && kind === 'event' && groups.size === 1 && groups.has('partof') && year == null) {
    skipped.nodetail++;
    continue;
  }
  const tags = new Set([...groups].filter((g) => !['partof', 'famous', 'extra', ...FIGHTS].includes(g)));
  for (const t of String(extra?.tags || '').split(' ')) if (t) tags.add(t);
  for (const t of String(FAMOUS_EVENTS[r.s] || '').split(' ')) if (t) tags.add(t);
  for (const t of types) if (TYPE_TAGS[t]) tags.add(TYPE_TAGS[t]);
  if (/^Siege of /.test(name)) tags.add('siege');
  if (sinking) tags.add('shipwreck');
  if (/\bnaval\b/i.test(r.desc || '') && kind === 'battle') tags.add('naval');
  if (/^Treaty of |^Peace of /.test(name)) tags.add('treaty');
  // Every war it was part of (the query returns full addresses after the first).
  for (const a of String(r.anc || '').split(' ').map(qid)) if (ANCESTORS[a]) tags.add(ANCESTORS[a]);
  // A treaty that ended a war is a peace treaty.
  if (tags.has('treaty') && /\b(peace|ended the|ending the|end(?:ed)? of the|armistice)\b/i.test(r.desc || '')) tags.add('peace');
  // Theatres of a war are part of it, whether or not Wikidata links them.
  const said = [name, ...String(r.alts || '').split('|')];
  for (const [tag, nameTest, kinds, descTest] of NAMED_TAGS) {
    if (kinds && !kinds.includes(kind)) continue;
    if ((nameTest && said.some((a) => nameTest.test(a))) || (descTest && descTest.test(r.desc || ''))
      || (NAME_ONLY_TAGS[tag] && NAME_ONLY_TAGS[tag].test(bareName) && kind !== 'battle')) tags.add(tag);
  }
  if (kind === 'battle') for (const [test, tag] of WAR_IN_DESC) if (test.test(r.desc || '')) tags.add(tag);
  for (const [part, whole] of Object.entries(PART_OF_WAR)) if (tags.has(part)) tags.add(whole);
  // Where it happened, by today's countries; a location's countries only when
  // it is in one or two (not "the Caribbean Sea", in twenty).
  const located = countryCodes(r.locccs);
  const locatedIn = String(r.locccs || '').split(' ').filter((cc) => countryBy2.has(FOLD[cc] || cc)).length;
  // A war is fought in every country it is located in; a battle in one or two.
  let where = uniq(countryCodes(r.ccs).concat(locatedIn <= 2 || kind === 'war' ? located : []));
  // The US state of Georgia read as the country (Sherman's March to the Sea).
  if (where.includes('US') && where.includes('GE')) where = where.filter((cc) => cc !== 'GE');
  // A pandemic "in" 150 countries is just a pandemic.
  if (kind === 'event' && where.length > 12) where = [];
  // Countries given by hand: Napoleon's invasion of Russia was fought in Russia.
  if (extra?.ccs) where = uniq([...where, ...extra.ccs.split(' ')]);
  if (extra?.only) where = extra.only === '-' ? [] : extra.only.split(' ');
  const p = pointOf(r.coord) || pointOf(r.loccoord);
  // No country on record, but a place on the map (Actium, Majuba Hill): the
  // country there today, or the nearest coast within reach for a sea battle.
  if (!where.length && p && kind !== 'war' && extra?.only !== '-') {
    where = countryCodes(countryAt(p.lon, p.lat));
  }
  let conts = uniq(where.flatMap((cc) => (p && kind !== 'war' ? cityContinents(countryConts, cc, p.lat, p.lon) : countryConts.get(cc) || [])));
  if (!conts.length) conts = contsOfPoint(p);
  // The short everyday forms first ("Waterloo", "Spanish flu"), then Wikidata's
  // own; an all-lowercase alias ("plague", "unification") is too vague to count.
  // Names given by hand all count, however short ("DNA").
  const given = (extra?.aliases || []).filter((a) => okAlias(a, name));
  const aliases = uniq([...given, ...[...(extra && extra.title !== name ? [extra.title, tidy(r.label)] : []), ...eventAliases(name, kind, tags), ...String(r.alts || '').split('|').map(tidy)]
    .filter((a) => okAlias(a, name) && a.length >= 4 && /[\p{Lu}0-9]/u.test(a) && !ATROCITY.test(a) && !/^Tour:|\bAct \d{4}$/.test(a))]).slice(0, Math.max(10, given.length + 4));
  const when = span(start, end && end !== start ? end : null).replace(/–$/, '');
  // A person's article tells their life: say when they were killed instead.
  const killed = /^Assassination of /.test(name) && start != null && extra && !/assassination|murder|killing/i.test(extra.title);
  const life = (d) => d.replace(/\s*\([^()]*\d[^()]*\)/g, '').replace(/ from \d{2,4} (?:to|until) .*?(?= and |$)/g, '').replace(/,? \d{4}(?:[–-]\d{2,4})?$/, '').replace(/^The /, 'the ');
  const killedIn = start > 0 && start < 100 ? `AD ${start}` : span(start, start);
  let desc = killed ? `${shortDesc(life(extra.desc || r.desc || 'killed'), 56)}, killed in ${killedIn}` : extra?.desc || r.desc ? shortDesc(extra?.desc || r.desc) : `${kind === 'event' ? [...tags][0] || 'event' : kind}${where.length ? ` in ${countryBy2.get(where[0]).name}` : ''}`;
  const dated = saysWhen(desc) || (start != null && new RegExp(`\\b${Math.abs(start)}\\b`).test(desc));
  if (when && !killed && !dated && desc.length < 60) desc = `${desc} (${when})`;
  const row = [name, aliases.join('|'), kind, [...tags].sort().join(' '), start, end, where.join(' '), conts.join(' '), extra?.fame ?? fameOf(r.sl), desc];
  row.q = r.s;
  // A raid on the coast doesn't make a country one the war was fought in.
  row.minor = !['battle', 'invasion', 'campaign', 'operation'].some((g) => groups.has(g));
  rows.push(row);
  if (kind === 'war' && ANCESTORS[r.s]) warTagOf.set(row, ANCESTORS[r.s]);
}

// A war was fought wherever its battles were: World War I in France and
// Belgium, though Wikidata only places it "in Europe".
const battlesOf = new Map();
for (const row of rows) {
  if (row[2] !== 'battle' || row.minor) continue;
  for (const t of row[3].split(' ')) {
    if (!battlesOf.has(t)) battlesOf.set(t, new Set());
    for (const cc of row[6].split(' ').filter(Boolean)) battlesOf.get(t).add(cc);
  }
}
for (const [row, tag] of warTagOf) {
  const ccs = uniq([...row[6].split(' ').filter(Boolean), ...(battlesOf.get(tag) || [])]);
  row[6] = ccs.join(' ');
  row[7] = uniq([...row[7].split(' ').filter(Boolean), ...ccs.flatMap((cc) => countryConts.get(cc) || [])]).join(' ');
}
const titled = addTitles(rawDir, rows, { more: (title, row) => eventAliases(title, row[2], new Set(row[3].split(' '))) });
// "Battle of Humaitá" for a siege that has no battle of that name.
const known = new Set(rows.flatMap((r) => [r[0], ...r[1].split('|')]).map(key));
for (const row of rows) {
  const m = /^Siege of (.{3,})$/.exec(row[0].replace(/ \([^)]*\)$/, ''));
  if (m && !known.has(key(`Battle of ${m[1]}`))) row[1] = [row[1], `Battle of ${m[1]}`].filter(Boolean).join('|');
}
rows.sort((a, b) => b[8] - a[8] || (a[0] < b[0] ? -1 : 1));

// Left out on purpose (massacres, genocides, attacks on civilians): named so the
// game can say so. Not where an answer of the same name exists.
const excluded = uniq([...leftOut, ...EXCLUDED_FAMOUS].filter((n) => !known.has(key(n)))).sort();
const out = {
  note: 'Generated by tools/build-events.mjs from Wikidata (CC0). Fame is from Wikipedia sitelink counts.',
  cols: ['name', 'aliases', 'kind', 'tags', 'start', 'end', 'ccs', 'conts', 'fame', 'desc'],
  rows,
  excluded,
};
applyEventAudit(out);
foldEvents(out);
// The other names of a battle's place go after an empty one ("Port Arthur||Lüshun|Dalian"):
// they count for it only when no battle goes by that name itself (js/engine.js).
for (const row of out.rows) {
  if (row[2] !== 'battle') continue;
  const names = [row[0], ...row[1].split('|').filter(Boolean)];
  const has = new Set(names.map(key));
  const more = placeAliases(names, row[6].split(' ')).filter((a) => a.length >= 3 && okAlias(a, row[0]) && !has.has(key(a)));
  if (more.length) row[1] += `||${more.join('|')}`;
}
fs.writeFileSync(path.join(dataDir, 'events.json'), JSON.stringify(out));
// Each row's Wikidata item, for names in other languages (tools/fetch-names.mjs).
fs.writeFileSync(path.join(rawDir, 'qids-events.json'), JSON.stringify(out.rows.map((row) => row.q || null)));
const size = fs.statSync(path.join(dataDir, 'events.json')).size;
const count = (k) => rows.filter((r) => r[2] === k).length;
console.log(`events.json: ${count('battle')} battles, ${count('war')} wars, ${count('event')} other events, ${(size / 1e6).toFixed(2)} MB`);
console.log(`${titled} names from article titles`);
console.log(`skipped: ${Object.entries(skipped).map(([k, v]) => `${v} ${k}`).join(', ')}`);
