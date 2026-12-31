// Geolinn engine: the atlas (every place the game knows), prompt rules,
// answer matching and rarity scoring. Pure functions, shared by the browser
// game and the Node build/test scripts.

import {
  key, AS_TYPED, saysNoEvent, numbersOf, nationOf, nationWords, battlePlace, battlePlaceKeys, looseKey, bothKeys, isLatinName, letters, normalize, editDistance, typoAllowance, answerTypoAllowance, slipCost, rewordings, namedInYear, skeleton, surnamesOf, closeNames, eventShortKeys,
  rulerKey, numberedKeys, firstNameKey, siteKey, consonants, rng, hash, shuffle,
  compassOf,
} from './text.js';
import { tierFor, isTrap, TIER_BY_ID } from './tiers.js';
import { columnsOf } from './columns.js';

export const CONTINENTS = {
  EU: 'Europe', AS: 'Asia', AF: 'Africa', NA: 'North America', SA: 'South America', OC: 'Oceania', AN: 'Antarctica',
};

export const CATEGORIES = {
  countries: { label: 'Countries' },
  cities: { label: 'Cities' },
  us: { label: 'USA' },
  nature: { label: 'Nature' },
  history: { label: 'History' },
  map: { label: 'Map' },
  picture: { label: 'Pictures' },
  outline: { label: 'Outlines' }, // the Outline daily's only: not a Free roam topic
  empire: { label: 'Lost empires' }, // the Lost empires rounds (js/empires.js): not a topic either
};

/**
 * Tap-the-map prompts (category `map`) are answered by tapping a country.
 * Each is a version of a typed prompt (`of`), from a geography or history
 * family (`base`); its family is the typed family's name with `m-` in front.
 * From MAP_FROM, the main daily and the History daily each have one.
 */
export const MAP_FROM = 7; // Monday, 21 December 2026

/**
 * Picture prompts (category `picture`) show a flag or a country's outline in
 * place of its name: "Name a city in the country with this flag". From
 * PICTURE_FROM the main daily's second nature slot is one: a flag on odd days,
 * an outline on even ones.
 */
export const PICTURE_FROM = 9; // Wednesday, 23 December 2026

/**
 * The summit: from SUMMIT_FROM, each daily's last question is its hardest
 * (the one whose best-known answer is least famous) and counts double.
 */
export const SUMMIT_FROM = 9; // Wednesday, 23 December 2026

/**
 * The Outline daily: seven countries a day to name from their outline, the
 * same for everyone. `codes` is data/outlines.json. Countries come round in
 * shuffled passes, so none repeats until every one has been shown.
 */
export const OUTLINE_FROM = 7; // Monday, 21 December 2026
export const OUTLINES_PER_DAY = 7;
const ANY_COUNTRY = { kinds: ['country', 'territory'] };
/**
 * A guess in the Outline daily, where only countries make sense. A misspelled
 * country that isn't the answer is read as that country ("Not San Marino")
 * instead of being called unknown.
 */
export function matchOutline(atlas, rule, guess) {
  const m = matchGuess(atlas, rule, guess);
  if (m.status !== 'unknown') return m;
  const other = matchGuess(atlas, compileRule(ANY_COUNTRY), guess);
  return other.status === 'correct' ? { ...other, status: 'wrong' } : closestLand(atlas, rule, guess) || m;
}

/**
 * How far one place is from another (km between their middles) and which way:
 * `bearing` in degrees clockwise from north, as the line between them runs on
 * a map, and `dir` the nearest of the eight compass points (0 north,
 * 1 north-east ... 7 north-west).
 */
export function wayTo(from, to) {
  const rad = Math.PI / 180;
  const [a, b] = [from.lat * rad, to.lat * rad];
  let d = (to.lon - from.lon) * rad;
  if (Math.abs(d) > Math.PI) d -= Math.sign(d) * 2 * Math.PI; // the short way round
  const h = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(d / 2) ** 2;
  const up = (x) => Math.log(Math.tan(Math.PI / 4 + x / 2)); // height on a Mercator map
  const bearing = (Math.atan2(d, up(b) - up(a)) / rad + 360) % 360;
  return { km: 12742 * Math.asin(Math.sqrt(h)), bearing, dir: Math.round(bearing / 45) % 8 };
}

export function outlineDailyCodes(codes, day) {
  if (day < OUTLINE_FROM || !codes?.length) return [];
  const sorted = [...codes].sort();
  const pass = (k) => shuffle(sorted, rng(hash(`geolinn:outline:${k}`)));
  const start = (day - OUTLINE_FROM) * OUTLINES_PER_DAY;
  const out = [];
  for (let i = start; out.length < OUTLINES_PER_DAY && i < start + sorted.length; i++) {
    const code = pass(Math.floor(i / sorted.length))[i % sorted.length];
    if (!out.includes(code)) out.push(code);
  }
  return out;
}
const ease = (p) => p.best ?? p.top ?? 100;
function summitLast(list, day) {
  if (day < SUMMIT_FROM || list.length < 2) return list;
  let hardest = 0;
  list.forEach((p, i) => { if (ease(p) < ease(list[hardest])) hardest = i; });
  return [...list.slice(0, hardest), ...list.slice(hardest + 1), list[hardest]];
}
/** The typed family a family stands for: a map family counts as its typed one. */
const baseFamily = (name) => (name.startsWith('m-') ? name.slice(2) : name);

const KIND_LABELS = {
  country: 'country', territory: 'territory', state: 'US state', city: 'city', river: 'river', lake: 'lake',
  mountain: 'mountain', range: 'mountain range', island: 'island', desert: 'desert', waterfall: 'waterfall',
  sea: 'sea', bay: 'gulf or bay', strait: 'strait', ocean: 'ocean', peninsula: 'peninsula', plateau: 'plateau',
  region: 'region', continent: 'continent',
  person: 'person', pastcountry: 'former country', site: 'historic site',
  battle: 'battle', war: 'war', event: 'historical event', typed: 'accepted after a player’s claim',
};

/**
 * Per kind: below `knee`, every `lo` points of fame make a place 10x more
 * likely to be named; above it, every `hi` points do. Famous places are all
 * named often (Paris beats Marseille, but not by 60x), while thousands of
 * small towns are each named almost never.
 */
const SCALES = {
  city: { knee: 55, lo: 10, hi: 28 },
  country: { knee: Infinity, lo: 22, hi: 22 },
  territory: { knee: Infinity, lo: 22, hi: 22 },
  state: { knee: 60, lo: 30, hi: 75 },
  // History fame comes from how many Wikipedias cover each entry (see tools/build-history.mjs).
  person: { knee: Infinity, lo: 14, hi: 14 },
  pastcountry: { knee: Infinity, lo: 16, hi: 16 },
  site: { knee: Infinity, lo: 16, hi: 16 },
  battle: { knee: Infinity, lo: 16, hi: 16 },
  war: { knee: Infinity, lo: 16, hi: 16 },
  event: { knee: Infinity, lo: 16, hi: 16 },
};
const PHYSICAL = { knee: 60, lo: 18, hi: 45 };
/** Typos are only forgiven when they point at a reasonably well-known place. */
const FUZZY_MIN_FAME = 25;
/** ...or at a less-known one that answers the prompt. */
const ANSWER_FUZZY_MIN_FAME = 12;
// Natural places: 25 Wikipedias (Ko Tao, Shaver Lake) make a fame of 8.
const NATURE_FUZZY_MIN_FAME = 6;
const NATURE = new Set(['river', 'lake', 'mountain', 'range', 'island', 'desert', 'peninsula', 'waterfall', 'plateau', 'sea', 'bay', 'strait', 'ocean']);
const answerFuzzyFame = (e) => (NATURE.has(e.kind) ? NATURE_FUZZY_MIN_FAME : ANSWER_FUZZY_MIN_FAME);

const NO_TAGS = Object.freeze([]);
// Kinds whose namesakes are different things with their own names in other languages.
const NO_NAMESAKES = new Set(['country', 'state', 'person', 'pastcountry', 'site', 'battle', 'war', 'event']);

export const weightOf = (fame, kind = 'city') => {
  const { knee, lo, hi } = SCALES[kind] ?? PHYSICAL;
  return Math.pow(10, fame <= knee ? fame / lo : knee / lo + (fame - knee) / hi);
};

/** Continents of a city, splitting transcontinental countries by location. */
export function cityContinents(countryConts, cc, lat, lon) {
  if (cc === 'RU') return lon < 60 ? ['EU'] : ['AS'];
  if (cc === 'TR') return lat > 40.6 && lon < 29.2 ? ['EU', 'AS'] : ['AS'];
  if (cc === 'KZ') return lon < 51.5 ? ['EU', 'AS'] : ['AS'];
  if (cc === 'EG') return lon > 32.6 && lat < 31.4 ? ['AF', 'AS'] : ['AF'];
  return countryConts.get(cc) || [];
}

const SPELLING_KEYS = ['start', 'firstWord', 'end', 'words', 'minWords', 'maxLetters', 'minLetters', 'sameFirstLast', 'contains', 'lacks', 'double'];
/** Does a prompt's rule test the English spelling of its answers ("starts with M")? */
export const spellsEnglish = (rule) => SPELLING_KEYS.some((k) => rule?.where?.[k] != null);

// ------------------------------------------------------------------ atlas
//
// The atlas is made of parts, one per data file, so that a game can start with
// the countries and states and slot the rest in as it arrives. A name is looked
// up in every part, in this order, which settles ties between namesakes.
const PART_ORDER = ['base', 'cities', 'physical', 'history', 'events'];
const PAUSE = 64; // entries between two pauses of a long job

/** "shipwreck-" is a ship few would name as a wreck, "ancient-" a site few think of as ancient: minor roles, as people have. */
function minorTags(e) {
  if (!e.tags.some((t) => t.endsWith('-'))) return e;
  e.minor = e.tags.filter((t) => t.endsWith('-')).map((t) => t.slice(0, -1));
  e.tags = e.tags.map((t) => t.replace(/-$/, ''));
  return e;
}

const newPart = (file) => ({ file, entities: [], byKind: new Map(), index: new Map(), loose: new Map(), surnames: new Map(), typos: null });

/** What a name table holds under a key, as a list. A lone { e, label } is stored bare, which saves a lot of memory. */
const hitsIn = (table, k) => {
  const v = table.get(k);
  return !v ? [] : Array.isArray(v) ? v : [v];
};
function put(table, k, hit) {
  const was = table.get(k);
  if (!was) table.set(k, hit);
  else if (Array.isArray(was)) was.push(hit);
  else table.set(k, [was, hit]);
}

/** One lookup over the same table of every part: get(key) gives a list, or undefined. */
const across = (parts, name) => ({
  get(k) {
    let out;
    for (const p of parts) {
      const v = p[name].get(k);
      if (v) out = out ? out.concat(v) : Array.isArray(v) ? v : [v];
    }
    return out;
  },
  get size() {
    return parts.reduce((n, p) => n + p[name].size, 0);
  },
});

const list = (v, by = ' ') => (v ? v.split(by) : []);

/** The rows of each data file as entities. `add` takes one with the group and row its local names are kept under. */
const READERS = {
  * base(atlas, { countries, states }, add) {
    for (const c of countries) {
      const e = {
        kind: c.kind, name: c.name, aliases: c.aliases, fame: c.fame, a2: c.a2, a3: c.a3, conts: c.continents,
        ccs: [c.a2], subregion: c.subregion, alsoIn: c.alsoIn, borders: c.borders, landlocked: c.landlocked, languages: c.languages,
        currencies: c.currencies, capital: c.capital, area: c.area, pop: c.pop, lat: c.lat, lon: c.lon, eu: c.eu, tags: NO_TAGS,
      };
      add(e, 'countries', c.a3);
      atlas.countryBy2.set(c.a2, e);
    }
    for (const s of states) {
      const e = {
        kind: 'state', name: s.name, aliases: s.aliases, fame: s.fame, code: s.code, borders: s.borders, flags: s.flags,
        region: s.region, capital: s.capital, ccs: ['US'], conts: ['NA'],
      };
      add(e, 'states', s.code);
      atlas.stateByCode.set(s.code, e); // the entity, so a city's state shows in the player's language
    }
  },
  * cities(atlas, data, add) {
    const c = columnsOf(data);
    yield;
    const conts = new Map([...atlas.countryBy2].map(([a2, e]) => [a2, e.conts]));
    for (let i = 0; i < c.n; i++) {
      if (i % PAUSE === 0) yield;
      const cc = c.country[i];
      const lat = Number(c.lat[i]) / 100;
      const lon = Number(c.lon[i]) / 100;
      add({
        kind: 'city', name: c.name[i], aliases: list(c.aliases[i], '|'), cc, admin1: c.admin1[i], pop: Number(c.population[i]), lat, lon,
        fame: Number(c.fame[i]), flags: Number(c.flags[i]), ccs: [cc], conts: cityContinents(conts, cc, lat, lon), tags: NO_TAGS,
      }, 'cities', i);
    }
  },
  * physical(atlas, data, add) {
    const c = columnsOf(data);
    for (let i = 0; i < c.n; i++) {
      if (i % PAUSE === 0) yield;
      add({
        kind: c.type[i], name: c.name[i], aliases: list(c.aliases[i], '|'), fame: Number(c.fame[i]), elev: Number(c.elevation[i]),
        volcano: c.volcano[i] === '1', lat: c.lat[i] === '' ? null : Number(c.lat[i]) / 100, lon: c.lon[i] === '' ? null : Number(c.lon[i]) / 100,
        ccs: list(c.countries[i]), conts: list(c.continents[i]),
      }, 'physical', i);
    }
  },
  * history(atlas, { people, states, sites }, add) {
    let n = 0;
    for (const [i, [name, al, tags, born, died, fame, desc]] of people.rows.entries()) {
      if (n++ % PAUSE === 0) yield;
      // "pharaoh-" is a minor role: held, but not what the person is known for.
      const all = list(tags);
      const minor = all.filter((t) => t.endsWith('-')).map((t) => t.slice(0, -1));
      add({
        kind: 'person', name, aliases: list(al, '|'), tags: all.map((t) => t.replace(/-$/, '')),
        minor: minor.length ? minor : null, born, died, fame, desc, ccs: [], conts: [],
      }, 'people', i);
    }
    for (const [i, [name, al, tags, start, end, ccs, conts, fame, desc]] of states.rows.entries()) {
      if (n++ % PAUSE === 0) yield;
      add(minorTags({ kind: 'pastcountry', name, aliases: list(al, '|'), tags: list(tags), start, end, ccs: list(ccs), conts: list(conts), fame, desc }), 'pastcountries', i);
    }
    for (const [i, [name, al, tags, ccs, conts, fame, desc]] of sites.rows.entries()) {
      if (n++ % PAUSE === 0) yield;
      add(minorTags({ kind: 'site', name, aliases: list(al, '|'), tags: list(tags), ccs: list(ccs), conts: list(conts), fame, desc }), 'sites', i);
    }
  },
  // Battles, wars and other events (tools/build-events.mjs). `ccs` is where it
  // happened, by today's countries. Names after an empty one are second-hand: a
  // battle's place by another name ("Beijing" for the Battle of Beiping–Tianjin),
  // or a wrecked ship by a name that could be anything ("Dresden").
  * events(atlas, { rows }, add) {
    for (const [i, [name, al, kind, tags, start, end, ccs, conts, fame, desc]] of rows.entries()) {
      if (i % PAUSE === 0) yield;
      const [own, places] = al.split('||');
      const e = { kind, name, aliases: list(own, '|'), tags: list(tags), start, end, ccs: list(ccs), conts: list(conts), fame, desc };
      if (places) e.placeNames = places.split('|');
      add(minorTags(e), 'events', i);
    }
  },
};

/**
 * A place with no name of its own in the player's language takes its
 * namesake's: Burlington, Vermont is written as Burlington, North Carolina is.
 * Not when the namesake's name says more than the English one ("Toledo City").
 */
