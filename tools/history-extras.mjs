// Famous answers that the class-based Wikidata downloads miss or file oddly,
// keyed by English Wikipedia article title (what players type, and stable).
// tools/fetch-history.mjs and tools/fetch-events.mjs download them; the
// builders add them, or correct them, with what is given here. Found by
// tools/must-accept.mjs: when one of its answers is rejected and the fix is
// not a general rule, it goes here.

// People: title -> roles (the tags of tools/fetch-history.mjs).
export const EXTRA_PEOPLE = {
  'Neil Armstrong': 'explorer',
  'Buzz Aldrin': 'explorer',
  'Yuri Gagarin': 'explorer',
  'Valentina Tereshkova': 'explorer',
  'Benjamin Franklin': 'inventor',
  'Henry Ford': 'inventor',
  'Clovis I': 'frmonarch',
  Charlemagne: 'frmonarch',
  'Pepin the Short': 'frmonarch',
  'Fumio Kishida': 'jppm',
  'Manco Inca Yupanqui': 'inca',
};

// Ancient and historic places: title -> tags ('ancient', 'whs').
export const EXTRA_SITES = {
  // Towns that are World Heritage Sites as a whole.
  'Český Krumlov': 'whs',
  'Banská Štiavnica': 'whs',
  'Bardejov': 'whs',
  // The Seven Wonders, gone or in ruins.
  'Lighthouse of Alexandria': 'ancient',
  'Colossus of Rhodes': 'ancient',
  'Hanging Gardens of Babylon': 'ancient',
  'Mausoleum at Halicarnassus': 'ancient',
  'Temple of Artemis': 'ancient',
  'Statue of Zeus at Olympia': 'ancient',
  'Library of Alexandria': 'ancient',
  Philae: 'ancient',
  'Chaco Culture National Historical Park': 'ancient whs',
  Jerash: 'ancient',
  'Amphitheatre of El Jem': 'ancient whs',
  'Nalanda mahavihara': 'ancient whs',
  'Roman Baths (Bath)': 'ancient',
  Saalburg: 'ancient',
  'Ziggurat of Ur': 'ancient',
  Tenochtitlan: 'ancient',
  Ollantaytambo: 'ancient',
  'Banff National Park': 'whs',
  'Cinque Terre': 'whs',
  "Saint Basil's Cathedral": 'whs',
  'Mosque–Cathedral of Córdoba': 'whs',
  'Khajuraho Group of Monuments': 'whs',
  Cappadocia: 'whs',
  'Serengeti National Park': 'whs',
  'Everglades National Park': 'whs',
};
// Short names the sites above, and others, go by.
export const EXTRA_SITE_ALIASES = {
  'Lighthouse of Alexandria': ['Pharos of Alexandria', 'Pharos'],
  'Temple of Ephesian Artemis': ['Temple of Artemis', 'Artemision'],
  'Roman amphitheatre of El Jem': ['El Djem', 'El Jem', 'Amphitheatre of El Jem', 'Colosseum of El Jem'],
  'Nalanda mahavihara': ['Nalanda'],
  'Roman Baths': ['Roman Baths of Bath', 'Bath'],
  'Saalburg Roman Fort': ['Saalburg'],
  'Chaco Culture National Historical Park': ['Chaco Canyon', 'Chaco'],
  'Mosque-Cathedral of Cordoba': ['Mezquita', 'Mezquita of Córdoba', 'Great Mosque of Córdoba', 'Córdoba Cathedral'],
  "St. Basil's Cathedral": ["Saint Basil's Cathedral", "St Basil's"],
  'Khajuraho Group of Monuments': ['Khajuraho'],
  'Ziggurat of Ur': ['Great Ziggurat of Ur'],
  'Banff National Park': ['Banff'],
  'Philae': ['Temple of Philae', 'Philae Temple'],
};

