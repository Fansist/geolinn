// The walk along the bottom of a run's video: the same trail, hiker and landings
// as after each answer in the game (journey.js), with the whole round joined
// into one walk and paced to the video.

import { Hiker } from './hiker.js';
import { makeLandscape, lookAt, hash, SEA_KM, lerp, clamp, smooth, mix } from './landscape.js';
import { makeProps, easeBack, SHIRTS } from './props.js';
import { KM_PER_POINT } from './tiers.js';
import { fmtNum } from './i18n.js';

const TAU = Math.PI * 2;
const TICK = 1 / 120; // the simulation's fixed step, in seconds
const SET_OFF = 0.15; // each answer's walk starts this far into its turn
const WALK = 1.2;
const ARRIVE = SET_OFF + WALK;
const rnd = (i, salt) => hash(i * 7919 + salt * 104729) / 4294967296;

// How high the hiker hops on landing, and how many stars fly.
const HOPS = { path: 8, trod: 14, scenic: 20, remote: 26, uncharted: 34, gem: 30 };
const STARS = { trod: 10, scenic: 16, remote: 22, uncharted: 34, gem: 18 };

/**
 * The walk for `steps` ({ tier, points }), on a scene `w` by `h`. `intro` is when
 * the first answer's turn starts and `turn` how long each lasts, in seconds.
 * `color(name)` reads the page's palette. Draw frames in order with
 * `draw(ctx, t)`; `km(t)` is the distance covered so far.
 */
