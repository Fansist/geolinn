// Places the atlas doesn't list: towns too small for it, and lesser islands,
// lakes, rivers, mountains and so on. There are far more of them than a phone
// should download, so they are dealt out over about a thousand small files by
// the first letters of their names (data/more/, built by
// tools/build-gazetteer.mjs), and one is only fetched when a guess isn't in the atlas.

import { key, looseKey, editDistance, skeleton, hash } from './text.js';
import { cityContinents, weightOf } from './engine.js';

const KINDS = new Set(['city', 'island', 'lake', 'river', 'mountain', 'range', 'waterfall', 'desert', 'peninsula', 'bay', 'strait', 'sea', 'plateau']);
// Prompts about capitals or hand-tagged cities: a small town can't be an answer.
const NEVER = ['capital', 'regionalCapital', 'stateCapital', 'tag', 'anyTag', 'names'];

/** Whether a smaller place could answer a prompt. */
export const moreApplies = (p) => p.rule.kinds.some((k) => KINDS.has(k)) && !NEVER.some((w) => p.rule.where?.[w] != null);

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
 */
export function parsePlace(line, atlas) {
  const [name, al, kinds, cs, admin1, ct, size, lat, lon, volcano, fame] = line.split('\t');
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

/** The best of several places: one known by that very name first, then the best known, then the biggest. */
const ownName = (h) => Number(key(h.label) === h.e.k || h.label === h.e.local);
const biggest = (hits) => hits.sort((a, b) => ownName(b) - ownName(a) || b.e.fame - a.e.fame || (b.e.pop || 0) - (a.e.pop || 0))[0];

/**
 * Match a guess against the lines of its shards. 'correct' when a place of that
 * name fits the rule, 'wrong' when the name is only known for something that
 * doesn't, otherwise null. One slip is forgiven in longer names that fit.
 */
export function matchPlaces(atlas, rule, guess, lines) {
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
      const npk = placeKey(label, atlas.lang);
      if (nk === k || npk === pk) {
        for (const e of parsePlace(line, atlas)) hits.push({ e, label });
        break;
      }
      if (slips && (oneSlip(k, nk) || skeleton(nk) === sk || (pk.length >= 8 && oneSlip(pk, npk)))) {
        for (const e of parsePlace(line, atlas)) near.push({ e, label });
        break;
      }
    }
  }
  const fits = (h) => rule.test(h.e, h.label);
  const right = hits.filter(fits);
  if (right.length) return { status: 'correct', via: 'exact', ...biggest(right) };
  if (hits.length) return { status: 'wrong', via: 'exact', ...biggest(hits) };
  const close = near.filter(fits);
  return close.length ? { status: 'correct', via: 'fuzzy', ...biggest(close) } : null;
}

// -------------------------------------------------------------- fetching

const shards = new Map(); // number -> Promise of its lines

/** The lines of the file a guess would be in. */
function linesFor(guess, lang, version, ms) {
  const n = shardOf(placeKey(guess, lang));
  if (!shards.has(n)) {
    const url = new URL(`../data/more/${n}.json?v=${version}`, import.meta.url);
    shards.set(n, fetch(url, { signal: AbortSignal.timeout?.(ms) }).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    }).catch((err) => {
      shards.delete(n);
      throw err;
    }));
  }
  return shards.get(n);
}

/** Look a guess up among the smaller places. Resolves to a match, or null (also when offline). */
export async function lookUp(atlas, rule, guess, version, ms = 4000) {
  try {
    return matchPlaces(atlas, rule, guess, await linesFor(guess, atlas.lang, version, ms));
  } catch {
    return null;
  }
}

/** Fetch a guess's file ahead, while the guess is still being typed. */
export function warmUp(text, lang, version) {
  if (placeKey(text, lang).length >= 4) linesFor(text, lang, version, 8000).catch(() => {});
}
