// Former colonies besides the countries tagged in COUNTRY_TAGS (history-lists.mjs).
//
// COLONY_TITLES join the atlas's former states by their Wikipedia titles
// (EXTRA_STATES in history-extras.mjs). COLONIES says which other things in the
// atlas were whose colony: a US state, a region, an island, a colony that has
// gone, or a country few would think of. tools/build-prompts.mjs gives them to
// the questions about former colonies as answers that count too (`also` in
// data/prompts.json), weighed as the rarer answers they are.

export const COLONY_TITLES = [
  // British
  'Thirteen Colonies', 'Colony of Virginia', 'Massachusetts Bay Colony', 'Plymouth Colony', 'Roanoke Colony', 'Dominion of New England', 'East Florida', 'West Florida',
  'Province of Quebec (1763–1791)', 'Upper Canada', 'Lower Canada', 'Province of Canada', 'Newfoundland Colony', "Rupert's Land",
  'Colony of British Columbia (1866–1871)', 'Colony of Vancouver Island', 'Colony of New South Wales', "Van Diemen's Land", 'Colony of Tasmania', 'Colony of Victoria', 'Colony of Queensland', 'Swan River Colony',
  'Colony of New Zealand', 'Colony of Fiji', 'British Solomon Islands', 'Colony of Jamaica', 'British Honduras', 'British Guiana', 'British Leeward Islands', 'British Windward Islands', 'West Indies Federation',
  'British Ceylon', 'British rule in Burma', 'Straits Settlements', 'Colony of Singapore', 'Malayan Union', 'Crown Colony of Sarawak', 'British Hong Kong', 'British Cyprus', 'Aden Protectorate',
  'Crown Colony of Malta', 'United States of the Ionian Islands',
  'Gold Coast (British colony)', 'Colonial Nigeria', 'Sierra Leone Colony and Protectorate', 'Gambia Colony and Protectorate', 'Kenya Colony', 'Tanganyika Territory',
  'Nyasaland', 'Northern Rhodesia', 'Southern Rhodesia', 'Basutoland', 'Bechuanaland Protectorate', 'Transvaal Colony', 'Sultanate of Egypt', 'Gilbert and Ellice Islands',
  // French
  'Acadia', 'Louisiana (New France)', 'French Cochinchina', 'Tonkin (French protectorate)', 'Annam (French protectorate)', 'Mandate for Syria and the Lebanon', 'Greater Lebanon',
  'French Cameroon', 'French Somaliland', 'Ubangi-Shari', 'French Sudan', 'French Upper Volta', 'French Dahomey', 'French Guinea', 'French Congo', 'French Madagascar',
  'French protectorate in Morocco', 'French protectorate of Tunisia',
  // Spanish
  'Spanish Florida', 'Louisiana (New Spain)', 'Alta California', 'The Californias', 'Viceroyalty of New Granada', 'Viceroyalty of Peru', 'Viceroyalty of the Río de la Plata',
  'Captaincy General of Guatemala', 'Captaincy General of Venezuela', 'Captaincy General of Chile', 'Captaincy General of Santo Domingo', 'Captaincy General of Cuba',
  'Captaincy General of the Philippines', 'Captaincy General of Puerto Rico', 'Spanish East Indies', 'Spanish West Indies', 'Colony of Santiago', 'Spanish protectorate in Morocco', 'Spanish Guinea',
  // Portuguese
  'Portuguese India', 'Portuguese Malacca', 'Portuguese Timor', 'Portuguese Macau', 'Colonial Brazil', 'Portuguese Guinea', 'Portuguese Mozambique', 'Portuguese Angola', 'Portuguese Cape Verde', 'Portuguese Gold Coast',
];

