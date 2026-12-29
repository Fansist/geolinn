// Geolinn: the browser game. Screens: home, play (prompt + reveal), summary.

import {
  startAtlas, atlasPart, groupSteps, answerKeySteps, compileRule, isNameOf, matchGuess, describe, answerGroups, scoreAnswer, summarize, rateAnswers, blendGroups,
  dailyPrompts, historyDailyPrompts, historyDayNumber, historyTheme, HISTORY_DAILY_FROM, freeRoamPick, markSeen, dayNumber, CATEGORIES, PROMPTS_PER_GAME,
  themeDailyPrompts, themeDailyLabel, themeDayNumber, THEME_DAILY_FROM, CONTINENTS, spellsEnglish, SUMMIT_FROM,
  OUTLINE_FROM, outlineDailyCodes, matchOutline, wayTo, specialWeekFor, LAUNCH, withAccepted, matchLoosely, typedAnswer, weightOf, kindsOfRule,
} from './engine.js';
import { MAX_TAPS, empireRounds, empireDailyIds, empireDayNumber, randomEmpires, stateKey, matchEmpire, wayToEmpire, roundFile } from './empires.js';
import { lookUp, moreApplies, warmUp } from './more.js';
import { rowCount } from './columns.js';
import { addCard, cardsHtml, specialEmblem, specialLabel } from './specials.js';
import { key, hash, editDistance } from './text.js';
import { fileUrl, everyFile, build } from './files.js';
import { TIERS, TIER_BY_ID, tierOfResult, rankFor, RANKS, regionAt, REGIONS, KM_PER_POINT, fmtKm } from './tiers.js';
import { tierIcon } from './art.js';
import { sfx, unlockAudio, setSoundEnabled } from './sound.js';
import { loadCounts, countsFor, submitAnswer, submitRejected, sendReport, submitScore, fetchBoard, deviceId, swapDevice, setBoardId, memberId, myUsername, claimUsername,
  myGroups, createGroup, joinGroup, leaveGroup, groupBoard, acceptedFor, claimAnswer, claimDetails, reviewClaim,
  groupWeek, publishProfile, viewProfile, unpublishProfile } from './crowd.js';
import { nameProblem, usernameProblem, tidyName, NICK_MAX, GROUP_NAME_MAX, cleanGroupCode, showGroupCode } from './nickname.js';
import { newCode, cleanCode, savedCode, rememberCode, loadProgress, saveProgress, setAside, takeGuest } from './sync.js';
import { mergeProgress, ownTally, stableJson } from './sync-merge.js';
import { randomName, validName } from './names.js';
import { namesThatFit } from './local-names.js';
import { loadWorld, worldReady, loadShapes, shapesReady, worldData, mapHtml, timelineHtml, reachedMapHtml, outlineHtml, outlineShape, locatorHtml, zoomLocator, watermarkHtml, statePoint } from './where.js';
import { project, viewBox } from './geo.js';
import { emptyPassport, normalizePassport, stamp, summarize as passportSummary, newBadges, passportHtml, recordPerf } from './passport.js';
import { initI18n, LANGS, lang, setLang, locale, fmtNum, ltr, t, isRtl } from './i18n.js';

const tr = t; // for functions where `t` names something else
import { encodeChallenge, decodeChallenge } from './challenge.js';
import { streakState, FREEZE_EVERY, FREEZE_MAX } from './streaks.js';
import { EXPLORER_RANKS, lifetimeKm, explorerRank, rankInsignia } from './ranks.js';

const STORE_KEY = 'geolinn:v1';
const FLASH_KEY = 'geolinn:flash'; // a message to show once the page has started again
const ROUND_SECONDS = 30;
// A map question gets 10 seconds more, for zooming in on small countries.
const MAP_EXTRA = 10;
const isMapPrompt = (p) => p?.cat === 'map';
const onMap = (p) => isMapPrompt(p) || !!p?.find; // answered by tapping a map
const roundTotal = (p) => ROUND_SECONDS + (onMap(p) ? MAP_EXTRA : 0);
const ALL_CATS = Object.keys(CATEGORIES).filter((c) => c !== 'outline' && c !== 'empire');

const CAT_ICONS = {
  countries: '<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>',
  cities: '<path d="M3 21h18M5 21V10l5-3v14M10 21V4l9 4v13M13.5 9.5h2M13.5 13h2M13.5 16.5h2"/>',
  us: '<path d="m12 3.5 2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.4l-5.1 2.8L8 13.5l-4.3-4 5.8-.7z"/>',
  nature: '<path d="m2.5 20 6.5-12 4 7 3-4.5 5.5 9.5z"/>',
  empire: '<path d="M4.2 17.5 3 7.5l5 4 4-6.5 4 6.5 5-4-1.2 10zM4.5 20.5h15"/>',
  history: '<path d="M3.5 20.5h17M5 17.5h14M6.5 17.5v-7M10.2 17.5v-7M13.8 17.5v-7M17.5 17.5v-7M4 10.5h16L12 4.5z"/>',
  map: '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20"/>',
  picture: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="m3.5 16 5-5 4 4 3-3 5 5"/><circle cx="15.5" cy="9.5" r="1.5"/>',
  outline: '<path d="M7 4.5 12 3l5.5 2.5 2 5.5-1.5 6-6 4-5.5-2.5L4 13z"/>',
};

// Free roam's hot streak (switched off on the home screen's Free roam card).
const HOT_MIN = 75; // Remote or rarer
const HOT_RUN = 3;
const HOT_BONUS = 25;
const hotOn = () => store.free.hot !== false;
const FLAME_SVG = '<svg class="flame" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c1 3.2 4.8 5.6 4.8 10.3a4.8 4.8 0 0 1-9.6 0c0-2.3 1-3.8 2.3-5 .2 1.8 1 2.9 2 3.3-.3-3.2.2-6 .5-8.6z"/><path d="M12 21c-1.6 0-2.6-1.2-2.6-2.7 0-1.6 1.3-2.4 2.6-4 1.3 1.6 2.6 2.4 2.6 4 0 1.5-1 2.7-2.6 2.7z" class="core"/></svg>';
const SUMMIT_SVG = '<svg class="summit-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m2.5 20 7-12.5 3.6 6.2 2.4-3.7 6 10z"/><path d="M9.5 7.5V2.8l4 1.6-4 1.6"/></svg>';

/**
 * The faint map behind a question that names a place: its country (a US state's
 * prompt gets the US with a ring on the state), the country it borders, or its
 * continent. Never for picture, outline or map questions, or lists of countries,
 * where a map would give answers away.
 */
function markFor(p) {
  if (!worldReady() || !atlas || p.show || isSpeed(p) || isMapPrompt(p)) return '';
  const w = p.rule.where || {};
  if (w.in || w.subregion) return '';
  if (typeof w.country === 'string') return watermarkHtml([w.country], w.state ? statePoint(w.state) : null);
  if (typeof w.borders === 'string') {
    const c = [...atlas.countryBy2.values()].find((e) => e.a3 === w.borders);
    return c ? watermarkHtml([c.a2]) : '';
  }
  if (typeof w.continent === 'string' && !w.language) {
    return watermarkHtml([...atlas.countryBy2.values()].filter((e) => e.conts?.includes(w.continent)).map((e) => e.a2));
  }
  return '';
}

/** A weekday theme's emblem: the icon of the topic most of its questions come from. */
function themeEmblem(list) {
  const count = new Map();
  for (const p of list) count.set(p.cat, (count.get(p.cat) || 0) + 1);
  const [cat] = [...count].sort((a, b) => b[1] - a[1])[0] || [];
  return cat ? catIcon(cat).replace('<svg ', '<svg class="theme-emblem" ') : '';
}

// The place map beside an outline is this many times as wide as high (.pic-place in the styles).
const PLACE_RATIO = 1.2;

/** An outline to name, and beside it where in the world that is. A wide shape gets more of the width. */
function placedHtml(shape, place, box, caption, cls = '') {
  if (!place || !box) return `<figure class="pic pic-outline${cls}">${shape}</figure>`;
  const wide = Math.min(1.5, Math.max(1, (0.85 * (box[2] - box[0])) / (box[3] - box[1])));
  return `<figure class="pic pic-outline pic-placed${cls}" style="--wide: ${wide.toFixed(2)}fr">${shape}<div class="pic-place">${place}<small>${esc(t(caption))}</small></div></figure>`;
}

/** Once it is named, the outline stands alone again: the answer has a bigger map. */
function dropPlace() {
  $('.pic-place')?.remove();
  $('.pic-placed')?.classList.remove('pic-placed');
}

/** A picture question's flag or outline, which stands in for the country's name. */
function pictureHtml(p, small = false) {
  const flag = p?.show?.flag;
  const outline = p?.show?.outline;
  if (flag) return `<figure class="pic pic-flag${small ? ' small' : ''}"><img src="${fileUrl(`img/flags/${flag.toLowerCase()}.svg`)}" alt="${esc(t('A country’s flag'))}" width="120" height="90" decoding="async"></figure>`;
  if (outline && !small && isSpeed(p)) return placedHtml(outlineHtml(outline), locatorHtml(outline, { ratio: PLACE_RATIO }), outlineShape(outline)?.box, 'Where it is');
  if (outline) return `<figure class="pic pic-outline${small ? ' small' : ''}">${outlineHtml(outline, small)}</figure>`;
  if (p?.shape && !small && past) return placedHtml(past.pastOutlineHtml(p), past.pastLocatorHtml(p, { ratio: PLACE_RATIO }), past.pastShape(p)?.box, 'Where it was', ' pic-past');
  if (p?.shape) return `<figure class="pic pic-outline pic-past${small ? ' small' : ''}">${past?.pastOutlineHtml(p, small) || ''}</figure>`;
  if (p?.find && small) return `<figure class="pic small pic-find">${FIND_SVG}</figure>`;
  return '';
}
const isPicturePrompt = (p) => p?.cat === 'picture';
const pictureCountry = (p) => atlas?.countryBy2.get(p?.show?.flag || p?.show?.outline) || null;

// --------------------------------------------------------------- helpers

const $ = (sel, root = document) => root.querySelector(sel);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => fmtNum(n);
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** A share as a percentage, written the way the player's language writes one ("0,9 %"). */
const fmtPct = (share, digits = 0) => new Intl.NumberFormat(locale(), { style: 'percent', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(share);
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
// As a popover, a message shows on top of an open window instead of behind it.
// Screen readers skip the page behind a window, so the window gets a copy.
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  if (el.showPopover) {
    if (el.matches(':popover-open')) el.hidePopover(); // back on top of windows opened since
    el.showPopover();
    void el.offsetWidth; // so it still fades in
  }
  el.classList.add('show');
  for (const win of document.querySelectorAll('dialog[open]')) {
    let copy = win.querySelector(':scope > .toast-copy');
    if (!copy) {
      copy = document.createElement('p');
      copy.className = 'toast-copy sr-only';
      copy.setAttribute('role', 'status');
      win.append(copy);
    }
    setTimeout(() => { copy.textContent = msg; }, 100); // a new live region needs a moment
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

// A new badge or treasure card would give the answer away while the hiker is
// still walking to it, so that news is held until the walk is over.
const news = [];
let newsHeld = false;

function tellNews(msg) {
  news.push(msg);
  if (!newsHeld) releaseNews();
}

function releaseNews() {
  newsHeld = false;
  news.splice(0).forEach((msg, i) => setTimeout(() => toast(msg), 900 + i * 2500));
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
    ostats: { played: 0, streak: 0, maxStreak: 0, lastDay: 0, best: 0, scores: {}, at: {} },
    estats: { played: 0, streak: 0, maxStreak: 0, lastDay: 0, best: 0, scores: {}, at: {} },
    hstats: { played: 0, streak: 0, maxStreak: 0, lastDay: 0, best: 0, scores: {}, at: {} },
    free: { cats: [...ALL_CATS], known: [...ALL_CATS], seen: {}, turn: 0, starts: {} },
    challenge: null, // a friend's challenge waiting to be played
    name: null, // explorer name on the leaderboards, made up on first use, until they pick a username
    username: null, // { name, member }: the username, and the leaderboard id it belongs to
    boardSent: {}, // 'daily:3' -> true once that score is on the board
    passport: emptyPassport(), // everything you have named, and badges
    login: false, // whether this browser's key (js/sync.js) belongs to a login, not to an old sync code
    loginPending: false, // the key was made for a login that couldn't be created yet
    lastLogin: null, // { member, name }: the login another device logged this one out of
    boardId: null, // when logged in: the login's leaderboard id, shared by all its devices
    syncFolded: {}, // when logged in: other devices' answer tallies already counted in the passport
    blitz: {}, // topic -> its high score in Blitz: [points, answers, day]
    blitzSeen: [], // the last questions Blitz asked
  };
}

// Topics added since a player last saved their Free roam choice start switched on.
const TOPICS_BEFORE_PICTURES = ['countries', 'cities', 'us', 'nature', 'history', 'map'];
function freeWithNewTopics(base, saved) {
  if (!saved) return base;
  const known = saved.known || TOPICS_BEFORE_PICTURES;
  const cats = [...(saved.cats || base.cats), ...ALL_CATS.filter((c) => !known.includes(c))];
  return { ...base, ...saved, cats: ALL_CATS.filter((c) => cats.includes(c)), known: [...ALL_CATS] };
}

/** Saved progress, with whatever has been added to the game since. */
function storeFrom(saved) {
  const base = defaultStore();
  return {
    ...base,
    ...saved,
    stats: { ...base.stats, ...saved.stats },
    hstats: { ...base.hstats, ...saved.hstats },
    tstats: { ...base.tstats, ...saved.tstats },
    ostats: { ...base.ostats, ...saved.ostats },
    estats: { ...base.estats, ...saved.estats },
    free: freeWithNewTopics(base.free, saved.free),
    daily: saved.daily || {},
    hdaily: saved.hdaily || {},
    tdaily: saved.tdaily || {},
    odaily: saved.odaily || {},
    edaily: saved.edaily || {},
    boardSent: saved.boardSent || {},
    syncFolded: saved.syncFolded || {},
    blitz: saved.blitz || {},
    blitzSeen: Array.isArray(saved.blitzSeen) ? saved.blitzSeen : [],
    passport: normalizePassport(saved.passport),
  };
}

function loadStore() {
  try {
    return storeFrom(JSON.parse(localStorage.getItem(STORE_KEY) || '{}'));
  } catch {
    return defaultStore();
  }
}

const store = loadStore();

/** Someone else plays here now: their saved progress, or a fresh start with this browser's settings. */
function replaceStore(saved) {
  const { theme, sound, free, blitzSeen } = store;
  for (const k of Object.keys(store)) delete store[k];
  Object.assign(store, storeFrom(saved || { theme, sound, free, blitzSeen }));
}

let frozen = false; // the page is about to start again for another player: nothing more is saved
function writeStore() {
  if (frozen) return;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    /* private mode: the game still works, it just won't remember */
  }
}

// Saving to a login (see "logins" below); declared early because save() uses it.
const SYNCED = ['name', 'boardId', 'boardSent', 'daily', 'hdaily', 'tdaily', 'odaily', 'edaily', 'stats', 'hstats', 'tstats', 'ostats', 'estats', 'passport', 'blitz'];
const SYNC_DELAY = 15000;
let syncTimer = null;
let syncing = null;
const syncInfo = { at: 0, error: null, busy: false, held: false };

function save() {
  // Keep only the last couple of weeks of in-progress daily games.
  const today = dayNumber();
  for (const k of Object.keys(DAILIES)) {
    for (const d of Object.keys(store[k])) if (Number(d) < today - 14) delete store[k][d];
  }
  writeStore();
  scheduleSync();
}

// ------------------------------------------------------------------ data

let atlas = null;
let prompts = [];
let byId = new Map();
const ruleCache = new Map();
let groupCache = { id: null, groups: null };

// A prompt's rule, with any answers accepted by hand after a player's claim.
function ruleFor(p) {
  const acc = acceptedFor(p.id);
  const sig = acc ? `${p.id}:${[...acc].sort().join(',')}` : p.id;
  if (!ruleCache.has(sig)) ruleCache.set(sig, withAccepted(compileRule(p.rule), acc));
  return ruleCache.get(sig);
}

function groupsFor(p) {
  const rule = ruleFor(p);
  if (groupCache.id !== p.id || groupCache.rule !== rule) groupCache = { id: p.id, rule, groups: answerGroups(atlas, rule) };
  return groupCache.groups;
}

/** Answer groups with other players' real answers mixed in, as far as they have loaded. */
function liveGroups(p) {
  return blendGroups(groupsFor(p), countsFor(p.id));
}

const plural = (n, word) => `${fmt(n)} ${word}${n === 1 ? '' : 's'}`;

// The first screen needs only the countries, the US states and the prompts. The
// other answers come in the background, one file at a time, and join the atlas
// while the game runs. A question shows at once; if its answers aren't all in
// when a guess is made, the clock stops until they are.
const CORE_FILES = ['countries', 'states', 'prompts'];
const ANSWER_FILES = ['physical', 'events', 'history', 'cities']; // smallest first
const FILE_OF_KIND = {
  country: null, territory: null, state: null, city: 'cities', person: 'history', pastcountry: 'history', site: 'history',
  battle: 'events', war: 'events', event: 'events',
};
const fileOfKind = (k) => (k in FILE_OF_KIND ? FILE_OF_KIND[k] : 'physical');
const fetching = {}; // file -> Promise of its data and its names in the player's language
const adding = {}; // file -> Promise of its answers being in the atlas
const atlasParts = new Set(); // the files in the atlas
let firstInLine = null; // Promise of an atlas part the player is waiting for

/**
 * The names of a data file's answers in the player's language (lang/<code>-names-<file>.json).
 * Without them the game shows and accepts the English names, as before.
 */
function fetchNames(file, background) {
  if (lang === 'en' || file === 'prompts') return Promise.resolve(null);
  const url = fileUrl(`lang/${lang}-names-${file}.json`);
  return fetch(url, background ? { priority: 'low' } : {})
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);
}

function fetchData(file, background = false) {
  if (!fetching[file]) {
    const url = fileUrl(`data/${file}.json`);
    const json = fetch(url, background ? { priority: 'low' } : {}).then((res) => {
      if (!res.ok) throw new Error(`${file}.json: HTTP ${res.status}`);
      return res.json();
    });
    fetching[file] = Promise.all([json, fetchNames(file, background)])
      .then(([data, names]) => ({ data, names: names && namesFor(file, data, names) }))
      .catch((err) => {
        delete fetching[file];
        throw err;
      });
  }
  return fetching[file];
}

/** The local names that fit a data file, by group. */
function namesFor(file, data, names) {
  return namesThatFit(names, Array.isArray(data) ? { [file]: data.length }
    : data.columns ? { [file]: rowCount(data) }
      : file === 'history' ? { people: data.people.rows.length, pastcountries: data.states.rows.length, sites: data.sites.rows.length }
        : { [file]: data.rows.length });
}

/** The files a set of prompts' answers are in. */
function filesFor(list) {
  const need = new Set();
  for (const p of list) {
    if (!p || isOutline(p) || p.find) continue; // judged without the big files
    const { tag, anyTag } = p.rule.where || {};
    for (const k of kindsOfRule(p.rule)) {
      const own = fileOfKind(k);
      if (own) need.add(own);
      // What history made of today's countries and cities ("was part of the
      // Soviet Union", "hosted the Olympics") is in the history file.
      if ((tag || anyTag) && (k === 'country' || k === 'city')) need.add('history');
      // Natural places tell another place from a slip: Bali isn't a misspelt Mali.
      if ((own === null || own === 'cities') && !isMapPrompt(p)) need.add('physical');
    }
  }
  return need;
}
/** Whether every answer to a prompt is in the atlas yet. */
const answersIn = (p) => [...filesFor([p])].every((f) => atlasParts.has(f));

/** Let the page breathe: draw a frame, take a tap or a key. */
const breathe = (() => {
  if (globalThis.scheduler?.yield) return () => scheduler.yield();
  const { port1, port2 } = new MessageChannel();
  const waiting = [];
  port1.onmessage = () => waiting.shift()?.();
  return () => new Promise((go) => {
    waiting.push(go);
    port2.postMessage(0);
  });
})();

/** Do a long job (a generator) in slices of a few milliseconds, so that typing and animation stay smooth. */
async function inSlices(steps, background = false) {
  const slice = () => performance.now() + (hold ? 30 : 8); // longer ones while the player waits
  let until = slice();
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
    if (performance.now() < until) continue;
    await breathe();
    // What the player is waiting for goes first.
    while (background && firstInLine) await firstInLine;
    until = slice();
  }
}

/** Fetch a file and add its answers to the atlas, once. */
function addFile(file, background = false) {
  adding[file] ||= (async () => {
    const { data, names } = await fetchData(file, background);
    delete fetching[file]; // once in the atlas, the file itself isn't needed
    const added = new Promise((ready, fail) => {
      const steps = atlasPart(atlas, file, data, { names, ready: () => {
        partAdded(file);
        ready();
      } });
      inSlices(steps, background).catch(fail);
    });
    if (!background) {
      const first = added.catch(() => {}).then(() => {
        if (firstInLine === first) firstInLine = null;
      });
      firstInLine = first;
    }
    await added;
  })().catch((err) => {
    delete adding[file];
    throw err;
  });
  return adding[file];
}

/** Whatever was worked out before a file's answers were in is out of date. */
function partAdded(file) {
  atlasParts.add(file);
  const touched = (rule) => rule.kinds.some((k) => fileOfKind(k) === file) || (file === 'history' && rule.tag);
  for (const [sig, rule] of ruleCache) if (touched(rule)) ruleCache.delete(sig);
  if (groupCache.rule && touched(groupCache.rule)) groupCache = { id: null, groups: null };
  for (const kind of shownByName.keys()) if (fileOfKind(kind) === file) shownByName.delete(kind);
}

// A site, battle or event also goes by its town's name, and what that is in the
// player's language ("חלב" for Aleppo) is in the cities' file.
const BY_TOWN = new Set(['site', 'battle', 'war', 'event']);
const townsToCome = (p) => !!atlas.lang && atlas.lang !== 'en' && !atlasParts.has('cities') && !!p?.rule?.kinds.some((k) => BY_TOWN.has(k));

/** Resolves once every answer to a prompt is in the atlas. */
const answersFor = (p) => Promise.all([...filesFor([p])].map((f) => addFile(f)));

/** Work out all of a prompt's answers while the player thinks, so that judging a guess and the reveal take no time. */
async function prepareAnswers(p) {
  await answersFor(p);
  const rule = ruleFor(p);
  if (groupCache.rule !== rule) {
    const groups = await inSlices(groupSteps(atlas, rule));
    groupCache = { id: p.id, rule, groups };
  }
  await inSlices(answerKeySteps(atlas, rule));
}

/** The files worth having next: this question's, the rest of the game's, today's daily's, then all others. */
function filesToCome() {
  const play = game ? game.ids.slice(game.idx) : [];
  // On a connection that saves data, only what is being played.
  const daily = navigator.connection?.saveData ? null : dailyIds(dayNumber());
  const files = [...play, ...(daily || [])].map((id) => byId.get(id)).flatMap((p) => [...filesFor([p]), ...(townsToCome(p) ? ['cities'] : [])]);
  return [...new Set([...files, ...(daily ? ANSWER_FILES : [])])].filter((f) => !atlasParts.has(f));
}

let bringing = false;
/** Bring in the other files, one at a time. One that fails is asked for again when a question needs it. */
async function bringTheRest() {
  if (bringing) return;
  bringing = true;
  const failed = new Set();
  try {
    for (let f; (f = filesToCome().find((x) => !failed.has(x)));) await addFile(f, true).catch(() => failed.add(f));
  } finally {
    bringing = false;
  }
  if (ANSWER_FILES.every((f) => atlasParts.has(f))) keepOffline();
}

// ------------------------------------------------ on the device, without a connection

/** Whether the game was opened from its icon, as an app. */
const isApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIphone = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let askInstall = null; // the browser's own install question, once it offers one
let keeping = false;

function startWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  if (isApp()) navigator.storage?.persist?.().catch(() => {}); // the browser shouldn't clear an app's progress
}

/** Every answer is in: have the worker (sw.js) keep this version's files, so that the game opens and plays offline. */
async function keepOffline() {
  if (keeping || navigator.connection?.saveData || !('serviceWorker' in navigator)) return;
  keeping = true;
  const worker = (await navigator.serviceWorker.ready).active;
  const fonts = performance.getEntriesByType('resource').map((r) => r.name).filter((url) => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url));
  const day = dayNumber();
  const flags = [day, day + 1].flatMap((d) => dailyIds(d)).map((id) => byId.get(id)?.show?.flag).filter(Boolean);
  const borders = [day, day + 1].flatMap((d) => DAILIES.edaily.pick(d)).map((p) => fileUrl(roundFile(p)));
  worker?.postMessage({
    build: build(),
    files: [...new Set([...everyFile(lang), ...borders, ...flags.map((f) => fileUrl(`img/flags/${f.toLowerCase()}.svg`)), ...fonts,
      ...['favicon.svg', 'manifest.webmanifest', 'img/icon-192.png'].map((f) => new URL(f, document.baseURI).href)])],
  });
}

const APP_SVG = '<svg class="app-art" viewBox="0 0 48 48" aria-hidden="true"><rect x="13" y="5" width="22" height="38" rx="4"/><path d="M21 38h6" /><path class="arrow" d="M24 13v14m-6-6 6 6 6-6"/></svg>';

function installLineHtml() {
  if (isApp() || !(askInstall || isIphone)) return '';
  return rowHtml({ action: 'install', art: APP_SVG, title: 'Install Geolinn', line: 'Opens like an app, and plays offline' });
}

function fillInstall() {
  const slot = $('#install-slot');
  if (!slot) return;
  slot.innerHTML = installLineHtml();
  slot.hidden = !slot.innerHTML;
}

window.addEventListener('beforeinstallprompt', (ev) => {
  ev.preventDefault(); // asked for from the home screen instead
  askInstall = ev;
  fillInstall();
});
window.addEventListener('appinstalled', () => {
  askInstall = null;
  fillInstall();
});

async function install() {
  if (!askInstall) {
    $('#dlg-install').showModal();
    return;
  }
  const ask = askInstall;
  askInstall = null;
  ask.prompt();
  await ask.userChoice.catch(() => {});
  fillInstall();
}

const OFFLINE_NOTE = "You're offline. You can still play: your scores and answers are sent when you're back.";
function showOffline() {
  const note = $('#offline-note');
  if (note) note.hidden = navigator.onLine;
}
window.addEventListener('offline', showOffline);
window.addEventListener('online', () => {
  showOffline();
  flushScores();
  if (savedCode()) syncNow();
  bringTheRest();
});

// ------------------------------------------------- names in the player's language

// Answers are stored, counted and shared under their English names, so players of
// every language add to the same counts. Only what the screen shows changes.
const shownByName = new Map(); // kind -> Map(key of English name -> entity with a local name)

/** An answer's name in the player's language. */
function shown(e) {
  return e ? cap(e.local) || e.name : '';
}

function bestByName(kind) {
  let m = shownByName.get(kind);
  if (!m) {
    m = new Map();
    // The best-known place of that name, named or not: "Toledo" is Toledo in
    // Spain, not the Philippine town whose German name is "Toledo City".
    for (const e of atlas.byKind.get(kind) || []) {
      const k = e.k ?? key(e.name);
      const was = m.get(k);
      if (!was || e.fame > was.fame) m.set(k, e);
    }
    shownByName.set(kind, m);
  }
  return m;
}

/** The local name for a stored English answer name, among the given kinds of answer. */
function shownName(name, kinds = null) {
  if (lang === 'en' || !name || !atlas) return name;
  const k = key(name);
  let best = null;
  for (const kind of kinds || atlas.byKind.keys()) {
    const e = bestByName(kind).get(k);
    if (e && (!best || e.fame > best.fame)) best = e;
  }
  return cap(best?.local) || name;
}

/**
 * An answer's name for a list: on questions about the English spelling, the
 * English name follows the local one ("Alemania (Germany)"), so it's clear why it fits.
 */
function listName(e, p, name = shown(e)) {
  if (lang === 'en' || !e || !spellsEnglish(p?.rule) || key(name) === key(e.name)) return name;
  return `${name} (${e.name})`;
}

/** A round's answer as the player saw it when they gave it, in this language. */
function answerName(r, p) {
  if (!r?.answer) return r?.answer;
  return r.shown && r.lang === lang ? r.shown : shownName(r.answer, kindsOf(p));
}

/** What to keep with a result about an answer the atlas doesn't list (a smaller place, or a name accepted by hand). */
const keepPlace = (e) => (e.more || e.kind === 'typed'
  ? { place: { kind: e.kind, ccs: e.ccs, admin1: e.admin1 || '', lat: e.lat ?? null, lon: e.lon ?? null, volcano: !!e.volcano } } : {});

/** That answer again, from a saved result. */
function placeOfResult(r) {
  if (!r?.answer || !r.place) return null;
  const { ccs = [], ...rest } = r.place;
  return {
    ...rest, name: r.answer, k: key(r.answer), ccs, cc: ccs[0], conts: [], tags: [], aliases: [], flags: 0, fame: 1, w: weightOf(1),
    ...(r.shown && r.lang === lang ? { local: r.shown } : {}),
  };
}

/** Answer groups with the player's own answer among them, also when the atlas doesn't list it. */
function groupsWith(groups, r) {
  const e = placeOfResult(r);
  if (!e || groups.has(e.k)) return groups;
  const out = new Map(groups).set(e.k, { name: e.name, w: e.w, e });
  out.players = groups.players;
  return out;
}

