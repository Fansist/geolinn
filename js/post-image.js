// "Today's question" as an image, for posting on YouTube Community, Shorts or
// social media. Drawn on a canvas from the site's palette and fonts, in the
// player's language, square (1080 x 1080) or tall (1080 x 1920).

import { ICON, tierIcon } from './art.js';
import { asImage } from './share-image.js';
import { TIER_BY_ID } from './tiers.js';

const W = 1080;
const SITE = 'fansist.github.io/geolinn';
const LADDER = ['path', 'trod', 'scenic', 'remote', 'uncharted', 'gem'];

/** Lines of `text` that fit `width` at the current font, breaking at spaces. */
function wrap(ctx, text, width) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

async function svgImage(markup, w, h = w) {
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    markup.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w)}" height="${Math.round(h)}" `));
  await image.decode();
  return image;
}

async function loadImage(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/**
 * Draw the post. `o` holds the already-translated strings:
 * { tall, eyebrow, kicker, question, ask, common, rare, flag, outline, emblem, badge, rtl }
 * `outline` is { d, box } from world.json; `emblem` is an SVG string.
 */
export async function makePostImage(o) {
  const H = o.tall ? 1920 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const styles = getComputedStyle(document.documentElement);
  const color = (name) => styles.getPropertyValue('--' + name).trim();
  const paper = color('paper');
  const ink = color('ink');
  const soft = color('ink-soft');
  const sea = color('sea');
  const card = color('card');
  const line = color('line');
  const gold = color('t6') || '#c9962b';
  const serif = styles.getPropertyValue('--font-display').trim() || 'Fraunces, Georgia, serif';
  const sans = styles.getPropertyValue('--font-ui').trim() || '"DM Sans", system-ui, sans-serif';
  await Promise.all([
    document.fonts.load(`700 80px ${serif}`),
    document.fonts.load(`600 40px ${sans}`),
  ]).catch(() => {});
  ctx.direction = o.rtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Paper, contour lines in two corners and a double border, like the field map.
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  for (const [x, y] of [[60, 40], [W - 70, H - 40]]) {
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse(x, y, 80 + i * 26, 110 + i * 34, -Math.PI / 5, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
  // A dotted trail across the page, ending at an X.
  ctx.save();
  ctx.setLineDash([2, 18]);
  ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = sea;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  const endX = 230;
  const endY = o.tall ? 260 : 150;
  ctx.moveTo(110, H - 120);
  ctx.bezierCurveTo(30, H * 0.7, 150, H * 0.4, endX - 40, endY + 40);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 6;
  ctx.strokeStyle = gold;
  ctx.beginPath();
  ctx.moveTo(endX - 18, endY - 18);
  ctx.lineTo(endX + 18, endY + 18);
  ctx.moveTo(endX + 18, endY - 18);
  ctx.lineTo(endX - 18, endY + 18);
  ctx.stroke();
  ctx.restore();
  ctx.strokeRect(34, 34, W - 68, H - 68);
  ctx.strokeRect(47, 47, W - 94, H - 94);

  const font = (weight, size, family) => (ctx.font = `${weight} ${size}px ${family}`);
  const say = (text, x, y, fill, max = W - 220) => {
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y, max);
  };

  // Masthead: compass, name and which expedition.
  const top = o.tall ? 150 : 72;
  const cs = o.tall ? 96 : 80;
  const compass = await asImage(ICON.compass, sea, ink, card);
  ctx.drawImage(compass, W / 2 - cs / 2, top, cs, cs);
  font(700, o.tall ? 92 : 68, serif);
  say('Geolinn', W / 2, top + (o.tall ? 190 : 140), ink);
  font(600, o.tall ? 36 : 30, sans);
  say(o.eyebrow, W / 2, top + (o.tall ? 245 : 182), soft);

  // The question card.
  const cardTop = top + (o.tall ? 300 : 214);
  const cardH = o.tall ? 1060 : 640;
  const cardX = 100;
  const cardW = W - 200;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.12)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = card;
  ctx.beginPath();
  ctx.roundRect(cardX, cardTop, cardW, cardH, 32);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  ctx.stroke();

  let y = cardTop + (o.tall ? 92 : 66);
  if (o.emblem || o.badge) {
    font(700, o.tall ? 30 : 26, sans);
    const label = (o.badge || '').toUpperCase();
    const tw = label ? ctx.measureText(label).width : 0;
    const iw = o.emblem ? (o.tall ? 54 : 46) : 0;
    const gap = label && iw ? 14 : 0;
    const startX = W / 2 - (tw + iw + gap) / 2;
    if (o.emblem) {
      // The page styles emblems with CSS (line drawings); an image needs that written in.
      const styled = o.emblem.replace('<svg ', `<svg fill="none" stroke="${gold}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" `)
        .replace(/class="fill"/g, `fill="${gold}" stroke="none"`);
      const em = await svgImage(styled, iw);
      ctx.drawImage(em, o.rtl ? startX + tw + gap : startX, y - iw * 0.8, iw, iw);
    }
    if (label) {
      ctx.textAlign = 'left';
      ctx.direction = 'ltr';
      ctx.fillStyle = gold;
      ctx.fillText(label, o.rtl ? startX : startX + iw + gap, y);
      ctx.textAlign = 'center';
      ctx.direction = o.rtl ? 'rtl' : 'ltr';
    }
    y += o.tall ? 64 : 52;
  }
  font(700, o.tall ? 32 : 28, sans);
  ctx.save();
  if (!o.rtl) ctx.letterSpacing = '4px';
  say(o.kicker.toUpperCase(), W / 2, y, sea);
  ctx.restore();
  y += o.tall ? 40 : 30;

  // A flag or an outline stands in for the country.
  // With no rarity ladder (the Outline daily), the shape gets the room.
  const picH = o.flag || o.outline ? (o.common ? (o.tall ? 320 : 140) : (o.tall ? 520 : 240)) : 0;
  if (o.flag) {
    const flag = await loadImage(o.flag).catch(() => null);
    if (flag) {
      const fw = picH * 4 / 3;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.18)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;
      ctx.drawImage(flag, W / 2 - fw / 2, y + 10, fw, picH);
      ctx.restore();
      ctx.strokeStyle = line;
      ctx.strokeRect(W / 2 - fw / 2, y + 10, fw, picH);
    }
    y += picH + 24;
  } else if (o.outline) {
    const [x0, y0, x1, y1] = o.outline.box;
    const pad = Math.max(x1 - x0, y1 - y0) * 0.06;
    const vb = `${x0 - pad} ${y0 - pad} ${x1 - x0 + 2 * pad} ${y1 - y0 + 2 * pad}`;
    const sw = Math.max(x1 - x0, y1 - y0) * 0.012;
    // Fit the shape, keeping its proportions, in a box 1.6 times as wide as it is tall.
    const aspect = (x1 - x0 + 2 * pad) / (y1 - y0 + 2 * pad);
    const dw = Math.min(picH * 1.6, picH * aspect);
    const dh = dw / aspect;
    const shape = await svgImage(`<svg viewBox="${vb}"><path d="${o.outline.d}" fill="${sea}" fill-opacity=".16" stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"/></svg>`, dw * 2, dh * 2);
    ctx.drawImage(shape, W / 2 - dw / 2, y + 4 + (picH - dh) / 2, dw, dh);
    y += picH + 24;
  }

  // The question, as big as fits above the ladder: at most 4 lines.
  const ladderY = cardTop + cardH - (o.common ? (o.tall ? 250 : 160) : (o.tall ? 110 : 64));
  const room = ladderY - y - (o.tall ? 90 : 64);
  let size = o.tall ? 108 : 78;
  let lines;
  for (;;) {
    font(700, size, serif);
    lines = wrap(ctx, o.question, cardW - 110);
    if ((lines.length <= 4 && lines.length * size * 1.18 <= room) || size <= 36) break;
    size -= 4;
  }
  const lh = size * 1.18;
  y += Math.max(0, (room - lines.length * lh) / 2) + size * 0.9;
  for (const l of lines) {
    say(l, W / 2, y, ink, cardW - 90);
    y += lh;
  }

  // "Rarer answers score more": the tier ladder from common to rare.
  font(600, o.tall ? 38 : 32, sans);
  say(o.ask, W / 2, ladderY, soft, cardW - 90);
  if (o.common) await ladder();
  async function ladder() {
  const marks = await Promise.all(LADDER.map((id) => asImage(tierIcon(id), color(TIER_BY_ID[id].color), ink, card)));
  const m = o.tall ? 84 : 66;
  const step = m + (o.tall ? 26 : 22);
  const rowW = step * marks.length - (step - m);
  const rowY = ladderY + (o.tall ? 40 : 30);
  const order = o.rtl ? [...marks].reverse() : marks;
  for (const [i, mark] of order.entries()) {
    const x = W / 2 - rowW / 2 + i * step;
    ctx.beginPath();
    ctx.roundRect(x, rowY, m, m, 16);
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.strokeStyle = line;
    ctx.stroke();
    ctx.drawImage(mark, x + m * 0.14, rowY + m * 0.14, m * 0.72, m * 0.72);
  }
  font(600, o.tall ? 26 : 22, sans);
  ctx.textAlign = 'left';
  const left = W / 2 - rowW / 2;
  const right = W / 2 + rowW / 2;
  // Common sits under the first mark and rare under the last, whichever way the page reads.
  say(o.rtl ? o.rare : o.common, left, rowY + m + (o.tall ? 38 : 32), o.rtl ? gold : soft, rowW / 2);
  ctx.textAlign = 'right';
  say(o.rtl ? o.common : o.rare, right, rowY + m + (o.tall ? 38 : 32), o.rtl ? soft : gold, rowW / 2);
  ctx.textAlign = 'center';
  }

  // The address, in a pill at the bottom.
  font(700, o.tall ? 40 : 34, sans);
  ctx.direction = 'ltr';
  const pillW = ctx.measureText(SITE).width + 80;
  const pillY = H - (o.tall ? 230 : 132);
  const pillH = o.tall ? 84 : 70;
  ctx.fillStyle = sea;
  ctx.beginPath();
  ctx.roundRect(W / 2 - pillW / 2, pillY, pillW, pillH, pillH / 2);
  ctx.fill();
  say(SITE, W / 2, pillY + pillH * 0.66, card, pillW);

  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((value) => (value ? resolve(value) : reject(new Error('Could not draw the image'))), 'image/png'));
  return { blob, url: URL.createObjectURL(blob) };
}
