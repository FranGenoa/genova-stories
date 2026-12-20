"""Bake Palazzo Rosso 5-floor CAD plans into rolli/data/palazzo_rosso.js.

Usage:
  python rolli/tools/bake_palazzo.py CACHE_DIR rolli/data/palazzo_rosso.js

Inputs (in CACHE_DIR/pdf/):
  f0_terra.png, f1_nobile1.png, f2_ammezzato.png, f3_nobile2.png, f4_appartamenti.png
  extracted directly from Musei di Genova "Mappa Sensoriale Palazzo Rosso" (Feb 2026).

Coordinate frame (identical to rolli/data/street.js):
  Origin (0, 0, 0): Center of Palazzo Rosso's Via Garibaldi 18 facade at street level.
  Main Block CTC 2018 metric footprint:
    x in [-11.87, +15.50] (width 27.37 m; +X = East / Levante, -X = West / Ponente)
    z in [0.00, 34.03]    (depth 34.03 m;  0 = Via Garibaldi facade, +Z = South / Sea)
  West Palazzetto Wing:
    x in [-36.67, -11.87], z in [16.68, 33.40] (connected by bridge over Vico di Palazzo Rosso)

Vertical floor elevations (meters above Via Garibaldi street threshold, total cornice ~27.0 m):
  f0 Piano Terra         : y =  0.00 ..  5.40 m (h = 5.40 m, vaulted atrium & 12-column courtyard)
  f1 Primo Piano Nobile  : y =  5.40 .. 11.40 m (h = 6.00 m, piano nobile Salone & Galleria)
  f2 Primo Ammezzato     : y = 11.40 .. 15.00 m (h = 3.60 m, historic mezzanine / mezzarie)
  f3 Secondo Piano Nobile: y = 15.00 .. 21.80 m (h = 6.80 m, Four Seasons & Loggia delle Rovine)
  f4 Gli Appartamenti    : y = 21.80 .. 26.20 m (h = 4.40 m, Stanze della Duchessa & top attic)
  Roof & Mirador         : main eaves 27.05 m, ridge ~35.8 m above the threshold (CTC ELE_CP)
"""
import base64, json, math, os, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from shapely import get_parts, set_precision
from shapely.geometry import Point, Polygon, MultiPolygon, box
from shapely.ops import unary_union

# CTC 2018 main block bounds. Register to the masonry, not projecting balconies
# or the adjoining wing, which extend by different amounts on each museum plan.
MAIN_X_WEST = -11.87   # right edge of main block in CAD image (West / Ponente)
MAIN_X_EAST =  15.50   # left edge of main block in CAD image (East / Levante)
MAIN_Z_NORTH =  0.00   # bottom edge of main block in CAD image (Via Garibaldi)
MAIN_Z_SOUTH = 34.03   # top edge of main block in CAD image (South / Sea)

FLOORS = [
    {
        'id': 'f0', 'idx': 0, 'file': 'f0_terra.png', 'rot180': False,
        'y0': 0.0, 'h': 5.4, 'bounds_px': (54, 548, 51, 652),
        'en': 'Ground Floor — Atrium & Courtyard',
        'it': 'Piano Terra — Atrio e Cortile',
    },
    {
        'id': 'f1', 'idx': 1, 'file': 'f1_nobile1.png', 'rot180': False,
        'y0': 5.4, 'h': 6.0, 'bounds_px': (34, 528, 65, 649),
        'en': '1st Piano Nobile — Galleria & Salone',
        'it': 'Primo Piano Nobile — Galleria e Salone',
    },
    {
        'id': 'f2', 'idx': 2, 'file': 'f2_ammezzato.png', 'rot180': True,
        'y0': 11.4, 'h': 3.6, 'bounds_px': (34, 546, 26, 646),
        'en': 'Mezzanine — Mezzarie',
        'it': 'Primo Piano Ammezzato — Mezzarie',
    },
    {
        'id': 'f3', 'idx': 3, 'file': 'f3_nobile2.png', 'rot180': False,
        'y0': 15.0, 'h': 6.8, 'bounds_px': (23, 496, 38, 601),
        'en': '2nd Piano Nobile — Four Seasons & Loggia',
        'it': 'Secondo Piano Nobile — Quattro Stagioni e Loggia',
    },
    {
        'id': 'f4', 'idx': 4, 'file': 'f4_appartamenti.png', 'rot180': False,
        'y0': 21.8, 'h': 4.4, 'bounds_px': (21, 530, 22, 653),
        'en': 'Upper Apartments — Stanze della Duchessa',
        'it': 'Gli Appartamenti — Stanze della Duchessa',
    },
]

