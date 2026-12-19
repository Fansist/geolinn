// Hand-curated lists of today's countries (ISO 3166 alpha-3 codes, as in
// data/countries.json) for the country prompts that join on MORE_FROM.
// Kosovo is UNK, as in world-countries.
const codes = (s) => s.trim().split(/\s+/);

// ------------------------------------------------------------------ groups
// Member states as of December 2026, from each organisation's own list.
export const GROUPS = {
  // https://www.nato.int/cps/en/natohq/nato_countries.htm
  nato: codes('ALB BEL BGR CAN HRV CZE DNK EST FIN FRA DEU GRC HUN ISL ITA LVA LTU LUX MNE NLD MKD NOR POL PRT ROU SVK SVN ESP SWE TUR GBR USA'),
  // https://thecommonwealth.org/our-member-countries
  commonwealth: codes(`ATG AUS BHS BGD BRB BLZ BWA BRN CMR CAN CYP DMA SWZ FJI GAB GMB GHA GRD GUY IND JAM KEN KIR LSO MWI MYS MDV
    MLT MUS MOZ NAM NRU NZL NGA PAK PNG RWA KNA LCA VCT WSM SYC SLE SGP SLB ZAF LKA TZA TGO TON TTO TUV UGA GBR VUT ZMB`),
  // https://www.opec.org/opec_web/en/about_us/25.htm
  opec: codes('DZA COG GNQ GAB IRN IRQ KWT LBY NGA SAU ARE VEN'),
  // https://asean.org/member-states/ (Timor-Leste joined in October 2025)
  asean: codes('BRN KHM IDN LAO MYS MMR PHL SGP THA VNM TLS'),
  // https://www.lasportal.org (22 members, Syria included)
  arableague: codes('DZA BHR COM DJI EGY IRQ JOR KWT LBN LBY MRT MAR OMN PSE QAT SAU SOM SDN SYR TUN ARE YEM'),
  // https://www.g20.org (the 19 member countries; the EU and AU are not countries)
  g20: codes('ARG AUS BRA CAN CHN FRA DEU IND IDN ITA JPN KOR MEX RUS SAU ZAF TUR GBR USA'),
  g7: codes('CAN FRA DEU ITA JPN GBR USA'),
  // https://www.un.org/securitycouncil/content/current-members
  unscPermanent: codes('CHN FRA RUS GBR USA'),
  // https://home-affairs.ec.europa.eu/policies/schengen/schengen-area_en (29 countries)
  schengen: codes('AUT BEL BGR HRV CZE DNK EST FIN FRA DEU GRC HUN ISL ITA LVA LIE LTU LUX MLT NLD NOR POL PRT ROU SVK SVN ESP SWE CHE'),
  // https://www.gcc-sg.org
  gcc: codes('BHR KWT OMN QAT SAU ARE'),
};

// ------------------------------------------------------------- government
// Countries whose head of state is a monarch, December 2026.
// https://www.royal.uk/the-commonwealth-and-the-realms (the 15 realms)
export const REALMS = codes('GBR ATG AUS BHS BLZ CAN GRD JAM NZL PNG KNA LCA VCT SLB TUV');
export const MONARCHIES = [
  ...REALMS,
  ...codes('AND BEL DNK LIE LUX MCO NLD NOR ESP SWE VAT'),
  ...codes('BHR BTN BRN KHM JPN JOR KWT MYS OMN QAT SAU THA ARE'),
  ...codes('LSO MAR SWZ TON'),
];

// ------------------------------------------------------------- independence
// When a country became independent of a colonial power or a larger state
// (the date each country itself celebrates). Left out where the date is
// argued over (Vietnam 1945 or 1954, Laos 1949 or 1953, Malaysia 1957 or
// 1963) and states that formed by splitting from no one.
export const INDEPENDENCE = {
  '1940s': codes('LBN ISL PHL JOR SYR IND PAK LKA MMR ISR IDN PRK KOR'),
  '1950s': codes('LBY KHM LAO SDN MAR TUN GHA MYS GIN'), // Laos 1953, Malaya 1957
  '1960s': codes(`CMR SEN TGO MDG COD SOM BEN NER BFA CIV TCD CAF COG GAB MLI NGA MRT CYP SLE TZA KWT BDI RWA DZA JAM TTO UGA WSM
    KEN MWI ZMB MLT GMB MDV SGP BWA LSO GUY BRB MUS SWZ GNQ NRU`),
  '1970s': codes(`FJI TON BHR QAT ARE BGD BHS GRD GNB MOZ CPV STP AGO COM SUR PNG SYC DJI SLB TUV DMA LCA KIR VCT`),
  '1980s': codes('ZWE VUT BLZ ATG KNA BRN MHL FSM'),
  '1990s': codes('NAM EST LVA LTU UKR BLR MDA GEO ARM AZE KAZ KGZ TJK TKM UZB HRV SVN MKD BIH CZE SVK ERI PLW'),
  since2000: codes('TLS MNE UNK SSD'),
};

