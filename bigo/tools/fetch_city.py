"""Download the open data used to bake bigo/data/city.js.

Run once with network access; nothing here is needed at runtime.
  python bigo/tools/fetch_city.py CACHE_DIR

Sources (no keys or tokens):
  - OpenStreetMap via the Overpass API (ODbL): buildings, coastline, piers and bridges.
  - Mapzen/Tilezen Terrarium elevation tiles on AWS Open Data: terrain.
  - Comune di Genova, Carta Tecnica Comunale 2018 and 1 m DSM/DTM tile 3830 (CC BY 4.0).
"""
import json, math, os, shutil, sys, tempfile, time, urllib.parse, urllib.request, zipfile

SOUTH, WEST, NORTH, EAST = 44.393, 8.896, 44.426, 8.950
WIDE = (44.37, 8.84, 44.47, 9.02)
MIRRORS = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
]
AGENT = {'User-Agent': 'genova-stories local bake (static guide)'}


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
            path = os.path.join(cache, f'terrarium-{zoom}-{x}-{y}.png')
            if os.path.exists(path):
                continue
            url = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{x}/{y}.png'
            request = urllib.request.Request(url, headers=AGENT)
            with urllib.request.urlopen(request, timeout=120) as response, open(path, 'wb') as f:
                f.write(response.read())
            print('tile', zoom, x, y)


def survey(cache):
    base = 'https://mappe.comune.genova.it/gis/rilievo'
    for folder, tile in [('03_DSM_1M', 'DSM3830.asc'), ('04_DTM_1M', 'DTM3830.asc')]:
        path = os.path.join(cache, tile)
        if not os.path.exists(path):
            with urllib.request.urlopen(f'{base}/{folder}/{tile}', timeout=120) as response:
                with tempfile.NamedTemporaryFile(dir=cache, delete=False) as dest:
                    shutil.copyfileobj(response, dest)
                os.replace(dest.name, path)
    name = '02_IMMOBILI_ANTROPIZZAZIONI'
    target = os.path.join(cache, name + '.gpkg')
    if os.path.exists(target):
        return
    url = f'{base}/GPKG/{name}.zip'
    with tempfile.TemporaryDirectory(dir=cache) as tmp:
        archive = os.path.join(tmp, name + '.zip')
        with urllib.request.urlopen(url, timeout=300) as response, open(archive, 'wb') as dest:
            shutil.copyfileobj(response, dest)
        with zipfile.ZipFile(archive) as package:
            os.replace(package.extract(name + '.gpkg', tmp), target)
    print('saved', target)


def main():
    cache = sys.argv[1]
    os.makedirs(cache, exist_ok=True)
    survey(cache)
    box = f'{SOUTH},{WEST},{NORTH},{EAST}'
    terrarium(cache, 14)
    terrarium(cache, 11)
    overpass(f'[out:json][timeout:240];way[building]({box});out geom tags;',
             os.path.join(cache, 'buildings.json'))
    # "out tags" returns just the bounds of relations, without the rings of courtyard buildings.
    overpass(f'[out:json][timeout:90];relation[building]({box});out body geom;',
             os.path.join(cache, 'building-relations.json'))
    overpass(f'[out:json][timeout:240];(way[natural=coastline]({box});way[man_made~"pier|breakwater|groyne"]({box});'
             f'way[highway~"motorway|trunk|primary|secondary"][bridge]({box}););out geom tags;',
             os.path.join(cache, 'shore.json'))
    wide = ','.join(map(str, WIDE))
    overpass(f'[out:json][timeout:240];(way[natural=coastline]({wide}););out geom;',
             os.path.join(cache, 'coast-wide.json'))


if __name__ == '__main__':
    main()
