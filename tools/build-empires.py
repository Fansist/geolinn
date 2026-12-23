#!/usr/bin/env python3
"""Builds the shapes and maps of the Lost empires rounds:

  data/empires.json            which states can be asked for, and how
  data/empires/shapes-N.json   their outlines, 12 states to a file
  data/empires/<year>.json     the world in one year, every state a shape to tap

  python3 tools/build-empires.py --geo <borders.jsonl or .geojson> [--years 1279,1460]

The borders come from Cliopatria (Seshat Global History Databank, CC BY 4.0,
https://github.com/Seshat-Global-History-Databank/cliopatria): one feature per
state and period, with Name, FromYear, ToYear and Area. The files in data/ were
made from a copy with corrections and gaps filled in; its features carry a
"Years" list, the years they count in, which wins over FromYear and ToYear.

tools/empires.txt is the hand-picked list of states. Needs shapely 2.1 or newer.
"""
import argparse, collections, glob, json, math, multiprocessing, os, re

import numpy as np
import shapely
from shapely.geometry import MultiPolygon, Polygon, shape

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ap = argparse.ArgumentParser()
ap.add_argument('--geo', required=True)
ap.add_argument('--years')
args = ap.parse_args()

# The years with a map, chosen so that every state on the list is on one of them near its best.
YEARS = [-2300, -1300, -750, -560, -500, -323, -218, -50, 117, 250, 268, 396, 480, 526, 565, 610, 650, 740, 800,
         900, 1000, 1090, 1135, 1180, 1212, 1279, 1300, 1346, 1402, 1460, 1497, 1530, 1600, 1648, 1700, 1750, 1783,
         1812, 1822, 1836, 1861, 1885, 1914, 1925, 1938, 1960, 1980]
COLOURS = 6      # map colours; css/style.css has them for the light and the dark theme
PER_FILE = 12    # outlines in one file
MAX_TAPS = 3     # years a state can be asked for on the map
MIN_TAP = 0.6    # square map units: anything smaller can't be found in half a minute
BORDER = 0.2     # how far a border may move when it is simplified, in map units (about 8 km)
SPECK = 0.16     # pieces of a state smaller than this go to the state around them
THIN = 0.34      # land without a state narrower than twice this is only a coast drawn differently
RAD = math.pi / 180
KM = 6371.0

# From easy to hard: a daily's first round takes a state from the first seventh
# of the list, its last round one from the last. The first two levels are picked
# by hand; the rest go by fame (how many Wikipedias have an article), which
# overrates some ancient peoples and underrates some states everyone has heard of.
LEVELS = [
    '''Soviet Union|Ottoman Empire|Roman Empire|Byzantine Empire|Holy Roman Empire|Nazi Germany|Yugoslavia|Czechoslovakia
East Germany|West Germany|Qing dynasty|Russian Empire|Austria–Hungary|Mongol Empire|Inca Empire|Aztec Empire|Maya civilization
Prussia|German Empire|Roman Republic|Mughal Empire|British Raj|British Empire|Spanish Empire|Empire of Japan
Confederate States of America|Achaemenid Empire|Kingdom of Scotland|Kingdom of England|First French Empire|Western Roman Empire
South Vietnam|North Vietnam|Republic of Texas|Ming dynasty|Han dynasty|Macedonia|Ancient Carthage|New Kingdom of Egypt
Papal States|Republic of Venice|Serbia and Montenegro|Kingdom of France|Polish–Lithuanian Commonwealth|Portuguese Empire
Kingdom of Hawaiʻi|Mali Empire|Austrian Empire''',
    '''Weimar Republic|Sasanian Empire|Parthian Empire|Abbasid Caliphate|Umayyad Caliphate|Rashidun Caliphate|Seleucid Empire
Ptolemaic Kingdom|Golden Horde|Tang dynasty|Song dynasty|Yuan dynasty|Qin dynasty|Khmer Empire|Gupta Empire|Maurya empire
Timurid Empire|Safavid Iran|Kievan Rus'|Kalmar Union|Babylonia|Assyrian Empire|Akkadian Empire|Sumer|Indus Valley Civilization
Hunnic Empire|Carolingian Empire|Francia|Kingdom of Jerusalem|Gran Colombia|French Indochina|Joseon|Kingdom of Castile
Crown of Aragon|Kingdom of Hungary|Old Kingdom of Egypt|Kingdom of Wessex|Zulu Kingdom|Tsardom of Russia|United Arab Republic
Delhi Sultanate|Maratha Empire|Emirate of Granada|Swedish Empire|Danelaw|Kingdom of Sardinia|Kingdom of the Two Sicilies
Second Polish Republic|Phoenicia|Kingdom of Bavaria''',
]
BETTER_KNOWN = '''Ghana Empire|Songhai Empire|Kingdom of Kongo|Ashanti Empire|Crown of Castile|Orange Free State|Cape Colony|Duchy of Normandy
New Netherland|Angevin Empire|Duchy of Burgundy|Sikh Empire|Kingdom of Bohemia|First Bulgarian Empire|Majapahit|Kingdom of Kush
Free City of Danzig|Federal Republic of Central America|First Mexican Empire|French West Africa|German East Africa|Denmark–Norway
Union between Sweden and Norway|Caliphate of Córdoba|Mycenaean Greece|Grand Principality of Moscow|Habsburg monarchy
Kingdom of Romania|Tibet|Tibetan Empire|Oyo Empire|Sokoto Caliphate|Kingdom of Kush|Kingdom of Aksum|Novgorod Republic
Vijayanagara Empire|Anglo-Egyptian Sudan|Duchy of Brittany|Kingdom of Poland|Zaporozhian Cossacks|Independent State of Croatia
Yemen Arab Republic|South Yemen|Kingdom of Georgia|Kazakh Khanate|French Mandate for Syria and the Lebanon'''
LESS_KNOWN = '''Hatti|Urartu|Mitanni|Elam|Etruscans|Lydia|Phrygia|Shang dynasty|Zhou dynasty|Kushan Empire|Khazar Khaganate|Latin Empire
Sui dynasty|Silla|Xiongnu|Volga Bulgaria|Kingdom of Numidia|Hephthalites|Indo-Greek Kingdoms|Caucasian Albania|Kingdom of Iberia
Siberian Khanate|Galatia|Qara Qoyunlu|Aq Qoyunlu|Aghlabids|Great Moravia|Grand Principality of Vladimir|Baekje|Khanate of Qazan'''
names = lambda text: [n.strip() for n in text.replace('\n', '|').split('|')]
LEVELS = [set(names(l)) for l in LEVELS]
BETTER_KNOWN, LESS_KNOWN = set(names(BETTER_KNOWN)), set(names(LESS_KNOWN))


