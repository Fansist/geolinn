// Where wars were fought, by today's countries. Wikidata has no country for some
// 680 wars (the Second Opium War, the First Balkan War) and a whole sea for
// others (the First Barbary War "in" every country on the Mediterranean), so
// "Name a war fought in China" refused right answers. Written by hand, December
// 2026; applied by tools/apply-history-audit.mjs, which stops at a name that
// isn't in the data.
//
// One line per set of countries: "CN TW: war; war; war@first year" (the year
// where several share a name). The continents follow from the countries, unless
// they are given after a slash: "RU/EU" was fought in European Russia only.
export const WAR_PLACES = `
CN: Second Opium War; Chu–Han Contention; War of the Eight Princes; First Zhili–Fengtian War; Zhili–Fengtian War@1922; Jiang Wei's Northern Expeditions; Anti-Fengtian War; Chahar-Jurchen War; Chiang-Gui Wars; Fifteen Years War@1931; Holy War of the Seven Khojas; Jiangsu–Zhejiang War; Prince of Anhua rebellion; Prince of Ning rebellion; Second Kuomintang-Communist Civil War; War of Qi's succession; Yunnan–Guangxi War; Zhao–Xiongnu War
CN TW: Transition from Ming to Qing
CN VN TW: Sino-French War
CN VN: Song-Lý War
MN CN KZ: Göktürk Civil War
KP KR CN: Goguryeo revival movements
CN JP PH MY MM ID SG TH VN: Greater East Asia War@1937
JP: Koshamain's War
KP: Third conflict in the Goryeo–Khitan War
KP KR: First Goryeo-Mongol War; Second Japanese Invasion of Korea@1597
MN: Soviet intervention in Mongolia

IN: Second Anglo-Maratha War; Deccan wars; First Rohilla War; Anglo-Manipur War; Bahmani–Vijayanagar War; Cotiote War; Hindu mythological wars; Maratha–Mysore wars; Marava War of Succession; Mughal conquest of Malwa; Second Carnatic War@1749; Third Carnatic War@1756; Portuguese-Turkish War@1509
IN BD: Bengal Sultanate–Jaunpur Sultanate War; Bengal War@1756
NP IN: Anglo-Nepalese War
BT IN: Bhutan War
PK BD IN: Indo-Pakistani Naval War of 1971
PK: Umayyad conquest of Sindh
LK: Kandyan Wars
IN YE: Mamluk–Portuguese conflicts
IN OM YE ET: Ottoman–Portuguese conflicts of 1538–1560
YE OM IN ET SO BH KE: Ottoman–Portuguese confrontations
BR IN LK ID MY AO GH MZ: Dutch–Portuguese War

AF: Soviet-Afghan War; Afghan Civil War@1989; Afghan Civil War@1863; Khost rebellion of 1912; Soviet withdrawal from Afghanistan
AF PK: Third Anglo-Afghan War
AF IQ PK YE SO SY PH: War on Terrorism
AF TM UZ IR: Hephthalite–Sasanian Wars@450.5
UZ TJ TM KZ KG: Muslim conquest of Transoxiana
UZ TJ: Karakhanid-Samanid Wars
UZ TJ TM: Russian conquest of Bukhara
UZ: Samanid Civil War of 888
UZ IR AF: Timurid War of Succession; Timurid Wars of Succession
UZ IR IQ SY TR IN AF GE AM RU KZ/AS EU: Timurid conquests and invasions
KZ UZ: Khivan campaign of 1839–1840
KZ UZ KG: Russian-Kokand War
KZ KG: Kenesary Kasymov's Uprising
KZ KG CN: Kazakh–Dzungar Wars
KZ: Kazakh War of Independence
KZ RU/AS: Kazakh–Russian War
RU KZ: Nogai-Kalmyk War; Great Troubles@1359

TH MM: Burmese–Siamese Wars; Burmese–Siamese War of 1785–86; Burmese–Siamese War of 1547–1549; Burmese-Siamese War of 1563–1564; Burmese–Siamese War of 1568–70; Burmese–Siamese War of 1583-1593; Burmese–Siamese War of 1594–1605; Burmese–Siamese War of 1774–1775; Burmese–Siamese War of 1775–76; Burmese–Siamese War of 1787; Burmese–Siamese War of 1792-1794; Burmese–Siamese War of 1797-1798; Burmese–Siamese War of 1802-1805; Anglo-Siamese War
MM: Konbaung–Hanthawaddy War
TH LA: 1893 Franco-Siamese crisis
KH LA TH VN: Franco-Thai War; Siamese-Vietnamese Wars
LA: 1967 Opium War
LA TH: Lao–Siamese War (1778–1779)
LA TH VN: Haw Wars
LA VN: Vietnamese–Laotian War of 1467–1480; War of the Insane
VN: Cham-Vietnamese War@1471; Cham–Vietnamese War (982); Ming–Hồ War; Sino–Cham war; Sui–Lý War; Vietnamese Civil War of 1789–1802
VN KH: Đại Việt-Khmer War; Khmer–Cham wars
MY: Larut War
ID: Java War of 1825-1830; First Bone War; Second Bone War; Cumbok Affair; Javanese Wars of Succession; Kongsi Wars; South Sulawesi expedition; Third Javanese War of Succession
PH: Bruneian-Tundun War
NZ: Te Kooti's War
PF: Franco-Tahitian War

IQ: Anglo-Iraqi War; First Kurdish–Iraqi War; Second Kurdish–Iraqi War; 2017 Iraqi–Kurdish conflict; Anarchy at Samarra; Babylonian–Assyrian War
IQ IR: Fourth Fitna; Sasanian civil war of 628–632
IQ SY: Iran–Turkey proxy conflict
IQ TR/AS: Anglo–Turkish War
IQ SA SY EG: First Fitna
SY IQ IR: Third Fitna
IR: Anglo-Persian War; Arab conquest of Fars; Assyrian conquest of Persia
IR AM AZ/AS: War of the Vardanants
SY LB IL JO: Muslim conquest of the Levant
SY LB: Franco-Syrian War
SY TR/AS: Assyrian conquest of Aram
SY TR LB IL/AS: First Egyptian-Ottoman War
SY TR LB EG IL/AS: Second Egyptian-Ottoman War
SY IL: War of Attrition in the Bashan Salient
SY IL TR IQ GR: Third War of the Diadochi
LB: 2007 Lebanon conflict
LB IL SY: Crusade of 1197; Ninth Crusade
IL: 1947–1948 Civil War in Mandatory Palestine; Hasmonean Civil War; Jerusalemite Civil War; Jewish–Babylonian War; Kitos War; Crusade of the Infants of Aragon
IL SY: Israelite-Aramean War
IL JO SY: Qays-Yaman War
IL CY/AS: Sixth Crusade
IL LB IT: War of Saint Sabas
IL LB GR: Venetian Crusade
IL TR CY LB/AS: Third Crusade
IL LB SY TR/AS: Fifth Syrian War
IL EG CY LY/AS AF: Jewish–Roman Wars
IL EG SY JO LB: Arab–Israeli Wars
JO: Antigonid–Nabataean confrontations
SA: Battles of Muhammad; Harb al-fijar; Muslim–Quraysh War; Ottoman–Wahhabi war
SA YE OM BH AE: Ridda Wars
SA YE: Al-Wadiah War
YE: Second Yemenite War; Yemeni–Ottoman conflicts
OM: Jebel Akhdar War; Omani Civil War
OM AE BH IR: Afsharid conquests in the Persian Gulf and Oman
QA BH: Qatari–Bahraini War
EG SA YE JO IQ SY: Arab Cold War

TR: Trapezuntine Civil War
TR/AS: Pontic War; Occupation of Western Armenia
TR GR/AS EU: Mithridatic Wars; First Mithridatic War; Catalan Revenge
TR SY LB/AS: War of the Antiochene Succession
TR SY IL LB PT ES/AS EU: Second Crusade
TR IQ/AS: Ottoman–Persian War of 1821–23; Byzantine–Sasanian War@440
TR IQ SY AM/AS: Roman–Sasanian War@421
TR SY IQ IR AM GE IL EG/AS AF: Byzantine–Sassanian Wars
TR SY IL EG IQ IR AM AZ GE/AS EU AF: Byzantine–Sassanid War of 602–628
IQ TR/AS: Parthian War of Caracalla
IQ TR AM IR/AS: Trajan's Parthian campaign
AZ GE AM IR IQ TR/AS: Ottoman–Persian War of 1730–1735
AM TR AZ GE/AS: Arab conquest of Armenia
GE TR/AS: Byzantine–Georgian Wars
GE AZ AM TR/AS: Georgian–Seljuk wars
TR IQ SY IR AZ GE AM YE/AS: Ottoman Wars in Asia
TR SY IQ EG IL LB SA YE/AS: Ottoman Wars in the Near East
TR BG GR RS: Ottoman Interregnum
TR GR HR BG/EU: Fourth Crusade
TR GR BG RS MK AL ME XK/EU: First Balkan War
BG RS GR MK RO TR/EU: Second Balkan War
GR TR/EU: Byzantine–Venetian War of 1296–1302
GR TR BG MK/EU: Gothic War of 395–398
GR BG RS TR MK/EU: Gothic War of 267–269
TR BG/EU: Savoyard crusade
TR GR IT/EU: War of the Straits

GR: Achaean War; Aetolian War; Archidamian War; Aeginetan War; First Olynthian War; Second Olynthian War; First Peloponnesian War; Fourth Macedonian War; Messenian Wars; Theban–Spartan War; Third Messenian War
GR TR: Corinthian War
GR AL: First Macedonian War
GR AL MK: Macedonian Wars; Third Macedonian War
GR TR MK/EU AS: Liberators' Civil War
GR EG: War of Actium
GR TR IR/EU AS: Second War of the Diadochi
GR TR SY CY/EU AS: Fourth War of the Diadochi
GR TR SY IL IQ EG IR CY/EU AS AF: Wars of the Diadochi
GR HR ME/EU: Third Ottoman–Venetian War
GR CY HR AL ME TR BA/EU: Ottoman–Venetian Wars
IT GR EG ES AL TN TR FR/EU AF AS: Caesar's Civil War
IT GR AL TR/EU: Byzantine–Norman Wars
IT GR TR HR CY IL/EU AS: Venetian–Genoese Wars
IT TR GR HR RS BG/EU AS: Civil wars of the Tetrarchy
IT TR SY/EU AS: Year of the Five Emperors

IT: Second Italian War of Independence; First Italian War of Independence; Pyrrhic War; Year of the Four Emperors; Servile Wars; Italian Civil War; Italian Liberation War; Roman–Latin wars; Sulla's First Civil War; Roman-Volscian Wars; War of Urbino; Gothic War of 401–403; Bellum Octavianum; Cisalpine Gaul War; First 'Ndrangheta war; Second 'Ndrangheta war; First Latin War; Milanese War of Succession; Roman civil war of 425; Roman civil war of 432; Roman civil war of 456; Roman conquest of the Hernici; Salt War@1540; Second Veyentian War; Second War of Naples; War of Parma; War of Radagaisus; War of the Montferrat Succession
IT HR: Third Italian War of Independence; War of Chioggia
IT ES: Catalan–Genoese War; War of the Sicilian Vespers
IT FR: Italian War of 1542–1546
IT FR ES: Italian War of 1521–1526
IT FR BE: Italian War of 1551–1559
FR IT: War of the Alps
CH IT: Transalpine campaigns of the Old Swiss Confederacy
IT TN: War of Heraclianus
IT TN DZ: Vandal War (439-442)
TN DZ IT: Vandal War (461-468)

ES: Granada War; Cantabrian Wars; War of the Two Peters; Castilian Civil War@1351; Castilian Civil War@1437; Catalan Civil War@1462; First Celtiberian War; Second Celtiberian War; First War of the Remences; Second War of the Remences; Mudejar Uprising; Vandal War (422); War of Navarrería; War of the Catalans
ES PT: War of the Castilian Succession; Sertorian War; Fernandine Wars; Lusitanian War; Fitna of al-Andalus; Gothic War in Spain of 416-418; Gothic War in Spain of 456; Suebi-Vandal War
ES FR IT: Aragonese Crusade
ES PA GI: Anglo-Spanish War of 1727–1729
ES PT PR TT AR UY: Anglo-Spanish War@1796
JM DO ES: Anglo-Spanish War@1654
ES DE AT HR: Wars of Augustus
PT: Portuguese Civil War of 1245–1247
BE PT: Spanish–Brandenburger War

FR: Fronde; War of the Three Henrys; Gascon War; War of Saint-Sardos; Baussenque Wars; Burgundy War@523; First French War of Religion; Franco-Gothic War@507; Franco-Roman War of 486; French–Breton War; Gothic War of 430; Strasbourg Bishops' War; War of the Succession of Champagne
FR ES: Gothic War@457
FR GB: Revolt of 1173–1174
FR GB ES IT: Roman Civil War of 406–411
FR HR IT: Roman civil war of 350–353
FR CH: Burgundian Civil War; Burgundian Succession (1032–1034)
CH FR: Burgundian Wars
FR DE: Civil War between the sons of Louis the Pious
FR DE IT: Children's Crusade
FR BE: Franco-Spanish War@1595; Merovingian Brothers' War; War of Devolution; War of the Seventh Coalition
FR BE ES IT: Franco-Spanish War@1635
FR BE DE: Castinus' campaign against the Franks; Frankish Civil War@715; Frankish War@426; Frankish War@431; Frankish War@441
BE FR: Franco-Flemish War
LU BE FR ES DE: War of the Reunions
FR IT AT SI: Cimbrian War
FR GB US CA IN: Anglo-French Wars
FR GB US CA IN ES PT BE: Second Hundred Years' War
FR DE AT IT ES PT RU PL BE NL CH EG/EU AF: Coalition Wars
FR BE NL LU CH AT DE IT ES MC: War of the First Coalition
FR DE NL BE CZ CH GB IE AT: European Wars of Religion
FR DE IT PL BE RU GR/EU: Second Thirty Years' War
FR DE IT PL: War of the Polish Succession@1733
DE FR PL CZ NL BE IT DK: War of the Sixth Coalition
AT DE CZ IT ES: War of the Third Coalition
AT DE IT PL HU SI HR: War of the Fifth Coalition
DE PL RU/EU: War of the Fourth Coalition
DE DK CZ FR: Germany Unification War

DE: Knights' War; War of the Jülich Succession; War of the Succession of Lüneburg; War of the Three Henries@976; Bavarian War@1459; Burgundian Revolt of Gunther; Cologne Diocesan Feud; First Bremish-Swedish War; Second Bremish-Swedish War; Franconian War; Franco-Swedish War@1805; Grumbach Feud; Last Feud; Mainz Diocesan Feud; Mainz-Hessian War; Münster Diocesan Feud; Palatine Peasants' War; Reichskrieg@1311; Swedish invasion of Brandenburg; Teltow and Magdeburg Wars; Thuringian Counts' War; War of the Thuringian Succession
DE AT: War of the Succession of Landshut
DE AT CH FR: German Peasants' War
DE CZ: Schmalkaldic War; Swedish intervention in the Thirty Years' War
DE CH AT: Naval War on Lake Constance
CH AT DE: Aetius campaign in the Alps
DE DK: Danish phase of the Thirty Years' War
DE PL: Pomeranian War; Wendish Crusade; Pomeranian-Brandenburg War
DE PL CZ: Third Silesian War
PL CZ DE: Silesian Wars
DE BE NL LU: War of the Limburg Succession
DE NL BE AT CH FR IT CZ HU: Germanic Wars
AT: Austrian Civil War; Rappenkrieg@1612; Salzburg Peasants War; Wilhelminer War
AT DE: Salt War@1611
AT IT: Tyrolean Rebellion
CH: First War of Kappel; Wars of Kappel; Old Zürich War; Swiss peasant war of 1653; Rappenkrieg (Basel)
CH AT LI: Appenzell Wars
NL: Hook and Cod Wars; Guelders Wars; First War of the Guelderian Succession; Second War of the Guelderian Succession; Prussian invasion of Holland; Drenther Crusade; First Utrecht Civil War; Second Utrecht Civil War
NL DE: Saxon feud
NL BE: Dutch Revolt; Eighty Years' War, 1572–1576; Eighty Years' War, 1576–1579; Eighty Years' War, 1579–1588; Eighty Years' War, 1621–1648; Ten Years (Eighty Years' War)
BE NL: War of the Flemish Succession; Loon War; War of Brabantian Succession
BE: Liège Wars; Wars of the Loon Succession
BE LU: War of the Cow; Peasants' War@1798
GB NL IT: First Anglo-Dutch War
GB NL NO BE: Second Anglo-Dutch War
NL GB BE: Third Anglo-Dutch War
NL GB IN LK: Fourth Anglo-Dutch War

GB: First Barons' War; First War of Scottish Independence; Scottish–Norwegian War; Anglo-Scottish Wars; Jacobite rising of 1689; Despenser War; Marian civil war
IE GB: Williamite War in Ireland
DK SE NO: Danish-Swedish Wars; Gunboat War
DK SE: Kalundborg War; Second Danish-Hanseatic War; Sten Sture the Younger's War against Denmark; Danish-Hanseatic War of 1361-1370
DK DE: War in Denmark in 1700 during the Great Nordic War
DK SE NO DE: Torstenson War
DK SE NO DE PL: Dano-Swedish War@1657; Dano-Swedish War@1658
SE NO DK: Kalmar War
NO SE: Swedish-Norwegian War 1814
NO: German occupation of Norway
SE: Dacke War; Anglo-Swedish War; Swedish-Geatish Wars; War against Sigismund; Dano-Swedish War@1470
FI: Early Finnish wars
FI SE: Finnish War
FI RU/EU: Continuation War; Soviet-Finnish wars; Finnish–Novgorodian Wars; First Soviet-Finnish War; Swedish crusade against Novgorod
FI RU SE/EU: Russo-Swedish War of 1788–1790
FI RU EE SE/EU: Swedish–Novgorodian Wars
FI RU EE/EU: Russo-Swedish War of 1495–1497; Russo-Swedish War of 1590–1595
EE FI RU LV/EU: Twenty-Five Years' War@1570
LV EE RU FI/EU: Russo-Swedish War of 1656–58
EE LV RU/EU: Livonia–Moscow War@1501; Russo-Livonian War@1480
EE LV RU BY LT PL FI SE/EU: Livonian War
EE LV LT PL RU DE FI/EU: Northern Crusades
LV EE: Koadjutore war; Livonian Civil War; Polish–Swedish War of 1617-18
LV LT EE: Polish–Swedish War of 1621–25

PL: Hunger War; Polish–Austrian War; Occupation of Poland (1939–1945); Polish–Teutonic War of 1327–1332; War of the Polish Succession@1587; Civil War in Poland@1704; Danzig rebellion; Greater Poland Civil War; War of the Priests; Teutonic takeover of Danzig; Polish–Swedish War of 1626–1629
PL LT: Polish-Lithuanian-Teutonic War
PL LT LV: Polish–Teutonic War of 1431–35
PL LT RU/EU: Polish–Teutonic Wars; Prussian Crusade
PL RU/EU: Polish–Teutonic War of 1519–21; First Prussian uprising
PL LV EE LT: Polish–Swedish Wars; Polish–Swedish War of 1600-1629
PL LT BY UA: November Uprising; Polish–Russian War of 1792
PL LT BY UA LV: Deluge
PL UA BY LT LV: Polish–Soviet War
PL LT LV EE DK SE NO DE BY UA: Second Northern War
PL CZ: Bohemian–Hungarian War (1468–1478); Polish-Bohemian War of 1345–1348; Polish-Bohemian War of 990
PL DE: Polish–Veletian War
PL UA: Polish Campaign of Vladimir the Great
RU PL BY/EU: Polish–Muscovite War@1605
LT PL BY: Lithuanian Crusade
LT BY: Lithuanian Civil War of 1381–1384
LT BY UA PL: Lithuanian Civil War of 1432–1438
LT: Lithuanian Civil War of 1700
CZ: Moravian Margrave Wars
CZ SK AT: Frankish–Moravian Wars
SK: Slovak–Hungarian War

HU: Ottoman–Habsburg War of 1540–1547; Ottoman-Habsburg War of 1565–1568; Charles IV of Habsburg's attempts to retake the throne of Hungary
HU AT: Ottoman-Habsburg War@1529; Avar Wars@788
HU SK: Hungarian Civil War@1264; War of the Hungarian Succession
HU SK AT HR: Austro-Turkish War of 1663–1664
HU SK RO: Rákóczi’s War of Independence
HU HR SK RO: Habsburg–Ottoman wars in Hungary
HU HR SI RS: Pannonian War
HU HR RS RO SK AT BA: Austro-Turkish Wars
HU RO: Habsburg–Ottoman War of 1551–1562
HU RO RS BA BG HR: Ottoman–Hungarian Wars
HU RS: Lombard–Gepid War
HU BG RS RO: Bulgarian–Hungarian Wars
AT HU RS HR RO GR PL UA MD SK BA: Great Turkish War
RS: Bulgarian–Serbian Wars of 917–924; Bulgar–Serb War@853; Second Serbian–Ottoman War
RS BG: Serbian–Ottoman Wars@1876; Bulgar-Serb War@839
RS BG GR TR/EU: Serbian–Ottoman Wars@1352
RS HU HR: Byzantine–Hungarian War@1149; Byzantine–Hungarian War@1127; Byzantine–Hungarian War@1180; Byzantine–Hungarian War@1163
RS MK GR: Byzantine–Serbian Wars
RS AL ME: Serbian civil war of 1331
RS BA RO HR: Austro-Turkish War of 1788–1791
RS BA ME HR: Yugoslav Partisan-Chetnik conflict
RS BA HR SI MK ME XK: National Liberation War and Socialist Revolution
RS BG RO GR TR HU/EU: Avar–Byzantine Wars
XK RS: Kosovo War
XK RS MK: Dardanian-Bastarnae War
SI HR BA XK RS MK ME: Yugoslav Wars
BA: War in Bosnia and Herzegovina
BA HR: Bosnian–Ragusan War
BA RS ME HR: Seven Enemy Offensives
HR BA: Hundred Years' Croatian–Ottoman War; Croatian–Bulgarian Wars; Roman-Dalmatae Wars
HR BA HU: Croatian-Ottoman Wars
HR BA RS SI: Great Illyrian Revolt
ME: Montenegrin–Ottoman War of 1852–53
MK: World War II in Yugoslav Macedonia
AL: Koplik War
AL ME: Second Scutari War
AL MK XK: Albanian–Ottoman Wars
AL HR ME: Illyro-Roman Wars; Second Illyro-Roman War; Third Illyro-Roman War
BG RS: Serbo-Bulgarian War
BG RS MK: Bulgarian–Serbian Wars@1330
BG RO: Romanian War of Independence; Romanian involvement in the Balkan Wars
BG GR RS RO AL: Alexander's Balkan campaign
BG GR TR MK/EU: Bulgarian–Ottoman Wars
BG TR RO/EU: Byzantine–Bulgarian War of 894–896
BG TR GR MK/EU: Byzantine–Bulgarian War of 913–927
BG GR TR MK RO RS/EU: Byzantine–Bulgarian Wars
BG RO TR/EU: Sviatoslav's invasion of Bulgaria
BG RO GR TR/EU: Gothic War of 248–253
BG RO GR TR IT RS/EU: Gothic Wars@248
RO: Second Dacian War; Soviet occupation of Romania; Rebellion of the Seimens and Home Guard
RO BG: Gothic War of 367–369
MD RO UA: Moldavian Magnate Wars
GR BG RS HU RO AL BA HR MK ME XK AT PL UA MD SK TR/EU: Ottoman Wars in Europe

UA: Tatarbunary Uprising; Anti-Hetman Uprising; Civil War in Rus' of 1146-1154; Cossack Uprisings; Crimean ride 1675; Genoese–Mongol Wars; Kievan Rus' Civil War of 1097–1100; Kievan succession crisis of 1015–1019; Kuremsin's campaign; Russo-Cossack War of 1658-1659
UA PL: Polish–Ukrainian War; Galicia–Volhynia Wars; War of the Galician Succession (1205–1245)
UA MD RO: Polish–Ottoman War of 1620–1621
UA MD PL RO: Polish–Ottoman Wars
UA RU/EU: Rus'-Cuman wars; Moscow-Crimean War@1570
UA RU BY/EU: Civil War in Rus of 1195-1196; Kievan Rus' Civil War of 1094–1097; Svyatoslaviches' feud
UA RO BG MD RU/EU: European Scythian campaign of Darius I
UA BY LT PL RU LV/EU: Russo-Polish War@1654
BY: German occupation of Belarus during World War II; Civil War and military intervention in Belarus
RU/EU: Muscovite Civil War; Muscovite–Volga Bulgars war; Russo-Kazan Wars; 1240 Izborsk and Pskov campaign; First Cheremis War; Third Cheremis War; First Russo-Kazan War; Internecine War in North-Eastern Rus', 1174-1177; Moscow-Novgorod War of 1456; Moscow-Novgorod War of 1471; Moscow-Novgorod War of 1477-1478; Muscovy–Novgorod Wars; Russian conquest of the Astrakhan Khanate; Ingrian War; First Russo-Turkish War@1568; Russo-Kazan War of 1487; Russo-Kazan War of 1505-1507; Muscovite–Lithuanian War of 1368-1372
RU/AS: Russian-Chukchi War; Russian conquest of Siberia; Siberian Intervention; Yakut Revolt; Great Siberian Ice March; Conquest of the Khanate of Sibir
RU: Russian–Kumyk Wars; Seven Months' War@1779
RU BY/EU: Smolensk War
RU BY LT/EU: French invasion of Russia; Muscovite-Lithuanian War of 1507-1508; Muscovite-Lithuanian War of 1512-1522; Muscovite-Lithuanian War of 1534-1537; Muscovite-Lithuanian War of 1561-1570
RU LT BY/EU: Lithuanian-Moscow War (1406-1408)
RU BY LT UA/EU: Muscovite-Lithuanian Wars
RU UA BY/EU: Muscovite-Lithuanian War of 1500-1503
RU UA BY PL LT LV EE RO HU SK CZ DE BG/EU: Eastern Front
RU FI EE LV LT PL DE DK SE NO BY UA MD/EU: Great Northern War
RU GE: Russian–Circassian War
RU GE AZ: Caucasian War
RU GE AZ AM: Russian conquest of the Caucasus
RU AZ IR: Russo-Persian War of 1722–23
RU AZ GE AM IR: Russo-Persian Wars; Russo-Persian War of 1804–13; Russo-Iranian Wars@1804
RU UA TR BG RO MD GE AM: Russo-Turkish Wars
UA MD RO RU/EU: Seventh Russo-Turkish War
UA RU MD RO BA RS/EU: Fifth Russo-Turkish War
UA RO MD BG GE GR TR RU: Sixth Russo-Turkish War
RO MD BG UA GE TR AM: Eighth Russo-Turkish War
BG RO TR GE AM: Ninth Russo-Turkish War
GE: Lazic War; Georgian civil war of 1463–1490
GE AM: Georgian–Armenian War

EG: Alexandrian War; End of the 19th Dynasty
EG IL: Fifth Crusade
EG CY/AF AS: Sixth Syrian War
SY IL LB TR EG/AS AF: Syrian Wars
LY EG/AF: Libyan–Egyptian War
LY GR: Italo-Turkish War
LY: Tripolitanian civil war; Barasa–Ubaidat War
LY MA: First Barbary War
LY DZ TN MA: Barbary Wars
LY TN DZ MA: Muslim conquest of the Maghreb
EG TN DZ LY MA ET ER SD/AF: Ottoman wars in Africa
DZ: French-Algerian War 1681–88; Spanish–Algerian War; American-Algerian War; Swedish–Algerian War; Mokrani Revolt; Algerian popular resistance against French invasion; Revolt of Sidi Lazraq Belhaj
DZ TN: Hammadid–Zirid War; Roman civil war of 427-429
DZ TN LY: Second Barbary War
DZ TN LY MA: Dutch-Barbary War
DZ TN MA LY: Maghrebi War@1699
DZ TN MA: Jugurthine War
DZ TN LY MA MR ML: Insurgency in the Maghreb
DZ MA: Conflicts between the Regency of Algiers and the Sharifian dynasties; Zayyanid–Almohad wars
MA DZ: Zirid conquest of the western Maghreb; Sand War
MA: Zaian War
MA EH: Ifni War
EH MA MR DZ: Western Sahara War
TN DZ: Tunisian–Algerian Wars; Tunisian-Algerian War of 1694; Tunisian-Algerian War of 1705; Tunisian-Algerian War of 1807
ML NE BF MR TD NG: War in the Sahel
BF ML: Volta-Bani War
TD LY: Toyota War
GM: Barra War
GH: Anglo-Ashanti wars; Ashanti–Akim–Akwapim War; Ashanti–Fante War; Dutch–Ahanta War; Katamanso War
NG: Benin Expedition of 1897
CM: Bafut Wars; Bamileke War
CD: First Congo War; First Shaba War
AO CD: Kongo Civil War
UG SS CD CF: Lord's Resistance Army insurgency
DJ: Djiboutian Civil War
ER ET: Ethiopian–Egyptian War; First Italo-Ethiopian War
ZA: First Boer War; Anglo-Zulu War; Eighth Xhosa War; Transvaal Civil War
ZW MZ ZM: Rhodesian Bush War
NA: Herero Wars; Namibian War of Independence
NA AO: South African Border War

US: King Philip's War; Anglo-Powhatan Wars; First Anglo-Powhatan War; Second Anglo-Powhatan War; Dunmore's War; Anglo-Cherokee War; Coeur d'Alene War; Creek War of 1836; Lowry War; Rogue River Wars; Thompson's War; Red River War; Cayuse War; Fox Wars
US CA: French and Indian Wars; French and Indian War; Queen Anne's War; King William's War; King George's War
US KN DO: Quasi-War
US MX: Texas Revolution
CA: Fraser Canyon War
CA US: Pemmican War
MX: Spanish conquest of the Aztec Empire; Flower War; Mixtón War; Pastry War
MX CO VE EC PE BO CL AR UY BR: Latin American wars of independence
GT: Star war@562
GT SV HN: Totoposte Wars
GT SV HN NI: War of 1863
NI HN: Contra War
CR: Ochomogo War
CU: Little War@1879
HT DO: Haitian Revolution
DO: Six Years' War@1868
JM: Second Maroon War

UY BR AR: Cisplatine War
BR UY AR: Guaraní War
PE: Peruvian War of Independence
PE BO: Chimor–Inca War; Inca-Colla War; Peruvian Pacification War
PE EC: Ecuadorian–Peruvian War of 1857–1860
VE: Venezuelan War of Independence
CO EC: Cauca War
EC CO: Ecuadorian–Colombian War
BO: Basque-Vicuña War
BO AR: Tarija War
PY AR: Paraguay campaign
`;

