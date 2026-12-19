// Places named in prompts, with the forms each language needs:
//   in   – "a city in France"
//   from – "a painter from France"
//   with – "a country that borders France" (filled into the head's {P})
//
// One row per place: english|es|pt|fr|de|id|ru|el|hi|he. A cell with ";"
// gives the three forms in full (in;from;with). Otherwise:
//   es  the name, with its article if it takes one ("el Reino Unido")
//   pt  name/article: a, o, as, os, or nothing ("em Portugal")
//   fr  name/kind: f, m (masculine), p (plural), i (no article: "à Cuba")
//   de  name, or name/m, name/f, name/p for one that takes an article
//   id  the name
//   ru  always in full: "во Франции;из Франции;с Францией"
//   el  the accusative/gender: f, m, n, fp, mp, np
//   hi  the name
//   he  the name; "=" first when it starts with the article ה
// US states (STATES) are written the same way, except that Russian and
// Greek give only the name, said as "the state of …".

const COUNTRIES = `
Afghanistan|Afganistán|Afeganistão/o|Afghanistan/m|Afghanistan|Afganistan|в Афганистане;из Афганистана;с Афганистаном|Αφγανιστάν/n|अफ़ग़ानिस्तान|אפגניסטן
Africa|África|África/a|Afrique/f|Afrika|Afrika|в Африке;из Африки;с Африкой|Αφρική/f|अफ़्रीका|אפריקה
Albania|Albania|Albânia/a|Albanie/f|Albanien|Albania|в Албании;из Албании;с Албанией|Αλβανία/f|अल्बानिया|אלבניה
Algeria|Argelia|Argélia/a|Algérie/f|Algerien|Aljazair|в Алжире;из Алжира;с Алжиром|Αλγερία/f|अल्जीरिया|אלג'יריה
Angola|Angola|Angola/|Angola/m|Angola|Angola|в Анголе;из Анголы;с Анголой|Αγκόλα/f|अंगोला|אנגולה
Argentina|Argentina|Argentina/a|Argentine/f|Argentinien|Argentina|в Аргентине;из Аргентины;с Аргентиной|Αργεντινή/f|अर्जेंटीना|ארגנטינה
Armenia|Armenia|Armênia/a|Arménie/f|Armenien|Armenia|в Армении;из Армении;с Арменией|Αρμενία/f|आर्मेनिया|ארמניה
Asia|Asia|Ásia/a|Asie/f|Asien|Asia|в Азии;из Азии;с Азией|Ασία/f|एशिया|אסיה
Australia|Australia|Austrália/a|Australie/f|Australien|Australia|в Австралии;из Австралии;с Австралией|Αυστραλία/f|ऑस्ट्रेलिया|אוסטרליה
Austria|Austria|Áustria/a|Autriche/f|Österreich|Austria|в Австрии;из Австрии;с Австрией|Αυστρία/f|ऑस्ट्रिया|אוסטריה
Azerbaijan|Azerbaiyán|Azerbaijão/o|Azerbaïdjan/m|Aserbaidschan|Azerbaijan|в Азербайджане;из Азербайджана;с Азербайджаном|Αζερμπαϊτζάν/n|अज़रबैजान|אזרבייג'ן
Bangladesh|Bangladés|Bangladesh/o|Bangladesh/m|Bangladesch|Bangladesh|в Бангладеш;из Бангладеш;с Бангладеш|Μπανγκλαντές/n|बांग्लादेश|בנגלדש
Belarus|Bielorrusia|Bielorrússia/a|Biélorussie/f|Belarus|Belarus|в Беларуси;из Беларуси;с Беларусью|Λευκορωσία/f|बेलारूस|בלארוס
Belgium|Bélgica|Bélgica/a|Belgique/f|Belgien|Belgia|в Бельгии;из Бельгии;с Бельгией|Βέλγιο/n|बेल्जियम|בלגיה
Benin|Benín|Benin/o|Bénin/m|Benin|Benin|в Бенине;из Бенина;с Бенином|Μπενίν/n|बेनिन|בנין
Bolivia|Bolivia|Bolívia/a|Bolivie/f|Bolivien|Bolivia|в Боливии;из Боливии;с Боливией|Βολιβία/f|बोलीविया|בוליביה
Bosnia and Herzegovina|Bosnia y Herzegovina|Bósnia e Herzegovina/a|Bosnie-Herzégovine/f|Bosnien und Herzegowina|Bosnia dan Herzegovina|в Боснии и Герцеговине;из Боснии и Герцеговины;с Боснией и Герцеговиной|Βοσνία-Ερζεγοβίνη/f|बोस्निया और हर्ज़ेगोविना|בוסניה והרצגובינה
Botswana|Botsuana|Botsuana/|Botswana/m|Botswana|Botswana|в Ботсване;из Ботсваны;с Ботсваной|Μποτσουάνα/f|बोत्सवाना|בוטסואנה
Brazil|Brasil|Brasil/o|Brésil/m|Brasilien|Brasil|в Бразилии;из Бразилии;с Бразилией|Βραζιλία/f|ब्राज़ील|ברזיל
Britain|Gran Bretaña|Grã-Bretanha/a|Grande-Bretagne/f|Großbritannien|Britania Raya|в Великобритании;из Великобритании;с Великобританией|Βρετανία/f|ब्रिटेन|בריטניה
Bulgaria|Bulgaria|Bulgária/a|Bulgarie/f|Bulgarien|Bulgaria|в Болгарии;из Болгарии;с Болгарией|Βουλγαρία/f|बुल्गारिया|בולגריה
Burkina Faso|Burkina Faso|Burkina Faso/|Burkina Faso/m|Burkina Faso|Burkina Faso|в Буркина-Фасо;из Буркина-Фасо;с Буркина-Фасо|Μπουρκίνα Φάσο/f|बुर्किना फ़ासो|בורקינה פאסו
Burundi|Burundi|Burundi/o|Burundi/m|Burundi|Burundi|в Бурунди;из Бурунди;с Бурунди|Μπουρούντι/n|बुरुंडी|בורונדי
Cambodia|Camboya|Camboja/o|Cambodge/m|Kambodscha|Kamboja|в Камбодже;из Камбоджи;с Камбоджей|Καμπότζη/f|कंबोडिया|קמבודיה
Cameroon|Camerún|Camarões/|Cameroun/m|Kamerun|Kamerun|в Камеруне;из Камеруна;с Камеруном|Καμερούν/n|कैमरून|קמרון
Canada|Canadá|Canadá/o|Canada/m|Kanada|Kanada|в Канаде;из Канады;с Канадой|Καναδά/m|कनाडा|קנדה
Central Africa|África Central|África Central/a|Afrique centrale/f|Zentralafrika|Afrika Tengah|в Центральной Африке;из Центральной Африки;с Центральной Африкой|Κεντρική Αφρική/f|मध्य अफ़्रीका|מרכז אפריקה
Central America|Centroamérica|América Central/a|Amérique centrale/f|Mittelamerika|Amerika Tengah|в Центральной Америке;из Центральной Америки;с Центральной Америкой|Κεντρική Αμερική/f|मध्य अमेरिका|מרכז אמריקה
Central Asia|Asia Central|Ásia Central/a|Asie centrale/f|Zentralasien|Asia Tengah|в Центральной Азии;из Центральной Азии;с Центральной Азией|Κεντρική Ασία/f|मध्य एशिया|מרכז אסיה
Chad|Chad|Chade/o|Tchad/m|Tschad/m|Chad|в Чаде;из Чада;с Чадом|Τσαντ/n|चाड|צ'אד
Chile|Chile|Chile/o|Chili/m|Chile|Chili|в Чили;из Чили;с Чили|Χιλή/f|चिली|צ'ילה
China|China|China/a|Chine/f|China|Tiongkok|в Китае;из Китая;с Китаем|Κίνα/f|चीन|סין
Colombia|Colombia|Colômbia/a|Colombie/f|Kolumbien|Kolombia|в Колумбии;из Колумбии;с Колумбией|Κολομβία/f|कोलंबिया|קולומביה
Croatia|Croacia|Croácia/a|Croatie/f|Kroatien|Kroasia|в Хорватии;из Хорватии;с Хорватией|Κροατία/f|क्रोएशिया|קרואטיה
Cuba|Cuba|Cuba/|Cuba/i|Kuba|Kuba|на Кубе;с Кубы;с Кубой|Κούβα/f|क्यूबा|קובה
Cyprus|Chipre|Chipre/|Chypre/i|Zypern|Siprus|на Кипре;с Кипра;с Кипром|Κύπρο/f|साइप्रस|קפריסין
Czechia|Chequia|Tchéquia/a|Tchéquie/f|Tschechien|Ceko|в Чехии;из Чехии;с Чехией|Τσεχία/f|चेकिया|צ'כיה
Denmark|Dinamarca|Dinamarca/a|Danemark/m|Dänemark|Denmark|в Дании;из Дании;с Данией|Δανία/f|डेनमार्क|דנמרק
Djibouti|Yibuti|Djibuti/o|Djibouti/i|Dschibuti|Djibouti|в Джибути;из Джибути;с Джибути|Τζιμπουτί/n|जिबूती|ג'יבוטי
East Africa|África Oriental|África Oriental/a|Afrique de l'Est/f|Ostafrika|Afrika Timur|в Восточной Африке;из Восточной Африки;с Восточной Африкой|Ανατολική Αφρική/f|पूर्वी अफ़्रीका|מזרח אפריקה
East Asia|Asia Oriental|Ásia Oriental/a|Asie de l'Est/f|Ostasien|Asia Timur|в Восточной Азии;из Восточной Азии;с Восточной Азией|Ανατολική Ασία/f|पूर्वी एशिया|מזרח אסיה
Eastern Europe|Europa del Este|Europa Oriental/a|Europe de l'Est/f|Osteuropa|Eropa Timur|в Восточной Европе;из Восточной Европы;с Восточной Европой|Ανατολική Ευρώπη/f|पूर्वी यूरोप|מזרח אירופה
Ecuador|Ecuador|Equador/o|Équateur/m|Ecuador|Ekuador|в Эквадоре;из Эквадора;с Эквадором|Ισημερινό/m|इक्वाडोर|אקוודור
Egypt|Egipto|Egito/o|Égypte/f|Ägypten|Mesir|в Египте;из Египта;с Египтом|Αίγυπτο/f|मिस्र|מצרים
Eritrea|Eritrea|Eritreia/a|Érythrée/f|Eritrea|Eritrea|в Эритрее;из Эритреи;с Эритреей|Ερυθραία/f|इरिट्रिया|אריתריאה
Estonia|Estonia|Estônia/a|Estonie/f|Estland|Estonia|в Эстонии;из Эстонии;с Эстонией|Εσθονία/f|एस्टोनिया|אסטוניה
Ethiopia|Etiopía|Etiópia/a|Éthiopie/f|Äthiopien|Etiopia|в Эфиопии;из Эфиопии;с Эфиопией|Αιθιοπία/f|इथियोपिया|אתיופיה
Europe|Europa|Europa/a|Europe/f|Europa|Eropa|в Европе;из Европы;с Европой|Ευρώπη/f|यूरोप|אירופה
Finland|Finlandia|Finlândia/a|Finlande/f|Finnland|Finlandia|в Финляндии;из Финляндии;с Финляндией|Φινλανδία/f|फ़िनलैंड|פינלנד
France|Francia|França/a|France/f|Frankreich|Prancis|во Франции;из Франции;с Францией|Γαλλία/f|फ़्रांस|צרפת
Gabon|Gabón|Gabão/o|Gabon/m|Gabun|Gabon|в Габоне;из Габона;с Габоном|Γκαμπόν/n|गैबॉन|גבון
Georgia|Georgia|Geórgia/a|Géorgie/f|Georgien|Georgia|в Грузии;из Грузии;с Грузией|Γεωργία/f|जॉर्जिया|גאורגיה
Germany|Alemania|Alemanha/a|Allemagne/f|Deutschland|Jerman|в Германии;из Германии;с Германией|Γερμανία/f|जर्मनी|גרמניה
Ghana|Ghana|Gana/o|Ghana/m|Ghana|Ghana|в Гане;из Ганы;с Ганой|Γκάνα/f|घाना|גאנה
Greece|Grecia|Grécia/a|Grèce/f|Griechenland|Yunani|в Греции;из Греции;с Грецией|Ελλάδα/f|यूनान|יוון
Guatemala|Guatemala|Guatemala/a|Guatemala/m|Guatemala|Guatemala|в Гватемале;из Гватемалы;с Гватемалой|Γουατεμάλα/f|ग्वाटेमाला|גואטמלה
Guinea|Guinea|Guiné/a|Guinée/f|Guinea|Guinea|в Гвинее;из Гвинеи;с Гвинеей|Γουινέα/f|गिनी|גינאה
Guyana|Guyana|Guiana/a|Guyana/m|Guyana|Guyana|в Гайане;из Гайаны;с Гайаной|Γουιάνα/f|गयाना|גיאנה
Honduras|Honduras|Honduras/|Honduras/m|Honduras|Honduras|в Гондурасе;из Гондураса;с Гондурасом|Ονδούρα/f|होंडुरास|הונדורס
Hungary|Hungría|Hungria/a|Hongrie/f|Ungarn|Hungaria|в Венгрии;из Венгрии;с Венгрией|Ουγγαρία/f|हंगरी|הונגריה
India|la India|Índia/a|Inde/f|Indien|India|в Индии;из Индии;с Индией|Ινδία/f|भारत|הודו
Indonesia|Indonesia|Indonésia/a|Indonésie/f|Indonesien|Indonesia|в Индонезии;из Индонезии;с Индонезией|Ινδονησία/f|इंडोनेशिया|אינדונזיה
Iran|Irán|Irã/o|Iran/m|Iran/m|Iran|в Иране;из Ирана;с Ираном|Ιράν/n|ईरान|איראן
Iraq|Irak|Iraque/o|Irak/m|Irak/m|Irak|в Ираке;из Ирака;с Ираком|Ιράκ/n|इराक़|עיראק
Ireland|Irlanda|Irlanda/a|Irlande/f|Irland|Irlandia|в Ирландии;из Ирландии;с Ирландией|Ιρλανδία/f|आयरलैंड|אירלנד
Israel|Israel|Israel/|en Israël;d'Israël;d'Israël|Israel|Israel|в Израиле;из Израиля;с Израилем|Ισραήλ/n|इज़राइल|ישראל
Italy|Italia|Itália/a|Italie/f|Italien|Italia|в Италии;из Италии;с Италией|Ιταλία/f|इटली|איטליה
Ivory Coast|Costa de Marfil|Costa do Marfim/a|Côte d'Ivoire/f|Elfenbeinküste/f|Pantai Gading|в Кот-д'Ивуаре;из Кот-д'Ивуара;с Кот-д'Ивуаром|Ακτή Ελεφαντοστού/f|आइवरी कोस्ट|חוף השנהב
Japan|Japón|Japão/o|Japon/m|Japan|Jepang|в Японии;из Японии;с Японией|Ιαπωνία/f|जापान|יפן
Jordan|Jordania|Jordânia/a|Jordanie/f|Jordanien|Yordania|в Иордании;из Иордании;с Иорданией|Ιορδανία/f|जॉर्डन|ירדן
Kazakhstan|Kazajistán|Cazaquistão/o|Kazakhstan/m|Kasachstan|Kazakhstan|в Казахстане;из Казахстана;с Казахстаном|Καζακστάν/n|कज़ाख़स्तान|קזחסטן
Kenya|Kenia|Quênia/o|Kenya/m|Kenia|Kenya|в Кении;из Кении;с Кенией|Κένυα/f|केन्या|קניה
Kosovo|Kosovo|Kosovo/o|Kosovo/m|Kosovo/m|Kosovo|в Косове;из Косова;с Косовом|Κόσοβο/n|कोसोवो|קוסובו
Kuwait|Kuwait|Kuwait/o|Koweït/m|Kuwait|Kuwait|в Кувейте;из Кувейта;с Кувейтом|Κουβέιτ/n|कुवैत|כווית
Kyrgyzstan|Kirguistán|Quirguistão/o|Kirghizistan/m|Kirgisistan|Kirgizstan|в Киргизии;из Киргизии;с Киргизией|Κιργιστάν/n|किर्गिज़स्तान|קירגיזסטן
Laos|Laos|Laos/o|Laos/m|Laos|Laos|в Лаосе;из Лаоса;с Лаосом|Λάος/n|लाओस|לאוס
Latvia|Letonia|Letônia/a|Lettonie/f|Lettland|Latvia|в Латвии;из Латвии;с Латвией|Λετονία/f|लातविया|לטביה
Lebanon|el Líbano|Líbano/o|Liban/m|Libanon/m|Lebanon|в Ливане;из Ливана;с Ливаном|Λίβανο/m|लेबनान|לבנון
Liberia|Liberia|Libéria/a|Liberia/m|Liberia|Liberia|в Либерии;из Либерии;с Либерией|Λιβερία/f|लाइबेरिया|ליבריה
Libya|Libia|Líbia/a|Libye/f|Libyen|Libya|в Ливии;из Ливии;с Ливией|Λιβύη/f|लीबिया|לוב
Lithuania|Lituania|Lituânia/a|Lituanie/f|Litauen|Lituania|в Литве;из Литвы;с Литвой|Λιθουανία/f|लिथुआनिया|ליטא
Luxembourg|Luxemburgo|Luxemburgo/o|Luxembourg/m|Luxemburg|Luksemburg|в Люксембурге;из Люксембурга;с Люксембургом|Λουξεμβούργο/n|लक्ज़मबर्ग|לוקסמבורג
Madagascar|Madagascar|Madagascar/|Madagascar/i|Madagaskar|Madagaskar|на Мадагаскаре;с Мадагаскара;с Мадагаскаром|Μαδαγασκάρη/f|मेडागास्कर|מדגסקר
Malawi|Malaui|Malawi/o|Malawi/m|Malawi|Malawi|в Малави;из Малави;с Малави|Μαλάουι/n|मलावी|מלאווי
Malaysia|Malasia|Malásia/a|Malaisie/f|Malaysia|Malaysia|в Малайзии;из Малайзии;с Малайзией|Μαλαισία/f|मलेशिया|מלזיה
Mali|Malí|Mali/o|Mali/m|Mali|Mali|в Мали;из Мали;с Мали|Μάλι/n|माली|מאלי
Malta|Malta|Malta/|Malte/i|Malta|Malta|на Мальте;с Мальты;с Мальтой|Μάλτα/f|माल्टा|מלטה
Mauritania|Mauritania|Mauritânia/a|Mauritanie/f|Mauretanien|Mauritania|в Мавритании;из Мавритании;с Мавританией|Μαυριτανία/f|मॉरिटानिया|מאוריטניה
Melanesia|Melanesia|Melanésia/a|Mélanésie/f|Melanesien|Melanesia|в Меланезии;из Меланезии;с Меланезией|Μελανησία/f|मेलानेशिया|מלנזיה
Mexico|México|México/o|Mexique/m|Mexiko|Meksiko|в Мексике;из Мексики;с Мексикой|Μεξικό/n|मेक्सिको|מקסיקו
Mongolia|Mongolia|Mongólia/a|Mongolie/f|Mongolei/f|Mongolia|в Монголии;из Монголии;с Монголией|Μογγολία/f|मंगोलिया|מונגוליה
Montenegro|Montenegro|Montenegro/o|Monténégro/m|Montenegro|Montenegro|в Черногории;из Черногории;с Черногорией|Μαυροβούνιο/n|मोंटेनेग्रो|מונטנגרו
Morocco|Marruecos|Marrocos/o|Maroc/m|Marokko|Maroko|в Марокко;из Марокко;с Марокко|Μαρόκο/n|मोरक्को|מרוקו
Mozambique|Mozambique|Moçambique/|Mozambique/m|Mosambik|Mozambik|в Мозамбике;из Мозамбика;с Мозамбиком|Μοζαμβίκη/f|मोज़ाम्बिक|מוזמביק
Myanmar|Myanmar|Mianmar/o|Birmanie/f|Myanmar|Myanmar|в Мьянме;из Мьянмы;с Мьянмой|Μιανμάρ/f|म्यांमार|מיאנמר
Namibia|Namibia|Namíbia/a|Namibie/f|Namibia|Namibia|в Намибии;из Намибии;с Намибией|Ναμίμπια/f|नामीबिया|נמיביה
Nepal|Nepal|Nepal/o|Népal/m|Nepal|Nepal|в Непале;из Непала;с Непалом|Νεπάλ/n|नेपाल|נפאל
New Zealand|Nueva Zelanda|Nova Zelândia/a|Nouvelle-Zélande/f|Neuseeland|Selandia Baru|в Новой Зеландии;из Новой Зеландии;с Новой Зеландией|Νέα Ζηλανδία/f|न्यूज़ीलैंड|ניו זילנד
Niger|Níger|Níger/o|Niger/m|Niger/m|Niger|в Нигере;из Нигера;с Нигером|Νίγηρα/m|नाइजर|ניז'ר
Nigeria|Nigeria|Nigéria/a|Nigeria/m|Nigeria|Nigeria|в Нигерии;из Нигерии;с Нигерией|Νιγηρία/f|नाइजीरिया|ניגריה
North Africa|el norte de África|Norte da África/o|Afrique du Nord/f|Nordafrika|Afrika Utara|в Северной Африке;из Северной Африки;с Северной Африкой|Βόρεια Αφρική/f|उत्तरी अफ़्रीका|צפון אפריקה
North America|América del Norte|América do Norte/a|Amérique du Nord/f|Nordamerika|Amerika Utara|в Северной Америке;из Северной Америки;с Северной Америкой|Βόρεια Αμερική/f|उत्तरी अमेरिका|צפון אמריקה
North Korea|Corea del Norte|Coreia do Norte/a|Corée du Nord/f|Nordkorea|Korea Utara|в Северной Корее;из Северной Кореи;с Северной Кореей|Βόρεια Κορέα/f|उत्तर कोरिया|צפון קוריאה
North Macedonia|Macedonia del Norte|Macedônia do Norte/a|Macédoine du Nord/f|Nordmazedonien|Makedonia Utara|в Северной Македонии;из Северной Македонии;с Северной Македонией|Βόρεια Μακεδονία/f|उत्तर मैसेडोनिया|מקדוניה הצפונית
Northern Europe|el norte de Europa|Norte da Europa/o|Europe du Nord/f|Nordeuropa|Eropa Utara|в Северной Европе;из Северной Европы;с Северной Европой|Βόρεια Ευρώπη/f|उत्तरी यूरोप|צפון אירופה
Norway|Noruega|Noruega/a|Norvège/f|Norwegen|Norwegia|в Норвегии;из Норвегии;с Норвегией|Νορβηγία/f|नॉर्वे|נורווגיה
Oceania|Oceanía|Oceania/a|Océanie/f|Ozeanien|Oseania|в Океании;из Океании;с Океанией|Ωκεανία/f|ओशिनिया|אוקיאניה
Oman|Omán|Omã/o|à Oman;d'Oman;d'Oman|Oman/m|Oman|в Омане;из Омана;с Оманом|Ομάν/n|ओमान|עומאן
Pakistan|Pakistán|Paquistão/o|Pakistan/m|Pakistan|Pakistan|в Пакистане;из Пакистана;с Пакистаном|Πακιστάν/n|पाकिस्तान|פקיסטן
Palestine|Palestina|Palestina/a|Palestine/f|Palästina|Palestina|в Палестине;из Палестины;с Палестиной|Παλαιστίνη/f|फ़िलिस्तीन|פלסטין
Panama|Panamá|Panamá/o|Panama/m|Panama|Panama|в Панаме;из Панамы;с Панамой|Παναμά/m|पनामा|פנמה
Papua New Guinea|Papúa Nueva Guinea|Papua-Nova Guiné/a|Papouasie-Nouvelle-Guinée/f|Papua-Neuguinea|Papua Nugini|в Папуа — Новой Гвинее;из Папуа — Новой Гвинеи;с Папуа — Новой Гвинеей|Παπούα Νέα Γουινέα/f|पापुआ न्यू गिनी|פפואה גינאה החדשה
Paraguay|Paraguay|Paraguai/o|Paraguay/m|Paraguay|Paraguay|в Парагвае;из Парагвая;с Парагваем|Παραγουάη/f|पैराग्वे|פרגוואי
Peru|Perú|Peru/o|Pérou/m|Peru|Peru|в Перу;из Перу;с Перу|Περού/n|पेरू|פרו
Poland|Polonia|Polônia/a|Pologne/f|Polen|Polandia|в Польше;из Польши;с Польшей|Πολωνία/f|पोलैंड|פולין
Polynesia|Polinesia|Polinésia/a|Polynésie/f|Polynesien|Polinesia|в Полинезии;из Полинезии;с Полинезией|Πολυνησία/f|पोलिनेशिया|פולינזיה
Portugal|Portugal|Portugal/|Portugal/m|Portugal|Portugal|в Португалии;из Португалии;с Португалией|Πορτογαλία/f|पुर्तगाल|פורטוגל
Republic of the Congo|la República del Congo|República do Congo/a|République du Congo/f|in der Republik Kongo;aus der Republik Kongo;an die Republik Kongo|Republik Kongo|в Республике Конго;из Республики Конго;с Республикой Конго|Δημοκρατία του Κονγκό/f|कांगो गणराज्य|=הרפובליקה של קונגו
Romania|Rumania|Romênia/a|Roumanie/f|Rumänien|Rumania|в Румынии;из Румынии;с Румынией|Ρουμανία/f|रोमानिया|רומניה
Russia|Rusia|Rússia/a|Russie/f|Russland|Rusia|в России;из России;с Россией|Ρωσία/f|रूस|רוסיה
Rwanda|Ruanda|Ruanda/|Rwanda/m|Ruanda|Rwanda|в Руанде;из Руанды;с Руандой|Ρουάντα/f|रवांडा|רואנדה
Saudi Arabia|Arabia Saudí|Arábia Saudita/a|Arabie saoudite/f|Saudi-Arabien|Arab Saudi|в Саудовской Аравии;из Саудовской Аравии;с Саудовской Аравией|Σαουδική Αραβία/f|सऊदी अरब|ערב הסעודית
Senegal|Senegal|Senegal/o|Sénégal/m|Senegal/m|Senegal|в Сенегале;из Сенегала;с Сенегалом|Σενεγάλη/f|सेनेगल|סנגל
Serbia|Serbia|Sérvia/a|Serbie/f|Serbien|Serbia|в Сербии;из Сербии;с Сербией|Σερβία/f|सर्बिया|סרביה
Singapore|Singapur|Singapura/|Singapour/i|Singapur|Singapura|в Сингапуре;из Сингапура;с Сингапуром|Σιγκαπούρη/f|सिंगापुर|סינגפור
Slovakia|Eslovaquia|Eslováquia/a|Slovaquie/f|Slowakei/f|Slowakia|в Словакии;из Словакии;со Словакией|Σλοβακία/f|स्लोवाकिया|סלובקיה
Slovenia|Eslovenia|Eslovênia/a|Slovénie/f|Slowenien|Slovenia|в Словении;из Словении;со Словенией|Σλοβενία/f|स्लोवेनिया|סלובניה
Solomon Islands|las Islas Salomón|Ilhas Salomão/as|Îles Salomon/p|auf den Salomonen;von den Salomonen;an die Salomonen|Kepulauan Solomon|на Соломоновых Островах;с Соломоновых Островов;с Соломоновыми Островами|Νήσους Σολομώντος/fp|सोलोमन द्वीप|איי שלמה
Somalia|Somalia|Somália/a|Somalie/f|Somalia|Somalia|в Сомали;из Сомали;с Сомали|Σομαλία/f|सोमालिया|סומליה
South Africa|Sudáfrica|África do Sul/a|Afrique du Sud/f|Südafrika|Afrika Selatan|в ЮАР;из ЮАР;с ЮАР|Νότια Αφρική/f|दक्षिण अफ़्रीका|דרום אפריקה
South America|América del Sur|América do Sul/a|Amérique du Sud/f|Südamerika|Amerika Selatan|в Южной Америке;из Южной Америки;с Южной Америкой|Νότια Αμερική/f|दक्षिण अमेरिका|דרום אמריקה
South Asia|el sur de Asia|Sul da Ásia/o|Asie du Sud/f|Südasien|Asia Selatan|в Южной Азии;из Южной Азии;с Южной Азией|Νότια Ασία/f|दक्षिण एशिया|דרום אסיה
South Korea|Corea del Sur|Coreia do Sul/a|Corée du Sud/f|Südkorea|Korea Selatan|в Южной Корее;из Южной Кореи;с Южной Кореей|Νότια Κορέα/f|दक्षिण कोरिया|דרום קוריאה
South Sudan|Sudán del Sur|Sudão do Sul/o|Soudan du Sud/m|Südsudan/m|Sudan Selatan|в Южном Судане;из Южного Судана;с Южным Суданом|Νότιο Σουδάν/n|दक्षिण सूडान|דרום סודאן
Southeast Asia|el Sudeste Asiático|Sudeste Asiático/o|Asie du Sud-Est/f|Südostasien|Asia Tenggara|в Юго-Восточной Азии;из Юго-Восточной Азии;с Юго-Восточной Азией|Νοτιοανατολική Ασία/f|दक्षिण-पूर्व एशिया|דרום-מזרח אסיה
Southern Africa|África austral|África Austral/a|Afrique australe/f|im südlichen Afrika;aus dem südlichen Afrika;an das südliche Afrika|Afrika bagian selatan|в Южной Африке;из Южной Африки;с Южной Африкой|νότια Αφρική/f|दक्षिणी अफ़्रीका|דרום יבשת אפריקה
Southern Europe|el sur de Europa|Sul da Europa/o|Europe du Sud/f|Südeuropa|Eropa Selatan|в Южной Европе;из Южной Европы;с Южной Европой|Νότια Ευρώπη/f|दक्षिणी यूरोप|דרום אירופה
Spain|España|Espanha/a|Espagne/f|Spanien|Spanyol|в Испании;из Испании;с Испанией|Ισπανία/f|स्पेन|ספרד
Sri Lanka|Sri Lanka|Sri Lanka/o|Sri Lanka/m|Sri Lanka|Sri Lanka|на Шри-Ланке;со Шри-Ланки;со Шри-Ланкой|Σρι Λάνκα/f|श्रीलंका|סרי לנקה
Sudan|Sudán|Sudão/o|Soudan/m|Sudan/m|Sudan|в Судане;из Судана;с Суданом|Σουδάν/n|सूडान|סודאן
Sweden|Suecia|Suécia/a|Suède/f|Schweden|Swedia|в Швеции;из Швеции;со Швецией|Σουηδία/f|स्वीडन|שוודיה
Switzerland|Suiza|Suíça/a|Suisse/f|Schweiz/f|Swiss|в Швейцарии;из Швейцарии;со Швейцарией|Ελβετία/f|स्विट्ज़रलैंड|שווייץ
Syria|Siria|Síria/a|Syrie/f|Syrien|Suriah|в Сирии;из Сирии;с Сирией|Συρία/f|सीरिया|סוריה
Taiwan|Taiwán|Taiwan/|Taïwan/i|Taiwan|Taiwan|на Тайване;с Тайваня;с Тайванем|Ταϊβάν/f|ताइवान|טייוואן
Tajikistan|Tayikistán|Tajiquistão/o|Tadjikistan/m|Tadschikistan|Tajikistan|в Таджикистане;из Таджикистана;с Таджикистаном|Τατζικιστάν/n|ताजिकिस्तान|טג'יקיסטן
Tanzania|Tanzania|Tanzânia/a|Tanzanie/f|Tansania|Tanzania|в Танзании;из Танзании;с Танзанией|Τανζανία/f|तंज़ानिया|טנזניה
Thailand|Tailandia|Tailândia/a|Thaïlande/f|Thailand|Thailand|в Таиланде;из Таиланда;с Таиландом|Ταϊλάνδη/f|थाईलैंड|תאילנד
Togo|Togo|Togo/o|Togo/m|Togo|Togo|в Того;из Того;с Того|Τόγκο/n|टोगो|טוגו
Tunisia|Túnez|Tunísia/a|Tunisie/f|Tunesien|Tunisia|в Тунисе;из Туниса;с Тунисом|Τυνησία/f|ट्यूनीशिया|תוניסיה
Turkmenistan|Turkmenistán|Turcomenistão/o|Turkménistan/m|Turkmenistan|Turkmenistan|в Туркменистане;из Туркменистана;с Туркменистаном|Τουρκμενιστάν/n|तुर्कमेनिस्तान|טורקמניסטן
Türkiye|Turquía|Turquia/a|Turquie/f|Türkei/f|Turki|в Турции;из Турции;с Турцией|Τουρκία/f|तुर्की|טורקיה
Uganda|Uganda|Uganda/|Ouganda/m|Uganda|Uganda|в Уганде;из Уганды;с Угандой|Ουγκάντα/f|युगांडा|אוגנדה
Ukraine|Ucrania|Ucrânia/a|Ukraine/f|Ukraine/f|Ukraina|в Украине;из Украины;с Украиной|Ουκρανία/f|यूक्रेन|אוקראינה
Uruguay|Uruguay|Uruguai/o|Uruguay/m|Uruguay|Uruguay|в Уругвае;из Уругвая;с Уругваем|Ουρουγουάη/f|उरुग्वे|אורוגוואי
Uzbekistan|Uzbekistán|Uzbequistão/o|Ouzbékistan/m|Usbekistan|Uzbekistan|в Узбекистане;из Узбекистана;с Узбекистаном|Ουζμπεκιστάν/n|उज़्बेकिस्तान|אוזבקיסטן
Venezuela|Venezuela|Venezuela/a|Venezuela/m|Venezuela|Venezuela|в Венесуэле;из Венесуэлы;с Венесуэлой|Βενεζουέλα/f|वेनेज़ुएला|ונצואלה
Vietnam|Vietnam|Vietnã/o|Vietnam/m|Vietnam|Vietnam|во Вьетнаме;из Вьетнама;с Вьетнамом|Βιετνάμ/n|वियतनाम|וייטנאם
West Africa|África Occidental|África Ocidental/a|Afrique de l'Ouest/f|Westafrika|Afrika Barat|в Западной Африке;из Западной Африки;с Западной Африкой|Δυτική Αφρική/f|पश्चिमी अफ़्रीका|מערב אפריקה
Western Asia|Asia Occidental|Ásia Ocidental/a|Asie de l'Ouest/f|Westasien|Asia Barat|в Западной Азии;из Западной Азии;с Западной Азией|Δυτική Ασία/f|पश्चिमी एशिया|מערב אסיה
Western Europe|Europa Occidental|Europa Ocidental/a|Europe de l'Ouest/f|Westeuropa|Eropa Barat|в Западной Европе;из Западной Европы;с Западной Европой|Δυτική Ευρώπη/f|पश्चिमी यूरोप|מערב אירופה
Yemen|Yemen|Iêmen/o|Yémen/m|Jemen/m|Yaman|в Йемене;из Йемена;с Йеменом|Υεμένη/f|यमन|תימן
Zambia|Zambia|Zâmbia/a|Zambie/f|Sambia|Zambia|в Замбии;из Замбии;с Замбией|Ζάμπια/f|ज़ाम्बिया|זמביה
Zimbabwe|Zimbabue|Zimbábue/o|Zimbabwe/m|Simbabwe|Zimbabwe|в Зимбабве;из Зимбабве;с Зимбабве|Ζιμπάμπουε/f|ज़िम्बाब्वे|זימבבואה
the Americas|América|Américas/as|Amériques/p|Amerika|benua Amerika|в Америке;из Америки;с Америкой|Αμερική/f|अमेरिका महाद्वीपों|יבשת אמריקה
the Balkans|los Balcanes|Bálcãs/os|dans les Balkans;des Balkans;des Balkans|auf dem Balkan;vom Balkan;an den Balkan|Balkan|на Балканах;с Балкан;с Балканами|Βαλκάνια/np|बाल्कन|=הבלקן
the Caribbean|el Caribe|Caribe/o|Caraïbes/p|Karibik/f|Karibia|в Карибском регионе;из Карибского региона;с Карибским регионом|Καραϊβική/f|कैरिबियन|=האיים הקריביים
the Caucasus|el Cáucaso|Cáucaso/o|Caucase/m|Kaukasus/m|Kaukasus|на Кавказе;с Кавказа;с Кавказом|Καύκασο/m|कॉकस|=הקווקז
the Central African Republic|la República Centroafricana|República Centro-Africana/a|République centrafricaine/f|in der Zentralafrikanischen Republik;aus der Zentralafrikanischen Republik;an die Zentralafrikanische Republik|Republik Afrika Tengah|в ЦАР;из ЦАР;с ЦАР|Κεντροαφρικανική Δημοκρατία/f|मध्य अफ़्रीकी गणराज्य|=הרפובליקה המרכז-אפריקאית
the DR Congo|la República Democrática del Congo|República Democrática do Congo/a|République démocratique du Congo/f|in der Demokratischen Republik Kongo;aus der Demokratischen Republik Kongo;an die Demokratische Republik Kongo|Republik Demokratik Kongo|в ДР Конго;из ДР Конго;с ДР Конго|Λαϊκή Δημοκρατία του Κονγκό/f|कांगो लोकतांत्रिक गणराज्य|=הרפובליקה הדמוקרטית של קונגו
the European Union|la Unión Europea|União Europeia/a|de l'Union européenne;de l'Union européenne;de l'Union européenne|in der Europäischen Union;aus der Europäischen Union;an die Europäische Union|Uni Eropa|в Евросоюзе;из Евросоюза;с Евросоюзом|Ευρωπαϊκή Ένωση/f|यूरोपीय संघ|=האיחוד האירופי
the G20|del G20;del G20;con el G20|do G20;do G20;com o G20|du G20;du G20;du G20|der G20;aus der G20;an die G20|anggota G20;dari G20;dengan G20|из «Большой двадцатки»;из «Большой двадцатки»;с «Большой двадцаткой»|της G20;από την G20;με την G20|G20|G20
the G7|del G7;del G7;con el G7|do G7;do G7;com o G7|du G7;du G7;du G7|der G7;aus der G7;an die G7|anggota G7;dari G7;dengan G7|из «Большой семёрки»;из «Большой семёрки»;с «Большой семёркой»|της G7;από την G7;με την G7|G7|G7
the Horn of Africa|el Cuerno de África|Chifre da África/o|dans la Corne de l'Afrique;de la Corne de l'Afrique;de la Corne de l'Afrique|am Horn von Afrika;vom Horn von Afrika;an das Horn von Afrika|Tanduk Afrika|на Африканском Роге;с Африканского Рога;с Африканским Рогом|Κέρας της Αφρικής/n|हॉर्न ऑफ़ अफ़्रीका|קרן אפריקה
the Levant|el Levante|Levante/o|Levant/m|Levante/f|kawasan Syam|в Леванте;из Леванта;с Левантом|Λεβάντε/n|लेवांत|=הלבנט
the Maghreb|el Magreb|Magrebe/o|Maghreb/m|Maghreb/m|Maghreb|в Магрибе;из Магриба;с Магрибом|Μαγκρέμπ/n|मग़रिब|=המגרב
the Micronesia region|la región de Micronesia|região da Micronésia/a|Micronésie/f|Mikronesien|kawasan Mikronesia|в Микронезии;из Микронезии;с Микронезией|Μικρονησία/f|माइक्रोनेशिया क्षेत्र|אזור מיקרונזיה
the Middle East|Oriente Medio|Oriente Médio/o|Moyen-Orient/m|im Nahen Osten;aus dem Nahen Osten;an den Nahen Osten|Timur Tengah|на Ближнем Востоке;с Ближнего Востока;с Ближним Востоком|Μέση Ανατολή/f|मध्य पूर्व|=המזרח התיכון
the Netherlands|los Países Bajos|Países Baixos/os|Pays-Bas/p|in den Niederlanden;aus den Niederlanden;an die Niederlande|Belanda|в Нидерландах;из Нидерландов;с Нидерландами|Ολλανδία/f|नीदरलैंड|הולנד
the Philippines|Filipinas|Filipinas/as|Philippines/p|auf den Philippinen;von den Philippinen;an die Philippinen|Filipina|на Филиппинах;с Филиппин;с Филиппинами|Φιλιππίνες/fp|फ़िलीपींस|=הפיליפינים
the Schengen Area|del espacio Schengen;del espacio Schengen;con el espacio Schengen|do espaço Schengen;do espaço Schengen;com o espaço Schengen|de l'espace Schengen;de l'espace Schengen;de l'espace Schengen|im Schengen-Raum;aus dem Schengen-Raum;an den Schengen-Raum|di wilayah Schengen;dari wilayah Schengen;dengan wilayah Schengen|в Шенгенской зоне;из Шенгенской зоны;с Шенгенской зоной|ζώνη Σένγκεν/f|शेंगेन क्षेत्र|אזור שנגן
the Southern Hemisphere|el hemisferio sur|hemisfério Sul/o|dans l'hémisphère Sud;de l'hémisphère Sud;de l'hémisphère Sud|auf der Südhalbkugel;von der Südhalbkugel;an die Südhalbkugel|belahan bumi selatan|в Южном полушарии;из Южного полушария;с Южным полушарием|νότιο ημισφαίριο/n|दक्षिणी गोलार्ध|חצי הכדור הדרומי
the United Arab Emirates|los Emiratos Árabes Unidos|Emirados Árabes Unidos/os|Émirats arabes unis/p|in den Vereinigten Arabischen Emiraten;aus den Vereinigten Arabischen Emiraten;an die Vereinigten Arabischen Emirate|Uni Emirat Arab|в ОАЭ;из ОАЭ;с ОАЭ|Ηνωμένα Αραβικά Εμιράτα/np|संयुक्त अरब अमीरात|איחוד האמירויות הערביות
the United Kingdom|el Reino Unido|Reino Unido/o|Royaume-Uni/m|im Vereinigten Königreich;aus dem Vereinigten Königreich;an das Vereinigte Königreich|Britania Raya|в Великобритании;из Великобритании;с Великобританией|Ηνωμένο Βασίλειο/n|यूनाइटेड किंगडम|=הממלכה המאוחדת
the United States|Estados Unidos|Estados Unidos/os|États-Unis/p|USA/p|Amerika Serikat|в США;из США;с США|ΗΠΑ/fp|संयुक्त राज्य अमेरिका|ארצות הברית
the tropics|los trópicos|trópicos/os|sous les tropiques;des tropiques;des tropiques|Tropen/p|daerah tropis|в тропиках;из тропиков;с тропиками|τροπικούς/mp|उष्णकटिबंधीय क्षेत्र|=האזור הטרופי
`;

