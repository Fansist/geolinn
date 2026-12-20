// Conditions that follow a head: "starting with B", "whose flag has red on
// it", "in the 1500s". Columns: es pt fr de id ru el hi he.
//
// A cell may differ by the head's gender ({ f, m, n }, for German and
// Russian). A cell starting with "," is a clause joined with a comma (in
// Hindi it goes after the verb). In Hindi, "^" puts the condition before the
// noun ("16वीं सदी में लड़ी गई कोई लड़ाई").

const LANGS = ['es', 'pt', 'fr', 'de', 'id', 'ru', 'el', 'hi', 'he'];
const row = (cells) => Object.fromEntries(cells.map((c, i) => [LANGS[i], c]));

export const MODS = {};
const add = (english, cells) => {
  if (cells.length !== LANGS.length) throw new Error(`mods: ${english} has ${cells.length} languages`);
  if (MODS[english]) throw new Error(`mods: ${english} twice`);
  MODS[english] = row(cells);
};
/** One template per language, filled from a table of words. */
const family = (englishTemplate, templates, words) => {
  for (const [key, ...ws] of words) {
    add(englishTemplate.replace('{w}', key), templates.map((t, i) => {
      const fillOne = (s) => s.replace('{w}', ws[i]);
      return typeof t === 'string' ? fillOne(t) : Object.fromEntries(Object.entries(t).map(([g, s]) => [g, fillOne(s)]));
    }));
  }
};

// Letters and endings, from the prompt itself.
const gendered = (f, m) => ({ f, m, n: m });
export const MOD_PATTERNS = [
  [/^starting with (?<L>[A-Z])$/, row([
    'cuyo nombre en inglés empieza por {L}',
    'cujo nome em inglês começa com {L}',
    'dont le nom anglais commence par {L}',
    { n: ', dessen englischer Name mit {L} beginnt', m: ', dessen englischer Name mit {L} beginnt', f: ', deren englischer Name mit {L} beginnt' },
    'yang nama Inggrisnya diawali huruf {L}',
    gendered(', название которой по-английски начинается на {L}', ', название которого по-английски начинается на {L}'),
    'με αγγλικό όνομα που αρχίζει από {L}',
    ', जिसका अंग्रेज़ी नाम {L} से शुरू होता है',
    'ששמה באנגלית מתחיל באות {L}',
  ])],
  [/^ending in "?(?<E>[^"]+)"?$/, row([
    'cuyo nombre en inglés termina en «{E}»',
    'cujo nome em inglês termina em “{E}”',
    'dont le nom anglais se termine par « {E} »',
    { n: ', dessen englischer Name auf „{E}“ endet', m: ', dessen englischer Name auf „{E}“ endet', f: ', deren englischer Name auf „{E}“ endet' },
    'yang nama Inggrisnya berakhiran "{E}"',
    gendered(', название которой по-английски оканчивается на «{E}»', ', название которого по-английски оканчивается на «{E}»'),
    'με αγγλικό όνομα που τελειώνει σε «{E}»',
    ', जिसका अंग्रेज़ी नाम "{E}" पर ख़त्म होता है',
    'ששמה באנגלית מסתיים ב-"\u2066{E}\u2069"',
  ])],
  [/^with the letter (?<L>[A-Z]) in its name$/, row([
    'con la letra {L} en su nombre en inglés',
    'com a letra {L} no nome em inglês',
    'avec la lettre {L} dans son nom anglais',
    'mit einem {L} im englischen Namen',
    'yang nama Inggrisnya mengandung huruf {L}',
    gendered(', в английском названии которой есть буква {L}', ', в английском названии которого есть буква {L}'),
    'με το γράμμα {L} στο αγγλικό της όνομα',
    ', जिसके अंग्रेज़ी नाम में {L} अक्षर हो',
    'שבשמה באנגלית יש את האות {L}',
  ])],
  [/^with no letter (?<L>[A-Z]) in its name$/, row([
    'sin la letra {L} en su nombre en inglés',
    'sem a letra {L} no nome em inglês',
    'sans la lettre {L} dans son nom anglais',
    'ohne {L} im englischen Namen',
    'yang nama Inggrisnya tanpa huruf {L}',
    gendered(', в английском названии которой нет буквы {L}', ', в английском названии которого нет буквы {L}'),
    'χωρίς το γράμμα {L} στο αγγλικό της όνομα',
    ', जिसके अंग्रेज़ी नाम में {L} अक्षर न हो',
    'שבשמה באנגלית אין את האות {L}',
  ])],
  [/^whose capital starts with (?<L>[A-Z])$/, row([
    'cuya capital empieza por {L} (en inglés)',
    'cuja capital começa com {L} (em inglês)',
    'dont la capitale commence par {L} (en anglais)',
    ', dessen Hauptstadt auf Englisch mit {L} beginnt',
    'yang nama ibu kotanya dalam bahasa Inggris diawali huruf {L}',
    ', столица которой по-английски начинается на {L}',
    'της οποίας η πρωτεύουσα αρχίζει από {L} (στα αγγλικά)',
    ', जिसकी राजधानी का अंग्रेज़ी नाम {L} से शुरू होता है',
    'ששם בירתה באנגלית מתחיל באות {L}',
  ])],
];

