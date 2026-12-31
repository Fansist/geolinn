#!/usr/bin/env node
// Builds Geolinn's atlas (data/*.json) from open datasets.
//
//   node tools/build-data.mjs --gnc <geonamescache data dir> \
//        --wc <world-countries countries.json> --ne <Natural Earth geojson dir> \
//        --nature <tools/fetch-nature.mjs downloads> [--out data]
//
// Sources (all openly licensed):
//   GeoNames via the geonamescache package (CC BY 4.0): cities, countries
//   world-countries by mledoze (ODbL): country names, borders, languages, currencies
//   Natural Earth (public domain): rivers, lakes, mountains, islands, seas, country shapes
//   Wikidata (CC0): how well known natural features are, and well-known ones Natural Earth lacks
//   tools/us-states.mjs and tools/supplement.mjs: hand-curated facts and aliases

import fs from 'node:fs';
import path from 'node:path';
import { key, looseKey } from '../js/text.js';
import { usStates } from './us-states.mjs';
import { supplement } from './supplement.mjs';
import { regions } from './regions.mjs';
import { foldCountries, foldCities, foldPhysical } from './fold-countries.mjs';
import { loadNature, fameFrom } from './nature-places.mjs';
import { EXTRA_CITIES } from './extra-cities.mjs';
import { packTable, threeDigits } from '../js/columns.js';

// world-countries files some official languages under a dialect's name, and
// keeps Russian for three countries where it lost official status in the 1990s.
const LANGUAGE_NAMES = { 'Austro-Bavarian German': 'German', 'Swiss German': 'German', Moldavian: 'Romanian' };
// Checked by hand against each country's constitution or language law: these
// are recognised or regional languages, not official at the national level.
const NOT_OFFICIAL = {
  Russian: new Set(['AZE', 'TKM', 'UZB']),
  Arabic: new Set(['ISR']), // "special status" since 2018
  'Guaraní': new Set(['ARG']), // only in Corrientes
  Spanish: new Set(['BLZ']), 'Belizean Creole': new Set(['BLZ']),
  English: new Set(['MYS']),
  Slovak: new Set(['CZE']),
  French: new Set(['LBN']),
  ...Object.fromEntries(['Afrikaans', 'German', 'Herero', 'Khoekhoe', 'Kwangali', 'Lozi', 'Ndonga', 'Tswana'].map((l) => [l, new Set(['NAM'])])), // only English in Namibia
};
// GeoNames lags for a few countries near a prompt's line (World Bank, 2024, rounded).
const POP_FIXES = { DJI: 1170000, EGY: 116500000, COD: 109300000, VNM: 101000000, COL: 52900000 };
// South Sudan is in Eastern Africa in the UN's regions.
const SUBREGION_FIXES = { SSD: 'Eastern Africa' };
// The African Union draws its regions differently: a country is in both.
const ALSO_IN = {
  MRT: 'Northern Africa', SDN: 'Eastern Africa', BDI: 'Middle Africa',
  ...Object.fromEntries(['AGO', 'MWI', 'MOZ', 'ZMB', 'ZWE'].map((a3) => [a3, 'Southern Africa'])),
};
// Cities GeoNames still has under a million that the latest census or official
// estimate has over it, in thousands: Doha's figure there is from 2004. Only the
// number changes, not how well known they count as.
const CITY_POPS = `
QA:Doha:1186 KG:Bishkek:1121 TJ:Dushanbe:1228 MN:Ulan Bator:1796 PK:Islamabad:1109 IL:Jerusalem:1050 MA:Marrakesh:1015 BR:São Luís:1089
CO:Cartagena:1029 NI:Managua:1061 GT:Guatemala City:1222 TR:Mersin:1085 SL:Freetown:1348 SO:Hargeysa:1200 HN:Tegucigalpa:1326
PA:Panama City:1087 IR:Qom:1201 IR:Ahvaz:1185 AR:Rosario:1038 RU:Perm:1028 RU:Krasnodar:1155 KR:Hwaseong-si:1004 LA:Vientiane:1003
MM:Nay Pyi Taw:1160 OM:Muscat:1720 BF:Bobo-Dioulasso:1129 CD:Bukavu:1133 CD:Tshikapa:1006 NG:Enugu:1029 MY:Klang:1089
DO:Santo Domingo Este:1029 ER:Asmara:1073 US:San Jose:1013 US:Austin:1003
IN:Chandigarh:1055 IN:Guwahati:1116 IN:Hubballi:1160 IN:Mysuru:1290 IN:Solapur:1030 IN:Salem:1110 IN:Jalandhar:1060 IN:Gurugram:1150
IN:Bhubaneswar:1280 IN:Bhiwandi:1070 IN:Tiruppur:1100 IN:Bareilly:1250 IN:Moradabad:1250 IN:Aligarh:1230
`; // India last counted its people in 2011: UN estimates for 2025
// Made official after the source was written.
const MORE_OFFICIAL = { RWA: ['Swahili'], MKD: ['Albanian'], BDI: ['English'] };
// Currencies the source gets wrong: Zimbabwe uses the US dollar and the ZiG,
// Micronesia the US dollar;
// Cambodia's riel is its only legal tender.
const CURRENCY_FIXES = { ZWE: ['USD', 'ZWG'], FSM: ['USD'], KHM: ['KHR'] };
// Land borders the source leaves out because they run through a country's
// overseas parts: France borders Brazil and Suriname in French Guiana, and the
// Netherlands on Saint Martin. Added both ways.
const OVERSEAS_BORDERS = [['FRA', 'BRA'], ['FRA', 'SUR'], ['FRA', 'NLD']];
function withOverseasBorders(a3, borders) {
  const out = [...borders];
  for (const [x, y] of OVERSEAS_BORDERS) {
    const other = a3 === x ? y : a3 === y ? x : null;
    if (other && !out.includes(other)) out.push(other);
  }
  return out;
}
function officialLanguages(c) {
  const out = [];
  for (const raw of Object.values(c.languages || {})) {
    const name = LANGUAGE_NAMES[raw] || raw;
    if (NOT_OFFICIAL[name]?.has(c.cca3) || out.includes(name)) continue;
    out.push(name);
  }
  for (const name of MORE_OFFICIAL[c.cca3] || []) if (!out.includes(name)) out.push(name);
  return out;
}