// Uprisings, revolutions and conflicts that were wars, though Wikidata files
// them otherwise: long fighting between organised forces, or called a war by
// one of their own names. "Name a war" takes them; the questions about events
// still do. The same format; "+tag" after a name adds a tag.
export const ALSO_WARS = `
-/EU: Cold War
CD: Congo Crisis +civilwar; Simba Rebellion
KE: Mau Mau rebellion +independence
AO: Cabinda Conflict
ZA: Maritz Rebellion; Bambatha Rebellion
MG: Malagasy Uprising
NE: Kaocen Revolt
CF CM CG TD: Kongo-Wara rebellion
DZ TN: Gildonic revolt
MA DZ TN ES: Berber (Amazigh) Revolt
CU: Cuban Revolution; Escambray rebellion
NI: Nicaraguan Revolution +civilwar
CO: Colombian conflict
PE: Internal conflict in Peru
PE BO: Rebellion of Túpac Amaru II
BR: Constitutionalist Revolution; Araguaia guerrilla; Cabanagem
US: Regulator Movement
CA: Lower Canada Rebellion; Rebellions of 1837; North-West Rebellion
CA US: Upper Canada Rebellion

EG LY CY IL IQ/AF AS: Diaspora Revolt
IL: Bar Kokhba revolt +independence; Maccabean Revolt +independence
YE: Aden Emergency +independence
OM: Dhofar Rebellion
TR: Sheikh Said rebellion; Ararat rebellion; Revolt of the Satraps
TR/AS: Celali Revolts
TR IQ SY/AS: Kurdish–Turkish conflict
IQ: Iraqi–Kurdish conflict
IR: Medo-Persian conflict
TM IR IQ SY EG: Abbasid Revolution
UZ TJ TM KG KZ: Basmachi movement
CY: Cyprus Emergency +independence
CN: Dungan revolt; Nian Rebellion; Red Turban Rebellion@1351; Red Turban Rebellion@1854; White Lotus Rebellion; Huang Chao Rebellion; Late Ming peasant rebellions; Revolt of the Three Feudatories; Rebellion of the Seven States; Red Eyebrows; Liang Province rebellion; Wu Hu uprising; Ili Rebellion; Kumul Rebellion; Xinhai Revolution
CN VN: Sino-Vietnamese conflicts 1979–1991
VN: Lam Sơn uprising +independence
JP: Satsuma Rebellion; Shimabara Rebellion
KP: Hong Gyeong-Rae's Rebellion
KR KP: Donghak Peasant Revolution; Korean DMZ Conflict
KR: Sambyeolcho Rebellion
PH: Hukbalahap Rebellion; Moro Rebellion; Moro conflict; New People's Army rebellion
MY: Communist insurgency in Malaysia; Communist insurgency in Sarawak
TH: Communist insurgency in Thailand
LA: Insurgency in Laos
ID: Insurgency in Aceh

UA PL BY MD/EU: Khmelnytsky Uprising
PL LT BY/EU: Kościuszko Uprising
PL LT BY UA LV/EU: January Uprising
PL: Greater Poland uprising@1918; Silesian Uprisings
PL RU LT/EU: Prussian uprisings
RU/EU: Pugachev's Rebellion; Razin's Rebellion; Bulavin Rebellion; Bolotnikov Rebellion; Tambov Rebellion; Kazan Rebellion of 1552–1556
LT EE LV: Guerilla war in the Baltic states
BG: Uprising of Asen and Peter +independence; Uprising of Ivaylo
AL MK: Skanderbeg's rebellion
AL XK MK: Albanian revolt of 1912 +independence
RS: Serbian Revolution +independence; First Serbian Uprising; Second Serbian Uprising
BA ME: Herzegovina Uprising
BE NL: Belgian Revolution +independence
BE: Revolt of Ghent@1449
NL: Frans van Brederode's rebellion of 1488–1490
DE FR: Princes' Revolt
FR: Huguenot rebellions; Flour War
ES: Irmandiño revolts; Rebellion of the Alpujarras@1568; Rebellion of the Alpujarras@1499
GB: Glyndŵr Rebellion +independence; Jacobite risings; Jacobite rising of 1715; Jacobite rising of 1719; Monmouth Rebellion; Boudican revolt
IE: Irish Rebellion of 1641; Irish Rebellion of 1798; Desmond Rebellions
`;

