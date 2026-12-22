// The two longest tables, cities and natural places, are stored by column: each
// field is one text with a line per row, which downloads about a quarter faster
// than rows do. Shared by the game and the Node tools.

// How a field's numbers are written: whole, or in hundredths (51.51 as 5151).
const SCALE = { population: 1, fame: 1, flags: 1, elevation: 1, volcano: 1, lat: 100, lon: 100 };

/**
 * A population in three digits. It is only ever compared with round limits, and
 * is rounded down so that 999,999 people don't become a million.
 */
export function threeDigits(n) {
  if (!(n >= 1000)) return n || 0;
  const step = 10 ** (String(Math.floor(n)).length - 3);
  return Math.floor(n / step) * step;
}

/** Rows to columns, for writing. */
export function packTable(fields, rows) {
  const text = (f, v) => (v === null || v === undefined || v === '' ? '' : SCALE[f] ? String(Math.round(Number(v) * SCALE[f])) : String(v));
  return { fields, columns: fields.map((f, i) => rows.map((r) => text(f, r[i])).join('\n')) };
}

/** A stored table's columns as lists of text, by field name, with the number of rows as `n`. */
export function columnsOf({ fields, columns }) {
  const out = {};
  fields.forEach((f, i) => { out[f] = columns[i].split('\n'); });
  out.n = out[fields[0]].length;
  return out;
}

/** How many rows a stored table has. */
export const rowCount = ({ columns }) => columns.at(-1).split('\n').length;

/** A stored table as rows, numbers and all, for the tools. */
export function rowsOf(table) {
  const { fields } = table;
  const c = columnsOf(table);
  const cols = fields.map((f) => (SCALE[f] ? c[f].map((v) => (v === '' ? null : Number(v) / SCALE[f])) : c[f]));
  return Array.from({ length: c.n }, (_, i) => cols.map((col) => col[i]));
}
