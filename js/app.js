// Geolinn: the browser game. Screens: home, play (prompt + reveal), summary.

import {
  buildAtlas, compileRule, matchGuess, describe, answerGroups, scoreAnswer, summarize, rateAnswers, blendGroups,
  dailyPrompts, historyDailyPrompts, historyDayNumber, historyTheme, HISTORY_DAILY_FROM, randomPrompts, dayNumber, CATEGORIES, PROMPTS_PER_GAME,
  themeDailyPrompts, themeDailyLabel, themeDayNumber, THEME_DAILY_FROM,
} from './engine.js';
import { key, hash } from './text.js';
import { TIERS, TIER_BY_ID, tierOfResult, rankFor, RANKS, regionAt, REGIONS, KM_PER_POINT, fmtKm } from './tiers.js';
import { playJourney, confetti } from './journey.js';
import { tierIcon } from './art.js';
import { sfx, unlockAudio, setSoundEnabled } from './sound.js';
import { loadCounts, countsFor, submitAnswer, submitRejected, sendReport, submitScore, fetchBoard, renameExplorer, deviceId, setBoardId } from './crowd.js';
import { signedInEmail, validEmail, sendCode, verifyCode, loadProgress, saveProgress, deleteAccount, signOut } from './account.js';
import { mergeProgress, stableJson } from './sync-merge.js';
import { randomName, validName } from './names.js';
import { loadWorld, worldReady, mapHtml, timelineHtml, reachedMapHtml } from './where.js';
import { emptyPassport, normalizePassport, stamp, summarize as passportSummary, newBadges, passportHtml } from './passport.js';
import { makeShareImage, shareResultFile } from './share-image.js';
import { encodeChallenge, decodeChallenge } from './challenge.js';

const STORE_KEY = 'geolinn:v1';
const DATA_VERSION = '8';
const ROUND_SECONDS = 30;
const ALL_CATS = Object.keys(CATEGORIES);

const CAT_ICONS = {
  countries: '<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>',
  cities: '<path d="M3 21h18M5 21V10l5-3v14M10 21V4l9 4v13M13.5 9.5h2M13.5 13h2M13.5 16.5h2"/>',
  us: '<path d="m12 3.5 2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.4l-5.1 2.8L8 13.5l-4.3-4 5.8-.7z"/>',
  nature: '<path d="m2.5 20 6.5-12 4 7 3-4.5 5.5 9.5z"/>',
  history: '<path d="M3.5 20.5h17M5 17.5h14M6.5 17.5v-7M10.2 17.5v-7M13.8 17.5v-7M17.5 17.5v-7M4 10.5h16L12 4.5z"/>',
};

// --------------------------------------------------------------- helpers

const $ = (sel, root = document) => root.querySelector(sel);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => Number(n).toLocaleString('en-US');
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const sum = (list) => list.reduce((a, b) => a + b, 0);
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function catIcon(cat) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${CAT_ICONS[cat] || ''}</svg>`;
}

function withArticle(desc) {
  if (/^\d/.test(desc)) return `the ${desc}`;
  return /^(US\b|uni|one)/i.test(desc) ? `a ${desc}` : /^[aeiou]/i.test(desc) ? `an ${desc}` : `a ${desc}`;
}

function shareLine(share) {
  if (share >= 0.995) return 'Nearly every player would say this';
  if (share >= 0.095) return `Roughly ${Math.round(share * 100)}% of players would say this`;
  if (share >= 0.001) return `Roughly 1 in ${fmt(Math.round(1 / share))} players would say this`;
  return 'Fewer than 1 in 1,000 players would say this';
}

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function siteUrl() {
  return location.origin + location.pathname.replace(/index\.html$/, '');
}

// ----------------------------------------------------------------- store

function defaultStore() {
  return {
    theme: null,
    sound: true,
    daily: {},
    hdaily: {},
    tdaily: {},
    // scores: day -> total; at: day -> when it was finished (to keep the first result across devices)
    stats: { played: 0, streak: 0, maxStreak: 0, lastDay: 0, best: 0, scores: {}, at: {} },
    tstats: { played: 0, streak: 0, maxStreak: 0, lastDay: 0, best: 0, scores: {}, at: {} },
    hstats: { played: 0, streak: 0, maxStreak: 0, lastDay: 0, best: 0, scores: {}, at: {} },
    free: { cats: [...ALL_CATS], recent: [] },
    challenge: null, // a friend's challenge waiting to be played
    name: null, // explorer name on the leaderboards, made up on first use
    boardSent: {}, // 'daily:3' -> true once that score is on the board
    passport: emptyPassport(), // everything you have named, and badges
    boardId: null, // signed in: the account's leaderboard id, shared by all its devices
    syncFolded: {}, // signed in: other devices' answer tallies already counted in the passport
  };
}

function loadStore() {
  const base = defaultStore();
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    return {
      ...base,
      ...saved,
      stats: { ...base.stats, ...saved.stats },
      hstats: { ...base.hstats, ...saved.hstats },
      tstats: { ...base.tstats, ...saved.tstats },
      free: { ...base.free, ...saved.free },
      daily: saved.daily || {},
      hdaily: saved.hdaily || {},
      tdaily: saved.tdaily || {},
      boardSent: saved.boardSent || {},
      syncFolded: saved.syncFolded || {},
      passport: normalizePassport(saved.passport),
    };
  } catch {
    return base;
  }
}

const store = loadStore();

// Account sync state (see "account and sync" below); declared early because save() uses it.
const SYNCED = ['name', 'boardId', 'boardSent', 'daily', 'hdaily', 'tdaily', 'stats', 'hstats', 'tstats', 'passport'];
const SYNC_DELAY = 15000;
let syncTimer = null;
let syncing = null;
const syncInfo = { at: 0, error: null };

function save() {
  // Keep only the last couple of weeks of in-progress daily games.
  const today = dayNumber();
  for (const k of Object.keys(DAILIES)) {
    for (const d of Object.keys(store[k])) if (Number(d) < today - 14) delete store[k][d];
  }
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    /* private mode: the game still works, it just won't remember */
  }
  scheduleSync();
}

// ------------------------------------------------------------------ data

let atlas = null;
let prompts = [];
let byId = new Map();
const ruleCache = new Map();
let groupCache = { id: null, groups: null };

function ruleFor(p) {
  if (!ruleCache.has(p.id)) ruleCache.set(p.id, compileRule(p.rule));
  return ruleCache.get(p.id);
}

function groupsFor(p) {
  if (groupCache.id !== p.id) groupCache = { id: p.id, groups: answerGroups(atlas, ruleFor(p)) };
  return groupCache.groups;
}

/** Answer groups with other players' real answers mixed in, as far as they have loaded. */
function liveGroups(p) {
  return blendGroups(groupsFor(p), countsFor(p.id));
}

const plural = (n, word) => `${fmt(n)} ${word}${n === 1 ? '' : 's'}`;

// The small core (countries, US states, nature, the prompts) loads first, so the
// home screen is up at once. Cities, history and events follow in the
// background, and a round builds the atlas from just the files its prompts need.
const CORE_FILES = ['countries', 'states', 'physical', 'prompts'];
const EXTRA_FILES = ['events', 'history', 'cities']; // smallest first
const FILE_OF_KIND = { city: 'cities', person: 'history', pastcountry: 'history', site: 'history', battle: 'events', war: 'events', event: 'events' };
const raw = {}; // file -> parsed JSON
const fetching = {}; // file -> Promise
let atlasParts = new Set(); // extra files in the current atlas

function fetchData(file, background = false) {
  if (!fetching[file]) {
    const url = new URL(`../data/${file}.json?v=${DATA_VERSION}`, import.meta.url);
    fetching[file] = fetch(url, background ? { priority: 'low' } : {})
      .then((res) => {
        if (!res.ok) throw new Error(`${file}.json: HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => (raw[file] = json))
      .catch((err) => {
        delete fetching[file];
        throw err;
      });
  }
  return fetching[file];
}

/** The extra data files a set of prompts needs. */
function filesFor(list) {
  const need = new Set();
  for (const p of list) {
    if (!p) continue;
    // History prompts lean on history tags of countries and cities too.
    if (p.cat === 'history') need.add('history');
    for (const k of p.rule.kinds) if (FILE_OF_KIND[k]) need.add(FILE_OF_KIND[k]);
  }
  return need;
}

function buildFrom(parts) {
  atlas = buildAtlas({
    countries: raw.countries, states: raw.states, physical: raw.physical,
    cities: parts.has('cities') ? raw.cities : null,
    history: parts.has('history') ? raw.history : null,
    events: parts.has('events') ? raw.events : null,
  });
  atlasParts = parts;
  ruleCache.clear();
  groupCache = { id: null, groups: null };
}

function loadingHtml(text) {
  return `
    <section class="screen loading" aria-busy="true">
      <svg class="loading-compass" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="3"/>
        <path d="M32 9 L38 32 L32 55 L26 32 Z" class="spin-needle"/>
      </svg>
      <p class="loading-text">${esc(text)}</p>
    </section>`;
}

/** Make sure the atlas holds everything these prompts need (ids or prompts). */
async function ensureAtlas(list) {
  const need = filesFor(list.map((x) => (typeof x === 'string' ? byId.get(x) : x)));
  if ([...need].every((f) => atlasParts.has(f))) return;
  const missing = [...need].filter((f) => !raw[f]);
  app.innerHTML = loadingHtml(missing.length ? 'Unfolding the map…' : 'Plotting the route…');
  await Promise.all([...need].map((f) => fetchData(f)));
  app.innerHTML = loadingHtml('Plotting the route…');
  await nextFrame();
  buildFrom(new Set([...atlasParts, ...need]));
}

async function loadData() {
  const [countries, states, physical, promptList] = await Promise.all(CORE_FILES.map((f) => fetchData(f)));
  void countries; void states; void physical;
  prompts = promptList;
  byId = new Map(prompts.map((p) => [p.id, p]));
  buildFrom(new Set());
}

/** Fetch the rest in the background, one file at a time, once the page is up. */
function prefetchRest() {
  // What today's daily needs comes first, so the likeliest next tap is ready.
  const first = [...filesFor(dailyIds(dayNumber()).map((id) => byId.get(id)))];
  const order = [...new Set([...EXTRA_FILES.filter((f) => first.includes(f)), ...EXTRA_FILES])];
  const go = async () => {
    for (const f of order) {
      try {
        await fetchData(f, true);
      } catch {
        /* fetched again when a round needs it */
      }
    }
    loadWorld(worldUrl()).catch(() => {});
  };
  if ('requestIdleCallback' in window) requestIdleCallback(() => go(), { timeout: 2500 });
  else setTimeout(go, 1200);
}

// ----------------------------------------------------------------- games

let game = null; // the game being played
let roundDeadline = null; // monotonic clock, even between animation frames
let timer = null; // requestAnimationFrame handle
let countdown = null; // setInterval handle on the summary screen
let revealAt = 0;
let liveRound = false; // true while the current prompt accepts answers
let countTimer = null; // the 3-2-1 before the clock starts
let journey = null; // the running answer animation, if any

// Each daily round has its own saved games, stats and leaderboard.
const DAILIES = {
  daily: {
    stats: 'stats', pick: (day) => dailyPrompts(prompts, day), num: (day) => day,
    short: 'Daily', title: 'Daily expedition', share: 'Geolinn', board: 'daily', label: 'Main daily',
  },
  hdaily: {
    stats: 'hstats', pick: (day) => historyDailyPrompts(prompts, day), num: historyDayNumber,
    short: 'History', title: 'History expedition', share: 'Geolinn History', board: 'history', label: 'History daily',
  },
  tdaily: {
    stats: 'tstats', pick: (day) => themeDailyPrompts(prompts, day), num: themeDayNumber,
    short: 'Themed', title: 'Themed expedition', share: 'Geolinn Themed', board: 'themed', label: 'Themed daily',
  },
};
const isDaily = (mode) => Object.hasOwn(DAILIES, mode);
const dailyNum = (g = game) => DAILIES[g.mode].num(g.day);

function dailyIds(day, mode = 'daily') {
  const saved = store[mode][day];
  if (saved?.ids?.length && saved.ids.every((id) => byId.has(id))) return saved.ids;
  return DAILIES[mode].pick(day).map((p) => p.id);
}