/** The kinds of answer a prompt takes, for shownName. */
const kindsOf = (p) => (p?.rule ? kindsOfRule(p.rule) : null);

// A date known only to its century is the middle of it, with a half: 450.5 shows as "~450".
const plainYear = (y) => `${y % 1 ? '~' : ''}${Math.trunc(Math.abs(y))}`;
const localYear = (y) => (y < 0 ? t('{year} BC', { year: plainYear(y) }) : plainYear(y));

/** What an answer is, in the player's language: "город · Франция", "композитор · 1770–1827". */
function describeShown(e, sep = ' · ') {
  if (lang === 'en') return describe(atlas, e);
  const word = (k) => {
    const out = t(k);
    return out === k ? null : out;
  };
  const country = (cc) => shown(atlas.countryBy2.get(cc)) || cc;
  const places = (ccs = []) => (ccs.length ? ccs.slice(0, 3).map(country).join(', ') + (ccs.length > 3 ? '…' : '') : '');
  const years = (a, b) => (a < 0 && b > 0 ? `${localYear(a)}–${t('AD {year}', { year: plainYear(b) })}` : [a, b].filter((y) => y != null).map(localYear).join('–'));
  let what = word(`kind:${e.kind}`) || e.kind;
  let where = '';
  let when = '';
  if (e.kind === 'country') where = (e.conts || []).map((c) => t(CONTINENTS[c])).join(' / ');
  else if (e.kind === 'city') {
    where = e.cc === 'US' && e.admin1
      ? `${shown(atlas.stateByCode?.get(e.admin1)) || e.admin1}, ${t('USA')}`
      : country(e.cc);
  } else if (e.kind === 'person') {
    const tag = (e.tags || []).map((x) => x.replace(/-$/, '')).find((x) => word(`role:${x}`));
    if (tag) what = word(`role:${tag}`);
    when = years(e.born, e.died === e.born ? null : e.died);
  } else if (e.kind === 'site') {
    what = word(e.tags?.includes('ancient') ? 'kind:ancient' : e.tags?.includes('whs') ? 'kind:whs' : 'kind:site') || what;
    where = places(e.ccs);
  } else if (e.kind !== 'territory' && e.kind !== 'state') {
    if (e.volcano) what = word('kind:volcano') || what;
    where = places(e.ccs);
    when = years(e.start, e.end === e.start ? null : e.end);
  }
  return [what, where, when].filter(Boolean).join(sep);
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

/** Whether the maps a question draws are loaded: the world to tap on, or a country's outline. */
const mapsIn = (p) => !(onMap(p) && !(worldReady() && tapMap)) && !(p?.show?.outline && !(worldReady() && shapesReady()))
  && !(isEmpire(p) && !(worldReady() && empireNames && past?.roundReady(p)));
const mapsFor = (p) => Promise.all([
  (onMap(p) || p?.show?.outline || isEmpire(p)) && loadWorld(worldUrl()),
  onMap(p) && tapModule().then((m) => (tapMap = m.tapMap)),
  p?.show?.outline && loadShapes(shapesUrl()),
  isEmpire(p) && loadEmpireNames(),
  isEmpire(p) && pastModule().then((m) => (past = m).loadRound(p)),
].map((job) => Promise.resolve(job).catch(() => {})));

/** Make sure the atlas holds every answer to these prompts (ids or prompts), behind a loading screen. */
async function ensureAtlas(list) {
  const prompts = list.map((x) => (typeof x === 'string' ? byId.get(x) : x)).filter(Boolean);
  if (prompts.every((p) => mapsIn(p) && answersIn(p))) return;
  app.innerHTML = loadingHtml('Unfolding the map…');
  await Promise.all([...prompts.map(mapsFor), ...prompts.map(answersFor)]);
}

/** The states' names in the player's language, by their English name (lang/<code>-empires.json). */
let empireNames = null;
let empireNamesFile = null;
function loadEmpireNames() {
  empireNamesFile ||= (lang === 'en' ? Promise.resolve({}) : fetch(fileUrl(`lang/${lang}-empires.json`)).then((res) => (res.ok ? res.json() : {})))
    .catch(() => ({})) // the English names, then
    .then((names) => (empireNames = names));
  return empireNamesFile;
}
const stateName = (name) => cap(empireNames?.[name]) || shownName(name, ['pastcountry', 'country']);
/** A year of the past, unmistakable: 323 BC, AD 117, 1279. */
const eraYear = (y) => (y >= 0 && y < 500 ? t('AD {year}', { year: plainYear(y) }) : localYear(y));

async function loadData() {
  const empiresFile = fetch(fileUrl('data/empires.json'))
    .then((res) => (res.ok ? res.json() : { states: [] }))
    .catch(() => ({ states: [] }));
  const outlinesFile = fetch(fileUrl('data/outlines.json'))
    .then((res) => (res.ok ? res.json() : { codes: [] }))
    .catch(() => ({ codes: [] }));
  const [countries, states, promptList] = await Promise.all(CORE_FILES.map((f) => fetchData(f)));
  prompts = promptList.data;
  byId = new Map(prompts.map((p) => [p.id, p]));
  // The Outline daily's questions: one per country, kept out of the prompt list
  // (they have one answer each, so no rarity and no Free roam).
  const { codes = [], clues: outlineClues = {} } = await outlinesFile;
  outlineCodes = codes;
  const a3Of = new Map(countries.data.map((c) => [c.a2, c.a3]));
  for (const a2 of outlineCodes) {
    if (!a3Of.has(a2)) continue;
    byId.set(`o-${a2}`, { id: `o-${a2}`, cat: 'outline', family: 'outline', text: 'Name this country', hint: '', n: 1,
      rule: { kinds: ['country'], where: { in: [a3Of.get(a2)] } }, show: { outline: a2 } });
  }
  empires = (await empiresFile).states;
  for (const p of empireRounds(empires)) byId.set(p.id, p);
  // A small island nation's outline always says that it's one: few people know them by shape.
  for (const p of byId.values()) if (p.show?.outline && outlineClues[p.show.outline]) p.clue = outlineClues[p.show.outline];
  atlas = startAtlas({ countries: countries.data, states: states.data, names: { ...countries.names, ...states.names }, lang });
}
let outlineCodes = [];
let empires = []; // the states of the Lost empires rounds, from easy to hard

// Parts of the game that no first screen needs, fetched once that is up.
const later = (load) => {
  let module = null;
  return () => (module ||= load().catch((err) => {
    module = null;
    throw err;
  }));
};
const walkModule = later(() => import('./journey.js'));
const factsModule = later(() => import('./facts.js'));
const tapModule = later(() => import('./tapmap.js'));
const pastModule = later(() => import('./pastmaps.js'));
const shareModule = later(() => import('./share-image.js'));
const videoModule = later(() => import('./share-video.js'));
const postModule = later(() => import('./post-image.js'));
const blitzModule = later(() => import('./blitz.js'));
const loginModule = later(() => import('./login.js'));
let walk = null; // js/journey.js, once it's here
let tapMap = null;
let past = null; // js/pastmaps.js, once a Lost empires round needs it
const confetti = (...args) => walkModule().then((m) => m.confetti(...args), () => {});

/** With the first screen up: the walk, then the answers. */
function loadAhead() {
  const go = () => {
    walkModule().then((m) => (walk = m), () => {});
    factsModule().catch(() => {});
    bringTheRest().finally(() => loadWorld(worldUrl()).catch(() => {}));
  };
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 });
  else setTimeout(go, 400);
}

// ----------------------------------------------------------------- games

let game = null; // the game being played
let roundDeadline = null; // monotonic clock, even between animation frames
let hold = null; // { since } while the clock is stopped to look a guess up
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
    one: 'a daily expedition', today: 'daily expedition',
  },
  hdaily: {
    stats: 'hstats', pick: (day) => historyDailyPrompts(prompts, day), num: historyDayNumber,
    line: 'People, battles and lost lands', short: 'History', title: 'History expedition', share: 'Geolinn History', board: 'history', label: 'History daily',
    one: 'a History daily', today: 'history expedition',
  },
  tdaily: {
    stats: 'tstats', pick: (day) => themeDailyPrompts(prompts, day), num: themeDayNumber,
    line: 'Seven questions on one theme', short: 'Themed', title: 'Themed expedition', share: 'Geolinn Themed', board: 'themed', label: 'Themed daily',
    one: 'a Themed daily', today: 'themed expedition',
  },
  odaily: {
    stats: 'ostats', pick: (day) => outlineDailyCodes(outlineCodes, day).map((a2) => byId.get(`o-${a2}`)).filter(Boolean),
    num: (day) => day - OUTLINE_FROM + 1,
    line: 'Seven countries to name by shape', short: 'Outlines', title: 'Outline daily', share: 'Geolinn Outlines', board: 'outline', label: 'Outline daily',
    one: 'an Outline daily', today: 'outlines',
  },
  edaily: {
    stats: 'estats', pick: (day) => empireDailyIds(empires, day).map((id) => byId.get(id)).filter(Boolean), num: empireDayNumber,
    line: 'Seven past states to name or find on the map', short: 'Empires', title: 'Lost empires', share: 'Geolinn Lost Empires', board: 'empires', label: 'Lost empires',
    one: 'a Lost empires daily', today: 'lost empires',
  },
};
const isOutline = (p) => p?.cat === 'outline';
const isEmpire = (p) => p?.cat === 'empire';
// One right answer, so no rarity: points for speed, and no distance walked.
const isSpeed = (p) => isOutline(p) || isEmpire(p);
const SPEED_MODES = new Set(['odaily', 'edaily', 'efree']);
const isSpeedGame = (g = game) => !!g && (SPEED_MODES.has(g.mode) || (!!g.ids?.length && g.ids.every((id) => isSpeed(byId.get(id)))));
const CROWN_SVG = `
  <svg class="crown-emblem" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M12 46 7 20l14 11L32 11l11 20 14-11-5 26z" fill="currentColor" fill-opacity=".45" stroke="currentColor" stroke-width="3" stroke-dasharray="5 4" stroke-linejoin="round"/>
    <path d="M13 54h38" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
const FIND_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20"/></svg>';
const OUTLINE_CARD_SVG = `
  <svg class="outline-emblem" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M18 12 31 8l15 7 5 15-4 16-16 10-15-7-6-15z" fill="currentColor" fill-opacity=".45" stroke="currentColor" stroke-width="3" stroke-dasharray="5 4" stroke-linejoin="round"/>
  </svg>`;
const isDaily = (mode) => Object.hasOwn(DAILIES, mode);
/** A daily's last question from SUMMIT_FROM: its hardest, and it counts double. */
const isSummit = (g = game, idx = g?.idx) => !!g && isDaily(g.mode) && !SPEED_MODES.has(g.mode) && g.day >= SUMMIT_FROM && idx === g.ids.length - 1;
/** What top answers all the way are worth. Treasures come on top of that. */
const fullScore = (mode, day, n) => n * 100 + (isSummit({ mode, day, ids: { length: n } }, n - 1) ? 100 : 0);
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
  let saved = store[mode][day];
  if (!saved || !saved.ids?.every((id) => byId.has(id))) {
    saved = { ids, idx: 0, results: [], guesses: [], timeLeft: ROUND_SECONDS };
    store[mode][day] = saved;
    // Prompts played in a daily come up last in free roam.
    markSeen(freeState(), ids);
    save();
  }
  if (challenge) {
    saved.vs = challenge;
    save();
  }
  game = { mode, day, ...saved, state: saved, challenge: saved.vs || null };
  if (game.idx < game.ids.length) {
    await openRound();
    return;
  }
  if (mode === 'edaily') {
    // The results show the outlines and the names in the player's language.
    app.innerHTML = loadingHtml('Unfolding the map…');
    await Promise.all(ids.map((id) => byId.get(id)).filter((p) => p.shape).map(mapsFor).concat(loadEmpireNames()));
    renderSummary();
    return;
  }
  // Results from before a change of language show their names in the new one.
  if (lang !== 'en' && saved.results.some((r) => r.answer && r.lang !== lang)) await ensureAtlas(ids);
  backfillGame(mode, day);
  renderSummary();
}

/** Show the current question. One that draws a map waits for it first. */
async function openRound(keepScroll = false) {
  const g = game;
  const p = byId.get(g.ids[g.idx]);
  if (!mapsIn(p)) {
    app.innerHTML = loadingHtml('Unfolding the map…');
    await mapsFor(p);
    if (game !== g) return; // the player went somewhere else meanwhile
  }
  renderPlay(keepScroll);
}

// ------------------------------------------------------------- challenges

function readChallengeLink() {
  const token = new URLSearchParams(location.search).get('c');
  if (!token) return;
  history.replaceState(null, '', location.pathname + location.hash);
  const c = decodeChallenge(token, new Set(byId.keys()));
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
  game = { mode: 'challenge', ids: [...c.ids], idx: 0, results: [], guesses: [], timeLeft: ROUND_SECONDS, challenge: c };
  await openRound();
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
  const stops = [...labels].map(([l, n]) => `<span class="stop">${esc(t(l))}${n > 1 ? ` ×${n}` : ''}</span>`).join('');
  return `
    <article class="card challenge-card">
      <div class="daily-top"><span class="eyebrow">Challenge</span><button class="btn-link" data-action="challenge-dismiss">Dismiss</button></div>
      <h2>${isSpeedGame(c) ? esc(t('{name} scored {n} points', { name: c.name || t('Your friend'), n: fmt(total) })) : `${esc(friendName(c))} travelled ${fmtKm(total * KM_PER_POINT)}`}</h2>
      <p class="meta">${done
        ? `You've already played ${what}. See how your route compares.`
        : isSpeedGame(c) ? 'Same seven rounds. Quicker answers score more. Can you beat it?'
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
  const speed = isSpeedGame();
  const verdict = speed
    ? t(mine > theirs ? 'You win by {n} points.' : mine < theirs ? '{name} wins by {n} points.' : 'A dead heat.', { n: fmt(diff), name: c.name || t('Your friend') })
    : mine > theirs
    ? `You win by ${diff} points (${fmtKm(diff * KM_PER_POINT)}).`
    : mine < theirs
      ? `${name} wins by ${diff} points (${fmtKm(diff * KM_PER_POINT)}).`
      : 'Dead heat: the same distance, to the kilometre.';
  const cell = (r, win, p) => {
    const tier = tierOfResult(r);
    return `<span class="vs-cell ${win ? 'win' : ''}" data-tier="${tier.id}">${tierIcon(tier.id, 'tinted')}<span class="vs-a ${r.answer ? '' : 'none'}">${r.answer ? (speed ? 'Correct' : esc(answerName(r, p))) : 'No answer'}</span><b>${r.points}</b></span>`;
  };
  const rows = game.ids.map((id, i) => {
    const a = game.results[i];
    const b = c.results[i];
    return `
      <li>
        <div class="q">${esc(speed ? speedTitle(byId.get(id)) : byId.get(id)?.text || '')}</div>
        <div class="vs-pair">${cell(a, a.points > b.points, byId.get(id))}${cell(b, b.points > a.points, byId.get(id))}</div>
      </li>`;
  }).join('');
  return `
    <article class="card vs-card ${mine > theirs ? 'won' : mine < theirs ? 'lost' : 'tie'}">
      <h3 aria-level="2">Head to head</h3>
      <div class="vs-top">
        <div class="side"><span>You</span><b>${mine}</b><small>${speed ? t('points') : fmtKm(mine * KM_PER_POINT)}</small></div>
        <div class="vs-mark" aria-hidden="true">vs</div>
        <div class="side"><span>${esc(name)}</span><b>${theirs}</b><small>${speed ? t('points') : fmtKm(theirs * KM_PER_POINT)}</small></div>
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
  const token = encodeChallenge({ mode, day, name: playerName(), ids: game.ids, results: game.results });
  const url = `${siteUrl()}?c=${token}`;
  const total = sum(game.results.map((r) => r.points));
  const text = isSpeedGame() ? t('I scored {n} points on Geolinn. Same seven rounds: can you beat it?', { n: fmt(total) })
    : `I travelled ${fmtKm(total * KM_PER_POINT)} on Geolinn. Same seven prompts: can you go further?`;
  await shareLink(text, url);
}

/** Send a challenge link: the phone's share sheet, or the clipboard. */
async function shareLink(text, url) {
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

/** Free roam's memory of what came up when, moved over from the old last-160 list. */
function freeState() {
  const f = store.free;
  f.seen ||= {};
  f.starts ||= {};
  f.turn ||= 0;
  if (Array.isArray(f.recent)) {
    for (const id of f.recent) if (!(id in f.seen)) f.seen[id] = ++f.turn;
    delete f.recent;
  }
  return f;
}

async function startFree(cats) {
  const picks = freeRoamPick(prompts, cats, PROMPTS_PER_GAME, freeState());
  save();
  game = { mode: 'free', cats, ids: picks.map((p) => p.id), idx: 0, results: [], guesses: [], timeLeft: ROUND_SECONDS };
  await openRound();
}

/** Free roam among the lost empires: seven random rounds, not the same states again soon. */
async function startEmpires() {
  const seen = store.free.empires || [];
  const ids = randomEmpires(empires, seen);
  if (!ids.length) return;
  store.free.empires = [...seen, ...ids.map(stateKey)].slice(-240);
  save();
  game = { mode: 'efree', ids, idx: 0, results: [], guesses: [], timeLeft: ROUND_SECONDS };
  await openRound();
}

// A new player's first prompt: one easy question that teaches the scoring as it's played.
const PRACTICE_ID = 'c-cont-EU';
const PRACTICE_KEY = 'geolinn:seen-help';

function isNewPlayer() {
  if (store.stats.played || Object.keys(store.daily).length || store.hstats.played || store.tstats.played) return false;
  try {
    return !localStorage.getItem(PRACTICE_KEY);
  } catch {
    return false;
  }
}

function markPracticed() {
  try {
    localStorage.setItem(PRACTICE_KEY, '1');
  } catch {
    /* private mode */
  }
}

async function startPractice() {
  if (!byId.has(PRACTICE_ID)) return renderHome();
  markPracticed();
  game = { mode: 'practice', ids: [PRACTICE_ID], idx: 0, results: [], guesses: [], timeLeft: ROUND_SECONDS };
  await openRound();
}

/** Copy the live game fields back into the stored daily record. */
function persist() {
  if (!isDaily(game?.mode)) return;
  Object.assign(game.state, { ids: game.ids, idx: game.idx, results: game.results, guesses: game.guesses, timeLeft: game.timeLeft, extended: game.extended || undefined });
  save();
}

function stopTimer() {
  blitz?.stop();
  blitz = null;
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
const isFinished = (saved) => !!saved && saved.idx >= saved.ids.length;
const isStarted = (saved) => !!saved && !isFinished(saved) && (saved.idx > 0 || saved.guesses?.length > 0 || !!saved.extended || saved.timeLeft < ROUND_SECONDS);

function streakBadge(mode) {
  const n = currentStreak(mode);
  const { bank } = streakOf(mode);
  if (!n && !bank) return '';
  return `<span class="streak-badge" title="${esc(t('Streak'))}"><span class="sr-only">${esc(t('Streak'))}</span>${FLAME_SVG}${fmt(n)}${bank ? `<span class="badge-ice" title="A streak freeze saves your streak if you miss a day">${ICE_SVG}${bank}</span>` : ''}</span>`;
}

/** Today's expedition, the one big card. */
function dailyCardHtml() {
  const day = dayNumber();
  const saved = store.daily[day];
  const ids = dailyIds(day);
  const done = isFinished(saved);
  const stops = ids.map((id) => byId.get(id)).map((p) => `<span class="stop">${esc(CATEGORIES[p.cat].label)}</span>`).join('');
  const date = new Date().toLocaleDateString(locale(), { weekday: 'short', month: 'short', day: 'numeric' });
  const body = done
    ? `
      <div class="done-row">
        <div class="done-score">${sum(saved.results.map((r) => r.points))}<small> / ${fullScore('daily', day, saved.ids.length)}</small></div>
        <div class="squares" role="img" aria-label="Your tiers">${saved.results.map((r) => tierIcon(tierOfResult(r).id, 'tinted')).join('')}</div>
      </div>
      <div class="daily-actions">
        <button class="btn btn-primary" data-action="daily">See your results</button>
        <span class="meta">Next one in <b data-countdown>${untilMidnight()}</b></span>
      </div>`
    : `
      ${store.stats.played ? '' : '<p class="meta">Seven prompts, thirty seconds each. The same route for every explorer today.</p>'}
      <div class="route-preview" aria-label="Today's categories">${stops}</div>
      <div class="daily-actions">
        <button class="btn btn-primary" data-action="daily">${isStarted(saved) ? `Continue: prompt ${saved.idx + 1} of ${saved.ids.length}` : 'Set out'}</button>
      </div>`;
  return `
    <article class="card daily-card${done ? ' is-done' : ''}">
      <div class="daily-top">
        <span class="eyebrow"><span>${DAILIES.daily.title} #${day}</span> · <span>${esc(date)}</span></span>
        ${streakBadge('daily')}
      </div>
      <h2>${done ? 'Expedition complete' : "Today's expedition"}</h2>
      ${body}
    </article>`;
}

/** The other dailies, as tiles. */
function dailyTileHtml(mode) {
  const d = DAILIES[mode];
  const day = dayNumber();
  const saved = store[mode][day];
  const list = d.pick(day);
  if (!saved && !list.length) return '';
  const done = isFinished(saved);
  const week = mode === 'tdaily' ? specialWeekFor(day) : null;
  const title = mode === 'hdaily' ? 'Into the past' : mode === 'odaily' ? 'Name the shape' : mode === 'edaily' ? 'Old borders' : week ? specialLabel(week.ids) : themeDailyLabel(day);
  const art = mode === 'hdaily' ? COLUMN_SVG : mode === 'odaily' ? OUTLINE_CARD_SVG : mode === 'edaily' ? CROWN_SVG : week ? specialEmblem(week.ids, 'card-emblem') : themeEmblem(list);
  const line = done
    ? `<span class="tile-tiers" role="img" aria-label="Your tiers">${saved.results.map((r) => tierIcon(tierOfResult(r).id, 'tinted')).join('')}</span><span class="tile-score"><b>${sum(saved.results.map((r) => r.points))}</b> / ${fullScore(mode, day, saved.ids.length)}</span>`
    : isStarted(saved)
      ? `<span class="tile-bar" aria-hidden="true"><i style="width:${Math.round((saved.idx / saved.ids.length) * 100)}%"></i></span><span>Continue: prompt ${saved.idx + 1} of ${saved.ids.length}</span>`
      : `<span>${d.line}</span>`;
  return `
    <button type="button" class="card tile tile-${mode}${week ? ` special special-${week.ids[0]}` : ''}${done ? ' is-done' : ''}" data-action="${mode}">
      <span class="tile-art">${art}</span>
      <span class="tile-top"><span class="eyebrow">${week ? 'Special week' : d.label}</span>${streakBadge(mode)}</span>
      <span class="tile-title">${esc(title)}</span>
      <span class="tile-line">${line}</span>
    </button>`;
}

const DEVICES_SVG = '<svg class="devices-art" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 33V14a3 3 0 0 1 3-3h24a3 3 0 0 1 3 3v3M4 37h20"/><rect x="28" y="20" width="14" height="22" rx="3" class="phone"/><path d="M33 38h4"/></svg>';
const CHEVRON_SVG = '<svg class="row-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';

/** One line of the list under the dailies. `title` and `line` are HTML. */
function rowHtml({ action = '', attrs = '', art, title, line, end = '', cls = '' }) {
  const inside = `${art}<span class="row-text"><span class="row-title">${title}</span><span class="row-line">${line}</span></span>${end}`;
  return action
    ? `<button type="button" class="row ${cls}" data-action="${action}" ${attrs}>${inside}${CHEVRON_SVG}</button>`
    : `<div class="row ${cls}" ${attrs}>${inside}</div>`;
}

const topicsText = () => (store.free.cats.length === ALL_CATS.length ? t('Topics: all') : t('Topics: {n} of {m}', { n: fmt(store.free.cats.length), m: fmt(ALL_CATS.length) }));

function renderHome() {
  stopTimer();
  stopCountdown();
  dropMap();
  game = null;
  releaseNews(); // left before the walk was over
  const chips = ALL_CATS.map((c) => `
    <button type="button" class="chip" data-cat="${c}" aria-pressed="${store.free.cats.includes(c)}">
      <span class="tick" aria-hidden="true"></span>${esc(CATEGORIES[c].label)}
    </button>`).join('');
  app.innerHTML = `
    <section class="screen home">
      <div class="hero${store.stats.played ? ' slim' : ''}">
        <h1>Take the road <em>less travelled.</em></h1>
        <p>Name a place that fits the prompt. The fewer people who would think of it, the more points you score.</p>
        ${savedCode() || store.stats.played || ownThings() ? '' : '<p class="hero-login">Played before? <button type="button" class="btn-link" data-action="login" data-view="in">Log in</button></p>'}
      </div>

      <p class="offline-note" id="offline-note" ${navigator.onLine ? 'hidden' : ''}>${OFFLINE_NOTE}</p>
      ${challengeCardHtml()}
      ${dailyCardHtml()}

      <h2 class="home-title">More dailies</h2>
      <div class="tiles">
        ${['hdaily', 'tdaily', 'odaily', 'edaily'].map(dailyTileHtml).join('')}
      </div>

      ${recapCardHtml()}

      <h2 class="home-title">Play any time</h2>

      <article class="card free-card">
        <div class="free-head">
          <div><h2>Free roam</h2><p>Seven random prompts from the topics you pick. Doesn't affect your logbook.</p></div>
          <button class="btn btn-accent" data-action="free" ${store.free.cats.length ? '' : 'disabled'}>Wander off</button>
        </div>
        <details class="free-more" ${store.free.cats.length ? '' : 'open'}>
          <summary><span id="topics-sum">${esc(topicsText())}</span></summary>
          <div class="chips" role="group" aria-label="Topics">${chips}</div>
          <label class="switch-row"><input type="checkbox" id="hot-toggle" ${hotOn() ? 'checked' : ''}><span class="switch" aria-hidden="true"></span><span>${FLAME_SVG}Hot streaks: three rare answers in a row earn bonus points</span></label>
        </details>
        ${empires.length ? `
        <button type="button" class="free-option" data-action="efree">
          ${CROWN_SVG}<span class="row-text"><span class="row-title">Lost empires</span><span class="row-line">Seven random past states to name or find</span></span>${CHEVRON_SVG}
        </button>` : ''}
      </article>

      <button type="button" class="card tile tile-blitz wide" data-action="blitz">
        <span class="tile-art">${STOPWATCH_SVG}</span>
        <span class="tile-top"><span class="eyebrow">60 seconds</span></span>
        <span class="tile-title">Blitz</span>
        <span class="tile-line"><span>${topBlitz() ? esc(t('Best: {n} points', { n: fmt(topBlitz()) })) : 'Name as many as you can in 60 seconds.'}</span></span>
      </button>

      <div class="card rows">
        ${yesterdayCardHtml()}
        <div id="otd-slot" hidden></div>
        ${groupsCardHtml()}
        ${nameRowHtml()}
        ${rankLineHtml()}
        ${loginRowHtml()}
        <div id="install-slot" ${installLineHtml() ? '' : 'hidden'}>${installLineHtml()}</div>
      </div>

      <p class="footer-note"><span>${fmt(atlasSize())} places, people and events · ${fmt(prompts.length)} prompts</span> <button class="btn-link" data-action="help">How scoring works</button></p>
    </section>`;
  if (document.querySelector('[data-countdown]')) startCountdown();
  fillOnThisDay();
  fillRecapGroups();
  refreshGroups();
}

// ------------------------------------------------------------- on this day

let otdFile = null;

function loadOnThisDay() {
  otdFile ||= fetch(fileUrl('data/onthisday.json'))
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);
  return otdFile;
}

/** Today's anniversary: { name, year, began, prompt }, a different one each year. */
function otdPick(file, date = new Date()) {
  const mmdd = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const list = (file?.days?.[mmdd] || []).filter((row) => byId.has(row[3]));
  if (!list.length) return null;
  const [name, year, began, prompt] = list[(((date.getFullYear() - 2026) % list.length) + list.length) % list.length];
  return { name, year, began: !!began, prompt, date: date.toLocaleDateString(locale(), { day: 'numeric', month: 'long' }) };
}


const SCROLL_SVG = `
  <svg class="otd-art" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M13 9h22a4 4 0 0 1 4 4v22a4 4 0 0 0 4 4H17a4 4 0 0 1-4-4V9Z" class="sheet"/>
    <path d="M13 9a4 4 0 0 0-8 0v4h8"/>
    <path d="M39 35a4 4 0 0 0 4 4"/>
    <path d="M19 17h14M19 23h14M19 29h9"/>
    <circle cx="33" cy="30" r="4.5" class="seal"/>
  </svg>`;

/** An On this day event's name in the player's language (built into the prompt translations). */
function eventName(name) {
  if (lang === 'en') return name;
  const local = t(`otd:${name}`);
  return local.startsWith('otd:') ? shownName(name, ['battle', 'war', 'event']) : local;
}

async function fillOnThisDay() {
  const slot = $('#otd-slot');
  const file = await loadOnThisDay();
  const pick = otdPick(file);
  if (!pick || !slot?.isConnected) return;
  const name = eventName(pick.name);
  const p = byId.get(pick.prompt);
  const done = store.otd?.[dayNumber()];
  const event = `<b>${localYear(pick.year)}</b> · ${pick.began ? esc(t('{event} began', { event: name })) : esc(name)}`;
  slot.outerHTML = rowHtml({
    action: done ? '' : 'otd',
    art: SCROLL_SVG,
    cls: 'otd-row',
    title: event,
    line: `<span class="row-kind">On this day · ${esc(pick.date)}</span> ${done
      ? done.answer
        ? `Bonus answered: <b>${esc(shownName(done.answer, kindsOf(p)))}</b>, ${esc(TIER_BY_ID[done.tier]?.name || '')} (${done.points} pts)`
        : 'Bonus question: no answer this time. A new one tomorrow.'
      : `Bonus question: ${esc(p.text)}`}`,
  });
}

async function startOnThisDay() {
  const pick = otdPick(await loadOnThisDay());
  if (!pick || store.otd?.[dayNumber()]) return renderHome();
  game = { mode: 'otd', otd: pick, ids: [pick.prompt], idx: 0, results: [], guesses: [], timeLeft: ROUND_SECONDS };
  await openRound();
}

/** Remember today's bonus answer, keeping a month of them. */
function recordOnThisDay(result) {
  store.otd ||= {};
  store.otd[dayNumber()] = { id: result.id, answer: result.answer, tier: result.tier, points: result.points };
  for (const d of Object.keys(store.otd)) if (Number(d) < dayNumber() - 30) delete store.otd[d];
  save();
}

// ---------------------------------------------------------------- username

// One name per player, shown wherever others see them: leaderboards, friend
// groups, challenge links and the public profile. They can change it. Until they
// pick one, the leaderboards show a made-up explorer name.

const NAME_SVG = `
  <svg class="name-art" viewBox="0 0 48 48" aria-hidden="true">
    <rect x="6" y="14" width="36" height="24" rx="4"/><path d="M18 14V9.5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2V14" class="clip"/>
    <circle cx="16" cy="24" r="3.4"/><path d="M10.5 33c.4-3.2 2.7-5 5.5-5s5.1 1.8 5.5 5M26 23h11M26 29h8"/>
  </svg>`;

const USERNAME_ERRORS = {
  name_taken: 'Someone already has that name, or one that looks just like it. Try another.',
  name_invalid: 'Please pick a different one.',
  busy: 'Lots of explorers are picking names right now. Try again in an hour.',
};

/** This player's username, or null. It goes with the leaderboard id, so logging in brings the login's. */
function username() {
  return store.username?.member === memberId() ? store.username.name : null;
}

/** The name others see this player under. */
const playerName = () => username() || explorerName();
/** A name a player typed: shown as it is, never translated ("Rome" stays Rome). */
const nameHtml = (name) => `<span translate="no">${esc(name)}</span>`;

function keepUsername(name, member) {
  const before = username();
  store.username = name ? { name, member } : null;
  save();
  if (username() !== before) redrawName();
}

/** The username changed: show it on whatever is open. */
function redrawName() {
  const row = $('#name-slot');
  if (row) {
    row.outerHTML = nameRowHtml();
    for (const [cls, html] of [['rank-row', rankLineHtml], ['login-row', loginRowHtml]]) $(`.${cls}`)?.replaceWith(document.createRange().createContextualFragment(html()));
  }
  if ($('#dlg-passport').open) openPassport();
  if (myGroupList().length) refreshGroups();
  if ($('#dlg-groups').open && groupsUi.view === 'board') openGroupBoard(groupsUi.code, groupsUi.mode);
  const g = game;
  if ($('#board-card') && isDaily(g?.mode)) {
    fetchBoard(DAILIES[g.mode].board, g.day).then((board) => {
      if (game === g && $('#board-card')) $('#board-card').innerHTML = boardBodyHtml(board);
    }).catch(() => {});
  }
}

/** Ask for this player's username: it may have been picked on another of their devices, or taken down. */
async function refreshUsername() {
  const member = memberId();
  const had = store.username;
  try {
    const res = await myUsername();
    if (member !== memberId() || !res || res.name === undefined) return;
    if (!res.name && had && had.member !== member && had.member === deviceId()) {
      // This device just linked an old sync code whose player has no username yet: its own moves there.
      const moved = await claimUsername(had.name, { from: had.member });
      if (moved?.name && member === memberId()) keepUsername(moved.name, member);
    } else keepUsername(res.name, member);
  } catch {
    /* offline: keep what this device knows */
  }
}

/** Use another leaderboard id (a login's, or null for this device's own), and its username. */
function useBoardId(id) {
  const before = memberId();
  setBoardId(id);
  if (memberId() !== before) refreshUsername();
}

let nameUi = { view: 'pick', change: false, value: '', error: '', busy: false, then: null };

function usernameHtml() {
  const u = nameUi;
  const err = `<p class="report-error" role="alert">${esc(u.error)}</p>`;
  if (u.view === 'done') {
    const alone = !savedCode();
    return `
      <p class="name-plate">${nameHtml(username() || u.value)}</p>
      <p>That's your name everywhere in Geolinn now. You can change it in your passport.</p>
      ${alone ? "<p>It's kept in this browser. With a password you can log in on your other devices too, and keep your progress if this browser's data is ever cleared.</p>" : ''}
      <div class="report-actions">
        ${alone && !u.then ? '<button type="button" class="btn btn-primary" data-action="login" data-view="new">Create a login</button>' : ''}
        <button type="button" class="btn ${alone && !u.then ? 'btn-ghost' : 'btn-primary'}" data-action="username-close">${u.then ? 'Continue' : alone ? 'Not now' : 'Done'}</button>
      </div>`;
  }
  return `
    <p>${u.change
      ? 'Your new name replaces the old one on leaderboards, in friend groups and on your public profile. Someone else can then take the old one.'
      : 'One name for everything: leaderboards, friend groups, challenges and your public profile. You can change it later.'}</p>
    ${u.change && loggedIn() ? "<p>From then on you'll log in with your new name.</p>" : ''}
    <label class="report-field">
      <span>Username</span>
      <input type="text" id="username-input" maxlength="${NICK_MAX}" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(u.value)}" required>
      <small>2 to 16 characters. Everyone can see it, so don't use your full name.</small>
    </label>
    ${err}
    <div class="report-actions">
      <button type="submit" class="btn btn-primary" ${u.busy ? 'disabled' : ''}>${u.busy ? 'Saving…' : 'Save'}</button>
      <button type="button" class="btn btn-ghost" onclick="this.closest('dialog').close()">${u.change ? 'Cancel' : 'Not now'}</button>
    </div>
    ${u.change || savedCode() ? '' : '<p class="sync-links">Already have a login? <button type="button" class="btn-link" data-action="login" data-view="in">Log in</button></p>'}`;
}

function showUsername(patch = {}) {
  const typed = $('#username-input')?.value;
  nameUi = { ...nameUi, ...(typed != null ? { value: typed } : {}), ...patch };
  $('#username-body').innerHTML = usernameHtml();
}

/** Go on to something that shows the player to others, once they have a username. */
function needUsername(then = null) {
  if (username()) {
    then?.();
    return;
  }
  openUsername({ then });
}

/** Swap the username for another. */
function changeUsername() {
  openUsername({ change: Boolean(username()), value: username() || '' });
}

function openUsername(patch) {
  nameUi = { view: 'pick', change: false, value: '', error: '', busy: false, then: null, ...patch };
  $('#username-body').innerHTML = usernameHtml();
  if (!$('#dlg-username').open) $('#dlg-username').showModal();
  setTimeout(() => $('#username-input')?.select(), 50);
}

function closeUsername() {
  const { then } = nameUi;
  nameUi.then = null;
  $('#dlg-username').close();
  if (username()) then?.();
}

$('#username-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const u = nameUi;
  if (u.busy || u.view === 'done') return;
  const name = tidyName($('#username-input').value);
  const problem = u.change && name === username() ? "That's already your name." : usernameProblem(name);
  if (problem) {
    showUsername({ error: problem });
    $('#username-input').focus();
    return;
  }
  showUsername({ busy: true, error: '' });
  const member = memberId();
  try {
    const res = await claimUsername(name, { change: u.change });
    // Theirs now, or already theirs: picked in another tab or on another device.
    if (res?.name) keepUsername(res.name, member);
    if (!$('#dlg-username').open || nameUi.then !== u.then) return; // closed meanwhile
    if (res?.name && u.change) {
      $('#dlg-username').close();
      toast(`You're now ${res.name}`);
    } else if (res?.name) {
      showUsername({ view: 'done', value: res.name, busy: false });
      $('[data-action="username-close"]')?.focus();
    } else {
      showUsername({ value: name, busy: false, error: USERNAME_ERRORS[res?.error] || GROUP_ERRORS.invalid });
      $('#username-input').focus();
    }
  } catch {
    showUsername({ busy: false, error: offlineText });
  }
});