const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
for (const k of ['gnc', 'wc', 'ne']) if (!args[k]) throw new Error(`Missing --${k}`);
const OUT = args.out || path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'data');

const readJSON = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const ne = (name) => readJSON(path.join(args.ne, `${name}.geojson`)).features;
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const isLatin = (s) => /^[\p{Script=Latin}\p{M}0-9\s'’ʻʼ\-.,()&/]+$/u.test(s);
const uniq = (a) => [...new Set(a)];

// Words people drop or abbreviate; keep aliases that differ only by these out.
function cleanAliases(name, aliases) {
  const seen = new Set([key(name)]);
  const out = [];
  for (const raw of aliases) {
    if (!raw) continue;
    for (const part of String(raw).split(/[|;]/)) {
      const a = part.trim();
      if (!a || a.length > 48 || !isLatin(a) || /\d/.test(a) && !/^(K2|Gasherbrum \d)$/.test(a)) continue;
      const k = key(a);
      if (k.length < 2 || seen.has(k)) continue;
      seen.add(k);
      out.push(a);
    }
  }
  return out;
}

// ---------------------------------------------------------------- countries
const gnCountries = readJSON(path.join(args.gnc, 'countries.json'));
const CONT = {};
for (const c of Object.values(gnCountries)) CONT[c.iso] = c.continentcode;
CONT.XK = 'EU';

/** Continents a place belongs to, with lenient rules for transcontinental countries. */
function continentsAt(cc, lat, lon) {
  if (cc === 'RU') return lon < 60 ? ['EU'] : ['AS'];
  if (cc === 'TR') return lat > 40.6 && lon < 29.2 ? ['EU', 'AS'] : ['AS'];
  if (cc === 'KZ') return lon < 51.5 ? ['EU', 'AS'] : ['AS'];
  if (cc === 'EG') return lon > 32.6 && lat < 31.4 ? ['AF', 'AS'] : ['AF'];
  if (['GE', 'AZ', 'AM', 'CY'].includes(cc)) return ['AS', 'EU'];
  // Overseas parts drawn inside the French and Dutch shapes.
  if ((cc === 'FR' || cc === 'NL') && lon < -30) return lat < 10 ? ['SA'] : ['NA'];
  if (cc === 'FR' && lon > 40 && lat < 0) return ['AF'];
  return CONT[cc] ? [CONT[cc]] : [];
}
const COUNTRY_CONTINENTS = {
  RU: ['EU', 'AS'], TR: ['AS', 'EU'], KZ: ['AS', 'EU'], GE: ['AS', 'EU'], AZ: ['AS', 'EU'], AM: ['AS', 'EU'],
  CY: ['EU', 'AS'], EG: ['AF', 'AS'], TL: ['AS', 'OC'], PA: ['NA'],
};

const wc = readJSON(args.wc);
const a3to2 = Object.fromEntries(wc.map((c) => [c.cca3, c.cca2]));
a3to2.SOL = 'SO'; a3to2.CYN = 'CY'; a3to2.KOS = 'XK'; a3to2.KAS = 'IN';
// Palestine is read so its towns are kept; tools/fold-countries.mjs then counts them as Israel's.
const COUNTRY_EXTRA = ['VAT', 'PSE', 'UNK', 'TWN'];
const EU = 'AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE'.split(' ');
const MANUAL_COUNTRY_ALIASES = {
  USA: ['America', 'United States of America', 'US', 'USA', 'U.S.A.', 'The States', 'United States'],
  GBR: ['UK', 'U.K.', 'Britain', 'Great Britain', 'England', 'Scotland', 'Wales', 'Northern Ireland'],
  NLD: ['Holland', 'The Netherlands'],
  CZE: ['Czech Republic', 'Czech'],
  COD: ['Congo', 'Zaire', 'Democratic Republic of the Congo', 'Congo Kinshasa'],
  COG: ['Congo Republic', 'Congo Brazzaville'],
  WSM: ['Western Samoa'],
  KOR: ['Korea', 'Republic of Korea'],
  PRK: ['DPRK'],
  ARE: ['UAE', 'Emirates', 'The Emirates'],
  TUR: ['Turkey'],
  IRN: ['Persia'],
  LKA: ['Ceylon'],
  THA: ['Siam'],
  KHM: ['Kampuchea'],
  BIH: ['Bosnia', 'Herzegovina'],
  TTO: ['Trinidad', 'Tobago'],
  ATG: ['Antigua', 'Barbuda'],
  KNA: ['Saint Kitts', 'St Kitts and Nevis', 'Nevis'],
  VCT: ['Saint Vincent', 'Grenadines'],
  STP: ['Sao Tome'],
  CAF: ['CAR'],
  // Names they had in the 1900s: "Rhodesia" is Zimbabwe today.
  ZWE: ['Rhodesia', 'Southern Rhodesia'],
  ZMB: ['Northern Rhodesia'],
  MWI: ['Nyasaland'],
  GHA: ['Gold Coast'],
  BFA: ['Burkina', 'Upper Volta'],
  BEN: ['Dahomey'],
  LSO: ['Basutoland'],
  BWA: ['Bechuanaland'],
  SWZ: ['Swaziland'],
  ETH: ['Abyssinia'],
  PNG: ['PNG'],
  SLB: ['Solomons'],
  GMB: ['The Gambia'],
  BHS: ['The Bahamas'],
  CHN: ['PRC', "People's Republic of China"],
  TWN: ['ROC', 'Formosa'],
  VAT: ['Holy See', 'Vatican'],
  MKD: ['Macedonia'],
  CPV: ['Cabo Verde'],
  GNB: ['Guinea Bissau'],
  FSM: ['Micronesia'],
  SAU: ['KSA', 'Saudi'],
  DOM: ['Dominican Rep'],
  NZL: ['Aotearoa'],
  MMR: ['Burma'],
  UNK: ['Kosova'],
};
// Culturally famous for their size: nudges fame up (people think of them more).
const COUNTRY_FAME_BOOST = {
  VAT: 30, MCO: 22, ISL: 14, JAM: 14, LIE: 12, SMR: 10, AND: 8, BHS: 10, MDV: 10, FJI: 8, CUB: 8, LUX: 6,
  CHE: 6, GRC: 8, IRL: 8, NZL: 8, EGY: 8, ISR: 6, MLT: 5, CYP: 4, BRB: 5, PER: 4, KEN: 4, NPL: 6, MNG: 4,
  BTN: 5, SGP: 6, QAT: 4, ARE: 4, PRK: 10, AFG: 6, IRQ: 6, PAN: 4, CRI: 4, NOR: 4, SWE: 4, FIN: 3, DNK: 4,
  PRT: 4, NLD: 4, BEL: 3, AUT: 4, MAR: 4, ZAF: 4, ARG: 4, CHL: 3, CAN: 6, AUS: 6, JPN: 4, ITA: 6, ESP: 4,
  FRA: 6, GBR: 6, MEX: 4, BRA: 4, RUS: 2, CHN: 2, IND: 2, TWN: 2, UNK: 4, KOR: 2, VNM: 2, THA: 4,
};

const neAdmin = ne('ne_10m_admin_0_countries').map((f) => f.properties);
const neAdminBy3 = new Map();
for (const p of neAdmin) {
  for (const k of [p.ISO_A3_EH, p.ISO_A3, p.ADM0_A3, p.SOV_A3]) if (k && k !== '-99' && !neAdminBy3.has(k)) neAdminBy3.set(k, p);
}
neAdminBy3.set('UNK', neAdmin.find((p) => p.ADM0_A3 === 'KOS'));

function neNames(p) {
  return Object.entries(p)
    .filter(([k, v]) => v && /^(name|name_long|name_alt|name_sort|formal_en|namealt|name_en|name_de|name_es|name_fr|name_it|name_pt|name_nl|name_pl|name_sv|name_tr|name_id|name_vi|name_hu)$/i.test(k))
    .map(([, v]) => v);
}

const countries = wc
  .filter((c) => c.cca3 !== 'ATA' && c.cca3 !== 'UMI')
  .map((c) => {
    const isCountry = c.unMember || COUNTRY_EXTRA.includes(c.cca3);
    const nep = neAdminBy3.get(c.cca3) || {};
    const gn = gnCountries[c.cca2] || {};
    const pop = POP_FIXES[c.cca3] || gn.population || nep.POP_EST || 0;
    const gdp = nep.GDP_MD || 0;
    let fame = 9 * Math.log10(Math.max(pop, 1000)) + 7 * Math.log10(Math.max(gdp, 10)) - 28 + (COUNTRY_FAME_BOOST[c.cca3] || 0);
    if (!isCountry) fame -= 15;
    const currencies = Object.keys(c.currencies || {});
    if (c.cca3 === 'BGR') currencies.splice(0, currencies.length, 'EUR'); // Bulgaria adopted the euro on 1 Jan 2026
    if (CURRENCY_FIXES[c.cca3]) currencies.splice(0, currencies.length, ...CURRENCY_FIXES[c.cca3]);
    const alt = (c.altSpellings || []).filter((a) => a.length > 2 || ['UK', 'US'].includes(a));
    const aliases = cleanAliases(c.name.common, [
      c.name.official, ...alt, ...neNames(nep), ...(MANUAL_COUNTRY_ALIASES[c.cca3] || []),
    ]);
    return {
      name: c.name.common,
      aliases,
      a2: c.cca2,
      a3: c.cca3,
      kind: isCountry ? 'country' : 'territory',
      continents: COUNTRY_CONTINENTS[c.cca2] || (CONT[c.cca2] ? [CONT[c.cca2]] : []),
      subregion: SUBREGION_FIXES[c.cca3] || c.subregion || '',
      ...(ALSO_IN[c.cca3] ? { alsoIn: ALSO_IN[c.cca3] } : {}),
      borders: withOverseasBorders(c.cca3, c.borders || []),
      landlocked: !!c.landlocked,
      languages: officialLanguages(c),
      currencies,
      capital: c.capital || [],
      area: c.area > 0 && c.area < 1 ? c.area : Math.round(c.area || 0), // Vatican City: 0.49 km²
      pop,
      lat: round(c.latlng?.[0] ?? 0, 1),
      lon: round(c.latlng?.[1] ?? 0, 1),
      eu: EU.includes(c.cca3),
      fame: Math.round(clamp(fame, 1, 100)),
    };
  });
const countryBy2 = new Map(countries.map((c) => [c.a2, c]));
console.log(`countries: ${countries.filter((c) => c.kind === 'country').length} countries, ${countries.filter((c) => c.kind === 'territory').length} territories`);

// ---------------------------------------------------------- country shapes
function bboxOf(coords) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of coords) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
}
const shapes = ne('ne_50m_admin_0_countries').map((f) => {
  const p = f.properties;
  let a2 = p.ISO_A2_EH && p.ISO_A2_EH !== '-99' ? p.ISO_A2_EH : p.ISO_A2;
  if (!a2 || a2 === '-99') a2 = a3to2[p.ADM0_A3] || a3to2[p.SOV_A3];
  const polys = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
    .map((rings) => ({ rings, bbox: bboxOf(rings[0]) }));
  return { a2, polys, bbox: bboxOf(polys.flatMap((q) => [[q.bbox[0], q.bbox[1]], [q.bbox[2], q.bbox[3]]])) };
}).filter((s) => s.a2);

