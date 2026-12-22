// Merging saved progress from two devices. Pure functions, shared with the
// Node tests (tools/test-core.mjs); no DOM and no network here.
//
// The rules:
// - A daily already finished on either device keeps its first result. When
//   both devices finished the same day, the earlier finish wins; if a finish
//   time is unknown, the copy already in the account wins.
// - Passport stamps, badges and the list of games already stamped are combined.
// - Answer counters (answers given, treasures, Uncharted answers, topics) are
//   kept per device, so syncing twice never counts anything twice.
// - Streaks, best scores and games played are worked out again from the
//   combined scores.
// Merging is idempotent: merging the result with either side again changes nothing.

import { streakState } from './streaks.js';

export const SYNC_VERSION = 1;
export const DAILY_KEYS = { daily: 'stats', hdaily: 'hstats', tdaily: 'tstats', odaily: 'ostats', edaily: 'estats' };
const COUNTERS = ['n', 'gems', 'uncharted'];

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const num = (v) => (Number.isFinite(v) ? v : 0);

const MAPS = ['cats', 'perf']; // counters kept per name: answers by topic, how prompts went

/** A tally of one device's own answers: { n, gems, uncharted, cats, perf }. */
function emptyTally() {
  return { n: 0, gems: 0, uncharted: 0, cats: {}, perf: {} };
}

function cleanTally(t) {
  const out = emptyTally();
  if (!isObj(t)) return out;
  for (const k of COUNTERS) out[k] = Math.max(0, Math.round(num(t[k])));
  for (const m of MAPS) if (isObj(t[m])) for (const [c, v] of Object.entries(t[m])) if (num(v) > 0) out[m][c] = Math.round(v);
  return out;
}

function addTally(a, b) {
  const out = cleanTally(a);
  for (const k of COUNTERS) out[k] += b[k];
  for (const m of MAPS) for (const [c, v] of Object.entries(b[m])) out[m][c] = (out[m][c] || 0) + v;
  return out;
}

function maxTally(a, b) {
  const out = cleanTally(a);
  for (const k of COUNTERS) out[k] = Math.max(out[k], b[k]);
  for (const m of MAPS) for (const [c, v] of Object.entries(b[m])) out[m][c] = Math.max(out[m][c] || 0, v);
  return out;
}

/** This device's own share of a passport's counters: the totals minus what came from other devices. */
export function ownTally(passport, folded) {
  const others = Object.values(folded || {}).map(cleanTally).reduce(addTally, emptyTally());
  const pp = passport || {};
  const out = emptyTally();
  for (const k of COUNTERS) out[k] = Math.max(0, num(pp[k]) - others[k]);
  for (const m of MAPS) {
    for (const [c, v] of Object.entries(isObj(pp[m]) ? pp[m] : {})) {
      const left = num(v) - (others[m][c] || 0);
      if (left > 0) out[m][c] = left;
    }
  }
  return out;
}

function mergeTallies(...lists) {
  const out = {};
  for (const list of lists) {
    if (!isObj(list)) continue;
    for (const [dev, t] of Object.entries(list)) {
      if (!/^[0-9a-f-]{8,40}$/i.test(dev)) continue;
      out[dev] = out[dev] ? maxTally(out[dev], cleanTally(t)) : cleanTally(t);
    }
  }
  return out;
}

function mergePassport(a, b, tallies) {
  const pa = isObj(a) && a.v === 1 ? a : { v: 1 };
  const pb = isObj(b) && b.v === 1 ? b : { v: 1 };
  const e = { ...(pb.e || {}) };
  for (const [k, row] of Object.entries(pa.e || {})) {
    const other = e[k];
    // The same stamp on both devices: keep the one named first.
    if (!Array.isArray(other) || (Array.isArray(row) && num(row[3]) && num(row[3]) < num(other[3]))) e[k] = row;
  }
  const badges = { ...(pb.badges || {}) };
  for (const [id, day] of Object.entries(pa.badges || {})) {
    if (badges[id] == null || (num(day) && num(day) < num(badges[id]))) badges[id] = day;
  }
  const total = Object.values(tallies).reduce(addTally, emptyTally());
  return {
    ...pb,
    ...pa,
    v: 1,
    e,
    badges,
    done: { ...(pb.done || {}), ...(pa.done || {}) },
    cards: { ...(pb.cards || {}), ...(pa.cards || {}) },
    n: total.n,
    gems: total.gems,
    uncharted: total.uncharted,
    cats: total.cats,
    perf: total.perf,
  };
}

/** Blitz's high scores, the better one of each topic: { topic: [points, answers, day] }. */
function mergeBests(a, b) {
  const out = {};
  for (const side of [a, b]) {
    for (const [topic, row] of Object.entries(isObj(side) ? side : {})) {
      if (Array.isArray(row) && num(row[0]) > num(out[topic]?.[0])) out[topic] = row.slice(0, 3).map(num);
    }
  }
  return out;
}

