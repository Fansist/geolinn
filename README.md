# Geolinn

**Take the road less travelled.** A daily geography game: name a place that fits the prompt, and the fewer people who would think of it, the more points you score.

Play at **https://fansist.github.io/geolinn/**

## How it plays

- Each expedition has 7 prompts, such as *Name a river in Europe* or *Name a city in Texas*. You get 30 seconds for each one.
- Type any place that fits. Wrong or unknown answers don't cost anything, so keep trying until one counts.
- Each correct answer sets off up a trail on a hand-drawn map and stops at the signpost for its tier. Rarer answers travel farther:

  | Tier | Points | Distance |
  | --- | --- | --- |
  | 🐉 Uncharted | 100 | 1,000 km |
  | ⛺ Remote | 75 | 750 km |
  | 🌄 Scenic route | 50 | 500 km |
  | 🥾 Well-trodden | 25 | 250 km |
  | 📸 Tourist trap | 15 | 150 km |
  | 🚌 Beaten path | 10 | 100 km |
  | 🌫️ Lost in the fog | 0 | 0 km |

- Distance adds up over the day, through regions from *Your doorstep* to *The edge of the world* (7,000 km, a perfect day). Real distances, such as the length of the Rhine, are marked along the way.
- *Tourist traps* are answers that feel obscure but that lots of players reach for. Until a prompt has 100 players, they come from a hand-picked list in `js/tiers.js` (Timbuktu, Liechtenstein, Lake Titicaca…). After that, the real answers decide: an answer that looks rare on paper but that many players actually gave becomes a trap.
- Rarer tiers get bigger landings: ink rings, bursts, a shaking map and, for *Uncharted*, a dragon and confetti. Sounds are synthesised with the Web Audio API (no audio files), phones vibrate, and the speaker button mutes both. Tap the map or press Enter to skip the walk; with *reduce motion* turned on, results appear without animation.
- After each prompt you see the most common answers and a few rare finds. The summary shows the day's route, a log of each answer and your rank.
- After each answer you see how many players have answered that prompt so far and how many gave the same answer as you.
- **Every answer:** tap any of your answers on the summary (or the link under each result) to see every valid answer to that prompt, most common first, with how many players said it, its share and the tier and points it would score. You can jump to your own answer, filter by tier and search by name, including old or local names such as *Bombay*. Long lists (up to about 69,000 cities for *Name a city*) are drawn a page at a time as you scroll.
- The **daily expedition** is the same for everyone and changes at midnight local time. **Free roam** deals random prompts from the topics you pick.
- Prompts cover countries, cities, US states and cities, and natural features (rivers, lakes, mountains, islands, seas, deserts and more). Most have hundreds or thousands of valid answers.

## How rarity works

Rarity comes from what players actually answer, blended with an estimate so that a prompt nobody has played yet still scores sensibly.

**Real answers.** Each time someone answers a prompt, the game sends the prompt and the answer to a small [Supabase](https://supabase.com/) database, which keeps a count per answer. Nothing else is sent: no name or account, only a random device number so that each device counts once per prompt (replays and free-roam repeats aren't counted again). If the database can't be reached, answers wait on the device and are sent later, and scoring falls back to the estimate.

**The blend.** The estimate counts as 100 imaginary players. A prompt with 20 real players is scored mostly from the estimate; one with 1,000 is scored mostly from real answers. Your score is fixed when you answer, from the answers given before yours, so it never changes afterwards; the every-answer list shows how an answer is rated *now*, which can drift as more people play.

**The estimate.** Every place has a *fame* score, built from:

- **Cities:** population, how many languages and alternate names it has, whether it is a capital, plus a boost for places that are much better known than their size suggests (Venice, Las Vegas, Dubrovnik…).
- **Countries:** population and economy, with adjustments.
- **Natural features:** hand-rated fame for about 830 well-known features; everything else from Natural Earth counts as obscure.

Fame turns into an estimated share of players who would give each answer.

**Tiers.** Your tier depends on two things: the share of players whose answer would have been more common than yours, and the share who would give your exact answer. Uncharted needs at least 95% of answers to be more common and at most 1.2% of players giving yours. The thresholds are in `js/tiers.js`, and the estimate and the blend in `js/engine.js`.

## Project layout

```
index.html, css/, js/        the static site (no build step, ES modules)
js/engine.js                 atlas, prompt rules, matching and scoring (shared with Node)
js/text.js                   name normalisation, typo tolerance, seeded randomness
js/app.js                    the browser game: screens, timer, HUD, summary
js/tiers.js                  tiers, tourist traps, regions, landmarks and ranks
js/journey.js                the trail animation and landing effects
js/sound.js                  synthesised sound effects and vibration
js/crowd.js                  reads answer counts and sends answers (Supabase)
supabase/schema.sql          the database tables and functions
data/*.json                  generated atlas and prompt catalogue
tools/build-data.mjs         builds data/ from the raw open datasets
tools/build-prompts.mjs      generates the prompt catalogue with answer counts
tools/supplement.mjs         hand-curated natural features
tools/us-states.mjs          hand-curated US state facts
tools/test-core.mjs          matching, scoring and daily-rotation checks
```

## Running locally

```sh
python3 -m http.server 8000   # then open http://localhost:8000
node tools/test-core.mjs      # engine checks (add --show for score distributions)
```

## The answer database

`js/crowd.js` holds the Supabase project URL and its publishable key. That key is meant to be public: the database only lets visitors read the counts and add one answer per device per prompt, through two functions (`submit_answer` and `answer_counts_for`). They can't change or delete counts or read who answered. To use your own project, run `supabase/schema.sql` in its SQL editor and change the two values in `js/crowd.js`.

Anyone determined could still inflate an answer by faking many device numbers; there are no accounts to stop that.

## Rebuilding the data

The raw datasets are not stored in the repository. To rebuild `data/`:

1. Download the [geonamescache](https://pypi.org/project/geonamescache/) wheel and unzip it (it contains GeoNames `cities500.json` and friends).
2. Download the [world-countries](https://www.npmjs.com/package/world-countries) npm package (`countries.json`).
3. Download these GeoJSON files from [natural-earth-vector](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson): `ne_10m_rivers_lake_centerlines`, `ne_10m_rivers_europe`, `ne_10m_rivers_north_america`, `ne_10m_lakes`, `ne_10m_lakes_europe`, `ne_10m_lakes_north_america`, `ne_10m_geography_regions_polys`, `ne_10m_geography_regions_points`, `ne_10m_geography_regions_elevation_points`, `ne_10m_geography_marine_polys`, `ne_10m_populated_places`, `ne_10m_admin_0_countries`, `ne_50m_admin_0_countries`.
4. Run:

```sh
node --max-old-space-size=4096 tools/build-data.mjs \
  --gnc path/to/geonamescache/data --wc path/to/countries.json --ne path/to/natural-earth-folder
node tools/build-prompts.mjs
node tools/test-core.mjs
```

Changing the prompt catalogue changes future daily expeditions, and past ones too, because the rotation is replayed from day 1.

## Data and credits

- [GeoNames](https://www.geonames.org/) city data, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Natural Earth](https://www.naturalearthdata.com/) physical and cultural data, public domain.
- [mledoze/countries](https://github.com/mledoze/countries) country data, licensed [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- Fonts: [Fraunces](https://fonts.google.com/specimen/Fraunces) and [DM Sans](https://fonts.google.com/specimen/DM+Sans) via Google Fonts.

Small places, very new names and disputed areas may be missing or simplified. Until many people have played a prompt, its rarity scores are mostly estimates.
