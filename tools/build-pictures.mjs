// Picture of the day for the History daily: a public-domain picture of one of
// the day's answers (the summit's buried treasure when it has one).
//
// For every History prompt, its treasure and five best-known answers are looked
// up on Wikidata (image, P18) by the ids in the raw history downloads, and each
// image's licence is checked on Wikimedia Commons (through en.wikipedia.org's
// API). Only public-domain and CC0 files are kept. Writes data/pictures.json:
// { "<answer key>": [file, artist, date, licence] }.
//
// node tools/build-pictures.mjs --raw <raw history folder>

import fs from 'node:fs';
import path from 'node:path';
import { buildAtlas, compileRule, answerGroups } from '../js/engine.js';
import { key } from '../js/text.js';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));
const arg = (name) => process.argv[process.argv.indexOf(name) + 1];
const RAW = arg('--raw');
if (!RAW || !fs.existsSync(RAW)) throw new Error('usage: node tools/build-pictures.mjs --raw <raw history folder>');
const UA = 'GeolinnBuild/1.0 (picture-of-the-day data build)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1. Candidate answers: each History prompt's treasure and best-known answers.
const atlas = buildAtlas({
  countries: read('countries.json'), states: read('states.json'), cities: read('cities.json'), physical: read('physical.json'),
  history: read('history.json'), events: read('events.json'),
});
const prompts = read('prompts.json').filter((p) => p.cat === 'history' && !p.retired);
const wanted = new Map(); // answer key -> { name, kind }
for (const p of prompts) {
  const groups = [...answerGroups(atlas, compileRule(p.rule)).values()].sort((a, b) => b.w - a.w);
  const pick = groups.slice(0, 5);
  const gem = p.rule.gem && groups.find((g) => key(g.name) === key(p.rule.gem));
  if (gem) pick.unshift(gem);
  for (const g of pick) if (!wanted.has(key(g.name))) wanted.set(key(g.name), { name: g.name, kind: g.e.kind });
}
console.log(`${prompts.length} history prompts, ${wanted.size} candidate answers`);

