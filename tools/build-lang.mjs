// Builds lang/<code>.json for each language from the catalogs in tools/i18n.
//
// Each catalog row holds the English text, then the same text in every other
// language, in the order of LANGS below. Rows come in four kinds:
//   strings       exact text
//   patterns      a regex over English text, then templates with {1}, {2}
//   html          a sentence that runs around inline elements, with each
//                 element written {1}, {2} in order
//   htmlPatterns  a regex over such a sentence; {$1} are its groups
// A pattern row may end with { one: [...] }: translations used when the
// pattern's first number is exactly 1 ("1 player", not "1 players").
// The help dialog is translated whole, from tools/i18n/help/<code>.html.
//
// In regexes, #N matches a number written in any language's style.
//
// Checks: every row has every language, and every translation keeps the
// placeholders its English source has.
//
//   node tools/build-lang.mjs

import fs from 'node:fs';
import path from 'node:path';

export const LANGS = ['es', 'pt', 'fr', 'de', 'id', 'ru', 'el', 'hi', 'he'];
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dir = path.join(root, 'tools/i18n');
const kinds = ['strings', 'patterns', 'html', 'htmlPatterns'];
const out = Object.fromEntries(LANGS.map((l) => [l, { strings: {}, patterns: [], html: {}, htmlPatterns: [], blocks: {} }]));
const problems = [];

const tokens = (s, re) => [...String(s).matchAll(re)].map((m) => m[0]).sort().join(' ');

for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort()) {
  const mod = await import(path.join(dir, file));
  for (const kind of kinds) {
    for (const row of mod[kind] || []) {
      const [raw, ...rest] = row;
      const extra = rest.length && typeof rest.at(-1) === 'object' ? rest.pop() : null;
      if (extra && !kind.endsWith('atterns')) problems.push(`${file} ${kind}: singular forms only work in patterns, "${raw}"`);
      if (extra?.one && extra.one.length !== LANGS.length) problems.push(`${file} ${kind}: ${extra.one.length} singular forms for "${raw}"`);
      // In regexes, #N stands for a number as the language writes it.
      const source = kind.endsWith('atterns') ? raw.replaceAll('(#N)', '#N').replaceAll('#N', '(\\d[\\d.,\\u00a0\\u202f ]*)') : raw;
      if (rest.length !== LANGS.length) {
        problems.push(`${file} ${kind}: ${rest.length} translations for "${source}"`);
        continue;
      }
      if (kind === 'patterns' || kind === 'htmlPatterns') new RegExp(source, 'u');
      LANGS.forEach((lang, i) => {
        const text = rest[i];
        if (typeof text !== 'string' || !text.trim()) {
          problems.push(`${file} ${kind}: no ${lang} for "${source}"`);
          return;
        }
        // Placeholders must survive translation.
        if (kind === 'html' && tokens(source, /\{\d+\}/g) !== tokens(text, /\{\d+\}/g)) {
          problems.push(`${file} html ${lang}: placeholders differ in "${source}" -> "${text}"`);
        }
        if (kind === 'strings' && tokens(source, /\{\w+\}/g) !== tokens(text, /\{\w+\}/g)) {
          problems.push(`${file} strings ${lang}: placeholders differ in "${source}" -> "${text}"`);
        }
        if (kind === 'patterns') {
          const groups = new RegExp(source + '|').exec('').length - 1;
          for (const m of text.matchAll(/\{(\d+)\}/g)) {
            if (Number(m[1]) > groups) problems.push(`${file} patterns ${lang}: {${m[1]}} has no group in ${source}`);
          }
        }
        if (kind === 'htmlPatterns') {
          const els = tokens(source.replace(/\\\{(\d+)\\\}/g, '{$1}'), /\{\d+\}/g);
          if (els !== tokens(text, /\{\d+\}/g)) problems.push(`${file} htmlPatterns ${lang}: elements differ in ${source} -> ${text}`);
        }
        if (kind === 'strings' || kind === 'html') {
          if (out[lang][kind][source] !== undefined && out[lang][kind][source] !== text) {
            problems.push(`${file} ${kind} ${lang}: "${source}" translated twice`);
          }
          out[lang][kind][source] = text;
        } else {
          const one = extra?.one?.[i];
          if (one && tokens(one, /\{\$?\d+\}/g) !== tokens(text, /\{\$?\d+\}/g)) problems.push(`${file} ${kind} ${lang}: singular placeholders differ in ${source}`);
          out[lang][kind].push(one ? [source, text, one] : [source, text]);
        }
      });
    }
  }
}

