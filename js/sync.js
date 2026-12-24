// Saved progress. A device that is logged in (js/login.js) holds a random
// 12-character key, and its progress is kept in the database under that key's
// login. Before there were logins, players typed such a key on their other
// devices themselves: a "sync code". Those still work. The database stores
// only a hash of each key (see supabase/schema.sql, "Logins").

import { call } from './crowd.js';

const CODE_KEY = 'geolinn:sync';
const GUEST_KEY = 'geolinn:guest';
// Crockford-style alphabet: no I, L, O or U, so codes are easy to read aloud.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LENGTH = 12; // 60 random bits

/** A new random key, like 7KQ2M9XD4TRB. */
export function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(LENGTH));
  return [...bytes].map((b) => ALPHABET[b & 31]).join('');
}

/** Tidy the sync code someone typed: capitals, no spaces or dashes, look-alike letters fixed. Null if it can't be a code. */
export function cleanCode(text) {
  const c = String(text || '').toUpperCase().replace(/[\s-]+/g, '').replace(/[OIL]/g, (ch) => (ch === 'O' ? '0' : '1'));
  return c.length === LENGTH && [...c].every((ch) => ALPHABET.includes(ch)) ? c : null;
}

export function savedCode() {
  try {
    return cleanCode(localStorage.getItem(CODE_KEY));
  } catch {
    return null;
  }
}

export function rememberCode(code) {
  try {
    if (code) localStorage.setItem(CODE_KEY, code);
    else localStorage.removeItem(CODE_KEY);
  } catch {
    /* saving is blocked: it can't be remembered */
  }
}

/** The progress a key opens: { state, version, login }, or null when the key opens nothing (any more). */
export function loadProgress(code) {
  return call('load_progress', { p_code: code }, 10000);
}

/**
 * Save progress under a key over `version` (0 is the first time). Resolves the
 * new version, or null if another device saved first (or, for 0, the key is taken).
 */
export function saveProgress(code, state, version) {
  return call('save_progress', { p_code: code, p_state: state, p_version: version }, 15000);
}

// Someone who logs in on a shared device can leave the progress already on it
// out of their login. It is set aside, and comes back when they log out.

export function setAside(guest) {
  localStorage.setItem(GUEST_KEY, JSON.stringify(guest)); // throws if there's no room: then nothing is replaced
}

/** What was set aside, or null. It is given back once. */
export function takeGuest() {
  try {
    const guest = JSON.parse(localStorage.getItem(GUEST_KEY));
    localStorage.removeItem(GUEST_KEY);
    return guest && typeof guest === 'object' ? guest : null;
  } catch {
    return null;
  }
}
