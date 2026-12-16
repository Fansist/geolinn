// The journey: after a correct answer, a pin carrying the answer walks up a
// trail on a hand-drawn map, past a signpost for every tier, and stops at the
// one it earned. Rarer answers travel farther. The map scrolls with the pin,
// and the day's distance carries over from one prompt to the next.

import { SIGNPOSTS, TIER_BY_ID, REGIONS, LANDMARKS, KM_PER_POINT, QUIPS, fmtKm } from './tiers.js';
import { sfx } from './sound.js';

const ICONS = {
  house: '<path d="M3 11.5 10 5l7 6.5V18H3z"/><path d="M8.2 18v-4.4h3.6V18"/>',
  tree: '<path d="M10 18.5v-5M5.6 13.5a3.3 3.3 0 0 1 .3-6.5 4.2 4.2 0 0 1 8.2 0 3.3 3.3 0 0 1 .3 6.5z"/>',
  field: '<path d="M2 15c3-2 6-2 8 0s5 2 8 0M2 11c3-2 6-2 8 0s5 2 8 0"/>',
  hill: '<path d="M1 17c3-7 6-9 9-9s6 2 9 9"/>',
  cactus: '<path d="M10 19V4.5M10 11H6.6V7.4M10 13h3.4V9"/>',
  rock: '<path d="M3 17 6 10l4-2 4 3 3 6z"/>',
  pine: '<path d="M10 2.5 4.5 11h3L5 16h10l-2.5-5h3z"/><path d="M10 16v3.5"/>',
  peak: '<path d="M1 18 8 5.5l3.2 5 2-3L19 18z"/><path d="m5.8 9.6 2.2-1.4 1.4 1.4"/>',
  snow: '<path d="M10 3v14M4 6.5l12 7M4 13.5l12-7"/>',
  wave: '<path d="M1 10c2.2-3 4.3-3 6.4 0s4.3 3 6.4 0 3.2-3 5.2-1"/>',
  serpent: '<path d="M1.5 14c2-5 4.5-5 6 0s4 5 6 0c1-3 3-4.5 5-3"/><circle cx="17.6" cy="11.3" r=".6"/>',
  star: '<path d="m10 3 1.9 4.6 4.9.4-3.7 3.2 1.1 4.8L10 13.4 5.8 16l1.1-4.8L3.2 8l4.9-.4z"/>',
};

const PIN = '<svg class="pin" viewBox="0 0 24 32" aria-hidden="true"><path d="M12 31s-9-10.2-9-17a9 9 0 0 1 18 0c0 6.8-9 17-9 17z"/><circle cx="12" cy="13" r="3.6"/></svg>';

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