// Spelling, size and shape.
add('with a two-word name', [
  'cuyo nombre en inglés tiene dos palabras', 'cujo nome em inglês tem duas palavras', 'dont le nom anglais compte deux mots',
  'mit zwei Wörtern im englischen Namen', 'yang nama Inggrisnya terdiri dari dua kata',
  gendered(', английское название которой состоит из двух слов', ', английское название которого состоит из двух слов'),
  'με αγγλικό όνομα δύο λέξεων', ', जिसके अंग्रेज़ी नाम में दो शब्द हों', 'ששמה באנגלית מורכב משתי מילים',
]);
add('with three or more words in its name', [
  'cuyo nombre en inglés tiene tres palabras o más', 'cujo nome em inglês tem três palavras ou mais', 'dont le nom anglais compte trois mots ou plus',
  'mit drei oder mehr Wörtern im englischen Namen', 'yang nama Inggrisnya terdiri dari tiga kata atau lebih',
  gendered(', английское название которой состоит из трёх слов или более', ', английское название которого состоит из трёх слов или более'),
  'με αγγλικό όνομα τριών ή περισσότερων λέξεων', ', जिसके अंग्रेज़ी नाम में तीन या ज़्यादा शब्द हों', 'ששמה באנגלית מורכב משלוש מילים או יותר',
]);
add('with more than one word in its name', [
  'cuyo nombre en inglés tiene más de una palabra', 'cujo nome em inglês tem mais de uma palavra', 'dont le nom anglais compte plus d\u2019un mot',
  'mit mehr als einem Wort im englischen Namen', 'yang nama Inggrisnya lebih dari satu kata',
  gendered(', английское название которой состоит из нескольких слов', ', английское название которого состоит из нескольких слов'),
  'με αγγλικό όνομα πάνω από μία λέξη', ', जिसके अंग्रेज़ी नाम में एक से ज़्यादा शब्द हों', 'ששמה באנגלית מורכב מיותר ממילה אחת',
]);
for (const n of ['4', '5', '6']) {
  add(`with ${n} letters or fewer`, [
    `cuyo nombre en inglés tiene ${n} letras o menos`, `cujo nome em inglês tem ${n} letras ou menos`, `dont le nom anglais a ${n} lettres ou moins`,
    `mit höchstens ${n} Buchstaben im englischen Namen`, `yang nama Inggrisnya paling banyak ${n} huruf`,
    gendered(`, английское название которой не длиннее ${n} букв`, `, английское название которого не длиннее ${n} букв`),
    `με αγγλικό όνομα έως ${n} γράμματα`, `, जिसके अंग्रेज़ी नाम में ${n} या कम अक्षर हों`, `ששמה באנגלית בן ${n} אותיות או פחות`,
  ]);
}
add('with a double letter in its name', [
  'con una letra doble en su nombre en inglés', 'com uma letra dobrada no nome em inglês', 'avec une lettre doublée dans son nom anglais',
  'mit einem Doppelbuchstaben im englischen Namen', 'yang nama Inggrisnya mengandung huruf ganda',
  gendered(', в английском названии которой есть удвоенная буква', ', в английском названии которого есть удвоенная буква'),
  'με διπλό γράμμα στο αγγλικό της όνομα', ', जिसके अंग्रेज़ी नाम में कोई अक्षर लगातार दो बार आए', 'שבשמה באנגלית יש אות כפולה',
]);
add('that starts and ends with the same letter', [
  'cuyo nombre en inglés empieza y termina con la misma letra', 'cujo nome em inglês começa e termina com a mesma letra',
  'dont le nom anglais commence et finit par la même lettre',
  { n: ', dessen englischer Name mit demselben Buchstaben beginnt und endet', m: ', dessen englischer Name mit demselben Buchstaben beginnt und endet', f: ', deren englischer Name mit demselben Buchstaben beginnt und endet' },
  'yang nama Inggrisnya diawali dan diakhiri huruf yang sama',
  gendered(', английское название которой начинается и заканчивается одной буквой', ', английское название которого начинается и заканчивается одной буквой'),
  'με αγγλικό όνομα που αρχίζει και τελειώνει με το ίδιο γράμμα', ', जिसका अंग्रेज़ी नाम एक ही अक्षर से शुरू और ख़त्म हो', 'ששמה באנגלית מתחיל ונגמר באותה אות',
]);