function* borrowNames(entities) {
  const words = (s) => normalize(s).split(' ').length;
  const donors = new Map();
  let n = 0;
  for (const e of entities) {
    if (n++ % PAUSE === 0) yield;
    if (!e.local || NO_NAMESAKES.has(e.kind) || words(e.local) !== words(e.name)) continue;
    const t = `${e.kind}:${key(e.name)}`;
    if (!donors.has(t) || donors.get(t).fame < e.fame) donors.set(t, e);
  }
  if (!donors.size) return;
  for (const e of entities) {
    if (n++ % PAUSE === 0) yield;
    if (e.localNames || NO_NAMESAKES.has(e.kind)) continue;
    const d = donors.get(`${e.kind}:${key(e.name)}`);
    if (d) {
      e.local = d.local;
      e.localNames = d.localNames;
    }
  }
}

/** File every name of a part's entities under its keys: exact, and loose (without generic words). */
function* indexPart(part, lang) {
  let n = 0;
  for (const e of part.entities) {
    if (n++ % PAUSE === 0) yield;
    const labels = e.aliases.length ? [e.name, ...e.aliases] : [e.name];
    const keys = labels.map((label) => bothKeys(label));
    e.k = keys[0][0];
    const seen = new Set();
    keys.forEach(([k], i) => {
      if (!k || seen.has(k)) return;
      seen.add(k);
      put(part.index, k, { e, label: labels[i] });
    });
    keys.forEach(([, lk], i) => {
      if (lk.length < 3 || seen.has(lk)) return;
      seen.add(lk);
      put(part.loose, lk, { e, label: labels[i] });
    });
    for (const label of e.placeNames || []) {
      const k = key(label);
      if (seen.has(k)) continue;
      seen.add(k);
      put(part.loose, k, { e, label, second: 1 });
    }
    // Names in the player's language, with that language's generic words.
    for (const label of e.localNames || []) {
      const [k, lk] = bothKeys(label, lang);
      if (k && !seen.has(k)) {
        seen.add(k);
        put(part.index, k, { e, label });
      }
      if (lk.length >= 3 && !seen.has(lk)) {
        seen.add(lk);
        put(part.loose, lk, { e, label });
      }
    }
  }
  // People are often named by surname alone ("Beethoven", "Curie").
  for (const e of part.byKind.get('person') || []) {
    if (n++ % PAUSE === 0) yield;
    // "Marcus Cicero": someone who goes by one name may have a full one too.
    const full = e.name.includes(' ') ? [] : e.aliases.filter((a) => a.includes(' ') && a.endsWith(e.name));
    for (const s of [e.name, ...full, ...(e.localNames || [])].flatMap(surnamesOf)) {
      const k = s.replaceAll(' ', '');
      if (!hitsIn(part.index, k).some((h) => h.e === e) && !hitsIn(part.surnames, k).some((h) => h.e === e)) put(part.surnames, k, { e, label: s });
    }
  }
}

/** A part's names well known enough to forgive a typo in, with their sound keys and which are main names. */
function* typoKeys(part) {
  const keys = [];
  const sks = [];
  const main = [];
  let n = 0;
  for (const [k, v] of part.index) {
    if (n++ % PAUSE === 0) yield;
    if (k.length < 4) continue;
    const hits = Array.isArray(v) ? v : [v];
    if (!hits.some((h) => h.e.fame >= FUZZY_MIN_FAME)) continue;
    keys.push(k);
    sks.push(skeleton(k));
    main.push(hits.some((h) => (h.label === h.e.name || h.label === h.e.local) && h.e.fame >= FUZZY_MIN_FAME) ? 1 : 0);
  }
  part.typos = { keys, sks, main: Uint8Array.from(main) };
}

/** Run a job made of steps to its end in one go, and return what it returns. */
function finish(steps) {
  let step;
  do step = steps.next(); while (!step.done);
  return step.value;
}

/** Give the cities that history prompts ask about (Olympic hosts, former capitals) their tags. */
function tagCities(atlas) {
  const part = atlas.parts.find((p) => p.file === 'cities');
  if (!part) return;
  for (const [name, cc, tags] of atlas.cityTags) {
    for (const h of hitsIn(part.index, key(name))) if (h.e.cc === cc && h.e.name === name) h.e.tags = tags.split(' ');
  }
}

/**
 * Turn a data file into a part of the atlas: one of cities, physical, history
 * and events. A generator, so that a phone can do it in short slices between
 * frames. The part can be looked things up in once `ready` says so; the last
 * steps only save time on the first misspelt guess.
 */
export function* atlasPart(atlas, file, data, { names = null, ready = () => {} } = {}) {
  const part = newPart(file);
  const add = (e, group, row) => {
    // Names in the player's language (lang/<code>-names-<file>.json), by code
    // for countries and states and by row for the rest.
    const local = names?.[group]?.[row];
    e.w = weightOf(e.fame, e.kind);
    if (local?.length) {
      // An empty first name means the English name is shown.
      e.local = local[0] || '';
      e.localNames = local.filter(Boolean);
    }
    part.entities.push(e);
    let kin = part.byKind.get(e.kind);
    if (!kin) part.byKind.set(e.kind, (kin = []));
    kin.push(e);
  };
  yield* READERS[file](atlas, data, add);
  if (names) yield* borrowNames(part.entities);
  yield* indexPart(part, atlas.lang);

  atlas.parts.push(part);
  atlas.parts.sort((a, b) => PART_ORDER.indexOf(a.file) - PART_ORDER.indexOf(b.file));
  for (const [kind, kin] of part.byKind) atlas.byKind.set(kind, kin);
  // Left out on purpose (massacres, genocides, attacks on civilians), by name.
  if (file === 'events') atlas.excluded = new Set((data.excluded || []).map(key));
  // The history file also tags countries and cities.
  if (file === 'history') {
    for (const e of atlas.countryBy2.values()) e.tags = data.countryTags?.[e.a3] || NO_TAGS;
    atlas.cityTags = data.cityTags || [];
  }
  if (file === 'history' || file === 'cities') tagCities(atlas);
  ready();
  yield* typoKeys(part);
}

/** An atlas with only the countries and US states, to which atlasPart() adds the rest. */
export function startAtlas({ countries, states, names = null, lang = null }) {
  const parts = [];
  const atlas = {
    lang, parts, byKind: new Map(), countryBy2: new Map(), stateByCode: new Map(), cityTags: [], excluded: null,
    index: across(parts, 'index'), loose: across(parts, 'loose'), surnames: across(parts, 'surnames'),
    get entities() {
      return parts.flatMap((p) => p.entities);
    },
  };
  finish(atlasPart(atlas, 'base', { countries, states }, { names }));
  return atlas;
}

/** The whole atlas at once, from every data file given. */
export function buildAtlas({ names = null, ...data }) {
  const atlas = startAtlas({ countries: data.countries, states: data.states, names, lang: data.lang || null });
  for (const file of PART_ORDER.slice(1)) if (data[file]) finish(atlasPart(atlas, file, data[file], { names }));
  return atlas;
}

// ------------------------------------------------------------------ rules

/** "Name a war": campaigns tagged "ownwar" count too, wars of their own like the Suez Crisis (tools/war-places.mjs). */
const asksWars = (rule) => rule.kinds.length === 1 && rule.kinds[0] === 'war';
/** The kinds of answer a rule takes, those that only count as well included. */
export const kindsOfRule = (rule) => (rule.also || asksWars(rule)
  ? [...new Set([...rule.kinds, ...(asksWars(rule) ? ['battle'] : []), ...(rule.also || []).map((x) => x.slice(0, x.indexOf('|')))])]
  : rule.kinds);
/** How much less often than its fame says an answer is given that only counts `also`, by its kind (their fames aren't on one scale). */
const ALSO_ROLE = { state: 1, region: 0.1, pastcountry: 0.012, other: 0.05 };

/**
 * Compile a prompt rule ({ kinds: [...], where: {...} }) into a test.
 * Entity tests look at facts; spelling tests look at the name the player used.
 * `also` lists, as "kind|key", what counts without fitting them: Virginia is no
 * country, but it was a British colony (tools/colonies.mjs).
 */
export function compileRule(rule) {
  const kinds = new Set(rule.kinds);
  const w = rule.where || {};
  const tests = [];
  const spell = [];
  if (w.country) tests.push((e) => e.ccs.includes(w.country));
  if (w.continent) tests.push((e) => e.conts.includes(w.continent));
  if (w.state) tests.push((e) => (e.kind === 'city' ? e.cc === 'US' && e.admin1 === w.state : e.code === w.state));
  if (w.capital) tests.push((e) => (e.flags & 1) !== 0);
  if (w.regionalCapital) tests.push((e) => (e.flags & 2) !== 0);
  if (w.stateCapital) tests.push((e) => (e.flags & 4) !== 0);
  if (w.minPop) tests.push((e) => e.pop >= w.minPop);
  if (w.maxPop) tests.push((e) => e.pop > 0 && e.pop < w.maxPop);
  if (w.minArea) tests.push((e) => e.area >= w.minArea);
  if (w.hemisphere === 'S') tests.push((e) => e.lat < 0);
  if (w.minLat != null) tests.push((e) => e.lat >= w.minLat);
  if (w.maxAbsLat != null) tests.push((e) => Math.abs(e.lat) <= w.maxAbsLat);
  if (w.landlocked != null) tests.push((e) => e.landlocked === w.landlocked);
  if (w.island) tests.push((e) => !e.landlocked && e.borders.length === 0);
  if (w.borders) tests.push((e) => e.borders.includes(w.borders));
  if (w.language) tests.push((e) => e.languages.includes(w.language));
  if (w.currency) tests.push((e) => w.currency.some((c) => e.currencies.includes(c)));
  if (w.subregion) tests.push((e) => e.subregion === w.subregion || e.alsoIn === w.subregion);
  if (w.in) {
    const set = new Set(w.in);
    tests.push((e) => set.has(e.a3 || e.code));
  }
  if (w.names) {
    const set = new Set(w.names.map(key));
    tests.push((e) => set.has(e.k));
  }
  if (w.eu) tests.push((e) => e.eu);
  if (w.flag) tests.push((e) => e.flags.includes(w.flag));
  if (w.noFlags) tests.push((e) => ![...w.noFlags].some((f) => e.flags.includes(f)));
  if (w.region) tests.push((e) => e.region === w.region);
  if (w.volcano) tests.push((e) => e.volcano);
  if (w.minElev) tests.push((e) => e.elev >= w.minElev);
  if (w.tag) tests.push((e) => e.tags?.includes(w.tag));
  if (w.anyTag) tests.push((e) => w.anyTag.some((t) => e.tags?.includes(t)));
  if (w.endFrom != null) tests.push((e) => e.end != null && e.end >= w.endFrom);
  if (w.endTo != null) tests.push((e) => e.end != null && e.end <= w.endTo);
  // A person's nationality, as their description gives it ("French painter",
  // "5th-century BCE Greek philosopher", "German-Swiss artist").
  if (w.nation) {
    const words = w.nation.map((n) => n.toLowerCase()).filter((n) => !n.includes(' '));
    const phrases = w.nation.map((n) => n.toLowerCase()).filter((n) => n.includes(' '));
    tests.push((e) => {
      const d = (e.desc || '').toLowerCase().split('(')[0];
      const ws = d.split(/[\s,\-–—]+/);
      return words.some((n) => ws.includes(n)) || phrases.some((n) => d.includes(n));
    });
  }
  if (w.bornFrom != null) tests.push((e) => e.born != null && e.born >= w.bornFrom);
  // Who died before 1500 was born before 1500, even if nobody knows when.
  if (w.bornTo != null) tests.push((e) => (e.born != null ? e.born <= w.bornTo : w.bornFrom == null && e.died != null && e.died <= w.bornTo));
  // An event's year is when it began (or, failing that, ended). An "event of the
  // 1800s" may have begun earlier, if at least half of it happened then: the
  // Industrial Revolution (1760-1840). Not a treaty, whose end is when it lapsed.
  const mostlyIn = kinds.has('event') && !w.tag && w.yearFrom != null;
  const lasted = (e) => e.end != null && e.end >= w.yearFrom && !e.tags?.includes('treaty')
    && Math.min(e.end, w.yearTo ?? e.end) - w.yearFrom + 1 >= (e.end - e.start + 1) / 2;
  if (w.yearFrom != null) tests.push((e) => (e.start ?? e.end) != null && ((e.start ?? e.end) >= w.yearFrom || (mostlyIn && lasted(e))));
  if (w.yearTo != null) tests.push((e) => (e.start ?? e.end) != null && (e.start ?? e.end) <= w.yearTo);
  if (w.start) spell.push((n) => letters(n).startsWith(w.start));
  if (w.firstWord) {
    const set = new Set(w.firstWord);
    spell.push((n) => set.has(normalize(n).split(' ')[0]));
  }
  if (w.end) spell.push((n) => letters(n).endsWith(w.end));
  if (w.words) spell.push((n) => normalize(n).split(' ').length === w.words);
  if (w.minWords) spell.push((n) => normalize(n).split(' ').length >= w.minWords);
  if (w.maxLetters) spell.push((n) => letters(n).length <= w.maxLetters);
  if (w.minLetters) spell.push((n) => letters(n).length >= w.minLetters);
  if (w.sameFirstLast) spell.push((n) => { const l = letters(n); return l.length > 1 && l[0] === l[l.length - 1]; });
  if (w.contains) spell.push((n) => letters(n).includes(w.contains));
  if (w.lacks) spell.push((n) => !letters(n).includes(w.lacks));
  if (w.double) spell.push((n) => /(.)\1/.test(letters(n)));
  // Tagged "never": known by name, but no question's answer (World War III hasn't happened).
  const wars = asksWars(rule);
  const kindOk = (e) => kinds.has(e.kind) || (wars && e.kind === 'battle' && e.tags?.includes('ownwar'));
  const fitsAsked = (e) => kindOk(e) && !e.tags?.includes('never') && (w.tag === 'shipwreck' || !e.tags?.includes('ship')) && tests.every((t) => t(e));
  const also = rule.also ? new Set(rule.also) : null;
  const entityOk = also ? (e) => fitsAsked(e) || also.has(`${e.kind}|${e.k ?? key(e.name)}`) : fitsAsked;
  const spellOk = (label) => spell.every((t) => t(label));
  // Spelling prompts ask about the English name, in every language: a name in
  // the player's language ("Alemania", "Кения") is judged by the English name.
  const spellOf = (e, label) => {
    if (label == null || !isLatinName(label)) return e.name;
    if (label !== e.name && e.localNames?.includes(label)) return e.name;
    return label;
  };
  // A shipwreck by the ship's bare name ("Dresden", "Arizona") answers only the
  // question about shipwrecks; one known only for its loss is no answer elsewhere.
  const shipName = (e, label) => e.placeNames && label !== e.name && !e.aliases.includes(label)
    && (e.placeNames.includes(label) || !normalize(label).includes(' '));
  const labelOk = (e, label) => e.kind !== 'event' || w.tag === 'shipwreck' || !e.tags?.includes('shipwreck') || !shipName(e, label);
  const often = (e) => (w.tag && e.minor?.includes(w.tag) ? e.w * MINOR_ROLE : e.w) * (also && !fitsAsked(e) ? ALSO_ROLE[e.kind] ?? ALSO_ROLE.other : 1) * (rule.boost?.[e.a3 ?? key(e.name)] ?? 1);
  return {
    kinds: [...kindsOfRule(rule)],
    // What the question asks for, without what only counts as well.
    asked: rule.kinds,
    keepKnownNames: rule.keepKnownNames,
    tag: w.tag || null,
    gem: rule.gem ? key(rule.gem) : null,
    // How often players would give an entity for this prompt; `boost` raises
    // answers players reach for more than their fame says (Norway for winter sports),
    // and `flat` keeps one answer from dwarfing the rest (tools/build-prompts.mjs).
    weight: rule.flat ? (e) => often(e) ** rule.flat : often,
    entityOk,
    spellOk,
    spellOf,
    labelOk,
    test: (e, label = e.name) => entityOk(e) && labelOk(e, label) && spellOk(spellOf(e, label)),
    // Whether a typed guess can be judged on spelling before knowing what it names.
    guessOk: (guess) => !spell.length || !isLatinName(guess) || spellOk(guess),
    bySpelling: spell.length > 0,
    // "Name an empire", where a country's name stands for its empire.
    empires: w.tag === 'empire',
    oldStates: kinds.has('pastcountry') && w.yearTo != null && w.yearTo < 1500,
    yearTo: w.yearTo,
    // "Name a revolution", where "Cuba" stands for the Cuban one.
    asks: ASKS[w.tag || w.anyTag?.[0]] || (rule.kinds.length === 1 && rule.kinds[0] === 'war' && !w.tag ? ['# war'] : null),
  };
}

