// Real answer counts, kept in a Supabase database.
//
// Each device sends one anonymous answer per prompt: the prompt id and the
// answer's normalised name, with a random device id: no account, no name.
// Everything here fails soft: if the network is down, the game scores from
// its estimates alone and sends any answers it owes later.

import { normalize } from './text.js';

export const SUPABASE_URL = 'https://tagwbpsjgxopitjgjshu.supabase.co';
const API = `${SUPABASE_URL}/rest/v1/rpc/`;
// A publishable key: it is meant to be public. The database only lets it read
// counts and add answers through `submit_answer`.
export const KEY = 'sb_publishable_qrFFziQNJNO7PatMbuQFlg_-53H3kdw';

const DEVICE_KEY = 'geolinn:device';
const SENT_KEY = 'geolinn:sent';
const PENDING_KEY = 'geolinn:pending';
const FRESH_MS = 60_000;
const BATCH = 10;

const cache = new Map(); // prompt id -> { counts: Map(answer key -> players), at }
const accepted = new Map(); // prompt id -> Set("kind|key") accepted by hand after a player's claim
let rejectedEnabled = false; // advertised by the answer-counts RPC after migration
const inflight = new Map(); // prompt id -> Promise

function read(name, fallback) {
  try {
    return JSON.parse(localStorage.getItem(name)) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(name, value) {
  try {
    localStorage.setItem(name, JSON.stringify(value));
  } catch {
    /* private mode: answers just won't be remembered between visits */
  }
}

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function deviceId() {
  let id = read(DEVICE_KEY, null);
  if (!id) {
    id = uuid();
    write(DEVICE_KEY, id);
  }
  return id;
}

/**
 * Give this browser another random id, for when someone else plays on it.
 * `sent` lists the prompts whose answers that player has already counted in;
 * left out, the list stays. Returns the id and list it had.
 */
export function swapDevice({ id = null, sent = null } = {}) {
  const had = { id: deviceId(), sent: read(SENT_KEY, []) };
  write(DEVICE_KEY, id || uuid());
  if (sent) write(SENT_KEY, sent);
  return had;
}

export async function call(fn, body, timeout = 5000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetch(API + fn, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
    if (!res.ok) throw new Error(`${fn}: ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Real answer counts for a prompt, if they have been loaded: Map(answer key -> players). */
export function countsFor(id) {
  return cache.get(id)?.counts || null;
}

/**
 * Load counts for prompts not loaded in the last `maxAge` ms. Resolves when
 * done or failed; never rejects.
 */
export function loadCounts(ids, { maxAge = FRESH_MS, timeout = 5000 } = {}) {
  const now = Date.now();
  const waits = [];
  const need = [];
  for (const id of new Set(ids)) {
    if (inflight.has(id)) waits.push(inflight.get(id));
    else if (!cache.has(id) || now - cache.get(id).at > maxAge) need.push(id);
  }
  for (let i = 0; i < need.length; i += BATCH) {
    const part = need.slice(i, i + BATCH);
    const p = call('answer_counts_for', { p_prompts: part }, timeout)
      .then((json) => {
        rejectedEnabled = json?.__rejected === true;
        const at = Date.now();
        for (const id of part) {
          cache.set(id, { counts: new Map(json?.[id] || []), at });
          const list = json?.__accepted?.[id];
          if (Array.isArray(list) && list.length) accepted.set(id, new Set(list.filter((x) => typeof x === 'string')));
          else accepted.delete(id);
        }
      })
      .catch(() => {})
      .finally(() => part.forEach((id) => inflight.delete(id)));
    part.forEach((id) => inflight.set(id, p));
    waits.push(p);
  }
  return Promise.all(waits).then(() => {});
}

let flushing = false;
async function flush() {
  if (flushing) return;
  flushing = true;
  try {
    const device = deviceId();
    let pending = read(PENDING_KEY, []);
    while (pending.length) {
      const [prompt, answer] = pending[0];
      try {
        await call('submit_answer', { p_device: device, p_prompt: prompt, p_answer: answer });
      } catch (err) {
        // 400s mean the server will never take this one; anything else, try again later.
        if (!/: 4\d\d$/.test(err.message)) break;
      }
      pending = read(PENDING_KEY, []).slice(1);
      write(PENDING_KEY, pending);
    }
  } finally {
    flushing = false;
  }
}

/**
 * Count this device's answer to a prompt, once. The local counts include it
 * at once, so lists shown afterwards include you.
 */
export function submitAnswer(promptId, answerKey) {
  if (!/^[a-z0-9]{1,80}$/.test(answerKey || '')) return;
  const sent = read(SENT_KEY, []);
  if (sent.includes(promptId)) return;
  sent.push(promptId);
  write(SENT_KEY, sent);
  const c = cache.get(promptId);
  if (c) c.counts.set(answerKey, (c.counts.get(answerKey) || 0) + 1);
  write(PENDING_KEY, [...read(PENDING_KEY, []), [promptId, answerKey]]);
  flush();
}

// Send anything left over from an earlier visit, and again when back online.
if (typeof window !== 'undefined') {
  setTimeout(flush, 1500);
  window.addEventListener('online', flush);
}

/** Send a rejected guess for review. Keep the spelling for the weekly digest. */
export function submitRejected(prompt, guess) {
  const sample = guess.slice(0, 60).trim();
  if (!normalize(sample)) return;
  const send = () => {
    if (!rejectedEnabled) return;
    return call('submit_rejected', {
      p_device: deviceId(),
      p_prompt: prompt.id,
      p_guess: sample,
      p_prompt_text: prompt.text,
    }).catch(() => {});
  };
  if (inflight.has(prompt.id)) return inflight.get(prompt.id).then(send);
  return send();
}

/** Answers accepted by hand for a prompt ("kind|key"), as loaded with its counts. */
export const acceptedFor = (id) => accepted.get(id) || null;

/**
 * "That should count!": send a rejected guess for review, with what the game
 * read it as (null when it found nothing). Resolves to 'sent', 'already',
 * 'accepted' or 'limit'; rejects when the network or the server fails.
 */
export function claimAnswer(prompt, guess, e) {
  return call('claim_answer', {
    p_device: deviceId(),
    p_prompt: prompt.id,
    p_prompt_text: String(prompt.text).slice(0, 200),
    p_guess: String(guess).slice(0, 60),
    p_kind: e ? e.kind : null,
    p_key: e ? String(e.k ?? normalize(e.name)).slice(0, 120) : null,
    p_name: e ? String(e.name).slice(0, 120) : null,
    p_desc: e?.desc ? String(e.desc).slice(0, 200) : null,
  }, 10000);
}

/** A review link's claim, or null. */
export const claimDetails = (id, token) => call('claim_details', { p_id: id, p_token: token }, 10000);
/** Accept or decline a claim: 'accepted', 'declined' or 'invalid'. */
export const reviewClaim = (id, token, accept) => call('review_claim', { p_id: id, p_token: token, p_accept: accept }, 10000);

/**
 * Report a problem with a prompt or answer. It is stored and emailed to the
 * maintainer. Resolves true when sent, false when this device has sent too
 * many this hour; rejects when the network or the server fails.
 */
export async function sendReport({ prompt = null, promptText = null, answer = null, reason, note = '', context = null }) {
  const cut = (v, n) => (v == null || v === '' ? null : String(v).slice(0, n));
  const ok = await call('submit_report', {
    p_device: deviceId(),
    p_prompt: prompt,
    p_prompt_text: cut(promptText, 200),
    p_answer: cut(answer, 120),
    p_reason: reason,
    p_note: cut(note, 1000) || '',
    p_context: cut(context, 300),
  }, 10000);
  return ok === true;
}

// ------------------------------------------------------------ leaderboards

// Logged in, every device posts under the login's one leaderboard id, so a
// player has one entry per day. Without a login, each device posts under its own.
let boardDevice = null;
export function setBoardId(id) {
  boardDevice = typeof id === 'string' && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}
const boardId = () => boardDevice || deviceId();

/** Post today's score (the first one counts) and get the day's board back. */
export function submitScore(board, day, score, name) {
  return call('submit_score', { p_mode: board, p_day: day, p_device: boardId(), p_score: score, p_name: name }, 8000);
}

/** A day's board: { players, top: [{ name, score, me }], mine: { score, rank, beaten } | null }. */
export function fetchBoard(board, day) {
  return call('day_board', { p_mode: board, p_day: day, p_device: boardId() }, 6000);
}

// --------------------------------------------------------------- usernames

// A username belongs to the leaderboard id, so a login's devices share it.
/** The id this player's scores, groups and username are kept under. */
export const memberId = () => boardId();
/** This player's username: { name }, null if they haven't picked one. */
export const myUsername = () => call('my_username', { p_member: boardId() }, 6000);
/**
 * Pick a username, or with `change` swap it for another. `from` is this
 * player's id before they linked an old sync code, whose username moves along.
 * Resolves to { name }, { name, already } if they have one, or { error }.
 */
export const claimUsername = (name, { change = false, from = null } = {}) => call('claim_username', { p_member: boardId(), p_name: name, p_change: change, p_from: from }, 8000);

// ------------------------------------------------------------ friend groups

// Members are known by the leaderboard id, so a login's devices share
// their groups. Each call resolves to the server's JSON, which carries
// { error } when it refuses (a full group, an unknown code). Members are shown
// by their username; `nick` is what older groups were joined with.
const member = () => boardId();
export const myGroups = () => call('my_groups', { p_member: member() }, 6000);
export const createGroup = (name, nick) => call('create_group', { p_member: member(), p_name: name, p_nick: nick }, 8000);
export const joinGroup = (code, nick) => call('join_group', { p_member: member(), p_code: code, p_nick: nick }, 8000);
export const leaveGroup = (code) => call('leave_group', { p_member: member(), p_code: code }, 8000);
/** One day's scores in a group: { code, name, rows: [{ nick, score, me }] }. */
export const groupBoard = (code, board, day) => call('group_board', { p_member: member(), p_code: code, p_mode: board, p_day: day }, 6000);
/** A week of a group's expedition points: { total, goal, reached, goals, rows: [{ nick, me, total }] } or { error }. */
export const groupWeek = (code, from, to) => call('group_week', { p_member: member(), p_code: code, p_from: from, p_to: to }, 6000);

// ------------------------------------------------------- explorer profiles

/** Publish (or update) this player's public profile: { code } or { error }. */
export const publishProfile = (nick, data) => call('publish_profile', { p_member: member(), p_nick: nick, p_data: data }, 8000);
/** Someone's public profile: { nick, data, updated } or null. */
export const viewProfile = (code) => call('view_profile', { p_code: code }, 8000);
/** Take this player's profile down. */
export const unpublishProfile = () => call('unpublish_profile', { p_member: member() }, 8000);
