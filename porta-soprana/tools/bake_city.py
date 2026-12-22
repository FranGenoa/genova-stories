"""Bake porta-soprana/data/city.js: present-day map context around Porta Soprana.

  python porta-soprana/tools/fetch_city.py [CACHE]   # once, needs network
  python porta-soprana/tools/bake_city.py  [CACHE]

Frame (porta-soprana/js/form.js): origin EPSG:7791 E 494782.11 N 4916922.01, x east, y up,
z south, grid north. Baked y is CTC/LiDAR elevation minus DATUM (the CTC base of the house,
UN_VOL 1019, which interior.js also uses as its fallback y0). js/streets.js shifts everything
at runtime if PortaSoprana.form.frame.y0 or PortaSoprana.y0 is set.

What is measured and what is estimated:
  measured  building footprints, eaves (UN_VOL_QE), pitched roof facets (ELE_CP), paving
            outlines by class (AC_PED, AC_VEI, PAR_AR), retaining walls (MU_SOS), the bastion
            stub (MU_DIV), ground (DTM 1 m), tree positions and heights (DSM - DTM),
            roof tints (2021 orthophoto medians), names (OpenStreetMap).
  estimated facade tints (a typical Genoese palette, assigned per building), paving tints,
            the spacing of stone curbs on the brick ramp, tree crown shapes, wall thickness.
"""
import base64, json, math, os, sqlite3, sys, zlib

import numpy as np
import shapely
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy import ndimage
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import linemerge, unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    os.path.expanduser('~'), '.cache', 'genova-stories', 'porta-soprana')
OUT = os.path.join(HERE, '..', 'data', 'city.js')

OE, ON = 494782.11, 4916922.01
DATUM = 24.764           # form.dimensions.house.base (CTC UN_VOL 1019)
NEAR_R = 170             # full detail: surveyed roof facets
FAR_R = 380              # flat-topped ring
PAVE_R = 150
Q = 50                   # Int16 positions in 2 cm units (+-655 m)
GRID = [(-128, 2, 129), (-416, 8, 105)]   # (start, step, count) for x and z
ORTHO_HALF, ORTHO_PX = 400, 4000
RESERVED = {'gate': (956, 1003, 971, 984, 980), 'house': (1019,), 'cloister': (1063,)}
RESERVED_FID = {f: k for k, v in RESERVED.items() for f in v}
RAMP_FID = 2677          # AC_PED: the brick ramp from the house up to the gate
BASTION_FID = 18         # MU_DIV 'bastione' south of the south tower

# Kinds, mapped to the theme palette in js/streets.js.
FACADE, ROOF, WALK, ROAD, STEPS, BRICK, GROUND, GREEN, STONE, CROWN, TRUNK, FAR, RESERVED_KIND, CURB = range(14)

# Estimated: common Genoese facade tints (ochre, salmon, cream, yellow, pink, grey, brick).
FACADES = ['#d8b27a', '#d79a74', '#e3d3ae', '#e2c27c', '#d6a596', '#cfc6b4', '#c98f62', '#e6dcc4', '#b97858']
MODERN = ['#d2cbbd', '#c9c2b4', '#bdb6aa']   # stone-clad 1930s-1970s blocks around Piazza Dante
TINT = {WALK: '#a8a195', ROAD: '#5f5f62', STEPS: '#a29c90', BRICK: '#9a5b43', CURB: '#b3ab9c',
        GROUND: '#aba395', GREEN: '#6d7a4c', STONE: '#b4a98f'}


def hexrgb(h):
    h = h.lstrip('#')
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def gpkg(blob):
    b = bytes(blob)
    return shapely.from_wkb(b[8 + (0, 32, 48, 48, 64)[(b[3] >> 1) & 7]:])


def local(geom):
    """EPSG:7791 (+ absolute Z) to the story frame; z points south, y is above DATUM."""
    def f(c):
        out = np.empty_like(c)
        out[:, 0] = c[:, 0] - OE
        out[:, 1] = ON - c[:, 1]
        if c.shape[1] > 2:
            out[:, 2] = c[:, 2] - DATUM
        return out
    return shapely.transform(geom, f, include_z=geom.has_z)


def polys(geom):
    if geom.is_empty:
        return []
    if geom.geom_type == 'Polygon':
        return [geom]
    return [g for g in getattr(geom, 'geoms', []) if g.geom_type == 'Polygon' and not g.is_empty]


# ------------------------------------------------------------------ LiDAR (1 m cells)
HALF = 560


def raster(prefix):
    size = 2 * HALF
    out = np.full((size, size), np.nan, np.float32)
    x = -HALF + .5 + np.arange(size)
    z = -HALF + .5 + np.arange(size)
    e = OE + x[None, :]
    n = ON - z[:, None]
    for sheet in ('3830', '3820'):
        with open(os.path.join(CACHE, f'{prefix}{sheet}.asc')) as f:
            hdr = {}
            for _ in range(6):
                k, v = f.readline().split()
                hdr[k.lower()] = float(v)
            arr = np.loadtxt(f, dtype=np.float32)
        col = np.floor(e - hdr['xllcorner']).astype(int) + 0 * n.astype(int)
        row = int(hdr['nrows']) - 1 - np.floor(n - hdr['yllcorner']).astype(int) + 0 * e.astype(int)
        ok = (row >= 0) & (row < arr.shape[0]) & (col >= 0) & (col < arr.shape[1]) & np.isnan(out)
        vals = np.full(out.shape, np.nan, np.float32)
        vals[ok] = arr[row[ok], col[ok]]
        vals[vals < -900] = np.nan
        out = np.where(np.isnan(out), vals, out)
    if np.isnan(out).any():
        idx = ndimage.distance_transform_edt(np.isnan(out), return_distances=False, return_indices=True)
        out = out[tuple(idx)]
    return out - DATUM


