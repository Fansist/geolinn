// Builds data/onthisday.json: for each day of the year, a few famous battles,
// wars and events that happened on that date, each with a bonus prompt it
// answers ("Name a battle of the Napoleonic Wars" on the day of Waterloo).
//
//   node tools/build-onthisday.mjs --raw <raw history dir>
//   node tools/build-onthisday.mjs --recheck
//
// --recheck asks Wikidata nothing: after the events were rebuilt, it gives
// another prompt to an anniversary that no longer answers its own (a "war" that
// was only an incident), drops one whose event is gone, and leaves the rest.
//
// Only events already in data/events.json are used, so anything left out of
// the game on purpose (atrocities, recent political events) stays out here too.
// Exact days come from Wikidata: a "point in time" (P585) or "start time" (P580)
// given to the day. Answers to the Wikidata queries are cached in the raw dir.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildAtlas, compileRule, answerGroups } from '../js/engine.js';
import { key } from '../js/text.js';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : null;
};
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const rawDir = arg('--raw');
const recheck = process.argv.includes('--recheck');
if (!rawDir && !recheck) {
  console.error('usage: node tools/build-onthisday.mjs --raw <raw history dir> | --recheck');
  process.exit(1);
}
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const data = Object.fromEntries(fs.readdirSync(path.join(root, 'data')).filter((f) => f.endsWith('.json'))
  .map((f) => [f.slice(0, -5), readJson(path.join(root, 'data', f))]));
const atlas = buildAtlas(data);

const MIN_FAME = 25; // events less famous than this are rarely recognised
const PER_DAY = 3;
const JULIAN = 'Q1985786';

// ------------------------------------------------------------- candidates

const events = new Map(); // key(name) -> entity
for (const kind of ['battle', 'war', 'event']) {
  for (const e of atlas.byKind.get(kind) || []) if (e.fame >= MIN_FAME) events.set(key(e.name), e);
}
const qidOf = new Map(); // QID -> entity
for (const f of (recheck ? [] : fs.readdirSync(rawDir)).filter((x) => x.startsWith('events-details-')).sort()) {
  for (const r of readJson(path.join(rawDir, f))) {
    const e = events.get(key(r.label || ''));
    if (e && !qidOf.has(r.s)) qidOf.set(r.s, e);
  }
}
if (!recheck) console.log(`${events.size} famous events, ${qidOf.size} found in the raw downloads`);

// ------------------------------------------------------------- exact days

function sparql(query) {
  const file = path.join(rawDir, '.onthisday.rq');
  fs.writeFileSync(file, query);
  for (let attempt = 1; ; attempt++) {
    try {
      const body = execFileSync('curl', [
        '-sS', '-f', '-m', '300', 'https://query.wikidata.org/sparql',
        '-H', 'Accept: application/sparql-results+json',
        '-H', 'User-Agent: map-quiz-data-build/1.0 (static game data)',
        '--data-urlencode', `query@${file}`,
      ], { maxBuffer: 1 << 28 });
      return JSON.parse(body.toString('utf8')).results.bindings.map((b) =>
        Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value.replace(/^http:\/\/www\.wikidata\.org\/(entity|prop)\/[a-z]*\/?/, '')])));
    } catch (err) {
      if (attempt >= 4) throw new Error(`query failed: ${err.message.split('\n')[0]}`);
      console.warn(`  retrying (${err.message.split('\n')[0]})`);
      execFileSync('sleep', [String(10 * attempt)]);
    }
  }
}

const qids = [...qidOf.keys()].sort();
const CHUNK = 250;
const dates = [];
for (let i = 0; i < qids.length; i += CHUNK) {
  const file = path.join(rawDir, `onthisday-dates-${String(i / CHUNK).padStart(3, '0')}.json`);
  const part = qids.slice(i, i + CHUNK);
  let rows;
  if (fs.existsSync(file) && readJson(file).ids?.join(' ') === part.join(' ')) rows = readJson(file).rows;
  else {
    rows = sparql(`SELECT ?s ?prop ?t ?cal WHERE {
  VALUES ?s { ${part.map((q) => `wd:${q}`).join(' ')} }
  VALUES ?prop { p:P585 p:P580 }
  ?s ?prop ?st . ?st ?psv ?v .
  ?v wikibase:timeValue ?t ; wikibase:timePrecision 11 ; wikibase:timeCalendarModel ?cal .
}`);
    fs.writeFileSync(file, JSON.stringify({ ids: part, rows }));
    process.stdout.write('.');
  }
  dates.push(...rows);
}
if (!recheck) console.log(`\n${dates.length} dates given to the day`);

/** Julian calendar date from a proleptic Gregorian one (Wikidata converts Julian dates). */
function gregorianToJulian(y, m, d) {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  const jdn = d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  const c = jdn + 32082;
  const dd = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * dd) / 4);
  const mmm = Math.floor((5 * e + 2) / 153);
  return [dd - 4800 + Math.floor(mmm / 10), mmm + 3 - 12 * Math.floor(mmm / 10), e - Math.floor((153 * mmm + 2) / 5) + 1];
}

const best = new Map(); // QID -> { y, m, d, began }
for (const r of dates) {
  const mt = /^(-?\d+)-(\d\d)-(\d\d)T/.exec(r.t);
  if (!mt) continue;
  let [y, m, d] = [Number(mt[1]), Number(mt[2]), Number(mt[3])];
  if (r.cal === JULIAN) [y, m, d] = gregorianToJulian(y, m, d);
  if (y < 1) y -= 1; // the query service has a year 0: its -43 is 44 BC
  const began = /P580$/.test(r.prop);
  const had = best.get(r.s);
  // A point in time beats a start; the earliest of several dates wins.
  if (!had || (had.began && !began) || (had.began === began && y * 400 + m * 32 + d < had.y * 400 + had.m * 32 + had.d)) {
    best.set(r.s, { y, m, d, began });
  }
}

