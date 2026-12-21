// Geolinn's drawings: tier icons, the hiker, map scenery and the landing
// pieces (flag, dragon, treasure chest). Everything is inline SVG so it scales,
// themes with CSS custom properties and needs no image files.
//
// Icons draw their outlines in `--icon-line` (falls back to the text colour)
// and their main fill in `currentColor`, so `color: var(--c)` tints them.

const LINE = 'var(--icon-line, var(--ink, #26221c))';
const svg = (viewBox, body, cls = '', extra = '') =>
  `<svg class="${cls}" viewBox="${viewBox}" aria-hidden="true" focusable="false"${extra}>${body}</svg>`;

// ----------------------------------------------------------------- tier icons
// 24 x 24, 1.6 px outlines.
const TIER_PATHS = {
  // The Outline daily: a country named from its shape.
  found: `
    <path d="M7 4.5 12 3l5.5 2.5 2 5.5-1.5 6-6 4-5.5-2.5L4 13z" fill="currentColor" opacity=".22"/>
    <path d="m8 12.2 3 3 5.5-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  lost: `
    <circle cx="16.5" cy="8" r="3.4" fill="currentColor" opacity=".35"/>
    <path d="M3.5 10.5h12.5M6.5 14.5h14M3 18.5h11.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
  path: `
    <path d="M9.6 4.5 4 20.5h16L14.4 4.5z" fill="currentColor" opacity=".28"/>
    <path d="M9.6 4.5 4 20.5M14.4 4.5 20 20.5" fill="none" stroke="${LINE}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M12 6.2v2M12 10.6v2.6M12 15.8v3.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <path d="M2.5 4.5h19" fill="none" stroke="${LINE}" stroke-width="1.2" stroke-linecap="round" opacity=".5"/>`,
  trap: `
    <path d="M8.4 8 9.9 5.4h4.2L15.6 8" fill="currentColor" stroke="${LINE}" stroke-width="1.5" stroke-linejoin="round"/>
    <rect x="3" y="8" width="18" height="12" rx="2.6" fill="currentColor" stroke="${LINE}" stroke-width="1.6"/>
    <circle cx="12" cy="14" r="3.8" fill="#fff8ea" stroke="${LINE}" stroke-width="1.6"/>
    <circle cx="12" cy="14" r="1.7" fill="${LINE}"/>
    <circle cx="17.7" cy="10.6" r="1" fill="#fff8ea"/>`,
  trod: `
    <path d="M7.2 3.8h5.6v7.6l5.6 2.9a3.6 3.6 0 0 1 2 3.2v2.6H4.6v-4.3L7.2 13z" fill="currentColor" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M4.6 17.6h15.8" fill="none" stroke="${LINE}" stroke-width="1.4"/>
    <path d="M9 6.8h3.8M9 9.2h3.8M12.8 11.6l1.6.9" fill="none" stroke="${LINE}" stroke-width="1.3" stroke-linecap="round"/>`,
  scenic: `
    <circle cx="17.2" cy="6.8" r="2.7" fill="#f0b43c" stroke="${LINE}" stroke-width="1.2"/>
    <path d="M1.8 19.5 8.6 8.4l3.6 5.6 2.4-3.4 7.6 8.9z" fill="currentColor" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="m6.6 11.7 2-3.3 2.1 3.3-1.1-.6-1 .9-1-.9z" fill="#fff8ea"/>`,
  remote: `
    <path d="M12 5.2V2.6l3.4 1.3L12 5.1" fill="#e4572e" stroke="${LINE}" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M2.6 19.8 12 5.2l9.4 14.6z" fill="currentColor" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12 10.8 8.9 19.8h6.2z" fill="${LINE}" opacity=".85"/>
    <path d="M1.4 19.8h21.2" fill="none" stroke="${LINE}" stroke-width="1.6" stroke-linecap="round"/>`,
  uncharted: `
    <path d="M2 19.6c1.7-1.3 3.4-1.3 5 0s3.4 1.3 5 0 3.4-1.3 5 0 3.4 1.3 5 0" fill="none" stroke="${LINE}" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
    <path d="M4 18.4c0-3.6 1.6-5.6 3.4-5.6S10.6 14.8 10.6 17v1.4M10.6 17.6c0-5.4 2.4-9.6 6-9.6 2.4 0 4 1.7 4.1 3.6l-2.9.5c-.3-.8-.8-1.2-1.5-1.2-1.5 0-2.5 2.6-2.5 6.7" fill="currentColor" stroke="${LINE}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="m13.8 8.9-.9-2.6 2.1 1.4.6-2.4 1.2 2.2" fill="currentColor" stroke="${LINE}" stroke-width="1.2" stroke-linejoin="round"/>
    <circle cx="17.6" cy="10.2" r=".85" fill="#fff8ea"/>`,
  gem: `
    <path d="M3 21c1.6-.6 2.4-2 4-2.5s2.6.4 4-.6 1.4-2.8 2.6-3.6" fill="none" stroke="${LINE}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="1.4 2.4"/>
    <path d="m13.6 4.6 6.8 6.8m0-6.8-6.8 6.8" fill="none" stroke="#c4372a" stroke-width="3.2" stroke-linecap="round"/>
    <path d="m5.5 6.5.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8z" fill="currentColor"/>`,
};

