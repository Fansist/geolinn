#!/usr/bin/env node
// Draws the app icons (img/icon-*.png): the compass on a chart.
//   node tools/make-icons.mjs
// Needs Playwright with Chromium (a local install, or a global one on NODE_PATH).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
}

// `scale` shrinks the compass for the round masks of Android; `corner` rounds the tile.
const icon = ({ scale = 1, corner = 0 }) => {
  const ticks = Array.from({ length: 24 }, (_, i) => {
    const long = i % 6 === 0;
    return `<path d="M0 -${long ? 150 : 158}V-172" stroke="#1d6a72" stroke-width="${long ? 9 : 5}" transform="rotate(${i * 15})"/>`;
  }).join('');
  const contours = [[110, 96, 60], [110, 96, 100], [110, 96, 142], [110, 96, 188], [420, 452, 52], [420, 452, 92], [420, 452, 136], [420, 452, 184]]
    .map(([x, y, r], i) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.22}" ry="${r}" transform="rotate(${i < 4 ? -24 : 18} ${x} ${y})"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%" style="display:block">
    <defs>
      <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27808a"/><stop offset="1" stop-color="#134b53"/></linearGradient>
      <radialGradient id="face" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#ecdfc3"/></radialGradient>
      <clipPath id="tile"><rect width="512" height="512" rx="${corner}"/></clipPath>
    </defs>
    <g clip-path="url(#tile)">
      <rect width="512" height="512" fill="url(#sea)"/>
      <g fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="5">${contours}</g>
      <g transform="translate(256 256) scale(${scale})">
        <circle r="206" fill="#0d3a41" opacity=".35" cy="10"/>
        <circle r="202" fill="#f3ead6"/>
        <circle r="184" fill="url(#face)" stroke="#1d6a72" stroke-width="12"/>
        ${ticks}
        <g transform="rotate(24)">
          <path d="M0 140L36 0L0 -20L-36 0Z" fill="#1d6a72"/>
          <path d="M0 140L0 -20L-36 0Z" fill="#134b53"/>
          <path d="M0 -146L38 0L0 20L-38 0Z" fill="#d65a33"/>
          <path d="M0 -146L0 20L-38 0Z" fill="#b44420"/>
        </g>
        <circle r="17" fill="#f3ead6" stroke="#134b53" stroke-width="7"/>
      </g>
    </g>
  </svg>`;
};

const browser = await chromium.launch();
for (const [name, size, look] of [
  ['icon-192', 192, { scale: 1, corner: 112 }],
  ['icon-512', 512, { scale: 1, corner: 112 }],
  ['icon-mask-512', 512, { scale: 0.82 }],
  ['icon-180', 180, { scale: 0.96 }],
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(`<body style="margin:0;background:transparent">${icon(look)}</body>`);
  await page.screenshot({ path: fileURLToPath(new URL(`../img/${name}.png`, import.meta.url)), omitBackground: true });
  await page.close();
}
await browser.close();
