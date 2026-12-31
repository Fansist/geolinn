# Geolinn

**Take the road less travelled.** A daily geography and history game: name a place (or a person, a lost country or a historic site) that fits the prompt, and the fewer people who would think of it, the more points you score.

Play at **https://geolinn.com/**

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

- **Picture questions:** a flag or a country's outline stands in for the country's name: *Name a city in the country with this flag*, *Name a country that borders the country with this flag*, *Name a city in the country with this outline*. Work out the country, then answer as usual; the reveal names it. Typing the country itself isn't a miss: the game says it is the right one and asks for a city (or a neighbour). From 23 December the main daily's second nature question is one (a flag on odd days, an outline on even ones), and Free roam has a *Pictures* topic. Flags are in `img/flags/` (from flag-icons, MIT); outlines are drawn from `data/world.json`, for countries big and known enough to recognise. Outlines draw themselves in; flags rise and sway.
- **Outline daily:** the fourth daily. Seven countries a day, the same for everyone, to name from their outline and, beside it, a small map of where in the world it is: the country picked out on plain land, with no other borders (`placeSvg` in `js/where.js`). There is no rarity: a right answer scores 50 points plus up to 50 more for speed (so a day is out of 700). Any country the world map draws can come up (`data/outlines.json`, written by `tools/build-prompts.mjs`). The shapes are drawn from their own detailed file (`data/shapes.json`, from `tools/build-outlines.mjs`), since the world map cuts small islands down to three points, and every small island nation (under 30,000 km²) says so under its outline, as in *A small island nation in Africa*, there and in picture questions; so do the smallest other countries. A misspelled country that isn't the answer is read as that country (`matchOutline`). A wrong country says how far away the right one is and in which direction, as on a map, and whether the two share a border (`wayTo`). `outlineDailyCodes` in `js/engine.js` deals them in shuffled passes, so none repeats until all have been shown. After each answer a world map glides in on the country. It has its own streak, share text and leaderboard (`outline`), and friend groups see it too; its points don't count towards explorer ranks, which measure expedition distance.
- **Lost empires:** the fifth daily, from day 8, and a Free roam option that doesn't touch the logbook. Seven past states a day, from easy (the Roman Empire) to hard (the Khanate of Khiva), in two kinds of round. *Name this empire or country* shows a state's outline with its year and, beside it, where in the world it was, with no borders (30 seconds, any number of guesses). *Find it* gives the name and a map of the whole world as it was in one year, borders but no names, and asks for a tap on it (40 seconds, three tries; land no known state held doesn't use one up, and the map also works with the arrow keys, + and −, and Enter). Scoring is the Outline daily's: 50 points plus up to 50 for speed, no rarity. A wrong name says how far away the right state was and in which direction; the name of today's country there gets a nudge; everyday names count (*the Ottomans*, *Qing*, *Confederates*). After the answer the map stays open and names any state tapped, or a bigger map glides in on where the state was. The rules and the schedule are in `js/empires.js`: each of the seven levels runs through all its states before one comes back, about seven weeks later. Its leaderboard mode is `empires`.
- **Hot streaks (Free roam):** three rare answers in a row (Remote or rarer) start a hot streak, and from then on each rare answer earns 25 bonus points until one isn't rare. A flame badge counts it up. A switch on the Free roam card turns streaks off.
- **Special weeks:** for Christmas & New Year (24 December to 1 January), Lunar New Year, Halloween, Easter, Passover, Eid al-Fitr, Diwali, Vesak, Vaisakhi, Nowruz and big sports events (the Olympics and World Cups), the Themed daily takes the week's theme in place of the weekday's, with prompts picked by subject (Nordic countries, winter cities and composers at Christmas; China, Korea and Vietnam at Lunar New Year) and one per family a day. Weeks that overlap are joined (*Easter & Passover*). Dates that move are written out in `js/engine.js` (`HOLIDAYS`, `SPORTS`) for 2027 to 2035, so every device has the same days; add a year's dates there. The Themed card wears the week's emblem, colour and ribbon (snow at Christmas).
- **Treasure cards:** dig up a buried treasure during a special week, in any game, to collect that week's card in your passport (`js/specials.js`). Cards are kept across devices with a login.
- **The summit:** from 23 December, each daily's seventh question is its hardest (the one whose best-known answer is least famous) and counts double. It carries a *Summit* badge, and the result says how the points were doubled.
- **X marks the spot:** every prompt hides one buried treasure, a single rare but recognisable answer picked automatically and the same for everyone. Finding it scores a 150-point bonus and digs up a treasure chest. After you answer, the reveal says where the X was, and the every-answer list marks it.
- Distance adds up over the day, through regions from *Your doorstep* to *The edge of the world* (7,000 km, seven uncharted answers) and on into *Treasure waters*. Past 6,000 km the hiker takes to a boat. Real distances, such as the length of the Rhine, are marked along the way.
- *Tourist traps* are answers that feel obscure but that lots of players reach for. Until a prompt has 100 players, they come from a hand-picked list in `js/tiers.js` (Timbuktu, Liechtenstein, Lake Titicaca…). After that, the real answers decide: an answer that looks rare on paper but that many players actually gave becomes a trap.
- **The walk:** after each answer a hiker carries it along a trail seen from the side, past a signpost for every tier, and stops at the one it earned. Common answers stroll; rare ones break into a run and slow down in suspense at each sign they might stop at. The landscape follows the day's regions, from villages and farms through desert, forest, mountains and snow to the sea, where the hiker jumps into a boat. Each tier lands differently: a crowd of camera-waving tourists for a trap (by sightseeing boat and pedal swan at sea), fireworks for *Remote*, a fire-breathing dragon for *Uncharted*, and three strokes of a shovel and a chest of gold for the buried treasure. In the dark theme it's a night walk by lantern light, and in right-to-left languages it's mirrored. Everything is drawn in code, with no image files or emoji. Sounds are synthesised with the Web Audio API (no audio files), footsteps match the feet, phones vibrate, and the speaker button mutes both. Tap the scene or press Enter to skip; with *reduce motion* turned on you see one still picture. Slow phones get fewer pixels rather than fewer frames.
- After each prompt you see the most common answers and a few rare finds. The summary shows the day's route, a log of each answer and your rank.
- After each answer you see how many players have answered that prompt so far and how many gave the same answer as you.
- **Every answer:** tap any of your answers on the summary (or the link under each result) to see every valid answer to that prompt, most common first, with how many players said it, its share and the tier and points it would score. You can jump to your own answer, filter by tier and search by name, including old or local names such as *Bombay*. Long lists (up to about 69,000 cities for *Name a city*) are drawn a page at a time as you scroll.
- **Spelling doesn't have to be perfect.** Accents and capitals are optional, and the game reads close misspellings (*Phillipines*, *Misisipi*, *Kenia*), sound-alikes (*Strassbourg*, *Chekoslovakia*) and a person's surname on its own (*Beethoven*, *Curie*). Countries and US states may be spelt worse still (*lichstien*, *kygrstan*), as there are few to mistake them for. Typos are matched against the answers to the prompt in front of you first, so a misspelling counts as the answer it is closest to: *Bismark* is Otto von Bismarck on a German chancellor prompt, not the city in North Dakota, and *Swedan* is Sudan on an Africa prompt but Sweden on a Europe one. When you type a real place that doesn't fit, it says what it read your answer as, so you can tell a wrong answer from a typo. Other ways to say it count as well: *1st Punic War*, *Pope John Paul 2*, *Versailles Treaty*, *Algerian independence*, *Italian-Ethiopian War* for the Italo-Ethiopian, *Titanic sinks*, or a place with where it is (*Raleigh, NC*; *Athens, Greece*, but not *Paris, Texas* for a city in France). A different number or nation is never read as a slip: *Apollo 13* isn't Apollo 11. A guess that doesn't fit is described as what it most likely meant: on a question about states, *Delaware* is the state and not a town in Ohio, and on one about countries, *Greenland* is a territory and *Lichtenstein* is read as Liechtenstein (`describeWrong` in `js/engine.js`).
- **Small places count.** A town, island, lake, river or mountain that isn't in the main atlas is looked up in a list of about 280,000 smaller ones (*Ko Lanta*, *Paluzza*) while the clock waits, and scores if it fits the question.
- The **daily expedition** is the same for everyone and changes at midnight local time. The **History daily** (from day 3) is a second daily round of seven history prompts: two people, a lost country or empire, a historic place, a battle, a war and an event, each from a different family of prompts. Each daily has its own share text, streak and stats. **Free roam** deals random prompts from the topics you pick.
- From day 6, new questions cover FIFA World Cup and Olympic host countries, Caribbean island countries and U.S. presidents by their years in office. Sources are FIFA's and the IOC's editions, the UN M49 regions and the Miller Center's presidential histories.
- From day 10 (24 December 2026), about 620 more questions join: flags (colours measured from the flag drawings, symbols checked by eye), more official languages, currencies by name, NATO, the Commonwealth, OPEC and other groups, monarchies and republics, capitals by letter, seas, rivers and mountain ranges, more regions, borders and letters; and for history, battles by country and era, more World Heritage and ancient sites, former states by continent and era, dynasties, independence by decade, former colonies by continent, and painters, composers, philosophers, inventors and explorers by country and century. The lists are in `tools/country-lists.mjs`, with a source for each.
- **Free roam** remembers when you last saw each question and deals every question in your chosen topics before any comes back; questions from the dailies you played come last. From day 10 the dailies also skip a question any daily asked in the last month when its family has another.
- **Themed daily** begins on 21 December 2026. It has seven questions, a separate logbook and leaderboard, and a different topic each weekday: capitals, rivers and lakes, wars and battles, cities, famous people, islands and mountains, and empires and former states.
- **Practice round:** a first-time visitor goes straight into one practice prompt (*Name a country in Europe*) with a short coach line, instead of reading the rules first. After the answer, a note explains the day's 7 prompts, the 30 seconds and the treasure. It doesn't count towards anything and is shown once per browser.
- **Blitz:** one prompt, 60 seconds, as many answers as you can type, each worth its tier's points. Each topic keeps its own high score, and a round can be sent to a friend as a link (`?b=`) with the same prompt, the score to beat and the sender's name. Blitz answers go in the passport but not into the shared answer counts. Its prompts (`blitz` in `data/prompts.json`) have at least fifteen answers that people know.
- **Streak freezes:** every 7 days played in a row earns a freeze, up to 2 at a time. A missed day uses one and the streak carries on. Each daily has its own streak and freezes; the home screen and logbook show how many you have, and you're told when one saved your streak.
- **Explorer ranks:** the total distance of all your dailies moves you up ten ranks, from *Stowaway* to *Living legend* (1,000,000 km), with an insignia, a progress bar and the full ladder in the passport.
- **Strengths and weak spots:** the passport shows your average points per prompt by topic and continent once you've played at least 4 of each, your best and worst, and a button to practise your weakest topic in Free roam.
- **Yesterday's results:** the day after you play a daily, a home-screen card shows how it ended once everyone had played: how many players there were, how many others gave each of your answers, the most popular answer to each prompt and who dug up its treasure.
- **On this day:** the home screen marks an anniversary each day (*1066 · Battle of Hastings* on 14 October) with one bonus question it answers, such as *Name a battle fought in the United Kingdom in the Middle Ages*. The bonus doesn't touch scores, streaks or leaderboards; the card shows your answer once you've played it. `tools/build-onthisday.mjs` picks up to three events per date from `data/events.json` (so nothing left out of the game appears), using the days Wikidata gives them, with dates before 1582 converted back to the Julian calendar they're known by. The bonus prompt is the best fit for the event (the war a battle was part of, then its country and century) without giving away the prompt's treasure. Each year shows a different one of a date's events.
- **A fact with each answer:** under each answer, the first line or two of its Wikipedia article, with a link to the rest. The browser fetches the summary of that one article from Wikipedia's REST API. Names are often shared (Georgia, Bismarck, the Mississippi), so `js/facts.js` checks the article against what the game knows about the answer: how far its map pin is from the answer's coordinates, its kind of thing (a river, a U.S. state), its years and its countries. Disambiguation pages and namesakes are skipped; if no article fits, no fact is shown.
- **Where and when:** after each answer, a small world map pins your answer (or shades its countries), marks the most common answers and puts an X on the buried treasure. Anything with dates (people, wars, battles, events, lost countries) also gets a timeline against the common answers and the treasure.
- **Map questions:** 270 prompts are answered by tapping a country instead of typing (*Tap a country that borders Austria*, *Tap a former British colony in Africa*). Each is a version of a typed prompt whose answers are all countries; spelling and flag prompts stay typed. From 21 December the main daily and the History daily each have one (the main daily's second countries slot, and the History daily's second people slot); earlier days are unchanged. Free roam has a Map topic. The map opens on the part of the world that holds most of the answers (`view`, one of `VIEWS` in `js/geo.js`, chosen by `build-prompts.mjs`), and on Brazil to India for worldwide questions on a phone. The map (`js/tapmap.js`) is built for phones: drag to move; pinch, scroll or the buttons to zoom; a tap picks a country only when it is big enough on screen to be sure of, and otherwise zooms in on the spot. Countries too small to draw get a ring until they are big enough to tap. *Dig here* confirms the pick, wrong picks turn red, and a list of countries is there for keyboards and screen readers. Map questions get 40 seconds instead of 30. A continent's prompt opens on that continent.
- **Username:** a player picks one name, and it is used on the leaderboards, in friend groups, on challenge links and on the public profile. Nobody else can have it, or one that looks just like it. It can be changed in the passport, on the leaderboard and in a group, which frees the old one. It is asked for when it is first needed, and on the home screen. See *Usernames* below.
- **Friend groups:** anyone can make a group and share its six-character code (`K7M-4QX`) or an invite link (`?g=K7M4QX`). Members see a leaderboard of the group's scores for each daily, including who hasn't played yet. Group names (up to 24 characters) are checked against a list of rude words, in the browser (`js/nickname.js`) and again in the database (see *Friend groups* below).
- **Weekly group goals:** each friend group has a goal for the week, Monday to Sunday, of 10,000 km for each member. Everyone's daily, History and Themed distances add up towards it (the Outline and Lost empires dailies score points, not distance, so they don't count), and the group page shows the total and a progress bar. Each week the group reaches its goal adds a flag to its tally.
- **Monday recap:** on Mondays the home screen shows last week: distance travelled, days out, treasures dug up, your rarest find and where you finished in each of your groups' weekly totals. It can be closed and only comes back next Monday.
- **Public explorer profile:** in the passport, *Make my profile* publishes a page at `?p=CODE` with the player's username, rank, distance, stamps, treasures, best streak, countries reached on a map and the three rarest finds. Nothing is public until a player makes it; *Update* republishes it and *Take it down* deletes it. Profiles not updated for a year are removed.
- **A map behind the question:** when a question names a country, a US state (shown as a ring on the US), a country it borders or a continent, a faint map of it draws itself in behind the question. Questions whose map would give answers away (flags, outlines, map questions, lists of countries) have none. The Themed card carries the emblem of its weekday's topic.
- **Picture of the day:** the History daily's results show a public-domain painting or photo of one of the day's answers: the summit's buried treasure if it has one, then another prompt's treasure, then a best-known answer. It is framed like a print and "develops" as it loads, with the artist, year and a link to its Wikimedia Commons page. `tools/build-pictures.mjs` looks up each History prompt's treasure and five best-known answers on Wikidata (image, P18) and keeps only files Wikimedia Commons marks public domain or CC0 (`data/pictures.json`, about 1,260 pictures); the image itself is loaded from Commons. Every History daily of the next year has one.
- **Post kit (`?post`):** a page that isn't linked from the game. It draws a daily's question as an image to post on YouTube Community, Shorts or social media: pick the daily (main, History, Themed, Outlines or Lost empires), today or tomorrow, square (1080 × 1080) or tall (1080 × 1920) and which of the seven questions, then download the PNG and copy a ready-made caption with the link. Images are drawn in the browser (`js/post-image.js`) in the page's language, with flags and outlines for picture questions, the special week's emblem, a *Summit* badge on the seventh question and the rarity ladder. Open `geolinn.com/?post` (or `?post=history`, `?post=themed`, `?post=outlines`, `?post=empires` to open on that daily).
- **Logins:** add a password to your username and your passport, streaks and daily results follow you to any device (see *Logins* below). Nobody needs one to play, and there is no email.
- **Share image:** the results screen can share or download a square PNG with the expedition number, distance and the seven tier marks. It works offline and omits player names and guesses.
- **Make a video:** the results screen records a 9:16 video of the run in the browser (`js/share-video.js`): the prompts, your answers and tiers, and below them the whole round as one walk through the same landscapes, with the same landings as in the game, ending on the total and the site address. It is drawn on a canvas and recorded with `MediaRecorder` in real time, as MP4 where the browser supports it (Safari, recent Chrome) and WebM otherwise, with no sound. Nothing is uploaded; the file is shared or downloaded from the device.
- **Challenge a friend:** after any round, *Challenge a friend* copies a link with the same seven prompts and your answers. Your friend plays them and sees both routes side by side, and can challenge you back. The link carries everything; nothing is stored on a server.
- **Leaderboards:** each daily has a board for the day. After you finish you see how many explorers you beat and the top 10. Only your first score of the day counts. You are listed under your username, or a made-up explorer name (*Daring Albatross 42*) until you pick one.
- **Report a problem:** under every result and in the every-answer list. A report (the prompt, the answer, what's wrong and an optional note) is emailed to the maintainer. There's a limit of 10 reports an hour per device.
- **Explorer's passport:** every right answer is stamped into a passport kept in your browser: a world map that fills in with the countries your answers reached, continents, collections (countries named, US states, cities, rivers, people, battles…), your latest stamps and twelve badges such as *Globetrotter*, *Time traveller*, *Fought on every continent* and *Fifty states*.
- **Quick start:** the home screen needs only the scripts, the countries, the US states and the prompts (about 270 KB compressed). A question opens at once; its answers (cities, natural places, history, events) arrive behind it, today's daily's first, and are added to the atlas in slices of a few milliseconds so nothing freezes. A guess made before they're in stops the clock until they are. The web fonts, the walk, the video maker and the like load after the first screen. On a connection set to save data, only what's being played is fetched.
- Prompts cover countries, cities, US states and cities, natural features (rivers, lakes, mountains, islands, seas, deserts and more) and history: leaders and rulers (US presidents, Roman emperors, popes, pharaohs…), famous explorers, composers, painters and Nobel winners, countries and empires that no longer exist, former colonies and Soviet republics, Olympic host cities and former capitals, ancient and World Heritage sites, and battles, wars and other events: battles of about 60 wars (World War II, the Napoleonic Wars, the Crusades, the Punic Wars…) and of each century, sieges and naval battles, wars by era and place, famous events of any kind and of each century (*Name a historical event of the 1800s*), revolutions, rebellions, coups, treaties, earthquakes, eruptions, epidemics, shipwrecks, great fires, expeditions and gold rushes, and events of the Cold War and the great revolutions. Most have hundreds or thousands of valid answers. Battles are also accepted by their place name alone (*Waterloo*, *Gettysburg*), and events by their everyday names (*D-Day*, *Spanish flu*, *Moon landing*). Countries with mostly recent battles get no "battle fought in…" prompt. Massacres, genocides, terrorist attacks and similar atrocities are never answers, and recent political events (coups, uprisings, assassinations since 2000) are left out. From day 3, every daily expedition has one history prompt. Ancient and World Heritage sites come up less often than people, lost countries and capitals, so the history slot stays varied. Every history prompt has at least one answer most players know (its best-known answer is famous enough), and `tools/must-accept.mjs` lists famous answers each one must accept; prompts without one (*Name a battle fought in Paraguay*) are retired and never asked again. A left-out atrocity gets a message saying it's left out on purpose, not "not in the atlas".

## How rarity works

Rarity comes from what players actually answer, blended with an estimate so that a prompt nobody has played yet still scores sensibly.

**Real answers.** Each time someone answers a prompt, the game sends the prompt and the answer to a small [Supabase](https://supabase.com/) database, which keeps a count per answer. Nothing else is sent: no name or account, only a random device number so that each device counts once per prompt (replays and free-roam repeats aren't counted again). If the database can't be reached, answers wait on the device and are sent later, and scoring falls back to the estimate.

**The blend.** The estimate counts as 100 imaginary players. A prompt with 20 real players is scored mostly from the estimate; one with 1,000 is scored mostly from real answers. Your score is fixed when you answer, from the answers given before yours, so it never changes afterwards; the every-answer list shows how an answer is rated *now*, which can drift as more people play.

**The estimate.** Every place has a *fame* score, built from:

- **Cities:** population, how many languages and alternate names it has, whether it is a capital, plus a boost for places that are much better known than their size suggests (Venice, Las Vegas, Dubrovnik…).
- **Countries:** population and economy, with adjustments.
- **Natural features:** hand-rated fame for about 830 well-known features; for the rest, how many Wikipedia language editions have an article on them.
- **History:** how many Wikipedia language editions have an article on the person, country, site, battle, war or event (Wikidata sitelinks).

Fame turns into an estimated share of players who would give each answer. No answer gets more than 60% of the estimate: otherwise, with one answer everybody thinks of (the Amazon for "a river in South America"), even the second best known would score like a deep cut. `build-prompts.mjs` works out how far each such prompt has to be evened out and stores it as `flat`.

**Tiers.** Your tier depends on two things: the share of players whose answer would have been more common than yours, and the share who would give your exact answer. Uncharted needs at least 95% of answers to be more common and at most 1.2% of players giving yours. The thresholds are in `js/tiers.js`, and the estimate and the blend in `js/engine.js`.

## Project layout

```
index.html, css/, js/        the static site (ES modules; tools/build-shell.mjs writes the file list in index.html)
sw.js                        the service worker: keeps the game on the device so it opens and plays offline
manifest.webmanifest         name, icons and shortcuts for installing it as an app (icons: tools/make-icons.mjs)
js/files.js                  the address of every data file, translation and flag, with its version
og-image.png                 the picture shown when a link to the game is shared
js/engine.js                 atlas, prompt rules, matching and scoring (shared with Node)
js/text.js                   name normalisation, typo tolerance, seeded randomness
js/columns.js                reads and writes the two long tables (cities, natural places), stored by column
js/more.js                   looks up places too small for the atlas, and cities by their other names (data/more/), one small file per guess
js/app.js                    the browser game: screens, timer, HUD, summary
js/tiers.js                  tiers, tourist traps, regions, landmarks and ranks
js/journey.js                the walk after each answer: route, signposts, boat, landings (canvas)
js/hiker.js                  the hiker: jointed walk and run with planted feet, and every pose
js/landscape.js              the scenery for each region: sky, hills, buildings, sea, weather
js/props.js                  things on the walk: flag, boat, treasure chest, tourists, dragon
js/video-walk.js             the same walk, joined up and paced for the run video
js/art.js                    the SVG icons for the tiers and the interface
js/sound.js                  synthesised sound effects and vibration
js/crowd.js                  answer counts, reports and leaderboards (Supabase)
js/challenge.js              encodes and checks challenge links
js/sync.js                   this device's key to saved progress, and saving it (Supabase)
js/login.js                  logins: password rules, scrambling, logging in and out (Supabase)
js/sync-merge.js             merges progress from two devices (shared with Node)
js/names.js                  made-up explorer names for the leaderboards, until a player picks a username
js/geo.js                    the Equal Earth map projection
js/where.js                  the map and timeline shown after each answer
js/passport.js               the explorer's passport: stamps, collections and badges
js/facts.js                  the Wikipedia fact under each answer, checked against the answer
js/nickname.js               username and group-name rules (rude words, allowed characters), group codes
js/tapmap.js                 the world map map questions are answered on: zoom, pan and tap
js/blitz.js                  Blitz: its screens, clock, high scores and challenge links
js/empires.js                the Lost empires rounds: the day's seven, what counts as an answer, the way there
js/pastmaps.js               draws past states: outlines, the world in one year, and where a state lies today
css/contours.svg             the contour lines behind every page (from tools/build-contours.mjs)
js/i18n.js                   the language picker and the translation of every screen
js/local-names.js            checks that a language's answer names still fit the data files
lang/*.json                  built translations, one file per language (from tools/i18n/)
lang/*-prompts.json          every question and hint in each language (from tools/i18n/prompts/)
lang/*-names-*.json          the answers' names in each language, per data file (from Wikidata)
tools/i18n/*.mjs             translation tables: one row per English text, one column per language
tools/i18n/help/*.html       the How to play page in each language
tools/i18n/prompts/*.mjs     question parts: verbs, what to name, places, conditions, hints
tools/build-lang.mjs         checks the translation tables and writes lang/*.json
tools/fetch-nature.mjs       downloads natural features from Wikidata: names, countries, coordinates, heights
tools/nature-places.mjs      reads that download: which features are real places, their countries and continents
tools/fetch-towns.mjs        downloads the towns of the Northeastern US from Wikidata: GeoNames has many as areas with nobody in them
tools/build-gazetteer.mjs    writes data/more/: the places too small for the atlas and the other names of its cities ("Corinth" for
                             Kórinthos), in 1,024 files by first letters
tools/extra-cities.mjs       cities GeoNames' list of towns leaves out (El Alto), added to the atlas
tools/more-places.mjs        smaller places and city nicknames added by hand (Ny-Ålesund, KL)
tools/fetch-names.mjs        finds each answer on Wikidata and downloads its names in every language
tools/build-names.mjs        writes lang/*-names-*.json from those names
tools/i18n/state-names.mjs   past states' names that Wikidata lacks, by hand
tools/build-empire-names.mjs writes lang/*-empires.json: the names on the maps of the past
supabase/schema.sql          the database tables and functions
data/*.json                  generated atlas, prompt catalogue and world outlines
tools/build-data.mjs         builds data/ from the raw open datasets
tools/fetch-history.mjs      downloads the raw history data from Wikidata (English names, else Wikidata's language-neutral ones)
tools/build-history.mjs      builds data/history.json from it
tools/cliopatria.mjs         turns Cliopatria's map of past states into dates and countries for build-history
tools/history-extras.mjs     hand fixes for history (extra people and sites, Cliopatria states, aliases)
tools/famous-events.mjs      famous events that Wikidata files too oddly to download as a class (councils, laws, crises, speeches)
tools/famous-states.mjs      former states that Wikidata files as something else (Sogdia, the Picts, East Pakistan)
tools/double-keys.mjs        finds entries given twice in the hand-made tables
tools/ancient-places.mjs     what counts as ancient, by hand: missing places, today's names, countries
tools/world-heritage.mjs     UNESCO's list as of July 2026: missing sites, other names, sites taken off it
tools/shipwrecks.mjs         ships lost before 1950, with the year each was lost
tools/war-places.mjs         which of today's countries each war was fought in, and which uprisings and campaigns were wars, by hand
tools/build-onthisday.mjs    builds data/onthisday.json: anniversaries for every date, with a bonus prompt each
tools/build-pictures.mjs     builds data/pictures.json: public-domain pictures of History answers, for the picture of the day
tools/must-accept.mjs        famous answers every history prompt must accept (checked by test-core)
tools/must-accept-more.mjs   the same, for the history prompts that join on day 10
tools/country-lists.mjs      hand-curated country lists: groups, monarchies, independence, coasts, flags
tools/flag-colours.mjs       measures flag colours into tools/flag-colours.json
tools/audit.mjs              prints the most common answers and treasure for each live prompt
tools/og-image.html          draws og-image.png; redraw it with tools/make-og-image.mjs (needs Playwright)
tools/country-at.mjs         which of today's countries a map point lies in
tools/history-lists.mjs      hand-curated history lists (colonies, Olympic hosts…)
tools/fetch-events.mjs       downloads battles, wars and other events from Wikidata
tools/build-events.mjs       builds data/events.json from them
tools/fetch-titles.mjs       downloads the titles of the English articles, which everything in the history data also counts by
tools/event-lists.mjs        which kinds of event to download, the wars battles are grouped under, places with several names (Beijing, Peking), and what is left out
tools/people-roles.mjs       whether someone counts as a painter, explorer…, and their nationality
tools/wiki-helpers.mjs       shared clean-up of Wikidata names, dates and places
tools/build-world.mjs        builds data/world.json (simplified country outlines for the maps)
tools/build-outlines.mjs     builds data/shapes.json (detailed outlines for the Outline daily and picture questions)
tools/build-empires.py       builds data/empires.json and data/empires/ (shapes and maps of past states)
tools/empires.txt            the hand-picked states for it, with the year of each outline (their order, easy to hard, is in build-empires.py)
tools/build-prompts.mjs      generates the prompt catalogue, answer counts and treasures
tools/supplement.mjs         hand-curated natural features
tools/regions.mjs            well-known regions (Queensland, Siberia, New England), to tell a wrong guess as what it is
tools/colonies.mjs           former colonies that are no country today (Virginia, Goa, New Spain), which count as well
tools/us-states.mjs          hand-curated US state facts
tools/test-core.mjs          matching, scoring and daily-rotation checks
```

## Running locally

```sh
python3 -m http.server 8000   # then open http://localhost:8000
node tools/test-core.mjs      # engine checks (add --show for score distributions)
```

## Files, versions and offline play

After changing any script, style, data file or translation, run:

```
node tools/build-shell.mjs
```

It writes a hash of every file's contents into `index.html` (an import map for the scripts, a list for the rest), and the hash goes in the file's address (`?v=`). A changed file gets a new address, so players never run scripts of two versions together, and files that didn't change aren't downloaded again. `tools/test-core.mjs` fails when it hasn't been run.

`sw.js` asks for the page itself first, so everyone with a connection has the newest version. When a page has loaded everything it needs, it sends the worker the list of its files (`keepOffline()` in `js/app.js`); once all of them are kept, and their contents match their hashes, that version is the one that opens offline. Scores and answers given offline are sent later. Flags and small places are kept as they are met.

`?play=daily`, `?play=history`, `?play=themed`, `?play=outlines`, `?play=empires` and `?play=blitz` open that mode at once (the older `hdaily`, `tdaily`, `odaily` too); the installed app's shortcuts use them.

## The answer database

`js/crowd.js` holds the Supabase project URL and its publishable key. That key is meant to be public: visitors can only call these functions, and can't read or change the tables directly:

- `submit_answer` and `answer_counts_for`: add one answer per device per prompt, and read the counts. Nobody can see who answered.
- `submit_rejected`: counts rejected guesses by prompt and normalised spelling, with one original spelling. A random device number limits submissions to 60 per hour. The guess counts are kept separately from device numbers. A Monday UTC digest emails the 50 most common rejected guesses from the previous seven UTC days.
- `submit_report`: stores a problem report and emails it through [Resend](https://resend.com/), at most 10 an hour per device. The Resend key is kept in Supabase Vault and the addresses in a private settings table, so neither is in this repository.
- `submit_score`, `day_board` and `rename_explorer`: the daily leaderboards. Only the first score per device per day counts, scores must be possible (0 to 1,050, 1,200 from 23 December with the summit, 700 for the Outline and Lost empires dailies) and for today, and names must be made from the word lists in `js/names.js`.
- `claim_answer`, `claim_details` and `review_claim`: **That should count!** Each guess rejected in a round gets a button on the result. Pressing it stores a claim (what was typed and what the game read it as) and emails the maintainer a review link (`?review=<id>.<token>`, at the address in the `site_url` setting, else fansist.github.io). The link opens a page to accept or decline; an accepted answer is sent with the answer counts (`__accepted`) and counts for everyone from then on (`withAccepted` in `js/engine.js`). Scores already made stay as they were. At most 10 claims an hour per device and 200 emails a day; a guess the game found nothing for can't be accepted with one click and is added to the atlas by hand.

To use your own project, run `supabase/schema.sql` in its SQL editor, follow the comments in it to add your Resend key and addresses, and change the two values in `js/crowd.js`.

On an existing project, paste the section of `supabase/schema.sql` starting at “Rejected guesses and Monday’s UTC digest” through its `commit;` into the SQL editor. It reuses the existing Resend settings. Once a digest arrives, try likely valid guesses against their prompts, confirm them against a source, then add aliases or answers and matching regressions.

**Storage.** The free Supabase plan allows 500 MB. A nightly job (`private.trim_old_rows`, 03:17 UTC) keeps the database small: it removes the per-device rows that stop an answer being counted twice once they are 3 days old (the totals stay), leaderboard scores older than a week, rejected-guess days older than two weeks and rejected guesses not seen for 60 days. Sync codes are capped at 1 MB each and 150 MB in all. The weekly digest reports the database size, and an email warns the maintainer on any day it passes 400 MB. On an existing project, paste the section starting at “Storage limits” through its `commit;` into the SQL editor.

Apply the “Themed leaderboard” section through its `commit;` on an existing project to enable score submissions for the third daily.

Anyone determined could still inflate an answer by faking many device numbers; there are no accounts to stop that.

## Usernames

One name per player, kept in the private table `private.usernames` under the player's leaderboard id (section "Usernames" of `supabase/schema.sql`).

- `my_username` returns a player's name, `claim_username` picks one, or swaps it for another with `p_change`, and `forget_username` lets go of it.
- `private.valid_username` has the same rules as `usernameProblem` in `js/nickname.js` (the test suite checks the two match): 2 to 16 characters, at least one letter, at most 6 digits, no mixing of alphabets, no web addresses, and no rude words in any of the game's languages.
- `private.name_key` decides when two names are the same: capitals, accents, spaces and look-alike letters don't count, so *Map Max* and *mapmáx* can't both exist.
- Leaderboards, groups and profiles look the username up when they are read, so scores from before it was picked show it too.
- To take a name down, run `select private.remove_username('the name');` in the Supabase SQL editor. Its player goes back to a made-up name and can pick another; nobody can pick that one again.

## Friend groups

The "Friend groups" section of `supabase/schema.sql` (apply it through its `commit;` on an existing project) adds three private tables and six functions:

- `create_group`, `join_group`, `set_group_nick`, `leave_group` and `my_groups`: members are the player's leaderboard id (their device, or their login's first device), which no one else ever sees. Codes are 6 characters from an alphabet without look-alike letters (about 900 million codes). A group holds up to 50 people, a player can be in 10 groups and make 5 a day, and 20 wrong codes in an hour stop further tries for that hour. A group is deleted when its last member leaves.
- `group_board`: the group's scores for one daily, best first, then the members who haven't played. Only members can read it. Scores come from the normal daily leaderboard, so they follow its rules.
- `private.valid_label`: the same rude-word and character rules as `js/nickname.js` (the test suite checks the two match). Names may use letters from any script, digits, single spaces and `. _ ' -`.
- A nightly job (`private.trim_groups`, 03:23 UTC) deletes groups nobody has opened for 180 days and the wrong-code records after a day.
- `group_week`: a group's points for one week (the main, History and Themed dailies), each member's total and the goal (1,000 points, 10,000 km, a member). Reaching the goal is remembered in `private.group_goals`. Only members can read it.

## Public profiles

`publish_profile`, `view_profile` and `unpublish_profile` (section "Group weeks and public profiles" of `supabase/schema.sql`) keep one profile per player in a private table: an 8-character code, the player's username (profiles made before usernames keep the nickname they had), and a small JSON summary the browser sends (rank, distance, counts, countries and three best finds; sizes are capped). Anyone with the code can view it. A nightly job (`private.trim_profiles`, 03:41 UTC) deletes profiles untouched for a year.

## Logins

A player can open their progress on any device with their **username and a password**: *Log in or create a login* at the bottom of the home screen, or *Create a login* after picking a username. Nobody needs one to play. There is no email, so a forgotten password can't be reset, only changed on a device that is still logged in. Logins took the place of sync codes in December 2026; older codes still work (last point below).

- **What is saved:** daily results and streaks, saved daily games, the passport (stamps, badges, counts), the made-up explorer name and which scores reached the leaderboards. The username belongs to the login. Theme, sound and free-roam topics stay per device.
- **Merging** (`js/sync-merge.js`, tested in `tools/test-core.mjs`): a daily already finished on either device keeps its first result; passport stamps and badges are combined; answer counts are kept per device so repeated saves never count twice; streaks, best and games played are worked out again. A logged-in device saves when the game opens, after a daily, a few seconds after other changes and when the tab is hidden or shown, never during a daily round.
- **Leaderboards:** every device on a login posts under the same leaderboard id, so a player has one entry per day.
- **Passwords:** at least 8 characters; common ones, the username itself and simple runs are refused (`passwordProblem` in `js/login.js`). The browser never sends the password, only a slow hash of it (PBKDF2-SHA-256, 200,000 rounds), which the database hashes again with bcrypt and a salt of its own. More than 10 tries at a username in 15 minutes have to wait.
- **Devices:** each logged-in device holds its own random key (in localStorage, `geolinn:sync`); the database keeps only the key's SHA-256. The 20 devices used last stay logged in. *Change password* logs all the others out, *Log out* only this one.
- **Shared computers:** logging in where someone has already played asks whether that progress is theirs. If it is, it is added to the login, with the username, groups, profile and this week's scores wherever the login has none (`bring_along`). If not, it is set aside (`geolinn:guest`) and comes back on logging out, which takes the login's progress off the browser.
- ***Delete my login*** deletes the login, its saved progress, the username, the public profile, this week's leaderboard scores and the places in friend groups. The progress in that browser stays there.
- **The database** (`supabase/schema.sql`, sections "Sync codes" and "Logins") keeps this in private tables with RLS on: `sync_progress`, `logins`, `login_keys` and `login_tries`. They are reached only through `load_progress`, `save_progress` (with a version number so two devices can't overwrite each other), `create_login`, `log_in`, `bring_along`, `change_password`, `log_out`, `delete_account` and `delete_progress`. At most 2,000 new saves an hour can be started.
- **Old sync codes:** devices linked with a 12-character code from before logins keep saving under it, and *I have an old sync code* under *Log in* links one more. Making a login on such a device turns the code into one of the login's keys, so the other devices stay linked until the password is changed.

## Address

The game is served by GitHub Pages from the `main` branch at **geolinn.com** (the `CNAME` file). The domain's DNS is at Namecheap: an ALIAS record for `@` and a CNAME record for `www`, both to `fansist.github.io`. The old address, `fansist.github.io/geolinn`, forwards to it. The address appears in `index.html` (link previews), in the three image makers (`SITE` in `js/post-image.js`, `js/share-image.js` and `js/share-video.js`) and in the database setting `site_url`, which the claim emails use; share links use whatever address the page is on. Progress is kept per address in the browser, so a new address starts empty until the player logs in.

## Rebuilding the data

The raw datasets are not stored in the repository. To rebuild `data/`:

1. Download the [geonamescache](https://pypi.org/project/geonamescache/) wheel and unzip it (it contains GeoNames `cities500.json` and friends).
2. Download the [world-countries](https://www.npmjs.com/package/world-countries) npm package (`countries.json`).
3. Download `cliopatria.geojson.zip` from [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria) and unzip it.
4. Download these GeoJSON files from [natural-earth-vector](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson): `ne_10m_rivers_lake_centerlines`, `ne_10m_rivers_europe`, `ne_10m_rivers_north_america`, `ne_10m_lakes`, `ne_10m_lakes_europe`, `ne_10m_lakes_north_america`, `ne_10m_geography_regions_polys`, `ne_10m_geography_regions_points`, `ne_10m_geography_regions_elevation_points`, `ne_10m_geography_marine_polys`, `ne_10m_populated_places`, `ne_10m_admin_0_countries`, `ne_50m_admin_0_countries`.
5. Run:

```sh
node tools/fetch-nature.mjs --out path/to/raw-nature     # Wikidata, about an hour; rerun to resume
node tools/fetch-towns.mjs --out path/to/raw-nature      # Wikidata, a few minutes; rerun to resume
node --max-old-space-size=4096 tools/build-data.mjs \
  --gnc path/to/geonamescache/data --wc path/to/countries.json --ne path/to/natural-earth-folder --nature path/to/raw-nature
node --max-old-space-size=4096 tools/build-gazetteer.mjs --gnc path/to/geonamescache/data --nature path/to/raw-nature \
  --borders path/to/natural-earth-folder/ne_10m_admin_0_countries.geojson   # the smaller places in data/more/
node --max-old-space-size=6000 tools/cliopatria.mjs --in path/to/cliopatria.geojson \
  --ne path/to/natural-earth-folder/ne_10m_admin_0_countries.geojson --out path/to/raw-history/cliopatria.json
node tools/fetch-history.mjs --out path/to/raw-history   # Wikidata, about 30 minutes; rerun to resume
node tools/fetch-events.mjs --out path/to/raw-history    # Wikidata, about 20 minutes; rerun to resume
node tools/fetch-rough-dates.mjs --out path/to/raw-history   # which dates are only a century or a decade
node tools/fetch-titles.mjs --raw path/to/raw-history    # the English articles' titles, accepted as names too; only asks for new ones
node tools/build-history.mjs --raw path/to/raw-history
node tools/build-events.mjs --raw path/to/raw-history
node tools/build-world.mjs --ne path/to/natural-earth-folder
python3 tools/build-empires.py --geo path/to/cliopatria.geojson   # needs shapely 2.1; then node tools/build-empire-names.mjs
node tools/build-prompts.mjs
node --max-old-space-size=6144 tools/build-onthisday.mjs --raw path/to/raw-history   # asks Wikidata for exact days; --recheck instead only re-asks anniversaries that no longer fit their question
node --max-old-space-size=8000 tools/build-pictures.mjs --raw path/to/raw-history     # asks Wikidata and Commons for images and licences
node tools/test-core.mjs
```

Years in the data are negative for BC and there is no year 0. Wikidata's query service does have one, so its BC years are moved by one (`yearOf` in `tools/wiki-helpers.mjs`), except for dates known only to a century or a decade, which `fetch-rough-dates.mjs` lists. A date known only to its century is stored as the middle of it plus a half (450.5) and shown as "~450". Well-known dates that Wikidata or Cliopatria has wrong or vague are set in `tools/history-extras.mjs`; `test-core.mjs` pins the most famous ones.

To review the history prompts, run `node --max-old-space-size=4096 tools/audit.mjs history`. For the December 2026 audit, corrections were applied to the checked-in atlas snapshot so that unrelated changes from Wikidata did not affect released expeditions. The full history and event builders apply the same corrections. A second check by hand, also in December 2026, read every prompt's answers against UNESCO's list, constitutions and each battle's location; its fixes are in the same audit tables and `tools/build-data.mjs`. Prompts no daily has used yet can be retired (`RETIRE`) or kept from an arguable treasure (`NOT_GEM`) in `tools/build-prompts.mjs`. A prompt's `boost` raises answers players reach for more than their fame says (Norway as a Winter Olympics host); it only tunes the rarity estimate, so it may change on any prompt no daily has used.

The translation test report of December 2026 led to more fixes, applied to the snapshot the same way: modern countries for well-known former states (the Ottoman Empire under Turkey, not Greece), and military operations that were not fighting (plans, evacuations, covert and propaganda programmes) filed as events, not battles (`tools/apply-history-audit.mjs`).

World Heritage Sites were checked one by one against UNESCO's list as of July 2026 (`tools/world-heritage.mjs`, applied by `tools/apply-history-audit.mjs`). A site counts by its listing's name, the town it is in when the listing is that town's old centre, and the well-known parts of a joint listing. Words that only say what a place is ("Historic Centre of", "Castle") don't decide a match, and a typing slip has to be in the rest of the name. Sites UNESCO took off its list are recognised but don't count.

A place counts as ancient when Wikidata files it under archaeological sites or ancient cities, or when it was built before 500 AD and nobody lives there now. `tools/ancient-places.mjs` corrects that by hand: places it misses (Kyoto, Easter Island), medieval ones it includes, the country of those that have none, and the names people know them by today, so that "York" is Eboracum and "Istanbul" Byzantium.

A question about one kind of event takes the place alone: "Lisbon" on one about earthquakes is the 1755 Lisbon earthquake, "Cuba" on one about revolutions the Cuban Revolution (`ASKS` in `js/engine.js`). A year said along with the name has to be right, and tells two events of one name apart. Epidemics and disasters go by what people call them (`EVENT_AUDIT` in `tools/history-extras.mjs`, and `EVERYDAY_NAMES` in `tools/i18n/event-names.mjs` for the other languages).

An event question about a period ("a historical event of the 1800s") takes what began in it, or had at least half of its length in it: the Industrial Revolution (1760–1840) is of the 1700s and the 1800s. War questions ask when the war began. Events whose category on Wikidata is one of a kind (the Revolutions of 1848, the Berlin Conference, a constitution, a church council) are listed by hand in `tools/famous-events.mjs`, with their everyday names.

Wikidata calls far too many people composers, painters or philosophers, so a role counts only when it is borne out by the person's one-line description, in English or in at least two (and half) of six other languages (`tools/people-roles.mjs`; those only the others mention are listed as minor). Famous exceptions are in `EXTRA_PEOPLE` and `KNOWN_EXPLORERS` in `tools/history-extras.mjs`. About 250 very famous people who answer no question (Freud, Shakespeare, Michael Jackson) are in `KNOWN_PEOPLE` there, only so that a wrong guess is described as the person meant. Nationality questions read the description too, with `NATIONALITY` in `tools/history-lists.mjs` for the well known whose line leaves it out.

Battles include sieges, sacks, raids, landings and offensives, which Wikidata files apart from battles (`EVENT_GROUPS` in `tools/event-lists.mjs`; those only found there need a date, so that hostage sieges and police raids stay out). Players needn't know what a fight is officially called: "Battle of Rome" counts as the Sack of Rome and "Vienna Siege" as the Battle of Vienna, as long as the place, and any year or number given, fit an answer to the question (`battlePlace` in `js/text.js`). The place counts without its landform too: "Falaise" for the Falaise Pocket, "Vimy" for Vimy Ridge. Where Wikidata doesn't say which war a battle belonged to, `EVENT_WARS` in `tools/history-extras.mjs` does.

Moments that Wikidata doesn't file as events are written by hand in `tools/famous-events.mjs`: inventions and discoveries (the wheel, the telephone, penicillin), periods, births and deaths, every Olympics and World Cup by its everyday names ("Berlin Olympics", "1966 World Cup"), and killings whose only article is the victim's (`KILLED`), described by who died and when. Their names in the other languages are in `tools/i18n/event-names.mjs`, because the article there is about something bigger (*the wheel*, not *the invention of the wheel*). However a guess words it, "telephone invention" and "building the pyramids" are the same moments (`HAPPENED` in `js/text.js`), but a word that says only what kind of moment it was ("discovery", "death") is no answer. Atrocities, massacres and politics after about 2010 are left out on purpose (`EXCLUDED_FAMOUS` in `tools/event-lists.mjs`), and the game says so.

Wars (`tools/war-places.mjs`): Wikidata has no country for some 680 of them and files others as uprisings, revolutions or campaigns. The Cuban Revolution is a war here; the Suez Crisis stays a battle for the questions about battles and counts as a war as well (its tag `ownwar`). A war that only led to a country's independence is tagged `independence-`: accepted, but scored as rarely named.

Former states that Wikidata files as a region, a people or a province, or under the name of a country of today (Sogdia, the Picts, East Pakistan, the Republic of China), are listed by hand in `tools/famous-states.mjs`, with their everyday names, years and countries. "A country that no longer exists" never takes a country of today, in any language: "Poland" or "Венгрия" is wrong there. A question about the Middle Ages or antiquity reads the same name as the kingdom of then (`OLD_STATES` in `js/engine.js`), and also takes the few kingdoms of the Middle Ages that are still there, such as Denmark and Japan (`STILL_THERE` in `tools/build-prompts.mjs`), scored like a former state as well known. In the other languages a well-known former state keeps all its usual names ("Allemagne de l'Est", "Советский Союз"); what Wikidata lacks is in `tools/i18n/state-names.mjs`. A direction is never a slip: "East Germany" can't be read as West Germany, however close the two words are in a language.

Shipwrecks (`tools/shipwrecks.mjs`, about 1,290 ships lost before 1950) carry the year the ship was lost, from Wikidata checked against the fate given in each ship's Wikipedia article; the class downloads only had a date for 46. A wreck by a bare name that could be anything ("Dresden", "Arizona") counts on the shipwreck question only. Ships few would name as a wreck are tagged `ship`: they answer no other question and are scored as rarely named.

How often an answer is expected comes from how widely it is written about, which misjudges some names. The corrections are lists: `SITE_FAME` in `tools/history-extras.mjs` (an old town's listing counts as the town, Chichen Itza as the ruins rather than the village), `KNOWN_OFFICES` there (a chancellor is known as chancellor even when the description only says "German stateswoman"), and `OLYMPIC_LIKELY`, `FORMER_CAPITAL_KNOWN` and `worldWarsBoost` in `tools/history-lists.mjs`, which become a question's `boost`. Boosts, like the 60% cap on one answer, are left alone for the dailies being played.

Geolinn doesn't list Palestine as a country: its towns, sites and events count as Israel's, and its outline is part of Israel's on the map. `tools/fold-countries.mjs` does this; every builder calls it, and `node tools/fold-countries.mjs` applies it to the checked-in data. Running it again changes nothing.

The daily rotation is replayed from day 1, so changing a category's prompts would change past expeditions. `build-prompts.mjs` therefore freezes every category already in `data/prompts.json`: their prompts stay as they are (only answer counts are refreshed) and new ones are held back. The one way in for new prompts is a new family with a start day (`since`): it joins the daily rotation on that day, so earlier expeditions are unchanged; the battles, wars and events joined on day 4. `--unfreeze` rebuilds everything. Treasures are picked from the estimate alone, so they don't shift as people play.

## Languages

The game's menus, messages and questions are in English, Spanish, Portuguese, French,
German, Indonesian, Russian, Greek, Hindi and Hebrew (right to left). It picks the
language of the browser the first time and remembers the player's choice from the globe
button. Players can type answers in their own language or in English (*Alemania*,
*Германия* or *Germany*), and every answer is shown under its name in their language,
with a short description built from translated parts (*город · Франция*,
*композитор · 1770–1827*). Answers are still stored and counted under their English
names, so players of every language add to the same counts and leaderboards. Questions
about spelling ask about the English name in every language, and are judged on it
whatever the player types. The fact under each answer comes from the player's own
Wikipedia: the right article is found on the English one, then the same article is
fetched in their language through Wikidata, and no fact is shown if it has none.

Every English text the game shows is a row in `tools/i18n/*.mjs`, with one column per
language in the order `en, es, pt, fr, de, id, ru, el, hi, he`. Texts with numbers or names
in them use `{name}` placeholders, and sentences that contain links or bold words use
`{1}`, `{2}` for those parts. A row whose English has a count ("#N players?") can end with
`{ one: [...] }`, the wording for exactly 1 in each language ("1 jugador", not "1 jugadores").
After changing a table, run:

```sh
node tools/build-lang.mjs    # checks every row and rewrites lang/*.json
```

It stops with an error if a translation is missing or drops a placeholder.

Questions aren't listed one by one. `tools/i18n/prompts/grammar.mjs` builds each one from
parts, and `node tools/build-lang.mjs` writes every question and its hint to
`lang/<code>-prompts.json`:

- `verbs.mjs`: "Name …" and "Tap …".
- `heads.mjs`: what to name ("a city", "a battle fought"), with the grammatical gender
  where German and Russian need it.
- `places.mjs`: countries, continents, regions and US states, one line each; rules per
  language derive the "in", "from" and "with" forms (`dans le`, `в штате`, `στην`).
- `mods.mjs`: conditions such as "starting with {L}", "with red on its flag" or "in the 1800s".
- `phrases.mjs`: whole phrases that don't split into those parts ("a US president").
- `hints.mjs`: the small line under each question.

A new question that the parts can't build makes the build stop and name it; add its
missing part or a whole phrase. The build also adds each On this day event's name in every
language, from `lang/<code>-names-events.json`, so the home card shows it without loading
every event.

To add a language, add a column to every table (the question parts and
`tools/i18n/answers.mjs` included), a `tools/i18n/help/<code>.html` page, the code and
name to `LANGS` in `js/i18n.js`, and its font (if it needs one) to `FONTS` there. For its
answer names, add the code to `LANGS` in `tools/fetch-names.mjs` and `tools/build-names.mjs`
(and its script to `SCRIPT` there if it isn't written in Latin letters), its generic words
to `LOCAL_GENERIC` in `js/text.js`, and, for a new script, its letters to `normalize()`
there.

The answers' names come from Wikidata. `tools/fetch-names.mjs` finds the Wikidata item
of every answer (by the IDs in Natural Earth and GeoNames, by label for people, former
countries, sites and lesser nature, and by the IDs `tools/build-events.mjs` keeps for
events), then downloads each item's names and Wikipedia article titles in every language;
every answer it gets is kept in its cache folder, so a second run asks only for what's new.
`tools/build-names.mjs` then picks the names to use: one shown name per answer (left out
where it's written like the English one; for countries, the usual short name from the
Unicode CLDR, in Brazilian Portuguese for `pt`; for people, their article's title), and
a few other names it can be typed as, among them the article title, which must be in the
language's own script and, for cities, people and events, share a word with the main
name (Wikidata's other names include nicknames and vandalism). Each file records how many
rows of each data file it was built for and a fingerprint of their English names; the
game ignores a file that no longer fits, and `tools/test-core.mjs` fails on one. After
rebuilding `data/`, run:

```sh
node --max-old-space-size=4096 tools/fetch-names.mjs --raw path/to/raw-history \
  --ne path/to/natural-earth-folder --gnc path/to/geonamescache/data --out path/to/names-cache
node --max-old-space-size=4096 tools/build-names.mjs --names path/to/names-cache
```

Each language also has its own generic words (*río*, *река*, *נהר*) that may be left out
when typing, in `LOCAL_GENERIC` in `js/text.js`, with the words for battles, wars and
rulers' titles (*Batalha das*, *की लड़ाई*, *Emperador*) in `LOCAL_HISTORY`. A city or
natural feature with no name of its own in a language takes the name of its best-known
namesake when that is just as short (Burlington, Vermont as Burlington, North Carolina).
The kinds of answer and roles of
people used in descriptions are in `tools/i18n/answers.mjs`.

Open the game with `?i18n-collect` and call `__i18nMissing()` in the browser console
to list any text on the screens you have visited that has no translation yet.

## Data and credits

- [GeoNames](https://www.geonames.org/) city data, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Natural Earth](https://www.naturalearthdata.com/) physical and cultural data, public domain.
- [mledoze/countries](https://github.com/mledoze/countries) country data, and Nauru's outline, licensed [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- Vatican City's outline: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licensed [ODbL](https://opendatacommons.org/licenses/odbl/1-0/), from the npm package `@geo-maps/countries-land-10m`.
- [Wikidata](https://www.wikidata.org/) history data (people, former countries, ancient and heritage sites, former capitals, battles, wars and other events) and the answers' names in other languages, [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- [flag-icons](https://github.com/lipis/flag-icons) by Panayiotis Lipiridis, licensed [MIT](https://opensource.org/license/mit) (`img/flags/LICENSE`); its 4×3 flags are shown in picture questions. `tools/flag-colours.mjs` draws each flag and records which colours cover at least 3% of it (in `tools/flag-colours.json`); it needs the flag-icons package and `@resvg/resvg-js`, which aren't part of the game. A few flags are corrected by hand in `tools/build-prompts.mjs` (`FLAG_FIXES`), where a big star or a misread shade fools the measurement.
- [World Bank](https://data.worldbank.org/) population for Colombia, DR Congo, Djibouti, Egypt and Vietnam (2024, rounded), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), where GeoNames lags behind. Cities that have passed a million people since GeoNames counted them have their latest census or official estimate (`CITY_POPS` in `tools/build-data.mjs`).
- [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria) by the Seshat Global History Databank, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes made: its state borders are reduced to each state's first and last year on its maps and the countries of today under them; these give dates and places to former states Wikidata has none for, and add about 140 states Wikidata's lists miss (the Hittites, the Etruscans, the Olmecs). Where Wikidata has a date it is kept, because Cliopatria ends a state when it stops being independent on its maps (Scotland in 1608, Prussia in 1863). The outlines and year maps in `data/empires/` are also made from it: 340 states and the whole world in 47 years, from 2300 BC to 1980. Changes made: the borders are simplified, cut to the game's coastline and joined so that neighbours share one line; some borders are corrected and gaps filled in, partly from [OpenHistoricalMap](https://www.openhistoricalmap.org/) (public domain, CC0).
- Facts after each answer are from [Wikipedia](https://www.wikipedia.org/) in the player's language, licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), shown with a link to the article they come from. Only the article's opening sentences are shown, with long bracketed asides (pronunciations, other names) taken out.
- Fonts: [Fraunces](https://fonts.google.com/specimen/Fraunces) and [DM Sans](https://fonts.google.com/specimen/DM+Sans) via Google Fonts, and for Russian, Greek, Hindi and Hebrew the [Noto](https://fonts.google.com/noto) families, all licensed [OFL](https://openfontlicense.org/).

Small places, very new names and disputed areas may be missing or simplified. Until many people have played a prompt, its rarity scores are mostly estimates.