function inRing(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const inBox = (b, x, y, pad = 0) => x >= b[0] - pad && x <= b[2] + pad && y >= b[1] - pad && y <= b[3] + pad;

/** ISO2 code of the country containing a point, or the nearest one within ~0.7 degrees. */
function countryAt(lon, lat) {
  for (const s of shapes) {
    if (!inBox(s.bbox, lon, lat)) continue;
    for (const poly of s.polys) {
      if (!inBox(poly.bbox, lon, lat)) continue;
      if (inRing(poly.rings[0], lon, lat) && !poly.rings.slice(1).some((h) => inRing(h, lon, lat))) return s.a2;
    }
  }
  let best = null;
  let bestD = 0.7 * 0.7;
  for (const s of shapes) {
    if (!inBox(s.bbox, lon, lat, 0.7)) continue;
    for (const poly of s.polys) {
      if (!inBox(poly.bbox, lon, lat, 0.7)) continue;
      for (const [x, y] of poly.rings[0]) {
        const d = (x - lon) ** 2 + (y - lat) ** 2;
        if (d < bestD) { bestD = d; best = s.a2; }
      }
    }
  }
  return best;
}

function flatCoords(geom) {
  switch (geom.type) {
    case 'Point': return [geom.coordinates];
    case 'MultiPoint': case 'LineString': return geom.coordinates;
    case 'MultiLineString': case 'Polygon': return geom.coordinates.flat();
    case 'MultiPolygon': return geom.coordinates.flat(2);
    default: return [];
  }
}
/** Countries and continents a geometry touches, sampling its vertices. */
function placeGeometry(geom, samples = 60) {
  const coords = flatCoords(geom);
  if (!coords.length) return { ccs: [], conts: [] };
  const step = Math.max(1, Math.floor(coords.length / samples));
  const hits = new Map();
  const conts = new Set();
  let n = 0;
  for (let i = 0; i < coords.length; i += step) {
    const [lon, lat] = coords[i];
    n++;
    const cc = countryAt(lon, lat);
    if (!cc) continue;
    hits.set(cc, (hits.get(cc) || 0) + 1);
    for (const ct of continentsAt(cc, lat, lon)) conts.add(ct);
  }
  // Ignore single stray hits on long features (simplified borders cause noise).
  const ccs = [...hits].filter(([, h]) => h >= 2 || n < 12).map(([cc]) => cc);
  return { ccs, conts: [...conts] };
}

// ------------------------------------------------------------------ physical
const LANG_FIELDS = /^name_(ar|bn|de|en|es|fr|el|hi|hu|id|it|ja|ko|nl|pl|pt|ru|sv|tr|vi|zh|fa|he|uk|ur|zht)$/i;
function neFame(p) {
  const langs = Object.entries(p).filter(([k, v]) => v && LANG_FIELDS.test(k)).length;
  const sr = Number(p.scalerank ?? p.SCALERANK ?? 8);
  const wiki = p.wikidataid || p.WIKIDATAID ? 4 : 0;
  // Features that are not in the hand-curated supplement are, almost by
  // definition, not household names: keep them below the curated ones.
  return Math.round(clamp(0.3 * (6 + 2.4 * langs + wiki - 2 * sr), 1, 14));
}
const ABBREV = [
  [/\bI\.$/, 'Island'], [/\bIs\.$/, 'Islands'], [/\bPen\.$/, 'Peninsula'], [/\bMts\.$/, 'Mountains'],
  [/^Mt\.\s/, 'Mount '], [/\bRa\.$/, 'Range'], [/\bDes\.$/, 'Desert'], [/\bPlat\.$/, 'Plateau'], [/^C\.\s/, 'Cape '],
  [/\bL\.$/, 'Lake'], [/^S\.\s/, 'South '], [/^N\.\s/, 'North '], [/\bR\.$/, 'River'],
];
function tidyName(raw) {
  let s = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!s) return '';
  if (s === s.toUpperCase() && /[A-Z]{3}/.test(s)) s = s.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());
  for (const [re, rep] of ABBREV) s = s.replace(re, rep);
  return s;
}
function neDisplayName(p) {
  const name = tidyName(p.name || p.NAME);
  const en = tidyName(p.name_en || p.NAME_EN);
  if (en && isLatin(en) && !/[()]/.test(en)) return en;
  return name;
}