family('with over {w} people', [
  'con más de {w} de habitantes', 'com mais de {w} de habitantes', 'de plus de {w} d\u2019habitants', 'mit über {w} Einwohnern',
  'berpenduduk lebih dari {w} jiwa', 'с населением более {w}', 'με πάνω από {w} κατοίκους', ', जिसकी आबादी {w} से ज़्यादा हो', 'עם יותר מ-{w} תושבים',
], [
  ['1 million', '1 millón', '1 milhão', '1 million', '1 Million', '1 juta', '1 млн человек', '1 εκατομμύριο', '10 लाख', 'מיליון'],
  ['50 million', '50 millones', '50 milhões', '50 millions', '50 Millionen', '50 juta', '50 млн человек', '50 εκατομμύρια', '5 करोड़', '50 מיליון'],
  ['100 million', '100 millones', '100 milhões', '100 millions', '100 Millionen', '100 juta', '100 млн человек', '100 εκατομμύρια', '10 करोड़', '100 מיליון'],
]);
// "יותר מ-מיליון" reads badly: one million is said as a word.
MODS['with over 1 million people'].he = 'עם יותר ממיליון תושבים';
add('with fewer than 1 million people', [
  'con menos de 1 millón de habitantes', 'com menos de 1 milhão de habitantes', 'de moins d\u2019un million d\u2019habitants', 'mit weniger als 1 Million Einwohnern',
  'berpenduduk kurang dari 1 juta jiwa', 'с населением менее 1 млн человек', 'με λιγότερους από 1 εκατομμύριο κατοίκους', ', जिसकी आबादी 10 लाख से कम हो', 'עם פחות ממיליון תושבים',
]);
add('larger than 1 million km²', [
  'de más de 1 millón de km²', 'com mais de 1 milhão de km²', 'de plus d\u2019un million de km²', 'mit über 1 Million km² Fläche',
  'yang luasnya lebih dari 1 juta km²', 'площадью более 1 млн км²', 'με έκταση πάνω από 1 εκατομμύριο km²', ', जिसका क्षेत्रफल 10 लाख वर्ग किमी से ज़्यादा हो', 'ששטחה גדול ממיליון קמ״ר',
]);
add('smaller than 1,000 km²', [
  'de menos de 1000 km²', 'com menos de 1.000 km²', 'de moins de 1 000 km²', 'mit weniger als 1000 km² Fläche',
  'yang luasnya kurang dari 1.000 km²', 'площадью менее 1000 км²', 'με έκταση κάτω από 1.000 km²', ', जिसका क्षेत्रफल 1,000 वर्ग किमी से कम हो', 'ששטחה קטן מ-1,000 קמ״ר',
]);
add('with a Pacific coast', [
  'con costa en el Pacífico', 'com litoral no Pacífico', 'avec une côte sur le Pacifique', 'mit Pazifikküste',
  'yang berpantai di Samudra Pasifik', 'с выходом к Тихому океану', 'με ακτές στον Ειρηνικό', ', जिसका तट प्रशांत महासागर पर हो', 'עם חוף לאוקיינוס השקט',
]);

// Coasts.
family('with a coast on the {w}', [
  'con costa en {w}', 'com litoral {w}', 'bordé par {w}', 'mit Küste {w}', 'yang berpantai di {w}', 'с выходом к {w}', 'με ακτές {w}', ', जिसका तट {w} पर हो', 'עם חוף {w}',
], [
  ['Adriatic Sea', 'el mar Adriático', 'no mar Adriático', 'la mer Adriatique', 'an der Adria', 'Laut Adriatik', 'Адриатическому морю', 'στην Αδριατική', 'एड्रियाटिक सागर', 'לים האדריאטי'],
  ['Baltic Sea', 'el mar Báltico', 'no mar Báltico', 'la mer Baltique', 'an der Ostsee', 'Laut Baltik', 'Балтийскому морю', 'στη Βαλτική', 'बाल्टिक सागर', 'לים הבלטי'],
  ['Black Sea', 'el mar Negro', 'no mar Negro', 'la mer Noire', 'am Schwarzen Meer', 'Laut Hitam', 'Чёрному морю', 'στη Μαύρη Θάλασσα', 'काला सागर', 'לים השחור'],
  ['Caspian Sea', 'el mar Caspio', 'no mar Cáspio', 'la mer Caspienne', 'am Kaspischen Meer', 'Laut Kaspia', 'Каспийскому морю', 'στην Κασπία', 'कैस्पियन सागर', 'לים הכספי'],
  ['Mediterranean Sea', 'el Mediterráneo', 'no Mediterrâneo', 'la Méditerranée', 'am Mittelmeer', 'Laut Tengah', 'Средиземному морю', 'στη Μεσόγειο', 'भूमध्य सागर', 'לים התיכון'],
  ['North Sea', 'el mar del Norte', 'no mar do Norte', 'la mer du Nord', 'an der Nordsee', 'Laut Utara', 'Северному морю', 'στη Βόρεια Θάλασσα', 'उत्तरी सागर', 'לים הצפוני'],
  ['Persian Gulf', 'el golfo Pérsico', 'no golfo Pérsico', 'le golfe Persique', 'am Persischen Golf', 'Teluk Persia', 'Персидскому заливу', 'στον Περσικό Κόλπο', 'फ़ारस की खाड़ी', 'למפרץ הפרסי'],
  ['Red Sea', 'el mar Rojo', 'no mar Vermelho', 'la mer Rouge', 'am Roten Meer', 'Laut Merah', 'Красному морю', 'στην Ερυθρά Θάλασσα', 'लाल सागर', 'לים סוף'],
]);

