// Cities GeoNames' list of towns leaves out, though Wikidata has them as cities
// of their own: El Alto (which GeoNames counts as part of La Paz), São Gonçalo,
// Siheung. tools/build-data.mjs adds them to the atlas. Inhabitants and places as
// Wikidata has them; those it gives no number for are in tools/more-places.mjs.
//
// name | country | US state | inhabitants | latitude | longitude | Wikidata item |
// how many other names it has there (that stands for how well known it is) | other names
const LIST = `
El Alto|BO||885000|-16.5|-68.16|Q30996|28|
São Gonçalo|BR||897000|-22.83|-43.05|Q83114|24|
Seberang Perai|MY||816000|5.41|100.37|Q1861984|14|Province Wellesley;Butterworth-Seberang Perai
Siheung|KR||514000|37.38|126.8|Q42113|14|Siheung-si
Paju|KR||521000|37.83|126.82|Q42153|18|Paju-si
Sacheon|KR||113000|35.23|128.36|Q42100|12|Sacheon-si;Sachon
Luque|PY||260000|-25.27|-57.49|Q946497|14|
Soka|JP||251000|35.83|139.81|Q734442|14|Sōka
Shunan|JP||138000|34.06|131.81|Q643929|14|Shūnan
Daito|JP||119000|34.71|135.62|Q386668|14|Daitō
Konosu|JP||117000|36.07|139.52|Q734541|14|Kōnosu
Higashiomi|JP||112000|35.11|136.21|Q240891|14|Higashiōmi
Muttrah|OM||231000|23.62|58.57|Q1166791|14|Matrah
Kimchaek|KP||207000|40.67|129.2|Q714873|14|Songjin;Kimch'aek
Huichon|KP||168000|40.17|126.27|Q698719|12|Huich'on
Karadeniz Ereğli|TR||176000|41.28|31.42|Q1012887|14|Ereğli;Heraclea Pontica
Temperley|AR||121000|-34.77|-58.38|Q596012|10|
Ramos Mejía|AR||120000|-34.65|-58.57|Q2076464|10|
Bernal|AR||110000|-34.7|-58.28|Q822196|10|
González Catán|AR||238000|-34.77|-58.65|Q994917|10|
Ciudad de la Costa|UY||112000|-34.82|-55.95|Q869403|14|
Seiyun|YE||120000|15.97|48.78|Q2320876|14|Say'un;Saywun;Sayoun
Uttarpara|IN||159000|22.67|88.35|Q2317215|10|Uttarpara Kotrung
Champdani|IN||111000|22.8|88.37|Q857746|8|
Chatham-Kent|CA||104000|42.4|-82.18|Q113464|12|Chatham
Kaskelen|KZ||58400|43.2|76.63|Q2121478|10|Qaskeleng
Zarafshan|UZ||54300|41.57|64.2|Q147697|12|Zarafshon
Barawa|SO||32800|1.11|44.03|Q613246|14|Brava;Barawe
Ras Lanuf|LY||13300|30.59|18.42|Q58462|12|Ra's Lanuf
Rödermark|DE||28900|49.98|8.83|Q569688|8|
`;
export const EXTRA_CITIES = LIST.trim().split('\n').map((l) => {
  const [name, countrycode, admin1code, population, latitude, longitude, q, otherNames, names] = l.split('|');
  return {
    name, countrycode, admin1code, population: +population, latitude: +latitude, longitude: +longitude, q,
    otherNames: +otherNames, alternatenames: names ? names.split(';') : [],
  };
});