def ease(st):
    n = st['name']
    level = next((i for i, l in enumerate(LEVELS) if n in l), len(LEVELS))
    return (len(LEVELS) - level) * 1000 + st['fame'] + 7 * (n in BETTER_KNOWN) - 9 * (n in LESS_KNOWN)


# Halves of a country: its modern name is a nudge there, not an answer.
HALVES = {'East Germany', 'West Germany', 'North Vietnam', 'South Vietnam', 'South Yemen', 'Yemen Arab Republic'}
# The same state, or the usual name for it, under another entry of the atlas: also right.
SAME = {
    'Prussia': ['Kingdom of Prussia'],
    'Achaemenid Empire': ['Persian Empire'],
    'Old Kingdom of Egypt': ['Ancient Egypt'],
    'New Kingdom of Egypt': ['Ancient Egypt'],
    'First Bulgarian Empire': ['Bulgarian Empire'],
    'Second Bulgarian Empire': ['Bulgarian Empire'],
    'Seljuk Empire': ['Seljuk dynasty'],
    'Khwarazmian Empire': ['Khwarazm'],
    'Tibetan Empire': ['Tibet'],
    'Danelaw': ['Vikings'],
    'First Turkic Khaganate': ['Göktürks'],
    'Yugoslavia': ['Socialist Federal Republic of Yugoslavia', 'Kingdom of Yugoslavia'],
    'Czechoslovakia': ['Czechoslovak Socialist Republic'],
    'German Empire': ['German Reich'],
    'Nazi Germany': ['German Reich'],
    'Weimar Republic': ['German Reich'],
    'Roman Empire': ['Ancient Rome'],
    'Roman Republic': ['Ancient Rome'],
    'Kingdom of Kush': ['Meroë'],
    'Soviet Union': ['Russian Soviet Federative Socialist Republic'],
    'Mycenaean Greece': ['Ancient Greece'],
    'Assyrian Empire': ['Neo-Assyrian Empire'],
    'Babylonia': ['Neo-Babylonian Empire'],
    'Neo-Babylonian Empire': ['Babylonia'],
}
# Nothing but small islands: the round says so.
ISLANDS = {'Kingdom of Hawaiʻi'}

norm = lambda s: ' '.join(re.sub(r"[()\-–—.,'’ʻ]", ' ', (s or '').lower()).split())


# ---------------------------------------------------------------- the map projection (js/geo.js)
X_MAX, Y_MAX, SCALE = 2.7066297319215575, 1.3173627591574133, 1000 / (2 * 2.7066297319215575)


