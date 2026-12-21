'use strict';

// Story text in English and Italian. Sauro is created by form.js, which loads first.
(function (S) {
  const commons = 'https://commons.wikimedia.org/wiki/File:';
  S.references = {
    galata: ['https://www.galatamuseodelmare.it/museo/nazario-sauro/', 'Galata Museo del Mare · Nazario Sauro S 518'],
    charter: ['https://www.galatamuseodelmare.it/wp-content/uploads/2025/04/IT_PDF-Carta_dei_servizi_Galata.pdf#page=10',
      'Galata Museo del Mare · Service charter: cutaway and visit (2025), pp. 10–11',
      'Galata Museo del Mare · Carta dei servizi: spaccato e modalità di visita (2025), pp. 10–11'],
    battello: ['https://www.retegenova.it/come-fatto-il-sottomarino-nazario-sauro-il-battello/',
      'Galata Museo del Mare (via ReteGenova) · How the Nazario Sauro is built (2017)',
      'Galata Museo del Mare (via ReteGenova) · Com’è fatto il sottomarino Nazario Sauro (2017)'],
    oam: ['https://www.museidigenova.it/it/sommergibile-nazario-sauro', 'Musei di Genova · Open Air Museum and the S 518 Nazario Sauro',
      'Musei di Genova · Open Air Museum e sommergibile S 518 Nazario Sauro', 'https://www.museidigenova.it/en/sommergibile-nazario-sauro'],
    navy: ['https://www.marina.difesa.it/noi-siamo-la-marina/notizie/Pagine/0526_sauro.aspx',
      'Marina Militare · The Nazario Sauro opens to the public (2010)',
      'Marina Militare · I portelli del sommergibile Nazario Sauro aprono al pubblico (2010)'],
    notiziario: ['https://www.marina.difesa.it/media-cultura/editoria/notiziario/Documents/2020/maggio/36.pdf',
      'Marina Militare · Notiziario della Marina, May 2020, p. 36', 'Marina Militare · Notiziario della Marina, maggio 2020, p. 36'],
    bajano: ['https://www.studiobajano.it/portfolio-item/sommergibile-s-518-nazario-sauro-da-unita-da-guerra-a-museo/',
      'Studio Bajano · S 518 Nazario Sauro, from warship to museum', 'Studio Bajano · Sommergibile S 518 Nazario Sauro, da unità da guerra a museo'],
    treccani: ['https://www.treccani.it/enciclopedia/nazario-sauro_%28Dizionario-Biografico%29/',
      'Treccani · M. Baioni, “Sauro, Nazario”, Dizionario Biografico degli Italiani'],
    refit: ['https://www.shippingitaly.it/2022/07/15/reintrato-in-darsena-a-genova-il-sommergibile-nazario-sauro/',
      'Shipping Italy · The Nazario Sauro returns to the Darsena (2022)', 'Shipping Italy · Rientrato in Darsena il sommergibile Nazario Sauro (2022)'],
    navi: ['https://www.naviecapitani.it/gallerie%20navi/navi%20militari%20storiche/schede%20navi/N/Nazario%20Sauro%20%20S518.htm',
      'Navi e Capitani · Nazario Sauro S 518, data sheet', 'Navi e Capitani · Nazario Sauro S 518, scheda'],
    profile: ['https://www.naviecapitani.it/gallerie%20navi/DISEGNI/disegni/N/Nazario%20Sauro.jpg',
      'Navi e Capitani · side profile drawing', 'Navi e Capitani · profilo laterale'],
    seaforces: ['https://seaforces.org/marint/Italian-Navy/Submarine/Sauro-class.htm', 'SeaForces · Sauro class', 'SeaForces · classe Sauro'],
    sonar: ['https://it.wikipedia.org/wiki/Sonar_per_sottomarini_classe_Sauro', 'Wikipedia (it) · Sauro-class submarine sonar',
      'Wikipedia · Sonar per sottomarini classe Sauro'],
    exterior: [commons + 'Nazario_Sauro_(S_518)_2026.jpg', 'Wikimedia Commons · S 518 at the quay, 2026 (CC0)',
      'Wikimedia Commons · S 518 in banchina, 2026 (CC0)'],
    quay: [commons + 'Genova-Sottomarino_Nazario_Sauro_(10).JPG', 'Wikimedia Commons · S 518 and the Galata (photo)',
      'Wikimedia Commons · S 518 e il Galata (foto)'],
    helm: [commons + 'Timone_sommergibile_Nazario_Sauro_(S518).jpg', 'Wikimedia Commons · the helm (photo)', 'Wikimedia Commons · la timoneria (foto)'],
    cabin: [commons + 'Sommergibile_Nazario_Sauro_Galata-GE.jpg', 'Wikimedia Commons · the commander’s cabin (photo)',
      'Wikimedia Commons · l’alloggio del comandante (foto)'],
    sonarPhoto: [commons + 'Sommerg._Nazario_Sauro_Galata_GE.jpg', 'Wikimedia Commons · the sonar area (photo)',
      'Wikimedia Commons · la zona sonar (foto)'],
    tubes: [commons + 'Camere_lancio_siluri_Nazario_Sauro_S518.jpg', 'Wikimedia Commons · the torpedo tubes (photo)',
      'Wikimedia Commons · i tubi lanciasiluri (foto)'],
    bunks: [commons + 'Sommerg.Nazario_Sauro_GE_Galata.jpg', 'Wikimedia Commons · bunks in the torpedo room (photo)',
      'Wikimedia Commons · cuccette in camera di lancio (foto)'],
    mooring: ['https://www.openstreetmap.org/way/41677804', 'OpenStreetMap · S 518 mooring (way 41677804)',
      'OpenStreetMap · ormeggio di S 518 (way 41677804)'],
    ortho: ['https://mappe.comune.genova.it/geonetwork/srv/api/records/c_d969:233b1e19-acbb-4ac1-88dd-d8f053e0c6cd',
      'Comune di Genova · 2021 orthophoto (CC BY 4.0)', 'Comune di Genova · Ortofoto 2021 (CC BY 4.0)'],
    survey: ['https://smart.comune.genova.it/notizie/i-volumi-attraverso-la-carta-tecnica-comunale',
      'Comune di Genova · 2018 building survey (CTC, CC BY 4.0)', 'Comune di Genova · Carta Tecnica Comunale 2018 (CC BY 4.0)'],
    osm: ['https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors (ODbL) · buildings, coast, roads',
      '© contributori di OpenStreetMap (ODbL) · edifici, costa, strade']
  };
  // Museum sources first, then the Marina Militare, then the rest.
  S.sources = [
    ['charter', 'oam', 'galata', 'navy', 'bajano', 'mooring', 'ortho', 'survey', 'osm', 'quay'],
    ['galata', 'charter', 'navy', 'bajano', 'navi', 'profile', 'seaforces', 'sonar', 'refit', 'exterior', 'mooring'],
    ['charter', 'battello', 'bajano'],
    ['battello', 'charter', 'bajano'],
    ['battello', 'galata', 'charter', 'bajano', 'helm'],
    ['charter', 'battello', 'bajano', 'navi', 'cabin', 'sonarPhoto'],
    ['charter', 'battello', 'bajano', 'tubes', 'bunks'],
    ['galata', 'oam', 'navy', 'notiziario', 'bajano', 'treccani', 'refit']
  ];

  S.en = {
    acts: ['In the Darsena', 'Aboard, stern to bow', 'Name and voyage'],
    stops: [
      {
        title: 'The Darsena',
        story: 'Walk along Calata De Mari, past the Galata Museo del Mare, to the long dark hull lying low in the water. The Nazario Sauro has been moored here in the Darsena since 2009. Visitors board at the stern and leave by the bow.',
        choices: ['Galata', 'The Darsena', 'The boat at the quay'],
        info: ['The Galata Museo del Mare faces Calata De Mari. Before boarding, its pre-show introduces life aboard, with a mock-up as wide and as high as the Sauro and the outline of a narrow hatch.',
          'The Open Air Museum takes in the water in front of the Galata, between the Aquarium and the Stazione Marittima. Two historic port cranes stand on the opposite quay.',
          'Two gangways link the quay to the hull: in at the stern, out at the bow. They lift like drawbridges, so the boat is cut off from the quay when the museum is closed.'],
        note: 'A short walk, a look at the hull, then the route aboard from stern to bow. Tap the paving or use WASD or the arrow keys; drag to look around.',
        evidence: 'Galata’s service charter gives the route: in at the stern, out at the bow, about 20 minutes aboard. The mooring position and heading come from OpenStreetMap and the city’s 2021 orthophoto; the quay, buildings and paving are simplified. The gangways are described by Roberto Bajano, the architect of the conversion.'
      },
      {
        title: 'S 518',
        story: 'The first of the Sauro class: a diesel-electric submarine built at Monfalcone for the Italian Navy and in service from 1980 to 2002. Afloat, most of the 63.85 m hull is hidden. Above the water you see the casing, the sail and the shelters over the museum’s two openings.',
        choices: ['Afloat', 'Below the waterline', 'Cutaway'],
        info: ['Above the water: the narrow casing and the sail, with planes on its sides and the periscopes and snorkel housed in its top. Since the 2022 refit the upper hull has been painted a camouflage blue.',
          'Under the matt black: a single hull with a blunt, rounded bow, the sonar fairing high on the bow, six hydrophone fins along the upper sides and one bronze, seven-bladed propeller. We found no source for the layout of the stern rudders and planes, so the model draws them schematically.',
          'Inside the pressure hull, two watertight compartments hold the rooms in the order of the museum’s numbered cutaway, from the propulsion motor (1) to the torpedo room (12), with the mess and galley as 13 and 14. No sizes are published, so room lengths are a reconstruction by proportion.'],
        note: 'Drag to orbit; scroll or pinch to zoom. Only the order of the rooms is sourced, not their size.',
        evidence: 'Length (63.85 m) and beam (6.83 m) come from Studio Bajano’s data sheet; the Galata rounds the length to 63.8 m, and 64.36 m belongs to the later, longer boats. The Galata’s 5.7 m “height” is the hull depth, not the sail. The sail and masts are scaled from photographs and a public side profile. Hull form, sonar and hydrophones follow Navi e Capitani and photographs; the stern control surfaces are schematic. The Galata cutaway has no scale.'
      },
      {
        title: 'Boarding aft',
        story: 'Down the museum’s stair into the after compartment. The opening was cut right across the bulkhead between the electrical panel room and the propulsion motor room. Visitors wear a protective helmet aboard.',
        choices: ['Down the stairs', 'Electrical panels', 'Propulsion motor'],
        info: ['The aft opening and its stair are not original. The museum cut two openings in the hull, one aft and one forward of the sail, so that visitors could use ordinary stairs. A shelter on the casing covers each of them.',
          'This is the heart of a diesel-electric boat: the diesels charge the battery, and the battery drives the motor. During the conversion the panels were fitted with LEDs, lit as if the equipment were still running.',
          'Aft of the bulkhead is no. 1 on the museum’s legend: the Marelli electric propulsion motor, rated at up to 2.4 MW. It could drive the boat at 20 knots submerged. In the model it is seen from the doorway.'],
        note: 'Drag to look around; use Next to move forward. No. 2 on the museum’s legend, “Scuola dei sommergibilisti”, is the museum’s submariner-school exhibit, not an original room.',
        evidence: 'Studio Bajano describes the two visitor openings and stairs, the LEDs and the motor rating. Galata’s charter gives the route and the helmet, and notes that the visit is not open to children under four or to disabled or visually impaired visitors. Which spaces are open is not published room by room; the model shows the motor room from the doorway, and the panels are simplified.'
      },
      {
        title: 'Diesels and batteries',
        story: 'Forward of the panels are the three diesel generators. They never turned the propeller directly. On the surface they charged the battery and fed the motor; submerged, the diesels were stopped and the boat ran on 296 battery cells alone.',
        choices: ['Diesel generators', 'Batteries', 'Mess and galley'],
        info: ['Three GMT diesels with Marelli generators, about 2.6 MW together, stand on flexible mounts that reduce the noise carried into the hull. At periscope depth the snorkel drew in air so they could run and recharge the battery. The Galata notes that the room could reach 50 °C.',
          'The 296 cells were split into two half-batteries of 148, with a capacity of 1,145 Ah. We found no source for where they sat, so the model places them under the deck as an assumption.',
          'The museum’s legend numbers the mess (13) and the galley (14) but does not show where they are. The model puts them between the petty officers’ quarters and the engine room; that position is a guess.'],
        note: 'The three diesels are sourced. The positions of the battery, the mess and the galley are assumptions.',
        evidence: 'Studio Bajano gives three GMT diesel generators with Marelli dynamos (2.6 MW), and 296 cells in two groups of 148 at 1,145 Ah. The Galata’s description (via ReteGenova) explains the snorkel, the flexible mounts and the heat. The sources we consulted do not locate the battery, the mess or the galley.'
      },
      {
        title: 'Control room',
        story: 'Under the sail is the Camera di manovra, where every operation was ordered. The helmsman could not see out; everything reached him through instruments. Only the periscope looked outside, and only from just below the surface.',
        choices: ['Helm', 'Search periscope', 'Red light'],
        info: ['Depth, speed, the angle of the planes and the state of the ballast tanks all reached the helm. Nearby, the SACTIS console showed course, speed, coastlines and contacts on two radar-like screens, and the fire-control station guided the torpedoes.',
          'The Pilkington search periscope is still aboard, fixed so visitors can look through it. The attack periscope’s optics went to the museum’s pre-show; in their place is a plain stainless-steel tube, shown lowered, which also draws air out of the boat. The view in this model is illustrative.',
          'The museum restored the original light fittings and the switch from white to reddish light, which marked the change from day to night aboard. Try both.'],
        note: 'Switch the light, or tap the periscope for an illustrative view of the Darsena.',
        evidence: 'Studio Bajano describes the periscopes, the replacement tube and the lighting. The Galata’s description (via ReteGenova) covers the helm, SACTIS and fire control. Consoles and room proportions are modelled from photographs, not drawings. The periscope view is illustrative, not a recording.'
      },
      {
        title: 'Officers and commander',
        story: 'Forward of the control room are the officers’ spaces: the wardroom, the commander’s cabin and the officers’ quarters. Sources give a crew of 45 to 49, six or seven of them officers, all living in a hull less than 7 m wide.',
        choices: ['Wardroom', 'Commander', 'Sonar and hatch'],
        info: ['The wardroom (no. 6), forward of the control room, was where the officers ate and met. Its furniture is simplified in the model.',
          'The commander had a cabin of his own (no. 7), between the wardroom and the officers’ quarters (no. 8).',
          'Beyond the officers’ quarters, a watertight door (no. 9), probably the boundary between the two compartments, leads to the sonar room (no. 10). There two operators listened, mostly passively, to tell a ship from a fishing boat or a submarine by its sound.'],
        note: 'Spaces off the corridor are shown through their doors.',
        evidence: 'The Galata cutaway gives the order of these rooms; their sizes are reconstructed. Studio Bajano gives 45 crew including 7 officers, the Galata 49, Navi e Capitani 6 officers and 43 ratings. The cabin and sonar area follow photographs on Wikimedia Commons; the Galata’s description (via ReteGenova) covers the sonar room. It is not confirmed that the watertight door is the compartment boundary.'
      },
      {
        title: 'Torpedo room',
        story: 'At the bow are six 533 mm torpedo tubes with white doors. The boat carried twelve wire-guided A-184 torpedoes: six in the tubes and six reloads on racks. The crew’s bunks were fitted among them.',
        choices: ['Tubes', 'Berths', 'Way out'],
        info: ['Six WASS B512 tubes. The electric A-184 was steered from the boat along a thin wire and homed on its own in the final phase. The launch sounds in the museum’s audio guide are a reconstruction.',
          'The crew quarters (no. 11) are further aft. In the torpedo room too, bunks sit among the reload racks: the crew shared their space with the weapons.',
          'Visitors leave by a stair cut where the torpedo-loading hatch used to be, then cross the forward gangway to the quay.'],
        note: 'End of the walk aboard. The last stop covers the name and the voyage to Genoa.',
        evidence: 'Studio Bajano gives the six WASS B512 tubes, the twelve A-184 torpedoes and the forward opening. The Galata’s description (via ReteGenova) gives the six reloads and how the torpedoes were guided. A Commons photograph shows bunks in the torpedo room. The racks and bunks are positioned approximately.'
      },
      {
        title: 'Name and voyage',
        story: 'Launched at Monfalcone on 9 October 1976, S 518 was the first of eight Sauro-class boats. Twenty-two years in service, one last tow along the Ligurian coast, and since 2010 a museum afloat in the Darsena.',
        choices: ['Monfalcone to Genoa', 'Nazario Sauro', 'Museum ship'],
        info: ['Laid down by Italcantieri (now Fincantieri) in 1974, the boat entered service in 1980. Its flag was lowered on 30 April 2002, and it was struck from the Navy list in 2005. On 17 September 2009 a tug towed it from the La Spezia naval arsenal to Genoa; it was handed over to the museum on 26 September.',
          'Nazario Sauro (1880–1916), born in Capodistria (now Koper, Slovenia) under Austria-Hungary, served in the Italian navy in the First World War and after his capture in 1916 was hanged for high treason by the Austro-Hungarian authorities. Italy made him a national symbol, later also used by Fascist propaganda; in Slovenia and Croatia he is remembered differently.',
          'It opened to visitors on 29 May 2010 as the first submarine in Italy to be shown afloat. In June and July 2022 it spent three weeks in dry dock at La Spezia for cleaning, steel repairs and repainting.'],
        note: 'Drag to orbit. Start again from the quay, or go back to any stop.',
        evidence: 'Studio Bajano’s data sheet gives the building and service dates; it gives 12 April 1980 for entry in the Navy list, the Marina Militare 12 February 1980 for delivery. The Marina Militare gives the tow, the handover and the opening. The biography follows the Dizionario Biografico degli Italiani (Treccani). The 2022 refit follows Shipping Italy.'
      }
    ],
    short: ['Darsena', 'S 518', 'Aft entry', 'Engines', 'Control room', 'Officers', 'Torpedo room', 'Name & voyage'],
    stats: [
      [['2010', 'open to visitors in the Darsena'], ['≈ 20 min', 'aboard, stern to bow']],
      [['63.85 m', 'length overall'], ['6.83 m', 'maximum beam']],
      [['2.4 MW', 'electric propulsion motor'], ['20 kn', 'top speed submerged']],
      [['3', 'diesel generators'], ['296', 'battery cells, 2 × 148']],
      [['1', 'periscope still aboard (search)'], ['2', 'lights: white and reddish']],
      [['45–49', 'crew, depending on the source'], ['6–7', 'officers']],
      [['6', 'bow tubes, 533 mm'], ['12', 'torpedoes carried']],
      [['1980–2002', 'in service'], ['2010', 'opened as a museum']]
    ],
    subtitle: 'A 3D guide', home: '← Stories', of: 'of', nextPrefix: 'Next: ',
    walkCta: 'Walk to the gangway', walkFinish: 'Skip to the gangway', height: 'from the stern', rotation: 'periscope bearing',
    mapLabel: 'Calata De Mari · schematic', mapCity: 'City', mapHarbour: 'Harbour', mapOpen: 'Enlarge the quay plan', mapClose: 'Shrink the quay plan',
    canvas: '3D model. Drag to look around; scroll or pinch to zoom.',
    labels: 'Labels', reset: 'Reset view', clean: 'Hide guide', restore: 'Show guide', prev: 'Previous', next: 'Next',
    nav: 'Tour stops', source: 'Sources for this stop', board: 'Go straight aboard', start: 'Go below',
    restart: 'Start again on Calata De Mari', replay: 'Walk through again', top: 'Go to the torpedo room', resume: 'Play', pause: 'Pause',
    demo: 'Show the cutaway', angle: 'Turn the periscope', altitude: 'Position along the hull', still: 'Use the slider for a still view, or choose Play.',
    model: 'Reconstruction by proportion', diagram: 'Illustrated view', walking: 'Calata De Mari', arrived: 'Aft gangway',
    diagramWalk: 'Follow the arrow to the aft gangway or go straight aboard.',
    diagramForces: 'Cutaway: the rooms follow the museum’s order; their sizes are reconstructed.',
    diagramViews: ['Afloat: only the casing and the sail show above the water.', 'Below the waterline: the hull, the sonar fairing and the propeller.'],
    diagramTop: 'Choose a part of the story, or drag to look around.',
    blocked: 'No clear path · tap the deck',
    moveHint: 'Tap the deck or use WASD or the arrow keys. Drag to look around.',
    lightWhite: 'White light', lightRed: 'Red light',
    lightHint: 'Aboard, switching from white to reddish light marked night. The museum restored it with the original fittings.',
    legend: 'Museum legend no.', closed: 'Seen through the door — not on the visit route', illustrative: 'Illustrative view',
    periscope: 'Illustrative view: the Darsena as it might look through the search periscope. Not a live or recorded image.',
    rooms: {
      torpedo: 'Torpedo room', crew: 'Crew quarters', sonar: 'Sonar room', hatch: 'Watertight door',
      officers: 'Officers’ quarters', commander: 'Commander’s cabin', wardroom: 'Wardroom', control: 'Control room',
      ncos: 'Petty officers’ quarters', mess: 'Mess', galley: 'Galley', diesels: 'Diesel engine room',
      school: 'Submariners’ school', motor: 'Electric propulsion motor'
    },
    roomNotes: {
      torpedo: 'Six 533 mm tubes with white doors, reload racks and bunks among them. Visitors leave by the stair at the old torpedo-loading hatch.',
      crew: 'Berths for the crew, aft of the torpedo room.',
      sonar: 'Two operators listened here, mostly passively, to identify ships and submarines by their sound.',
      hatch: 'A watertight door, probably the boundary between the boat’s two watertight compartments.',
      officers: 'Berths for the officers, between the watertight door and the commander’s cabin.',
      commander: 'The commander’s own cabin, between the officers’ quarters and the wardroom.',
      wardroom: 'Where the officers ate and met, forward of the control room.',
      control: 'The helm, the SACTIS console, fire control and the search periscope, under the sail. The light switches between white and reddish.',
      ncos: 'Quarters for the petty officers, aft of the control room.',
      mess: 'The crew’s mess. The museum does not show where it is; its position in the model is an assumption.',
      galley: 'The galley. Its position is not documented; the model places it beside the mess.',
      diesels: 'Three diesel generators on flexible mounts, which charged the battery and fed the motor.',
      school: 'The museum’s submariner-school exhibit, no. 2 on its cutaway, not an original compartment.',
      motor: 'The Marelli electric propulsion motor, up to 2.4 MW, which turned the single seven-bladed propeller. Seen from the doorway.'
    },
    pins: {
      sail: 'Sail', planes: 'Sail planes', masts: 'Periscopes and masts', sonar: 'Sonar fairing', hydrophones: 'Hydrophone fins',
      rudder: 'Rudder (schematic)', propeller: 'Seven-bladed propeller', aftHousing: 'Entrance shelter', forwardHousing: 'Exit shelter',
      waterline: 'Waterline', casing: 'Casing', bow: 'Bow', stern: 'Stern',
      tubes: 'Torpedo tubes', torpedoes: 'Reload torpedoes', berths: 'Bunks', sonarConsole: 'Sonar consoles', hatch: 'Watertight door',
      commanderBunk: 'Commander’s berth', wardroomTable: 'Wardroom table', helm: 'Helm', ballast: 'Ballast controls',
      sactis: 'SACTIS console', periscope: 'Search periscope', attackTube: 'Attack periscope (replacement tube)', ladder: 'Ladder to the sail',
      diesel1: 'Diesel generator 1', diesel2: 'Diesel generator 2', diesel3: 'Diesel generator 3', batteries: 'Battery (position assumed)',
      panels: 'Electrical panels', exhibit: 'Submariners’ school', motor: 'Propulsion motor', shaft: 'Propeller shaft',
      stairAft: 'Visitor stair · in', stairForward: 'Visitor stair · out', stove: 'Galley', messTable: 'Mess table',
      galata: 'Galata Museo del Mare', residence: 'Quartiere Cembalo', lanterna: 'Lanterna', bigo: 'Bigo', oldCity: 'Old city',
      start: 'Start', gangway: 'Aft gangway'
    }
  };

  S.it = {
    acts: ['In Darsena', 'A bordo, da poppa a prua', 'Nome e viaggio'],
    stops: [
      {
        title: 'La Darsena',
        story: 'Percorri Calata De Mari, oltre il Galata Museo del Mare, fino al lungo scafo scuro che affiora appena dall’acqua. Il Nazario Sauro è ormeggiato qui, in Darsena, dal 2009. Si sale a bordo da poppa e si esce da prua.',
        choices: ['Galata', 'La Darsena', 'Il battello in banchina'],
        info: ['Il Galata Museo del Mare si affaccia su Calata De Mari. Prima di salire a bordo, il pre-show racconta la vita su un sommergibile, con una ricostruzione larga e alta quanto il Sauro e la sagoma di uno stretto portello.',
          'L’Open Air Museum occupa lo specchio d’acqua davanti al Galata, tra l’Acquario e la Stazione Marittima. Sulla calata di fronte sono state collocate due gru portuali storiche.',
          'Due passerelle collegano la banchina allo scafo: si entra a poppa e si esce a prua. Si sollevano come ponti levatoi, così a museo chiuso il battello resta isolato dalla terraferma.'],
        note: 'Una breve passeggiata, uno sguardo allo scafo, poi il percorso a bordo da poppa a prua. Tocca il selciato o usa WASD o le frecce; trascina per guardarti intorno.',
        evidence: 'La carta dei servizi del Galata indica il percorso: ingresso a poppa, uscita a prua, circa venti minuti a bordo. Posizione e orientamento dell’ormeggio vengono da OpenStreetMap e dall’ortofoto comunale del 2021; banchina, edifici e pavimentazione sono semplificati. Le passerelle sono descritte dall’architetto Roberto Bajano, autore del progetto di musealizzazione.'
      },
      {
        title: 'S 518',
        story: 'Il capoclasse dei Sauro: un sommergibile a propulsione diesel-elettrica, costruito a Monfalcone per la Marina Militare e in servizio dal 1980 al 2002. In galleggiamento, gran parte dei 63,85 m di scafo resta nascosta. Fuori dall’acqua si vedono la coperta, la vela e le coperture sui due varchi aperti dal museo.',
        choices: ['In galleggiamento', 'Sotto la linea d’acqua', 'Spaccato'],
        info: ['Sopra l’acqua: la coperta stretta e la vela, con i timoni orizzontali ai lati e, in cima, i periscopi e lo snorkel. Dai lavori del 2022 l’opera morta è dipinta di blu mimetico.',
          'Sotto il nero opaco: uno scafo singolo con la prua arrotondata, la cupola del sonar in alto sulla prua, sei pinne degli idrofoni lungo i fianchi e un’elica di bronzo a sette pale. Non abbiamo trovato fonti sulla disposizione dei timoni di poppa, che nel modello sono schematici.',
          'Dentro lo scafo resistente, due compartimenti stagni ospitano i locali nell’ordine dello spaccato numerato del museo: dal motore elettrico di propulsione (1) alla camera di lancio (12), con mensa e cucina come 13 e 14. Le misure non sono pubblicate: le lunghezze dei locali sono ricostruite per proporzione.'],
        note: 'Trascina per girare intorno al battello; usa la rotella o due dita per lo zoom. Solo l’ordine dei locali è documentato, non la loro dimensione.',
        evidence: 'Lunghezza (63,85 m) e larghezza (6,83 m) vengono dalla scheda di Studio Bajano; il Galata arrotonda la lunghezza a 63,8 m, mentre 64,36 m è la misura dei battelli successivi, più lunghi. L’“altezza” di 5,7 m indicata dal Galata è quella dello scafo, non della vela. Vela e alberi sono scalati da fotografie e da un profilo laterale pubblico. Forma dello scafo, sonar e idrofoni seguono Navi e Capitani e le foto; le superfici di governo a poppa sono schematiche. Lo spaccato del Galata non è in scala.'
      },
      {
        title: 'Imbarco a poppa',
        story: 'Scendi la scala del museo nel compartimento di poppa. Il varco è stato aperto proprio a cavallo della paratia tra il locale quadri elettrici e il locale del motore di propulsione. A bordo si indossa un casco protettivo.',
        choices: ['Giù per la scala', 'Quadri elettrici', 'Motore di propulsione'],
        info: ['Il varco di poppa e la sua scala non sono originali. Il museo ha aperto due varchi nello scafo, uno a poppa e uno a prua della vela, per far scendere i visitatori con normali scale. Una copertura sulla coperta li protegge.',
          'Qui batte il cuore di un battello diesel-elettrico: i diesel caricano la batteria e la batteria alimenta il motore. Con la musealizzazione nei quadri sono stati installati dei led, accesi come se gli apparati fossero ancora in funzione.',
          'Oltre la paratia c’è il n. 1 della legenda del museo: il motore elettrico di propulsione Marelli, fino a 2,4 MW. In immersione poteva spingere il battello a 20 nodi. Nel modello lo si vede dalla porta.'],
        note: 'Trascina per guardarti intorno; usa Avanti per proseguire. Il n. 2 della legenda, “Scuola dei sommergibilisti”, è l’allestimento didattico del museo, non un locale originale.',
        evidence: 'Studio Bajano descrive i due varchi con le scale, i led e la potenza del motore. La carta dei servizi del Galata indica il percorso e il casco, e precisa che la visita non è consentita ai bambini sotto i quattro anni, ai disabili e agli ipovedenti. Quali locali siano aperti non è indicato stanza per stanza: il modello mostra il locale motore dalla porta e semplifica i quadri.'
      },
      {
        title: 'Diesel e batterie',
        story: 'A prua dei quadri ci sono i tre gruppi diesel-generatori. Non hanno mai fatto girare l’elica direttamente: in superficie caricavano la batteria e alimentavano il motore; in immersione i diesel si fermavano e il battello andava soltanto con le 296 celle della batteria.',
        choices: ['Diesel-generatori', 'Batterie', 'Mensa e cucina'],
        info: ['Tre diesel GMT con dinamo Marelli, circa 2,6 MW in tutto, poggiano su sospensioni elastiche che riducono il rumore trasmesso allo scafo. A quota periscopica lo snorkel aspirava l’aria per farli funzionare e ricaricare la batteria. Il Galata ricorda che nel locale si potevano raggiungere i 50 °C.',
          'Le 296 celle erano divise in due semibatterie da 148, con una capacità di 1145 Ah. Non abbiamo trovato fonti sulla loro posizione: nel modello stanno sotto il pagliolato, per ipotesi.',
          'La legenda del museo numera la mensa (13) e la cucina (14) ma non mostra dove si trovino. Il modello le colloca tra l’alloggio sottufficiali e i motori termici: è un’ipotesi.'],
        note: 'I tre diesel sono documentati. Le posizioni della batteria, della mensa e della cucina sono ipotesi.',
        evidence: 'Studio Bajano indica tre diesel-generatori GMT con dinamo Marelli (2,6 MW) e 296 accumulatori in due sottobatterie da 148 elementi, da 1145 Ah. La descrizione del Galata (ripresa da ReteGenova) spiega lo snorkel, le sospensioni elastiche e il calore. Le fonti consultate non indicano dove fossero la batteria, la mensa e la cucina.'
      },
      {
        title: 'Camera di manovra',
        story: 'Sotto la vela c’è la camera di manovra, da cui partiva ogni ordine. Il timoniere non vedeva fuori: tutto gli arrivava dagli strumenti. Solo il periscopio guardava all’esterno, e solo da poco sotto la superficie.',
        choices: ['Timoneria', 'Periscopio di scoperta', 'Luce rossa'],
        info: ['Alla timoneria arrivavano profondità, velocità, inclinazione dei timoni e stato delle casse zavorra. Accanto, la consolle SACTIS mostrava su due schermi simili a quelli radar la rotta, la velocità, la costa e i bersagli, e la stazione di direzione del lancio guidava i siluri.',
          'Il periscopio di scoperta Pilkington è ancora a bordo, fissato in modo che i visitatori possano guardarci attraverso. L’ottica del periscopio d’attacco è stata spostata nel pre-show del museo: al suo posto c’è un tubo in acciaio inox, in posizione ammainata, che serve anche ad aspirare l’aria dal battello. La vista nel modello è illustrativa.',
          'Il museo ha recuperato le plafoniere originali e la commutazione dalla luce bianca a quella rosso bruna, che a bordo segnava il passaggio dal giorno alla notte. Prova entrambe.'],
        note: 'Cambia la luce o tocca il periscopio per una vista illustrativa della Darsena.',
        evidence: 'Studio Bajano descrive i periscopi, il tubo sostitutivo e l’illuminazione. La descrizione del Galata (ripresa da ReteGenova) riguarda timoneria, SACTIS e direzione del lancio. Consolle e proporzioni del locale sono ricavate da fotografie, non da disegni. La vista dal periscopio è illustrativa, non una ripresa.'
      },
      {
        title: 'Ufficiali e comandante',
        story: 'A prua della camera di manovra ci sono gli spazi degli ufficiali: il quadrato, l’alloggio del comandante e quello degli ufficiali. Le fonti parlano di un equipaggio di 45-49 uomini, di cui sei o sette ufficiali, in uno scafo largo meno di 7 m.',
        choices: ['Quadrato', 'Comandante', 'Sonar e portello'],
        info: ['Nel quadrato ufficiali (n. 6), a prua della camera di manovra, gli ufficiali mangiavano e si riunivano. Nel modello l’arredo è semplificato.',
          'Il comandante aveva un alloggio tutto suo (n. 7), tra il quadrato e l’alloggio ufficiali (n. 8).',
          'Oltre l’alloggio ufficiali, un portello stagno (n. 9), probabilmente il confine tra i due compartimenti, porta al locale ascolto sonar (n. 10). Lì due operatori ascoltavano, soprattutto in modo passivo, per distinguere dal suono una nave, un peschereccio o un sottomarino.'],
        note: 'I locali ai lati del corridoio si vedono attraverso le porte.',
        evidence: 'Lo spaccato del Galata dà l’ordine dei locali; le dimensioni sono ricostruite. Studio Bajano indica 45 uomini di cui 7 ufficiali, il Galata 49, Navi e Capitani 6 ufficiali e 43 tra sottufficiali e marinai. Alloggio e zona sonar seguono fotografie su Wikimedia Commons; la descrizione del Galata (ripresa da ReteGenova) riguarda il locale sonar. Che il portello stagno separi i due compartimenti non è confermato.'
      },
      {
        title: 'Camera di lancio',
        story: 'A prua ci sono sei tubi lanciasiluri da 533 mm con i portelli bianchi. Il battello imbarcava dodici siluri filoguidati A-184: sei nei tubi e sei di riserva sulle selle. Tra i siluri erano sistemate anche le cuccette.',
        choices: ['Tubi', 'Cuccette', 'Uscita'],
        info: ['Sei tubi WASS B512. L’A-184, a propulsione elettrica, era guidato dal battello attraverso un filo sottilissimo e nell’ultima fase cercava il bersaglio da solo. I suoni dei lanci nell’audioguida del museo sono una ricostruzione.',
          'Gli alloggi equipaggio (n. 11) sono più a poppa. Ma anche in camera di lancio le cuccette stanno tra le selle dei siluri: l’equipaggio divideva lo spazio con le armi.',
          'Si esce da una scala aperta al posto del portello per l’imbarco dei siluri, poi si attraversa la passerella di prua fino alla banchina.'],
        note: 'Fine del percorso a bordo. L’ultima tappa racconta il nome e il viaggio fino a Genova.',
        evidence: 'Studio Bajano indica i sei tubi WASS B512, i dodici siluri A-184 e il varco di prua. La descrizione del Galata (ripresa da ReteGenova) indica i sei siluri di riserva e il sistema di guida. Una fotografia su Commons mostra le cuccette in camera di lancio. Selle e cuccette sono collocate in modo approssimativo.'
      },
      {
        title: 'Nome e viaggio',
        story: 'Varato a Monfalcone il 9 ottobre 1976, l’S 518 fu il primo degli otto sommergibili della classe Sauro. Ventidue anni di servizio, un ultimo viaggio a rimorchio lungo la costa ligure e, dal 2010, un museo galleggiante in Darsena.',
        choices: ['Da Monfalcone a Genova', 'Nazario Sauro', 'Nave museo'],
        info: ['Impostato da Italcantieri (oggi Fincantieri) nel 1974, entrò in servizio nel 1980. La bandiera di combattimento fu ammainata il 30 aprile 2002 e il battello fu radiato nel 2005. Il 17 settembre 2009 un rimorchiatore lo portò dall’Arsenale della Spezia a Genova; il 26 settembre fu consegnato al museo.',
          'Nazario Sauro (1880-1916), nato a Capodistria (oggi Koper, in Slovenia) quando era parte dell’Austria-Ungheria, combatté nella Marina italiana durante la Prima guerra mondiale e, catturato nel 1916, fu impiccato per alto tradimento dalle autorità austro-ungariche. L’Italia ne fece un simbolo nazionale, poi usato anche dalla propaganda fascista; in Slovenia e in Croazia la sua memoria è letta in modo diverso.',
          'Il 29 maggio 2010 aprì al pubblico, primo sommergibile musealizzato in acqua in Italia. Tra giugno e luglio 2022 ha passato tre settimane in bacino all’Arsenale della Spezia per pulizia, sostituzione di lamiere e riverniciatura.'],
        note: 'Trascina per girare intorno al battello. Ricomincia dalla banchina o torna a una tappa.',
        evidence: 'La scheda di Studio Bajano dà le date di costruzione e di servizio; indica il 12 aprile 1980 per l’iscrizione nel Quadro del Naviglio, la Marina Militare il 12 febbraio 1980 per la consegna. La Marina Militare indica il rimorchio, la consegna al museo e l’apertura. La biografia segue il Dizionario Biografico degli Italiani (Treccani); i lavori del 2022 seguono Shipping Italy.'
      }
    ],
    short: ['Darsena', 'S 518', 'Ingresso a poppa', 'Motori', 'Camera di manovra', 'Ufficiali', 'Camera di lancio', 'Nome e viaggio'],
    stats: [
      [['2010', 'aperto ai visitatori in Darsena'], ['≈ 20 min', 'a bordo, da poppa a prua']],
      [['63,85 m', 'lunghezza fuori tutto'], ['6,83 m', 'larghezza massima']],
      [['2,4 MW', 'motore elettrico di propulsione'], ['20 nodi', 'velocità massima in immersione']],
      [['3', 'diesel-generatori'], ['296', 'celle della batteria, 2 × 148']],
      [['1', 'periscopio ancora a bordo (scoperta)'], ['2', 'luci: bianca e rosso bruna']],
      [['45-49', 'uomini di equipaggio, secondo le fonti'], ['6-7', 'ufficiali']],
      [['6', 'tubi a prua, 533 mm'], ['12', 'siluri imbarcati']],
      [['1980-2002', 'in servizio'], ['2010', 'aperto come museo']]
    ],
    subtitle: 'Guida in 3D', home: '← Storie', of: 'di', nextPrefix: 'Avanti: ',
    walkCta: 'Cammina fino alla passerella', walkFinish: 'Salta alla passerella', height: 'da poppa', rotation: 'rilevamento del periscopio',
    mapLabel: 'Calata De Mari · schema', mapCity: 'Città', mapHarbour: 'Porto', mapOpen: 'Ingrandisci la pianta', mapClose: 'Riduci la pianta',
    canvas: 'Modello 3D. Trascina per guardarti intorno; scorri o pizzica per lo zoom.',
    labels: 'Etichette', reset: 'Ripristina vista', clean: 'Nascondi guida', restore: 'Mostra guida', prev: 'Indietro', next: 'Avanti',
    nav: 'Tappe', source: 'Fonti della tappa', board: 'Sali subito a bordo', start: 'Scendi a bordo',
    restart: 'Ricomincia da Calata De Mari', replay: 'Ripeti il percorso', top: 'Vai alla camera di lancio', resume: 'Riprendi', pause: 'Pausa',
    demo: 'Mostra lo spaccato', angle: 'Ruota il periscopio', altitude: 'Posizione lungo lo scafo', still: 'Usa il cursore per una vista fissa o scegli Riprendi.',
    model: 'Ricostruzione per proporzione', diagram: 'Vista illustrata', walking: 'Calata De Mari', arrived: 'Passerella di poppa',
    diagramWalk: 'Segui la freccia fino alla passerella di poppa o sali subito a bordo.',
    diagramForces: 'Spaccato: i locali seguono l’ordine del museo; le dimensioni sono ricostruite.',
    diagramViews: ['In galleggiamento: fuori dall’acqua restano solo la coperta e la vela.', 'Sotto la linea d’acqua: lo scafo, la cupola del sonar e l’elica.'],
    diagramTop: 'Scegli una parte del racconto o trascina per guardarti intorno.',
    blocked: 'Passaggio non libero · tocca il pagliolato',
    moveHint: 'Tocca il pagliolato o usa WASD o le frecce. Trascina per guardarti intorno.',
    lightWhite: 'Luce bianca', lightRed: 'Luce rossa',
    lightHint: 'A bordo, il passaggio dalla luce bianca a quella rosso bruna segnava la notte. Il museo l’ha ripristinato con le plafoniere originali.',
    legend: 'N. legenda del museo', closed: 'Visto dalla porta · fuori dal percorso di visita', illustrative: 'Vista illustrativa',
    periscope: 'Vista illustrativa: la Darsena come potrebbe apparire dal periscopio di scoperta. Non è un’immagine dal vivo né una ripresa.',
    rooms: {
      torpedo: 'Camera di lancio', crew: 'Alloggi equipaggio', sonar: 'Locale ascolto sonar', hatch: 'Portello stagno',
      officers: 'Alloggio Ufficiali', commander: 'Alloggio Comandante', wardroom: 'Quadrato ufficiali', control: 'Camera di manovra',
      ncos: 'Alloggio Sottufficiali', mess: 'Mensa', galley: 'Cucina', diesels: 'Motori termici',
      school: 'Scuola dei sommergibilisti', motor: 'Motore Elettrico di Propulsione'
    },
    roomNotes: {
      torpedo: 'Sei tubi da 533 mm con i portelli bianchi, le selle dei siluri di riserva e le cuccette tra di esse. Si esce dalla scala al posto del portello imbarco siluri.',
      crew: 'Le cuccette dell’equipaggio, a poppa della camera di lancio.',
      sonar: 'Qui due operatori ascoltavano, soprattutto in modo passivo, per riconoscere navi e sottomarini dal suono.',
      hatch: 'Un portello stagno, probabilmente il confine tra i due compartimenti stagni del battello.',
      officers: 'Le cuccette degli ufficiali, tra il portello stagno e l’alloggio del comandante.',
      commander: 'L’alloggio riservato al comandante, tra l’alloggio ufficiali e il quadrato.',
      wardroom: 'Dove gli ufficiali mangiavano e si riunivano, a prua della camera di manovra.',
      control: 'Timoneria, consolle SACTIS, direzione del lancio e periscopio di scoperta, sotto la vela. La luce passa dal bianco al rosso bruno.',
      ncos: 'Gli alloggi dei sottufficiali, a poppa della camera di manovra.',
      mess: 'La mensa dell’equipaggio. Il museo non indica dove si trovi: la posizione nel modello è un’ipotesi.',
      galley: 'La cucina. La posizione non è documentata: il modello la colloca accanto alla mensa.',
      diesels: 'Tre diesel-generatori su sospensioni elastiche, che caricavano la batteria e alimentavano il motore.',
      school: 'L’allestimento didattico del museo, n. 2 dello spaccato, non un locale originale.',
      motor: 'Il motore elettrico di propulsione Marelli, fino a 2,4 MW, che faceva girare l’unica elica a sette pale. Visto dalla porta.'
    },
    pins: {
      sail: 'Vela', planes: 'Timoni della vela', masts: 'Periscopi e alberi', sonar: 'Cupola del sonar', hydrophones: 'Pinne degli idrofoni',
      rudder: 'Timone (schematico)', propeller: 'Elica a sette pale', aftHousing: 'Copertura d’ingresso', forwardHousing: 'Copertura d’uscita',
      waterline: 'Linea di galleggiamento', casing: 'Coperta', bow: 'Prua', stern: 'Poppa',
      tubes: 'Tubi lanciasiluri', torpedoes: 'Siluri di riserva', berths: 'Cuccette', sonarConsole: 'Consolle sonar', hatch: 'Portello stagno',
      commanderBunk: 'Cuccetta del comandante', wardroomTable: 'Tavolo del quadrato', helm: 'Timoneria', ballast: 'Comandi casse zavorra',
      sactis: 'Consolle SACTIS', periscope: 'Periscopio di scoperta', attackTube: 'Periscopio d’attacco (tubo sostitutivo)', ladder: 'Scala per la vela',
      diesel1: 'Diesel-generatore 1', diesel2: 'Diesel-generatore 2', diesel3: 'Diesel-generatore 3', batteries: 'Batteria (posizione ipotetica)',
      panels: 'Quadri elettrici', exhibit: 'Scuola dei sommergibilisti', motor: 'Motore di propulsione', shaft: 'Asse dell’elica',
      stairAft: 'Scala visitatori · ingresso', stairForward: 'Scala visitatori · uscita', stove: 'Cucina', messTable: 'Tavolo della mensa',
      galata: 'Galata Museo del Mare', residence: 'Quartiere Cembalo', lanterna: 'Lanterna', bigo: 'Bigo', oldCity: 'Centro storico',
      start: 'Partenza', gangway: 'Passerella di poppa'
    }
  };
})(Sauro);
