// Geolinn's icons, for the tiers and the interface. Everything is inline SVG so
// it scales, themes with CSS custom properties and needs no image files. The
// walk is drawn on a canvas, in hiker.js, landscape.js, props.js and journey.js.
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
