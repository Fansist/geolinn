// Places the atlas doesn't list: towns too small for it, and lesser islands,
// lakes, rivers, mountains and so on. There are far more of them than a phone
// should download, so they are dealt out over about a thousand small files by
// the first letters of their names (data/more/, built by
// tools/build-gazetteer.mjs), and one is only fetched when a guess isn't in the atlas.
// The same files hold the other names of the cities the atlas does have.

import { key, looseKey, editDistance, rewordings, skeleton, hash } from './text.js';
import { KNOWN_BY_NAME, cityContinents, placedIn, weightOf } from './engine.js';
import { fileUrl } from './files.js';

const KINDS = new Set(['city', 'island', 'lake', 'river', 'mountain', 'range', 'waterfall', 'desert', 'peninsula', 'bay', 'strait', 'sea', 'plateau']);
// Prompts about capitals or hand-tagged cities: a small town can't be an answer.
const NEVER = ['capital', 'regionalCapital', 'stateCapital', 'tag', 'anyTag', 'names'];

/** Whether a smaller place could answer a prompt. */
export const moreApplies = (p) => p.rule.kinds.some((k) => KINDS.has(k)) && !NEVER.some((w) => p.rule.where?.[w] != null);
/** Whether a guess is worth looking up: a capital may be known by another name (Adrianople). */
export const lookUpApplies = (p) => moreApplies(p) || p.rule.kinds.includes('city');

export const SHARDS = 1024;
/** A name without words like "Lake" or "River" (or whole, when nothing much is left). */
export function placeKey(name, lang = null) {
  const lk = looseKey(name, lang);
  return lk.length >= 3 ? lk : key(name);
}
/** The number of the file a name is in: names that start with the same four letters share one. */
export const shardOf = (placeK) => hash(placeK.slice(0, 4)) % SHARDS;

const split = (v, by) => (v ? v.split(by) : []);

/**
 * One line of a shard as atlas entries (a volcanic island is an island and a
 * mountain). Tab-separated: name, other names, kinds, countries, US state,
 * continents, population or height, latitude, longitude, volcano, fame.
 * A name in one of the game's languages starts with its code: "ru:Озеро Шейвер".
 * Another name of a city in the atlas has "=" and the city's name for its kinds:
 * "Corinth", "", "=Kórinthos", "GR", "ESYE25". That gives the atlas's own entry.
 */
export function parsePlace(line, atlas) {
  const [name, al, kinds, cs, admin1, ct, size, lat, lon, volcano, fame] = line.split('\t');
  if (kinds[0] === '=') {
    const k = key(kinds.slice(1));
    const city = (atlas.index.get(k) || []).find(({ e }) => e.kind === 'city' && e.k === k && e.cc === cs && (e.admin1 || '') === (admin1 || ''));
    return city ? [city.e] : [];
  }
  const aliases = [];
  let local = '';
  for (const a of split(al, '|')) {
    const m = /^([a-z]{2}):(.+)$/.exec(a);
    if (m && m[1] === atlas.lang) local = m[2];
    aliases.push(m ? m[2] : a);
  }
  const ccs = split(cs, ' ');
  const at = lat ? [Number(lat), Number(lon)] : [null, null];
  return kinds.split(' ').map((kind) => {
    const e = {
      kind, name, aliases, ccs, k: key(name), fame: Number(fame) || 1, lat: at[0], lon: at[1], flags: 0, tags: [], more: true,
      conts: ct ? ct.split(' ') : kind === 'city'
        ? cityContinents(new Map([[ccs[0], atlas.countryBy2.get(ccs[0])?.conts || []]]), ccs[0], at[0], at[1])
        : [...new Set(ccs.flatMap((cc) => atlas.countryBy2.get(cc)?.conts || []))],
    };
    if (kind === 'city') Object.assign(e, { cc: ccs[0], admin1, pop: Number(size) || 0 });
    else Object.assign(e, { elev: Number(size) || 0, volcano: volcano === '1' });
    if (local) Object.assign(e, { local, localNames: [local] });
    e.w = weightOf(e.fame, kind);
    return e;
  });
}

/** The best of several places: a city of the atlas first, then one known by that very name, then the best known, then the biggest. */
const ownName = (h) => Number(key(h.label) === h.e.k || h.label === h.e.local);
const biggest = (hits) => hits.sort((a, b) => Number(!!a.e.more) - Number(!!b.e.more) || ownName(b) - ownName(a) || b.e.fame - a.e.fame || (b.e.pop || 0) - (a.e.pop || 0))[0];
/** The same, among the names spelled just as typed if there are any ("Mont Saint-Michel" isn't Saint-Michel). */
const closest = (hits, k) => {
  const typed = hits.filter((h) => key(h.label) === k);
  return biggest(typed.length ? typed : hits);
};

