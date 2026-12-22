// The journey: after a correct answer, a hiker carrying the answer sets off
// through the day's landscape, past a signpost for every tier, and stops at the
// one it earned. Rarer answers go farther and faster: a stroll to the beaten
// path, a flat-out run into uncharted country. The day's distance carries over
// from one prompt to the next, so the scenery changes as the day goes on.
//
// The world is drawn on a canvas (landscape.js and hiker.js). Words that have to
// wrap or be translated by the page (the answer's tag, the result) are ordinary
// elements on top. In right-to-left languages the whole walk is mirrored.

import { SIGNPOSTS, LANDMARKS, KM_PER_POINT, QUIPS, fmtKm, fmtPlusKm, regionAt } from './tiers.js';
import { tierIcon } from './art.js';
import { Hiker } from './hiker.js';
import { makeLandscape, lookAt, SEA_KM, lerp, clamp, smooth, mix, alpha } from './landscape.js';
import { asImage } from './share-image.js';
import { t, lang, fmtNum } from './i18n.js';
import { sfx } from './sound.js';

const TAU = Math.PI * 2;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pick = (list, seed) => list[seed % list.length];
const easeBack = (k) => {
  const x = clamp(k, 0, 1) - 1;
  return 1 + 2.7 * x * x * x + 1.7 * x * x;
};

/**
 * Where each signpost stands, in units from the start (the hiker is 126 units
 * tall). Spaced for the eye and the clock, not to scale.
 */
const POST_AT = { path: 270, trap: 470, trod: 690, scenic: 1000, remote: 1330, uncharted: 1700, gem: 2160 };
const STEP = 1 / 120; // the simulation's fixed step, in seconds
const INK = '#3b2a1c';
// What tourists wear.
const SHIRTS = ['#e4572e', '#2f74b5', '#f0b43c', '#4a9455', '#c9457a', '#7c4bb3'];

/** A line through points, carried on past both ends. */
function curve(points) {
  return (x) => {
    let i = 1;
    while (i < points.length - 1 && x > points[i][0]) i++;
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  };
}

/**
 * Run a journey on `stage`.
 * opts: { startKm, tier, answer, seed, reduced, onKm(km), onRegion(region) }
 * Returns { done: Promise, skip() }.
 */
