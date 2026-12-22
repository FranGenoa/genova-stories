# Porta Soprana & Casa di Colombo in 3D

> **Inspiration.** The [Via Garibaldi guide](../rolli/) follows a street into a palace. Here a short climb from Piazza Dante brings three buildings into view: a restored city gate, a house reduced to two floors and a cloister moved from a demolished church.

**A bilingual (English / Italiano) guide to the site as it looks today.** Compare the two faces of Porta Soprana, look through the side of the Casa di Colombo and visit the garden of Sant’Andrea.

▶ **Guide:** [English](https://frangenoa.github.io/genova-stories/porta-soprana/) · [Italiano](https://frangenoa.github.io/genova-stories/porta-soprana/?lang=it)

<p align="center">
  <img src="media/preview.png" alt="The climb past the Casa di Colombo towards the two towers of Porta Soprana" width="100%">
</p>

## The eight-stop tour

| # | Stop | What to look for |
|---|---|---|
| 1 | The eastern approach | Follow the narrowing path past the house towards the gate. |
| 2 | The mid-12th-century walls | The towers are round on the outside and square towards the city. |
| 3 | The 1155 inscriptions | Find the two inscriptions and compare the pointed and round arches. |
| 4 | Restored, not unchanged | Look up at the battlements rebuilt during the restoration campaigns. |
| 5 | The Colombo family home | Find the house about 52 metres east of the gate. |
| 6 | Shop, hearth and water | Look through the glass cutaway at the shop, rear room and upper floor. |
| 7 | From family house to memory | Read the façade plaque and trace the changes to the building. |
| 8 | The relocated cloister | Count the paired columns around the courtyard of Sant’Andrea. |

## Controls

| Action | Input |
|---|---|
| Next / previous stop | `→` / `←` or the pager |
| Jump to a stop | `1`–`8` or the timeline |
| Look around / zoom | Drag / scroll or pinch |
| Enlarge or shrink the site plan | `M` or the map button |
| Jump to the gate, house or cloister | Select a map marker |
| Switch language | `L` or EN / IT |
| Toggle labels / clean view / reset camera | `A` / `F` / `R` |

## How it’s built

The guide runs on static HTML, CSS, JavaScript and the collection’s local Three.js bundle. No build or map service is needed. `js/form.js` defines the stops and a common frame in metres, with east along X, up along Y and south along Z. `data/city.js` and `data/map.js` place the 3D streets and north-up plan in that same frame.

`js/streets.js` turns the survey data into terrain, streets, façades and trees. `js/landmarks.js` builds the gate, house and arcade. `js/interior.js` opens a view into the house. `js/i18n.js` pairs the English and Italian tour with evidence and source links at each stop.

### Run locally

From the repository root:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Open the guide in [English](http://127.0.0.1:8000/porta-soprana/) or [Italian](http://127.0.0.1:8000/porta-soprana/?lang=it).

## Sources and interpretation

- **Gate.** [Musei di Genova](https://www.museidigenova.it/it/porta-soprana-0) and [Università di Genova, FOSCA](https://fosca.unige.it/Porta%20Soprana) describe the medieval gate and its restoration. The tower levels come from the municipal survey. The arch opening and masonry details are estimated from photographs. No tower interior is reconstructed.
- **House.** [Musei di Genova](https://www.museidigenova.it/it/casa-di-colombo-0) associates the site with Columbus’s childhood, not a confirmed birthplace. The present building was probably rebuilt after 1684. The survey gives a footprint of 51.9 m². The [museum’s room descriptions](https://www.museidigenova.it/it/interno-casa-di-colombo) inform the cutaway, but the partitions, furnishings, roof and rear elevation are illustrative. The glass wall is a viewing aid.
- **Cloister.** The [museum](https://www.museidigenova.it/it/chiostro-di-santandrea-0) records the move. [FOSCA](https://fosca.unige.it/Chiesa%20di%20S.%20Andrea) describes eleven pairs of columns along each long side and five along each end. Heights, carvings, the well and planting are estimates.
- **Setting.** The [2018 city survey](https://smart.comune.genova.it/notizie/scarica-i-livelli-della-carta-tecnica-comunale-di-genova-del-2018) supplies building outlines, roof planes and paving. LiDAR informs the ground and trees. Roof colours are sampled from the [2021 orthophoto](https://mappe.comune.genova.it/geonetwork/srv/api/records/c_d969:233b1e19-acbb-4ac1-88dd-d8f053e0c6cd) where available. Surrounding façades, window spacing and colours are approximations based on daylight photographs, not measured elevations or historical pigments.

See the [research dossier](RESEARCH.md) for individual measurements, reference views and open questions.

### Rebuilding the data (optional)

The prepared data ships with the guide. To refresh it, use Python with NumPy, SciPy, Shapely 2, Pillow and pyproj. The first command downloads the municipal datasets and OpenStreetMap names to a cache outside the repository. The next two regenerate the local JavaScript files.

```bash
python porta-soprana/tools/fetch_city.py
python porta-soprana/tools/bake_city.py
python porta-soprana/tools/bake_map.py
```

## Credits

- **Concept, research and production:** [FranGenoa](https://github.com/FranGenoa).
- **Reference photography:** Timothy A. Gonsalves ([gate](https://commons.wikimedia.org/wiki/File:Porta_Soprana_Exterior_Genoa_Italy_Sep23_A7C_06579.jpg)) and Ettorre (gregorio) ([house](https://commons.wikimedia.org/wiki/File:Casa_di_Colombo_Genova_foto_2.jpg)), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The preview is a render of the guide. No reference photographs are distributed.

## License

Code and original text are released under the [MIT License](../LICENSE).

### Third-party components

- **Three.js:** © 2010–2021 Three.js Authors, MIT License.
- **Survey, terrain and roof colours:** © Comune di Genova, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) under the [municipal terms](https://www.comune.genova.it/note-legali). CTC 2018, LiDAR DTM and DSM sheets 3830 and 3820, and Ortofoto 2021 were clipped and sampled for this guide. See [data credits](RESEARCH.md#rights).
- **Map names and reference points:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/).

### Trademarks and disclaimer

This independent educational project is not affiliated with or endorsed by the Comune di Genova, Musei di Genova or the University of Genoa. The model is not a measured restoration plan or a guide to public access.
