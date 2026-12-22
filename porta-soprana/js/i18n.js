'use strict';

// Story text in English and Italian. PortaSoprana is created by form.js, which loads first.
// Facts follow porta-soprana/RESEARCH.md; estimates are named as estimates in the text.
(function (S) {
  const musei = 'https://www.museidigenova.it/it/';
  const commons = 'https://commons.wikimedia.org/wiki/File:';
  // [url, English label, Italian label (optional), English url (optional)]
  S.references = {
    musei_site: [musei + 'casa_di_colombo', 'Musei di Genova · Casa di Colombo, Porta Soprana and the Chiostro di Sant’Andrea',
      'Musei di Genova · Casa di Colombo, Porta Soprana e Chiostro di Sant’Andrea'],
    musei_gate: [musei + 'porta-soprana-0', 'Musei di Genova · Porta Soprana'],
    musei_towers: [musei + 'le-torri', 'Musei di Genova · The towers', 'Musei di Genova · Le torri'],
    musei_inscriptions: [musei + 'lapidi-del-1155', 'Musei di Genova · The 1155 inscriptions', 'Musei di Genova · Lapidi del 1155'],
    musei_shrine: [musei + 'edicola-con-la-madonna', 'Musei di Genova · Shrine with the Madonna', 'Musei di Genova · Edicola con la Madonna'],
    musei_house: [musei + 'casa-di-colombo-0', 'Musei di Genova · Casa di Colombo'],
    musei_interior: [musei + 'interno-casa-di-colombo', 'Musei di Genova · Inside the Casa di Colombo', 'Musei di Genova · Interno casa di Colombo'],
    museo_cloister: [musei + 'chiostro-di-santandrea-0', 'Musei di Genova · Chiostro di Sant’Andrea'],
    fosca_cloister: ['https://fosca.unige.it/Chiesa%20di%20S.%20Andrea', 'Università di Genova, FOSCA · Chiesa di S. Andrea'],
    arcade_photo: [commons + 'Chiostro_Sant_Andrea_SE_Genoa_Sep23_A7C_06583.jpg', 'Wikimedia Commons · Southeast arcade and well', 'Wikimedia Commons · Arcata sud-est e pozzo'],
    piazza: [commons + 'Genova_Piazza_Dante_03.jpg', 'Wikimedia Commons · Gate and façades from Piazza Dante', 'Wikimedia Commons · Porta e facciate da piazza Dante'],
    fosca: ['https://fosca.unige.it/Porta%20Soprana', 'Università di Genova, FOSCA · Porta Soprana'],
    treccani: ['https://www.treccani.it/enciclopedia/domenico-colombo_%28Dizionario-Biografico%29/',
      'Treccani · “Colombo, Domenico”, Dizionario Biografico degli Italiani'],
    ctc: ['https://smart.comune.genova.it/notizie/i-volumi-attraverso-la-carta-tecnica-comunale',
      'Comune di Genova · Carta Tecnica Comunale (CTC) building survey', 'Comune di Genova · Carta Tecnica Comunale (CTC)'],
    ortho: ['https://mappe.comune.genova.it/geonetwork/srv/api/records/c_d969:233b1e19-acbb-4ac1-88dd-d8f053e0c6cd',
      'Comune di Genova · 2021 orthophoto (CC BY 4.0)', 'Comune di Genova · Ortofoto 2021 (CC BY 4.0)'],
    osm_gate: ['https://www.openstreetmap.org/way/187939884', 'OpenStreetMap · Porta Soprana (way 187939884)'],
    osm_house: ['https://www.openstreetmap.org/way/198253017', 'OpenStreetMap · Casa di Cristoforo Colombo (way 198253017)'],
    osm: ['https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors (ODbL) · buildings, roads',
      '© contributori di OpenStreetMap (ODbL) · edifici, strade'],
    commons: [commons + 'Porta_Soprana_Exterior_Genoa_Italy_Sep23_A7C_06579.jpg',
      'Wikimedia Commons · Timothy A. Gonsalves, Porta Soprana from outside (CC BY-SA 4.0)',
      'Wikimedia Commons · Timothy A. Gonsalves, Porta Soprana dall’esterno (CC BY-SA 4.0)'],
    commons_plaque: [commons + 'Plaque_South_Porto_Soprana_Genoa_Sep23_A7C_06590.jpg',
      'Wikimedia Commons · Timothy A. Gonsalves, south inscription (CC BY-SA 4.0)',
      'Wikimedia Commons · Timothy A. Gonsalves, lapide sud (CC BY-SA 4.0)'],
    commons_house: [commons + 'Casa_di_Colombo_Genova_foto_2.jpg',
      'Wikimedia Commons · Ettorre (gregorio), Casa di Colombo (CC BY-SA 4.0)'],
    commons_cloister: [commons + 'Casa_di_Colombo_Chiostro_Genova_foto_1.jpg',
      'Wikimedia Commons · Ettorre (gregorio), the cloister (CC BY-SA 4.0)',
      'Wikimedia Commons · Ettorre (gregorio), il chiostro (CC BY-SA 4.0)']
  };
  // Museum and university sources first, then the city survey and maps, then photographs.
  S.sources = [
    ['musei_site', 'musei_gate', 'fosca', 'ctc', 'ortho', 'osm_gate', 'osm_house', 'osm', 'commons', 'piazza'],
    ['musei_gate', 'fosca', 'musei_towers', 'ctc', 'osm_gate', 'commons'],
    ['musei_inscriptions', 'fosca', 'musei_shrine', 'commons_plaque', 'ctc'],
    ['musei_towers', 'fosca', 'musei_gate', 'ctc', 'commons'],
    ['musei_house', 'treccani', 'ctc', 'osm_house', 'commons_house'],
    ['musei_interior', 'musei_house', 'commons_house'],
    ['musei_house', 'fosca', 'ctc', 'commons_house'],
    ['museo_cloister', 'fosca_cloister', 'arcade_photo', 'musei_site', 'commons_cloister']
  ];

  S.en = {
    acts: ['Porta Soprana', 'Casa di Colombo', 'The cloister'],
    stops: [
      {
        title: 'The eastern approach',
        story: 'Porta Soprana guarded the way into medieval Genoa from the east. Walk up the short pedestrian route towards its two towers. On the way, just outside the old walls, you pass the Casa di Colombo and a cloister moved here from a demolished church.',
        choices: ['The route', 'Two towers', 'Outside the walls'],
        info: ['Drag to look around and scroll or pinch to zoom. In the city survey, the pedestrian area narrows from about 6.5 m to about 4 m.',
          'From this side you see the outer face of the gate: two round towers either side of a pointed arch. Towards the city, the towers are square.',
          'The house and the cloister stand along the climb, outside the 12th-century circuit.'],
        note: 'A short walk, three stops at the gate, three at the house, then the cloister.',
        evidence: 'The Comune survey gives the building outlines. The map uses roof colours sampled from the 2021 orthophoto where available. The surrounding façades are studies based on daylight views of Piazza Dante and the gate. Window spacing, unseen elevations and colours are approximate.'
      },
      {
        title: 'The mid-12th-century walls',
        story: 'In the mid-12th century Genoa built a new circuit of walls. Work on this gate began in 1155 and was finished around 1160–1161. Two towers flank the passage: round on the outer face, square towards the city.',
        choices: ['Outer face', 'City face', 'Tower tops'],
        info: ['Outside the walls, the towers turn curved faces outwards, one on each side of the pointed arch.',
          'Walk round to the city side. Here the towers have flat, square faces, and the arch over the passage is round.',
          'In the city survey the two tower tops are level, at about 59.2 m. Their bases differ by about 1.7 m, so the north tower measures about 31.3 m from base to top and the south tower about 29.7 m.'],
        note: 'Drag to orbit. Scroll or pinch to zoom.',
        evidence: 'The dates follow Musei di Genova and the University of Genoa’s FOSCA record. Sources differ slightly on when the work ended, so “mid-12th century” is the safe summary. Tower outlines and heights come from the Comune’s CTC survey; the heights are survey values, not a detailed survey of the battlements. The tower plans are approximate. The battlements shown are the restored ones.'
      },
      {
        title: 'The 1155 inscriptions',
        story: 'Inside the passage, two original inscriptions dated 1155 are set into the walls, one on each side. Look at the arch as you pass through: it is not the same on both faces.',
        choices: ['Inscriptions', 'Two arches', 'The shrine'],
        info: ['One names the consuls in office when the gate was built and lists Genoa’s campaigns overseas. The other warns: if you bring peace, you may touch these gates; if you seek war, you will retreat sad and defeated.',
          'The outer arch is pointed. The inner arch, towards the city, is round and rests on reused columns of unequal size.',
          'A small shrine holds a painted Madonna by Giovanni Grifo (1869–1935). The painting in place is a copy from 2015; the original is kept in the entrance room of the towers.'],
        note: 'The clear width and height of the opening are not published. The arch in the model is proportioned from photographs.',
        evidence: 'Musei di Genova describes the two original 1155 inscriptions on the inner sides of the passage. FOSCA describes the pointed outer arch, the round inner arch and the reused columns. The size of the opening is an estimate: no reliable measurement is available. The shrine is a present-day feature, not part of the medieval gate.'
      },
      {
        title: 'Restored, not unchanged',
        story: 'Porta Soprana was restored in stages. Alfredo d’Andrade’s work ran from 1882 to 1914; later campaigns continued in the 1930s, until 1935. The battlements on the towers were rebuilt during these works. They are not untouched medieval stone.',
        choices: ['Battlements', 'Masonry', 'Tower access'],
        info: ['The crenellations along the top are a reconstruction from the 1882–1935 restoration. The model labels them as restored work.',
          'Which stones are medieval and which were replaced is not documented in detail. Each tower has a single masonry tone, taken from present-day photographs.',
          'The towers are not generally open to the public. The model shows no route inside them and does not reconstruct their interiors.'],
        note: 'Drag to orbit. Colours are present-day photographic averages, not original surfaces.',
        evidence: 'Musei di Genova and FOSCA describe the restoration and the rebuilt battlements. The museum’s tower page gives 1892 for d’Andrade’s involvement; FOSCA gives 1882. The tower tops come from the CTC survey: 59.194 m (north) and 59.226 m (south), in the survey’s own vertical reference. The boundary between medieval and restored masonry is unknown. Musei di Genova states that the towers are not open to the public; occasional special openings are not a regular visit.'
      },
      {
        title: 'The Colombo family home',
        story: 'Just outside the gate stands the house associated with Christopher Columbus’s childhood. His family lived here from about 1455 to 1470. We don’t know whether he was born here.',
        choices: ['The family', 'Childhood home', 'Look inside'],
        info: ['In 1455 Domenico Colombo’s purchase of a house here was formally recognised, and he moved his home and his workshop into it. The family is documented here from about 1455 to about 1470.',
          'The museum presents the house as the place where Columbus lived as a boy. It does not claim that he was born here, and neither does this guide.',
          'The glass side reveals the shop below and a table upstairs. The furniture shows the museum display, not the family’s belongings. The room layout is an estimate.'],
        note: 'The house stands outside the 12th-century walls, about 52 m east of the gate.',
        evidence: 'Musei di Genova places the Colombo family here from about 1455 to 1470; the Treccani biography of Domenico Colombo records the 1455 purchase. Neither source establishes the birthplace. The footprint (51.9 m², about 10.9 × 4.8 m) and the volume height (8.8 m) come from the Comune’s CTC survey. The roof shape and the rear of the house are estimated. Façade colours are medians from present-day photographs.'
      },
      {
        title: 'Shop, hearth and water',
        story: 'Today the house has two floors. On the ground floor, the room to the right of the entrance is interpreted as the family shop. In the room behind it, the museum points out a hearth, a basin for water and a latrine.',
        choices: ['Shop', 'Rear room', 'Upper floor'],
        info: ['Look through the glass at the counter and panels. They belong to the museum display, not to the Colombo family.',
          'In the rear room the museum identifies a roughly worked stone hearth, a basin for collecting water and a simple latrine. None of these has an established date.',
          'Upstairs, two small rooms may have been used for meals and for sleeping. Their layout in the model is conjectural.'],
        note: 'The glass is a viewing aid. The room layout and furnishings are illustrative.',
        evidence: 'Musei di Genova describes the shop, the hearth, the water basin, the latrine and the two upper rooms. The furnishings on display are the museum’s interpretation, not belongings of the Colombo family. No measured plan is published, so the room layout, the upper floor and the rear wall are conjectural. The model does not date the hearth, the beams or the traces in the walls.'
      },
      {
        title: 'From family house to memory',
        story: 'The house was probably rebuilt after 1684, in the late 17th or 18th century. It was reduced to two floors in the 20th century and is now a small museum.',
        choices: ['The plaque', 'After 1684', 'Two floors'],
        info: ['The light plaque on the façade carries a Latin inscription beginning “NVLLA DOMVS TITVLO DIGNIOR…”. The model shows it as a present-day detail, not part of the 15th-century house.',
          'The present house is probably a reconstruction from after 1684. How much was damaged, and what was rebuilt, is uncertain.',
          'The house was reduced to two floors in the 20th century. The transparent side shows how the rooms may have fitted together.'],
        note: 'The façade mixes pale rubble, reddish brick courses and dark doors, as in present-day photographs.',
        evidence: 'Musei di Genova and L. T. Belgrano (1887) support a reconstruction after 1684. The date of the 20th-century lowering is not established. The plaque follows museum and FOSCA photographs. Colours are photographic medians, not historic pigments.'
      },
      {
        title: 'The relocated cloister',
        story: 'The cloister of Sant’Andrea is not in its original place. Its church was demolished between 1900 and 1906. The cloister was taken down and rebuilt here, about twenty years later.',
        choices: ['The cloister', 'The courtyard', 'The whole site'],
        info: ['Only the lower arcade survives. Count the paired columns between the corner clusters: eleven pairs along each long side and five along each end.',
          'From the well, look up at the slight point of each arch. The original capitals show leaves, scrolls and scenes of daily life. The model simplifies these carvings.',
          'Between 1882 and 1935 the gate was restored and the cloister was moved here. The house was lowered at some point in the 20th century. The group you see today is the result of those changes.'],
        note: 'Drag to orbit. Start again from the eastern approach, or go back to any stop.',
        evidence: 'Musei di Genova records the move. The University of Genoa describes the paired columns and pointed arches. The footprint follows the city survey; the height, capitals and well are approximations based on photographs.'
      }
    ],
    short: ['Approach', 'Walls', 'Inscriptions', 'Restoration', 'House', 'Shop', 'Memory', 'Cloister'],
    stats: [
      [['1155', 'work on the gate begins'], ['≈ 52 m', 'from the gate to the house, on the map']],
      [['1155–c. 1161', 'building the gate'], ['≈ 31 m', 'north tower, base to top (CTC)']],
      [['2', 'inscriptions dated 1155'], ['2', 'arches: pointed outside, round inside']],
      [['1882–1935', 'restoration campaigns'], ['≈ 59.2 m', 'both tower tops (CTC)']],
      [['c. 1455–1470', 'Colombo family home'], ['51.9 m²', 'footprint (CTC)']],
      [['2', 'floors today'], ['2 + 2', 'rooms: interpreted below, conjectural above']],
      [['1684', 'probably rebuilt after this date'], ['2', 'floors since the 20th century']],
      [['1900–1906', 'church of Sant’Andrea demolished'], ['c. 1920s', 'cloister rebuilt here']]
    ],
    pageTitle: 'Porta Soprana & Casa di Colombo · Genova Stories',
    subtitle: 'A 3D guide', brand: 'and Casa di Colombo', home: '← Stories', of: 'of', nextPrefix: 'Next: ',
    walkCta: 'Walk to the gate', walkFinish: 'Skip to the gate',
    mapLabel: 'Site plan · north up', mapCity: 'Walled city', mapOutside: 'Outside the walls', mapOpen: 'Enlarge the site plan', mapClose: 'Shrink the site plan',
    mapSource: 'Comune di Genova · CTC 2018, orthophoto 2021 (CC BY 4.0) · © OpenStreetMap', mapView: 'Your view',
    mapPins: { gate: 'Porta Soprana', house: 'Casa di Colombo', cloister: 'Cloister of Sant’Andrea' },
    canvas: '3D model. Drag to look around; scroll or pinch to zoom.',
    labels: 'Labels', reset: 'Reset view', clean: 'Hide guide', restore: 'Show guide', prev: 'Previous', next: 'Next',
    nav: 'Tour stops', source: 'Sources for this stop', restart: 'Start again from the eastern approach',
    top: 'Go to the cloister', inside: 'Look inside the house', outside: 'Back to the street',
    model: 'Present day · façades approximate', diagram: 'Illustrated view', walking: 'Eastern approach', arrived: 'Porta Soprana',
    exterior: 'House · roof and rear estimated',
    diagramWalk: 'Follow the arrow to the gate, or skip straight there.',
    diagramCutaway: 'Cutaway: room positions follow the museum; sizes and walls are estimated.',
    diagramTop: 'Choose a part of the story, or drag to look around.',
    blocked: 'No clear path · tap the paving',
    moveHint: 'Drag to look around; scroll or pinch to zoom.',
    towersClosed: 'The towers are not generally open to the public. Their interiors are not modelled.',
    notBirthplace: 'Childhood home associated with Columbus, not his recorded birthplace.',
    estimateNote: 'Estimated: proportions from photographs, not from a measured survey.',
    illustrative: 'Illustrative view',
    section: 'Glass cutaway · estimated layout',
    arcade: 'Cloister · estimated proportions',
    levels: {
      measured: 'Measured (city survey)', sourced: 'Documented', estimated: 'Estimated', conjectural: 'Conjectural',
      reconstructed: 'Reconstructed', restored: 'Restored', interpretation: 'Museum interpretation', photo: 'Colour from photographs'
    },
    kinds: {
      walk: 'Walking route', restored_tower: 'Medieval tower, restored 1882–1935', medieval_gate: 'Mid-12th-century gate',
      probable_reconstruction: 'Probably rebuilt after 1684', museum_interpretation: 'Museum interpretation',
      conjectural_domestic_level: 'Conjectural upper floor', relocated_20th_century: 'Moved here in the 20th century',
      present_day_feature: 'Present-day feature', '1882_1935_restoration': 'Rebuilt in the 1882–1935 restoration'
    },
    parts: {
      approach: 'Eastern approach', north_tower: 'North tower', south_tower: 'South tower', gate_passage: 'Gate passage',
      house: 'Casa di Colombo', house_shop: 'Shop (museum interpretation)', house_upper: 'Upper rooms (conjectural)',
      cloister: 'Cloister of Sant’Andrea (moved)', painted_shrine: 'Shrine with the Madonna (2015 copy)',
      battlements: 'Battlements (restored)'
    },
    rooms: {
      house_shop: 'Shop', house_rear_room: 'Rear room',
      house_dining_upper: 'Upper room · meals (conjectural)', house_sleeping_upper: 'Upper room · sleeping (conjectural)'
    },
    roomNotes: {
      house_shop: 'To the right of the entrance. Traditionally interpreted as the family shop.',
      house_rear_room: 'Behind the shop. The museum points out a hearth, a water basin and a latrine; none is securely dated.',
      house_dining_upper: 'One of two small upper rooms, perhaps used for meals. Its layout is conjectural.',
      house_sleeping_upper: 'One of two small upper rooms, perhaps used for sleeping. Its layout is conjectural.'
    },
    pins: {
      outerArch: 'Pointed outer arch', innerArch: 'Round inner arch', columns: 'Reused columns',
      inscriptionNorth: 'Inscription of 1155', inscriptionSouth: 'Inscription of 1155',
      towersClosed: 'Towers · not generally open', battlements: 'Battlements · restored 1882–1935',
      house: 'Casa di Colombo', houseNote: 'Childhood home · birthplace unknown',
      plaque: 'Latin plaque', doors: 'Two dark doors', hearth: 'Hearth (museum interpretation)', water: 'Water basin', latrine: 'Latrine',
      roof: 'Roof (estimated)', rear: 'Rear of the house (estimated)', opening: 'Opening (size estimated)',
      cloister: 'Cloister of Sant’Andrea · moved here', shrine: 'Shrine · 2015 copy', wall: 'City wall (schematic)',
      arcade: 'Paired columns', well: 'Stone well',
      cityside: 'Towards the city', outside: 'Outside the walls', start: 'Start'
    }
  };

  S.it = {
    acts: ['Porta Soprana', 'Casa di Colombo', 'Il chiostro'],
    stops: [
      {
        title: 'Arrivando da levante',
        story: 'Porta Soprana sorvegliava l’ingresso alla Genova medievale per chi arrivava da levante. Sali lungo il breve percorso pedonale verso le due torri. Strada facendo, appena fuori dalle antiche mura, incontri la Casa di Colombo e un chiostro trasferito qui da una chiesa demolita.',
        choices: ['Il percorso', 'Due torri', 'Fuori le mura'],
        info: ['Trascina per guardarti intorno; usa la rotellina o pizzica per avvicinarti. Secondo il rilievo comunale, l’area pedonale si restringe da circa 6,5 m a circa 4 m.',
          'Da questo lato vedi il fronte esterno della porta: due torri tonde ai lati di un arco a sesto acuto. Verso la città, invece, le torri sono squadrate.',
          'La casa e il chiostro si trovano lungo la salita, fuori dalla cinta del XII secolo.'],
        note: 'Una breve passeggiata, tre tappe alla porta, tre alla casa, poi il chiostro.',
        evidence: 'Le sagome degli edifici seguono il rilievo comunale. Dove possibile, la mappa riprende i colori dei tetti dall’ortofoto del 2021. Le facciate circostanti si basano su fotografie diurne di piazza Dante e della porta. La distanza tra le finestre, i prospetti non visibili e i colori sono indicativi.'
      },
      {
        title: 'Le mura del XII secolo',
        story: 'A metà del XII secolo Genova costruì una nuova cinta di mura. I lavori di questa porta iniziarono nel 1155 e si conclusero intorno al 1160–1161. Due torri affiancano il varco: tonde sul fronte esterno, squadrate verso la città.',
        choices: ['Fronte esterno', 'Fronte verso la città', 'Sommità delle torri'],
        info: ['Dall’esterno, le torri presentano due fronti curvi, uno per lato dell’arco a sesto acuto.',
          'Gira verso il lato della città. Qui le torri hanno fronti piani e squadrati, e l’arco sopra il varco è a tutto sesto.',
          'Nel rilievo comunale le sommità delle due torri sono alla stessa quota, circa 59,2 m. Le basi invece differiscono di circa 1,7 m: dalla base alla cima, la torre nord misura circa 31,3 m e quella sud circa 29,7 m.'],
        note: 'Trascina per girare intorno alla porta. Usa la rotella o due dita per lo zoom.',
        evidence: 'Le date seguono Musei di Genova e la scheda FOSCA dell’Università di Genova. Le fonti divergono leggermente sulla fine dei lavori: “metà del XII secolo” è la formula più sicura. Sagome e altezze delle torri vengono dalla CTC; le quote sono valori del rilievo cartografico, non un rilievo di dettaglio della merlatura. Le piante delle torri sono approssimate. La merlatura rappresentata è quella ricostruita nei restauri.'
      },
      {
        title: 'Le lapidi del 1155',
        story: 'Dentro il varco sono murate due lapidi originali del 1155, una per lato. Guarda l’arco mentre passi: non è uguale sulle due facce.',
        choices: ['Lapidi', 'Due archi', 'L’edicola'],
        info: ['Una riporta i nomi dei consoli in carica quando fu costruita la porta ed elenca le imprese genovesi oltremare. L’altra ammonisce: se porti pace puoi toccare queste porte, se cerchi guerra te ne andrai triste e sconfitto.',
          'L’arco esterno è a sesto acuto. Quello interno, verso la città, è a tutto sesto e poggia su colonne di reimpiego diverse tra loro.',
          'Una piccola edicola ospita una Madonna dipinta da Giovanni Grifo (1869–1935). Quella esposta è una copia del 2015; l’originale si trova nel vano d’ingresso alle torri.'],
        note: 'Larghezza e altezza libere del varco non sono pubblicate. Nel modello l’arco è proporzionato sulle fotografie.',
        evidence: 'Musei di Genova descrive le due lapidi originali del 1155 sui lati interni del varco. FOSCA descrive l’arco esterno a sesto acuto, quello interno a tutto sesto e le colonne di reimpiego. Le dimensioni dell’apertura sono stimate: non esiste una misura affidabile. L’edicola è un elemento attuale, non fa parte della porta medievale.'
      },
      {
        title: 'Restaurata, non immutata',
        story: 'Porta Soprana fu restaurata per fasi. I lavori di Alfredo d’Andrade durarono dal 1882 al 1914; altri interventi proseguirono negli anni Trenta, fino al 1935. In quei lavori fu ricostruita la merlatura delle torri: non è pietra medievale intatta.',
        choices: ['Merlatura', 'Muratura', 'Accesso alle torri'],
        info: ['I merli in cima sono una ricostruzione dei restauri del 1882–1935. Nel modello sono indicati come opera di restauro.',
          'Quali pietre siano medievali e quali sostituite non è documentato nel dettaglio. Ogni torre ha un’unica tonalità di muratura, ricavata da fotografie attuali.',
          'Di norma le torri non sono aperte al pubblico. Il modello non mostra percorsi al loro interno e non ne ricostruisce gli ambienti.'],
        note: 'Trascina per girare intorno alla porta. I colori sono medie fotografiche attuali, non le superfici originali.',
        evidence: 'Musei di Genova e FOSCA descrivono il restauro e la merlatura ricostruita. La pagina del museo sulle torri indica il 1892 per l’incarico a d’Andrade; FOSCA indica il 1882. Le sommità delle torri vengono dalla CTC: 59,194 m (nord) e 59,226 m (sud), nel riferimento altimetrico del rilievo. Il confine tra muratura medievale e restaurata non è noto. Musei di Genova precisa che le torri non sono aperte al pubblico; le aperture straordinarie non equivalgono a una visita regolare.'
      },
      {
        title: 'La casa della famiglia Colombo',
        story: 'Appena fuori dalla porta sorge la casa legata all’infanzia di Cristoforo Colombo. La sua famiglia abitò qui dal 1455 circa al 1470. Non sappiamo se Colombo sia nato qui.',
        choices: ['La famiglia', 'L’infanzia', 'Guarda dentro'],
        info: ['Nel 1455 a Domenico Colombo fu riconosciuto formalmente l’acquisto di una casa qui, dove trasferì abitazione e bottega. La famiglia è documentata in questo luogo all’incirca dal 1455 al 1470.',
          'Il museo presenta la casa come il luogo in cui Colombo visse da bambino. Non sostiene che vi sia nato, e nemmeno questa guida.',
          'La parete trasparente rivela la bottega e la tavola al piano superiore. Gli arredi richiamano l’allestimento del museo, non i beni dei Colombo. La disposizione delle stanze è ipotetica.'],
        note: 'La casa si trova fuori dalla cinta del XII secolo, circa 52 m a est della porta.',
        evidence: 'Musei di Genova colloca qui la famiglia Colombo all’incirca dal 1455 al 1470; la biografia di Domenico Colombo della Treccani riporta l’acquisto del 1455. Nessuna delle due fonti stabilisce il luogo di nascita. L’impronta (51,9 m², circa 10,9 × 4,8 m) e l’altezza del volume (8,8 m) vengono dalla CTC. La forma del tetto e il retro della casa sono stimati. I colori della facciata sono valori mediani ricavati da fotografie attuali.'
      },
      {
        title: 'Bottega, focolare e acqua',
        story: 'Oggi la casa ha due piani. Al piano terra, il vano a destra dell’ingresso è interpretato come la bottega di famiglia. Nella stanza retrostante il museo indica un focolare, una vasca per l’acqua e una latrina.',
        choices: ['Bottega', 'Stanza sul retro', 'Piano superiore'],
        info: ['Osserva il bancone e i pannelli attraverso il vetro. Fanno parte dell’allestimento del museo e non appartenevano ai Colombo.',
          'Nella stanza sul retro il museo riconosce un focolare in pietra lavorata rozzamente, una vasca per raccogliere l’acqua e una semplice latrina. Nessuno di questi elementi ha una datazione certa.',
          'Al piano di sopra, due piccole stanze servivano forse per i pasti e per la notte. La loro disposizione nel modello è un’ipotesi.'],
        note: 'La parete di vetro serve solo a mostrare l’interno. La disposizione delle stanze e gli arredi sono indicativi.',
        evidence: 'Musei di Genova descrive la bottega, il focolare, la vasca per l’acqua, la latrina e le due stanze al piano superiore. Gli arredi esposti sono un’interpretazione del museo, non oggetti appartenuti ai Colombo. Non esiste una pianta misurata pubblicata: la disposizione delle stanze, il piano superiore e il muro posteriore sono ipotetici. Il modello non data il focolare, le travi né le tracce nei muri.'
      },
      {
        title: 'Dalla casa alla memoria',
        story: 'La casa fu probabilmente ricostruita dopo il 1684, tra la fine del Seicento e il Settecento. Nel Novecento fu ridotta a due piani. Oggi è un piccolo museo.',
        choices: ['La lapide', 'Dopo il 1684', 'Due piani'],
        info: ['La lapide chiara sulla facciata reca un’iscrizione latina che comincia con “NVLLA DOMVS TITVLO DIGNIOR…”. Nel modello è un dettaglio attuale, non un elemento della casa quattrocentesca.',
          'L’edificio attuale è probabilmente una ricostruzione successiva al 1684. Quanto fosse danneggiato, e che cosa sia stato ricostruito, resta incerto.',
          'Nel Novecento la casa fu ridotta a due piani. La parete trasparente mostra una possibile disposizione delle stanze.'],
        note: 'La facciata alterna pietrame chiaro, corsi di mattoni rossicci e porte scure, come nelle fotografie attuali.',
        evidence: 'Musei di Genova e L. T. Belgrano (1887) indicano una ricostruzione successiva al 1684. La data dell’abbassamento novecentesco non è accertata. La lapide segue le fotografie del museo e di FOSCA. I colori sono valori mediani fotografici, non pigmenti storici.'
      },
      {
        title: 'Il chiostro ricollocato',
        story: 'Il chiostro di Sant’Andrea non si trova nel suo luogo d’origine. La sua chiesa fu demolita tra il 1900 e il 1906. Il chiostro fu smontato e ricostruito qui una ventina d’anni dopo.',
        choices: ['Il chiostro', 'Il cortile', 'L’insieme'],
        info: ['Resta solo l’ordine inferiore del chiostro. Conta le coppie di colonnine tra i gruppi angolari: undici su ciascun lato lungo e cinque su ciascun lato corto.',
          'Dal pozzo, osserva il profilo leggermente ogivale degli archi. Sui capitelli originali sono scolpite foglie, volute e scene di vita quotidiana. Nel modello le decorazioni sono semplificate.',
          'Tra il 1882 e il 1935 la porta fu restaurata e il chiostro trasferito qui. La casa fu abbassata in un momento imprecisato del Novecento. L’insieme che vedi oggi è il risultato di questi interventi.'],
        note: 'Trascina per girare intorno al chiostro. Ricomincia dall’arrivo da levante o torna a una tappa qualsiasi.',
        evidence: 'Musei di Genova documenta il trasferimento. L’Università di Genova descrive le colonnine binate e gli archi leggermente ogivali. La pianta segue il rilievo comunale; altezza, capitelli e pozzo sono ricostruiti in modo indicativo dalle fotografie.'
      }
    ],
    short: ['Arrivo', 'Mura', 'Lapidi', 'Restauro', 'Casa', 'Bottega', 'Memoria', 'Chiostro'],
    stats: [
      [['1155', 'iniziano i lavori della porta'], ['≈ 52 m', 'dalla porta alla casa, in pianta']],
      [['1155–1161 ca.', 'costruzione della porta'], ['≈ 31 m', 'torre nord, dalla base alla cima (CTC)']],
      [['2', 'lapidi datate 1155'], ['2', 'archi: acuto fuori, a tutto sesto dentro']],
      [['1882–1935', 'campagne di restauro'], ['≈ 59,2 m', 'sommità di entrambe le torri (CTC)']],
      [['1455–1470 ca.', 'la casa dei Colombo'], ['51,9 m²', 'impronta a terra (CTC)']],
      [['2', 'piani oggi'], ['2 + 2', 'stanze: interpretate sotto, ipotetiche sopra']],
      [['1684', 'probabile ricostruzione dopo questa data'], ['2', 'piani dal Novecento']],
      [['1900–1906', 'demolizione della chiesa di Sant’Andrea'], ['anni Venti', 'il chiostro è ricostruito qui']]
    ],
    pageTitle: 'Porta Soprana e Casa di Colombo · Genova Stories',
    subtitle: 'Guida in 3D', brand: 'e Casa di Colombo', home: '← Storie', of: 'di', nextPrefix: 'Avanti: ',
    walkCta: 'Cammina fino alla porta', walkFinish: 'Salta alla porta',
    mapLabel: 'Pianta del sito · nord in alto', mapCity: 'Città murata', mapOutside: 'Fuori le mura', mapOpen: 'Ingrandisci la pianta', mapClose: 'Riduci la pianta',
    mapSource: 'Comune di Genova · CTC 2018, ortofoto 2021 (CC BY 4.0) · © OpenStreetMap', mapView: 'La tua vista',
    mapPins: { gate: 'Porta Soprana', house: 'Casa di Colombo', cloister: 'Chiostro di Sant’Andrea' },
    canvas: 'Modello 3D. Trascina per guardarti intorno; scorri o pizzica per lo zoom.',
    labels: 'Etichette', reset: 'Ripristina vista', clean: 'Nascondi guida', restore: 'Mostra guida', prev: 'Indietro', next: 'Avanti',
    nav: 'Tappe', source: 'Fonti della tappa', restart: 'Ricomincia dall’arrivo da levante',
    top: 'Vai al chiostro', inside: 'Guarda dentro la casa', outside: 'Torna in strada',
    model: 'Stato attuale · facciate indicative', diagram: 'Vista illustrata', walking: 'Arrivo da levante', arrived: 'Porta Soprana',
    exterior: 'Casa · tetto e retro ipotetici',
    diagramWalk: 'Segui la freccia fino alla porta o salta direttamente lì.',
    diagramCutaway: 'Spaccato: le stanze seguono il museo; dimensioni e muri sono stimati.',
    diagramTop: 'Scegli una parte del racconto o trascina per guardarti intorno.',
    blocked: 'Passaggio non libero · tocca il selciato',
    moveHint: 'Trascina per guardarti intorno; usa la rotellina o pizzica per avvicinarti.',
    towersClosed: 'Di norma le torri non sono aperte al pubblico. Gli interni non sono ricostruiti.',
    notBirthplace: 'Casa dell’infanzia associata a Colombo, non il suo luogo di nascita documentato.',
    estimateNote: 'Stima: proporzioni ricavate da fotografie, non da un rilievo misurato.',
    illustrative: 'Vista illustrativa',
    section: 'Parete trasparente · pianta ipotetica',
    arcade: 'Chiostro · proporzioni stimate',
    levels: {
      measured: 'Misurato (rilievo comunale)', sourced: 'Documentato', estimated: 'Stimato', conjectural: 'Ipotetico',
      reconstructed: 'Ricostruito', restored: 'Restaurato', interpretation: 'Interpretazione del museo', photo: 'Colore dalle fotografie'
    },
    kinds: {
      walk: 'Percorso a piedi', restored_tower: 'Torre medievale, restaurata tra il 1882 e il 1935', medieval_gate: 'Porta di metà XII secolo',
      probable_reconstruction: 'Probabilmente ricostruita dopo il 1684', museum_interpretation: 'Interpretazione del museo',
      conjectural_domestic_level: 'Piano superiore ipotetico', relocated_20th_century: 'Ricollocato nel Novecento',
      present_day_feature: 'Elemento attuale', '1882_1935_restoration': 'Ricostruita nei restauri del 1882–1935'
    },
    parts: {
      approach: 'Arrivo da levante', north_tower: 'Torre nord', south_tower: 'Torre sud', gate_passage: 'Varco della porta',
      house: 'Casa di Colombo', house_shop: 'Bottega (interpretazione del museo)', house_upper: 'Stanze al piano superiore (ipotesi)',
      cloister: 'Chiostro di Sant’Andrea (ricollocato)', painted_shrine: 'Edicola con la Madonna (copia del 2015)',
      battlements: 'Merlatura (ricostruita)'
    },
    rooms: {
      house_shop: 'Bottega', house_rear_room: 'Stanza sul retro',
      house_dining_upper: 'Stanza superiore · pasti (ipotesi)', house_sleeping_upper: 'Stanza superiore · notte (ipotesi)'
    },
    roomNotes: {
      house_shop: 'A destra dell’ingresso. Tradizionalmente interpretata come la bottega di famiglia.',
      house_rear_room: 'Dietro la bottega. Il museo vi indica un focolare, una vasca per l’acqua e una latrina, nessuno con una datazione certa.',
      house_dining_upper: 'Una delle due piccole stanze al piano di sopra, forse usata per i pasti. La disposizione è un’ipotesi.',
      house_sleeping_upper: 'Una delle due piccole stanze al piano di sopra, forse usata per la notte. La disposizione è un’ipotesi.'
    },
    pins: {
      outerArch: 'Arco esterno a sesto acuto', innerArch: 'Arco interno a tutto sesto', columns: 'Colonne di reimpiego',
      inscriptionNorth: 'Lapide del 1155', inscriptionSouth: 'Lapide del 1155',
      towersClosed: 'Torri · di norma non visitabili', battlements: 'Merlatura restaurata · 1882–1935',
      house: 'Casa di Colombo', houseNote: 'Casa d’infanzia · luogo di nascita incerto',
      plaque: 'Lapide latina', doors: 'Due porte scure', hearth: 'Focolare (secondo il museo)', water: 'Vasca per l’acqua', latrine: 'Latrina',
      roof: 'Tetto (stimato)', rear: 'Retro della casa (stimato)', opening: 'Varco (dimensioni stimate)',
      cloister: 'Chiostro di Sant’Andrea · ricollocato', shrine: 'Edicola · copia del 2015', wall: 'Mura (schema)',
      arcade: 'Colonnine binate', well: 'Pozzo in pietra',
      cityside: 'Verso la città', outside: 'Fuori le mura', start: 'Partenza'
    }
  };
})(PortaSoprana);
