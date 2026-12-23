// Usernames, nicknames and group names, checked the same way here and in the
// database (supabase/schema.sql, private.valid_label and valid_username): the
// regular expressions below are copied there, and tools/test-core.mjs checks
// the two match.
//
// A name is 1 to 16 characters (24 for a group): letters of any alphabet,
// digits, spaces and . _ ' - . Rude words in the game's languages are caught
// in plain and l33t spellings, stretched out ("fuuuck"), spaced out
// ("d i c k") and as part of a longer name, without catching Scunthorpe,
// Montenegro or Pakistan. Usernames are public, so they have a few more rules
// (usernameProblem).

export const NICK_MAX = 16;
export const USERNAME_MIN = 2;
export const GROUP_NAME_MAX = 24;

// Rude anywhere in the letters of a name. [word, letter it may not follow, letter
// that may not follow it]: not Princess Tia, Yamashita or Sweetwater.
const PARTS = [
  ['fuck'], ['fvck'], ['fcuk'], ['phuck'], ['shit', 'o', 'a'], ['shitass'], ['cunt', 's'], ['bitch'], ['biatch'], ['nigg'],
  ['faggot'], ['fagot'], ['whore'], ['slut'], ['porn'], ['penis'], ['vagina'], ['dildo'], ['jizz'],
  ['wank', 's'], ['twat', '', 'e'], ['retard'], ['hitler'], ['pussy'], ['asshole'], ['arsehole'], ['dickhead'],
  ['bastard'], ['bollock'], ['cocksuck'], ['blowjob'], ['handjob'], ['boob'], ['sexy'], ['kkk'],
  ['tranny'], ['incest', 'r'], ['pedophil'], ['paedophil'], ['molest'], ['killyourself'], ['cumshot'],
  ['jerkoff'], ['masturbat'], ['orgasm'], ['ejaculat'], ['testicle'], ['scrotum'], ['xxx'], ['skank'],
  ['terrorist'], ['titties'], ['hentai'], ['onlyfans'], ['gangbang'], ['creampie'], ['threesome'],
  ['fellatio'], ['cunnil'], ['rimjob'], ['deepthroat'], ['buttplug'], ['fisting'], ['bukkake'], ['shemale'],
  ['binladen'], ['himmler'], ['goebbels'], ['mengele'], ['siegheil'], ['heilhit'],
  // Spanish, Portuguese, French, Italian
  ['mierda'], ['pendej'], ['cabron'], ['gilipoll'], ['maricon'], ['hijodeput'], ['hijueput'], ['putamadre'],
  ['chingad'], ['chingar'], ['caralho'], ['buceta'], ['boceta'], ['foder'], ['cuzao'], ['arrombad'],
  ['punhet'], ['xoxota'], ['filhodaput'], ['putain'], ['salope'], ['connard'], ['connasse'], ['encule'],
  ['niquetamere'], ['couille'], ['vaffancul'], ['stronz'], ['cazzo'], ['puttana'],
  // German, Indonesian, Polish, Turkish
  ['arschloch'], ['fotze'], ['hurensohn'], ['wichser'], ['schlampe'], ['schwuchtel'], ['scheiss'], ['ficker'],
  ['gefickt'], ['missgeburt'], ['kontol'], ['ngentot'], ['bangsat'], ['jancok'], ['jancuk'], ['kurwa'],
  ['orospu'], ['siktir'],
  // Russian, Hindi, Greek, Hebrew and Arabic in Latin letters
  ['pizda'], ['pizdec'], ['blyad'], ['blyat'], ['pidoras'], ['mudak'], ['zalupa'], ['chutiya'], ['chutiye'],
  ['madarchod'], ['behenchod'], ['bhenchod'], ['bhosdi'], ['bhosda'], ['gaandu'], ['poutana'], ['gamoto'],
  ['sharmuta'], ['sharmouta'], ['kusemek'], ['kusomo'], ['kosomak'],
];
// Rude only as a whole word (or the whole name): "Dick" but not "Dickens".
const WORDS = [
  'ass', 'arse', 'anal', 'anus', 'cum', 'cock', 'dick', 'dik', 'fag', 'sex', 'tit', 'titty', 'rape', 'raped',
  'raping', 'rapist', 'fk', 'fck', 'stfu', 'wtf', 'kys', 'hoe', 'piss', 'pissed', 'spic', 'chink', 'gook',
  'coon', 'dyke', 'homo', 'paki', 'negro', 'tard', 'prick', 'knob', 'minge', 'thot', 'milf', 'boner', 'nazi',
  'horny', 'nude', 'slag', 'isis', 'jihad', 'kike', 'beaner', 'wetback', 'admin', 'moderator', 'geolinn',
  'fuk', 'phuk', 'cuck', 'clit', 'vulva', 'heil', 'puta', 'puto', 'verga', 'culo', 'joder', 'porra',
  'viado', 'merda', 'piroca', 'foda', 'pute', 'merde', 'nique', 'hure', 'nutte', 'fick', 'ficken', 'neger',
  'arsch', 'memek', 'anjing', 'lonte', 'pelacur', 'suka', 'cyka', 'pidor', 'gandu', 'chut', 'malaka',
];
// The same in the game's other alphabets, plus Arabic.
const OTHER_PARTS = [
  'хуй', 'хуе', 'хуя', 'пизд', 'бляд', 'ебану', 'ебаны', 'долбаеб', 'долбоеб', 'заеб', 'уебок', 'уебищ', 'пидор',
  'пидар', 'мудак', 'говно', 'залуп', 'гандон', 'шлюх', 'гитлер', 'μαλακα', 'γαμω', 'γαμησ', 'πουταν', 'μουνι',
  'καριολ', 'πουστη', 'σκατα', 'χιτλερ', 'שרמוט', 'בןזונה', 'כוסאמק', 'כוסעמק', 'כוסאחתך', 'מזדיי', 'לזיין', 'מניאק',
  'קוקסינל', 'היטלר', 'चूतिय', 'चुतिय', 'मादरचोद', 'बहनचोद', 'भेनचोद', 'भोसड', 'गांडू', 'गाण्डू', 'रंडी', 'रण्डी', 'लौड़',
  'हिटलर', 'شرموط', 'كسامك', 'كسمك', 'قحب', 'منيوك', 'هتلر',
];
const OTHER_WORDS = [
  'сука', 'ебать', 'блять', 'жид', 'админ', 'αρχιδι', 'αρχιδια', 'זונה', 'זין', 'זיון', 'נאצי', 'אדמין', 'लंड', 'गांड', 'चूत',
];

