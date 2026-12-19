'use strict';

(function (B) {
  const $ = selector => document.querySelector(selector);
  const app = $('#app'), view = $('#view'), canvas = $('#gl'), panel = $('#panel'), line = $('#line');
  const strip = $('#strip'), stopEl = $('#stop'), wipe = $('#wipe'), labels = $('#labels');
  const locator = $('#locator'), caption = $('#caption'), compass = $('#compass'), drawing = $('#drawing');
  const prev = $('#prev'), next = $('#next'), pause = $('#pause');
  const gl = canvas.getContext('webgl2', { antialias: true }) || canvas.getContext('webgl', { antialias: true });
  let model = null;
  try { model = gl && B.build(canvas, gl); } catch (error) { console.warn(error); }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 860px)');
  const s = {
    lang: new URLSearchParams(location.search).get('lang') === 'it' ? 'it' : 'en',
    stop: 0, phase: 0, demo: 0, progress: 0, arrived: false, paused: reduced.matches,
    labels: true, clean: false, yaw: 0, pitch: 0, zoom: 1
  };
  const groups = [[0], [1, 2, 3, 4], [5, 6]], tones = ['quay', 'works', 'ride'];
  const travel = 40;
  const pointers = new Map(), pool = [];
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
  const act = stop => stop ? stop < 5 ? 1 : 2 : 0;
  const walking = () => s.stop === 0 && !s.arrived;
  const orbit = () => (s.stop > 0 && s.stop < 5) || (s.stop === 5 && s.phase === 1);
  const walker = () => model && model.walk;
  let ui = B[s.lang], frame = null, last = null, pending = null, sourcesOpen = false;
  let slider = null, sliderText = null, meterHeight = null, meterTurn = null;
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
  const number = (v, digits) => v.toFixed(digits).replace('.', s.lang === 'it' ? ',' : '.');

  function pose() {
    if (s.stop >= 5) return { height: travel * s.progress, angle: 2 * Math.PI * s.progress };
    const sliding = (s.stop === 2 || s.stop === 3) && s.phase === 2;
    return {
      height: sliding ? travel * s.demo : s.stop === 4 ? 9 : 0,
      angle: s.stop === 4 && s.phase === 2 ? s.demo * 2 * Math.PI : 0
    };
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
    $('#line').setAttribute('aria-label', ui.nav);
    for (const btn of strip.querySelectorAll('button')) {
      const n = Number(btn.dataset.stop);
      btn.title = ui.stops[n].title;
      btn.setAttribute('aria-label', `${n + 1} · ${ui.stops[n].title}`);
      btn.classList.toggle('done', n < s.stop || (n === s.stop && n === 0 && s.arrived));
      if (n === s.stop) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    }
  }

  function seg(choices, two) {
    return h('div', { class: two ? 'seg two' : 'seg', role: 'group' }, choices.map((label, i) =>
      h('button', { type: 'button', 'aria-pressed': String(s.phase === i), onclick: () => select(i) }, label)));
  }
  function adjuster() {
    slider = h('input', { type: 'range', min: 0, max: 100, step: 1 });
    sliderText = h('span');
    slider.oninput = () => {
      if (s.stop === 5) {
        s.progress = slider.valueAsNumber / 100;
        if (!s.paused) { s.paused = true; tools(); }
      } else s.demo = slider.valueAsNumber / 100;
      draw();
    };
    return h('label', { class: 'adjust' }, sliderText, slider);
  }
  function meters() {
    meterHeight = h('b');
    meterTurn = h('b');
    return h('div', { class: 'meters', 'aria-live': 'off' },
      h('div', {}, meterHeight, h('span', {}, ui.height)), h('div', {}, meterTurn, h('span', {}, ui.rotation)));
  }
  function controls(page) {
    const { stop, phase } = s;
    let info = page.info[stop === 0 ? Number(s.arrived) : phase];
    if (!model && walking()) info = ui.diagramWalk;
    if (!model && stop === 5) info = ui.diagramViews[phase];
    const note = h('p', { class: 'note' }, info);
    slider = meterHeight = meterTurn = null;
    if (stop === 0) {
      if (s.arrived) return h('div', { class: 'ctl' }, note);
      return h('div', { class: 'ctl' }, note, h('div', { class: 'acts' },
        h('button', { type: 'button', class: 'primary', onclick: walkOn }, ui.walkCta),
        h('button', { type: 'button', onclick: board }, ui.board)));
    }
    if (stop < 5) return h('div', { class: 'ctl' }, seg(page.choices), note,
      phase === 2 && stop >= 2 ? adjuster() : null);
    if (stop === 5) return h('div', { class: 'ctl' }, seg(page.choices, true), note, adjuster(), meters());
    return h('div', { class: 'ctl' }, seg(page.choices), note,
      h('div', { class: 'acts' }, h('button', { type: 'button', onclick: () => restart(5) }, ui.replay)), meters());
  }
  function sources() {
    const list = B.sources[s.stop].map(key => {
      const [url, en, it, englishURL] = B.references[key];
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
    let hint = page.note + (stop === 5 && reduced.matches ? ' ' + ui.still : '');
    if (!model && stop === 1) hint = ui.diagramForces;
    if (!model && stop === 6) hint = ui.diagramTop;
    const focused = [...stopEl.querySelectorAll('button')].indexOf(document.activeElement);
    stopEl.replaceChildren(
      h('p', { class: `kicker ${tones[a]}` }, ui.acts[a], h('span', {}, `${stop + 1} ${ui.of} 7`)),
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
    else if (s.stop === 6) next.textContent = '↻ ' + ui.restart;
    else next.textContent = ui.nextPrefix + ui.short[s.stop + 1] + ' →';
  }
  function tools() {
    for (const btn of document.querySelectorAll('[data-lang]')) btn.setAttribute('aria-pressed', String(btn.dataset.lang === s.lang));
    $('#callouts').textContent = ui.labels;
    $('#callouts').setAttribute('aria-pressed', String(s.labels));
    pause.hidden = !(s.stop === 5 || (model && walking()));
    pause.textContent = s.paused ? ui.resume : ui.pause;
    pause.setAttribute('aria-pressed', String(s.paused));
    $('#reset').textContent = ui.reset;
    $('#reset').hidden = !model && !walking();
    $('#clean').title = s.clean ? ui.restore : ui.clean;
    $('#clean').setAttribute('aria-label', $('#clean').title);
  }
  function overlays() {
    const page = ui.stops[s.stop];
    locator.hidden = !model || s.stop !== 3 || !s.labels;
    caption.textContent = !model ? ui.diagram : !s.stop ? (s.arrived ? ui.arrived : ui.walking) : ui.model;
    compass.hidden = !model || !walking();
    compass.querySelector('span').textContent = ui.mapLabel;
    compass.setAttribute('aria-label', compass.getAttribute('aria-expanded') === 'true' ? ui.mapClose : ui.mapOpen);
    $('#mapCity').textContent = ui.mapCity;
    $('#mapHarbour').textContent = ui.mapHarbour;
    drawing.hidden = !!model;
    canvas.hidden = !model;
    labels.hidden = !model;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${page.title}. ${ui.canvas}`);
  }
  function render() {
    ui = B[s.lang];
    document.documentElement.lang = s.lang;
    document.title = 'Il Bigo — La salita · Genova Stories';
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
        span.textContent = ui.pins[id] || ui[id] || id;
        el.hidden = false;
        const sw = span.offsetWidth, sh = span.offsetHeight;
        const options = [[24, -34 - sh / 2, 'l'], [-24 - sw, -34 - sh / 2, 'r'], [24, 22, 'l'], [-24 - sw, 22, 'r']];
        let pick = options[0];
        for (const option of options) {
          const bx = x + option[0], by = y + option[1];
          const inside = bx >= free.left + 4 && bx + sw <= right && by >= ceiling && by + sh <= floor;
          const clash = boxes.some(b => bx < b[2] && bx + sw > b[0] && by < b[3] && by + sh > b[1]);
          if (inside && !clash) { pick = option; break; }
        }
        let [dx, dy, side] = pick;
        dx = clamp(x + dx, free.left + 4, Math.max(free.left + 4, right - sw)) - x;
        dy = clamp(y + dy, ceiling, Math.max(ceiling, floor - sh)) - y;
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
    const p = pose();
    if (model) {
      placeLabels(model.draw(s, p));
      if (!locator.hidden) locator.innerHTML = B.locator(s.phase, p.height);
      if (!compass.hidden) {
        const w = model.walk;
        $('#position').setAttribute('transform',
          `translate(${((w.x + 40) * 1.2).toFixed(1)} ${((60 - w.z) * 1.2).toFixed(1)}) rotate(${model.heading().toFixed(1)})`);
      }
    } else drawing.innerHTML = B.illustrate(s, p, ui);
    if (meterHeight) {
      meterHeight.textContent = `${number(p.height, 1)} m`;
      meterTurn.textContent = `${Math.round(p.angle * 180 / Math.PI)}°`;
    }
    if (slider) {
      const ratio = s.stop === 5 ? s.progress : s.demo;
      if (document.activeElement !== slider || s.stop === 5) slider.value = Math.round(ratio * 100);
      const height = `${number(p.height, 1)} m`;
      const value = s.stop === 5 ? height : s.stop === 4 ? `${Math.round(s.demo * 360)}°` : `${Math.round(s.demo * 100)}% · ${height}`;
      sliderText.textContent = `${s.stop === 5 ? ui.altitude : s.stop === 4 ? ui.angle : ui.demo} · ${value}`;
      slider.setAttribute('aria-valuetext', value);
    }
  }

  function resetCamera() {
    s.yaw = s.pitch = 0;
    s.zoom = 1;
  }
  function go(stop, { arrived = false, instant = false } = {}) {
    stop = clamp(stop, 0, 6);
    const change = () => {
      pending = null;
      resetCamera();
      Object.assign(s, { stop, phase: 0, demo: 0, progress: stop === 6 ? 1 : 0, arrived: false });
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
    s.demo = 0;
    resetCamera();
    render();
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
    else if (s.stop === 6) restart(0);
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
    if (s.stop === 0 && w) {
      if (s.arrived) w.look();
      else { w.reset(); pager(); }
    } else if (s.stop === 0) go(0, { instant: true });
    else resetCamera();
    draw();
  }

  function tick(now) {
    frame = null;
    const dt = last === null ? 0 : Math.min((now - last) / 1000, .1);
    last = now;
    let more = false;
    const w = walker();
    if (w && walking()) {
      const routing = w.routing;
      more = w.step(dt, s.paused) || w.keysDown || w.routing;
      if (w.inside) { arrived(); return; }
      if (routing !== w.routing || w.entering) pager();
    }
    if (s.stop === 5 && !s.paused) {
      s.progress = Math.min(1, s.progress + dt / 24);
      if (s.progress === 1) { go(6, { instant: true }); return; }
      more = true;
    }
    draw();
    if (more) animate();
    else last = null;
  }
  function animate() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }

  next.onclick = advance;
  prev.onclick = back;
  pause.onclick = togglePause;
  $('#callouts').onclick = toggleLabels;
  $('#clean').onclick = toggleClean;
  $('#reset').onclick = reset;
  compass.onclick = () => {
    compass.setAttribute('aria-expanded', String(compass.getAttribute('aria-expanded') !== 'true'));
    overlays();
  };
  for (const btn of document.querySelectorAll('[data-lang]')) {
    btn.onclick = () => { s.lang = btn.dataset.lang; ui = B[s.lang]; buildStrip(); render(); };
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
    else if (k >= '1' && k <= '7') go(Number(k) - 1);
    else if (k === 'l') { s.lang = s.lang === 'it' ? 'en' : 'it'; ui = B[s.lang]; buildStrip(); render(); }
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
    if (!document.hidden) animate();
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
      if (s.stop === 0 && model) model.walk.turn(dx, dy);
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
    if (!tapAt || !model || !walking()) return;
    tapAt = null;
    model.tap(e.offsetX, e.offsetY);
    if (s.paused || reduced.matches) model.walk.finishRoute();
    if (model.walk.inside) arrived();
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

  new ResizeObserver(layout).observe(view);
  buildStrip();
  render();
})(Bigo);
