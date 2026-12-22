"""Bake map/data/genova.js and map/data/relief.webp from the cache filled by fetch_map.py.

  python map/tools/bake_map.py [CACHE_DIR]      (needs numpy, Pillow, scipy and shapely)

Everything is written in half-metre steps east (x) and south (y) of ORIGIN. The page converts
latitude and longitude with the same two factors, so a story sits exactly on its own footprint.
"""
import json, math, os, re, sys
from collections import defaultdict

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import linemerge, polygonize, unary_union

from fetch_map import DEFAULT_CACHE, EAST, NORTH, SOUTH, WEST, ZOOM

CACHE = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_CACHE
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
LAT0, LON0 = 44.410, 8.922
STEP = .5
MY = 111132.92 - 559.82 * math.cos(2 * math.radians(LAT0)) + 1.175 * math.cos(4 * math.radians(LAT0))
MX = 111412.84 * math.cos(math.radians(LAT0)) - 93.5 * math.cos(3 * math.radians(LAT0))


def xy(lat, lon):
    return (lon - LON0) * MX, (LAT0 - lat) * MY


X0, Y0 = xy(NORTH, WEST)
X1, Y1 = xy(SOUTH, EAST)
FRAME = box(X0, Y0, X1, Y1)
# The stories sit in this window; outlines outside it are drawn more coarsely.
CORE = box(*xy(44.424, 8.895), *xy(44.398, 8.948))

# Footprints tinted on the map: (OSM type, id).
STORIES = {
    ('way', 187939884),       # Porta Soprana
    ('way', 34886346),        # cloister of Sant'Andrea
    ('way', 41677804),        # S 518 Nazario Sauro
    ('relation', 1524221),    # Palazzo Rosso
    ('relation', 19515124),   # La Lanterna
    ('way', 22969154), ('way', 22969165),  # Il Bigo and its lift
    ('way', 23515010),        # Mercato del Carmine
}
STORY_POINTS = [(44.4120153, 8.9396012)]  # Via Palestro 10, former British Consulate
STORY_LINE = 157856308                    # Ascensore Montegalletto
# District names by OSM node, with the zoom rank at which they appear; stations use rank 0.
PLACES = {
    256586329: 1, 256629829: 1, 258337063: 1, 3509724410: 1, 256599237: 1, 256587526: 1, 258337134: 1, 256599637: 1,
    3791130228: 2, 3508603784: 2, 3508603785: 2, 3731610686: 2, 3499722988: 2,
    3503058711: 3, 3030831271: 3, 3503058712: 3, 3503062774: 3, 4085289705: 3, 3508592134: 3,
}
STATIONS = {1777874067: 'Stazione Principe', 36899984: 'Stazione Brignole'}
SKIP_NAMES = re.compile(r'Sottopasso|Svincolo|Galleria|Sopraelevata')


def load(name):
    with open(os.path.join(CACHE, name + '.json'), encoding='utf8') as f:
        return json.load(f)['elements']


def points(geometry):
    return [xy(p['lat'], p['lon']) for p in geometry if p]


def shape(e):
    """Area of a closed way or multipolygon relation."""
    if e['type'] == 'way':
        pts = points(e.get('geometry', []))
        return Polygon(pts).buffer(0) if len(pts) > 3 and pts[0] == pts[-1] else None
    if e['type'] != 'relation':
        return None
    rings = {'outer': [], 'inner': []}
    for m in e.get('members', []):
        if m.get('geometry') and m.get('role') in ('outer', 'inner', ''):
            rings[m['role'] or 'outer'].append(LineString(points(m['geometry'])))
    outer = unary_union(list(polygonize(unary_union(rings['outer'])))) if rings['outer'] else None
    if outer is None or outer.is_empty:
        return None
    if rings['inner']:
        outer = outer.difference(unary_union(list(polygonize(unary_union(rings['inner'])))))
    return outer


def polygons(g):
    if g.is_empty:
        return []
    return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if isinstance(p, Polygon)]


def ring(pts, close=True):
    q = [(round(x / STEP), round(y / STEP)) for x, y in pts]
    q = [p for i, p in enumerate(q) if i == 0 or p != q[i - 1]]
    if close and len(q) > 1 and q[0] == q[-1]:
        q.pop()
    if len(q) < (3 if close else 2):
        return ''
    out = f'M{q[0][0]} {q[0][1]}l'
    moves = [(b[0] - a[0], b[1] - a[1]) for a, b in zip(q, q[1:])]
    out += ' '.join(f'{dx} {dy}' for dx, dy in moves).replace(' -', '-')
    return out + ('z' if close else '')


def area_path(g, tolerance, smallest=0):
    out = []
    for p in polygons(g):
        if p.area < smallest:
            continue
        p = p.simplify(tolerance)
        for r in [p.exterior, *p.interiors]:
            if Polygon(r).area > max(smallest * .4, 4):
                out.append(ring(r.coords))
    return ''.join(out)


