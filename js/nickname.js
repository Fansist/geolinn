// Nicknames and group names for friend groups, checked the same way here and
// in the database (supabase/schema.sql, private.valid_label): the regular
// expressions below are copied there, and tools/test-core.mjs checks the two
// match.
//
// A name is 1 to 16 characters (24 for a group): letters of any alphabet,
// digits, spaces and . _ ' - . Rude words are caught in plain and l33t
// spellings, stretched out ("fuuuck"), spaced out ("d i c k") and as part of
// a longer name, without catching Scunthorpe, Montenegro or Pakistan.

export const NICK_MAX = 16;
export const GROUP_NAME_MAX = 24;

// Rude anywhere in the letters of a name. [word, letter it may not follow]
const PARTS = [
  ['fuck'], ['fvck'], ['fcuk'], ['phuck'], ['shit', 'o'], ['cunt', 's'], ['bitch'], ['biatch'], ['nigg'],
  ['faggot'], ['fagot'], ['whore'], ['slut'], ['porn'], ['penis'], ['vagina'], ['dildo'], ['jizz'],
  ['wank', 's'], ['twat'], ['retard'], ['hitler'], ['pussy'], ['asshole'], ['arsehole'], ['dickhead'],
  ['bastard'], ['bollock'], ['cocksuck'], ['blowjob'], ['handjob'], ['boob'], ['sexy'], ['kkk'],
  ['tranny'], ['incest'], ['pedophil'], ['paedophil'], ['molest'], ['killyourself'], ['cumshot'],
  ['jerkoff'], ['masturbat'], ['orgasm'], ['ejaculat'], ['testicle'], ['scrotum'], ['xxx'], ['skank'],
  ['terrorist'], ['titties'],
];
// Rude only as a whole word (or the whole name): "Dick" but not "Dickens".
const WORDS = [
  'ass', 'arse', 'anal', 'anus', 'cum', 'cock', 'dick', 'dik', 'fag', 'sex', 'tit', 'titty', 'rape', 'raped',
  'raping', 'rapist', 'fk', 'fck', 'stfu', 'wtf', 'kys', 'hoe', 'piss', 'pissed', 'spic', 'chink', 'gook',
  'coon', 'dyke', 'homo', 'paki', 'negro', 'tard', 'prick', 'knob', 'minge', 'thot', 'milf', 'boner', 'nazi',
  'horny', 'nude', 'slag', 'isis', 'jihad', 'kike', 'beaner', 'wetback', 'admin', 'moderator', 'geolinn',
];

const stretch = (word) => [...word].map((ch) => `${ch}+`).join('');
/** Copied into private.valid_label in supabase/schema.sql. */
export const PART_SOURCE = PARTS.map(([w, notAfter]) => (notAfter ? `(?<!${notAfter})` : '') + stretch(w)).join('|');
export const WORD_SOURCE = `^(?:${WORDS.map(stretch).join('|')})s*$`;
const PART_RE = new RegExp(PART_SOURCE);
const WORD_RE = new RegExp(WORD_SOURCE);

const LEET_FROM = '0134578@$!';
const LEET_TO = 'oieastbasi';

/** The name as plain lowercase letters, and again with digits read as letters (f4g). */
function readings(text) {
  const plain = text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const leet = [...plain].map((ch) => {
    const i = LEET_FROM.indexOf(ch);
    return i < 0 ? ch : LEET_TO[i];
  }).join('');
  return [plain, leet];
}

/** No rude words in it, however spelled. */
export function cleanName(text) {
  for (const v of readings(String(text))) {
    const letters = v.replace(/[^a-z]/g, '');
    if (PART_RE.test(letters) || WORD_RE.test(letters)) return false;
    if (v.split(/[^a-z]+/).some((w) => w && WORD_RE.test(w))) return false;
  }
  return true;
}

// Letters of any alphabet (with their accents and vowel signs), digits, and a
// few separators, starting with a letter or digit; never two spaces in a row.
const ALLOWED = /^[\p{L}\p{Nd}](?:[\p{L}\p{Nd} ._'-]|[\u0300-\u036f\u0590-\u05ff\u0600-\u06ff\u0900-\u0dff\u0e00-\u0e7f])*$/u;
// Invisible and direction-changing characters, which can disguise a name.
const HIDDEN = /[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/;

/** Why a nickname or group name can't be used, or null if it can. */
export function nameProblem(text, max = NICK_MAX) {
  const s = String(text ?? '');
  const n = [...s].length;
  if (!s.trim()) return 'Type a name first.';
  if (n > max) return `Keep it to ${max} characters.`;
  if (s !== s.trim() || / {2}/.test(s) || HIDDEN.test(s) || !ALLOWED.test(s)) {
    return 'Use letters, numbers and single spaces (and . _ \' -).';
  }
  if (!cleanName(s)) return 'Please pick a different one.';
  return null;
}

/** Tidy what was typed: trim ends and squeeze spaces. */
export const tidyName = (text) => String(text ?? '').trim().replace(/\s+/g, ' ');

// Group codes: six characters with no 0/O, 1/I/L to mix up.
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** A typed or linked code as stored ("k7m-4qx" -> "K7M4QX"), or null. */
export function cleanGroupCode(text) {
  const c = String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[A-HJ-KM-NP-Z2-9]{6}$/.test(c) ? c : null;
}
export const showGroupCode = (code) => `${code.slice(0, 3)}-${code.slice(3)}`;
