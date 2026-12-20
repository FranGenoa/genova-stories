'use strict';

// Page controller, ported from the Bigo story so the two guides behave the same way.
(function (R) {
  const $ = selector => document.querySelector(selector);
  const app = $('#app'), view = $('#view'), canvas = $('#gl'), panel = $('#panel'), line = $('#line');
  const strip = $('#strip'), stopEl = $('#stop'), wipe = $('#wipe'), labels = $('#labels');
  const caption = $('#caption'), compass = $('#compass'), drawing = $('#drawing');
  const pocket = $('#indoor-map'), backToMap = $('#back-to-map');
  const prev = $('#prev'), next = $('#next'), pause = $('#pause');
  const gl = canvas.getContext('webgl2', { antialias: true }) || canvas.getContext('webgl', { antialias: true });
  let model = null;
  try { model = gl && R.build(canvas, gl, animate); } catch (error) { console.warn(error); }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 860px)');
  const s = {
    lang: new URLSearchParams(location.search).get('lang') === 'it' ? 'it' : 'en',
    stop: 0, phase: 0, room: '', plan: false, up: false, paused: reduced.matches,
    labels: true, clean: false, yaw: 0, pitch: 0, zoom: 1
  };
  const groups = [[0, 1], [2, 3], [4, 5, 6]], tones = ['street', 'palazzo', 'inside'];
  const rooms = new Map(window.PALAZZO.rooms.map(room => [room.id, room]));
  const total = 7;
  const pointers = new Map(), pool = [];
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
  const act = stop => stop < 2 ? 0 : stop < 4 ? 1 : 2;
  const walking = () => s.stop === 0;
  const floorIndex = () => s.stop < 4 ? s.phase : R.walkFloor;
  const canWalk = () => model && floorIndex() === R.walkFloor && (s.stop === 2 || s.stop === 3 || R.roaming(s));
  const moving = () => walking() || R.roaming(s);
  const orbit = () => s.stop === 1 || s.plan;
  const walker = () => model && model.walk;
  let ui = R[s.lang], frame = null, last = null, pending = null, sourcesOpen = false;
  let free = { left: 0, bottom: 0, top: 0, width: 0, height: 0 };

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined) continue;
      if (k.startsWith('on')) el[k] = v;
      else el.setAttribute(k, v);
    }
    el.append(...kids.flat().filter(kid => kid !== null && kid !== undefined && kid !== false));
    return el;
  }

  // Schematic map for the walk: survey blocks, the street, Palazzo Rosso and the route to its portal.
  const mapX = x => (x + 48) * .7, mapY = z => 70 + z * 1.4;
  const mapPath = ring => 'M' + ring.map(([x, z]) => `${mapX(x).toFixed(1)} ${mapY(z).toFixed(1)}`).join('L') + 'Z';
  function buildMap() {
    const ns = 'http://www.w3.org/2000/svg', blocks = $('#mapBlocks');
    if (model && model.rings) {
      for (const r of model.rings) {
        const p = document.createElementNS(ns, 'path');
        p.setAttribute('d', mapPath(r.ring));
        p.setAttribute('class', r.kind === 1 ? 'rolli' : 'blk');
        blocks.append(p);
      }
    }
    $('#mapStreet').setAttribute('d', mapPath([[-48, -9.2], [240, -9.2], [240, 0], [-48, 0]]));
    $('#mapRosso').setAttribute('d', mapPath(window.PALAZZO.footprint.main));
    $('#mapRoute').setAttribute('d', `M${mapX(76)} ${mapY(-4.6)}H${mapX(2)}V${mapY(0)}`);
  }

  /* Transit line, as in Montegalletto: one coloured segment per act. */
  function buildStrip() {
    strip.replaceChildren(...groups.map((stops, a) => h('div', { class: `segm ${tones[a]}` },
      h('span', { class: 'cap' }, ui.acts[a]),
      h('ol', {}, stops.map(n => h('li', {}, h('button', { type: 'button', 'data-stop': n, onclick: () => go(n) },
        h('i'), h('span', {}, ui.short[n])))))
    )));
  }
  function markStrip() {
    line.setAttribute('aria-label', ui.nav);
    for (const btn of strip.querySelectorAll('button')) {
      const n = Number(btn.dataset.stop);
      btn.title = ui.stops[n].title;
      btn.setAttribute('aria-label', `${n + 1} · ${ui.stops[n].title}`);
      btn.classList.toggle('done', n < s.stop);
      if (n === s.stop) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    }
  }

  function seg(choices) {
    const size = ['', '', 'two', '', 'four', 'five'][choices.length] || '';
    return h('div', { class: `seg ${size}`.trim(), role: 'group' }, choices.map((label, i) =>
      h('button', { type: 'button', 'aria-pressed': String(s.phase === i), onclick: () => select(i) }, label)));
  }
  function controls(page) {
    const { stop, phase } = s;
    let info = stop === 2 ? ui.stops[3].info[phase] : page.info[phase];
    if (!model && walking()) info = ui.diagramWalk;
    const note = h('p', { class: 'note' }, info);
    if (stop === 0) {
      return h('div', { class: 'ctl' }, note, h('div', { class: 'acts' },
        h('button', { type: 'button', class: 'primary', onclick: walkOn }, ui.walkCta),
        h('button', { type: 'button', onclick: board }, ui.board)));
    }
    const ids = R.roomIds(s);
    const guide = ids.length ? h('div', { class: 'room-cards', role: 'group', 'aria-label': ui.roomGuide },
      ids.map((id, i) => {
        const room = rooms.get(id), active = id === s.room;
        const toggle = h('button', { type: 'button', class: 'room-name', 'data-room': id,
          'aria-expanded': String(active), 'aria-controls': `about-${id}`, onclick: () => chooseRoom(id) },
        h('b', {}, String(i + 1)), ui.pins[id]);
        const visit = canWalk() ? h('button', { type: 'button', class: 'visit',
          onclick: () => visitRoom(id) }, ui.visit + ' →') : null;
        return h('div', { class: 'room-card' }, toggle,
          h('div', { class: 'room-detail', id: `about-${id}`, hidden: active ? null : '' },
            h('strong', {}, room[s.lang]), h('p', {}, room['desc_' + s.lang]), visit));
      })) : null;
    const actions = [];
    if (model && (stop === 2 || stop === 3 || R.roaming(s))) {
      if (canWalk()) actions.push(h('button', { type: 'button', onclick: togglePlan }, s.plan ? ui.explore : ui.openPlan));
      if (stop !== 2) actions.push(h('button', { type: 'button', onclick: returnToMap }, ui.kiosk));
      if (R.roaming(s)) actions.unshift(h('button', { type: 'button', class: 'primary vault-view',
        hidden: R.seasons.includes(walker().room?.id) ? null : '',
        'aria-pressed': String(s.up), onclick: toggleUp }, s.up ? ui.down : ui.up));
    }
    return h('div', { class: 'ctl' }, seg(page.choices), actions.length ? h('div', { class: 'acts' }, actions) : null,
      guide, note, model && (s.plan || R.roaming(s)) ? h('p', { class: 'note' }, s.plan ? ui.mapHint : ui.moveHint) : null);
  }
  function chooseRoom(id) {
    s.room = s.room === id ? '' : id;
    for (const button of stopEl.querySelectorAll('[data-room]')) {
      const active = s.room === button.dataset.room;
      button.setAttribute('aria-expanded', String(active));
      button.nextElementSibling.hidden = !active;
    }
    stopEl.querySelector(`[data-room="${id}"]`).parentElement.scrollIntoView({ block: 'nearest' });
    draw();
  }
  function togglePlan() {
    if (s.stop === 2) { go(3, { phase: s.phase, room: s.room, plan: true }); return; }
    if (!canWalk()) return;
    walker().stop();
    Object.assign(s, { phase: floorIndex(), stop: 3, plan: !s.plan, up: false });
    if (!s.plan && walker().level !== R.walkFloor) {
      placeVisitor();
      animate();
    }
    stopEl.scrollTop = 0;
    resetCamera();
    render();
  }
  function toggleUp() {
    walker().stop();
    walker().look();
    s.up = !s.up;
    render();
  }
  function visitRoom(id) {
    if (!canWalk() || rooms.get(id)?.floor !== R.walkFloor) return;
    if (s.stop === 2) { go(3, { phase: s.phase, room: id }); return; }
    const w = walker();
    if (s.plan) togglePlan();
    s.up = false;
    if (!w.visit(id)) { blocked(); return; }
    if (reduced.matches || s.paused) w.finishRoute();
    stopEl.scrollTop = 0;
    render();
    animate();
  }
  let messageTimer;
  function blocked() {
    caption.textContent = ui.blocked;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(overlays, 2200);
  }
  function sources() {
    const showArt = R.roaming(s) || (s.stop === 3 && s.phase === R.walkFloor);
    const keys = showArt ? [...R.sources[s.stop], 'anton', 'paolina'] : R.sources[s.stop];
    const list = keys.map(key => {
      const [url, en, it, englishURL] = R.references[key];
      return h('li', {}, h('a', { href: s.lang === 'en' && englishURL ? englishURL : url, target: '_blank', rel: 'noopener' },
        s.lang === 'it' && it ? it : en));
    });
    const credits = showArt ? h('div', {}, h('p', {}, ui.hanging),
      h('a', { href: 'https://commons.wikimedia.org/wiki/File:La_Sala_dell%27autunno_al_secondo_piano_nobile_dopo_il_restauro_concluso_nel_2013._La_disposizione_dei_quadri_su_due_livelli_riprende_quella_originaria..JPG',
        target: '_blank', rel: 'noopener' }, ui.autumnCredit), ' · ',
      h('a', { href: 'https://creativecommons.org/licenses/by-sa/3.0/', target: '_blank', rel: 'noopener' }, 'CC BY-SA 3.0'),
      h('p', {}, ui.credits),
      h('ul', {}, R.vaultPhotos.map(([author, file, licence], i) => h('li', {},
        h('a', { href: 'https://commons.wikimedia.org/wiki/File:' + file, target: '_blank', rel: 'noopener' },
          ui.pins[R.seasons[i]] + ' · ' + author), ' · ',
        h('a', { href: `https://creativecommons.org/licenses/${licence}/3.0/`, target: '_blank', rel: 'noopener' },
          `CC ${licence.toUpperCase()} 3.0`))))) : null;
    const details = h('details', { class: 'src' }, h('summary', {}, ui.source),
      h('p', {}, ui.stops[s.stop].evidence), h('ul', {}, list), credits);
    details.open = sourcesOpen;
    details.ontoggle = () => { sourcesOpen = details.open; };
    return details;
  }
  function renderPanel() {
    const { stop } = s, page = ui.stops[stop], a = act(stop);
    const focused = [...stopEl.querySelectorAll('button')].indexOf(document.activeElement);
    const body = [h('p', {}, page.story), controls(page)];
    if (stop >= 2 && stop <= 5) body.reverse();
    stopEl.replaceChildren(
      h('p', { class: `kicker ${tones[a]}` }, ui.acts[a], h('span', {}, `${stop + 1} ${ui.of} ${total}`)),
      h('h1', {}, page.title),
      ...body,
      h('dl', { class: 'stats' }, ui.stats[stop].map(([value, text]) => h('div', {}, h('dt', {}, value), h('dd', {}, text)))),
      h('p', { class: 'hint' }, page.note),
      sources()
    );
    if (focused >= 0) stopEl.querySelectorAll('button')[focused]?.focus({ preventScroll: true });
  }
  function pager() {
    const w = walker();
    prev.disabled = s.stop === 0;
    prev.title = ui.prev;
    prev.setAttribute('aria-label', ui.prev);
    if (walking()) next.textContent = (w && (w.routing || w.entering) ? ui.walkFinish : ui.walkCta) + ' →';
    else if (s.stop === 2) next.textContent = (canWalk() ? ui.explore : ui.openPlan) + ' →';
    else if (s.stop === total - 1) next.textContent = '↻ ' + ui.restart;
    else next.textContent = ui.nextPrefix + ui.short[s.stop + 1] + ' →';
  }
  function tools() {
    for (const btn of document.querySelectorAll('[data-lang]')) btn.setAttribute('aria-pressed', String(btn.dataset.lang === s.lang));
    $('#callouts').textContent = ui.labels;
    $('#callouts').setAttribute('aria-pressed', String(s.labels));
    pause.hidden = !(model && moving());
    pause.textContent = s.paused ? ui.resume : ui.pause;
    pause.setAttribute('aria-pressed', String(s.paused));
    $('#reset').textContent = ui.reset;
    $('#reset').hidden = !model || s.stop === 2;
    $('#callouts').hidden = !model || s.stop === 2;
    $('#clean').title = s.clean ? ui.restore : ui.clean;
    $('#clean').setAttribute('aria-label', $('#clean').title);
  }
  function overlays() {
    const page = ui.stops[s.stop];
    caption.textContent = !model ? ui.diagram : !s.stop ? ui.walking : s.stop === 2 ? ui.kiosk :
      R.roaming(s) || s.plan ? ui.pins['f' + floorIndex()] : ui.model;
    pocket.hidden = !model || !R.roaming(s) || s.up;
    pocket.querySelector('span').textContent = ui.openPlan;
    backToMap.hidden = !model || !(s.plan || R.roaming(s));
    backToMap.textContent = '← ' + ui.backToMap;
    compass.hidden = !model || !walking();
    compass.querySelector('span').textContent = ui.mapLabel;
    compass.setAttribute('aria-label', compass.getAttribute('aria-expanded') === 'true' ? ui.mapClose : ui.mapOpen);
    $('#mapCity').textContent = ui.mapCity;
    $('#mapHarbour').textContent = ui.mapHarbour;
    drawing.hidden = !!model;
    canvas.hidden = !model;
    labels.hidden = !model;
    $('#osm-credit').hidden = !model || s.stop === 2;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${page.title}. ${ui.canvas}`);
  }
  function render() {
    ui = R[s.lang];
    document.documentElement.lang = s.lang;
    $('#home').href = s.lang === 'it' ? '../?lang=it' : '../';
    $('#home').textContent = ui.home;
    $('#plate-sub').textContent = ui.subtitle;
    markStrip();
    renderPanel();
    pager();
    tools();
    overlays();
    layout();
  }

  /* Keep the subject centred in the part of the view that the panel and line leave free. */
  function layout() {
    const w = view.clientWidth, hgt = view.clientHeight;
    let left = 0, bottom = 0;
    if (!s.clean && !narrow.matches) {
      const v = view.getBoundingClientRect();
      left = Math.max(0, Math.round(panel.getBoundingClientRect().right - v.left));
      bottom = Math.max(0, Math.round(v.bottom - line.getBoundingClientRect().top));
    }
    view.style.setProperty('--fl', `${left}px`);
    view.style.setProperty('--fb', `${bottom}px`);
    free = { left, bottom, top: narrow.matches ? 48 : 64, width: w, height: hgt };
    if (model && w && hgt) model.resize(w, hgt, left, bottom);
    draw();
  }

  /* Leader-line callouts, placed in the free area and kept apart from each other. */
  function label(i) {
    if (!pool[i]) {
      const el = h('div', { class: 'lab' });
      el.innerHTML = '<b></b><i></i><span></span><button type="button"></button>';
      labels.append(el);
      pool[i] = el;
    }
    return pool[i];
  }
  function placeLabels(points) {
    let n = 0;
    const boxes = [], left = free.left + 8, right = free.width - 8;
    const floor = free.height - free.bottom - 24, ceiling = free.top;
    if (s.labels && !s.clean) {
      const ordered = points.filter(([, x, y]) => x >= left && x <= right && y >= ceiling && y <= floor);
      const centre = ordered.reduce((sum, [, x]) => sum + x, 0) / Math.max(1, ordered.length);
      for (const overlay of [caption, backToMap, compass, pocket, $('#osm-credit')]) {
        if (overlay.hidden) continue;
        const r = overlay.getBoundingClientRect();
        boxes.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]);
      }
      for (const [id, x, y] of ordered) {
        if (boxes.some(([l, t, r, b]) => x > l && x < r && y > t && y < b)) continue;
        const el = label(n), button = el.querySelector('button'), text = el.querySelector('span');
        const room = rooms.get(id), active = s.room === id;
        button.hidden = !room;
        text.hidden = !!room;
        if (room) text.textContent = '';
        else button.replaceChildren();
        const span = room ? button : text;
        const short = narrow.matches && id === 'loggia_rovine' ? 'Loggia' : ui.pins[id];
        span.textContent = short || id;
        if (room) {
          button.setAttribute('aria-pressed', String(active));
          button.setAttribute('aria-label', room[s.lang]);
          button.onclick = () => chooseRoom(id);
        }
        el.hidden = false;
        const sw = span.offsetWidth, sh = span.offsetHeight;
        // Send labels outwards from a dense cluster. Keep the dots clear too:
        // the old box-only test let the next leader start inside a room name.
        const gap = narrow.matches ? 12 : 24;
        const sides = [gap, -gap - sw];
        if (x < centre) sides.reverse();
        const middle = clamp(x - sw / 2, left, right - sw) - x;
        const options = room ? sides.map(dx => [dx, -sh / 2]) : [];
        if (room) options.push([middle, -sh - gap], [middle, gap], [-sw + 8, -sh - gap], [-8, -sh - gap]);
        for (const yShift of room ? [-34, 34, -68, 68] : [-34, 34, 0, -68, 68]) {
          for (const dx of sides) options.push([dx, yShift - sh / 2]);
        }
        if (room) {
          for (const shift of [-34, 0, 34]) options.push([36, shift - sh / 2], [-36 - sw, shift - sh / 2]);
        }
        let pick;
        for (const [dx, dy] of options) {
          const bx = x + dx, by = clamp(y + dy, ceiling, floor - sh);
          if (bx < left || bx + sw > right || by < ceiling) continue;
          if (boxes.some(([l, t, r, b]) => bx < r && bx + sw > l && by < b && by + sh > t)) continue;
          if (ordered.some(([, px, py]) => px > bx - 8 && px < bx + sw + 8 && py > by - 8 && py < by + sh + 8)) continue;
          const endX = clamp(x, bx, bx + sw), endY = clamp(y, by, by + sh);
          if (boxes.some(([l, t, r, b]) => Math.min(x, endX) < r && Math.max(x, endX) > l &&
            Math.min(y, endY) < b && Math.max(y, endY) > t)) continue;
          pick = [dx, by - y];
          break;
        }
        if (!pick) continue;
        const [dx, dy] = pick;
        boxes.push([x + dx - 6, y + dy - 6, x + dx + sw + 6, y + dy + sh + 6]);
        el.style.transform = `translate(${x}px, ${y}px)`;
        span.style.left = `${dx}px`;
        span.style.top = `${dy}px`;
        const lx = clamp(0, dx, dx + sw), ly = clamp(0, dy, dy + sh), lead = el.querySelector('b');
        lead.style.width = `${Math.hypot(lx, ly)}px`;
        lead.style.transform = `rotate(${Math.atan2(ly, lx)}rad)`;
        n++;
      }
    }
    for (let i = n; i < pool.length; i++) pool[i].hidden = true;
  }

  function draw() {
    if (model) {
      placeLabels(model.draw(s));
      if (R.roaming(s)) {
        const here = model.walk.room?.id;
        const up = stopEl.querySelector('.vault-view');
        if (up) up.hidden = !R.seasons.includes(here);
        for (const button of stopEl.querySelectorAll('[data-room]')) {
          if (here === button.dataset.room) button.setAttribute('aria-current', 'location');
          else button.removeAttribute('aria-current');
        }
        if (!pocket.hidden) R.pocketMap(pocket.querySelector('canvas'), floorIndex(), model.walk);
      }
      if (!compass.hidden) {
        const w = model.walk;
        $('#position').setAttribute('transform',
          `translate(${mapX(w.x).toFixed(1)} ${mapY(w.z).toFixed(1)}) rotate(${model.heading().toFixed(1)})`);
      }
    } else drawing.innerHTML = R.illustrate(s, null, ui);
  }

  function resetCamera() {
    s.yaw = s.pitch = 0;
    s.zoom = 1;
  }
  function placeVisitor(destination = null) {
    const w = walker();
    if (!w) return;
    w.reset();
    if (R.roaming(s)) {
      const start = s.stop === 4 ? R.seasons[s.phase] : s.stop === 5 ? 'loggia_rovine' : destination;
      w.enter(start, !s.paused && !reduced.matches);
    }
  }
  function go(stop, { phase = 0, room = '', plan = false, instant = false } = {}) {
    stop = clamp(stop, 0, total - 1);
    const change = () => {
      pending = null;
      resetCamera();
      Object.assign(s, { stop, phase, room, plan: stop === 3 && (plan || phase !== R.walkFloor || !model), up: false });
      sourcesOpen = false;
      placeVisitor(room || null);
      stopEl.scrollTop = 0;
      render();
      animate();
      if (narrow.matches) strip.querySelector('[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    };
    clearTimeout(pending);
    if (instant || reduced.matches || stop === s.stop) { wipe.classList.remove('on'); change(); return; }
    wipe.classList.add('on');
    pending = setTimeout(() => { change(); wipe.classList.remove('on'); }, 210);
  }
  function select(phase) {
    if (phase === s.phase && !R.roaming(s)) return;
    s.phase = phase;
    if (s.stop === 3) s.plan = true;
    s.room = '';
    s.up = false;
    stopEl.scrollTop = 0;
    placeVisitor();
    resetCamera();
    render();
  }
  function walkOn() {
    const w = walker();
    if (!w || w.routing || w.entering || s.paused || reduced.matches) board();
    else { w.guide(); pager(); animate(); }
  }
  function board() {
    go(2, { instant: true });
    next.focus({ preventScroll: true });
  }
  function restart(stop) {
    s.paused = reduced.matches;
    compass.setAttribute('aria-expanded', 'false');
    go(stop);
  }
  function leaveStand(instant = false) {
    go(3, { phase: s.phase, room: canWalk() ? '' : s.room, instant });
  }
  function advance() {
    if (walking()) walkOn();
    else if (s.stop === 2) leaveStand();
    else if (s.stop === total - 1) restart(0);
    else go(s.stop + 1);
  }
  function returnToMap() {
    const room = R.roaming(s) ? walker()?.room?.id : s.room;
    go(2, { phase: floorIndex(), room });
  }
  function back() {
    if (s.stop === 3) returnToMap();
    else if (s.stop > 0) go(s.stop - 1);
  }
  function togglePause() {
    s.paused = !s.paused;
    const w = walker();
    if (s.paused && w && moving() && !w.entering) w.stop();
    tools();
    pager();
    animate();
  }
  function toggleClean() {
    s.clean = !s.clean;
    app.classList.toggle('clean', s.clean);
    tools();
    layout();
  }
  function toggleLabels() {
    s.labels = !s.labels;
    tools();
    overlays();
    draw();
  }
  function reset() {
    const w = walker();
    if (s.stop === 0 && w) { w.reset(); pager(); }
    else if (R.roaming(s) && w) {
      w.stop();
      w.look();
      s.up = false;
      render();
      return;
    }
    else resetCamera();
    draw();
  }
  function setLang(lang) {
    s.lang = lang === 'it' ? 'it' : 'en';
    ui = R[s.lang];
    buildStrip();
    render();
  }

  function tick(now) {
    frame = null;
    const dt = last === null ? 0 : Math.min((now - last) / 1000, .1);
    last = now;
    let more = false;
    const w = walker();
    if (w && moving()) {
      const routing = w.routing;
      more = w.step(dt, s.paused) || w.keysDown || w.routing;
      if (w.inside) { board(); return; }
      if (s.stop === 4) {
        const phase = R.seasons.indexOf(w.room?.id);
        if (phase >= 0 && phase !== s.phase) {
          s.phase = phase;
          renderPanel();
        }
      }
      if (routing !== w.routing || w.entering) pager();
    }
    draw();
    if (more) animate();
    else last = null;
  }
  function animate() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }

  next.onclick = advance;
  backToMap.onclick = returnToMap;
  pocket.onclick = togglePlan;
  prev.onclick = back;
  pause.onclick = togglePause;
  $('#callouts').onclick = toggleLabels;
  $('#clean').onclick = toggleClean;
  $('#reset').onclick = reset;
  compass.onclick = () => {
    compass.setAttribute('aria-expanded', String(compass.getAttribute('aria-expanded') !== 'true'));
    overlays();
    draw();
  };
  for (const btn of document.querySelectorAll('[data-lang]')) btn.onclick = () => setLang(btn.dataset.lang);

  const moves = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase(), w = walker();
    if (k === 'escape' && s.clean) { toggleClean(); return; }
    if (e.target.matches('input, select') || ((k === ' ' || k === 'enter') && e.target.closest('button, summary, a'))) return;
    if (moves.includes(k) && (s.stop === 2 || s.plan)) {
      if (s.stop !== 2 || !canWalk()) return;
      leaveStand(true);
    }
    if (w && moving() && !w.entering && moves.includes(k)) {
      e.preventDefault();
      if (s.up) toggleUp();
      w.key(k, true);
      pager();
      animate();
      return;
    }
    if (e.repeat) return;
    if (k === 'arrowright') advance();
    else if (k === 'arrowleft') back();
    else if (k === ' ') { if (!pause.hidden) togglePause(); }
    else if (k >= '1' && k <= String(total)) go(Number(k) - 1);
    else if (k === 'l') setLang(s.lang === 'it' ? 'en' : 'it');
    else if (k === 'a') toggleLabels();
    else if (k === 'f') toggleClean();
    else if (k === 'r') reset();
    else return;
    e.preventDefault();
  });
  document.addEventListener('keyup', e => walker()?.key(e.key.toLowerCase(), false));
  window.addEventListener('blur', () => walker()?.stop());
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    frame = last = null;
    if (document.hidden) walker()?.stop();
    else animate();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) s.paused = true;
    render();
  });
  narrow.addEventListener('change', layout);

  const spread = () => {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  let tapAt = null;
  canvas.onpointerdown = e => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    tapAt = pointers.size === 1 ? [e.clientX, e.clientY] : null;
  };
  canvas.onpointermove = e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const before = pointers.size === 2 ? spread() : 0;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (tapAt && Math.hypot(e.clientX - tapAt[0], e.clientY - tapAt[1]) > 5) tapAt = null;
    if (before && orbit()) s.zoom = clamp(s.zoom * before / Math.max(1, spread()), .55, 2);
    else if (pointers.size === 1 && !tapAt) {
      if (moving() && model) {
        if (s.up) toggleUp();
        model.walk.turn(dx, dy);
      }
      else {
        s.yaw -= dx * .006;
        s.pitch = clamp(s.pitch + dy * .005, -1.5, 1.5);
      }
    }
    draw();
  };
  canvas.onlostpointercapture = e => pointers.delete(e.pointerId);
  canvas.onpointerup = e => {
    pointers.delete(e.pointerId);
    if (!tapAt || !model || (!moving() && s.stop !== 2)) return;
    tapAt = null;
    if (s.up) { toggleUp(); return; }
    const hit = model.tap(e.offsetX, e.offsetY, s);
    if (hit) {
      if (hit.blocked) blocked();
      else if (s.stop !== 2) go(2);
      else if (hit.room) chooseRoom(hit.room);
      else if (hit.walk && canWalk()) advance();
      else if (hit.plan) togglePlan();
      else select(hit.floor);
      return;
    }
    if (s.stop === 2) return;
    if (s.paused || reduced.matches) model.walk.finishRoute();
    if (model.walk.inside) board();
    else { pager(); animate(); }
  };
  canvas.onwheel = e => {
    if (!orbit()) return;
    e.preventDefault();
    s.zoom = clamp(s.zoom * Math.exp(e.deltaY * .001), .55, 2);
    draw();
  };
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    model = null;
    render();
  });

  // Hook for automated checks.
  window.ROLLI_APP = {
    goStop: (stop, phase = 0) => go(stop, { phase, instant: true }),
    setPhase: select,
    setLang,
    getState: () => ({ ...s, model: !!model, position: model && moving() ? [model.walk.x, model.walk.z] : null })
  };

  new ResizeObserver(layout).observe(view);
  buildMap();
  buildStrip();
  render();
})(Rolli);