// Flags.
family('whose flag has {w} on it', [
  'con {w} en su bandera', 'com {w} na bandeira', 'dont le drapeau contient {w}', ', dessen Flagge {w} enthält',
  'yang benderanya berwarna {w}', ', на флаге которой есть {w}', 'με {w} στη σημαία της', ', जिसके झंडे में {w} रंग हो', 'שיש {w} בדגל שלה',
], [
  ['red', 'rojo', 'vermelho', 'du rouge', 'Rot', 'merah', 'красный цвет', 'κόκκινο', 'लाल', 'אדום'],
  ['orange', 'naranja', 'laranja', 'de l\u2019orange', 'Orange', 'oranye', 'оранжевый цвет', 'πορτοκαλί', 'नारंगी', 'כתום'],
  ['yellow or gold', 'amarillo o dorado', 'amarelo ou dourado', 'du jaune ou de l\u2019or', 'Gelb oder Gold', 'kuning atau emas', 'жёлтый или золотой цвет', 'κίτρινο ή χρυσό', 'पीला या सुनहरा', 'צהוב או זהב'],
  ['green', 'verde', 'verde', 'du vert', 'Grün', 'hijau', 'зелёный цвет', 'πράσινο', 'हरा', 'ירוק'],
  ['blue', 'azul', 'azul', 'du bleu', 'Blau', 'biru', 'синий или голубой цвет', 'μπλε', 'नीला', 'כחול'],
  ['white', 'blanco', 'branco', 'du blanc', 'Weiß', 'putih', 'белый цвет', 'λευκό', 'सफ़ेद', 'לבן'],
  ['black', 'negro', 'preto', 'du noir', 'Schwarz', 'hitam', 'чёрный цвет', 'μαύρο', 'काला', 'שחור'],
]);
family('with {w} on its flag', [
  'con {w} en su bandera', 'com {w} na bandeira', 'avec {w} sur son drapeau', 'mit {w} auf der Flagge',
  'yang benderanya bergambar {w}', ', на флаге которой есть {w}', 'με {w} στη σημαία της', ', जिसके झंडे पर {w} हो', 'שבדגל שלה יש {w}',
], [
  ['a star', 'una estrella', 'uma estrela', 'une étoile', 'einem Stern', 'bintang', 'звезда', 'ένα αστέρι', 'तारा', 'כוכב'],
  ['a crescent moon', 'una media luna', 'uma lua crescente', 'un croissant de lune', 'einer Mondsichel', 'bulan sabit', 'полумесяц', 'μια ημισέληνο', 'अर्धचंद्र', 'סהר'],
  ['a sun', 'un sol', 'um sol', 'un soleil', 'einer Sonne', 'matahari', 'солнце', 'έναν ήλιο', 'सूरज', 'שמש'],
  ['a cross', 'una cruz', 'uma cruz', 'une croix', 'einem Kreuz', 'salib', 'крест', 'έναν σταυρό', 'क्रॉस का निशान', 'צלב'],
  ['a bird', 'un ave', 'uma ave', 'un oiseau', 'einem Vogel', 'burung', 'птица', 'ένα πουλί', 'कोई पक्षी', 'ציפור'],
  ['a triangle', 'un triángulo', 'um triângulo', 'un triangle', 'einem Dreieck', 'segitiga', 'треугольник', 'ένα τρίγωνο', 'त्रिकोण', 'משולש'],
  ['a weapon', 'un arma', 'uma arma', 'une arme', 'einer Waffe', 'senjata', 'оружие', 'ένα όπλο', 'कोई हथियार', 'נשק'],
  ['an animal', 'un animal', 'um animal', 'un animal', 'einem Tier', 'hewan', 'животное', 'ένα ζώο', 'कोई जानवर', 'בעל חיים'],
  ['a tree, leaf or plant', 'un árbol, una hoja o una planta', 'uma árvore, folha ou planta', 'un arbre, une feuille ou une plante', 'einem Baum, Blatt oder einer Pflanze', 'pohon, daun, atau tanaman', 'дерево, лист или растение', 'ένα δέντρο, φύλλο ή φυτό', 'पेड़, पत्ती या पौधा', 'עץ, עלה או צמח'],
  ['the Union Jack', 'la bandera británica', 'a bandeira britânica', 'l\u2019Union Jack', 'dem Union Jack', 'Union Jack', 'британский флаг', 'τη βρετανική σημαία', 'यूनियन जैक', 'דגל בריטניה'],
]);
add('whose flag has a Nordic cross', [
  'con una cruz nórdica en su bandera', 'com uma cruz nórdica na bandeira', 'dont le drapeau porte une croix scandinave', ', dessen Flagge ein skandinavisches Kreuz zeigt',
  'yang benderanya bergambar salib Nordik', ', на флаге которой скандинавский крест', 'με σκανδιναβικό σταυρό στη σημαία της', ', जिसके झंडे पर नॉर्डिक क्रॉस हो', 'שבדגל שלה צלב נורדי',
]);
add('whose flag has green, yellow and red', [
  'con verde, amarillo y rojo en su bandera', 'com verde, amarelo e vermelho na bandeira', 'dont le drapeau contient du vert, du jaune et du rouge', ', dessen Flagge Grün, Gelb und Rot enthält',
  'yang benderanya berwarna hijau, kuning, dan merah', ', на флаге которой есть зелёный, жёлтый и красный', 'με πράσινο, κίτρινο και κόκκινο στη σημαία της', ', जिसके झंडे में हरा, पीला और लाल हो', 'שבדגל שלה ירוק, צהוב ואדום',
]);
add('whose flag has just two colours', [
  'cuya bandera tiene solo dos colores', 'cuja bandeira tem só duas cores', 'dont le drapeau n\u2019a que deux couleurs', ', dessen Flagge nur zwei Farben hat',
  'yang benderanya hanya dua warna', ', флаг которой всего двух цветов', 'με μόνο δύο χρώματα στη σημαία της', ', जिसके झंडे में केवल दो रंग हों', 'שבדגל שלה רק שני צבעים',
]);
family('whose flag has three {w} stripes', [
  'cuya bandera tiene tres franjas {w}', 'cuja bandeira tem três faixas {w}', 'dont le drapeau a trois bandes {w}', ', dessen Flagge drei {w} Streifen hat',
  'yang benderanya bergaris tiga {w}', ', флаг которой из трёх {w} полос', 'με τρεις {w} λωρίδες στη σημαία της', ', जिसके झंडे में तीन {w} पट्टियाँ हों', 'שבדגל שלה שלושה פסים {w}',
], [
  ['horizontal', 'horizontales', 'horizontais', 'horizontales', 'waagerechte', 'mendatar', 'горизонтальных', 'οριζόντιες', 'आड़ी', 'אופקיים'],
  ['vertical', 'verticales', 'verticais', 'verticales', 'senkrechte', 'tegak', 'вертикальных', 'κάθετες', 'खड़ी', 'אנכיים'],
]);
family('whose flag is only {w}', [
  'cuya bandera es solo {w}', 'cuja bandeira é só {w}', 'dont le drapeau est uniquement {w}', ', dessen Flagge nur {w} ist',
  'yang benderanya hanya {w}', ', флаг которой только {w}', 'με σημαία μόνο {w}', ', जिसका झंडा केवल {w} हो', 'שהדגל שלה רק {w}',
], [
  ['blue and yellow', 'azul y amarilla', 'azul e amarela', 'bleu et jaune', 'Blau und Gelb', 'biru dan kuning', 'синий и жёлтый', 'μπλε και κίτρινη', 'नीला और पीला', 'כחול וצהוב'],
  ['green and white', 'verde y blanca', 'verde e branca', 'vert et blanc', 'Grün und Weiß', 'hijau dan putih', 'зелёный и белый', 'πράσινη και λευκή', 'हरा और सफ़ेद', 'ירוק ולבן'],
  ['red and white', 'roja y blanca', 'vermelha e branca', 'rouge et blanc', 'Rot und Weiß', 'merah dan putih', 'красный и белый', 'κόκκινη και λευκή', 'लाल और सफ़ेद', 'אדום ולבן'],
]);
add('whose flag is red, white and blue', [
  'cuya bandera es roja, blanca y azul', 'cuja bandeira é vermelha, branca e azul', 'dont le drapeau est rouge, blanc et bleu', ', dessen Flagge Rot, Weiß und Blau ist',
  'yang benderanya merah, putih, dan biru', ', флаг которой красно-бело-синий', 'με κόκκινη, λευκή και μπλε σημαία', ', जिसका झंडा लाल, सफ़ेद और नीला हो', 'שהדגל שלה אדום, לבן וכחול',
]);

