"""Bake open geospatial data into rolli/data/street.js (Bigo-style pipeline).

Usage:
  python rolli/tools/bake_street.py CACHE_DIR rolli/data/street.js

Coordinate system (right-handed, metric, zero mirroring):
  Origin (0, 0, 0): Center of Palazzo Rosso's Via Garibaldi 18 facade at street level
                    (EPSG:7791 E=494595.19, N=4917557.22, DTM=19.49 m ASL).
  +X: ESE along Via Garibaldi (toward Piazza Fontane Marose, x ~ +200 m).
  -X: WNW along Via Garibaldi (toward Piazza della Meridiana, x ~ -85 m).
  +Y: Up (meters above Palazzo Rosso street threshold).
  +Z: SSW into Palazzo Rosso & toward Centro Storico / Porto Antico / sea.
  -Z: NNE across Via Garibaldi into Palazzo Bianco / Tursi & Castelletto hills.
"""
import base64, json, math, os, sqlite3, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from pyproj import Transformer
from shapely import wkb, STRtree, force_2d, set_precision, transform
from shapely.geometry import Polygon, MultiPolygon, shape
from shapely.ops import unary_union
from fetch_street import DSM_TILES, DTM_TILES, ORTHO_BOUNDS

# Exact survey origin & bearing derived from Comune CTC 2018 Palazzo Rosso north facade
OX, OY = 494595.19, 4917557.22
PHI = math.radians(-17.739)
COS_P, SIN_P = math.cos(PHI), math.sin(PHI)
GROUND_ASL = 19.49  # LiDAR DTM at Via Garibaldi 18 threshold

T_WGS_7791 = Transformer.from_crs('EPSG:4326', 'EPSG:7791', always_xy=True)
T_7791_WGS = Transformer.from_crs('EPSG:7791', 'EPSG:4326', always_xy=True)


def en_to_local(e, n):
    de, dn = e - OX, n - OY
    x = de * COS_P + dn * SIN_P
    z = de * SIN_P - dn * COS_P
    return x, z


def local_to_en(x, z):
    e = OX + x * COS_P + z * SIN_P
    n = OY + x * SIN_P - z * COS_P
    return e, n


def wgs_to_local(lon, lat):
    e, n = T_WGS_7791.transform(lon, lat)
    return en_to_local(e, n)


def gpkg_wkb(blob):
    flags = blob[3]
    env = (flags >> 1) & 7
    hdr = 8 + (0, 32, 48, 48, 64)[env]
    return wkb.loads(blob[hdr:])


def load_asc(path):
    with open(path) as f:
        hdr = {}
        for _ in range(6):
            k, v = f.readline().split()
            hdr[k.lower()] = float(v)
        arr = np.loadtxt(f, dtype=np.float32)
    return hdr, arr


def sample_asc(hdr, arr, e, n):
    c = (e - hdr['xllcorner']) / hdr['cellsize']
    r = hdr['nrows'] - 1 - (n - hdr['yllcorner']) / hdr['cellsize']
    ci, ri = math.floor(c), math.ceil(r)
    if 0 <= ri < arr.shape[0] and 0 <= ci < arr.shape[1]:
        v = float(arr[ri, ci])
        if v > -900:
            return v
    return None


