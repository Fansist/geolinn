// The journey: after a correct answer, a hiker carrying the answer walks up a
// trail on an illustrated map, past a wooden signpost for every tier, and stops
// at the one it earned. Rarer answers travel farther. The map scrolls with the
// hiker, and the day's distance carries over from one prompt to the next.

import { SIGNPOSTS, REGIONS, LANDMARKS, KM_PER_POINT, QUIPS, fmtKm, fmtPlusKm, regionAt } from './tiers.js';
import { HIKER, BOAT, TOURIST, DRAGON, CHEST, DIG_X, flag, sceneryIcon, tierIcon } from './art.js';
import { sfx } from './sound.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = (n) => {
  let h = (n | 0) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};
const easeInOut = (u) => 0.5 - Math.cos(Math.PI * u) / 2;
const easeOut = (u) => 1 - Math.pow(1 - u, 3);
const pick = (list, seed) => list[seed % list.length];

const ANCHOR = 0.66; // where the hiker stands, as a fraction of the stage height
const MAX_TRIP = Math.max(...SIGNPOSTS.map((t) => t.points)) * KM_PER_POINT;

/** A closed, slightly wobbly ring: one contour line of a hill on the map. */
function contour(cx, cy, r, seed) {
  const a = ((seed >>> 4) % 628) / 100;
  const b = ((seed >>> 12) % 628) / 100;
  const pts = [];
  for (let i = 0; i <= 28; i++) {
    const t = (i / 28) * Math.PI * 2;
    const rr = r * (1 + 0.13 * Math.sin(3 * t + a) + 0.07 * Math.sin(5 * t + b));
    pts.push(`${(cx + Math.cos(t) * rr).toFixed(1)},${(cy + Math.sin(t) * rr * 0.62).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

/**
 * Run a journey on `stage`.
 * opts: { startKm, tier, answer, seed, reduced, onKm(km), onRegion(region) }
 * Returns { done: Promise, skip() }.
 */
export function playJourney(stage, opts) {
  const { startKm, tier, answer, seed = 1, reduced = false, onKm = () => {}, onRegion = () => {} } = opts;
  const lost = tier.id === 'lost';
  const travel = tier.points * KM_PER_POINT;
  const rect = stage.getBoundingClientRect();
  const W = rect.width || 340;
  const H = rect.height || 360;
  const s = clamp(H / 430, 0.68, 1.05); // pixels per km
  const k0 = startKm - (H * (1 - ANCHOR)) / s - 30;
  const k1 = startKm + MAX_TRIP + (H * ANCHOR) / s + 60;
  const worldH = Math.ceil((k1 - k0) * s);
  const amp = Math.min(W * 0.15, 62);
  const yOf = (km) => (k1 - km) * s;
  const xOf = (km) => W / 2 + amp * Math.sin(km / 95) + amp * 0.35 * Math.sin(km / 37 + 1.3);

  // ------------------------------------------------------------- the map
  const ground = [];
  REGIONS.forEach((r, i) => {
    const prev = REGIONS[i - 1];
    if (prev) ground.push([r.km - 60, prev.ground]);
    ground.push([r.km + 60, r.ground]);
  });
  const stops = ground
    .filter(([km]) => km > k0 - 400 && km < k1 + 400)
    .map(([km, c]) => `${c} ${Math.round((km - k0) * s)}px`);
  const groundCss = stops.length > 1 ? `linear-gradient(to top, ${stops.join(', ')})` : ground.find(([km]) => km > k0)?.[1] || REGIONS[0].ground;

  // Hills drawn as contour lines, well away from the trail.
  const hills = [];
  for (let km = Math.ceil(k0 / 230) * 230; km < k1; km += 230) {
    const h = hash(km * 7 + 3);
    if (regionAt(km).sea) continue;
    const left = h % 2 === 0;
    const cx = left ? W * (0.08 + ((h >>> 6) % 10) / 100) : W * (0.82 + ((h >>> 6) % 10) / 100);
    const cy = yOf(km + ((h >>> 9) % 60));
    const r = 34 + ((h >>> 14) % 30);
    for (let ring = 0; ring < 3; ring++) hills.push(`<path d="${contour(cx, cy, r * (1 - ring * 0.3), h + ring * 977)}"/>`);
  }

  // Scenery along both sides of the trail.
  const deco = [];
  for (let km = Math.ceil(k0 / 30) * 30; km < k1; km += 30) {
    const h = hash(km);
    const region = regionAt(km);
    const type = pick(region.deco, h >>> 3);
    const size = 30 + ((h >>> 12) % 16);
    const tx = xOf(km);
    // Pick a spot on one side and keep clear of the trail and the sign boards.
    const side = h % 2 === 0 ? -1 : 1;
    const room = side < 0 ? tx - 34 : W - tx - 34;
    if (room < size) continue;
    const x = side < 0 ? tx - 34 - ((h >>> 8) % 100) / 100 * (room - size) - size / 2 : tx + 34 + ((h >>> 8) % 100) / 100 * (room - size) + size / 2;
    const flip = (h >>> 20) % 2 ? ' flip' : '';
    deco.push(
      `<div class="deco-wrap${flip}" style="left:${(x - size / 2).toFixed(0)}px;top:${(yOf(km) - size * 0.9).toFixed(0)}px;width:${size}px;height:${size}px">${sceneryIcon(type)}</div>`,
    );
  }

  const captions = [];
  for (const r of REGIONS) {
    if (r.km <= 0 || r.km < k0 || r.km > k1) continue;
    captions.push(`<div class="j-region" style="top:${yOf(r.km).toFixed(0)}px"><span>${esc(r.name)}</span></div>`);
  }
  for (const l of LANDMARKS) {
    if (l.km < k0 || l.km > k1) continue;
    const right = xOf(l.km) < W / 2;
    captions.push(
      `<div class="j-landmark${right ? ' right' : ''}" style="top:${yOf(l.km).toFixed(0)}px"><i class="cairn" aria-hidden="true"></i><span><b>${fmtKm(l.km)}</b> ${esc(l.text)}</span></div>`,
    );
  }

  // A wooden signpost for each tier, on the side of the map the trail is not.
  const posts = SIGNPOSTS.map((t, i) => {
    const km = startKm + t.points * KM_PER_POINT;
    const side = xOf(km) > W / 2 ? 'left' : 'right';
    return `<div class="sp sp-${side}" data-tier="${t.id}" data-i="${i}" style="top:${yOf(km).toFixed(1)}px">
      <div class="sp-sign">
        <span class="sp-post" aria-hidden="true"></span>
        <span class="sp-board"><span class="sp-icon">${tierIcon(t.id)}</span><span class="sp-text"><b>${esc(t.short)}</b><small>${t.points} pts</small></span></span>
      </div>
    </div>`;
  }).join('');

  const trailFrom = Math.max(k0, 0); // the trail starts at home
  const trailPts = (from, to, dx = 0) => {
    const pts = [];
    for (let km = from; km < to; km += 6) pts.push(`${(xOf(km) + dx).toFixed(1)},${yOf(km).toFixed(1)}`);
    pts.push(`${(xOf(to) + dx).toFixed(1)},${yOf(to).toFixed(1)}`);
    return pts.join(' ');
  };
  const seaFrom = REGIONS.find((r) => r.sea)?.km ?? Infinity;

  const startLabel = startKm === 0 ? 'Trailhead' : fmtKm(startKm);
  stage.classList.toggle('is-lost', lost);
  stage.innerHTML = `
    <div class="j-world" style="height:${worldH}px;background-color:${REGIONS[0].ground};background-image:${groundCss}">
      <svg class="j-hills" width="${W}" height="${worldH}" viewBox="0 0 ${W} ${worldH}" aria-hidden="true">${hills.join('')}</svg>
      ${captions.join('')}
      <svg class="j-trail" width="${W}" height="${worldH}" viewBox="0 0 ${W} ${worldH}" aria-hidden="true">
        <polyline class="edge" points="${trailPts(trailFrom, Math.min(k1, seaFrom))}"/>
        <polyline class="bed" points="${trailPts(trailFrom, Math.min(k1, seaFrom))}"/>
        ${seaFrom < k1 ? `<polyline class="sea-route" points="${trailPts(Math.max(trailFrom, seaFrom), k1)}"/>` : ''}
        <polyline class="fp fp-l" points=""/>
        <polyline class="fp fp-r" points=""/>
      </svg>
      ${deco.join('')}
      <div class="j-start" style="left:${xOf(startKm).toFixed(0)}px;top:${yOf(startKm).toFixed(0)}px"><span>${esc(startLabel)}</span></div>
      ${posts}
      <div class="traveller">
        <div class="hiker-wrap"><div class="hiker-flip">${BOAT}${HIKER}</div></div>
        <span class="tag"><b>${esc(answer || 'No answer')}</b><small class="odo">+0 km</small></span>
      </div>
    </div>
    <div class="j-vignette" aria-hidden="true"></div>
    <div class="j-fog" aria-hidden="true"></div>
    <div class="j-banner" aria-hidden="true"></div>
    <div class="j-flash" aria-hidden="true"></div>
    <div class="j-fx" aria-hidden="true"></div>
    <div class="j-result" aria-hidden="true"></div>
    <div class="j-skip" aria-hidden="true">Tap to skip</div>`;

  const world = stage.querySelector('.j-world');
  const fpL = stage.querySelector('.fp-l');
  const fpR = stage.querySelector('.fp-r');
  const traveller = stage.querySelector('.traveller');
  const flipper = traveller.querySelector('.hiker-flip');
  const hikerSvg = traveller.querySelector('svg.hiker');
  const limbs = {
    frontLeg: hikerSvg.querySelector('.h-front-leg'),
    backLeg: hikerSvg.querySelector('.h-back-leg'),
    frontArm: hikerSvg.querySelector('.h-front-arm'),
    backArm: hikerSvg.querySelector('.h-back-arm'),
    body: hikerSvg.querySelector('.h-body'),
  };
  const odo = stage.querySelector('.odo');
  const banner = stage.querySelector('.j-banner');
  const postEls = [...stage.querySelectorAll('.sp')];

  // The walk cycle is driven by the ground covered, so the feet never slide.
  let phase = 0;
  const pose = (swing, bob = 0) => {
    const a = Math.sin(phase) * swing;
    limbs.frontLeg.setAttribute('transform', `rotate(${a.toFixed(1)} 20 33)`);
    limbs.backLeg.setAttribute('transform', `rotate(${(-a).toFixed(1)} 20 33)`);
    limbs.frontArm.setAttribute('transform', `rotate(${(-a * 0.7).toFixed(1)} 21 21)`);
    limbs.backArm.setAttribute('transform', `rotate(${(a * 0.9).toFixed(1)} 21 21)`);
    limbs.body.setAttribute('transform', `translate(0 ${(-Math.abs(Math.cos(phase)) * bob).toFixed(2)})`);
  };

  let camKm = startKm;
  let facing = 1;
  let lean = 0;
  let lastX = xOf(startKm);
  let sailing = false;
  const place = (km, cam) => {
    const x = xOf(km);
    const y = yOf(km);
    traveller.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    traveller.classList.toggle('tag-left', x > W / 2 + 4);
    world.style.transform = `translateY(${(H * ANCHOR - yOf(cam)).toFixed(1)}px)`;
    const walked = Math.max(trailFrom, Math.min(km, seaFrom));
    if (walked > trailFrom) {
      fpL.setAttribute('points', trailPts(trailFrom, walked, -2.4));
      fpR.setAttribute('points', trailPts(trailFrom, walked, 2.4));
    }
    const atSea = km >= seaFrom;
    if (atSea !== sailing) {
      sailing = atSea;
      traveller.classList.toggle('sailing', atSea);
    }
  };
  place(startKm, startKm);
  pose(0);

  // -------------------------------------------------------------- timing
  const offsets = SIGNPOSTS.map((t) => t.points * KM_PER_POINT).filter((o) => o <= travel);
  const segs = [];
  let prevOff = 0;
  let total = 0;
  for (const o of offsets) {
    const dur = 140 + 52 * Math.sqrt(o - prevOff);
    segs.push({ from: prevOff, to: o, t0: total, dur });
    total += dur;
    prevOff = o;
  }
  if (segs.length) {
    const last = segs[segs.length - 1];
    total -= last.dur;
    last.dur *= 1.7;
    total += last.dur;
  }
  const LIFT = 420;

  const offsetAt = (t) => {
    if (t <= 0) return 0;
    for (let i = 0; i < segs.length; i++) {
      const g = segs[i];
      if (t < g.t0 + g.dur) {
        const u = (t - g.t0) / g.dur;
        const last = i === segs.length - 1;
        const first = i === 0;
        let e;
        if (last && first) e = u < 0.25 ? easeInOut(u / 0.25) * 0.35 : 0.35 + easeOut((u - 0.25) / 0.75) * 0.65;
        else if (last) e = easeOut(u);
        else e = 0.6 * easeInOut(u) + 0.4 * u;
        return g.from + (g.to - g.from) * e;
      }
    }
    return travel;
  };

  // ---------------------------------------------------------------- run
  let skipped = false;
  let finished = false;
  let raf = null;
  let resolveDone;
  const donePromise = new Promise((r) => {
    resolveDone = r;
  });
  const passed = new Set();
  let lastRegion = regionAt(startKm);
  let lastStep = 0;
  let lastDust = 0;

  const markPassed = (i, quiet) => {
    if (passed.has(i)) return;
    passed.add(i);
    const el = postEls[i];
    el.classList.add('passed');
    if (!quiet) sfx.signpost(i);
  };

  const showBanner = (region) => {
    banner.innerHTML = `<small>Entering</small>${esc(region.name)}`;
    banner.classList.remove('show');
    void banner.offsetWidth;
    banner.classList.add('show');
    sfx.region();
    onRegion(region);
  };

  const dust = (x, y) => {
    const d = document.createElement('i');
    d.className = 'dust';
    d.style.left = `${x}px`;
    d.style.top = `${y}px`;
    world.appendChild(d);
    const a = d.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0.7 },
        { transform: `translate(calc(-50% + ${-facing * 10}px), calc(-50% - 6px)) scale(1.4)`, opacity: 0 },
      ],
      { duration: 650, easing: 'ease-out' },
    );
    a.onfinish = () => d.remove();
  };

  const land = () => {
    finished = true;
    cancelAnimationFrame(raf);
    const endKm = startKm + travel;
    place(endKm, endKm);
    onKm(endKm);
    odo.textContent = fmtPlusKm(travel);
    flipper.style.transform = `scaleX(${facing})`;
    hikerSvg.style.transform = '';
    phase = 0;
    pose(0);
    SIGNPOSTS.forEach((t, i) => {
      if (t.points * KM_PER_POINT <= travel) markPassed(i, true);
    });
    const reached = postEls[SIGNPOSTS.findIndex((t) => t.id === tier.id)];
    if (reached) reached.classList.add('reached');
    traveller.dataset.tier = tier.id;
    stage.dataset.tier = tier.id;
    traveller.classList.remove('walking');
    traveller.classList.add('planted', lost ? 'shrug' : 'cheer');
    if (!lost && !reduced) {
      // Throw both arms up.
      limbs.frontArm.setAttribute('transform', 'rotate(-150 21 21)');
      limbs.backArm.setAttribute('transform', 'rotate(160 21 21)');
    }
    if (!lost && tier.id !== 'gem') {
      const f = document.createElement('div');
      f.innerHTML = flag(tier.id);
      const el = f.firstElementChild;
      // Plant it on the side away from the answer tag.
      const away = traveller.classList.contains('tag-left') ? 1 : -1;
      el.style.transform = `translate(${(xOf(endKm) + away * 24).toFixed(1)}px, ${yOf(endKm).toFixed(1)}px)`;
      if (!reduced && !skipped) el.classList.add('drop');
      world.appendChild(el);
    }
    sfx.land(tier.id);
    if (!reduced) effects(stage, tier, traveller, world, { x: xOf(endKm), y: yOf(endKm), away: traveller.classList.contains('tag-left') ? 1 : -1 });
    const r = stage.querySelector('.j-result');
    const quip = pick(QUIPS[tier.id], seed);
    r.innerHTML = `
      <div class="badge" data-tier="${tier.id}">${tierIcon(tier.id)}</div>
      <div class="r-text">
        <div class="r-name">${esc(tier.name)}</div>
        <div class="r-pts">+${tier.points} pts · ${lost ? 'went nowhere' : `${fmtKm(travel)} travelled`}</div>
        <div class="r-quip">${esc(quip)}</div>
      </div>`;
    r.dataset.tier = tier.id;
    stage.classList.add('landed');
    const big = tier.id === 'uncharted' || tier.id === 'gem';
    setTimeout(() => r.classList.add('show'), reduced || skipped ? 0 : tier.id === 'gem' ? 1500 : big ? 700 : 380);
    setTimeout(resolveDone, reduced || skipped ? 60 : tier.id === 'gem' ? 1900 : 900);
  };

  if (reduced || lost) {
    stage.classList.add('running');
    if (lost && !reduced) stage.classList.add('fogging');
    setTimeout(land, lost && !reduced ? 650 : 0);
    return { done: donePromise, skip() {} };
  }

  stage.classList.add('running');
  traveller.classList.add('lift', 'walking');
  sfx.submit();
  const t0 = performance.now() + LIFT;
  let lastT = performance.now();
  let lastOff = 0;
  const frame = (now) => {
    if (finished) return;
    const t = now - t0;
    if (t >= total) {
      land();
      return;
    }
    const off = offsetAt(t);
    const km = startKm + off;
    const dt = Math.max(1, Math.min(64, now - lastT));
    lastT = now;
    camKm += (km - camKm) * (1 - Math.exp(-dt / 110));
    place(km, camKm);
    onKm(km);
    odo.textContent = fmtPlusKm(Math.round(off / 10) * 10);

    // Walk: legs swing with the distance covered, capped so a long trip
    // reads as a run rather than a blur.
    const x = xOf(km);
    const dx = x - lastX;
    lastX = x;
    const px = Math.hypot(dx, (off - lastOff) * s);
    lastOff = off;
    const speed = px / dt; // pixels per ms
    phase += Math.min(px / 6.5, (dt / 1000) * 19);
    const swing = t < 0 ? 0 : clamp(16 + speed * 40, 16, 34);
    if (!sailing) pose(swing, clamp(0.8 + speed * 3, 0.8, 2.2));
    else pose(0);
    if (Math.abs(dx) > 0.15 * dt / 16) facing = dx >= 0 ? 1 : -1;
    lean += (clamp(speed * 22, 0, 12) - lean) * 0.15;
    flipper.style.transform = `scaleX(${facing})`;
    hikerSvg.style.transform = sailing ? '' : `rotate(${(lean * 1).toFixed(1)}deg)`;
    if (!sailing && speed > 0.25 && now - lastDust > 90) {
      lastDust = now;
      dust(x - facing * 6, yOf(km) - 2);
    }

    offsets.forEach((o, i) => {
      if (off >= o - 0.5 && o < travel) markPassed(i);
    });
    const region = regionAt(km);
    if (region !== lastRegion) {
      lastRegion = region;
      showBanner(region);
    }
    if (off - lastStep >= 55) {
      lastStep = off;
      sfx.step(Math.round(off / 55));
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return {
    done: donePromise,
    skip() {
      if (finished) return;
      skipped = true;
      const endKm = startKm + travel;
      const region = regionAt(endKm);
      if (region !== lastRegion) {
        lastRegion = region;
        onRegion(region);
      }
      land();
    },
  };
}

// --------------------------------------------------------------- effects

function particles(layer, x, y, n, opts = {}) {
  const { colors = ['var(--c)'], spread = 120, up = 90, shapes = ['dot'], life = 1100, size = [5, 9], delay = 0 } = opts;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    const shape = shapes[i % shapes.length];
    p.className = `pt pt-${shape}`;
    const sz = size[0] + Math.random() * (size[1] - size[0]);
    p.style.cssText = `left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;--pc:${colors[i % colors.length]}`;
    layer.appendChild(p);
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.6;
    const dist = spread * (0.45 + Math.random() * 0.55);
    const dx = Math.cos(a) * dist;
    const dy = Math.sin(a) * dist * 0.75 - up * (0.4 + Math.random() * 0.6);
    const rot = (Math.random() - 0.5) * 720;
    const anim = p.animate(
      [
        { transform: 'translate(-50%,-50%) scale(0.4) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx * 0.75}px), calc(-50% + ${dy * 0.75}px)) scale(1) rotate(${rot / 2}deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + up * 0.9}px)) scale(0.7) rotate(${rot}deg)`, opacity: 0 },
      ],
      { duration: life * (0.75 + Math.random() * 0.5), delay, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'both' },
    );
    anim.onfinish = () => p.remove();
  }
}

