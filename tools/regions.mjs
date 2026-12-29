// Well-known regions: states and provinces, historical regions, parts of the
// world. No question asks for them; they are in the atlas so that a guess gets
// the right description ("Queensland" is a region in Australia, not a city in
// Canada), and because some were colonies (tools/colonies.mjs).
// Columns: name | other names (;) | ISO country codes (space) | fame 1-100, by
// how many Wikipedias cover it | latitude,longitude | Wikidata item, for its
// names in the other languages (tools/fetch-names.mjs).
const REGIONS = `
New South Wales|NSW|AU|73|-32,147|Q3224
Queensland||AU|73|-20,143|Q36074
Victoria||AU|68|-36.9,144.3|Q36687
South Australia||AU|68|-30,135|Q35715
Western Australia||AU|67|-26,121|Q3206
Northern Territory||AU|63|-20,133|Q3235
Australian Capital Territory|ACT|AU|58|-35.4,149|Q3258
Outback|the Outback|AU|34|-25,130|Q569073
Ontario||CA|75|50,-85|Q1904
Quebec|Québec|CA|75|52,-72|Q176
British Columbia|BC;B.C.|CA|75|54.5,-124.5|Q1973
Alberta||CA|74|54.5,-115|Q1951
Manitoba||CA|70|55,-97|Q1948
Saskatchewan||CA|68|55,-106|Q1989
New Brunswick||CA|66|46.6,-66|Q1965
Newfoundland and Labrador||CA|67|53,-60|Q2003
Labrador||CA|36|54,-62|Q380307
Yukon|Yukon Territory|CA|65|60.7,-135.1|Q2009
Northwest Territories||CA|63|67,-121|Q2007
Nunavut||CA|68|67.4,-90.9|Q2023
Nova Scotia||CA|69|45,-63|Q1952
Maritimes|Maritime Provinces|CA|31|46,-64|Q731613
Goa||IN|69|15.4,74|Q1171
Kerala||IN|70|10,76.3|Q1186
Punjab||IN PK|50|31,74|Q169132
Rajasthan||IN|66|26.6,73.8|Q1437
Gujarat||IN|69|23.2,71.8|Q1061
Maharashtra||IN|70|19.8,75.7|Q1191
Tamil Nadu||IN|70|11,79|Q1445
Karnataka||IN|68|15,76|Q1185
Bengal||IN BD|53|24,88.7|Q80338
West Bengal||IN|69|23,87|Q1356
Bihar||IN|66|25.4,85.1|Q1165
Uttar Pradesh||IN|67|26.9,80.9|Q1498
Madhya Pradesh||IN|66|23,78.7|Q1188
Andhra Pradesh||IN|67|16.9,80.9|Q1159
Telangana||IN|61|17.9,79.3|Q677037
Odisha|Orissa|IN|67|20.2,83.5|Q22048
Assam||IN|68|26,93|Q1164
Sikkim||IN|65|27.6,88.5|Q1505
Nagaland||IN|61|26.2,94.7|Q1599
Manipur||IN|63|24.8,93.9|Q1193
Mizoram||IN|60|23.4,92.8|Q1502
Tripura||IN|62|23.8,91.3|Q1363
Meghalaya||IN|59|25.6,91.9|Q1195
Arunachal Pradesh||IN|66|27.1,93.4|Q1162
Himachal Pradesh||IN|64|31.1,77.2|Q1177
Uttarakhand||IN|63|30.5,79|Q1499
Jharkhand||IN|62|23,85|Q1184
Chhattisgarh||IN|63|21.7,81.9|Q1168
Haryana||IN|64|29.2,76.3|Q1174
Kashmir||IN PK CN|59|34.5,76|Q43100
Ladakh||IN|52|34.2,77.6|Q200667
Daman and Diu|Daman;Diu|IN|50|20.4,72.9|Q66710
Puducherry|Pondicherry|IN|54|11.9,79.8|Q66743
Sindh|Sind|PK|57|24.9,67.1|Q37211
Balochistan|Baluchistan|PK IR AF|48|28.9,64.4|Q181103
Khyber Pakhtunkhwa|North-West Frontier Province|PK|48|34.3,72.2|Q183314
Cornwall||GB|62|50.3,-4.9|Q23148
Yorkshire||GB|58|54,-1.1|Q163
Cumbria||GB|48|54.5,-3.2|Q23066
Kent||GB|53|51.2,0.7|Q23298
Essex||GB|50|51.8,0.6|Q23240
Sussex||GB|38|50.9,-0.1|Q23346
Devon||GB|52|50.7,-3.8|Q23156
Dorset||GB|49|50.8,-2.3|Q23159
Somerset||GB|50|51.3,-3|Q23157
Norfolk||GB|48|52.7,1|Q23109
Suffolk||GB|48|52.2,1|Q23111
Lancashire||GB|48|53.8,-2.6|Q23077
East Anglia||GB|31|52.5,1|Q580631
Midlands|the Midlands|GB|33|52.7,-1.5|Q850235
Scottish Highlands|Highlands|GB|43|57.1,-4.7|Q106652
Ulster||IE GB|49|54.7,-6.7|Q93195
Leinster||IE|45|53.3,-6.3|Q159736
Munster||IE|45|52.3,-9|Q131438
Connacht|Connaught|IE|44|53.8,-9|Q164421
Catalonia|Catalunya|ES|75|41.9,1.6|Q5705
Andalusia|Andalucía|ES|75|37.4,-6|Q5783
Basque Country||ES FR|53|42.9,-1.9|Q47588
Galicia||ES|72|42.8,-7.9|Q3908
Aragon||ES|68|41,-1|Q4040
Navarre|Navarra|ES|61|42.8,-1.6|Q4018
Asturias||ES|65|43.4,-5.8|Q3934
Cantabria||ES|61|43.3,-4|Q3946
Extremadura||ES|61|39.2,-6.1|Q5777
La Mancha|Castilla-La Mancha|ES|31|39.4,-3|Q844209
La Rioja||ES|58|42.3,-2.5|Q5727
Algarve||PT|43|37,-7.9|Q26831
Alentejo||PT|30||Q20963720
Tuscany|Toscana|IT|72|43.5,11.2|Q1273
Lombardy|Lombardia|IT|71|45.7,10|Q1210
Veneto||IT|68|45.7,11.9|Q1243
Piedmont|Piemonte|IT|69|45.3,7.9|Q1216
Umbria||IT|63|43,12.6|Q1280
Calabria||IT|68|39,16.5|Q1458
Apulia|Puglia|IT|68|41,16.5|Q1447
Lazio|Latium|IT|69|41.9,12.7|Q1282
Campania||IT|66|40.8,15|Q1438
Emilia-Romagna||IT|66|44.8,11|Q1263
Liguria||IT|65|44.5,8.8|Q1256
Abruzzo||IT|67|42.2,13.8|Q1284
Basilicata||IT|63|40.5,16.5|Q1452
Marche||IT|62|43.3,13|Q1279
South Tyrol|Alto Adige;Trentino-Alto Adige|IT|53|46.5,11.3|Q15124
Aosta Valley||IT|63|45.7,7.4|Q1222
Normandy|Normandie|FR|64|49.1,-0.4|Q15878
Brittany|Bretagne|FR|55|48,-3|Q327
Burgundy|Bourgogne|FR|57|47,4.5|Q1173
Provence||FR|49|44,6|Q101081
Alsace||FR|63|48.5,7.5|Q1142
Lorraine||FR|58|48.6,6.5|Q1137
Champagne||FR|36|49,4|Q273827
Aquitaine|Nouvelle-Aquitaine|FR|58|44.6,0|Q1179
Occitania|Occitanie|FR|53|43.7,2.1|Q18678265
Savoy||FR IT|40|45.6,5.9|Q14118
Languedoc||FR|38|43.7,3.2|Q206221
Gascony||FR|39|44,-0.5|Q191085
Picardy|Picardie|FR|50|49.5,2.8|Q1249603
French Riviera|Côte d'Azur;Cote d'Azur|FR|43|43.3,6.7|Q182822
Bavaria|Bayern|DE|75|49.1,11.4|Q980
Saxony|Sachsen|DE|75|50.9,13.5|Q1202
Hesse|Hessen|DE|75|50.6,9|Q1199
Brandenburg||DE|74|52.4,13.1|Q1208
Thuringia|Thüringen|DE|73|51,11|Q1205
Saarland||DE|73|49.4,6.9|Q1201
Lower Saxony|Niedersachsen|DE|73|52.8,9.4|Q1197
North Rhine-Westphalia|NRW|DE|75|51.5,7.6|Q1198
Baden-Württemberg||DE|75|48.5,9|Q985
Rhineland-Palatinate||DE|73|49.9,7.4|Q1200
Rhineland||DE|43|50.3,6.9|Q152243
Schleswig-Holstein||DE|72|54.5,9.5|Q1194
Saxony-Anhalt||DE|70|52,11.7|Q1206
Mecklenburg-Western Pomerania|Mecklenburg-Vorpommern;Mecklenburg|DE|72|53.8,12.5|Q1196
Westphalia||DE|39|52,8|Q8614
Swabia||DE|42|48.4,10|Q11812551
Franconia||DE|40|49.8,10.9|Q150907
Tyrol|Tirol|AT IT|38|47,11|Q153809
Carinthia||AT|58|46.8,13.9|Q37985
Styria||AT|58|47.3,15.2|Q41358
Upper Austria||AT|56|48.2,14|Q41967
Lower Austria||AT|57|48.3,15.8|Q42497
Vorarlberg||AT|58|47.3,9.9|Q38981
Burgenland||AT|57|47.5,16.4|Q43210
Ticino||CH|55|46.3,8.8|Q12724
Valais|Wallis|CH|55|46.3,7.5|Q834
Flanders||BE|54|51,4.5|Q234
Wallonia||BE|57|50.4,5.3|Q231
Friesland|Frisia|NL|60|53.2,5.8|Q770
Zeeland||NL|57|51.6,3.8|Q705
Limburg||NL BE|55|51.2,5.9|Q1093
North Brabant|Brabant|NL|58|51.6,5.1|Q1101
North Holland||NL|59|52.7,4.8|Q701
South Holland||NL|61|52,4.7|Q694
Gelderland||NL|57|52.1,5.9|Q775
Benelux||BE NL LU|58|51.3,5.3|Q13116
Silesia||PL CZ DE|50|51.1,17|Q81720
Pomerania||PL DE|44|54.3,18.2|Q104520
Masovia|Mazovia|PL|36|53,19|Q643843
Masuria||PL|33|53.6,21.1|Q815834
Bohemia||CZ|53|49.8,14.3|Q39193
Moravia||CZ|52|49.5,17|Q43266
Courland|Kurland;Kurzeme|LV|43|57,22|Q185072
Podolia||UA MD|38|48.7,26.6|Q191607
Ruthenia||UA BY|33||Q1147883
Lusatia||DE PL|40|51.5,14.7|Q32530
Alsace-Lorraine|Elsass-Lothringen|FR|38|48.7,7|Q155144
Ingria||RU|37|59.6,29.3|Q14688
East Prussia||RU PL LT|42|54.7,20.5|Q103801
West Prussia||PL|34|54.4,18.7|Q161947
Sandžak||RS ME|35|43.2,19.8|Q579132
Cilicia||TR|43|37,35.1|Q620864
Ossetia||GE RU|38|42.5,44|Q106955
Najd||SA|45|24.3,43.6|Q208154
Ogaden||ET|34|7.3,44.3|Q137555
Transylvania||RO|58|46.8,23.6|Q39473
Wallachia||RO|48|44.4,26.1|Q171393
Dobruja||RO BG|41|44.5,28.3|Q182660
Bukovina||RO UA|43|48,26|Q105206
Bessarabia||MD UA|43|46.8,29|Q174994
Banat||RO RS HU|43|45.7,20.9|Q170143
Vojvodina||RS|53|45.3,19.9|Q44749
Dalmatia||HR|51|43.8,16.2|Q528042
Slavonia||HR|40|45.5,17.9|Q681964
Thrace||GR BG TR|52|42,26|Q41741
Epirus||GR AL|38|39.7,20.7|Q565751
Thessaly||GR|38|39.6,22.2|Q166919
Attica||GR|40|38,23.7|Q758056
Donbas|Donbass|UA|46|48,37.8|Q605714
Siberia||RU|75|60,105|Q5428
Caucasus|Caucasia|GE AM AZ RU|73|42.8,44.5|Q18869
Chechnya||RU|75|43.4,45.7|Q5187
Dagestan||RU|72|43,47.5|Q5118
Tatarstan||RU|72|55.6,50.9|Q5481
Bashkortostan||RU|69|54.5,56.3|Q5710
Yakutia|Sakha;Sakha Republic|RU|68|66.4,129.2|Q6605
Karelia||RU FI|44|63,32|Q192273
Ingushetia||RU|65|43.2,45|Q5219
Russian Far East||RU|41|65.5,147.4|Q609176
Lapland|Sápmi|NO SE FI RU|47|67.9,18.5|Q62132
Scania|Skåne|SE|45|55.8,13.6|Q180756
Baltic States|Baltics;the Baltics;Baltic Countries|EE LV LT|60|57,25|Q39731
Nordic Countries|Nordics|SE NO DK FI IS|50|64,13|Q52062
Middle East|the Middle East|EG SA IQ IR TR|75|28,45|Q7204
Near East||EG TR SY|56|32.8,35.6|Q48214
Gulf States|the Gulf States;Arab States of the Persian Gulf|SA KW BH QA AE OM|33||Q2218629
Levant|the Levant|SY LB JO IL|53|34,36|Q81483
Mesopotamia||IQ SY TR|75|33.7,43.5|Q11767
Central Asia||KZ UZ TM KG TJ|75|45.3,63.9|Q27275
Southeast Asia|South East Asia;South-East Asia|ID TH VN PH MY|75|12,105.1|Q11708
South Asia||IN PK BD LK NP|75|26.9,72.2|Q771405
East Asia||CN JP KR KP TW|75|47.2,102.8|Q27231
Far East|the Far East|CN JP KR|51||Q42225
Manchuria||CN|54|45,125|Q81126
Inner Mongolia||CN|62|44,113|Q41079
Xinjiang|Sinkiang|CN|71|43.8,87.6|Q34800
Guangdong||CN|63|23.4,113.5|Q15175
Sichuan|Szechuan|CN|65|30,103|Q19770
Yunnan||CN|64|25,102.7|Q43194
Hunan||CN|60|27.6,111.8|Q45761
Hubei||CN|62|31.2,112.3|Q46862
Henan||CN|61|33.9,113.5|Q43684
Hebei||CN|60|38,114.5|Q21208
Shandong||CN|61|36.4,118.4|Q43407
Shanxi||CN|59|37.9,112.6|Q46913
Shaanxi||CN|59|35.6,109.3|Q47974
Fujian|Fukien|CN|62|25.9,118.3|Q41705
Zhejiang||CN|60|30.3,120.2|Q16967
Jiangsu||CN|62|33,120|Q16963
Jiangxi||CN|58|27.3,116|Q57052
Anhui||CN|62|31.8,117|Q40956
Guizhou||CN|59|26.8,106.8|Q47097
Guangxi||CN|59|23.6,108.3|Q15176
Gansu||CN|61|38,102|Q42392
Qinghai||CN|58|35,96|Q45833
Liaoning||CN|59|41.8,123.4|Q43934
Jilin||CN|58|43.9,125.3|Q45208
Heilongjiang||CN|60|48,129|Q19206
Khorasan|Greater Khorasan|IR AF TM UZ|41|36,62|Q2352322
Kurdistan||TR IQ IR SY|68|37.6,43.5|Q41470
Galilee||IL|49|33,35.3|Q83241
Judea||IL|45|31.7,35.3|Q104028
Hejaz||SA|52|23.5,40.9|Q169977
Kansai||JP|49|35,135|Q164256
Kanto|Kantō|JP|53|36.2,139.8|Q132480
Tohoku|Tōhoku|JP|50|38.9,140.7|Q129465
Sabah||MY|52|5.5,116.8|Q179029
Sarawak||MY|53|2.5,113|Q170462
Malacca|Melaka|MY|48|2.2,102.3|Q185221
Aceh||ID|56|5.6,95.3|Q1823
Kalimantan||ID|46|-1,114|Q3795
Papua||ID|47|-2.5,140.7|Q5095
Visayas||PH|44|10.5,124|Q211436
Maghreb||MA DZ TN LY MR|55|30,5|Q28227
Sahel||ML NE TD BF MR|56|14.5,13.5|Q66065
Sub-Saharan Africa|||49|-10,23|Q132959
North Africa|Northern Africa|MA DZ TN LY EG|75|30.4,9.7|Q27381
West Africa|Western Africa|NG GH SN ML CI|71|12,3|Q4412
East Africa|Eastern Africa|KE TZ UG ET RW|69|-1.3,36.8|Q27407
Central Africa|Middle Africa|CD CM CF CG GA|67|2,21|Q27433
Southern Africa||ZA NA BW ZW MZ|64|-25.9,23.1|Q27394
Darfur||SD|47|13,25|Q46733
Tigray||ET|41|13.6,39.1|Q200127
Oromia||ET|39|8,39.4|Q202107
Katanga||CD|40|-9,26|Q217242
Kivu||CD|30|-2.5,28|Q1743993
KwaZulu-Natal||ZA|51|-29,31|Q81725
Western Cape||ZA|50|-34,20|Q127167
Eastern Cape||ZA|49|-32,27|Q130840
Northern Cape||ZA|48|-30,22|Q132418
Gauteng||ZA|51|-26,28|Q133083
Free State||ZA|49|-28,27|Q160284
Mpumalanga||ZA|48|-26,30|Q132410
Casamance||SN|33|13,-15.3|Q839607
Puntland||SO|43|8.4,48.5|Q485112
Tripolitania||LY|38|32.9,13.2|Q192435
Cyrenaica||LY|41|32.3,21.6|Q165198
Nubia||EG SD|46|19,32.3|Q135028
Patagonia||AR CL|66|-41.8,-68.9|Q1507
Amazonia|Amazon Rainforest;Amazon Jungle;Amazon Basin|BR PE CO|60|-3.2,-60|Q177567
Pampas|the Pampas|AR UY BR|43|-35,-62|Q184382
Gran Chaco||PY BO AR|37|-19.2,-61.5|Q208347
Guianas|The Guianas|GY SR GF|37|4.3,-56.1|Q650667
Bahia||BR|59|-12.5,-41.7|Q40430
Minas Gerais||BR|59|-19.8,-44|Q39109
Paraná|Parana|BR|58|-24.7,-51.6|Q15499
Santa Catarina||BR|56|-27.3,-50.5|Q41115
Rio Grande do Sul||BR|58|-29.7,-53.1|Q40030
Ceará|Ceara|BR|57|-5.2,-39.3|Q40123
Pará|Para|BR|58|-3.8,-52.4|Q39517
Amazonas||BR|57|-4,-64.6|Q40040
Mato Grosso||BR|57|-12.8,-56.3|Q42824
Pernambuco||BR|57|-8.3,-37.8|Q40942
Goiás|Goias|BR|56|-15.9,-49.8|Q41587
Maranhão|Maranhao|BR|56|-5.5,-45.2|Q42362
Espírito Santo|Espirito Santo|BR|54|-20.2,-40.2|Q43233
Chiapas||MX|54|16.5,-92.4|Q60123
Jalisco||MX|55|20.7,-103.3|Q13160
Sinaloa||MX|53|25,-107.5|Q80252
Sonora||MX|55|29.8,-110.9|Q46422
Quintana Roo||MX|52|19.6,-87.9|Q80245
Nuevo León|Nuevo Leon|MX|53|25.6,-100|Q15282
Michoacán|Michoacan|MX|52|19.2,-101.9|Q79861
Tabasco||MX|53|18,-92.9|Q80914
Tamaulipas||MX|52|24.3,-98.6|Q80007
Guerrero||MX|53|17.6,-99.9|Q60158
Coahuila||MX|52|27.3,-102|Q53079
New England||US|64|44.2,-70.3|Q18389
Midwest|the Midwest|US|58|41,-90|Q186545
Deep South|the Deep South;Dixie|US|48||Q864007
Pacific Northwest|PNW|US CA|36|45.8,-120.3|Q12603
Great Plains|the Great Plains|US CA|49|40,-100|Q12707
Appalachia||US|48|38.8,-81|Q2673740
West Coast|the West Coast|US|48||Q12606
East Coast|the East Coast|US|48|37,-77.4|Q4268
Silicon Valley||US|60|37.4,-122.1|Q163820
Southwest|the Southwest;American Southwest|US|33|37,-111.2|Q858847
Bible Belt||US|33||Q210181
Rust Belt||US|33|40.9,-79.9|Q781973
Latin America||MX BR AR CO CU|73|-1.1,-68.1|Q12585
Central America||GT HN NI CR PA|75|12,-86|Q27611
Caribbean|the Caribbean|CU JM DO HT BS|74|15,-73|Q664609
West Indies|the West Indies;British West Indies|CU JM DO HT BS|47|22,-79|Q669037
Mesoamerica||MX GT BZ HN SV|48|16,-93|Q13703
Melanesia||PG SB VU FJ|65|-9,161|Q37394
Polynesia||WS TO TV NZ|68|-16.9,148.4|Q35942
Australasia||AU NZ|52|-28.1,146.3|Q45256
Western Europe||FR DE BE NL|69|47.4,2.5|Q27496
Eastern Europe||RU UA PL RO|71|49,31|Q27468
Central Europe||DE AT CZ PL|72|51,10|Q27509
Southern Europe||IT ES GR PT|63|41.1,15|Q27449
Northern Europe||SE NO FI DK|61|57,14|Q27479
Arctic|the Arctic||71|90,0|Q25322
`;

const CONTINENTS = `
Africa|||75|0,15|Q15
Asia|||75|35,108|Q48
Europe|||75|53.5,15.5|Q46
North America|||75|47,-105|Q49
South America|||75|-21,-59|Q18
Oceania|||75|-13.5,-176|Q55643
Antarctica|||75|-90,0|Q51
Eurasia|||75|50,80|Q5401
Americas|the Americas||75|19,-96|Q828
`;

const read = (type, table) => table.trim().split('\n').map((line) => {
  const [name, aliases, ccs, fame, at, item] = line.split('|');
  const [lat, lon] = at ? at.split(',').map(Number) : [null, null];
  return { type, name, aliases: aliases ? aliases.split(';') : [], ccs: ccs.split(' ').filter(Boolean), fame: Number(fame), lat, lon, q: item };
});

/** Every region and continent, as the rows of data/physical.json want them. */
export const regions = () => [...read('region', REGIONS), ...read('continent', CONTINENTS)];
