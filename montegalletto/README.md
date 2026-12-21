# Ascensore Montegalletto in 3D

> **Inspiration.** This interactive 3D guide was inspired by Anthropic’s **[San Francisco Cable Cars in 3D](https://claude.ai/artifact/EK419Htg3LQpG5iAgeusoR)** Claude artifact, which showed how an editorial panel paired with live, explorable 3D mechanics can make complex urban engineering effortless to understand. *Ascensore Montegalletto in 3D* applies that storytelling format to Genoa’s one-of-a-kind vertical-transit hybrid.

**A bilingual (English / Italiano), interactive 3D guide to Genoa’s *Ascensore Castello d’Albertis–Montegalletto*—the world’s only public transport system that runs horizontally like a funicular and climbs vertically like an elevator without passengers ever changing cabins.**

▶ **Experience it live (once published):** https://frangenoa.github.io/genova-stories/montegalletto/

<p align="center">
  <img src="media/preview.png" alt="Ascensore Castello d'Albertis–Montegalletto 3D interactive guide preview" width="100%">
</p>

---

## The 14-stop tour

The guide unfolds in two acts—**How It Works** (mechanics) and **History** (1886–today)—each backed by live 3D scenes, hands-on interactive controls, or an OpenStreetMap view of Genoa’s vertical transit network:

### Act I — How It Works

| # | Stop | What you explore |
|---|---|---|
| 1 | **Overview** | Full cutaway of Monte Galletto: Via Balbi portal (22.41 m), 236 m horizontal rock bore, *locale camerone* cavern (25.27 m), and 69.33 m vertical shaft up to Corso Dogali (94.60 m) |
| 2 | **The bore** | Inside the 850 mm gauge tunnel, overhead 15 mm closed-loop haulage cable, sheaves, and compact wheeled cabin |
| 3 | **The grip** | Cutaway close-up of the hydraulic detachable roof grip (*morsa*) with an interactive **Detach / Switch zone (1.5 m/s) / Clamp (4.5 m/s)** control and live speed meters |
| 4 | **The fork** | Inside the *locale camerone* where the single tunnel splits into Line 1 (236.05 m) and Line 2 (233.88 m) feeding twin vertical lift shafts |
| 5 | **Tyre handoff** | Track-level motorised rubber tyres (0.25–0.3 m/s) rolling the motorless cabin onto the lift platform rails—with step-by-step phase controls |
| 6 | **Straight up** | 69.33 m vertical lift shaft, wheel locks, masonry-separated service stair, upper traction hoist, emergency battery blackout mode, and clickable **3D Corso Dogali *galletto* sign** |
| 7 | **The ballet** | Synchronized twin-cabin relay (Orange Cabin 1 & Blue Cabin 2, 417 pax/h) with a toggle comparing the 2020–21 single-cabin shuttle |
| 8 | **Genoa’s web** | Live OpenStreetMap view of Genoa’s vertical network: Montegalletto, Funicolare Sant’Anna, Funicolare Zecca–Righi, Ascensore Castelletto Levante, and the Principe–Granarolo rack railway |

### Act II — History

| # | Era | Story |
|---|---|---|
| 9 | **1886–1909** | Captain Enrico Alberto d’Albertis builds Castello d’Albertis while Genoa pioneers public funiculars and cliffside lifts |
| 10 | **1929** | The original Montegalletto opens: riders walk ~300 m underground on foot to reach two vertical lifts |
| 11 | **1963–1976** | Mid-century overhaul (1963) and AMT municipal takeover (1976) as Genoa’s hillside transit network consolidates |
| 12 | **1995** | Closed in February 1995 after reaching its 30-year statutory lifespan—AMT refuses to force riders back down an empty 300 m pedestrian tunnel |
| 13 | **2004** | Engineer Michele Montanari’s *traslatore-sollevatore* concept, built by Poma Italia & Maspero Elevatori, inaugurates on **15 December 2004** |
| 14 | **Today** | Both orange and blue cabins back in service beneath the Corso Dogali wrought-iron *galletto* sign (with direct button to open the 3D sign inspector) |

## Controls

| Action | Keyboard | Mouse / touch |
|---|---|---|
| Next stop | `→` | Click **Next →** or timeline dot |
| Previous stop | `←` | Click **←** or timeline dot |
| Pause / resume animation | `Space` | Click **Pause** |
| Reset camera / map view | `R` | Click **Reset view** |
| Switch English / Italiano | `L` | Click **EN / IT** |
| Show or hide 3D callouts | — | Toggle **Labels** / **Etichette**. The city map keeps its own labels. |
| Orbit & zoom 3D scenes | — | Drag to rotate · Scroll / pinch to zoom |
| Inspect *Galletto* sign in 3D | `Esc` to close | Click the 3D sign at Corso Dogali, its callout chip, or the **3D** button on Stops 6 & 14 |

The cutaways compress distances and travel times to show the full journey. The meters describe the real system, not the playback speed. At the tyre handoff, the automatic cycle follows both cabins on the return trip; select a numbered phase to replay just that part.

In **Overview** and **The ballet**, look for the Genoa CFC banner hanging from the upper-right window of the peach-coloured building halfway up the hill. It’s a nod to [Il Sauro](../sauro/), not a historical detail.

## How it’s built

- **Zero build step & no API tokens:** Pure static HTML and modular vanilla JavaScript, ready for both **GitHub Pages** and **Microsoft Fabric Apps**.
- **3D engine:** [Three.js](https://threejs.org/) (r128) and `GLTFLoader.js`, bundled locally in `../shared/`.
- **Blender 3D asset:** The iconic Corso Dogali cantilevered wrought-iron *galletto* sign (`assets/galletto_sign.glb`) was sculpted in Blender with embedded textures, loaded via `GLTFLoader` with an automatic procedural fallback for offline `file://` viewing.
- **City map:** Keyless flat [OpenStreetMap](https://www.openstreetmap.org/) tiles overlaid with exact OSM transit geometries for all five Genoa vertical lines.
- **Bilingual live UI:** Complete English and Italian copy, 3D callout labels, controls, and modal inspector with instant state-preserving switching.

### Run locally

```bash
git clone https://github.com/FranGenoa/genova-stories.git
cd genova-stories
python -m http.server 8000
# open http://localhost:8000/montegalletto/
```

## Historical sources

Every technical figure, date, and tariff was verified against:

- [AMT Genova — Omnibus Mese (2004 technical launch PDF)](https://www.metrogenova.com/pdf/retiemezzi/impiantispeciali/montegalletto.pdf)
- [Metrogenova — Montegalletto & Poma Italia data plate](https://www.metrogenova.com/montegalletto.asp)
- [Funivie.org — December 2004 technical photo report](https://www.funivie.org/pagine/speciali/200x/ful/ful_montegalletto/index.htm)
- [Maspero Elevatori — Montegalletto technical profile](https://maspero.com/prodotti/quartiere-montegalletto-genova/)
- [AMT Genova — Tariff FAQ (effective 17 November 2025)](https://www.amt.genova.it/amt/faq/faq-nuove-tariffe-amt-in-vigore-dal-17-novembre/)
- [Musei di Genova — Castello d’Albertis history](https://www.museidigenova.it/it/il-castello-1)
- [Wikipedia IT — Ascensore Castello d’Albertis–Montegalletto](https://it.wikipedia.org/wiki/Ascensore_Castello_d%27Albertis-Montegalletto)

Corrections are welcome—please open an issue with a source.

## Credits

- **Inspiration:** [San Francisco Cable Cars in 3D](https://claude.ai/artifact/EK419Htg3LQpG5iAgeusoR)
- **Concept, history and production:** [FranGenoa](https://github.com/FranGenoa)
- **Sign reference:** [Andrzej Otrębski’s 2012 photograph of the Dogali sign](https://commons.wikimedia.org/wiki/File:Genova_winda_znak.jpg) ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)). The rooster profile was redrawn for the Blender model and its Three.js fallback; the photograph is not embedded.

## License

Code and original text are released under the [MIT License](../LICENSE).

### Third-party components

- **Three.js & GLTFLoader:** © 2010–2021 Three.js Authors, MIT License
- **Map tiles & transit route geometry:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL

### Trademarks and disclaimer

This is an independent, non-commercial educational project. It is not affiliated with or endorsed by AMT Genova S.p.A., Poma Italia, Maspero Elevatori, or Musei di Genova. All names, logos, and signage depicted are trademarks of their respective owners and are used strictly for historical and educational illustration.
