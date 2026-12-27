// Ancient places by the names players use, for tools/build-history.mjs.
// Wikidata files many of them only as World Heritage Sites or as today's towns,
// so "Aleppo", "Rome" and "York" were refused on "Name an ancient site in ...".

// In the download, and ancient (or in ruins) without Wikidata saying so: by
// name, or "name@country" where two share one.
export const ANCIENT_TOO = [
  // Called ancient, archaeological or prehistoric by UNESCO's own title. (Those
  // tools/world-heritage.mjs adds, like the Historic Centre of Rome, say so there.)
  'Ancient City of Aleppo', 'Polonnaruwa', 'Nesebar', 'Somapura Mahavihara', 'Champaner-Pavagadh Archaeological Park',
  'Ancient Ksour of Ouadane, Chinguetti, Tichitt and Oualata', 'Pingyao',
  'Historic Monuments of Ancient Kyoto', 'Historic Monuments of Ancient Nara', 'Heart of Neolithic Orkney', 'Hoi An Ancient Town', 'Hội An',
  'Roman walls of Lugo', 'Derbent', 'Citadel, Ancient City and Fortress Buildings of Derbent', 'Gobustan State Historical and Cultural Reserve',
  'Caves and Ice Age Art in the Swabian Jura', 'Ancient ferrous metallurgy sites of Burkina Faso',
  'Mozu-Furuichi Kofun Group: Mounded Tombs of Ancient Japan', 'Jōmon Prehistoric Sites in Northern Japan', 'Landmarks of the Ancient Kingdom of Saba',
  'Jodensavanne', 'Port Royal', 'Minoan Palatial Centres', 'Prehistoric Sites of the Khorramabad Valley', 'Cultural Heritage Sites of Ancient Khuttal',
  'Ancient Capitals of Asuka and Fujiwara', 'San Agustin archeological park', 'Xidi', 'Hongcun', 'Cultural Reserve of Kernavė',
  'Historical Monuments of Mtskheta', 'Early Christian Monuments of Ravenna', 'Paleochristian and Byzantine monuments of Thessaloniki',
  // Ruins, tombs, rock art and old capitals like those that do count.
  'Citadel of Aleppo', 'Krak des Chevaliers', 'Anjar', 'Bam', 'Cappadocia', 'Pamukkale', 'Qasr Amra', 'Wadi Rum', 'Tombs of the Kings@CY', 'Diyarbakır Fortress',
  'Dambulla cave temple', 'Elephanta Caves', 'Mahabodhi Temple', 'Lumbini', 'Sarnath', 'Khajuraho Group of Monuments', 'Group of monuments at Mahabalipuram',
  'Shore Temple', 'Konark Sun Temple', 'Great Living Chola Temples', 'Prahadisvarar Temple', 'Fatehpur Sikri', 'Longmen Grottoes',
  'Heijō Palace', 'Hōryū-ji Temple', 'Tōdai-ji Temple', 'Mozu Kofun Group', 'Daisen Kofun', 'Petroglyphs along the Bangucheon Stream',
  'Prambanan', 'Prambanan Temple Compounds', 'Borobudur Temple Compounds', 'Mendut Temple', 'Pawon', 'Ayutthaya Historical Park', 'Si Satchanalai Historical Park', 'Kamphaeng Phet Historical Park',
  'Historic Centre of Bukhara', 'Itchan Kala', 'Old Sana\'a', 'Shibam', 'Old City of Jerusalem',
  'Historic Centre of Naples', 'Delos', 'Madara Rider', 'Euphrasian Basilica', 'Gamzigrad', 'Chauvet Cave', 'Rock art of the Iberian Mediterranean Basin',
  'Dolmen of Menga', 'Dolmen of Viera', 'Tholos de El Romeral', 'Hallstatt-Dachstein Salzkammergut cultural landscape', 'Knowth', 'Skellig Michael',
  'Petroglyphs of Lake Onega and the White Sea', 'Stone Circles of Senegambia', 'Timbuktu', 'Ghadames', 'Monolithic churches in Lalibela', 'Kilwa Kisiwani',
  'Mapungubwe National Park', 'Mapungubwe Cultural Landscape', 'Cradle of Humankind', 'Lower Valley of the Awash', 'Omo River',
  'Cusco', 'Easter Island', 'Rapa Nui National Park',
];

