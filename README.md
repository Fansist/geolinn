# Geolinn

**Take the road less travelled.** A daily geography game: name a place that fits the prompt, and the fewer people who would think of it, the more points you score.

Play at **https://fansist.github.io/geolinn/**

## How it plays

- Each expedition has 7 prompts, such as *Name a river in Europe* or *Name a city in Texas*. You get 30 seconds for each one.
- Type any place that fits. Wrong or unknown answers don't cost anything, so keep trying until one counts.
- Points run from 5 (the answer most people give) to 100 (an answer almost nobody would think of). After each prompt you see the most common answers and a few rare finds.
- The **daily expedition** is the same for everyone and changes at midnight local time. **Free roam** deals random prompts from the topics you pick.
- Prompts cover countries, cities, US states and cities, and natural features (rivers, lakes, mountains, islands, seas, deserts and more). Most have hundreds or thousands of valid answers.

## How rarity works

There is no server, so the game doesn't record what other people type. Instead, every place has a *fame* score, built from:

- **Cities:** population, how many languages and alternate names it has, whether it is a capital, plus a boost for places that are much better known than their size suggests (Venice, Las Vegas, Dubrovnik…).
- **Countries:** population and economy, with adjustments.
- **Natural features:** hand-rated fame for about 830 well-known features; everything else from Natural Earth counts as obscure.

Fame turns into an estimated share of players who would give each answer. Your points are the share of players whose answer would have been more common than yours. All of this is in `js/engine.js`.

## Project layout

```
index.html, css/, js/        the static site (no build step, ES modules)
js/engine.js                 atlas, prompt rules, matching and scoring (shared with Node)
js/text.js                   name normalisation, typo tolerance, seeded randomness
js/app.js                    the browser game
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

Small places, very new names and disputed areas may be missing or simplified. Rarity scores are estimates, not survey results.
