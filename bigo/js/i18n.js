'use strict';

const Bigo = {};

(function (B) {
  const archive = 'https://www.fondazionerenzopiano.org/it/project/recupero-del-porto-antico-di-genova/';
  B.references = {
    arup: ['https://www.arup.com/globalassets/downloads/arup-journal/the-arup-journal-1992-issue-3.pdf#page=14',
      'Rice & Lenczner · Il Grande Bigo, The Arup Journal (1992), pp. 14–15'],
    steel: ['https://sidercad.it/images/jt_progettislider/Sche_bigo_rev1.pdf', 'Sidercad · Strutture in acciaio del Grande Bigo'],
    port: ['https://portoantico.it/cosa-trovi/bigo-ascensore-panoramico/', 'Porto Antico · Bigo'],
    map: ['https://portoantico.it/wp-content/uploads/2020/05/Mappa-Porto-Antico.pdf', 'Porto Antico · Site map', 'Porto Antico · Mappa'],
    paint: ['https://portoantico.it/magazine-news/il-bigo-torna-a-risplendere/', 'Porto Antico · Il Bigo torna a risplendere (2026)'],
    architect: ['https://www.rpbw.com/project/re-development-of-the-genoa-old-harbour', 'RPBW · Porto Antico'],
    aerial: [archive + 'image-1328.pdf', 'Fondazione Renzo Piano · Col__153 (1997)'],
    roof: [archive + 'image-1332.pdf', 'Fondazione Renzo Piano · Col__006 (1992)'],
    banano: ['https://portoantico.it/en/activities/banano-tsunami/', 'Porto Antico · Banano Tsunami'],
    car: [archive + 'image-1327.pdf', 'Fondazione Renzo Piano · Col__142 (1997)'],
    cotton: [archive + 'image-1318.pdf', 'Fondazione Renzo Piano · Col__104 (1992)'],
    project: [archive, 'Fondazione Renzo Piano · Porto Antico, project data', 'Fondazione Renzo Piano · Porto Antico, dati di progetto'],
    aquarium: [archive + 'image-1343.pdf', 'Fondazione Renzo Piano · Acquario, Gae__108 (2015)'],
    survey: ['https://smart.comune.genova.it/notizie/i-volumi-attraverso-la-carta-tecnica-comunale',
      'Comune di Genova · 2018 building survey', 'Comune di Genova · Carta Tecnica Comunale 2018'],
    lidar: ['https://mappe.comune.genova.it/MapStore2/#/viewer/openlayers/1000003072',
      'Comune di Genova · LiDAR, tile 3830 (CC BY 4.0)', 'Comune di Genova · LiDAR, tavola 3830 (CC BY 4.0)'],
    operator: ['https://www.acquariodigenova.it/bigo', 'Acquario di Genova · Bigo', 'Acquario di Genova · Bigo',
      'https://www.acquariodigenova.it/en/bigo'],
    osm: ['https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors (ODbL) · buildings, coast, roads',
      '© contributori di OpenStreetMap (ODbL) · edifici, costa, strade'],
    terrain: ['https://registry.opendata.aws/terrain-tiles/', 'Terrain Tiles (Mapzen/Tilezen, AWS Open Data) · elevation',
      'Terrain Tiles (Mapzen/Tilezen, AWS Open Data) · altimetria']
  };
  B.sources = [
    ['port', 'architect', 'map', 'aerial', 'paint', 'car', 'osm', 'survey', 'lidar'],
    ['arup', 'steel', 'roof', 'paint', 'banano', 'aquarium', 'project', 'osm', 'survey', 'lidar'],
    ['arup', 'car', 'operator'], ['arup', 'operator'], ['arup', 'operator', 'car', 'paint'],
    ['operator', 'port', 'arup', 'paint', 'steel', 'project', 'survey', 'lidar'],
    ['arup', 'map', 'cotton', 'project', 'architect', 'operator', 'osm', 'survey', 'lidar', 'terrain']
  ];
  B.en = {
    acts: ['Porto Antico', 'How it works', 'The ascent'],
    stops: [
      {
        title: 'At the water’s edge',
        story: 'Follow Calata Cattaneo to the round cabin. Those white arms recall the cargo cranes of Genoa’s ships. In 1992, Renzo Piano’s Bigo helped open the waterfront back up to the city.',
        choices: ['Walk to the cabin'],
        info: ['Tap the paving, or walk with WASD or the arrow keys. Drag to turn and look up at the boom. Tap the cabin to walk straight there.', 'You’re aboard and the door has closed behind you. Look up the cables to the two red pulleys at the boom tip. Which of them actually lift you?'],
        note: 'A short walk, four views of the machinery, then one continuous ride.',
        evidence: 'OpenStreetMap places the buildings and shoreline. Genoa’s 2018 survey supplies many building heights. Paving and furniture are approximate. The port map shows the lift on the quay and the booms on a separate island. Colours follow 2026 restoration photos; the sliding door is illustrative.'
      },
      {
        title: 'One silhouette, two structures',
        story: 'Eight tapered steel booms spread out from the island. They look like one crane, but two independent structures carry two very different loads.',
        choices: ['Lift', 'Roof', 'Both'],
        info: ['1 · Follow the cabin up to the largest boom. The boom works in compression (→ ←); the stays pull in tension (← →). The structure is anchored beneath the water.',
          '2 · Start at the fabric of Piazza delle Feste. Four arches hang from fans of cables connected to two other booms. None of those cables lifts the cabin.',
          'The two systems share the island. The lift travels beside the quay while the roof stays over the pier.'],
        note: 'Drag to orbit. Scroll or pinch to zoom. The arrows show forces, not movement.',
        evidence: 'Arup describes the separate foundations and supports. Sidercad explains compression and tension. The submerged supports are schematic. The low pavilion stands on Ponte Embriaco. A footbridge leads from the pier to the floating Banano Tsunami terrace. Across the water, the Acquario’s main roof is about 13 m above the quay in the laser scan. The 24.2 m in the project record is the maximum, not the whole roof.'
      },
      {
        title: 'What lifts the cabin?',
        story: 'The motor isn’t where you might expect. Look below your feet, then follow what changes as the cabin rises.',
        choices: ['Quay', 'Motor room', 'Lift'],
        info: ['The cabin waits on the quay. The long white boom reaches across the water to support it from above.',
          'The quay turns see-through, and so do the cabin and its floor. Below the landing is the motor room. A motor turns a drum that winds in the lifting ropes. They run up through the core, over the pulleys at the boom tip and back down to the frame. When the drum winds in, the cabin rises.',
          'Raise the cabin to 40 m. The lifting cables shorten above the frame, but the boom and the two outer guides stay in place.'],
        note: 'Original design, shown schematically. Four ropes stand in for the lifting cables, and the motor, drum and route through the core are simple stand-ins: the real layout is not documented.',
        evidence: 'Arup (1992, p. 14) places the motor room for the vertical support cables underground in the quay. No published drawing shows the room, its machines or the number and routing of the ropes, so the 3D room is an illustration.'
      },
      {
        title: 'What keeps it in line?',
        story: 'A lift without a shaft still needs guides. Find the two taut cables, one on either side of the moving assembly.',
        choices: ['Base', 'Boom tip', 'Moving frame'],
        info: ['Follow each guide through the see-through quay to a balance beam. A heavy weight hangs from each beam and pulls the guide’s end down, keeping it taut however the cabin moves. These weights tension the guides; they don’t lift the cabin.',
          'At the tip, a rocking cradle balances the tension between the guides. Trace the two ends of the crosspiece.',
          'Slide the frame along the guides. The lifting cables change their exposed length; both guides continue past the cabin.'],
        note: 'Look for the pair of outer lines. The ropes in the middle are the lifting system.',
        evidence: 'Arup (1992, p. 14) and figure 2 cover the counterweighted balance beams in the quay, the rocking cradle and the guided chassis. No drawing of the beams is published; their position, size and lever arrangement here are illustrative.'
      },
      {
        title: 'What turns?',
        story: 'The lift has two moving parts to watch. One carries the passengers up. The other changes the direction they face.',
        choices: ['Frame', 'Cabin', 'Turn'],
        info: ['Through the transparent shell, find the spool-shaped support. It travels along the guides without turning with the windows.',
          'The round passenger cabin sits on this frame. Compare the door with the fixed guide beside it.',
          'Turn the cabin at a fixed height. Follow the door and the passenger. The frame stays lined up with the guides, which pass through gaps between the sunshades.'],
        note: 'Next: a 40 m ride. The model shows a 360° turn; its direction, timing and speed are illustrative.',
        evidence: 'Arup (1992, p. 14) describes the cabin turning on a chassis guided by two cables. The operator confirms a 360° turn. The fixed alignment of the sunshades is inferred from photographs, not a construction drawing. The rotation drive is not shown.'
      },
      {
        title: 'From quay to sky',
        story: 'Stay at the window as the paving slips away. Watch the roof of Piazza delle Feste appear from above, then follow the line of the harbour.',
        choices: ['Cabin', 'Outside'],
        info: ['Drag to look around. The window turns with you.', 'Follow the visitor at the window as the cabin turns. The red guide fittings travel straight up. Drag to orbit.'],
        note: 'Illustrative playback, not real ride timing. The height scale starts at boarding, not sea level.',
        evidence: 'The operator and Porto Antico give 40 m. Sidercad’s structural sheet says about 50 m; we use the visitor figure. The operator confirms 360°, not when or how quickly the cabin turns.'
      },
      {
        title: 'Look back down',
        story: 'From 40 metres up, find the little island again. Now you can read the great fan of white steel from the other end.',
        choices: ['Below', 'Warehouses', 'Old city'],
        info: ['Look between the cabin and Piazza delle Feste. Can you pick out the two booms carrying the roof?',
          'Look for two parallel ridges along the pier. They run the length of the Magazzini del Cotone, the 391-metre cotton warehouses reused in the waterfront project.',
          'Just below you is the long roof of the four-storey Millo. Beyond it, the roofs of the old city climb the hillside.'],
        note: 'Choose a direction or drag to explore. Looking around does not turn the lift.',
        evidence: 'Arup’s figure 5 looks down from the lift. The model combines OpenStreetMap outlines with Genoa’s 2018 building survey and laser measurements. Where these do not match, heights are estimated from storeys or building type. Façades, roof details and the outer hillside blocks are illustrative.'
      }
    ],
    short: ['Quay', 'Two structures', 'Lifting', 'Guides', 'Rotation', 'Ascent', 'At 40 m'],
    stats: [
      [['1992', 'Porto Antico reopens for the Columbus celebrations'], ['40 m', 'ride height given by the operator']],
      [['8', 'tapered steel booms on one island'], ['2', 'independent load systems']],
      [['Below', 'the drive sits under the quay'], ['Above', 'the boom carries the cables']],
      [['2', 'guide cables, tensioned below the quay'], ['1', 'rocking cradle at the boom tip']],
      [['360°', 'cabin rotation (operator)'], ['2', 'moving parts: frame and cabin']],
      [['40 m', 'visitor figure (operator, Porto Antico)'], ['≈ 50 m', 'overall structure (Sidercad sheet)']],
      [['360°', 'turn of the cabin during the ride'], ['40 m', 'above the boarding level']]
    ],
    subtitle: 'La salita · a 3D guide', home: '← Stories', of: 'of', nextPrefix: 'Next: ',
    walkCta: 'Walk to the cabin', walkFinish: 'Skip to the cabin', height: 'above boarding', rotation: 'cabin rotation',
    mapLabel: 'Calata Cattaneo · schematic', mapCity: 'City', mapHarbour: 'Harbour', mapOpen: 'Enlarge the quay plan', mapClose: 'Shrink the quay plan',
    canvas: '3D model. Drag to look around; scroll or pinch to zoom.',
    labels: 'Labels', reset: 'Reset view', clean: 'Hide guide', restore: 'Show guide', prev: 'Previous', next: 'Next',
    nav: 'Tour stops', source: 'Sources for this stop', board: 'Go straight to boarding', start: 'Start ascent',
    restart: 'Start again at Porto Antico', replay: 'Ride again', top: 'Go to the top', resume: 'Play', pause: 'Pause',
    demo: 'Lift the model', angle: 'Turn the cabin', altitude: 'Model height', still: 'Use the slider for a still view, or choose Play.',
    model: 'Illustrative model', diagram: 'Illustrated view', walking: 'Calata Cattaneo', arrived: 'Boarding',
    diagramWalk: 'Follow the arrow to the cabin or go straight to boarding.',
    diagramForces: 'The arrows indicate forces, not movement.',
    diagramViews: ['The harbour moves across the windows as you rise.', 'Follow the cabin between the fixed guides.'],
    diagramTop: 'Choose a view to compare the waterfront with the hillside.',
    pins: ['Cabin', '1 · Lift boom', '2 · Roof arches', 'Lifting cables', 'Two guides', 'Rocking cradle', 'Frame', 'Door', 'Old city'],
    sheaves: 'Head pulleys',
    drive: 'Motor and winch drum', beams: 'Balance beam', weight: 'Counterweight', guides: 'Guides', support: 'Foundations'
  };
  B.it = {
    acts: ['Porto Antico', 'Come funziona', 'La salita'],
    stops: [
      {
        title: 'Sul bordo dell’acqua',
        story: 'Percorri Calata Cattaneo fino alla cabina rotonda. I pennoni bianchi ricordano i bighi di bordo usati per le merci. Nel 1992 il Bigo di Renzo Piano ha contribuito a riavvicinare Genova al suo porto.',
        choices: ['Cammina fino alla cabina'],
        info: ['Tocca il selciato oppure cammina con WASD o le frecce. Trascina per girarti e guardare il pennone. Tocca la cabina per raggiungerla.', 'Sei a bordo e la porta si è chiusa. Segui le funi fino alle due pulegge rosse in cima al pennone. Quali ti sollevano davvero?'],
        note: 'Una breve passeggiata, quattro tappe per capire il meccanismo, poi la salita senza interruzioni.',
        evidence: 'La posizione degli edifici e la costa vengono da OpenStreetMap. Molte altezze provengono dal rilievo comunale del 2018. Pavimentazione e arredi sono indicativi. La pianta mostra l’ascensore in banchina e i pennoni su un’isola separata. I colori seguono le foto del restauro del 2026; la porta scorrevole è illustrativa.'
      },
      {
        title: 'Un profilo, due strutture',
        story: 'Dall’isola si aprono a ventaglio otto pennoni in acciaio rastremati alle estremità. Sembrano una sola gru, ma due strutture indipendenti sostengono carichi diversi.',
        choices: ['Ascensore', 'Copertura', 'Insieme'],
        info: ['1 · Risali dalla cabina al pennone maggiore. Il pennone lavora a compressione (→ ←), gli stralli a trazione (← →). La struttura è ancorata sotto il livello dell’acqua.',
          '2 · Parti dal telo di Piazza delle Feste. Quattro archi sono sospesi a ventagli di cavi collegati ad altri due pennoni. Nessuno di questi cavi solleva la cabina.',
          'I due sistemi condividono l’isola. L’ascensore si muove accanto alla banchina, mentre la copertura resta sopra il molo.'],
        note: 'Trascina per girare intorno al Bigo. Usa la rotella o due dita per lo zoom. Le frecce indicano forze, non movimenti.',
        evidence: 'Arup descrive i sistemi indipendenti e le fondazioni. Sidercad spiega compressione e trazione. Gli appoggi sommersi sono schematici. Il padiglione basso sorge su Ponte Embriaco. Una passerella collega il molo alla chiatta del Banano Tsunami. Di fronte, il rilievo laser colloca la copertura principale dell’Acquario a circa 13 m dalla banchina. I 24,2 m del progetto indicano l’altezza massima, non quella di tutto il tetto.'
      },
      {
        title: 'Che cosa solleva la cabina?',
        story: 'Il motore non è dove forse te lo aspetti. Guarda sotto i tuoi piedi, poi osserva cosa cambia durante la salita.',
        choices: ['Banchina', 'Sala macchine', 'Solleva'],
        info: ['La cabina aspetta sulla banchina. Il lungo pennone bianco si sporge sull’acqua per sostenerla dall’alto.',
          'La banchina diventa trasparente, come la cabina e il suo pavimento. Sotto l’imbarco c’è la sala macchine: un motore fa girare un tamburo che avvolge le funi di sollevamento. Le funi salgono nel nucleo, passano sulle pulegge in punta al pennone e scendono fino al telaio. Quando il tamburo le avvolge, la cabina sale.',
          'Porta la cabina a 40 m. Il tratto delle funi di sollevamento sopra il telaio si accorcia, ma il pennone e le due guide laterali restano fermi.'],
        note: 'Schema del progetto originale. Quattro funi rappresentano quelle di sollevamento; motore, tamburo e passaggio nel nucleo sono semplificati, perché la disposizione reale non è documentata.',
        evidence: 'Arup (1992, p. 14) colloca sotto la banchina la sala macchine delle funi verticali. Nessun disegno pubblicato mostra la sala, i macchinari, il numero o il percorso delle funi: la sala in 3D è un’illustrazione.'
      },
      {
        title: 'Che cosa la guida?',
        story: 'Anche un ascensore senza vano ha bisogno di guide. Cerca le due funi tese ai lati del gruppo mobile.',
        choices: ['Base', 'Sommità', 'Telaio mobile'],
        info: ['Segui ogni guida attraverso la banchina trasparente fino a un bilanciere. Da ciascuno pende un contrappeso che tira verso il basso l’estremità della guida e la tiene tesa, comunque si muova la cabina. Questi pesi tendono le guide, non sollevano la cabina.',
          'In cima al pennone un telaio oscillante equilibra la tensione delle due guide. Segui le estremità della traversa.',
          'Fai scorrere il telaio. Varia la lunghezza visibile delle funi di sollevamento, mentre le due guide proseguono oltre la cabina.'],
        note: 'Cerca le due linee esterne. Le funi centrali sono il sistema di sollevamento.',
        evidence: 'Arup (1992, p. 14) e figura 2: bilancieri con contrappesi sotto la banchina, telaio oscillante e supporto guidato. Non è pubblicato alcun disegno dei bilancieri: posizione, dimensioni e leve sono illustrative.'
      },
      {
        title: 'Che cosa ruota?',
        story: 'Tieni d’occhio due parti mobili. Una porta in alto i passeggeri. L’altra cambia la direzione in cui guardano.',
        choices: ['Telaio', 'Cabina', 'Ruota'],
        info: ['Attraverso la cabina trasparente individua il supporto a rocchetto. Scorre lungo le guide senza girare con i finestrini.',
          'La cabina circolare poggia sul telaio. Confronta la porta con la guida fissa accanto.',
          'Ruota la cabina a quota costante. Segui la porta e il passeggero. Il telaio resta allineato alle guide, che passano negli spazi tra le pensiline.'],
        note: 'Ora si sale a 40 m. Il modello mostra un giro di 360°; verso, tempi e velocità sono illustrativi.',
        evidence: 'Arup (1992, p. 14) descrive la cabina che ruota su un telaio guidato da due funi. Il gestore conferma la rotazione di 360°. L’orientamento fisso delle pensiline è dedotto dalle foto, non da un disegno costruttivo. Il meccanismo di rotazione non è rappresentato.'
      },
      {
        title: 'Dalla banchina al cielo',
        story: 'Resta al finestrino mentre il selciato si allontana. Guarda apparire dall’alto la copertura di Piazza delle Feste, poi segui il profilo del porto.',
        choices: ['Cabina', 'Esterno'],
        info: ['Trascina per guardarti intorno. Il finestrino gira con te.', 'Segui il passeggero al finestrino mentre la cabina ruota. Gli attacchi rossi sulle guide salgono in verticale. Trascina per girare intorno alla cabina.'],
        note: 'I tempi sono illustrativi. Lo zero del modello è all’imbarco, non al livello del mare.',
        evidence: 'Il gestore e Porto Antico indicano 40 m. La scheda strutturale di Sidercad riporta circa 50 m: adottiamo il dato per i visitatori. Il gestore conferma i 360°, ma non i tempi o la velocità di rotazione.'
      },
      {
        title: 'Guarda in basso',
        story: 'Da 40 metri ritrova l’isoletta. Ora puoi leggere il grande ventaglio d’acciaio bianco dall’altra estremità.',
        choices: ['Sotto di noi', 'Magazzini', 'Centro storico'],
        info: ['Guarda tra la cabina e Piazza delle Feste. Riconosci i due pennoni che reggono la copertura?',
          'Cerca i due colmi paralleli che corrono lungo il molo. Sono i tetti dei Magazzini del Cotone, lunghi 391 metri, a cui il recupero del Porto Antico ha dato una nuova funzione.',
          'Subito sotto di te c’è il lungo tetto del Millo, un edificio di quattro piani. Oltre il Millo, i tetti del centro storico risalgono la collina.'],
        note: 'Scegli una direzione o trascina per esplorare. Muovere lo sguardo non fa girare la cabina.',
        evidence: 'La figura 5 di Arup mostra la vista dalla cabina. Il modello combina le sagome di OpenStreetMap con i dati cartografici e i rilievi laser del Comune di Genova del 2018. Dove manca una corrispondenza, le altezze sono stimate dai piani o dal tipo di edificio. Facciate, dettagli dei tetti ed edifici sulle colline più lontane sono indicativi.'
      }
    ],
    short: ['Banchina', 'Due strutture', 'Sollevamento', 'Guide', 'Rotazione', 'Salita', 'A 40 m'],
    stats: [
      [['1992', 'il Porto Antico riapre per le Colombiadi'], ['40 m', 'quota della salita indicata dal gestore']],
      [['8', 'pennoni d’acciaio rastremati su un’isola'], ['2', 'sistemi portanti indipendenti']],
      [['Sotto', 'il motore è sotto la banchina'], ['Sopra', 'il pennone regge le funi']],
      [['2', 'funi guida, tese sotto la banchina'], ['1', 'telaio oscillante in punta']],
      [['360°', 'rotazione della cabina (gestore)'], ['2', 'parti mobili: telaio e cabina']],
      [['40 m', 'dato per i visitatori (gestore, Porto Antico)'], ['≈ 50 m', 'struttura complessiva (scheda Sidercad)']],
      [['360°', 'giro della cabina durante la salita'], ['40 m', 'sopra il livello d’imbarco']]
    ],
    subtitle: 'La salita · guida in 3D', home: '← Storie', of: 'di', nextPrefix: 'Avanti: ',
    walkCta: 'Cammina fino alla cabina', walkFinish: 'Salta alla cabina', height: 'sopra l’imbarco', rotation: 'rotazione della cabina',
    mapLabel: 'Calata Cattaneo · schema', mapCity: 'Città', mapHarbour: 'Porto', mapOpen: 'Ingrandisci la pianta', mapClose: 'Riduci la pianta',
    canvas: 'Modello 3D. Trascina per guardarti intorno; scorri o pizzica per lo zoom.',
    labels: 'Etichette', reset: 'Ripristina vista', clean: 'Nascondi guida', restore: 'Mostra guida', prev: 'Indietro', next: 'Avanti',
    nav: 'Tappe', source: 'Fonti della tappa', board: 'Vai subito all’imbarco', start: 'Inizia la salita',
    restart: 'Ricomincia dal Porto Antico', replay: 'Ripeti la salita', top: 'Vai in cima', resume: 'Riprendi', pause: 'Pausa',
    demo: 'Solleva il modello', angle: 'Ruota la cabina', altitude: 'Quota del modello', still: 'Usa il cursore per una vista fissa o scegli Riprendi.',
    model: 'Modello illustrativo', diagram: 'Vista illustrata', walking: 'Calata Cattaneo', arrived: 'Imbarco',
    diagramWalk: 'Segui la freccia fino alla cabina o vai subito all’imbarco.',
    diagramForces: 'Le frecce indicano forze, non movimenti.',
    diagramViews: ['Il porto scorre davanti ai finestrini durante la salita.', 'Segui la cabina tra le guide fisse.'],
    diagramTop: 'Scegli una vista per confrontare la banchina con la collina.',
    pins: ['Cabina', '1 · Pennone maggiore', '2 · Archi', 'Funi di sollevamento', 'Due guide', 'Telaio oscillante', 'Telaio', 'Porta', 'Centro storico'],
    sheaves: 'Pulegge in testa',
    drive: 'Motore e tamburo', beams: 'Bilanciere', weight: 'Contrappeso', guides: 'Guide', support: 'Fondazioni'
  };
})(Bigo);
