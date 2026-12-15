// Geolinn: the browser game. Screens: home, play (prompt + reveal), summary.

import {
  buildAtlas, compileRule, matchGuess, describe, answerGroups, scoreAnswer, summarize,
  dailyPrompts, randomPrompts, dayNumber, CATEGORIES, PROMPTS_PER_GAME,
} from './engine.js';
import { key } from './text.js';

const STORE_KEY = 'geolinn:v1';
const DATA_VERSION = '1';
const ROUND_SECONDS = 30;
const ALL_CATS = Object.keys(CATEGORIES);

const TIERS = [
  { id: 0, min: 0, name: 'Lost', emoji: '⬛', note: 'No answer in time' },
  { id: 1, min: 1, name: 'Tourist trap', emoji: '🟧', note: 'What most people say' },
  { id: 2, min: 30, name: 'Well-trodden', emoji: '🟨', note: 'A popular pick' },
  { id: 3, min: 55, name: 'Scenic route', emoji: '🟩', note: 'Off the main road' },
  { id: 4, min: 80, name: 'Remote', emoji: '🟦', note: 'Few would think of it' },
  { id: 5, min: 95, name: 'Uncharted', emoji: '🟪', note: 'Almost nobody goes here' },
];

const RANKS = [
  [0, 'Day tripper'], [150, 'Weekend wanderer'], [280, 'Backpacker'], [400, 'Explorer'],
  [500, 'Pathfinder'], [580, 'Cartographer'], [650, 'Legend of the atlas'],
];

