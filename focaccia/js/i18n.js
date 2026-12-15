'use strict';

window.FG = {
  sources: {
    map: ['© OpenStreetMap contributors · Piazza del Carmine', 'https://www.openstreetmap.org/way/167254751'],
    photos: ['Foto Vagabonde · Quartiere del Carmine', 'https://www.fotovagabonde.it/quartiere-del-carmine-genova/'],
    market: ['Comune di Genova · Mercato del Carmine', 'https://www2.comune.genova.it/content/il-restauro-del-mercato-del-carmine'],
    city: ['Visit Genoa · Focaccia genovese', 'https://www.visitgenoa.it/it/focaccia-genovese'],
    region: ['La Mia Liguria · Focaccia genovese', 'https://lamialiguria.it/2023/06/focaccia-genovese/', 'https://lamialiguria.it/en/2023/12/genovese-focaccia-its-origins-and-recipe/'],
    word: ['DEIZE · Focaccia', 'https://conseggio-ligure.org/it/dizionario/deize/focaccia'],
    portion: ['DEIZE · Porzione di focaccia', 'https://conseggio-ligure.org/it/dizionario/deize/porzione_di_focaccia'],
    ratto: ['Ratto · La cuciniera genovese (1893), pp. 118–119', 'https://archive.org/details/ratto-la-cuciniera-genovese/page/118/mode/2up'],
    baker: ['GenovaToday · Emanuela Demarchi, Marinetta', 'https://www.genovatoday.it/cibo/video-storia-ricetta-marinetta-focaccia.html'],
    voltri: ['Marinetta · Genova Voltri', 'https://marinettadal1946.com/'],
    mario: ['Panificio Mario · Genova', 'https://www.panificiomario.it/'],
    recco: ['Consorzio di Recco · Il metodo', 'https://focacciadirecco.it/la-focaccia-di-recco-col-formaggio/il-metodo'],
    igp: ['EUR-Lex · Focaccia di Recco col formaggio IGP', 'https://eur-lex.europa.eu/legal-content/IT/TXT/HTML/?uri=CELEX:32015R0039']
  },
  stops: [
    { id: 'shutter', sources: ['map', 'photos', 'market', 'word', 'city'] },
    { id: 'rest', sources: ['city', 'region'] },
    { id: 'tray', sources: ['city', 'baker'] },
    { id: 'press', sources: ['city', 'ratto'] },
    { id: 'oil', sources: ['city', 'region', 'baker'] },
    { id: 'oven', sources: ['region', 'voltri'] },
    { id: 'order', sources: ['portion', 'city', 'mario', 'recco', 'igp'] },
    { id: 'break', sources: ['region', 'voltri'] },
    { id: 'breakfast', sources: ['city', 'mario'] }
  ],
  en: {
    subtitle: 'Genoa before eight', home: '← Stories', acts: ['In the bakery', 'At the counter'],
    tour: 'Tour stops', prev: 'Previous stop', next: 'Next', start: 'Walk to the focacceria', restart: 'Start again',
    walkAgain: 'Back to the square', process: 'See how it’s made', select: 'Choose your breakfast',
    labels: 'Labels', pause: 'Pause', resume: 'Play', reset: 'Reset view', hide: 'Hide guide', show: 'Show guide',
    sources: 'Sources for this stop', recco: 'And Recco?',
    contrast: 'Here in Genoa we’ve followed one sheet of risen dough, dimpled with fingertips.<br>Focaccia di Recco col formaggio PGI encloses fresh cheese between two very thin, unleavened sheets.',
    nogl: 'WebGL unavailable · Illustrated view', hint: 'Drag to rotate. Scroll or pinch to zoom.',
    sample: 'Sample dimples', yours: 'Your dimples', pull: 'Pull apart ↔', tap: 'Press once', finished: 'Done',
    ingredients: 'Dough ingredients · one batch',
    batch: [['Reinforced 00 flour', '1 kg'], ['Water', '0.550 kg'], ['Extra virgin olive oil*', '50 g'],
      ['Yeast', '35 g'], ['Sea salt', '20 g'], ['Malt extract', '20 g']],
    extraOil: '*The 50 g is for the dough. Oil for the tray and surface is separate.',
    cityMap: 'Show Genoa map', localMap: 'Show square compass', door: 'Bakery',
    shutter: {
      short: 'The square', title: 'Piazza del Carmine',
      body: 'Between two steep lanes, look for the little shrine above the green sign. That’s <strong>Focacceria Genovese</strong>.\nWalk across the square and through the open door. It’s time to order breakfast.',
      note: 'Use WASD or the arrow keys, or tap the paving to walk. Drag to look around. Tap the storefront for a guided walk.', label: 'Focacceria Genovese',
      sourceNote: 'The square is modelled after local photographs and OpenStreetMap, not a survey. The bakery name and interior are fictional. The spelling of <em>fugassa</em> follows DEIZE.'
    },
    counter: {
      title: 'Breakfast at the bar',
      body: 'The barista waves. “Buongiorno! The first <em>fugassa</em> is out of the oven. What would you like with yours?”',
      options: ['Focaccia e caffè', 'Focaccia e cappuccino'],
      note: 'Choose an espresso or a cappuccino. Your order will be waiting at the end.',
      done: '“Coming right up!” Now go back to the early morning, when your piece was still dough.'
    },
    rest: {
      short: 'The wait', title: 'Under the cloth',
      body: 'Earlier that morning, the baker mixed the dough and tucked it under a cloth. Compare the air pockets before and after the rest.',
      options: ['Before', 'After resting'], label: 'Risen dough',
      note: 'Tap the dough to see what went into this batch.',
      sourceNote: 'These quantities are for the batch in this story, not a transcription of Visit Genoa’s recipe. Bakers vary the ingredients and the number of rests.'
    },
    tray: {
      short: 'The tray', title: 'All the way to the corners',
      body: 'Press the dough in the shallow metal tray, the <em>teglia</em>. Start in the middle, then work outwards towards the sides and corners.',
      options: ['Finish spreading', 'Undo', 'Start over'], label: 'Teglia',
      note: 'Each tap spreads one area. Press a different side to stretch it that way, or use “Press once” to follow a guided sequence.',
      done: 'All the way to the rim. Here we used our hands. At Marinetta in Voltri, Emanuela Demarchi describes using a rolling pin too.'
    },
    press: {
      short: 'Fingertips', title: 'Leave your mark',
      body: 'Tap the dough to make little hollows, or <em>fossette</em>, one patch at a time. The pair in the middle will stay with your slice.',
      options: ['Finish dimpling', 'Undo', 'Start over'], label: 'Fossette',
      note: 'Work across the tray. We’ll leave a little corner smooth so you can compare it with the dimples after adding oil.',
      done: 'Tilt the tray to see how deep the dimples go. They don’t pierce the dough. What happens when the oil reaches them?',
      sourceNote: 'In the 1893 edition of <em>La cuciniera genovese</em>, the Rattos describe making little hollows with two fingers, then adding oil and salt.'
    },
    oil: {
      short: 'Olive oil', title: 'Where does the oil go?',
      body: 'Tap the bottle, then the dough to pour the olive oil. Pick up the bowl and tap the dough again to sprinkle coarse salt.',
      actions: ['Pick up the oil bottle', 'Pour oil on the dough', 'Pick up the salt bowl', 'Sprinkle salt on the dough'],
      applying: ['Pouring oil…', 'Sprinkling salt…'],
      options: ['', 'Smooth corner', 'Dimples', 'Start over'], label: 'Smooth corner',
      done: 'See how the oil pools in the dimples but spreads thinly over the smooth corner. The dough rests once more before baking.',
      note: 'This is one Genoese method. At Marinetta the hollows catch an emulsion of oil, water and salt.',
      sourceNote: 'We follow Visit Genoa. La Mia Liguria brushes on oil and water and adds salt before pressing the dough.'
    },
    oven: {
      short: 'The oven', title: 'A tray of gold',
      body: 'Watch the baker lift the tray. When it comes back, look for the two dimples again. The ridges have browned and a thin crust has formed along the rim.',
      options: ['Before baking', 'Baked', 'Replay baking'], label: 'Golden rim',
      timer: 'Baking time', skip: 'Skip to the baked tray',
      note: 'La Mia Liguria gives 18–20 minutes at 220°C for this dough. We’ve sped up 20 minutes here. Compare the dimples with the corner we left smooth.'
    },
    order: {
      short: 'A slerfa', title: 'Your slerfa is ready',
      body: 'Back at the counter, the baker cuts your piece from the golden tray. The one beside it is topped with onions.',
      options: ['Take your slice'], label: 'Onion focaccia',
      note: 'In everyday Genoese, <em>una slerfa de fugassa</em> means a generous piece. It doesn’t specify a weight.',
      done: 'There it is, on the paper. A <em>slerfa</em> is a generous piece, not a fixed measure.'
    },
    break: {
      short: 'The crumb', title: 'Break it open',
      body: 'Pull the two halves apart to see the soft crumb beneath the golden crust.',
      options: ['Break it open', 'Top', 'Inside'], label: 'Soft crumb',
      note: 'A crisp edge gives way to a soft centre. The small air pockets inside the crumb are different from the marks left by fingertips on top.',
      done: 'Compare the small air pockets inside with the two fingertip marks on top.'
    },
    breakfast: {
      short: 'Breakfast', title: 'Something salty with coffee',
      body: 'The street is awake now. Beside your cup is the same piece, with a little light still caught in the oil.\nIn Genoa, a piece of warm focaccia with coffee or cappuccino is a familiar breakfast.',
      options: ['Caffè', 'Cappuccino'], label: 'Good morning, Genoa!',
      note: 'It’s not just for mornings. Look for it again at lunchtime, as a snack or with an aperitivo.'
    }
  },
  it: {
    subtitle: 'Genova prima delle otto', home: '← Storie', acts: ['In forno', 'Al banco'],
    tour: 'Tappe della visita', prev: 'Tappa precedente', next: 'Avanti', start: 'Vai alla focacceria', restart: 'Ricomincia da capo',
    walkAgain: 'Torna in piazza', process: 'Scopri come si fa', select: 'Scegli la colazione',
    labels: 'Etichette', pause: 'Pausa', resume: 'Riprendi', reset: 'Vista iniziale', hide: 'Nascondi la guida', show: 'Mostra la guida',
    sources: 'Fonti della tappa', recco: 'E quella di Recco?',
    contrast: 'A Genova abbiamo seguito un solo strato di pasta lievitata, segnato dai polpastrelli.<br>La Focaccia di Recco col formaggio IGP racchiude formaggio fresco fra due sfoglie sottilissime senza lievito.',
    nogl: 'WebGL non disponibile · Vista illustrata', hint: 'Trascina per ruotare. Usa la rotella o due dita per lo zoom.',
    sample: 'Fossette di esempio', yours: 'Le tue fossette', pull: 'Separa ↔', tap: 'Premi una volta', finished: 'Fatto',
    ingredients: 'Ingredienti dell’impasto · una dose',
    batch: [['Farina 00 rinforzata', '1 kg'], ['Acqua', '0,550 kg'], ['Olio extravergine di oliva*', '50 g'],
      ['Lievito', '35 g'], ['Sale marino', '20 g'], ['Estratto di malto', '20 g']],
    extraOil: '*I 50 g sono per l’impasto. L’olio per la teglia e la superficie è a parte.',
    cityMap: 'Mostra la mappa di Genova', localMap: 'Mostra la bussola della piazza', door: 'Forno',
    shutter: {
      short: 'La piazza', title: 'Piazza del Carmine',
      body: 'Vedi l’insegna verde in fondo alla piazza? È quella della <strong>Focacceria Genovese</strong>.\nAttraversa la piazza ed entra dalla porta aperta. È ora di ordinare la colazione.',
      note: 'Cammina con WASD o le frecce, oppure tocca il selciato. Trascina per guardarti intorno. Tocca la vetrina per farti guidare.', label: 'Focacceria Genovese',
      sourceNote: 'La piazza è una ricostruzione indicativa basata su fotografie e OpenStreetMap. Il nome e gli interni del locale sono di fantasia. Per la grafia di <em>fugassa</em> seguiamo il DEIZE.'
    },
    counter: {
      title: 'Colazione al bar',
      body: 'La barista ti saluta con la mano. «Buongiorno! È appena uscita la prima <em>fugassa</em>. Cosa prendi da bere?»',
      options: ['Focaccia e caffè', 'Focaccia e cappuccino'],
      note: 'Scegli un caffè o un cappuccino. La tua colazione ti aspetta alla fine.',
      done: '«Subito!» Torniamo a stamattina presto, quando la tua focaccia era ancora un impasto.'
    },
    rest: {
      short: 'L’attesa', title: 'Sotto il telo',
      body: 'Stamattina presto il fornaio ha lavorato l’impasto e l’ha coperto con un telo. Confronta gli alveoli prima e dopo il riposo.',
      options: ['Prima', 'Dopo il riposo'], label: 'Pasta lievitata',
      note: 'Tocca la pasta per vedere gli ingredienti di questo impasto.',
      sourceNote: 'Le dosi sono quelle di questa storia, non la trascrizione della ricetta di Visit Genoa. Ingredienti e riposi variano da un forno all’altro.'
    },
    tray: {
      short: 'La teglia', title: 'Fino agli angoli',
      body: 'Premi la pasta nella <em>teglia</em> di metallo dai bordi bassi. Parti dal centro e procedi verso i lati e gli angoli.',
      options: ['Completa la stesura', 'Annulla', 'Ricomincia'], label: 'Teglia',
      note: 'Ogni tocco stende una zona. Scegli la direzione oppure usa «Premi una volta» per seguire la sequenza guidata.',
      done: 'Eccoci ai bordi. Qui abbiamo usato le mani. Da Marinetta a Voltri, Emanuela Demarchi racconta di usare anche il mattarello.'
    },
    press: {
      short: 'I polpastrelli', title: 'Lascia il tuo segno',
      body: 'Tocca la pasta per fare le <em>fossette</em>, una zona alla volta. Ritroverai le due impronte centrali sulla tua slerfa.',
      options: ['Completa le fossette', 'Annulla', 'Ricomincia'], label: 'Fossette',
      note: 'Procedi su tutta la teglia. Lasciamo un angolino liscio per confrontarlo con le fossette dopo aver versato l’olio.',
      done: 'Inclina la teglia per vedere la profondità delle fossette. Non bucano la pasta. Cosa succede quando arriva l’olio?',
      sourceNote: 'Nell’edizione del 1893 della <em>Cuciniera genovese</em>, i Ratto descrivono come fare le fossette con due dita e poi aggiungere olio e sale.'
    },
    oil: {
      short: 'L’olio', title: 'Dove va l’olio?',
      body: 'Tocca la bottiglia e poi la pasta per versare l’olio d’oliva. Prendi la ciotola e tocca di nuovo la pasta per spargere il sale grosso.',
      actions: ['Prendi la bottiglia d’olio', 'Versa l’olio sulla pasta', 'Prendi la ciotola del sale', 'Spargi il sale sulla pasta'],
      applying: ['Verso l’olio…', 'Spargo il sale…'],
      options: ['', 'Angolo liscio', 'Fossette', 'Ricomincia'], label: 'Angolo liscio',
      done: 'Nelle fossette l’olio si raccoglie, mentre sull’angolo liscio ne resta un velo. Ancora un riposo prima di infornare.',
      note: 'È uno dei metodi genovesi. Da Marinetta le fossette trattengono un’emulsione di olio, acqua e sale.',
      sourceNote: 'Seguiamo Visit Genoa. Nella ricetta di La Mia Liguria si spennella con olio e acqua e si aggiunge sale prima di fare le fossette.'
    },
    oven: {
      short: 'La cottura', title: 'Appena sfornata',
      body: 'Guarda il fornaio sollevare la teglia. Quando la riporta, riesci a ritrovare le due fossette? I rilievi si sono dorati e lungo il bordo si è formata una crosticina.',
      options: ['Prima del forno', 'Dopo la cottura', 'Rivedi la cottura'], label: 'Bordo dorato',
      timer: 'Tempo di cottura', skip: 'Vai alla focaccia sfornata',
      note: 'Per questo impasto La Mia Liguria indica 18–20 minuti a 220 °C. Qui i 20 minuti scorrono veloci. Confronta le fossette con l’angolo lasciato liscio.'
    },
    order: {
      short: 'Una slerfa', title: 'È pronta la tua slerfa',
      body: 'Di nuovo al banco, il fornaio taglia il tuo pezzo dalla teglia dorata. In quella accanto c’è la focaccia con le cipolle.',
      options: ['Prendi la tua slerfa'], label: 'Focaccia con le cipolle',
      note: 'In genovese, nel linguaggio familiare, <em>una slerfa de fugassa</em> è un pezzo abbondante. Non indica un peso preciso.',
      done: 'Eccola sulla carta. Una <em>slerfa</em> è un pezzo abbondante, non una misura fissa.'
    },
    break: {
      short: 'La mollica', title: 'Spezzala',
      body: 'Separa le due metà per scoprire la mollica soffice sotto la crosta dorata.',
      options: ['Spezzala', 'Sopra', 'Dentro'], label: 'Mollica soffice',
      note: 'Il bordo croccante lascia spazio a un cuore soffice. Gli alveoli della mollica sono diversi dalle fossette lasciate dai polpastrelli in superficie.',
      done: 'Confronta gli alveoli della mollica con le due fossette lasciate dai polpastrelli in superficie.'
    },
    breakfast: {
      short: 'Colazione', title: 'Qualcosa di salato col caffè',
      body: 'La piazza si è svegliata. Accanto alla tazza c’è lo stesso pezzo di focaccia. Nell’olio brilla ancora un po’ di luce.\nA Genova è di casa la colazione con un pezzo di focaccia calda e un caffè o un cappuccino.',
      options: ['Caffè', 'Cappuccino'], label: 'Buongiorno, Genova!',
      note: 'Non solo al mattino. La ritrovi a pranzo, a merenda o all’ora dell’aperitivo.'
    }
  }
};