async function startDaily(mode = 'daily', challenge = null) {
  const day = dayNumber();
  const ids = dailyIds(day, mode);
  if (!ids.length) return;
  await ensureAtlas(ids);
  let saved = store[mode][day];
  if (!saved || !saved.ids?.every((id) => byId.has(id))) {
    saved = { ids, idx: 0, results: [], guesses: [], timeLeft: ROUND_SECONDS };
    store[mode][day] = saved;
    save();
  }
  if (challenge) {
    saved.vs = challenge;
    save();
  }
  backfillGame(mode, day);
  game = { mode, day, ...saved, state: saved, challenge: saved.vs || null };
  if (game.idx >= game.ids.length) renderSummary();
  else renderPlay();
}

// ------------------------------------------------------------- challenges

function readChallengeLink() {
  const token = new URLSearchParams(location.search).get('c');
  if (!token) return;
  history.replaceState(null, '', location.pathname + location.hash);
  const c = decodeChallenge(token, new Set(byId.keys()), new Set(Object.keys(TIER_BY_ID)));
  if (!c) {
    toast("That challenge link doesn't work. It may be cut short or from a newer version.");
    return;
  }
  store.challenge = c;
  save();
}

/** A challenge on today's daily is played as the daily itself. */
function challengeDaily(c) {
  if (!isDaily(c.mode) || c.day !== dayNumber()) return null;
  const ids = dailyIds(c.day, c.mode);
  return ids.length === c.ids.length && ids.every((id, i) => id === c.ids[i]) ? c.mode : null;
}

async function startChallenge() {
  const c = store.challenge;
  if (!c) return renderHome();
  const mode = challengeDaily(c);
  if (mode) return startDaily(mode, c);
  await ensureAtlas(c.ids);
  game = { mode: 'challenge', ids: [...c.ids], idx: 0, results: [], guesses: [], timeLeft: ROUND_SECONDS, challenge: c };
  renderPlay();
}

const friendName = (c) => c.name || 'Your friend';

function challengeCardHtml() {
  const c = store.challenge;
  if (!c) return '';
  const total = sum(c.results.map((r) => r.points));
  const mode = challengeDaily(c);
  const done = mode && store[mode][c.day]?.idx >= c.ids.length;
  const what = mode ? `today's ${mode === 'daily' ? 'daily expedition' : DAILIES[mode].label}` : 'these seven prompts';
  const labels = new Map();
  for (const p of c.ids.map((id) => byId.get(id))) {
    const l = p.cat === 'history' ? THEME_LABEL[historyTheme(p.family)] : CATEGORIES[p.cat].label;
    labels.set(l, (labels.get(l) || 0) + 1);
  }
  const stops = [...labels].map(([l, n]) => `<span class="stop">${esc(l)}${n > 1 ? ` ×${n}` : ''}</span>`).join('');
  return `
    <article class="card challenge-card">
      <div class="daily-top"><span class="eyebrow">Challenge</span><button class="btn-link" data-action="challenge-dismiss">Dismiss</button></div>
      <h2>${esc(friendName(c))} travelled ${fmtKm(total * KM_PER_POINT)}</h2>
      <p class="meta">${done
        ? `You've already played ${what}. See how your route compares.`
        : `on ${what}. Same prompts, thirty seconds each. Can you go further? Their answers stay hidden until you finish.`}</p>
      <div class="route-preview">${stops}</div>
      <div class="daily-actions">
        <button class="btn btn-accent" data-action="challenge">${done ? 'Compare routes' : 'Accept the challenge'}</button>
        <span class="meta" style="margin:0">To beat: <b>${total}</b> points</span>
      </div>
    </article>`;
}

function vsCardHtml() {
  const c = game.challenge;
  if (!c || game.idx < game.ids.length) return '';
  const mine = sum(game.results.map((r) => r.points));
  const theirs = sum(c.results.map((r) => r.points));
  const name = friendName(c);
  const diff = Math.abs(mine - theirs);
  const verdict = mine > theirs
    ? `You win by ${diff} points (${fmtKm(diff * KM_PER_POINT)}).`
    : mine < theirs
      ? `${name} wins by ${diff} points (${fmtKm(diff * KM_PER_POINT)}).`
      : 'Dead heat: the same distance, to the kilometre.';
  const cell = (r, win) => {
    const tier = tierOfResult(r);
    return `<span class="vs-cell ${win ? 'win' : ''}" data-tier="${tier.id}">${tierIcon(tier.id, 'tinted')}<span class="vs-a ${r.answer ? '' : 'none'}">${r.answer ? esc(r.answer) : 'No answer'}</span><b>${r.points}</b></span>`;
  };
  const rows = game.ids.map((id, i) => {
    const a = game.results[i];
    const b = c.results[i];
    return `
      <li>
        <div class="q">${esc(byId.get(id)?.text || '')}</div>
        <div class="vs-pair">${cell(a, a.points > b.points)}${cell(b, b.points > a.points)}</div>
      </li>`;
  }).join('');
  return `
    <article class="card vs-card ${mine > theirs ? 'won' : mine < theirs ? 'lost' : 'tie'}">
      <h3>Head to head</h3>
      <div class="vs-top">
        <div class="side"><span>You</span><b>${mine}</b><small>${fmtKm(mine * KM_PER_POINT)}</small></div>
        <div class="vs-mark" aria-hidden="true">vs</div>
        <div class="side"><span>${esc(name)}</span><b>${theirs}</b><small>${fmtKm(theirs * KM_PER_POINT)}</small></div>
      </div>
      <p class="vs-verdict">${esc(verdict)}</p>
      <div class="vs-heads"><span>You</span><span>${esc(name)}</span></div>
      <ol class="vs-rows">${rows}</ol>
    </article>`;
}

/** Share a link that lets a friend play the same prompts against this round. */
async function shareChallenge() {
  const c = game.challenge;
  const mode = game.mode === 'challenge' ? c?.mode || 'free' : game.mode;
  const day = isDaily(game.mode) ? game.day : c?.day || null;
  const token = encodeChallenge({ mode, day, name: store.name, ids: game.ids, results: game.results });
  const url = `${siteUrl()}?c=${token}`;
  const total = sum(game.results.map((r) => r.points));
  const text = `I travelled ${fmtKm(total * KM_PER_POINT)} on Geolinn. Same seven prompts: can you go further?`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ text, url });
      return;
    } catch {
      /* fall back to the clipboard */
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    toast('Challenge link copied');
  } catch {
    window.prompt('Copy your challenge link:', url);
  }
}

async function startFree(cats) {
  const recent = new Set(store.free.recent);
  const picks = randomPrompts(prompts, cats, PROMPTS_PER_GAME, recent);
  store.free.recent = [...store.free.recent, ...picks.map((p) => p.id)].slice(-160);
  save();
  await ensureAtlas(picks);
  game = { mode: 'free', cats, ids: picks.map((p) => p.id), idx: 0, results: [], guesses: [], timeLeft: ROUND_SECONDS };
  renderPlay();
}

/** Copy the live game fields back into the stored daily record. */
function persist() {
  if (!isDaily(game?.mode)) return;
  Object.assign(game.state, { ids: game.ids, idx: game.idx, results: game.results, guesses: game.guesses, timeLeft: game.timeLeft });
  save();
}

function stopTimer() {
  roundDeadline = null;
  if (timer) cancelAnimationFrame(timer);
  timer = null;
  clearTimeout(countTimer);
  countTimer = null;
}

function stopCountdown() {
  if (countdown) clearInterval(countdown);
  countdown = null;
}

// ------------------------------------------------------------------ home

const THEME_LABEL = { people: 'People', lost: 'Lost lands', places: 'Historic places', battles: 'Battles', wars: 'Wars', events: 'Events' };

const COLUMN_SVG = `
  <svg class="hist-emblem" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M10 16 L32 6 L54 16 Z" />
    <rect x="12" y="17" width="40" height="4" rx="1" />
    <rect x="16" y="23" width="5" height="26" rx="1" /><rect x="26" y="23" width="5" height="26" rx="1" />
    <rect x="35" y="23" width="5" height="26" rx="1" /><rect x="44" y="23" width="5" height="26" rx="1" />
    <rect x="12" y="50" width="40" height="4" rx="1" /><rect x="8" y="55" width="48" height="4" rx="1" />
  </svg>`;

/** A saved or available daily round on the home screen. */
function dailyCardHtml(mode) {
  const d = DAILIES[mode];
  const day = dayNumber();
  const saved = store[mode][day];
  const ids = dailyIds(day, mode);
  const done = saved && saved.idx >= saved.ids.length;
  const inProgress = saved && !done && (saved.idx > 0 || saved.guesses?.length || saved.timeLeft < ROUND_SECONDS);
  const hist = mode === 'hdaily';
  const themed = mode === 'tdaily';
  const theme = themed ? themeDailyLabel(day) : null;
  const stops = ids.map((id) => byId.get(id))
    .map((p) => `<span class="stop">${esc(hist ? THEME_LABEL[historyTheme(p.family)] : CATEGORIES[p.cat].label)}</span>`).join('');
  const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const btn = hist ? 'btn-hist' : 'btn-primary';
  let body;
  if (done) {
    const total = sum(saved.results.map((r) => r.points));
    body = `
      <div class="done-score">${total}<small> / ${saved.ids.length * 100}</small></div>
      <div class="squares" aria-label="Your tiers">${saved.results.map((r) => tierIcon(tierOfResult(r).id, 'tinted')).join('')}</div>
      <div class="daily-actions">
        <button class="btn ${btn}" data-action="${mode}">See your results</button>
        <span class="meta" style="margin:0">Next one in <b data-countdown>${untilMidnight()}</b></span>
      </div>`;
  } else {
    body = `
      <p class="meta">${hist
        ? 'Seven history prompts: famous people, lost lands, historic places, battles, wars and events.'
        : themed ? 'Seven questions on the same theme, thirty seconds each.'
        : 'Seven prompts, thirty seconds each. The same route for every explorer today.'}</p>
      ${themed ? '' : `<div class="route-preview" aria-label="Today's ${hist ? 'themes' : 'categories'}">${stops}</div>`}
      <div class="daily-actions">
        <button class="btn ${btn}" data-action="${mode}">${inProgress ? `Continue: prompt ${saved.idx + 1} of ${saved.ids.length}` : hist ? 'Step back in time' : themed ? 'Play themed daily' : 'Set out'}</button>
        ${(hist || themed) && currentStreak(mode) ? `<span class="meta" style="margin:0">${d.short} streak <b>${currentStreak(mode)}</b></span>` : ''}
      </div>`;
  }
  return `
    <article class="card daily-card ${hist ? 'history-card' : themed ? 'themed-card' : ''}">
      ${hist ? COLUMN_SVG : ''}
      <div class="daily-top">
        <span class="eyebrow">${esc(d.title)} #${d.num(day)}</span>
        <span class="eyebrow">${hist ? 'Every day' : esc(date)}</span>
      </div>
      <h2>${themed ? esc(theme) : done ? `${hist ? 'History expedition' : 'Expedition'} complete` : hist ? 'Into the past' : "Today's expedition"}</h2>
      ${body}
    </article>`;
}

function renderHome() {
  stopTimer();
  stopCountdown();
  game = null;
  const day = dayNumber();
  const streak = currentStreak();
  const chips = ALL_CATS.map((c) => `
    <button type="button" class="chip" data-cat="${c}" aria-pressed="${store.free.cats.includes(c)}">
      <span class="tick" aria-hidden="true"></span>${esc(CATEGORIES[c].label)}
    </button>`).join('');
  const hasHistory = day >= HISTORY_DAILY_FROM && DAILIES.hdaily.pick(day).length;

  app.innerHTML = `
    <section class="screen home">
      <div class="hero">
        <h1>Take the road <em>less travelled.</em></h1>
        <p>Name a place that fits the prompt. The fewer people who would think of it, the more points you score.</p>
      </div>

      ${challengeCardHtml()}
      ${dailyCardHtml('daily')}
      ${hasHistory ? dailyCardHtml('hdaily') : ''}
      ${DAILIES.tdaily.pick(day).length ? dailyCardHtml('tdaily') : ''}

      <div class="section-title"><h2>Free roam</h2><span class="eyebrow">Unlimited</span></div>
      <article class="card free-card">
        <p>Seven random prompts from the topics you pick. Doesn't affect your logbook.</p>
        <div class="chips" role="group" aria-label="Topics">${chips}</div>
        <button class="btn btn-accent" data-action="free" ${store.free.cats.length ? '' : 'disabled'}>Wander off</button>
      </article>

      <div class="home-stats">
        <div class="stat"><b>${streak}</b><span>Streak</span></div>
        <div class="stat"><b>${store.stats.played}</b><span>Expeditions</span></div>
        <div class="stat"><b>${store.stats.best || '–'}</b><span>Best</span></div>
      </div>

      ${accountLineHtml()}

      <p class="footer-note">${fmt(atlasSize())} places, people and events · ${fmt(prompts.length)} prompts · <button class="btn-link" data-action="help">How scoring works</button></p>
    </section>`;
  if (document.querySelector('[data-countdown]')) startCountdown();
}

/** Everything in the atlas once loaded, counted from the files without building it. */
function atlasSize() {
  const rows = (f) => raw[f]?.rows?.length || 0;
  const h = raw.history;
  const known = (raw.countries?.length || 0) + (raw.states?.length || 0) + rows('physical') + rows('cities') + rows('events')
    + (h ? h.people.rows.length + h.states.rows.length + h.sites.rows.length : 0);
  // Before the rest has loaded, the count from the last full build.
  return Math.max(known, 135000);
}

function currentStreak(mode = 'daily') {
  const { streak, lastDay } = store[DAILIES[mode].stats];
  return lastDay >= dayNumber() - 1 ? streak : 0;
}

function untilMidnight() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const s = Math.max(0, Math.floor((next - now) / 1000));
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function startCountdown() {
  stopCountdown();
  const day = dayNumber();
  countdown = setInterval(() => {
    if (dayNumber() !== day) return renderHome();
    for (const el of document.querySelectorAll('[data-countdown]')) el.textContent = untilMidnight();
  }, 1000);
}

// ------------------------------------------------------------------ play

function legsHtml(withCurrent = true) {
  return game.ids.map((id, i) => {
    const r = game.results[i];
    const cls = withCurrent && i === game.idx ? 'leg current' : 'leg';
    return `<span class="${cls}"${r ? ` data-tier="${tierOfResult(r).id}"` : ''}></span>`;
  }).join('');
}

const pointsSoFar = (upto = game.results.length) => sum(game.results.slice(0, upto).map((r) => r.points));

function hudHtml(km, score, label) {
  return `
    <div class="hud" id="hud">
      <div class="hud-km"><b id="hud-km">${fmtKm(km)}</b><span id="hud-region">${esc(regionAt(km).name)}</span></div>
      <div class="hud-mid">
        <span class="eyebrow">${label}</span>
        <div class="legs" aria-hidden="true">${legsHtml()}</div>
      </div>
      <div class="hud-score"><b id="hud-score">${score}</b><span>points</span></div>
    </div>`;
}

/** What the answer box asks for: a place, a person, or an event. */
function placeholderFor(p) {
  const kinds = p.rule.kinds;
  if (kinds.every((k) => k === 'person')) return 'Type a name…';
  if (kinds.every((k) => k === 'battle' || k === 'war' || k === 'event')) return 'Type an answer…';
  if (p.cat === 'history' && kinds.every((k) => k === 'pastcountry')) return 'Type a country or empire…';
  return 'Type a place…';
}

function renderPlay() {
  stopCountdown();
  stopTimer();
  journey = null;
  const p = byId.get(game.ids[game.idx]);
  const label = `${isDaily(game.mode) ? `${DAILIES[game.mode].short} #${dailyNum()}` : game.mode === 'challenge' ? 'Challenge' : 'Free roam'} · ${game.idx + 1} of ${game.ids.length}`;
  const score = pointsSoFar();
  app.innerHTML = `
    <section class="screen play">
      ${hudHtml(score * KM_PER_POINT, score, label)}
      <article class="card prompt-card enter">
        <div class="prompt-meta">
          <span class="cat-tag">${catIcon(p.cat)}${esc(CATEGORIES[p.cat].label)}</span>
          <span class="answer-count">${fmt(p.n)} valid answer${p.n === 1 ? '' : 's'}</span>
        </div>
        <h1 class="prompt-text">${esc(p.text)}</h1>
        ${p.hint ? `<p class="prompt-hint">${esc(p.hint)}</p>` : ''}
        <div id="round">
          <div class="route" id="route" role="timer" aria-label="Time left">
            <div class="route-track"></div>
            <div class="route-fill" id="route-fill"></div>
            <div class="route-pin" id="route-pin"></div>
          </div>
          <div class="timer-row"><span id="timer-label">Time left</span><span class="secs" id="secs">${Math.ceil(game.timeLeft)} s</span></div>
          <form class="guess-form" id="guess-form" autocomplete="off">
            <label class="sr-only" for="guess">Your answer</label>
            <input class="guess-input" id="guess" name="guess" type="text" placeholder="${placeholderFor(p)}"
              autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="60">
            <button class="btn btn-primary" type="submit">Go</button>
          </form>
          <p class="feedback" id="feedback" aria-live="polite"></p>
          <ul class="tried" id="tried" aria-label="Answers that didn't count">${game.guesses.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
          <div class="play-foot">
            <button class="btn-link" type="button" data-action="giveup">Give up on this one</button>
          </div>
        </div>
      </article>
    </section>`;
  const input = $('#guess');
  input.focus({ preventScroll: true });
  $('#guess-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    onGuess(input.value);
  });
  liveRound = true;
  // A fresh prompt gets a few seconds to read it before the clock runs. Answers
  // typed during the count still count.
  if (game.timeLeft >= ROUND_SECONDS - 0.01) runCountdown(() => startTimer(game.timeLeft));
  else startTimer(game.timeLeft);
  // Fetch other players' answers for this and the coming prompts (kept for a minute).
  loadCounts(game.ids.slice(game.idx));
  // Work out every valid answer while the player thinks, so the reveal is instant.
  setTimeout(() => {
    if (game && byId.get(game.ids[game.idx]) === p) groupsFor(p);
  }, 120);
}

function runCountdown(then) {
  let n = 3;
  const label = $('#timer-label');
  const secs = $('#secs');
  const route = $('#route');
  route.classList.add('waiting');
  const step = () => {
    if (!liveRound || !label.isConnected) return;
    if (n === 0) {
      route.classList.remove('waiting');
      label.textContent = 'Time left';
      sfx.countdown(0);
      then();
      return;
    }
    label.textContent = `Clock starts in ${n}`;
    secs.textContent = `${ROUND_SECONDS} s`;
    sfx.countdown(n);
    n -= 1;
    countTimer = setTimeout(step, 800);
  };
  step();
}

function startTimer(seconds) {
  stopTimer();
  const total = ROUND_SECONDS * 1000;
  const end = performance.now() + seconds * 1000;
  roundDeadline = end;
  const route = $('#route');
  const fill = $('#route-fill');
  const pin = $('#route-pin');
  const secs = $('#secs');
  let lastWhole = null;
  const tick = () => {
    const left = Math.max(0, end - performance.now());
    const frac = left / total;
    fill.style.transform = `scaleX(${frac})`;
    pin.style.left = `${frac * 100}%`;
    const whole = Math.ceil(left / 1000);
    if (whole !== lastWhole) {
      if (lastWhole != null && whole <= 5 && whole > 0) sfx.lowTime();
      lastWhole = whole;
      secs.textContent = `${whole} s`;
      route.classList.toggle('low', whole <= 10);
      game.timeLeft = left / 1000;
      persist();
    }
    if (left <= 0) {
      stopTimer();
      endRound(null, 'time');
      return;
    }
    timer = requestAnimationFrame(tick);
  };
  timer = requestAnimationFrame(tick);
}

// Well-known traps, explained when someone falls in.
const WRONG_NOTES = {
  'c-equator': {
    equatorialguinea: 'Despite its name, the Equator misses its land and coastal waters: the line runs between its mainland and the island of Annobón.',
  },
};

function onGuess(raw) {
  const guess = raw.trim();
  const input = $('#guess');
  const feedback = $('#feedback');
  if (!guess || !liveRound) return;
  if (roundDeadline !== null && performance.now() >= roundDeadline) {
    endRound(null, 'time');
    return;
  }
  const p = byId.get(game.ids[game.idx]);
  const k = key(guess);
  if (game.guesses.some((g) => key(g) === k)) {
    feedback.textContent = 'You already tried that one.';
    feedback.className = 'feedback bad';
    input.select();
    return;
  }
  const m = matchGuess(atlas, ruleFor(p), guess);
  if (m.status === 'correct') {
    endRound(m, 'answer', guess);
    return;
  }
  if (m.status === 'empty') return;
  if (m.status === 'wrong' || m.status === 'unknown') submitRejected(p, guess);
  game.guesses.push(guess);
  persist();
  let msg;
  if (m.status === 'wrong') {
    const desc = describe(atlas, m.e);
    const name = m.e.name;
    if (m.e.kind === 'territory') msg = `${name} is a territory, not an independent country.`;
    else if (m.via === 'fuzzy') msg = `Read as ${name}, ${withArticle(desc)}. It doesn't fit this one.`;
    else msg = `${name} is ${withArticle(desc)}. That doesn't fit.`;
    const note = WRONG_NOTES[p.id]?.[m.e.k];
    if (note) msg += ` ${note}`;
  } else if (m.status === 'excluded') {
    msg = `Geolinn leaves out massacres, genocides, famines and attacks on civilians, so “${guess}” isn't an answer here.`;
  } else {
    msg = `“${guess}” isn't in the atlas. Check the spelling, or it may be too small.`;
  }
  feedback.textContent = msg;
  feedback.className = 'feedback bad';
  $('#tried').insertAdjacentHTML('beforeend', `<li>${esc(guess)}</li>`);
  input.classList.remove('shake');
  void input.offsetWidth;
  input.classList.add('shake');
  sfx.wrong();
  input.value = '';
}