// Filed as ancient or archaeological sites, but nothing of the kind.
export const NOT_ANCIENT = [
  'Königsberg', 'Königsberg Castle', 'Batavia', 'Lake Bled', 'Postojna Cave', 'Coves del Drach', 'Gus-Khrustalny', 'Alexandrov', 'Independence Hall', 'Mount Herzl Plaza',
  'Riyak', 'Acomita Lake', 'North Acomita Village', 'Skyline-Ganipa', 'Lop Desert', 'Porta Pia', 'Fort Ross', 'Alphen aan den Rijn', 'Edirne Palace',
];

// The country of ancient places Wikidata gives none, from their coordinates.
// Medieval and later towns that it calls ancient are left as they are.
export const ANCIENT_COUNTRIES = {
  EG: ['Library of Alexandria', 'Lycopolis', 'Bolbitine', 'Heracleopolis Parva', 'Zoan'],
  IL: ['Cavern of the Patriarchs', 'Samaria', 'Shechem', 'Shiloh', 'Herodium', 'Tower of Jericho', 'Ziklag', 'Sharuhen', 'Eleutheropolis', 'Taanach', 'Archelais', 'Ancient Gaza'],
  TR: ['Byzantium', 'Smyrna', 'Thymbrara', 'Hebdomon'],
  CY: ['Egkomi Ammochostou'],
  SY: ['Zemar', 'Kadesh', 'Abarsal'],
  SA: ['Dedan'],
  IR: ['Apamea Ragiana', 'Awan', 'Sakez'],
  PK: ['Alexandria Bucephalous', 'University of Ancient Taxila'],
  IN: ['Alexandria Hyphasis'],
  JP: ['Nagaoka-kyō'],
  GT: ['Nojpetén'],
  GB: ['Londinium', 'Derventio'],
  FR: ['Lutetia', 'Lugdunum', 'Lukotekia'],
  DE: ['Augusta Treverorum', 'Mogontiacum', 'Augusta Vindelicorum'],
  ES: ['Carthago Nova', 'Abdera', 'Calagurris', 'Pompaelo', 'Qart Hadasht', 'Gades', 'Ausa', 'Ilerda', 'Urci', 'Corduba', 'Abyla', 'Mellaria'],
  IT: ['Laurentum', 'Mediolanum', 'Pandosia', 'Florentia', 'Tergeste', 'Andes', 'Camars', 'Puteoli', 'Formiae'],
  GR: ['Trachis', 'Tegyra', 'Dicaea (Macedonia)', 'Leuctra', 'Sounion', 'Helos', 'Argura', 'Scithae'],
  TN: ['Zama Regia', 'Abitinae', 'Thibiuca'],
  DZ: ['Setifis', 'Tabuda'],
  MA: ['Sala Colonia'],
  PT: ['Aeminium', 'Scalabis'],
  BE: ['Atuatuca Tungrorum'],
  HU: ['Arrabona'],
  BG: ['Alexandropolis Maedica'],
  UA: ['Kul-Oba', 'Tovsta Mohyla', 'Charax'],
  RU: ['Kepoi', 'Hermonassa'],
  SO: ['Avalites', 'Dhambalin'],
  SD: ['Nubian pyramids', 'Soba'],
};