function rings(layer, x, y, n, delay = 140, start = 0) {
  for (let i = 0; i < n; i++) {
    const r = document.createElement('i');
    r.className = 'ring';
    r.style.left = `${x}px`;
    r.style.top = `${y}px`;
    layer.appendChild(r);
    const anim = r.animate(
      [
        { transform: 'translate(-50%,-50%) scale(0.2)', opacity: 0.9 },
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 },
      ],
      { duration: 900, delay: start + i * delay, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' },
    );
    anim.onfinish = () => r.remove();
  }
}

function shake(el, strength, dur, delay = 0) {
  el.animate(
    [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({
      transform: i === 8 ? 'none' : `translate(${(Math.random() - 0.5) * strength * (1 - i / 8)}px, ${(Math.random() - 0.5) * strength * (1 - i / 8)}px)`,
    })),
    { duration: dur, delay, easing: 'linear' },
  );
}

/** Golden rays turning slowly behind a point. */
function rays(layer, x, y, cls = '') {
  const r = document.createElement('div');
  r.className = `rays ${cls}`;
  r.style.left = `${x}px`;
  r.style.top = `${y}px`;
  layer.appendChild(r);
  return r;
}

function effects(stage, tier, traveller, world, at) {
  const layer = stage.querySelector('.j-fx');
  const flash = stage.querySelector('.j-flash');
  const sr = stage.getBoundingClientRect();
  const hr = traveller.querySelector('.hiker').getBoundingClientRect();
  const x = hr.left - sr.left + hr.width / 2;
  const y = hr.bottom - sr.top - 4;
  const palette = ['var(--c)', 'var(--gold)', 'var(--sea)', 'var(--accent)'];
  switch (tier.id) {
    case 'path':
      particles(layer, x, y, 10, { colors: ['rgba(150,120,80,.55)'], spread: 50, up: 16, size: [7, 13], life: 900 });
      break;
    case 'trap': {
      // The flash of a hundred cameras, and suddenly everyone else is here too.
      flash.animate([{ opacity: 0 }, { opacity: 0.9, offset: 0.1 }, { opacity: 0, offset: 0.35 }, { opacity: 0.8, offset: 0.5 }, { opacity: 0 }], { duration: 650 });
      const shirts = ['#e4572e', '#2f74b5', '#f0b43c', '#4a9455', '#c9457a', '#7c4bb3'];
      for (let i = 0; i < 14; i++) {
        const c = document.createElement('div');
        c.className = 'crowd';
        c.innerHTML = TOURIST;
        const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
        const d = 34 + Math.random() * 46;
        const cx = at.x + Math.cos(a) * d * 1.35;
        const cy = at.y + Math.sin(a) * d * 0.55;
        c.style.transform = `translate(${cx.toFixed(0)}px, ${cy.toFixed(0)}px)${cx > at.x ? ' scaleX(-1)' : ''}`;
        c.style.setProperty('--shirt', shirts[i % shirts.length]);
        c.style.zIndex = cy < at.y ? '5' : '7';
        c.style.animationDelay = `${300 + i * 45}ms`;
        world.appendChild(c);
        // Each one takes a photo.
        const flashDot = document.createElement('i');
        flashDot.className = 'cam-flash';
        flashDot.style.animationDelay = `${700 + Math.random() * 900}ms`;
        c.appendChild(flashDot);
      }
      break;
    }
    case 'trod':
      rings(layer, x, y, 1);
      particles(layer, x, y, 12, { spread: 80, up: 50 });
      break;
    case 'scenic':
      rings(layer, x, y, 2);
      particles(layer, x, y, 20, { colors: palette, spread: 110, up: 80, shapes: ['dot', 'dot', 'tri'] });
      birds(layer, sr.width, sr.height);
      break;
    case 'remote':
      rings(layer, x, y, 3);
      particles(layer, x, y, 30, { colors: palette, spread: 150, up: 110, shapes: ['dot', 'tri', 'sq'] });
      shake(stage, 12, 450);
      break;
    case 'uncharted': {
      rings(layer, x, y, 4, 120);
      rays(layer, x, y - 24, 'violet');
      particles(layer, x, y, 46, { colors: ['var(--c)', 'var(--gold)', 'var(--gold)', 'var(--sea)', 'var(--accent)'], spread: 190, up: 140, shapes: ['star', 'dot', 'tri', 'sq'], size: [6, 12], life: 1500 });
      flash.classList.add('gold');
      flash.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.12 }, { opacity: 0 }], { duration: 900 });
      shake(stage, 18, 650);
      shake(document.querySelector('main') || document.body, 6, 500);
      dragon(layer, sr.width, sr.height);
      confetti();
      break;
    }
    case 'gem': {
      // The hiker digs where the X is, and a treasure chest comes up.
      const side = at.away;
      const gx = at.x + side * 36;
      const gy = at.y + 4;
      const mark = document.createElement('div');
      mark.className = 'dig';
      mark.innerHTML = DIG_X;
      mark.style.transform = `translate(${gx.toFixed(1)}px, ${gy.toFixed(1)}px)`;
      world.appendChild(mark);
      const chest = document.createElement('div');
      chest.className = 'treasure';
      chest.innerHTML = CHEST;
      chest.style.transform = `translate(${gx.toFixed(1)}px, ${gy.toFixed(1)}px)`;
      world.appendChild(chest);
      traveller.classList.add('digging');
      const cx = x + side * 36;
      const cy = y - 10;
      [0, 200, 400].forEach((d) => particles(layer, cx, cy + 6, 6, { colors: ['#8a6a3d', '#a98552'], spread: 40, up: 30, size: [4, 8], life: 600, delay: d }));
      shake(stage, 6, 160, 0);
      shake(stage, 6, 160, 200);
      shake(stage, 8, 180, 400);
      setTimeout(() => {
        traveller.classList.remove('digging');
        const g = rays(layer, cx, cy - 6, 'gold');
        g.classList.add('on');
        flash.classList.add('gold');
        flash.animate([{ opacity: 0 }, { opacity: 0.9, offset: 0.15 }, { opacity: 0 }], { duration: 1000 });
        rings(layer, cx, cy, 3, 140);
        particles(layer, cx, cy - 8, 36, { colors: ['#f6d36b', '#e0b13a', '#fff2b8', '#c9962c'], spread: 150, up: 170, shapes: ['coin', 'coin', 'star'], size: [8, 13], life: 1700 });
        shake(stage, 16, 600);
        shake(document.querySelector('main') || document.body, 6, 500);
        confetti(90, true);
      }, 950);
      break;
    }
    default:
  }
}

