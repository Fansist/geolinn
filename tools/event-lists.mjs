// What tools/fetch-events.mjs downloads and how tools/build-events.mjs groups it.

// What to download: [group, Wikidata class, fewest Wikipedia articles].
export const EVENT_GROUPS = [
  ['battle', 'Q178561', 3], // battles, sieges, naval battles
  ['invasion', 'Q467011', 3],
  ['campaign', 'Q831663', 4],
  // Wikidata files none of these as battles.
  ['siege', 'Q188055', 3],
  ['sack', 'Q19841484', 3],
  ['storming', 'Q104708121', 3],
  ['blockade', 'Q273976', 3],
  ['offensive', 'Q2001676', 3],
  ['landing', 'Q646740', 3],
  ['raid', 'Q476807', 3],
  ['conquest', 'Q1361229', 3],
  ['operation', 'Q645883', 10], // only well-known military operations
  ['war', 'Q198', 3],
  ['revolution', 'Q10931', 3],
  ['rebellion', 'Q124734', 3],
  ['coup', 'Q45382', 3],
  ['treaty', 'Q131569', 3],
  ['earthquake', 'Q7944', 3],
  ['eruption', 'Q7692360', 3],
  ['tsunami', 'Q8070', 3],
  ['epidemic', 'Q44512', 3],
  ['shipwreck', 'Q852190', 3],
  ['expedition', 'Q2401485', 3],
  ['fire', 'Q168983', 3],
  ['goldrush', 'Q273182', 2],
  ['assassination', 'Q3882219', 3],
  ['mutiny', 'Q511866', 3],
];

// Wars, revolutions and eras that battles and events are grouped under.
export const ANCESTORS = {
  Q362: 'ww2', Q361: 'ww1', Q8676: 'acw', Q78994: 'napoleonic', Q207318: 'frrevwars', Q40949: 'amrevwar',
  Q12551: 'hundredyears', Q2487: 'thirtyyears', Q33143: 'sevenyears', Q12546: 'crusades', Q127751: 'roses',
  Q80330: 'englishcivil', Q2577772: 'englishcivil', Q26013: 'war1812', Q124988: 'punic', Q33745: 'peloponnesian',
  Q76026: 'grecopersian', Q8663: 'korean', Q8740: 'vietnam', Q46083: 'francoprussian', Q10859: 'spanishcivil',
  Q159950: 'russojapanese', Q79911: 'russiancivil', Q179975: 'chinesecivil', Q170314: 'sinojapanese2',
  Q215112: 'boer2', Q849680: 'indianwars', Q273348: 'italianwars', Q164432: 'eightyyears', Q151616: 'greatnorthern',
  Q150701: 'spanishsuccession', Q32929: 'austriansuccession', Q254106: 'crimean', Q79791: 'reconquista',
  Q2092093: 'mongol', Q204023: 'sengoku', Q185043: 'threekingdoms', Q185063: 'warringstates', Q551888: 'alexander',
  Q500409: 'romanpersian', Q630259: 'byzantineottoman', Q165725: 'balkanwars', Q134949: 'winterwar',
  Q184425: 'pacificwar', Q755170: 'anglodutch', Q478301: 'hussite', Q673175: 'frenchreligion',
  Q182062: 'greekindependence', Q12583: 'spanishamerican', Q58947: 'paraguayan', Q152004: 'warofthepacific',
  Q1123201: 'latamindependence', Q48249: 'falklands', Q37643: 'gulfwar', Q82664: 'iraniraq', Q200485: 'normanconquest',
  Q192408: 'taiping', Q309184: 'boshin', Q220984: 'opium', Q157627: 'atlantic', Q218678: 'northafrica',
  Q8683: 'coldwar', Q6534: 'frenchrev', Q8729: 'russianrev', Q192769: 'amrevolution',
};

// Kinds of event the game never asks about or accepts: atrocities are not
// answers to score points with.
export const EXCLUDED_CLASSES = [
  'Q41397', // genocide
  'Q3199915', // massacre
  'Q750215', // mass murder
  'Q2223653', // terrorist attack
  'Q177716', // pogrom
  'Q135010', // war crime
  'Q154278', // ethnic cleansing
  'Q21480300', // mass shooting
  'Q851824', // persecution
  'Q326259', // death march
  'Q379693', // deportation
  'Q15589476', // population transfer
  'Q841418', // strategic bombing
  'Q2656967', // nuclear explosion
  'Q13648784', // terror
];

