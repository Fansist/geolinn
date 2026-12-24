// Logins: a username and a password open a player's progress on any device.
//
// Logging in gives the device a random key, which its progress is saved under
// (js/sync.js). The password never leaves the browser. What is sent is a slow
// hash of it, which the database hashes again (supabase/schema.sql, "Logins").

import { call } from './crowd.js';

export const PASS_MIN = 8;
export const PASS_MAX = 100;

// ------------------------------------------------------------ new passwords

// What people guess first, once digits and signs around it are taken off.
const GUESSED = new Set(`
  password passwords passwort passwoerter motdepasse contrasena contraseña senha senhas katasandi sandi parola kodikos
  пароль пароли κωδικός κωδικος סיסמה סיסמא पासवर्ड qwerty qwertz azerty letmein welcome iloveyou loveyou whatever trustno
  sunshine princess football baseball basketball superman batman spiderman pokemon minecraft fortnite roblox dragon monkey
  shadow master starwars computer internet samsung google youtube facebook instagram tiktok liverpool chelsea barcelona
  ferrari geography history geolinn login admin administrator test testing hello secret changeme abcabc asdasd qweqwe
`.trim().split(/\s+/));

// Rows of keys and the alphabet: "qwertyui", "87654321".
const ROWS = ['01234567890123456789', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiop', 'qwertzuiop', 'azertyuiop', 'asdfghjkl', 'zxcvbnm', 'йцукенгшщзхъ', 'фывапролджэ', 'абвгдеёжзийклмн', 'אבגדהוזחטיכלמנ'];
const RUNS = [...ROWS, ...ROWS.map((r) => [...r].reverse().join(''))];

const LOOKS = { '@': 'a', 4: 'a', 3: 'e', 1: 'i', '!': 'i', 0: 'o', $: 's', 5: 's', 7: 't' };

/** What's wrong with a new password, or null. `name` is the username it goes with. */
export function passwordProblem(password, name = '') {
  const p = String(password || '').normalize('NFKC');
  if ([...p].length < PASS_MIN) return `Use at least ${PASS_MIN} characters.`;
  const low = p.toLowerCase();
  const plain = String(name).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  // "123Password!" and "p4ssw0rd1" are "password".
  const core = (s) => s.replace(/^[^\p{L}]+|[^\p{L}\p{M}]+$/gu, '');
  const bare = [low, core(low), core(low.replace(/[^\p{L}]+$/u, '').replace(/[@4310$57!]/g, (c) => LOOKS[c]))];
  const easy = new Set(low).size < 4
    || !/[\p{L}]/u.test(low) // only digits: often a birthday
    || bare.some((s) => GUESSED.has(s) || (s.length > 3 && RUNS.some((r) => r.includes(s))))
    || (plain.length > 1 && low.replace(/[^\p{L}\p{N}]/gu, '').replace(/\d+$/, '') === plain.replace(/\d+$/, ''));
  return easy ? 'That one is too easy to guess. Try three random words.' : null;
}

/** The slow hash that stands in for a password: 64 hex digits. */
export async function hashPassword(password) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(String(password).normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('geolinn.com login'), iterations: 200000 }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ------------------------------------------------------------ the database

/** Give the progress saved under a key a login: { ok, key } with this device's new key, or { error }. */
export const createLogin = async (code, password) => call('create_login', { p_code: code, p_pass: await hashPassword(password) }, 12000);
/** { key, name } for this device, or { error }: unknown, no_login, wrong or wait. */
export const logIn = async (name, password) => call('log_in', { p_name: name, p_pass: await hashPassword(password) }, 12000);
/** A new password: { ok, key } with this device's new key, or { error }. Every other device is logged out. */
export const changePassword = async (code, password) => call('change_password', { p_code: code, p_pass: await hashPassword(password) }, 12000);
/** Move this device's own username, groups, profile and scores to the login it just joined. */
export const bringAlong = (code, from) => call('bring_along', { p_code: code, p_from: from }, 10000);
export const logOut = (code) => call('log_out', { p_code: code }, 8000);
/** Delete the login and everything saved in it. */
export const deleteAccount = (code) => call('delete_account', { p_code: code }, 10000);
