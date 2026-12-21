"""Bake sauro/data/city.js from the open data downloaded by fetch_city.py.

  python sauro/tools/bake_city.py [CACHE_DIR]

The frame is the shared contract of sauro/js/form.js: the origin is the hull midpoint, +x points
along bearing 123 degrees (the bow), +z along bearing 213 degrees (towards Calata De Mari), y is up
and y = 0 is the sea surface. Heights near the boat come from the 2021 LiDAR survey of the
Comune di Genova, so the quay, the Quartiere Cembalo and Galata stand at their measured levels.
"""
import base64, glob, json, math, os, re, sqlite3, sys
from pathlib import Path
import numpy as np
import shapely
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy import ndimage
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import linemerge, polygonize, unary_union

E0, N0 = 493937.17, 4917808.97     # EPSG:7791, hull midpoint (form.centre 44.413546, 8.9238483)
BEARING = 123                       # +x, towards the bow
SB, CB = math.sin(math.radians(BEARING)), math.cos(math.radians(BEARING))
HALF = 4500           # half size of the detailed square (m)
STEP = 30             # detailed terrain spacing (m)
FAR_HALF, FAR_STEP = 13500, 225
DROP = 6              # terrain is lowered so the flat waterfront plates stay on top
NEAR = 300            # land within this square gets deep quay plates and the walker's ground test

here = os.path.dirname(os.path.abspath(__file__))
cache = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.expanduser('~'), '.cache', 'genova-stories', 'sauro')
out = os.path.join(here, '..', 'data', 'city.js')
to_utm = Transformer.from_crs(4326, 7791, always_xy=True)
to_geo = Transformer.from_crs(7791, 4326, always_xy=True)


def load(name):
    with open(os.path.join(cache, name), encoding='utf8') as f:
        return json.load(f)['elements']


def plane(e, n):
    """EPSG:7791 to the hull frame. The axes mirror east/north, as in the Bigo bake."""
    de, dn = np.asarray(e) - E0, np.asarray(n) - N0
    return de * SB + dn * CB, de * CB - dn * SB


def utm(x, z):
    x, z = np.asarray(x, float), np.asarray(z, float)
    return E0 + SB * x + CB * z, N0 + CB * x - SB * z


def scene(lat, lon):
    x, z = plane(*to_utm.transform(lon, lat))
    return float(x), float(z)


def geo(x, z):
    lon, lat = to_geo.transform(*utm(x, z))
    return lat, lon


# 1 m LiDAR surface and terrain models, sheets 3830 (south) and 3840 (north, the Darsena).
def read_sheet(layer, sheet):
    with open(Path(cache, f'{layer}{sheet}.asc'), encoding='ascii') as f:
        header = {k.lower(): float(v) for k, v in (next(f).split() for _ in range(6))}
        data = np.loadtxt(f)
    if header['cellsize'] != 1 or data.shape != (header['nrows'], header['ncols']):
        raise ValueError(f'Unexpected {layer} grid for sheet {sheet}')
    data[data == header['nodata_value']] = np.nan
    return header, data[::-1]


class Survey:
    def __init__(self, layer):
        self.sheets = [read_sheet(layer, s) for s in ('3840', '3830')]

    def __call__(self, e, n):
        e, n = np.asarray(e, float), np.asarray(n, float)
        result = np.full(e.shape, np.nan)
        for h, data in self.sheets:
            c = np.floor(e - h['xllcorner']).astype(int)
            r = np.floor(n - h['yllcorner']).astype(int)
            ok = np.isnan(result) & (c >= 0) & (r >= 0) & (c < data.shape[1]) & (r < data.shape[0])
            result[ok] = data[r[ok], c[ok]]
        return result


dsm, dtm = Survey('DSM'), Survey('DTM')


def lidar(survey, x, z):
    return survey(*utm(x, z))


def box_cells(x0, z0, x1, z1, step=.5):
    gx, gz = np.meshgrid(np.arange(x0 + step / 2, x1, step), np.arange(z0 + step / 2, z1, step))
    return gx.ravel(), gz.ravel()


def median_in(survey, region, step=.5):
    x, z = box_cells(*region.bounds, step)
    inside = shapely.contains_xy(region, x, z)
    return float(np.nanmedian(lidar(survey, x[inside], z[inside])))