// What an ancient place is called today, or for short: its row, then the names.
export const ANCIENT_TODAY = {
  // United Kingdom and Ireland
  Eboracum: ['York', 'Jorvik'], 'Castra Deva Victrix': ['Chester', 'Deva Victrix', 'Deva'], Camulodunum: ['Colchester'], Verulamium: ['St Albans'],
  'Isca Dumnoniorum': ['Exeter'], 'Venta Belgarum': ['Winchester'], 'Isca Augusta': ['Caerleon'], Londinium: ['London', 'Roman London'],
  'Calanais Stones': ['Callanish', 'Callanish Stones'], 'Heart of Neolithic Orkney': ['Orkney'], 'Skellig Michael': ['Skelligs', 'Skellig Islands'], 'Brú na Bóinne': ['Boyne Valley'],
  // France, Spain, Portugal
  Lutetia: ['Paris', 'Lutèce'], Lugdunum: ['Lyon', 'Lyons'], Massalia: ['Marseille', 'Marseilles', 'Massilia'], 'Narbo Martius': ['Narbonne', 'Narbo'],
  Augustodunum: ['Autun'], Vasio: ['Vaison-la-Romaine', 'Vaison'], Durocortorum: ['Reims', 'Rheims'], Burdigala: ['Bordeaux'], Cemenelum: ['Nice', 'Cimiez'],
  'Mediolanum Santonum': ['Saintes'], 'Prehistoric Sites and Decorated Caves of the Vézère Valley': ['Les Eyzies'],
  Gades: ['Cádiz', 'Gadir'], 'Carthago Nova': ['Cartagena', 'New Carthage'], Corduba: ['Córdoba'], Caesaraugusta: ['Zaragoza', 'Saragossa'], Saguntum: ['Sagunto'],
  Barcino: ['Barcelona'], Pompaelo: ['Pamplona'], 'Empúries': ['Ampurias'], 'Legio@ES': ['León'], Olisipo: ['Lisbon', 'Lisboa'],
  // Italy and Malta
  Mediolanum: ['Milan', 'Milano'], Florentia: ['Florence', 'Firenze'], Rhegion: ['Reggio Calabria', 'Reggio di Calabria', 'Rhegium'], 'Panormus@IT': ['Palermo'],
  Tauromenium: ['Taormina'], Tergeste: ['Trieste'], 'Augusta Taurinorum': ['Turin', 'Torino'], 'Early Christian Monuments of Ravenna': ['Ravenna'],
  'Roman Forum': ['Forum', 'Forum Romanum'], 'Su Nuraxi': ['Barumini'], 'Villa Romana del Casale': ['Piazza Armerina'],
  Melite: ['Mdina'], 'Hypogeum of Ħal Saflieni': ['Hypogeum', 'Hal Saflieni'],
  // Central Europe and the Balkans
  Mogontiacum: ['Mainz'], 'Augusta Vindelicorum': ['Augsburg'], 'Colonia Ulpia Traiana': ['Xanten'], 'Oppidum of Manching': ['Manching'], 'Upper Germanic-Rhaetian Limes': ['Limes'],
  Vindobona: ['Vienna', 'Wien'], Iuvavum: ['Salzburg', 'Juvavum'], Lauriacum: ['Enns'], 'Hallstatt-Dachstein Salzkammergut cultural landscape': ['Hallstatt'],
  Singidunum: ['Belgrade', 'Beograd'], Naissus: ['Niš'], Sirmium: ['Sremska Mitrovica'], Siscia: ['Sisak'], Aquincum: ['Budapest'], Emona: ['Ljubljana'],
  'Philippopolis@BG': ['Plovdiv'], Serdica: ['Sofia'], Tomis: ['Constanța'], Epidamnos: ['Durrës', 'Dyrrhachium'], Panticapaeum: ['Kerch'], 'Cultural Reserve of Kernavė': ['Kernavė'],
  // Greece, Türkiye, Cyprus
  'Paleochristian and Byzantine monuments of Thessaloniki': ['Thessaloniki', 'Thessalonica', 'Salonica'], Kydonia: ['Chania'], 'Ancient Thera': ['Santorini', 'Thira'], Iolcos: ['Volos'],
  'Sounion@GR': ['Cape Sounion'], Byzantium: ['Istanbul'], Constantinople: ['Istanbul'], Smyrna: ['İzmir'], Halicarnassus: ['Bodrum'], Antioch: ['Antakya', 'Hatay'], 'Nicaea@TR': ['İznik'],
  'Edessa@TR': ['Urfa', 'Şanlıurfa'], 'Van Fortress': ['Van', 'Tushpa'], Nicomedia: ['İzmit'], 'Caesarea of Cappadocia': ['Kayseri'], Ephesus: ['Selçuk'], Pergamon: ['Bergama'],
  Mylasa: ['Milas'], Telmessos: ['Fethiye'], Myra: ['Demre'], Kaunos: ['Dalyan'], Troy: ['Truva'], 'Derinkuyu underground city': ['Derinkuyu'], Kition: ['Larnaca', 'Larnaka'],
  'Diyarbakır Fortress': ['Diyarbakır', 'Amida'], 'Paphos Archaeological Park': ['Kato Paphos'],
  // The Near East and Iran
  'Laodicea@SY': ['Latakia'], Palmyra: ['Tadmur'], Berytus: ['Beirut', 'Beyrouth'], Byblos: ['Jbeil'], Tyre: ['Sour', 'Sur'], 'Al Maghtas': ['Bethany', 'Bethany Beyond the Jordan'],
  Nineveh: ['Mosul'], Arrapha: ['Kirkuk'], Ecbatana: ['Hamadan', 'Hamedan'], Susa: ['Shush'], Ayla: ['Aqaba'], 'Tepe Sialk': ['Sialk'], 'Band-e Kaisar': ['Shushtar', 'Shustar'],
  'Rock Art in the Hail Region of Saudi Arabia': ['Jubbah'], 'Erebuni Fortress': ['Yerevan'], 'Etchmiadzin Cathedral': ['Echmiadzin', 'Etchmiadzin', 'Ejmiatsin', 'Vagharshapat'],
  // North Africa
  Crocodilopolis: ['Faiyum', 'Fayoum', 'Al Fayyum'], Bolbitine: ['Rosetta'], Qift: ['Coptos', 'Koptos'], Hadrumetum: ['Sousse'], Sufetula: ['Sbeitla'],
  'Roman amphitheatre of El Jem': ['Thysdrus'], 'Hippo Regius': ['Annaba', 'Hippo'], Cirta: ['Constantine'], Setifis: ['Sétif'], 'Caesarea of Mauretania': ['Cherchell'], Icosium: ['Algiers'],
  'Castra Lambaesis': ['Lambaesis', 'Lambèse'], 'Tébessa': ['Theveste'], Calama: ['Guelma'], Saldae: ['Béjaïa'], "Tassili n'Ajjer": ['Tassili'], "Qal'at Bani Hammad": ['Beni Hammad', 'Bani Hammad'],
  Euesperides: ['Benghazi'], Oea: ['Tripoli'], Cyrene: ['Shahat'], Chellah: ['Rabat'], 'Iulia Valentia Banasa': ['Banasa'],
  // South, Central and East Asia
  Pataliputra: ['Patna'], 'Great Living Chola Temples': ['Thanjavur', 'Tanjore'], 'Konark Sun Temple': ['Konark', 'Konarak'], Pushkalavati: ['Charsadda'], 'Alexandria Ariana': ['Herat'], 'Alexandria on the Caucasus': ['Bagram', 'Begram', 'Kapisa'],
  Yinxu: ['Anyang'], Jiankang: ['Nanjing', 'Nanking'], 'Mogao Caves': ['Dunhuang'], Gaochang: ['Turpan', 'Turfan'], 'Hongshan culture': ['Hongshan'],
  'Historic Monuments of Ancient Kyoto': ['Heian-kyō'], 'Heijō Palace': ['Heijō-kyō'], 'Jōmon Prehistoric Sites in Northern Japan': ['Jōmon'],
  // The Americas
  'Great Pyramid of Cholula': ['Cholula'], Tollan: ['Tula'], Tenochtitlan: ['Mexico City'], 'Huaca de la Luna': ['Moche'], 'Nojpetén': ['Flores'],
};