// Official languages.
family('where {w} is an official language', [
  'donde {w} es lengua oficial', 'onde {w} é língua oficial', 'où {w} est langue officielle', ', in dem {w} Amtssprache ist',
  'yang bahasa resminya termasuk bahasa {w}', ', где {w} — официальный язык', 'όπου τα {w} είναι επίσημη γλώσσα', ', जहाँ {w} एक आधिकारिक भाषा हो', 'שבה {w} היא שפה רשמית',
], [
  ['Afrikaans', 'el afrikáans', 'o africâner', 'l\u2019afrikaans', 'Afrikaans', 'Afrikaans', 'африкаанс', 'αφρικάανς', 'अफ़्रीकांस', 'אפריקאנס'],
  ['Albanian', 'el albanés', 'o albanês', 'l\u2019albanais', 'Albanisch', 'Albania', 'албанский', 'αλβανικά', 'अल्बानियाई', 'אלבנית'],
  ['Arabic', 'el árabe', 'o árabe', 'l\u2019arabe', 'Arabisch', 'Arab', 'арабский', 'αραβικά', 'अरबी', 'ערבית'],
  ['Chinese', 'el chino', 'o chinês', 'le chinois', 'Chinesisch', 'Tionghoa', 'китайский', 'κινεζικά', 'चीनी', 'סינית'],
  ['Croatian', 'el croata', 'o croata', 'le croate', 'Kroatisch', 'Kroasia', 'хорватский', 'κροατικά', 'क्रोएशियाई', 'קרואטית'],
  ['Dutch', 'el neerlandés', 'o neerlandês', 'le néerlandais', 'Niederländisch', 'Belanda', 'нидерландский', 'ολλανδικά', 'डच', 'הולנדית'],
  ['English', 'el inglés', 'o inglês', 'l\u2019anglais', 'Englisch', 'Inggris', 'английский', 'αγγλικά', 'अंग्रेज़ी', 'אנגלית'],
  ['French', 'el francés', 'o francês', 'le français', 'Französisch', 'Prancis', 'французский', 'γαλλικά', 'फ़्रेंच', 'צרפתית'],
  ['German', 'el alemán', 'o alemão', 'l\u2019allemand', 'Deutsch', 'Jerman', 'немецкий', 'γερμανικά', 'जर्मन', 'גרמנית'],
  ['Greek', 'el griego', 'o grego', 'le grec', 'Griechisch', 'Yunani', 'греческий', 'ελληνικά', 'यूनानी', 'יוונית'],
  ['Guaraní', 'el guaraní', 'o guarani', 'le guarani', 'Guaraní', 'Guarani', 'гуарани', 'γκουαρανί', 'गुआरानी', 'גוארני'],
  ['Italian', 'el italiano', 'o italiano', 'l\u2019italien', 'Italienisch', 'Italia', 'итальянский', 'ιταλικά', 'इतालवी', 'איטלקית'],
  ['Korean', 'el coreano', 'o coreano', 'le coréen', 'Koreanisch', 'Korea', 'корейский', 'κορεατικά', 'कोरियाई', 'קוריאנית'],
  ['Malay', 'el malayo', 'o malaio', 'le malais', 'Malaiisch', 'Melayu', 'малайский', 'μαλαισιανά', 'मलय', 'מלאית'],
  ['Portuguese', 'el portugués', 'o português', 'le portugais', 'Portugiesisch', 'Portugis', 'португальский', 'πορτογαλικά', 'पुर्तगाली', 'פורטוגזית'],
  ['Quechua', 'el quechua', 'o quíchua', 'le quechua', 'Quechua', 'Quechua', 'кечуа', 'κέτσουα', 'क्वेचुआ', 'קצ\'ואה'],
  ['Russian', 'el ruso', 'o russo', 'le russe', 'Russisch', 'Rusia', 'русский', 'ρωσικά', 'रूसी', 'רוסית'],
  ['Serbian', 'el serbio', 'o sérvio', 'le serbe', 'Serbisch', 'Serbia', 'сербский', 'σερβικά', 'सर्बियाई', 'סרבית'],
  ['Spanish', 'el español', 'o espanhol', 'l\u2019espagnol', 'Spanisch', 'Spanyol', 'испанский', 'ισπανικά', 'स्पेनिश', 'ספרדית'],
  ['Swahili', 'el suajili', 'o suaíli', 'le swahili', 'Swahili', 'Swahili', 'суахили', 'σουαχίλι', 'स्वाहिली', 'סווהילי'],
  ['Swedish', 'el sueco', 'o sueco', 'le suédois', 'Schwedisch', 'Swedia', 'шведский', 'σουηδικά', 'स्वीडिश', 'שוודית'],
  ['Tamil', 'el tamil', 'o tâmil', 'le tamoul', 'Tamil', 'Tamil', 'тамильский', 'ταμιλικά', 'तमिल', 'טמילית'],
  ['Tswana', 'el setsuana', 'o tswana', 'le tswana', 'Setswana', 'Tswana', 'тсвана', 'τσουάνα', 'त्स्वाना', 'טסוואנה'],
  ['Turkish', 'el turco', 'o turco', 'le turc', 'Türkisch', 'Turki', 'турецкий', 'τουρκικά', 'तुर्की', 'טורקית'],
]);