def equal_earth(a):
    t = np.arcsin(math.sqrt(3) / 2 * np.sin(a[:, 1] * RAD))
    t2 = t * t
    t6 = t2 ** 3
    x = a[:, 0] * RAD * np.cos(t) / (math.sqrt(3) / 2 * (1.340264 + 3 * -0.081106 * t2 + t6 * (7 * 0.000893 + 9 * 0.003796 * t2)))
    y = t * (1.340264 - 0.081106 * t2 + t6 * (0.000893 + 0.003796 * t2))
    return np.column_stack([(x + X_MAX) * SCALE, (Y_MAX - y) * SCALE])


def parts_of(g):
    """The polygons of any geometry."""
    if g is None or g.is_empty:
        return []
    if g.geom_type == 'Polygon':
        return [g]
    return [p for q in getattr(g, 'geoms', []) for p in parts_of(q)]


poly = lambda g: MultiPolygon(parts_of(g))
clean = lambda g: poly(shapely.make_valid(g))

# ---------------------------------------------------------------- inputs
world = json.load(open(ROOT + '/data/world.json'))
countries = {c['a2']: c for c in json.load(open(ROOT + '/data/countries.json'))}
H = json.load(open(ROOT + '/data/history.json'))['states']
C = {c: i for i, c in enumerate(H['cols'])}


def read_path(d):
    """The rings of a path of data/world.json (absolute M, relative l, z)."""
    out = []
    for sub in d.split('M')[1:]:
        n = [float(x) for x in re.findall(r'-?\d*\.?\d+', sub)]
        pts = [(n[0], n[1])]
        for i in range(2, len(n) - 1, 2):
            pts.append((round(pts[-1][0] + n[i], 1), round(pts[-1][1] + n[i + 1], 1)))
        if len(pts) > 2:
            out.append(pts)
    return out


modern = {a2: clean(shapely.union_all([clean(Polygon(r)) for r in read_path(d)])) for a2, d in world['countries'].items()}
LAND = shapely.union_all([g for a2, g in modern.items() if a2 != 'AQ'], grid_size=0.1)
# Hairlines between countries aren't lakes.
LAND = MultiPolygon([Polygon(p.exterior, [r for r in p.interiors if Polygon(r).area > 1.2]) for p in parts_of(LAND)])
shapely.prepare(LAND)

# ---------------------------------------------------------------- the list, and what the game calls every state
byname = collections.defaultdict(list)
for i, r in enumerate(H['rows']):
    byname[r[C['name']]].append(r)


def fits(r, year):
    """Did a former state of the game exist that year? Old dates differ between sources."""
    a, b = r[C['start']], r[C['end']]
    slack = 15 if year < 1500 else 3
    return (a is None or a - slack <= year) and (b is None or year <= b + slack)


states = []
for line in open(os.path.join(ROOT, 'tools/empires.txt'), encoding='utf8'):
    line = line.split('#')[0].strip()
    if not line:
        continue
    name, year, use, *names = [x.strip() for x in line.split('|')]
    only = [int(y) for y in use.split('@')[1].split(',')] if '@' in use else None
    use = use.split('@')[0]
    names = [x.strip() for x in (names[0].split(';') if names else [])] or [name]
    year = int(year)
    row = sorted(byname.get(name, []), key=lambda r: (not fits(r, year), -(r[C['fame']] or 0)))
    if not row:
        raise SystemExit(f'{name}: not a former state of the game')
    reach = re.search(r'r([\d.]+)', use)
    states.append(dict(name=name, year=year, outline='o' in use, tap='t' in use, only=only, reach=float(reach[1]) if reach else 0.3, keys={norm(x) for x in names}, row=row[0], fame=row[0][C['fame']] or 0))
listed = {s['name'] for s in states}
print(len(states), 'states on the list')

# The game's name for a state on the map: the list first, then any state of the game with that name or alias alive that year.
aliases = collections.defaultdict(list)
for r in H['rows']:
    for x in [r[C['name']], *(r[C['aliases']] or '').split('|')]:
        if x:
            aliases[norm(x)].append(r)