function endRound(m, how, typed = '') {
  if (!liveRound) return;
  liveRound = false;
  stopTimer();
  const p = byId.get(game.ids[game.idx]);
  const rule = ruleFor(p);
  // Scored against everyone who answered before you; then your answer joins the count.
  const groups = liveGroups(p);
  let result;
  if (m) {
    const s = scoreAnswer(atlas, rule, m.e, groups);
    result = {
      id: p.id, answer: m.e.name, typed, via: m.via, desc: describe(atlas, m.e),
      points: s.points, tier: s.tier, beaten: s.beaten, share: s.share, guesses: game.guesses.length,
      players: s.players, said: s.said,
    };
    submitAnswer(p.id, m.e.k);
    stampAnswer(m.e, p, s.tier);
  } else {
    result = { id: p.id, answer: null, how, points: 0, tier: 'lost', share: 0, guesses: game.guesses.length };
  }
  // The last few rejected guesses, so a report can name the one that should have counted.
  if (game.guesses.length) result.tried = game.guesses.slice(-5);
  game.results.push(result);
  game.idx += 1;
  game.guesses = [];
  game.timeLeft = ROUND_SECONDS;
  if (isDaily(game.mode) && game.idx >= game.ids.length) recordDaily();
  persist();
  renderReveal(result, p, groups);
}

// -------------------------------------------------------------- passport

const bestStreak = () => Math.max(...Object.values(DAILIES).map((d) => store[d.stats].maxStreak || 0));

function stampAnswer(e, p, tier) {
  const pp = store.passport;
  stamp(pp, e, { cat: p.cat, tier, day: dayNumber() });
  const fresh = newBadges(pp, passportSummary(pp, { bestStreak: bestStreak() }), dayNumber());
  save();
  if (fresh.length) {
    setTimeout(() => toast(`New badge in your passport: ${fresh.map((b) => b.name).join(', ')}`), 900);
  }
}

/** Stamp the answers of a saved daily that was played before the passport existed. */
function backfillGame(mode, day) {
  const pp = store.passport;
  const tag = `${mode}:${day}`;
  if (pp.done[tag]) return true;
  const results = store[mode][day]?.results || [];
  const list = results.map((r) => byId.get(r.id)).filter(Boolean);
  if (![...filesFor(list)].every((f) => atlasParts.has(f))) return false;
  for (const r of results) {
    const p = byId.get(r.id);
    if (!p || !r.answer) continue;
    const groups = answerGroups(atlas, ruleFor(p));
    const g = groups.get(key(r.answer)) || [...groups.values()].find((x) => x.name === r.answer);
    if (g) stamp(pp, g.e, { cat: p.cat, tier: r.tier, day });
  }
  pp.done[tag] = 1;
  newBadges(pp, passportSummary(pp, { bestStreak: bestStreak() }), dayNumber());
  save();
  return true;
}