# Detail lines in the visitor plans that would otherwise extrude as masonry.
NON_WALL_ZONES = [
    # Franco Albini's octagonal suspended spiral staircase in the Palazzetto junction
    (-16.6, -12.2, 20.8, 25.8),
    # Elevator shaft between main block and Palazzetto
    (-13.5, -11.3, 26.5, 29.8),
    # Far-west Palazzetto secondary staircase & lift
    (-35.0, -31.5, 19.3, 26.0),
]
STAIR_INK = {
    'f0': [(-10.2, -2.62, 8.24, 10.63), (-10.2, -7.8, 10.6, 17.05)],
    'f1': [(-10.4, -7.86, 14.7, 20.1), (-7.9, -5.83, 17.77, 20.1),
           (-5.9, -3.3, 14.65, 20.1)],
    'f2': [(-10.4, -7.92, 10.86, 14.6), (-5.96, -3.46, 10.86, 13.95),
           (-7.58, -5, 16.02, 17.14)],
    'f3': [(-8.2, -1.68, 14.5, 17.2)],
    'f4': [(-9.3, -5.86, 15.4, 16.94)],
}

# Registered flight edges (x0, z0, x1, z1), direction of ascent and tread count.
# Each pair is split at the slab opening: below the cut, then visible from above.
# The plans establish the turns, not the section: interpolate the rises between floors.
GRAND_STAIR = [
    ([(-8.04, 8.52, -2.7, 10.48, '-x', 13),
      (-9.8, 8.52, -8.04, 10.48, '', 0),
      (-9.8, 10.48, -8.04, 13.9, 'z', 9),
      (-9.8, 13.9, -8.04, 14.8, '', 0)],
     [(-9.8, 14.8, -8.04, 17.3, 'z', 9),
      (-9.8, 17.3, -8.04, 19.8, '', 0),
      (-8.04, 17.92, -5.84, 19.8, 'x', 7)]),
    ([(-5.76, 13.8, -3.68, 17.5, '-z', 16)],
     [(-5.76, 11.0, -3.68, 13.8, '-z', 12)]),
    ([(-10.08, 11.0, -8.06, 14.7, 'z', 11),
      (-10.08, 14.7, -7.94, 17.04, '', 0)],
     # Final straight flight to the salone, f3 pixels 321–428, 316–359.
     [(-7.94, 14.7, -1.74, 17.04, 'x', 21)]),
]


def register_stairs(floors):
    for floor in floors:
        floor['stairs'] = []
        floor['opening'] = []
    for i, (lower, upper) in enumerate(GRAND_STAIR):
        rise = floors[i]['h'] / sum(run[-1] for run in lower + upper)
        y = floors[i]['y0']
        for floor, runs in [(floors[i], lower), (floors[i + 1], upper)]:
            for x0, z0, x1, z1, axis, steps in runs:
                floor['stairs'].append(dict(x0=x0, z0=z0, x1=x1, z1=z1, axis=axis,
                                            steps=steps, y=round(y, 5), rise=round(rise, 6)))
                y += rise * steps
        hole = unary_union([box(*run[:4]) for run in upper])
        floors[i + 1]['opening'] = list(hole.exterior.coords)[:-1]


