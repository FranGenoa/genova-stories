# Nazario Sauro (S 518) — research dossier

Stage 1 of the multi-agent story pipeline: research → **go/no-go** → data → build → review → publish.
Compiled 21 December 2026 from three parallel research agents (exterior, interior, history/rights) and one
independent fact-check pass. Nothing here is committed or published.

Confidence: **H** high, **M** medium, **L** low. "Not found" means not found in public sources, not that it does not exist.

## Verdict

**Conditional go.** The story is well documented in outline, and the overall dimensions, mooring, visitor route and
compartment sequence are sourced. **But a measured interior cannot yet be built from public sources.** No public scaled
general arrangement for the first-series boat was found. Galata's numbered cutaway fixes the *order* of spaces, not their
size.

To meet the "representative of the truth" bar, one of these has to happen before the build stage:

| Route | What it unlocks | Effort | Outcome |
|---|---|---|---|
| **A. Ask for plans** | Galata/Mu.MA, Studio Bajano, ETT (pre-show interactive section built from Sauro technical drawings) or Fondazione Fincantieri | Emails, wait for replies | Measured interior if granted |
| **B. Visit and measure** | Photo + tape survey on the public route (hatch sizes, corridor width, bunk tiers, room lengths by paced frames) | One visit, about 20 min aboard, plus photogrammetry of exterior from the quay | Measured visitor route, labelled as surveyed |
| **C. Proceed on public data** | Hull from length/beam, rooms in sourced order, proportions from licensed photos | None | Must be labelled "reconstruction by proportion", which is below the Rolli bar |

Recommendation: start **A and B in parallel**, and let the data agents build the exterior and surroundings now.
Those are already well sourced: length and beam (H), position and axis (M), and a public side profile that can be scaled
to the known length for the sail (M).

Reviewer pass: the Bajano and OpenStreetMap claims were confirmed. The Galata legend wording, the ETT model scope and
the drawing type were corrected below.

## Fact register (seed for `story.json`)