/** Backfill every saved daily whose data is already downloaded. */
function backfillAll() {
  const pending = [];
  for (const mode of Object.keys(DAILIES)) {
    for (const day of Object.keys(store[mode])) if (!store.passport.done[`${mode}:${day}`]) pending.push([mode, Number(day)]);
  }
  if (!pending.length) return;
  const need = new Set();
  for (const [mode, day] of pending) {
    for (const f of filesFor((store[mode][day]?.results || []).map((r) => byId.get(r.id)))) need.add(f);
  }
  const ready = [...need].filter((f) => raw[f] && !atlasParts.has(f));
  // Rebuilding the atlas mid-round would pull the rug out from under the game.
  if (ready.length && !liveRound) buildFrom(new Set([...atlasParts, ...ready]));
  for (const [mode, day] of pending) backfillGame(mode, day);
}

function openPassport() {
  backfillAll();
  const pp = store.passport;
  const s = passportSummary(pp, { bestStreak: bestStreak() });
  newBadges(pp, s, dayNumber());
  save();
  const lonLat = (a2) => {
    const c = atlas?.countryBy2.get(a2);
    return c && c.lon != null ? [c.lon, c.lat] : null;
  };
  const countries = atlas?.byKind?.get?.('country')?.length || 197;
  const draw = () => {
    $('#passport-body').innerHTML = passportHtml(pp, s, { mapHtml: reachedMapHtml(s.reached, lonLat), totals: { countries } });
  };
  draw();
  if (!worldReady()) loadWorld(worldUrl()).then(() => $('#dlg-passport').open && draw()).catch(() => {});
  if (!$('#dlg-passport').open) $('#dlg-passport').showModal();
}

function recordDaily() {
  const s = store[DAILIES[game.mode].stats];
  if (s.scores[game.day] != null) return;
  const total = sum(game.results.map((r) => r.points));
  s.scores[game.day] = total;
  s.at = { ...s.at, [game.day]: Date.now() };
  s.played += 1;
  s.streak = s.lastDay === game.day - 1 ? s.streak + 1 : 1;
  s.maxStreak = Math.max(s.maxStreak, s.streak);
  s.lastDay = game.day;
  s.best = Math.max(s.best, total);
  save();
  postScore(game.mode, game.day, total).catch(() => {});
  scheduleSync(1500);
}

function estPill(players) {
  return players
    ? `<span class="est" title="Real answers, blended with an estimate until more people play">${plural(players, 'player')} so far</span>`
    : '<span class="est" title="Nobody else has answered this prompt yet, so rarity comes from how well known each place is">Estimated</span>';
}

function rarityNote(players) {
  return players
    ? `rarity from ${plural(players, 'player')}' answers, blended with an estimate`
    : 'no one else has answered yet, so rarity is estimated';
}

function rarerLine(result) {
  if (result.beaten == null) return `${shareLine(result.share)}.`;
  if (result.beaten < 0.02) return 'The single most common answer.';
  return `Rarer than <b>${Math.min(99, Math.floor(result.beaten * 100))}%</b> of answers.`;
}

const worldUrl = () => new URL(`../data/world.json?v=${DATA_VERSION}`, import.meta.url);

/** The map and timeline under a result: your answer, the common ones, the treasure. */
function fillWhere(result, p, groups, sm, tier) {
  const ent = (name) => {
    if (!name) return null;
    const g = groups.get(key(name));
    if (g) return g.e;
    for (const x of groups.values()) if (x.name === name) return x.e;
    return null;
  };
  const mineE = ent(result.answer);
  const opts = {
    mine: mineE ? { e: mineE, name: result.answer } : null,
    common: sm.top.filter((t) => !t.mine).slice(0, 5).map((t) => ({ e: ent(t.name), name: t.name })),
    treasure: p.rule.gem ? { e: ent(p.rule.gem), name: p.rule.gem } : null,
    color: `var(--${tier.color})`,
  };
  const el = $('#where');
  const draw = () => {
    if (!el.isConnected) return;
    el.innerHTML = mapHtml(opts) + timelineHtml(opts);
    el.hidden = !el.innerHTML.trim();
  };
  draw();
  if (!worldReady()) loadWorld(worldUrl()).then(draw).catch(() => {});
}

function renderReveal(result, p, groups) {
  const tier = tierOfResult(result);
  const sm = summarize(atlas, ruleFor(p), groups, result.answer ? key(result.answer) : null);
  const last = game.idx >= game.ids.length;
  const topShare = sm.top[0]?.share || 1;
  const pct = (share) => (share >= 0.01 ? `${Math.round(share * 100)}%` : '<1%');
  let bars = sm.top.map((t) => `
    <li class="${t.mine ? 'mine' : ''}" style="--w:${Math.max(6, (t.share / topShare) * 100).toFixed(1)}%">
      <span>${esc(t.name)}</span><span>${pct(t.share)}</span>
    </li>`).join('');
  if (result.answer && !sm.top.some((t) => t.mine)) {
    bars += `
    <li class="gap" aria-hidden="true"><span>⋯</span></li>
    <li class="mine" style="--w:${Math.max(3, (result.share / topShare) * 100).toFixed(1)}%">
      <span>${esc(result.answer)} <small>(you)</small></span><span>${pct(result.share)}</span>
    </li>`;
  }
  const treasureKey = p.rule.gem ? key(p.rule.gem) : null;
  const gems = sm.gems.length
    ? sm.gems.map((g) => (key(g) === treasureKey ? `<li class="is-treasure">${tierIcon('gem', 'tinted')}${esc(g)}</li>` : `<li>${esc(g)}</li>`)).join('')
    : '<li>Nothing rarer to show</li>';
  const treasure = !p.rule.gem ? ''
    : tier.id === 'gem'
      ? `<p class="share treasure-note">${tierIcon('gem', 'tinted')} You found the buried treasure. That's a 150-point bonus.</p>`
      : `<p class="share treasure-note">${tierIcon('gem', 'tinted')} X marked the spot at <b>${esc(p.rule.gem)}</b>. Every prompt hides one answer worth 150 points.</p>`;
  let text;
  if (result.answer) {
    const typedNote = result.typed && key(result.typed) !== key(result.answer) ? ` · you wrote “${esc(result.typed)}”` : '';
    text = `
      <h3>${esc(result.answer)}</h3>
      <p class="desc">${esc(cap(result.desc))}${typedNote}</p>
      <p class="share">${rarerLine(result)} ${estPill(result.players)}</p>
      ${result.players ? `<p class="share said">${result.said
        ? `${plural(result.said, 'other player')} said ${esc(result.answer)} too.`
        : `Nobody else has said ${esc(result.answer)} yet.`}</p>` : ''}
      ${tier.id === 'trap' ? `<p class="share trap-note">${tierIcon('trap', 'tinted')} A famous “hidden gem”: lots of players reach for this one, so it scores as a tourist trap.</p>` : ''}`;
  } else {
    text = `
      <h3>No answer</h3>
      <p class="desc">${result.how === 'time' ? 'Time ran out before an answer counted.' : 'You gave up on this one.'}</p>
      <p class="share">Here's where other explorers went.</p>`;
  }
  const startScore = pointsSoFar(game.results.length - 1);
  const startKm = startScore * KM_PER_POINT;
  $('#round').innerHTML = `
    <div class="reveal">
      <div class="journey" id="journey" data-tier="${tier.id}" aria-hidden="true"></div>
      <p class="sr-only" aria-live="polite" id="sr-result"></p>
      <div class="reveal-body" id="reveal-body" hidden>
        <div class="result-head">
          <div class="result-text">${text}${treasure}</div>
          <button class="btn btn-primary" data-action="next">${last ? 'See your results' : 'Onward'} →</button>
        </div>
        <div class="where" id="where"></div>
        <div class="columns">
          <div><h4>Most common answers</h4><ol class="bars">${bars}</ol></div>
          <div><h4>Rare finds</h4><ul class="gems">${gems}</ul></div>
        </div>
        <p class="reveal-note"><button type="button" class="btn-link" data-action="answers" data-i="${game.results.length - 1}">See all ${fmt(sm.count)} answer${sm.count === 1 ? '' : 's'} and their ratings</button> · ${rarityNote(groups.players || 0)} · <button type="button" class="btn-link" data-action="report" data-i="${game.results.length - 1}">Report a problem</button></p>
      </div>
    </div>`;
  fillWhere(result, p, groups, sm, tier);
  const stage = $('#journey');
  // Close the on-screen keyboard and bring the map into view.
  document.activeElement?.blur?.();
  setTimeout(() => stage.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' }), 60);
  const region = $('#hud-region');
  const kmEl = $('#hud-km');
  const run = playJourney(stage, {
    startKm,
    tier,
    answer: result.answer,
    seed: hash(result.id + (result.answer || '')),
    reduced: reducedMotion(),
    onKm: (km) => {
      if (kmEl) kmEl.textContent = fmtKm(Math.round(km / 10) * 10);
    },
    onRegion: (r) => {
      if (region) {
        region.textContent = r.name;
        region.classList.remove('pop');
        void region.offsetWidth;
        region.classList.add('pop');
      }
    },
  });
  journey = run;
  stage.addEventListener('click', () => run.skip());
  run.done.then(() => {
    if (journey !== run) return;
    journey = null;
    const body = $('#reveal-body');
    if (!body) return;
    body.hidden = false;
    $('#sr-result').textContent = `${tier.name}. ${tier.points} points.`;
    const legs = document.querySelector('.legs');
    if (legs) legs.innerHTML = legsHtml(false);
    const scoreEl = $('#hud-score');
    if (scoreEl) countUp(scoreEl, startScore + result.points, startScore);
    revealAt = performance.now();
    $('[data-action="next"]').focus({ preventScroll: true });
  });
}

function countUp(el, target, from = 0, dur = 650) {
  if (reducedMotion()) {
    el.textContent = fmt(target);
    return;
  }
  const start = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - start) / dur);
    el.textContent = fmt(Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3))));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function next() {
  if (journey) {
    journey.skip();
    return;
  }
  if (performance.now() - revealAt < 250) return; // a held Enter key shouldn't skip the reveal
  if (game.idx >= game.ids.length) renderSummary(true);
  else renderPlay();
  window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
}

// --------------------------------------------------------------- summary

function shareText() {
  const total = sum(game.results.map((r) => r.points));
  const km = total * KM_PER_POINT;
  const route = game.results.map((r) => r.points).join(' · ');
  const gems = game.results.filter((r) => tierOfResult(r).id === 'gem').length;
  const title = isDaily(game.mode) ? `${DAILIES[game.mode].share} #${dailyNum()}` : game.mode === 'challenge' ? 'Geolinn challenge' : 'Geolinn free roam';
  const theme = game.mode === 'tdaily' ? ` · ${themeDailyLabel(game.day)}` : '';
  const found = gems ? `\nFound ${gems === 1 ? 'the buried treasure' : `${gems} buried treasures`}` : '';
  return `${title}${theme}: ${total} pts, ${fmtKm(km)}\nRoute: ${route}${found}\nReached ${regionAt(km).name}\n${siteUrl()}`;
}

const MAX_KM = 7000;

function routeMapHtml(results) {
  const total = sum(results.map((r) => r.points));
  const bands = REGIONS.slice(0, -1).map((r, i) => {
    const next = REGIONS[i + 1];
    return `<span style="left:${(r.km / MAX_KM) * 100}%;width:${((next.km - r.km) / MAX_KM) * 100}%;background:${r.ground}"></span>`;
  }).join('');
  let acc = 0;
  const stops = results.map((r, i) => {
    acc += r.points * KM_PER_POINT;
    return `<i class="stop" data-tier="${tierOfResult(r).id}" style="left:${(acc / MAX_KM) * 100}%;--d:${i}"></i>`;
  }).join('');
  const pct = Math.min(100, ((total * KM_PER_POINT) / MAX_KM) * 100);
  return `
    <div class="route-map" style="--p:${pct.toFixed(2)}%">
      <div class="bands" aria-hidden="true">${bands}</div>
      <div class="walked"></div>
      ${stops}
      <div class="you"><span>You · ${fmtKm(total * KM_PER_POINT)}</span></div>
    </div>
    <div class="route-ends"><span>Home</span><span>Edge of the world · 7,000 km</span></div>`;
}