/** A tier icon as an inline SVG. */
export function tierIcon(id, cls = '') {
  return svg('0 0 24 24', TIER_PATHS[id] || TIER_PATHS.lost, `ticon ${cls}`.trim(), ` data-tier="${id}"`);
}

// --------------------------------------------------------------- small icons
export const ICON = {
  compass: svg('0 0 24 24', `
    <circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <path d="m12 4.6 2.2 7.4L12 19.4 9.8 12z" fill="currentColor"/>
    <path d="m12 12 2.2 0L12 19.4z" fill="var(--card, #fff)" opacity=".55"/>`, 'icon'),
};

// --------------------------------------------------------------------- hiker
// 40 x 56, feet at (20, 53), walking to the right. Legs and arms swing around
// the hip (20, 33) and shoulder (21, 21) in CSS.
export const HIKER = svg('0 0 40 56', `
  <ellipse class="h-shadow" cx="20" cy="53.4" rx="9.5" ry="2.1"/>
  <g class="h-arm h-back-arm"><path d="M20.5 21.5 18.6 29.4" class="h-sleeve"/><circle cx="18.4" cy="30.2" r="1.7" class="h-skin"/></g>
  <g class="h-leg h-back-leg">
    <path d="M19.4 33.5 19.2 46.6" class="h-trouser"/>
    <path d="M16.6 46.2h5.2c1.6 0 3 .9 3.4 2.6l.3 1.4h-8.9z" class="h-boot"/>
  </g>
  <g class="h-body">
    <rect x="8.6" y="15.6" width="10.6" height="4.2" rx="2.1" class="h-roll"/>
    <path d="M9.4 20.4c0-1.3 1-2.2 2.3-2.2h5.6v14.6h-5.6a2.3 2.3 0 0 1-2.3-2.3z" class="h-pack"/>
    <path d="M10.6 27.4h6.6" class="h-strap"/>
    <path d="M16.2 21c0-2.5 2.1-4.1 4.6-4.1s4.6 1.6 4.6 4.1v13.2h-9.2z" class="h-jacket"/>
    <path d="M16.2 30.6h9.2" class="h-belt"/>
    <circle cx="22" cy="12.6" r="4.2" class="h-skin"/>
    <path d="M14.6 9.6c2.2-1 12.2-1 14.4 0 .6.3.4 1-.2 1.1-4.4.6-9.6.6-14 0-.6-.1-.8-.8-.2-1.1z" class="h-hat"/>
    <path d="M18.3 9.4c0-3.4 1.7-5 3.8-5s3.8 1.6 3.8 5z" class="h-hat"/>
    <path d="M18.4 8.1h7.4" class="h-band"/>
    <circle cx="24.4" cy="12.3" r=".6" class="h-eye"/>
  </g>
  <g class="h-leg h-front-leg">
    <path d="M21 33.5 21.2 46.6" class="h-trouser"/>
    <path d="M18.4 46.2h5.2c1.6 0 3 .9 3.4 2.6l.3 1.4h-8.9z" class="h-boot"/>
  </g>
  <g class="h-arm h-front-arm">
    <path d="M27.8 15.2 25.2 52" class="h-stick"/>
    <path d="M21.4 21.5 25.4 28.6" class="h-sleeve"/>
    <circle cx="26" cy="29.4" r="1.8" class="h-skin"/>
  </g>`, 'hiker');

// ---------------------------------------------------------------- the flag
/** A pennant on a pole, planted where the hiker stops. Tinted by --c. */
export function flag(tierId) {
  return `<div class="j-flag" data-tier="${tierId}">${svg('0 0 34 52', `
    <path d="M5 51V3" class="f-pole"/>
    <circle cx="5" cy="3" r="2" class="f-knob"/>
    <path d="M6 5h24l-5.5 8 5.5 8H6z" class="f-cloth"/>
    <ellipse cx="5" cy="51" rx="4.5" ry="1.4" class="f-hole"/>`)}<span class="f-icon">${tierIcon(tierId)}</span></div>`;
}

