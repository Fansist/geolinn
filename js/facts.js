// One line about an answer, from Wikipedia, shown after it is revealed.
//
// The browser asks Wikipedia for the article about the answer. Names are often
// shared (Georgia, Springfield, Hastings), so each article is checked against
// what Geolinn knows about the answer (where it is, its years, what kind of
// thing it is) and a namesake's article is never shown. No match, no fact.

const API = (lang) => `https://${lang}.wikipedia.org/api/rest_v1/page/summary/`;
const cache = new Map(); // 'lang|kind|name' -> Promise<fact | null>

const KIND_WORDS = {
  river: /\b(river|stream|tributary|creek|canal)\b/i,
  lake: /\b(lake|reservoir|lagoon|loch)\b/i,
  mountain: /\b(mountain|peak|volcano|summit|mount|massif|hill)\b/i,
  range: /\b(range|mountains|massif|highlands|sierra|cordillera)\b/i,
  island: /\b(island|isle|atoll|archipelago|islet)\b/i,
  sea: /\b(sea|gulf|ocean|bight)\b/i,
  bay: /\b(bay|gulf|inlet|bight|sound|fjord)\b/i,
  strait: /\b(strait|channel|passage|sound)\b/i,
  ocean: /\bocean\b/i,
  desert: /\bdesert\b/i,
  plateau: /\b(plateau|tableland)\b/i,
  waterfall: /\b(falls?|waterfall|cascade)\b/i,
  peninsula: /\bpeninsula\b/i,
};
const PHYSICAL = new Set(Object.keys(KIND_WORDS));
const DATED = new Set(['person', 'battle', 'war', 'event', 'pastcountry']);

