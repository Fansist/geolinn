// Ships lost before 1950, for "Name a famous shipwreck". Applied by
// tools/apply-history-audit.mjs. Years: Wikidata's, checked against the fate in each
// ship's Wikipedia article, December 2026.
//
// One ship a line: Wikidata item; name; year lost (BC below 0); fame; tags; what it was;
// its names; short names that don't say it is a ship ("Dresden"), which count on the
// shipwreck question only; the atlas's earlier name for the event.
// Tagged "ship": rarely the wreck people think of, and no answer to "Name a historical event".

export const SHIPWRECKS = `
Q25173;Sinking of the Titanic;1912;87;;British transatlantic passenger liner, sunk in 1912;RMS Titanic|SS Titanic;Titanic|Royal Mail Steamship Titanic
Q150857;Sinking of the Bismarck;1941;70;ww2;Bismarck-class battleship, sunk in 1941;German battleship Bismarck;Bismarck;Last battle of the battleship Bismarck
Q187425;Sinking of the RMS Lusitania;1915;68;;British ocean liner, sunk in 1915;SS Lusitania|RMS Lusitania;Lusitania
Q215010;Sinking of the Yamato;1945;67;ww2;Yamato-class battleship, sunk in 1945;Japanese battleship Yamato;Yamato|IJN Yamato
Q153370;Sinking of the Tirpitz;1944;65;ww2;Bismarck-class battleship, sunk in 1944;German battleship Tirpitz;Tirpitz
Q220239;Sinking of HMS Hood;1941;65;;Admiral-class battlecruiser, sunk in 1941;HMS Hood;The Mighty Hood|Hood
Q154115;Scuttling of the Admiral Graf Spee;1939;65;ww2;Deutschland-class heavy cruiser, scuttled in 1939;German cruiser Admiral Graf Spee;Graf Spee|Admiral Graf Spee;Porcupine Gold Rush
Q215692;Sinking of HMHS Britannic;1916;65;;British Olympic-class ocean liner and hospital ship, sunk in 1916;HMHS Britannic|RMS Britannic;Britannic;Stikine Gold Rush
Q504096;Sinking of RMS Carpathia;1918;64;;British ocean liner known for rescuing survivors of the RMS Titanic, sunk in…;RMS Carpathia;Carpathia;West Coast Gold Rush
Q155014;Sinking of the Wilhelm Gustloff;1945;64;ww2;German military transport ship, sunk in 1945;MV Wilhelm Gustloff;Wilhelm Gustloff
Q107900;Wreck of the Santa María;1492;64;;carrack, wrecked in 1492;Santa Maria (ship);Santa María|Sta. Maria|caravel Santa Maria|La Gallega
Q33209;Wreck of the Mary Celeste;1885;63;;Ship found abandoned in the Atlantic Ocean in 1872, wrecked in 1885;;Mary Celeste|Amazon|Marie Celeste
Q838125;Sinking of USS Hornet;1942;63;ww2;Yorktown-class aircraft carrier, sunk in 1942;USS Hornet;Hornet
Q1127368;Sinking of the Musashi;1944;62;ww2;Yamato-class battleship, sunk in 1944;Japanese battleship Musashi;Musashi|IJN Musashi
Q155222;Sinking of the Scharnhorst;1943;62;ship ww2;Scharnhorst-class battleship, sunk in 1943;German battleship Scharnhorst;Scharnhorst
Q506022;Sinking of USS Arizona;1941;62;ww2;Pennsylvania-class battleship, sunk in 1941;USS Arizona;BB-39|Arizona
Q311245;Sinking of USS Yorktown;1942;62;ship ww2;Yorktown-class aircraft carrier, sunk in 1942;USS Yorktown;CV-5|Yorktown;USS Yorktown
Q838148;Sinking of USS Lexington;1942;61;ww2;Lexington-class aircraft carrier, sunk in 1942;USS Lexington;Lexington
Q756846;Sinking of the White Ship;1120;61;;Anglo-Norman vessel, sunk in 1120
Q320967;Sinking of the Akagi;1942;61;ship ww2;aircraft carrier initially laid down as a battlecruiser, sunk in 1942;Japanese aircraft carrier Akagi;Akagi
Q156903;Sinking of the Gneisenau;1945;61;ship ww2;Scharnhorst-class battleship, sunk in 1945;German battleship Gneisenau;Gneisenau
Q304703;Sinking of the Normandie;1942;61;;ship, sunk in 1942;SS Normandie;Normandie
Q671602;Sinking of USS Maine;1898;61;;second-class battleship, sunk in 1898;USS Maine;The Maine|ACR 1
Q27454;Scuttling of the Admiral Hipper;1945;60;ship;Admiral Hipper-class cruiser, scuttled in 1945;German cruiser Admiral Hipper;Admiral Hipper
Q156962;Sinking of the Graf Zeppelin;1947;60;ship;Graf Zeppelin-class aircraft carrier, sunk in 1947;German aircraft carrier Graf Zeppelin;Graf Zeppelin
Q544894;Sinking of the Mary Rose;1545;60;;carrack warship, sunk in 1545;;Mary Rose
Q620472;Sinking of HMS Royal Oak;1939;60;ww2;Revenge-class super-dreadnought battleship, sunk in 1939;HMS Royal Oak;Royal Oak
Q570007;Sinking of the Hiryū;1942;60;ship ww2;Sōryū-class aircraft carrier, sunk in 1942;Japanese aircraft carrier Hiryū;Hiryū|Hiryuu
Q155430;Sinking of the Prinz Eugen;1946;60;ship;Admiral Hipper-class cruiser, sunk in 1946;German cruiser Prinz Eugen;Prinz Eugen
Q329540;Wreck of SMS Emden;1914;60;ww1;Dresden-class cruiser, wrecked in 1914;SMS Emden;Emden
Q600180;Sinking of USS Indianapolis;1945;60;ww2;Portland-class cruiser, sunk in 1945;USS Indianapolis;Indianapolis
Q160712;Sinking of the Admiral Scheer;1945;59;ship;Deutschland-class heavy cruiser, sunk in 1945;German cruiser Admiral Scheer;Admiral Scheer
Q158427;Sinking of the Deutschland;1947;59;ship;Deutschland-class heavy cruiser, sunk in 1947;German cruiser Deutschland;Deutschland
Q911858;Sinking of the Endurance;1915;59;;barquentine, sunk in 1915;Shackleton's ship;Shackleton's Endurance|Endurance
Q1333909;Sinking of HMS Ark Royal;1941;59;ww2;aircraft carrier, sunk in 1941;HMS Ark Royal;Ark Royal
Q852981;Sinking of USS Saratoga;1946;59;ship;Lexington-class aircraft carrier, sunk in 1946;USS Saratoga;CV-3|Saratoga
Q312224;Scuttling of HMS Endeavour;1778;59;ship;collier and survey vessel, scuttled in 1778;HMS Endeavour;Earl of Pembroke|HM Bark Endeavour|Lord Sandwich|Endeavour
Q724919;Sinking of HMS Prince of Wales;1941;59;ship ww2;King George V-class battleship, sunk in 1941;HMS Prince of Wales;Prince of Wales
Q170363;Scuttling of SMS Schleswig-Holstein;1945;59;ship ww2;Deutschland-class battleship, scuttled in 1945;SMS Schleswig-Holstein;Schleswig-Holstein
Q241858;Sinking of the Shinano;1944;59;ship ww2;Yamato-class battleship, sunk in 1944;Japanese aircraft carrier Shinano;Shinano
Q749453;Sinking of the Sōryū;1942;59;ship ww2;Sōryū-class aircraft carrier, sunk in 1942;Japanese aircraft carrier Sōryū;Sōryū|Souryuu
Q638673;Loss of U-47;1941;59;ship;Type VIIB submarine, lost in 1941;U-47
Q899710;Loss of the Victoria;1570;59;ship;Spanish ship, lost in 1570;;Victoria|Vittoria|Nao Victoria
Q161346;Sinking of the Blücher;1940;58;ship;Admiral Hipper-class cruiser, sunk in 1940;German cruiser Blücher;Blücher
Q682421;Scuttling of the Emden;1945;58;ship ww2;German light cruiser, scuttled in 1945;German cruiser Emden;Emden
Q726146;Sinking of the Kaga;1942;58;ship ww2;Japanese aircraft carrier, sunk in 1942;Japanese aircraft carrier Kaga;Kaga
Q849588;Sinking of the Shōkaku;1944;58;ship ww2;Shōkaku-class aircraft carrier, sunk in 1944;Japanese aircraft carrier Shōkaku;Shōkaku|Shoukaku
Q857891;Loss of USS Monitor;1862;58;;ironclad, lost in 1862;USS Monitor|Monitor ironclad;Monitor
Q900379;Loss of HMS Bounty;1790;57;;survey ship, lost in 1790;HMS Bounty;Bethia|HMAV Bounty|HM Armed Vessel Bounty|Bounty
Q1131630;Sinking of HMS Repulse;1941;57;ship;Renown-class battlecruiser, sunk in 1941;HMS Repulse;Repulse
Q228691;Sinking of the Zuikaku;1944;57;ship ww2;Shōkaku-class aircraft carrier, sunk in 1944;Japanese aircraft carrier Zuikaku;Zuikaku
Q255306;Sinking of the Kongō;1944;57;ship ww2;Kongō-class battlecruiser, sunk in 1944;Japanese battleship Kongō;Kongō|Kongou
Q860057;Sinking of USS Langley;1942;57;ship ww2;aircraft carrier, sunk in 1942;USS Langley|USS Jupiter;Langley|Jupiter|AC-3 Jupiter|AV-3 Langley
Q1328905;Sinking of USS Nevada;1948;57;ship;Nevada-class battleship, sunk in 1948;USS Nevada;BB-36|Nevada
Q475704;Wreck of HMS Birkenhead;1852;56;;steam troopship, wrecked in 1852;HMS Birkenhead|HMS Vulcan;Birkenhead
Q247567;Wreck of the Queen Anne's Revenge;1718;56;ship;pirate Blackbeard's ship, wrecked in 1718;;Queen Anne's Revenge|La Concorde de Nantes;Queen Anne's Revenge
Q533999;Sinking of SMS Scharnhorst;1914;56;ship ww1;Scharnhorst-class cruiser, sunk in 1914;SMS Scharnhorst;Scharnhorst
Q165142;Sinking of SS Cap Arcona;1945;56;;ocean liner, sunk in 1945;SS Cap Arcona;Cap Arcona
Q677346;Sinking of USS Wasp;1942;56;ship ww2;aircraft carrier, sunk in 1942;USS Wasp;CV-7|Wasp
Q810735;Wreck of the Batavia;1629;56;;ship, wrecked in 1629;;Batavia
Q1066681;Sinking of the Haruna;1945;56;ship ww2;Kongō-class battlecruiser, sunk in 1945;Japanese battleship Haruna;Haruna
Q597796;Sinking of the Hiei;1942;56;ship ww2;Kongō-class battlecruiser, sunk in 1942;Japanese battleship Hiei;Hiei
Q663558;Sinking of the Karlsruhe;1940;55;ship;Königsberg-class cruiser, sunk in 1940;German cruiser Karlsruhe;Karlsruhe
Q539614;Sinking of the H. L. Hunley;1864;54;;submarine of the Confederate States of America, sunk in 1864;CSS Hunley|CSS H. L. Hunley;Hunley|H. L. Hunley
Q598079;Sinking of HMS Barham;1941;54;ww2;Queen Elizabeth-class battleship, sunk in 1941;HMS Barham;Barham
Q690441;Sinking of the Köln;1945;54;ship ww2;Königsberg-class cruiser, sunk in 1945;German cruiser Köln;Köln
Q689046;Sinking of the Königsberg;1940;54;ship;Königsberg-class cruiser, sunk in 1940;German cruiser Königsberg;Königsberg
Q1291512;Sinking of the Nagato;1946;54;ship;Nagato-class battleship, sunk in 1946;Japanese battleship Nagato;Nagato
Q376769;Sinking of PS General Slocum;1904;54;;paddle steamer maritime disaster, sunk in 1904;PS General Slocum;General Slocum
Q202673;Sinking of SMS Gneisenau;1914;54;ship ww1;Scharnhorst-class cruiser, sunk in 1914;SMS Gneisenau;Gneisenau
Q819361;Scuttling of SMS König;1919;54;ship;König-class battleship, scuttled in 1919;SMS König;König
Q666900;Scuttling of SMS Seydlitz;1919;54;ship;German battlecruiser, scuttled in 1919;SMS Seydlitz;Seydlitz
Q662855;Scuttling of the Seydlitz;1945;54;ship ww2;Admiral Hipper-class cruiser, scuttled in 1945;German cruiser Seydlitz;Seydlitz|Weser
Q667163;Scuttling of CSS Virginia;1862;54;ship;Confederate ironclad, scuttled in 1862;CSS Virginia;Virginia
Q1476031;Sinking of HMS Courageous;1939;54;ship ww2;Courageous-class battlecruiser, sunk in 1939;HMS Courageous;Courageous
Q596282;Sinking of HMS Hermes;1942;54;ship;aircraft carrier, sunk in 1942;HMS Hermes;Hermes
Q1339472;Sinking of RMS Empress of Ireland;1914;54;;Ocean liner, sunk in 1914;RMS Empress of Ireland;Enpress of Ireland|Empress of Ireland
Q815476;Scuttling of RV Belgica;1940;54;ship;Belgian research ship, scuttled in 1940;RV Belgica;Patria|Belgica|Isfjord
Q697132;Sinking of SMS Blücher;1915;54;ship ww1;armored cruiser, sunk in 1915;SMS Blücher;Blücher
Q698167;Sinking of SMS Breslau;1918;54;ship ww1;Magdeburg-class cruiser, sunk in 1918;SMS Breslau;Breslau
Q613128;Scuttling of SMS Moltke;1919;54;ship;Moltke-class battlecruiser, scuttled in 1919;SMS Moltke;Moltke
Q310501;Sinking of SMS Viribus Unitis;1918;54;ship ww1;Tegetthoff-class battleship, sunk in 1918;SMS Viribus Unitis;Viribus Unitis
Q286221;Sinking of SS Californian;1915;54;ship;British ship, sunk in 1915;SS Californian;Californian
Q703586;Sinking of SS General von Steuben;1945;54;ww2;German luxury passenger liner, sunk in 1945;SS General von Steuben;Steuben|General von Steuben
Q700945;Wreck of U-81;1944;54;ship;Type VIIC submarine, wrecked in 1944;U-81
Q708124;Sinking of U-96;1945;54;ship;Type VIIC submarine, sunk in 1945;U-96
Q512615;Loss of HMS Erebus;1848;53;;Hecla-class bomb vessel, lost in 1848;HMS Erebus;Erebus
Q1032042;Sinking of HMS Indefatigable;1916;53;ship ww1;Indefatigable-class battlecruiser, sunk in 1916;HMS Indefatigable;Indefatigable
Q141667;Loss of HMS Terror;1848;53;;Vesuvius-class bomb vessel, lost in 1848;HMS Terror;Terror
Q700168;Sinking of MV Goya;1945;53;ww2;Norwegian Freighter, sunk in 1945;MV Goya;Goya
Q1536875;Sinking of the Mikuma;1942;53;ship;Mogami-class cruiser, sunk in 1942;Japanese cruiser Mikuma;Mikuma
Q1472816;Sinking of the Roma;1943;53;ship ww2;Littorio-class battleship, sunk in 1943;Italian battleship Roma;Roma
Q694474;Scuttling of SMS Bayern;1919;53;ship;Bayern-class battleship, scuttled in 1919;SMS Bayern;Bayern
Q704128;Sinking of SMS Derfflinger;1919;53;ship;Derfflinger-class battlecruiser, sunk in 1919;SMS Derfflinger;Derfflinger
Q705582;Scuttling of SMS Königsberg;1915;53;ship ww1;Königsberg-class cruiser, scuttled in 1915;SMS Königsberg;Königsberg
Q641685;Scuttling of SMS Von der Tann;1919;53;ship;German battlecruiser, scuttled in 1919;SMS Von der Tann;Von der Tann
Q700339;Sinking of SS Bremen;1946;53;ship;German-built ocean liner constructed for the Norddeutscher Lloyd, sunk in 1946;SS Bremen;Bremen
Q703050;Scuttling of U-30;1945;53;ship;Type VIIA submarine, scuttled in 1945;U-30
Q948229;Sinking of USS Oklahoma;1941;53;ship ww2;Nevada-class battleship, sunk in 1941;USS Oklahoma;BB-37|Oklahoma
Q765514;Sinking of USS Pennsylvania;1948;53;ship;Pennsylvania-class battleship, sunk in 1948;USS Pennsylvania;BB-38|Pennsylvania
Q428315;Sinking of HMS Exeter;1942;52;ship ww2;York-class heavy cruiser, sunk in 1942;HMS Exeter;Exeter
Q4346333;Sinking of HMS Punjabi;1942;52;ship;Tribal-class destroyer, sunk in 1942;HMS Punjabi;Punjabi
Q589307;Sinking of HMS Queen Mary;1916;52;ship ww1;Lion-class battlecruiser, sunk in 1916;HMS Queen Mary;Queen Mary
Q1568768;Sinking of the Haguro;1945;52;ship ww2;Myōkō-class cruiser, sunk in 1945;Japanese cruiser Haguro;Haguro
Q1198671;Sinking of the Ise;1945;52;ship ww2;Ise-class battleship, sunk in 1945;Japanese battleship Ise;Ise
Q1321237;Scuttling of the Isokaze;1945;52;ship ww2;Kagerō-class destroyer, scuttled in 1945;Japanese destroyer Isokaze;Isokaze
Q935033;Sinking of the Kirishima;1942;52;ship ww2;Kongō-class battlecruiser, sunk in 1942;Japanese battleship Kirishima;Kirishima
Q1813237;Sinking of the Mutsu;1943;52;ship ww2;Nagato-class battleship, sunk in 1943;Japanese battleship Mutsu;Mutsu
Q1630667;Sinking of the Nachi;1944;52;ship ww2;Myōkō-class cruiser, sunk in 1944;Japanese cruiser Nachi;Nachi
Q1372001;Sinking of the Petropavlovsk;1904;52;ship;Petropavlovsk-class battleship, sunk in 1904;Russian battleship Petropavlovsk;Petropavlovsk
Q1140436;Sinking of the Ryūjō;1942;52;ship ww2;Japanese light aircraft carrier, sunk in 1942;Japanese aircraft carrier Ryūjō;Ryūjō|Ryuujou
Q698398;Scuttling of SMS Hindenburg;1919;52;ship;Derfflinger-class battlecruiser, scuttled in 1919;SMS Hindenburg;Hindenburg
Q204769;Sinking of SMS Lützow;1916;52;ship ww1;Derfflinger-class battlecruiser, sunk in 1916;SMS Lützow;Lützow
Q642429;Sinking of SMS Szent István;1918;52;ship;Tegetthoff-class battleship, sunk in 1918;SMS Szent István;Szent István
Q755356;Sinking of SS Athenia;1939;52;ww2;passenger liner, sunk in 1939;SS Athenia;Athenia
Q572950;Sinking of SS Chelyuskin;1934;52;ship;ship, sunk in 1934;SS Chelyuskin;Chelyuskin
Q689243;Sinking of SS Kaiser Wilhelm der Grosse;1914;52;ship ww1;ship, sunk in 1914;SS Kaiser Wilhelm der Grosse;Kaiser Wilhelm der Grosse
Q1264583;Wreck of SS Savannah;1821;52;ship;American hybrid sailing ship/sidewheel steamer, wrecked in 1821;SS Savannah;Savannah
Q1426328;Sinking of the Shōhō;1942;52;ship ww2;Zuihō-class aircraft carrier, sunk in 1942;Japanese aircraft carrier Shōhō;Shōhō|Shouhou
Q1754624;Sinking of USS Utah;1941;52;ship ww2;Florida-class battleship, sunk in 1941;USS Utah;BB-31|Utah
Q598221;Sinking of the Yamashiro;1944;52;ship ww2;Fusō-class battleship, sunk in 1944;Japanese battleship Yamashiro;Yamashiro
Q1072658;Sinking of the Chikuma;1944;51;ship ww2;Tone-class cruiser, sunk in 1944;Japanese cruiser Chikuma;Chikuma
Q427345;Scuttling of the Dingyuan;1895;51;ship;pre-dreadnought battleship, scuttled in 1895;Chinese ironclad Dingyuan;Dingyuan
Q1137653;Sinking of the Fusō;1944;51;ship ww2;Fusō-class battleship, sunk in 1944;Japanese battleship Fusō;Fusō|Fusou
Q927741;Sinking of HMS Glorious;1940;51;ship;Courageous-class battlecruiser, sunk in 1940;HMS Glorious;Glorious
Q907980;Sinking of HMS Invincible;1916;51;ship ww1;Invincible-class battlecruiser, sunk in 1916;HMS Invincible;Invincible
Q1537486;Sinking of HNLMS De Ruyter;1942;51;ship ww2;light cruiser, sunk in 1942;HNLMS De Ruyter;De Ruyter
Q2347769;Sinking of the Hamakaze;1945;51;ship ww2;Kagerō-class destroyer, sunk in 1945;Japanese destroyer Hamakaze;Hamakaze
Q1641747;Sinking of the Hyūga;1945;51;ship ww2;Ise-class battleship, sunk in 1945;Japanese battleship Hyūga;Hyūga|Hyuuga
Q1721897;Sinking of the Kako;1942;51;ship ww2;Furutaka-class cruiser, sunk in 1942;Japanese cruiser Kako;Kako
Q698468;Scuttling of Leipzig;1946;51;ship;Leipzig-class cruiser, scuttled in 1946;German cruiser Leipzig;Leipzig
Q700344;Sinking of RMS Majestic;1939;51;ship;ship, sunk in 1939;RMS Majestic|HMS Caledonia;Majestic|"Magic Stick"
Q687394;Sinking of SMS Schlesien;1945;51;ship ww2;Deutschland-class battleship, sunk in 1945;SMS Schlesien;Schlesien
Q2116806;Sinking of the Tone;1945;51;ship ww2;Tone-class cruiser, sunk in 1945;Japanese cruiser Tone;Tone
Q633215;Sinking of U-39;1939;51;ship ww2;Type IXA submarine, sunk in 1939;U-39
Q1890816;Sinking of USS Houston;1942;51;ship ww2;Northampton-class cruiser, sunk in 1942;USS Houston;CA-30|Houston
Q1252058;Sinking of the Yahagi;1945;51;ship ww2;Agano-class cruiser, sunk in 1945;Japanese cruiser Yahagi;Yahagi
Q2294530;Sinking of the Zara;1941;51;ship ww2;Zara-class cruiser, sunk in 1941;Italian cruiser Zara;Zara
Q615536;Sinking of the Aoba;1945;50;ship ww2;Aoba-class cruiser, sunk in 1945;Japanese cruiser Aoba;Aoba
Q711229;Sinking of the Asahi;1942;50;ship;Shikishima-class battleship, sunk in 1942;Japanese battleship Asahi;Asahi
Q753165;Sinking of the Atago;1944;50;ship ww2;Takao-class cruiser, sunk in 1944;Japanese cruiser Atago;Atago
Q701529;Sinking of the Atlantis;1941;50;ship ww2;German auxiliary cruiser, sunk in 1941;German auxiliary cruiser Atlantis;Atlantis
Q1368833;Sinking of the Essex;1820;50;;American whaleship, sunk in 1820;;Whaleship Essex|Essex
Q283502;Sinking of the Furutaka;1942;50;ship ww2;Furutaka-class cruiser, sunk in 1942;Japanese cruiser Furutaka;Furutaka
Q1564046;Scuttling of HMAS Australia;1924;50;ship;Indefatigable-class battlecruiser, scuttled in 1924;HMAS Australia;Australia
Q1031986;Sinking of HMAS Sydney;1941;50;ww2;Perth-class light cruiser, sunk in 1941;HMAS Sydney|HMAS Sydney II|HMS Phaeton;I48|D48|Sydney
Q9568;Sinking of HMS Eagle;1942;50;ship ww2;Almirante Latorre-class super-dreadnought battleship, sunk in 1942;HMS Eagle;Almirante Cochrane|Eagle
Q1564757;Sinking of HMS Gloucester;1941;50;ship;Gloucester-class light cruiser, sunk in 1941;HMS Gloucester;Gloucester
Q710732;Sinking of HMS Glowworm;1940;50;ship;G and H-class destroyer, sunk in 1940;HMS Glowworm;Glowworm
Q2631516;Sinking of HMS York;1941;50;ship ww2;York-class heavy cruiser, sunk in 1941;HMS York;York
Q543348;Sinking of the Hiyō;1944;50;ship ww2;Hiyō-class aircraft carrier, sunk in 1944;Japanese aircraft carrier Hiyō;Hiyō|Hiyou
Q1701436;Sinking of the Kinugasa;1942;50;ship ww2;Aoba-class cruiser, sunk in 1942;Japanese cruiser Kinugasa;Kinugasa
Q1789811;Sinking of the Kronan;1676;50;ship;Swedish warship, sunk in 1676;;Kronan|Stora Kronan
Q1791961;Sinking of the Kumano;1944;50;ship ww2;Mogami-class cruiser, sunk in 1944;Japanese cruiser Kumano;Kumano
Q2234980;Wreck of the Kyrenia ship;-294;50;ship;ancient Greek merchant ship wreck, wrecked in 294 BC;Kyrenia ship;Kyrenia
Q2591947;Sinking of the Pola;1941;50;ship ww2;Zara-class cruiser, sunk in 1941;Italian cruiser Pola;Pola
Q1473287;Sinking of RMS Atlantic;1873;50;;transatlantic liner, sunk in 1873;RMS Atlantic|SS Atlantic;Atlantic
Q701654;Sinking of RMS Lancastria;1940;50;ww2;ship, sunk in 1940;RMS Lancastria;Lancastria
Q543302;Scuttling of SMS Dresden;1915;50;ship ww1;Dresden-class cruiser, scuttled in 1915;SMS Dresden;Dresden
Q176507;Scuttling of SMS Friedrich der Grosse;1919;50;ship;Kaiser-class battleship, scuttled in 1919;SMS Friedrich der Grosse;Friedrich der Grosse
Q569325;Scuttling of SMS Grosser Kurfürst;1919;50;ship;König-class battleship, scuttled in 1919;SMS Grosser Kurfürst;Grosser Kurfürst
Q698414;Scuttling of SMS Kaiser;1919;50;ship;Kaiser-class battleship, scuttled in 1919;SMS Kaiser;Kaiser
Q204589;Sinking of SMS Pommern;1916;50;ship ww1;Deutschland-class battleship, sunk in 1916;SMS Pommern;Pommern
Q668839;Sinking of SMS Prinz Eugen;1922;50;ship;Tegetthoff-class battleship, sunk in 1922;SMS Prinz Eugen;Prinz Eugen
Q540411;Sinking of SMS Thüringen;1921;50;ship;Helgoland-class battleship, sunk in 1921;SMS Thüringen;Thüringen
Q1968193;Sinking of the Shimakaze;1944;50;ship ww2;Japanese destroyer, sunk in 1944;Japanese destroyer Shimakaze;Shimakaze
Q740410;Loss of the Surcouf;1942;50;ship;French submarine, lost in 1942;French submarine Surcouf;Surcouf|Surcouf (N N 3)
Q1781617;Sinking of the Suzuya;1944;50;ship ww2;Mogami-class cruiser, sunk in 1944;Japanese cruiser Suzuya;Suzuya
Q1891409;Sinking of the Taihō;1944;50;ship ww2;armored aircraft carrier, sunk in 1944;Japanese aircraft carrier Taihō;Taihō|Taihou
Q966226;Sinking of the Terra Nova;1943;50;ship;ship, sunk in 1943;;Terra Nova|Terra Nova (loď)
Q699024;Scuttling of U-29;1945;50;ship;Type VIIA submarine, scuttled in 1945;U-29
Q1153029;Wreck of the Varyag;1920;50;ship;Russian protected cruiser, wrecked in 1920;Russian cruiser Varyag;Varyag|Variag
Q210426;Sinking of the Yūbari;1944;50;ship ww2;light cruiser, sunk in 1944;Japanese cruiser Yūbari;Yūbari|Yuubari
Q228680;Sinking of the Zuihō;1944;50;ship ww2;Zuihō-class aircraft carrier, sunk in 1944;Japanese aircraft carrier Zuihō;Zuihō|Zuihou
Q390455;Sinking of the Agano;1944;49;ship;Agano-class cruiser, sunk in 1944;Japanese cruiser Agano;Agano
Q725335;Sinking of the Ashigara;1945;49;ship ww2;Myōkō-class cruiser, sunk in 1945;Japanese cruiser Ashigara;Ashigara
Q966244;Sinking of the Ayanami;1942;49;ship ww2;Fubuki-class destroyer, sunk in 1942;Japanese destroyer Ayanami;Ayanami
Q910512;Sinking of the Bretagne;1940;49;ship;Bretagne-class battleship, sunk in 1940;French battleship Bretagne;Bretagne
Q635782;Scuttling of the Dunkerque;1942;49;ship ww2;Dunkerque-class battleship, scuttled in 1942;French battleship Dunkerque;Dunkerque
Q661264;Sinking of HMAS Perth;1942;49;ship ww2;Perth-class light cruiser, sunk in 1942;HMAS Perth|HMS Amphion;Perth
Q967341;Sinking of HMS Dorsetshire;1942;49;ship;County-class heavy cruiser, sunk in 1942;HMS Dorsetshire;Dorsetshire
Q1032039;Sinking of HMS Good Hope;1914;49;ship ww1;Drake-class armored cruiser, sunk in 1914;HMS Good Hope;Good Hope
Q1303953;Scuttling of HMS Manchester;1942;49;ship;Gloucester-class light cruiser, scuttled in 1942;HMS Manchester;Manchester
Q1652830;Scuttling of I-58;1946;49;ship;Type B3 submarine, scuttled in 1946;I-58|Japanese submarine I-58
Q708046;Sinking of the Kormoran;1941;49;ship ww2;ship scuttled off the coast of Western Australia after battle with HMAS…;German auxiliary cruiser Kormoran;Kormoran|Raider G
Q1850384;Sinking of the Mogami;1944;49;ship ww2;Mogami-class cruiser, sunk in 1944;Japanese cruiser Mogami;Mogami
Q1851781;Scuttling of the Myōkō;1946;49;ship;Myōkō-class cruiser, scuttled in 1946;Japanese cruiser Myōkō;Myōkō|Myoukou
Q2574602;Sinking of the Noshiro;1944;49;ship ww2;Agano-class cruiser, sunk in 1944;Japanese cruiser Noshiro;Noshiro
Q723031;Sinking of the Petropavlovsk (1941);1941;49;ship;Gangut-class battleship, sunk in 1941;Russian battleship Petropavlovsk;Petropavlovsk
Q649829;Sinking of SM U-1;1919;49;ship;German Type U 1 submarine, sunk in 1919;SM U-1|German Type U 1 submarine|U-1 submarine;U-1
Q1753417;Sinking of SS Sultana;1865;49;;US steamboat, sunk in 1865;SS Sultana;Sultana;Revolutions of 1820
Q1897025;Sinking of the Sakawa;1946;49;ship;Agano-class cruiser, sunk in 1946;Japanese cruiser Sakawa;Sakawa
Q1490069;Sinking of the Sendai;1943;49;ship ww2;Sendai-class cruiser, sunk in 1943;Japanese cruiser Sendai;Sendai
Q6290718;Sinking of the Tenryū;1942;49;ship;Tenryū-class cruiser, sunk in 1942;Japanese cruiser Tenryū;Tenryū|Tenryuu
Q556313;Sinking of U-1;1940;49;ship ww2;Type IIA submarine, sunk in 1940;U-1
Q683326;Sinking of U-110;1941;49;ship;Type IXB submarine, sunk in 1941;U-110
Q699258;Sinking of U-234;1947;49;ship;Type X submarine, sunk in 1947;U-234
Q602503;Sinking of U-31;1940;49;ship ww2;Type VIIA submarine, sunk in 1940;U-31
Q690070;Sinking of U-331;1942;49;ship;Type VIIC submarine, sunk in 1942;U-331
Q656087;Scuttling of U-552;1945;49;ship ww2;Type VIIC submarine, scuttled in 1945;U-552
Q606760;Sinking of U-9;1944;49;ship ww2;Type IIB submarine, sunk in 1944;U-9
Q706456;Sinking of U-99;1941;49;ship;Type VIIB submarine, sunk in 1941;U-99
Q3236405;Sinking of USS New York;1948;49;ship;New York-class battleship, sunk in 1948;USS New York;BB-34|New York
Q546494;Sinking of USS Washington;1924;49;ship;Colorado-class battleship, sunk in 1924;USS Washington;BB-47|Washington
Q2035199;Sinking of the Wakatsuki;1944;49;ship ww2;Akizuki-class destroyer, sunk in 1944;Japanese destroyer Wakatsuki;Wakatsuki
Q1572828;Sinking of the Méduse;1816;49;ship;Pallas-class frigate, sunk in 1816;French frigate Méduse;Medusa|Raft of the Medusa|Méduse|les ténèbres
Q683174;Sinking of the Armenia;1941;48;ship ww2;hospital ship, sunk in 1941;Soviet hospital ship Armenia;Armenia
Q597443;Sinking of CSS Alabama;1864;48;ship;screw sloop-of-war, sunk in 1864;CSS Alabama;Alabama
Q4564982;Sinking of the Chitose;1944;48;ship ww2;Chitose-class aircraft carrier, sunk in 1944;Japanese aircraft carrier Chitose;Chitose
Q819917;Scuttling of the Dubrovnik;1945;48;ship ww2;Yugoslav destroyer, scuttled in 1945;Yugoslav destroyer Dubrovnik;Dubrovnik
Q2721169;Sinking of the Fiume;1941;48;ship ww2;Zara-class cruiser, sunk in 1941;Italian cruiser Fiume;Fiume
Q288299;Sinking of HMS Audacious;1914;48;ship ww1;King George V-class dreadnought battleship, sunk in 1914;HMS Audacious;Audacious
Q1564402;Sinking of HMS Black Prince;1916;48;ship ww1;Duke of Edinburgh-class armoured cruiser, sunk in 1916;HMS Black Prince;Black Prince
Q258537;Sinking of HMS Cossack;1941;48;ship ww2;Tribal-class destroyer, sunk in 1941;HMS Cossack;Cossack
Q340193;Sinking of HMS Defence;1916;48;ship ww1;Minotaur-class armoured cruiser, sunk in 1916;HMS Defence;Defence
Q702335;Scuttling of HMS Edinburgh;1942;48;ship;Edinburgh-class light cruiser, scuttled in 1942;HMS Edinburgh;Edinburgh
Q2541382;Sinking of HMS Emperor of India;1931;48;ship;Iron Duke-class dreadnought battleship, sunk in 1931;HMS Emperor of India;Emperor of India
Q1564927;Sinking of HMS Irresistible;1915;48;ship ww1;Formidable-class pre-dreadnought battleship, sunk in 1915;HMS Irresistible;Irresistible
Q1032063;Sinking of HMS Monmouth;1914;48;ship ww1;Monmouth-class armored cruiser, sunk in 1914;HMS Monmouth;Monmouth
Q941405;Sinking of HMS Neptune;1941;48;ship ww2;Leander-class light cruiser, sunk in 1941;HMS Neptune;Neptune
Q659894;Scuttling of HMS Southampton;1941;48;ship;Southampton-class light cruiser, scuttled in 1941;HMS Southampton;Southampton
Q2597229;Sinking of the Hatsukaze;1943;48;ship ww2;Kagerō-class destroyer, sunk in 1943;Japanese destroyer Hatsukaze;Hatsukaze
Q768460;Sinking of the Hatsuzuki;1944;48;ship ww2;Akizuki-class destroyer, sunk in 1944;Japanese destroyer Hatsuzuki;Hatsuzuki
Q1735510;Sinking of the Kasumi;1945;48;ship;Asashio-class destroyer, sunk in 1945;Japanese destroyer Kasumi;Kasumi
Q2234969;Sinking of the Kuroshio;1943;48;ship ww2;Kagerō-class destroyer, sunk in 1943;Japanese destroyer Kuroshio;Kuroshio
Q1786340;Sinking of the Maya;1944;48;ship ww2;Takao-class cruiser, sunk in 1944;Japanese cruiser Maya;Maya
Q3273373;Sinking of the Miyuki;1934;48;ship;Fubuki-class destroyer, sunk in 1934;Japanese destroyer Miyuki;Miyuki
Q2638600;Sinking of the Nagara;1944;48;ship ww2;Nagara-class cruiser, sunk in 1944;Japanese cruiser Nagara;Nagara
Q1036566;Sinking of the Naka;1944;48;ship ww2;Sendai-class cruiser, sunk in 1944;Japanese cruiser Naka;Naka
Q1117331;Wreck of the Nimrod;1919;48;ship;sailing ship, wrecked in 1919;;Nimrod
Q615189;Scuttling of the Nuestra Señora de la Santísima Trinidad;1805;48;ship;first-rate ship of the line, scuttled in 1805;;Santísima Trinidad|Nuestra Señora de la Santísima Trinidad|La Real
Q912950;Loss of ORP Orzeł;1940;48;ship;Orzeł-class submarine of the Polish Navy, lost in 1940;ORP Orzeł|ORP Orzeł (85A);Orzeł
Q1250341;Sinking of RMS Laconia;1942;48;ship ww2;ocean liner, sunk in 1942;RMS Laconia;Laconia
Q2302040;Wreck of RMS Oceanic;1914;48;ship;ocean liner, wrecked in 1914;RMS Oceanic|HMS Oceanic;Oceanic
Q698755;Wreck of SM U-20;1916;48;ship;German submarine, wrecked in 1916;SM U-20;U-20
Q552817;Sinking of SMS Baden;1921;48;ship;Bayern-class battleship, sunk in 1921;SMS Baden;Baden
Q553845;Sinking of SMS Friedrich Carl;1914;48;ship ww1;Prinz Adalbert-class cruiser, sunk in 1914;SMS Friedrich Carl;Friedrich Carl
Q470400;Scuttling of SMS Kronprinz;1919;48;ship;König-class battleship, scuttled in 1919;SMS Kronprinz;Kronprinz
Q167085;Wreck of SMS Magdeburg;1914;48;ship ww1;Magdeburg-class cruiser, wrecked in 1914;SMS Magdeburg;Magdeburg
Q481485;Scuttling of SMS Markgraf;1919;48;ship;König-class battleship, scuttled in 1919;SMS Markgraf;Markgraf
Q475642;Sinking of SMS Ostfriesland;1921;48;ship;Helgoland-class battleship, sunk in 1921;SMS Ostfriesland;Ostfriesland
Q5874775;Sinking of the San José;1708;48;;Spanish galleon, sunk in 1708;;San José|Spanish galleon San José
Q706237;Sinking of U-100;1941;48;ship;Type VIIB submarine, sunk in 1941;U-100
Q5551507;Scuttling of U-1206;1945;48;ship;Type VIIC submarine, scuttled in 1945
Q700936;Scuttling of U-18;1944;48;ship;Type IIB submarine, scuttled in 1944;U-18
Q555961;Sinking of U-2;1944;48;ship ww2;Type IIA submarine, sunk in 1944;U-2
Q573194;Sinking of U-27;1939;48;ship ww2;Type VIIA submarine, sunk in 1939;U-27
Q673414;Scuttling of U-48;1945;48;ship;Type VIIB submarine, scuttled in 1945;U-48
Q666646;Sinking of U-95;1941;48;ship;Type VIIC submarine, sunk in 1941;U-95
Q2119791;Sinking of USS Chicago;1943;48;ship ww2;Northampton-class cruiser, sunk in 1943;USS Chicago;CA-29|Chicago
Q2700368;Sinking of USS Idaho;1941;48;ship;Mississippi-class pre-dreadnought battleship, sunk in 1941;USS Idaho|Greek battleship Lemnos;BB-24|Idaho
Q5229080;Sinking of USS Johnston;1944;48;ship ww2;Fletcher-class destroyer, sunk in 1944;USS Johnston|USS Johnston,DD-557;Johnston
Q2060895;Sinking of USS Princeton;1944;48;ship ww2;Independence-class aircraft carrier, sunk in 1944;USS Princeton;Princeton
Q4385050;Scuttling of the Yura;1942;48;ship ww2;Nagara-class cruiser, scuttled in 1942;Japanese cruiser Yura;Yura
Q2465427;Sinking of the Ōyodo;1945;48;ship ww2;World War II cruiser, sunk in 1945;Japanese cruiser Ōyodo;Ōyodo|Ooyodo
Q686392;Sinking of AHS Centaur;1943;47;;shipwreck in Queensland, sunk in 1943;AHS Centaur;Centaur
Q452508;Sinking of the Amagi;1945;47;ship ww2;Unryū-class aircraft carrier, sunk in 1945;Japanese aircraft carrier Amagi;Amagi
Q452513;Sinking of the Amagiri;1944;47;ship ww2;Fubuki-class destroyer, sunk in 1944;Japanese destroyer Amagiri;Amagiri
Q2234982;Sinking of the Amatsukaze;1945;47;ship ww2;Kagerō-class destroyer, sunk in 1945;Japanese destroyer Amatsukaze;Amatsukaze
Q2596664;Sinking of the Asashio;1943;47;ship ww2;Asashio-class destroyer, sunk in 1943;Japanese destroyer Asashio;Asashio
Q1091137;Sinking of the Chōkai;1944;47;ship ww2;Takao-class cruiser, sunk in 1944;Japanese cruiser Chōkai;Chōkai|Choukai
Q972631;Loss of the Flor de la Mar;1511;47;ship;carrack of the Portuguese Navy, lost in 1511;;Flor de la Mar
Q1564496;Sinking of HMS Centurion;1944;47;ship ww2;King George V-class dreadnought battleship, sunk in 1944;HMS Centurion;Centurion
Q1265295;Sinking of HMS Cornwall;1942;47;ship ww2;County-class heavy cruiser, sunk in 1942;HMS Cornwall;Cornwall
Q1660279;Sinking of the Imperatritsa Mariya;1916;47;ship;Imperatritsa Mariya-class battleship, sunk in 1916;Russian battleship Imperatritsa Mariya;Imperatritsa Mariya
Q1573425;Sinking of the Jintsū;1943;47;ship ww2;Sendai-class cruiser, sunk in 1943;Japanese cruiser Jintsū;Jintsū|Jintsuu
Q2990067;Sinking of the Kagerō;1943;47;ship ww2;Kagerō-class destroyer, sunk in 1943;Japanese destroyer Kagerō;Kagerō|Kagerou
Q4387245;Sinking of the Katori;1944;47;ship ww2;Katori-class cruiser, sunk in 1944;Japanese cruiser Katori;Katori
Q1509361;Sinking of MV Georgic;1941;47;ship;ship, sunk in 1941;MV Georgic;Georgic
Q942121;Sinking of the Maikaze;1944;47;ship ww2;Kagerō-class destroyer, sunk in 1944;Japanese destroyer Maikaze;Maikaze
Q2596658;Sinking of the Oyashio;1943;47;ship ww2;Kagerō-class destroyer, sunk in 1943;Japanese destroyer Oyashio;Oyashio
Q1797740;Sinking of RMS Republic;1909;47;;Steamship, sunk in 1909;RMS Republic;Republic
Q2065996;Scuttling of the Rostislav;1920;47;ship;Russian battleship, scuttled in 1920;Russian battleship Rostislav;Rostislav
Q881059;Sinking of SM U-21;1919;47;ship;submarine, sunk in 1919;SM U-21;U-21
Q316660;Sinking of SMS Frauenlob;1916;47;ship ww1;Gazelle-class cruiser, sunk in 1916;SMS Frauenlob;Frauenlob
Q574063;Scuttling of SMS Kaiserin;1919;47;ship;Kaiser-class battleship, scuttled in 1919;SMS Kaiserin;Kaiserin
Q537534;Scuttling of SMS Kaiserin Elisabeth;1914;47;ship;Kaiser Franz Joseph I-class protected cruiser, scuttled in 1914;SMS Kaiserin Elisabeth;Kaiserin Elisabeth
Q544342;Wreck of SMS Niobe;1943;47;ship ww2;Gazelle-class cruiser, wrecked in 1943;SMS Niobe;Niobe
Q553097;Sinking of SMS Nürnberg;1914;47;ship ww1;Königsberg-class cruiser, sunk in 1914;SMS Nürnberg;Nürnberg
Q551918;Scuttling of SMS Prinzregent Luitpold;1919;47;ship;Kaiser-class battleship, scuttled in 1919;SMS Prinzregent Luitpold;Prinzregent Luitpold
Q569340;Sinking of SMS Yorck;1914;47;ship ww1;Roon-class cruiser, sunk in 1914;SMS Yorck;Yorck
Q1913422;Loss of SS Baychimo;1931;47;ship;ship, lost in 1931;SS Baychimo;Baychimo
Q1739279;Sinking of SS Rex;1944;47;ship ww2;Italian Ocean Liner, sunk in 1944;SS Rex;Rex|TN Rex
Q614147;Scuttling of the Sevastopol;1905;47;ship;Petropavlovsk-class battleship, scuttled in 1905;Russian battleship Sevastopol;Sevastopol
Q1564067;Sinking of the Slava;1917;47;ship;Borodino-class battleship, sunk in 1917;Russian battleship Slava;Slava
Q690414;Sinking of the Struma;1942;47;;schooner, sunk in 1942;MV Struma;Struma
Q2990150;Sinking of the Tanikaze;1944;47;ship ww2;Kagerō-class destroyer, sunk in 1944;Japanese destroyer Tanikaze;Tanikaze
Q645352;Sinking of the Teruzuki;1942;47;ship ww2;Akizuki-class destroyer, sunk in 1942;Japanese destroyer Teruzuki;Teruzuki
Q1138094;Scuttling of the Tosa;1925;47;ship;Tosa-class battleship, scuttled in 1925;Japanese battleship Tosa;Tosa
Q549265;Sinking of U-124;1943;47;ship;Type IXB submarine, sunk in 1943;U-124
Q655312;Sinking of U-28;1944;47;ship;Type VIIA submarine, sunk in 1944;U-28
Q689352;Sinking of U-34;1943;47;ship ww2;Type VIIA submarine, sunk in 1943;U-34
Q689619;Scuttling of U-35;1939;47;ship;Type VIIA submarine, scuttled in 1939;U-35
Q666463;Scuttling of U-46;1945;47;ship;Type VIIB submarine, scuttled in 1945;U-46
Q2651061;Scuttling of U-511;1946;47;ship;Type IXC submarine, scuttled in 1946;U-511|Japanese submarine Ro-500|Ro-500
Q549452;Sinking of U-73;1943;47;ship;Type VIIB submarine, sunk in 1943;U-73
Q700927;Sinking of U-864;1945;47;ship;Type IXD-1 submarine, sunk in 1945;U-864
Q523968;Sinking of USS Arkansas;1946;47;ship;Wyoming-class battleship, sunk in 1946;USS Arkansas;BB-33|Arkansas
Q659127;Sinking of USS Bismarck Sea;1945;47;ship ww2;Casablanca-class escort carrier, sunk in 1945;USS Bismarck Sea;Bismarck Sea
Q1694882;Loss of USS Cyclops;1918;47;;Proteus-class collier, lost in 1918;USS Cyclops;AC-4|Cyclops
Q2344799;Sinking of USS Iowa;1923;47;ship;pre-dreadnought battleship, sunk in 1923;USS Iowa|Battleship No. 4|Coast Battleship No. 4;BB-4|IX 6|Iowa
Q3241668;Sinking of USS Texas;1911;47;ship;second-class battleship, sunk in 1911;USS Texas;San Marcos|Old Hoodoo|Texas
Q573099;Sinking of the Unryū;1944;47;ship ww2;Unryū-class aircraft carrier, sunk in 1944;Japanese aircraft carrier Unryū;Unryū|Unryuu
Q683457;Scuttling of the Wilhelm Bauer;1945;47;ship ww2;Type XXI submarine, scuttled in 1945;German submarine Wilhelm Bauer;Wilhelm Bauer
Q3272642;Sinking of the Abukuma;1944;46;ship ww2;Nagara-class cruiser, sunk in 1944;Japanese cruiser Abukuma;Abukuma
Q2990077;Sinking of the Akigumo;1944;46;ship ww2;Kagerō-class destroyer, sunk in 1944;Japanese destroyer Akigumo;Akigumo
Q2829090;Sinking of the Akizuki;1944;46;ship ww2;Akizuki-class destroyer, sunk in 1944;Japanese destroyer Akizuki;Akizuki
Q2990141;Sinking of the Arashi;1943;46;ship ww2;Kagerō-class destroyer, sunk in 1943;Japanese destroyer Arashi;Arashi
Q2991428;Sinking of the Arashio;1943;46;ship ww2;Asashio-class destroyer, sunk in 1943;Japanese destroyer Arashio;Arashio
Q2991436;Sinking of the Asagumo;1944;46;ship ww2;Asashio-class destroyer, sunk in 1944;Japanese destroyer Asagumo;Asagumo
Q1075085;Sinking of the Chiyoda;1944;46;ship ww2;Chitose-class aircraft carrier, sunk in 1944;Japanese aircraft carrier Chiyoda;Chiyoda
Q2384566;Sinking of the Dmitrii Donskoi;1905;46;ship;Russian armoured cruiser, sunk in 1905;Russian cruiser Dmitrii Donskoi;Dmitrii Donskoi
Q2704292;Sinking of the Fubuki;1942;46;ship ww2;Fubuki-class destroyer, sunk in 1942;Japanese destroyer Fubuki;Fubuki
Q1550379;Sinking of HMS Janus;1944;46;ship ww2;K and N-class destroyer, sunk in 1944;HMS Janus;Janus
Q1748893;Wreck of HMS Raleigh;1922;46;ship;Hawkins-class heavy cruiser, wrecked in 1922;HMS Raleigh;Raleigh
Q1032093;Sinking of HMS Rawalpindi;1939;46;ship ww2;ocean liner converted to armed merchant cruiser, sunk in 1939;HMS Rawalpindi;Rawalpindi
Q1565641;Sinking of HMS Vanguard;1917;46;ship ww1;St, sunk in 1917;HMS Vanguard;Vanguard
Q1354883;Sinking of HMS Warrior;1916;46;ship ww1;Warrior-class armoured cruiser, sunk in 1916;HMS Warrior;Warrior
Q3270502;Sinking of HNLMS Java;1942;46;ship ww2;Dutch Java-class light cruiser, sunk in 1942;HNLMS Java;Java
Q2990119;Sinking of the Hagikaze;1943;46;ship ww2;Kagerō-class destroyer, sunk in 1943;Japanese destroyer Hagikaze;Hagikaze
Q1936625;Sinking of the Harusame;1944;46;ship ww2;Shiratsuyu-class destroyer, sunk in 1944;Japanese destroyer Harusame;Harusame
Q3272233;Sinking of the Hatsushimo;1945;46;ship ww2;Hatsuharu-class destroyer, sunk in 1945;Japanese destroyer Hatsushimo;Hatsushimo
Q388132;Sinking of the Hayashio;1942;46;ship ww2;Kagerō-class destroyer, sunk in 1942;Japanese destroyer Hayashio;Hayashio
Q3274931;Sinking of the Isuzu;1945;46;ship ww2;Nagara-class cruiser, sunk in 1945;Japanese cruiser Isuzu;Isuzu
Q2698119;Wreck of the Kanrin Maru;1871;46;ship;first Japanese screw-driven steam corvette, wrecked in 1871;Kanrin Maru|Japanese corvette Kanrin Maru
Q2491636;Sinking of the Kawachi;1918;46;ship;Kawachi-class battleship, sunk in 1918;Japanese battleship Kawachi;Kawachi
Q1937266;Sinking of the Kawakaze;1943;46;ship ww2;Shiratsuyu-class destroyer, sunk in 1943;Japanese destroyer Kawakaze;Kawakaze
Q1777241;Sinking of the Knyaz Suvorov;1905;46;ship;Borodino-class battleship, sunk in 1905;Russian battleship Knyaz Suvorov;Knyaz Suvorov
Q2990133;Scuttling of the Makigumo;1943;46;ship ww2;Yūgumo-class destroyer, scuttled in 1943;Japanese destroyer Makigumo;Makigumo
Q2991408;Sinking of the Minegumo;1943;46;ship ww2;Asashio-class destroyer, sunk in 1943;Japanese destroyer Minegumo;Minegumo
Q2597216;Sinking of the Natsushio;1942;46;ship ww2;Kagerō-class destroyer, sunk in 1942;Japanese destroyer Natsushio;Natsushio
Q570922;Sinking of the Nowaki;1944;46;ship ww2;Kagerō-class destroyer, sunk in 1944;Japanese destroyer Nowaki;Nowaki
Q118203;Sinking of ORP Grom;1940;46;ship;Grom-class destroyer, sunk in 1940;ORP Grom;Grom
Q2384053;Sinking of the Peresvet;1917;46;ship;Peresvet-class battleship, sunk in 1917;Russian battleship Peresvet;Peresvet
Q2113916;Scuttling of the Provence;1942;46;ship;Bretagne-class battleship, scuttled in 1942;French battleship Provence;Provence
Q205588;Sinking of RMS Britannia;1880;46;ship;ocean liner of the British and North American Royal Mail Steam Packet…;RMS Britannia;Britannia
Q918482;Wreck of RMS Celtic;1928;46;ship;Big Four-class ocean liner converted to armed merchant cruiser, wrecked in…;RMS Celtic|HMS Celtic;Celtic
Q574099;Scuttling of SMS König Albert;1919;46;ship;Kaiser-class battleship, scuttled in 1919;SMS König Albert;König Albert
Q554838;Sinking of SMS Prinz Adalbert;1915;46;ship ww1;Prinz Adalbert-class cruiser, sunk in 1915;SMS Prinz Adalbert;Prinz Adalbert
Q547324;Sinking of SMS Rostock;1916;46;ship ww1;Karlsruhe-class cruiser, sunk in 1916;SMS Rostock;Rostock
Q644337;Wreck of SMS Seeadler;1917;46;ship ww1;ship, wrecked in 1917;SMS Seeadler;Seeadler
Q7394081;Sinking of SS Montevideo Maru;1942;46;ship;Japanese ship, sunk in 1942;SS Montevideo Maru|Montevideo Maru
Q1298146;Loss of SS Naronic;1893;46;ship;Irish steamship, lost in 1893;SS Naronic;Naronic
Q1376616;Wreck of SS Norge;1904;46;;Danish passenger liner, wrecked in 1904;SS Norge;Norge
Q32276;Sinking of SS Thistlegorm;1941;46;ship ww2;British armed Merchant Navy ship, sunk in 1941;SS Thistlegorm;Thistlegorm
Q175437;Sinking of SS Vega;1903;46;ship;Swedish barque, sunk in 1903;SS Vega;Vega
Q1937254;Sinking of the Shigure;1945;46;ship ww2;Shiratsuyu-class destroyer, sunk in 1945;Japanese destroyer Shigure;Shigure
Q2990051;Sinking of the Shiranui;1944;46;ship;Kagerō-class destroyer, sunk in 1944;Japanese destroyer Shiranui;Shiranui|Shiranuhi
Q2298889;Scuttling of the Strasbourg;1942;46;ship ww2;Dunkerque-class battleship, scuttled in 1942;French battleship Strasbourg;Strasbourg
Q1812747;Sinking of the Takao;1946;46;ship;Takao-class cruiser, sunk in 1946;Japanese cruiser Takao;Takao
Q1817205;Sinking of the Tama;1944;46;ship;Kuma-class cruiser, sunk in 1944;Japanese cruiser Tama;Tama
Q566203;Sinking of U-107;1944;46;ship;Type IXB submarine, sunk in 1944;U-107
Q618638;Scuttling of U-11;1945;46;ship;Type IIB submarine, scuttled in 1945;U-11
Q554568;Sinking of U-132;1942;46;ship;Type VIIC submarine, sunk in 1942;U-132
Q821510;Scuttling of U-19;1944;46;ship;Type IIB submarine, scuttled in 1944;U-19
Q689652;Scuttling of U-20;1944;46;ship ww2;Type IIB submarine, scuttled in 1944;U-20
Q4051940;Loss of U-206;1941;46;ship ww2;Type VIIC submarine, lost in 1941;U-206
Q2332328;Sinking of U-210;1942;46;ship ww2;Type VIIC submarine, sunk in 1942;U-210
Q689670;Scuttling of U-23;1944;46;ship;Type IIB submarine, scuttled in 1944;U-23
Q563438;Sinking of U-255;1945;46;ship;Type VIIC submarine, sunk in 1945;U-255
Q621713;Scuttling of U-26;1940;46;ship;Type I submarine, scuttled in 1940;U-26
Q571346;Sinking of U-32;1940;46;ship ww2;Type VIIA submarine, sunk in 1940;U-32
Q689624;Sinking of U-36;1939;46;ship ww2;Type VIIA submarine, sunk in 1939;U-36
Q549491;Sinking of U-45;1939;46;ship ww2;Type VIIB submarine, sunk in 1939;U-45
Q559159;Sinking of U-5;1943;46;ship ww2;Type II submarine, sunk in 1943;U-5
Q471593;Sinking of U-52;1945;46;ship;Type VIIB submarine, sunk in 1945;U-52
Q689369;Sinking of U-534;1945;46;ship;Type IXC/40 submarine, sunk in 1945;U-534
Q554623;Sinking of U-557;1941;46;ship;Type VIIC submarine, sunk in 1941;U-557
Q655243;Scuttling of U-57;1945;46;ship;Type IIC submarine, scuttled in 1945;U-57
Q558989;Scuttling of U-6;1945;46;ship ww2;Type IIA submarine, scuttled in 1945;U-6
Q689663;Sinking of U-69;1943;46;ship;Type VIIC submarine, sunk in 1943;U-69
Q576253;Sinking of U-7;1944;46;ship ww2;Type IIB submarine, sunk in 1944;U-7
Q575960;Scuttling of U-8;1945;46;ship ww2;Type IIB submarine, scuttled in 1945;U-8
Q554550;Sinking of U-82;1942;46;ship;Type VIIC submarine, sunk in 1942;U-82
Q2706100;Sinking of USS Alabama;1921;46;ship;Illinois-class battleship, sunk in 1921;USS Alabama;BB-8|Alabama
Q281442;Sinking of USS Atlanta;1942;46;ship ww2;Atlanta-class cruiser, sunk in 1942;USS Atlanta;CL-51|Atlanta
Q605764;Sinking of USS Gambier Bay;1944;46;ship ww2;Casablanca-class escort carrier, sunk in 1944;USS Gambier Bay;Gambier Bay
Q1701704;Sinking of USS Helena;1943;46;ship ww2;Brooklyn-class light cruiser, sunk in 1943;USS Helena;CL-50|Helena
Q2003934;Sinking of USS Juneau;1942;46;ww2;Atlanta-class cruiser, sunk in 1942;USS Juneau;Juneau
Q2697074;Scuttling of USS Massachusetts;1921;46;ship;Indiana-class battleship, scuttled in 1921;USS Massachusetts|Battleship No. 2|Coast Battleship Number 2;BB-2|Massachusetts
Q705170;Sinking of the Yashima;1904;46;ship;Fuji-class battleship, sunk in 1904;Japanese battleship Yashima;Yashima
Q1275570;Scuttling of the Zagreb;1941;46;ship ww2;Beograd-class destroyer, scuttled in 1941;Yugoslav destroyer Zagreb;Zagreb
Q4387276;Sinking of the Ōi;1944;46;ship ww2;Kuma-class cruiser, sunk in 1944;Japanese cruiser Ōi;Ooi
Q359109;Sinking of the Admiral Nakhimov;1905;45;ship;Russian armored cruiser, sunk in 1905;Russian cruiser Admiral Nakhimov;Admiral Nakhimov|Admiral Nakimoff
Q4384531;Sinking of the Akatsuki;1942;45;ship ww2;Akatsuki-class destroyer, sunk in 1942;Japanese destroyer Akatsuki;Akatsuki
Q2463710;Sinking of the Akishimo;1944;45;ship;Yūgumo-class destroyer, sunk in 1944;Japanese destroyer Akishimo;Akishimo
Q419399;Sinking of the Akitsu Maru;1944;45;ship ww2;Akitsu Maru-class carrier, sunk in 1944;Akitsu Maru|Japanese aircraft carrier Akitsu Maru
Q2623266;Sinking of the Alberto di Giussano;1941;45;ship ww2;Giussano-class cruiser, sunk in 1941;Italian cruiser Alberto di Giussano;Alberto di Giussano|Alberto da Giussano
Q2464599;Scuttling of the Algérie;1942;45;ship ww2;French heavy cruiser Algérie, scuttled in 1942;French cruiser Algérie;Algérie
Q3613557;Sinking of the Amalfi;1915;45;ship;Pisa-class cruiser, sunk in 1915;Italian cruiser Amalfi;Amalfi
Q1481262;Scuttling of the Aquila;1945;45;ship ww2;unfinished Italian aircraft carrier, scuttled in 1945;Italian aircraft carrier Aquila;Aquila
Q2991398;Sinking of the Arare;1942;45;ship ww2;Asashio-class destroyer, sunk in 1942;Japanese destroyer Arare;Arare
Q431187;Sinking of the Armando Diaz;1941;45;ship ww2;Cadorna-class cruiser, sunk in 1941;Italian cruiser Armando Diaz;Armando Diaz
Q946846;Sinking of the Asashimo;1945;45;ship ww2;Yūgumo-class destroyer, sunk in 1945;Japanese destroyer Asashimo;Asashimo
Q2738185;Sinking of the Bartolomeo Colleoni;1940;45;ship ww2;Giussano-class cruiser, sunk in 1940;Italian cruiser Bartolomeo Colleoni;Bartolomeo Colleoni
Q1566873;Sinking of the Beograd;1945;45;ship ww2;Beograd-class destroyer, sunk in 1945;Yugoslav destroyer Beograd;Beograd
Q2528613;Sinking of the Bolzano;1944;45;ship ww2;Trento-class cruiser, sunk in 1944;Italian cruiser Bolzano;Bolzano
Q895314;Sinking of the Bouvet;1915;45;ship;pre-dreadnought battleship, sunk in 1915;French battleship Bouvet;Bouvet
Q4801479;Sinking of the Courbet;1944;45;ship ww2;Courbet-class battleship, sunk in 1944;French battleship Courbet;Courbet
Q637886;Sinking of the Elli;1940;45;ship ww2;Chao Ho-class cruiser, sunk in 1940;Greek cruiser Elli;Elli|Fei Hong
Q1303961;Sinking of HMAS Canberra;1942;45;ship ww2;Kent-class heavy cruiser, sunk in 1942;HMAS Canberra;Canberra
Q705231;Sinking of HMS Aurora;1949;45;ship;Arethusa-class light cruiser, sunk in 1949;HMS Aurora;Chung King|Tchoung King|Aurora
Q2623493;Sinking of HMS Curacoa;1942;45;ship ww2;C-class light cruiser, sunk in 1942;HMS Curacoa;Curacoa
Q1308278;Wreck of HMS Effingham;1940;45;ship ww2;Hawkins-class heavy cruiser, wrecked in 1940;HMS Effingham;Effingham
Q1281259;Sinking of HMS Fiji;1941;45;ship;Crown Colony-class light cruiser, sunk in 1941;HMS Fiji;Fiji
Q1564791;Wreck of HMS Hardy;1940;45;ship;G and H-class destroyer, wrecked in 1940;HMS Hardy;Hardy
Q1564801;Sinking of HMS Hawke;1914;45;ship ww1;Edgar-class protected cruiser, sunk in 1914;HMS Hawke;Hawke
Q2537211;Sinking of HMS Penelope;1944;45;ship;Arethusa-class light cruiser, sunk in 1944;HMS Penelope;Penelope
Q1517225;Sinking of HMS Sikh;1942;45;ship;Tribal-class destroyer, sunk in 1942;HMS Sikh;Sikh
Q1565575;Sinking of HMS Trinidad;1942;45;ship;Crown Colony-class light cruiser, sunk in 1942;HMS Trinidad;Trinidad
Q1502183;Sinking of HMS Victoria;1893;45;;Victoria-class ironclad battleship, sunk in 1893;HMS Victoria;Victoria
Q1032119;Sinking of HNoMS Norge;1940;45;ship;Eidsvold-class coastal defence ship, sunk in 1940;HNoMS Norge;Norge
Q705953;Sinking of the Hatsuse;1904;45;ship;Shikishima-class battleship, sunk in 1904;Japanese battleship Hatsuse;Hatsuse
Q5232729;Sinking of the Hatsuyuki;1943;45;ship;Fubuki-class destroyer, sunk in 1943;Japanese destroyer Hatsuyuki;Hatsuyuki
Q3232589;Sinking of I-19;1943;45;ship ww2;Type B1 submarine, sunk in 1943;I-19|Japanese submarine I-19
Q2299865;Sinking of the Ilmarinen;1941;45;ship ww2;Väinämöinen-class coastal defence ship, sunk in 1941;Finnish coastal defence ship Ilmarinen;Ilmarinen
Q2698076;Scuttling of the Imperatritsa Ekaterina Velikaya;1918;45;ship ww1;Imperatritsa Mariya-class battleship, scuttled in 1918;;Imperatritsa Ekaterina Velikaya
Q736411;Sinking of the Izumo;1945;45;ship ww2;Izumo-class armored cruiser, sunk in 1945;Japanese cruiser Izumo;Izumo
Q2543125;Sinking of the Kasuga;1945;45;ship;Kasuga-class cruiser, sunk in 1945;Japanese cruiser Kasuga;Kasuga
Q1570273;Sinking of the Kikuzuki;1942;45;ship ww2;Mutsuki-class destroyer, sunk in 1942;Japanese destroyer Kikuzuki;Kikuzuki
Q1571378;Sinking of the Kisaragi;1941;45;ship;Mutsuki-class destroyer, sunk in 1941;Japanese destroyer Kisaragi;Kisaragi
Q2415335;Sinking of the Kuma;1944;45;ship ww2;Kuma-class cruiser, sunk in 1944;Japanese cruiser Kuma;Kuma
Q2267415;Loss of L'Orient;1798;45;ship;ship of the line, lost in 1798;French ship Orient;L'Orient
Q2530641;Sinking of Leonardo da Vinci;1916;45;ship ww1;Conte di Cavour-class battleship, sunk in 1916;Italian battleship Leonardo da Vinci;Leonardo da Vinci
Q569645;Scuttling of MV Liemba;1916;45;ship;ship, scuttled in 1916;MV Liemba;Liemba
Q31357;Sinking of the Mars;1564;45;ship;Swedish warship, sunk in 1564;;Mars|Swedish warship Mars|Makalos
Q2991391;Sinking of the Michishio;1944;45;ship;Asashio-class destroyer, sunk in 1944;Japanese destroyer Michishio;Michishio
Q3893634;Sinking of the Mochizuki;1943;45;ship ww2;Mutsuki-class destroyer, sunk in 1943;Japanese destroyer Mochizuki;Mochizuki
Q4384992;Sinking of the Natori;1944;45;ship ww2;Nagara-class cruiser, sunk in 1944;Japanese cruiser Natori;Natori
Q2991418;Sinking of the Natsugumo;1942;45;ship ww2;Asashio-class destroyer, sunk in 1942;Japanese destroyer Natsugumo;Natsugumo
Q81894;Sinking of the Nisshin;1936;45;ship;Kasuga-class cruiser, sunk in 1936;Japanese cruiser Nisshin;Nisshin
Q960464;Scuttling of the Novik;1904;45;ship;Russian cruiser, scuttled in 1904;Russian cruiser Novik;Novik|Japanese aviso Suzuya
Q1572476;Sinking of the Nuestra Señora de Atocha;1622;45;ship;sailing ship, sunk in 1622;;Atocha|Nuestra Señora de Atocha;North-West Rebellion
Q1235159;Wreck of the Numancia;1916;45;ship;ship, wrecked in 1916;Spanish ironclad Numancia;Numancia
Q514367;Sinking of the Orion;1945;45;ship ww2;ship, sunk in 1945;German auxiliary cruiser Orion;Orion
Q2034212;Sinking of the Oslyabya;1905;45;ship;Peresvet-class battleship, sunk in 1905;Russian battleship Oslyabya;Oslyabya
Q209882;Sinking of the Pallada;1914;45;ship;Bayan-class cruiser, sunk in 1914;Russian cruiser Pallada;Pallada
Q993260;Sinking of the Pamiat Azova;1919;45;ship;Russian cruiser, sunk in 1919;Russian cruiser Pamiat Azova;Pamiat Azova
Q2384070;Sinking of the Pobeda;1904;45;ship;Peresvet-class battleship, sunk in 1904;Russian battleship Pobeda;Pobeda
Q11700192;Wreck of the Pourquoi-Pas?;1936;45;ship;ship, wrecked in 1936;;Pourquoi-Pas?
Q470724;Sinking of SMS Ariadne;1914;45;ship ww1;Gazelle-class cruiser, sunk in 1914;SMS Ariadne;Ariadne
Q319398;Sinking of SMS Hamburg;1944;45;ship;Bremen-class cruiser, sunk in 1944;SMS Hamburg;Hamburg
Q568894;Sinking of SMS Karlsruhe;1914;45;ship ww1;Karlsruhe-class cruiser, sunk in 1914;SMS Karlsruhe;Karlsruhe
Q470050;Sinking of SMS Leipzig;1914;45;ship ww1;Bremen-class cruiser, sunk in 1914;SMS Leipzig;Leipzig
Q535014;Sinking of SMS Mainz;1914;45;ship ww1;Kolberg-class cruiser, sunk in 1914;SMS Mainz;Mainz
Q476953;Sinking of SMS Strassburg;1944;45;ship;Magdeburg-class cruiser, sunk in 1944;SMS Strassburg;Taranto|Strassburg
Q2067040;Wreck of SS Sirius;1847;45;ship;wooden-hulled sidewheel steamship, wrecked in 1847;SS Sirius;Sirius
Q951000;Scuttling of SS Suevic;1942;45;ship;ship, scuttled in 1942;SS Suevic;Suevic
Q1551716;Sinking of the Sagiri;1941;45;ship;Fubuki-class destroyer, sunk in 1941;Japanese destroyer Sagiri;Sagiri
Q3271651;Sinking of the San Telmo;1819;45;ship;Spanish naval ship of the 18th and 19th centuries, sunk in 1819;Spanish ship San Telmo;San Telmo
Q3488229;Sinking of the Satsuki;1944;45;ship;Mutsuki-class destroyer, sunk in 1944;Japanese destroyer Satsuki;Satsuki
Q391109;Sinking of the Shimotsuki;1944;45;ship ww2;Akizuki-class destroyer, sunk in 1944;Japanese destroyer Shimotsuki;Shimotsuki
Q667724;Sinking of the Shin'yō;1944;45;ship ww2;ship, sunk in 1944;Japanese aircraft carrier Shin'yō;Shin'yō|Shinyou
Q2237496;Sinking of the Suzukaze;1944;45;ship ww2;Shiratsuyu-class destroyer, sunk in 1944;Japanese destroyer Suzukaze;Suzukaze
Q2990040;Sinking of the Tokitsukaze;1943;45;ship ww2;Kagerō-class destroyer, sunk in 1943;Japanese destroyer Tokitsukaze;Tokitsukaze
Q2023347;Sinking of U-1224;1944;45;ship ww2;submarine in WW2, sunk in 1944;Japanese submarine Ro-501
Q571272;Scuttling of U-123;1944;45;ship;Type IXB submarine, scuttled in 1944;U-123
Q623041;Sinking of U-13;1940;45;ship ww2;Type IIB submarine, sunk in 1940;U-13
Q14467954;Sinking of U-133;1942;45;ship;Type VIIC submarine, sunk in 1942;U-133
Q475868;Sinking of U-135;1943;45;ship;Type VIIC submarine, sunk in 1943;U-135
Q556120;Scuttling of U-14;1945;45;ship ww2;Type IIB submarine, scuttled in 1945;U-14
Q571317;Sinking of U-166;1942;45;ship;Type IXC submarine, sunk in 1942;U-166
Q2654457;Sinking of U-185;1943;45;ship;Type IXC/40 submarine, sunk in 1943;U-185
Q571328;Sinking of U-201;1943;45;ship;Type VIIC submarine, sunk in 1943;U-201
Q555074;Sinking of U-203;1943;45;ship ww2;Type VIIC submarine, sunk in 1943;U-203
Q4051941;Sinking of U-205;1943;45;ship;Type VIIC submarine, sunk in 1943;U-205
Q4051938;Loss of U-209;1943;45;ship ww2;Type VIIC submarine, lost in 1943;U-209
Q445243;Sinking of U-211;1943;45;ship;Type VIIC submarine, sunk in 1943;U-211
Q2033610;Sinking of U-221;1943;45;ship;Type VIIC submarine, sunk in 1943;U-221
Q4051946;Sinking of U-223;1944;45;ship;Type VIIC submarine, sunk in 1944;U-223
Q2498152;Sinking of U-229;1943;45;ship ww2;Type VIIC submarine, sunk in 1943;U-229
Q4051959;Scuttling of U-230;1944;45;ship;Type VIIC submarine, scuttled in 1944;U-230
Q571781;Scuttling of U-24;1944;45;ship ww2;Type IIB submarine, scuttled in 1944;U-24
Q621718;Sinking of U-25;1940;45;ship ww2;Type I submarine, sunk in 1940;U-25
Q2572123;Sinking of U-254;1942;45;ship;Type VIIC submarine, sunk in 1942;U-254
Q571300;Sinking of U-33;1940;45;ship ww2;Type VIIA submarine, sunk in 1940;U-33
Q666604;Scuttling of U-37;1945;45;ship;Type IXA submarine, scuttled in 1945;U-37
Q2212828;Sinking of U-378;1943;45;ship;Type VIIC submarine, sunk in 1943;U-378
Q666573;Scuttling of U-38;1945;45;ship;Type IXA submarine, scuttled in 1945;U-38
Q634342;Sinking of U-49;1940;45;ship ww2;Type VIIB submarine, sunk in 1940;U-49
Q666487;Sinking of U-50;1940;45;ship ww2;Type VIIB submarine, sunk in 1940;U-50
Q2024638;Sinking of U-537;1944;45;ship;Type IXC/40 submarine, sunk in 1944;U-537
Q563394;Sinking of U-549;1944;45;ship;Type IX submarine, sunk in 1944;U-549
Q563476;Sinking of U-556;1941;45;ship;Type VIIC submarine, sunk in 1941;U-556
Q481322;Sinking of U-558;1943;45;ship;Type VIIC submarine, sunk in 1943;U-558
Q549463;Sinking of U-559;1942;45;ship;Type VIIC submarine, sunk in 1942;U-559
Q571340;Scuttling of U-56;1945;45;ship;Type IIC submarine, scuttled in 1945;U-56
Q571284;Sinking of U-70;1941;45;ship ww2;Type VIIC submarine, sunk in 1941;U-70
Q554593;Scuttling of U-71;1945;45;ship ww2;Type VIIC submarine, scuttled in 1945;U-71
Q549667;Scuttling of U-77;1943;45;ship ww2;Type VIIC submarine, scuttled in 1943;U-77
Q471606;Sinking of U-79;1941;45;ship ww2;Type VIIC submarine, sunk in 1941;U-79
Q683356;Sinking of U-869;1945;45;ship;Type IX submarine, sunk in 1945;U-869
Q168508;Sinking of U-91;1944;45;ship ww2;Type VIIC submarine, sunk in 1944;U-91
Q475807;Sinking of U-93;1942;45;ship ww2;Type VIIC submarine, sunk in 1942;U-93
Q571234;Sinking of U-977;1946;45;ship;Type VIIC submarine, sunk in 1946;U-977
Q1134427;Sinking of USS Alligator;1863;45;ship;ship, sunk in 1863;USS Alligator;Alligator
Q2697088;Sinking of USS Indiana;1920;45;ship;Indiana-class battleship, sunk in 1920;USS Indiana|Battleship No. 1|Coast Battleship No. 1;BB-1|Indiana
Q2703928;Sinking of USS New Jersey;1923;45;ship;Virginia-class battleship, sunk in 1923;USS New Jersey;BB-16|New Jersey
Q475540;Sinking of USS Pensacola;1948;45;ship;Pensacola-class cruiser, sunk in 1948;USS Pensacola;CA-24|Pensacola
Q1365876;Sinking of USS St. Lo;1944;45;ship ww2;Casablanca-class escort carrier, sunk in 1944;USS St. Lo;St. Lo
Q3273998;Sinking of USS Virginia;1923;45;ship;Virginia-class battleship, sunk in 1923;USS Virginia;BB-13|Virginia
Q507857;Sinking of USS William D. Porter;1945;45;ship ww2;Fletcher-class destroyer, sunk in 1945;USS William D. Porter;William D. Porter|DD-579
Q1599020;Sinking of the Unyō;1944;45;ship ww2;Taiyō-class escort carrier, sunk in 1944;Japanese aircraft carrier Un'yō;Unyō
Q2991438;Sinking of the Yamagumo;1944;45;ship ww2;Asashio-class destroyer, sunk in 1944;Japanese destroyer Yamagumo;Yamagumo
Q1138054;Sinking of the Yayoi;1942;45;ship ww2;Mutsuki-class destroyer, sunk in 1942;Japanese destroyer Yayoi;Yayoi
Q2298172;Sinking of the Yoshino;1904;45;ship;protected cruiser, sunk in 1904;Japanese cruiser Yoshino;Yoshino
Q1937224;Sinking of the Yudachi;1942;45;ship ww2;Shiratsuyu-class destroyer, sunk in 1942;Japanese destroyer Yudachi;Yudachi|Yuudachi
Q136617;Sinking of the Z3 Max Schultz;1940;45;ship ww2;Type 1934-class destroyer, sunk in 1940;German destroyer Z3 Max Schultz;Z3 Max Schultz|Max Schultz
Q2991396;Sinking of the Ōshio;1943;45;ship;Asashio-class destroyer, sunk in 1943;Japanese destroyer Ōshio;Ōshio|Ooshio
Q24006;Sinking of the Alberico da Barbiano;1941;44;ship ww2;Giussano-class cruiser, sunk in 1941;Italian cruiser Alberico da Barbiano;Alberico da Barbiano
Q2712202;Sinking of the Bahia;1945;44;ship ww2;Bahia-class cruiser, sunk in 1945;Brazilian cruiser Bahia;Bahia
Q804890;Sinking of the Baleares;1938;44;ship;Canarias-class cruiser, sunk in 1938;Spanish cruiser Baleares;Baleares
Q2984647;Sinking of the Chervona Ukraina;1941;44;ship;Svetlana-class cruiser, sunk in 1941;Soviet cruiser Chervona Ukraina;Chervona Ukraina
Q5135586;Loss of the Clotilda;1860;44;;slave ship, lost in 1860;;Clotilde|Clotilda;Civil wars of the Tetrarchy
Q568070;Scuttling of the Commandant Teste;1942;44;ship;French seaplane carrier, scuttled in 1942;French seaplane carrier Commandant Teste;Commandant Teste
Q1140473;Sinking of the Cristóbal Colón;1898;44;ship;Giuseppe Garibaldi-class armored cruiser, sunk in 1898;Spanish cruiser Cristóbal Colón;Cristóbal Colón;Cornish Rebellion of 1497
Q1165058;Sinking of the Danton;1917;44;ship ww1;Danton-class battleship, sunk in 1917;French battleship Danton;Danton
Q49644;Sinking of the France;1922;44;ship;Courbet-class battleship, sunk in 1922;French battleship France;France
Q1648134;Sinking of the Giovanni delle Bande Nere;1942;44;ship ww2;Giussano-class cruiser, sunk in 1942;;Giovanni delle Bande Nere
Q2258444;Loss of HMAS AE1;1914;44;ship ww1;E-class submarine, lost in 1914;HMAS AE1;AE1
Q1274565;Sinking of HMAS Nestor;1942;44;ship ww2;N-class destroyer, sunk in 1942;HMAS Nestor;Nestor
Q1183092;Sinking of HMS Aboukir;1914;44;ship ww1;Cressy-class armored cruiser, sunk in 1914;HMS Aboukir;Aboukir
Q1031995;Sinking of HMS Acasta;1940;44;ship;A-class destroyer, sunk in 1940;HMS Acasta;Acasta
Q1564348;Sinking of HMS Audacity;1941;44;ship ww2;escort carrier, sunk in 1941;HMS Audacity|HMS Empire Audacity|SS Empire Audacity|SS Hannover|SS Sinbad;Audacity
Q1564466;Sinking of HMS Calypso;1940;44;ship ww2;C-class light cruiser, sunk in 1940;HMS Calypso;Calypso
Q2467318;Sinking of HMS Charybdis;1943;44;ship ww2;Dido-class light cruiser, sunk in 1943;HMS Charybdis;Charybdis
Q1502745;Sinking of HMS Formidable;1915;44;ship ww1;Formidable-class pre-dreadnought battleship, sunk in 1915;HMS Formidable;Formidable
Q2735915;Sinking of HMS Galatea;1941;44;ship;Arethusa-class light cruiser, sunk in 1941;HMS Galatea;Galatea
Q1258822;Sinking of HMS Goliath;1915;44;ship ww1;Canopus-class pre-dreadnought battleship, sunk in 1915;HMS Goliath;Goliath
Q339032;Wreck of HMS Graph;1944;44;ship;Type VIIC submarine, wrecked in 1944;HMS Graph;Graph
Q13581185;Sinking of HMS Gurkha;1942;44;ship ww2;L-class destroyer, sunk in 1942;HMS Gurkha;Gurkha
Q1060785;Sinking of HMS Hampshire;1916;44;ship ww1;Devonshire-class armored cruiser, sunk in 1916;HMS Hampshire;Hampshire
Q1029198;Wreck of HMS Havock;1942;44;ship;G and H-class destroyer, wrecked in 1942;HMS Havock;Havock
Q1564805;Sinking of HMS Hereward;1941;44;ship ww2;G and H-class destroyer, sunk in 1941;HMS Hereward;Hereward
Q2625811;Sinking of HMS Hermione;1942;44;ship;Dido-class light cruiser, sunk in 1942;HMS Hermione;Hermione
Q1564835;Scuttling of HMS Hostile;1940;44;ship;G and H-class destroyer, scuttled in 1940;HMS Hostile;Hostile
Q1564846;Sinking of HMS Hunter;1940;44;ship;G and H-class destroyer, sunk in 1940;HMS Hunter;Hunter
Q1564948;Sinking of HMS Jervis Bay;1940;44;ship;armed merchant cruiser, sunk in 1940;HMS Jervis Bay;Jervis Bay
Q1564961;Sinking of HMS Jupiter;1942;44;ship ww2;K and N-class destroyer, sunk in 1942;HMS Jupiter;Jupiter
Q1565048;Sinking of HMS Majestic;1915;44;ship;Majestic-class pre-dreadnought battleship, sunk in 1915;HMS Majestic;Majestic
Q1516695;Sinking of HMS Monarch;1925;44;ship;Orion-class dreadnought battleship, sunk in 1925;HMS Monarch;Monarch
Q1165641;Sinking of HMS Ocean;1915;44;ship ww1;Canopus-class pre-dreadnought battleship, sunk in 1915;HMS Ocean;Ocean
Q1803107;Sinking of HMS Oxley;1939;44;ship ww2;Odin-class submarine, sunk in 1939;HMS Oxley|HMAS Oxley;Oxley
Q1565170;Wreck of HMS Pandora;1791;44;ship;Porcupine-class post ship, wrecked in 1791;HMS Pandora;Pandora
Q48882;Scuttling of HMS Terror (1941);1941;44;ship ww2;Erebus-class monitor, scuttled in 1941;HMS Terror;Terror
Q1456648;Sinking of HMS Triumph;1915;44;ship ww1;Swiftsure-class pre-dreadnought battleship, sunk in 1915;HMS Triumph;Libertad|Triumph
Q475323;Sinking of HMS Zulu;1942;44;ship;Tribal-class destroyer, sunk in 1942;HMS Zulu;Zulu
Q82298;Sinking of the Hanazuki;1948;44;ship;Akizuki-class destroyer, sunk in 1948;Japanese destroyer Hanazuki;Hanazuki
Q2259226;Sinking of I-15;1942;44;ship ww2;Type B1 submarine, sunk in 1942;I-15|Japanese submarine I-15
Q1802444;Sinking of I-8;1945;44;ship ww2;Type J3 submarine, sunk in 1945;I-8|Japanese submarine I-8
Q642698;Sinking of the Ikazuchi;1944;44;ship ww2;Akatsuki-class destroyer, sunk in 1944;Japanese destroyer Ikazuchi;Ikazuchi
Q599536;Sinking of the Imperator Aleksandr III;1905;44;ship;Borodino-class battleship, sunk in 1905;;Imperator Aleksandr III
Q592015;Sinking of the Inazuma;1944;44;ship ww2;Fubuki-class destroyer, sunk in 1944;Japanese destroyer Inazuma;Inazuma
Q2975942;Sinking of the Iwate;1945;44;ship ww2;Izumo-class armored cruiser, sunk in 1945;Japanese cruiser Iwate;Iwate
Q3274434;Wreck of the Jaime I;1937;44;ship;España-class battleship, wrecked in 1937;Spanish battleship Jaime I;Jaime I
Q1651452;Sinking of the Jun'yō Maru;1944;44;ship ww2;imperial Japanese cargo ship, sunk in 1944;Jun'yō Maru
Q3005167;Wreck of the Kaiyō Maru;1868;44;ship;Japanese warship, wrecked in 1868;Kaiyō Maru|Japanese battleship Kaiyō Maru|Japanese frigate Kaiyō Maru
Q1722535;Sinking of the Kalmar Nyckel;1652;44;ship;Swedish ship, sunk in 1652;;Kalmar Nyckel|kalmarnyckel.org
Q4387265;Sinking of the Kashii;1945;44;ship ww2;Katori-class cruiser, sunk in 1945;Japanese cruiser Kashii;Kashii
Q4385015;Sinking of the Kinu;1944;44;ship ww2;Nagara-class cruiser, sunk in 1944;Japanese cruiser Kinu;Kinu
Q1638085;Sinking of the Kiso;1944;44;ship ww2;Kuma-class cruiser, sunk in 1944;Japanese cruiser Kiso;Kiso
Q1798965;Sinking of La Motte-Picquet;1945;44;ship ww2;Duguay-Trouin-class cruiser, sunk in 1945;French cruiser La Motte-Picquet;La Motte-Picquet
Q285930;Wreck of MS Selandia;1942;44;ship;cargo ship, wrecked in 1942;MS Selandia;Selandia
Q1185237;Sinking of the Matsushima;1908;44;ship;Matsushima-class cruiser, sunk in 1908;Japanese cruiser Matsushima;Matsushima
Q1132501;Sinking of the Mikazuki;1943;44;ship ww2;Mutsuki-class destroyer, sunk in 1943;Japanese destroyer Mikazuki;Mikazuki
Q1132338;Sinking of the Minazuki;1944;44;ship ww2;Mutsuki-class destroyer, sunk in 1944;Japanese destroyer Minazuki;Minazuki
Q6130833;Sinking of the Murakumo;1942;44;ship;Fubuki-class destroyer, sunk in 1942;Japanese destroyer Murakumo;Murakumo
Q1356922;Sinking of the Murasame;1943;44;ship ww2;Shiratsuyu-class destroyer, sunk in 1943;Japanese destroyer Murasame;Murasame
Q1138033;Sinking of the Mutsuki;1942;44;ship ww2;Mutsuki-class destroyer, sunk in 1942;Japanese destroyer Mutsuki;Mutsuki
Q1134197;Wreck of the Naniwa;1912;44;ship;Naniwa-class cruiser, wrecked in 1912;Japanese cruiser Naniwa;Naniwa
Q2008029;Sinking of ORP Wicher;1939;44;ship ww2;Wicher-class destroyer, sunk in 1939;ORP Wicher;Wicher
Q1511675;Sinking of the Oryol;1924;44;ship;Borodino-class battleship, sunk in 1924;Russian battleship Oryol;Oryol
Q669609;Sinking of the Pinguin;1941;44;ship;ship, sunk in 1941;German auxiliary cruiser Pinguin;Pinguin
Q644078;Wreck of the Preussen;1910;44;ship;five-masted full-rigged ship, wrecked in 1910;;Preussen
Q1191535;Wreck of RMS Tayleur;1854;44;ship;ship, wrecked in 1854;RMS Tayleur;Tayleur
Q2032888;Sinking of the Retvizan;1924;44;ship;Russian battleship, sunk in 1924;Russian battleship Retvizan;Retvizan|Hizen
Q540425;Sinking of SMS Cöln;1914;44;ship ww1;Kolberg-class cruiser, sunk in 1914;SMS Cöln;Cöln
Q458622;Sinking of SMS Elbing;1916;44;ship ww1;Pillau-class cruiser, sunk in 1916;SMS Elbing;Elbing
Q592226;Sinking of SMS Kaiser Franz Joseph I.;1919;44;ship;Kaiser Franz Joseph I-class cruiser, sunk in 1919;SMS Kaiser Franz Joseph I.;Kaiser Franz Joseph I.
Q659528;Sinking of SMS Kurfürst Friedrich Wilhelm;1915;44;ship;Brandenburg-class battleship, sunk in 1915;SMS Kurfürst Friedrich Wilhelm;Barbaros Hayreddin|Kurfürst Friedrich Wilhelm
Q317998;Sinking of SMS Wiesbaden;1916;44;ship ww1;Wiesbaden-class cruiser, sunk in 1916;SMS Wiesbaden;Wiesbaden
Q665276;Sinking of SMS Zenta;1914;44;ship;Zenta-class cruiser, sunk in 1914;SMS Zenta;Zenta
Q512621;Sinking of SS Baltic;1898;44;ship;ocean liner owned and operated by the White Star Line, sunk in 1898;SS Baltic;Baltic
Q126277;Sinking of SS Ceramic;1942;44;ship;ocean liner, sunk in 1942;SS Ceramic;Ceramic
Q1278272;Sinking of SS Eastland;1915;44;;passenger ship, sunk in 1915;SS Eastland|USS Wilmette;Speed Queen of the Great Lakes|Eastland
Q1286554;Loss of SS Waratah;1909;44;ship;ship, lost in 1909;SS Waratah;Waratah
Q168699;Loss of the SY Aurora;1918;44;ship;steam yacht, lost in 1918;;SY Aurora
Q1356866;Sinking of the Samidare;1944;44;ship ww2;Shiratsuyu-class destroyer, sunk in 1944;Japanese destroyer Samidare;Samidare
Q2557371;Sinking of the Satsuma;1924;44;ship;Satsuma-class battleship, sunk in 1924;Japanese battleship Satsuma;Satsuma
Q657208;Sinking of the Shinonome;1941;44;ship ww2;Fubuki-class destroyer, sunk in 1941;Japanese destroyer Shinonome;Shinonome
Q1656164;Sinking of the Taiyō;1944;44;ship ww2;Taiyō-class escort carrier, sunk in 1944;Japanese aircraft carrier Taiyō|Kasuga Maru;Taiyō|Taiyou
Q2990060;Sinking of the Takanami;1942;44;ship ww2;Yūgumo-class destroyer, sunk in 1942;Japanese destroyer Takanami;Takanami
Q239772;Sinking of the Takasago;1904;44;ship;Japanese protected cruiser, sunk in 1904;Japanese cruiser Takasago;Takasago
Q551509;Sinking of the Thielbek;1945;44;ship ww2;ship, sunk in 1945;SS Thielbek;Thielbek|Reinbek
Q2252131;Sinking of the Trento;1942;44;ship ww2;Trento-class cruiser, sunk in 1942;Italian cruiser Trento;Trento
Q2529025;Sinking of the Trieste;1943;44;ship ww2;Trento-class cruiser, sunk in 1943;Italian cruiser Trieste;Trieste
Q324169;Sinking of U-136;1942;44;ship;Type VIIC submarine, sunk in 1942;U-136
Q571292;Scuttling of U-138;1941;44;ship;Type IID submarine, scuttled in 1941;U-138
Q625197;Sinking of U-15;1940;44;ship ww2;Type IIB submarine, sunk in 1940;U-15
Q571355;Sinking of U-156;1943;44;ship;Type IXC submarine, sunk in 1943;U-156
Q625194;Sinking of U-16;1939;44;ship;Type IIB submarine, sunk in 1939;U-16
Q481312;Sinking of U-161;1943;44;ship;Type IXC submarine, sunk in 1943;U-161
Q571351;Scuttling of U-17;1945;44;ship ww2;Type IIB submarine, scuttled in 1945;U-17
Q2023388;Sinking of U-183;1945;44;ship;Type IXC/40 submarine, sunk in 1945;U-183
Q327501;Sinking of U-202;1943;44;ship;Type VIIC submarine, sunk in 1943;U-202
Q885255;Sinking of U-204;1941;44;ship ww2;Type VIIC submarine, sunk in 1941;U-204
Q4051942;Sinking of U-207;1941;44;ship ww2;Type VIIC submarine, sunk in 1941;U-207
Q569752;Loss of U-22;1940;44;ship;Type IIB submarine, lost in 1940;U-22
Q321140;Sinking of U-226;1943;44;ship;Type VIIC submarine, sunk in 1943;U-226
Q264208;Sinking of U-245;1945;44;ship;Type VIIC submarine, sunk in 1945;U-245
Q2037358;Sinking of U-249;1945;44;ship;Type VIIC submarine, sunk in 1945;U-249
Q445254;Sinking of U-250;1944;44;ship;Type VIIC submarine, sunk in 1944;U-250
Q2089425;Scuttling of U-260;1945;44;ship;Type VIIC submarine, scuttled in 1945;U-260
Q2572114;Sinking of U-278;1945;44;ship;Type VIIC submarine, sunk in 1945;U-278
Q571307;Sinking of U-333;1944;44;ship;Type VIIC submarine, sunk in 1944;U-333
Q4052036;Sinking of U-374;1942;44;ship;Type VIIC submarine, sunk in 1942;U-374
Q2608340;Sinking of U-402;1943;44;ship;Type VIIC submarine, sunk in 1943;U-402
Q9363941;Sinking of U-407;1944;44;ship;Type VIIC submarine, sunk in 1944;U-407
Q568690;Sinking of U-42;1939;44;ship ww2;Type IXA submarine, sunk in 1939;U-42
Q325833;Sinking of U-480;1945;44;ship;Type VIIC submarine, sunk in 1945;U-480
Q2064178;Sinking of U-486;1945;44;ship;Type VIIC submarine, sunk in 1945;U-486
Q247904;Sinking of U-530;1947;44;ship;Type IXC/40 submarine, sunk in 1947;U-530
Q571296;Sinking of U-571;1944;44;ship;Type VIIC submarine, sunk in 1944;U-571
Q200857;Scuttling of U-652;1942;44;ship;Type VIIC submarine, scuttled in 1942;U-652
Q571258;Sinking of U-66;1944;44;ship;Type IXC submarine, sunk in 1944;U-66
Q655355;Sinking of U-72;1945;44;ship ww2;Type VIIC submarine, sunk in 1945;U-72
Q569433;Sinking of U-751;1942;44;ship;Type VIIC submarine, sunk in 1942;U-751
Q554611;Sinking of U-78;1945;44;ship ww2;Type VIIC submarine, sunk in 1945;U-78
Q321709;Sinking of U-80;1944;44;ship ww2;Type VIIC submarine, sunk in 1944;U-80
Q551575;Sinking of U-83;1943;44;ship;Type VIIB submarine, sunk in 1943;U-83
Q543786;Sinking of U-848;1943;44;ship;Type IXD-2 submarine, sunk in 1943;U-848
Q571310;Sinking of U-85;1942;44;ship ww2;Type VIIB submarine, sunk in 1942;U-85
Q2654524;Scuttling of U-862;1946;44;ship;Type IXD-1 submarine, scuttled in 1946;U-862
Q561518;Sinking of U-88;1942;44;ship;Type VIIC submarine, sunk in 1942;U-88
Q549939;Sinking of U-89;1943;44;ship ww2;Type VIIC submarine, sunk in 1943;U-89
Q554583;Sinking of U-94;1942;44;ship;Type VIIC submarine, sunk in 1942;U-94
Q321361;Sinking of U-98;1942;44;ship;Type VIIC submarine, sunk in 1942;U-98
Q1347169;Sinking of USS Albacore;1944;44;ship ww2;Gato-class submarine, sunk in 1944;USS Albacore;Albacore
Q2707611;Sinking of USS Astoria;1942;44;ship ww2;New Orleans-class cruiser, sunk in 1942;USS Astoria;CA-34|Astoria
Q1759155;Sinking of USS Hammann;1942;44;ship ww2;Sims-class destroyer, sunk in 1942;USS Hammann;Hammann
Q2469889;Sinking of USS Laffey;1942;44;ship ww2;Benson-class destroyer, sunk in 1942;USS Laffey;Laffey
Q1758469;Sinking of USS Liscome Bay;1943;44;ship ww2;Casablanca-class escort carrier, sunk in 1943;USS Liscome Bay;Liscome Bay
Q2707962;Sinking of USS Northampton;1942;44;ship ww2;Northampton-class cruiser, sunk in 1942;USS Northampton;CA-26|Northampton
Q3268124;Sinking of USS Quincy;1942;44;ship ww2;New Orleans-class cruiser, sunk in 1942;USS Quincy;CA-39|Quincy
Q1751680;Sinking of USS Reuben James;1941;44;ww2;Clemson-class destroyer, sunk in 1941;USS Reuben James;DD-245|Reuben James
Q3544060;Sinking of USS Tang;1944;44;ship ww2;Balao-class submarine, sunk in 1944;USS Tang;Tang
Q1356881;Sinking of the Umikaze;1944;44;ship ww2;Shiratsuyu-class destroyer, sunk in 1944;Japanese destroyer Umikaze;Umikaze
Q965383;Loss of the Unebi;1886;44;ship;Japanese protected cruiser, lost in 1886;Japanese cruiser Unebi;Unebi
Q2237956;Sinking of the Urakaze;1944;44;ship ww2;Kagerō-class destroyer, sunk in 1944;Japanese destroyer Urakaze;Urakaze|Urakade
Q3893647;Sinking of the Uzuki;1944;44;ship ww2;Mutsuki-class destroyer, sunk in 1944;Japanese destroyer Uzuki|Destroyer 25;Uzuki
Q1356815;Sinking of the Yamakaze;1942;44;ship;Shiratsuyu-class destroyer, sunk in 1942;Japanese destroyer Yamakaze;Yamakaze
Q2654409;Sinking of the Yūgumo;1943;44;ship ww2;Yūgumo-class destroyer, sunk in 1943;Japanese destroyer Yūgumo;Yūgumo|Yuugumo
Q3234587;Sinking of the Yūnagi;1944;44;ship;Kamikaze-class destroyer, sunk in 1944;Japanese destroyer Yūnagi;Yūnagi
Q3893683;Sinking of the Yūzuki;1944;44;ship ww2;Mutsuki-class destroyer, sunk in 1944;Japanese destroyer Yūzuki;Yūzuki
Q136610;Sinking of the Z1 Leberecht Maass;1940;44;ship ww2;Type 1934-class destroyer, sunk in 1940;German destroyer Z1 Leberecht Maass;Z1 Leberecht Maass|Leberecht Maass
Q136600;Scuttling of the Z11 Bernd von Arnim;1940;44;ship;Type 1934A-class destroyer, scuttled in 1940;German destroyer Z11 Bernd von Arnim;Z11 Bernd von Arnim
Q136613;Sinking of the Z21 Wilhelm Heidkamp;1940;44;ship;Type 1936 destroyer, sunk in 1940;German destroyer Z21 Wilhelm Heidkamp;Z21 Wilhelm Heidkamp|Z21
Q2491891;Sinking of the Aki;1924;42;ship;Satsuma-class battleship, sunk in 1924;Japanese battleship Aki;Aki
Q2065004;Sinking of the Akitsushima;1944;42;ship;seaplane tender, sunk in 1944;;Akitsushima|Japanese seaplane tender Akitsushima
Q2621410;Sinking of the Alfonso XIII;1937;42;ship;España-class battleship, sunk in 1937;Spanish battleship Alfonso XIII;Alfonso XIII
Q463110;Scuttling of the America;1862;42;ship;racing yacht, scuttled in 1862;;America
Q2557165;Sinking of the Antarctic;1903;42;ship;Swedish steamship, sunk in 1903;;Antarctic
Q3267547;Sinking of the Ariake;1943;42;ship ww2;Hatsuharu-class destroyer, sunk in 1943;Japanese destroyer Ariake;Ariake
Q894044;Sinking of the Borodino;1905;42;ship;Borodino-class battleship, sunk in 1905;Russian battleship Borodino;Borodino
Q2495235;Sinking of the Brandtaucher;1851;42;ship;human-powered submarine by Wilhelm Bauer, sunk in 1851;;Brandtaucher
Q2932018;Sinking of CSS Shenandoah;1879;42;ship;confederate Navy warship, sunk in 1879;CSS Shenandoah|SS El Majidi;Sea King|Shenandoah
Q1090795;Sinking of the Châteaurenault;1917;42;ship;ship, sunk in 1917;French protected cruiser Châteaurenault|French cruiser Châteaurenault;Châteaurenault
Q2599890;Sinking of the French minelaying cruiser Pluton;1939;42;ship ww2;Minelayer, sunk in 1939;French minelaying cruiser Pluton|French cruiser Pluton
Q2465291;Sinking of the Fujinami;1944;42;ship ww2;Yūgumo-class destroyer, sunk in 1944;Japanese destroyer Fujinami;Fujinami
Q1145770;Wreck of the Girona;1588;42;ship;historical galeass, wrecked in 1588;;Girona
Q1133711;Sinking of the Giuseppe Garibaldi;1915;42;ship;Giuseppe Garibaldi-class armoured cruiser, sunk in 1915;Italian cruiser Giuseppe Garibaldi;Giuseppe Garibaldi|G. Garibaldi
Q913201;Wreck of HDMS Niels Juel;1943;42;ship;ship, wrecked in 1943;HDMS Niels Juel;Niels Juel
Q834608;Sinking of HMAS Vampire;1942;42;ship ww2;V and W-class destroyer, sunk in 1942;HMAS Vampire|HMS Wallace;Vampire
Q2729626;Loss of HMS Abdiel;1943;42;ship;Abdiel-class minelayer, lost in 1943;HMS Abdiel;Abdiel
Q1564219;Sinking of HMS Achates;1942;42;ship ww2;A-class destroyer, sunk in 1942;HMS Achates;Achates
Q1564228;Sinking of HMS Adventure;1811;42;ship;barque, sunk in 1811;HMS Adventure;Marquis of Rockingham|Adventure
Q2625160;Sinking of HMS Afridi;1940;42;ship;Tribal-class destroyer, sunk in 1940;HMS Afridi;Afridi
Q1285139;Sinking of HMS Ardent;1940;42;ship;A-class destroyer, sunk in 1940;HMS Ardent;Ardent
Q1323582;Sinking of HMS Britannia;1918;42;ship ww1;King Edward VII-class pre-dreadnought battleship, sunk in 1918;HMS Britannia;Britannia
Q1649696;Sinking of HMS Curlew;1940;42;ship;C-class light cruiser, sunk in 1940;HMS Curlew;Curlew
Q1564771;Sinking of HMS Grafton;1940;42;ship;G and H-class destroyer, sunk in 1940;HMS Grafton;Grafton
Q1564777;Sinking of HMS Grenville;1940;42;ship ww2;G and H-class destroyer, sunk in 1940;HMS Grenville;Grenville
Q1471780;Sinking of HMS Ivanhoe;1940;42;ship ww2;I-class destroyer, sunk in 1940;HMS Ivanhoe;Ivanhoe
Q1564943;Sinking of HMS Jersey;1941;42;ship ww2;K and N-class destroyer, sunk in 1941;HMS Jersey;Jersey
Q1564957;Sinking of HMS Juno;1941;42;ship ww2;K and N-class destroyer, sunk in 1941;HMS Juno;Juno
Q1126589;Sinking of HMS Kashmir;1941;42;ship ww2;K and N-class destroyer, sunk in 1941;HMS Kashmir;Kashmir
Q495405;Sinking of HMS Maori;1942;42;ship;Tribal-class destroyer, sunk in 1942;HMS Maori;Maori
Q1565081;Sinking of HMS Mohawk;1941;42;ship ww2;Tribal-class destroyer, sunk in 1941;HMS Mohawk;Mohawk
Q1565103;Sinking of HMS Naiad;1942;42;ship;Dido-class light cruiser, sunk in 1942;HMS Naiad;Naiad
Q1194034;Sinking of HMS Royal George;1782;42;ship;first-rate ship of the line, sunk in 1782;HMS Royal George;Royal George
Q1322538;Sinking of HMS Russell;1916;42;ship ww1;Duncan-class pre-dreadnought battleship, sunk in 1916;HMS Russell;Russell
Q954470;Sinking of HMS Somali;1942;42;ship ww2;Tribal-class destroyer, sunk in 1942;HMS Somali;Somali
Q1560034;Sinking of HMS Triton;1940;42;ship ww2;T-class submarine, sunk in 1940;HMS Triton;Triton
Q519230;Sinking of HNLMS Gelderland;1944;42;ship ww2;Holland-class cruiser, sunk in 1944;HNLMS Gelderland;Niobe|Gelderland
Q1983199;Sinking of HNLMS Isaac Sweers;1942;42;ship ww2;Gerard Callenburgh-class destroyer, sunk in 1942;HNLMS Isaac Sweers;Isaac Sweers
Q2032572;Sinking of HNLMS Kortenaer;1942;42;ship ww2;Admiralen-class destroyer, sunk in 1942;HNLMS Kortenaer;Kortenaer
Q3268227;Scuttling of HNLMS Sumatra;1944;42;ship ww2;Java-class cruiser, scuttled in 1944;HNLMS Sumatra;Sumatra
Q3275410;Wreck of HTMS Thonburi;1941;42;ship;Thonburi-class coastal defence ship, wrecked in 1941;HTMS Thonburi;Thonburi|Dhonburi
Q4385005;Sinking of the Hatsuharu;1944;42;ship ww2;Hatsuharu-class destroyer, sunk in 1944;Japanese destroyer Hatsuharu;Hatsuharu
Q2463772;Sinking of the Hayanami;1944;42;ship ww2;Yūgumo-class destroyer, sunk in 1944;Japanese destroyer Hayanami;Hayanami
Q4385709;Sinking of the Hayate;1941;42;ship;Kamikaze-class destroyer, sunk in 1941;Japanese destroyer Hayate;Hayate
Q2704642;Wreck of I-1;1943;42;ship ww2;Type J1 submarine, wrecked in 1943;I-1|Japanese submarine I-1
Q2704222;Sinking of I-26;1944;42;ship ww2;Type B1 submarine, sunk in 1944;I-26|Japanese submarine I-26|I-27|Japanese submarine I-27
Q2467801;Sinking of the Imperator Nikolai I;1915;42;ship;Imperator Aleksandr II-class battleship, sunk in 1915;Russian battleship Imperator Nikolai I;Imperator Nikolai I
Q6131010;Sinking of the Isonami;1943;42;ship ww2;Fubuki-class destroyer, sunk in 1943;Japanese destroyer Isonami;Isonami
Q3010522;Sinking of the Iéna;1909;42;ship;French Navy pre-dreadnought battleship, sunk in 1909;French battleship Iéna;Iéna
Q1572701;Sinking of the Jiyuan;1904;42;ship;protected cruiser, sunk in 1904;Chinese cruiser Jiyuan;Jiyuan|Saien
Q1423570;Wreck of the Kamikaze;1946;42;ship;Kamikaze-class destroyer, wrecked in 1946;Japanese destroyer Kamikaze;Kamikaze
Q766646;Sinking of the Kilkis;1941;42;ship;Mississippi-class pre-dreadnought battleship, sunk in 1941;Greek battleship Kilkis|USS Mississippi;Kilkis
Q2463702;Sinking of the Kiyoshimo;1944;42;ship;Yūgumo-class destroyer, sunk in 1944;Japanese destroyer Kiyoshimo;Kiyoshimo
Q64059;Sinking of the Komet;1942;42;ship ww2;German auxiliary cruiser, sunk in 1942;German auxiliary cruiser Komet;Komet
Q3842927;Sinking of the Maestrale;1943;42;ship ww2;Maestrale-class destroyer, sunk in 1943;Italian destroyer Maestrale;Maestrale
Q2654570;Sinking of the Makinami;1943;42;ship ww2;Yūgumo-class destroyer, sunk in 1943;Japanese destroyer Makinami;Makinami
Q691862;Scuttling of the Marseillaise;1942;42;ship ww2;La Galissonnière-class cruiser, scuttled in 1942;French cruiser Marseillaise;Marseillaise
Q571358;Sinking of the Michel;1943;42;ship ww2;German auxiliary cruiser, sunk in 1943;German auxiliary cruiser Michel;Michel|Bonn|Bielsko
Q988046;Sinking of the Mizuho;1942;42;ship ww2;seaplane tender, sunk in 1942;Japanese seaplane carrier Mizuho;Mizuho
Q2463783;Sinking of the Naganami;1944;42;ship ww2;Yūgumo-class destroyer, sunk in 1944;Japanese destroyer Naganami;Naganami
Q3488238;Wreck of the Nagatsuki;1943;42;ship ww2;Mutsuki-class destroyer, wrecked in 1943;Japanese destroyer Nagatsuki;Nagatsuki
Q3268006;Sinking of the Niizuki;1943;42;ship ww2;Akizuki-class destroyer, sunk in 1943;Japanese destroyer Niizuki;Niizuki
Q665655;Sinking of the Nisshin (1943);1943;42;ship;seaplane tender, sunk in 1943;Japanese seaplane carrier Nisshin;Nisshin
Q846279;Sinking of PT-109;1942;42;ship ww2;motor torpedo boat captained by John F, sunk in 1942;PT-109;Patrol torpedo boat PT-109
Q3321765;Wreck of the Red Jacket;1882;42;ship;American clipper ship, wrecked in 1882;;Red Jacket
Q2032907;Scuttling of the Rurik;1904;42;ship;Russian cruiser, scuttled in 1904;Russian cruiser Rurik;Rurik
Q875727;Sinking of SM U-3;1918;42;ship;ship, sunk in 1918;SM U-3;U-3
Q879876;Scuttling of SMS Arcona;1945;42;ship ww2;Gazelle-class cruiser, scuttled in 1945;SMS Arcona;Arcona
Q320866;Sinking of SMS Bremen;1915;42;ship ww1;Bremen-class cruiser, sunk in 1915;SMS Bremen;Bremen
Q543593;Scuttling of SMS Dresden (1919);1919;42;ship;Cöln-class cruiser, scuttled in 1919;SMS Dresden;Dresden
Q566352;Sinking of SMS Hela;1914;42;ship;German aviso, sunk in 1914;SMS Hela;Hela
Q555400;Sinking of SMS Möwe;1945;42;ship;German auxiliary cruiser, sunk in 1945;SMS Möwe;Möwe
Q466191;Sinking of SMS Pillau;1943;42;ship ww2;Pillau-class cruiser, sunk in 1943;SMS Pillau;Pillau
Q323360;Sinking of SMS Zähringen;1945;42;ship ww2;Wittelsbach-class battleship, sunk in 1945;SMS Zähringen;Zähringen
Q623871;Sinking of SS Arabic;1915;42;ship;ship, sunk in 1915;SS Arabic;Arabic pledge|Arabic
Q491961;Sinking of SS Central America;1857;42;;sidewheel steamer ship, sunk in 1857;SS Central America|SS George Law;Central America
Q7393442;Sinking of SS Cotopaxi;1925;42;ship;ship, sunk in 1925;SS Cotopaxi|USS Cotopaxi;Cotopaxi
Q1125288;Sinking of SS La Bourgogne;1898;42;;ship, sunk in 1898;SS La Bourgogne;La Bourgogne
Q601368;Sinking of SS Laurentic;1940;42;ship;ocean liner, sunk in 1940;SS Laurentic;Laurentic
Q1577076;Sinking of SS Paris;1939;42;ship;ship, sunk in 1939;SS Paris;Paris
Q4048811;Scuttling of the Sava;1944;42;ship ww2;Yugoslav river monitor, scuttled in 1944;SMS Bodrog;Sava|Yugoslav monitor Sava
Q4383739;Sinking of the Sazanami;1944;42;ship ww2;Fubuki-class destroyer, sunk in 1944;Japanese destroyer Sazanami;Sazanami
Q6158548;Sinking of the Shikinami;1944;42;ship ww2;Fubuki-class destroyer, sunk in 1944;Japanese destroyer Shikinami;Shikinami
Q16573;Sinking of the Shiratsuyu;1944;42;ship ww2;Shiratsuyu-class destroyer, sunk in 1944;Japanese destroyer Shiratsuyu;Shiratsuyu
Q11580424;Sinking of the Shirayuki;1943;42;ship;Fubuki-class destroyer, sunk in 1943;Japanese destroyer Shirayuki;Shirayuki
Q2006248;Sinking of the Soleil Royal;1692;42;ship;Flagship, sunk in 1692;French ship Soleil Royal;Soleil Royal
Q2715902;Scuttling of the Sparviero;1947;42;ship;Ocean liner repurposed for military use, scuttled in 1947;Italian aircraft carrier Sparviero;Sparviero
Q558369;Scuttling of the Stier;1942;42;ship;German auxiliary cruiser, scuttled in 1942;German auxiliary cruiser Stier;Stier
Q1165087;Sinking of the Suffren;1916;42;ship;ship, sunk in 1916;French battleship Suffren;Suffren
Q2094974;Sinking of the Takachiho;1914;42;ship ww1;Naniwa-class cruiser, sunk in 1914;Japanese cruiser Takachiho;Takachiho
Q3275455;Sinking of the Tatsuta;1944;42;ship ww2;Tenryū-class cruiser, sunk in 1944;Japanese cruiser Tatsuta;Tatsuta
Q475798;Scuttling of U-101;1945;42;ship;Type VIIB submarine, scuttled in 1945;U-101
Q554503;Sinking of U-106;1943;42;ship;Type IXB submarine, sunk in 1943;U-106
Q554499;Sinking of U-108;1944;42;ship;Type IXB submarine, sunk in 1944;U-108
Q569418;Sinking of U-12;1939;42;ship ww2;Type IIB submarine, sunk in 1939;U-12
Q554509;Scuttling of U-120;1945;42;ship;Type IIB submarine, scuttled in 1945;U-120
Q584949;Sinking of U-1230;1945;42;ship;German world war II submarine, sunk in 1945
Q397440;Sinking of U-134;1943;42;ship;Type VIIC submarine, sunk in 1943;U-134
Q529080;Scuttling of U-137;1945;42;ship;Type IID submarine, scuttled in 1945;U-137
Q475852;Scuttling of U-140;1945;42;ship;Type IID submarine, scuttled in 1945;U-140
Q554546;Scuttling of U-141;1945;42;ship;Type IID submarine, scuttled in 1945;U-141
Q475823;Scuttling of U-142;1945;42;ship;Type IID submarine, scuttled in 1945;U-142
Q554562;Sinking of U-143;1945;42;ship;Type IID submarine, sunk in 1945;U-143
Q554574;Sinking of U-144;1941;42;ship;Type IID submarine, sunk in 1941;U-144
Q634272;Scuttling of U-151;1945;42;ship ww2;Type IID submarine, scuttled in 1945;U-151
Q378562;Scuttling of U-152;1945;42;ship ww2;Type IID submarine, scuttled in 1945;U-152
Q549338;Sinking of U-155;1945;42;ship;Type IXC submarine, sunk in 1945;U-155
Q683472;Sinking of U-160;1943;42;ship;Type IXC submarine, sunk in 1943;U-160
Q481286;Sinking of U-171;1942;42;ship;Type IXC submarine, sunk in 1942;U-171
Q638660;Sinking of U-172;1943;42;ship;Type IXC submarine, sunk in 1943;U-172
Q1897111;Sinking of U-173;1942;42;ship;Type IXC submarine, sunk in 1942;U-173
Q554627;Sinking of U-181;1946;42;ship;Type IXD-2 submarine, sunk in 1946;U-181|Japanese submarine I-501
Q2472239;Sinking of U-208;1941;42;ship ww2;Type VIIC submarine, sunk in 1941;U-208
Q4051945;Sinking of U-212;1944;42;ship;Type VIIC submarine, sunk in 1944;U-212
Q5551548;Sinking of U-213;1942;42;ship;Type VIID submarine, sunk in 1942;U-213
Q4051947;Sinking of U-222;1942;42;ship ww2;Type VIIC submarine, sunk in 1942;U-222
Q4051948;Sinking of U-224;1943;42;ship;Type VIIC submarine, sunk in 1943;U-224
Q4051949;Sinking of U-225;1943;42;ship;Type VIIC submarine, sunk in 1943;U-225
Q4051950;Sinking of U-227;1943;42;ship ww2;Type VIIC submarine, sunk in 1943;U-227
Q4051951;Sinking of U-228;1944;42;ship ww2;Type VIIC submarine, sunk in 1944;U-228
Q3109844;Sinking of U-233;1944;42;ship;Type X submarine, sunk in 1944;U-233
Q549350;Sinking of U-238;1944;42;ship;Type VIIC submarine, sunk in 1944;U-238
Q4051964;Loss of U-240;1944;42;ship;Type VIIC submarine, lost in 1944;U-240
Q4051965;Sinking of U-243;1944;42;ship ww2;Type VIIC submarine, sunk in 1944;U-243
Q4051962;Sinking of U-244;1945;42;ship;Type VIIC submarine, sunk in 1945;U-244
Q321148;Sinking of U-251;1945;42;ship;Type VIIC submarine, sunk in 1945;U-251
Q4051974;Sinking of U-257;1944;42;ship;Type VIIC submarine, sunk in 1944;U-257
Q471496;Sinking of U-264;1944;42;ship;Type VIIC submarine, sunk in 1944;U-264
Q4051977;Sinking of U-266;1943;42;ship;Type VIIC submarine, sunk in 1943;U-266
Q464263;Sinking of U-270;1944;42;ship;Type VIIC submarine, sunk in 1944;U-270
Q1992957;Sinking of U-279;1943;42;ship;Type VIIC submarine, sunk in 1943;U-279
Q2089387;Sinking of U-291;1945;42;ship ww2;Type VIIC submarine, sunk in 1945;U-291
Q464223;Sinking of U-305;1944;42;ship;Type VIIC submarine, sunk in 1944;U-305
Q4052008;Sinking of U-335;1942;42;ship;Type VIIC submarine, sunk in 1942;U-335
Q2691581;Sinking of U-341;1943;42;ship;Type VIIC submarine, sunk in 1943;U-341
Q481386;Sinking of U-358;1944;42;ship;Type VIIC submarine, sunk in 1944;U-358
Q321180;Sinking of U-365;1944;42;ship;Type VIIC submarine, sunk in 1944;U-365
Q1916848;Loss of U-376;1943;42;ship;Type VIIC submarine, lost in 1943;U-376
Q14623219;Sinking of U-404;1943;42;ship;Type VIIC submarine, sunk in 1943;U-404
Q571295;Sinking of U-41;1940;42;ship ww2;Type IXA submarine, sunk in 1940;U-41
Q475837;Sinking of U-413;1944;42;ship;Type VIIC submarine, sunk in 1944;U-413
Q2709630;Sinking of U-431;1943;42;ship;Type VIIC submarine, sunk in 1943;U-431
Q822002;Sinking of U-435;1943;42;ship;Type VIIC submarine, sunk in 1943;U-435
Q475771;Sinking of U-441;1944;42;ship;Type VIIC submarine, sunk in 1944;U-441
Q3091115;Sinking of U-456;1943;42;ship;Type VIIC submarine, sunk in 1943;U-456
Q571599;Sinking of U-507;1943;42;ship;German world war II submarine, sunk in 1943;U-507
Q471539;Sinking of U-51;1940;42;ship ww2;Type VIIB submarine, sunk in 1940;U-51
Q2745960;Sinking of U-513;1943;42;ship;Type IXC submarine, sunk in 1943;U-513
Q554635;Sinking of U-515;1944;42;ship;Type IX submarine, sunk in 1944;U-515
Q481294;Sinking of U-522;1943;42;ship;Type IXC submarine, sunk in 1943;U-522
Q563484;Sinking of U-550;1944;42;ship;Type IX submarine, sunk in 1944;U-550
Q827829;Sinking of U-568;1942;42;ship;Type VIIC submarine, sunk in 1942;U-568
Q5551747;Sinking of U-569;1943;42;ship;Type VIIC submarine, sunk in 1943;U-569
Q2317271;Sinking of U-574;1941;42;ship;Type VIIC submarine, sunk in 1941;U-574
Q475864;Scuttling of U-58;1945;42;ship;Type IIC submarine, scuttled in 1945;U-58
Q180313;Scuttling of U-59;1945;42;ship ww2;Type IIC submarine, scuttled in 1945;U-59
Q12804773;Sinking of U-595;1942;42;ship;Type VIIC submarine, sunk in 1942;U-595
Q475801;Scuttling of U-60;1945;42;ship ww2;Type IIC submarine, scuttled in 1945;U-60
Q471850;Scuttling of U-61;1945;42;ship ww2;Type IIC submarine, scuttled in 1945;U-61
Q2005791;Wreck of U-617;1943;42;ship;Type VIIC submarine, wrecked in 1943;U-617
Q554639;Scuttling of U-62;1945;42;ship;Type IIC submarine, scuttled in 1945;U-62
Q634332;Sinking of U-63;1940;42;ship ww2;Type IIC submarine, sunk in 1940;U-63
Q540243;Sinking of U-64;1940;42;ship;Type IXB submarine, sunk in 1940;U-64
Q319573;Sinking of U-666;1944;42;ship;Type VIIC submarine, sunk in 1944;U-666
Q549654;Sinking of U-67;1943;42;ship;Type IXC submarine, sunk in 1943;U-67
Q549416;Sinking of U-68;1944;42;ship ww2;Type IXC submarine, sunk in 1944;U-68
Q471526;Sinking of U-74;1942;42;ship;Type VIIB submarine, sunk in 1942;U-74
Q821989;Scuttling of U-801;1944;42;ship;Type IX submarine, scuttled in 1944;U-801
Q471578;Sinking of U-84;1943;42;ship ww2;Type VIIB submarine, sunk in 1943;U-84
Q554607;Sinking of U-87;1943;42;ship ww2;Type VIIB submarine, sunk in 1943;U-87
Q471575;Sinking of U-90;1942;42;ship ww2;Type VIIC submarine, sunk in 1942;U-90
Q321577;Sinking of U-92;1945;42;ship ww2;Type VIIC submarine, sunk in 1945;U-92
Q321346;Sinking of U-97;1943;42;ship;Type VIIC submarine, sunk in 1943;U-97
Q2701192;Wreck of USS Charleston;1899;42;ship;American protected cruiser, wrecked in 1899;USS Charleston;C-2|Charleston
Q7869824;Sinking of USS Grayback;1944;42;ship ww2;Tambor-class submarine, sunk in 1944;USS Grayback;SS-208|Grayback
Q3274010;Sinking of USS Mississippi;1941;42;ship;Mississippi-class pre-dreadnought battleship, sunk in 1941;USS Mississippi;BB-23|Mississippi
Q2066079;Sinking of USS Salt Lake City;1948;42;ship;Pensacola-class cruiser, sunk in 1948;USS Salt Lake City;Salt Lake City
Q787851;Sinking of USS Samuel B. Roberts;1944;42;ship ww2;John C, sunk in 1944;USS Samuel B. Roberts;Samuel B. Roberts
Q3647197;Sinking of USS Stewart;1946;42;ship;Clemson-class destroyer, sunk in 1946;USS Stewart;DD-224|Stewart
Q3487983;Sinking of USS Vincennes;1942;42;ship ww2;New Orleans-class cruiser, sunk in 1942;USS Vincennes;Vincennes
Q136137;Scuttling of the Vasilefs Georgios;1943;42;ship ww2;G and H-class destroyer, scuttled in 1943;Greek destroyer Vasilefs Georgios;Vasilefs Georgios|Hermes
Q2298689;Sinking of the Vasilissa Olga;1943;42;ship ww2;G and H-class destroyer, sunk in 1943;Greek destroyer Vasilissa Olga;Vasilissa Olga
Q1334002;Wreck of the Whydah Gally;1717;42;;London slave ship captured by pirate Samuel Bellamy, wrecked in 1717;;Whydah|Whydah Gally
Q4350705;Sinking of the Z16 Friedrich Eckoldt;1942;42;ship;Type 1934A-class destroyer, sunk in 1942;German destroyer Z16 Friedrich Eckoldt;Z16 Friedrich Eckoldt|Z16
Q136616;Wreck of the Z2 Georg Thiele;1940;42;ship;Type 1934-class destroyer, wrecked in 1940;German destroyer Z2 Georg Thiele;Z2 Georg Thiele|Georg Thiele
Q2495288;Sinking of the Z8 Bruno Heinemann;1942;42;ship ww2;Type 1934A-class destroyer, sunk in 1942;German destroyer Z8 Bruno Heinemann;Z8 Bruno Heinemann
Q136630;Scuttling of the Z9 Wolfgang Zenker;1940;42;ship;Type 1934A-class destroyer, scuttled in 1940;German destroyer Z9 Wolfgang Zenker;Z9 Wolfgang Zenker
Q940253;Sinking of the Zhemchug;1914;42;ship;Izumrud-class cruiser, sunk in 1914;Russian cruiser Zhemchug;Zhemchug|Jemtchouck
Q2213392;Scuttling of the Dupleix;1942;41;ship ww2;Suffren-class cruiser, scuttled in 1942;French cruiser Dupleix;Dupleix
Q635107;Loss of the Grace Dieu;1439;41;ship;English warship, lost in 1439;;Grace Dieu
Q3492947;Sinking of HMS A1;1904;41;ship;A-class submarine, sunk in 1904;HMS A1
Q970599;Sinking of HMS Acheron;1940;41;ship ww2;A-class destroyer, sunk in 1940;HMS Acheron;Acheron
Q1541225;Wreck of HMS Agamemnon;1809;41;ship;Ardent-class third-rate ship of the line, wrecked in 1809;HMS Agamemnon;Agamemnon
Q2573043;Sinking of HMS Avenger;1942;41;ship ww2;Avenger-class escort carrier, sunk in 1942;HMS Avenger;Avenger
Q1469140;Sinking of HMS Basilisk;1940;41;ship;B-class destroyer, sunk in 1940;HMS Basilisk;Basilisk
Q1548472;Sinking of HMS Bedouin;1942;41;ship;Tribal-class destroyer, sunk in 1942;HMS Bedouin;Bedouin
Q1564434;Sinking of HMS Bonaventure;1941;41;ship;Dido-class light cruiser, sunk in 1941;HMS Bonaventure;Bonaventure
Q1564478;Sinking of HMS Captain;1870;41;;turret warship, sunk in 1870;HMS Captain;Captain
Q2707799;Sinking of HMS Cressy;1914;41;ship ww1;Cressy-class armored cruiser, sunk in 1914;HMS Cressy;Cressy
Q1468235;Sinking of HMS Daring;1940;41;ship ww2;D-class destroyer, sunk in 1940;HMS Daring;Daring
Q4346531;Sinking of HMS Dasher;1943;41;ship ww2;Avenger-class escort carrier, sunk in 1943;HMS Dasher;Dasher
Q1466686;Sinking of HMS Duchess;1939;41;ship ww2;D-class destroyer, sunk in 1939;HMS Duchess;Duchess
Q2254607;Scuttling of HMS E1;1918;41;ship ww1;E-class submarine, scuttled in 1918;HMS E1|HMS D9
Q1564643;Sinking of HMS Electra;1942;41;ship ww2;E-class destroyer, sunk in 1942;HMS Electra;Electra
Q1564647;Sinking of HMS Encounter;1942;41;ship ww2;E-class destroyer, sunk in 1942;HMS Encounter;Encounter
Q615525;Scuttling of HMS Express;1948;41;ship;E-class destroyer, scuttled in 1948;HMS Express|HMCS Gatineau;Express
Q1546764;Sinking of HMS Gurkha (1940);1940;41;ship ww2;Tribal-class destroyer, sunk in 1940;HMS Gurkha;Gurkha
Q1470462;Sinking of HMS Hasty;1942;41;ship ww2;G and H-class destroyer, sunk in 1942;HMS Hasty;Hasty
Q1471525;Scuttling of HMS Havant;1940;41;ship;G and H-class destroyer, scuttled in 1940;HMS Havant;Javary|Havant
Q221743;Sinking of HMS Hood (1914);1914;41;ship;Royal Sovereign-class pre-dreadnought battleship, sunk in 1914;HMS Hood;Hood
Q624018;Scuttling of HMS Imperial;1941;41;ship ww2;I-class destroyer, scuttled in 1941;HMS Imperial;Imperial
Q3022185;Sinking of HMS Inglefield;1944;41;ship ww2;I-class destroyer, sunk in 1944;HMS Inglefield;Inglefield
Q1472796;Sinking of HMS Intrepid;1943;41;ship ww2;I-class destroyer, sunk in 1943;HMS Intrepid;Intrepid
Q1564934;Scuttling of HMS Jackal;1942;41;ship ww2;K and N-class destroyer, scuttled in 1942;HMS Jackal;Jackal
Q1550356;Sinking of HMS Jaguar;1942;41;ship ww2;K and N-class destroyer, sunk in 1942;HMS Jaguar;Jaguar
Q746389;Sinking of HMS Kelly;1941;41;ship ww2;K-class destroyer, sunk in 1941;HMS Kelly;Kelly
Q179834;Sinking of HMS Kipling;1942;41;ship ww2;K and N-class destroyer, sunk in 1942;HMS Kipling;Kipling
Q954416;Sinking of HMS Mashona;1941;41;ship ww2;Tribal-class destroyer, sunk in 1941;HMS Mashona;Mashona
Q1565067;Sinking of HMS Matabele;1942;41;ship ww2;Tribal-class destroyer, sunk in 1942;HMS Matabele;Matabele
Q545534;Scuttling of HMS Seal;1945;41;ship;Grampus-class submarine, scuttled in 1945;HMS Seal;Seal
Q779312;Sinking of HMS Spartan;1944;41;ship ww2;Dido-class light cruiser, sunk in 1944;HMS Spartan;Spartan
Q1759581;Wreck of HMS Sussex;1694;41;ship;third-rate ship of the line, wrecked in 1694;HMS Sussex;Sussex
Q1514366;Sinking of HMS Thetis;1939;41;ship ww2;T-class submarine, sunk in 1939;HMS Thetis|HMS Thunderbolt;Thetis
Q4387602;Sinking of I-17;1943;41;ship ww2;Type B1 submarine, sunk in 1943;I-17|Japanese submarine I-17
Q3831574;Sinking of the Libeccio;1941;41;ship ww2;Maestrale-class destroyer, sunk in 1941;Italian destroyer Libeccio;Libeccio
Q923329;Sinking of the Léopoldville;1944;41;ship;ocean liner, sunk in 1944;SS Léopoldville;Léopoldville
Q843092;Sinking of MS Rigel;1944;41;ship;Norwegian cargo ship, sunk in 1944;MS Rigel;Rigel
Q2251656;Sinking of the Muzio Attendolo;1942;41;ship ww2;Montecuccoli-class cruiser, sunk in 1942;Italian cruiser Muzio Attendolo;Muzio Attendolo
Q1760614;Sinking of ORP Orkan;1943;41;ship ww2;M-class destroyer, sunk in 1943;ORP Orkan|HMS Myrmidon;Orkan
Q2183704;Wreck of the Prinzessin Victoria Luise;1906;41;ship;German passenger ship, wrecked in 1906;;Prinzessin Victoria Luise
Q390510;Sinking of the Russalka;1893;41;ship;Charodeika-class monitor, sunk in 1893;;Russalka|Russian monitor Rusalka|Rusalka
Q474800;Sinking of SM U-11;1914;41;ship ww1;submarine, sunk in 1914;SM U-11;U-11
Q878801;Loss of SM U-5;1914;41;ship;submarine, lost in 1914;SM U-5;U-5
Q155159;Scuttling of SMS Cöln (1919);1919;41;ship;Cöln-class cruiser, scuttled in 1919;SMS Cöln;Cöln
Q466706;Sinking of SMS Gneisenau (1900);1900;41;ship;Bismarck-class corvette, sunk in 1900;SMS Gneisenau;Gneisenau
Q16658578;Sinking of SS Espagne;1917;41;ship;Belgian cargo ship, sunk in 1917;SS Espagne;Espagne;Russo-Persian Treaty of Friendship
Q693676;Sinking of SS Laurentic (1917);1917;41;ship ww1;ocean liner, sunk in 1917;SS Laurentic|HMS Laurentic;Laurentic
Q475794;Sinking of U-102;1940;41;ship;Type VIIB submarine, sunk in 1940;U-102
Q475844;Scuttling of U-103;1945;41;ship ww2;Type IXB submarine, scuttled in 1945;U-103
Q2480421;Sinking of U-1059;1944;41;ship;Type VIIF submarine, sunk in 1944
Q554536;Sinking of U-109;1943;41;ship;Type IXB submarine, sunk in 1943;U-109
Q475840;Sinking of U-117;1943;41;ship;Type X submarine, sunk in 1943;U-117
Q475776;Sinking of U-118;1943;41;ship;Type X submarine, sunk in 1943;U-118
Q471617;Sinking of U-119;1943;41;ship;Type X submarine, sunk in 1943;U-119
Q370586;Scuttling of U-121;1945;41;ship ww2;Type IIB submarine, scuttled in 1945;U-121
Q3551955;Sinking of U-1221;1945;41;ship ww2;Type IXC/40 submarine, sunk in 1945
Q571359;Sinking of U-125;1943;41;ship;Type IXC submarine, sunk in 1943;U-125
Q571280;Sinking of U-126;1943;41;ship;Type IXC submarine, sunk in 1943;U-126
Q554618;Sinking of U-127;1941;41;ship;Type IXC submarine, sunk in 1941;U-127
Q554615;Scuttling of U-129;1946;41;ship;Type IXC submarine, scuttled in 1946;U-129
Q182833;Sinking of U-130;1943;41;ship;Type IXC submarine, sunk in 1943;U-130
Q571247;Scuttling of U-131;1941;41;ship;Type IXC submarine, scuttled in 1941;U-131
Q475827;Scuttling of U-139;1945;41;ship;Type IID submarine, scuttled in 1945;U-139
Q475848;Sinking of U-145;1945;41;ship;Type IID submarine, sunk in 1945;U-145
Q325898;Sinking of U-147;1941;41;ship;Type IID submarine, sunk in 1941;U-147
Q476092;Scuttling of U-148;1945;41;ship ww2;Type IID submarine, scuttled in 1945;U-148
Q475877;Sinking of U-149;1945;41;ship;Type IID submarine, sunk in 1945;U-149
Q554519;Sinking of U-154;1944;41;ship;Type IXC submarine, sunk in 1944;U-154
Q481290;Sinking of U-158;1942;41;ship;Type IXC submarine, sunk in 1942;U-158
Q475884;Sinking of U-159;1943;41;ship;Type IXC submarine, sunk in 1943;U-159
Q827449;Sinking of U-168;1944;41;ship;Type IXC/40 submarine, sunk in 1944;U-168
Q563434;Sinking of U-175;1943;41;ship;Type IXC submarine, sunk in 1943;U-175
Q2468870;Sinking of U-177;1944;41;ship;Type IXD-2 submarine, sunk in 1944;U-177
Q2656230;Sinking of U-179;1942;41;ship;Type IXD-2 submarine, sunk in 1942;U-179
Q471508;Sinking of U-190;1947;41;ship;Type IXC/40 submarine, sunk in 1947;U-190
Q571267;Scuttling of U-195;1946;41;ship;Type IXD-1 submarine, scuttled in 1946;U-195
Q4051954;Sinking of U-231;1944;41;ship;Type VIIC submarine, sunk in 1944;U-231
Q822028;Sinking of U-232;1943;41;ship;Type VIIC submarine, sunk in 1943;U-232
Q4051956;Sinking of U-235;1945;41;ship;Type VIIC submarine, sunk in 1945;U-235
Q4051957;Scuttling of U-236;1945;41;ship ww2;Type VIIC submarine, scuttled in 1945;U-236
Q4051958;Sinking of U-237;1943;41;ship ww2;Type VIIC submarine, sunk in 1943;U-237
Q4051963;Sinking of U-241;1944;41;ship;Type VIIC submarine, sunk in 1944;U-241
Q827456;Sinking of U-242;1945;41;ship;Type VIIC submarine, sunk in 1945;U-242
Q4051967;Sinking of U-246;1945;41;ship;Type VIIC submarine, sunk in 1945;U-246
Q325844;Sinking of U-247;1944;41;ship;Type VIIC submarine, sunk in 1944;U-247
Q1331209;Sinking of U-248;1945;41;ship;Type VIIC submarine, sunk in 1945;U-248
Q569391;Sinking of U-2511;1946;41;ship;Type XXI submarine, sunk in 1946
Q827554;Sinking of U-252;1942;41;ship;Type VIIC submarine, sunk in 1942;U-252
Q4051971;Sinking of U-253;1942;41;ship;Type VIIC submarine, sunk in 1942;U-253
Q15050588;Sinking of U-258;1943;41;ship;Type VIIC submarine, sunk in 1943;U-258
Q4051969;Sinking of U-259;1942;41;ship;Type VIIC submarine, sunk in 1942;U-259
Q4051970;Sinking of U-261;1942;41;ship;Type VIIC submarine, sunk in 1942;U-261
Q445218;Sinking of U-263;1944;41;ship;Type VIIC submarine, sunk in 1944;U-263
Q4051972;Sinking of U-265;1943;41;ship;Type VIIC submarine, sunk in 1943;U-265
Q4051978;Sinking of U-268;1943;41;ship;Type VIIC submarine, sunk in 1943;U-268
Q4051979;Sinking of U-269;1944;41;ship;Type VIIC submarine, sunk in 1944;U-269
Q4051976;Sinking of U-271;1944;41;ship;Type VIIC submarine, sunk in 1944;U-271
Q4051980;Sinking of U-273;1943;41;ship;Type VIIC submarine, sunk in 1943;U-273
Q2572133;Sinking of U-281;1945;41;ship;Type VIIC submarine, sunk in 1945;U-281
Q4051991;Sinking of U-288;1944;41;ship;Type VIIC submarine, sunk in 1944;U-288
Q5551602;Sinking of U-292;1944;41;ship ww2;Type VII C/41 submarine, sunk in 1944;U-292
Q572711;Sinking of U-293;1945;41;ship;Type VII C/41 submarine, sunk in 1945;U-293
Q4051996;Sinking of U-303;1943;41;ship;Type VIIC submarine, sunk in 1943;U-303
Q2352768;Sinking of U-304;1943;41;ship;Type VIIC submarine, sunk in 1943;U-304
Q155250;Sinking of U-309;1945;41;ship;Type VIIC submarine, sunk in 1945;U-309
Q4052001;Sinking of U-311;1944;41;ship;Type VIIC submarine, sunk in 1944;U-311
Q2089406;Sinking of U-313;1945;41;ship;Type VIIC submarine, sunk in 1945;U-313
Q4052009;Sinking of U-336;1943;41;ship;Type VIIC submarine, sunk in 1943;U-336
Q2073108;Sinking of U-340;1943;41;ship;Type VIIC submarine, sunk in 1943;U-340
Q4052013;Sinking of U-343;1944;41;ship;Type VIIC submarine, sunk in 1944;U-343
Q4052014;Sinking of U-344;1944;41;ship;Type VIIC submarine, sunk in 1944;U-344
Q32804;Sinking of U-352;1942;41;ship;Type VIIC submarine, sunk in 1942;U-352
Q2258488;Sinking of U-353;1942;41;ship;Type VIIC submarine, sunk in 1942;U-353
Q3303265;Sinking of U-354;1944;41;ship;Type VIIC submarine, sunk in 1944;U-354
Q481369;Sinking of U-363;1945;41;ship;Type VIIC submarine, sunk in 1945;U-363
Q4052035;Sinking of U-369;1945;41;ship;Type VIIC submarine, sunk in 1945;U-369
Q4052040;Scuttling of U-370;1945;41;ship;Type VIIC submarine, scuttled in 1945;U-370
Q4052039;Sinking of U-371;1944;41;ship;Type VIIC submarine, sunk in 1944;U-371
Q4052037;Sinking of U-372;1942;41;ship;Type VIIC submarine, sunk in 1942;U-372
Q731469;Sinking of U-379;1942;41;ship;Type VIIC submarine, sunk in 1942;U-379
Q2511298;Sinking of U-384;1943;41;ship;Type VIIC submarine, sunk in 1943;U-384
Q4052049;Sinking of U-394;1944;41;ship;Type VIIC submarine, sunk in 1944;U-394
Q549368;Sinking of U-40;1939;41;ship;Type IXA submarine, sunk in 1939;U-40
Q4052057;Sinking of U-405;1943;41;ship;Type VIIC submarine, sunk in 1943;U-405
Q4052058;Sinking of U-410;1944;41;ship;Type VIIC submarine, sunk in 1944;U-410
Q2790135;Sinking of U-415;1944;41;ship;Type VIIC submarine, sunk in 1944;U-415
Q327962;Sinking of U-422;1943;41;ship;Type VIIC submarine, sunk in 1943;U-422
Q5551659;Sinking of U-424;1944;41;ship;Type VIIC submarine, sunk in 1944;U-424
Q5551656;Sinking of U-426;1944;41;ship;Type VIIC submarine, sunk in 1944;U-426
Q5551665;Scuttling of U-427;1945;41;ship;Type VIIC submarine, scuttled in 1945;U-427
Q481298;Sinking of U-432;1943;41;ship;Type VIIC submarine, sunk in 1943;U-432
Q1531413;Sinking of U-453;1944;41;ship;Type VIIC submarine, sunk in 1944;U-453
Q5551686;Sinking of U-455;1944;41;ship;Type VIIC submarine, sunk in 1944;U-455
Q5551688;Sinking of U-457;1942;41;ship;Type VIIC submarine, sunk in 1942;U-457
Q94832;Scuttling of U-459;1943;41;ship;Type XIV submarine, scuttled in 1943;U-459
Q2169065;Sinking of U-460;1943;41;ship;Type XIV submarine, sunk in 1943;U-460
Q5551723;Sinking of U-483;1945;41;ship;Type VIIC submarine, sunk in 1945;U-483
Q1966881;Sinking of U-502;1942;41;ship;German world war II submarine, sunk in 1942;U-502
Q2447950;Sinking of U-512;1942;41;ship;German World War II submarine, sunk in 1942;U-512
Q2000270;Scuttling of U-516;1946;41;ship;German World War II submarine, scuttled in 1946;U-516
Q2120253;Sinking of U-521;1943;41;ship;Type IX submarine, sunk in 1943;U-521
Q2023293;Sinking of U-532;1945;41;ship;Type IX submarine, sunk in 1945;U-532
Q2023456;Sinking of U-535;1943;41;ship;Type IXC/40 submarine, sunk in 1943;U-535
Q471586;Sinking of U-54;1940;41;ship ww2;Type VIIB submarine, sunk in 1940;U-54
Q1710884;Sinking of U-562;1943;41;ship;Type VIIC submarine, sunk in 1943;U-562
Q475811;Sinking of U-564;1943;41;ship;Type VIIC submarine, sunk in 1943;U-564
Q499699;Scuttling of U-566;1943;41;ship;Type VIIC submarine, scuttled in 1943;U-566
Q12804768;Sinking of U-591;1943;41;ship;Type VIIC submarine, sunk in 1943;U-591
Q327478;Sinking of U-593;1943;41;ship;Type VIIC submarine, sunk in 1943;U-593
Q2472365;Sinking of U-597;1942;41;ship;Type VIIC submarine, sunk in 1942;U-597
Q5551776;Sinking of U-601;1944;41;ship;Type VIIC submarine, sunk in 1944;U-601
Q4052067;Sinking of U-606;1943;41;ship;Type VIIC submarine, sunk in 1943;U-606
Q5551779;Scuttling of U-612;1945;41;ship;Type VIIC submarine, scuttled in 1945;U-612
Q5551785;Sinking of U-615;1943;41;ship;Type VIIC submarine, sunk in 1943;U-615
Q3999193;Sinking of U-628;1943;41;ship;Type VIIC submarine, sunk in 1943;U-628
Q554525;Sinking of U-65;1941;41;ship;Type IXB submarine, sunk in 1941;U-65
Q821683;Sinking of U-653;1944;41;ship;Type VIIC submarine, sunk in 1944;U-653
Q4001379;Sinking of U-745;1945;41;ship;Type VIIC submarine, sunk in 1945;U-745
Q5551806;Sinking of U-755;1943;41;ship;Type VIIC submarine, sunk in 1943;U-755
Q3551987;Sinking of U-802;1945;41;ship;Type IXC/40 submarine, sunk in 1945;U-802
Q3551991;Sinking of U-805;1946;41;ship;World War II submarine, sunk in 1946;U-805
Q2023473;Sinking of U-843;1945;41;ship;German World War II submarine, sunk in 1945;U-843
Q2781918;Sinking of U-847;1943;41;ship;Type IX submarine, sunk in 1943;U-847
Q2780304;Sinking of U-849;1943;41;ship;Type IX submarine, sunk in 1943;U-849
Q471536;Sinking of U-853;1945;41;ship;Type IXC/40 submarine, sunk in 1945;U-853
Q4052087;Scuttling of U-858;1947;41;ship;German world war II submarine, scuttled in 1947;U-858
Q2023395;Sinking of U-889;1947;41;ship;German world war II submarine, sunk in 1947;U-889
Q2470952;Sinking of USS Sailfish;1939;41;ship ww2;Sargo-class submarine, sunk in 1939;USS Sailfish|USS Squalus;Sailfish
Q1628849;Sinking of USS Wahoo;1943;41;ship ww2;Gato-class submarine, sunk in 1943;USS Wahoo;Wahoo
Q4385194;Sinking of the Wakaba;1944;41;ship ww2;Hatsuharu-class destroyer, sunk in 1944;Japanese destroyer Wakaba;Wakaba
Q26674641;Wreck of the Amsterdam;1749;39;ship;18th-century cargo ship of the Dutch East India Company, wrecked in 1749;;Amsterdam
Q3624422;Sinking of the Artigliere;1940;39;ship ww2;Soldati-class destroyer, sunk in 1940;Italian destroyer Artigliere;Artigliere
Q3624797;Sinking of the Ascari;1943;39;ship ww2;Soldati-class destroyer, sunk in 1943;Italian destroyer Ascari;Ascari
Q3631075;Sinking of the Aviere;1942;39;ship ww2;Soldati-class destroyer, sunk in 1942;Italian destroyer Aviere;Aviere
Q3638864;Sinking of the Bersagliere;1943;39;ship ww2;Soldati-class destroyer, sunk in 1943;Italian destroyer Bersagliere;Bersagliere
Q3693354;Sinking of the Corazziere;1943;39;ship;Soldati-class destroyer, sunk in 1943;Italian destroyer Corazziere;Corazziere
Q2162548;Wreck of the Ertuğrul;1890;39;ship;Ottoman frigate, wrecked in 1890;Ottoman frigate Ertuğrul;Ertuğrul
Q2565342;Wreck of the España;1923;39;ship;España-class battleship, wrecked in 1923;Spanish battleship España;España
Q2219090;Scuttling of HMAS AE2;1915;39;ship ww1;E-class submarine, scuttled in 1915;HMAS AE2;AE2
Q1337179;Sinking of HMAS Waterhen;1941;39;ship ww2;V and W-class destroyer, sunk in 1941;HMAS Waterhen;Waterhen
Q1468267;Sinking of HMS Blanche;1939;39;ship ww2;B-class destroyer, sunk in 1939;HMS Blanche;Blanche
Q2397126;Sinking of HMS Cairo;1942;39;ship ww2;C-class light cruiser, sunk in 1942;HMS Cairo;Cairo
Q430662;Sinking of HMS Calcutta;1941;39;ship;C-class light cruiser, sunk in 1941;HMS Calcutta;Calcutta
Q1538037;Wreck of HMS Defence (1811);1811;39;ship;Bellona-class third-rate ship of the line, wrecked in 1811;HMS Defence;Defence
Q187781;Scuttling of HMS Dragon;1944;39;ship ww2;Danae-class light cruiser, scuttled in 1944;HMS Dragon;Dragon
Q1466257;Sinking of HMS Exmouth;1940;39;ship ww2;E-class destroyer, sunk in 1940;HMS Exmouth;Exmouth
Q2704491;Sinking of HMS Hogue;1914;39;ship ww1;Cressy-class armored cruiser, sunk in 1914;HMS Hogue;Hogue
Q1564854;Sinking of HMS Hyperion;1940;39;ship ww2;G and H-class destroyer, sunk in 1940;HMS Hyperion;Hyperion
Q1472830;Sinking of HMS Imogen;1940;39;ship ww2;I-class destroyer, sunk in 1940;HMS Imogen;Imogen
Q1564906;Loss of HMS Investigator;1853;39;ship;Merchant ship, lost in 1853;HMS Investigator;Investigator
Q1564931;Sinking of HMS Isis;1944;39;ship ww2;I-class destroyer, sunk in 1944;HMS Isis;Isis
Q1550343;Scuttling of HMS Kandahar;1941;39;ship ww2;K and N-class destroyer, scuttled in 1941;HMS Kandahar;Kandahar
Q1564984;Sinking of HMS Khartoum;1940;39;ship ww2;K-class destroyer, sunk in 1940;HMS Khartoum;Khartoum
Q1552963;Wreck of HMS Lutine;1799;39;ship;Magicienne-class fifth-rate frigate, wrecked in 1799;HMS Lutine;Lutine
Q3782113;Sinking of HMS Martin;1942;39;ship;M-class destroyer, sunk in 1942;HMS Martin;Martin
Q16896358;Sinking of HMS Pakenham;1943;39;ship ww2;O and P-class destroyer, sunk in 1943;HMS Pakenham;Pakenham
Q447807;Sinking of HMS Pathfinder;1914;39;ship ww1;Pathfinder-class scout cruiser, sunk in 1914;HMS Pathfinder;Pathfinder
Q241381;Loss of HMS Prince Royal;1666;39;ship;55-gun royal ship of the line, lost in 1666;HMS Prince Royal|English ship Prince Royal;Prince|Royal Prince|Prince Royal
Q1138049;Sinking of HMS Raglan;1918;39;ship;Abercrombie-class monitor, sunk in 1918;HMS Raglan;Raglan
Q1748965;Loss of HMS Upholder;1942;39;ship ww2;U-class submarine, lost in 1942;HMS Upholder;Upholder
Q839283;Wreck of HMS Victory;1744;39;ship;first-rate ship of the line, wrecked in 1744;HMS Victory;Victory
Q3381131;Sinking of HNoMS Svenner;1944;39;ship ww2;S and T-class destroyer, sunk in 1944;HNoMS Svenner|HMS Shark;Svenner
Q2473465;Sinking of I-29;1944;39;ship ww2;Type B1 submarine, sunk in 1944;I-29|Japanese submarine I-29|I-33|Japanese submarine I-33
Q2463741;Sinking of the Kazagumo;1944;39;ship;Yūgumo-class destroyer, sunk in 1944;Japanese destroyer Kazagumo;Kazagumo
Q3010657;Loss of Le Griffon;1679;39;ship;Sailing vessel, lost in 1679;;Le Griffon|Griffon
Q1858049;Sinking of the Nuestra Señora de las Mercedes;1804;39;ship;Spanish Navy frigate, sunk in 1804;;Nuestra Señora de las Mercedes
Q1777793;Sinking of ORP Kujawiak;1942;39;ship ww2;Hunt-class destroyer, sunk in 1942;ORP Kujawiak|HMS Oakley;Kujawiak
Q1582406;Sinking of RMS Andania;1940;39;ship ww2;liner converted to armed merchant cruiser, sunk in 1940;RMS Andania|HMS Andania;Andania
Q2207354;Sinking of SM U-7;1915;39;ship ww1;type U 5 U-boat, sunk in 1915;SM U-7;U-7
Q324830;Scuttling of SMS Regensburg;1944;39;ship;Graudenz-class cruiser, scuttled in 1944;SMS Regensburg;Regensburg
Q637991;Sinking of SS Arctic;1854;39;;paddle steamer of the 1850s, sunk in 1854;SS Arctic;Arctic
Q917221;Wreck of SS Morro Castle;1934;39;;American ocean liner famed for the fire and disaster in September 1934 in New…;SS Morro Castle;Morro Castle
Q126648;Sinking of SS Storstad;1917;39;ship;sunken collier, sunk in 1917;SS Storstad;Storstad
Q1424289;Loss of SS Yongala;1911;39;ship;shipwreck in Queensland, lost in 1911;SS Yongala;Yongala
Q3952421;Sinking of the Scirocco;1942;39;ship;Maestrale-class destroyer, sunk in 1942;Italian destroyer Scirocco;Scirocco
Q321583;Sinking of U-105;1943;39;ship;Type IXB submarine, sunk in 1943;U-105
Q321154;Sinking of U-1105;1949;39;ship;Type VII C/41 submarine, sunk in 1949
Q324180;Sinking of U-111;1941;39;ship;Type IXB submarine, sunk in 1941;U-111
Q3551957;Sinking of U-1222;1944;39;ship;Type IXC/40 submarine, sunk in 1944
Q3551956;Scuttling of U-1223;1945;39;ship;Type IXC/40 submarine, scuttled in 1945
Q2023508;Sinking of U-1225;1944;39;ship;German world war II submarine, sunk in 1944
Q2024581;Scuttling of U-1227;1945;39;ship;German world war II submarine, scuttled in 1945
Q3551958;Sinking of U-1228;1946;39;ship;Type IXC/40 submarine, sunk in 1946
Q3551959;Sinking of U-1229;1944;39;ship ww2;Type IXC/40 submarine, sunk in 1944
Q475815;Sinking of U-128;1943;39;ship;Type IXC submarine, sunk in 1943;U-128
Q325860;Scuttling of U-146;1945;39;ship;Type IID submarine, scuttled in 1945;U-146
Q481318;Sinking of U-150;1945;39;ship;Type IID submarine, sunk in 1945;U-150
Q1687097;Scuttling of U-167;1943;39;ship;Type IXC/40 submarine, scuttled in 1943;U-167
Q2000249;Sinking of U-176;1943;39;ship;Type IXC submarine, sunk in 1943;U-176
Q2023380;Sinking of U-186;1943;39;ship;Type IXC/40 submarine, sunk in 1943;U-186
Q2023437;Sinking of U-187;1943;39;ship;Type IXC/40 submarine, sunk in 1943;U-187
Q2381546;Scuttling of U-188;1944;39;ship;Type IXC/40 submarine, scuttled in 1944;U-188
Q2023374;Sinking of U-189;1943;39;ship;Type IXC/40 submarine, sunk in 1943;U-189
Q2023260;Sinking of U-191;1943;39;ship;Type IXC/40 submarine, sunk in 1943;U-191
Q2023252;Sinking of U-192;1943;39;ship;Type IXC/40 submarine, sunk in 1943;U-192
Q2023336;Sinking of U-194;1943;39;ship;Type IXC/40 submarine, sunk in 1943;U-194
Q2023286;Sinking of U-199;1943;39;ship;Type IXD-2 submarine, sunk in 1943;U-199
Q481306;Sinking of U-200;1943;39;ship;Type IXD-2 submarine, sunk in 1943;U-200
Q4051953;Sinking of U-217;1943;39;ship;Type VIID submarine, sunk in 1943;U-217
Q3178028;Sinking of U-220;1943;39;ship;Type X submarine, sunk in 1943;U-220
Q2089431;Sinking of U-280;1943;39;ship;Type VIIC submarine, sunk in 1943;U-280
Q318946;Scuttling of U-287;1945;39;ship ww2;Type VIIC submarine, scuttled in 1945;U-287
Q2089416;Sinking of U-312;1945;39;ship;Type VIIC submarine, sunk in 1945;U-312
Q1947683;Sinking of U-332;1943;39;ship;Type VIIC submarine, sunk in 1943;U-332
Q324281;Sinking of U-373;1944;39;ship;Type VIIC submarine, sunk in 1944;U-373
Q2740333;Scuttling of U-382;1945;39;ship;Type VIIC submarine, scuttled in 1945;U-382
Q445264;Sinking of U-399;1945;39;ship;Type VIIC submarine, sunk in 1945;U-399
Q325827;Sinking of U-408;1942;39;ship;Type VIIC submarine, sunk in 1942;U-408
Q2790140;Sinking of U-414;1943;39;ship;Type VIIC submarine, sunk in 1943;U-414
Q2790147;Sinking of U-418;1943;39;ship;Type VIIC submarine, sunk in 1943;U-418
Q15671018;Sinking of U-421;1944;39;ship;Type VIIC submarine, sunk in 1944;U-421
Q2353777;Loss of U-429;1945;39;ship;Type VIIC submarine, lost in 1945;U-429
Q15644564;Sinking of U-433;1941;39;ship;Type VIIC submarine, sunk in 1941;U-433
Q321398;Sinking of U-434;1941;39;ship ww2;Type VIIC submarine, sunk in 1941;U-434
Q2472307;Sinking of U-439;1943;39;ship;Type VIIC submarine, sunk in 1943;U-439
Q12804737;Sinking of U-440;1943;39;ship ww2;Type VIIC submarine, sunk in 1943;U-440
Q4001378;Sinking of U-447;1943;39;ship;Type VIIC submarine, sunk in 1943;U-447
Q11707319;Sinking of U-450;1944;39;ship;Type VIIC submarine, sunk in 1944;U-450
Q2114037;Sinking of U-454;1943;39;ship;Type VIIC submarine, sunk in 1943;U-454
Q2275699;Sinking of U-462;1943;39;ship;Type XIV submarine, sunk in 1943;U-462
Q321184;Sinking of U-464;1942;39;ship;Type XIV submarine, sunk in 1942;U-464
Q13405479;Sinking of U-490;1944;39;ship;Type XIV submarine, sunk in 1944;U-490
Q2448462;Sinking of U-501;1941;39;ship;Type IXC submarine, sunk in 1941;U-501
Q2000242;Sinking of U-503;1942;39;ship;German world war II submarine, sunk in 1942;U-503
Q475803;Sinking of U-506;1943;39;ship;Type IXC submarine, sunk in 1943;U-506
Q2000231;Sinking of U-508;1943;39;ship;German world war II submarine, sunk in 1943;U-508
Q2000220;Sinking of U-509;1943;39;ship;German world war II submarine, sunk in 1943;U-509
Q1965123;Sinking of U-514;1943;39;ship;Type IXC submarine, sunk in 1943;U-514
Q1770263;Sinking of U-527;1943;39;ship;Type IXC submarine, sunk in 1943;U-527
Q481308;Sinking of U-533;1943;39;ship ww2;Type IXC/40 submarine, sunk in 1943;U-533
Q2023463;Sinking of U-536;1943;39;ship;Type IXC/40 submarine, sunk in 1943;U-536
Q2023410;Sinking of U-540;1943;39;ship ww2;Type IX submarine, sunk in 1943;U-540
Q2023328;Scuttling of U-541;1946;39;ship;Type IX submarine, scuttled in 1946;U-541
Q2023270;Sinking of U-542;1943;39;ship;Type IX submarine, sunk in 1943;U-542
Q2023363;Sinking of U-546;1945;39;ship;Type IX submarine, sunk in 1945;U-546
Q2024602;Sinking of U-548;1945;39;ship;Type IX submarine, sunk in 1945;U-548
Q327511;Sinking of U-551;1941;39;ship;Type VIIC submarine, sunk in 1941;U-551
Q1264692;Sinking of U-561;1943;39;ship;Type VIIC submarine, sunk in 1943;U-561
Q321387;Sinking of U-563;1943;39;ship;Type VIIC submarine, sunk in 1943;U-563
Q2472356;Sinking of U-565;1944;39;ship;Type VIIC submarine, sunk in 1944;U-565
Q2713792;Sinking of U-567;1941;39;ship;Type VIIC submarine, sunk in 1941;U-567
Q2472364;Sinking of U-572;1943;39;ship;Type VIIC submarine, sunk in 1943;U-572
Q15677323;Sinking of U-577;1942;39;ship;Type VIIC submarine, sunk in 1942;U-577
Q1421916;Sinking of U-584;1943;39;ship;Type VIIC submarine, sunk in 1943;U-584
Q15677295;Sinking of U-586;1944;39;ship;Type VIIC submarine, sunk in 1944;U-586
Q11711598;Sinking of U-592;1944;39;ship;Type VIIC submarine, sunk in 1944;U-592
Q12804770;Sinking of U-599;1942;39;ship;Type VIIC submarine, sunk in 1942;U-599
Q10386078;Sinking of U-604;1943;39;ship;Type VIIC submarine, sunk in 1943;U-604
Q12804774;Sinking of U-605;1942;39;ship;Type VIIC submarine, sunk in 1942;U-605
Q15634755;Sinking of U-609;1943;39;ship;Type VIIC submarine, sunk in 1943;U-609
Q10386080;Sinking of U-613;1943;39;ship;Type VIIC submarine, sunk in 1943;U-613
Q2391945;Sinking of U-614;1943;39;ship;Type VIIC submarine, sunk in 1943;U-614
Q2127783;Sinking of U-616;1944;39;ship;Type VIIC submarine, sunk in 1944;U-616
Q2443174;Sinking of U-619;1942;39;ship;Type VIIC submarine, sunk in 1942;U-619
Q327483;Sinking of U-627;1942;39;ship;Type VIIC submarine, sunk in 1942;U-627
Q17818177;Sinking of U-634;1943;39;ship;Type VIIC submarine, sunk in 1943;U-634
Q1816906;Sinking of U-636;1945;39;ship;Type VIIC submarine, sunk in 1945;U-636
Q15644561;Sinking of U-642;1944;39;ship;Type VIIC submarine, sunk in 1944;U-642
Q2190094;Sinking of U-660;1942;39;ship;Type VIIC submarine, sunk in 1942;U-660
Q12804800;Sinking of U-664;1943;39;ship;Type VIIC submarine, sunk in 1943;U-664
Q32796;Sinking of U-701;1942;39;ship;Type VII submarine, sunk in 1942;U-701
Q2752354;Sinking of U-705;1942;39;ship;Type VIIC submarine, sunk in 1942;U-705
Q12011402;Sinking of U-711;1945;39;ship;Type VIIC submarine, sunk in 1945;U-711
Q201814;Sinking of U-744;1944;39;ship;Type VIIC submarine, sunk in 1944;U-744
Q11837246;Sinking of U-776;1945;39;ship;German world war II submarine, sunk in 1945;U-776
Q2024572;Sinking of U-803;1944;39;ship ww2;Type IX submarine, sunk in 1944;U-803
Q3551994;Scuttling of U-841;1943;39;ship;German World War II submarine, scuttled in 1943;U-841
Q2023244;Sinking of U-844;1943;39;ship;German World War II submarine, sunk in 1943;U-844
Q3551995;Sinking of U-845;1944;39;ship;Type IXC/40 submarine, sunk in 1944;U-845
Q3551998;Sinking of U-846;1944;39;ship;submarine in WW2, sunk in 1944;U-846
Q3552000;Sinking of U-850;1943;39;ship;Type IX submarine, sunk in 1943;U-850
Q3552003;Sinking of U-856;1944;39;ship;Type IXC/40 submarine, sunk in 1944;U-856
Q445259;Sinking of U-861;1945;39;ship;Type IX submarine, sunk in 1945;U-861
Q3552011;Sinking of U-868;1945;39;ship;German type IX C world war II submarine, sunk in 1945;U-868
Q3552013;Sinking of U-870;1945;39;ship;German submarine in world war II, sunk in 1945;U-870
Q3552023;Sinking of U-877;1944;39;ship;German world war II submarine, sunk in 1944;U-877
Q3552021;Sinking of U-878;1945;39;ship;Type IXC/40 submarine, sunk in 1945;U-878
Q3552020;Sinking of U-879;1945;39;ship;Type IXC/40 submarine, sunk in 1945;U-879
Q3552024;Sinking of U-881;1945;39;ship;Type IX submarine, sunk in 1945;U-881
Q481284;Sinking of U-883;1945;39;ship;Type IXD-1 submarine, sunk in 1945;U-883
Q2065198;Sinking of U-954;1943;39;ship;Type VIIC submarine, sunk in 1943;U-954
Q15692516;Sinking of U-969;1944;39;ship;Type VIIC submarine, sunk in 1944;U-969
Q12804886;Sinking of U-997;1945;39;ship;Type VII C/41 submarine, sunk in 1945;U-997
Q3267331;Sinking of USS Bullhead;1945;39;ship ww2;Balao-class submarine, sunk in 1945;USS Bullhead;SS-332|Bullhead
Q3545006;Sinking of USS Cairo;1862;39;ship;City-class ironclad, sunk in 1862;USS Cairo;Cairo
Q2713398;Sinking of USS Jeannette;1881;39;ship;Philomel-class gunvessel, sunk in 1881;USS Jeannette;Jeannette (loď)|Jeannette
Q648984;Sinking of USS Peary;1942;39;ship ww2;Clemson-class destroyer, sunk in 1942;USS Peary;DD-226|Peary;Turco-Egyptian conquest of Sudan
Q3544263;Sinking of USS Robalo;1944;39;ship ww2;Gato-class submarine, sunk in 1944;USS Robalo;Robalo
Q2595056;Loss of USS Seawolf;1944;39;ship ww2;Sargo-class submarine, lost in 1944;USS Seawolf;SS-197|Seawolf
Q2124472;Sinking of the Vincenzo Gioberti;1943;39;ship;Oriani-class destroyer, sunk in 1943;Italian destroyer Vincenzo Gioberti;Vincenzo Gioberti
Q907712;Loss of the Bremen cog;1380;38;ship;Wreck of a cog in the German Maritime Museum in Bremerhaven, lost in 1380;;Bremen cog
Q3482461;Sinking of HMCS Karluk;1914;38;ship;ship crushed and, sunk in 1914;HMCS Karluk;Karluk
Q689766;Sinking of HMS Bulwark;1914;38;ship ww1;London-class pre-dreadnought battleship, sunk in 1914;HMS Bulwark;Bulwark
Q5634891;Wreck of HMS Wager;1741;38;ship;East Indiaman, wrecked in 1741;HMS Wager;Wager
Q3589083;Wreck of the Mahdia shipwreck;-80;38;ship;archaeological site in Tunisia, wrecked in 80 BC;;Mahdia shipwreck
Q1812739;Wreck of the Nanhai One;1183;38;ship;Sunken Chinese merchant ship, wrecked in 1183;;Nanhai One|Nanhai Ⅰ shipwreck
Q38548;Sinking of SS Vestris;1928;38;ship;ocean liner, sunk in 1928;SS Vestris;Vestris
Q499961;Sinking of the San Diego;1600;38;ship;warship, sunk in 1600;;San Diego
Q20642189;Sinking of the São José Paquete Africa;1794;38;ship;Portuguese slave ship, sunk in 1794;;São José Paquete Africa
Q6826468;Sinking of the Taiping;1949;38;;Chinese steamer, sunk in 1949;SS Taiping;Taiping|VSIS Taiping
Q3589078;Wreck of the Belitung shipwreck;830;35;ship;Archaeological wreck of an Arabian dhow, wrecked in 830;;Belitung shipwreck|Batu Hitam shipwreck|Tang shipwreck
Q1024438;Scuttling of CSS Arkansas;1862;35;ship;Arkansas-class ironclad, scuttled in 1862;CSS Arkansas|ironclad ram Arkansas;Arkansas|C. S. Gunboat Arkansas|C. S. Ram Arkansas|C. S. S. Arkansas
Q20819337;Sinking of the Gribshunden;1495;35;ship;Danish warship, sunk in 1495;;Gribshunden|Griffen|Gripshunden
Q1561325;Sinking of HMS Otranto;1918;35;ship;armed merchant cruiser, sunk in 1918;HMS Otranto;Otranto
Q744558;Wreck of HMS Sirius;1790;35;ship;ship, wrecked in 1790;HMS Sirius|HMS Berwick;Berwick|Sirius
Q1281924;Wreck of HMY Iolaire;1919;35;;steam yacht, wrecked in 1919;HMY Iolaire;Iolanthe|Mione|Amalthæa|Iolaire
Q1206243;Wreck of SS Deutschland;1875;35;ship;iron passenger steamship of the Norddeutscher Lloyd line, wrecked in 1875;SS Deutschland;Deutschland
Q1267027;Loss of SS Noronic;1949;35;;passenger ship, lost in 1949;SS Noronic;Noronic
Q2016430;Scuttling of SS Ohio;1946;35;ship;oil tanker, scuttled in 1946;SS Ohio;Ohio
Q940184;Wreck of SS Valencia;1906;35;ship;ship, wrecked in 1906;SS Valencia;Valencia
Q54887;Wreck of the Vrouw Maria;1771;35;ship;merchant ship, wrecked in 1771;;Vrouw Maria
Q2708929;Sinking of the Ann Alexander;1851;33;ship;Whaling ship, sunk in 1851;;Ann Alexander
Q458692;Sinking of HMHS Llandovery Castle;1918;33;ship;Canadian hospital ship, sunk in 1918;HMHS Llandovery Castle;Llandovery Castle
Q5631925;Wreck of HMS Colossus;1798;33;ship;Courageux-class third-rate ship of the line, wrecked in 1798;HMS Colossus;Colossus
Q910287;Sinking of HMS Natal;1915;33;ship ww1;Warrior-class armoured cruiser, sunk in 1915;HMS Natal;Natal
Q1721414;Wreck of the Royal Charter;1859;33;ship;steam clipper, wrecked in 1859;;Royal Charter
Q489407;Sinking of SS Ancona;1915;33;ship ww1;Italian steamship, sunk in 1915;SS Ancona;Ancona
Q2110397;Wreck of SS Princess Sophia;1918;33;ship;Canadian steel-built passenger liner, wrecked in 1918;SS Princess Sophia;Princess Sophia|Titanic of the Pacific
Q3953532;Wreck of the Sea Venture;1609;33;ship;17th-century English sailing ship, wrecked in 1609;;Sea Venture
Q450942;Wreck of the Tek Sing;1822;33;ship;ship, wrecked in 1822;;Tek Sing
Q195720;Sinking of the Awa Maru;1945;31;ship;ship, sunk in 1945;Awa Maru|MV Awa Maru
Q891716;Wreck of the Bom Jesus;1533;31;ship;Portuguese ship, wrecked in 1533;;Bom Jesus
Q2841788;Sinking of CSS Albemarle;1864;31;ship;ship, sunk in 1864;CSS Albemarle;Albemarle
Q23067862;Wreck of the Esmeralda;1503;31;ship;carrack of the Portuguese Navy, wrecked in 1503;;Esmeralda
Q3024668;Wreck of HMS Association;1707;31;ship;second-rate ship of the line, wrecked in 1707;HMS Association;Association
Q1683808;Sinking of HMT Rohna;1943;31;;cargo liner converted to troopship, sunk in 1943;HMT Rohna;Rohna
;Sinking of the Haakon Jarl;1924;31;ship;ship, sunk in 1924;;Haakon Jarl
;Wreck of the Hollandia;1743;31;ship;ship, wrecked in 1743;;Hollandia
Q126011289;Wreck of L'Astrolabe;1788;31;ship;ship, wrecked in 1788;French ship Astrolabe;L'Astrolabe
Q353223;Wreck of La Belle;1686;31;ship;ship, wrecked in 1686;;La Belle
Q20870383;Wreck of La Juliana;1588;31;ship;ship, wrecked in 1588;;La Juliana
Q3237833;Loss of the Liberté;1911;31;ship;ship, lost in 1911;French battleship Liberté;Liberté
Q4391342;Sinking of the Lisbon Maru;1942;31;;ship, sunk in 1942;Lisbon Maru
Q10337630;Wreck of the Nossa Senhora dos Mártires;1606;31;ship;ship, wrecked in 1606;;Nossa Senhora dos Mártires
Q1118129;Wreck of the Peter Iredale;1906;31;ship;sailing ship, wrecked in 1906;;Peter Iredale
Q2124430;Sinking of RMS Leinster;1918;31;ship;torpedoed mailboat, sunk in 1918;RMS Leinster;Leinster
Q1710075;Sinking of RMS Niagara;1940;31;ship;ship, sunk in 1940;RMS Niagara;Niagara
Q1312742;Wreck of RMS Quetta;1890;31;ship;ship, wrecked in 1890;RMS Quetta;Quetta
Q1664018;Wreck of RMS Rhone;1867;31;ship;ship, wrecked in 1867;RMS Rhone;Rhone
Q7277100;Sinking of RMS Tahiti;1930;31;ship;ship, sunk in 1930;RMS Tahiti;Tahiti
Q7393114;Wreck of SS Admella;1859;31;ship;ship, wrecked in 1859;SS Admella;Admella
Q387902;Wreck of SS Afrique;1920;31;ship;ship, wrecked in 1920;SS Afrique;Afrique
Q435813;Sinking of SS City of Benares;1940;31;;ship, sunk in 1940;SS City of Benares;City of Benares
Q7865768;Sinking of SS Dorchester;1943;31;ship;ship, sunk in 1943;SS Dorchester;Dorchester
Q778310;Wreck of SS Drummond Castle;1896;31;ship;ship, wrecked in 1896;SS Drummond Castle;Drummond Castle
Q1325107;Sinking of SS Elbe;1895;31;ship;ship, sunk in 1895;SS Elbe;Elbe
Q1740616;Sinking of SS Khedive Ismail;1944;31;ship;ship, sunk in 1944;SS Khedive Ismail;Khedive Ismail
Q842289;Sinking of SS Kiangya;1948;31;;ship, sunk in 1948;SS Kiangya;Kiangya
Q3460059;Wreck of SS Maheno;1935;31;ship;ocean liner and hospital ship, wrecked in 1935;SS Maheno|SS Maheno Shipwreck;NZHS Maheno|Maheno
Q1920341;Sinking of SS Mendi;1917;31;;ship, sunk in 1917;SS Mendi;Mendi
Q7394076;Loss of SS Mont-Blanc;1917;31;ship;French steam-powered cargoship, lost in 1917;SS Mont-Blanc;Mont-Blanc
Q7394217;Wreck of SS Politician;1941;31;ship;Cargo ship, wrecked in 1941;SS Politician;Politician
Q7394233;Sinking of SS President Coolidge;1942;31;ship;ship, sunk in 1942;SS President Coolidge;President Coolidge
Q1544903;Sinking of SS Princess Alice;1878;31;;ship, sunk in 1878;SS Princess Alice;Princess Alice
Q7394255;Sinking of SS Principessa Jolanda;1907;31;ship;ship, sunk in 1907;SS Principessa Jolanda;Principessa Jolanda
Q185966;Sinking of SS Principessa Mafalda;1927;31;;ship, sunk in 1927;SS Principessa Mafalda;Principessa Mafalda
Q7394285;Wreck of SS Richard Montgomery;1944;31;ship;WWII American liberty ship, wrecked in 1944;SS Richard Montgomery;Richard Montgomery
Q654430;Sinking of SS Sirio;1906;31;ship;ship, sunk in 1906;SS Sirio;Sirio
Q1424843;Sinking of SS Ville du Havre;1873;31;ship;ship, sunk in 1873;SS Ville du Havre;Ville du Havre
Q7848438;Wreck of the Tryall;1622;31;ship;ship, wrecked in 1622;;Tryall
Q1117817;Sinking of the Tsushima Maru;1944;31;;ship, sunk in 1944;Tsushima Maru
;Wreck of the Two Brothers;1823;31;ship;ship, wrecked in 1823;;Two Brothers
Q1572254;Sinking of USS Bonhomme Richard;1779;31;ship;ship, sunk in 1779;USS Bonhomme Richard;Bonhomme Richard
Q7868514;Loss of USS Conestoga;1921;31;ship;ocean-going tug in the United States Navy, lost in 1921;USS Conestoga;Conestoga;U.S.–South Korea Status of Forces Agreement
Q5857167;Loss of USS Congress;1862;31;ship;ship, lost in 1862;USS Congress;Congress
Q1258329;Sinking of USS Cumberland;1862;31;ship;ship, sunk in 1862;USS Cumberland;Cumberland
Q2472277;Loss of USS Intrepid;1804;31;ship;ship, lost in 1804;USS Intrepid;Intrepid
Q1723857;Sinking of USS Jacob Jones;1917;31;ship;ship, sunk in 1917;USS Jacob Jones;Jacob Jones
Q1325761;Sinking of USS Somers;1846;31;ship;ship, sunk in 1846;USS Somers;Somers
Q11667764;Sinking of USS Tecumseh;1864;31;ship;ship, sunk in 1864;USS Tecumseh;Tecumseh
Q7874888;Wreck of USS Truxtun;1942;31;ship;ship, wrecked in 1942;USS Truxtun;Truxtun
Q2539657;Wreck of the Vergulde Draeck;1656;31;ship;ship, wrecked in 1656;;Vergulde Draeck|Gilt Dragon
Q197800;Sinking of the Zhiyuan;1894;31;ship;ship, sunk in 1894;Chinese cruiser Zhiyuan;Zhiyuan
Q718158;Sinking of the Zhongshan;1938;31;ship;ship, sunk in 1938;;Zhongshan|Chinese gunboat Zhongshan
Q1565155;Wreck of HMS Orpheus;1863;27;ship;Jason-class corvette, wrecked in 1863;HMS Orpheus;Orpheus
Q4040237;Wreck of HMS Somerset;1778;27;ship;third-rate ship of the line, wrecked in 1778;HMS Somerset;Somerset
Q6664871;Wreck of the Loch Ard;1878;27;ship;British clipper ship, wrecked in 1878;;Loch Ard
Q4227005;Wreck of the Ma'agan Michael ship;-400;27;ship;Well-preserved 5th-century BCE boat, wrecked in 400 BC;Ma'agan Michael ship
Q953830;Sinking of PS Lady Elgin;1860;27;ship;ship, sunk in 1860;PS Lady Elgin;Lady Elgin
Q1094169;Sinking of SS City of Rio de Janeiro;1901;27;ship;American passenger ship, sunk in 1901;SS City of Rio de Janeiro;City of Rio de Janeiro
Q1299160;Sinking of SS Egypt;1922;27;ship;ship, sunk in 1922;SS Egypt;Egypt
Q1803745;Wreck of SS Mohegan;1898;27;ship;steamer, wrecked in 1898;SS Mohegan;Mohegan
Q1281981;Sinking of SS Persia;1915;27;ship;ship, sunk in 1915;SS Persia;Persia
Q2461721;Sinking of SS Tuscania;1918;27;ship;ship, sunk in 1918;SS Tuscania;Tuscania
Q26165;Wreck of the Zeewijk;1727;27;ship;ship, wrecked in 1727;;Zeewijk|Zeewyk
Q5703755;Scuttling of the Argonauta;1805;24;ship;ship, scuttled in 1805;Spanish ship Argonauta;Argonauta;Arequito Revolt
Q2311446;Loss of HMS Fury;1825;24;ship;Hecla-class bomb vessel, lost in 1825;HMS Fury;Fury
Q608339;Wreck of HMS Hussar;1780;24;ship;Mermaid-class sixth-rate frigate, wrecked in 1780;HMS Hussar;Hussar
Q7269905;Sinking of the Quedagh Merchant;1698;24;ship;Indian merchant ship captured by William Kidd, sunk in 1698;;Quedagh Merchant
Q7866869;Loss of USRC Harriet Lane;1884;24;ship;Union and Confederate steamship, lost in 1884;USRC Harriet Lane|CSS Harriet Lane|SS Elliot Ritchie|SS Lavinia|USS Harriet Lane;Lavinia|Harriet Lane|Elliot Ritchie;U.S.–Japan Status of Forces Agreement
Q4959197;Sinking of the Breadalbane;1853;19;ship;ship, sunk in 1853;;Breadalbane
Q1136223;Loss of the Cospatrick;1874;19;ship;Blackwall frigate, lost in 1874;;Cospatrick
Q1277201;Wreck of the Earl of Abergavenny;1805;19;ship;British East India Company ship, wrecked in 1805;;Earl of Abergavenny;EU–Armenia Partnership and Cooperation Agreement
Q5632344;Sinking of HMS Eurydice;1878;19;ship;corvette, sunk in 1878;HMS Eurydice;Eurydice
Q5633119;Sinking of HMS Li Wo;1942;19;ship ww2;patrol vessel, sunk in 1942;HMS Li Wo|SS Li Wo;Li Wo
Q56407675;Sinking of MS Moldanger;1942;19;ship;cargo ship, sunk in 1942;MS Moldanger;Moldanger;Lyons–Seward Treaty of 1862
Q50962189;Sinking of SS Choctaw;1915;19;ship;semi-whaleback steamship ship, sunk in 1915;SS Choctaw;Choctaw;Russo-Japanese Provisional Treaty of Karafuto Island (1867)
Q2045490;Sinking of SS Pacific;1875;19;ship;ocean liner, sunk in 1875;SS Pacific;Pacific
Q2235701;Wreck of SS Schiller;1875;19;ship;German ocean liner, wrecked in 1875;SS Schiller;Schiller
Q2332549;Wreck of the Star of Bengal;1908;19;ship;British barque, wrecked in 1908;;Star of Bengal
Q7394568;Sinking of the Xantho;1872;19;ship;ship, sunk in 1872;SS Xantho|PS Xantho;Xantho;Wonsan Landing Operation
Q17802946;Sinking of SS Admiral Sampson;1914;12;ship;American-flagged cargo and passenger steamship, sunk in 1914;SS Admiral Sampson;Admiral Sampson
`.trim().split('\n').map((line) => {
  const [item, name, year, fame, tags, desc, names = '', shorts = '', was = ''] = line.split(';');
  return { item, name, year: Number(year), fame: Number(fame), tags: `${/\bship\b/.test(tags) ? 'shipwreck-' : 'shipwreck'} ${tags}`.trim(), desc, names, shorts, was };
});

// What the atlas gave as these wrecks' year was when the ship was built.
export const LOST_IN = { 'Haakon Jarl': 1924, "'t Vliegend Hert": 1735 };
