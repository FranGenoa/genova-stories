'use strict';

(function (S) {
  const F = S.form;
  const $ = selector => document.querySelector(selector);
  const app = $('#app'), view = $('#view'), canvas = $('#gl'), panel = $('#panel'), line = $('#line');
  const strip = $('#strip'), stopEl = $('#stop'), wipe = $('#wipe'), labels = $('#labels');
  const caption = $('#caption'), compass = $('#compass'), drawing = $('#drawing'), scope = $('#scope');
  const prev = $('#prev'), next = $('#next'), pause = $('#pause'), light = $('#light');
  const gl = canvas.getContext('webgl2', { antialias: true }) || canvas.getContext('webgl', { antialias: true });
  let model = null;
  try { model = gl && S.build(canvas, gl); } catch (error) { console.warn(error); }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 860px)');
  const s = {
    lang: new URLSearchParams(location.search).get('lang') === 'it' ? 'it' : 'en',
    stop: 0, phase: 0, arrived: false, paused: reduced.matches, red: false, waterTime: 0,
    labels: true, clean: false, yaw: 0, pitch: 0, zoom: 1, reduced: reduced.matches, ui: null
  };
  const last = 7;
  const groups = [[0, 1], [2, 3, 4, 5, 6], [7]], tones = ['quay', 'works', 'ride'];
  // Rooms whose museum legend number is shown with each interior phase.
  const roomOf = { 2: ['school', 'school', 'motor'], 3: ['diesels', 'diesels', 'mess'], 4: ['control', 'control', 'control'],
    5: ['wardroom', 'commander', 'sonar'], 6: ['torpedo', 'crew', 'crew'] };
  const pointers = new Map(), pool = [];
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
  const act = stop => stop < 2 ? 0 : stop < 7 ? 1 : 2;
  const walking = () => s.stop === 0 && !s.arrived;
  const diving = () => s.stop === 1 && s.phase === 1;
  const aboard = () => s.stop >= 2 && s.stop <= 6;
  const scoping = () => s.stop === 4 && s.phase === 1;
  const walker = () => model && model.walk;
  let ui = S[s.lang], frame = null, then = null, pending = null, sourcesOpen = false;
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
      btn.classList.toggle('done', n < s.stop || (n === s.stop && n === 0 && s.arrived));
      if (n === s.stop) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    }
  }

  function seg(choices) {
    return h('div', { class: 'seg', role: 'group' }, choices.map((label, i) =>
      h('button', { type: 'button', 'aria-pressed': String(s.phase === i), onclick: () => select(i) }, label)));
  }
  // The museum's numbered legend, so the visitor can match the room to the plan aboard.
  function room() {
    const id = roomOf[s.stop] && roomOf[s.stop][s.phase];
    if (!id) return null;
    const r = F.rooms.find(x => x.id === id);
    return h('div', { class: 'room' },
      h('b', {}, String(r.n)),
      h('div', {}, h('strong', {}, ui.rooms[id]), h('span', {}, `${ui.legend} ${r.n}`),
        h('p', {}, ui.roomNotes[id] + (id === 'motor' ? ' ' + ui.closed : ''))));
  }
  function controls(page) {
    const { stop, phase } = s;
    let info = page.info[stop === 0 ? Math.min(Number(s.arrived), page.info.length - 1) : phase];
    if (!model && walking() && ui.diagramWalk) info = ui.diagramWalk;
    const note = h('p', { class: 'note' }, info);
    if (stop === 0) {
      if (s.arrived) return h('div', { class: 'ctl' }, note);
      return h('div', { class: 'ctl' }, note, h('div', { class: 'acts' },
        h('button', { type: 'button', class: 'primary', onclick: walkOn }, ui.walkCta),
        h('button', { type: 'button', onclick: board }, ui.board)));
    }
    if (stop === last) return h('div', { class: 'ctl' }, seg(page.choices), note,
      h('div', { class: 'acts' }, h('button', { type: 'button', onclick: () => restart(0) }, ui.replay)));
    return h('div', { class: 'ctl' }, seg(page.choices), note, aboard() ? room() : null);
  }
  function sources() {
    const list = S.sources[s.stop].map(key => {
      const [url, en, it, englishURL] = S.references[key];
      return h('li', {}, h('a', { href: s.lang === 'en' && englishURL ? englishURL : url, target: '_blank', rel: 'noopener' },
        s.lang === 'it' && it ? it : en));
    });
    const details = h('details', { class: 'src' }, h('summary', {}, ui.source),
      h('p', {}, ui.stops[s.stop].evidence), h('ul', {}, list));
    details.open = sourcesOpen;
    details.ontoggle = () => { sourcesOpen = details.open; };
    return details;
  }
  function renderPanel() {
    const { stop } = s, page = ui.stops[stop], a = act(stop);
    let hint = page.note;
    if (scoping()) hint = `${ui.illustrative}. ${hint}`;
    const focused = [...stopEl.querySelectorAll('button')].indexOf(document.activeElement);
    stopEl.replaceChildren(
      h('p', { class: `kicker ${tones[a]}` }, ui.acts[a], h('span', {}, `${stop + 1} ${ui.of} ${last + 1}`)),
      h('h1', {}, page.title),
      h('p', {}, page.story),
      controls(page),
      h('dl', { class: 'stats' }, ui.stats[stop].map(([value, text]) => h('div', {}, h('dt', {}, value), h('dd', {}, text)))),
      h('p', { class: 'hint' }, hint),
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
    else if (s.stop === last) next.textContent = '↻ ' + ui.restart;
    else next.textContent = ui.nextPrefix + ui.short[s.stop + 1] + ' →';
  }
  function tools() {
    for (const btn of document.querySelectorAll('[data-lang]')) btn.setAttribute('aria-pressed', String(btn.dataset.lang === s.lang));
    $('#callouts').textContent = ui.labels;
    $('#callouts').setAttribute('aria-pressed', String(s.labels));
    pause.hidden = !(model && (walking() || diving()));
    pause.textContent = s.paused ? ui.resume : ui.pause;
    pause.setAttribute('aria-pressed', String(s.paused));
    const forced = s.stop === 4 && s.phase === 2;
    light.hidden = !model || !aboard() || scoping();
    light.textContent = ui.lightRed;
    light.title = ui.lightHint;
    light.disabled = forced;
    light.setAttribute('aria-pressed', String(s.red || forced));
    $('#reset').textContent = ui.reset;
    $('#reset').hidden = !model && !walking();
    $('#clean').title = s.clean ? ui.restore : ui.clean;
    $('#clean').setAttribute('aria-label', $('#clean').title);
  }
  function overlays() {
    const page = ui.stops[s.stop];
    caption.textContent = !model ? ui.diagram : !s.stop ? (s.arrived ? ui.arrived : ui.walking)
      : scoping() ? ui.periscope : ui.model;
    compass.hidden = !model || !walking();
    compass.querySelector('span').textContent = ui.mapLabel;
    compass.setAttribute('aria-label', compass.getAttribute('aria-expanded') === 'true' ? ui.mapClose : ui.mapOpen);
    scope.hidden = !model || !scoping() || s.clean;
    app.classList.toggle('aboard', !!model && aboard() && !scoping());
    drawing.hidden = !!model;
    canvas.hidden = !model;
    labels.hidden = !model;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${page.title}. ${ui.canvas}`);
  }
  function render() {
    ui = S[s.lang];
    s.ui = ui;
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

  /* Quay map while walking: north up, drawn from the baked quay outline and the hull. */
  const toMap = (() => {
    if (!model) return null;
    const b = F.bearing * Math.PI / 180;
    const ax = [Math.sin(b), -Math.cos(b)], az = [Math.cos(b), Math.sin(b)];
    const raw = (x, z) => [x * ax[0] + z * az[0], x * ax[1] + z * az[1]];
    const hullOutline = [];
    for (let x = F.bow; x >= F.stern; x -= 1.5) hullOutline.push([x, -S.radius(x)]);
    for (let x = F.stern; x <= F.bow; x += 1.5) hullOutline.push([x, S.radius(x)]);
    const m = model.map;
    const pts = [...m.polygon, ...hullOutline, m.start];
    const xs = pts.map(p => raw(...p)[0]), ys = pts.map(p => raw(...p)[1]);
    const minX = Math.min(...xs) - 6, maxX = Math.max(...xs) + 6, minY = Math.min(...ys) - 6, maxY = Math.max(...ys) + 6;
    const k = Math.min(200 / (maxX - minX), 152 / (maxY - minY));
    const ox = (200 - k * (maxX - minX)) / 2, oy = (152 - k * (maxY - minY)) / 2;
    const f = (x, z) => { const [u, v] = raw(x, z); return [ox + (u - minX) * k, oy + (v - minY) * k]; };
    const d = list => 'M' + list.map(p => f(...p).map(n => n.toFixed(1)).join(' ')).join('L') + 'Z';
    const svg = compass.querySelector('svg');
    const ns = 'http://www.w3.org/2000/svg';
    const add = (tag, attrs) => {
      const el = document.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
      svg.insertBefore(el, $('#position'));
      return el;
    };
    add('rect', { class: 'water', width: 200, height: 152 });
    add('path', { class: 'quay', d: d(m.polygon) });
    add('path', { class: 'boat', d: d(hullOutline) });
    const [gx, gy] = f(...m.gangway);
    add('circle', { class: 'gate', cx: gx.toFixed(1), cy: gy.toFixed(1), r: 4.5 });
    const north = add('g', { class: 'north', transform: 'translate(186 16)' });
    north.innerHTML = '<path d="M0 -9L4 3H-4Z"/><text y="13" text-anchor="middle">N</text>';
    return { f, ax, az };
  })();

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
      el.innerHTML = '<b></b><i></i><span></span>';
      labels.append(el);
      pool[i] = el;
    }
    return pool[i];
  }
  function placeLabels(points) {
    let n = 0;
    const boxes = [], right = free.width - 6, floor = free.height - free.bottom - 6, ceiling = free.top;
    if (s.labels && !s.clean) {
      for (const [id, x, y] of points) {
        if (x < free.left + 6 || x > right || y < ceiling || y > floor) continue;
        const el = label(n), span = el.querySelector('span');
        span.textContent = ui.pins[id] || id;
        el.hidden = false;
        const sw = span.offsetWidth, sh = span.offsetHeight;
        const options = [[24, -34 - sh / 2, 'l'], [-24 - sw, -34 - sh / 2, 'r'], [24, 22, 'l'], [-24 - sw, 22, 'r'],
          [30, -70 - sh / 2, 'l'], [-30 - sw, -70 - sh / 2, 'r']];
        let pick = null;
        for (const option of options) {
          const bx = x + option[0], by = y + option[1];
          const inside = bx >= free.left + 4 && bx + sw <= right && by >= ceiling && by + sh <= floor;
          const clash = boxes.some(b => bx < b[2] + 4 && bx + sw + 4 > b[0] && by < b[3] + 3 && by + sh + 3 > b[1]);
          if (inside && !clash) { pick = option; break; }
        }
        if (!pick) { el.hidden = true; continue; }
        let [dx, dy, side] = pick;
        boxes.push([x + dx, y + dy, x + dx + sw, y + dy + sh]);
        el.style.transform = `translate(${x}px, ${y}px)`;
        span.style.left = `${dx}px`;
        span.style.top = `${dy}px`;
        const lx = side === 'l' ? dx : dx + sw, ly = dy + sh / 2, lead = el.querySelector('b');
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
      if (!compass.hidden && toMap) {
        const w = model.walk, [px, py] = toMap.f(w.x, w.z);
        const a = model.heading(), dx = Math.cos(a), dz = Math.sin(a);
        const sx = dx * toMap.ax[0] + dz * toMap.az[0], sy = dx * toMap.ax[1] + dz * toMap.az[1];
        $('#position').setAttribute('transform',
          `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${(Math.atan2(sy, sx) * 180 / Math.PI).toFixed(1)})`);
      }
      if (model.busy()) animate();
    } else drawing.innerHTML = S.illustrate(s, ui);
  }

  function resetCamera() {
    s.yaw = s.pitch = 0;
    s.zoom = 1;
  }
  function go(stop, { arrived = false, instant = false } = {}) {
    stop = clamp(stop, 0, last);
    const change = () => {
      pending = null;
      resetCamera();
      Object.assign(s, { stop, phase: 0, arrived: false });
      sourcesOpen = false;
      const w = walker();
      if (w) {
        w.reset();
        if (stop === 0 && arrived) w.board();
        s.arrived = stop === 0 && w.inside;
      } else s.arrived = stop === 0 && arrived;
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
    if (phase === s.phase) return;
    s.phase = phase;
    resetCamera();
    render();
    animate();
  }
  function arrived() {
    s.arrived = true;
    render();
    next.focus({ preventScroll: true });
  }
  function walkOn() {
    const w = walker();
    if (!w) { arrived(); return; }
    if (w.routing || w.entering || s.paused || reduced.matches) board();
    else { w.guide(); pager(); animate(); }
  }
  function board() {
    const w = walker();
    if (!w) { arrived(); return; }
    w.board();
    if (w.inside) arrived();
    else animate();
  }
  function restart(stop) {
    s.paused = reduced.matches;
    compass.setAttribute('aria-expanded', 'false');
    go(stop);
  }
  function advance() {
    if (walking()) walkOn();
    else if (s.stop === last) restart(0);
    else go(s.stop + 1);
  }
  function back() {
    if (s.stop === 1) go(0, { arrived: true });
    else if (s.stop > 0) go(s.stop - 1);
  }
  function togglePause() {
    s.paused = !s.paused;
    const w = walker();
    if (s.paused && w && walking() && !w.entering) w.stop();
    tools();
    pager();
    animate();
  }
  function toggleClean() {
    s.clean = !s.clean;
    app.classList.toggle('clean', s.clean);
    tools();
    overlays();
    layout();
  }
  function toggleLabels() {
    s.labels = !s.labels;
    tools();
    overlays();
    draw();
  }
  function toggleLight() {
    if (light.hidden || light.disabled) return;
    s.red = !s.red;
    tools();
    draw();
  }
  function reset() {
    const w = walker();
    if (s.stop === 0 && w) {
      if (s.arrived) w.look();
      else { w.reset(); pager(); }
    } else if (s.stop === 0) go(0, { instant: true });
    else resetCamera();
    draw();
  }

  function tick(now) {
    frame = null;
    const dt = then === null ? 0 : Math.min((now - then) / 1000, .1);
    const animateSea = model && diving() && !s.paused;
    if (animateSea && then !== null && !model.busy() && dt < 1 / 24) { animate(); return; }
    then = now;
    let more = false;
    const w = walker();
    if (w && walking()) {
      const routing = w.routing;
      more = w.step(dt, s.paused) || w.keysDown || w.routing;
      if (w.inside) { arrived(); return; }
      if (routing !== w.routing || w.entering) pager();
    }
    if (animateSea) {
      s.waterTime += dt;
      more = true;
    }
    draw();
    if (more || (model && model.busy())) animate();
    else then = null;
  }
  function animate() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }

  next.onclick = advance;
  prev.onclick = back;
  pause.onclick = togglePause;
  light.onclick = toggleLight;
  $('#callouts').onclick = toggleLabels;
  $('#clean').onclick = toggleClean;
  $('#reset').onclick = reset;
  compass.onclick = () => {
    compass.setAttribute('aria-expanded', String(compass.getAttribute('aria-expanded') !== 'true'));
    overlays();
  };
  for (const btn of document.querySelectorAll('[data-lang]')) {
    btn.onclick = () => { s.lang = btn.dataset.lang; ui = S[s.lang]; buildStrip(); render(); };
  }

  const moves = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase(), w = walker();
    if (k === 'escape' && s.clean) { toggleClean(); return; }
    if (e.target.matches('input') || ((k === ' ' || k === 'enter') && e.target.closest('button, summary, a'))) return;
    if (w && walking() && !w.entering && moves.includes(k)) {
      e.preventDefault();
      w.key(k, true);
      pager();
      animate();
      return;
    }
    if (e.repeat) return;
    if (k === 'arrowright') advance();
    else if (k === 'arrowleft') back();
    else if (k === ' ') { if (!pause.hidden) togglePause(); }
    else if (k >= '1' && k <= String(last + 1)) go(Number(k) - 1);
    else if (k === 'l') { s.lang = s.lang === 'it' ? 'en' : 'it'; ui = S[s.lang]; buildStrip(); render(); }
    else if (k === 'a') toggleLabels();
    else if (k === 'f') toggleClean();
    else if (k === 'r') reset();
    else if (k === 'n') toggleLight();
    else return;
    e.preventDefault();
  });
  document.addEventListener('keyup', e => walker()?.key(e.key.toLowerCase(), false));
  window.addEventListener('blur', () => walker()?.stop());
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    frame = then = null;
    if (!document.hidden) animate();
  });
  reduced.addEventListener('change', () => {
    s.reduced = reduced.matches;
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
    if (before && s.stop > 0) s.zoom = clamp(s.zoom * before / Math.max(1, spread()), .5, 2);
    else if (pointers.size === 1 && !tapAt) {
      if (s.stop === 0 && model) model.walk.turn(dx, dy);
      else {
        // Aboard and through the periscope the camera turns in place; outside it orbits.
        const inPlace = aboard();
        s.yaw += (inPlace ? 1 : -1) * dx * .005;
        s.pitch = clamp(s.pitch + (inPlace ? -1 : 1) * dy * .004, -1.3, 1.3);
      }
    }
    draw();
  };
  canvas.onlostpointercapture = e => pointers.delete(e.pointerId);
  canvas.onpointerup = e => {
    pointers.delete(e.pointerId);
    if (!tapAt || !model || !walking()) return;
    tapAt = null;
    model.tap(e.offsetX, e.offsetY);
    if (s.paused || reduced.matches) model.walk.finishRoute();
    if (model.walk.inside) arrived();
    else { pager(); animate(); }
  };
  canvas.onwheel = e => {
    if (s.stop === 0) return;
    e.preventDefault();
    s.zoom = clamp(s.zoom * Math.exp(e.deltaY * .001), .5, 2);
    draw();
  };
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    model = null;
    render();
  });

  new ResizeObserver(layout).observe(view);
  buildStrip();
  render();
})(Sauro);
