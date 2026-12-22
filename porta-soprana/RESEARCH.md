# Porta Soprana and Casa di Colombo — research dossier

> Story id `porta-soprana` · researched 22 December 2026 · lead + 3 researchers + fact-check

## Verdict

**Conditional go.** A present-day guide to Porta Soprana and Casa di Colombo is supportable from official museum descriptions, the Comune technical survey and the 2021 orthophoto. The public evidence establishes the mid-12th-century medieval gate, the 1882–1935 restoration context and the documented 1455 Colombo-family house location. It does not establish a Roman gate, an exact medieval house form, the clear dimensions of the arch, or a recorded Columbus birthplace. The model should present the restored 21st-century site, with only clearly labelled proportions and reconstructed details.

| Route | What it needs | Result |
|---|---|---|
| A. Request plans | Museum/Comune measured plans, elevations, sections and 2001 archaeology report | Potentially measured gate opening, house levels and tower details |
| B. Site survey | Authorised photogrammetry and on-site colour measurements | Verifiable roof, façade, step and colour information |
| C. Public data only | CTC vector data, orthophoto and OSM | Buildable present-day exterior; interiors and hidden masonry estimated or omitted |

## User decision (verbatim)

"make sure that the city looks as real as possible with the true colours etc"

This is interpreted as a photo-grounded present-day model: use the municipal survey and orthophoto for frame and footprints, compare several daylight images for material palettes, and label uncertain proportions and historical reconstructions. It does not require claiming unknown “true historical” colours.

## Corrected fact register

