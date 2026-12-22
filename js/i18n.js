// Languages. The game is written in English; for another language this module
// translates the page as it is drawn, so the rest of the code stays as it is.
//
// lang/<code>.json holds, for one language:
//   strings   English text -> translation, for whole text nodes and attributes
//   patterns  [regex, template] for text with numbers or names in it; {1}, {2}
//             in the template are the regex's groups, themselves translated
//   html      for an element that mixes text with inline elements (a <b> in a
//             sentence), its text with each child element written as {1}, {2}
//             in order -> the translation, with the same {n} placed anywhere
//   htmlPatterns  [regex, template] for those element keys: {$1}, {$2} are the
//             regex's groups (translated) and {1}, {2} the child elements
//   blocks    name -> translated HTML for an element marked data-i18n-block,
//             for long static text such as the help
// lang/<code>-prompts.json maps each prompt's English text to its translation.
//
// Text inside [translate="no"], inputs, scripts, styles and SVG is left alone.

import { fileUrl } from './files.js';

export const LANGS = [
  ['en', 'English'],
  ['es', 'Español'],
  ['pt', 'Português'],
  ['fr', 'Français'],
  ['de', 'Deutsch'],
  ['id', 'Bahasa Indonesia'],
  ['ru', 'Русский'],
  ['el', 'Ελληνικά'],
  ['hi', 'हिन्दी'],
  ['he', 'עברית'],
];
const CODES = new Set(LANGS.map(([code]) => code));
const RTL = new Set(['he']);
const ALIAS = { iw: 'he', in: 'id' };
const KEY = 'geolinn:lang';
// Fonts for scripts that Fraunces and DM Sans don't cover.
const FONTS = {
  ru: 'family=Noto+Serif:wght@500;700;800&family=Noto+Sans:wght@400;500;700',
  el: 'family=Noto+Serif:wght@500;700;800&family=Noto+Sans:wght@400;500;700',
  hi: 'family=Noto+Serif+Devanagari:wght@500;700;800&family=Noto+Sans+Devanagari:wght@400;500;700',
  he: 'family=Noto+Serif+Hebrew:wght@500;700;800&family=Noto+Sans+Hebrew:wght@400;500;700',
};
const ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];
// Elements whose text is never translated (their labels and placeholders still are).
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'SELECT', 'OPTION', 'CANVAS', 'VIDEO', 'svg', 'CODE']);
const LETTER = /\p{L}/u;

export let lang = 'en';
let strings = new Map();
let patterns = [];
let html = new Map();
let htmlPatterns = [];
let blocks = {};
let observer = null;
const done = new WeakSet();
// ?i18n-collect lists text with no translation, for building the dictionaries.
const collecting = typeof location !== 'undefined' && new URLSearchParams(location.search).has('i18n-collect');
const missing = new Map();
const produced = new Set(); // translations already put on the page, when collecting

function pickLang() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && CODES.has(saved)) return saved;
  } catch {}
  for (const tag of navigator.languages?.length ? navigator.languages : [navigator.language || 'en']) {
    const code = String(tag).toLowerCase().split('-')[0];
    const c = ALIAS[code] || code;
    if (CODES.has(c)) return c;
  }
  return 'en';
}

/** The locale for dates and numbers in the current language. */
export const locale = () => (lang === 'en' ? 'en-US' : lang);

/** A whole number written the way the current language writes it. */
export const fmtNum = (n) => Number(n).toLocaleString(locale());

export function isRtl() {
  return RTL.has(lang);
}

/** Text that must read left to right, like "+10" or "1,000+", kept whole in right-to-left text. */
export const ltr = (s) => (RTL.has(lang) ? `\u2066${s}\u2069` : s);

/** Save a language and reload, since prompts and answers load per language. */
export function setLang(code) {
  if (!CODES.has(code)) return;
  try {
    localStorage.setItem(KEY, code);
  } catch {}
  location.reload();
}

const norm = (s) => s.replace(/\s+/g, ' ').trim();

