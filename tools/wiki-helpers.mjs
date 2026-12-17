// Shared by tools/build-history.mjs and tools/build-events.mjs: cleaning up
// Wikidata labels, dates and places.

const LATIN = /^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]+$/u;
export const isLatin = (s) => LATIN.test(s) && /[A-Za-z]/.test(s);
export const tidy = (s) => String(s || '').replace(/\s+/g, ' ').trim();
export const uniq = (list) => [...new Set(list)];
// Fame from how many Wikipedia (and sister) sites have a page: 1 page is 0, 350 pages is 100.
export const fameOf = (links) => Math.max(1, Math.min(110, Math.round((100 * Math.log10(Math.max(1, +links))) / Math.log10(350))));
export const yearOf = (iso) => {
  if (!iso) return null;
  const m = /^(-?)0*(\d+)-/.exec(iso);
  return m ? (m[1] ? -Number(m[2]) : Number(m[2])) : null;
};
export const fmtYear = (y) => (y == null ? '?' : y < 0 ? `${-y} BC` : String(y));
export const span = (a, b) => (a == null && b == null ? '' : `${fmtYear(a)}–${b == null ? '' : fmtYear(b)}`);
export const shortDesc = (d, max = 72) => {
  d = tidy(d).replace(/\.$/, '');
  if (d.length <= max) return d;
  const cut = d.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 30 ? cut.lastIndexOf(' ') : max)}…`;
};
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