// US states. "Georgia#us" is the state; plain "Georgia" is the country.
const STATES = `
Alabama|Alabama|Alabama/o|Alabama/m|Alabama|Alabama|Алабама|Αλαμπάμα|अलाबामा|אלבמה
Alaska|Alaska|Alasca/o|Alaska/m|Alaska|Alaska|Аляска|Αλάσκα|अलास्का|אלסקה
Arizona|Arizona|Arizona/o|Arizona/m|Arizona|Arizona|Аризона|Αριζόνα|एरिज़ोना|אריזונה
Arkansas|Arkansas|Arkansas/o|Arkansas/m|Arkansas|Arkansas|Арканзас|Άρκανσο|अर्कांसस|ארקנסו
California|California|Califórnia/a|Californie/f|Kalifornien|California|Калифорния|Καλιφόρνια|कैलिफ़ोर्निया|קליפורניה
Colorado|Colorado|Colorado/o|Colorado/m|Colorado|Colorado|Колорадо|Κολοράντο|कोलोराडो|קולורדו
Connecticut|Connecticut|Connecticut/|Connecticut/m|Connecticut|Connecticut|Коннектикут|Κονέτικατ|कनेक्टिकट|קונטיקט
Delaware|Delaware|Delaware/|Delaware/m|Delaware|Delaware|Делавэр|Ντέλαγουερ|डेलावेयर|דלאוור
Florida|Florida|Flórida/a|Floride/f|Florida|Florida|Флорида|Φλόριντα|फ़्लोरिडा|פלורידה
Georgia#us|el estado de Georgia|estado da Geórgia/o|dans l'État de Géorgie;de l'État de Géorgie;de l'État de Géorgie|im Bundesstaat Georgia;aus dem Bundesstaat Georgia;an den Bundesstaat Georgia|negara bagian Georgia|Джорджия|Τζόρτζια|जॉर्जिया राज्य|ג'ורג'יה
Hawaii|Hawái|Havaí/o|à Hawaï;d'Hawaï;d'Hawaï|Hawaii|Hawaii|Гавайи|Χαβάη|हवाई|הוואי
Idaho|Idaho|Idaho/|Idaho/m|Idaho|Idaho|Айдахо|Αϊντάχο|आइडाहो|איידהו
Illinois|Illinois|Illinois/|Illinois/m|Illinois|Illinois|Иллинойс|Ιλινόι|इलिनॉय|אילינוי
Indiana|Indiana|Indiana/|Indiana/m|Indiana|Indiana|Индиана|Ιντιάνα|इंडियाना|אינדיאנה
Iowa|Iowa|Iowa/|Iowa/m|Iowa|Iowa|Айова|Αϊόβα|आयोवा|איווה
Kansas|Kansas|Kansas/o|Kansas/m|Kansas|Kansas|Канзас|Κάνσας|कैनसस|קנזס
Kentucky|Kentucky|Kentucky/o|Kentucky/m|Kentucky|Kentucky|Кентукки|Κεντάκι|केंटकी|קנטקי
Louisiana|Luisiana|Luisiana/a|Louisiane/f|Louisiana|Louisiana|Луизиана|Λουιζιάνα|लुइज़ियाना|לואיזיאנה
Maine|Maine|Maine/o|dans le Maine;du Maine;du Maine|Maine|Maine|Мэн|Μέιν|मेन|מיין
Maryland|Maryland|Maryland/|Maryland/m|Maryland|Maryland|Мэриленд|Μέριλαντ|मैरीलैंड|מרילנד
Massachusetts|Massachusetts|Massachusetts/|Massachusetts/m|Massachusetts|Massachusetts|Массачусетс|Μασαχουσέτη|मैसाचुसेट्स|מסצ'וסטס
Michigan|Míchigan|Michigan/|Michigan/m|Michigan|Michigan|Мичиган|Μίσιγκαν|मिशिगन|מישיגן
Minnesota|Minnesota|Minnesota/|Minnesota/m|Minnesota|Minnesota|Миннесота|Μινεσότα|मिनेसोटा|מינסוטה
Mississippi|Misisipi|Mississippi/o|Mississippi/m|Mississippi|Mississippi|Миссисипи|Μισισίπι|मिसिसिपी|מיסיסיפי
Missouri|Misuri|Missouri/o|Missouri/m|Missouri|Missouri|Миссури|Μιζούρι|मिज़ूरी|מיזורי
Montana|Montana|Montana/|Montana/m|Montana|Montana|Монтана|Μοντάνα|मोंटाना|מונטנה
Nebraska|Nebraska|Nebraska/|Nebraska/m|Nebraska|Nebraska|Небраска|Νεμπράσκα|नेब्रास्का|נברסקה
Nevada|Nevada|Nevada/|Nevada/m|Nevada|Nevada|Невада|Νεβάδα|नेवादा|נבדה
New Hampshire|Nuevo Hampshire|Nova Hampshire/|New Hampshire/m|New Hampshire|New Hampshire|Нью-Гэмпшир|Νιου Χάμσαϊρ|न्यू हैम्पशायर|ניו המפשייר
New Jersey|Nueva Jersey|Nova Jersey/|New Jersey/m|New Jersey|New Jersey|Нью-Джерси|Νιου Τζέρσεϊ|न्यू जर्सी|ניו ג'רזי
New Mexico|Nuevo México|Novo México/o|Nouveau-Mexique/m|New Mexico|New Mexico|Нью-Мексико|Νέο Μεξικό|न्यू मैक्सिको|ניו מקסיקו
New York|el estado de Nueva York|estado de Nova York/o|dans l'État de New York;de l'État de New York;de l'État de New York|im Bundesstaat New York;aus dem Bundesstaat New York;an den Bundesstaat New York|negara bagian New York|Нью-Йорк|Νέα Υόρκη|न्यूयॉर्क राज्य|במדינת ניו יורק;ממדינת ניו יורק;במדינת ניו יורק
North Carolina|Carolina del Norte|Carolina do Norte/a|Caroline du Nord/f|North Carolina|Carolina Utara|Северная Каролина|Βόρεια Καρολίνα|नॉर्थ कैरोलाइना|צפון קרוליינה
North Dakota|Dakota del Norte|Dakota do Norte/a|Dakota du Nord/m|North Dakota|Dakota Utara|Северная Дакота|Βόρεια Ντακότα|नॉर्थ डकोटा|צפון דקוטה
Ohio|Ohio|Ohio/|Ohio/m|Ohio|Ohio|Огайо|Οχάιο|ओहायो|אוהיו
Oklahoma|Oklahoma|Oklahoma/|Oklahoma/m|Oklahoma|Oklahoma|Оклахома|Οκλαχόμα|ओक्लाहोमा|אוקלהומה
Oregon|Oregón|Oregon/|Oregon/m|Oregon|Oregon|Орегон|Όρεγκον|ओरेगन|אורגון
Pennsylvania|Pensilvania|Pensilvânia/a|Pennsylvanie/f|Pennsylvania|Pennsylvania|Пенсильвания|Πενσιλβάνια|पेंसिल्वेनिया|פנסילבניה
Rhode Island|Rhode Island|Rhode Island/|Rhode Island/m|Rhode Island|Rhode Island|Род-Айленд|Ρόουντ Άιλαντ|रोड आइलैंड|רוד איילנד
South Carolina|Carolina del Sur|Carolina do Sul/a|Caroline du Sud/f|South Carolina|Carolina Selatan|Южная Каролина|Νότια Καρολίνα|साउथ कैरोलाइना|דרום קרוליינה
South Dakota|Dakota del Sur|Dakota do Sul/a|Dakota du Sud/m|South Dakota|Dakota Selatan|Южная Дакота|Νότια Ντακότα|साउथ डकोटा|דרום דקוטה
Tennessee|Tennessee|Tennessee/o|Tennessee/m|Tennessee|Tennessee|Теннесси|Τενεσί|टेनेसी|טנסי
Texas|Texas|Texas/o|Texas/m|Texas|Texas|Техас|Τέξας|टेक्सस|טקסס
Utah|Utah|Utah/|Utah/m|Utah|Utah|Юта|Γιούτα|यूटा|יוטה
Vermont|Vermont|Vermont/|Vermont/m|Vermont|Vermont|Вермонт|Βερμόντ|वर्मोंट|ורמונט
Virginia|Virginia|Virgínia/a|Virginie/f|Virginia|Virginia|Виргиния|Βιρτζίνια|वर्जीनिया|וירג'יניה
Washington|el estado de Washington|estado de Washington/o|dans l'État de Washington;de l'État de Washington;de l'État de Washington|im Bundesstaat Washington;aus dem Bundesstaat Washington;an den Bundesstaat Washington|negara bagian Washington|Вашингтон|Ουάσινγκτον|वॉशिंगटन राज्य|במדינת וושינגטון;ממדינת וושינגטון;במדינת וושינגטון
West Virginia|Virginia Occidental|Virgínia Ocidental/a|Virginie-Occidentale/f|West Virginia|Virginia Barat|Западная Виргиния|Δυτική Βιρτζίνια|वेस्ट वर्जीनिया|מערב וירג'יניה
Wisconsin|Wisconsin|Wisconsin/|Wisconsin/m|Wisconsin|Wisconsin|Висконсин|Ουισκόνσιν|विस्कॉन्सिन|ויסקונסין
Wyoming|Wyoming|Wyoming/|Wyoming/m|Wyoming|Wyoming|Вайоминг|Ουαϊόμινγκ|वायोमिंग|ויומינג
`;