/**
 * A compiled rule that also takes the answers accepted by hand after a
 * player's claim ("That should count!"), given as "kind|key" strings.
 */
export function withAccepted(rule, accepted) {
  if (!accepted?.size) return rule;
  const has = (e) => accepted.has(`${e.kind}|${e.k ?? key(e.name)}`);
  const list = [...accepted].map((x) => x.split('|'));
  const kinds = [...new Set([...rule.kinds, ...list.map(([kind]) => kind).filter((kind) => kind !== 'typed')])];
  return {
    ...rule,
    kinds,
    // Names the atlas has no entry for, accepted as typed.
    typed: new Set(list.filter(([kind]) => kind === 'typed').map(([, k]) => k)),
    entityOk: (e) => rule.entityOk(e) || has(e),
    test: (e, label) => rule.test(e, label) || has(e),
    // An accepted answer may not fit the spelling the prompt asks for.
    guessOk: () => true,
  };
}

// ---------------------------------------------------------------- matching

const VIA_RANK = { exact: 0, loose: 1, surname: 2, fuzzy: 3 };
/** A side role (Alexander the Great as pharaoh) is named about 20 times less. */
const MINOR_ROLE = 0.05;

// "Iraq War" is the one of 2003, though the better known Gulf War is called that too.
const OWN_NAME = 10;
// "James I", asked for a king of Scotland, is James I of Scotland, though James VI and I was one too.
const isRuler = (h) => h.e.kind === 'person' && h.e.name.startsWith(h.label) && /^(?:,| of )/.test(h.e.name.slice(h.label.length));
const rankOf = (h) => h.e.fame + ((EVENT_KINDS.has(h.e.kind) && h.label === h.e.name) || isRuler(h) ? OWN_NAME : 0);
function pickBest(hits) {
  return hits.slice().sort((a, b) => VIA_RANK[a.via] - VIA_RANK[b.via] || (a.second || 0) - (b.second || 0) || rankOf(b) - rankOf(a))[0];
}

// What a wrong guess is taken for is the thing of that name nearest to what was
// asked: on a question about states, "Delaware" is the state, not a town in Ohio.
const GROUPS = { country: 'land', territory: 'land', state: 'land', region: 'region', continent: 'region', city: 'town', pastcountry: 'past', site: 'past', battle: 'event', war: 'event', event: 'event', person: 'person' };
const groupOf = (kind) => GROUPS[kind] || 'nature';
/** By the group asked for: how much better known a namesake from another one has to be to come first. */
const FARTHER = {
  land: { land: 5, region: 20, town: 200, nature: 200, past: 210, event: 240, person: 260 },
  town: { land: 10, region: 10, nature: 20, past: 45, event: 60, person: 60 },
  nature: { nature: 5, region: 10, land: 15, town: 15, past: 35, event: 60, person: 60 },
  past: { past: 5, land: 15, region: 15, town: 15, nature: 20, event: 30, person: 40 },
  event: { event: 0, past: 10, land: 10, region: 10, town: 10, nature: 15, person: 10 },
  person: { past: 20, event: 25, land: 20, region: 20, town: 20, nature: 25 },
};
const PLACES = new Set(['land', 'region', 'town', 'nature']);
/** Someone who is only in the game to say who a wrong guess is (KNOWN_PEOPLE in tools/history-extras.mjs). */
const isKnown = ({ e }) => e.kind === 'person' && e.tags[0] === 'known';
function describeWrong(atlas, rule, guess, k, hits) {
  const asked = groupOf(rule.asked[0]);
  const words = (s) => normalize(s).split(' ').length;
  // "Cromwell", on a question about events, is Oliver and not a town in Connecticut.
  const named = asked === 'event' ? [...(atlas.surnames.get(k) || []), ...(atlas.index.get(k) || []).filter(isKnown)].map((h) => ({ ...h, via: 'surname' })) : [];
  // Its very name (a country's or region's other names are as good), a part of it, or an old or little-used one.
  const nameOf = (h) => {
    const typed = key(h.label);
    const names = [h.e.k, ...(h.e.local ? [key(h.e.local)] : [])];
    // "Brazilia" sounds like Brasília, so it is as good as its name.
    const own = h.via === 'surname' || names.some((n) => n === typed || skeleton(n) === skeleton(typed)) || ['land', 'region'].includes(groupOf(h.e.kind));
    return { own, part: own || names.some((n) => n.includes(typed)) };
  };
  const likely = [...hits, ...named].filter((h) => {
    if (rule.asked.includes(h.e.kind) || h.via === 'surname') return true;
    const { own, part } = nameOf(h);
    // A place was asked for: nobody means the inventor Richard Drew, or a pope called John.
    if (h.e.kind === 'person' && PLACES.has(asked)) return own && h.e.fame >= 80;
    if (own) return true;
    // Reno was once Lakes Crossing, but "Crossing" isn't Reno; nor is "Tango" Tanggu, by another spelling.
    return h.e.fame >= (part ? 40 : 60) && !(h.via === 'loose' && words(h.label) > words(guess));
  });
  const score = (h) => h.e.fame - (rule.asked.includes(h.e.kind) ? 0 : FARTHER[asked][groupOf(h.e.kind)] ?? 0)
    - (h.via === 'loose' ? 15 : 0) - (h.via === 'surname' ? 5 : 0) - (h.second ? 10 : 0)
    // "Kyiv" is the city before it is the cathedral there.
    - (h.e.kind === 'site' && h.label !== h.e.name ? 15 : 0)
    // "Brazilia", on a question about cities, is Brasília before it is Brazil in another language.
    - (asked !== 'land' && groupOf(h.e.kind) === 'land' && key(h.label) !== h.e.k ? 15 : 0)
    // "Victoria" is what goes by that name, not Hong Kong, whose capital was once called that.
    - (nameOf(h).own ? 0 : nameOf(h).part ? 10 : 40);
  const best = likely.sort((a, b) => score(b) - score(a))[0];
  // On a question about countries, "Columbia" is a slip on Colombia and not a city in
  // South Carolina: right or wrong, that is what it's read as.
  if (asked === 'land' && k.length >= 5 && groupOf(best?.e.kind) !== 'land' && !(groupOf(best?.e.kind) === 'region' && best.via === 'exact')) {
    const sk = skeleton(k);
    let found = null;
    for (const kind of rule.asked) {
      for (const e of atlas.byKind.get(kind) || []) {
        // Never one that would have been right: "Tunis" is the city, not a slip on Tunisia.
        if ((found && found.e.fame >= e.fame) || rule.test(e)) continue;
        const label = [e.name, ...e.aliases, ...(e.localNames || [])].find((n) => {
          const nk = key(n);
          return nk.length >= 5 && ((nk[0] === k[0] && editDistance(k, nk, 1) <= 1) || skeleton(nk) === sk);
        });
        if (label) found = { e, label, via: 'fuzzy' };
      }
    }
    if (found) return { status: 'wrong', ...found };
  }
  return best ? { status: 'wrong', ...best } : { status: 'unknown' };
}

const nationCache = new WeakMap();
/** The words of a name, each with the country it is of, if any: DZ for "Algerian" and "Algeria". */
function nationsIn(atlas, text) {
  let map = nationCache.get(atlas);
  if (!map) {
    map = new Map();
    for (const [cc, e] of atlas.countryBy2) for (const k of [e.name, ...e.aliases].map(key)) if (k.length > 3 && !map.has(k)) map.set(k, cc);
    nationCache.set(atlas, map);
  }
  return normalize(text).split(' ').map((word) => ({ word, cc: nationOf(word) || map.get(word) }));
}
/**
 * Two names that no slip can turn into each other, however few letters apart: a
 * number, a nation or a direction is never one. Apollo 13 isn't Apollo 11, "19
 * years war" the Eighty Years' War, "Algerian independence" the American, nor
 * Kenya's Texas's, and "מזרח גרמניה" (East Germany) isn't "מערב גרמניה" (West).
 */
function clash(atlas, guess, label, person = false) {
  const nums = numbersOf(guess);
  if (nums.length) {
    const its = numbersOf(label);
    // "Apollo 19" isn't the whole Apollo program either, nor "Victoria II" Victoria.
    // "Peter 1" may be the only Peter.
    const lacks = () => (person ? nums[0] > 1 : /(?:^|\s)\d{1,2}(?:st|nd|rd|th)?(?:\s|$)/i.test(guess.trim()));
    if (its.length ? !its.some((n) => nums.includes(n)) : lacks()) return true;
  }
  const way = compassOf(guess);
  if (way) {
    const its = compassOf(label);
    if (its && ![...way].some((x) => its.includes(x))) return true;
  }
  const said = nationsIn(atlas, guess).filter((x) => x.cc);
  if (!said.length) return false;
  const its = nationsIn(atlas, label);
  // "Dominica Republic": a nation in the guess may be a slip itself.
  const slip = (a, b) => editDistance(a, b, typoAllowance(a.length)) <= typoAllowance(a.length);
  return !said.some((x) => its.some((y) => (y.cc ? y.cc === x.cc : slip(x.word, y.word))));
}

/**
 * The keys closest to a typed key, by plain edits or by sound (a half step
 * dearer, so "misisipi" is 0.5 from "mississippi"). A key that is only an
 * alias ("Soedan" for Sudan) ranks a quarter step behind a main name, and in a
 * short guess forgives one slip only ("Sierra" isn't Seattle by some old
 * spelling). A slip of 2 or more must keep the first letter: people rarely get
 * that wrong. With `mainOnly`, aliases are skipped; `fit` says whether a key so
 * many slips away may be meant at all.
 */
function nearest(set, k, sk, max, { mainOnly = false, fit = null } = {}) {
  const { keys, sks, main } = set;
  let limit = max; // the most slips still worth looking at
  let best = Infinity;
  let found = [];
  const len = k.length;
  const slen = sk.length;
  for (let i = 0; i < keys.length; i++) {
    if (mainOnly && !main[i]) continue;
    const fk = keys[i];
    const fsk = sks[i];
    const cap = Math.floor(limit);
    let d = Math.abs(fk.length - len) <= cap ? editDistance(k, fk, cap) : cap + 1;
    if (d > 0.5) {
      if (sk === fsk) d = 0.5;
      else {
        const scap = Math.floor(limit - 0.5);
        if (scap >= 1 && Math.abs(fsk.length - slen) <= scap) d = Math.min(d, editDistance(sk, fsk, scap) + 0.5);
      }
    }
    if (d > limit) continue;
    if (d >= 2 && k[0] !== fk[0] && sk[0] !== fsk[0]) continue;
    if (d >= 2 && len < 8 && !main[i]) continue;
    const rank = d + (main[i] ? 0 : 0.25);
    if (rank > best || (fit && !fit(i, d))) continue;
    if (rank < best) {
      best = rank;
      limit = Math.min(limit, rank);
      found = [i];
    } else found.push(i);
  }
  return found.length ? { rank: best, idx: found } : null;
}

/**
 * The keys a longer guess is one slip too far from, when the slips are small
 * ones: the next key, another vowel, a doubled letter. "Fist qirld war" is the
 * First World War. Only the longest guesses may start with the wrong letter.
 */
function smallSlips({ keys, sks, main }, k, sk, lk, max, fit) {
  // "River" and the like don't make a name any longer.
  const len = lk ? Math.min(k.length, lk.length) : k.length;
  if (len < 8) return [];
  let best = Infinity;
  let found = [];
  for (let i = 0; i < keys.length; i++) {
    const fk = keys[i];
    if (Math.abs(fk.length - k.length) > max || (len < 10 && (fk[0] !== k[0] || !main[i]))) continue;
    if (editDistance(k, fk, max + 1) > max + 1) continue;
    // A longer name has room for more of them.
    const room = Math.min(max, 2.5, 0.23 * Math.min(len, fk.length));
    const cost = Math.min(slipCost(k, fk, max), slipCost(sk, sks[i], max) + 0.25);
    const rank = cost + (main[i] ? 0 : 0.25);
    if (cost > room || rank > best || !fit(i, cost, 0.23)) continue;
    if (rank < best) {
      best = rank;
      found = [i];
    } else found.push(i);
  }
  return found;
}

/** The atlas's well-known names closest to a typed key, whichever part they're in. */
function nearestNames(atlas, k, sk, max) {
  let best = Infinity;
  let names = new Set();
  for (const part of atlas.parts) {
    if (!part.typos) finish(typoKeys(part));
    const near = nearest(part.typos, k, sk, Math.min(max, best));
    if (!near || near.rank > best) continue;
    if (near.rank < best) names = new Set();
    best = near.rank;
    for (const i of near.idx) names.add(part.typos.keys[i]);
  }
  return [...names];
}