// Features that share a name stay apart when they are on different continents
// (the Una in Brazil is not the Una in Bosnia); river segments merge.
const physical = new Map(); // `${type}:${key}` -> [feature]
const physicalLoose = new Map(); // `${type}:${looseKey}` -> [feature]
const dropped = new Set(); // features folded into a curated row
const overlaps = (a, b) => !a.length || !b.length || a.some((x) => b.includes(x));
function linkName(k, f) {
  const list = physical.get(k);
  if (!list) physical.set(k, [f]);
  else if (!list.includes(f)) list.push(f);
}
/** Find an existing feature of the same type that is evidently the same place. */
function findSame(type, name, ccs, conts) {
  const exact = (physical.get(`${type}:${key(name)}`) || []).find((f) => overlaps(f.conts, conts));
  if (exact) return exact;
  const lk = looseKey(name);
  if (lk.length < 3) return null;
  return (physicalLoose.get(`${type}:${lk}`) || []).find((f) => overlaps(f.ccs, ccs)) || null;
}
function addFeature(type, name, { aliases = [], ccs = [], conts = [], fame = 1, elev = null, volcano = false }) {
  if (!name || !isLatin(name)) return;
  const k = `${type}:${key(name)}`;
  const cur = findSame(type, name, ccs, conts);
  if (cur) {
    if (key(cur.name) !== key(name)) {
      // Prefer "Lake X" over "X" for lakes, and the shorter name otherwise.
      const better = type === 'lake' ? name.split(' ').length > cur.name.split(' ').length : name.length < cur.name.length;
      if (better) { cur.aliases.push(cur.name); cur.name = name; } else cur.aliases.push(name);
      linkName(k, cur);
    }
    cur.aliases.push(...aliases);
    cur.ccs = uniq([...cur.ccs, ...ccs]);
    cur.conts = uniq([...cur.conts, ...conts]);
    cur.fame = Math.max(cur.fame, fame);
    if (elev && !cur.elev) cur.elev = elev;
    cur.volcano ||= volcano;
    return;
  }
  const f = { type, name, aliases: [...aliases], ccs: [...ccs], conts: [...conts], fame, elev, volcano };
  linkName(k, f);
  const lk = `${type}:${looseKey(name)}`;
  if (!physicalLoose.has(lk)) physicalLoose.set(lk, []);
  physicalLoose.get(lk).push(f);
}
// Natural Earth regions filed under the wrong kind (the Darién Gap is jungle, not an island).
const NOT_A_FEATURE = new Set(['island:Darien Gap', 'island:Labrador', 'desert:Punjab']);
function addNE(type, features, { filter = () => true, samples = 60 } = {}) {
  for (const f of features) {
    const p = f.properties;
    if (!filter(p) || !f.geometry) continue;
    const name = neDisplayName(p);
    if (!name || NOT_A_FEATURE.has(`${type}:${name}`)) continue;
    const { ccs, conts } = placeGeometry(f.geometry, samples);
    const aliases = [p.name, p.NAME, p.name_alt, p.NAMEALT, p.namealt, p.name_en, p.NAME_EN, p.name_full]
      .filter(Boolean).map(tidyName);
    addFeature(type, name, { aliases, ccs, conts, fame: neFame(p), elev: p.elevation ? Math.round(p.elevation) : null });
  }
}

