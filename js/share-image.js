import { ICON, tierIcon } from './art.js';

const SIZE = 1080;
const SITE = 'fansist.github.io/geolinn/';

export async function asImage(svg, color, ink, paper) {
  const markup = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ')
    .replaceAll('currentColor', color)
    .replaceAll('var(--icon-line, var(--ink, #26221c))', ink)
    .replaceAll('var(--card, #fff)', paper);
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
  await image.decode();
  return image;
}

/** Make a square result card from the current palette and existing tier art. */
export async function makeShareImage({ mode, day, distance, tiers }) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const styles = getComputedStyle(document.documentElement);
  const color = (name) => styles.getPropertyValue('--' + name).trim();
  const paper = color('paper');
  const ink = color('ink');
  const sea = color('sea');
  const card = color('card');
  const line = color('line');
  const [compass, ...marks] = await Promise.all([
    asImage(ICON.compass, sea, ink, card),
    ...tiers.map((tier) => asImage(tierIcon(tier.id), color(tier.color), ink, card)),
  ]);

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  // Contours around the edge and a double border echo the field map.
  for (const [x, y] of [[65, 34], [1000, 1035]]) {
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.ellipse(x, y, 75 + i * 24, 105 + i * 32, -Math.PI / 5, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.strokeRect(36, 36, 1008, 1008);
  ctx.strokeRect(49, 49, 982, 982);
  ctx.fillStyle = card;
  ctx.strokeStyle = line;
  ctx.beginPath();
  ctx.roundRect(116, 102, 848, 876, 30);
  ctx.fill();
  ctx.stroke();

  const serif = styles.getPropertyValue('--font-display').trim() || 'Fraunces, Georgia, serif';
  const sans = styles.getPropertyValue('--font-ui').trim() || '"DM Sans", system-ui, sans-serif';
  const text = (label, y, font, fill) => {
    ctx.font = font.replace('Fraunces, Georgia, serif', serif).replace('"DM Sans", system-ui, sans-serif', sans);
    ctx.fillStyle = fill;
    ctx.fillText(label, SIZE / 2, y, 748);
  };
  ctx.textAlign = 'center';
  ctx.drawImage(compass, 491, 142, 98, 98);
  text('Geolinn', 337, '700 100px Fraunces, Georgia, serif', ink);
  text(mode + ' · #' + day, 406, '600 36px "DM Sans", system-ui, sans-serif', color('ink-soft'));

  ctx.strokeStyle = line;
  ctx.beginPath();
  ctx.moveTo(220, 454);
  ctx.lineTo(860, 454);
  ctx.stroke();
  text(distance, 610, '700 116px Fraunces, Georgia, serif', sea);
  for (const [i, mark] of marks.entries()) {
    const x = (SIZE - (96 * marks.length - 14)) / 2 + i * 96;
    ctx.beginPath();
    ctx.roundRect(x, 706, 82, 82, 16);
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(mark, x + 11, 717, 60, 60);
  }
  text(SITE, 906, '500 32px "DM Sans", system-ui, sans-serif', color('ink-soft'));

  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((value) => value ? resolve(value) : reject(new Error('Could not draw result image')), 'image/png'));
  return new File([blob], 'geolinn-result.png', { type: 'image/png' });
}

export async function shareResultFile(file) {
  const files = [file];
  if (navigator.share && navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files });
      return false;
    } catch (error) {
      if (error.name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