const ANCHOR = 0.66; // where the pin sits, as a fraction of the stage height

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
  const k1 = startKm + 1000 + (H * ANCHOR) / s + 60;
  const worldH = Math.ceil((k1 - k0) * s);
  const amp = Math.min(W * 0.16, 64);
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

  const deco = [];
  for (let km = Math.ceil(k0 / 42) * 42; km < k1; km += 42) {
    const h = hash(km);
    const region = REGIONS.reduce((acc, r) => (km >= r.km ? r : acc), REGIONS[0]);
    const type = pick(region.deco, h >>> 3);
    const left = h % 2 === 0;
    const xf = left ? 0.04 + ((h >>> 8) % 100) / 100 * 0.16 : 0.8 + ((h >>> 8) % 100) / 100 * 0.15;
    const size = 20 + ((h >>> 12) % 14);
    deco.push(`<svg class="deco" style="left:${(xf * W - size / 2).toFixed(0)}px;top:${(yOf(km) - size / 2).toFixed(0)}px;width:${size}px;height:${size}px;--r:${((h >>> 16) % 16) - 8}deg" viewBox="0 0 20 20" aria-hidden="true">${ICONS[type]}</svg>`);
  }

  const captions = [];
  for (const r of REGIONS) {
    if (r.km <= 0 || r.km < k0 || r.km > k1) continue;
    captions.push(`<div class="j-region" style="top:${yOf(r.km).toFixed(0)}px"><span>${esc(r.name)}</span></div>`);
  }
  for (const l of LANDMARKS) {
    if (l.km < k0 || l.km > k1) continue;
    captions.push(`<div class="j-landmark" style="top:${yOf(l.km).toFixed(0)}px"><b>${fmtKm(l.km)}</b> ${esc(l.text)}</div>`);
  }

  const posts = SIGNPOSTS.map((t, i) => {
    const km = startKm + t.points * KM_PER_POINT;
    return `<div class="sp" data-tier="${t.id}" data-i="${i}" style="top:${yOf(km).toFixed(1)}px"><span><i aria-hidden="true">${t.emoji}</i>${esc(t.short)} · ${t.points}</span></div>`;
  }).join('');

  const trailFrom = Math.max(k0, 0); // the trail starts at home
  const trailPts = (from, to) => {
    const pts = [];
    for (let km = from; km < to; km += 6) pts.push(`${xOf(km).toFixed(1)},${yOf(km).toFixed(1)}`);
    pts.push(`${xOf(to).toFixed(1)},${yOf(to).toFixed(1)}`);
    return pts.join(' ');
  };

  const startLabel = startKm === 0 ? 'Home' : fmtKm(startKm);
  stage.classList.toggle('is-lost', lost);
  stage.innerHTML = `
    <div class="j-world" style="height:${worldH}px;background:${groundCss}">
      ${deco.join('')}
      ${captions.join('')}
      <svg class="j-trail" width="${W}" height="${worldH}" viewBox="0 0 ${W} ${worldH}" aria-hidden="true">
        <polyline class="todo" points="${trailPts(trailFrom, k1)}"/>
        <polyline class="done" points=""/>
      </svg>
      <div class="j-start" style="left:${xOf(startKm).toFixed(0)}px;top:${yOf(startKm).toFixed(0)}px"><span>${esc(startLabel)}</span></div>
      ${posts}
      <div class="traveller">${PIN}<span class="tag"><b>${esc(answer || 'No answer')}</b><small class="odo">+0 km</small></span></div>
    </div>
    <div class="j-fog" aria-hidden="true"></div>
    <div class="j-banner" aria-hidden="true"></div>
    <div class="j-flash" aria-hidden="true"></div>
    <div class="j-fx" aria-hidden="true"></div>
    <div class="j-result" aria-hidden="true"></div>
    <div class="j-skip" aria-hidden="true">Tap to skip</div>`;

  const world = stage.querySelector('.j-world');
  const done = stage.querySelector('.j-trail .done');
  const traveller = stage.querySelector('.traveller');
  const odo = stage.querySelector('.odo');
  const banner = stage.querySelector('.j-banner');
  const postEls = [...stage.querySelectorAll('.sp')];

  let camKm = startKm;
  const place = (km, cam) => {
    const x = xOf(km);
    const y = yOf(km);
    traveller.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    traveller.classList.toggle('tag-left', x > W / 2 + 4);
    world.style.transform = `translateY(${(H * ANCHOR - yOf(cam)).toFixed(1)}px)`;
    done.setAttribute('points', trailPts(trailFrom, km));
  };
  place(startKm, startKm);

  // -------------------------------------------------------------- timing
  const offsets = SIGNPOSTS.map((t) => t.points * KM_PER_POINT).filter((o) => o <= travel);
  const segs = [];
  let prevOff = 0;
  let total = 0;
  for (const o of offsets) {
    const dur = 130 + 50 * Math.sqrt(o - prevOff);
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
  const LIFT = 380;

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
  let lastRegion = REGIONS.reduce((acc, r) => (startKm >= r.km ? r : acc), REGIONS[0]);
  let lastStep = 0;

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

  const land = () => {
    finished = true;
    cancelAnimationFrame(raf);
    const endKm = startKm + travel;
    place(endKm, endKm);
    onKm(endKm);
    odo.textContent = `+${fmtKm(travel)}`;
    SIGNPOSTS.forEach((t, i) => {
      if (t.points * KM_PER_POINT <= travel) markPassed(i, true);
    });
    const reached = postEls[SIGNPOSTS.findIndex((t) => t.id === tier.id)];
    if (reached) reached.classList.add('reached');
    traveller.dataset.tier = tier.id;
    stage.dataset.tier = tier.id;
    traveller.classList.add('planted');
    sfx.land(tier.id);
    if (!reduced) effects(stage, tier, traveller, world);
    const r = stage.querySelector('.j-result');
    const quip = pick(QUIPS[tier.id], seed);
    r.innerHTML = `
      <div class="badge" data-tier="${tier.id}"><span>${tier.emoji}</span></div>
      <div class="r-text">
        <div class="r-name">${esc(tier.name)}</div>
        <div class="r-pts">+${tier.points} pts · ${lost ? 'went nowhere' : `${fmtKm(travel)} travelled`}</div>
        <div class="r-quip">${esc(quip)}</div>
      </div>`;
    r.dataset.tier = tier.id;
    stage.classList.add('landed');
    setTimeout(() => r.classList.add('show'), reduced || skipped ? 0 : tier.id === 'uncharted' ? 700 : 380);
    setTimeout(resolveDone, reduced || skipped ? 60 : 900);
  };

  if (reduced || lost) {
    stage.classList.add('running');
    if (lost && !reduced) stage.classList.add('fogging');
    setTimeout(land, lost && !reduced ? 650 : 0);
    return { done: donePromise, skip() {} };
  }

  stage.classList.add('running');
  traveller.classList.add('lift');
  sfx.submit();
  const t0 = performance.now() + LIFT;
  let lastT = performance.now();
  const frame = (now) => {
    if (finished) return;
    const t = now - t0;
    if (t >= total) {
      land();
      return;
    }
    const off = offsetAt(t);
    const km = startKm + off;
    const dt = Math.min(64, now - lastT);
    lastT = now;
    camKm += (km - camKm) * (1 - Math.exp(-dt / 110));
    place(km, camKm);
    onKm(km);
    odo.textContent = `+${fmtKm(Math.round(off / 10) * 10)}`;
    offsets.forEach((o, i) => {
      if (off >= o - 0.5 && o < travel) markPassed(i);
    });
    const region = REGIONS.reduce((acc, r) => (km >= r.km ? r : acc), REGIONS[0]);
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
      const region = REGIONS.reduce((acc, r) => (endKm >= r.km ? r : acc), REGIONS[0]);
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
  const { colors = ['var(--c)'], spread = 120, up = 90, shapes = ['dot'], life = 1100, size = [5, 9] } = opts;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    const shape = shapes[i % shapes.length];
    p.className = `pt pt-${shape}`;
    const sz = size[0] + Math.random() * (size[1] - size[0]);
    p.style.cssText = `left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;background:${colors[i % colors.length]}`;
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
      { duration: life * (0.75 + Math.random() * 0.5), easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' },
    );
    anim.onfinish = () => p.remove();
  }
}