def check_stairs(floors):
    """Check the serialised masonry, including the storey below each opening."""
    shaft = Point(*FOOTPRINT['albini_center']).buffer(FOOTPRINT['albini_radius'])
    walls = [[(Polygon(w['o'], w.get('h', [])), f['y0'] + w.get('height', f['h'] - .22) + .08)
              for w in f['walls']] for f in floors]
    for i, floor in enumerate(floors):
        if i and any(shaft.intersects(wall) for wall, _ in walls[i]):
            raise ValueError(f"Albini shaft obstructed on {floor['id']}")
        for run in floor['stairs']:
            x0, z0, x1, z1 = run['x0'], run['z0'], run['x1'], run['z1']
            footprint = box(x0, z0, x1, z1)
            incoming = run['y'] < floor['y0']
            top_y = run['y'] + run['steps'] * run['rise']
            # Test beyond the last tread too: a flight can clear the walls but face a pier.
            if run['steps'] and math.isclose(top_y if incoming else run['y'], floor['y0'], abs_tol=.0001):
                positive = incoming != run['axis'].startswith('-')
                if run['axis'].endswith('x'):
                    approach = box(x1, z0, x1 + 1.25, z1) if positive else box(x0 - 1.25, z0, x0, z1)
                else:
                    approach = box(x0, z1, x1, z1 + 1.25) if positive else box(x0, z0 - 1.25, x1, z0)
                if (any(approach.intersects(wall) for wall, _ in walls[i])
                        or approach.intersection(Polygon(floor['opening'])).area > 0):
                    raise ValueError(f"Blocked stair landing on {floor['id']}")
            if incoming:
                if not Polygon(floor['opening']).covers(footprint) or any(
                        footprint.intersects(wall) for wall, _ in walls[i]):
                    raise ValueError(f"Blocked stair opening on {floor['id']}")
            elif floor['y0'] + floor['h'] - .22 - (top_y + .04) < 2:
                raise ValueError(f"Insufficient stair headroom on {floor['id']}")
            for wall, top in walls[i - 1 if incoming else i]:
                if not wall.intersects(footprint):
                    continue
                # The lowest tread over a partition must clear its cap.
                a, b, c, d = wall.intersection(footprint).bounds
                fraction = {'x': (a - x0) / (x1 - x0), '-x': (x1 - c) / (x1 - x0),
                            'z': (b - z0) / (z1 - z0), '-z': (z1 - d) / (z1 - z0)}
                underside = run['y'] - .16
                if run['steps']:
                    underside = run['y'] - .015 + math.floor(fraction[run['axis']] * run['steps']) * run['rise']
                if top > underside:
                    raise ValueError(f"Wall crosses stair on {floor['id']} at {a:.2f}, {b:.2f}")