# Names the data gives in another language, or too formally.
ENGLISH = {norm(k): v for k, v in {
    'Algérie française': 'French Algeria', 'Colonia del Río de Oro': 'Río de Oro', 'Colonie du Dahomey et dépendances': 'French Dahomey',
    'Colonies belges': 'Belgian Congo', "Côte d'Ivoire française": 'French Ivory Coast', 'Guinée française': 'French Guinea', 'Guiné Portuguesa': 'Portuguese Guinea',
    'Chüzan': 'Chūzan', 'County of Blôis': 'County of Blois', 'County of Rosellón': 'County of Roussillon', 'Jesuit Reducciones': 'Jesuit reductions',
    'La Réunion': 'Réunion', 'Obock et Protectorats de la Côte des Somalis et des pays Dankils': 'French Somaliland', 'Província de Moçambique': 'Portuguese Mozambique',
    'Saguía el Hamra': 'Saguia el-Hamra', 'Somalia italiana': 'Italian Somalia', 'Territorio de Ifni': 'Ifni', 'Territorios Españoles del Golfo de Guinea': 'Spanish Guinea',
    "Ubwami bw'Urundi": 'Kingdom of Burundi', "Ubwami bw'u Rwanda": 'Kingdom of Rwanda', 'Закаспійская область': 'Transcaspia', 'Русский Туркестан': 'Russian Turkestan',
    'خدیویت مصر': 'Khedivate of Egypt', 'دار الكوتي': 'Dar al-Kuti', 'سلطنة الحواشب': 'Hawshabi Sultanate', 'سلطنة لحج': 'Sultanate of Lahej',
    'مشيخة العلوي': 'Alawi Sheikhdom', 'مشيخة الكويت': 'Sheikhdom of Kuwait', 'ولايت یمن': 'Yemen Vilayet', 'Siin': 'Kingdom of Sine',
    'Principality of Polotsky': 'Principality of Polotsk', 'Rostov principality': 'Principality of Rostov', 'Itza Mayans': 'Itza Maya', 'British Colonial Empire': 'British Empire',
    'Brazilian Republic': 'Brazil', 'Federated Republic of Brazil': 'Brazil', 'Unitary State of Brazil': 'Brazil', 'Argentine Republic': 'Argentina',
    'Federated Republic of Mexico': 'Mexico', 'Centralist Mexico': 'Mexico', 'Communist Cuba': 'Cuba', 'French Fifth Republic': 'France', 'Second Republic of Austria': 'Austria',
    'Third Hellenic Republic': 'Greece', 'Portuguese Republic': 'Portugal', 'Iraqi Republic': 'Iraq', 'Republic of the Congo (Leopoldville)': 'DR Congo',
    'Democratic Republic of the Sudan': 'Sudan', "Lao People's Democratic Republic": 'Laos', 'Cape Province': 'South Africa', 'Province of Natal': 'South Africa',
    'Transvaal Province': 'South Africa', 'Orange Free State Province': 'South Africa', 'Danish Magnates': 'Denmark', 'Burgundian Kingdom': 'Kingdom of Burgundy',
}.items()}
# Regions inside a country that the data lists as if they were states.
SKIP = {norm(x) for x in ['Andalucia', 'Extremadura', 'Comunidad Valenciana', 'Región de Murcia', 'Provincia de Murcia', 'Calabrie', 'Sicilia', 'Cyprus Condominium']}
modern_name = {}
for c in countries.values():
    for x in [c['name'], c.get('official'), *(c.get('aliases') or [])]:
        if x and len(x) > 3:
            modern_name.setdefault(norm(x), c['name'])
FORMAL = re.compile(r"^(?:(?:the|islamic|federal|arab|oriental|socialist|people s|democratic|united|cooperative) )*(?:republic|state|kingdom|commonwealth|sultanate|principality) of (?:the )?")


def called(key, given, year):
    key = norm(given)
    mine = [s for s in states if key in s['keys'] and fits(s['row'], year)]
    if mine:
        return mine[0]['name']
    rows = [r for r in aliases.get(key, []) if fits(r, year)]
    if rows:
        return max(rows, key=lambda r: ((norm(r[C['name']]) == key), r[C['fame']] or 0))[C['name']]
    given = ENGLISH.get(key, given)
    if key == 'republic of china':
        return 'China' if year < 1949 else 'Taiwan'
    if key == 'argentine confederation' and year > 1862:
        return 'Argentina'
    if year >= 1800:  # "Republic of Kenya" is simply Kenya
        given = modern_name.get(norm(given)) or modern_name.get(FORMAL.sub('', norm(given))) or given
    return given


features = []
with open(args.geo) as f:
    head = f.read(400)
    f.seek(0)
    rows = json.load(f)['features'] if '"FeatureCollection"' in head else (json.loads(line) for line in f if line.strip())
    for r in rows:
        p = r['properties']
        if p['Name'].startswith('(') or norm(p['Name']) in SKIP:  # a group of states, listed next to its members
            continue
        features.append(dict(name=p['Name'], key=norm(p['Name']), a=p['FromYear'], b=p['ToYear'], years=set(p['Years']) if p.get('Years') else None, geo=shape(r['geometry'])))
print(len(features), 'features')


def alive(year):
    return [f for f in features if (year in f['years'] if f['years'] is not None else f['a'] <= year <= f['b'])]


# ---------------------------------------------------------------- one year's map
flat_cache = {}


def flat(f):
    """A feature on the world map, cut to the coast the game draws."""
    k = id(f)
    if k not in flat_cache:
        g = shapely.transform(shapely.segmentize(clean(f['geo']), 0.75), equal_earth)
        flat_cache[k] = poly(shapely.intersection(clean(g), LAND, grid_size=0.01))
    return flat_cache[k]


