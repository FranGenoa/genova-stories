'use strict';
/* Bilingual dictionary (English + Italiano) for UI chrome, all 14 tour stops,
   5 interactive controls, 3D/OSM callouts, and verified historical sources. */
window.LN_I18N = (function () {
  const sw = (c, t) => '<span class="sw" style="background:' + c + '"></span>' + t;

  const UI = {
    en: {
      pageTitle: 'La Lanterna di Genova in 3D · Genova',
      plateTitle: 'La Lanterna di Genova',
      plateSub: 'a 3D guide',
      plateHome: '← Stories',
      works: 'How it works',
      history: 'History',
      of: 'of',
      pause: 'Pause',
      play: 'Play',
      reset: 'Reset view',
      pins: 'Labels', hideGuide: 'View model only (F)', showGuide: 'Show guide (Esc)',
      language: 'Language', stops: 'Tour stops', map: 'Genoa harbor and La Lanterna',
      offline: 'Map incomplete · schematic coast', localMap: 'Port detail', rangeMap: '25 NM range',
      nextPrefix: 'Next: ',
      endLine: 'End of the tour',
      prevAria: 'Previous stop',
      canvasAria: '3D scene. Drag to rotate, scroll or pinch to zoom.',
      nogl: 'WebGL is unavailable in this browser, so only the written guide is shown.',
      err3d: 'The 3D scene hit an error, so only the written guide is available.'
    },
    it: {
      pageTitle: 'La Lanterna di Genova in 3D · Genova',
      plateTitle: 'La Lanterna di Genova',
      plateSub: 'guida in 3D',
      plateHome: '← Storie',
      works: 'Come funziona',
      history: 'Storia',
      of: 'di',
      pause: 'Pausa',
      play: 'Riprendi',
      reset: 'Ripristina',
      pins: 'Etichette', hideGuide: 'Solo modello (F)', showGuide: 'Mostra guida (Esc)',
      language: 'Lingua', stops: 'Tappe della visita', map: 'Il porto di Genova e la Lanterna',
      offline: 'Mappa parziale · costa indicativa', localMap: 'Dettaglio porto', rangeMap: 'Portata 25 Mn',
      nextPrefix: 'Avanti: ',
      endLine: 'Fine del percorso',
      prevAria: 'Tappa precedente',
      canvasAria: 'Scena 3D. Trascina per ruotare, scorri o pizzica per lo zoom.',
      nogl: 'WebGL non è disponibile in questo browser: viene mostrata solo la guida testuale.',
      err3d: 'La scena 3D ha riscontrato un errore: è disponibile solo la guida testuale.'
    }
  };

  const LABELS = {
    en: {
      // Tower scene
      tw_rock: 'Capo di Faro rock pedestal · 40 m',
      tw_tier1: 'Lower tier · 36 m',
      tw_arms: 'Genoa’s cross · first painted in 1340',
      tw_terrace1: 'Public terrace · 172 steps',
      tw_tier2: 'Upper tier · 33.95 m',
      tw_lantern: 'Lantern · 117 m above the sea',
      tw_corbels: '1543 Renaissance corbelled gallery (mensole)',
      tw_ties: 'Iron tie-rods · 1771',
      tw_plaque: 'Marble prayers against lightning · 18th century',
      tw_rod: 'Lightning conductor · 1778',
      tw_med_tiers: 'Medieval watchtower · three tiers',
      tw_med_fire: 'Signal fire of dried heather (brugo) & broom (brusca)',
      tw_med_road: 'Coastal Via di Francia along Capo di Faro',
      tw_oil_lantern: '1326 olive-oil lantern in Ligurian & Venetian glass',
      tw_prison: 'The tower also served as a prison',
      tw_cross1405: '1405 golden fish & cross atop the cupola',
      tw_briglia: '1507 French Fortezza della Briglia at the foot',
      tw_half: '“Half-tower” after the siege · illustrative line',
      tw_museum: 'Museo della Lanterna (Savoy fortifications · 2004)',
      tw_beacon_today: 'Red aviation light · white maritime flashes',
      // Stairs scene
      st_entry: 'Tower entrance at rock crown · 40 m a.s.l.',
      st_public: '172 masonry steps open to visitors',
      st_t1: 'First panoramic terrace · ~76 m a.s.l.',
      st_navy: '193 upper steps reserved for Marina Militare',
      st_hoist: 'Narrow stairwell service hoist (1956)',
      st_top: '365th step · Lantern watch deck (~110 m a.s.l.)',
      // Lantern scene
      ln_glaze: 'L4 glazing · 3.48 m',
      ln_checker: 'Red-and-white painted cupola',
      ln_old: 'Early rotating Fresnel lens',
      ln_oil: 'Oil flame at the focus',
      ln_optic: 'Rotating OR 700 lens',
      ln_main: 'Main halogen lamp AL 1000 W · 25 NM',
      ln_fir: 'Reserve lamp LABI 100 W · 18 NM',
      ln_drive: 'Electric drive · model turns at 1.5 RPM',
      ln_weight: 'Historic falling-weight clockwork (pre-1970)',
      ln_aero: 'Red flashing aviation beacon',
      ln_plana: 'Fresnel lens on a wheeled carriage · 1840–41',
      // Optics scene
      op_lamp: 'Point source at 350 mm focal point',
      op_bull: 'Central dioptric bull’s-eye (occhio di bue)',
      op_rings: 'Stepped concentric refractive rings',
      op_cata: 'Upper & lower catadioptric reflection prisms',
      op_aero: 'Steep rays redirected toward the horizon',
      op_pairs: '4 panels paired at 45° & 135° → Fl(2) W 20s',
      // Harbor scene
      hb_tower: 'La Lanterna · 117 m focal plane',
      hb_pair1: '45° pair · flashes 5 s apart',
      hb_gap: '135° · 15 s between flash starts',
      hb_diga: 'Diga Foranea breakwater & port mouth',
      hb_range: 'Ship’s bridge · watch for the flash',
      // OSM Map scene
      map_lanterna: 'La Lanterna · #1569',
      map_main: 'Main · 25 NM', map_reserve: 'Reserve · 18 NM',
      map_walk: '800 m Passeggiata della Lanterna (2001)',
      map_ferry: 'Promenade entrance near the ferry terminal',
      map_greci: 'Torre dei Greci · Molo Vecchio area',
      map_diga: 'Diga Foranea (Outer Breakwater)',
      map_airport: 'Genoa Cristoforo Colombo Airport',
      map_sanbenigno: 'Quarried San Benigno hill (late 1920s–30s)',
      map_porta: 'Porta Nuova · façade rotated 90° in 1935',
      map_piers: '1920s–30s Sampierdarena reclaimed piers'
    },
    it: {
      // Tower scene
      tw_rock: 'Scoglio di Capo di Faro · 40 m',
      tw_tier1: 'Primo tronco · 36 m',
      tw_arms: 'Croce di Genova · dipinta dal 1340',
      tw_terrace1: 'Terrazza pubblica · 172 gradini',
      tw_tier2: 'Secondo tronco · 33,95 m',
      tw_lantern: 'Lanterna · 117 m sul mare',
      tw_corbels: 'Ballatoio rinascimentale su mensole (1543)',
      tw_ties: 'Chiavarde in ferro · 1771',
      tw_plaque: 'Preghiere contro i fulmini su marmo · XVIII secolo',
      tw_rod: 'Parafulmine · 1778',
      tw_med_tiers: 'Torre medievale · tre tronchi merlati',
      tw_med_fire: 'Fuochi di segnalazione con erica (brugo) e ginestra (brusca)',
      tw_med_road: 'Antica Via di Francia lungo Capo di Faro',
      tw_oil_lantern: 'Lanterna a olio d’oliva del 1326 (vetri liguri e veneziani)',
      tw_prison: 'La torre fu anche una prigione',
      tw_cross1405: 'Pesce e croce dorata sulla cupola (1405)',
      tw_briglia: 'Forte francese della Briglia ai piedi della torre (1507)',
      tw_half: '“Mezza torre” dopo l’assedio · linea indicativa',
      tw_museum: 'Museo della Lanterna (fortificazioni sabaude · 2004)',
      tw_beacon_today: 'Fanale rosso per gli aerei · lampi bianchi per le navi',
      // Stairs scene
      st_entry: 'Ingresso alla base della torre · 40 m s.l.m.',
      st_public: '172 gradini in muratura aperti ai visitatori',
      st_t1: 'Prima terrazza panoramica · ~76 m s.l.m.',
      st_navy: '193 gradini superiori riservati alla Marina Militare',
      st_hoist: 'Montacarichi nella tromba delle scale (1956)',
      st_top: '365° gradino · Piano di guardia lanterna (~110 m s.l.m.)',
      // Lantern scene
      ln_glaze: 'Vetrata L4 · 3,48 m',
      ln_checker: 'Cupola dipinta di bianco e rosso',
      ln_old: 'Prima ottica rotante di Fresnel',
      ln_oil: 'Fiamma a olio nel fuoco della lente',
      ln_optic: 'Ottica rotante OR 700',
      ln_main: 'Lampada alogena principale AL 1000 W · 25 Mn',
      ln_fir: 'Lampada di riserva LABI 100 W · 18 Mn',
      ln_drive: 'Motore elettrico · modello a 1,5 giri/min',
      ln_weight: 'Meccanismo a orologeria con peso motore (prima del 1970)',
      ln_aero: 'Fanale rosso intermittente per gli aerei',
      ln_plana: 'Ottica di Fresnel su carro a ruote · 1840–41',
      // Optics scene
      op_lamp: 'Sorgente puntiforme nel fuoco a 350 mm',
      op_bull: 'Occhio di bue diottrico centrale',
      op_rings: 'Anelli concentrici a gradini (rifrazione)',
      op_cata: 'Prismi catadiottrici superiori e inferiori',
      op_aero: 'Raggi inclinati deviati verso l’orizzonte',
      op_pairs: '4 pannelli accoppiati a 45° e 135° → Fl(2) W 20s',
      // Harbor scene
      hb_tower: 'La Lanterna · piano focale 117 m s.l.m.',
      hb_pair1: 'Pannelli a 45° → 2 lampi a 5 s di distanza',
      hb_gap: '135° · 15 s tra gli inizi dei lampi',
      hb_diga: 'Diga Foranea e imboccatura del porto',
      hb_range: 'Plancia · osserva il lampo',
      // OSM Map scene
      map_lanterna: 'La Lanterna · n. 1569',
      map_main: 'Principale · 25 Mn', map_reserve: 'Riserva · 18 Mn',
      map_walk: 'Passeggiata della Lanterna · 800 m (2001)',
      map_ferry: 'Inizio passeggiata presso il Terminal Traghetti',
      map_greci: 'Torre dei Greci · zona del Molo Vecchio',
      map_diga: 'Diga Foranea del Porto di Genova',
      map_airport: 'Aeroporto di Genova Cristoforo Colombo',
      map_sanbenigno: 'Colle di San Benigno sbancato (anni ’20–’30)',
      map_porta: 'Porta Nuova · facciata ruotata di 90° nel 1935',
      map_piers: 'Nuovi moli di Sampierdarena (anni ’20–’30)'
    }
  };

  /* 5 interactive hands-on controls across Act I */
  const CONTROLS = {
    en: {
      masonry: {
        aria: 'Masonry inspection mode',
        opts: [
          ['exterior', 'Exterior'],
          ['cutaway', 'Cutaway'],
          ['lightning', 'Lightning rod']
        ],
        notes: [
          'Look beneath each terrace. Two rows of projecting stone brackets carry the gallery beyond the face of the wall.',
          'The section reveals the stairwell. The orange bars show how iron ties, added in 1771, hold opposite walls together.',
          'Look above the first terrace for marble prayers against lightning. In 1778 the tower gained a lightning conductor. The orange line illustrates its path to earth.'
        ],
        m1: 'Tower height (m)',
        m2: 'Focal plane (m a.s.l.)'
      },
      stairs: {
        aria: 'Stairwell climb mode',
        opts: [
          ['visitor', 'Visitor climb (steps 1 → 172)', 'Follow the 36 m lower tier to the panoramic terrace. The path and elevations are schematic.'],
          ['navy', 'Marina Militare ascent (172 → 365)', 'Restricted upper tier climb alongside the narrow 1956 stairwell hoist to the lantern watch deck.']
        ],
        m1: 'Current step',
        m2: 'Elevation (m a.s.l.)'
      },
      lantern: {
        aria: 'Lantern lamp and rotation drive mode',
        opts: [
          ['main', 'Main 1,000 W'],
          ['reserve', 'Reserve 100 W'],
          ['weight', 'Pre-1970 drive']
        ],
        notes: [
          'The lamp stays still. The motor turns the Fresnel panels around it, sweeping four beams across the water.',
          'The Navy lists a 100 W LABI reserve lamp with an 18 NM nominal range. The cutaway shows it in the same position for comparison, not as a literal changeover mechanism.',
          'A descending weight turns the gears. A clockwork drive like the one in the museum could run for about seven hours on one winding. The model speeds up the weight’s descent.'
        ],
        speed: 'Model rotation speed', turn: 'One revolution',
        m1: 'Lamp power',
        m2: 'Nominal range'
      },
      optics: {
        aria: 'Fresnel optical physics demonstration',
        opts: [
          ['bare', 'Bare lamp'],
          ['dioptric', 'Dioptric rings'],
          ['full', 'Full Fresnel']
        ],
        notes: [
          'The rays spread out from the bulb. Follow one of the steep rays as you add the glass, one section at a time.',
          'Adding the central bull’s-eye and stepped concentric dioptric rings refracts mid-angle rays into a tight horizontal beam at 350 mm focal distance.',
          'The upper and lower prisms redirect steep rays by refraction and internal reflection. This diagram shows one panel; four panels turn together in the lantern.'
        ],
        m1: 'Rays redirected in diagram',
        m2: 'Focal distance'
      },
      signal: {
        aria: 'Offshore signal timing view',
        opts: [
          ['realtime', 'Real-time 1×'],
          ['fast', 'Inspect 4×'],
          ['haze', 'Reserve 18 NM']
        ],
        notes: [
          'Watch the ship’s bridge as the beams sweep past. The clock shows two 20-second cycles per 40-second turn of the model.',
          'At 4× speed, one cycle takes five seconds to watch. The clock still shows signal time: 5 seconds between the first two flash starts, then 15 to the next pair.',
          'The 100 W reserve lamp has an 18 NM nominal range. The model keeps the same timing for comparison. Haze and beam lengths are illustrative.'
        ],
        m1: 'Cycle clock (s)',
        m2: 'Beam at ship',
        flashOn: 'FLASH',
        flashOff: 'DARK'
      }
    },
    it: {
      masonry: {
        aria: 'Modalità ispezione muratura',
        opts: [
          ['exterior', 'Esterno'],
          ['cutaway', 'Sezione'],
          ['lightning', 'Parafulmine']
        ],
        notes: [
          'Guarda sotto le terrazze: due ordini di mensole in pietra sostengono i ballatoi oltre il filo delle pareti.',
          'La sezione rivela la scala interna. Le barre arancioni mostrano come le chiavarde in ferro del 1771 collegano le pareti opposte.',
          'Sopra la prima terrazza cerca le preghiere contro i fulmini incise nel marmo. Nel 1778 la torre fu dotata di parafulmine. La linea arancione ne illustra il percorso verso terra.'
        ],
        m1: 'Altezza torre (m)',
        m2: 'Piano focale (m s.l.m.)'
      },
      stairs: {
        aria: 'Modalità salita scale',
        opts: [
          ['visitor', 'Salita visitatori (gradini 1 → 172)', 'Segui i 36 m del primo tronco fino alla terrazza panoramica. Il percorso e le quote sono indicativi.'],
          ['navy', 'Salita Marina Militare (172 → 365)', 'Secondo tronco riservato, affiancato dal montacarichi del 1956 fino al piano della lanterna.']
        ],
        m1: 'Gradino attuale',
        m2: 'Quota (m s.l.m.)'
      },
      lantern: {
        aria: 'Modalità lampada e rotazione lanterna',
        opts: [
          ['main', 'Principale 1000 W'],
          ['reserve', 'Riserva 100 W'],
          ['weight', 'Peso pre-1970']
        ],
        notes: [
          'La lampada resta ferma. Il motore le fa ruotare attorno i pannelli di Fresnel, proiettando quattro fasci sul mare.',
          'La Marina indica una lampada di riserva LABI da 100 W con portata nominale di 18 Mn. Per confronto il modello la mostra nella stessa posizione, senza riprodurre il meccanismo di commutazione.',
          'Un peso scende e muove gli ingranaggi. Un sistema a orologeria come quello esposto al museo poteva funzionare per circa sette ore con una carica. Nel modello la discesa è accelerata.'
        ],
        speed: 'Velocità del modello', turn: 'Un giro completo',
        m1: 'Potenza lampada',
        m2: 'Portata nominale'
      },
      optics: {
        aria: 'Dimostrazione ottica lente di Fresnel',
        opts: [
          ['bare', 'Lampada nuda'],
          ['dioptric', 'Anelli diottrici'],
          ['full', 'Fresnel completa']
        ],
        notes: [
          'I raggi si allontanano dalla lampada in tutte le direzioni. Segui un raggio inclinato mentre aggiungi le sezioni della lente.',
          'L’occhio di bue centrale e gli anelli diottrici concentrici rifrangono i raggi intermedi in un fascio orizzontale dal fuoco di 350 mm.',
          'I prismi superiori e inferiori deviano i raggi inclinati per rifrazione e riflessione interna. Lo schema mostra un pannello; nella lanterna ne ruotano quattro insieme.'
        ],
        m1: 'Raggi deviati nello schema',
        m2: 'Distanza focale'
      },
      signal: {
        aria: 'Vista temporizzazione segnale dal mare',
        opts: [
          ['realtime', 'Tempo reale 1×'],
          ['fast', 'Ispezione 4×'],
          ['haze', 'Riserva 18 Mn']
        ],
        notes: [
          'Osserva la plancia della nave al passaggio dei fasci. Il modello compie due cicli di 20 secondi per ogni giro di 40 secondi.',
          'A velocità 4× un ciclo dura cinque secondi sullo schermo. Il cronometro indica il tempo del segnale: 5 secondi tra gli inizi dei due lampi, poi 15 fino alla coppia successiva.',
          'La lampada di riserva da 100 W ha una portata nominale di 18 Mn. Per confronto il modello mantiene lo stesso ritmo. Foschia e lunghezza dei fasci sono illustrative.'
        ],
        m1: 'Ciclo (s)',
        m2: 'Luce vista dalla nave',
        flashOn: 'LAMPO',
        flashOff: 'BUIO'
      }
    }
  };

  const museum = 'https://www.museidigenova.it/it/';
  const navy = 'https://www.marina.difesa.it/cosa-facciamo/per-la-difesa-sicurezza/fari/';
  const references = {
    monument: [museum + 'complesso-monumentale-della-lanterna', 'Museo della Lanterna · Tower and visitor access', 'Museo della Lanterna · Torre e visita'],
    history: [museum + 'faro-di-genova-dal-1128', 'Museo della Lanterna · History', 'Museo della Lanterna · Storia'],
    plaques: [museum + 'le-targhe-marmo-con-le-preghiere-di-fine-700-contro-i-fulmini', 'Museo della Lanterna · Marble plaques', 'Museo della Lanterna · Targhe in marmo'],
    optics: [museum + 'le-sale-dei-fari-e-dei-fanali', 'Museo della Lanterna · Optics and clockwork', 'Museo della Lanterna · Fari e fanali'],
    walk: [museum + 'la-passeggiata-della-lanterna', 'Museo della Lanterna · Promenade', 'Museo della Lanterna · Passeggiata'],
    gate: [museum + 'la-porta-nuova-della-lanterna', 'Museo della Lanterna · Porta Nuova'],
    archive: [museum + 'lanterna', 'Musei di Genova · Centro DOCSAI'],
    dimensions: ['https://www.lanternadigenova.com/', 'Amici della Lanterna · Dimensions', 'Amici della Lanterna · La Lanterna in cifre'],
    chronology: ['https://www.lanternadigenova.com/storia/', 'Amici della Lanterna · Chronology', 'Amici della Lanterna · Cronologia'],
    register: [navy + 'Pagine/1569.aspx', 'Marina Militare · Genova Faro № 1569'],
    service: [navy + 'storia/Pagine/default.aspx', 'Marina Militare · Lighthouse service', 'Marina Militare · Servizio Fari'],
    range: ['https://www.iala.int/wiki/dictionary/index.php/Nominal_Range', 'IALA · Nominal range', 'IALA · Portata nominale'],
    city: ['https://smart.comune.genova.it/comunicati-stampa-articoli/lighthouses-routes-networks-and-connections-alla-lanterna', 'Comune di Genova · Museum and 2024 IALA award', 'Comune di Genova · Museo e premio IALA 2024'],
    keepers: ['https://www.lhdigest.com/Digest/StoryPage.cfm?StoryKey=3161', 'Lighthouse Digest · Antonio Colombo'],
    secondary: ['https://it.wikipedia.org/wiki/Lanterna_di_Genova', 'Wikipedia (IT) · Supplementary details', 'Wikipedia · Approfondimenti']
  };
  const stopSources = {
    overview: ['monument', 'dimensions', 'register'],
    masonry: ['monument', 'plaques', 'dimensions'],
    stairs: ['monument', 'dimensions', 'secondary'],
    lantern: ['optics', 'register', 'secondary'],
    fresnel: ['optics', 'register', 'secondary'],
    signal: ['optics', 'register', 'secondary'],
    reach: ['monument', 'walk', 'register', 'range', 'secondary'],
    h1128: ['history', 'archive'],
    h1326: ['history', 'chronology', 'keepers', 'secondary'],
    h1543: ['monument', 'history', 'archive', 'chronology', 'secondary'],
    h1778: ['plaques', 'chronology'],
    h1840: ['history', 'optics', 'service', 'secondary'],
    h1930: ['gate', 'archive', 'secondary'],
    today: ['monument', 'walk', 'optics', 'city', 'secondary']
  };

  function sources(id, lang) {
    const en = lang === 'en';
    const heading = en ? 'Sources for this stop' : 'Fonti della tappa';
    const links = stopSources[id].map(key => {
      const [url, english, italian = english] = references[key];
      const href = key === 'monument' && en ? 'https://www.museidigenova.it/en/museum-lighthouse-la-lanterna' : url;
      return `<li><a href="${href}" target="_blank" rel="noopener">${en ? english : italian}</a></li>`;
    });
    const note = id === 'overview' ? (en
      ? '<p>The model uses the museum’s 77 m tower height. The Navy lists 76 m for the tower and 117 m for the light above sea level. See Harbor reach for the difference between reach and nominal range.</p>'
      : '<p>Il modello segue la scheda del museo: 77 m di torre. La Marina indica 76 m per la torre e 117 m per la luce sul mare. La tappa “Portata e porto” distingue la distanza raggiunta dalla portata nominale.</p>') : '';
    return `<details class="src"><summary>${heading}</summary>${note}<ul>${links.join('')}</ul></details>`;
  }

  /* All 14 stops — Act I (7 How It Works) + Act II (7 History) */
  const STOPS_COPY = {
    en: {
      overview: {
        short: 'Overview',
        title: 'The sentinel of Capo di Faro',
        body: '<p>By day, look for the red cross of Genoa on the stone tower. By night, count <strong>two white flashes</strong>, five seconds apart. Both tell sailors they are approaching the same port.</p>' +
              '<p>Rebuilt in <strong>1543</strong>, La Lanterna rises <strong>77 metres</strong> from a rocky spur at Capo di Faro. Its light still sweeps the Ligurian Sea, <strong>117 metres above the water</strong>.</p>' +
              '<p class="hint">Drag to orbit · Scroll or pinch to zoom<br>Shift + drag to move up or down<br>F for model only · L for Italian</p>',
        stats: [
          ['77 m', 'Tower height · Museo della Lanterna'],
          ['117 m', 'Summit above sea level, including 40 m of rock'],
          ['172 steps', 'Public climb · 365 steps in all'],
          ['Up to 57 km', 'Light reach reported by the museum']
        ]
      },
      masonry: {
        short: 'Two tiers',
        title: 'Two square prisms built to endure',
        body: '<p>Look up from the base of the tower rebuilt in <strong>1543</strong>. The lower square shaft rises <strong>36 m</strong> and bears Genoa’s red cross. Above the first terrace, the narrower shaft rises another <strong>33.95 m</strong>.</p>' +
              '<p>Stone corbels (<em>mensole</em>) support the galleries. Inside, iron ties from <strong>1771</strong> brace the masonry. A copper conductor added in <strong>1778</strong> gives lightning a path to ground.</p>',
        stats: [
          ['36.00 m', 'Lower square tier height'],
          ['33.95 m', 'Upper square tier height'],
          ['7.05 m', 'Lantern including cupola'],
          ['1771 / 1778', 'Iron ties & lightning conductor']
        ]
      },
      stairs: {
        short: '365 steps',
        title: 'One step for every day of the year',
        body: '<p>The climb starts <strong>40 metres</strong> above sea level. In this schematic cutaway, the steps change colour where the public route ends.</p>' +
              '<p>Visitors can climb the first <strong>172 steps</strong> to the lower panoramic terrace (~76 m a.s.l.) for a 360° sweep across the port, the 17th-century walls, and Portofino. The upper <strong>193 steps</strong> belong to the <strong>Marina Militare</strong>, supplemented since 1956 by a slim service hoist threaded inside the stairwell.</p>',
        stats: [
          ['172 steps', 'Open to visitors (1st panoramic terrace)'],
          ['193 steps', 'Upper tier reserved for Marina Militare'],
          ['365 total', 'Continuous internal masonry staircase'],
          ['1956', 'Narrow stairwell service hoist installed']
        ]
      },
      lantern: {
        short: 'The lantern',
        title: 'A glass crown 117 metres above the waves',
        body: '<p>Under the <strong>red-and-white cupola</strong>, a ring of glass <strong>3.48 metres</strong> high encloses the lantern room. This cutaway opens the front of the four-metre drum and enlarges the moving parts.</p>' +
              '<p>The <strong>OR 700</strong> optic rotates around a stationary <strong>1,000 W lamp</strong>. The Navy lists nominal ranges of <strong>25 nautical miles</strong> for the main lamp and <strong>18</strong> for the 100 W reserve. An electric motor took over from the weight-driven mechanism in <strong>1970</strong>.</p>',
        stats: [
          ['Ø 4.0 m', 'Circular L4 lantern room (3.48 m glass)'],
          ['1,000 W', 'Main AL halogen lamp (120 V · 25 NM)'],
          ['100 W', 'LABI reserve lamp (18 NM)'],
          ['1.5 RPM', 'Model speed · 40 s per full turn']
        ]
      },
      fresnel: {
        short: 'Fresnel optics',
        title: 'How a lens gathers light',
        body: '<p>A bare lamp sends light in many directions. Augustin-Jean Fresnel arranged <strong>concentric stepped rings</strong> around a central bull’s-eye. Each ring bends light toward the beam without the weight of a thick, solid lens.</p>' +
              '<p>In this simplified section, the rings refract the gold rays. Prisms above and below redirect steeper rays by internal reflection. Follow the blue paths: they leave parallel to the gold ones. The meter shows how many illustrated rays turn, not optical efficiency.</p>',
        stats: [
          ['350 mm', 'Focal distance of the OR 700 optic'],
          ['4 panels', 'Paired asymmetrically at 45° and 135°'],
          ['Dioptric', 'Central bull’s-eye + stepped refractive rings'],
          ['Catadioptric', 'Prisms using total internal reflection']
        ]
      },
      signal: {
        short: 'The signal',
        title: 'Two white flashes every twenty seconds',
        body: '<p>At night a mariner identifies a port by its <strong>light characteristic</strong>—never just its brightness. Genoa’s official signature (Marina Militare <strong>#1569</strong>, Admiralty <strong>E1206</strong>) is <strong>Fl(2) W 20s</strong>: two brief white flashes <strong>5 seconds apart</strong>, repeated every <strong>20 seconds</strong>.</p>' +
              '<p>In the model, four panels alternate at intervals of <strong>45°</strong> and <strong>135°</strong>. One turn takes <strong>40 seconds</strong>, so successive flashes start 5 and 15 seconds apart. The simulation uses <code>0.25 s ON · 4.75 s OFF · 0.25 s ON · 14.75 s OFF</code>.</p>',
        stats: [
          ['Fl(2) W 20s', 'Official characteristic (#1569 · E1206)'],
          ['0.25 s', 'Flash duration in the simulation'],
          ['45° / 135°', '1 : 3 panel geometry = 5 s / 15 s spacing'],
          ['40 s / turn', 'Two full 20 s cycles per 360° revolution']
        ]
      },
      reach: {
        short: 'Harbor reach',
        title: 'Guiding ships across the Ligurian Gulf',
        body: '<p>La Lanterna marked the western side of Genoa’s historic harbor. Across the basin, a second medieval light stood on the <strong>Torre dei Greci</strong> at Molo Vecchio.</p>' +
              '<p>The Museo della Lanterna describes light reaching <strong>up to 57 km</strong>. The Navy lists a different measure: <strong>nominal range</strong>, calculated for 10 nautical miles of meteorological visibility. Select <strong>25 NM range</strong> to compare the lamps. These arcs are not navigation sectors or guarantees of visibility.</p>' +
              '<p class="hint">The line sketches the roughly 800 m promenade near the ferry terminal.</p>',
        after: '<ul class="legend">' +
               '<li>' + sw('var(--crimson)', 'Walk / main range') + '</li>' +
               '<li>' + sw('var(--navy)', 'Port / reserve range') + '</li>' +
               '</ul>',
        stats: [
          ['Up to 57 km', 'Light reach · museum'],
          ['~800 m', 'Passeggiata della Lanterna (2001)'],
          ['25 NM', 'Main · 46.3 km nominal'],
          ['18 NM', 'Reserve · 33.3 km nominal']
        ]
      },

      /* Act II — History */
      h1128: {
        short: 'c. 1128',
        title: 'Bonfires of heather on Capo di Faro',
        body: '<p>A watchtower stood on <strong>Capo di Faro</strong> by the 12th century. Tradition gives <strong>1128</strong> as its founding year, but its exact date is unknown. This reconstruction follows accounts of <strong>three crenellated tiers</strong> overlooking the coastal road.</p>' +
              '<p>By day, lookouts watched for approaching ships. At night, keepers lit bundles of dried heather (<em>brugo</em>) or broom (<em>brusca</em>) to mark the harbor entrance. A levy on arriving ships helped pay for the fire.</p>',
        stats: [
          ['1128', 'Traditional foundation of the first tower'],
          ['3 tiers', 'Original medieval crenellated profile'],
          ['Brugo & brusca', 'Dried heather & broom signal fires'],
          ['Harbor levy', 'Helped fund the signal fires']
        ]
      },
      h1326: {
        short: '1326–1449',
        title: 'Olive oil, a red cross, and Columbus’s uncle',
        body: '<p>Ghibellines damaged the tower’s foundations in <strong>1318</strong>. Genoa reinforced them and dug a defensive ditch in 1321. In <strong>1326</strong> the tower gained its <strong>first olive-oil lantern</strong>, with glass made by Ligurian and Venetian artisans. In <strong>1340</strong> Evangelista di Milano painted <strong>Genoa’s red cross</strong> high on the lower tier so sailors could recognise the city by day.</p>' +
              '<p>A drawing on the cover of a <strong>1371</strong> port register shows the medieval tower. The register recorded oil, glass and keepers’ appointments. In <strong>1449</strong>, one of those keepers was <strong>Antonio Colombo</strong>, an uncle of Christopher Columbus.</p>',
        stats: [
          ['1326', 'First olive-oil lantern with glass panes'],
          ['1340', 'Genoa coat of arms painted as daymark'],
          ['1371', 'Tower drawn on a port register'],
          ['1449', 'Antonio Colombo appointed keeper']
        ]
      },
      h1543: {
        short: '1507–1543',
        title: 'Siege of the Briglia & Renaissance rebirth',
        body: '<p>In <strong>1507</strong> Louis XII ordered the <strong>Fortezza della Briglia</strong> beside the lighthouse. During the siege, Genoese rebels struck the tower too. The museum dates its destruction to <strong>1514</strong>. The “half-tower” (<em>mezza torre</em>) stood dark for nearly thirty years.</p>' +
              '<p>In <strong>1543</strong> the Banco di San Giorgio financed the rebuilding under Doge Andrea Centurione. The new lantern had oak staves clad in copper and lead. The model shows the rebuilt tower alongside the earlier fort to explain the damage.</p>',
        stats: [
          ['1507', 'Louis XII builds Fortezza della Briglia'],
          ['1514', 'The medieval tower partially destroyed'],
          ['1543', 'Rebuilt in present two-tier Renaissance form'],
          ['600 nails', 'Secured the metal cladding']
        ]
      },
      h1778: {
        short: '1684–1778',
        title: 'Bombardment, iron ties, and taming lightning',
        body: '<p>The French bombardment of <strong>1684</strong> shattered the lantern glass. Keepers made temporary repairs. In <strong>1692</strong> another row of panes was added.</p>' +
              '<p>In <strong>1771</strong> iron ties were fitted to hold the walls together. Around the same time, marble prayers against lightning were installed on all four faces above the first terrace. In <strong>1778</strong> the tower gained a lightning conductor.</p>',
        stats: [
          ['1684 / 1692', 'Broken glass, then an extra row of panes'],
          ['1771', 'Internal iron tie-rods (chiavarde) added'],
          ['4 faces', 'Marble prayers above the terrace'],
          ['1778', 'Lightning conductor installed']
        ]
      },
      h1840: {
        short: '1840–1936',
        title: 'From Fresnel’s chariot to electric power',
        body: '<p>The museum dates the <strong>rotating Fresnel system</strong> to <strong>1840</strong>. It entered service on 15 January 1841. In this reconstruction, a wheeled carriage supports the glass while a descending weight drives the gears.</p>' +
              '<p>Acetylene followed in <strong>1898</strong> and pressurised petroleum in <strong>1905</strong>. A 1910 decree transferred the lighthouse service to the <strong>Regia Marina</strong>, effective <strong>1 July 1911</strong>. Genoa’s light went electric in <strong>1936</strong>.</p>',
        stats: [
          ['1840 / 1841', 'Rotating optic built / put into service'],
          ['1898 / 1905', 'Acetylene gas & pressurised petroleum'],
          ['1 July 1911', 'Lighthouse service passes to the Royal Navy of Italy'],
          ['1936', 'Modern electrification completed']
        ]
      },
      h1930: {
        short: '1920s–1956',
        title: 'A vanished hill and a post-war renewal',
        body: '<p>The lighthouse stayed put. The shoreline moved. As the port expanded west in the <strong>1920s and 1930s</strong>, much of the <strong>San Benigno</strong> headland was quarried away and new quays extended into the sea at Sampierdarena.</p>' +
              '<p>In <strong>1935</strong> workers saved the façade of Agostino Chiodo’s <strong>Porta Nuova</strong> (1828–31), turning it 90° as they reassembled it nearby. After wartime damage, the <strong>1956</strong> refit replaced the lantern and rotating optic and added emergency power and a service hoist.</p>',
        after: '<ul class="legend">' +
               '<li>' + sw('var(--crimson)', 'Quarried hill') + '</li>' +
               '<li>' + sw('var(--navy)', 'Reclaimed piers') + '</li>' +
               '<li>' + sw('var(--brass)', 'Gate relocation') + '</li>' +
               '</ul><p class="hint">Historical outlines are approximate.</p>',
        stats: [
          ['1920s–30s', 'San Benigno hill quarried for new piers'],
          ['1935', 'Porta Nuova façade moved & rotated 90°'],
          ['World War II', 'Air raids damaged the lighthouse'],
          ['1956', 'New lantern, optic, generator & hoist']
        ]
      },
      today: {
        short: 'Today',
        title: 'IALA Lighthouse of the Year & living emblem',
        body: '<p>In <strong>1970</strong> an electric motor took over the rotation of the optic. A red light on the cupola warns aircraft. The <strong>promenade</strong> opened in <strong>2001</strong>, and the <strong>Museo della Lanterna</strong> was set up inside the fortifications in <strong>2004</strong>.</p>' +
              '<p>In <strong>2024</strong>, IALA named Genoa’s beacon <strong>Heritage Lighthouse of the Year</strong>. Nearly nine centuries after the first heather bonfires on Capo di Faro, its twin white flashes every twenty seconds still welcome every vessel—and every Genoese—home.</p>',
        stats: [
          ['1970', 'Electric rotation drive'],
          ['2001 / 2004', 'Passeggiata & Museo della Lanterna'],
          ['2024', 'IALA Heritage Lighthouse of the Year'],
          ['172 steps', 'Public climb to the first terrace']
        ]
      }
    },
    it: {
      overview: {
        short: 'Panoramica',
        title: 'La sentinella di Capo di Faro',
        body: '<p>Di giorno cerca la croce rossa di Genova sulla torre di pietra. Di notte conta <strong>due lampi bianchi</strong> a cinque secondi di distanza. Entrambi i segnali annunciano ai naviganti lo stesso porto.</p>' +
              '<p>Ricostruita nel <strong>1543</strong>, la Lanterna si innalza per <strong>77 metri</strong> sullo sperone roccioso di Capo di Faro. La sua luce attraversa ancora il Mar Ligure a <strong>117 metri sul livello del mare</strong>.</p>' +
              '<p class="hint">Trascina per ruotare · Scorri o pizzica per lo zoom<br>Maiusc + trascina per salire o scendere<br>F per il solo modello · L per l’inglese</p>',
        stats: [
          ['77 m', 'Altezza della torre · Museo della Lanterna'],
          ['117 m', 'Sommità sul mare, inclusi 40 m di scoglio'],
          ['172 gradini', 'Aperti al pubblico · 365 in tutto'],
          ['Fino a 57 km', 'Distanza raggiunta dalla luce secondo il museo']
        ]
      },
      masonry: {
        short: 'Due tronchi',
        title: 'Due prismi quadrati per sfidare i secoli',
        body: '<p>Guarda la torre ricostruita nel <strong>1543</strong> dal basso verso l’alto. Il primo tronco quadrato, con lo stemma crociato di Genova, misura <strong>36 m</strong>. Sopra la prima terrazza il secondo tronco, più snello, sale per altri <strong>33,95 m</strong>.</p>' +
              '<p>Ogni tronco termina con un ballatoio sorretto da <strong>mensole</strong> in pietra. Le chiavarde in ferro del <strong>1771</strong> collegano le pareti, mentre il parafulmine del <strong>1778</strong> conduce le scariche a terra.</p>',
        stats: [
          ['36,00 m', 'Altezza del primo tronco quadrato'],
          ['33,95 m', 'Altezza del secondo tronco quadrato'],
          ['7,05 m', 'Lanternino compresa la cupola'],
          ['1771 / 1778', 'Chiavarde in ferro e parafulmine']
        ]
      },
      stairs: {
        short: '365 gradini',
        title: 'Un gradino per ogni giorno dell’anno',
        body: '<p>La salita comincia a <strong>40 metri</strong> sul mare. In questa sezione schematica i gradini cambiano colore dove finisce il percorso aperto al pubblico.</p>' +
              '<p>I visitatori possono salire i primi <strong>172 gradini</strong> fino alla prima terrazza panoramica (~76 m s.l.m.), con vista a 360° sul porto, sulle mura seicentesche e su Portofino. I <strong>193 gradini</strong> superiori sono riservati alla <strong>Marina Militare</strong>, affiancati dal 1956 da uno stretto montacarichi nella tromba delle scale.</p>',
        stats: [
          ['172 gradini', 'Aperti al pubblico (prima terrazza)'],
          ['193 gradini', 'Secondo tronco riservato alla Marina'],
          ['365 totali', 'Scala interna continua in muratura'],
          ['1956', 'Montacarichi inserito nella tromba']
        ]
      },
      lantern: {
        short: 'La lanterna',
        title: 'Una corona di vetro a 117 metri sul mare',
        body: '<p>Sotto la <strong>cupola bianca e rossa</strong> una vetrata alta <strong>3,48 metri</strong> circonda la lanterna. La sezione apre il cilindro di quattro metri di diametro e ingrandisce le parti in movimento.</p>' +
              '<p>L’ottica <strong>OR 700</strong> ruota attorno a una <strong>lampada fissa da 1.000 W</strong>. La Marina indica una portata nominale di <strong>25 miglia nautiche</strong> per la lampada principale e di <strong>18</strong> per la riserva da 100 W. Nel <strong>1970</strong> un motore elettrico sostituì il meccanismo a peso.</p>',
        stats: [
          ['Ø 4,0 m', 'Lanterna circolare L4 (vetrata 3,48 m)'],
          ['1.000 W', 'Lampada alogena AL (120 V · 25 Mn)'],
          ['100 W', 'Lampada di riserva LABI (18 Mn)'],
          ['1,5 giri/min', 'Velocità del modello · 40 s a giro']
        ]
      },
      fresnel: {
        short: 'Ottica Fresnel',
        title: 'Trasformare una lampada in una lama di luce',
        body: '<p>Una lampada nuda emette luce in molte direzioni. Augustin-Jean Fresnel dispose <strong>anelli concentrici a gradini</strong> attorno a un occhio di bue centrale. Ogni anello convoglia la luce nel fascio senza il peso di una lente massiccia.</p>' +
              '<p>In questa sezione semplificata gli anelli rifrangono i raggi dorati. I prismi deviano per riflessione interna i raggi più inclinati. Segui quelli azzurri: escono paralleli a quelli dorati. Il contatore indica i raggi deviati nello schema, non l’efficienza ottica.</p>',
        stats: [
          ['350 mm', 'Distanza focale dell’ottica OR 700'],
          ['4 pannelli', 'Accoppiati con assi a 45° e 135°'],
          ['Diottrica', 'Occhio di bue + anelli rifrattivi a gradini'],
          ['Catadiottrica', 'Prismi a riflessione totale interna']
        ]
      },
      signal: {
        short: 'Il segnale',
        title: 'Due lampi bianchi ogni venti secondi',
        body: '<p>Di notte un navigante riconosce un porto dalla sua <strong>caratteristica luminosa</strong>, non dalla sola potenza. La firma ufficiale di Genova (Marina Militare <strong>n. 1569</strong>, Ammiragliato <strong>E1206</strong>) è <strong>Fl(2) W 20s</strong>: due lampi bianchi separati da <strong>5 secondi</strong>, ogni <strong>20 secondi</strong>.</p>' +
              '<p>Nel modello quattro pannelli si alternano a intervalli di <strong>45°</strong> e <strong>135°</strong>. Un giro dura <strong>40 secondi</strong>: tra gli inizi dei lampi passano prima 5 e poi 15 secondi. La simulazione usa <code>0,25 s LUCE · 4,75 s BUIO · 0,25 s LUCE · 14,75 s BUIO</code>.</p>',
        stats: [
          ['Fl(2) W 20s', 'Caratteristica ufficiale (n. 1569 · E1206)'],
          ['0,25 s', 'Durata del lampo nella simulazione'],
          ['45° / 135°', '5 s e 15 s tra gli inizi dei lampi'],
          ['40 s / giro', 'Due cicli completi ogni rotazione di 360°']
        ]
      },
      reach: {
        short: 'Portata e porto',
        title: 'Guida per le navi nel Golfo Ligure',
        body: '<p>La Lanterna segnava il limite occidentale dell’antico porto di Genova. Di fronte, sul Molo Vecchio, un secondo faro medievale sorgeva sulla <strong>Torre dei Greci</strong>.</p>' +
              '<p>Secondo il Museo della Lanterna la luce arriva <strong>fino a 57 km</strong>. La Marina indica una misura diversa: la <strong>portata nominale</strong>, calcolata con una visibilità meteorologica di 10 miglia nautiche. Seleziona <strong>Portata 25 Mn</strong> per confrontare le lampade. Gli archi non indicano settori di navigazione né garantiscono la visibilità.</p>' +
              '<p class="hint">La linea indica il percorso approssimativo della passeggiata di circa 800 m presso il Terminal Traghetti.</p>',
        after: '<ul class="legend">' +
               '<li>' + sw('var(--crimson)', 'Percorso / principale') + '</li>' +
               '<li>' + sw('var(--navy)', 'Porto / riserva') + '</li>' +
               '</ul>',
        stats: [
          ['Fino a 57 km', 'Distanza indicata dal museo'],
          ['~800 m', 'Passeggiata della Lanterna (2001)'],
          ['25 Mn', 'Principale · 46,3 km nominali'],
          ['18 Mn', 'Riserva · 33,3 km nominali']
        ]
      },

      /* Act II — History */
      h1128: {
        short: '1128 ca.',
        title: 'Fuochi di erica su Capo di Faro',
        body: '<p>Nel XII secolo su <strong>Capo di Faro</strong> esisteva già una torre di guardia. La tradizione ne colloca la fondazione nel <strong>1128</strong>, ma la data esatta è ignota. La ricostruzione segue le descrizioni di <strong>tre tronchi merlati</strong> sopra la strada costiera.</p>' +
              '<p>Di giorno le vedette segnalavano le navi in arrivo. Di notte i guardiani accendevano fascine secche di erica (<em>brugo</em>) o ginestra (<em>brusca</em>) per indicare l’ingresso del porto. Una tassa sulle navi in arrivo contribuiva a mantenere il fuoco.</p>',
        stats: [
          ['1128', 'Data tradizionale della prima torre'],
          ['3 tronchi', 'Profilo medievale originario merlato'],
          ['Brugo e brusca', 'Fascine di erica e ginestra per i falò'],
          ['Tassa portuale', 'Contributo per alimentare i fuochi']
        ]
      },
      h1326: {
        short: '1326–1449',
        title: 'Olio d’oliva, stemma crociato e lo zio di Colombo',
        body: '<p>Nel <strong>1318</strong> i ghibellini danneggiarono le fondamenta della torre. Nel 1321 Genova le consolidò e fece scavare un fossato difensivo. Nel <strong>1326</strong> fu installata la <strong>prima lanterna a olio d’oliva</strong>, con vetri di maestri liguri e veneziani. Nel <strong>1340</strong> Evangelista di Milano dipinse lo <strong>stemma di Genova</strong> in cima al primo tronco per rendere la città riconoscibile di giorno.</p>' +
              '<p>Un disegno sulla copertina di un registro portuale del <strong>1371</strong> mostra la torre medievale. Il registro annotava le spese per olio e vetri e le nomine dei custodi. Nel <strong>1449</strong> tra i guardiani figurava <strong>Antonio Colombo</strong>, zio di Cristoforo.</p>',
        stats: [
          ['1326', 'Prima lanterna a olio d’oliva con vetri'],
          ['1340', 'Stemma di Genova dipinto sul fusto'],
          ['1371', 'Torre disegnata su un registro portuale'],
          ['1449', 'Antonio Colombo nominato fanalista']
        ]
      },
      h1543: {
        short: '1507–1543',
        title: 'L’assedio della Briglia e la rinascita del 1543',
        body: '<p>Nel <strong>1507</strong> Luigi XII ordinò la costruzione del <strong>Forte della Briglia</strong> accanto al faro. Durante l’assedio gli insorti genovesi colpirono anche la Lanterna. Il museo data la distruzione al <strong>1514</strong>. La “mezza torre” rimase spenta per quasi trent’anni.</p>' +
              '<p>Nel <strong>1543</strong> il Banco di San Giorgio finanziò la ricostruzione sotto il doge Andrea Centurione. Il nuovo lanternino aveva doghe di rovere rivestite di rame e piombo. Per illustrare i danni, il modello accosta la torre ricostruita al forte precedente.</p>',
        stats: [
          ['1507', 'Luigi XII edifica il Forte della Briglia'],
          ['1514', 'Distruzione parziale della torre medievale'],
          ['1543', 'Ricostruzione rinascimentale attuale'],
          ['600 chiodi', 'Per fissare il rivestimento metallico']
        ]
      },
      h1778: {
        short: '1684–1778',
        title: 'Bombardamenti, chiavarde e il parafulmine',
        body: '<p>Il bombardamento francese del <strong>1684</strong> mandò in frantumi la vetrata. Dopo una riparazione provvisoria, nel <strong>1692</strong> fu aggiunto un altro ordine di vetri.</p>' +
              '<p>Nel <strong>1771</strong> chiavarde e tiranti in ferro collegarono le pareti. Nello stesso periodo, sui quattro lati sopra la prima terrazza, furono collocate targhe in marmo con preghiere contro i fulmini. Nel <strong>1778</strong> la torre fu dotata di parafulmine.</p>',
        stats: [
          ['1684 / 1692', 'Vetrata distrutta, poi ampliata'],
          ['1771', 'Incatenatura interna con chiavarde'],
          ['4 lati', 'Targhe sopra la prima terrazza'],
          ['1778', 'Installazione del parafulmine']
        ]
      },
      h1840: {
        short: '1840–1936',
        title: 'Dal carro di Fresnel all’elettrificazione',
        body: '<p>Il museo data al <strong>1840</strong> il <strong>sistema rotante con lenti di Fresnel</strong>. Entrò in servizio il 15 gennaio 1841. In questa ricostruzione un carro a ruote sostiene i vetri e un peso in discesa aziona gli ingranaggi.</p>' +
              '<p>Seguirono l’acetilene nel <strong>1898</strong> e il petrolio pressurizzato nel <strong>1905</strong>. Il passaggio del Servizio Fari alla <strong>Regia Marina</strong>, disposto nel 1910, divenne effettivo il <strong>1° luglio 1911</strong>. Nel <strong>1936</strong> la Lanterna passò alla luce elettrica.</p>',
        stats: [
          ['1840 / 1841', 'Ottica rotante costruita / in servizio'],
          ['1898 / 1905', 'Gas di acetilene e petrolio pressurizzato'],
          ['1° luglio 1911', 'Servizio Fari alla Regia Marina'],
          ['1936', 'Completata l’elettrificazione moderna']
        ]
      },
      h1930: {
        short: 'Anni ’20–1956',
        title: 'La collina scomparsa e la rinascita postbellica',
        body: '<p>Non si spostò il faro: cambiò la costa. Durante l’espansione del porto verso ponente negli <strong>anni ’20 e ’30</strong>, gran parte del promontorio di <strong>San Benigno</strong> fu sbancata e a Sampierdarena i nuovi moli avanzarono in mare.</p>' +
              '<p>Nel <strong>1935</strong> la facciata della <strong>Porta Nuova</strong> di Agostino Chiodo (1828–31) fu salvata e rimontata poco distante, ruotata di 90°. Dopo i danni di guerra, nel <strong>1956</strong> si sostituirono il lanternino e l’ottica rotante e si aggiunsero l’alimentazione di emergenza e un montacarichi.</p>',
        after: '<ul class="legend">' +
               '<li>' + sw('var(--crimson)', 'Colle sbancato') + '</li>' +
               '<li>' + sw('var(--navy)', 'Moli su riempimenti') + '</li>' +
               '<li>' + sw('var(--brass)', 'Spostamento porta') + '</li>' +
               '</ul><p class="hint">I contorni storici sono indicativi.</p>',
        stats: [
          ['Anni ’20–’30', 'Sbancamento del colle di San Benigno'],
          ['1935', 'Facciata di Porta Nuova ruotata di 90°'],
          ['Guerra', 'Danni dei bombardamenti della seconda guerra mondiale'],
          ['1956', 'Nuova lanterna, ottica, gruppi e montacarichi']
        ]
      },
      today: {
        short: 'Oggi',
        title: 'Faro dell’Anno IALA e simbolo vivo di Genova',
        body: '<p>Nel <strong>1970</strong> un motore elettrico subentrò nella rotazione dell’ottica. Un fanale rosso sulla cupola segnala la torre agli aerei. Nel <strong>2001</strong> fu realizzata la <strong>passeggiata</strong> e nel <strong>2004</strong> fu allestito il <strong>Museo della Lanterna</strong> nelle fortificazioni.</p>' +
              '<p>Nel <strong>2024</strong> l’associazione internazionale IALA l’ha premiata come <strong>Heritage Lighthouse of the Year</strong>. A quasi nove secoli dai primi falò di erica su Capo di Faro, i suoi due lampi bianchi ogni venti secondi continuano ad accogliere navi e genovesi di ritorno a casa.</p>',
        stats: [
          ['1970', 'Motore elettrico per la rotazione'],
          ['2001 / 2004', 'Passeggiata e Museo della Lanterna'],
          ['2024', 'IALA Heritage Lighthouse of the Year'],
          ['172 gradini', 'Salita pubblica alla prima terrazza']
        ]
      }
    }
  };

  return { UI, LABELS, CONTROLS, STOPS_COPY, sources };
})();
