// A short vertical video of a finished round, drawn on a canvas and recorded
// in the browser with MediaRecorder, sized for Shorts, Reels and TikTok. It
// reuses the share image's tier art and the trail's hiker, and has no sound.

import { ICON, HIKER, SCENERY, tierIcon } from './art.js';
import { asImage } from './share-image.js';
import { KM_PER_POINT, fmtKm, fmtPlusKm } from './tiers.js';
import { t, lang } from './i18n.js';

const W = 720;
const H = 1280;
const FPS = 30;
const SITE = 'fansist.github.io/geolinn';
const INTRO = 1.6;
const STEP = 1.9;
const OUTRO = 3.4;
const TRAIL_LEFT = 78;
const TRAIL_RIGHT = 642;
const TRAIL_Y = 1040;
// The hiker stops this far short of each stop and plants the flag ahead.
const STAND_OFF = 24;
// Scenery along the far side of the trail: sprite, x, ground y, size.
const LANDSCAPE = [
  ['peak', 112, 958, 92], ['pine', 186, 950, 62], ['hill', 262, 960, 84], ['tree', 330, 948, 60],
  ['house', 404, 952, 62], ['field', 470, 960, 70], ['pine', 532, 948, 58], ['peak', 604, 958, 86],
];
// The page's font stacks, which include the Noto fonts for the player's language.
let SERIF = 'Fraunces, Georgia, serif';
let SANS = '"DM Sans", system-ui, sans-serif';
function useFonts() {
  const styles = getComputedStyle(document.documentElement);
  SERIF = styles.getPropertyValue('--font-display').trim() || SERIF;
  SANS = styles.getPropertyValue('--font-ui').trim() || SANS;
}
const upper = (text) => text.toLocaleUpperCase(lang);

// MP4 where the browser can record it (Safari, recent Chrome), else WebM.
const TYPES = [
  'video/mp4;codecs=avc1.42E01E',
  'video/mp4;codecs=avc1',
  'video/mp4',
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
];

/** The video format this browser can record, or '' when it can't. */
export function videoType() {
  if (typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement === 'undefined'
    || !HTMLCanvasElement.prototype.captureStream) return '';
  return TYPES.find((type) => MediaRecorder.isTypeSupported(type)) || '';
}

export const videoSeconds = (steps) => INTRO + steps * STEP + OUTRO;

const clamp01 = (t) => Math.max(0, Math.min(1, t));
const easeOut = (t) => 1 - (1 - clamp01(t)) ** 3;
const easeInOut = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
};
// A little overshoot for things that pop in.
const easeBack = (t) => {
  const x = clamp01(t) - 1;
  return 1 + 2.7 * x * x * x + 1.7 * x * x;
};

/** The hiker's colours, taken from the page so the video matches the trail. */
function hikerStyle() {
  const rules = [];
  for (const sheet of document.styleSheets) {
    let list;
    try {
      list = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of list) {
      if (/^\.h-[\w-]+( \.h-[\w-]+)?$/.test(rule.selectorText || '')) rules.push(rule.cssText);
    }
  }
  return rules.join('\n');
}

/** One frame of the walk: legs and arms swung by `angle` degrees. */
async function hikerFrame(style, angle) {
  const markup = HIKER
    .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="168" ')
    .replace(/(<svg[^>]*>)/, `$1<style>${style}</style>`)
    .replace('<g class="h-leg h-front-leg">', `<g class="h-leg h-front-leg" transform="rotate(${angle} 21 33.5)">`)
    .replace('<g class="h-leg h-back-leg">', `<g class="h-leg h-back-leg" transform="rotate(${-angle} 19.4 33.5)">`)
    .replace('<g class="h-arm h-front-arm">', `<g class="h-arm h-front-arm" transform="rotate(${-angle * 0.5} 21.4 21.5)">`)
    .replace('<g class="h-arm h-back-arm">', `<g class="h-arm h-back-arm" transform="rotate(${angle * 0.6} 20.5 21.5)">`);
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
  await image.decode();
  return image;
}

