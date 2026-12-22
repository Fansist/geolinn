// Draws css/contours.svg: the contour lines behind the page, as on a
// topographic map. The hills are sums of waves that repeat every SIZE pixels,
// so the tile joins itself on every side.
//
//   node tools/build-contours.mjs
import fs from 'node:fs';
import path from 'node:path';

const SIZE = 760; // px, the tile's width and height
const STEP = 10; // px between the points the hills are measured at
const N = SIZE / STEP;
const LEVELS = 9;
const PAD = 3; // cells drawn past each edge, so no line ends in sight

// A small seeded random generator, so the picture is the same every time.
let seed = 20261215;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const waves = [];
for (let fx = -3; fx <= 3; fx++) {
  for (let fy = 0; fy <= 3; fy++) {
    const f = Math.hypot(fx, fy);
    if (f < 0.9 || f > 3.3 || (fy === 0 && fx < 0)) continue;
    waves.push({ fx, fy, a: (0.5 + rnd()) / f ** 1.25, p: rnd() * 2 * Math.PI });
  }
}
const wave = (i, j) => waves.reduce((sum, w) => sum + w.a * Math.cos(2 * Math.PI * ((w.fx * i + w.fy * j) / N) + w.p), 0);
const H = Array.from({ length: N }, (_, j) => Array.from({ length: N }, (_, i) => wave(i, j)));
const height = (i, j) => H[(j + N) % N][(i + N) % N];
const all = H.flat().sort((a, b) => a - b);

// Marching squares: the pieces of one level's line in every cell, joined up.
function lines(level) {
  const segs = [];
  const cut = (x0, y0, v0, x1, y1, v1) => {
    const k = (level - v0) / (v1 - v0);
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
  };
  for (let j = -PAD; j < N + PAD; j++) {
    for (let i = -PAD; i < N + PAD; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => [x, y, height(x, y)]);
      const pts = [];
      for (let e = 0; e < 4; e++) {
        const [a, b] = [c[e], c[(e + 1) % 4]];
        if ((a[2] < level) !== (b[2] < level)) pts.push(cut(...a, ...b));
      }
      for (let e = 0; e + 1 < pts.length; e += 2) segs.push([pts[e], pts[e + 1]]);
    }
  }
  const id = ([x, y]) => `${x.toFixed(5)},${y.toFixed(5)}`;
  const at = new Map();
  segs.forEach((s, n) => s.forEach((p) => { const k = id(p); at.set(k, [...(at.get(k) || []), n]); }));
  const used = new Set();
  const grow = (line) => {
    for (;;) {
      const next = at.get(id(line.at(-1)))?.find((n) => !used.has(n));
      if (next == null) return line;
      used.add(next);
      const [a, b] = segs[next];
      line.push(id(a) === id(line.at(-1)) ? b : a);
    }
  };
  const out = [];
  segs.forEach((s, n) => {
    if (used.has(n)) return;
    used.add(n);
    const line = grow([s[0], s[1]]);
    out.push(grow(line.reverse()));
  });
  return out;
}

const EVERY = 3; // lines this gentle need only every third point
/** A smooth curve through the points (a Catmull-Rom spline as beziers), in short relative steps. */
function curve(points) {
  const closed = points.length > 3 && points[0].every((v, i) => Math.abs(v - points.at(-1)[i]) < 1e-6);
  if (closed) points.pop();
  if (closed && points.length < 12) return ''; // a hilltop too small to draw
  const p = points.filter((_, i) => (closed ? i % EVERY === 0 && i + EVERY <= points.length + 1 : i % EVERY === 0 || i === points.length - 1))
    .map(([x, y]) => [x * STEP, y * STEP]);
  const get = (i) => (closed ? p[(i + p.length) % p.length] : p[Math.max(0, Math.min(p.length - 1, i))]);
  // Rounded from the last rounded point, so the steps don't drift.
  let at = p[0].map(Math.round);
  const step = (to) => [Math.round((to[0] - at[0]) * 2) / 2, Math.round((to[1] - at[1]) * 2) / 2];
  const text = (nums) => nums.map((v, i) => (i && v >= 0 ? ` ${v}` : `${v}`)).join('').replace(/(^|[ -])0\./g, '$1.');
  let d = `M${text(at)}`;
  for (let i = 0; i < p.length - (closed ? 0 : 1); i++) {
    const [a, b, c, e] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    const c1 = step([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6]);
    const c2 = step([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6]);
    const end = step(c);
    // After the first piece, `s` mirrors the handle: the spline's own rule.
    d += i ? `s${text([...c2, ...end])}` : `c${text([...c1, ...c2, ...end])}`;
    at = [at[0] + end[0], at[1] + end[1]];
  }
  return closed ? `${d}z` : d;
}

const thin = [];
const thick = [];
for (let n = 1; n <= LEVELS; n++) {
  const level = all[Math.floor((n / (LEVELS + 1)) * all.length)] + 1e-7;
  (n % 4 === 2 ? thick : thin).push(lines(level).map(curve).join(''));
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}" fill="none" stroke="#000"><path stroke-width="1" d="${thin.join('')}"/><path stroke-width="1.9" d="${thick.join('')}"/></svg>\n`;
const file = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'css', 'contours.svg');
fs.writeFileSync(file, svg);
console.log(`css/contours.svg: ${(svg.length / 1024).toFixed(1)} KB`);
