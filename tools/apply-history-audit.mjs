// Apply the same corrections to a fresh Wikidata build and a checked-in
// snapshot. A snapshot update avoids introducing unrelated Wikidata changes.
//   node tools/apply-history-audit.mjs [--raw path/to/raw-history]
// corrects data/history.json and data/events.json. With --raw, the list of each
// event's Wikidata item (qids-events.json) stays in step when a row goes.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { HISTORY_AUDIT, EVENT_AUDIT, EVENT_WARS, ADDED_SITES, SITE_FAME, KNOWN_OFFICES, BRIEF_OFFICE, KNOWN_RULERS } from './history-extras.mjs';
import { FORMER_CAPITALS_TOO } from './history-lists.mjs';
import { EVENT_TAG_YEARS } from './event-lists.mjs';
import { HERITAGE_NAMES, HERITAGE_ADDED, HERITAGE_LOST, SITE_COUNTRIES } from './world-heritage.mjs';
import { SHIPWRECKS, LOST_IN } from './shipwrecks.mjs';
import { ALSO_WARS, CAMPAIGNS_AS_WARS, WAR_PLACES } from './war-places.mjs';
import { span } from './wiki-helpers.mjs';
import { key } from '../js/text.js';

// Each row's Wikidata item, kept through the corrections (not written to the data).
const QID = Symbol('qid');

const years = (r) => ('born' in r ? span(r.born, r.died) : span(r.start, r.end)).replace(/–$/, 'died' in r ? '–' : '');

function corrected(data, corrections, qualifier, transform = (record) => record) {
  const records = data.rows.map((row) => Object.assign(Object.fromEntries(data.cols.map((col, i) => [col, row[i]])), { [QID]: row.q }));
  const fixFor = (r) => corrections[r.name + '@' + qualifier(r)] || corrections[r.name] || {};
  const merged = new Set(records.map((r) => fixFor(r).merge).filter(Boolean));
  data.rows = records
    .filter((r) => !merged.has(r.name))
    .map((r) => {
      const { dropTags, dropAliases, tags, aliases, merge, ...fields } = fixFor(r);
      const before = years(r);
      if (dropTags || tags) {
        const remove = new Set((dropTags || '').split(' '));
        r.tags = [...new Set([...(r.tags || '').split(' '), ...(tags || '').split(' ')])]
          .filter((tag) => tag && !remove.has(tag)).sort().join(' ');
      }
      if (aliases || dropAliases || fields.name) {
        const remove = new Set(dropAliases || []);
        const [own, places] = (r.aliases || '').split('||'); // a battle's place by other names (tools/build-events.mjs)
        r.aliases = [...new Set([...(aliases || []), ...own.split('|'), ...(fields.name ? [r.name] : [])])]
          .filter((alias) => alias && alias !== fields.name && !remove.has(alias)).join('|') + (places ? `||${places}` : '');
      }
      Object.assign(r, fields);
      // A corrected date also goes into the years the description ends with.
      if (!fields.desc && r.desc && before !== years(r)) r.desc = r.desc.replace(`(${before})`, `(${years(r)})`);
      return transform(r);
    })
    .map((record) => {
      const row = data.cols.map((col) => record[col]);
      if (record[QID]) row.q = record[QID];
      return row;
    });
}

// "chancellor-" marks someone who held the office but isn't known for it.
function officesTheyAreKnownFor(people) {
  const col = Object.fromEntries(people.cols.map((c, i) => [c, i]));
  for (const row of people.rows) {
    const name = row[col.name];
    row[col.tags] = row[col.tags].split(' ').map((tag) => {
      const office = tag.replace(/-$/, '');
      const known = KNOWN_RULERS[name] === office || (KNOWN_OFFICES.has(office) && !BRIEF_OFFICE.has(name));
      return known ? office : tag;
    }).join(' ');
  }
}