def path_of(g, digits=1):
    """SVG path with relative lines, like data/world.json."""
    k = 10 ** digits
    num = lambda v: str(v // k) if v % k == 0 else ('%.*f' % (digits, v / k)).rstrip('0').rstrip('.')
    out = []
    for p in sorted(parts_of(g), key=lambda p: -p.area):
        for ring in [p.exterior, *p.interiors]:
            pts = []
            for x, y in ring.coords[:-1]:
                q = (round(x * k), round(y * k))
                if not pts or q != pts[-1]:
                    pts.append(q)
            while len(pts) > 1 and pts[0] == pts[-1]:
                pts.pop()
            if len(pts) < 3:
                continue
            seg = ' '.join(f'{num(b[0] - a[0])} {num(b[1] - a[1])}' for a, b in zip(pts, pts[1:]))
            out.append(f"M{num(pts[0][0])} {num(pts[0][1])}l{seg.replace(' -', '-')}z")
    return ''.join(out)


def year_map(year):
    groups = {}
    for f in alive(year):
        g = flat(f)
        if g.area < 0.02:
            continue
        name = called(f['key'], f['name'], year)
        groups.setdefault(name, []).append(g)
    full = {n: poly(shapely.union_all(gs)) if len(gs) > 1 else gs[0] for n, gs in groups.items()}
    order = sorted(full, key=lambda n: full[n].area)  # the smallest lies on top
    # The same ground under two names, a state and its dynasty: the better-known one stays.
    known = lambda n: (n in listed, max((r[C['fame']] or 0 for r in byname.get(n, [])), default=0))
    for i, a in enumerate(list(order)):
        for b in order[order.index(a) + 1:] if a in order else []:
            if full[b].area > full[a].area / 0.85:
                break
            # Not a motherland and its colony: what the bigger one has over is no more than ragged edges.
            if shapely.intersection(full[a], full[b]).area > 0.85 * shapely.union(full[a], full[b]).area and shapely.difference(full[b], full[a]).buffer(-0.35).area < 0.3:
                order.remove(min(a, b, key=known))
                if a not in order:
                    break
    # What is left to see of each one.
    seen, tree_geo = {}, []
    for n in order:
        g = full[n]
        above = [h for h in tree_geo if h.intersects(g)]
        if above:
            g = poly(shapely.difference(g, shapely.union_all(above), grid_size=0.01))
        if g.area >= 0.02:
            seen[n] = g
            tree_geo.append(g)
    names = list(seen)
    geos = [seen[n] for n in names]
    # Coasts are drawn a little differently in the two sources: thin strips of
    # land without a state go to the nearest one, triangle by triangle.
    free = poly(shapely.difference(LAND, shapely.union_all(geos), grid_size=0.01))
    core = free.buffer(-THIN).buffer(THIN * 1.15)
    strips = [p for p in parts_of(shapely.difference(free, core, grid_size=0.01)) if p.area > 0.001]
    tree = shapely.STRtree(geos)
    given = collections.defaultdict(list)
    for p in strips:
        if tree.query(p, predicate='dwithin', distance=0.05).size == 0:
            continue
        for tri in shapely.constrained_delaunay_triangles(shapely.segmentize(p, 0.5)).geoms:
            i = tree.nearest(tri.centroid)
            if tri.centroid.distance(geos[i]) < 1.2:
                given[i].append(tri)
    geos = [poly(shapely.union_all([g, *given[i]], grid_size=0.01)) if given[i] else g for i, g in enumerate(geos)]
    # One set of borders for everybody: cut the land along all of them, hand
    # every piece to its state, and only then make the borders simpler.
    lines = shapely.union_all([*[g.boundary for g in geos], LAND.boundary], grid_size=0.02)
    faces = [p for p in shapely.get_parts(shapely.polygonize([lines])) if p.area > 0]
    tree = shapely.STRtree(geos)
    owner = []
    for p in faces:
        pt = p.representative_point()
        hit = tree.query(pt, predicate='within')
        owner.append(int(min(hit, key=lambda i: geos[i].area)) if len(hit) else (-1 if LAND.contains(pt) else None))
    # Specks go to the neighbour they share the longest border with.
    ftree = shapely.STRtree(faces)
    for i, p in enumerate(faces):
        if owner[i] is None or (p.area > 0.06 and not p.buffer(-0.05).is_empty):
            continue
        best = collections.Counter()
        for j in ftree.query(p, predicate='touches'):
            if owner[j] is not None and owner[j] != owner[i]:
                best[owner[j]] += p.boundary.intersection(faces[j].boundary).length
        if best and (owner[i] == -1 or p.area < 0.02):
            owner[i] = best.most_common(1)[0][0]
    # So do specks made of several pieces: free cities and exclaves nobody could tap.
    for o in set(owner) - {None}:
        mine = [i for i, w in enumerate(owner) if w == o]
        for part in parts_of(shapely.coverage_union_all([faces[i] for i in mine])):
            if part.area > SPECK:
                continue
            best = collections.Counter()
            inside = {i for i in mine if part.covers(faces[i].representative_point())}
            for i in inside:
                for j in ftree.query(faces[i], predicate='touches'):
                    if j not in inside and owner[j] is not None:
                        best[owner[j]] += faces[i].boundary.intersection(faces[j].boundary).length
            if best and sum(best.values()) > 0.5 * part.length:  # not an island
                for i in inside:
                    owner[i] = best.most_common(1)[0][0]
    by = collections.defaultdict(list)
    for p, o in zip(faces, owner):
        if o is not None:
            by[o].append(p)
    ids = sorted(by, key=lambda o: (o == -1, -sum(p.area for p in by[o])))
    cover = [shapely.coverage_union_all(by[o]) for o in ids]
    cover = shapely.coverage_simplify(cover, BORDER, simplify_boundary=False)
    out = []
    for o, g in zip(ids, cover):
        if o == -1:
            continue
        ps = parts_of(g)
        big = max(p.area for p in ps)
        ps = [p for p in ps if p.area > min(0.03, big * 0.5)]
        out.append(dict(name=names[o], g=MultiPolygon(ps)))
    # Neighbours never share a colour: always next, the state with the fewest colours left (DSATUR).
    tree = shapely.STRtree([s['g'] for s in out])
    near = [set(tree.query(s['g'], predicate='dwithin', distance=0.12).tolist()) - {i} for i, s in enumerate(out)]
    used = collections.Counter()
    left = set(range(len(out)))
    while left:
        i = max(left, key=lambda i: (len({out[j]['c'] for j in near[i] if 'c' in out[j]}), len(near[i]), -i))
        left.remove(i)
        taken = collections.Counter(out[j]['c'] for j in near[i] if 'c' in out[j])
        out[i]['c'] = min(range(COLOURS), key=lambda c: (taken[c], used[c], c))
        used[out[i]['c']] += 1
        if taken[out[i]['c']]:
            print(f"{year}: {out[i]['name']} looks like a neighbour", flush=True)
    return out, full


# ---------------------------------------------------------------- outlines
def laea(lon0, lat0):
    s0, c0 = math.sin(lat0 * RAD), math.cos(lat0 * RAD)

    def f(a):
        l = (a[:, 0] - lon0) * RAD
        s, c = np.sin(a[:, 1] * RAD), np.cos(a[:, 1] * RAD)
        k = np.sqrt(2 / np.maximum(1e-9, 1 + s0 * s + c0 * c * np.cos(l)))
        return np.column_stack([KM * k * c * np.sin(l), -KM * k * (c0 * s - s0 * c * np.cos(l))])
    return f


def unlaea(lon0, lat0, x, y):
    rho = math.hypot(x, y) / KM
    if rho < 1e-9:
        return lon0, lat0
    c = 2 * math.asin(min(1, rho / 2))
    s0, c0 = math.sin(lat0 * RAD), math.cos(lat0 * RAD)
    X, Y = x / KM, -y / KM
    return lon0 + math.atan2(X * math.sin(c), rho * c0 * math.cos(c) - Y * s0 * math.sin(c)) / RAD, math.asin(math.cos(c) * s0 + Y * math.sin(c) * c0 / rho) / RAD


gap = lambda a, b: math.hypot(max(0, a[0] - b[2], b[0] - a[2]), max(0, a[1] - b[3], b[1] - a[3]))


def outline(geo, reach, size=1000, tol=2.2):
    """A state on its own map, like a country in data/shapes.json: centred on it, framed on the
    parts that make its familiar shape, the longer side 1000 units. Far-off parts are left out."""
    ps = sorted(parts_of(shapely.segmentize(clean(geo), 1.0)), key=lambda p: -p.area * math.cos(p.centroid.y * RAD))
    c = ps[0].envelope.centroid
    lon0, lat0 = c.x, c.y
    for turn in range(3):
        flats = sorted((shapely.transform(p, laea(lon0, lat0)) for p in ps), key=lambda p: -p.area)
        frame, picked, rest, main, more = list(flats[0].bounds), [flats[0]], flats[1:], flats[0].area, True
        while more:
            more = False
            rest.sort(key=lambda p: gap(p.bounds, frame))
            s = max(frame[2] - frame[0], frame[3] - frame[1])
            for p in rest:
                b = p.bounds
                grown = [min(frame[0], b[0]), min(frame[1], b[1]), max(frame[2], b[2]), max(frame[3], b[3])]
                wider = max(grown[2] - grown[0] - (frame[2] - frame[0]), grown[3] - grown[1] - (frame[3] - frame[1]))
                if gap(b, frame) > s * reach or (p.area < main * 0.004 and wider > s * 0.02):
                    continue
                picked.append(p)
                rest.remove(p)
                frame = grown
                more = True
                break
        if turn < 2:
            lon0, lat0 = unlaea(lon0, lat0, (frame[0] + frame[2]) / 2, (frame[1] + frame[3]) / 2)
    k = size / max(frame[2] - frame[0], frame[3] - frame[1])
    g = shapely.transform(MultiPolygon(picked), lambda a: np.column_stack([(a[:, 0] - frame[0]) * k, (a[:, 1] - frame[1]) * k]))
    ps = sorted(parts_of(shapely.simplify(shapely.union_all(parts_of(clean(g))), tol)), key=lambda p: -p.area)
    ps = [Polygon(p.exterior, [r for r in p.interiors if Polygon(r).area > 60]) for p in ps if p.area > min(16, ps[0].area * 0.02)]
    # The middle of the parts drawn.
    x, y = unlaea(lon0, lat0, *MultiPolygon(picked).centroid.coords[0])
    # Where it sits: the map is centred on lon0, lat0; one unit is 1/k km.
    return (x, y), [round((frame[2] - frame[0]) * k), round((frame[3] - frame[1]) * k), path_of(MultiPolygon(ps), 0), round(lon0, 3), round(lat0, 3), round(1 / k, 4), round(frame[0], 1), round(frame[1], 1)]


# ---------------------------------------------------------------- where a map question opens (js/geo.js, VIEWS)
VIEWS = {k: json.loads(v) for k, v in re.findall(r"^  '?([A-Z-]+)'?: (\[[-\d, ]+\]),$", open(ROOT + '/js/geo.js').read(), re.M)}


def view_box(v):
    w, n, e, s = v
    at = lambda lon, lat: equal_earth(np.array([[lon, lat]], float))[0]
    lats = [n, s, min(max(0, s), n)]
    return shapely.box(min(at(w, l)[0] for l in lats), at(0, n)[1], max(at(e, l)[0] for l in lats), at(0, s)[1])


view_boxes = sorted(((k, view_box(v)) for k, v in VIEWS.items()), key=lambda kv: kv[1].area)
view_for = lambda g: next((k for k, b in view_boxes if shapely.intersection(g, b).area >= g.area * 0.85), None)

# A modern country's name for a state named after it: "France" for the First French Empire.
ADJ = {'AT': 'Austrian', 'AM': 'Armenian', 'BA': 'Bosnian', 'BG': 'Bulgarian', 'BR': 'Brazilian', 'CN': 'Chinese', 'DE': 'German', 'DK': 'Danish', 'ES': 'Spanish', 'ET': 'Ethiopian', 'FR': 'French',
       'GB': 'British', 'GE': 'Georgian', 'GR': 'Greek', 'HR': 'Croatian', 'HU': 'Hungarian', 'IL': 'Israeli', 'IR': 'Persian', 'IT': 'Italian', 'JP': 'Japanese', 'LT': 'Lithuanian', 'MX': 'Mexican', 'NL': 'Dutch', 'PL': 'Polish',
       'PT': 'Portuguese', 'RO': 'Romanian', 'RS': 'Serbian', 'RU': 'Russian', 'SA': 'Saudi', 'SE': 'Swedish', 'TR': 'Turkish', 'BN': 'Bruneian', 'NO': 'Norwegian'}


def one_year(y):
    """Write one year's map; which states on the list can be asked for on it."""
    shapes, full = year_map(y)
    rows = [[s['name'], s['c'], [round(v, 1) for v in s['g'].bounds], path_of(s['g'])] for s in shapes]
    txt = json.dumps(dict(year=y, shapes=rows), ensure_ascii=False, separators=(',', ':'))
    open(f'{ROOT}/data/empires/{y}.json', 'w', encoding='utf8').write(txt)
    found = []
    for st in states:
        if not st['tap'] or not fits(st['row'], y) or st['name'] not in full or (st['only'] and y not in st['only']):
            continue
        g = full[st['name']]
        # Everything that lies inside it counts, its members and colonies too.
        ids = [i for i, s in enumerate(shapes) if s['name'] == st['name'] or shapely.intersection(s['g'], g).area >= s['g'].area * 0.6]
        area = sum(shapes[i]['g'].area for i in ids)
        if ids and area >= MIN_TAP:
            found.append((st['name'], (y, ids, view_for(shapely.union_all([shapes[i]['g'] for i in ids])), round(area, 1))))
    return y, len(shapes), len(txt), found


# The middle of states that lay all over the world, or had far-off islands, and have no outline.
HOME = {'British Empire': (-1.5, 52.8), 'Portuguese Empire': (-8, 39.6), 'New Netherland': (-74, 41.9)}


def main():
    out_dir = ROOT + '/data/empires'
    os.makedirs(out_dir, exist_ok=True)
    years = [int(y) for y in args.years.split(',')] if args.years else YEARS
    if not args.years:
        for f in glob.glob(out_dir + '/*.json'):
            os.remove(f)
    taps = collections.defaultdict(list)
    size = 0
    with multiprocessing.get_context('fork').Pool() as pool:
        for y, count, length, found in pool.imap(one_year, years):
            size += length
            for name, tap in found:
                taps[name].append(tap)
            print(y, count, 'states', length // 1000, 'KB', end='; ', flush=True)
    print('\nmaps:', size // 1000, 'KB')
    if args.years:
        return
    rows, packs, pack = [], [], {}
    listed = {st['name'] for st in states}
    known = {row[0] for row in H['rows']}
    for n in set().union(*LEVELS, BETTER_KNOWN, LESS_KNOWN, HALVES, ISLANDS, SAME) - listed:
        print('  not on the list:', n)
    for st in sorted(states, key=lambda s: (-ease(s), s['name'])):
        got = [f for f in alive(st['year']) if f['key'] in st['keys']]
        if not got:
            raise SystemExit(f"{st['name']}: not on the map of {st['year']}")
        geo = shapely.union_all([clean(f['geo']) for f in got])
        ee = poly(shapely.union_all([flat(f) for f in got]))
        # Other states of the game that covered the same ground that year: also right.
        also = set()
        for f in alive(st['year']):
            n = called(f['key'], f['name'], st['year'])
            if n == st['name'] or n in also or n not in byname:
                continue
            g = flat(f)
            if g.area and shapely.intersection(g, ee).area >= 0.75 * shapely.union(g, ee).area:
                also.add(n)
        for n in SAME.get(st['name'], ()):
            if n not in known:
                raise SystemExit(f'SAME: no state named {n}')
            also.add(n)
        # Modern countries in the same place: right if the state is named after one, else a nudge.
        ok, near = [], []
        for a2, m in modern.items():
            if a2 not in countries or not m.area:
                continue
            both = shapely.intersection(m, ee).area
            if both < 0.4 * m.area and both < 0.4 * ee.area:
                continue
            words = f" {norm(st['name'])} "
            named = any(f' {norm(x)} ' in words for x in [countries[a2]['name'], ADJ.get(a2, countries[a2]['name'])])
            (ok if named else near).append((both, a2))
        if len(ok) > 1 or st['name'] in HALVES:  # Denmark–Norway is neither Denmark nor Norway
            near, ok = near + ok, []
        order = lambda l: [a2 for _, a2 in sorted(l, reverse=True)]
        # Up to three years for the map, the ones nearest its outline first.
        t = sorted(taps[st['name']], key=lambda t: abs(t[0] - st['year']))[:MAX_TAPS] if st['tap'] else []
        file = None
        if st['outline']:
            if len(pack) == PER_FILE:
                packs.append(pack)
                pack = {}
            mid, pack[st['name']] = outline(geo, st['reach'])
            file = len(packs)
        if file is None and not t:
            print('  left out:', st['name'])
            continue
        # Its middle, for "Head 900 km east": of the outline drawn, without far-off colonies.
        if file is None:
            ps = parts_of(clean(geo))
            w = [p.area * math.cos(p.centroid.y * RAD) for p in ps]
            mid = HOME.get(st['name']) or [sum(a * c for a, c in zip(w, cs)) / sum(w) for cs in ([p.centroid.x for p in ps], [p.centroid.y for p in ps])]
        r = dict(n=st['name'], c=[round(v, 1) for v in mid], s=[st['row'][C['start']], st['row'][C['end']]], k=st['row'][C['conts']] or '')
        if st['name'] in ISLANDS:
            r['i'] = 1
        if file is not None:
            r.update(y=st['year'], p=file)
        if t:
            r['t'] = [[y, ids, v] if v else [y, ids] for y, ids, v, _ in t]
        for k, v in (('a', sorted(also)), ('ok', order(ok)), ('nr', order(near))):
            if v:
                r[k] = v
        rows.append(r)
    packs.append(pack)
    for i, p in enumerate(packs):
        json.dump(p, open(f'{out_dir}/shapes-{i}.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(dict(years=YEARS, states=rows), open(ROOT + '/data/empires.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print(len(rows), 'states:', sum('p' in r for r in rows), 'outlines in', len(packs), 'files,', sum('t' in r for r in rows), 'on the maps')


main()
