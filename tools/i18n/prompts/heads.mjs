// The noun a prompt asks for, in the case it takes after "Name"/"Tap".
// Columns: english, es, pt, fr, de, id, ru, el, hi, he.
// ":f", ":m" or ":n" after a German or Russian head is its gender, which the
// condition after it agrees with. {P} marks where a place goes when it isn't
// simply put after the head (before it, in Hindi).
const ROWS = [
  ['a country', 'un país', 'um país', 'un pays', 'ein Land:n', 'satu negara', 'страну:f', 'μια χώρα', 'कोई देश', 'מדינה'],
  ['a city', 'una ciudad', 'uma cidade', 'une ville', 'eine Stadt:f', 'satu kota', 'город:m', 'μια πόλη', 'कोई शहर', 'עיר'],
  ['a capital city', 'una capital', 'uma capital', 'une capitale', 'eine Hauptstadt:f', 'satu ibu kota', 'столицу:f', 'μια πρωτεύουσα', 'कोई राजधानी', 'עיר בירה'],
  ['a former capital city', 'una antigua capital', 'uma antiga capital', 'une ancienne capitale', 'eine ehemalige Hauptstadt:f', 'satu bekas ibu kota', 'бывшую столицу:f', 'μια πρώην πρωτεύουσα', 'कोई पूर्व राजधानी', 'עיר בירה לשעבר'],
  ['a lake', 'un lago', 'um lago', 'un lac', 'einen See:m', 'satu danau', 'озеро:n', 'μια λίμνη', 'कोई झील', 'אגם'],
  ['a river', 'un río', 'um rio', 'un fleuve ou une rivière', 'einen Fluss:m', 'satu sungai', 'реку:f', 'ένα ποτάμι', 'कोई नदी', 'נהר'],
  ['a mountain', 'una montaña', 'uma montanha', 'une montagne', 'einen Berg:m', 'satu gunung', 'гору:f', 'ένα βουνό', 'कोई पर्वत', 'הר'],
  ['a mountain range', 'una cordillera', 'uma cordilheira', 'une chaîne de montagnes', 'ein Gebirge:n', 'satu pegunungan', 'горный хребет:m', 'μια οροσειρά', 'कोई पर्वत शृंखला', 'רכס הרים'],
  ['an island', 'una isla', 'uma ilha', 'une île', 'eine Insel:f', 'satu pulau', 'остров:m', 'ένα νησί', 'कोई द्वीप', 'אי'],
  ['an island country', 'un país insular', 'um país insular', 'un pays insulaire', 'einen Inselstaat:m', 'satu negara kepulauan', 'островное государство:n', 'ένα νησιωτικό κράτος', 'कोई द्वीपीय देश', 'מדינת אי'],
  ['a landlocked country', 'un país sin litoral', 'um país sem saída para o mar', 'un pays enclavé', 'einen Binnenstaat:m', 'satu negara tanpa garis pantai', 'страну без выхода к морю:f', 'μια χώρα χωρίς έξοδο στη θάλασσα', 'कोई स्थलरुद्ध देश', 'מדינה ללא מוצא לים'],
  ['a monarchy', 'una monarquía', 'uma monarquia', 'une monarchie', 'eine Monarchie:f', 'satu monarki', 'монархию:f', 'μια μοναρχία', 'कोई राजतंत्र', 'מונרכיה'],
  ['a republic', 'una república', 'uma república', 'une république', 'eine Republik:f', 'satu republik', 'республику:f', 'μια δημοκρατία', 'कोई गणराज्य', 'רפובליקה'],
  ['a former country', 'un país desaparecido', 'um país extinto', 'un pays disparu', 'ein ehemaliges Land:n', 'satu bekas negara', 'бывшее государство:n', 'ένα πρώην κράτος', 'कोई पूर्व देश', 'מדינה לשעבר'],
  ['an ancient state', 'un estado antiguo', 'um Estado da Antiguidade', 'un État antique', 'einen antiken Staat:m', 'satu negara kuno', 'древнее государство:n', 'ένα αρχαίο κράτος', 'कोई प्राचीन राज्य', 'ממלכה עתיקה'],
  ['a medieval kingdom or state', 'un reino o estado medieval', 'um reino ou Estado medieval', 'un royaume ou État médiéval', 'ein mittelalterliches Königreich oder Reich:n', 'satu kerajaan atau negara abad pertengahan', 'средневековое королевство или государство:n', 'ένα μεσαιωνικό βασίλειο ή κράτος', 'कोई मध्यकालीन राज्य', 'ממלכה או מדינה מימי הביניים'],
  ['a former British colony', 'una antigua colonia británica', 'uma ex-colônia britânica', 'une ancienne colonie britannique', 'eine ehemalige britische Kolonie:f', 'satu bekas koloni Britania', 'бывшую британскую колонию:f', 'μια πρώην βρετανική αποικία', 'कोई पूर्व ब्रिटिश उपनिवेश', 'מושבה בריטית לשעבר'],
  ['a former French colony', 'una antigua colonia francesa', 'uma ex-colônia francesa', 'une ancienne colonie française', 'eine ehemalige französische Kolonie:f', 'satu bekas koloni Prancis', 'бывшую французскую колонию:f', 'μια πρώην γαλλική αποικία', 'कोई पूर्व फ़्रांसीसी उपनिवेश', 'מושבה צרפתית לשעבר'],
  ['a former Spanish colony', 'una antigua colonia española', 'uma ex-colônia espanhola', 'une ancienne colonie espagnole', 'eine ehemalige spanische Kolonie:f', 'satu bekas koloni Spanyol', 'бывшую испанскую колонию:f', 'μια πρώην ισπανική αποικία', 'कोई पूर्व स्पेनी उपनिवेश', 'מושבה ספרדית לשעבר'],
  ['a former Portuguese colony', 'una antigua colonia portuguesa', 'uma ex-colônia portuguesa', 'une ancienne colonie portugaise', 'eine ehemalige portugiesische Kolonie:f', 'satu bekas koloni Portugis', 'бывшую португальскую колонию:f', 'μια πρώην πορτογαλική αποικία', 'कोई पूर्व पुर्तगाली उपनिवेश', 'מושבה פורטוגלית לשעבר'],
  ['a Commonwealth country', 'un país de la Commonwealth', 'um país da Commonwealth', 'un pays du Commonwealth', 'ein Commonwealth-Land:n', 'satu negara Persemakmuran', 'страну Содружества:f', 'μια χώρα της Κοινοπολιτείας', 'राष्ट्रमंडल का कोई देश', 'מדינה בחבר העמים'],
  ['an empire', 'un imperio', 'um império', 'un empire', 'ein Reich:n', 'satu kekaisaran', 'империю:f', 'μια αυτοκρατορία', 'कोई साम्राज्य', 'אימפריה'],
  ['an ancient site', 'un sitio arqueológico antiguo', 'um sítio arqueológico antigo', 'un site antique', 'eine antike Stätte:f', 'satu situs kuno', 'памятник древности:m', 'έναν αρχαίο αρχαιολογικό χώρο', 'कोई प्राचीन स्थल', 'אתר עתיק'],
  ['a World Heritage Site', 'un sitio Patrimonio de la Humanidad', 'um Patrimônio Mundial', 'un site du patrimoine mondial', 'eine Welterbestätte:f', 'satu Situs Warisan Dunia', 'объект Всемирного наследия:m', 'ένα Μνημείο Παγκόσμιας Κληρονομιάς', 'कोई विश्व धरोहर स्थल', 'אתר מורשת עולמית'],
  ['a war fought', 'una guerra librada', 'uma guerra travada', 'une guerre menée', 'einen Krieg:m', 'satu perang yang terjadi', 'войну:f', 'έναν πόλεμο', 'लड़ा गया कोई युद्ध', 'מלחמה שהתנהלה'],
  ['a battle fought', 'una batalla librada', 'uma batalha travada', 'une bataille livrée', 'eine Schlacht:f', 'satu pertempuran yang terjadi', 'сражение:n', 'μια μάχη', 'लड़ी गई कोई लड़ाई', 'קרב שנערך'],
  ['a US city', 'una ciudad de EE. UU.', 'uma cidade dos EUA', 'une ville des États-Unis', 'eine US-Stadt:f', 'satu kota di AS', 'город США:m', 'μια πόλη των ΗΠΑ', 'अमेरिका का कोई शहर', 'עיר בארצות הברית'],
  ['a US state', 'un estado de EE. UU.', 'um estado dos EUA', 'un État des États-Unis', 'einen US-Bundesstaat:m', 'satu negara bagian AS', 'штат США:m', 'μια πολιτεία των ΗΠΑ', 'अमेरिका का कोई राज्य', 'מדינה בארצות הברית'],
  ['a country that borders', 'un país que limita {P}', 'um país que faz fronteira {P}', 'un pays frontalier {P}', 'ein Land, das {P} grenzt:n', 'satu negara yang berbatasan {P}', 'страну, граничащую {P}:f', 'μια χώρα που συνορεύει {P}', '{P} से सीमा साझा करने वाला कोई देश', 'מדינה שגובלת {P}'],
  ['a state that borders', 'un estado que limita {P}', 'um estado que faz fronteira {P}', 'un État frontalier {P}', 'einen Bundesstaat, der {P} grenzt:m', 'satu negara bagian yang berbatasan {P}', 'штат, граничащий {P}:m', 'μια πολιτεία που συνορεύει {P}', '{P} से सीमा साझा करने वाला कोई राज्य', 'מדינה שגובלת {P}'],
  ['a painter', 'un pintor', 'um pintor', 'un peintre', 'einen Maler:m', 'satu pelukis', 'художника:m', 'έναν ζωγράφο', 'कोई चित्रकार', 'צייר'],
  ['a composer', 'un compositor', 'um compositor', 'un compositeur', 'einen Komponisten:m', 'satu komponis', 'композитора:m', 'έναν συνθέτη', 'कोई संगीतकार', 'מלחין'],
  ['an explorer', 'un explorador', 'um explorador', 'un explorateur', 'einen Entdecker:m', 'satu penjelajah', 'путешественника:m', 'έναν εξερευνητή', 'कोई खोजकर्ता', 'מגלה ארצות'],
  ['an inventor', 'un inventor', 'um inventor', 'un inventeur', 'einen Erfinder:m', 'satu penemu', 'изобретателя:m', 'έναν εφευρέτη', 'कोई आविष्कारक', 'ממציא'],
  ['a philosopher', 'un filósofo', 'um filósofo', 'un philosophe', 'einen Philosophen:m', 'satu filsuf', 'философа:m', 'έναν φιλόσοφο', 'कोई दार्शनिक', 'פילוסוף'],
];

const LANGS = ['es', 'pt', 'fr', 'de', 'id', 'ru', 'el', 'hi', 'he'];

export const HEADS = {};
for (const [en, ...cells] of ROWS) {
  HEADS[en] = {};
  cells.forEach((cell, i) => {
    const m = /^(.*):([fmn])$/.exec(cell);
    HEADS[en][LANGS[i]] = m ? [m[1], m[2]] : [cell, null];
  });
}
