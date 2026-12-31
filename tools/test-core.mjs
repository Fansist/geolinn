#!/usr/bin/env node
// Checks the engine against real data: matching, rarity scores, daily picks.
//   node tools/test-core.mjs [--show]

import { VIEWS, viewBox } from '../js/geo.js';
import { emptyPassport, normalizePassport, stamp, summarize as passportSummary, newBadges, strengths } from '../js/passport.js';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { buildAtlas, startAtlas, atlasPart, compileRule, isNameOf, matchGuess, matchLoosely, scoreAnswer, summarize, answerGroups, rateAnswers, blendGroups, PRIOR_PLAYERS, dailyPrompts, dayNumber, describe, dailyPlan, wayTo, historyDailyPrompts, HISTORY_DAILY_FROM, randomPrompts, freeRoamPick, markSeen, THEME_DAILY_FROM, themeDailyLabel, themeDailyPrompts, MAP_FROM, specialWeekFor, matchOutline } from '../js/engine.js';
import { key, rng, normalize, looseKey, battlePlaceKeys, compassOf } from '../js/text.js';
import { namesCheck, namesThatFit } from '../js/local-names.js';
import { MUST_ACCEPT } from './must-accept.mjs';
import { FAMOUS_SITES } from './must-accept-more.mjs';
import { HERITAGE_NAMES, HERITAGE_ADDED, HERITAGE_LOST } from './world-heritage.mjs';
import { mergeProgress, stableJson, streaksOf, ownTally } from '../js/sync-merge.js';
import { passwordProblem, hashPassword } from '../js/login.js';
import { streakState } from '../js/streaks.js';
import { LOOKS, SPRITES, lookAt } from '../js/landscape.js';
import { REGIONS } from '../js/tiers.js';
import { lifetimeKm, explorerRank, EXPLORER_RANKS } from '../js/ranks.js';
import { fits, factLine, sentences } from '../js/facts.js';
import { nameProblem, usernameProblem, PART_SOURCE, WORD_SOURCE, OTHER_PART_SOURCE, OTHER_WORD_SOURCE, WEB_SOURCE, cleanGroupCode, showGroupCode } from '../js/nickname.js';
import { columnsOf, rowsOf } from '../js/columns.js';
import { buildShell, importsOf } from './build-shell.mjs';
import { BLITZ_TOPICS, blitzPool, pickBlitz, rememberBlitz, keepBest, encodeBlitz, decodeBlitz } from '../js/blitz.js';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));
const t0 = Date.now();
const hasHistory = fs.existsSync(path.join(root, 'data', 'history.json'));
const hasEvents = fs.existsSync(path.join(root, 'data', 'events.json'));
const atlas = buildAtlas({
  countries: read('countries.json'), states: read('states.json'), cities: read('cities.json'), physical: read('physical.json'),
  history: hasHistory ? read('history.json') : null, events: hasEvents ? read('events.json') : null,
});
const prompts = read('prompts.json');
const byId = new Map(prompts.map((p) => [p.id, p]));
console.log(`atlas: ${atlas.entities.length} places, ${atlas.index.size} names, built in ${Date.now() - t0} ms`);
const show = process.argv.includes('--show');

let failures = 0;
function check(promptId, guess, expected, nameIs) {
  const p = byId.get(promptId);
  assert.ok(p, `no prompt ${promptId}`);
  const rule = compileRule(p.rule);
  const m = matchGuess(atlas, rule, guess);
  const ok = m.status === expected && (!nameIs || m.e?.name === nameIs);
  if (!ok) {
    failures++;
    console.log(`FAIL ${promptId} "${guess}": got ${m.status} ${m.e ? `${m.e.name} (${describe(atlas, m.e)})` : ''}, expected ${expected} ${nameIs || ''}`);
  }
  return m;
}

// New prompt families use the host countries and the presidents' terms.
check('c-host-worldcup-men', 'RSA', 'correct', 'South Africa');
check('c-host-worldcup-men', 'Argentinna', 'correct', 'Argentina');
check('c-host-worldcup-men', 'Tokyo', 'wrong');
check('c-host-worldcup-women', 'USA', 'correct', 'United States');
check('c-host-worldcup-women', 'Austraalia', 'correct', 'Australia');
check('c-host-worldcup-women', 'Austria', 'wrong');
check('c-host-olympics-summer', 'UK', 'correct', 'United Kingdom');
check('c-host-olympics-summer', 'Grecee', 'correct', 'Greece');
check('c-host-olympics-summer', 'Paris', 'wrong');
check('c-host-olympics-winter', 'South Kora', 'correct', 'South Korea');
check('c-host-olympics-winter', 'Bosnia', 'correct');
check('c-host-olympics-winter', 'Sarajevo', 'wrong');
check('c-island-caribbean', 'Domincan Republic', 'correct', 'Dominican Republic');
check('c-island-caribbean', 'St Lucia', 'correct', 'Saint Lucia');
check('c-island-caribbean', 'Puerto Rico', 'wrong');
check('h-uspres-before-1900', 'Washington DC', 'wrong');
check('h-uspres-1900s', 'Benjamin Franklin', 'wrong');

// Exact names, aliases, accents, generic words, typos.
check('c-cont-EU', 'France', 'correct', 'France');
check('c-cont-EU', 'Holland', 'correct', 'Netherlands');
check('c-cont-EU', 'england', 'correct', 'United Kingdom');
check('c-cont-EU', 'Brazil', 'wrong');
check('c-cont-EU', 'Fraance', 'correct', 'France');
check('c-cont-EU', 'Xyzzyland', 'unknown');
check('c-cont-AS', 'Burma', 'correct', 'Myanmar');
check('c-cont-AF', 'congo', 'correct');
check('c-cont-AF', 'Ivory Coast', 'correct');
check('c-cont-AF', "Côte d'Ivoire", 'correct');
check('c-border-DEU', 'Czech Republic', 'correct', 'Czechia');
check('c-border-DEU', 'Italy', 'wrong');
check('c-any', 'Greenland', 'wrong');
check('c-any', 'Columbia', 'correct', 'Colombia');
check('n-desert', 'Antarctica', 'correct');
check('ci-any', 'Naypyidaw', 'correct', 'Nay Pyi Taw');
check('c-any', 'Turkey', 'correct');
check('ci-in-FR', 'Paris', 'correct', 'Paris');
check('ci-in-FR', 'Cannes', 'correct');
check('ci-in-FR', 'saint etienne', 'correct', 'Saint-Étienne');
check('ci-in-FR', 'St Etienne', 'correct', 'Saint-Étienne');
check('ci-in-FR', 'London', 'wrong');
check('ci-in-DE', 'Munich', 'correct');
check('ci-in-DE', 'München', 'correct');
check('ci-in-DE', 'Koln', 'correct');
check('ci-in-IN', 'Bombay', 'correct', 'Mumbai');
check('ci-start-b', 'Bombay', 'correct', 'Mumbai');
check('ci-start-k', 'Kiev', 'correct', 'Kyiv');
check('ci-start-k', 'Paris', 'wrong');
check('ci-capital', 'Canberra', 'correct');
check('ci-capital', 'Sydney', 'wrong');
check('ci-capital', 'Lagos', 'wrong');
check('ci-capital', 'Johannesburg', 'wrong');
check('ci-capital', 'Pretoria', 'correct');
check('ci-capital', 'The Hague', 'correct');
check('ci-capital-SA', 'Brasilia', 'correct');
check('us-city-any', 'NYC', 'correct', 'New York City');
check('us-city-any', 'New York', 'correct', 'New York City');
check('us-city-any', 'Washington DC', 'correct');
check('us-city-TX', 'Paris', 'correct');
check('us-city-TX', 'Houston', 'correct');
check('us-city-TX', 'Hosuton', 'correct', 'Houston');
check('us-city-TX', 'Chicago', 'wrong');
check('us-state-any', 'New York', 'correct', 'New York');
check('us-border-TN', 'Kentucky', 'correct');
check('us-border-TN', 'Texas', 'wrong');
check('us-capital', 'Sacramento', 'correct');
check('us-capital', 'Los Angeles', 'wrong');
check('us-flag-M', 'Minnesota', 'correct');
check('n-river-any', 'Mississippi River', 'correct', 'Mississippi');
check('n-river-any', 'the Thames', 'correct', 'Thames');
check('n-river-any', 'River Thames', 'correct', 'Thames');
check('n-river-EU', 'Danube', 'correct');
check('n-river-EU', 'Donau', 'correct');
check('n-river-EU', 'Nile', 'wrong');
check('n-lake-any', 'Superior', 'correct', 'Lake Superior');
check('n-lake-any', 'Loch Ness', 'correct');
check('n-lake-AF', 'Victoria', 'correct', 'Lake Victoria');
check('n-mountain-any', 'Everest', 'correct', 'Mount Everest');
check('n-mountain-any', 'Mt. Fuji', 'correct', 'Mount Fuji');
check('n-mountain-any', 'Mt Kilimanjaro', 'correct');
check('n-mountain-any', 'Matterhorn', 'correct');
check('n-volcano', 'Vesuvius', 'correct');
check('n-volcano', 'Matterhorn', 'wrong');
check('n-range-any', 'Rockies', 'correct', 'Rocky Mountains');
check('n-range-any', 'Alps', 'correct');
check('n-island-any', 'Sicily', 'correct');
check('n-island-any', 'Manhattan', 'correct');
check('n-desert', 'Sahara Desert', 'correct', 'Sahara');
check('n-desert', 'Gobi', 'correct');
check('n-sea', 'Pacific', 'correct', 'Pacific Ocean');
check('n-sea', 'Mediterranean', 'correct');
check('n-waterfall', 'Niagara', 'correct', 'Niagara Falls');

// Misspellings: autocorrect only ever reads a typo as one of the prompt's own
// answers; sound-alikes and doubled letters count, famous people go by surname,
// wars by what sets them apart. Real things typed right that don't fit stay wrong.
check('c-cont-AF', 'equatorial gueine', 'correct', 'Equatorial Guinea');
check('c-equator', 'equatorial gueine', 'unknown');
check('c-equator', 'Equatorial Guinea', 'wrong');
check('c-cont-AF', 'zimbabwae', 'correct', 'Zimbabwe');
check('c-cont-EU', 'lichtenstein', 'correct', 'Liechtenstein');
check('c-cont-AS', 'kirgistan', 'correct', 'Kyrgyzstan');
check('c-cont-AS', 'phillipines', 'correct', 'Philippines');
check('c-cont-OC', 'tuvula', 'correct', 'Tuvalu');
check('c-cont-OC', 'kiribas', 'correct', 'Kiribati');
check('us-state-any', 'misisipi', 'correct', 'Mississippi');
check('us-state-any', 'conneticut', 'correct', 'Connecticut');
check('n-lake-any', 'titikaka', 'correct', 'Lake Titicaca');
check('ci-in-FR', 'strassbourg', 'correct', 'Strasbourg');
check('c-cont-AF', 'swedan', 'correct', 'Sudan');
check('us-state-any', 'pariss', 'unknown');
check('us-state-any', 'Paris', 'wrong');
check('c-cont-SA', 'columbia', 'correct', 'Colombia');
check('c-cont-OC', 'Austria', 'wrong');
check('c-cont-AS', 'Chile', 'wrong');
check('c-any', 'Bali', 'wrong');
check('ci-in-FR', 'Bari', 'wrong');
check('ci-in-IT', 'Nice', 'wrong');
if (hasHistory) {
  check('h-p-nobelphysics', 'Marie Curie', 'correct', 'Marie Curie');
  check('h-p-nobelphysics', 'curie', 'correct', 'Marie Curie');
  check('h-p-composer', 'beethovan', 'correct', 'Ludwig van Beethoven');
  check('h-p-composer', 'chopan', 'correct', 'Frédéric Chopin');
  check('h-p-ukpm', 'sunak', 'correct', 'Rishi Sunak');
  check('h-p-ukpm', 'pitt', 'correct', 'William Pitt the Younger');
  check('h-p-capm', 'mcdonald', 'correct', 'John A. Macdonald');
  check('h-p-dechancellor', 'bismark', 'correct', 'Otto von Bismarck');
  check('h-p-dechancellor', 'Bismarck', 'correct', 'Otto von Bismarck');
  check('h-p-dechancellor', 'Stresemann', 'correct', 'Gustav Stresemann');
  check('h-p-roman', 'Romulus Augustulus', 'correct', 'Romulus Augustus');
  check('h-p-engmonarch', 'George III', 'correct', 'George III of Great Britain');
  check('h-p-uspres', 'eisenhauer', 'correct', 'Dwight D. Eisenhower');
  check('h-ancient-GR', 'Acropolis', 'correct', 'Acropolis of Athens');
  check('h-ancient-GR', 'parthenon', 'correct', 'Parthenon');
  check('h-whs-any', 'machu pichu', 'correct', 'Machu Picchu');
  check('h-lost-any', 'chekoslovakia', 'correct', 'Czechoslovakia');
}

// Battles, wars and events: by full name or the place alone, and nothing else.
if (hasEvents && byId.has('h-bt-any')) {
  check('h-bt-napoleonic', 'Waterloo', 'correct', 'Battle of Waterloo');
  check('h-bt-napoleonic', 'battle of austerlitz', 'correct', 'Battle of Austerlitz');
  check('h-bt-napoleonic', 'Trafalgar', 'correct', 'Battle of Trafalgar');
  check('h-bt-ww2', 'Stalingrad', 'correct', 'Battle of Stalingrad');
  check('h-bt-ww2', 'D-Day', 'correct', 'Normandy landings');
  check('h-bt-ww2', 'pearl harbour', 'correct');
  check('h-bt-ww2', 'Midway', 'correct', 'Battle of Midway');
  check('h-bt-ww2', 'Waterloo', 'wrong', 'Battle of Waterloo');
  // Wars named for what they are, and by what sets them apart.
  check('h-war-civil', 'Inca Civil War', 'correct', 'Inca Civil War');
  check('h-war-civil', 'spanish', 'correct', 'Spanish Civil War');
  check('h-war-independence', 'algerian', 'correct', 'Algerian War');
  check('h-war-independence', 'american', 'correct', 'American Revolutionary War');
  check('h-war-independence', 'dutch', 'correct', "Eighty Years' War");
  check('h-war-independence', 'greek', 'correct', 'Greek War of Independence');
  check('h-war-any', 'Cristero War', 'correct', 'Cristero War');
  check('h-ev-revolution', 'french', 'correct', 'French Revolution');
  check('h-bt-napoleonic', 'Trafalgar', 'correct', 'Battle of Trafalgar');
  check('h-bt-ww1', 'Somme', 'correct');
  check('h-bt-ww1', 'verdun', 'correct');
  check('h-bt-ww1', 'Gallipoli', 'correct');
  check('h-bt-acw', 'Gettysburg', 'correct', 'Battle of Gettysburg');
  check('h-bt-acw', 'Antietam', 'correct', 'Battle of Antietam');
  check('h-bt-any', 'Hastings', 'correct', 'Battle of Hastings');
  check('h-bt-any', 'Thermopylae', 'correct', 'Battle of Thermopylae');
  check('h-bt-any', 'agincourt', 'correct', 'Battle of Agincourt');
  check('h-bt-any', 'Cannae', 'correct', 'Battle of Cannae');
  check('h-bt-any', 'Battle of Marathon', 'correct', 'Battle of Marathon');
  check('h-bt-any', 'Waterlo', 'correct', 'Battle of Waterloo');
  check('h-war-any', 'World War II', 'correct', 'World War II');
  check('h-war-any', 'WW2', 'correct', 'World War II');
  check('h-war-any', 'vietnam war', 'correct', 'Vietnam War');
  check('h-war-any', 'Hundred Years War', 'correct', "Hundred Years' War");
  check('h-war-any', 'Battle of Waterloo', 'wrong', 'Battle of Waterloo');
  check('h-ev-revolution', 'French Revolution', 'correct', 'French Revolution');
  check('h-ev-revolution', 'russian revolution', 'correct');
  check('h-ev-treaty', 'Treaty of Versailles', 'correct');
  check('h-ev-treaty', 'Peace of Westphalia', 'correct', 'Peace of Westphalia');
  check('h-ev-eruption', 'Krakatoa', 'correct');
  check('h-ev-eruption', 'Vesuvius', 'correct');
  check('h-ev-epidemic', 'Black Death', 'correct', 'Black Death');
  check('h-ev-epidemic', 'Spanish flu', 'correct');
  check('h-ev-shipwreck', 'Titanic', 'correct');
  check('h-ev-coldwar', 'Cuban Missile Crisis', 'correct', 'Cuban Missile Crisis');
  check('h-ev-frenchrev', 'Storming of the Bastille', 'correct', 'Storming of the Bastille');
  check('h-ev-frenchrev', 'Bastille', 'correct', 'Storming of the Bastille');
  // Atrocities are never answers.
  for (const pid of ['h-ev-coldwar', 'h-bt-ww2', 'h-war-any', 'h-ev-rebellion']) {
    for (const g of ['Holocaust', 'Nanjing Massacre', 'Bombing of Dresden', 'Atomic bombings of Hiroshima and Nagasaki', 'September 11 attacks']) {
      const m = matchGuess(atlas, compileRule(byId.get(pid).rule), g);
      if (m.status === 'correct') { failures++; console.log(`FAIL ${pid} accepted ${g} (${m.e.name})`); }
    }
  }
  for (const e of [...atlas.byKind.get('battle'), ...atlas.byKind.get('war'), ...atlas.byKind.get('event')]) {
    // The Boston Massacre (five killed in a street clash) is a key event of the American Revolution.
    if (/massacre|genocide|holocaust|pogrom/i.test(e.name) && e.name !== 'Boston Massacre') { failures++; console.log(`FAIL atrocity in the data: ${e.name}`); }
  }
}

// Rarity: obvious answers score low, deep cuts high.
function points(promptId, guess) {
  const rule = compileRule(byId.get(promptId).rule);
  const m = matchGuess(atlas, rule, guess);
  assert.equal(m.status, 'correct', `${promptId} ${guess}`);
  return scoreAnswer(atlas, rule, m.e);
}
const samples = {
  'c-cont-EU': ['France', 'Germany', 'Italy', 'Spain', 'Poland', 'Croatia', 'Estonia', 'Moldova', 'Liechtenstein'],
  'ci-in-FR': ['Paris', 'Lyon', 'Marseille', 'Nice', 'Bordeaux', 'Cannes', 'Avignon', 'Argenteuil', 'Quimper', 'Mende'],
  'ci-cont-EU': ['London', 'Paris', 'Rome', 'Madrid', 'Berlin', 'Barcelona', 'Lisbon', 'Krakow', 'Ghent', 'Tromsø', 'Mende'],
  'ci-start-k': ['Kyiv', 'Kolkata', 'Kabul', 'Kyoto', 'Kansas City', 'Krakow', 'Kingston', 'Knoxville', 'Kaunas'],
  'us-city-TX': ['Houston', 'Dallas', 'Austin', 'San Antonio', 'El Paso', 'Waco', 'Amarillo', 'Paris', 'Marfa'],
  'us-state-any': ['California', 'Texas', 'Florida', 'Ohio', 'Vermont', 'Delaware', 'North Dakota'],
  'n-river-any': ['Nile', 'Amazon', 'Mississippi', 'Thames', 'Danube', 'Volga', 'Isar', 'Shannon'],
  'n-mountain-any': ['Everest', 'K2', 'Kilimanjaro', 'Mont Blanc', 'Matterhorn', 'Ben Nevis', 'Mount Rainier', 'Toubkal'],
  'n-lake-any': ['Lake Superior', 'Lake Victoria', 'Loch Ness', 'Lake Baikal', 'Lake Como', 'Lake Bled'],
};
for (const [pid, guesses] of Object.entries(samples)) {
  const rule = compileRule(byId.get(pid).rule);
  const groups = answerGroups(atlas, rule);
  const row = guesses.map((g) => {
    const r = points(pid, g);
    return `${g} ${r.points} (${(r.share * 100).toFixed(1)}%)`;
  });
  const s = summarize(atlas, rule, groups);
  if (show) {
    console.log(`\n${byId.get(pid).text} [${groups.size} answers]\n  ${row.join(' · ')}`);
    console.log(`  top: ${s.top.map((t) => `${t.name} ${(t.share * 100).toFixed(1)}%`).join(', ')}\n  gems: ${s.gems.join(', ')}`);
  }
  // Monotonic: the first (most obvious) sample must not outscore the last.
  const first = points(pid, guesses[0]).points;
  const last = points(pid, guesses[guesses.length - 1]).points;
  if (!(first < last)) { failures++; console.log(`FAIL rarity order ${pid}: ${first} vs ${last}`); }
}

// The "every answer" list rates each answer exactly as scoring would, for every prompt.
{
  const t2 = Date.now();
  let checked = 0;
  for (const p of prompts) {
    const rule = compileRule(p.rule);
    const groups = answerGroups(atlas, rule);
    const rows = rateAnswers(atlas, rule, groups);
    assert.equal(rows.length, groups.size, `${p.id} row count`);
    const n = rows.length;
    const idx = new Set();
    if (n <= 300) for (let i = 0; i < n; i++) idx.add(i);
    else {
      for (let i = 0; i < 120; i++) idx.add(i);
      for (let i = n - 40; i < n; i++) idx.add(i);
      for (let i = 0; i < 160; i++) idx.add(Math.floor((i / 160) * n));
    }
    let lastNatural = 0;
    for (let i = 0; i < n; i++) {
      const pts = { path: 10, trod: 25, scenic: 50, remote: 75, uncharted: 100 }[rows[i].natural];
      if (pts < lastNatural) { failures++; console.log(`FAIL ${p.id}: natural tier drops at #${i + 1} ${rows[i].name}`); break; }
      lastNatural = pts;
    }
    for (const i of idx) {
      const r = rows[i];
      const s = scoreAnswer(atlas, rule, r.e, groups);
      checked++;
      if (s.tier !== r.tier || s.points !== r.points) {
        failures++;
        console.log(`FAIL ${p.id} #${i + 1} ${r.name}: list says ${r.tier} ${r.points}, scoring says ${s.tier} ${s.points}`);
      }
    }
  }
  console.log(`every-answer ratings: ${checked} answers across ${prompts.length} prompts match scoring (${Date.now() - t2} ms)`);
  const fr = rateAnswers(atlas, compileRule(byId.get('ci-in-FR').rule));
  if (show) console.log('ci-in-FR first 8:', fr.slice(0, 8).map((r) => `${r.name} ${r.points}`).join(', '));
  assert.equal(fr[0].name, 'Paris');
  assert.equal(fr[0].tier, 'path');
}

