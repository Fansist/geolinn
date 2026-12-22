// The Lost empires rounds: states of the past to name from their outline, or to
// find on a map of the world as it was in one year. There is one right answer,
// so points are for speed, like in the Outline daily.
//
// data/empires.json lists the states from easy to hard (tools/build-empires.py):
//   n name   c its middle [lon, lat]   s first and last year   k continents
//   i 1 for nothing but small islands
//   y, p     the year of its outline, and the file it's in (shapes-<p>.json)
//   t        maps to find it on: [year, ids of its shapes, view]
//   a        other states that covered the same ground: also right
//   ok, nr   today's countries there: right as an answer, or a nudge

import { matchGuess, compileRule, wayTo } from './engine.js';
import { key, normalize, rng, hash, shuffle } from './text.js';

export const EMPIRE_FROM = 8; // Tuesday, 22 December 2026
export const EMPIRES_PER_DAY = 7;
export const MAX_TAPS = 3;
const MIN_OF_A_KIND = 2; // outlines, and maps, in a day

/** Every round there is: x-prussia-o is its outline, x-prussia-1783 finding it on the map of 1783. */
export function empireRounds(states) {
  const out = [];
  for (const s of states) {
    const base = {
      cat: 'empire', family: 'empire', hint: '', n: 1, empire: s,
      rule: { kinds: ['pastcountry'], where: { names: [s.n, ...(s.a || [])] } },
    };
    if (s.p != null) out.push({ ...base, id: `x-${key(s.n)}-o`, text: 'Name this empire or country', year: s.y, shape: { file: s.p, name: s.n } });
    for (const [year, shapes, view] of s.t || []) out.push({ ...base, id: `x-${key(s.n)}-${year}`, text: s.n, year, find: { shapes, view } });
  }
  return out;
}

const LEVELS = EMPIRES_PER_DAY; // round 1 takes a state from the easiest seventh of the list, and so on
const level = (states, i) => states.slice(Math.round((i * states.length) / LEVELS), Math.round(((i + 1) * states.length) / LEVELS));

/** The round for a state: its outline or a map, whichever is wanted if it has both. */
function roundId(s, outline, turn) {
  if (s.p != null && (outline || !s.t)) return `x-${key(s.n)}-o`;
  return `x-${key(s.n)}-${s.t[turn % s.t.length][0]}`;
}

/**
 * The day's seven rounds, from easy to hard, outlines and maps in turn. Each
 * level runs through all of its states (about seven weeks) before one comes
 * back, and then it's the other kind of round. Some states have only one kind,
 * so a day short of outlines or of maps swaps some of the others.
 */
export function empireDailyIds(states, day) {
  const n = day - EMPIRE_FROM;
  if (n < 0 || !states?.length) return [];
  const picks = Array.from({ length: EMPIRES_PER_DAY }, (_, i) => {
    const list = shuffle(level(states, i), rng(hash(`geolinn:empires:${i}`)));
    const turn = Math.floor(n / list.length);
    const s = list[n % list.length];
    return { s, turn, outline: s.p != null && (!s.t || (n + i + turn) % 2 === 0) };
  });
  for (const outline of [true, false]) {
    let short = MIN_OF_A_KIND - picks.filter((x) => x.outline === outline).length;
    for (const x of picks) if (short > 0 && x.outline !== outline && x.s.p != null && x.s.t) [x.outline, short] = [outline, short - 1];
  }
  return picks.map((x) => roundId(x.s, x.outline, x.turn));
}

export const empireDayNumber = (day) => day - EMPIRE_FROM + 1;

/** Seven random rounds, from easy to hard, leaving out the states in `seen` (their keys) while there are others. */
export function randomEmpires(states, seen = [], random = Math.random) {
  const old = new Set(seen);
  const first = random() < 0.5 ? 0 : 1;
  return Array.from({ length: EMPIRES_PER_DAY }, (_, i) => {
    const all = level(states, i);
    const fresh = all.filter((s) => !old.has(key(s.n)));
    const list = fresh.length ? fresh : all;
    const s = list[Math.floor(random() * list.length)];
    return roundId(s, (i + first) % 2 === 0, Math.floor(random() * 6));
  });
}
/** The file a round draws: a map of its year, or the outlines its own is among. */
export const roundFile = (p) => `data/empires/${p.find ? p.year : `shapes-${p.shape.file}`}.json`;

/** The state a round is about, as `seen` keeps it. */
export const stateKey = (id) => id.replace(/^x-|-(?:o|-?\d+)$/g, '');

const TODAY = compileRule({ kinds: ['country', 'territory'] });
const ANY = compileRule({ kinds: ['pastcountry', 'country', 'territory'] });
const ANY_STATE = compileRule({ kinds: ['pastcountry'] });

// The words around a state's name: "the Mughals", "Mughal", "Mughal dynasty" are all the Mughal Empire.
const AROUND = /\b(?:the|of|empire|kingdom|dynasty|caliphate|sultanate|khanate|khaganate|republic|(?:grand )?(?:duchy|principality)|emirate|tsardom|shogunate|civili[sz]ation|commonwealth|confederation|confederacy|states?)\b/g;
function core(name) {
  const words = normalize(name).replace(AROUND, ' ').replace(/\s+/g, ' ').trim();
  return words.length > 4 ? words.replace(/s$/, '') : words;
}

/** Whether the guess is the exact name of some other state than the one asked for. */
function isOther(atlas, rule, guess) {
  const m = matchGuess(atlas, ANY_STATE, guess);
  return m.status === 'correct' && m.via === 'exact' && !rule.test(m.e);
}

/**
 * What a guess comes to: 'correct', 'near' (a country of today in the same
 * place), 'wrong' (another state or country, `e`) or 'unknown'.
 */
export function matchEmpire(atlas, p, rule, guess) {
  const m = matchGuess(atlas, rule, guess);
  if (m.status === 'correct' || m.status === 'empty' || m.status === 'excluded') return m;
  const said = core(guess);
  if (said && !isOther(atlas, rule, guess) && [p.empire.n, ...(p.empire.a || [])].some((n) => core(n) === said)) {
    return { ...m, status: 'correct', via: 'exact' };
  }
  const today = matchGuess(atlas, TODAY, guess);
  if (today.status === 'correct') {
    if (p.empire.ok?.includes(today.e.a2)) return today;
    if (p.empire.nr?.includes(today.e.a2)) return { ...today, status: 'near' };
  }
  const other = matchGuess(atlas, ANY, guess);
  return other.status === 'correct' ? { ...other, status: 'wrong' } : { ...m, status: m.status === 'wrong' ? 'wrong' : 'unknown' };
}

/**
 * From a wrong guess to the answer: { km, bearing, dir } as in wayTo, plus
 * `here` when they were in the same place at another time. Null if nobody
 * knows where the guess was.
 */
export function wayToEmpire(atlas, states, p, e) {
  let from = null;
  if (e?.kind === 'pastcountry') {
    const s = states.find((x) => x.n === e.name);
    const c = !s && atlas.countryBy2.get(e.ccs?.[0]);
    from = s ? { lon: s.c[0], lat: s.c[1] } : c ? { lon: c.lon, lat: c.lat } : null;
  } else if (e?.lat != null) from = { lon: e.lon, lat: e.lat };
  if (!from) return null;
  const [lon, lat] = p.empire.c;
  const way = wayTo(from, { lon, lat });
  return { ...way, here: way.km < 300 };
}
