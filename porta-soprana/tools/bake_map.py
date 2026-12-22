"""Bake porta-soprana/data/map.js: the north-up site map drawn from the same survey as city.js.

  python porta-soprana/tools/bake_map.py [CACHE]

Uses the cache written by fetch_city.py. Coordinates stay in the story frame (metres, x east,
z south), so the SVG viewBox is the map extent itself and north is up without any transform.
Layers: CTC 2018 building footprints (UN_VOL), vehicle and pedestrian areas (AC_VEI, AC_PED),
stairs (PAR_AR), the gate, house and cloister footprints, and OpenStreetMap street names.
"""
import json, math, os, sqlite3, sys

import numpy as np
import shapely
from pyproj import Transformer
from shapely.geometry import LineString, Polygon, box
from shapely.ops import linemerge, unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    os.path.expanduser('~'), '.cache', 'genova-stories', 'porta-soprana')
OUT = os.path.join(HERE, '..', 'data', 'map.js')

OE, ON = 494782.11, 4916922.01
# x0, z0, width, height in metres; 200:152 like the other stories' map frames.
EXTENT = (-69.0, -70.0, 180.0, 136.8)
RESERVED = {'gate': (956, 1003, 971, 984, 980), 'house': (1019,), 'cloister': (1063,)}
RESERVED_FID = {f: k for k, v in RESERVED.items() for f in v}
FRAME = box(EXTENT[0], EXTENT[1], EXTENT[0] + EXTENT[2], EXTENT[1] + EXTENT[3])
CLIP = FRAME.buffer(4)


def gpkg(blob):
    b = bytes(blob)
    return shapely.from_wkb(b[8 + (0, 32, 48, 48, 64)[(b[3] >> 1) & 7]:])


def local(geom):
    def f(c):
        out = np.empty_like(c)
        out[:, 0] = c[:, 0] - OE
        out[:, 1] = ON - c[:, 1]
        return out
    return shapely.transform(shapely.force_2d(geom), f)


def polys(geom):
    if geom.is_empty:
        return []
    if geom.geom_type == 'Polygon':
        return [geom]
    return [g for g in getattr(geom, 'geoms', []) if g.geom_type == 'Polygon' and not g.is_empty]


def query(con, layer, cols=''):
    r = 20 + max(abs(EXTENT[0]), abs(EXTENT[1]), EXTENT[0] + EXTENT[2], EXTENT[1] + EXTENT[3])
    return con.execute(
        f'SELECT u.fid, u.geom{cols} FROM {layer} u JOIN rtree_{layer}_geom t ON u.fid = t.id '
        'WHERE t.maxx >= ? AND t.minx <= ? AND t.maxy >= ? AND t.miny <= ?',
        (OE - r, OE + r, ON - r, ON + r)).fetchall()


def path(geom, tol=.25):
    geom = geom.intersection(CLIP).simplify(tol, preserve_topology=True)
    out = []
    for p in polys(geom):
        for ring in [p.exterior, *p.interiors]:
            pts = list(ring.coords)[:-1]
            if len(pts) < 3:
                continue
            out.append('M' + 'L'.join(f'{x:.1f} {z:.1f}' for x, z in pts) + 'Z')
    return ''.join(out)


con2 = sqlite3.connect(os.path.join(CACHE, '02_IMMOBILI_ANTROPIZZAZIONI.gpkg'))
con1 = sqlite3.connect(os.path.join(CACHE, '01_VIABILITA_MOBILITA_E_TRASPORTI.gpkg'))

buildings, reserved = [], {k: [] for k in RESERVED}
for fid, blob, por in query(con2, 'UN_VOL', ', u.POR_NAME'):
    if por == 'sotterranea':
        continue
    geom = local(gpkg(blob)).buffer(0)
    if not geom.intersects(CLIP):
        continue
    (reserved[RESERVED_FID[fid]] if fid in RESERVED_FID else buildings).append(geom)