/** Beside the player's name, wherever it is shown. */
const nameButton = () => (username()
  ? '<button type="button" class="btn-link" data-action="username-change">Change username</button>'
  : '<button type="button" class="btn-link" data-action="username">Pick your username</button>');

/** On the home screen, until a username is picked. */
function nameRowHtml() {
  return `<div id="name-slot" ${username() ? 'hidden' : ''}>${username() ? '' : rowHtml({
    action: 'username', art: NAME_SVG, title: 'Pick your username', line: 'One name for leaderboards, friends and challenges',
  })}</div>`;
}

// ----------------------------------------------------------- friend groups

const FRIENDS_SVG = `
  <svg class="friends-art" viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="17" cy="16" r="6"/><path d="M6 38c0-7 5-12 11-12s11 5 11 12"/>
    <circle cx="33" cy="18" r="5" class="pal"/><path d="M27 29c2-2 4-3 6-3 5 0 9 4 9 11" class="pal"/>
  </svg>`;

const GROUP_ERRORS = {
  name_invalid: 'Please pick a different group name.',
  no_group: "There's no group with that code. Check it and try again.",
  group_full: 'That group is full: groups have up to 50 people.',
  too_many_groups: "You're in 10 groups already. Leave one to join another.",
  too_many_new: "You've made 5 groups today. Try again tomorrow.",
  too_many_tries: 'Too many codes that didn\'t work. Try again in an hour.',
  not_member: "You're not in this group any more.",
  invalid: 'Something went wrong. Try again.',
};

let groupsUi = { view: 'start', code: null, mode: 'daily', error: '', busy: false, board: null, prefill: '' };

function myGroupList() {
  return Array.isArray(store.groups) ? store.groups : [];
}

/** Ask the server which groups this player is in, and redraw the home card. */
async function refreshGroups() {
  try {
    const list = await myGroups();
    if (!Array.isArray(list)) return;
    const before = JSON.stringify(myGroupList());
    store.groups = list.map(({ code, name, nick, members }) => ({ code, name, nick, members }));
    if (JSON.stringify(store.groups) !== before) {
      save();
      const slot = $('#groups-card');
      if (slot) slot.outerHTML = groupsCardHtml();
    }
  } catch {
    /* offline: keep the last list */
  }
}

function groupsCardHtml() {
  const list = myGroupList();
  const rows = list.map((g) => rowHtml({
    action: 'group-open', attrs: `data-code="${esc(g.code)}"`, art: FRIENDS_SVG, title: esc(g.name), line: plural(g.members, 'explorer'),
  }));
  rows.push(list.length
    ? '<p class="row-more"><button type="button" class="btn-link" data-action="groups">Make or join another group</button></p>'
    : rowHtml({ action: 'groups', art: FRIENDS_SVG, title: 'Play with friends', line: "Make a group, share its code, and see each other's daily scores." }));
  return `<div id="groups-card">${rows.join('')}</div>`;
}

/** The dailies a group board can show today: [mode, label]. */
function groupModes() {
  const day = dayNumber();
  return Object.keys(DAILIES).filter((m) => DAILIES[m].pick(day).length).map((m) => [m, DAILIES[m].short]);
}

const inviteLink = (code) => `${location.origin}${location.pathname}?g=${code}`;

function groupsPrivacy() {
  return `
    <details class="account-privacy">
      <summary>Who can see what</summary>
      <p>Only people in the group see its name, who is in it and each member's score for the day. Your answers aren't shown, and nobody outside the group can see it.</p>
      <p>Anyone with the code can join, so share it only with people you know. Groups nobody opens for six months are deleted, and the last person to leave a group deletes it.</p>
    </details>`;
}

function groupsHtml() {
  const u = groupsUi;
  const err = u.error ? `<p class="report-error" role="alert">${esc(u.error)}</p>` : '';
  const asWho = username()
    ? `<p class="small">Your friends will see you as <b translate="no">${esc(username())}</b>.</p>`
    : '<p class="small">Next you pick a username, so your friends know who you are.</p>';
  if (u.view === 'make') {
    return `
      <p>Give your group a name. You get a code to share with your friends.</p>
      <label class="report-field">
        <span>Group name</span>
        <input type="text" id="group-name" maxlength="${GROUP_NAME_MAX}" autocomplete="off" spellcheck="false" placeholder="The Map Club" required>
      </label>
      ${asWho}
      ${err}
      <div class="report-actions">
        <button type="submit" class="btn btn-primary" ${u.busy ? 'disabled' : ''}>${u.busy ? 'Making it…' : 'Make the group'}</button>
        <button type="button" class="btn btn-ghost" data-action="groups-back">Back</button>
      </div>`;
  }
  if (u.view === 'join') {
    return `
      <p>Type the code a friend sent you, or open their invite link.</p>
      <label class="report-field">
        <span>Group code</span>
        <input type="text" id="group-code" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="K7M-4QX" value="${esc(u.prefill)}" required>
      </label>
      ${asWho}
      ${err}
      <div class="report-actions">
        <button type="submit" class="btn btn-primary" ${u.busy ? 'disabled' : ''}>${u.busy ? 'Joining…' : 'Join the group'}</button>
        <button type="button" class="btn btn-ghost" data-action="groups-back">Back</button>
      </div>
      ${groupsPrivacy()}`;
  }
  const g = myGroupList().find((x) => x.code === u.code);
  if (u.view === 'leave' && g) {
    return `
      <p class="lede">Leave ${esc(g.name)}?</p>
      <p>You'll stop seeing its scores, and your name leaves the group. You can join again with the code.${g.members <= 1 ? ' You\'re the last one in it, so the group will be deleted.' : ''}</p>
      ${err}
      <div class="report-actions">
        <button type="button" class="btn btn-danger" data-action="group-leave-confirm" ${u.busy ? 'disabled' : ''}>${u.busy ? 'Leaving…' : 'Leave the group'}</button>
        <button type="button" class="btn btn-ghost" data-action="group-open" data-code="${esc(g.code)}">Stay</button>
      </div>`;
  }
  if (u.view === 'board' && g) {
    const modes = groupModes();
    const tabs = modes.length > 1 ? `
      <div class="segmented group-tabs" role="group" aria-label="Which daily">${modes.map(([m, label]) => `
        <button type="button" class="seg ${m === u.mode ? 'on' : ''}" aria-pressed="${m === u.mode}" data-action="group-mode" data-mode="${m}">${esc(label)}</button>`).join('')}
      </div>` : '';
    let list;
    if (!u.board) list = '<p class="board-note"><span class="spin-compass small" aria-hidden="true"></span>Loading today\'s scores…</p>';
    else if (u.board.error) list = `<p class="board-note">${esc(GROUP_ERRORS[u.board.error] || GROUP_ERRORS.invalid)}</p>`;
    else {
      let rank = 0;
      let prev = null;
      const rows = u.board.rows.map((r, i) => {
        if (r.score == null) return `<li class="${r.me ? 'me' : ''} waiting"><span class="rk"></span><span class="nm">${nameHtml(r.nick)}${r.me ? ' <small>(you)</small>' : ''}</span><span class="tbd">not yet</span></li>`;
        if (r.score !== prev) rank = i + 1;
        prev = r.score;
        return `<li class="${r.me ? 'me' : ''}"><span class="rk">${rank}</span><span class="nm">${nameHtml(r.nick)}${r.me ? ' <small>(you)</small>' : ''}</span><b>${r.score}</b></li>`;
      }).join('');
      const played = u.board.rows.filter((r) => r.score != null).length;
      const mine = u.board.rows.find((r) => r.me);
      const daily = DAILIES[u.mode];
      const done = store[daily.stats].scores[dayNumber()] != null;
      list = `
        <p class="board-beat">${played ? `${plural(played, 'explorer')} of ${fmt(u.board.rows.length)} played today's ${daily.today}.` : 'Nobody has played today\'s yet.'}</p>
        <ol class="board-list group-list">${rows}</ol>
        ${mine && mine.score == null && !done ? `<p class="board-note"><button type="button" class="btn btn-primary btn-small" data-action="group-play" data-mode="${u.mode}">Play today's ${daily.today}</button></p>` : ''}
        ${mine && mine.score == null && done ? '<p class="board-note">Your score will show here once it reaches the leaderboard.</p>' : ''}`;
    }
    return `
      <p class="group-title"><b>${esc(g.name)}</b> <span>${plural(g.members, 'explorer')}</span></p>
      ${groupGoalHtml(u.week)}
      ${tabs}
      ${list}
      ${err}
      <div class="group-invite">
        <span class="eyebrow">Invite friends</span>
        <p class="sync-code group-code">${showGroupCode(g.code)}</p>
        <div class="report-actions">
          <button type="button" class="btn btn-ghost" data-action="group-copy">Copy invite link</button>
          ${navigator.share ? '<button type="button" class="btn btn-ghost" data-action="group-share">Share</button>' : ''}
        </div>
      </div>
      <p class="sync-links">You're <b translate="no">${esc(username() || g.nick)}</b> here. ${nameButton()} · <button type="button" class="btn-link account-delete" data-action="group-leave">Leave group</button></p>
      ${myGroupList().length > 1 ? `<p class="small">Your other groups: ${myGroupList().filter((x) => x.code !== g.code).map((x) => `<button type="button" class="btn-link" data-action="group-open" data-code="${esc(x.code)}">${esc(x.name)}</button>`).join(' · ')}</p>` : ''}
      ${groupsPrivacy()}`;
  }
  return `
    <p>Make a group for your family or friends, share its code, and see everyone's scores on the day's expeditions side by side.</p>
    <ul class="group-points">
      <li>Your friends see your username next to your score.</li>
      <li>No account or email. Up to 50 people a group, and you can be in 10 groups.</li>
    </ul>
    ${err}
    <div class="report-actions">
      <button type="button" class="btn btn-primary" data-action="group-make">Make a group</button>
      <button type="button" class="btn btn-ghost" data-action="group-join">Join with a code</button>
    </div>
    ${groupsPrivacy()}`;
}

function showGroups(patch = {}) {
  groupsUi = { ...groupsUi, ...patch };
  const body = $('#groups-body');
  const typed = {};
  for (const id of ['group-name', 'group-code']) if ($(`#${id}`)) typed[id] = $(`#${id}`).value;
  body.innerHTML = groupsHtml();
  for (const [id, v] of Object.entries(typed)) if ($(`#${id}`) && patch.view === undefined) $(`#${id}`).value = v;
  const t = $('#groups-title');
  const g = myGroupList().find((x) => x.code === groupsUi.code);
  t.textContent = groupsUi.view === 'board' && g ? 'Group scores' : groupsUi.view === 'make' ? 'Make a group'
    : groupsUi.view === 'join' ? 'Join a group' : 'Friends';
}

function openGroups(patch = {}) {
  groupsUi = { view: 'start', code: null, mode: 'daily', error: '', busy: false, board: null, prefill: '', ...patch };
  showGroups({});
  if (!$('#dlg-groups').open) $('#dlg-groups').showModal();
  if (groupsUi.view === 'board') loadGroupBoard();
  else setTimeout(() => $('#groups-body input')?.focus(), 50);
}

async function loadGroupBoard() {
  const { code, mode } = groupsUi;
  try {
    const [from, to] = weekOf(dayNumber());
    const [board, week] = await Promise.all([groupBoard(code, DAILIES[mode].board, dayNumber()), groupWeek(code, from, to).catch(() => null)]);
    if (groupsUi.code !== code || groupsUi.mode !== mode || groupsUi.view !== 'board') return;
    groupsUi.week = week && !week.error ? week : null;
    if (board?.error === 'not_member') {
      store.groups = myGroupList().filter((x) => x.code !== code);
      save();
    } else if (Array.isArray(board?.rows)) {
      // Keep the home card's member count and name up to date.
      store.groups = myGroupList().map((x) => (x.code === code ? { ...x, name: board.name, members: board.rows.length } : x));
      save();
    }
    showGroups({ board: board || { error: 'invalid' } });
  } catch {
    if (groupsUi.code === code) showGroups({ board: { error: 'invalid' }, error: offlineText });
  }
}

// ------------------------------------------------------- weeks and goals

/** The Monday-to-Sunday week a game day falls in: [first day, last day]. */
function weekOf(day) {
  const weekday = new Date(LAUNCH + (day - 1) * 86400000).getUTCDay(); // 0 = Sunday
  const from = day - ((weekday + 6) % 7);
  return [Math.max(1, from), from + 6];
}

// The Monday recap: last week's expeditions, on the home screen every Monday.
const EXPEDITIONS = ['daily', 'hdaily', 'tdaily'];
function lastWeek() {
  const today = dayNumber();
  const [from] = weekOf(today);
  return today === from && from > 1 ? [Math.max(1, from - 7), from - 1] : null;
}

function recapCardHtml() {
  const week = lastWeek();
  if (!week || store.recapSeen === week[0]) return '';
  const [from, to] = week;
  let points = 0;
  const days = new Set();
  let treasures = 0;
  let best = null;
  for (const mode of EXPEDITIONS) {
    for (let d = from; d <= to; d++) {
      const g = store[mode][d];
      if (!g?.results?.length) continue;
      days.add(d);
      for (const r of g.results) {
        points += r.points || 0;
        if (r.tier === 'gem') treasures += 1;
        if (r.answer && (!best || (r.share ?? 1) < (best.r.share ?? 1))) best = { r, p: byId.get(r.id) };
      }
    }
  }
  const named = Object.entries(store.odaily || {}).filter(([d]) => d >= from && d <= to)
    .reduce((n, [, g]) => n + (g.results || []).filter((r) => r.answer).length, 0);
  const found = Object.entries(store.edaily || {}).filter(([d]) => d >= from && d <= to)
    .reduce((n, [, g]) => n + (g.results || []).filter((r) => r.answer).length, 0);
  if (!days.size && !named && !found) return '';
  return `
    <article class="card recap-card enter">
      ${RECAP_SVG}
      <button type="button" class="recap-close" data-action="recap-close" aria-label="Close">×</button>
      <span class="eyebrow">${esc(t('Your week'))}</span>
      <h2>${esc(t('Last week on the trail'))}</h2>
      <div class="recap-stats">
        <div><b>${fmtKm(points * KM_PER_POINT)}</b><span>${esc(t('travelled'))}</span></div>
        <div><b>${fmt(days.size)}</b><span>${esc(t('days out'))}</span></div>
        <div><b>${fmt(treasures)}</b><span>${esc(t('treasures'))}</span></div>
        ${named ? `<div><b>${fmt(named)}</b><span>${esc(t('outlines named'))}</span></div>` : ''}
        ${found ? `<div><b>${fmt(found)}</b><span>${esc(t('lost empires found'))}</span></div>` : ''}
      </div>
      ${best ? `<p class="recap-best">${tierIcon(tierOfResult(best.r).id, 'tinted')}<span>${esc(t('Rarest find:'))} <b>${esc(answerName(best.r, best.p))}</b> <small>${esc(best.p?.text || '')}</small></span></p>` : ''}
      <ul class="recap-groups" id="recap-groups"></ul>
    </article>`;
}
const RECAP_SVG = '<svg class="recap-art" viewBox="0 0 64 64" aria-hidden="true"><path d="M8 50c8-2 10-12 18-14s10 6 18 2 8-14 14-16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="3 4" stroke-linecap="round"/><circle cx="8" cy="50" r="3.2"/><path d="M58 22V9l-7 3 7 3"/></svg>';

/** Last week's place in each group, filled in once the boards load. */
async function fillRecapGroups() {
  const slot = $('#recap-groups');
  const week = lastWeek();
  if (!slot || !week) return;
  const rows = await Promise.all(myGroupList().map((g) => groupWeek(g.code, week[0], week[1]).catch(() => null)));
  if (!slot.isConnected) return;
  slot.innerHTML = rows.filter((w) => w && !w.error && w.rows?.length > 1).map((w) => {
    const place = w.rows.findIndex((r) => r.me) + 1;
    return `<li>${GOAL_SVG}<span>${esc(t('No. {place} of {n} in {group}', { place: fmt(place), n: fmt(w.rows.length), group: w.name }))}${w.reached ? ` · <b>${esc(t('goal reached'))}</b>` : ''}</span></li>`;
  }).join('');
}

/** A group's shared weekly goal: 10,000 km a member on the week's expeditions. */
function groupGoalHtml(w) {
  if (!w) return '';
  const pct = Math.min(100, (w.total / Math.max(1, w.goal)) * 100);
  return `
    <div class="group-goal ${w.reached ? 'reached' : ''}">
      <div class="goal-head">
        ${GOAL_SVG}
        <span><b>${esc(t('Weekly goal'))}</b> ${esc(t('{km} of {goal}', { km: fmtKm(w.total * KM_PER_POINT), goal: fmtKm(w.goal * KM_PER_POINT) }))}</span>
        ${w.goals ? `<span class="goal-badges" title="${esc(t('Weeks the group reached its goal'))}">${GOAL_SVG}×${fmt(w.goals)}</span>` : ''}
      </div>
      <div class="goal-bar" role="progressbar" aria-label="${esc(t('Weekly goal'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><span style="--p:${pct.toFixed(1)}%"></span></div>
      <p class="small">${esc(w.reached ? t('Goal reached this week. The badge is the group’s for good.') : t('Everyone’s daily, history and themed expeditions count, Monday to Sunday.'))}</p>
    </div>`;
}
const GOAL_SVG = '<svg class="goal-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V3.5M6 4h11l-2.5 3.5L17 11H6"/></svg>';

function openGroupBoard(code, mode = null) {
  const daily = mode && isDaily(mode) ? mode : 'daily';
  openGroups({ view: 'board', code, mode: daily });
}

function rememberGroup(g, nick) {
  const list = myGroupList().filter((x) => x.code !== g.code);
  list.push({ code: g.code, name: g.name, nick, members: g.members || 1 });
  store.groups = list;
  save();
  const card = $('#groups-card');
  if (card) card.outerHTML = groupsCardHtml();
}

$('#groups-form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (groupsUi.busy) return;
  if (groupsUi.view === 'make') {
    const name = tidyName($('#group-name')?.value);
    const problem = nameProblem(name, GROUP_NAME_MAX);
    if (problem) return showGroups({ error: `Group name: ${problem}` });
    showGroups({ error: '' });
    needUsername(() => makeOrJoin(() => createGroup(name, username()), 'made'));
  } else if (groupsUi.view === 'join') {
    const code = cleanGroupCode($('#group-code')?.value);
    if (!code) return showGroups({ error: 'A group code has 6 letters and numbers, like K7M-4QX.' });
    showGroups({ error: '' });
    needUsername(() => makeOrJoin(() => joinGroup(code, username()), 'joined'));
  }
});

async function makeOrJoin(send, how) {
  showGroups({ busy: true, error: '' });
  try {
    const res = await send();
    if (/^nick_/.test(res?.error)) {
      // The username this device remembers was taken down: pick a new one first.
      showGroups({ busy: false });
      keepUsername(null);
      return needUsername(() => makeOrJoin(send, how));
    }
    if (res?.error) return showGroups({ busy: false, error: GROUP_ERRORS[res.error] || GROUP_ERRORS.invalid });
    rememberGroup(how === 'made' ? { ...res, members: 1 } : res, username());
    toast(how === 'made' ? 'Group made. Send your friends the invite link.' : `You're in ${res.name}.`);
    openGroupBoard(res.code);
    if (how === 'joined') refreshGroups();
  } catch {
    showGroups({ busy: false, error: offlineText });
  }
}

/** Copy text; false if the browser refused. */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

async function leaveThisGroup() {
  const code = groupsUi.code;
  showGroups({ busy: true, error: '' });
  try {
    await leaveGroup(code);
    store.groups = myGroupList().filter((x) => x.code !== code);
    save();
    const card = $('#groups-card');
    if (card) card.outerHTML = groupsCardHtml();
    toast('You left the group.');
    openGroups();
  } catch {
    showGroups({ busy: false, error: offlineText });
  }
}

/** An invite link (?g=CODE): open the join form with the code filled in. */
function readGroupLink() {
  const params = new URLSearchParams(location.search);
  const code = cleanGroupCode(params.get('g'));
  if (!params.has('g')) return null;
  params.delete('g');
  history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : '') + location.hash);
  return code;
}

// ------------------------------------------------------ yesterday's results

/** Yesterday's dailies this player finished: [mode, saved game]. */
function yesterdayGames() {
  const y = dayNumber() - 1;
  return Object.keys(DAILIES)
    .filter((mode) => !SPEED_MODES.has(mode)) // no rarity to look back on
    .map((mode) => [mode, store[mode][y]])
    .filter(([, g]) => g?.ids?.length && g.idx >= g.ids.length && g.results?.length);
}

function yesterdayCardHtml() {
  const games = yesterdayGames();
  if (!games.length) return '';
  // From the scores at the time: the answer fewest players were expected to give.
  const all = games.flatMap(([, g]) => g.results).filter((r) => r.answer);
  const rarest = all.sort((a, b) => (a.share ?? 1) - (b.share ?? 1))[0];
  return rowHtml({
    action: 'yesterday',
    art: `<svg class="yday-art" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M8 38h32M12 38V20l12-8 12 8v18"/><path d="M20 38v-9h8v9"/><circle cx="35" cy="11" r="5" class="sun"/>
    </svg>`,
    title: "Yesterday's results are in",
    line: rarest ? esc(t('Did anyone else say {name}?', { name: shownName(rarest.answer, kindsOf(byId.get(rarest.id))) })) : 'Now that everyone has played.',
  });
}