// Real answers blended with estimates.
{
  const t3 = Date.now();
  const tierOf = (pid, counts, name) => {
    const rule = compileRule(byId.get(pid).rule);
    const groups = blendGroups(answerGroups(atlas, rule), new Map(Object.entries(counts)));
    const m = matchGuess(atlas, rule, name);
    return scoreAnswer(atlas, rule, m.e, groups);
  };
  // No real answers: identical to the estimate.
  const fr = answerGroups(atlas, compileRule(byId.get('ci-in-FR').rule));
  assert.equal(blendGroups(fr, new Map()), fr);
  assert.equal(blendGroups(fr, new Map([['notaplace', 5]])), fr, 'unknown keys are ignored');
  // A few players: the estimate still leads, one real "Quimper" makes it less rare.
  const few = { paris: 15, lyon: 4, marseille: 3, nice: 2, bordeaux: 2, quimper: 1, lille: 1, toulouse: 1, annecy: 1 };
  const q0 = tierOf('ci-in-FR', {}, 'Quimper');
  const q1 = tierOf('ci-in-FR', few, 'Quimper');
  const a1 = tierOf('ci-in-FR', few, 'Argenteuil');
  if (show) console.log(`\nblend: Quimper alone ${q0.tier}, with 30 players (1 said it) ${q1.tier}; Argenteuil (0 said it) ${a1.tier}; players ${q1.players}`);
  assert.equal(q1.players, 30);
  assert.ok(q1.points <= q0.points, 'a real answer never makes an answer rarer');
  // Many players giving an estimated-rare answer: a tourist trap from real data.
  const many = { paris: 120, lyon: 30, marseille: 20, quimper: 45, nice: 5 };
  const qt = tierOf('ci-in-FR', many, 'Quimper');
  if (show) console.log(`blend: 220 players, 45 said Quimper -> ${qt.tier} (${(qt.share * 100).toFixed(1)}%)`);
  assert.equal(qt.tier, 'trap');
  // Hand-picked traps give way to real data once it outweighs the estimate.
  const eu = { france: 60, germany: 40, italy: 30, spain: 25, poland: 10, croatia: 5 };
  assert.equal(tierOf('c-cont-EU', {}, 'Liechtenstein').tier, 'trap');
  const li = tierOf('c-cont-EU', eu, 'Liechtenstein');
  if (show) console.log(`blend: ${li.players} players, none said Liechtenstein -> ${li.tier}`);
  assert.notEqual(li.tier, 'trap');
  // The every-answer list agrees with scoring under random real answers, for many prompts.
  const random = rng(7);
  let checked = 0;
  for (const p of prompts.filter((_, i) => i % 6 === 0)) {
    const rule = compileRule(p.rule);
    const est = answerGroups(atlas, rule);
    const list = [...est.values()].sort((a, b) => b.w - a.w);
    // A retired prompt can be left with no answers (Palestine's borders).
    if (!list.length && p.retired) continue;
    let total = 0;
    for (const g of list) total += g.w;
    const counts = new Map();
    const players = 20 + Math.floor(random() * 400);
    for (let i = 0; i < players; i++) {
      let pick;
      if (random() < 0.15) pick = list[Math.floor(random() * list.length)];
      else {
        let r = random() * total;
        pick = list.find((g) => (r -= g.w) <= 0) || list[0];
      }
      const k = pick.e.k;
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    const groups = blendGroups(est, counts);
    const rows = rateAnswers(atlas, rule, groups);
    const idx = rows.length <= 200 ? rows.map((_, i) => i) : [...Array(200)].map((_, i) => Math.floor((i / 200) * rows.length));
    for (const i of idx) {
      const s = scoreAnswer(atlas, rule, rows[i].e, groups);
      checked++;
      if (s.tier !== rows[i].tier) {
        failures++;
        console.log(`FAIL blended ${p.id} #${i + 1} ${rows[i].name}: list ${rows[i].tier}, scoring ${s.tier}`);
      }
    }
    let last = 0;
    for (const r of rows) {
      const pts = { path: 10, trod: 25, scenic: 50, remote: 75, uncharted: 100 }[r.natural];
      if (pts < last) { failures++; console.log(`FAIL blended ${p.id}: natural tier drops at ${r.name}`); break; }
      last = pts;
    }
  }
  console.log(`blended ratings: ${checked} answers match scoring (prior ${PRIOR_PLAYERS} players, ${Date.now() - t3} ms)`);
}

// History: people, lost countries, historic places and tagged cities.
if (hasHistory) {
  const H = (id, guess, expected, nameIs) => (byId.has(id) ? check(id, guess, expected, nameIs) : console.log(`(skipped ${id}: no such prompt)`));
  H('h-p-uspres', 'Lincoln', 'correct', 'Abraham Lincoln');
  H('h-p-uspres', 'abe lincoln', 'correct', 'Abraham Lincoln');
  H('h-p-uspres', 'FDR', 'correct', 'Franklin Delano Roosevelt');
  H('h-p-uspres', 'Winston Churchill', 'wrong');
  H('h-p-ukpm', 'Churchill', 'correct', 'Winston Churchill');
  H('h-p-engmonarch', 'Henry VIII', 'correct', 'Henry VIII of England');
  H('h-p-engmonarch', 'henry 8', 'correct', 'Henry VIII of England');
  H('h-p-roman', 'Augustus', 'correct', 'Augustus');
  H('h-p-frmonarch', 'Napoleon Bonaparte', 'correct', 'Napoleon');
  H('h-p-composer', 'Goethe', 'wrong');
  H('h-p-painter', 'Van Gogh', 'correct', 'Vincent van Gogh');
  H('h-lost-any', 'Russia', 'wrong');
  H('h-lost-any', 'Hamburg', 'wrong');
  H('h-whs-IT', 'Colosseum', 'correct', 'Colosseum');
  H('h-whs-ES', 'Sagrada Familia', 'correct');
  H('h-whs-any', 'Great Wall of China', 'correct', 'Great Wall of China');
  H('h-whs-any', 'Machu Picchu', 'correct', 'Machu Picchu');
  H('h-p-pharaoh', 'Tutankhamun', 'correct', 'Tutankhamun');
  H('h-p-explorer', 'Magellan', 'correct', 'Ferdinand Magellan');
  H('h-p-composer', 'Mozart', 'correct', 'Wolfgang Amadeus Mozart');
  H('h-lost-any', 'Soviet Union', 'correct', 'Soviet Union');
  H('h-lost-any', 'USSR', 'correct', 'Soviet Union');
  H('h-lost-any', 'Prussia', 'correct');
  H('h-lost-any', 'Yugoslavia', 'correct', 'Yugoslavia');
  H('h-lost-any', 'France', 'wrong');
  H('h-empire-any', 'Ottoman Empire', 'correct', 'Ottoman Empire');
  H('h-empire-any', 'Mughal Empire', 'correct', 'Mughal Empire');
  H('h-part-ussr', 'Ukraine', 'correct', 'Ukraine');
  H('h-part-ussr', 'Poland', 'wrong');
  H('h-part-british', 'India', 'correct', 'India');
  H('h-oly-summer', 'Barcelona', 'correct', 'Barcelona');
  H('h-oly-winter', 'Lillehammer', 'correct', 'Lillehammer');
  H('h-oly-summer', 'Lillehammer', 'wrong');
  H('h-formercap', 'Rio de Janeiro', 'correct', 'Rio de Janeiro');
  H('h-formercap', 'Kyoto', 'correct', 'Kyoto');
  H('h-formercap', 'Paris', 'wrong');
  H('h-ancient-any', 'Pompeii', 'correct', 'Pompeii');
  H('h-ancient-any', 'Troy', 'correct');
  H('h-whs-SA', 'Machu Picchu', 'correct', 'Machu Picchu');
}

// X marks the spot: every prompt has one treasure, it is a valid answer, and
// typing it scores the treasure tier both in play and in the answer list.
{
  let withGem = 0;
  const lopsided = [];
  for (const [i, p] of prompts.entries()) {
    if (!p.rule.gem) continue;
    withGem++;
    const rule = compileRule(p.rule);
    const m = matchGuess(atlas, rule, p.rule.gem);
    if (m.status !== 'correct') {
      failures++;
      console.log(`FAIL treasure ${p.id}: "${p.rule.gem}" is ${m.status}`);
      continue;
    }
    const groups = answerGroups(atlas, rule);
    const sc = scoreAnswer(atlas, rule, m.e, groups);
    const rows = rateAnswers(atlas, rule, groups);
    const gems = rows.filter((r) => r.tier === 'gem');
    if (sc.tier !== 'gem' || sc.points !== 150 || gems.length !== 1) {
      failures++;
      console.log(`FAIL treasure ${p.id}: scored ${sc.tier}, ${gems.length} treasure rows`);
    }
    if (rows.length > 2 && rows[0].share >= 0.8 && !p.retired) lopsided.push(p.id);
    // Whatever the list, there is something rarer to show beyond the top five.
    if (i % 6 === 0 && rows.length > 5) assert.ok(summarize(atlas, rule, groups).gems.length, `${p.id}: no rare finds among ${rows.length} answers`);
  }
  // One answer never takes nearly all of the estimate: the second best known
  // would score like a deep cut. (Questions out on the day of the last build
  // keep their scoring until the next one.)
  assert.ok(lopsided.length <= 4, `one answer dwarfs the rest: ${lopsided.join(' ')}`);
  assert.ok(withGem >= prompts.length * 0.99, `only ${withGem} of ${prompts.length} prompts have a treasure`);
  console.log(`treasures: ${withGem} prompts, each a valid answer scoring 150`);
}

// Past daily rounds never change: these were played before history arrived.
assert.deepEqual(dailyPrompts(prompts, 1).map((p) => p.id), ['n-lake-in-CA', 'ci-in-DE', 'ci-start-r', 'c-end-ia', 'us-mountain', 'c-area-1m', 'n-range-NA']);
assert.deepEqual(dailyPrompts(prompts, 2).map((p) => p.id), ['n-river-in-BR', 'ci-end-sk', 'us-city-TN', 'ci-in-CU', 'c-landlocked', 'c-reg-WAfrica', 'n-mountain-4000']);
if (prompts.some((p) => p.cat === 'history')) {
  // Day 3, the first with history, was out before historic sites were made rarer.
  assert.deepEqual(dailyPrompts(prompts, 3).map((p) => p.id), ['us-city-any', 'n-river-AF', 'c-start-b', 'h-p-nobelphysics', 'ci-words2', 'n-island-EU', 'c-border-CHE']);
  let sites = 0;
  for (let d = 4; d <= 368; d++) if (dailyPrompts(prompts, d).some((p) => /^h-(whs|ancient)/.test(p.id))) sites++;
  assert.ok(sites < 365 * 0.3, `historic sites on ${sites} of 365 days`);
  for (let d = 3; d <= 30; d++) {
    const cats = dailyPrompts(prompts, d).map((p) => p.cat);
    assert.ok(cats.includes('history'), `day ${d} has no history prompt`);
    assert.equal(cats.filter((c) => c === 'cities').length, dailyPlan(d).filter((c) => c === 'cities').length);
  }
}

// The History daily: seven prompts from seven families, never the family of
// the main daily's history prompt, and the first one stays as released.
if (prompts.some((p) => p.cat === 'history')) {
  assert.deepEqual(historyDailyPrompts(prompts, HISTORY_DAILY_FROM).map((p) => p.id),
    ['h-war-in-CN', 'h-bt-any', 'h-p-pope', 'h-empire-AF', 'h-p-usfirstlady', 'h-ev-expedition', 'h-ancient-GR']);
  assert.equal(historyDailyPrompts(prompts, HISTORY_DAILY_FROM - 1).length, 0);
  for (let d = HISTORY_DAILY_FROM; d <= 200; d++) {
    const h = historyDailyPrompts(prompts, d);
    assert.equal(h.length, 7, `History daily ${d} has ${h.length} prompts`);
    // History prompts, and from MAP_FROM one tap-the-map version of a history prompt.
    assert.ok(h.every((p) => p.cat === 'history' || (d >= MAP_FROM && p.cat === 'map' && p.base === 'history')), `History daily ${d}: ${h.map((p) => p.id).join(' ')}`);
    const fam = (p) => p.family.replace(/^m-/, '');
    assert.equal(new Set(h.map(fam)).size, 7, `History daily ${d} repeats a family`);
    const main = new Set(dailyPrompts(prompts, d).filter((p) => p.cat === 'history').map((p) => p.family));
    assert.ok(!h.some((p) => main.has(fam(p))), `History daily ${d} shares a family with the main daily`);
  }
}

// Challenge links round-trip, and anything malformed or tampered is rejected.
{
  const { encodeChallenge, decodeChallenge } = await import('../js/challenge.js');
  const known = new Set(prompts.map((p) => p.id));
  const ids = dailyPrompts(prompts, 3).map((p) => p.id);
  const results = ids.map((id, i) => ({ id, points: [150, 10, 0, 75, 50, 25, 100][i], tier: i ? null : 'gem', answer: i === 2 ? null : `Zürich ${i}` }));
  const token = encodeChallenge({ mode: 'daily', day: 3, name: 'Otter', ids, results });
  const back = decodeChallenge(token, known);
  assert.deepEqual(back.ids, ids);
  assert.deepEqual(back.results.map((r) => r.points), results.map((r) => r.points));
  assert.equal(back.results[0].answer, 'Zürich 0');
  assert.equal(back.results[2].answer, null);
  assert.equal(back.name, 'Otter');
  assert.ok(token.length < 700);
  for (const bad of ['', 'x', token.slice(0, 40), `${token}A`, encodeChallenge({ mode: 'daily', ids: ['nope'], results: [{ points: 1 }] }),
    encodeChallenge({ mode: 'daily', ids, results: results.map((r) => ({ ...r, points: 301 })) }),
    encodeChallenge({ mode: 'other', ids, results })]) {
    assert.equal(decodeChallenge(bad, known), null, `accepted ${bad.slice(0, 20)}`);
  }
  // A treasure on the question that counts double, and the Outline daily's right answers.
  const summit = decodeChallenge(encodeChallenge({ mode: 'daily', day: 9, ids, results: results.map((r, i) => ({ ...r, points: i === 6 ? 300 : 100, tier: 'gem' })) }), known);
  assert.equal(summit?.results[6].points, 300);
  const outlines = ['o-FR', 'o-IT', 'o-CL'];
  const drawn = decodeChallenge(encodeChallenge({ mode: 'odaily', day: 9, ids: outlines, results: outlines.map((id, i) => ({ id, points: i ? 98 : 0, tier: i ? 'found' : 'lost', answer: i ? 'Italy' : null })) }), new Set(outlines));
  assert.deepEqual(drawn?.results.map((r) => r.tier), ['lost', 'found', 'found']);
}

// Leaderboard names: always valid, and the lists match the database's.
{
  const { randomName, validName, ADJECTIVES, NOUNS } = await import('../js/names.js');
  const r = rng(42);
  for (let i = 0; i < 2000; i++) assert.ok(validName(randomName(r)));
  for (const bad of ['', 'Rude Word', 'brave otter', 'Brave Otter 100', 'Brave  Otter', 'Brave Otter <b>']) assert.ok(!validName(bad), bad);
  const sql = fs.readFileSync(path.join(root, 'supabase/schema.sql'), 'utf8');
  const fn = sql.slice(sql.indexOf('valid_explorer_name(p_name text)'));
  const lists = [...fn.matchAll(/array\[([^\]]*)\]/g)].slice(0, 2).map((m) => [...m[1].matchAll(/'(\w+)'/g)].map((x) => x[1]));
  assert.deepEqual(lists, [ADJECTIVES, NOUNS]);
}

// Daily selection is deterministic and full.
const d1 = dailyPrompts(prompts, 1).map((p) => p.id);
assert.deepEqual(d1, dailyPrompts(prompts, 1).map((p) => p.id));
assert.equal(d1.length, 7);
const seen = new Map();
for (let d = 1; d <= 60; d++) {
  const ids = dailyPrompts(prompts, d).map((p) => p.id);
  assert.equal(new Set(ids).size, 7, `day ${d} has duplicates`);
  for (const id of ids) seen.set(id, (seen.get(id) || 0) + 1);
}
if (show) {
  for (let d = 1; d <= 3; d++) console.log(`day ${d}:`, dailyPrompts(prompts, d).map((p) => p.text).join(' | '));
}
const maxRepeat = Math.max(...seen.values());
assert.ok(maxRepeat <= 3, `a prompt repeated ${maxRepeat} times in 60 days`);
assert.equal(dayNumber(new Date(2026, 11, 15, 9)), 1);
assert.equal(dayNumber(new Date(2026, 11, 16, 0, 1)), 2);

// Explorer's passport: stamps count once per thing, badges come once.
{
  const pp = emptyPassport();
  const fr = atlas.countryBy2.get('FR');
  const paris = matchGuess(atlas, compileRule(byId.get('ci-in-FR').rule), 'Paris').e;
  assert.equal(stamp(pp, fr, { cat: 'countries', tier: 'path', day: 3 }), true);
  assert.equal(stamp(pp, fr, { cat: 'countries', tier: 'gem', day: 4 }), false, 'same country twice is one stamp');
  stamp(pp, paris, { cat: 'cities', tier: 'uncharted', day: 4 });
  const s = passportSummary(pp, { bestStreak: 2 });
  assert.equal(s.stamps, 2);
  assert.equal(s.n, 3);
  assert.equal(s.gems, 1);
  assert.deepEqual([...s.reached], ['FR']);
  assert.equal(s.topics, 2);
  const fresh = newBadges(pp, s, 4).map((b) => b.id);
  assert.deepEqual(fresh, ['first', 'treasure', 'uncharted']);
  assert.deepEqual(newBadges(pp, s, 5), [], 'badges are only new once');
  assert.deepEqual(normalizePassport(JSON.parse(JSON.stringify(pp))), pp, 'passport survives a save');
  assert.deepEqual(normalizePassport({ v: 99 }), emptyPassport());
}

// Famous answers: every history prompt still asked takes the answers most
// players would give (tools/must-accept.mjs). One rejected is a bug.
if (hasHistory && hasEvents) {
  let n = 0;
  for (const p of prompts) {
    if (p.cat !== 'history' || p.retired) continue;
    if (!MUST_ACCEPT[p.id]) {
      failures++;
      console.log(`FAIL ${p.id}: no must-accept list (add its famous answers to tools/must-accept.mjs)`);
      continue;
    }
    for (const a of MUST_ACCEPT[p.id]) {
      n++;
      check(p.id, a, 'correct');
    }
  }
  for (const id of Object.keys(MUST_ACCEPT)) if (!byId.has(id)) { failures++; console.log(`FAIL must-accept list for unknown prompt ${id}`); }
  console.log(`famous answers: ${n} checked`);
}

// No trap prompts: a prompt says what counts, never what doesn't ("an event
// that was not a war"). Hints may clarify ("A peak, not a range").
for (const p of prompts) {
  if (/\b(?:not|except|other than|excluding|besides|apart from|non)\b|\bnon-/i.test(p.text.replace(/no longer exists/i, ''))) {
    failures++;
    console.log(`FAIL ${p.id}: says what doesn't count: "${p.text}"`);
  }
  // "An event" takes battles and wars too: they are events.
  if (/\bevents?\b|\bmoment\b/i.test(p.text) && !['battle', 'war', 'event'].every((k) => p.rule.kinds.includes(k))) {
    failures++;
    console.log(`FAIL ${p.id}: asks for an event but leaves out battles or wars`);
  }
}

// Every prompt still asked has an answer most players would know.
for (const p of prompts) {
  if (p.retired) continue;
  const need = p.cat === 'history' ? 61 : 20;
  if (!(p.best >= need)) {
    failures++;
    console.log(`FAIL ${p.id}: its best-known answer is too obscure (${p.best} < ${need}): "${p.text}"`);
  }
}
// The third daily has its own schedule, covers every weekday and keeps
// seven prompts in rotation without a repeat inside a fortnight.
{
  const launch = THEME_DAILY_FROM;
  const labels = ['Capitals', 'Rivers and lakes', 'Wars and battles', 'Cities', 'Famous people',
    'Islands and mountains', 'Empires and former states'];
  const otherDailies = (list) => Array.from({ length: 20 }, (_, i) =>
    [dailyPrompts(list, i + 1), historyDailyPrompts(list, i + 1)].map((day) => day.map((p) => p.id)));
  const original = otherDailies(prompts.slice());
  const reverse = prompts.slice().reverse();
  const seen = new Map();
  assert.deepEqual(themeDailyPrompts(prompts, launch - 1), []);
  for (let d = launch; d < launch + 366; d++) {
    const set = themeDailyPrompts(prompts, d);
    // Special weeks take a holiday's theme (tested below); other days the weekday's.
    const special = specialWeekFor(d);
    if (!special) assert.equal(themeDailyLabel(d), labels[(d - launch) % 7]);
    assert.equal(new Set(set.map((p) => p.id)).size, 7, `themed daily ${d}`);
    assert.deepEqual(set.map((p) => p.id), themeDailyPrompts(reverse, d).map((p) => p.id));
    for (const p of set) {
      assert.ok((p.since || 1) <= d && !(p.retired && d >= p.retired), p.id);
      assert.ok(special || !seen.has(p.id) || d - seen.get(p.id) >= 14, `themed prompt repeated: ${p.id}`);
      seen.set(p.id, d);
    }
  }
  assert.deepEqual(otherDailies(prompts), original);
  assert.deepEqual(themeDailyPrompts(prompts, launch).map((p) => p.id), [
    'h-formercap-AS', 'ci-regcap-MX', 'ci-regcap-CN', 'h-formercap-AF',
    'ci-capital-OC', 'ci-regcap-IN', 'ci-regcap-CA',
  ]);
}

// Retired prompts are never asked from their day on, and never in Free roam.
{
  const retired = prompts.filter((p) => p.retired);
  for (let d = Math.min(...retired.map((p) => p.retired), Infinity); d <= dayNumber() + 60 && retired.length; d++) {
    for (const p of [...dailyPrompts(prompts, d), ...historyDailyPrompts(prompts, d)]) {
      if (p.retired && d >= p.retired) { failures++; console.log(`FAIL day ${d}: asks retired ${p.id}`); }
    }
  }
  const random = rng(7);
  for (let i = 0; i < 300; i++) {
    for (const p of randomPrompts(prompts, ['history'], 7, new Set(), random)) if (p.retired) { failures++; console.log(`FAIL Free roam asks retired ${p.id}`); }
  }
  console.log(`retired prompts: ${retired.length}, never asked again`);
}
// The country prompts that join on day 10 take common spellings and typos.
check('c-flag-crescent', 'Turkey', 'correct');
check('c-flag-crescent', 'Pakistn', 'correct');
check('c-flag-crescent', 'France', 'wrong');
check('c-flag-nordicCross', 'Finland', 'correct');
check('c-flag-orange', 'Ireland', 'correct');
check('c-group-nato', 'USA', 'correct');
check('c-group-nato', 'Austria', 'wrong');
check('c-gov-realm', 'Canada', 'correct');
check('c-gov-republic-EU', 'France', 'correct');
check('c-gov-republic-EU', 'Spain', 'wrong');
check('c-cap-start-b', 'Germany', 'correct');
check('c-coast-black', 'Romania', 'correct');
check('c-river-danube', 'Hungry', 'correct');
check('c-cur2-peso', 'Mexico', 'correct');
check('c-lang2-swahili', 'Kenia', 'correct');
check('h-indep-1960s', 'Nigeria', 'correct');
check('h-indep-1960s', 'India', 'wrong');
check('h-p-composer-AT', 'Mozart', 'correct');
check('h-p-composer-AT', 'Beethoven', 'wrong');

// Free roam deals every prompt in the chosen topics before any comes back,
// and prompts played in a daily come last.
{
  const day = dayNumber();
  for (const cats of [['history'], ['countries', 'history'], ['countries', 'cities', 'us', 'nature', 'history']]) {
    const pool = prompts.filter((p) => cats.includes(p.cat) && (p.since || 1) <= day && !p.retired);
    const state = {};
    const random = rng(11);
    const shown = new Set();
    let firstRepeat = 0;
    for (let round = 1; round <= Math.ceil(pool.length / 7) + 3 && !firstRepeat; round++) {
      const picks = freeRoamPick(prompts, cats, 7, state, random, day);
      if (picks.length !== 7) { failures++; console.log(`FAIL free roam dealt ${picks.length} prompts`); break; }
      if (new Set(picks.map((p) => p.family)).size < Math.min(7, new Set(pool.map((p) => p.family)).size) && shown.size < pool.length / 2) {
        failures++; console.log(`FAIL free roam repeated a family within a round: ${picks.map((p) => p.id).join(' ')}`);
      }
      for (const p of picks) {
        if (shown.has(p.id)) { firstRepeat = round; break; }
        shown.add(p.id);
      }
    }
    if (shown.size < pool.length) { failures++; console.log(`FAIL free roam [${cats}] repeated after ${shown.size} of ${pool.length} prompts`); }
    else console.log(`free roam [${cats}]: all ${pool.length} prompts (${Math.floor(pool.length / 7)} rounds) before a repeat`);
  }
  const state = {};
  const daily = dailyPrompts(prompts, day).map((p) => p.id);
  markSeen(state, daily);
  const cats = [...new Set(prompts.map((p) => p.cat))];
  const random = rng(5);
  const pool = prompts.filter((p) => (p.since || 1) <= day && !p.retired);
  const early = new Set();
  for (let i = 0; i < Math.floor((pool.length - 7) / 7); i++) for (const p of freeRoamPick(prompts, cats, 7, state, random, day)) early.add(p.id);
  for (const id of daily) if (early.has(id)) { failures++; console.log(`FAIL free roam dealt today's daily prompt ${id} before the rest`); }
}
// Left out on purpose: say so, rather than "not in the atlas".
if (hasEvents) {
  check('h-ev-any', 'The Holocaust', 'excluded');
  check('h-ev-era-1900s', '9/11', 'excluded');
  check('h-ev-nonmil', 'War of the Bucket', 'correct');
  check('h-ancient-AF', 'Lighthouse of Alexandria', 'correct');
}

// Dates of past states: Wikidata's, with Cliopatria's where Wikidata has none
// (the Khmer Empire) and a lost BC put back; never an end before a start.
if (hasHistory) {
  const states = new Map();
  for (const r of read('history.json').states.rows) if (!states.has(r[0])) states.set(r[0], r);
  const years = (name) => states.get(name) && `${states.get(name)[3]}..${states.get(name)[4]}`;
  for (const [name, want] of [['Roman Empire', '-27..395'], ['Kingdom of Prussia', '1701..1918'], ['Czechoslovakia', '1918..1992'],
    ['Kingdom of Scotland', '843..1707'], ['Hittites', null], ['Hatti', '-1650..-1178'], ['Twenty-second Dynasty of Egypt', '-945..-715']]) {
    if (want && years(name) !== want) { failures++; console.log(`FAIL ${name}: ${years(name)}, want ${want}`); }
  }
  const backwards = [...states.values()].filter((r) => r[3] != null && r[4] != null && r[4] < r[3]);
  if (backwards.length) { failures++; console.log(`FAIL states ending before they start: ${backwards.slice(0, 5).map((r) => r[0]).join(', ')}`); }
  check('h-lost-ancient', 'Hittites', 'correct', 'Hatti');
  check('h-lost-ancient', 'Olmecs', 'correct', 'Olmec civilization');
  // "Apamea in Phrygia" doesn't make Phrygia a site.
  check('h-ancient-TR', 'Phrygia', 'wrong');
}

// December 25 reports: empires that weren't filed as empires, and countries'
// names for their empires.
if (hasHistory) {
  console.log('empires by the names players use');
  const check = (id, guess, status, name) => {
    const m = matchGuess(atlas, compileRule(prompts.find((p) => p.id === id).rule), guess);
    if (m.status !== status || (name && m.e?.name !== name)) { failures++; console.log(`FAIL ${id} "${guess}": ${m.status} ${m.e?.name || ''}, wanted ${status} ${name || ''}`); }
  };
  for (const [id, guess, name] of [
    ['h-empire-AS', 'Qin', 'Qin dynasty'], ['h-empire-AS', 'Maurya', 'Maurya empire'], ['h-empire-AS', 'Hittites', 'Hatti'], ['h-empire-AS', 'Safavid', 'Safavid Iran'],
    ['h-empire-AS', 'Golden Horde', 'Golden Horde'], ['h-empire-EU', 'Golden Horde', 'Golden Horde'], ['h-empire-AS', 'Empire of Alexander the Great', 'Macedonia'],
    ['h-empire-AF', 'Mamluk Sultanate', 'Mamluk Sultanate of Egypt'], ['h-empire-AF', 'Luba', 'Luba Empire'], ['h-empire-any', 'Athenian Empire', 'Delian League'],
    ['h-empire-any', 'Wari', 'Wari Empire'], ['h-empire-any', 'Mayan Empire', 'Maya civilization'], ['h-empire-any', 'Third Reich', 'Nazi Germany'],
    // A country, or its people, for its empire.
    ['h-empire-any', 'Britain', 'British Empire'], ['h-empire-any', 'French', 'First French Empire'], ['h-empire-any', 'Japan', 'Empire of Japan'], ['h-empire-any', 'Haiti', 'First Empire of Haiti'],
    ['h-empire-AF', 'Mali', 'Mali Empire'], ['h-empire-AF', 'Egypt', 'New Kingdom of Egypt'], ['h-empire-AF', 'Benin', 'Benin Empire'],
  ]) check(id, guess, 'correct', name);
  // Never an empire, or not one of that continent. And a country is only its empire where an empire is asked for.
  for (const [id, guess] of [['h-empire-any', 'Israel'], ['h-empire-any', 'Kalmar Union'], ['h-empire-AF', 'British Empire'], ['h-empire-EU', 'Japan'], ['h-lost-any', 'Germany'], ['h-lost-any', 'Haiti']]) check(id, guess, 'wrong');
}

// December 25 reports: people by the names players use.
if (hasHistory) {
  console.log('people by the names players use');
  const check = (id, guess, status, name) => {
    const rule = compileRule(prompts.find((p) => p.id === id).rule);
    const m = matchGuess(atlas, rule, guess);
    const at = m.status === 'unknown' ? matchLoosely(atlas, rule, guess) || m : m;
    if (at.status !== status || (name && at.e?.name !== name)) { failures++; console.log(`FAIL ${id} "${guess}": ${at.status} ${at.e?.name || ''}, wanted ${status} ${name || ''}`); }
  };
  for (const [id, guess, name] of [
    // Two of a name: the one the question is about.
    ['h-p-scotmonarch', 'James I', 'James I of Scotland'], ['h-p-engmonarch', 'James I', 'James VI and I'], ['h-p-frmonarch', 'Robert II', 'Robert II of France'], ['h-p-scotmonarch', 'Robert II', 'Robert II of Scotland'],
    // Peers by title, prime ministers by initials, emperors without "Emperor".
    ['h-p-ukpm', 'Lord Rosebery', 'Archibald Primrose, 5th Earl of Rosebery'], ['h-p-capm', 'R. B. Bennett', 'Richard Bedford Bennett'], ['h-p-chinaemp', 'Wu of Han', 'Emperor Wu of Han'],
    // First and last name together, whatever comes between.
    ['h-p-composer', 'Wolfgang Mozart', 'Wolfgang Amadeus Mozart'], ['h-p-philosopher', 'Marcus Cicero', 'Cicero'], ['h-p-composer', 'Friderick Chopin', 'Frédéric Chopin'],
  ]) check(id, guess, 'correct', name);
  // A slip has to be close to the first and the last name: not John Bennet, Louis Castel or Bernhard Paumgartner.
  for (const [id, guess] of [['h-p-composer', 'John Lennon'], ['h-p-composer', 'Paul McCartney']]) check(id, guess, 'wrong', guess);
  // Known, but not for that; and nationality is the one they are usually given.
  for (const [id, guess] of [['h-p-philosopher', 'Louis Pasteur'], ['h-p-painter-GB', 'Bob Ross'], ['h-p-painter-NL', 'Magritte'], ['h-p-composer-FR', 'Hans Zimmer']]) check(id, guess, 'wrong');
}

