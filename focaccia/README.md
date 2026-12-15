# Fugassa — Genova prima delle otto in 3D

> **Inspiration.** [La Lanterna di Genova](../lanterna/) and [Ascensore Montegalletto](../montegalletto/) pair a story panel with a 3D scene you can explore. Here, the scene is a Genoese bakery, and the two fingertip marks you make in the dough stay with your slice until breakfast.

**A bilingual (English / Italiano) interactive guide to Genoese focaccia, or *fugassa*.** Walk across Piazza del Carmine, order breakfast at Focacceria Genovese, then go back to the start of the baker’s morning.

▶ **Experience it live:** [Genoa before eight](https://frangenoa.github.io/genova-stories/focaccia/) · [Genova prima delle otto](https://frangenoa.github.io/genova-stories/focaccia/?lang=it)

<p align="center">
  <img src="media/preview.png" alt="Walking across Piazza del Carmine towards Focacceria Genovese" width="100%">
</p>

---

## The 9-stop tour

Open **Sources for this stop** / **Fonti della tappa** in each panel for the local history, recipes and Genoese vocabulary behind the scene.

### Act I — In the bakery · In forno

| # | Stop | What you explore |
|---|---|---|
| 1 | **The square · La piazza** | Walk past the café tables and the ginger cat to the green sign. The barista greets you with a *Buongiorno!* Choose *focaccia e caffè* or *focaccia e cappuccino*. |
| 2 | **The wait · L’attesa** | Compare the air pockets before and after the dough rises. Tap the dough to see the six ingredients and quantities. |
| 3 | **The tray · La teglia** | Press outwards from the middle to spread the dough to the sides and corners of the tray. |
| 4 | **Fingertips · I polpastrelli** | Make the dimples, or *fossette*, one patch at a time. Leave one corner smooth for comparison. |
| 5 | **Olive oil · L’olio** | Pick up the bottle and pour, then pick up the bowl and sprinkle the salt. Compare the oil in the dimples with the thin film on the smooth corner. |
| 6 | **The oven · La cottura** | Watch the baker lift the tray away. An accelerated clock counts 20 minutes at 220 °C. Compare the golden focaccia with the dough before baking. |

### Act II — At the counter · Al banco

| # | Stop | What you explore |
|---|---|---|
| 7 | **A slerfa · Una slerfa** | Collect your portion on paper, spot the onion focaccia and discover what sets Focaccia di Recco col formaggio PGI apart. |
| 8 | **The crumb · La mollica** | Pull the slice apart. Switch between **Top** and **Inside** to compare the fingertip marks with the air pockets in the crumb. |
| 9 | **Breakfast · Colazione** | Find your espresso or cappuccino beside the slice. **Start again** returns you to the square and clears the order and all baking progress. |

## Controls

| Action | Keyboard | Mouse / touch |
|---|---|---|
| Walk in the square | `WASD` or arrow keys | Tap the paving to walk, drag to look around or tap the storefront for a guided walk |
| Find the bakery | Activate **Walk to the focacceria** with `Enter` | Follow the compass or use **Walk to the focacceria** |
| Navigate after ordering | `←` / `→` or `1`–`9` | Use the arrows or select a numbered stop |
| Spread or dimple the dough | Activate **Press once** with `Enter` or `Space` | Tap the dough, undo a press or finish the stage |
| Season the focaccia | Activate each numbered action | Tap the bottle, dough, bowl and dough in that order |
| Break the slice | Activate **Break it open** | Pull the handle or select **Break it open** |
| Orbit and zoom at the worktable | — | Drag to rotate · Scroll or pinch to zoom |
| Pause / resume animation | `Space` outside controls | Select **Pause** / **Play** |
| Reset view | `R` | Select **Reset view** or **Back to the square** at the bar |
| Switch English / Italiano | `L` | Select **EN / IT** |
| Show / hide labels | `A` outside walking mode | Select **Labels** |
| Hide / restore the guide | `F` / `Esc` | Select the corner expand / collapse icon |
| Restart at breakfast | `→` | Select **Start again** |

**Progress.** The first press opens the ingredients. Repeating a spot works the nearest unfinished patch. **Start over** clears just the current shaping or seasoning stage. At breakfast, **Start again** keeps only your language, labels and motion preferences.

**Direct links.** A link such as [Fingertips](https://frangenoa.github.io/genova-stories/focaccia/#press) starts in the square so you can order first. The oven and later stops unlock only after you apply the salt. A link to [The crumb](https://frangenoa.github.io/genova-stories/focaccia/#break) therefore pauses at the oil stop before continuing.

## How it’s built

- **Static site:** HTML and vanilla JavaScript with [Three.js](https://threejs.org/) r128 bundled in `../shared/`. No build, API tokens or remote assets are required.
- **Piazza del Carmine:** The north-up compass follows the walker’s position and facing direction independently of the camera. Select **Genova** to locate Carmine relative to the Old Port, then **Carmine** to return. Both maps work offline.
- **Procedural focaccia:** The tray and slice share a surface model, so your two central dimples survive baking and cutting. Skipping the press uses a sample pair. The nine patches per shaping stage are an interaction aid, not a prescribed baking technique.
- **Accessibility:** English and Italian share the same progress. Reduced motion starts paused, with a direct route to the bar and a still comparison at the oven. An illustrated version preserves the nine stops and four seasoning actions without WebGL.

### Run locally

```bash
git clone https://github.com/FranGenoa/genova-stories.git
cd genova-stories
python -m http.server 8000 --bind 127.0.0.1
```

Open [the guide in English](http://127.0.0.1:8000/focaccia/) or [start in Italian](http://127.0.0.1:8000/focaccia/?lang=it).

## Sources and interpretation

The square is an original, approximate reconstruction. The pedestrian outline, relative positions of the market, church, bakery and uphill lanes are based on [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) ([piazza](https://www.openstreetmap.org/way/167254751), [market](https://www.openstreetmap.org/way/23515010), [church](https://www.openstreetmap.org/way/107716421), [bakery block](https://www.openstreetmap.org/way/232941464)). Map data is available under the ODbL. [Foto Vagabonde’s neighbourhood photographs](https://www.fotovagabonde.it/quartiere-del-carmine-genova/) and the [Comune di Genova’s market restoration account](https://www2.comune.genova.it/content/il-restauro-del-mercato-del-carmine) inform the architecture. Dimensions, shopfronts, furnishings and the walkable boundary are adapted for the story, not a survey or a current business directory. Focacceria Genovese and its interior are fictional. No external maps or photographs are loaded.

- [DEIZE: focaccia](https://conseggio-ligure.org/it/dizionario/deize/focaccia) and [porzione di focaccia](https://conseggio-ligure.org/it/dizionario/deize/porzione_di_focaccia) supply the modern Genoese spelling *fugassa* and the informal *slerfa de fugassa*, a generous piece rather than a fixed measure.
- [Visit Genoa](https://www.visitgenoa.it/it/focaccia-genovese) supplies the main sequence: hand spreading, fingertip impressions, oil, coarse salt, a final rest and baking. [La Mia Liguria](https://lamialiguria.it/2023/06/focaccia-genovese/) describes a different order. [Marinetta](https://marinettadal1946.com/) and [Emanuela Demarchi’s account](https://www.genovatoday.it/cibo/video-storia-ricetta-marinetta-focaccia.html) inform the bakery comparison. [Panificio Mario](https://www.panificiomario.it/) documents the onion version and breakfast pairing.
- [Ratto, *La cuciniera genovese*, eighth edition, Genoa, 1893, pp. 118–119](https://archive.org/details/ratto-la-cuciniera-genovese/page/118/mode/2up): recipe 183 describes making hollows with two fingers; recipe 184 refers back to that gesture. The date identifies the edition, not the invention of focaccia.
- [Consorzio di Recco](https://focacciadirecco.it/la-focaccia-di-recco-col-formaggio/il-metodo) and [EU registration](https://eur-lex.europa.eu/legal-content/IT/TXT/HTML/?uri=CELEX:32015R0039) inform the optional counter note.

The story uses the batch quantities and the upper end of the **18–20 minutes at 220 °C** range from [La Mia Liguria](https://lamialiguria.it/2023/06/focaccia-genovese/). The order of the gestures follows Visit Genoa. Bakers vary both the method and the timing; the scenes illustrate the craft rather than reproduce a single bakery’s recipe.

Corrections are welcome—please open an issue with a source.

## Credits

- **Concept, research and production:** [FranGenoa](https://github.com/FranGenoa)
- **Story format:** [Ascensore Montegalletto](../montegalletto/) and [La Lanterna di Genova](../lanterna/) from the [Genova Stories collection](../).

## License

Code and original text are released under the [MIT License](../LICENSE).

### Third-party components

- **Three.js:** © 2010–2021 Three.js Authors, MIT License.
- **Map data:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The guide draws its own schematics rather than fetching map tiles.
- **Genoa CFC crest:** The flag uses the paths from the [collection’s SVG](../assets/genoa-crest.svg), bundled locally for offline rendering. The crest is not covered by the project’s MIT license.

### Trademarks and disclaimer

This independent educational project is not affiliated with or endorsed by Genoa CFC, the public bodies, bakeries or consortia mentioned in the guide. Names and marks belong to their respective owners.