function moreFormerCapitals(cityTags) {
  for (const [name, cc] of FORMER_CAPITALS_TOO) {
    const row = cityTags.find((r) => r[0] === name && r[1] === cc);
    if (!row) cityTags.push([name, cc, 'formercap']);
    else if (!row[2].split(' ').includes('formercap')) row[2] = `${row[2]} formercap`.split(' ').sort().join(' ');
  }
}

// UNESCO's list (tools/world-heritage.mjs): the names its sites go by, the ones
// the downloads lack, and those struck off.
function worldHeritage(sites, countries) {
  const col = Object.fromEntries(sites.cols.map((c, i) => [c, i]));
  const tag = (row, t) => { row[col.tags] = [...new Set([...row[col.tags].split(' '), t])].filter(Boolean).sort().join(' '); };
  const named = new Map();
  for (const row of sites.rows) {
    const k = key(row[col.name]);
    if (!named.has(k)) named.set(k, []);
    named.get(k).push(row);
  }
  for (const [cc, names] of Object.entries(SITE_COUNTRIES)) {
    for (const row of sites.rows) {
      if (row[col.ccs] || !names.includes(row[col.name])) continue;
      row[col.ccs] = cc;
      row[col.conts] = countries.get(cc).continents.join(' ');
    }
  }
  const inCountry = (row, ccs) => !row[col.ccs] || !ccs || row[col.ccs].split(' ').some((cc) => ccs.split(' ').includes(cc));
  // Names for `row` (or, without one, for a new entry): a name that is an entry
  // of its own is a part of the listing, which gets the tag; the rest are aliases.
  const others = (row, names, ccs) => names.split('|').filter((n) => {
    if (!n) return false;
    const own = (named.get(key(n)) || []).filter((r) => r !== row && inCountry(r, ccs));
    own.forEach((r) => tag(r, 'whs'));
    return !own.length;
  });
  const nameAlso = (row, names) => {
    tag(row, 'whs');
    const has = new Set([row[col.name], ...row[col.aliases].split('|')].map(key));
    const more = others(row, names, row[col.ccs]).filter((n) => !has.has(key(n)));
    if (more.length) row[col.aliases] = [...row[col.aliases].split('|').filter(Boolean), ...more].join('|');
  };
  for (const [at, names] of Object.entries(HERITAGE_NAMES)) {
    const i = at.lastIndexOf('@');
    const ccs = at.slice(i + 1);
    const row = (named.get(key(at.slice(0, i))) || []).find((r) => r[col.name] === at.slice(0, i) && (!ccs || r[col.ccs].split(' ').includes(ccs)));
    if (!row) throw new Error(`tools/world-heritage.mjs: no site called ${at}`);
    nameAlso(row, names);
  }
  for (const [, name, names, tags, ccs, conts, fame] of HERITAGE_ADDED) {
    const there = (named.get(key(name)) || []).find((r) => r[col.name] === name && inCountry(r, ccs));
    if (there) {
      nameAlso(there, names);
      continue;
    }
    const row = [];
    row[col.name] = name;
    row[col.aliases] = others(null, names, ccs).join('|');
    row[col.tags] = tags;
    row[col.ccs] = ccs;
    row[col.conts] = conts;
    row[col.fame] = fame;
    row[col.desc] = `World Heritage Site in ${ccs.split(' ').slice(0, 2).map((cc) => countries.get(cc)?.name || cc).join(', ')}`;
    sites.rows.push(row);
  }
  for (const row of sites.rows) {
    if (!(row[col.name] in HERITAGE_LOST)) continue;
    row[col.tags] = 'never';
    row[col.desc] = HERITAGE_LOST[row[col.name]];
  }
}