// Corrections to sites, by Wikidata label or "label@country": tags to add,
// countries to use instead, aliases to add.
export const EXTRA_SITE_FIXES = {
  'Hanging Gardens of Babylon': { ccs: 'IQ' },
  Axum: { tags: 'ancient' },
  'Sanchi Stupa': { tags: 'ancient' },
  'Delphi@GR': { tags: 'whs' },
  'Thebes@EG': { tags: 'whs', aliases: ['Luxor', 'Ancient Thebes'] },
  'Iguaçu National Park': { aliases: ['Iguazu National Park', 'Iguazu'] },
  'Belém Tower': { aliases: ['Tower of Belém', 'Torre de Belém'] },
  'Drottningholm Palace': { aliases: ['Drottningholm'] },
  'Medina of Fez': { aliases: ['Fez', 'Fes', 'Fès'] },
};

// Former countries, kingdoms and empires: title -> tags.
export const EXTRA_STATES = {
  Sparta: '',
  'Macedonia (ancient kingdom)': '',
  Zaire: '',
  'Qajar Iran': 'empire',
  'Rattanakosin Kingdom': '',
  'Dominion of Ceylon': '',
  'Ethiopian Empire': 'empire',
  'Republic of Dahomey': '',
  'Republic of Upper Volta': '',
  'Socialist Republic of the Union of Burma': '',
};
// Former names of today's countries that are answers for a lost country:
// state name -> names. (Plain "Iran" or "Myanmar" never count.)
export const FORMER_NAMES = {
  Zaire: ['Zaire', 'Republic of Zaire'],
  'Qajar Iran': ['Persia', 'Qajar Persia', 'Sublime State of Persia'],
  'Pahlavi Iran': ['Persia', 'Imperial State of Persia'],
  'Rattanakosin Kingdom': ['Siam', 'Kingdom of Siam'],
  'Dominion of Ceylon': ['Ceylon'],
  'Ethiopian Empire': ['Abyssinia', 'Abyssinian Empire'],
  'Republic of Dahomey': ['Dahomey'],
  'Republic of Upper Volta': ['Upper Volta'],
  'Socialist Republic of the Union of Burma': ['Burma', 'Union of Burma'],
  Macedonia: ['Macedon', 'Ancient Macedonia', 'Kingdom of Macedonia', 'Macedonia'],
  Rhodesia: ['Rhodesia'],
};
// Empires Wikidata files as kingdoms or dynasties.
export const EMPIRES = [
  'Austria–Hungary', 'Qing dynasty', 'Ming dynasty', 'Yuan dynasty', 'Tang dynasty', 'Han dynasty', 'Song dynasty',
  'Zulu Kingdom', 'Kingdom of Aksum', 'Kingdom of Kush', 'Ancient Carthage', 'Maurya Empire', 'Ethiopian Empire',
];
// Continents an empire spanned, where Wikidata lists fewer.
export const STATE_CONTINENTS = {
  'Kingdom of Tahiti': 'OC', 'Ottoman Empire': 'EU AS AF', 'Roman Empire': 'EU AS AF', 'Byzantine Empire': 'EU AS AF', 'Mongol Empire': 'AS EU',
  'Achaemenid Empire': 'AS AF EU', 'Persian Empire': 'AS AF EU', 'Umayyad Caliphate': 'AS AF EU', 'Abbasid Caliphate': 'AS AF',
  'Macedonian Empire': 'EU AS AF', 'Seleucid Empire': 'AS', 'Rashidun Caliphate': 'AS AF', 'Fatimid Caliphate': 'AF AS',
  'Golden Horde': 'EU AS', 'Russian Empire': 'EU AS NA', 'Soviet Union': 'EU AS', 'Timurid Empire': 'AS',
};

