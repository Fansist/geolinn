# Geolinn

**Take the road less travelled.** A daily geography and history game: name a place (or a person, a lost country or a historic site) that fits the prompt, and the fewer people who would think of it, the more points you score.

Play at **https://fansist.github.io/geolinn/**

## How it plays

- Each expedition has 7 prompts, such as *Name a river in Europe* or *Name a city in Texas*. You get 30 seconds for each one.
- Type any answer that fits. Wrong or unknown answers don't cost anything, so keep trying until one counts.
- Each correct answer sets off with a hiker up a trail on an illustrated map, past a wooden signpost for each tier, and stops at the one it earned. Rarer answers travel farther:

  | Tier | Points | Distance |
  | --- | --- | --- |
  | X marks the spot (the buried treasure) | 150 | 1,500 km |
  | Uncharted | 100 | 1,000 km |
  | Remote | 75 | 750 km |
  | Scenic route | 50 | 500 km |
  | Well-trodden | 25 | 250 km |
  | Tourist trap | 15 | 150 km |
  | Beaten path | 10 | 100 km |
  | Lost in the fog | 0 | 0 km |

- **X marks the spot:** every prompt hides one buried treasure, a single rare but recognisable answer picked automatically and the same for everyone. Finding it scores a 150-point bonus and digs up a treasure chest. After you answer, the reveal says where the X was, and the every-answer list marks it.
- Distance adds up over the day, through regions from *Your doorstep* to *The edge of the world* (7,000 km, seven uncharted answers) and on into *Treasure waters*. Past 6,000 km the hiker takes to a boat. Real distances, such as the length of the Rhine, are marked along the way.
- *Tourist traps* are answers that feel obscure but that lots of players reach for. Until a prompt has 100 players, they come from a hand-picked list in `js/tiers.js` (Timbuktu, Liechtenstein, Lake Titicaca…). After that, the real answers decide: an answer that looks rare on paper but that many players actually gave becomes a trap.
- The hiker walks with a proper stride, kicks up dust, swings each signpost as it passes and plants a flag where it stops. Rarer tiers get bigger landings: rings, bursts, a shaking map, a crowd of camera-waving tourists for a trap, a dragon for *Uncharted* and a dug-up treasure chest for the buried treasure. Everything is drawn in SVG (`js/art.js`); the game uses no emoji. Sounds are synthesised with the Web Audio API (no audio files), phones vibrate, and the speaker button mutes both. Tap the map or press Enter to skip the walk; with *reduce motion* turned on, results appear without animation.
- After each prompt you see the most common answers and a few rare finds. The summary shows the day's route, a log of each answer and your rank.
- After each answer you see how many players have answered that prompt so far and how many gave the same answer as you.
- **Every answer:** tap any of your answers on the summary (or the link under each result) to see every valid answer to that prompt, most common first, with how many players said it, its share and the tier and points it would score. You can jump to your own answer, filter by tier and search by name, including old or local names such as *Bombay*. Long lists (up to about 69,000 cities for *Name a city*) are drawn a page at a time as you scroll.
- **Spelling doesn't have to be perfect.** Accents and capitals are optional, and the game reads close misspellings (*Phillipines*, *Misisipi*, *Kenia*), sound-alikes (*Strassbourg*, *Chekoslovakia*) and a person's surname on its own (*Beethoven*, *Curie*). It is more forgiving with the answers to the prompt in front of you than with other places, but it won't stretch a typo into an answer when a better-known place is closer (*Swedan* stays Sweden, not Sudan). When you type a real place that doesn't fit, it says what it read your answer as, so you can tell a wrong answer from a typo.
- The **daily expedition** is the same for everyone and changes at midnight local time. **Free roam** deals random prompts from the topics you pick.
- Prompts cover countries, cities, US states and cities, natural features (rivers, lakes, mountains, islands, seas, deserts and more) and history: leaders and rulers (US presidents, Roman emperors, popes, pharaohs…), famous explorers, composers, painters and Nobel winners, countries and empires that no longer exist, former colonies and Soviet republics, Olympic host cities and former capitals, ancient and World Heritage sites, and battles, wars and other events: battles of about 60 wars (World War II, the Napoleonic Wars, the Crusades, the Punic Wars…) and of each century, sieges and naval battles, wars by era and place, famous events of any kind and of each century (*Name a historical event of the 1800s*), revolutions, rebellions, coups, treaties, earthquakes, eruptions, epidemics, shipwrecks, great fires, expeditions and gold rushes, and events of the Cold War and the great revolutions. Most have hundreds or thousands of valid answers. Battles are also accepted by their place name alone (*Waterloo*, *Gettysburg*), and events by their everyday names (*D-Day*, *Spanish flu*, *Moon landing*). Countries with mostly recent battles get no "battle fought in…" prompt. Massacres, genocides, terrorist attacks and similar atrocities are never answers, and recent political events (coups, uprisings, assassinations since 2000) are left out. From day 3, every daily expedition has one history prompt. Ancient and World Heritage sites come up less often than people, lost countries and capitals, so the history slot stays varied.