// 2. Wikidata ids by label, from the raw downloads (the most linked item wins a shared label).
const byLabel = new Map();
for (const f of fs.readdirSync(RAW)) {
  if (!f.endsWith('.json')) continue;
  let data;
  try {
    data = JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8'));
  } catch {
    continue;
  }
  const rows = Array.isArray(data) ? data : data?.results?.bindings || [];
  for (const r of rows) {
    // The item's id is in `s` (places, events, states), `p` (people) or `city` (former capitals).
    const val = (v) => (typeof v === 'string' ? v : v?.value);
    const q = val(r.s) || val(r.p) || val(r.city);
    const label = typeof r.label === 'string' ? r.label : r.label?.value;
    if (!q || !label) continue;
    const id = q.replace(/^.*\//, '');
    if (!/^Q\d+$/.test(id)) continue;
    const sl = Number(typeof r.sl === 'string' ? r.sl : r.sl?.value) || 0;
    const k = key(label);
    const old = byLabel.get(k);
    if (!old || sl > old.sl) byLabel.set(k, { id, sl });
  }
}
const qids = new Map(); // answer key -> qid
for (const [k] of wanted) if (byLabel.has(k)) qids.set(k, byLabel.get(k).id);
console.log(`${qids.size} of ${wanted.size} answers have a Wikidata id`);

// 3. Their images (P18), in batches.
async function sparql(query) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch('https://query.wikidata.org/sparql', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/sparql-results+json', 'user-agent': UA },
      body: new URLSearchParams({ query }),
    });
    if (res.ok) return (await res.json()).results.bindings;
    await sleep(2000 * (attempt + 1));
  }
  throw new Error('Wikidata query failed');
}
const imageOf = new Map(); // qid -> file name
const ids = [...new Set(qids.values())];
for (let i = 0; i < ids.length; i += 250) {
  const batch = ids.slice(i, i + 250);
  const rows = await sparql(`SELECT ?s ?img WHERE { VALUES ?s { ${batch.map((q) => 'wd:' + q).join(' ')} } ?s wdt:P18 ?img }`);
  for (const r of rows) {
    const q = r.s.value.replace(/^.*\//, '');
    if (!imageOf.has(q)) imageOf.set(q, decodeURIComponent(r.img.value.replace(/^.*\/Special:FilePath\//, '')).replace(/_/g, ' '));
  }
  process.stdout.write(`\rimages: ${Math.min(i + 250, ids.length)}/${ids.length}`);
  await sleep(300);
}
console.log(`\n${imageOf.size} have an image`);

// 4. Licences, 50 files a request.
const strip = (html) => String(html || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const files = [...new Set(imageOf.values())];
const meta = new Map();
for (let i = 0; i < files.length; i += 50) {
  const batch = files.slice(i, i + 50);
  const url = 'https://en.wikipedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', prop: 'imageinfo', iiprop: 'extmetadata|size|mime',
    iiextmetadatafilter: 'LicenseShortName|License|Artist|DateTimeOriginal|ObjectName',
    titles: batch.map((f) => 'File:' + f).join('|'),
  });
  let data = null;
  for (let attempt = 0; attempt < 5 && !data; attempt++) {
    const res = await fetch(url, { headers: { 'user-agent': UA } });
    if (res.ok) data = await res.json();
    else await sleep(2000 * (attempt + 1));
  }
  if (!data) throw new Error('Commons licence lookup failed');
  const norm = new Map((data.query.normalized || []).map((n) => [n.to, n.from]));
  for (const page of data.query.pages || []) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const m = info.extmetadata || {};
    const title = (norm.get(page.title) || page.title).replace(/^File:/, '');
    meta.set(title.replace(/_/g, ' '), {
      licence: strip(m.LicenseShortName?.value),
      code: strip(m.License?.value).toLowerCase(),
      artist: strip(m.Artist?.value),
      date: strip(m.DateTimeOriginal?.value),
      mime: info.mime,
      w: info.width,
      h: info.height,
    });
  }
  process.stdout.write(`\rlicences: ${Math.min(i + 50, files.length)}/${files.length}`);
  await sleep(250);
}
console.log();

// 5. Keep public-domain and CC0 photos and paintings big enough to show.
const free = (m) => /^(pd|cc0)/.test(m.code) || /^(public domain|cc0)/i.test(m.licence);
const out = {};
let kept = 0;
const shorten = (s, n) => (s.length > n ? s.slice(0, n - 1).trim() + '…' : s);
for (const [k] of wanted) {
  const file = imageOf.get(qids.get(k));
  const m = file && meta.get(file);
  if (!m || !free(m)) continue;
  if (!/^image\/(jpeg|png|webp|gif|tiff)/.test(m.mime || '') || Math.min(m.w, m.h) < 300) continue;
  // A four-digit year only; "8 November 1863" is 1863, and older dates are left out rather than misread.
  const year = (m.date.match(/\b(1[0-9]{3}|20[0-9]{2})\b/) || [])[0] || '';
  // Credits are free text: keep the name, drop dates in brackets, notes, emails and user-page links.
  let artist = m.artist.replace(/\s*[([（].*$/, '').replace(/\s+\/.*$/, '').replace(/^(original|photo(graph)?(er)?|painting|engraving)\b[^:]*:\s*/i, '').trim();
  if (/@|e-?mail|talk|derivative|UTC|https?:|^(unknown|anonymous|uncertain)/i.test(artist)) artist = '';
  out[k] = [file, shorten(artist, 60), year, /^cc0/.test(m.code) || /^cc0/i.test(m.licence) ? 'CC0' : 'PD'];
  kept++;
}
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(path.join(root, 'data', 'pictures.json'), JSON.stringify(sorted) + '\n');
console.log(`pictures: ${kept} public-domain pictures for ${wanted.size} answers`);
