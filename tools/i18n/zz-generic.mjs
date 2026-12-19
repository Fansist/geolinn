// Fallbacks for sentences built from an element plus a short label, such as a
// region dot followed by "Africa" or a name followed by a tier badge. The label
// is looked up on its own; the element stays where it was. Loaded last, so the
// specific sentences in the other files win.

const same = (t) => [t, t, t, t, t, t, t, t, t];

export const htmlPatterns = [
  ['^\\{1\\}([^{}]+)\\{2\\}$', ...same('{1}{$1}{2}')],
  ['^\\{1\\} · ([^{}]+) · \\{2\\}$', ...same('{1} · {$1} · {2}')],
  ['^\\{1\\}( ?)([^{}]+)$', ...same('{1}{$1}{$2}')],
  ['^([^{}]+?)( ?)\\{1\\}$', ...same('{$1}{$2}{1}')],
];