async function sprite(body, size) {
  const image = new Image();
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="${size * 2}" height="${size * 2}">`
    + body.replaceAll('class="s-shadow"', 'fill="rgba(60, 40, 10, 0.22)"') + '</svg>';
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
  await image.decode();
  return image;
}

async function loadArt(steps) {
  const styles = getComputedStyle(document.documentElement);
  const color = (name) => styles.getPropertyValue('--' + name).trim();
  const pal = {
    paper: color('paper'), paper2: color('paper-2'), card: color('card'), ink: color('ink'),
    soft: color('ink-soft'), faint: color('ink-faint'), line: color('line'), sea: color('sea'),
    gold: color('gold'),
  };
  await Promise.all([
    document.fonts?.load(`800 64px ${SERIF}`), document.fonts?.load(`600 40px ${SERIF}`),
    document.fonts?.load(`700 28px ${SANS}`), document.fonts?.load(`500 22px ${SANS}`),
  ].map((p) => Promise.resolve(p).catch(() => {})));
  const style = hikerStyle();
  const angles = [0, 9, 16, 9, 0, -9, -16, -9];
  const tierIds = [...new Set(steps.map((s) => s.tier.id))];
  const names = [...new Set(LANDSCAPE.map(([name]) => name))];
  const [compass, walk, icons, scenery] = await Promise.all([
    asImage(ICON.compass, pal.sea, pal.ink, pal.card),
    Promise.all(angles.map((a) => hikerFrame(style, a))),
    Promise.all(tierIds.map((id) => {
      const tier = steps.find((s) => s.tier.id === id).tier;
      return asImage(tierIcon(id), color(tier.color), pal.ink, pal.card).then((img) => [id, img]);
    })),
    Promise.all(names.map((name) => sprite(SCENERY[name], 96).then((img) => [name, img]))),
  ]);
  return { pal, color, compass, walk, icons: new Map(icons), scenery: new Map(scenery) };
}

function wrap(ctx, text, width) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** The largest size from `size` down to `min` at which `text` fits in `lines` lines. */
function fit(ctx, text, { weight, family, size, min, width, lines: most }) {
  for (let s = size; ; s -= 2) {
    ctx.font = `${weight} ${s}px ${family}`;
    const lines = wrap(ctx, text, width);
    if ((lines.length <= most && lines.every((l) => ctx.measureText(l).width <= width)) || s <= min) {
      return { size: s, lines: lines.slice(0, most) };
    }
  }
}

function drawLines(ctx, { lines, size }, x, y, lead = 1.18) {
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * size * lead, W - 120));
}

const trailY = (x) => TRAIL_Y + 34 * Math.sin(((x - TRAIL_LEFT) / (TRAIL_RIGHT - TRAIL_LEFT)) * Math.PI * 3);
const stopX = (i, n) => TRAIL_LEFT + ((i + 1) / n) * (TRAIL_RIGHT - TRAIL_LEFT);

/** Draw one frame `t` seconds into the video. */
function draw(ctx, art, run, t) {
  const { pal } = art;
  const n = run.steps.length;
  const end = INTRO + n * STEP;
  // Which step is on screen, and how far through it.
  const k = Math.max(0, Math.min(n - 1, Math.floor((t - INTRO) / STEP)));
  const local = t - INTRO - k * STEP;
  const intro = t < INTRO;
  const outro = t >= end;

  // Paper, contours and a double border, as on the share image.
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 2;
  for (const [x, y] of [[30, 40], [700, 1250]]) {
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(x, y, 60 + i * 22, 90 + i * 30, -Math.PI / 5, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.strokeRect(28, 28, W - 56, H - 56);

  // Header.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.drawImage(art.compass, 56, 62, 60, 60);
  ctx.fillStyle = pal.ink;
  ctx.font = `700 44px ${SERIF}`;
  ctx.fillText('Geolinn', 130, 100);
  ctx.fillStyle = pal.soft;
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText(`${run.mode} · #${run.day}`, 132, 130, W - 190);

  // The card.
  ctx.fillStyle = pal.card;
  ctx.beginPath();
  ctx.roundRect(40, 168, W - 80, 660, 28);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  const cx = W / 2;

  if (intro) drawIntro(ctx, art, run, t);
  else if (outro) drawOutro(ctx, art, run, t - end);
  else drawStep(ctx, art, run, k, local);

  // Scenery on the far side of the trail.
  ctx.globalAlpha = 1;
  for (const [name, x, ground, size] of LANDSCAPE) {
    ctx.drawImage(art.scenery.get(name), x - size / 2, ground - size * 0.92, size, size);
  }

  // The trail: dashed ahead, solid behind, a flag at every stop reached.
  const hx = intro ? TRAIL_LEFT : outro ? stopX(n - 1, n) - STAND_OFF : hikerX(run, k, local);
  const plantedNow = !intro && !outro && local > 1.15;
  const reachedX = outro ? TRAIL_RIGHT : plantedNow ? stopX(k, n) : hx;
  ctx.lineCap = 'round';
  ctx.setLineDash([3, 12]);
  ctx.strokeStyle = pal.faint;
  ctx.lineWidth = 4;
  trailPath(ctx, TRAIL_LEFT, TRAIL_RIGHT);
  ctx.setLineDash([]);
  ctx.strokeStyle = pal.sea;
  ctx.lineWidth = 6;
  trailPath(ctx, TRAIL_LEFT, reachedX);
  ctx.fillStyle = pal.sea;
  ctx.beginPath();
  ctx.arc(TRAIL_LEFT, trailY(TRAIL_LEFT), 8, 0, 2 * Math.PI);
  ctx.fill();
  for (let i = 0; i < n; i++) {
    const x = stopX(i, n);
    const planted = outro ? 1 : intro ? 0 : i < k ? 1 : i === k ? clamp01((local - 1.15) / 0.3) : 0;
    if (planted > 0) drawFlag(ctx, art, run.steps[i].tier, x, trailY(x), planted);
    else {
      ctx.fillStyle = pal.card;
      ctx.strokeStyle = pal.faint;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, trailY(x), 7, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  }
  // The hiker, stepping while it walks.
  const walking = !intro && !outro && local > 0.35 && local < 1.2;
  const frame = walking ? art.walk[Math.floor(t * 12) % art.walk.length] : art.walk[0];
  const bob = walking ? Math.abs(Math.sin(t * 12 * Math.PI / 4)) * 3 : 0;
  ctx.drawImage(frame, hx - 34, trailY(hx) - 92 - bob, 68, 95);

  // Distance so far, rolling up as the hiker walks.
  const km = outro ? run.km : intro ? 0 : kmAt(run, k, local);
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.sea;
  ctx.font = `700 56px ${SERIF}`;
  ctx.fillText(fmtKm(km), cx, 1178);
  ctx.fillStyle = pal.soft;
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText(t('travelled'), cx, 1210);
}

function trailPath(ctx, from, to) {
  if (to <= from) return;
  ctx.beginPath();
  ctx.moveTo(from, trailY(from));
  for (let x = from + 4; x < to; x += 4) ctx.lineTo(x, trailY(x));
  ctx.lineTo(to, trailY(to));
  ctx.stroke();
}

function hikerX(run, k, local) {
  const n = run.steps.length;
  const from = k ? stopX(k - 1, n) - STAND_OFF : TRAIL_LEFT;
  const to = stopX(k, n) - STAND_OFF;
  return from + (to - from) * easeInOut((local - 0.35) / 0.85);
}

function kmAt(run, k, local) {
  const before = run.steps.slice(0, k).reduce((s, x) => s + x.points, 0) * KM_PER_POINT;
  return before + run.steps[k].points * KM_PER_POINT * easeInOut((local - 0.35) / 0.85);
}

function drawFlag(ctx, art, tier, x, y, grow) {
  const h = 46 * easeBack(grow);
  ctx.strokeStyle = art.pal.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h);
  ctx.stroke();
  ctx.fillStyle = art.color(tier.color);
  ctx.beginPath();
  ctx.moveTo(x + 1.5, y - h);
  ctx.lineTo(x + 1.5 + 30 * grow, y - h + 6);
  ctx.lineTo(x + 1.5 + 22 * grow, y - h + 12);
  ctx.lineTo(x + 1.5 + 30 * grow, y - h + 20);
  ctx.lineTo(x + 1.5, y - h + 24);
  ctx.closePath();
  ctx.fill();
  if (tier.id === 'gem') {
    ctx.strokeStyle = art.color('t6');
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 4);
    ctx.lineTo(x + 9, y + 16);
    ctx.moveTo(x + 9, y + 4);
    ctx.lineTo(x - 9, y + 16);
    ctx.stroke();
  }
}

