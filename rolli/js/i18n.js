'use strict';

const Rolli = {};

(function (R) {
  const plans = 'https://www.museidigenova.it/sites/default/files/';
  R.references = {
    museum: ['https://www.museidigenova.it/it/musei-di-strada-nuova', 'Musei di Genova · Musei di Strada Nuova'],
    seasons: ['https://www.museidigenova.it/it/gregorio-de-ferrari-affresco-del-ciclo-delle-quattro-sale-delle-stagioni',
      'Musei di Genova · Gregorio De Ferrari, Spring and Summer vaults', 'Musei di Genova · Gregorio De Ferrari, volte della Primavera e dell’Estate'],
    plan: [plans + '2026-02/02%20MS%20Palazzo%20Rosso%20UPDATE%20ITA_0.pdf', 'Musei di Genova · Palazzo Rosso visitor plan (2026)',
      'Musei di Genova · Pianta di visita di Palazzo Rosso (2026)'],
    access: [plans + '2025-11/AACC%20Palazzo%20Rosso%20UPDATE%20ITA.pdf', 'Musei di Genova · Palazzo Rosso access plan (2025)',
      'Musei di Genova · Pianta dell’accessibilità di Palazzo Rosso (2025)'],
    loggia: ['https://www.museidigenova.it/en/loggia-ruins-about-1689', 'Musei di Genova · Loggia delle Rovine, 1689'],
    albini: ['https://www.museidigenova.it/en/scala-ottagonale', 'Musei di Genova · Franco Albini, Scala ottagonale'],
    anton: ['https://www.museidigenova.it/it/anton-giulio-brignole-sale-cavallo', 'Musei di Genova · Van Dyck, Anton Giulio Brignole-Sale (PR 48)', null,
      'https://www.museidigenova.it/en/anton-giulio-brignole-sale-horseback'],
    paolina: ['https://www.museidigenova.it/it/anton-van-dyck-paolina-adorno-brignole-sale-1627', 'Musei di Genova · Van Dyck, Paolina Adorno (PR 51)', null,
      'https://www.museidigenova.it/en/anton-van-dyck-pauline-adorno-brignole-sale-0'],
    rolli: ['https://opendatacomunegenova.s3.eu-south-1.amazonaws.com/risorse/Palazzi_Rolli.geojson',
      'Comune di Genova · Palazzi dei Rolli open data (CC BY 4.0)', 'Comune di Genova · Palazzi dei Rolli, dati aperti (CC BY 4.0)'],
    unesco: ['https://whc.unesco.org/en/list/1211/', 'UNESCO · Le Strade Nuove and the Palazzi dei Rolli (2006)',
      'UNESCO · Le Strade Nuove e il sistema dei Palazzi dei Rolli (2006)', 'https://whc.unesco.org/en/list/1211/'],
    site: ['https://www.rolliestradenuove.it/', 'Rolli e Strade Nuove · official site', 'Rolli e Strade Nuove · sito ufficiale'],
    survey: ['https://smart.comune.genova.it/notizie/i-volumi-attraverso-la-carta-tecnica-comunale',
      'Comune di Genova · 2018 building survey (CTC, CC BY 4.0)', 'Comune di Genova · Carta Tecnica Comunale 2018 (CC BY 4.0)'],
    terrain: ['https://registry.opendata.aws/terrain-tiles/', 'Terrain Tiles (Mapzen/Tilezen, AWS Open Data) · elevation',
      'Terrain Tiles (Mapzen/Tilezen, AWS Open Data) · altimetria'],
    palace: ['https://www.museidigenova.it/it/palazzo-rosso-0', 'Musei di Genova · Palazzo Rosso'],
    osm: ['https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors · ODbL'],
    ortho: ['https://mappe.comune.genova.it/geonetwork/srv/api/records/c_d969:233b1e19-acbb-4ac1-88dd-d8f053e0c6cd',
      'Comune di Genova · Ortofoto 2021 (CC BY 4.0)']
  };
  R.sources = [
    ['survey', 'ortho', 'osm', 'terrain', 'rolli', 'museum'],
    ['rolli', 'unesco', 'site', 'survey', 'ortho', 'osm'],
    ['plan', 'access', 'palace', 'albini', 'survey'],
    ['plan', 'access', 'palace', 'albini', 'seasons', 'survey'],
    ['seasons', 'palace', 'plan', 'access', 'survey', 'osm'],
    ['loggia', 'plan', 'palace', 'access', 'survey', 'terrain', 'osm'],
    ['rolli', 'museum', 'survey', 'ortho', 'osm', 'terrain']
  ];
  R.seasons = ['primavera', 'estate', 'autunno', 'inverno'];
  R.vaultPhotos = [
    ['Sailko', 'Gregorio_de_ferrari,_mito_della_primavera_01.JPG', 'by-sa'],
    ['Laura malfatto', 'La_volta_della_Sala_dell%27estate_al_secondo_piano_nobile_affrescata_da_Gregorio_De_Ferrari.JPG', 'by-sa'],
    ['Emanuela Meme Giudic…', 'Affresco_della_sala_dell%27autunno_-_Domenico_Piola_-_Palazzo_rosso_(Genova).jpg', 'by'],
    ['Sailko', 'Domenico_piola,_mito_dell%27inverno,_quadrature_di_niccol%C3%B2_viviano,_01.JPG', 'by-sa']
  ];
  R.walkFloor = 3; // The mezzanine separates the two noble floors.
  R.roaming = s => (s.stop === 3 && s.phase === R.walkFloor && !s.plan) || s.stop === 4 || (s.stop === 5 && !s.phase);
  R.roomIds = s => {
    if (s.stop === 5 && s.phase) return s.phase === 1 ? ['cortile'] : ['loggia_rovine'];
    if (s.stop >= 2 && s.stop <= 5) {
      return window.PALAZZO.rooms.filter(r => r.floor === (s.stop < 4 ? s.phase : R.walkFloor)).map(r => r.id);
    }
    return [];
  };
  // Street number → short pin name (proper nouns, shared by both languages).
  R.palaces = {
    1: 'Pallavicini', 2: 'Spinola', 3: 'Lercari', 4: 'T. Pallavicini', 5: 'A. G. Spinola', 6: 'G. B. Spinola',
    7: 'Lomellini', 9: 'Tursi', 10: 'L. e G. Spinola', 11: 'Bianco', 12: 'B. Lomellini', 18: 'Rosso'
  };
  R.rolls = [1576, 1588, 1599, 1614, 1664];

  R.en = {
    acts: ['Strada Nuova', 'Palazzo Rosso', 'Inside'],
    stops: [
      {
        title: 'Strada Nuova',
        story: 'In the mid-1500s Genoa’s richest families laid out a new, straight street above the medieval lanes and lined it with palaces. Walk west along Via Garibaldi to number 18, the red façade on the harbour side.',
        choices: ['Walk to Palazzo Rosso'],
        info: ['Tap the paving or use WASD or the arrow keys. Drag to look around. Walk through the red portal to the map stand.'],
        note: 'For an aerial view of the street and the history of the Rolli, choose stop 2.',
        evidence: 'The city survey gives footprints, eaves and roof slopes. Where no slope is recorded, the roof is flat in the model. The 2021 aerial image guides roof colours, dormers and garden trees. OpenStreetMap supplies names and available floor counts. Façade details and colours are interpretations, not measured elevations.'
      },
      {
        title: 'Palaces by lottery',
        story: 'From 1576 the Republic kept official lists, the rolli, of private palaces fit to host state guests. When a visitor arrived, a house was drawn by lot from the list, or bussolo, that matched the guest’s rank.',
        choices: ['Palaces', 'Bussoli', 'Palazzo Rosso'],
        info: ['Numbers identify palaces in the city’s Rolli dataset. Opposite Tursi, the two taller ends of Palazzo delle Torrette flank a recessed forecourt. The building is labelled separately from the Rolli.',
          'Each pin lists the bussolo in the five rolls of 1576, 1588, 1599, 1614 and 1664; a dash means not listed. Bussolo 1 received the most important guests.',
          'Palazzo Rosso was begun in 1671, after the last roll of 1664, so it never appears in a bussolo. The UNESCO site includes it all the same. Its neighbours fade so you can see the whole block.'],
        note: 'Drag to orbit. Scroll or pinch to zoom.',
        evidence: 'Addresses, dates and bussolo listings come from the Comune di Genova’s Palazzi dei Rolli open data, which quotes Sommariva’s architectural guide. UNESCO inscribed “Genoa: Le Strade Nuove and the system of the Palazzi dei Rolli” in 2006, with 42 palaces.'
      },
      {
        title: 'The map stand',
        story: 'Choose any floor and tap a number or room card. To walk beneath the painted ceilings, choose the second piano nobile.',
        choices: ['Ground', '1st noble', 'Mezzanine', '2nd noble', 'Upper'],
        note: 'Via Garibaldi is at the top of the map. The courtyard opens towards the harbour.',
        evidence: 'The stand is an invented guide to the five museum visitor plans, not a documented museum fitting.'
      },
      {
        title: 'Five floors',
        story: 'The Brignole Sale brothers each had a piano nobile, a whole floor of reception rooms.',
        choices: ['Ground', '1st noble', 'Mezzanine', '2nd noble', 'Upper'],
        info: ['Ground floor: the atrium, the courtyard and the rooms around them.',
          'On the first piano nobile, the reception hall faces the street. Across the courtyard, the loggia links the two wings.',
          'Mezzanine: a lower floor between the two noble storeys.',
          'Second piano nobile: the frescoed suite, with the four Seasons rooms and the Loggia delle Rovine.',
          'Upper floor: the rooms of the Duchessa di Galliera and Franco Albini’s suspended stair, part of the post-war museum.'],
        note: 'All five plans have room cards. Only the second piano nobile is walkable.',
        evidence: 'The walls follow the museum visitor plans. Floor heights, finishes and door clearances are estimates. This is not a visitor access route.'
      },
      {
        title: 'The Four Seasons',
        story: 'On the second piano nobile, four rooms in a row are named after the seasons painted on their vaults. Gregorio De Ferrari painted Spring and Summer; Domenico Piola painted Autumn and Winter.',
        choices: ['Spring', 'Summer', 'Autumn', 'Winter'],
        info: ['In Spring, look for Van Dyck’s portraits of Anton Giulio on horseback and Paolina Adorno holding a flower. The family paid for both in 1627.',
          'Sala dell’Estate sits between Spring and Autumn. The summer sign of Leo also recalls the lion on the Brignole Sale family arms.',
          'In Autumn, look towards the courtyard wall. A broad canvas hangs above smaller works, in two tiers as in a 2014 photograph.',
          'Sala dell’Inverno ends the east wing. From here the route turns towards the south gallery.'],
        note: 'The doors near the windows line up from Spring to Winter. At Winter, turn towards the loggia.',
        evidence: 'The museum plan sets the sequence. Cropped photographs of the four frescoes follow the curves of approximate vaults, not a measured reconstruction of the entire decoration.'
      },
      {
        title: 'Loggia delle Rovine',
        story: 'At the harbour end of the palace, this narrow gallery connects the east and west wings. Its name comes from the imaginary ruins that Nicolò Codazzi painted here.',
        choices: ['Loggia', 'Courtyard', 'City'],
        info: ['The 1950s restoration opened the gallery onto the city. Paolo Gerolamo Piola painted Diana and Endymion here.',
          'Look down into the court. The reception hall across the light well faces Via Garibaldi.',
          'The south arches frame the rooftops of medieval Genoa towards the harbour. Drag to follow the skyline.'],
        note: 'Drag to look around. Select a label for more information.',
        evidence: 'The museum documents the opening of the gallery in the 1950s. The view uses the city survey, not a photograph. Arches, glass and finishes are approximate.'
      },
      {
        title: 'The belvedere',
        story: 'Franco Albini’s post-war restoration, with Caterina Marcenaro, added a panoramic lift to the roof. From the belvedere you can see how Strada Nuova sits between the hill and the harbour.',
        choices: ['Harbour', 'Lanterna', 'Castelletto'],
        info: ['South, over the roofs of the old town to the port.',
          'West along the harbour to the Lanterna, Genoa’s lighthouse.',
          'North, up to the Castelletto terrace above the street.'],
        note: 'Drag to look around.',
        evidence: 'Distant landmarks are placed from survey and terrain data and drawn as simple shapes.'
      }
    ],
    short: ['Street', 'Rolli', 'Map', 'Floors', 'Seasons', 'Loggia', 'Belvedere'],
    stats: [
      [['1500s', 'Strada Nuova laid out for the nobility'], ['No. 18', 'Palazzo Rosso, harbour side']],
      [['1576', 'first roll of palaces'], ['42', 'palaces in the 2006 UNESCO site']],
      [['U', 'plan around the courtyard'], ['1671–77', 'built for the Brignole Sale brothers']],
      [['2', 'piani nobili, one above the other'], ['1874', 'given to the city by the Duchessa di Galliera']],
      [['4', 'rooms, one for each season'], ['East', 'wing of the second piano nobile']],
      [['2nd', 'piano nobile, at the sea end'], ['Ruins', 'painted on the walls']],
      [['Albini', 'post-war restoration with Caterina Marcenaro'], ['Lift', 'panoramic, up to the roof']]
    ],
    subtitle: 'A 3D guide', home: '← Stories', of: 'of', nextPrefix: 'Next: ',
    walkCta: 'Walk to Palazzo Rosso', walkFinish: 'Skip to the map stand',
    mapLabel: 'Via Garibaldi · plan', mapCity: 'Castelletto', mapHarbour: 'Harbour',
    mapOpen: 'Enlarge the street plan', mapClose: 'Shrink the street plan',
    canvas: '3D model. Drag to look around; scroll or pinch to zoom.',
    labels: 'Labels', reset: 'Reset view', clean: 'Hide guide', restore: 'Show guide', prev: 'Previous', next: 'Next',
    nav: 'Tour stops', source: 'Sources for this stop', board: 'Go straight to the map stand',
    restart: 'Start again on Via Garibaldi', resume: 'Play', pause: 'Pause',
    model: 'Survey-based model', diagram: 'Illustrated view', walking: 'Via Garibaldi',
    blocked: 'No clear path · tap the floor',
    diagramWalk: 'Follow the arrow to Palazzo Rosso or go straight to the map.',
    openPlan: 'Floor plan', explore: 'Walk the 2nd noble floor', visit: 'Go to this room',
    walkHere: 'Walk this floor', backToMap: 'Back to map',
    up: 'Look up', down: 'Back to walking', kiosk: 'Map stand', mapHint: 'Drag to rotate. Open a label for details or choose a room below.',
    moveHint: 'Tap the floor or use WASD or the arrows. Drag to look around. Tap the small map to see the whole floor.',
    credits: 'Vault photographs · Wikimedia Commons. Cropped and mapped onto the 3D vaults under the licences below.',
    hanging: 'The Van Dycks appear at stop 8 of the museum’s accessibility guide (p. 49). Autumn uses details from a 2014 photograph. Frames and hanging positions are approximate, not a record of today’s display.',
    autumnCredit: 'Autumn · Laura malfatto, 2014 · cropped and perspective-corrected',
    roomGuide: 'Explore a room',
    pins: {
      salone_1: 'Reception hall', salone_2: 'Grand hall', loggia_1: 'South loggia', mezzarie: 'Mezzanine rooms',
      galleria_vandyck: 'Palazzetto', vita_uomo: 'Life of Man', arti_liberali: 'Liberal Arts', albini_stair: 'Albini stair',
      loggia_rovine: 'Loggia delle Rovine',
      rosso: 'Palazzo Rosso', atrio: 'Atrium', cortile: 'Courtyard', loggia: 'Loggias', stair: 'Albini stair',
      vandyck: 'Van Dyck room', duchessa: 'Duchessa’s rooms',
      primavera: 'Spring', estate: 'Summer', autunno: 'Autumn', inverno: 'Winter', rovine: 'Loggia delle Rovine',
      harbour: 'Port', lanterna: 'Lanterna', castelletto: 'Castelletto', bigo: 'Bigo', sanlorenzo: 'San Lorenzo',
      f0: 'Ground', f1: '1st piano nobile', f2: 'Mezzanine', f3: '2nd piano nobile', f4: 'Upper floor', street: 'Via Garibaldi'
    }
  };

  R.it = {
    acts: ['Strada Nuova', 'Palazzo Rosso', 'All’interno'],
    stops: [
      {
        title: 'Strada Nuova',
        story: 'A metà Cinquecento le famiglie più ricche di Genova tracciarono una strada nuova e diritta sopra i vicoli medievali, e la riempirono di palazzi. Cammina verso ovest lungo via Garibaldi fino al numero 18, la facciata rossa sul lato del porto.',
        choices: ['Cammina fino a Palazzo Rosso'],
        info: ['Tocca il selciato o usa WASD o le frecce. Trascina per guardarti intorno. Attraversa il portone fino al leggio con la mappa.'],
        note: 'Per vedere la strada dall’alto e scoprire la storia dei Rolli, scegli la tappa 2.',
        evidence: 'Sagome, gronde e falde vengono dal rilievo comunale. Dove non sono indicate falde, il tetto nel modello è piano. L’ortofoto del 2021 guida i colori dei tetti e la posizione di abbaini e alberi. OpenStreetMap integra nomi e numero di piani dove disponibili. Dettagli e colori delle facciate sono interpretazioni, non prospetti misurati.'
      },
      {
        title: 'Palazzi a sorteggio',
        story: 'Dal 1576 la Repubblica tenne elenchi ufficiali, i rolli, dei palazzi privati adatti a ospitare gli ospiti di Stato. All’arrivo di un visitatore si estraeva a sorte una dimora dal bussolo corrispondente al suo rango.',
        choices: ['Palazzi', 'Bussoli', 'Palazzo Rosso'],
        info: ['I numeri indicano i palazzi nei dati comunali sui Rolli. Di fronte a Tursi, le due torrette inquadrano lo slargo di Palazzo delle Torrette, indicato a parte.',
          'Ogni segnaposto riporta il bussolo nei cinque rolli del 1576, 1588, 1599, 1614 e 1664; il trattino indica che il palazzo non compare. Il primo bussolo accoglieva gli ospiti più importanti.',
          'Palazzo Rosso fu iniziato nel 1671, dopo l’ultimo rollo del 1664, quindi non compare in nessun bussolo. Il sito UNESCO lo comprende comunque. I vicini si attenuano per mostrare tutto l’isolato.'],
        note: 'Trascina per ruotare. Scorri o pizzica per lo zoom.',
        evidence: 'Indirizzi, date e bussoli vengono dai dati aperti del Comune di Genova sui Palazzi dei Rolli, che citano la guida di architettura di Sommariva. L’UNESCO ha iscritto “Genova: le Strade Nuove e il sistema dei Palazzi dei Rolli” nel 2006, con 42 palazzi.'
      },
      {
        title: 'La mappa del palazzo',
        story: 'Scegli un piano e tocca un numero o la scheda di una sala. Per camminare sotto le volte affrescate scegli il secondo piano nobile.',
        choices: ['Terra', '1° nobile', 'Ammezzato', '2° nobile', 'Superiore'],
        note: 'In alto sulla mappa c’è via Garibaldi. Il cortile si apre verso il porto.',
        evidence: 'Il leggio è un elemento di fantasia per consultare le cinque piante di visita, non un arredo documentato del museo.'
      },
      {
        title: 'Cinque piani',
        story: 'I fratelli Brignole Sale avevano ciascuno un piano nobile, un intero piano di sale di rappresentanza.',
        choices: ['Terra', '1° nobile', 'Ammezzato', '2° nobile', 'Superiore'],
        info: ['Piano terra: l’atrio, il cortile e le stanze intorno.',
          'Al primo piano nobile il salone guarda la strada. Oltre il cortile la loggia collega le due ali.',
          'Ammezzato: un piano più basso tra i due piani nobili.',
          'Secondo piano nobile: l’appartamento affrescato, con le quattro sale delle Stagioni e la Loggia delle Rovine.',
          'Piano superiore: le stanze della Duchessa di Galliera e la scala sospesa di Franco Albini, parte del museo del dopoguerra.'],
        note: 'Tutte le piante hanno schede delle sale. Puoi camminare solo al secondo piano nobile.',
        evidence: 'Le pareti seguono le piante del museo. Altezze, finiture e passaggi sono indicativi. Non è un percorso di accessibilità.'
      },
      {
        title: 'Le Quattro Stagioni',
        story: 'Al secondo piano nobile, quattro sale in fila prendono il nome dalle stagioni dipinte sulle volte. Gregorio De Ferrari dipinse Primavera ed Estate; Domenico Piola Autunno e Inverno.',
        choices: ['Primavera', 'Estate', 'Autunno', 'Inverno'],
        info: ['Nella Primavera cerca i ritratti di Van Dyck: Anton Giulio a cavallo e Paolina Adorno con un fiore in mano. La famiglia li pagò nel 1627.',
          'La Sala dell’Estate si trova tra Primavera e Autunno. Il segno estivo del Leone richiama anche lo stemma dei Brignole Sale.',
          'Nell’Autunno guarda la parete verso il cortile. Una grande tela sovrasta dipinti più piccoli, su due livelli come nell’allestimento fotografato nel 2014.',
          'La Sala dell’Inverno conclude l’ala di levante. Da qui il percorso gira verso la galleria a sud.'],
        note: 'Le porte vicino alle finestre si allineano dalla Primavera all’Inverno. Da qui gira verso la loggia.',
        evidence: 'La sequenza segue la pianta del museo. Dettagli fotografici degli affreschi seguono la curvatura di volte indicative. Non è un rilievo della decorazione completa.'
      },
      {
        title: 'Loggia delle Rovine',
        story: 'Verso il porto, questa stretta galleria unisce le ali di levante e ponente. Prende il nome dalle rovine immaginarie dipinte da Nicolò Codazzi.',
        choices: ['Loggia', 'Cortile', 'Città'],
        info: ['Il restauro degli anni Cinquanta aprì la galleria sulla città. Paolo Gerolamo Piola vi dipinse Diana ed Endimione.',
          'Guarda in basso nel cortile. Sul lato opposto il salone si affaccia su via Garibaldi.',
          'Le arcate a sud incorniciano i tetti della Genova medievale verso il porto. Trascina per seguire il profilo della città.'],
        note: 'Trascina per guardarti intorno. Seleziona un’etichetta per saperne di più.',
        evidence: 'Il museo documenta l’apertura della galleria negli anni Cinquanta. La vista usa il rilievo comunale, non una fotografia. Arcate, vetri e finiture sono indicativi.'
      },
      {
        title: 'Il belvedere',
        story: 'Il restauro del dopoguerra di Franco Albini, con Caterina Marcenaro, aggiunse un ascensore panoramico fino al tetto. Dal belvedere si vede come la Strada Nuova stia tra la collina e il porto.',
        choices: ['Porto', 'Lanterna', 'Castelletto'],
        info: ['A sud, sopra i tetti del centro storico fino al porto.',
          'A ovest, lungo il porto fino alla Lanterna, il faro di Genova.',
          'A nord, fino alla spianata di Castelletto sopra la strada.'],
        note: 'Trascina per guardarti intorno.',
        evidence: 'I luoghi lontani sono posizionati con i dati del rilievo e dell’altimetria e disegnati come forme semplici.'
      }
    ],
    short: ['Strada', 'Rolli', 'Mappa', 'Piani', 'Stagioni', 'Loggia', 'Belvedere'],
    stats: [
      [['’500', 'la Strada Nuova tracciata per la nobiltà'], ['N. 18', 'Palazzo Rosso, lato porto']],
      [['1576', 'primo rollo dei palazzi'], ['42', 'palazzi nel sito UNESCO del 2006']],
      [['U', 'pianta intorno al cortile'], ['1671–77', 'costruito per i fratelli Brignole Sale']],
      [['2', 'piani nobili, uno sopra l’altro'], ['1874', 'donato alla città dalla Duchessa di Galliera']],
      [['4', 'sale, una per stagione'], ['Levante', 'ala del secondo piano nobile']],
      [['2°', 'piano nobile, verso il mare'], ['Rovine', 'dipinte sulle pareti']],
      [['Albini', 'restauro del dopoguerra con Caterina Marcenaro'], ['Ascensore', 'panoramico, fino al tetto']]
    ],
    subtitle: 'Guida in 3D', home: '← Storie', of: 'di', nextPrefix: 'Avanti: ',
    walkCta: 'Cammina fino a Palazzo Rosso', walkFinish: 'Vai alla mappa',
    mapLabel: 'Via Garibaldi · pianta', mapCity: 'Castelletto', mapHarbour: 'Porto',
    mapOpen: 'Ingrandisci la pianta', mapClose: 'Riduci la pianta',
    canvas: 'Modello 3D. Trascina per guardarti intorno; scorri o pizzica per lo zoom.',
    labels: 'Etichette', reset: 'Ripristina vista', clean: 'Nascondi guida', restore: 'Mostra guida', prev: 'Indietro', next: 'Avanti',
    nav: 'Tappe', source: 'Fonti della tappa', board: 'Vai subito alla mappa',
    restart: 'Ricomincia da via Garibaldi', resume: 'Riprendi', pause: 'Pausa',
    model: 'Modello dal rilievo', diagram: 'Vista illustrata', walking: 'Via Garibaldi',
    blocked: 'Passaggio bloccato · tocca il pavimento',
    diagramWalk: 'Segui la freccia fino a Palazzo Rosso o vai subito alla mappa.',
    openPlan: 'Pianta del piano', explore: 'Cammina al 2° piano nobile', visit: 'Vai alla sala',
    walkHere: 'Esplora a piedi', backToMap: 'Torna alla mappa',
    up: 'Guarda la volta', down: 'Riprendi la visita', kiosk: 'Mappa', mapHint: 'Trascina per ruotare. Apri un’etichetta o scegli una sala qui sotto.',
    moveHint: 'Tocca il pavimento o usa WASD o le frecce. Trascina per guardarti intorno. Tocca la minimappa per vedere tutto il piano.',
    credits: 'Foto delle volte · Wikimedia Commons. Dettagli ritagliati e adattati alle volte 3D con le licenze indicate.',
    hanging: 'I Van Dyck sono alla tappa 8 della guida accessibile del museo (p. 49). Nell’Autunno i dettagli derivano da una foto del 2014. Cornici e posizioni sono indicative e non documentano l’allestimento attuale.',
    autumnCredit: 'Autunno · Laura malfatto, 2014 · ritagli con correzione prospettica',
    roomGuide: 'Esplora una sala',
    pins: {
      salone_1: 'Salone', salone_2: 'Salone', loggia_1: 'Loggia sud', mezzarie: 'Mezzarie',
      galleria_vandyck: 'Palazzetto', vita_uomo: 'Vita dell’uomo', arti_liberali: 'Arti liberali', albini_stair: 'Scala di Albini',
      loggia_rovine: 'Loggia delle Rovine',
      rosso: 'Palazzo Rosso', atrio: 'Atrio', cortile: 'Cortile', loggia: 'Logge', stair: 'Scala di Albini',
      vandyck: 'Sala di Van Dyck', duchessa: 'Stanze della Duchessa',
      primavera: 'Primavera', estate: 'Estate', autunno: 'Autunno', inverno: 'Inverno', rovine: 'Loggia delle Rovine',
      harbour: 'Porto', lanterna: 'Lanterna', castelletto: 'Castelletto', bigo: 'Bigo', sanlorenzo: 'San Lorenzo',
      f0: 'Piano terra', f1: '1° piano nobile', f2: 'Ammezzato', f3: '2° piano nobile', f4: 'Piano superiore', street: 'Via Garibaldi'
    }
  };
})(Rolli);
