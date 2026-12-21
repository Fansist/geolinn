// Tiers, trap answers and the expedition's milestones. Pure data and helpers,
// shared by the engine (scoring) and the app (animation and text).

import { key } from './text.js';
import { fmtNum, ltr, t } from './i18n.js';

/** Kilometres travelled per point. A perfect day is 7 × 100 points = 7,000 km. */
export const KM_PER_POINT = 10;

/**
 * Tiers in order along the trail. `at` is the share of answers that must be more
 * common than yours (the "beaten" fraction), and `maxShare` is the most players who
 * may give your exact answer. Both must hold, so the third answer of a lopsided
 * prompt (Nashville 58%, Memphis 23%, Chattanooga 6%) isn't called remote. The
 * trap tier has no `at`: it comes from a hand-picked list.
 */
export const TIERS = [
  { id: 'lost', name: 'Lost in the fog', short: 'Lost', points: 0, color: 't0', note: 'No answer counted in time.' },
  { id: 'path', name: 'Beaten path', short: 'Beaten path', points: 10, at: 0, color: 't1', note: 'What most people say first.' },
  { id: 'trap', name: 'Tourist trap', short: 'Tourist trap', points: 15, color: 'tt', note: 'Feels like a hidden gem, but everyone goes there.' },
  { id: 'trod', name: 'Well-trodden', short: 'Well-trodden', points: 25, at: 0.25, maxShare: 0.2, color: 't2', note: 'A popular pick, just not the obvious one.' },
  { id: 'scenic', name: 'Scenic route', short: 'Scenic route', points: 50, at: 0.55, maxShare: 0.09, color: 't3', note: 'Off the main road.' },
  { id: 'remote', name: 'Remote', short: 'Remote', points: 75, at: 0.8, maxShare: 0.035, color: 't4', note: 'Few explorers would think of it.' },
  { id: 'uncharted', name: 'Uncharted', short: 'Uncharted', points: 100, at: 0.95, maxShare: 0.012, color: 't5', note: 'Here be dragons. Almost nobody goes here.' },
  { id: 'gem', name: 'X marks the spot', short: 'X marks the spot', points: 150, color: 't6', note: 'The one buried treasure for this prompt. Find it for a 150-point bonus.' },
];
export const TIER_BY_ID = Object.fromEntries(TIERS.map((t) => [t.id, t]));
/** Tiers that sit on the trail as signposts, nearest first. */
export const SIGNPOSTS = TIERS.filter((t) => t.points > 0);

/** One-liners shown with each result. One is picked per answer. */
export const QUIPS = {
  lost: ['The fog rolled in before you set off.', 'No tracks today. The map stays blank.'],
  path: ['The answer on every postcard.', 'Half the tour bus said this too.', "Everyone's first stop."],
  trap: ['Looked like a hidden gem. The tour buses got there first.', 'You thought you were clever. So did everyone else.', 'Lovely spot. Shame about the queue.'],
  trod: ['Plenty of footprints here, but not the obvious ones.', 'A popular route, nicely taken.', 'Busy trail, good pick.'],
  scenic: ['Off the main road. Nice detour.', 'Fewer crowds, better views.', 'A route the guidebooks skip.'],
  remote: ['Bring extra water. Hardly anyone comes this way.', 'Few explorers make it out here.', 'A long way from the nearest gift shop.'],
  uncharted: ['Off the edge of the map. Here be dragons.', 'Nobody has drawn this part of the map yet.', 'A true explorer. Almost nobody goes here.'],
  gem: ['You dug in exactly the right place.', 'The treasure was buried right here.', 'One answer was marked on the map. You found it.'],
};

/**
 * Answers that feel obscure but that a lot of players reach for precisely because
 * they feel obscure. There is no live data behind this list: it is a judgement call.
 * They only count as a trap when the estimate would otherwise call them rare.
 */
const TRAP_NAMES = {
  country: ['Liechtenstein', 'Djibouti', 'Kyrgyzstan', 'Burkina Faso', 'Vatican City', 'Tuvalu', 'Nauru', 'Bhutan', 'Kiribati'],
  city: [
    'Timbuktu', 'Ouagadougou', 'Ulan Bator', 'Reykjavík', 'Kathmandu', 'Vladivostok', 'Ushuaia', 'Antananarivo',
    'Tegucigalpa', 'Djibouti', 'Zanzibar', 'Kalamazoo', 'Walla Walla', 'Punxsutawney', 'Truth or Consequences',
    'Schenectady', 'Kokomo',
  ],
  lake: ['Lake Titicaca', 'Lake Baikal'],
  waterfall: ['Angel Falls'],
  desert: ['Atacama'],
  mountain: ['Mount Kosciuszko', 'Krakatoa'],
  island: ['Easter Island', 'Galapagos Islands', 'Bora Bora'],
};
const TRAPS = new Set(Object.entries(TRAP_NAMES).flatMap(([kind, names]) => names.map((n) => `${kind}:${key(n)}`)));

// Atlas places carry their name key as `k`; anything else gets it worked out.
export const isTrap = (e) => TRAPS.has(`${e.kind}:${e.k ?? key(e.name)}`);