# Datum: the open water of the Darsena beside the boat, and the paved quay alongside it.
SEA_ABS = median_in(dtm, box(-20, -22, 30, -9))
QUAY_ABS = median_in(dtm, box(-10, 8.5, 70, 12.5))
QUAY = round(QUAY_ABS - SEA_ABS, 2)
FACE = 5.85           # quay face along the boat, from the orthophoto (form.quay.face)
HEAD = -33.3          # face of the basin-head quay in front of Galata, aft of the stern
LANDING = (-26.5, -15.5, FACE, 8.6)   # deck on piles where the aft gangway lands
NOTCH = (HEAD, -26.5, FACE, 8.3)      # water reaches under the quay west of the deck
LANDING_TOP = round(median_in(dtm, box(-25, 6.3, -17, 8.1)) - SEA_ABS, 2)
print(f'sea {SEA_ABS:.2f} m, quay {QUAY_ABS:.2f} m above datum: quay top {QUAY} m, landing {LANDING_TOP} m above the water')


def rel(survey, x, z):
    return lidar(survey, x, z) - SEA_ABS


# Land: polygonise the coastline inside the detailed square and keep the faces on its right.
frame = box(-HALF, -HALF, HALF, HALF)
coast = [e for e in load('coast-wide.json') if 'geometry' in e]
lines = []
for e in coast:
    line = LineString([scene(n['lat'], n['lon']) for n in e['geometry']])
    if not line.intersection(frame).is_empty:
        lines.append(line)
segments = [LineString([a, b]) for line in lines for a, b in zip(line.coords, line.coords[1:])]
faces = list(polygonize(unary_union([*lines, frame.boundary])))


def on_left(p):
    near = min(segments, key=lambda s: s.distance(p))
    (ax, az), (bx, bz) = near.coords
    return (bx - ax) * (p.y - az) - (bz - az) * (p.x - ax) > 0


# (x, z) mirrors (east, north), so OSM's "land on the left" becomes land on the right here.
land = [face for face in faces if not on_left(face.representative_point())]
shore = load('shore.json')
moorings = []
for e in shore:
    tags = e.get('tags', {})
    pts = [scene(n['lat'], n['lon']) for n in e.get('geometry', [])]
    if tags.get('man_made') in ('pier', 'breakwater', 'groyne') and len(pts) > 3 and pts[0] == pts[-1]:
        land.append(Polygon(pts).buffer(0))
land = unary_union(land)
# The quay along the boat, measured on the 2021 orthophoto and the LiDAR terrain: open water up to
# the face, a notch under the head quay and the landing deck (drawn on piles by darsena.js).
land = unary_union([land, box(HEAD, FACE, 90, 13)])
land = land.difference(unary_union([box(HEAD, -45, 40, FACE), box(NOTCH[0], NOTCH[2], NOTCH[1], NOTCH[3]),
                                     box(LANDING[0], LANDING[2], LANDING[1], LANDING[3])]))
land = land.intersection(frame).simplify(.3, preserve_topology=True)
land = list(land.geoms) if isinstance(land, MultiPolygon) else [land]
land = [p for p in land if isinstance(p, Polygon)]
land_union = unary_union(land)
NEAR_BOX = box(-NEAR, -NEAR, NEAR, NEAR)

# Pontoons and floating piers mapped as lines: boats moor along their water side.
for e in shore:
    tags = e.get('tags', {})
    pts = [scene(n['lat'], n['lon']) for n in e.get('geometry', [])]
    if tags.get('man_made') != 'pier' or len(pts) != 2 or pts[0] == pts[-1]:
        continue
    line = LineString(pts)
    if line.length < 12 or line.distance(Point(0, 0)) > NEAR:
        continue  # the two short piers beside the boat are its own gangways
    (ax, az), (bx, bz) = pts
    nx, nz = (bz - az) / line.length, -(bx - ax) / line.length
    mid = line.interpolate(.5, normalized=True)
    side = -1 if land_union.contains(Point(mid.x + 6 * nx, mid.y + 6 * nz)) else 1
    moorings.append([round(ax, 1), round(az, 1), round(bx, 1), round(bz, 1), side])