/** Every name of every answer to a rule, ready for typo matching. Cached per rule. */
const KNOWN_AS_TYPED = 60;
export const KNOWN_BY_NAME = 45;
const EVENT_KINDS = new Set(['battle', 'war', 'event']);
const answerKeyCache = new WeakMap();
const answerKeys = (atlas, rule) => answerKeyCache.get(rule) || finish(answerKeySteps(atlas, rule));
export function* answerKeySteps(atlas, rule) {
  if (answerKeyCache.has(rule)) return answerKeyCache.get(rule);
  const map = new Map();
  const mains = new Set();
  // Historic sites by what sets their name apart: "Himeji" for Himeji Castle.
  const cores = new Map();
  // Battles by where they were fought: "Vienna Siege", "Aspern", "Battle of Rome".
  const fields = new Map();
  const put = (k, e, label, isMain, more) => {
    if (k.length < 4) return;
    let list = map.get(k);
    if (!list) map.set(k, (list = []));
    if (!list.some((h) => h.e === e)) list.push({ e, label, ...more });
    if (isMain) mains.add(k);
  };
  let n = 0;
  for (const kind of rule.kinds) {
    for (const e of atlas.byKind.get(kind) || []) {
      if (n++ % PAUSE === 0) yield;
      if (!rule.entityOk(e)) continue;
      let spots = NO_TAGS; // a battle's place by halves and without its landform
      if (e.kind === 'site') {
        for (const label of [e.name, ...e.aliases]) {
          const c = siteKey(label);
          if (!c || !rule.spellOk(rule.spellOf(e, label))) continue;
          const list = cores.get(c);
          if (!list) cores.set(c, [{ e, label }]);
          else if (!list.some((h) => h.e === e)) list.push({ e, label });
        }
      }
      if (e.kind === 'battle') {
        const add = (at, p) => {
          if (at.length < 3 || nationOf(at)) return;
          const list = fields.get(at);
          const last = list?.[list.length - 1];
          if (last?.e === e) last.names.push(p);
          else if (list) list.push({ e, names: [p] });
          else fields.set(at, [{ e, names: [p] }]);
        };
        for (let i = -1; i < e.aliases.length; i++) {
          const label = i < 0 ? e.name : e.aliases[i];
          if (!rule.spellOk(rule.spellOf(e, label))) continue;
          const p = battlePlace(label);
          add(p.k, p);
          for (const half of p.parts) if (half !== p.k) add(half, p);
          if (i < 0) spots = p.parts;
        }
        // The Busan Perimeter is another name of the Pusan Perimeter's place: "Busan".
        for (const label of e.placeNames || []) {
          if (!rule.labelOk(e, label) || !rule.spellOk(rule.spellOf(e, label))) continue;
          const p = battlePlace(label);
          for (const spot of p.parts) add(spot, p);
        }
      }
      if (e.fame < answerFuzzyFame(e)) continue;
      for (const spot of spots) put(spot, e, e.name, false);
      // "Ajnta" for the Ajanta Caves: a slip on the short name counts as well.
      if (e.kind === 'site' && rule.spellOk(rule.spellOf(e, e.name))) put(siteKey(e.name), e, e.name, false);
      for (const label of [e.name, ...e.aliases]) {
        // A battle's place is as good as its name: "Pearl Harbour" for the attack on Pearl Harbor.
        const own = label === e.name || (e.kind === 'battle' && e.name.endsWith(` ${label}`));
        if (rule.spellOk(rule.spellOf(e, label))) put(label === e.name ? e.k : key(label), e, label, own);
      }
      for (const label of e.placeNames || []) {
        if (!rule.labelOk(e, label) || !rule.spellOk(rule.spellOf(e, label))) continue;
        put(key(label), e, label, false, { second: 1 });
        if (e.kind === 'battle') for (const spot of battlePlace(label).parts) put(spot, e, label, false, { second: 1 }); // "Busan"
      }
      // "Elicot" for Ellicott City, "Gallile" for the Sea of Galilee.
      if (!NO_NAMESAKES.has(e.kind) && rule.spellOk(rule.spellOf(e, e.name))) put(looseKey(e.name), e, e.name, false);
      // Names in the player's language, judged on spelling by the English name.
      for (const label of e.localNames || []) {
        if (!rule.test(e, label)) continue;
        put(key(label), e, label, label === e.local);
        // The place alone, whatever form the name puts it in: "Азенкур" for
        // «Битва при Азенкуре», "Сталинград" for «Сталинградская битва».
        if (e.kind === 'battle') for (const place of battlePlaceKeys(label, atlas.lang)) put(place, e, label, label === e.local);
      }
      if (e.kind === 'person' && e.localNames && rule.test(e, e.local)) {
        for (const s of e.localNames.flatMap(surnamesOf)) put(s.replaceAll(' ', ''), e, s, true);
      }
      // Surnames count as main names: "Chopin" is what people call him.
      if (e.kind === 'person' && rule.spellOk(e.name)) for (const s of surnamesOf(e.name)) put(s.replaceAll(' ', ''), e, s, true);
      // On a question about assassinations, the victim's: "Trotsky".
      if (rule.tag === 'assassination' && e.kind === 'event') {
        const victim = VICTIM.exec(e.name)?.[1];
        if (victim) for (const s of surnamesOf(victim)) put(s.replaceAll(' ', ''), e, e.name, true, { word: s });
      }
      // So does what sets a war or event apart: "Algerian" for the Algerian War.
      if (e.kind === 'war' || e.kind === 'event') {
        for (const label of [e.name, ...e.aliases]) {
          if (!rule.spellOk(label)) continue;
          for (const s of eventShortKeys(label, label === e.name)) put(s, e, e.name, true, { word: label });
        }
      }
    }
  }
  const keys = [...map.keys()];
  const sks = [];
  for (const k of keys) {
    if (sks.length % PAUSE === 0) yield;
    sks.push(skeleton(k));
  }
  const c = { keys, sks, main: Uint8Array.from(keys, (k) => (mains.has(k) ? 1 : 0)), hits: keys.map((k) => map.get(k)), cores, fields };
  answerKeyCache.set(rule, c);
  return c;
}

/** Roles whose holders are often called by their first name alone ("Michelle"). */
const FIRST_NAME_TAGS = new Set(['usfirstlady']);
const shortNameCache = new WeakMap();
/**
 * Short names for a prompt's own people: "Francis" for Francis II on a prompt
 * about Holy Roman Emperors, "Hillary" on one about first ladies. By key and by
 * sound, each pointing at the person most often meant.
 */
function shortNames(atlas, rule) {
  let map = shortNameCache.get(rule);
  if (map) return map;
  map = new Map();
  const put = (k, e) => {
    for (const x of new Set([k, `~${skeleton(k)}`])) {
      const was = map.get(x);
      if (k.length >= 4 && (!was || rule.weight(e) > rule.weight(was))) map.set(x, e);
    }
  };
  if (rule.kinds.includes('person')) {
    for (const e of atlas.byKind.get('person') || []) {
      if (!rule.test(e)) continue;
      for (const label of [e.name, ...(e.localNames || [])]) put(rulerKey(label), e);
      // "Constantine XI", whose first name here is Konstantinos.
      for (const label of [e.name, ...e.aliases]) for (const x of numberedKeys(label)) put(x, e);
      if (e.tags.some((t) => FIRST_NAME_TAGS.has(t)) && FIRST_NAME_TAGS.has(rule.tag)) put(firstNameKey(e.name), e);
    }
  }
  shortNameCache.set(rule, map);
  return map;
}

/** Something counted after a player's claim that the atlas has no entry for. */
export function typedAnswer(k, guess) {
  const text = String(guess).trim().replace(/\s+/g, ' ');
  const name = /\p{Lu}/u.test(text) ? text : text.replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
  return { kind: 'typed', name, k, aliases: [], fame: 1, w: weightOf(1), ccs: [], conts: [], tags: NO_TAGS };
}

/** Is the guess one of an entity's names, or with `slips` a misspelling of one? */
export function isNameOf(e, guess, slips = false) {
  const k = key(guess);
  const most = !slips || k.length < 4 ? 0 : k.length < 8 ? 1 : 2;
  return !!k && [e.name, ...e.aliases, ...(e.localNames || [])].map(key)
    .some((n) => n === k || (most > 0 && n[0] === k[0] && editDistance(k, n, most) <= most));
}

/**
 * Whether a slip leaves a site's own name alone: "Historic Centre of Rome" is
 * three letters from "Historic Centre of Lima", all of them the ones that count.
 */
function sameSite(guess, h) {
  if (h.e.kind !== 'site') return true;
  const own = siteKey(guess);
  const its = own && siteKey(h.label);
  if (!its) return true;
  const max = answerTypoAllowance(Math.min(own.length, its.length));
  return editDistance(own, its, max) <= max || skeleton(own) === skeleton(its);
}
/**
 * The letters a guess and a name have to themselves, without the words they
 * share: 6 for "Zainsk Reservoir" and "Rybinsk Reservoir". Words in common don't
 * leave room for more slips in the others.
 */
function ownLetters(guess, label) {
  const [a, b] = ownWords(guess, label);
  return Math.min(a.length, b.length);
}
function ownWords(guess, label) {
  const a = normalize(guess).split(' ');
  const b = normalize(label).split(' ');
  const left = (x, y) => x.filter((w) => !y.includes(w)).join('');
  const own = [left(a, b), left(b, a)];
  return own[0] && own[1] ? own : [a.join(''), b.join('')];
}
/** Whether a misspelt guess can be this answer at all. */
const fits = (atlas, guess, h) => sameSite(guess, h) && !clash(atlas, guess, h.word || h.label, h.e.kind === 'person');

/**
 * The question's battle at the place a guess names: "Vienna Siege", "Battle of
 * Rome" for the sack of 1527, "Kokoda" for the Kokoda Track campaign. One called
 * the same kind of fight comes first, then the best known. A number or a year in
 * the guess has to be right.
 */
function battleAt(atlas, rule, guess) {
  const want = battlePlace(guess);
  if (want.k.length < 3) return null;
  const found = [];
  for (const { e, names } of answerKeys(atlas, rule).fields.get(want.k) || []) {
    if (want.nth && !names.some((p) => p.nth === want.nth)) continue;
    if (want.year && !(want.year >= (e.start ?? e.end) - 1 && want.year <= (e.end ?? e.start) + 1)) continue;
    found.push({ e, label: e.name, via: 'loose', same: names.some((p) => p.fight === want.fight) ? 1 : 0 });
  }
  return found.sort((a, b) => b.same - a.same || b.e.fame - a.e.fame)[0] || null;
}

/**
 * An event said with its year: "Titanic 1912", "1986 Chernobyl". The year has to
 * be right, and tells events of one name apart: "Siege of Malta 1565".
 */
function inItsYear(atlas, rule, guess, asked) {
  if (!rule.kinds.some((kind) => EVENT_KINDS.has(kind))) return null;
  const said = namedInYear(guess);
  if (!said) return null;
  const then = ({ e }) => EVENT_KINDS.has(e.kind) && said.years.some((y) => y >= (e.start ?? e.end) - 1 && y <= (e.end ?? e.start) + 1);
  for (const name of [said.name, ...rewordings(said.name, asked)]) {
    const named = (atlas.index.get(key(name)) || []).filter((h) => then(h) && rule.test(h.e, h.label)).map((h) => ({ ...h, via: 'loose' }));
    if (named.length) return { status: 'correct', ...pickBest(named) };
    const m = matchOnce(atlas, rule, name);
    if (m.status === 'correct' && then(m)) return m;
  }
  return null;
}

/**
 * Match a typed guess against the atlas for a compiled rule.
 * Returns { status: 'correct' | 'wrong' | 'unknown' | 'excluded' | 'empty', e, label, via }.
 * 'excluded': on a prompt about events, something the game leaves out on purpose.
 */
export function matchGuess(atlas, rule, guess) {
  const m = matchOnce(atlas, rule, guess);
  const right = (x) => x?.status === 'correct';
  if (right(m) && m.via === 'fuzzy' && EVENT_KINDS.has(m.e.kind) && saysNoEvent(guess)) return { status: 'unknown' };
  if (m.status === 'empty' || m.status === 'excluded' || (right(m) && m.via !== 'fuzzy')) return m;
  // "Prince William" is Diana's son, not a king called William.
  if (m.status === 'wrong' && m.via === 'exact' && rule.kinds.includes('person') && isKnown(m)) return m;
  // "N-Djemena": a letter before a hyphen may belong to the name, not mean North or South.
  const joined = String(guess).replace(/(^|\s)([ns])-(?=\p{L})/giu, '$1$2');
  const asked = {
    people: rule.kinds.includes('person'),
    events: rule.kinds.some((kind) => kind === 'war' || kind === 'event'),
    states: rule.kinds.some((kind) => kind === 'country' || kind === 'pastcountry'),
    // Not for a name that is known: the Republic of Korea is there today, though
    // Korea as it was isn't, and the Empire of Japan is no medieval Japan.
    past: rule.kinds.includes('pastcountry') && !(m.status === 'wrong' && m.via === 'exact'),
  };
  const dated = inItsYear(atlas, rule, guess, asked);
  if (dated) return dated;
  const ways = placedIn(atlas, guess);
  const fights = rule.kinds.some((kind) => EVENT_KINDS.has(kind));
  const free = [...(asked.events ? independenceWays(atlas, guess) : []), ...(fights ? warWays(atlas, guess) : []), ...(rule.empires ? empireWays(atlas, guess) : []), ...(rule.oldStates ? oldStateWays(atlas, rule, guess) : []), ...(rule.asks ? askedWays(atlas, rule, guess) : [])];
  let read = null; // what it is, said another way, when that isn't an answer
  // Another way to read it word for word comes before a slip: "Pope John Paul 2"
  // is John Paul II, though it is a letter closer to John Paul I.
  for (const slips of right(m) ? [false] : [false, true]) {
    for (const other of [...(joined === String(guess) ? [] : [joined]), ...rewordings(guess, { ...asked, slips }), ...(slips ? [] : free)]) {
      const again = matchOnce(atlas, rule, other, slips);
      if (right(again)) return again;
      if (!slips && again.status === 'wrong') read ||= again;
    }
    const placed = ways.length ? matchPlaced(atlas, rule, ways, slips) : null;
    if (right(placed) || (slips && placed && m.status === 'unknown')) return placed;
  }
  return m.status === 'unknown' && read ? read : m;
}

/**
 * A war between two countries, whichever comes first and however they are said:
 * "Italian-Ethiopian War" is the Italo-Ethiopian War, "American Spanish War"
 * the Spanish-American, "war between Iraq and Iran" the Iran-Iraq War.
 */
function warWays(atlas, guess) {
  const text = normalize(guess).replace(/^(?:the )?(wars?) between (?:the )?(\w+) and (?:the )?(\w+)$/, '$2 $3 $1').replace(/ (?:and|vs?|versus|against) (?:the )?/, ' ');
  const words = nationsIn(atlas, text);
  const i = words.findIndex((w, j) => w.cc && words[j + 1]?.cc && w.cc !== words[j + 1].cc);
  if (i < 0) return [];
  const said = ({ word, cc }) => [...new Set([word, ...nationWords(cc), ...(atlas.countryBy2.has(cc) ? [normalize(atlas.countryBy2.get(cc).name)] : [])])];
  const [a, b] = [said(words[i]), said(words[i + 1])];
  const rest = words.slice(i + 2).map((w) => w.word);
  // "Ethiopian-Italian" on its own is the war too.
  if (!rest.length) rest.push('war');
  const around = (x, y) => [...words.slice(0, i).map((w) => w.word), x, y, ...rest].join(' ');
  return a.flatMap((x) => b.flatMap((y) => [around(x, y), around(y, x)])).filter((x) => x !== normalize(guess));
}

// What a question asks for, by its tag, said with a place: "Lisbon" on one about
// earthquakes is the Lisbon earthquake, "Cuba" on one about revolutions the Cuban.
const ASKS = {
  earthquake: ['# earthquake'],
  tsunami: ['# tsunami'],
  eruption: ['# eruption'],
  fire: ['great fire of #', 'great # fire', '# fire', 'burning of #'],
  goldrush: ['# gold rush'],
  revolution: ['# revolution'],
  rebellion: ['# rebellion', '# uprising', '# revolt', '# mutiny'],
  mutiny: ['# mutiny'],
  coup: ['# coup'],
  civilwar: ['# civil war'],
  independence: ['# war of independence', '# independence', 'independence of #', '# liberation war'],
};
// Peoples of countries whose own name for it isn't one word (the rest are in nationWords).
const PEOPLES = { LK: 'sri lankan', DO: 'dominican', SV: 'salvadoran', CI: 'ivorian', ZA: 'south african', CD: 'congolese', CF: 'central african', KP: 'north korean', XK: 'kosovar', FJ: 'fijian', PG: 'papua new guinean', TL: 'east timorese', SR: 'surinamese', SL: 'sierra leonean' };
const VICTIM = /^(?:Assassination|Murder|Killing|Death) of (.+)$/;
function askedWays(atlas, rule, guess) {
  const s = normalize(guess).replace(/^the /, '');
  if (!s || s.split(' ').length > 4) return [];
  // Wars go by the country itself: "Vietnam", but Germany isn't the German War.
  const code = rule.asks[0] === '# war' ? null : countryCode(atlas, s);
  // The place by its English name too: «Лиссабон», "Tokio".
  const places = (atlas.index.get(key(s)) || []).filter((h) => !EVENT_KINDS.has(h.e.kind) && h.e.kind !== 'person').map((h) => normalize(h.e.name));
  return [...new Set([s, ...places.slice(0, 3)]), ...(code ? [...nationWords(code), ...(PEOPLES[code] ? [PEOPLES[code]] : [])] : [])].flatMap((name) => rule.asks.map((form) => form.replace('#', name)));
}

/** The code of the country a guess names, or of its people. */
function countryCode(atlas, s) {
  const country = atlas.index.get(key(s))?.find((h) => h.e.kind === 'country')?.e;
  return nationOf(s) || [...atlas.countryBy2].find(([, e]) => e === country)?.[0];
}

/** A country or its people, asked for an empire: "Mali" is the Mali Empire, "Britain" the British and "Egypt" the Egyptian one. */
function empireWays(atlas, guess) {
  const code = countryCode(atlas, normalize(guess).replace(/^the /, ''));
  if (!code) return [];
  const name = atlas.countryBy2.get(code)?.name;
  return [...nationWords(code).map((w) => `${w} empire`), ...(name ? [`${name} empire`, `empire of ${name}`] : [])];
}

/**
 * A country of today, asked for a medieval or ancient state: "Poland" is the
 * Kingdom of Poland, "Bulgaria" the Bulgarian Empire, "Lithuania" the Grand Duchy.
 * (To "a country that no longer exists" Poland is a wrong answer, and Rhodesia
 * is no Kingdom of Zimbabwe.) The best known comes first.
 */