| Key | Fact | Value | Evidence | Source | Notes / conflicts |
|---|---|---|---|---|---|
| gate_period | Gate and circuit | Begun in 1155; finished about 1160–1161 | Sourced | Musei di Genova; University of Genoa FOSCA; ICCD search index | Mid-12th century is the safe wording. |
| gate_inscriptions | Inscriptions | Two original inscriptions dated 1155 | Sourced | [Musei — Lapidi del 1155](https://www.museidigenova.it/it/lapidi-del-1155) | On the inner sides of the passage. |
| gate_arch | Pointed exterior arch / round interior arch | Surviving/restored assembly with reused unequal columns | Sourced | [FOSCA — Porta Soprana](https://fosca.unige.it/Porta%20Soprana) | Do not model both faces as identical. |
| gate_towers | Towers | Round outside, square toward the city | Sourced / Measured | FOSCA; CTC tower polygons | Plan dimensions remain approximate. |
| gate_opening | Clear opening | Unknown | Gap | — | Do not use the 5 m × 9.5 m low-authority claim. |
| restoration | Conservation work | D'Andrade 1882–1914; Grosso in the 1930s; work continued to 1935 | Sourced | Musei gate and tower pages; FOSCA | Battlements were rebuilt. |
| battlements | Crenellation | Reconstructed | Sourced | FOSCA | Do not depict as untouched medieval fabric. |
| tower_access | Public access | Not generally open | Sourced | Musei di Genova | Dated special events do not establish routine access. |
| tower_level_n | North tower top | 59.194 m | Measured | Comune CTC `UN_VOL fid=1003` | CTC top elevation, not a conservation-grade crest survey. |
| tower_level_s | South tower top | 59.226 m | Measured | Comune CTC `UN_VOL fid=956` | Tower tops are level. |
| tower_base_n | North tower base | 27.894 m | Measured | CTC top minus `UN_VOL_AV` | See datum caveat. |
| tower_base_s | South tower base | 29.568 m | Measured | CTC top minus `UN_VOL_AV` | See datum caveat. |
| house_family | Colombo family dwelling | About 1455–1470; earlier recognised purchase in 1455 | Sourced | Musei di Genova; Treccani Domenico Colombo biography | “Aged four to nine” must not be paired with the whole 1455–1470 range. |
| house_birthplace | Birthplace claim | Not established | Sourced interpretation | Musei di Genova; Treccani | Use “childhood home associated with Columbus”. |
| house_fabric | Present house | Probably late-17th/18th-century reconstruction after 1684 | Sourced, qualified | Musei di Genova; Belgrano 1887 | Damage, rebuilding and later storey changes remain uncertain. |
| house_levels | Present levels | Two floors | Sourced | Musei di Genova | The 20th-century cut-down is not dated precisely. |
| house_rooms | Interpretation of two rooms on each floor | Shop and rear room below, two small rooms above | Sourced interpretation | Musei di Genova | Partitions, dimensions and upstairs uses are conjectural; the counter and table represent museum staging. |
| approach_width | Pedestrian route | Approx. 6.49, 4.81, 4.37 and 3.97 m in succession | Measured | Comune CTC `AC_PED fid=2677` | Widths across the mapped surface, not a clearance survey. |
| house_footprint | CTC footprint | 51.9 m²; approximate 10.9 × 4.8 m | Measured | Comune CTC `EDIFIC fid=20038`, `UN_VOL fid=1019` | Prefer CTC to OSM pending a site check. |
| house_height | CTC volume | Base 24.764 m; top 33.569 m | Measured | Comune CTC | 8.805 m volumetric height, not surveyed ridge height. |
| house_position | Horizontal relationship | CTC rectangle centre 51.64 m east and 6.49 m north of the gate node | Measured | Comune CTC `UN_VOL fid=1019`, OSM node 187068136 | The node is not the arch centre. Use the same CTC footprint as the map, rather than the nearby OSM outline. |
| frame | Local frame | Grid-north origin at OSM gate node; X east, Z south | Measured / modelling choice | Comune CTC EPSG:7791 and OSM | Stable modelling frame, not a surveyed arch axis. |
| cloister | Moved cloister | Rebuilt at the present location after dismantling | Sourced | Musei di Genova | Church demolition 1900–1906; re-erection approximately 1920s. |
| cloister_order | Surviving lower arcade | 11 pairs of columns along each long side, 5 along each end, slightly pointed arches | Sourced | [UniGe FOSCA — Chiesa di S. Andrea](https://fosca.unige.it/Chiesa%20di%20S.%20Andrea) | The record distinguishes five shafts from six capital units per corner. Individual reliefs are not reproduced. |
| cloister_plan | Garden arcade footprint | Approx. 13.4 × 7.3 m; base 26.301 m | Measured | CTC `UN_VOL fid=1063` | CTC volume height 6.125 m is not a measured section. The southeast photo suggests about 4 m to the broken top. Plinth, well, mouldings and planting are estimates. |
| painted_shrine | Gateway shrine | 2015 copy of a Madonna by Giovanni Grifo (1869–1935); original in tower entrance room | Sourced | FOSCA | Include as a present-day feature, not medieval fabric. |
| house_plaque | Façade inscription | Latin plaque, “NVLLA DOMVS TITVLO DIGNIOR…” | Photo / sourced | Comune museum photo and FOSCA | Add as an observed present-day detail. |
| orthophoto | Orthophoto | 2021 mosaiced ortho, 0.06 m | Sourced / CC BY 4.0 | Comune CTC | Use for alignment, not as a dimension authority. |

## Photo-grounded colour

Colours below are **Measured from reference photography**, not calibrated historic pigments. Use them as broad present-day material cues and compare multiple daylight views before freezing.

| Surface | Provisional median | Evidence |
|---|---|---|
| Lit south tower masonry | `#c5b194` | Museum/Commons reference crop |
| Lit north tower masonry | `#d6c6ac` | Museum/Commons reference crop |
| House mixed masonry | `#9f9081` | Museum façade reference |
| House reddish brick | `#905e39` | Museum façade reference |
| Dark closed doors | `#151315` | Museum façade reference |

No historic surface colour is established. The present façade includes pale grey/tan rubble, reddish brick courses, dark joinery and a light plaque.

The [southeast view of Sant’Andrea](https://commons.wikimedia.org/wiki/File:Chiostro_Sant_Andrea_SE_Genoa_Sep23_A7C_06583.jpg) and [oblique courtyard view](https://commons.wikimedia.org/wiki/File:Casa_Colombo_Panorama.jpg) show a roofless rectangle, pale paired shafts, darker stone above, grass and a well towards the southeast end. Crops of the southeast view at 1150 px wide give shaded shaft `#a9a9a8`, upper stone `#756f60` and sunlit stucco behind `#e4d8c6`. Model colours allow for lighting; these are not calibrated reflectances.

The [view from Piazza Dante](https://commons.wikimedia.org/wiki/File:Genova_Piazza_Dante_03.jpg), [garden frontage](https://commons.wikimedia.org/wiki/File:Chiostro_di_Sant%27Andrea_and_Porta_Soprana,_from_Piazza_Dante,_Genoa,_Italy.jpg) and [curved brick frontage](https://commons.wikimedia.org/wiki/File:Genova_Piazza_Dante_07.jpg) guide the adjacent elevations in `js/streets.js`. The bank has pale shutters, cornices and rusticated lower courses; the old town has green shutters and varying ochre, cream and red façades. Bay spacing, secondary streets and unseen sides are representative, not building-by-building surveys. Roof facets on the site plan use the baked 2021 orthophoto tints where available. All photographs are reference only; textures and architectural details are generated locally.

The transparent east elevation of Casa di Colombo at stops 5–7 is a visual aid only. The masonry returns in the exterior views. The garden terrain is locally tied to the house datum so that the coarse terrain grid does not cover the ground floor.

## Spaces and parts

Ordered for the 3D route:

1. Eastern approach, modern paving and narrower pedestrian route.
2. Casa di Colombo, outside the medieval circuit:
   - ground-floor entrance and two closed dark doors;
   - ground-floor right room historically interpreted as a shop;
   - rear room and museum's proposed hearth/water/latrine features;
   - two conjectural upper rooms;
   - Latin façade plaque.
3. Moved Chiostro di Sant'Andrea.
4. Porta Soprana:
   - passage and two 1155 inscriptions;
   - round outer towers and square city-facing towers;
   - pointed exterior arch and round inner arch;
   - present-day shrine and original Madonna inside the entrance room;
   - restored battlements and 1882–1935 masonry interventions.

Do not model a public tower route. Do not assign definite medieval dates to the house hearth, beams or wall traces.

## Narrative (8 stops)

| # | Act | Stop | Camera / place | Key facts (keys) |
|---|---|---|---|---|
| 1 | I — Approach | Eastern approach | Street-level, grid south of gate | `frame`, `gate_period`, `orthophoto` |
| 2 | I — Walls | Mid-12th-century circuit | Exterior gate overview | `gate_period`, `gate_towers`, `battlements` |
| 3 | I — Gateway | 1155 inscriptions | Arch/city face | `gate_inscriptions`, `gate_arch` |
| 4 | I — Restoration | Past and present masonry | Tower close-up | `restoration`, `battlements`, `tower_level_n`, `tower_level_s` |
| 5 | II — House | Colombo family house | House façade | `house_family`, `house_birthplace`, `house_fabric` |
| 6 | II — Shop | Family livelihood | Ground-floor shop interpretation | `house_levels`, `house_plaque` |
| 7 | II — Memory | 1887 purchase and commemoration | Façade/interpretive stop | `house_fabric`, `house_levels` |
| 8 | III — Cloister | Relocated cloister | Present cloister setting | `cloister`, `restoration` |

## Rights

| Asset | Licence | Use | Credit line |
|---|---|---|---|
| Comune CTC 2018, LiDAR DTM and DSM | CC BY 4.0 | Clipped building, paving and roof geometry; sampled terrain and tree heights | © Comune di Genova, adapted; see [survey catalogue](https://mappe.comune.genova.it/geonetwork/srv/api/records/c_d969:fcdefdd4-1728-4429-a54b-f9f596f30773) |
| Comune 2021 orthophoto | CC BY 4.0 | Alignment and sampled roof colours | © Comune di Genova, [Ortofoto 2021](https://mappe.comune.genova.it/geonetwork/srv/api/records/c_d969:233b1e19-acbb-4ac1-88dd-d8f053e0c6cd), adapted |
| OpenStreetMap | ODbL | Names and reference points | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) |
| Porta Soprana Commons exterior — Gonsalves | CC BY-SA 4.0 | Reference/optional embed | Timothy A. Gonsalves, source and licence links, changes noted |
| Casa di Colombo Commons — Ettorre | CC BY-SA 4.0 | Reference/optional embed | Ettorre (gregorio), source and licence links, changes noted |
| Mongolo1984 Porta Soprana image | CC BY-SA 3.0 | Reference/optional embed | Mongolo1984, source and licence links |
| Mimidi Casa di Colombo/Porta Soprana image | CC BY-SA 3.0 | Reference/optional embed | Mimidi, source and licence links |
| Musei di Genova and Visit Genoa photos | Not publicly reusable; terms reserve public/commercial use | Evidence only | No embedding or textures without written permission |

The [CTC vector download page](https://smart.comune.genova.it/notizie/scarica-i-livelli-della-carta-tecnica-comunale-di-genova-del-2018) links to the [Comune’s terms](https://www.comune.genova.it/note-legali): municipal data is released under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) unless otherwise specified. No separate exception is listed there for the building or transport layers. This attribution does not extend to third-party images or logos. The preview is rendered from the model; no reference photos are bundled.

## Gaps

- Clear arch width and height are unknown.
- House roof, rear elevation and exact room plan are unknown.
- Exact medieval/restored stone boundaries are unknown.
- Public tower access and stairs cannot be promised.
- Historical interior furnishings are staged museum interpretation, not proof of original Columbus possessions.
- True pigment and original 12th-/15th-century surfaces are unknown.

The model will omit speculative tower interiors and rear-house geometry, or mark them as estimated with a visible caveat.

## Build plan

| File | Owner | Port | Depends on |
|---|---|---|---|
| `js/form.js` | lead | — | RESEARCH.md |
| `data/city.js`, `data/map.js`, `tools/*`, `js/streets.js` | builder: site | 8731 | form.js |
| `js/landmarks.js` | builder: exterior | 8732 | form.js |
| `js/interior.js` | builder: interior | 8733 | form.js |
| `js/i18n.js` | builder: copy | — | RESEARCH.md |
| shell (`index.html`, `style.css`, `js/main.js`, `js/scene.js`, `js/illustration.js`) | lead | 8000 | all |
