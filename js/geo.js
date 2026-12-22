// The Equal Earth projection, scaled to the world map in data/world.json:
// x from 0 to WIDTH, y from 0 to HEIGHT, north up. Shared by the map build
// and the map drawn after each answer.

const A1 = 1.340264;
const A2 = -0.081106;
const A3 = 0.000893;
const A4 = 0.003796;
const M = Math.sqrt(3) / 2;
const X_MAX = 2.7066297319215575; // x at (180, 0)
const Y_MAX = 1.3173627591574133; // y at (0, 90)

export const WIDTH = 1000;
export const SCALE = WIDTH / (2 * X_MAX);
export const HEIGHT = Math.round(2 * Y_MAX * SCALE * 10) / 10;

/** [x, y] on the map for a longitude and latitude in degrees. */
export function project(lon, lat) {
  const l = (lon * Math.PI) / 180;
  const t = Math.asin(M * Math.sin((lat * Math.PI) / 180));
  const t2 = t * t;
  const t6 = t2 * t2 * t2;
  const x = (l * Math.cos(t)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)));
  const y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2));
  return [(x + X_MAX) * SCALE, (Y_MAX - y) * SCALE];
}

/**
 * Where a map question opens: the smallest of these views that holds nearly
 * all of its answers, so it gives away a part of the world at most. Questions
 * with answers all over the world have none. tools/build-prompts.mjs picks the
 * view; each is [west, north, east, south] in degrees.
 */
export const VIEWS = {
  ME: [25, 47, 64, 10],
  EU: [-19, 71, 44, 35],
  AF: [-26, 38, 58, -36],
  AS: [27, 56, 146, -11],
  NA: [-128, 60, -56, 6],
  SA: [-83, 13, -33, -56],
  OC: [112, 18, 180, -48],
  'EU-AF': [-26, 71, 58, -36],
  'AF-AS': [-26, 56, 146, -36],
  'EU-AS': [-19, 71, 146, -11],
  'NA-SA': [-128, 60, -33, -56],
};

/** A view as a box [x0, y0, x1, y1] on the map. */
export function viewBox(view) {
  const [west, north, east, south] = VIEWS[view];
  // The map is widest at the equator, so the box is as wide as its widest part.
  const lats = [north, south, Math.min(Math.max(0, south), north)];
  return [
    Math.min(...lats.map((lat) => project(west, lat)[0])), project(0, north)[1],
    Math.max(...lats.map((lat) => project(east, lat)[0])), project(0, south)[1],
  ];
}

/** The view for a list of countries ({ a2, lat, lon }), or undefined for the whole world. */
export function viewFor(places, share = 0.8) {
  const has = (view, p) => {
    if (p.a2 === 'RU') return /EU|AS|ME/.test(view); // seen from both sides, wherever its middle is
    const [west, north, east, south] = VIEWS[view];
    // The Pacific's far side is at the map's other edge.
    if (view === 'OC' && p.lon < -150 && p.lat < 18) return true;
    return p.lon >= west && p.lon <= east && p.lat <= north && p.lat >= south;
  };
  const area = ([west, north, east, south]) => (east - west) * (north - south);
  return Object.keys(VIEWS).sort((a, b) => area(VIEWS[a]) - area(VIEWS[b]))
    .find((view) => places.filter((p) => has(view, p)).length >= places.length * share);
}