const OLD_STATES = ['kingdom of #', '# kingdom', '@ empire', 'empire of #', '@ kingdom', 'grand duchy of #', 'grand principality of #', 'principality of #', 'duchy of #',
  'lordship of #', 'banate of #', 'old @ confederacy', '@ commonwealth', '@ khanate', 'imamate of #', 'medieval #', 'ancient #'];
function oldStateWays(atlas, rule, guess) {
  const said = normalize(guess).replace(/^the /, '');
  const hits = atlas.index.get(key(said)) || [];
  const code = hits.some((h) => h.e.kind === 'country') && !hits.some((h) => h.e.kind === 'pastcountry') && countryCode(atlas, said);
  if (!code) return [];
  const names = [...new Set([said, normalize(atlas.countryBy2.get(code)?.name || said)])];
  const people = nationWords(code);
  const fame = (name) => Math.max(...(atlas.index.get(key(name)) || []).filter((h) => rule.test(h.e, h.label)).map((h) => h.e.fame), -1);
  const ways = OLD_STATES.flatMap((way) => (way.includes('#') ? names : people).map((x) => way.replace(/[#@]/, x)));
  const antique = (name) => (rule.yearTo < 500 && name.startsWith('ancient ') ? 1 : 0);
  return ways.map((name) => ({ name, fame: fame(name) })).filter((x) => x.fame >= 0)
    .sort((a, b) => antique(b.name) - antique(a.name) || b.fame - a.fame).map((x) => x.name);
}

/** The ways a country's independence is called: "Independence of Algeria" is won in the Algerian War of Independence. */
function independenceWays(atlas, guess) {
  const s = normalize(guess).replace(/^the /, '');
  const m = /^(?:war of )?independence(?: war)? (?:of|for|in) (?:the )?(.+)$/.exec(s) || /^(.+?) (?:war of )?independence(?: war| day)?$/.exec(s);
  if (!m) return [];
  const code = countryCode(atlas, m[1]);
  if (!code) return [];
  const name = atlas.countryBy2.get(code)?.name;
  return [
    ...nationWords(code).flatMap((w) => [`${w} war of independence`, `${w} independence`, `${w} declaration of independence`]),
    ...(name ? [`independence of ${name}`, `declaration of independence of ${name}`, `${name} war of independence`] : []),
  ];
}

// Parts of countries that people name after a place ("London, Ontario").
const COUNTRY_PARTS = {
  GB: 'england scotland wales northernireland northireland',
  CA: 'ontario quebec britishcolumbia alberta manitoba saskatchewan novascotia newbrunswick newfoundland newfoundlandandlabrador labrador '
    + 'princeedwardisland yukon northwestterritories nunavut on qc bc ab mb sk ns nb nl pei',
  AU: 'newsouthwales nsw queensland qld victoria tasmania southaustralia westernaustralia northernterritory',
};
const CONTINENT_KEYS = { africa: 'AF', asia: 'AS', europe: 'EU', northamerica: 'NA', southamerica: 'SA', oceania: 'OC' };
const regionCache = new WeakMap();
/** Countries, US states, provinces and continents by every name and code, each with a test for being there. */
function regionsOf(atlas) {
  let map = regionCache.get(atlas);
  if (map && map.states === atlas.stateByCode.size) return map.by;
  const by = new Map();
  const put = (k, test, code) => {
    if (!k) return;
    if (!by.has(k)) by.set(k, []);
    by.get(k).push({ test, code });
  };
  for (const [cc, e] of atlas.countryBy2) {
    const test = (x) => !!x.ccs?.includes(cc);
    for (const k of new Set([e.name, ...e.aliases, ...(e.localNames || [])].map(key))) put(k, test);
    put(cc.toLowerCase(), test, 'country');
  }
  for (const [code, e] of atlas.stateByCode) {
    // Only cities know their state; a lake or a river has to be in the country.
    const test = (x) => (x.kind === 'city' ? x.cc === 'US' && x.admin1 === code : !!x.ccs?.includes('US'));
    for (const k of new Set([e.name, ...e.aliases, ...(e.localNames || [])].map(key))) put(k, test);
    put(code.toLowerCase(), test, 'state');
  }
  for (const [cc, parts] of Object.entries(COUNTRY_PARTS)) for (const k of parts.split(' ')) put(k, (x) => !!x.ccs?.includes(cc), k.length < 3 ? 'state' : undefined);
  for (const [k, c] of Object.entries(CONTINENT_KEYS)) put(k, (x) => !!x.conts?.includes(c));
  regionCache.set(atlas, { by, states: atlas.stateByCode.size });
  return by;
}

/**
 * A guess that says where the place is: "Athens, Greece", "Cambridge MA",
 * "London (Ontario)", "Springfield, Illinois, USA". Gives the place's name and
 * a test for being there, for each way to read it.
 */
export function placedIn(atlas, guess) {
  const regions = regionsOf(atlas);
  const text = String(guess ?? '').replace(/\s*\(([^()]+)\)\s*$/, ', $1').trim();
  const inside = (found) => (e) => found.every((any) => any.some((r) => r.test(e)));
  const parts = text.split(/[,،;]/).map((x) => x.trim()).filter(Boolean);
  if (parts.length > 1) {
    const found = parts.slice(1).map((x) => {
      const k = key(x);
      if (regions.has(k)) return regions.get(k);
      const max = k.length < 5 ? 0 : typoAllowance(k.length);
      const near = max && [...regions.keys()].find((r) => r[0] === k[0] && Math.abs(r.length - k.length) <= max && editDistance(k, r, max) <= max);
      return near ? regions.get(near) : null;
    }).filter(Boolean);
    return found.length ? [{ name: parts[0], inside: inside(found) }] : [];
  }
  const words = text.split(/\s+/);
  const out = [];
  for (let n = Math.min(4, words.length - 1); n > 0; n--) {
    const k = key(words.slice(-n).join(' '));
    // Two letters after a space are a state's code; and Central America is no Central in America.
    const found = k === 'america' ? null : regions.get(k)?.filter((r) => r.code !== 'country');
    const name = words.slice(0, -n).join(' ').replace(/\s+in$/i, '');
    // Something has to be left that is a name: "Lake Victoria" isn't a lake in
    // Victoria, nor "Independence of Georgia" an Independence in Georgia.
    if (!found?.length) continue;
    if (!/\s(?:of|the|and)$/i.test(name) && looseKey(name, atlas.lang).length > 1) out.push({ name, inside: inside([found]) });
    break; // "Kingdom of Great Britain" isn't a Kingdom of Great in Britain
  }
  return out;
}

/** Match a guess that says where the place is (placedIn). The place has to be there: "Paris, Texas" isn't a city in France. */
function matchPlaced(atlas, rule, ways, slips) {
  let wrong = null;
  for (const { name, inside } of ways) {
    const there = [...new Set([key(name), looseKey(name, atlas.lang)])].filter(Boolean)
      .flatMap((k, i) => [...(atlas.index.get(k) || []).map((h) => ({ ...h, via: i ? 'loose' : 'exact' })), ...(atlas.loose.get(k) || []).map((h) => ({ ...h, via: 'loose' }))])
      .filter((h) => inside(h.e));
    const valid = there.filter((h) => rule.test(h.e, h.label));
    if (valid.length) return { status: 'correct', ...pickBest(valid) };
    const m = matchOnce(atlas, rule, name, slips);
    if (m.status === 'correct' && inside(m.e)) return m;
    if (there.length) wrong ??= { status: 'wrong', ...pickBest(there) };
  }
  return wrong;
}

/** One reading of a guess. Without `slips`, only as it is written. */
function matchOnce(atlas, rule, guess, slips = true) {
  const k = key(guess);
  if (!k) return { status: 'empty' };
  const lk = looseKey(guess, atlas.lang);
  const local = atlas.lang && atlas.lang !== 'en';
  const hits = [];
  // Those only there to say who a wrong guess is matter where a person was asked for.
  const persons = rule.kinds.includes('person');
  const add = (list, via) => { if (list) for (const h of list) if (persons || !isKnown(h)) hits.push({ ...h, via }); };
  add(atlas.index.get(k), 'exact');
  add(atlas.loose.get(k), 'loose');
  if (lk && lk !== k) {
    add(atlas.index.get(lk), 'loose');
    add(atlas.loose.get(lk), 'loose');
  }
  if (rule.kinds.includes('person')) add(atlas.surnames.get(k), 'surname');
  let wrong = false;
  const told = () => (wrong ? describeWrong(atlas, rule, guess, k, hits) : { status: 'unknown' });
  if (hits.length) {
    const valid = hits.filter((h) => rule.test(h.e, h.label));
    if (valid.length) return { status: 'correct', ...pickBest(valid) };
    // The same name for another kind of thing: "Baykal" is an alias of the
    // World Heritage Site, but the lake of that name is what was meant.
    const twins = hits.flatMap((h) => (atlas.index.get(h.e.k) || []).filter((x) => x.e !== h.e && x.e.k === h.e.k && rule.test(x.e, x.label)))
      .map((x) => ({ ...x, via: 'loose' }));
    if (twins.length) return { status: 'correct', ...pickBest(twins) };
    // A battle's name in another language may bend the place's, or be formed
    // differently: "Фермопилы" and «битва при Фермопилах». English has it plain.
    // A site goes by its town's name, whichever way that is written: "Firenze".
    const there = (kind) => (kind === 'battle' && local) || kind === 'site';
    if (rule.kinds.some(there)) {
      const at = hits.flatMap((h) => [h.e.k, looseKey(h.e.name)]).flatMap((n) => atlas.index.get(n) || [])
        .filter((x) => there(x.e.kind) && rule.test(x.e, x.label)).map((x) => ({ ...x, via: 'loose' }));
      if (at.length) return { status: 'correct', ...pickBest(at) };
      // And a battle by where it was: «Пусан» is Busan, of the Pusan Perimeter.
      if (local && rule.kinds.includes('battle')) {
        for (const h of hits) {
          const b = (h.e.kind === 'city' || h.e.kind === 'physical') && battleAt(atlas, rule, h.e.name);
          if (b) return { status: 'correct', e: b.e, label: b.label, via: 'loose' };
        }
      }
    }
    wrong = true;
  }
  if (rule.typed?.has(k)) return { status: 'correct', e: typedAnswer(k, guess), label: guess, via: 'exact' };
  if (rule.kinds.includes('person') && k.length >= 4) {
    const short = shortNames(atlas, rule);
    // Two rulers can sound the same: Cleopatra II and III.
    const sounds = wrong ? null : short.get(`~${skeleton(k)}`);
    const e = short.get(k) || (sounds && !clash(atlas, guess, sounds.name, true) ? sounds : null);
    if (e) return { status: 'correct', e, label: e.name, via: 'surname' };
  }
  if (wrong && rule.keepKnownNames) return told();
  // A historic site by the part of its name that counts, whatever kind of
  // place the rest calls it: "Ajanta", "Preah Vihear", "Old Town of Lübeck".
  if (rule.kinds.includes('site') && (local || rule.guessOk(guess))) {
    const sites = answerKeys(atlas, rule).cores.get(siteKey(guess));
    if (sites) return { status: 'correct', ...pickBest(sites.map((h) => ({ ...h, via: 'loose' }))) };
  }
  const events = rule.kinds.some((kind) => kind === 'battle' || kind === 'war' || kind === 'event');
  if (events && atlas.excluded?.has(k)) return { status: 'excluded' };
  // A battle by its place, whatever the fight there is called. Not when the
  // guess is what something else is known by: the Siege of Baghdad is 1258's,
  // and the Berlin Blockade isn't the Battle of Berlin.
  if (rule.kinds.includes('battle') && !hits.some((h) => (h.e.kind === 'battle' && h.e.fame >= KNOWN_AS_TYPED)
    || (EVENT_KINDS.has(h.e.kind) && h.label === h.e.name && h.e.fame >= KNOWN_BY_NAME))) {
    const at = battleAt(atlas, rule, guess);
    if (at) return { status: 'correct', e: at.e, label: at.label, via: at.via };
  }
  if (k.length < 4 || !slips || AS_TYPED.has(k)) return told();
  const sk = skeleton(k);
  const fuzzy = (list) => list.map((h) => ({ ...h, via: 'fuzzy' }));

  // 1. A slip on one of the prompt's own answers. The prompt narrows down what
  // the player meant, so this forgives more than a typo in general. On a
  // spelling prompt the guess itself must still be spelled to fit.
  // In another language the typed letters needn't be the English name's, so
  // whether the guess fits a spelling prompt is judged on what it turns out to be.
  const spelled = local || rule.guessOk(guess);
  // "New Heaven" doesn't end in "-haven", but it is one letter from an answer that does.
  const slip = !spelled && !wrong;
  if (spelled || slip) {
    const ans = answerKeys(atlas, rule);
    const allow = slip ? Math.min(1, answerTypoAllowance(k.length)) : answerTypoAllowance(k.length);
    // Two slips are too many for a name of five letters, and for the one word an
    // event is known by: "Brexit" isn't Brest, or the Treaty of Brest-Litovsk.
    const may = (h, i, d, share) => {
      if (d < 0.5) return true;
      if (!fits(atlas, guess, h) || (h.word && d > 1) || (d >= 2 && ans.keys[i].length < 6 && k.length > 5)) return false;
      if (d < 1.5) return true;
      if (h.e.kind === 'person' && !closeNames(guess, ans.keys[i])) return false;
      const own = ownLetters(guess, h.word || h.label);
      return d <= (share ? share * own : Math.max(1, answerTypoAllowance(own)));
    };
    const fit = (i, d = 1, share = 0) => ans.hits[i].some((h) => may(h, i, d, share));
    if (wrong) {
      // A real place (or person) was typed, it just doesn't fit. Only a clear
      // slip on an answer's own name overrides it: one letter off, same first
      // letter ("Columbia" for Colombia, not "Bali" for Mali), and better
      // known when it's the same kind of thing.
      // A country's name spelled right is no slip: Haiti isn't Hatti, the land of the Hittites.
      const country = hits.some((h) => h.e.kind === 'country' && h.label === h.e.name);
      const near = allow >= 1 && !country && nearest(ans, k, sk, 1, { mainOnly: true, fit });
      if (near) {
        const rival = Math.max(-1, ...hits.filter((h) => rule.kinds.includes(h.e.kind)).map((h) => h.e.fame));
        // A well-known one of the same kind was meant as typed: World War I isn't a slip on World War II.
        const cands = near.idx.filter((i) => ans.keys[i][0] === k[0] && (rival < KNOWN_AS_TYPED || ans.keys[i] === k)).flatMap((i) => ans.hits[i])
          .filter((h) => h.e.fame > rival && fits(atlas, guess, h));
        if (cands.length) return { status: 'correct', ...pickBest(fuzzy(cands)) };
      }
    } else {
      // Autocorrect only ever corrects towards the prompt's own answers.
      const near = nearest(ans, k, sk, allow, { fit });
      const cands = near ? near.idx.filter((i) => !slip || ans.keys[i][0] === k[0]).flatMap((i) => ans.hits[i].filter((h) => may(h, i, Math.floor(near.rank)))) : [];
      // Of two just as close, the one with the same consonants: "Slovania" is Slovenia, not Slovakia.
      const voiced = cands.length > 1 ? cands.filter((h) => consonants(skeleton(key(h.word || h.label))) === consonants(sk)) : [];
      if (cands.length) return { status: 'correct', ...pickBest(fuzzy(voiced.length ? voiced : cands)) };
      // Not where the question gives letters away: every made-up "-berg" is close to a real one.
      const small = slip || rule.bySpelling ? [] : smallSlips(ans, k, sk, lk, allow, fit).flatMap((i) => ans.hits[i]).filter((h) => fits(atlas, guess, h));
      if (small.length) return { status: 'correct', ...pickBest(fuzzy(small)) };
    }
  }
  // "Eretria" is a town in Greece, but on a question about countries it's a slip on Eritrea.
  const land = wrong && LANDS.includes(rule.asked[0]) && spelled && hits.every(isMinor) ? closestLand(atlas, rule, guess, true) : null;
  if (land) return land;
  if (wrong) return told();
  // "Holocost": a slip on something left out on purpose gets the same explanation.
  if (events && k.length >= 6 && atlas.excluded) {
    const max = typoAllowance(k.length + 1);
    for (const x of atlas.excluded) if (x[0] === k[0] && Math.abs(x.length - k.length) <= max && editDistance(k, x, max) <= max) return { status: 'excluded' };
  }

  // 2. A slip on a lesser-known answer. A typo is never read as something
  // that isn't an answer: that would be guessing what the player meant.
  if (local || rule.guessOk(guess)) {
    const valid = nearestNames(atlas, k, sk, typoAllowance(k.length)).flatMap((name) => atlas.index.get(name))
      .filter((h) => h.e.fame >= FUZZY_MIN_FAME && rule.test(h.e, h.label) && fits(atlas, guess, h) && (h.e.kind !== 'person' || closeNames(guess, key(h.label))));
    if (valid.length) return { status: 'correct', ...pickBest(fuzzy(valid)) };
  }
  return { status: 'unknown' };
}

const LANDS = ['country', 'territory', 'state'];
/** Nothing by a name that anyone would mean on a question about countries: a small town, a battle. */
const isMinor = ({ e }) => ['person', 'battle', 'war', 'event'].includes(e.kind)
  || (['town', 'nature', 'past'].includes(groupOf(e.kind)) && e.fame < 50 && !(e.kind === 'city' && e.flags & 5));
/**
 * The country (or US state) that a guess on a question about countries (or
 * states) must mean, however it is spelt: "lichstien" for Liechtenstein,
 * "kygrstan" for Kyrgyzstan. There are few enough of them to forgive more slips
 * than elsewhere, as long as no other is nearly as close. An answer comes
 * first; another country is told as the wrong one it is. Or null. With `sure`,
 * only its vowels and doubled letters may be off.
 */
function closestLand(atlas, rule, guess, sure = false) {
  const k = key(guess);
  if (k.length < (sure ? 6 : 5) || AS_TYPED.has(k)) return null;
  const sk = skeleton(k);
  const cons = consonants(sk);
  const near = [];
  for (const kind of LANDS) {
    if (!rule.asked.includes(kind) && !(kind === 'territory' && rule.asked.includes('country'))) continue;
    for (const e of atlas.byKind.get(kind) || []) {
      let d = Infinity;
      let label = null;
      for (const name of [e.name, ...e.aliases, ...(e.localNames || [])]) {
        const nk = key(name);
        if (nk.length < 5 || nk[0] !== k[0]) continue;
        const max = Math.floor(0.43 * Math.max(k.length, nk.length));
        const nsk = skeleton(nk);
        const x = Math.min(editDistance(k, nk, max), editDistance(sk, nsk, max) + 0.5);
        if (x > max || x >= d || (sure && consonants(nsk) !== cons)) continue;
        // Three slips on a short name leave its start and its consonants as they are: Narnia isn't Namibia.
        if (x > 2.5 && k.length < 9 && (nk[1] !== k[1] || editDistance(cons, consonants(nsk), 1) > 1)) continue;
        d = x;
        label = name;
      }
      if (label && fits(atlas, guess, { e, label })) near.push({ e, label, d, right: rule.test(e, label) });
    }
  }
  near.sort((a, b) => a.d - b.d);
  const alone = (list) => list.length === 1 || list[1].d >= list[0].d + 1;
  const right = near.filter((x) => x.right);
  if (right.length && right[0].d <= near[0].d && alone(right)) return { status: 'correct', e: right[0].e, label: right[0].label, via: 'fuzzy' };
  return near.length && !near[0].right && alone(near) ? { status: 'wrong', e: near[0].e, label: near[0].label, via: 'fuzzy' } : null;
}

/**
 * A last look at a guess nothing else matched, once it is known not to be some
 * other place. Finds the one well-known answer that
 * - has the same consonants ("Femucino" for Fiumicino), or
 * - has them give or take one, with the same start ("Belle Horiluzonte" for
 *   Belo Horizonte, "Johanburg" for Johannesburg), or
 * - is long, starts the same and is three letters off ("Charlagmange").
 * Returns null when nothing, or more than one, fits. On a question about
 * countries or states, a slip on one that isn't an answer is told as that one.
 */
export function matchLoosely(atlas, rule, guess) {
  if (LANDS.includes(rule.asked[0]) && rule.guessOk(guess)) {
    const land = closestLand(atlas, rule, guess);
    if (land) return land;
  }
  const k = key(guess);
  if (k.length < 7 || AS_TYPED.has(k) || (rule.kinds.some((kind) => EVENT_KINDS.has(kind)) && saysNoEvent(guess)) || !(rule.guessOk(guess) || (atlas.lang && atlas.lang !== 'en'))) return null;
  const cons = consonants(skeleton(k));
  const vowel = (c) => /[aeiou]/.test(c);
  const single = (x) => x.replace(/(.)\1+/g, '$1'); // doubled letters aren't slips here
  const ans = answerKeys(atlas, rule);
  const max = k.length < 12 ? 3 : 5;
  let best = Infinity;
  let found = [];
  for (let i = 0; i < ans.keys.length; i++) {
    const fk = ans.keys[i];
    if (fk[0] !== k[0] || Math.abs(fk.length - k.length) > 3) continue;
    const c = consonants(ans.sks[i]);
    const off = c === cons ? 0 : Math.abs(c.length - cons.length) <= 1 ? editDistance(cons, c, 1) : 2;
    const same = off === 0 && cons.length >= 4 && vowel(k[1]) === vowel(fk[1]);
    const nearly = off === 1 && Math.min(cons.length, c.length) >= 5 && k[1] === fk[1];
    const long = k.length >= 11 && k.slice(0, 3) === fk.slice(0, 3);
    if (!same && !nearly && !long) continue;
    const room = same || nearly ? max : 3;
    const d = editDistance(single(k), single(fk), room);
    if (d > room) continue;
    // John Lennon isn't the composer John Bennet: a person's first and last name must both be close.
    // Nor is the Duchy of Courland that of Poland: what they share says nothing about the rest.
    const alike = ([a, b]) => a[0] === b[0] && (same || nearly || d <= Math.max(1, 0.4 * Math.min(a.length, b.length)));
    const hits = ans.hits[i].filter((h) => h.e.fame >= FUZZY_MIN_FAME && fits(atlas, guess, h) && (h.e.kind !== 'person' || closeNames(guess, fk)) && (key(h.label) !== fk || alike(ownWords(guess, h.label))));
    if (!hits.length || off + d > best) continue;
    if (off + d < best) {
      best = off + d;
      found = hits.slice();
    } else found.push(...hits);
  }
  if (!found.length && k.length >= 8 && !rule.bySpelling) found = sloppily(ans, k).filter((h) => h.e.fame >= FUZZY_MIN_FAME && fits(atlas, guess, h) && (h.e.kind !== 'person' || closeNames(guess, key(h.label))));
  if (new Set(found.map((h) => h.e.k)).size !== 1) return null;
  return { status: 'correct', ...pickBest(found.map((h) => ({ ...h, via: 'fuzzy' }))) };
}

/** The answers' own names of nine letters or more that start like a guess and are 2.5 slips from it: "vebuzala" for Venezuela. */
function sloppily({ keys, main, hits }, k) {
  let best = 2.5;
  let found = [];
  for (let i = 0; i < keys.length; i++) {
    if (!main[i] || keys[i].length < 9 || keys[i][0] !== k[0] || Math.abs(keys[i].length - k.length) > 2 || editDistance(k, keys[i], 4) > 4) continue;
    const cost = slipCost(k, keys[i], best);
    if (cost > best) continue;
    if (cost < best) found = [];
    best = cost;
    found.push(...hits[i]);
  }
  return found;
}

/** Short description of a place, e.g. "city in France" or "river in Germany, Austria…". */
/** Countries that take "the" in a sentence: "a river in the United States". */
const TAKES_THE = /^(?:United |Netherlands$|Philippines$|Bahamas$|Gambia$|Maldives$|Seychelles$|Comoros$|Central African|Dominican Rep|DR Congo$|Republic of|Isle of|British )|Islands$/;

export function describe(atlas, e) {
  const kind = KIND_LABELS[e.kind] || e.kind;
  const countryName = (cc) => {
    const name = atlas.countryBy2.get(cc)?.name || cc;
    return TAKES_THE.test(name) ? `the ${name}` : name;
  };
  if (e.desc) return e.desc;
  if (e.kind === 'person') return 'person';
  if (e.kind === 'country') return `country in ${(e.conts || []).map((c) => CONTINENTS[c]).join(' / ') || 'the world'}`;
  if (e.kind === 'territory') return 'territory, not an independent country';
  if (e.kind === 'state') return 'US state';
  if (e.kind === 'city') {
    if (e.cc === 'US' && e.admin1) return `city in ${atlas.stateByCode?.get(e.admin1)?.name || e.admin1}, USA`;
    return `city in ${countryName(e.cc)}`;
  }
  const where = e.ccs.slice(0, 3).map(countryName);
  if (!where.length) return kind;
  return `${kind} in ${where.join(', ')}${e.ccs.length > 3 ? '…' : ''}`;
}

// ------------------------------------------------------------------ rarity

/** All valid answers for a rule, grouped by name. */
export const answerGroups = (atlas, rule) => finish(groupSteps(atlas, rule));
/** The same in steps, for atlasPart()'s kind of slices. */
export function* groupSteps(atlas, rule) {
  const groups = new Map();
  let n = 0;
  for (const kind of rule.kinds) {
    for (const e of atlas.byKind.get(kind) || []) {
      if (n++ % PAUSE === 0) yield;
      if (!rule.test(e)) continue;
      const k = e.k ?? key(e.name);
      const w = rule.weight ? rule.weight(e) : e.w;
      const g = groups.get(k);
      if (g) {
        g.w += w;
        if (e.fame > g.e.fame) g.e = e;
      } else groups.set(k, { name: e.name, w, e });
    }
  }
  return groups;
}

// ------------------------------------------------------------ real answers

/**
 * How many players the estimate is worth. With fewer real answers than this
 * the estimate dominates; well past it, what players actually said decides.
 */
export const PRIOR_PLAYERS = 100;
// A tourist trap from real answers: the estimate calls it Scenic or rarer, but
// enough players give it that it lands on Well-trodden or more common.
const TRAP_MIN_PLAYERS = 40;
const TRAP_MIN_SAID = 3;

/**
 * Mix real answer counts (a Map of answer key -> players) into estimated
 * groups. Each answer's weight becomes PRIOR_PLAYERS × its estimated share,
 * plus the number of players who gave it. Returns a new Map whose `players`
 * is the number of real answers counted; each group keeps its estimate as
 * `est` and its real count as `n`. With no real answers, returns `groups`.
 */
export function blendGroups(groups, counts, prior = PRIOR_PLAYERS) {
  let players = 0;
  if (counts) for (const [k, n] of counts) if (n > 0 && groups.has(k)) players += n;
  if (!players) return groups;
  let est = 0;
  for (const g of groups.values()) est += g.w;
  const out = new Map();
  for (const [k, g] of groups) {
    const n = counts.get(k) || 0;
    out.set(k, { name: g.name, e: g.e, est: g.w, n, w: (prior * g.w) / est + n });
  }
  out.players = players;
  return out;
}

/** The tier an answer would have from the estimate alone (for real-answer traps). */
function estimatedTier(groups, g) {
  if (!groups.estIndex) {
    const ws = [...groups.values()].map((x) => x.est ?? x.w).sort((a, b) => b - a);
    const pre = new Float64Array(ws.length + 1);
    for (let i = 0; i < ws.length; i++) pre[i + 1] = pre[i] + ws[i];
    groups.estIndex = { ws, pre };
  }
  const { ws, pre } = groups.estIndex;
  const w = g.est ?? g.w;
  const firstAtMost = (pred) => {
    let lo = 0;
    let hi = ws.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pred(ws[mid])) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  };
  const gt = firstAtMost((x) => x <= w); // weights above this one
  const ge = firstAtMost((x) => x < w); // ... plus ties
  const total = pre[ws.length];
  const beaten = Math.max(0, Math.min(1, (pre[gt] + (pre[ge] - pre[gt] - w) / 2) / total));
  return tierFor(beaten, null, w / total);
}

/**
 * The tier for an answer, shared by scoreAnswer and rateAnswers. Hand-picked
 * tourist traps apply while real answers are few; after that, a trap is an
 * answer the estimate thought rare that real players give often.
 */
function finalTier(groups, g, e, beaten, share, gem = null) {
  if (gem && (e?.k ?? key(g.name)) === gem) return TIER_BY_ID.gem;
  const natural = tierFor(beaten, null, share);
  const players = groups.players || 0;
  const scenic = TIER_BY_ID.scenic.points;
  if (players < PRIOR_PLAYERS && natural.points >= scenic && isTrap(e)) return TIER_BY_ID.trap;
  if (players >= TRAP_MIN_PLAYERS && (g.n || 0) >= TRAP_MIN_SAID && natural.points <= TIER_BY_ID.trod.points
    && estimatedTier(groups, g).points >= scenic) return TIER_BY_ID.trap;
  return natural;
}

/**
 * Score an answer. Points are the share of (estimated) players whose answer
 * would be more common than yours, so the most obvious answer scores ~0 and
 * a deep cut scores close to 100.
 */
export function scoreAnswer(atlas, rule, e, groupsIn = answerGroups(atlas, rule)) {
  const k = key(e.name);
  let groups = groupsIn;
  let mine = groups.get(k);
  if (!mine) {
    // Scored among the rest, without changing the shared list (its count stays right).
    mine = { name: e.name, w: rule.weight ? rule.weight(e) : e.w, e };
    groups = new Map(groupsIn).set(k, mine);
    groups.players = groupsIn.players;
  }
  let total = 0;
  let above = 0;
  let tie = 0;
  for (const g of groups.values()) {
    total += g.w;
    if (g.w > mine.w) above += g.w;
    else if (g.w === mine.w) tie += g.w;
  }
  // `beaten` is the share of answers more common than this one; it picks the tier.
  const beaten = Math.max(0, Math.min(1, (above + (tie - mine.w) / 2) / total));
  const share = mine.w / total;
  const tier = finalTier(groups, mine, e, beaten, share, rule.gem);
  return { points: tier.points, tier: tier.id, beaten, share, count: groups.size, players: groups.players || 0, said: mine.n || 0 };
}

/**
 * Every valid answer for a rule, most common first, each with the tier it
 * would score. Uses the same arithmetic as scoreAnswer, so a row here always
 * matches what a player typing that answer would get. `natural` is the tier
 * before the tourist-trap override, which only ever rises down the list.
 */
export function rateAnswers(atlas, rule, groups = answerGroups(atlas, rule)) {
  let total = 0;
  for (const g of groups.values()) total += g.w;
  const sorted = [...groups.values()].sort((a, b) => b.w - a.w || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const rows = new Array(sorted.length);
  let above = 0;
  for (let i = 0; i < sorted.length;) {
    // Answers with the same weight share a position, exactly as in scoreAnswer.
    let j = i;
    let tie = 0;
    while (j < sorted.length && sorted[j].w === sorted[i].w) tie += sorted[j++].w;
    for (let k = i; k < j; k++) {
      const g = sorted[k];
      const beaten = Math.max(0, Math.min(1, (above + (tie - g.w) / 2) / total));
      const share = g.w / total;
      const tier = finalTier(groups, g, g.e, beaten, share, rule.gem);
      rows[k] = { name: g.name, e: g.e, share, beaten, n: g.n || 0, tier: tier.id, points: tier.points, natural: tierFor(beaten, null, share).id };
    }
    above += tie;
    i = j;
  }
  return rows;
}

/**
 * X marks the spot: the one designated treasure for a prompt, the same for
 * everyone. It is picked from the estimate so it never shifts: among answers
 * the estimate rates Remote or Uncharted (and not a tourist trap), one of the
 * best known, chosen by the prompt's id. Small prompts fall back to the
 * rarest answer. `accept` can rule out names that typing would not reach
 * (when another place of the same name is better known).
 */
export function pickGem(id, groups, accept = () => true) {
  const sorted = [...groups.values()].filter((g) => !/[^\p{Script=Latin}\p{Script=Common}]/u.test(g.name) && accept(g))
    .sort((a, b) => b.w - a.w || (a.name < b.name ? -1 : 1));
  if (sorted.length < 2) return null;
  let total = 0;
  for (const g of sorted) total += g.w;
  const pool = [];
  let above = 0;
  for (const g of sorted) {
    const tier = tierFor(above / total, g.e, g.w / total);
    above += g.w;
    if ((tier.id === 'remote' || tier.id === 'uncharted') && !isTrap(g.e)) pool.push(g);
    if (pool.length >= 8) break;
  }
  const choice = pool.length ? pool[hash(`geolinn:gem:${id}`) % pool.length] : sorted[sorted.length - 1];
  return choice.name;
}

/** What other players would likely say, and some rare finds, for the reveal screen. */
export function summarize(atlas, rule, groups = answerGroups(atlas, rule), mineKey = null) {
  const sorted = [...groups.values()].sort((a, b) => b.w - a.w);
  let total = 0;
  for (const g of sorted) total += g.w;
  const top = sorted.slice(0, 5).map((g) => ({ name: g.name, e: g.e, share: g.w / total, mine: key(g.name) === mineKey }));
  // Rare finds: answers that ~80-95% of players would not think of, so they are rare but recognisable.
  // With none there, the best known of the rarer ones; on a short list, the rarest it has.
  // The most common five aren't repeated.
  const topKeys = new Set(top.map((t) => key(t.name)));
  let band = [];
  const rarer = [];
  const rest = [];
  let cum = 0;
  for (const g of sorted) {
    const massAbove = cum / total;
    cum += g.w;
    if (key(g.name) === mineKey || topKeys.has(key(g.name))) continue;
    if (massAbove < 0.8) rest.push(g);
    else if (massAbove <= 0.95) band.push(g);
    else if (rarer.push(g) >= 3) break;
  }
  if (!band.length) band = rarer.length ? rarer : rest.slice(-3);
  const gems = [];
  if (band.length) {
    const step = Math.max(1, Math.floor(band.length / 3));
    for (let i = 0; i < band.length && gems.length < 3; i += step) gems.push(band[i].name);
  }
  return { top, gems, count: sorted.length };
}

// ------------------------------------------------------------------- daily

export const LAUNCH = Date.UTC(2026, 11, 15);
/**
 * Which topic each of the day's prompts comes from. A new plan starts on a
 * given puzzle number, so earlier dailies stay exactly as they were.
 */
export const DAILY_PLANS = [
  { from: 1, plan: ['cities', 'nature', 'countries', 'us', 'cities', 'nature', 'countries'] },
  { from: 3, plan: ['cities', 'nature', 'countries', 'us', 'history', 'nature', 'countries'] },
  { from: MAP_FROM, plan: ['cities', 'nature', 'countries', 'us', 'history', 'nature', 'map'] },
  { from: PICTURE_FROM, plan: ['cities', 'nature', 'countries', 'us', 'history', 'picture', 'map'] },
];
const PICTURE_SLOTS = ['picture-flag', 'picture-outline'];
export const dailyPlan = (day) => DAILY_PLANS.filter((p) => p.from <= day).at(-1).plan
  .map((cat) => (cat === 'picture' ? PICTURE_SLOTS[(day + 1) % 2] : cat));
/** Which prompts fill a daily slot: a category, or a picture slot (flags or outlines). */
const inSlot = (p, slot) => (slot.startsWith('picture-') ? p.cat === 'picture' && p.show?.[slot.slice(8)] != null : p.cat === slot);
export const PROMPTS_PER_GAME = DAILY_PLANS[0].plan.length;

/** Puzzle number for a date in the player's own time zone (1 on launch day). */
export function dayNumber(date = new Date()) {
  const t = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.max(1, Math.floor((t - LAUNCH) / 86400000) + 1);
}

/** How often a family turns up in the daily set, relative to its size. */
const FAMILY_BIAS = {
  'c-borders': 0.6, 'c-currency': 0.6, 'c-spelling': 0.8,
  'ci-lacks': 0.4, 'ci-contains': 0.6, 'ci-saint': 0.7, 'ci-country': 1.3,
  'us-borders': 0.6, 'us-city-state': 1.3,
  'n-landform': 0.5, 'n-water': 0.7,
};
/**
 * Later changes to the bias, from a given day on. Earlier days keep their
 * prompts: the schedule is replayed from day 1, so only the steps after the
 * change move. Historic sites (World Heritage and ancient) were too frequent.
 */
const LATER_BIAS = [
  { from: 4, bias: { 'h-heritage-country': 0.3, 'h-heritage': 0.5, 'h-ancient-country': 0.4, 'h-ancient': 0.7 } },
];
const familyBias = (name, day = Infinity) => {
  let b = FAMILY_BIAS[name] ?? 1;
  for (const step of LATER_BIAS) if (day >= step.from && name in step.bias) b = step.bias[name];
  return b;
};

const dailyCache = new WeakMap();

/**
 * Pick the day's prompts. Families take turns by weighted stride scheduling
 * (a family's share grows with the number of prompts in it, but less than
 * linearly), each family walks through its own prompts in a fixed shuffled
 * order, and the schedule is replayed from day 1 so every player gets the
 * same set.
 */
/**
 * A prompt with `retired: D` is no longer asked from day D on (it had no
 * answer most players would know). Days before D are unchanged: a family's
 * size, and so its share of days, only counts the prompts still asked.
 */
const isLive = (p, day) => !(p.retired && day >= p.retired);
function liveSize(members, day) {
  let n = 0;
  for (const p of members) if (isLive(p, day)) n++;
  return n;
}
/** A family's next prompt in its fixed order, skipping retired ones. */
function nextLive(f, day) {
  for (let i = 0; i < f.members.length; i++) {
    const p = f.members[f.uses++ % f.members.length];
    if (isLive(p, day)) return p;
  }
  return f.members[0];
}

/**
 * From this day on, a daily skips over a prompt that any daily (main,
 * History or themed) asked in the last month, where its family has another,
 * so the dailies don't repeat each other. Days before it are unchanged.
 */
export const DAILY_FRESH_FROM = 10; // 24 December 2026
const seenCache = new WeakMap();
/** Day each prompt was last in any daily, over days before `day` (and the main daily on `day` too, if asked). */
function lastSeenBefore(prompts, day, withMainToday = false) {
  let c = seenCache.get(prompts);
  if (!c) seenCache.set(prompts, (c = { upTo: 0, last: new Map() }));
  while (c.upTo < day - 1) {
    const d = ++c.upTo;
    for (const p of dailyPrompts(prompts, d)) c.last.set(p.id, d);
    for (const p of historyDailyPrompts(prompts, d)) c.last.set(p.id, d);
    for (const p of themeDailyPrompts(prompts, d)) c.last.set(p.id, d);
  }
  if (!withMainToday) return c.last;
  const last = new Map(c.last);
  for (const p of dailyPrompts(prompts, day)) last.set(p.id, day);
  return last;
}
/**
 * The family's next prompt in its own order that no daily has asked in the
 * last month. If all of them were asked that recently, simply its next one.
 */
const FRESH_DAYS = 30;
function nextFresh(f, day, last) {
  for (let i = 0; i < f.members.length; i++) {
    const p = f.members[(f.uses + i) % f.members.length];
    if (!isLive(p, day) || (last.get(p.id) ?? -Infinity) > day - FRESH_DAYS) continue;
    f.uses += i + 1;
    return p;
  }
  return nextLive(f, day);
}

export function dailyPrompts(prompts, day) {
  let cache = dailyCache.get(prompts);
  if (!cache) {
    cache = { days: [], state: null };
    dailyCache.set(prompts, cache);
  }
  if (!cache.state) {
    const cats = {};
    for (const cat of new Set(DAILY_PLANS.flatMap((p) => p.plan).flatMap((c) => (c === 'picture' ? PICTURE_SLOTS : [c])))) {
      const fams = new Map();
      for (const p of prompts) {
        // The main daily's map prompt is a geography one; history ones are the History daily's.
        if (!inSlot(p, cat) || (cat === 'map' && p.base === 'history')) continue;
        if (!fams.has(p.family)) fams.set(p.family, []);
        fams.get(p.family).push(p);
      }
      const list = [...fams.entries()]
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([name, members]) => {
          members.sort((a, b) => (a.id < b.id ? -1 : 1));
          // Starting places use the latest bias: that only moved families no
          // daily had used yet, so days already out are unchanged (tested).
          const weight = Math.pow(members.length, 0.6) * familyBias(name);
          const random = rng(hash(`geolinn:${name}`));
          const tieBreak = rng(hash(`geolinn:tie:${name}`))();
          // Serve the more approachable half of a family first (prompts whose
          // best-known answer is famous), each half in shuffled order.
          const byEase = members.slice().sort((a, b) => (b.top || 0) - (a.top || 0) || (a.id < b.id ? -1 : 1));
          const half = Math.ceil(byEase.length / 2);
          const order = [...shuffle(byEase.slice(0, half), random), ...shuffle(byEase.slice(half), random)];
          // A family added after launch joins the rotation on its `since` day.
          const since = Math.max(1, ...members.map((p) => p.since || 1));
          return { name, members: order, size: members.length, pass: tieBreak / weight, tieBreak, since, uses: 0 };
        });
      cats[cat] = list;
    }
    cache.state = cats;
  }
  while (cache.days.length < day) {
    const picks = [];
    const usedFams = new Set();
    const n = cache.days.length + 1;
    // Families joining today take their place among the others: offset from
    // the lowest pass, as every family was at the start, so they mix in rather
    // than run back to back.
    for (const fams of Object.values(cache.state)) {
      const joining = fams.filter((f) => f.since === n && n > 1);
      if (!joining.length) continue;
      const active = fams.filter((f) => f.since < n);
      const low = active.length ? Math.min(...active.map((f) => f.pass)) : 0;
      for (const f of joining) f.pass = low + f.tieBreak / (Math.pow(liveSize(f.members, n), 0.6) * familyBias(f.name, n));
    }
    for (const cat of dailyPlan(n)) {
      // A category with no prompts (data not built) falls back to cities.
      const fams = cache.state[cat]?.length ? cache.state[cat] : cache.state.cities;
      if (!fams?.length) continue;
      let best = null;
      for (const f of fams) {
        // Never a map prompt and a typed one from the same family on one day.
        if (usedFams.has(baseFamily(f.name)) || f.since > n || !liveSize(f.members, n)) continue;
        if (!best || f.pass < best.pass) best = f;
      }
      if (!best) continue;
      usedFams.add(baseFamily(best.name));
      best.pass += 1 / (Math.pow(liveSize(best.members, n), 0.6) * familyBias(best.name, n));
      picks.push(n >= DAILY_FRESH_FROM ? nextFresh(best, n, lastSeenBefore(prompts, n)) : nextLive(best, n));
    }
    cache.days.push(summitLast(shuffle(picks, rng(hash(`geolinn:day:${n}`))), n));
  }
  return cache.days[day - 1];
}

/**
 * The History daily: seven history prompts a day, one per slot below, each
 * from a different family, and never the family of that day's history prompt
 * in the main daily. It started on HISTORY_DAILY_FROM, and like the main daily
 * it is replayed from its first day, so every explorer gets the same set.
 */
export const HISTORY_DAILY_FROM = 3;
// Every family that existed when it began (start days up to 4) is in from day one.
const HISTORY_DAILY_BASE = 4;
const HISTORY_SLOTS = ['people', 'people', 'lost', 'places', 'battles', 'wars', 'events'];
// From MAP_FROM, the second people slot is a tap-the-map prompt.
const HISTORY_SLOTS_MAP = ['people', 'map', 'lost', 'places', 'battles', 'wars', 'events'];
const historySlots = (day) => (day >= MAP_FROM ? HISTORY_SLOTS_MAP : HISTORY_SLOTS);
const HISTORY_THEME = {
  'h-uspres-era': 'people', 'h-leaders': 'people', 'h-rulers': 'people', 'h-people': 'people',
  'h-lost': 'lost', 'h-lost-era': 'lost', 'h-empire': 'lost', 'h-part': 'lost', 'h-formercap': 'lost',
  'h-ancient': 'places', 'h-ancient-country': 'places', 'h-heritage': 'places', 'h-heritage-country': 'places', 'h-olympics': 'places',
  'h-battle': 'battles', 'h-battle-era': 'battles', 'h-battle-place': 'battles', 'h-battle-war': 'battles',
  'h-war': 'wars', 'h-war-era': 'wars', 'h-war-place': 'wars',
  // Families that join on day 10.
  'h-people-from': 'people', 'h-people-era': 'people', 'h-lost-cont-era': 'lost', 'h-dynasty': 'lost', 'h-independence': 'lost',
  'h-part-more': 'lost', 'h-heritage-more': 'places', 'h-ancient-more': 'places',
  'h-battle-place-more': 'battles', 'h-battle-place-era': 'battles', 'h-battle-cont-era': 'battles',
};
// Historic sites were too frequent in the main daily; keep them modest here too.
const HISTORY_DAILY_BIAS = { 'h-heritage-country': 0.4, 'h-heritage': 0.6, 'h-ancient-country': 0.5 };
const historyCache = new WeakMap();

/** Which of the History daily's slots a history prompt fills. */
export const historyTheme = (family) => HISTORY_THEME[family] || 'events';

export function historyDayNumber(day = dayNumber()) {
  return day - HISTORY_DAILY_FROM + 1;
}

export function historyDailyPrompts(prompts, day) {
  if (day < HISTORY_DAILY_FROM) return [];
  let cache = historyCache.get(prompts);
  if (!cache) {
    const themes = {};
    const fams = new Map();
    for (const p of prompts) {
      if (p.cat !== 'history' && !(p.cat === 'map' && p.base === 'history')) continue;
      if (!fams.has(p.family)) fams.set(p.family, []);
      fams.get(p.family).push(p);
    }
    for (const [name, members] of [...fams.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
      members.sort((a, b) => (a.id < b.id ? -1 : 1));
      const weight = Math.pow(members.length, 0.5) * (HISTORY_DAILY_BIAS[name] ?? 1);
      const random = rng(hash(`geolinn:hd:${name}`));
      const tieBreak = rng(hash(`geolinn:hd:tie:${name}`))();
      const byEase = members.slice().sort((a, b) => (b.top || 0) - (a.top || 0) || (a.id < b.id ? -1 : 1));
      const half = Math.ceil(byEase.length / 2);
      const order = [...shuffle(byEase.slice(0, half), random), ...shuffle(byEase.slice(half), random)];
      // Families from before the History daily began are in from its first
      // day; one added later joins on its own start day.
      const since = Math.max(HISTORY_DAILY_FROM, ...members.map((p) => ((p.since || 1) <= HISTORY_DAILY_BASE ? 1 : p.since)));
      const theme = members[0].cat === 'map' ? 'map' : HISTORY_THEME[name] || 'events';
      (themes[theme] ||= []).push({ name, members: order, weight, pass: tieBreak / weight, since, uses: 0, joined: false });
    }
    cache = { themes, days: [] };
    historyCache.set(prompts, cache);
  }
  while (cache.days.length < day - HISTORY_DAILY_FROM + 1) {
    const n = HISTORY_DAILY_FROM + cache.days.length;
    const avoid = new Set(dailyPrompts(prompts, n).filter((p) => p.cat === 'history').map((p) => p.family));
    for (const fams of Object.values(cache.themes)) {
      const joining = fams.filter((f) => f.since === n && !f.joined && n > HISTORY_DAILY_FROM);
      if (!joining.length) continue;
      const active = fams.filter((f) => f.since < n);
      const low = active.length ? Math.min(...active.map((f) => f.pass)) : 0;
      for (const f of joining) f.pass = low + f.pass;
    }
    const used = new Set();
    const picks = [];
    for (const theme of historySlots(n)) {
      const fams = cache.themes[theme];
      if (!fams?.length) continue;
      let best = null;
      for (const f of fams) {
        if (used.has(baseFamily(f.name)) || f.since > n || !liveSize(f.members, n)) continue;
        // The main daily's history family sits out today, unless it's the only one left.
        const score = f.pass + (avoid.has(baseFamily(f.name)) ? 1e6 : 0);
        if (!best || score < best.score) best = { f, score };
      }
      if (!best) continue;
      const f = best.f;
      used.add(baseFamily(f.name));
      f.pass += 1 / (f.weight * Math.pow(liveSize(f.members, n) / f.members.length, 0.5));
      picks.push(n >= DAILY_FRESH_FROM ? nextFresh(f, n, lastSeenBefore(prompts, n, true)) : nextLive(f, n));
    }
    cache.days.push(summitLast(shuffle(picks, rng(hash(`geolinn:hd:day:${n}`))), n));
  }
  return cache.days[day - HISTORY_DAILY_FROM];
}

// Each weekday has its own pool. These families are part of the schedule:
// add new eligible families only with a future start day.
export const THEME_DAILY_FROM = 7; // Monday, 21 December 2026
// Special weeks start with Christmas & New Year 2026 (day 10, 24 December).
export const SPECIAL_FROM = 10;
const CAPITAL_FAMILIES = ['ci-capital', 'ci-regional', 'us-capital', 'h-formercap'];
const THEMED_WEEK = [
  { label: 'Empires and former states', families: ['h-lost', 'h-lost-era', 'h-empire', 'h-part', 'h-lost-cont-era', 'h-dynasty', 'h-part-more'] },
  { label: 'Capitals', families: CAPITAL_FAMILIES },
  { label: 'Rivers and lakes', families: ['n-river', 'n-river-country', 'n-lake', 'n-lake-country'] },
  { label: 'Wars and battles', matches: (p) => ['wars', 'battles'].includes(historyTheme(p.family)) },
  { label: 'Cities', matches: (p) => (p.cat === 'cities' && !CAPITAL_FAMILIES.includes(p.family)) || p.family.startsWith('us-city') },
  { label: 'Famous people', matches: (p) => historyTheme(p.family) === 'people' },
  { label: 'Islands and mountains', families: ['n-island', 'n-range', 'n-mountain', 'n-high', 'n-volcano', 'c-island', 'c-island-regions'] },
];

/**
 * Special weeks: holidays and big events. During one, the Themed daily takes
 * its theme instead of the weekday's. Dates that move are written out (not
 * worked out from calendars in the browser) so every device has the same days.
 * Weeks that overlap are joined ("Easter & Passover").
 */
const HOLIDAYS = {
  lny: { 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03', 2031: '01-23', 2032: '02-11', 2033: '01-31', 2034: '02-19', 2035: '02-08' },
  easter: { 2027: '03-28', 2028: '04-16', 2029: '04-01', 2030: '04-21', 2031: '04-13', 2032: '03-28', 2033: '04-17', 2034: '04-09', 2035: '03-25' },
  passover: { 2027: '04-22', 2028: '04-11', 2029: '03-31', 2030: '04-18', 2031: '04-08', 2032: '03-27', 2033: '04-14', 2034: '04-04', 2035: '04-24' },
  eid: { 2027: '03-09', 2028: '02-26', 2029: '02-14', 2030: '02-04', 2031: '01-24', 2032: '01-14', 2033: '01-03', 2034: '12-12', 2035: '12-01' },
  diwali: { 2027: '10-29', 2028: '10-17', 2029: '11-05', 2030: '10-26', 2031: '11-14', 2032: '11-02', 2033: '10-22', 2034: '11-10', 2035: '10-30' },
  vesak: { 2027: '05-20', 2028: '05-08', 2029: '05-27', 2030: '05-17', 2031: '05-06', 2032: '05-24', 2033: '05-13', 2034: '05-03', 2035: '05-22' },
};
const SPORTS = [
  ['wwc', "Women's World Cup", '2027-06-24'], ['olympics', 'Olympics', '2028-07-14'],
  ['winterolympics', 'Winter Olympics', '2030-02-01'], ['worldcup', 'World Cup', '2030-06-13'], ['olympics', 'Olympics', '2032-07-23'],
];
const NOT_TYPED = (p) => p.cat === 'map' || p.cat === 'picture' || /starting with|ending in|same letter|letters or|English name/.test(p.text);
const textIs = (re) => (p) => !NOT_TYPED(p) && re.test(p.text);
export const SPECIALS = {
  xmas: { label: 'Christmas & New Year', matches: textIs(/Nordic|Northern Europe|Norway|Sweden|Denmark|Finland|Iceland|Greenland|Arctic|Alps|Winter Olympics|Alaska|Vermont|Colorado|New England|Southern Hemisphere|composer|pope|only red and white|^Name a country (in Europe )?whose flag has (red|green) on it$|city in (Germany|Austria|Switzerland|Canada|Russia|Poland|Israel)|Russian regional capital|Russian is an official|mountain range in Europe|island in Europe/) },
  lny: { label: 'Lunar New Year', matches: textIs(/China|Chinese|Vietnam|Korea|Taiwan|Singapore|Mongolia|East Asia|Southeast Asia|Malaysia|dynast/) },
  halloween: { label: 'Halloween', matches: textIs(/Romania|Ireland|Irish|Scotland|Scottish|Mexico|Hungary|Wales|volcano|Slovakia|Czech|Haiti|Massachusetts|Louisiana|Transylvania/) },
  easter: { label: 'Easter', matches: textIs(/Italy|Italian|pope|Vatican|Israel|Greece|Greek|Ethiopia|Spain|Spanish|Philippines|Poland|Portugal|Chile|Oceania|Pacific|Byzantine|Roman/) },
  passover: { label: 'Passover', matches: textIs(/Israel|Egypt|Jordan|Middle East|Mesopotamia|pharaoh|Red Sea|Nile|Iraq|Syria|Lebanon|Babylon|ancient/) },
  eid: { label: 'Eid al-Fitr', matches: textIs(/Saudi|Turkey|Turkish|Egypt|Indonesia|Pakistan|Bangladesh|Iran|Iraq|Morocco|Arab|Middle East|North Africa|caliph|Ottoman|Malaysia|Jordan|Syria|Algeria|Tunisia/) },
  diwali: { label: 'Diwali', matches: textIs(/India|Indian|Nepal|Sri Lanka|Ganges|Himalaya|South Asia|Mughal|Bangladesh/) },
  vesak: { label: 'Vesak', matches: textIs(/Sri Lanka|Nepal|Thailand|Myanmar|Cambodia|Laos|Japan|Bhutan|Buddh|Southeast Asia|Himalaya|Mongolia|Korea|Vietnam/) },
  vaisakhi: { label: 'Vaisakhi', matches: textIs(/India|Indian|Pakistan|Punjab|Indus|Sikh|South Asia|Himalaya|Afghanistan|Mughal/) },
  nowruz: { label: 'Nowruz', matches: textIs(/Iran|Persia|Afghanistan|Tajikistan|Azerbaijan|Uzbekistan|Turkmenistan|Kazakhstan|Kyrgyzstan|Central Asia|Caspian|Silk|Iraq|Achaemenid|Sasanian/) },
  wwc: { label: "Women's World Cup", matches: textIs(/World Cup|Olympic|Brazil|South America/) },
  worldcup: { label: 'World Cup', matches: textIs(/World Cup|Olympic|Spain|Portugal|Morocco|Argentina|Uruguay|Paraguay|South America/) },
  olympics: { label: 'Olympics', matches: textIs(/Olympic|World Cup|Greece|Greek|ancient/) },
  winterolympics: { label: 'Winter Olympics', matches: textIs(/Winter Olympics|Olympic|Alps|France|Italy|mountain range in Europe|Nordic|Norway|Switzerland|Austria/) },
};
const DAY_MS = 86400000;
const dayOfDate = (iso) => Math.floor((Date.parse(`${iso}T00:00:00Z`) - LAUNCH) / DAY_MS) + 1;
const SPECIAL_DAYS = (() => {
  const spans = [];
  const span = (id, startIso, days, label = SPECIALS[id].label) => spans.push({ ids: [id], label, from: dayOfDate(startIso), to: dayOfDate(startIso) + days - 1 });
  const shift = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
  for (let y = 2026; y <= 2035; y++) {
    span('xmas', `${y}-12-24`, 9);
    span('halloween', `${y}-10-25`, 7);
    span('nowruz', `${y}-03-19`, 7);
    span('vaisakhi', `${y}-04-11`, 7);
    const at = (h) => HOLIDAYS[h][y] && `${y}-${HOLIDAYS[h][y]}`;
    if (at('lny')) span('lny', at('lny'), 7);
    if (at('easter')) span('easter', shift(at('easter'), -6), 7);
    if (at('passover')) span('passover', at('passover'), 7);
    if (at('eid')) span('eid', shift(at('eid'), -1), 7);
    if (at('diwali')) span('diwali', shift(at('diwali'), -3), 7);
    if (at('vesak')) span('vesak', shift(at('vesak'), -3), 7);
  }
  for (const [id, label, iso] of SPORTS) span(id, iso, 7, label);
  // Join weeks that overlap into one.
  spans.sort((a, b) => a.from - b.from);
  const joined = [];
  for (const s of spans) {
    const last = joined.at(-1);
    if (last && s.from <= last.to) {
      last.ids.push(...s.ids);
      last.label += ` & ${s.label}`;
      last.to = Math.max(last.to, s.to);
    } else joined.push({ ...s, ids: [...s.ids] });
  }
  return joined.filter((s) => s.to >= SPECIAL_FROM);
})();

/** The special week a day falls in: { key, ids, label, from, to }, or null. */
export function specialWeekFor(day) {
  const s = SPECIAL_DAYS.find((w) => day >= w.from && day <= w.to);
  return s ? { key: `${s.ids.join('+')}:${s.from}`, ...s } : null;
}

const weekdayTheme = (day) => THEMED_WEEK[new Date(LAUNCH + (day - 1) * DAY_MS).getUTCDay()];
const specialThemes = new Map();
const themeForDay = (day) => {
  const s = specialWeekFor(day);
  if (!s) return weekdayTheme(day);
  if (!specialThemes.has(s.key)) {
    const tests = s.ids.map((id) => SPECIALS[id].matches);
    specialThemes.set(s.key, { label: s.label, special: s.ids, matches: (p) => tests.some((f) => f(p)) });
  }
  return specialThemes.get(s.key);
};
export const themeDailyLabel = (day) => themeForDay(day).label;
export const themeDayNumber = (day) => day - THEME_DAILY_FROM + 1;
const themeCache = new WeakMap();

/** Replay the themed rotation independently. Least recently seen prompts go first. */
export function themeDailyPrompts(prompts, day) {
  if (day < THEME_DAILY_FROM) return [];
  let cache = themeCache.get(prompts);
  if (!cache) {
    const pools = new Map(THEMED_WEEK.map((t) => [
      t, prompts.filter((p) => t.families?.includes(p.family) || t.matches?.(p)),
    ]));
    // Special weeks' pools are filled the first time one comes up.
    pools.getOrFill = (t) => {
      if (!pools.has(t)) pools.set(t, prompts.filter((p) => t.families?.includes(p.family) || t.matches?.(p)));
      return pools.get(t);
    };
    cache = { days: [], pools, lastPlayed: new Map() };
    themeCache.set(prompts, cache);
  }
  while (cache.days.length < themeDayNumber(day)) {
    const n = THEME_DAILY_FROM + cache.days.length;
    const candidates = cache.pools.getOrFill(themeForDay(n))
      .filter((p) => (p.since || 1) <= n && isLive(p, n))
      .map((p) => ({ p, prev: cache.lastPlayed.get(p.id) ?? 0, tie: hash('geolinn:theme:' + n + ':' + p.id) }));
    candidates.sort((a, b) => a.prev - b.prev || a.tie - b.tie || (a.p.id < b.p.id ? -1 : 1));
    let picks = candidates.slice(0, PROMPTS_PER_GAME).map(({ p }) => p);
    // A special week mixes many families: one prompt from each a day, where it can.
    if (themeForDay(n).special) {
      const fams = new Set();
      const varied = [];
      for (const { p } of candidates) {
        if (varied.length >= PROMPTS_PER_GAME) break;
        if (fams.has(p.family)) continue;
        fams.add(p.family);
        varied.push(p);
      }
      for (const { p } of candidates) if (varied.length < PROMPTS_PER_GAME && !varied.includes(p)) varied.push(p);
      picks = varied;
    }
    for (const p of picks) cache.lastPlayed.set(p.id, n);
    cache.days.push(summitLast(shuffle(picks, rng(hash('geolinn:theme-order:' + n))), n));
  }
  return cache.days[themeDayNumber(day) - 1];
}

/**
 * Free roam: deal prompts so a player sees every prompt in their topics once
 * before any comes back. `state` is kept on the device:
 *   seen   { promptId: turn }  when each prompt was last dealt (or played in a daily)
 *   turn   counter, one step per round dealt
 *   starts { topicsKey: turn } where the current pass through those topics began
 * A prompt is fresh when it hasn't been seen since its topics' pass began.
 * When fewer than `count` are fresh, the fresh ones are dealt first, a new
 * pass begins, and the rest come from the prompts seen longest ago.
 * Families take turns weighted by how many fresh prompts they have left, so
 * a small family doesn't come round again and again, and one round holds at
 * most one prompt per family where it can.
 */
export function freeRoamPick(prompts, cats, count, state, random = Math.random, day = dayNumber()) {
  state.seen ||= {};
  state.starts ||= {};
  state.turn = (state.turn || 0) + 1;
  const turn = state.turn;
  const catKey = [...cats].sort().join(',');
  // Map questions are in Free roam before their first daily.
  const pool = prompts.filter((p) => cats.includes(p.cat) && ((p.since || 1) <= day || p.cat === 'map' || p.cat === 'picture') && !p.retired);
  const start = state.starts[catKey] || 0;
  const seenAt = (p) => state.seen[p.id] || 0;
  let fresh = pool.filter((p) => seenAt(p) < start || !state.seen[p.id]);
  const out = [];
  const take = (list, n) => {
    const byFam = new Map();
    for (const p of list) {
      if (out.includes(p)) continue;
      if (!byFam.has(p.family)) byFam.set(p.family, []);
      byFam.get(p.family).push(p);
    }
    const usedFams = new Set(out.map((p) => p.family));
    while (out.length < n && byFam.size) {
      let fams = [...byFam.entries()].filter(([f]) => !usedFams.has(f));
      if (!fams.length) fams = [...byFam.entries()];
      let total = 0;
      for (const [f, l] of fams) total += l.length * familyBias(f);
      let r = random() * total;
      let pick = fams[fams.length - 1];
      for (const fam of fams) {
        r -= fam[1].length * familyBias(fam[0]);
        if (r <= 0) { pick = fam; break; }
      }
      const [f, l] = pick;
      const i = Math.floor(random() * l.length);
      out.push(l[i]);
      l.splice(i, 1);
      if (!l.length) byFam.delete(f);
      usedFams.add(f);
    }
  };
  take(fresh, Math.min(count, fresh.length));
  if (out.length < count) {
    // Every prompt in these topics has come up: a new pass begins.
    state.starts[catKey] = turn;
    const rest = pool.filter((p) => !out.includes(p));
    // Seen longest ago first, but still mixed by family.
    rest.sort((a, b) => seenAt(a) - seenAt(b));
    take(rest.slice(0, Math.max(count * 4, Math.ceil(rest.length / 2))), count);
  }
  for (const p of out) state.seen[p.id] = turn;
  return out;
}

/** Mark prompts (a daily's, say) as seen, so free roam deals them last. */
export function markSeen(state, ids) {
  state.seen ||= {};
  state.turn = (state.turn || 0) + 1;
  for (const id of ids) state.seen[id] = state.turn;
}

/** Random prompts for free play (tests and older callers): one fresh state, or a set of recent ids. */
export function randomPrompts(prompts, cats, count, recent = new Set(), random = Math.random) {
  const state = { seen: {}, turn: 1, starts: {} };
  for (const id of recent) state.seen[id] = 1;
  return freeRoamPick(prompts, cats, count, state, random);
}