print('LiDAR...')
DTM = raster('DTM')
DSM = raster('DSM')


def sample(grid, x, z):
    scalar = np.ndim(x) == 0
    x = np.atleast_1d(np.asarray(x, float))
    z = np.atleast_1d(np.asarray(z, float))
    v = ndimage.map_coordinates(grid, [z.ravel() + HALF - .5, x.ravel() + HALF - .5], order=1, mode='nearest')
    return float(v[0]) if scalar else v.reshape(x.shape)


def poly_cells(poly, pad=0.0):
    """Row/column indices of 1 m cells whose centres fall inside the polygon."""
    x0, z0, x1, z1 = poly.buffer(pad).bounds if pad else poly.bounds
    c0, c1 = int(math.floor(x0 + HALF)), int(math.ceil(x1 + HALF))
    r0, r1 = int(math.floor(z0 + HALF)), int(math.ceil(z1 + HALF))
    xs = -HALF + .5 + np.arange(c0, c1)
    zs = -HALF + .5 + np.arange(r0, r1)
    if not len(xs) or not len(zs):
        return np.zeros(0, int), np.zeros(0, int)
    gx, gz = np.meshgrid(xs, zs)
    inside = shapely.contains_xy(poly.buffer(pad) if pad else poly, gx, gz)
    rr, cc = np.nonzero(inside)
    return rr + r0, cc + c0


def ground_min(poly):
    rr, cc = poly_cells(poly, .8)
    pts = np.array(poly.exterior.coords)
    v = list(sample(DTM, pts[:, 0], pts[:, 1]))
    if len(rr):
        v.append(float(DTM[rr, cc].min()))
    return float(min(v))


# ------------------------------------------------------------------ orthophoto
print('Orthophoto...')
ORTHO = Image.open(os.path.join(CACHE, 'soprana-ortho-800.jpg')).convert('RGB')
OPX = ORTHO_PX / (2 * ORTHO_HALF)


def ortho_median(poly):
    x0, z0, x1, z1 = poly.bounds
    if x0 < -ORTHO_HALF or z0 < -ORTHO_HALF or x1 > ORTHO_HALF or z1 > ORTHO_HALF:
        return None
    left, top = int((x0 + ORTHO_HALF) * OPX), int((z0 + ORTHO_HALF) * OPX)
    right, bottom = math.ceil((x1 + ORTHO_HALF) * OPX) + 1, math.ceil((z1 + ORTHO_HALF) * OPX) + 1
    crop = ORTHO.crop((left, top, right, bottom))
    mask = Image.new('1', crop.size)
    draw = ImageDraw.Draw(mask)
    for i, ring in enumerate([poly.exterior, *poly.interiors]):
        draw.polygon([((x + ORTHO_HALF) * OPX - left, (z + ORTHO_HALF) * OPX - top) for x, z, *_ in ring.coords],
                     fill=int(i == 0))
    px = np.asarray(crop)[np.asarray(mask)]
    if len(px) < 6:
        return None
    # Drop the darkest third: shadows on the north slopes of roofs bias the median.
    lum = px.sum(1)
    px = px[lum >= np.percentile(lum, 33)]
    return np.median(px, axis=0).astype(int).tolist()


small = np.asarray(ORTHO.resize((2 * ORTHO_HALF, 2 * ORTHO_HALF), Image.BOX), dtype=np.float32)
EXG = 2 * small[..., 1] - small[..., 0] - small[..., 2]          # excess green, 1 m cells


EXG_S = ndimage.gaussian_filter(EXG, 1.2)


def exg(x, z):
    x = np.asarray(x, float)
    z = np.asarray(z, float)
    return ndimage.map_coordinates(EXG_S, [z.ravel() + ORTHO_HALF - .5, x.ravel() + ORTHO_HALF - .5], order=1,
                                   mode='constant', cval=0).reshape(x.shape)


