// Places added by hand to the lookup of smaller places (tools/build-gazetteer.mjs):
// answers players gave that neither GeoNames nor Wikidata has under that name.
export const MORE_PLACES = [
  { name: 'Gyda', aliases: ['Gyda-Yam', 'ru:Гыда'], kinds: ['city'], ccs: ['RU'], size: 3700, lat: 70.9, lon: 78.47 },
  // The fishing village at the end of the Lofoten islands with the shortest name there is.
  { name: 'Å', aliases: ['Å i Lofoten'], kinds: ['city'], ccs: ['NO'], size: 100, lat: 67.88, lon: 12.98, fame: 10 },
  // The old capital of Portuguese India, called Goa until it was left for Panaji.
  { name: 'Old Goa', aliases: ['Goa', 'Velha Goa', 'Goa City'], kinds: ['city'], ccs: ['IN'], size: 2550, lat: 15.5, lon: 73.91, fame: 40 },
  // Cities and settlements people know that GeoNames' list of towns leaves out.
  { name: 'Resolute', aliases: ['Resolute Bay', 'Qausuittuq'], kinds: ['city'], ccs: ['CA'], size: 183, lat: 74.7, lon: -94.83, fame: 25 },
  { name: 'Grise Fiord', aliases: ['Aujuittuq'], kinds: ['city'], ccs: ['CA'], size: 144, lat: 76.42, lon: -82.9, fame: 20 },
  { name: 'Deadhorse', kinds: ['city'], ccs: ['US'], admin1: 'AK', size: 25, lat: 70.21, lon: -148.46, fame: 15 },
  { name: 'Le Mont-Saint-Michel', aliases: ['Mont Saint-Michel', 'Mont St Michel', 'Mont-St-Michel'], kinds: ['city'], ccs: ['FR'], size: 25, lat: 48.64, lon: -1.51, fame: 40 },
  { name: 'Diriyah', aliases: ['Ad-Diriyah', 'Dariyah'], kinds: ['city'], ccs: ['SA'], lat: 24.73, lon: 46.57, fame: 30 },
  { name: 'Lumbini', kinds: ['city'], ccs: ['NP'], lat: 27.48, lon: 83.28, fame: 40 },
  { name: 'Dharwad', aliases: ['Dharwar'], kinds: ['city'], ccs: ['IN'], lat: 15.46, lon: 75.01, fame: 42 },
  { name: 'Nusantara', aliases: ['IKN', 'Ibu Kota Nusantara'], kinds: ['city'], ccs: ['ID'], lat: -0.97, lon: 116.71, fame: 40 },
  { name: 'Alert', kinds: ['city'], ccs: ['CA'], size: 62, lat: 82.5, lon: -62.35, fame: 30 },
  { name: 'Ny-Ålesund', aliases: ['Ny Alesund', 'New Ålesund'], kinds: ['city'], ccs: ['SJ'], size: 35, lat: 78.92, lon: 11.93, fame: 30 },
  { name: 'Barentsburg', aliases: ['ru:Баренцбург'], kinds: ['city'], ccs: ['SJ'], size: 471, lat: 78.06, lon: 14.22, fame: 30 },
  { name: 'Ittoqqortoormiit', aliases: ['Scoresbysund', 'Ittoqqortoormit'], kinds: ['city'], ccs: ['GL'], size: 345, lat: 70.49, lon: -21.97, fame: 25 },
  { name: 'Diomede', aliases: ['Little Diomede', 'Inalik'], kinds: ['city'], ccs: ['US'], admin1: 'AK', size: 80, lat: 65.76, lon: -168.95, fame: 20 },
  { name: 'Kirkjubæjarklaustur', aliases: ['Klaustur'], kinds: ['city'], ccs: ['IS'], size: 176, lat: 63.77, lon: -18.07, fame: 15 },
  { name: 'Sunny Beach', aliases: ['Slanchev Bryag', 'Slantchev Briag', 'ru:Солнечный Берег'], kinds: ['city'], ccs: ['BG'], lat: 42.69, lon: 27.71, fame: 30 },
  { name: 'Sveti Stefan', aliases: ['Saint Stephen'], kinds: ['city'], ccs: ['ME'], size: 411, lat: 42.26, lon: 18.89, fame: 25 },
  { name: 'Innopolis', aliases: ['ru:Иннополис'], kinds: ['city'], ccs: ['RU'], size: 3955, lat: 55.75, lon: 48.75, fame: 15 },
  { name: 'Teberda', aliases: ['ru:Теберда'], kinds: ['city'], ccs: ['RU'], size: 8963, lat: 43.45, lon: 41.74, fame: 12 },
  { name: 'Fugging', kinds: ['city'], ccs: ['AT'], size: 106, lat: 48.07, lon: 12.86, fame: 15 },
  { name: 'La Higuera', kinds: ['city'], ccs: ['BO'], size: 119, lat: -18.8, lon: -64.2, fame: 12 },
  { name: 'Kernavė', kinds: ['city'], ccs: ['LT'], size: 272, lat: 54.88, lon: 24.85, fame: 12 },
  { name: 'Odda', kinds: ['city'], ccs: ['NO'], size: 6930, lat: 60.03, lon: 6.67, fame: 20 },
  { name: 'New Administrative Capital', aliases: ['The New Capital', 'New Cairo Capital', 'New Capital City'], kinds: ['city'], ccs: ['EG'], size: 30000, lat: 30.03, lon: 31.76, fame: 35 },
  { name: 'Khafji', aliases: ['Al Khafji', 'Ras al-Khafji'], kinds: ['city'], ccs: ['SA'], lat: 28.42, lon: 48.5, fame: 25 },
  { name: 'Bagram', kinds: ['city'], ccs: ['AF'], lat: 34.93, lon: 69.23, fame: 30 },
  { name: 'Kurukshetra', kinds: ['city'], ccs: ['IN'], lat: 29.97, lon: 76.85, fame: 38 },
  { name: 'Sarnath', kinds: ['city'], ccs: ['IN'], lat: 25.38, lon: 83.02, fame: 25 },
  { name: 'Kurakhove', aliases: ['Kurakhovo', 'ru:Курахово'], kinds: ['city'], ccs: ['UA'], lat: 47.99, lon: 37.28, fame: 15 },
  { name: 'Bad Friedrichshall', kinds: ['city'], ccs: ['DE'], size: 19910, lat: 49.23, lon: 9.22, fame: 12 },
  { name: 'Oestrich-Winkel', kinds: ['city'], ccs: ['DE'], size: 11386, lat: 50.01, lon: 8.02, fame: 10 },
  { name: 'Endingen am Kaiserstuhl', aliases: ['Endingen'], kinds: ['city'], ccs: ['DE'], size: 10517, lat: 48.14, lon: 7.71, fame: 10 },
  { name: 'Niddatal', kinds: ['city'], ccs: ['DE'], size: 9765, lat: 50.3, lon: 8.81, fame: 8 },
  { name: 'Breuberg', kinds: ['city'], ccs: ['DE'], size: 7222, lat: 49.82, lon: 9.02, fame: 8 },
  { name: 'Battenberg', kinds: ['city'], ccs: ['DE'], size: 5463, lat: 51.02, lon: 8.65, fame: 12 },
  { name: 'Ravenstein', kinds: ['city'], ccs: ['DE'], size: 2971, lat: 49.4, lon: 9.51, fame: 8 },
  { name: 'Yaohu Lake', aliases: ['Yao Lake', 'Yao Hu', 'Yaohu'], kinds: ['lake'], ccs: ['CN'], lat: 28.69, lon: 116.06 },
];