function drawIntro(ctx, art, run, t) {
  const { pal } = art;
  const cx = W / 2;
  const a = easeOut(t / 0.5);
  ctx.globalAlpha = a;
  ctx.save();
  ctx.translate(cx, 360);
  ctx.rotate((1 - easeOut(t / 1.2)) * -Math.PI / 3);
  ctx.drawImage(art.compass, -90, -90, 180, 180);
  ctx.restore();
  ctx.fillStyle = pal.ink;
  ctx.font = `800 84px ${SERIF}`;
  ctx.fillText('Geolinn', cx, 560);
  ctx.fillStyle = pal.sea;
  ctx.font = `700 28px ${SANS}`;
  ctx.fillText(`${run.mode} #${run.day}`, cx, 612, W - 140);
  ctx.globalAlpha = easeOut((t - 0.4) / 0.5);
  ctx.fillStyle = pal.soft;
  ctx.font = `500 26px ${SANS}`;
  drawLines(ctx, { lines: wrap(ctx, t(run.steps.length === 1 ? 'One prompt. The rarer the answer, the further the hiker goes.' : '{n} prompts. The rarer the answer, the further the hiker goes.', { n: run.steps.length }), 520), size: 26 }, cx, 690, 1.4);
}

function drawStep(ctx, art, run, k, local) {
  const { pal } = art;
  const step = run.steps[k];
  const cx = W / 2;
  const n = run.steps.length;
  ctx.globalAlpha = easeOut(local / 0.25);
  ctx.fillStyle = pal.sea;
  ctx.font = `700 22px ${SANS}`;
  ctx.fillText(upper(t('Prompt {k} of {n}', { k: k + 1, n })), cx, 228);
  ctx.fillStyle = pal.ink;
  const q = fit(ctx, step.prompt, { weight: 600, family: SERIF, size: 46, min: 30, width: 560, lines: 3 });
  ctx.font = `600 ${q.size}px ${SERIF}`;
  drawLines(ctx, q, cx, 290 + (3 - q.lines.length) * q.size * 0.55);
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 450);
  ctx.lineTo(W - 120, 450);
  ctx.stroke();

  // The answer pops in, with rays for the treasure.
  const pop = clamp01((local - 0.25) / 0.35);
  if (!pop) return;
  const gem = step.tier.id === 'gem';
  if (gem) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(42, 456, W - 84, 370, [0, 0, 26, 26]);
    ctx.clip();
    ctx.globalAlpha = 0.35 * easeOut(pop);
    ctx.translate(cx, 560);
    ctx.rotate(local * 0.6);
    ctx.fillStyle = pal.gold;
    for (let i = 0; i < 14; i++) {
      ctx.rotate((2 * Math.PI) / 14);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-22, -260);
      ctx.lineTo(22, -260);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = easeOut(pop);
  ctx.save();
  ctx.translate(cx, 548);
  const s = 0.7 + 0.3 * easeBack(pop);
  ctx.scale(s, s);
  const lost = !step.answer;
  ctx.fillStyle = lost ? pal.faint : pal.ink;
  const a = fit(ctx, step.answer || step.missed, { weight: 800, family: SERIF, size: lost ? 50 : 66, min: 34, width: 580, lines: 2 });
  ctx.font = `800 ${a.size}px ${SERIF}`;
  drawLines(ctx, a, 0, (a.lines.length === 1 ? 20 : -a.size * 0.38));
  ctx.restore();

  // Tier, points and how many others said it.
  const tierIn = clamp01((local - 0.5) / 0.3);
  ctx.globalAlpha = easeOut(tierIn);
  const icon = art.icons.get(step.tier.id);
  ctx.font = `700 30px ${SANS}`;
  const label = step.tier.name;
  const width = 56 + 14 + ctx.measureText(label).width;
  const x0 = cx - width / 2;
  ctx.drawImage(icon, x0, 642, 56, 56);
  ctx.textAlign = 'left';
  ctx.fillStyle = art.color(step.tier.color);
  ctx.fillText(label, x0 + 70, 681);
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.sea;
  ctx.font = `700 34px ${SANS}`;
  ctx.fillText(step.points ? fmtPlusKm(step.points * KM_PER_POINT) : t('No distance'), cx, 750);
  if (step.odds) {
    ctx.fillStyle = pal.soft;
    ctx.font = `500 22px ${SANS}`;
    ctx.fillText(step.odds, cx, 790, 580);
  }
}

