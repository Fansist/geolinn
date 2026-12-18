// Optional sign-in with a 6-digit email code (Supabase Auth), and the saved
// progress kept in the account. Everything here fails soft: the game never
// needs an account, and a network error never signs anyone out.

import { SUPABASE_URL, KEY } from './crowd.js';

const AUTH = `${SUPABASE_URL}/auth/v1`;
const RPC = `${SUPABASE_URL}/rest/v1/rpc/`;
const SESSION_KEY = 'geolinn:account';

export class AccountError extends Error {
  constructor(message, { status = 0, code = '' } = {}) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function readSession() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY));
    return s && s.access && s.refresh ? s : null;
  } catch {
    return null;
  }
}

let session = readSession();

function writeSession(s) {
  session = s;
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* private mode: signed in for this visit only */
  }
}

/** The signed-in email, or null. */
export function signedInEmail() {
  return session?.email || null;
}

async function request(url, { body, token, timeout = 10000 } = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        apikey: KEY,
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body ?? {}),
      signal: ctl.signal,
    });
  } catch {
    throw new AccountError('offline');
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    const code = json?.error_code || json?.code || json?.error || '';
    throw new AccountError(json?.msg || json?.message || json?.error_description || `HTTP ${res.status}`, { status: res.status, code: String(code) });
  }
  return json;
}

function keep(json, email) {
  if (!json?.access_token || !json?.refresh_token) throw new AccountError('no session');
  const expiresAt = json.expires_at || Math.floor(Date.now() / 1000) + (json.expires_in || 3600);
  writeSession({ access: json.access_token, refresh: json.refresh_token, expiresAt, email: json.user?.email || email });
}

const cleanEmail = (email) => String(email || '').trim().toLowerCase();
export const validEmail = (email) => /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail(email)) && cleanEmail(email).length <= 254;

/** Email a sign-in code. Creates the account on first use. */
export function sendCode(email) {
  return request(`${AUTH}/otp`, { body: { email: cleanEmail(email), create_user: true } });
}

/** Check the code and sign in. */
export async function verifyCode(email, code) {
  const json = await request(`${AUTH}/verify`, { body: { type: 'email', email: cleanEmail(email), token: String(code).trim() } });
  keep(json, cleanEmail(email));
}

let refreshing = null;
async function accessToken() {
  if (!session) throw new AccountError('signed out', { status: 401 });
  if (session.expiresAt - 60 > Date.now() / 1000) return session.access;
  if (!refreshing) {
    const { refresh, email } = session;
    refreshing = request(`${AUTH}/token?grant_type=refresh_token`, { body: { refresh_token: refresh } })
      .then((json) => keep(json, email))
      .catch((err) => {
        // Only a refused refresh token ends the session; being offline doesn't.
        if (err.status === 400 || err.status === 401 || err.status === 403) writeSession(null);
        throw err;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  await refreshing;
  return session.access;
}

async function rpc(fn, body) {
  const token = await accessToken();
  try {
    return await request(RPC + fn, { body, token });
  } catch (err) {
    if (err.status === 401 && session) {
      // The token was revoked or the account deleted elsewhere.
      session.expiresAt = 0;
      return request(RPC + fn, { body, token: await accessToken() });
    }
    throw err;
  }
}

/** The account's saved progress: { state, version } or null when nothing is saved yet. */
export function loadProgress() {
  return rpc('load_progress', {});
}

/** Save progress over `version` (0 for the first save). Resolves the new version, or null if another device saved first. */
export function saveProgress(state, version) {
  return rpc('save_progress', { p_state: state, p_version: version });
}

/** Delete the saved progress and the account itself, then sign out. */
export async function deleteAccount() {
  await rpc('delete_my_account', {});
  writeSession(null);
}

/** Sign out on this device. */
export async function signOut() {
  const token = session?.access;
  writeSession(null);
  if (token) await request(`${AUTH}/logout?scope=local`, { token, timeout: 4000 }).catch(() => {});
}