// ---------------------------------------------------------------- coasts
// Countries with a coast on each sea (mainland or islands), from the
// International Hydrographic Organization's limits of the seas.
export const COASTS = {
  mediterranean: codes('ESP FRA MCO ITA MLT SVN HRV BIH MNE ALB GRC TUR CYP SYR LBN ISR PSE EGY LBY TUN DZA MAR'),
  baltic: codes('SWE FIN RUS EST LVA LTU POL DEU DNK'),
  black: codes('TUR BGR ROU UKR RUS GEO'),
  caspian: codes('RUS KAZ TKM IRN AZE'),
  red: codes('EGY SDN ERI DJI SAU YEM ISR JOR'),
  persian: codes('IRN IRQ KWT SAU BHR QAT ARE OMN'),
  north: codes('GBR NOR DNK DEU NLD BEL FRA'),
  adriatic: codes('ITA SVN HRV BIH MNE ALB'),
  pacificAmericas: codes('CAN USA MEX GTM SLV HND NIC CRI PAN COL ECU PER CHL'),
  atlanticAfrica: codes('MAR MRT SEN GMB GNB GIN SLE LBR CIV GHA TGO BEN NGA CMR GNQ GAB COG COD AGO NAM ZAF CPV STP'),
};

// ------------------------------------------------- rivers and mountain ranges
// Countries each river flows through (its main stream) and each range crosses.
export const RIVERS = {
  Danube: codes('DEU AUT SVK HUN HRV SRB ROU BGR MDA UKR'),
  Rhine: codes('CHE LIE AUT DEU FRA NLD'),
  Mekong: codes('CHN MMR LAO THA KHM VNM'),
  Niger: codes('GIN MLI NER BEN NGA'),
  Zambezi: codes('ZMB AGO NAM BWA ZWE MOZ'),
};
// The Alps as the Alpine Convention defines them.
export const RANGES = {
  Alps: codes('AUT FRA DEU ITA LIE MCO SVN CHE'),
  Andes: codes('VEN COL ECU PER BOL CHL ARG'),
  Himalayas: codes('IND NPL BTN CHN PAK'),
  Carpathians: codes('CZE SVK POL HUN UKR ROU SRB'),
};

// ------------------------------------------------------------------ flags
// What is drawn on each flag, checked by eye against the flag-icons drawings
// (https://github.com/lipis/flag-icons, MIT) that tools/flag-colours.mjs
// measures for colours.
export const FLAG_SYMBOLS = {
  star: codes(`AUS AZE BIH BFA BDI CMR CPV CAF CHL CHN COM CUB COD DJI DMA DZA GHA GRD GNB HND ISR JOR UNK LBR LBY FSM MYS MRT MAR
    MOZ MMR NZL NRU PAN PNG PHL PRK SGP SLB SOM SSD STP SEN SUR SYR TLS TGO TUN TUR TUV USA UZB VEN VNM WSM ZWE TKM BRA PAK ETH
    GNQ TJK MHL KNA AGO`),
  crescent: codes('DZA AZE COM LBY MYS MDV MRT PAK SGP TUN TUR TKM UZB NPL BRN'),
  sun: codes('ARG URY PHL KAZ KGZ MWI NAM NPL RWA TWN KIR ATG MKD'),
  nordicCross: codes('DNK FIN ISL NOR SWE'),
  unionJack: codes('GBR AUS NZL TUV FJI'),
  cross: codes('DNK FIN ISL NOR SWE CHE GRC DOM GEO TON GBR AUS NZL TUV FJI MLT DMA JAM BDI SVK'),
  bird: codes('ALB MEX EGY ZMB UGA DMA KIR PNG MDA MNE SRB ECU KAZ ZWE GTM BOL'),
  animal: codes('ALB MEX EGY ZMB UGA DMA KIR PNG MDA MNE SRB ECU KAZ ZWE GTM BOL LKA BTN'),
  weapon: codes('MOZ AGO OMN SAU KEN SWZ LKA GTM HTI'),
  map: codes('CYP UNK'),
  triangle: codes('CZE PHL CUB BHS JOR SDN PSE GNQ TLS MOZ GUY BIH ZWE DJI ERI STP SSD VUT ZAF'),
  plant: codes('LBN CAN CYP ERI GNQ MEX BLZ HTI GRD'),
  // Three bands of colour, emblems on them included.
  verticalThree: codes('AFG AND BEL BRB CAN CMR CIV FRA GIN IRL ITA MLI MEX MDA MNG NGA PER ROU SEN TCD GTM VCT'),
  horizontalThree: codes(`ARM AUT AZE BGR BOL COL DEU EST GAB GHA HUN LTU LUX NLD RUS SLE YEM EGY IRQ SYR IND NER IRN HRV SRB SVN SVK
    ESP PRY SLV HND NIC ARG LBN MMR LBY TJK KHM LAO LVA MWI RWA ETH VEN ECU`),
};

// Second capitals, and capitals better known by another spelling.
export const MORE_CAPITALS = {
  BOL: ['La Paz'], LKA: ['Sri Jayawardenepura Kotte'], SWZ: ['Mbabane'], CIV: ['Abidjan'], SMR: ['San Marino'], BEN: ['Cotonou'], NLD: ['The Hague'],
  MNG: ['Ulaanbaatar'], GRD: ["Saint George's"], ATG: ["St. John's"], ISL: ['Reykjavík'],
};