/** How yesterday's prompts ended, from the real answer counts. */
async function renderYesterday(mode) {
  const games = yesterdayGames();
  if (!games.length) return renderHome();
  const [m, g] = games.find(([x]) => x === mode) || games[0];
  stopTimer();
  stopCountdown();
  game = null;
  app.innerHTML = loadingHtml('Counting everyone\'s answers…');
  await ensureAtlas(g.ids);
  await loadCounts(g.ids, { maxAge: 0, timeout: 8000 });
  if (game || !app.querySelector('.loading')) return; // the player went somewhere else meanwhile
  let players = 0;
  let found = 0;
  let rarest = null;
  const rows = g.results.map((r) => {
    const p = byId.get(r.id);
    if (!p) return '';
    const groups = liveGroups(p);
    const counts = countsFor(p.id);
    const total = groups.players || 0;
    players = Math.max(players, total);
    const sm = summarize(atlas, ruleFor(p), groups, r.answer ? key(r.answer) : null);
    const said = r.answer && counts ? counts.get(key(r.answer)) || 0 : 0;
    const gemKey = p.rule.gem ? key(p.rule.gem) : null;
    const gemN = gemKey && counts ? counts.get(gemKey) || 0 : 0;
    const kinds = kindsOf(p);
    if (r.answer && total && (!rarest || said / total < rarest.share)) rarest = { name: answerName(r, p), said, total, share: said / total };
    if (r.tier === 'gem') found += 1;
    // With real players, "most said" is the real count; before that, the estimate.
    let top = sm.top[0];
    if (total && counts) {
      let best = null;
      for (const [k, n] of counts) if (groups.has(k) && (!best || n > best[1])) best = [k, n];
      if (best) top = { name: groups.get(best[0]).name, e: groups.get(best[0]).e, share: best[1] / total };
    }
    const tier = tierOfResult(r);
    return `
      <li class="yday-row" data-tier="${tier.id}">
        <div class="yday-q"><span class="cat-tag">${catIcon(p.cat)}${esc(CATEGORIES[p.cat].label)}</span><b>${esc(p.text)}</b></div>
        <div class="yday-you">
          ${tierIcon(tier.id, 'tinted')}
          <span>${r.answer
    ? `You said <b>${esc(answerName(r, p))}</b>${total ? `: ${said <= 1 ? 'nobody else did' : `${plural(said - 1, 'other player')} did too`} <small>(${said && total ? oddsShort(said / total) : 'new'})</small>` : ''}`
    : '<i>No answer</i>'}</span>
          <em>${r.points} pts</em>
        </div>
        <div class="yday-more">
          ${top ? `<span>Most said: <b>${esc(top.e ? shown(top.e) : shownName(top.name, kinds))}</b> ${total ? `(${fmtPct(top.share)})` : ''}</span>` : ''}
          ${p.rule.gem ? `<span>${tierIcon('gem', 'tinted')} Treasure: <b>${esc(shownName(p.rule.gem, kinds))}</b>${total ? (gemN ? `, dug up by ${plural(gemN, 'player')}` : '. Nobody dug it up') : ''}</span>` : ''}
        </div>
      </li>`;
  }).join('');
  const tabs = games.length > 1 ? `<div class="segmented" role="group" aria-label="Which daily">${games.map(([x]) => `
    <button type="button" class="seg ${x === m ? 'on' : ''}" data-action="yesterday" data-mode="${x}" aria-pressed="${x === m}">${DAILIES[x].label}</button>`).join('')}</div>` : '';
  const total = sum(g.results.map((r) => r.points));
  app.innerHTML = `
    <section class="screen yday">
      <button class="btn-link back-link" data-action="home">← Back to today</button>
      <div class="hero">
        <span class="eyebrow">${esc(DAILIES[m].title)} #${DAILIES[m].num(dayNumber() - 1)} · how it ended</span>
        <h1>Yesterday's results</h1>
        <p>${players ? `<span>${plural(players, 'explorer')} played.</span> ` : ''}<span>You scored <b>${total}</b>${found ? ` and dug up ${plural(found, 'treasure')}` : ''}.</span>${rarest && rarest.said <= Math.max(3, rarest.total * 0.02)
    ? ` <span>Your rarest find was <b>${esc(rarest.name)}</b>: ${rarest.said <= 1 ? 'nobody else said it' : `only ${plural(rarest.said - 1, 'other player')} said it`}.</span>` : ''}</p>
      </div>
      ${tabs}
      <ol class="yday-list">${rows}</ol>
      ${players ? '' : '<p class="meta">No player counts could be loaded, so this shows the estimates.</p>'}
      <button class="btn btn-primary" data-action="home">On to today's expedition</button>
    </section>`;
  window.scrollTo({ top: 0 });
}

function oddsShort(share) {
  if (share >= 0.095) return fmtPct(share);
  if (share >= 0.001) return `1 in ${fmt(Math.round(1 / share))}`;
  return 'under 1 in 1,000';
}

const STOPWATCH_SVG = `
  <svg class="stopwatch" viewBox="0 0 64 64" aria-hidden="true">
    <rect x="26" y="4" width="12" height="6" rx="2" />
    <path d="M32 10v5M47 16l4-4" />
    <circle cx="32" cy="38" r="22" />
    <path class="sw-face" d="M32 38 32 22" />
    <path class="sw-sweep" d="M32 38 L32 16 A22 22 0 0 1 52.4 30 Z" />
  </svg>`;

let blitz = null; // js/blitz.js's open screen, if that's where the player is

/** Everything the Blitz screens need from the game around them. */
const blitzCtx = {
  app, esc, fmt, shown, confetti, playerName,
  stopwatch: STOPWATCH_SVG,
  icon: catIcon,
  tierIcon: (id) => tierIcon(id, 'tinted'),
  label: (cat) => CATEGORIES[cat].label,
  placeholder: (p) => placeholderFor(p),
  prompts: () => prompts,
  prompt: (id) => byId.get(id),
  day: () => dayNumber(),
  best: () => store.blitz,
  seen: () => store.blitzSeen,
  keepSeen(list) {
    store.blitzSeen = list;
    save();
  },
  load: (p) => Promise.all([prepareAnswers(p), loadCounts([p.id], { timeout: 2000 })]),
  groups: (p) => liveGroups(p),
  judge: (p, guess) => judgeGuess(p, guess),
  rate: (p, e, groups) => scoreAnswer(atlas, ruleFor(p), e, groups),
  wrong: (p, guess, m) => wrongText(p, guess, m),
  refused(p, guess, m) {
    if (m.status === 'wrong' || m.status === 'unknown') submitRejected(p, guess);
  },
  stamp: (p, finds) => stampAnswers(finds, p),
  describe: (e) => describeShown(e),
  gem: (p) => (p.rule.gem ? groupsFor(p).get(key(p.rule.gem))?.e : null),
  /** The best-known answers that aren't in `had`. */
  common: (p, groups, had, n) => [...groups.values()].filter((g) => !had.has(g.e.k)).sort((a, b) => b.w - a.w).slice(0, n).map((g) => g.e),
  everyAnswer: (result) => openAllAnswers(result),
  share: (text, query) => shareLink(text, `${siteUrl()}?${query}`),
};

async function openBlitz(friend = null) {
  stopTimer();
  stopCountdown();
  dropMap();
  game = null;
  app.innerHTML = loadingHtml('Unfolding the map…');
  const { openBlitz: open } = await blitzModule();
  if (game || !app.querySelector('.loading')) return; // the player went somewhere else meanwhile
  blitz = open(blitzCtx, friend);
}

/** A friend's Blitz challenge in the address: the same question, and a score to beat. */
async function readBlitzLink() {
  const text = new URLSearchParams(location.search).get('b');
  if (!text) return null;
  history.replaceState(null, '', location.pathname + location.hash);
  const { decodeBlitz } = await blitzModule();
  const c = decodeBlitz(text, (id) => byId.get(id)?.blitz);
  if (!c) toast("That challenge link doesn't work. It may be cut short or from a newer version.");
  return c;
}

/** The best Blitz score in any topic. */
const topBlitz = () => Math.max(0, ...Object.values(store.blitz).map((b) => b[0]));

/** How many answers the atlas has; until they're all in, the count from the last full build. */
const atlasSize = () => Math.max(atlas ? atlas.parts.reduce((n, p) => n + p.entities.length, 0) : 0, 140000);

/** Streak, freezes held and frozen days for one daily, worked out from the days played. */
function streakOf(mode = 'daily') {
  return streakState(Object.keys(store[DAILIES[mode].stats].scores || {}), dayNumber());
}

function currentStreak(mode = 'daily') {
  return streakOf(mode).current;
}

const ICE_SVG = `
  <svg class="ice" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5"/>
    <path d="M9.6 4.2 12 6.3l2.4-2.1M9.6 19.8 12 17.7l2.4 2.1M4.3 10.6l3.1-.6-1-3M19.7 13.4l-3.1.6 1 3M4.3 13.4l3.1.6-1 3M19.7 10.6l-3.1-.6 1-3"/>
  </svg>`;

function freezeHtml(mode = 'daily') {
  const { bank } = streakOf(mode);
  if (!bank) return '';
  return `<em class="freeze" title="A streak freeze saves your streak if you miss a day">${ICE_SVG}${bank} freeze${bank === 1 ? '' : 's'}</em>`;
}

// ---------------------------------------------------------- explorer rank

// Expeditions only: the Outline daily and Lost empires score speed, not distance.
const myKm = () => lifetimeKm(...Object.entries(DAILIES).filter(([m]) => !SPEED_MODES.has(m)).map(([, d]) => store[d.stats].scores));

function rankLineHtml() {
  const km = myKm();
  const r = explorerRank(km);
  return rowHtml({
    action: 'passport', cls: 'rank-row', art: rankInsignia(r.level),
    title: username() ? nameHtml(username()) : esc(r.rank.name),
    line: `<span class="row-kind">${username() ? esc(t(r.rank.name)) : 'Explorer rank'}</span> <span>${r.next ? esc(t('{km} to {rank}', { km: fmtKm(r.toNext), rank: t(r.next.name) })) : 'Top rank'}</span>`,
    end: `<span class="row-end">${fmtKm(km)}</span>`,
  });
}

function rankCardHtml() {
  const km = myKm();
  const r = explorerRank(km);
  const ladder = EXPLORER_RANKS.map((x, i) => `
    <li class="${i + 1 < r.level ? 'past' : i + 1 === r.level ? 'now' : ''}">${rankInsignia(i + 1)}<b>${esc(x.name)}</b><span>${x.km ? fmtKm(x.km) : 'Trailhead'}</span></li>`).join('');
  return `
    <div class="pp-holder">
      <span class="eyebrow">Name</span>
      ${username() ? `<b translate="no">${esc(username())}</b>` : ''} ${nameButton()} ${loginButton()}
    </div>
    <section class="rank-card">
      ${rankInsignia(r.level)}
      <div class="rank-main">
        <span class="eyebrow">Explorer rank ${r.level} of ${EXPLORER_RANKS.length}</span>
        <h3>${esc(r.rank.name)}</h3>
        <p>${esc(r.rank.note)}</p>
        <div class="rank-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(r.progress * 100)}" aria-label="Progress to the next rank"><span style="width:${(r.progress * 100).toFixed(1)}%"></span></div>
        <p class="rank-km"><b>${fmtKm(km)}</b> travelled on daily expeditions${r.next ? ` · ${fmtKm(r.toNext)} to <b>${esc(r.next.name)}</b>` : ''}</p>
      </div>
    </section>
    <details class="rank-ladder"><summary>All explorer ranks</summary><ol>${ladder}</ol></details>`;
}

/** Tell the player once when a freeze has saved one of their streaks. */
function noticeFreezes() {
  store.freezeSeen ||= {};
  for (const mode of Object.keys(DAILIES)) {
    const st = streakOf(mode);
    const used = st.frozen.at(-1);
    if (!used || !st.current || (store.freezeSeen[mode] || 0) >= used) continue;
    store.freezeSeen[mode] = used;
    save();
    const name = mode === 'daily' ? '' : `${DAILIES[mode].short} `;
    setTimeout(() => toast(`A streak freeze saved your ${st.current}-day ${name}streak.`), 700);
    return;
  }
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
  // Rounds for speed score right answers, not distance: they show how many there are.
  const named = isSpeedGame() ? game.results.filter((r) => r.answer).length : null;
  return `
    <div class="hud" id="hud">
      ${named != null
    ? `<div class="hud-km"><b id="hud-named">${fmt(named)}</b><span>${esc(t(game.ids.some((id) => isEmpire(byId.get(id))) ? 'correct' : 'named'))}</span></div>`
    : `<div class="hud-km"><b id="hud-km">${fmtKm(km)}</b><span id="hud-region">${esc(regionAt(km).name)}</span></div>`}
      <div class="hud-mid">
        <span class="eyebrow">${label}</span>
        <div class="legs" aria-hidden="true">${legsHtml()}</div>
      </div>
      <div class="hud-score"><b id="hud-score">${score}</b><span>${t('points')}</span></div>
    </div>`;
}

/** What the answer box asks for: a place, a person, or an event. */
function placeholderFor(p) {
  const kinds = p.rule.kinds;
  if (isOutline(p)) return 'Type a country…';
  if (isEmpire(p)) return 'Type a country or empire…';
  if (kinds.every((k) => k === 'person')) return 'Type a name…';
  if (kinds.every((k) => k === 'battle' || k === 'war' || k === 'event')) return 'Type an answer…';
  if (p.cat === 'history' && kinds.every((k) => k === 'pastcountry')) return 'Type a country or empire…';
  return 'Type a place…';
}

function renderPlay(keepScroll = false) {
  stopCountdown();
  stopTimer();
  dropMap();
  journey = null;
  hold = null;
  const p = byId.get(game.ids[game.idx]);
  const byMap = onMap(p) && mapsIn(p);
  // A map question's clock starts 10 seconds higher (once, even if the page is reloaded).
  if (byMap && !game.extended && game.timeLeft >= ROUND_SECONDS - 0.01) {
    game.timeLeft = roundTotal(p);
    game.extended = true;
  }
  const total = byMap ? roundTotal(p) : ROUND_SECONDS;
  const practice = game.mode === 'practice';
  const otd = game.mode === 'otd' ? game.otd : null;
  const label = practice ? 'Practice round' : otd ? 'On this day · bonus'
    : `${isDaily(game.mode) ? `${DAILIES[game.mode].short} #${dailyNum()}` : game.mode === 'challenge' ? 'Challenge' : game.mode === 'efree' ? 'Lost empires' : 'Free roam'} · ${game.idx + 1} of ${game.ids.length}`;
  const score = pointsSoFar();
  app.innerHTML = `
    <section class="screen play">
      ${hudHtml(score * KM_PER_POINT, score, label)}
      ${practice ? `
      <aside class="coach enter" aria-label="How to play">
        <span class="coach-step">Practice round</span>
        <p><b>Name any country in Europe.</b> Famous answers like <em>France</em> score a few points. The fewer players who would think of yours, the farther it travels and the more it scores.</p>
        <p class="coach-links"><button class="btn-link" type="button" data-action="practice-skip">Skip practice</button> <button class="btn-link" type="button" data-action="practice-login">I have a login</button></p>
      </aside>` : ''}
      ${otd ? `
      <aside class="coach otd-note enter" aria-label="On this day">
        <span class="coach-step">On this day · ${esc(otd.date)}</span>
        <p>${otd.began ? 'Began on this day' : 'On this day'} in ${localYear(otd.year)}: <b>${esc(otd.name)}</b>. Here's a bonus question about it. It doesn't count towards your score or streak.</p>
      </aside>` : ''}
      <article class="card prompt-card enter">
        ${markFor(p)}
        <div class="prompt-meta">
          <span class="cat-tag">${catIcon(p.cat)}${esc(CATEGORIES[p.cat].label)}</span>
          ${isSummit() ? `<span class="summit-tag">${SUMMIT_SVG}Summit · counts double</span>` : ''}
          ${game.mode === 'free' && hotOn() && game.hot >= HOT_RUN - 1 ? `<span class="hot-tag">${FLAME_SVG}${esc(game.hot >= HOT_RUN ? t('Hot streak ×{n}', { n: game.hot }) : t('One more rare answer for a hot streak'))}</span>` : ''}
          ${isSpeed(p) ? '' : `<span class="answer-count">${fmt(p.n)} valid answer${p.n === 1 ? '' : 's'}</span>`}
        </div>
        <h1 class="prompt-text" id="prompt-text" tabindex="-1">${esc(p.find ? stateName(p.text) : p.text)}</h1>
        ${[p.hint, p.clue, ...empireHints(p)].filter(Boolean).map((h) => `<p class="prompt-hint">${esc(h)}</p>`).join('')}
        ${pictureHtml(p)}
        <div id="round">
          <div class="route" id="route" role="timer" aria-label="Time left">
            <div class="route-track"></div>
            <div class="route-fill" id="route-fill"></div>
            <div class="route-pin" id="route-pin"></div>
          </div>
          <div class="timer-row"><span id="timer-label">Time left</span><span class="secs" id="secs">${Math.ceil(game.timeLeft)} s</span></div>
          ${byMap ? (p.find ? findRoundHtml() : mapRoundHtml()) : `
          <form class="guess-form" id="guess-form" autocomplete="off">
            <label class="sr-only" for="guess">Your answer</label>
            <input class="guess-input" id="guess" name="guess" type="text" aria-describedby="prompt-text" placeholder="${placeholderFor(p)}"
              autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="60">
            <button class="btn btn-primary" type="submit">Go</button>
          </form>`}
          <p class="feedback" id="feedback" aria-live="polite"></p>
          <ul class="tried" id="tried" aria-label="Answers that didn't count">${game.guesses.map((g) => triedHtml(p, g)).join('')}</ul>
          <div class="play-foot">
            <button class="btn-link" type="button" data-action="giveup">Give up on this one</button>
          </div>
        </div>
      </article>
    </section>`;
  // The map behind the question arrives with the world map if it isn't loaded yet.
  if (!worldReady()) {
    loadWorld(worldUrl()).then(() => {
      const card = $('.prompt-card');
      if (card && byId.get(game?.ids?.[game.idx]) === p && !card.querySelector('.card-mark')) card.insertAdjacentHTML('afterbegin', markFor(p));
    }, () => {});
  }
  const place = $('.pic-place .locator');
  if (place) setTimeout(() => zoomLocator(place, 1500), 900);
  // Start at the top (after an answer, next() scrolls up smoothly instead).
  if (!keepScroll) window.scrollTo({ top: 0 });
  if (byMap) {
    if (p.find) mountPast(p);
    else mountMap(p);
    $('#prompt-text').focus({ preventScroll: true });
  } else {
    const input = $('#guess');
    input.focus({ preventScroll: true });
    $('#guess-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      onGuess(input.value);
    });
  }
  liveRound = true;
  // A fresh prompt gets a few seconds to read it before the clock runs. Answers
  // typed during the count still count.
  if (game.timeLeft >= total - 0.01) runCountdown(() => startTimer(game.timeLeft, total), total);
  else startTimer(game.timeLeft, total);
  // Fetch other players' answers for this and the coming prompts (kept for a minute).
  loadCounts(game.ids.slice(game.idx));
  if (!isSpeed(p)) prepareAnswers(p).catch(() => {}); // asked for again when a guess is made
  else if (isEmpire(p)) nextRounds();
  bringTheRest();
  if (game.ids.some((id) => byId.get(id)?.show?.outline)) loadShapes(shapesUrl()).catch(() => {});
}

function runCountdown(then, total = ROUND_SECONDS) {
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
    secs.textContent = `${total} s`;
    sfx.countdown(n);
    n -= 1;
    countTimer = setTimeout(step, 800);
  };
  step();
}