function logChartHtml(results) {
  const cols = results.map((r, i) => {
    const t = tierOfResult(r);
    return `
      <button type="button" class="lol" data-tier="${t.id}" data-action="answers" data-i="${i}" style="--h:${Math.max(2, Math.min(100, r.points))}%;--d:${i}" aria-label="Prompt ${i + 1}: ${esc(t.name)}, ${r.points} points. See every answer.">
        <span class="stem"><span class="head" title="${esc(t.name)}">${tierIcon(t.id, 'tinted')}</span></span>
        <span class="n">${i + 1}</span>
      </button>`;
  }).join('');
  const grid = [100, 75, 50, 25].map((v) => `<span style="bottom:${v}%"><b>${v}</b></span>`).join('');
  return `<div class="lolli"><div class="grid" aria-hidden="true">${grid}</div>${cols}</div>`;
}

function renderSummary(fromPlay = false) {
  stopTimer();
  journey = null;
  const total = sum(game.results.map((r) => r.points));
  const km = total * KM_PER_POINT;
  const max = game.ids.length * 100;
  const rank = rankFor(total);
  const rows = game.results.map((r, i) => {
    const p = byId.get(r.id);
    const tier = tierOfResult(r);
    return `
      <li data-tier="${tier.id}">
        <button type="button" class="log-row" data-action="answers" data-i="${i}" aria-label="${esc(`${p?.text || ''}: ${r.answer || 'no answer'}, ${tier.name}, ${r.points} points. See every answer.`)}">
          <span class="dot" aria-hidden="true">${tierIcon(tier.id, 'tinted')}</span>
          <div>
            <div class="q">${esc(p?.text || '')}</div>
            <div class="a ${r.answer ? '' : 'none'}">${r.answer ? esc(r.answer) : r.how === 'time' ? 'Out of time' : 'Gave up'} <span class="tier-name">${esc(tier.name)}</span></div>
          </div>
          <span class="pts">${r.points}</span>
          <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </button>
      </li>`;
  }).join('');
  const ranks = RANKS.map((r) => `
    <li class="${r === rank ? 'mine' : ''}"><span class="min">${r.min}+</span><b>${esc(r.name)}</b><span class="note">${esc(r.note)}</span></li>`).join('');
  const daily = isDaily(game.mode);
  const animate = fromPlay && !reducedMotion();
  // A finished challenge leaves the home screen.
  if (game.challenge && store.challenge && game.challenge.ids.join() === store.challenge.ids.join()) {
    store.challenge = null;
    save();
  }
  // Offer the next unfinished daily, keeping the original two first.
  const today = dayNumber();
  const other = daily && Object.keys(DAILIES).find((mode) => {
    if (mode === game.mode) return false;
    const ids = DAILIES[mode].pick(today);
    return ids.length && !(store[mode][today]?.idx >= ids.length);
  });
  app.innerHTML = `
    <section class="screen summary ${animate ? 'tallying' : ''}">
      <div class="tally-cover" aria-hidden="true"><span class="spin-compass"></span>Tallying your expedition…</div>
      <article class="card summary-head">
        <span class="eyebrow">${daily ? `${DAILIES[game.mode].title} #${dailyNum()}` : game.mode === 'challenge' ? 'Challenge' : 'Free roam'}</span>
        ${game.mode === 'tdaily' ? `<h2 class="summary-theme">${esc(themeDailyLabel(game.day))}</h2>` : ''}
        <div class="total"><span id="total">${animate ? 0 : total}</span><small> / ${max}</small></div>
        <div class="sum-km"><b id="sum-km">${animate ? '0 km' : fmtKm(km)}</b> travelled · reached <b>${esc(regionAt(km).name)}</b></div>
        <div class="rank">${esc(rank.name)}</div>
        <p class="rank-note">${esc(rank.note)}</p>
        <div class="squares" aria-label="Your tiers">${game.results.map((r) => `<span>${tierIcon(tierOfResult(r).id, 'tinted')}</span>`).join('')}</div>
        <div class="summary-actions">
          <button class="btn btn-primary" data-action="share">Share result</button>
          <button type="button" class="btn btn-ghost" id="share-image" disabled>Share image</button>
          <button class="btn btn-ghost" data-action="challenge-link">${game.challenge ? 'Challenge back' : 'Challenge a friend'}</button>
          ${!daily
            ? '<button class="btn btn-accent" data-action="again">Play again</button>'
            : other
              ? `<button class="btn btn-ghost" data-action="${other}">${DAILIES[other].label}</button>`
              : '<button class="btn btn-ghost" data-action="free">Free roam</button>'}
        </div>
        <button class="btn-link" data-action="home" style="margin-top:10px">Back to the start</button>
      </article>
      ${vsCardHtml()}
      ${boardCardHtml()}
      <article class="card route-card">
        <h3>Today's route</h3>
        ${routeMapHtml(game.results)}
        <h3>Expedition log <small>higher = rarer</small></h3>
        ${logChartHtml(game.results)}
      </article>
      <article class="card log-card">
        <div class="log-head"><h3>Your answers</h3><span>Tap one to see every possible answer and its rating</span></div>
        <ol class="log">${rows}</ol>
      </article>
      <article class="card ranks-card"><h3>Ranks</h3><ul class="ranks">${ranks}</ul></article>
      ${daily ? `<p class="next-up">Next ${game.mode === 'daily' ? '' : DAILIES[game.mode].board + ' '}expedition in <b data-countdown>${untilMidnight()}</b></p>` : ''}
    </section>`;
  if (daily) startCountdown();
  loadBoard();
  $('[data-action="share"]').focus({ preventScroll: true });
  prepareShareImage(km);
  if (!animate) return;
  const screen = $('.summary');
  setTimeout(() => {
    if (!screen.isConnected) return;
    screen.classList.remove('tallying');
    screen.classList.add('tallied');
    countUp($('#total'), total, 0, 1400);
    const kmEl = $('#sum-km');
    const start = performance.now();
    const tick = (t) => {
      if (!kmEl.isConnected) return;
      const k = Math.min(1, (t - start) / 1400);
      kmEl.textContent = fmtKm(Math.round((km * (1 - Math.pow(1 - k, 3))) / 10) * 10);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    game.results.forEach((r, i) => setTimeout(() => screen.isConnected && sfx.tally(i), 250 + i * 140));
    setTimeout(() => {
      if (!screen.isConnected) return;
      if (total >= 400) {
        sfx.fanfare();
        if (total >= 500) confetti(total >= 580 ? 90 : 50);
      }
    }, 1450);
  }, 950);
}

async function share() {
  const text = shareText();
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ text });
      return;
    } catch {
      /* fall back to the clipboard */
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied to clipboard');
  } catch {
    window.prompt('Copy your result:', text);
  }
}

function prepareShareImage(km) {
  const button = $('#share-image');
  const daily = isDaily(game.mode);
  const mode = game.mode === 'tdaily' ? DAILIES.tdaily.title + ' · ' + themeDailyLabel(game.day) : daily ? DAILIES[game.mode].title
    : game.mode === 'challenge' ? 'Challenge' : 'Free roam';
  const day = daily ? dailyNum() : dayNumber();
  const tiers = game.results.map(tierOfResult);
  // Draw before the click so browsers can share the file on the user gesture.
  makeShareImage({ mode, day, distance: fmtKm(km), tiers }).then((file) => {
    button.disabled = false;
    button.addEventListener('click', async () => {
      if (await shareResultFile(file)) toast('Result image downloaded');
    });
  }, () => {
    button.disabled = false;
    button.addEventListener('click', () => toast("Couldn't create the result image"));
  });
}

// ---------------------------------------------------------- every answer
// A dialog listing every valid answer to one prompt, most common first, with
// the tier and points each would score. Big prompts have tens of thousands of
// answers, so rows are drawn a page at a time as the list scrolls.

const ALL_PAGE = 150;
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
let allView = null;
let allSeq = 0;
let allObserver = null;
let allSearchTimer = null;

function oddsLabel(share) {
  if (share >= 0.0095) return `${Math.round(share * 100)}%`;
  if (share >= 0.001) return `${(share * 100).toFixed(1)}%`;
  if (share < 0.00001) return '<1 in 100K';
  return `1 in ${compact.format(Math.round(1 / share))}`;
}

function allRowHtml(k, first = false) {
  const v = allView;
  const r = v.items[k];
  const prev = v.items[k - 1];
  let html = '';
  // A tier heading where the tier changes, and a repeat of it at the top of a
  // window that starts mid-tier (removed again if more rows are added above).
  const starts = !prev || prev.natural !== r.natural;
  if (v.sections && (starts || first)) {
    const n = TIER_BY_ID[r.natural];
    html += `<li class="all-sec${starts ? '' : ' cont'}" data-tier="${n.id}">${tierIcon(n.id, 'tinted')}${esc(n.name)}<small>${n.points} pts</small></li>`;
  }
  const t = TIER_BY_ID[r.tier];
  const d = describe(atlas, r.e);
  const sub = [d !== v.usualDesc ? esc(d) : '', r.n ? `said by ${fmt(r.n)}` : ''].filter(Boolean).join(' · ');
  const desc = sub ? `<small>${sub}</small>` : '';
  const mine = r.i === v.mineIdx;
  html += `
    <li class="all-row${mine ? ' mine' : ''}${t.id === 'gem' ? ' is-treasure' : ''}" data-tier="${t.id}" data-i="${r.i}">
      <span class="rk">${fmt(r.i + 1)}</span>
      <span class="nm"><b>${esc(r.name)}</b>${mine ? '<em class="you-tag">you</em>' : ''}${desc}</span>
      <span class="sh">${oddsLabel(r.share)}</span>
      <span class="rt" title="${esc(t.name)}"><span class="sr-only">${esc(t.name)}, </span><span class="em" aria-hidden="true">${tierIcon(t.id, 'tinted')}</span><b>${t.points}</b></span>
    </li>`;
  return html;
}

function allRowsHtml(from, to) {
  let html = '';
  for (let k = from; k < to; k++) html += allRowHtml(k, k === from && k === allView.start);
  return html;
}

function allTopHtml() {
  const n = Math.min(ALL_PAGE, allView.start);
  return `<li class="all-more top"><button type="button" class="btn-link" data-all-more="up">Show ${fmt(n)} more common answer${n === 1 ? '' : 's'}</button></li>`;
}

function allBottomHtml() {
  const left = allView.items.length - allView.end;
  return `<li class="all-more bottom" id="all-sentinel"><button type="button" class="btn-link" data-all-more="down">Show more (${fmt(left)} left)</button></li>`;
}

function allObserve() {
  allObserver?.disconnect();
  const sentinel = $('#all-sentinel');
  if (!sentinel || !('IntersectionObserver' in window)) return;
  allObserver = new IntersectionObserver((entries) => {
    if (entries.some((en) => en.isIntersecting)) allMore('down');
  }, { root: $('#all-scroll'), rootMargin: '600px 0px' });
  allObserver.observe(sentinel);
}

function allPaint() {
  const v = allView;
  const list = $('#all-list');
  if (!v.items.length) {
    list.innerHTML = `<li class="all-empty">${v.query
      ? `No answer matches “${esc(v.queryRaw)}”${v.tier ? ` in ${esc(TIER_BY_ID[v.tier].name)}` : ''}. If it's a real place, it may not fit this prompt or may be missing from the atlas.`
      : 'No answers in this tier.'}</li>`;
    allObserver?.disconnect();
    return;
  }
  list.innerHTML = (v.start > 0 ? allTopHtml() : '') + allRowsHtml(v.start, v.end) + (v.end < v.items.length ? allBottomHtml() : '');
  allObserve();
}

function allMore(dir) {
  const v = allView;
  if (!v) return;
  const list = $('#all-list');
  if (dir === 'down') {
    if (v.end >= v.items.length) return;
    const from = v.end;
    v.end = Math.min(v.items.length, v.end + ALL_PAGE);
    $('#all-sentinel')?.remove();
    list.insertAdjacentHTML('beforeend', allRowsHtml(from, v.end) + (v.end < v.items.length ? allBottomHtml() : ''));
    allObserve();
  } else {
    if (v.start <= 0) return;
    const scroller = $('#all-scroll');
    const before = scroller.scrollHeight;
    const to = v.start;
    v.start = Math.max(0, v.start - ALL_PAGE);
    list.querySelector('.all-more.top')?.remove();
    list.querySelector('.all-sec.cont')?.remove();
    list.insertAdjacentHTML('afterbegin', (v.start > 0 ? allTopHtml() : '') + allRowsHtml(v.start, to));
    scroller.scrollTop += scroller.scrollHeight - before;
  }
}

function allApplyFilter() {
  const v = allView;
  const q = v.query;
  if (q && !v.searchReady) {
    for (const r of v.rows) r.sk = [r.name, ...(r.e.aliases || [])].map(key).join('|');
    v.searchReady = true;
  }
  v.items = v.rows.filter((r) => (!v.tier || r.tier === v.tier) && (!q || r.sk.includes(q)));
  v.sections = !v.tier && !q;
  v.start = 0;
  v.end = Math.min(v.items.length, ALL_PAGE);
  for (const b of document.querySelectorAll('[data-all-tier]')) b.setAttribute('aria-pressed', String(b.dataset.allTier === v.tier));
  allPaint();
  $('#all-scroll').scrollTop = 0;
}

function allJumpToMine() {
  const v = allView;
  if (!v || v.mineIdx < 0) return;
  v.tier = '';
  v.query = '';
  v.queryRaw = '';
  const search = $('#all-search');
  if (search) search.value = '';
  for (const b of document.querySelectorAll('[data-all-tier]')) b.setAttribute('aria-pressed', String(b.dataset.allTier === ''));
  v.items = v.rows;
  v.sections = true;
  v.start = Math.max(0, v.mineIdx - 12);
  v.end = Math.min(v.items.length, v.mineIdx + ALL_PAGE);
  allPaint();
  const row = $('#all-list .all-row.mine');
  if (!row) return;
  // Scroll only the list (scrollIntoView would also shift the dialog itself).
  const scroller = $('#all-scroll');
  const box = scroller.getBoundingClientRect();
  const at = row.getBoundingClientRect();
  scroller.scrollTop += at.top - box.top - (scroller.clientHeight - at.height) / 2;
  row.classList.remove('flash');
  void row.offsetWidth;
  row.classList.add('flash');
}

async function openAllAnswers(result) {
  const p = byId.get(result?.id);
  if (!p) return;
  const seq = ++allSeq;
  const dlg = $('#dlg-all');
  allView = null;
  allObserver?.disconnect();
  $('#all-title').textContent = p.text;
  $('#all-count').textContent = 'Every answer';
  $('#all-tools').innerHTML = '';
  $('#all-list').innerHTML = '<li class="all-empty all-loading">Charting every answer…</li>';
  if (!dlg.open) dlg.showModal();
  await Promise.all([nextFrame(), loadCounts([p.id], { maxAge: 15000, timeout: 2500 })]);
  if (seq !== allSeq || !dlg.open) return;

  const groups = liveGroups(p);
  const players = groups.players || 0;
  const rows = rateAnswers(atlas, ruleFor(p), groups);
  rows.forEach((r, i) => (r.i = i));
  const mineKey = result.answer ? key(result.answer) : null;
  const mineIdx = mineKey ? rows.findIndex((r) => (r.e.k ?? key(r.name)) === mineKey) : -1;
  // Show "city in France" under a name, except where most answers would say the same thing.
  const tally = new Map();
  for (const r of rows.slice(0, 200)) {
    const d = describe(atlas, r.e);
    tally.set(d, (tally.get(d) || 0) + 1);
  }
  const [usualDesc, usualCount] = [...tally].sort((a, b) => b[1] - a[1])[0] || [null, 0];
  const counts = {};
  for (const r of rows) counts[r.tier] = (counts[r.tier] || 0) + 1;
  allView = {
    rows, items: rows, mineIdx, usualDesc: usualCount >= Math.min(rows.length, 200) / 2 ? usualDesc : null, sections: true,
    tier: '', query: '', queryRaw: '', searchReady: false, start: 0, end: Math.min(rows.length, ALL_PAGE),
    p, result,
  };

  const mine = rows[mineIdx];
  // Your score is locked in when you answer; the list shows how answers rate now.
  const mt = mine ? tierOfResult(result) : TIER_BY_ID.lost;
  const nowTier = mine && mine.tier !== mt.id ? TIER_BY_ID[mine.tier] : null;
  const you = mine
    ? `<div class="all-you" data-tier="${mt.id}">
        <span class="dot" aria-hidden="true">${tierIcon(mt.id, 'tinted')}</span>
        <div><span class="lbl">You said</span> <b>${esc(mine.name)}</b><br><span class="tier-name">${esc(mt.name)} · ${mt.points} pts</span> <span class="pos">#${fmt(mineIdx + 1)} of ${fmt(rows.length)}</span>${nowTier ? `<span class="now">Now rated ${tierIcon(nowTier.id, 'tinted')} ${esc(nowTier.name)} (${nowTier.points}) as more people play</span>` : ''}</div>
        <button type="button" class="btn btn-ghost btn-sm" data-all-jump>Show me</button>
      </div>`
    : `<div class="all-you" data-tier="lost"><span class="dot" aria-hidden="true">${tierIcon(mt.id, 'tinted')}</span><div>${result.how === 'time' ? 'Time ran out on this one.' : 'You gave up on this one.'} <span class="lbl">Here's where you could have gone.</span></div></div>`;
  const chips = TIERS.filter((t) => t.points > 0 && counts[t.id]).map((t) => `
    <button type="button" class="tchip" data-tier="${t.id}" data-all-tier="${t.id}" aria-pressed="false" title="${esc(t.name)}">
      ${tierIcon(t.id, 'tinted')}<span class="sr-only">${esc(t.name)}: </span><b>${t.points} pts</b><small>· ${fmt(counts[t.id])}</small>
    </button>`).join('');
  $('#all-count').textContent = `${plural(rows.length, 'valid answer')} · ${players ? `${plural(players, 'player')} so far` : 'estimated'}`;
  $('#all-tools').innerHTML = `
    ${you}
    <div class="all-filters" role="group" aria-label="Show one tier">
      <button type="button" class="tchip all" data-all-tier="" aria-pressed="true">All <small>· ${fmt(rows.length)}</small></button>${chips}
    </div>
    ${rows.length > 12 ? `<input type="search" class="all-search" id="all-search" placeholder="${p.cat === 'history' ? 'Find an answer…' : 'Find a place…'}" aria-label="${p.cat === 'history' ? 'Find an answer' : 'Find a place'} in the list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">` : ''}
    <p class="all-report"><button type="button" class="btn-link" data-action="report-all">Spot a mistake in this list? Report it</button></p>
    <div class="all-cols" aria-hidden="true"><span>#</span><span>Answer</span><span>Players</span><span>Points</span></div>`;
  allPaint();
  $('#all-scroll').scrollTop = 0;
}

