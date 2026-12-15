'use strict';

(function (F) {
  const $ = selector => document.querySelector(selector);
  const canvas = $('#gl'), gesture = $('#gesture'), pin = $('#pin'), target = $('#target');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const freshMorning = () => ({
    rest: 1, tray: [], press: [], mark: null, season: 0, oil: 2, oven: 1, bake: null,
    order: 0, break: 0, breakfast: null, inside: false
  });
  const s = {
    ...freshMorning(),
    lang: new URLSearchParams(location.search).get('lang') === 'it' ? 'it' : 'en',
    labels: true, clean: false, paused: reduced.matches
  };
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true }) ||
    canvas.getContext('webgl', { alpha: true, antialias: true });
  const renderer = gl && new THREE.WebGLRenderer({ canvas, context: gl, alpha: true });
  if (renderer) {
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  const bread = gl && F.bread();
  const square = gl && F.piazza(canvas, renderer, bread);
  let model = gl ? null : F.illustration($('#street'));
  document.body.classList.toggle('illustrated', !gl);
  let index, id, ui, copy, frame, pausedAt, started;
  const pointers = new Map();
  let tap, pull, walkFrame, lastStep, destination = 1, applying = false;
  const walking = () => !index && !s.inside && !!square;
  const shaping = () => id === 'tray' || id === 'press';
  const stops = F.stops;
  const oilStop = stops.findIndex(stop => stop.id === 'oil');
  const seasoned = () => s.season === 4 && !applying;
  const seasoning = () => id === 'oil' && !seasoned();
  const available = i => seasoned() ? i : Math.min(i, oilStop);
  const nextStop = () => (!index || (id === 'oil' && destination > oilStop)) ? destination : index + 1;
  const acts = [stops.slice(0, 6), stops.slice(6)];
  const nav = $('nav');
  const buttons = [];
  for (const group of acts) {
    const wrap = document.createElement('div');
    wrap.innerHTML = '<div class="act"></div><div class="stops"></div>';
    nav.append(wrap);
    for (const stop of group) {
      const i = stops.indexOf(stop);
      const b = document.createElement('button');
      b.innerHTML = `<b>${i + 1}</b><span></span>`;
      b.onclick = () => go(i);
      wrap.lastElementChild.append(b);
      buttons.push(b);
    }
  }

  function draw() {
    const [x, y, left] = !index && square ? square.render(s.breakfast !== null) : model.render();
    const clock = $('#bakeClock');
    clock.hidden = s.bake?.travel !== 1;
    if (!clock.hidden) {
      const seconds = Math.floor(1200 * s.bake.elapsed);
      clock.style.left = `${(canvas.clientWidth + left) / 2}px`;
      clock.querySelector('span').textContent = copy.timer;
      clock.querySelector('strong').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
      clock.querySelector('circle:last-child').setAttribute('stroke-dashoffset', 100 * (1 - s.bake.elapsed));
    }
    const breakfast = id === 'breakfast';
    const onScreen = x > left && x < canvas.clientWidth && y > 0 && y < canvas.clientHeight;
    const handle = id === 'break' && !s.break;
    target.hidden = !seasoning() || applying || !s.labels || x <= left || y < 0;
    if (!target.hidden) {
      target.style.left = `${x}px`;
      target.style.top = `${y}px`;
    }
    gesture.hidden = !shaping() && (!handle || !onScreen || y <= 55);
    const greeting = !index && s.inside;
    const minY = breakfast ? 44 : greeting ? 90 : 120;
    pin.hidden = shaping() || seasoning() || (!gl && !greeting && !breakfast) || !s.labels || handle || !onScreen || y < minY ||
      (id === 'oven' && (!s.oven || s.bake)) || (id === 'rest' && !s.rest);
    if (shaping()) {
      const landscape = canvas.clientHeight < 240 && canvas.clientWidth - left > 460;
      gesture.style.left = `${landscape ? left + 10 + gesture.offsetWidth / 2 : (canvas.clientWidth + left) / 2}px`;
      gesture.style.top = `${canvas.clientHeight - gesture.offsetHeight / 2 - 6}px`;
      return;
    }
    const el = handle ? gesture : pin;
    if (el.hidden) return;
    const edge = el.offsetWidth / 2 + 6;
    const gap = greeting || breakfast ? 12 : 32;
    let right = canvas.clientWidth;
    if (breakfast) {
      const tools = $('.tools');
      if (y - gap - el.offsetHeight < tools.offsetTop + tools.offsetHeight) right = tools.offsetLeft;
    }
    el.style.left = `${F.clamp(x, left + edge, right - edge)}px`;
    el.style.top = `${handle ? Math.min(canvas.clientHeight - 28, y) : y - gap}px`;
  }

  function atCounter() {
    s.inside = true;
    if (s.clean) $('#focus').click();
    $('article').scrollTop = 0;
    $('#sources').open = false;
    panel();
    draw();
    $('#controls button').focus({ preventScroll: true });
  }
  function walk(now) {
    const dt = F.clamp((now - lastStep) / 1000, .001, .4);
    lastStep = now;
    // Keep collision steps small even on software WebGL.
    const steps = Math.ceil(dt / .045);
    let moving;
    for (let i = 0; i < steps; i++) {
      moving = square.step(dt / steps, s.paused);
      if (!moving) break;
    }
    if (moving && dt > .085 && renderer.getPixelRatio() > .65) {
      renderer.setPixelRatio(Math.max(.65, renderer.getPixelRatio() * .7));
    }
    if (!moving) restoreResolution();
    walkFrame = moving ? requestAnimationFrame(walk) : 0;
    if (square.inside) atCounter();
    else draw();
  }
  function restoreResolution() {
    const ratio = Math.min(devicePixelRatio, 1.75);
    if (renderer && renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
  }
  function startWalk(guided = false) {
    if (guided && s.paused) {
      cancelAnimationFrame(walkFrame);
      walkFrame = 0;
      square.finishRoute();
      restoreResolution();
      if (square.inside) atCounter();
      else draw();
      return;
    }
    if (walkFrame) return;
    lastStep = performance.now();
    walkFrame = requestAnimationFrame(walk);
  }
  function stopWalk() {
    cancelAnimationFrame(walkFrame);
    walkFrame = 0;
    if (square) square.stop();
    restoreResolution();
  }
  function replay() {
    stopWalk();
    s.inside = false;
    s.breakfast = null;
    destination = 1;
    if (square) square.reset();
    $('article').scrollTop = 0;
    panel();
    update('reset');
  }
  window.addEventListener('blur', () => {
    if (walking() && !square.entering && walkFrame) { stopWalk(); draw(); }
  });
  function endApplication() {
    if (!applying) return;
    applying = false;
    const button = $('#controls button');
    const focused = document.activeElement === button;
    panel();
    if (button.hidden && focused) $('#next').focus({ preventScroll: true });
  }
  function bakeFrame(t) {
    // The return trip reverses the pickup. Only change the crust while the tray is out of sight.
    const distance = Math.min(t, 1 - t);
    function ease(start, end) {
      const p = F.clamp((distance - start) / (end - start), 0, 1);
      return p * p * (3 - 2 * p);
    }
    return {
      grip: ease(.03, .15), lift: ease(.15, .22), travel: ease(.21, .32),
      elapsed: F.clamp((t - .35) / .3, 0, 1)
    };
  }
  function progress(t) {
    if (s.bake) {
      s.bake = t === 1 ? null : bakeFrame(t);
      if (t >= .5 && !s.oven) {
        s.oven = 1;
        model.set(id, s, 'baked');
      }
      if (!s.bake) controls();
    }
    model.progress(t * t * (3 - 2 * t));
    if (t === 1) endApplication();
    draw();
  }
  function tick(now) {
    const duration = s.bake ? 6800 : applying ? 1900 : id === 'rest' ? 1250 : shaping() ? 230 : 670;
    const t = F.clamp((now - started) / duration, 0, 1);
    progress(t);
    frame = t < 1 ? requestAnimationFrame(tick) : 0;
  }

  function update(action, point) {
    cancelAnimationFrame(frame);
    frame = pausedAt = 0;
    if (!index && square) {
      square.resize();
      draw();
      return;
    }
    if (!model) model = F.bakery(canvas, renderer, bread);
    if (action === 'stop') model.resize();
    if (id === 'oven' && (action === 'stop' || action === 'replay')) {
      s.bake = s.paused ? null : bakeFrame(0);
      s.oven = s.paused ? 1 : 0;
      controls();
    }
    model.set(id, s, action, point);
    const animate = gl && !s.paused && action !== 'reset' &&
      (action === 'change' || action === 'season' || id === 'rest');
    if (animate || s.bake) {
      started = performance.now();
      tick(started);
    } else {
      progress(1);
    }
  }

  function tools() {
    $('#labels').textContent = ui.labels;
    $('#labels').setAttribute('aria-pressed', s.labels);
    $('#pause').textContent = s.paused ? ui.resume : ui.pause;
    $('#pause').setAttribute('aria-pressed', s.paused);
    $('#reset').textContent = !index && s.inside ? ui.walkAgain : ui.reset;
    $('#focus').title = s.clean ? ui.show : ui.hide;
    $('#focus').setAttribute('aria-label', $('#focus').title);
    $('#focus').setAttribute('aria-pressed', s.clean);
    $('#notice').hidden = !!gl || shaping();
    $('#notice').textContent = ui.nogl;
    $('#reset').hidden = !gl && (index || !s.inside);
    $('#labels').hidden = !gl || (!index && s.inside);
    $('#pause').hidden = (!gl && id !== 'oven') || (!index && s.inside);
    $('#credit').hidden = !walking();
    const compass = $('#compass');
    compass.hidden = !walking();
    const city = compass.getAttribute('aria-expanded') === 'true';
    compass.title = city ? ui.localMap : ui.cityMap;
    compass.setAttribute('aria-label', compass.title);
    $('#compass span').textContent = city ? 'Carmine ↙' : 'Genova ↗';
    $('#doorLabel').textContent = ui.door;
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === s.lang));
  }

  function controls() {
    const complete = shaping() && s[id].length === F.patches.length;
    const done = complete || (id === 'order' && s.order) || (id === 'break' && s.break) ||
      (!index && s.breakfast !== null);
    $('#note').innerHTML = done ? copy.done : copy.note;
    if (!gl && !index && !s.inside) $('#note').textContent = ui.nogl;
    gesture.textContent = shaping() ? `${complete ? ui.finished : ui.tap} · ${s[id].length} / ${F.patches.length}` : ui.pull;
    gesture.disabled = complete;
    gesture.classList.toggle('pull', id === 'break');
    pin.classList.toggle('breakfast', id === 'breakfast');
    const point = (id === 'oil' && s.oil !== 1) || (id === 'order' && s.order) ||
      (id === 'break' && s.break === 1);
    pin.textContent = point ? (s.mark ? ui.yours : ui.sample) : copy.label;
    if (!index && s.inside) pin.textContent = s.breakfast === null ? 'Buongiorno!' : 'Subito!';
    const area = $('#controls');
    const options = copy.options || [];
    if (area.childElementCount !== options.length) {
      area.replaceChildren();
      options.forEach((_, i) => {
        const button = document.createElement('button');
        button.onclick = () => choose(shaping() ? ['finish', 'undo', 'restart'][i] : i);
        area.appendChild(button);
      });
    }
    options.forEach((text, i) => {
      const button = area.children[i];
      button.textContent = text;
      button.removeAttribute('aria-disabled');
      if (seasoning() && i === 0) {
        button.textContent = applying ? copy.applying[s.season / 2 - 1] : `${s.season + 1} / 4 · ${copy.actions[s.season]}`;
        button.setAttribute('aria-disabled', applying);
        button.setAttribute('aria-live', 'polite');
      } else button.removeAttribute('aria-live');
      button.disabled = shaping() && (i === 0 ? complete : !s[id].length);
      button.hidden = (id === 'break' && (s.break ? i === 0 : i !== 0)) ||
        (id === 'oil' && (i === 3 ? !s.season : seasoning() ? i !== 0 : i === 0)) || (id === 'order' && s.order);
      if (id === 'oven') {
        button.hidden = s.bake ? i !== 2 : i === 2 && s.paused;
        if (s.bake) button.textContent = copy.skip;
      }
      const single = shaping() || id === 'order' || (id === 'oil' && (i === 0 || i === 3)) || (id === 'break' && i === 0);
      button.classList.toggle('primary', single && i === 0);
      button.removeAttribute('aria-pressed');
      if (!single && !(id === 'oven' && i === 2)) button.setAttribute('aria-pressed', s[index ? id : 'breakfast'] === i);
    });
  }

  function panel() {
    ui = F[s.lang];
    const counter = !index && s.inside;
    copy = counter ? ui.counter : ui[id];
    document.body.classList.toggle('walking', walking());
    document.body.classList.toggle('ordering', counter);
    document.body.classList.toggle('seasoning', seasoning());
    document.documentElement.lang = s.lang;
    document.title = `Fugassa · ${ui.subtitle}`;
    canvas.setAttribute('aria-label', `${copy.title}. ${!gl ? ui.nogl : index ? ui.hint : copy.note}`);
    nav.setAttribute('aria-label', ui.tour);
    const act = i => `${i ? 'II' : 'I'} · ${ui.acts[i]}`;
    document.querySelectorAll('.act').forEach((el, i) => el.textContent = act(i));
    buttons.forEach((button, i) => {
      const name = ui[stops[i].id].short;
      button.querySelector('span').textContent = name;
      button.title = name;
      button.disabled = (i > 0 && s.breakfast === null) || i > available(i);
      button.setAttribute('aria-label', `${i + 1}. ${name}`);
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    $('#subtitle').textContent = ui.subtitle;
    $('#home').textContent = ui.home;
    $('#act').textContent = act(index < acts[0].length ? 0 : 1);
    $('#count').textContent = `${index + 1} / ${stops.length}`;
    $('h1').textContent = copy.title;
    const body = id === 'oil' && seasoned() ? copy.done : copy.body;
    $('#body').innerHTML = body.split('\n').map(text => `<p>${text}</p>`).join('');
    $('#recipe').hidden = id !== 'rest' && !shaping();
    $('#recipe summary').textContent = ui.ingredients;
    $('#recipe dl').innerHTML = ui.batch.map(([name, amount]) => `<dt>${name}</dt><dd>${amount}</dd>`).join('');
    $('#recipe p').textContent = ui.extraOil;
    $('#recco').hidden = id !== 'order';
    $('#recco summary').textContent = ui.recco;
    $('#recco p').innerHTML = ui.contrast;
    $('#sources summary').textContent = ui.sources;
    const sourceNote = ui[id].sourceNote;
    $('#sources p').hidden = !sourceNote;
    $('#sources p').innerHTML = sourceNote || '';
    $('#sources ul').innerHTML = stops[index].sources.map(key => {
      const [name, url, english] = F.sources[key];
      const link = s.lang === 'en' && english ? english : url;
      return `<li><a href="${link}" target="_blank" rel="noopener">${name}</a></li>`;
    }).join('');
    $('#prev').disabled = !index && !counter;
    $('#prev').setAttribute('aria-label', counter ? ui.walkAgain : ui.prev);
    $('#next').disabled = (counter && s.breakfast === null) || seasoning();
    const next = counter ? available(destination) : nextStop();
    $('#next').textContent = counter ? (s.breakfast === null ? ui.select :
      destination === 1 ? ui.process : `${ui.next} · ${ui[stops[next].id].short}`) : !index ? ui.start :
      id === 'breakfast' ? ui.restart : `${ui.next} · ${ui[stops[next].id].short}`;
    tools();
    controls();
  }

  function go(i) {
    if (i < 0 || i >= stops.length || (i && s.breakfast === null)) return;
    i = available(i);
    if (i === index) return;
    if ((i !== oilStop && i !== 0) || seasoned()) destination = 1;
    finishMotion();
    stopWalk();
    index = i;
    id = stops[i].id;
    pointers.clear();
    pull = tap = null;
    $('article').scrollTop = 0;
    $('#sources').open = $('#recco').open = false;
    $('#recipe').open = id === 'rest';
    panel();
    update('stop');
  }

  function advance() {
    if (id !== 'breakfast') return go(nextStop());
    finishMotion();
    if (s.clean) $('#focus').click();
    Object.assign(s, freshMorning());
    destination = 1;
    square?.reset();
    $('#compass').setAttribute('aria-expanded', 'false');
    if (location.hash) history.replaceState(history.state, '', location.href.split('#')[0]);
    go(0);
  }

  function showIngredients() {
    const card = $('#recipe');
    card.open = true;
    if (!s.clean) card.scrollIntoView({ block: 'nearest' });
  }

  function workDough(action, point) {
    const done = s[id];
    if (action === 'tap') {
      if (done.length === F.patches.length) return;
      const patch = F.nextPatch(done, point);
      if (!done.length) showIngredients();
      s[id] = [...done, patch];
      if (id === 'press' && patch === 4) s.mark = point ? F.mark(...point) : F.mark();
    } else if (action === 'finish') {
      s[id] = [...done, ...F.patches.filter(i => !done.includes(i))];
      if (id === 'press' && !s.mark) s.mark = F.mark();
    } else {
      s[id] = action === 'undo' ? done.slice(0, -1) : [];
      if (id === 'press' && !s.press.includes(4)) s.mark = null;
    }
  }
  function choose(i, point) {
    if (!index) {
      if (!s.inside) return;
      s.breakfast = i;
      panel();
      draw();
      return;
    }
    if (id === 'oil' && i === 0 && (applying || seasoned())) return;
    if (id === 'oven' && i === 2) {
      if (s.bake) finishMotion();
      else update('replay');
      return;
    }
    finishMotion();
    const active = document.activeElement;
    const season = id === 'oil' && i === 0;
    if (shaping()) workDough(i, point);
    else if (id === 'order') s.order = 1;
    else if (season) {
      s.season++;
      applying = !!gl && !s.paused && s.season % 2 === 0;
    } else if (id === 'oil' && i === 3) {
      s.season = 0;
      s.oil = 2;
    } else if (id === 'break') s.break = i || 2;
    else s[id] = i;
    if (id === 'oil') panel();
    else controls();
    update(season ? 'season' : 'change', point);
    if (shaping() && gesture.disabled) $('article').scrollTop = 0;
    if (active.hidden || active.disabled) {
      const next = shaping() && gesture.disabled ? $('#next') : $('#controls button:not([hidden]):enabled');
      (next || $('#next')).focus({ preventScroll: true });
    }
  }

  function language(lang) {
    s.lang = lang;
    panel();
    draw();
  }
  document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => language(b.dataset.lang));
  $('#prev').onclick = () => index ? go(index - 1) : replay();
  $('#next').onclick = () => {
    if (index || s.inside) advance();
    else if (!square) atCounter();
    else {
      square.guide();
      startWalk(true);
    }
  };
  $('#labels').onclick = () => { s.labels = !s.labels; tools(); draw(); };
  $('#compass').onclick = e => {
    const button = e.currentTarget;
    button.setAttribute('aria-expanded', button.getAttribute('aria-expanded') !== 'true');
    tools();
    draw();
  };
  $('#reset').onclick = () => {
    if (applying || s.bake) finishMotion();
    if (index) update('reset');
    else replay();
  };
  $('#focus').onclick = () => {
    s.clean = document.body.classList.toggle('clean');
    tools();
    resize();
  };
  $('#pause').onclick = () => {
    s.paused = !s.paused;
    if (walking() && s.paused && !square.entering) { stopWalk(); draw(); }
    else if (s.paused && frame) {
      cancelAnimationFrame(frame);
      pausedAt = performance.now();
    } else if (!s.paused && pausedAt) {
      started += performance.now() - pausedAt;
      pausedAt = 0;
      frame = requestAnimationFrame(tick);
    }
    if (id === 'oven') controls();
    tools();
  };
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (walking() && /^(w|a|s|d|arrow(up|left|down|right))$/.test(key)) {
      e.preventDefault();
      if (square.entering) return;
      square.key(key, true);
      startWalk();
    } else if (key === 'arrowright') {
      if (!e.repeat || id !== 'breakfast') advance();
    } else if (key === 'arrowleft') go(index - 1);
    else if (key === 'l') language(s.lang === 'en' ? 'it' : 'en');
    else if (key === 'a') $('#labels').click();
    else if (key === 'r') $('#reset').click();
    else if (key === 'f' || (s.clean && key === 'escape')) $('#focus').click();
    else if (key === ' ' && !e.target.closest('button,summary,a')) {
      e.preventDefault();
      $('#pause').click();
    } else if (/^[1-9]$/.test(key)) go(Number(key) - 1);
  });
  window.addEventListener('keyup', e => {
    if (walking()) square.key(e.key.toLowerCase(), false);
  });

  function finishMotion() {
    if (!frame) return;
    cancelAnimationFrame(frame);
    frame = pausedAt = 0;
    progress(1);
  }
  function zoom(factor) {
    model.view.zoom = F.clamp(model.view.zoom * factor, .52, 1.44);
    draw();
  }
  canvas.onwheel = e => {
    if (!gl || !index) return;
    e.preventDefault();
    finishMotion();
    zoom(Math.exp(F.clamp(e.deltaY * .001, -.24, .24)));
  };
  canvas.onpointerdown = e => {
    if (e.button !== 0 || (!index && !walking()) || (applying && !s.paused)) return;
    finishMotion();
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
    tap = pointers.size === 1 ? e : null;
  };
  canvas.onpointermove = e => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    pointers.set(e.pointerId, e);
    if (tap && Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) < 6) return;
    tap = null;
    if (!gl) return;
    if (!index) {
      if (walking() && pointers.size === 1) {
        square.turn(e.clientX - last.clientX, e.clientY - last.clientY);
        draw();
      }
      return;
    }
    if (pointers.size === 1) {
      model.view.az -= (e.clientX - last.clientX) * .007;
      model.view.el = F.clamp(model.view.el + (e.clientY - last.clientY) * .006, .18, 1.53);
      draw();
    } else if (pointers.size === 2) {
      const other = [...pointers.values()].find(p => p.pointerId !== e.pointerId);
      const distance = p => Math.max(1, Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY));
      zoom(distance(last) / distance(e));
    }
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
    if (!pointers.delete(e.pointerId)) return;
    if (tap && walking() && e.type === 'pointerup') {
      square.tap(e.clientX, e.clientY);
      startWalk(true);
    }
    if (tap && (shaping() || id === 'rest') && e.type === 'pointerup') {
      const point = model.pick(e.clientX, e.clientY);
      if (point && shaping()) choose('tap', point);
      if (point && id === 'rest') showIngredients();
    }
    if (tap && seasoning() && e.type === 'pointerup') {
      const hit = model.pick(e.clientX, e.clientY);
      const expected = ['bottle', 'dough', 'bowl', 'dough'][s.season];
      const ring = target.getBoundingClientRect();
      const inRing = !target.hidden && Math.hypot(e.clientX - ring.left - ring.width / 2,
        e.clientY - ring.top - ring.height / 2) <= ring.width / 2;
      if (expected === 'dough' ? Array.isArray(hit) : hit === expected || (!hit && inRing)) choose(0, hit);
      else if (!s.paused) target.animate([{ transform: 'translate(-50%, -50%) scale(1.35)' }, {}], 300);
    }
    tap = null;
  };
  gesture.onclick = () => {
    if (shaping()) choose('tap');
    else if (id === 'break' && !s.break) choose(0);
  };
  gesture.onpointerdown = e => {
    if (id !== 'break' || pull) return;
    gesture.setPointerCapture(e.pointerId);
    pull = e;
  };
  gesture.onpointermove = e => {
    if (pull && e.pointerId === pull.pointerId && gl) {
      model.pull(Math.min(1, Math.abs(e.clientX - pull.clientX) / 80));
      draw();
    }
  };
  gesture.onpointerup = e => {
    if (pull && e.pointerId === pull.pointerId) {
      pull = null;
      choose(0);
    }
  };
  gesture.onlostpointercapture = () => {
    if (pull && gl) {
      model.pull(0);
      draw();
    }
    pull = null;
  };
  function resize() {
    (!index && square ? square : model).resize();
    draw();
  }
  window.addEventListener('resize', resize);
  const fromHash = () => Math.max(0, stops.findIndex(stop => stop.id === location.hash.slice(1)));
  function route() {
    if (s.breakfast === null) {
      destination = fromHash() || 1;
      go(0);
    } else go(fromHash());
  }
  window.addEventListener('hashchange', route);
  route();
})(window.FG);