for (const lang of LANGS) {
  const help = path.join(dir, 'help', `${lang}.html`);
  if (fs.existsSync(help)) out[lang].blocks.help = fs.readFileSync(help, 'utf8').trim();
  else problems.push(`no help for ${lang}`);
}

// Questions and their hints, built from the phrase tables in tools/i18n/prompts.
const { promptText, hintText } = await import('./i18n/prompts/grammar.mjs');
const promptFile = JSON.parse(fs.readFileSync(path.join(root, 'data', 'prompts.json'), 'utf8'));
const allPrompts = promptFile.prompts || promptFile;
const questions = Object.fromEntries(LANGS.map((lang) => [lang, {}]));
for (const p of allPrompts) {
  for (const lang of LANGS) {
    const text = promptText(p.text, lang);
    if (!text) problems.push(`no ${lang} for the question "${p.text}" (${p.id})`);
    else questions[lang][p.text] = text;
    if (!p.hint) continue;
    const hint = hintText(p.hint, lang);
    if (!hint) problems.push(`no ${lang} for the hint "${p.hint}" (${p.id})`);
    else questions[lang][p.hint] = hint;
  }
}

// On this day: each event's own name, so the home card needn't load every event.
const otd = JSON.parse(fs.readFileSync(path.join(root, 'data', 'onthisday.json'), 'utf8'));
const eventRows = JSON.parse(fs.readFileSync(path.join(root, 'data', 'events.json'), 'utf8')).rows;
const eventRow = new Map(eventRows.map((r, i) => [r[0], i]));
const otdNames = new Set(Object.values(otd.days).flat().map((row) => row[0]));
for (const lang of LANGS) {
  const file = path.join(root, 'lang', `${lang}-names-events.json`);
  if (!fs.existsSync(file)) continue;
  const names = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (names.rows?.events !== eventRows.length) {
    problems.push(`${lang}-names-events.json does not fit data/events.json`);
    continue;
  }
  for (const name of otdNames) {
    const local = names.events?.[eventRow.get(name)]?.[0];
    if (local) questions[lang][`otd:${name}`] = local[0].toUpperCase() + local.slice(1);
  }
}

if (problems.length) {
  console.error([...new Set(problems)].join('\n'));
  process.exit(1);
}
// Spanish writes the United States "EE. UU.": keep it on one line.
const nbsp = (x) => (typeof x === 'string' ? x.replaceAll('EE. UU.', 'EE.\u00a0UU.') : Array.isArray(x) ? x.map(nbsp) : x);
for (const kind of ['strings', 'html']) for (const k in out.es[kind]) out.es[kind][k] = nbsp(out.es[kind][k]);
for (const kind of ['patterns', 'htmlPatterns']) out.es[kind] = out.es[kind].map(([src, ...rest]) => [src, ...nbsp(rest)]);
for (const k in questions.es) questions.es[k] = nbsp(questions.es[k]);

fs.mkdirSync(path.join(root, 'lang'), { recursive: true });
for (const lang of LANGS) {
  fs.writeFileSync(path.join(root, 'lang', `${lang}.json`), JSON.stringify(out[lang]));
  fs.writeFileSync(path.join(root, 'lang', `${lang}-prompts.json`), JSON.stringify(questions[lang]));
  const o = out[lang];
  console.log(lang, Object.keys(o.strings).length, 'strings,', o.patterns.length, 'patterns,',
    Object.keys(o.html).length, 'sentences,', o.htmlPatterns.length, 'sentence patterns,',
    Object.keys(questions[lang]).length, 'questions and hints');
}