console.time('physical');
const riverClass = (p) => /^(River|Intermittent River|River \(Intermittent\))$/.test(p.featurecla);
addNE('river', ne('ne_10m_rivers_lake_centerlines'), { filter: riverClass });
addNE('river', ne('ne_10m_rivers_europe'), { filter: riverClass });
addNE('river', ne('ne_10m_rivers_north_america'), { filter: riverClass });
addNE('lake', ne('ne_10m_lakes'), { samples: 30 });
addNE('lake', ne('ne_10m_lakes_europe'), { samples: 30 });
addNE('lake', ne('ne_10m_lakes_north_america'), { samples: 30 });
addNE('mountain', ne('ne_10m_geography_regions_elevation_points'), { filter: (p) => p.featurecla === 'mountain' });
const REGION_TYPES = {
  'Range/mtn': 'range', Desert: 'desert', Island: 'island', 'Island group': 'island',
  Peninsula: 'peninsula', 'Pen/cape': 'peninsula', Plateau: 'plateau',
};
for (const f of ne('ne_10m_geography_regions_polys')) {
  const t = REGION_TYPES[f.properties.FEATURECLA];
  if (t) addNE(t, [f], { samples: 80 });
}
for (const f of ne('ne_10m_geography_regions_points')) {
  const t = { island: 'island', 'island group': 'island', waterfall: 'waterfall' }[f.properties.featurecla];
  if (t) addNE(t, [f]);
}
const MARINE = { sea: 'sea', bay: 'bay', gulf: 'bay', inlet: 'bay', sound: 'bay', fjord: 'bay', lagoon: 'bay', strait: 'strait', channel: 'strait' };
for (const f of ne('ne_10m_geography_marine_polys')) {
  const t = MARINE[f.properties.featurecla];
  if (t) addNE(t, [f], { samples: 80 });
}
// Curated features in countries that span two continents (Russia, Türkiye,
// Kazakhstan, Egypt) would otherwise count for both: the Volga is not an Asian
// river, nor Lake Baikal a European lake. Features on the dividing line keep both.
const FEATURE_CONTINENTS = {
  'mountain:Mount Ararat': ['AS'], 'mountain:Mount Sinai': ['AS'],
  'range:Tian Shan': ['AS'], 'range:Altai Mountains': ['AS'], 'range:Taurus Mountains': ['AS'],
  'desert:Sahara': ['AF'], 'desert:Kyzylkum Desert': ['AS'], 'desert:Libyan Desert': ['AF'],
  'desert:Western Desert': ['AF'], 'desert:Eastern Desert': ['AF'],
  'lake:Lake Nasser': ['AF'], 'lake:Lake Baikal': ['AS'], 'lake:Aral Sea': ['AS'], 'lake:Lake Ladoga': ['EU'],
  'lake:Lake Onega': ['EU'], 'lake:Lake Peipus': ['EU'], 'lake:Lake Van': ['AS'], 'lake:Lake Tuz': ['AS'],
  'river:Nile': ['AF'], 'river:Volga': ['EU'], 'river:Tigris': ['AS'], 'river:Euphrates': ['AS'],
  'river:Dnieper': ['EU'], 'river:Don': ['EU'], 'river:Neva': ['EU'], 'river:Ob': ['AS'], 'river:Lena': ['AS'],
  'river:Yenisey': ['AS'], 'river:Amur': ['AS'], 'river:Daugava': ['EU'],
  // Thrace and European Russia, not Asia.
  'river:Maritsa': ['EU'], 'river:Tundzha': ['EU'], 'river:Ergene': ['EU'], 'river:Arda': ['EU'], 'river:Oka': ['EU'], 'lake:Durusu': ['EU'],
  'bay:Gulf of Finland': ['EU'], 'bay:Gulf of Aqaba': ['AS'], 'strait:Kerch Strait': ['EU'], 'strait:Strait of Tiran': ['AS'],
  'peninsula:Sinai Peninsula': ['AS'], 'peninsula:Kamchatka Peninsula': ['AS'], 'peninsula:Anatolia': ['AS'],
  'peninsula:Gallipoli': ['EU'], 'peninsula:Kola Peninsula': ['EU'], 'peninsula:Taymyr Peninsula': ['AS'],
  'peninsula:Yamal Peninsula': ['AS'],
};
for (const s of supplement()) {
  const conts = FEATURE_CONTINENTS[`${s.type}:${s.name}`]
    || uniq(s.ccs.flatMap((cc) => (countryBy2.get(cc)?.continents) || continentsAt(cc, 0, 0)));
  if (s.ccs.includes('AQ')) conts.push('AN');
  const existing = findSame(s.type, s.name, s.ccs, conts);
  if (existing) {
    // A curated row that spans continents (Sierra Nevada: US and Spain) joins every same-name feature it covers.
    for (const other of physical.get(`${s.type}:${key(s.name)}`) || []) {
      if (other === existing || !overlaps(other.conts, conts)) continue;
      existing.aliases.push(other.name, ...other.aliases);
      dropped.add(other);
    }
    // Hand-curated facts win over sampled geometry, including the display name.
    if (key(existing.name) !== key(s.name)) {
      existing.aliases.push(existing.name);
      existing.name = s.name;
      linkName(`${s.type}:${key(s.name)}`, existing);
    }
    existing.aliases.push(...s.aliases);
    existing.ccs = s.ccs.length ? s.ccs : existing.ccs;
    existing.conts = s.ccs.length ? conts : existing.conts;
    existing.fame = s.fame;
    if (s.elev) existing.elev = s.elev;
    existing.volcano ||= s.volcano;
  } else {
    addFeature(s.type, s.name, { aliases: s.aliases, ccs: s.ccs, conts, fame: s.fame, elev: s.elev, volcano: s.volcano });
  }
}
// Wikidata (tools/fetch-nature.mjs) knows how many Wikipedias cover a feature:
// that says how well known it is, except where the supplement does. The
// well-known ones Natural Earth lacks join the atlas (Samos, Bora Bora, the
// Eifel); the rest go to the lookup files (tools/build-gazetteer.mjs).
const MIN_NEW_SITELINKS = 25;
const curated = new Set(supplement().map((s) => findSame(s.type, s.name, s.ccs, [])).filter(Boolean));
// What the atlas files a sea under may differ: "English Channel" is one of its straits.
const WATERS = ['sea', 'ocean', 'bay', 'strait'];
let added = 0;
for (const p of loadNature(args.nature, { countries, borders: path.join(args.ne, 'ne_10m_admin_0_countries.geojson') })) {
  for (const type of p.kinds) {
    // A little-known one of the same name in another country is another lake:
    // Montana has its own Arrow Lakes.
    const same = (name) => {
      const f = findSame(type, name, p.ccs, p.conts);
      return f && (p.sl >= 3 || overlaps(f.ccs, p.ccs)) ? f : null;
    };
    const found = same(p.name) || (p.sl >= 10 && p.aliases.map(same).find(Boolean));
    if (found) {
      if (found.sl) continue; // a better-known namesake came first
      Object.assign(found, { sl: p.sl, q: p.q, lat: p.lat, lon: p.lon });
      if (!curated.has(found)) found.fame = p.sl >= 3 ? fameFrom(p.sl) : Math.max(found.fame, fameFrom(p.sl));
      found.aliases.push(p.name, ...p.aliases.slice(0, 5));
      found.elev ||= p.elev;
      found.volcano ||= p.volcano;
      // Natural Earth's lines are simplified and miss short stretches of a river or shore.
      if (!curated.has(found) && ['river', 'lake', 'range'].includes(type)) found.ccs = uniq([...found.ccs, ...p.ccs]);
      continue;
    }
    if (p.sl < MIN_NEW_SITELINKS) continue;
    if (WATERS.includes(type) && WATERS.some((w) => w !== type && findSame(w, p.name, p.ccs, p.conts))) continue;
    addFeature(type, p.name, { aliases: p.aliases.slice(0, 6), ccs: p.ccs, conts: p.conts, fame: fameFrom(p.sl), elev: p.elev, volcano: p.volcano });
    const f = same(p.name);
    if (!f) continue; // a name in another script
    Object.assign(f, { sl: p.sl, q: p.q, lat: p.lat, lon: p.lon });
    added++;
  }
}
console.log(`natural features added from Wikidata: ${added}`);
console.timeEnd('physical');
const physicalList = [...new Set([...physical.values()].flat())].filter((f) => !dropped.has(f));
// Continents set by hand win over what the sources' coordinates suggest.
for (const f of physicalList) {
  const fixed = FEATURE_CONTINENTS[`${f.type}:${f.name}`];
  if (fixed) f.conts = [...fixed];
}
// An alias that is another, better-known feature's own name is a mislabel
// (Natural Earth gives the Oka the alternate name "Volga"): drop it.
const famousName = new Map();
for (const f of physicalList) {
  const k = `${f.type}:${key(f.name)}`;
  famousName.set(k, Math.max(famousName.get(k) || 0, f.fame));
}
// Regions come last: they are no feature, and never merge with one.
for (const r of regions()) physicalList.push({ ...r, conts: uniq(r.ccs.flatMap((cc) => countryBy2.get(cc)?.continents || [])), elev: 0, volcano: false });
const notOthersName = (f) => (a) => !((famousName.get(`${f.type}:${key(a)}`) || 0) > f.fame);
const physicalRows = physicalList.map((f) => [
  f.name,
  cleanAliases(f.name, f.aliases.filter(notOthersName(f))).join('|'),
  f.type,
  f.ccs.join(' '),
  f.conts.join(' '),
  f.fame,
  f.elev || 0,
  f.volcano ? 1 : 0,
  ...(f.lat == null ? [] : [round(f.lat, 1), round(f.lon, 1)]),
]);

