// How far a person's descriptions on Wikidata bear out the roles in its long
// occupation lists, where Goethe is a painter and Leonardo a composer. Shared by
// tools/fetch-history.mjs and tools/build-history.mjs.

// In the one-line English description.
const OCCUPATION_TEXT = {
  explorer: /explor|navigat|voyag|conquistador|astronaut|cosmonaut|mountaineer|climber|travell?er|circumnavig|seafar|sailor|admiral|polar|aviat|missionary|sea captain|privateer|pirate|cartograph|adventurer|frontiersman|trapper/i,
  composer: /compos|music|songwriter|organist|pianist|violinist|cellist|conductor|kapellmeister|lutenist|harpsichord|cantor|opera/i,
  painter: /paint|artist|illustrat|draughts|drafts|printmaker|engraver|miniaturist|watercolo|portrait|muralist|fresco/i,
  philosopher: /philosoph|theolog|thinker|sage|logician|ethicist|metaphysic|scholastic|confucian|stoic/i,
  inventor: /invent|engineer|polymath|mechanic|industrialist|scientist|physicist|chemist|designer|innovator|entrepreneur|pioneer|aviat|manufacturer|mathematician|clockmaker|gunsmith|astronomer/i,
};

// Born since 1900: only when it names the occupation itself, and they are well
// known (Dalí the painter, not a singer who also paints).
const MODERN = 1900;
const MODERN_MIN_LINKS = 20;
const MODERN_TEXT = { composer: /\bcompos/i, painter: /\bpainter|\bartist\b/i, philosopher: /philosoph/i, inventor: /\binvent/i };
/** Whether the English line bears out a role. Offices and prizes always count. */
export function descSays(role, { desc, born, links }) {
  if (OCCUPATION_TEXT[role] && desc && !OCCUPATION_TEXT[role].test(desc)) return false;
  return !MODERN_TEXT[role] || born == null || born < MODERN || (links >= MODERN_MIN_LINKS && MODERN_TEXT[role].test(desc));
}

// The English line leaves a lot out: Magritte is a "surrealist", Machiavelli a
// "statesman, diplomat, and political theorist", Walter Raleigh a "statesman,
// soldier and writer". So the lines in six other languages are read too, for the
// plain word only.
export const LINE_LANGS = ['de', 'fr', 'es', 'it', 'pt', 'nl'];
const LINE_TEXT = {
  explorer: /entdecker|forschungsreisend|polarforscher|abenteurer|seefahrer|weltumsegler|konquistador|conquistador|explorat|explorador|navigat(?:eur|ore)|navega(?:nte|dor)|aventuri|aventurer|avventurier|esplorat|ontdekkingsreizig|poolreizig|poolonderzoek|avonturier|zeevaarder|descubridor|desbravador|bandeirante/i,
  composer: /komponist|composit|compositor|componist/i,
  painter: /\bmaler|kunstmaler|landschaftsmaler|\bpeintre|\bpintora?\b|pittore|pittrice|kunstschilder|\bschilder\b/i,
  philosopher: /philosoph|filosof|filósof|filosoof/i,
  inventor: /\berfinder|inventeur|inventrice|\binventora?\b|inventore|inventrice|uitvinder/i,
};
// Fewest languages a person has a Wikipedia article in for their other lines to
// be read. Every explorer in the game's data has 4.
const LINE_LINKS = { explorer: 4, painter: 20, philosopher: 20, inventor: 20, composer: 20 };
/** Whether the other lines could settle a role. Not for composers born since 1900: to Wikidata nearly every pop singer is one. */
export const linesCount = (role, { born, links }) => links >= LINE_LINKS[role] && (role !== 'composer' || born < MODERN);
/** Whether at least two of the other lines, and at least half of them, name the role. */
export function linesSay(role, lines, person) {
  if (!linesCount(role, person)) return false;
  const n = lines.filter((l) => LINE_TEXT[role].test(l)).length;
  return n >= 2 && n * 2 >= lines.length;
}

// The questions about nationality ("a painter from the Netherlands") read it
// from the description, so "painter from the Northern Netherlands" has to say
// Dutch painter.
const FROM = {
  'northern netherlands': 'Dutch', netherlands: 'Dutch', 'dutch republic': 'Dutch', 'southern netherlands': 'Flemish', belgium: 'Belgian',
  france: 'French', germany: 'German', italy: 'Italian', spain: 'Spanish', portugal: 'Portuguese', switzerland: 'Swiss', austria: 'Austrian',
  england: 'English', scotland: 'Scottish', wales: 'Welsh', 'united kingdom': 'British', 'great britain': 'British', ireland: 'Irish',
  'united states': 'American', 'united states of america': 'American', canada: 'Canadian', mexico: 'Mexican', brazil: 'Brazilian', argentina: 'Argentine',
  poland: 'Polish', hungary: 'Hungarian', 'czech republic': 'Czech', czechia: 'Czech', bohemia: 'Bohemian', russia: 'Russian', ukraine: 'Ukrainian',
  norway: 'Norwegian', sweden: 'Swedish', denmark: 'Danish', finland: 'Finnish', estonia: 'Estonian', latvia: 'Latvian', lithuania: 'Lithuanian',
  greece: 'Greek', turkey: 'Turkish', 'bosnia and herzegovina': 'Bosnian', japan: 'Japanese', china: 'Chinese', korea: 'Korean', india: 'Indian',
  indonesia: 'Indonesian', australia: 'Australian', 'new zealand': 'New Zealand',
};
const FROM_PLACE = new RegExp(`^(.+?),? from (?:the |present-day )?(${Object.keys(FROM).sort((a, b) => b.length - a.length).join('|')})(?=$|[ ,;(.])(.*)$`, 'i');
const NATIONAL = new RegExp(`\\b(${[...new Set(Object.values(FROM))].join('|')})\\b`, 'i');
// "Explorer and zoologist" loses its capital behind a nationality; "Pre-Raphaelite artist" and "Vedic sage" don't.
const COMMON_NOUN = /^(?:Explorer|Painter|Poet|Philosopher|Engraver|Engineer|Inventor|Garden|Organist|Composer|Conductor|Classical|Architectural|Textile|Travell?er|Jazz|Medieval|Modern|Designer|Illustrator|Musician|Physicist|Sculptor|Artist|Writer|Pianist|Painters|Navigator|Naval|Military|Politician|Mathematician|Astronomer|Chemist|Physician|Architect|Portrait|Landscape)\b/;
const uncapped = (s) => (COMMON_NOUN.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/** "painter from Japan (1716-1784)" as "Japanese painter (1716-1784)". */
export function withNationality(desc) {
  if (NATIONAL.test(desc)) return desc;
  const us = /^United States (.+)$/.exec(desc) || /^(.+) of the United States( \(.*)?$/.exec(desc);
  if (us) return `American ${uncapped(us[1])}${us[2] || ''}`;
  const m = FROM_PLACE.exec(desc);
  // Kings and princes of a place, and "professor of history of France", aren't painters from it.
  if (!m || /\b(king|queen|emperor|empress|prince|princess|duke|duchess|president|minister|history|regent|bishop|archbishop|apostle|saint|anthem|governor|founder|head|first)\b/i.test(m[1])) return desc;
  return `${FROM[m[2].toLowerCase()]} ${uncapped(m[1])}${m[3]}`;
}

/** A description with the nationality it leaves out: "Pre-Raphaelite artist" by an English one. */
export const asNational = (nation, desc) => `${nation} ${uncapped(desc)}`;
