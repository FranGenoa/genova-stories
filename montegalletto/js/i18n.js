'use strict';
/* Bilingual dictionary (English + Italiano) for UI chrome, all 14 tour stops, controls, and 3D labels. */
window.MG_I18N = (function () {
  const sw = (c, t) => '<span class="sw" style="background:' + c + '"></span>' + t;

  const UI = {
    en: {
      pageTitle: 'Ascensore Montegalletto in 3D · Genova',
      plateTitle: 'Ascensore Montegalletto',
      plateSub: 'a 3D guide',
      plateHome: '← Stories',
      works: 'How it works',
      history: 'History',
      of: 'of',
      pause: 'Pause',
      play: 'Play',
      reset: 'Reset view',
      nextPrefix: 'Next: ',
      endLine: 'End of the line',
      prevAria: 'Previous stop',
      canvasAria: '3D scene. Drag to rotate, scroll or pinch to zoom.',
      nogl: 'WebGL is unavailable in this browser, so only the written guide is shown.',
      err3d: 'The 3D scene hit an error, so only the written guide is available.'
    },
    it: {
      pageTitle: 'Ascensore Montegalletto in 3D · Genova',
      plateTitle: 'Ascensore Montegalletto',
      plateSub: 'guida in 3D',
      plateHome: '← Storie',
      works: 'Come funziona',
      history: 'Storia',
      of: 'di',
      pause: 'Pausa',
      play: 'Play',
      reset: 'Reimposta vista',
      nextPrefix: 'Avanti: ',
      endLine: 'Fine corsa',
      prevAria: 'Tappa precedente',
      canvasAria: 'Scena 3D. Trascina per ruotare, scorri o pizzica per lo zoom.',
      nogl: 'WebGL non è disponibile in questo browser: viene mostrata solo la guida testuale.',
      err3d: 'La scena 3D ha riscontrato un errore: è disponibile solo la guida testuale.'
    }
  };

  /* All 3D callout chips, keyed by stable id so toggling EN/IT updates them live. */
  const LABELS = {
    en: {
      // Hill scene
      hill_balbi: 'Via Balbi entrance · 22.41 m a.s.l.',
      hill_pulpito: 'Staffed operator booth (pulpito)',
      hill_winch_low: 'Horizontal winch room (18 m under atrium)',
      hill_tunnel: '236 m horizontal rock bore (+2.86 m rise)',
      hill_camerone: 'Transfer cavern (locale camerone · 25.27 m)',
      hill_shaft: '5 m circular vertical shaft · 69.33 m rise',
      hill_hoist: 'Upper hoist room (1929 footprint)',
      hill_dogali: 'Corso Dogali & Castello d’Albertis · 94.60 m',
      hill_walk1929: '1929: ~300 m walk on foot through the rock tunnel',
      hill_oldlifts: 'Original twin vertical lifts (20 riders each)',
      hill_sealed: 'Closed Feb 1995 · 30-year statutory lifespan reached',
      hill_walk1995: 'Empty ~300 m pedestrian tunnel (no horizontal car yet)',
      // Tunnel scene
      tun_rails: '850 mm gauge running rails',
      tun_cable: '15 mm closed-loop steel haulage rope',
      tun_pulley: 'Overhead cable sheaves',
      tun_doors: 'Glazed end-face sliding doors',
      tun_grip: 'Hydraulic detachable grip (morsa)',
      tun_jaws: 'Clamping jaws around the 15 mm rope',
      tun_bogie: '850 mm flanged wheels stay on the cabin',
      // Cavern scene
      cav_single: 'Single-track bore from Via Balbi',
      cav_fork: 'Short double-track fork (Line 1: 236.05 m · Line 2: 233.88 m)',
      cav_tyres: 'Track-level motorised rubber tyres (0.25–0.3 m/s)',
      cav_lift1: 'Lift platform 1 (Cabin 1 · Orange)',
      cav_lift2: 'Lift platform 2 (Cabin 2 · Blue)',
      cav_lock: 'Cabin rolls onto platform rails & locks in',
      // Shaft scene
      sh_bore: '5 m circular rock shaft',
      sh_stair: 'Masonry-separated service stair & emergency exits',
      sh_cage: 'Lift cage carrying the wheeled rail-car',
      sh_clamps: 'Platform rails & wheel locks (inserita e bloccata)',
      sh_winch: 'Upper traction winches (Corso Dogali)',
      sh_batt: 'Auxiliary battery backup (blackout rescue)',
      sh_galletto: 'Corso Dogali wrought-iron galletto sign ↗',
      // Map scene
      map_porto: 'Porto Antico & Ligurian Sea',
      map_lanterna: 'La Lanterna',
      map_principe: 'Stazione Piazza Principe & Via Balbi',
      map_castello: 'Castello d’Albertis · 94.6 m',
      map_montegalletto: 'Montegalletto (1929 / 2004 hybrid)',
      map_santanna: 'Funicolare Sant’Anna (1891 · 357 m)',
      map_righi: 'Funicolare Zecca–Righi (1895–97 · 1,428 m)',
      map_castelletto: 'Ascensore Castelletto Levante (1909 · 57 m)',
      map_granarolo: 'Principe–Granarolo rack railway (1901)',
      map_portello: 'Piazza del Portello',
      map_zecca: 'Largo Zecca',
      map_righi_top: 'Righi · 302 m'
    },
    it: {
      // Hill scene
      hill_balbi: 'Ingresso Via Balbi · 22,41 m s.l.m.',
      hill_pulpito: 'Pulpito presidiato (unico ascensore AMT)',
      hill_winch_low: 'Locale argano orizzontale (18 m sotto l’atrio)',
      hill_tunnel: 'Galleria orizzontale di 236 m (+2,86 m)',
      hill_camerone: 'Locale camerone di scambio · 25,27 m',
      hill_shaft: 'Pozzo circolare da 5 m · 69,33 m verticali',
      hill_hoist: 'Sala macchine superiore (sede del 1929)',
      hill_dogali: 'Corso Dogali e Castello d’Albertis · 94,60 m',
      hill_walk1929: '1929: quasi 300 m a piedi in galleria',
      hill_oldlifts: 'Due ascensori originali (20 persone l’uno)',
      hill_sealed: 'Chiuso nel feb 1995 · scadenza vita tecnica (30 anni)',
      hill_walk1995: 'Galleria pedonale vuota (~300 m, nessun trenino prima del 2004)',
      // Tunnel scene
      tun_rails: 'Binari a scartamento 850 mm',
      tun_cable: 'Fune traente da 15 mm chiusa ad anello',
      tun_pulley: 'Rulliere superiori di guida fune',
      tun_doors: 'Porte scorrevoli vetrate di testata',
      tun_grip: 'Morsa ad ammorsamento automatico idraulico',
      tun_jaws: 'Ganasce serrate sulla fune da 15 mm',
      tun_bogie: 'Carrello da 850 mm solidale con la cabina',
      // Cavern scene
      cav_single: 'Galleria a binario unico da Via Balbi',
      cav_fork: 'Biforcazione (Linea 1: 236,05 m · Linea 2: 233,88 m)',
      cav_tyres: 'Pneumatici motorizzati a livello binario (0,25–0,3 m/s)',
      cav_lift1: 'Piattaforma ascensore 1 (Cabina 1 · Arancione)',
      cav_lift2: 'Piattaforma ascensore 2 (Cabina 2 · Blu)',
      cav_lock: 'La cabina entra sui binari della gabbia e si blocca',
      // Shaft scene
      sh_bore: 'Pozzo circolare in roccia (Ø 5 m)',
      sh_stair: 'Scala di servizio separata in muratura e uscite',
      sh_cage: 'Gabbia dell’ascensore con l’intera vettura a bordo',
      sh_clamps: 'Binari sulla piattaforma e blocchi ruota',
      sh_winch: 'Argani di sollevamento (Corso Dogali)',
      sh_batt: 'Accumulatori d’emergenza (rientro in blackout)',
      sh_galletto: 'Insegna col galletto di Corso Dogali ↗',
      // Map scene
      map_porto: 'Porto Antico e Mar Ligure',
      map_lanterna: 'La Lanterna',
      map_principe: 'Stazione Piazza Principe e Via Balbi',
      map_castello: 'Castello d’Albertis · 94,6 m',
      map_montegalletto: 'Montegalletto (1929 / ibrido 2004)',
      map_santanna: 'Funicolare Sant’Anna (1891 · 357 m)',
      map_righi: 'Funicolare Zecca–Righi (1895–97 · 1.428 m)',
      map_castelletto: 'Ascensore Castelletto Levante (1909 · 57 m)',
      map_granarolo: 'Cremagliera Principe–Granarolo (1901)',
      map_portello: 'Piazza del Portello',
      map_zecca: 'Largo Zecca',
      map_righi_top: 'Righi · 302 m'
    }
  };

  /* Control text definitions (interactive widgets in Stops 3, 5, 6, 7) */
  const CONTROLS = {
    en: {
      grip: {
        aria: 'Detachable grip state',
        opts: [
          ['0', 'Detached', 'Hydraulic jaws open. Cabin coasts clear of the rope.'],
          ['1', 'Switch zone', 'Controlled 1.5 m/s approach into the double-track fork.'],
          ['2', 'Clamped', 'Jaws lock onto the 15 mm rope at full 4.5 m/s cruise.']
        ],
        notes: [
          'Detached: hydraulic jaws open wide so the cabin can be handed over to the rubber tyres without dragging the cable into the vertical shaft.',
          'Switch zone (1.5 m/s): the cabin slows as it approaches the curved double-track fork at the base of the twin lift shafts.',
          'Full clamp (4.5 m/s): the roof-mounted morsa locks onto the 15 mm steel rope and pulls the 23-passenger car through the rock bore.'
        ],
        m1: 'cabin, m/s',
        m2: 'cable, m/s'
      },
      cavern: {
        aria: 'Transfer cavern phase',
        opts: [
          ['auto', 'Auto relay cycle', 'Watch Orange Cabin 1 and Blue Cabin 2 swap continuously in real time.'],
          ['arrive', '1. Simultaneous arrival', 'Cabin 1 enters from Via Balbi (1.5 m/s) while Cabin 2 lands from Corso Dogali.'],
          ['tyres', '2. Tyre transfer (0.25 m/s)', 'Floor-level motorised tyres push Cabin 1 onto Lift 1 and pull Cabin 2 onto the track.'],
          ['depart', '3. Lock & launch', 'Cabin 1 locks inside Lift 1 to climb 69.33 m; Cabin 2 clamps the rope for Via Balbi.']
        ],
        m1: 'Cabin 1 (Orange)',
        m2: 'Cabin 2 (Blue)',
        phases: {
          tunnel: 'Tunnel · 4.5 m/s',
          approach: 'Switch · 1.5 m/s',
          tyres_in: 'Tyres in · 0.25 m/s',
          tyres_out: 'Tyres out · 0.25 m/s',
          lock: 'Locked on lift',
          ascend: 'Lift ↑ 1.6 m/s',
          descend: 'Lift ↓ 1.6 m/s',
          clamp: 'Clamping rope'
        }
      },
      shaft: {
        aria: 'Vertical lift operation',
        opts: [
          ['climb', 'Ascend · 1.6 m/s', 'Normal vertical climb up the 69.33 m circular rock shaft with the rail-car locked aboard.'],
          ['dock', 'Precision dock · 0.1 m/s', 'Creep-speed final alignment at Corso Dogali (94.60 m a.s.l.) before end doors open.'],
          ['blackout', 'Blackout · Battery backup', 'Mains power cut: auxiliary accumulators safely bring the vertical cabin up to Corso Dogali.']
        ],
        m1: 'altitude, m a.s.l.',
        m2: 'vertical, m/s'
      },
      ballet: {
        aria: 'Service mode comparison',
        opts: [
          ['twin', 'Twin-cabin relay (2004)', 'Two lift shafts let both cabins cross underground: ~417 riders/hr each way.'],
          ['single', 'Single shuttle (2020–21)', 'One cabin withdrawn during overhaul: Cabin 2 runs solo with a 9-minute wait.']
        ],
        notes: [
          'Twin-cabin relay: one tunnel, two vertical shafts. Both cabins depart simultaneously and cross in the cavern, doubling throughput to 417 pax/h per direction (~3 min trip).',
          'Single-cabin shuttle (2020–21): when Cabin 1 was temporarily sidelined after revision, Cabin 2 had to cover the entire L-shaped round trip alone—stretching waits to 9 minutes.'
        ],
        m1: 'capacity, pax/h/dir',
        m2: 'headway, min'
      }
    },
    it: {
      grip: {
        aria: 'Stato della morsa automatica',
        opts: [
          ['0', 'Sganciata', 'Ganasce idrauliche aperte. La cabina si libera dalla fune.'],
          ['1', 'Zona scambi', 'Avvicinamento controllato a 1,5 m/s verso la biforcazione.'],
          ['2', 'Ammorsata', 'Le ganasce serrano la fune da 15 mm in crociera a 4,5 m/s.']
        ],
        notes: [
          'Sganciata: le ganasce ad apertura idraulica liberano la fune per consegnare la cabina ai pneumatici, evitando di portare il cavo nel pozzo verticale.',
          'Zona scambi (1,5 m/s): la vettura rallenta entrando nel breve tratto curvo a doppio binario alla base dei due ascensori.',
          'Ammorsata (4,5 m/s): la morsa superiore serra la fune d’acciaio da 15 mm e traina i 23 passeggeri lungo la galleria in roccia.'
        ],
        m1: 'cabina, m/s',
        m2: 'fune, m/s'
      },
      cavern: {
        aria: 'Fasi nel locale camerone',
        opts: [
          ['auto', 'Ciclo automatico', 'Osserva lo scambio sincronizzato continuo tra Cabina 1 (arancione) e Cabina 2 (blu).'],
          ['arrive', '1. Arrivo simultaneo', 'Cabina 1 entra da Via Balbi (1,5 m/s) mentre Cabina 2 atterra da Corso Dogali.'],
          ['tyres', '2. Traslazione (0,25 m/s)', 'I pneumatici a livello binario spingono Cabina 1 sull’ascensore 1 ed estraggono Cabina 2.'],
          ['depart', '3. Blocco e ripartenza', 'Cabina 1 si blocca e sale per 69,33 m; Cabina 2 si aggancia alla fune verso Via Balbi.']
        ],
        m1: 'Cabina 1 (Arancione)',
        m2: 'Cabina 2 (Blu)',
        phases: {
          tunnel: 'Galleria · 4,5 m/s',
          approach: 'Scambi · 1,5 m/s',
          tyres_in: 'Pneumatici → 0,25 m/s',
          tyres_out: 'Pneumatici ← 0,25 m/s',
          lock: 'Bloccata in gabbia',
          ascend: 'Salita ↑ 1,6 m/s',
          descend: 'Discesa ↓ 1,6 m/s',
          clamp: 'Ammorsamento fune'
        }
      },
      shaft: {
        aria: 'Modalità ascensore verticale',
        opts: [
          ['climb', 'Salita · 1,6 m/s', 'Corsa verticale nel pozzo circolare da 69,33 m con l’intera vettura bloccata sui binari.'],
          ['dock', 'Accostamento · 0,1 m/s', 'Allineamento di precisione al piano di Corso Dogali (94,60 m s.l.m.) prima dell’apertura porte.'],
          ['blackout', 'Blackout · Batterie', 'Assenza di rete: gli accumulatori d’emergenza portano la cabina in sicurezza fino a Corso Dogali.']
        ],
        m1: 'quota, m s.l.m.',
        m2: 'velocità, m/s'
      },
      ballet: {
        aria: 'Confronto esercizio',
        opts: [
          ['twin', 'Doppia cabina (2004)', 'Due pozzi verticali permettono l’incrocio sotterraneo: ~417 persone/ora per senso.'],
          ['single', 'Spola singola (2020–21)', 'Una cabina ferma per revisione: la sola Cabina 2 porta l’attesa a 9 minuti.']
        ],
        notes: [
          'Incrocio a doppia cabina: un solo tunnel, due ascensori. Partendo insieme le cabine si scambiano nel camerone, portando la portata a 417 pax/h per direzione (corsa ~3 min).',
          'Spola con cabina singola (2020–21): con Cabina 1 temporaneamente dismessa dopo la revisione, Cabina 2 ha percorso l’intera L da sola con una corsa ogni 9 minuti.'
        ],
        m1: 'portata, pax/h/senso',
        m2: 'frequenza, min'
      }
    }
  };

  /* 14 stops — structured data + EN/IT copy */
  const STOPS_COPY = {
    en: {
      overview: {
        short: 'Sideways lift',
        title: 'An elevator that drives sideways first',
        body: '<p>Step inside off Via Balbi, steps from Genova Piazza Principe station, and the cabin does something no ordinary elevator should: it accelerates horizontally into a dark hillside tunnel at 4.5 m/s.</p><p>Two hundred and thirty-six metres inside Monte Galletto, the same wheeled car glides onto an elevator platform and climbs 69.33 metres straight up to Corso Dogali and Castello d’Albertis—without passengers ever changing vehicles.</p><p class="hint">Drag the scene to orbit, scroll or pinch to zoom. Follow the transit line below.</p>',
        stats: [['72.19 m', 'total rise (2.86 + 69.33 m)'], ['236.05 m', 'horizontal bore (Line 1)'], ['~3 min', 'full L-shaped trip'], ['2004', 'world-first hybrid']]
      },
      bore: {
        short: 'The rock bore',
        title: 'Inside the 236-metre tunnel',
        body: '<p>The horizontal section is not quite flat: it climbs a gentle 2.86 metres from Via Balbi (22.41 m a.s.l.) to the underground transfer chamber (25.27 m a.s.l.) inside a bore roughly 2.7 metres wide.</p><p>Each 23-passenger car runs on 850 mm gauge steel rails and boards through glazed sliding doors on its end faces. A 15 mm closed-loop steel cable hauls one car at a time through the single-track bore, driven from an 18-metre underground winch room tucked right beneath the Via Balbi atrium.</p><p class="hint">Cable direction shown schematically; primary records specify a closed-loop haulage rope.</p>',
        stats: [['850 mm', 'track gauge'], ['15 mm', 'haulage rope diameter'], ['2.86 m', 'tunnel grade climb'], ['23 pax', '1,800 kg per cabin']]
      },
      grip: {
        short: 'The grip',
        title: 'A ski-lift clamp on a rail car',
        body: '<p>To hand a funicular car over to a vertical elevator, the cable can never follow the cabin into the shaft—it would tangle with the hoisting gear. So Montegalletto borrows an Alpine cableway trick: a hydraulically opened detachable grip (<em>morsa</em>) mounted above the cabin.</p><p>Operate the grip yourself:</p>',
        after: '<p>Notice that the wheeled undercarriage stays permanently bolted to the cabin. Only the rope is released—the entire rail car rides up the shaft.</p>'
      },
      fork: {
        short: 'The fork',
        title: 'One tunnel, two vertical shafts',
        body: '<p>Deep inside the hill, the single-track tunnel widens into the <em>locale camerone</em> (25.27 m a.s.l.) and splits into a short curved double-track fork feeding two side-by-side elevator shafts.</p><p>Because the two branch curves have slightly different radii, Line 1 measures 236.05 metres from Via Balbi while Line 2 measures 233.88 metres. Orange Cabin 1 and Blue Cabin 2 slow to 1.5 m/s as they enter this switch zone.</p>',
        stats: [['236.05 m', 'Line 1 (Poma plate)'], ['233.88 m', 'Line 2 (Poma plate)'], ['1.5 m/s', 'switch-zone speed'], ['25.27 m', 'cavern altitude a.s.l.']]
      },
      handoff: {
        short: 'Tyre handoff',
        title: 'The rubber-tyre relay',
        body: '<p>Here is the engineering heart of Montegalletto. Once the incoming car detaches from the 15 mm cable, how does it cross the last few metres onto the elevator platform with zero onboard motor?</p><p>Rows of motorised rubber tyres—mounted at track level alongside the curved rails and between the platform rails—grip the underframe like an Alpine gondola launch beam and roll the cabin at 0.25–0.3 m/s. Step through the swap:</p>',
        after: '<p>While Orange Cabin 1 rolls onto Lift 1 and locks down, Blue Cabin 2 is simultaneously pushed off Lift 2 and clamped onto the rope for Via Balbi.</p>'
      },
      shaft: {
        short: 'Straight up',
        title: '69.33 metres up a circular shaft',
        body: '<p>Once the rail car rolls onto the lift platform’s short rail section, clamps lock it in place (<em>inserita e bloccata</em>). The cage then ascends a 5-metre circular rock shaft at 1.6 m/s—complete with a masonry-separated service staircase and emergency exits.</p><p>The vertical winches sit at the top under Corso Dogali in the exact 1929 machine-room footprint. Test normal ascent, precision docking, and a mains blackout:</p>',
        after: '<p>In a power failure, dual auxiliary battery banks take over automatically: horizontal cabins return to Via Balbi, while vertical cabins finish their climb to Corso Dogali.</p>',
        stats: [['69.33 m', 'vertical shaft rise'], ['1.6 m/s', 'vertical speed (0.1 dock)'], ['5.0 m', 'circular shaft diameter'], ['94.60 m', 'Corso Dogali altitude']]
      },
      ballet: {
        short: 'The ballet',
        title: 'Why doubling only the shaft works',
        body: '<p>Digging a second 236-metre rock tunnel through historic Genoa was unnecessary. By pairing a single horizontal bore with <strong>two</strong> vertical lifts, AMT lets Orange Cabin 1 leave Via Balbi at the exact instant Blue Cabin 2 drops from Corso Dogali.</p><p>Because the horizontal sprint (~55 s) and vertical climb (~45 s) take almost the same time, both cabins meet in the cavern like relay runners. Compare twin-cabin service with the 2020–21 single-cabin shuttle:</p>',
        after: '<p>Even today, Via Balbi keeps a staffed operator booth (<em>pulpito</em>)—the only staffed lift booth left in Genoa—framed by entrance artworks from Liceo Artistico Barabino.</p>'
      },
      web: {
        short: 'Vertical web',
        title: 'Genoa’s vertical transit web',
        body: '<p>Squeezed between the Ligurian Sea and steep Apennine ridges, Genoa solved its hills with public lifts, funiculars, and a rack railway—not just buses. Today AMT’s network lists 12 public lifts (11 active; Via Imperia has been closed since the 2014 flood), 2 funiculars, and 1 rack railway.</p>' +
          '<ul class="legend"><li>' + sw('#961c2c', 'Montegalletto (hybrid)') + '</li><li>' + sw('#1f7a8c', 'Funicolare Sant’Anna') + '</li><li>' + sw('#d08c1f', 'Funicolare Zecca–Righi') + '</li><li>' + sw('#2f855a', 'Castelletto Levante') + '</li><li>' + sw('#6b4c9a', 'Principe–Granarolo rack') + '</li></ul>' +
          '<p class="hint">Explore real Genoa on OpenStreetMap: drag to pan, scroll or pinch to zoom.</p>',
        stats: [['11 / 12', 'active public lifts'], ['2', 'funiculars'], ['1', 'rack railway (cremagliera)'], ['417 / h', 'Montegalletto per dir.']]
      },
      h1886: {
        short: '1886–1909',
        title: 'A castle on a cliff, and water-powered hills',
        body: '<p>Between 1886 and 1892, sea captain Enrico Alberto d’Albertis built his neo-Gothic castle atop 16th-century and late-medieval fortifications on Monte Galletto, with works supervised by Alfredo d’Andrade.</p><p>Right as the hillside districts boomed, Genoa pioneered vertical public transit: <strong>Funicolare Sant’Anna</strong> opened on 26 November 1891 (357 m, 54.18 m rise—driven purely by water ballast until October 1978), followed by <strong>Zecca–Righi</strong> (1895–97), the <strong>Principe–Granarolo rack railway</strong> (1 January 1901), and <strong>Castelletto Levante</strong> (20 December 1909).</p>',
        stats: [['1886–92', 'Castello d’Albertis built'], ['Nov 1891', 'Sant’Anna water funicular'], ['1895–97', 'Zecca–Righi (279 m rise)'], ['Dec 1909', 'Castelletto Levante']]
      },
      h1929: {
        short: '1929',
        title: 'The grandest lift—and a 300-metre walk',
        body: '<p>In 1929 the private <em>Società Ligure per Impianto ed Esercizio Ascensori</em> opened Genoa’s most imposing public lift, linking Piazza Principe and Via Balbi to the growing Montegalletto hillside ~70 metres above.</p><p>Its two 20-passenger cabins were fast and cheaper than trams, buses, or trolleybuses—so locals packed them despite one glaring flaw: to reach the vertical shaft, every commuter first had to walk nearly <strong>300 metres on foot</strong> through an underground tunnel.</p>',
        stats: [['1929', 'opened by private company'], ['~300 m', 'underground walk on foot'], ['2 × 20', 'original cabin capacity']]
      },
      h1976: {
        short: '1963–76',
        title: 'Faster cabins, unified fares, and AMT',
        body: '<p>Between 1963 and 1965 the private owners replaced the original lifts with faster, modern cabins. Yet by the late 1960s ridership began to slide: Genoa introduced a unified public-transit fare, erasing the lift’s old ticket-price advantage over surface buses.</p><p>On 1 February 1976, municipal operator <strong>AMT</strong> took over Montegalletto (together with Castelletto Ponente) and folded it permanently into the city’s public network.</p>',
        stats: [['1963–65', 'faster cabins installed'], ['1 Feb 1976', 'AMT takes over']]
      },
      h1995: {
        short: '1995',
        title: 'Thirty years up—and a refusal to settle',
        body: '<p>In February 1995, Montegalletto hit its 30-year statutory technical lifespan (<em>vita tecnica trentennale</em>) and shut its doors.</p><p>AMT faced a clear verdict: spending public money to simply replace the vertical lifts while forcing riders back down a bleak 300-metre pedestrian tunnel would doom the plant to low ridership. If Montegalletto came back, the cabin itself had to come out to Via Balbi.</p>',
        stats: [['Feb 1995', 'closed after 30-year life'], ['9 years', 'out of service until rebirth']]
      },
      h2004: {
        short: '2004',
        title: 'A world first opens on 15 December',
        body: '<p>AMT engineer <strong>Michele Montanari</strong> drafted a bold preliminary concept: a single integrated translator-elevator (<em>impianto traslatore-sollevatore</em>). A consortium led by <strong>Poma Italia</strong>—with <strong>Maspero Elevatori</strong> on the vertical lifts, Rossi Motoriduttori gearboxes, and Asi Robicon Ansaldo electricals—won the tender.</p><p>Submitted in January 2001 and approved by the Ministry of Transport on 14 November 2001, construction ran from September 2002 to June 2004, co-funded by Comune di Genova, Regione Liguria, and EU Urban II. On <strong>15 December 2004</strong>, the unique hybrid opened to the public.</p>',
        stats: [['14 Nov 2001', 'Ministry permit granted'], ['2002–04', 'construction (Poma + Maspero)'], ['15 Dec 2004', 'public inauguration']]
      },
      today: {
        short: 'Today',
        title: 'Still climbing to the rooster on the hill',
        body: '<p>Up at Corso Dogali, a wrought-iron sign bearing a little rooster (<em>galletto</em>) greets riders stepping out beside Castello d’Albertis—now the Museum of World Cultures. After a 2020–21 overhaul briefly left Cabin 2 running solo, both orange and blue cabins returned in 2022, and Genoa even replicated the translator-lift idea at Villa Scassi in 2016.</p><p>An experimental free-for-residents scheme ran from 15 January 2024 to 31 October 2025. Since 17 November 2025, a single lift ride costs €1.20 (€4 for four rides; under-14s remain free; €160 annual lifts/Sant’Anna pass for metropolitan residents).</p>' +
          '<details class="src"><summary>Verified Sources</summary><ul>' +
          '<li><a href="https://www.metrogenova.com/pdf/retiemezzi/impiantispeciali/montegalletto.pdf" target="_blank" rel="noopener">AMT Genova — Omnibus Mese (2004 technical launch PDF)</a></li>' +
          '<li><a href="https://www.metrogenova.com/montegalletto.asp" target="_blank" rel="noopener">Metrogenova — Montegalletto &amp; Poma Italia data plate</a></li>' +
          '<li><a href="https://www.funivie.org/pagine/speciali/200x/ful/ful_montegalletto/index.htm" target="_blank" rel="noopener">Funivie.org — December 2004 technical photo report</a></li>' +
          '<li><a href="https://maspero.com/en/prodotti/montegalletto-neighborhood-genoa/" target="_blank" rel="noopener">Maspero Elevatori — Montegalletto project dossier</a></li>' +
          '<li><a href="https://www.amt.genova.it/amt/faq/faq-nuove-tariffe-amt-in-vigore-dal-17-novembre/" target="_blank" rel="noopener">AMT Genova — Tariff FAQ (from 17 Nov 2025)</a></li>' +
          '<li><a href="https://www.museidigenova.it/it/il-castello-1" target="_blank" rel="noopener">Musei di Genova — Castello d’Albertis history</a></li>' +
          '<li><a href="https://it.wikipedia.org/wiki/Ascensore_Castello_d%27Albertis-Montegalletto" target="_blank" rel="noopener">Wikipedia IT — Ascensore Castello d’Albertis–Montegalletto</a></li></ul></details>',
        stats: [['€1.20', 'single ride (from Nov 2025)'], ['417 pax/h', 'design capacity per way']]
      }
    },
    it: {
      overview: {
        short: 'Ascensore a L',
        title: 'Un ascensore che prima viaggia in orizzontale',
        body: '<p>Entrando da Via Balbi, a due passi dalla stazione di Genova Piazza Principe, la cabina fa qualcosa che nessun ascensore comune dovrebbe fare: accelera in orizzontale dentro la collina a 4,5 m/s.</p><p>Duecentotrentasei metri nel cuore di Monte Galletto, la stessa vettura su rotaia entra su una piattaforma ascensore e sale in verticale per 69,33 metri fino a Corso Dogali e al Castello d’Albertis, senza che i passeggeri cambino mai mezzo.</p><p class="hint">Trascina per ruotare la scena, scorri o pizzica per lo zoom. Segui la linea delle tappe in basso.</p>',
        stats: [['72,19 m', 'dislivello totale (2,86 + 69,33 m)'], ['236,05 m', 'galleria orizzontale (Linea 1)'], ['~3 min', 'corsa completa a L'], ['2004', 'ibrido unico al mondo']]
      },
      bore: {
        short: 'La galleria',
        title: 'Dentro il tunnel di 236 metri',
        body: '<p>Il tratto orizzontale non è del tutto piano: sale leggermente di 2,86 metri da Via Balbi (22,41 m s.l.m.) al camerone sotterraneo (25,27 m s.l.m.) in una galleria larga circa 2,7 metri.</p><p>Ogni cabina da 23 persone scorre su binari a scartamento 850 mm e si accede dalle porte scorrevoli vetrate di testata. Una fune d’acciaio da 15 mm chiusa ad anello traina una vettura alla volta, mossa da un locale argano sotterraneo lungo 18 metri sotto l’atrio di Via Balbi.</p><p class="hint">Il moto della fune è rappresentato in forma schematica: le fonti ufficiali indicano una fune traente chiusa ad anello.</p>',
        stats: [['850 mm', 'scartamento binari'], ['15 mm', 'diametro fune traente'], ['2,86 m', 'dislivello in galleria'], ['23 pax', '1.800 kg per cabina']]
      },
      grip: {
        short: 'La morsa',
        title: 'Una morsa da funivia su una carrozza su rotaia',
        body: '<p>Per consegnare una cabina funicolare a un ascensore verticale, la fune non può entrare nel pozzo: interferirebbe con gli argani di sollevamento. Montegalletto prende in prestito una soluzione funiviaria: una <strong>morsa ad apertura idraulica</strong> montata sopra la cabina.</p><p>Prova ad azionare la morsa:</p>',
        after: '<p>Nota che il carrello con le ruote resta sempre solidale alla cabina: si sgancia solo la fune, mentre l’intera vettura sale lungo il pozzo.</p>'
      },
      fork: {
        short: 'Il bivio',
        title: 'Una galleria, due pozzi verticali',
        body: '<p>In fondo alla collina la galleria a binario unico si allarga nel <em>locale camerone</em> (25,27 m s.l.m.) e si biforca in un breve tratto curvo a doppio binario verso i due ascensori affiancati.</p><p>Proprio il diverso raggio di curvatura dei due rami spiega la differenza sulla targa Poma: 236,05 metri sulla Linea 1 e 233,88 metri sulla Linea 2. Cabina 1 (arancione) e Cabina 2 (blu) rallentano a 1,5 m/s in zona scambi.</p>',
        stats: [['236,05 m', 'Linea 1 (targa Poma)'], ['233,88 m', 'Linea 2 (targa Poma)'], ['1,5 m/s', 'velocità in zona scambi'], ['25,27 m', 'quota del camerone']]
      },
      handoff: {
        short: 'Pneumatici',
        title: 'La staffetta sui pneumatici motorizzati',
        body: '<p>Ecco il cuore ingegneristico di Montegalletto. Una volta sganciata dalla fune da 15 mm, come percorre la cabina gli ultimi metri fino alla piattaforma dell’ascensore senza alcun motore a bordo?</p><p>File di pneumatici motorizzati — posizionati a livello binario lungo le curve e fra i binari della piattaforma, come nelle travi di lancio delle funivie — spingono la vettura a 0,25–0,3 m/s. Esplora le fasi dello scambio:</p>',
        after: '<p>Mentre Cabina 1 (arancione) entra sull’ascensore 1 e si blocca, Cabina 2 (blu) viene estratta dall’ascensore 2 e agganciata alla fune verso Via Balbi.</p>'
      },
      shaft: {
        short: 'In verticale',
        title: '69,33 metri su per un pozzo circolare',
        body: '<p>Una volta sui binari della piattaforma, i blocchi fissano la vettura (<em>inserita e bloccata</em>). La gabbia risale poi un pozzo circolare in roccia da 5 metri di diametro a 1,6 m/s, affiancato da una scala di servizio separata in muratura con uscite di emergenza.</p><p>Gli argani verticali si trovano in cima, sotto Corso Dogali, nella stessa sede delle macchine del 1929. Prova la salita, l’accostamento e un blackout:</p>',
        after: '<p>In caso di mancanza di corrente, due distinti sistemi ad accumulatori entrano in azione: le cabine in galleria rientrano a Via Balbi, mentre quelle nel pozzo raggiungono Corso Dogali.</p>',
        stats: [['69,33 m', 'corsa verticale'], ['1,6 m/s', 'velocità (0,1 in accostamento)'], ['5,0 m', 'diametro pozzo circolare'], ['94,60 m', 'quota Corso Dogali']]
      },
      ballet: {
        short: 'Sincronia',
        title: 'Perché basta raddoppiare la sola parte verticale',
        body: '<p>Scavare una seconda galleria di 236 metri sotto il centro di Genova non serviva. Abbinando un tunnel a binario unico a <strong>due</strong> ascensori verticali, AMT fa partire Cabina 1 da Via Balbi nell’istante esatto in cui Cabina 2 scende da Corso Dogali.</p><p>Poiché corsa orizzontale (~55 s) e verticale (~45 s) hanno durate simili, le due vetture si incrociano nel camerone come staffettisti. Confronta l’esercizio a due cabine con la spola singola del 2020–21:</p>',
        after: '<p>Ancora oggi Via Balbi mantiene un <em>pulpito</em> presidiato — caso unico tra gli ascensori genovesi — con le decorazioni d’ingresso realizzate dagli studenti del Liceo Artistico Barabino.</p>'
      },
      web: {
        short: 'Rete verticale',
        title: 'La rete verticale di Genova',
        body: '<p>Stretta tra il Mar Ligure e i crinali dell’Appennino, Genova ha domato i suoi dislivelli con ascensori pubblici, funicolari e una cremagliera. La rete AMT elenca 12 ascensori pubblici (11 attivi; Via Imperia è chiuso dall’alluvione del 2014), 2 funicolari e 1 ferrovia a cremagliera.</p>' +
          '<ul class="legend"><li>' + sw('#961c2c', 'Montegalletto (ibrido)') + '</li><li>' + sw('#1f7a8c', 'Funicolare Sant’Anna') + '</li><li>' + sw('#d08c1f', 'Funicolare Zecca–Righi') + '</li><li>' + sw('#2f855a', 'Castelletto Levante') + '</li><li>' + sw('#6b4c9a', 'Cremagliera Granarolo') + '</li></ul>' +
          '<p class="hint">Esplora Genova su OpenStreetMap: trascina per muoverti, rotella o pizzico per lo zoom.</p>',
        stats: [['11 / 12', 'ascensori pubblici attivi'], ['2', 'funicolari'], ['1', 'cremagliera'], ['417 / h', 'portata Montegalletto']]
      },
      h1886: {
        short: '1886–1909',
        title: 'Un castello sul bastione e le prime funicolari',
        body: '<p>Tra il 1886 e il 1892 il capitano di mare Enrico Alberto d’Albertis fece costruire il suo castello neogotico su fortificazioni cinquecentesche e tardomedievali di Monte Galletto, con lavori seguiti da Alfredo d’Andrade.</p><p>Mentre le colline si popolavano, Genova apriva i suoi storici impianti: la <strong>Funicolare Sant’Anna</strong> il 26 novembre 1891 (357 m, 54,18 m di dislivello — mossa a contrappeso d’acqua fino all’ottobre 1978), <strong>Zecca–Righi</strong> (1895–97), la <strong>cremagliera Principe–Granarolo</strong> (1º gennaio 1901) e <strong>Castelletto Levante</strong> (20 dicembre 1909).</p>',
        stats: [['1886–92', 'costruzione Castello d’Albertis'], ['Nov 1891', 'Sant’Anna a contrappeso d’acqua'], ['1895–97', 'Zecca–Righi (279 m)'], ['Dic 1909', 'Castelletto Levante']]
      },
      h1929: {
        short: '1929',
        title: 'L’ascensore più imponente — e 300 metri a piedi',
        body: '<p>Nel 1929 la privata <em>Società Ligure per Impianto ed Esercizio Ascensori</em> inaugurò l’ascensore pubblico più imponente di Genova, collegando Piazza Principe e Via Balbi ai nuovi palazzi di Montegalletto circa 70 metri più in alto.</p><p>Le due cabine da 20 persone erano più rapide ed economiche di tram, bus e filobus, ma avevano un celebre difetto: per arrivare al pozzo bisognava percorrere <strong>quasi 300 metri a piedi</strong> nella galleria sotterranea.</p>',
        stats: [['1929', 'apertura (gestione privata)'], ['~300 m', 'galleria pedonale a piedi'], ['2 × 20', 'capienza cabine originali']]
      },
      h1976: {
        short: '1963–76',
        title: 'Cabine più veloci, tariffa unificata e AMT',
        body: '<p>Tra il 1963 e il 1965 la società proprietaria sostituì gli ascensori con cabine più moderne e veloci. Alla fine degli anni Sessanta, però, l’introduzione della tariffa unificata sul trasporto pubblico genovese ridusse il vantaggio economico dell’impianto rispetto ai bus.</p><p>Il 1º febbraio 1976 <strong>AMT</strong> rilevò Montegalletto (insieme a Castelletto Ponente), integrandone stabilmente il servizio nella rete cittadina.</p>',
        stats: [['1963–65', 'sostituzione con cabine rapide'], ['1 feb 1976', 'subentro AMT']]
      },
      h1995: {
        short: '1995',
        title: 'Trent’anni scaduti — e la scelta di reinventarlo',
        body: '<p>Nel febbraio 1995, scaduta la <em>vita tecnica trentennale</em> prevista dalla legge, l’ascensore fu chiuso al pubblico.</p><p>La decisione di AMT fu netta: rinnovare solo il tratto verticale costringendo ancora i genovesi a 300 metri di tunnel a piedi avrebbe reso l’impianto poco attrattivo. Per rinascere, la cabina doveva arrivare fino a Via Balbi.</p>',
        stats: [['Feb 1995', 'chiusura per fine vita tecnica'], ['9 anni', 'chiuso prima della rinascita']]
      },
      h2004: {
        short: '2004',
        title: 'Il 15 dicembre nasce un impianto unico al mondo',
        body: '<p>L’ingegner <strong>Michele Montanari</strong> di AMT redasse il progetto preliminare di un <em>impianto traslatore-sollevatore</em> integrato. La gara fu vinta da un’ATI guidata da <strong>Poma Italia</strong>, con <strong>Maspero Elevatori</strong> per la parte verticale, motoriduttori Rossi e quadri Asi Robicon Ansaldo.</p><p>Presentato nel gennaio 2001 e autorizzato dal Ministero dei Trasporti il 14 novembre 2001, il cantiere durò dal settembre 2002 al giugno 2004 (cofinanziato da Comune di Genova, Regione Liguria e UE Urban II). Fu inaugurato il <strong>15 dicembre 2004</strong>.</p>',
        stats: [['14 nov 2001', 'nulla osta ministeriale'], ['2002–04', 'lavori (Poma + Maspero)'], ['15 dic 2004', 'inaugurazione al pubblico']]
      },
      today: {
        short: 'Oggi',
        title: 'Ancora in salita verso il galletto sul colle',
        body: '<p>In Corso Dogali un’insegna in ferro battuto con il <em>galletto</em> accoglie chi esce accanto al Castello d’Albertis, oggi Museo delle Culture del Mondo. Dopo la parentesi 2020–21 a cabina singola, dal 2022 entrambe le cabine (arancione e blu) sono tornate in servizio, e nel 2016 Genova ha adottato un sistema affine anche a Villa Scassi.</p><p>La sperimentazione gratuita per i residenti (15 gennaio 2024 – 31 ottobre 2025) si è conclusa: dal 17 novembre 2025 la corsa singola costa €1,20 (€4 il carnet da 4 corse; under 14 gratis; abbonamento annuale ascensori/Sant’Anna €160 per i residenti metropolitani).</p>' +
          '<details class="src"><summary>Fonti verificate</summary><ul>' +
          '<li><a href="https://www.metrogenova.com/pdf/retiemezzi/impiantispeciali/montegalletto.pdf" target="_blank" rel="noopener">AMT Genova — Omnibus Mese (PDF tecnico 2004)</a></li>' +
          '<li><a href="https://www.metrogenova.com/montegalletto.asp" target="_blank" rel="noopener">Metrogenova — Montegalletto e targa Poma Italia</a></li>' +
          '<li><a href="https://www.funivie.org/pagine/speciali/200x/ful/ful_montegalletto/index.htm" target="_blank" rel="noopener">Funivie.org — Reportage fotografico dicembre 2004</a></li>' +
          '<li><a href="https://maspero.com/prodotti/quartiere-montegalletto-genova/" target="_blank" rel="noopener">Maspero Elevatori — Scheda impianto Montegalletto</a></li>' +
          '<li><a href="https://www.amt.genova.it/amt/faq/faq-nuove-tariffe-amt-in-vigore-dal-17-novembre/" target="_blank" rel="noopener">AMT Genova — FAQ nuove tariffe dal 17 novembre 2025</a></li>' +
          '<li><a href="https://www.museidigenova.it/it/il-castello-1" target="_blank" rel="noopener">Musei di Genova — Storia di Castello d’Albertis</a></li>' +
          '<li><a href="https://it.wikipedia.org/wiki/Ascensore_Castello_d%27Albertis-Montegalletto" target="_blank" rel="noopener">Wikipedia IT — Ascensore Castello d’Albertis–Montegalletto</a></li></ul></details>',
        stats: [['€1,20', 'corsa singola (dal nov 2025)'], ['417 pax/h', 'portata di progetto per senso']]
      }
    }
  };

  const GALLETTO = {
    en: {
      btn: 'Inspect the Corso Dogali Galletto sign in 3D',
      title: 'The Corso Dogali Wrought-Iron Galletto Sign',
      desc: 'Cantilevered from the facade next to the upper exit on Corso Dogali, AMT Genova’s cut-steel sign pairs a Genoese crimson header (<em>ASCENSORE CASTELLO D’ALBERTIS MONTEGALLETTO</em>) and white <strong>Dogali</strong> station plate with a crowing silhouette of a <strong>galletto</strong> (little rooster) perched over a crimson semicircular disk—a playful visual pun on the historic hill name <em>Montegalletto</em>.',
      hint: 'Drag to orbit 360° · Scroll to zoom · Esc to close',
      closeAria: 'Close 3D sign inspector'
    },
    it: {
      btn: 'Esplora in 3D l’insegna col galletto di Corso Dogali',
      title: 'L’insegna in ferro battuto col Galletto di Corso Dogali',
      desc: 'A sbalzo sulla facciata accanto all’uscita superiore in Corso Dogali, l’insegna in acciaio sagomato di AMT Genova unisce la fascia cremisi (<em>ASCENSORE CASTELLO D’ALBERTIS MONTEGALLETTO</em>) e la targa bianca <strong>Dogali</strong> alla sagoma di un <strong>galletto</strong> che canta appollaiato su un semicerchio rosso: un richiamo visivo al nome storico del colle di <em>Montegalletto</em>.',
      hint: 'Trascina per ruotare a 360° · Scorri per lo zoom · Esc per chiudere',
      closeAria: 'Chiudi vista 3D dell’insegna'
    }
  };

  return { UI, LABELS, CONTROLS, STOPS_COPY, GALLETTO };
})();