def rings(polygons):
    result = []
    for poly in polygons:
        if poly.area < 20:
            continue
        result.append([[round(v, 1) for xy in ring.coords[:-1] for v in xy]
                       for ring in [poly.exterior, *poly.interiors]])
    return result


def split(polygons, keep):
    parts = []
    for poly in polygons:
        piece = poly.intersection(NEAR_BOX) if keep else poly.difference(NEAR_BOX)
        parts += list(piece.geoms) if hasattr(piece, 'geoms') else [piece]
    return [p for p in parts if isinstance(p, Polygon) and not p.is_empty]


# Land mask for terrain classification (5 m pixels).
RES = 5
size = int(2 * HALF / RES)
mask_img = Image.new('L', (size, size), 0)
draw = ImageDraw.Draw(mask_img)
to_px = lambda x, z: ((x + HALF) / RES, (z + HALF) / RES)
for poly in land:
    draw.polygon([to_px(*c) for c in poly.exterior.coords], fill=1)
    for hole in poly.interiors:
        draw.polygon([to_px(*c) for c in hole.coords], fill=0)
mask = np.asarray(mask_img, dtype=bool)
inland = ndimage.distance_transform_edt(mask) * RES


def mosaic(zoom):
    tiles = {}
    for path in glob.glob(os.path.join(cache, f'terrarium-{zoom}-*.png')):
        _, _, x, y = os.path.basename(path)[:-4].split('-')
        rgb = np.asarray(Image.open(path).convert('RGB')).astype(np.float64)
        tiles[int(x), int(y)] = rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768
    xs = sorted({k[0] for k in tiles}); ys = sorted({k[1] for k in tiles})
    grid = np.zeros((len(ys) * 256, len(xs) * 256))
    for (x, y), t in tiles.items():
        grid[(y - ys[0]) * 256:(y - ys[0] + 1) * 256, (x - xs[0]) * 256:(x - xs[0] + 1) * 256] = t
    def sample(lat, lon):
        n = 2 ** zoom
        fx = ((lon + 180) / 360 * n - xs[0]) * 256 - .5
        fy = ((1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n - ys[0]) * 256 - .5
        fx = np.clip(fx, 0, grid.shape[1] - 1.001); fy = np.clip(fy, 0, grid.shape[0] - 1.001)
        ix, iy = fx.astype(int), fy.astype(int); tx, ty = fx - ix, fy - iy
        return (grid[iy, ix] * (1 - tx) * (1 - ty) + grid[iy, ix + 1] * tx * (1 - ty)
                + grid[iy + 1, ix] * (1 - tx) * ty + grid[iy + 1, ix + 1] * tx * ty)
    return sample


dem14, dem11 = mosaic(14), mosaic(11)


def grid(half, step):
    axis = np.arange(-half, half + step / 2, step)
    gx, gz = np.meshgrid(axis, axis)  # rows follow z
    lat, lon = geo(gx, gz)
    return axis, gx, gz, lat, lon


def ground(gx, gz, lat, lon):
    """Terrain height above the sea; the sea and the flat waterfront fall below the quay plates."""
    h = np.maximum(dem14(lat, lon) - DROP, -.6)
    px = np.clip(((gx + HALF) / RES).astype(int), 0, size - 1)
    pz = np.clip(((gz + HALF) / RES).astype(int), 0, size - 1)
    near = inland[pz, px]
    return QUAY + np.where(near > 40, h, np.where(near > 0, -3, -20))


axis, gx, gz, lat, lon = grid(HALF, STEP)
near_h = ground(gx, gz, lat, lon)
# Beyond the OpenStreetMap building extract the renderer fills the hillsides with generic blocks.
OSM_BOX = (44.397, 8.897, 44.430, 8.951)  # matches fetch_city.py
px = np.clip(((gx + HALF) / RES).astype(int), 0, size - 1)
pz = np.clip(((gz + HALF) / RES).astype(int), 0, size - 1)
inside_osm = (lat > OSM_BOX[0]) & (lat < OSM_BOX[2]) & (lon > OSM_BOX[1]) & (lon < OSM_BOX[3])
fill = (inland[pz, px] > 180) & ~inside_osm & (dem14(lat, lon) < 300)
fill_bits = base64.b64encode(np.packbits(fill.ravel()).tobytes()).decode()
faxis, fx, fz, flat, flon = grid(FAR_HALF, FAR_STEP)
far_dem = dem11(flat, flon)
far_h = QUAY + np.where(far_dem > 1.5, np.maximum(far_dem - DROP, -.6), -20)
inner = (np.abs(fx) < HALF - FAR_STEP) & (np.abs(fz) < HALF - FAR_STEP)
far_h = np.where(inner, QUAY - 30, far_h)


def pack(values):
    data = np.clip(np.round(np.asarray(values) * 10), -32768, 32767).astype('<i2')
    return base64.b64encode(data.tobytes()).decode()


def sample_ground(x, z):
    lat, lon = geo(np.asarray(x, float), np.asarray(z, float))
    return ground(np.asarray(x, float), np.asarray(z, float), lat, lon)


# UN_VOL_AV is relative height, unlike the absolute extrusion elevation UN_VOL_QE.
def survey_volumes():
    path = Path(cache, '02_IMMOBILI_ANTROPIZZAZIONI.gpkg').resolve()
    south, west, north, east = OSM_BOX
    bounds = to_utm.transform_bounds(west, south, east, north)
    with sqlite3.connect(path.as_uri() + '?mode=ro', uri=True) as db:
        rows = db.execute("""
            SELECT geom, UN_VOL_AV FROM UN_VOL JOIN rtree_UN_VOL_geom ON id = fid
            WHERE maxx >= ? AND maxy >= ? AND minx <= ? AND miny <= ?
              AND POR_NAME = 'al suolo' AND UN_VOL_AV BETWEEN 2 AND 150
        """, bounds).fetchall()
    # Skip the GeoPackage header and its optional envelope before reading WKB.
    polygons = shapely.from_wkb([g[8 + (0, 32, 48, 48, 64)[(g[3] >> 1) & 7]:] for g, _ in rows])
    polygons = shapely.transform(polygons, lambda e, n: plane(e, n), interleaved=False)
    valid = shapely.is_valid(polygons)
    return shapely.STRtree(polygons[valid]), np.array([h for _, h in rows])[valid]


volumes, heights = survey_volumes()


def survey_height(poly):
    # Require a single dominant volume in both directions, not just a nearby centroid.
    match = None
    for i in volumes.query(poly):
        volume = volumes.geometries[i]
        if poly.intersection(volume).area >= .8 * max(poly.area, volume.area):
            if match is not None:
                return None
            match = heights[i]
    return match


def lidar_height(poly):
    # Exclude the metre along the eaves: edge pixels can include street or water.
    core = poly.buffer(-1)
    if core.is_empty:
        return None
    x, z = box_cells(*core.bounds, 1)
    inside = shapely.contains_xy(core, x, z)
    pixels = lidar(dsm, x[inside], z[inside]) - lidar(dtm, x[inside], z[inside])
    if np.isnan(pixels).any():
        return None
    above = pixels[(pixels >= 2) & (pixels <= 150)]
    if len(above) < max(12, .8 * len(pixels)):
        return None
    return float(np.median(above))


def terraces(poly, floor):
    """Split a footprint into the roof levels the LiDAR surface shows, with open courts left out."""
    x0, z0, x1, z1 = poly.bounds
    xs, zs = np.arange(math.floor(x0), math.ceil(x1)) + .5, np.arange(math.floor(z0), math.ceil(z1)) + .5
    gxs, gzs = np.meshgrid(xs, zs)
    inside = shapely.contains_xy(poly.buffer(.6), gxs, gzs)
    h = rel(dsm, gxs, gzs)
    solid = inside & (h > floor + 2.5)
    values = h[solid]
    hist, edges = np.histogram(values, bins=np.arange(floor, values.max() + 1, .5))
    hist = ndimage.uniform_filter1d(hist.astype(float), 3)
    peaks = [(edges[i] + .25) for i in range(len(hist))
             if hist[i] >= max(20, .01 * len(values)) and hist[i] == hist[max(0, i - 3):i + 4].max()]
    levels = np.array(sorted(peaks))
    label = np.full(h.shape, -1)
    label[solid] = np.abs(values[:, None] - levels[None, :]).argmin(1)
    # Small specks join their commonest neighbour.
    for _ in range(3):
        for k in range(len(levels)):
            parts, count = ndimage.label(label == k)
            for j in range(1, count + 1):
                cells = parts == j
                if cells.sum() >= 16:
                    continue
                ring = ndimage.binary_dilation(cells) & ~cells & (label >= 0)
                if ring.any():
                    label[cells] = np.bincount(label[ring]).argmax()
    result = []
    for k, level in enumerate(levels):
        cells = np.argwhere(label == k)
        if len(cells) < 16:
            continue
        shape = unary_union([box(xs[c] - .5, zs[r] - .5, xs[c] + .5, zs[r] + .5) for r, c in cells])
        shape = shape.buffer(1.2, join_style=2).buffer(-1.2, join_style=2).simplify(1.1).intersection(poly)
        for piece in getattr(shape, 'geoms', [shape]):
            if isinstance(piece, Polygon) and piece.area > 12:
                top = float(np.nanmedian(h[label == k]))
                result.append((piece, round(top, 1)))
    return result


# Buildings.
LEVEL = 3.3
CIVIC = {'public', 'civic', 'commercial', 'retail', 'office', 'museum', 'train_station', 'transportation',
         'government', 'hospital', 'university', 'school', 'college', 'stadium', 'sports_hall', 'hotel'}
RESIDENCE, GALATA, SCIO = 207915750, 207920143, 207920142
DEPURATORE = 208418557
SOPRAELEVATA = {8162520, 524583074}  # OSM eastbound and westbound carriageways
road_shadow = unary_union([LineString([scene(**n) for n in e['geometry']]).buffer(5)
                           for e in shore if e['id'] in SOPRAELEVATA])
skip_ids = {41677804}   # the Nazario Sauro itself, built by hull.js
TERRACED = {GALATA: 8, SCIO: 4}
pins = {}
sites = {}
courtyards = {}
landmarks = {}
matched = sampled = 0


def number(text):
    m = re.match(r'\s*([\d.]+)', str(text or '').replace(',', '.'))
    return float(m.group(1)) if m else None


def outline(e):
    if e['type'] == 'way':
        pts = [scene(n['lat'], n['lon']) for n in e['geometry']]
        return [Polygon(pts)] if len(pts) > 3 else []
    def members(role):
        parts = [LineString([scene(n['lat'], n['lon']) for n in m['geometry']])
                 for m in e['members'] if m['role'] == role and m['type'] == 'way']
        return list(polygonize(linemerge(parts))) if parts else []
    holes = unary_union(members('inner'))
    return [p.buffer(0).difference(holes) for p in members('outer')]


def hash01(i):
    return ((i * 2654435761) % 4294967296) / 4294967296


buildings = []


def emit(poly, kind, bottom, top, site=None):
    poly = shapely.orient_polygons(poly, exterior_cw=True)
    coords = list(poly.exterior.coords)[:-1]
    holes = [[[round(x, 2), round(z, 2)] for x, z in ring.coords[:-1]]
             for ring in poly.interiors if Polygon(ring).area >= 6]
    if holes:
        courtyards[len(buildings)] = holes
    if site:
        sites[len(buildings)] = site
    if not (math.isfinite(top) and bottom < top):
        raise ValueError(f'Invalid elevations: {bottom}, {top}')
    buildings.append((kind, bottom, top, coords))


relations = load('building-relations.json')
outer_ways = {m['ref'] for e in relations for m in e['members'] if m['role'] == 'outer'}
ways = [e for e in load('buildings.json') if e['type'] == 'way' and e['id'] not in outer_ways]

# building:part ways replace the outline they subdivide when they cover most of it.
parts_by_parent = {}
footprints = {e['id']: outline(e) for e in ways + relations}
index = [(i, p) for i, ps in footprints.items() for p in ps if p.is_valid and p.area > 6]
tree = shapely.STRtree([p for _, p in index])
for e in load('building-parts.json'):
    if e['type'] != 'way' or 'geometry' not in e:
        continue
    poly = Polygon([scene(n['lat'], n['lon']) for n in e['geometry']]).buffer(0)
    if poly.is_empty or poly.area < 6:
        continue
    point = poly.representative_point()
    for j in tree.query(point):
        if index[j][1].contains(point):
            parts_by_parent.setdefault(index[j][0], []).append((e, poly))
            break
for parent, parts in list(parts_by_parent.items()):
    whole = unary_union(footprints[parent])
    if unary_union([p for _, p in parts]).intersection(whole).area < .6 * whole.area or parent in TERRACED:
        del parts_by_parent[parent]

LIFT = QUAY - .6   # foot of the walls on the flat waterfront, just under the paving


def residence(poly):
    """Quartiere Cembalo, split where the LiDAR survey and the photographs show its parts."""
    edges = list(zip(poly.exterior.coords, poly.exterior.coords[1:]))
    (ax, az), (bx, bz) = max((e for e in edges if (e[0][1] + e[1][1]) / 2 < 20),
                             key=lambda e: math.dist(*e))
    if ax > bx:
        ax, az, bx, bz = bx, bz, ax, az
    front = lambda x: az + (bz - az) * (x - ax) / (bx - ax)
    west_end, passage = ax + .2, -36.0
    pieces = {
        'west': poly.intersection(box(-200, -200, west_end, 200)),
        'passage': poly.intersection(box(west_end, -200, passage, 30)),
        'body': poly.difference(box(-200, -200, passage, 30)).difference(box(-200, -200, west_end, 200)),
    }
    attic = poly.intersection(box(-35, front(20) + 7, 70, 200))
    # The cornice of the main body lies in front of the attic, which rises above it.
    tops = {k: round(median_in(dsm, v.difference(attic).buffer(-1.5)) - SEA_ABS, 1) for k, v in pieces.items()}
    attic_top = round(median_in(dsm, attic.buffer(-1.5)) - SEA_ABS, 1)
    gallery_band = Polygon([(-30, front(-30) - 2.4), (70, front(70) - 2.4), (70, front(70) - .8), (-30, front(-30) - .8)])
    gallery_top = round(median_in(dsm, gallery_band) - SEA_ABS, 2)
    soffit = round(5.6 - SEA_ABS, 1)  # CTC 2018 volume 7744, underside of the passage
    emit(pieces['west'], 6, LIFT, tops['west'], 'residenceWest')
    emit(pieces['passage'], 6, soffit, tops['body'], 'residence')
    emit(pieces['body'], 6, LIFT, tops['body'], 'residence')
    emit(attic, 7, tops['body'] - .4, attic_top, 'residence')
    landmarks['residence'] = {
        'name': 'Quartiere Cembalo', 'osm': RESIDENCE,
        'front': [round(ax, 2), round(az, 2), round(bx, 2), round(bz, 2)],
        'gallery': {'from': -35, 'to': round(bx - 1.5, 1), 'depth': 3.0, 'top': gallery_top},
        'passage': [round(west_end, 1), passage, soffit],
        'top': tops['body'], 'attic': attic_top,
    }
    print('Quartiere Cembalo', tops, 'attic', attic_top, 'gallery', gallery_top)
    c = poly.centroid
    pins['residence'] = [round(c.x, 1), round(tops['body'] + 3, 1), round(front(c.x) + 6, 1)]


for e in ways + relations:
    tags = e.get('tags', {})
    if e['id'] in skip_ids or tags.get('man_made') == 'lighthouse':
        continue
    kind_tag = tags.get('building', 'yes')
    for poly in footprints[e['id']]:
        poly = poly.buffer(0)
        if poly.is_empty or poly.area < 6:
            continue
        if isinstance(poly, MultiPolygon):
            poly = max(poly.geoms, key=lambda p: p.area)
        if not frame.contains(poly):
            continue  # whole buildings only
        poly = poly.simplify(.35, preserve_topology=True)
        if not isinstance(poly, Polygon) or poly.area < 6:
            continue
        if e['id'] == RESIDENCE:
            residence(poly)
            continue
        if e['id'] == DEPURATORE:
            # Most of the DSM over the plant is the viaduct, not the roof beneath it.
            roof = median_in(dsm, poly.buffer(-1).difference(road_shadow)) - SEA_ABS
            emit(poly, 3, LIFT, round(roof, 1), 'depuratore')
            continue
        if e['id'] in TERRACED:
            name = tags.get('name', '')
            print(name, 'roof levels:')
            glazed = 0
            for piece, top in terraces(poly, QUAY):
                kind = TERRACED[e['id']]
                c = piece.centroid
                # Galata: the glazed volume along the Darsena front and the glass belvedere on the roof.
                if e['id'] == GALATA and ((c.x > -57.5 and top < 26) or top > 31.5):
                    kind, glazed = 9, glazed + 1
                print('  ', kind, top, round(piece.area), [round(v) for v in piece.bounds])
                emit(piece, kind, LIFT, top, 'galata' if e['id'] == GALATA else None)
            if e['id'] == GALATA:
                c = poly.centroid
                landmarks['galata'] = {'name': name, 'osm': GALATA, 'front': round(poly.bounds[2], 2)}
                pins['galata'] = [round(c.x, 1), 36.0, round(c.y, 1)]
            continue
        pieces = [(p_tags.get('tags', {}), p) for p_tags, p in parts_by_parent.get(e['id'], [])] or [(tags, poly)]
        for p_tags, piece in pieces:
            if piece is not poly:
                piece = piece.simplify(.35, preserve_topology=True)
                if not isinstance(piece, Polygon) or not poly.buffer(2).contains(piece):
                    continue
            height = number(p_tags.get('height'))
            levels = number(p_tags.get('building:levels')) or number(tags.get('building:levels'))
            floating = tags.get('floating') == 'yes' or tags.get('man_made') == 'pontoon'
            if height is None and not floating and kind_tag != 'roof':
                measured = survey_height(piece) if piece is poly else None
                if measured is not None and (not levels or 2.2 <= measured / levels <= 5.5):
                    height = measured
                    matched += 1
                else:
                    roof_height = lidar_height(piece)
                    if roof_height is not None and (not levels or 2.2 <= roof_height / levels <= 5.5):
                        height = roof_height
                        sampled += 1
            r = hash01(e['id'])
            kind = 0
            if floating and not (height or levels):
                kind = 5
            elif kind_tag == 'roof':
                kind, height = 1, height or 6
            elif kind_tag in ('church', 'chapel', 'cathedral', 'basilica'):
                kind, height = 2, height or (levels * LEVEL if levels else 20 + 8 * r)
            elif kind_tag in ('industrial', 'warehouse', 'hangar', 'service', 'shed', 'garage', 'garages', 'storage_tank'):
                kind, height = 3, height or (levels * 4.2 if levels else 8 + 6 * r)
            elif height is None:
                if levels:
                    height = levels * LEVEL + 1.2
                elif piece.area < 45:
                    height = 3.5 + 2 * r
                else:
                    height = 14 + 10 * r
            c = piece.centroid
            if kind == 0 and (kind_tag in CIVIC or 'tourism' in tags or 'amenity' in tags
                              or (math.hypot(c.x + 400, c.y + 300) < 900 and piece.area > 150 and c.y < 60)):
                kind = 4
            if floating:
                bottom, top = -.6, (.5 if kind == 5 else .5 + height)
            else:
                coords = list(piece.exterior.coords)[:-1]
                hs = sample_ground([p[0] for p in coords], [p[1] for p in coords])
                land_h = np.maximum(hs, QUAY)
                bottom = float(max(LIFT, land_h.min() - .6))
                top = float(land_h.mean() + height)
            emit(piece, kind, bottom, top)
print('buildings', len(buildings), 'municipal volumes', matched, 'LiDAR heights', sampled,
      'replaced by parts', len(parts_by_parent))

flat_data = [len(buildings)]
for kind, bottom, top, coords in buildings:
    flat_data += [len(coords), kind, round(bottom * 10), round(top * 10)]
    for x, z in coords:
        flat_data += [round(x * 4), round(z * 4)]
building_data = base64.b64encode(np.asarray(flat_data, dtype='<i2').tobytes()).decode()

# Elevated roads, chiefly the Sopraelevata Aldo Moro along the Darsena.
bridges = []
for e in shore:
    tags = e.get('tags', {})
    if 'highway' not in tags or 'bridge' not in tags:
        continue
    pts = [scene(n['lat'], n['lon']) for n in e['geometry']]
    if not any(frame.contains(Point(p)) for p in pts):
        continue
    lanes = number(tags.get('lanes')) or 2
    layer = number(tags.get('layer')) or 1
    hs = sample_ground([p[0] for p in pts], [p[1] for p in pts])
    rise = 9 if 'Aldo Moro' in tags.get('name', '') else 5.5 * layer
    deck = np.maximum(hs, QUAY) + rise
    if e['id'] in SOPRAELEVATA:
        # Both carriageways cross the plant. Sample pavement, not the ground below.
        # Fade back to the terrain estimate before the edge of the LiDAR sheets.
        x, z = np.array(pts).T
        weight = np.clip((650 - np.hypot(x, z)) / 150, 0, 1)
        local = weight > 0
        dx, dz = np.mgrid[-1:2, -1:2]
        samples = rel(dsm, x[local, None] + dx.ravel(), z[local, None] + dz.ravel())
        deck[local] += weight[local] * (np.median(samples, axis=1) - deck[local])
        if not np.isfinite(deck).all():
            raise ValueError('Missing Sopraelevata deck elevations')
    line = [round(lanes * 3.4 + 1.2, 1)]
    for (x, z), y in zip(pts, deck):
        line += [round(x, 1), round(float(y), 1), round(z, 1)]
    bridges.append(line)

for key, lat, lon, height in [('lanterna', 44.4045519, 8.9046428, 0), ('bigo', 44.4085872, 8.9270854, 0),
                              ('oldCity', 44.40773, 8.93132, 34)]:
    x, z = scene(lat, lon)
    pins[key] = [round(x, 1), round(float(max(sample_ground(x, z), QUAY)) + height, 1), round(z, 1)]

# The visitor's route: from Galata's entrance along Calata Ansaldo De Mari and the quay to the
# aft gangway. The polygon keeps clear of the water, the Cembalo arcade and the Galata front.
front = landmarks['residence']['front']
front_at = lambda x: front[1] + (front[3] - front[1]) * (x - front[0]) / (front[2] - front[0])
galata_x = landmarks['galata']['front']
walk = {
    'polygon': [[round(galata_x + .8, 1), -60], [HEAD - .7, -60], [HEAD - .7, NOTCH[3] + .5], [NOTCH[1], NOTCH[3] + .5],
                [NOTCH[1], round(FACE + .3, 2)], [80, round(FACE + .3, 2)], [80, round(front_at(80) - .5, 1)],
                [-35, round(front_at(-35) - .5, 1)], [-35, 13.2], [round(galata_x + .8, 1), 13.2]],
    'start': [-38.5, -45.0],
    'gangways': {'aft': [-16.0, FACE + .45], 'forward': [11.5, FACE + .45]},
}

city = {
    'source': 'OpenStreetMap contributors (ODbL); Comune di Genova, CTC 2018 and LiDAR 2021 sheets 3830/3840, adapted (CC BY 4.0); Terrarium elevation tiles, Mapzen/Tilezen on AWS Open Data',
    'frame': {'easting': E0, 'northing': N0, 'crs': 'EPSG:7791', 'bearing': BEARING, 'seaDatum': round(SEA_ABS, 2)},
    'quay': {'top': QUAY, 'face': FACE, 'head': HEAD, 'landing': [*LANDING, LANDING_TOP], 'notch': list(NOTCH)},
    'land': rings(split(land, True)), 'far': rings(split(land, False)),
    'terrain': [{'half': HALF, 'step': STEP, 'data': pack(near_h)},
                {'half': FAR_HALF, 'step': FAR_STEP, 'data': pack(far_h)}],
    'buildings': building_data, 'sites': sites, 'courtyards': courtyards, 'landmarks': landmarks,
    'bridges': bridges, 'moorings': moorings, 'pins': pins, 'fill': fill_bits, 'walk': walk,
}
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, 'w', encoding='utf8', newline='\n') as f:
    f.write('// Generated by tools/bake_city.py. See Sauro.city.source for attribution. Do not edit.\n')
    f.write("'use strict';\nSauro.city = " + json.dumps(city, separators=(',', ':')) + ';\n')
print('wrote', os.path.normpath(out), os.path.getsize(out), 'pins', pins, 'moorings', moorings)