function km(lat1, lon1, lat2, lon2) {
  const r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2
    + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Article titles to try, most likely first. */
function candidates(e, { countryName, stateName }) {
  const n = e.name;
  const list = [];
  if (e.kind === 'country') list.push(n, `${n} (country)`);
  else if (e.kind === 'state') list.push(n, `${n} (U.S. state)`, `${n} (state)`);
  else if (e.kind === 'city') {
    const st = e.cc === 'US' && e.admin1 ? stateName(e.admin1) : null;
    if (st) list.push(`${n}, ${st}`, n);
    else list.push(n, `${n}, ${countryName(e.cc)}`);
  } else if (PHYSICAL.has(e.kind)) {
    list.push(n);
    if (e.kind === 'river' && !/river/i.test(n)) list.push(`${n} River`, `${n} (river)`);
    else if (e.kind !== 'river') list.push(`${n} (${e.kind})`);
  } else list.push(n);
  return [...new Set(list)];
}

/** Years worth finding in the article: born, died, start, end (BC years as positive numbers). */
function yearsOf(e) {
  return [e.born, e.died, e.start, e.end].filter((y) => Number.isFinite(y)).map((y) => String(Math.abs(y)));
}

/** Is this article about this answer, not a namesake? */
export function fits(e, s, { countryName = (c) => c, stateName = (c) => c } = {}) {
  if (!s || s.type !== 'standard' || !s.extract) return false;
  const text = `${s.description || ''} ${s.extract}`;
  const folded = fold(text);
  const has = (word) => word && folded.includes(fold(word));
  const near = (limit) => s.coordinates && Number.isFinite(e.lat)
    && km(e.lat, e.lon, s.coordinates.lat, s.coordinates.lon) <= limit;
  switch (e.kind) {
    case 'country':
    case 'territory': {
      // Wikipedia puts a country's pin at its capital or middle: allow for big countries.
      if (s.coordinates && Number.isFinite(e.lat)) return near(Math.max(1500, Math.sqrt(e.area || 0) * 1.5));
      const desc = s.description || '';
      return /\b(country|sovereign|kingdom|republic|island|territory|dependenc|nation)/i.test(desc)
        && !/U\.S\.|United States|\b(city|town|county|province|river|region of)\b/i.test(desc);
    }
    case 'state':
      return /U\.S\. state|state of the United States|state in the (Midwestern|Southern|Western|Northeastern|Northwestern|Southwestern|Mid-Atlantic|New England)/i.test(text);
    case 'city':
      if (s.coordinates && Number.isFinite(e.lat)) return near(60);
      return has(e.cc === 'US' ? stateName(e.admin1) : countryName(e.cc));
    default:
  }
  if (PHYSICAL.has(e.kind)) {
    // What the article is about is in its description and first sentence, not further down.
    const lead = `${s.description || ''} ${sentences(s.extract)[0] || ''}`;
    if (!KIND_WORDS[e.kind].test(lead)) return false;
    // The article is named after it ("Lake Victoria", "Amazon River"), or names
    // one of its countries.
    const title = fold(s.title);
    const name = fold(e.name);
    if (title === name || title.startsWith(`${name} `) || title.endsWith(` ${name}`)) return true;
    return !e.ccs?.length || e.ccs.some((c) => has(countryName(c))) || e.ccs.length > 4;
  }
  if (DATED.has(e.kind)) {
    // People have no coordinates; an article that has them is a place named after one.
    if (e.kind === 'person' && s.coordinates) return false;
    const years = yearsOf(e);
    if (years.some((y) => new RegExp(`(^|[^0-9])${y}([^0-9]|$)`).test(text))) return true;
    // Some leads give no years ("Barack Obama ... president from 2009"): the exact
    // title of a non-disambiguation article is then enough.
    return fold(s.title) === fold(e.name);
  }
  if (e.kind === 'site' && e.ccs?.length) return e.ccs.some((c) => has(countryName(c)));
  return fold(s.title) === fold(e.name);
}

const ABBREV = /^(st|mt|ft|dr|mr|mrs|ms|jr|sr|no|co|vs|c|ca|approx|u\.s|u\.k|[a-z])$/i;
// After "U.S." these words start a new sentence rather than carry on a name.
const STARTERS = /^(It|Its|The|He|She|His|Her|They|Their|In|On|At|This|These|As|After|With|During|Since|A|An|Today|Located|Founded)\b/;

/** Split text into sentences without breaking on "St." or initials. */
export function sentences(text) {
  const out = [];
  let start = 0;
  // Capitals of any script, or letters of scripts without case (Hebrew, Hindi);
  // Hindi ends a sentence with a danda.
  const re = /[.!?\u0964](?=\s+["'(\[\u00ab\u201e]?[\p{Lu}\p{Lo}0-9])/gu;
  let m;
  while ((m = re.exec(text))) {
    const last = text.slice(start, m.index).split(/\s+/).pop().replace(/^[("']/, '');
    const nextWord = text.slice(m.index + 1).trimStart();
    if (ABBREV.test(last) && !(last.length > 1 && STARTERS.test(nextWord))) continue;
    const before = text.slice(start, m.index);
    if ((before.match(/\(/g) || []).length > (before.match(/\)/g) || []).length) continue; // inside brackets
    out.push(text.slice(start, m.index + 1).trim());
    start = m.index + 1;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

/** Remove bracketed asides of 25 characters or more, nested brackets included. */
function dropLongBrackets(text) {
  let out = '';
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') {
      if (depth === 0) from = i;
      depth += 1;
    } else if (text[i] === ')' && depth > 0) {
      depth -= 1;
      if (depth === 0) {
        const inner = text.slice(from, i + 1);
        if (inner.length < 25) out += inner;
        continue;
      }
    }
    if (depth === 0) out += text[i];
  }
  if (depth > 0) out += text.slice(from);
  return out.replace(/\s+([,.;])/g, '$1').replace(/\s{2,}/g, ' ');
}

/** Empty or unmatched brackets and doubled full stops left by trimming. */
function tidy(text) {
  let out = text.replace(/\(\s*[,;]?\s*\)/g, '').replace(/(?<!\.)\.\.(?!\.)/g, '.');
  let open = 0;
  out = [...out].filter((ch) => {
    if (ch === '(') open += 1;
    else if (ch === ')') {
      if (!open) return false;
      open -= 1;
    }
    return true;
  }).join('');
  return out.replace(/\s+([,.;])/g, '$1').replace(/\s{2,}/g, ' ').trim();
}

/** One or two sentences, short enough for the result card. */
export function factLine(extract, max = 260) {
  const text = String(extract)
    // A line break after a sentence without a full stop ("2 130 256 человек\nСтолица").
    .replace(/([^\s.!?:;\u0964])[ \t]*\n+\s*(?=[\p{Lu}\p{Lo}])/gu, '$1. ')
    // Citations, "[citation needed]" notes and pronunciations in square brackets.
    .replace(/\s*\[[^\]]*\]\??/g, '')
    // Devanagari digits, as the rest of the game writes Western ones.
    .replace(/[\u0966-\u096f]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/\s+/g, ' ')
    .trim();
  const parts = sentences(tidy(text))
    // Long brackets after the name are pronunciations and other names: drop them.
    .map((x, i) => (i === 0 ? dropLongBrackets(x) : x));
  let out = tidy(parts[0] || '');
  if (out.length > max) return `${out.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
  if (parts[1] && out.length + parts[1].length + 1 <= max) out += ` ${parts[1]}`;
  return out;
}

async function summary(title, lang, timeout) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetch(API(lang) + encodeURIComponent(title.replace(/ /g, '_')), { signal: ctl.signal });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The fact for an answer: { text, url, title } or null. Never rejects.
 * ctx: { countryName(a2), stateName(code), lang, timeout }
 */
export function factFor(e, ctx = {}) {
  const lang = ctx.lang || 'en';
  const id = `${lang}|${e.kind}|${e.name}|${e.cc || ''}${e.admin1 || ''}`;
  if (!cache.has(id)) {
    cache.set(id, (async () => {
      const names = { countryName: ctx.countryName || ((c) => c), stateName: ctx.stateName || ((c) => c) };
      const timeout = ctx.timeout || 5000;
      // The right article is found on the English Wikipedia, where the checks know
      // the words; another language then gets the same article in its own Wikipedia.
      for (const title of candidates(e, names)) {
        const s = await summary(title, 'en', timeout);
        if (fits(e, s, names)) {
          const fact = { text: factLine(s.extract), url: s.content_urls?.desktop?.page || null, title: s.title, qid: s.wikibase_item || null };
          return lang === 'en' ? fact : localFact(fact.qid, lang, timeout);
        }
      }
      return null;
    })());
  }
  return cache.get(id);
}

/** The same article in another Wikipedia, through Wikidata's links between them. No article, no fact. */
async function localFact(qid, lang, timeout) {
  if (!qid) return null;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  let title = null;
  try {
    const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(qid)}&props=sitelinks&sitefilter=${lang}wiki&format=json&origin=*`;
    const res = await fetch(url, { signal: ctl.signal });
    const json = res.ok ? await res.json() : null;
    title = json?.entities?.[qid]?.sitelinks?.[`${lang}wiki`]?.title || null;
  } catch {
    title = null;
  } finally {
    clearTimeout(timer);
  }
  if (!title) return null;
  const s = await summary(title, lang, timeout);
  if (!s?.extract || s.type === 'disambiguation') return null;
  return { text: factLine(s.extract), url: s.content_urls?.desktop?.page || null, title: s.title, qid };
}