# ------------------------------------------------------------------ mesh builder
class Mesh:
    def __init__(self):
        self.p, self.c, self.k, self.i = [], [], [], []

    def vert(self, x, y, z, rgb, kind):
        self.p.append((x, y, z))
        self.c.append(rgb)
        self.k.append(kind)
        return len(self.p) - 1

    def tri(self, a, b, c):
        self.i.append((a, b, c))

    def up_triangle(self, pts, rgb, kind):
        """pts: three (x, y, z); orders them so the face looks up (+y)."""
        (ax, ay, az), (bx, by, bz), (cx, cy, cz) = pts
        cross = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
        if abs(cross) < 1e-6:
            return
        if cross > 0:
            pts = [pts[0], pts[2], pts[1]]
        ids = [self.vert(*p, rgb, kind) for p in pts]
        self.tri(*ids)

    def facet(self, poly, height, rgb, kind):
        """Triangulate a polygon in plan; height(x, z) gives y. Shared vertices per facet."""
        if poly.area < .02:
            return
        tris = shapely.constrained_delaunay_triangles(poly)
        cache = {}
        for t in tris.geoms:
            c = list(t.exterior.coords)[:3]
            (ax, az), (bx, bz), (cx, cz) = [(p[0], p[1]) for p in c]
            cross = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
            if abs(cross) < 1e-7:
                continue
            if cross > 0:
                c = [c[0], c[2], c[1]]
            ids = []
            for p in c:
                key = (round(p[0], 3), round(p[1], 3))
                if key not in cache:
                    cache[key] = self.vert(p[0], height(p[0], p[1]), p[1], rgb, kind)
                ids.append(cache[key])
            self.tri(*ids)

    def quad(self, p, q, yp0, yq0, yp1, yq1, rgb, kind):
        """Vertical quad over plan edge p->q; outward normal is to the left of p->q (CW rings)."""
        if yp1 - yp0 < .01 and yq1 - yq0 < .01:
            return
        a = self.vert(p[0], yp0, p[1], rgb, kind)
        b = self.vert(q[0], yq0, q[1], rgb, kind)
        c = self.vert(q[0], yq1, q[1], rgb, kind)
        d = self.vert(p[0], yp1, p[1], rgb, kind)
        self.tri(a, b, c)
        self.tri(a, c, d)

    def encode(self):
        if not self.p:
            return None
        p = np.round(np.array(self.p) * Q)
        if np.abs(p).max() > 32767:
            raise ValueError('position out of Int16 range')
        idx = np.array(self.i, dtype=np.uint32).ravel()
        wide = len(self.p) > 65535
        # Colour and kind are shared by many vertices: store a style table and one index per vertex.
        keys = np.array([[*c, k] for c, k in zip(self.c, self.k)], dtype=np.int32)
        styles, inverse = np.unique(keys, axis=0, return_inverse=True)
        inverse = inverse.ravel()
        return {
            'count': len(self.p), 'triangles': len(self.i),
            'position': b64(p.astype('<i2')),
            'styles': styles.ravel().tolist(),       # [r, g, b, kind] per style
            'style': b64(inverse.astype('<u1' if len(styles) <= 256 else '<u2')),
            'styleWide': len(styles) > 256,
            'index': b64(idx.astype('<u4' if wide else '<u2')), 'wide': wide,
        }


def b64(arr):
    return base64.b64encode(np.ascontiguousarray(arr).tobytes()).decode('ascii')


def walls(mesh, poly, bottom, tops, rgb, kind):
    """tops: dict of (x, z) -> y for vertices higher than the eaves, plus a default 'eaves'."""
    poly = orient(poly, -1.0)        # exterior clockwise in (x, z): outward normal to the left
    for ring in [poly.exterior, *poly.interiors]:
        pts = list(ring.coords)
        for (px, pz, *_), (qx, qz, *_) in zip(pts, pts[1:]):
            chain = [(0.0, (px, pz))]
            seg = LineString([(px, pz), (qx, qz)])
            length = seg.length
            if length < .01:
                continue
            for (x, z), y in tops['extra']:
                d = seg.distance(Point(x, z))
                if d < .06:
                    t = seg.project(Point(x, z))
                    if .02 < t < length - .02:
                        chain.append((t, (x, z)))
            chain.append((length, (qx, qz)))
            chain.sort()
            for (_, a), (_, b) in zip(chain, chain[1:]):
                ya, yb = tops['at'](a), tops['at'](b)
                mesh.quad(a, b, bottom, bottom, ya, yb, rgb, kind)


# ------------------------------------------------------------------ roofs (after rolli)
def roof_parts(roof, footprint, eaves, assigned):
    clipped = shapely.force_2d(roof).intersection(footprint, grid_size=.02)
    if clipped.area < .5:
        return
    for previous, *_ in assigned:
        if clipped.intersection(previous).area > 0:
            clipped = clipped.difference(previous, grid_size=.02)
    if clipped.area < .5:
        return
    coords = np.array(roof.exterior.coords[:-1])
    heights = {(round(x, 2), round(z, 2)): y for ring in [roof.exterior, *roof.interiors] for x, z, y in ring.coords}
    design = np.column_stack((coords[:, :2], np.ones(len(coords))))
    plane, _, rank, _ = np.linalg.lstsq(design, coords[:, 2], rcond=None)
    lo, hi = coords[:, 2].min(), coords[:, 2].max()

    def height(x, z):
        y = heights.get((round(x, 2), round(z, 2)))
        if y is None:
            y = float(np.clip(plane @ [x, z, 1], lo, hi))
        return max(eaves, y)

    for part in polys(clipped):
        if part.area >= .3:
            yield part, height


# ------------------------------------------------------------------ survey volumes
print('Volumes...')
con2 = sqlite3.connect(os.path.join(CACHE, '02_IMMOBILI_ANTROPIZZAZIONI.gpkg'))
con1 = sqlite3.connect(os.path.join(CACHE, '01_VIABILITA_MOBILITA_E_TRASPORTI.gpkg'))