// ------------------------------------------------------------ map scenery
// 40 x 40 sprites drawn with a little shading. Ground sits at y = 36.
const SHADOW = '<ellipse cx="20" cy="36.5" rx="13" ry="2.6" class="s-shadow"/>';
export const SCENERY = {
  house: `${SHADOW}
    <path d="M9 21.5h22V36H9z" fill="#f4e6c8" stroke="#5b4a35" stroke-width="1.2"/>
    <path d="M23 21.5h8V36h-8z" fill="#e2cfa6"/>
    <path d="M6.5 22.5 20 11l13.5 11.5" fill="#c4532f" stroke="#5b4a35" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M20 11 33.5 22.5h-5.6L20 15.5z" fill="#a2401f"/>
    <path d="M25.5 14.2V10h3v6.8" fill="#8a6b4a" stroke="#5b4a35" stroke-width="1.1"/>
    <path d="M17.2 36v-6.4a2.8 2.8 0 0 1 5.6 0V36" fill="#7b5a3a" stroke="#5b4a35" stroke-width="1.1"/>
    <rect x="11.4" y="25" width="3.6" height="3.4" fill="#9cc3cf" stroke="#5b4a35" stroke-width="1"/>
    <rect x="25.6" y="25" width="3.6" height="3.4" fill="#9cc3cf" stroke="#5b4a35" stroke-width="1"/>`,
  tree: `${SHADOW}
    <path d="M19 36V25.5h2.4V36" fill="#7b5a3a" stroke="#5b4a35" stroke-width="1.1"/>
    <path d="M20 8.5c5.4 0 9.6 3.8 9.6 8.6 0 4.6-4 8.4-9.6 8.4s-9.6-3.8-9.6-8.4c0-4.8 4.2-8.6 9.6-8.6z" fill="#6f9e4f" stroke="#3f5a2c" stroke-width="1.2"/>
    <path d="M23.6 10.6c3.4 1.4 6 4.6 6 6.5 0 4.6-4 8.4-9.6 8.4-2.6 0-4.9-.8-6.6-2.2 7.6 1.2 12.6-4 10.2-12.7z" fill="#557f3b"/>
    <path d="M15.4 14.2c.9-1.6 2.5-2.6 4.2-2.9" fill="none" stroke="#a7c97d" stroke-width="1.4" stroke-linecap="round"/>`,
  pine: `${SHADOW}
    <path d="M18.9 36v-4.6h2.2V36" fill="#6b4c30"/>
    <path d="M20 5.5 12.6 17h3.6L10.8 25h4.2L9.4 32.2h21.2L25 25h4.2l-5.4-8h3.6z" fill="#3f7a55" stroke="#284c36" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M20 5.5v26.7h10.6L25 25h4.2l-5.4-8h3.6z" fill="#326346"/>`,
  field: `
    <path d="M4 33.5 9 22h22l5 11.5z" fill="#e5cf7c" stroke="#8b7440" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M20 22v11.5M13.5 22l-2.6 11.5M26.5 22l2.6 11.5" fill="none" stroke="#c4a957" stroke-width="1.1"/>
    <path d="M7.4 26.6h25.2M5.8 30.2h28.4" fill="none" stroke="#c4a957" stroke-width=".9"/>`,
  hill: `
    <path d="M2 35c3.6-11 9.8-17.5 18-17.5S34.4 24 38 35z" fill="#9dbb73" stroke="#5c7a3e" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M20 17.5c8.2 0 14.4 6.5 18 17.5H24c2.6-6.4 1.6-13.2-4-17.5z" fill="#86a65f"/>
    <path d="M9 30c1.5-1.4 3-1.4 4.4 0M15.6 25c1.2-1 2.4-1 3.6 0" fill="none" stroke="#5c7a3e" stroke-width="1" stroke-linecap="round"/>`,
  cactus: `${SHADOW}
    <path d="M17.6 36V10.4a2.4 2.4 0 0 1 4.8 0V36z" fill="#6c9b58" stroke="#3d5e31" stroke-width="1.2"/>
    <path d="M17.6 24.5h-3.4a2.4 2.4 0 0 1-2.4-2.4v-5a1.8 1.8 0 0 1 3.6 0v3.8h2.2M22.4 21.5h3.2v-6a1.8 1.8 0 0 1 3.6 0V20a4.8 4.8 0 0 1-4.8 4.8h-2" fill="#6c9b58" stroke="#3d5e31" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M20 10v25.5" stroke="#4f7a40" stroke-width="1" fill="none"/>`,
  rock: `${SHADOW}
    <path d="M6 36 9.5 26l6.4-4.6 6 1.8 4.2-3.2 6 5.2L35 36z" fill="#b3aa9a" stroke="#5f574a" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="m21.9 23.2 4.2-3.2 6 5.2L35 36H22.6z" fill="#968d7d"/>
    <path d="m12 27.5 3.6-2.4" fill="none" stroke="#e3ddd0" stroke-width="1.2" stroke-linecap="round"/>`,
  peak: `
    <path d="M1.5 36 15 10.5l6.2 9.2 4.4-6L38.5 36z" fill="#9aa6a8" stroke="#4d5759" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M15 10.5 22 36h16.5L25.6 13.7l-4.4 6z" fill="#7d8a8c"/>
    <path d="m10.8 18.4 4.2-7.9 4.3 6.4-1.8-.7-1.6 1.6-1.8-1.3z" fill="#f6f4ee" stroke="#4d5759" stroke-width=".9" stroke-linejoin="round"/>`,
  snow: `
    <path d="M3 36 17.5 8 26 21l3.5-4.6L37 36z" fill="#dfe8ec" stroke="#6f8590" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M17.5 8 23 36h14l-7.5-19.6L26 21z" fill="#c3d3da"/>
    <path d="M11 27h5M22 30h5" stroke="#9fb2bb" stroke-width="1" stroke-linecap="round" fill="none"/>`,
  wave: `
    <path d="M3 26c3-4 6.4-4.6 9.2-1.8 1.6 1.6.6 3.8-1.4 3.4M14 30c3-4 6.4-4.6 9.2-1.8 1.6 1.6.6 3.8-1.4 3.4M25 25c3-4 6.4-4.6 9.2-1.8 1.6 1.6.6 3.8-1.4 3.4" fill="none" stroke="#2f6f86" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M2 33.5c3-1.4 6-1.4 9 0s6 1.4 9 0 6-1.4 9 0 6 1.4 9 0" fill="none" stroke="#5f98ab" stroke-width="1.2" stroke-linecap="round"/>`,
  serpent: `
    <path d="M2 31.5c3-1.4 6-1.4 9 0s6 1.4 9 0 6-1.4 9 0 6 1.4 9 0" fill="none" stroke="#5f98ab" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M5 31c0-6 2.4-8.8 5-8.8s4.4 2.8 4.4 6.2V31M14.4 29c0-8.2 3.4-14 8.6-14 3.4 0 5.6 2.4 5.8 5.2l-4 .8c-.4-1.2-1-1.8-2-1.8-2 0-3.6 3.6-3.6 9.8" fill="#4f7f6a" stroke="#2d4c3f" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="m19 16.6-1.4-3.4 3 1.8.8-3.4 1.8 3" fill="#4f7f6a" stroke="#2d4c3f" stroke-width="1" stroke-linejoin="round"/>
    <circle cx="25.6" cy="18" r="1" fill="#f6e9b8"/>`,
  star: `
    <circle cx="20" cy="22" r="11" fill="none" stroke="#8a6b3a" stroke-width="1"/>
    <path d="m20 8 2.6 11.4L34 22l-11.4 2.6L20 36l-2.6-11.4L6 22l11.4-2.6z" fill="#e9d6a0" stroke="#8a6b3a" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="m20 8 2.6 11.4L20 22zm14 14-11.4 2.6L20 22zM20 36l-2.6-11.4L20 22zM6 22l11.4-2.6L20 22z" fill="#c9a85a"/>`,
};
export const sceneryIcon = (type) => svg('0 0 40 40', SCENERY[type] || SCENERY.tree, 'deco');