// December 25 reports: events by the names players use.
if (hasHistory) {
  console.log('events by the names players use');
  const check = (id, guess, status, name) => {
    const m = matchGuess(atlas, compileRule(prompts.find((p) => p.id === id).rule), guess);
    if (m.status !== status || (name && m.e?.name !== name)) { failures++; console.log(`FAIL ${id} "${guess}": ${m.status} ${m.e?.name || ''}, wanted ${status} ${name || ''}`); }
  };
  for (const [id, guess, name] of [
    ['h-ev-epidemic', 'hiv', 'HIV/AIDS'], ['h-ev-epidemic', 'corona', 'COVID-19 pandemic'], ['h-ev-epidemic', 'cholera', 'Third cholera pandemic'], ['h-ev-epidemic', 'rubella', '1964–1965 rubella epidemic'],
    // The place alone, for the event of the kind asked for.
    ['h-ev-earthquake', 'San Francisco', '1906 San Francisco earthquake'], ['h-ev-earthquake', 'Nepal', 'April 2015 Nepal earthquake'], ['h-ev-tsunami', 'Lisbon', '1755 Lisbon earthquake'],
    ['h-ev-fire', 'Rome', 'Great Fire of Rome'], ['h-ev-goldrush', 'Australia', 'Australian gold rush'], ['h-ev-eruption', 'Santorini', 'Minoan eruption'], ['h-ev-mutiny', 'Kiel', 'Kiel mutiny'],
    ['h-ev-revolution', 'Cuba', 'Cuban Revolution'], ['h-ev-revolution', 'France', 'French Revolution'], ['h-ev-revolution', 'French Revolution', 'French Revolution'], ['h-ev-coup', 'Chile', "1973 Chilean coup d'état"],
    ['h-ev-rebellion', 'Ireland', 'Irish Rebellion of 1798'], ['h-war-civil', 'Spain', 'Spanish Civil War'], ['h-war-civil', 'Sri Lanka', 'Sri Lankan Civil War'], ['h-war-independence', 'Algeria', 'Algerian War'],
    ['h-war-independence', 'Israel', '1948 Arab–Israeli War'], ['h-war-any', 'Vietnam', 'Vietnam War'], ['h-war-any', 'Kosovo', 'Kosovo War'],
    ['h-ev-assassination', 'Trotsky', 'Assassination of Leon Trotsky'], ['h-ev-assassination', 'Martin Luther King', 'Assassination of Martin Luther King Jr.'],
    // With its year, which has to be right and tells two of a name apart.
    ['h-ev-any', 'Titanic 1912', 'Sinking of the Titanic'], ['h-ev-any', '1986 Chernobyl', 'Chernobyl disaster'], ['h-ev-any', 'Cannae 216 BC', 'Battle of Cannae'], ['h-ev-epidemic', 'Russian flu of 1977', '1977 Russian flu epidemic'],
  ]) check(id, guess, 'correct', name);
  check('h-ev-any', 'Titanic 1915', 'unknown');
  // A place without such an event, or a country that isn't what a war is called.
  for (const [id, guess] of [['h-ev-earthquake', 'France'], ['h-ev-revolution', 'Canada'], ['h-ev-coup', 'United States'], ['h-war-any', 'Germany'], ['h-war-independence', 'France'], ['h-ev-epidemic', 'China'], ['h-ev-any', 'Vietnam']]) check(id, guess, 'wrong');
  const siege = (y) => matchGuess(atlas, compileRule({ kinds: ['battle'] }), `Siege of Malta ${y}`).e;
  if (!(siege(1565)?.start === 1565 && siege(1942)?.end >= 1942 && siege(1565) !== siege(1942))) { failures++; console.log('FAIL the Siege of Malta by its year'); }
}

// December 25 reports: numbers without an ending, and who a wrong guess is.
if (hasHistory) {
  console.log('bare numbers, and well-known people who answer nothing');
  const check = (id, guess, status, name) => {
    const m = matchGuess(atlas, compileRule(prompts.find((p) => p.id === id).rule), guess);
    if (m.status !== status || (name && m.e?.name !== name)) { failures++; console.log(`FAIL ${id} "${guess}": ${m.status} ${m.e?.name || ''}, wanted ${status} ${name || ''}`); }
  };
  for (const [id, guess, name] of [
    ['h-lost-any', 'PLC', 'Polish–Lithuanian Commonwealth'], ['h-lost-any', 'Polish Commonwealth', 'Polish–Lithuanian Commonwealth'], ['h-lost-any', '3 French Republic', 'French Third Republic'], ['h-lost-any', '3 Reich', 'Nazi Germany'], ['h-lost-any', 'Fourth French Republic', 'French Fourth Republic'],
    ['h-war-any', '2 World War', 'World War II'], ['h-war-any', '1 Punic War', 'First Punic War'], ['h-war-any', '6 day war', 'Six-Day War'],
    // Someone better known by that name doesn't take the answer away.
    ['h-p-painter', 'Freud', 'Lucian Freud'], ['h-p-painter', 'Homer', 'Winslow Homer'], ['h-p-painter', 'David', 'Jacques-Louis David'], ['h-p-explorer', 'Drake', 'Francis Drake'],
  ]) check(id, guess, 'correct', name);
  for (const [id, guess, name] of [
    ['h-p-philosopher', 'Freud', 'Sigmund Freud'], ['h-p-philosopher', 'Tolstoy', 'Leo Tolstoy'], ['h-p-philosopher', 'Jung', 'Carl Jung'], ['h-p-philosopher', 'Gandhi', 'Mahatma Gandhi'], ['h-p-painter', 'Caesar', 'Julius Caesar'],
    ['h-p-painter', 'Odin', 'Odin'], ['h-p-composer', 'Elvis', 'Elvis Presley'], ['h-ancient-any', 'Kyiv', 'Kyiv'], ['h-p-philosopher', 'Jesus', 'Jesus'], ['h-p-engmonarch', 'Prince William', 'William, Prince of Wales'], ['h-ev-any', 'Freud', 'Sigmund Freud'], ['h-ev-any', 'Cromwell', 'Oliver Cromwell'],
  ]) check(id, guess, 'wrong', name);
  const { KNOWN_PEOPLE } = await import('./history-extras.mjs');
  const known = atlas.byKind.get('person').filter((e) => e.tags.includes('known'));
  assert.ok(known.length > KNOWN_PEOPLE.length - 12, 'the well-known people are in the data');
  const rules = prompts.filter((p) => p.rule.kinds.includes('person')).map((p) => compileRule(p.rule));
  assert.deepEqual(known.filter((e) => rules.some((r) => r.test(e))).map((e) => e.name), [], 'someone described only for wrong guesses answers a question');
}

// December 27 reports: ancient places by today's names, battles by the place
// without its landform, early composers.
if (hasHistory) {
  console.log('ancient places, battlefields and early composers by the names players use');
  for (const [id, names] of [
    ['h-ancient-SY', 'Aleppo|Ancient City Of Allepo|Homs|Hama|Latakia'], ['h-ancient-IT', 'Rome|Naples|Turin|Crotone'], ['h-ancient-FR', 'Paris|Lyon|Chauvet|Carnac'], ['h-ancient-GB', 'York|London|Must Farm|Danebury'],
    ['h-ancient-TR', 'Istanbul|Izmir|Trabzon|Cappadocia'], ['h-ancient-LB', 'Beirut|Tripoli'], ['h-ancient-IN', 'Varanasi|Tanjore|Patna'], ['h-ancient-CN', 'Luoyang|Dunhuang|Anyang'], ['h-ancient-PE', 'Cusco'],
    ['h-ancient-GR', 'Delos|Piraeus'], ['h-ancient-DE', 'Neanderthal|Kalkriese'], ['h-anc2-JP', 'Kyoto|Nara|Todai-ji'], ['h-anc2-IE', 'Knowth|Poulnabrone'],
    ['h-bt-in-KR-1900s', 'Busan|Battle of Busan|Pusan|Busan Perimeter|busaan'], ['h-bt-ww2', 'Hurtgen|Falaise|Courland|Demyansk|Ruhr|Matapan|Seelow'], ['h-bt-ww1', 'Vimy|Belleau'], ['h-bt-acw', 'Sumter|Malvern'],
    ['h-bt-amrevwar', "Guilford|Breed's Hill|Ticonderoga"],
    ['h-p-composer-early', 'St Romanos|Saint Romanus|Frauenlob|Jacopo da Bologna|Ziryab|Walther von der Vogelweide|Amir Khusro|Yared'],
  ]) for (const name of names.split('|')) check(id, name, 'correct');
  // Not ancient, however old; not a place at all; not a composer.
  for (const [id, names] of [
    ['h-ancient-IT', 'Venice|Pisa'], ['h-ancient-IN', 'Taj Mahal|Agra'], ['h-ancient-CN', 'Forbidden City|Beijing'], ['h-ancient-DE', 'Berlin'], ['h-ancient-IQ', 'Baghdad'], ['h-ancient-ES', 'Alhambra'], ['h-bt-acw', 'White'],
    ['h-p-composer-early', 'Guido of Arezzo|Thomas Tallis'],
  ]) for (const name of names.split('|')) check(id, name, 'wrong');
  for (const name of ['Pocket', 'Forest', 'Ridge']) assert.notEqual(matchGuess(atlas, compileRule(byId.get('h-bt-ww2').rule), name).status, 'correct', `"${name}" alone is no battle`);
  assert.deepEqual(battlePlaceKeys('Bolsa de Falaise', 'es'), ['bolsafalaise', 'falaise']);
  assert.ok(battlePlaceKeys('Schlacht um die Seelower Höhen', 'de').includes('seelow'));
  assert.deepEqual(battlePlaceKeys('Schlacht bei Hannover', 'de'), ['hannover'], 'no landform, no ending cut off');
  // A place whose only description is "human settlement" is told by its country.
  const plain = atlas.byKind.get('site').filter((e) => /^(?:human settlement|settlement|city|town|village|ruins)$/i.test(e.desc));
  assert.deepEqual(plain.map((e) => e.name), [], 'sites with nothing but a type as their description');
}
// Regions (tools/regions.mjs): never an answer to a question about places, but a
// guess is told as what it is, not as a town or park that happens to share the name.
if (hasHistory) {
  console.log('regions are told as regions');
  for (const [id, names] of [
    ['ci-in-NO', 'New England|Queensland|New South Wales|Ontario|Goa|Siberia|Punjab|Victoria?|Middle East|Normandy|Bavaria|Midwest|Donbass|Sakha|Donbas'],
    ['c-cont-OC', 'Queensland|Victoria|British Columbia|Kerala|Styria|Patagonia|South Asia|Yorkshire'], ['n-mountain-6000', 'Siberia|Tuscany|Alberta'],
  ]) {
    for (const name of names.split('|').filter((n) => !n.endsWith('?'))) {
      const m = matchGuess(atlas, compileRule(byId.get(id).rule), name);
      assert.equal(`${m.status} ${m.e?.kind}`, 'wrong region', `${id}: "${name}" is ${m.e?.name} (${m.e?.kind})`);
    }
  }
  assert.equal(matchGuess(atlas, compileRule(byId.get('ci-in-NO').rule), 'Africa').e?.kind, 'continent');
  // What goes by the name comes before what was once called that; a city or island stays one.
  for (const [id, name, kind] of [['c-cont-OC', 'Tasmania', 'island'], ['ci-in-NO', 'Quebec', 'city'], ['ci-in-NO', 'Bombay', 'city'], ['c-cont-OC', 'Bavaria', 'region'], ['ci-in-NO', 'Amazon', 'river'], ['c-cont-OC', 'Scotland', 'country']]) {
    assert.equal(matchGuess(atlas, compileRule(byId.get(id).rule), name).e?.kind, kind, `${id}: ${name}`);
  }
  for (const p of prompts) assert.ok(!p.retired ? !p.rule.kinds.includes('region') && !p.rule.kinds.includes('continent') : true, `${p.id} asks for a region`);
}
// Former colonies that are no country today count as well (tools/colonies.mjs).
if (hasHistory) {
  console.log('former colonies that are no country today');
  for (const [id, names] of [
    ['h-part-spanish', 'Florida|New Mexico|Hispaniola|Texas|New Spain|Rio de la Plata|Haiti|Western Sahara|Spanish Louisiana|Fernando Po'],
    ['h-part-french', 'Louisiana|Quebec|New France|Indochina|Cochinchina|Saint-Domingue|Pondicherry|Canada|Greater Lebanon'],
    ['h-part-british', "Virginia|Virgina|New York|Georgia|Newfoundland|New South Wales|Tasmania|Van Diemen's Land|Hong Kong|British Raj|Heligoland|Rhodesia|Ceylon|13 colonies"],
    ['h-part-portuguese', 'Goa|Daman|Macau|Portuguese East Africa|Zanzibar|East Timor'],
    ['h-part-british-NA', 'Massachusetts|Nova Scotia'], ['h-part-spanish-NA', 'California'], ['h-part-french-AS', 'Tonkin'], ['h-part-portuguese-AF', 'Portuguese Guinea'], ['h-part-british-OC', 'Queensland'],
    ['m-h-part-british-AF', 'Cameroon'],
  ]) for (const name of names.split('|')) check(id, name, 'correct');
  // Still ruled, never a colony, or another power's.
  for (const [id, names] of [
    ['h-part-spanish', 'United States|Spain|Canary Islands|Virginia'], ['h-part-french', 'Martinique|Egypt|Florida'], ['h-part-british', 'Bermuda|Gibraltar|England|Hawaii|Nepal'], ['h-part-portuguese', 'Azores|Mexico'],
    ['h-part-british-AF', 'Virginia|Queensland'], ['m-h-part-british', 'Virginia'],
  ]) for (const name of names.split('|')) check(id, name, 'wrong');
  // A state or region of today by its bare name is no former country.
  for (const name of ['Virginia', 'Florida', 'Queensland', 'Tasmania', 'New South Wales', 'British Columbia', 'Plymouth']) check('h-lost-any', name, 'wrong');
  for (const p of prompts.filter((x) => x.rule.also)) {
    const own = compileRule({ ...p.rule, also: undefined });
    const groups = [...answerGroups(atlas, compileRule(p.rule)).values()];
    const share = (list) => list.reduce((sum, g) => sum + g.w, 0) / groups.reduce((sum, g) => sum + g.w, 0);
    const extra = groups.filter((g) => !own.test(g.e));
    assert.ok(extra.length && share(extra) < 0.2, `${p.id}: the extra answers are ${share(extra).toFixed(2)} of the estimate`);
    assert.ok(!own.test(groups.sort((a, b) => b.w - a.w)[0].e) === false, `${p.id}: the likeliest answer is one of its own`);
    assert.ok(!p.rule.gem || answerGroups(atlas, own).has(key(p.rule.gem)), `${p.id}: treasure ${p.rule.gem}`);
    if (p.id.startsWith('m-')) for (const x of p.rule.also) assert.match(x, /^(?:country|territory)\|/, `${p.id}: ${x} can't be tapped`);
  }
}
// Each thing also counts by the title of its English article (tools/fetch-titles.mjs).
if (hasHistory) {
  console.log('names from article titles');
  for (const [id, list] of [
    ['h-war-any', 'Burundian Civil War|Dominican War of Independence|War on Terror|Iraqi–Kurdish War'], ['h-bt-ww2', 'Raseiniai|Velikiye Luki'], ['h-bt-any', 'Passchendaele|Siege of Vienna|Siege of Kobani'],
    ['h-ancient-EG', 'Hierakonpolis'], ['h-lost-any', 'Isaaq Sultanate|Indo-Scythian Kingdom'], ['h-whs-any', 'Moai|Iron Pillar of Delhi|Piazza del Campo'],
  ]) {
    const rule = compileRule(byId.get(id).rule);
    for (const guess of list.split('|')) assert.equal(matchGuess(atlas, rule, guess).status, 'correct', `${id}: ${guess}`);
  }
}
// Wikidata can be vandalised: names and descriptions that give it away, and
// descriptions that name other years than the row's own.
// Where wars were fought (tools/war-places.mjs): without a country, a question
// about one refused them ("a war fought in China": the Second Opium War).
if (hasEvents) {
  console.log('where wars were fought');
  const wars = read('events.json').rows.filter((r) => r[2] === 'war' && !/\bnever\b/.test(r[3]));
  assert.deepEqual(wars.filter((r) => !r[6]).map((r) => r[0]), ['Cold War'], 'wars with no country');
  const inPlace = (name, ccs, conts) => {
    const r = wars.find((x) => x[0] === name);
    assert.deepEqual([r[6], r[7]], [ccs, conts], name);
  };
  inPlace('Second Opium War', 'CN', 'AS');
  inPlace('Haitian Revolution', 'HT DO', 'NA');
  inPlace('First Barbary War', 'LY MA', 'AF');
  inPlace('French invasion of Russia', 'RU BY LT', 'EU');
  inPlace('Pastry War', 'MX', 'NA');
  // What was a war by another name: an uprising, and a campaign that the
  // questions about battles take too.
  const answer = (id, guess) => matchGuess(atlas, compileRule(byId.get(id).rule), guess);
  for (const [id, guess, name] of [
    ['h-war-any', 'Suez Crisis', 'Suez Crisis'], ['h-bt-any', 'Suez Crisis', 'Suez Crisis'],
    ['h-war-cont-AF', 'Suez War', 'Suez Crisis'], ['h-war-in-CN', 'Satsuma Rebellion', null],
    ['h-war-in-JP', 'Satsuma Rebellion', 'Satsuma Rebellion'], ['h-war-1900s', 'Cuban Revolution', 'Cuban Revolution'],
    ['h-war-independence', 'Transvaal War', 'First Boer War'], ['h-war-independence', 'Philippines', 'Philippine Revolution'],
    ['h-war-any', 'Stalingrad', null], ['h-war-any', 'Cola Wars', null], ['h-war-independence', 'French', null],
    ['h-war-in-CN', 'Three Kingdoms', 'Three Kingdoms period'], ['h-war-1900s', 'Shanghai Incident', 'January 28 incident'],
  ]) {
    const m = answer(id, guess);
    const got = m.status === 'correct' ? m.e.name : null;
    if (got !== name) { failures++; console.log(`FAIL ${id}: ${guess} is ${got ?? m.status}, not ${name ?? 'refused'}`); }
  }
  assert.equal(answer('h-war-any', 'Tigray War').status, 'excluded');

  // Inventions, discoveries, deaths, games and killings, however they're worded.
  console.log('famous events and moments');
  for (const [id, guess, name] of [
    ['h-ev-nonmil', 'telephone invention', 'Invention of the telephone'], ['h-ev-nonmil', 'creation of the internet', 'Invention of the internet'],
    ['h-ev-nonmil', 'inventing the wheel', 'Invention of the wheel'], ['h-ev-nonmil', 'discovery of the wheel', 'Invention of the wheel'],
    ['h-ev-nonmil', 'construction of the pyramids', 'Building of the Great Pyramid'], ['h-ev-any', 'Suez Canal opening', 'Opening of the Suez Canal'],
    ['h-ev-any', 'Assassination of Garfield', 'Assassination of James A. Garfield'], ['h-ev-assassination', 'Gandhi', 'Assassination of Mahatma Gandhi'],
    ['h-ev-assassination', 'Umberto I', 'Assassination of Umberto I of Italy'], ['h-ev-assassination', 'Michael Collins', 'Assassination of Michael Collins'],
    ['h-ev-any', 'Olympics of 1936', '1936 Summer Olympics'], ['h-ev-any', 'London 2012', '2012 Summer Olympics'], ['h-ev-any', '1966 World Cup', '1966 FIFA World Cup'],
    ['h-ev-any', 'DNA', 'Discovery of the structure of DNA'], ['h-ev-any', 'NHS', 'Founding of the NHS'], ['h-ev-any', 'North Pole', 'Race to the North Pole'],
    ['h-ev-any', 'Sack of Rome 410', 'Sack of Rome (410)'], ['h-ev-any', 'British Empire', null], ['h-ev-any', 'Discovery', null], ['h-ev-any', 'Invention', null],
    ['h-ev-any', 'Death', null], ['h-ev-any', 'Building', null], ['h-ev-any', 'Assassination', null], ['h-ev-era-1900s', 'Invention of the telephone', null],
  ]) {
    const m = answer(id, guess);
    const got = m.status === 'correct' ? m.e.name : null;
    if (got !== name) { failures++; console.log(`FAIL ${id}: ${guess} is ${got ?? m.status}, not ${name ?? 'refused'}`); }
  }
  for (const guess of ['Slave trade', 'Munich massacre', 'Annexation of Crimea', 'Indian Removal Act']) assert.equal(answer('h-ev-any', guess).status, 'excluded', guess);
  for (const r of wars) assert.ok(!/^List of|[Oo]ccupation of (?!Araucan)|^\d{4} in the/.test(r[0]), `${r[0]} is no war`);
}

if (hasHistory && hasEvents) {
  console.log('no vandalised rows');
  const events = read('events.json');
  const history = read('history.json');
  const rude = /\b(?:deez|nutz|boyyz|lol|lmao|poop|yolo|bruh|skibidi|sugma|ligma|penesote|ganadores|jimin|por siempre)\b/i;
  const foreign = /\b(?:guerra|terremoto|bataille|batalla|erdbeben|gruppe|segun)\b/i;
  const other = new Set(['Single European Act', 'War of the League of Cambrai', 'Japan–Korea Protocol of February 1904', 'Sino-American Mutual Defense Treaty', 'Battle of Hingakaka', "Seven Months' War", 'Gedesby boat']);
  for (const r of events.rows) {
    if (r[0] !== 'Operation Harekate Yolo') for (const text of [r[0], r[1], r[9]]) assert.doesNotMatch(text, rude, r[0]);
    assert.doesNotMatch(r[9], foreign, r[0]);
    const from = r[4] ?? r[5], to = r[5] ?? r[4];
    if (from == null || other.has(r[0]) || /BC/.test(r[9])) continue;
    const said = [...r[9].matchAll(/\b(1\d{3}|20[0-2]\d)\b/g)].map((m) => +m[1]);
    assert.ok(!said.length || said.some((y) => y >= from - 12 && y <= to + 12), `${r[0]} (${from}–${to}): ${r[9]}`);
  }
  for (const part of ['people', 'states', 'sites']) for (const r of history[part].rows) for (const text of [r[0], r[1], r[r.length - 1]]) assert.doesNotMatch(text, rude, r[0]);
}
// What a wrong guess is told as, and what a loose reading must not make of it.
if (hasHistory) {
  console.log('told as what was meant');
  const read = (id, guess) => {
    const rule = compileRule(byId.get(id).rule);
    const m = matchGuess(atlas, rule, guess);
    const at = m.status === 'unknown' ? matchLoosely(atlas, rule, guess) || m : m;
    return `${at.status} ${at.e?.name}`;
  };
  for (const [id, list] of [
    ['ci-regcap-BR', 'brazilia=Brasília|Brazil=Brazil'], ['h-p-philosopher-AU', 'Darwin=Charles Darwin'], ['h-p-explorer', 'Tamerlane=Timur|Dracula=Vlad the Impaler|El Cid=El Cid'],
    ['h-empire-AS', 'Oirat=Four Oirats'], ['h-bt-in-LT', 'Courland Pocket=Courland Pocket'], ['h-lost-EU', 'East Prussia=East Prussia'],
  ]) for (const [guess, name] of list.split('|').map((x) => x.split('='))) assert.equal(read(id, guess), `wrong ${name}`, `${id}: ${guess}`);
  for (const [id, list] of [
    ['h-lost-EU', 'Courland=Duchy of Courland and Semigallia|Duchy of Courland=Duchy of Courland and Semigallia|Ruthenia=Principality of Galicia–Volhynia|Dutchy of Milan=Duchy of Milan'],
    ['h-lost-AS', 'Cilicia=Armenian Kingdom of Cilicia|Najd=Second Saudi State|Malacca=Malacca sultanate|Oirat=Four Oirats'], ['ci-in-AU', 'Darwin=Darwin'],
  ]) for (const [guess, name] of list.split('|').map((x) => x.split('='))) assert.equal(read(id, guess), `correct ${name}`, `${id}: ${guess}`);
  // The words two names share say nothing about the rest.
  const poland = compileRule({ kinds: ['pastcountry'], where: { continent: 'EU', yearFrom: 1100, yearTo: 1250 } });
  assert.equal(matchGuess(atlas, poland, 'Duchy of Poland').status, 'correct');
  assert.equal(matchLoosely(atlas, poland, 'Duchy of Courland'), null, 'Courland is not Poland');
  // A battle fought in a country is one within its borders today, and the question says so.
  for (const p of prompts) if (/^h-bt2?-in-/.test(p.id) && !p.retired) assert.match(p.hint, /within its borders today/i, p.id);
}
// Countries and states however they are spelt: an answer counts, and another one is
// told as the wrong one it is. A real town is no slip, unless only its vowels are off.
if (hasHistory) {
  console.log('badly misspelt countries');
  const read = (id, guess) => {
    const rule = compileRule(byId.get(id).rule);
    const m = matchGuess(atlas, rule, guess);
    const at = m.status === 'unknown' ? matchLoosely(atlas, rule, guess) || m : m;
    return `${at.status} ${at.e?.name}`;
  };
  for (const [id, list] of [
    ['c-cont-EU', 'lichstien=Liechtenstein|lichestein=Liechtenstein|holand=Netherlands|cypress=Cyprus|Checz=Czechia|Czeck=Czechia|Slovania=Slovenia'],
    ['c-cont-AF', 'eretria=Eritrea|Burkina=Burkina Faso'], ['c-cont-AS', 'kygrstan=Kyrgyzstan|Burney=Brunei'], ['c-cont-SA', 'Uragary=Uruguay'],
  ]) for (const [guess, name] of list.split('|').map((x) => x.split('='))) assert.equal(read(id, guess), `correct ${name}`, `${id}: ${guess}`);
  for (const [id, list] of [
    ['pf-c-border-PAK', 'tajiskstan=Tajikistan'], ['c-lang2-serbian', 'Monterngero=Montenegro'], ['us-border-MI', 'Maschaussets=Massachusetts|Mississipi=Mississippi'],
    ['c-cont-AF', 'Malabo=Malabo|Algiers=Algiers|Burney=Brunei'], ['c-cont-EU', 'Limerick=Limerick'],
  ]) for (const [guess, name] of list.split('|').map((x) => x.split('='))) assert.equal(read(id, guess), `wrong ${name}`, `${id}: ${guess}`);
  for (const guess of ['Narnia', 'Wakanda', 'Genovia', 'Sokovia']) for (const id of ['c-cont-EU', 'c-cont-AF']) assert.equal(read(id, guess), 'unknown undefined', `${id}: ${guess}`);
  // The outline game reads them the same way.
  const liechtenstein = compileRule({ kinds: ['country'], where: { in: ['LIE'] } });
  assert.equal(matchOutline(atlas, liechtenstein, 'lichstien').status, 'correct');
  assert.equal(matchOutline(atlas, liechtenstein, 'kygrstan').e?.name, 'Kyrgyzstan');
}
// No live question asks what another one asks (Japan's ancient sites have one id,
// however many are added).
{
  const seen = new Map();
  const twice = [];
  for (const p of prompts) {
    if (p.retired) continue;
    const asks = JSON.stringify([p.text, p.of || null, p.show || null]);
    if (seen.has(asks)) twice.push(`${seen.get(asks)} and ${p.id}: ${p.text}`);
    seen.set(asks, p.id);
  }
  assert.deepEqual(twice, [], 'the same question twice');
}

// UNESCO's list (tools/world-heritage.mjs): every site by each of its names.
if (hasHistory) {
  for (const name of FAMOUS_SITES) check('h-whs-any', name, 'correct');
  for (const [at, names] of Object.entries(HERITAGE_NAMES)) for (const name of names.split('|')) if (name) check('h-whs-any', name, 'correct');
  for (const [, name, names] of HERITAGE_ADDED) for (const n of [name, ...names.split('|')]) if (n) check('h-whs-any', n, 'correct');
  // The place itself decides, not the words around it.
  check('h-whs-any', 'Historic Centre of Rome', 'correct', 'Historic Centre of Rome');
  check('h-whs-any', 'Historic Centre of Prague', 'correct', 'Old Town of Prague');
  check('h-whs-any', 'Red Fort', 'correct', 'Red Fort');
  check('h-whs-DE', 'Old Town of Lübeck', 'correct', 'Hanseatic City of Lübeck');
  check('h-whs-IN', 'Ajnta', 'correct', 'Ajanta Caves');
  check('h-ancient-IQ', 'Babylon', 'correct', 'Babylon');
  // Off the list, never on it, or only the country a site is in.
  for (const name of [...Object.keys(HERITAGE_LOST), 'Santorini', 'Jerash', 'London', 'Mecca', 'Historic Centre of Milan', 'Guatemala', 'Belize']) {
    const m = matchGuess(atlas, compileRule(byId.get('h-whs-any').rule), name);
    if (m.status === 'correct') { failures++; console.log(`FAIL "${name}" counts as a World Heritage Site (${m.e.name})`); }
  }
}