// Campaigns and invasions that were wars of their own. The questions about
// battles take them as before, those about wars take them as well (their tag
// "ownwar", js/engine.js). Countries are added to those they have.
export const CAMPAIGNS_AS_WARS = `
EG: Suez Crisis; French invasion of Egypt and Syria; Arab conquest of Egypt; Crusader invasions of Egypt
DZ: French conquest of Algeria
TN: French conquest of Tunisia; Bizerte crisis
MA: First Melillan campaign
AO: Cuban intervention in Angola
ET: British expedition to Abyssinia
CY: Turkish invasion of Cyprus
KW: Iraqi invasion of Kuwait
IQ: 2003 invasion of Iraq; Julian's Persian expedition
AF: United States invasion of Afghanistan; Islamic conquest of Afghanistan
IR AF IN PK: Campaigns of Nader Shah
LB: South Lebanon conflict@1978
SY LB IL: Mongol invasions of the Levant
IN: Annexation of Goa; Mongol invasions of India; Nadir Shah's invasion of India; Indian campaign of Alexander the Great
IN PK BD: Muslim conquest in the Indian subcontinent
MN: Battles of Khalkhin Gol
CN: Northern Expedition; Mongol conquest of the Song dynasty; Mongol conquest of Western Xia; Jingkang Incident; Japanese invasion of Manchuria; Russian invasion of Manchuria; Soviet invasion of Xinjiang; British expedition to Tibet; Zhuge Liang's Northern Expeditions; Conquest of Shu by Wei; Conquest of Wu by Jin; January 28 incident
CN IN: Nathu La and Cho La clashes
CN MM VN NP: Ten Great Campaigns
TW CN: First Taiwan Strait Crisis; Second Taiwan Strait Crisis
TW: Japanese invasion of Taiwan@1874
KP KR: Mongol invasions of Korea; First Manchu invasion of Korea; Second Manchu invasion of Korea; Han conquest of Gojoseon
KR: French campaign against Korea; United States expedition to Korea
JP: Shimonoseki Campaign; Bombardment of Kagoshima; Invasion of Ryukyu
VN: Mongol invasions of Vietnam; Cochinchina campaign; Tonkin Campaign
MM: First Mongol invasion of Burma
ID: Mongol invasion of Java
ID MY: Chola invasion of Srivijaya
TL: Indonesian invasion of East Timor
KZ KG: Mongol conquest of the Qara Khitai
GE: Mongol invasions of Georgia; Timurid invasions of Georgia; Red Army invasion of Georgia
AZ: Red Army invasion of Azerbaijan
AM: Red Army invasion of Armenia
RU UA BY: Mongol invasion of Kievan Rus'
RU: Mongol invasion of Volga Bulgaria; Azov campaigns; Allied intervention in the Russian Civil War
RU UA PL HU BG CZ SK RO HR RS: Mongol invasion of Europe
HU: First Mongol invasion of Hungary; Hungarian conquest of the Carpathian Basin
PL: Second Mongol invasion of Poland; Third Mongol invasion of Poland
MD RO UA: Pruth River Campaign
LV EE RU BY: Livonian campaign of Stephen Báthory
FI: First Swedish Crusade; Second Swedish Crusade
BG: Crusade of Varna; Byzantine conquest of Bulgaria
BA: Austro-Hungarian campaign in Bosnia and Herzegovina in 1878
AL: Italian invasion of Albania
TR: Siege of Constantinople@860
IT: Expedition of the Thousand; Norman conquest of southern Italy; Muslim conquest of Sicily; Ottoman invasion of Otranto
FR BE: Hundred Days
FR: Umayyad invasion of Gaul
DE: German campaign of 1813; Early Imperial campaigns in Germania
BE NL: Ten Days' Campaign
ES PT: Roman conquest of Hispania
ES: Conquest of the Canary Islands; Spanish conquest of Iberian Navarre
GB: Roman conquest of Britain; Caesar's invasions of Britain; Conquest of Wales by Edward I of England; Norman invasion of Wales
IE: Norman invasion of Ireland; Tudor conquest of Ireland
AR: Conquest of the Desert
AR UY: British invasions of the River Plate
MX: Spanish conquest of Yucatán; Pancho Villa Expedition
GD: 1983 Invasion of Grenada
PA: United States invasion of Panama
`;