def query(con, layer, cols, r):
    return con.execute(
        f'SELECT u.fid, u.geom{cols} FROM {layer} u JOIN rtree_{layer}_geom t ON u.fid = t.id '
        'WHERE t.maxx >= ? AND t.minx <= ? AND t.maxy >= ? AND t.miny <= ?',
        (OE - r, OE + r, ON - r, ON + r)).fetchall()


def hash01(i):
    return ((i * 2654435761) % 4294967296) / 4294967296


volumes, reserved = [], {k: [] for k in RESERVED}
for fid, blob, av, qe, por in query(con2, 'UN_VOL', ', u.UN_VOL_AV, u.UN_VOL_QE, u.POR_NAME', FAR_R + 40):
    if av is None or qe is None or av <= 0 or por == 'sotterranea':
        continue
    geom = local(shapely.force_2d(gpkg(blob)))
    for poly in polys(geom.buffer(0) if not geom.is_valid else geom):
        c = poly.centroid
        r = math.hypot(c.x, c.y)
        if r > FAR_R or poly.area < 1:
            continue
        top = qe - DATUM
        raised = por != 'al suolo'
        if fid in RESERVED_FID:
            reserved[RESERVED_FID[fid]].append({
                'fid': fid, 'kind': por, 'base': round(qe - av, 3), 'top': round(qe, 3),
                'ring': [round(v, 2) for x, z in orient(poly, -1.0).exterior.coords[:-1] for v in (x, z)]})
            continue
        bottom = qe - av - DATUM if raised else min(qe - av - DATUM, ground_min(poly)) - .6
        poly = shapely.set_precision(poly, .02)
        for part in polys(poly):
            volumes.append({'fid': fid, 'poly': part, 'bottom': bottom, 'top': top, 'near': r <= NEAR_R,
                            'height': av, 'roofs': []})
print(len(volumes), 'volumes,', sum(v['near'] for v in volumes), 'near')

near = [v for v in volumes if v['near']]
tree = shapely.STRtree([v['poly'] for v in near])
facets = 0
for fid, blob in con2.execute(
        'SELECT u.fid, u.geom FROM ELE_CP u JOIN rtree_ELE_CP_geom t ON u.fid = t.id '
        'WHERE t.maxx >= ? AND t.minx <= ? AND t.maxy >= ? AND t.miny <= ? AND u.ty_name != ?',
        (OE - NEAR_R - 60, OE + NEAR_R + 60, ON - NEAR_R - 60, ON + NEAR_R + 60, 'pensilina, tettoia')):
    for roof in polys(local(gpkg(blob))):
        if not roof.has_z:
            continue
        colour = ortho_median(shapely.force_2d(roof))
        for i in tree.query(shapely.force_2d(roof)):
            v = near[i]
            if max(p[2] for p in roof.exterior.coords) <= v['top'] + .05:
                continue
            for part, height in roof_parts(roof, v['poly'], v['top'], v['roofs']):
                v['roofs'].append((part, height, colour))
                facets += 1
print(facets, 'roof facets')

buildings, far = Mesh(), Mesh()
part_table = []     # near volumes: [fid, firstTriangle, triangleCount, minX, minZ, maxX, maxZ, top]
for v in volumes:
    poly, fid = v['poly'], v['fid']
    t_start = len(buildings.i)
    big = poly.area > 700 or v['height'] > 24
    palette = MODERN if big else FACADES
    facade = hexrgb(palette[int(hash01(fid) * len(palette))])
    if not v['near']:
        if poly.area < 30:
            continue
        simple = poly.simplify(1.0, preserve_topology=True)
        for part in polys(simple):
            walls(far, part, v['bottom'], {'extra': [], 'at': lambda p, t=v['top']: t}, facade, FAR)
            far.facet(part, lambda x, z, t=v['top']: t, facade, FAR)
        continue
    flat = ortho_median(poly) or [150, 145, 140]
    extra = []
    covered = []
    for part, height, colour in v['roofs']:
        buildings.facet(part, height, colour or flat, ROOF)
        covered.append(part)
        for ring in [part.exterior, *part.interiors]:
            for x, z in ring.coords[:-1]:
                y = height(x, z)
                if y > v['top'] + .05:
                    extra.append(((x, z), y))
    rest = poly.difference(unary_union(covered), grid_size=.02) if covered else poly
    for part in polys(rest):
        buildings.facet(part, lambda x, z, t=v['top']: t, flat, ROOF)
    lookup = {(round(x, 2), round(z, 2)): y for (x, z), y in extra}

    def at(p, lookup=lookup, top=v['top']):
        return max(top, lookup.get((round(p[0], 2), round(p[1], 2)), top))
    walls(buildings, poly, v['bottom'], {'extra': extra, 'at': at}, facade, FACADE)
    if len(buildings.i) > t_start:
        x0, z0, x1, z1 = poly.bounds
        part_top = max([v['top']] + [y for _, y in extra])
        part_table.append([fid, t_start, len(buildings.i) - t_start,
                      round(x0, 1), round(z0, 1), round(x1, 1), round(z1, 1), round(part_top, 1)])
print('buildings', len(buildings.i), 'far', len(far.i))

