// Hand-curated history facts that Wikidata doesn't give cleanly.
// Countries are ISO alpha-3 codes as used in data/countries.json (Kosovo is UNK).

const list = (s) => s.trim().split(/\s+/);

/** Present-day countries that were (wholly or largely) part of a past state or empire. */
export const COUNTRY_TAGS = {
  // The 15 Soviet republics.
  ussr: list('ARM AZE BLR EST GEO KAZ KGZ LVA LTU MDA RUS TJK TKM UKR UZB'),
  // Successor states of Yugoslavia.
  yugoslavia: list('SVN HRV BIH SRB MNE MKD UNK'),
  // Under the Roman Empire at its greatest extent (AD 117), including short-lived provinces.
  roman: list(`ITA VAT SMR MCO MLT FRA ESP PRT AND GBR BEL NLD LUX DEU CHE LIE AUT HUN SVN HRV BIH SRB MNE
    UNK ALB MKD GRC BGR ROU TUR CYP SYR LBN ISR PSE JOR EGY LBY TUN DZA MAR IRQ ARM SAU`),
  // Ruled directly or as vassal states by the Ottoman Empire at some point.
  ottoman: list(`TUR GRC BGR ROU MDA SRB MNE BIH MKD ALB UNK HRV HUN UKR GEO ARM CYP SYR LBN ISR PSE JOR IRQ
    KWT SAU YEM QAT EGY LBY TUN DZA SDN ERI`),
  // Colonies, protectorates and mandates of the British Empire that are now independent.
  british: list(`USA CAN AUS NZL IND PAK BGD LKA MMR MYS SGP BRN KEN UGA TZA ZAF ZWE ZMB MWI BWA LSO SWZ NGA
    GHA SLE GMB SDN SSD EGY SOM IRL MLT CYP ISR JOR IRQ KWT BHR QAT ARE YEM MDV MUS SYC JAM TTO BHS BRB
    BLZ GUY ATG DMA GRD KNA LCA VCT FJI PNG SLB TUV KIR TON NRU VUT HKG`),
  // Former colonies of Spain.
  spanish: list('MEX GTM HND SLV NIC CRI PAN CUB DOM COL VEN ECU PER BOL CHL ARG PRY URY PHL GNQ MAR TTO JAM PRI GUM'),
  // Former colonies, protectorates and mandates of France.
  french: list(`DZA TUN MAR SEN MLI MRT NER BFA CIV GIN BEN TGO CMR TCD CAF GAB COG MDG COM DJI SYR LBN VNM
    LAO KHM HTI VUT MUS SYC`),
  // Former colonies of Portugal.
  portuguese: list('BRA AGO MOZ GNB CPV STP TLS MAC'),
  // Lands of Austria-Hungary (1867-1918).
  austrohungary: list('AUT HUN CZE SVK SVN HRV BIH POL UKR ROU SRB ITA MNE'),
  // Countries that have changed their name since 1900 (Burma, Ceylon, Siam, Persia, Zaire...).
  renamed: list(`MMR LKA THA IRN COD BFA BEN ZWE ZMB MWI GHA TZA BWA LSO SWZ KHM MKD CZE TUR BLZ GUY SUR IDN
    BGD NAM BDI RWA DJI VUT TUV KIR ETH MLI CAF GNQ`),
};

/** Olympic host cities: [name as in GeoNames, ISO alpha-2]. */
export const OLYMPICS_SUMMER = [
  ['Athens', 'GR'], ['Paris', 'FR'], ['St. Louis', 'US'], ['London', 'GB'], ['Stockholm', 'SE'], ['Antwerp', 'BE'],
  ['Amsterdam', 'NL'], ['Los Angeles', 'US'], ['Berlin', 'DE'], ['Helsinki', 'FI'], ['Melbourne', 'AU'], ['Rome', 'IT'],
  ['Tokyo', 'JP'], ['Mexico City', 'MX'], ['Munich', 'DE'], ['Montreal', 'CA'], ['Moscow', 'RU'], ['Seoul', 'KR'],
  ['Barcelona', 'ES'], ['Atlanta', 'US'], ['Sydney', 'AU'], ['Beijing', 'CN'], ['Rio de Janeiro', 'BR'],
];
export const OLYMPICS_WINTER = [
  ['Chamonix', 'FR'], ['St. Moritz', 'CH'], ['Lake Placid', 'US'], ['Garmisch-Partenkirchen', 'DE'], ['Oslo', 'NO'],
  ['Cortina d\'Ampezzo', 'IT'], ['Innsbruck', 'AT'], ['Grenoble', 'FR'], ['Sapporo', 'JP'], ['Sarajevo', 'BA'],
  ['Calgary', 'CA'], ['Albertville', 'FR'], ['Lillehammer', 'NO'], ['Nagano', 'JP'], ['Salt Lake City', 'US'],
  ['Turin', 'IT'], ['Vancouver', 'CA'], ['Sochi', 'RU'], ['Pyeongchang', 'KR'], ['Beijing', 'CN'], ['Milan', 'IT'],
  ['Olympic Valley', 'US'],
];