export function applyHistoryAudit(history) {
  if (history.cityTags) moreFormerCapitals(history.cityTags);
  corrected(history.people, HISTORY_AUDIT.people, (r) => r.born);
  officesTheyAreKnownFor(history.people);
  history.people.rows = history.people.rows.filter((row) => row[2]);
  corrected(history.states, HISTORY_AUDIT.states, (r) => r.start);
  corrected(history.sites, HISTORY_AUDIT.sites, (r) => r.ccs);
  history.sites.rows = history.sites.rows.filter((row) => row[2]);
  const fame = history.sites.cols.indexOf('fame');
  for (const row of history.sites.rows) if (row[0] in SITE_FAME) row[fame] = SITE_FAME[row[0]];
  const have = new Set(history.sites.rows.map((row) => row[0]));
  history.sites.rows.push(...ADDED_SITES.filter((row) => !have.has(row[0])).map((row) => row.slice(0, 7)));
  const countries = JSON.parse(fs.readFileSync(new URL('../data/countries.json', import.meta.url), 'utf8'));
  worldHeritage(history.sites, new Map(countries.map((c) => [c.a2, c])));
}

// Operations that were not fighting (plans, evacuations, covert, propaganda
// and deception programmes) are events, not battles.
const NOT_FIGHTING = /\b(proposed|plan(?:ned)?|propaganda|evacuat|transport|pipeline|acquisition|covert|secret|project|herbicid|scuttl|airlift|alert|program(?:me)?|espionage|intelligence|deception|humanitarian|rescue|exercise|repatriat|false flag)/i;
const STILL_BATTLES = new Set(['Operation Gibraltar', 'Operation Scorch Sword', 'Operation Musketeer']);
const NOT_BATTLES = new Set(['Operation Chrome Dome', 'Operation Foxley', 'Peking Plan']);

function operationsThatWereNotBattles(events) {
  const col = Object.fromEntries(events.cols.map((c, i) => [c, i]));
  for (const row of events.rows) {
    const name = row[col.name];
    if (row[col.kind] !== 'battle' || STILL_BATTLES.has(name)) continue;
    if (!NOT_BATTLES.has(name) && !(/^Operation /.test(name) && NOT_FIGHTING.test(row[col.desc] || ''))) continue;
    row[col.kind] = 'event';
    row[col.tags] = (row[col.tags] || '').split(' ').filter((tag) => tag && tag !== 'operation').join(' ');
  }
}

export function applyEventAudit(events) {
  const dropped = new Set(Object.entries(EVENT_AUDIT).filter(([, fix]) => fix.drop).map(([name]) => name));
  events.rows = events.rows.filter((row) => !dropped.has(row[0]));
  // Atrocities filed as military operations: left out like the rest, by name.
  const leftOut = new Set(Object.entries(EVENT_AUDIT).filter(([, fix]) => fix.exclude).map(([name]) => name));
  if (leftOut.size) {
    const aliases = events.rows.filter((row) => leftOut.has(row[0])).flatMap((row) => row[1].split('|').filter(Boolean));
    events.rows = events.rows.filter((row) => !leftOut.has(row[0]));
    events.excluded = [...new Set([...(events.excluded || []), ...leftOut, ...aliases])].sort();
  }
  const phases = /^Cold War \(\d{4}–\d{4}\)$/;
  corrected(events, EVENT_AUDIT, (r) => r.start, (r) => {
    if (phases.test(r.name)) {
      r.kind = 'event';
      r.tags = 'coldwar';
      r.aliases = r.aliases.split('|').filter((alias) => alias !== 'Cold War').join('|');
    }
    // An occupation is part of a war, not one (but Araucanía's was a conquest).
    if (r.kind === 'war' && /\b[Oo]ccupation of (?!Araucan)/.test(r.name)) r.kind = 'event';
    const from = r.start ?? r.end;
    const to = r.end ?? from;
    if (from == null) return r;
    r.tags = r.tags.split(' ').filter((tag) => {
      const window = EVENT_TAG_YEARS[tag];
      return !window || (from <= window[1] && to >= window[0]);
    }).join(' ');
    return r;
  });
  placesOfWars(events);
  operationsThatWereNotBattles(events);
  shipwrecks(events);
  battlesOfTheirWars(events);
}