const LANGS = ['es', 'pt', 'fr', 'de', 'id', 'ru', 'el', 'hi', 'he'];
const FR_VOWEL = /^[AEIOUÂÉÈÊÎÏÔÛÜaeiouâéèêîïôûü]/;
// Greek keeps the final ν of τη(ν)/το(ν) before a vowel and these consonants.
const EL_KEEP_N = /^(?:[αεηιουωάέήίόύώΑΕΗΙΟΥΩΆΈΉΊΌΎΏκπτξψΚΠΤΞΨ]|μπ|ντ|γκ|τσ|τζ|Μπ|Ντ|Γκ|Τσ|Τζ)/;

const triple = (cell) => {
  const [inn, from, withh] = cell.split(';');
  return { in: inn, from, with: withh };
};

const RULES = {
  es(cell) {
    if (cell.includes(';')) return triple(cell);
    const de = /^el /.test(cell) ? 'del ' + cell.slice(3) : 'de ' + cell;
    return { in: 'en ' + cell, from: de, with: 'con ' + cell };
  },
  pt(cell) {
    if (cell.includes(';')) return triple(cell);
    const [name, art = ''] = cell.split('/');
    const em = { a: 'na', o: 'no', as: 'nas', os: 'nos', '': 'em' }[art];
    const de = { a: 'da', o: 'do', as: 'das', os: 'dos', '': 'de' }[art];
    const com = art ? `com ${art}` : 'com';
    return { in: `${em} ${name}`, from: `${de} ${name}`, with: `${com} ${name}` };
  },
  fr(cell) {
    if (cell.includes(';')) {
      const t = triple(cell);
      return { ...t, from: 'originaire ' + t.from };
    }
    const [name, kind] = cell.split('/');
    const v = FR_VOWEL.test(name);
    let f;
    if (kind === 'f') f = { in: `en ${name}`, from: v ? `d'${name}` : `de ${name}`, with: v ? `de l'${name}` : `de la ${name}` };
    else if (kind === 'm') f = v ? { in: `en ${name}`, from: `d'${name}`, with: `de l'${name}` } : { in: `au ${name}`, from: `du ${name}`, with: `du ${name}` };
    else if (kind === 'p') f = { in: `aux ${name}`, from: `des ${name}`, with: `des ${name}` };
    else if (kind === 'i') f = { in: `à ${name}`, from: v ? `d'${name}` : `de ${name}`, with: v ? `d'${name}` : `de ${name}` };
    else throw new Error(`fr: no kind for ${cell}`);
    return { ...f, from: 'originaire ' + f.from };
  },
  de(cell) {
    if (cell.includes(';')) return triple(cell);
    const [name, g = 'n'] = cell.split('/');
    return {
      n: { in: `in ${name}`, from: `aus ${name}`, with: `an ${name}` },
      m: { in: `im ${name}`, from: `aus dem ${name}`, with: `an den ${name}` },
      f: { in: `in der ${name}`, from: `aus der ${name}`, with: `an die ${name}` },
      p: { in: `in den ${name}`, from: `aus den ${name}`, with: `an die ${name}` },
    }[g];
  },
  id(cell) {
    if (cell.includes(';')) return triple(cell);
    return { in: `di ${cell}`, from: `dari ${cell}`, with: `dengan ${cell}` };
  },
  ru(cell) {
    if (!cell.includes(';')) throw new Error(`ru needs three forms: ${cell}`);
    return triple(cell);
  },
  el(cell) {
    if (cell.includes(';')) return triple(cell);
    const [name, g] = cell.split('/');
    const n = EL_KEEP_N.test(name) ? 'ν' : '';
    const art = { f: 'τη' + n, m: 'το' + n, n: 'το', fp: 'τις', mp: 'τους', np: 'τα' }[g];
    if (!art) throw new Error(`el: no gender for ${cell}`);
    return { in: `σ${art} ${name}`, from: `από ${art} ${name}`, with: `με ${art} ${name}` };
  },
  hi(cell) {
    if (cell.includes(';')) return triple(cell);
    return { in: `${cell} में`, from: `${cell} का`, with: cell };
  },
  he(cell) {
    if (cell.includes(';')) return triple(cell);
    const def = cell.startsWith('=');
    const name = def ? cell.slice(1) : cell;
    const join = (p, word) => (/^[A-Za-z0-9]/.test(word) ? `${p}-${word}` : p + word);
    const bare = def ? name.slice(1) : name; // ב + ה… is written ב…
    return { in: join('ב', bare), from: join('מ', name), with: join('ב', bare) };
  },
};

// States are "the state of X" in Russian and Greek, so the name never declines.
const STATE_RULES = {
  ...RULES,
  ru: (name) => ({ in: `в штате ${name}`, from: `из штата ${name}`, with: `со штатом ${name}` }),
  el: (name) => ({ in: `στην πολιτεία ${name}`, from: `από την πολιτεία ${name}`, with: `με την πολιτεία ${name}` }),
};

export const PLACES = new Map();
function load(block, rules) {
  for (const line of block.trim().split('\n')) {
    const [en, ...cells] = line.split('|');
    if (cells.length !== LANGS.length) throw new Error(`places: ${en} has ${cells.length} languages`);
    const row = {};
    cells.forEach((cell, i) => { row[LANGS[i]] = rules[LANGS[i]](cell); });
    if (PLACES.has(en)) throw new Error(`places: ${en} twice`);
    PLACES.set(en, row);
  }
}
load(COUNTRIES, RULES);
load(STATES, STATE_RULES);
