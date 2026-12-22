// The files and drawings of the Lost empires rounds: outlines of past states,
// and maps of the world in one year (data/empires/, made by tools/build-empires.py).

import { fileUrl } from './files.js';
import { roundFile } from './empires.js';
import { project, WIDTH, HEIGHT } from './geo.js';
import { shapeSvg, worldData } from './where.js';
import { t } from './i18n.js';

const loading = new Map();
const files = new Map();

/** Fetch a round's outline or map. */
export function loadRound(p) {
  const name = roundFile(p);
  if (!loading.has(name)) {
    loading.set(name, fetch(fileUrl(name))
      .then((res) => {
        if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => files.set(name, data))
      .catch((err) => {
        loading.delete(name);
        throw err;
      }));
  }
  return loading.get(name);
}
export const roundReady = (p) => files.has(roundFile(p));

/** The states of a map round's year: [name, colour, box, path]. */
export const yearShapes = (p) => files.get(roundFile(p)).shapes;

/** [width, height, path, lon, lat, km a unit, x, y] */
const shapeOf = (p) => files.get(roundFile(p))?.[p.shape.name];
/** A state's outline for the post kit: { d, box }. */
export function pastShape(p) {
  const s = shapeOf(p);
  return s ? { d: s[2], box: [0, 0, s[0], s[1]] } : null;
}

export function pastOutlineHtml(p, small = false) {
  const s = shapeOf(p);
  return s ? shapeSvg({ d: s[2], box: [0, 0, s[0], s[1]] }, small, t('The outline of a past state')) : '';
}

const RAD = Math.PI / 180;
const EARTH = 6371;

/**
 * An outline moved to the world map. Each outline is on a map of its own
 * (Lambert's equal-area, centred on it), so every point goes back to the globe
 * and from there to the world map. Returns its path and box.
 */
function onWorld([, , d, lon0, lat0, unit, x0, y0]) {
  const [s0, c0] = [Math.sin(lat0 * RAD), Math.cos(lat0 * RAD)];
  const globe = (px, py) => {
    const x = (x0 + px * unit) / EARTH;
    const y = -(y0 + py * unit) / EARTH;
    const rho = Math.hypot(x, y);
    if (rho < 1e-9) return [lon0, lat0];
    const c = 2 * Math.asin(Math.min(1, rho / 2));
    return [
      lon0 + Math.atan2(x * Math.sin(c), rho * c0 * Math.cos(c) - y * s0 * Math.sin(c)) / RAD,
      Math.asin(Math.cos(c) * s0 + (y * Math.sin(c) * c0) / rho) / RAD,
    ];
  };
  const rings = [];
  for (const part of d.split('z')) {
    const n = part.match(/-?\d+(?:\.\d+)?/g)?.map(Number);
    if (!n) continue;
    let [x, y] = n;
    const ring = [globe(x, y)];
    for (let i = 2; i + 1 < n.length; i += 2) ring.push(globe(x += n[i], y += n[i + 1]));
    rings.push(ring);
  }
  const lons = rings.flat().map((q) => q[0]);
  // Past the map's edge (Chukotka), a state goes on at the other side.
  const turns = [0, ...(Math.max(...lons) > 180 ? [-360] : []), ...(Math.min(...lons) < -180 ? [360] : [])];
  const box = [WIDTH, HEIGHT, 0, 0];
  const path = turns.map((turn) => rings.map((ring) => `M${ring.map(([lon, lat]) => {
    const [x, y] = project(lon + turn, lat);
    if (!turn) {
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], Math.min(x, WIDTH));
      box[3] = Math.max(box[3], y);
    }
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join('L')}z`).join('')).join('');
  return { path, box };
}

/** Where a state was, on today's map: ready to zoom in (see zoomLocator in where.js). */
export function pastLocatorHtml(p) {
  const s = shapeOf(p);
  const world = worldData();
  if (!s || !world) return '';
  const { path, box: b } = onWorld(s);
  const w = Math.min(WIDTH, Math.max(b[2] - b[0], (b[3] - b[1]) * 2, 24) * 1.9);
  const h = w / 2;
  const x = Math.min(Math.max(0, (b[0] + b[2]) / 2 - w / 2), WIDTH - w);
  const y = Math.min(Math.max(0, (b[1] + b[3]) / 2 - h / 2), HEIGHT - h);
  return `<svg class="locator past" viewBox="0 0 ${WIDTH} ${HEIGHT}" data-zoom="${[x, y, w, h].map((v) => v.toFixed(1)).join(' ')}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${Object.values(world.countries).map((c) => `<path class="loc-land" d="${c}"/>`).join('')}
    <path class="loc-hit" d="${path}"/>
  </svg>`;
}
