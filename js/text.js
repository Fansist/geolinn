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
  el: 'ναυμαχια επιχειρηση εκστρατεια επιθεση αλωση κατακτηση καταληψη εισβολη πτωση αποβαση το στο στη στην στον στα στις πρωτη δευτερη τριτη',
  hi: 'ऑपरेशन अभियान आक्रमण कब्जा हमला पतन पर में नौसैनिक पहली दूसरी तीसरी पहला दूसरा तीसरा प्रथम द्वितीय तृतीय',
  he: 'הקרב הקרבות קרבות המצור מבצע המערכה מערכת כיבוש הכיבוש פלישת הפלישה מתקפת המתקפה נפילת נחיתה הנחיתה על של ליד הראשון הראשונה השני השנייה השלישי השלישית',
};
// The spot itself (Pocket, Ridge, Forest, Fort, Cape), left out in the same way:
// "Falaise" for the Bolsa de Falaise, "Vimy" for the crête de Vimy.
const LOCAL_SPOT = {
  es: 'bolsa bosque cresta colina colinas cerro altos alturas paso puente cabo fuerte castillo valle campo perimetro saliente playa puerto',
  pt: 'bolsa bolsao floresta bosque crista colina colinas passo ponte cabo forte castelo vale campo perimetro saliente praia porto',
  fr: 'poche foret bois crete colline collines hauteurs col pont cap fort chateau vallee plaine perimetre saillant plage port',
  de: 'kessel kesselschlacht wald hohen hohe hugel pass brucke kap fort burg schloss tal bruckenkopf strand',
  id: 'kantong kantung hutan bukit perbukitan celah perlintasan jembatan tanjung benteng kastil lembah ladang fort',
  ru: 'котел лес лесу высоты высот перевал перевале проход проходе мост мосту мыс мыса мысе форт форта крепость крепости замок долина холм холме',
  el: 'θυλακας θυλακα δασος δασους δρυμου λοφος λοφου υψωματα υψωματων περασμα γεφυρα γεφυρας ακρωτηριο ακρωτηριου φορτ οχυρο φρουριο καστρο',
  hi: 'पॉकेट वन जंगल पहाड़ी दर्रा दर्रे पुल केप किला किले घाटी रिज हिल फोर्ट फ़ोर्ट घेरा हाइट्स',
  he: 'כיס יער גבעת רכס מעבר גשר כף פורט מבצר טירת עמק',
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
const spotWords = {};
// Russian names a battle by an adjective: Полтавская битва, Бородинское сражение.
const RU_ADJECTIVE = /ск(?:ая|ое|ии|ие|ом|ого)$/;

/** Keys of the place alone in a battle's name in another language. */
export function battlePlaceKeys(label, lang) {
  if (!LOCAL_BATTLE[lang]) return [];
  battleWords[lang] ||= new Set(LOCAL_BATTLE[lang].split(' ').map((w) => normalize(w)).filter(Boolean));
  const generic = genericWords(lang);
  spotWords[lang] ||= new Set(LOCAL_SPOT[lang].split(' ').map((w) => normalize(w)).filter(Boolean));
  const words = normalize(label).split(' ').filter((w) => w && !generic.has(w) && !battleWords[lang].has(w));
  const bare = words.filter((w) => !spotWords[lang].has(w));
  const keys = placeForms(words.join(''), lang);
  return bare.length && bare.length < words.length ? [...new Set([...keys, ...placeForms(bare.join(''), lang, true)])] : keys;
}
/** The forms a place can take inside a battle's name in this language. */
function placeForms(place, lang, bare = false) {
  if (place.length < 3) return [];
  if (lang === 'ru' && RU_ADJECTIVE.test(place)) {
    const stem = place.replace(RU_ADJECTIVE, '');
    return [place, ...['', 'а', 'о', 'ск', 'ия'].map((end) => stem + end)];
  }
  // And German by a compound or in -er: Skagerrakschlacht, Ruhrkessel, Hürtgenwald, Seelower Höhen.
  const part = lang === 'de' && (bare ? /^(.{3,}?)(?:schlacht|er)$/ : /^(.{3,}?)(?:schlacht|kessel|wald|pass)$/).exec(place);
  if (part) return [place, part[1]];
  return [place];
}

// Words in the English name of a battle that aren't its place.
const BATTLE_WORDS = new Set((
  'the of at in on for to near off against by from and or battle battles naval sea siege sieges blockade capture recapture fall sack conquest '
  + 'reconquest assault attack attacks raid raids bombardment bombing landing landings invasion liberation storming relief campaign campaigns '
  + 'offensive counteroffensive operation operations action actions skirmish engagement clash combat defence defense defeat destruction '
  + 'occupation surrender burning crossing retreat run race advance expedition track trail uprising '
  + 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth ad bc bce ce').split(' '));
// The spot itself, which people leave out: "Vimy" for Vimy Ridge, "Falaise" for
// the Falaise Pocket, "Sumter" for Fort Sumter, "Matapan" for Cape Matapan.
const SPOT_LAST = new Set((
  'pocket cauldron perimeter bulge salient bridgehead line ridge hill hills heights height pass gap forest wood woods bridge ford crossing crossroads '
  + 'ferry creek spring springs run castle fort fortress field farm mill mills church house court courthouse station road roads valley canyon point '
  + 'moor heath bank bluff bluffs plain plains rock grove harbor harbour cove sound dam reservoir beach bend tavern').split(' '));
const SPOT_FIRST = new Set('fort cape castle'.split(' '));
// Too plain to be a place when that is all that's left: "White" of White Plains.
const NO_SPOT = new Set((
  'white black red green blue yellow grey gray long short big little great small old new cold hot high low upper lower north south east west '
  + 'northern southern eastern western central middle royal grand bull goose three four five seven').split(' '));
function spotless(words) {
  let from = 0;
  let to = words.length;
  while (to - from > 1 && SPOT_LAST.has(words[to - 1])) to--;
  while (to - from > 1 && SPOT_FIRST.has(words[from])) from++;
  if (to - from === words.length || (to - from === 1 && (NO_SPOT.has(words[from]) || SPOT_LAST.has(words[from])))) return '';
  const k = words.slice(from, to).join('');
  return k.length >= 4 && !/^\d+$/.test(k) ? k : '';
}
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
 * at "vienna". `parts` are the halves of a double name ("Aspern-Essling") and
 * the place without its landform ("vimy" for Vimy Ridge).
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
  const words = [];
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
      if (GENERIC_WORDS.has(w)) continue;
      place += w;
      words.push(w);
    }
  }
  const pair = /[-–—/]| and /.test(bare) && PAIR.exec(bare.trim());
  let parts = pair ? [key(pair[1]), key(pair[2])].filter((x) => x.length >= 4 && !HALVES.has(x) && !BATTLE_WORDS.has(x)) : NO_PARTS;
  const spot = words.length > 1 ? spotless(words) : '';
  if (spot) parts = [...parts, spot];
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

// The keys next to each one on a phone's keyboard.
const NEXT_KEYS = {
  q: 'wa', w: 'qeas', e: 'wrsd', r: 'etdf', t: 'ryfg', y: 'tugh', u: 'yihj', i: 'uojk', o: 'ipkl', p: 'ol',
  a: 'qwsz', s: 'awedzx', d: 'serfxc', f: 'drtgcv', g: 'ftyhvb', h: 'gyujbn', j: 'huiknm', k: 'jiolm', l: 'kop',
  z: 'asx', x: 'zsdc', c: 'xdfv', v: 'cfgb', b: 'vghn', n: 'bhjm', m: 'njk',
};
// Half a slip: the key next to it, another vowel, or a letter that sounds the same.
const NEAR = new Uint8Array(26 * 26);
{
  const near = (a, b) => { NEAR[(a.charCodeAt(0) - 97) * 26 + b.charCodeAt(0) - 97] = 1; };
  for (const [a, row] of Object.entries(NEXT_KEYS)) for (const b of row) near(a, b);
  for (const group of ['aeiouy', 'ck', 'kq', 'sz', 'cs', 'uw', 'vw', 'gk', 'gj']) for (const a of group) for (const b of group) if (a !== b) near(a, b);
}
const nearKey = (a, b) => a > 96 && a < 123 && b > 96 && b < 123 && NEAR[(a - 97) * 26 + b - 97] === 1;

/**
 * Like editDistance, with the slips people make most counted as half, a letter
 * doubled or not among them: "qirld" is 1 from "world", "venuzwala" 1.5 from
 * "venezuela". Anything over `max` comes back as more than `max`.
 */
export function slipCost(a, b, max = 2) {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  if (rowA.length <= lb) {
    rowA = new Int32Array(lb + 32);
    rowB = new Int32Array(lb + 32);
    rowC = new Int32Array(lb + 32);
  }
  let prev2 = rowC;
  let prev = rowA;
  let cur = rowB;
  prev[0] = 0;
  for (let j = 1; j <= lb; j++) prev[j] = prev[j - 1] + (b[j - 1] === b[j - 2] ? 1 : 2);
  for (let i = 1; i <= la; i++) {
    const ca = a.charCodeAt(i - 1);
    const before = i > 1 ? a.charCodeAt(i - 2) : 0;
    const drop = ca === before ? 1 : 2;
    cur[0] = prev[0] + drop;
    let least = cur[0];
    for (let j = 1; j <= lb; j++) {
      const cb = b.charCodeAt(j - 1);
      const last = j > 1 ? b.charCodeAt(j - 2) : 0;
      let v = prev[j - 1] + (ca === cb ? 0 : nearKey(ca, cb) ? 1 : 2);
      if (prev[j] + drop < v) v = prev[j] + drop;
      const put = cur[j - 1] + (cb === last ? 1 : 2);
      if (put < v) v = put;
      if (i > 1 && j > 1 && ca === last && before === cb && prev2[j - 2] + 2 < v) v = prev2[j - 2] + 2;
      cur[j] = v;
      if (v < least) least = v;
    }
    if (least > max * 2) return max + 1;
    [prev2, prev, cur] = [prev, cur, prev2];
  }
  return prev[lb] / 2;
}

// Nationality words, by today's country (or by the state's own name, where there is none).
const NATIONS = new Map((
  'AF afghan;AL albanian;DZ algerian;AO angolan;AR argentine argentinian;AM armenian;AU australian;AT austrian austro;AZ azerbaijani azeri;BH bahraini;BD bangladeshi;'
  + 'BY belarusian;BE belgian;BJ beninese;BO bolivian;BA bosnian;BW botswanan;BR brazilian;BG bulgarian;BI burundian;KH cambodian;CM cameroonian;CA canadian;TD chadian;'
  + 'CL chilean;CN chinese sino;CO colombian;CG congolese;HR croatian croat;CU cuban;CY cypriot;CZ czech;DK danish dano;NL dutch;EC ecuadorian;EG egyptian;ER eritrean;'
  + 'EE estonian;ET ethiopian;PH philippine filipino;FI finnish;FR french franco;GA gabonese;GM gambian;GE georgian;DE german germanic;GH ghanaian;GR greek greco;GT guatemalan;'
  + 'GN guinean;GY guyanese;HT haitian;HN honduran;HU hungarian;IS icelandic;IN indian indo;ID indonesian;IR iranian persian;IQ iraqi;IE irish;IL israeli;IT italian italo;'
  + 'JM jamaican;JP japanese;JO jordanian;KZ kazakh;KE kenyan;KR korean;KW kuwaiti;KG kyrgyz;LA laotian;LV latvian;LB lebanese;LR liberian;LY libyan;LT lithuanian;'
  + 'MK macedonian;MG malagasy;MW malawian;MY malaysian malayan;ML malian;MT maltese;MR mauritanian;MX mexican;MD moldovan;MN mongolian mongol;ME montenegrin;MA moroccan;'
  + 'MZ mozambican;MM burmese;NA namibian;NP nepalese;NI nicaraguan;NG nigerian;NO norwegian;OM omani;PK pakistani;PA panamanian;PY paraguayan;PE peruvian;PL polish;'
  + 'PT portuguese;QA qatari;RO romanian;RU russian russo;RW rwandan;SA saudi;SN senegalese;RS serbian;SK slovak;SI slovenian slovene;SO somali;ES spanish;LK lankan;'
  + 'SD sudanese;SE swedish;CH swiss;SY syrian;TW taiwanese;TJ tajik;TZ tanzanian;TH thai;TG togolese;TN tunisian;TR turkish turco ottoman;TM turkmen;UG ugandan;'
  + 'UA ukrainian;GB british english anglo uk;US american us usa;UY uruguayan;UZ uzbek;VE venezuelan;VN vietnamese;YE yemeni;ZM zambian;ZW zimbabwean;'
  + 'scotland scottish;wales welsh;prussia prussian;rome roman;byzantium byzantine;soviet soviet;athens athenian;sparta spartan;venice venetian;genoa genoese;normandy norman'
).split(';').map((x) => x.split(' ')).flatMap(([code, ...words]) => words.map((w) => [w, code])));
/** The country a nationality word is of ("algerian" is DZ), as its two-letter code. */
export const nationOf = (word) => NATIONS.get(word);
/** The words for a country's people and things, the plain one first ("greek", "greco"). */
export const nationWords = (code) => [...NATIONS].filter(([, c]) => c === code).map(([w]) => w);

const ORDINALS = ('first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth '
  + 'seventeenth eighteenth nineteenth twentieth').split(' ');
const NUMBERS = 'one two three four five six seven eight nine ten eleven twelve'.split(' ');
// Wars are called by how long they lasted.
const MORE_NUMBERS = { thirteen: 13, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, eighty: 80, hundred: 100 };
const spellNumber = (n) => NUMBERS[n - 1] || Object.keys(MORE_NUMBERS).find((w) => MORE_NUMBERS[w] === n);
const roman = (n) => {
  let out = '';
  for (const [r, v] of [['x', 10], ['ix', 9], ['v', 5], ['iv', 4], ['i', 1]]) for (; n >= v; n -= v) out += r;
  return out;
};
/** The numbers a name mentions, however they are written: 2 for "World War II", "2nd" and "Second". */
export function numbersOf(text) {
  const words = normalize(text).split(' ');
  return words.map((w, i) => {
    if (/^\d+(?:st|nd|rd|th)?$/.test(w)) return parseInt(w, 10);
    if (ORDINALS.includes(w)) return ORDINALS.indexOf(w) + 1;
    if (NUMBERS.includes(w)) return NUMBERS.indexOf(w) + 1;
    if (MORE_NUMBERS[w]) return MORE_NUMBERS[w];
    if (/^[a-z]+\d+$/.test(w)) return Number(w.replace(/\D+/, '')); // "apollo13"
    // "World War I", "Elizabeth I of England"; not the v of "Brown v. Board".
    const single = i > 0 && (i === words.length - 1 || words[i + 1] === 'of');
    if (/^[ivx]+$/.test(w) && (w.length > 1 || single)) for (let n = 1; n < 40; n++) if (roman(n) === w) return n;
    return 0;
  }).filter(Boolean);
}

const TITLES = /^(?:the )?(?:king|queen|emperor|empress|pope|tsar|czar|kaiser|sultan|shah|prince|princess|president|prime minister|chancellor|sir|lord|lady|captain|admiral|general|marshal|colonel|doctor|dr|professor) (?=\S)/;
const OF_WORDS = 'treaty|peace|siege|sack|fall|battle|eruption|sinking|wreck|assassination|congress|council|partition|unification|conquest|invasion|liberation|coronation|edict';
const STATE_WORDS = 'republic|kingdom|empire|duchy|sultanate|caliphate|principality';
const PAST_STATE = new RegExp(`^(?:the )?(?:state|city state|(?:grand )?${STATE_WORDS.replaceAll('|', '|(?:grand )?')}|county|emirate|khanate) of (?:the )?(.{3,})$`);
const SHORT_WORDS = { rep: 'republic', dem: 'democratic', mts: 'mountains', mtns: 'mountains', mtn: 'mountain', natl: 'national', isl: 'island', govt: 'government', emp: 'empire' };
// Misspellings too far from the name to be a slip. They only count where the name is an answer.
const MISSPELT = {
  oakland: 'auckland', raily: 'raleigh', reily: 'raleigh', raley: 'raleigh', yakouskt: 'yakutsk', yakoutsk: 'yakutsk', ishgal: 'ischgl', ishgl: 'ischgl',
  sienn: 'seine', sienna: 'seine', siene: 'seine', selecud: 'seleucid', selecuds: 'seleucids', selecid: 'seleucid', selecids: 'seleucids', seleceid: 'seleucid',
};

// Real events the game leaves out, spelled right, that are two letters from one it has (Operation Brevity).
export const AS_TYPED = new Set(['brexit']);

// "Titanic sinks", "Berlin Wall coming down", "murder of Lincoln", by the word events go by.
const HAPPENED = [
  [/^(.{3,}) (?:sinks|sank|sunk)$/, 'sinking of $1'],
  [/^(.{3,}) (?:falls|fell|falling|(?:coming|comes|came) down|collapses?|collapsed|collapsing)$/, 'fall of $1'],
  [/^(?:the )?collapse of (?:the )?(.{3,})$/, 'fall of $1'],
  [/^(.{3,}?)s? (?:murder|murdered|killed|killing|shot|shooting|assassinated|death|dies|died)$/, 'assassination of $1'],
  [/^(?:the )?(?:murder|killing|shooting|death) of (.{3,})$/, 'assassination of $1'],
  [/^(.{3,}) (?:erupts|erupted|erupting)$/, 'eruption of $1'],
  // "Telephone invention", "Suez Canal opening", "creation of the internet",
  // "inventing the wheel", "construction of the pyramids".
  [/^(.{3,}?)s? (invention|discovery|opening|building|founding|coronation|abdication|execution|trial|funeral|election|impeachment|resignation|repeal|abolition|introduction|launch|birth|death)$/, '$2 of $1'],
  [/^(?:the )?(?:creation|development|birth|making|introduction|introducing|origins?|rise|start|beginning) of (?:the )?(.{3,})$/, 'invention of $1'],
  [/^(?:inventing|creating|developing) (?:the )?(.{3,})$/, 'invention of $1'],
  [/^(?:discovering|finding|the finding of|finding of) (?:the )?(.{3,})$/, 'discovery of $1'],
  [/^(?:the )?invention of (?:the )?(.{3,})$/, 'discovery of $1'],
  [/^(?:the )?discovery of (?:the )?(.{3,})$/, 'invention of $1'],
  [/^(?:the )?(?:construction|constructing|completion|creation|erection|making) (?:of )?(?:the )?(.{3,})$/, 'building of $1'],
  [/^(?:building|constructing) (?:the )?(.{3,})$/, 'building of $1'],
  [/^(?:the )?(?:foundation|creation|establishment|birth|start|formation) of (?:the )?(.{3,})$/, 'founding of $1'],
  [/^(?:the )?burning of (.{3,})$/, 'great fire of $1'],
  // The start, the end or the signing of something is still that thing.
  [/^(?:the )?(?:start|beginning|outbreak|end|ending|signing) of (?:the )?(.{3,})$/, '$1'],
  [/^(.{4,}) (?:starts|started|begins|began|ends|ended|ending|breaks out|broke out)$/, '$1'],
];
const WORLD_WAR = [
  [/\bww ?(?:1|i|one)\b|\bworld war (?:1|one)\b|\bfirst world war\b/, 'world war i'],
  [/\bww ?(?:2|ii|two)\b|\bworld war (?:2|two)\b|\bsecond world war\b/, 'world war ii'],
];

/**
 * Other ways to write a guess, for when nothing goes by it as typed: "1st" for
 * First, "Henry the Eighth", "Versailles Treaty", "Rep of Congo", "Titanic
 * sinks", "end of WW2".
 *
 * `people`, `events` and `states` say what the question asks for: only people
 * have titles to leave out (General Santos is a city) and numbers, and only
 * countries are a republic or a kingdom, which a state of the past may be called
 * or not (`past`: "State of Chu"). With `slips`, only the ways that can be
 * misspelt as well: "Republic of Roman" is two letters from the Republic of Yemen.
 */
export function rewordings(guess, { people = false, events = false, states = false, past = false, slips = false } = {}) {
  const s = normalize(guess);
  const out = new Set();
  const words = s.split(' ');
  const head = words.slice(0, -1);
  const last = words[words.length - 1];
  const nth = (w) => (/^\d{1,2}(?:st|nd|rd|th)$/.test(w) ? parseInt(w, 10) : ORDINALS.indexOf(w) + 1);
  let spelled = words.map((w) => (/^\d{1,2}(?:st|nd|rd|th)$/.test(w) ? ORDINALS[parseInt(w, 10) - 1] || w : SHORT_WORDS[w] || w)).join(' ');
  // "7 years war", "30 years' war".
  if (events) spelled = spelled.replace(/^(\d+)(?= (?:years?|days?|weeks?|months?)\b)/, (n) => spellNumber(Number(n)) || n);
  out.add(spelled);
  // "3 French Republic", "2 World War"; "6 Day War" counts the days.
  if ((events || states) && head.length && /^[1-9]$/.test(words[0]) && !/^(?:years?|days?|weeks?|months?)$/.test(words[1])) {
    out.add([ORDINALS[words[0] - 1], ...spelled.split(' ').slice(1)].join(' '));
  }
  if (head.length && last === 'is') out.add([...head, 'islands'].join(' '));
  if (head.length && last === 'np') out.add([...head, 'national park'].join(' '));
  if (people && head.length) {
    // Rulers: "Louis the 14th", "Louis Fourteenth", "Louis 14".
    const n = nth(last) || (/^\d{1,2}$/.test(last) ? Number(last) : 0);
    if (n > 0 && n < 30) out.add([...(head[head.length - 1] === 'the' ? head.slice(0, -1) : head), roman(n)].join(' '));
  }
  if (events && !slips) {
    if (head.length && NUMBERS.includes(last)) out.add([...head, NUMBERS.indexOf(last) + 1].join(' '));
    // One war of several, or several called one.
    if (/ wars?$/.test(spelled)) out.add(/ war$/.test(spelled) ? `${spelled}s` : spelled.slice(0, -1));
    const plain = WORLD_WAR.reduce((x, [test, name]) => x.replace(test, name), spelled);
    out.add(plain);
    for (const [test, said] of HAPPENED) if (test.test(plain)) out.add(plain.replace(test, said));
  }
  // "Zika pandemic", "swine flu outbreak": whatever a disease's spread is called.
  const sick = events && /^(?:the )?(.{3,}) (?:epidemics?|pandemics?|outbreaks?|plagues?|virus)$/.exec(spelled);
  if (sick) out.add(sick[1]);
  const turned = new RegExp(`^(.{3,}) (${states && !slips ? `${OF_WORDS}|${STATE_WORDS}` : OF_WORDS})$`).exec(spelled);
  if (turned) out.add(`${turned[2]} of ${turned[1]}`);
  const plainState = past && !slips && PAST_STATE.exec(spelled);
  if (plainState) out.add(plainState[1]);
  if (people) for (const x of [s, ...out]) if (TITLES.test(x)) out.add(x.replace(TITLES, ''));
  const meant = MISSPELT[s.replace(/ /g, '')];
  if (meant) out.add(meant);
  out.delete(s);
  return [...out].filter(Boolean);
}

/**
 * A name said with a year, "Titanic 1912", "1986 Chernobyl", "Cannae 216 BC":
 * the name, and the years it can mean (negative for BC, either without an era).
 */
export function namedInYear(guess) {
  const s = normalize(guess);
  const last = /^(.{3,}?)(?: (?:of|in|from))? (\d{3,4})(?: (bce?|ad|ce))?$/.exec(s);
  const first = last ? null : /^(\d{3,4}) (?:the )?(\D.{2,})$/.exec(s);
  if (!last && !first) return null;
  const year = Number(last ? last[2] : first[1]);
  const era = last?.[3];
  return { name: last ? last[1] : first[2], years: era ? [era.startsWith('b') ? -year : year] : [year, -year] };
}

/** How many typos we forgive for a guess of this (key) length. */
export function typoAllowance(len) {
  if (len >= 9) return 2;
  if (len >= 5) return 1;
  return 0;
}

// North, south, east and west as the languages of the game write them, alone or
// at the start of a word (Nordvietnam, Ostdeutschland).
const COMPASS = [
  /^(?:north(?:ern)?$|nord|norte$|utara$|sep?tentrional|север|βορει|उत्तर|ה?צפונ)/,
  /^(?:south(?:ern)?$|sud(?!an|et)|sur$|sul$|selatan$|meridional|юг|южн|νοτι|दक्षिण|ה?דרומ)/,
  /^(?:east(?:ern)?$|l?est$|este$|leste$|ost(?!e)|oriental|timur$|восточ|ανατολικ|पूर्व|ה?מזרח)/,
  /^(?:west(?:ern)?$|l?ouest$|oeste$|west(?!f)|occ?idental|barat$|запад|δυτικ|पश्चिम|ה?מערב)/,
];
/** The directions in a name, as a string of 0 to 3 (north, south, east, west): "2" for "East Germany". */
export function compassOf(label) {
  let found = '';
  for (const w of normalize(label).split(' ')) {
    const i = COMPASS.findIndex((re) => re.test(w));
    if (i >= 0) found += i;
  }
  return found;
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

const TITLED = /^([^,]+), (?:\d+(?:st|nd|rd|th) )?(Duke|Duchess|Marquess|Marquis|Marchioness|Earl|Count|Countess|Viscount|Viscountess|Baron|Baroness|Lord|Prince|Princess)(?: of)? ([^,]+)/;
/** What a peer is called: "Archibald Primrose, 5th Earl of Rosebery" is Lord Rosebery, or just Rosebery. */
function titlesOf(name) {
  const m = TITLED.exec(String(name ?? ''));
  if (!m) return [];
  const [who, title, place] = [m[1], m[2], m[3]].map(normalize);
  return [who, place, `lord ${place}`, `${title} ${place}`, `${title} of ${place}`];
}

/**
 * Surnames a person is called by alone: "Ludwig van Beethoven" gives
 * "beethoven" and "van beethoven". Rulers ("Henry VIII", "Louis XIV of France")
 * and epithets ("Alexander the Great") have none; "William Pitt the Younger"
 * and "Arthur Wellesley, 1st Duke of Wellington" are Pitt and Wellesley.
 */
export function surnamesOf(name) {
  // "Xianfeng" for the Xianfeng Emperor, "Wu of Han" for Emperor Wu of Han.
  const reign = /^(?:(?:Emperor|Empress) (.+)|(.+) (?:Emperor|Empress))$/.exec(String(name ?? ''));
  if (reign) return [normalize(reign[1] || reign[2])];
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
  if (first < last) out.push(words.slice(first, last + 1).join(' '));
  // All but the first names ("Vaughan Williams", "Serpa Pinto", "Vigée Le Brun"),
  // and the first and last without what is between them ("Wolfgang Mozart").
  for (let i = 1; i < last; i++) if (words[i].length > 1) out.push(words.slice(i, last + 1).join(' '));
  if (last > 1 && words[0].length > 1) out.push(`${words[0]} ${surname}`);
  // "R. B. Bennett" for Richard Bedford Bennett.
  if (last > 1) out.push(`${words.slice(0, last).map((w) => w[0]).join(' ')} ${surname}`);
  return [...new Set([...out, ...titlesOf(name)])];
}

/** How much of one name a slip may change: a letter in "Monet", two in "Pasteur". */
const nameSlips = (len) => (len < 7 ? 1 : len < 10 ? 2 : 3);
/**
 * Whether the first and last names typed are each close to a person's, not just
 * the whole: "Louis Pasteur" is three letters from Louis Castel, but Pasteur
 * isn't Castel. `k` is the person's name as a key, "louiscastel".
 */
export function closeNames(guess, k) {
  const words = normalize(guess).split(' ').filter((w) => w && !SUFFIXES.test(w));
  if (words.length < 2) return true;
  const near = (w, part) => {
    const most = nameSlips(w.length);
    for (let n = Math.max(2, w.length - 2); n <= w.length + 2; n++) {
      const x = part(n);
      if (editDistance(w, x, most) <= most || skeleton(w) === skeleton(x)) return true;
    }
    return false;
  };
  return near(words[words.length - 1], (n) => k.slice(-n)) && near(words[0], (n) => k.slice(0, n));
}

/**
 * The name a ruler goes by without a number or an epithet: "francis" for
 * "Francis II, Holy Roman Emperor", "catherine" for "Catherine the Great".
 */
export function rulerKey(name) {
  const bare = String(name ?? '').replace(/^(?:Emperor|Empress|King|Queen|Pope|Tsar|Sultan|Saint) (?=\p{Lu})/u, '');
  const m = /^(\p{L}[\p{L}' -]*?)(?: (?:[IVX]+|the \p{Lu}[\p{L}-]*)(?=$|[\s,.(])|, (?:King|Queen|Emperor|Empress|Holy Roman))/u.exec(bare) || RULER_ELSEWHERE.exec(bare);
  return m ? key(m[1]) : '';
}
// How a ruler's number is written in Greek («Ερρίκος Η΄»), Hebrew ("הנרי השמיני") and Hindi ("हेनरी अष्टम").
const RULER_ELSEWHERE = /^(\p{L}[\p{L}\p{M}'’׳ -]*?) (?:[Α-ΩΪ]{1,3}['’΄ʹ´](?=$|[\s,(])|ה(?:ראשו|שני|שלישי|רביעי|חמישי|שישי|ששי|שביעי|שמיני|תשיעי|עשירי|אחד עשר|שנים עשר)|(?:प्रथम|द्वितीय|तृतीय|चतुर्थ|पंचम|षष्ठम|षष्टम|सप्तम|अष्टम|नवम|दशम)(?=$|[\s,(]))/u;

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

// What happened, in "discovery of …" and the like: no name for it by itself.
const HAPPENING = new Set([
  'discovery', 'invention', 'building', 'construction', 'opening', 'founding', 'foundation', 'birth', 'death', 'murder', 'execution', 'trial',
  'election', 'abdication', 'coronation', 'impeachment', 'resignation', 'funeral', 'publication', 'launch', 'arrival', 'introduction', 'cloning',
  'unveiling', 'repeal', 'exile', 'conversion', 'disappearance', 'abolition', 'destruction', 'partition', 'annexation', 'unification', 'reunification',
  'declaration', 'proclamation', 'council', 'congress', 'conference', 'panic', 'occupation', 'reform', 'reforms', 'golden', 'little', 'black', 'summer',
  'winter', 'separation', 'dissolution', 'collapse', 'creation', 'establishment', 'signing', 'expulsion', 'crossing', 'voyage', 'journey', 'visit',
  'settlement', 'domestication', 'adoption', 'release', 'capture', 'attack', 'raid', 'storming', 'burning', 'theft',
]);

/** "Assassination", "the discovery": says what kind of event, and no event at all. */
export const saysNoEvent = (guess) => normalize(guess).split(' ').every((w) => EVENT_WORDS.has(w) || HAPPENING.has(w));

/**
 * What a war or event is called by alone: "algerian" for the Algerian War,
 * "american" for the American Revolutionary War, "spanishsuccession" and
 * "spanish" for the War of the Spanish Succession.
 */
export function eventShortKeys(name, own = true) {
  const words = normalize(String(name ?? '').replace(/ \([^)]*\)$/, '')).split(' ').filter(Boolean);
  let rest = words.filter((w) => !EVENT_WORDS.has(w));
  if (rest.some((w) => !/^\d+$/.test(w))) rest = rest.filter((w) => !/^\d+$/.test(w));
  if (!rest.length || rest.length > 3 || rest.length === words.length || (rest.length === 1 && HAPPENING.has(rest[0]))) return [];
  const out = [rest.join('')];
  // "Cuban" is the Cuban Missile Crisis, but "French" isn't the First Indochina
  // War for one of its other names, the French Indochina War, and "discovery"
  // isn't the Discovery of Brazil.
  if (rest.length > 1 && rest[0].length >= 5 && !HAPPENING.has(rest[0]) && (own || !nationOf(rest[0]))) out.push(rest[0]);
  // "Assassination of Garfield", "Trial of Galilei": the surname is enough.
  const whose = /^((?:Assassination|Murder|Execution|Death|Trial|Coronation|Funeral|Abdication|Impeachment|Resignation|Election|Exile) of) (?:\p{Lu}[\p{L}.'’-]* )+(\p{Lu}[\p{Ll}'’-]{3,})$/u.exec(String(name ?? ''));
  if (whose) out.push(key(`${whose[1]} ${whose[2]}`));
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
  + 'village villages medina walled fortified medieval royal refuge heritage world rock art paintings drawings carvings petroglyphs '
  + 'stones dolmen dolmens megalith megaliths megalithic shelter shelters underground prehistoric settlement oppidum barrow broch villa '
  + 'arena amphitheatre amphitheater theatre theater walls kofun').split(' '));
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
