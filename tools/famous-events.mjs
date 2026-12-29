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
// article is about something more famous (the opening of a canal). A first or
// last year "?" says that it has none, whatever Wikidata has.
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
Printing press ~60|Invention of the printing press|||1440||DE|Printing Press;Gutenberg Press;Gutenberg Printing Press;Gutenberg's Printing Press;Gutenberg Bible;Printing;Movable Type;Gutenberg Invents the Printing Press|Gutenberg's movable type, in Mainz
Spanish Inquisition||||1478|1834|ES|The Spanish Inquisition;Inquisition
Age of Discovery||||1418|1620|-|Age of Exploration
Discovery of the Americas||||1492|||Discovery of America;Columbus discovers America;Discovery of the New World;Columbus reaches America
Alhambra Decree||||1492||ES|Expulsion of the Jews from Spain
1492 conclave||||1492||VA|Election of Alexander VI;Election of Pope Alexander VI;1492 papal conclave
Portuguese discovery of the sea route to India ~62|Voyage of Vasco da Gama||expedition|1497|1499|PT IN|Vasco da Gama;Vasco da Gama's Voyage;Vasco da Gama reaches India;Discovery of the Sea Route to India;First Voyage of Vasco da Gama;Vasco da Gama's Voyage to India|first voyage by sea from Europe to India
Diet of Worms||||1521||DE|Edict of Worms|Martin Luther refuses to recant
Q110473265|Siege of Milan|battle|italianwars siege|1523||IT|Siege of Milan (1523)|French siege during the Italian War of 1521–1526
English Reformation||||1534||GB|Break with Rome;Henry VIII Breaks with Rome;Henry VIII's Break with Rome;Founding of the Church of England;Church of England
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
Wright Flyer|First flight of the Wright brothers|||1903||US|First Flight;Wright Brothers;Wright Flyer;Kitty Hawk;First Airplane Flight;Airplane;Plane;Invention of the Airplane;Invention of the Plane;Invention of the Aeroplane;Invention of Airplanes;Invention of Flight;First Plane;First Airplane;Wright Brothers First Flight;Wright Brothers' Flight|first powered flight, at Kitty Hawk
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
Vostok 1|||coldwar|1961||KZ RU|First Man in Space;First Human in Space;First Person in Space;Yuri Gagarin;Gagarin;First Human Spaceflight;Yuri Gagarin's Flight;Gagarin's Flight;Flight of Yuri Gagarin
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
Negotiations to end apartheid in South Africa ~62|End of apartheid|||1990|1994|ZA|Apartheid;Abolition of Apartheid;Fall of Apartheid;Release of Nelson Mandela;Release of Mandela;Nelson Mandela Freed;Mandela Freed;Mandela's Release;Nelson Mandela's Release|talks that ended white minority rule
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
Big Bang ~58||||?||-||beginning of the universe, 13.8 billion years ago
Cretaceous–Paleogene extinction event ~60|Extinction of the dinosaurs|||?||-|Dinosaurs;Dinosaur Extinction;Death of the Dinosaurs;Dinosaurs Go Extinct;K-T Extinction;Chicxulub Impact;Asteroid Impact;Asteroid That Killed the Dinosaurs|an asteroid struck 66 million years ago
Control of fire by early humans ~60|Discovery of fire|||?||-|Fire;Control of Fire;Mastery of Fire;Making Fire|hundreds of thousands of years ago
Early human migrations ~54||||?||-|Out of Africa;Humans Leave Africa;Migration out of Africa;Human Evolution;Evolution of Humans;Human Migration
Stone Age ~56||||?||-|Prehistory
Last Glacial Period ~57|Last ice age|||?|-9700|-|Ice Age;Ice Ages;End of the Ice Age|ended some 11,700 years ago
Domestication of the horse||||-3500||KZ|Taming of the Horse;Domestication of Horses;Horse Domestication
Wheel ~60|Invention of the wheel|||-3500||IQ|The Wheel|first seen in Mesopotamia and eastern Europe
Bronze Age ~56||||-3300|-1200|-|
History of writing ~59|Invention of writing|||-3200||IQ EG|Writing;Cuneiform;Invention of Cuneiform;First Writing|cuneiform in Sumer, then hieroglyphs in Egypt
Stonehenge ~55|Building of Stonehenge|||-3000|-1600|GB||stone circle in southern England
Great Pyramid of Giza ~60|Building of the Great Pyramid|||-2600|-2560|EG|Building of the Pyramids;Pyramids;Pyramids of Giza;Great Pyramid;Great Pyramid of Giza;Building of the Great Pyramid of Giza;Building of the Pyramids of Giza;Egyptian Pyramids;Building of the Egyptian Pyramids|tomb of the pharaoh Khufu, at Giza
Code of Hammurabi ~58||||-1755||IQ|Hammurabi's Code;Hammurabi Code;Law of Hammurabi
The Exodus ~58||||?||EG|Exodus from Egypt;Parting of the Red Sea;Crossing of the Red Sea;Moses Parting the Red Sea;Exodus of the Israelites|the Israelites leave Egypt, in the Bible
Late Bronze Age collapse ~56||||-1200|-1150|GR TR SY EG|Bronze Age Collapse;Collapse of the Bronze Age;Sea Peoples
Iron Age ~55||||-1200|-550|-|
Classical antiquity ~53||||-800|500|-|Classical Period;Classical Era;Classical Age
Ancient Olympic Games ~58||||-776|393|GR|Ancient Olympics;First Olympics;First Olympic Games;Olympics;Olympic Games;First Ancient Olympics
The Buddha ~54|Birth of the Buddha|||-563||NP|Birth of Buddha;Birth of Siddhartha Gautama;Founding of Buddhism;Birth of Buddhism;Enlightenment of the Buddha;Buddha's Enlightenment;Rise of Buddhism|founder of Buddhism, born at Lumbini
Conflict of the Orders||||-500|-287|IT|Struggle of the Orders
Trial of Socrates||||-399||GR|Death of Socrates;Execution of Socrates;Socrates' Trial
Hellenistic period ~48||||-323|-30|-|Hellenistic Age;Hellenistic Era
Great Wall of China ~60|Building of the Great Wall of China|||-221|1644|CN|Great Wall of China;Great Wall;Building of the Great Wall|begun under the first emperor, finished by the Ming
Silk Road ~60||||-130|1453|CN|Silk Route;Opening of the Silk Road;Silk Roads
First Triumvirate ~54||||-60|-53|IT|Triumvirate
Second Triumvirate ~50||||-43|-32|IT|
Death of Cleopatra ~56||||-30||EG|Cleopatra's Death;Death of Antony and Cleopatra
Pax Romana ~56||||-27|180|IT|Roman Peace;Golden Age of Rome
Last Supper ~58||||33||IL|The Lord's Supper
Resurrection of Jesus ~60||||33||IL|Resurrection of Christ;Resurrection;Jesus' Resurrection;First Easter;Easter
Apostolic Age ~56|Rise of Christianity|||33|100|IL TR IT|Founding of Christianity;Birth of Christianity;Spread of Christianity;Christianity;Apostolic Age;Early Christianity|the first Christian communities, from Judea to Rome
Constantine the Great and Christianity ~56|Conversion of Constantine|||312||IT|Constantine's Conversion;Constantine Converts to Christianity;Conversion of Constantine the Great;Christianization of Rome;Christianization of the Roman Empire;Conversion of Rome to Christianity|first Christian emperor of Rome
Sack of Rome (410) ~60||battle|siege|410||IT|Visigothic Sack of Rome;Sack of Rome by the Visigoths;Sack of Rome by Alaric;Sack of Rome in 410;Alaric's Sack of Rome
Sack of Rome (455)||battle|siege|455||IT|Vandal Sack of Rome;Sack of Rome by the Vandals;Sack of Rome in 455
Sack of Rome (546)||battle|siege|546||IT|Gothic Sack of Rome;Sack of Rome in 546;Totila's Sack of Rome
Middle Ages ~60||||476|1500|-|Medieval Times;Medieval Period;Medieval Era;Medieval Age
Early Middle Ages ~55||||476|1000|-|Dark Ages;Dark Age
Year of the Elephant ~56|Birth of Muhammad|||570||SA|Birth of the Prophet Muhammad;Muhammad's Birth;Year of the Elephant;Birth of the Prophet|born at Mecca in the Year of the Elephant
Muhammad's first revelation ~57||||610||SA|Founding of Islam;Rise of Islam;Birth of Islam;Beginning of Islam;Islam;Revelation of the Quran;First Revelation;Origin of Islam
Spread of Islam ~57||||610|1500|-|Expansion of Islam;Islamic Expansion
Constitution of Medina ~48|||treaty|622||SA|Charter of Medina
Succession to Muhammad ~56|Death of Muhammad|||632||SA|Death of the Prophet Muhammad;Muhammad's Death;Succession to Muhammad;Death of the Prophet;Sunni-Shia Split;Shia-Sunni Split;Split of Sunni and Shia|the quarrel over who should follow him split Sunni and Shia
Islamic Golden Age ~58||||786|1258|IQ|Golden Age of Islam
Lindisfarne ~56|Raid on Lindisfarne|battle||793||GB|Viking Raid on Lindisfarne;Lindisfarne;Lindisfarne Raid;Sack of Lindisfarne;Attack on Lindisfarne;Viking Attack on Lindisfarne|Vikings plunder an English monastery
Gunpowder ~59|Invention of gunpowder|||850||CN||by Chinese alchemists looking for an elixir of life
Christianization of Poland|Baptism of Poland|||966||PL|Christianisation of Poland;Christianization of Poland
Christianization of Kievan Rus' ~54||||988||UA RU BY|Baptism of Rus;Baptism of Rus';Baptism of Kievan Rus;Baptism of Kiev;Christianization of Russia;Baptism of Russia;Christianization of Rus
Congress of Gniezno||||1000||PL|
Norse settlement of North America ~58|Viking discovery of America|||1000||CA GL|Vikings in America;Vikings Discover America;Leif Erikson;Leif Erikson Discovers America;Norse Colonization of North America;Viking Settlement of North America;Vinland;Discovery of Vinland;Vikings Reach America;Norse Settlement of North America|Leif Erikson's Norsemen reach Newfoundland
Compass ~55|Invention of the compass|||1040||CN|Magnetic Compass|first used to find the way in Song China
Domesday Book ~54||||1086||GB|Doomsday Book
Thomas Becket ~55|Murder of Thomas Becket||assassination|1170||GB|Assassination of Thomas Becket;Death of Thomas Becket;Murder of Becket;Assassination of Becket;Martyrdom of Thomas Becket|archbishop killed in Canterbury Cathedral
Erfurt latrine disaster ~44||||1184||DE|Erfurter Latrinensturz
Genghis Khan ~54|Death of Genghis Khan|||1227||CN|Genghis Khan's Death|founder of the Mongol Empire
Pax Mongolica ~50||||1250|1350|-|Mongol Peace
The Travels of Marco Polo ~59|Marco Polo's journey to China||expedition|1271|1295|IT CN|Marco Polo;Marco Polo's Travels;Travels of Marco Polo;Marco Polo Travels to China;Marco Polo's Journey;Marco Polo in China;Marco Polo's Expedition;Marco Polo Reaches China|Venetian merchant at the court of Kublai Khan
Little Ice Age ~52||||1303|1850|-|
Avignon Papacy ~54||||1309|1377|FR|Avignon Popes;Babylonian Captivity of the Papacy
Western Schism ~52||||1378|1417|IT FR|Great Western Schism;Papal Schism;Schism of 1378
St. Elizabeth's flood (1421)|St. Elizabeth's flood|||1421||NL|Saint Elizabeth's Flood;St. Elizabeth's Flood of 1421
Trial of Joan of Arc ~61||||1431||FR|Joan of Arc;Execution of Joan of Arc;Death of Joan of Arc;Burning of Joan of Arc;Joan of Arc Burned at the Stake
Witch trials in the early modern period ~58|Witch trials|||1450|1750|-|Witch Hunts;Witch Hunt;European Witch Trials;Witch Burnings;Witch Burning;Witch Trial;Witch Trials of Early Modern Europe
Princes in the Tower||||1483||GB|Disappearance of the Princes in the Tower
Spanish Golden Age ~50||||1492|1681|ES|Golden Age of Spain
Discovery of Brazil ~55||||1500||BR|Portuguese Discovery of Brazil;Cabral Reaches Brazil;Cabral Discovers Brazil
Anne Boleyn ~56|Execution of Anne Boleyn|||1536||GB|Death of Anne Boleyn;Beheading of Anne Boleyn;Anne Boleyn's Execution|second wife of Henry VIII
Copernican Revolution ~57||||1543||PL|Heliocentrism;Copernican Theory;Heliocentric Theory
Elizabethan era ~54||||1558|1603|GB|Elizabethan Age
Act of Abjuration||||1581||NL|Plakkaat van Verlatinghe;Dutch Declaration of Independence
Roanoke Colony ~56||||1585|1590|US|Lost Colony of Roanoke;Lost Colony;Roanoke;Disappearance of the Roanoke Colony;Disappearance of Roanoke;Roanoke Island
Dutch Golden Age ~52||||1588|1672|NL|Golden Age of the Netherlands
Time of Troubles ~54||||1598|1613|RU|
Edo period ~48||||1603|1868|JP|Tokugawa Period;Edo Era
Union of the Crowns||||1603||GB|Union of the Scottish and English Crowns
Telescope ~56|Invention of the telescope|||1608||NL||by Dutch spectacle makers; Galileo soon turned one on the sky
Galileo affair ~57||||1610|1633|IT|Trial of Galileo;Galileo's Trial;Galileo Trial
Thanksgiving (United States) ~57|First Thanksgiving|||1621||US|Thanksgiving|shared by the Pilgrims and the Wampanoag at Plymouth
Taj Mahal ~54|Building of the Taj Mahal|||1632|1653|IN||Shah Jahan's tomb for his wife, at Agra
Golden Age of Piracy ~56||||1650|1730|-|Piracy;Pirates;Age of Piracy
Government reform of Peter the Great ~50|Reforms of Peter the Great|||1682|1725|RU|Peter the Great's Reforms;Petrine Reforms;Westernization of Russia
Philosophiæ Naturalis Principia Mathematica ~58|Discovery of gravity|||1687||GB|Gravity;Newton Discovers Gravity;Law of Gravity;Newton's Laws of Motion;Newton's Laws;Newton's Principia;Principia Mathematica;Principia;Theory of Gravity;Law of Universal Gravitation|Isaac Newton's laws, in his Principia
Q1192494 ~52|Mississippi Bubble|||1720||FR US|Mississippi Company;Mississippi Scheme|John Law's trading company crashed in Paris
First Great Awakening||||1730|1755|US GB|Great Awakening
Kite experiment ~59|Franklin's kite experiment|||1752||US|Discovery of Electricity;Electricity;Kite Experiment;Benjamin Franklin's Kite Experiment;Benjamin Franklin Discovers Electricity;Franklin's Kite;Franklin Discovers Electricity|Benjamin Franklin shows that lightning is electricity
Watt steam engine ~60|Invention of the steam engine|||1712|1776|GB|Steam Engine;Watt's Steam Engine;James Watt's Steam Engine;Watt Steam Engine;Steam Power|Newcomen's engine, made far better by James Watt
Gordon Riots||||1780||GB|
Second Great Awakening ~48||||1790|1840|US|
Romanticism ~52||||1790|1850|-|Romantic Era;Romantic Period
Cotton gin ~54|Invention of the cotton gin|||1793||US|Eli Whitney's Cotton Gin|by Eli Whitney
Smallpox vaccine ~60|First vaccine|||1796||GB|Vaccine;Vaccination;Vaccines;Invention of Vaccines;Invention of the Vaccine;Smallpox Vaccine;Invention of the Smallpox Vaccine;First Vaccination;Discovery of Vaccines;Invention of Vaccination|Edward Jenner's, against smallpox
Rosetta Stone ~59|Discovery of the Rosetta Stone|||1799||EG|Rosetta Stone;Decipherment of the Rosetta Stone;Deciphering the Rosetta Stone;Decipherment of Hieroglyphs|the key to reading Egyptian hieroglyphs
Voltaic pile ~54|Invention of the battery|||1800||IT|Battery;Electric Battery;Voltaic Pile;Invention of the Electric Battery|by Alessandro Volta
Bourbon Restoration in France ~52||||1814|1830|FR|Bourbon Restoration;French Restoration;Restoration of the Bourbons
Principality of Elba ~59|Exile of Napoleon to Elba|||1814|1815|IT|Exile of Napoleon;Napoleon's Exile;Napoleon Exiled to Elba;Napoleon's Exile to Elba;Abdication of Napoleon;Fall of Napoleon;Elba|he escaped after ten months, for the Hundred Days
Year Without a Summer ~56||||1816||-|Year with No Summer
Missouri Compromise||||1820||US|
Death of Napoleon ~58||||1821||SH|Napoleon's Death;Death of Napoleon Bonaparte
View from the Window at Le Gras ~58|Invention of photography|||1826||FR|Photography;First Photograph;Camera;Invention of the Camera;First Photo;First Picture;View from the Window at Le Gras|the first photograph, by Nicéphore Niépce
Reform Act 1832||||1832||GB|Great Reform Act;First Reform Act;Reform Act;Great Reform Act of 1832
Tolpuddle Martyrs||||1834||GB|
Great Trek||||1835|1846|ZA|
Victorian era ~58||||1837|1901|GB|Victorian Age;Victorian Period;Victorian Times;Victorian England
Panic of 1837||||1837||US|
Telegraphy ~57|Invention of the telegraph|||1837||GB US|Telegraph;Morse Code;Invention of Morse Code;First Telegraph;Electric Telegraph|Cooke and Wheatstone in Britain, Morse in America
Coronation of Queen Victoria ~55||||1838||GB|Queen Victoria's Coronation;Coronation of Victoria
La Amistad ~55|Amistad revolt||rebellion|1839||CU US|Amistad;La Amistad;Amistad Mutiny;Amistad Slave Revolt;Amistad Case;Amistad Rebellion|captive Africans took over the ship that carried them
Penny Black ~54||||1840||GB|First Postage Stamp;First Stamp;Invention of the Postage Stamp
Texas annexation||||1845||US|Annexation of Texas;Texas Statehood
Anesthesia ~54|Discovery of anesthesia|||1846||US|Anesthesia;Anaesthesia;Discovery of Anaesthesia;Invention of Anesthesia;Invention of Anaesthesia|first public operation under ether, in Boston
Seneca Falls Convention||||1848||US|Women's Rights Convention
The Communist Manifesto ~59||||1848||GB DE|Communist Manifesto;Birth of Communism;Communism;Rise of Communism
Compromise of 1850||||1850||US|
Kansas–Nebraska Act||||1854||US|
Panic of 1857||||1857||US|
Dred Scott v. Sandford ~56||||1857||US|Dred Scott Decision;Dred Scott;Dred Scott Case
Transatlantic telegraph cable ~54|First transatlantic telegraph cable|||1858||IE CA GB US|Transatlantic Cable;Atlantic Cable;Transatlantic Telegraph;First Transatlantic Cable|laid between Ireland and Newfoundland
Carrington Event ~56||||1859||-|Carrington;Solar Storm of 1859;Carrington Solar Storm;Solar Storm
On the Origin of Species ~60|Publication of On the Origin of Species|||1859||GB|Theory of Evolution;Evolution;On the Origin of Species;Origin of Species;Darwin's Theory of Evolution;Darwin's Theory;Discovery of Evolution;Natural Selection|Charles Darwin's theory of evolution
Drake Well ~53|First oil well|||1859||US|Discovery of Oil;Drake Well;Oil Discovery;Drake Oil Well|drilled by Edwin Drake in Pennsylvania
Ordinance of Secession ~55|Secession of the Southern states|||1860|1861|US|Secession;Secession of South Carolina;Southern Secession;Secession Crisis;Secession of the South;South Carolina Secedes|eleven states left the Union before the Civil War
New York City draft riots||||1863||US|New York Draft Riots;Draft Riots;NYC Draft Riots
Juneteenth ~58||||1865||US|
Dynamite ~55|Invention of dynamite|||1867||DE SE||by Alfred Nobel
Canadian Confederation||||1867||CA|Confederation of Canada;Birth of Canada;Founding of Canada;Canadian Independence;Independence of Canada;British North America Act
Impeachment of Andrew Johnson||||1868||US|
Periodic table ~56|Invention of the periodic table|||1869||RU|Discovery of the Periodic Table;Mendeleev's Periodic Table|by Dmitri Mendeleev
Second Industrial Revolution ~54||||1870|1914|-|
Gilded Age ~54||||1870|1900|US|
Belle Époque ~48||||1871|1914|FR|Belle Epoque
Panic of 1873 ~50||||1873||US|
Great Eastern Crisis ~44||||1875|1878|BA BG RS TR|Eastern Crisis
Invention of the telephone ~60||||1876||US|Telephone;First Telephone Call;First Phone Call;Phone;Invention of the Phone|patented by Alexander Graham Bell
Incandescent light bulb ~61|Invention of the light bulb|||1879||US|Light Bulb;Lightbulb;Electric Light;Edison's Light Bulb;Edison Invents the Light Bulb;Invention of Electric Light|the first that lasted, by Thomas Edison
Tay Bridge disaster||||1879||GB|
Benz Patent-Motorwagen ~60|Invention of the car|||1886||DE|Car;Cars;Automobile;First Car;Invention of the Automobile;First Automobile;Benz Patent-Motorwagen;Invention of the Motor Car|Karl Benz's three-wheeler, in Mannheim
Statue of Liberty ~57|Unveiling of the Statue of Liberty|||1886||US|Statue of Liberty;Building of the Statue of Liberty;Opening of the Statue of Liberty;Dedication of the Statue of Liberty|a gift from France, in New York Harbor
1887 Yellow River flood||||1887||CN|Yellow River Flood
Eiffel Tower ~58|Building of the Eiffel Tower|||1887|1889|FR|Opening of the Eiffel Tower|for the World's Fair in Paris
Lei Áurea|Abolition of slavery in Brazil|||1888||BR|Golden Law;Lei Áurea
Johnstown Flood||||1889||US|
Land Rush of 1889 ~53|Oklahoma Land Rush|||1889||US|Land Rush of 1889;Oklahoma Land Run;Land Run of 1889;Oklahoma Land Run of 1889
Homestead strike||||1892||US|
Panic of 1893||||1893||US|
Pullman Strike||||1894||US|
Montparnasse derailment ~46||||1895||FR|Montparnasse Train Wreck;Paris Train Wreck of 1895
X-ray ~58|Discovery of X-rays|||1895||DE|X-rays;Invention of the X-ray;X-ray;First X-ray;Discovery of the X-ray|by Wilhelm Röntgen
Invention of radio ~57||||1895||IT GB|Radio;Invention of the Radio;First Radio Broadcast;First Radio Transmission|Marconi's wireless telegraph
Progressive Era ~50||||1896|1917|US|
Philippine Declaration of Independence||||1898||PH|Philippine Independence;Independence of the Philippines;Philippines Independence
1900 Galveston hurricane||||1900||US|Galveston Hurricane;Great Galveston Hurricane;Galveston Storm;Galveston Flood;Galveston
Federation of Australia||||1901||AU|Australian Federation;Australian Independence;Independence of Australia;Birth of Australia;Founding of Australia
Theory of relativity ~61||||1905|1915|DE CH|Relativity;Einstein's Theory of Relativity;General Relativity;Special Relativity;E=mc2;Discovery of Relativity
Panic of 1907||||1907||US|
Bulgarian Declaration of Independence||||1908||BG|Bulgarian Independence;Independence of Bulgaria
Dissolution of the Ottoman Empire ~60||||1908|1922|TR|Fall of the Ottoman Empire;Collapse of the Ottoman Empire;End of the Ottoman Empire;Partition of the Ottoman Empire
Machu Picchu ~55|Discovery of Machu Picchu|||1911||PE|Machu Picchu;Rediscovery of Machu Picchu;Hiram Bingham Finds Machu Picchu|Hiram Bingham shows the Inca city to the world
Zimmermann telegram ~59|||ww1|1917||DE MX US|Zimmermann Note;Zimmerman Telegram;Zimmerman Note
Abdication of Nicholas II ~57|||russianrev|1917||RU|Abdication of the Tsar;Abdication of Tsar Nicholas II;Fall of the Tsar;End of the Tsars
Interwar period ~46||||1918|1939|-|Interwar Years;Interbellum
Harlem Renaissance ~56||||1918|1937|US|
March First Movement ~54||||1919||KR KP|March 1st Movement;Samil Movement;Korean Independence Movement;March 1 Movement
May Fourth Movement ~54||||1919||CN|May 4th Movement;May 4 Movement
Roaring Twenties ~58||||1920|1929|-|Jazz Age;Roaring 20s;Roaring 1920s
Insulin ~56|Discovery of insulin|||1921||CA|Invention of Insulin|by Banting and Best in Toronto
Hyperinflation in the Weimar Republic ~57||||1921|1923|DE|German Hyperinflation;Weimar Hyperinflation;Hyperinflation in Germany;Hyperinflation;Hyperinflation of 1923;Hyperinflation in Weimar;Hyperinflation in Weimar Germany
Teapot Dome scandal||||1921|1923|US|Teapot Dome
Discovery of the tomb of Tutankhamun ~61||||1922||EG|Tutankhamun;King Tut;Discovery of Tutankhamun;Discovery of Tutankhamun's Tomb;Discovery of King Tut's Tomb;King Tut's Tomb;Tutankhamun's Tomb;Opening of Tutankhamun's Tomb;Tomb of Tutankhamun;Discovery of King Tut|found by Howard Carter
Occupation of the Ruhr ~52||||1923|1925|DE|Ruhr Occupation;Ruhr Crisis
Death and state funeral of Vladimir Lenin ~56|Death of Lenin|||1924||RU|Lenin's Death;Death of Vladimir Lenin;Lenin's Funeral
1926 United Kingdom general strike||||1926||GB|General Strike;General Strike of 1926;British General Strike;1926 General Strike
History of television ~58|Invention of television|||1926||GB|Television;TV;Invention of TV;First Television;First Television Broadcast;Invention of the Television|first shown in public by John Logie Baird
Spirit of St. Louis ~58|Lindbergh's flight across the Atlantic|||1927||US FR|Lindbergh's Flight;Lindbergh Flight;Spirit of St. Louis;Charles Lindbergh;Lindbergh;First Solo Transatlantic Flight;First Transatlantic Flight;Transatlantic Flight;Lindbergh Crosses the Atlantic;Charles Lindbergh's Flight|New York to Paris alone, in the Spirit of St. Louis
Discovery of penicillin ~61||||1928||GB|Penicillin;Invention of Penicillin;Fleming Discovers Penicillin;Discovery of Antibiotics;Invention of Antibiotics;Antibiotics|by Alexander Fleming
Five-year plans of the Soviet Union ~55||||1928|1991|RU|Five-Year Plan;Five-Year Plans;First Five-Year Plan;Stalin's Five-Year Plan;Stalin's Five-Year Plans;Soviet Industrialization
Collectivization in the Soviet Union ~54||||1928|1940|RU UA KZ|Collectivization;Soviet Collectivization;Collectivisation;Stalin's Collectivization
Bonus Army||||1932||US|Bonus March;Bonus Marchers
Adolf Hitler's rise to power ~62||||1919|1933|DE|Hitler's Rise to Power;Rise of Hitler;Rise of Adolf Hitler;Machtergreifung;Nazi Seizure of Power;Rise of Nazism;Rise of the Nazis;Rise of the Nazi Party;Hitler Becomes Chancellor;Hitler Comes to Power;Rise of Nazi Germany;Hitler's Rise
Repeal of Prohibition in the United States ~54|Repeal of Prohibition|||1933||US|End of Prohibition;21st Amendment;Twenty-first Amendment
Battle of Cable Street||event||1936||GB|Cable Street
Amelia Earhart ~58|Disappearance of Amelia Earhart|||1937||-|Amelia Earhart;Amelia Earhart's Disappearance;Amelia Earhart's Last Flight;Amelia Earhart Disappears|American aviator lost over the Pacific
Discovery of nuclear fission ~55||||1938||DE|Nuclear Fission;Splitting the Atom;Splitting of the Atom;Discovery of Fission
The War of the Worlds (1938 radio drama) ~54|War of the Worlds broadcast|||1938||US|War of the Worlds;Orson Welles' War of the Worlds;War of the Worlds Radio Broadcast|Orson Welles's radio play
Beveridge Report||||1942||GB|
Quit India Movement||||1942||IN|Quit India
Manhattan Project ~63|||ww2|1942|1946|US|Invention of the Atomic Bomb;Invention of the Nuclear Bomb;Nuclear Bomb;Invention of the Atom Bomb;Development of the Atomic Bomb;Invention of Nuclear Weapons;Nuclear Weapons;Atom Bomb;Atomic Bomb
Casablanca Conference ~54|||ww2|1943||MA|
Trinity (nuclear test) ~59|Trinity test||ww2|1945||US|Trinity;First Atomic Bomb;First Nuclear Test;First Nuclear Bomb;First Atomic Bomb Test;First Nuclear Explosion;First Atom Bomb;First Atomic Test|first atomic bomb set off, in New Mexico
Death of Adolf Hitler ~63|||ww2|1945||DE|Death of Hitler;Hitler's Death;Hitler's Suicide;Suicide of Hitler;Suicide of Adolf Hitler
Proclamation of Indonesian Independence ~56||||1945||ID|Indonesian Independence;Independence of Indonesia;Indonesian Declaration of Independence
Occupation of Japan ~54||||1945|1952|JP|American Occupation of Japan;Allied Occupation of Japan;US Occupation of Japan
ENIAC ~60|Invention of the computer|||1945||US|Computer;Computers;First Computer;Invention of Computers;ENIAC;First Electronic Computer|ENIAC, the first electronic general-purpose computer
Texas City disaster||||1947||US|Texas City Explosion
Roswell incident ~59||||1947||US|Roswell;Roswell UFO Incident;Roswell Crash;Roswell UFO Crash;Roswell UFO;Roswell Landing
Transistor ~54|Invention of the transistor|||1947||US||at Bell Labs in New Jersey
Dead Sea Scrolls ~57|Discovery of the Dead Sea Scrolls|||1947||IL||ancient Hebrew texts, found in caves at Qumran
Tito–Stalin split ~52|||coldwar|1948||RS RU|Soviet–Yugoslav Split;Yugoslav–Soviet Split
National Health Service Act 1946 ~56|Founding of the NHS|||1948||GB|NHS;National Health Service;Founding of the National Health Service;Birth of the NHS;Start of the NHS|the British National Health Service
HMT Empire Windrush ~54|Arrival of the Empire Windrush|||1948||GB JM|Windrush;Empire Windrush;Windrush Generation;Arrival of the Windrush;HMT Empire Windrush|brought hundreds of Caribbean settlers to Britain
Universal Declaration of Human Rights ~62||||1948||FR|Declaration of Human Rights;Human Rights Declaration;Human Rights
Uruguay v Brazil (1950 FIFA World Cup) ~50|Maracanazo|||1950||BR|Maracanaço;1950 World Cup Final|Uruguay beat Brazil at the Maracanã to win the World Cup
Green Revolution ~50||||1950|1980|-|
Decolonization ~60||||1945|1975|-|Decolonisation;End of Colonialism;End of Colonization;End of the British Empire;Fall of Colonialism
Decolonisation of Africa ~58||||1950|1975|-|Decolonization of Africa;African Independence;Independence of Africa;African Decolonization
Julius and Ethel Rosenberg ~55|Trial of Julius and Ethel Rosenberg||coldwar|1951|1953|US|Rosenberg Trial;Rosenbergs;Trial of the Rosenbergs;Rosenberg Case;Execution of the Rosenbergs;Rosenberg Spy Trial;Julius and Ethel Rosenberg|Americans who spied for the Soviet Union
Death and state funeral of Joseph Stalin ~61|Death of Stalin||coldwar|1953||RU|Stalin's Death;Death of Joseph Stalin;Stalin's Funeral;Stalin Dies
DNA ~61|Discovery of the structure of DNA|||1953||GB|Discovery of DNA;DNA;Double Helix;Discovery of the Double Helix;Structure of DNA;Watson and Crick;DNA Structure|the double helix of Watson, Crick and Franklin
Khrushchev thaw ~54|Khrushchev Thaw||coldwar|1953|1964|RU|Khrushchev's Thaw
Polio vaccine ~59||||1955||US|Salk Vaccine;Invention of the Polio Vaccine;Discovery of the Polio Vaccine;First Polio Vaccine;Cure for Polio
Bandung Conference ~52|||coldwar|1955||ID|Asian–African Conference;Afro-Asian Conference;Asian-African Conference
On the Cult of Personality and Its Consequences ~56|Khrushchev's Secret Speech||coldwar|1956||RU|Secret Speech;Khrushchev's Speech;On the Cult of Personality and Its Consequences|against Stalin, who had died three years before
De-Stalinization ~54|||coldwar|1956|1964|RU|Destalinization;De-Stalinisation;Destalinisation
Sino-Soviet split ~56|||coldwar|1956|1966|CN RU|
Space Age ~57||||1957||-|
Year of Africa||||1960||-|
April Revolution ~50|||revolution rebellion|1960||KR|April 19 Revolution;April 19 Movement;Student Revolution of 1960
Freedom Riders||||1961||US|Freedom Rides;Freedom Ride
Non-Aligned Movement ~56|||coldwar|1961||RS|Founding of the Non-Aligned Movement
Profumo affair ~48||||1961|1963|GB|Profumo Scandal
Buddhist crisis ~48|||coldwar|1963||VN|
Great Train Robbery (1963)|Great Train Robbery|||1963||GB|
Beatlemania ~58||||1963|1966|GB|Beatles;Beatles on Ed Sullivan;Beatles on The Ed Sullivan Show;Beatles Come to America;Beatles Arrive in America
British Invasion ~54||||1964||GB US|
Watts riots||||1965||US|Watts Rebellion;Watts Uprising;Watts
Super Bowl I||||1967||US|First Super Bowl;Super Bowl;Super Bowl 1
Heart transplantation ~56|First heart transplant|||1967||ZA|Heart Transplant;First Human Heart Transplant;First Heart Transplantation|by Christiaan Barnard in Cape Town
1968 Olympics Black Power salute||||1968||MX|Black Power Salute;Olympic Black Power Salute
ARPANET ~61|Invention of the internet|||1969||US|Internet;Birth of the Internet;Start of the Internet;ARPANET;First Internet|ARPANET, the network it grew from
Information Age ~55||||1970||-|Digital Age;Computer Age;Digital Revolution;Digital Era
Fight of the Century||||1971||US|Ali vs Frazier;Ali-Frazier
Pentagon Papers|||coldwar|1971||US|
Ping-pong diplomacy ~52|||coldwar|1971||CN US|
1972 visit by Richard Nixon to China|Nixon's visit to China||coldwar|1972||CN US|Nixon in China;Nixon Visits China;Nixon Goes to China;Nixon's Trip to China;1972 Nixon Visit to China;Nixon Visit to China;Nixon China Visit;Nixon's China Visit
Athens Polytechnic uprising|||rebellion|1973||GR|Polytechnic Uprising;Athens Polytechnic
Mobile phone ~57|First mobile phone|||1973||US|Mobile Phone;Cell Phone;Cellphone;Invention of the Mobile Phone;Invention of the Cell Phone;First Cell Phone;Invention of Cell Phones|first call from one, by Martin Cooper of Motorola
Roe v. Wade ~60||||1973||US|Roe vs Wade
Thrilla in Manila||||1975||PH|
Spanish transition to democracy ~56||||1975|1982|ES|Spanish Transition;Death of Franco;Franco's Death;Death of Francisco Franco;End of Francoism;End of Franco's Dictatorship
Entebbe raid ~56||battle||1976||UG IL|Operation Entebbe;Entebbe;Raid on Entebbe;Operation Thunderbolt;Entebbe Rescue;Operation Yonatan;Entebbe Hostage Rescue
Death and state funeral of Mao Zedong ~57|Death of Mao Zedong|||1976||CN|Death of Mao;Mao's Death;Death of Chairman Mao;Mao Zedong's Death
Louise Brown ~54|First test-tube baby|||1978||GB|Louise Brown;First IVF Baby;Birth of Louise Brown;Test-Tube Baby|Louise Brown, born in England
Able Archer 83 ~48|||coldwar|1983||DE BE|Able Archer
1984–1985 United Kingdom miners' strike||||1984|1985|GB|Miners' Strike;UK Miners' Strike;Miners Strike;1984 Miners' Strike;British Miners' Strike
Wreck of the Titanic ~54|Discovery of the wreck of the Titanic|||1985||-|Discovery of the Titanic;Finding of the Titanic;Titanic Wreck Found;Finding the Titanic;Wreck of the Titanic|by Robert Ballard, 3,800 metres down
Lake Nyos disaster||||1986||CM|Lake Nyos
June Democratic Struggle||||1987||KR|June Struggle;June Democracy Movement;June Uprising
8888 Uprising ~50|||rebellion|1988||MM|Burmese Uprising of 1988
World Wide Web ~60|Invention of the World Wide Web|||1989||CH|World Wide Web;WWW;Invention of the Web;First Website|by Tim Berners-Lee at CERN
Polish Round Table Agreement|||coldwar|1989||PL|Round Table Talks;Polish Round Table;Round Table Agreement
Pan-European Picnic ~46|||coldwar|1989||HU AT|
Monday demonstrations in East Germany|||coldwar|1989|1991|DE|Monday Demonstrations
Poll tax riots||||1990||GB|Poll Tax Riot
Hubble Space Telescope ~56|Launch of the Hubble Space Telescope|||1990||US|Hubble;Hubble Telescope;Hubble Space Telescope;Launch of Hubble;Hubble Launch|still at work in orbit
Human Genome Project ~57||||1990|2003|-|Mapping of the Human Genome;Sequencing of the Human Genome;Human Genome
1992 Los Angeles riots||||1992||US|LA Riots;Los Angeles Riots;Rodney King Riots
Black Wednesday||||1992||GB|
1994 South African general election ~60|Election of Nelson Mandela|||1994||ZA|Mandela Becomes President;Election of Mandela;Mandela's Election;1994 South African General Election;South African Election of 1994;Nelson Mandela Becomes President|the first in which every South African could vote
Dolly (sheep) ~59|Cloning of Dolly the sheep|||1996||GB|Dolly the Sheep;Dolly;First Cloned Sheep;First Cloned Animal;First Cloned Mammal;Cloning of Dolly;Cloning;Cloned Sheep;First Clone|first mammal cloned from an adult cell
Funeral of Diana, Princess of Wales ~55||||1997||GB|Princess Diana's Funeral;Diana's Funeral;Funeral of Princess Diana;Funeral of Diana
1998 Russian financial crisis ~48||||1998||RU|Russian Financial Crisis;Ruble Crisis;Russian Default
Impeachment of Bill Clinton||||1998|1999|US|Clinton Impeachment;Bill Clinton's Impeachment
History of the euro ~58|Introduction of the euro|||1999|2002|-|Euro;Euro Introduction;Launch of the Euro;Start of the Euro;Adoption of the Euro;Euro Currency|coins and notes followed in 2002
Year 2000 problem ~58||||2000||-|Y2K;Y2K Bug;Millennium Bug;Y2K Scare;Year 2000
Millennium celebrations ~53||||2000||-|Millennium;New Millennium;Turn of the Millennium;Millennium Eve
IPhone (1st generation) ~56|Launch of the iPhone|||2007||US|iPhone;First iPhone;Release of the iPhone;Invention of the iPhone;iPhone Launch;iPhone Release;Smartphone;Invention of the Smartphone|shown by Steve Jobs in January 2007
2008 United States presidential election ~60|Election of Barack Obama|||2008||US|Election of Obama;Obama's Election;Obama Becomes President;Barack Obama's Election;Obama Elected President;Inauguration of Barack Obama;2008 Presidential Election|first Black president of the United States
Death and state funeral of Elizabeth II ~59|Death of Elizabeth II|||2022||GB|Death of Queen Elizabeth II;Death of Queen Elizabeth;Queen Elizabeth's Death;Queen Elizabeth II's Death;Funeral of Elizabeth II;Queen's Funeral;Funeral of Queen Elizabeth II;Queen's Death
North Pole ~57|Race to the North Pole||expedition|1908|1909|-|North Pole;Discovery of the North Pole;Conquest of the North Pole;Reaching the North Pole;Robert Peary;Peary's Expedition;First to the North Pole|claimed by Robert Peary, and by Frederick Cook before him
Constitutional reforms of Augustus ~56|Founding of the Roman Empire|||-27||IT|Rise of the Roman Empire;Birth of the Roman Empire;Augustus Becomes Emperor;Start of the Roman Empire;Rise of Augustus;Beginning of the Roman Empire|Augustus becomes the first emperor
Pax Britannica ~44||||1815|1914|GB|British Peace
Round City of Baghdad ~50|Founding of Baghdad|||762||IQ|Round City of Baghdad;Foundation of Baghdad|by the caliph al-Mansur
Eradication of infectious diseases ~58|Eradication of smallpox|||1980||-|Smallpox Eradication;End of Smallpox;Smallpox Eradicated|the first human disease ever wiped out
Laika ~56|||coldwar|1957||RU KZ|First Dog in Space;First Animal in Orbit;Dog in Space;Sputnik 2
Assassination of Anwar Sadat ~56|||assassination|1981||EG|Anwar Sadat;Sadat|President of Egypt, shot at a parade in Cairo
Assassination of Patrice Lumumba ~54|||assassination coldwar|1961||CD|Patrice Lumumba;Lumumba
Assassination of Sheikh Mujibur Rahman|||assassination coup|1975||BD|Sheikh Mujibur Rahman;Mujibur Rahman
Assassination of S. W. R. D. Bandaranaike|||assassination|1959||LK|S. W. R. D. Bandaranaike;Solomon Bandaranaike;Bandaranaike
Assassination of Luis Carrero Blanco|||assassination|1973||ES|Luis Carrero Blanco;Carrero Blanco
Assassination of Umar ~45|||assassination|644||SA|Umar;Omar;Caliph Umar
Assassination of Orlando Letelier|||assassination coldwar|1976||US|Orlando Letelier
Pazzi conspiracy ~50|||assassination coup|1478||IT|Giuliano de' Medici;Assassination of Giuliano de' Medici;Pazzi Plot
Assassination of Sergei Kirov|||assassination|1934||RU|Sergei Kirov;Kirov;Sergey Kirov
Assassination of Symon Petliura ~40|||assassination|1926||FR|Symon Petliura;Simon Petliura|leader of Ukraine, shot in Paris
Assassination of Rajiv Gandhi ~56|||assassination|1991||IN|Rajiv Gandhi
Assassination of Jean Jaurès ~48|||assassination|1914||FR|Jean Jaurès
Assassination of Chris Hani ~45|||assassination|1993||ZA|Chris Hani
Assassination of Sadi Carnot ~46|||assassination|1894||FR|Sadi Carnot;Marie François Sadi Carnot
Assassination of Alexander II of Russia ~56|||assassination|1881||RU|Alexander II of Russia;Alexander II;Tsar Alexander II;Assassination of Tsar Alexander II|Emperor of Russia, killed by a bomb in St. Petersburg
`;

// Every Olympic Games and football World Cup so far: year, host, today's
// country. People say "Berlin Olympics", "1936 Olympics" or "Berlin 1936".
const SUMMER_GAMES = '1896 Athens GR, 1900 Paris FR, 1904 St. Louis US, 1908 London GB, 1912 Stockholm SE, 1920 Antwerp BE, 1924 Paris FR, 1928 Amsterdam NL, '
  + '1932 Los Angeles US, 1936 Berlin DE, 1948 London GB, 1952 Helsinki FI, 1956 Melbourne AU, 1960 Rome IT, 1964 Tokyo JP, 1968 Mexico City MX, 1972 Munich DE, '
  + '1976 Montreal CA, 1980 Moscow RU, 1984 Los Angeles US, 1988 Seoul KR, 1992 Barcelona ES, 1996 Atlanta US, 2000 Sydney AU, 2004 Athens GR, 2008 Beijing CN, '
  + '2012 London GB, 2016 Rio de Janeiro BR, 2020 Tokyo JP, 2024 Paris FR';
const WINTER_GAMES = "1924 Chamonix FR, 1928 St. Moritz CH, 1932 Lake Placid US, 1936 Garmisch-Partenkirchen DE, 1948 St. Moritz CH, 1952 Oslo NO, 1956 Cortina d'Ampezzo IT, "
  + '1960 Squaw Valley US, 1964 Innsbruck AT, 1968 Grenoble FR, 1972 Sapporo JP, 1976 Innsbruck AT, 1980 Lake Placid US, 1984 Sarajevo BA, 1988 Calgary CA, '
  + '1992 Albertville FR, 1994 Lillehammer NO, 1998 Nagano JP, 2002 Salt Lake City US, 2006 Turin IT, 2010 Vancouver CA, 2014 Sochi RU, 2018 Pyeongchang KR, '
  + '2022 Beijing CN, 2026 Milan IT';
const WORLD_CUPS = '1930 Uruguay UY, 1934 Italy IT, 1938 France FR, 1950 Brazil BR, 1954 Switzerland CH, 1958 Sweden SE, 1962 Chile CL, 1966 England GB, 1970 Mexico MX, '
  + '1974 West Germany DE, 1978 Argentina AR, 1982 Spain ES, 1986 Mexico MX, 1990 Italy IT, 1994 United States US, 1998 France FR, 2002 South Korea and Japan KR JP, '
  + '2006 Germany DE, 2010 South Africa ZA, 2014 Brazil BR, 2018 Russia RU, 2022 Qatar QA, 2026 North America US CA MX';
// The ones better known than the rest, and what else they are called.
const GAMES_KNOWN = {
  '1896 Summer Olympics': [60, 'First Modern Olympics;First Modern Olympic Games;Modern Olympics;Revival of the Olympics;Return of the Olympics'],
  '1936 Summer Olympics': [60, 'Nazi Olympics;Olympics of 1936;Jesse Owens at the Berlin Olympics'],
  '1968 Summer Olympics': [50, 'Mexico Olympics'],
  '1972 Summer Olympics': [50, ''],
  '1980 Summer Olympics': [52, '1980 Olympic Boycott;Olympic Boycott;Moscow Olympics Boycott'],
  '1984 Summer Olympics': [50, 'LA Olympics'],
  '1992 Summer Olympics': [50, ''],
  '2008 Summer Olympics': [50, ''],
  '2012 Summer Olympics': [52, ''],
  '2016 Summer Olympics': [48, 'Rio Olympics;Rio 2016'],
  '1924 Winter Olympics': [50, 'First Winter Olympics;Winter Olympics'],
  '1930 FIFA World Cup': [57, 'First World Cup;First FIFA World Cup;World Cup;First Football World Cup;First Soccer World Cup'],
  '1950 FIFA World Cup': [50, ''],
  '1966 FIFA World Cup': [55, 'England Wins the World Cup;England Win the World Cup'],
  '1970 FIFA World Cup': [50, ''],
  '1986 FIFA World Cup': [50, 'Hand of God'],
};
const games = (list, event, calls) => list.split(', ').map((game) => {
  const [, year, host, ccs] = /^(\d{4}) (.+?)((?: [A-Z]{2})+)$/.exec(game);
  const title = `${year} ${event}`;
  const [fame, known] = GAMES_KNOWN[title] || [45, ''];
  return `${title} ~${fame}||||${year}||${ccs.trim()}|${[known, ...calls(year, host)].filter(Boolean).join(';')}`;
});
const olympics = (year, host) => [`${host} Olympics`, `${year} Olympics`, `${host} ${year}`, `${year} ${host} Olympics`, `${year} Olympic Games`, `${host} Olympic Games`];
const GAMES = [
  ...games(SUMMER_GAMES, 'Summer Olympics', olympics),
  ...games(WINTER_GAMES, 'Winter Olympics', (year, host) => [`${host} Winter Olympics`, ...olympics(year, host)]),
  ...games(WORLD_CUPS, 'FIFA World Cup', (year, host) => [`${year} World Cup`, `${host} World Cup`, `${host} ${year}`, `World Cup ${year}`, `World Cup in ${host}`]),
];

// Famous assassinations with no article of their own: the person's article,
// how well known the killing is, the year, today's country, other names for the
// person, then who they were, where Wikidata's description won't do. Named
// "Assassination of …"; other languages show the person.
const KILLED = `
Philip II of Macedon 50 -336 GR|Philip of Macedon
Xerxes I 44 -465 IR|Xerxes
Tiberius Gracchus 48 -133 IT|Gracchi Brothers|Roman tribune who gave land to the poor
Viriathus 40 -139 PT ES|
Caligula 58 41 IT|Emperor Caligula
Domitian 46 96 IT|
Commodus 52 192 IT|Emperor Commodus
Pertinax 38 193 IT|
Caracalla 46 217 TR|
Hypatia 52 415 EG|Hypatia of Alexandria
Wenceslaus I, Duke of Bohemia 44 935 CZ|Good King Wenceslas;Saint Wenceslas;Wenceslas;Wenceslaus|Duke of Bohemia and saint
Nizam al-Mulk 40 1092 IR||vizier of the Seljuk Empire
Conrad of Montferrat 42 1192 LB||king-elect of Jerusalem
Albert I of Germany 38 1308 CH|Albert I of Habsburg
Inês de Castro 44 1355 PT|Ines de Castro
John the Fearless 42 1419 FR|
James I of Scotland 42 1437 GB|
David Rizzio 44 1566 GB|David Riccio|secretary of Mary, Queen of Scots
Henry Stuart, Lord Darnley 48 1567 GB|Lord Darnley;Darnley
William the Silent 54 1584 NL|William of Orange;William I of Orange|leader of the Dutch Revolt
Henry III of France 48 1589 FR|Henri III
Henry IV of France 56 1610 FR|Henri IV|King of France who ended its Wars of Religion
George Villiers, 1st Duke of Buckingham 44 1628 GB|Duke of Buckingham;George Villiers;Buckingham|favourite of James I and Charles I of England
Albrecht von Wallenstein 48 1634 CZ|Wallenstein|general of the Thirty Years' War
Nader Shah 46 1747 IR||Shah of Iran and conqueror
Peter III of Russia 46 1762 RU|Tsar Peter III|Emperor of Russia, husband of Catherine the Great
Gustav III 50 1792 SE|Gustav III of Sweden;Gustavus III
Jean-Paul Marat 58 1793 FR|Marat
Jean-Baptiste Kléber 38 1800 EG||French general in Egypt
Paul I of Russia 50 1801 RU|Tsar Paul I
Shaka 50 1828 ZA|Shaka Zulu;King Shaka
Ioannis Kapodistrias 44 1831 GR||first governor of independent Greece
Juan Prim 42 1870 ES|General Prim|Spanish general and prime minister
Jesse James 54 1882 US|Assassination of Jesse James by the Coward Robert Ford|American outlaw
Naser al-Din Shah Qajar 40 1896 IR|Naser al-Din Shah|Shah of Iran
Empress Elisabeth of Austria 57 1898 CH|Sisi;Empress Sisi;Elisabeth of Austria;Empress Elisabeth|Empress of Austria, on a visit to Geneva
Umberto I of Italy 48 1900 IT|Umberto I;King Umberto I;King Umberto I of Italy
Francisco I. Madero 46 1913 MX|Francisco Madero;Madero
Emiliano Zapata 56 1919 MX|Zapata
Rosa Luxemburg 54 1919 DE|Rosa Luxemburg and Karl Liebknecht;Karl Liebknecht
Kurt Eisner 38 1919 DE|
Venustiano Carranza 44 1920 MX|
Walther Rathenau 48 1922 DE|
Michael Collins (Irish leader) 54 1922 IE|Michael Collins
Pancho Villa 57 1923 MX|
Álvaro Obregón 44 1928 MX|
Engelbert Dollfuss 48 1934 AT|
Alexander I of Yugoslavia 50 1934 FR|King Alexander of Yugoslavia|King of Yugoslavia, on a visit to France
Jorge Eliécer Gaitán 46 1948 CO|
Liaquat Ali Khan 44 1951 PK|
Anastasio Somoza García 42 1956 NI|Anastasio Somoza|dictator of Nicaragua
Rafael Trujillo 50 1961 DO||dictator of the Dominican Republic
Medgar Evers 54 1963 US|
Hendrik Verwoerd 48 1966 ZA||Prime Minister of South Africa
Amílcar Cabral 42 1973 GN|
Harvey Milk 55 1978 US|George Moscone;Moscone–Milk Assassinations;Murder of Harvey Milk
Georgi Markov 50 1978 GB|Umbrella Assassination;Umbrella Murder
Óscar Romero 50 1980 SV|Archbishop Romero;Archbishop Óscar Romero
Ziaur Rahman 42 1981 BD|
Bachir Gemayel 46 1982 LB|Bashir Gemayel|president-elect of Lebanon
Thomas Sankara 50 1987 BF||President of Burkina Faso
Luis Donaldo Colosio 44 1994 MX|
Juvénal Habyarimana 46 1994 RW|
`.trim().split('\n').map((line) => {
  const [, title, fame, year, ccs, names, desc = ''] = /^(.+) (\d\d) (-?\d+)((?: [A-Z]{2})+)\|([^|]*)(?:\|(.*))?$/.exec(line);
  const who = title.replace(/ \([^)]*\)$/, '');
  const known = [...(who === title ? [] : [title]), who, ...names.split(';')].filter(Boolean);
  const often = known.filter((n) => n !== title && !/^(?:Assassination|Murder) of|Assassinations$/.test(n));
  return `${title} ~${fame}|Assassination of ${who}||assassination|${year}||${ccs.trim()}|${[...known, ...often.filter((n) => n !== who).map((n) => `Assassination of ${n}`), `Murder of ${who}`].join(';')}|${desc}`;
});

const number = (s) => (s === '' || s == null ? undefined : s === '?' ? null : Number(s));
const LINES = [...LIST.trim().split('\n'), ...KILLED, ...GAMES];
export const MORE_EVENT_LINES = LINES.length;
export const MORE_EVENTS = Object.fromEntries(LINES.map((line) => {
  const [head, name, kind, tags, start, end, ccs, aliases, desc] = line.split('|');
  const [, title, fame] = /^(.*?)(?: ~(\d+))?$/.exec(head);
  const e = { kind: kind || 'event', name: name || title, tags, start: number(start), end: number(end), only: ccs, fame: number(fame), desc, aliases: aliases ? aliases.split(';') : [] };
  return [title, Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined && v !== ''))];
}));
