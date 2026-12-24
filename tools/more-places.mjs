// Places added by hand to the lookup of smaller places (tools/build-gazetteer.mjs):
// answers players gave that neither GeoNames nor Wikidata has under that name.
export const MORE_PLACES = [
  { name: 'Gyda', aliases: ['Gyda-Yam', 'ru:Гыда'], kinds: ['city'], ccs: ['RU'], size: 3700, lat: 70.9, lon: 78.47 },
  // The fishing village at the end of the Lofoten islands with the shortest name there is.
  { name: 'Å', aliases: ['Å i Lofoten'], kinds: ['city'], ccs: ['NO'], size: 100, lat: 67.88, lon: 12.98, fame: 10 },
  // The old capital of Portuguese India, called Goa until it was left for Panaji.
  { name: 'Old Goa', aliases: ['Goa', 'Velha Goa', 'Goa City'], kinds: ['city'], ccs: ['IN'], size: 2550, lat: 15.5, lon: 73.91, fame: 40 },
  { name: 'Yaohu Lake', aliases: ['Yao Lake', 'Yao Hu', 'Yaohu'], kinds: ['lake'], ccs: ['CN'], lat: 28.69, lon: 116.06 },
];