// Famous events that Wikidata files under no event class the queries above
// cover (a protest, a moon landing, a policy), each with the tags it should
// count for. Atrocities stay out here too.
export const FAMOUS_EVENTS = {
  Q19024: 'amrevolution', // Boston Tea Party
  Q127912: 'amrevolution', // United States Declaration of Independence
  Q69163529: 'coldwar', // fall of the Berlin Wall
  Q43653: 'coldwar expedition', // Apollo 11
  Q80811: 'coldwar', // Sputnik 1
  Q5167679: 'coldwar', // dissolution of the Soviet Union
  Q4576: 'coldwar', // Marshall Plan
  Q56039: 'coldwar', // German reunification
  Q162401: 'coldwar', // Prague Spring
  Q182817: 'coldwar revolution', // Velvet Revolution
  Q12177407: 'coldwar', // Berlin Airlift
  Q128160: 'coldwar', // Cuban Missile Crisis
  Q2411998: 'eruption', // eruption of Mount Vesuvius in 79
  Q12562: '', // Protestant Reformation
  Q8698: '', // Great Depression
  Q8707: '', // Meiji Restoration
  Q46362: 'napoleonic', // Congress of Vienna
  Q161227: 'ww2', // Yalta Conference
  Q151187: 'ww2', // Potsdam Conference
  Q179848: '', // Scramble for Africa
  Q42761: '', // Watergate scandal
  Q125953: '', // Tunguska event
  Q154705: '', // unification of Germany
  Q193155: '', // Louisiana Purchase
  Q45810: '', // Gunpowder Plot
  Q391358: 'acw', // Emancipation Proclamation
  Q239344: '', // Salt March
  Q726501: '', // Dust Bowl
  Q189508: 'revolution', // Glorious Revolution
};

// Never answers, but well known: typing one says the game leaves it out on
// purpose, rather than that it has never heard of it. Names and common names.
export const EXCLUDED_FAMOUS = [
  'The Holocaust', 'Holocaust', 'Shoah', 'Armenian genocide', 'Rwandan genocide', 'Cambodian genocide', 'Bosnian genocide',
  'Srebrenica massacre', 'Srebrenica', 'Nanjing Massacre', 'Nanking Massacre', 'Rape of Nanking', 'Holodomor',
  'September 11 attacks', '9/11', 'September 11', '9-11', 'Twin Towers attack', 'Twin Towers', 'World Trade Center', 'World Trade Center attack',
  "St. Bartholomew's Day massacre", "Saint Bartholomew's Day massacre", 'Wounded Knee Massacre', 'Wounded Knee',
  'Sand Creek massacre', 'Sand Creek', 'Great Famine', 'Irish Potato Famine', 'Irish Famine', 'Potato Famine', 'Great Irish Famine',
  'Atomic bombings of Hiroshima and Nagasaki', 'Hiroshima', 'Nagasaki', 'Bombing of Hiroshima', 'Hiroshima bombing', 'Atomic bombing of Hiroshima',
  'Bombing of Nagasaki', 'Bombing of Dresden', 'Dresden bombing', 'Katyn massacre', 'My Lai massacre', 'Trail of Tears',
  'Amritsar massacre', 'Jallianwala Bagh massacre', 'Massacre of Glencoe', 'Sack of Magdeburg', 'September Massacres',
  'Tiananmen Square massacre', 'Tiananmen Square protests', 'Tiananmen Square', 'Tiananmen', 'Peterloo', 'Peterloo Massacre', 'Bombing of Darwin', 'The Blitz', 'Blitz', 'Kristallnacht', 'Night of Broken Glass', 'Nuremberg Laws',
  'Night of the Long Knives', 'Great Purge', 'Red Terror', 'Killing Fields', 'Oklahoma City bombing',
  'Tigray War', 'War in Donbas', 'Donbas War', 'Boko Haram insurgency', 'Dersim rebellion', 'Dersim massacre', 'Simko Shikak revolt',
  'Harrying of the North', 'Vendée War',
  'Munich massacre', 'Kent State shootings', 'Kent State', 'Sharpeville massacre', 'Sharpeville', 'Tulsa race massacre', 'Tulsa massacre',
  "St. Valentine's Day Massacre", "Saint Valentine's Day Massacre", "Valentine's Day Massacre", 'Execution of the Romanovs', 'Romanov execution',
  'Execution of the Romanov family', 'Murder of the Romanovs', 'Murder of the Romanov family', 'Jack the Ripper', 'Lindbergh kidnapping', 'Bonnie and Clyde',
  'My Lai', 'Lockerbie', 'Lockerbie bombing', 'Black Hole of Calcutta', 'Bloody Sunday 1905', 'Bloody Sunday of 1905', '1905 Bloody Sunday',
  'Atlantic slave trade', 'Transatlantic slave trade', 'Trans-Atlantic slave trade', 'Slave trade', 'African slave trade', 'Triangular trade', 'Triangle trade',
  'Middle Passage', 'Slavery', 'Ruby Ridge', 'Waco siege', 'Jonestown massacre', 'Columbine massacre', 'Columbine High School massacre',
  'Death of Osama bin Laden', 'Killing of Osama bin Laden', 'Annexation of Crimea', 'Russian annexation of Crimea', 'Brexit',
  'Indian Removal Act', 'Indian Removal', 'Hillsborough disaster', 'Dropping of the atomic bomb', 'Dropping the atomic bomb', 'Atomic bombings', 'Atomic bombing', 'Atom bomb dropped on Japan', 'Bombing of Japan',
];