const CAT_ICONS = {
  countries: '<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>',
  cities: '<path d="M3 21h18M5 21V10l5-3v14M10 21V4l9 4v13M13.5 9.5h2M13.5 13h2M13.5 16.5h2"/>',
  us: '<path d="m12 3.5 2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.4l-5.1 2.8L8 13.5l-4.3-4 5.8-.7z"/>',
  nature: '<path d="m2.5 20 6.5-12 4 7 3-4.5 5.5 9.5z"/>',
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

function tierFor(points) {
  if (!points) return TIERS[0];
  let t = TIERS[1];
  for (const tier of TIERS) if (points >= tier.min && tier.min > 0) t = tier;
  return t;
}

function rankFor(total) {
  let r = RANKS[0][1];
  for (const [min, name] of RANKS) if (total >= min) r = name;
  return r;
}

function catIcon(cat) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${CAT_ICONS[cat] || ''}</svg>`;
}

function withArticle(desc) {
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
    daily: {},
    stats: { played: 0, streak: 0, maxStreak: 0, lastDay: 0, best: 0, scores: {} },
    free: { cats: [...ALL_CATS], recent: [] },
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
      free: { ...base.free, ...saved.free },
      daily: saved.daily || {},
    };
  } catch {
    return base;
  }
}

const store = loadStore();

function save() {
  // Keep only the last couple of weeks of in-progress daily games.
  const today = dayNumber();
  for (const d of Object.keys(store.daily)) if (Number(d) < today - 14) delete store.daily[d];
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    /* private mode: the game still works, it just won't remember */
  }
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

async function loadData() {
  const files = ['countries', 'states', 'physical', 'cities', 'prompts'];
  const text = $('#loading-text');
  let done = 0;
  const data = await Promise.all(
    files.map(async (f) => {
      const res = await fetch(new URL(`../data/${f}.json?v=${DATA_VERSION}`, import.meta.url));
      if (!res.ok) throw new Error(`${f}.json: HTTP ${res.status}`);
      const json = await res.json();
      done += 1;
      if (text) text.textContent = done < files.length ? `Unfolding the map… ${done}/${files.length}` : 'Plotting 85,000 places…';
      return json;
    }),
  );
  await nextFrame();
  const [countries, states, physical, cities, promptList] = data;
  atlas = buildAtlas({ countries, states, cities, physical });
  prompts = promptList;
  byId = new Map(prompts.map((p) => [p.id, p]));
}

// ----------------------------------------------------------------- games

let game = null; // the game being played
let timer = null; // requestAnimationFrame handle
let countdown = null; // setInterval handle on the summary screen
let revealAt = 0;

function dailyIds(day) {
  const saved = store.daily[day];
  if (saved?.ids?.length && saved.ids.every((id) => byId.has(id))) return saved.ids;
  return dailyPrompts(prompts, day).map((p) => p.id);
}

function startDaily() {
  const day = dayNumber();
  let saved = store.daily[day];
  if (!saved || !saved.ids?.every((id) => byId.has(id))) {
    saved = { ids: dailyIds(day), idx: 0, results: [], guesses: [], timeLeft: ROUND_SECONDS };
    store.daily[day] = saved;
    save();
  }
  game = { mode: 'daily', day, ...saved, state: saved };
  if (game.idx >= game.ids.length) renderSummary();
  else renderPlay();
}

function startFree(cats) {
  const recent = new Set(store.free.recent);
  const picks = randomPrompts(prompts, cats, PROMPTS_PER_GAME, recent);
  store.free.recent = [...store.free.recent, ...picks.map((p) => p.id)].slice(-160);
  save();
  game = { mode: 'free', cats, ids: picks.map((p) => p.id), idx: 0, results: [], guesses: [], timeLeft: ROUND_SECONDS };
  renderPlay();
}

/** Copy the live game fields back into the stored daily record. */
function persist() {
  if (game?.mode !== 'daily') return;
  Object.assign(game.state, { ids: game.ids, idx: game.idx, results: game.results, guesses: game.guesses, timeLeft: game.timeLeft });
  save();
}

function stopTimer() {
  if (timer) cancelAnimationFrame(timer);
  timer = null;
}

function stopCountdown() {
  if (countdown) clearInterval(countdown);
  countdown = null;
}

// ------------------------------------------------------------------ home

function renderHome() {
  stopTimer();
  stopCountdown();
  game = null;
  const day = dayNumber();
  const saved = store.daily[day];
  const ids = dailyIds(day);
  const done = saved && saved.idx >= saved.ids.length;
  const inProgress = saved && !done && (saved.idx > 0 || saved.guesses?.length || saved.timeLeft < ROUND_SECONDS);
  const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const stops = ids.map((id) => byId.get(id)).map((p) => `<span class="stop">${esc(CATEGORIES[p.cat].label)}</span>`).join('');
  const streak = currentStreak();

  let dailyBody;
  if (done) {
    const total = sum(saved.results.map((r) => r.points));
    dailyBody = `
      <div class="done-score">${total}<small> / ${saved.ids.length * 100}</small></div>
      <div class="squares" aria-label="Your tiers">${saved.results.map((r) => tierFor(r.points).emoji).join('')}</div>
      <div class="daily-actions">
        <button class="btn btn-primary" data-action="daily">See your results</button>
        <span class="meta" style="margin:0">Next expedition in <b data-countdown>${untilMidnight()}</b></span>
      </div>`;
  } else {
    dailyBody = `
      <p class="meta">Seven prompts, thirty seconds each. The same route for every explorer today.</p>
      <div class="route-preview" aria-label="Today's categories">${stops}</div>
      <div class="daily-actions">
        <button class="btn btn-primary" data-action="daily">${inProgress ? `Continue: prompt ${saved.idx + 1} of ${saved.ids.length}` : 'Set out'}</button>
      </div>`;
  }

  const chips = ALL_CATS.map((c) => `
    <button type="button" class="chip" data-cat="${c}" aria-pressed="${store.free.cats.includes(c)}">
      <span class="tick" aria-hidden="true"></span>${esc(CATEGORIES[c].label)}
    </button>`).join('');

  app.innerHTML = `
    <section class="screen home">
      <div class="hero">
        <h1>Take the road <em>less travelled.</em></h1>
        <p>Name a place that fits the prompt. The fewer people who would think of it, the more points you score.</p>
      </div>

      <article class="card daily-card">
        <div class="daily-top">
          <span class="eyebrow">Daily expedition #${day}</span>
          <span class="eyebrow">${esc(date)}</span>
        </div>
        <h2>${done ? 'Expedition complete' : "Today's expedition"}</h2>
        ${dailyBody}
      </article>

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

      <p class="footer-note">${fmt(atlas.entities.length)} places in the atlas · ${fmt(prompts.length)} prompts · <button class="btn-link" data-action="help">How scoring works</button></p>
    </section>`;
  if (done) startCountdown();
}

function currentStreak() {
  const { streak, lastDay } = store.stats;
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
    if (dayNumber() !== day && !game) return renderHome();
    for (const el of document.querySelectorAll('[data-countdown]')) el.textContent = untilMidnight();
  }, 1000);
}

// ------------------------------------------------------------------ play

function legsHtml() {
  return game.ids.map((id, i) => {
    const r = game.results[i];
    const cls = i === game.idx ? 'leg current' : 'leg';
    return `<span class="${cls}"${r ? ` data-tier="${tierFor(r.points).id}"` : ''}></span>`;
  }).join('');
}

function renderPlay() {
  stopCountdown();
  const p = byId.get(game.ids[game.idx]);
  const label = game.mode === 'daily' ? `Daily #${game.day}` : 'Free roam';
  app.innerHTML = `
    <section class="screen play">
      <div class="play-head">
        <span class="eyebrow">${label} · ${game.idx + 1} of ${game.ids.length}</span>
        <div class="legs" aria-hidden="true">${legsHtml()}</div>
      </div>
      <article class="card prompt-card">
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
          <div class="timer-row"><span>Time left</span><span class="secs" id="secs">${Math.ceil(game.timeLeft)} s</span></div>
          <form class="guess-form" id="guess-form" autocomplete="off">
            <label class="sr-only" for="guess">Your answer</label>
            <input class="guess-input" id="guess" name="guess" type="text" placeholder="Type a place…"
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
  startTimer(game.timeLeft);
  // Work out every valid answer while the player thinks, so the reveal is instant.
  setTimeout(() => {
    if (game && byId.get(game.ids[game.idx]) === p) groupsFor(p);
  }, 120);
}

function startTimer(seconds) {
  stopTimer();
  const total = ROUND_SECONDS * 1000;
  const end = performance.now() + seconds * 1000;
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

function onGuess(raw) {
  const guess = raw.trim();
  const input = $('#guess');
  const feedback = $('#feedback');
  if (!guess || !timer) return;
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
    endRound(m, 'answer');
    return;
  }
  if (m.status === 'empty') return;
  game.guesses.push(guess);
  persist();
  let msg;
  if (m.status === 'wrong') {
    const desc = describe(atlas, m.e);
    const name = m.e.name;
    if (m.e.kind === 'territory') msg = `${name} is a territory, not an independent country.`;
    else if (m.via === 'fuzzy') msg = `Closest match: ${name}, ${withArticle(desc)}. That doesn't fit.`;
    else msg = `${name} is ${withArticle(desc)}. That doesn't fit.`;
  } else {
    msg = `“${guess}” isn't in the atlas. Check the spelling, or it may be too small.`;
  }
  feedback.textContent = msg;
  feedback.className = 'feedback bad';
  $('#tried').insertAdjacentHTML('beforeend', `<li>${esc(guess)}</li>`);
  input.classList.remove('shake');
  void input.offsetWidth;
  input.classList.add('shake');
  input.value = '';
}

