"""Download the open data used to bake porta-soprana/data/city.js.

Run once with network access; nothing here is needed at runtime.
  python porta-soprana/tools/fetch_city.py [CACHE_DIR]

Keep CACHE_DIR outside the repository: the two survey GeoPackages are about 650 MB.

Sources (no keys or tokens):
  - Comune di Genova, Carta Tecnica Comunale 2018 (published 2021, updated 2022), layers
    01 Viabilita (AC_PED, AC_VEI, AR_STR) and 02 Immobili (UN_VOL, ELE_CP, MU_SOS, PAR_AR, ...).
    The Comune catalogue lists its DBT layers (e.g. "Aree Pedonali DBT", "Aree Veicolari DBT")
    and the CTC download map under Creative Commons Attribution 4.0.
  - Comune di Genova 1 m LiDAR DTM and DSM, sheets 3830 and 3820 (CC BY 4.0).
  - Comune di Genova 2021 orthophoto (CC BY 4.0): roof tints and checking the bake by eye.
  - OpenStreetMap via the Overpass API (ODbL): names of streets and landmarks only.
"""
import json, os, shutil, sys, tempfile, time, urllib.parse, urllib.request, zipfile

ORIGIN = (494782.11, 4916922.01)  # EPSG:7791, OSM node 187068136 (porta-soprana/js/form.js)
SHEETS = ('3830', '3820')         # 3820 is east of 3830; the gate lies 170 m inside their seam.
ORTHO_HALF, ORTHO_SIZE = 400, 4000  # 800 m square at 0.2 m per pixel
OSM_BOX = (44.4010, 8.9285, 44.4100, 8.9410)  # about 700 m around the gate
MIRRORS = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
]
AGENT = {'User-Agent': 'genova-stories local bake (static guide; github.com/FranGenoa/genova-stories)'}
DEFAULT_CACHE = os.path.join(os.path.expanduser('~'), '.cache', 'genova-stories', 'porta-soprana')
BASE = 'https://mappe.comune.genova.it/gis/rilievo'


def download(url, path, timeout=300, expect=None):
    if os.path.exists(path):
        return
    request = urllib.request.Request(url, headers=AGENT)
    with urllib.request.urlopen(request, timeout=timeout) as response:
        if expect and response.headers.get_content_type() != expect:
            raise ValueError(f'{url}: expected {expect}, got {response.headers.get_content_type()}')
        with tempfile.NamedTemporaryFile(dir=os.path.dirname(path), delete=False) as dest:
            shutil.copyfileobj(response, dest)
    os.replace(dest.name, path)
    print('saved', path)


def geopackage(cache, name):
    target = os.path.join(cache, name + '.gpkg')
    if os.path.exists(target):
        return
    with tempfile.TemporaryDirectory(dir=cache) as tmp:
        archive = os.path.join(tmp, name + '.zip')
        download(f'{BASE}/GPKG/{name}.zip', archive, 900)
        with zipfile.ZipFile(archive) as package:
            os.replace(package.extract(name + '.gpkg', tmp), target)
    print('saved', target)


def orthophoto(cache):
    e, n = ORIGIN
    h = ORTHO_HALF
    query = urllib.parse.urlencode({
        'service': 'WMS', 'version': '1.1.1', 'request': 'GetMap', 'layers': 'orto_2021_tif', 'styles': '',
        'srs': 'EPSG:7791', 'bbox': f'{e - h},{n - h},{e + h},{n + h}',
        'width': ORTHO_SIZE, 'height': ORTHO_SIZE, 'format': 'image/jpeg'})
    download('https://mappe.comune.genova.it/geoserver/CTC/orto_2021_tif/wms?' + query,
             os.path.join(cache, f'soprana-ortho-{2 * h}.jpg'), 300, 'image/jpeg')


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
            if not json.loads(body).get('elements'):  # some mirrors answer 200 with an error body
                raise ValueError('empty answer')
            with open(path, 'wb') as f:
                f.write(body)
            print('saved', path, len(body))
            return
        except Exception as error:
            print('retry', url, error)
            time.sleep(wait)
            wait = min(wait * 2, 60)
    raise SystemExit('Overpass unavailable')


def main():
    cache = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_CACHE
    os.makedirs(cache, exist_ok=True)
    for name in ('01_VIABILITA_MOBILITA_E_TRASPORTI', '02_IMMOBILI_ANTROPIZZAZIONI'):
        geopackage(cache, name)
    for sheet in SHEETS:
        download(f'{BASE}/04_DTM_1M/DTM{sheet}.asc', os.path.join(cache, f'DTM{sheet}.asc'))
        download(f'{BASE}/03_DSM_1M/DSM{sheet}.asc', os.path.join(cache, f'DSM{sheet}.asc'))
    orthophoto(cache)
    box = ','.join(map(str, OSM_BOX))
    overpass(f'[out:json][timeout:120];('
             f'way[highway][name]({box});'
             f'nwr[name][~"^(historic|tourism|amenity|building|place|leisure|man_made)$"~"."]({box});'
             f');out geom tags;', os.path.join(cache, 'osm-names.json'))


if __name__ == '__main__':
    main()