function rings(layer, x, y, n, delay = 140) {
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
      { duration: 900, delay: i * delay, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' },
    );
    anim.onfinish = () => r.remove();
  }
}

function shake(el, strength, dur) {
  el.animate(
    [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({
      transform: i === 8 ? 'none' : `translate(${(Math.random() - 0.5) * strength * (1 - i / 8)}px, ${(Math.random() - 0.5) * strength * (1 - i / 8)}px)`,
    })),
    { duration: dur, easing: 'linear' },
  );
}

function effects(stage, tier, traveller, world) {
  const layer = stage.querySelector('.j-fx');
  const flash = stage.querySelector('.j-flash');
  const sr = stage.getBoundingClientRect();
  const pr = traveller.querySelector('.pin').getBoundingClientRect();
  const x = pr.left - sr.left + pr.width / 2;
  const y = pr.bottom - sr.top - 2;
  const palette = ['var(--c)', 'var(--gold)', 'var(--sea)', 'var(--accent)'];
  switch (tier.id) {
    case 'path':
      particles(layer, x, y, 9, { colors: ['rgba(120,100,70,.5)'], spread: 50, up: 18, size: [6, 12], life: 900 });
      break;
    case 'trap': {
      // The flash of a hundred cameras, and suddenly everyone else is here too.
      flash.animate([{ opacity: 0 }, { opacity: 0.9, offset: 0.1 }, { opacity: 0, offset: 0.35 }, { opacity: 0.8, offset: 0.5 }, { opacity: 0 }], { duration: 650 });
      const pinX = parseFloat(traveller.style.transform.match(/translate\(([-\d.]+)px/)?.[1] || 0);
      const pinY = parseFloat(traveller.style.transform.match(/,\s*([-\d.]+)px\)/)?.[1] || 0);
      for (let i = 0; i < 14; i++) {
        const c = document.createElement('div');
        c.className = 'crowd';
        c.innerHTML = PIN;
        const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
        const d = 34 + Math.random() * 46;
        c.style.transform = `translate(${(pinX + Math.cos(a) * d * 1.3).toFixed(0)}px, ${(pinY + Math.sin(a) * d * 0.55).toFixed(0)}px)`;
        c.style.animationDelay = `${300 + i * 45}ms`;
        world.appendChild(c);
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
      break;
    case 'remote':
      rings(layer, x, y, 3);
      particles(layer, x, y, 30, { colors: palette, spread: 150, up: 110, shapes: ['dot', 'tri', 'sq'] });
      shake(stage, 12, 450);
      break;
    case 'uncharted': {
      rings(layer, x, y, 4, 120);
      particles(layer, x, y, 46, { colors: ['var(--c)', 'var(--gold)', 'var(--gold)', 'var(--sea)', 'var(--accent)'], spread: 190, up: 140, shapes: ['star', 'dot', 'tri', 'sq'], size: [6, 12], life: 1500 });
      flash.classList.add('gold');
      flash.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.12 }, { opacity: 0 }], { duration: 900 });
      shake(stage, 18, 650);
      shake(document.querySelector('main') || document.body, 6, 500);
      const dragon = document.createElement('div');
      dragon.className = 'dragon';
      dragon.textContent = '🐉';
      layer.appendChild(dragon);
      const w = sr.width;
      const anim = dragon.animate(
        [
          { transform: `translate(${-80}px, ${sr.height * 0.42}px) rotate(-8deg) scaleX(-1)` },
          { transform: `translate(${w * 0.3}px, ${sr.height * 0.18}px) rotate(6deg) scaleX(-1)`, offset: 0.35 },
          { transform: `translate(${w * 0.65}px, ${sr.height * 0.32}px) rotate(-6deg) scaleX(-1)`, offset: 0.7 },
          { transform: `translate(${w + 80}px, ${sr.height * 0.08}px) rotate(8deg) scaleX(-1)` },
        ],
        { duration: 1700, delay: 250, easing: 'ease-in-out', fill: 'both' },
      );
      anim.onfinish = () => dragon.remove();
      confetti();
      break;
    }
    default:
  }
}

/** Paper confetti over the whole page, for the rarest answers. */
export function confetti(n = 70) {
  const box = document.createElement('div');
  box.className = 'confetti';
  box.setAttribute('aria-hidden', 'true');
  document.body.appendChild(box);
  const colors = ['var(--t5)', 'var(--gold)', 'var(--sea)', 'var(--accent)', 'var(--t3)', 'var(--t4)'];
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
