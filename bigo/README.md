# Il Bigo: Tra cavi e nuvole in 3D

> **Inspiration.** [Ascensore Montegalletto](../montegalletto/) follows a cabin through a tunnel and up a shaft. At Genoa’s Porto Antico there’s no shaft at all. Walk to the Bigo, look up at the cables and find out which ones lift the cabin and which ones keep it in line.

**A bilingual (English / Italiano) interactive guide to Renzo Piano’s panoramic lift at the Porto Antico.** Board on Calata Cattaneo, look beneath the quay and ride **40 metres** above the harbour in a rotating cabin.

▶ **Experience it live:** [Il Bigo in English](https://frangenoa.github.io/genova-stories/bigo/) · [Il Bigo in italiano](https://frangenoa.github.io/genova-stories/bigo/?lang=it)

<p align="center">
  <img src="media/preview.png" alt="The Bigo’s white and blue cabin between its guide cables, with Piazza delle Feste and Genoa’s waterfront beyond" width="100%">
</p>

---

## The 7-stop tour

A walk along the quay, four views of the machinery and one continuous ride. Open **Sources for this stop** / **Fonti della tappa** for the engineering drawings, archive photographs and operator information behind each scene.

### Act I — Porto Antico

| # | Stop | What you explore |
|---|---|---|
| 1 | **At the water’s edge · Sul bordo dell’acqua** | Follow Calata Cattaneo to the round cabin. Watch the visitor board, then look up the cables to the two red pulleys at the tip of the boom. |

### Act II — How it works · Come funziona

| # | Stop | What you explore |
|---|---|---|
| 2 | **One silhouette, two structures · Un profilo, due strutture** | Switch between **Lift**, **Roof** and **Both**. Trace the load from the cabin to the largest boom and from the roof of Piazza delle Feste to two others. |
| 3 | **What lifts the cabin? · Che cosa solleva la cabina?** | Look through the quay into the illustrated motor room. Raise the model from 0 to 40 m and follow the lifting ropes as they wind onto the drum. |
| 4 | **What keeps it in line? · Che cosa la guida?** | Follow the two guides from the counterweighted beams under the quay to the rocking cradle at the boom tip. Move the frame along them. |
| 5 | **What turns? · Che cosa ruota?** | Rotate the cabin at a fixed height. Watch the door and passenger turn while the frame stays aligned with the guides. |

### Act III — The ascent · La salita

| # | Stop | What you explore |
|---|---|---|
| 6 | **From quay to sky · Dalla banchina al cielo** | Start at boarding level, regardless of the earlier demonstrations. Switch between **Cabin** and **Outside** as the roof of Piazza delle Feste comes into view below. The ride continues into stop 7. |
| 7 | **Look back down · Guarda in basso** | Find the island, the twin ridges of the Magazzini del Cotone and the old city beyond the Millo. Replay the ascent or return to the quay. |

## Controls

| Action | Keyboard | Mouse / touch |
|---|---|---|
| Walk on Calata Cattaneo | `WASD` or arrow keys | Tap the paving to walk · Drag to look around |
| Board the lift | Activate **Walk to the cabin** with `Enter` | Tap the cabin or select **Walk to the cabin**. Select again to skip the walk. |
| Navigate the tour | `1`–`7` or `←` / `→` outside the walk | Use the arrows or select a numbered stop |
| Inspect the machinery | Tab to a phase and press `Enter` | Select a phase · Drag to orbit · Scroll or pinch to zoom |
| Adjust height or rotation | Focus a slider and use the arrow keys | Drag the slider. Moving the ascent slider pauses the ride. |
| Change viewpoint during the ride | Activate **Cabin** or **Outside** | Drag to look around inside or orbit outside |
| Pause / resume animation | `Space` outside controls | Select **Pause** / **Play** |
| Reset view · Switch English / Italiano | `R` · `L` | Select **Reset view** · **EN / IT** |
| Show / hide labels | `A` outside the walk | Select **Labels** |
| Hide / restore the guide | `F` / `Esc` | Select the corner expand / collapse icon |

**At 40 m**, choose **Ride again** to replay only the ascent. **Start again at Porto Antico** returns you to the beginning of the walk.

## How it’s built

- **Static site:** HTML, CSS and vanilla JavaScript with [Three.js](https://threejs.org/) r128 bundled in `../shared/`. No build, installation, API tokens or remote assets are required.
- **Quay walk:** A small plan tracks the visitor’s position and heading. The walk ends with a boarding sequence and a view up the cables.
- **Lift model:** `js/rig.js` separates the guided frame from the rotating cabin. The inspection views fade surrounding parts so the machinery keeps its original colours.
- **Waterfront:** `js/port.js` draws the harbour using the local `data/city.js` file. Without that file the guide uses a simplified procedural harbour.
- **Accessibility:** Reduced motion skips the guided walk animation and starts the ascent paused. The slider and **Go to the top** remain available. Without WebGL, original SVG illustrations accompany the bilingual guide.

### Run locally

Open `bigo/index.html` directly, or serve the collection from its root:

```bash
git clone https://github.com/FranGenoa/genova-stories.git
cd genova-stories
python -m http.server 8000 --bind 127.0.0.1
```

Open [the guide in English](http://127.0.0.1:8000/bigo/) or [start in Italian](http://127.0.0.1:8000/bigo/?lang=it).

## Sources and interpretation

### What lifts, what guides and what turns

- [Peter Rice and Alistair Lenczner, “Il Grande Bigo”, The Arup Journal, 1992, issue 3, pp. 14–15](https://www.arup.com/globalassets/downloads/arup-journal/the-arup-journal-1992-issue-3.pdf#page=14) is the engineering reference. The original design separates the vertical lifting cables from the two lateral guides. Counterweighted beams under the quay tension the **guides**; the rocking cradle at the boom tip equalises their tensions. The cabin turns about a vertical axis on a guided, spool-shaped support. Figures 1–3 and 5–6 inform the scene and close-ups.
- [Sidercad’s steelwork sheet](https://sidercad.it/images/jt_progettislider/Sche_bigo_rev1.pdf) and [Porto Antico’s restoration report](https://portoantico.it/magazine-news/il-bigo-torna-a-risplendere/) document eight tapered booms. The largest carries the lift. Two others suspend four arches over the pier. The steel booms work in compression and the stays in tension. The roof does not move with the lift.
- [Acquario di Genova / Costa Edutainment](https://www.acquariodigenova.it/bigo) and [Porto Antico](https://portoantico.it/cosa-trovi/bigo-ascensore-panoramico/) give a ride height of **40 m**, which the guide uses. Sidercad’s steelwork sheet (p. 1) describes passengers rising above 50 m, not the overall height of the structure. The operator confirms **360°** rotation, not its timing. The model takes boarding as zero and illustrates one turn over the ascent. Direction, speed, phasing and intermediate heights are not operating data.
- In the model the door, floor, windows and passenger turn together. The guided frame, roof equipment, sunshades and lower supports rise without turning, keeping the guide cables in the gaps between shades. Arup documents the chassis motion; the assignment of the roof fittings and the clearances are interpretations of the restoration photographs, not measured specifications.
- [RPBW](https://www.rpbw.com/project/re-development-of-the-genoa-old-harbour), the [port map](https://portoantico.it/wp-content/uploads/2020/05/Mappa-Porto-Antico.pdf) and [Fondazione Renzo Piano](https://www.fondazionerenzopiano.org/it/project/recupero-del-porto-antico-di-genova/) inform the 1992 context, shoreline and views. Archive references: Col__153 (aerial), Col__142 (lift), Col__006 (roof suspension) and Col__104 (warehouses). The quay details, supports and walking boundary are approximate, not a survey.

### What the drawings don’t show

Arup places the motor room and the counterweighted balance beams underground in the quay. Neither Arup nor the Sidercad sheet, whose only drawing is the mast foundation, publishes a layout for them. The positions and sizes of the motor, drum and balance beams are illustrative. Four ropes stand in for the lifting cables; their number and route through the cabin’s core are not documented. The model does not specify a drive, gearing, brakes, safety procedure or current internal configuration.

Porto Antico’s 2026 restoration photographs show the original colour scheme: white booms, arches and roof fittings; dark stays, guides and cabin underframe; a white cabin with tall windows and a blue band; and red head pulleys and guide clamps. The photographs do not show how the door opens. Its sliding motion and timing are illustrative. The cited photographs and drawings are not embedded.

### How the waterfront is modelled

The guide reads `data/city.js` locally. [OpenStreetMap](https://www.openstreetmap.org/copyright) supplies outlines, including courtyard rings, the coastline, piers and elevated roads. [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) supply the hills. The bearings to the Magazzini del Cotone, La Lanterna and the old city are calculated from the cabin.

For ordinary buildings the bake keeps explicit OSM heights first. Otherwise it accepts a single ground-level volume from the [Comune di Genova’s 2018 survey](https://smart.comune.genova.it/notizie/i-volumi-attraverso-la-carta-tecnica-comunale) only when the intersection covers at least 80% of **both** footprints. It uses the relative height `UN_VOL_AV`, not an absolute elevation. Within [tile 3830](https://mappe.comune.genova.it/MapStore2/#/viewer/openlayers/1000003072), the next choice is the median of the 1 m surface minus terrain grids, excluding a metre around the edges. At least 12 samples and 80% of interior cells must be usable. Both methods reject implausible heights per tagged storey. Unmatched heights use storey counts or building-type estimates. The included 7,402 footprints have 1,936 volume matches and 859 laser-derived heights; 368 footprints have courtyards.

The quay is the model’s zero level, with water 1.8 m below it. [Fondazione Renzo Piano’s project data](https://www.fondazionerenzopiano.org/it/project/recupero-del-porto-antico-di-genova/) and archive photographs inform the individual models:

- **Millo and Magazzini del Cotone:** surveyed wall heights of about 17.4 and 17.7 m. The four-storey Millo has a recessed upper band. Twin ridges bring the warehouses to the documented 21 m. Their mapped length is about 392 m; the project gives 391 m.
- **Acquario and Biosfera:** the Acquario’s single 6.35 m municipal volume misses its upper sections. The laser scan gives about 12.8 m above the quay for the main roof, including the clearance below it. Only the highest part reaches the project maximum of 24.2 m. The Biosfera is 20 m in diameter, with 15.2 m visible above its platform. The cetacean pavilion and Nave Italia sit at water level, with approximate above-water profiles.
- **Ponte Embriaco:** the [quayside pavilion](https://www.openstreetmap.org/way/365643470) stands on the pier. The [next footprint](https://www.openstreetmap.org/way/365643469) is a floating pontoon. [Porto Antico](https://portoantico.it/en/activities/banano-tsunami/) identifies the barge behind Piazza delle Feste as Banano Tsunami and describes its footbridge and white umbrellas. The canopy follows the [mapped roof](https://www.openstreetmap.org/way/353535302). Its supports, the pavilion height, deck fittings and gangway dimensions are illustrative.

This is not a present-day survey. Roof details, windows, cladding and support spacing are interpretations. The Genoa flag in the window facing the Bigo is a fictional detail shared with [Fugassa](../focaccia/). The outer hills beyond the mapped footprints use generic blocks. La Lanterna uses the heights in the [Lanterna story](../lanterna/); its widths are estimated from photographs.

### Rebuilding the data (optional)

From the repository root, use a cache outside the repository. The fetch reuses existing downloads; start with an empty cache for a new snapshot. Only the bake needs `numpy`, `pillow`, `scipy`, `pyproj` and `shapely>=2.1`.

```powershell
$cache = Join-Path $env:TEMP 'bigo_cache'
python bigo\tools\fetch_city.py $cache
python bigo\tools\bake_city.py $cache
```

Corrections are welcome—please open an issue with a source.

## Credits

- **Concept, research and production:** [FranGenoa](https://github.com/FranGenoa)
- **Story format:** [Ascensore Montegalletto](../montegalletto/), [La Lanterna di Genova](../lanterna/) and [Fugassa](../focaccia/) from the [Genova Stories collection](../).
- **Engineering and architectural references:** Peter Rice and Alistair Lenczner, Renzo Piano Building Workshop and Fondazione Renzo Piano.

## License

Code and original text are released under the [MIT License](../LICENSE).

### Third-party components

- **Three.js:** © 2010–2021 Three.js Authors, MIT License.
- **Map data:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/).
- **City survey and LiDAR:** [Carta Tecnica Comunale 2018](https://smart.comune.genova.it/notizie/scarica-i-livelli-della-carta-tecnica-comunale-di-genova-del-2018), [DSM](https://mappe.comune.genova.it/gis/rilievo/03_DSM_1M/DSM3830.asc) and [DTM](https://mappe.comune.genova.it/gis/rilievo/04_DTM_1M/DTM3830.asc) © Comune di Genova, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Data reprojected, matched and sampled for this model.
- **Elevation:** Terrain Tiles on AWS Open Data, Mapzen/Tilezen. See the [source data and attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- **Genoa CFC crest:** The flag uses the [collection’s SVG](../assets/genoa-crest.svg). The crest is not covered by the project’s MIT license.

### Trademarks and disclaimer

This independent educational project is not affiliated with or endorsed by Porto Antico di Genova, Costa Edutainment, Renzo Piano Building Workshop, Arup or Genoa CFC. Names and marks belong to their respective owners.
