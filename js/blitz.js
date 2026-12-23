// Blitz: one question, sixty seconds, as many answers as you can type.
// Fetched the first time it is opened. The page hands in what it needs as
// `ctx` (js/app.js); picking questions and keeping records are plain functions
// that the Node tests use too.

import { SIGNPOSTS, TIER_BY_ID } from './tiers.js';
import { key } from './text.js';
import { nameProblem } from './nickname.js';
import { t } from './i18n.js';
import { sfx } from './sound.js';

export const BLITZ_SECONDS = 60;
export const BLITZ_TOPICS = ['countries', 'cities', 'us', 'nature', 'history'];
const REMEMBER = 150; // questions kept from coming back too soon
const LATE = 2500; // how long a lookup may run on after time's up, in ms

// ------------------------------------------------------- questions, records

/** The questions Blitz can ask: ones with plenty of well-known answers (marked by tools/build-prompts.mjs). */
export function blitzPool(prompts, topic, day) {
  return prompts.filter((p) => p.blitz && !p.retired && (p.since || 1) <= day && (!topic || p.cat === topic));
}

/** The next question: one that hasn't come up lately, with every topic as likely as the next. */
export function pickBlitz(prompts, topic, seen, day, random = Math.random) {
  const any = (list) => list[Math.floor(random() * list.length)];
  const cat = topic || any([...new Set(blitzPool(prompts, null, day).map((p) => p.cat))]);
  const pool = blitzPool(prompts, cat, day);
  const fresh = pool.filter((p) => !seen.includes(p.id));
  if (fresh.length) return any(fresh);
  // All of them have come up: one of those that did longest ago.
  return any([...pool].sort((a, b) => seen.lastIndexOf(a.id) - seen.lastIndexOf(b.id)).slice(0, Math.ceil(pool.length / 2))) || null;
}

export const rememberBlitz = (seen, id) => [...seen.filter((x) => x !== id), id].slice(-REMEMBER);

/** Keep a round's score if it is the topic's best yet. Returns whether it was. */
export function keepBest(best, topic, points, answers, day) {
  if (points <= (best[topic]?.[0] || 0)) return false;
  best[topic] = [points, answers, day];
  return true;
}

/** A challenge to a friend, as it goes in the link: the question, the score, how many answers it took and who sent it. */
export const encodeBlitz = ({ id, points, answers, name }) => `${id}~${points}~${answers}${name ? `~${encodeURIComponent(name)}` : ''}`;

/** `text` is what the address had after b=, percent-decoded. A name that isn't allowed is left out. */
export function decodeBlitz(text, isPrompt) {
  const m = /^([\w.-]{1,60})~(\d{1,6})~(\d{1,3})(?:~([^~]{1,60}))?$/.exec(text || '');
  if (!m || !isPrompt(m[1])) return null;
  const c = { id: m[1], points: Number(m[2]), answers: Number(m[3]) };
  if (m[4] && !nameProblem(m[4], 24)) c.name = m[4];
  return c;
}

// ----------------------------------------------------------------- screens

const wait = (ms) => new Promise((go) => setTimeout(go, ms));
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const keyOf = (e) => e.k ?? key(e.name);
const ltr = (s) => `<bdi dir="ltr">${s}</bdi>`;

/**
 * Open Blitz on its first screen, or on a friend's challenge. Returns
 * { stop }: call it when the player goes somewhere else.
 */
