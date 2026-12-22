// Hand-curated physical features. Each row either adds a feature that the
// Natural Earth data lacks, or (when a feature of the same type and name
// exists) adds aliases and overrides its fame.
// Columns: type | name | aliases (;) | ISO country codes (space) | fame 1-100 | elevation m | flags (v = volcano)
const TABLE = `
mountain|Mount Everest|Everest;Sagarmatha;Chomolungma;Qomolangma|NP CN|100|8849|
mountain|K2|Mount Godwin-Austen;Chhogori|PK CN|80|8611|
mountain|Kangchenjunga|Kanchenjunga;Kangchendzonga|NP IN|40|8586|
mountain|Lhotse||NP CN|28|8516|
mountain|Makalu||NP CN|22|8485|
mountain|Cho Oyu||NP CN|20|8188|
mountain|Dhaulagiri|Dhaulagiri I|NP|18|8167|
mountain|Manaslu||NP|18|8163|
mountain|Nanga Parbat||PK|28|8126|
mountain|Annapurna|Annapurna I|NP|50|8091|
mountain|Gasherbrum I|Hidden Peak;Gasherbrum 1|PK CN|10|8080|
mountain|Broad Peak||PK CN|12|8051|
mountain|Gasherbrum II|Gasherbrum 2|PK CN|8|8035|
mountain|Shishapangma|Xixabangma;Shishasbangma|CN|8|8027|
mountain|Mount Kilimanjaro|Kilimanjaro;Kili;Kibo|TZ|90|5895|v
mountain|Denali|Mount McKinley;McKinley|US|70|6190|
mountain|Aconcagua||AR|60|6961|
mountain|Mount Elbrus|Elbrus|RU|50|5642|v
mountain|Vinson Massif|Mount Vinson;Vinson|AQ|20|4892|
mountain|Mount Kosciuszko|Kosciuszko;Kosciusko|AU|45|2228|
mountain|Puncak Jaya|Carstensz Pyramid;Carstensz|ID|15|4884|
mountain|Mont Blanc|Monte Bianco|FR IT|85|4806|
mountain|Matterhorn|Monte Cervino;Cervin|CH IT|85|4478|
mountain|Eiger||CH|50|3967|
mountain|Jungfrau||CH|40|4158|
mountain|Zugspitze||DE AT|40|2962|
mountain|Grossglockner|Großglockner|AT|25|3798|
mountain|Triglav||SI|20|2864|
mountain|Mount Olympus|Olympus;Olympos|GR|70|2918|
mountain|Mount Athos|Athos|GR|25|2033|
mountain|Mount Etna|Etna|IT|70|3357|v
mountain|Mount Vesuvius|Vesuvius;Vesuvio|IT|75|1281|v
mountain|Stromboli||IT|35|924|v
mountain|Campi Flegrei|Phlegraean Fields|IT|12|458|v
mountain|Ben Nevis||GB|60|1345|
mountain|Snowdon|Yr Wyddfa|GB|50|1085|
mountain|Scafell Pike||GB|30|978|
mountain|Mont Ventoux|Ventoux|FR|25|1909|
mountain|Mount Teide|Teide;Pico del Teide|ES|40|3715|v
mountain|Eyjafjallajökull||IS|40|1651|v
mountain|Hekla||IS|25|1491|v
mountain|Mount Fuji|Fuji;Fujiyama;Fuji-san|JP|95|3776|v
mountain|Sakurajima||JP|20|1117|v
mountain|Mount Aso|Aso|JP|12|1592|v
mountain|Mount Unzen|Unzen|JP|8|1483|v
mountain|Mount Rainier|Rainier;Tahoma|US|60|4392|v
mountain|Mount St. Helens|Saint Helens|US|70|2549|v
mountain|Mount Hood|Hood|US|45|3429|v
mountain|Mount Shasta|Shasta|US|40|4322|v
mountain|Mount Baker|Baker|US|25|3286|v
mountain|Mount Adams||US|15|3743|v
mountain|Lassen Peak|Mount Lassen|US|20|3189|v
mountain|Mount Whitney|Whitney|US|45|4421|
mountain|Pikes Peak||US|55|4302|
mountain|Mount Elbert|Elbert|US|25|4401|
mountain|Longs Peak||US|20|4346|
mountain|Grand Teton||US|35|4199|
mountain|Half Dome||US|45|2694|
mountain|El Capitan||US|45|2307|
mountain|Mount Washington||US|35|1917|
mountain|Mount Mitchell||US|15|2037|
mountain|Clingmans Dome||US|12|2025|
mountain|Mount Katahdin|Katahdin|US|15|1606|
mountain|Mount Marcy||US|10|1629|
mountain|Mount Rushmore|Rushmore|US|70|1745|
mountain|Stone Mountain||US|25|513|
mountain|Camelback Mountain||US|15|825|
mountain|Mount Diablo||US|15|1173|
mountain|Mauna Kea||US|45|4207|v
mountain|Mauna Loa||US|45|4169|v
mountain|Kīlauea|Kilauea|US|45|1247|v
mountain|Mount Katmai|Katmai|US|10|2047|v
mountain|Mount Redoubt|Redoubt|US|8|3108|v
mountain|Mount Logan||CA|25|5959|
mountain|Mount Robson||CA|15|3954|
mountain|Popocatépetl|Popocatepetl;Popo|MX|40|5426|v
mountain|Iztaccíhuatl|Iztaccihuatl|MX|20|5230|v
mountain|Pico de Orizaba|Citlaltépetl;Orizaba|MX|25|5636|v
mountain|Parícutin|Paricutin|MX|15|3170|v
mountain|Volcán de Fuego|Fuego|GT|15|3763|v
mountain|Pacaya||GT|10|2552|v
mountain|Arenal|Arenal Volcano|CR|25|1670|v
mountain|Masaya|Masaya Volcano|NI|10|635|v
mountain|Soufrière Hills|Soufriere Hills|MS|10|1050|v
mountain|Mount Pelée|Pelee;Montagne Pelée|MQ|20|1397|v
mountain|Pico Duarte||DO|10|3098|
mountain|Cotopaxi||EC|35|5897|v
mountain|Chimborazo||EC|35|6263|v
mountain|Huascarán|Huascaran|PE|20|6768|
mountain|Illimani||BO|12|6438|
mountain|Ojos del Salado||AR CL|15|6893|v
mountain|Villarrica||CL|15|2847|v
mountain|Osorno|Osorno Volcano|CL|12|2652|v
mountain|Fitz Roy|Cerro Chaltén;Cerro Fitz Roy|AR CL|25|3405|
mountain|Cerro Torre||AR CL|15|3128|
mountain|Mount Roraima|Roraima|VE BR GY|25|2810|
mountain|Sugarloaf Mountain|Pão de Açúcar;Sugarloaf|BR|45|396|
mountain|Corcovado||BR|35|710|
mountain|Table Mountain||ZA|60|1086|
mountain|Mount Kenya||KE|45|5199|v
mountain|Mount Meru||TZ|12|4562|v
mountain|Ol Doinyo Lengai||TZ|8|2962|v
mountain|Mount Stanley||CD UG|10|5109|
mountain|Ras Dashen|Ras Dejen|ET|10|4550|
mountain|Toubkal|Jbel Toubkal|MA|20|4167|
mountain|Mount Cameroon||CM|15|4040|v
mountain|Mount Nyiragongo|Nyiragongo|CD|20|3470|v
mountain|Mount Ararat|Ararat;Ağrı Dağı|TR|50|5137|v
mountain|Mount Sinai|Jabal Musa|EG|50|2285|
mountain|Mount Hermon|Hermon|SY LB IL|20|2814|
mountain|Mount Damavand|Damavand|IR|20|5610|v
mountain|Mount Kailash|Kailash|CN|30|6638|
mountain|Nanda Devi||IN|15|7816|
mountain|Mount Kinabalu|Kinabalu|MY|30|4095|
mountain|Mount Pinatubo|Pinatubo|PH|35|1486|v
mountain|Mayon|Mayon Volcano|PH|20|2462|v
mountain|Taal|Taal Volcano|PH|20|311|v
mountain|Krakatoa|Krakatau|ID|45|813|v
mountain|Mount Tambora|Tambora|ID|25|2850|v
mountain|Mount Merapi|Merapi|ID|25|2910|v
mountain|Mount Agung|Agung|ID|25|3031|v
mountain|Mount Bromo|Bromo|ID|25|2329|v
mountain|Mount Rinjani|Rinjani|ID|15|3726|v
mountain|Mount Semeru|Semeru|ID|10|3676|v
mountain|Mount Sinabung|Sinabung|ID|8|2460|v
mountain|Mount Kelud|Kelud|ID|6|1731|v
mountain|Uluru|Ayers Rock|AU|70|863|
mountain|Aoraki|Mount Cook;Aoraki Mount Cook|NZ|45|3724|
mountain|Mount Taranaki|Taranaki;Mount Egmont|NZ|20|2518|v
mountain|Mount Ruapehu|Ruapehu|NZ|20|2797|v
mountain|Mount Tongariro|Tongariro|NZ|15|1978|v
mountain|Whakaari|White Island|NZ|10|321|v
mountain|Mount Yasur|Yasur|VU|10|361|v
mountain|Hunga Tonga|Hunga Tonga-Hunga Haʻapai|TO|12|114|v
mountain|Mount Erebus|Erebus|AQ|25|3794|v
range|Himalayas|Himalaya;Himalayan Mountains|NP IN CN BT PK|95||
range|Alps|Alpine Mountains;The Alps|FR CH IT AT DE SI LI MC|95||
range|Rocky Mountains|Rockies;The Rockies|US CA|90||
range|Andes|Andes Mountains;The Andes|AR CL PE BO EC CO VE|85||
range|Appalachian Mountains|Appalachians|US CA|70||
range|Ural Mountains|Urals|RU KZ|50||
range|Pyrenees|Pyrénées|FR ES AD|50||
range|Atlas Mountains|Atlas|MA DZ TN|40||
range|Carpathian Mountains|Carpathians|RO UA SK PL CZ HU RS|40||
range|Sierra Nevada||US ES|45||
range|Cascade Range|Cascades;Cascade Mountains|US CA|40||
range|Alaska Range||US|20||
range|Brooks Range||US|15||
range|Hindu Kush||AF PK|35||
range|Karakoram|Karakorum|PK IN CN|30||
range|Caucasus Mountains|Caucasus|RU GE AZ AM|35||
range|Apennines|Apennine Mountains|IT|30||
range|Dolomites|Dolomiti|IT|40||
range|Balkan Mountains||BG RS|20||
range|Dinaric Alps|Dinarides|HR BA ME AL SI RS|15||
range|Scandinavian Mountains|Scandes;Kjølen|NO SE FI|15||
range|Great Dividing Range||AU|30||
range|Southern Alps||NZ|25||
range|Drakensberg||ZA LS|25||
range|Tian Shan|Tien Shan|CN KG KZ UZ|20||
range|Altai Mountains|Altai|RU CN MN KZ|20||
range|Pamir Mountains|Pamirs;Pamir|TJ AF CN KG|20||
range|Zagros Mountains|Zagros|IR IQ|20||
range|Taurus Mountains|Taurus|TR|15||
range|Sierra Madre Occidental||MX|20||
range|Sierra Madre Oriental||MX|20||
range|Blue Ridge Mountains|Blue Ridge|US|40||
range|Great Smoky Mountains|Smokies;Smoky Mountains|US|45||
range|Adirondack Mountains|Adirondacks|US|35||
range|White Mountains||US|25||
range|Green Mountains||US|20||
range|Catskill Mountains|Catskills|US|30||
range|Ozark Mountains|Ozarks;Ozark Plateau|US|30||
range|Black Hills||US|35||
range|Bighorn Mountains||US|15||
range|Wasatch Range|Wasatch|US|15||
range|Teton Range|Tetons|US|30||
range|San Gabriel Mountains||US|15||
range|Santa Monica Mountains||US|15||
range|Ouachita Mountains|Ouachitas|US|10||
range|Berkshires|Berkshire Mountains|US|15||
range|Pocono Mountains|Poconos|US|25||
range|Olympic Mountains||US|15||
range|Coast Mountains||CA US|10||
range|Transantarctic Mountains||AQ|10||
range|Vosges||FR|15||
range|Jura Mountains|Jura|FR CH|20||
range|Black Forest|Schwarzwald|DE|30||
range|Harz||DE|15||
range|Ore Mountains|Erzgebirge|DE CZ|10||
range|Tatra Mountains|Tatras|PL SK|25||
range|Sudetes||CZ PL DE|10||
range|Cairngorms|Cairngorm Mountains|GB|20||
range|Grampian Mountains|Grampians|GB|20||
range|Pennines||GB|20||
range|Massif Central||FR|20||
range|Cantabrian Mountains||ES|10||
range|Picos de Europa||ES|15||
range|Rila||BG|8||
range|Pindus||GR AL|10||
range|Kunlun Mountains|Kunlun|CN|15||
range|Annamite Range|Annamites|VN LA|8||
range|Western Ghats||IN|20||
range|Eastern Ghats||IN|15||
range|Aravalli Range|Aravallis|IN|10||
range|Ahaggar Mountains|Hoggar|DZ|12||
range|Tibesti Mountains|Tibesti|TD LY|12||
range|Rwenzori Mountains|Ruwenzori;Mountains of the Moon|UG CD|15||
range|Virunga Mountains|Virunga|RW UG CD|15||
range|Cordillera Blanca||PE|15||
range|MacDonnell Ranges||AU|10||
range|Flinders Ranges||AU|12||
range|Blue Mountains||AU US|25||
range|Snowy Mountains||AU|15||
desert|Sahara|Sahara Desert|DZ LY EG MA ML MR NE TD SD TN EH|100||
desert|Gobi|Gobi Desert|MN CN|85||
desert|Kalahari|Kalahari Desert|BW NA ZA|70||
desert|Atacama|Atacama Desert|CL|70||
desert|Mojave Desert|Mojave|US|70||
desert|Sonoran Desert|Sonoran|US MX|50||
desert|Namib|Namib Desert|NA AO|45||
desert|Thar Desert|Thar;Great Indian Desert|IN PK|40||
desert|Arabian Desert|Arabian|SA YE OM AE JO IQ KW QA|50||
desert|Rub' al Khali|Empty Quarter|SA OM AE YE|30||
desert|Great Victoria Desert|Great Victoria|AU|30||
desert|Taklamakan Desert|Taklamakan;Taklimakan|CN|30||
desert|Chihuahuan Desert|Chihuahuan|MX US|35||
desert|Patagonian Desert|Patagonian Steppe|AR|35||
desert|Great Basin Desert|Great Basin|US|30||
desert|Painted Desert||US|25||
desert|Black Rock Desert||US|25||
desert|Colorado Desert||US|15||
desert|Great Salt Lake Desert||US|10||
desert|Red Desert||US|8||
desert|Owyhee Desert||US|8||
desert|Karakum Desert|Karakum;Garagum|TM|25||
desert|Kyzylkum Desert|Kyzylkum;Kyzyl Kum|UZ KZ|20||
desert|Simpson Desert||AU|20||
desert|Gibson Desert||AU|12||
desert|Great Sandy Desert||AU|18||
desert|Tanami Desert||AU|10||
desert|Strzelecki Desert||AU|8||
desert|Negev|Negev Desert|IL|30||
range|Golan Heights|Golan;Golan Plateau;Ramat HaGolan|IL SY|40||
desert|Syrian Desert||SY JO IQ SA|20||
desert|Danakil Desert|Danakil|ET ER DJ|20||
desert|Libyan Desert||LY EG SD|25||
desert|Nubian Desert||SD|25||
desert|Western Desert||EG|15||
desert|Eastern Desert||EG|8||
desert|Karoo||ZA|15||
desert|Dasht-e Kavir|Great Salt Desert|IR|12||
desert|Dasht-e Lut|Lut Desert|IR|15||
desert|Tabernas Desert||ES|10||
desert|Sechura Desert||PE|10||
desert|Antarctic Desert|Antarctic Polar Desert|AQ|30||
waterfall|Niagara Falls|Niagara|US CA|100||
waterfall|Victoria Falls|Mosi-oa-Tunya|ZM ZW|90||
waterfall|Angel Falls|Salto Ángel;Kerepakupai Merú|VE|75||
waterfall|Iguazu Falls|Iguaçu Falls;Iguassu Falls;Iguazú|AR BR|75||
waterfall|Horseshoe Falls||CA US|30||
waterfall|Yosemite Falls||US|40||
waterfall|Multnomah Falls||US|25||
waterfall|Havasu Falls||US|20||
waterfall|Bridalveil Fall|Bridalveil Falls|US|15||
waterfall|Shoshone Falls||US|12||
waterfall|Snoqualmie Falls||US|15||
waterfall|Burney Falls||US|10||
waterfall|Gullfoss||IS|30||
waterfall|Skógafoss|Skogafoss|IS|20||
waterfall|Seljalandsfoss||IS|18||
waterfall|Dettifoss||IS|15||
waterfall|Rhine Falls|Rheinfall|CH|25||
waterfall|Krimml Falls|Krimmler Wasserfälle|AT|10||
waterfall|Vøringsfossen|Voringsfossen|NO|8||
waterfall|Seven Sisters|De syv søstrene|NO|10||
waterfall|Kaieteur Falls||GY|15||
waterfall|Tugela Falls||ZA|12||
waterfall|Murchison Falls||UG|12||
waterfall|Blue Nile Falls|Tis Abay|ET|10||
waterfall|Sutherland Falls||NZ|10||
waterfall|Dudhsagar Falls||IN|10||
waterfall|Jog Falls||IN|8||
waterfall|Huangguoshu Waterfall|Huangguoshu|CN|8||
waterfall|Ban Gioc Falls|Ban Gioc;Detian Falls|VN CN|8||
waterfall|Kuang Si Falls||LA|10||
waterfall|Gocta Falls|Gocta|PE|8||
waterfall|Wallaman Falls||AU|6||
waterfall|Plitvice Falls|Veliki slap|HR|10||
island|Capri||IT|45||
island|Ischia||IT|20||
island|Elba||IT|30||
island|Lampedusa||IT|20||
island|Santorini|Thira;Thera|GR|65||
island|Mykonos||GR|55||
island|Corfu|Kerkyra|GR|40||
island|Zakynthos|Zante|GR|30||
island|Kefalonia|Cephalonia|GR|25||
island|Naxos||GR|20||
island|Paros||GR|20||
island|Kos||GR|25||
island|Lesbos|Lesvos|GR|25||
island|Gozo||MT|20||
island|Hvar||HR|25||
island|Brač|Brac|HR|15||
island|Krk||HR|15||
island|Isle of Skye|Skye|GB|45||
island|Isle of Man|Mann|IM|50||
island|Isle of Wight|Wight|GB|40||
island|Anglesey|Ynys Môn|GB|25||
island|Jersey||JE|40||
island|Guernsey||GG|30||
island|Shetland|Shetland Islands|GB|35||
island|Orkney|Orkney Islands|GB|30||
island|Lewis and Harris|Isle of Lewis;Harris|GB|15||
island|Gotland||SE|20||
island|Bornholm||DK|20||
island|Sylt||DE|20||
island|Rügen|Rugen|DE|15||
island|Madeira||PT|40||
island|Gran Canaria||ES|35||
island|Tenerife||ES|50||
island|Lanzarote||ES|35||
island|Fuerteventura||ES|30||
island|Mallorca|Majorca|ES|60||
island|Menorca|Minorca|ES|35||
island|Ibiza|Eivissa|ES|60||
island|Formentera||ES|20||
island|Manhattan||US|75||
island|Staten Island||US|40||
island|Long Island||US|60||
island|Martha's Vineyard||US|35||
island|Nantucket||US|35||
island|Key West||US|40||
island|Alcatraz|Alcatraz Island|US|45||
island|Ellis Island||US|35||
island|Mackinac Island|Mackinac|US|20||
island|Santa Catalina Island|Catalina Island;Catalina|US|25||
island|Kodiak Island|Kodiak|US|20||
island|Oahu|Oʻahu|US|60||
island|Maui||US|65||
island|Kauai|Kauaʻi|US|45||
island|Molokai|Molokaʻi|US|20||
island|Lanai|Lānaʻi|US|15||
island|Big Island|Hawaii Island;Island of Hawaii|US|45||
island|Prince Edward Island|PEI|CA|35||
island|Cape Breton Island|Cape Breton|CA|20||
island|Vancouver Island||CA|35||
island|Baffin Island||CA|30||
island|Newfoundland||CA|40||
island|Bora Bora||PF|45||
island|Tahiti||PF|50||
island|Moorea|Moʻorea|PF|20||
island|Easter Island|Rapa Nui|CL|55||
island|Tierra del Fuego||AR CL|35||
island|Chiloé|Chiloe|CL|12||
island|Galápagos Islands|Galapagos;Galápagos|EC|55||
island|Bermuda||BM|50||
island|Aruba||AW|45||
island|Curaçao|Curacao|CW|35||
island|Bonaire||BQ|20||
island|Puerto Rico||PR|55||
island|Martinique||MQ|25||
island|Guadeloupe||GP|20||
island|Cozumel||MX|30||
island|Roatán|Roatan|HN|15||
island|Isla Margarita|Margarita Island|VE|15||
island|Bali||ID|80||
island|Lombok||ID|25||
island|Komodo||ID|25||
island|Java||ID|50||
island|Sumatra||ID|45||
island|Borneo||ID MY BN|55||
island|Sulawesi|Celebes|ID|25||
island|New Guinea||PG ID|40||
island|Phuket||TH|45||
island|Koh Samui|Ko Samui;Samui|TH|30||
island|Phi Phi Islands|Ko Phi Phi;Phi Phi|TH|25||
island|Langkawi||MY|20||
island|Penang||MY|20||
island|Boracay||PH|20||
island|Palawan||PH|25||
island|Luzon||PH|30||
island|Mindanao||PH|25||
island|Cebu||PH|20||
island|Jeju|Jeju Island;Cheju|KR|25||
island|Okinawa||JP|35||
island|Honshu||JP|40||
island|Hokkaido||JP|40||
island|Kyushu||JP|25||
island|Shikoku||JP|15||
island|Hong Kong Island||HK|25||
island|Lantau|Lantau Island|HK|10||
island|Hainan||CN|20||
island|Zanzibar|Unguja|TZ|45||
island|Réunion|Reunion|RE|20||
island|Mahé|Mahe|SC|15||
island|Socotra||YE|15||
island|Robben Island||ZA|20||
island|Fraser Island|K'gari|AU|20||
island|Kangaroo Island||AU|15||
island|Rottnest Island|Rottnest|AU|15||
island|Tasmania||AU|55||
island|Lord Howe Island||AU|8||
island|North Island|Te Ika-a-Māui|NZ|30||
island|South Island|Te Waipounamu|NZ|30||
island|Stewart Island|Rakiura|NZ|10||
island|Svalbard|Spitsbergen|SJ|30||
island|Faroe Islands|Faroes|FO|30||
island|Lofoten|Lofoten Islands|NO|20||
island|Azores||PT|35||
island|Sicily|Sicilia|IT|75||
island|Sardinia|Sardegna|IT|60||
island|Corsica|Corse|FR|55||
island|Crete|Kriti|GR|60||
island|Rhodes|Rodos|GR|40||
island|Cyprus||CY|50||
island|Great Britain|Britain|GB|60||
island|Ireland||IE GB|60||
island|Iceland||IS|60||
island|Greenland||GL|75||
island|Madagascar||MG|70||
island|Sri Lanka|Ceylon|LK|45||
island|Cuba||CU|60||
island|Hispaniola||HT DO|35||
island|Jamaica||JM|55||
island|Trinidad||TT|30||
island|Barbados||BB|40||
island|Taiwan|Formosa|TW|45||
ocean|Pacific Ocean|Pacific||100||
ocean|Atlantic Ocean|Atlantic||95||
ocean|Indian Ocean|Indian||75||
ocean|Arctic Ocean|Arctic||65||
ocean|Southern Ocean|Antarctic Ocean;Southern||35||
lake|Lake Victoria|Victoria Nyanza|UG KE TZ|85||
lake|Lake Tanganyika|Tanganyika|TZ CD BI ZM|55||
lake|Lake Malawi|Lake Nyasa;Lake Niassa|MW MZ TZ|50||
lake|Lake Chad||TD CM NE NG|45||
lake|Lake Volta||GH|25||
lake|Lake Nasser||EG SD|35||
lake|Lake Turkana|Lake Rudolf|KE ET|30||
lake|Lake Kivu||RW CD|25||
lake|Lake Albert||UG CD|20||
lake|Lake Edward||UG CD|15||
lake|Lake Baikal|Baikal|RU|70||
lake|Caspian Sea|Caspian|RU KZ TM IR AZ|75||
lake|Aral Sea|Aral|KZ UZ|50||
lake|Dead Sea||IL JO PS|75||
lake|Sea of Galilee|Lake Tiberias;Kinneret;Lake of Gennesaret|IL|50||
lake|Lake Titicaca|Titicaca|PE BO|70||
lake|Lake Nicaragua|Cocibolca|NI|30||
lake|Lake Atitlán|Lake Atitlan|GT|25||
lake|Lake Chapala||MX|20||
lake|Lake Superior||US CA|85||
lake|Lake Michigan||US|80||
lake|Lake Huron||US CA|70||
lake|Lake Erie||US CA|70||
lake|Lake Ontario||US CA|65||
lake|Great Salt Lake||US|55||
lake|Lake Tahoe|Tahoe|US|60||
lake|Crater Lake||US|45||
lake|Lake Mead|Mead|US|45||
lake|Lake Powell||US|40||
lake|Lake Okeechobee|Okeechobee|US|30||
lake|Lake Champlain|Champlain|US CA|35||
lake|Lake Placid||US|25||
lake|Lake of the Ozarks||US|25||
lake|Lake Havasu||US|25||
lake|Lake Pontchartrain||US|25||
lake|Lake Lanier||US|15||
lake|Lake Itasca||US|12||
lake|Mono Lake||US|20||
lake|Salton Sea||US|30||
lake|Lake Minnetonka||US|12||
lake|Lake Winnebago||US|10||
lake|Lake Louise||CA|40||
lake|Lake Winnipeg||CA|35||
lake|Great Bear Lake||CA|30||
lake|Great Slave Lake||CA|30||
lake|Lake Athabasca||CA|15||
lake|Lake Geneva|Lac Léman;Leman;Genfersee|CH FR|55||
lake|Lake Constance|Bodensee|DE CH AT|40||
lake|Lake Lucerne|Vierwaldstättersee|CH|30||
lake|Lake Zurich|Zürichsee|CH|25||
lake|Lake Como|Lago di Como;Lario|IT|50||
lake|Lake Garda|Lago di Garda|IT|40||
lake|Lake Maggiore|Lago Maggiore|IT CH|35||
lake|Lake Bled|Bled|SI|25||
lake|Lake Ohrid|Ohrid|MK AL|25||
lake|Lake Balaton|Balaton|HU|35||
lake|Lake Annecy|Lac d'Annecy|FR|20||
lake|Hallstätter See|Lake Hallstatt;Hallstatt|AT|15||
lake|Königssee|Konigssee|DE|12||
lake|Plitvice Lakes|Plitvice|HR|20||
lake|Loch Ness|Ness|GB|70||
lake|Loch Lomond|Lomond|GB|45||
lake|Windermere|Lake Windermere|GB|30||
lake|Lough Neagh||GB|15||
lake|Lake Ladoga|Ladoga|RU|30||
lake|Lake Onega|Onega|RU|20||
lake|Lake Peipus|Peipsi|EE RU|15||
lake|Lake Saimaa|Saimaa|FI|20||
lake|Lake Vänern|Vanern|SE|25||
lake|Lake Vättern|Vattern|SE|15||
lake|Lake Inari|Inarijärvi|FI|10||
lake|Lake Biwa|Biwa|JP|25||
lake|Lake Toba|Toba|ID|25||
lake|Tonlé Sap|Tonle Sap|KH|20||
lake|Inle Lake||MM|15||
lake|Dal Lake||IN|15||
lake|Pangong Lake|Pangong Tso|IN CN|15||
lake|Issyk-Kul|Issyk Kul;Ysyk-Köl|KG|15||
lake|Lake Van||TR|25||
lake|Lake Urmia||IR|10||
lake|Qinghai Lake||CN|20||
lake|West Lake|Xi Hu|CN|25||
lake|Lake Taupō|Lake Taupo;Taupo|NZ|30||
lake|Lake Wakatipu|Wakatipu|NZ|20||
lake|Lake Eyre|Kati Thanda|AU|25||
lake|Lake Burley Griffin||AU|15||
river|Nile|Nile River;River Nile|EG SD SS UG ET|100||
river|Amazon|Amazon River;Amazonas|BR PE CO|98||
river|Mississippi|Mississippi River|US|95||
river|Thames|River Thames|GB|85||
river|Danube|Donau;Duna;Dunav;Dunărea;Dunaj|DE AT SK HU HR RS RO BG MD UA|80||
river|Seine||FR|75||
river|Rhine|Rhein;Rhin;Rijn|CH DE FR NL LI AT|75||
river|Yangtze|Chang Jiang;Yangzi;Yangtze River|CN|75||
river|Ganges|Ganga|IN BD|70||
river|Colorado|Colorado River|US MX|65||
river|Volga||RU|60||
river|Hudson|Hudson River|US|60||
river|Missouri|Missouri River|US|60||
river|Rio Grande|Río Bravo;Rio Bravo del Norte|US MX|60||
river|Congo|Zaire;Congo River|CD CG AO|60||
river|Mekong||CN MM LA TH KH VN|55||
river|Jordan|Jordan River|JO IL PS SY|55||
river|Tigris||TR SY IQ|55||
river|Euphrates||TR SY IQ|55||
river|Yellow River|Huang He;Huanghe|CN|55||
river|Ohio|Ohio River|US|50||
river|Tiber|Tevere|IT|50||
river|Zambezi|Zambesi|ZM AO NA BW ZW MZ|50||
river|Indus||PK IN CN|50||
river|St. Lawrence|Saint-Laurent|CA US|50||
river|Potomac||US|45||
river|Niger||GN ML NE BJ NG|45||
river|Loire||FR|45||
river|Rhône|Rhone;Rotten|CH FR|45||
river|Elbe|Labe|DE CZ|45||
river|Orinoco||VE CO|45||
river|Murray|Murray River|AU|45||
river|Yukon|Yukon River|US CA|45||
river|Columbia|Columbia River|US CA|40||
river|Shannon||IE|40||
river|Po||IT|40||
river|Paraná|Parana|BR PY AR|40||
river|Dnieper|Dnipro;Dnepr|RU BY UA|40||
river|Brahmaputra|Yarlung Tsangpo|CN IN BD|40||
river|Snake|Snake River|US|35||
river|Ebro||ES|35||
river|Tagus|Tajo;Tejo|ES PT|35||
river|Vistula|Wisła|PL|35||
river|Don||RU|35||
river|Mackenzie||CA|35||
river|Severn||GB|35||
river|Liffey||IE|35||
river|Delaware|Delaware River|US|35||
river|Tennessee|Tennessee River|US|35||
river|Arno||IT|30||
river|Avon||GB|30||
river|Clyde||GB|30||
river|Tyne||GB|30||
river|Mersey||GB|30||
river|Douro|Duero|ES PT|30||
river|Oder|Odra|DE PL CZ|30||
river|Neva||RU|30||
river|Ob||RU|30||
river|Lena||RU|30||
river|Yenisey|Yenisei|RU MN|30||
river|Amur|Heilong Jiang|RU CN|30||
river|Darling||AU|30||
river|Fraser|Fraser River|CA|30||
river|Irrawaddy|Ayeyarwady|MM|30||
river|Limpopo||ZA BW ZW MZ|30||
river|Orange|Gariep|ZA NA LS|30||
river|Chicago River||US|30||
river|East River||US|30||
river|Susquehanna||US|30||
river|Arkansas|Arkansas River|US|30||
river|Red River||US VN|30||
river|Sacramento|Sacramento River|US|30||
river|Connecticut|Connecticut River|US|30||
river|Yellowstone|Yellowstone River|US|30||
river|Spree||DE|25||
river|Main||DE|25||
river|Moselle|Mosel|FR DE LU|25||
river|Meuse|Maas|FR BE NL|25||
river|Scheldt|Schelde;Escaut|FR BE NL|20||
river|Trent||GB|25||
river|Charles|Charles River|US|25||
river|Platte||US|25||
river|Senegal||SN ML MR GN|25||
river|Volta||GH BF|25||
river|Ural||RU KZ|25||
river|Neckar||DE|20||
river|Garonne||FR|25||
river|Dordogne||FR|20||
river|Tay||GB|20||
river|Cumberland||US|20||
river|Savannah||US|20||
river|Suwannee||US|20||
river|James|James River|US|20||
river|Allegheny||US|20||
river|Illinois|Illinois River|US|20||
river|Willamette||US|20||
river|Pecos||US|20||
river|Brazos||US|20||
river|Chattahoochee||US|15||
river|Isar||DE|15||
river|Dniester|Nistru|UA MD|20||
river|Daugava|Western Dvina|LV BY RU|15||
river|Pearl River|Zhujiang|CN|20||
river|Salween|Nu|CN MM TH|15||
river|Chao Phraya||TH|20||
river|São Francisco|Sao Francisco|BR|20||
river|Magdalena||CO|15||
river|Uruguay|Uruguay River|UY AR BR|15||
river|Okavango||AO NA BW|20||
sea|Mediterranean Sea|Mediterranean;The Med||90||
sea|Caribbean Sea|Caribbean||85||
sea|Red Sea|||75||
sea|Black Sea|||75||
sea|North Sea|||65||
sea|Baltic Sea|Baltic||60||
sea|South China Sea|||55||
sea|Arabian Sea|||45||
sea|Adriatic Sea|Adriatic||45||
sea|Aegean Sea|Aegean||45||
sea|Sea of Japan|East Sea||40||
sea|Bering Sea|||40||
sea|Coral Sea|||40||
sea|Tasman Sea|Tasman||35||
sea|Irish Sea|||35||
sea|Sargasso Sea|Sargasso||30||
sea|Yellow Sea|||30||
sea|East China Sea|||30||
sea|Barents Sea|||25||
sea|Ionian Sea|||25||
sea|Norwegian Sea|||20||
sea|Tyrrhenian Sea|||20||
sea|Sea of Okhotsk|Okhotsk Sea||20||
sea|Philippine Sea|||20||
sea|Andaman Sea|||20||
sea|Weddell Sea|||15||
sea|Ross Sea|||15||
sea|Celtic Sea|||15||
sea|Labrador Sea|||15||
sea|Beaufort Sea|||15||
sea|Ligurian Sea|||15||
sea|Sea of Marmara|Marmara Sea||15||
sea|Sea of Azov|Azov Sea||15||
sea|Java Sea|||15||
sea|Arafura Sea|||12||
sea|Timor Sea|||12||
sea|Greenland Sea|||12||
sea|White Sea|||12||
sea|Wadden Sea|||12||
sea|Salish Sea|||12||
sea|Kara Sea|||10||
sea|Laptev Sea|||10||
sea|Chukchi Sea|||10||
sea|Sulu Sea|||10||
sea|Celebes Sea|Sulawesi Sea||10||
sea|Alboran Sea|||10||
sea|Balearic Sea|||10||
sea|Bismarck Sea|||8||
sea|Solomon Sea|||8||
sea|Banda Sea|||8||
sea|East Siberian Sea|||8||
sea|Amundsen Sea|||8||
sea|Scotia Sea|||8||
bay|Gulf of Mexico||US MX CU|90||
bay|Persian Gulf|Arabian Gulf;The Gulf|IR SA AE QA KW BH IQ OM|75||
bay|Hudson Bay||CA|65||
bay|Bay of Bengal||IN BD MM LK|60||
bay|Bay of Biscay|Biscay|FR ES|45||
bay|Chesapeake Bay||US|45||
bay|San Francisco Bay|SF Bay|US|45||
bay|Gulf of Aden||YE SO DJ|40||
bay|Gulf of Guinea||NG GH CM GA GQ CI TG BJ|35||
bay|Gulf of California|Sea of Cortez;Sea of Cortés|MX|35||
bay|Gulf of Thailand|Gulf of Siam|TH KH VN MY|30||
bay|Gulf of Finland||FI RU EE|30||
bay|Bay of Fundy||CA|30||
bay|Gulf of Alaska||US|30||
bay|Ha Long Bay|Halong Bay;Hạ Long Bay|VN|30||
bay|Gulf of Bothnia||SE FI|25||
bay|Gulf of St. Lawrence|Gulf of Saint Lawrence|CA|25||
bay|Tokyo Bay||JP|25||
bay|Gulf of Oman||OM IR AE|25||
bay|Monterey Bay||US|25||
bay|Tampa Bay||US|25||
bay|Bay of Pigs|Bahía de Cochinos|CU|25||
bay|Baffin Bay||CA GL|25||
bay|Puget Sound||US|25||
bay|Botany Bay||AU|20||
bay|Gulf of Carpentaria||AU|20||
bay|Gulf of Maine||US CA|20||
bay|Bay of Naples|Gulf of Naples|IT|20||
bay|Gulf of Aqaba|Gulf of Eilat|EG SA JO IL|20||
bay|Gulf of Tonkin|Beibu Gulf|VN CN|20||
bay|Guanabara Bay||BR|15||
bay|Cape Cod Bay||US|15||
bay|Galway Bay||IE|15||
bay|Biscayne Bay||US|15||
bay|Delaware Bay||US|15||
bay|Bay of Kotor|Boka Kotorska|ME|15||
bay|Massachusetts Bay||US|12||
bay|Gulf of Corinth||GR|12||
bay|Gulf of Suez||EG|12||
bay|Prudhoe Bay||US|12||
bay|Mobile Bay||US|12||
bay|James Bay||CA|12||
bay|Bay of Plenty||NZ|12||
bay|Cardigan Bay||GB|10||
bay|Morecambe Bay||GB|10||
bay|Gulf of Riga||LV EE|10||
bay|Port Phillip Bay|Port Phillip|AU|10||
bay|Table Bay||ZA|10||
bay|Walvis Bay||NA|10||
bay|Gulf of Lion|Golfe du Lion;Gulf of Lions|FR|10||
bay|Gulf of Genoa||IT|10||
bay|Bay of Islands||NZ|10||
bay|Gulf of Panama||PA|10||
bay|Gulf of Sidra|Gulf of Sirte|LY|10||
strait|English Channel|La Manche;The Channel|GB FR|75||
strait|Strait of Gibraltar|Gibraltar Strait|ES MA GI|70||
strait|Bering Strait||US RU|55||
strait|Strait of Hormuz|Hormuz|IR OM AE|50||
strait|Bosphorus|Bosporus;Istanbul Strait|TR|50||
strait|Strait of Malacca|Malacca Strait|MY ID SG|40||
strait|Strait of Magellan|Magellan Strait|CL|40||
strait|Dardanelles|Hellespont|TR|35||
strait|Drake Passage||CL AQ|35||
strait|Strait of Dover|Dover Strait;Pas de Calais|GB FR|35||
strait|Golden Gate||US|30||
strait|Taiwan Strait|Formosa Strait|TW CN|30||
strait|Cook Strait||NZ|25||
strait|Bass Strait||AU|25||
strait|Mozambique Channel||MZ MG|25||
strait|Bab-el-Mandeb|Bab el-Mandeb;Bab al-Mandab|YE DJ ER|25||
strait|Northwest Passage||CA|25||
strait|Torres Strait||AU PG|20||
strait|Strait of Messina|Messina Strait|IT|20||
strait|Øresund|Oresund;Öresund;The Sound|DK SE|20||
strait|Straits of Florida|Florida Straits;Florida Strait|US CU|20||
strait|Korea Strait|Tsushima Strait|KR JP|15||
strait|Strait of Juan de Fuca|Juan de Fuca Strait|US CA|15||
strait|Kerch Strait||UA RU|15||
strait|Skagerrak||NO DK SE|15||
strait|Kattegat||DK SE|15||
strait|Solent|The Solent|GB|15||
strait|Palk Strait||IN LK|12||
strait|Davis Strait||CA GL|12||
strait|Menai Strait||GB|10||
strait|North Channel||GB|10||
strait|Strait of Otranto||IT AL|10||
strait|Strait of Bonifacio||FR IT|10||
strait|Strait of Sicily|Sicilian Channel;Strait of Tunis|IT TN|10||
strait|Hudson Strait||CA|10||
strait|Denmark Strait||GL IS|10||
strait|Sunda Strait||ID|10||
strait|Strait of Tiran|Straits of Tiran|EG SA|10||
peninsula|Iberian Peninsula|Iberia|ES PT|60||
peninsula|Arabian Peninsula|Arabia|SA YE OM AE QA KW|55||
peninsula|Korean Peninsula||KR KP|50||
peninsula|Florida|Florida Peninsula|US|50||
peninsula|Scandinavian Peninsula|Scandinavia|NO SE|45||
peninsula|Balkan Peninsula|Balkans|GR AL MK BG RS ME BA HR|45||
peninsula|Crimea|Crimean Peninsula|UA|45||
peninsula|Italian Peninsula|Apennine Peninsula|IT|40||
peninsula|Baja California Peninsula|Baja California;Baja|MX|40||
peninsula|Yucatán Peninsula|Yucatan Peninsula;Yucatán;Yucatan|MX|40||
peninsula|Sinai Peninsula|Sinai|EG|40||
peninsula|Kamchatka Peninsula|Kamchatka|RU|35||
peninsula|Anatolia|Asia Minor|TR|35||
peninsula|Horn of Africa|Somali Peninsula|SO ET DJ ER|35||
peninsula|Indochinese Peninsula|Indochina|VN LA KH TH MM|30||
peninsula|Malay Peninsula|Malaya|MY TH|30||
peninsula|Jutland|Jutland Peninsula;Jylland|DK DE|30||
peninsula|Peloponnese|Peloponnesus;Morea|GR|30||
peninsula|Cape Cod||US|30||
peninsula|Antarctic Peninsula||AQ|25||
peninsula|Cape York Peninsula|Cape York|AU|20||
peninsula|Labrador Peninsula|Labrador|CA|20||
peninsula|Upper Peninsula|Upper Peninsula of Michigan|US|20||
peninsula|Brittany|Breton Peninsula|FR|20||
peninsula|Gallipoli|Gallipoli Peninsula;Gelibolu|TR|20||
peninsula|Cornwall||GB|15||
peninsula|Kola Peninsula|Kola|RU|15||
peninsula|Istria|Istrian Peninsula|HR SI IT|15||
peninsula|Olympic Peninsula||US|15||
peninsula|Delmarva Peninsula|Delmarva|US|12||
peninsula|Kenai Peninsula|Kenai|US|12||
peninsula|Gaspé Peninsula|Gaspe Peninsula;Gaspésie|CA|12||
peninsula|Chalkidiki|Halkidiki;Chalcidice|GR|12||
peninsula|Cape Peninsula||ZA|12||
peninsula|Dingle Peninsula||IE|12||
peninsula|Taymyr Peninsula|Taimyr Peninsula;Taymyr|RU|10||
peninsula|Yamal Peninsula|Yamal|RU|10||
peninsula|Shandong Peninsula||CN|10||
peninsula|Liaodong Peninsula||CN|10||
peninsula|Coromandel Peninsula||NZ|10||
peninsula|Mornington Peninsula||AU|10||
peninsula|Kintyre|Mull of Kintyre|GB|10||
river|Waikato|Waikato River|NZ|25||
river|Clutha|Clutha River;Mata-Au|NZ|15||
river|Whanganui|Whanganui River;Wanganui River|NZ|12||
river|Waitaki|Waitaki River|NZ|8||
river|Glomma|Glåma|NO|20||
river|Göta älv|Gota alv;Göta River|SE|20||
river|Torne|Tornionjoki;Torne älv|SE FI|12||
river|Guadalquivir||ES|25||
lake|Mjøsa|Mjosa;Lake Mjøsa|NO|20||
lake|Poyang Lake|Poyang|CN|15||
lake|Dongting Lake|Dongting|CN|12||
lake|Lake Tai|Taihu;Tai Hu|CN|15||
lake|Lake Tuz|Tuz Gölü|TR|15||
island|Singapore|Pulau Ujong|SG|50||
island|Maldives|The Maldives|MV|55||
island|Mauritius||MU|42||
island|Bahamas|The Bahamas|BS|50||
island|Bahrain||BH|28||
island|Samoa||WS|28||
island|Dominica||DM|25||
island|Seychelles||SC|38||
island|Trinidad and Tobago||TT|32||
island|Antigua and Barbuda||AG|24||
island|Saint Kitts and Nevis|St Kitts and Nevis|KN|18||
island|Saint Vincent and the Grenadines|St Vincent and the Grenadines|VC|16||
island|São Tomé and Príncipe|Sao Tome and Principe|ST|16||
island|Turks and Caicos Islands|Turks and Caicos|TC|24||
island|British Virgin Islands||VG|22||
island|United States Virgin Islands|US Virgin Islands;U.S. Virgin Islands|VI|24||
island|Cayman Islands|Caymans|KY|30||
island|French Polynesia||PF|26||
island|American Samoa||AS|18||
island|Northern Mariana Islands||MP|12||
island|Cook Islands||CK|18||
island|Pitcairn Islands|Pitcairn|PN|18||
island|Saint Barthélemy|St Barts;Saint Barts;St Barths|BL|24||
island|Saint Pierre and Miquelon|St Pierre and Miquelon|PM|12||
island|Åland|Åland Islands;Aland|AX|18||
desert|Antarctic Desert|Antarctica;Antarctic Polar Desert|AQ|20||
`;

export function supplement() {
  return TABLE.trim().split('\n').map((line) => {
    const [type, name, aliases, ccs, fame, elev, flags] = line.split('|');
    return {
      type,
      name,
      aliases: aliases ? aliases.split(';') : [],
      ccs: ccs.split(' ').filter(Boolean),
      fame: Number(fame),
      elev: elev ? Number(elev) : null,
      volcano: (flags || '').includes('v'),
    };
  });
}
