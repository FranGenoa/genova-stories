# Via Garibaldi & Palazzo Rosso in 3D

> **Inspiration.** [Ascensore Montegalletto](../montegalletto/) pairs a story panel with a model you can explore. [Fugassa](../focaccia/) lets you walk to the door. Here, the door is the red portal at **Via Garibaldi 18**. Step inside and the street map gives way to five floors of Palazzo Rosso.

**A bilingual (English / Italiano) interactive guide to Genoa’s Strada Nuova and Palazzo Rosso.** Discover how the Republic chose a palace for a visiting dignitary, walk beneath the painted vaults of the Four Seasons and look back over the city from the roof.

▶ **Experience it live (once published):** [Via Garibaldi & Palazzo Rosso](https://frangenoa.github.io/genova-stories/rolli/) · [Via Garibaldi e Palazzo Rosso](https://frangenoa.github.io/genova-stories/rolli/?lang=it)

<p align="center">
  <img src="media/preview.png" alt="Palazzo Rosso’s red façade, white window surrounds and slate roof on Via Garibaldi, with the surrounding buildings faded" width="100%">
</p>

---

## The 7-stop tour

Walking through the portal takes you straight to the map stand. Choose **stop 2** for the aerial view and the history of the *Rolli*. Each panel has **Sources for this stop** / **Fonti della tappa**.

### Act I — Strada Nuova

| # | Stop | What you explore |
|---|---|---|
| 1 | **Strada Nuova** | Walk west along Via Garibaldi. Find the red palace on the harbour side of the street and enter through its portal. |
| 2 | **Palaces by lottery · Palazzi a sorteggio** | Compare twelve addresses across five official lists, from 1576 to 1664. Switch to **Bussoli** to see which rank of guest each palace could host, then isolate Palazzo Rosso. |

### Act II — Palazzo Rosso

| # | Stop | What you explore |
|---|---|---|
| 3 | **The map stand · La mappa del palazzo** | Choose a floor in the atrium. Tap a numbered room or expand its card. Via Garibaldi is at the top of the plan; the courtyard opens towards the harbour. |
| 4 | **Five floors · Cinque piani** | Compare the ground floor, first piano nobile, mezzanine, second piano nobile and upper apartments. Choose **2nd noble → Walk this floor** at the stand to arrive by the grand staircase. |

### Act III — Inside · All’interno

| # | Stop | What you explore |
|---|---|---|
| 5 | **The Four Seasons · Le Quattro Stagioni** | Follow the aligned doors from Spring to Winter. Look for Van Dyck’s portraits in Spring and the two rows of paintings in Autumn. Choose **Look up** to see each fresco on its vault. |
| 6 | **Loggia delle Rovine** | Cross from the east wing to the west. Compare **Courtyard** with **City** to see how the same gallery frames the palace and the rooftops of medieval Genoa. |
| 7 | **The belvedere · Il belvedere** | From the roof, look south towards the harbour, west to the Lanterna and north to Castelletto. |

## Controls

| Action | Keyboard | Mouse / touch |
|---|---|---|
| Walk on the street or second piano nobile | `WASD` or arrow keys | Tap the paving or floor to move · Drag to look around |
| Reach the palace | Activate **Walk to Palazzo Rosso** with `Enter` | Select **Walk to Palazzo Rosso**, then select again to skip the walk |
| Explore a floor | Tab to a floor or room card and press `Enter` | Choose a floor, then tap a number, label or card |
| Start a walk inside | Activate **Walk the 2nd noble floor** or **Go to this room** | Select **Walk this floor** on the stand or **Go to this room** on a card |
| Check your position or return to the stand | Activate **Floor plan** or **Back to map** | Tap the pocket map for the plan or **← Back to map** for the stand |
| Inspect a vault | Activate **Look up** | Select **Look up** in a Seasons room, then **Back to walking** |
| Orbit and zoom the street overview or floor plan | — | Drag to rotate · Scroll or pinch to zoom |
| Jump to a stop | `1`–`7` | Select a numbered stop on the tour strip |
| Pause / resume animation | `Space` outside controls | Select **Pause** / **Play** when available |
| Reset view · Switch English / Italiano | `R` · `L` | Select **Reset view** · **EN / IT** |
| Show / hide labels | `A` outside walking and map controls | Select **Labels** |
| Hide / restore the guide | `F` / `Esc` | Select the corner expand / collapse icon |

**Only the second piano nobile is walkable.** All five floors have rotatable plans and room cards. **Walk this floor** starts on the last steps of the grand staircase; **Go to this room** takes you straight to the selected room. The walk stays on this floor. **← Back to map** remains available even when the guide is hidden.

## How it’s built

- **Static site:** HTML, CSS and vanilla JavaScript with [Three.js](https://threejs.org/) r128 bundled in `../shared/`. The guide loads its models and images locally, without a build step, API tokens or live map requests.
- **One city, three viewpoints:** `data/street.js` supplies the street walk, the view through the Loggia and the rooftop panorama. Neighbouring buildings fade when you isolate the palace.
- **Five museum plans:** `data/palazzo_rosso.js` places the floor plans in the same footprint. The cutaway, room cards and walk use the same room identifiers. The map stand is a guide invented for the story, not a documented museum fitting.
- **Inside the rooms:** Photographic details follow the curved vaults. Individual canvases sit in modelled frames. The image credits and limits of the reconstruction are below.
- **Accessibility:** With reduced motion or the animation paused, the stair arrival starts on the landing. Without WebGL, diagrams and bilingual room cards replace the 3D walk.

### Run locally

```bash
git clone https://github.com/FranGenoa/genova-stories.git
cd genova-stories
python -m http.server 8000 --bind 127.0.0.1
```

Open [the guide in English](http://127.0.0.1:8000/rolli/) or [start in Italian](http://127.0.0.1:8000/rolli/?lang=it).

## Sources and interpretation

### Why Palazzo Rosso is missing from the rolls

The *rolli* were lists of private houses eligible to host state guests. A palace was drawn by lot from the *bussolo* appropriate to the visitor’s rank. The [Comune’s register](https://opendatacomunegenova.s3.eu-south-1.amazonaws.com/risorse/Palazzi_Rolli.geojson) ends in **1664**. Work on [Palazzo Rosso](https://www.museidigenova.it/it/palazzo-rosso-0) began in **1671**. That is why it has no historic *bussolo* but still belongs to the [UNESCO site inscribed in 2006](https://whc.unesco.org/en/list/1211/).

### From the street to the roof

- **Street width:** Cross-sections of the Comune’s 2018 `UN_VOL` ground footprints give about **7.3 m** between façades at the start of the walk, **10.3 m** across the recessed Palazzo delle Torrette forecourt opposite Tursi and **7.1 m** at the Palazzo Rosso portal. The paving and maps follow these frontage lines, bridging side lanes. The walker keeps roughly 55 cm from each side for shoulders and projecting stonework. The paving pattern is illustrative.
- **City:** Comune di Genova [CTC 2018](https://smart.comune.genova.it/notizie/i-volumi-attraverso-la-carta-tecnica-comunale), [2021 orthophoto](https://mappe.comune.genova.it/geonetwork/srv/api/records/c_d969:233b1e19-acbb-4ac1-88dd-d8f053e0c6cd) and [Rolli register](https://opendatacomunegenova.s3.eu-south-1.amazonaws.com/risorse/Palazzi_Rolli.geojson) (CC BY 4.0). The model has 7,483 `UN_VOL` parts, not distinct houses, and 7,733 clipped `ELE_CP` facets. Eaves-level surfaces close areas without mapped slopes; courtyard and lightwell holes remain open. Dormers and selected garden trees are interpretations of the orthophoto. Façade colours, openings and ornament are not measured elevations.
- **Terrain:** Comune di Genova 1 m LiDAR (CC BY 4.0), sampled on nested 2, 10 and 50 m grids, with [Terrarium](https://registry.opendata.aws/terrain-tiles/) beyond the local survey. The DSM informs two roof junctions and canopy heights. [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL) supplies names and available storey counts by footprint overlap.
- **Palace:** [Musei di Genova](https://www.museidigenova.it/it/palazzo-rosso-0) and the [visitor plans](https://www.museidigenova.it/sites/default/files/2026-02/02%20MS%20Palazzo%20Rosso%20UPDATE%20ITA_0.pdf). The five plans are individually scaled to the surveyed footprint. The cutaway interprets wall outlines; heights, vaults, finishes and room anchors are approximate. The rooftop landmarks are simplified.
- **Stairs:** The main staircase follows the entrance turn, first noble floor return, paired mezzanine runs and straight approach to the second piano nobile on pp. 2–5 of the visitor plans. The separate [Albini staircase](https://www.museidigenova.it/en/scala-ottagonale) occupies the Palazzetto shaft on pp. 3–6 and stops at the apartments. The [museum photographs](https://www.museidigenova.it/sites/default/files/2025-11/AACC%20Palazzo%20Rosso%20UPDATE%20ITA.pdf) on pp. 6 and 10 inform the entrance runner and suspended red steps. The plans are not sections: the connections between cuts, riser counts, heights, rail details and spiral turns are interpretations. Minor service stairs are not reconstructed. The baker checks wall clearance, main stair openings and headroom below the slabs.
- **Walking:** The final flight follows the visitor plan to the second piano nobile landing (`f3`). Its rise, the door clearances and the arrival animation are approximate. This is not an accessibility or wayfinding survey.
- **Loggia:** [Musei di Genova](https://www.museidigenova.it/en/loggia-ruins-about-1689) dates the opening onto the medieval city to the 1950s restoration. The model interprets the [clear glazing and balustrades](https://commons.wikimedia.org/wiki/File:La_Loggia_delle_rovine_al_secondo_piano_nobile_affrescata_da_Paolo_Girolamo_Piola.JPG). The thin lines between the courtyard columns are treated as glass rather than masonry. The view is the same 3D city as the street, not a panorama; surrounding roofs can obscure the sea.
- **City details:** The Biosfera replaces the cylindrical survey envelope (`UN_VOL 3789`) with a full glass sphere. It shares the [Bigo model’s 20 m diameter](../bigo/README.md), but shows the whole sphere above the platform for clarity at a distance. The rossoblù banner in the upper window facing the Loggia (`UN_VOL 4516`) is a fictional detail inspired by Fugassa.

### Wall paintings

`media/paintings/` contains individual canvas textures, mounted in modelled frames. The rooms are documented; the precise wall, spacing, frames and hanging heights are interpretations, not a survey of the current installation.

- **Primavera:** Point 8 on the [museum accessibility guide’s second piano nobile plan](https://www.museidigenova.it/sites/default/files/2025-11/AACC%20Palazzo%20Rosso%20UPDATE%20ITA.pdf) corresponds to the Van Dyck portraits on p. 49. Canvas dimensions follow [Anton Giulio Brignole-Sale on horseback, PR 48](https://www.museidigenova.it/en/anton-giulio-brignole-sale-horseback) (198 × 282 cm) and [Paolina Adorno, PR 51](https://www.museidigenova.it/en/anton-van-dyck-pauline-adorno-brignole-sale-0) (198 × 286 cm). Public-domain reproductions via Google Art Project / Wikimedia Commons: [Anton Giulio](https://commons.wikimedia.org/wiki/File:Anton_Van_Dyck_-_Anton_Giulio_Brignole-Sale_on_horseback_-_Google_Art_Project.jpg) and [Paolina](https://commons.wikimedia.org/wiki/File:Anton_Van_Dyck_-_Paolina_Adorno_Brignole-Sale_-_Google_Art_Project.jpg).
- **Autunno:** Four details cropped, perspective-corrected, contrast-adjusted and resized from [Laura malfatto’s 2014 installation photograph](https://commons.wikimedia.org/wiki/File:La_Sala_dell%27autunno_al_secondo_piano_nobile_dopo_il_restauro_concluso_nel_2013._La_disposizione_dei_quadri_su_due_livelli_riprende_quella_originaria..JPG). Photograph and adapted textures: [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The two rows and octagonal centre frame follow the photograph.

### Four Seasons photographs

[Musei di Genova](https://www.museidigenova.it/it/gregorio-de-ferrari-affresco-del-ciclo-delle-quattro-sale-delle-stagioni) documents Gregorio De Ferrari’s Spring and Summer. Domenico Piola painted Autumn and Winter. `media/vaults/` contains cropped, resized WebP details from Wikimedia Commons. The projections do not reproduce every part of the vault or establish its exact orientation.

| Room | Photograph | Licence for photograph and adaptation |
|---|---|---|
| Primavera | [Sailko](https://commons.wikimedia.org/wiki/File:Gregorio_de_ferrari,_mito_della_primavera_01.JPG) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Estate | [Laura malfatto](https://commons.wikimedia.org/wiki/File:La_volta_della_Sala_dell%27estate_al_secondo_piano_nobile_affrescata_da_Gregorio_De_Ferrari.JPG) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Autunno | [Emanuela Meme Giudic…](https://commons.wikimedia.org/wiki/File:Affresco_della_sala_dell%27autunno_-_Domenico_Piola_-_Palazzo_rosso_%28Genova%29.jpg) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Inverno | [Sailko](https://commons.wikimedia.org/wiki/File:Domenico_piola,_mito_dell%27inverno,_quadrature_di_niccol%C3%B2_viviano,_01.JPG) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |

### Rebuilding the data (optional)

The guide includes the prepared data. To regenerate it, use Python with NumPy, Pillow, pyproj, Shapely 2.1+ and SciPy. From the repository root in PowerShell:

```powershell
$cache = Join-Path $env:TEMP 'rolli_cache'
python -B rolli\tools\fetch_street.py $cache
python -B rolli\tools\bake_street.py $cache rolli\data\street.js
```

For the palace, extract the original embedded plan images from pages 2–6 of the February 2026 visitor PDF into `$cache\pdf` as `f0_terra.png`, `f1_nobile1.png`, `f2_ammezzato.png`, `f3_nobile2.png` and `f4_appartamenti.png`. Do not resize, rotate or rasterise whole pages: the registration uses image pixel coordinates. Run `python -B rolli\tools\bake_palazzo.py $cache rolli\data\palazzo_rosso.js` and inspect `$cache\verify_palazzo_cad.png` against the source plans.

Corrections are welcome—please open an issue with a source.

## Credits

- **Concept, research and production:** [FranGenoa](https://github.com/FranGenoa)
- **Story format:** [Ascensore Montegalletto](../montegalletto/), [Fugassa](../focaccia/) and [Il Bigo](../bigo/) from the [Genova Stories collection](../).
- **Palace and collections:** [Musei di Strada Nuova](https://www.museidigenova.it/it/musei-di-strada-nuova). Individual photographs and adaptations are credited above.

## License

Code and original text are released under the [MIT License](../LICENSE).

### Third-party components

- **Three.js:** © 2010–2021 Three.js Authors, MIT License.
- **City survey, orthophoto, LiDAR and Rolli register:** © Comune di Genova, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Data reprojected, clipped and sampled for this model.
- **Map data:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/).
- **Elevation:** Terrain Tiles on AWS Open Data, Mapzen/Tilezen. See the [source data and attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- **Artwork:** The [wall paintings](#wall-paintings) and [vault photographs](#four-seasons-photographs) retain the public-domain status or licences listed above.
- **Genoa CFC crest:** The banner uses the [collection’s SVG](../assets/genoa-crest.svg). The crest is not covered by the project’s MIT license.

### Trademarks and disclaimer

This independent educational project is not affiliated with or endorsed by Musei di Genova, the Comune di Genova, UNESCO or Genoa CFC. Names and marks belong to their respective owners.