# Interpretive room anchors on the museum plans; not measured room dimensions.
ROOMS = [
    # --- f0 Ground Floor ---
    {'id': 'atrio', 'floor': 0, 'x': 2.3, 'z': 6.8, 'w': 9.2, 'd': 11.5, 'hero': True,
     'en': 'Entrance Atrium', 'it': 'Atrio d’Ingresso',
     'desc_en': 'Vaulted carriageway directly off Via Garibaldi 18, rising along the ceremonial axis into the square colonnaded courtyard.',
     'desc_it': 'Atrio voltato aperto su Via Garibaldi 18, impostato lungo l’asse prospettico che conduce al cortile quadrato porticato.'},
    {'id': 'cortile', 'floor': 0, 'x': 1.5, 'z': 24.8, 'w': 9.2, 'd': 8.4, 'hero': True,
     'en': 'Square Colonnaded Courtyard', 'it': 'Cortile Porticato',
     'desc_en': 'Twelve Tuscan-Doric marble columns frame the square lightwell at the heart of Pietro Antonio Corradi’s 1671–77 plan.',
     'desc_it': 'Dodici colonne tuscanico-doriche in marmo incorniciano il cortile quadrato, fulcro del progetto di Pietro Antonio Corradi (1671–77).'},

    # --- f1 1st Piano Nobile ---
    {'id': 'salone_1', 'floor': 1, 'x': 2.3, 'z': 7.5, 'w': 9.2, 'd': 12.0, 'hero': False,
     'en': '1st Piano Nobile Salone', 'it': 'Salone del Primo Piano Nobile',
     'desc_en': 'Gio Francesco’s reception hall looks onto Via Garibaldi. His brother Ridolfo originally lived on the floor above.',
     'desc_it': 'Il salone di Gio Francesco si affaccia su via Garibaldi. In origine il fratello Ridolfo abitava al piano nobile superiore.'},
    {'id': 'loggia_1', 'floor': 1, 'x': 1.5, 'z': 31.4, 'w': 9.2, 'd': 4.8, 'hero': False,
     'en': 'South Loggia (1st Nobile)', 'it': 'Loggia Sud (1° Piano Nobile)',
     'desc_en': 'Twin-column glazed loggia bridging the east and west wings across the south side of the courtyard.',
     'desc_it': 'Loggia vetrata a colonne binate che unisce le ali di levante e ponente sul fronte meridionale del cortile.'},
    {'id': 'galleria_vandyck', 'floor': 1, 'x': -24.5, 'z': 23.0, 'w': 18.0, 'd': 10.5, 'hero': True,
     'en': 'Palazzetto', 'it': 'Palazzetto',
     'desc_en': 'A passage over the lane connects this smaller building to the main palace. Both façades were redesigned in 1746.',
     'desc_it': 'Un passaggio sopra il vicolo collega questo edificio minore al palazzo. Le due facciate furono rinnovate nel 1746.'},

    # --- f2 Mezzanine ---
    {'id': 'mezzarie', 'floor': 2, 'x': -6.2, 'z': 24.5, 'w': 7.5, 'd': 8.5, 'hero': False,
     'en': 'Mezzanine Cabinets (Mezzarie)', 'it': 'Mezzarie del Primo Piano',
     'desc_en': 'Low-ceilinged private and administrative rooms tucked between the two monumental piani nobili.',
     'desc_it': 'Ambienti privati e di servizio inseriti tra i due monumentali piani nobili del palazzo.'},

    # --- f3 2nd Piano Nobile (THE HERO FLOOR!) ---
    {'id': 'salone_2', 'floor': 3, 'x': 2.3, 'z': 7.5, 'w': 9.2, 'd': 12.0, 'hero': True,
     'en': 'Grand Salone (2nd Piano Nobile)', 'it': 'Salone del Secondo Piano Nobile',
     'desc_en': 'Gio. Francesco I Brignole Sale’s state hall (originally vaulted by Gregorio De Ferrari with the Fall of Phaeton, destroyed in the 1942 bombing).',
     'desc_it': 'Salone di rappresentanza di Gio. Francesco I Brignole Sale (originariamente affrescato da Gregorio De Ferrari con la Caduta di Fetonte, perduta nel 1942).'},
    {'id': 'primavera', 'floor': 3, 'x': 10.4, 'z': 4.6, 'w': 7.6, 'd': 8.0, 'hero': True,
     'en': 'Sala della Primavera', 'it': 'Sala della Primavera',
     'desc_en': 'Below Gregorio De Ferrari’s vault of Venus and Mars (1686–88), look for Van Dyck’s portraits of Anton Giulio Brignole-Sale and Paolina Adorno. Their placement on this wall is approximate.',
     'desc_it': 'Sotto la volta di Gregorio De Ferrari con Venere e Marte (1686–88), cerca i ritratti di Anton Giulio Brignole-Sale e Paolina Adorno dipinti da Van Dyck. La posizione su questa parete è indicativa.'},
    {'id': 'estate', 'floor': 3, 'x': 10.4, 'z': 12.6, 'w': 7.6, 'd': 8.0, 'hero': True,
     'en': 'Sala dell’Estate', 'it': 'Sala dell’Estate',
     'desc_en': 'Gregorio De Ferrari’s sun-drenched vault pairing Apollo’s chariot with the Brignole Sale lion crest under the zodiac sign of Leo.',
     'desc_it': 'Volta affrescata da Gregorio De Ferrari con il carro di Apollo, associato al leone rampante dei Brignole Sale sotto il segno estivo del Leone.'},
    {'id': 'autunno', 'floor': 3, 'x': 10.4, 'z': 20.6, 'w': 7.6, 'd': 8.0, 'hero': True,
     'en': 'Sala dell’Autunno', 'it': 'Sala dell’Autunno',
     'desc_en': 'Domenico Piola’s 1687–88 Baroque triumph of Bacchus and Silenus above a two-tier quadreria restored to its 17th-century hanging.',
     'desc_it': 'Trionfo barocco di Bacco e Sileno affrescato da Domenico Piola (1687–88) sopra la quadreria su due ordini ricostruita nel restauro del 2013.'},
    {'id': 'inverno', 'floor': 3, 'x': 10.4, 'z': 28.9, 'w': 7.6, 'd': 8.6, 'hero': True,
     'en': 'Sala dell’Inverno', 'it': 'Sala dell’Inverno',
     'desc_en': 'Domenico Piola’s firelit allegory of Winter with painted architectural quadratura by Nicolò Codazzi, opening onto the south loggia.',
     'desc_it': 'Allegoria dell’Inverno di Domenico Piola con quadrature architettoniche di Nicolò Codazzi, affacciata verso la loggia meridionale.'},
    {'id': 'loggia_rovine', 'floor': 3, 'x': 1.5, 'z': 31.4, 'w': 9.2, 'd': 4.8, 'hero': True,
     'en': 'Loggia delle Rovine', 'it': 'Loggia delle Rovine',
     'desc_en': 'Nicolò Codazzi painted the ruins that gave this gallery its name. The restoration of the 1950s opened the view over the old city towards the sea.',
     'desc_it': 'Nicolò Codazzi dipinse le rovine che danno il nome alla galleria. Il restauro degli anni Cinquanta aprì la vista sulla città antica verso il mare.'},
    {'id': 'vita_uomo', 'floor': 3, 'x': -7.4, 'z': 29.0, 'w': 6.2, 'd': 7.6, 'hero': False,
     'en': 'Sala della Vita dell’Uomo', 'it': 'Sala della Vita dell’Uomo',
     'desc_en': 'West wing painted in 1691 by Gio. Andrea Carlone with quadratura by Antonio Haffner.',
     'desc_it': 'Ala di ponente affrescata nel 1691 da Gio. Andrea Carlone con quadrature di Antonio Haffner.'},
    {'id': 'arti_liberali', 'floor': 3, 'x': -7.4, 'z': 20.6, 'w': 6.2, 'd': 7.2, 'hero': False,
     'en': 'Sala delle Arti Liberali', 'it': 'Sala delle Arti Liberali',
     'desc_en': 'Gio. Andrea Carlone’s allegories framed by illusionistic landscapes by Carlo Antonio Tavella.',
     'desc_it': 'Allegorie di Gio. Andrea Carlone incorniciate dai paesaggi illusionistici di Carlo Antonio Tavella.'},

    # --- f4 Upper Apartments + Albini Stair + Mirador ---
    {'id': 'duchessa', 'floor': 4, 'x': 11.4, 'z': 18.0, 'w': 6.4, 'd': 18.0, 'hero': True,
     'en': 'Stanze della Duchessa di Galliera', 'it': 'Stanze della Duchessa di Galliera',
     'desc_en': 'Late-18th-century neoclassical upper apartments created for Anna Pieri (1783) and furnished by Maria Brignole Sale De Ferrari, who gifted Palazzo Rosso to Genoa in 1874.',
     'desc_it': 'Appartamenti superiori tardo-settecenteschi creati per Anna Pieri (1783) e abitati da Maria Brignole Sale De Ferrari, che nel 1874 donò Palazzo Rosso a Genova.'},
    {'id': 'albini_stair', 'floor': 4, 'x': -14.4, 'z': 23.2, 'w': 3.8, 'd': 3.8, 'hero': True,
     'en': 'Albini Suspended Octagonal Stair', 'it': 'Scala Ottagonale Sospesa di Franco Albini',
     'desc_en': 'During the 1952–61 restoration, Franco Albini suspended this octagonal stair from steel rods in the Palazzetto. Red felt covers the steps and leather wraps the handrail.',
     'desc_it': 'Durante il restauro del 1952–61, Franco Albini sospese questa scala ottagonale a tiranti d’acciaio nel Palazzetto. Il feltro rosso riveste i gradini e la pelle avvolge il corrimano.'},
    {'id': 'mirador', 'floor': 5, 'x': .7, 'z': 10.25, 'w': 2.4, 'd': 2.8, 'hero': True,
     'en': 'Mirador Rooftop Belvedere', 'it': 'Mirador — Terrazza Panoramica',
     'desc_en': '360° belvedere above Genoa’s slate roofs with direct sightlines south-west to San Lorenzo, Il Bigo, and La Lanterna.',
     'desc_it': 'Belvedere a 360° sopra i tetti in ardesia con vista diretta verso San Lorenzo, Il Bigo e La Lanterna.'},
]