// Filter inherited links whose dates cannot overlap the conflict. The French
// Revolutionary Wars and the political revolution have different windows.
export const EVENT_TAG_YEARS = {
  coldwar: [1945, 1991],
  frenchrev: [1789, 1799],
  frrevwars: [1792, 1802],
  napoleonic: [1803, 1815],
  chinesecivil: [1927, 1949],
  italianwars: [1494, 1559],
  ww1: [1914, 1918],
  ww2: [1937, 1945],
  winterwar: [1939, 1940],
};

// Names of one place that people use side by side, in any order: other
// languages and older spellings. [today's countries, then the names]
export const SAME_PLACES = [
  // China, Korea, Myanmar, Malaysia
  ['CN', 'Beijing', 'Peking', 'Beiping'], ['CN', 'Tianjin', 'Tientsin'], ['CN', 'Nanjing', 'Nanking'], ['CN', 'Guangzhou', 'Canton'],
  ['CN', 'Chongqing', 'Chungking'], ['CN', 'Shenyang', 'Mukden'], ['CN', 'Dalian', 'Dairen'], ['CN', 'Port Arthur', 'Lüshun', 'Lüshunkou'],
  ['CN', 'Hangzhou', 'Hangchow'], ['CN', 'Qingdao', 'Tsingtao'], ['CN', 'Xiamen', 'Amoy'], ['CN', 'Ningbo', 'Ningpo'],
  ['CN', 'Weihai', 'Weihaiwei'], ['CN', 'Zhenjiang', 'Chinkiang'], ['KR', 'Incheon', 'Inchon'], ['KR', 'Busan', 'Pusan'],
  ['KR', 'Daegu', 'Taegu'], ['KP', 'Pyongyang', 'Pyeongyang'], ['MM', 'Yangon', 'Rangoon'], ['MM', 'Bago', 'Pegu'],
  ['MM', 'Pyay', 'Prome'], ['MM', 'Sittwe', 'Akyab'], ['MY', 'Malacca', 'Melaka'], ['MO', 'Macau', 'Macao'],
  // India
  ['IN', 'Mumbai', 'Bombay'], ['IN', 'Chennai', 'Madras'], ['IN', 'Kolkata', 'Calcutta'], ['IN', 'Kanpur', 'Cawnpore'], ['IN', 'Palashi', 'Plassey'],
  ['IN', 'Srirangapatna', 'Seringapatam'], ['IN', 'Vadodara', 'Baroda'], ['IN', 'Kozhikode', 'Calicut'], ['IN', 'Puducherry', 'Pondicherry'],
  ['IN', 'Thanjavur', 'Tanjore'], ['IN', 'Tiruchirappalli', 'Trichinopoly'], ['IN', 'Vandavasi', 'Wandiwash', 'Wandewash'],
  ['IN', 'Kochi', 'Cochin'], ['IN', 'Pune', 'Poona'],
  // Russia, Ukraine, Belarus, Moldova, the Caucasus
  ['RU', 'Vyborg', 'Viipuri', 'Viborg'], ['RU', 'Shlisselburg', 'Schlüsselburg'], ['UA', 'Kyiv', 'Kiev'], ['UA', 'Kharkiv', 'Kharkov'],
  ['UA', 'Lviv', 'Lvov', 'Lwów', 'Lemberg'], ['UA', 'Odesa', 'Odessa'], ['UA', 'Mykolaiv', 'Nikolaev'], ['UA', 'Chernihiv', 'Chernigov'],
  ['UA', 'Ternopil', 'Tarnopol'], ['UA', 'Khotyn', 'Khotin', 'Chocim', 'Hotin'], ['UA', 'Kamianets-Podilskyi', 'Kamenets-Podolsky', 'Kamieniec'],
  ['UA', 'Izmail', 'Ismail'], ['UA', 'Berdychiv', 'Berdichev'], ['UA RU', 'Sevastopol', 'Sebastopol'], ['BY', 'Brest', 'Brest-Litovsk'],
  ['BY', 'Barysaw', 'Borisov'], ['BY', 'Orsha', 'Orsza'], ['MD', 'Chișinău', 'Kishinev'], ['MD', 'Bender', 'Bendery', 'Tighina'],
  ['GE', 'Tbilisi', 'Tiflis'], ['AM', 'Yerevan', 'Erivan'],
  // The Baltic states and Poland
  ['EE', 'Tallinn', 'Reval'], ['EE', 'Tartu', 'Dorpat'], ['EE', 'Rakvere', 'Wesenberg'], ['EE', 'Pärnu', 'Pernau'], ['LV', 'Cēsis', 'Wenden'],
  ['LV', 'Daugavpils', 'Dünaburg', 'Dvinsk'], ['LV', 'Liepāja', 'Libau'], ['LV', 'Jelgava', 'Mitau'], ['LV', 'Salaspils', 'Kircholm'],
  ['LT', 'Vilnius', 'Vilna', 'Wilno'], ['LT', 'Kaunas', 'Kovno', 'Kowno'], ['LT', 'Klaipėda', 'Memel'], ['LT', 'Šiauliai', 'Schaulen'],
  ['PL', 'Gdańsk', 'Danzig'], ['PL', 'Wrocław', 'Breslau'], ['PL', 'Poznań', 'Posen'], ['PL', 'Szczecin', 'Stettin'], ['PL', 'Kołobrzeg', 'Kolberg'],
  ['PL', 'Legnica', 'Liegnitz'], ['PL', 'Olsztyn', 'Allenstein'], ['PL', 'Toruń', 'Thorn'], ['PL', 'Malbork', 'Marienburg'], ['PL', 'Głogów', 'Glogau'],
  ['PL', 'Świdnica', 'Schweidnitz'], ['PL', 'Kostrzyn', 'Küstrin'], ['PL', 'Kraków', 'Cracow'],
  // Türkiye, Greece and the Balkans
  ['TR', 'İzmir', 'Smyrna'], ['TR', 'Edirne', 'Adrianople'], ['TR', 'Ankara', 'Angora'], ['TR', 'Malazgirt', 'Manzikert'], ['TR', 'Trabzon', 'Trebizond'],
  ['TR', 'Gelibolu', 'Gallipoli'], ['TR', 'Şanlıurfa', 'Urfa'], ['GR', 'Thessaloniki', 'Salonica', 'Thessalonica', 'Salonika'],
  ['GR', 'Chania', 'Canea'], ['GR', 'Heraklion', 'Candia'], ['GR', 'Chalcis', 'Chalkida'], ['GR', 'Methoni', 'Modon'], ['GR', 'Koroni', 'Coron'],
  ['GR', 'Nafplio', 'Nauplia'], ['GR', 'Missolonghi', 'Messolonghi'], ['GR', 'Ioannina', 'Yannina', 'Janina'], ['AL', 'Shkodër', 'Scutari'],
  ['AL', 'Durrës', 'Durazzo'], ['MK', 'Bitola', 'Monastir'], ['BG', 'Pleven', 'Plevna'], ['BG', 'Ruse', 'Rustchuk'], ['BG', 'Silistra', 'Silistria'],
  ['BG', 'Lovech', 'Lovcha'], ['RS', 'Petrovaradin', 'Peterwardein'], ['RS', 'Senta', 'Zenta'], ['RS', 'Niš', 'Nish'], ['RS', 'Zemun', 'Semlin'],
  ['HR', 'Zadar', 'Zara'], ['HR', 'Vis', 'Lissa'], ['HR', 'Rijeka', 'Fiume'], ['HR', 'Šibenik', 'Sebenico'], ['HR', 'Poreč', 'Parenzo'],
  ['HU', 'Szigetvár', 'Sziget'], ['HU', 'Esztergom', 'Gran'], ['HU', 'Győr', 'Raab'], ['HU', 'Szentgotthárd', 'Saint Gotthard'],
  ['SI', 'Ljubljana', 'Laibach'], ['SI', 'Kobarid', 'Caporetto'], ['RO', 'Timișoara', 'Temesvár', 'Temeswar'], ['RO', 'Sibiu', 'Hermannstadt'],
  ['RO', 'Cluj', 'Kolozsvár', 'Klausenburg'], ['RO', 'Oradea', 'Nagyvárad'], ['RO', 'Iași', 'Jassy'], ['SK', 'Bratislava', 'Pressburg'],
  // Czechia, Italy and western Europe
  ['CZ', 'Slavkov', 'Austerlitz', 'Slavkov u Brna'], ['CZ', 'Hradec Králové', 'Königgrätz', 'Sadowa', 'Sadová'], ['CZ', 'Brno', 'Brünn'],
  ['CZ', 'Olomouc', 'Olmütz'], ['CZ', 'Prague', 'Praha'], ['CZ', 'Plzeň', 'Pilsen'], ['BE', 'Ypres', 'Ieper'], ['BE', 'Kortrijk', 'Courtrai'],
  ['BE', 'Leuven', 'Louvain'], ['BE', 'Passchendaele', 'Passendale'], ['BE', 'Liège', 'Luik'], ['BE', 'Bruges', 'Brugge'], ['BE', 'Ghent', 'Gent'],
  ['BE', 'Mechelen', 'Malines'], ['FR', 'Dunkirk', 'Dunkerque'], ['FR', 'Strasbourg', 'Strassburg'], ['NL', "'s-Hertogenbosch", 'Den Bosch'],
  ['NL', 'Vlissingen', 'Flushing'], ['DE', 'Blenheim', 'Blindheim'], ['ES', 'A Coruña', 'Corunna', 'La Coruña'], ['ES', 'Zaragoza', 'Saragossa'],
  ['ES', 'Hondarribia', 'Fuenterrabía'], ['IT', 'Syracuse', 'Siracusa'], ['IT', 'Turin', 'Torino'], ['IT', 'Genoa', 'Genova'],
  // The Middle East, Africa and Canada
  ['IL', 'Acre', 'Akko'], ['IL', 'Ashkelon', 'Ascalon'], ['IL', 'Jaffa', 'Yafo'], ['IL', 'Beersheba', "Be'er Sheva"], ['IL', 'Safed', 'Tzfat'],
  ['EG', 'Damietta', 'Dumyat'], ['EG', 'Mansoura', 'Mansurah', 'El Mansoura', 'Al Mansurah'], ['EG', 'Abukir', 'Aboukir', 'Abu Qir'],
  ['IQ', 'Kut', 'Kut al-Amara'], ['ET', 'Adwa', 'Adowa', 'Adua'], ['ZA', 'Mafikeng', 'Mafeking', 'Mahikeng'], ['MA', 'Essaouira', 'Mogador'],
  ['MA', 'El Jadida', 'Mazagan'], ['MA', 'Ksar el-Kebir', 'Alcácer Quibir'], ['DZ', 'Annaba', 'Bône'], ['DZ', 'Béjaïa', 'Bougie'],
  ['CA', 'Quebec City', 'Quebec'], ['US', 'New York City', 'New York'],
];