/** By power and continent: kind -> names, as the atlas has them. */
export const COLONIES = {
  british: {
    NA: {
      state: "Virginia|Massachusetts|New York|Pennsylvania|Maryland|Connecticut|Rhode Island|New Jersey|New Hampshire|Delaware|North Carolina|South Carolina|Georgia|Maine|Vermont|Florida",
      region: 'Quebec|Ontario|New Brunswick|Nova Scotia|British Columbia|Newfoundland and Labrador|Labrador|New England|West Indies',
      island: 'Newfoundland|Prince Edward Island|Vancouver Island|Cape Breton Island|Trinidad|Tobago',
      pastcountry: "Thirteen Colonies|Colony of Virginia|Massachusetts Bay Colony|Plymouth Colony|Roanoke Colony|Dominion of New England|East Florida|West Florida|Province of Quebec|Upper Canada|Lower Canada|Province of Canada|Newfoundland Colony|Dominion of Newfoundland|Rupert's Land|British Honduras|British Leeward Islands|British Windward Islands|West Indies Federation|Colony of British Columbia|Colony of Vancouver Island|Colony of Jamaica",
    },
    SA: { pastcountry: 'British Guiana' },
    AS: {
      // Protected states, whose foreign affairs Britain ran.
      country: 'Oman|Bhutan|Afghanistan',
      region: 'Sabah|Sarawak|Malacca|Bengal',
      island: 'Penang',
      pastcountry: 'British Raj|Company rule in India|British Ceylon|British rule in Myanmar|Straits Settlements|British Malaya|Federated Malay States|Malayan Union|Federation of Malaya|British North Borneo|Raj of Sarawak|British Bencoolen|British Hong Kong|Mandatory Iraq|Emirate of Transjordan|Aden Protectorate|Colony of Aden|South Yemen|Trucial States|Muscat and Oman|Kingdom of Sikkim|Colony of Singapore|Crown Colony of Sarawak',
    },
    AF: {
      country: 'Cameroon',
      island: 'Zanzibar',
      pastcountry: 'Cape Colony|Colony of Natal|Transvaal Colony|Orange River Colony|Union of South Africa|Bechuanaland Protectorate|Federation of Rhodesia and Nyasaland|East Africa Protectorate|Kenya Colony|Tanganyika Territory|Tanganyika|Sultanate of Zanzibar|Buganda|British Somaliland|Anglo-Egyptian Sudan|Sultanate of Egypt|Khedivate of Egypt|Gold Coast Colony|British Togoland|British Cameroons|Colonial Nigeria|Sierra Leone Colony and Protectorate|Gambia Colony and Protectorate',
    },
    OC: {
      territory: 'Norfolk Island|Cocos (Keeling) Islands|Christmas Island|Cook Islands|Niue|Tokelau',
      region: 'New South Wales|Queensland|Victoria|South Australia|Western Australia',
      island: 'Tasmania|Gilbert Islands',
      pastcountry: "Colony of New South Wales|Van Diemen's Land|Colony of Tasmania|Colony of Victoria|Colony of Queensland|Swan River Colony|Colony of New Zealand|Colony of Fiji|British Solomon Islands|Gilbert and Ellice Islands|New Hebrides",
    },
    EU: { island: 'Heligoland|Ionian Islands|Corfu|Menorca', pastcountry: 'Crown Colony of Malta|British Cyprus|United States of the Ionian Islands' },
  },
  french: {
    NA: {
      country: 'Canada|Dominica|Grenada|Saint Lucia|Saint Vincent and the Grenadines|Saint Kitts and Nevis',
      // Upper and Lower Louisiana and the Illinois Country.
      state: 'Louisiana|Arkansas|Missouri|Illinois|Mississippi|Alabama|Michigan|Indiana|Wisconsin',
      region: 'Quebec|New Brunswick|Nova Scotia',
      island: 'Hispaniola|Tobago|Newfoundland|Cape Breton Island|Prince Edward Island',
      pastcountry: 'New France|French Louisiana|Acadia|Saint-Domingue',
    },
    AS: {
      region: 'Puducherry',
      pastcountry: 'French Indochina|French Cochinchina|French Annam|French Tonkin|French Protectorate of Laos|French India|French Mandate for Syria and the Lebanon|French mandate of Lebanon|Syrian Republic under French mandate|Alawite State|Jabal Druze|State of Aleppo|State of Damascus',
    },
    AF: { pastcountry: 'French West Africa|French Equatorial Africa|French Algeria|French protectorate in Morocco|French protectorate of Tunisia|French Sudan|French Upper Volta|French Dahomey|French Guinea|French Togoland|French Cameroons|French Congo|Ubangi-Shari|French Somaliland|French Madagascar' },
    OC: { pastcountry: 'New Hebrides' },
    SA: { territory: 'Falkland Islands' },
  },
  spanish: {
    NA: {
      country: 'Haiti',
      territory: 'Curaçao|Aruba',
      state: 'Florida|California|Texas|New Mexico|Arizona|Nevada|Utah|Colorado|Louisiana',
      island: 'Hispaniola|Trinidad',
      pastcountry: 'New Spain|Spanish Florida|East Florida|West Florida|Spanish Louisiana|Alta California|The Californias|Captaincy General of Guatemala|Captaincy General of Santo Domingo|Captaincy General of Cuba|Captaincy General of Puerto Rico|Spanish West Indies|Spanish Jamaica',
    },
    SA: { territory: 'Falkland Islands', pastcountry: 'Viceroyalty of Peru|Viceroyalty of New Granada|Viceroyalty of the Río de la Plata|Captaincy General of Venezuela|Captaincy General of Chile' },
    AS: { pastcountry: 'Captaincy General of the Philippines|Spanish East Indies' },
    OC: { country: 'Palau|Micronesia|Marshall Islands', territory: 'Northern Mariana Islands', island: 'Mariana Islands|Caroline Islands' },
    AF: { territory: 'Western Sahara', island: 'Bioko|Annobón Island', pastcountry: 'Spanish Guinea|Spanish Sahara|Spanish protectorate in Morocco' },
  },
  portuguese: {
    AF: { country: 'Equatorial Guinea|Ghana', island: 'Zanzibar|Bioko|Annobón Island', pastcountry: 'Portuguese Guinea|Portuguese Mozambique|Portuguese Angola|Portuguese Cape Verde|Portuguese Gold Coast' },
    AS: { country: 'India|Sri Lanka|Oman|Bahrain', region: 'Goa|Daman and Diu|Malacca', island: 'Hormuz Island', pastcountry: 'Portuguese India|Portuguese Ceylon|Portuguese Malacca|Portuguese Timor|Portuguese Macau' },
    SA: { pastcountry: 'Colonial Brazil' },
  },
};

/**
 * The "kind|name" of every such answer to a question about `power`'s colonies,
 * on one continent if given.
 */
export function coloniesOf(power, continent = null) {
  const out = [];
  for (const [ct, kinds] of Object.entries(COLONIES[power] || {})) {
    if (continent && ct !== continent) continue;
    for (const [kind, names] of Object.entries(kinds)) for (const name of names.split('|')) out.push([kind, name]);
  }
  return out;
}