# Reserved volumes as placeholders for dev pages; the object and interior builders own them.
placeholders = Mesh()
grey = hexrgb('#c8c0b2')
for name, items in reserved.items():
    for item in items:
        ring = np.array(item['ring']).reshape(-1, 2)
        poly = Polygon(ring)
        bottom = item['base'] - DATUM
        walls(placeholders, poly, bottom, {'extra': [], 'at': lambda p, t=item['top'] - DATUM: t}, grey, RESERVED_KIND)
        placeholders.facet(poly, lambda x, z, t=item['top'] - DATUM: t, grey, RESERVED_KIND)
        placeholders.facet(poly, lambda x, z, t=bottom: t, grey, RESERVED_KIND)

# ------------------------------------------------------------------ walls: retaining walls and the bastion stub
print('Walls...')
stone = hexrgb(TINT[STONE])
retaining = Mesh()
diagnostic = []
for fid, blob in query(con2, 'MU_SOS', '', PAVE_R):
    for line in getattr(local(gpkg(blob)), 'geoms', []):
        pts = np.array(line.coords)
        if len(pts) < 2 or math.hypot(*pts[0, :2]) > PAVE_R:
            continue
        ls = LineString(pts[:, :2])
        if ls.length < .5:
            continue
        # Ends from the DTM a metre and a half either side; the CTC line carries the wall crest.
        for (ax, az, ay), (bx, bz, by) in zip(pts, pts[1:]):
            dx, dz = bx - ax, bz - az
            length = math.hypot(dx, dz)
            if length < .05:
                continue
            nx, nz = -dz / length, dx / length
            lows = []
            for (x, z) in ((ax, az), (bx, bz)):
                side = sample(DTM, [x + 1.5 * nx, x - 1.5 * nx], [z + 1.5 * nz, z - 1.5 * nz])
                lows.append(float(side.min()) - .3)
            tops = [max(ay, lows[0] + 1.1), max(by, lows[1] + 1.1)]
            diagnostic.append(tops[0] - lows[0])
            w = .25
            pa, pb = (ax + nx * w, az + nz * w), (bx + nx * w, bz + nz * w)
            qa, qb = (ax - nx * w, az - nz * w), (bx - nx * w, bz - nz * w)
            retaining.quad(pa, pb, lows[0], lows[1], tops[0], tops[1], stone, STONE)
            retaining.quad(qb, qa, lows[1], lows[0], tops[1], tops[0], stone, STONE)
            top_poly = Polygon([pa, pb, qb, qa])
            if top_poly.area > .01:
                retaining.facet(top_poly.buffer(0), lambda x, z: float(np.interp(
                    LineString([(ax, az), (bx, bz)]).project(Point(x, z)), [0, length], tops)), stone, STONE)
print('retaining wall heights: median', round(float(np.median(diagnostic)), 2), 'max', round(max(diagnostic), 2))

bastion = Mesh()
for fid, blob in query(con2, 'MU_DIV', '', 60):
    for poly in polys(shapely.force_2d(local(gpkg(blob)))):
        rr, cc = poly_cells(poly, -.3)
        top = float(np.percentile(DSM[rr, cc], 85)) if len(rr) else ground_min(poly) + 6
        bottom = ground_min(poly) - .5
        walls(bastion, poly, bottom, {'extra': [], 'at': lambda p, t=top: t}, stone, STONE)
        bastion.facet(poly, lambda x, z, t=top: t, stone, STONE)
        print('bastion', fid, round(bottom + DATUM, 2), round(top + DATUM, 2))

# ------------------------------------------------------------------ ground grids
print('Ground...')


def grid_values(start, step, count):
    xs = start + step * np.arange(count)
    gx, gz = np.meshgrid(xs, xs)
    if step > 2:
        # Average the DTM over the cell so the coarse ring does not alias steep streets.
        y = ndimage.uniform_filter(DTM, size=step)
        h = sample(y, gx, gz)
    else:
        h = sample(DTM, gx, gz)
    green = np.clip((exg(gx, gz) - 6) / 26, 0, 1)
    return h, green


grids = []
for start, step, count in GRID:
    h, g = grid_values(start, step, count)
    grids.append([start, step, count, h, g])
# Stitch: the outer edge of the fine grid follows the coarse grid's straight edges.
(fs, fst, fc, fh, _), (cs, cst, cc_, ch, _) = grids


def coarse_height(x, z):
    u, v = (x - cs) / cst, (z - cs) / cst
    i, j = int(min(math.floor(u), cc_ - 2)), int(min(math.floor(v), cc_ - 2))
    u, v = u - i, v - j
    h00, h10, h01, h11 = ch[j, i], ch[j, i + 1], ch[j + 1, i], ch[j + 1, i + 1]
    if u >= v:
        return h00 + u * (h10 - h00) + v * (h11 - h10)
    return h00 + v * (h01 - h00) + u * (h11 - h01)


for k in range(fc):
    for (j, i) in ((0, k), (fc - 1, k), (k, 0), (k, fc - 1)):
        fh[j, i] = coarse_height(fs + fst * i, fs + fst * j)


def grid_height(x, z):
    for start, step, count, h, _ in grids:
        u, v = (x - start) / step, (z - start) / step
        if 0 <= u <= count - 1 and 0 <= v <= count - 1:
            i, j = int(min(math.floor(u), count - 2)), int(min(math.floor(v), count - 2))
            u, v = u - i, v - j
            h00, h10, h01, h11 = h[j, i], h[j, i + 1], h[j + 1, i], h[j + 1, i + 1]
            if u >= v:
                return float(h00 + u * (h10 - h00) + v * (h11 - h10))
            return float(h00 + v * (h01 - h00) + u * (h11 - h01))
    return float(sample(DTM, x, z))