function startTimer(seconds, totalSeconds = ROUND_SECONDS) {
  stopTimer();
  const total = totalSeconds * 1000;
  roundDeadline = performance.now() + seconds * 1000;
  if (hold) hold.since = performance.now(); // a guess made during the 3-2-1 is still being looked up
  const route = $('#route');
  const fill = $('#route-fill');
  const pin = $('#route-pin');
  const secs = $('#secs');
  let lastWhole = null;
  const tick = () => {
    if (hold) {
      timer = requestAnimationFrame(tick);
      return;
    }
    const left = Math.max(0, roundDeadline - performance.now());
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

// ------------------------------------------------------------ map rounds

let tapCtl = null; // the live map of a map question
let mapPlaceList = null;

function dropMap() {
  tapCtl?.destroy();
  tapCtl = null;
}

/** Everything the map can pick: every country, and the territories it draws. */
function mapPlaces() {
  if (mapPlaceList) return mapPlaceList;
  const world = worldData();
  mapPlaceList = [...atlas.countryBy2.values()]
    .filter((e) => e.kind === 'country' || (e.kind === 'territory' && world.countries[e.a2]))
    .map((e) => ({ a2: e.a2, name: shown(e), en: e.name, lon: e.lon, lat: e.lat, island: !e.borders?.length }))
    .sort((a, b) => a.name.localeCompare(b.name, locale()));
  return mapPlaceList;
}

function mapRoundHtml() {
  const options = mapPlaces().map((c) => `<option value="${c.a2}">${esc(c.name)}</option>`).join('');
  return `
          <div class="tm-wrap">
            <div class="tm-frame">
              <div class="tm-host" id="tm-host"></div>
              <div class="tm-bar">
                <p class="tm-picked" id="tm-picked" aria-live="polite">Tap a country to pick it</p>
                <button class="btn btn-primary" id="tm-dig" type="button" data-action="map-dig" disabled>Dig here</button>
              </div>
            </div>
            <p class="tm-help">Drag to move. Pinch, scroll or use + and − to zoom. Tiny countries have a ring.</p>
            <details class="tm-list">
              <summary>Choose from a list instead</summary>
              <label class="sr-only" for="tm-select">Country</label>
              <select id="tm-select"><option value="">${esc(t('Choose a country…'))}</option>${options}</select>
            </details>
          </div>`;
}

function mountMap(p) {
  // As tall as the screen allows under the prompt, so Dig here stays in view.
  const frame = $('.tm-frame');
  const top = frame.getBoundingClientRect().top + window.scrollY;
  frame.style.height = `${Math.round(Math.min(480, Math.max(260, window.innerHeight - top - 12)))}px`;
  const host = $('#tm-host');
  tapCtl = tapMap(host, { world: worldData(), places: mapPlaces(), project, start: p.view ? viewBox(p.view) : null, onPick: mapPicked });
  // A reloaded round shows the countries already tried.
  for (const g of game.guesses) {
    const c = mapPlaces().find((x) => key(x.name) === key(g));
    if (c) tapCtl.markWrong(c.a2);
  }
  $('#tm-select').addEventListener('change', (ev) => {
    if (ev.target.value) tapCtl?.choose(ev.target.value);
  });
}

function mapPicked(a2) {
  const c = mapPlaces().find((x) => x.a2 === a2);
  const tried = game.guesses.some((g) => key(g) === key(c.en));
  $('#tm-picked').innerHTML = tried ? `<b>${esc(c.name)}</b> · already tried` : `<b>${esc(c.name)}</b>`;
  $('#tm-dig').disabled = tried;
  const sel = $('#tm-select');
  if (sel && sel.value !== a2) sel.value = a2;
}

function onMapDig() {
  const a2 = tapCtl?.picked;
  if (!a2 || !liveRound || (hold && !hold.stuck)) return;
  if (!hold && roundDeadline !== null && performance.now() >= roundDeadline) {
    endRound(null, 'time');
    return;
  }
  const p = byId.get(game.ids[game.idx]);
  if (!answersIn(p)) {
    judgeLater(p, onMapDig);
    return;
  }
  const e = atlas.countryBy2.get(a2);
  if (!e || game.guesses.some((g) => key(g) === key(e.name))) return;
  if (ruleFor(p).test(e)) {
    endRound({ status: 'correct', e, via: 'map' }, 'answer', e.name);
    return;
  }
  game.guesses.push(e.name);
  persist();
  let msg = t(e.kind === 'territory' ? '{name} is a territory, not an independent country.' : "{name} doesn't fit. Try another country.", { name: shown(e) });
  const note = (WRONG_NOTES[p.id] || WRONG_NOTES[p.of])?.[e.k ?? key(e.name)];
  if (note) msg += ` ${t(note)}`;
  const feedback = $('#feedback');
  feedback.textContent = msg;
  feedback.className = 'feedback bad';
  $('#tried').insertAdjacentHTML('beforeend', `<li>${esc(shown(e))}</li>`);
  tapCtl.markWrong(a2);
  $('#tm-picked').textContent = 'Tap another country';
  $('#tm-dig').disabled = true;
  const frame = $('.tm-frame');
  frame.classList.remove('shake');
  void frame.offsetWidth;
  frame.classList.add('shake');
  sfx.wrong();
}

/** What a Lost empires round says about its state: when, and roughly where. */
function empireHints(p) {
  if (!isEmpire(p)) return [];
  const { k, i } = p.empire;
  const conts = k.split(' ').filter(Boolean);
  const where = conts.length && conts.length < 3 ? conts.map((c) => t(CONTINENTS[c])).join(' / ') : '';
  return [
    p.find ? t('Find it on this map of {year} and tap it.', { year: eraYear(p.year) })
      : [t('Its borders in {year}', { year: eraYear(p.year) }), where].filter(Boolean).join(' · '),
    i && t('A small island nation'),
  ];
}

/** Fetch the rounds after this one, one at a time. */
async function nextRounds() {
  for (const id of game.ids.slice(game.idx + 1)) await mapsFor(byId.get(id));
}

const triesLeft = () => MAX_TAPS - game.guesses.length;
const triesText = () => (triesLeft() === 1 ? t('Last try') : t('{n} tries left', { n: fmt(triesLeft()) }));

function findRoundHtml() {
  return `
          <div class="tm-wrap">
            <div class="tm-frame">
              <div class="tm-host" id="tm-host"></div>
              <div class="tm-bar"><p class="tm-picked" id="tm-picked" aria-live="polite">${esc(triesText())}</p></div>
            </div>
            <p class="tm-help">Drag to move. Pinch, scroll or use + and − to zoom.</p>
          </div>`;
}

function mountPast(p) {
  const frame = $('.tm-frame');
  const top = frame.getBoundingClientRect().top + window.scrollY;
  frame.style.height = `${Math.round(Math.min(520, Math.max(280, window.innerHeight - top - 12)))}px`;
  const shapes = past.yearShapes(p);
  tapCtl = tapMap($('#tm-host'), {
    world: worldData(), past: shapes, project, start: p.find.view ? viewBox(p.find.view) : null,
    label: t('The world in {year}.', { year: eraYear(p.year) }),
    onPick: (i) => onPastTap(p, i),
    onLand: () => {
      if (liveRound) $('#tm-picked').textContent = t('No known state held that land in {year}.', { year: eraYear(p.year) });
    },
  });
  // A reloaded round shows what was already tapped.
  for (const g of game.guesses) shapes.forEach(([name], i) => { if (name === g) tapCtl.markWrong(i); });
}

function onPastTap(p, i) {
  if (!liveRound) return;
  if (roundDeadline !== null && performance.now() >= roundDeadline) {
    endRound(null, 'time');
    return;
  }
  const shapes = past.yearShapes(p);
  const [name] = shapes[i];
  if (p.find.shapes.includes(i) || name === p.empire.n) {
    endRound({ status: 'correct', via: 'map' }, 'answer', name);
    return;
  }
  if (game.guesses.includes(name)) return;
  game.guesses.push(name);
  persist();
  tapCtl.markWrong(i);
  tapCtl.name(i, stateName(name), { cls: 'no' });
  sfx.wrong();
  if (triesLeft() <= 0) {
    endRound(null, 'taps');
    return;
  }
  $('#tm-picked').innerHTML = `<b>${esc(stateName(name))}</b> · ${esc(triesText())}`;
  const frame = $('.tm-frame');
  frame.classList.remove('shake');
  void frame.offsetWidth;
  frame.classList.add('shake');
}

// Well-known traps, explained when someone falls in.
const WRONG_NOTES = {
  'c-equator': {
    equatorialguinea: 'Despite its name, the Equator misses its land and coastal waters: the line runs between its mainland and the island of Annobón.',
  },
};

/** Self-declared states the atlas counts as part of the country they left, as the game's languages spell them. */
const BROKE_AWAY = new Set(`transnistria|transnístria|transnistrie|transnistrien|pridnestrovie|приднестровье|υπερδνειστερία|ट्रांसनिस्त्रिया|טרנסניסטריה
abkhazia|abjasia|abecásia|abkhazie|abchasien|абхазия|αμπχαζία|अबखाज़िया|אבחזיה
south ossetia|osetia del sur|ossétia do sul|ossétie du sud|südossetien|ossetia selatan|южная осетия|νότια οσετία|दक्षिण ओसेशिया|דרום אוסטיה|דרום אוסטייה
northern cyprus|north cyprus|turkish republic of northern cyprus|trnc|chipre del norte|chipre do norte|chypre du nord|nordzypern|siprus utara|северный кипр|βόρεια κύπρος|उत्तरी साइप्रस|צפון קפריסין
somaliland|somalilandia|somalilândia|сомалиленд|σομαλιλάνδη|सोमालीलैंड|סומלילנד`.split(/[|\n]/).map(key));

function onGuess(raw) {
  const guess = raw.trim();
  const input = $('#guess');
  const feedback = $('#feedback');
  if (!guess || !liveRound) return;
  if (hold && !hold.stuck) return; // still looking up the last one
  if (!hold && roundDeadline !== null && performance.now() >= roundDeadline) {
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
  if (!answersIn(p)) {
    judgeLater(p, () => onGuess(guess));
    return;
  }
  const m = isOutline(p) ? matchOutline(atlas, ruleFor(p), guess) : isEmpire(p) ? judgeEmpire(p, guess) : judgeGuess(p, guess);
  if (m instanceof Promise) lookFurther(p, guess, m);
  else settleGuess(p, guess, m);
}

function settleGuess(p, guess, m) {
  if (m.status === 'empty') return;
  if (m.status === 'correct') endRound(m, 'answer', guess);
  else rejectGuess(p, guess, m);
}

function judgeEmpire(p, guess) {
  const m = matchEmpire(atlas, p, ruleFor(p), guess);
  // Its name as the game shows it always counts, whatever the atlas knows.
  return m.status !== 'correct' && key(guess) === key(stateName(p.empire.n)) ? { status: 'correct', via: 'exact' } : m;
}

/**
 * What a guess comes to: a match, or a promise of one when a smaller place of
 * that name has to be looked for first (js/more.js).
 */
function judgeGuess(p, guess) {
  const rule = ruleFor(p);
  const m = matchGuess(atlas, rule, guess);
  // Nothing of that name fits: one last look for a misspelt answer.
  const last = (x) => (x.status === 'unknown' && matchLoosely(atlas, rule, guess)) || x;
  if (m.status === 'empty' || m.status === 'excluded') return m;
  // Not refused before the towns are in: the clock waits (lookFurther).
  if (m.status !== 'correct' && townsToCome(p)) {
    return Promise.race([addFile('cities'), new Promise((_, late) => setTimeout(late, 6000))]).then(() => judgeGuess(p, guess), () => last(m));
  }
  // The country on the flag itself: not a village of that name, nor a slip on a city.
  if (namesPictured(p, guess) && (m.status !== 'correct' || m.via === 'fuzzy')) return { status: 'near', e: pictureCountry(p) };
  // "Lanta" is one letter from Lantau, but an island in its own right; "Shaver Lake" isn't Silver Lake.
  const k = key(guess);
  const sure = m.status === 'correct' && !(m.via === 'fuzzy' && (k.length <= 7 || editDistance(k, key(m.label || m.e.name), 2) > 1));
  if (sure || !moreApplies(p)) return last(m);
  return lookUp(atlas, rule, guess).then((found) => {
    if (m.status === 'correct') return found?.status === 'correct' && found.via === 'exact' ? found : m;
    if (found?.status === 'correct') return found;
    return last(m.status === 'unknown' && found ? found : m);
  });
}

/**
 * Stop the clock while something is looked up, so a slow connection costs no
 * time. Returns a function that starts it again and says whether the round is
 * still on: the player may have given up, or left.
 */
function holdClock() {
  const mine = { since: hold?.since ?? performance.now() };
  hold = mine;
  return () => {
    if (hold !== mine) return false;
    hold = null;
    if (!liveRound) return false;
    if (roundDeadline !== null) roundDeadline += performance.now() - mine.since;
    return true;
  };
}

/** A guess came before all of this question's answers were in: wait for them, with the clock stopped, then judge it. */
async function judgeLater(p, judge) {
  const feedback = $('#feedback');
  const release = holdClock();
  const mine = hold;
  feedback.className = 'feedback';
  feedback.textContent = t('The answers are still loading. The clock waits for them.');
  try {
    await answersFor(p);
  } catch {
    if (hold !== mine || !feedback.isConnected) return;
    feedback.className = 'feedback bad';
    feedback.textContent = t("Couldn't load the answers. Check your connection and try again. The clock waits.");
    mine.stuck = true; // the next try may go ahead
    return;
  }
  if (!release() || !feedback.isConnected) return;
  feedback.textContent = '';
  judge();
}

/** Wait for a guess that is being looked up (`verdict`, a promise), with the clock stopped. */
async function lookFurther(p, guess, verdict) {
  const feedback = $('#feedback');
  const release = holdClock();
  const slow = setTimeout(() => {
    feedback.textContent = t('Checking the smaller places…');
    feedback.className = 'feedback';
  }, 250);
  const m = await verdict;
  clearTimeout(slow);
  if (release() && feedback.isConnected) settleGuess(p, guess, m);
}

const HEAD = ['Head {km} north.', 'Head {km} north-east.', 'Head {km} east.', 'Head {km} south-east.', 'Head {km} south.', 'Head {km} south-west.', 'Head {km} west.', 'Head {km} north-west.'];
const WAY_SVG = (deg) => `<svg class="way" viewBox="0 0 24 24" style="transform:rotate(${Math.round(deg)}deg)" aria-hidden="true"><path d="M12 3 5.5 20 12 16.4 18.5 20z"/></svg>`;

const roundKm = (km) => {
  const step = km < 1000 ? 10 : 50;
  return fmtKm(Math.max(10, Math.round(km / step) * step));
};

/** From a wrong country to the one behind the outline: how far, and which way. */
function wayFrom(p, e) {
  const c = pictureCountry(p);
  if (!c || !e || e.lat == null || c.lat == null) return null;
  const way = wayTo(e, c);
  return { ...way, km: roundKm(way.km), next: !!c.borders?.includes(e.a3) };
}

/** A guess that didn't count. An outline's also points the way. */
function triedHtml(p, guess, m = null) {
  if (p.find) return `<li>${esc(stateName(guess))}</li>`;
  if (isEmpire(p)) {
    const r = m || judgeEmpire(p, guess);
    const way = r.status === 'wrong' && wayToEmpire(atlas, empires, p, r.e);
    if (way && !way.here) return `<li class="with-way"><s>${esc(shown(r.e))}</s> ${WAY_SVG(way.bearing)} ${esc(roundKm(way.km))}</li>`;
  }
  if (isOutline(p)) {
    const r = m || matchOutline(atlas, ruleFor(p), guess);
    const way = r.status === 'wrong' && wayFrom(p, r.e);
    if (way) return `<li class="with-way"><s>${esc(shown(r.e))}</s> ${WAY_SVG(way.bearing)} ${esc(way.km)}</li>`;
  }
  return `<li>${esc(guess)}</li>`;
}

/** On a picture question: is this the pictured country's own name, or (with `slips`) a misspelling of it? */
function namesPictured(p, guess, slips = false) {
  const c = isPicturePrompt(p) ? pictureCountry(p) : null;
  return !!c && isNameOf(c, guess, slips);
}

/** The right country, where one of its cities or neighbours is wanted. Iraq is no slip on Iran: only a name nothing goes by can be one. */
const foundPictured = (p, guess, m) => isPicturePrompt(p)
  && (m.status === 'near' || (m.status === 'wrong' && m.e === pictureCountry(p)) || (m.status === 'unknown' && namesPictured(p, guess, true)));

function rejectGuess(p, guess, m) {
  const input = $('#guess');
  const feedback = $('#feedback');
  if (m.status === 'near' || foundPictured(p, guess, m)) {
    // The right place, or the right country: a nudge, not a miss.
    feedback.textContent = !isPicturePrompt(p) ? t('Right place. Which state was here in {year}?', { year: eraYear(p.year) })
      : t(p.rule.where.borders ? 'Right country. Now name one that borders it.' : 'Right country. Now name a city in it.');
    feedback.className = 'feedback near';
    input.value = '';
    return;
  }
  if ((m.status === 'wrong' || m.status === 'unknown') && !isSpeed(p)) submitRejected(p, guess);
  if (m.status === 'wrong') readAs.set(`${p.id}|${key(guess)}`, m.e);
  game.guesses.push(guess);
  persist();
  feedback.textContent = wrongText(p, guess, m);
  feedback.className = 'feedback bad';
  $('#tried').insertAdjacentHTML('beforeend', triedHtml(p, guess, m));
  input.classList.remove('shake');
  void input.offsetWidth;
  input.classList.add('shake');
  sfx.wrong();
  input.value = '';
}

/** Why a guess doesn't count, in the player's language. */
function wrongText(p, guess, m) {
  let msg;
  if (m.status !== 'correct' && p.rule.kinds.includes('country') && BROKE_AWAY.has(key(guess))) {
    msg = t("“{guess}” broke away, but few or no countries recognise it, so it doesn't count as a country here.", { guess });
  } else if (isOutline(p) && m.status === 'wrong') {
    const way = wayFrom(p, m.e);
    msg = way ? `${t(way.next ? 'Not {name}, but they share a border.' : 'Not {name}.', { name: shown(m.e) })} ${t(HEAD[way.dir], { km: way.km })}`
      : t('Not {name}. Try again.', { name: shown(m.e) });
  } else if (isOutline(p)) {
    msg = t("“{guess}” isn't a country in the atlas. Check the spelling.", { guess });
  } else if (isEmpire(p) && m.status === 'wrong') {
    const name = shown(m.e);
    const way = wayToEmpire(atlas, empires, p, m.e);
    msg = !way ? t('“{name}” isn\'t it. Try again.', { name })
      : way.here ? t('Right place, wrong state. Which one was here in {year}?', { year: eraYear(p.year) })
        : `${t('“{name}” isn\'t it.', { name })} ${t(HEAD[way.dir], { km: roundKm(way.km) })}`;
  } else if (isEmpire(p) && m.status !== 'excluded') {
    msg = t("“{guess}” isn't a state in the atlas. Check the spelling.", { guess });
  } else if (m.status === 'wrong') {
    const name = shown(m.e);
    // English puts an article before the description; translations don't need one.
    const what = lang === 'en' ? withArticle(describe(atlas, m.e)) : describeShown(m.e, ', ');
    if (m.e.kind === 'territory') msg = t(p.rule.kinds[0] === 'state' ? '{name} is a territory, not a state.' : '{name} is a territory, not an independent country.', { name });
    else if (p.rule.where?.state === 'GA' && m.e.ccs?.includes('GE')) msg = t('{name} is in the country of Georgia. This question is about the US state.', { name });
    else if (m.via === 'fuzzy') msg = t("Read as {name}, {what}. It doesn't fit this one.", { name, what });
    else msg = t("{name} is {what}. That doesn't fit.", { name, what });
    msg = msg.replace('….', '…'); // a description cut short already ends in dots
    const note = WRONG_NOTES[p.id]?.[m.e.k];
    if (note) msg += ` ${t(note)}`;
  } else if (m.status === 'excluded') {
    msg = t("Geolinn leaves out massacres, genocides, famines and attacks on civilians, so “{guess}” isn't an answer here.", { guess });
  } else {
    msg = t("“{guess}” isn't in the atlas. Check the spelling, or it may be too small.", { guess });
  }
  return msg;
}

function endRound(m, how, typed = '') {
  if (!liveRound) return;
  liveRound = false;
  hold = null;
  const leftMs = roundDeadline != null ? Math.max(0, roundDeadline - performance.now()) : game.timeLeft * 1000;
  stopTimer();
  dropMap();
  const p = byId.get(game.ids[game.idx]);
  if (isSpeed(p)) {
    endSpeedRound(p, m, how, typed, leftMs);
    return;
  }
  if (answersIn(p)) {
    settleRound(p, m, how, typed);
    return;
  }
  // Time ran out, or the player gave up, before the answers had all come in.
  const g = game;
  $('#round').innerHTML = loadingHtml('Unfolding the map…');
  answersFor(p).then(() => {
    if (game === g) settleRound(p, m, how, typed);
  }, loadFailed);
}

function settleRound(p, m, how, typed) {
  const rule = ruleFor(p);
  // Scored against everyone who answered before you; then your answer joins the count.
  const groups = liveGroups(p);
  let result;
  if (m) {
    const s = scoreAnswer(atlas, rule, m.e, groups);
    result = {
      id: p.id, answer: m.e.name, typed, via: m.via, desc: describeShown(m.e),
      ...(lang === 'en' ? {} : { shown: shown(m.e), lang }),
      points: s.points * (isSummit() ? 2 : 1), tier: s.tier, beaten: s.beaten, share: s.share, guesses: game.guesses.length,
      ...(isSummit() ? { summit: true } : {}),
      players: s.players, said: s.said, ...keepPlace(m.e),
    };
    // Free roam's hot streak: from the third rare answer in a row, each one earns a bonus.
    if (game.mode === 'free' && hotOn()) {
      game.hot = s.points >= HOT_MIN ? (game.hot || 0) + 1 : 0;
      if (game.hot >= HOT_RUN) {
        result.hot = game.hot;
        result.points += HOT_BONUS;
      }
    }
    submitAnswer(p.id, m.e.k);
    recordPerf(store.passport, { cat: p.cat, region: regionOf(p, m.e), points: s.points });
    newsHeld = true;
    stampAnswer(m.e, p, s.tier);
    if (s.tier === 'gem' && game.mode !== 'practice') collectCard(m.e, p);
  } else {
    if (game.mode === 'free') game.hot = 0;
    result = { id: p.id, answer: null, how, points: 0, tier: 'lost', share: 0, guesses: game.guesses.length };
    recordPerf(store.passport, { cat: p.cat, region: regionOf(p, null), points: 0 });
    save();
  }
  // The last few rejected guesses, so a report can name the one that should have counted.
  if (game.guesses.length) result.tried = game.guesses.slice(-5);
  game.results.push(result);
  game.idx += 1;
  game.guesses = [];
  game.timeLeft = ROUND_SECONDS;
  delete game.extended;
  if (isDaily(game.mode) && game.idx >= game.ids.length) recordDaily();
  if (game.mode === 'otd') recordOnThisDay(result);
  persist();
  renderReveal(result, p, groups);
}

// ---------------------------------------------------- "That should count!"

/** The round's rejected guesses, each with a button to send it for review. */
function claimsHtml(result, p) {
  if (!result.tried?.length || isMapPrompt(p) || isSpeed(p)) return '';
  const list = [...new Set(result.tried)].slice(-3);
  return `
    <div class="claims">
      <span class="claims-head">${esc(t('Rejected, but you think it fits?'))}</span>
      ${list.map((g) => `<button type="button" class="claim-btn" data-action="claim" data-guess="${esc(g)}">${CLAIM_SVG}<span>${esc(t('“{guess}” should count!', { guess: g }))}</span></button>`).join('')}
    </div>`;
}
const CLAIM_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>';

const readAs = new Map(); // "prompt|guess" -> what a refused guess was read as

async function sendClaim(btn) {
  const r = game?.results.at(-1);
  const p = r && byId.get(r.id);
  const guess = btn.dataset.guess;
  if (!p || !guess) return;
  btn.disabled = true;
  const m = matchGuess(atlas, ruleFor(p), guess);
  const read = m.status === 'wrong' ? m.e : readAs.get(`${p.id}|${key(guess)}`);
  // A name the game has never heard of can be accepted just as it was typed.
  const e = read ? { ...read, desc: describe(atlas, read) }
    : { ...typedAnswer(key(guess), guess), desc: 'not in the atlas; if accepted, this name counts as typed' };
  let msg;
  try {
    const status = await claimAnswer(p, guess, e);
    msg = {
      sent: t('Sent. If it’s accepted, it counts for everyone from then on.'),
      already: t('Already sent for review.'),
      accepted: t('That answer counts now. Try it next time.'),
      limit: t('That’s a lot of claims for now. Try again later.'),
    }[status] || t('Sent.');
  } catch {
    btn.disabled = false;
    toast(t('Couldn’t send it. Check your connection and try again.'));
    return;
  }
  btn.outerHTML = `<span class="claim-done">${CLAIM_SVG}<span>${esc(`“${guess}”: ${msg}`)}</span></span>`;
}

// ------------------------------------------------------- explorer profiles

const profileUrl = (code) => `${siteUrl()}?p=${code}`;

/** What a public profile shows: rank, distance, stamps, map and rarest finds. */
function profileData() {
  const pp = store.passport;
  const s = passportSummary(pp, { bestStreak: bestStreak() });
  const km = myKm();
  const finds = [];
  for (const mode of EXPEDITIONS) {
    for (const g of Object.values(store[mode] || {})) for (const r of g.results || []) if (r.answer && r.share != null) finds.push(r);
  }
  finds.sort((a, b) => a.share - b.share);
  const best = [...new Map(finds.map((f) => [f.answer, f])).values()].slice(0, 5).map((f) => [f.answer, byId.get(f.id)?.text || '', f.tier]);
  return {
    v: 1, level: explorerRank(km).level, km: Math.round(km), stamps: pp.n || 0, gems: pp.gems || 0,
    streak: bestStreak(), countries: [...(s.reached || [])].slice(0, 260), badges: Object.keys(pp.badges || {}).length,
    cards: Object.keys(pp.cards || {}).length, best,
  };
}

function profileSectionHtml() {
  const pr = store.profile;
  return `
    <section class="pp-section profile-section">
      <h3>Public profile</h3>
      ${pr?.code ? `
      <p>Anyone with this link sees your rank, distance, rarest finds and map, under the name <b translate="no">${esc(username() || pr.nick)}</b>. Nothing else about you is shared.</p>
      <p class="sync-code profile-link">${esc(profileUrl(pr.code))}</p>
      <div class="report-actions">
        <button type="button" class="btn btn-primary" data-action="profile-copy">Copy link</button>
        <button type="button" class="btn btn-ghost" data-action="profile-update">Update it</button>
        <button type="button" class="btn-link account-delete" data-action="profile-remove">Take it down</button>
      </div>` : `
      <p>Show off your passport with a link: your rank, distance, rarest finds and map. Nothing is public until you make it, and you can take it down at any time.</p>
      <button type="button" class="btn btn-primary" data-action="profile-make">Make my profile</button>`}
      <p class="small profile-err" id="profile-err" role="alert"></p>
    </section>`;
}

async function saveProfile() {
  const err = $('#profile-err');
  const nick = username() || store.profile?.nick || ''; // profiles from before usernames keep the name they had
  try {
    const res = await publishProfile(nick, profileData());
    if (!res?.code) {
      if (err) err.textContent = t('Couldn’t save it. Try again later.');
      return;
    }
    store.profile = { code: res.code, nick };
    save();
    openPassport();
    toast(t('Your profile is up to date.'));
  } catch {
    if (err) err.textContent = t('Couldn’t save it. Check your connection and try again.');
  }
}

/** ?p=<code>: someone's public profile. */
function readProfileLink() {
  const params = new URLSearchParams(location.search);
  const code = params.get('p');
  if (!code) return null;
  params.delete('p');
  history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : '') + location.hash);
  return /^[A-HJ-KM-NP-Z2-9]{8}$/i.test(code) ? code.toUpperCase() : '';
}

async function renderProfile(code) {
  app.innerHTML = loadingHtml('Opening the passport…');
  let pr = null;
  try {
    pr = code ? await viewProfile(code) : null;
  } catch {
    /* shown as not found */
  }
  if (!pr?.data) {
    app.innerHTML = `<section class="screen profile"><article class="card"><h2>${esc(t('No explorer with that link'))}</h2><p>${esc(t('It may have been taken down.'))}</p><button class="btn btn-primary" data-action="home">${esc(t('Play Geolinn'))}</button></article></section>`;
    return;
  }
  const d = pr.data;
  const rank = EXPLORER_RANKS[Math.max(0, Math.min(EXPLORER_RANKS.length, d.level || 1) - 1)];
  await loadWorld(worldUrl()).catch(() => {});
  const lonLat = (a2) => {
    const c = atlas?.countryBy2.get(a2);
    return c && c.lon != null ? [c.lon, c.lat] : null;
  };
  const best = (d.best || []).map(([name, prompt, tier]) => `<li data-tier="${esc(tier)}">${tierIcon(TIER_BY_ID[tier] ? tier : 'path', 'tinted')}<span><b>${esc(shownName(name))}</b><small>${esc(t(prompt))}</small></span></li>`).join('');
  app.innerHTML = `
    <section class="screen profile">
      <article class="card profile-card enter">
        ${rankInsignia(d.level || 1)}
        <span class="eyebrow">${esc(t('Explorer’s passport'))}</span>
        <h1 translate="no">${esc(pr.nick)}</h1>
        <p class="profile-rank">${esc(t(rank?.name || ''))}</p>
        <div class="recap-stats profile-stats">
          <div><b>${fmtKm(d.km || 0)}</b><span>${esc(t('travelled'))}</span></div>
          <div><b>${fmt(d.stamps || 0)}</b><span>${esc(t('stamps'))}</span></div>
          <div><b>${fmt(d.gems || 0)}</b><span>${esc(t('treasures'))}</span></div>
          <div><b>${fmt((d.countries || []).length)}</b><span>${esc(t('countries'))}</span></div>
        </div>
        ${worldReady() ? `<div class="profile-map">${reachedMapHtml(d.countries || [], lonLat)}</div>` : ''}
        ${best ? `<h3>${esc(t('Rarest finds'))}</h3><ul class="profile-best">${best}</ul>` : ''}
        <p class="small">${esc(t('Best streak: {n} days · {badges} badges · {cards} treasure cards', { n: fmt(d.streak || 0), badges: fmt(d.badges || 0), cards: fmt(d.cards || 0) }))}</p>
        <button class="btn btn-primary" data-action="home">${esc(t('Play Geolinn'))}</button>
      </article>
    </section>`;
}

// ------------------------------------------------------------- post kit

/** ?post (linked from nowhere in the game): a daily's question as an image to post. */
function readPostLink() {
  const params = new URLSearchParams(location.search);
  if (!params.has('post')) return null;
  const mode = params.get('post');
  params.delete('post');
  history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : '') + location.hash);
  const alias = MODE_ALIAS[mode] || mode;
  return { mode: POST_MODES.includes(alias) ? alias : 'daily', ahead: 0, idx: 0, tall: false };
}

/** The dailies by the names links use: ?play=history, ?post=empires. */
const MODE_ALIAS = { history: 'hdaily', themed: 'tdaily', outlines: 'odaily', outline: 'odaily', empires: 'edaily' };
const POST_MODES = ['daily', 'hdaily', 'tdaily', 'odaily', 'edaily'];
let postState = null;
let postFile = null;
let postDrawn = 0;

function postQuestion(st = postState) {
  const day = dayNumber() + st.ahead;
  // A map round has no picture to post, only an outline.
  const list = DAILIES[st.mode].pick(day).filter((p) => !p.find);
  const idx = Math.max(0, Math.min(st.idx, list.length - 1));
  return { day, list, idx, p: list[idx] || null };
}

function postDate(day) {
  return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(LAUNCH + (day - 1) * 86400000));
}

function postCaption(st = postState) {
  const { p } = postQuestion(st);
  if (!p) return '';
  const url = siteUrl();
  if (isOutline(p)) return t('Can you name this country from its outline alone? Play today’s Geolinn outlines: {url}', { url });
  if (isEmpire(p)) return t('Which empire or country had these borders in {year}? Play today’s Lost empires: {url}', { year: eraYear(p.year), url: `${url}?play=empires` });
  return [
    t('Today’s Geolinn question: {q}', { q: t(p.text) }),
    t('What’s the rarest right answer you can think of? The rarer it is, the more it scores.'),
    t('Play free: {url}', { url }),
  ].join('\n');
}

function renderPost(st) {
  postState = st;
  const { day, list, idx, p } = postQuestion(st);
  const seg = (action, key, value, label, on) => `<button type="button" class="seg ${on ? 'on' : ''}" data-action="${action}" data-${key}="${value}" aria-pressed="${on}">${esc(t(label))}</button>`;
  app.innerHTML = `
    <section class="screen post-kit">
      <article class="card enter">
        <span class="eyebrow">${esc(t('Post kit'))}</span>
        <h1>${esc(t('Today’s question as an image'))}</h1>
        <p class="small">${esc(t('For YouTube Community posts, Shorts and social media. This page isn’t linked from the game.'))}</p>
        <div class="segmented" role="group" aria-label="${esc(t('Daily'))}">${POST_MODES.map((m) => seg('post-mode', 'mode', m, DAILIES[m].short, m === st.mode)).join('')}</div>
        <div class="post-opts">
          <div class="segmented" role="group" aria-label="${esc(t('Day'))}">${seg('post-ahead', 'ahead', 0, 'Today', st.ahead === 0)}${seg('post-ahead', 'ahead', 1, 'Tomorrow', st.ahead === 1)}</div>
          <div class="segmented" role="group" aria-label="${esc(t('Shape'))}">${seg('post-format', 'tall', 0, 'Square', !st.tall)}${seg('post-format', 'tall', 1, 'Tall', st.tall)}</div>
        </div>
        ${p ? `
        <div class="post-step">
          <button type="button" class="btn btn-ghost" data-action="post-q" data-step="-1" ${idx ? '' : 'disabled'} aria-label="${esc(t('Previous question'))}">&larr;</button>
          <span>${esc(t('Prompt {k} of {n}', { k: fmt(idx + 1), n: fmt(list.length) }))} · ${esc(postDate(day))}</span>
          <button type="button" class="btn btn-ghost" data-action="post-q" data-step="1" ${idx < list.length - 1 ? '' : 'disabled'} aria-label="${esc(t('Next question'))}">&rarr;</button>
        </div>
        <figure class="post-preview ${st.tall ? 'tall' : ''}" aria-busy="true"><span class="small">${esc(t('Drawing…'))}</span></figure>
        <div class="post-actions">
          <button type="button" class="btn btn-primary" data-action="post-download" disabled>${esc(t('Download image'))}</button>
          <button type="button" class="btn btn-ghost" data-action="post-copy">${esc(t('Copy caption'))}</button>
        </div>
        <label class="post-caption"><span class="small">${esc(t('Caption'))}</span><textarea readonly rows="4">${esc(postCaption(st))}</textarea></label>`
        : `<p>${esc(t('No questions that day.'))}</p>`}
        <button class="btn btn-ghost" data-action="home">${esc(t('Back to the game'))}</button>
      </article>
    </section>`;
  if (p) drawPost();
}

async function drawPost() {
  const st = postState;
  const ticket = ++postDrawn;
  const { day, idx, p, list } = postQuestion(st);
  const fig = $('.post-preview');
  if (p.show?.outline || p.shape) await mapsFor(p);
  const summit = !SPEED_MODES.has(st.mode) && day >= SUMMIT_FROM && idx === list.length - 1;
  const week = st.mode === 'tdaily' ? specialWeekFor(day) : null;
  const daily = DAILIES[st.mode];
  // A special week's name is on the badge, so the heading only names a weekday's theme.
  const theme = st.mode === 'tdaily' && !week ? ` · ${t(themeDailyLabel(day))}` : '';
  const outline = p.show?.outline ? outlineShape(p.show.outline) : p.shape ? past?.pastShape(p) : null;
  try {
    const { makePostImage } = await postModule();
    const { blob, url } = await makePostImage({
      tall: st.tall,
      rtl: isRtl(),
      eyebrow: `${t(daily.title)} #${fmt(daily.num(day))}${theme}`,
      kicker: idx === 0 ? t('Today’s question') : t('Prompt {k} of {n}', { k: fmt(idx + 1), n: fmt(list.length) }),
      badge: summit ? t('Summit') : week ? specialLabel(week.ids) : '',
      emblem: summit ? SUMMIT_SVG : week ? specialEmblem(week.ids) : '',
      question: isOutline(p) ? t('Name this country') : cap(t(p.text)),
      ask: isEmpire(p) ? empireHints(p).filter(Boolean).join(' · ') : p.clue ? t(p.clue) : isOutline(p) ? t('Name it fast: quicker answers score more.') : t('The rarer your answer, the more it scores.'),
      common: isSpeed(p) ? '' : t('Common'),
      rare: isSpeed(p) ? '' : t('Rare'),
      flag: p.show?.flag ? fileUrl(`img/flags/${p.show.flag.toLowerCase()}.svg`) : '',
      outline,
    });
    if (ticket !== postDrawn || !fig.isConnected) return URL.revokeObjectURL(url);
    const name = `geolinn-${st.mode}-${daily.num(day)}-q${idx + 1}${st.tall ? '-tall' : ''}.png`;
    postFile = new File([blob], name, { type: 'image/png' });
    fig.innerHTML = `<img src="${url}" alt="${esc(t('Preview of the image'))}">`;
    fig.removeAttribute('aria-busy');
    const btn = $('[data-action="post-download"]');
    if (btn) btn.disabled = false;
  } catch {
    if (ticket === postDrawn) fig.innerHTML = `<span class="small">${esc(t('Could not draw the image.'))}</span>`;
  }
}

/** ?review=<id>.<token>: the maintainer's page for accepting or declining a claim. */
function readReviewLink() {
  const params = new URLSearchParams(location.search);
  const raw = params.get('review');
  if (!raw) return null;
  params.delete('review');
  history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : '') + location.hash);
  const m = /^(\d{1,12})\.([0-9a-f-]{36})$/i.exec(raw);
  return m ? { id: Number(m[1]), token: m[2] } : { bad: true };
}