// Where each war was fought, by today's countries, and what else was a war
// (tools/war-places.mjs).
function placesOfWars(events) {
  const col = Object.fromEntries(events.cols.map((c, i) => [c, i]));
  const countries = JSON.parse(fs.readFileSync(new URL('../data/countries.json', import.meta.url), 'utf8'));
  const continents = new Map(countries.map((c) => [c.a2, c.continents]));
  const named = new Map();
  for (const row of events.rows) named.set(row[col.name], [...(named.get(row[col.name]) || []), row]);
  const continentsOf = (ccs) => [...new Set(ccs.flatMap((cc) => continents.get(cc)))].join(' ');
  /** The one row each entry of a table names, of the first of these kinds that has any. */
  function* entries(table, ...kinds) {
    for (const line of table.split('\n').filter(Boolean)) {
      const [where, list] = line.split(/: (.*)/);
      const [codes, conts] = where.split('/');
      const ccs = codes === '-' ? [] : codes.split(' ');
      for (const cc of ccs) if (!continents.has(cc)) throw new Error(`no country ${cc}: ${line.slice(0, 60)}`);
      for (const entry of list.split(/;\s*/)) {
        const [title, tag] = entry.trim().split(' +');
        const [name, year] = title.split('@');
        const all = (named.get(name) || []).filter((r) => !year || (r[col.start] ?? r[col.end]) === Number(year));
        const rows = kinds.map((kind) => all.filter((r) => r[col.kind] === kind)).find((some) => some.length) || [];
        if (rows.length !== 1) throw new Error(`${rows.length || 'no'} wars are called ${title}`);
        yield { row: rows[0], ccs, conts, tag };
      }
    }
  }
  for (const { row, ccs, conts } of entries(WAR_PLACES, 'war', 'event')) { // an occupation is listed with them
    row[col.ccs] = ccs.join(' ');
    row[col.conts] = conts || continentsOf(ccs);
  }
  for (const { row, ccs, conts, tag } of entries(ALSO_WARS, 'event', 'war')) {
    row[col.kind] = 'war';
    row[col.ccs] = ccs.join(' ');
    row[col.conts] = conts || continentsOf(ccs);
    if (tag) row[col.tags] = [...new Set([...row[col.tags].split(' ').filter(Boolean), tag])].sort().join(' ');
  }
  for (const { row, ccs } of entries(CAMPAIGNS_AS_WARS, 'battle')) {
    const had = row[col.ccs].split(' ').filter(Boolean);
    const more = ccs.filter((cc) => !had.includes(cc));
    row[col.ccs] = [...had, ...more].join(' ');
    row[col.conts] = [...new Set([...row[col.conts].split(' '), ...continentsOf(more).split(' ')])].filter(Boolean).join(' ');
    row[col.tags] = [...new Set([...row[col.tags].split(' ').filter(Boolean), 'ownwar'])].sort().join(' ');
  }
}

// Battles tagged by hand with the war they were part of (EVENT_WARS).
function battlesOfTheirWars(events) {
  const col = Object.fromEntries(events.cols.map((c, i) => [c, i]));
  for (const [tag, list] of Object.entries(EVENT_WARS)) {
    for (const entry of list.split(/;\s*/)) {
      const [name, year] = entry.trim().split('@');
      const rows = events.rows.filter((r) => r[col.name] === name && (!year || (r[col.start] ?? r[col.end]) === Number(year)));
      const years = new Set(rows.map((r) => r[col.start] ?? r[col.end]));
      if (years.size !== 1) throw new Error(`${rows.length ? `${years.size} different battles are` : 'no battle is'} called ${entry.trim()}: ${[...years].join(', ')}`);
      for (const row of rows) addTags(row, tag, ...(tag === 'pacificwar' || tag === 'northafrica' ? ['ww2'] : []));
    }
  }
  // The Three Kingdoms as people know them, from the warlords of 190 to the
  // fall of Wu: Guandu and Red Cliffs came before the first of the three.
  for (const row of events.rows) {
    const year = row[col.start] ?? row[col.end];
    if (row[col.kind] === 'battle' && row[col.ccs] === 'CN' && year >= 190 && year <= 280) addTags(row, 'threekingdoms');
  }
  function addTags(row, ...tags) {
    row[col.tags] = [...new Set([...row[col.tags].split(' ').filter(Boolean), ...tags])].sort().join(' ');
  }
}