function endRound(m, how) {
  stopTimer();
  const p = byId.get(game.ids[game.idx]);
  const rule = ruleFor(p);
  const groups = groupsFor(p);
  let result;
  if (m) {
    const s = scoreAnswer(atlas, rule, m.e, groups);
    result = {
      id: p.id, answer: m.e.name, typed: m.label, via: m.via, desc: describe(atlas, m.e),
      points: s.points, share: s.share, guesses: game.guesses.length,
    };
  } else {
    result = { id: p.id, answer: null, how, points: 0, share: 0, guesses: game.guesses.length };
  }
  game.results.push(result);
  game.idx += 1;
  game.guesses = [];
  game.timeLeft = ROUND_SECONDS;
  if (game.mode === 'daily' && game.idx >= game.ids.length) recordDaily();
  persist();
  renderReveal(result, p, groups);
}

function recordDaily() {
  const s = store.stats;
  if (s.scores[game.day] != null) return;
  const total = sum(game.results.map((r) => r.points));
  s.scores[game.day] = total;
  s.played += 1;
  s.streak = s.lastDay === game.day - 1 ? s.streak + 1 : 1;
  s.maxStreak = Math.max(s.maxStreak, s.streak);
  s.lastDay = game.day;
  s.best = Math.max(s.best, total);
}