// Places renamed since, or built over: a battle at the old name also answers to
// today's, but not the other way round ("Stalingrad" is no battle of 1918).
// [today's countries, today's name, then the old ones]
export const RENAMED_PLACES = [
  ['CN', 'Beijing', 'Zhongdu'], ['CN', 'Dalian', 'Port Arthur'], ['KR', 'Incheon', 'Chemulpo', 'Chemulpo Bay'], ['VN', 'Ho Chi Minh City', 'Saigon'],
  ['VN', 'Da Nang', 'Tourane'], ['ID', 'Jakarta', 'Batavia'], ['JP', 'Tokyo', 'Edo'],
  ['RU', 'Volgograd', 'Stalingrad', 'Tsaritsyn'], ['RU', 'Saint Petersburg', 'Leningrad', 'Petrograd'], ['RU', 'Kaliningrad', 'Königsberg'],
  ['RU', 'Pravdinsk', 'Friedland'], ['RU', 'Bagrationovsk', 'Eylau'], ['RU', 'Shlisselburg', 'Nöteborg'], ['RU', 'Nizhny Novgorod', 'Gorky'],
  ['RU', 'Samara', 'Kuybyshev'], ['RU', 'Yekaterinburg', 'Sverdlovsk'], ['RU', 'Krasnodar', 'Yekaterinodar', 'Ekaterinodar'],
  ['RU', 'Vladikavkaz', 'Ordzhonikidze'], ['RU', 'Ulyanovsk', 'Simbirsk'], ['RU', 'Tver', 'Kalinin'], ['RU', 'Sovetsk', 'Tilsit'],
  ['UA', 'Dnipro', 'Yekaterinoslav', 'Dnipropetrovsk'], ['UA', 'Bakhmut', 'Artemivsk'], ['UA', 'Donetsk', 'Stalino'], ['BY', 'Brest', 'Brest Fortress'],
  ['AM', 'Gyumri', 'Alexandropol'], ['AZ', 'Ganja', 'Elisabethpol', 'Elizabethpol'],
  ['PL', 'Tannenberg', 'Grunwald'], ['PL', 'Sarbinowo', 'Zorndorf'], ['PL', 'Kunowice', 'Kunersdorf'], ['PL', 'Lutynia', 'Leuthen'],
  ['PL', 'Małujowice', 'Mollwitz'], ['TR', 'Istanbul', 'Constantinople', 'Byzantium'], ['TR', 'Ankara', 'Ancyra'], ['TR', 'İznik', 'Nicaea'],
  ['TR', 'Antakya', 'Antioch'], ['TR', 'Bursa', 'Prusa'], ['TR', 'Diyarbakır', 'Amida'], ['TR', 'Urfa', 'Edessa'], ['TR', 'Harran', 'Carrhae'],
  ['TR', 'Konya', 'Iconium'], ['TR', 'İzmit', 'Nicomedia'], ['GR', 'Nafpaktos', 'Lepanto', 'Naupactus'], ['GR', 'Pylos', 'Navarino'],
  ['GR', 'Chalcis', 'Negroponte'], ['AL', 'Durrës', 'Dyrrhachium'], ['BG', 'Plovdiv', 'Philippopolis'], ['BG', 'Nikopol', 'Nicopolis'],
  ['RS', 'Niš', 'Naissus'], ['HR', 'Dubrovnik', 'Ragusa'], ['HU', 'Budapest', 'Buda'], ['FR', 'Strasbourg', 'Argentoratum'],
  ['DE', 'Höchstädt', 'Blenheim'], ['IQ', 'Erbil', 'Arbela'], ['DZ', 'Annaba', 'Hippo Regius'], ['CD', 'Kisangani', 'Stanleyville'],
  ['CA', 'Toronto', 'York'], ['US', 'New York City', 'New Amsterdam'], ['US', 'Pittsburgh', 'Fort Duquesne', 'Fort Pitt'],
  ['MX', 'Mexico City', 'Tenochtitlan'], ['VE', 'Ciudad Bolívar', 'Angostura'],
];
