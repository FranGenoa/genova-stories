# Genova Stories

**A growing collection of self-contained, interactive 3D web stories exploring Genoa’s engineering, history and everyday traditions.**

▶ **Browse the collection:** https://frangenoa.github.io/genova-stories/ · [as a map](https://frangenoa.github.io/genova-stories/?view=map)

---

## Stories

| Story | Focus | Languages | Details |
|---|---|---|---|
| **[Porta Soprana & Casa di Colombo](porta-soprana/)** | Compare the two faces of the medieval gate, look inside the Casa di Colombo and explore the relocated cloister of Sant’Andrea | EN / IT | [Story README](porta-soprana/README.md) |
| **[Il Sauro: Sessantaquattro metri di silenzio](sauro/)** | Walk Calata De Mari to the S 518 Nazario Sauro, see the hull below the waterline and go aboard from the propulsion motor to the torpedo room | EN / IT | [Story README](sauro/README.md) |
| **[Via Garibaldi & Palazzo Rosso](rolli/)** | Walk Via Garibaldi, explore five floor plans, stroll beneath the frescoes of the second piano nobile and look out over Genoa | EN / IT | [Story README](rolli/README.md) |
| **[Ascensore Montegalletto](montegalletto/)** | How the world’s only horizontal-funicular-to-vertical-elevator hybrid connects Via Balbi to Corso Dogali & Castello d’Albertis | EN / IT | [Story README](montegalletto/README.md) |
| **[La Lanterna di Genova](lanterna/)** | Explore the 365-step stairwell, rotating `OR 700` Fresnel optics and `Fl(2) W 20s` signal of the Mediterranean’s tallest lighthouse, from the medieval watchtower to today | EN / IT | [Story README](lanterna/README.md) |
| **[Il Bigo: Tra cavi e nuvole](bigo/)** | Walk along Calata Cattaneo, explore the lift below the quay and ride 40 metres above the Porto Antico | EN / IT | [Story README](bigo/README.md) |
| **[Fugassa](focaccia/)** | Walk through Piazza del Carmine, order breakfast and follow your focaccia from dough to the first bite | EN / IT | [Story README](focaccia/README.md) |
| **[Genoa 1893](https://github.com/FranGenoa/genoa-1893)** *(companion repo)* | Interactive 3D short film on the founding of Genoa Cricket and Football Club (1893–1898) | EN | [Live experience](https://frangenoa.github.io/genoa-1893/) |

---

## Repository structure

```text
genova-stories/
├── index.html          # Bilingual (EN/IT) landing hub
├── shared/             # Three.js r128, GLTFLoader and Genoa flag artwork
├── map/                # Map view of the landing page
│   ├── style.css
│   ├── data/           # Baked coast, buildings, streets, names and hill shading
│   ├── js/             # Map drawing, card placement and selection
│   └── tools/          # Optional map data refresh
├── porta-soprana/      # Porta Soprana & Casa di Colombo (eight stops)
│   ├── README.md
│   ├── RESEARCH.md     # Sources, measurements and estimates
│   ├── index.html
│   ├── style.css
│   ├── data/           # City survey and site plan
│   ├── js/             # Gate, house cutaway, cloister and EN/IT guide
│   ├── media/          # Preview image
│   └── tools/          # Optional city and map data refresh
├── sauro/              # Il Sauro: Sessantaquattro metri di silenzio (eight stops)
│   ├── README.md
│   ├── RESEARCH.md     # Source audit and open questions
│   ├── index.html
│   ├── style.css
│   ├── data/           # Baked Darsena, buildings, terrain and quay walk
│   ├── js/             # Shared hull frame, hull, interior, quay walk and EN/IT guide
│   ├── media/          # Preview image
│   └── tools/          # Optional city data refresh
├── rolli/              # Via Garibaldi & Palazzo Rosso (seven stops)
│   ├── README.md
│   ├── index.html
│   ├── style.css
│   ├── data/           # Baked city survey, roof planes, terrain and museum plans
│   ├── js/             # Street walk, five-floor cutaway, room studies and EN/IT guide
│   ├── media/          # Preview, paintings and Four Seasons vaults
│   └── tools/          # City and museum plan data preparation
├── bigo/               # Il Bigo: Tra cavi e nuvole
│   ├── README.md
│   ├── index.html
│   ├── style.css
│   ├── data/           # Baked harbour, buildings and terrain
│   ├── js/             # Quay walk, lift mechanics and EN/IT guide
│   ├── media/          # Preview image
│   └── tools/          # Optional city data refresh
├── focaccia/           # Fugassa — Genova prima delle otto
│   ├── README.md
│   ├── index.html
│   ├── js/             # Walkable piazza, bakery, procedural focaccia and EN/IT guide
│   └── media/          # Preview image
├── montegalletto/      # Ascensore Castello d'Albertis–Montegalletto 3D guide
│   ├── README.md
│   ├── index.html
│   ├── js/
│   ├── assets/         # Blender-sculpted galletto_sign.glb
│   └── media/          # Preview image
└── lanterna/           # La Lanterna di Genova 3D guide
    ├── README.md
    ├── index.html
    ├── js/             # 5 procedural 3D scenes + keyless OSM harbor map + i18n
    └── media/          # Preview image
```

## Landing page map

**Tiles / Map** on the landing page switches between the card grid and a map of Genoa with the same cards at their real positions. The dot marks the exact spot; the card sits beside it so that neighbours stay readable. The map data loads only when the map is opened, with no tile server or API token.

To place a new story, add `data-lat`, `data-lon`, `data-short` (short title) and `data-place` to its card in `index.html`. To tint its building too, add its OpenStreetMap ID to `STORIES` in `map/tools/bake_map.py`, then run `fetch_map.py` and `bake_map.py`.

Genoa 1893 is placed at Via Palestro 10, the address of the British Consulate where the club was founded, assuming the street number has not changed since.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL). Hill shading from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen/Tilezen, on AWS Open Data; [sources](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)).

## Run locally

Everything is 100% static HTML, JavaScript, and local 3D assets—no build step, no `npm install`, and no API tokens.

```bash
git clone https://github.com/FranGenoa/genova-stories.git
cd genova-stories
python -m http.server 8000
# open http://localhost:8000
```

## License

Released under the [MIT License](LICENSE). See each story’s README for historical sources, third-party licenses, and trademark disclaimers.