// ------------------------------------------------------------- bonus prompts

const prompts = data.prompts.filter((p) => p.cat === 'history' && !p.retired);
const compiled = prompts.map((p) => ({ p, rule: compileRule(p.rule) }));
const groupsCache = new Map();
const answersOf = (c) => {
  if (!groupsCache.has(c.p.id)) groupsCache.set(c.p.id, answerGroups(atlas, c.rule));
  return groupsCache.get(c.p.id);
};

// The kinds of prompt that suit each kind of event, best first: the war a
// battle belongs to says more about it than the century it was fought in.
const FAMILY_ORDER = {
  battle: ['h-battle-war', 'h-battle-place-era', 'h-battle-place', 'h-battle-place-more', 'h-battle-cont-era', 'h-battle-era', 'h-battle'],
  war: ['h-war', 'h-war-era', 'h-war-place'],
  event: ['h-event', 'h-era-events', 'h-treaty', 'h-disaster', 'h-event-era', 'h-event-any'],
};

/** The best prompt this event answers, with enough other answers to be fair. */
function bonusPrompt(e, used) {
  const order = FAMILY_ORDER[e.kind] || [];
  let pick = null;
  for (const c of compiled) {
    const fam = order.indexOf(c.p.family);
    if (fam < 0 || c.p.n < 12) continue;
    if (!c.rule.kinds.includes(e.kind) || !c.rule.test(e)) continue;
    if (c.p.rule.gem && key(c.p.rule.gem) === key(e.name)) continue; // don't give the treasure away
    const where = c.p.rule.where || {};
    // A place only when the event happened in one country or continent, so a
    // colonial war isn't asked about as a battle "in Portugal".
    if (where.country && e.ccs?.length !== 1) continue;
    if (where.continent && e.conts?.length !== 1) continue;
    if (!answersOf(c).has(e.k ?? key(e.name))) continue;
    // Generic prompts ("Name a war") only when nothing more specific fits.
    const generic = !c.p.rule.where;
    const score = (used.has(c.p.id) ? 1e9 : 0) + (generic ? 1e8 : 0) + fam * 1e6 + c.p.n;
    if (!pick || score < pick.score) pick = { id: c.p.id, score };
  }
  return pick?.id || null;
}

if (recheck) {
  const at = path.join(root, 'data', 'onthisday.json');
  const now = readJson(at);
  const named = new Map(); // every battle, war and event, famous or not
  for (const kind of ['event', 'war', 'battle']) for (const e of atlas.byKind.get(kind) || []) named.set(key(e.name), e);
  for (const [day, picks] of Object.entries(now.days)) {
    const used = new Set(picks.map((p) => p[3]));
    now.days[day] = picks.flatMap(([name, year, began, id]) => {
      const mine = compiled.find((c) => c.p.id === id);
      if (mine && answersOf(mine).has(key(name))) return [[name, year, began, id]];
      const e = named.get(key(name));
      const other = e && bonusPrompt(e, used);
      console.log(`${day}: ${name}: ${id} -> ${other || 'left out'}`);
      if (!other) return [];
      used.add(other);
      return [[name, year, began && (e.kind === 'war' || e.end > e.start) ? 1 : 0, other]];
    });
  }
  fs.writeFileSync(at, `${JSON.stringify(now)}\n`);
  process.exit(0);
}

// Not an anniversary to mark with a quiz.
const SKIP = new Set(['War on Terrorism'].map(key));

const byDay = new Map(); // 'MM-DD' -> [{ e, y, began }]
for (const [q, dt] of best) {
  const e = qidOf.get(q);
  if (SKIP.has(key(e.name))) continue;
  // The day must belong to the year the game gives it (World War I's 11
  // November is its end, German reunification's 1991 date a later treaty).
  if (e.start != null && dt.y !== e.start) continue;
  const day = `${String(dt.m).padStart(2, '0')}-${String(dt.d).padStart(2, '0')}`;
  if (!byDay.has(day)) byDay.set(day, []);
  byDay.get(day).push({ e, y: dt.y, began: e.kind === 'war' || dt.began || (e.end != null && e.end > e.start) });
}

const out = {};
let missing = 0;
for (let m = 1; m <= 12; m++) {
  for (let d = 1; d <= new Date(2024, m, 0).getDate(); d++) {
    const day = `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const list = (byDay.get(day) || []).sort((a, b) => b.e.fame - a.e.fame || a.e.name.localeCompare(b.e.name));
    const used = new Set();
    const picks = [];
    const seenNames = new Set();
    for (const c of list) {
      if (picks.length >= PER_DAY) break;
      if (seenNames.has(key(c.e.name))) continue;
      const prompt = bonusPrompt(c.e, used);
      if (!prompt) continue;
      used.add(prompt);
      seenNames.add(key(c.e.name));
      picks.push([c.e.name, c.y, c.began ? 1 : 0, prompt]);
    }
    if (!picks.length) missing += 1;
    out[day] = picks;
  }
}
const file = path.join(root, 'data', 'onthisday.json');
fs.writeFileSync(file, `${JSON.stringify({ cols: ['name', 'year', 'began', 'prompt'], days: out })}\n`);
console.log(`wrote ${path.relative(root, file)}: 366 days, ${missing} with no event`);
