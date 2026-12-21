# Il Sauro: Sessantaquattro metri di silenzio in 3D

> **Inspiration.** [Il Bigo](../bigo/) rises 40 metres above the Porto Antico. A few hundred metres west, in the Darsena, a long dark hull goes the other way. Walk along Calata De Mari, go aboard at the stern and find out how 45 people lived and worked in a hull less than 7 metres wide.

**A bilingual (English / Italiano) interactive guide to the S 518 Nazario Sauro, the museum submarine of the Galata Museo del Mare.** Walk to the gangway, see the hull below the waterline and follow the museum route from the propulsion motor to the torpedo room.

▶ **Experience it live:** [Il Sauro in English](https://frangenoa.github.io/genova-stories/sauro/) · [Il Sauro in italiano](https://frangenoa.github.io/genova-stories/sauro/?lang=it)

<p align="center">
  <img src="media/preview.png" alt="The dark grey S 518 Nazario Sauro moored along Calata De Mari, with the arcades of the Quartiere Cembalo behind it and an orange boom on the water" width="100%">
</p>

---

## The 8-stop tour

A walk along the quay, a look at the whole hull, five rooms aboard from stern to bow and the boat’s story. Open **Sources for this stop** / **Fonti della tappa** for the museum documents, Navy notices and photographs behind each scene.

### Act I — In the Darsena · In Darsena

| # | Stop | What you explore |
|---|---|---|
| 1 | **The Darsena · La Darsena** | Walk from the Galata Museo del Mare along Calata De Mari to the aft gangway. Switch between **Galata**, **The Darsena** and **The boat at the quay**. |
| 2 | **S 518** | See the boat **Afloat**, then **Below the waterline**: the sonar fairing, hydrophone fins and seven-bladed propeller. Open the **Cutaway** to see the rooms in the museum’s numbered order. |

### Act II — Aboard, stern to bow · A bordo, da poppa a prua

| # | Stop | What you explore |
|---|---|---|
| 3 | **Boarding aft · Imbarco a poppa** | Go down the museum’s stair, past the electrical panels, and look through the door at the 2.4 MW propulsion motor. |
| 4 | **Diesels and batteries · Diesel e batterie** | Three diesel generators, the 296 battery cells under the deck, and the mess and galley. |
| 5 | **Control room · Camera di manovra** | Stand at the helm, look through the search periscope at the Darsena and switch between white and red light. |
| 6 | **Officers and commander · Ufficiali e comandante** | The wardroom, the commander’s cabin, the officers’ quarters, the watertight door and the sonar room. |
| 7 | **Torpedo room · Camera di lancio** | Six 533 mm tubes, reload racks with bunks among them, and the stair to the bow gangway. |

### Act III — Name and voyage · Nome e viaggio

| # | Stop | What you explore |
|---|---|---|
| 8 | **Name and voyage · Nome e viaggio** | From Monfalcone in 1976 to the Darsena in 2009, who Nazario Sauro was, and the boat as a museum ship. Walk through again or return to the quay. |

## Controls

| Action | Keyboard | Mouse / touch |
|---|---|---|
| Walk on Calata De Mari | `WASD` or arrow keys | Tap the paving to walk · Drag to look around |
| Go aboard | Activate **Walk to the gangway** with `Enter` | Tap the boat or select **Walk to the gangway**. Select **Go straight aboard** to skip the walk. |
| Navigate the tour | `1`–`8` or `←` / `→` outside the walk | Use the arrows or select a numbered stop |
| Inspect a stop | Tab to a phase and press `Enter` | Select a phase · Drag to orbit outside or look around aboard · Scroll or pinch to zoom |
| Red light in the control room | `N` | Select **Red light** / **White light** |
| Pause / resume the walk or the water in **Below the waterline** | `Space` outside controls | Select **Pause** / **Play** |
| Reset view · Switch English / Italiano | `R` · `L` | Select **Reset view** · **EN / IT** |
| Show / hide labels | `A` outside the walk | Select **Labels** |
| Hide / restore the guide | `F` / `Esc` | Select the corner expand / collapse icon |

Aboard, the camera stands where a visitor would and turns in place. A card in the stop panel gives each room its number on the museum’s legend, so it can be matched to the plan aboard; spaces off the visitor route are shown through their doors.

## How it’s built

- **Static site:** HTML, CSS and vanilla JavaScript with [Three.js](https://threejs.org/) r128 bundled in `../shared/`. No build, installation, API tokens or remote assets are required.
- **Shared frame:** `js/form.js` fixes the dimensions, the axes and the room order once. The hull, the interior, the Darsena and the camera stops all read it, so the parts line up without hand-tuning.
- **Hull:** `js/hull.js` builds the pressure hull, casing, sail, masts, sonar fairing, hydrophone fins, propeller and the two museum shelters. The cutaway opens the hull along its length.
- **Interior:** `js/interior.js` builds the fourteen numbered spaces from the propulsion motor to the torpedo room, with the consoles, tubes, bunks, panels and lighting modelled from photographs.
- **Darsena:** `js/darsena.js` draws the quay, the water, the Galata, the Quartiere Cembalo and the city from the local `data/city.js` file. `js/walk.js` keeps the visitor on the quay and runs the boarding sequence.
- **Accessibility:** Reduced motion skips the guided walk and starts with the animation paused. Without WebGL, an original SVG of the hull and its rooms accompanies the bilingual guide.

### Run locally

Open `sauro/index.html` directly, or serve the collection from its root:

```bash
git clone https://github.com/FranGenoa/genova-stories.git
cd genova-stories
python -m http.server 8000 --bind 127.0.0.1
```

Open [the guide in English](http://127.0.0.1:8000/sauro/) or [start in Italian](http://127.0.0.1:8000/sauro/?lang=it).

## Sources and interpretation

The Galata Museo del Mare’s own documents come first, then the Marina Militare, then the architect of the conversion and other references. `RESEARCH.md` records what each source establishes and where they disagree.

### The boat and the route aboard

- [Galata Museo del Mare’s service charter (2025), pp. 10–11](https://www.galatamuseodelmare.it/wp-content/uploads/2025/04/IT_PDF-Carta_dei_servizi_Galata.pdf#page=10) gives the visit: in at the stern, out at the bow, about 20 minutes aboard, with a helmet. Its numbered cutaway gives the order of the fourteen spaces, which the guide follows.
- [Galata’s description of the boat, via ReteGenova (2017)](https://www.retegenova.it/come-fatto-il-sottomarino-nazario-sauro-il-battello/), the [museum page](https://www.galatamuseodelmare.it/museo/nazario-sauro/) and [Musei di Genova’s Open Air Museum page](https://www.museidigenova.it/it/sommergibile-nazario-sauro) describe the snorkel, the diesels on flexible mounts, the helm, the SACTIS console, the sonar room and the six reload torpedoes.
- [Studio Bajano](https://www.studiobajano.it/portfolio-item/sommergibile-s-518-nazario-sauro-da-unita-da-guerra-a-museo/), who designed the conversion, gives the length (63.85 m), beam (6.83 m), the 2.4 MW motor, the three GMT diesel generators, the 296 cells in two groups of 148, the six WASS B512 tubes and twelve A-184 torpedoes. It also describes the two visitor openings, their stairs and shelters, the drawbridge gangways, the LED panels, the search periscope fixed for visitors and the restored white and red lighting.
- The [Marina Militare (2010)](https://www.marina.difesa.it/noi-siamo-la-marina/notizie/Pagine/0526_sauro.aspx) and the [Notiziario della Marina, May 2020, p. 36](https://www.marina.difesa.it/media-cultura/editoria/notiziario/Documents/2020/maggio/36.pdf) give the tow from La Spezia, the handover and the opening. [Shipping Italy](https://www.shippingitaly.it/2022/07/15/reintrato-in-darsena-a-genova-il-sommergibile-nazario-sauro/) covers the 2022 dry-docking.
- [Navi e Capitani’s data sheet and side profile](https://www.naviecapitani.it/gallerie%20navi/navi%20militari%20storiche/schede%20navi/N/Nazario%20Sauro%20%20S518.htm), [SeaForces](https://seaforces.org/marint/Italian-Navy/Submarine/Sauro-class.htm) and [Wikipedia’s page on the class sonar](https://it.wikipedia.org/wiki/Sonar_per_sottomarini_classe_Sauro) inform the hull form, sail, masts, sonar fairing and hydrophones.
- Wikimedia Commons photographs of the [exterior (2026, CC0)](https://commons.wikimedia.org/wiki/File:Nazario_Sauro_(S_518)_2026.jpg), the [quay](https://commons.wikimedia.org/wiki/File:Genova-Sottomarino_Nazario_Sauro_(10).JPG), the [helm](https://commons.wikimedia.org/wiki/File:Timone_sommergibile_Nazario_Sauro_(S518).jpg), the [commander’s cabin](https://commons.wikimedia.org/wiki/File:Sommergibile_Nazario_Sauro_Galata-GE.jpg), the [sonar area](https://commons.wikimedia.org/wiki/File:Sommerg._Nazario_Sauro_Galata_GE.jpg), the [torpedo tubes](https://commons.wikimedia.org/wiki/File:Camere_lancio_siluri_Nazario_Sauro_S518.jpg) and the [bunks](https://commons.wikimedia.org/wiki/File:Sommerg.Nazario_Sauro_GE_Galata.jpg) guide the colours and fittings. None of them is embedded.
- The biography of Nazario Sauro follows M. Baioni in the [Dizionario Biografico degli Italiani (Treccani)](https://www.treccani.it/enciclopedia/nazario-sauro_%28Dizionario-Biografico%29/), including how differently he is remembered in Italy, Slovenia and Croatia.

### What the sources don’t show

No published drawing gives the sizes of the rooms, and the Galata cutaway has no scale. Room lengths are a **reconstruction by proportion** within the sourced hull, and the guide says so on every stop aboard. The sources we consulted do not locate the **battery**, the **mess** or the **galley**: the battery sits under the deck as an assumption, and the mess and galley are placed between the petty officers’ quarters and the engine room. It is not confirmed that the watertight door (no. 9) is the boundary between the two compartments.

No source gives the layout of the **stern rudders and planes**, so they are drawn schematically. The height of the propeller and the boat’s trim at the quay are not documented. Consoles, panels, racks and bunks are modelled from photographs, not drawings. The **periscope view** is an illustration of the Darsena, not a recording.

The sources disagree on the **crew**: Studio Bajano gives 45 including 7 officers, the Galata 49, Navi e Capitani 6 officers and 43 ratings. The guide shows 45–49. Studio Bajano gives 12 April 1980 for entry in the Navy list and the Marina Militare 12 February 1980 for delivery. The handover on 26 September 2009 and the opening on 29 May 2010 come from Marina Militare notices.

### How the Darsena is modelled

The guide reads `data/city.js` locally. Its origin is the middle of the hull and its long axis follows the boat’s heading of 123°. The mooring comes from [OpenStreetMap way 41677804](https://www.openstreetmap.org/way/41677804); the quay face, the gangway landing and the basin head were checked against the [Comune di Genova’s 2021 orthophoto](https://mappe.comune.genova.it/geonetwork/srv/api/records/c_d969:233b1e19-acbb-4ac1-88dd-d8f053e0c6cd).

Levels come from the Comune’s 1 m LiDAR terrain and surface models, sheets 3830 and 3840. The open water beside the boat is the model’s zero; the quay stands 2.56 m above it. The **Galata** is split into the roof levels its LiDAR surface shows, with the glazed Darsena front and the glass belvedere picked out. The **Quartiere Cembalo** is split into its west end, the passage, the main body and the attic, with its arcade along the quay; the passage soffit comes from volume 7744 of the [2018 survey](https://smart.comune.genova.it/notizie/i-volumi-attraverso-la-carta-tecnica-comunale).

At the **Depuratore Darsena**, the Sopraelevata passes over the roof. The bake samples the two carriageways separately and excludes them when measuring the exposed roof, which sits 7 m above the model’s waterline. The road follows the LiDAR profile near the basin and blends into estimated elevations farther away. The parking areas follow the orthophoto; individual cars, piers and passage fittings are illustrative.

For other buildings the bake uses OSM heights first, then a matching survey volume, then the LiDAR surface minus terrain, rejecting implausible heights per storey. The included 8,102 footprints have 379 courtyards; 73 elevated road segments include the Sopraelevata. [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) supply the hills.

**Below the waterline** uses moving ripples, filtered light and underwater haze. The flat basin floor at −9 m and the water clarity are illustrative, not a depth or visibility survey. The surface stays partly transparent near the hull so the labelled fittings remain visible. Turning towards the land lifts the camera over the quay.

This is not a present-day survey. Façades, windows, paving and fittings are interpretations, and the boats in the marina are generic. The rossoblù banner hanging from a Cembalo window is a nod to Palazzo Rosso’s Loggia delle Rovine, not a surveyed detail. The Lanterna, the Bigo and the old city are pinned at their mapped positions for orientation.

### Rebuilding the data (optional)

From the repository root, use a cache outside the repository; the survey GeoPackage alone is about 450 MB. The fetch reuses existing downloads. Only the bake needs `numpy`, `pillow`, `scipy`, `pyproj` and `shapely>=2.1`.

```powershell
$cache = Join-Path $env:TEMP 'sauro_cache'
python sauro\tools\fetch_city.py $cache
python sauro\tools\bake_city.py $cache
```

Corrections are welcome—please open an issue with a source.

## Credits

- **Concept, research and production:** [FranGenoa](https://github.com/FranGenoa)
- **Story format:** [Il Bigo](../bigo/), [La Lanterna di Genova](../lanterna/) and [Ascensore Montegalletto](../montegalletto/) from the [Genova Stories collection](../).
- **Museum and conversion references:** Galata Museo del Mare, Musei di Genova, Marina Militare and Studio Bajano.

## License

Code and original text are released under the [MIT License](../LICENSE).

### Third-party components

- **Three.js:** © 2010–2021 Three.js Authors, MIT License.
- **Map data:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/).
- **City survey, LiDAR and orthophoto:** [Carta Tecnica Comunale 2018](https://smart.comune.genova.it/notizie/scarica-i-livelli-della-carta-tecnica-comunale-di-genova-del-2018), DSM and DTM sheets 3830 and 3840, and the 2021 orthophoto © Comune di Genova, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Data reprojected, matched and sampled for this model.
- **Elevation:** Terrain Tiles on AWS Open Data, Mapzen/Tilezen. See the [source data and attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

### Trademarks and disclaimer

This independent educational project is not affiliated with or endorsed by the Galata Museo del Mare, Mu.MA, Musei di Genova, the Marina Militare, Fincantieri or Studio Bajano. Names and marks belong to their respective owners.