// Clicks and typing inside the "every answer" dialog.
$('#dlg-all').addEventListener('click', (ev) => {
  if (!allView) return;
  const more = ev.target.closest('[data-all-more]');
  if (more) return allMore(more.dataset.allMore);
  if (ev.target.closest('[data-all-jump]')) return allJumpToMine();
  const chip = ev.target.closest('[data-all-tier]');
  if (chip) {
    const t = chip.dataset.allTier;
    allView.tier = allView.tier === t ? '' : t;
    allApplyFilter();
  }
});
$('#dlg-all').addEventListener('input', (ev) => {
  if (!allView || ev.target.id !== 'all-search') return;
  clearTimeout(allSearchTimer);
  allSearchTimer = setTimeout(() => {
    if (!allView) return;
    allView.queryRaw = ev.target.value.trim();
    allView.query = key(allView.queryRaw);
    allApplyFilter();
  }, 140);
});
$('#dlg-all').addEventListener('close', () => {
  allSeq++;
  allView = null;
  allObserver?.disconnect();
  clearTimeout(allSearchTimer);
  $('#all-list').innerHTML = '';
});

// --------------------------------------------------------------- dialogs

function openHelp() {
  const legend = $('#tier-legend');
  if (!legend.children.length) {
    const order = ['gem', 'uncharted', 'remote', 'scenic', 'trod', 'trap', 'path', 'lost'];
    legend.innerHTML = order.map((id) => TIERS.find((t) => t.id === id)).map((t) => `
      <li data-tier="${t.id}"><span class="sw">${tierIcon(t.id, 'tinted')}</span><span><b>${t.name}</b> <span class="range">${t.points} pts · ${fmtKm(t.points * KM_PER_POINT)}</span><br><span class="note">${t.note}</span></span></li>`).join('');
  }
  $('#dlg-help').showModal();
}

let statsMode = 'daily';

function openStats(mode = statsMode) {
  statsMode = mode;
  const s = store[DAILIES[mode].stats];
  const scores = Object.entries(s.scores).map(([d, v]) => [Number(d), v]);
  const avg = scores.length ? Math.round(sum(scores.map(([, v]) => v)) / scores.length) : 0;
  const buckets = [[0, 199], [200, 299], [300, 399], [400, 499], [500, 599], [600, Infinity]];
  const counts = buckets.map(([a, b]) => scores.filter(([, v]) => v >= a && v <= b).length);
  const maxCount = Math.max(1, ...counts);
  const today = s.scores[dayNumber()];
  const hist = buckets.map(([a, b], i) => `
    <div class="row ${today != null && today >= a && today <= b ? 'today' : ''}">
      <span>${b === Infinity ? `${a}+` : `${a}–${b}`}</span>
      <div><div class="bar" style="width:${(counts[i] / maxCount) * 100}%"></div></div>
      <span>${counts[i]}</span>
    </div>`).join('');
  const tabs = Object.entries(DAILIES)
    .filter(([m]) => m !== 'tdaily' || dayNumber() >= THEME_DAILY_FROM)
    .map(([m, d]) => `
    <button type="button" class="seg ${m === mode ? 'on' : ''}" data-action="stats-mode" data-mode="${m}" aria-pressed="${m === mode}">${d.label}</button>`).join('');
  $('#stats-body').innerHTML = `
    <div class="segmented" role="group" aria-label="Which daily">${tabs}</div>
    <div class="stats-grid">
      <div class="stat"><b>${s.played}</b><span>Played</span></div>
      <div class="stat"><b>${s.played ? avg : '–'}</b><span>Average</span></div>
      <div class="stat"><b>${currentStreak(mode)}</b><span>Streak</span></div>
      <div class="stat"><b>${s.maxStreak}</b><span>Longest</span></div>
    </div>
    <h3>${mode === 'daily' ? 'Daily' : DAILIES[mode].label} scores</h3>
    ${s.played ? `<div class="histogram">${hist}</div>` : `<p class="small">Finish a ${mode === 'daily' ? 'daily expedition' : DAILIES[mode].label} to start this logbook.</p>`}
    <p class="small" style="margin-top:16px">${signedInEmail()
    ? 'Your logbook is saved to your account and follows you to every device you sign in on.'
    : 'Your logbook is stored in this browser only. <button type="button" class="btn-link" data-action="account">Sign in</button> to keep it on every device.'}</p>`;
  if (!$('#dlg-stats').open) $('#dlg-stats').showModal();
}

function syncSoundButton() {
  const btn = $('[data-action="sound"]');
  if (!btn) return;
  const on = store.sound !== false;
  btn.setAttribute('aria-pressed', String(on));
  btn.setAttribute('aria-label', on ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on');
  btn.classList.toggle('muted', !on);
}

function toggleSound() {
  store.sound = store.sound === false;
  save();
  setSoundEnabled(store.sound);
  if (store.sound) {
    unlockAudio();
    sfx.countdown(0);
  }
  syncSoundButton();
  toast(store.sound ? 'Sound on' : 'Sound off');
}

function toggleTheme() {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  store.theme = root.dataset.theme;
  save();
}

// ------------------------------------------------------- account and sync

// Signed in, progress is merged with the account's copy (js/sync-merge.js) when
// the game opens, when a daily ends, a few seconds after other changes, and
// when the tab is hidden or shown again. Never during a round: the game in
// play must not change under the player.


const roundInProgress = () => liveRound || !!(game && isDaily(game.mode) && game.idx < game.ids.length);

function syncedPart() {
  const out = {};
  for (const k of SYNCED) out[k] = store[k];
  return out;
}

function scheduleSync(ms = SYNC_DELAY) {
  if (!signedInEmail()) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => syncNow(), ms);
}

