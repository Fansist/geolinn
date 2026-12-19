// Builds the translation of every prompt from pieces.
//
// Most prompts are "Name"/"Tap" + an object phrase, and most object phrases
// are a head ("a country"), an optional place ("in France", "that borders
// France", "from France") and an optional condition ("starting with B",
// "whose flag has red on it", "in the 1500s"). Each piece is translated once
// (heads.mjs, mods.mjs, places.mjs); phrases that don't split this way are
// translated whole (phrases-*.mjs). Hints are translated whole (hints.mjs).
//
// Languages, in column order: es pt fr de id ru el hi he.

import { HEADS } from './heads.mjs';
import { MODS, MOD_PATTERNS } from './mods.mjs';
import { PLACES } from './places.mjs';
import { PHRASES } from './phrases.mjs';
import { HINTS } from './hints.mjs';
import { VERBS } from './verbs.mjs';

export const LANGS = ['es', 'pt', 'fr', 'de', 'id', 'ru', 'el', 'hi', 'he'];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const alt = (keys) => [...keys].sort((a, b) => b.length - a.length).map(esc).join('|');

const HEAD_RE = alt(Object.keys(HEADS));
const PLACE_RE = alt(PLACES.keys());
const PHRASE_RE = new RegExp(`^(${HEAD_RE})(?: (?:(in|of|from) )?(${PLACE_RE}))?(?: (.+))?$`);
// Heads whose place is a US state when the name is both (Georgia).
const US_HEADS = new Set(['a city', 'a state that borders']);

/** The condition after the head: a fixed one, or one with a letter or ending. */
function modFor(text) {
  if (MODS[text]) return { row: MODS[text], vars: {} };
  for (const [re, row] of MOD_PATTERNS) {
    const m = re.exec(text);
    if (m) return { row, vars: { ...m.groups } };
  }
  return null;
}

/** Fills {x} in a translated piece; a piece may vary by the head's gender. */
function pick(piece, gender) {
  if (piece == null) return null;
  if (typeof piece === 'string') return piece;
  return piece[gender] ?? piece.f ?? piece.m ?? piece.n;
}

const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));

/** One object phrase in one language, or null when a piece is missing. */
export function objectPhrase(english, lang) {
  const whole = PHRASES[english];
  if (whole) return whole[lang] ?? null;
  const m = PHRASE_RE.exec(english);
  if (!m) return null;
  const [, headKey, prep, placeKey, modText] = m;
  const head = HEADS[headKey][lang];
  if (!head) return null;
  const [headText, gender] = head;
  let text = headText;
  let placeForm = null;
  if (placeKey) {
    if (!prep && !headKey.endsWith('borders')) return null;
    const key = US_HEADS.has(headKey) && PLACES.has(`${placeKey}#us`) ? `${placeKey}#us` : placeKey;
    const place = PLACES.get(key)[lang];
    if (!place) return null;
    const role = prep === 'from' ? 'from' : headKey.endsWith('borders') ? 'with' : 'in';
    placeForm = place[role];
    if (text.includes('{P}')) text = text.replace('{P}', placeForm), (placeForm = null);
  }
  let mod = null;
  if (modText) {
    const found = modFor(modText);
    if (!found) return null;
    mod = pick(found.row[lang], gender);
    if (mod == null) return null;
    mod = fill(mod, found.vars);
  }
  if (lang === 'hi') {
    // Hindi puts places and time before the noun, clauses after it.
    const before = [];
    if (placeForm) before.push(placeForm);
    let after = '';
    if (mod) {
      if (mod.startsWith('^')) before.push(mod.slice(1));
      else after = mod;
    }
    return [...before, text].join(' ') + (after ? '¦' + after : '');
  }
  if (placeForm) text += ' ' + placeForm;
  if (mod) text += mod.startsWith(',') ? mod : ' ' + mod;
  return text;
}

/** A whole prompt ("Name a city in France") in one language, or null. */
export function promptText(english, lang) {
  const m = /^(Name|Tap) (.+)$/.exec(english);
  if (!m) return null;
  const obj = objectPhrase(m[2], lang);
  if (obj == null) return null;
  // In Hindi a trailing clause (after ¦) follows the verb.
  const [x, y = ''] = obj.split('¦');
  const verb = VERBS[m[1]][lang];
  const out = verb.includes('{y}') ? verb.replace('{x}', x).replace('{y}', y) : verb.replace('{x}', x) + y;
  return out.replace(/\s+,/g, ',').replace(/\s{2,}/g, ' ').trim();
}

export function hintText(english, lang) {
  return HINTS[english]?.[lang] ?? null;
}