function dragon(layer, w, h) {
  const d = document.createElement('div');
  d.className = 'dragon-fly';
  d.innerHTML = DRAGON;
  layer.appendChild(d);
  const anim = d.animate(
    [
      { transform: `translate(${-160}px, ${h * 0.7}px) rotate(-12deg)` },
      { transform: `translate(${w * 0.22}px, ${h * 0.44}px) rotate(4deg)`, offset: 0.35 },
      { transform: `translate(${w * 0.55}px, ${h * 0.56}px) rotate(-6deg)`, offset: 0.7 },
      { transform: `translate(${w + 160}px, ${h * 0.32}px) rotate(-12deg)` },
    ],
    { duration: 2100, delay: 250, easing: 'ease-in-out', fill: 'both' },
  );
  anim.onfinish = () => d.remove();
}

function birds(layer, w, h) {
  for (let i = 0; i < 4; i++) {
    const b = document.createElement('i');
    b.className = 'bird';
    layer.appendChild(b);
    const y = h * (0.12 + i * 0.05);
    const anim = b.animate(
      [
        { transform: `translate(${-30 - i * 22}px, ${y}px)` },
        { transform: `translate(${w + 30}px, ${y - 30 + i * 6}px)` },
      ],
      { duration: 2600 + i * 200, delay: 200 + i * 120, easing: 'linear', fill: 'both' },
    );
    anim.onfinish = () => b.remove();
  }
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