// Reviewed answers that looked plausible but had the wrong place, role or era.
if (hasHistory && hasEvents) {
  check('h-p-mxpres', 'Cárdenas', 'correct', 'Lázaro Cárdenas');
  for (const [prompt, guess] of [
    ['h-p-roman', 'Julius Caesar'], ['h-p-roman', 'Desiderius'],
    ['h-lost-OC', 'French Indochina'], ['h-empire-EU', 'Assyrian Empire'], ['h-empire-EU', 'Tang dynasty'],
    ['h-whs-AS', 'Hagia Sophia'], ['h-whs-EU', 'Kerguelen Islands'],
    ['h-whs-US', 'Bethlehem, Pennsylvania'], ['h-whs-PL', 'Monowitz'],
    ['h-ancient-TN', 'Jebil National Park'], ['h-ancient-PK', 'Rigvedic rivers'],
    ['h-war-in-RU', 'Cold War'], ['h-war-civil', 'Arab Spring'], ['h-war-in-FR', 'American Civil War'],
    ['h-war-in-US', 'Vietnam War'], ['h-war-in-JP', 'Korean War'], ['h-war-cont-SA', "Thirty Years' War"],
    ['h-war-in-TR', 'American Revolutionary War'], ['h-war-cont-AF', 'Spanish Civil War'],
    ['h-war-cont-AS', 'Russo-Ukrainian war'],
    ['h-war-in-US', '2026 war on Iran'], ['h-war-cont-OC', 'Mongol invasions and conquests'],
    ['h-war-cont-OC', 'Chincha Islands War'], ['h-war-cont-OC', 'Indochina Wars'],
    ['h-war-cont-EU', 'Sino-Soviet border conflict'],
    ['h-ev-treaty-old', 'Magna Carta'], ['h-ev-peace', 'Sykes–Picot Agreement'],
    ['h-ev-revolution', 'Industrial Revolution'], ['h-ev-mutiny', 'Flour War'],
    ['h-bt-in-US', 'Battle of Guam (1944)'], ['h-bt-cont-NA', 'Pearl Harbor'], ['h-bt-cont-NA', 'Midway'],
    ['h-bt-in-JP', 'Battle of the Philippine Sea'], ['h-bt-in-AR', 'Battle of the Falkland Islands'],
    ['h-bt-in-SB', 'Battle of the Bismarck Sea'], ['h-bt-in-GB', 'Dunkirk evacuation'],
    ['h-bt-in-GB', 'Battle of Tory Island'], ['h-bt-in-CN', 'Gulf of Tonkin incident'],
    ['h-bt-any', 'Berlin Blockade'], ['h-bt-in-ET', 'Operation Solomon'], ['h-bt-cont-NA', 'Operation Nickel Grass'],
    ['h-bt-ww2', 'Operation Fortitude'], ['h-bt-in-CU', 'Operation Anadyr'], ['h-bt-in-AR', 'Capture of Adolf Eichmann'],
    ['h-bt-in-ES', 'Green March'], ['h-bt-italianwars', 'Flodden'], ['h-bt-italianwars', 'Battle of Solferino'],
    ['h-bt-reconquista', 'Battle of Alcácer Quibir'], ['h-bt-reconquista', 'Battle of Roncevaux Pass'],
    ['h-bt-chinesecivil', 'Second Taiwan Strait Crisis'], ['h-bt-chinesecivil', 'Battle of Tsaritsyn'],
    ['h-bt-sinojapanese2', 'Japanese invasion of Manchuria'], ['h-bt-frrevwars', 'Austerlitz'],
    ['h-bt-napoleonic', 'Battle of the Nile'], ['h-ev-frenchrev', 'Second Battle of Abukir'],
    ['h-ev-coldwar', 'War in Afghanistan (2001–2021)'],
  ]) {
    const match = matchGuess(atlas, compileRule(byId.get(prompt).rule), guess);
    if (match.status === 'correct') {
      failures++;
      console.log('FAIL audit', prompt, guess, 'accepted as', match.e.name);
    }
  }
  check('h-ev-shipwreck', 'Titanic', 'correct', 'Sinking of the Titanic');
  // Adding the ships took nothing else's place.
  for (const name of ['Revolutions of 1820', 'North-West Rebellion', 'Porcupine Gold Rush', 'Stikine Gold Rush', 'West Coast Gold Rush', 'Cornish Rebellion of 1497',
    'Turco-Egyptian conquest of Sudan', 'Russo-Persian Treaty of Friendship', 'Civil wars of the Tetrarchy', 'Arequito Revolt', 'Wonsan Landing Operation']) {
    assert.ok(atlas.index.get(key(name))?.some((h) => h.e.name === name), `${name} is in the atlas`);
  }
  // Other ways to write an answer: numbers, short forms, another word order.
  check('h-war-in-IT', '1st Punic War', 'correct', 'First Punic War');
  check('h-war-medieval', 'byzantine-sassanid wars', 'correct', 'Byzantine–Sassanid War of 602–628');
  check('h-p-pope', 'Pope John Paul 2', 'correct', 'John Paul II');
  check('h-p-engmonarch', 'King Henry the 8th', 'correct', 'Henry VIII of England');
  check('h-ev-treaty', 'Versailles Treaty', 'correct', 'Treaty of Versailles');
  check('c-cont-AF', 'Rep of Congo', 'correct', 'Republic of the Congo');
  check('ci-in-NZ', 'Oakland', 'correct', 'Auckland');
  check('us-city-NC', 'Raily', 'correct', 'Raleigh');
  check('ci-regcap-RU', 'Yakouskt', 'correct', 'Yakutsk');
  // Several small slips in a longer name: the next key, another vowel.
  check('c-lang-spanish', 'Venuzwala', 'correct', 'Venezuela');
  assert.equal(matchLoosely(atlas, compileRule(byId.get('c-lang-spanish').rule), 'Vebuzala')?.e.name, 'Venezuela');
  check('h-war-1900s', 'Fist Qirld War', 'correct', 'World War I');
  check('h-whs-TR', 'Dobegli Tepe', 'correct', 'Göbekli Tepe');
  // A place and where it is. It has to be there.
  check('ci-in-GR', 'Athens, Greece', 'correct', 'Athens');
  check('ci-in-GR', 'Athens Greece', 'correct', 'Athens');
  check('ci-in-CA', 'London, Ontario', 'correct', 'London');
  check('ci-in-CA', 'Vancouver BC', 'correct', 'Vancouver');
  check('us-city-NC', 'Raleigh, NC', 'correct', 'Raleigh');
  check('us-city-start-c', 'Cambridge MA', 'correct', 'Cambridge');
  check('us-city-start-k', 'Kansas City, Missouri, USA', 'correct', 'Kansas City');
  check('ci-in-FR', 'Paris, Texas', 'wrong', 'Paris');
  check('ci-in-GR', 'Athens, Georgia', 'wrong', 'Athens');
  // Things that only look like another way to write an answer.
  for (const [prompt, guess] of [['ci-in-BR', 'General Santos'], ['ci-in-ZA', 'Prince George'], ['c-cont-AS', 'Roman Republic'], ['us-city-start-c', 'Central America'],
    ['h-war-1500s', '19 years war'], ['us-city-start-k', 'konisberg'], ['ci-end-berg', 'Keningsberg'], ['ci-in-JP', 'Oakland'], ['c-cont-EU', 'Lévignen'], ['n-lake-any', 'Victoria, Texas']]) {
    const match = matchGuess(atlas, compileRule(byId.get(prompt).rule), guess);
    assert.notEqual(match.status, 'correct', `${guess} isn't an answer to ${prompt}, but counted as ${match.e?.name}`);
  }
  // What people call an event: "independence", "collapse of", "end of".
  for (const [guess, name] of [['Algerian independence', 'Algerian War'], ['Independence of Algeria', 'Algerian War'], ['Haitian independence', 'Haitian Revolution'],
    ['American independence', 'United States Declaration of Independence'], ['Iraq war', 'Iraq War'], ['End of World War 2', 'World War II'], ['7 years war', "Seven Years' War"],
    ['Titanic sinks', 'Sinking of the Titanic'], ['Death of Caesar', 'Assassination of Julius Caesar'], ['Collapse of Rome', 'Fall of the Western Roman Empire'],
    ['Burning of Rome', 'Great Fire of Rome'], ['Apollo 13', 'Apollo 13'], ['The plague', 'Black Death'], ['Vikings', 'Viking Age'], ['Mongol invasion', 'Mongol invasions and conquests'],
    ['First man in space', 'Vostok 1'], ['Library of Alexandria', 'Destruction of the Library of Alexandria']]) check('h-ev-any', guess, 'correct', name);
  // A number or a nation is never a slip, nor is another real event.
  for (const guess of ['Brexit', 'Swiss independence', 'Independence of Jamaica', 'Independence of Georgia', 'Apollo 19']) {
    const match = matchGuess(atlas, compileRule(byId.get('h-ev-any').rule), guess);
    assert.notEqual(match.status, 'correct', `${guess} isn't in the atlas, but counted as ${match.e?.name}`);
  }
  // Words in common don't leave room for more slips in the rest.
  for (const guess of ['Zainsk Reservoir', 'La Mesa Reservoir']) assert.notEqual(matchGuess(atlas, compileRule(byId.get('n-lake-any').rule), guess).status, 'correct', guess);
  // The person meant, not one with a similar name.
  check('h-p-inventor-GB', 'Alexander Fleming', 'correct', 'Alexander Fleming');
  check('h-p-byzantine', 'Constantine XI', 'correct', 'Konstantinos XI Palaiologos');
  check('h-p-philosopher-CN', 'Zhuangzi', 'correct', 'Zhuang Zhou');
  check('h-p-pharaoh', 'Cleopatra 2', 'correct', 'Cleopatra II of Egypt');
  check('h-p-russia', 'Ivan 4', 'correct', 'Ivan the Terrible');
  check('h-p-uspres', 'Bush Jr', 'correct', 'George W. Bush');
  for (const guess of ['Edward IX', 'Victoria II', 'Henry 9']) assert.notEqual(matchGuess(atlas, compileRule(byId.get('h-p-engmonarch').rule), guess).status, 'correct', guess);
  // A battle by its place, whatever kind of fight it's called: sieges count too.
  check('h-bt-in-AT', 'Vienna Siege', 'correct', 'Battle of Vienna');
  check('h-bt-in-AT', 'Second Siege of Vienna', 'correct', 'Battle of Vienna');
  // A fix for one of two of a name stays off the other: Vienna, Virginia (1861) had no second siege, and King David was no co-emperor.
  assert.equal(atlas.byKind.get('battle').filter((e) => e.aliases.includes('Second Siege of Vienna')).length, 1);
  assert.match(atlas.byKind.get('person').find((e) => e.name === 'David' && e.tags.includes('byzantine')).desc, /co-emperor/);
  check('h-bt-in-AT', 'Siege of Vienna 1529', 'correct', 'First Turkish Siege of Vienna');
  check('h-bt-italianwars', 'Battle of Rome', 'correct', 'Sack of Rome (1527)');
  check('h-bt-italianwars', 'Battle of Genoa', 'correct', 'Siege of Genoa');
  check('h-bt-italianwars', 'Battle of Milan', 'correct', 'Siege of Milan');
  check('h-bt-northafrica', 'Battle of Tunis', 'correct', 'Run for Tunis');
  check('h-bt-mongol', 'huihe river', 'correct', 'Battle of Yehuling');
  check('h-bt-pacificwar', 'battle of manila', 'correct', 'Battle of Manila');
  check('h-bt-threekingdoms', 'guandu', 'correct', 'Battle of Guandu');
  check('h-war-civil', 'Bar Confederation', 'correct', 'War of the Bar Confederation');
  // But not another year's, another number's, or another war's.
  check('h-bt-in-AT', 'Third Siege of Vienna', 'unknown');
  for (const [prompt, guess] of [['h-bt-in-AT', 'Siege of Vienna 1914'], ['h-bt-italianwars', 'Battle of Solferino'], ['h-bt-italianwars', 'Battle of Paris'],
    ['h-bt-naval', 'Siege of Tyre'], ['h-bt-in-AT', 'Battle of Austerlitz'], ['h-bt-crusades', 'Fall of Constantinople'], ['h-bt-ww2', 'Battle of Vukovar'],
    ['h-bt-pacificwar', 'Battle of Stalingrad'], ['h-bt-any', 'Ruby Ridge'], ['h-bt-any', 'Berlin Blockade'], ['h-bt-in-US', 'Battle of Guam (1944)']]) {
    const match = matchGuess(atlas, compileRule(byId.get(prompt).rule), guess);
    assert.notEqual(match.status, 'correct', `${guess} isn't an answer to ${prompt}, but counted as ${match.e?.name}`);
  }
  // Ships lost before 1950 (tools/shipwrecks.mjs). By a name that could be anything
  // they answer only this question; the lesser-known ones answer no other.
  check('h-ev-shipwreck', 'SS Lusitania', 'correct', 'Sinking of the RMS Lusitania');
  check('h-ev-shipwreck', 'bismark', 'correct', 'Sinking of the Bismarck');
  check('h-ev-shipwreck', 'Arizona', 'correct', 'Sinking of USS Arizona');
  check('h-ev-shipwreck', 'U96', 'correct', 'Sinking of U-96');
  check('h-ev-shipwreck', 'HMS Conway', 'unknown');
  check('h-ev-era-1900-1945', 'Arizona', 'wrong');
  check('h-ev-era-1900-1945', 'Sinking of the Yamato', 'correct', 'Sinking of the Yamato');
  check('h-ev-era-1900-1945', 'U-96', 'wrong');
  {
    const rule = compileRule(byId.get('h-ev-shipwreck').rule);
    const points = (name) => scoreAnswer(atlas, rule, matchGuess(atlas, rule, name).e).points;
    assert.ok(points('Titanic') < points('Mary Rose') && points('Mary Rose') < points('USS Saratoga'), 'the Titanic is the common answer, the Saratoga a rare one');
  }
  check('h-bt-cont-OC', 'Battle of Guam (1941)', 'correct', 'Battle of Guam (1941)');
  check('h-bt-cont-OC', 'Pearl Harbor', 'correct', 'Attack on Pearl Harbor');
  check('h-bt-cont-OC', 'Battle of the Philippine Sea', 'correct');
  check('h-bt-in-SB', 'Battle of the Santa Cruz Islands', 'correct');
  check('h-bt-cont-SA', 'Battle of the Falkland Islands', 'correct');
  check('h-ev-coldwar', 'Operation Anadyr', 'correct');
  check('h-ev-era-1946-1999', 'Operation Nickel Grass', 'correct');
  const indochina = atlas.index.get(key('Indochina Wars'))[0].e;
  assert.equal(indochina.end, 1991);
  const sovietUnion = atlas.index.get(key('Dissolution of the Soviet Union'))[0].e;
  assert.deepEqual(sovietUnion.conts, ['EU', 'AS']);
}

