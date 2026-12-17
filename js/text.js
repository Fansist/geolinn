// Text helpers shared by the browser game and the Node build scripts.
// Everything here is pure: no DOM, no I/O.

const CHAR_MAP = { 'ß': 'ss', 'æ': 'ae', 'œ': 'oe', 'ø': 'o', 'ł': 'l', 'đ': 'd', 'ð': 'd', 'þ': 'th', 'ı': 'i', 'ħ': 'h' };

// Words that describe the kind of feature rather than naming it.
// "Mississippi River", "the Mississippi" and "Mississippi" should all match.
const GENERIC_WORDS = new Set([
  'the', 'mount', 'mountain', 'mountains', 'mont', 'monte', 'lake', 'lakes', 'loch', 'lac', 'lago',
  'river', 'rio', 'sea', 'desert', 'island', 'islands', 'isle', 'isles', 'range', 'gulf', 'bay',
  'strait', 'straits', 'channel', 'falls', 'waterfall', 'volcano', 'peninsula', 'ocean', 'of', 'plateau',
  'city', 'town', 'di', 'de', 'del', 'du', 'des', 'da',
]);

/** Lowercase, strip accents and punctuation, expand common abbreviations. */
export function normalize(input) {
  let s = String(input ?? '').toLowerCase();
  s = s.replace(/[ßæœøłđðþıħ]/g, (c) => CHAR_MAP[c]);
  s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  s = s.replace(/&/g, ' and ');
  s = s.replace(/['’‘`ʻʼ´.]/g, '');
  s = s.replace(/[^a-z0-9]+/g, ' ').trim();
  s = s
    .replace(/\bst\b/g, 'saint')
    .replace(/\bste\b/g, 'sainte')
    .replace(/\bmt\b/g, 'mount')
    .replace(/\bft\b/g, 'fort')
    .replace(/\bn\b/g, 'north')
    .replace(/\bs\b/g, 'south');
  s = s.replace(/^the\s+/, '');
  return s;
}

/** Key used for exact matching: normalized with spaces removed. */
export function key(input) {
  return normalize(input).replace(/ /g, '');
}

/** Key with generic feature words removed ("Lake Victoria" -> "victoria"). */
export function looseKey(input) {
  const words = normalize(input).split(' ').filter((w) => w && !GENERIC_WORDS.has(w));
  return words.join('');
}

/** Letters only, for prompts about spelling ("starts with K"). */
export function letters(input) {
  return normalize(input).replace(/[^a-z]/g, '');
}

// Rows reused across calls: matching a typo runs this over 100,000+ names.
let rowA = new Int32Array(64);
let rowB = new Int32Array(64);
let rowC = new Int32Array(64);

/**
 * Optimal string alignment distance (Damerau-Levenshtein without
 * substring moves), stopping early once it exceeds `max`.
 */
export function editDistance(a, b, max = 2) {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  if (lb + 1 > rowA.length) {
    rowA = new Int32Array(lb + 1);
    rowB = new Int32Array(lb + 1);
    rowC = new Int32Array(lb + 1);
  }
  let prev2 = rowA;
  let prev = rowB;
  let cur = rowC;
  for (let j = 0; j <= lb; j++) prev[j] = j;
  for (let i = 1; i <= la; i++) {
    cur[0] = i;
    let rowMin = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cb = b.charCodeAt(j - 1);
      let v = prev[j - 1] + (ca === cb ? 0 : 1);
      if (prev[j] + 1 < v) v = prev[j] + 1;
      if (cur[j - 1] + 1 < v) v = cur[j - 1] + 1;
      if (i > 1 && j > 1 && ca === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === cb && prev2[j - 2] + 1 < v) {
        v = prev2[j - 2] + 1;
      }
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    const t = prev2;
    prev2 = prev;
    prev = cur;
    cur = t;
  }
  return prev[lb];
}

/**
 * How a key sounds, roughly: the spellings people mix up are made the same,
 * so "misisipi" meets "mississippi", "titikaka" meets "titicaca" and
 * "ghandi" meets "gandhi". Only used to forgive typos, never for exact matches.
 */
export function skeleton(k) {
  return k
    .replace(/(borough|burgh|bourg|burg|berg|borg)$/, 'burg')
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/q/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/z/g, 's')
    .replace(/y/g, 'i')
    .replace(/([bdgkprst])h/g, '$1')
    .replace(/(.)\1+/g, '$1');
}

/** How many typos we forgive for a guess of this (key) length. */
export function typoAllowance(len) {
  if (len >= 9) return 2;
  if (len >= 5) return 1;
  return 0;
}

/**
 * Typos forgiven when the guess is close to an answer of the prompt itself:
 * the prompt narrows down what the player meant, so more slack is safe.
 */
export function answerTypoAllowance(len) {
  if (len >= 13) return 3;
  if (len >= 6) return 2;
  if (len >= 4) return 1;
  return 0;
}

const PARTICLES = new Set(['van', 'von', 'de', 'da', 'di', 'del', 'della', 'der', 'du', 'la', 'le', 'ten', 'ter', 'bin', 'ibn', 'al', 'el']);
const SUFFIXES = /^(jr|sr)$/;
const RULER = /^(i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii|xiii|xiv|xv|xvi|xvii|xviii|xix|xx|great|elder|younger|saint|pope)$/;

/**
 * Surnames a person is called by alone: "Ludwig van Beethoven" gives
 * "beethoven" and "vanbeethoven". Rulers ("Henry VIII", "Louis XIV of France")
 * and epithets ("Alexander the Great") have none; "William Pitt the Younger"
 * and "Arthur Wellesley, 1st Duke of Wellington" are Pitt and Wellesley.
 */
export function surnameKeys(name) {
  let words = normalize(String(name ?? '').split(',')[0]).split(' ').filter(Boolean);
  const cut = words.findIndex((w, i) => i >= 2 && (w === 'the' || w === 'of'));
  if (cut > 0) words = words.slice(0, cut);
  if (words.length < 2 || words.includes('of') || words.includes('the')) return [];
  let last = words.length - 1;
  while (last > 0 && SUFFIXES.test(words[last])) last--;
  if (last < 1 || RULER.test(words[last])) return [];
  const surname = words[last];
  if (surname.length < 3) return [];
  const out = [surname];
  // Macdonald and McDonald are the same name.
  if (/^mac[a-z]{3}/.test(surname)) out.push(`mc${surname.slice(3)}`);
  else if (/^mc[a-z]{3}/.test(surname)) out.push(`mac${surname.slice(2)}`);
  let first = last;
  while (first > 1 && PARTICLES.has(words[first - 1])) first--;
  if (first < last) out.push(words.slice(first, last + 1).join(''));
  return out;
}

// Words that say what kind of event something was rather than which one.
const EVENT_WORDS = new Set([
  'war', 'wars', 'of', 'the', 'a', 'an', 'and', 'in', 'on', 'at', 'for', 'to', 'battle', 'battles', 'siege', 'sack', 'fall',
  'revolution', 'revolutionary', 'independence', 'civil', 'rebellion', 'revolt', 'uprising', 'rising', 'insurrection',
  'treaty', 'peace', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth',
  'campaign', 'conflict', 'crisis', 'mutiny', 'coup', 'detat', 'expedition', 'great', 'eruption', 'earthquake',
  'fire', 'plague', 'epidemic', 'pandemic', 'national', 'liberation', 'offensive', 'operation', 'invasion', 'conquest',
  'succession', 'world', 'wreck', 'sinking', 'assassination', 'massacre', 'gold', 'rush', 'restoration', 'reign', 'period',
]);

/**
 * What a war or event is called by alone: "algerian" for the Algerian War,
 * "american" for the American Revolutionary War, "spanishsuccession" and
 * "spanish" for the War of the Spanish Succession.
 */
export function eventShortKeys(name) {
  const words = normalize(String(name ?? '').replace(/ \([^)]*\)$/, '')).split(' ').filter(Boolean);
  let rest = words.filter((w) => !EVENT_WORDS.has(w));
  if (rest.some((w) => !/^\d+$/.test(w))) rest = rest.filter((w) => !/^\d+$/.test(w));
  if (!rest.length || rest.length > 3 || rest.length === words.length) return [];
  const out = [rest.join('')];
  if (rest.length > 1 && rest[0].length >= 5) out.push(rest[0]);
  return out.filter((k) => k.length >= 4);
}

/** Small deterministic PRNG (mulberry32). */
export function rng(seed) {
  let t = seed >>> 0;
  return function next() {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** 32-bit FNV-1a hash of a string, for seeding. */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function shuffle(list, random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
