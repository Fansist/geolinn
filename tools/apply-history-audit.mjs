// Apply the same corrections to a fresh Wikidata build and a checked-in
// snapshot. A snapshot update avoids introducing unrelated Wikidata changes.
//   node tools/apply-history-audit.mjs    corrects data/history.json and data/events.json
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { HISTORY_AUDIT, EVENT_AUDIT, ADDED_SITES } from './history-extras.mjs';
import { EVENT_TAG_YEARS } from './event-lists.mjs';

// Each row's Wikidata item, kept through the corrections (not written to the data).
const QID = Symbol('qid');

function corrected(data, corrections, qualifier, transform = (record) => record) {
  const records = data.rows.map((row) => Object.assign(Object.fromEntries(data.cols.map((col, i) => [col, row[i]])), { [QID]: row.q }));
  const merged = new Set(records.map((r) => corrections[r.name]?.merge).filter(Boolean));
  data.rows = records
    .filter((r) => !merged.has(r.name))
    .map((r) => {
      const fix = corrections[r.name + '@' + qualifier(r)] || corrections[r.name] || {};
      const { dropTags, dropAliases, tags, aliases, merge, ...fields } = fix;
      if (dropTags || tags) {
        const remove = new Set((dropTags || '').split(' '));
        r.tags = [...new Set([...(r.tags || '').split(' '), ...(tags || '').split(' ')])]
          .filter((tag) => tag && !remove.has(tag)).sort().join(' ');
      }
      if (aliases || dropAliases || fields.name) {
        const remove = new Set(dropAliases || []);
        r.aliases = [...new Set([...(aliases || []), ...(r.aliases || '').split('|'), ...(fields.name ? [r.name] : [])])]
          .filter((alias) => alias && alias !== fields.name && !remove.has(alias)).join('|');
      }
      return transform(Object.assign(r, fields));
    })
    .map((record) => {
      const row = data.cols.map((col) => record[col]);
      if (record[QID]) row.q = record[QID];
      return row;
    });
}

export function applyHistoryAudit(history) {
  corrected(history.people, HISTORY_AUDIT.people, (r) => r.born);
  history.people.rows = history.people.rows.filter((row) => row[2]);
  corrected(history.states, HISTORY_AUDIT.states, (r) => r.start);
  corrected(history.sites, HISTORY_AUDIT.sites, (r) => r.ccs);
  history.sites.rows = history.sites.rows.filter((row) => row[2]);
  const have = new Set(history.sites.rows.map((row) => row[0]));
  history.sites.rows.push(...ADDED_SITES.filter((row) => !have.has(row[0])).map((row) => [...row]));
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
  // Atrocities filed as military operations: left out like the rest, by name.
  const leftOut = new Set(Object.entries(EVENT_AUDIT).filter(([, fix]) => fix.exclude).map(([name]) => name));
  if (leftOut.size) {
    events.rows = events.rows.filter((row) => !leftOut.has(row[0]));
    events.excluded = [...new Set([...(events.excluded || []), ...leftOut])].sort();
  }
  const phases = /^Cold War \(\d{4}–\d{4}\)$/;
  corrected(events, EVENT_AUDIT, (r) => r.start, (r) => {
    if (phases.test(r.name)) {
      r.kind = 'event';
      r.tags = 'coldwar';
      r.aliases = r.aliases.split('|').filter((alias) => alias !== 'Cold War').join('|');
    }
    const from = r.start ?? r.end;
    const to = r.end ?? from;
    if (from == null) return r;
    r.tags = r.tags.split(' ').filter((tag) => {
      const window = EVENT_TAG_YEARS[tag];
      return !window || (from <= window[1] && to >= window[0]);
    }).join(' ');
    return r;
  });
  operationsThatWereNotBattles(events);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  for (const [file, apply] of [['history', applyHistoryAudit], ['events', applyEventAudit]]) {
    const at = new URL(`../data/${file}.json`, import.meta.url);
    const before = fs.readFileSync(at, 'utf8');
    const data = JSON.parse(before);
    apply(data);
    const after = JSON.stringify(data);
    if (after !== before) fs.writeFileSync(at, after);
    console.log(`${file}.json: ${after === before ? 'nothing to correct' : 'corrected'}`);
  }
}
