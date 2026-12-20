"""Download the open data used to bake rolli/data/street.js.

Run once with network access; nothing here is needed at runtime.
  python rolli/tools/fetch_street.py CACHE_DIR

Sources (no keys or tokens):
  - OpenStreetMap via the Overpass API (ODbL): buildings, courtyards, coastline, streets.
  - Mapzen/Tilezen Terrarium elevation tiles on AWS Open Data: terrain.
  - Comune di Genova, Carta Tecnica Comunale 2018, 1 m DTM sheet 38, DSM 3830/3840,
    2021 orthophoto and
    Palazzi dei Rolli GeoJSON (CC BY 4.0).
"""
import json, math, os, shutil, sys, tempfile, time, urllib.parse, urllib.request, zipfile

# Covers Centro Storico, Via Garibaldi, Porto Antico, Castelletto, and sightlines to La Lanterna.
SOUTH, WEST, NORTH, EAST = 44.398, 8.902, 44.423, 8.948
WIDE = (44.37, 8.84, 44.47, 9.02)
MIRRORS = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
]
AGENT = {'User-Agent': 'genova-stories local bake (static guide)'}
ORTHO_BOUNDS = (494495, 4917410, 494855, 4917650)
DTM_TILES = ['DTM3830.asc', 'DTM3840.asc', 'DTM3820.asc', 'DTM3810.asc']
DSM_TILES = ['DSM3830.asc', 'DSM3840.asc']


def orthophoto(cache):
    path = os.path.join(cache, 'garibaldi.jpg')
    if os.path.exists(path):
        return
    params = urllib.parse.urlencode({
        'service': 'WMS', 'version': '1.1.1', 'request': 'GetMap', 'layers': 'orto_2021_tif',
        'styles': '', 'srs': 'EPSG:7791', 'bbox': ','.join(map(str, ORTHO_BOUNDS)),
        'width': 2880, 'height': 1920, 'format': 'image/jpeg',
    })
    url = 'https://mappe.comune.genova.it/geoserver/CTC/orto_2021_tif/wms?' + params
    with urllib.request.urlopen(url, timeout=90) as response:
        if response.headers.get_content_type() != 'image/jpeg':
            raise ValueError('Expected a JPEG from the Comune orthophoto WMS')
        with open(path, 'wb') as dest:
            shutil.copyfileobj(response, dest)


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
    for tile in DTM_TILES + DSM_TILES:
        path = os.path.join(cache, tile)
        if not os.path.exists(path):
            layer = '04_DTM_1M' if tile.startswith('DTM') else '03_DSM_1M'
            with urllib.request.urlopen(f'{base}/{layer}/{tile}', timeout=120) as response:
                with tempfile.NamedTemporaryFile(dir=cache, delete=False) as dest:
                    shutil.copyfileobj(response, dest)
                os.replace(dest.name, path)
            print('saved', path)
    rolli = os.path.join(cache, 'Palazzi_Rolli.geojson')
    if not os.path.exists(rolli):
        url = 'https://opendatacomunegenova.s3.eu-south-1.amazonaws.com/risorse/Palazzi_Rolli.geojson'
        with urllib.request.urlopen(url, timeout=120) as response, open(rolli, 'wb') as dest:
            shutil.copyfileobj(response, dest)
        print('saved', rolli)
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
    orthophoto(cache)
    box = f'{SOUTH},{WEST},{NORTH},{EAST}'
    terrarium(cache, 14)
    terrarium(cache, 11)
    overpass('[out:json][timeout:90];way[building](44.4075,8.9275,44.4145,8.9385);out geom;',
             os.path.join(cache, 'buildings_local.json'))
    overpass(f'[out:json][timeout:240];(way[natural=coastline]({box});way[man_made~"pier|breakwater|groyne"]({box}););out geom tags;',
             os.path.join(cache, 'shore.json'))
    wide = ','.join(map(str, WIDE))
    overpass(f'[out:json][timeout:240];(way[natural=coastline]({wide}););out geom;',
             os.path.join(cache, 'coast-wide.json'))


if __name__ == '__main__':
    main()