# ------------------------------------------------------------------ paving draped on the ground triangles
print('Paving...')
paving = Mesh()
near_box = box(GRID[0][0], GRID[0][0], -GRID[0][0], -GRID[0][0])


def drape(poly, rgb, kind, lift):
    for region, (start, step, count) in ((near_box, GRID[0]), (None, GRID[1])):
        part = poly.intersection(region) if region is not None else poly.difference(near_box)
        for piece in polys(part):
            x0, z0, x1, z1 = piece.bounds
            i0, i1 = max(0, int((x0 - start) // step)), min(count - 2, int((x1 - start) // step))
            j0, j1 = max(0, int((z0 - start) // step)), min(count - 2, int((z1 - start) // step))
            cells, planes = [], []
            for j in range(j0, j1 + 1):
                for i in range(i0, i1 + 1):
                    ax, az = start + i * step, start + j * step
                    bx, bz = ax + step, az + step
                    cells.append(Polygon([(ax, az), (bx, az), (bx, bz)]))
                    cells.append(Polygon([(ax, az), (bx, bz), (ax, bz)]))
            if not cells:
                continue
            cuts = shapely.intersection(piece, np.array(cells, dtype=object))
            for cut, cell in zip(cuts, cells):
                if cut.is_empty or cut.area < .005:
                    continue
                corners = list(cell.exterior.coords)[:3]
                cx, cz = sum(p[0] for p in corners) / 3, sum(p[1] for p in corners) / 3
                # Evaluate at points pulled towards the centroid so each corner reads this cell triangle.
                hs = [grid_height(x + (cx - x) * 1e-4, z + (cz - z) * 1e-4) for x, z in corners]
                m = np.linalg.solve([[x, z, 1] for x, z in corners], hs)
                for sub in polys(cut):
                    paving.facet(sub, lambda x, z, m=m: float(m @ [x, z, 1]) + lift, rgb, kind)


def ramp_pattern(poly):
    """Brick ramp crossed by stone curbs. Curb spacing (2.2 m) and width (0.3 m) are estimates."""
    route = None
    for e in OSM:
        if e.get('id') == 373466849 and 'geometry' in e:
            route = LineString([to_local(p['lon'], p['lat']) for p in e['geometry']])
    if route is None:
        return [(poly, BRICK)]
    out = []
    curbs = []
    d = 0.0
    while d < route.length:
        p = route.interpolate(d)
        q = route.interpolate(min(route.length, d + .3))
        dx, dz = q.x - p.x, q.y - p.y
        n = math.hypot(dx, dz) or 1
        nx, nz = -dz / n * 8, dx / n * 8
        curbs.append(Polygon([(p.x + nx, p.y + nz), (q.x + nx, q.y + nz), (q.x - nx, q.y - nz), (p.x - nx, p.y - nz)]))
        d += 2.2
    curb = unary_union(curbs).intersection(poly)
    out.append((poly.difference(curb), BRICK))
    out.append((curb, CURB))
    return out


T84 = Transformer.from_crs(4326, 7791, always_xy=True)


def to_local(lon, lat):
    e, n = T84.transform(lon, lat)
    return e - OE, ON - n


with open(os.path.join(CACHE, 'osm-names.json'), encoding='utf8') as f:
    OSM = json.load(f)['elements']

blocked = unary_union([v['poly'] for v in volumes if v['near']] +
                      [Polygon(np.array(i['ring']).reshape(-1, 2)) for items in reserved.values() for i in items])
pave_items = []
for fid, blob, zon, liv in query(con1, 'AC_PED', ', u.ZON_NAME, u.LIV_NAME', PAVE_R):
    if liv == 'in sottopasso':
        continue
    kind = STEPS if zon == 'percorsi a gradinate' else WALK
    pave_items.append((fid, blob, kind, .06))
for fid, blob, zon, liv, sed in query(con1, 'AC_VEI', ', u.ZON_NAME, u.LIV_NAME, u.SED_NAME', PAVE_R):
    if liv == 'in sottopasso' or sed == 'in galleria':
        continue
    pave_items.append((fid, blob, ROAD, .05))
stairs = [(f'st{fid}', blob, STEPS, .1) for fid, blob in query(con2, 'PAR_AR', '', PAVE_R)]
for fid, blob, kind, lift in pave_items + stairs:
    for poly in polys(shapely.force_2d(local(gpkg(blob)))):
        poly = poly.buffer(0)
        if poly.is_empty or math.hypot(poly.centroid.x, poly.centroid.y) > PAVE_R:
            continue
        if kind != STEPS or isinstance(fid, int):
            poly = poly.difference(blocked)       # porticoes stay: their survey roof starts higher
        poly = shapely.set_precision(poly, .02)
        if fid == RAMP_FID:
            for part, k in ramp_pattern(poly):
                for p in polys(part):
                    drape(p, hexrgb(TINT[k]), k, lift)
            continue
        jitter = int(hash01(fid if isinstance(fid, int) else zlib.crc32(fid.encode())) * 14) - 7
        drape(poly, [max(0, min(255, c + jitter)) for c in hexrgb(TINT[kind])], kind, lift)
print('paving', len(paving.i))

# ------------------------------------------------------------------ trees from the surface model
print('Trees...')
R_TREES = 200
size = 2 * HALF
mask = Image.new('1', (size, size), 0)
draw = ImageDraw.Draw(mask)
for v in volumes:
    if v['near']:
        draw.polygon([(x + HALF, z + HALF) for x, z in v['poly'].exterior.coords], fill=1)
for items in reserved.values():
    for i in items:
        draw.polygon([(x + HALF, z + HALF) for x, z in np.array(i['ring']).reshape(-1, 2)], fill=1)
built = ndimage.binary_dilation(np.asarray(mask), iterations=2)
ndsm = DSM - DTM
green_1m = np.zeros_like(ndsm)
o = HALF - ORTHO_HALF
green_1m[o:o + 2 * ORTHO_HALF, o:o + 2 * ORTHO_HALF] = EXG_S
canopy = (ndsm > 2.5) & ~built & (green_1m > 4)
canopy = ndimage.binary_opening(canopy, iterations=1)
peaks = (ndimage.maximum_filter(np.where(canopy, ndsm, 0), size=5) == ndsm) & canopy
rows, cols = np.nonzero(peaks)
cand = sorted(zip(ndsm[rows, cols], rows, cols), reverse=True)
trees = []
taken = []
for h, r, c in cand:
    x, z = c - HALF + .5, r - HALF + .5
    if math.hypot(x, z) > R_TREES:
        continue
    win = canopy[max(0, r - 5):r + 6, max(0, c - 5):c + 6]
    radius = float(np.clip(math.sqrt(win.sum() / math.pi) * .9, 1.4, 4.6))
    if any(math.hypot(x - tx, z - tz) < max(2.6, .75 * (radius + tr)) for tx, tz, tr in taken):
        continue
    taken.append((x, z, radius))
    g = float(sample(DTM, x, z))
    trees.append([round(x, 1), round(g, 2), round(z, 1), round(radius, 1), round(float(min(h, 16)), 1)])
print(len(trees), 'trees')

# ------------------------------------------------------------------ pins, landmarks and street labels
def osm_shape(e):
    if 'geometry' in e and e['type'] == 'way':
        pts = [to_local(p['lon'], p['lat']) for p in e['geometry']]
        if len(pts) > 3 and pts[0] == pts[-1]:
            return Polygon(pts)
        return LineString(pts)
    if e['type'] == 'node':
        return Point(to_local(e['lon'], e['lat']))
    if e['type'] == 'relation':
        parts = [Polygon([to_local(p['lon'], p['lat']) for p in m['geometry']])
                 for m in e.get('members', []) if m.get('role') == 'outer' and m.get('geometry')
                 and len(m['geometry']) > 3]
        parts = [p.buffer(0) for p in parts]
        if parts:
            return unary_union(parts)
        b = e['bounds']
        return Point(to_local((b['minlon'] + b['maxlon']) / 2, (b['minlat'] + b['maxlat']) / 2))
    return None


by_id = {(e['type'], e['id']): e for e in OSM}


def anchor(shape):
    p = shape.representative_point() if shape.geom_type in ('Polygon', 'MultiPolygon') else shape.centroid
    rr, cc = poly_cells(shape, 0) if shape.geom_type in ('Polygon', 'MultiPolygon') else ([], [])
    top = float(DSM[rr, cc].max()) if len(rr) else float(sample(DSM, p.x, p.y))
    return round(p.x, 1), round(float(sample(DTM, p.x, p.y)), 2), round(p.y, 1), round(top, 1)


pins = {}


def pin(key, x, z, name, osm=None, top=None):
    y = round(float(sample(DTM, x, z)), 2)
    pins[key] = {'x': round(x, 1), 'y': y, 'z': round(z, 1), 'top': round(top if top is not None else y, 1),
                 'name': name, 'osm': osm}


gate_top = max(i['top'] for i in reserved['gate']) - DATUM
pin('gate', 0, 0, 'Porta Soprana', 'node/187068136', gate_top)
house_top = max(i['top'] for i in reserved['house']) - DATUM
pin('house', 51.2, -5.7, 'Casa di Cristoforo Colombo', 'way/198253017', house_top)
cl = osm_shape(by_id[('way', 34886346)])
pin('cloister', cl.centroid.x, cl.centroid.y, "Chiostro di Sant'Andrea", 'way/34886346',
    max(i['top'] for i in reserved['cloister']) - DATUM)
garden = osm_shape(by_id[('way', 376334841)])
pin('garden', garden.representative_point().x, garden.representative_point().y,
    "Giardino del Chiostro di Sant'Andrea", 'way/376334841')

LANDMARKS = [('relation', 3030892), ('relation', 3133468), ('relation', 1526284), ('way', 298988662)]
landmarks = []
for key in LANDMARKS:
    e = by_id.get(key)
    if e:
        s = osm_shape(e)
        x, y, z, top = anchor(s)
        landmarks.append({'name': e['tags']['name'], 'x': x, 'y': y, 'z': z, 'top': top, 'osm': f'{key[0]}/{key[1]}'})
for e in OSM:   # the tall 1930s towers on Piazza Dante, if OSM names them
    n = e.get('tags', {}).get('name', '')
    if ('Grattacielo' in n or 'Torre Piacentini' in n) and e['type'] != 'node':
        s = osm_shape(e)
        if s is not None and s.distance(Point(0, 0)) < 250:
            x, y, z, top = anchor(s)
            landmarks.append({'name': n, 'x': x, 'y': y, 'z': z, 'top': top, 'osm': f"{e['type']}/{e['id']}"})

streets = {}
for e in OSM:
    t = e.get('tags', {})
    if e['type'] != 'way' or 'highway' not in t or 'name' not in t:
        continue
    line = osm_shape(e)
    if line is None or line.geom_type != 'LineString':
        continue
    if line.distance(Point(0, 0)) > 150:
        continue
    streets.setdefault(t['name'], []).append(line)
labels = []
for name, lines in streets.items():
    merged = linemerge(lines)
    parts = list(getattr(merged, 'geoms', [merged]))
    best = max(parts, key=lambda l: l.intersection(Point(0, 0).buffer(150)).length)
    near_part = best.intersection(Point(0, 0).buffer(150))
    pieces_ = [l for l in getattr(near_part, 'geoms', [near_part]) if l.geom_type == 'LineString']
    if not pieces_:
        continue
    near_part = max(pieces_, key=lambda l: l.length)
    if near_part.length < 8:
        continue
    p = near_part.interpolate(.5, normalized=True)
    a = near_part.interpolate(max(0, near_part.project(p) - 3))
    b = near_part.interpolate(min(near_part.length, near_part.project(p) + 3))
    angle = math.degrees(math.atan2(b.y - a.y, b.x - a.x))
    if angle > 90:
        angle -= 180
    if angle < -90:
        angle += 180
    labels.append({'name': name, 'x': round(p.x, 1), 'y': round(float(sample(DTM, p.x, p.y)), 2), 'z': round(p.y, 1),
                   'angle': round(angle, 1), 'length': round(near_part.length, 1),
                   'distance': round(near_part.distance(Point(0, 0)), 1)})
labels.sort(key=lambda s: s['distance'])

# ------------------------------------------------------------------ write
ground = []
for start, step, count, h, g in grids:
    ground.append({'start': start, 'step': step, 'count': count,
                   'y': b64(np.round(h * Q).astype('<i2')), 'green': b64(np.round(g * 255).astype(np.uint8))})
meshes = {'buildings': buildings, 'far': far, 'paving': paving, 'retaining': retaining, 'bastion': bastion,
          'reserved': placeholders}
encoded = {k: m.encode() for k, m in meshes.items() if m.p}
tri_total = sum(len(m.i) for m in meshes.values() if m is not placeholders)
city = {
    'source': 'Comune di Genova: Carta Tecnica Comunale 2018 (UN_VOL, ELE_CP, AC_PED, AC_VEI, PAR_AR, MU_SOS, MU_DIV), '
              'LiDAR DTM/DSM 1 m sheets 3830 and 3820, Ortofoto 2021, adapted (CC BY 4.0). '
              'Names: OpenStreetMap contributors (ODbL).',
    'attribution': ['\u00a9 Comune di Genova, CTC 2018, LiDAR DTM/DSM, Ortofoto 2021 (CC BY 4.0, adapted)',
                    '\u00a9 OpenStreetMap contributors (ODbL)'],
    'frame': {'easting': OE, 'northing': ON, 'crs': 'EPSG:7791', 'bearing': 0, 'datum': DATUM,
              'datumNote': 'baked y = CTC/LiDAR elevation - datum (house base, UN_VOL 1019)'},
    'quant': 1 / Q,
    'parts': part_table,
    'groundTint': hexrgb(TINT[GROUND]),
    'radius': {'detail': NEAR_R, 'far': FAR_R, 'paving': PAVE_R, 'trees': R_TREES},
    'kinds': ['facade', 'roof', 'walk', 'road', 'steps', 'brick', 'ground', 'green', 'stone', 'crown', 'trunk',
              'far', 'reserved', 'curb'],
    'estimates': ['facade tints (typical Genoese palette, per building)', 'paving tints',
                  'brick ramp curb spacing 2.2 m and width 0.3 m', 'tree crown shapes',
                  'retaining wall thickness 0.5 m and foot 0.3 m under the lower ground'],
    'meshes': encoded,
    'ground': ground,
    'trees': trees,
    'reserved': reserved,
    'pins': pins,
    'landmarks': landmarks,
    'streets': labels,
}

text = ('// Generated by tools/bake_city.py. See PortaSoprana.city.source for attribution. Do not edit.\n'
        "'use strict';\nPortaSoprana.city = " + json.dumps(city, separators=(',', ':'), ensure_ascii=False) + ';\n')
with open(OUT, 'w', encoding='utf8', newline='\n') as f:
    f.write(text)
print('wrote', OUT, round(len(text.encode()) / 1024), 'KiB;', tri_total, 'baked triangles,',
      {k: len(m.i) for k, m in meshes.items()})
print('pins', pins)
print('landmarks', [l['name'] for l in landmarks])
print('streets', [(s['name'], s['distance']) for s in labels])