// Battles, wars and events: title -> what to set. kind: battle | war | event;
// tags: space-separated; start/end: years (negative for BC); aliases: extra names.
// name: a display name for one Wikidata files under a ship's name.
// These are kept even when an automatic filter would drop them.
export const EXTRA_EVENTS = {
  'Battle of Tsushima': { kind: 'battle', tags: 'naval russojapanese' },
  'Spanish Armada': { kind: 'battle', tags: 'naval', start: 1588, aliases: ['Defeat of the Spanish Armada', 'Armada'] },
  'Indian Rebellion of 1857': { kind: 'war', tags: 'rebellion mutiny', aliases: ['Indian Mutiny', 'Sepoy Mutiny', 'Sepoy Rebellion'] },
  'Bosnian War': { kind: 'war' },
  'Pacific War': { kind: 'war', tags: 'ww2' },
  'Boxer Rebellion': { kind: 'war', tags: 'rebellion' },
  'An Lushan rebellion': { kind: 'war', tags: 'rebellion' },
  'Haitian Revolution': { kind: 'war', tags: 'independence revolution' },
  'Norman Conquest': { kind: 'war', tags: 'normanconquest' },
  'Spanish conquest of the Aztec Empire': { kind: 'war', aliases: ['Conquest of Mexico', 'Spanish conquest of Mexico'] },
  'Mongol invasions of Japan': { kind: 'war', tags: 'mongol' },
  'First Anglo-Sikh War': { kind: 'war', aliases: ['Anglo-Sikh Wars', 'Anglo-Sikh War'] },
  'Third Servile War': { tags: 'rebellion', aliases: ['Spartacus revolt', 'Revolt of Spartacus', 'Spartacus'] },
  'Granada War': { kind: 'war', tags: 'reconquista', aliases: ['Fall of Granada', 'Conquest of Granada'] },
  'Battle of Baltimore': { aliases: ['Battle of Fort McHenry', 'Fort McHenry', 'Bombardment of Fort McHenry'] },
  'Gulf of Tonkin incident': { tags: 'vietnam' },
  'Siege of Humaitá': { aliases: ['Battle of Humaitá'] },
  'Chernobyl disaster': { start: 1986, aliases: ['Chernobyl'] },
  'Partition of India': { start: 1947 },
  'Salem witch trials': { start: 1692, end: 1693 },
  'Wall Street crash of 1929': { start: 1929, aliases: ['Wall Street Crash', 'Stock market crash of 1929', 'Crash of 1929', 'Black Tuesday'] },
  'Industrial Revolution': { tags: 'revolution', start: 1760, end: 1840 },
  Renaissance: { aliases: ['The Renaissance'] },
  'Fall of the Western Roman Empire': { start: 476, aliases: ['Fall of Rome', 'Fall of the Roman Empire', 'Collapse of the Roman Empire'] },
  'Magna Carta': { tags: 'treaty', start: 1215, aliases: ['Signing of the Magna Carta', 'Sealing of Magna Carta'] },
  'Assassination of Julius Caesar': { tags: 'assassination', start: -44, aliases: ['Death of Julius Caesar', 'Ides of March'] },
  'Founding of Rome': { start: -753 },
  'East–West Schism': { start: 1054, aliases: ['Great Schism', 'Schism of 1054'] },
  'Ninety-five Theses': { start: 1517, aliases: ['95 Theses'] },
  Mayflower: { kind: 'event', tags: 'expedition', start: 1620, aliases: ['Voyage of the Mayflower', 'Mayflower voyage'] },
  'Unification of Italy': { start: 1848, end: 1871, aliases: ['Italian unification', 'Risorgimento'] },
  'Assassination of Archduke Franz Ferdinand': { tags: 'assassination', start: 1914, aliases: ['Assassination of Franz Ferdinand', 'Sarajevo assassination'] },
  'Assassination of Malcolm X': { tags: 'assassination', start: 1965 },
  'Murder of John Lennon': { tags: 'assassination', start: 1980, aliases: ['Assassination of John Lennon', 'Death of John Lennon'] },
  "Peasants' Revolt": { tags: 'rebellion', start: 1381, aliases: ["Peasants' Revolt of 1381", "Wat Tyler's Rebellion"] },
  'Boudican revolt': { tags: 'rebellion', start: 60, aliases: ["Boudica's uprising", "Boudica's revolt", "Boudicca's revolt", 'Boudican rebellion'] },
  'Russian battleship Potemkin': { name: 'Potemkin mutiny', kind: 'event', tags: 'mutiny', start: 1905, aliases: ['Battleship Potemkin', 'Mutiny on the Potemkin', 'Potemkin'] },
  'Treaty of Waitangi': { tags: 'treaty', start: 1840 },
  'Oslo Accords': { tags: 'treaty', start: 1993 },
  'Peace of Utrecht': { tags: 'treaty peace spanishsuccession', start: 1713, aliases: ['Treaty of Utrecht'] },
  'Congress of Vienna': { tags: 'treaty peace napoleonic', start: 1815 },
  'Treaty of Paris (1783)': { tags: 'treaty peace amrevolution', start: 1783 },
  'Sinking of the Titanic': { kind: 'event', tags: 'shipwreck', start: 1912, aliases: ['Titanic', 'Titanic disaster'] },
  'Mary Rose': { name: 'Sinking of the Mary Rose', kind: 'event', tags: 'shipwreck', start: 1545, aliases: ['Mary Rose'] },
  'MV Wilhelm Gustloff': { name: 'Sinking of the Wilhelm Gustloff', kind: 'event', tags: 'shipwreck ww2', start: 1945, aliases: ['Wilhelm Gustloff', 'Sinking of the Wilhelm Gustloff'] },
  'HMS Hood': { name: 'Sinking of HMS Hood', kind: 'event', tags: 'shipwreck ww2', start: 1941, aliases: ['Sinking of HMS Hood', 'Hood'] },
  'Vasa (ship)': { name: 'Sinking of the Vasa', kind: 'event', tags: 'shipwreck', start: 1628, aliases: ['Vasa'] },
  'Space Race': { tags: 'coldwar', start: 1955, end: 1975 },
  'Reign of Terror': { tags: 'frenchrev', start: 1793, end: 1794, aliases: ['The Terror'] },
  'Execution of Louis XVI': { tags: 'frenchrev', start: 1793 },
  'Declaration of the Rights of Man and of the Citizen': { tags: 'frenchrev', start: 1789, aliases: ['Declaration of the Rights of Man', 'Rights of Man'] },
  'Boston Massacre': { tags: 'amrevolution', start: 1770 },
  'Apollo 11': { start: 1969 },
  // Famous battles Wikidata also files as massacres, or without their war.
  'Siege of Baghdad': { name: 'Siege of Baghdad (1258)', kind: 'battle', tags: 'mongol siege', aliases: ['Siege of Baghdad', 'Fall of Baghdad'] },
  'Sack of Rome (1527)': { name: 'Sack of Rome (1527)', kind: 'battle', tags: 'italianwars', aliases: ['Sack of Rome'] },
  'Battle of Rocroi': { tags: 'thirtyyears' },
  'Battle of Plassey': { tags: 'sevenyears' },
  'Battle of Fornovo': { tags: 'italianwars' },
  'Battle of Fallen Timbers': { tags: 'indianwars' },
  'Battle of Horseshoe Bend': { tags: 'indianwars' },
  'Operation Torch': { tags: 'northafrica' },
  'French invasion of Russia': { ccs: 'RU BY LT' },
};

