// Hand-curated facts about the 50 US states, used by build-data.mjs.
// Columns: code | name | capital | fame (1-100) | census region | neighbours | flags | aliases
// Neighbours include land borders, the Four Corners point (AZ-CO, NM-UT) and
// the Great Lakes / Block Island Sound water borders (MI-IL, MI-MN, NY-RI).
// Flags: P Pacific coast, A Atlantic coast, G Gulf of Mexico coast, L Great Lakes,
//        M Mississippi River, C Canada border (land or water), X Mexico border,
//        O original 13 colonies, N New England.
const TABLE = `
AL|Alabama|Montgomery|52|South|FL GA MS TN|G|
AK|Alaska|Juneau|78|West||PC|
AZ|Arizona|Phoenix|68|West|CA CO NV NM UT|X|
AR|Arkansas|Little Rock|45|South|LA MS MO OK TN TX|M|
CA|California|Sacramento|100|West|AZ NV OR|PX|Cali
CO|Colorado|Denver|68|West|AZ KS NE NM OK UT WY||
CT|Connecticut|Hartford|48|Northeast|MA NY RI|AON|
DE|Delaware|Dover|36|South|MD NJ PA|AO|
FL|Florida|Tallahassee|95|South|AL GA|AG|
GA|Georgia|Atlanta|66|South|AL FL NC SC TN|AO|
HI|Hawaii|Honolulu|80|West||P|Hawai'i
ID|Idaho|Boise|42|West|MT NV OR UT WA WY|C|
IL|Illinois|Springfield|68|Midwest|IN IA KY MO WI MI|LM|
IN|Indiana|Indianapolis|48|Midwest|IL KY MI OH|L|
IA|Iowa|Des Moines|46|Midwest|IL MN MO NE SD WI|M|
KS|Kansas|Topeka|48|Midwest|CO MO NE OK||
KY|Kentucky|Frankfort|52|South|IL IN MO OH TN VA WV|M|
LA|Louisiana|Baton Rouge|62|South|AR MS TX|GM|
ME|Maine|Augusta|52|Northeast|NH|ACN|
MD|Maryland|Annapolis|50|South|DE PA VA WV|AO|
MA|Massachusetts|Boston|70|Northeast|CT NH NY RI VT|AON|
MI|Michigan|Lansing|66|Midwest|IN OH WI IL MN|LC|
MN|Minnesota|Saint Paul|56|Midwest|IA ND SD WI MI|LMC|
MS|Mississippi|Jackson|52|South|AL AR LA TN|GM|
MO|Missouri|Jefferson City|50|Midwest|AR IL IA KS KY NE OK TN|M|
MT|Montana|Helena|46|West|ID ND SD WY|C|
NE|Nebraska|Lincoln|42|Midwest|CO IA KS MO SD WY||
NV|Nevada|Carson City|66|West|AZ CA ID OR UT||
NH|New Hampshire|Concord|40|Northeast|ME MA VT|ACON|
NJ|New Jersey|Trenton|62|Northeast|DE NY PA|AO|Jersey
NM|New Mexico|Santa Fe|48|West|AZ CO OK TX UT|X|
NY|New York|Albany|95|Northeast|CT MA NJ PA VT RI|ALCO|New York State
NC|North Carolina|Raleigh|58|South|GA SC TN VA|AO|
ND|North Dakota|Bismarck|38|Midwest|MN MT SD|C|
OH|Ohio|Columbus|62|Midwest|IN KY MI PA WV|LC|
OK|Oklahoma|Oklahoma City|48|South|AR CO KS MO NM TX||
OR|Oregon|Salem|58|West|CA ID NV WA|P|
PA|Pennsylvania|Harrisburg|64|Northeast|DE MD NJ NY OH WV|LCO|
RI|Rhode Island|Providence|38|Northeast|CT MA NY|AON|
SC|South Carolina|Columbia|50|South|GA NC|AO|
SD|South Dakota|Pierre|38|Midwest|IA MN MT NE ND WY||
TN|Tennessee|Nashville|58|South|AL AR GA KY MS MO NC VA|M|
TX|Texas|Austin|98|South|AR LA NM OK|GX|
UT|Utah|Salt Lake City|55|West|AZ CO ID NV WY NM||
VT|Vermont|Montpelier|45|Northeast|MA NH NY|CN|
VA|Virginia|Richmond|58|South|KY MD NC TN WV|AO|
WA|Washington|Olympia|75|West|ID OR|PC|Washington State
WV|West Virginia|Charleston|40|South|KY MD OH PA VA||
WI|Wisconsin|Madison|50|Midwest|IL IA MI MN|LM|
WY|Wyoming|Cheyenne|42|West|CO ID MT NE SD UT||
`;

export function usStates() {
  const rows = TABLE.trim().split('\n').map((line) => {
    const [code, name, capital, fame, region, borders, flags, aliases] = line.split('|');
    return {
      code,
      name,
      capital,
      fame: Number(fame),
      region,
      borders: borders ? borders.split(' ') : [],
      flags: flags || '',
      aliases: aliases ? aliases.split(';') : [],
    };
  });
  // Sanity check: borders must be symmetric.
  const byCode = new Map(rows.map((r) => [r.code, r]));
  for (const r of rows) {
    for (const b of r.borders) {
      if (!byCode.get(b)?.borders.includes(r.code)) throw new Error(`Asymmetric border ${r.code}-${b}`);
    }
  }
  if (rows.length !== 50) throw new Error(`Expected 50 states, got ${rows.length}`);
  return rows;
}
