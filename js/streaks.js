// Daily streaks with streak freezes. Pure functions, shared with the Node tests.
//
// Every 7 days played in a row earns a freeze (at most 2 held). When a day
// goes by unplayed while a streak is alive, a held freeze is used up and the
// streak carries on; without one, the streak ends. Frozen days keep a streak
// alive but don't add to it. Everything is worked out from the days played, so
// two devices that sync the same days always agree.

export const FREEZE_EVERY = 7;
export const FREEZE_MAX = 2;

/**
 * days:  the days finished (numbers or numeric strings, any order)
 * today: today's day number; today itself only counts once it is played
 * Returns { current, longest, bank, frozen, earned, last }:
 *   current: days played in the streak that is alive now (0 if it ended)
 *   longest: the longest streak ever, freezes included
 *   bank:    freezes held now
 *   frozen:  the days a freeze covered; earned: the days a freeze was earned
 */
export function streakState(days, today) {
  const played = new Set([...days].map(Number).filter(Number.isFinite));
  const out = { current: 0, longest: 0, bank: 0, frozen: [], earned: [], last: 0 };
  if (!played.size) return out;
  const sorted = [...played].sort((a, b) => a - b);
  out.last = sorted[sorted.length - 1];
  const end = Math.max(Number(today) - 1, out.last);
  let run = 0; // days played since the streak began, for earning freezes
  for (let d = sorted[0]; d <= end; d++) {
    if (played.has(d)) {
      out.current += 1;
      run += 1;
      out.longest = Math.max(out.longest, out.current);
      if (run % FREEZE_EVERY === 0 && out.bank < FREEZE_MAX) {
        out.bank += 1;
        out.earned.push(d);
      }
    } else if (out.current > 0 && out.bank > 0) {
      out.bank -= 1;
      out.frozen.push(d);
    } else {
      out.current = 0;
      run = 0;
    }
  }
  return out;
}