// States added from Cliopatria (tools/build-history.mjs), by their Wikidata
// label: `name` to list it under, more `aliases`, `same` for a state the
// Wikidata lists already have under another name (its names become aliases
// of that one), `desc` for a better line. An entry here also lets in an item
// whose Wikidata kind isn't one the build takes on its own (Champa).
export const CLIO_STATES = {
  Champa: {},
  Danelaw: {},
  Galatia: { aliases: ['Galatians'] },
  Cumania: { aliases: ['Cuman-Kipchak Confederation', 'Cumans', 'Kipchaks'] },
  'Egyptian Empire': { name: 'New Kingdom of Egypt', aliases: ['Egyptian Empire', 'New Kingdom'] },
  Olmecas: { name: 'Olmec civilization', aliases: ['Olmecs', 'Olmec'] },
  Tolteca: { name: 'Toltec Empire', aliases: ['Toltecs', 'Toltec', 'Toltec civilization'] },
  Sumer: { aliases: ['Sumerians', 'Sumerian civilization'] },
  'Maya civilization': { aliases: ['Mayans', 'Maya Empire', 'Mayan civilization'] },
  'Indus Valley Civilization': { aliases: ['Indus Valley', 'Harappan civilization', 'Indus civilization'] },
  'Mycenaean Greece': { aliases: ['Mycenaeans', 'Mycenaean civilization'] },
  Etruscans: { aliases: ['Etruscan civilization'] },
  'Pahlavi dynasty': { aliases: ['Pahlavi Iran', 'Imperial State of Iran'] },
  'Mamluk Sultanate': { name: 'Mamluk dynasty of Delhi', aliases: ['Slave dynasty', 'Mamluk dynasty'] },
  Hittites: { same: 'Hatti' },
  Visigoths: { same: 'Visigothic Kingdom' },
  Ostrogoths: { same: 'Ostrogothic Kingdom' },
  Vandals: { same: 'Vandal Kingdom' },
  Lombards: { same: 'Kingdom of the Lombards' },
  'Safavid dynasty': { same: 'Safavid Iran' },
  'Qajar dynasty': { same: 'Qajar Iran' },
  'Ghurid dynasty': { same: 'Ghurid Empire' },
  'Saffarid dynasty': { same: 'Saffarid State' },
  'Anushtegin dynasty': { same: 'Khwarazmian Empire' },
  'Antigonid dynasty': { same: 'Macedonia' },
  // A ruling family, and a people Cliopatria maps for 161–499.
  'Jagiellonian dynasty': { skip: true },
  Norsemen: { skip: true },
};