export function playJourney(stage, opts) {
  const { startKm, tier, answer, seed = 1, reduced = false, onKm = () => {}, onRegion = () => {} } = opts;
  const lost = tier.id === 'lost';
  const gem = tier.id === 'gem';
  const travel = tier.points * KM_PER_POINT;
  const goal = SIGNPOSTS.findIndex((p) => p.id === tier.id); // -1 when lost
  const W = stage.clientWidth || 340;
  const H = stage.clientHeight || 360;
  const u = clamp(H / 430, 0.66, 1.1);
  const root = document.documentElement;
  const dir = root.dir === 'rtl' ? -1 : 1;
  const css = getComputedStyle(root);
  const cssVar = (name, or) => css.getPropertyValue(`--${name}`).trim() || or;
  const SANS = cssVar('font-ui', 'system-ui, sans-serif');
  const SERIF = cssVar('font-display', 'Georgia, serif');
  const darkMedia = matchMedia('(prefers-color-scheme: dark)');
  const flagText = fmtNum(tier.points);
  const startText = startKm ? fmtKm(startKm) : t('Trailhead');
  const isNight = () => (root.dataset.theme ? root.dataset.theme === 'dark' : darkMedia.matches);

  stage.classList.toggle('is-lost', lost);
  stage.innerHTML = `
    <canvas class="j-canvas" aria-hidden="true"></canvas>
    <div class="j-vignette" aria-hidden="true"></div>
    <div class="j-fact" aria-hidden="true"></div>
    <div class="j-tag" aria-hidden="true"><b>${esc(answer || 'No answer')}</b><small class="odo">${fmtPlusKm(0)}</small></div>
    <div class="j-banner" aria-hidden="true"></div>
    <div class="j-flash" aria-hidden="true"></div>
    <div class="j-result" aria-hidden="true"></div>
    <div class="j-skip" aria-hidden="true">Tap to skip</div>`;
  const canvas = stage.querySelector('.j-canvas');
  const tagEl = stage.querySelector('.j-tag');
  const odo = stage.querySelector('.odo');
  const banner = stage.querySelector('.j-banner');
  const factEl = stage.querySelector('.j-fact');
  const flash = stage.querySelector('.j-flash');
  const card = stage.querySelector('.j-result');
  const ctx = canvas.getContext('2d');

  // -------------------------------------------------------------- the route
  // Signs: their words are measured first, since the hiker stops short of the
  // board, and boards are longer in some languages.
  const posts = SIGNPOSTS.map((p, i) => {
    const name = t(p.short).toLocaleUpperCase(lang);
    let size = 11.5;
    let w = 0;
    if (ctx) {
      for (; size > 8; size -= 0.5) {
        ctx.font = `800 ${size}px ${SANS}`;
        w = ctx.measureText(name).width;
        if (w <= 108) break;
      }
    }
    const width = clamp(w + 48, 98, 168);
    return {
      i, tier: p, name, pts: t(`${p.points} pts`), size, width,
      x: POST_AT[p.id] * u, gap: (width / 2 + (p.id === 'gem' ? 66 : 32)) * u,
      color: cssVar(p.color, '#7a7264'), passed: false, lit: 0, a: 0, va: 0, pop: 0,
    };
  });
  const endX = goal < 0 ? 0 : posts[goal].x - posts[goal].gap;
  const marks = [[0, startKm], ...posts.map((p) => [p.x, startKm + p.tier.points * KM_PER_POINT])];
  const kmAt = curve(marks);
  const xAt = curve(marks.map(([a, b]) => [b, a]));
  // The counter reaches a sign's distance as the hiker passes it, and the last
  // one's where the hiker stops.
  const counted = goal < 0 ? () => 0 : curve([[0, 0], ...posts.slice(0, goal).map((p) => [p.x, p.tier.points * KM_PER_POINT]), [endX, travel]]);

  // The shore, where the hiker hops into a boat. Keep it clear of the ends of
  // the walk, so nobody sets off or arrives in mid-air.
  let seaX = xAt(SEA_KM);
  if (startKm >= SEA_KM || seaX < 70 * u) seaX = Math.min(seaX, -340 * u);
  else if (endX > seaX - 80 * u && endX < seaX + 100 * u) seaX = endX + 240 * u;
  const hopFrom = seaX - 34 * u;
  const hopTo = seaX + 64 * u;

  // ------------------------------------------------------------- the picture
  let night = isNight();
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let land;
  let hiker;
  const icons = new Map();
  const keepClear = (x, half) => x > -150 * u && x < 30 * u ? half > 34 * u
    : (x > endX - 80 * u - half && x < endX + 40 * u + half) || posts.some((p) => Math.abs(x - p.x) < half + p.width * 0.4 * u);
  function build() {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    land = makeLandscape({ W, H, u, dpr, kmAt, seaX, night, seed, keepClear });
    const old = hiker;
    hiker = new Hiker({ tint: (c) => (night ? mix(c, '#18244c', 0.24) : c), night });
    if (old) for (const k of ['t', 'phase', 'run', 'move', 'pose', 'hold', 'hand', 'happy', 'scarf', 'step', 'air']) hiker[k] = old[k];
    for (const p of posts) {
      p.color = cssVar(p.tier.color, '#7a7264');
      for (const [key, color, line] of [['off', p.color, '#3b2a18'], ['on', '#ffffff', '#ffffff']]) {
        asImage(tierIcon(p.tier.id), color, line, '#ffffff').then((img) => {
          icons.set(p.tier.id + key, img);
          if (reduced) render();
        }).catch(() => {});
      }
    }
  }

  // ------------------------------------------------------------------ state
  let T = 0; // seconds of simulation
  let x = 0;
  let v = 0;
  let y = 0; // the height of the hiker's feet on the stage
  let air = 0;
  let sailing = x >= hopTo;
  let stage1 = 'ready'; // ready, walk, landed
  let skipped = false;
  let anchor = lost ? 0.5 : 0.4; // where the hiker stands across the stage
  let camY = 0;
  let zoom = lost ? 1.06 : 1.14;
  let shake = 0;
  let fog = 0;
  let raysOn = 0;
  let jumps = [];
  let chest = null;
  let flagUp = null;
  let crowd = [];
  let birds = null;
  let dragon = null;
  const events = [];
  const parts = [];
  const prints = [];
  const tag = { o: 0, vo: 0, y: null, w: 0, h: 0, text: '', away: false };
  let cardFoot = 0; // where the result card ends, once it's up
  const after = (s, f) => events.push({ at: T + s, f });

  const spawn = (kind, px, py, o = {}) => {
    if (parts.length < 320) parts.push({ kind, x: px, y: py, vx: 0, vy: 0, g: 0, drag: 0, life: 0.8, age: 0, r: 3, rot: Math.random() * 6, vr: 0, c: '#ffffff', ...o });
  };
  const burst = (kind, px, py, n, o = {}) => {
    const { speed = 160, up = 0, colors = ['#ffffff'], size = [2.4, 5], life = 0.9, ...rest } = o;
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n + Math.random() * 0.7;
      const s = speed * (0.35 + Math.random() * 0.65) * u;
      spawn(kind, px, py, { vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.8 - up * u, r: lerp(size[0], size[1], Math.random()) * u, life: life * (0.7 + Math.random() * 0.6), vr: (Math.random() - 0.5) * 12, c: colors[i % colors.length], ...rest });
    }
  };
  const jump = (at, dur, h) => jumps.push({ at: T + at, dur, h });

  // ----------------------------------------------------------------- moving
  const top = u * clamp(165 + (endX / u) * 0.26, 165, 540);
  /** The pace at a point: it builds, and wavers wherever the hiker might stop. */
  function pace(at) {
    let c = lerp(Math.min(172 * u, top), top, smooth(at / (endX * 0.35 || 1)));
    for (let i = 2; i < goal; i++) {
      const d = (at - (posts[i].x - posts[i].gap)) / (50 * u);
      c *= 1 - 0.3 * Math.exp(-d * d);
    }
    return c;
  }

  let lastRegion = regionAt(startKm);
  const showBanner = (region) => {
    banner.innerHTML = `<small>Entering</small>${esc(region.name)}`;
    banner.classList.remove('show');
    void banner.offsetWidth;
    banner.classList.add('show');
    sfx.region();
    onRegion(region);
  };
  const facts = LANDMARKS.filter((l) => l.km > startKm && l.km <= startKm + travel);
  let factAt = -9;
  let factNext = null;
  const showFact = (l) => {
    factEl.innerHTML = `<span><b>${fmtKm(l.km)}</b> ${esc(l.text)}</span>`;
    factEl.classList.add('show');
    factAt = T;
    factNext = null;
  };

  const pass = (p, quiet) => {
    if (p.passed) return;
    p.passed = true;
    if (quiet) {
      p.lit = 1;
      return;
    }
    p.va += 9;
    sfx.signpost(p.i);
    burst('star', p.x, land.groundY(p.x) - 78 * u, 7, { speed: 120, up: 40, g: 260 * u, colors: [p.color, '#fff3cf'], size: [2.6, 5], life: 0.6, back: true });
  };

  function footfall() {
    sfx.step(hiker.step);
    const px = x + hiker.footX * u;
    const look = lookAt(kmAt(px));
    prints.push({ x: px, r: hiker.run });
    if (prints.length > 90) prints.shift();
    const n = 1 + Math.round(hiker.run * 3);
    for (let i = 0; i < n; i++) {
      spawn('puff', px - 4 * u, land.groundY(px) + 5 * u, {
        vx: -(16 + Math.random() * 46) * u * (0.5 + hiker.run), vy: -(8 + Math.random() * 30) * u * (0.5 + hiker.run),
        g: 30 * u, drag: 2.4, r: (3 + Math.random() * 3) * u, life: 0.5 + Math.random() * 0.3, c: land.tone(mix(look.path, '#ffffff', 0.25), 0.8),
      });
    }
  }

  /** Move everything on by one fixed step. */
  function sim(dt) {
    T += dt;
    for (let i = 0; i < events.length; i++) {
      if (events[i].at <= T) {
        const [e] = events.splice(i--, 1);
        e.f();
      }
    }
    // The walk.
    if (stage1 === 'ready' && !lost) {
      // A breath in, a dip at the knees, and off.
      hiker.squash = Math.max(0, Math.sin(clamp((T - 0.12) / 0.3, 0, 1) * Math.PI)) * 0.55;
      if (T > 0.36) {
        stage1 = 'walk';
        hiker.squash = 0;
      }
    }
    const v0 = v;
    if (stage1 === 'walk') {
      const left = endX - x;
      const want = Math.max(14 * u, Math.min(pace(x), Math.sqrt(Math.max(0, 1240 * u * left))));
      v += clamp(want - v, -1100 * u * dt, 620 * u * dt);
      x = Math.min(endX, x + v * dt);
      for (const p of posts) if (p.i < goal && x >= p.x - 22 * u) pass(p);
      const km = startKm + counted(x);
      const region = regionAt(km);
      if (region !== lastRegion) {
        lastRegion = region;
        showBanner(region);
      }
      while (facts.length && km >= facts[0].km) factNext = facts.shift();
      if (endX - x < 0.8 * u) {
        x = endX;
        v = 0;
        land1();
      }
    }
    if (factNext && T - factAt > 1.5) showFact(factNext);

    // Land, sea, or in the air between the two.
    const hop = clamp((x - hopFrom) / (hopTo - hopFrom), 0, 1);
    const ashore = land.groundY(Math.min(x, hopFrom)) + 4 * u;
    const aboard = land.waterY(Math.max(x, hopTo), T) - 9 * u;
    if (hop >= 1 && !sailing) {
      sailing = true;
      shake = 3 * u;
      burst('drop', x, land.seaY, 16, { speed: 150, up: 130, g: 620 * u, colors: ['#e9fbff', '#bfe6ee'], size: [2, 4], life: 0.7 });
      hiker.bounce.v += 90;
    }
    y = hop <= 0 ? land.groundY(x) + 4 * u : hop >= 1 ? aboard : lerp(ashore, aboard, hop);
    air = hop > 0 && hop < 1 ? 44 * 4 * hop * (1 - hop) : 0;
    let squash = stage1 === 'ready' ? hiker.squash : 0;
    for (const j of jumps) {
      const s = (T - j.at) / j.dur;
      if (s >= 0 && s <= 1) air = Math.max(air, j.h * 4 * s * (1 - s));
      else if (s > 1 && s < 1.35) squash = Math.max(squash, Math.sin(((s - 1) / 0.35) * Math.PI) * 0.4);
      else if (s < 0 && s > -0.3) squash = Math.max(squash, Math.sin((-s / 0.3) * Math.PI) * 0.45);
      if (s >= 1 && !j.done) {
        j.done = true;
        if (!sailing) burst('puff', x, y, 5, { speed: 60, up: 14, drag: 2.5, colors: [land.tone('#f1e2bd', 0.8)], size: [3, 6], life: 0.5 });
      }
    }
    hiker.air = air;
    hiker.squash = squash;
    const afoot = !sailing && hop <= 0;
    if (stage1 !== 'landed' && !lost) hiker.pose = sailing ? 'sail' : 'idle';
    const slope = afoot ? Math.atan((land.groundY(x + 9 * u) - land.groundY(x - 9 * u)) / (18 * u)) : 0;
    if (hiker.update(dt, { v: afoot ? v / u : 0, slope, wind: sailing ? 0.35 + v / (260 * u) : 0.12 }) && afoot && stage1 === 'walk') footfall();
    if (sailing && v > 90 * u && Math.random() < dt * 22 * (v / top)) {
      spawn('drop', x + 54 * u, land.seaY + 2 * u, { vx: v + (10 + Math.random() * 60) * u, vy: (-50 - Math.random() * 80) * u, g: 460 * u, r: (0.9 + Math.random() * 1.3) * u, life: 0.42, c: '#f2fdff' });
    }

    // Signs swing on a spring when the hiker goes by.
    for (const p of posts) {
      p.va += (-p.a * 190 - p.va * 6.5) * dt;
      p.a += p.va * dt * 0.1;
      p.lit += ((p.passed ? 1 : 0) - p.lit) * (1 - Math.exp(-dt * 12));
      p.pop += ((p.reached ? 1 : 0) - p.pop) * (1 - Math.exp(-dt * 9));
    }

    // The camera leads the runner, then frames the hiker with the sign.
    const k = (rate) => 1 - Math.exp(-dt * rate);
    let wantAnchor = lerp(0.4, 0.31, clamp(v / (380 * u), 0, 1));
    let wantZoom = 1;
    if (lost) {
      wantAnchor = 0.5;
      wantZoom = 1.1;
    } else if (stage1 === 'landed') {
      // Fit everything from the flag (or the pack) to the tip of the sign.
      const p = posts[goal];
      const behind = (gem ? 50 : 96) * u;
      const ahead = p.gap + (p.width * 0.55 + 6) * u;
      wantZoom = clamp((W - 10) / (behind + ahead), 0.8, H < 340 ? 1 : 1.12);
      wantAnchor = 0.5 - (ahead - behind) / (2 * W);
    }
    anchor += (wantAnchor - anchor) * k(stage1 === 'landed' ? 3.4 : 2.2);
    zoom += (wantZoom - zoom) * k(stage1 === 'landed' ? 3 : 2.6);
    const lift = sailing ? 0 : (land.groundY(x) - land.base) * 0.6;
    camY += (lift - camY) * k(3.2);
    shake *= Math.exp(-dt * 7);
    fog += ((lost ? 1 : 0) - fog) * k(3);
    raysOn += ((stage1 === 'landed' && (tier.id === 'uncharted' || (gem && chest?.open > 0.1)) ? 1 : 0) - raysOn) * k(3);

    // The tag sways behind the hiker on its pole.
    const accel = (v - v0) / dt;
    tag.vo += (-tag.o * 95 - tag.vo * 9 - accel * 0.55) * dt;
    tag.o = clamp(tag.o + tag.vo * dt, -26 * u, 26 * u);

    if (dragon) {
      // One breath of fire as it comes over the top.
      const s = T - dragon.at;
      if (s > 0.85 && s < 1.3 && Math.random() < dt * 60) {
        const h = dragonAt(s);
        const c = x - anchor * W;
        spawn('puff', c + h.x - 26 * u, h.y + 5 * u, { vx: -(150 + Math.random() * 90) * u, vy: (10 + Math.random() * 60) * u, drag: 1.6, r: (4 + Math.random() * 5) * u, life: 0.5, c: ['#ffd65a', '#ff9a3c', '#f2592b'][(Math.random() * 3) | 0], back: true });
      }
      if (s > 4.2) dragon = null;
    }

    if (chest) {
      const s = T - chest.at;
      chest.up = easeBack(clamp(s / 0.45, 0, 1));
      chest.open = easeBack(clamp((s - 0.42) / 0.4, 0, 1));
    }

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;
      if (p.age < 0) continue;
      if (p.age > p.life) {
        parts.splice(i, 1);
        continue;
      }
      const d = Math.exp(-p.drag * dt);
      p.vx *= d;
      p.vy = p.vy * d + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.floor != null && p.y > p.floor && p.vy > 0) {
        p.y = p.floor;
        p.vy *= -0.42;
        p.vx *= 0.6;
        p.vr *= 0.5;
      }
    }
  }

  // ---------------------------------------------------------------- landing
  let resolveDone;
  const donePromise = new Promise((r) => {
    resolveDone = r;
  });

  function showCard() {
    const quip = pick(QUIPS[tier.id], seed);
    card.innerHTML = `
      <div class="badge" data-tier="${tier.id}">${tierIcon(tier.id)}</div>
      <div class="r-text">
        <div class="r-name">${esc(tier.name)}</div>
        <div class="r-pts">+${tier.points} pts · ${lost ? 'went nowhere' : `${fmtKm(travel)} travelled`}</div>
        <div class="r-quip">${esc(quip)}</div>
      </div>`;
    card.dataset.tier = tier.id;
    const wait = reduced || skipped ? 0 : gem ? 1750 : tier.id === 'uncharted' ? 750 : 380;
    setTimeout(() => {
      card.classList.add('show');
      banner.classList.remove('show');
      cardFoot = card.offsetTop + card.offsetHeight;
      if (reduced) guard(render);
    }, wait);
    setTimeout(resolveDone, reduced || skipped ? 60 : gem ? 2250 : 950);
  }

  /** The hiker has arrived (or never left): the result, and a scene for the tier. */
  function land1() {
    if (stage1 === 'landed') return;
    stage1 = 'landed';
    stage.dataset.tier = tier.id;
    stage.classList.add('landed');
    onKm(startKm + travel);
    setOdo(travel);
    const quick = skipped || reduced;
    posts.forEach((p) => p.i <= goal && pass(p, quick || p.i === goal));
    if (goal >= 0) {
      posts[goal].reached = true;
      if (!quick) posts[goal].va += 6;
    }
    if (factNext) showFact(factNext);
    if (gem && !quick) dig();
    else sfx.land(tier.id);
    showCard();
    if (lost) {
      hiker.pose = 'shrug';
      return;
    }
    hiker.happy = tier.id === 'trap' ? 0 : 1;
    if (gem) {
      if (quick) openChest();
      return;
    }
    flagUp = { at: quick ? T - 9 : T + (tier.id === 'path' ? 0.3 : 0.15), x: x - 46 * u };
    if (reduced) {
      hiker.pose = tier.id === 'trap' ? 'startled' : 'idle';
      return;
    }
    scene();
  }

  /** What happens at each tier's signpost. */
  function scene() {
    const chestY = y - 70 * u;
    const palette = [posts[goal].color, '#f0b43c', '#2f8790', '#e2603f'];
    const rest = (s, pose = 'idle') => after(s, () => {
      hiker.pose = pose;
    });
    switch (tier.id) {
      case 'path':
        // Everyone else is out for a stroll here too.
        jump(0.1, 0.3, 9);
        if (sailing) {
          crowd.push({ crew: 3, from: x - 270 * u, v: 46 * u, at: T, back: true, kind: 0 });
          crowd.push({ crew: 2, swan: true, from: x + 250 * u, v: -34 * u, at: T, back: true, kind: 2 });
          break;
        }
        burst('puff', x, y, 8, { speed: 70, up: 16, drag: 2.2, colors: [land.tone('#e9d9b0', 0.8)], size: [4, 8], life: 0.8 });
        for (let i = 0; i < 3; i++) crowd.push({ walk: 1, from: x + (i === 1 ? 260 : -250 - i * 40) * u, v: (i === 1 ? -58 : 62 + i * 5) * u, at: T + 0.1 + i * 0.35, shirt: ['#e4794a', '#5a8fc4', '#e2b84a'][i], back: i !== 2, kind: i });
        break;
      case 'trap': {
        // The flash of a hundred cameras, and suddenly everyone is here.
        hiker.pose = 'startled';
        flash.animate([{ opacity: 0 }, { opacity: 0.9, offset: 0.1 }, { opacity: 0, offset: 0.35 }, { opacity: 0.8, offset: 0.5 }, { opacity: 0 }], { duration: 650 });
        shake = 5 * u;
        if (sailing) {
          crowd.push({ crew: 3, x: x + 172 * u, at: T + 0.1, back: true, kind: 0, flash: T + 0.9 });
          crowd.push({ crew: 3, x: x - 116 * u, at: T + 0.22, back: true, kind: 3, flash: T + 1.3 });
          crowd.push({ crew: 2, swan: true, x: x + 138 * u, at: T + 0.4, kind: 1, flash: T + 1.1 });
        }
        const spots = sailing ? [] : [[-92, 1], [-58, 1], [48, 1], [82, 1], [128, 1], [168, 1], [-128, 1], [-122, 0], [66, 0], [112, 0], [150, 0]];
        spots.forEach(([d, back], i) => crowd.push({ x: x + d * u, at: T + 0.12 + i * 0.055, shirt: SHIRTS[i % 6], back: !!back, kind: i, flash: T + 0.7 + Math.random() * 1.6 }));
        after(0.5, () => {
          hiker.look = -0.4;
        });
        after(1, () => {
          hiker.look = 0.3;
        });
        break;
      }
      case 'trod':
        hiker.pose = 'cheer';
        jump(0.05, 0.4, 20);
        rest(0.75);
        burst('star', x, chestY, 14, { speed: 190, up: 60, g: 320 * u, colors: palette, life: 0.8 });
        spawn('ring', x, chestY, { r: 60 * u, life: 0.7, c: posts[goal].color });
        break;
      case 'scenic':
        hiker.pose = 'cheer';
        jump(0.05, 0.38, 20);
        jump(0.47, 0.38, 24);
        rest(1.05, 'look');
        burst('star', x, chestY, 22, { speed: 230, up: 90, g: 300 * u, colors: palette, life: 1 });
        [0, 0.14].forEach((d) => after(d, () => spawn('ring', x, chestY, { r: 78 * u, life: 0.8, c: posts[goal].color })));
        birds = { at: T + 0.25 };
        break;
      case 'remote':
        hiker.pose = 'cheer';
        jump(0.05, 0.4, 24);
        jump(0.5, 0.42, 30);
        jump(0.97, 0.36, 16);
        rest(1.5);
        shake = 9 * u;
        burst('star', x, chestY, 24, { speed: 260, up: 110, g: 300 * u, colors: palette, life: 1.1 });
        [0, 0.12, 0.24].forEach((d) => after(d, () => spawn('ring', x, chestY, { r: 92 * u, life: 0.8, c: posts[goal].color })));
        [[-0.16, 0.36, 0.15], [0.3, 0.3, 0.45], [0.06, 0.24, 0.8]].forEach(([a, b, d], i) => after(d, () => firework(a, b, palette[i])));
        break;
      case 'uncharted':
        hiker.pose = 'cheer';
        jump(0.05, 0.44, 30);
        jump(0.55, 0.46, 38);
        jump(1.08, 0.4, 24);
        after(1.6, () => {
          hiker.pose = 'look';
          hiker.look = 0.8;
        });
        shake = 15 * u;
        flash.classList.add('gold');
        flash.animate([{ opacity: 0 }, { opacity: 0.6, offset: 0.1 }, { opacity: 0 }], { duration: 620, easing: 'ease-out' });
        rumble(document.querySelector('main') || document.body, 6, 500);
        burst('star', x, chestY, 38, { speed: 320, up: 130, g: 280 * u, colors: palette, size: [3, 7], life: 1.4 });
        [0, 0.1, 0.2, 0.3].forEach((d) => after(d, () => spawn('ring', x, chestY, { r: 120 * u, life: 0.9, c: posts[goal].color })));
        [[-0.2, 0.34, 0.2], [0.34, 0.28, 0.5], [0.05, 0.2, 0.85], [-0.3, 0.22, 1.2], [0.24, 0.36, 1.5]].forEach(([a, b, d], i) => after(d, () => firework(a, b, palette[i % 4], 1.25)));
        dragon = { at: T + 0.35 };
        confetti();
        break;
      default:
    }
  }

  const firework = (ax, ay, color, size = 1) => {
    const px = x + ax * W;
    const py = H * ay + camY;
    spawn('ring', px, py, { r: 34 * u * size, life: 0.5, c: color, back: true });
    burst('spark', px, py, 26, { speed: 190 * size, colors: [color, '#fff3cf', color], drag: 1.6, g: 70 * u, life: 1.1, size: [1.4, 2.4], back: true });
  };

  /** Three strokes of the shovel, and up comes the chest. */
  function dig() {
    hiker.pose = 'dig';
    const gx = x + 44 * u;
    const soil = sailing ? ['#e9fbff', '#bfe6ee'] : ['#8a6a3d', '#a98552', '#6b4e2c'].map((c) => land.tone(c, 0.8));
    const STROKE = 0.36;
    for (let i = 0; i < 3; i++) {
      after(i * STROKE + STROKE * 0.38, () => {
        shake = (4 + i * 2) * u;
        sfx.dig();
        burst(sailing ? 'drop' : 'dirt', gx, y, 9, { speed: 110, up: 190, g: 900 * u, colors: soil, size: [2.4, 5], life: 0.75 });
      });
    }
    digging = { at: T, stroke: STROKE, n: 3 };
    after(3 * STROKE, () => {
      digging = null;
      hiker.digAt = 0;
      openChest();
    });
  }
  let digging = null;

  function openChest() {
    const gx = x + 48 * u;
    chest = { at: skipped || reduced ? T - 9 : T, x: gx, up: 0, open: 0 };
    hiker.pose = reduced ? 'idle' : 'cheer';
    if (reduced) {
      chest.up = 1;
      chest.open = 1;
      raysOn = 1;
      return;
    }
    if (!skipped) sfx.land('gem');
    shake = 5 * u;
    burst(sailing ? 'drop' : 'dirt', gx, y, 12, { speed: 150, up: 170, g: 900 * u, colors: ['#8a6a3d', '#a98552'], size: [2.4, 5], life: 0.7 });
    jump(0.45, 0.42, 30);
    jump(0.95, 0.42, 34);
    jump(1.45, 0.36, 18);
    after(2.1, () => {
      hiker.pose = 'idle';
    });
    after(0.45, () => {
      flash.classList.add('gold');
      flash.animate([{ opacity: 0 }, { opacity: 0.62, offset: 0.1 }, { opacity: 0 }], { duration: 640, easing: 'ease-out' });
      shake = 14 * u;
      rumble(document.querySelector('main') || document.body, 6, 500);
      for (let i = 0; i < 46; i++) {
        spawn('coin', gx, y - 30 * u, { age: -Math.random() * 0.7, vx: (Math.random() - 0.5) * 330 * u, vy: -(260 + Math.random() * 330) * u, g: 900 * u, r: (3.6 + Math.random() * 2.6) * u, vr: 9 + Math.random() * 9, life: 2.3 + Math.random(), floor: y + (4 + Math.random() * 12) * u, c: ['#f6d36b', '#e9bd45', '#ffe79a'][i % 3] });
      }
      burst('star', gx, y - 40 * u, 26, { speed: 280, up: 150, g: 260 * u, colors: ['#ffe79a', '#f6d36b', '#fffaf0'], size: [3, 7], life: 1.4 });
      [0, 0.12, 0.24].forEach((d) => after(d, () => spawn('ring', gx, y - 30 * u, { r: 110 * u, life: 0.9, c: '#f6d36b' })));
      confetti(90, true);
    });
  }

  // ---------------------------------------------------------------- drawing
  /** Words, the right way round even when the walk is mirrored. */
  const words = (text, px, py, align = 'center') => {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(dir, 1);
    ctx.textAlign = align === 'center' ? 'center' : (align === 'start') === dir > 0 ? 'left' : 'right';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  const outlined = (fill, w = 1.8) => {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = w;
    ctx.strokeStyle = land.tone(INK, 1);
    ctx.stroke();
  };

  function drawSign(p, cam) {
    const sx = p.x - cam;
    if (sx < -130 * u || sx > W + 130 * u) return;
    const afloat = p.x > seaX - 30 * u;
    const gy = afloat ? land.waterY(p.x, T) + 4 * u : land.groundY(p.x) - 3 * u;
    // After dark the lantern picks out the signs already passed.
    const tone = (c) => (night ? mix(land.tone(c, 1), c, 0.25 + 0.5 * p.lit) : c);
    ctx.save();
    ctx.translate(sx, gy);
    ctx.scale(u, u);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (afloat) ctx.rotate(Math.sin(T * 1.6 + p.i) * 0.05);
    else {
      ctx.beginPath();
      ctx.ellipse(3, 1, 15, 3.4, 0, 0, TAU);
      ctx.fillStyle = 'rgba(40,26,8,.22)';
      ctx.fill();
    }
    ctx.rotate(p.a);
    // The post, with a second plank pointing back the way we came.
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.lineTo(-3.4, -99);
    ctx.lineTo(0, -103);
    ctx.lineTo(3.4, -99);
    ctx.lineTo(4, 2);
    ctx.closePath();
    outlined(tone('#8a5c36'));
    if (afloat) {
      ctx.beginPath();
      ctx.moveTo(-21, 6);
      ctx.quadraticCurveTo(-22, -13, -11, -15);
      ctx.lineTo(11, -15);
      ctx.quadraticCurveTo(22, -13, 21, 6);
      ctx.closePath();
      outlined(tone('#d8452f'));
      ctx.fillStyle = tone('#fffaf0');
      ctx.fillRect(-20.4, -7, 40.8, 6);
    }
    const s = 1 + p.pop * 0.1 + (p.reached ? Math.sin(T * 5) * 0.012 : 0);
    ctx.translate(0, -76);
    ctx.scale(s, s);
    const w = p.width;
    const board = () => {
      ctx.beginPath();
      ctx.moveTo(-w / 2, -18);
      ctx.lineTo(w / 2 - 14, -18);
      ctx.lineTo(w / 2 + 2, 0);
      ctx.lineTo(w / 2 - 14, 18);
      ctx.lineTo(-w / 2, 18);
      ctx.quadraticCurveTo(-w / 2 + 3, 0, -w / 2, -18);
      ctx.closePath();
    };
    if (p.pop > 0.02) {
      // A glow around the sign the hiker reached.
      ctx.save();
      ctx.globalAlpha = p.pop * (0.55 + 0.25 * Math.sin(T * 5));
      board();
      ctx.lineWidth = 13;
      ctx.strokeStyle = alpha(p.color, 0.55);
      ctx.stroke();
      ctx.restore();
    }
    board();
    outlined(tone(mix('#a08a6e', '#bd8650', p.lit)), 2);
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(60,34,10,.2)';
    ctx.lineWidth = 1.2;
    for (const [a, b] of [[-9, 2], [1, -2], [10, 1.4]]) {
      ctx.beginPath();
      ctx.moveTo(-w / 2, a);
      ctx.bezierCurveTo(-w / 6, a + b, w / 6, a - b, w / 2, a + b * 0.5);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,240,200,.16)';
    ctx.fillRect(-w / 2, -18, w, 7);
    ctx.restore();
    if (p.pop > 0.02) {
      board();
      ctx.globalAlpha = p.pop;
      ctx.lineWidth = 3;
      ctx.strokeStyle = p.color;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Tier badge and words.
    const bx = -w / 2 + 19;
    ctx.beginPath();
    ctx.arc(bx, 0, 12.4, 0, TAU);
    outlined(mix(tone('#fbf3e2'), p.color, p.lit), 1.8);
    const icon = icons.get(p.tier.id + (p.lit > 0.5 ? 'on' : 'off'));
    if (icon) {
      ctx.save();
      ctx.translate(bx, 0);
      ctx.scale(dir, 1);
      ctx.drawImage(icon, -8.6, -8.6, 17.2, 17.2);
      ctx.restore();
    }
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${p.size}px ${SANS}`;
    ctx.fillStyle = 'rgba(50,26,6,.5)';
    words(p.name, bx + 18, -4.4, 'start');
    ctx.fillStyle = tone(mix('#f4ead8', '#fffaf0', p.lit));
    words(p.name, bx + 18, -5.4, 'start');
    ctx.font = `700 9.6px ${SANS}`;
    words(p.pts, bx + 18, 7.6, 'start');
    ctx.restore();
  }

  /** The stone where this leg of the day began. */
  function drawStart(cam) {
    const sx = -72 * u - cam;
    if (sx < -120 * u || lost && W < 300) return;
    if (seaX < 0) return;
    ctx.save();
    ctx.translate(sx, land.groundY(-72 * u) - 5 * u);
    ctx.scale(u, u);
    ctx.lineJoin = 'round';
    ctx.font = `800 10px ${SANS}`;
    const w = Math.max(40, ctx.measureText(startText).width + 18);
    ctx.beginPath();
    ctx.moveTo(-w / 2, 2);
    ctx.lineTo(-w / 2, -22);
    ctx.quadraticCurveTo(-w / 2, -36, 0, -36);
    ctx.quadraticCurveTo(w / 2, -36, w / 2, -22);
    ctx.lineTo(w / 2, 2);
    ctx.closePath();
    outlined(land.tone('#cfc6b4', 1), 1.9);
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 5, -7);
    ctx.lineTo(w / 2 - 5, -7);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(70,58,40,.45)';
    ctx.stroke();
    ctx.fillStyle = land.tone('#4a3b28', 1);
    ctx.textBaseline = 'middle';
    words(startText, 0, -17.5);
    ctx.restore();
  }

  function drawCairns(cam) {
    for (const l of LANDMARKS) {
      if (l.km <= startKm + 12) continue;
      const lx = xAt(l.km);
      const sx = lx - cam;
      if (sx < -40 * u || sx > W + 40 * u || lx > seaX - 70 * u || posts.some((p) => Math.abs(p.x - lx) < 40 * u)) continue;
      const im = land.sprite('cairn', 0.8 * u, 'side', '#ffffff', 0);
      ctx.drawImage(im.img, sx - im.ox, land.groundY(lx) - 4 * u - im.oy, im.w, im.h);
    }
  }

  function drawFlag(cam) {
    const s = T - flagUp.at;
    if (s < 0) return;
    const fall = clamp(s / 0.2, 0, 1);
    const drop = (1 - fall * fall) * -90;
    const wob = s > 0.2 ? Math.exp(-(s - 0.2) * 6) * Math.sin((s - 0.2) * 30) * 0.22 : 0;
    const afloat = flagUp.x > seaX - 30 * u;
    ctx.save();
    // At sea it flies from the boat instead.
    ctx.translate(flagUp.x - cam, afloat ? y + 2 * u : land.groundY(flagUp.x) + 2 * u);
    ctx.scale(u, u);
    ctx.translate(0, drop);
    ctx.rotate(wob - 0.04);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [lw, c] of [[6, land.tone(INK, 1)], [3.2, land.tone('#c8a063', 1)]]) {
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, -88);
      ctx.lineWidth = lw;
      ctx.strokeStyle = c;
      ctx.stroke();
    }
    const color = posts[goal].color;
    const grow = easeBack(clamp((s - 0.12) / 0.4, 0, 1));
    const len = 47 * grow;
    const N = 10;
    const wave = (k) => Math.sin(T * 7 - k * 4.6) * 4.6 * k;
    const edge = (k, bottom) => [-len * k, (bottom ? -56 : -87) + wave(k) + (bottom ? -1 : 1) * k * 2.5];
    ctx.beginPath();
    for (let i = 0; i <= N; i++) ctx.lineTo(...edge(i / N, false));
    ctx.lineTo(-len * 0.8, -71.5 + wave(0.8));
    for (let i = N; i >= 0; i--) ctx.lineTo(...edge(i / N, true));
    ctx.closePath();
    outlined(color, 2);
    ctx.save();
    ctx.clip();
    for (let i = 0; i < N; i++) {
      const shade = Math.cos(T * 7 - ((i + 0.5) / N) * 4.6);
      ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${(shade * 0.16).toFixed(3)})` : `rgba(0,0,0,${(-shade * 0.16).toFixed(3)})`;
      ctx.fillRect((-len * (i + 1)) / N, -100, len / N + 0.6, 60);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, -90, 4, 0, TAU);
    outlined('#f0b43c', 1.6);
    if (grow > 0.7) {
      ctx.translate(-len * 0.41, -71 + wave(0.42));
      ctx.rotate(-Math.cos(T * 7 - 0.42 * 4.6) * 0.16);
      ctx.font = `800 15px ${SANS}`;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,.28)';
      words(flagText, 0, 1.6);
      ctx.fillStyle = '#ffffff';
      words(flagText, 0, 0.5);
    }
    ctx.restore();
  }

  /** Someone else on the trail: out walking, or taking a photo of everything. */
  function drawTourist(c, cam) {
    const s = T - c.at;
    if (s < 0) return;
    if (c.crew) {
      drawTrippers(c, s, cam);
      return;
    }
    const px = c.walk ? c.from + c.v * s : c.x;
    const sx = px - cam;
    if (sx < -60 * u || sx > W + 60 * u) return;
    const k = (c.back ? 0.8 : 0.92) * u;
    const face = c.walk ? Math.sign(c.v) : Math.sign(x - c.x) || 1;
    const grow = c.walk ? 1 : easeBack(s / 0.32);
    drawPerson(c, sx, land.groundY(px) + (c.back ? -4 : 13) * u, k * face * grow, k * grow, c.walk ? s * 7.4 : 0);
  }

  /** The same crowd at sea, on a sightseeing boat or a pedal swan. */
  function drawTrippers(c, s, cam) {
    const way = Math.sign(c.v || x - c.x) || 1;
    // They sail by, or race in from the side and stop.
    const px = c.v ? c.from + c.v * s : c.x - way * 230 * u * (1 - smooth(s / 0.9)) ** 2;
    const sx = px - cam;
    if (sx < -110 * u || sx > W + 110 * u) return;
    const tone = (col) => land.tone(col, c.back ? 0.86 : 1);
    const k = (c.swan ? 0.74 : 0.82) * u;
    ctx.save();
    ctx.translate(sx, land.waterY(px, T) + (c.back ? -2 : 10) * u);
    ctx.rotate(Math.sin(T * 1.7 + c.kind) * 0.03);
    ctx.scale(k * way, k);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const crew = (spots, foot) => spots.forEach((d, i) => {
      const n = c.kind + i;
      drawPerson({ kind: n, shirt: SHIRTS[n % 6], back: c.back, walk: !!c.v, flash: c.flash + i * 0.45 }, d, foot, 1, 1, 0, true);
    });
    if (c.swan) {
      // The tail, the two pedalling, then the body and its long neck.
      ctx.beginPath();
      ctx.moveTo(-50, -16);
      ctx.quadraticCurveTo(-72, -22, -76, -42);
      ctx.quadraticCurveTo(-52, -40, -34, -24);
      ctx.closePath();
      outlined(tone('#f3efe6'), 2);
      crew([-26, 8], 16);
      ctx.beginPath();
      ctx.moveTo(-60, -20);
      ctx.quadraticCurveTo(-20, -34, 26, -24);
      ctx.quadraticCurveTo(48, -20, 46, -48);
      ctx.quadraticCurveTo(44, -66, 36, -78);
      ctx.quadraticCurveTo(30, -96, 48, -99);
      ctx.quadraticCurveTo(62, -99, 64, -86);
      ctx.quadraticCurveTo(58, -82, 54, -80);
      ctx.quadraticCurveTo(68, -58, 66, -32);
      ctx.quadraticCurveTo(64, 10, 34, 13);
      ctx.lineTo(-34, 13);
      ctx.quadraticCurveTo(-60, 10, -60, -20);
      ctx.closePath();
      outlined(tone('#fffdf6'), 2.2);
      ctx.beginPath();
      ctx.moveTo(62, -91);
      ctx.quadraticCurveTo(76, -88, 80, -80);
      ctx.quadraticCurveTo(68, -78, 58, -82);
      ctx.closePath();
      outlined(tone('#f0932e'), 1.7);
      ctx.fillStyle = tone(INK);
      ctx.beginPath();
      ctx.arc(52, -91, 2.3, 0, TAU);
      ctx.fill();
      // A folded wing.
      ctx.beginPath();
      ctx.moveTo(-48, -14);
      ctx.quadraticCurveTo(-10, -28, 24, -10);
      ctx.quadraticCurveTo(0, 8, -48, -14);
      ctx.closePath();
      outlined(tone('#ece5d6'), 1.8);
    } else {
      const poles = () => {
        for (const d of [-52, 54]) {
          for (const [w, col] of [[5, INK], [2.6, '#e9e2d2']]) {
            ctx.beginPath();
            ctx.moveTo(d, -20);
            ctx.lineTo(d, -110);
            ctx.lineWidth = w;
            ctx.strokeStyle = tone(col);
            ctx.stroke();
          }
        }
      };
      poles();
      crew([-32, 0, 32], 8);
      // A stripy awning with a scalloped edge.
      ctx.beginPath();
      ctx.moveTo(-64, -108);
      ctx.quadraticCurveTo(0, -140, 66, -108);
      for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(66 - 26 * i - 13, -97, 66 - 26 * (i + 1), -108);
      ctx.closePath();
      outlined(tone('#fff6e2'), 2);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = tone(SHIRTS[c.kind % 6]);
      for (let i = 0; i < 5; i += 2) ctx.fillRect(-64 + 26 * i, -142, 26, 50);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(-68, -26);
      ctx.lineTo(74, -30);
      ctx.quadraticCurveTo(66, 10, 42, 15);
      ctx.lineTo(-50, 15);
      ctx.quadraticCurveTo(-66, 10, -68, -26);
      ctx.closePath();
      outlined(tone('#fbf3e0'), 2.2);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = tone(SHIRTS[c.kind % 6]);
      ctx.fillRect(-80, 1, 170, 20);
      ctx.fillRect(-80, -34, 170, 9);
      ctx.restore();
      // Life rings along the side.
      for (const d of [-30, 26]) {
        for (const [w, col] of [[7.6, INK], [4.6, '#ffffff']]) {
          ctx.beginPath();
          ctx.arc(d, -11, 6, 0, TAU);
          ctx.lineWidth = w;
          ctx.strokeStyle = tone(col);
          ctx.stroke();
        }
        ctx.lineWidth = 4.6;
        ctx.strokeStyle = tone('#e4572e');
        for (let q = 0; q < 4; q++) {
          ctx.beginPath();
          ctx.arc(d, -11, 6, q * TAU / 4, q * TAU / 4 + 0.6);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function drawPerson(c, px, py, kx, ky, step, afloat = false) {
    const tone = (col) => land.tone(col, c.back ? 0.8 : 1);
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(kx, ky);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (!afloat) {
      ctx.beginPath();
      ctx.ellipse(0, 1, 14, 3, 0, 0, TAU);
      ctx.fillStyle = 'rgba(40,26,8,.2)';
      ctx.fill();
    }
    const bob = c.walk ? Math.abs(Math.sin(step)) * -2 : Math.sin(T * 5 + c.kind) * 0.8;
    const line = tone(INK);
    const limb = (pts, w, col) => {
      for (const [lw, cc] of [[w + 3, line], [w, tone(col)]]) {
        ctx.beginPath();
        pts.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q)));
        ctx.lineWidth = lw;
        ctx.strokeStyle = cc;
        ctx.stroke();
      }
    };
    const skin = ['#f2c69c', '#c98f63', '#8d5b3c', '#e8b184'][c.kind % 4];
    for (const q of [Math.PI, 0]) {
      const a = Math.sin(step + q) * (c.walk ? 12 : 0) + (c.walk ? 0 : q ? -4 : 4);
      const up = c.walk ? Math.max(0, Math.cos(step + q)) * 5 : 0;
      limb([[q ? -2 : 2, -34 + bob], [a * 0.5 + 1, -18], [a, -4 - up]], 5, skin);
      ctx.beginPath();
      ctx.roundRect(a - 4, -5 - up, 12, 6, 2.4);
      outlined(tone('#5a4636'), 1.5);
    }
    ctx.beginPath();
    ctx.roundRect(-9.5, -43 + bob, 19, 15, 3);
    outlined(tone('#d9c79c'), 1.7);
    if (c.walk) limb([[-3, -60 + bob], [-3 - Math.sin(step) * 8, -44 + bob]], 5, skin);
    ctx.beginPath();
    ctx.moveTo(-10.5, -39 + bob);
    ctx.lineTo(-9.5, -60 + bob);
    ctx.quadraticCurveTo(-8, -67 + bob, 0, -67 + bob);
    ctx.quadraticCurveTo(8, -67 + bob, 9.5, -60 + bob);
    ctx.lineTo(10.5, -39 + bob);
    ctx.closePath();
    outlined(tone(c.shirt), 1.8);
    ctx.fillStyle = 'rgba(255,255,255,.42)';
    for (const [a, b] of [[-5, -58], [4, -54], [-3, -48], [5, -44]]) {
      ctx.beginPath();
      ctx.arc(a, b + bob, 1.7, 0, TAU);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(1, -77 + bob, 10.4, 0, TAU);
    outlined(tone(skin), 1.7);
    // Sunglasses and a sun hat or cap.
    ctx.fillStyle = line;
    ctx.beginPath();
    ctx.roundRect(3.4, -80 + bob, 8.4, 4.6, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(7, -72 + bob, 3, 0.2, Math.PI - 0.6);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = line;
    ctx.stroke();
    ctx.beginPath();
    if (c.kind % 2) {
      ctx.ellipse(1, -83.4 + bob, 15, 3.4, -0.05, 0, TAU);
      outlined(tone('#f6ead0'), 1.5);
      ctx.beginPath();
      ctx.moveTo(-8, -84 + bob);
      ctx.quadraticCurveTo(-7, -94 + bob, 1, -94 + bob);
      ctx.quadraticCurveTo(9, -94 + bob, 10, -84 + bob);
      ctx.closePath();
      outlined(tone('#f6ead0'), 1.6);
    } else {
      ctx.moveTo(-9.6, -80 + bob);
      ctx.quadraticCurveTo(-9, -90 + bob, 1, -90 + bob);
      ctx.quadraticCurveTo(10, -90 + bob, 11, -82 + bob);
      ctx.lineTo(18, -81 + bob);
      ctx.lineTo(17, -79 + bob);
      ctx.closePath();
      outlined(tone(c.shirt), 1.6);
    }
    if (c.walk) limb([[2, -60 + bob], [2 + Math.sin(step) * 9, -44 + bob]], 5, skin);
    else {
      limb([[-4, -58 + bob], [8, -56 + bob], [15, -69 + bob]], 5, skin);
      ctx.beginPath();
      ctx.roundRect(9, -80 + bob, 17, 12, 2.4);
      outlined(tone('#3b3e46'), 1.6);
      ctx.beginPath();
      ctx.arc(20, -74 + bob, 3.7, 0, TAU);
      outlined(tone('#9cc3cf'), 1.4);
      const f = (T - c.flash) % 1.9;
      if (f > 0 && f < 0.22) {
        const r = 34 * Math.sin((f / 0.22) * Math.PI);
        const g = ctx.createRadialGradient(24, -78, 0, 24, -78, Math.max(1, r));
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.3, 'rgba(255,255,255,.75)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(24 - r, -78 - r, r * 2, r * 2);
      }
    }
    ctx.restore();
  }

  function drawChest(cam) {
    const tone = (c) => land.tone(c, 1);
    const gx = chest.x - cam;
    const gy = y + 7 * u;
    // The X dug in the ground.
    if (!sailing) {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.scale(u, u);
      ctx.beginPath();
      ctx.ellipse(0, 0, 40, 8, 0, 0, TAU);
      ctx.fillStyle = tone('#7a5b34');
      ctx.fill();
      ctx.lineCap = 'round';
      ctx.lineWidth = 5.4;
      ctx.strokeStyle = tone('#d23a2a');
      ctx.beginPath();
      ctx.moveTo(-32, -5);
      ctx.lineTo(32, 5.4);
      ctx.moveTo(32, -5);
      ctx.lineTo(-32, 5.4);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(gx - 120 * u, -H, 240 * u, H + gy + 3 * u);
    ctx.clip();
    ctx.translate(gx, gy + lerp(52, 0, chest.up) * u);
    ctx.scale(u, u);
    ctx.lineJoin = 'round';
    const lid = chest.open * 1.95;
    if (chest.open > 0.05) {
      const g = ctx.createRadialGradient(0, -30, 4, 0, -30, 88);
      g.addColorStop(0, `rgba(255,236,150,${0.85 * clamp(chest.open, 0, 1)})`);
      g.addColorStop(1, 'rgba(255,214,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-90, -118, 180, 176);
    }
    const drawLid = () => {
      ctx.save();
      ctx.translate(-29, -28);
      ctx.rotate(-lid);
      ctx.beginPath();
      ctx.moveTo(-1, 0);
      ctx.quadraticCurveTo(0, -19, 29, -20);
      ctx.quadraticCurveTo(58, -19, 59, 0);
      ctx.closePath();
      outlined(tone('#a0652f'), 2);
      ctx.strokeStyle = tone('#e0b13a');
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(9, -1);
      ctx.quadraticCurveTo(9.5, -13, 11, -15.4);
      ctx.moveTo(49, -1);
      ctx.quadraticCurveTo(48.5, -13, 47, -15.4);
      ctx.stroke();
      ctx.restore();
    };
    drawLid();
    if (chest.open > 0.2) {
      // The gold, heaped over the rim.
      ctx.beginPath();
      ctx.moveTo(-26, -26);
      ctx.quadraticCurveTo(-14, -42, 2, -40);
      ctx.quadraticCurveTo(18, -44, 26, -26);
      ctx.closePath();
      outlined('#f3c94f', 1.8);
      for (const [a, b] of [[-14, -31], [-5, -36], [5, -33], [14, -35], [-1, -29], [19, -29], [-20, -28]]) {
        ctx.beginPath();
        ctx.arc(a, b, 4, 0, TAU);
        ctx.fillStyle = '#ffe48a';
        ctx.fill();
        ctx.strokeStyle = '#b8862b';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
    ctx.beginPath();
    ctx.roundRect(-30, -28, 60, 30, 3);
    outlined(tone('#a0652f'), 2);
    ctx.strokeStyle = 'rgba(60,30,8,.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-29, -18);
    ctx.lineTo(29, -18);
    ctx.moveTo(-29, -9);
    ctx.lineTo(29, -9);
    ctx.stroke();
    ctx.fillStyle = tone('#e0b13a');
    ctx.fillRect(-22, -27, 5, 28);
    ctx.fillRect(17, -27, 5, 28);
    ctx.beginPath();
    ctx.roundRect(-5.4, -26, 10.8, 11.6, 2);
    outlined(tone('#f1cf5f'), 1.5);
    ctx.beginPath();
    ctx.arc(0, -21.4, 1.8, 0, TAU);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.restore();
  }

  function drawBoat(px, py, hull) {
    const tone = (c) => land.tone(c, 1);
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(u, u);
    ctx.rotate(Math.sin(T * 1.9) * 0.035 + clamp(v / (6000 * u), 0, 0.06) * -1);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (!hull) {
      // Mast and sail, behind the hiker.
      for (const [w, c] of [[6.4, INK], [3.6, '#9a6d3d']]) {
        ctx.beginPath();
        ctx.moveTo(34, 0);
        ctx.lineTo(34, -146);
        ctx.lineWidth = w;
        ctx.strokeStyle = tone(c);
        ctx.stroke();
      }
      const puff = 9 + clamp(v / (30 * u), 0, 12) + Math.sin(T * 2.2) * 1.6;
      ctx.beginPath();
      ctx.moveTo(33, -142);
      ctx.quadraticCurveTo(-20 - puff, -84, -40, -34);
      ctx.quadraticCurveTo(-4, -22, 33, -28);
      ctx.closePath();
      outlined(tone('#fff4dc'), 2);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = tone('#e2603f');
      ctx.fillRect(-60, -74, 100, 16);
      ctx.fillStyle = 'rgba(90,60,30,.1)';
      ctx.fillRect(10, -150, 30, 130);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(34, -146);
      ctx.quadraticCurveTo(20, -150 + Math.sin(T * 8) * 3, 8, -143 + Math.sin(T * 8 + 1) * 3);
      ctx.lineTo(34, -136);
      ctx.closePath();
      outlined(tone('#f0b23a'), 1.6);
    } else {
      ctx.beginPath();
      ctx.moveTo(-52, -20);
      ctx.quadraticCurveTo(0, -9, 62, -26);
      ctx.quadraticCurveTo(54, 14, 26, 16);
      ctx.lineTo(-30, 16);
      ctx.quadraticCurveTo(-50, 12, -52, -20);
      ctx.closePath();
      outlined(tone('#a0652f'), 2.2);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = tone('#2f8790');
      ctx.fillRect(-60, 3, 130, 20);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(-50, -11);
      ctx.quadraticCurveTo(0, 0, 58, -16);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = tone('#e6c38a');
      ctx.stroke();
      const go = clamp(v / (260 * u), 0, 1);
      if (go > 0.05) {
        // White water: curling off the bow, trailing from the stern.
        ctx.strokeStyle = `rgba(242,253,255,${0.85 * go})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(56, 3);
        ctx.quadraticCurveTo(66, -4 - go * 5, 74, 4);
        ctx.moveTo(48, 7);
        ctx.quadraticCurveTo(58, 2 - go * 3, 64, 8);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const k = (T * 1.7 + i / 4) % 1;
          ctx.globalAlpha = (1 - k) * go;
          ctx.lineWidth = 2.6 * (1 - k * 0.6);
          ctx.beginPath();
          ctx.moveTo(-48 - k * 92, 6 + (i % 2) * 5);
          ctx.quadraticCurveTo(-58 - k * 92, 1 + (i % 2) * 5, -70 - k * 104, 6 + (i % 2) * 5);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function drawRays(cx, cy, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(T * 0.35);
    const r = 210 * u;
    const g = ctx.createRadialGradient(0, 0, 14 * u, 0, 0, r);
    g.addColorStop(0, alpha(color, 0.6 * raysOn));
    g.addColorStop(1, alpha(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
      const a = (TAU * i) / 14;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }

  function drawBirds() {
    const s = T - birds.at;
    if (s < 0 || s > 7) return;
    ctx.lineCap = 'round';
    ctx.strokeStyle = night ? '#b9c6ea' : '#4a3b2c';
    for (let i = 0; i < 7; i++) {
      const row = Math.ceil(i / 2);
      const px = -30 * u + s * 105 * u - row * 17 * u;
      const py = H * 0.42 + camY - s * 13 * u + (i % 2 ? -1 : 1) * row * 10 * u + Math.sin(s * 2 + i) * 3 * u;
      const f = Math.sin(s * 13 + i * 0.8) * 5 * u;
      ctx.lineWidth = 2.1 * u;
      ctx.beginPath();
      ctx.moveTo(px - 9 * u, py - f);
      ctx.quadraticCurveTo(px - 3.6 * u, py - 4 * u, px, py);
      ctx.quadraticCurveTo(px + 3.6 * u, py - 4 * u, px + 9 * u, py - f);
      ctx.stroke();
    }
  }

  /** Where the dragon's head is on the stage, `s` seconds into its flight. */
  function dragonAt(s) {
    const k = s / 2.5;
    return {
      x: W + 60 * u - k * (W + 190 * u),
      y: H * (0.56 - 0.13 * Math.sin(clamp(k * 1.05, 0, 1) * Math.PI) ** 0.8) + Math.sin(s * 5.2) * 9 * u + camY,
    };
  }

  /** Here be dragons: it comes over the hills, body rippling behind the head. */
  function drawDragon() {
    const s = T - dragon.at;
    if (s < 0) return;
    const N = 26;
    const body = [];
    for (let i = 0; i < N; i++) {
      // Each part passes where the head was a moment ago, with a ripple on top.
      const q = dragonAt(s - i * 0.031);
      body.push([q.x, q.y + Math.sin(s * 7 - i * 0.52) * i * 0.42 * u]);
    }
    if (body[N - 1][0] < -40 * u) return;
    const width = (i) => (i < 5 ? lerp(9, 13, i / 5) : i < 10 ? lerp(13, 14.5, (i - 5) / 5) : lerp(14.5, 2.4, ((i - 10) / (N - 11)) ** 0.8)) * u;
    const tone = (c) => land.tone(c, 0.8);
    const dark = tone('#2e1d4d');
    const angle = (i) => {
      const a = body[Math.max(0, i - 1)];
      const b = body[Math.min(N - 1, i + 1)];
      return Math.atan2(a[1] - b[1], a[0] - b[0]);
    };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    /** A wing on a two-part bone, three fingers holding the skin. */
    const wing = (i, far) => {
      const [bx, by] = body[i];
      const flap = Math.sin(s * 10.5 + (far ? 0.5 : 0));
      ctx.save();
      ctx.translate(bx, by - 4 * u);
      ctx.scale(u, u);
      ctx.rotate(clamp(angle(i) + Math.PI, -0.5, 0.5) * 0.6);
      const up = lerp(0.52, -1.12, flap * 0.5 + 0.5);
      const elbow = [Math.cos(up) * 25 * (far ? 0.7 : 1) + 4, Math.sin(up) * 34];
      const out = up * 0.72 - (flap > 0 ? 0.12 : -0.2);
      const tip = [elbow[0] + Math.cos(out) * 50, elbow[1] + Math.sin(out) * 46];
      const mid = [elbow[0] + Math.cos(out + 0.55) * 44, elbow[1] + Math.sin(out + 0.55) * 40 + 6];
      const low = [elbow[0] + Math.cos(out + 1.15) * 34 + 2, elbow[1] + Math.sin(out + 1.15) * 32 + 9];
      const dip = (a, b) => ctx.quadraticCurveTo((a[0] + b[0]) / 2 - 6, (a[1] + b[1]) / 2 - 7, b[0], b[1]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(...elbow);
      ctx.lineTo(...tip);
      dip(tip, mid);
      dip(mid, low);
      dip(low, [26, 5]);
      ctx.closePath();
      ctx.fillStyle = tone(far ? '#6f4fae' : '#9d7be0');
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = dark;
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const q of [mid, low]) {
        ctx.moveTo(...elbow);
        ctx.lineTo(...q);
      }
      ctx.stroke();
      ctx.restore();
    };
    wing(6, true);
    // Body: outline, scales, belly.
    const tube = (extra, color, dy = 0, from = 0, to = N - 1) => {
      ctx.strokeStyle = color;
      for (let i = to; i > from; i--) {
        ctx.beginPath();
        ctx.moveTo(body[i][0], body[i][1] + dy * width(i));
        ctx.lineTo(body[i - 1][0], body[i - 1][1] + dy * width(i));
        ctx.lineWidth = Math.max(1, width(i) + extra * u);
        ctx.stroke();
      }
    };
    // Fins along the back, and a leaf-shaped tail.
    ctx.fillStyle = tone('#f0a63a');
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.5 * u;
    for (let i = 2; i < N - 3; i += 2) {
      const [bx, by] = body[i];
      const w = width(i);
      ctx.beginPath();
      ctx.moveTo(bx - 5 * u, by - w * 0.4);
      ctx.lineTo(bx + 6 * u, by - w * 0.5 - (7 - i * 0.12) * u);
      ctx.lineTo(bx + 7 * u, by - w * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(...body[N - 1]);
    ctx.rotate(angle(N - 1) + Math.PI);
    ctx.scale(u, u);
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.quadraticCurveTo(8, -11, 20, 0);
    ctx.quadraticCurveTo(8, 11, -3, 0);
    ctx.lineWidth = 1.6;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    tube(3.4, dark);
    tube(0, tone('#6a45a8'));
    tube(-7.5, tone('#c9a8f2'), 0.2, 1, 13);
    // Two small legs tucked under.
    for (const i of [7, 12]) {
      const [bx, by] = body[i];
      for (const [w, c] of [[6, dark], [3.4, tone('#6a45a8')]]) {
        ctx.beginPath();
        ctx.moveTo(bx, by + 4 * u);
        ctx.quadraticCurveTo(bx + 4 * u, by + 13 * u, bx + 12 * u, by + (12 + Math.sin(s * 7 + i) * 2) * u);
        ctx.lineWidth = w * u;
        ctx.strokeStyle = c;
        ctx.stroke();
      }
    }
    wing(5, false);
    // Head, jaw dropping for the fire.
    const open = clamp(Math.min(s - 0.75, 1.42 - s) * 6, 0, 1);
    ctx.translate(...body[0]);
    ctx.rotate(clamp(angle(0) + Math.PI, -0.45, 0.45) * 0.7);
    ctx.scale(u, u);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = dark;
    ctx.fillStyle = tone('#f0dca0');
    for (const [a, b] of [[4, -7], [9, -5]]) {
      ctx.beginPath();
      ctx.moveTo(a - 2, b);
      ctx.quadraticCurveTo(a + 8, b - 5, a + 17, b - 10);
      ctx.quadraticCurveTo(a + 10, b + 1, a + 3, b + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = tone('#5b3a93');
    ctx.save();
    ctx.rotate(-open * 0.42);
    ctx.beginPath();
    ctx.moveTo(6, 3);
    ctx.quadraticCurveTo(-8, 9, -23, 5);
    ctx.quadraticCurveTo(-10, 2, 4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = tone('#7b54bd');
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.quadraticCurveTo(13, -9, 1, -10);
    ctx.quadraticCurveTo(-7, -10.5, -12, -5);
    ctx.quadraticCurveTo(-19, -5.6, -26, -2);
    ctx.quadraticCurveTo(-27.5, 2.6, -21, 3);
    ctx.quadraticCurveTo(-8, 4.6, 10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd54a';
    ctx.beginPath();
    ctx.ellipse(-5, -4.6, 3.1, 2.5, 0.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(-5.8, -4.5, 0.9, 2.2, 0, 0, TAU);
    ctx.arc(-22.5, -0.8, 1, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawParts(cam, back) {
    for (const p of parts) {
      if (!!p.back !== back || p.age < 0) continue;
      const k = p.age / p.life;
      const px = p.x - cam;
      ctx.fillStyle = p.c;
      ctx.strokeStyle = p.c;
      if (p.kind === 'puff') {
        ctx.globalAlpha = (1 - k) * 0.62;
        ctx.beginPath();
        ctx.arc(px, p.y, p.r * (0.6 + k * 1.7), 0, TAU);
        ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = (1 - k) * 0.9;
        ctx.lineWidth = 4 * u * (1 - k) + 0.5;
        ctx.beginPath();
        ctx.arc(px, p.y, p.r * (0.15 + 0.85 * (1 - (1 - k) ** 3)), 0, TAU);
        ctx.stroke();
      } else if (p.kind === 'spark') {
        ctx.globalAlpha = 1 - k * k;
        ctx.lineWidth = p.r;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, p.y);
        ctx.lineTo(px - p.vx * 0.07, p.y - p.vy * 0.07);
        ctx.stroke();
      } else {
        ctx.globalAlpha = Math.min(1, (1 - k) * 2.6);
        ctx.save();
        ctx.translate(px, p.y);
        if (p.kind === 'coin') {
          ctx.scale(Math.max(0.16, Math.abs(Math.cos(p.rot))), 1);
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, TAU);
          ctx.fill();
          ctx.lineWidth = 1.3 * u;
          ctx.strokeStyle = '#a87a1c';
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 0.56, 0, TAU);
          ctx.lineWidth = 0.9 * u;
          ctx.stroke();
        } else {
          ctx.rotate(p.rot);
          ctx.beginPath();
          if (p.kind === 'star') {
            for (let i = 0; i < 8; i++) {
              const r = i % 2 ? p.r * 0.42 : p.r * 1.3;
              ctx.lineTo(Math.cos((TAU * i) / 8) * r, Math.sin((TAU * i) / 8) * r);
            }
          } else if (p.kind === 'drop') ctx.arc(0, 0, p.r, 0, TAU);
          else ctx.rect(-p.r, -p.r * 0.7, p.r * 2, p.r * 1.4);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawFog() {
    const c = night ? '92,108,148' : '238,234,224';
    ctx.fillStyle = `rgba(${c},${0.3 * fog})`;
    ctx.fillRect(-20, -20, W + 40, H + 40);
    for (let i = 0; i < 9; i++) {
      const r = (120 + (i % 3) * 46) * u;
      const px = ((i * 0.37 * W + T * (9 + (i % 4) * 5) * u) % (W + 2 * r)) - r;
      const py = H * (0.3 + ((i * 0.29) % 0.62)) + Math.sin(T * 0.6 + i) * 9 * u;
      // Thinner around the hiker, so they never quite vanish.
      const near = clamp(Math.abs(px - W / 2) / (W * 0.5), 0.45, 1);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, `rgba(${c},${0.72 * fog * near})`);
      g.addColorStop(1, `rgba(${c},0)`);
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1.5, 0.5);
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
  }

  function drawPuzzled(cam) {
    // Question marks drifting off the hiker's hat.
    ctx.font = `800 ${24 * u}px ${SERIF}`;
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const s = ((T * 0.5 + i / 3) % 1);
      ctx.globalAlpha = Math.sin(s * Math.PI) * 0.9;
      ctx.fillStyle = night ? '#e8dcc0' : '#5b4a35';
      words('?', x - cam + (40 + s * 30 + i * 4) * u + Math.sin(s * 5 + i) * 5 * u, y - (92 + s * 30) * u);
    }
    ctx.globalAlpha = 1;
  }

  let shownOdo = -1;
  function setOdo(off) {
    const n = Math.round(off / 10) * 10;
    if (n === shownOdo) return;
    shownOdo = n;
    odo.textContent = fmtPlusKm(n);
  }

  /** Draw the whole scene as it stands. */
  function render() {
    const cam = x - anchor * W;
    const km = kmAt(x);
    const jx = shake > 0.2 ? (Math.random() - 0.5) * shake * 2 : 0;
    const jy = shake > 0.2 ? (Math.random() - 0.5) * shake * 2 : 0;
    const view = { cam, t: T, look: lookAt(km), land: 1 - smooth((x - (seaX - 70 * u)) / (330 * u)) };
    ctx.setTransform(dpr * dir, 0, 0, dpr, dir < 0 ? W * dpr : 0, 0);
    ctx.translate(jx, jy);
    ctx.translate(W / 2, land.base);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -land.base);
    ctx.save();
    ctx.translate(0, -camY * 0.4);
    land.drawBack(ctx, view);
    ctx.restore();
    ctx.translate(0, -camY);
    const hx = x - cam;
    if (raysOn > 0.02) drawRays(gem && chest ? chest.x - cam : hx, y - (gem ? 34 : 72) * u, gem ? '#ffd65a' : posts[goal].color);
    if (birds) drawBirds();
    if (dragon) drawDragon();
    drawParts(cam, true);
    land.drawGround(ctx, view);
    // Footprints on the trail.
    ctx.fillStyle = night ? 'rgba(10,14,34,.34)' : 'rgba(110,76,34,.3)';
    for (const p of prints) {
      if (p.x < cam - 10 || p.x > cam + W + 10) continue;
      ctx.beginPath();
      ctx.ellipse(p.x - cam + 2 * u, land.groundY(p.x) + 6.4 * u, (6 + p.r) * u, 1.7 * u, 0.02, 0, TAU);
      ctx.fill();
    }
    drawStart(cam);
    drawCairns(cam);
    for (const c of crowd) if (c.back) drawTourist(c, cam);
    for (const p of posts) drawSign(p, cam);
    if (flagUp) drawFlag(cam);
    if (chest) drawChest(cam);

    // The boat waits at the shore until the hiker is aboard.
    const boatX = sailing ? x : hopTo;
    const boatY = sailing ? y + 9 * u : land.waterY(hopTo, T);
    const boat = boatX - cam < W + 80 * u && boatX - cam > -80 * u && (sailing || x < hopTo);
    if (boat) drawBoat(boatX - cam, boatY, false);

    // The hiker, with the pole that holds up the answer.
    if (!sailing && air < 200) {
      const s = 1 - clamp(air / 90, 0, 0.6);
      ctx.beginPath();
      ctx.ellipse(hx - 2 * u, y + 1.5 * u, 27 * u * s, 4.4 * u * s, 0, 0, TAU);
      ctx.fillStyle = `rgba(40,26,8,${(night ? 0.4 : 0.26) * s})`;
      ctx.fill();
    }
    // Where the tag goes, on the unzoomed stage.
    const toX = (px) => W / 2 + (px - W / 2) * zoom + jx;
    const toY = (py) => land.base + (py - camY - land.base) * zoom + jy;
    const text = odo.textContent;
    if (text.length !== tag.text.length || !tag.w) {
      tag.w = tagEl.offsetWidth;
      tag.h = tagEl.offsetHeight;
      tag.text = text;
    }
    const half = tag.w / 2 + 6;
    const tx = clamp(toX(hx - 14 * u) + tag.o, Math.min(half, W / 2), Math.max(W - half, W / 2));
    let want = toY(y + (hiker.head - 5) * u);
    if (cardFoot) {
      // Below the result, or put away when a small screen has no room for both.
      const low = cardFoot + tag.h + 5;
      if (air < 4 && low > want + 16 * u && !tag.away) {
        tag.away = true;
        tagEl.classList.add('away');
      }
      want = Math.max(want, low);
    }
    tag.y = tag.y == null || reduced ? want : tag.y + (want - tag.y) * 0.4;
    const tilt = clamp((toX(hx - 14 * u) - tx) * 0.02 - tag.o * 0.35, -9, 9) + Math.sin(T * 5) * hiker.move * 1.2;
    tagEl.style.transform = `translate(${(dir > 0 ? tx : W - tx).toFixed(1)}px, ${tag.y.toFixed(1)}px) translate(-50%, -100%) rotate(${(tilt * dir).toFixed(2)}deg)`;
    ctx.lineCap = 'round';
    for (const [w, c] of tag.away ? [] : [[4.6, INK], [2.4, '#c8a063']]) {
      ctx.beginPath();
      ctx.moveTo(hx + hiker.poleTop.x * u, y + hiker.poleTop.y * u);
      ctx.lineTo(W / 2 + (tx - jx - W / 2) / zoom, land.base + (tag.y - 2 - jy - land.base) / zoom + camY);
      ctx.lineWidth = w * u;
      ctx.strokeStyle = land.tone(c, 1);
      ctx.stroke();
    }
    if (digging) hiker.digAt = clamp(((T - digging.at) / digging.stroke) % 1, 0, 1);
    ctx.save();
    ctx.translate(hx, y);
    ctx.scale(u, u);
    const still = sailing || air > 0;
    hiker.draw(ctx, still ? undefined : (dx) => (land.groundY(x + dx * u) - land.groundY(x)) / u);
    ctx.restore();
    if (boat) drawBoat(boatX - cam, boatY, true);
    for (const c of crowd) if (!c.back) drawTourist(c, cam);
    if (night) {
      // Lantern light.
      const lx = hx + hiker.lantern.x * u;
      const ly = y + hiker.lantern.y * u;
      const r = (118 + Math.sin(T * 9) * 3 + Math.sin(T * 23) * 2) * u;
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
    drawParts(cam, false);
    land.drawFront(ctx, view);
    if (fog > 0.01) {
      drawFog();
      if (stage1 === 'landed') drawPuzzled(cam);
    }
  }

  // ------------------------------------------------------------------- run
  function finish() {
    // Whatever happens to the drawing, the result has to appear.
    if (stage1 !== 'landed') {
      stage1 = 'landed';
      stage.classList.add('landed');
      onKm(startKm + travel);
      setOdo(travel);
      sfx.land(tier.id);
      showCard();
    }
  }
  const guard = (f) => {
    try {
      f();
      return true;
    } catch (err) {
      console.error(err);
      finish();
      return false;
    }
  };

  if (!guard(build)) return { done: donePromise, skip() {} };
  if (reduced) {
    guard(() => {
      x = endX;
      sailing = x >= hopTo;
      anchor = 0.4;
      land1();
      fog = lost ? 1 : 0;
      for (let i = 0; i < 240; i++) sim(STEP);
      render();
      if (lastRegion !== regionAt(startKm + travel)) onRegion(regionAt(startKm + travel));
    });
    return { done: donePromise, skip() {} };
  }

  sfx.submit();
  if (lost) {
    hiker.pose = 'look';
    after(0.65, land1);
  }
  let last = performance.now();
  let owed = 0;
  let slow = 0;
  let seen = true;
  let odd = false;
  const watcher = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((list) => {
    seen = list[list.length - 1].isIntersecting;
  });
  watcher?.observe(stage);
  const frame = (now) => {
    if (!stage.isConnected || !canvas.isConnected) {
      watcher?.disconnect();
      return;
    }
    requestAnimationFrame(frame);
    // Once it's over the scene only breathes: half the frames, and none off screen.
    odd = !odd;
    if (stage1 === 'landed' && events.length === 0 && parts.length === 0 && (!seen || odd)) {
      if (!seen) last = now;
      return;
    }
    if (!guard(() => {
      const gap = now - last;
      owed = Math.min(0.1, owed + Math.max(0, gap) / 1000);
      last = now;
      while (owed >= STEP) {
        sim(STEP);
        owed -= STEP;
      }
      if (stage1 === 'walk') {
        const off = counted(x);
        onKm(startKm + off);
        setOdo(off);
      }
      if (isNight() !== night) {
        night = isNight();
        build();
      }
      render();
      // A slow device gets fewer pixels rather than fewer frames.
      slow = slow * 0.92 + (gap > (dpr > 1.5 ? 27 : 42) ? 0.08 : 0);
      if (slow > 0.6 && dpr > 1) {
        dpr = dpr > 1.5 ? 1.5 : 1;
        slow = 0;
        build();
      }
    })) {
      watcher?.disconnect();
      canvas.remove();
    }
  };
  guard(() => {
    sim(STEP);
    render();
  });
  requestAnimationFrame(frame);

  return {
    done: donePromise,
    skip() {
      if (stage1 === 'landed') return;
      skipped = true;
      guard(() => {
        events.length = 0;
        x = endX;
        v = 0;
        sailing = x >= hopTo;
        hiker.squash = 0;
        while (facts.length) factNext = facts.shift();
        land1();
        const region = regionAt(startKm + travel);
        if (region !== lastRegion) {
          lastRegion = region;
          onRegion(region);
        }
      });
    },
  };
}

// --------------------------------------------------------------- effects

/** Shake an element, dying away. */
function rumble(el, strength, dur) {
  el.animate(
    [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({
      transform: i === 8 ? 'none' : `translate(${(Math.random() - 0.5) * strength * (1 - i / 8)}px, ${(Math.random() - 0.5) * strength * (1 - i / 8)}px)`,
    })),
    { duration: dur, easing: 'linear' },
  );
}

/** Paper confetti over the whole page, for the rarest answers. */
export function confetti(n = 70, gold = false) {
  const box = document.createElement('div');
  box.className = 'confetti';
  box.setAttribute('aria-hidden', 'true');
  document.body.appendChild(box);
  const colors = gold
    ? ['#f6d36b', '#e0b13a', '#c9962c', '#fff2b8', 'var(--accent)', '#f6d36b']
    : ['var(--t5)', 'var(--gold)', 'var(--sea)', 'var(--accent)', 'var(--t3)', 'var(--t4)'];
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.style.background = colors[i % colors.length];
    p.style.left = `${Math.random() * vw}px`;
    p.style.width = `${6 + Math.random() * 6}px`;
    p.style.height = `${9 + Math.random() * 8}px`;
    box.appendChild(p);
    const drift = (Math.random() - 0.5) * 160;
    p.animate(
      [
        { transform: `translate(0, -30px) rotate(0deg) rotateY(0deg)` },
        { transform: `translate(${drift}px, ${vh + 40}px) rotate(${(Math.random() - 0.5) * 900}deg) rotateY(${720 + Math.random() * 720}deg)` },
      ],
      { duration: 1800 + Math.random() * 1600, delay: Math.random() * 500, easing: 'cubic-bezier(.25,.6,.4,1)', fill: 'both' },
    );
  }
  setTimeout(() => box.remove(), 4200);
}