// Language files: every language listed in the picker has a built file,
// and no translation drops or invents a placeholder.
{
  console.log('language files');
  const src = fs.readFileSync(path.join(root, 'js/i18n.js'), 'utf8');
  const codes = [...src.matchAll(/\['([a-z]{2})', '/g)].map((m) => m[1]).filter((c) => c !== 'en');
  if (codes.length < 9) { failures++; console.log(`FAIL language list: ${codes.join(' ')}`); }
  const holes = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
  for (const code of codes) {
    const file = path.join(root, 'lang', `${code}.json`);
    if (!fs.existsSync(file)) { failures++; console.log(`FAIL missing lang/${code}.json`); continue; }
    const d = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!d.blocks || !d.blocks.help || !d.blocks.help.includes('id="tier-legend"')) { failures++; console.log(`FAIL ${code}: help block without the tier legend`); }
    let bad = 0;
    for (const [en, tr] of Object.entries(d.strings || {})) if (holes(en) !== holes(tr)) { bad++; if (bad < 4) console.log(`FAIL ${code}: placeholders differ in "${en}"`); }
    failures += bad;
    if (Object.keys(d.strings || {}).length < 400) { failures++; console.log(`FAIL ${code}: only ${Object.keys(d.strings || {}).length} strings`); }
    // Every question and hint, in every language.
    const qfile = path.join(root, 'lang', `${code}-prompts.json`);
    if (!fs.existsSync(qfile)) { failures++; console.log(`FAIL missing lang/${code}-prompts.json`); continue; }
    const q = JSON.parse(fs.readFileSync(qfile, 'utf8'));
    let gaps = 0;
    for (const p of prompts) {
      for (const text of [p.text, p.hint].filter(Boolean)) {
        const tr = q[text];
        if (typeof tr !== 'string' || !tr.trim() || /\{|\}|¦|undefined/.test(tr)) { gaps++; if (gaps < 4) console.log(`FAIL ${code}: "${text}" -> ${tr}`); }
      }
    }
    failures += gaps;
  }
}

// Answers typed and shown in the player's language.
{
  console.log('answers in other languages');
  const data = {
    countries: read('countries.json'), states: read('states.json'), physical: read('physical.json'), cities: read('cities.json'),
    history: hasHistory ? read('history.json') : null, events: hasEvents ? read('events.json') : null,
  };
  const split = (al) => (al ? al.split('|') : []);
  const h = data.history;
  // What tools/build-names.mjs built each names file from: [rows of each group].
  const groupsOf = {
    countries: { countries: data.countries.map((c) => c.name) },
    states: { states: data.states.map((x) => x.name) },
    physical: { physical: columnsOf(data.physical).name },
    cities: { cities: columnsOf(data.cities).name },
    history: h ? { people: h.people.rows.map((r) => r[0]), pastcountries: h.states.rows.map((r) => r[0]), sites: h.sites.rows.map((r) => r[0]) } : null,
    events: data.events ? { events: data.events.rows.map((r) => r[0]) } : null,
  };
  void split;
  const src = fs.readFileSync(path.join(root, 'js/i18n.js'), 'utf8');
  const codes = [...src.matchAll(/\['([a-z]{2})', '/g)].map((m) => m[1]).filter((c) => c !== 'en');
  const namesFile = (code, file) => {
    const f = path.join(root, 'lang', `${code}-names-${file}.json`);
    return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
  };
  // Every names file is built from the data as it is now, row for row.
  for (const code of codes) {
    for (const [file, groups] of Object.entries(groupsOf)) {
      if (!groups) continue;
      const nf = namesFile(code, file);
      if (!nf) { failures++; console.log(`FAIL missing lang/${code}-names-${file}.json`); continue; }
      const counts = Object.fromEntries(Object.entries(groups).map(([g, rows]) => [g, rows.length]));
      const fit = namesThatFit(nf, counts);
      if (Object.keys(fit).length !== Object.keys(groups).length) { failures++; console.log(`FAIL lang/${code}-names-${file}.json: rows ${JSON.stringify(nf.rows)}, data ${JSON.stringify(counts)}`); }
      if (nf.check !== namesCheck(Object.values(groups).flat())) { failures++; console.log(`FAIL lang/${code}-names-${file}.json was built from other data: run tools/build-names.mjs`); }
    }
  }
  const atlasIn = (code) => buildAtlas({
    ...data, lang: code,
    names: Object.assign({}, ...Object.entries(groupsOf).filter(([, g]) => g).map(([file, groups]) =>
      namesThatFit(namesFile(code, file), Object.fromEntries(Object.entries(groups).map(([g, rows]) => [g, rows.length]))))),
  });
  const checkIn = (a, code, promptId, guess, expected, nameIs) => {
    const p = byId.get(promptId);
    assert.ok(p, `no prompt ${promptId}`);
    const m = matchGuess(a, compileRule(p.rule), guess);
    if (m.status !== expected || (nameIs && m.e?.name !== nameIs)) {
      failures++;
      console.log(`FAIL ${code} ${promptId} "${guess}": got ${m.status} ${m.e?.name || ''}, expected ${expected} ${nameIs || ''}`);
    }
    return m;
  };
  // The scripts are compared without accents, points or final letters.
  assert.equal(normalize('Нью-Йорк'), normalize('нью иорк'));
  assert.equal(normalize('תֵּל אָבִיב'), normalize('תל אביב'));
  assert.equal(normalize('ज़िम्बाब्वे'), normalize('जिम्बाब्वे'));
  assert.equal(normalize('Γαλλία'), normalize('γαλλια'));
  assert.equal(looseKey('озеро Байкал', 'ru'), looseKey('Байкал', 'ru'));

  const ru = atlasIn('ru');
  checkIn(ru, 'ru', 'c-cont-EU', 'Франция', 'correct', 'France');
  checkIn(ru, 'ru', 'c-cont-EU', 'франция', 'correct', 'France');
  checkIn(ru, 'ru', 'c-cont-EU', 'Германя', 'correct', 'Germany');
  checkIn(ru, 'ru', 'c-cont-EU', 'Germany', 'correct', 'Germany');
  checkIn(ru, 'ru', 'c-cont-EU', 'Москва', 'wrong');
  checkIn(ru, 'ru', 'ci-in-FR', 'Париж', 'correct', 'Paris');
  checkIn(ru, 'ru', 'n-river-any', 'Нил', 'correct', 'Nile');
  checkIn(ru, 'ru', 'n-river-any', 'река Нил', 'correct', 'Nile');
  checkIn(ru, 'ru', 'h-p-composer', 'Бетховен', 'correct', 'Ludwig van Beethoven');
  checkIn(ru, 'ru', 'h-p-composer', 'Чайковский', 'correct', 'Pyotr Ilyich Tchaikovsky');
  checkIn(ru, 'ru', 'us-state-any', 'Техас', 'correct', 'Texas');
  checkIn(ru, 'ru', 'h-bt-ww2', 'Сталинградская битва', 'correct', 'Battle of Stalingrad');
  checkIn(ru, 'ru', 'h-empire-any', 'Римская империя', 'correct', 'Roman Empire');
  // A battle by its place alone, whatever form its name puts the place in.
  for (const [guess, name] of [['Азенкур', 'Agincourt'], ['Ватерлоо', 'Waterloo'], ['Полтава', 'Poltava'], ['Бородино', 'Borodino'], ['Курск', 'Kursk'], ['Сталинград', 'Stalingrad'],
    ['Фермопилы', 'Thermopylae'], ['Трафальгар', 'Trafalgar'], ['Канны', 'Cannae']]) checkIn(ru, 'ru', 'h-bt-any', guess, 'correct', `Battle of ${name}`);
  checkIn(ru, 'ru', 'h-bt-any', 'Лондон', 'wrong');
  // Epidemics as people call them, and an event by its country or city.
  for (const [id, guess, name] of [['h-ev-epidemic', 'чума', 'Black Death'], ['h-ev-epidemic', 'корона', 'COVID-19 pandemic'], ['h-ev-epidemic', 'СПИД', 'HIV/AIDS'], ['h-ev-epidemic', 'холера', 'Third cholera pandemic'],
    ['h-ev-epidemic', 'оспа', 'Smallpox in the Americas'], ['h-ev-earthquake', 'Лиссабон', '1755 Lisbon earthquake'], ['h-ev-revolution', 'Куба', 'Cuban Revolution'], ['h-war-civil', 'Испания', 'Spanish Civil War']]) checkIn(ru, 'ru', id, guess, 'correct', name);
  // Events whose article is about something bigger have names of their own (tools/i18n/event-names.mjs).
  for (const [guess, name] of [['Изобретение колеса', 'Invention of the wheel'], ['колесо', 'Invention of the wheel'], ['смерть Сталина', 'Death of Stalin'], ['интернет', 'Invention of the internet'],
    ['Марко Поло', "Marco Polo's journey to China"], ['Калигула', 'Assassination of Caligula']]) checkIn(ru, 'ru', name.startsWith('Assass') ? 'h-ev-assassination' : 'h-ev-any', guess, 'correct', name);
  for (const [guess, name] of [['Гренландия', 'Greenland'], ['Гонконг', 'Hong Kong'], ['Пуэрто-Рико', 'Puerto Rico']]) {
    assert.equal(checkIn(ru, 'ru', 'c-start-a', guess, 'wrong', name).e.kind, 'territory', guess);
  }
  assert.equal(checkIn(ru, 'ru', 'us-start-a', 'Делавэр', 'wrong', 'Delaware').e.kind, 'state');
  // Places with a namesake elsewhere have their local names too.
  for (const [guess, name] of [['Петра', 'Petra'], ['Ангкор', 'Angkor'], ['Фивы', 'Thebes'], ['Мекка', 'Mecca'], ['Сиракузы', 'Syracuse']]) checkIn(ru, 'ru', 'h-ancient-any', guess, 'correct', name);
  // Spelling prompts ask about the English name, in every language.
  checkIn(ru, 'ru', 'c-start-g', 'Германия', 'correct', 'Germany');
  checkIn(ru, 'ru', 'c-start-a', 'Германия', 'wrong');
  checkIn(ru, 'ru', 'c-start-a', 'Австрия', 'correct', 'Austria');
  // An ancient site or battle by its town's name in the player's language, whatever English calls it.
  checkIn(ru, 'ru', 'h-ancient-GB', 'Йорк', 'correct', 'Eboracum');
  checkIn(ru, 'ru', 'h-ancient-SY', 'Хомс', 'correct', 'Homs');
  checkIn(ru, 'ru', 'h-bt-in-KR-1900s', 'Пусан', 'correct', 'Battle of Pusan Perimeter');
  checkIn(ru, 'ru', 'h-bt-in-KR-1900s', 'Москва', 'wrong');
  const ruFrance = ru.countryBy2.get('FR');
  assert.equal(ruFrance.local, 'Франция');

  const es = atlasIn('es');
  checkIn(es, 'es', 'c-cont-EU', 'Alemania', 'correct', 'Germany');
  checkIn(es, 'es', 'c-cont-EU', 'Alemana', 'correct', 'Germany');
  checkIn(es, 'es', 'ci-in-FR', 'Marsella', 'correct', 'Marseille');
  checkIn(es, 'es', 'us-state-any', 'Nueva York', 'correct', 'New York');
  checkIn(es, 'es', 'c-start-g', 'Alemania', 'correct', 'Germany');
  checkIn(es, 'es', 'h-bt-any', 'Termópilas', 'correct', 'Battle of Thermopylae');
  checkIn(es, 'es', 'h-whs-any', 'Florencia', 'correct', 'Historic Centre of Florence');
  checkIn(es, 'es', 'h-whs-IT', 'Dolomitas', 'correct', 'The Dolomites');
  checkIn(es, 'es', 'c-start-a', 'Alemania', 'wrong');
  assert.equal(es.countryBy2.get('DE').local, 'Alemania');

  const he = atlasIn('he');
  checkIn(he, 'he', 'c-cont-EU', 'צרפת', 'correct', 'France');
  checkIn(he, 'he', 'c-cont-EU', 'גֶּרְמַנְיָה', 'correct', 'Germany');
  checkIn(he, 'he', 'ci-in-FR', 'פריז', 'correct', 'Paris');
  checkIn(he, 'he', 'h-ancient-SY', 'חלב', 'correct', 'Ancient City of Aleppo');
  checkIn(he, 'he', 'h-ancient-IT', 'ונציה', 'wrong');
  assert.equal(he.byKind.get('site').find((e) => e.name === 'Ancient City of Aleppo').local, 'העיר העתיקה של חלב', 'which old city it is');

  const hi = atlasIn('hi');
  checkIn(hi, 'hi', 'c-cont-EU', 'फ्रांस', 'correct', 'France');
  checkIn(hi, 'hi', 'c-cont-EU', 'जर्मनी', 'correct', 'Germany');

  const de = atlasIn('de');
  checkIn(de, 'de', 'c-cont-EU', 'Oesterreich', 'correct', 'Austria');
  checkIn(de, 'de', 'n-river-any', 'Donau', 'correct', 'Danube');
  checkIn(de, 'de', 'h-bt-any', 'Skagerrak', 'correct', 'Battle of Jutland');
  checkIn(de, 'de', 'h-bt-any', 'Lepanto', 'correct', 'Battle of Lepanto');

  checkIn(he, 'he', 'h-bt-any', 'תרמופילאי', 'correct', 'Battle of Thermopylae');

  // France's overseas neighbours are accepted under their local names too.
  for (const code of ['de', 'el', 'es', 'fr', 'he', 'hi', 'id', 'pt', 'ru']) {
    const a = code === 'de' ? de : atlasIn(code);
    for (const cc of ['BR', 'SR', 'NL']) {
      const c = a.countryBy2.get(cc);
      // No local name means the name is spelt the same (Suriname in German).
      checkIn(a, code, 'c-border-FRA', c.local || c.name, 'correct', c.name);
    }
  }

  // Cases from the December 2026 translation test.
  const el = atlasIn('el');
  checkIn(el, 'el', 'h-bt-any', 'Θερμοπύλες', 'correct', 'Battle of Thermopylae');
  checkIn(el, 'el', 'h-bt-any', 'Σαλαμίνα', 'correct', 'Battle of Salamis');
  checkIn(el, 'el', 'c-cont-SA', 'Εκουαδόρ', 'correct', 'Ecuador');
  checkIn(he, 'he', 'c-cont-NA', 'ארה"ב', 'correct', 'United States');
  checkIn(he, 'he', 'c-cont-NA', 'ארה״ב', 'correct', 'United States');
  const vt = checkIn(he, 'he', 'us-city-VT', 'ברלינגטון', 'correct', 'Burlington');
  assert.equal(vt.e?.admin1, 'VT');
  checkIn(es, 'es', 'h-p-chinaemp', 'Emperador Kangxi', 'correct', 'Kangxi Emperor');
  checkIn(hi, 'hi', 'h-bt-sinojapanese2', 'शंघाई की लड़ाई', 'correct', 'Battle of Shanghai');
  const pt = atlasIn('pt');
  checkIn(pt, 'pt', 'h-bt-in-GR', 'Termópilas', 'correct', 'Battle of Thermopylae');

  // Past states go by what people call them, in every language, and a country of
  // today is none of them, whatever a kingdom there was called.
  const past = {
    es: [['Alemania del Este', 'East Germany'], ['URSS', 'Soviet Union'], ['Troya', 'Troy'], ['Ceilán', 'Dominion of Ceylon'], ['España'], ['Hungría'], ['China']],
    pt: [['Alemanha Oriental', 'East Germany'], ['Sião', 'Rattanakosin Kingdom'], ['Iugoslávia', 'Yugoslavia'], ['Itália']],
    fr: [["Allemagne de l'Est", 'East Germany'], ['Zaïre', 'Zaire'], ['Troie', 'Troy'], ['Espagne'], ['Suisse']],
    de: [['Ostdeutschland', 'East Germany'], ['UdSSR', 'Soviet Union'], ['Kaiserreich', 'German Empire'], ['Troja', 'Troy'], ['Togo'], ['Samoa'], ['Ungarn']],
    id: [['Jerman Barat', 'West Germany'], ['Hindia Belanda', 'Dutch East Indies'], ['Mongolia']],
    ru: [['Советский Союз', 'Soviet Union'], ['Западная Германия', 'West Germany'], ['Сиам', 'Rattanakosin Kingdom'], ['Венгрия'], ['Уганда'], ['Российская Федерация']],
    el: [['Ανατολική Γερμανία', 'East Germany'], ['Κεϋλάνη', 'Dominion of Ceylon'], ['Ελλάδα']],
    hi: [['पश्चिमी जर्मनी', 'West Germany'], ['चोल साम्राज्य', 'Chola Empire'], ['भारत']],
    he: [['מזרח גרמניה', 'East Germany'], ['מערב גרמניה', 'West Germany'], ['טרויה', 'Troy'], ['ציילון', 'Dominion of Ceylon'], ['פולין'], ['אוגנדה']],
  };
  const known = { es, pt, de, ru, el, hi, he };
  for (const [code, names] of Object.entries(past)) {
    const a = known[code] || atlasIn(code);
    for (const [guess, name] of names) checkIn(a, code, 'h-lost-any', guess, name ? 'correct' : 'wrong', name);
    const today = new Set([...a.countryBy2.values()].filter((e) => e.kind === 'country').map((e) => key(e.local || e.name)));
    const mixed = a.byKind.get('pastcountry').flatMap((e) => (e.localNames || []).filter((n) => today.has(key(n))).map((n) => `${e.name} = ${n}`));
    assert.deepEqual(mixed, [], `${code}: past states called what a country of today is called`);
  }
  // On a question about the Middle Ages the name of today is the kingdom of then.
  checkIn(es, 'es', 'h-lost-medieval', 'Polonia', 'correct', 'Kingdom of Poland');
  checkIn(ru, 'ru', 'h-lost-medieval', 'Венгрия', 'correct', 'Kingdom of Hungary');
  checkIn(he, 'he', 'h-lost-medieval', 'צרפת', 'correct', 'Kingdom of France');
  // East is never a slip of west ("מזרח" and "מערב" are two letters apart).
  assert.equal(compassOf('מזרח גרמניה'), '2');
  assert.equal(compassOf('גרמניה המערבית'), '3');
  assert.equal(compassOf('Nordvietnam'), '0');
  assert.equal(compassOf("Allemagne de l'Est"), '2');
  for (const none of ['Österreich', 'Westfalen', 'Sudan', 'Easter Island', 'Sudetenland']) assert.equal(compassOf(none), '', none);
  checkIn(pt, 'pt', 'c-cont-AS', 'Irão', 'correct', 'Iran');
  // Countries by their short names, Portuguese as in Brazil.
  assert.equal(pt.countryBy2.get('IR').local, 'Irã');
  assert.equal(atlasIn('fr').countryBy2.get('CN').local, 'Chine');
  assert.equal(el.countryBy2.get('CN').local, 'Κίνα');
  assert.equal(he.countryBy2.get('CN').local, 'סין');
  // A namesake without a name of its own borrows one of the same length, not "Toledo City".
  const toledoOH = atlasIn('de').entities.find((e) => e.kind === 'city' && e.name === 'Toledo' && e.admin1 === 'OH');
  assert.ok(!/city/i.test(toledoOH.local || ''), `Toledo, Ohio shown as ${toledoOH.local}`);
}

// The walk: every region of the day has its own scenery, and every piece of it is drawn.
{
  console.log('walk scenery');
  assert(LOOKS.length === REGIONS.length, `one look per region (${LOOKS.length} of ${REGIONS.length})`);
  const missing = LOOKS.flatMap((l) => [...l.midList, ...l.nearList, ...l.side]).filter((name) => !SPRITES[name]);
  assert(!missing.length, `every sprite is drawn ${missing.join(' ')}`);
  assert(REGIONS.every((r, i) => lookAt(r.km + 250).main === i), 'each region shows its own look');
  assert(REGIONS.every((r) => /^#[0-9a-f]{6}$/.test(lookAt(r.km).sky0)), 'colours blend at each border');
}

// A value called `t` hides the translate function t(), so nothing that has one may call it.
{
  /** The code after `at` up to the end of its block, or of its expression. */
  const scope = (src, at, block) => {
    let depth = 0;
    for (let i = at; i < src.length; i++) {
      if ('([{'.includes(src[i])) depth++;
      else if (')]}'.includes(src[i])) {
        depth--;
        if (depth < 0 || (block && !depth && src[i] === '}')) return src.slice(at, i);
      } else if (!block && !depth && ',;'.includes(src[i])) return src.slice(at, i);
    }
    return src.slice(at);
  };
  const hidden = (src) => {
    const found = [];
    const look = (pattern, block) => {
      for (const m of src.matchAll(pattern)) {
        const at = m.index + m[0].length;
        if (/(?<![\w$.])t\(/.test(scope(src, at, block === null ? src[at] === '{' : block))) found.push(m[0]);
      }
    };
    look(/function [\w$]*\((?:[^()]*,\s*)?t(?:\s*[,=][^()]*)?\)\s*(?={)/g, true);
    look(/(?:\((?:[^()]*,\s*)?t(?:\s*[,=][^()]*)?\)|\bt)\s*=>\s*/g, null);
    look(/\b(?:const|let|var) t\b/g, undefined);
    return found;
  };
  const check1 = "const f = (t) => t.id; function g(a, t) { return a + t; }";
  assert(!hidden(check1).length && hidden('function draw(ctx, t) { if (t) { x(); } y(t(\'hi\')); }').length === 1 && hidden('list.map((t) => t(\'x\'))').length === 1, 'the check itself works');
  const files = fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js'));
  const bad = files.flatMap((f) => {
    const src = fs.readFileSync(path.join(root, 'js', f), 'utf8');
    const names = src.match(/import \{([^}]*)\} from '\.\/i18n\.js'/)?.[1].split(',').map((n) => n.trim()) || [];
    return names.includes('t') ? hidden(src).map((h) => `${f}: ${h}`) : [];
  });
  assert(!bad.length, `nothing hides t(): ${bad.join('; ')}`);
  console.log(`translate function: not hidden in any of ${files.length} scripts`);
}

// Dates. Wikidata's query service counts BC years with a year 0, so for a while
// every BC date in the game was a year late (Marathon in 489 BC).
{
  console.log('dates');
  const all = (kind) => atlas.byKind.get(kind);
  const from = (e) => e.start ?? e.born ?? null;
  const to = (e) => e.end ?? e.died ?? null;
  const dated = (kind, name, start, end) => assert.ok(all(kind).some((e) => e.name === name && from(e) === start && (end === undefined || to(e) === end)),
    `${name}: ${start}${end === undefined ? '' : `..${end}`}, not ${all(kind).filter((e) => e.name === name).map((e) => `${from(e)}..${to(e)}`).join(' or ') || 'missing'}`);
  for (const [name, y] of [['Marathon', -490], ['Thermopylae', -480], ['Salamis', -480], ['Plataea', -479], ['Issus', -333], ['Gaugamela', -331],
    ['Cannae', -216], ['Zama', -202], ['Alesia', -52], ['Actium', -31], ['Hastings', 1066]]) dated('battle', `Battle of ${name}`, y);
  dated('war', 'First Punic War', -264, -241);
  dated('war', 'Second Punic War', -218, -201);
  dated('war', 'Peloponnesian War', -431, -404);
  dated('event', 'Assassination of Julius Caesar', -44);
  dated('event', 'Treaty of Versailles', 1919);
  dated('person', 'Augustus', -63, 14);
  dated('person', 'Cleopatra', -69, -30);
  dated('person', 'Alexander the Great', -356, -323);
  dated('person', 'Cicero', -106, -43);
  dated('person', 'Vasco da Gama', 1460, 1524); // 24 December in the calendar of the time
  dated('pastcountry', 'Roman Empire', -27, 395);
  dated('pastcountry', 'Roman Republic', -509, -27);
  dated('pastcountry', 'Achaemenid Empire', -550, -330);
  dated('pastcountry', 'Qin dynasty', -221, -206);
  dated('pastcountry', 'Byzantine Empire', 395, 1453);
  for (const kind of ['person', 'pastcountry', 'battle', 'war', 'event']) {
    const odd = all(kind).filter((e) => from(e) === 0 || to(e) === 0 || (from(e) != null && to(e) != null && to(e) < from(e)));
    assert.deepEqual(odd.map((e) => e.name), [], `no ${kind} in a year 0, or ending before it began`);
  }
  // Lost empires and On this day copy these years.
  const { states } = JSON.parse(fs.readFileSync(path.join(root, 'data', 'empires.json'), 'utf8'));
  for (const s of states) dated('pastcountry', s.n, s.s[0], s.s[1]);
  const { days } = JSON.parse(fs.readFileSync(path.join(root, 'data', 'onthisday.json'), 'utf8'));
  const years = new Map();
  for (const kind of ['battle', 'war', 'event']) for (const e of all(kind)) years.set(e.name, [...(years.get(e.name) || []), e.start, e.end]);
  for (const [day, list] of Object.entries(days)) for (const [name, year] of list) assert.ok(years.get(name)?.includes(year), `On this day ${day}: ${name} in ${year}, not ${years.get(name)}`);
}

// Names everyone knows don't score as rare finds: well-known holders of an
// office, ruins and old towns rated by their own articles, Olympic hosts.
if (hasHistory && hasEvents) {
  const rows = [];
  const most = (id, points, ...answers) => {
    const rule = compileRule(byId.get(id).rule);
    for (const answer of answers) {
      const m = matchGuess(atlas, rule, answer);
      const got = m.status === 'correct' ? scoreAnswer(atlas, rule, m.e).points : m.status;
      rows.push([id, answer, got]);
      if (!(got <= points)) { failures++; console.log(`FAIL ${id}: ${answer} scores ${got}, ${points} at most`); }
    }
  };
  most('h-p-ukpm', 25, 'Winston Churchill', 'Margaret Thatcher');
  most('h-p-dechancellor', 25, 'Angela Merkel', 'Bismarck');
  most('h-p-frpres', 25, 'Charles de Gaulle', 'Emmanuel Macron');
  most('h-p-roman', 50, 'Diocletian');
  most('h-p-pope', 25, 'Saint Peter');
  most('h-p-inventor', 50, 'Wright brothers');
  most('h-ancient-MX', 25, 'Chichen Itza');
  most('h-ancient-LB', 25, 'Baalbek', 'Byblos');
  most('h-whs-BE', 25, 'Bruges');
  most('h-whs-MA', 25, 'Marrakesh', 'Fez');
  most('h-whs-ES', 50, 'Toledo');
  most('h-oly-winter', 50, 'Sochi', 'Vancouver', 'Salt Lake City', 'Nagano');
  most('h-oly-summer', 25, 'Athens', 'London', 'Tokyo');
  most('h-formercap-EU', 50, 'Bonn', 'St. Petersburg');
  most('h-war-in-CN', 50, 'Opium War', 'Boxer Rebellion');
  most('h-war-in-US', 25, 'American Civil War', 'American Revolutionary War');
  console.log(`well-known names: ${rows.length} checked`);
}

// Data fixes from the accuracy audit.
{
  console.log('accuracy audit fixes');
  check('c-lang-german', 'Austria', 'correct', 'Austria');
  check('c-lang-german', 'Switzerland', 'correct', 'Switzerland');
  check('c-lang-russian', 'Uzbekistan', 'wrong');
  check('n-river-EU', 'Volga', 'correct', 'Volga');
  check('n-river-AS', 'Volga', 'wrong');
  check('n-river-AS', 'Dnieper', 'wrong');
  check('n-river-AS', 'Nile', 'wrong');
  check('n-river-EU', 'Tigris', 'wrong');
  check('n-lake-AS', 'Lake Baikal', 'correct', 'Lake Baikal');
  check('n-lake-EU', 'Lake Baikal', 'wrong');
  check('n-mountain-AS', 'Mount Ararat', 'correct', 'Mount Ararat');
  check('n-mountain-EU', 'Mount Ararat', 'wrong');
  check('n-island-SA', 'Darien Gap', 'unknown');
  check('ci-in-IE', 'South Dublin', 'unknown');
}

// Palestine isn't listed as a country: its towns, sites and events count as Israel's.
{
  console.log('Palestine counted as Israel');
  const countries = read('countries.json');
  assert.ok(!countries.some((c) => c.a2 === 'PS'), 'Palestine still listed as a country');
  assert.ok(!countries.some((c) => c.borders.includes('PSE')), 'a country still borders Palestine');
  assert.deepEqual(countries.find((c) => c.a2 === 'IL').borders, ['EGY', 'JOR', 'LBN', 'SYR']);
  assert.ok(!('PS' in read('world.json').countries), 'Palestine still on the map');
  for (const e of atlas.entities) {
    assert.ok(!e.ccs?.includes('PS') && e.cc !== 'PS', `${e.name} still in Palestine`);
  }
  check('ci-in-IL', 'Gaza', 'correct', 'Gaza');
  check('ci-in-IL', 'Ramallah', 'correct', 'Ramallah');
  check('ci-in-IL', 'East Jerusalem', 'correct', 'East Jerusalem');
  // Only the towns of that name in Texas and elsewhere are left.
  check('c-cont-AS', 'Palestine', 'wrong', 'Palestine');
  check('c-border-ISR', 'Egypt', 'correct', 'Egypt');
  const ramallah = atlas.entities.find((e) => e.kind === 'city' && e.name === 'Ramallah');
  assert.ok(!(ramallah.flags & 1), 'Ramallah still a national capital');
  for (const id of ['c-border2-PSE', 'm-c-border2-PSE', 'c-start-AS-p']) assert.ok(byId.get(id).retired, `${id} not retired`);
  assert.ok(!prompts.some((p) => !p.retired && p.rule.gem === 'Palestine'), 'Palestine is still a treasure');
}

// The Golan Heights is in the atlas, and counts as a mountain range.
{
  console.log('Golan Heights');
  check('n-range-any', 'Golan Heights', 'correct', 'Golan Heights');
  check('n-range-AS', 'Golan Heights', 'correct', 'Golan Heights');
  check('n-range-EU', 'Golan Heights', 'wrong', 'Golan Heights');
  const golan = atlas.entities.find((e) => e.name === 'Golan Heights');
  assert.equal(golan.kind, 'range');
  assert.deepEqual(golan.ccs, ['IL', 'SY']);
}

// France's overseas land borders: Brazil and Suriname in French Guiana, the
// Netherlands on Saint Martin (from the weekly rejected-guesses report).
{
  console.log('France overseas borders');
  for (const [guess, name] of [['Brazil', 'Brazil'], ['Suriname', 'Suriname'], ['Netherlands', 'Netherlands'], ['Holland', 'Netherlands']]) {
    check('c-border-FRA', guess, 'correct', name);
    check('m-c-border-FRA', guess, 'correct', name);
  }
  check('c-border-FRA', 'Spain', 'correct', 'Spain');
  check('c-border-FRA', 'Guyana', 'wrong', 'Guyana');
  check('c-border-FRA', 'United Kingdom', 'wrong', 'United Kingdom');
  check('c-border-BRA', 'France', 'correct', 'France');
  const countries = read('countries.json');
  const by3 = new Map(countries.map((c) => [c.a3, c]));
  for (const [a, b] of [['FRA', 'BRA'], ['FRA', 'SUR'], ['FRA', 'NLD']]) {
    assert.ok(by3.get(a).borders.includes(b) && by3.get(b).borders.includes(a), `${a} and ${b} don't border both ways`);
  }
}

// Fixes from the December 2026 translation test report's data list.
{
  console.log('test report data fixes');
  const state = (name) => atlas.entities.find((e) => e.kind === 'pastcountry' && e.name === name);
  assert.deepEqual(state('Ottoman Empire').ccs, ['TR']);
  assert.deepEqual(state('Mongol Empire').ccs, ['MN']);
  assert.deepEqual(state('Ancient Egypt').ccs, ['EG']);
  // Operations that weren't fighting are events, not battles.
  check('h-bt-cont-NA', 'Operation Chrome Dome', 'wrong');
  check('h-bt-cont-NA', 'Operation WASHTUB', 'wrong');
  check('h-bt-cont-NA', 'Battle of Gettysburg', 'correct');
  // Scoring an answer that isn't in the list leaves the list as it was.
  const p = byId.get('c-cont-EU');
  const rule = compileRule(p.rule);
  const groups = answerGroups(atlas, rule);
  const size = groups.size;
  scoreAnswer(atlas, rule, atlas.entities.find((e) => e.kind === 'country' && e.name === 'Japan'), groups);
  assert.equal(groups.size, size);
  // Rare finds never repeat the most common five.
  for (const id of ['c-border-IRQ', 'c-border-ISR', 'c-host-olympics-winter']) {
    const sm = summarize(atlas, compileRule(byId.get(id).rule));
    const top = new Set(sm.top.map((t) => t.name));
    assert.ok(sm.gems.every((g) => !top.has(g)), `${id}: rare finds repeat the top answers`);
  }
  // Norway is a winter-sports answer players reach for, not a deep cut.
  const winter = compileRule(byId.get('c-host-olympics-winter').rule);
  const norway = scoreAnswer(atlas, winter, atlas.entities.find((e) => e.kind === 'country' && e.name === 'Norway'));
  assert.ok(norway.points <= 50, `Norway scores ${norway.points} as a Winter Olympics host`);
}
// Picture questions: a flag or outline stands in for the country's name.
{
  console.log('picture questions');
  const world = JSON.parse(fs.readFileSync(path.join(root, 'data', 'world.json'), 'utf8'));
  const pics = prompts.filter((p) => p.cat === 'picture');
  assert.ok(pics.length > 100, `only ${pics.length} picture prompts`);
  for (const p of pics) {
    const base = byId.get(p.of);
    assert.ok(base, `${p.id}: no base prompt`);
    assert.deepEqual(p.rule.where, base.rule.where, `${p.id}: rule differs from ${p.of}`);
    const a2 = p.show.flag || p.show.outline;
    const c = atlas.countryBy2.get(a2);
    assert.ok(c, `${p.id}: no country ${a2}`);
    // The picture is of the country the rule is about.
    assert.ok(p.rule.where.country === a2 || p.rule.where.borders === c.a3, `${p.id}: picture of ${a2} for ${JSON.stringify(p.rule.where)}`);
    if (p.show.flag) assert.ok(fs.existsSync(path.join(root, 'img', 'flags', `${a2.toLowerCase()}.svg`)), `${p.id}: no flag file`);
    else assert.ok(world.countries[a2] && world.boxes[a2], `${p.id}: no outline for ${a2}`);
    assert.ok(!/[A-Z][a-z]+$/.test(p.text.replace(/^Name /, '').split(' ').slice(-1)[0]) || /(flag|outline)$/.test(p.text), `${p.id}: names the country`);
  }
  // From the 23rd, the main daily has a picture question: a flag, then an outline.
  for (const [day, kind] of [[9, 'flag'], [10, 'outline'], [11, 'flag']]) {
    const pic = dailyPrompts(prompts, day).filter((p) => p.cat === 'picture');
    assert.equal(pic.length, 1, `day ${day}: ${pic.length} picture prompts`);
    assert.ok(pic[0].show[kind], `day ${day}: expected a ${kind}`);
  }
  for (const day of [7, 8]) assert.ok(!dailyPrompts(prompts, day).some((p) => p.cat === 'picture'), `day ${day} changed`);
  // Typing the pictured country gets "Right country", misspelt too, but never for another country.
  const nations = atlas.byKind.get('country');
  const italy = nations.find((e) => e.name === 'Italy');
  assert.ok(isNameOf(italy, 'italy') && isNameOf(italy, 'Itly', true) && !isNameOf(italy, 'Itly') && !isNameOf(italy, 'Rome', true));
  let close = 0;
  for (const p of pics.filter((x) => !x.retired)) {
    const c = atlas.countryBy2.get(p.show.flag || p.show.outline);
    const rule = compileRule(p.rule);
    const own = matchGuess(atlas, rule, c.name);
    assert.ok(own.status !== 'unknown' && own.status !== 'empty', `${p.id}: ${c.name} is unknown`);
    for (const other of nations) {
      if (other === c || !isNameOf(c, other.name, true)) continue;
      close++;
      assert.notEqual(matchGuess(atlas, rule, other.name).status, 'unknown', `${p.id}: ${other.name} read as a slip on ${c.name}`);
    }
  }
  assert.ok(close > 0, 'Iraq is one letter from Iran');
  check('pf-ci-in-FR', 'Lyon', 'correct', 'Lyon');
  check('pf-ci-in-FR', 'Madrid', 'wrong');
}
// The summit: from the 23rd each daily ends on its hardest question.
{
  console.log('summit question');
  const ease = (p) => p.best ?? p.top ?? 100;
  for (const day of [9, 10, 11, 14]) {
    for (const [name, list] of [['daily', dailyPrompts(prompts, day)], ['history', historyDailyPrompts(prompts, day)], ['themed', themeDailyPrompts(prompts, day)]]) {
      if (list.length < 2) continue;
      const last = list.at(-1);
      assert.ok(list.every((p) => ease(p) >= ease(last)), `${name} day ${day}: ${last.id} isn't the hardest`);
    }
  }
}
// The Outline daily: seven different countries a day, none repeated until all have come up.
{
  console.log('outline daily');
  const { outlineDailyCodes, OUTLINE_FROM } = await import('../js/engine.js');
  const world = JSON.parse(fs.readFileSync(path.join(root, 'data', 'world.json'), 'utf8'));
  const codes = JSON.parse(fs.readFileSync(path.join(root, 'data', 'outlines.json'), 'utf8')).codes;
  assert.ok(codes.length > 150, `only ${codes.length} outline countries`);
  for (const a2 of codes) {
    assert.ok(world.countries[a2] && world.boxes[a2], `${a2}: no outline`);
    assert.equal(atlas.countryBy2.get(a2)?.kind, 'country', `${a2}: not a country`);
  }
  const days = Math.floor(codes.length / 7);
  const seen = new Set();
  for (let d = OUTLINE_FROM; d < OUTLINE_FROM + days; d++) {
    const today = outlineDailyCodes(codes, d);
    assert.equal(today.length, 7, `day ${d}: ${today.length} outlines`);
    for (const a2 of today) {
      assert.ok(!seen.has(a2), `day ${d}: ${a2} again`);
      seen.add(a2);
    }
  }
  assert.equal(outlineDailyCodes(codes, OUTLINE_FROM + days + 3).length, 7);
  assert.deepEqual(outlineDailyCodes(codes, 9), outlineDailyCodes([...codes].reverse(), 9), 'order depends on the file order');
  // Days already played keep their countries.
  assert.equal(outlineDailyCodes(codes, 7).join(' '), 'EG NA BS DO KE DK ET');
  assert.equal(outlineDailyCodes(codes, 8).join(' '), 'ZA NO CO LT US IQ MU');
  // Every shape is detailed enough to recognise: the world map's are not (Mauritius was a triangle).
  const shapes = read('shapes.json');
  const { clues } = read('outlines.json');
  const langs = fs.readdirSync(path.join(root, 'lang')).filter((f) => /^[a-z]{2}\.json$/.test(f))
    .map((f) => [f, JSON.parse(fs.readFileSync(path.join(root, 'lang', f), 'utf8')).strings]);
  for (const a2 of codes) {
    const [w, h, d] = shapes[a2] || [];
    assert.ok(d, `${a2}: no detailed shape`);
    assert.equal(Math.max(w, h), 1000, `${a2}: shape is ${w} x ${h}`);
    const points = d.split('M').slice(1).map((r) => r.match(/-?\d+/g).length / 2);
    assert.ok(points.reduce((x, y) => x + y) >= 15, `${a2}: only ${points} points`);
    const c = atlas.countryBy2.get(a2);
    if (c.area < 6000) assert.ok(clues[a2], `${a2}: a tiny country without a clue`);
    for (const [f, strings] of langs) assert.ok(!clues[a2] || strings[clues[a2]], `${f}: "${clues[a2]}" isn't translated`);
  }
  // A misspelled country that isn't the answer is read as that country.
  const mauritius = compileRule({ kinds: ['country'], where: { in: ['MUS'] } });
  for (const [guess, status, name] of [['Maritius', 'correct', 'Mauritius'], ['San Marini', 'wrong', 'San Marino'], ['Madagascr', 'wrong', 'Madagascar'],
    ['Comros', 'wrong', 'Comoros'], ['Vatican', 'wrong', 'Vatican City'], ['Greenlnd', 'wrong', 'Greenland'], ['qwertyuiop', 'unknown']]) {
    const m = matchOutline(atlas, mauritius, guess);
    assert.equal(`${m.status} ${m.e?.name || ''}`.trim(), `${status} ${name || ''}`.trim(), `outline guess "${guess}"`);
  }
}
// Special weeks: the Themed daily takes the holiday's theme, seven prompts every day.
{
  console.log('special weeks');
  const { specialWeekFor, SPECIAL_FROM } = await import('../js/engine.js');
  for (const day of [7, 8, 9]) assert.equal(specialWeekFor(day), null, `day ${day} is a special day`);
  assert.equal(themeDailyLabel(SPECIAL_FROM), 'Christmas & New Year');
  assert.equal(specialWeekFor(18).ids[0], 'xmas'); // 1 January 2027
  assert.equal(specialWeekFor(19), null);
  const last = Math.floor((Date.UTC(2035, 11, 31) - Date.UTC(2026, 11, 15)) / 86400000) + 1;
  const seen = new Set();
  for (let day = SPECIAL_FROM; day <= last; day++) {
    const w = specialWeekFor(day);
    if (!w) continue;
    seen.add(w.ids.join('+'));
    const list = themeDailyPrompts(prompts, day);
    assert.equal(list.length, 7, `day ${day} (${w.label}): ${list.length} prompts`);
    assert.ok(list.every((p) => p.cat !== 'map' && p.cat !== 'picture'), `day ${day}: a map or picture prompt`);
  }
  for (const id of ['xmas', 'lny', 'halloween', 'easter', 'passover', 'eid', 'diwali', 'vesak', 'vaisakhi', 'nowruz', 'olympics']) {
    assert.ok([...seen].some((k) => k.split('+').includes(id)), `no ${id} week`);
  }
  // Cards: one per treasure and week, merged across devices.
  const { addCard } = await import('../js/specials.js');
  const pp = emptyPassport();
  const week = specialWeekFor(10);
  assert.ok(addCard(pp, week, { name: 'Rovaniemi', prompt: 'Name a city north of the Arctic Circle', day: 10, year: 2026 }));
  assert.equal(addCard(pp, week, { name: 'Rovaniemi', prompt: 'Name a city north of the Arctic Circle', day: 11, year: 2026 }), null);
  assert.equal(Object.keys(pp.cards).length, 1);
}
// Guesses real players made that the game used to refuse (December 2026).
{
  console.log('refused guesses');
  const { lookUpApplies, matchPlaces, placeKey, readings, settle, shardOf, moreApplies, SHARDS } = await import('../js/more.js');
  // Misspelt or shortened answers the atlas has.
  check('n-island-AS', 'Kho Tao', 'correct', 'Ko Tao');
  check('n-island-AS', 'Tao', 'correct', 'Ko Tao');
  check('n-island-AS', 'north sentinal island', 'correct', 'North Sentinel Island');
  check('ci-cont-AF', 'n-djemena', 'correct', "N'Djamena");
  check('ci-end-haven', 'New Heaven', 'correct', 'New Haven');
  check('ci-regcap-BR', 'Belle Horiluzonte', 'correct', 'Belo Horizonte');
  check('ci-in-SG', 'Yishun', 'correct');
  check('n-lake-in-RU', 'baykal', 'correct', 'Lake Baikal');
  check('n-water', 'gallile', 'correct', 'Sea of Galilee');
  check('n-range-any', 'Golan Heights', 'correct', 'Golan Heights');
  check('us-city-MD', 'Elicot', 'correct', 'Ellicott City');
  check('us-city-start-j', 'Jackson Hole', 'correct', 'Jackson');
  check('h-ancient-any', 'temple of jerusalm', 'correct', 'Second Temple');
  // Famous former states the lists missed, or read as something obscure.
  for (const [guess, name] of [['british empire', 'British Empire'], ['alexanders empire', 'Macedonia'], ['babylonian empire', 'Babylonia'], ['danish empire', 'Danish colonial empire'],
    ['kazan khanate', 'Khanate of Qazan'], ['al andalus', 'al-Andalus'], ['kingdom of the franks', 'Francia'], ['kingdom of dahomey', 'Dahomey'], ['new spain', 'New Spain'],
    ['ancient greece', 'Ancient Greece'], ['cossack hetmanate', 'Cossack Hetmanate'], ['transjordan', 'Emirate of Transjordan'], ['scotland', 'Kingdom of Scotland']]) check('h-lost-any', guess, 'correct', name);
  check('h-ancient-any', 'ceasaria', 'correct', 'Caesarea Maritima');
  check('h-ancient-any', 'Caesarea', 'correct', 'Caesarea Maritima');
  check('h-bt-byzantineottoman', 'Seige Of Adrianople', 'correct', 'Ottoman conquest of Adrianople');
  check('h-bt-in-GR', 'Termópilas', 'correct', 'Battle of Thermopylae');
  check('h-p-hre', 'Francis', 'correct', 'Francis II, Holy Roman Emperor');
  check('h-p-hre', 'Charles V', 'correct', 'Charles V, Holy Roman Emperor');
  check('h-p-hre', 'Charles 5', 'correct', 'Charles V, Holy Roman Emperor');
  check('h-p-usfirstlady', 'Hilary', 'correct', 'Hillary Clinton');
  // A well-known name isn't a slip on a better-known one, and some things aren't answers at all.
  check('h-war-any', 'World War III', 'wrong', 'World War III');
  check('h-war-any', 'World War 3', 'wrong', 'World War III');
  check('h-war-1800s', 'World War I', 'wrong', 'World War I');
  check('h-bt-any', 'Catalaunian Plains', 'correct', 'Battle of the Catalaunian Plains');
  check('h-bt-any', 'Anfal', 'excluded');
  // Regions as the African Union draws them count beside the UN's, and the Alps reach Hungary.
  for (const [id, names] of Object.entries({
    'c-reg2-SAfrica': 'Zambia|Zimbabwe|Angola|Mozambique|Malawi|Namibia', 'c-reg-EAfrica': 'Sudan|Zambia|Kenya',
    'c-reg-NAfrica': 'Mauritania|Sudan', 'c-reg2-MAfrica': 'Burundi|Angola', 'c-range-alps': 'Hungary|Monaco', 'm-c-range-alps': 'Hungary',
  })) for (const n of names.split('|')) check(id, n, 'correct', n);
  check('c-reg2-SAfrica', 'Kenya', 'wrong');
  check('c-range-alps', 'Croatia', 'wrong');
  check('h-formercap-AS', 'Tel Aviv', 'correct', 'Tel Aviv');
  // Cities that have passed a million since GeoNames counted them.
  for (const n of ['Doha', 'Asmara', 'Austin', 'San Jose', 'Bishkek', 'Jerusalem', 'Marrakesh', 'Freetown', 'Muscat']) check('ci-million', n, 'correct', n);
  check('ci-million', 'Boston', 'wrong');
  for (const [guess, name] of [['Yathrib', 'Medina'], ['Makkah', 'Mecca'], ['Al Ula', 'Dadan']]) check('h-anc2-SA', guess, 'correct', name);
  check('h-ancient-TR', 'Hagia Sophia', 'correct', 'Hagia Sophia');
  check('h-bt-italianwars', 'Milan', 'correct', 'Siege of Milan');
  check('h-ev-any', 'Election of Pope John Paul II', 'correct', 'October 1978 conclave');
  check('h-ev-any', 'Interregnum', 'correct', 'English Interregnum');
  check('n-river-EU', 'sienna', 'correct', 'Seine');
  // A wrong guess is described as what was asked for, or the nearest thing to it.
  const taken = (id, guess, kind, name) => {
    const m = matchGuess(atlas, compileRule(byId.get(id).rule), guess);
    assert.equal(m.status, 'wrong', `${id} "${guess}"`);
    assert.equal(`${m.e.kind} ${m.e.name}`, `${kind} ${name}`, `${id} "${guess}"`);
    return m;
  };
  for (const n of ['Delaware', 'New York', 'Missouri', 'Montana', 'Wyoming', 'Indiana']) taken('us-start-a', n, 'state', n);
  taken('us-start-a', 'Puerto Rico', 'territory', 'Puerto Rico');
  for (const n of ['Hong Kong', 'Macau', 'Greenland', 'Bermuda', 'Martinique', 'Puerto Rico']) taken('c-start-a', n, 'territory', n);
  taken('c-start-a', 'Mexico', 'country', 'Mexico');
  assert.equal(taken('c-start-a', 'Columbia', 'country', 'Colombia').via, 'fuzzy');
  assert.equal(taken('c-start-a', 'Lichtenstein', 'country', 'Liechtenstein').via, 'fuzzy');
  taken('ci-regcap-IT', 'Siena', 'city', 'Siena');
  taken('us-lake', 'Mammoth', 'city', 'Mammoth Lakes');
  taken('us-city-start-k', 'Italy', 'country', 'Italy');
  taken('us-lake', 'Beijing', 'city', 'Beijing');
  taken('h-bt-ww2', 'Munich', 'city', 'Munich');
  // Nobody asked for a place means the inventor Richard Drew, or a pope called John.
  taken('us-city-CO', 'Drew', 'city', 'Drew');
  taken('us-city-CO', 'Ketchum', 'city', 'Ketchum');
  taken('ci-in-AT', 'Valdez', 'city', 'Valdez');
  assert.equal(describe(atlas, taken('us-lake', 'John', 'river', 'John').e), 'river in the United States');
  assert.equal(describe(atlas, taken('us-city-GA', 'Tbilisi', 'city', 'Tbilisi').e), 'city in Georgia');
  taken('c-border-DZA', 'Tunis', 'city', 'Tunis');
  // It never says of a right answer that it doesn't fit, whatever the slip.
  const capitals = new Map(read('countries.json').map((c) => [c.name, c.capital]));
  for (const p of prompts.filter((x, i) => ['country', 'state'].includes(x.rule.kinds[0]) && !x.retired && i % 6 === 0)) {
    const rule = compileRule(p.rule);
    for (const { name } of [...answerGroups(atlas, rule).values()].slice(0, 8)) {
      for (const n of [capitals.get(name), name.slice(0, -1), name[0] + name.slice(2)].filter(Boolean)) {
        const m = matchGuess(atlas, rule, n);
        assert.ok(m.status !== 'wrong' || !rule.test(m.e, m.label), `${p.id} "${n}": ${m.e?.name} does fit`);
      }
    }
  }
  // Wars between two countries, whichever comes first and however they are said.
  for (const [guess, name] of [['Italian-Ethiopian War', 'Second Italo-Ethiopian War'], ['ethiopian-italian', 'Second Italo-Ethiopian War'], ['Prussian French War', 'Franco-Prussian War'],
    ['Japanese Russian War', 'Russo-Japanese War'], ['war between Russia and Japan', 'Russo-Japanese War'], ['American Spanish War', 'Spanish–American War'], ['Persian Greek Wars', 'Greco-Persian Wars'],
    ['Iranian Iraqi War', 'Iran–Iraq War'], ['Second Japanese Chinese War', 'Second Sino-Japanese War']]) check('h-war-any', guess, 'correct', name);
  taken('h-bt-cont-AF', 'ethiopian-italian', 'war', 'Second Italo-Ethiopian War');
  taken('h-bt-cont-AF', '1st Punic War', 'war', 'First Punic War');
  // Correcting never reaches for something that doesn't answer the prompt.
  check('c-end-ia', 'Papua New Guinia', 'unknown');
  check('n-river-in-CD', 'Kinshasha', 'unknown');
  check('ci-in-AT', 'valduz', 'unknown');
  // Further off, but there is only one thing they can mean.
  const loosely = (id, guess, name) => {
    const rule = compileRule(byId.get(id).rule);
    assert.notEqual(matchGuess(atlas, rule, guess).status, 'correct', `${guess}: already matched`);
    assert.equal(matchLoosely(atlas, rule, guess)?.e.name, name || undefined, `${id} "${guess}"`);
  };
  loosely('ci-in-IT', 'Femucino', 'Fiumicino');
  loosely('ci-in-ZA', 'johanburg', 'Johannesburg');
  loosely('ci-has-q', 'Alberqueqe', 'Albuquerque');
  loosely('h-p-hre', 'Charlagmange.', 'Charlemagne');
  loosely('ci-in-IT', 'qwertyuiop', null);
  loosely('ci-in-IT', 'Mannheim', null);

  // Places too small for the atlas, looked up in data/more.
  const lines = new Map();
  const linesOf = (guess, lang) => {
    const n = shardOf(placeKey(guess, lang));
    if (!lines.has(n)) lines.set(n, JSON.parse(fs.readFileSync(path.join(root, 'data', 'more', `${n}.json`), 'utf8')));
    return lines.get(n);
  };
  const look = (id, guess, status, name, kind) => {
    const p = byId.get(id);
    assert.ok(moreApplies(p), `${id} doesn't take smaller places`);
    const m = matchPlaces(atlas, compileRule(p.rule), guess, linesOf(guess));
    assert.equal(m?.status || null, status, `${id} "${guess}": ${m?.e.name}`);
    if (name) assert.equal(m.e.name, name, `${id} "${guess}"`);
    if (kind) assert.equal(m.e.kind, kind);
    return m;
  };
  look('n-island-AS', 'Ko Lanta', 'correct', 'Ko Lanta', 'island');
  look('n-island-AS', 'Lanta', 'correct', 'Ko Lanta');
  look('n-lake-NA', 'Shaver Lake', 'correct', 'Shaver Lake', 'lake');
  look('us-river', 'San Dieguito', 'correct', 'San Dieguito River', 'river');
  look('ci-in-CA', 'Longlac', 'correct', 'Longlac', 'city');
  look('ci-in-IT', 'Paluzza', 'correct', 'Paluzza');
  look('ci-in-IT', 'Paluza', null); // a short name this obscure isn't corrected
  look('us-river', 'San Dieguitto', 'correct', 'San Dieguito River'); // a longer one is
  look('us-city-CO', 'Winter Park', 'correct', 'Winter Park');
  look('us-city-WV', 'Davis', 'correct', 'Davis');
  look('n-lake-in-CN', 'Yao', 'correct', 'Yaohu Lake');
  look('ci-in-IN', 'Goa', 'correct', 'Old Goa');
  // Towns GeoNames has as areas with nobody in them.
  look('us-city-MA', 'Blandford', 'correct', 'Blandford');
  look('us-city-MA', 'Dartmouth', 'correct', 'Dartmouth');
  look('us-city-PA', 'Lower Merion', 'correct', 'Lower Merion');
  // The village of Å, but not the letter a.
  look('ci-in-NO', 'Å', 'correct', 'Å');
  look('ci-in-NO', 'a', null);
  look('ci-in-FR', 'Longlac', 'wrong');
  look('ci-in-FR', 'qwertyuiop', null);
  // A smaller place with where it is, or badly misspelt, as lookUp reads it.
  const lookEach = (id, guess) => {
    for (const { name, inside } of readings(atlas, guess)) {
      const m = matchPlaces(atlas, compileRule(byId.get(id).rule), name, linesOf(name), inside);
      if (m?.status === 'correct') return m.e.name;
    }
    return null;
  };
  assert.equal(lookEach('n-lake-NA', 'Shaver Lake, California'), 'Shaver Lake');
  assert.equal(lookEach('us-city-CO', 'Winter Park, Colorado'), 'Winter Park');
  assert.equal(lookEach('ci-in-IT', 'Paluzza Italy'), 'Paluzza');
  assert.equal(lookEach('ci-in-IT', 'Paluzza, France'), null);
  assert.equal(lookEach('ci-in-AT', 'Ishgal'), 'Ischgl');
  // Funkstown, Maryland, was once called Jerusalem Town. New York has a real one.
  assert.notEqual(matchPlaces(atlas, compileRule(byId.get('us-city-MD').rule), 'Jerusalem', linesOf('Jerusalem'))?.status, 'correct');
  look('us-city-start-j', 'Jerusalem', 'correct', 'Jerusalem');
  // A prompt about capitals or hand-picked places never takes a small town.
  assert.ok(!moreApplies(byId.get('ci-regcap-BR')));
  assert.ok(!moreApplies(byId.get('h-p-roman')));
  // A city of the atlas by another of its names is that city, not a rare find.
  const judged = (id, guess) => {
    const p = byId.get(id) || { rule: { kinds: ['city'], where: { country: id.slice(6) } } }; // 'ci-in-GR'
    assert.ok(lookUpApplies(p), id);
    const rule = compileRule(p.rule);
    let m = matchGuess(atlas, rule, guess);
    for (const { name, inside } of m.status === 'correct' ? [] : readings(atlas, guess)) {
      const found = matchPlaces(atlas, rule, name, linesOf(name), inside);
      if (found) m = settle(m, found);
      if (m.status === 'correct') break;
    }
    return m;
  };
  for (const [cc, pairs] of Object.entries({
    GR: 'Corinth>Kórinthos|Thebes>Thívai|Marathon>Marathónas|Missolonghi>Mesolóngi|Canea>Chaniá|Olympia>Archaía Olympía', IT: 'Leghorn>Livorno|Trent>Trento', ES: 'Corunna>A Coruña|Lerida>Lleida|Guernica>Gernika-Lumo',
    BE: 'Ypres>Ieper|Louvain>Leuven|Courtrai>Kortrijk', NL: 'Flushing>Vlissingen', DE: 'Constance>Konstanz|Garmisch>Garmisch-Partenkirchen|Karl-Marx-Stadt>Chemnitz', DK: 'Elsinore>Helsingør',
    TR: 'Adrianople>Edirne|Gallipoli>Gelibolu', SY: 'Palmyra>Tadmur', IQ: 'Rumaitha>Ar Rumaythah', LY: 'Bayda>Al Bayḑā’', BH: 'Riffa>Ar Rifā‘|Muharraq>Al Muharraq', IL: 'Modiin>Modi‘in Makkabbim Re‘ut',
    AR: 'Bariloche>San Carlos de Bariloche', GT: 'Antigua>Antigua Guatemala|Xela>Quetzaltenango', UY: 'Colonia>Colonia del Sacramento', BO: 'El Alto>El Alto', BR: 'Sao Goncalo>São Gonçalo', PY: 'Luque>Luque',
    MY: 'KL>Kuala Lumpur', ID: 'Jogja>Yogyakarta', MN: 'Urga>Ulan Bator', KG: 'Frunze>Bishkek', CN: 'Port Arthur>Lüshun|Swatow>Shantou', FR: 'Mont Saint Michel>Le Mont-Saint-Michel', RU: 'Leningrad>Saint Petersburg',
  })) for (const x of pairs.split('|')) {
    const [guess, name] = x.split('>');
    const m = judged(`ci-in-${cc}`, guess);
    assert.equal(`${m.status} ${m.e?.name}`, `correct ${name}`, `ci-in-${cc} "${guess}"`);
    if (!m.e.more) assert.ok(atlas.byKind.get('city').includes(m.e), `"${guess}" isn't the atlas's own ${name}`);
  }
  assert.equal(judged('h-formercap-EU', 'Adrianople').e.name, 'Edirne');
  for (const n of ['Alert', 'Resolute', 'Ny-Ålesund', 'Barentsburg', 'Grise Fiord']) assert.equal(`${judged('ci-arctic', n).status} ${judged('ci-arctic', n).e.name}`, `correct ${n}`);
  // A famous city typed right isn't a slip for a village elsewhere, nor is a US town the village it was once called.
  for (const [id, n] of [['ci-in-CN', 'Hong Kong'], ['ci-in-DE', 'Strasbourg'], ['ci-in-DE', 'Johannesburg'], ['ci-in-FR', 'Constanţa'], ['us-city-OH', 'Chicago'], ['ci-in-GR', 'Troy']]) assert.equal(judged(id, n).status, 'wrong', `${id} "${n}"`);
  assert.equal(fs.readdirSync(path.join(root, 'data', 'more')).filter((f) => /^\d+\.json$/.test(f)).length, SHARDS);
}
// "That should count!": an answer accepted by hand counts for that prompt only.
{
  console.log('accepted answers');
  const { withAccepted } = await import('../js/engine.js');
  const p = byId.get('ci-in-FR');
  const plain = compileRule(p.rule);
  const madrid = atlas.entities.find((e) => e.kind === 'city' && e.name === 'Madrid');
  assert.equal(matchGuess(atlas, plain, 'Madrid').status, 'wrong');
  const rule = withAccepted(plain, new Set([`city|${madrid.k}`]));
  const m = matchGuess(atlas, rule, 'Madrid');
  assert.equal(m.status, 'correct');
  assert.equal(m.e, madrid);
  assert.ok(answerGroups(atlas, rule).has(madrid.k), 'accepted answer missing from the list');
  assert.equal(matchGuess(atlas, rule, 'Lisbon').status, 'wrong');
  assert.equal(withAccepted(plain, null), plain);
  // Accepted without the atlas knowing it: what was typed is the answer.
  const typed = withAccepted(plain, new Set([`typed|${key('Le Petit Bled')}`]));
  const t1 = matchGuess(atlas, typed, 'le petit bled');
  assert.equal(`${t1.status} ${t1.e?.kind} ${t1.e?.name}`, 'correct typed Le Petit Bled');
  assert.equal(matchGuess(atlas, plain, 'Le Petit Bled').status, 'unknown');
}

// Merging progress between two devices (account sync).
{
  console.log('device sync merge');
  const A = '11111111-1111-4111-8111-111111111111';
  const B = '22222222-2222-4222-8222-222222222222';
  const fin = (n, pts) => ({ ids: ['a', 'b'], idx: 2, results: [{ id: 'a', points: pts }], guesses: [], timeLeft: 0, n });
  const stats = (scores, at = {}) => ({ played: Object.keys(scores).length, streak: 1, maxStreak: 1, lastDay: Math.max(0, ...Object.keys(scores).map(Number)), best: Math.max(0, ...Object.values(scores)), scores, at });
  const pp = (e, n, extra = {}) => ({ v: 1, e, n, gems: 0, uncharted: 0, cats: { cities: n }, done: {}, badges: {}, ...extra });
  const devA = {
    name: 'Daring Albatross 42', boardSent: { 'daily:3': true },
    daily: { 3: fin('A3', 300), 4: fin('A4', 410), 6: { ids: ['a', 'b'], idx: 1, results: [], guesses: [], timeLeft: 9 } },
    stats: stats({ 3: 300, 4: 410 }, { 3: 1000, 4: 5000 }), hstats: stats({}), tstats: stats({}),
    hdaily: {}, tdaily: {},
    passport: pp({ 'city:paris': ['Paris', 'FR', 'EU', 3, null] }, 5, { badges: { first: 3 }, done: { 'daily:3': 1 } }),
    syncFolded: {},
  };
  const devB = {
    name: null, boardSent: { 'daily:5': true },
    daily: { 4: fin('B4', 200), 5: fin('B5', 150), 6: fin('B6', 500) },
    stats: stats({ 4: 200, 5: 150, 6: 500 }, { 4: 4000, 5: 6000, 6: 7000 }), hstats: stats({}), tstats: stats({}),
    hdaily: {}, tdaily: {},
    passport: pp({ 'city:paris': ['Paris', 'FR', 'EU', 2, null], 'city:lima': ['Lima', 'PE', 'SA', 5, null] }, 7, { badges: { first: 2, polymath: 6 } }),
    syncFolded: {},
  };
  // A signs in first, then B, then A again.
  const r1 = mergeProgress(devA, null, A);
  const r2 = mergeProgress({ ...devB, syncFolded: {} }, r1.state, B);
  const r3 = mergeProgress({ ...r1.state, syncFolded: r1.folded }, r2.state, A);
  const s = r3.state;
  assert.equal(stableJson(s), stableJson(r2.state), 'merging again changes nothing');
  assert.equal(stableJson(mergeProgress({ ...r2.state, syncFolded: r2.folded }, r2.state, B).state), stableJson(r2.state), 'idempotent');
  assert.equal(s.boardId, A, 'one leaderboard id per account: the first device');
  assert.equal(s.name, 'Daring Albatross 42');
  assert.equal(s.daily[4].n, 'B4', 'day 4: B finished first, so its result stays');
  assert.equal(s.stats.scores[4], 200);
  assert.equal(s.daily[6].n, 'B6', 'a finished game beats a half-played one');
  assert.equal(s.daily[3].n, 'A3');
  assert.deepEqual(s.stats.scores, { 3: 300, 4: 200, 5: 150, 6: 500 });
  assert.equal(s.stats.played, 4);
  assert.equal(s.stats.streak, 4, 'streak recalculated over both devices');
  assert.equal(s.stats.maxStreak, 4);
  assert.equal(s.stats.best, 500);
  assert.equal(s.stats.lastDay, 6);
  assert.deepEqual(Object.keys(s.passport.e).sort(), ['city:lima', 'city:paris'], 'collections combined');
  assert.equal(s.passport.e['city:paris'][3], 2, 'a stamp keeps the day it was first named');
  assert.deepEqual(s.passport.badges, { first: 2, polymath: 6 }, 'badges combined');
  assert.equal(s.passport.n, 12, 'answer counts add up once, however often devices sync');
  assert.equal(s.passport.cats.cities, 12);
  assert.ok(s.boardSent['daily:3'] && s.boardSent['daily:5']);
  // Unknown finish times: the account's copy wins.
  const old = mergeProgress({ ...devA, stats: stats({ 4: 999 }), daily: { 4: fin('X', 999) } }, r2.state, A).state;
  assert.equal(old.stats.scores[4], 200);
  // A new device that plays more keeps adding to the totals.
  const more = { ...r3.state, syncFolded: r3.folded, passport: { ...r3.state.passport, n: r3.state.passport.n + 3 } };
  assert.equal(mergeProgress(more, r3.state, A).state.passport.n, 15);
  assert.deepEqual(streaksOf([1, 2, 3, 5, 6]), { longest: 3, current: 2, last: 6 });
}

// Strengths and weak spots: per-device counters, summed across devices once.
{
  const A = 'aaaaaaaa-1111';
  const B = 'bbbbbbbb-2222';
  const pa = { v: 1, e: {}, n: 2, cats: {}, perf: { 't:cities:n': 2, 't:cities:p': 150 } };
  const pb = { v: 1, e: {}, n: 1, cats: {}, perf: { 't:cities:n': 1, 't:cities:p': 10, 'c:EU:n': 1, 'c:EU:p': 10 } };
  const r1 = mergeProgress({ passport: pa }, null, A);
  const r2 = mergeProgress({ passport: pb }, r1.state, B);
  assert.deepEqual(r2.state.passport.perf, { 't:cities:n': 3, 't:cities:p': 160, 'c:EU:n': 1, 'c:EU:p': 10 });
  const again = mergeProgress({ passport: r2.state.passport, syncFolded: r2.folded }, r2.state, B);
  assert.deepEqual(again.state.passport.perf, r2.state.passport.perf, 'syncing twice counts nothing twice');
  const pp = { perf: { 't:cities:n': 4, 't:cities:p': 300, 't:history:n': 5, 't:history:p': 50, 't:nature:n': 2, 't:nature:p': 200 } };
  const st = strengths(pp);
  assert.deepEqual([st.topic.best.id, st.topic.worst.id], ['cities', 'history'], 'too few nature prompts to count');
}

// Explorer ranks: lifetime distance from every daily.
{
  assert.equal(lifetimeKm({ 1: 300, 2: 450 }, { 3: 250 }, null), 10000);
  assert.equal(explorerRank(0).rank.name, 'Stowaway');
  assert.equal(explorerRank(40075).rank.name, 'Circumnavigator');
  assert.equal(explorerRank(40074).rank.name, 'Scout');
  const top = explorerRank(5e6);
  assert.deepEqual([top.level, top.next, top.progress], [EXPLORER_RANKS.length, null, 1]);
  for (let i = 1; i < EXPLORER_RANKS.length; i++) assert.ok(EXPLORER_RANKS[i].km > EXPLORER_RANKS[i - 1].km);
}

// Streak freezes: one per 7 days in a row, at most 2, used up by a missed day.
{
  const r = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  assert.equal(streakState([], 5).current, 0);
  assert.equal(streakState(r(1, 6), 8).current, 0, 'six days and a miss: no freeze yet');
  let st = streakState(r(1, 7), 9);
  assert.deepEqual([st.current, st.bank, st.frozen, st.earned], [7, 0, [8], [7]], 'a freeze covers day 8');
  st = streakState([...r(1, 7), 9], 9);
  assert.deepEqual([st.current, st.longest, st.bank], [8, 8, 0], 'frozen days keep the streak but add nothing');
  assert.equal(streakState(r(1, 7), 10).current, 0, 'two misses with one freeze end the streak');
  st = streakState(r(1, 7), 8);
  assert.deepEqual([st.current, st.bank, st.frozen.length], [7, 1, 0], 'today unplayed is not a miss');
  st = streakState(r(1, 21), 22);
  assert.deepEqual([st.bank, st.earned], [2, [7, 14]], 'at most two held');
  assert.equal(streakState(['3', '4', '5'], 6).current, 3);
  // Syncing two devices keeps a freeze-bridged streak.
  const bridged = mergeProgress({ stats: { scores: Object.fromEntries([...r(1, 7), 9].map((d) => [d, 300])) } }, null, 'aaaaaaaa').state;
  assert.equal(bridged.stats.streak, 8);
}

// December 2026 fact check of every prompt by hand.
{
  const cases = [
    // Official languages at the national level.
    ['c-lang2-swahili', 'Rwanda', 'correct'], ['c-lang2-albanian', 'North Macedonia', 'correct'],
    ['c-lang2-guarani', 'Argentina', 'wrong'], ['c-lang2-english-AF', 'Burundi', 'correct'],
    ['c-lang2-english-AS', 'Malaysia', 'wrong'], ['c-lang2-spanish-NA', 'Belize', 'wrong'],
    ['c-lang2-arabic-AS', 'Israel', 'wrong'], ['c-lang2-tswana', 'Namibia', 'wrong'],
    // Currencies.
    ['c-cur2-pound', 'Palestine', 'wrong'], ['c-cur2-pound', 'Zimbabwe', 'wrong'], ['c-cur2-rupee', 'Zimbabwe', 'wrong'],
    ['c-cur2-dinar', 'North Macedonia', 'wrong'], ['c-cur2-dinar', 'Serbia', 'correct'],
    ['c-cur2-dollar', 'Micronesia', 'correct'], ['c-cur2-dollar', 'Zimbabwe', 'correct'],
    // Groups, size, regions, capitals, independence.
    ['c-group-nato-east', 'Albania', 'correct'], ['c-area-small', 'Vatican City', 'correct'],
    ['c-popsmall-AF', 'Djibouti', 'wrong'], ['c-reg2-WAsia', 'Cyprus', 'correct'], ['c-cap-start-s', 'San Marino', 'correct'],
    ['c-start-AF-c', "Côte d'Ivoire", 'correct'], ['h-indep-1950s', 'Malaysia', 'correct'], ['h-indep-1950s', 'Laos', 'correct'],
    // Flags: big stars count, misread colours don't.
    ['c-flag-yellow', 'China', 'correct'], ['c-flag-black', 'Ghana', 'correct'], ['c-flag-green-AF', 'Morocco', 'correct'],
    ['c-flag-green', 'Kazakhstan', 'wrong'], ['c-flag-blue', 'Mozambique', 'wrong'], ['c-flag-gyr', 'Mozambique', 'correct'],
    ['c-flag-rwb', 'Taiwan', 'correct'], ['c-flag-rwb', 'Samoa', 'correct'],
    ['c-flag-yellow-AS', 'Armenia', 'wrong'], ['c-flag-orange', 'Armenia', 'correct'],
  ];
  for (const [id, guess, expected] of cases) check(id, guess, expected);
  // An unreleased prompt can be reworded, retired or given a better treasure.
  assert.equal(byId.get('c-lang2-afrikaans').retired, 6, 'Afrikaans is official only in South Africa');
  assert.notEqual(byId.get('c-cur2-dinar').rule.gem, 'North Macedonia');
}
if (hasHistory && hasEvents) {
  const cases = [
    ['h-dyn-india', 'Maurya Empire', 'correct'], ['h-dyn-india', 'Delhi Sultanate', 'correct'],
    ['h-dyn-india', 'Omani Empire', 'wrong'], ['h-dyn-india', 'Tibetan Empire', 'wrong'],
    // Battles where they were fought, not under a country that took part.
    ['h-bt-in-US-1900s', 'Battle of Tinian', 'wrong'], ['h-bt-in-GB-1900s', 'Battle of Goose Green', 'wrong'],
    ['h-bt-in-EE-medieval', 'Battle of Turaida', 'wrong'], ['h-bt-AS-medieval', 'Fall of Gallipoli', 'wrong'],
    ['h-bt-EU-medieval', 'Fall of Gallipoli', 'correct'], ['h-bt-in-PL-1900s', 'German AB-Aktion in Poland', 'excluded'],
    // World Heritage Sites, as UNESCO lists them.
    ['h-whs2-ET', 'Lake Turkana', 'wrong'], ['h-whs2-KE', 'Lake Turkana', 'correct'], ['h-whs2-TZ', 'Lake Malawi', 'wrong'],
    ['h-whs2-CU', 'Guantánamo', 'wrong'], ['h-whs2-ME', 'Stećci', 'correct'],
    // Former states on the continent where they lay.
    ['h-lost-EU-ancient', 'Lydia', 'wrong'], ['h-lost-AS-ancient', 'Lydia', 'correct'], ['h-lost-EU-ancient', 'Goguryeo', 'wrong'],
    ['h-lost-AS-medieval', "Kievan Rus'", 'wrong'], ['h-lost-EU-1900s', 'South Vietnam', 'wrong'],
    ['h-lost-AS-1900s', 'South Vietnam', 'correct'], ['h-lost-AF-ancient', 'Kourion', 'wrong'],
    ['h-lost-SA-1800s', 'Republic of Yucatán', 'wrong'], ['h-lost-NA-1800s', 'Republic of Yucatán', 'correct'],
    // People by the nationality they are usually given, names spelled right.
    ['h-p-painter-SE', 'Albert Edelfelt', 'wrong'], ['h-p-explorer-ES', 'Coronado', 'correct'],
    ['h-p-explorer-CN', 'Jorge Álvares', 'wrong'], ['h-p-philosopher-IN', 'Frantz Fanon', 'wrong'],
    ['h-p-composer-RU', 'Giya Kancheli', 'wrong'], ['h-p-inventor-BE', 'George Washington', 'wrong'],
    ['h-p-inventor-RU', 'Sukhoi', 'correct'], ['h-p-philosopher-RU', 'Lou Andreas-Salomé', 'correct'],
    ['h-p-explorer-ES', 'Bernal Díaz del Castillo', 'correct'], ['h-p-composer-PL', 'Wieniawski', 'correct'],
    // Battles by any name of the place they were fought at, old or new.
    ['h-bt-sinojapanese2', 'Beijing', 'correct'], ['h-bt-sinojapanese2', 'Peking', 'correct'], ['h-bt-sinojapanese2', 'Battle of Beijing', 'correct'],
    ['h-bt-sinojapanese2', 'Marco Polo Bridge', 'correct'], ['h-bt-sinojapanese2', 'Guangzhou', 'correct'], ['h-bt-sinojapanese2', 'Tianjin', 'correct'],
    ['h-bt-chinesecivil', 'Beijing', 'correct'], ['h-bt-russojapanese', 'Shenyang', 'correct'],
    ['h-bt-ww2', 'Volgograd', 'correct'], ['h-bt-ww2', 'Saint Petersburg', 'correct'], ['h-bt-ww2', 'Kyiv', 'correct'], ['h-bt-ww2', 'Wrocław', 'correct'],
    ['h-bt-ww1', 'Çanakkale', 'correct'], ['h-bt-in-TR', 'Istanbul', 'correct'], ['h-bt-in-TR', 'Edirne', 'correct'],
    ['h-bt-in-PL', 'Gdansk', 'correct'], ['h-bt-in-PL', 'Łódź', 'correct'], ['h-bt-in-GR', 'Thessaloniki', 'correct'],
    ['h-bt-napoleonic', 'Ulm', 'correct'], ['h-bt-napoleonic', 'Jena', 'correct'], ['h-bt-vietnam', 'Hue', 'correct'],
    ['h-bt-vietnam', 'Ho Chi Minh City', 'correct'], ['h-bt-vietnam', 'Da Nang', 'correct'],
    // But not by a name the place only had later or in another war.
    ['h-bt-russiancivil', 'Tsaritsyn', 'correct'], ['h-bt-russiancivil', 'Stalingrad', 'wrong'], ['h-bt-ww2', 'Tsaritsyn', 'wrong'],
  ];
  for (const [id, guess, expected] of cases) check(id, guess, expected);
  // A place's other name never takes a guess from the battle that goes by it.
  check('h-bt-in-CN', 'Battle of Lushunkou', 'correct', 'Battle of Lushunkou');
  check('h-bt-in-CN', 'Battle of Beijing', 'correct', 'Battle of Beijing');
  check('h-bt-any', 'Tannenberg', 'correct', 'Battle of Tannenberg');
  check('h-bt-any', 'Battle of Konya', 'correct', 'Battle of Konya');
  check('h-bt-sinojapanese2', 'Beijin', 'correct', 'Battle of Beiping–Tianjin');
  // A rebuild must not lose the countries of places the game counts under another one.
  const megiddo = read('events.json').rows.filter((r) => r[0] === 'Battle of Megiddo');
  assert.ok(megiddo.length && megiddo.every((r) => r[6] === 'IL'), 'Megiddo is in Israel');
  assert.notEqual(byId.get('h-dyn-india').rule.gem, 'Omani Empire');
}

// The same check on the prompts already live.
{
  const cases = [
    ['c-pop-100m', 'Egypt', 'correct'], ['c-pop-100m', 'DR Congo', 'correct'], ['c-pop-100m', 'Vietnam', 'correct'],
    ['c-reg-EAfrica', 'South Sudan', 'correct'], ['n-river-AS', 'Tundzha', 'wrong'], ['n-river-EU', 'Tundzha', 'correct'],
    ['n-lake-AS', 'Durusu', 'wrong'],
  ];
  for (const [id, guess, expected] of cases) check(id, guess, expected);
}
if (hasHistory && hasEvents) {
  const cases = [
    ['h-bt-in-DK', 'Battle of Gadebusch', 'wrong'], ['h-bt-in-DE', 'Battle of Gadebusch', 'correct'],
    ['h-bt-in-FR', 'Battle of the Bulge', 'wrong'], ['h-bt-in-BE', 'Battle of the Bulge', 'correct'],
    ['h-bt-in-PK', 'Operation Searchlight', 'wrong'], ['h-bt-in-PK', 'Battle of Longewala', 'wrong'],
    ['h-bt-in-IN', 'Battle of Longewala', 'correct'],
    // Wars where they were fought, not every country near a theatre.
    ['h-war-in-CN', "Eighty Years' War", 'wrong'], ['h-war-cont-NA', 'Franco-Prussian War', 'wrong'],
    ['h-war-in-FR', 'Franco-Prussian War', 'correct'], ['h-war-cont-OC', 'Gran Colombia–Peru War', 'wrong'],
    ['h-war-cont-SA', 'Gran Colombia–Peru War', 'correct'], ['h-war-in-TR', 'Six-Day War', 'wrong'],
    ['h-war-cont-EU', 'Trojan War', 'wrong'], ['h-war-cont-AS', 'Trojan War', 'correct'],
    ['h-lost-SA', 'Tarascan State', 'wrong'], ['h-lost-NA', 'Tarascan State', 'correct'],
    ['h-p-composer', 'Alla Pugacheva', 'unknown'],
  ];
  for (const [id, guess, expected] of cases) check(id, guess, expected);
  assert.notEqual(byId.get('h-whs-PL').rule.gem, 'Auschwitz-Birkenau State Museum');
}

// A fact with each answer: the Wikipedia article must be about this answer.
{
  const names = { countryName: (a2) => ({ US: 'United States', UG: 'Uganda', KE: 'Kenya', TZ: 'Tanzania', BR: 'Brazil', PE: 'Peru', CO: 'Colombia', GE: 'Georgia', DE: 'Germany' })[a2] || a2, stateName: (c) => ({ ND: 'North Dakota', GA: 'Georgia', MS: 'Mississippi' })[c] || c };
  const art = (title, description, extract, coordinates) => ({ type: 'standard', title, description, extract, coordinates });
  const country = { kind: 'country', name: 'Georgia', lat: 42.3, lon: 43.4, area: 69700, ccs: ['GE'] };
  assert.ok(fits(country, art('Georgia (country)', 'Country in the Caucasus', 'Georgia is a country in the Caucasus.', { lat: 42, lon: 43.5 }), names));
  assert.ok(!fits(country, art('Georgia (U.S. state)', 'U.S. state', 'Georgia is a state in the Southeastern United States.', { lat: 32.9, lon: -83.4 }), names), 'US Georgia is not the country');
  assert.ok(!fits(country, { type: 'disambiguation', title: 'Georgia', extract: 'Georgia may refer to:' }, names), 'disambiguation pages never count');
  const russia = { kind: 'country', name: 'Russia', lat: 60, lon: 100, area: 17098246, ccs: ['RU'] };
  assert.ok(fits(russia, art('Russia', 'Country in Eastern Europe and North Asia', 'Russia is a country.', { lat: 55.75, lon: 37.62 }), names), 'big countries pinned at the capital');
  const lake = { kind: 'lake', name: 'Lake Victoria', ccs: ['UG', 'KE', 'TZ'] };
  assert.ok(fits(lake, art('Lake Victoria', 'Lake in Africa', 'Lake Victoria is one of the African Great Lakes.'), names));
  const amazon = { kind: 'river', name: 'Amazon', ccs: ['BR', 'PE', 'CO'] };
  assert.ok(fits(amazon, art('Amazon River', 'Largest river in South America', 'The Amazon River is the largest river by discharge.'), names));
  const missRiver = { kind: 'river', name: 'Mississippi', ccs: ['US'] };
  assert.ok(!fits(missRiver, art('Mississippi', 'U.S. state', 'Mississippi is a state in the Southeastern region of the United States. It is named after the Mississippi River.'), names), 'the state is not the river');
  const obama = { kind: 'person', name: 'Barack Obama', born: 1961 };
  assert.ok(fits(obama, art('Barack Obama', 'President of the United States from 2009 to 2017', 'Barack Hussein Obama II is an American politician who was the 44th president.'), names));
  const otto = { kind: 'person', name: 'Bismarck', born: 1815, died: 1898 };
  assert.ok(!fits(otto, art('Bismarck', 'Capital of North Dakota', 'Bismarck is the capital city of North Dakota.', { lat: 46.8, lon: -100.8 }), names), 'a city named after a person is not the person');
  const city = { kind: 'city', name: 'Bismarck', cc: 'US', admin1: 'ND', lat: 46.81, lon: -100.78 };
  assert.ok(fits(city, art('Bismarck, North Dakota', 'Capital of North Dakota', 'Bismarck is the capital of North Dakota.', { lat: 46.81, lon: -100.78 }), names));
  assert.ok(!fits({ ...city, lat: 50.5, lon: 11 }, art('Bismarck, North Dakota', 'Capital of North Dakota', 'Bismarck is the capital of North Dakota.', { lat: 46.81, lon: -100.78 }), names), 'a city far from its namesake');
  const battle = { kind: 'battle', name: 'Battle of Hastings', start: 1066 };
  assert.ok(fits(battle, art('Battle of Hastings', '1066 battle', 'The Battle of Hastings was fought on 14 October 1066.'), names));
  assert.deepEqual(sentences('St. Louis is a city in Missouri, U.S. It sits on the Mississippi.'), ['St. Louis is a city in Missouri, U.S.', 'It sits on the Mississippi.']);
  assert.equal(factLine('Paris (French pronunciation: [paʁi] listen) is the capital of France. It has 2 million people.'), 'Paris is the capital of France. It has 2 million people.');
  assert.ok(factLine('x '.repeat(400)).length <= 260);
  console.log('facts: namesakes rejected, real articles accepted');
}

// On this day: every date has an anniversary whose bonus prompt accepts it.
{
  const otd = read('onthisday.json');
  const byId = new Map(prompts.map((p) => [p.id, p]));
  assert.equal(Object.keys(otd.days).length, 366);
  for (const [day, list] of Object.entries(otd.days)) {
    assert.ok(list.length >= 1, `no anniversary on ${day}`);
    for (const [name, year, , id] of list) {
      const p = byId.get(id);
      assert.ok(p && !p.retired, `${day}: prompt ${id} missing or retired`);
      assert.ok(Number.isInteger(year) && year <= 2026, `${day}: ${name} year ${year}`);
      const groups = answerGroups(atlas, compileRule(p.rule));
      assert.ok(groups.has(key(name)), `${day}: ${name} is not an answer to "${p.text}"`);
      assert.notEqual(key(p.rule.gem || ''), key(name), `${day}: ${name} gives away the treasure of ${id}`);
    }
  }
  const hastings = otd.days['10-14'].find(([n]) => n === 'Battle of Hastings');
  assert.ok(hastings, 'Hastings on 14 October (its Julian date, not Wikidata\'s Gregorian 20th)');
  console.log('on this day: 366 dates, each bonus prompt accepts its event');
}

// Usernames and group names, and the database using the same rules.
{
  const ok = ['Nitsan', 'Scunthorpe', 'Montenegro', 'Pakistan', 'Dickens', 'Essex', 'Cassandra', 'Therapist', 'Speedo',
    'Basement', 'Cockatoo', 'Knight', 'Niger', 'Yoshitaka', 'Ελένη', 'प्रिया', 'נועה', 'Иван', 'Zoë', "O'Neil", 'J. R.', 'Explorer_7'];
  const bad = ['fuck', 'FuUuCk', 'f u c k', 'sh1t', 'b1tch', 'Dick', 'd.i.c.k', 'A55', 'N1gg3r', 'pussycat', 'Admin', 'c0ck',
    'motherfucker', 'cunt', 'nazi', 'kkk', 'sexy boy'];
  for (const n of ok) assert.equal(nameProblem(n), null, `${n} should be allowed`);
  for (const n of bad) assert.notEqual(nameProblem(n), null, `${n} should be refused`);
  for (const n of [' x', 'a  b', '<b>', 'x'.repeat(17), 'Hi\u202e', '\u{1F600}', '€uro']) assert.notEqual(nameProblem(n), null, JSON.stringify(n));
  // Ordinary names and places that hold a rude word in some language, and rude words in the game's other languages.
  for (const n of ['Hancock', 'Shiraz', 'Saturday', 'Computa', 'Sukarno', 'Kanton', 'Mishkin', 'Cañón', 'Στέλιος', 'Михаил', 'महेश']) assert.equal(nameProblem(n), null, `${n} should be allowed`);
  for (const n of ['mierda', 'caralho', 'putain', 'Arschloch', 'bangsat', 'хуй', 'п и з д а', 'μαλάκας', 'שרמוטה', 'चूतिया', 'Hitler', 'Гитлер', 'היטלר']) assert.notEqual(nameProblem(n), null, `${n} should be refused`);
  for (const n of ['Al', 'Map Max', 'Zoë', 'Müller 07', 'Иван', 'Ελένη', 'नेहा', 'דנה', 'x9', 'J. R.']) assert.equal(usernameProblem(n), null, `${n} should do as a username`);
  for (const n of ['', 'x', '12345', '٣٤', 'Max1234567', 'my.com', 'Play.GG', 'М\u0430x', 'Ιvan', 'x'.repeat(17), 'Sh1t', '-Max']) assert.notEqual(usernameProblem(n), null, `${JSON.stringify(n)} should not do as a username`);
  const sql = fs.readFileSync(path.join(root, 'supabase', 'schema.sql'), 'utf8');
  const lastOf = (fn) => sql.slice(sql.lastIndexOf(`create or replace function ${fn}(`)).split('$$;')[0]; // later sections replace earlier ones
  const label = lastOf('private.valid_label');
  for (const [name, source] of [['part_re', PART_SOURCE], ['word_re', WORD_SOURCE], ['other_part_re', OTHER_PART_SOURCE], ['other_word_re', OTHER_WORD_SOURCE]]) {
    assert.ok(label.includes(`  ${name} constant text := '${source}';`), `schema.sql has the same ${name} as js/nickname.js`);
  }
  assert.ok(lastOf('private.valid_username').includes(`p !~* '${WEB_SOURCE}'`), 'schema.sql refuses the same web addresses as js/nickname.js');
  assert.equal(cleanGroupCode(' k7m-4qx '), 'K7M4QX');
  assert.equal(cleanGroupCode('IO1L00'), null);
  assert.equal(showGroupCode('K7M4QX'), 'K7M-4QX');
  console.log('usernames and group names: checked, database rules match');
}

// Logins: which passwords do, and the hash that stands in for one.
{
  for (const p of ['blue tent river', 'paris-fox-soup', 'Tr0ub4dor', 'myDogAte7Maps', 'синий чай лес', 'מפה כלב אורז', 'greece1204rome']) assert.equal(passwordProblem(p, 'Marco Polo'), null, `${p} should do as a password`);
  for (const p of ['', 'short', 'Password1', 'P@ssw0rd!', '87654321', 'qwerty123', 'aaaaaaaa', '20122010', 'geolinn2026', 'marcopolo', 'Marco Polo 99', 'contraseña', 'motdepasse1']) assert.notEqual(passwordProblem(p, 'Marco Polo'), null, `${JSON.stringify(p)} should not do as a password`);
  // If this hash ever comes out different, nobody can log in any more.
  assert.equal(await hashPassword('blue tent river'), '330ebb309460b58da680467448c9210929dc46a15ba3eeb7864ac773fa096822');
  assert.equal(await hashPassword('caf\u00e9 pi\u00f1ata 9'), await hashPassword('cafe\u0301 pin\u0303ata 9'), 'an accent typed either way is the same password');
  console.log('logins: password rules and hash checked');
}

// Logged out from another device, a device keeps its progress under a new id
// (leaveLogin in js/app.js). When it logs in again nothing counts twice.
{
  const [A, B, C] = ['aaaaaaaa-1111', 'bbbbbbbb-2222', 'cccccccc-3333'];
  const pass = (n) => ({ v: 1, e: {}, n, cats: { cities: n }, perf: {} });
  const a = mergeProgress({ passport: pass(5) }, null, A);
  const b = mergeProgress({ passport: pass(7) }, a.state, B);
  const out = { passport: pass(14), syncFolded: { ...b.folded, [B]: ownTally(b.state.passport, b.folded) } }; // and two answers since
  const again = mergeProgress(out, b.state, C);
  assert.equal(again.state.passport.n, 14);
  assert.equal(again.state.passport.cats.cities, 14);
  assert.equal(mergeProgress({ passport: again.state.passport, syncFolded: again.folded }, again.state, C).state.passport.n, 14, 'and saving again changes nothing');
  assert.equal(mergeProgress({ passport: b.state.passport, syncFolded: b.folded }, again.state, B).state.passport.n, 14, 'nor does the old id');
}

// Every database function the game calls is in supabase/schema.sql, with the
// same parameters, and open to players.
{
  const sql = fs.readFileSync(path.join(root, 'supabase', 'schema.sql'), 'utf8');
  let n = 0;
  for (const file of fs.readdirSync(path.join(root, 'js'))) {
    const src = fs.readFileSync(path.join(root, 'js', file), 'utf8');
    for (const [, fn, body] of src.matchAll(/\bcall\('(\w+)',\s*\{([\s\S]*?)\}(?:,|\))/g)) {
      const at = sql.lastIndexOf(`create or replace function public.${fn}(`);
      assert.ok(at >= 0, `${file} calls ${fn}, which schema.sql doesn't have`);
      const params = sql.slice(at).split('(')[1].split(/\)\s*returns/)[0].split(/,(?![^(]*\))/).map((p) => p.trim()).filter(Boolean);
      const names = params.map((p) => p.split(/\s+/)[0]);
      const sent = [...body.matchAll(/\b(p_\w+)\b\s*(?=:|,|$)/g)].map((m) => m[1]);
      for (const p of sent) assert.ok(names.includes(p), `${file} sends ${fn} a ${p}, which it doesn't take`);
      for (const p of params) if (!/\bdefault\b/i.test(p)) assert.ok(sent.includes(p.split(/\s+/)[0]), `${file} calls ${fn} without ${p}`);
      assert.ok(new RegExp(`grant execute on function public\\.${fn}\\([^)]*\\) to anon`).test(sql), `${fn} isn't open to players`);
      n++;
    }
  }
  assert.ok(n >= 28, `only ${n} calls found`);
  console.log(`database: ${n} calls match schema.sql`);
}

// Tap-the-map prompts: every answer can be tapped, and the dailies get one each from MAP_FROM.
{
  const world = JSON.parse(fs.readFileSync(path.join(root, 'data', 'world.json'), 'utf8'));
  const maps = prompts.filter((p) => p.cat === 'map');
  assert.ok(maps.length >= 200, `only ${maps.length} map prompts`);
  for (const p of maps) {
    assert.ok(p.text.startsWith('Tap '), `${p.id}: ${p.text}`);
    assert.equal(p.since, MAP_FROM, `${p.id} starts on day ${p.since}`);
    const typed = prompts.find((x) => x.id === p.of);
    assert.ok(typed && ['countries', 'history'].includes(p.base) && typed.cat === p.base, `${p.id}: typed version ${p.of}`);
    assert.equal(p.family, `m-${typed.family}`, `${p.id} family`);
    assert.equal(p.text.slice(4), typed.text.slice(5), `${p.id} words differ from ${typed.id}`);
    for (const g of answerGroups(atlas, compileRule(p.rule)).values()) {
      const e = g.e;
      assert.ok(e.kind === 'country' || (e.kind === 'territory' && world.countries[e.a2]), `${p.id}: ${e.name} can't be tapped`);
    }
    assert.ok(!p.rule.gem || answerGroups(atlas, compileRule(p.rule)).has(key(p.rule.gem)), `${p.id}: treasure ${p.rule.gem}`);
  }
  for (let d = 1; d < MAP_FROM; d++) {
    assert.ok(!dailyPrompts(prompts, d).some((p) => p.cat === 'map'), `day ${d} has a map prompt`);
    assert.ok(!historyDailyPrompts(prompts, d).some((p) => p.cat === 'map'), `History day ${d} has a map prompt`);
  }
  const base = (f) => f.replace(/^m-/, '');
  for (let d = MAP_FROM; d < MAP_FROM + 90; d++) {
    const main = dailyPrompts(prompts, d);
    const hist = historyDailyPrompts(prompts, d);
    const mm = main.filter((p) => p.cat === 'map');
    const hm = hist.filter((p) => p.cat === 'map');
    assert.equal(mm.length, 1, `day ${d}: ${mm.length} map prompts in the main daily`);
    assert.equal(hm.length, 1, `day ${d}: ${hm.length} map prompts in the History daily`);
    assert.notEqual(mm[0].base, 'history', `day ${d}: the main daily's map prompt is a history one`);
    assert.equal(hm[0].base, 'history', `day ${d}: the History daily's map prompt is ${hm[0].id}`);
    for (const list of [main, hist]) {
      const fams = list.map((p) => base(p.family));
      assert.equal(new Set(fams).size, fams.length, `day ${d}: a family twice (${fams.join(' ')})`);
    }
    assert.equal(main.length, 7);
    assert.equal(hist.length, 7);
    assert.ok(!themeDailyPrompts(prompts, d).some((p) => p.cat === 'map'), `themed day ${d} has a map prompt`);
  }
  // Free roam offers map prompts before their first daily.
  const dealt = freeRoamPick(prompts, ['map'], 7, {}, rng(5), MAP_FROM - 2);
  assert.equal(dealt.length, 7);
  assert.ok(dealt.every((p) => p.cat === 'map'));
  // A tapped country is checked against the same rule as a typed one.
  const border = prompts.find((p) => p.id === 'm-c-border2-ARM');
  assert.ok(border, 'm-c-border2-ARM');
  assert.ok(compileRule(border.rule).test(atlas.countryBy2.get('GE')), 'Georgia borders Armenia');
  assert.ok(!compileRule(border.rule).test(atlas.countryBy2.get('RU')), 'Russia does not border Armenia');
  console.log(`map prompts: ${maps.length}, one in each daily from day ${MAP_FROM}`);
}

// Map questions open on a view that shows most of their answers.
{
  console.log('map views');
  const maps = prompts.filter((p) => p.cat === 'map' && !p.retired);
  const world = maps.filter((p) => !p.view);
  assert.ok(maps.length > 200 && world.length < maps.length * 0.12, `${world.length} of ${maps.length} map questions open on the whole world`);
  for (const p of maps) if (p.view) assert.ok(VIEWS[p.view], `${p.id}: no view ${p.view}`);
  const view = (id) => prompts.find((p) => p.id === id)?.view;
  assert.deepEqual(['m-c-cont-EU', 'm-c-cont-OC', 'm-c-border-AFG', 'm-c-eu'].map(view), ['EU', 'OC', 'AS', 'EU']);
  for (const v of Object.keys(VIEWS)) {
    const [x0, y0, x1, y1] = viewBox(v);
    assert.ok(x0 >= -1 && x1 <= 1001 && x1 - x0 > 60 && y1 > y0, `${v}: a box on the map`);
  }
}

// The Outline daily's hints: how far the right country is, and which way.
{
  console.log('way to the right country');
  const countries = JSON.parse(fs.readFileSync(path.join(root, 'data/countries.json'), 'utf8'));
  const at = (a2) => countries.find((c) => c.a2 === a2);
  for (const [from, to, dir, lo, hi] of [['IT', 'FR', 7, 800, 1100], ['DE', 'PL', 2, 600, 900], ['FJ', 'WS', 2, 900, 1600], ['BR', 'NG', 2, 6500, 8000], ['ES', 'MA', 4, 700, 1100], ['US', 'CA', 0, 1500, 2700]]) {
    const w = wayTo(at(from), at(to));
    assert.equal(w.dir, dir, `${from} to ${to} points ${w.dir} (${Math.round(w.bearing)} degrees)`);
    assert.ok(w.km > lo && w.km < hi, `${from} to ${to} is ${Math.round(w.km)} km`);
  }
  assert.ok(countries.every((c) => c.lat != null && c.lon != null), 'every country has a middle');
}

// Text colours stay readable on every background (WCAG asks for 4.5 to 1).
{
  console.log('text contrast');
  const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  const vars = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi)].map((m) => [m[1], m[2]]));
  const blocks = [[':root {', 'light'], [":root[data-theme='dark'] {", 'dark'], [":root:not([data-theme='light']) {", 'dark by system']];
  const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const [sel, name] of blocks) {
    const from = css.indexOf(sel);
    const v = vars(css.slice(from, css.indexOf('}', from)));
    for (const ink of ['ink', 'ink-soft', 'ink-faint', 'accent-deep']) {
      for (const bg of ['paper', 'paper-2', 'card']) {
        const r = ratio(v[ink], v[bg]);
        assert(r >= 4.5, `${name}: --${ink} on --${bg} is ${r.toFixed(2)} to 1`);
      }
    }
  }
}

// index.html names every file by its contents, and asks at once for what the first screen needs.
{
  console.log('page and files');
  const at = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  const { html, css } = buildShell(root);
  assert.equal(at('index.html'), html, 'index.html names other files than there are: run node tools/build-shell.mjs');
  assert.equal(at('css/style.css'), css, 'css/style.css names another picture than there is: run node tools/build-shell.mjs');
  assert.ok(importsOf(root).length > 15 && html.indexOf('type="importmap"') < html.indexOf('rel="modulepreload"'), 'the import map comes before the scripts');
  // The worker reads a version the way the builder writes it.
  assert.match(at('sw.js'), /digest\('SHA-256'/);
  const files = [...html.matchAll(/(?:href|src)="((?:js|css|data)\/[^"]+)"/g)].map((x) => x[1]);
  assert.ok(files.length > 25 && files.every((f) => /\?v=[\w-]{8}$/.test(f)), `without a version: ${files.filter((f) => !/\?v=/.test(f))}`);
  // Every script that is fetched later is in the import map too.
  for (const f of fs.readdirSync(path.join(root, 'js'))) if (f !== 'app.js') assert.ok(html.includes(`"./js/${f}":"./js/${f}?v=`), `${f} isn't in the import map`);
  const manifest = JSON.parse(at('manifest.webmanifest'));
  for (const icon of manifest.icons) assert.ok(fs.existsSync(path.join(root, icon.src)), icon.src);
}

// The atlas is the same whatever order its files arrive in, and a small pause between steps changes nothing.
{
  console.log('atlas part by part');
  const all = Object.fromEntries(['countries', 'states', 'cities', 'physical', 'history', 'events'].map((f) => [f, read(`${f}.json`)]));
  const other = startAtlas(all);
  for (const file of ['events', 'history', 'physical', 'cities']) {
    let steps = 0;
    for (const _ of atlasPart(other, file, all[file])) steps++;
    assert.ok(steps > 50, `${file} is built in only ${steps} steps`);
  }
  assert.equal(other.entities.length, atlas.entities.length);
  for (const id of ['h-oly-any', 'h-part-ussr', 'ci-million', 'n-river-EU', 'h-p-uspres', 'h-bt-any']) {
    const rule = compileRule(byId.get(id).rule);
    const one = [...answerGroups(atlas, rule)].map(([k, g]) => `${k} ${g.w} ${g.e.name}`);
    const two = [...answerGroups(other, rule)].map(([k, g]) => `${k} ${g.w} ${g.e.name}`);
    assert.deepEqual(two, one, `${id}: other answers when the files arrive in another order`);
  }
  const who = (a, g) => (a.index.get(key(g)) || []).map((h) => `${h.e.kind} ${h.e.name}`).join();
  for (const g of ['Victoria', 'Georgia', 'Paris', 'Waterloo', 'Alexandria']) assert.equal(who(other, g), who(atlas, g), g);
  // Stored by column, the two long tables still say the same.
  const cities = rowsOf(all.cities);
  assert.equal(columnsOf(all.cities).n, cities.length);
  const london = cities.find((r) => r[0] === 'London' && r[2] === 'GB');
  assert.deepEqual([london[4], london[5], london[6]], [8960000, 51.51, -0.13]);
}

// Blitz: questions with plenty of known answers, no early repeats, records and challenge links.
{
  for (const cat of BLITZ_TOPICS) {
    const pool = blitzPool(prompts, cat, dayNumber());
    assert.ok(pool.length >= 8, `blitz: ${cat} has ${pool.length} questions`);
    let seen = [];
    const random = rng(7);
    for (let i = 0; i < pool.length; i++) {
      const p = pickBlitz(prompts, cat, seen, dayNumber(), random);
      assert.ok(p.cat === cat && !seen.includes(p.id), `blitz: ${p.id} came up twice`);
      seen = rememberBlitz(seen, p.id);
    }
    // When all have come up, one of those that did longest ago is next.
    const again = pickBlitz(prompts, cat, seen, dayNumber(), random);
    assert.ok(seen.indexOf(again.id) <= seen.length / 2, `blitz: ${again.id} came back too soon`);
  }
  for (const p of prompts.filter((x) => x.blitz)) {
    assert.ok(!p.retired && !['map', 'picture'].includes(p.cat), `${p.id}: not a Blitz question`);
    const known = [...answerGroups(atlas, compileRule(p.rule)).values()].filter((g) => g.e.fame >= 40).length;
    assert.ok(known >= 15, `${p.id}: only ${known} well-known answers for Blitz`);
  }
  const best = {};
  assert.ok(keepBest(best, 'cities', 300, 9, 8) && !keepBest(best, 'cities', 300, 20, 9) && !keepBest(best, 'us', 0, 0, 9) && keepBest(best, 'cities', 310, 5, 9));
  assert.deepEqual(best, { cities: [310, 5, 9] });
  const link = { id: 'c-cont-AF', points: 640, answers: 17 };
  assert.deepEqual(decodeBlitz(encodeBlitz(link), (id) => id === 'c-cont-AF'), link);
  const fromLink = (c) => decodeBlitz(new URLSearchParams(`b=${encodeBlitz(c)}`).get('b'), (id) => id === 'c-cont-AF');
  for (const name of ['Map Max', 'נועה', 'Wandering Trailblazer 95', "O'Neil"]) assert.deepEqual(fromLink({ ...link, name }), { ...link, name });
  for (const name of ['fuckface', '<b>x</b>', 'x'.repeat(40)]) assert.deepEqual(fromLink({ ...link, name }), link, `${name} is left out`);
  for (const bad of ['', 'c-cont-AF', 'c-cont-AF~x~1', 'nope~5~1', 'c-cont-AF~5~1~a~b', '<b>~1~1']) assert.equal(decodeBlitz(bad, (id) => id === 'c-cont-AF'), null, bad);
  // Two devices: the better score of each topic, whichever way round.
  const a = mergeProgress({ blitz: { cities: [310, 5, 9], us: [100, 4, 2] } }, null, '00000000-aaaa').state;
  const b = mergeProgress({ blitz: { cities: [290, 12, 10], history: [50, 1, 3] } }, a, '00000000-bbbb').state;
  assert.deepEqual(b.blitz, { cities: [310, 5, 9], us: [100, 4, 2], history: [50, 1, 3] });
}

// Lost empires: the shapes and maps (tools/build-empires.py).
{
  const { years, states } = read('empires.json');
  const former = new Set(read('history.json').states.rows.map((r) => r[0]));
  const today = new Set(read('countries.json').map((c) => c.a2));
  const maps = Object.fromEntries(years.map((y) => [y, read(`empires/${y}.json`)]));
  const packs = {};
  const path = /^(M-?[\d.]+ -?[\d.]+l[-\d. ]+z)+$/;
  assert.ok(states.length > 300 && new Set(states.map((s) => s.n)).size === states.length);
  for (const s of states) {
    assert.ok(former.has(s.n), `${s.n}: not a former state of the game`);
    assert.ok(s.p != null || s.t, `${s.n}: no way to ask for it`);
    if (s.p != null) {
      const o = (packs[s.p] ||= read(`empires/shapes-${s.p}.json`))[s.n];
      assert.ok(o && Math.max(o[0], o[1]) === 1000 && path.test(o[2]) && Number.isInteger(s.y), `${s.n}: bad outline`);
    }
    for (const [y, ids, view] of s.t || []) {
      assert.ok(ids.length && ids.every((i) => maps[y]?.shapes[i]) && (!view || VIEWS[view]), `${s.n}: bad map of ${y}`);
    }
    for (const x of s.a || []) assert.ok(former.has(x), `${s.n}: also ${x}?`);
    for (const c of [...(s.ok || []), ...(s.nr || [])]) assert.ok(today.has(c), `${s.n}: ${c}?`);
  }
  for (const y of years) {
    const m = maps[y];
    assert.equal(m.year, y);
    assert.equal(new Set(m.shapes.map((s) => s[0])).size, m.shapes.length, `${y}: a name twice`);
    for (const [name, colour, box, d] of m.shapes) {
      assert.ok(colour >= 0 && colour < 6 && box.length === 4 && box[2] > box[0] && box[3] > box[1] && path.test(d), `${y}: ${name}`);
      assert.ok(y < 1948 || !/palestin/i.test(name), `${y}: ${name}`);
      assert.ok(/^[\u0000-\u024f\u02bb\u1e00-\u1eff\u2010-\u201d]+$/.test(name), `${y}: ${name} isn't in English`);
    }
  }
  // A few that must be there, and where they lie.
  const on = (n, y) => states.find((s) => s.n === n).t.find((t) => t[0] === y)[1].map((i) => maps[y].shapes[i][0]);
  assert.ok(on('Mongol Empire', 1279).includes('Mongol Empire') && on('British Empire', 1914).includes('British Raj') && on('Delhi Sultanate', 1346).length === 1);
  console.log(`lost empires: ${states.length} states, ${Object.keys(packs).length} outline files, ${years.length} maps`);
}

// The Lost empires rounds: the daily, Free roam, and what counts as an answer.
{
  const { EMPIRE_FROM, EMPIRES_PER_DAY, empireRounds, empireDailyIds, empireDayNumber, randomEmpires, stateKey, matchEmpire, wayToEmpire } = await import('../js/empires.js');
  const { states } = read('empires.json');
  const rounds = new Map(empireRounds(states).map((p) => [p.id, p]));
  assert.ok(states.every((s) => s.c.length === 2 && Math.abs(s.c[0]) <= 180 && Math.abs(s.c[1]) <= 90 && s.s.length === 2 && s.s[0] < s.s[1]), 'a middle and its years');
  // Released days stay as they were played. If a rebuild of the list changes these, put its order back.
  assert.deepEqual(empireDailyIds(states, 8), ['x-confederatestatesofamerica-o', 'x-seleucidempire--218', 'x-vijayanagaraempire-o', 'x-liaodynasty-1000', 'x-ghuridempire-o', 'x-principalityoftransylvania-1648', 'x-kingdomofcroatia-o']);
  assert.deepEqual([empireDailyIds(states, EMPIRE_FROM - 1), empireDayNumber(EMPIRE_FROM)], [[], 1]);
  const last = new Map();
  let gap = Infinity;
  for (let day = EMPIRE_FROM; day < EMPIRE_FROM + 400; day++) {
    const ids = empireDailyIds(states, day);
    assert.ok(ids.length === EMPIRES_PER_DAY && ids.every((id) => rounds.has(id)), `day ${day}: ${ids.filter((id) => !rounds.has(id))}`);
    const maps = ids.filter((id) => rounds.get(id).find).length;
    assert.ok(maps >= 2 && maps <= 5, `day ${day}: ${maps} maps`);
    const at = ids.map((id) => states.findIndex((s) => key(s.n) === stateKey(id)));
    assert.ok(at.every((x, i) => !i || x > at[i - 1]), `day ${day}: not from easy to hard`);
    for (const id of ids) {
      const k = stateKey(id);
      if (last.has(k)) gap = Math.min(gap, day - last.get(k));
      last.set(k, day);
    }
  }
  assert.ok(gap >= 40, `a state comes back after ${gap} days`);
  // Free roam: no state twice until its level has run out.
  const seen = [];
  const random = rng(5);
  for (let i = 0; i < 40; i++) {
    const ids = randomEmpires(states, seen, random);
    assert.ok(new Set(ids).size === EMPIRES_PER_DAY && ids.every((id) => rounds.has(id) && !seen.includes(stateKey(id))));
    seen.push(...ids.map(stateKey));
  }
  // Every state goes by its own name; the famous ones also by what people call them.
  const ask = (name) => [...rounds.values()].find((p) => p.empire.n === name);
  const says = (name, guess) => { const p = ask(name); return matchEmpire(atlas, p, compileRule(p.rule), guess); };
  for (const s of states) assert.equal(says(s.n, s.n).status, 'correct', s.n);
  for (const [name, list] of Object.entries({
    'Ottoman Empire': 'ottomans|the ottomans|otoman empire', 'Mughal Empire': 'mughal|mughals|mughal dynasty', 'Qing dynasty': 'qing|qing china',
    'Confederate States of America': 'confederates|the confederacy|csa', 'Roman Empire': 'rome|the romans', 'Mongol Empire': 'mongols',
    'Achaemenid Empire': 'persia|persian empire|achaemenids', 'Sasanian Empire': 'sassanids|persia', 'Old Kingdom of Egypt': 'egypt|ancient egypt|old kingdom',
    'Second Bulgarian Empire': 'bulgaria|bulgarian empire', 'Principality of Moldavia': 'moldavia', 'Kingdom of Jerusalem': 'crusader states', Prussia: 'kingdom of prussia|prussians',
    'Mamluk Sultanate of Egypt': 'mamluks', 'Swedish Empire': 'sweden', 'Maya civilization': 'mayans|maya', 'Seljuk Empire': 'seljuks', 'Soviet Union': 'ussr|soviet russia',
  })) for (const g of list.split('|')) assert.equal(says(name, g).status, 'correct', `${name}: ${g}`);
  // Right place, other name; and another state, with the way from it.
  assert.deepEqual(['germany', 'east germany', 'vietnam'].map((g, i) => says(['East Germany', 'West Germany', 'South Vietnam'][i], g).status), ['near', 'wrong', 'near']);
  assert.equal(says('Mongol Empire', 'mongolia').status, 'near');
  assert.equal(says('Roman Republic', 'roman empire').status, 'wrong');
  assert.equal(says('Mongol Empire', 'qwertyuiop').status, 'unknown');
  const p = ask('Confederate States of America');
  const way = wayToEmpire(atlas, states, p, says(p.empire.n, 'mongol empire').e);
  assert.ok(way.dir === 6 && way.km > 10000 && !way.here);
  // They reach every device, and a friend.
  const { encodeChallenge, decodeChallenge } = await import('../js/challenge.js');
  const ids = empireDailyIds(states, 9);
  const c = decodeChallenge(encodeChallenge({ name: 'Bold Nomad 81', day: 9, mode: 'edaily', ids, results: ids.map((_, i) => ({ points: i ? 80 : 0, answer: i ? 'Prussia' : null, tier: i ? 'found' : 'lost' })) }), new Set(rounds.keys()));
  assert.deepEqual([c?.mode, c?.ids], ['edaily', ids]);
  const mine = { edaily: { 8: { ids, idx: 7, results: [] } }, estats: { played: 1, scores: { 8: 510 }, maxStreak: 1 } };
  const both = mergeProgress(mine, null, 'a').state;
  assert.equal(both.estats?.scores?.[8], 510);
  console.log(`lost empires rounds: ${rounds.size}, a state comes back after ${gap} days or more`);
}

// "Head 900 km east" counts from the middle of what is drawn, not of an empire's far-off colonies.
{
  const { empireRounds, wayToEmpire } = await import('../js/empires.js');
  const { states } = read('empires.json');
  const way = (from, to) => wayToEmpire(atlas, states, empireRounds(states).find((p) => p.empire.n === to), from);
  const past = (name) => ({ kind: 'pastcountry', name });
  const [france, ethiopia] = ['FR', 'ET'].map((c) => atlas.countryBy2.get(c));
  for (const [from, to, most] of [[france, 'German Empire', 1000], [ethiopia, 'Italian East Africa', 500], [france, 'British Empire', 900], [past('Spanish Empire'), 'Inca Empire', 1800], [past('Portuguese Empire'), 'German Empire', 2600]]) {
    const { km } = way(from, to);
    assert.ok(km < most, `${from.name} to ${to}: ${Math.round(km)} km`);
  }
}

// Every outline to name has a map beside it of where in the world that is: the
// country picked out on plain land. All the land is one path, so no border shows.
{
  const { empireRounds } = await import('../js/empires.js');
  const { loadWorld, worldData, locatorHtml } = await import('../js/where.js');
  const { loadRound, pastLocatorHtml } = await import('../js/pastmaps.js');
  const { project } = await import('../js/geo.js');
  const online = globalThis.fetch;
  globalThis.fetch = async (url) => ({ ok: true, json: async () => read(String(url).split('/data/')[1].split('?')[0]) });
  await loadWorld('/data/world.json');
  const world = worldData();
  // The highlight is in view, and near where it should be.
  const placed = (svg, name, [x, y], slack) => {
    assert.equal(svg.split('class="loc-land"').length - 1, 1, `${name}: borders on its map`);
    assert.ok(/class="loc-hit" d="M/.test(svg) && !/NaN|undefined/.test(svg), `${name}: not on its map`);
    const [vx, vy, vw, vh] = /data-zoom="([^"]+)"/.exec(svg)[1].split(' ').map(Number);
    const [cx, cy] = /class="loc-ping" cx="([^"]+)" cy="([^"]+)"/.exec(svg).slice(1).map(Number);
    assert.ok(cx > vx && cx < vx + vw && cy > vy && cy < vy + vh, `${name}: out of view`);
    assert.ok(Math.hypot(cx - x, cy - y) <= slack, `${name}: ${Math.round(Math.hypot(cx - x, cy - y))} off`);
  };
  for (const ratio of [1.2, 2]) {
    for (const a2 of read('outlines.json').codes) {
      const b = world.boxes[a2];
      placed(locatorHtml(a2, { ratio }), a2, [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], 0.1);
    }
  }
  const outlines = empireRounds(read('empires.json').states).filter((p) => p.shape);
  assert.ok(outlines.length > 250, `${outlines.length} past outlines`);
  for (const p of outlines) {
    await loadRound(p);
    const svg = pastLocatorHtml(p, { ratio: 1.2 });
    placed(svg, p.empire.n, project(...p.empire.c), Number(/class="loc-ping"[^>]* r="([^"]+)"/.exec(svg)[1]) + 1);
  }
  globalThis.fetch = online;
  console.log(`place maps: ${read('outlines.json').codes.length} countries and ${outlines.length} past states`);
}

// Former states: by their names of today where that is what is meant, and only there.
if (hasHistory) {
  for (const [id, guess, expected, name] of [
    ['h-lost-1900s', 'Republic Of China', 'correct', 'Republic of China'], ['h-lost-any', 'Dai Nam', 'correct', 'Nguyen dynasty'],
    ['h-lost-any', 'State of Chu', 'correct', 'Chu'], ['h-lost-any', 'Kingdom of Man', 'correct', 'Kingdom of the Isles'],
    ['h-lost-any', 'Middle Kingdom', 'correct', 'Middle Kingdom of Egypt'], ['h-lost-any', 'Colla', 'correct', 'Aymara Kingdoms'],
    ['h-empire-any', 'Cordaba Caliphate', 'correct', 'Caliphate of Córdoba'], ['h-empire-any', 'Ak Konyunlu', 'correct', 'Aq Qoyunlu'],
    ['h-empire-any', 'Selecud', 'correct', 'Seleucid Empire'], ['h-empire-any', 'Gokturk', 'correct', 'First Turkic Khaganate'],
    ['h-lost-AS-medieval', 'Yamato', 'correct', 'Yamato Kingship'], ['h-lost-AS-medieval', 'Japan', 'correct', 'Japan'],
    // Today's country is the kingdom of then on a question about the Middle Ages or antiquity...
    ['h-lost-medieval', 'Poland', 'correct', 'Kingdom of Poland'], ['h-lost-medieval', 'Lithuania', 'correct', 'Grand Duchy of Lithuania'],
    ['h-lost-medieval', 'Egypt', 'correct', 'Mamluk Sultanate of Egypt'], ['h-lost-medieval', 'Denmark', 'correct', 'Denmark'],
    ['h-lost-ancient', 'Greece', 'correct', 'Ancient Greece'], ['h-lost-ancient', 'Egypt', 'correct', 'Ancient Egypt'],
    // ...but not where there was none, nor a later state by its own name.
    ['h-lost-medieval', 'Brazil', 'wrong'], ['h-lost-medieval', 'Australia', 'wrong'], ['h-lost-medieval', 'Rhodesia', 'wrong'],
    ['h-lost-medieval', 'Empire of Japan', 'wrong'], ['h-lost-medieval', 'Kingdom of Bavaria', 'wrong'],
    ['h-lost-medieval', 'Kingdom of Great Britain', 'wrong', 'Kingdom of Great Britain'], ['h-lost-ancient', 'Poland', 'wrong'],
    // A country of today isn't one that is gone, however its name is put.
    ['h-lost-any', 'Poland', 'wrong'], ['h-lost-any', 'Republic of Korea', 'wrong'], ['h-lost-any', 'Kingdom of Denmark', 'wrong'],
    ['h-lost-any', 'State of Israel', 'wrong'], ['h-lost-any', 'Taiwan', 'wrong'], ['h-lost-any', 'Norway', 'wrong'],
  ]) check(id, guess, expected, name);
  // Kingdoms of then that are countries still: as likely an answer as the others, not a rare find.
  const rule = compileRule(byId.get('h-lost-medieval').rule);
  for (const [name, most] of [['Denmark', 60], ['Sweden', 60], ['Japan', 60], ['Monaco', 100]]) {
    const got = scoreAnswer(atlas, rule, matchGuess(atlas, rule, name).e).points;
    assert.ok(got <= most && got >= 25, `${name} as a medieval kingdom: ${got} points`);
  }
  const { FAMOUS_STATES } = await import('./famous-states.mjs');
  const names = new Set(read('history.json').states.rows.map((r) => r[0]));
  const { EVERYDAY_STATES, STATE_NAMES } = await import('./i18n/state-names.mjs');
  assert.deepEqual([...[...FAMOUS_STATES.values()].map((s) => s.name), ...Object.keys(EVERYDAY_STATES), ...Object.keys(STATE_NAMES)].filter((n) => !names.has(n)), [], 'former states not in the data');
  console.log(`former states: ${names.size}, ${FAMOUS_STATES.size} of them added by hand`);
}

// An entry given twice in a hand-made table: the later one would win, silently.
{
  const { doubleKeys } = await import('./double-keys.mjs');
  assert.deepEqual(doubleKeys("const a = { b: 1, c: { b: 2, d: /[/]b: {/ }, 'b': 3 }; if (x) { y: 1 } // b: 1"), ['b (lines 1 and 1)']);
  const twice = ['tools', 'tools/i18n', 'tools/i18n/prompts', 'js'].flatMap((dir) => fs.readdirSync(path.join(root, dir)).filter((f) => /\.m?js$/.test(f))
    .flatMap((f) => doubleKeys(fs.readFileSync(path.join(root, dir, f), 'utf8')).map((k) => `${f}: ${k}`)));
  assert.deepEqual(twice, [], 'entries given twice');
  const { MORE_EVENTS, MORE_EVENT_LINES } = await import('./famous-events.mjs');
  assert.equal(Object.keys(MORE_EVENTS).length, MORE_EVENT_LINES, 'famous events given twice');
  const { rows } = read('events.json');
  const names = new Set(rows.map((r) => r[0]));
  assert.deepEqual(Object.values(MORE_EVENTS).map((e) => e.name).filter((n) => !names.has(n)), [], 'famous events not in the data');
  const { EVENT_NAMES, EVERYDAY_NAMES } = await import('./i18n/event-names.mjs');
  assert.deepEqual([...Object.keys(EVENT_NAMES), ...Object.keys(EVERYDAY_NAMES)].filter((n) => !names.has(n)), [], 'translated events not in the data');
  console.log(`hand-made tables: nothing twice, ${MORE_EVENT_LINES} famous events in the data`);
}

// Timing of a heavy prompt.
const t1 = Date.now();
const big = compileRule(byId.get('ci-any').rule);
const m = matchGuess(atlas, big, 'Springfeild');
scoreAnswer(atlas, big, m.e);
summarize(atlas, big);
console.log(`heavy prompt match+score+summary: ${Date.now() - t1} ms (${m.status} ${m.e?.name})`);

if (failures) {
  console.log(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log('all checks passed');