// Corrections from the prompt audit. Country codes describe the place itself,
// rather than the modern state of a participant or a colonial administrator.
export const HISTORY_AUDIT = {
  people: {
    'Lázaro Cárdenas segundo': { name: 'Lázaro Cárdenas', dropAliases: ['segundo'] },
    'Julius Caesar': { dropTags: 'roman', born: -100, died: -44, desc: 'Roman general and dictator (100 BC–44 BC)' },
    Desiderius: { dropTags: 'roman' },
  },
  states: {
    'French Indochina': { ccs: 'VN KH LA', conts: 'AS' },
    'Assyrian Empire': { ccs: 'IQ SY TR IR EG', conts: 'AS AF', dropAliases: ['Early Period'] },
    'Tang dynasty': { conts: 'AS' },
  },
  sites: {
    'Hagia Sophia@TR': { conts: 'EU' },
    'Kerguelen Islands': { ccs: 'FR TF', conts: 'AN' },
    'Jebil National Park': { dropTags: 'ancient' },
    'Rigvedic rivers': { dropTags: 'ancient' },
    'Mount Olympus': { dropTags: 'whs' }, // Tentative List, not inscribed
    'Bethlehem@US': { dropTags: 'whs' }, // Its Moravian Church Settlement is inscribed
    'Auschwitz III Monowitz concentration camp': { dropTags: 'whs' }, // Inscription covers Auschwitz I and Auschwitz II
  },
};