function drawOutro(ctx, art, run, t) {
  const { pal } = art;
  const cx = W / 2;
  ctx.globalAlpha = easeOut(t / 0.4);
  ctx.fillStyle = pal.sea;
  ctx.font = `700 22px ${SANS}`;
  ctx.fillText(upper(t('Expedition complete')), cx, 236);
  ctx.fillStyle = pal.ink;
  ctx.font = `800 92px ${SERIF}`;
  ctx.fillText(fmtKm(run.km), cx, 345, W - 140);
  ctx.fillStyle = pal.soft;
  ctx.font = `500 28px ${SANS}`;
  ctx.fillText(lang === 'en' ? `Reached ${run.reached.replace(/^The /, 'the ')}` : t('Reached {place}', { place: t(run.reached) }), cx, 395, W - 140);
  ctx.fillStyle = pal.ink;
  ctx.font = `600 40px ${SERIF}`;
  ctx.fillText(run.rank, cx, 465, W - 140);
  const size = Math.min(64, 520 / run.steps.length - 8);
  run.steps.forEach((step, i) => {
    ctx.globalAlpha = easeBack((t - 0.3 - i * 0.08) / 0.3);
    const x = cx - (run.steps.length * (size + 10) - 10) / 2 + i * (size + 10);
    ctx.fillStyle = pal.paper;
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, 520, size, size, 12);
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(art.icons.get(step.tier.id), x + size * 0.14, 520 + size * 0.14, size * 0.72, size * 0.72);
  });
  ctx.globalAlpha = easeOut((t - 1) / 0.5);
  ctx.fillStyle = pal.ink;
  ctx.font = `700 34px ${SANS}`;
  ctx.fillText(t('Can you go further?'), cx, 690);
  ctx.fillStyle = pal.sea;
  ctx.font = `700 30px ${SANS}`;
  ctx.fillText(SITE, cx, 745);
}