// ------------------------------------------------------------------ dragon
// 120 x 72, flying to the right. The wings flap in CSS.
export const DRAGON = svg('0 0 120 72', `
  <g class="d-wing d-wing-back">
    <path d="M52 30C46 14 34 5 20 4c6 5 8 10 8 15-5-3-11-3-16-1 6 3 9 7 10 12-4-1-8 0-11 2 7 1 13 4 18 9z"/>
  </g>
  <path class="d-body" d="M6 47C20 54 34 54 46 47c10-6 20-7 30-5 8 2 14-2 20-9l5 4c-5 9-13 15-23 15-10 0-18-2-26 2-12 6-30 6-46-7z"/>
  <path class="d-belly" d="M14 51c12 5 24 4 34-1 10-4 20-4 30-2"/>
  <path class="d-head" d="M96 33c3-6 9-9 15-8 3 0 5 2 6 4l-5 2 4 3-6 1c-3 3-8 4-12 3z"/>
  <path class="d-horn" d="M104 26l-2-7 5 5M109 25l1-7 2 7"/>
  <circle class="d-eye" cx="108.5" cy="29.5" r="1.3"/>
  <path class="d-spines" d="M36 48l2-5 2 4M48 43l2-5 2 4M60 40l2-5 2 5M72 41l2-5 2 4M84 40l2-5 2 3"/>
  <path class="d-tail" d="M6 47 0 43l3 7-4 2h8"/>
  <path class="d-leg" d="M56 53l-2 7 3-1M74 51l-1 8 3-2"/>
  <g class="d-wing d-wing-front">
    <path d="M66 36C64 18 72 6 84 2c-3 6-3 11-1 15 3-5 9-8 15-8-5 4-7 9-7 14 4-2 9-2 13 0-7 2-12 6-15 12z"/>
    <path class="d-rib" d="M72 34 82 6M76 34l18-24M80 35l20-12"/>
  </g>`, 'dragon');