def line_path(g, tolerance):
    lines = g.geoms if hasattr(g, 'geoms') else [g]
    return ''.join(ring(line.simplify(tolerance).coords, False) for line in lines if line.length > 6)


# Land. OSM keeps land on the left of a coastline, so each face is tested against its nearest way.
shore = load('shore')
coast = [LineString(points(e['geometry'])) for e in shore if e.get('tags', {}).get('natural') == 'coastline']
faces = list(polygonize(unary_union([*[c.intersection(FRAME) for c in coast], FRAME.boundary])))
votes = defaultdict(float)
for line in coast:
    pts = list(line.coords)
    for a, b in zip(pts, pts[1:]):
        length = math.dist(a, b)
        if length < 2:
            continue
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        # y grows southwards, so the left-hand normal is (dy, -dx).
        nx, ny = (b[1] - a[1]) / length, -(b[0] - a[0]) / length
        for sign in (1, -1):
            probe = Point(mx + nx * sign * .5, my + ny * sign * .5)
            for i, f in enumerate(faces):
                if f.contains(probe):
                    votes[i] += sign * length
                    break
land = unary_union([f for i, f in enumerate(faces) if votes[i] > 0])
piers = []
for e in shore:
    tags = e.get('tags', {})
    if tags.get('man_made') not in ('pier', 'breakwater', 'groyne', 'quay'):
        continue
    g = shape(e)
    if g is None and e['type'] == 'way':
        g = LineString(points(e['geometry'])).buffer(2.5 if tags['man_made'] == 'breakwater' else 1.2)
    if g is not None:
        piers.append(g)
ground = unary_union([land, *piers]).intersection(FRAME)
water = [g for g in (shape(e) for e in shore if e.get('tags', {}).get('natural') == 'water') if g is not None]
ponds = unary_union(water).intersection(land).difference(unary_union(piers))

green = unary_union([g for g in (shape(e) for e in load('green')) if g is not None]).intersection(land)

buildings, stories = [], []
targets = [Point(*xy(*p)) for p in STORY_POINTS]
for e in load('buildings'):
    if e.get('tags', {}).get('building') in ('no', 'roof', 'greenhouse'):
        if (e['type'], e['id']) not in STORIES:
            continue
    g = shape(e)
    if g is None or g.is_empty:
        continue
    if (e['type'], e['id']) in STORIES or any(g.buffer(1).contains(t) for t in targets):
        stories.append(g)
    else:
        buildings.append(g)
known = {(e['type'], e['id']) for e in load('buildings')}
places = load('places')
for e in places:
    if (e['type'], e['id']) in STORIES - known:
        g = shape(e)
        if g is None and e.get('geometry'):
            g = LineString(points(e['geometry'])).buffer(1.5)
        if g is not None:
            stories.append(g)
stories = unary_union(stories)
near = unary_union([b.buffer(.25, join_style='mitre') for b in buildings if b.intersects(CORE)]).difference(stories)
far = unary_union([b.buffer(.6, join_style='mitre') for b in buildings if not b.intersects(CORE)]).intersection(FRAME)

CLASS = {'motorway': 0, 'trunk': 0, 'primary': 0, 'secondary': 0, 'tertiary': 1, 'unclassified': 1, 'residential': 1,
         'living_street': 1, 'pedestrian': 1, 'footway': 2, 'steps': 2}
lines, squares, rail, named = [[], [], []], [], [], defaultdict(list)
for e in load('streets'):
    tags, pts = e.get('tags', {}), points(e.get('geometry', []))
    if len(pts) < 2:
        continue
    line = LineString(pts)
    if tags.get('name') and tags.get('highway') and tags['highway'] != 'footway' and not SKIP_NAMES.search(tags['name']):
        named[tags['name']].append(line)
    if tags.get('tunnel') or tags.get('indoor') or tags.get('covered') == 'yes' or tags.get('footway') in ('crossing', 'sidewalk'):
        continue
    if tags.get('railway'):
        if not tags.get('service'):
            rail.append(line)
        continue
    if tags.get('area') == 'yes' and pts[0] == pts[-1] and len(pts) > 3:
        squares.append(Polygon(pts).buffer(0))
        continue
    level = CLASS[tags['highway'].replace('_link', '')]
    if level == 2 and not line.intersects(CORE):
        continue
    lines[level].append(line)
squares += [g for g in (shape(e) for e in places if e.get('tags', {}).get('place') == 'square') if g is not None]
lift = next(LineString(points(e['geometry'])) for e in places if e['type'] == 'way' and e['id'] == STORY_LINE)


def merged(group):
    joined = unary_union(group).intersection(FRAME)
    return linemerge(joined) if joined.geom_type == 'MultiLineString' else joined