// Which Wikidata item each row is, for its names in other languages (tools/fetch-names.mjs).
fs.writeFileSync(path.join(args.nature, 'atlas-ids.json'), JSON.stringify(physicalList.map((f) => f.q || null)));

// -------------------------------------------------------------------- cities
console.time('cities');
const nePlaces = ne('ne_10m_populated_places').map((f) => f.properties);
const nePlaceByGn = new Map(nePlaces.filter((p) => p.GEONAMESID > 0).map((p) => [p.GEONAMESID, p]));
const MANUAL_CITY_ALIASES = {
  'US:New York City': ['New York', 'NYC', 'Big Apple'],
  'US:Los Angeles': ['LA', 'L.A.'],
  'US:San Francisco': ['SF', 'San Fran', 'Frisco'],
  'US:Washington, D.C.': ['Washington DC', 'DC', 'Washington'],
  'US:Las Vegas': ['Vegas'],
  'US:Philadelphia': ['Philly'],
  'US:New Orleans': ['NOLA'],
  'VN:Ho Chi Minh City': ['Saigon', 'HCMC'],
  'IN:Mumbai': ['Bombay'],
  'IN:Kolkata': ['Calcutta'],
  'IN:Chennai': ['Madras'],
  'IN:Bengaluru': ['Bangalore'],
  'IN:Varanasi': ['Benares'],
  'CN:Beijing': ['Peking'],
  'CN:Guangzhou': ['Canton'],
  'MM:Yangon': ['Rangoon'],
  'UA:Kyiv': ['Kiev'],
  'RU:Saint Petersburg': ['Leningrad', 'Petersburg'],
  'MX:Mexico City': ['CDMX', 'Ciudad de Mexico'],
  'BR:Rio de Janeiro': ['Rio'],
  'KZ:Almaty': ['Alma-Ata'],
  'KZ:Astana': ['Nur-Sultan'],
  'TR:Istanbul': ['Constantinople'],
  'BD:Dhaka': ['Dacca'],
  'MM:Nay Pyi Taw': ['Naypyidaw', 'Naypyitaw', 'Nay Pyi Daw'],
  'GB:London': ['London Town'],
  'FR:Chamonix-Mont-Blanc': ['Chamonix'],
  'US-WY:Jackson': ['Jackson Hole'],
};
const capitalNames = new Map(); // cc -> Set of capital keys
for (const c of countries) capitalNames.set(c.a2, new Set(c.capital.map(key)));
// Seats of government and second capitals that world-countries leaves out,
// and capitals whose GeoNames name differs from the listed one.
const EXTRA_CAPITALS = {
  BO: ['La Paz'], NL: ['The Hague'], MY: ['Putrajaya'], LK: ['Sri Jayewardenepura Kotte'], SZ: ['Mbabane'],
  BJ: ['Cotonou'], SM: ['San Marino'], PW: ['Melekeok Village', 'Ngerulmud'], MM: ['Nay Pyi Taw'], KI: ['Tarawa'],
};
for (const [cc, names] of Object.entries(EXTRA_CAPITALS)) for (const n of names) capitalNames.get(cc)?.add(key(n));
const stateCapital = new Map(usStates().map((s) => [s.code, key(s.capital)]));

