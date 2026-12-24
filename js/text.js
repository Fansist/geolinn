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
  // "Island" as it appears in English names: Ko Tao, Pulau Ubin, Isla Mujeres, Ilha Grande, Île d'Yeu.
  'ko', 'koh', 'pulau', 'isla', 'ilha', 'ile',
]);

// Hebrew final letters and the Greek final sigma, as the letter's usual form.
const FINAL_MAP = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ', 'ς': 'σ' };

const PLAIN = /^[a-z0-9]+(?: [a-z0-9]+)*$/;
const SHORTENED = /(?:^| )(?:ste?|mt|ft|[ns])(?: |$)|^the /;
const spellOut = (s) => s
  .replace(/\bst\b/g, 'saint')
  .replace(/\bste\b/g, 'sainte')
  .replace(/\bmt\b/g, 'mount')
  .replace(/\bft\b/g, 'fort')
  .replace(/\bn\b/g, 'north')
  .replace(/\bs\b/g, 'south')
  .replace(/^the\s+/, '');

/**
 * Lowercase, strip accents and punctuation, expand common abbreviations.
 * Latin, Greek, Cyrillic, Hebrew and Devanagari letters are kept: names can be
 * typed in the game's other languages. Accents go in all of them (й as и,
 * ё as е, ά as α), as do Hebrew vowel points and the Hindi nukta (ज़ as ज).
 */
