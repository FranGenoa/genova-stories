"""Download the open data used to bake sauro/data/city.js.

Run once with network access; nothing here is needed at runtime.
  python sauro/tools/fetch_city.py [CACHE_DIR]

Keep CACHE_DIR outside the repository: the survey GeoPackage alone is about 450 MB.

Sources (no keys or tokens):
  - OpenStreetMap via the Overpass API (ODbL): buildings and building parts, coastline,
    piers, pontoons and bridges.
  - Mapzen/Tilezen Terrarium elevation tiles on AWS Open Data: terrain.
  - Comune di Genova, Carta Tecnica Comunale 2018 (building volumes) and 1 m LiDAR DSM/DTM
    tiles 3830 and 3840 (CC BY 4.0). Tile 3840 covers the Darsena and Calata De Mari.
  - Comune di Genova 2021 orthophoto (CC BY 4.0), only for checking the bake by eye.
"""
import json, math, os, shutil, sys, tempfile, time, urllib.parse, urllib.request, zipfile

# The OpenStreetMap extract: old port, Darsena, Prè, the historic centre and the Lanterna.
SOUTH, WEST, NORTH, EAST = 44.397, 8.897, 44.430, 8.951
# Footprints split into building:part ways (Galata, the university blocks) are drawn per part here.
PARTS = (44.409, 8.915, 44.419, 8.932)
WIDE = (44.37, 8.84, 44.47, 9.02)
CENTRE = (493937.17, 4917808.97)  # EPSG:7791, hull midpoint (sauro/js/form.js)
MIRRORS = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
]
AGENT = {'User-Agent': 'genova-stories local bake (static guide)'}
DEFAULT_CACHE = os.path.join(os.path.expanduser('~'), '.cache', 'genova-stories', 'sauro')


def overpass(query, path):
    if os.path.exists(path):
        return
    data = urllib.parse.urlencode({'data': query}).encode()
    wait = 5
    for attempt in range(12):
        url = MIRRORS[attempt % len(MIRRORS)]
        try:
            request = urllib.request.Request(url, data=data, headers=AGENT)
            with urllib.request.urlopen(request, timeout=300) as response:
                body = response.read()
            json.loads(body)
            with open(path, 'wb') as f:
                f.write(body)
            print('saved', path, len(body))
            return
        except Exception as error:
            print('retry', url, error)
            time.sleep(wait)
            wait = min(wait * 2, 60)
    raise SystemExit('Overpass unavailable')


def download(url, path, timeout=180):
    if os.path.exists(path):
        return
    request = urllib.request.Request(url, headers=AGENT)
    with urllib.request.urlopen(request, timeout=timeout) as response:
        with tempfile.NamedTemporaryFile(dir=os.path.dirname(path), delete=False) as dest:
            shutil.copyfileobj(response, dest)
    os.replace(dest.name, path)
    print('saved', path)


def terrarium(cache, zoom):
    def tile(lat, lon):
        n = 2 ** zoom
        x = int((lon + 180) / 360 * n)
        y = int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
        return x, y
    x0, y0 = tile(WIDE[2], WIDE[1])
    x1, y1 = tile(WIDE[0], WIDE[3])
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            download(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{x}/{y}.png',
                     os.path.join(cache, f'terrarium-{zoom}-{x}-{y}.png'), 120)


def survey(cache):
    base = 'https://mappe.comune.genova.it/gis/rilievo'
    for sheet in ('3830', '3840'):
        download(f'{base}/03_DSM_1M/DSM{sheet}.asc', os.path.join(cache, f'DSM{sheet}.asc'))
        download(f'{base}/04_DTM_1M/DTM{sheet}.asc', os.path.join(cache, f'DTM{sheet}.asc'))
    name = '02_IMMOBILI_ANTROPIZZAZIONI'
    target = os.path.join(cache, name + '.gpkg')
    if os.path.exists(target):
        return
    with tempfile.TemporaryDirectory(dir=cache) as tmp:
        archive = os.path.join(tmp, name + '.zip')
        with urllib.request.urlopen(f'{base}/GPKG/{name}.zip', timeout=300) as response, open(archive, 'wb') as dest:
            shutil.copyfileobj(response, dest)
        with zipfile.ZipFile(archive) as package:
            os.replace(package.extract(name + '.gpkg', tmp), target)
    print('saved', target)


def orthophoto(cache, half=300, size=2400):
    e, n = CENTRE
    query = urllib.parse.urlencode({
        'service': 'WMS', 'version': '1.1.1', 'request': 'GetMap', 'layers': 'orto_2021_tif', 'styles': '',
        'srs': 'EPSG:7791', 'bbox': f'{e - half},{n - half},{e + half},{n + half}',
        'width': size, 'height': size, 'format': 'image/jpeg'})
    download('https://mappe.comune.genova.it/geoserver/CTC/orto_2021_tif/wms?' + query,
             os.path.join(cache, f'ortho-{2 * half}.jpg'), 240)


def main():
    cache = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_CACHE
    os.makedirs(cache, exist_ok=True)
    survey(cache)
    terrarium(cache, 14)
    terrarium(cache, 11)
    orthophoto(cache)
    box = f'{SOUTH},{WEST},{NORTH},{EAST}'
    overpass(f'[out:json][timeout:240];way[building]({box});out geom tags;',
             os.path.join(cache, 'buildings.json'))
    # "out tags" returns just the bounds of relations, without the rings of courtyard buildings.
    overpass(f'[out:json][timeout:90];relation[building]({box});out body geom;',
             os.path.join(cache, 'building-relations.json'))
    parts = ','.join(map(str, PARTS))
    overpass(f'[out:json][timeout:90];way["building:part"]({parts});out geom tags;',
             os.path.join(cache, 'building-parts.json'))
    overpass(f'[out:json][timeout:240];(way[natural=coastline]({box});way[man_made~"pier|breakwater|groyne|pontoon"]({box});'
             f'way[floating=yes]({box});way[highway~"motorway|trunk|primary|secondary"][bridge]({box}););out geom tags;',
             os.path.join(cache, 'shore.json'))
    wide = ','.join(map(str, WIDE))
    overpass(f'[out:json][timeout:240];(way[natural=coastline]({wide}););out geom;',
             os.path.join(cache, 'coast-wide.json'))


if __name__ == '__main__':
    main()