const NOT_A_CITY = /^(?:South Dublin|South District)$|(?:Business|Financial|Residential|Mission|Quinpool) District$/;
const CITY_RENAMES = { 'Bandundu Province': 'Bandundu' };
const gnCities = [...Object.values(readJSON(path.join(args.gnc, 'cities500.json'))), ...EXTRA_CITIES];
const cityRows = [];
const capitalSeen = new Map();
const stateCapitalSeen = new Map();
for (const c of gnCities) {
  const cc = c.countrycode;
  // GeoNames calls some Japanese cities "Nara-shi": the city is Nara.
  if (cc === 'JP' && /-shi$/.test(c.name)) {
    c.alternatenames = [...(c.alternatenames || []), c.name];
    c.name = c.name.replace(/-shi$/, '');
  }
  const pop = c.population || 0;
  const k = key(c.name);
  const nep = nePlaceByGn.get(c.geonameid);
  // Capitals are matched by name within their own country. (Natural Earth's
  // capital class is not used: a few of its GeoNames ids point at the wrong town.)
  const isCap = cc === 'US' ? c.admin1code === 'DC' && c.name === 'Washington' : !!capitalNames.get(cc)?.has(k);
  const isA1Cap = nep ? /^Admin-1 (region )?capital/.test(nep.FEATURECLA) : false;
  const keep = pop >= 5000 || (cc === 'US' && pop >= 1000) || isCap || !!nep;
  // Skip numbered districts such as "Marseille 09", and neighbourhoods,
  // business districts and counties that GeoNames files as towns.
  if (!keep || /\d/.test(c.name) || NOT_A_CITY.test(c.name)) continue;
  if (CITY_RENAMES[c.name]) {
    c.alternatenames = [...(c.alternatenames || []), c.name];
    c.name = CITY_RENAMES[c.name];
  }
  const alts = c.alternatenames || [];
  const altCount = c.otherNames ?? alts.length;
  let fame = 10 * (Math.log10(Math.max(pop, 300)) - 3.3) + 6.5 * Math.log2(1 + altCount);
  if (isCap) fame += 8;
  if (isA1Cap) fame += 3;
  if (nep?.WORLDCITY) fame += 3;
  const aliasSources = [];
  if (nep) {
    aliasSources.push(nep.NAME, nep.NAMEALT, nep.NAMEASCII, nep.NAMEPAR, nep.LS_NAME, nep.NAME_EN, nep.NAME_DE, nep.NAME_ES,
      nep.NAME_FR, nep.NAME_PT, nep.NAME_IT, nep.NAME_NL, nep.NAME_PL, nep.NAME_SV, nep.NAME_TR, nep.NAME_ID, nep.NAME_VI, nep.NAME_HU);
  }
  if (pop >= 250000 || c.otherNames) {
    // Only proper-noun, Latin-script alternates: skips codes and lowercase transliterations.
    aliasSources.push(...alts.filter((a) => isLatin(a) && /^\p{Lu}/u.test(a) && !/^[A-Z]{2,4}$/.test(a) && !/\d/.test(a) && a.length >= 3).slice(0, 16));
  }
  aliasSources.push(...(MANUAL_CITY_ALIASES[`${cc}:${c.name}`] || []), ...(MANUAL_CITY_ALIASES[`${cc}-${c.admin1code}:${c.name}`] || []));
  // Everyone calls Singapore's "Yishun New Town" just Yishun.
  if (cc === 'SG' && / New Town$/.test(c.name)) aliasSources.push(c.name.replace(/ New Town$/, ''));
  if (cc === 'US' && c.admin1code === 'DC' && c.name === 'Washington') aliasSources.push('Washington DC', 'Washington D.C.', 'DC');
  let flags = 0;
  if (isCap) flags |= 1;
  if (isA1Cap) flags |= 2;
  if (cc === 'US' && stateCapital.get(c.admin1code) === k) {
    // Several towns can share a capital's name: keep the most populous.
    const prev = stateCapitalSeen.get(c.admin1code);
    if (!prev || prev.pop < pop) {
      if (prev) prev.row[8] &= ~4;
      flags |= 4;
      stateCapitalSeen.set(c.admin1code, { pop, row: null });
    }
  }
  const row = [
    c.name,
    cleanAliases(c.name, aliasSources).slice(0, 24).join('|'),
    cc,
    c.admin1code || '',
    pop,
    round(c.latitude, 2),
    round(c.longitude, 2),
    Math.round(clamp(fame, 1, 130)),
    flags,
  ];
  if (flags & 4) stateCapitalSeen.get(c.admin1code).row = row;
  if (isCap) {
    const prev = capitalSeen.get(cc) || [];
    prev.push(row);
    capitalSeen.set(cc, prev);
  }
  cityRows.push(row);
}
// A country's capital list can match several towns of the same name: keep the biggest.
for (const rows of capitalSeen.values()) {
  const byKey = new Map();
  for (const r of rows) {
    const k = key(r[0]);
    const best = byKey.get(k);
    if (!best || best[4] < r[4]) {
      if (best) best[8] &= ~1;
      byKey.set(k, r);
    } else r[8] &= ~1;
  }
}
// Places English-speaking players think of far more than size alone suggests.
const ICONS = `
FR:Paris:20 GB:London:20 US:New York City:20 JP:Tokyo:18 IT:Rome:20 US:Los Angeles:20 IT:Venice:32 US:Las Vegas:24
AU:Sydney:18 AE:Dubai:18 ES:Barcelona:18 NL:Amsterdam:18 HK:Hong Kong:16 US:Chicago:16 US:San Francisco:18 US:Miami:18
IT:Florence:25 DE:Berlin:16 ES:Madrid:15 GR:Athens:18 CZ:Prague:16 AT:Vienna:16 BR:Rio de Janeiro:15 CA:Toronto:15
SG:Singapore:16 RU:Moscow:6 TR:Istanbul:8 CN:Beijing:10 EG:Cairo:8 IN:Mumbai:6 KR:Seoul:10 TH:Bangkok:10 MX:Mexico City:10
US:Washington:15 US:Boston:15 US:Seattle:16 US:Orlando:14 US:Honolulu:14 US:New Orleans:16 US:Nashville:10 US:Dallas:10
US:Houston:8 US:Atlanta:10 US:Denver:10 US:Philadelphia:8 US:Detroit:10 CA:Vancouver:15 CA:Montreal:12 AU:Melbourne:12
PT:Lisbon:15 IE:Dublin:15 GB:Edinburgh:15 GB:Manchester:12 GB:Liverpool:12 DE:Munich:12 IT:Milan:12 IT:Naples:10 FR:Nice:12
FR:Marseille:5 FR:Lyon:5 CH:Geneva:14 CH:Zurich:10 BE:Brussels:12 DK:Copenhagen:12 SE:Stockholm:12 NO:Oslo:12 FI:Helsinki:8
HU:Budapest:12 PL:Warsaw:8 PL:Krakow:10 RU:Saint Petersburg:8 IL:Jerusalem:15 IL:Tel Aviv:10 MA:Marrakesh:14 MA:Casablanca:12
CU:Havana:14 AR:Buenos Aires:10 PE:Lima:5 ZA:Cape Town:5 JP:Kyoto:12 JP:Osaka:6 CN:Shanghai:5 IN:New Delhi:10 NZ:Auckland:10
NZ:Wellington:6 MX:Acapulco:12 MX:Cancun:16 MC:Monaco:18 AT:Salzburg:12 ES:Seville:12 ES:Valencia:6 ES:Granada:8 IT:Pisa:16
IT:Verona:10 IT:Bologna:6 GB:Oxford:16 GB:Cambridge:14 GB:Bath:12 GB:Stratford-upon-Avon:12 FR:Cannes:12 FR:Bordeaux:6
US:San Diego:8 US:Austin:8 US:Phoenix:5 US:Anchorage:8 US:Portland:8 US:Memphis:8 US:Key West:12 US:Aspen:14 US:Palm Springs:10
US:Beverly Hills:16 US:Malibu:16 US:Santa Monica:10 US:Napa:10 US:Savannah:6 US:Charleston:6 US:Salem:5 US:Santa Fe:6
VA:Vatican City:20 CH:Bern:4 BE:Bruges:14 NL:Rotterdam:6 DE:Hamburg:8 DE:Frankfurt:8 DE:Cologne:8 VN:Hanoi:5
KH:Phnom Penh:5 ID:Jakarta:4 PH:Manila:8 TW:Taipei:6 NP:Kathmandu:8 PE:Cusco:14 BO:La Paz:6 CL:Santiago:6
SA:Mecca:14 TR:Ankara:4 GR:Santorini:10 HR:Dubrovnik:16 HR:Split:8 IS:Reykjavik:16 EE:Tallinn:8 LV:Riga:8 LT:Vilnius:6
`;
const iconByCountry = new Map();
for (const [, cc, name, b] of ICONS.matchAll(/([A-Z]{2}):([^:]+?):(\d+)/g)) {
  const boost = Number(b);
  if (!iconByCountry.has(cc)) iconByCountry.set(cc, []);
  iconByCountry.get(cc).push({ k: key(name), boost });
}
for (const [cc, icons] of iconByCountry) {
  const rows = cityRows.filter((r) => r[2] === cc);
  for (const icon of icons) {
    const matches = rows.filter((r) => key(r[0]) === icon.k || r[1].split('|').some((a) => key(a) === icon.k));
    const best = matches.sort((a, b) => b[4] - a[4])[0];
    if (best) best[7] += icon.boost;
    else console.log(`icon city not found: ${cc}:${icon.k}`);
  }
}
cityRows.sort((a, b) => b[7] - a[7] || b[4] - a[4]);
console.timeEnd('cities');
const missingStateCaps = usStates().filter((s) => !stateCapitalSeen.has(s.code)).map((s) => s.code);
console.log(`cities: ${cityRows.length} (US ${cityRows.filter((r) => r[2] === 'US').length}); capitals ${cityRows.filter((r) => r[8] & 1).length}; missing state capitals: ${missingStateCaps.join(' ') || 'none'}`);

