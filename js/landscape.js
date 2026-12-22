// The land the hiker walks through, drawn side-on in layers that move at
// different speeds: sky, far mountains, two rows of hills with buildings and
// trees, the ground with its trail, and a blurred edge close to the viewer.
// Each region of the day's expedition (see REGIONS in tiers.js) has its own
// colours, plants, buildings and weather, and one blends into the next.

import { REGIONS } from './tiers.js';

const TAU = Math.PI * 2;
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (k) => {
  const x = clamp(k, 0, 1);
  return x * x * (3 - 2 * x);
};
export const hash = (n) => {
  let h = (n | 0) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};
/** A steady random number from 0 to 1 for a whole number and a salt. */
const rnd = (n, salt = 0) => hash(Math.imul(n, 7919) + salt * 104729) / 4294967296;

// ---------------------------------------------------------------- colours
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mixes = new Map();
/** Two #rrggbb colours mixed, `k` from 0 (all a) to 1 (all b). */
export function mix(a, b, k) {
  const q = Math.round(clamp(k, 0, 1) * 32);
  if (!q) return a;
  if (q === 32) return b;
  const id = a + b + q;
  let out = mixes.get(id);
  if (!out) {
    const x = rgb(a);
    const y = rgb(b);
    out = '#' + x.map((v, i) => Math.round(lerp(v, y[i], q / 32)).toString(16).padStart(2, '0')).join('');
    if (mixes.size > 6000) mixes.clear();
    mixes.set(id, out);
  }
  return out;
}
export const alpha = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`;

// ----------------------------------------------------------------- regions
// Same order as REGIONS. `high` and `jag` shape the far mountains, `amp` the
// ground, `stars` darkens the sky, `caps` is snow on the peaks.
export const LOOKS = [
  { sky0: '#8fcfe6', sky1: '#fdf0d2', sun: '#fff4c8', far: '#a9c8cf', mid: '#a3c48f', near: '#86b26c', grass: '#79a955', soil: '#b98f58', path: '#efd9a7', high: 0.42, jag: 0.2, amp: 8, mesa: 0, caps: 0, stars: 0, air: 'pollen',
    midList: ['house', 'tree', 'church', 'tree', 'house2', 'tree'], nearList: ['house', 'tree', 'house2', 'poplar', 'house3', 'tree'], side: ['lamp', 'flowers', 'fence', 'bush', 'mailbox', 'flowers', 'tree'] },
  { sky0: '#86cbe9', sky1: '#fbf2d3', sun: '#fff4c8', far: '#9fc3d0', mid: '#b3cd86', near: '#99bd62', grass: '#86b04e', soil: '#b28a52', path: '#ecd59d', high: 0.5, jag: 0.3, amp: 12, mesa: 0, caps: 0, stars: 0, air: 'pollen',
    midList: ['tree', 'poplar', 'house2', 'tree', 'poplar'], nearList: ['barn', 'tree', 'poplar', 'house', 'tree'], side: ['fence', 'flowers', 'bush', 'haybale', 'tree', 'well', 'flowers'] },
  { sky0: '#74c3ec', sky1: '#eef5d9', sun: '#fff6cf', far: '#93bccf', mid: '#a4c873', near: '#80b151', grass: '#6fa645', soil: '#a5834f', path: '#e9d199', high: 0.6, jag: 0.35, amp: 17, mesa: 0, caps: 0, stars: 0, air: 'leaf',
    midList: ['tree', 'windmill', 'poplar', 'tree', 'poplar'], nearList: ['windmill', 'tree', 'barn', 'tree', 'poplar'], side: ['sheep', 'flowers', 'haybale', 'fence', 'tree', 'flowers', 'sheep'] },
  { sky0: '#f3b26d', sky1: '#ffe9bd', sun: '#fff0b8', far: '#d59068', mid: '#d9945f', near: '#dba45f', grass: '#d8a658', soil: '#a9653a', path: '#f4d89d', high: 0.72, jag: 0.2, amp: 9, mesa: 1, caps: 0, stars: 0, air: 'dust',
    midList: ['mesa', 'cactus', 'mesa'], nearList: ['cactus', 'mesa', 'deadtree', 'cactus'], side: ['cactus', 'skull', 'boulder', 'deadtree', 'scrub', 'cactus', 'scrub'] },
  { sky0: '#6fb3b8', sky1: '#e6f0cd', sun: '#fbf6cf', far: '#6b9d9a', mid: '#447f69', near: '#336a50', grass: '#47814b', soil: '#64482f', path: '#cfae78', high: 0.8, jag: 0.65, amp: 21, mesa: 0, caps: 0, stars: 0, air: 'firefly',
    midList: ['pine', 'pine', 'pine', 'pine'], nearList: ['pine', 'pine', 'pine', 'tree'], side: ['fern', 'mushroom', 'pine', 'log', 'tent', 'fern', 'boulder', 'pine'] },
  { sky0: '#7fa5d3', sky1: '#f5e2d4', sun: '#fff2d2', far: '#8699ba', mid: '#6d8497', near: '#62806f', grass: '#7b9670', soil: '#6a6258', path: '#d0c2a0', high: 1.15, jag: 1, amp: 25, mesa: 0, caps: 0.55, stars: 0, air: 'mist',
    midList: ['pine', 'crag', 'pine'], nearList: ['crag', 'pine', 'cabin', 'pine'], side: ['boulder', 'flowers', 'pine', 'cairn', 'goat', 'boulder', 'fern'] },
  { sky0: '#92a6de', sky1: '#fbdfe0', sun: '#fff0ea', far: '#a9b7da', mid: '#ccd9ec', near: '#dfe8f4', grass: '#f2f6fb', soil: '#8fa4bf', path: '#d5e0ed', high: 1.25, jag: 1, amp: 22, mesa: 0, caps: 1, stars: 0.12, air: 'snow',
    midList: ['snowpine', 'snowcrag', 'snowpine'], nearList: ['snowpine', 'snowcrag', 'snowcabin', 'snowpine'], side: ['snowrock', 'snowpine', 'snowman', 'snowrock', 'snowpine', 'penguin'] },
  { sky0: '#e58a72', sky1: '#fde2ae', sun: '#fff1bd', far: '#b8788a', mid: '#4f95a8', near: '#3d8197', grass: '#2f7088', soil: '#1d4f66', path: '#7fc0c8', high: 0.36, jag: 0.6, amp: 4, mesa: 0, caps: 0, stars: 0.1, air: 'gull',
    midList: ['ship', 'iceberg', 'palmisle'], nearList: ['palmisle', 'iceberg', 'lighthouse'], side: ['whale', 'barrel', 'barrel'] },
  { sky0: '#3a3576', sky1: '#ee8f84', sun: '#ffd9b0', far: '#6a4a86', mid: '#47569b', near: '#394a90', grass: '#2d3e84', soil: '#1b2558', path: '#8f9be0', high: 0.42, jag: 0.8, amp: 4, mesa: 0, caps: 0, stars: 0.75, air: 'spark',
    midList: ['ship', 'skullrock', 'iceberg'], nearList: ['serpent', 'skullrock', 'iceberg'], side: ['barrel', 'whale', 'serpent'] },
  { sky0: '#17194a', sky1: '#8a559c', sun: '#ffe7b0', far: '#43306e', mid: '#2f3f80', near: '#293a78', grass: '#22336d', soil: '#121b44', path: '#e8c46a', high: 0.4, jag: 0.7, amp: 4, mesa: 0, caps: 0, stars: 1, air: 'spark',
    midList: ['palmisle', 'ship', 'goldisle'], nearList: ['goldisle', 'palmisle', 'skullrock'], side: ['barrel', 'whale', 'barrel'] },
];
const COLOR_KEYS = ['sky0', 'sky1', 'sun', 'far', 'mid', 'near', 'grass', 'soil', 'path'];
const NUMBER_KEYS = ['high', 'jag', 'amp', 'mesa', 'caps', 'stars'];
const BLEND = 95; // km either side of a border over which two regions mix
export const SEA_KM = REGIONS.find((r) => r.sea)?.km ?? Infinity;

const looks = new Map();
/** The colours and shapes at a distance, mixed across a region's border. */
export function lookAt(km) {
  let i = 0;
  while (i < REGIONS.length - 1 && km >= REGIONS[i + 1].km) i++;
  let a = i;
  let b = i;
  let w = 0;
  if (i < REGIONS.length - 1 && REGIONS[i + 1].km - km < BLEND) {
    b = i + 1;
    w = smooth((km - (REGIONS[i + 1].km - BLEND)) / (2 * BLEND));
  } else if (i > 0 && km - REGIONS[i].km < BLEND) {
    a = i - 1;
    w = smooth((km - (REGIONS[i].km - BLEND)) / (2 * BLEND));
  }
  const q = Math.round(w * 24);
  const id = a * 1000 + q;
  let out = looks.get(id);
  if (!out) {
    out = { a, b, w: q / 24, main: q > 12 ? b : a };
    for (const k of COLOR_KEYS) out[k] = mix(LOOKS[a][k], LOOKS[b][k], q / 24);
    for (const k of NUMBER_KEYS) out[k] = lerp(LOOKS[a][k], LOOKS[b][k], q / 24);
    looks.set(id, out);
  }
  return out;
}

// ----------------------------------------------------------------- sprites
// Drawn once each on their own small canvas. The origin is the middle of the
// foot, with y going up as negative. `f` fills (and outlines close things),
// `g` fills a shaded part, `s` draws a line.
const HOUSE = (wall, roof, roofShade, wide = 0) => ({
  w: 104 + wide, h: 96,
  d({ f, g, s, lit }) {
    const x = 34 + wide / 2;
    f(`M${x - 18} -66v-20h11v28z`, '#9c7a58');
    f(`M${-x} 0V-42H${x}V0z`, wall);
    g(`M${x - 16} 0V-42H${x}V0z`, 'rgba(90,60,30,.16)');
    f(`M${-x - 9} -40L${-x + 12} -74H${x - 12}L${x + 9} -40z`, roof);
    g(`M${x - 26} -40L${x - 40} -74H${x - 12}L${x + 9} -40z`, roofShade);
    s(`M${-x + 2} -52H${x - 2}M${-x + 7} -62H${x - 8}`, 'rgba(60,20,10,.22)', 1.4);
    f('M-8 0V-22a8 8 0 0 1 16 0V0z', '#7a5535');
    g('M4 -10a1.4 1.4 0 1 0 .1 0z', '#f1cf7a');
    for (const at of [-x + 7, x - 19]) {
      f(`M${at} -30h12v13h-12z`, lit);
      s(`M${at + 6} -30v13M${at} -23.5h12`, '#6d4d30', 1.3);
    }
  },
});
const PINE = (a, b, snow) => ({
  w: 62, h: 118,
  d({ f, g }) {
    f('M-4 0V-20H4V0z', '#6b4a2e');
    for (const [y, r, t] of [[-14, 28, 42], [-42, 23, 38], [-68, 17, 44]]) {
      f(`M0 ${y - t}L${r} ${y}Q${r * 0.5} ${y + 5} 0 ${y + 2}Q${-r * 0.5} ${y + 5} ${-r} ${y}z`, a);
      g(`M0 ${y - t}L${r} ${y}Q${r * 0.5} ${y + 5} 0 ${y + 2}Q${r * 0.24} ${y - t * 0.4} 0 ${y - t}z`, b);
      if (snow) g(`M0 ${y - t}L${r * 0.62} ${y - t * 0.38}Q${r * 0.36} ${y - t * 0.24} ${r * 0.16} ${y - t * 0.42}Q0 ${y - t * 0.2} ${-r * 0.2} ${y - t * 0.4}Q${-r * 0.4} ${y - t * 0.26} ${-r * 0.62} ${y - t * 0.38}z`, '#fbfdff');
    }
  },
});
const CRAG = (a, b, cap) => ({
  w: 176, h: 128,
  d({ f, g }) {
    f('M-86 0L-52 -56L-38 -48L-8 -122L16 -78L30 -90L84 0z', a);
    g('M-8 -122L16 -78L30 -90L84 0H20L2 -46z', b);
    g('M-52 -56L-38 -48L-34 -58L-20 0H-44z', b);
    if (cap) g(`M-8 -122L16 -78L${8} -70L0 -80L-8 -66L-17 -80L-24 -74L-25 -81z`, '#fbfdff');
  },
});
const CABIN = (snow) => ({
  w: 96, h: 80,
  d({ f, g, s, lit }) {
    f('M20 -46v-22h10v28z', '#8d8a86');
    f('M-34 0V-36H34V0z', '#8a5c36');
    s('M-34 -9H34M-34 -18H34M-34 -27H34', '#5f3c20', 1.6);
    f('M-44 -33L0 -66L44 -33L36 -31L0 -57L-36 -31z', snow ? '#fbfdff' : '#5d4632');
    f('M-6 0V-21H8V0z', '#5b3a20');
    f('M15 -25h12v11H15z', lit);
    f('M-27 -25h12v11h-12z', lit);
    if (snow) g('M-44 -33L0 -66L44 -33L32 -34L20 -30L6 -40L-8 -34L-22 -38z', '#ffffff');
  },
});
const ISLE = (gold) => ({
  w: 132, h: 104,
  d({ f, g, s }) {
    f('M-58 4Q-44 -20 -8 -22Q36 -24 58 4z', '#eed59a');
    g('M6 -22Q36 -24 58 4H18Q24 -10 6 -22z', '#d5b472');
    s('M-10 -20Q-6 -52 12 -76', '#7a5535', 7);
    s('M-10 -20Q-6 -52 12 -76', '#a0764a', 4);
    for (const d of ['Q34 -96 50 -72', 'Q40 -86 46 -54', 'Q-6 -102 -26 -80', 'Q-14 -90 -22 -60', 'Q14 -104 28 -98']) s(`M12 -78${d}`, '#2f7d4e', 7);
    for (const d of ['Q34 -96 50 -72', 'Q-6 -102 -26 -80', 'Q14 -104 28 -98']) s(`M12 -79${d}`, '#58a866', 3);
    if (gold) {
      f('M8 -14Q20 -36 34 -20Q46 -30 52 -8Q30 -2 8 -14z', '#f3c94f');
      for (const [x, y] of [[20, -20], [30, -14], [40, -18], [27, -24]]) f(`M${x} ${y}a3.4 3.4 0 1 0 .1 0z`, '#ffe48a');
    }
  },
});

export const SPRITES = {
  house: HOUSE('#f6e6c6', '#cf5a37', 'rgba(110,30,10,.28)'),
  house2: HOUSE('#efe0d2', '#5c86a8', 'rgba(20,40,70,.28)', 10),
  house3: HOUSE('#f3d9a4', '#8c6fa0', 'rgba(50,20,70,.26)', -8),
  church: {
    w: 100, h: 142,
    d({ f, g, s, lit }) {
      f('M-10 0V-46H42V0z', '#f1e2c6');
      f('M-16 -44L16 -70L50 -44z', '#a9573d');
      f('M-34 0V-88H-6V0z', '#f7ebd3');
      g('M-14 0V-88H-6V0z', 'rgba(90,60,30,.16)');
      f('M-39 -86L-20 -128L-1 -86z', '#a9573d');
      g('M-20 -128L-1 -86H-12z', 'rgba(90,20,10,.28)');
      s('M-20 -128v-12M-24.5 -135.4h9', '#6d5a45', 2.4);
      f('M-20 -80a8 8 0 1 0 .1 0z', '#fffaf0');
      s('M-20 -72v-5.6M-20 -72h4', '#4a3826', 1.6);
      f('M-26 0V-18a6 6 0 0 1 12 0V0z', '#7a5535');
      for (const x of [6, 26]) f(`M${x} -12V-28a5 5 0 0 1 10 0V-12z`, lit);
    },
  },
  barn: {
    w: 122, h: 92,
    d({ f, g, s }) {
      f('M-46 0V-46L-34 -68L0 -84L34 -68L46 -46V0z', '#b8432c');
      g('M20 0V-75L34 -68L46 -46V0z', 'rgba(80,10,0,.24)');
      f('M-52 -44L-37 -70L0 -88L37 -70L52 -44L45 -42L33 -64L0 -80L-33 -64L-45 -42z', '#6d5a4c');
      f('M-17 0V-34H17V0z', '#f3e4c6');
      s('M-17 0L17 -34M17 0L-17 -34M-17 -34H17M0 -34V0', '#b8432c', 3);
      f('M-7 -48h14v12H-7z', '#4a3021');
    },
  },
  windmill: {
    w: 126, h: 160, hub: [0, -96], spin: 1,
    d({ f, g, s, lit }) {
      f('M-24 0L-14 -92H14L24 0z', '#f3e6cd');
      g('M6 0L4 -92H14L24 0z', 'rgba(90,60,30,.18)');
      f('M-18 -90Q-14 -114 0 -114Q14 -114 18 -90z', '#a9573d');
      f('M-7 0V-18a7 7 0 0 1 14 0V0z', '#7a5535');
      f('M-5 -58h10v11H-5z', lit);
      s('M-21.6 -22H21.6', 'rgba(90,60,30,.3)', 1.6);
    },
  },
  tree: {
    w: 84, h: 106,
    d({ f, g, s }) {
      f('M-5 0Q-3 -16 -4 -34H5Q4 -14 7 0z', '#7d5836');
      f('M-34 -54C-40 -70 -26 -82 -16 -82C-12 -96 10 -100 18 -86C32 -88 42 -72 34 -58C38 -42 22 -32 10 -36C0 -28 -14 -28 -20 -36C-32 -34 -40 -44 -34 -54z', '#68a04c');
      g('M18 -86C32 -88 42 -72 34 -58C38 -42 22 -32 10 -36C2 -29 -8 -28 -14 -31C12 -36 26 -60 18 -86z', '#4f8339');
      s('M-26 -62Q-24 -74 -12 -75M-4 -84Q4 -92 12 -86', '#9ccb74', 3);
    },
  },
  poplar: {
    w: 40, h: 112,
    d({ f, g, s }) {
      f('M-3 0V-22H4V0z', '#7d5836');
      f('M0 -108C14 -92 18 -56 14 -32C10 -16 -10 -16 -14 -32C-18 -56 -12 -92 0 -108z', '#5e9650');
      g('M0 -108C14 -92 18 -56 14 -32C11 -21 2 -18 -5 -21C10 -40 10 -80 0 -108z', '#477a3e');
      s('M-7 -46Q-8 -68 -3 -84', '#8cc070', 2.6);
    },
  },
  pine: PINE('#3f7c5a', '#2f6347', false),
  snowpine: PINE('#4d8272', '#3a6a60', true),
  bush: {
    w: 62, h: 34,
    d({ f, g }) {
      f('M-28 0C-34 -14 -22 -24 -13 -21C-9 -32 10 -32 14 -21C26 -24 32 -10 27 0z', '#6fa353');
      g('M14 -21C26 -24 32 -10 27 0H2C16 -4 18 -14 14 -21z', '#55863e');
      for (const [x, y] of [[-14, -10], [-2, -18], [8, -9], [18, -13]]) f(`M${x} ${y}a2.6 2.6 0 1 0 .1 0z`, '#d9483b');
    },
  },
  flowers: {
    w: 62, h: 34,
    d({ g, s }) {
      for (const [x, y, c] of [[-24, -17, '#fff3d6'], [-13, -25, '#f2736a'], [-1, -18, '#fbcf4e'], [11, -27, '#fff3d6'], [22, -19, '#f2736a']]) {
        s(`M${x * 0.86} 0Q${x} ${y / 2} ${x} ${y}`, '#4f8a3a', 2.4);
        g(`M${x * 0.9} -5Q${x + 7} -12 ${x + 9} -7Q${x + 4} -4 ${x * 0.9} -5Z`, '#69a34a');
        for (let i = 0; i < 5; i++) {
          const a = (Math.PI * 2 * i) / 5 - 1.57;
          const px = x + Math.cos(a) * 4;
          const py = y + Math.sin(a) * 4;
          g(`M${px - 3.4} ${py}a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0 -6.8 0Z`, c);
        }
        g(`M${x - 2.4} ${y}a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0Z`, c === '#fbcf4e' ? '#c9702c' : '#f0a92e');
      }
    },
  },
  fence: {
    w: 88, h: 36,
    d({ f }) {
      f('M-40 -24H40V-18H-40z', '#c9a06a');
      f('M-40 -12H40V-6H-40z', '#c9a06a');
      for (const x of [-34, -12, 10, 32]) f(`M${x - 3.5} 2V-28L${x} -33L${x + 3.5} -28V2z`, '#ddb780');
    },
  },
  lamp: {
    w: 30, h: 92,
    d({ f, s, lit }) {
      s('M0 0V-64', '#33363c', 5);
      f('M-7 0Q-5 -7 0 -8Q5 -7 7 0z', '#44484f');
      f('M-6 -64H6L9 -80H-9z', lit);
      f('M-11 -79L0 -89L11 -79z', '#33363c');
    },
  },
  mailbox: {
    w: 32, h: 46,
    d({ f }) {
      f('M-3 0V-28H3V0z', '#8a6338');
      f('M-13 -26V-36Q-13 -43 -5 -43H7Q13 -43 13 -36V-26z', '#c9432f');
      f('M10 -34V-44H16V-39H12.6V-34z', '#f0b23a');
    },
  },
  well: {
    w: 52, h: 62,
    d({ f, s }) {
      s('M-15 -20V-46M15 -20V-46', '#7a5535', 4);
      f('M-24 -42L0 -58L24 -42z', '#a9573d');
      f('M-19 0V-20H19V0z', '#b7ada0');
      s('M-19 -10H19M-8 -20v10M6 -20v10M-2 -10V0M12 -10V0', '#857b6e', 1.4);
      s('M0 -46v18', '#7a5535', 1.6);
    },
  },
  haybale: {
    w: 48, h: 40,
    d({ f, s }) {
      f('M0 -36a18 18 0 1 0 .1 0z', '#e6c25f');
      s('M0 -29a11 11 0 1 0 6 2M0 -22a4 4 0 1 0 3 1', '#b88f35', 2);
      s('M-20 0l-3 -4M20 0l4 -4', '#e6c25f', 2);
    },
  },
  sheep: {
    w: 50, h: 38,
    d({ f }) {
      for (const x of [-10, -3, 7, 13]) f(`M${x - 1.8} 0V-12H${x + 1.8}V0z`, '#4a4038');
      f('M-18 -14C-24 -20 -18 -28 -12 -27C-8 -34 4 -34 7 -29C15 -32 22 -24 18 -17C18 -8 8 -7 2 -9C-4 -6 -14 -6 -18 -14z', '#fbf6ea');
      f('M-16 -22C-24 -24 -26 -16 -22 -12C-18 -10 -14 -13 -13 -18z', '#4a4038');
      f('M-20 -18.6a1.1 1.1 0 1 0 .1 0z', '#ffffff');
    },
  },
  cactus: {
    w: 56, h: 88,
    d({ f, g, s }) {
      f('M-8 0V-72a8 8 0 0 1 16 0V0z', '#6c9c58');
      f('M-8 -30H-14Q-24 -30 -24 -40V-52a5 5 0 0 1 10 0V-42Q-14 -40 -8 -40z', '#6c9c58');
      f('M8 -38H14Q24 -38 24 -48V-62a5 5 0 0 0 -10 0V-50Q14 -48 8 -48z', '#6c9c58');
      g('M2 0V-79Q8 -78 8 -72V0z', '#4f7c40');
      s('M-3 -8V-68M3 -8V-68', '#a8c98d', 1.2);
      f('M0 -84a4 4 0 1 0 .1 0z', '#e2607a');
    },
  },
  scrub: { w: 44, h: 22, d({ s }) { s('M0 0Q-4 -10 -16 -14M0 0Q-2 -12 -6 -18M0 0Q3 -12 8 -18M0 0Q6 -8 17 -12M0 0V-19', '#9a7b3e', 2.2); } },
  deadtree: { w: 66, h: 84, d({ s }) { s('M0 0Q-3 -26 2 -46', '#6b4a36', 8); s('M1 -36Q-12 -48 -22 -62M2 -46Q10 -58 22 -68M2 -44Q0 -60 -4 -76M-12 -50L-24 -48M12 -58L20 -54', '#6b4a36', 4); } },
  skull: {
    w: 48, h: 28,
    d({ f }) {
      f('M-13 -14Q-24 -14 -23 -25Q-16 -18 -9 -19z', '#e9dcc0');
      f('M13 -14Q24 -14 23 -25Q16 -18 9 -19z', '#e9dcc0');
      f('M-12 -18Q0 -25 12 -18Q10 -8 5 -5V0H-5V-5Q-10 -8 -12 -18z', '#f6ecd6');
      f('M-5 -15a2.6 2.6 0 1 0 .1 0zM5 -15a2.6 2.6 0 1 0 .1 0z', '#4a3826');
    },
  },
  boulder: { w: 60, h: 36, d({ f, g, s }) { f('M-26 0L-22 -16L-8 -28L8 -27L22 -15L27 0z', '#a69c8b'); g('M8 -27L22 -15L27 0H4L12 -14z', '#857b6b'); s('M-14 -14L-6 -21', '#d8d0c1', 2.4); } },
  snowrock: { w: 60, h: 36, d({ f, g }) { f('M-26 0L-22 -16L-8 -28L8 -27L22 -15L27 0z', '#93a1b5'); g('M8 -27L22 -15L27 0H4L12 -14z', '#7888a0'); g('M-23 -14L-8 -28L8 -27L20 -16Q12 -12 6 -18Q0 -10 -7 -17Q-14 -9 -23 -14z', '#ffffff'); } },
  mesa: { w: 190, h: 104, d({ f, g }) { f('M-90 0L-66 -46H-58L-50 -90H42L50 -52H60L88 0z', '#cc7a4c'); g('M14 0L8 -90H42L50 -52H60L88 0z', '#ab5c37'); g('M-54 -68H47L49 -58H-56zM-62 -34H66L70 -26H-66z', 'rgba(255,226,170,.28)'); } },
  crag: CRAG('#93a0a8', '#74828c', true),
  snowcrag: CRAG('#b9c6dc', '#98a9c6', true),
  cabin: CABIN(false),
  snowcabin: CABIN(true),
  fern: { w: 50, h: 28, d({ s }) { s('M0 0Q-8 -16 -22 -13M0 0Q-4 -20 -13 -24M0 0Q0 -16 3 -25M0 0Q7 -18 17 -20M0 0Q10 -12 22 -10', '#5a9a58', 4); } },
  mushroom: {
    w: 34, h: 30,
    d({ f }) {
      f('M-4 0Q-3 -8 -4 -14H4Q3 -8 5 0z', '#f6ecd6');
      f('M-14 -12Q-13 -27 0 -27Q13 -27 14 -12Q0 -8 -14 -12z', '#cf4a33');
      f('M-6 -20a2.4 2.4 0 1 0 .1 0zM4 -24a2 2 0 1 0 .1 0zM7 -17a2 2 0 1 0 .1 0z', '#fffaf0');
    },
  },
  log: { w: 74, h: 26, d({ f, s }) { f('M-28 -20H26V-2H-28z', '#7d5836'); f('M27 -21a7.4 10 0 1 0 .1 0z', '#dcb784'); s('M27 -16a4 5.4 0 1 0 .1 0zM-20 -14H8M-24 -8H14', '#5d3e24', 1.5); } },
  tent: { w: 86, h: 60, d({ f, g, s }) { f('M-38 0L-6 -52H8L38 0z', '#e08a3c'); g('M8 -52L38 0H12z', '#b96526'); f('M-20 0L-1 -44L12 0z', '#4a3021'); s('M-6 -52L-2 -57M8 -52L3 -57M-38 0L-42 3M38 0L42 3', '#4a3021', 2.4); } },
  cairn: { w: 40, h: 42, d({ f }) { f('M-16 0Q-18 -11 0 -11Q18 -11 16 0z', '#8f8676'); f('M-12 -10Q-13 -20 0 -20Q13 -20 12 -10z', '#a59b8a'); f('M-8 -19Q-9 -28 0 -28Q9 -28 8 -19z', '#8f8676'); f('M-5 -27Q-5 -35 1 -35Q6 -34 5 -27z', '#b5ab9a'); } },
  goat: {
    w: 50, h: 46,
    d({ f, s }) {
      for (const x of [-12, -6, 6, 12]) f(`M${x - 1.6} 0V-14H${x + 1.6}V0z`, '#d8d0c1');
      f('M-16 -13Q-18 -26 -4 -26H10Q18 -25 16 -13Q0 -9 -16 -13z', '#f4efe4');
      f('M-15 -20L-20 -36L-11 -34L-8 -24z', '#f4efe4');
      f('M-26 -30L-17 -38L-11 -34L-17 -27z', '#f4efe4');
      s('M-15 -37Q-12 -45 -4 -43M-18 -27l-2 5', '#6b5a45', 2.2);
    },
  },
  snowman: {
    w: 46, h: 66,
    d({ f, s }) {
      f('M0 -28a15 14.6 0 1 0 .1 0z', '#ffffff');
      f('M0 -46a10.6 10.4 0 1 0 .1 0z', '#ffffff');
      s('M-10 -34L-22 -42M10 -34L22 -44', '#6b4a36', 2.4);
      f('M-9 -44H9V-48H-9z', '#33363c');
      f('M-6 -47V-60H6V-47z', '#33363c');
      f('M0 -39L10 -36L0 -34z', '#ee8a34');
      f('M-3 -42a1.4 1.4 0 1 0 .1 0zM4 -42a1.4 1.4 0 1 0 .1 0zM0 -22a1.5 1.5 0 1 0 .1 0zM0 -15a1.5 1.5 0 1 0 .1 0z', '#33363c');
    },
  },
  penguin: { w: 30, h: 42, d({ f }) { f('M-6 0H-1V-4H-6zM2 0H7V-4H2z', '#ee8a34'); f('M-12 -4Q-14 -36 0 -38Q14 -36 12 -4Q0 0 -12 -4z', '#2f3946'); f('M-7 -5Q-10 -26 -2 -28Q7 -26 7 -5Q0 -2 -7 -5z', '#ffffff'); f('M-10 -30L-16 -27L-9 -26z', '#ee8a34'); f('M-5 -32a1.3 1.3 0 1 0 .1 0z', '#ffffff'); } },
  iceberg: { w: 120, h: 72, d({ f, g }) { f('M-54 4L-38 -30L-22 -26L-4 -64L18 -38L30 -44L54 4z', '#e9f3fb'); g('M-4 -64L18 -38L30 -44L54 4H16L4 -30z', '#bcd3e8'); g('M-38 -30L-22 -26L-14 4H-30z', '#d0e2f1'); } },
  palmisle: ISLE(false),
  goldisle: ISLE(true),
  lighthouse: { w: 96, h: 138, d({ f, g, s, lit }) { f('M-42 4Q-30 -16 0 -18Q32 -16 42 4z', '#8f8676'); f('M-15 -14L-10 -96H10L15 -14z', '#fffaf0'); g('M-13.6 -36L-12.4 -56H12.4L13.6 -36zM-11.4 -72L-10.4 -88H10.4L11.4 -72z', '#cf4a33'); g('M4 -14L3 -96H10L15 -14z', 'rgba(60,40,30,.16)'); f('M-14 -95H14V-100H-14z', '#4a4038'); f('M-8 -100V-114H8V-100z', lit); f('M-11 -113L0 -126L11 -113z', '#cf4a33'); s('M0 -126v-7', '#4a4038', 2); } },
  ship: { w: 110, h: 104, d({ f, s, g }) { s('M-14 -20V-88M18 -20V-74', '#6b4a2e', 3.4); f('M-34 -78Q-20 -72 6 -78Q12 -58 6 -38Q-20 -32 -34 -38Q-26 -58 -34 -78z', '#fff6e2'); f('M6 -68Q18 -64 36 -68Q42 -52 36 -36Q18 -32 6 -36Q12 -52 6 -68z', '#f3e2c2'); g('M-34 -61Q-20 -55 9 -61V-54Q-20 -48 -32 -54z', '#cf4a33'); f('M-48 -26Q-30 -18 40 -22L52 -32Q50 0 28 4H-30Q-46 -4 -48 -26z', '#8a5c36'); s('M-44 -14Q0 -6 46 -14', '#e6c38a', 2); f('M-14 -88L4 -93L-14 -98z', '#cf4a33'); } },
  skullrock: { w: 104, h: 76, d({ f, g }) { f('M-46 4Q-52 -30 -32 -52Q-8 -72 18 -62Q46 -48 46 4z', '#8d86a6'); g('M18 -62Q46 -48 46 4H20Q34 -28 18 -62z', '#6f688c'); f('M-20 -44a9 10 0 1 0 .1 0zM14 -44a9 10 0 1 0 .1 0z', '#2b2547'); f('M-4 -24L-8 -12H2z', '#2b2547'); f('M-22 -8H18V4H-22z', '#2b2547'); g('M-16 -8h5v6h-5zM-6 -8h5v6h-5zM4 -8h5v6H4z', '#cfc9e0'); } },
  serpent: { w: 130, h: 82, d({ f, s, g }) { f('M-58 4Q-56 -26 -40 -26Q-24 -26 -22 4z', '#4f9a7c'); f('M-14 4Q-12 -34 8 -34Q26 -34 26 4z', '#4f9a7c'); f('M34 4Q30 -40 40 -58Q50 -76 64 -66L60 -56Q54 -58 52 -50Q46 -34 54 4z', '#4f9a7c'); f('M44 -66Q36 -58 26 -58Q28 -72 44 -76Q62 -78 62 -62z', '#4f9a7c'); g('M34 -66a2.4 2.4 0 1 0 .1 0z', '#ffe48a'); s('M-52 -18l4 -10M-40 -26V-36M-28 -18l-4 -10M0 -28l-3 -10M14 -29l2 -11M54 -72l6 -9M58 -58l9 -4', '#f0a63a', 3.4); } },
  dolphin: {
    w: 76, h: 34,
    d({ f, g, s }) {
      f('M-38 -8C-32 -12 -29 -12 -25 -14C-12 -27 8 -30 22 -21C28 -20 35 -17 38 -13C34 -11 28 -11 24 -12C12 -9 -8 -8 -23 -10C-27 -7 -29 -3 -34 -2C-32 -5 -34 -7 -38 -8Z', '#6f9fc4');
      f('M-2 -26C-4 -32 -8 -35 -13 -35C-11 -31 -11 -28 -11 -24Z', '#5c8bb1');
      g('M24 -13C12 -11 -4 -10 -14 -12C0 -13 14 -16 27 -17C31 -16 35 -15 37 -13.4C33 -12 28 -12 24 -13Z', '#e9f3f8');
      f('M8 -13C6 -8 2 -5 -3 -4C-1 -8 0 -11 1 -13Z', '#5c8bb1');
      s('M23 -19.4L23.2 -19.3', '#22303c', 3);
    },
  },
  whale: { w: 90, h: 58, d({ f, s, g }) { f('M-36 4Q-34 -30 0 -30Q24 -28 30 4z', '#5a7fa0'); g('M-34 -4Q-20 4 6 4H-36z', '#cfe0ea'); f('M-24 -14a2 2 0 1 0 .1 0z', '#22303c'); s('M-8 -31Q-8 -42 -16 -46M-8 -31Q-8 -42 0 -46', '#d8f0f5', 3); f('M40 4Q38 -10 28 -16Q40 -20 44 -10Q50 -18 58 -14Q50 -6 48 4z', '#5a7fa0'); } },
  barrel: { w: 34, h: 26, d({ f, s }) { f('M-12 4Q-16 -10 -10 -20H10Q16 -10 12 4z', '#9a6d3d'); s('M-13.6 -4H13.6M-13 -14H13', '#5d5a58', 2.4); } },
};

const paths = new Map();
const pathOf = (d) => {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
};

/**
 * The land for one walk. `kmAt(x)` gives the distance at a point along the
 * trail, in pixels from the start, and `seaX` where the land ends.
 */
export function makeLandscape({ W, H, u, dpr, kmAt, seaX, night, seed = 1, keepClear = () => false }) {
  const base = H * 0.785; // the height of the trail
  const seaY = base + 9 * u;
  // How far past the frame everything is painted, since the camera moves up and
  // down and pulls back (to 80%) when a small screen has a wide sign to fit in.
  const spare = W < 440 ? W * 0.125 : 0;
  const foot = H + 100;
  const outset = (start, step) => start - step * Math.ceil(spare / step);
  const ink = '#3b2a1c';
  const dusk = '#101a3a';
  /** Colours at night: closer things keep more of their own colour. */
  const tone = (c, near = 0) => (night && c[0] === '#' ? mix(c, dusk, 0.66 - near * 0.24) : c);
  const cache = new Map();
  // Each walk shuffles where things stand.
  const shift = hash(seed) % 4096;
  const at = (i, salt) => rnd(i + shift, salt);

  const noiseAt = (x, salt) => {
    const i = Math.floor(x);
    return lerp(rnd(i, salt), rnd(i + 1, salt), smooth(x - i));
  };

  function sprite(type, size, layer, haze, k) {
    const id = `${type}|${layer}|${haze}|${size.toFixed(2)}`;
    let c = cache.get(id);
    if (c) return c;
    const def = SPRITES[type] || SPRITES.tree;
    const pad = 5;
    const S = size * dpr;
    c = document.createElement('canvas');
    c.width = Math.ceil((def.w + pad * 2) * S);
    c.height = Math.ceil((def.h + pad * 2 + 6) * S);
    const x = c.getContext('2d');
    x.scale(S, S);
    x.translate(def.w / 2 + pad, def.h + pad);
    x.lineJoin = 'round';
    x.lineCap = 'round';
    const near = layer === 'side' ? 1 : layer === 'near' ? 0.4 : 0;
    const tint = (col) => tone(col, near);
    const line = tint(ink);
    def.d({
      lit: night ? '#ffd873' : '#a9d3de',
      f(d, col) {
        x.fillStyle = col === '#ffd873' ? col : tint(col);
        x.fill(pathOf(d));
        if (near === 1) {
          x.strokeStyle = line;
          x.lineWidth = 1.9;
          x.stroke(pathOf(d));
        }
      },
      g(d, col) {
        x.fillStyle = tint(col);
        x.fill(pathOf(d));
      },
      s(d, col, w) {
        if (near === 1 && w > 3.6) {
          x.strokeStyle = line;
          x.lineWidth = w + 3;
          x.stroke(pathOf(d));
        }
        x.strokeStyle = tint(col);
        x.lineWidth = w;
        x.stroke(pathOf(d));
      },
    });
    // Air between us and far things: a wash of the hill's own colour.
    if (k > 0) {
      x.globalCompositeOperation = 'source-atop';
      x.globalAlpha = k;
      x.fillStyle = tone(haze, 0);
      x.fillRect(-def.w, -def.h - pad, def.w * 2, def.h + pad * 2 + 8);
    }
    const out = { img: c, w: (def.w + pad * 2) * size, h: (def.h + pad * 2 + 6) * size, ox: (def.w / 2 + pad) * size, oy: (def.h + pad) * size, def };
    cache.set(id, out);
    return out;
  }

  const shoreX = seaX - 34 * u; // where the land meets the water
  /** Height of the trail at `x`, as a y on the stage. Past the shore it's the sea bed. */
  function groundY(x) {
    if (x > shoreX) return seaY - 3 * u + 0.15 * u * ((x - shoreX) / u) ** 1.5;
    const look = lookAt(kmAt(x));
    const wave = 0.62 * Math.sin(x / (205 * u) + seed) + 0.38 * Math.sin(x / (93 * u) + seed * 2.3);
    return lerp(base - look.amp * u * wave, seaY - 3 * u, smooth((x - (shoreX - 170 * u)) / (170 * u)));
  }
  const waterY = (x, t) => seaY + Math.sin(x / (30 * u) + t * 1.9) * 2.6 * u + Math.sin(x / (13 * u) - t * 2.7) * 1.2 * u;

  // ------------------------------------------------------------------- sky
  const starList = Array.from({ length: 70 }, (_, i) => ({ x: rnd(i, 51), y: Math.pow(rnd(i, 52), 1.3) * 0.62, r: 0.5 + rnd(i, 53) * 1.1, p: rnd(i, 54) * 6 }));

  function cloud(kind, tint) {
    const id = `cloud${kind}${tint}`;
    let c = cache.get(id);
    if (c) return c;
    const S = u * dpr;
    c = document.createElement('canvas');
    c.width = Math.ceil(170 * S);
    c.height = Math.ceil(64 * S);
    const x = c.getContext('2d');
    x.scale(S, S);
    const puffs = [
      [[36, 40, 20], [62, 28, 24], [92, 32, 22], [118, 42, 18], [76, 44, 22]],
      [[40, 42, 16], [64, 34, 20], [90, 42, 16]],
      [[30, 44, 14], [54, 34, 20], [84, 26, 24], [114, 36, 20], [138, 46, 13], [80, 46, 18]],
    ][kind];
    x.fillStyle = tint;
    x.beginPath();
    for (const [a, b, r] of puffs) {
      x.moveTo(a + r, b);
      x.arc(a, b, r, 0, TAU);
    }
    x.fill();
    x.globalCompositeOperation = 'destination-out';
    x.fillRect(0, 50, 170, 20);
    x.globalCompositeOperation = 'source-atop';
    const g = x.createLinearGradient(0, 10, 0, 52);
    g.addColorStop(0, 'rgba(255,255,255,.5)');
    g.addColorStop(1, 'rgba(120,130,170,.18)');
    x.fillStyle = g;
    x.fillRect(0, 0, 170, 64);
    cache.set(id, c);
    return c;
  }

  const curtain = (color) => {
    let c = cache.get(color);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = 1;
    c.height = 64;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 64);
    for (const [k, a] of [[0, 0], [0.3, 0.12], [0.62, 0.42], [0.84, 1], [0.93, 0.55], [1, 0]]) g.addColorStop(k, `rgba(${color},${a})`);
    x.fillStyle = g;
    x.fillRect(0, 0, 1, 64);
    cache.set(color, c);
    return c;
  };
  /** The northern lights: hanging curtains, with rays that come and go. */
  function aurora(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const step = 5;
    ['90,255,190', '110,190,255', '200,120,255'].forEach((color, b) => {
      const img = curtain(color);
      for (let x = -step; x < W + step; x += step) {
        const k = x / u;
        const foot = H * (0.25 + b * 0.055) + (Math.sin(k / 92 + t * 0.22 + b * 1.9) * 24 + Math.sin(k / 37 - t * 0.34 + b) * 8) * u;
        const tall = (104 + 34 * Math.sin(k / 61 + t * 0.3 + b * 2.4)) * u;
        const rays = 0.55 + 0.25 * Math.sin(k / 11 + t * 0.9 + b * 3) + 0.2 * Math.sin(k / 4.7 - t * 1.3);
        ctx.globalAlpha = clamp(rays * (0.4 + 0.3 * Math.sin(k / 120 - t * 0.2 + b)), 0, 1) * (night ? 0.72 : 0.5);
        ctx.drawImage(img, x, foot - tall, step + 0.6, tall);
      }
    });
    ctx.restore();
  }

  function drawSky(ctx, v) {
    const { look, t, cam } = v;
    const dark = night ? 1 : look.stars;
    const g = ctx.createLinearGradient(0, 0, 0, base);
    g.addColorStop(0, night ? mix(look.sky0, '#070d26', 0.84) : look.sky0);
    g.addColorStop(0.62, night ? mix(mix(look.sky0, look.sky1, 0.6), '#15204a', 0.8) : mix(look.sky0, look.sky1, 0.72));
    g.addColorStop(1, night ? mix(look.sky1, '#2b3a6b', 0.72) : look.sky1);
    ctx.fillStyle = g;
    // Past the edges, so a shake or a hill never leaves an old frame showing.
    ctx.fillRect(-60 - spare, -200, W + 120 + spare * 2, H + 300);
    if (dark > 0.06) {
      ctx.fillStyle = '#fff8e4';
      for (const s of starList) {
        ctx.globalAlpha = dark * (0.45 + 0.5 * Math.sin(t * 1.6 + s.p) ** 2);
        ctx.beginPath();
        ctx.arc(((s.x * W * 1.15 - cam * 0.012) % (W * 1.15) + W * 1.15) % (W * 1.15), s.y * H, s.r * u, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const north = (look.main === 6 && night) || look.main >= 8 ? 1 : 0;
      if (north) aurora(ctx, t);
    }
    // Sun by day, moon by night.
    const sx = W * 0.74 - cam * 0.014;
    const sy = H * lerp(0.36, 0.42, look.stars);
    const r = (night ? 19 : 25) * u;
    const halo = ctx.createRadialGradient(sx, sy, r * 0.6, sx, sy, r * 7);
    for (const [k, a] of [[0, 0.8], [0.12, 0.52], [0.28, 0.28], [0.5, 0.11], [0.75, 0.03], [1, 0]]) halo.addColorStop(k, alpha(night ? '#dfe8ff' : look.sun, a * (night ? 0.55 : 1)));
    ctx.fillStyle = halo;
    ctx.fillRect(sx - r * 7, sy - r * 7, r * 14, r * 14);
    ctx.fillStyle = night ? '#f3f1e2' : mix(look.sun, '#ffffff', 0.35);
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, TAU);
    ctx.fill();
    if (night) {
      ctx.fillStyle = 'rgba(150,160,190,.35)';
      for (const [a, b, c] of [[-0.3, -0.2, 0.22], [0.3, 0.3, 0.16], [0.1, -0.5, 0.12]]) {
        ctx.beginPath();
        ctx.arc(sx + a * r, sy + b * r, c * r, 0, TAU);
        ctx.fill();
      }
    }
    // Clouds drift on their own and with the camera.
    const tint = night ? '#3a4a78' : mix(look.sky1, '#ffffff', 0.55);
    const span = W + 240 * u;
    for (let i = 0; i < 5; i++) {
      const p = 0.03 + rnd(i, 61) * 0.05;
      const x = ((rnd(i, 62) * span - cam * p + t * (3 + i) * u) % span + span) % span - 180 * u;
      const y = H * (0.05 + rnd(i, 63) * 0.36);
      const s = 0.55 + rnd(i, 64) * 0.6;
      ctx.globalAlpha = night ? 0.4 : 0.82;
      ctx.drawImage(cloud(i % 3, tint), x, y, 170 * u * s, 64 * u * s);
    }
    ctx.globalAlpha = 1;
  }

  // ----------------------------------------------------------- the distance
  function ridge(X, look) {
    const a = noiseAt(X / (170 * u), 11);
    const b = noiseAt(X / (63 * u), 12);
    const sharp = (1 - Math.abs(2 * a - 1)) * 0.72 + (1 - Math.abs(2 * b - 1)) * 0.28;
    const soft = noiseAt(X / (210 * u), 13) * 0.8 + b * 0.2;
    let h = lerp(soft, sharp, look.jag);
    if (look.mesa > 0) {
      const m = noiseAt(X / (120 * u), 14);
      h = lerp(h, 0.18 + 0.62 * smooth((m - 0.42) / 0.09) + 0.2 * smooth((m - 0.66) / 0.05), look.mesa);
    }
    return h * look.high * 128 * u;
  }

  function drawFar(ctx, v) {
    const { look, cam } = v;
    const off = cam * 0.1 + shift * u;
    const y0 = base - 34 * u;
    const step = Math.max(5, 7 * u);
    const pts = [];
    for (let x = outset(-step, step); x <= W + step * 2 + spare; x += step) pts.push([x, y0 - ridge(x + off, look)]);
    const trace = (dx = 0, dy = 0) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0] - 20 + dx, foot);
      for (const [x, y] of pts) ctx.lineTo(x + dx, y + dy);
      ctx.lineTo(W + 40 + spare + dx, foot);
      ctx.closePath();
    };
    const col = night ? mix(look.far, '#1b2750', 0.74) : look.far;
    const g = ctx.createLinearGradient(0, y0 - look.high * 120 * u, 0, y0 + 10 * u);
    g.addColorStop(0, col);
    g.addColorStop(1, mix(col, night ? '#2b3a6b' : look.sky1, 0.55));
    trace();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    trace();
    ctx.clip();
    // The side away from the sun.
    trace(-15 * u, 12 * u);
    ctx.fillStyle = alpha(night ? '#0d1430' : mix(col, '#2b3550', 0.4), 0.2 + look.jag * 0.12);
    ctx.fill('nonzero');
    if (look.caps > 0.05) {
      ctx.beginPath();
      const line = y0 - look.high * 128 * u * lerp(0.95, 0.4, look.caps);
      pts.forEach(([x], i) => (i ? ctx.lineTo(x, 0) : ctx.moveTo(x, 0)));
      for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], line + (rnd(Math.round((pts[i][0] + off) / step), 71) - 0.5) * 20 * u);
      ctx.fillStyle = night ? 'rgba(190,205,240,.5)' : 'rgba(255,255,255,.86)';
      ctx.fill();
    }
    ctx.restore();
  }

  /** A row of rolling hills with things standing on it. */
  function drawHills(ctx, v, layer) {
    const near = layer === 'near';
    const p = near ? 0.56 : 0.26;
    const { look, cam, land, t } = v;
    const off = cam * p;
    const salt = near ? 21 : 31;
    const lift = (near ? 13 : 32) * u;
    const size = (near ? 24 : 34) * u;
    const top = (X) => {
      const n = noiseAt(X / ((near ? 150 : 190) * u) + shift, salt) * 0.75 + noiseAt(X / (58 * u) + shift, salt + 1) * 0.25;
      return lerp(seaY - (near ? 7 : 17) * u, base - lift - n * size, land);
    };
    const col = night ? mix(look[layer], '#14204a', near ? 0.66 : 0.7) : mix(look[layer], look.sky1, near ? 0.06 : 0.22);
    ctx.beginPath();
    ctx.moveTo(-20 - spare, foot);
    for (let x = outset(-10, 10); x <= W + 20 + spare; x += 10) ctx.lineTo(x, top(x + off));
    ctx.lineTo(W + 30 + spare, foot);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, base - lift - size, 0, base + 30 * u);
    g.addColorStop(0, col);
    g.addColorStop(1, mix(col, night ? '#1b2750' : look.sky1, 0.3));
    ctx.fillStyle = g;
    ctx.fill();
    // What stands there comes from the region that spot belongs to.
    const gap = (near ? 104 : 58) * u;
    ctx.globalAlpha = clamp(Math.abs(land - 0.5) * 4, 0, 1);
    const from = Math.floor((off - 110 * u) / gap);
    const to = Math.ceil((off + W + 110 * u) / gap);
    for (let i = from; i <= to; i++) {
      const X = (i + 0.18 + at(i, salt + 2) * 0.64) * gap;
      const x = X - off;
      const km = kmAt((X - W * 0.4) / p + W * 0.38);
      const l = lookAt(km);
      const list = LOOKS[l.main][near ? 'nearList' : 'midList'];
      const sea = !!REGIONS[l.main].sea;
      if (sea !== land < 0.5) continue;
      if (at(i, salt + 5) < (sea ? 0.45 : 0.1)) continue;
      const type = list[hash((i + shift) * 31 + salt) % list.length];
      const s = (near ? 0.62 : 0.3) * u * (0.82 + at(i, salt + 3) * 0.36);
      const im = sprite(type, Math.round(s * 40) / 40, layer, LOOKS[l.main][layer], near ? 0.16 : 0.42);
      const y = top(X) + (sea ? Math.sin(t * 1.3 + i) * 1.6 * u + 2 * u : 4 * u);
      ctx.drawImage(im.img, x - im.ox, y - im.oy, im.w, im.h);
      if (im.def.spin) sails(ctx, x + im.def.hub[0] * s, y + im.def.hub[1] * s, s, t * 0.8 + i, near ? 0.16 : 0.42, LOOKS[l.main][layer]);
    }
    ctx.globalAlpha = 1;
  }

  function sails(ctx, x, y, s, a, haze, col) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.rotate(a);
    const cloth = mix(tone('#fff6e2', 0.4), tone(col), haze);
    const wood = mix(tone('#7a5535', 0.4), tone(col), haze);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = cloth;
      ctx.fillRect(1, -56, 13, 46);
      ctx.strokeStyle = wood;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -58);
      ctx.moveTo(1, -40);
      ctx.lineTo(14, -40);
      ctx.moveTo(1, -25);
      ctx.lineTo(14, -25);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 4.4, 0, TAU);
    ctx.fillStyle = wood;
    ctx.fill();
    ctx.restore();
  }

  // ------------------------------------------------------------- the ground
  /** Things right beside the trail, behind the hiker. */
  function drawSide(ctx, v) {
    const { cam, t } = v;
    const gap = 86 * u;
    for (let i = Math.floor((cam - 90 * u) / gap); i <= Math.ceil((cam + W + 90 * u) / gap); i++) {
      const X = (i + 0.15 + at(i, 81) * 0.7) * gap;
      const l = lookAt(kmAt(X));
      const sea = X > seaX - 90 * u;
      if (sea && (X < seaX + 150 * u || at(i, 82) < 0.55)) continue;
      const list = LOOKS[sea ? Math.max(7, l.main) : Math.min(6, l.main)].side;
      const type = list[hash((i + shift) * 17 + 5) % list.length];
      const def = SPRITES[type];
      if (keepClear(X, (def.w / 2) * u)) continue;
      const big = def.h > 80;
      const s = (big ? 1.12 : 0.92) * u * (0.9 + at(i, 83) * 0.24);
      const im = sprite(type, Math.round(s * 40) / 40, 'side', '#ffffff', 0);
      const y = sea ? waterY(X, t) + Math.sin(t * 1.1 + i) * 2 * u : groundY(X) - 6 * u;
      ctx.save();
      ctx.translate(X - cam, y);
      if (sea) ctx.rotate(Math.sin(t * 1.4 + i) * 0.05);
      else if (type === 'sheep' || type === 'goat' || type === 'penguin') ctx.translate(0, -Math.abs(Math.sin(t * 3 + i)) * 1.6 * u);
      if (at(i, 84) > 0.5 && type !== 'mailbox') ctx.scale(-1, 1);
      ctx.drawImage(im.img, -im.ox, -im.oy, im.w, im.h);
      ctx.restore();
    }
  }

  /** Dolphins that leap alongside the boat. */
  function drawDolphins(ctx, v) {
    const { cam, t } = v;
    const gap = 300 * u;
    for (let i = Math.floor((cam - 90 * u) / gap); i <= Math.ceil((cam + W + 90 * u) / gap); i++) {
      const X = (i + 0.2 + at(i, 86) * 0.6) * gap;
      const k = ((t * 0.52 + at(i, 87)) % 1) / 0.46;
      if (X < seaX + 190 * u || k > 1) continue;
      const im = sprite('dolphin', u, 'side', '#ffffff', 0);
      const up = Math.sin(k * Math.PI);
      ctx.save();
      ctx.translate(X - cam + (k - 0.5) * 118 * u, seaY + (20 - up * 62) * u);
      ctx.rotate(Math.atan2(-Math.cos(k * Math.PI) * 62 * Math.PI, 118) * 0.86);
      ctx.drawImage(im.img, -im.ox, -im.oy + im.def.h * 0.5 * u, im.w, im.h);
      ctx.restore();
      // Rings where it left the water and where it goes back in.
      ctx.strokeStyle = alpha(night ? '#9fb6e8' : '#ffffff', 0.75 * (1 - up));
      ctx.lineWidth = 1.8 * u;
      ctx.beginPath();
      ctx.ellipse(X - cam + (k < 0.5 ? -58 : 58) * u, seaY + 3 * u, (8 + 16 * up) * u, (2 + 2 * up) * u, 0, 0, TAU);
      ctx.stroke();
    }
  }

  function drawGround(ctx, v) {
    const { cam } = v;
    const step = 9;
    const left = outset(-20, step);
    const right = Math.min(W + 20 + spare, seaX + 90 * u - cam);
    if (right <= left) return;
    const ys = [];
    for (let x = left; x <= right + step; x += step) ys.push([x, groundY(x + cam)]);
    const across = (key, near, k = 0, to = '#000000') => {
      const g = ctx.createLinearGradient(0, 0, W, 0);
      for (let i = 0; i <= 5; i++) {
        const l = lookAt(Math.min(kmAt(cam + (W * i) / 5), SEA_KM - BLEND));
        g.addColorStop(i / 5, mix(tone(l[key], near), to, k));
      }
      return g;
    };
    const band = (a, b) => {
      ctx.beginPath();
      ys.forEach(([x, y], i) => (i ? ctx.lineTo(x, y + a) : ctx.moveTo(x, y + a)));
      if (b == null) {
        ctx.lineTo(ys[ys.length - 1][0], foot);
        ctx.lineTo(left, foot);
      } else for (let i = ys.length - 1; i >= 0; i--) ctx.lineTo(ys[i][0], ys[i][1] + b);
      ctx.closePath();
    };
    // Grass behind, then the earth below, then the trail with its worn edges.
    band(-9 * u);
    ctx.fillStyle = across('grass', 0.8);
    ctx.fill();
    band(17 * u);
    ctx.fillStyle = across('soil', 0.7);
    ctx.fill();
    ctx.save();
    band(17 * u);
    ctx.clip();
    // Contour lines in the earth, like a slice through a map.
    ctx.lineWidth = 1.3 * u;
    ctx.strokeStyle = night ? 'rgba(200,215,255,.1)' : 'rgba(60,36,12,.17)';
    for (let k = 0; k < 6; k++) {
      const d = (32 + k * 15 + k * k * 1.5) * u;
      ctx.beginPath();
      ys.forEach(([x, y], i) => {
        const w = Math.sin((x + cam) / (47 * u) + k * 1.4) * 3.4 * u + Math.sin((x + cam) / (19 * u) + k) * 1.2 * u;
        if (i) ctx.lineTo(x, y + d + w);
        else ctx.moveTo(x, y + d + w);
      });
      ctx.stroke();
    }
    const stones = Math.floor(cam / (46 * u));
    ctx.fillStyle = night ? 'rgba(190,205,240,.13)' : 'rgba(255,244,214,.34)';
    for (let i = stones - 1; i < stones + W / (46 * u) + 2; i++) {
      const X = (i + at(i, 91)) * 46 * u;
      ctx.beginPath();
      ctx.ellipse(X - cam, groundY(X) + (32 + at(i, 92) * 60) * u, (2.4 + at(i, 93) * 4) * u, (1.8 + at(i, 94) * 2) * u, at(i, 95) * 2, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    band(13 * u, 23 * u);
    ctx.fillStyle = across('grass', 0.8, 0.2, night ? '#050a1c' : '#23400f');
    ctx.fill();
    band(-5 * u, 15 * u);
    ctx.fillStyle = across('path', 0.9);
    ctx.fill();
    band(10 * u, 15 * u);
    ctx.fillStyle = 'rgba(80,50,15,.14)';
    ctx.fill();
    const beach = shoreX - cam;
    if (beach < W + 170 * u) {
      const sand = tone(mix(lookAt(SEA_KM - BLEND * 1.2).path, '#efd9a4', 0.72), 0.85);
      const fade = ctx.createLinearGradient(beach - 150 * u, 0, beach - 60 * u, 0);
      fade.addColorStop(0, alpha(sand, 0));
      fade.addColorStop(1, sand);
      band(-10 * u, 30 * u);
      ctx.fillStyle = fade;
      ctx.fill();
    }
    // Tufts along both edges of the trail.
    const g = across('grass', 0.8, 0.12, night ? '#050a1c' : '#23400f');
    ctx.strokeStyle = g;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.1 * u;
    ctx.beginPath();
    const tuft = 15 * u;
    for (let i = Math.floor(cam / tuft) - 1; i < (cam + W) / tuft + 1; i++) {
      const X = (i + at(i, 101)) * tuft;
      if (X > shoreX - 90 * u) break;
      const x = X - cam;
      const y = groundY(X);
      const front = at(i, 102) > 0.45;
      const yy = y + (front ? 17 * u : -6 * u);
      const h = (5 + at(i, 103) * 6) * u;
      ctx.moveTo(x - 3 * u, yy);
      ctx.lineTo(x - 5.4 * u, yy - h * 0.8);
      ctx.moveTo(x, yy);
      ctx.lineTo(x + 0.6 * u, yy - h);
      ctx.moveTo(x + 3 * u, yy);
      ctx.lineTo(x + 6 * u, yy - h * 0.7);
    }
    ctx.stroke();
  }

  /** The sea in front of (`front`) or behind the boat, lapping at the shore. */
  function drawWater(ctx, v, front) {
    const { cam, t, look } = v;
    const x0 = Math.max(outset(-20, 6), shoreX - 14 * u - cam);
    if (x0 > W + 10 + spare) return;
    const dy = front ? 7 * u : -4 * u;
    const l = look.main >= 7 ? look : LOOKS[7];
    const pts = [];
    for (let x = x0; x <= W + 26 + spare; x += 6) {
      const y = waterY(x + cam + (front ? 40 : 0), t + (front ? 0.6 : 0)) + dy;
      const bed = front ? groundY(x + cam) : H;
      if (bed >= y) pts.push([x, y, bed >= H ? foot : bed + 10]);
    }
    if (pts.length < 2) return;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][2]);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, seaY - 8 * u, 0, H);
    g.addColorStop(0, alpha(tone(front ? l.grass : l.near, 0.8), front ? 0.9 : 1));
    g.addColorStop(1, alpha(tone(l.soil, 0.6), 0.98));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = alpha(night ? '#9fb6e8' : '#ffffff', front ? 0.6 : 0.35);
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    if (!front) return;
    ctx.lineCap = 'round';
    ctx.strokeStyle = alpha(tone(l.path, 1), 0.55);
    ctx.beginPath();
    const gap = 58 * u;
    for (let i = Math.floor(cam / gap) - 1; i < (cam + W) / gap + 1; i++) {
      const X = (i + at(i, 111)) * gap;
      if (X < seaX + 60 * u) continue;
      const y = seaY + (24 + at(i, 112) * 58) * u;
      const w = (8 + at(i, 113) * 16) * u * (0.7 + 0.3 * Math.sin(t * 2 + i));
      ctx.moveTo(X - cam - w, y);
      ctx.quadraticCurveTo(X - cam, y - 4 * u, X - cam + w, y);
    }
    ctx.stroke();
  }

  /** Grass and leaves close to the viewer, out of focus. */
  function drawEdge(ctx, v) {
    const { cam, look } = v;
    const p = 1.5;
    const gap = 128 * u;
    const off = cam * p;
    for (let i = Math.floor((off - 120 * u) / gap); i <= Math.ceil((off + W + 120 * u) / gap); i++) {
      const X = (i + at(i, 121) * 0.8) * gap;
      if (at(i, 122) < 0.3) continue;
      const wx = (X - W * 0.4) / p + W * 0.4;
      if (wx > seaX - 60 * u) continue;
      const kind = i & 1;
      const id = `edge${kind}|${look.main}`;
      let c = cache.get(id);
      if (!c) {
        const S = u * dpr * 0.6; // soft, so it can be small
        c = document.createElement('canvas');
        c.width = Math.ceil(150 * S);
        c.height = Math.ceil(80 * S);
        const x = c.getContext('2d');
        x.scale(S, S);
        x.filter = `blur(${1.6 * S}px)`;
        x.fillStyle = mix(tone(LOOKS[look.main].grass, 0.4), night ? '#030716' : '#1d2f14', look.main === 6 ? 0.22 : 0.55);
        x.beginPath();
        for (let b = 0; b < 13; b++) {
          const a = 18 + b * 9 + rnd(b, 130 + kind) * 6;
          const h = 26 + rnd(b, 132 + kind) * 42;
          const lean = (rnd(b, 134 + kind) - 0.5) * 34;
          x.moveTo(a - 6, 82);
          x.quadraticCurveTo(a - 2 + lean * 0.3, 82 - h * 0.6, a + lean, 80 - h);
          x.quadraticCurveTo(a + 4 + lean * 0.3, 82 - h * 0.5, a + 7, 82);
        }
        x.ellipse(75, 84, 72, 20, 0, 0, TAU);
        x.fill();
        cache.set(id, c);
      }
      const s = 0.8 + at(i, 123) * 0.5;
      ctx.drawImage(c, X - off - 75 * u * s, H - 62 * u * s, 150 * u * s, 80 * u * s);
    }
  }

  // ---------------------------------------------------------------- weather
  const wrapTo = (v, n) => ((v % n) + n) % n;
  function drawAir(ctx, v) {
    const { cam, t, look } = v;
    const kind = night && look.main < 6 && look.main !== 3 ? 'firefly' : LOOKS[look.main].air;
    const strength = 1 - Math.min(1, 2 * Math.min(look.w, 1 - look.w));
    if (strength < 0.05) return;
    const n = Math.round({ snow: 60, dust: 16, leaf: 9, pollen: 16, firefly: 18, spark: 26, mist: 3, gull: 4 }[kind] * clamp(W / 420, 0.8, 1.5));
    ctx.save();
    for (let i = 0; i < n; i++) {
      const a = rnd(i, 141);
      const b = rnd(i, 142);
      const c = rnd(i, 143);
      if (kind === 'snow') {
        const x = wrapTo(a * W + Math.sin(t * (0.6 + c) + i) * 12 * u - t * 26 * u - cam * (0.5 + c * 0.7), W + 20) - 10;
        const y = wrapTo(b * H + t * (34 + c * 46) * u, H + 20) - 10;
        ctx.globalAlpha = strength * (0.55 + c * 0.4);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, y, (1 + c * 2) * u, 0, TAU);
        ctx.fill();
      } else if (kind === 'dust') {
        const x = wrapTo(a * W - t * (70 + c * 120) * u - cam * 0.9, W + 80) - 40;
        const y = base - (6 + b * 110) * u;
        ctx.globalAlpha = strength * 0.4;
        ctx.strokeStyle = night ? '#8e7f8a' : '#fff0c9';
        ctx.lineWidth = (0.8 + c * 1.2) * u;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 14 * u, y - 3 * u, x + (22 + c * 26) * u, y + Math.sin(t + i) * 3 * u);
        ctx.stroke();
      } else if (kind === 'leaf') {
        const x = wrapTo(a * W - t * (22 + c * 26) * u - cam * (0.6 + c * 0.5), W + 30) - 15;
        const y = wrapTo(b * base + t * (12 + c * 14) * u + Math.sin(t * 1.4 + i) * 10 * u, base);
        ctx.save();
        ctx.globalAlpha = strength * 0.9;
        ctx.translate(x, y);
        ctx.rotate(t * (1 + c) + i);
        ctx.scale(1, 0.55 + 0.45 * Math.sin(t * 3 + i));
        ctx.fillStyle = tone(['#8fbf4d', '#d9a83a', '#a9cf6a'][i % 3], 1);
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.6 * u, 2.3 * u, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      } else if (kind === 'firefly' || kind === 'pollen' || kind === 'spark') {
        const x = wrapTo(a * W + Math.sin(t * (0.5 + c * 0.6) + i * 2) * 20 * u - cam * (0.5 + c * 0.6), W + 20) - 10;
        const y = lerp(H * 0.32, base + 6 * u, b) + Math.sin(t * (0.8 + c) + i) * 9 * u;
        const glow = kind === 'pollen' ? 0.55 : 0.35 + 0.65 * Math.sin(t * (1.6 + c * 1.6) + i * 1.7) ** 2;
        const r = (kind === 'pollen' ? 1 + c : 1.3 + c) * u;
        ctx.globalAlpha = strength * glow;
        if (kind !== 'pollen') {
          ctx.fillStyle = kind === 'spark' ? 'rgba(255,226,150,.25)' : 'rgba(226,255,130,.25)';
          ctx.beginPath();
          ctx.arc(x, y, r * 3.4, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = kind === 'pollen' ? '#fffbe6' : kind === 'spark' ? '#ffeeb0' : '#f3ff9e';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      } else if (kind === 'mist') {
        const x = wrapTo(a * W * 1.6 - t * (6 + c * 6) * u - cam * (0.3 + c * 0.2), W + 320 * u) - 160 * u;
        const y = base - (24 + b * 46) * u;
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 100 * u);
        g.addColorStop(0, night ? 'rgba(150,170,220,.22)' : 'rgba(255,255,255,.5)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.save();
        ctx.globalAlpha = strength;
        ctx.translate(x, y);
        ctx.scale(1.5, 0.24);
        ctx.fillStyle = g;
        ctx.fillRect(-100 * u, -100 * u, 200 * u, 200 * u);
        ctx.restore();
      } else if (kind === 'gull') {
        const x = wrapTo(a * W + t * (14 + c * 12) * u - cam * 0.2, W + 60) - 30;
        const y = H * (0.24 + b * 0.2) + Math.sin(t + i) * 5 * u;
        const f = Math.sin(t * 6 + i * 2) * 4 * u;
        ctx.globalAlpha = strength * 0.85;
        ctx.strokeStyle = night ? '#a8b6dc' : '#ffffff';
        ctx.lineWidth = 2 * u;
        ctx.beginPath();
        ctx.moveTo(x - 9 * u, y - f);
        ctx.quadraticCurveTo(x - 4 * u, y - 4 * u, x, y);
        ctx.quadraticCurveTo(x + 4 * u, y - 4 * u, x + 9 * u, y - f);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  return {
    base, seaY, tone, groundY, waterY, sprite,
    drawBack(ctx, v) {
      drawSky(ctx, v);
      drawFar(ctx, v);
      drawHills(ctx, v, 'mid');
      drawHills(ctx, v, 'near');
    },
    drawGround(ctx, v) {
      drawWater(ctx, v, false);
      drawDolphins(ctx, v);
      drawSide(ctx, v);
      drawGround(ctx, v);
    },
    drawFront(ctx, v) {
      drawWater(ctx, v, true);
      drawAir(ctx, v);
      drawEdge(ctx, v);
    },
  };
}