/**
 * Record the run as a video. `run` holds mode, day, km, reached, rank and
 * steps ({ prompt, answer, missed, tier, points, odds }). Draws on `canvas` as
 * it records, so the canvas doubles as a live preview. Takes as long as the
 * video, and stops with an error if the tab is hidden, since browsers pause
 * drawing in hidden tabs.
 */
export async function recordRunVideo(canvas, run, { onProgress, signal } = {}) {
  const type = videoType();
  if (!type) throw new Error('unsupported');
  useFonts();
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const art = await loadArt(run.steps);
  if (signal?.aborted) throw new DOMException('Stopped', 'AbortError');
  draw(ctx, art, run, 0);
  const stream = canvas.captureStream(FPS);
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 3_000_000 });
  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  const stopped = new Promise((resolve) => {
    recorder.onstop = resolve;
  });
  const length = videoSeconds(run.steps.length);
  let failure = null;
  let frame = 0;
  const finish = (error) => {
    failure = failure || error;
  };
  const onHide = () => {
    if (document.hidden) finish(new Error('hidden'));
  };
  const onAbort = () => finish(new DOMException('Stopped', 'AbortError'));
  document.addEventListener('visibilitychange', onHide);
  signal?.addEventListener('abort', onAbort);
  recorder.start(500);
  const start = performance.now();
  try {
    await new Promise((resolve) => {
      const tick = () => {
        const t = (performance.now() - start) / 1000;
        if (failure || t >= length + 0.2) return resolve();
        draw(ctx, art, run, Math.min(t, length));
        onProgress?.(Math.min(1, t / length));
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
  } finally {
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', onHide);
    signal?.removeEventListener('abort', onAbort);
    recorder.stop();
    await stopped;
    stream.getTracks().forEach((track) => track.stop());
  }
  if (failure) throw failure;
  const mime = type.split(';')[0];
  const blob = new Blob(chunks, { type: mime });
  return new File([blob], `geolinn-run.${mime === 'video/mp4' ? 'mp4' : 'webm'}`, { type: mime });
}