special = unary_union([g for v in reserved.values() for g in v])
blocks = unary_union(buildings).difference(special)

roads, walks, steps = [], [], []
for fid, blob, zon, liv in query(con1, 'AC_PED', ', u.ZON_NAME, u.LIV_NAME'):
    if liv != 'in sottopasso':
        (steps if zon == 'percorsi a gradinate' else walks).append(local(gpkg(blob)).buffer(0))
for fid, blob, liv, sed in query(con1, 'AC_VEI', ', u.LIV_NAME, u.SED_NAME'):
    if liv != 'in sottopasso' and sed != 'in galleria':
        roads.append(local(gpkg(blob)).buffer(0))
for fid, blob in query(con2, 'PAR_AR'):
    steps.append(local(gpkg(blob)).buffer(0))
road = unary_union(roads).difference(blocks)
walk = unary_union(walks).difference(blocks).difference(road)
stair = unary_union(steps).difference(blocks)

T84 = Transformer.from_crs(4326, 7791, always_xy=True)


def to_local(lon, lat):
    e, n = T84.transform(lon, lat)
    return e - OE, ON - n


with open(os.path.join(CACHE, 'osm-names.json'), encoding='utf8') as f:
    OSM = json.load(f)['elements']

green = []
for e in OSM:
    t = e.get('tags', {})
    if e['type'] == 'way' and 'geometry' in e and (t.get('leisure') in ('garden', 'park') or t.get('landuse') == 'grass'):
        pts = [to_local(p['lon'], p['lat']) for p in e['geometry']]
        if len(pts) > 3:
            green.append(Polygon(pts).buffer(0))
garden = unary_union(green).difference(blocks) if green else Polygon()

lines = {}
for e in OSM:
    t = e.get('tags', {})
    if e['type'] != 'way' or 'highway' not in t or 'name' not in t or 'geometry' not in e:
        continue
    line = LineString([to_local(p['lon'], p['lat']) for p in e['geometry']])
    lines.setdefault(t['name'], []).append(line)
names = []
inner = FRAME.buffer(-8)
for name, group in lines.items():
    merged = linemerge(group).intersection(inner)
    parts = [g for g in getattr(merged, 'geoms', [merged]) if g.geom_type == 'LineString']
    if not parts:
        continue
    best = max(parts, key=lambda g: g.length)
    if best.length < 30:
        continue
    p = best.interpolate(.5, normalized=True)
    a = best.interpolate(max(0, best.project(p) - 4))
    b = best.interpolate(min(best.length, best.project(p) + 4))
    angle = math.degrees(math.atan2(b.y - a.y, b.x - a.x))
    angle = angle - 180 if angle > 90 else angle + 180 if angle < -90 else angle
    names.append({'name': name, 'x': round(p.x, 1), 'z': round(p.y, 1), 'angle': round(angle, 1),
                  'length': round(best.length, 1)})
names.sort(key=lambda n: -n['length'])

data = {
    'extent': list(EXTENT),
    'source': 'Comune di Genova, Carta Tecnica Comunale 2018 (UN_VOL, AC_VEI, AC_PED, PAR_AR), CC BY 4.0, adapted; '
              'street names OpenStreetMap contributors (ODbL).',
    'blocks': path(blocks),
    'road': path(road),
    'walk': path(walk),
    'steps': path(stair),
    'green': path(garden),
    'gate': path(unary_union(reserved['gate']), .05),
    'house': path(unary_union(reserved['house']), .05),
    'cloister': path(unary_union(reserved['cloister']), .05),
    'names': names,
}
with open(OUT, 'w', encoding='utf8', newline='\n') as f:
    f.write('// Generated by tools/bake_map.py. Do not edit by hand.\n')
    f.write('PortaSoprana.map = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(OUT, os.path.getsize(OUT), 'bytes')
print([n['name'] for n in names])
