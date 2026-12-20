// Names of the answers in the player's language: lang/<code>-names-<file>.json,
// built by tools/build-names.mjs. Shared by the game and the Node tools.

/** A short fingerprint of a data file's English names, in order. */
export function namesCheck(list) {
  let h = 0x811c9dc5;
  for (const name of list) {
    const s = `${name}\n`;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
  }
  return (h >>> 0).toString(36);
}

/**
 * The groups of a names file that still fit the data, by row count: a names file
 * built for another version of the data would put names on the wrong rows.
 */
export function namesThatFit(file, counts) {
  if (!file?.rows) return {};
  const out = {};
  for (const [group, n] of Object.entries(counts)) {
    if (file.rows[group] === n && file[group]) out[group] = file[group];
  }
  return out;
}
