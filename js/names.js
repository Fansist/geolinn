// Explorer names for the daily leaderboards: two words from fixed lists and an
// optional number, so nobody can type anything rude. The database checks names
// against these same lists (private.valid_explorer_name in supabase/schema.sql).

export const ADJECTIVES = [
  'Bold', 'Brave', 'Curious', 'Daring', 'Dusty', 'Eager', 'Fearless', 'Gallant', 'Hardy', 'Intrepid',
  'Jolly', 'Keen', 'Lucky', 'Merry', 'Nimble', 'Plucky', 'Quiet', 'Rugged', 'Steady', 'Swift',
  'Trusty', 'Valiant', 'Wandering', 'Wily', 'Wise', 'Restless', 'Sunburnt', 'Weathered', 'Windswept', 'Starlit',
  'Northern', 'Southern', 'Eastern', 'Western', 'Roving', 'Hidden', 'Wild', 'Golden', 'Silver', 'Misty',
];

export const NOUNS = [
  'Albatross', 'Cartographer', 'Compass', 'Condor', 'Drifter', 'Explorer', 'Falcon', 'Navigator', 'Nomad', 'Pathfinder',
  'Pilgrim', 'Pioneer', 'Ranger', 'Rover', 'Sailor', 'Scout', 'Seafarer', 'Surveyor', 'Trailblazer', 'Traveller',
  'Trekker', 'Voyager', 'Wanderer', 'Wayfarer', 'Yak', 'Ibex', 'Heron', 'Otter', 'Fox', 'Lynx',
  'Marmot', 'Puffin', 'Camel', 'Tortoise', 'Gecko', 'Osprey', 'Kestrel', 'Badger', 'Mapmaker', 'Lantern',
];

const pick = (list, random) => list[Math.floor(random() * list.length)];

/** A random explorer name, like "Plucky Heron 42". */
export function randomName(random = Math.random) {
  const n = Math.floor(random() * 100);
  return `${pick(ADJECTIVES, random)} ${pick(NOUNS, random)}${n >= 10 ? ` ${n}` : ''}`;
}

export function validName(name) {
  const m = /^([A-Z][a-z]+) ([A-Z][a-z]+)( [0-9]{1,2})?$/.exec(name || '');
  return !!m && ADJECTIVES.includes(m[1]) && NOUNS.includes(m[2]);
}
