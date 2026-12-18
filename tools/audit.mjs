// Print each live prompt's best-known answers and treasure.
// node tools/audit.mjs [category,...]
import fs from 'node:fs';
import { buildAtlas, compileRule, answerGroups } from '../js/engine.js';

const cats = (process.argv[2] || '').split(',').filter(Boolean);
const read = (file) => JSON.parse(fs.readFileSync(new URL('../data/' + file + '.json', import.meta.url), 'utf8'));
const atlas = buildAtlas({
  countries: read('countries'), states: read('states'), cities: read('cities'), physical: read('physical'),
  history: read('history'), events: read('events'),
});
for (const p of read('prompts')) {
  if (p.retired || (cats.length && !cats.includes(p.cat))) continue;
  const groups = [...answerGroups(atlas, compileRule(p.rule)).values()].sort((a, b) => b.w - a.w);
  const common = groups.slice(0, 10).map((g) => g.name).join('; ');
  console.log([p.id, p.text, groups.length + ' answers', common, 'treasure: ' + (p.rule.gem || '-')].join(' | '));
}
