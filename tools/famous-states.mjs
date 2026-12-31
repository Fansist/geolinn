// Former states that players name and that the download misses: Wikidata files
// them as a region, a people or a province (Sogdia, the Picts, East Pakistan),
// gives them no end, or calls them what a country of today is also called
// (Nyasaland, Southern Rhodesia). tools/fetch-history.mjs downloads them by
// title and tools/build-history.mjs adds them.
//
// Each line: English Wikipedia title ~how well known (like the fames in
// data/history.json; without one, by its number of articles) | name to show, if
// not the title | tags | start | end | today's countries, with "/" and the
// continents where those would be wrong | other names, by ";" | description.
// An empty field means what Wikidata says, "?" that there is none.
//
// A country of today never counts under its own name: "Poland" is no answer to
// "a country that no longer exists". On a question about medieval or ancient
// states the engine reads it as the Kingdom of Poland (oldStateWays in
// js/engine.js).
const LIST = `
Nyasaland|||1907|1964|MW|Nyasaland Protectorate;British Nyasaland|British protectorate, now Malawi
Northern Rhodesia|||1911|1964|ZM||British protectorate, now Zambia
Southern Rhodesia|||1923|1980|ZW||British colony, now Zimbabwe
Basutoland|||1884|1966|LS||British crown colony, now Lesotho
Protectorate of Uganda|Uganda Protectorate||1894|1962|UG|British Uganda|
Italian Somaliland|||1889|1936|SO|Italian Somalia|Italian colony in the Horn of Africa
Kamerun|||1884|1916|CM|German Cameroon;German Kamerun;German Cameroons|colony of the German Empire in West Africa
Togoland|||1884|1914|TG GH|German Togoland;German Togo|colony of the German Empire in West Africa
Surinam (Dutch colony) ~60|Dutch Guiana||1667|1954|SR|Surinam;Dutch Suriname;Colony of Surinam;Dutch Guyana|Dutch colony, now Suriname
Danish West Indies|||1754|1917|US/NA|Danish Virgin Islands|Danish colony, now the US Virgin Islands
British West Indies|||1783|1962|JM TT BB BS||British colonies in the Caribbean
German New Guinea|||1884|1919|PG|Kaiser-Wilhelmsland;German Papua|colony of the German Empire in the Pacific
Territory of New Guinea|||1920|1949|PG||former German colony under Australian rule
Territory of Papua|||1902|1949|PG|British New Guinea;Papua|Australian territory
Territory of Papua and New Guinea|||1949|1975|PG||under Australian rule, before independence
Russian America|||1799|1867|US/NA|Russian Alaska;Russian Colony of Alaska|Russian colony in Alaska, sold to the United States
Italian Libya|||1934|1943|LY||Italian colony in North Africa
German Samoa|||1900|1920|WS||colony of the German Empire in the Pacific
Territory of Western Samoa ~54|Western Samoa||1920|1962|WS|Western Samoa Trust Territory;Trust Territory of Western Samoa|under New Zealand, before independence
Kingdom of Samoa ~40|||1858|1899|WS||
Tajik Soviet Socialist Republic ~64|||1929|1991|TJ|Tajik SSR;Tajikistan SSR;Soviet Tajikistan;Tadzhik SSR|republic of the Soviet Union
Turkmen Soviet Socialist Republic ~64|||1925|1991|TM|Turkmen SSR;Turkmenistan SSR;Soviet Turkmenistan;Turkmenian SSR|republic of the Soviet Union
Kirghiz Soviet Socialist Republic ~64|||1936|1991|KG|Kirghiz SSR;Kyrgyz SSR;Kirgiz SSR;Kyrgyzstan SSR;Soviet Kyrgyzstan;Kyrgyz Soviet Socialist Republic|republic of the Soviet Union
Moldavian Soviet Socialist Republic ~66|||1940|1991|MD|Moldavian SSR;Moldovan SSR;Moldova SSR;Soviet Moldova;Soviet Moldavia;Moldovan Soviet Socialist Republic|republic of the Soviet Union
Lithuanian Soviet Socialist Republic ~68|||1940|1990|LT|Lithuanian SSR;Lithuania SSR;Soviet Lithuania|republic of the Soviet Union
Latvian Soviet Socialist Republic ~68|||1940|1990|LV|Latvian SSR;Latvia SSR;Soviet Latvia|republic of the Soviet Union
Karelo-Finnish Soviet Socialist Republic ~60|||1940|1956|RU/EU|Karelo-Finnish SSR;Soviet Karelia|republic of the Soviet Union
Grand Duchy of Posen|||1815|1848|PL|Grand Duchy of Poznań;Grand Duchy of Poznan;Posen|Polish land ruled by Prussia
Royal Prussia|||1466|1772|PL|Polish Prussia|part of Poland with its own rights
Landgraviate of Thuringia ~48|||1131|1440|DE|Thuringia|state of the Holy Roman Empire
Duchy of Thuringia ~46|||631|1000|DE||
Duchy of Franconia|||906|1168|DE|Franconia|
County of Toulouse|||778|1271|FR|Toulouse|medieval state in the south of France
Heptarchy|||500|927|GB|Anglo-Saxon Heptarchy;Anglo-Saxon Kingdoms;Seven Kingdoms|the seven Anglo-Saxon kingdoms of England
Kingdom of Meath|||500|1173|IE|Mide;Meath;Midhe|medieval kingdom in Ireland
Connachta ~52|Kingdom of Connacht||450|1474|IE|Connacht;Connaught;Connachta;Kingdom of Connaught|medieval kingdom in the west of Ireland
Kingdom of Norway (872–1397) ~66|Kingdom of Norway||872|1397|NO|Medieval Norway;Norwegian Kingdom;Old Kingdom of Norway|medieval kingdom, before the Kalmar Union
Duchy of Samogitia|||1422|1795|LT|Samogitia;Eldership of Samogitia|part of Lithuania with its own rights
Pechenegs ~54|||860|1091|UA RO MD|Pecheneg Khanates;Pecheneg;Patzinaks|Turkic people who ruled the steppes north of the Black Sea
Danubian Principalities ~54|||1774|1859|RO MD||Moldavia and Wallachia, under Ottoman and Russian influence
Livonian Order ~60|||1237|1561|LV EE|Livonian Knights;Livonian Brothers|branch of the Teutonic Order that ruled the Baltic coast
Hospitaller Rhodes ~58|Hospitaller Rhodes||1310|1522|GR/EU|Knights Hospitaller;Knights Hospitallers;Hospitallers;Knights of Rhodes;Rhodes;Order of Saint John;Order of St John;Monastic State of the Knights Hospitaller|state of the Knights Hospitaller on Rhodes
Picts ~64|||270|843|GB|Pictland;Kingdom of the Picts;Pictish Kingdom;Pictavia;Pictish|people and kingdom of northern Scotland
Thebes, Greece ~58|Thebes||-800|-335|GR|Thebans;Theban Hegemony|city-state of ancient Greece, razed by Alexander the Great
Lycia ~60|||-1250|43|TR/AS|Lycian League;Lycians;Lykia|ancient land in the south-west of Turkey
Gaul ~68|||-500|-50|FR BE|Gauls;Celtic Gaul;Gallia|land of the Celts in western Europe, conquered by Julius Caesar
Slovak Republic (1939–1945) ~62|Slovak Republic||1939|1945|SK|Slovak State;First Slovak Republic|client state of Nazi Germany
Republic of China (1912–1949) ~74|Republic of China||1912|1949|CN|Nationalist China;Kuomintang China;Republican China;ROC|ruled mainland China before the Communists
East Pakistan ~68|||1955|1971|BD||eastern part of Pakistan, now Bangladesh
East Bengal ~52|||1947|1955|BD||eastern part of Pakistan, now Bangladesh
Sena dynasty|||1070|1230|BD IN|Sena Empire;Senas;Sena|dynasty that ruled Bengal
Alchon Huns ~48|||370|670|IN PK AF|Alkhon Huns;Alkhans;Hunas;Huna|Huns who invaded India
Hindu Shahis|||850|1026|AF PK|Hindu Shahi;Kabul Shahi;Hindu Shahi dynasty|
Zunbil dynasty|Zunbils||680|870|AF|Zunbil;Zunbil dynasty|dynasty that ruled around Kandahar
Namgyal dynasty of Ladakh ~48|Kingdom of Ladakh||1460|1842|IN|Ladakh;Maryul;Namgyal dynasty|Himalayan kingdom
Sogdia ~64|||-550|1000|UZ TJ|Sogdiana;Sogdians;Sogdian|land of the Silk Road merchants, around Samarkand
Dayuan ~46|||-130|100|UZ||kingdom of the Fergana valley, known for its horses
Kangju ~44|||-200|400|KZ UZ/AS||ancient nomadic kingdom of Central Asia
Tsangpa ~46|||1565|1642|CN/AS|Tsangpa dynasty;Tsangpo;Tsang|Tibetan dynasty that ruled from Shigatse
Phagmodrupa dynasty ~46|||1354|1618|CN/AS|Phagmodrupa;Pagmodrupa;Pakmodrupa;Phagmodru|Tibetan dynasty that ruled after the Mongols
Trịnh lords ~48|||1545|1787|VN|Trinh lords;Trinh;Trịnh|family that ruled the north of Vietnam
Okjeo ~50|||-200|400|KP|Okcho;Eastern Okjeo|ancient state on the Korean peninsula
Kengtung State ~40|||1243|1959|MM|Kengtung|
Kingdom of Hormuz ~52|||1060|1622|IR OM/AS|Ormus;Hormuz;Ormuz|trading kingdom at the mouth of the Persian Gulf
Adiabene ~58|||-164|379|IQ/AS|Kingdom of Adiabene;Hadyab|ancient kingdom in northern Mesopotamia
Magan (civilization) ~50|Magan||-2300|-550|OM AE|Makkan;Magan civilization|copper-trading land known to the Sumerians
Sulayhid dynasty|||1047|1138|YE|Sulayhids;Sulayhid|dynasty that ruled Yemen
Uqaylid dynasty|||990|1096|IQ SY/AS|Uqaylids;Uqailids;Uqaylid|Arab dynasty that ruled Mosul
Mirdasid dynasty|||1024|1080|SY|Mirdasids;Mirdasid|Arab dynasty that ruled Aleppo
Amorites ~56|||-2000|-1595|SY IQ/AS|Amorite Kingdoms;Amorite|people whose kings ruled Babylon
Kassites ~56|||-1595|-1155|IQ|Kassite dynasty;Kassite Babylonia;Kassite;Karduniash|people who ruled Babylon for four centuries
Gutian rule in Mesopotamia ~48|Gutians||-2154|-2112|IQ|Guti;Gutian dynasty;Gutian Empire;Gutium|people who brought down the Akkadian Empire
Uruk ~62|||-3500|-2100|IQ|Erech|Sumerian city-state, home of Gilgamesh
Kish (Sumer) ~50|Kish||-2900|-2300|IQ|Kingdom of Kish|Sumerian city-state
Larsa ~48|||-1961|-1763|IQ|Kingdom of Larsa|Mesopotamian city-state
Isin ~46|||-2017|-1794|IQ|Kingdom of Isin|Mesopotamian city-state
Eshnunna ~46|||-2000|-1700|IQ|Kingdom of Eshnunna|Mesopotamian city-state
Mari, Syria ~56|Mari||-2900|-1759|SY|Kingdom of Mari|city-state on the Euphrates
Qatna ~44|||-2000|-1340|SY|Kingdom of Qatna|Bronze Age kingdom in Syria
Tyre, Lebanon ~60|Tyre||-1200|-332|LB|Tyrians;Kingdom of Tyre|Phoenician city-state that founded Carthage
Garamantes ~56|||-500|700|LY|Garamantian Kingdom;Garamantian Empire;Garamantian;Garama|kingdom in the Libyan desert
Funj Sultanate ~58|Funj Sultanate||1504|1821|SD|Sennar;Sultanate of Sennar;Sennar Sultanate;Funj;Blue Sultanate;Funj Empire|kingdom on the Blue Nile
Lado Enclave|||1894|1910|SS UG|Lado|leased to King Leopold II of Belgium
Imamate of Futa Jallon|||1725|1896|GN|Futa Jallon;Fouta Djallon;Futa Djallon;Fuuta Jallon|theocratic state in the highlands of Guinea
Kingdom of Denkyira ~44|Denkyira||1620|1701|GH|Kingdom of Denkyira;Denkyera|Akan state, before the Ashanti
Kingdom of Dagbon ~46|||1409|1899|GH|Dagbon;Dagomba|kingdom in northern Ghana
Kingdom of Gonja ~42|||1675|1899|GH|Gonja|
Kano Emirate ~48|||1805|1903|NG|Emirate of Kano|Fulani emirate of the Sokoto Caliphate
Bauchi Emirate ~38|||1805|1902|NG|Emirate of Bauchi|
Ilorin Emirate ~40|||1817|1897|NG|Emirate of Ilorin;Ilorin|
Kingdom of Katsina ~46|||1348|1805|NG|Katsina|Hausa kingdom
Kingdom of Kebbi ~42|||1516|1827|NG|Kebbi|Hausa kingdom
Kingdom of Zamfara ~42|||?|1764|NG|Zamfara|Hausa kingdom
Kwararafa Confederacy ~42|Kwararafa||1500|1840|NG|Kwararafa Confederacy;Jukun|state of the Jukun in Nigeria
Igala Kingdom ~40|||1500|1901|NG|Igala|
Kingdom of Warri ~42|||1480|1884|NG|Warri;Itsekiri Kingdom;Iwere Kingdom|
Kingdom of Bonny ~42|||?|1885|NG|Bonny;Grand Bonny|trading state in the Niger Delta
Mandara Kingdom ~44|||1500|1902|CM NG|Mandara;Wandala|
Sao civilisation ~48|Sao civilization||-600|1500|TD CM|Sao;Sao people|people who lived around Lake Chad
Medri Bahri ~50|||1137|1890|ER||medieval kingdom in Eritrea
Majeerteen Sultanate ~46|||1600|1927|SO|Majeerteen;Majerteen Sultanate;Migiurtinia|Somali kingdom at the tip of the Horn of Africa
Malindi Kingdom ~42|||850|1590|KE|Malindi|Swahili city-state
Bunyoro ~54|||1500|1899|UG|Bunyoro-Kitara;Kingdom of Bunyoro|kingdom in western Uganda
Kingdom of Karagwe ~42|||1450|1963|TZ|Karagwe|
Barotziland–North-Western Rhodesia ~46|Barotseland||1600|1964|ZM|Lozi;Lozi Kingdom;Barotse;Barotse Kingdom;Barotziland;Kingdom of Barotseland|kingdom of the Lozi on the upper Zambezi
Mthwakazi ~50|Ndebele Kingdom||1838|1894|ZW|Mthwakazi;Matabeleland;Matabele Kingdom;Northern Ndebele Kingdom;Kingdom of Mthwakazi;Matabele|kingdom of Lobengula in Zimbabwe
Kasanje Kingdom ~40|||1620|1910|AO|Kasanje|
Caral–Supe civilization ~56|||-3500|-1800|PE|Caral;Norte Chico;Norte Chico civilization;Caral civilization|the oldest civilization of the Americas
Chavín culture ~58|||-900|-200|PE|Chavín;Chavin civilization;Chavín de Huántar|early civilization of the Andes
Moche culture ~60|||100|700|PE|Moche;Moche civilization;Mochica;Moche Kingdom|civilization of northern Peru
Nazca culture ~62|||-100|800|PE|Nazca;Nasca;Nazca civilization;Nasca culture|makers of the Nazca lines
Chachapoya culture ~50|||800|1470|PE|Chachapoya;Chachapoyas;Cloud People;Warriors of the Clouds|people of the cloud forests, conquered by the Inca
Mixtec ~58|||-1500|1523|MX/NA|Mixtecs;Mixtec civilization;Mixteca;Mixtec Kingdoms|civilization of southern Mexico
League of Mayapan ~48|||987|1461|MX/NA|Mayapan;Mayapán;Mayapan League|Maya states of Yucatán
Peten Itza kingdom ~46|Itza Kingdom||1221|1697|GT|Itza;Peten Itza;Petén Itzá;Itzá|the last independent Maya kingdom
Tetzcoco (altepetl) ~50|Texcoco||1200|1521|MX/NA|Tetzcoco;Kingdom of Texcoco;Acolhua;Acolhuacan|city-state allied with the Aztecs
Haudenosaunee ~64|Iroquois Confederacy||1450|1784|US CA|Iroquois;Haudenosaunee;Iroquois League;Five Nations;Six Nations;Iroquois Nation|league of five, later six nations in New York
Cherokee Nation (1794–1907) ~58|Cherokee Nation||1794|1907|US/NA|Cherokee;Cherokees|self-governing nation, later in what is now Oklahoma
Comancheria ~56|||1700|1875|US MX/NA|Comanche;Comanches;Comanche Empire;Comanche Nation;Comanchería|land of the Comanche on the Great Plains
Tsenacommacah ~46|Powhatan Confederacy||1570|1677|US/NA|Powhatan;Tsenacommacah;Powhatan Empire;Powhatan Nation|Pocahontas's people in Virginia
State of Deseret ~52|||1849|1851|US/NA|Deseret|state proposed by the Mormons around Utah
Red River Colony ~46|||1811|1870|CA|Assiniboia;Selkirk Settlement;Red River Settlement|settlement around today's Winnipeg
Cisplatina ~50|||1821|1828|UY|Cisplatine Province;Cisplatina Province|Uruguay as part of Brazil
Republic of Minerva ~46|||1972|1972|TO|Minerva|micronation on a reef in the Pacific
Yapese Empire ~46|||?|?|FM|Yap Empire;Yap|seafaring empire known for its stone money
Saudeleur dynasty ~48|||1100|1628|FM|Saudeleur;Saudeleurs|rulers of Pohnpei who built Nan Madol
Duchy of Schleswig|||1058|1866|DK DE|Schleswig;Slesvig;Schleswig and Holstein|duchy fought over by Denmark and Germany
Duchy of Styria|||1180|1918|AT SI|Styria|duchy of the Holy Roman Empire, then of Austria
County of Tyrol ~57|||1140|1919|AT IT|Tyrol;Tirol;Princely County of Tyrol|Alpine land of the Habsburgs
Kingdom of Dalmatia|||1815|1918|HR|Dalmatia|crown land of the Austrian Empire
Despotate of the Morea ~58|||1349|1460|GR/EU|Morea;Despotate of Morea;Despotate of Mystras;Mystras;Mistra|Byzantine state in the Peloponnese
Jaunpur Sultanate ~50|||1394|1479|IN|Jaunpur;Sharqi dynasty;Sharqi Sultanate|sultanate in northern India
Farooqui dynasty ~44|Khandesh Sultanate||1382|1601|IN|Khandesh;Farooqui dynasty;Faruqi dynasty|sultanate in central India
Alsace–Lorraine ~64|||1871|1918|FR|Alsace-Lorraine;Elsass-Lothringen;Reichsland Elsass-Lothringen;Imperial Territory of Alsace-Lorraine|territory of the German Empire, taken from France
Duchy of Spoleto|||570|1201|IT|Spoleto|Lombard duchy in central Italy
Duchy of Benevento|||571|1077|IT|Benevento;Principality of Benevento|Lombard duchy in southern Italy
Eastern Rumelia ~58|||1878|1885|BG|Rumelia|self-governing Ottoman province, then part of Bulgaria
Caria ~60|||-1100|-334|TR/AS|Carians;Karia|ancient land in the south-west of Turkey
Hasmonean dynasty ~60|||-140|-37|IL|Hasmoneans;Hasmonean Kingdom;Hasmonean Kingdom of Judea;Maccabees;Maccabean Kingdom|Jewish kingdom founded by the Maccabees
Gajapati Empire ~48||empire|1434|1541|IN|Gajapatis;Gajapati Kingdom|empire in eastern India
Western Ganga dynasty|||350|1000|IN|Western Gangas;Ganga dynasty|dynasty in southern India
Kingdom of Zazzau ~42|Zazzau||?|1804|NG|Zaria;Zazzau Kingdom;Kingdom of Zaria|Hausa kingdom of Queen Amina
Aymara lordships ~42|Aymara Kingdoms||1150|1477|BO PE|Aymara;Colla;Qulla;Colla Kingdom;Lupaca|kingdoms around Lake Titicaca, before the Inca
`;

export const FAMOUS_STATES = new Map(LIST.trim().split('\n').map((line) => {
  const [head, name, tags, start, end, where, names, desc] = line.split('|');
  if (desc === undefined) throw new Error(`tools/famous-states.mjs: 8 fields expected in "${line}"`);
  const [, title, fame] = /^(.*?)(?: ~(\d\d))?$/.exec(head);
  const [ccs, conts] = where.split('/');
  // Undefined: what Wikidata says; null: none.
  const number = (s) => (s === '' ? undefined : s === '?' ? null : Number(s));
  return [title, {
    name: name || title.replace(/ \([^)]*\)$/, ''),
    tags,
    start: number(start),
    end: number(end),
    ccs: ccs || undefined,
    conts: conts || undefined,
    fame: fame ? Number(fame) : undefined,
    aliases: names ? names.split(';') : [],
    desc: desc || undefined,
  }];
}));
if (FAMOUS_STATES.size !== LIST.trim().split('\n').length) throw new Error('tools/famous-states.mjs: a title is there twice');