/** Sync now (or join the sync already running). Resolves true when the account is up to date. */
function syncNow() {
  if (!syncing) syncing = runSync().finally(() => { syncing = null; });
  return syncing;
}

function applyMerged(state, folded) {
  const before = stableJson(syncedPart());
  for (const k of SYNCED) store[k] = state[k];
  store.passport = normalizePassport(store.passport);
  store.syncFolded = folded;
  setBoardId(store.boardId);
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    /* private mode */
  }
  return before !== stableJson(syncedPart());
}

async function runSync() {
  if (!signedInEmail()) return false;
  clearTimeout(syncTimer);
  if (roundInProgress()) {
    scheduleSync(SYNC_DELAY);
    return false;
  }
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const cloud = await loadProgress();
      if (!signedInEmail()) return false;
      if (roundInProgress()) {
        scheduleSync(SYNC_DELAY);
        return false;
      }
      const { state, folded } = mergeProgress({ ...syncedPart(), syncFolded: store.syncFolded }, cloud?.state || null, deviceId());
      const changed = applyMerged(state, folded);
      if (changed) afterSyncChange();
      if (cloud && stableJson(cloud.state) === stableJson(state)) return syncDone();
      const version = await saveProgress(state, cloud?.version || 0);
      if (version != null) return syncDone();
      // Another device saved first: load its copy and merge again.
    }
    throw new Error('busy');
  } catch (err) {
    syncInfo.error = err;
    if (!signedInEmail()) {
      // The account was signed out or deleted elsewhere.
      store.boardId = null;
      setBoardId(null);
    }
    refreshAccountDialog();
    if (signedInEmail()) scheduleSync(60000);
    return false;
  }
}

function syncDone() {
  syncInfo.at = Date.now();
  syncInfo.error = null;
  refreshAccountDialog();
  return true;
}

/** Progress arrived from another device: refresh what's on screen. */
function afterSyncChange() {
  flushScores();
  if (!game && document.querySelector('.screen.home')) renderHome();
  if ($('#dlg-stats').open) openStats();
  if ($('#dlg-passport').open) openPassport();
}

/** Signed out: this device starts fresh. The progress stays in the account. */
function clearSyncedProgress() {
  const base = defaultStore();
  for (const k of SYNCED) store[k] = base[k];
  store.syncFolded = {};
  setBoardId(null);
  save();
}

document.addEventListener('visibilitychange', () => {
  if (signedInEmail()) syncNow();
});

if (signedInEmail()) setBoardId(store.boardId);

// The account dialog: email, then code, then signed in.
let acct = { view: 'email', email: '', error: '', busy: false, resendAt: 0 };

function accountLineHtml() {
  const email = signedInEmail();
  return email
    ? `<p class="account-line"><span>Progress saved to your account</span> <button type="button" class="btn-link" data-action="account">Account</button></p>`
    : `<p class="account-line"><span>Play on more than one device?</span> <button type="button" class="btn-link" data-action="account">Keep your progress everywhere</button></p>`;
}

const PRIVACY_NOTE = `
  <details class="account-privacy">
    <summary>What we keep, and why</summary>
    <p>We keep your email address so we can send you sign-in codes. We keep your game progress: daily results and streaks, your passport stamps and badges, and your made-up explorer name. That's all.</p>
    <p>We don't ask for your name, we never show your email to other players, and we don't use it for anything else. Leaderboards only ever show your made-up explorer name. Your progress is stored with Supabase, the service that runs Geolinn's database, and sign-in emails are sent through Resend.</p>
    <p>You can delete your account and everything saved in it at any time with <b>Delete my data</b>. If you're a student, check with a parent, guardian or teacher before you sign in.</p>
  </details>`;

function agoText(ms) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  return m < 60 ? `${plural(m, 'minute')} ago` : `${plural(Math.round(m / 60), 'hour')} ago`;
}

function accountHtml() {
  const email = signedInEmail();
  const err = acct.error ? `<p class="report-error" role="alert">${esc(acct.error)}</p>` : '<p class="report-error" role="alert"></p>';
  if (email && acct.view === 'delete') {
    return `
      <p class="lede">Delete your account?</p>
      <p>This deletes your account and the progress saved in it, on every device. It can't be undone.</p>
      <p class="small">Progress on this device stays in this browser, as it was before you signed in.</p>
      ${err}
      <div class="report-actions">
        <button type="button" class="btn btn-danger" data-action="account-delete-confirm" ${acct.busy ? 'disabled' : ''}>${acct.busy ? 'Deleting…' : 'Delete my data'}</button>
        <button type="button" class="btn btn-ghost" data-action="account-cancel">Keep my account</button>
      </div>`;
  }
  if (email && acct.view === 'signout') {
    return `
      <p class="lede">Your latest progress isn't saved yet</p>
      <p>Geolinn couldn't reach your account just now. If you sign out, anything you played since it last saved won't be in your account.</p>
      ${err}
      <div class="report-actions">
        <button type="button" class="btn btn-primary" data-action="account-signout">Try again</button>
        <button type="button" class="btn btn-ghost" data-action="account-signout-anyway">Sign out anyway</button>
      </div>`;
  }
  if (email) {
    const status = syncing ? 'Saving…'
      : syncInfo.error ? "Couldn't reach your account. It will try again."
        : syncInfo.at ? `Saved ${agoText(syncInfo.at)}` : 'Not saved yet on this visit';
    return `
      <p class="account-who"><span class="eyebrow">Signed in as</span> <b>${esc(email)}</b></p>
      <p>Your passport, streaks and daily results are saved to your account. Sign in with the same email on another device and they follow you there.</p>
      <p class="account-status" aria-live="polite">${esc(status)}</p>
      <div class="report-actions">
        <button type="button" class="btn btn-ghost" data-action="account-sync" ${syncing ? 'disabled' : ''}>Save now</button>
        <button type="button" class="btn btn-ghost" data-action="account-signout">Sign out</button>
      </div>
      <p class="small">Signing out removes your progress from this device. It stays in your account for next time.</p>
      <p><button type="button" class="btn-link account-delete" data-action="account-delete">Delete my data</button></p>
      ${PRIVACY_NOTE}`;
  }
  if (acct.view === 'code') {
    const wait = Math.max(0, Math.ceil((acct.resendAt - Date.now()) / 1000));
    return `
      <p>We sent a 6-digit code to <b>${esc(acct.email)}</b>. It can take a minute to arrive, so check your spam folder too.</p>
      <label class="report-field">
        <span>Sign-in code</span>
        <input type="text" id="account-code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="10" spellcheck="false" required>
      </label>
      ${err}
      <div class="report-actions">
        <button type="submit" class="btn btn-primary" ${acct.busy ? 'disabled' : ''}>${acct.busy ? 'Checking…' : 'Sign in'}</button>
        <button type="button" class="btn btn-ghost" data-action="account-back">Use another email</button>
      </div>
      <p class="small"><button type="button" class="btn-link" data-action="account-resend" ${wait ? 'disabled' : ''}>${wait ? `Send a new code in ${wait}s` : 'Send a new code'}</button></p>`;
  }
  return `
    <p>Sign in with your email to keep your passport, streaks and daily results on every device you play on. You don't need an account to play.</p>
    <label class="report-field">
      <span>Email</span>
      <input type="email" id="account-email" name="email" autocomplete="email" maxlength="254" spellcheck="false" value="${esc(acct.email)}" required>
    </label>
    ${err}
    <div class="report-actions">
      <button type="submit" class="btn btn-primary" ${acct.busy ? 'disabled' : ''}>${acct.busy ? 'Sending…' : 'Email me a code'}</button>
    </div>
    <p class="small">We'll email you a 6-digit code. No password needed. Progress already on this device is added to your account.</p>
    ${PRIVACY_NOTE}`;
}

let resendTick = null;
function showAccount(patch = {}) {
  acct = { ...acct, ...patch };
  const body = $('#account-body');
  const hadFocus = document.activeElement?.id;
  const keepOpen = body.querySelector('details[open]');
  body.innerHTML = accountHtml();
  if (keepOpen) body.querySelector('details')?.setAttribute('open', '');
  clearInterval(resendTick);
  if (!signedInEmail() && acct.view === 'code' && acct.resendAt > Date.now()) {
    resendTick = setInterval(() => {
      const btn = body.querySelector('[data-action="account-resend"]');
      const wait = Math.ceil((acct.resendAt - Date.now()) / 1000);
      if (!btn || !$('#dlg-account').open) return clearInterval(resendTick);
      btn.disabled = wait > 0;
      btn.textContent = wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code';
      if (wait <= 0) clearInterval(resendTick);
    }, 1000);
  }
  const focus = hadFocus && body.querySelector(`#${hadFocus}`);
  if (focus) focus.focus();
}

function refreshAccountDialog() {
  if ($('#dlg-account').open && !acct.busy) showAccount();
}

function openAccount() {
  if (signedInEmail()) acct.view = 'in';
  else if (acct.view !== 'code') acct.view = 'email';
  acct.error = '';
  acct.busy = false;
  showAccount();
  if (!$('#dlg-account').open) $('#dlg-account').showModal();
  if (!signedInEmail()) $(acct.view === 'code' ? '#account-code' : '#account-email')?.focus();
}

function codeError(err) {
  if (err.message === 'offline') return "Couldn't reach Geolinn. Check your connection and try again.";
  if (err.status === 429) return 'Too many tries. Wait a minute, then try again.';
  return null;
}

async function requestCode(email) {
  acct.email = email;
  showAccount({ busy: true, error: '' });
  try {
    await sendCode(email);
    showAccount({ view: 'code', busy: false, error: '', resendAt: Date.now() + 60000 });
    $('#account-code')?.focus();
  } catch (err) {
    showAccount({ busy: false, error: codeError(err) || "Couldn't send a code to that address. Check it and try again." });
  }
}

$('#account-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (acct.busy || signedInEmail()) return;
  if (acct.view === 'code') {
    const code = ($('#account-code')?.value || '').replace(/\s+/g, '');
    if (!/^\d{6,10}$/.test(code)) {
      showAccount({ error: 'Type the 6-digit code from the email.' });
      $('#account-code')?.focus();
      return;
    }
    showAccount({ busy: true, error: '' });
    try {
      await verifyCode(acct.email, code);
      acct = { view: 'in', email: '', error: '', busy: false, resendAt: 0 };
      showAccount();
      toast('Signed in. Your progress is saved to your account.');
      await syncNow();
      if (!game) renderHome();
    } catch (err) {
      showAccount({ busy: false, error: codeError(err) || "That code didn't work. Check it, or send a new one." });
      $('#account-code')?.focus();
    }
    return;
  }
  const email = ($('#account-email')?.value || '').trim();
  if (!validEmail(email)) {
    showAccount({ email, error: 'Type your email address, for example name@example.com.' });
    $('#account-email')?.focus();
    return;
  }
  requestCode(email);
});

async function accountSync() {
  showAccount();
  const p = syncNow();
  showAccount();
  await p;
  showAccount();
}

async function accountSignOut(anyway) {
  if (!anyway) {
    showAccount({ busy: true });
    const ok = await syncNow();
    acct.busy = false;
    if (!ok && signedInEmail()) {
      showAccount({ view: 'signout', error: '' });
      return;
    }
  }
  clearTimeout(syncTimer);
  await signOut();
  clearSyncedProgress();
  syncInfo.at = 0;
  syncInfo.error = null;
  acct = { view: 'email', email: '', error: '', busy: false, resendAt: 0 };
  $('#dlg-account').close();
  renderHome();
  toast('Signed out. Your progress is safe in your account.');
}

async function accountDelete() {
  showAccount({ busy: true, error: '' });
  try {
    await deleteAccount();
    clearTimeout(syncTimer);
    store.boardId = null;
    store.syncFolded = {};
    setBoardId(null);
    save();
    acct = { view: 'email', email: '', error: '', busy: false, resendAt: 0 };
    $('#dlg-account').close();
    if (!game) renderHome();
    toast('Your account and its saved progress are deleted.');
  } catch (err) {
    showAccount({ busy: false, error: err.message === 'offline' ? "Couldn't reach Geolinn. Check your connection and try again." : "Couldn't delete your data just now. Try again in a moment." });
  }
}

// ---------------------------------------------------------------- events