async function renderReview(link) {
  const shell = (body) => {
    app.innerHTML = `<section class="screen review" translate="no"><article class="card review-card">${body}<button class="btn-link" data-action="home" style="margin-top:14px">Back to the game</button></article></section>`;
  };
  if (link.bad) return shell('<h2>That review link is broken</h2><p>Copy the whole link from the email.</p>');
  shell('<p>Loading the claim…</p>');
  let c;
  try {
    c = await claimDetails(link.id, link.token);
  } catch {
    return shell('<h2>Couldn’t load the claim</h2><p>Check your connection and open the link again.</p>');
  }
  if (!c) return shell('<h2>No claim with that link</h2><p>It may have been removed.</p>');
  const status = c.status === 'accepted' ? '<p class="review-status ok">Accepted: it counts for everyone.</p>'
    : c.status === 'declined' ? '<p class="review-status no">Declined.</p>' : '';
  shell(`
    <span class="eyebrow">Should this answer count?</span>
    <h2>${esc(c.promptText || c.prompt)}</h2>
    <dl class="review-facts">
      <dt>The player typed</dt><dd>${esc(c.guess)}</dd>
      <dt>The game read it as</dt><dd>${c.kind === 'typed' ? 'Nothing: it isn’t in the atlas. If you accept it, this name counts just as it was typed.'
      : c.key ? `${esc(c.name)}${c.desc ? ` <small>(${esc(c.desc)})</small>` : ''}` : 'Nothing: it wasn’t in the atlas when this was sent.'}</dd>
    </dl>
    ${status}
    <p class="review-status ok" id="review-now" hidden></p>
    ${c.key ? `<div class="review-actions">
      <button class="btn btn-primary" data-review="accept">${c.status === 'accepted' ? 'Accepted' : 'Accept: it counts'}</button>
      <button class="btn btn-ghost" data-review="decline">${c.status === 'declined' ? 'Declined' : 'Decline'}</button>
    </div>
    <p class="small">Once accepted, it counts for everyone from then on. Scores already made stay as they were.</p>` : ''}`);
  app.querySelectorAll('[data-review]').forEach((b) => b.addEventListener('click', async () => {
    app.querySelectorAll('[data-review]').forEach((x) => (x.disabled = true));
    try {
      await reviewClaim(link.id, link.token, b.dataset.review === 'accept');
    } catch {
      toast('Couldn’t save that. Try again.');
    }
    renderReview(link);
  }));
  // The atlas may have learned it since: then there is nothing left to decide.
  const p = byId.get(c.prompt);
  if (!p || c.status !== 'pending') return;
  try {
    await answersFor(p);
    let m = matchGuess(atlas, ruleFor(p), c.guess);
    if (m.status !== 'correct' && moreApplies(p)) m = (await lookUp(atlas, ruleFor(p), c.guess)) || m;
    const note = $('#review-now');
    if (m.status !== 'correct' || !note) return;
    note.textContent = `It counts now: the game reads it as ${m.e.name}. Nothing to do.`;
    note.hidden = false;
  } catch {
    /* the claim can still be decided without this */
  }
}

// --------------------------------------------------------- outline daily

/** An outline named: 50 points for the name, up to 50 more for speed. */
function endSpeedRound(p, m, how, typed, leftMs) {
  const total = (onMap(p) && game.extended ? roundTotal(p) : ROUND_SECONDS) * 1000;
  const result = m
    ? { id: p.id, answer: isEmpire(p) ? p.empire.n : m.e.name, typed, tier: 'found', guesses: game.guesses.length,
        points: 50 + Math.round(50 * Math.min(1, leftMs / total)), secs: Math.round((total - leftMs) / 100) / 10 }
    : { id: p.id, answer: null, how, points: 0, tier: 'lost', guesses: game.guesses.length };
  if (game.guesses.length) result.tried = game.guesses.slice(-5);
  game.results.push(result);
  game.idx += 1;
  game.guesses = [];
  game.timeLeft = ROUND_SECONDS;
  delete game.extended;
  if (isDaily(game.mode) && game.idx >= game.ids.length) recordDaily();
  persist();
  if (isEmpire(p)) renderEmpireReveal(result, p);
  else renderOutlineReveal(result, p);
}

/** A state's years, "1206–1368", if both are known. */
function empireYears({ s: [a, b] }) {
  return a == null || b == null ? '' : a < 500 || b < 500 ? `${eraYear(a)} – ${eraYear(b)}` : `${a}–${b}`;
}

function renderEmpireReveal(result, p) {
  const last = game.idx >= game.ids.length;
  const name = stateName(p.empire.n);
  const total = pointsSoFar();
  const how = { time: 'Time ran out.', taps: 'That was your last try.', gaveup: 'You gave up on this one.' }[result.how];
  const line = result.answer
    ? t(p.find ? 'Found in {secs} seconds: {points} points.' : 'Named in {secs} seconds: {points} points.', { secs: fmtNum(result.secs), points: fmt(result.points) })
    : t(how);
  const title = p.find ? t(result.answer ? 'You found it' : 'It was here') : name;
  const years = empireYears(p.empire);
  $('#round').innerHTML = `
    <div class="reveal outline-reveal empire-reveal" data-tier="${result.answer ? 'found' : 'lost'}">
      <p class="sr-only" aria-live="polite" id="sr-result">${esc(name)}. ${esc(line)}</p>
      <div class="result-head">
        <div class="result-text">
          <h3 aria-level="2">${tierIcon(result.answer ? 'found' : 'lost', 'tinted')} ${esc(title)}</h3>
          <p class="desc">${esc(line)}</p>
          ${years ? `<p class="desc empire-years">${esc(years)}</p>` : ''}
        </div>
        <button class="btn btn-primary" data-action="next">${last ? 'See your results' : 'Next round'} →</button>
      </div>
      ${p.find ? `
      <div class="tm-frame after">
        <div class="tm-host" id="tm-host"></div>
        <div class="tm-bar"><p class="tm-picked" id="tm-picked" aria-live="polite">${esc(t('Tap any state to see its name'))}</p></div>
      </div>`
    : `<figure class="outline-locator">${past.pastLocatorHtml(p)}<figcaption>${esc(t('Where it was'))}</figcaption></figure>`}
      <p class="fact" id="fact" hidden></p>
    </div>`;
  if (p.find) {
    // The same map again: the state lights up, and every other one tells its name.
    const shapes = past.yearShapes(p);
    tapCtl = tapMap($('#tm-host'), {
      world: worldData(), past: shapes, project, start: p.find.view ? viewBox(p.find.view) : null,
      label: t('The world in {year}.', { year: eraYear(p.year) }),
      onPick: (i) => {
        const label = stateName(shapes[i][0]);
        $('#tm-picked').textContent = label;
        tapCtl.name(i, label, { alone: true });
      },
    });
    for (const g of result.tried || []) shapes.forEach(([n], i) => { if (n === g) tapCtl.markWrong(i); });
    const main = p.find.shapes[0];
    setTimeout(() => {
      if (!$('.tm-frame.after')) return;
      tapCtl.light(p.find.shapes, 'hit');
      tapCtl.name(main, name, { on: true, cls: 'hit' });
    }, 200);
  } else {
    dropPlace();
    setTimeout(() => zoomLocator($('.outline-locator .locator')), 250);
  }
  showEmpireFact(p);
  finishSpeedReveal(result, total);
}

/** The first line of the state's Wikipedia article, once the history file and Wikipedia answer. */
async function showEmpireFact(p) {
  const el = $('#fact');
  try {
    await addFile('history');
    const e = bestByName('pastcountry').get(key(p.empire.n));
    const f = e && await (await factsModule()).factFor(e, factContext());
    if (!f || !el.isConnected) return;
    el.innerHTML = factHtml(f);
    el.hidden = false;
  } catch {
    /* no fact, then */
  }
}

function renderOutlineReveal(result, p) {
  const last = game.idx >= game.ids.length;
  const c = pictureCountry(p);
  const name = c ? shown(c) : p.show.outline;
  const total = pointsSoFar();
  const line = result.answer
    ? t('Named in {secs} seconds: {points} points.', { secs: fmtNum(result.secs), points: fmt(result.points) })
    : result.how === 'time' ? t('Time ran out. It was this one.') : t('You gave up on this one. It was this one.');
  $('#round').innerHTML = `
    <div class="reveal outline-reveal" data-tier="${result.answer ? 'found' : 'lost'}">
      <p class="sr-only" aria-live="polite" id="sr-result">${esc(name)}. ${esc(line)}</p>
      <div class="result-head">
        <div class="result-text">
          <h3 aria-level="2">${tierIcon(result.answer ? 'found' : 'lost', 'tinted')} ${esc(name)}</h3>
          <p class="desc">${esc(line)}</p>
        </div>
        <button class="btn btn-primary" data-action="next">${last ? 'See your results' : 'Next outline'} →</button>
      </div>
      ${c ? `<figure class="outline-locator">${locatorHtml(c.a2)}<figcaption>${esc(t('Where it is'))}</figcaption></figure>` : ''}
    </div>`;
  dropPlace();
  setTimeout(() => zoomLocator($('.outline-locator .locator')), 250);
  finishSpeedReveal(result, total);
}

/** The score, a sound, and a burst for a quick answer. */
function finishSpeedReveal(result, total) {
  const scoreEl = $('#hud-score');
  if (scoreEl) countUp(scoreEl, total, total - result.points);
  const namedEl = $('#hud-named');
  if (namedEl) namedEl.textContent = fmt(game.results.filter((r) => r.answer).length);
  if (result.answer) {
    sfx.land(result.points >= 85 ? 'remote' : 'scenic');
    // A quick name gets a burst.
    if (!reducedMotion() && result.points >= 85) confetti(result.points >= 95 ? 46 : 24);
  } else sfx.wrong();
  revealAt = performance.now();
  document.activeElement?.blur?.();
  $('[data-action="next"]')?.focus({ preventScroll: true });
}

/** What a round for speed was about: the country or the state behind it. */
function speedTitle(p) {
  if (isEmpire(p)) return `${stateName(p.empire.n)}, ${eraYear(p.year)}`;
  const c = pictureCountry(p);
  return c ? shown(c) : '';
}

