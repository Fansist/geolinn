// Explorer ranks: every daily expedition you finish adds its distance to a
// lifetime total, and the total earns a rank. Worked out from the daily scores,
// so it syncs along with them. Pure, shared with the Node tests.

import { KM_PER_POINT } from './tiers.js';

export const EXPLORER_RANKS = [
  { km: 0, name: 'Stowaway', note: 'Every voyage starts somewhere.' },
  { km: 5000, name: 'Deckhand', note: 'You know your way around the ship.' },
  { km: 15000, name: 'Scout', note: 'Sent ahead to see what lies over the hill.' },
  { km: 40075, name: 'Circumnavigator', note: 'Once around the Equator.' },
  { km: 80000, name: 'Trailblazer', note: 'Twice around the world and still going.' },
  { km: 150000, name: 'Navigator', note: 'Others steer by your charts.' },
  { km: 250000, name: 'Voyager', note: 'Past the edge of every old map.' },
  { km: 384400, name: 'Moonshot', note: 'As far as the Moon.' },
  { km: 600000, name: 'Expedition leader', note: 'Whole crews follow your route.' },
  { km: 1000000, name: 'Living legend', note: 'A million kilometres of road less travelled.' },
];

/** Lifetime distance from every finished daily: lists of { day: score } maps. */
export function lifetimeKm(...scoreMaps) {
  let points = 0;
  for (const m of scoreMaps) for (const v of Object.values(m || {})) points += Number(v) || 0;
  return points * KM_PER_POINT;
}

/** The rank for a distance, the next one, and how far along the way to it. */
export function explorerRank(km) {
  let i = 0;
  while (i + 1 < EXPLORER_RANKS.length && km >= EXPLORER_RANKS[i + 1].km) i += 1;
  const rank = EXPLORER_RANKS[i];
  const next = EXPLORER_RANKS[i + 1] || null;
  const progress = next ? (km - rank.km) / (next.km - rank.km) : 1;
  return { rank, next, level: i + 1, progress: Math.max(0, Math.min(1, progress)), toNext: next ? next.km - km : 0 };
}

// A drawn insignia per rank: a compass rose that gains points and rings as you climb.
export function rankInsignia(level) {
  const rays = Math.min(8, 2 + level);
  const pts = [];
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 - Math.PI / 2;
    const long = i % 2 === 0 || rays < 5 ? 15 : 10;
    const x = (r) => (24 + Math.cos(a) * r).toFixed(2);
    const y = (r) => (24 + Math.sin(a) * r).toFixed(2);
    const b = a + Math.PI / rays;
    const c = a - Math.PI / rays;
    pts.push(`M${x(long)} ${y(long)} L${(24 + Math.cos(b) * 4).toFixed(2)} ${(24 + Math.sin(b) * 4).toFixed(2)} L24 24 L${(24 + Math.cos(c) * 4).toFixed(2)} ${(24 + Math.sin(c) * 4).toFixed(2)}Z`);
  }
  const rings = level >= 4 ? '<circle cx="24" cy="24" r="21" class="ri-ring"/>' : '';
  const outer = level >= 7 ? '<circle cx="24" cy="24" r="18.5" class="ri-ring thin"/>' : '';
  return `
    <svg class="rank-insignia lvl-${level}" viewBox="0 0 48 48" aria-hidden="true">
      ${rings}${outer}
      <path class="ri-rays" d="${pts.join(' ')}"/>
      <circle cx="24" cy="24" r="2.4" class="ri-hub"/>
    </svg>`;
}