// ---------------------------------------------------------------- US states
const states = usStates().map((s) => ({
  name: s.name,
  aliases: s.aliases,
  code: s.code,
  capital: s.capital,
  fame: s.fame,
  region: s.region,
  borders: s.borders,
  flags: s.flags,
}));

// ------------------------------------------------------------------- output
fs.mkdirSync(OUT, { recursive: true });
const write = (file, data) => {
  const json = JSON.stringify(data);
  fs.writeFileSync(path.join(OUT, file), json);
  console.log(`wrote ${file}: ${(json.length / 1024).toFixed(0)} KB`);
};
write('countries.json', foldCountries(countries));
write('states.json', states);
// These two are stored by column (js/columns.js). `flags`: 1 for a national
// capital, 2 for a regional one, 4 for a US state's.
write('physical.json', packTable(
  ['name', 'aliases', 'type', 'countries', 'continents', 'fame', 'elevation', 'volcano', 'lat', 'lon'],
  foldPhysical({ rows: physicalRows }).rows,
));
for (const [, cc, name, pop] of CITY_POPS.matchAll(/([A-Z]{2}):([^:]+):(\d+)/g)) {
  const row = cityRows.filter((r) => r[2] === cc && [r[0], ...r[1].split('|')].some((n) => key(n) === key(name))).sort((a, b) => b[4] - a[4])[0];
  if (!row) throw new Error(`CITY_POPS: no city called ${name} in ${cc}`);
  if (row[4] >= 1e6) console.log(`CITY_POPS: ${name} has ${row[4]} people already`);
  else row[4] = pop * 1000;
}
for (const r of cityRows) r[4] = threeDigits(r[4]);
write('cities.json', packTable(
  ['name', 'aliases', 'country', 'admin1', 'population', 'lat', 'lon', 'fame', 'flags'],
  foldCities({ rows: cityRows }).rows,
));
const typeCounts = {};
for (const r of physicalRows) typeCounts[r[2]] = (typeCounts[r[2]] || 0) + 1;
console.log('physical:', typeCounts);
