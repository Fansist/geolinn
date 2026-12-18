# Prompt for the next AI working on Geolinn

Copy everything below the line into the other AI.

---

You are continuing development of **Geolinn**, a free browser game: each round shows a geography or history prompt ("Name a river in Europe"), the player has 30 seconds to type an answer, and rarer correct answers score more. It is an original game; it only shares mechanics with Krillion, so never use Krillion's name, text, art or look.

- Repository: https://github.com/fansist/geolinn (public). GitHub Pages serves the `main` branch at https://fansist.github.io/geolinn/.
- Plain static site, no build step: `index.html`, `css/style.css`, ES modules in `js/`, data in `data/*.json`, build and test scripts in `tools/`, database SQL in `supabase/schema.sql`. Read `README.md` first: it explains rarity, the data build, the database and the credits.
- Run locally: `python3 -m http.server 8000` in the repo, then open http://localhost:8000/. Tests: `node --max-old-space-size=4096 tools/test-core.mjs` must end with "all checks passed".

## Rules you must not break

1. **Past and released days never change.** Day 1 is 2026-12-15 (UTC, `LAUNCH` in `js/engine.js`). A day counts as released once it is today or tomorrow (UTC). The prompts of every released Daily and History daily, and the treasure ("X marks the spot") of every released prompt, must stay exactly as they are. `tools/build-prompts.mjs` freezes existing prompts and throws if a released daily or treasure changes. Never use `--unfreeze`. Before running it, always restore the committed file with `git checkout data/prompts.json`.
2. **New prompts only arrive in a new family with a start day** (`since`), at least two days after the day you work. Old prompts are retired from a future day (`retired`), never deleted.
3. **Every prompt needs an easy, obvious answer** (the build drops prompts whose best-known answer isn't famous enough). Every history prompt needs a must-accept list in `tools/must-accept.mjs` of the famous answers players will type, and the tests check all of them.
4. **No emoji anywhere on the site.** Visuals are drawn SVG or canvas in the game's existing style (see `js/art.js`, `js/tiers.js`).
5. **Don't touch hosting:** no CNAME file, no custom domain, no Render or other deployment changes. The owner is setting that up separately.
6. **No secrets or personal email addresses in the repository.** Report emails are sent by Supabase using a Resend key kept in Supabase Vault (`geolinn_resend_key`) and the to/from addresses kept in the private table `private.settings` (`report_to`, `report_from`). Reuse those; never write the addresses or the key into code, SQL files or commits. The Supabase URL and *publishable* key in `js/crowd.js` are public on purpose; never put a secret or service-role key in the client.
7. **Database safety:** clients may only call `security definer` functions; tables stay locked with RLS (see `supabase/schema.sql`). Never delete existing data. In browser tests, stub every request to `**/rest/v1/**` so tests don't write to the live database.
8. **Wikidata** queries use a generic User-Agent (`map-quiz-data-build/1.0 (static game data)`) and the existing cached, resumable fetch scripts. Keep the credits in `README.md` and the in-game help up to date (GeoNames, Natural Earth, world-countries, Wikidata, Cliopatria under CC BY 4.0, with changes stated).
9. When any file in `data/` changes, bump `DATA_VERSION` in `js/app.js` (the last commit, 6d50369, changed data without bumping it, so bump it in your first data commit).
10. Test on a narrow phone screen and a desktop, in light and dark mode, with no console errors. Commit in small steps with clear messages and push to `main` only when the tests pass.

## Rebuilding data

The raw datasets aren't in the repo. `README.md` ("Rebuilding the data") lists the downloads and the exact command order. The two Wikidata fetches take about 50 minutes in total and can be resumed. You only need the full rebuild for work that changes the data (tasks 2 and 3).

To see what a prompt accepts, add this small script as `tools/audit.mjs` and run `node --max-old-space-size=4096 tools/audit.mjs history`:

```js
// Prints each live prompt's best-known answers and treasure: node tools/audit.mjs [category,...]
import fs from 'node:fs';
const cats = (process.argv[2] || '').split(',').filter(Boolean);
const { buildAtlas, compileRule, answerGroups } = await import('../js/engine.js');
const d = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url), 'utf8'));
const atlas = buildAtlas({ countries: d('countries'), states: d('states'), cities: d('cities'), physical: d('physical'), history: d('history'), events: d('events') });
for (const p of d('prompts')) {
  if (p.retired || (cats.length && !cats.includes(p.cat))) continue;
  const g = [...answerGroups(atlas, compileRule(p.rule)).values()].sort((a, b) => b.w - a.w);
  console.log(`${p.id} | ${p.text} | ${g.length} answers | ${g.slice(0, 10).map((x) => x.name).join('; ')} | treasure: ${p.rule.gem || '-'}`);
}
```

## The work, in this order

### 1. Log rejected answers and email a weekly summary

Goal: find correct answers the game wrongly rejects.

- When a guess is rejected (`matchGuess` status `wrong` or `unknown`), send it to a new function `submit_rejected(p_device, p_prompt, p_guess)`. Normalise the guess the way `js/text.js` does, cap it at 60 characters and rate-limit each device (for example 60 an hour). Don't send empty guesses or guesses the player typed after time ran out.
- Store counts per prompt and normalised guess (prompt id, guess, one sample spelling, count, first seen, last seen) in a new private table. Don't keep which device sent which guess beyond what the rate limit needs.
- Add a weekly job with `pg_cron` that emails the 50 most common rejected guesses of the past 7 days (prompt text, guess, count) through Resend. Build the email the same way `submit_report` does, using the same Vault key and settings.
- Add the SQL to `supabase/schema.sql` with comments, and apply it to the live project (ref `tagwbpsjgxopitjgjshu`) if you have access; otherwise give the owner the SQL to paste into the Supabase SQL editor.
- Use the list to fix data: add aliases or missing answers, and add the fixed guesses to the tests.

### 2. More question types

Add new prompt families as described in the rules above (new family, `since` at least two days ahead, easy answer, must-accept list for history). Good candidates, but check each one has a strong, unambiguous data source:

- History: "Name an Egyptian pharaoh", "Name a treaty", "Name a revolution", "Name an empire in Africa", "Name a Roman emperor", "Name a famous explorer", "Name a US president", "Name a medieval kingdom".
- Geography: "Name a country that has hosted the World Cup" or "the Olympics", "Name a former British colony", "Name a capital city on a river", "Name a country with a monarch", "Name an island country in …".

Each new family must work with the autocorrect (try typos and short forms of the famous answers) and must not let a guess match an unrelated entity of another kind.

### 3. Finish the accuracy audit of the history prompts

The countries, cities, US and nature prompts were audited (commit 6d50369). Do the same for all ~329 live history prompts: run the audit script, read every line and fix wrong data in `tools/history-extras.mjs`, `tools/build-history.mjs`, `tools/build-events.mjs` and `tools/event-lists.mjs`.

Look for wrong continents (transcontinental countries such as Russia, Türkiye and Egypt caused errors in the nature data), wrong dates, duplicates, places that aren't what the prompt asks for, and missing famous answers. Add a test for each fix.

If a released prompt's treasure is itself wrong, don't change it: tell the owner.

### 4. Share image

Next to the existing text share on the end screen, add "Share image". It draws a 1080×1080 PNG on a canvas in the game's style: game name, the day's mode and number, total distance, the seven tier marks drawn as shapes (not emoji), and the site address. It is meant for YouTube community posts and social media.

Use the Web Share API with files where `navigator.canShare({ files })` allows it, and fall back to downloading the PNG. It must work offline from the data already loaded and must not include any personal data.

### 10. A third daily: themed days

Add a **third** daily round, a themed daily, next to the existing **Daily** and **History daily**. Don't remove or change either of those two: their prompts, scores, streaks, leaderboards and share text stay exactly as they are.

- Each weekday has a theme, for example Monday capitals, Tuesday rivers and lakes, Wednesday wars and battles, Thursday cities, Friday famous people, Saturday islands and mountains, Sunday empires and lost countries. Choose themes that have enough live prompts to fill seven a day without repeating a prompt within about two weeks.
- Add `themeDailyPrompts(prompts, day)` in `js/engine.js`: it must be deterministic per day and must not touch the randomness of `dailyPrompts` or `historyDailyPrompts`. Add it to the `DAILIES` table in `js/app.js` with its own stats key, share title, countdown and leaderboard mode.
- `submit_score` only accepts the modes `daily` and `history`: add a new mode for the themed daily there.
- It starts on a day at least two days ahead. Once its days are released they must never change, so extend the checks in `tools/build-prompts.mjs` to cover it.
- Show the day's theme on the home screen and in the share text.

### 9. Progress on every device (last)

Optional sign-in, so the passport, streaks and daily results follow a player between their phone and a school Chromebook. The game must keep working fully without an account.

- Use Supabase Auth with a 6-digit email code: codes work better than links on school devices.
- Supabase's built-in email only sends to the project's own team, so sign-in emails need custom SMTP. The owner must set that up in the Supabase dashboard using Resend (`smtp.resend.com`, a sender on their verified domain). Write them clear steps and don't ship the feature until it works.
- Store the saved game state (what `js/app.js` keeps under the `geolinn:v1` localStorage key) in a table protected by RLS (`auth.uid() = user_id`).
- Merge devices safely: a daily already played on either device keeps its first result, collections and badges are combined, and streaks are recalculated.
- Keep one leaderboard entry per account per day.
- Add "Sign out" and "Delete my data", and a short plain-language privacy note (players may be students).

## When you finish each task

Run the tests, check the game in a browser, update `README.md` and the in-game help if anything visible changed, commit, push to `main`, and confirm the live site serves the new files. Then tell the owner in plain words what changed, what you tested, and anything they need to do themselves (Supabase SQL, SMTP setup).