def extract_wall_polygons(arr, bounds, fid):
    """Extract clean solid masonry wall polygons in metric (x, z) from raw CAD PNG."""
    H, W = arr.shape
    px_left, px_right, px_top, px_bot = bounds
    if not (px_right < W and px_bot < H):
        raise ValueError(f'Unexpected museum plan size for {fid}: {W} x {H}')

    # Pixel -> metric (x, z) affine transform aligned to CTC 2018 main block
    # Note: CAD left = East (+X), CAD right = West (-X), CAD bottom = North (z=0), CAD top = South (z=34.03)
    sx = (MAIN_X_WEST - MAIN_X_EAST) / max(1, (px_right - px_left))  # negative (~ -0.055 m/px)
    sz = (MAIN_Z_NORTH - MAIN_Z_SOUTH) / max(1, (px_bot - px_top))   # negative (~ -0.055 m/px)

    def px_to_m(px, py):
        x = MAIN_X_EAST + (px - px_left) * sx
        z = MAIN_Z_SOUTH + (py - px_top) * sz
        return x, z

    def m_to_px(x, z):
        px = px_left + (x - MAIN_X_EAST) / sx
        py = px_top + (z - MAIN_Z_SOUTH) / sz
        return px, py

    # 1. Close tiny 1-px anti-aliasing gaps in CAD outlines so double-line walls are watertight
    ink = ndimage.binary_dilation(arr < 185, iterations=1)
    # Distance from white pixels to nearest ink
    dist = ndimage.distance_transform_edt(~ink)
    labels, nlab = ndimage.label(~ink)
    border_labs = set(labels[0, :]) | set(labels[-1, :]) | set(labels[:, 0]) | set(labels[:, -1])
    border_labs.discard(0)

    # Mask out non-wall CAD detail boxes (stairs, lifts, f4 tile hatch) before classifying
    excl = np.zeros((H, W), dtype=bool)
    zones = [*NON_WALL_ZONES, *STAIR_INK[fid]]
    if fid == 'f4':
        zones.append((-3.1, 6.1, 29, 34.5))
    for x0, x1, z0, z1 in zones:
        p0x, p0y = m_to_px(x1, z1)  # west, south -> larger px, smaller py
        p1x, p1y = m_to_px(x0, z0)  # east, north -> smaller px, larger py
        ix0, ix1 = max(0, int(min(p0x, p1x))), min(W, int(max(p0x, p1x)))
        iy0, iy1 = max(0, int(min(p0y, p1y))), min(H, int(max(p0y, p1y)))
        excl[iy0:iy1, ix0:ix1] = True

    # Classify enclosed white cavities into solid masonry walls:
    # Real rooms have max_dist > 22 px (> 1.25 m half-width -> > 2.5 m room width).
    # Masonry walls (even thick 1.8 m baroque load-bearing piers) have max_dist <= 18 px!
    # Also exclude tiny isolated noise (< 18 px) and thin quarter-circle door swings.
    wall_mask = np.zeros((H, W), dtype=bool)
    slices = ndimage.find_objects(labels)
    for lab_id, sl in enumerate(slices, start=1):
        if sl is None or lab_id in border_labs:
            continue
        sub = (labels[sl] == lab_id)
        area = int(sub.sum())
        if area < 18:
            continue
        # Skip if majority lies inside an excluded stair/lift/hatch box
        if excl[sl][sub].mean() > 0.45:
            continue
        max_d = float(dist[sl][sub].max())
        mean_d = float(dist[sl][sub].mean())
        h_b = sl[0].stop - sl[0].start
        w_b = sl[1].stop - sl[1].start
        fill_ratio = area / max(1, h_b * w_b)
        # Exclude quarter-circle door swings but retain rectangular piers.
        if 55 <= area <= 1100 and min(h_b, w_b) / max(h_b, w_b) >= .75 and fill_ratio < .84:
            continue
        if max_d <= 18.5 and mean_d <= 9.5:
            wall_mask[sl] |= sub

    # Dilate wall_mask by 1 px to absorb its bounding ink line, then clean speckles
    wall_mask = ndimage.binary_dilation(wall_mask, iterations=1) & (~excl)
    wall_mask = ndimage.binary_opening(wall_mask, iterations=1)

    # Group horizontal runs of the mask at approximately 11 cm resolution.
    step = 2
    sub_m = wall_mask[::step, ::step]
    sh, sw = sub_m.shape
    rects = []
    for r in range(sh):
        row = sub_m[r]
        if not row.any():
            continue
        # find contiguous True runs
        padded = np.concatenate(([False], row, [False]))
        starts = np.where(padded[1:] & ~padded[:-1])[0]
        ends = np.where(~padded[1:] & padded[:-1])[0]
        y_top_px = r * step
        y_bot_px = (r + 1) * step
        for s, e in zip(starts, ends):
            x0_m, z0_m = px_to_m(s * step, y_bot_px)
            x1_m, z1_m = px_to_m(e * step, y_top_px)
            rects.append(box(min(x0_m, x1_m), min(z0_m, z1_m), max(x0_m, x1_m), max(z0_m, z1_m)))

    if not rects:
        return [], wall_mask, (px_left, px_right, px_top, px_bot)

    merged = unary_union(rects).buffer(0.05).buffer(-0.05)
    # The visitor map includes neighbouring outlines beyond the palace.
    wing = 'palazzetto_f0' if fid == 'f0' else 'palazzetto_upper'
    merged = merged.intersection(Polygon(FOOTPRINT['main']).union(Polygon(FOOTPRINT[wing])))
    if fid == 'f3':
        # The thin lines between the Loggia's courtyard columns are glazing, not masonry.
        merged = merged.difference(box(-2.8, 29.25, 5.68, 29.7))
    # The lower plan shows partitions UNDER a higher flight. Keep the rooms below
    # rather than extruding those partitions straight through the steps.
    sections = [(merged, None)]
    for bounds, height in UNDER_STAIR.get(fid, []):
        area = box(*bounds)
        rest, _ = sections.pop()
        sections.extend([(rest.intersection(area), height), (rest.difference(area), None)])
    out_polys = []
    for section, height in sections:
        # Snap before serialising so a narrow pier cannot collapse into a self-intersection.
        polys = get_parts(set_precision(section.simplify(.09, preserve_topology=True), .01))
        out_polys.extend(serialize_walls(polys, height))

    return out_polys, wall_mask, (px_left, px_right, px_top, px_bot)