// Money.
add('that uses the euro', [
  'que usa el euro', 'que usa o euro', 'qui utilise l\u2019euro', ', das den Euro verwendet', 'yang memakai euro',
  ', где в ходу евро', 'που χρησιμοποιεί το ευρώ', ', जहाँ यूरो चलता हो', 'שמשתמשת באירו',
]);
add('that uses the US dollar', [
  'que usa el dólar estadounidense', 'que usa o dólar americano', 'qui utilise le dollar américain', ', das den US-Dollar verwendet', 'yang memakai dolar AS',
  ', где в ходу доллар США', 'που χρησιμοποιεί το δολάριο ΗΠΑ', ', जहाँ अमेरिकी डॉलर चलता हो', 'שמשתמשת בדולר האמריקאי',
]);
add('that uses a CFA franc', [
  'que usa un franco CFA', 'que usa um franco CFA', 'qui utilise un franc CFA', ', das einen CFA-Franc verwendet', 'yang memakai franc CFA',
  ', где в ходу франк КФА', 'που χρησιμοποιεί φράγκο CFA', ', जहाँ CFA फ़्रैंक चलता हो', 'שמשתמשת בפרנק CFA',
]);
family('whose currency is a {w}', [
  'cuya moneda se llama {w}', 'cuja moeda se chama {w}', 'dont la monnaie s\u2019appelle {w}', ', dessen Währung {w} heißt',
  'yang mata uangnya bernama {w}', ', валюта которой называется {w}', 'με νόμισμα που λέγεται {w}', ', जिसकी मुद्रा का नाम {w} हो', 'שהמטבע שלה נקרא {w}',
], [
  ['dinar', 'dinar', 'dinar', 'dinar', 'Dinar', 'dinar', '«динар»', 'δηνάριο', 'दीनार', 'דינר'],
  ['dollar', 'dólar', 'dólar', 'dollar', 'Dollar', 'dolar', '«доллар»', 'δολάριο', 'डॉलर', 'דולר'],
  ['franc', 'franco', 'franco', 'franc', 'Franc', 'franc', '«франк»', 'φράγκο', 'फ़्रैंक', 'פרנק'],
  ['krone or krona', 'corona', 'coroa', 'couronne', 'Krone', 'krone atau krona', '«крона»', 'κορόνα', 'क्रोन या क्रोना', 'כתר (קרונה)'],
  ['peso', 'peso', 'peso', 'peso', 'Peso', 'peso', '«песо»', 'πέσο', 'पेसो', 'פסו'],
  ['pound', 'libra', 'libra', 'livre', 'Pfund', 'pound', '«фунт»', 'λίρα', 'पाउंड', 'לירה (פאונד)'],
  ['riyal or rial', 'riyal o rial', 'rial', 'riyal ou rial', 'Riyal oder Rial', 'riyal atau rial', '«риал» или «риял»', 'ριάλ', 'रियाल', 'ריאל'],
  ['rupee', 'rupia', 'rúpia', 'roupie', 'Rupie', 'rupee', '«рупия»', 'ρουπία', 'रुपया', 'רופי'],
  ['shilling', 'chelín', 'xelim', 'shilling', 'Schilling', 'shilling', '«шиллинг»', 'σελίνι', 'शिलिंग', 'שילינג'],
]);

