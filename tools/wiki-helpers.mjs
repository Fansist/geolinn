// Shared by tools/build-history.mjs and tools/build-events.mjs: cleaning up
// Wikidata labels, dates and places.

import fs from 'node:fs';
import path from 'node:path';
import { key } from '../js/text.js';

const LATIN = /^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]+$/u;
export const isLatin = (s) => LATIN.test(s) && /[A-Za-z]/.test(s);
export const tidy = (s) => String(s || '').replace(/\s+/g, ' ').trim();
export const uniq = (list) => [...new Set(list)];
// Fame from how many Wikipedia (and sister) sites have a page: 1 page is 0, 350 pages is 100.
export const fameOf = (links) => Math.max(1, Math.min(110, Math.round((100 * Math.log10(Math.max(1, +links))) / Math.log10(350))));
// Wikidata's query service counts BC years the astronomer's way, with a year 0:
// 490 BC comes out as -0489, and 1 BC as 0000. Only dates known no closer than a
// decade or a century keep their number; those are listed in rough-dates.json
// (tools/fetch-rough-dates.mjs) as {"Q123|-0400": 7}, 7 for a century.
let rough = {};
export const useRoughDates = (rawDir) => { rough = JSON.parse(fs.readFileSync(path.join(rawDir, 'rough-dates.json'), 'utf8')); };
/** "5th century" or "5th century BC", if that is all that is known of one of item `q`'s dates. */
export function centuryOf(iso, q) {
  const m = /^((-?)0*(\d+))-/.exec(iso || '');
  if (!m || rough[`${q}|${m[1]}`] !== 7) return '';
  const n = Math.ceil(Number(m[3]) / 100);
  const th = n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
  return `${n}${th} century${m[2] ? ' BC' : ''}`;
}
// It also turns old dates into the modern calendar, which moves some late
// December days into the next year (Vasco da Gama died on 24 December 1524, not
// in 1525). A date on 1 January is one known only to the year.
function oldCalendarYear(y, m, d) {
  const a = m < 3 ? 1 : 0;
  const yy = y + 4800 - a;
  const day = d + Math.floor((153 * (m + 12 * a - 3) + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) + 37;
  const c = Math.floor((4 * day + 3) / 1461);
  const e = day - Math.floor((1461 * c) / 4);
  return c - 4800 + Math.floor((5 * e + 2) / 153 / 10);
}
/**
 * The year of one of item `q`'s dates; BC years are negative and there is no
 * year 0. A date known only to the century comes as its last year ("5th century"
 * is 500, and would put births after deaths): it becomes the middle of the
 * century with a half added, 450.5, which the game shows as "c. 450".
 */
export const yearOf = (iso, q) => {
  const m = /^((-?)0*(\d+))-(\d\d)-(\d\d)/.exec(iso || '');
  if (!m) return null;
  let y = m[2] ? -Number(m[3]) : Number(m[3]);
  const known = rough[`${q}|${m[1]}`];
  if (known) return known === 7 && y % 100 === 0 ? y - 49.5 * Math.sign(y) : y;
  if (y < 1583 && !(m[4] === '01' && m[5] === '01')) y = oldCalendarYear(y, Number(m[4]), Number(m[5]));
  return y > 0 ? y : y - 1;
};
export const fmtYear = (y) => (y == null ? '?' : `${y % 1 ? 'c. ' : ''}${Math.trunc(Math.abs(y))}${y < 0 ? ' BC' : ''}`);
/** "490 BC–479 BC", "27 BC–AD 395", "1922–1991". */
export const span = (a, b) => (a == null && b == null ? '' : a === b ? fmtYear(a) : `${fmtYear(a)}–${b == null ? '' : a < 0 && b > 0 ? `AD ${fmtYear(b)}` : fmtYear(b)}`);
// Whether a description already says when ("(58–50 BCE)", "born 1821").
export const saysWhen = (desc) => /\d{3}|\d BCE?\b/.test(desc);
export const shortDesc = (d, max = 72) => {
  d = tidy(d).replace(/\.$/, '');
  if (d.length <= max) return d;
  const cut = d.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 30 ? cut.lastIndexOf(' ') : max)}…`;
};
/**
 * Each thing also counts by the title of its English article, the name people
 * know it by where Wikidata's own label is another one ("Burundi Civil War").
 * tools/fetch-titles.mjs downloads the titles; `row.q` is a row's item (or
 * `row.qs`, all of those it was made from). Done once everything else about the
 * rows is settled, so that a title can't rename, merge or push out anything.
 * `more` gives further names to read out of a title; `skip` says which names to
 * leave (and where that is the title itself, all it gives).
 */
const VAGUE = /^(?:Emperor|Empress|King|Queen|Prince|Princess|Duke|Duchess|Count|Countess|Earl|Baron|Lama|Khan|Shah|Pasha|Sultan|Caliph|Maharishi|Singh|Devi|Sahib|Elder|Younger|Revolution|Federation|Rebellion|Uprising|Conclave|Pandemic|Village|Downtown|City Cent(?:re|er)|Castle|Cathedral|Fortress|Museum|Palace|Temple|\p{Ll}.*)$/u;
export function addTitles(rawDir, rows, { more = () => [], skip = () => false } = {}) {
  const titles = JSON.parse(fs.readFileSync(path.join(rawDir, 'titles-en.json'), 'utf8'));
  let added = 0;
  for (const row of rows) {
    const have = new Set([row[0], ...row[1].split('|')].map(key));
    for (const q of row.qs || [row.q]) {
      const title = tidy(titles[q]).replace(/ \([^()]*\)$/, '');
      if (!title || skip(title, row)) continue;
      for (const name of [title, ...more(title, row)]) {
        if (!okAlias(name, row[0]) || VAGUE.test(name) || have.has(key(name)) || skip(name, row)) continue;
        have.add(key(name));
        row[1] = row[1] ? `${row[1]}|${name}` : name;
        added++;
      }
    }
  }
  return added;
}
export const okAlias = (a, name) => a && a !== name && isLatin(a) && a.length <= 48 && !/^Q\d+$/.test(a) && /[a-z]/i.test(a);
export const pointOf = (wkt) => {
  const m = /Point\(([-\d.eE]+) ([-\d.eE]+)\)/.exec(wkt || '');
  return m ? { lon: +m[1], lat: +m[2] } : null;
};
export function contsOfPoint(p) {
  if (!p) return [];
  const { lat, lon } = p;
  if (lat < -60) return ['AN'];
  // Oceania: Australia, New Guinea and the Pacific islands. Java, Bali,
  // Sulawesi, Timor and the Philippines stay in Asia.
  if ((lon > 131 && lat < 25) || (lon > 110 && lat < -11) || (lon < -125 && lat < 30)) return ['OC'];
  if (lon < -25) return lat > 12 || (lat > 7 && lon > -83) && lon < -77 ? ['NA'] : ['SA'];
  if (lat > 36 && lon < 27) return ['EU'];
  if (lat > 45 && lon < 60) return ['EU'];
  if (lon < 33 && lat < 36) return ['AF'];
  if (lon < 52 && lat < 12 && lon > 33) return ['AF'];
  return ['AS'];
}