def serialize_walls(polys, height):
    for sp in polys:
        if sp.area < .16 or sp.geom_type != 'Polygon':
            continue
        ext = [[round(c[0], 2), round(c[1], 2)] for c in list(sp.exterior.coords)[:-1]]
        if len(ext) < 3:
            continue
        holes = []
        for h in sp.interiors:
            if Polygon(h).area > 0.35:
                hr = [[round(c[0], 2), round(c[1], 2)] for c in list(h.coords)[:-1]]
                if len(hr) >= 3:
                    holes.append(hr)
        wall = {'o': ext}
        if holes:
            wall['h'] = holes
        if height:
            wall['height'] = height
        yield wall


UNDER_STAIR = {
    'f0': [((-10, 17.8, -5.7, 19.95), 4.0)],
    'f1': [((-5.93, 13.8, -3.55, 14.75), 2.22)],
    'f2': [((-8.12, 14.54, -6, 17.16), .98), ((-6, 14.54, -1.6, 17.16), 1.65)],
}


# CTC footprint: the passage over the lane starts above ground level.
FOOTPRINT = {
    'main': [[14.6, 0], [-11.87, 0], [-10.8, 19.5], [-10.27, 33.67], [15.5, 34.03]],
    'courtyard_hole': [[6.1, 20.6], [-3.1, 20.6], [-3.1, 29], [6.1, 29]],
    'palazzetto_f0': [[-12.47, 33.39], [-36.67, 30.42], [-35.3, 16.68], [-13.06, 19.23]],
    'palazzetto_upper': [[-10.27, 33.67], [-36.67, 30.42], [-35.3, 16.68], [-10.8, 19.5]],
    'albini_center': [-14.4, 23.2],
    'albini_radius': 1.92,
}