// Rivers, mountains and the Equator a country lies on.
const THROUGH = [
  ['the Alps run through', 'por el que pasan los Alpes', 'por onde passam os Alpes', 'traversé par les Alpes', ', durch das die Alpen verlaufen', 'yang dilalui Pegunungan Alpen', ', по которой проходят Альпы', 'από την οποία περνούν οι Άλπεις', ', जिससे होकर आल्प्स पर्वत गुज़रते हों', 'שהאלפים עוברים בה'],
  ['the Andes run through', 'por el que pasan los Andes', 'por onde passam os Andes', 'traversé par les Andes', ', durch das die Anden verlaufen', 'yang dilalui Pegunungan Andes', ', по которой проходят Анды', 'από την οποία περνούν οι Άνδεις', ', जिससे होकर एंडीज़ पर्वत गुज़रते हों', 'שהאנדים עוברים בה'],
  ['the Carpathians run through', 'por el que pasan los Cárpatos', 'por onde passam os Cárpatos', 'traversé par les Carpates', ', durch das die Karpaten verlaufen', 'yang dilalui Pegunungan Karpatia', ', по которой проходят Карпаты', 'από την οποία περνούν τα Καρπάθια', ', जिससे होकर कार्पेथियन पर्वत गुज़रते हों', 'שהרי הקרפטים עוברים בה'],
  ['the Himalayas run through', 'por el que pasa el Himalaya', 'por onde passa o Himalaia', 'traversé par l\u2019Himalaya', ', durch das der Himalaya verläuft', 'yang dilalui Pegunungan Himalaya', ', по которой проходят Гималаи', 'από την οποία περνούν τα Ιμαλάια', ', जिससे होकर हिमालय गुज़रता हो', 'שהרי ההימלאיה עוברים בה'],
  ['the Danube flows through', 'por el que pasa el Danubio', 'por onde passa o Danúbio', 'traversé par le Danube', ', durch das die Donau fließt', 'yang dilalui Sungai Donau', ', по которой течёт Дунай', 'από την οποία περνά ο Δούναβης', ', जिससे होकर डेन्यूब नदी बहती हो', 'שהדנובה זורמת בה'],
  ['the Mekong flows through', 'por el que pasa el Mekong', 'por onde passa o Mekong', 'traversé par le Mékong', ', durch das der Mekong fließt', 'yang dilalui Sungai Mekong', ', по которой течёт Меконг', 'από την οποία περνά ο Μεκόνγκ', ', जिससे होकर मेकांग नदी बहती हो', 'שהמקונג זורם בה'],
  ['the Niger flows through', 'por el que pasa el río Níger', 'por onde passa o rio Níger', 'traversé par le fleuve Niger', ', durch das der Niger fließt', 'yang dilalui Sungai Niger', ', по которой течёт река Нигер', 'από την οποία περνά ο ποταμός Νίγηρας', ', जिससे होकर नाइजर नदी बहती हो', 'שנהר ניז\'ר זורם בה'],
  ['the Rhine flows through', 'por el que pasa el Rin', 'por onde passa o Reno', 'traversé par le Rhin', ', durch das der Rhein fließt', 'yang dilalui Sungai Rhein', ', по которой течёт Рейн', 'από την οποία περνά ο Ρήνος', ', जिससे होकर राइन नदी बहती हो', 'שהריין זורם בה'],
  ['the Zambezi flows through', 'por el que pasa el Zambeze', 'por onde passa o Zambeze', 'traversé par le Zambèze', ', durch das der Sambesi fließt', 'yang dilalui Sungai Zambezi', ', по которой течёт Замбези', 'από την οποία περνά ο Ζαμβέζης', ', जिससे होकर ज़ाम्बेज़ी नदी बहती हो', 'שהזמבזי זורם בה'],
  ['the Equator passes through', 'por el que pasa el ecuador', 'por onde passa a linha do Equador', 'traversé par l\u2019équateur', ', durch das der Äquator verläuft', 'yang dilalui garis khatulistiwa', ', через которую проходит экватор', 'από την οποία περνά ο Ισημερινός', ', जिससे होकर भूमध्य रेखा गुज़रती हो', 'שקו המשווה עובר בה'],
];
for (const [en, ...cells] of THROUGH) add(en, cells);

