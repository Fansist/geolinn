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