function renderReveal(result, p, groups) {
  const tier = tierFor(result.points);
  const sm = summarize(atlas, ruleFor(p), groups, result.answer ? key(result.answer) : null);
  const last = game.idx >= game.ids.length;
  const topShare = sm.top[0]?.share || 1;
  const bars = sm.top.map((t) => `
    <li class="${t.mine ? 'mine' : ''}" style="--w:${Math.max(6, (t.share / topShare) * 100).toFixed(1)}%">
      <span>${esc(t.name)}</span><span>${t.share >= 0.01 ? `${Math.round(t.share * 100)}%` : '<1%'}</span>
    </li>`).join('');
  const gems = sm.gems.length ? sm.gems.map((g) => `<li>${esc(g)}</li>`).join('') : '<li>Nothing rarer to show</li>';
  let text;
  if (result.answer) {
    const typedNote = result.via === 'fuzzy' || (result.typed && key(result.typed) !== key(result.answer))
      ? ` · you wrote “${esc(result.typed)}”` : '';
    text = `
      <h3>${esc(result.answer)}</h3>
      <p class="desc">${esc(cap(result.desc))}${typedNote}</p>
      <p class="share"><span class="tier-line">${esc(tier.name)}.</span> ${shareLine(result.share)}.</p>`;
  } else {
    text = `
      <h3>No answer</h3>
      <p class="desc">${result.how === 'time' ? 'Time ran out before an answer counted.' : 'You gave up on this one.'}</p>
      <p class="share">Here's where other explorers went.</p>`;
  }
  $('#round').innerHTML = `
    <div class="reveal">
      <div class="result-row">
        <div class="stamp" data-tier="${tier.id}"><b id="pts">${reducedMotion() ? result.points : 0}</b><span>${esc(tier.name)}</span></div>
        <div class="result-text">${text}</div>
      </div>
      <div class="columns">
        <div><h4>Most common answers</h4><ol class="bars">${bars}</ol></div>
        <div><h4>Rare finds</h4><ul class="gems">${gems}</ul></div>
      </div>
      <div class="reveal-foot">
        <span class="small">${fmt(sm.count)} valid answers in the atlas · estimates, not live results</span>
        <button class="btn btn-primary" data-action="next">${last ? 'See your results' : 'Next prompt'} →</button>
      </div>
    </div>`;
  // Update the progress dots.
  const legs = document.querySelector('.legs');
  if (legs) legs.innerHTML = legsHtml().replace(' current', '');
  revealAt = performance.now();
  $('[data-action="next"]').focus({ preventScroll: true });
  if (!reducedMotion()) countUp($('#pts'), result.points);
}