// Time. Battles fought "in the 1500s"; people "born in the 1500s"; former
// countries "that ended in the 1500s" (after "un país desaparecido", "un pays
// disparu", "um país extinto", so the verb is already there in those).
const CENTURIES = [
  // english, es/pt roman, fr, de, id, ru, el, hi, he
  ['1500s', 'XVI', 'XVIe', '16.', 'ke-16', 'XVI', '16ο', '16वीं', '16'],
  ['1600s', 'XVII', 'XVIIe', '17.', 'ke-17', 'XVII', '17ο', '17वीं', '17'],
  ['1700s', 'XVIII', 'XVIIIe', '18.', 'ke-18', 'XVIII', '18ο', '18वीं', '18'],
  ['1800s', 'XIX', 'XIXe', '19.', 'ke-19', 'XIX', '19ο', '19वीं', '19'],
  ['20th century', 'XX', 'XXe', '20.', 'ke-20', 'XX', '20ό', '20वीं', '20'],
];
for (const [en, rom, fr, de, id, ru, el, hi, he] of CENTURIES) {
  const when = {
    es: `en el siglo ${rom}`, pt: `no século ${rom}`, fr: `au ${fr} siècle`, de: `im ${de} Jahrhundert`, id: `pada abad ${id}`,
    ru: `в ${ru} веке`, el: `τον ${el} αιώνα`, hi: `${hi} सदी में`, he: `במאה ה-${he}`,
  };
  add(`in the ${en}`, [when.es, when.pt, when.fr, when.de, when.id, when.ru, when.el, '^' + when.hi, when.he]);
  add(`born in the ${en}`, [
    `nacido ${when.es}`, `nascido ${when.pt}`, `né ${when.fr}`, `, der ${when.de} geboren wurde`, `yang lahir ${when.id}`,
    `, родившегося ${when.ru}`, `που γεννήθηκε ${when.el}`, `^${when.hi} जन्मा`, `שנולד ${when.he}`,
  ]);
  add(`that ended in the ${en}`, [
    when.es, when.pt, when.fr, `, das ${when.de} unterging`, `yang runtuh ${when.id}`,
    `, исчезнувшее ${when.ru}`, `που καταλύθηκε ${when.el}`, `, जो ${when.hi} समाप्त हुआ`, `שחדלה להתקיים ${when.he}`,
  ]);
}
add('in the Middle Ages', ['en la Edad Media', 'na Idade Média', 'au Moyen Âge', 'im Mittelalter', 'pada Abad Pertengahan', 'в Средние века', 'τον Μεσαίωνα', '^मध्य युग में', 'בימי הביניים']);
add('before 500 AD', ['antes del año 500', 'antes do ano 500', 'avant l\u2019an 500', 'vor dem Jahr 500', 'sebelum tahun 500 M', 'до 500 года н. э.', 'πριν από το 500 μ.Χ.', '^500 ई. से पहले', 'לפני שנת 500 לספירה']);
add('born before 1500', ['nacido antes de 1500', 'nascido antes de 1500', 'né avant 1500', ', der vor 1500 geboren wurde', 'yang lahir sebelum 1500', ', родившегося до 1500 года', 'που γεννήθηκε πριν από το 1500', '^1500 से पहले जन्मा', 'שנולד לפני 1500']);