| Fact | Value | Conf. | Source |
|---|---|---|---|
| Length overall | 63.85 m (Galata rounds to 63.8 m) | H | [Studio Bajano](https://www.studiobajano.it/portfolio-item/sommergibile-s-518-nazario-sauro-da-unita-da-guerra-a-museo/), [Galata](https://www.galatamuseodelmare.it/museo/nazario-sauro/) |
| Length conflict | 64.36 m is batch III (e.g. *Prini*); do not use | H | [Marina Militare, Prini](https://www.marina.difesa.it/EN/thefleet/submarines/Pagine/prini_en.aspx), [SeaForces](https://seaforces.org/marint/Italian-Navy/Submarine/Sauro-class.htm) |
| Maximum beam | 6.83 m | H | Studio Bajano, SeaForces |
| Draught (design) | 5.3 m — not the museum waterline | M | SeaForces |
| "Altezza" 5.7 m | Moulded depth, **not** sail height | M | Galata, [Navi e Capitani](https://www.naviecapitani.it/gallerie%20navi/navi%20militari%20storiche/schede%20navi/N/Nazario%20Sauro%20%20S518.htm) |
| Hull | Single hull; blunt rounded bow; sonar fairing high on bow; six hydrophone fins on upper sides | M | Navi e Capitani, [it.wikipedia sonar](https://it.wikipedia.org/wiki/Sonar_per_sottomarini_classe_Sauro) |
| Propeller | One, seven-bladed (service configuration) | M | Navi e Capitani, [kit review](https://www.navymodeling.com/Foto2004_Modello_Sauro.html) |
| External side profile | Public drawing with a graduated baseline; units/scale illegible, so scale it to the 63.85 m length to read sail position, height and length | M | [Navi e Capitani drawing](https://www.naviecapitani.it/gallerie%20navi/DISEGNI/disegni/N/Nazario%20Sauro.jpg), [historical profile](https://myownonpmirror.com/ships/italy/it_ss_sauro.html) |
| Sail dimensions | No sourced figure. "12 m vessel height" (keel to sail top?) appears in one article that has other dimensional errors | L | [Shipping Italy](https://www.shippingitaly.it/2022/07/15/reintrato-in-darsena-a-genova-il-sommergibile-nazario-sauro/) |
| Planes and stern control layout | Not found | — | Needs photos from the quay or photogrammetry |
| Later batches | Batch III pressure hull +0.5 m, batch IV +2.5 m with changed central rooms; their plans are **not** S 518 | H | Studio Bajano |
| Mooring | Afloat, in front of Galata, Calata De Mari / Darsena | H | [Musei di Genova](https://www.museidigenova.it/en/sommergibile-nazario-sauro) |
| Position | ≈ 44.41354 N, 8.92387 E; long axis 123.0°/303.0° (checked). Mapped outline is 59.0 m, 4.85 m short, so use OSM for position and heading only, not size; bow direction still to confirm | M | [OSM way 41677804](https://www.openstreetmap.org/way/41677804) |
| Watertight compartments | Two, each containing several rooms | M | [ReteGenova/Galata](https://www.retegenova.it/come-fatto-il-sottomarino-nazario-sauro-il-battello/) |
| Batteries | 296 cells, two groups of 148; location not found | H | Studio Bajano |
| Diesels | Three diesel generators | H | Studio Bajano |
| Torpedo tubes | Six × 533 mm, bow | H | Studio Bajano |
| Periscopes | Pilkington; search periscope still aboard; attack periscope optics moved to pre-show and replaced aboard by a steel tube | H | Studio Bajano |
| Lighting | Original fittings; white and reddish light switching restored | H | Studio Bajano |
| Crew | Conflict: 49 (Galata), 45 incl. 7 officers (Bajano), 6 + 43 (Navi e Capitani) | H (conflict) | as listed — present as "about 45–49" |
| Visitor route | Enter **aft**, exit **forward**; ≈ 20 min aboard | H | [Galata service charter, p. 11](https://www.galatamuseodelmare.it/wp-content/uploads/2025/04/IT_PDF-Carta_dei_servizi_Galata.pdf#page=11) |
| Visitor openings | Museum cuts: forward replaces torpedo-loading hatch; aft straddles electrical-panel / propulsion-motor bulkhead; both with stairs | H | Studio Bajano |
| Accessibility | Not wheelchair accessible; no children under 4; narrow hatches | H | [Musei di Genova](https://www.museidigenova.it/it/galata-museo-del-mare) |

## Interior: sequence of spaces

From Galata's numbered cutaway ([charter, p. 10](https://www.galatamuseodelmare.it/wp-content/uploads/2025/04/IT_PDF-Carta_dei_servizi_Galata.pdf#page=10)),
bow → stern, with the exact legend wording checked by the reviewer. The drawing is an **oblique 3D cutaway with no scale**,
so it fixes order (**M**), not adjacency or size.

| # | Legend (exact) | Notes |
|---|---|---|
| 12 | Camera di lancio | Torpedo room: six tubes; bunks among the torpedoes ([photo](https://commons.wikimedia.org/wiki/File:Sommerg.Nazario_Sauro_GE_Galata.jpg)); forward visitor exit |
| 11 | Alloggi equipaggio | Crew berths |
| 10 | Locale ascolto sonar | Sonar room |
| 9 | Portello stagno | Watertight hatch; possibly the boundary between the two compartments, to confirm |
| 8 | Alloggio Ufficiali | Officers |
| 7 | Alloggio Comandante | Commander ([photo](https://commons.wikimedia.org/wiki/File:Sommergibile_Nazario_Sauro_Galata-GE.jpg)) |
| 6 | Quadrato ufficiali | Wardroom |
| 5 | Camera di manovra | Control room: steering, SACTIS console, fire control, search periscope |
| 4 | Alloggio Sottufficiali | NCOs |
| 3 | Motori termici | Three diesel generators |
| 2 | Scuola dei sommergibilisti | Museum's submariner-school exhibit, not an original space |
| 1 | Motore Elettrico di Propulsione | Aft visitor entry next to electrical panels |
| 13, 14 | Mensa, Cucina | Mess, galley; position unresolved |

The build should mark the route the visitor actually walks, and show closed-off spaces as seen through openings,
not walked.

## Narrative (eight stops, all sourced)

1. **The Darsena** — a Cold War submarine afloat in front of Galata.
2. **The name** — Nazario Sauro (1880–1916), born in Capodistria/Koper, executed by Austria-Hungary; later made an Italian
   national symbol and appropriated by Fascism ([Treccani](https://www.treccani.it/enciclopedia/nazario-sauro_%28Dizionario-Biografico%29/)).
   Neutral tone; memory differs in Italy, Slovenia and Croatia.
3. **Boarding aft** — down the museum stairs by the propulsion motor.
4. **Engines** — three diesel generators and 296 battery cells.
5. **Control room** — helm, consoles, the search periscope; a present-day view of Genoa through it, labelled illustrative.
6. **Officers and commander** — wardroom and the commander's cabin.
7. **Torpedo room** — six tubes, bunks among the weapons; the museum's launch sounds are a reconstruction.
8. **The voyage to Genoa** — built at Monfalcone (launched 9 Oct 1976), in service 1980–2002, towed from La Spezia in
   September 2009, opened 29 May 2010, dry-docked and repainted at La Spezia in June–July 2022.

Not supported, so not to be stated as fact: smells, a specific diving procedure, named missions or exercises.

## Rights

- Usable references (check each file page before use): Commons CC BY-SA photos —
  [exterior 2010](https://commons.wikimedia.org/wiki/File:Nazario_Sauro_(S_518).jpg),
  [exterior 2026, CC0](https://commons.wikimedia.org/wiki/File:Nazario_Sauro_(S_518)_2026.jpg),
  [with Galata](https://commons.wikimedia.org/wiki/File:Genova-Sottomarino_Nazario_Sauro_(10).JPG),
  [torpedo tubes](https://commons.wikimedia.org/wiki/File:Camere_lancio_siluri_Nazario_Sauro_S518.jpg),
  [helm](https://commons.wikimedia.org/wiki/File:Timone_sommergibile_Nazario_Sauro_(S518).jpg),
  [sonar area](https://commons.wikimedia.org/wiki/File:Sommerg._Nazario_Sauro_Galata_GE.jpg),
  [commander's cabin](https://commons.wikimedia.org/wiki/File:Sommergibile_Nazario_Sauro_Galata-GE.jpg).
  Used as modelling references only; nothing traced, nothing embedded without attribution.
- Museum and Comune site images and the charter cutaway: **not reusable without permission** ([terms](https://www.museidigenova.it/it/note-legali-e-privacy)).
  Use them to read facts, not as assets.
- "Sauro Experience" is the Comune's event name; do not use it as the story title.

## Data already in the repository

- `bigo/tools/fetch_city.py` OSM box (44.393–44.426 N, 8.896–8.950 E) already contains the Darsena and Galata, so the
  surroundings can be re-baked around the submarine.
- `rolli/tools/fetch_street.py` downloads the city-wide municipal CTC survey (`02_IMMOBILI_ANTROPIZZAZIONI`) and 2021
  orthophoto WMS; the bounds can be re-centred on Calata De Mari for Galata and the quay.

## Requests to send (route A)

1. **Galata / Mu.MA** — first-series general arrangement and sections; permission for photo-based modelling; current
   closed areas.
2. **Studio Bajano** — conversion drawings (visitor openings, stairs, closed areas).
3. **ETT** — licence for the pre-show model or its source technical drawings.
4. **Fondazione Fincantieri / Betasom archive** — Sauro first-series plans.