## How rarity works

Rarity comes from what players actually answer, blended with an estimate so that a prompt nobody has played yet still scores sensibly.

**Real answers.** Each time someone answers a prompt, the game sends the prompt and the answer to a small [Supabase](https://supabase.com/) database, which keeps a count per answer. Nothing else is sent: no name or account, only a random device number so that each device counts once per prompt (replays and free-roam repeats aren't counted again). If the database can't be reached, answers wait on the device and are sent later, and scoring falls back to the estimate.

**The blend.** The estimate counts as 100 imaginary players. A prompt with 20 real players is scored mostly from the estimate; one with 1,000 is scored mostly from real answers. Your score is fixed when you answer, from the answers given before yours, so it never changes afterwards; the every-answer list shows how an answer is rated *now*, which can drift as more people play.

**The estimate.** Every place has a *fame* score, built from:

- **Cities:** population, how many languages and alternate names it has, whether it is a capital, plus a boost for places that are much better known than their size suggests (Venice, Las Vegas, Dubrovnik…).
- **Countries:** population and economy, with adjustments.
- **Natural features:** hand-rated fame for about 830 well-known features; everything else from Natural Earth counts as obscure.
- **History:** how many Wikipedia language editions have an article on the person, country, site, battle, war or event (Wikidata sitelinks).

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
js/art.js                    the SVG drawings: tier icons, hiker, scenery, dragon, chest
js/sound.js                  synthesised sound effects and vibration
js/crowd.js                  reads answer counts and sends answers (Supabase)
supabase/schema.sql          the database tables and functions
data/*.json                  generated atlas and prompt catalogue
tools/build-data.mjs         builds data/ from the raw open datasets
tools/fetch-history.mjs      downloads the raw history data from Wikidata (English names, else Wikidata's language-neutral ones)
tools/build-history.mjs      builds data/history.json from it
tools/history-lists.mjs      hand-curated history lists (colonies, Olympic hosts…)
tools/fetch-events.mjs       downloads battles, wars and other events from Wikidata
tools/build-events.mjs       builds data/events.json from them
tools/event-lists.mjs        which kinds of event to download, the wars battles are grouped under, and what is left out
tools/wiki-helpers.mjs       shared clean-up of Wikidata names, dates and places
tools/build-prompts.mjs      generates the prompt catalogue, answer counts and treasures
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
node tools/fetch-history.mjs --out path/to/raw-history   # Wikidata, about 30 minutes; rerun to resume
node tools/build-history.mjs --raw path/to/raw-history
node tools/fetch-events.mjs --out path/to/raw-history    # Wikidata, about 20 minutes; rerun to resume
node tools/build-events.mjs --raw path/to/raw-history
node tools/build-prompts.mjs
node tools/test-core.mjs
```

The daily rotation is replayed from day 1, so changing a category's prompts would change past expeditions. `build-prompts.mjs` therefore freezes every category already in `data/prompts.json`: their prompts stay as they are (only answer counts are refreshed) and new ones are held back. The one way in for new prompts is a new family with a start day (`since`): it joins the daily rotation on that day, so earlier expeditions are unchanged; the battles, wars and events joined on day 4. `--unfreeze` rebuilds everything. Treasures are picked from the estimate alone, so they don't shift as people play.

## Data and credits

- [GeoNames](https://www.geonames.org/) city data, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Natural Earth](https://www.naturalearthdata.com/) physical and cultural data, public domain.
- [mledoze/countries](https://github.com/mledoze/countries) country data, licensed [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- [Wikidata](https://www.wikidata.org/) history data (people, former countries, ancient and heritage sites, former capitals, battles, wars and other events), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- Fonts: [Fraunces](https://fonts.google.com/specimen/Fraunces) and [DM Sans](https://fonts.google.com/specimen/DM+Sans) via Google Fonts.

Small places, very new names and disputed areas may be missing or simplified. Until many people have played a prompt, its rarity scores are mostly estimates.