function renderSpeedSummary() {
  stopTimer();
  dropMap();
  journey = null;
  const past7 = game.ids.some((id) => isEmpire(byId.get(id)));
  const total = sum(game.results.map((r) => r.points));
  const found = game.results.filter((r) => r.answer).length;
  const rows = game.results.map((r, i) => {
    const p = byId.get(r.id);
    return `
      <li data-tier="${r.answer ? 'found' : 'lost'}" style="--d:${i}">
        <div class="log-row outline-row">
          ${pictureHtml(p, true)}
          <div>
            <div class="q">${esc(speedTitle(p))}</div>
            <div class="a ${r.answer ? '' : 'none'}">${r.answer ? esc(t('{secs} s', { secs: fmtNum(r.secs) })) : r.how === 'time' ? 'Out of time' : r.how === 'taps' ? 'No tries left' : 'Gave up'}</div>
          </div>
          <span class="pts">${r.points}</span>
        </div>
      </li>`;
  }).join('');
  const today = dayNumber();
  const other = Object.keys(DAILIES).find((mode) => mode !== game.mode && DAILIES[mode].pick(today).length && !(store[mode][today]?.idx >= DAILIES[mode].pick(today).length));
  const daily = isDaily(game.mode);
  app.innerHTML = `
    <section class="screen summary outline-summary">
      <article class="card summary-head">
        <h1 class="eyebrow">${daily ? `${esc(DAILIES[game.mode].title)} #${dailyNum()}` : game.mode === 'challenge' ? 'Challenge' : 'Lost empires'}</h1>
        <div class="total"><span id="total">${total}</span><small> / ${game.ids.length * 100}</small></div>
        <div class="sum-km">${esc(t(past7 ? 'Got {found} of {n}' : 'Named {found} of {n}', { found: fmt(found), n: fmt(game.ids.length) }))}</div>
        <div class="squares" role="img" aria-label="${past7 ? 'Your rounds' : 'Your outlines'}">${game.results.map((r) => `<span>${tierIcon(r.answer ? 'found' : 'lost', 'tinted')}</span>`).join('')}</div>
        <div class="summary-actions">
          ${game.mode === 'efree' ? '<button class="btn btn-primary" data-action="again">Play again</button>' : ''}
          <button class="btn ${game.mode === 'efree' ? 'btn-ghost' : 'btn-primary'}" data-action="share">Share result</button>
          <button class="btn btn-ghost" data-action="challenge-link">${game.challenge ? 'Challenge back' : 'Challenge a friend'}</button>
          ${other ? `<button class="btn btn-ghost" data-action="${other}">${DAILIES[other].label}</button>` : '<button class="btn btn-ghost" data-action="free">Free roam</button>'}
        </div>
        <button class="btn-link" data-action="home" style="margin-top:10px">Back to the start</button>
      </article>
      ${vsCardHtml()}
      ${boardCardHtml()}
      <article class="card log-card">
        <div class="log-head"><h3 aria-level="2">${past7 ? 'The seven rounds' : "Today's outlines"}</h3></div>
        <ol class="log">${rows}</ol>
      </article>
      ${daily ? `<p class="next-up">${past7 ? 'Next empires in' : 'Next outlines in'} <b data-countdown>${untilMidnight()}</b></p>` : ''}
    </section>`;
  if (daily) startCountdown();
  loadBoard();
  $('.summary-actions .btn-primary').focus({ preventScroll: true });
}

// -------------------------------------------------------------- passport

const LIVED_CONTS = new Set(['EU', 'AS', 'AF', 'NA', 'SA', 'OC']);

/** The continent a prompt is about: from its filter, else from the answer given. */
function regionOf(p, e) {
  const w = p.rule.where || {};
  const contOf = (a2) => atlas?.countryBy2.get(a2)?.conts?.find((c) => LIVED_CONTS.has(c)) || null;
  if (LIVED_CONTS.has(w.continent)) return w.continent;
  if (p.cat === 'us' || w.state || w.region || w.stateCapital) return 'NA';
  if (typeof w.country === 'string') return contOf(w.country);
  if (!e) return null;
  const conts = (e.conts || []).filter((c) => LIVED_CONTS.has(c));
  if (conts.length === 1) return conts[0];
  return e.ccs?.length ? contOf(e.ccs[0]) : null;
}

const bestStreak = () => Math.max(...Object.values(DAILIES).map((d) => store[d.stats].maxStreak || 0));

const stampAnswer = (e, p, tier) => stampAnswers([{ e, tier }], p);

function stampAnswers(list, p) {
  const pp = store.passport;
  for (const { e, tier } of list) stamp(pp, e, { cat: p.cat, tier, day: dayNumber() });
  const fresh = newBadges(pp, passportSummary(pp, { bestStreak: bestStreak() }), dayNumber());
  save();
  if (fresh.length) {
    tellNews(`New badge in your passport: ${fresh.map((b) => t(b.name)).join(', ')}`);
  }
}

/** A treasure dug up during a special week earns that week's card. */
function collectCard(e, p) {
  const week = specialWeekFor(dayNumber());
  if (!week) return;
  const year = new Date(LAUNCH + (week.from - 1) * 86400000).getUTCFullYear();
  if (!addCard(store.passport, week, { name: e.name, prompt: p.text, day: dayNumber(), year })) return;
  save();
  tellNews(t('New treasure card: {week} {year}', { week: specialLabel(week.ids), year }));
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
    if (!p) continue;
    let g = null;
    if (r.answer) {
      const groups = answerGroups(atlas, ruleFor(p));
      g = groups.get(key(r.answer)) || [...groups.values()].find((x) => x.name === r.answer);
      if (g) stamp(pp, g.e, { cat: p.cat, tier: r.tier, day });
    }
    recordPerf(pp, { cat: p.cat, region: regionOf(p, g?.e), points: r.points });
  }
  pp.done[tag] = 1;
  newBadges(pp, passportSummary(pp, { bestStreak: bestStreak() }), dayNumber());
  save();
  return true;
}

/** Backfill every saved daily whose answers are already in the atlas. */
function backfillAll() {
  const pending = [];
  for (const mode of Object.keys(DAILIES)) {
    if (mode === 'edaily') continue; // the passport collects answers you came up with
    for (const day of Object.keys(store[mode])) if (!store.passport.done[`${mode}:${day}`]) pending.push([mode, Number(day)]);
  }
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
    $('#passport-body').innerHTML = rankCardHtml() + passportHtml(pp, s, { mapHtml: reachedMapHtml(s.reached, lonLat), totals: { countries }, nameOf: (kind, name) => shownName(name, [kind]) })
      + cardsHtml(pp, (name) => shownName(name)) + profileSectionHtml();
  };
  draw();
  if (!worldReady()) loadWorld(worldUrl()).then(() => $('#dlg-passport').open && draw()).catch(() => {});
  if (!$('#dlg-passport').open) $('#dlg-passport').showModal();
}

function recordDaily() {
  const s = store[DAILIES[game.mode].stats];
  if (s.scores[game.day] != null) return;
  const total = sum(game.results.map((r) => r.points));
  const before = explorerRank(myKm()).level;
  s.scores[game.day] = total;
  s.at = { ...s.at, [game.day]: Date.now() };
  s.played += 1;
  const st = streakState(Object.keys(s.scores), game.day);
  s.streak = st.current;
  s.maxStreak = Math.max(s.maxStreak, st.longest);
  s.lastDay = game.day;
  if (st.earned.includes(game.day)) {
    setTimeout(() => toast(`${FREEZE_EVERY} days in a row: you earned a streak freeze. It saves your streak if you miss a day.`), 1600);
  }
  s.best = Math.max(s.best, total);
  const after = explorerRank(myKm());
  if (after.level > before) setTimeout(() => toast(`New explorer rank: ${after.rank.name}. ${after.rank.note}`), 2600);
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
  // In its own element, so the translation finds the whole phrase.
  return `<span>${players
    ? `rarity from ${plural(players, 'player')}' answers, blended with an estimate`
    : 'no one else has answered yet, so rarity is estimated'}</span>`;
}

function rarerLine(result) {
  if (result.beaten == null) return `${shareLine(result.share)}.`;
  if (result.beaten < 0.02) return 'The single most common answer.';
  return `Rarer than <b>${Math.min(99, Math.floor(result.beaten * 100))}%</b> of answers.`;
}

const worldUrl = () => fileUrl('data/world.json');
const shapesUrl = () => fileUrl('data/shapes.json');

/** The map and timeline under a result: your answer, the common ones, the treasure. */
function fillWhere(result, p, listed, sm, tier) {
  const groups = groupsWith(listed, result);
  const ent = (name) => {
    if (!name) return null;
    const g = groups.get(key(name));
    if (g) return g.e;
    for (const x of groups.values()) if (x.name === name) return x.e;
    return null;
  };
  const mineE = ent(result.answer);
  const opts = {
    mine: mineE ? { e: mineE, name: shown(mineE) } : null,
    common: sm.top.filter((t) => !t.mine).slice(0, 5).map((t) => ({ e: ent(t.name), name: shown(ent(t.name)) || t.name })),
    treasure: p.rule.gem ? { e: ent(p.rule.gem), name: shown(ent(p.rule.gem)) || p.rule.gem } : null,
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

const BOOK_SVG = `
  <svg class="fact-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5c-.8 0-1.5.5-1.5 1.2V5.5Z" fill="currentColor" opacity=".18"/>
    <path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5c.8 0 1.5.5 1.5 1.2V5.5Z" fill="currentColor" opacity=".18"/>
    <path d="M12 6.5C10.6 5 8.4 4.3 5.5 4.3 4.7 4.3 4 5 4 5.8v12.6c0 .5.4.8.9.8 3-.1 5.3.6 7.1 2.3 1.8-1.7 4.1-2.4 7.1-2.3.5 0 .9-.3.9-.8V5.8c0-.8-.7-1.5-1.5-1.5-2.9 0-5.1.7-6.5 2.2Zm0 0v14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`;

/** Names Wikipedia articles use, for checking that an article is about this answer. */
function factContext() {
  return {
    lang,
    countryName: (a2) => atlas?.countryBy2.get(a2)?.name || a2,
    stateName: (code) => atlas?.stateByCode.get(code)?.name || code,
  };
}

/** Fill the reveal's fact line once Wikipedia answers, if it's still on screen. */
function showFact(result, groups) {
  const el = $('#fact');
  const e = result.answer ? groups.get(key(result.answer))?.e : null;
  if (!el || !e) return;
  factsModule().then((m) => m.factFor(e, factContext())).catch(() => null).then((f) => {
    if (!f || !el.isConnected) return;
    el.innerHTML = factHtml(f);
    el.hidden = false;
  });
}
const factHtml = (f) => `${BOOK_SVG}<span>${esc(f.text)}${f.url ? ` <a href="${esc(f.url)}" target="_blank" rel="noopener">Wikipedia</a>` : ''}</span>`;

function renderReveal(result, p, groups) {
  const tier = tierOfResult(result);
  // The practice coach has done its job once the answer is in.
  document.querySelector('.coach:not(.coach-after)')?.remove();
  const sm = summarize(atlas, ruleFor(p), groups, result.answer ? key(result.answer) : null);
  const last = game.idx >= game.ids.length;
  const kinds = kindsOf(p);
  const mineE = result.answer ? groups.get(key(result.answer))?.e : null;
  const answer = result.shown && result.lang === lang ? result.shown : mineE ? shown(mineE) : shownName(result.answer, kinds);
  const topShare = sm.top[0]?.share || 1;
  const pct = (share) => (share >= 0.01 ? fmtPct(share) : `<${fmtPct(0.01)}`);
  let bars = sm.top.map((t) => `
    <li class="${t.mine ? 'mine' : ''}" style="--w:${Math.max(6, (t.share / topShare) * 100).toFixed(1)}%">
      <span>${esc(t.e ? listName(t.e, p) : t.name)}</span><span>${pct(t.share)}</span>
    </li>`).join('');
  if (result.answer && !sm.top.some((t) => t.mine)) {
    bars += `
    <li class="gap" aria-hidden="true"><span>⋯</span></li>
    <li class="mine" style="--w:${Math.max(3, (result.share / topShare) * 100).toFixed(1)}%">
      <span>${esc(answer)} <small>(you)</small></span><span>${pct(result.share)}</span>
    </li>`;
  }
  const treasureKey = p.rule.gem ? key(p.rule.gem) : null;
  const gems = sm.gems.length
    ? sm.gems.map((g) => {
      const name = esc(listName(groups.get(key(g))?.e, p, shownName(g, kinds)));
      return key(g) === treasureKey ? `<li class="is-treasure">${tierIcon('gem', 'tinted')}${name}</li>` : `<li>${name}</li>`;
    }).join('')
    : '<li class="none">Nothing rarer to show</li>';
  const treasure = !p.rule.gem ? ''
    : tier.id === 'gem'
      ? `<p class="share treasure-note">${tierIcon('gem', 'tinted')} You found the buried treasure. That's a 150-point bonus.</p>`
      : `<p class="share treasure-note">${tierIcon('gem', 'tinted')} X marked the spot at <b>${esc(shownName(p.rule.gem, kinds))}</b>. Every prompt hides one answer worth 150 points.</p>`;
  let text;
  if (result.answer) {
    // "You wrote" only when the typed text wasn't one of the answer's own names.
    const ownNames = [result.answer, answer, ...(mineE?.localNames || [])].map(key);
    const typedNote = result.typed && !ownNames.includes(key(result.typed)) ? ` · ${t('you wrote “{typed}”', { typed: esc(result.typed) })}` : '';
    text = `
      <h3 aria-level="2">${esc(listName(mineE, p, answer))}</h3>
      <p class="desc">${esc(cap(mineE ? describeShown(mineE) : result.desc))}${typedNote}</p>
      <p class="fact" id="fact" hidden></p>
      <p class="share">${rarerLine(result)} ${estPill(result.players)}</p>
      ${result.players ? `<p class="share said">${result.said
        ? t(result.said === 1 ? '1 other player said {answer} too.' : '{n} other players said {answer} too.', { n: fmt(result.said), answer: esc(answer) })
        : t('Nobody else has said {answer} yet.', { answer: esc(answer) })}</p>` : ''}
      ${tier.id === 'trap' ? `<p class="share trap-note">${tierIcon('trap', 'tinted')} A famous “hidden gem”: lots of players reach for this one, so it scores as a tourist trap.</p>` : ''}
      ${result.hot ? `<p class="share hot-note">${FLAME_SVG}<span>${esc(t('Hot streak ×{n}: +{bonus} bonus points.', { n: result.hot, bonus: HOT_BONUS }))}</span></p>` : ''}
      ${result.summit && result.points ? `<p class="share summit-note">${SUMMIT_SVG}<span>${esc(t('Summit: {points} points, doubled from {base}.', { points: fmt(result.points), base: fmt(result.points / 2) }))}</span></p>` : ''}`;
  } else {
    text = `
      <h3 aria-level="2">No answer</h3>
      <p class="desc">${result.how === 'time' ? 'Time ran out before an answer counted.' : 'You gave up on this one.'}</p>
      <p class="share">Here's where other explorers went.</p>`;
  }
  // A picture question names its country once it's answered.
  const pc = isPicturePrompt(p) ? pictureCountry(p) : null;
  if (pc) text = `<p class="pic-was">${pictureHtml(p, true)}<span>${t('The country was {name}.', { name: `<b>${esc(shown(pc))}</b>` })}</span></p>` + text;
  const startScore = pointsSoFar(game.results.length - 1);
  const startKm = startScore * KM_PER_POINT;
  $('#round').innerHTML = `
    <div class="reveal">
      <div class="journey" id="journey" data-tier="${tier.id}" aria-hidden="true"></div>
      <p class="sr-only" aria-live="polite" id="sr-result"></p>
      <div class="reveal-body" id="reveal-body" hidden>
        <div class="result-head">
          <div class="result-text">${text}${treasure}</div>
          ${game.mode === 'practice'
    ? `<button class="btn btn-primary" data-action="practice-done">${store.challenge ? 'Play your friend\'s challenge' : 'Start today\'s expedition'} →</button>`
    : game.mode === 'otd' ? '<button class="btn btn-primary" data-action="home">Back to the map →</button>'
    : `<button class="btn btn-primary" data-action="next">${last ? 'See your results' : 'Onward'} →</button>`}
        </div>
        ${game.mode === 'practice' ? `
        <aside class="coach coach-after">
          <span class="coach-step">That's the game</span>
          <p>Every day brings <b>7 prompts</b> like this one, <b>30 seconds</b> each. Each point carries you 10 km on the day's expedition, and every prompt hides one buried treasure worth 150 points.</p>
          <button class="btn-link" type="button" data-action="help">How scoring works</button> · <button class="btn-link" type="button" data-action="home">Look around first</button>
        </aside>` : ''}
        <div class="where" id="where"></div>
        <div class="columns">
          <div><h4 aria-level="3">Most common answers</h4><ol class="bars">${bars}</ol></div>
          <div><h4 aria-level="3">Rare finds</h4><ul class="gems">${gems}</ul></div>
        </div>
        <p class="reveal-note"><button type="button" class="btn-link" data-action="answers" data-i="${game.results.length - 1}">See all ${fmt(sm.count)} answer${sm.count === 1 ? '' : 's'} and their ratings</button> · ${rarityNote(groups.players || 0)} · <button type="button" class="btn-link" data-action="report" data-i="${game.results.length - 1}">Report a problem</button></p>
        ${claimsHtml(result, p)}
      </div>
    </div>`;
  fillWhere(result, p, groups, sm, tier);
  showFact(result, groups);
  const stage = $('#journey');
  // Close the on-screen keyboard and bring the map into view.
  document.activeElement?.blur?.();
  setTimeout(() => stage.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' }), 60);
  const region = $('#hud-region');
  const kmEl = $('#hud-km');
  const showBody = () => {
    const body = $('#reveal-body');
    if (!body) return;
    body.hidden = false;
    $('#sr-result').textContent = t('{name}: {tier}, {n} points.', { name: result.answer ? answerName(result, p) : t('No answer'), tier: t(tier.name), n: fmt(tier.points * (result.summit ? 2 : 1)) });
    const legs = document.querySelector('.legs');
    if (legs) legs.innerHTML = legsHtml(false);
    const scoreEl = $('#hud-score');
    if (scoreEl) countUp(scoreEl, startScore + result.points, startScore);
    revealAt = performance.now();
    releaseNews();
    $('[data-action="next"], [data-action="practice-done"]')?.focus({ preventScroll: true });
  };
  const walkOptions = {
    startKm,
    tier,
    times: result.summit ? 2 : 1,
    answer: answerName(result, p),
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
  };
  const setOff = (m) => {
    const run = m.playJourney(stage, walkOptions);
    journey = run;
    stage.addEventListener('click', () => run.skip());
    run.done.then(() => {
      if (journey !== run) return;
      journey = null;
      showBody();
    });
  };
  if (walk) {
    setOff(walk);
    return;
  }
  // The walk hasn't arrived yet. Without it, the result is simply shown.
  const waiting = { skip() {} };
  journey = waiting;
  walkModule().then((m) => journey === waiting && setOff(m), () => {
    if (journey !== waiting) return;
    journey = null;
    stage.hidden = true;
    showBody();
  });
}

function countUp(el, target, from = 0, dur = 650) {
  if (reducedMotion()) {
    el.textContent = fmt(target);
    return;
  }
  const start = performance.now();
  const step = (t) => {
    // A frame's time can be a little before `start`: never ease below the old value.
    const k = Math.min(1, Math.max(0, (t - start) / dur));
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
  else openRound(true);
  window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
}

// --------------------------------------------------------------- summary

function shareText() {
  const total = sum(game.results.map((r) => r.points));
  if (isSpeedGame()) {
    const found = game.results.filter((r) => r.answer).length;
    const empire = game.ids.some((id) => isEmpire(byId.get(id)));
    const what = isDaily(game.mode) ? `${t(DAILIES[game.mode].share)} #${dailyNum()}` : t(empire ? DAILIES.edaily.share : DAILIES.odaily.share);
    return `${what}: ${t(`${total} pts`)}\n${t(empire ? 'Got {found} of {n}' : 'Named {found} of {n}', { found, n: game.ids.length })}\n${siteUrl()}`;
  }
  const km = total * KM_PER_POINT;
  const route = game.results.map((r) => r.points).join(' · ');
  const gems = game.results.filter((r) => tierOfResult(r).id === 'gem').length;
  const title = isDaily(game.mode) ? `${t(DAILIES[game.mode].share)} #${dailyNum()}` : t(game.mode === 'challenge' ? 'Geolinn challenge' : 'Geolinn free roam');
  const theme = game.mode === 'tdaily' ? ` · ${t(themeDailyLabel(game.day))}` : '';
  const found = gems ? '\n' + t(gems === 1 ? 'Found the buried treasure' : 'Found {n} buried treasures', { n: gems }) : '';
  return `${title}${theme}: ${t(`${total} pts`)}, ${fmtKm(km)}\n${t('Route: {route}', { route })}${found}\n${t('Reached {place}', { place: t(regionAt(km).name) })}\n${siteUrl()}`;
}

const EDGE_KM = 7000;

/**
 * The day's walk along a bar that ends at the edge of the world. Treasures and
 * the summit can take a walk past the edge: the bar then runs on to fit it,
 * with a mark where the edge was.
 */
function routeMapHtml(results) {
  const total = sum(results.map((r) => r.points)) * KM_PER_POINT;
  const past = total > EDGE_KM;
  const end = past ? Math.max(EDGE_KM + 500, total * 1.03) : EDGE_KM;
  const at = (km) => (km / end) * 100;
  const bands = REGIONS.filter((r) => r.km < end).map((r, i, list) =>
    `<span style="left:${at(r.km)}%;width:${at((list[i + 1]?.km ?? end) - r.km)}%;background:${r.ground}"></span>`).join('');
  let acc = 0;
  const stops = results.map((r, i) => {
    acc += r.points * KM_PER_POINT;
    return `<i class="stop" data-tier="${tierOfResult(r).id}" style="left:${at(acc)}%;--d:${i}"></i>`;
  }).join('');
  const edge = `<span><span>Edge of the world</span> · ${fmtKm(EDGE_KM)}</span>`;
  return `
    <div class="route-map" style="--p:${at(total).toFixed(2)}%">
      <div class="bands" aria-hidden="true">${bands}</div>
      ${past ? `<i class="edge" style="left:${at(EDGE_KM)}%" aria-hidden="true"></i>` : ''}
      <div class="walked"></div>
      ${stops}
      <div class="you"><span>You · ${fmtKm(total)}</span></div>
    </div>
    <div class="route-ends"><span>Trailhead</span>${past ? `<span class="edge-at" style="--e:${at(EDGE_KM).toFixed(2)}">${edge}</span>` : edge}</div>`;
}

function logChartHtml(results) {
  // Treasures (150) and the summit (up to 300) are drawn to scale too.
  const best = Math.max(100, ...results.map((r) => r.points));
  const step = best > 200 ? 100 : best > 100 ? 50 : 25;
  const top = Math.ceil(best / step) * step;
  const cols = results.map((r, i) => {
    const t = tierOfResult(r);
    return `
      <button type="button" class="lol" data-tier="${t.id}" data-action="answers" data-i="${i}" style="--h:${Math.max(2, (r.points / top) * 100)}%;--d:${i}" aria-label="Prompt ${i + 1}: ${esc(t.name)}, ${r.points} points. See every answer.">
        <span class="stem"><span class="head" title="${esc(t.name)}">${tierIcon(t.id, 'tinted')}</span></span>
        <span class="n">${i + 1}</span>
      </button>`;
  }).join('');
  const grid = Array.from({ length: top / step }, (_, i) => top - i * step)
    .map((v) => `<span style="bottom:${(v / top) * 100}%"><b>${v}</b></span>`).join('');
  return `<div class="lolli"><div class="grid" aria-hidden="true">${grid}</div>${cols}</div>`;
}

function renderSummary(fromPlay = false) {
  if (isSpeedGame()) {
    renderSpeedSummary();
    return;
  }
  stopTimer();
  journey = null;
  const total = sum(game.results.map((r) => r.points));
  const km = total * KM_PER_POINT;
  const max = fullScore(game.mode, game.day, game.ids.length);
  const rank = rankFor(total);
  const rows = game.results.map((r, i) => {
    const p = byId.get(r.id);
    const tier = tierOfResult(r);
    return `
      <li data-tier="${tier.id}">
        <button type="button" class="log-row" data-action="answers" data-i="${i}" aria-label="${esc(`${p?.text || ''}: ${r.answer ? answerName(r, p) : t(r.how === 'time' ? 'Out of time' : 'Gave up')}, ${tier.name}, ${r.points} points. See every answer.`)}">
          <span class="dot" aria-hidden="true">${tierIcon(tier.id, 'tinted')}</span>
          <div>
            <div class="q">${esc(p?.text || '')}</div>
            <div class="a ${r.answer ? '' : 'none'}">${r.answer ? esc(answerName(r, p)) : r.how === 'time' ? 'Out of time' : 'Gave up'} <span class="tier-name">${esc(tier.name)}</span></div>
          </div>
          <span class="pts">${r.points}</span>
          <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </button>
      </li>`;
  }).join('');
  const ranks = RANKS.map((r) => `
    <li class="${r === rank ? 'mine' : ''}"><span class="min">${ltr(`${r.min}+`)}</span><b>${esc(r.name)}</b><span class="note">${esc(r.note)}</span></li>`).join('');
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
        <h1 class="eyebrow">${daily ? `${DAILIES[game.mode].title} #${dailyNum()}` : game.mode === 'challenge' ? 'Challenge' : 'Free roam'}</h1>
        ${game.mode === 'tdaily' ? `<h2 class="summary-theme">${esc(themeDailyLabel(game.day))}</h2>` : ''}
        <div class="total"><span id="total">${animate ? 0 : total}</span><small> / ${max}</small></div>
        <div class="sum-km"><b id="sum-km">${fmtKm(animate ? 0 : km)}</b> travelled · reached <b>${esc(regionAt(km).name)}</b></div>
        <div class="rank">${esc(rank.name)}</div>
        <p class="rank-note">${esc(rank.note)}</p>
        <div class="squares" role="img" aria-label="Your tiers">${game.results.map((r) => `<span>${tierIcon(tierOfResult(r).id, 'tinted')}</span>`).join('')}</div>
        <div class="summary-actions">
          <button class="btn btn-primary" data-action="share">Share result</button>
          <button type="button" class="btn btn-ghost" id="share-image" disabled>Share image</button>
          <button type="button" class="btn btn-ghost" data-action="run-video">Make a video</button>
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
        <h3 aria-level="2">Today's route</h3>
        ${routeMapHtml(game.results)}
        <h3 aria-level="2">Expedition log <small>higher = rarer</small></h3>
        ${logChartHtml(game.results)}
      </article>
      ${game.mode === 'hdaily' ? '<article class="card picture-card" hidden></article>' : ''}
      <article class="card log-card">
        <div class="log-head"><h3 aria-level="2">Your answers</h3><span>Tap one to see every possible answer and its rating</span></div>
        <ol class="log">${rows}</ol>
      </article>
      <article class="card ranks-card"><h3 aria-level="2">Ranks</h3><ul class="ranks">${ranks}</ul></article>
      ${daily ? `<p class="next-up">Next ${game.mode === 'daily' ? '' : DAILIES[game.mode].board + ' '}expedition in <b data-countdown>${untilMidnight()}</b></p>` : ''}
    </section>`;
  if (daily) startCountdown();
  loadBoard();
  $('[data-action="share"]').focus({ preventScroll: true });
  prepareShareImage(km);
  if (game.mode === 'hdaily') showPicture(game.ids);
  if (!animate) return;
  const screen = $('.summary');
  setTimeout(() => {
    if (!screen.isConnected) return;
    screen.classList.remove('tallying');
    screen.classList.add('tallied');
    // The button couldn't take the focus while the screen was covered.
    if (document.activeElement === document.body) $('[data-action="share"]')?.focus({ preventScroll: true });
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

// --------------------------------------------------------- picture of the day

// data/pictures.json (tools/build-pictures.mjs): public-domain pictures of
// History answers from Wikimedia Commons, loaded only for the History daily's results.
let pictures = null;
function loadPictures() {
  pictures ||= fetch(fileUrl('data/pictures.json'))
    .then((res) => (res.ok ? res.json() : {}))
    .catch(() => ({}));
  return pictures;
}

/** The day's picture: the summit's treasure first, then the other treasures, then each prompt's best-known answers. */
function pictureFor(pics, ids) {
  const ps = ids.map((id) => byId.get(id)).filter(Boolean);
  for (const p of [...ps].reverse()) {
    const k = p.rule.gem && key(p.rule.gem);
    if (k && pics[k]) return { p, k, gem: true };
  }
  for (const p of ps) {
    const top = [...groupsFor(p).entries()].sort((a, b) => b[1].w - a[1].w).slice(0, 5);
    for (const [k] of top) if (pics[k]) return { p, k, gem: false };
  }
  return null;
}

const commonsFile = (file) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`;
const commonsImage = (file, width) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replace(/ /g, '_'))}?width=${width}`;

async function showPicture(ids) {
  const card = $('.picture-card');
  let pick = null;
  let pics;
  try {
    pics = await loadPictures();
    await Promise.all(ids.map((id) => byId.get(id)).filter(Boolean).map(answersFor));
    pick = card?.isConnected && pictureFor(pics, ids);
  } catch {
    /* the answers aren't in: no picture */
  }
  if (!pick) return;
  const [file, artist, year, licence] = pics[pick.k];
  const name = groupsFor(pick.p).get(pick.k)?.name || pick.p.rule.gem;
  const credit = [artist, year].filter(Boolean).join(', ');
  card.innerHTML = `
    <h3 aria-level="2">${esc(t('Picture of the day'))}</h3>
    <figure class="potd">
      <a class="potd-frame" href="${commonsFile(file)}" target="_blank" rel="noopener">
        <img src="${commonsImage(file, 720)}" srcset="${commonsImage(file, 480)} 480w, ${commonsImage(file, 720)} 720w, ${commonsImage(file, 1080)} 1080w" sizes="(max-width: 600px) 92vw, 560px" alt="${esc(shownName(name))}" decoding="async">
      </a>
      <figcaption>
        <b>${esc(shownName(name))}</b>
        <span>${esc(pick.gem ? t('The buried treasure of “{q}”', { q: t(pick.p.text) }) : t('One of the answers to “{q}”', { q: t(pick.p.text) }))}</span>
        <small>${credit ? `${esc(credit)} · ` : ''}${esc(licence === 'CC0' ? 'CC0' : t('Public domain'))} · <a href="${commonsFile(file)}" target="_blank" rel="noopener">Wikimedia Commons</a></small>
      </figcaption>
    </figure>`;
  const img = card.querySelector('img');
  img.addEventListener('load', () => card.classList.add('developed'), { once: true });
  img.addEventListener('error', () => card.remove(), { once: true });
  card.hidden = false;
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

/** How the share image and video name the round: its expedition and day. */
function shareRoundLabel() {
  const daily = isDaily(game.mode);
  const mode = game.mode === 'tdaily' ? t(DAILIES.tdaily.title) + ' · ' + t(themeDailyLabel(game.day)) : t(daily ? DAILIES[game.mode].title
    : game.mode === 'challenge' ? 'Challenge' : game.mode === 'practice' ? 'Practice' : 'Free roam');
  return { mode, day: daily ? dailyNum() : dayNumber() };
}

function prepareShareImage(km) {
  const button = $('#share-image');
  const { mode, day } = shareRoundLabel();
  const tiers = game.results.map(tierOfResult);
  // Draw before the click so browsers can share the file on the user gesture.
  shareModule().then(async ({ makeShareImage, shareResultFile }) => {
    const file = await makeShareImage({ mode, day, distance: fmtKm(km), tiers });
    button.disabled = false;
    button.addEventListener('click', async () => {
      if (await shareResultFile(file)) toast('Result image downloaded');
    });
  }).catch(() => {
    button.disabled = false;
    button.addEventListener('click', () => toast("Couldn't create the result image"));
  });
}

// ------------------------------------------------------------ run video
// A vertical video of the round for Shorts, Reels and TikTok. It records in
// real time on a canvas in a dialog, so the player watches it being made, then
// plays the finished file and offers to share or save it.

let runVideo = null; // { stop, file, url } for the video being made or shown

function runVideoInfo() {
  const total = sum(game.results.map((r) => r.points));
  const km = total * KM_PER_POINT;
  return {
    ...shareRoundLabel(),
    km,
    reached: regionAt(km).name,
    rank: t(rankFor(total).name),
    steps: game.results.map((r) => {
      const tier = tierOfResult(r);
      return {
        prompt: t(byId.get(r.id)?.text || ''),
        answer: answerName(r, byId.get(r.id)),
        missed: t(r.how === 'time' ? 'Out of time' : 'Gave up'),
        tier: { ...tier, name: t(tier.name) },
        points: r.points,
        odds: r.answer && typeof r.share === 'number' && r.share > 0 ? t(shareLine(r.share)) : '',
      };
    }),
  };
}

function clearRunVideo() {
  if (!runVideo) return;
  runVideo.stop.abort();
  if (runVideo.url) URL.revokeObjectURL(runVideo.url);
  runVideo = null;
  const player = $('#vid-player');
  player.pause();
  player.removeAttribute('src');
  player.load();
}

async function openRunVideo() {
  if (!game?.results?.length) return;
  let video;
  try {
    video = await videoModule();
  } catch {
    toast("Couldn't load the video maker. Check your connection and try again.");
    return;
  }
  if (!game?.results?.length) return;
  if (!video.videoType()) {
    toast("This browser can't record video. Try Chrome, Edge or Safari.");
    return;
  }
  clearRunVideo();
  const stop = new AbortController();
  runVideo = { stop, file: null, url: null };
  const canvas = $('#vid-canvas');
  const player = $('#vid-player');
  const bar = $('#vid-bar');
  const note = $('#vid-note');
  const share = $('#vid-share');
  const again = $('#vid-again');
  canvas.hidden = false;
  player.hidden = true;
  share.disabled = true;
  again.hidden = true;
  bar.style.width = '0%';
  $('#vid-progress').hidden = false;
  const run = runVideoInfo();
  const seconds = Math.round(video.videoSeconds(run.steps.length));
  note.textContent = `Recording your ${seconds}-second video. Keep this tab open.`;
  if (!$('#dlg-video').open) $('#dlg-video').showModal();
  video.recordRunVideo(canvas, run, {
    signal: stop.signal,
    onProgress: (f) => {
      bar.style.width = `${Math.round(f * 100)}%`;
    },
  }).then((file) => {
    if (runVideo?.stop !== stop) return;
    runVideo.file = file;
    runVideo.url = URL.createObjectURL(file);
    player.src = runVideo.url;
    canvas.hidden = true;
    player.hidden = false;
    player.play().catch(() => {});
    $('#vid-progress').hidden = true;
    share.disabled = false;
    again.hidden = false;
    const mb = (file.size / 1e6).toFixed(1);
    note.textContent = `Ready: a ${seconds}-second ${file.name.endsWith('.mp4') ? 'MP4' : 'WebM'} video (${mb} MB). Post it as a Short, Reel or TikTok.`;
  }, (error) => {
    if (error.name === 'AbortError' || runVideo?.stop !== stop) return;
    $('#vid-progress').hidden = true;
    again.hidden = false;
    note.textContent = error.message === 'hidden'
      ? 'Recording stopped because the tab was hidden. Try again and keep this tab open.'
      : "Couldn't record the video in this browser.";
  });
}

$('#dlg-video').addEventListener('close', clearRunVideo);
$('#vid-again').addEventListener('click', openRunVideo);
$('#vid-share').addEventListener('click', async () => {
  if (runVideo?.file && await (await shareModule()).shareResultFile(runVideo.file)) toast('Video downloaded');
});

// ---------------------------------------------------------- every answer
// A dialog listing every valid answer to one prompt, most common first, with
// the tier and points each would score. Big prompts have tens of thousands of
// answers, so rows are drawn a page at a time as the list scrolls.

const ALL_PAGE = 150;
const compact = { format: (n) => new Intl.NumberFormat(locale(), { notation: 'compact', maximumFractionDigits: 1 }).format(n) };
let allView = null;
let allSeq = 0;
let allObserver = null;
let allSearchTimer = null;

function oddsLabel(share) {
  if (share >= 0.0095) return fmtPct(share);
  if (share >= 0.001) return fmtPct(share, 1);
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
  const d = describeShown(r.e);
  const sub = [d !== v.usualDesc ? esc(d) : '', r.n ? esc(tr('said by {n}', { n: fmt(r.n) })) : ''].filter(Boolean).join(' · ');
  const desc = sub ? `<small>${sub}</small>` : '';
  const mine = v.mineKeys.has(r.e.k ?? key(r.name));
  html += `
    <li class="all-row${mine ? ' mine' : ''}${t.id === 'gem' ? ' is-treasure' : ''}" data-tier="${t.id}" data-i="${r.i}">
      <span class="rk">${fmt(r.i + 1)}</span>
      <span class="nm"><b>${esc(r.e ? listName(r.e, v.p) : r.name)}</b>${mine ? '<em class="you-tag">you</em>' : ''}${desc}</span>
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
    for (const r of v.rows) r.sk = [r.name, ...(r.e.aliases || []), ...(r.e.placeNames || []), ...(r.e.localNames || [])].map(key).join('|');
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
  try {
    await Promise.all([answersFor(p), nextFrame(), loadCounts([p.id], { maxAge: 15000, timeout: 2500 })]);
  } catch {
    if (seq === allSeq) $('#all-list').innerHTML = `<li class="all-empty">${esc(t("Couldn't load the answers. Check your connection and try again."))}</li>`;
    return;
  }
  if (seq !== allSeq || !dlg.open) return;

  const groups = groupsWith(liveGroups(p), result);
  const players = groups.players || 0;
  const rows = rateAnswers(atlas, ruleFor(p), groups);
  rows.forEach((r, i) => (r.i = i));
  // One answer in a round; a list of them after Blitz.
  const mineKeys = new Set(result.haul || (result.answer ? [key(result.answer)] : []));
  const mineIdx = mineKeys.size ? rows.findIndex((r) => mineKeys.has(r.e.k ?? key(r.name))) : -1;
  // Show "city in France" under a name, except where most answers would say the same thing.
  const tally = new Map();
  for (const r of rows.slice(0, 200)) {
    const d = describeShown(r.e);
    tally.set(d, (tally.get(d) || 0) + 1);
  }
  const [usualDesc, usualCount] = [...tally].sort((a, b) => b[1] - a[1])[0] || [null, 0];
  const counts = {};
  for (const r of rows) counts[r.tier] = (counts[r.tier] || 0) + 1;
  allView = {
    rows, items: rows, mineIdx, usualDesc: usualCount >= Math.min(rows.length, 200) / 2 ? usualDesc : null, sections: true,
    tier: '', query: '', queryRaw: '', searchReady: false, start: 0, end: Math.min(rows.length, ALL_PAGE),
    p, result, mineKeys,
  };

  const mine = result.haul ? null : rows[mineIdx];
  // Your score is locked in when you answer; the list shows how answers rate now.
  const mt = mine ? tierOfResult(result) : TIER_BY_ID.lost;
  const nowTier = mine && mine.tier !== mt.id ? TIER_BY_ID[mine.tier] : null;
  const you = result.haul
    ? `<div class="all-you" data-tier="path"><span class="dot" aria-hidden="true">${STOPWATCH_SVG}</span><div>${esc(t('You named {n} of {total}.', { n: fmt(mineKeys.size), total: fmt(rows.length) }))}</div></div>`
    : mine
    ? `<div class="all-you" data-tier="${mt.id}">
        <span class="dot" aria-hidden="true">${tierIcon(mt.id, 'tinted')}</span>
        <div><span class="lbl">You said</span> <b>${esc(shown(mine.e) || mine.name)}</b><br><span class="tier-name">${esc(mt.name)} · ${mt.points} pts</span> <span class="pos">#${fmt(mineIdx + 1)} of ${fmt(rows.length)}</span>${nowTier ? `<span class="now">${tierIcon(nowTier.id, 'tinted')} Now rated ${esc(nowTier.name)} (${nowTier.points}) as more people play</span>` : ''}</div>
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
    <p class="all-report">${moreApplies(p) ? `<span class="all-more">${esc(t('Smaller places that fit count too, even if they aren’t listed.'))}</span> ` : ''}<button type="button" class="btn-link" data-action="report-all">Spot a mistake in this list? Report it</button></p>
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
  // Lines about something that starts on a later day wait for it.
  for (const el of $('#dlg-help').querySelectorAll('[data-from]')) el.hidden = dayNumber() < Number(el.dataset.from);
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
      <span>${b === Infinity ? ltr(`${a}+`) : ltr(`${a}–${b}`)}</span>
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
      <div class="stat"><b>${currentStreak(mode)}</b><span>Streak</span>${freezeHtml(mode)}</div>
      <div class="stat"><b>${Math.max(s.maxStreak, streakOf(mode).longest)}</b><span>Longest</span></div>
    </div>
    <p class="freeze-note">${ICE_SVG}<span>Every ${FREEZE_EVERY} days in a row earns a <b>streak freeze</b>, up to ${FREEZE_MAX} at a time. If you miss a day, a freeze is used up and your streak carries on. ${streakOf(mode).bank ? `You hold <b>${streakOf(mode).bank}</b>.` : `Next one after ${FREEZE_EVERY - (currentStreak(mode) % FREEZE_EVERY)} more day${FREEZE_EVERY - (currentStreak(mode) % FREEZE_EVERY) === 1 ? '' : 's'} in a row.`}</span></p>
    <h3>${mode === 'daily' ? 'Daily' : DAILIES[mode].label} scores</h3>
    ${s.played ? `<div class="histogram">${hist}</div>` : `<p class="small">Finish ${DAILIES[mode].one} to start this logbook.</p>`}
    <p class="small" style="margin-top:16px">${savedCode()
    ? 'Your logbook is saved, and the same on all your devices.'
    : 'Your logbook is stored in this browser only. <button type="button" class="btn-link" data-action="login">Log in or create a login</button> to keep it on all your devices.'}</p>`;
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

// ------------------------------------------------------------- logins

// A username and a password open a player's progress on any device. A device
// that is logged in saves its progress under a key of its own (js/sync.js),
// merged with the saved copy (js/sync-merge.js) when the game opens, when a
// daily ends, a few seconds after other changes, and when the tab is hidden or
// shown again. Never during a daily round: the game in play must not change
// under the player. Devices linked with a sync code, from before there were
// logins, save theirs in the same way.

const roundInProgress = () => liveRound || !!(game && isDaily(game.mode) && game.idx < game.ids.length);
const loggedIn = () => !!savedCode() && store.login;
/** Linked with a sync code from before there were logins. */
const oldCode = () => !!savedCode() && !store.login && !store.loginPending;

function syncedPart() {
  const out = {};
  for (const k of SYNCED) out[k] = store[k];
  return out;
}

function scheduleSync(ms = SYNC_DELAY) {
  if (!savedCode()) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => syncNow(), ms);
}

/** Sync now (or join the sync already running). Resolves true when the saved copy is up to date. */
function syncNow({ creating = false } = {}) {
  if (!syncing) syncing = runSync(creating).finally(() => { syncing = null; });
  return syncing;
}

/** Do something that ends this device's key, with no sync running that would find the key gone. */
async function holdSync(fn) {
  syncInfo.held = true;
  try {
    await syncing;
    return await fn();
  } finally {
    syncInfo.held = false;
  }
}

function applyMerged(state, folded) {
  const before = stableJson(syncedPart());
  for (const k of SYNCED) store[k] = state[k];
  store.passport = normalizePassport(store.passport);
  store.syncFolded = folded;
  useBoardId(store.boardId);
  writeStore();
  return before !== stableJson(syncedPart());
}

async function runSync(creating) {
  const code = savedCode();
  if (!code) return false;
  clearTimeout(syncTimer);
  if (roundInProgress() || syncInfo.held) {
    scheduleSync();
    return false;
  }
  syncInfo.busy = true;
  showSaved();
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const cloud = await loadProgress(code);
      if (savedCode() !== code) return false;
      if (roundInProgress()) {
        scheduleSync();
        return false;
      }
      if (!cloud && !creating) {
        loggedOutElsewhere();
        return false;
      }
      const gotLogin = !!cloud?.login && !store.login; // made on another device
      if (gotLogin) {
        Object.assign(store, { login: true, loginPending: false });
        refreshUsername();
      }
      const { state, folded } = mergeProgress({ ...syncedPart(), syncFolded: store.syncFolded }, cloud?.state || null, deviceId());
      if (applyMerged(state, folded) || gotLogin) afterSyncChange();
      if (cloud && stableJson(cloud.state) === stableJson(state)) return syncDone();
      const version = await saveProgress(code, state, cloud?.version || 0);
      if (version != null) return syncDone();
      if (!cloud) throw new Error('code taken');
      // Another device saved first: load its copy and merge again.
    }
    throw new Error('busy');
  } catch (err) {
    syncInfo.error = err;
    if (savedCode()) scheduleSync(60000);
    return false;
  } finally {
    syncInfo.busy = false;
    showSaved();
  }
}

function syncDone() {
  syncInfo.at = Date.now();
  syncInfo.error = null;
  return true;
}

/** Progress arrived from another device: refresh what's on screen. */
function afterSyncChange() {
  flushScores();
  if (!game && document.querySelector('.screen.home')) renderHome();
  if ($('#dlg-stats').open) openStats();
  if ($('#dlg-passport').open) openPassport();
}

/**
 * Stop being logged in here. With `keep` the progress stays in this browser;
 * without, it starts fresh. Whoever played here before the login gets their
 * own progress back: true if so.
 */
function leaveLogin({ keep }) {
  clearTimeout(syncTimer);
  const last = store.login ? { member: memberId(), name: username() } : null;
  const guest = takeGuest();
  rememberCode(guest?.code || null);
  if (guest) {
    swapDevice({ id: guest.id, sent: guest.sent || [] });
    replaceStore(guest.store);
  } else if (keep) {
    // A new id, so that this browser no longer speaks for the login. Its own
    // answers stay counted under the old one, for if it logs in again.
    store.syncFolded = { ...store.syncFolded, [deviceId()]: ownTally(store.passport, store.syncFolded) };
    Object.assign(store, { login: false, loginPending: false, lastLogin: last, boardId: null, username: null });
    delete store.groups;
    delete store.profile;
    swapDevice();
  } else {
    swapDevice({ sent: [] });
    replaceStore(null);
  }
  setBoardId(savedCode() ? store.boardId : null);
  Object.assign(syncInfo, { at: 0, error: null });
  writeStore();
  return !!guest;
}

/** The key stopped working: the password was changed, or the login deleted, on another device. */
function loggedOutElsewhere() {
  const text = store.login ? 'You were logged out from another device.' : 'Your sync code was deleted on another device.';
  if (leaveLogin({ keep: true })) {
    restart(text);
    return;
  }
  if (!game && document.querySelector('.screen.home')) renderHome();
  if ($('#dlg-login').open) openLogin();
  toast(text);
}

/** Start the page again for another player, so nothing of the last one stays in memory. */
function restart(text) {
  frozen = true;
  try {
    sessionStorage.setItem(FLASH_KEY, text);
  } catch {
    /* private mode: no message */
  }
  scrollTo(0, 0);
  location.reload();
}

/** What there was to say when the page started again. */
function showFlash() {
  try {
    const text = sessionStorage.getItem(FLASH_KEY);
    sessionStorage.removeItem(FLASH_KEY);
    if (text) toast(text);
  } catch {
    /* private mode */
  }
}

document.addEventListener('visibilitychange', () => {
  if (savedCode()) syncNow();
  // Left open since another day: the home screen starts again, with the newest version.
  if (!document.hidden && !game && !blitz && dayNumber() !== bootDay && !document.querySelector('dialog[open]')) location.reload();
});

// Logged in or out in another tab: this one starts again too, before it can
// save the last player's progress over the next one's.
window.addEventListener('storage', (ev) => {
  if ((ev.key === 'geolinn:device' && ev.oldValue) || (ev.key === 'geolinn:sync' && !ev.oldValue !== !ev.newValue)) {
    frozen = true;
    location.reload();
  }
});

if (savedCode()) setBoardId(store.boardId);

/** What someone without a login has done in this browser, as [label, value], or null if nothing. */
function ownThings() {
  const days = Object.values(DAILIES).reduce((n, d) => n + Object.keys(store[d.stats].scores).length, 0);
  const places = Object.keys(store.passport.e || {}).length;
  if (!days && places < 2 && !username() && !myGroupList().length && !topBlitz()) return null; // one place is the practice round
  return [
    username() && ['Username', nameHtml(username())],
    days && ['Dailies finished', fmt(days)],
    places && ['Places named', fmt(places)],
    myKm() && ['Distance', fmtKm(myKm())],
  ].filter(Boolean);
}

/**
 * Log this browser in with the key it was given. `mine`: its own progress
 * joins the login's. Otherwise that is set aside until they log out.
 */
async function joinLogin({ key, name, cloud }, mine) {
  const { bringAlong } = await loginModule();
  const own = ownThings();
  // Its username, groups and scores move first: if that fails, nothing has changed here.
  if (own && mine && (await bringAlong(key, memberId()))?.error) throw new Error('logged out');
  if (own && !mine) {
    const { id, sent } = swapDevice({ sent: [] });
    try {
      setAside({ store: { ...store }, code: savedCode(), id, sent });
    } catch (err) {
      swapDevice({ id, sent }); // no room to keep it, so it stays
      throw err;
    }
    replaceStore(null);
  }
  clearTimeout(syncTimer);
  rememberCode(key);
  const { state, folded } = mergeProgress({ ...syncedPart(), syncFolded: store.syncFolded }, cloud.state, deviceId());
  setBoardId(state.boardId);
  Object.assign(store, { login: true, loginPending: false, lastLogin: null, username: name ? { name, member: memberId() } : null });
  delete store.groups;
  delete store.profile;
  applyMerged(state, folded);
  await Promise.race([syncNow(), new Promise((done) => setTimeout(done, 6000))]); // or the next time it opens
  restart(name ? `Welcome back, ${name}` : 'Welcome back');
}

