// Sync codes: an optional way to carry progress between devices with no
// account, email or name. A device makes a random 12-character code; typing it
// on another device links the two. The database stores only a hash of the code
// and the saved progress (see supabase/schema.sql, "Sync codes").

import { call } from './crowd.js';

const CODE_KEY = 'geolinn:sync';
// Crockford-style alphabet: no I, L, O or U, so codes are easy to read aloud.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LENGTH = 12; // 60 random bits

/** A new random sync code, like 7KQ2-M9XD-4TRB. */
export function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(LENGTH));
  return [...bytes].map((b) => ALPHABET[b & 31]).join('');
}

/** Tidy what someone typed: capitals, no spaces or dashes, look-alike letters fixed. Null if it can't be a code. */
export function cleanCode(text) {
  const c = String(text || '').toUpperCase().replace(/[\s-]+/g, '').replace(/[OIL]/g, (ch) => (ch === 'O' ? '0' : '1'));
  return c.length === LENGTH && [...c].every((ch) => ALPHABET.includes(ch)) ? c : null;
}

export const showCode = (code) => (code ? code.match(/.{1,4}/g).join('-') : '');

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
    /* private mode: linked for this visit only */
  }
}

/** The progress saved under a code: { state, version }, or null when no such code exists. */
export function loadProgress(code) {
  return call('load_progress', { p_code: code }, 10000);
}

/**
 * Save progress under a code over `version` (0 makes a new code). Resolves the
 * new version, or null if another device saved first (or, for 0, the code is taken).
 */
export function saveProgress(code, state, version) {
  return call('save_progress', { p_code: code, p_state: state, p_version: version }, 15000);
}

/** Delete everything saved under a code. */
export function deleteProgress(code) {
  return call('delete_progress', { p_code: code }, 10000);
}