/** Lowercase, accents off, and ß as ss: how names and rude words are compared. */
const plainText = (text) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u0591-\u05c7]/g, '').replace(/ß/g, 'ss');

const stretch = (word) => [...word].map((ch) => `${ch}+`).join('');
/** Copied into private.valid_label in supabase/schema.sql. */
export const PART_SOURCE = PARTS.map(([w, notAfter, notBefore]) => (notAfter ? `(?<!${notAfter})` : '') + stretch(w)
  + (notBefore ? `(?![${w.at(-1)}${notBefore}])` : '')).join('|');
export const WORD_SOURCE = `^(?:${WORDS.map(stretch).join('|')})s*$`;
export const OTHER_PART_SOURCE = OTHER_PARTS.map((w) => stretch(plainText(w))).join('|');
export const OTHER_WORD_SOURCE = `^(?:${OTHER_WORDS.map((w) => stretch(plainText(w))).join('|')})$`;
const PART_RE = new RegExp(PART_SOURCE);
const WORD_RE = new RegExp(WORD_SOURCE);
const OTHER_PART_RE = new RegExp(OTHER_PART_SOURCE);
const OTHER_WORD_RE = new RegExp(OTHER_WORD_SOURCE);
const BETWEEN = /[ ._'0-9-]+/; // what can stand between the words of a name

const LEET_FROM = '0134578@$!';
const LEET_TO = 'oieastbasi';

/** The name as plain lowercase letters, and again with digits read as letters (f4g). */
function readings(text) {
  const plain = plainText(text);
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
  const words = plainText(String(text)).split(BETWEEN);
  return !OTHER_PART_RE.test(words.join('')) && !words.some((w) => OTHER_WORD_RE.test(w));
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

// Alphabets with letters that look alike, which could pass one name off as another.
const LATIN = /[a-z\u00c0-\u024f]/i;
const LOOKALIKE = /[\u0370-\u03ff\u0400-\u052f]/;
/** Ends like a web address. Copied into private.valid_username. */
export const WEB_SOURCE = '[.](com|net|org|io|gg|tv|app|xyz|info|site|online|shop|store|link|ru|ly)$';
const WEB_RE = new RegExp(WEB_SOURCE, 'i');

/** Why a username can't be used, or null if it can (someone may still have it). */
export function usernameProblem(text) {
  const s = String(text ?? '');
  const basic = nameProblem(s, NICK_MAX);
  if (basic) return basic;
  if ([...s].length < USERNAME_MIN) return `Use at least ${USERNAME_MIN} characters.`;
  if (!/\p{L}/u.test(s)) return 'Use at least one letter.';
  if ((LATIN.test(s) && LOOKALIKE.test(s)) || (/[\u0370-\u03ff]/.test(s) && /[\u0400-\u052f]/.test(s))) return 'Use letters from one alphabet.';
  if ((s.match(/\p{Nd}/gu) || []).length > 6) return 'Use 6 digits at most.';
  if (WEB_RE.test(s)) return 'Please pick a different one.';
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