class Terrarium:
    def __init__(self, cache):
        self.cache = cache
        self.tiles = {}

    def sample(self, lon, lat, zoom=14):
        n = 2 ** zoom
        xf = (lon + 180.0) / 360.0 * n
        yf = (1.0 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2.0 * n
        tx, ty = int(xf), int(yf)
        key = (zoom, tx, ty)
        if key not in self.tiles:
            p = os.path.join(self.cache, f'terrarium-{zoom}-{tx}-{ty}.png')
            if not os.path.exists(p):
                self.tiles[key] = None
            else:
                self.tiles[key] = np.array(Image.open(p).convert('RGB'), dtype=np.float32)
        arr = self.tiles[key]
        if arr is None:
            return None
        px = min(255, max(0, int((xf - tx) * 256)))
        py = min(255, max(0, int((yf - ty) * 256)))
        r, g, b = arr[py, px]
        return (r * 256.0 + g + b / 256.0) - 32768.0


def osm_buildings(cache):
    with open(os.path.join(cache, 'buildings_local.json'), encoding='utf8') as f:
        ways = json.load(f)['elements']
    shapes, tags = [], []
    for way in ways:
        props = way.get('tags', {})
        if not ('building:levels' in props or 'name' in props):
            continue
        points = [(p['lon'], p['lat']) for p in way['geometry']]
        if len(points) < 4 or points[0] != points[-1]:
            continue
        shapes.append(Polygon([T_WGS_7791.transform(*xy) for xy in points]).buffer(0))
        tags.append(props)
    tree = STRtree(shapes)

    def match(poly):
        best, result = .5, {}
        for i in tree.query(poly):
            overlap = shapes[i].intersection(poly).area / poly.area
            if overlap > best:
                best, result = overlap, tags[i]
        return result
    return match


def roof_sampler(cache):
    photo = Image.open(os.path.join(cache, 'garibaldi.jpg')).convert('RGB')
    west, south, east, north = ORTHO_BOUNDS
    sx, sy = photo.width / (east - west), photo.height / (north - south)

    def sample(poly):
        x0, y0, x1, y1 = poly.bounds
        if x0 < west or y0 < south or x1 > east or y1 > north:
            return [-1, -1, -1]
        left, top = int((x0 - west) * sx), int((north - y1) * sy)
        crop = photo.crop((left, top, math.ceil((x1 - west) * sx), math.ceil((north - y0) * sy)))
        mask = Image.new('1', crop.size)
        draw = ImageDraw.Draw(mask)
        for i, ring in enumerate([poly.exterior, *poly.interiors]):
            draw.polygon([((e - west) * sx - left, (north - n) * sy - top)
                          for e, n, *_ in ring.coords], fill=int(i == 0))
        return np.median(np.asarray(crop)[np.asarray(mask)], axis=0).astype(int).tolist()
    return sample


def pieces(poly):
    """Snap once in scene coordinates, before matching roofs to individual wall parts."""
    def project(e, n, height):
        x, z = en_to_local(e, n)
        return x * 20, z * 20, (height - GROUND_ASL) * 20

    local = set_precision(transform(poly, project, interleaved=False, include_z=True), 1)
    if local.is_empty:
        raise ValueError(f'Survey polygon smaller than grid: {poly.bounds}')
    return local.geoms if local.geom_type == 'MultiPolygon' else [local]


def check_roof_junction(fid, roof, surfaces):
    # On these two ELE_CP outlines the internal join to a higher roof was digitised at
    # street eaves. Use nearby DSM heights there, never at the exposed street edge.
    if fid not in (33761, 33913):
        return roof
    hdr, raster = surfaces[1 if fid == 33761 else 0]
    points = []
    for e, n, height in roof.exterior.coords:
        x, z = en_to_local(e, n)
        if (fid == 33761 and z > -64) or (fid == 33913 and 66 < x < 70.5 and z > 9):
            values = [v for dx in (-1, 0, 1) for dy in (-1, 0, 1)
                      if (v := sample_asc(hdr, raster, e + dx, n + dy)) is not None]
            if not values:
                raise ValueError(f'Missing DSM samples for roof {fid} at {e}, {n}')
            height = float(np.median(values))
        points.append((e, n, height))
    return Polygon(points, roof.interiors)


def roof_parts(roof, footprint, eaves, assigned):
    # Intersect in plan only. GEOS would otherwise average wall-base and ridge Z at cuts.
    clipped = force_2d(roof).intersection(footprint, grid_size=1)
    if clipped.area < 1:
        return
    for previous, _ in assigned:
        if clipped.intersection(previous).area > 0:
            clipped = clipped.difference(force_2d(previous), grid_size=1)
    if clipped.area < 1:
        return
    coords = np.array(roof.exterior.coords[:-1])
    heights = {(x, z): y for ring in [roof.exterior, *roof.interiors] for x, z, y in ring.coords}
    # CTC sometimes assigns eaves height to the entire rim of an opening (e.g. the
    # Rosso lift). Fit the surrounding slope without those points, not a pit to the eaves.
    openings = {(x, z) for ring in footprint.interiors for x, z in ring.coords}
    anchors = np.array([v for v in coords if tuple(v[:2]) not in openings or v[2] > eaves + 2])
    if len(anchors) < 3:
        anchors = coords
    design = np.column_stack((anchors[:, :2], np.ones(len(anchors))))
    plane, _, rank, _ = np.linalg.lstsq(design, anchors[:, 2], rcond=None)

    def lift(ring):
        for x, z in ring.coords:
            y = heights.get((x, z))
            if y is None or (rank == 3 and (x, z) in openings and y <= eaves + 2):
                y = np.clip(plane @ [x, z, 1], coords[:, 2].min(), coords[:, 2].max())
            yield x, z, max(eaves, y)

    parts = [clipped] if clipped.geom_type == 'Polygon' else clipped.geoms
    for part in parts:
        if part.geom_type == 'Polygon':
            yield Polygon(list(lift(part.exterior)), [list(lift(r)) for r in part.interiors])


def encode_buildings(items):
    """Int16 volumes with nested rings and roof facets. XYZ coordinates in 5 cm units."""
    out = [len(items)]

    def polygon(local, roof=False):
        out.append(1 + len(local.interiors))
        for ring in [local.exterior, *local.interiors]:
            out.append(len(ring.coords) - 1)
            for x, z, *height in ring.coords[:-1]:
                out.extend((round(x), round(z)))
                if roof:
                    out.append(round(height[0]))

    for poly, kind, bot, top, levels, raised, swatch, front, roofs in items:
        out.extend((kind, round(bot * 20), round(top * 20), levels, int(raised), front))
        out.extend(swatch)
        polygon(poly)
        out.append(len(roofs))
        for roof, colour in roofs:
            out.extend(colour)
            polygon(roof, True)
    return base64.b64encode(struct.pack(f'<{len(out)}h', *out)).decode('ascii')


def encode_grid(vals):
    arr = [int(round(max(-3200, min(3200, v)) * 10)) for v in vals]
    return base64.b64encode(struct.pack(f'<{len(arr)}h', *arr)).decode('ascii')


def main():
    cache, out_path = sys.argv[1], sys.argv[2]
    print('Loading LiDAR DTM & Terrarium...')
    tiles = [load_asc(os.path.join(cache, name)) for name in DTM_TILES]
    surfaces = [load_asc(os.path.join(cache, name)) for name in DSM_TILES]
    ter = Terrarium(cache)

    def elev_asl(e, n):
        for hdr, tile in tiles:
            v = sample_asc(hdr, tile, e, n)
            if v is not None:
                return v
        lon, lat = T_7791_WGS.transform(e, n)
        v = ter.sample(lon, lat, 14)
        if v is None:
            v = ter.sample(lon, lat, 11)
        return v if v is not None else 0.0

    # 1. Load Rolli palaces GeoJSON (CC BY 4.0)
    print('Loading Palazzi_Rolli.geojson...')
    gj = json.load(open(os.path.join(cache, 'Palazzi_Rolli.geojson'), encoding='utf8'))
    rolli_by_unesco = {}
    osm = osm_buildings(cache)
    sample = roof_sampler(cache)

    def tx_geom(g):
        if g.geom_type == 'Polygon':
            ext = [T_WGS_7791.transform(x, y) for x, y in g.exterior.coords]
            ints = [[T_WGS_7791.transform(x, y) for x, y in r.coords] for r in g.interiors]
            return Polygon(ext, ints)
        elif g.geom_type == 'MultiPolygon':
            return MultiPolygon([tx_geom(p) for p in g.geoms])
        return g

    for f in gj['features']:
        pr = f['properties']
        addr = str(pr.get('INDIRIZZO') or '').strip()
        name = str(pr.get('NOME_PALAZZO') or '').strip()
        g7 = tx_geom(shape(f['geometry']))
        if not g7.is_valid:
            g7 = g7.buffer(0)
        bussoli = []
        for y in (1576, 1588, 1599, 1614, 1664):
            v = str(pr.get(f'N_BUSSOLO_{y}') or '').strip()
            bussoli.append(int(v) if v.isdigit() else 0)
        is_rosso = 'rosso' in name.lower() and 'garibaldi' in addr.lower()
        is_garibaldi = 'garibaldi' in addr.lower()
        if is_garibaldi:
            uid = pr.get('ID_UNESCO') or addr
            if uid not in rolli_by_unesco:
                rolli_by_unesco[uid] = {
                    'id': str(uid),
                    'name': name,
                    'addr': addr,
                    'year': str(pr.get('ANNO_DI_COSTRUZIONE') or '').strip(),
                    'bussoli': bussoli,
                    'best': min([b for b in bussoli if b > 0], default=0),
                    'rosso': is_rosso,
                    'geoms': [],
                }
            rolli_by_unesco[uid]['geoms'].append(g7)

    # Compute label anchor (x, z, top_y) for each Via Garibaldi Rolli palace
    rolli_cards = []
    for uid, rec in rolli_by_unesco.items():
        u = unary_union(rec['geoms'])
        c = u.centroid
        lx, lz = en_to_local(c.x, c.y)
        # Extract civic number for sorting
        num_str = ''.join(ch for ch in rec['addr'] if ch.isdigit())
        num = int(num_str) if num_str else 99
        # Find edge closest to Via Garibaldi (z ~ 0) for street-side marker
        pts = []
        geoms = list(u.geoms) if u.geom_type == 'MultiPolygon' else [u]
        for gp in geoms:
            for e, n in gp.exterior.coords:
                pts.append(en_to_local(e, n))
        xs = [p[0] for p in pts]
        zs = [p[1] for p in pts]
        side = 'S' if lz > 0 else 'N'
        street_z = min(zs) if side == 'S' else max(zs)
        rolli_cards.append({
            'id': rec['id'],
            'num': num,
            'name': rec['name'],
            'addr': rec['addr'],
            'year': rec['year'],
            'bussoli': rec['bussoli'],
            'best': rec['best'],
            'rosso': rec['rosso'],
            'side': side,
            'x': round(lx, 1),
            'z': round(lz, 1),
            'fx': 2 if rec['rosso'] else round(0.5 * (min(xs) + max(xs)), 1),
            'fz': round(street_z, 1),
            'w': round(max(xs) - min(xs), 1),
        })
    rolli_cards.sort(key=lambda r: -r['fx'])  # East (Fontane Marose) -> West (Meridiana)
    print(f'Via Garibaldi Rolli palaces: {len(rolli_cards)}')

    # 2. Query Comune CTC 2018 UN_VOL within ~900m radius of Palazzo Rosso
    print('Querying Comune CTC 2018 UN_VOL buildings...')
    con = sqlite3.connect(os.path.join(cache, '02_IMMOBILI_ANTROPIZZAZIONI.gpkg'))
    R = 850.0
    rows = con.execute("""
        SELECT u.fid, u.geom, u.UN_VOL_AV, u.UN_VOL_QE, u.POR_NAME
        FROM UN_VOL u
        JOIN rtree_UN_VOL_geom r ON u.fid = r.id
        WHERE r.maxx >= ? AND r.minx <= ?
          AND r.maxy >= ? AND r.miny <= ?
    """, (OX - R, OX + R, OY - R, OY + R)).fetchall()
    print(f'Raw UN_VOL candidates: {len(rows)}')

    buildings = []
    # Keep the survey order (including roof colour seeds) when adding modelled details.
    features = {}
    detail_ids = {3789: 'biosfera', 4516: 'loggia_view'}
    # Identify only the four surveyed volumes replaced by the museum model.
    palace = {5201: 3, 4963: 4, 5056: 5, 5141: 6}
    # Separate UN_VOL records belong to the same street elevation, including porticoes.
    fronts = {fid: number for number, fids in {
        9: (5717, 5280), 11: (5666,), 12: (5025, 5007),
        14: (5049, 5137), 16: (5053, 5087, 5063),
        18: (5201,), 19: (5313, 5261, 5145, 5105, 5089),
    }.items() for fid in fids}
    street_names = {}
    garibaldi_union_list = [unary_union(rec['geoms']) for rec in rolli_by_unesco.values() if not rec['rosso']]
    garibaldi_union = unary_union(garibaldi_union_list) if garibaldi_union_list else None

    for fid, blob, h_rel, eaves, por in rows:
        if h_rel is None or h_rel <= 0 or por == 'sotterranea':
            continue
        g = gpkg_wkb(blob)
        polys = list(g.geoms) if g.geom_type == 'MultiPolygon' else [g]
        for poly in polys:
            c = poly.centroid
            lx, lz = en_to_local(c.x, c.y)
            dist = math.hypot(lx, lz)
            if dist > 820.0:
                continue
            top = eaves - GROUND_ASL
            raised = por != 'al suolo'
            bot = top - h_rel
            if not raised:
                bot = min(bot, elev_asl(c.x, c.y) - GROUND_ASL) - 3
            props = osm(poly)
            levels = props.get('building:levels', '')
            levels = int(levels) if levels.isdigit() and 0 < int(levels) < 40 else 0
            name = props.get('name', '')
            if name.startswith('Palazzo ') and -50 < lx < 215 and -42 < lz < 38:
                street_names.setdefault(name, []).append(poly)

            # Kind code:
            #  0 = regular Genoese historic fabric
            #  1 = Via Garibaldi Rolli palace (noble ashlar/terracotta/ochre palette)
            #  2 = monumental / civic / church (tall or wide)
            kind = 0
            if garibaldi_union is not None and dist < 260 and poly.intersects(garibaldi_union):
                if poly.intersection(garibaldi_union).area / poly.area > 0.25:
                    kind = 1
            elif h_rel > 28 or poly.area > 1200:
                kind = 2

            swatch = sample(poly)
            for part in pieces(poly):
                if fid in detail_ids:
                    features[detail_ids[fid]] = len(buildings)
                buildings.append((force_2d(part), palace.get(fid, kind), bot, top, levels, raised, swatch, fronts.get(fid, 0), []))

    # A slope can bridge multiple survey volumes, including the top of a portico.
    tree = STRtree([b[0] for b in buildings])
    for fid, blob in con.execute("""
        SELECT u.fid, u.geom FROM ELE_CP u JOIN rtree_ELE_CP_geom r ON u.fid = r.id
        WHERE r.maxx >= ? AND r.minx <= ? AND r.maxy >= ? AND r.miny <= ?
          AND u.ty_name != 'pensilina, tettoia'
    """, (OX - R, OX + R, OY - R, OY + R)):
        for roof in gpkg_wkb(blob).geoms:
            colour = sample(roof)
            for slope in pieces(check_roof_junction(fid, roof, surfaces)):
                for i in tree.query(slope):
                    volume = buildings[i]
                    eaves = round(volume[3] * 20)
                    if max(v[2] for v in slope.exterior.coords) <= eaves + 1:
                        continue
                    for face in roof_parts(slope, volume[0], eaves, volume[-1]):
                        volume[-1].append((face, colour))
    con.close()
    if set(features) != set(detail_ids.values()):
        raise ValueError('Missing Biosfera or Loggia view survey volume')
    print(f'{len(buildings)} volumes, {sum(len(b[-1]) for b in buildings)} surveyed roof facets')
    names = []
    for name, polys in sorted(street_names.items()):
        centre = unary_union(polys).centroid
        x, z = en_to_local(centre.x, centre.y)
        names.append([name, round(x, 1), round(z, 1)])
    print('OSM:', names)

    # Individual crowns visible in the 2021 ortho, on the terraces flanking Tursi.
    # Use the surface model rather than assigning the same height to every tree.
    trees = []
    for x, z, radius in [
        (-13, -14, 4.6), (-14, -35, 2.3), (2, -24, 4.8), (9, -28, 5),
        (-22, -56, 4.5), (-21, -66, 4), (-2, -56, 3),
        (61, -21, 3.6), (71, -22, 3.8), (78, -23, 4.3), (85, -21, 2.5),
        (62, -32, 4), (62, -40, 3.5), (73, -39, 3), (76, -33, 4), (85, -35, 3),
        (61, -62, 3), (77, -65, 3), (83, -64, 4.8), (91, -57, 3.2),
    ]:
        e, n = local_to_en(x, z)
        canopy = [v for hdr, raster in surfaces for dx in range(-2, 3) for dy in range(-2, 3)
                  if (v := sample_asc(hdr, raster, e + dx, n + dy)) is not None]
        height = float(np.percentile(canopy, 80)) - elev_asl(e, n)
        if height > 2:
            trees.append([x, z, radius, round(height, 1)])

    # Grid boundaries coincide with complete cells of the next coarser mesh.
    def make_grid(xmin, xmax, zmin, zmax, nx, nz):
        vals = []
        for iz in range(nz):
            z = zmin + (zmax - zmin) * iz / (nz - 1)
            for ix in range(nx):
                x = xmin + (xmax - xmin) * ix / (nx - 1)
                e, n = local_to_en(x, z)
                y = elev_asl(e, n) - GROUND_ASL
                vals.append(y)
        return {'x0': xmin, 'x1': xmax, 'z0': zmin, 'z1': zmax, 'nx': nx, 'nz': nz, 'y': encode_grid(vals)}

    print('Baking terrain grids...')
    street_grid = make_grid(-130, 250, -110, 90, 191, 101)
    near_grid = make_grid(-850, 850, -850, 850, 171, 171)
    # Wide grid covering Porto Antico, Lanterna, and mountain amphitheatre
    far_grid = make_grid(-1800, 1800, -1400, 1800, 73, 65)

    # 4. Bake key shoreline polyline (Porto Antico / sea reference from Mirador)
    shore_lines = []
    shore_path = os.path.join(cache, 'shore.json')
    if os.path.exists(shore_path):
        sj = json.load(open(shore_path, encoding='utf8'))
        for el in sj.get('elements', []):
            if el.get('type') != 'way' or not el.get('geometry'):
                continue
            pts = []
            for nd in el['geometry']:
                lx, lz = wgs_to_local(nd['lon'], nd['lat'])
                if -1400 <= lx <= 1400 and -400 <= lz <= 1500:
                    pts.append([round(lx, 1), round(lz, 1)])
            if len(pts) >= 2:
                shore_lines.append(pts)

    # 5. Compute exact Via Garibaldi walkable corridor centerline
    # Runs from Piazza Fontane Marose (x=+215, z=-5) past Palazzo Rosso (x=0, z=-4.5) to Piazza Meridiana (x=-88, z=-4.5)
    # Sample street DTM along Via Garibaldi to capture the gentle real slope!
    street_pts = []
    for x in range(-95, 226, 5):
        e, n = local_to_en(x, -4.5)
        y = float(elev_asl(e, n) - GROUND_ASL)
        street_pts.append([x, round(y, 2)])

    # Key Genoa landmarks visible from Palazzo Rosso Mirador (exact local coords!)
    landmarks = []
    for key, label_en, label_it, lon, lat, h in [
        ('bigo', 'Il Bigo (Porto Antico)', 'Il Bigo (Porto Antico)', 8.92694, 44.40905, 40.0),
        ('lanterna', 'La Lanterna', 'La Lanterna', 8.90456, 44.40461, 117.0),
        ('sanlorenzo', 'San Lorenzo Cathedral', 'Cattedrale di San Lorenzo', 8.93142, 44.40755, 60.0),
        ('castelletto', 'Spianata Castelletto', 'Spianata Castelletto', 8.93338, 44.41432, 72.0),
        ('tursi', 'Palazzo Doria-Tursi', 'Palazzo Doria-Tursi', 8.93275, 44.41145, 26.0),
        ('bianco', 'Palazzo Bianco', 'Palazzo Bianco', 8.93188, 44.41165, 24.0),
    ]:
        lx, lz = wgs_to_local(lon, lat)
        e, n = T_WGS_7791.transform(lon, lat)
        y_base = float(elev_asl(e, n) - GROUND_ASL)
        landmarks.append({
            'id': key, 'en': label_en, 'it': label_it,
            'x': round(float(lx), 1), 'z': round(float(lz), 1),
            'y': round(y_base, 1), 'h': float(h),
        })

    payload = {
        'meta': {
            'origin_7791': [OX, OY],
            'phi_deg': round(math.degrees(PHI), 3),
            'ground_asl': GROUND_ASL,
            'sea_y': round(-GROUND_ASL, 2),
            'sources': [
                'Comune di Genova CTC 2018 UN_VOL + ELE_CP, Ortofoto 2021 (CC BY 4.0)',
                'Comune di Genova LiDAR 1m DTM sheet 38, DSM 3830/3840 (CC BY 4.0)',
                'Comune di Genova Palazzi dei Rolli GeoJSON (CC BY 4.0)',
                'AWS Open Data Mapzen Terrarium elevation tiles',
                'OpenStreetMap contributors (ODbL)',
            ],
        },
        'buildings': encode_buildings(buildings),
        'features': features,
        'osmNames': names,
        'trees': trees,
        'local': street_grid,
        'near': near_grid,
        'far': far_grid,
        'street': street_pts,
        'rolli': rolli_cards,
        'landmarks': landmarks,
        'shore': shore_lines,
    }

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, 'w', encoding='utf8') as f:
        f.write('/* Auto-generated by rolli/tools/bake_street.py — open geospatial data (CC BY 4.0 / ODbL). */\n')
        f.write('window.STREET = ')
        json.dump(payload, f, separators=(',', ':'), ensure_ascii=False)
        f.write(';\n')
    print(f'Wrote {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)')


if __name__ == '__main__':
    main()