export function normalize(input) {
  let s = String(input ?? '').toLowerCase();
  // Most names are plain words, with nothing to clean up.
  if (PLAIN.test(s)) return SHORTENED.test(s) ? spellOut(s) : s;
  s = s.replace(/[ßæœøłđðþıħ]/g, (c) => CHAR_MAP[c]);
  s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  s = s.replace(/[\u0591-\u05c7\u05f3\u05f4\u093c\u200c\u200d]/g, '').replace(/\u0901/g, '\u0902');
  s = s.replace(/[ךםןףץς]/g, (c) => FINAL_MAP[c]);
  s = s.replace(/&/g, ' and ');
  s = s.replace(/['’‘`ʻʼ´.]/g, '');
  s = s.replace(/[^a-z0-9\u0370-\u03ff\u0400-\u04ff\u05d0-\u05ea\u0900-\u0963\u0966-\u097f]+/g, ' ').trim();
  return spellOut(s);
}

/** Key used for exact matching: normalized with spaces removed. */
export function key(input) {
  return normalize(input).replace(/ /g, '');
}

// The same kind of words in the game's other languages ("озеро Байкал", "río Amazonas").
const LOCAL_GENERIC = {
  es: 'rio lago monte montes montana montanas isla islas mar desierto golfo bahia cordillera sierra volcan cascada catarata cataratas peninsula oceano estrecho meseta ciudad la el los las',
  pt: 'rio lago monte montanha montanhas ilha ilhas mar deserto golfo baia cordilheira serra vulcao cachoeira catarata cataratas peninsula oceano estreito planalto cidade o a os as do dos das',
  fr: 'fleuve riviere lac mont monts montagne montagnes ile iles mer desert golfe baie chaine massif volcan chute chutes cascade peninsule ocean detroit plateau ville le la les',
  de: 'fluss see berg berge gebirge insel inseln meer wuste golf bucht vulkan wasserfall wasserfalle halbinsel ozean meerenge strasse hochland stadt der die das',
  id: 'sungai danau gunung pegunungan pulau kepulauan laut gurun teluk selat samudra semenanjung dataran tinggi air terjun kota',
  ru: 'река озеро гора горы хребет остров острова море пустыня залив пролив вулкан водопад полуостров океан плато нагорье город',
  el: 'ποταμος ποταμι λιμνη ορος βουνο οροσειρα νησι νησος νησια θαλασσα ερημος κολπος πορθμος στενα ηφαιστειο καταρρακτης χερσονησος ωκεανος οροπεδιο πολη',
  hi: 'नदी झील पर्वत पहाड़ पर्वतमाला पर्वत श्रृंखला द्वीप द्वीपसमूह सागर समुद्र रेगिस्तान मरुस्थल खाड़ी जलडमरूमध्य ज्वालामुखी जलप्रपात झरना प्रायद्वीप महासागर पठार शहर नगर',
  he: 'נהר אגם הר הרי רכס האי אי איי ים מדבר מפרץ מצר הר געש מפל חצי האי אוקיינוס רמה העיר עיר',
};
// Words for battles, wars and sieges, and titles before a ruler's name: "Termópilas"
// is the Batalha das Termópilas, "शंघाई की लड़ाई" the शंघाई का युद्ध, "Emperador
// Kangxi" is Kangxi (not a typo of Emperador Yangdi).
const LOCAL_HISTORY = {
  es: 'batalla sitio asedio guerra combate emperador emperatriz rey reina presidente',
  pt: 'batalha cerco guerra combate imperador imperatriz rei rainha presidente',
  fr: 'bataille siege guerre combat empereur imperatrice roi reine president',
  de: 'schlacht belagerung krieg von bei um am an im kaiser kaiserin konig konigin prasident',
  id: 'pertempuran pengepungan perang kaisar raja ratu presiden',
  ru: 'битва сражение осада война при под за император императрица король королева царь президент',
  el: 'μαχη πολιορκια πολεμος του της των αυτοκρατορας βασιλιας βασιλισσα προεδρος',
  hi: 'युद्ध लड़ाई संग्राम घेराबंदी का की के सम्राट राजा रानी राष्ट्रपति',
  he: 'קרב מצור מלחמת מלחמה הקיסר קיסר המלך מלך המלכה מלכה הנשיא נשיא',
};
// What battles are called besides, dropped only to find the place in a battle's
// name: "Аламейн" for «Второе сражение при Эль-Аламейне», "Lépante" for the
// "bataille navale de Lépante". Too common in other names to drop there.
const LOCAL_BATTLE = {
  es: 'naval batallas operacion campana ofensiva toma captura conquista invasion ataque caida desembarco en y primera segunda tercera cuarta quinta sexta',
  pt: 'naval batalhas operacao campanha ofensiva tomada captura conquista invasao ataque queda desembarque em no na primeira segunda terceira quarta quinta sexta',
  fr: 'navale batailles operation campagne offensive prise capture conquete invasion attaque chute debarquement en sur au aux premiere seconde deuxieme troisieme quatrieme cinquieme',
  de: 'seeschlacht gefecht seegefecht unternehmen operation feldzug offensive eroberung einnahme invasion angriff fall landung auf in den dem vor vom zur erste zweite dritte vierte funfte',
  id: 'operasi kampanye serangan penaklukan invasi kejatuhan pendaratan laut di ke pertama kedua ketiga keempat',
  ru: 'морское бои бой операция поход кампания наступление оборона взятие штурм захват вторжение падение высадка десант блокада на у в во реке первая вторая третья первое второе третье',
  el: 'ναυμαχια επιχειρηση εκστρατεια επιθεση αλωση κατακτηση καταληψη εισβολη πτωση αποβαση το στο στη στην στον πρωτη δευτερη τριτη',
  hi: 'ऑपरेशन अभियान आक्रमण कब्जा हमला पतन पर में नौसैनिक पहली दूसरी तीसरी पहला दूसरा तीसरा प्रथम द्वितीय तृतीय',
  he: 'הקרב הקרבות קרבות המצור מבצע המערכה מערכת כיבוש הכיבוש פלישת הפלישה מתקפת המתקפה נפילת נחיתה הנחיתה על של ליד הראשון הראשונה השני השנייה השלישי השלישית',
};
const localGeneric = {};
/** The generic words of a language, normalized like names. */
function genericWords(lang) {
  if (!lang || !LOCAL_GENERIC[lang]) return GENERIC_WORDS;
  if (!localGeneric[lang]) {
    const words = `${LOCAL_GENERIC[lang]} ${LOCAL_HISTORY[lang] || ''}`.split(' ');
    localGeneric[lang] = new Set([...GENERIC_WORDS, ...words.map((w) => normalize(w)).filter(Boolean)]);
  }
  return localGeneric[lang];
}

/**
 * Key with generic feature words removed ("Lake Victoria" -> "victoria").
 * With a language, its own such words go too.
 */
export function looseKey(input, lang = null) {
  const generic = genericWords(lang);
  const words = normalize(input).split(' ').filter((w) => w && !generic.has(w));
  return words.join('');
}

const battleWords = {};
// Russian names a battle by an adjective: Полтавская битва, Бородинское сражение.
const RU_ADJECTIVE = /ск(?:ая|ое|ии|ие)$/;

/** Keys of the place alone in a battle's name in another language. */
export function battlePlaceKeys(label, lang) {
  if (!LOCAL_BATTLE[lang]) return [];
  battleWords[lang] ||= new Set(LOCAL_BATTLE[lang].split(' ').map((w) => normalize(w)).filter(Boolean));
  const generic = genericWords(lang);
  const place = normalize(label).split(' ').filter((w) => w && !generic.has(w) && !battleWords[lang].has(w)).join('');
  if (place.length < 3) return [];
  if (lang === 'ru' && RU_ADJECTIVE.test(place)) {
    const stem = place.replace(RU_ADJECTIVE, '');
    return [place, ...['', 'а', 'о', 'ск', 'ия'].map((end) => stem + end)];
  }
  // And German by a compound: Skagerrakschlacht, Marneschlacht.
  if (lang === 'de' && /..schlacht$/.test(place)) return [place, place.slice(0, -8)];
  return [place];
}

// Words in the English name of a battle that aren't its place.
const BATTLE_WORDS = new Set((
  'the of at in on for to near off against by from and or battle battles naval sea siege sieges blockade capture recapture fall sack conquest '
  + 'reconquest assault attack attacks raid raids bombardment bombing landing landings invasion liberation storming relief campaign campaigns '
  + 'offensive counteroffensive operation operations action actions skirmish engagement clash combat defence defense defeat destruction '
  + 'occupation surrender burning crossing retreat run race advance expedition track trail uprising '
  + 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth ad bc bce ce').split(' '));
const NTH = new Set('first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split(' '));
const FIGHT = new Map(('siege blockade capture fall sack conquest assault raid bombardment landing invasion liberation relief campaign offensive '
  + 'operation battle').split(' ').flatMap((w) => [[w, w], [`${w}s`, w]]));
const NO_PARTS = [];
const PAIR = /(?:^|\s)(\p{Lu}[\p{L}'’]{3,})(?:\s?[-–—/]\s?| and )(\p{Lu}[\p{L}'’]{3,})$/u;
// Half of a double name that is no name by itself ("Saint-Denis", "Port-Royal").
const HALVES = new Set('saint sainte santa port fort mont monte castle great little north south east west upper lower royal grand middle'.split(' '));

/**
 * Where a battle was fought and what kind of fight it was, from its name or a
 * guess: "Vienna Siege", "Siege of Vienna" and "Second Siege of Vienna" are all
 * at "vienna". `parts` are the halves of a double name ("Aspern-Essling").
 */
export function battlePlace(label) {
  let bare = String(label ?? '');
  let year = null;
  if (bare.includes('(')) {
    year = Number(/\(\D*(\d{3,4})\b/.exec(bare)?.[1]) || null;
    bare = bare.replace(/\([^)]*\)/g, ' ');
  }
  let nth = null;
  let fight = null;
  // Its place, falling back on words that are only generic names, then on a number.
  let place = '';
  let generic = '';
  let digits = '';
  let dated = false; // the word before was a year
  for (const w of normalize(bare).split(' ')) {
    if (!w) continue;
    const c = w.charCodeAt(0);
    const number = c < 58 && c > 47 && /^\d+$/.test(w);
    // A year says when, not where, and so does the end of "1944-45". Other numbers are part of the name ("Hill 60").
    if (number && (w.length === 3 || w.length === 4 || (dated && w.length === 2))) {
      if (w.length > 2) year ??= Number(w);
      digits += w;
      dated = w.length > 2;
      continue;
    }
    dated = false;
    if (BATTLE_WORDS.has(w)) {
      if (!nth && NTH.has(w)) nth = w;
      fight ??= FIGHT.get(w) || null;
    } else {
      generic += w;
      if (!GENERIC_WORDS.has(w)) place += w;
    }
  }
  const pair = /[-–—/]| and /.test(bare) && PAIR.exec(bare.trim());
  const parts = pair ? [key(pair[1]), key(pair[2])].filter((x) => x.length >= 4 && !HALVES.has(x) && !BATTLE_WORDS.has(x)) : NO_PARTS;
  return { k: place || generic || digits, parts, nth, fight, year };
}

/** A name's key and its key without generic words, in one go. The second is '' when it adds nothing. */
export function bothKeys(input, lang = null) {
  const s = normalize(input);
  const k = s.replace(/ /g, '');
  if (k.length === s.length) return [k, ''];
  const generic = genericWords(lang);
  let lk = '';
  for (const w of s.split(' ')) if (!generic.has(w)) lk += w;
  return [k, lk === k ? '' : lk];
}

/** Whether a name is written (at least partly) in Latin letters. */
export function isLatinName(input) {
  return /[a-z]/.test(normalize(input));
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
    // Greek spellings of the same sound: Εκουαδόρ and Εκουαντόρ, Γκάνα and Γάνα.
    .replace(/ντ/g, 'δ')
    .replace(/γκ/g, 'γ')
    .replace(/μπ/g, 'β')
    .replace(/(borough|burgh|bourg|burg|berg|borg)$/, 'burg')
    .replace(/ph/g, 'f')
    .replace(/cc(?=[eiy])/g, 'c')
    .replace(/ck/g, 'k')
    .replace(/q/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/z/g, 's')
    .replace(/y/g, 'i')
    .replace(/([bdgkprstw])h/g, '$1')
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

/**
 * The name a ruler goes by without a number or an epithet: "francis" for
 * "Francis II, Holy Roman Emperor", "catherine" for "Catherine the Great".
 */
export function rulerKey(name) {
  const bare = String(name ?? '').replace(/^(?:Emperor|Empress|King|Queen|Pope|Tsar|Sultan|Saint) (?=\p{Lu})/u, '');
  const m = /^(\p{L}[\p{L}' -]*?)(?: (?:[IVX]+|the \p{Lu}[\p{L}-]*)(?=$|[\s,(])|, (?:King|Queen|Emperor|Empress|Holy Roman))/u.exec(bare);
  return m ? key(m[1]) : '';
}

const ROMAN = { I: 1, V: 5, X: 10 };
/** A ruler's name and number alone, as "charlesv" and "charles5", for "Charles V, Holy Roman Emperor". */
export function numberedKeys(name) {
  const m = /^(?:(?:Emperor|Empress|King|Queen|Pope|Tsar|Sultan|Saint) )?(\p{L}[\p{L}' -]*?) ([IVX]+)(?=$|[\s,(])/u.exec(String(name ?? ''));
  if (!m) return [];
  const n = [...m[2]].reduce((sum, c, i, all) => sum + (ROMAN[c] < (ROMAN[all[i + 1]] || 0) ? -ROMAN[c] : ROMAN[c]), 0);
  return [key(`${m[1]} ${m[2]}`), key(`${m[1]} ${n}`)];
}

/** The first name in "Michelle Obama". */
export const firstNameKey = (name) => key(String(name ?? '').split(' ')[0]);

/** Consonants by sound, for guesses that only just miss: "femucino" and "fiumicino" are both "fmsn". */
export const consonants = (sk) => sk.replace(/[aeiou]/g, '');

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

// Words that say what kind of place a historic site is rather than which one.
const SITE_WORDS = new Set((
  'the of at in on and with its near de da do del della la le les el al archaeological archeological ancient historic historical old new town city cities '
  + 'centre center quarter quarters district area areas zone site sites ensemble complex group monuments monument ruin ruins remains landscape '
  + 'hill hills cultural natural nature national state provincial park parks reserve reserves sanctuary wildlife biosphere conservation protected strict faunal '
  + 'game marine wilderness wetland wetlands forest forests rainforest rainforests cave caves grotto grottoes temple temples shrine shrines monastery monasteries '
  + 'abbey convent priory cathedral basilica church churches chapel mosque castle castles palace palaces fort forts fortress fortifications citadel '
  + 'kremlin kasbah casbah acropolis necropolis necropolises tomb tombs pyramid pyramids mausoleum lines valley escarpment massif lagoon lagoons '
  + 'village villages medina walled fortified medieval royal refuge heritage world rock art paintings drawings carvings petroglyphs').split(' '));
// Left over from a site's name, but too plain to be one.
const PLAIN_WORDS = new Set((
  'summer winter heaven peace nativity christ white black red green blue golden great holy forbidden imperial islamic roman greek christian jewish buddhist '
  + 'hindu classical modern early late upper lower north south east west northern southern eastern western central inner outer sacred stone wooden iron salt '
  + 'silver coal mine mines sun moon water garden gardens three seven twelve virgin primeval tropical subtropical volcanic painted decorated').split(' '));

/** A site's name without the words that say what it is: "himeji" for Himeji Castle, "preahvihear" for the Temple of Preah Vihear. */
export function siteKey(label) {
  const words = normalize(String(label ?? '').replace(/\([^)]*\)/g, ' ')).split(' ').filter((w) => w && !SITE_WORDS.has(w) && !GENERIC_WORDS.has(w));
  if (!words.length || words.every((w) => PLAIN_WORDS.has(w))) return '';
  const k = words.join('');
  return k.length >= 4 ? k : '';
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