function countUp(el, target) {
  const start = performance.now();
  const dur = 650;
  const step = (t) => {
    const k = Math.min(1, (t - start) / dur);
    el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function next() {
  if (performance.now() - revealAt < 250) return; // a held Enter key shouldn't skip the reveal
  if (game.idx >= game.ids.length) renderSummary();
  else renderPlay();
  window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
}

// --------------------------------------------------------------- summary

function shareText() {
  const total = sum(game.results.map((r) => r.points));
  const squares = game.results.map((r) => tierFor(r.points).emoji).join('');
  const title = game.mode === 'daily' ? `Geolinn #${game.day}` : 'Geolinn free roam';
  return `${title} 🧭 ${total}/${game.ids.length * 100}\n${squares}\n${siteUrl()}`;
}

function renderSummary() {
  stopTimer();
  const total = sum(game.results.map((r) => r.points));
  const max = game.ids.length * 100;
  const rows = game.results.map((r) => {
    const p = byId.get(r.id);
    const tier = tierFor(r.points);
    return `
      <li>
        <span class="dot" data-tier="${tier.id}" aria-hidden="true"></span>
        <div>
          <div class="q">${esc(p?.text || '')}</div>
          <div class="a ${r.answer ? '' : 'none'}">${r.answer ? esc(r.answer) : r.how === 'time' ? 'Out of time' : 'Gave up'}</div>
        </div>
        <span class="pts" aria-label="${r.points} points">${r.points}</span>
      </li>`;
  }).join('');
  const daily = game.mode === 'daily';
  app.innerHTML = `
    <section class="screen summary">
      <article class="card summary-head">
        <span class="eyebrow">${daily ? `Daily expedition #${game.day}` : 'Free roam'}</span>
        <div class="total"><span id="total">${reducedMotion() ? total : 0}</span><small> / ${max}</small></div>
        <div class="rank">${esc(rankFor(total))}</div>
        <div class="squares" aria-label="Your tiers">${game.results.map((r) => tierFor(r.points).emoji).join('')}</div>
        <div class="summary-actions">
          <button class="btn btn-primary" data-action="share">Share result</button>
          ${daily
            ? '<button class="btn btn-ghost" data-action="free">Free roam</button>'
            : '<button class="btn btn-accent" data-action="again">Play again</button>'}
        </div>
        <button class="btn-link" data-action="home" style="margin-top:10px">Back to the start</button>
      </article>
      <article class="card" style="margin-top:14px"><ol class="log">${rows}</ol></article>
      ${daily ? `<p class="next-up">Next expedition in <b data-countdown>${untilMidnight()}</b></p>` : ''}
    </section>`;
  if (!reducedMotion()) countUp($('#total'), total);
  if (daily) startCountdown();
  $('[data-action="share"]').focus({ preventScroll: true });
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

// --------------------------------------------------------------- dialogs

function openHelp() {
  const legend = $('#tier-legend');
  if (!legend.children.length) {
    const ranges = ['0', '5–29', '30–54', '55–79', '80–94', '95–100'];
    legend.innerHTML = TIERS.map((t, i) => `
      <li><span class="sw" style="background:var(--t${t.id})"></span><span><b>${t.name}</b> <span class="range">${ranges[i]} pts</span><br><span class="note">${t.note}</span></span></li>`).join('');
  }
  $('#dlg-help').showModal();
}

function openStats() {
  const s = store.stats;
  const scores = Object.entries(s.scores).map(([d, v]) => [Number(d), v]);
  const avg = scores.length ? Math.round(sum(scores.map(([, v]) => v)) / scores.length) : 0;
  const buckets = [[0, 199], [200, 299], [300, 399], [400, 499], [500, 599], [600, 700]];
  const counts = buckets.map(([a, b]) => scores.filter(([, v]) => v >= a && v <= b).length);
  const maxCount = Math.max(1, ...counts);
  const today = s.scores[dayNumber()];
  const hist = buckets.map(([a, b], i) => `
    <div class="row ${today != null && today >= a && today <= b ? 'today' : ''}">
      <span>${a}–${b}</span>
      <div><div class="bar" style="width:${(counts[i] / maxCount) * 100}%"></div></div>
      <span>${counts[i]}</span>
    </div>`).join('');
  $('#stats-body').innerHTML = `
    <div class="stats-grid">
      <div class="stat"><b>${s.played}</b><span>Played</span></div>
      <div class="stat"><b>${s.played ? avg : '–'}</b><span>Average</span></div>
      <div class="stat"><b>${currentStreak()}</b><span>Streak</span></div>
      <div class="stat"><b>${s.maxStreak}</b><span>Longest</span></div>
    </div>
    <h3>Daily scores</h3>
    ${s.played ? `<div class="histogram">${hist}</div>` : '<p class="small">Finish a daily expedition to start your logbook.</p>'}
    <p class="small" style="margin-top:16px">Your logbook is stored in this browser only.</p>`;
  $('#dlg-stats').showModal();
}

function toggleTheme() {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  store.theme = root.dataset.theme;
  save();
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
  if (!atlas && !['help', 'stats', 'theme'].includes(action)) return;
  switch (action) {
    case 'home':
      if (game?.mode === 'daily') persist();
      renderHome();
      break;
    case 'daily':
      startDaily();
      break;
    case 'free':
      if (store.free.cats.length) startFree(store.free.cats);
      else renderHome();
      break;
    case 'again':
      startFree(game?.cats || store.free.cats);
      break;
    case 'giveup':
      if (timer) endRound(null, 'gaveup');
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
    case 'stats':
      openStats();
      break;
    case 'theme':
      toggleTheme();
      break;
    default:
  }
});

// Light-dismiss for dialogs: clicking the backdrop closes them.
for (const dlg of document.querySelectorAll('dialog')) {
  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.close();
  });
}

// ------------------------------------------------------------------ boot

(async function boot() {
  try {
    await loadData();
    $('#screen-loading')?.removeAttribute('aria-busy');
    renderHome();
    if (!store.stats.played && !Object.keys(store.daily).length && !localStorage.getItem('geolinn:seen-help')) {
      try {
        localStorage.setItem('geolinn:seen-help', '1');
      } catch {
        /* ignore */
      }
      openHelp();
    }
  } catch (err) {
    console.error(err);
    app.innerHTML = `
      <section class="screen">
        <article class="card error-box">
          <h2>The map wouldn't unfold</h2>
          <p>Geolinn couldn't load its atlas. Check your connection and reload the page.</p>
          <p class="small" style="color:var(--ink-faint)">${esc(err.message)}</p>
          <button class="btn btn-primary" onclick="location.reload()">Reload</button>
        </article>
      </section>`;
  }
})();