// Everyday names of cities the atlas has, that GeoNames doesn't list or that a
// better-known place shares: 'country:name in the atlas'. Built into the same lookup.
export const CITY_NICKNAMES = {
  'MY:Kuala Lumpur': ['KL', 'K.L.'], 'ID:Yogyakarta': ['Jogja', 'Yogya', 'Jogjakarta', 'Djogja'], 'BF:Ouagadougou': ['Ouaga'], 'AF:Mazār-e Sharīf': ['Mazar', 'Mazar Sharif'],
  'MX:Cabo San Lucas': ['Cabo', 'Los Cabos'], 'GT:Quetzaltenango': ['Xela', 'Xelaju'], 'GB:Brighton': ['Brighton and Hove'], 'ES:A Coruña': ['Corunna', 'La Coruna'],
  'DE:Garmisch-Partenkirchen': ['Garmisch'], 'MK:Bitola': ['Monastir'], 'DE:Chemnitz': ['Karl-Marx-Stadt', 'Karl Marx Stadt'], 'UA:Donetsk': ['Stalino', 'Yuzovka', 'Hughesovka'],
  'UA:Volodymyr-Volynskyi': ['Volodymyr', 'Vladimir'], 'CN:Shantou': ['Swatow'], 'CN:Lüshun': ['Port Arthur', 'Ryojun', 'Lushunkou'], 'JP:Tokyo': ['Yedo', 'Edo'], 'KR:Gyeongju': ['Kyongju', 'Kyŏngju'],
  'GR:Archaía Olympía': ['Olympia', 'Ancient Olympia'], 'MN:Ulan Bator': ['Urga'], 'KG:Bishkek': ['Frunze', 'Pishpek'],
};
// Other names GeoNames gives a city that mean another place.
export const NOT_ITS_NAME = { 'IN:Mormugao': ['Goa'] };