export function makeVideoWalk({ steps, w, h, intro, turn, night, dir, color, font, seed }) {
  const u = 0.86;
  const end = intro + steps.length * turn;

  // The rarer the answer, the longer and faster its leg.
  const stops = [];
  const marks = [[0, 0]];
  let at = 0;
  let total = 0;
  for (const step of steps) {
    if (step.points) {
      at += (120 + Math.min(step.points, 150) * 2.5) * u;
      total += step.points * KM_PER_POINT;
      marks.push([at, total]);
    }
    stops.push(at);
  }
  if (marks.length < 2) marks.push([400 * u, 400]);
  const line = (points, x) => {
    let i = 1;
    while (i < points.length - 1 && x > points[i][0]) i++;
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  };
  const kmAt = (x) => line(marks, x);
  const where = (t) => {
    if (t <= intro) return 0;
    const k = Math.min(steps.length - 1, Math.floor((t - intro) / turn));
    const from = k ? stops[k - 1] : 0;
    return from + (stops[k] - from) * smooth((t - intro - k * turn - SET_OFF) / WALK);
  };

  // The shore, moved on until nobody has to stop in mid-air.
  let seaX = total > SEA_KM ? line(marks.map(([a, b]) => [b, a]), SEA_KM) : 1e6;
  for (const stop of stops) if (stop > seaX - 80 * u && stop < seaX + 100 * u) seaX = stop + 110 * u;
  const hopFrom = seaX - 34 * u;
  const hopTo = seaX + 64 * u;

  const keepClear = (x, half) => [0, ...stops].some((stop) => x > stop - 70 * u - half && x < stop + 70 * u + half);
  const land = makeLandscape({ W: w, H: h, u, dpr: 1, kmAt, seaX, night, seed, keepClear });
  const hiker = new Hiker({ tint: (c) => (night ? mix(c, '#18244c', 0.24) : c), night });
  let ctx = null;
  let props = null;
  let T = 0;
  let x = 0;
  let y = 0;
  let camY = 0;
  let sailing = false;

  const landedAt = (k) => intro + k * turn + ARRIVE;

  function pose(t) {
    if (t < intro) return t > 0.35 && t < intro - 0.15 ? 'look' : 'idle';
    if (t > end) return t < end + 1.6 && total ? 'cheer' : 'idle';
    const k = Math.min(steps.length - 1, Math.floor((t - intro) / turn));
    const s = t - landedAt(k);
    if (!steps[k].points) return s > 0.3 - WALK ? 'shrug' : 'idle';
    if (s < 0) return sailing ? 'sail' : 'idle';
    const id = steps[k].tier.id;
    return id === 'trap' ? 'startled' : id === 'path' ? 'idle' : 'cheer';
  }

  function tick() {
    T += TICK;
    const before = x;
    x = where(T);
    const v = (x - before) / TICK;
    const hop = clamp((x - hopFrom) / (hopTo - hopFrom), 0, 1);
    sailing = hop >= 1;
    const ashore = land.groundY(Math.min(x, hopFrom)) + 4 * u;
    const aboard = land.waterY(Math.max(x, hopTo), T) - 9 * u;
    y = lerp(ashore, aboard, hop);
    let air = 44 * 4 * hop * (1 - hop);
    steps.forEach((step, k) => {
      const s = (T - landedAt(k) - 0.04) / 0.42;
      if (step.points && s > 0 && s < 1) air = Math.max(air, (HOPS[step.tier.id] || 0) * 4 * s * (1 - s));
    });
    hiker.air = air;
    hiker.pose = pose(T);
    hiker.happy = hiker.pose === 'cheer' ? 1 : 0;
    const afoot = hop <= 0;
    const slope = afoot ? Math.atan((land.groundY(x + 9 * u) - land.groundY(x - 9 * u)) / (18 * u)) : 0;
    hiker.update(TICK, { v: afoot ? v / u : 0, slope, wind: sailing ? 0.35 + v / (260 * u) : 0.12 });
    const lift = sailing ? 0 : (land.groundY(x) - land.base) * 0.6;
    camY += (lift - camY) * (1 - Math.exp(-TICK * 3.2));
    return v;
  }

  /** Draw a prop in the hiker's units at a point in the scene. */
  const put = (px, py, draw) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(u, u);
    draw();
    ctx.restore();
  };

  /** Stars or coins, `s` seconds after they burst out. Nothing to remember between frames. */
  function burst(px, py, s, { n, speed, up, g, life, colors, salt, coins = false }) {
    if (s <= 0 || s >= life) return;
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n + rnd(i, salt) * 0.7;
      const v = speed * (0.35 + rnd(i, salt + 1) * 0.65);
      const r = lerp(3, 6.4, rnd(i, salt + 2));
      ctx.save();
      ctx.globalAlpha = clamp((life - s) / (life * 0.4), 0, 1);
      ctx.translate(px + Math.cos(a) * v * s * u, py + (Math.sin(a) * v * 0.8 * s - up * s + (g * s * s) / 2) * u);
      ctx.rotate(rnd(i, salt + 3) * 6 + s * 7);
      ctx.beginPath();
      if (coins) ctx.ellipse(0, 0, r * u, r * u * Math.abs(Math.cos(s * 9 + i)), 0, 0, TAU);
      else for (let q = 0; q < 8; q++) ctx.lineTo(Math.cos((q * TAU) / 8) * (q % 2 ? 0.42 : 1.25) * r * u, Math.sin((q * TAU) / 8) * (q % 2 ? 0.42 : 1.25) * r * u);
      ctx.closePath();
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
      ctx.restore();
    }
  }

  function ring(px, py, s, r, c) {
    if (s <= 0 || s >= 0.8) return;
    ctx.globalAlpha = 1 - s / 0.8;
    ctx.lineWidth = 5 * (1 - s / 0.8) * u;
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.arc(px, py, r * u * (1 - (1 - s / 0.8) ** 3), 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** Tourists crowding round a trap, those behind the hiker or those in front. */
  function crowd(stop, s, cam, back) {
    if (stop > seaX - 80 * u) return;
    const spots = back ? [-96, -62, 54, 90, 128, 166] : [-128, 72, 112, 150];
    spots.forEach((d, i) => {
      const q = s - 0.04 - i * 0.05;
      if (q < 0) return;
      const n = back ? i : i + 3;
      const px = stop + d * u;
      const k = (back ? 0.8 : 0.92) * u * easeBack(q / 0.3);
      props.person({ kind: n, shirt: SHIRTS[n % 6], back, flash: T - q + 0.25 + i * 0.13 }, px - cam, land.groundY(px) + (back ? -4 : 13) * u, k * (d > 0 ? -1 : 1), k, 0);
    });
  }

  function treasure(stop, s, cam) {
    const gx = stop + 46 * u - cam;
    const gy = (stop > hopTo ? land.waterY(stop, T) : land.groundY(stop) + 4 * u) + 7 * u;
    if (stop < seaX) put(gx, gy, props.cross);
    ctx.save();
    ctx.beginPath();
    ctx.rect(gx - 120 * u, -h, 240 * u, h + gy + 3 * u);
    ctx.clip();
    put(gx, gy + lerp(52, 0, easeBack(s / 0.32)) * u, () => props.chest(easeBack((s - 0.24) / 0.3)));
    ctx.restore();
  }

  function draw(context, t) {
    if (ctx !== context) {
      ctx = context;
      props = makeProps(ctx, { time: () => T, tone: (c, near) => land.tone(c, near), dir, font });
    }
    let v = 0;
    while (T < t) v = tick();
    const cam = x - 0.4 * w;
    const hx = x - cam;
    const view = { cam, t: T, look: lookAt(kmAt(x)), land: 1 - smooth((x - (seaX - 70 * u)) / (330 * u)) };
    const seen = steps.map((step, k) => ({ step, stop: stops[k], s: T - landedAt(k), k, c: color(step.tier.color) }))
      .filter(({ step, stop, s }) => step.points && s > 0 && stop - cam > -260 * u);

    ctx.save();
    if (dir < 0) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.save();
    ctx.translate(0, -camY * 0.4);
    land.drawBack(ctx, view);
    ctx.restore();
    ctx.translate(0, -camY);
    for (const { step, stop, s, c } of seen) {
      const id = step.tier.id;
      if (id !== 'uncharted' && id !== 'gem') continue;
      const strength = smooth(s / 0.25) * (1 - smooth((s - 0.9) / 0.6));
      if (strength > 0.01) put(stop - cam + (id === 'gem' ? 46 * u : 0), y - (id === 'gem' ? 34 : 72) * u, () => props.rays(190, id === 'gem' ? '#ffd65a' : c, strength));
      if (id === 'uncharted') {
        props.dragon(s - 0.05, (q) => ({
          x: w + 60 * u - (q / 2.3) * (w + 190 * u),
          y: h * (0.4 - 0.14 * Math.sin(clamp(q / 2.2, 0, 1) * Math.PI) ** 0.8) + Math.sin(q * 5.2) * 7 * u + camY,
        }), u);
      }
    }
    land.drawGround(ctx, view);
    for (const { step, stop, s } of seen) if (step.tier.id === 'trap') crowd(stop, s, cam, true);
    for (const { step, stop, s, c } of seen) {
      if (step.tier.id === 'gem') {
        treasure(stop, s, cam);
        continue;
      }
      const fx = stop - 46 * u;
      const afloat = fx > seaX - 30 * u;
      put(fx - cam, afloat ? land.waterY(fx, T) + 4 * u : land.groundY(fx) + 2 * u, () => {
        if (afloat) props.buoy();
        props.flag(s, c, fmtNum(step.points));
      });
    }

    // The boat waits at the shore until the hiker is aboard.
    const boatX = sailing ? x : hopTo;
    const boatY = land.waterY(boatX, T);
    const boat = boatX - cam < w + 80 * u;
    if (boat) put(boatX - cam, boatY, () => props.boat(false, sailing ? v / u : 0));
    if (!sailing) {
      const s = 1 - clamp(hiker.air / 90, 0, 0.6);
      ctx.beginPath();
      ctx.ellipse(hx - 2 * u, y + 1.5 * u, 27 * u * s, 4.4 * u * s, 0, 0, TAU);
      ctx.fillStyle = `rgba(40,26,8,${(night ? 0.4 : 0.26) * s})`;
      ctx.fill();
    }
    put(hx, y, () => hiker.draw(ctx, sailing || hiker.air > 0 ? undefined : (dx) => (land.groundY(x + dx * u) - land.groundY(x)) / u));
    if (boat) put(boatX - cam, boatY, () => props.boat(true, sailing ? v / u : 0));
    for (const { step, stop, s } of seen) if (step.tier.id === 'trap') crowd(stop, s, cam, false);
    if (night) {
      const lx = hx + hiker.lantern.x * u;
      const ly = y + hiker.lantern.y * u;
      const r = (118 + Math.sin(T * 9) * 3) * u;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(lx, ly, 2 * u, lx, ly, r);
      g.addColorStop(0, 'rgba(255,205,110,.5)');
      g.addColorStop(0.25, 'rgba(255,170,70,.2)');
      g.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = g;
      ctx.fillRect(lx - r, ly - r, r * 2, r * 2);
      ctx.restore();
    }
    for (const { step, stop, s, k, c } of seen) {
      const id = step.tier.id;
      const px = stop - cam;
      if (STARS[id]) {
        burst(px, y - 70 * u, s, { n: STARS[id], speed: 170 + STARS[id] * 4, up: 90, g: 300, life: 1.1, colors: [c, '#f0b43c', '#2f8790', '#e2603f'], salt: k * 5 });
        ring(px, y - 70 * u, s, 50 + STARS[id] * 2, c);
      }
      if (id === 'gem') burst(px + 46 * u, y - 24 * u, s - 0.3, { n: 26, speed: 130, up: 250, g: 620, life: 1.2, colors: ['#ffd84f', '#f3c94f', '#ffe48a'], salt: k * 5 + 90, coins: true });
    }
    land.drawFront(ctx, view);
    ctx.restore();
  }

  return { draw, km: (t) => (total ? Math.min(total, Math.max(0, kmAt(where(t)))) : 0) };
}