// The login window.
let loginUi = { view: 'in', name: '', notice: '', busy: false, joining: null };

const LOGIN_TITLES = {
  in: 'Log in', yours: 'Log in', new: 'Create a login', done: 'Your login', account: 'Your login', code: 'Old sync code', password: 'Change password', logout: 'Log out', delete: 'Delete my login',
};
// The main button of each view, and what it says while it works.
const LOGIN_GO = {
  in: ['Log in', 'Logging in…'], yours: ['Yes, add it to my login', 'Logging in…'], new: ['Create my login', 'Creating your login…'], code: ['Link this device', 'Linking…'],
  password: ['Change password', 'Saving…'], logout: ['Log out', 'Logging out…'], delete: ['Delete my login', 'Deleting…'],
};
const LOGIN_ERRORS = {
  unknown: 'Nobody has that username. Check how you spelled it.',
  no_login: 'That username has no login yet. Create one on the device where you picked the name.',
  wrong: "That password isn't right. Try again.",
  wait: 'Too many tries. Wait 15 minutes and try again.',
};

const EYE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/><path d="M4.5 4.5l15 15" class="slash"/></svg>';

const KEY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="15.5" r="4.5"/><path d="m11.3 12.2 8.2-8.2M16 7.5l3 3M13 10.5l2 2"/></svg>';

const PRIVACY_NOTE = `
  <details class="account-privacy">
    <summary>What is saved, and who can see it</summary>
    <p>Your username, your password in scrambled form, and your game progress: daily results, streaks, and your passport's stamps and badges. No email.</p>
    <p>It is stored with Supabase, the service that runs Geolinn's database. Your password is scrambled before it leaves this device, so nobody can read it there. Other players see your username and scores, and your profile if you make it public.</p>
    <p><b>Delete my login</b> removes all of it, for good.</p>
  </details>`;

/** On the home screen. */
function loginRowHtml() {
  const row = (title, line) => rowHtml({ action: 'login', art: DEVICES_SVG, title, line, cls: 'login-row' });
  if (loggedIn()) return row(username() ? `Logged in as ${nameHtml(username())}` : 'Your login', 'Your progress is saved on all your devices');
  if (oldCode()) return row('Create a login', 'It takes the place of your sync code');
  if (store.lastLogin) return row('Log in again', 'You were logged out from another device');
  return row('Log in or create a login', 'Keep your progress on all your devices');
}

/** Beside the player's name in the passport. */
const loginButton = () => `<button type="button" class="btn-link" data-action="login">${loggedIn() ? 'Your login' : oldCode() || username() ? 'Create a login' : 'Log in'}</button>`;

function agoText(ms) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  return m < 60 ? `${plural(m, 'minute')} ago` : `${plural(Math.round(m / 60), 'hour')} ago`;
}

const loginTabs = (on) => `
  <div class="segmented" role="group" aria-label="Log in or create a login">
    ${[['in', 'Log in'], ['new', 'Create a login']].map(([view, label]) => `<button type="button" class="seg ${view === on ? 'on' : ''}" data-action="login-view" data-view="${view}" aria-pressed="${view === on}">${label}</button>`).join('')}
  </div>`;

/** The username's field, or their username as it is, for the browser to save with the password. */
function loginNameHtml(name, { fixed = false, hint = '' } = {}) {
  return `
    <label class="report-field">
      <span>Username</span>
      <input type="text" id="login-name" name="username" maxlength="${NICK_MAX}" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(name)}" ${fixed ? 'readonly' : 'required'}>
      ${hint ? `<small>${hint}</small>` : ''}
    </label>`;
}

function loginPassHtml(label, kind) {
  return `
    <div class="report-field">
      <label for="login-pass">${label}</label>
      <span class="pass-wrap">
        <input type="password" id="login-pass" name="password" maxlength="100" autocomplete="${kind}-password" autocapitalize="none" spellcheck="false" required>
        <button type="button" class="pass-eye" data-action="login-eye" aria-pressed="false" aria-label="Show password">${EYE_SVG}</button>
      </span>
      ${kind === 'new' ? '<small>At least 8 characters. Three random words work well.</small>' : ''}
    </div>`;
}

function loginHtml() {
  const u = loginUi;
  const name = username();
  const notice = u.notice ? `<p class="login-notice">${esc(u.notice)}</p>` : '';
  const err = '<p class="report-error" id="login-error" role="alert"></p>';
  const go = (cls = 'btn-primary') => `<button type="submit" class="btn ${cls}" id="login-go">${LOGIN_GO[u.view][0]}</button>`;
  const to = (view, label, cls = 'btn-link') => `<button type="button" class="${cls}" data-action="login-view" data-view="${view}">${label}</button>`;
  const old = oldCode();
  switch (u.view) {
    case 'yours':
      return `
        <p class="lede">Is the progress on this device yours?</p>
        <p>Someone played here without logging in:</p>
        <dl class="login-own">${ownThings().map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
        <p class="small">If you leave it out, it comes back when you log out.</p>
        ${err}
        <div class="report-actions">
          ${go()}
          <button type="button" class="btn btn-ghost" data-action="login-not-mine">No, leave it out</button>
        </div>`;
    case 'new':
      return `
        ${old ? '' : loginTabs('new')}
        ${notice}
        <p>${old
          ? 'Your login takes the place of your sync code. Devices already linked with the code stay linked.'
          : "Keep your passport, streaks and daily results on all your devices, and safe if this browser's data is ever cleared. You don't need a login to play."}</p>
        ${name ? loginNameHtml(name, { fixed: true }) : loginNameHtml(u.name, { hint: "2 to 16 characters. Everyone can see it, so don't use your full name." })}
        ${loginPassHtml('Password', 'new')}
        <p class="login-warn">${KEY_SVG}<span>There's no email, so a forgotten password can't be reset. Let your browser save it, or write it down.</span></p>
        ${err}
        <div class="report-actions">${go()}</div>
        ${old ? `<p class="login-links">${to('in', 'I already have a login')} ${to('delete', 'Delete my data', 'btn-link account-delete')}</p>` : ''}
        ${PRIVACY_NOTE}`;
    case 'done':
      return `
        <p class="lede">Your login is ready.</p>
        <p class="name-plate">${nameHtml(name)}</p>
        <p>On your other devices, open geolinn.com, choose <b>Log in</b>, and type this username and your password. Your passport, streaks and daily results come along.</p>
        <div class="report-actions"><button type="button" class="btn btn-primary" onclick="this.closest('dialog').close()">Done</button></div>`;
    case 'account':
      return `
        ${notice}
        ${name ? `<p class="name-plate">${nameHtml(name)}</p>` : `<p>You don't have a username any more. ${nameButton()}</p>`}
        <p>Log in with this username and your password on any device, and your progress comes along.</p>
        <p class="account-status" id="login-status" aria-live="polite"></p>
        <div class="report-actions login-account">
          <button type="button" class="btn btn-ghost" data-action="login-save" id="login-save">Save now</button>
          ${to('logout', 'Log out', 'btn btn-ghost')}
        </div>
        <p class="login-links">${name ? nameButton() : ''} ${to('password', 'Change password')} ${to('delete', 'Delete my login', 'btn-link account-delete')}</p>
        ${PRIVACY_NOTE}`;
    case 'code':
      return `
        <p>Type the sync code from your other device. Progress on this device will be added to it.</p>
        <label class="report-field">
          <span>Sync code</span>
          <input type="text" id="sync-input" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="XXXX-XXXX-XXXX" required>
        </label>
        ${err}
        <div class="report-actions">${go()}${to('in', 'Back', 'btn btn-ghost')}</div>`;
    case 'password':
      return `
        <p>Your other devices will be logged out.</p>
        <input type="text" name="username" autocomplete="username" value="${esc(name || '')}" class="sr-only" tabindex="-1" aria-hidden="true" readonly>
        ${loginPassHtml('New password', 'new')}
        ${err}
        <div class="report-actions">${go()}${to('account', 'Cancel', 'btn btn-ghost')}</div>`;
    case 'logout':
      return `
        <p class="lede">Log out on this device?</p>
        <p>Your progress is saved in your login. It leaves this device until you log in again.</p>
        ${err}
        <div class="report-actions">${go()}${to('account', 'Stay logged in', 'btn btn-ghost')}</div>`;
    case 'delete':
      return `
        ${store.login ? `
        <p class="lede">Delete your login?</p>
        <p>This deletes your login, username, public profile, leaderboard scores and saved progress, for good. Your other devices will be logged out.</p>` : `
        <p class="lede">Delete your saved progress?</p>
        <p>This deletes everything saved under your sync code, for good. Your other devices will stop syncing.</p>
        ${name ? '<p>Your username goes too, and someone else can pick it.</p>' : ''}`}
        <p class="small">Progress on this device stays in this browser.</p>
        ${err}
        <div class="report-actions">
          <button type="submit" class="btn btn-danger" id="login-go">${store.login ? 'Delete my login' : 'Delete my data'}</button>
          ${to(store.login ? 'account' : 'new', 'Keep it', 'btn btn-ghost')}
        </div>`;
    default:
      return `
        ${old ? '' : loginTabs('in')}
        ${notice}
        ${loginNameHtml(u.name)}
        ${loginPassHtml('Password', 'current')}
        ${err}
        <div class="report-actions">${go()}${old ? to('new', 'Back', 'btn btn-ghost') : ''}</div>
        <details class="account-privacy">
          <summary>Forgot your password?</summary>
          <p>There's no email to reset it with. If you're still logged in on another device, open <b>Your login</b> there and choose <b>Change password</b>.</p>
        </details>
        ${old ? '' : `<p class="login-links">${to('code', 'I have an old sync code')}</p>`}`;
  }
}

function showLogin(patch = {}) {
  const field = $('#login-name:not([readonly])');
  loginUi = { ...loginUi, ...(field ? { name: field.value } : {}), busy: false, notice: '', ...patch };
  $('#login-title').textContent = loginUi.view === 'delete' && !store.login ? 'Delete my data' : LOGIN_TITLES[loginUi.view];
  $('#login-body').innerHTML = loginHtml();
  $('#login-body').scrollTop = 0;
  showSaved();
}

/** Say how the last save went, in the open window. */
function showSaved() {
  const line = $('#login-status');
  if (!line) return;
  line.textContent = syncInfo.busy ? 'Saving…'
    : syncInfo.error ? "Couldn't reach Geolinn just now. It will try again."
      : syncInfo.at ? `Saved ${agoText(syncInfo.at)}` : 'Not saved yet on this visit';
  $('#login-save').disabled = syncInfo.busy;
}

/** Open the window: on `view`, or on what this browser needs. */
function openLogin({ view = null } = {}) {
  loginModule().catch(() => {}); // so it's here when they press the button
  const back = !savedCode() && store.lastLogin;
  const best = savedCode() || (!back && ownThings()) ? 'new' : 'in';
  loginUi = { ...loginUi, name: back?.name || '', joining: null };
  $('#login-body').textContent = '';
  showLogin({
    view: loggedIn() ? 'account' : view || best,
    notice: back ? 'This device was logged out, because the password was changed or the login was deleted on another device. The progress here is still yours.' : '',
  });
  if (!$('#dlg-login').open) $('#dlg-login').showModal();
  // A keyboard would cover half of a phone's screen, so there they tap the field themselves.
  if (matchMedia('(hover: hover)').matches) setTimeout(() => $('#login-body input:not([readonly])')?.focus(), 50);
}

function loginBusy() {
  loginUi.busy = true;
  $('#login-error').textContent = '';
  for (const el of $('#login-body').querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid');
  const go = $('#login-go');
  go.disabled = true;
  go.textContent = LOGIN_GO[loginUi.view][1];
}

/** Say what went wrong, without touching what they typed. */
function loginProblem(text, field = null) {
  loginUi.busy = false;
  const go = $('#login-go');
  if (!go) return;
  go.disabled = false;
  go.textContent = loginUi.view === 'delete' && !store.login ? 'Delete my data' : LOGIN_GO[loginUi.view][0];
  $('#login-error').textContent = text;
  const el = field && $(field);
  if (!el) return;
  el.setAttribute('aria-invalid', 'true');
  el.focus();
}

$('#dlg-login').addEventListener('close', () => {
  const { joining, busy } = loginUi;
  loginUi.joining = null;
  // Closed at "is it yours?": the key they were given is let go.
  if (joining && !busy) loginModule().then((m) => m.logOut(joining.key)).catch(() => {});
});

/** Whether this browser keeps what is saved: some private windows don't. */
function canRemember() {
  try {
    localStorage.setItem('geolinn:try', '1');
    localStorage.removeItem('geolinn:try');
    return true;
  } catch {
    return false;
  }
}

const offlineText = "Couldn't reach Geolinn. Check your connection and try again.";
const finishRoundText = 'Finish the daily you are playing first, then try again.';

$('#login-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (loginUi.busy) return;
  const work = {
    in: submitLogin, yours: () => finishLogin(true), new: submitNewLogin, code: submitCode, password: submitPassword, logout: submitLogout, delete: submitDelete,
  }[loginUi.view];
  if (!work) return;
  if (roundInProgress()) {
    loginProblem(finishRoundText);
    return;
  }
  if (!canRemember()) {
    loginProblem("This browser doesn't let Geolinn save anything, so it can't stay logged in.");
    return;
  }
  try {
    await work();
  } catch {
    loginProblem(offlineText);
  }
});

async function submitLogin() {
  const name = tidyName($('#login-name').value);
  const pass = $('#login-pass').value;
  if (!name) return loginProblem('Type your username.', '#login-name');
  if (!pass) return loginProblem('Type your password.', '#login-pass');
  loginBusy();
  const { logIn, logOut } = await loginModule();
  const res = await logIn(name, pass);
  if (!res?.key) return loginProblem(LOGIN_ERRORS[res?.error] || GROUP_ERRORS.invalid, res?.error === 'wrong' || res?.error === 'wait' ? '#login-pass' : '#login-name');
  const letGo = () => logOut(res.key).catch(() => {});
  let cloud = null;
  try {
    cloud = await loadProgress(res.key);
  } catch (err) {
    letGo();
    throw err;
  }
  if (!$('#dlg-login').open || !cloud) return letGo(); // closed meanwhile
  loginUi.joining = { key: res.key, name: res.name, cloud };
  // Progress that came from this very login needs no question.
  if (!ownThings() || store.lastLogin?.member === cloud.state.boardId) return finishLogin(true);
  return showLogin({ view: 'yours' });
}

async function finishLogin(mine) {
  loginBusy();
  await joinLogin(loginUi.joining, mine);
}

/** Progress has to be saved before it can have a login. */
async function saveFirst() {
  await syncing;
  if (savedCode()) return syncNow();
  for (let i = 0; i < 3; i++) {
    rememberCode(newCode());
    store.loginPending = true;
    if (await syncNow({ creating: true })) return true;
    rememberCode(null);
    store.loginPending = false;
    if (syncInfo.error?.message !== 'code taken') break;
  }
  return false;
}

async function submitNewLogin() {
  const pass = $('#login-pass').value;
  const name = username() || tidyName($('#login-name').value);
  const problem = username() ? null : usernameProblem(name);
  if (problem) return loginProblem(problem, '#login-name');
  if (!pass) return loginProblem('Type a password.', '#login-pass');
  const { passwordProblem, createLogin } = await loginModule();
  const weak = passwordProblem(pass, name);
  if (weak) return loginProblem(weak, '#login-pass');
  loginBusy();
  if (!username()) {
    const member = memberId();
    const res = await claimUsername(name);
    if (!res?.name) return loginProblem(USERNAME_ERRORS[res?.error] || GROUP_ERRORS.invalid, '#login-name');
    keepUsername(res.name, member);
  }
  const linked = !!savedCode();
  if (!(await saveFirst())) return linked && !savedCode() ? null : loginProblem(offlineText); // null: logged out just now
  const res = await createLogin(savedCode(), pass);
  if (res?.error === 'no_name') {
    // Taken down since this browser last asked.
    keepUsername(null);
    showLogin({ view: 'new' });
    return loginProblem('Pick a username first.', '#login-name');
  }
  if (!res?.ok && res?.error !== 'exists') return loginProblem(GROUP_ERRORS.invalid);
  if (res.key) rememberCode(res.key);
  Object.assign(store, { login: true, loginPending: false, lastLogin: null });
  save();
  if (!game && document.querySelector('.screen.home')) renderHome();
  if ($('#dlg-passport').open) openPassport();
  return res.ok ? showLogin({ view: 'done' })
    : showLogin({ view: 'account', notice: 'You already made a login on another device. If you forgot its password, change it here.' });
}

async function submitPassword() {
  const pass = $('#login-pass').value;
  if (!pass) return loginProblem('Type a password.', '#login-pass');
  const { passwordProblem, changePassword } = await loginModule();
  const weak = passwordProblem(pass, username() || '');
  if (weak) return loginProblem(weak, '#login-pass');
  loginBusy();
  const res = await holdSync(async () => {
    const done = await changePassword(savedCode(), pass);
    if (done?.key) rememberCode(done.key);
    return done;
  });
  if (res?.error === 'logged_out') return loggedOutElsewhere();
  if (!res?.ok) return loginProblem(GROUP_ERRORS.invalid);
  showLogin({ view: 'account' });
  return toast('Password changed. Your other devices are logged out.');
}

async function submitLogout() {
  loginBusy();
  await syncing;
  const saved = await syncNow();
  if (!savedCode()) return null; // logged out from another device just now
  const { logOut } = await loginModule();
  const out = saved && (await holdSync(() => logOut(savedCode()).then(() => true, () => false)));
  if (!out) return loginProblem("Couldn't save your latest progress, so you're still logged in. Check your connection and try again.");
  leaveLogin({ keep: false });
  return restart("You're logged out.");
}

async function submitDelete() {
  loginBusy();
  const { deleteAccount } = await loginModule();
  await holdSync(() => deleteAccount(savedCode()));
  const text = store.login ? 'Your login and everything saved in it are deleted.' : 'Everything saved under your sync code is deleted.';
  const guest = leaveLogin({ keep: true });
  store.lastLogin = null;
  if (guest) return restart(text);
  save();
  $('#dlg-login').close();
  if (!game && document.querySelector('.screen.home')) renderHome();
  if ($('#dlg-passport').open) openPassport();
  return toast(text);
}

/** Link this browser with a sync code from before there were logins. */
async function submitCode() {
  const code = cleanCode($('#sync-input').value);
  if (!code) return loginProblem('A sync code has 12 letters and numbers, like 7KQ2-M9XD-4TRB.', '#sync-input');
  loginBusy();
  const cloud = await loadProgress(code);
  if (!cloud) return loginProblem('Nothing is saved under that code. Check it and try again.', '#sync-input');
  rememberCode(code);
  store.login = cloud.login === true;
  if (await syncNow()) toast('Linked. Your progress now follows you on this device.');
  if (!savedCode()) return null;
  if (!game) renderHome();
  return showLogin({ view: store.login ? 'account' : 'new' });
}

// ---------------------------------------------------------------- events

document.addEventListener('change', (ev) => {
  if (ev.target.id === 'hot-toggle') {
    store.free.hot = ev.target.checked;
    save();
  }
});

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
    const topics = $('#topics-sum');
    if (topics) topics.textContent = topicsText();
    return;
  }
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  if (!atlas && !['help', 'stats', 'theme', 'sound', 'passport'].includes(action) && !action.startsWith('login')) return;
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
    case 'odaily':
    case 'edaily':
      startDaily(action).catch(loadFailed);
      break;
    case 'efree':
      startEmpires().catch(loadFailed);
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
    case 'run-video':
      openRunVideo();
      break;
    case 'language':
      openLanguages();
      break;
    case 'profile-make':
      needUsername(saveProfile);
      break;
    case 'profile-update':
      saveProfile();
      break;
    case 'profile-copy':
      navigator.clipboard.writeText(profileUrl(store.profile.code)).then(() => toast(t('Link copied'))).catch(() => window.prompt('Copy your link:', profileUrl(store.profile.code)));
      break;
    case 'profile-remove':
      unpublishProfile().catch(() => {}).finally(() => {
        delete store.profile;
        save();
        openPassport();
        toast(t('Your profile is down.'));
      });
      break;
    case 'post-mode':
      renderPost({ ...postState, mode: el.dataset.mode, idx: 0 });
      break;
    case 'post-ahead':
      renderPost({ ...postState, ahead: Number(el.dataset.ahead), idx: 0 });
      break;
    case 'post-format':
      renderPost({ ...postState, tall: el.dataset.tall === '1' });
      break;
    case 'post-q':
      renderPost({ ...postState, idx: postState.idx + Number(el.dataset.step) });
      break;
    case 'post-download':
      if (postFile) {
        const url = URL.createObjectURL(postFile);
        const a = document.createElement('a');
        a.href = url;
        a.download = postFile.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      break;
    case 'post-copy':
      navigator.clipboard.writeText(postCaption()).then(() => toast(t('Caption copied'))).catch(() => $('.post-caption textarea')?.select());
      break;
    case 'recap-close':
      store.recapSeen = lastWeek()?.[0] ?? null;
      save();
      el.closest('.recap-card')?.remove();
      break;
    case 'claim':
      sendClaim(el);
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
    case 'username':
      needUsername();
      break;
    case 'username-change':
      changeUsername();
      break;
    case 'username-close':
      closeUsername();
      break;
    case 'free':
      if (store.free.cats.length) startFree(store.free.cats).catch(loadFailed);
      else renderHome();
      break;
    case 'again':
      (game?.mode === 'efree' ? startEmpires() : startFree(game?.cats || store.free.cats)).catch(loadFailed);
      break;
    case 'giveup':
      if (liveRound) endRound(null, 'gaveup');
      break;
    case 'map-dig':
      onMapDig();
      break;
    case 'practise-topic':
      if (CATEGORIES[el.dataset.topic]) {
        $('#dlg-passport')?.close();
        startFree([el.dataset.topic]).catch(loadFailed);
      }
      break;
    case 'practice-skip':
    case 'practice-login':
      liveRound = false;
      renderHome();
      if (action === 'practice-login') openLogin({ view: 'in' });
      break;
    case 'practice-done':
      if (journey) journey.skip();
      else if (store.challenge) startChallenge().catch(loadFailed);
      else startDaily().catch(loadFailed);
      break;
    case 'yesterday':
      renderYesterday(el.dataset.mode).catch(loadFailed);
      break;
    case 'otd':
      startOnThisDay().catch(loadFailed);
      break;
    case 'groups':
      openGroups();
      break;
    case 'group-make':
      showGroups({ view: 'make', error: '' });
      $('#group-name')?.focus();
      break;
    case 'group-join':
      showGroups({ view: 'join', error: '' });
      $('#group-code')?.focus();
      break;
    case 'groups-back':
      showGroups({ view: 'start', error: '', busy: false });
      break;
    case 'group-open':
      if ($('#dlg-groups').open) {
        showGroups({ view: 'board', code: el.dataset.code, board: null, error: '', busy: false });
        loadGroupBoard();
      } else openGroupBoard(el.dataset.code, el.dataset.mode);
      break;
    case 'group-mode':
      showGroups({ mode: el.dataset.mode, board: null, error: '' });
      loadGroupBoard();
      break;
    case 'group-leave':
      showGroups({ view: 'leave', error: '' });
      break;
    case 'group-leave-confirm':
      leaveThisGroup();
      break;
    case 'group-copy':
      copyText(inviteLink(groupsUi.code)).then((ok) => toast(ok ? 'Invite link copied' : `Your invite code is ${showGroupCode(groupsUi.code)}`));
      break;
    case 'group-share': {
      const g = myGroupList().find((x) => x.code === groupsUi.code);
      navigator.share?.({ title: 'Geolinn', text: `Join my Geolinn group${g ? ` "${g.name}"` : ''} and let's compare scores on the daily expedition.`, url: inviteLink(groupsUi.code) }).catch(() => {});
      break;
    }
    case 'group-play':
      $('#dlg-groups').close();
      startDaily(el.dataset.mode).catch(loadFailed);
      break;
    case 'blitz':
      openBlitz().catch(loadFailed);
      break;
    case 'install':
      install();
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
    case 'login':
      $('#dlg-install').close();
      $('#dlg-username').close();
      openLogin({ view: el.dataset.view });
      break;
    case 'login-view':
      if (!loginUi.busy) showLogin({ view: el.dataset.view });
      break;
    case 'login-eye': {
      const field = $('#login-pass');
      const show = field.type === 'password';
      field.type = show ? 'text' : 'password';
      el.setAttribute('aria-pressed', String(show));
      el.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      break;
    }
    case 'login-not-mine':
      if (!loginUi.busy) finishLogin(false).catch(() => loginProblem(offlineText));
      break;
    case 'login-save':
      syncNow();
      break;
    default:
  }
});

// Audio may only start after a tap or key press.
// While a guess is typed, fetch the file of smaller places it would be in, so
// that looking it up takes no time if the atlas doesn't have it.
let warmTimer = null;
document.addEventListener('input', (ev) => {
  if (ev.target.id !== 'guess' || !liveRound) return;
  clearTimeout(warmTimer);
  const p = byId.get(game?.ids[game.idx]);
  if (!p || isSpeed(p) || !moreApplies(p)) return;
  warmTimer = setTimeout(() => warmUp(ev.target.value, lang), 350);
});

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
  const head = (extra = '') => `<div class="board-head"><h3 aria-level="2">Today's ${game?.mode === 'daily' ? '' : DAILIES[game.mode].board + ' '}leaderboard</h3>${extra}</div>`;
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
    <li class="${r.me ? 'me' : ''}"><span class="rk">${rank}</span><span class="nm">${nameHtml(r.name)}${r.me ? ' <small>(you)</small>' : ''}</span><b>${r.score}</b></li>`;
  let rank = 0;
  let prev = null;
  const rows = top.map((r, i) => {
    if (r.score !== prev) rank = i + 1;
    prev = r.score;
    return row(r, rank);
  }).join('');
  const meRow = mine && !top.some((r) => r.me) ? `<li class="gap" aria-hidden="true">⋯</li>${row({ name: playerName(), score: mine.score, me: true }, mine.rank)}` : '';
  return `
    ${head(`<span class="eyebrow">${plural(players, 'explorer')}</span>`)}
    <p class="board-beat">${line}</p>
    <ol class="board-list">${rows}${meRow}</ol>
    <p class="board-name">You're on the board as <b translate="no">${esc(playerName())}</b>. ${nameButton()}</p>
    ${groupLinksHtml(game.mode)}`;
}

/** On the results screen: how did your groups do? */
function groupLinksHtml(mode) {
  const list = myGroupList();
  if (!list.length) return '<p class="board-name"><button type="button" class="btn-link" data-action="groups">Compare scores with friends in a group</button></p>';
  return `<p class="board-name group-jump"><span>See your group${list.length > 1 ? 's' : ''}:</span> ${list.map((g) => `<button type="button" class="btn-link" data-action="group-open" data-code="${esc(g.code)}" data-mode="${mode}">${esc(g.name)}</button>`).join(' · ')}</p>`;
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

function openLanguages() {
  $('#lang-list').innerHTML = LANGS.map(([code, name]) => `
    <li><button type="button" class="lang-btn${code === lang ? ' on' : ''}" data-lang="${code}" lang="${code}"
      aria-pressed="${code === lang}">${esc(name)}</button></li>`).join('');
  $('#dlg-lang').showModal();
}

$('#lang-list').addEventListener('click', (ev) => {
  const code = ev.target.closest('[data-lang]')?.dataset.lang;
  if (!code) return;
  if (code === lang) $('#dlg-lang').close();
  else setLang(code);
});

const bootDay = dayNumber();

/** A link that opens a daily or Blitz at once, from the app's icon or a video: ?play=hdaily. */
function readPlayLink() {
  const what = new URLSearchParams(location.search).get('play');
  if (!what) return null;
  history.replaceState(null, '', location.pathname + location.hash);
  const mode = MODE_ALIAS[what] || what;
  return Object.hasOwn(DAILIES, mode) || mode === 'blitz' ? mode : null;
}

(async function boot() {
  setSoundEnabled(store.sound !== false);
  syncSoundButton();
  await initI18n();
  document.documentElement.classList.remove('i18n-wait'); // translated: show the page
  try {
    await loadData();
    readChallengeLink();
    const groupCode = readGroupLink();
    const review = readReviewLink();
    const profile = readProfileLink();
    const post = readPostLink();
    const friend = await readBlitzLink().catch(() => null);
    const play = readPlayLink();
    $('#screen-loading')?.removeAttribute('aria-busy');
    if (review) renderReview(review);
    else if (post) renderPost(post);
    else if (profile !== null) renderProfile(profile);
    else if (groupCode !== null) {
      renderHome();
      openGroups({ view: 'join', prefill: groupCode ? showGroupCode(groupCode) : '' });
    } else if (friend) await openBlitz(friend).catch(() => renderHome());
    else if (play) await (play === 'blitz' ? openBlitz() : startDaily(play)).catch(() => renderHome());
    else if (isNewPlayer()) await startPractice().catch(() => renderHome());
    else {
      renderHome();
      noticeFreezes();
    }
    showFlash();
    loadAhead();
    startWorker();
    flushScores();
    refreshUsername();
    if (savedCode()) syncNow();
  } catch (err) {
    loadFailed(err);
    app.querySelector('[data-action="home"]')?.setAttribute('onclick', 'location.reload()');
  }
})();