function fill(template, groups) {
  return template.replace(/\{(\d+)\}/g, (m, i) => {
    const g = groups[Number(i)];
    return g == null ? m : lookup(g) ?? g;
  });
}

/** The translation of a piece of English text, or undefined. */
function lookup(text) {
  const hit = strings.get(text);
  if (hit !== undefined) return hit;
  for (const [re, template, one] of patterns) {
    const m = re.exec(text);
    if (m) return fill(form(m, template, one), m);
  }
  return undefined;
}

/** Translate English text, filling {name} placeholders from `vars`. */
export function t(text, vars) {
  let out = lang === 'en' ? text : lookup(norm(text)) ?? text;
  if (collecting && lang !== 'en' && out === text && LETTER.test(text)) note('string', norm(text));
  // A value that ends in a full stop ("218 v. Chr.") needs no second one after it.
  if (vars) out = out.replace(/\{(\w+)\}(\.(?!\.))?/g, (m, k, dot = '') => (vars[k] == null ? m : `${vars[k]}${dot && String(vars[k]).endsWith('.') ? '' : dot}`));
  if (collecting) produced.add(norm(out));
  return out;
}

function note(kind, key) {
  if (produced.has(key)) return;
  const k = kind + '\t' + key;
  missing.set(k, (missing.get(k) || 0) + 1);
}

function skipped(el) {
  for (let e = el; e; e = e.parentElement) {
    if (SKIP.has(e.nodeName) || e.getAttribute?.('translate') === 'no') return true;
  }
  return false;
}

function translateText(node) {
  if (done.has(node)) return;
  const raw = node.data;
  if (!LETTER.test(raw)) return;
  const key = norm(raw);
  const out = lookup(key);
  if (out === undefined) {
    if (collecting) note('text', key);
    return;
  }
  if (collecting) produced.add(out);
  const lead = raw.match(/^\s*/)[0] ? ' ' : '';
  const trail = /\s$/.test(raw) ? ' ' : '';
  done.add(node);
  if (out !== key) node.data = lead + out + trail;
}

/** An element whose own text runs around inline elements, as one sentence. */
function translateMixed(el) {
  const kids = [...el.childNodes];
  const elements = kids.filter((n) => n.nodeType === 1);
  // Icons and other wordless elements don't make a sentence of the text.
  if (!elements.some((e) => LETTER.test(e.textContent) || /\d/.test(e.textContent))) return false;
  const texts = kids.filter((n) => n.nodeType === 3 && LETTER.test(n.data));
  if (!texts.length || texts.every((n) => done.has(n))) return false;
  let key = '';
  let i = 0;
  for (const n of kids) {
    if (n.nodeType === 1) key += `{${++i}}`;
    else if (n.nodeType === 3) key += n.data;
  }
  key = norm(key);
  let out = html.get(key);
  if (out === undefined) {
    for (const [re, template, one] of htmlPatterns) {
      const m = re.exec(key);
      if (m) {
        out = form(m, template, one).replace(/\{\$(\d+)\}/g, (s, g) => lookup(m[Number(g)]) ?? m[Number(g)]);
        break;
      }
    }
  }
  if (out === undefined) {
    if (collecting) note('html', key);
    return false;
  }
  const parts = out.split(/(\{\d+\})/);
  const used = new Set();
  const nodes = [];
  for (const part of parts) {
    const m = /^\{(\d+)\}$/.exec(part);
    if (m && elements[Number(m[1]) - 1]) {
      used.add(Number(m[1]) - 1);
      nodes.push(elements[Number(m[1]) - 1]);
    } else if (part) {
      const text = document.createTextNode(part);
      done.add(text);
      nodes.push(text);
    }
  }
  // Keep any element the translation left out, rather than lose it.
  elements.forEach((e, k) => used.has(k) || nodes.push(e));
  el.replaceChildren(...nodes);
  return true;
}

