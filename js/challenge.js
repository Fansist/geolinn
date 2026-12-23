// Challenge links: a round's prompts and one player's results, packed into the
// URL (?c=...), so a friend can play the same seven prompts and compare.
// No server is involved. Links come from other people, so decoding checks
// every field and anything that doesn't fit is rejected.

import { TIERS, FOUND } from './tiers.js';
import { nameProblem } from './nickname.js';

const MODES = new Set(['daily', 'hdaily', 'tdaily', 'odaily', 'edaily', 'efree', 'free', 'challenge']);
const KNOWN_TIERS = new Set([...TIERS, FOUND].map((t) => t.id));
const MAX_PROMPTS = 7;
const MAX_ANSWER = 80;
const MAX_NAME = 24;
const MAX_POINTS = 300; // a buried treasure on a daily's last question, which counts double

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(token) {
  const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

const clean = (s, max) => String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, max);

/** Pack a finished round: { mode, day, name, ids, results: [{ points, tier, answer }] }. */
export function encodeChallenge({ mode, day, name, ids, results }) {
  return toBase64Url(JSON.stringify({
    v: 1,
    m: mode,
    d: day || undefined,
    n: name ? clean(name, MAX_NAME) : undefined,
    i: ids,
    p: results.map((r) => r.points),
    t: results.map((r) => r.tier || ''),
    a: results.map((r) => (r.answer ? clean(r.answer, MAX_ANSWER) : '')),
  }));
}

/**
 * Unpack a challenge token. `knownIds` is the set of prompt ids this build has.
 * Returns null for anything malformed.
 */
export function decodeChallenge(token, knownIds) {
  try {
    if (typeof token !== 'string' || !token || token.length > 4000 || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
    const o = JSON.parse(fromBase64Url(token));
    if (!o || o.v !== 1 || !MODES.has(o.m)) return null;
    const ids = o.i;
    if (!Array.isArray(ids) || !ids.length || ids.length > MAX_PROMPTS) return null;
    if (!ids.every((id) => typeof id === 'string' && knownIds.has(id)) || new Set(ids).size !== ids.length) return null;
    const n = ids.length;
    if (![o.p, o.t, o.a].every((x) => Array.isArray(x) && x.length === n)) return null;
    if (!o.p.every((x) => Number.isInteger(x) && x >= 0 && x <= MAX_POINTS)) return null;
    if (!o.t.every((x) => x === '' || (typeof x === 'string' && KNOWN_TIERS.has(x)))) return null;
    if (!o.a.every((x) => typeof x === 'string')) return null;
    const day = o.d == null ? null : o.d;
    if (day != null && !(Number.isInteger(day) && day >= 1 && day <= 100000)) return null;
    if (o.n != null && typeof o.n !== 'string') return null;
    return {
      mode: o.m === 'challenge' ? 'free' : o.m,
      day,
      name: o.n && !nameProblem(clean(o.n, MAX_NAME), MAX_NAME) ? clean(o.n, MAX_NAME) : null, // a rude one is "Your friend"
      ids,
      results: ids.map((id, k) => ({
        id,
        points: o.p[k],
        tier: o.t[k] || null,
        answer: clean(o.a[k], MAX_ANSWER) || null,
      })),
    };
  } catch {
    return null;
  }
}