/**
 * Match a guess against the lines of its shards. 'correct' when a place of that
 * name fits the rule, 'wrong' when the name is only known for something that
 * doesn't, otherwise null. One slip is forgiven in longer names that fit.
 * With `inside`, only places that pass that test are looked at.
 */
export function matchPlaces(atlas, rule, guess, lines, inside = null) {
  const k = key(guess);
  const pk = placeKey(guess, atlas.lang);
  const hits = [];
  const near = [];
  const sk = skeleton(k);
  const slips = k.length >= 8 && rule.guessOk(guess);
  const oneSlip = (a, b) => Math.abs(a.length - b.length) <= 1 && editDistance(a, b, 1) <= 1;
  for (const line of lines) {
    const names = [line.slice(0, line.indexOf('\t'))];
    const rest = line.slice(names[0].length + 1);
    for (const a of split(rest.slice(0, rest.indexOf('\t')), '|')) names.push(a.replace(/^[a-z]{2}:/, ''));
    for (const label of names) {
      const nk = key(label);
      // Å is a village in Norway, but "a" isn't an answer.
      if (nk.length === 1 && guess.trim().toLowerCase() !== label.toLowerCase()) continue;
      const npk = placeKey(label, atlas.lang);
      if (nk === k || npk === pk) {
        for (const e of parsePlace(line, atlas)) if (!inside || inside(e)) hits.push({ e, label });
        break;
      }
      if (slips && (oneSlip(k, nk) || skeleton(nk) === sk || (pk.length >= 8 && oneSlip(pk, npk)))) {
        for (const e of parsePlace(line, atlas)) if (!inside || inside(e)) near.push({ e, label });
        break;
      }
    }
  }
  const fits = (h) => rule.test(h.e, h.label);
  const right = hits.filter(fits);
  if (right.length) return { status: 'correct', via: 'exact', ...closest(right, k) };
  if (hits.length) return { status: 'wrong', via: 'exact', ...closest(hits, k) };
  const close = near.filter(fits);
  return close.length ? { status: 'correct', via: 'fuzzy', ...biggest(close) } : null;
}

// -------------------------------------------------------------- fetching

const shards = new Map(); // number -> Promise of its lines

/** The lines of the file a guess would be in. */
function linesFor(guess, lang, ms) {
  const n = shardOf(placeKey(guess, lang));
  if (!shards.has(n)) {
    shards.set(n, fetch(fileUrl(`data/more/${n}.json`), { signal: AbortSignal.timeout?.(ms) }).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    }).catch((err) => {
      shards.delete(n);
      throw err;
    }));
  }
  return shards.get(n);
}

/** The ways to read a guess here: as typed, spelled out ("Marsh Isl"), and as a place and where it is ("Shaver Lake, California"). */
export const readings = (atlas, guess) => [
  { name: guess }, ...rewordings(guess).map((name) => ({ name })), ...placedIn(atlas, guess),
];

/** Look a guess up among the smaller places. Resolves to a match, or null (also when offline). */
export async function lookUp(atlas, rule, guess, ms = 4000) {
  let best = null;
  for (const { name, inside } of readings(atlas, guess)) {
    let m = null;
    try {
      m = matchPlaces(atlas, rule, name, await linesFor(name, atlas.lang, ms), inside);
    } catch {
      return best;
    }
    if (m?.status === 'correct') return m;
    best ||= m;
  }
  return best;
}

/**
 * What a guess comes to with both answers in: `m` from the atlas, `found` from
 * the smaller places. A well-known name that was typed right isn't a slip for a
 * village: Hong Kong isn't Honglong.
 */
export function settle(m, found) {
  if (found?.status !== 'correct') return m.status === 'unknown' && found ? found : m;
  if (m.status === 'correct') return found.via === 'exact' ? found : m;
  return m.status === 'wrong' && m.via === 'exact' && m.e.fame >= KNOWN_BY_NAME && found.via === 'fuzzy' ? m : found;
}

/** Fetch a guess's file ahead, while the guess is still being typed. */
export function warmUp(text, lang) {
  if (placeKey(text, lang).length >= 4) linesFor(text, lang, 8000).catch(() => {});
}
