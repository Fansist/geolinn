// What tools/fetch-events.mjs downloads and how tools/build-events.mjs groups it.

// What to download: [group, Wikidata class, fewest Wikipedia articles].
export const EVENT_GROUPS = [
  ['battle', 'Q178561', 3], // battles, sieges, naval battles
  ['invasion', 'Q467011', 3],
  ['campaign', 'Q831663', 4],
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
  'September 11 attacks', '9/11', 'September 11', '9-11', 'Twin Towers attack',
  "St. Bartholomew's Day massacre", "Saint Bartholomew's Day massacre", 'Wounded Knee Massacre', 'Wounded Knee',
  'Sand Creek massacre', 'Sand Creek', 'Great Famine', 'Irish Potato Famine', 'Potato Famine', 'Great Irish Famine',
  'Atomic bombings of Hiroshima and Nagasaki', 'Bombing of Hiroshima', 'Hiroshima bombing', 'Atomic bombing of Hiroshima',
  'Bombing of Nagasaki', 'Bombing of Dresden', 'Dresden bombing', 'Katyn massacre', 'My Lai massacre', 'Trail of Tears',
  'Amritsar massacre', 'Jallianwala Bagh massacre', 'Massacre of Glencoe', 'Sack of Magdeburg', 'September Massacres',
  'Tiananmen Square massacre', 'Tiananmen Square protests', 'Bombing of Darwin', 'The Blitz', 'Blitz', 'Kristallnacht',
  'Night of the Long Knives', 'Great Purge', 'Red Terror', 'Killing Fields', 'Oklahoma City bombing',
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