// Ships lost before 1950 (tools/shipwrecks.mjs): the ones the downloads had no date
// for, and the right year for those dated by when they were built.
function shipwrecks(events) {
  const col = Object.fromEntries(events.cols.map((c, i) => [c, i]));
  const named = new Map(events.rows.map((row) => [row[col.name], row]));
  for (const ship of SHIPWRECKS) {
    let row = named.get(ship.name) || (ship.was && named.get(ship.was));
    // Never another event that happens to be listed under this item.
    if (row && !/shipwreck|naval|operation|ww[12]/.test(row[col.tags])) throw new Error(`${ship.name} would replace ${row[col.name]}`);
    if (!row) {
      row = [ship.name, '', 'event', '', null, null, '', '', ship.fame, ship.desc];
      row.q = ship.item || undefined;
      events.rows.push(row);
    }
    const [own, places = ''] = row[col.aliases].split('||');
    const has = new Set([key(ship.name)]);
    const fresh = (list) => list.filter((n) => n && !has.has(key(n)) && has.add(key(n)));
    // A battle is named by the ship alone ("Bismarck"), like "Waterloo".
    const battle = row[col.kind] !== 'event';
    const first = fresh([...own.split('|'), ...(ship.was ? [ship.was] : []), ...ship.names.split('|'), ...(battle ? ship.shorts.split('|') : [])]);
    const second = fresh([...places.split('|'), ...(battle ? [] : ship.shorts.split('|'))]);
    row[col.name] = ship.name;
    row[col.aliases] = first.join('|') + (second.length ? `||${second.join('|')}` : '');
    row[col.tags] = [...new Set([...row[col.tags].split(' '), ...ship.tags.split(' ')])]
      .filter((t, i, all) => t && !(t === 'shipwreck' && all.includes('shipwreck-'))).sort().join(' ');
    if (row[col.kind] === 'event') {
      row[col.start] = ship.year;
      row[col.end] = null;
      row[col.desc] = ship.desc;
    }
    row[col.fame] = Math.max(row[col.fame], ship.fame);
  }
  for (const [name, year] of Object.entries(LOST_IN)) {
    const row = named.get(name);
    if (!row) throw new Error(`no event called ${name}`);
    row[col.desc] = row[col.desc].replace(/\(\d{4}\)$/, `(${year})`);
    row[col.start] = year;
    row[col.end] = null;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const raw = process.argv.includes('--raw') ? process.argv[process.argv.indexOf('--raw') + 1] : null;
  const items = raw && path.join(raw, 'qids-events.json');
  for (const [file, apply] of [['history', applyHistoryAudit], ['events', applyEventAudit]]) {
    const at = new URL(`../data/${file}.json`, import.meta.url);
    const before = fs.readFileSync(at, 'utf8');
    const data = JSON.parse(before);
    const rows = data.rows?.length;
    if (file === 'events' && items) {
      const qids = JSON.parse(fs.readFileSync(items, 'utf8'));
      if (qids.length !== rows) throw new Error(`${items} has ${qids.length} items for ${rows} events`);
      data.rows.forEach((row, i) => { row.q = qids[i]; });
    }
    apply(data);
    if (file === 'events' && items) fs.writeFileSync(items, JSON.stringify(data.rows.map((row) => row.q || null)));
    else if (file === 'events' && data.rows.length !== rows) console.warn('events were left out: run again on the old events.json with --raw, then rebuild the local names');
    const after = JSON.stringify(data);
    if (after !== before) fs.writeFileSync(at, after);
    console.log(`${file}.json: ${after === before ? 'nothing to correct' : 'corrected'}`);
  }
}