/** The tier for an answer, from the share of answers more common than it and its own share. */
export function tierFor(beaten, e = null, share = 0) {
  let tier = SIGNPOSTS[0];
  for (const t of SIGNPOSTS) if (t.at != null && beaten >= t.at && share <= (t.maxShare ?? 1)) tier = t;
  if (e && tier.points >= TIER_BY_ID.scenic.points && isTrap(e)) return TIER_BY_ID.trap;
  return tier;
}

/** Find a tier from a stored result (older saves only have points). */
/** An Outline daily answer: right or not, no rarity. */
export const FOUND = { id: 'found', name: 'Found it', points: 100, color: 'sea' };

export function tierOfResult(r) {
  if (r?.tier === 'found') return FOUND;
  if (r?.tier && TIER_BY_ID[r.tier]) return TIER_BY_ID[r.tier];
  const pts = r?.points || 0;
  if (!pts) return TIER_BY_ID.lost;
  let best = TIER_BY_ID.path;
  for (const t of SIGNPOSTS) if (t.id !== 'trap' && t.id !== 'gem' && pts >= t.points) best = t;
  return best;
}

/** Regions of the day's expedition, by kilometres travelled so far. */
export const REGIONS = [
  { km: 0, name: 'Your doorstep', ground: '#efe2c4', deco: ['house', 'house', 'tree'] },
  { km: 500, name: 'The outskirts', ground: '#e8e0b4', deco: ['house', 'tree', 'field'] },
  { km: 1200, name: 'Open country', ground: '#d9e2b0', deco: ['tree', 'hill', 'field'] },
  { km: 2000, name: 'The frontier', ground: '#e6d3a0', deco: ['hill', 'cactus', 'rock'] },
  { km: 3000, name: 'The wilds', ground: '#c3d6a6', deco: ['pine', 'pine', 'hill'] },
  { km: 4000, name: 'The far reaches', ground: '#c9d4d2', deco: ['peak', 'pine', 'rock'] },
  { km: 5000, name: 'The back of beyond', ground: '#e4ecee', deco: ['peak', 'snow', 'peak'] },
  { km: 6000, name: 'Off the map', sea: true, ground: '#cfdbe4', deco: ['wave', 'wave', 'serpent'] },
  { km: 7000, name: 'The edge of the world', sea: true, ground: '#efe6d2', deco: ['wave', 'serpent', 'star'] },
  { km: 8000, name: 'Treasure waters', sea: true, ground: '#f1e3b8', deco: ['wave', 'star', 'star'] },
];

export function regionAt(km) {
  let r = REGIONS[0];
  for (const reg of REGIONS) if (km >= reg.km) r = reg;
  return r;
}

/** Real distances to pass on the way. Rounded; "about" is implied. */
export const LANDMARKS = [
  { km: 344, text: 'London to Paris, as the crow flies' },
  { km: 446, text: 'the length of the Grand Canyon' },
  { km: 636, text: 'the length of Lake Baikal' },
  { km: 1230, text: 'the length of the Rhine' },
  { km: 2300, text: 'the length of the Great Barrier Reef' },
  { km: 2850, text: 'the length of the Danube' },
  { km: 3000, text: 'Japan, tip to tip' },
  { km: 3770, text: 'the length of the Mississippi' },
  { km: 3940, text: 'New York to Los Angeles, as the crow flies' },
  { km: 4800, text: 'the width of the Sahara' },
  { km: 5570, text: 'New York to London, as the crow flies' },
  { km: 6400, text: 'the length of the Amazon' },
  { km: 6650, text: 'the length of the Nile' },
  { km: 7000, text: 'the length of the Andes. Seven uncharted answers end here' },
  { km: 8850, text: 'the length of the Ming Great Wall of China' },
  { km: 9289, text: 'the Trans-Siberian Railway, end to end' },
];

/** Overall ranks for a day's total. */
export const RANKS = [
  { min: 0, name: 'Day tripper', note: 'Plenty of map left to see.' },
  { min: 150, name: 'Weekend wanderer', note: 'You know the famous sights.' },
  { min: 280, name: 'Backpacker', note: 'Happy off the tourist trail.' },
  { min: 400, name: 'Explorer', note: 'You go where the guidebooks don’t.' },
  { min: 500, name: 'Pathfinder', note: 'Other people follow your trails.' },
  { min: 580, name: 'Cartographer', note: 'You draw the maps.' },
  { min: 650, name: 'Legend of the atlas', note: 'Here be you.' },
  { min: 800, name: 'Treasure hunter', note: 'You dig where the X is.' },
];

export function rankFor(total) {
  let r = RANKS[0];
  for (const rank of RANKS) if (total >= rank.min) r = rank;
  return r;
}

export const fmtKm = (km) => `${fmtNum(Math.round(km))} ${t('km')}`;
/** "+120 km", with the plus kept on the number's left in right-to-left text. */
export const fmtPlusKm = (km) => `${ltr(`+${fmtNum(Math.round(km))}`)} ${t('km')}`;