/** The longest run of consecutive days, and the run that ends on the last day played. */
export function streaksOf(days) {
  const sorted = [...new Set(days.map(Number))].filter(Number.isFinite).sort((x, y) => x - y);
  let longest = 0;
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run = i && sorted[i] === sorted[i - 1] + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  return { longest, current: run, last: sorted.length ? sorted[sorted.length - 1] : 0 };
}

function finished(game) {
  return isObj(game) && Array.isArray(game.ids) && game.ids.length > 0 && num(game.idx) >= game.ids.length;
}

/** One daily mode: the saved games and their stats, from both sides. */
function mergeDaily(localGames, localStats, cloudGames, cloudStats) {
  const lg = isObj(localGames) ? localGames : {};
  const cg = isObj(cloudGames) ? cloudGames : {};
  const ls = isObj(localStats) ? localStats : {};
  const cs = isObj(cloudStats) ? cloudStats : {};
  const lScores = isObj(ls.scores) ? ls.scores : {};
  const cScores = isObj(cs.scores) ? cs.scores : {};
  const lAt = isObj(ls.at) ? ls.at : {};
  const cAt = isObj(cs.at) ? cs.at : {};
  const days = new Set([...Object.keys(lg), ...Object.keys(cg), ...Object.keys(lScores), ...Object.keys(cScores)]);
  const games = {};
  const scores = {};
  const at = {};
  for (const day of days) {
    const local = { game: lg[day], score: lScores[day], at: lAt[day] };
    const cloud = { game: cg[day], score: cScores[day], at: cAt[day] };
    const lDone = local.score != null;
    const cDone = cloud.score != null;
    let pick;
    if (lDone && cDone) {
      // Both finished it: the first finish counts. Unknown times lose to the account's copy.
      pick = num(local.at) && (!num(cloud.at) || local.at < cloud.at) ? local : cloud;
    } else if (lDone || cDone) {
      pick = lDone ? local : cloud;
    } else {
      // Neither finished: carry on from whichever got further.
      const li = num(local.game?.idx);
      const ci = num(cloud.game?.idx);
      pick = !isObj(cloud.game) || (isObj(local.game) && li >= ci) ? local : cloud;
    }
    if (isObj(pick.game)) games[day] = pick.game;
    else if (!lDone && !cDone) {
      const other = pick === local ? cloud : local;
      if (isObj(other.game)) games[day] = other.game;
    }
    if (pick.score != null) scores[day] = pick.score;
    if (pick.score != null && num(pick.at)) at[day] = pick.at;
    // A finished score without its game (pruned after two weeks) never leaves a half game behind.
    if (pick.score != null && games[day] && !finished(games[day])) delete games[day];
  }
  const values = Object.values(scores).map(num);
  const { last } = streaksOf(Object.keys(scores));
  // Streak freezes can bridge a missed day, so streaks come from streakState.
  const { longest, current } = streakState(Object.keys(scores), last);
  const stats = {
    ...cs,
    ...ls,
    played: Math.max(values.length, num(ls.played), num(cs.played)),
    streak: current,
    maxStreak: Math.max(longest, num(ls.maxStreak), num(cs.maxStreak)),
    lastDay: Math.max(last, values.length ? 0 : Math.max(num(ls.lastDay), num(cs.lastDay))),
    best: values.length ? Math.max(...values) : Math.max(num(ls.best), num(cs.best)),
    scores,
    at,
  };
  return { games, stats };
}

/**
 * Merge this device's progress with the account's copy.
 *   local: the fields of the local store that sync, plus `syncFolded`
 *   cloud: the account's saved state, or null for a new account
 *   me:    this device's id
 * Returns { state, folded }: the merged state (what both the account and this
 * device keep) and the other devices' tallies, already counted in the totals.
 */
export function mergeProgress(local, cloud, me) {
  const l = isObj(local) ? local : {};
  const c = isObj(cloud) && cloud.v === SYNC_VERSION ? cloud : {};
  const tallies = mergeTallies(c.tallies, l.syncFolded, { [me]: ownTally(l.passport, l.syncFolded) });
  const state = {
    v: SYNC_VERSION,
    blitz: mergeBests(l.blitz, c.blitz),
    // The account's leaderboard id is the first device's id, so every device posts as one explorer.
    boardId: typeof c.boardId === 'string' && c.boardId ? c.boardId : typeof l.boardId === 'string' && l.boardId ? l.boardId : me,
    name: c.name || l.name || null,
    boardSent: { ...(isObj(c.boardSent) ? c.boardSent : {}), ...(isObj(l.boardSent) ? l.boardSent : {}) },
    passport: mergePassport(l.passport, c.passport, tallies),
    tallies,
  };
  for (const [mode, statsKey] of Object.entries(DAILY_KEYS)) {
    const { games, stats } = mergeDaily(l[mode], l[statsKey], c[mode], c[statsKey]);
    state[mode] = games;
    state[statsKey] = stats;
  }
  const folded = { ...tallies };
  delete folded[me];
  return { state, folded };
}

/** JSON with sorted keys, so two equal states always compare equal. */
export function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (isObj(value)) {
    return `{${Object.keys(value).sort().filter((k) => value[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stableJson(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}