document.addEventListener('click', (ev) => {
  const chip = ev.target.closest('[data-cat]');
  if (chip) {
    const cat = chip.dataset.cat;
    const on = chip.getAttribute('aria-pressed') !== 'true';
    chip.setAttribute('aria-pressed', String(on));
    store.free.cats = ALL_CATS.filter((c) => (c === cat ? on : store.free.cats.includes(c)));
    save();
    const btn = $('[data-action="free"]');
    if (btn) btn.disabled = !store.free.cats.length;
    return;
  }
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  if (!atlas && !['help', 'stats', 'theme', 'sound', 'passport'].includes(action) && !action.startsWith('account')) return;
  switch (action) {
    case 'home':
      persist();
      renderHome();
      break;
    case 'daily':
      startDaily().catch(loadFailed);
      break;
    case 'hdaily':
    case 'tdaily':
      startDaily(action).catch(loadFailed);
      break;
    case 'challenge':
      startChallenge().catch(loadFailed);
      break;
    case 'challenge-dismiss':
      store.challenge = null;
      save();
      renderHome();
      break;
    case 'challenge-link':
      if (game) shareChallenge();
      break;
    case 'report': {
      const r = game?.results[Number(el.dataset.i)];
      if (r) openReport({ p: byId.get(r.id), result: r, from: 'result screen' });
      break;
    }
    case 'report-all':
      if (allView) openReport({ p: allView.p, result: allView.result, from: `every-answer list${allView.queryRaw ? `, searching "${allView.queryRaw}"` : ''}` });
      break;
    case 'report-close':
      $('#dlg-report').close();
      break;
    case 'rename':
      rename();
      break;
    case 'free':
      if (store.free.cats.length) startFree(store.free.cats).catch(loadFailed);
      else renderHome();
      break;
    case 'again':
      startFree(game?.cats || store.free.cats).catch(loadFailed);
      break;
    case 'giveup':
      if (liveRound) endRound(null, 'gaveup');
      break;
    case 'sound':
      toggleSound();
      break;
    case 'next':
      next();
      break;
    case 'share':
      share();
      break;
    case 'help':
      openHelp();
      break;
    case 'passport':
      openPassport();
      break;
    case 'stats':
      openStats();
      break;
    case 'stats-mode':
      openStats(el.dataset.mode);
      break;
    case 'answers':
      if (game?.results[Number(el.dataset.i)]) openAllAnswers(game.results[Number(el.dataset.i)]);
      break;
    case 'theme':
      toggleTheme();
      break;
    case 'account':
      openAccount();
      break;
    case 'account-back':
      showAccount({ view: 'email', error: '' });
      break;
    case 'account-resend':
      requestCode(acct.email);
      break;
    case 'account-sync':
      accountSync();
      break;
    case 'account-signout':
      accountSignOut(false);
      break;
    case 'account-signout-anyway':
      accountSignOut(true);
      break;
    case 'account-delete':
      showAccount({ view: 'delete', error: '' });
      break;
    case 'account-delete-confirm':
      accountDelete();
      break;
    case 'account-cancel':
      showAccount({ view: 'in', error: '' });
      break;
    default:
  }
});

// Audio may only start after a tap or key press.
document.addEventListener('pointerdown', unlockAudio, { capture: true });
document.addEventListener('keydown', (ev) => {
  unlockAudio();
  // Enter, Space or Escape skips ahead while an answer is travelling.
  if (journey && !ev.repeat && ['Enter', ' ', 'Escape'].includes(ev.key) && !ev.target.closest?.('dialog')) {
    ev.preventDefault();
    journey.skip();
  }
}, { capture: true });

// Light-dismiss for dialogs: clicking the backdrop closes them.
// --------------------------------------------------------- leaderboards

function explorerName() {
  if (!validName(store.name)) {
    store.name = randomName();
    save();
  }
  return store.name;
}

const boards = new Map(); // 'daily:3' -> the last board fetched
const posting = new Map(); // 'daily:3' -> the request in flight

/** Put a finished daily's score on its board (once), and return the board. */
function postScore(mode, day, score) {
  const id = `${DAILIES[mode].board}:${day}`;
  if (!posting.has(id)) posting.set(id, postScoreNow(mode, day, score, id).finally(() => posting.delete(id)));
  return posting.get(id);
}

async function postScoreNow(mode, day, score, id) {
  const boardMode = DAILIES[mode].board;
  const checked = store.boardSent[id] || mode === 'tdaily' ? await fetchBoard(boardMode, day) : null;
  if (mode === 'tdaily' && !checked?.themed_ready) return checked;
  const board = store.boardSent[id] ? checked : await submitScore(boardMode, day, score, explorerName());
  store.boardSent[id] = true;
  for (const k of Object.keys(store.boardSent)) if (Number(k.split(':')[1]) < dayNumber() - 3) delete store.boardSent[k];
  save();
  boards.set(id, board);
  return board;
}

/** Scores from today or yesterday that never reached the board (offline at the time). */
function flushScores() {
  const today = dayNumber();
  for (const mode of Object.keys(DAILIES)) {
    const scores = store[DAILIES[mode].stats].scores;
    for (const day of [today - 1, today]) {
      if (scores[day] != null && !store.boardSent[`${DAILIES[mode].board}:${day}`]) postScore(mode, day, scores[day]).catch(() => {});
    }
  }
}

function boardCardHtml() {
  if (!isDaily(game.mode) || game.idx < game.ids.length) return '';
  return `<article class="card board-card" id="board-card" aria-live="polite">${boardBodyHtml(null)}</article>`;
}

function boardBodyHtml(board, failed = false) {
  const head = (extra = '') => `<div class="board-head"><h3>Today's ${game?.mode === 'daily' ? '' : DAILIES[game.mode].board + ' '}leaderboard</h3>${extra}</div>`;
  if (failed) {
    return `${head()}<p class="board-note">The leaderboard couldn't load. Your score is saved and will be added when you're back online.</p>`;
  }
  if (!board) return `${head()}<p class="board-note"><span class="spin-compass small" aria-hidden="true"></span>Finding your place among today's explorers…</p>`;
  if (game.mode === 'tdaily' && !board.themed_ready) {
    return `${head()}<p class="board-note">Themed leaderboards are being set up. Your score is saved on this device.</p>`;
  }
  const { players, top, mine } = board;
  const others = players - 1;
  const pct = mine && others > 0 ? Math.floor((mine.beaten / others) * 100) : null;
  const line = !mine
    ? 'Your score is on its way to the board.'
    : others <= 0
      ? "You're the first explorer on today's board. Check back later to see who follows."
      : mine.rank === 1
        ? `You're <b>top of the board</b>, ahead of ${plural(others, 'other explorer')}.`
        : mine.beaten === 0
          ? `You're <b>#${fmt(mine.rank)}</b> of ${fmt(players)} today. Plenty of road left tomorrow.`
          : `You beat <b>${Math.max(1, pct)}%</b> of explorers today. You're <b>#${fmt(mine.rank)}</b> of ${fmt(players)}.`;
  const row = (r, rank) => `
    <li class="${r.me ? 'me' : ''}"><span class="rk">${rank}</span><span class="nm">${esc(r.name)}${r.me ? ' <small>(you)</small>' : ''}</span><b>${r.score}</b></li>`;
  let rank = 0;
  let prev = null;
  const rows = top.map((r, i) => {
    if (r.score !== prev) rank = i + 1;
    prev = r.score;
    return row(r, rank);
  }).join('');
  const meRow = mine && !top.some((r) => r.me) ? `<li class="gap" aria-hidden="true">⋯</li>${row({ name: explorerName(), score: mine.score, me: true }, mine.rank)}` : '';
  return `
    ${head(`<span class="eyebrow">${plural(players, 'explorer')}</span>`)}
    <p class="board-beat">${line}</p>
    <ol class="board-list">${rows}${meRow}</ol>
    <p class="board-name">You're on the board as <b>${esc(explorerName())}</b>. <button type="button" class="btn-link" data-action="rename">New name</button></p>`;
}

async function loadBoard() {
  const g = game;
  const el = () => (game === g ? $('#board-card') : null);
  if (!el()) return;
  try {
    const board = await postScore(g.mode, g.day, sum(g.results.map((r) => r.points)));
    if (el()) el().innerHTML = boardBodyHtml(board);
  } catch {
    if (el()) el().innerHTML = boardBodyHtml(null, true);
  }
}

async function rename() {
  const old = explorerName();
  let name = randomName();
  while (name === old) name = randomName();
  try {
    await renameExplorer(name);
    store.name = name;
    save();
    if (game && $('#board-card')) {
      const board = await fetchBoard(DAILIES[game.mode].board, game.day);
      $('#board-card').innerHTML = boardBodyHtml(board);
    }
    toast(`You're now ${name}`);
  } catch {
    toast("Couldn't change your name just now. Try again in a moment.");
  }
}

// ------------------------------------------------------------- reports

let reportCtx = null;

function openReport({ p, result = null, from }) {
  reportCtx = { p, result, from };
  const form = $('#report-form');
  form.reset();
  $('#report-prompt').innerHTML = p ? `<span class="eyebrow">Prompt</span> ${esc(p.text)}` : '';
  // A rejected guess on a round with no answer is the likeliest complaint.
  const tried = result?.tried?.at(-1);
  if (result && !result.answer && tried) {
    form.querySelector('input[value="right-rejected"]').checked = true;
    $('#report-answer').value = tried;
  } else {
    $('#report-answer').value = result?.answer || tried || '';
  }
  $('#report-error').textContent = '';
  const send = $('#report-send');
  send.disabled = false;
  send.textContent = 'Send report';
  $('#dlg-report').showModal();
}

function reportContext() {
  const { result: r, from } = reportCtx;
  const where = game ? (isDaily(game.mode) ? `${DAILIES[game.mode].short} #${dailyNum()}` : game.mode === 'challenge' ? 'challenge' : 'free roam') : null;
  const scored = r ? (r.answer ? `scored ${r.answer} as ${tierOfResult(r).name} (${r.points} pts)` : r.how === 'time' ? 'ran out of time' : 'gave up') : null;
  const tried = r?.tried?.length ? `rejected: ${r.tried.join(', ')}` : null;
  return [from, where, scored, tried].filter(Boolean).join(' · ');
}

$('#report-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (!reportCtx) return;
  const form = ev.currentTarget;
  const reason = new FormData(form).get('reason');
  const error = $('#report-error');
  if (!reason) {
    error.textContent = "Pick what's wrong first.";
    form.querySelector('input[name="reason"]').focus();
    return;
  }
  const send = $('#report-send');
  send.disabled = true;
  send.textContent = 'Sending…';
  error.textContent = '';
  const { p } = reportCtx;
  try {
    const ok = await sendReport({
      prompt: p?.id, promptText: p?.text, answer: $('#report-answer').value.trim(),
      reason, note: $('#report-note').value.trim(), context: reportContext(),
    });
    if (!ok) {
      error.textContent = "You've sent a lot of reports this hour. Please try again later.";
      send.disabled = false;
      send.textContent = 'Send report';
      return;
    }
    $('#dlg-report').close();
    toast('Thanks. Your report is on its way.');
  } catch {
    error.textContent = "Couldn't send it. Check your connection and try again.";
    send.disabled = false;
    send.textContent = 'Send report';
  }
});

for (const dlg of document.querySelectorAll('dialog')) {
  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.close();
  });
}

// ------------------------------------------------------------------ boot

function loadFailed(err) {
  console.error(err);
  app.innerHTML = `
    <section class="screen">
      <article class="card error-box">
        <h2>The map wouldn't unfold</h2>
        <p>Geolinn couldn't load its atlas. Check your connection and try again.</p>
        <p class="small" style="color:var(--ink-faint)">${esc(err.message)}</p>
        <button class="btn btn-primary" data-action="home">Try again</button>
      </article>
    </section>`;
}

(async function boot() {
  setSoundEnabled(store.sound !== false);
  syncSoundButton();
  try {
    await loadData();
    readChallengeLink();
    $('#screen-loading')?.removeAttribute('aria-busy');
    renderHome();
    prefetchRest();
    flushScores();
    if (signedInEmail()) syncNow();
    if (!store.stats.played && !Object.keys(store.daily).length && !localStorage.getItem('geolinn:seen-help')) {
      try {
        localStorage.setItem('geolinn:seen-help', '1');
      } catch {
        /* ignore */
      }
      openHelp();
    }
  } catch (err) {
    loadFailed(err);
    app.querySelector('[data-action="home"]')?.setAttribute('onclick', 'location.reload()');
  }
})();