export const EVENT_AUDIT = {
  'Cold War': { kind: 'event', ccs: '', conts: '', start: 1947, dropTags: 'war' },
  'Arab Spring': { kind: 'event', dropTags: 'war civilwar' },
  'American Civil War': { ccs: 'US', conts: 'NA' },
  'Vietnam War': { ccs: 'VN LA KH', conts: 'AS' },
  'Korean War': { ccs: 'KP KR', conts: 'AS' },
  'Thirty Years\' War': { ccs: 'DE CZ AT CH FR BE NL LU DK PL SK IT', conts: 'EU' },
  'American Revolutionary War': { ccs: 'US CA BS GD LC VC DM GI IN FR GB', conts: 'NA EU AS' },
  'Spanish Civil War': { ccs: 'ES', conts: 'EU' },
  'Napoleonic Wars': { ccs: 'ES PT FR DE AT IT PL CZ SK RU BY LT BE NL CH DK SE NO GB IE HR SI ZA MU ID AR UY', conts: 'EU AF AS SA' },
  'Full-scale Russo-Ukrainian war': { ccs: 'RU UA', conts: 'EU' },
  'Russo-Ukrainian war': { ccs: 'RU UA', conts: 'EU' },
  '2026 Iran War': { ccs: 'IR IL', conts: 'AS' },
  'Mongol invasions and conquests': { conts: 'AS EU' },
  'Chincha Islands War': { ccs: 'CL PE EC', conts: 'SA' },
  'First Indochina War': { ccs: 'VN LA KH', conts: 'AS', dropAliases: ['Indochina Wars'] },
  'Second Indochina War': { ccs: 'VN LA KH', conts: 'AS', dropAliases: ['Indochina War', 'Indochina Wars'] },
  'Third Indochina War': { ccs: 'VN KH LA CN TH', conts: 'AS', dropAliases: ['Indochina War', 'Indochina Wars'] },
  'Indochina Wars': { ccs: 'VN LA KH CN', conts: 'AS', end: 1991 },
  'Sino-Soviet border conflict': { conts: 'AS' },
  'Magna Carta': { ccs: 'GB', conts: 'EU', dropTags: 'treaty' },
  'Sykes–Picot Agreement': { dropTags: 'peace' },
  'Industrial Revolution': { dropTags: 'revolution' },
  'Flour War': { kind: 'event', dropTags: 'mutiny' },
  Titanic: {
    name: 'Sinking of the Titanic', start: 1912, end: 1912,
    desc: '1912 sinking of RMS Titanic in the North Atlantic',
    aliases: ['Titanic', 'RMS Titanic', 'Titanic disaster', 'Titanic sinking'],
    merge: 'Sinking of the Titanic',
  },
  'Battle of Guam@1941': { name: 'Battle of Guam (1941)', ccs: 'GU', conts: 'OC' },
  'Battle of Guam@1944': { name: 'Battle of Guam (1944)', ccs: 'GU', conts: 'OC' },
  'Attack on Pearl Harbor': { conts: 'OC' }, // Hawaiʻi is in Polynesia
  'Battle of Midway': { conts: 'OC' },
  'Battle of the Philippine Sea': { ccs: 'GU MP', conts: 'OC' },
  'Battle of the Falkland Islands': { ccs: 'FK', conts: 'SA' },
  'Battle of the Bismarck Sea': { ccs: 'PG', conts: 'OC' },
  'Battle of the Santa Cruz Islands': { ccs: 'SB', conts: 'OC' },
  'Dunkirk evacuation': { ccs: 'FR', conts: 'EU' },
  'Battle of the Boyne': { ccs: 'IE', conts: 'EU' },
  'Battle of Tory Island': { ccs: 'IE', conts: 'EU' },
  'Gulf of Tonkin incident': { ccs: 'VN', conts: 'AS' },
  'Dissolution of the Soviet Union': { conts: 'EU AS' },
  'Berlin Blockade': { kind: 'event' },
  'Operation Solomon': { kind: 'event' },
  'Operation Nickel Grass': { kind: 'event', start: 1973 },
  'Operation Fortitude': { kind: 'event' },
  'Operation Anadyr': { kind: 'event', tags: 'coldwar' },
  'Capture of Adolf Eichmann': { kind: 'event', dropAliases: ['Adolf Eichmann'] },
  'Green March': { kind: 'event', ccs: 'EH', conts: 'AF', dropTags: 'invasion' },
  'Battle of Flodden': { dropTags: 'italianwars' },
  'Battle of Alcácer Quibir': { dropTags: 'reconquista' },
  'Battle of Roncevaux Pass@778': { dropTags: 'reconquista' },
  'Second Taiwan Strait Crisis': { dropTags: 'chinesecivil', tags: 'coldwar', ccs: 'TW CN', conts: 'AS' },
  'Japanese invasion of Manchuria': { dropTags: 'sinojapanese2 pacificwar ww2' },
};