function translateAttrs(el) {
  for (const name of ATTRS) {
    const value = el.getAttribute(name);
    if (!value || !LETTER.test(value)) continue;
    const out = lookup(norm(value));
    if (out === undefined) {
      if (collecting) note('attr', norm(value));
    } else if (out !== value) {
      if (collecting) produced.add(out);
      el.setAttribute(name, out);
    }
  }
}

function translateTree(root) {
  if (root.nodeType === 3) {
    if (!skipped(root.parentElement)) translateText(root);
    return;
  }
  if (root.nodeType !== 1) return;
  if (skipped(root)) {
    if (SKIP.has(root.nodeName) && !skipped(root.parentElement)) translateAttrs(root);
    return;
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      if (n.nodeType !== 1) return NodeFilter.FILTER_ACCEPT;
      if (n.getAttribute('translate') === 'no') return NodeFilter.FILTER_REJECT;
      if (SKIP.has(n.nodeName)) {
        translateAttrs(n);
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const els = [];
  const texts = [];
  for (let n = walker.currentNode; n; n = walker.nextNode()) (n.nodeType === 1 ? els : texts).push(n);
  for (const el of els) {
    translateAttrs(el);
    translateMixed(el);
  }
  for (const n of texts) if (n.isConnected) translateText(n);
}

function onMutations(records) {
  for (const r of records) {
    if (r.type === 'childList') r.addedNodes.forEach(translateTree);
    else if (r.type === 'characterData') {
      if (!done.has(r.target) && !skipped(r.target.parentElement)) {
        // A text node changed by the game: translate its new text, or its
        // sentence if it sits among inline elements.
        const parent = r.target.parentElement;
        if (!parent || !translateMixed(parent)) translateText(r.target);
      } else done.delete(r.target);
    } else if (r.type === 'attributes' && r.target.getAttribute('translate') !== 'no' && !skipped(r.target.parentElement)) {
      translateAttrs(r.target);
    }
  }
  observer.takeRecords();
}

function compile(list) {
  return (list || []).map(([source, template, one]) => [new RegExp(source, 'u'), template, one]);
}

// A pattern's singular form, when its first number is exactly 1.
const NUMBER = /^\d[\d.,\u00a0\u202f ]*$/;
function form(m, template, one) {
  if (!one) return template;
  const n = m.slice(1).find((g) => g != null && NUMBER.test(g.trim()));
  return n != null && n.trim() === '1' ? one : template;
}

/** Load the language and start translating the page. Call before drawing. */
export async function initI18n() {
  lang = pickLang();
  const root = document.documentElement;
  root.lang = lang;
  root.dir = RTL.has(lang) ? 'rtl' : 'ltr';
  if (lang === 'en') return;
  if (FONTS[lang]) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?${FONTS[lang]}&display=swap`;
    document.head.append(link);
  }
  try {
    const get = (file) => fetch(fileUrl(`lang/${file}.json`)).then((r) => (r.ok ? r.json() : {}));
    const [dict, prompts] = await Promise.all([get(lang), get(`${lang}-prompts`).catch(() => ({}))]);
    strings = new Map([...Object.entries(prompts || {}), ...Object.entries(dict.strings || {})]);
    patterns = compile(dict.patterns);
    html = new Map(Object.entries(dict.html || {}));
    htmlPatterns = compile(dict.htmlPatterns);
    blocks = dict.blocks || {};
  } catch (err) {
    console.error('Could not load the translation', err);
    return;
  }
  document.title = t(document.title);
  for (const el of document.querySelectorAll('[data-i18n-block]')) {
    const block = blocks[el.dataset.i18nBlock];
    if (!block) continue;
    el.innerHTML = block;
    // Already in the language: only text added later, like the tier list, is translated.
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) done.add(n);
  }
  translateTree(document.body);
  observer = new MutationObserver(onMutations);
  observer.observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTRS });
}

if (collecting && typeof window !== 'undefined') {
  window.__i18nMissing = () => [...missing].map(([k, n]) => `${n}\t${k}`);
}
