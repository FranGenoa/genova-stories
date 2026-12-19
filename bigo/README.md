# Il Bigo: Tra cavi e nuvole

A local English / Italian guide to the panoramic lift at Genoa’s Porto Antico. Walk to the cabin, inspect the original engineering design, then ride to the view. The engineering demonstrations do not change the starting position of the ride.

## Open locally

Open `index.html` in this folder, or run this from the collection root:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

[English](http://127.0.0.1:8000/bigo/) · [Italiano](http://127.0.0.1:8000/bigo/?lang=it). Use an available loopback port if 8000 is occupied. No build, installation, API token, external map, font or image request is needed. Sources open only when selected. The shared Three.js r128 library is local; without WebGL the same guide uses original SVG illustrations.

## Seven stops

| Stop | Interaction |
|---|---|
| 1 · Calata Cattaneo | Walk the visitor in third person, as in Focaccia: WASD or arrows, a tap on the paving, or a tap on the cabin. “Walk to the cabin” follows a guided route; press again to skip to boarding. A small quay plan shows position and heading. At the cabin the door slides open, the visitor steps aboard, the door closes and the camera pulls back to a wide view up the cables to the head pulleys. |
| 2 · One silhouette, two structures / Un profilo, due strutture | Isolate the lift and the roof of Piazza delle Feste. Compare the load paths. |
| 3 · What lifts the cabin? / Che cosa solleva la cabina? | See the motor room in 3D under the landing, with the quay, cabin and floor made transparent. Raise the model from 0 to 40 m (100%) to see the exposed lifting span shorten as the drum winds the ropes in. |
| 4 · What keeps it in line? / Che cosa la guida? | Follow the guides down to the counterweighted balance beams under the transparent quay, then inspect the rocking cradle and the frame on the two guides. |
| 5 · What turns? / Che cosa ruota? | Reveal the support and follow the door and passenger around it at a fixed height. |
| 6 · From quay to sky / Dalla banchina al cielo | The uninterrupted ride starts on arrival and continues to stop 7. Change between the view through the window and the exterior view of the passenger, pause or scrub; moving the slider pauses the ride. |
| 7 · Look back down / Guarda in basso | Look toward the island, Magazzini del Cotone or old city. “Ride again” replays just the ascent. “Start again at Porto Antico” resets the tour to the start of the walk. |

The layout follows Montegalletto: a story panel with a kicker, phase buttons, figures, notes and sources; a pager with Back and “Next: …”; a coloured transit line for Porto Antico, How it works and The ascent; and the tools for language, labels, pause, reset view and clean view. Drag to look around; scroll or pinch to zoom in exterior inspections. Outside the walk, use left/right to change stop and `1`–`7` to jump. Use `L` for language, `R` for view reset, `A` for labels outside the walk, `F` / `Esc` for the clean view and `Space` to pause or resume. Tab to the sliders for fine steps with the arrow keys. Reduced motion skips the guided walk animation and starts the ascent paused; the slider and direct arrival remain available.

## Evidence and interpretation

- [Peter Rice and Alistair Lenczner, “Il Grande Bigo”, The Arup Journal, 1992, issue 3, pp. 14–15](https://www.arup.com/globalassets/downloads/arup-journal/the-arup-journal-1992-issue-3.pdf#page=14) is the engineering reference. The original design separates the vertical lifting cables from the two lateral guides. Counterweighted beams under the quay tension the **guides**; the rocking cradle at the boom tip equalises their tensions. The cabin turns about a vertical axis on a guided, spool-shaped support. Figures 1–3 and 5–6 inform the scene and close-ups.
- [Sidercad’s steelwork sheet](https://sidercad.it/images/jt_progettislider/Sche_bigo_rev1.pdf) and [Porto Antico’s restoration report](https://portoantico.it/magazine-news/il-bigo-torna-a-risplendere/) document eight tapered booms. The largest carries the lift. Two others suspend four arches over the pier. The steel booms work in compression and the stays in tension. The roof does not move with the lift.
- [Acquario di Genova / Costa Edutainment](https://www.acquariodigenova.it/bigo) and [Porto Antico](https://portoantico.it/cosa-trovi/bigo-ascensore-panoramico/) give a ride height of **40 m**, which the guide uses. Sidercad’s steelwork sheet (p. 1) describes passengers rising above 50 m, not the overall height of the structure. The operator confirms **360°** rotation, not its timing. The model takes boarding as zero and illustrates one turn over the ascent. Direction, speed, phasing and intermediate heights are not operating data.
- In the model the door, floor, windows and passenger turn together. The guided frame, roof equipment, sunshades and lower supports rise without turning, keeping the guide cables in the gaps between shades. Arup documents the chassis motion; the assignment of the roof fittings and the clearances are interpretations of the restoration photographs, not measured specifications.
- [RPBW](https://www.rpbw.com/project/re-development-of-the-genoa-old-harbour), the [port map](https://portoantico.it/wp-content/uploads/2020/05/Mappa-Porto-Antico.pdf) and [Fondazione Renzo Piano](https://www.fondazionerenzopiano.org/it/project/recupero-del-porto-antico-di-genova/) inform the 1992 context, shoreline and views. Archive references: Col__153 (aerial), Col__142 (lift), Col__006 (roof suspension) and Col__104 (warehouses). The quay details, supports and walking boundary are approximate, not a survey.

## How the waterfront is modelled

The guide reads `data/city.js` locally. [OpenStreetMap](https://www.openstreetmap.org/copyright) supplies outlines, including courtyard rings, the coastline, piers and elevated roads. [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) supply the hills. The bearings to the Magazzini del Cotone, La Lanterna and the old city are calculated from the cabin.

For ordinary buildings the bake keeps explicit OSM heights first. Otherwise it accepts a single ground-level volume from the [Comune di Genova’s 2018 survey](https://smart.comune.genova.it/notizie/i-volumi-attraverso-la-carta-tecnica-comunale) only when the intersection covers at least 80% of **both** footprints. It uses the relative height `UN_VOL_AV`, not an absolute elevation. Within [tile 3830](https://mappe.comune.genova.it/MapStore2/#/viewer/openlayers/1000003072), the next choice is the median of the 1 m surface minus terrain grids, excluding a metre around the edges. At least 12 samples and 80% of interior cells must be usable. Both methods reject implausible heights per tagged storey. Unmatched heights use storey counts or building-type estimates. The included 7,402 footprints have 1,936 volume matches and 859 laser-derived heights; 368 footprints have courtyards.

The quay is the model’s zero level, with water 1.8 m below it. [Fondazione Renzo Piano’s project data](https://www.fondazionerenzopiano.org/it/project/recupero-del-porto-antico-di-genova/) and archive photographs inform the individual models:

- **Millo and Magazzini del Cotone:** surveyed wall heights of about 17.4 and 17.7 m. The four-storey Millo has a recessed upper band. Twin ridges bring the warehouses to the documented 21 m. Their mapped length is about 392 m; the project gives 391 m.
- **Acquario and Biosfera:** the Acquario’s single 6.35 m municipal volume misses its upper sections. The laser scan gives about 12.8 m above the quay for the main roof, including the clearance below it. Only the highest part reaches the project maximum of 24.2 m. The Biosfera rises 15.2 m above its platform. The cetacean pavilion and Nave Italia sit at water level, with approximate above-water profiles.

This is not a present-day survey. Roof details, windows, cladding and support spacing are interpretations. The Genoa flag in the window facing the Bigo is a fictional detail, using the same [club crest](../assets/genoa-crest.svg) as Focaccia. The crest is not covered by the project licence. The outer hills beyond the mapped footprints use generic blocks. La Lanterna uses the heights in the Lanterna story; its widths are estimated from photographs.

To refresh the data, use a cache outside the repository. The fetch reuses existing downloads; start with an empty cache for a new snapshot.

```powershell
python bigo\tools\fetch_city.py CACHE_DIR
python bigo\tools\bake_city.py CACHE_DIR
```

Only the bake needs `numpy`, `pillow`, `scipy`, `pyproj` and `shapely>=2.1`. Without `data/city.js` the guide falls back to a simple procedural harbour.

At the end of Ponte Embriaco, the [quayside pavilion](https://www.openstreetmap.org/way/365643470) stands on the pier. The [next footprint](https://www.openstreetmap.org/way/365643469) is a floating pontoon, not another building on land. [Porto Antico](https://portoantico.it/en/activities/banano-tsunami/) identifies the barge behind Piazza delle Feste as Banano Tsunami and describes its footbridge and white umbrellas. The pavilion height, deck fittings and gangway dimensions are illustrative. The canopy follows the [mapped roof](https://www.openstreetmap.org/way/353535302); its supports are approximate.

The model follows the current colours in Porto Antico’s 2026 restoration photos, which keep RPBW’s original scheme: white booms, arches and roof fittings; dark stays, guides and cabin underframe; a white cabin with tall windows and a blue band; and red only on the two head pulleys and the guide clamps. Focus is shown by fading the surrounding parts, not by recolouring them. Four ropes stand in for the lifting cables rather than specifying a count. The sliding door and its timing are illustrative; the photos do not show how it opens. Arup places the motor room and the counterweighted balance beams underground in the quay, but neither it nor the Sidercad sheet (whose only drawing is the mast foundation) publishes a drawing of them. The 3D motor room, motor, drum, balance beams and the ropes’ route through the cabin’s core are therefore simple illustrations: their positions, sizes and layout are not measured. The model does not infer a particular drive, gearing, brakes, safety procedure or current internal configuration. The cited photographs and drawings are not embedded.

Independent educational reconstruction. Original code and text follow the [collection licence](../LICENSE). Three.js © Three.js Authors, MIT. City data © OpenStreetMap contributors, available under the [Open Database Licence](https://opendatacommons.org/licenses/odbl/). [Carta Tecnica Comunale 2018](https://smart.comune.genova.it/notizie/scarica-i-livelli-della-carta-tecnica-comunale-di-genova-del-2018) and LiDAR [DSM](https://mappe.comune.genova.it/gis/rilievo/03_DSM_1M/DSM3830.asc) / [DTM](https://mappe.comune.genova.it/gis/rilievo/04_DTM_1M/DTM3830.asc) © Comune di Genova, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), reprojected, matched and sampled for this model. Elevation from Terrain Tiles on AWS Open Data (Mapzen/Tilezen; see their [data sources and attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)).
