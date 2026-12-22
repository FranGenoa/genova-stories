"""Download the open data used to bake map/data/genova.js and map/data/relief.webp.

Run once with network access; nothing here is needed at runtime.
  python map/tools/fetch_map.py [CACHE_DIR]

Sources (no keys or tokens):
  - OpenStreetMap via the Overpass API (ODbL): buildings, coastline, piers, streets, parks, names.
  - Mapzen/Tilezen Terrarium elevation tiles on AWS Open Data: relief shading.
"""
import json, math, os, sys, time, urllib.parse, urllib.request

SOUTH, WEST, NORTH, EAST = 44.380, 8.860, 44.440, 8.985
ZOOM = 14
MIRRORS = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
]
AGENT = {'User-Agent': 'genova-stories local bake (static guide)'}
DEFAULT_CACHE = os.path.join(os.path.expanduser('~'), '.cache', 'genova-stories', 'landing')

ROADS = ('motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|pedestrian|footway|steps'
         '|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link')
LAYERS = {
    'buildings': 'way[building]({b});relation[building]({b});',
    'shore': 'way[natural=coastline]({b});way[man_made~"pier|breakwater|groyne|quay"]({b});'
             'relation[man_made~"pier|breakwater|quay"]({b});way[natural=water]({b});relation[natural=water]({b});',
    'streets': 'way[highway~"^(' + ROADS + ')$"]({b});way[railway~"^(rail|funicular)$"]({b});',
    'green': 'way[leisure~"park|garden"]({b});relation[leisure~"park|garden"]({b});'
             'way[landuse~"forest|grass|cemetery|meadow|orchard"]({b});relation[landuse~"forest|cemetery"]({b});'
             'way[natural~"wood|scrub|grassland|beach"]({b});relation[natural~"wood|scrub"]({b});',
    'places': 'node[place~"suburb|quarter|neighbourhood"]({b});nwr[railway=station]({b});nwr[place=square][name]({b});'
              'nwr[name~"Nazario Sauro|Bigo|Lanterna|Montegalletto|Castello d.Albertis|Casa di Colombo|Chiostro di Sant"]({b});',
}


def overpass(body, path):
    if os.path.exists(path):
        return
    query = '[out:json][timeout:240];(' + body.format(b=f'{SOUTH},{WEST},{NORTH},{EAST}') + ');out geom;'
    data = urllib.parse.urlencode({'data': query}).encode()
    for attempt in range(12):
        url = MIRRORS[attempt % len(MIRRORS)]
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=AGENT), timeout=300) as response:
                reply = response.read()
            if not json.loads(reply)['elements']:
                raise ValueError('empty reply')
            with open(path, 'wb') as f:
                f.write(reply)
            print('saved', path, len(reply))
            return
        except Exception as error:
            print('retry', url, error)
            time.sleep(min(60, 5 * 2 ** (attempt // 3)))
    raise SystemExit('Overpass unavailable')


def tile(lat, lon):
    n = 2 ** ZOOM
    return (int((lon + 180) / 360 * n),
            int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n))


def terrain(cache):
    (x0, y0), (x1, y1) = tile(NORTH, WEST), tile(SOUTH, EAST)
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            path = os.path.join(cache, f'terrarium-{ZOOM}-{x}-{y}.png')
            if os.path.exists(path):
                continue
            url = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{x}/{y}.png'
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=120) as response:
                reply = response.read()
            with open(path, 'wb') as f:
                f.write(reply)


if __name__ == '__main__':
    target = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_CACHE
    os.makedirs(target, exist_ok=True)
    for layer, body in LAYERS.items():
        overpass(body, os.path.join(target, layer + '.json'))
    terrain(target)
    print('ready', target)
