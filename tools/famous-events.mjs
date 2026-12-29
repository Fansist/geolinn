// Famous events whose kind on Wikidata is too particular to be downloaded as a
// class: church councils, conferences, laws, affairs, crises, reforms, fronts,
// and wars filed as disputes, feuds, periods or by the country alone.
// Found by going through everything dated there with 30 or more Wikipedia
// languages (December 2026).
//
// One per line: Wikipedia title (or Wikidata item) | name if different | kind,
// when not an event | tags | first year | last year | countries | other names,
// separated by ";" | what it was, when the article is about something else.
// No countries: Wikidata's. "-": nowhere in particular.
// A number after a title, "~55", sets how well known the event is, where the
// article is about something more famous (the opening of a canal).
const LIST = `
Babylonian captivity||||-597|-538|IQ IL|Babylonian Exile;Babylonian Captivity
Death of Alexander the Great ~58||||-323||IQ|Death of Alexander
Neolithic Revolution||||-10000||-|Agricultural Revolution;First Agricultural Revolution
Battle of the Allia||battle||||IT|Allia;Gallic Sack of Rome;Sack of Rome by the Gauls
Library of Alexandria ~58|Destruction of the Library of Alexandria|||-48||EG|Library of Alexandria;Burning of the Library of Alexandria;Fire of Alexandria;Burning of Alexandria|ancient library burnt in Caesar's war
Nativity of Jesus|Birth of Jesus|||-4||IL|Birth of Christ;Nativity;Nativity of Jesus;Birth of Jesus Christ
Crucifixion of Jesus||||33||IL|Crucifixion;Death of Jesus;Crucifixion of Christ;Death of Christ;Crucifixion of Jesus Christ
Edict of Milan||||313||IT|
First Council of Nicaea||||325||TR|Council of Nicaea;Nicene Council
Edict of Thessalonica||||380||GR|
Migration Period||||375|568|-|Barbarian Invasions;Barbarian Migrations;Great Migrations;Völkerwanderung
First Council of Constantinople||||381||TR|Council of Constantinople
Council of Ephesus||||431||TR|
Council of Chalcedon||||451||TR|
Second Council of Constantinople||||553||TR|
Hijrah||||622||SA|Hijra;Hegira;Hejira;Migration to Medina
Taika Reform||||645||JP|Taika Reforms
Third Council of Constantinople||||680|681|TR|
Second Council of Nicaea||||787||TR|
Viking Age||||793|1066|-|Vikings;Viking Raids;Viking Invasions;Viking Expansion;Viking Era
Q1450935 ~45|Coronation of Charlemagne|||800||IT|Crowning of Charlemagne;Charlemagne's Coronation|crowned emperor by the pope in Rome
Oaths of Strasbourg|||treaty|842||FR|
Cadaver Synod||||897||IT|Trial of Pope Formosus
Investiture Controversy||||1076|1122|DE IT|Investiture Contest;Investiture Dispute
Council of Clermont||||1095||FR|
Concordat of Worms|||treaty|1122||DE|
1268–1271 papal election||||1268|1271|IT|Longest Papal Election;Longest Conclave
Sicilian Vespers|||rebellion|1282||IT|
Federal Charter of 1291|||treaty|1291||CH|Federal Charter;Swiss Federal Charter;Founding of Switzerland
Declaration of Arbroath|||independence|1320||GB|
Golden Bull of 1356||||1356||DE|Golden Bull
Council of Constance||||1414|1418|DE|
Council of Florence||||1431|1449|IT CH|Council of Basel;Council of Ferrara
Printing press ~60|Invention of the printing press|||1440||DE|Printing Press;Gutenberg Press;Gutenberg Printing Press;Gutenberg's Printing Press|Gutenberg's movable type, in Mainz
Spanish Inquisition||||1478|1834|ES|The Spanish Inquisition;Inquisition
Age of Discovery||||1418|1620|-|Age of Exploration
Discovery of the Americas||||1492|||Discovery of America;Columbus discovers America;Discovery of the New World;Columbus reaches America
Alhambra Decree||||1492||ES|Expulsion of the Jews from Spain
1492 conclave||||1492||VA|Election of Alexander VI;Election of Pope Alexander VI;1492 papal conclave
Portuguese discovery of the sea route to India ~62|Voyage of Vasco da Gama||expedition|1497|1499|PT IN|Vasco da Gama;Vasco da Gama's Voyage;Vasco da Gama reaches India;Discovery of the Sea Route to India;First Voyage of Vasco da Gama;Vasco da Gama's Voyage to India|first voyage by sea from Europe to India
Diet of Worms||||1521||DE|Edict of Worms|Martin Luther refuses to recant
Q110473265|Siege of Milan|battle|italianwars siege|1523||IT|Siege of Milan (1523)|French siege during the Italian War of 1521–1526
English Reformation||||1534||GB|
Acts of Supremacy||||1534||GB|Act of Supremacy
Dissolution of the monasteries||||1536|1541|GB|
Scientific Revolution||||1543|1687|-|
Council of Trent||||1545|1563|IT|
Execution of Mary, Queen of Scots ~50||||1587||GB|Beheading of Mary Queen of Scots;Death of Mary Queen of Scots
Counter-Reformation||||1545|1648|-|Catholic Reformation
Union of Brest||||1596||BY|
Edict of Nantes||||1598||FR|
Jamestown ~55|Founding of Jamestown|||1607||US|Jamestown;Jamestown Settlement;Settlement of Jamestown;Jamestown Colony|first lasting English settlement in America
Defenestrations of Prague|Defenestration of Prague||thirtyyears|1618||CZ|Defenestrations of Prague;Second Defenestration of Prague;Third Defenestration of Prague
Mayflower Compact||||1620||US|
Tulip mania||||1634|1637|NL|Tulipmania;Tulip Bubble
Sakoku||||1639|1853|JP|
Execution of Charles I of England ~60|Execution of Charles I||englishcivil|1649||GB|Beheading of Charles I
Q2558636|English Interregnum|||1649|1660|GB IE|Interregnum;The Interregnum;Interregnum (England)
Stuart Restoration||||1660||GB|Restoration;English Restoration;Restoration of the Monarchy
Edict of Fontainebleau||||1685||FR|Revocation of the Edict of Nantes
Age of Enlightenment||||1685|1815|-|Enlightenment;The Enlightenment
Bill of Rights 1689||||1689||GB|English Bill of Rights
Act of Settlement 1701||||1701||GB|Act of Settlement
Acts of Union 1707||||1707||GB|Acts of Union;Act of Union;Union of England and Scotland
Pragmatic Sanction of 1713||||1713||AT|Pragmatic Sanction
Highland Clearances||||1750|1860|GB|The Clearances
South Sea Company|South Sea Bubble|||1720||GB||British stock market crash
Stamp Act 1765|||amrevolution|1765||US GB|Stamp Act
Atlantic Revolutions|||revolution|1765|1838|-|
Partitions of Poland||||1772|1795|PL LT BY UA|Partition of Poland
First Partition of Poland||||1772||PL|
Second Partition of Poland||||1793||PL|
Third Partition of Poland||||1795||PL|
Great Hurricane of 1780||||1780||BB|
Affair of the Diamond Necklace||||1784|1786|FR|Diamond Necklace Affair
First Fleet||||1787|1788|AU|
Constitutional Convention (United States)|Constitutional Convention|||1787||US|Philadelphia Convention
Constitution of the United States||||1787||US|US Constitution;United States Constitution;American Constitution;Ratification of the US Constitution
First inauguration of George Washington ~55||||1789||US|Inauguration of George Washington;George Washington's Inauguration;Washington's Inauguration
Constitution of 3 May 1791||||1791||PL LT|May 3 Constitution;Constitution of May 3
Declaration of Pillnitz|||frenchrev|1791||DE|
United States Bill of Rights||||1791||US|Bill of Rights;US Bill of Rights;American Bill of Rights
Execution of Marie Antoinette ~60|||frenchrev|1793||FR|Beheading of Marie Antoinette;Death of Marie Antoinette|queen of France guillotined
Acts of Union 1800||||1800||IE GB|
Coronation of Napoleon ~58||||1804||FR|Coronation of Napoleon I
Slave Trade Act 1807||||1807||GB|Slave Trade Act;Abolition of the Slave Trade
Grito de Dolores|||independence latamindependence|1810||MX|Cry of Dolores;Mexican Independence;Independence of Mexico
Luddites|Luddite riots|||1811|1816|GB|Luddites;Luddite Movement;Luddism
London Beer Flood||||1814||GB|
Concert of Europe||||1815|1914|-|
Independence of Brazil|||independence|1822||BR|Brazilian Independence
Monroe Doctrine||||1823||US|
Revolutions of 1830|||revolution|1830|1831|FR BE PL|
Great Game||||1830|1907|AF|The Great Game
Slavery Abolition Act 1833||||1833||GB|Slavery Abolition Act;Abolition of Slavery;Abolition of Slavery in the British Empire
Underground Railroad||||1810|1865|US|
Revolutions of 1848|||revolution|1848|1849|FR DE AT HU IT CZ DK RO|1848 Revolutions;Springtime of the Peoples;Springtime of Nations;Spring of Nations;European Revolutions of 1848
Great Exhibition||||1851||GB|Great Exhibition of 1851;Crystal Palace Exhibition
Great Stink||||1858||GB|
Emancipation reform of 1861||||1861||RU|Emancipation of the Serfs;Abolition of Serfdom in Russia
Homestead Acts||||1862||US|Homestead Act
First transcontinental railroad||||1863|1869|US|Transcontinental Railroad;Golden Spike
Gettysburg Address|||acw|1863||US|Lincoln's Gettysburg Address
Thirteenth Amendment to the United States Constitution|Thirteenth Amendment||acw|1865||US|13th Amendment;Abolition of Slavery in the United States;Abolition of Slavery;End of Slavery
Austro-Hungarian Compromise of 1867|||treaty|1867||AT HU|Austro-Hungarian Compromise;Compromise of 1867;Ausgleich
Suez Canal ~55|Opening of the Suez Canal|||1869||EG|Suez Canal|first ships through the canal, in Egypt
First Vatican Council||||1869|1870|VA|Vatican I
Ems dispatch|||francoprussian|1870||DE|Ems Telegram
Kulturkampf||||1872|1878|DE|
Long Depression||||1873|1879|-|
Congress of Berlin|||treaty|1878||DE|
Berlin Conference||||1884|1885|DE|Congo Conference;West Africa Conference;Berlin Conference of 1884
Dreyfus affair||||1894|1906|FR|
Fashoda Incident||||1898||SS|Fashoda Crisis
1903 conclave||||1903||VA|Election of Pius X;Election of Pope Pius X;1903 papal conclave
Wright Flyer|First flight of the Wright brothers|||1903||US|First Flight;Wright Brothers;Wright Flyer;Kitty Hawk;First Airplane Flight|first powered flight, at Kitty Hawk
First Moroccan Crisis||||1905|1906|MA|Tangier Crisis
Algeciras Conference||||1906||ES|
Bosnian Crisis||||1908|1909|BA|Bosnian Annexation Crisis
Tunguska event||||1908||RU|Tunguska;Tunguska Explosion
Agadir Crisis||||1911||MA|Second Moroccan Crisis
1914 conclave||||1914||VA|Election of Benedict XV;Election of Pope Benedict XV;1914 papal conclave
Panama Canal ~55|Opening of the Panama Canal|||1914||PA|Panama Canal|first ship through the canal, in Panama
Christmas truce|||ww1|1914||BE FR|Christmas Truce of 1914;World War I Christmas Truce
July Crisis|||ww1|1914||AT RS|
Western Front (World War I)|||ww1|1914|1918|FR BE DE|Western Front
Eastern Front (World War I)|||ww1|1914|1918|PL UA BY LT LV RO|Eastern Front
Italian front (World War I)|||ww1|1915|1918|IT SI AT|Italian Front;Alpine Front
Macedonian front|||ww1|1915|1918|GR MK AL RS|Salonika Front;Salonica Front;Salonika Campaign
Middle Eastern theatre of World War I|||ww1|1914|1918|IQ SY IL TR EG|Middle Eastern Theatre
Sinai and Palestine campaign||battle|ww1 campaign|1915|1918|EG IL JO SY|Sinai Campaign;Palestine Campaign
Halifax Explosion||||1917||CA|
Balfour Declaration|||ww1|1917||GB|
Revolutions of 1917–1923|||revolution|1917|1923|-|
Finnish Declaration of Independence|||independence|1917||FI|Independence of Finland;Finnish Independence
Act of Independence of Lithuania|||independence|1918||LT|Independence of Lithuania;Lithuanian Independence
Estonian Declaration of Independence|||independence|1918||EE|Independence of Estonia;Estonian Independence
Paris Peace Conference (1919–1920)|Paris Peace Conference||treaty ww1|1919|1920|FR|Versailles Conference;Paris Peace Conference of 1919
Great Molasses Flood||||1919||US|Boston Molasses Disaster;Boston Molasses Flood;Great Boston Molasses Flood
League of Nations ~55|Founding of the League of Nations|||1920||CH|League of Nations;Formation of the League of Nations;Creation of the League of Nations|first worldwide peace organisation
Nineteenth Amendment to the United States Constitution|Nineteenth Amendment|||1920||US|19th Amendment;Women's Suffrage;Womens Suffrage in the United States
Prohibition in the United States|Prohibition|||1920|1933|US|US Prohibition;Prohibition Era;American Prohibition
Great Migration (African American)|Great Migration|||1910|1970|US|
Treaty of Kars|||treaty|1921||TR|
Partition of Ireland||||1921||IE GB|Division of Ireland
Dawes Plan||||1924||DE|
Scopes trial||||1925||US|Scopes Monkey Trial;Monkey Trial
Sacco and Vanzetti||||1921|1927|US|Sacco and Vanzetti Trial
Statute of Westminster 1931||||1931||GB|Statute of Westminster
1931 China floods||||1931||CN|China Floods;Yangtze Flood
Mukden incident||||1931||CN|Manchurian Incident;918 Incident
New Deal||||1933|1939|US|
Enabling Act of 1933||||1933||DE|Enabling Act
Remilitarisation of the Rhineland||||1936||DE|Remilitarization of the Rhineland;Rhineland Crisis
Abdication of Edward VIII||||1936||GB|Abdication Crisis;Edward VIII Abdication
Anschluss||||1938||AT DE|Annexation of Austria
Munich Agreement|Munich agreement||treaty|1938||DE CZ|Munich Pact;Munich Conference;Munich Betrayal
Phoney War|||ww2|1939|1940|FR DE|Phony War;Sitzkrieg
Western Front (World War II)|||ww2|1939|1945|FR BE NL LU DE|Western Front
Operation Sea Lion|||ww2|1940||GB DE|Sea Lion;Operation Sealion
Atlantic Charter|||ww2|1941|||
Tehran Conference|||ww2|1943||IR|
Bretton Woods Conference||||1944||US|Bretton Woods;Bretton Woods Agreement
German Instrument of Surrender|||ww2|1945||DE|German Surrender;Surrender of Germany
Victory in Europe Day|||ww2|1945||-|VE Day;V-E Day
Victory over Japan Day|||ww2|1945||-|VJ Day;V-J Day
Hirohito surrender broadcast|||ww2|1945||JP|Jewel Voice Broadcast
Potsdam Agreement|||ww2 treaty|1945||DE|
United Nations Conference on International Organization|Founding of the United Nations|||1945||US|San Francisco Conference;Foundation of the United Nations;Founding of the UN;Creation of the United Nations
Nuremberg trials|||ww2|1945|1946|DE|Nuremberg Trial;Nuremberg Tribunal
International Military Tribunal for the Far East|Tokyo Trials||ww2|1946|1948|JP|Tokyo Trial;Tokyo War Crimes Trial
Division of Korea|||coldwar|1945||KR KP|
Iron Curtain|||coldwar|1945|1991|-|
Indian Independence Act 1947||||1947||IN PK|Independence of India;Indian Independence;Indian Independence Act
Truman Doctrine|||coldwar|1947||US|
McCarthyism|||coldwar|1950|1957|US|Red Scare;Second Red Scare;McCarthy Era;McCarthy Hearings;Army–McCarthy Hearings
Israeli Declaration of Independence|||independence|1948||IL|Independence of Israel;Israeli Independence;Creation of Israel;Establishment of Israel;Founding of Israel
Schuman Declaration||||1950||FR|
Great Smog of London||||1952||GB|Great Smog;London Smog;Great Smog of 1952
North Sea flood of 1953||||1953||NL GB BE|North Sea Flood;1953 Flood
Coronation of Elizabeth II||||1953||GB|Coronation of Queen Elizabeth II;Coronation of Queen Elizabeth;Queen Elizabeth's Coronation
Brown v. Board of Education||||1954||US|Brown versus Board of Education
Civil rights movement||||1954|1968|US|American Civil Rights Movement;US Civil Rights Movement
Montgomery bus boycott||||1955|1956|US|Rosa Parks;Rosa Parks Bus Boycott;Bus Boycott
Warsaw Pact|||coldwar treaty|1955||PL|Formation of the Warsaw Pact;Signing of the Warsaw Pact;Creation of the Warsaw Pact
Hundred Flowers Campaign||||1956|1957|CN|
Sputnik crisis|||coldwar|1957||US RU|Launch of Sputnik;Sputnik;Sputnik Launch
Kyshtym disaster||||1957||RU|
Little Rock Nine||||1957||US||Black students enter a school that had been for whites only
Great Leap Forward||||1958|1962|CN|
The Day the Music Died||||1959||US|Day the Music Died
Dyatlov Pass incident||||1959||RU|
Greensboro sit-ins||||1960||US|
1960 U-2 incident|||coldwar|1960||RU|U-2 Incident;U2 Incident
Berlin Wall ~60|Construction of the Berlin Wall||coldwar|1961||DE|Building of the Berlin Wall;Berlin Wall|East Germany walls off West Berlin
Apollo program|||coldwar|1961|1972|US|Project Apollo;Apollo Missions
Vostok 1|||coldwar|1961||KZ RU|First Man in Space;First Human in Space;First Person in Space;Yuri Gagarin;Gagarin;First Human Spaceflight
1958 conclave||||1958||VA|Election of John XXIII;Election of Pope John XXIII;1958 papal conclave
Second Vatican Council||||1962|1965|VA|Vatican II
1963 conclave||||1963||VA|Election of Paul VI;Election of Pope Paul VI;1963 papal conclave
March on Washington||||1963||US|March on Washington for Jobs and Freedom;I Have a Dream;I Have a Dream Speech
Civil Rights Act of 1964||||1964||US|Civil Rights Act
Voting Rights Act of 1965||||1965||US|Voting Rights Act
Selma to Montgomery marches||||1965||US|Selma March;Selma
Operation Rolling Thunder||battle|vietnam|1965|1968|VN|Rolling Thunder
Apollo 1||||1967||US|Apollo 1 Fire
Dagen H||||1967||SE|H Day
May 68||||1968||FR|May 1968;May 68 Protests;May 1968 Protests
Protests of 1968||||1968||-|1968 Protests|student and worker protests around the world
Apollo 8|||coldwar|1968||-|First Flight around the Moon
Stonewall riots||||1969||US|Stonewall;Stonewall Uprising
Woodstock||||1969||US|Woodstock Festival;Woodstock Music Festival
Apollo 13|||coldwar|1970||-|Houston We Have a Problem
1970 Bhola cyclone||||1970||BD|Bhola Cyclone
1973 oil crisis||||1973|1974|-|Oil Crisis;Oil Embargo;1973 Oil Embargo;Oil Shock
The Rumble in the Jungle|Rumble in the Jungle|||1974||CD|
Apollo–Soyuz|||coldwar|1975||-|Apollo-Soyuz Test Project
Seveso disaster||||1976||IT|
August 1978 conclave||||1978||VA|Election of John Paul I;Election of Pope John Paul I;August 1978 papal conclave
October 1978 conclave||||1978||VA|Election of John Paul II;Election of Pope John Paul II;Election of Pope Saint John Paul II;1978 Conclave;1978 Papal Conclave;October 1978 papal conclave
Three Mile Island accident||||1979||US|Three Mile Island;Three Mile Island Disaster
Iran hostage crisis||||1979|1981|IR|Tehran Hostage Crisis
Miracle on Ice||||1980||US|
Solidarity (Polish trade union)|Founding of Solidarity||coldwar|1980||PL|Solidarity;Solidarity Movement;Solidarnosc|free trade union in communist Poland
Bhopal disaster||||1984||IN|Bhopal Gas Tragedy;Bhopal
Live Aid||||1985||GB US||charity concerts in London and Philadelphia
Perestroika|||coldwar|1985|1991|RU|
Glasnost|||coldwar|1985|1991|RU|
Iran–Contra affair|||coldwar|1985|1987|US IR NI|Iran Contra;Iran Contra Scandal;Irangate
Space Shuttle Challenger disaster||||1986||US|Challenger Disaster;Challenger Explosion
Singing Revolution|||revolution coldwar|1987|1991|EE LV LT|
Black Monday (1987)|Black Monday|||1987||-|
Baltic Way|||coldwar|1989||EE LV LT|Baltic Chain
Exxon Valdez oil spill||||1989||US|Exxon Valdez
Negotiations to end apartheid in South Africa ~62|End of apartheid|||1990|1994|ZA|Apartheid;Abolition of Apartheid;Fall of Apartheid|talks that ended white minority rule
Declaration of Independence of Ukraine|||independence|1991||UA|Independence of Ukraine;Ukrainian Independence
Breakup of Yugoslavia||||1991|1992|RS HR SI BA MK ME|Dissolution of Yugoslavia;Collapse of Yugoslavia;Fall of Yugoslavia
Dissolution of Czechoslovakia||||1993||CZ SK|Velvet Divorce;Breakup of Czechoslovakia;Split of Czechoslovakia
Madrid Conference of 1991||||1991||ES|Madrid Conference
Dot-com bubble||||1995|2000|US|Dot-com Crash;Dotcom Bubble
Handover of Hong Kong||||1997||HK CN GB|Hong Kong Handover;Transfer of Hong Kong
Death of Diana, Princess of Wales||||1997||FR GB|Death of Diana;Death of Princess Diana;Princess Diana's Death
1997 Asian financial crisis||||1997|1998|TH ID KR MY|Asian Financial Crisis
Space Shuttle Columbia disaster||||2003||US|Columbia Disaster
Rose Revolution|||revolution|2003||GE|
2005 conclave||||2005||VA|Election of Benedict XVI;Election of Pope Benedict XVI;2005 papal conclave
Orange Revolution|||revolution|2004|2005|UA|
Tulip Revolution|||revolution|2005||KG|
Hurricane Katrina||||2005||US|Katrina
2008 financial crisis||||2007|2008|-|Global Financial Crisis;Financial Crisis of 2008;Financial Crisis of 2007–2008;2008 Crash
Great Recession||||2007|2009|-|
Deepwater Horizon oil spill||||2010||US|BP Oil Spill;Deepwater Horizon
Fukushima nuclear accident||||2011||JP|Fukushima;Fukushima Disaster;Fukushima Daiichi Nuclear Disaster
Smallpox ~68|Smallpox in the Americas||epidemic|1520|1800|MX PE US|Smallpox;Small Pox;Smallpox Epidemic;Smallpox Pandemic;New World Smallpox;Smallpox in the New World;1520 Mexico Smallpox Epidemic;Smallpox in Mexico|epidemics that Europeans brought to the New World
Polio ~62|Polio epidemics||epidemic|1894|1955|US SE|Polio;Polio Epidemic;Polio Outbreak;Poliomyelitis;Infantile Paralysis;New York Polio Epidemic;1916 Polio Epidemic;1952 Polio Epidemic|summer outbreaks, such as New York's in 1916
Tuberculosis ~60|White Plague||epidemic|1700|1900|GB FR US|Tuberculosis;TB;Consumption;Tuberculosis Epidemic;Great White Plague|the tuberculosis epidemic of Europe and America
Malaria ~58|Malaria epidemics||epidemic|1934|1935|LK|Malaria;Malaria Epidemic;Malaria Outbreak;Ceylon Malaria Epidemic|such as the one that struck Ceylon
Measles ~58|Measles epidemics||epidemic|1875||FJ|Measles;Measles Epidemic;Measles Outbreak;Fiji Measles Outbreak|such as the one that struck Fiji
Epidemic typhus ~54|Typhus epidemic||epidemic|1918|1922|RU UA PL|Typhus;Typhus Outbreak;Russian Typhus Epidemic;Russia Typhus Epidemic|swept Russia after the First World War
Typhoid fever ~52|Typhoid outbreaks||epidemic|1906|1907|US|Typhoid;Typhoid Fever;Typhoid Mary;Typhoid Epidemic;Typhoid Outbreak|such as those "Typhoid Mary" spread in New York
Leprosy ~50|Leprosy in medieval Europe||epidemic|1000|1300|FR GB IT|Leprosy;Leprosy Epidemic;Hansen's Disease|when towns built leper houses
Syphilis ~50|Syphilis epidemic of 1495||epidemic|1495||IT FR|Syphilis;Syphilis Epidemic;Great Pox;French Disease|first known outbreak in Europe, at Naples
Marburg virus disease ~44|1967 Marburg virus outbreak||epidemic|1967||DE RS|Marburg;Marburg Virus;Marburg Outbreak;Marburg Virus Outbreak|began in laboratories in Marburg, Frankfurt and Belgrade
1817–1824 cholera pandemic|First cholera pandemic||epidemic|1817|1824|IN BD TH ID OM IR|1817–1824 Cholera Pandemic;First Asiatic Cholera Pandemic
1826–1837 cholera pandemic|Second cholera pandemic||epidemic|1826|1837|IN RU GB FR US|1826–1837 Cholera Pandemic;Second Asiatic Cholera Pandemic;1832 Cholera Epidemic
1846–1860 cholera pandemic ~66|Third cholera pandemic||epidemic|1846|1860|IN RU GB US|Cholera;Cholera Pandemic;Cholera Epidemic;Cholera Outbreak;Asiatic Cholera;1846–1860 Cholera Pandemic
1863–1875 cholera pandemic|Fourth cholera pandemic||epidemic|1863|1875|IN SA EG RU|1863–1875 Cholera Pandemic
1881–1896 cholera pandemic|Fifth cholera pandemic||epidemic|1881|1896|IN EG RU DE|1881–1896 Cholera Pandemic
1899–1923 cholera pandemic|Sixth cholera pandemic||epidemic|1899|1923|IN RU EG|1899–1923 Cholera Pandemic
Second plague pandemic|||epidemic|1340|1880|-|Second Plague;Second Pandemic
Third plague pandemic|||epidemic|1855|1945|CN IN|Third Plague;Third Pandemic;Modern Plague
1889–1890 pandemic|1889–1890 flu pandemic||epidemic|1889|1890|RU FR DE GB US|1889–1890 Pandemic;Russian Flu;Russian Flu Pandemic;Asiatic Flu;1889 Flu Pandemic;1889 Russian Flu
Cocoliztli epidemics|||epidemic|1545|1581|MX|Cocoliztli;Cocoliztli Epidemic;Cocolitzli;Cocoliztli Epidemic of 1545
Sweating sickness|||epidemic|1485|1551|GB|English Sweat;English Sweating Sickness;Sweating Sickness Epidemic
Dancing plague of 1518|||epidemic|1518||FR|Dancing Plague;Dancing Mania;Dance Epidemic of 1518;Dancing Epidemic;Strasbourg Dancing Plague
1847 North American typhus epidemic|||epidemic|1847|1848|CA US|Ship Fever
Lower Mississippi Valley yellow fever epidemic of 1878|1878 yellow fever epidemic||epidemic|1878||US|Lower Mississippi Valley Yellow Fever Epidemic of 1878;Memphis Yellow Fever;Memphis Yellow Fever Epidemic
1925 serum run to Nome|||epidemic|1925||US|Nome Serum Run;Diphtheria;Diphtheria Epidemic;Diphtheria Outbreak;Nome Diphtheria Epidemic;Great Race of Mercy|sled dogs, Balto among them, raced a cure for diphtheria to Alaska
1976 Philadelphia Legionnaires' disease outbreak ~44|||epidemic|1976||US|Legionnaires' Disease;Legionnaires;Legionnaires' Disease Outbreak;Legionnaires' Outbreak
United Kingdom BSE outbreak ~50|Mad cow disease outbreak||epidemic|1986|1998|GB|Mad Cow Disease;Mad Cow;BSE;Bovine Spongiform Encephalopathy;United Kingdom BSE Outbreak
2001 United Kingdom foot-and-mouth outbreak ~46|||epidemic|2001||GB|Foot and Mouth Disease;Foot and Mouth;Foot-and-Mouth Outbreak;Hoof and Mouth Disease
1998–1999 Malaysia Nipah virus outbreak ~44|||epidemic|1998|1999|MY SG|Nipah;Nipah Virus;Nipah Outbreak;Nipah Virus Outbreak
West Nile virus in the United States ~44|1999 West Nile virus outbreak||epidemic|1999||US|West Nile Virus;West Nile;West Nile Fever;West Nile Virus Outbreak;West Nile Virus Epidemic|began in New York
Opioid epidemic|||epidemic|1999||US CA|Opioid Crisis;Opioids;Fentanyl Crisis;Opioid Epidemic in the United States
MERS outbreak|||epidemic|2012||SA KR|MERS;MERS Epidemic;Middle East Respiratory Syndrome;Middle East Respiratory Syndrome Outbreak;Camel Flu
2022–2023 mpox outbreak|||epidemic|2022|2023|GB US ES|Monkeypox;Monkey Pox;Mpox;Monkeypox Outbreak;Mpox Outbreak;Monkeypox Epidemic
2019 Samoa measles outbreak|||epidemic|2019|2020|WS|Samoa Measles Outbreak
2013–2014 chikungunya outbreak ~42|||epidemic|2013|2014|-|Chikungunya;Chikungunya Outbreak;Chikungunya Epidemic
1993 Four Corners hantavirus outbreak|||epidemic|1993||US|Four Corners Hantavirus;Hantavirus;Hantavirus Outbreak
Scarlet fever ~52|Scarlet fever pandemic||epidemic|1820|1880|GB US DE|Scarlet Fever;Scarlet Fever Epidemic;Scarlet Fever Outbreak;Scarlatina|killed many children in Europe and North America
Rubella ~48|1964–1965 rubella epidemic||epidemic|1964|1965|US|Rubella;Rubella Epidemic;Rubella Outbreak;German Measles|the last great one in the United States
Whooping cough ~48|Whooping cough epidemics||epidemic|2012||US|Whooping Cough;Whooping Cough Epidemic;Whooping Cough Outbreak;Pertussis;Pertussis Epidemic|such as Washington State's
Lassa fever ~44|2018 Nigeria Lassa fever outbreak||epidemic|2018||NG|Lassa;Lassa Fever;Lassa Fever Epidemic;Lassa Fever Outbreak;Lassa Virus|the largest known until then
Hepatitis A ~46|1988 Shanghai hepatitis A epidemic||epidemic|1988||CN|Hepatitis;Hepatitis A;Hepatitis Epidemic;Hepatitis Outbreak;Hepatitis A Epidemic;Shanghai Hepatitis Epidemic|some 300,000 people fell ill from eating raw clams
Russo-Turkish War (1877–1878)|Russo-Turkish War of 1877–1878|war|independence-|1877|1878|BG RO TR GE AM|Russo-Turkish War;Russo-Turkish War of 1877-1878;Tenth Russo-Turkish War;Bulgarian War of Liberation;Bulgarian War of Independence;Liberation of Bulgaria
Ten-Day War||war|independence|1991|1991|SI|Slovenian War of Independence;Slovenian Independence War;10 Day War
Latvian War of Independence||war|independence|1918|1920|LV|Latvian Liberation War
Revolt of the Batavi||war|rebellion|69|70|NL DE|Batavian Rebellion;Batavian Revolt;Revolt of Civilis
Warring States period ~55||war||-475|-221|CN|Warring States;Warring States Era;Warring States Wars;Wars of the Warring States
Second Fitna||war|civilwar|680|692|SA IQ SY|Second Islamic Civil War;Second Muslim Civil War
Early Muslim conquests||war||622|750|SA IQ SY EG IR LY TN DZ MA ES PT|Muslim Conquests;Arab Conquests;Islamic Conquests;Arab Muslim Conquests;Muslim Expansion;Islamic Expansion
Three Kingdoms ~50|Three Kingdoms period|war|threekingdoms|184|280|CN|Three Kingdoms;Three Kingdoms War;Three Kingdoms Wars;War of the Three Kingdoms;Chinese Three Kingdoms
Guelphs and Ghibellines ~50||war||1125|1392|IT|Guelphs vs Ghibellines;Guelph–Ghibelline Wars;War of the Guelphs and Ghibellines
Moroccan–Portuguese conflicts||war||1415|1769|MA|Moroccan–Portuguese Wars;Portuguese–Moroccan War;Moroccan–Portuguese War
Sengoku period ~52||war||1467|1615|JP|Sengoku;Sengoku Jidai;Sengoku Era;Sengoku Wars;Japanese Warring States;Japanese Warring States Period;Warring States Period of Japan
Rough Wooing||war||1543|1551|GB|Eight Years' War of Scotland;War of the Rough Wooing
Spanish–Moro conflict||war||1565|1898|PH|Spanish–Moro Wars;Spanish–Moro War
Anglo-French War (1627–1629)||war||1627|1629|FR|Anglo-French War;Anglo-French War of 1627
Three Hundred and Thirty Five Years' War||war||1651|1986|GB|335 Years' War;335 Year War;335 Years War;Dutch–Scilly War
Sino-Russian border conflicts||war||1652|1689|RU CN|Sino-Russian Border War;Russo-Manchu War;Sino-Russian War
Kettle War||war||1784|1784|NL BE|
Mfecane||war||1815|1840|ZA LS SZ ZW MZ|Difaqane;Lifaqane;The Crushing
1838 Mormon War||war||1838|1838|US|Missouri Mormon War;Mormon War;Mormon War of 1838
Bleeding Kansas||war|civilwar|1854|1859|US|Bloody Kansas;Border War;Kansas–Missouri Border War
Åland War||war||1854|1856|FI|Aland War
Utah War||war||1857|1858|US|Utah Expedition;Buchanan's Blunder;Mormon War of 1857;Mormon Rebellion
Second French intervention in Mexico||war||1861|1867|MX|French Intervention in Mexico;Franco-Mexican War;French Invasion of Mexico;Mexican–French War;War of the French Intervention;Maximilian Affair
Qing reconquest of Xinjiang||war||1876|1878|CN|Reconquest of Xinjiang
Lincoln County War||war||1878|1878|US|
Johnson County War||war||1889|1893|US|War on Powder River;Wyoming Range War
Anglo-Aro War||war||1901|1902|NG|Aro War;Aro Expedition
Unification of Saudi Arabia||war||1902|1932|SA|Saudi Unification;Saudi War of Unification
Sochi conflict||war||1918|1919|GE RU|Georgian–Volunteer Army War
Heimosodat||war||1918|1922|FI RU EE|Kinship Wars;Kindred Nations Wars;Finnish Kinship Wars
Iraqi Revolt||war|rebellion independence|1920|1920|IQ|Great Iraqi Revolution;1920 Iraqi Revolt;Iraqi Revolution of 1920;Iraqi War of Independence
Saudi conquest of Hejaz||war||1924|1925|SA|Hejaz War;Second Saudi–Hashemite War;Hejaz–Nejd War;Conquest of the Hejaz
Great Syrian Revolt||war|rebellion independence|1925|1927|SY LB|Druze War;Syrian Revolt;Druze Revolt;Syrian War of Independence;Great Druze Revolt;Syrian Revolution of 1925
Ikhwan revolt||war|rebellion|1927|1930|SA KW IQ|Ikhwan Rebellion
January 28 incident||battle||1932|1932|CN|Shanghai Incident;First Battle of Shanghai;Shanghai War of 1932;January 28 Shanghai Incident
First Taiwan Strait Crisis||battle|coldwar|1954|1955|TW CN|
Cod Wars||war||1958|1976|IS GB|Cod War;First Cod War;Second Cod War;Third Cod War;Icelandic Cod Wars;Anglo-Icelandic Cod Wars
Bizerte crisis||battle|coldwar|1961|1961|TN|Bizerta Crisis;Bizerte;Bizerte War
Lobster War||war||1961|1963|BR|Lobster Operation
Nathu La and Cho La clashes||battle|coldwar|1967|1967|IN CN|Nathu La;Cho La;Sino-Indian War of 1967;1967 Sino-Indian War
The Troubles||war|civilwar|1968|1998|GB IE|Troubles;Northern Ireland Conflict;Irish Troubles;Northern Irish Troubles;Northern Ireland Troubles
Gombe Chimpanzee War ~40||war||1974|1978|TZ|Chimpanzee War;Chimp War;Gombe War;Four-Year War of Gombe
Siachen conflict||war||1984|2003|IN PK|Siachen War;Siachen Glacier Conflict
Mauritania–Senegal Border War||war||1989|1991|MR SN|Senegal–Mauritania Border War;Senegal River War
Chiapas conflict||war|rebellion|1994||MX|Zapatista Uprising;Zapatista Rebellion;Zapatista War;EZLN Uprising;Zapatistas
Caprivi conflict||war||1994|1999|NA|Caprivi War
Cola wars|||never|1975||US|Cola War
Turbot War||war||1995|1995|CA|Halibut War
Third Taiwan Strait Crisis||event||1995|1996|TW CN|
Batken conflict||war||1999|1999|KG|Batken War
Insurgency in the Preševo Valley||war||1999|2001|RS|Preševo Valley Conflict;Presevo Valley Conflict
Castle Hill convict rebellion||event|rebellion|1804||AU|Castle Hill Rebellion;Second Battle of Vinegar Hill;Castle Hill Uprising
Chesapeake–Leopard affair||battle|naval|1807||US|Chesapeake Affair
Newport Rising||event|rebellion|1839||GB|Chartist Uprising;Newport Uprising
31 January 1891 revolt||event|rebellion|1891||PT|Porto Revolt;Oporto Revolt
Theriso revolt||event|rebellion|1905||GR|
Malissori uprising||event|rebellion|1911||AL|Albanian Revolt of 1911
Battle for Lake Tanganyika||battle|naval ww1|1915|1916|TZ CD|Lake Tanganyika;Battle of Lake Tanganyika
British campaign in the Baltic (1918–1919)||battle|naval russiancivil|1918|1919|EE LV RU|British Campaign in the Baltic
Patrona Halil revolt||event|rebellion|1730||TR|Patrona Halil Uprising
Revolt of the Comuneros (New Granada)||event|rebellion|1781||CO|Comuneros Revolt;Comunero Revolt
Cordobazo||event|rebellion|1969||AR|Cordoba Uprising
`;

const number = (s) => (s === '' || s == null ? undefined : Number(s));
const LINES = LIST.trim().split('\n');
export const MORE_EVENT_LINES = LINES.length;
export const MORE_EVENTS = Object.fromEntries(LINES.map((line) => {
  const [head, name, kind, tags, start, end, ccs, aliases, desc] = line.split('|');
  const [, title, fame] = /^(.*?)(?: ~(\d+))?$/.exec(head);
  const e = { kind: kind || 'event', name: name || title, tags, start: number(start), end: number(end), only: ccs, fame: number(fame), desc, aliases: aliases ? aliases.split(';') : [] };
  return [title, Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined && v !== ''))];
}));