# Street names: the straightest long run of each street carries its label.
labels = []
for name, group in named.items():
    joined = merged(group)
    runs = list(joined.geoms) if hasattr(joined, 'geoms') else [joined]
    best = None
    for run in runs:
        for size in (240, 160, 100, 60):
            for start in np.arange(0, max(run.length - size, 0) + 1, 12):
                if run.length < size:
                    break
                a, m, b = (run.interpolate(start + size * k) for k in (0, .5, 1))
                chord = a.distance(b)
                bend = m.distance(LineString([a, b]))
                if chord > size * .985 and bend < size * .03 and (best is None or size > best[0]):
                    best = (size, m, math.degrees(math.atan2(b.y - a.y, b.x - a.x)))
            if best and best[0] >= size:
                break
    if best and CORE.contains(best[1]):
        size, m, angle = best
        angle = angle - 180 if angle > 90 else angle + 180 if angle < -90 else angle
        labels.append([name, round(m.x / STEP), round(m.y / STEP), round(angle), size])
labels.sort(key=lambda s: -s[4])

# Relief: hillshade as a dark/light veil, transparent where the ground is flat.
n = 2 ** ZOOM
tiles = [re.match(rf'terrarium-{ZOOM}-(\d+)-(\d+)\.png$', f) for f in os.listdir(CACHE)]
tiles = [(int(m[1]), int(m[2])) for m in tiles if m]
tx, ty = min(t[0] for t in tiles), min(t[1] for t in tiles)
wide, high = max(t[0] for t in tiles) - tx + 1, max(t[1] for t in tiles) - ty + 1
grid = np.zeros((high * 256, wide * 256))
for x, y in tiles:
    rgb = np.asarray(Image.open(os.path.join(CACHE, f'terrarium-{ZOOM}-{x}-{y}.png')).convert('RGB'), float)
    grid[(y - ty) * 256:(y - ty + 1) * 256, (x - tx) * 256:(x - tx + 1) * 256] = rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768
CELL = 7.
cols, rows = int((X1 - X0) / CELL), int((Y1 - Y0) / CELL)
gx, gy = np.meshgrid(X0 + (np.arange(cols) + .5) * CELL, Y0 + (np.arange(rows) + .5) * CELL)
lat, lon = LAT0 - gy / MY, LON0 + gx / MX
px = ((lon + 180) / 360 * n - tx) * 256 - .5
py = ((1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n - ty) * 256 - .5
height = gaussian_filter(map_coordinates(grid, [py, px], order=1, mode='nearest'), 1.6)
dy, dx = np.gradient(height, CELL)
nx, ny, nz = -dx * 1.3, -dy * 1.3, np.ones_like(dx)
size = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2)
sun = np.array([-.55, -.55, .63])  # from the north-west, as on printed relief maps
light = (nx * sun[0] + ny * sun[1] + nz * sun[2]) / size - sun[2]
veil = np.zeros((rows, cols, 4), np.uint8)
veil[..., :3] = np.where(light[..., None] < 0, (52, 62, 58), (255, 252, 240))
veil[..., 3] = np.clip(np.abs(light) * np.where(light < 0, 235, 330), 0, 190) * np.clip(height / 12, 0, 1)
Image.fromarray(veil).save(os.path.join(OUT, 'relief.webp'), quality=58, alpha_quality=88, method=6)

districts = []
for e in places:
    if e['type'] == 'node' and (e['id'] in PLACES or e['id'] in STATIONS):
        x, y = xy(e['lat'], e['lon'])
        districts.append([STATIONS.get(e['id'], e['tags']['name']), round(x / STEP), round(y / STEP), PLACES.get(e['id'], 0)])
districts.sort(key=lambda d: d[3])

data = {
    'lat0': LAT0, 'lon0': LON0, 'mx': round(MX, 3), 'my': round(MY, 3), 'step': STEP,
    'frame': [round(v / STEP) for v in (X0, Y0, X1, Y1)],
    'land': area_path(ground, .6, 20),
    'ponds': area_path(ponds, 1, 60),
    'green': area_path(green, 1.6, 250),
    'squares': area_path(unary_union(squares).intersection(land), .8, 60),
    'near': area_path(near, .5, 25),
    'far': area_path(far, 2.2, 90),
    'stories': area_path(stories, .2),
    'lift': line_path(lift, .3),
    'rail': line_path(merged(rail), 1.2),
    'roads': [line_path(merged(lines[0]), .8), line_path(merged(lines[1]), 1), line_path(merged(lines[2]), 1)],
    'names': labels,
    'places': districts,
}
target = os.path.join(OUT, 'genova.js')
with open(target, 'w', encoding='utf8', newline='\n') as f:
    f.write('// Baked by map/tools/bake_map.py. Map data © OpenStreetMap contributors (ODbL).\n')
    f.write('window.GENOVA_MAP = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
for key, value in data.items():
    if isinstance(value, (str, list)):
        print(key, len(json.dumps(value)))
print('names', len(labels), [s[0] for s in labels[:30]])
print('genova.js', os.path.getsize(target), 'relief', os.path.getsize(os.path.join(OUT, 'relief.webp')), (cols, rows))
