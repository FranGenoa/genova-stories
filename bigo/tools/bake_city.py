"""Bake bigo/data/city.js from the open data downloaded by fetch_city.py.

  python bigo/tools/bake_city.py CACHE_DIR

The scene frame keeps the Bigo cabin at the origin, in metres, with y up. Real north and
east are turned so the quay edge beside the cabin runs along +x and the basin opens
towards -z, matching the hand-made Bigo, canopy and walk.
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

LAT0, LON0 = 44.4085872, 8.9270854  # OSM way 22969165, Bigo cabin
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110540
HALF = 4500           # half size of the detailed square (m)
STEP = 30             # detailed terrain spacing (m)
FAR_HALF, FAR_STEP = 13500, 225
DROP = 6              # terrain is lowered so the flat waterfront plates stay on top

cache = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), '..', 'data', 'city.js')


def load(name):
    with open(os.path.join(cache, name), encoding='utf8') as f:
        return json.load(f)['elements']


def local(lat, lon):
    return (lon - LON0) * KX, (lat - LAT0) * KY


# The quay edge beside the cabin: the coastline segment nearest the origin.
coast = [e for e in load('coast-wide.json') if 'geometry' in e]
best = None
for e in coast:
    pts = [local(n['lat'], n['lon']) for n in e['geometry']]
    for a, b in zip(pts, pts[1:]):
        d = LineString([a, b]).distance(Point(0, 0))
        if best is None or d < best[0]:
            best = (d, a, b)
(_, (e0, n0), (e1, n1)) = best
if n1 < n0:
    e0, n0, e1, n1 = e1, n1, e0, n0
PHI = math.atan2(e1 - e0, n1 - n0)
C, S = math.cos(PHI), math.sin(PHI)


def turn(e, n):
    return n * C + e * S, -n * S + e * C


edge_z = turn(*LineString([(e0, n0), (e1, n1)]).interpolate(LineString([(e0, n0), (e1, n1)]).project(Point(0, 0))).coords[0])[1]
DZ = -5 - edge_z


def scene(lat, lon):
    x, z = turn(*local(lat, lon))
    return x, z + DZ


def geo(x, z):
    z -= DZ
    n, e = x * C - z * S, x * S + z * C
    return LAT0 + n / KY, LON0 + e / KX


print(f'quay bearing {math.degrees(PHI):.1f} deg, offset {DZ:.2f} m')

# Land: polygonise the coastline inside the detailed square and keep the faces on its left.
frame = box(-HALF, -HALF, HALF, HALF)
lines = []
for e in coast:
    line = LineString([scene(n['lat'], n['lon']) for n in e['geometry']])
    clipped = line.intersection(frame)
    if not clipped.is_empty:
        lines.append(line)
segments = [(LineString([a, b])) for line in lines for a, b in zip(line.coords, line.coords[1:])]
faces = list(polygonize(unary_union([*lines, frame.boundary])))


def on_left(p):
    near = min(segments, key=lambda s: s.distance(p))
    (ax, az), (bx, bz) = near.coords
    return (bx - ax) * (p.y - az) - (bz - az) * (p.x - ax) > 0


# (x, z) mirrors (east, north), so OSM's "land on the left" becomes land on the right here.
land = [face for face in faces if not on_left(face.representative_point())]
shore = load('shore.json')
for e in shore:
    tags = e.get('tags', {})
    pts = [scene(n['lat'], n['lon']) for n in e.get('geometry', [])]
    if tags.get('man_made') in ('pier', 'breakwater', 'groyne') and len(pts) > 3 and pts[0] == pts[-1]:
        land.append(Polygon(pts).buffer(0))
land = unary_union(land).intersection(frame).simplify(.3, preserve_topology=True)
land = list(land.geoms) if isinstance(land, MultiPolygon) else [land]
QUAY = box(-160, -160, 160, 160)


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
        piece = poly.intersection(QUAY) if keep else poly.difference(QUAY)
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
    """Terrain height in scene metres; the sea and the flat waterfront fall below the plates."""
    h = np.maximum(dem14(lat, lon) - DROP, -.6)
    px = np.clip(((gx + HALF) / RES).astype(int), 0, size - 1)
    pz = np.clip(((gz + HALF) / RES).astype(int), 0, size - 1)
    near = inland[pz, px]
    h = np.where(near > 40, h, np.where(near > 0, -3, -20))
    return h


axis, gx, gz, lat, lon = grid(HALF, STEP)
near_h = ground(gx, gz, lat, lon)
# Beyond the OpenStreetMap building extract the renderer fills the hillsides with generic blocks.
# The mask keeps them off the sea, the port terminals near the water and the high ridges.
OSM_BOX = (44.393, 8.896, 44.426, 8.950)  # matches fetch_city.py
px = np.clip(((gx + HALF) / RES).astype(int), 0, size - 1)
pz = np.clip(((gz + HALF) / RES).astype(int), 0, size - 1)
inside_osm = (lat > OSM_BOX[0]) & (lat < OSM_BOX[2]) & (lon > OSM_BOX[1]) & (lon < OSM_BOX[3])
fill = (inland[pz, px] > 180) & ~inside_osm & (dem14(lat, lon) < 300)
fill_bits = base64.b64encode(np.packbits(fill.ravel()).tobytes()).decode()
faxis, fx, fz, flat, flon = grid(FAR_HALF, FAR_STEP)
far_dem = dem11(flat, flon)
far_h = np.where(far_dem > 1.5, np.maximum(far_dem - DROP, -.6), -20)
inner = (np.abs(fx) < HALF - FAR_STEP) & (np.abs(fz) < HALF - FAR_STEP)
far_h = np.where(inner, -30, far_h)


def pack(values):
    data = np.clip(np.round(np.asarray(values) * 10), -32768, 32767).astype('<i2')
    return base64.b64encode(data.tobytes()).decode()


def sample_ground(x, z):
    lat, lon = geo(np.asarray(x, float), np.asarray(z, float))
    return ground(np.asarray(x, float), np.asarray(z, float), lat, lon)


to_utm = Transformer.from_crs(4326, 7791, always_xy=True)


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
    project = Transformer.from_crs(7791, 4326, always_xy=True)
    def to_scene(x, y):
        lon, lat = project.transform(x, y)
        return scene(lat, lon)
    polygons = shapely.transform(polygons, to_scene, interleaved=False)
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


def read_tile(layer):
    with open(Path(cache, layer + '3830.asc'), encoding='ascii') as f:
        header = {k.lower(): float(v) for k, v in (next(f).split() for _ in range(6))}
        data = np.loadtxt(f)
    if header['cellsize'] != 1 or data.shape != (header['nrows'], header['ncols']):
        raise ValueError(f'Unexpected {layer} grid for tile 3830')
    data[data == header['nodata_value']] = np.nan
    return header, data[::-1]


tile, surface = read_tile('DSM')
terrain_tile, terrain = read_tile('DTM')
if tile != terrain_tile:
    raise ValueError('Surface and terrain grids do not align')
relative = surface - terrain


def tile_coords(x, z):
    lat, lon = geo(x, z)
    e, n = to_utm.transform(lon, lat)
    return e - tile['xllcorner'], n - tile['yllcorner']


def lidar_height(poly):
    # Exclude the metre along the eaves: edge pixels can include street or water.
    footprint = shapely.transform(poly, tile_coords, interleaved=False)
    x0, y0, x1, y1 = footprint.bounds
    if x0 < 0 or y0 < 0 or x1 > relative.shape[1] or y1 > relative.shape[0]:
        return None
    y, x = np.mgrid[int(y0):math.ceil(y1), int(x0):math.ceil(x1)]
    inside = shapely.contains_xy(footprint.buffer(-1), x + .5, y + .5)
    pixels = relative[y[inside], x[inside]]
    above = pixels[(pixels >= 2) & (pixels <= 150)]
    if len(above) < max(12, .8 * len(pixels)):
        return None
    return float(np.median(above))


# Buildings.
LEVEL = 3.3
CIVIC = {'public', 'civic', 'commercial', 'retail', 'office', 'museum', 'train_station', 'transportation',
         'government', 'hospital', 'university', 'school', 'college', 'stadium', 'sports_hall', 'hotel'}
skip_ids = {22969165, 22969154, 23500617}
keep_out = [box(-32, -9, 32, 22), box(34, -72, 82, -14), Point(16, -41).buffer(13), Point(0, 0).buffer(15)]
pins = {}
waterfront = {207937557: 'millo', 725294304: 'magazzini', 22978285: 'acquario',
              228874466: 'cetacei', 58850408: 'nave'}
details = {}
courtyards = {}
matched = 0
sampled = 0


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
relations = load('building-relations.json')
outer_ways = {m['ref'] for e in relations for m in e['members'] if m['role'] == 'outer'}
ways = [e for e in load('buildings.json') if e['type'] == 'way' and e['id'] not in outer_ways]
for e in ways + relations:
    tags = e.get('tags', {})
    if e['id'] in skip_ids or tags.get('man_made') == 'lighthouse':
        continue
    kind_tag = tags.get('building', 'yes')
    for poly in outline(e):
        poly = poly.buffer(0)
        if poly.is_empty or poly.area < 6:
            continue
        if isinstance(poly, MultiPolygon):
            poly = max(poly.geoms, key=lambda p: p.area)
        if any(poly.intersects(k) for k in keep_out) or not frame.contains(poly):
            continue
        poly = poly.simplify(.35, preserve_topology=True)
        if not isinstance(poly, Polygon) or poly.area < 6:
            continue
        height = number(tags.get('height'))
        levels = number(tags.get('building:levels'))
        floating = tags.get('floating') == 'yes' or tags.get('man_made') == 'pontoon'
        site = waterfront.get(e['id'])
        if site in ('cetacei', 'nave'):
            # Approximate freeboard, not the full depth of the tanks or ship.
            height = 3 if site == 'cetacei' else 6
        elif height is None and not floating and kind_tag != 'roof':
            # The aquarium's single 6.35 m volume misses its raised tanks.
            measured = None if site == 'acquario' else survey_height(poly)
            if measured is not None and (not levels or 2.2 <= measured / levels <= 5.5):
                height = measured
                matched += 1
            else:
                roof_height = lidar_height(poly)
                if roof_height is not None and (not levels or 2.2 <= roof_height / levels <= 5.5):
                    height = roof_height
                    sampled += 1
        r = hash01(e['id'])
        kind = 0
        if floating and not (height or levels):
            # A pontoon or boat outline is not evidence for storeys above the water.
            kind = 5
        elif e['id'] == 365643470:
            # Low quayside pavilion behind Piazza delle Feste, not the adjacent barge.
            height = height or (levels or 1) * 3.6
        elif kind_tag == 'roof':
            kind, height = 1, height or 6
        elif kind_tag in ('church', 'chapel', 'cathedral', 'basilica'):
            kind, height = 2, height or (levels * LEVEL if levels else 20 + 8 * r)
        elif kind_tag in ('industrial', 'warehouse', 'hangar', 'service', 'shed', 'garage', 'garages', 'storage_tank'):
            kind, height = 3, height or (levels * 4.2 if levels else 8 + 6 * r)
        elif height is None:
            if levels:
                height = levels * LEVEL + 1.2
            elif poly.area < 45:
                height = 3.5 + 2 * r
            else:
                height = 14 + 10 * r
        # Public and harbour buildings have plain glazing unless modelled individually.
        c = poly.centroid
        if kind == 0 and (kind_tag in CIVIC or 'tourism' in tags or 'amenity' in tags
                          or (c.y < 0 and math.hypot(c.x, c.y) < 1200 and poly.area > 150)):
            kind = 4
        poly = shapely.orient_polygons(poly, exterior_cw=True)
        coords = list(poly.exterior.coords)[:-1]
        holes = [[[round(x, 2), round(z, 2)] for x, z in ring.coords[:-1]]
                 for ring in poly.interiors if Polygon(ring).area >= 6]
        if holes:
            courtyards[len(buildings)] = holes
        if site:
            # Keep the long axis pointing towards the city for the local facade coordinates.
            rect = poly.minimum_rotated_rectangle
            edges = np.diff(np.array(rect.exterior.coords), axis=0)
            lengths = np.linalg.norm(edges, axis=1)
            dx, dz = edges[lengths.argmax()]
            if dx < 0:
                dx, dz = -dx, -dz
            details[len(buildings)] = [site, round(rect.centroid.x, 2), round(rect.centroid.y, 2),
                                       round(math.atan2(-dz, dx), 5), round(lengths.max(), 2), round(lengths.min(), 2)]
        if floating:
            bottom = -2.4
            top = -1.8 + height if site else (-.5 if kind == 5 else -.5 + height)
            if e['id'] == 365643469:
                pins['banano'] = [round(c.x, 1), top, round(c.y, 1)]
        elif site:
            # The harbour plates are at y=0. Both survey and LiDAR heights start
            # there, not at the buried wall foot or the Acquario's raised soffit.
            bottom = 4.2 if site == 'acquario' else -.6
            top = float(height)
        else:
            hs = sample_ground([c[0] for c in coords], [c[1] for c in coords])
            land_h = np.maximum(hs, 0)
            bottom = float(max(-.6, land_h.min() - .6))
            top = float(land_h.mean() + height)
        if not (math.isfinite(top) and bottom < top):
            raise ValueError(f'Invalid elevations for {e["type"]} {e["id"]}: {bottom}, {top}')
        if site:
            print(site, 'base', bottom, 'top', top)
        buildings.append((kind, bottom, top, coords))
        name = tags.get('name', '')
        if e['id'] == 725294304 or (name.startswith('Magazzini del Cotone') and 'magazzini' not in pins):
            c = poly.centroid
            pins['magazzini'] = [round(c.x, 1), round(top + 2, 1), round(c.y, 1)]
print('buildings', len(buildings), 'municipal volumes', matched, 'LiDAR heights', sampled)

flat = []
flat.append(len(buildings))
for kind, bottom, top, coords in buildings:
    flat += [len(coords), kind, round(bottom * 10), round(top * 10)]
    for x, z in coords:
        flat += [round(x * 4), round(z * 4)]
building_data = base64.b64encode(np.asarray(flat, dtype='<i2').tobytes()).decode()

# Elevated roads, including the Sopraelevata Aldo Moro beside the Porto Antico.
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
    line = [round(lanes * 3.4 + 1.2, 1)]
    for (x, z), h in zip(pts, hs):
        line += [round(x, 1), round(float(max(h, 0)) + rise, 1), round(z, 1)]
    bridges.append(line)

for key, lat, lon, height in [('lanterna', 44.4045519, 8.9046428, 0), ('oldCity', 44.40773, 8.93132, 34),
                              ('sanGiorgio', 44.4091808, 8.928794, 26), ('biosfera', 44.4098291, 8.9254818, 0)]:
    x, z = scene(lat, lon)
    pins[key] = [round(x, 1), round(float(max(sample_ground(x, z), 0)) + height, 1), round(z, 1)]

city = {
    'source': 'OpenStreetMap contributors (ODbL); Comune di Genova, CTC 2018 and LiDAR 3830, adapted (CC BY 4.0); Terrarium elevation tiles, Mapzen/Tilezen on AWS Open Data',
    'frame': {'lat': LAT0, 'lon': LON0, 'bearing': round(math.degrees(PHI), 2), 'offset': round(DZ, 2)},
    'land': rings(split(land, True)), 'far': rings(split(land, False)),
    'terrain': [{'half': HALF, 'step': STEP, 'data': pack(near_h)},
                {'half': FAR_HALF, 'step': FAR_STEP, 'data': pack(far_h)}],
    'buildings': building_data, 'details': details, 'courtyards': courtyards,
    'bridges': bridges, 'pins': pins, 'fill': fill_bits,
}
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, 'w', encoding='utf8', newline='\n') as f:
    f.write('// Generated by tools/bake_city.py. See Bigo.city.source for attribution. Do not edit.\n')
    f.write("'use strict';\nBigo.city = " + json.dumps(city, separators=(',', ':')) + ';\n')
print('wrote', out, os.path.getsize(out), 'pins', pins)
