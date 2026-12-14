# Genova Stories

**A growing collection of self-contained, interactive 3D web stories exploring Genoa’s engineering marvels, vertical transit, and history.**

▶ **Browse the collection (once published on GitHub Pages):** https://frangenoa.github.io/genova-stories/

---

## Stories

| Story | Focus | Languages | Details |
|---|---|---|---|
| **[Ascensore Montegalletto](montegalletto/)** | How the world’s only horizontal-funicular-to-vertical-elevator hybrid connects Via Balbi to Corso Dogali & Castello d’Albertis | EN / IT | [Story README](montegalletto/README.md) |
| **[La Lanterna di Genova](lanterna/)** | Explore the 365-step stairwell, rotating `OR 700` Fresnel optics and `Fl(2) W 20s` signal of the Mediterranean’s tallest lighthouse, from the medieval watchtower to today | EN / IT | [Story README](lanterna/README.md) |
| **[Genoa 1893](https://github.com/FranGenoa/genoa-1893)** *(companion repo)* | Interactive 3D short film on the founding of Genoa Cricket and Football Club (1893–1898) | EN | [Live experience](https://frangenoa.github.io/genoa-1893/) |

---

## Repository structure

```text
genova-stories/
├── index.html          # Bilingual (EN/IT) landing hub
├── shared/             # Shared bundled Three.js r128 + GLTFLoader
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