// Missing from the download: by English Wikipedia title, with other names.
export const ANCIENT_ADDED = {
  'Viroconium Cornoviorum': ['Wroxeter', 'Viroconium'], 'Bignor Roman Villa': ['Bignor'], 'Silbury Hill': [], 'Housesteads Roman Fort': ['Housesteads', 'Vercovicium'],
  'Fishbourne Roman Palace': ['Fishbourne'], 'Tintagel Castle': ['Tintagel'], 'Iona Abbey': ['Iona'], Lindisfarne: ['Holy Island'], 'Glastonbury Abbey': ['Glastonbury'], 'Glastonbury Tor': [],
  'Must Farm': [], 'Star Carr': [], "Gough's Cave": ['Cheddar Gorge', 'Cheddar'], Danebury: [], 'Traprain Law': [], 'Broch of Mousa': ['Mousa', 'Mousa Broch'], "St Augustine's Abbey": ['Canterbury'],
  Clonmacnoise: [], Glendalough: [], 'Grianan of Aileach': [],
  Gergovia: ['Gergovie'], "Oppidum d'Ensérune": ['Ensérune'], Volterra: ['Volaterrae', 'Velathri'], Crotone: ['Croton', 'Kroton'], 'Santa Maria Capua Vetere': ['Capua', 'Amphitheatre of Capua'],
  Aosta: ['Augusta Praetoria'], Benevento: ['Beneventum'], "St. Paul's Catacombs": ["St Paul's Catacombs"],
  Kalkriese: ['Teutoburg Forest', 'Teutoburg'], 'Neandertal (valley)': ['Neanderthal', 'Neander Valley'], 'Willendorf in der Wachau': ['Willendorf'], "Trajan's Bridge": [], 'Vinča-Belo Brdo': ['Vinča'], 'Vučedol': [],
  Hasankeyf: [], 'Basilica Cistern': ['Yerebatan Cistern'], Trabzon: ['Trebizond', 'Trapezus'], 'Tarsus, Mersin': ['Tarsus'], 'Marathon, Greece': ['Marathon'], Monemvasia: [], Piraeus: [],
  Homs: ['Emesa'], Hama: ['Hamath', 'Epiphania'], Raqqa: ['Callinicum', 'Kallinikos'], Tartus: ['Antaradus', 'Tortosa', 'Tartous'], 'Tripoli, Lebanon': ['Tripoli'], Batroun: ['Botrys'],
  Madaba: ['Medeba'], 'Kerak Castle': ['Kerak', 'Karak'], 'Mount Nebo': ['Nebo'], Hebron: [], Nazareth: [], Lagash: [],
  'Ray, Iran': ['Rey', 'Ray', 'Rhages', 'Ragha'], Nishapur: ['Neyshabur'], 'Palace of Ardashir': ['Firuzabad', 'Gor', 'Ardashir-Khwarrah'],
  Elephantine: ['Aswan', 'Syene'], 'Siwa Oasis': ['Siwa'], 'Bulla Regia': [], Nabeul: ['Neapolis'], Gafsa: ['Capsa'], Germa: ['Garama', 'Jarma'], 'Mogador Island': ['Mogador'],
  'Nubian pyramids': ['Pyramids of Nubia', 'Pyramids of Meroë'], 'Soba (city)': ['Soba'], 'Semna (Nubia)': ['Semna'], 'Kawa, Sudan': ['Kawa'], 'Tombos (Nubia)': ['Tombos'],
  Khaybar: ['Khaibar'], Amberd: [],
  Varanasi: ['Benares', 'Banaras', 'Kashi'], Mathura: [], Ayodhya: ['Saketa'], Madurai: [], Kanchipuram: ['Kanchi'], Rajgir: ['Rajagriha'], Kushinagar: ['Kushinara'], Kosambi: ['Kausambi', 'Kaushambi'],
  Hastinapur: ['Hastinapura'], Dwarka: ['Dvaraka'], 'Amaravati Stupa': ['Amaravati'], Indraprastha: [], 'Badami cave temples': ['Badami', 'Vatapi'],
  Peshawar: ['Purushapura'], Multan: [], 'Butkara Stupa': ['Butkara'], 'Katas Raj Temples': ['Katas Raj'],
  Balkh: ['Bactra', 'Zariaspa'], 'Hadda, Afghanistan': ['Hadda'], 'Lashkari Bazar': ['Bost', 'Lashkar Gah'],
  Luoyang: [], Kaifeng: [], Xianyang: [], Loulan: ['Loulan', 'Kroraina'], 'Dazaifu (government)': ['Dazaifu'], 'Izumo-taisha': ['Izumo', 'Izumo Shrine'],
  'Si Thep Historical Park': ['Si Thep'], Lopburi: ['Lop Buri', 'Lavo'], 'Wiang Kum Kam': [], 'Banteay Chhmar': [],
  'Dieng temples': ['Dieng', 'Dieng Plateau'], 'Muaro Jambi Temple Compounds': ['Muaro Jambi'], Sukuh: ['Candi Sukuh'], 'Gedong Songo': [], 'Muara Takus': [],
  'San Lorenzo Tenochtitlán': ['San Lorenzo'], 'Tlatelolco (archaeological site)': ['Tlatelolco'], Izamal: [], 'El Tepozteco': ['Tepozteco', 'Tepoztlán'],
  'Písac': ['Pisac'], 'Paracas Candelabra': ['Paracas'], 'Wari (archaeological site)': ['Wari', 'Huari'], 'Vilcashuamán': [], 'Sechin Bajo': ['Sechin'], 'Cerro Sechín': [], 'Huánuco Pampa': [], Marcahuasi: [],
  'Río Azul': [], 'San Bartolo (Maya site)': ['San Bartolo'],
};