def main():
    cache, out_path = sys.argv[1], sys.argv[2]
    pdf_dir = os.path.join(cache, 'pdf')

    floors_out = []
    panels = []
    for fl in FLOORS:
        im = Image.open(os.path.join(pdf_dir, fl['file'])).convert('L')
        if fl['rot180']:
            im = im.rotate(180)
        arr = np.array(im)
        polys, wmask, bbox = extract_wall_polygons(arr, fl['bounds_px'], fl['id'])
        print(f"{fl['id']} ({fl['file']}): {len(polys)} wall polygons, main_px={bbox}")

        floors_out.append({
            'id': fl['id'],
            'idx': fl['idx'],
            'y0': fl['y0'],
            'h': fl['h'],
            'en': fl['en'],
            'it': fl['it'],
            'walls': polys,
        })

        # Diagnostic RGB overlay
        rgb = np.stack([arr, arr, arr], axis=-1)
        rgb[wmask] = [195, 42, 42]
        rgb[arr < 160] = [18, 18, 22]
        panels.append((fl['id'], len(polys), Image.fromarray(rgb)))

    register_stairs(floors_out)
    check_stairs(floors_out)

    # Save visual verification image in cache
    pw = 920
    ph = sum(int(im.height * pw / im.width) + 24 for _, _, im in panels)
    diag = Image.new('RGB', (pw, ph), (245, 243, 238))
    draw = ImageDraw.Draw(diag)
    y_off = 0
    for fid, cnt, im in panels:
        nh = int(im.height * pw / im.width)
        diag.paste(im.resize((pw, nh), Image.LANCZOS), (0, y_off + 20))
        draw.text((8, y_off + 4), f'{fid} — {cnt} metric CAD wall polygons extracted (CTC 2018 registered)', fill=(25, 25, 25))
        y_off += nh + 24
    diag_path = os.path.join(cache, 'verify_palazzo_cad.png')
    diag.save(diag_path)
    print('Saved verification overlay:', diag_path)

    # Register the plan's four-by-four perimeter to the surveyed light well.
    cx_vals = [-3.1, 0, 3, 6.1]
    cz_vals = [20.6, 23.4, 26.2, 29]
    courtyard_cols = []
    for ix, cx in enumerate(cx_vals):
        for iz, cz in enumerate(cz_vals):
            if ix in (0, 3) or iz in (0, 3):
                courtyard_cols.append([round(cx, 2), round(cz, 2)])
    # Plus 2 atrium transition columns on f0 (z = 15.6)
    atrium_cols = [[-3.1, 17.6], [6.1, 17.6]]
    # Twin loggia columns on f1 and f3 (north & south sides of courtyard + south facade loggia)
    loggia_cols = [
        [0, 20.6], [3, 20.6],
        [0, 29], [3, 29],
        [0, 33.4], [3, 33.4],
    ]

    payload = {
        'meta': {
            'source': 'Musei di Genova — Mappa Sensoriale Palazzo Rosso (Feb 2026) registered to Comune di Genova CTC 2018 (CC BY 4.0)',
            'main_width_m': 27.37,
            'main_depth_m': 34.03,
            'total_height_m': 26.2,
            'mirador_y': 35.8,
        },
        'footprint': FOOTPRINT,
        'columns': {
            'courtyard_f0': courtyard_cols,
            'atrium_f0': atrium_cols,
            'loggia_f1_f3': loggia_cols,
        },
        'floors': floors_out,
        'rooms': ROOMS,
    }

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, 'w', encoding='utf8') as f:
        f.write('/* Auto-generated by rolli/tools/bake_palazzo.py from Musei di Genova visitor plans. */\n')
        f.write('window.PALAZZO = ')
        json.dump(payload, f, separators=(',', ':'), ensure_ascii=False)
        f.write(';\n')
    print(f'Wrote {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)')


if __name__ == '__main__':
    main()
