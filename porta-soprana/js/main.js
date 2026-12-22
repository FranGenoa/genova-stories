'use strict';

(function (S, T) {
  const F = S.form;
  const $ = selector => document.querySelector(selector);
  const app = $('#app'), view = $('#view'), canvas = $('#gl'), panel = $('#panel'), line = $('#line');
  const strip = $('#strip'), stopEl = $('#stop'), wipe = $('#wipe'), labels = $('#labels');
  const caption = $('#caption'), compass = $('#compass'), plan = $('#plan'), mapToggle = $('#mapToggle'), drawing = $('#drawing');
  const prev = $('#prev'), next = $('#next');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 860px)');
  const last = F.stops.length - 1;
  const groups = [[0, 1, 2, 3], [4, 5, 6], [7]], tones = ['quay', 'house', 'cloister'];
  const subjects = ['gate', 'house', 'cloister'];
  const roomOf = { 5: ['house_shop', 'house_rear_room', 'house_dining_upper'] };
  const s = {
    lang: new URLSearchParams(location.search).get('lang') === 'it' ? 'it' : 'en',
    stop: 0, phase: 0, labels: true, clean: false, yaw: 0, pitch: 0, zoom: 1
  };
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
  const act = stop => stop < 4 ? 0 : stop < 7 ? 1 : 2;
  const pointers = new Map(), pool = [];
  let ui = S[s.lang], frame = null, pending = null, sourcesOpen = false, mapLang = null;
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

  /* ------------------------------------------------------------------ 3D model */
  let model = null;
  try {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
    const base = gl && S.makeScene(canvas, gl);
    if (base) {
      const { scene, palette } = base;
      const city = S.city.build(T, { palette });
      scene.add(city);
      const streets = S.dressCity(city);
      const landmarks = S.landmarks(scene, palette);
      for (const name of ['city-bastion', 'city-retaining']) landmarks.dressStone(city.getObjectByName(name));
      const inside = S.interior(scene, palette, {});
      inside.group.visible = false;
      for (const group of [landmarks.group, inside.group, city]) group.traverse(mesh => {
        if (!mesh.isMesh || mesh.material.transparent || mesh.name === 'city-far') return;
        mesh.receiveShadow = true;
        mesh.castShadow = group !== city || mesh.name === 'city-trees';
      });
      model = Object.assign(base, {
        city, landmarks, inside, streets, trees: city.getObjectByName('city-trees')
      });
    }
  } catch (error) { console.warn(error); model = null; }

  /* Views: phase 0 uses the contract camera; later phases look at what the phase describes. */
  const A = model ? model.landmarks.anchors : {}, P = model ? model.landmarks.pins : {}, I = model ? model.inside.pins : {};
  const arr = v => [v.x, v.y, v.z];
  const near = (v, d) => ({ camera: [v.x + d[0], v.y + d[1], v.z + d[2]], target: arr(v) });
  const phaseViews = model ? {
    0: [null, { camera: [62, 8, 14], target: [1, 20.4, 1] }, { camera: [-6, 32, 30], target: [36, 2, -8] }],
    1: [{ camera: [22, 13, 16], target: [1, 15, 1] }, { camera: [-24, 11, 10], target: [0, 11, 1] }, { camera: [20, 46, 24], target: [1, 32, 1] }],
    2: [null, { camera: [-12, 7, 3], target: [0, 8, 0] }, near(A.shrine, [-7, 1, 3])],
    3: [null, { camera: [13, 14, 10], target: [2, 16, 1] }, { camera: [-15, 9, -9], target: [0, 9, -3] }],
    4: [{ camera: [59, 5.3, 15], target: [52, 4.35, -2] }, null, { camera: [70.5, 8.1, 5.2], target: [51.64, 4, -6.49] }],
    5: [null, near(I.hearth, [10.2, 3.5, -.65]), near(I.upper, [8.6, 1.9, -3])],
    6: [near(A.housePlaque, [2, -1.5, 10]), null, { camera: [69, 6.8, -7], target: [51.64, 4.2, -6.49] }],
    7: [null, { camera: [34.15, 3.85, -17.85], target: [39.8, 3.55, -10.9] }, { camera: [71, 70, 59], target: [30, 6, 4] }]
  } : {};
  function baseView(stop = s.stop, phase = s.phase) {
    const v = (phaseViews[stop] || [])[phase];
    return v || F.stops[stop];
  }

  // Callouts for each stop and phase: [text, world point].
  function callouts() {
    if (!model) return [];
    const p = ui.pins, r = ui.rooms;
    const lists = {
      0: [[[p.outerArch, A.outerArch], [ui.mapPins.house, P.house]],
        [[p.outerArch, A.outerArch], [p.towersClosed, P.northTower]],
        [[p.house, P.house], [p.cloister, P.cloister], [ui.mapPins.gate, P.gate]]],
      1: [[[p.outerArch, A.outerArch], [p.battlements, A.battlementsNorth]],
        [[p.innerArch, A.innerPorch], [p.shrine, A.shrine]],
        [[p.battlements, A.battlementsNorth], [p.battlements, A.battlementsSouth]]],
      2: [[[p.inscriptionNorth, A.inscriptionNorth], [p.inscriptionSouth, A.inscriptionSouth]],
        [[p.innerArch, A.innerPorch], [p.columns, A.innerPorch.clone().setY(A.innerPorch.y - 2)]],
        [[p.shrine, A.shrine]]],
      3: [[[p.battlements, A.battlementsNorth], [p.battlements, A.curtainBattlements]],
        [[p.towersClosed, P.northTower]],
        [[p.towersClosed, P.northTower], [p.shrine, A.shrine]]],
      4: [[[ui.mapPins.house, P.house], [p.doors, A.houseDoors], [p.plaque, A.housePlaque]],
        [[p.houseNote, P.house]],
        [[ui.parts.house_shop, I.shop], [r.house_dining_upper, I.upper]]],
      5: [[[ui.parts.house_shop, I.shop]], [[p.hearth, I.hearth], [p.water, I.water]], [[r.house_dining_upper, I.upper]]],
      6: [[[p.plaque, A.housePlaque]], [[p.house, P.house]], [[r.house_rear_room, I.rear], [r.house_dining_upper, I.upper]]],
      7: [[[p.arcade, A.arcade]], [[p.well, A.well]], [[ui.mapPins.gate, P.gate], [ui.mapPins.house, P.house], [ui.mapPins.cloister, P.cloister]]]
    };
    const list = lists[s.stop] || [];
    return list[Math.min(s.phase, list.length - 1)] || [];
  }

  /* Camera: phase changes ease, stop changes cut behind the wipe; drag and zoom orbit the view. */
  const cam = { pos: new T.Vector3(), tgt: new T.Vector3() }, from = { pos: new T.Vector3(), tgt: new T.Vector3() };
  let tween = null;
  function goalView(out) {
    const v = baseView(), target = new T.Vector3(...v.target);
    const sph = new T.Spherical().setFromVector3(new T.Vector3(...v.camera).sub(target));
    sph.theta -= s.yaw;
    sph.phi = clamp(sph.phi - s.pitch, .08, Math.max(sph.phi, 1.62));
    sph.radius *= s.zoom;
    out.tgt.copy(target);
    out.pos.copy(target).add(new T.Vector3().setFromSpherical(sph));
    return out;
  }
  const goal = { pos: new T.Vector3(), tgt: new T.Vector3() };
  function aim(instant) {
    goalView(goal);
    if (instant || reduced.matches) { tween = null; cam.pos.copy(goal.pos); cam.tgt.copy(goal.tgt); return; }
    from.pos.copy(cam.pos); from.tgt.copy(cam.tgt);
    tween = { t0: performance.now(), ms: 650 };
  }
  function busy() { return !!tween; }
  function stepCamera(now) {
    goalView(goal);
    if (!tween) { cam.pos.copy(goal.pos); cam.tgt.copy(goal.tgt); return; }
    const k = clamp((now - tween.t0) / tween.ms, 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    cam.pos.lerpVectors(from.pos, goal.pos, e);
    cam.tgt.lerpVectors(from.tgt, goal.tgt, e);
    if (k >= 1) tween = null;
  }

  // Neighbouring buildings and street trees that stand between a view's camera and its subject are left out of that view.
  function clearSightline() {
    if (!model) return;
    const v = baseView();
    model.streets.hide(S.city.blockers(v.camera, v.target));
    model.renderer.shadowMap.needsUpdate = true;
    const trees = model.trees;
    if (!trees) return;
    const attr = trees.geometry.attributes.position, pos = attr.array;
    if (!model.treeBase) model.treeBase = pos.slice();
    const base = model.treeBase, per = base.length / model.streets.trees.length;
    const a = new T.Vector3(...v.camera), b = new T.Vector3(...v.target), q = new T.Vector3();
    const targets = [b];
    if (s.stop === 0 && s.phase < 2) targets.push(A.outerArch.clone().setY(A.passageFloor.y + 2));
    if ((s.stop === 0 || s.stop === 7) && s.phase === 2) targets.push(P.house, P.cloister);
    const rays = targets.map(target => new T.Line3(a, target));
    const shift = S.city.shift ? S.city.shift() : 0;
    model.streets.trees.forEach(([x, y, z, r, hh], t) => {
      const ch = Math.max(1.2, Math.min(r * .8, hh * .36)), cy = y + shift + hh - ch;
      const crown = new T.Vector3(x, cy, z), trunk = new T.Vector3(x, y + shift + (hh - ch) / 2, z);
      const margin = s.stop === 7 && !s.phase ? 3.4 : glassView() ? 4.8 : .8;
      const blocks = rays.some(seg => seg.closestPointToPoint(crown, true, q).distanceTo(crown) < Math.max(r, ch) + margin
        || seg.closestPointToPoint(trunk, true, q).distanceTo(trunk) < (hh - ch) / 2 + margin);
      const o = t * per;
      if (blocks) pos.fill(0, o, o + per);
      else pos.set(base.subarray(o, o + per), o);
    });
    attr.needsUpdate = true;
  }
  function glassView() {
    return s.stop === 5 || ((s.stop === 4 || s.stop === 6) && s.phase === 2);
  }
  function applyVisibility() {
    if (!model) return;
    const interior = glassView();
    model.landmarks.parts.houseSide.visible = !interior;
    model.inside.group.visible = interior;
  }

  /* ------------------------------------------------------------------ panel */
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
      btn.setAttribute('aria-label', `${n + 1} · ${ui.stops[n].title}`);
      btn.classList.toggle('done', n < s.stop);
      if (n === s.stop) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    }
  }
  function seg(choices) {
    return h('div', { class: choices.length === 2 ? 'seg two' : 'seg', role: 'group' }, choices.map((label, i) =>
      h('button', { type: 'button', 'aria-pressed': String(s.phase === i), onclick: () => select(i) }, label)));
  }
  function room() {
    const id = roomOf[s.stop] && roomOf[s.stop][s.phase];
    if (!id) return null;
    const n = F.rooms.findIndex(x => x.id === id) + 1;
    return h('div', { class: 'room' }, h('b', {}, String(n)),
      h('div', {}, h('strong', {}, ui.rooms[id]), h('p', {}, ui.roomNotes[id])));
  }
  function controls(page) {
    const note = h('p', { class: 'note' }, page.info[Math.min(s.phase, page.info.length - 1)]);
    return h('div', { class: 'ctl' }, seg(page.choices), note, room());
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
    const focused = [...stopEl.querySelectorAll('button')].indexOf(document.activeElement);
    stopEl.replaceChildren(
      h('p', { class: `kicker ${tones[a]}` }, ui.acts[a], h('span', {}, `${stop + 1} ${ui.of} ${last + 1}`)),
      h('h1', {}, page.title),
      h('p', {}, page.story),
      controls(page),
      h('dl', { class: 'stats' }, ui.stats[stop].map(([value, text]) => h('div', {}, h('dt', {}, value), h('dd', {}, text)))),
      h('p', { class: 'hint' }, page.note),
      sources()
    );
    if (focused >= 0) stopEl.querySelectorAll('button')[focused]?.focus({ preventScroll: true });
  }
  function pager() {
    prev.disabled = s.stop === 0;
    prev.title = ui.prev;
    prev.setAttribute('aria-label', ui.prev);
    next.textContent = s.stop === last ? '↻ ' + ui.restart : ui.nextPrefix + ui.short[s.stop + 1] + ' →';
  }
  function tools() {
    for (const btn of document.querySelectorAll('[data-lang]')) btn.setAttribute('aria-pressed', String(btn.dataset.lang === s.lang));
    $('#callouts').textContent = ui.labels;
    $('#callouts').setAttribute('aria-pressed', String(s.labels));
    $('#reset').textContent = ui.reset;
    $('#reset').hidden = !model;
    $('#clean').title = s.clean ? ui.restore : ui.clean;
    $('#clean').setAttribute('aria-label', $('#clean').title);
  }
  function overlays() {
    const page = ui.stops[s.stop];
    caption.textContent = !model ? ui.diagram : glassView() ? ui.section
      : s.stop === 7 && s.phase !== 2 ? ui.arcade
      : s.stop >= 4 || (s.stop === 0 && s.phase === 2) ? ui.exterior : ui.model;
    compass.hidden = !model;
    const open = compass.classList.contains('open');
    $('#mapLabel').textContent = ui.mapLabel;
    $('#mapSource').textContent = ui.mapSource;
    mapToggle.setAttribute('aria-expanded', String(open));
    mapToggle.setAttribute('aria-label', `${ui.mapLabel}. ${open ? ui.mapClose : ui.mapOpen}`);
    plan.setAttribute('aria-hidden', String(!open));
    plan.setAttribute('aria-label', ui.mapLabel);
    drawing.hidden = !!model;
    canvas.hidden = !model;
    labels.hidden = !model;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${page.title}. ${ui.canvas}`);
  }
  function render() {
    ui = S[s.lang];
    document.documentElement.lang = s.lang;
    document.title = ui.pageTitle;
    $('#home').href = s.lang === 'it' ? '../?lang=it' : '../';
    $('#home').textContent = ui.home;
    $('#plate-sub').textContent = ui.brand;
    markStrip();
    renderPanel();
    pager();
    tools();
    overlays();
    if (model && mapLang !== s.lang) buildMap();
    layout();
  }

  /* ------------------------------------------------------------------ site plan */
  // North up, metres, drawn from the Comune survey (CTC) baked in data/map.js; y in the SVG is z (south).
  const NS = 'http://www.w3.org/2000/svg', M = S.map, FULL = M.extent, COMPACT = [-30, -45, 114, 86.64];
  const mapRefs = {};
  function svg(tag, attrs, parent) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v !== null && v !== undefined) el.setAttribute(k, v);
    (parent || plan).append(el);
    return el;
  }
  function buildMap() {
    mapLang = s.lang;
    plan.replaceChildren();
    const [x0, z0, w, hh] = FULL;
    svg('rect', { class: 'ground', x: x0 - 60, y: z0 - 60, width: w + 120, height: hh + 120 });
    for (const k of ['road', 'walk', 'steps', 'green']) if (M[k]) svg('path', { class: k, d: M[k] });
    const trees = svg('g', { class: 'trees' });
    for (const [x, , z, r] of model.streets.trees) {
      if (x < x0 - 4 || x > x0 + w + 4 || z < z0 - 4 || z > z0 + hh + 4) continue;
      svg('circle', { class: 'tree', cx: x.toFixed(1), cy: z.toFixed(1), r: Math.max(.9, r * .8).toFixed(1) }, trees);
    }
    svg('path', { class: 'blocks', d: M.blocks, 'fill-rule': 'evenodd' });
    svg('image', { class: 'roofs', href: model.streets.roofs, x: x0, y: z0, width: w, height: hh });
    mapRefs.subjects = subjects.map(id => svg('path', { class: `subject ${id}`, d: M[id] }));
    const court = F.dimensions.cloister.corners.map(([x, z]) => [37.34 + .8 * (x - 37.34), -13.93 + .8 * (z + 13.93)]);
    svg('polygon', { class: 'court', points: court.join(' ') });
    svg('circle', { class: 'well', cx: A.well.x, cy: A.well.z, r: .82 });
    mapRefs.cone = svg('path', { class: 'cone' });

    // Labels: subjects first, then the sides of the wall, then street names that do not collide.
    const text = svg('g', { class: 'detail' });
    const boxes = [];
    const box = (x, z, width, height, angle, anchor) => {
      const c = Math.abs(Math.cos(angle * Math.PI / 180)), sn = Math.abs(Math.sin(angle * Math.PI / 180));
      let cx = x;
      if (anchor === 'start') cx = x + width / 2;
      else if (anchor === 'end') cx = x - width / 2;
      const hw = c * width / 2 + sn * height / 2, hz = sn * width / 2 + c * height / 2;
      return [cx - hw, z - hz, cx + hw, z + hz];
    };
    const hits = b => boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    const place = (cls, str, x, z, size, opts = {}) => {
      const lines = String(str).split('\n');
      const width = Math.max(...lines.map(l => l.length)) * size * (opts.caps ? .68 : .53), height = size * 1.15 * lines.length;
      const b = box(x, z, width, height, opts.angle || 0, opts.anchor || 'middle');
      if (opts.optional && hits(b)) return null;
      boxes.push(b);
      const t = svg('text', {
        class: cls, x: x.toFixed(1), y: (z - (lines.length - 1) * size * .58 + size * .35).toFixed(1), 'text-anchor': opts.anchor || 'middle',
        transform: opts.angle ? `rotate(${opts.angle.toFixed(1)} ${x.toFixed(1)} ${z.toFixed(1)})` : null
      }, text);
      lines.forEach((l, i) => svg('tspan', { x: x.toFixed(1), dy: i ? (size * 1.15).toFixed(2) : 0 }, t).textContent = l);
      return t;
    };
    const wrap = str => str.length > 16 && str.includes(' ') ? str.replace(/ (?=\S+$)/, '\n').replace(/^(.+?) (di|of) /, '$1 $2\n').replace(/\n(.+)\n/, ' $1\n') : str;
    // Reserve the footprints, the stop dots, the north arrow and the scale bar before any text.
    for (const fp of [[-3.6, -7.8, 6.7, 12.3], [48, -12.5, 55.2, -.5], [30.7, -21.8, 44, -5.9]]) boxes.push(fp);
    // Offset clustered viewpoints only; leader lines end at their actual camera positions.
    const markers = [[82, 10], [13, 9], [-5, 0], [20, 24], [60, 24], [65, -5], [49, 9], [32, 5]];
    for (const [x, z] of markers) boxes.push([x - 5, z - 5, x + 5, z + 5]);
    const kF = w / 104;
    boxes.push([x0 + w - 11 * kF, z0 + 2 * kF, x0 + w - 3 * kF, z0 + 18 * kF], [x0 + 4 * kF, z0 + hh - 8 * kF, x0 + 5 * kF + 36, z0 + hh - 3 * kF]);
    const pin = (id, str, candidates) => {
      for (const [x, z, anchor] of candidates) {
        const el = place(`pin ${id}`, str, x, z, 5.4, { anchor, optional: true });
        if (el) return el;
      }
      const [x, z, anchor] = candidates[0];
      return place(`pin ${id}`, str, x, z, 5.4, { anchor });
    };
    mapRefs.pins = [
      pin('gate', ui.mapPins.gate, [[-7, 17, 'end'], [-8, -12, 'end'], [7, 24, 'start']]),
      pin('house', ui.mapPins.house, [[59, -16, 'start'], [58, -24, 'start'], [52, -32, 'middle']]),
      pin('cloister', wrap(ui.mapPins.cloister), [[23, -30, 'end'], [37, -31, 'middle'], [47, -21, 'start'], [27, -10, 'end']])
    ];
    place('side', ui.mapCity, -30, 44, 4.6, { caps: true });
    place('side', ui.mapOutside, 84, 44, 4.6, { caps: true });
    for (const n of M.names) place('street', n.name, n.x, n.z, 4, { angle: n.angle, optional: true });

    const dots = svg('g', { class: 'detail', role: 'group', 'aria-label': ui.nav });
    mapRefs.dots = F.stops.map((stop, n) => {
      const [x, z] = markers[n], [cx, , cz] = baseView(n, 0).camera;
      const title = `${n + 1} · ${ui.stops[n].title}`;
      const g = svg('g', { class: 'dot', transform: `translate(${x} ${z})`, role: 'button', tabindex: 0, 'aria-label': title }, dots);
      svg('title', {}, g).textContent = title;
      svg('path', { d: `M0 0L${cx - x} ${cz - z}` }, g);
      svg('circle', { class: 'hit', r: 7.2 }, g);
      svg('circle', { class: 'marker', r: 4.2 }, g);
      svg('text', {}, g).textContent = String(n + 1);
      const choose = e => {
        e.preventDefault();
        e.stopPropagation();
        toggleMap();
        mapToggle.focus({ preventScroll: true });
        go(n);
      };
      g.addEventListener('click', choose);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') choose(e); });
      return g;
    });
    mapRefs.arrow = svg('path', { id: 'position', d: 'M0 -5L3.6 4L0 2.2L-3.6 4Z' });
    mapRefs.north = svg('g', { class: 'north' });
    svg('path', { d: 'M0 -5L2.6 2H-2.6Z' }, mapRefs.north);
    svg('text', { y: 8.6 }, mapRefs.north).textContent = 'N';
    mapRefs.scale = svg('g', { class: 'scale detail' });
    svg('path', { d: 'M0 -1.6V0H20V-1.6M10 0V-1' }, mapRefs.scale);
    svg('text', { x: 22, y: .6 }, mapRefs.scale).textContent = '20 m';
    updateMap();
  }
  function updateMap() {
    if (!model || !mapRefs.arrow || compass.hidden) return;
    const open = compass.classList.contains('open'), vb = open ? FULL : COMPACT;
    plan.setAttribute('viewBox', vb.join(' '));
    const k = vb[2] / 104;
    const a = act(s.stop);
    mapRefs.subjects.forEach((el, i) => el.classList.toggle('on', i === a));
    mapRefs.pins.forEach((el, i) => el && el.classList.toggle('on', i === a));
    mapRefs.dots.forEach((el, n) => {
      el.classList.toggle('done', n < s.stop);
      el.style.display = n === s.stop ? 'none' : '';
    });
    const cx = clamp(cam.pos.x, vb[0] + 5 * k, vb[0] + vb[2] - 5 * k), cz = clamp(cam.pos.z, vb[1] + 5 * k, vb[1] + vb[3] - 5 * k);
    const dir = Math.atan2(cam.tgt.z - cam.pos.z, cam.tgt.x - cam.pos.x);
    const half = Math.atan(Math.tan(model.camera.getEffectiveFOV() * Math.PI / 360) * model.camera.aspect);
    const reach = clamp(Math.hypot(cam.tgt.x - cam.pos.x, cam.tgt.z - cam.pos.z) + 16, 24, 70);
    const p1 = [cx + reach * Math.cos(dir - half), cz + reach * Math.sin(dir - half)];
    const p2 = [cx + reach * Math.cos(dir + half), cz + reach * Math.sin(dir + half)];
    mapRefs.cone.setAttribute('d', `M${cx.toFixed(1)} ${cz.toFixed(1)}L${p1[0].toFixed(1)} ${p1[1].toFixed(1)}A${reach.toFixed(1)} ${reach.toFixed(1)} 0 0 1 ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}Z`);
    mapRefs.arrow.setAttribute('transform', `translate(${cx.toFixed(1)} ${cz.toFixed(1)}) rotate(${(dir * 180 / Math.PI + 90).toFixed(1)}) scale(${(open ? 1.25 : 1.1).toFixed(2)})`);
    mapRefs.north.setAttribute('transform', `translate(${(vb[0] + vb[2] - 7 * k).toFixed(1)} ${(vb[1] + 8 * k).toFixed(1)}) scale(${k.toFixed(2)})`);
    mapRefs.scale.setAttribute('transform', `translate(${(vb[0] + 5 * k).toFixed(1)} ${(vb[1] + vb[3] - 5 * k).toFixed(1)})`);
  }
  function toggleMap() {
    document.body.classList.toggle('map-open', compass.classList.toggle('open'));
    overlays();
    updateMap();
    placeLabels(projected());
  }
  new ResizeObserver(() => { if (model) placeLabels(projected()); }).observe(compass);

  /* ------------------------------------------------------------------ layout and callouts */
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
    const right = free.width - 6, floor = free.height - free.bottom - 6, ceiling = free.top;
    const boxes = [];
    if (!compass.hidden) {
      const v = view.getBoundingClientRect(), c = compass.getBoundingClientRect();
      boxes.push([c.left - v.left, c.top - v.top, c.right - v.left, c.bottom - v.top]);
    }
    if (s.labels && !s.clean) {
      for (const [text, x, y] of points) {
        if (!text || x < free.left + 6 || x > right || y < ceiling || y > floor ||
            boxes.some(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3])) continue;
        const el = label(n), span = el.querySelector('span');
        span.textContent = text;
        el.hidden = false;
        const sw = span.offsetWidth, sh = span.offsetHeight;
        const options = [[24, -34 - sh / 2, 'l'], [-24 - sw, -34 - sh / 2, 'r'], [24, 22, 'l'], [-24 - sw, 22, 'r'],
          [30, -70 - sh / 2, 'l'], [-30 - sw, -70 - sh / 2, 'r'], [30, 56, 'l'], [-30 - sw, 56, 'r']];
        let pick = null;
        for (const option of options) {
          const bx = x + option[0], by = y + option[1];
          const inside = bx >= free.left + 4 && bx + sw <= right && by >= ceiling && by + sh <= floor;
          const clash = boxes.some(b => bx < b[2] + 4 && bx + sw + 4 > b[0] && by < b[3] + 3 && by + sh + 3 > b[1]);
          if (inside && !clash) { pick = option; break; }
        }
        if (!pick) { el.hidden = true; continue; }
        const [dx, dy, side] = pick;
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
  const ray = new T.Raycaster();
  function projected() {
    const w = free.width, hgt = free.height, out = [];
    for (const [text, p] of callouts()) {
      if (!p) continue;
      const v = p.clone().project(model.camera);
      if (v.z < -1 || v.z > 1) continue;
      // Don't label rooms through the back wall, or the well through the arcade.
      if (glassView() || p === A.well || p === P.cloister || p === P.house) {
        ray.set(cam.pos, p.clone().sub(cam.pos).normalize());
        ray.far = cam.pos.distanceTo(p) - (p === A.well ? .8 : .25);
        const walls = model.landmarks.parts;
        if (ray.intersectObjects([walls.house, walls.cloister], true).some(hit => hit.object.parent.visible)) continue;
      }
      out.push([text, (v.x + 1) / 2 * w, (1 - v.y) / 2 * hgt]);
    }
    return out;
  }

  function draw(now = performance.now()) {
    if (!model) {
      if (!drawing.firstChild) {
        const c = h('canvas', { width: 900, height: 520 });
        drawing.append(c);
        S.illustrate(c);
      }
      return;
    }
    stepCamera(now);
    model.camera.position.copy(cam.pos);
    model.camera._target = cam.tgt;
    model.camera.lookAt(cam.tgt);
    model.draw();
    placeLabels(projected());
    updateMap();
    if (busy()) animate();
  }
  function animate() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(now => { frame = null; draw(now); });
  }

  /* ------------------------------------------------------------------ navigation */
  function resetCamera() {
    s.yaw = s.pitch = 0;
    s.zoom = 1;
  }
  function go(stop, { instant = false } = {}) {
    stop = clamp(stop, 0, last);
    const change = () => {
      pending = null;
      resetCamera();
      Object.assign(s, { stop, phase: 0 });
      sourcesOpen = false;
      applyVisibility();
      clearSightline();
      aim(true);
      stopEl.scrollTop = 0;
      render();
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
    applyVisibility();
    clearSightline();
    aim(false);
    render();
    animate();
  }
  function advance() { go(s.stop === last ? 0 : s.stop + 1); }
  function back() { if (s.stop > 0) go(s.stop - 1); }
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
    draw();
  }
  function reset() {
    resetCamera();
    aim(false);
    animate();
  }
  function setLang(lang) {
    s.lang = lang;
    ui = S[s.lang];
    buildStrip();
    render();
  }

  next.onclick = advance;
  prev.onclick = back;
  $('#callouts').onclick = toggleLabels;
  $('#clean').onclick = toggleClean;
  $('#reset').onclick = reset;
  mapToggle.onclick = toggleMap;
  plan.addEventListener('click', toggleMap);
  for (const btn of document.querySelectorAll('[data-lang]')) btn.onclick = () => setLang(btn.dataset.lang);

  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (k === 'escape' && s.clean) { toggleClean(); return; }
    if (e.target.matches('input') || ((k === ' ' || k === 'enter') && e.target.closest('button, summary, a'))) return;
    if (e.repeat) return;
    if (k === 'arrowright') advance();
    else if (k === 'arrowleft') back();
    else if (k >= '1' && k <= String(last + 1)) go(Number(k) - 1);
    else if (k === 'l') setLang(s.lang === 'it' ? 'en' : 'it');
    else if (k === 'a') toggleLabels();
    else if (k === 'f') toggleClean();
    else if (k === 'r') reset();
    else if (k === 'm' && model) toggleMap();
    else return;
    e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    frame = null;
    if (!document.hidden) animate();
  });
  narrow.addEventListener('change', layout);

  const spread = () => {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  canvas.onpointerdown = e => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  canvas.onpointermove = e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const before = pointers.size === 2 ? spread() : 0;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (before) s.zoom = clamp(s.zoom * before / Math.max(1, spread()), .45, 2.2);
    else if (pointers.size === 1) {
      s.yaw += dx * .005;
      s.pitch = clamp(s.pitch + dy * .004, -1.2, 1.2);
    }
    draw();
  };
  canvas.onlostpointercapture = e => pointers.delete(e.pointerId);
  canvas.onpointerup = canvas.onpointercancel = e => pointers.delete(e.pointerId);
  canvas.onwheel = e => {
    e.preventDefault();
    s.zoom = clamp(s.zoom * Math.exp(e.deltaY * .001), .45, 2.2);
    draw();
  };
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    model = null;
    render();
  });

  applyVisibility();
  clearSightline();
  aim(true);
  new ResizeObserver(layout).observe(view);
  buildStrip();
  render();
})(PortaSoprana, THREE);