export function openBlitz(ctx, friend = null) {
  const { app, esc, fmt } = ctx;
  let round = null;
  const $ = (sel) => app.querySelector(sel);

  function stop() {
    if (!round) return;
    cancelAnimationFrame(round.frame);
    round = null;
  }

  const topicTag = (cat) => `<span class="cat-tag">${ctx.icon(cat)}${esc(ctx.label(cat))}</span>`;
  const chip = (f) => `<li data-tier="${f.tier}">${ctx.tierIcon(f.tier)}<span>${esc(ctx.shown(f.e))}</span><b>${ltr(`+${f.points}`)}</b></li>`;

  /** The first screen: straight in with any topic, or pick one. */
  function menu() {
    stop();
    const best = ctx.best();
    const cats = BLITZ_TOPICS.filter((cat) => blitzPool(ctx.prompts(), cat, ctx.day()).length);
    app.innerHTML = `
      <section class="screen blitz-screen">
        <button class="btn-link back-link" data-action="home">← Back to the expedition</button>
        ${friend ? `
        <article class="card challenge-card">
          <span class="eyebrow">Challenge</span>
          <h2>${esc(friend.name ? t('{name} scored {n} points in Blitz', { name: friend.name, n: fmt(friend.points) }) : t('Your friend scored {n} points in Blitz', { n: fmt(friend.points) }))}</h2>
          <p class="meta">You get the same prompt and the same sixty seconds. Can you beat them?</p>
          <button class="btn btn-accent" data-bz="friend">Start the clock</button>
        </article>` : ''}
        <article class="card blitz-start">
          <span class="blitz-emblem">${ctx.stopwatch}</span>
          <h1>Blitz</h1>
          <p>One prompt, sixty seconds, as many answers as you can type. Every answer that fits adds points, and the rare ones add the most.</p>
          <button class="btn btn-primary btn-wide" data-bz="start">Surprise me</button>
          <h2 class="blitz-or">Or pick a topic</h2>
          <div class="blitz-topics">
            ${cats.map((cat) => `
            <button type="button" class="blitz-topic" data-bz="start" data-topic="${cat}">
              ${ctx.icon(cat)}<span>${esc(ctx.label(cat))}</span>
              <small>${best[cat] ? esc(t('Best: {n}', { n: fmt(best[cat][0]) })) : 'Not played yet'}</small>
            </button>`).join('')}
          </div>
          <p class="meta">Each topic keeps its own high score.</p>
        </article>
      </section>`;
    listen();
    window.scrollTo({ top: 0 });
  }

  function listen() {
    $('.blitz-screen').addEventListener('click', (ev) => {
      const el = ev.target.closest('[data-bz]');
      if (!el) return;
      const act = el.dataset.bz;
      if (act === 'start') start(el.dataset.topic || null);
      else if (act === 'friend') start(null, friend);
      else if (act === 'menu') menu();
      else if (act === 'share') share();
      else if (act === 'all') ctx.everyAnswer({ id: last.p.id, haul: last.finds.map((f) => f.k) });
    });
  }

  // ------------------------------------------------------------- the round

  /** Runs inside the tap that started it, so that a phone brings up its keyboard. */
  function start(topic, against = null) {
    stop();
    const p = against ? ctx.prompt(against.id) : pickBlitz(ctx.prompts(), topic, ctx.seen(), ctx.day());
    if (!p) return menu();
    ctx.keepSeen(rememberBlitz(ctx.seen(), p.id));
    const r = { p, topic, against, finds: [], keys: new Set(), refused: [], points: 0, early: [], looking: new Set(), ready: false, over: false, frame: 0 };
    round = r;
    app.innerHTML = `
      <section class="screen blitz-screen blitz-play">
        <article class="card prompt-card blitz-card enter">
          <div class="blitz-ask">
            <div>
              ${topicTag(p.cat)}
              <h1 class="prompt-text" id="prompt-text">${esc(p.text)}</h1>
              ${[p.hint, p.clue].filter(Boolean).map((h) => `<p class="prompt-hint">${esc(h)}</p>`).join('')}
            </div>
            <div class="blitz-dial waiting" id="bz-dial" role="timer" aria-label="Time left"><b id="bz-secs">${BLITZ_SECONDS}</b></div>
          </div>
          <form class="guess-form" id="guess-form" autocomplete="off">
            <label class="sr-only" for="guess">Your answer</label>
            <input class="guess-input" id="guess" name="guess" type="text" aria-describedby="prompt-text" placeholder="${ctx.placeholder(p)}"
              autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="60">
            <button class="btn btn-primary" type="submit">Go</button>
          </form>
          <p class="feedback" id="feedback" aria-live="polite"></p>
          <div class="blitz-total"><span id="bz-count">0 answers</span><b id="bz-points">0 points</b></div>
          <ul class="blitz-finds" id="bz-finds" aria-label="Your answers"></ul>
        </article>
        <div class="play-foot"><button class="btn-link" type="button" data-bz="menu">Stop</button></div>
      </section>`;
    listen();
    // On a phone the keyboard takes half the screen: the round starts at the very top.
    window.scrollTo({ top: matchMedia('(pointer: coarse)').matches ? $('.blitz-card').getBoundingClientRect().top + window.scrollY - 8 : 0 });
    const input = $('#guess');
    input.focus({ preventScroll: true });
    $('#guess-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const guess = input.value.trim();
      input.value = '';
      input.focus({ preventScroll: true }); // a tap on Go would close the keyboard
      if (guess && round === r && !r.over) (r.ready ? judge : hold)(r, guess);
    });
    play(r);
  }

  async function play(r) {
    const loaded = ctx.load(r.p).then(() => {
      if (round !== r) return;
      r.groups = ctx.groups(r.p);
      r.ready = true;
      say('');
      // Answers typed while they were on their way.
      for (const { guess, ghost } of r.early.splice(0)) {
        ghost.remove();
        judge(r, guess);
      }
    });
    loaded.catch(() => {}); // dealt with below
    // A few seconds to read the question. Answers typed meanwhile count.
    for (let n = 3; n > 0; n--) {
      if (round !== r) return;
      $('#bz-secs').textContent = n;
      sfx.countdown(n);
      await wait(800);
    }
    if (round !== r) return;
    $('#bz-secs').textContent = BLITZ_SECONDS;
    if (!r.ready) say(t('The answers are still loading. The clock waits for them.'));
    try {
      await loaded;
    } catch {
      if (round !== r) return;
      stop();
      app.innerHTML = `
        <section class="screen blitz-screen"><article class="card error-box">
          <h2>The map wouldn't unfold</h2>
          <p>Couldn't load the answers. Check your connection and try again.</p>
          <button class="btn btn-primary" data-bz="menu">Try again</button>
        </article></section>`;
      listen();
      return;
    }
    if (round !== r) return;
    sfx.countdown(0);
    const dial = $('#bz-dial');
    const secs = $('#bz-secs');
    dial.classList.remove('waiting');
    const end = performance.now() + BLITZ_SECONDS * 1000;
    let shownSecs = null;
    const tick = () => {
      if (round !== r) return;
      const left = Math.max(0, end - performance.now());
      dial.style.setProperty('--left', left / (BLITZ_SECONDS * 1000));
      const whole = Math.ceil(left / 1000);
      if (whole !== shownSecs) {
        shownSecs = whole;
        secs.textContent = whole;
        dial.classList.toggle('low', whole <= 10);
        if (whole <= 5 && whole > 0) sfx.lowTime();
      }
      if (left > 0) r.frame = requestAnimationFrame(tick);
      else timeUp(r);
    };
    tick();
  }

  function say(text, cls = '') {
    const el = $('#feedback');
    if (!el) return;
    el.textContent = text;
    el.className = `feedback ${cls}`;
    delete el.dataset.tier;
  }

  /** An answer whose check isn't done yet: a dashed chip with what was typed. */
  function ghostChip(guess) {
    $('#bz-finds').insertAdjacentHTML('afterbegin', `<li class="ghost"><span>${esc(guess)}</span></li>`);
    return $('#bz-finds').firstElementChild;
  }

  const hold = (r, guess) => r.early.push({ guess, ghost: ghostChip(guess) });

  /** Judge a guess at once, or while the player types on if a smaller place has to be looked up. */
  function judge(r, guess) {
    const m = ctx.judge(r.p, guess);
    if (!(m instanceof Promise)) return settle(r, guess, m);
    const ghost = ghostChip(guess);
    const job = m.catch(() => null).then((found) => {
      r.looking.delete(job);
      ghost.remove();
      if (found && round === r) settle(r, guess, found);
    });
    return r.looking.add(job);
  }

  function settle(r, guess, m) {
    if (m.status === 'empty') return;
    if (m.status !== 'correct') {
      r.refused.push(guess);
      ctx.refused(r.p, guess, m);
      refuse(ctx.wrong(r.p, guess, m));
      return;
    }
    const { e } = m;
    const k = keyOf(e);
    if (r.keys.has(k)) {
      refuse(t('You already have {name}.', { name: ctx.shown(e) }));
      return;
    }
    const s = ctx.rate(r.p, e, r.groups);
    const f = { k, e, tier: s.tier, points: s.points };
    const tier = TIER_BY_ID[s.tier];
    r.keys.add(k);
    r.finds.push(f);
    r.points += s.points;
    $('#bz-finds').insertAdjacentHTML('afterbegin', chip(f));
    $('#bz-count').textContent = `${fmt(r.finds.length)} answer${r.finds.length === 1 ? '' : 's'}`;
    $('#bz-points').textContent = `${fmt(r.points)} points`;
    say(`${ctx.shown(e)}: ${t(tier.name)}, +${s.points}`, 'good');
    $('#feedback').dataset.tier = s.tier;
    if (s.tier === 'gem') sfx.land('gem');
    else sfx.signpost(SIGNPOSTS.indexOf(tier));
    if (!calm()) {
      $('.blitz-total').insertAdjacentHTML('beforeend', `<i class="blitz-fly" data-tier="${s.tier}" aria-hidden="true">${ltr(`+${s.points}`)}</i>`);
      const fly = $('.blitz-total').lastElementChild;
      fly.addEventListener('animationend', () => fly.remove());
    }
  }

  function refuse(text) {
    say(text, 'bad');
    const input = $('#guess');
    input.classList.remove('shake');
    void input.offsetWidth;
    input.classList.add('shake');
    sfx.wrong();
  }

  async function timeUp(r) {
    r.over = true;
    const input = $('#guess');
    const typed = input.value.trim();
    input.value = '';
    // An answer typed in full but not sent yet still counts.
    if (typed) {
      const m = ctx.judge(r.p, typed);
      if (!(m instanceof Promise) && m.status === 'correct' && m.via !== 'fuzzy' && !r.keys.has(keyOf(m.e))) settle(r, typed, m);
    }
    input.disabled = true; // puts a phone's keyboard away
    $('#guess-form button').disabled = true;
    $('.blitz-play').classList.add('time-up');
    say(t("Time's up"));
    sfx.region();
    await Promise.all([wait(900), Promise.race([Promise.all(r.looking), wait(LATE)])]);
    if (round !== r) return;
    stop();
    finish(r);
  }

  // ------------------------------------------------------------ the result

  let last = null;

  function finish(r) {
    last = r;
    const { p, finds, points } = r;
    const best = ctx.best();
    const before = best[p.cat]?.[0] || 0;
    const record = keepBest(best, p.cat, points, finds.length, ctx.day());
    ctx.stamp(p, finds); // the passport, and saves
    const byWorth = [...finds].sort((a, b) => b.points - a.points);
    const tiers = SIGNPOSTS.map((tier) => [tier, finds.filter((f) => f.tier === tier.id).length]).filter(([, n]) => n);
    const missed = ctx.common(p, r.groups, r.keys, 8);
    const gem = ctx.gem(p);
    const topic = t(ctx.label(p.cat));
    const versus = r.against ? points - r.against.points : null;
    const rival = r.against?.name;
    app.innerHTML = `
      <section class="screen blitz-screen blitz-end">
        <article class="card blitz-result">
          <div class="blitz-ask">
            <div>${topicTag(p.cat)}<h1 class="prompt-text" id="bz-head" tabindex="-1">${esc(p.text)}</h1></div>
            <span class="blitz-emblem done">${ctx.stopwatch}</span>
          </div>
          <p class="blitz-score"><b id="bz-score">${fmt(points)}</b> <span>points</span></p>
          <p class="blitz-line">${finds.length ? `${fmt(finds.length)} answer${finds.length === 1 ? '' : 's'}` : 'No answers this time. Here are some you could have typed.'}</p>
          ${versus === null ? '' : `<p class="blitz-versus">${esc(versus > 0 ? t(rival ? 'You beat {name} by {n} points.' : 'You beat your friend by {n} points.', { name: rival, n: fmt(versus) }) : versus < 0 ? t(rival ? '{name} is still {n} points ahead.' : 'Your friend is still {n} points ahead.', { name: rival, n: fmt(-versus) }) : t(rival ? 'A tie with {name}.' : 'A tie with your friend.', { name: rival }))}</p>`}
          <p class="blitz-best${record ? ' new' : ''}">${esc(record ? t('New high score in {topic}', { topic }) : t('Your best in {topic}: {n} points', { topic, n: fmt(before) }))}</p>
          ${tiers.length ? `<ul class="blitz-tiers">${tiers.map(([tier, n]) => `<li data-tier="${tier.id}" title="${esc(tier.name)}">${ctx.tierIcon(tier.id)}<span class="sr-only">${esc(tier.name)}: </span><b>${fmt(n)}</b></li>`).join('')}</ul>` : ''}
          <div class="summary-actions">
            <button class="btn btn-primary" data-bz="start" ${r.topic ? `data-topic="${r.topic}"` : ''}>Play again</button>
            <button class="btn btn-accent" data-bz="share">Challenge a friend</button>
          </div>
          <button class="btn-link" data-bz="menu">Change topic</button>
        </article>
        ${byWorth.length ? `
        <article class="card blitz-haul">
          <h2>Your answers</h2>
          <ol class="blitz-list">${byWorth.map((f) => `
            <li data-tier="${f.tier}">${ctx.tierIcon(f.tier)}<span><b>${esc(ctx.shown(f.e))}</b><small>${esc(ctx.describe(f.e))}</small></span><em>${f.points}</em></li>`).join('')}
          </ol>
        </article>` : ''}
        <article class="card blitz-missed">
          ${missed.length ? `<h2>Best-known answers you didn't name</h2><ul class="blitz-finds still">${missed.map((e) => `<li><span>${esc(ctx.shown(e))}</span></li>`).join('')}</ul>` : ''}
          ${gem && !r.keys.has(keyOf(gem)) ? `<p class="blitz-gem">${ctx.tierIcon('gem')}<span>${esc(t('X marked the spot at {name}, worth {n} points.', { name: ctx.shown(gem), n: TIER_BY_ID.gem.points }))}</span></p>` : ''}
          ${r.refused.length ? `<h3>Answers that didn't count</h3><ul class="blitz-finds still not">${[...new Set(r.refused)].map((g) => `<li><span>${esc(g)}</span></li>`).join('')}</ul>` : ''}
          <button class="btn btn-ghost" data-bz="all">See all answers</button>
        </article>
        <button class="btn-link" data-action="home">Back to the expedition</button>
      </section>`;
    listen();
    window.scrollTo({ top: 0 });
    // Not a button: someone still typing would press it.
    $('#bz-head').focus({ preventScroll: true });
    if (record && points) {
      sfx.fanfare();
      ctx.confetti();
    }
    if (!calm()) countUp($('#bz-score'), points);
  }

  function countUp(el, to) {
    const from = performance.now();
    const step = () => {
      if (!el.isConnected) return;
      const k = Math.min(1, (performance.now() - from) / 900);
      el.textContent = fmt(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    step();
  }

  function share() {
    const points = fmt(last.points);
    ctx.share(
      t('I scored {n} points in 60 seconds of Geolinn Blitz. Same prompt: can you beat me?', { n: points }),
      `b=${encodeBlitz({ id: last.p.id, points: last.points, answers: last.finds.length, name: ctx.playerName() })}`,
    );
  }

  menu();
  return { stop };
}