// ----------------------------------------------------------- treasure chest
// 64 x 56. The lid opens in CSS.
export const CHEST = svg('0 0 64 56', `
  <ellipse cx="32" cy="52.5" rx="24" ry="3" class="c-shadow"/>
  <g class="c-glow"><path d="M32 30 14 4M32 30l18-26M32 30V0M32 30 4 16M32 30l28-14"/></g>
  <path d="M8 28h48v20a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" class="c-wood"/>
  <path d="M8 34h48" class="c-plank"/><path d="M8 41h48" class="c-plank"/>
  <path d="M14 28v24M50 28v24" class="c-band"/>
  <rect x="28" y="30" width="8" height="9" rx="1.5" class="c-lock"/>
  <circle cx="32" cy="34" r="1.3" class="c-keyhole"/>
  <g class="c-lid">
    <path d="M8 28v-6c0-8 10.7-13 24-13s24 5 24 13v6z" class="c-wood"/>
    <path d="M14 28v-9.5M50 28v-9.5" class="c-band"/>
    <path d="M9 21.5c3-6 12-9.5 23-9.5s20 3.5 23 9.5" class="c-plank"/>
  </g>
  <g class="c-coins">
    <circle cx="22" cy="27" r="3.2"/><circle cx="29" cy="25.5" r="3.4"/><circle cx="36" cy="26.5" r="3.2"/><circle cx="42.5" cy="27.4" r="3"/>
  </g>`, 'chest');

/** The X dug into the ground where the treasure was. */
export const DIG_X = svg('0 0 60 40', `
  <ellipse cx="30" cy="22" rx="26" ry="11" class="x-dirt"/>
  <path d="M15 12l30 20M45 12 15 32" class="x-mark"/>`, 'dig-x');

// ------------------------------------------------------------------- boat
// 64 x 26, drawn under the hiker at sea. The hull hides the hiker's legs.
export const BOAT = svg('0 0 64 26', `
  <path d="M2 21c4-1.6 8-1.6 12 0s8 1.6 12 0 8-1.6 12 0 8 1.6 12 0 8-1.6 12 0" class="b-wave"/>
  <path d="M4 6h56l-7 13.5H11z" class="b-hull"/>
  <path d="M4 6h56" class="b-rim"/>
  <path d="M8 11.5h48" class="b-stripe"/>
  <path d="M50 2 61 17" class="b-oar"/>`, 'boat');

// --------------------------------------------------------------- tourist
// 18 x 30, a small figure holding up a camera. Tinted by --shirt.
export const TOURIST = svg('0 0 18 30', `
  <ellipse cx="9" cy="28.6" rx="5.5" ry="1.2" class="t-shadow"/>
  <path d="M6.6 28V20M11.4 28V20" class="t-leg"/>
  <path d="M5 13.4c0-1.6 1.4-2.8 4-2.8s4 1.2 4 2.8v7H5z" class="t-shirt"/>
  <circle cx="9" cy="6.8" r="3.3" class="t-skin"/>
  <path d="M5.4 5.4c.4-2 1.8-3 3.6-3s3.2 1 3.6 3z" class="t-cap"/>
  <rect x="10.2" y="8.6" width="6.4" height="4.4" rx="1" class="t-cam"/>
  <circle cx="13.4" cy="10.8" r="1.2" class="t-lens"/>
  <path d="M12 13.4 13 13" class="t-arm"/>`, 'tourist');