/** Display text for people roles, used when Wikidata has no description. */
export const ROLE_TEXT = {
  uspres: 'President of the United States', usvp: 'Vice President of the United States',
  usfirstlady: 'First Lady of the United States', ukpm: 'Prime Minister of the United Kingdom',
  frpres: 'President of France', dechancellor: 'Chancellor of Germany', capm: 'Prime Minister of Canada',
  aupm: 'Prime Minister of Australia', inpm: 'Prime Minister of India', jppm: 'Prime Minister of Japan',
  mxpres: 'President of Mexico', brpres: 'President of Brazil', engmonarch: 'monarch of England', frmonarch: 'monarch of France',
  scotmonarch: 'monarch of Scotland', roman: 'Roman emperor', byzantine: 'Byzantine emperor',
  hre: 'Holy Roman Emperor', pope: 'pope', pharaoh: 'pharaoh', chinaemp: 'Emperor of China',
  japanemp: 'Emperor of Japan', mughal: 'Mughal emperor', ottoman: 'Ottoman sultan', russia: 'Russian tsar',
  inca: 'Inca emperor', caliph: 'caliph', explorer: 'explorer', composer: 'composer', painter: 'painter',
  philosopher: 'philosopher', inventor: 'inventor', nobelpeace: 'Nobel Peace Prize laureate',
  nobelphysics: 'Nobel Prize in Physics laureate', nobellit: 'Nobel Prize in Literature laureate',
};

// Famous landmarks inside a UNESCO World Heritage Site that Wikidata doesn't
// link to it (exact English Wikidata labels).
export const HERITAGE_LANDMARKS = [
  'Colosseum', 'Roman Forum', 'Pantheon', 'Trevi Fountain', "St. Peter's Basilica", 'Sistine Chapel', 'Leaning Tower of Pisa',
  'Pompeii', 'Great Wall of China', 'Forbidden City', 'Terracotta Army', 'Potala Palace', 'Temple of Heaven', 'Summer Palace',
  'Machu Picchu', 'Great Pyramid of Giza', 'Great Sphinx of Giza', 'Giza pyramid complex', 'Abu Simbel', 'Valley of the Kings',
  'Karnak', 'Luxor Temple', 'Moscow Kremlin', 'Red Square', "Saint Basil's Cathedral", 'Hagia Sophia', 'Blue Mosque',
  'Topkapı Palace', 'Eiffel Tower', 'Notre-Dame de Paris', 'Louvre', 'Mont-Saint-Michel', 'Palace of Westminster',
  'Big Ben', 'Westminster Abbey', 'Alhambra', 'Chichen Itza', 'Tikal', 'Borobudur', 'Ephesus', 'Göbekli Tepe',
  'Mount Fuji', 'Mount Kilimanjaro', 'Victoria Falls', 'Iguazu Falls', 'Uluru', 'Grand Canyon',
  'Hạ Long Bay', 'Ha Long Bay', 'Easter Island', 'Galápagos Islands', 'Red Fort', 'Qutb Minar', 'Fatehpur Sikri', 'Bagan',
  'Sigiriya', 'Kinkaku-ji', 'Rialto Bridge', "St Mark's Basilica", "Doge's Palace", 'Florence Cathedral',
  'Charles Bridge', 'Prague Castle', 'Acropolis of Athens', 'Parthenon', 'Hadrian\'s Wall', 'Edinburgh Castle',
];

// Sites left out: Everest's listing (Sagarmatha) is only on the Nepal side, but
// Wikidata files the mountain under China too.
export const SITE_EXCLUDE = ['Mount Everest'];

// Nicknames people type that Wikidata doesn't list.
export const NICKNAMES = {
  'Abraham Lincoln': ['Abe Lincoln', 'Honest Abe'], 'John F. Kennedy': ['JFK'], 'Lyndon B. Johnson': ['LBJ'],
  'Franklin Delano Roosevelt': ['FDR', 'Franklin D. Roosevelt', 'Franklin Roosevelt'], 'Theodore Roosevelt': ['Teddy Roosevelt'],
  'Napoleon': ['Napoleon Bonaparte', 'Napoleon I', 'Bonaparte'], 'Elizabeth I of England': ['Queen Elizabeth I'],
  'Elizabeth II': ['Queen Elizabeth II', 'Queen Elizabeth'], 'Victoria': ['Queen Victoria'], 'Louis XIV of France': ['Sun King'],
  'Mehmed II': ['Mehmed the Conqueror', 'Mehmet the Conqueror'], 'Meriwether Lewis': ['Lewis and Clark'], 'William Clark': ['Lewis and Clark'],
  'Orville Wright': ['Wright brothers', 'The Wright brothers'], 'Wilbur Wright': ['Wright brothers', 'The Wright brothers'],
  'Manco Inca Yupanqui': ['Manco Inca', 'Manco II'], 'Julius Caesar': ['Caesar', 'Gaius Julius Caesar'],
};

// Former national capitals Wikidata doesn't record as such: [city, ISO alpha-2].
export const FORMER_CAPITALS_EXTRA = [['Nara', 'JP'], ['Kamakura', 'JP']];

// What people call a famous site when they don't use its full name.
export const SITE_SHORT_NAMES = {
  'Acropolis of Athens': ['Acropolis', 'Athenian Acropolis'],
  'Great Pyramid of Giza': ['Great Pyramid', 'Pyramid of Khufu', 'Pyramids of Giza'],
  'Giza pyramid complex': ['Pyramids of Giza', 'Giza pyramids', 'Giza'],
  'Leaning Tower of Pisa': ['Leaning Tower', 'Tower of Pisa'],
  'Palace of Versailles': ['Versailles'],
  'Ancient Agora of Athens': ['Agora of Athens'],
  'Temple of Ephesian Artemis': ['Temple of Artemis'],
  'Basilica and Expiatory Church of the Holy Family': ['Sagrada Familia', 'Sagrada Família'],
};
