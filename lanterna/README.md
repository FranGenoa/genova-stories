# La Lanterna di Genova in 3D

> **Inspiration.** Like *[Ascensore Montegalletto in 3D](../montegalletto/)*, this interactive 3D guide draws inspiration from Anthropic’s **[San Francisco Cable Cars in 3D](https://claude.ai/artifact/EK419Htg3LQpG5iAgeusoR)** Claude artifact—pairing an editorial story panel with explorable, live 3D engineering scenes to bring Genoa’s nine-century maritime sentinel to life.

**A bilingual (English / Italiano) interactive guide to Genoa’s *Lanterna*. The Museo della Lanterna puts the 77 m tower on a 40 m rock, with its summit 117 m above the sea. IALA named it Heritage Lighthouse of the Year in 2024.**

▶ **Experience it live (once published):** https://frangenoa.github.io/genova-stories/lanterna/

<p align="center">
  <img src="media/preview.png" alt="La Lanterna di Genova 3D interactive guide preview" width="100%">
</p>

---

## The 14-stop tour

The guide unfolds in two acts—**How It Works** (architecture, stairs, Fresnel optics, and signal timing) and **History** (12th century to today). Open **Sources for this stop** / **Fonti della tappa** below each panel’s figures for the museum record and supporting references.

### Act I — How It Works

| # | Stop | What you explore |
|---|---|---|
| 1 | **Overview** | The present-day tower, crowned Genoese arms, two galleries, glazed lantern and red-and-white painted cupola above the fortifications of Capo di Faro |
| 2 | **Two tiers** | Close-up of the tapered masonry and corbelled galleries (*mensole*). **Exterior / Cutaway / Lightning rod** shows the iron ties of 1771 and the conductor installed in 1778 |
| 3 | **365 steps** | Cutaway internal stairwell tracing all **365 stone steps**—with an interactive toggle between the **172 public visitor steps** to the 360° panoramic terrace (~76 m a.s.l.) and the **193 restricted Marina Militare steps** alongside the 1956 stairwell hoist |
| 4 | **The lantern** | Inside the Ø 4 m circular `L4` lantern room and rotating `OR 700` four-panel Fresnel optic (model speed `1.5 RPM`), with a live **Main 1,000 W (25 NM) / Reserve 100 W LABI (18 NM) / Pre-1970 falling-weight drive** selector |
| 5 | **Fresnel optics** | A ray diagram comparing **Bare lamp / Dioptric rings / Full catadioptric Fresnel** for one panel (`350 mm` focal distance) |
| 6 | **The signal** | Offshore maritime twilight view of Genoa’s Diga Foranea and approaching ships reading Marina Militare signal `#1569` (**`Fl(2) W 20s`**), with **Real-time 1× / Inspect 4× / Reserve 18 NM** modes and a live 20-second pulse visualizer |
| 7 | **Harbor reach** | The museum’s description of light reaching up to **57 km**, the roughly 800 m **Passeggiata della Lanterna**, and a map comparing the Navy’s nominal ranges of 25 NM and 18 NM |

### Act II — History

| # | Era | Story |
|---|---|---|
| 8 | **c. 1128** | The traditional founding date of the medieval watchtower, lit by bonfires of dried heather (*brugo*) and broom (*brusca*) funded by port taxes (*pro igne facendo in capite fari*) |
| 9 | **1326–1449** | First olive-oil glass lantern (1326), the crimson Cross of Saint George painted on the facade (1340), and **Antonio Colombo**—uncle of Christopher Columbus—serving as keeper in 1449 |
| 10 | **1507–1543** | The **Fortezza della Briglia**, the destruction of the medieval tower in 1514 (*mezza torre*), and the **1543 Renaissance rebuild** funded by the Banco di San Giorgio |
| 11 | **1684–1778** | The shattered glazing of 1684, iron ties of 1771, marble prayers on all four faces above the terrace, and the 1778 lightning conductor |
| 12 | **1840–1936** | The 1840 rotating Fresnel system (in service January 1841), acetylene (1898), pressurised petroleum (1905), transfer of the lighthouse service to the **Regia Marina** (1 July 1911), and electrification (1936) |
| 13 | **1920s–1956** | Changes to San Benigno and the Sampierdarena quays, the 90° rotation of the **Porta Nuova** façade in 1935, and the 1956 refit. The coastline changed, not the lighthouse’s location |
| 14 | **Today** | Electric drive (1970), promenade (2001), **Museo della Lanterna** (2004), and the **2024 IALA Heritage Lighthouse of the Year** award |

## Controls

| Action | Keyboard | Mouse / touch |
|---|---|---|
| Next stop | `→` | Click **Next →** or timeline dot |
| Previous stop | `←` | Click **←** or timeline dot |
| Pause / resume animation | `Space` | Click **Pause** |
| Reset camera / map view | `R` | Click **Reset view** |
| Switch English / Italiano | `L` | Click **EN / IT** |
| Show / hide callouts | `A` | Click **Labels** |
| Hide / restore the guide | `F` / `Esc` | Click the corner expand / collapse icon |
| Orbit & zoom 3D scenes | — | Drag to rotate · Scroll / pinch to zoom |
| Inspect a different height | `Shift` + drag | Drag vertically with two fingers |
| Explore the map | `R` to reset | Drag to pan · Scroll / pinch to zoom · **25 NM range** for regional view |

## How it’s built

- **Zero build step & no API tokens:** Pure static HTML and modular vanilla JavaScript, ready for both **GitHub Pages** and **Microsoft Fabric Apps**.
- **3D engine:** [Three.js](https://threejs.org/) (r128), bundled locally in `../shared/`.
- **Procedural 3D scenes & textures:** Five scene modules share a modeling kit. `coast.js` generates the skyline, port equipment and animated water. The day and offshore scenes share the tower geometry. Both cutaways use the same 365-step path. The harbor simulation synchronizes the beam, ship and timing strip with the two 0.25 s flashes per 20 s cycle.
- **Harbor map:** Only the [OpenStreetMap](https://www.openstreetmap.org/) basemap requires a network connection. The route, historical outlines and distance arcs still render against a schematic shoreline if tiles fail. The regional arcs are sampled at 25 and 18 nautical miles from the tower on a spherical Earth, then projected onto the map.
- **Bilingual live UI:** Complete English and Italian copy, 3D callout labels, controls, and live meters with instant state-preserving switching.

### Run locally

```bash
git clone https://github.com/FranGenoa/genova-stories.git
cd genova-stories
python -m http.server 8000
# open http://localhost:8000/lanterna/
```

## Historical & technical sources

The present-day model is a photo-informed reconstruction, not a survey. The skyline, historical buildings, stair geometry and port layout are illustrative. The lantern mechanism is enlarged for clarity. The ray count describes the diagram, not measured optical efficiency. Nominal ranges are not visibility guarantees; the map is not for navigation.

**Source priority:** Use the Museo della Lanterna’s dedicated records first for the monument, its history and the visitor experience. Use the Navy register for operational specifications, and label simulation values as such.

- [Museo della Lanterna — monument and access](https://www.museidigenova.it/it/complesso-monumentale-della-lanterna) ([English](https://www.museidigenova.it/en/museum-lighthouse-la-lanterna)): **77 m** tower, **40 m** rock, **117 m** summit, **172** public steps and light reaching **up to 57 km**. The [short history](https://www.museidigenova.it/it/storia-della-lanterna-di-genova) and Navy register give **76 m** for the tower. The model follows the museum’s main visitor record and does not assume why the figures differ.
- Museum records: [early tower and lighting chronology](https://www.museidigenova.it/it/faro-di-genova-dal-1128), [prayer plaques and iron ties](https://www.museidigenova.it/it/le-targhe-marmo-con-le-preghiere-di-fine-700-contro-i-fulmini), [clockwork and optics](https://www.museidigenova.it/it/le-sale-dei-fari-e-dei-fanali), [Porta Nuova](https://www.museidigenova.it/it/la-porta-nuova-della-lanterna), [promenade](https://www.museidigenova.it/it/la-passeggiata-della-lanterna).
- [Amici della Lanterna — dimensions](https://www.lanternadigenova.com/) and [history](https://www.lanternadigenova.com/storia/): **36 + 33.95 + 7.05 = 77 m** and **365** steps in total. The 193 upper steps are the difference, not a second public route.
- [Marina Militare — Genova Faro 1569](https://www.marina.difesa.it/cosa-facciamo/per-la-difesa-sicurezza/fari/Pagine/1569.aspx): light height **117 m**, L4 glazing **3.48 m**, OR 700 focal distance **350 mm**, AL **1,000 W** and LABI **100 W**. The mapped **25 NM** (46.3 km) and **18 NM** (33.3 km) are [nominal ranges](https://www.iala.int/wiki/dictionary/index.php/Nominal_Range) at 10 NM meteorological visibility, not conversions of the museum’s 57 km figure.
- [Marina Militare — service history](https://www.marina.difesa.it/cosa-facciamo/per-la-difesa-sicurezza/fari/storia/Pagine/default.aspx): the transfer ordered in 1910 took effect in 1911. [Comune di Genova](https://smart.comune.genova.it/comunicati-stampa-articoli/lighthouses-routes-networks-and-connections-alla-lanterna) documents the museum’s 2004 installation and the 2024 IALA award.
- [Supplementary technical account](https://it.wikipedia.org/wiki/Lanterna_di_Genova): panel arrangement, flash subdivisions and later equipment changes. With four panels alternating at 45° and 135°, the model reproduces two 20 s cycles per revolution (40 s, or 1.5 rpm). Flash starts are 5 s and 15 s apart; the dark intervals are 4.75 s and 14.75 s.

Corrections are welcome—please open an issue with a source.

## Credits

- **Inspiration:** [San Francisco Cable Cars in 3D](https://claude.ai/artifact/EK419Htg3LQpG5iAgeusoR)
- **Concept, history and production:** [FranGenoa](https://github.com/FranGenoa)

## License

Code and original text are released under the [MIT License](../LICENSE).

### Third-party components

- **Three.js:** © 2010–2021 Three.js Authors, MIT License
- **Map tiles:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL

### Trademarks and disclaimer

This is an independent, non-commercial educational project. It is not affiliated with or endorsed by Marina Militare Italiana, Comune di Genova, Musei di Genova, Fondazione Labò, or IALA. All names, heraldry, and official light-list references are used strictly for historical and educational illustration.
