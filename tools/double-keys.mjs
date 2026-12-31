// Keys that stand twice in one object literal: in the hand-made tables the later
// entry would silently replace the earlier one. tools/test-core.mjs runs this
// over the tools.

/** The double keys in a script's object literals, as "key (lines 3 and 8)". */
export function doubleKeys(source) {
  const found = [];
  const open = []; // what is open: an object with its keys, or something else
  let line = 1;
  let before = ''; // the last character that wasn't space or comment
  let i = 0;
  const skip = (done) => {
    for (; i < source.length && !done(); i++) {
      if (source[i] === '\\') i++;
      else if (source[i] === '\n') line++;
    }
  };
  while (i < source.length) {
    const c = source[i];
    if (c === '\n') line++;
    if (/\s/.test(c)) {
      i++;
    } else if (source.startsWith('//', i)) {
      skip(() => source[i] === '\n');
    } else if (source.startsWith('/*', i)) {
      skip(() => source.startsWith('*/', i));
      i += 2;
    } else if (c === '/' && /[(,=:[!&|?{};>]/.test(before || ';')) {
      let set = false; // in [brackets] a slash doesn't end a regular expression
      i++;
      skip(() => {
        if (source[i] === '[') set = true;
        else if (source[i] === ']') set = false;
        return source[i] === '/' && !set;
      });
      i++;
      before = '/';
    } else if (/['"`\p{L}\p{N}_$]/u.test(c)) {
      const from = i;
      const at = line;
      if (/['"`]/.test(c)) {
        i++;
        skip(() => source[i] === c);
        i++;
      } else {
        while (i < source.length && /[\p{L}\p{N}_$]/u.test(source[i])) i++;
      }
      const inside = open[open.length - 1];
      if (inside?.keys && /[{,]/.test(before) && /^\s*:/.test(source.slice(i, i + 40))) {
        const name = source.slice(from, i).replace(/^['"`]|['"`]$/g, '').replace(/\\(.)/g, '$1');
        if (inside.keys.has(name)) found.push(`${name} (lines ${inside.keys.get(name)} and ${at})`);
        inside.keys.set(name, at);
      }
      before = 'x';
    } else {
      if (c === '{') open.push({ keys: /[(,=:[?]/.test(before) ? new Map() : null });
      else if (c === '(' || c === '[') open.push({});
      else if (/[})\]]/.test(c)) open.pop();
      before = c;
      i++;
    }
  }
  return found;
}
