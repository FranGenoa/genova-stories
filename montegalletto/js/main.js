'use strict';
/* Main app controller: 14 stops across 2 acts (How It Works + History),
   5 procedural 3D scenes, fog-wipe scene crossfades, smooth camera orbit/pinch/zoom,
   4 hands-on interactive controls with live meters, and instant live EN / IT switching. */
(function () {
  const T = THREE, $ = (id) => document.getElementById(id);
  const el = {
    view: $('view'), gl: $('gl'), osm: $('osm'), labels: $('labels'), wipe: $('wipe'), nogl: $('nogl'),
    panel: $('panel'), stop: $('stop'), plateTitle: $('plate-title'), plateSub: $('plate-sub'), plateHome: $('plate-home'),
    prev: $('prev'), next: $('next'), pause: $('pause'), reset: $('reset'), strip: $('strip'), callouts: $('callouts'),
    langBtns: Array.from(document.querySelectorAll('.lang button[data-lang]'))
  };

  /* ---- 14-Stop Tour Choreography (aligned 1-to-1 with MG_I18N.STOPS_COPY) ---- */
  const STOPS = [
    // Act 0: How It Works
    {
      id: 'overview', act: 'works', scene: 'hill', labels: 'overview',
      cam: { p: [0, 14.5, 45], t: [1.5, 10.6, -1], aspect: 1.38 },
      state: { hillMode: 'modern', balletMode: 'twin' }
    },
    {
      id: 'bore', act: 'works', scene: 'tunnel', labels: 'bore',
      cam: { p: [4.4, 2.8, 6.6], t: [0, 1.55, 0], aspect: 1.2 },
      state: { cut: 1, ghost: 0, deep: 0, tunGrip: 2, hi: '' }
    },
    {
      id: 'grip', act: 'works', scene: 'tunnel', labels: 'grip',
      cam: { p: [3.65, 3.9, 4.6], t: [0, 1.7, 0], aspect: 1.1 },
      state: { cut: 1, ghost: 0.88, deep: 0.25, tunGrip: 2, hi: 'grip' },
      ctrl: 'grip'
    },
    {
      id: 'fork', act: 'works', scene: 'cavern', labels: 'fork',
      cam: { p: [-8.5, 16.5, 15.5], t: [-1, 2.15, 0], aspect: 1.55 },
      state: { cavernMode: 'auto', hi: '' }
    },
    {
      id: 'handoff', act: 'works', scene: 'cavern', labels: 'handoff',
      cam: { p: [-5, 9.5, 15.5], t: [1.6, 3.45, 0], aspect: 1.33 },
      approachCam: { p: [-6, 12, 21], t: [-1.6, 3.5, 0], aspect: 1.55 },
      state: { cavernMode: 'auto', hi: 'tyres' },
      ctrl: 'cavern'
    },
    {
      id: 'shaft', act: 'works', scene: 'shaft', labels: 'shaft',
      cam: { p: [6, 12, 32], t: [0.5, 9.8, -0.3], aspect: 0.78 },
      state: { shaftMode: 'climb' },
      ctrl: 'shaft'
    },
    {
      id: 'ballet', act: 'works', scene: 'hill', labels: 'ballet',
      cam: { p: [1, 15, 44], t: [1, 10.6, -0.5], aspect: 1.34 },
      state: { hillMode: 'modern', balletMode: 'twin' },
      ctrl: 'ballet'
    },
    {
      id: 'web', act: 'works', scene: 'map', labels: 'web',
      cam: { p: [0.5, 24.5, 34.0], t: [0.0, 1.2, -1.0] },
      map: { era: 2026, show: ['mg', 'sa', 'zr', 'cl', 'gr'], dots: true }
    },

    // Act 1: History
    {
      id: 'h1886', act: 'history', year: '1886–1909', scene: 'map', labels: 'h1886',
      cam: { p: [-6.5, 20.5, 27.5], t: [-1.5, 1.5, -1.5] },
      map: { era: 1886, show: ['sa', 'zr'], dots: false }
    },
    {
      id: 'h1929', act: 'history', year: '1929', scene: 'hill', labels: 'h1929',
      cam: { p: [-2, 12, 45], t: [1, 10.5, -0.5], aspect: 1.36 },
      state: { hillMode: 'era1929' }
    },
    {
      id: 'h1976', act: 'history', year: '1963–1976', scene: 'map', labels: 'h1976',
      cam: { p: [4.2, 22.0, 30.5], t: [0.5, 1.5, -1.2] },
      map: { era: 1976, show: ['mg', 'sa', 'zr', 'cl', 'gr'], dots: false }
    },
    {
      id: 'h1995', act: 'history', year: '1995', scene: 'hill', labels: 'h1995',
      cam: { p: [-21, 5, 14], t: [-14, 1.7, -0.5], aspect: 1.25 },
      state: { hillMode: 'closed1995' }
    },
    {
      id: 'h2004', act: 'history', year: '2004', scene: 'cavern', labels: 'h2004',
      cam: { p: [-10, 12, 13], t: [1.5, 3.6, 0], aspect: 1.25 },
      state: { cavernMode: 'auto', hi: 'tyres' }
    },
    {
      id: 'today', act: 'history', year: 'Today', scene: 'map', labels: 'today',
      cam: { p: [-1.8, 24.0, 33.5], t: [0.0, 1.4, -1.2] },
      map: { era: 2026, show: ['mg', 'sa', 'zr', 'cl', 'gr'], dots: true }
    }
  ];

  let curIdx = 0;
  let paused = false;
  let showLabels = true;
  let needsRender = true;
  let liveState = {};
  let meterUpdater = null;
  let renderer = null, camera = null, scenes = null, activeScene = null;
  const osmMap = MG.buildOsmMap ? MG.buildOsmMap(el.osm) : null;

  /* ---- WebGL Renderer & 5 Scenes (with graceful fallback) ---- */
  try {
    renderer = new T.WebGLRenderer({ canvas: el.gl, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    MG.setupEnv(renderer);

    camera = new T.PerspectiveCamera(40, 1, 0.1, 400);
    scenes = {
      hill: MG.buildHill(),
      tunnel: MG.buildTunnel(),
      cavern: MG.buildCavern(),
      shaft: MG.buildShaft(),
      map: osmMap ? null : MG.buildMap()
    };
    activeScene = scenes.hill;
  } catch (err) {
    console.error('WebGL init failed:', err);
    el.nogl.hidden = false;
    el.nogl.textContent = MG_I18N.UI[MG.lang].nogl;
  }

  /* ---- Camera tween + user orbit/zoom ---- */
  const camP = new T.Vector3(), camT = new T.Vector3();
  const fromP = new T.Vector3(), fromT = new T.Vector3();
  const toP = new T.Vector3(), toT = new T.Vector3();
  let tween = 1, tweenDur = 0.85, userMoved = false;
  let frameAspect = 1, fromAspect = 1, toAspect = 1;
  const sph = new T.Spherical();

  function stopCamera() {
    const stop = STOPS[curIdx];
    const approach = liveState.cavernMode === 'arrive' || liveState.cavernMode === 'depart';
    return approach && stop.approachCam ? stop.approachCam : stop.cam;
  }

  function setCameraGoal(cam, instant) {
    fromP.copy(camP); fromT.copy(camT);
    fromAspect = frameAspect;
    toAspect = cam.aspect || 1;
    toP.set(cam.p[0], cam.p[1], cam.p[2]);
    toT.set(cam.t[0], cam.t[1], cam.t[2]);
    userMoved = false;
    if (instant) { camP.copy(toP); camT.copy(toT); tween = 1; frameAspect = toAspect; fitCamera(); }
    else tween = 0;
  }

  const raycaster = new T.Raycaster();
  const ptrNdc = new T.Vector2();

  function pickGalletto({ clientX, clientY }) {
    const sign = activeScene && activeScene.sign;
    if (!sign || !sign.visible || (osmMap && osmMap.isActive())) return false;
    const r = el.gl.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    ptrNdc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ptrNdc, camera);
    return raycaster.intersectObject(sign, true).length > 0;
  }

  MG.orbitControls(el.gl, (dx, dy) => {
    userMoved = true; tween = 1; needsRender = true;
    const off = camP.clone().sub(camT);
    sph.setFromVector3(off);
    sph.theta -= dx * 0.006;
    sph.phi = MG.clamp(sph.phi - dy * 0.005, 0.14, Math.PI * 0.49);
    camP.copy(camT).add(off.setFromSpherical(sph));
  }, (factor) => {
    userMoved = true; tween = 1; needsRender = true;
    const off = camP.clone().sub(camT);
    off.setLength(MG.clamp(off.length() * factor, 2.2, 90));
    camP.copy(camT).add(off);
  }, (e) => {
    if (pickGalletto(e)) MG.openGallettoModal();
  }, pickGalletto);

  /* ---- Interactive Controls Builder (re-renders live in EN or IT) ---- */
  function createControlEl(ctrlId) {
    meterUpdater = null;
    if (!ctrlId) return null;
    const D = MG_I18N.CONTROLS[MG.lang][ctrlId];
    const box = document.createElement('div');
    box.className = 'ctl';

    const makeMeters = (lbl1, lbl2, cls1, cls2) => {
      const m = document.createElement('div'); m.className = 'meters';
      m.innerHTML = '<div><b class="' + (cls1 || '') + '">—</b><span>' + lbl1 + '</span></div>' +
                    '<div><b class="' + (cls2 || '') + '">—</b><span>' + lbl2 + '</span></div>';
      box.appendChild(m);
      return m.querySelectorAll('b');
    };

    if (ctrlId === 'grip' || ctrlId === 'ballet') {
      const seg = document.createElement('div');
      seg.className = 'seg' + (D.opts.length === 2 ? ' two' : '');
      seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', D.aria);
      const note = document.createElement('p'); note.className = 'note';

      const curVal = () => ctrlId === 'grip'
        ? String(liveState.tunGrip !== undefined ? liveState.tunGrip : 2)
        : (liveState.balletMode || 'twin');

      const btns = D.opts.map((o, idx) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = o[1];
        const active = curVal() === o[0];
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (active) note.textContent = D.notes[idx];
        b.addEventListener('click', () => {
          if (ctrlId === 'grip') liveState.tunGrip = Number(o[0]);
          else liveState.balletMode = o[0];
          if (paused && activeScene) {
            activeScene.update(0, { ...liveState, snap: true });
            needsRender = true;
          }
          btns.forEach((x, j) => x.setAttribute('aria-pressed', j === idx ? 'true' : 'false'));
          note.textContent = D.notes[idx];
        });
        seg.appendChild(b); return b;
      });
      box.append(seg, note);

      const [m1, m2] = makeMeters(D.m1, D.m2);
      if (ctrlId === 'grip' && scenes) {
        meterUpdater = () => {
          m1.textContent = scenes.tunnel.speed.toFixed(1);
          m2.textContent = scenes.tunnel.cableSpeed.toFixed(1);
        };
      } else if (ctrlId === 'ballet') {
        meterUpdater = () => {
          const single = liveState.balletMode === 'single';
          m1.textContent = single ? '~140' : '417';
          m2.textContent = single ? '9 min' : '~3 min';
        };
      }
    } else if (ctrlId === 'cavern' || ctrlId === 'shaft') {
      const tog = document.createElement('div');
      tog.className = 'tog'; tog.setAttribute('role', 'group'); tog.setAttribute('aria-label', D.aria);
      const curVal = () => ctrlId === 'cavern' ? (liveState.cavernMode || 'auto') : (liveState.shaftMode || 'climb');

      const btns = D.opts.map((o, idx) => {
        const b = document.createElement('button'); b.type = 'button';
        b.innerHTML = '<b>' + o[1] + '</b><span>' + o[2] + '</span>';
        b.setAttribute('aria-pressed', curVal() === o[0] ? 'true' : 'false');
        b.addEventListener('click', () => {
          if (ctrlId === 'cavern') {
            liveState.cavernMode = o[0];
            if (!userMoved && scenes) setCameraGoal(stopCamera(), false);
          } else liveState.shaftMode = o[0];
          if (paused && activeScene) {
            activeScene.update(0, { ...liveState, still: true });
            needsRender = true;
          }
          btns.forEach((x, j) => x.setAttribute('aria-pressed', j === idx ? 'true' : 'false'));
        });
        tog.appendChild(b); return b;
      });
      box.appendChild(tog);

      if (ctrlId === 'cavern' && scenes) {
        const [m1, m2] = makeMeters(D.m1, D.m2, 'c1', 'c2');
        meterUpdater = () => {
          const ph = MG_I18N.CONTROLS[MG.lang].cavern.phases;
          m1.textContent = ph[scenes.cavern.phase1] || '—';
          m2.textContent = ph[scenes.cavern.phase2] || '—';
        };
      } else if (ctrlId === 'shaft' && scenes) {
        const [m1, m2] = makeMeters(D.m1, D.m2);
        meterUpdater = () => {
          m1.textContent = scenes.shaft.altitude.toFixed(1);
          m2.textContent = scenes.shaft.vSpeed.toFixed(1);
        };
      }
    }
    return box;
  }

  /* ---- Two-Act Bottom Transit Line ---- */
  function buildStrip() {
    const U = MG_I18N.UI[MG.lang];
    const SC = MG_I18N.STOPS_COPY[MG.lang];
    el.strip.innerHTML = '';

    ['works', 'history'].forEach((act) => {
      const sec = document.createElement('div');
      sec.className = 'segm' + (act === 'history' ? ' history' : '');
      const cap = document.createElement('span'); cap.className = 'cap'; cap.textContent = U[act];
      const ol = document.createElement('ol');
      STOPS.forEach((s, i) => {
        if (s.act !== act) return;
        const li = document.createElement('li');
        const b = document.createElement('button'); b.type = 'button';
        b.setAttribute('aria-label', SC[s.id].short);
        b.title = SC[s.id].short;
        if (i < curIdx) b.className = 'done';
        if (i === curIdx) b.setAttribute('aria-current', 'step');
        b.innerHTML = '<i></i><span>' + SC[s.id].short + '</span>';
        b.addEventListener('click', () => go(i));
        li.appendChild(b); ol.appendChild(li);
      });
      sec.append(cap, ol); el.strip.appendChild(sec);
    });
  }

  /* ---- Render Editorial Panel & Chrome in Active Language ---- */
  function renderPanel() {
    const U = MG_I18N.UI[MG.lang];
    const stop = STOPS[curIdx];
    const copy = MG_I18N.STOPS_COPY[MG.lang][stop.id];

    document.documentElement.lang = MG.lang;
    document.title = U.pageTitle;
    el.plateTitle.textContent = U.plateTitle;
    el.plateSub.textContent = U.plateSub;
    if (el.plateHome && U.plateHome) el.plateHome.textContent = U.plateHome;
    el.gl.setAttribute('aria-label', U.canvasAria);
    el.prev.setAttribute('aria-label', U.prevAria);
    el.pause.textContent = paused ? U.play : U.pause;
    el.pause.setAttribute('aria-pressed', paused ? 'true' : 'false');
    el.reset.textContent = U.reset;
    el.callouts.textContent = U.callouts;
    el.callouts.hidden = !scenes || stop.scene === 'map';
    el.labels.hidden = !el.callouts.hidden && !showLabels;
    el.langBtns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === MG.lang ? 'true' : 'false'));

    const actLabel = U[stop.act];
    const yearHtml = stop.year ? '<span class="yr">' + (stop.id === 'today' ? copy.short : stop.year) + '</span>' : '';
    el.stop.innerHTML =
      '<p class="kicker' + (stop.act === 'history' ? ' history' : '') + '">' +
      actLabel + '<span>' + (curIdx + 1) + ' ' + U.of + ' ' + STOPS.length + '</span></p>' +
      '<h1>' + yearHtml + copy.title + '</h1>' +
      copy.body;

    const ctlEl = createControlEl(stop.ctrl);
    if (ctlEl) el.stop.appendChild(ctlEl);
    if (copy.after) el.stop.insertAdjacentHTML('beforeend', copy.after);
    if ((stop.id === 'shaft' || stop.id === 'today') && MG.openGallettoModal && MG_I18N.GALLETTO) {
      const gb = document.createElement('button');
      gb.type = 'button';
      gb.className = 'galletto-btn';
      gb.innerHTML = '<span class="g-badge">3D</span>' + MG_I18N.GALLETTO[MG.lang].btn;
      gb.addEventListener('click', MG.openGallettoModal);
      el.stop.appendChild(gb);
    }
    if (copy.stats && copy.stats.length) {
      const dl = document.createElement('dl'); dl.className = 'stats';
      dl.innerHTML = copy.stats.map((r) => '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>').join('');
      el.stop.appendChild(dl);
    }
    el.stop.scrollTop = 0;

    el.prev.disabled = curIdx === 0;
    if (curIdx < STOPS.length - 1) {
      const nextCopy = MG_I18N.STOPS_COPY[MG.lang][STOPS[curIdx + 1].id];
      el.next.disabled = false;
      el.next.textContent = U.nextPrefix + nextCopy.short + ' →';
    } else {
      el.next.disabled = true;
      el.next.textContent = U.endLine;
    }

    buildStrip();
    MG.refreshLabels();
    measureLabels = true;
  }

  /* ---- Stop Navigation with Ligurian Fog Wipe ---- */
  let wipeTimer;
  function go(idx, instant) {
    idx = MG.clamp(idx, 0, STOPS.length - 1);
    const nextStop = STOPS[idx];
    const displayedScene = osmMap && osmMap.isActive() ? 'map' : activeScene && activeScene.key;
    const diffScene = displayedScene !== nextStop.scene;
    curIdx = idx;

    const applyStop = () => {
      liveState = Object.assign({ snap: true }, nextStop.state || {});
      const useOsm = nextStop.scene === 'map' && !!osmMap;

      if (useOsm) {
        // Hide Three.js labels & canvas; show crisp flat OpenStreetMap of Genoa
        el.gl.style.visibility = 'hidden';
        for (let i = 0; i < MG.labels.length; i++) {
          const L = MG.labels[i];
          if (L.scene !== 'osm-map') { L.on = false; L.el.style.display = 'none'; }
        }
        osmMap.show(nextStop.id, nextStop.map, diffScene || instant);
      } else {
        if (osmMap && osmMap.isActive()) osmMap.hide();
        el.gl.style.visibility = 'visible';
        if (scenes) {
          activeScene = scenes[nextStop.scene];
          if (nextStop.map) scenes.map.configure(nextStop.map);
          setCameraGoal(nextStop.cam, diffScene || instant);
          for (let i = 0; i < MG.labels.length; i++) {
            const L = MG.labels[i];
            L.on = (L.scene === nextStop.scene && L.set === nextStop.labels);
            if (!L.on) L.el.style.display = 'none';
          }
          activeScene.update(0, liveState);
          liveState.snap = false;
        }
      }
      renderPanel();
    };

    // Only the most recent selection may finish a pending wipe.
    clearTimeout(wipeTimer);
    if (diffScene && !instant && scenes) {
      el.wipe.classList.add('on');
      wipeTimer = setTimeout(() => {
        applyStop();
        el.wipe.classList.remove('on');
      }, 210);
    } else {
      el.wipe.classList.remove('on');
      applyStop();
    }
  }

  /* ---- 3D-pinned callouts ---- */
  const projV = new T.Vector3();
  const bannerBox = new T.Box3(), viewProjection = new T.Matrix4();
  let measureLabels = true;
  function projectLabels(w, h) {
    const wide = w > 860;
    const minX = wide ? 428 : 8, maxX = w - 8;
    const minY = wide ? 64 : 48, maxY = h - (wide ? 100 : 8);
    const scale = Math.min(1, (maxX - minX) / 720);
    const labels = MG.labels.filter(l => l.on && l.scene !== 'osm-map');
    if (measureLabels) {
      for (const l of labels) {
        l.el.style.display = 'block';
        l.chip.style.maxWidth = Math.min(wide ? 278 : 155, (maxX - minX) * 0.43) + 'px';
      }
      for (const l of labels) {
        l.width = l.chip.offsetWidth;
        l.height = l.chip.offsetHeight;
      }
      measureLabels = false;
    }
    const visible = labels.filter(l => {
      projV.setFromMatrixPosition(l.a.matrixWorld).project(camera);
      l.x = (projV.x + 1) * w / 2;
      l.y = (1 - projV.y) * h / 2;
      const inside = Math.abs(projV.z) <= 1 && l.x > minX - 4 && l.x < maxX + 4 && l.y > 6 && l.y < maxY + 4;
      l.el.style.display = inside ? 'block' : 'none';
      return inside;
    });
    const placed = [];
    // Reserve the visible cloth before positioning the bilingual callouts.
    if (activeScene.banner?.visible) {
      viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      bannerBox.setFromObject(activeScene.banner).applyMatrix4(viewProjection);
      const { min, max } = bannerBox;
      if (min.z > -1 && max.z < 1 && max.x > -1 && min.x < 1 && max.y > -1 && min.y < 1) {
        placed.push({ left: (1 + min.x) * w / 2, right: (1 + max.x) * w / 2,
          top: (1 - max.y) * h / 2, bottom: (1 - min.y) * h / 2 });
      }
    }
    for (const l of visible) {
      const { x, y, width, height } = l;
      const dx = l.dx * scale, dy = l.dy * scale;
      const left = dx < 0 ? x + dx - width : x + dx;
      const top = dy < 0 ? y + dy - height : y + dy;
      // Try the authored offset first, then the opposite side and nearby free rows.
      let best = Infinity, bx, by;
      const rows = [top, y - height - 12, y + 12, ...placed.flatMap(b => [b.top - height - 5, b.bottom + 5]),
        ...visible.flatMap(p => [p.y - height - 8, p.y + 8])];
      candidates: for (const px of [left, 2 * x - left - width, x - width / 2, minX, maxX - width]) {
        const a = MG.clamp(px, minX, maxX - width);
        for (const py of rows) {
          const b = MG.clamp(py, minY, maxY - height);
          if (placed.some(r => a < r.right + 4 && a + width > r.left - 4 && b < r.bottom + 4 && b + height > r.top - 4)) continue;
          if (visible.some(p => p.x > a - 7 && p.x < a + width + 7 && p.y > b - 7 && p.y < b + height + 7)) continue;
          const cost = Math.abs(a - left) * 0.4 + Math.abs(b - top);
          if (cost < best) { best = cost; bx = a; by = b; }
          if (best === 0) break candidates;
        }
      }
      if (best === Infinity) { l.el.style.display = 'none'; continue; }
      placed.push({ left: bx, top: by, right: bx + width, bottom: by + height });
      l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      l.chip.style.left = (bx - x).toFixed(1) + 'px';
      l.chip.style.top = (by - y).toFixed(1) + 'px';
      l.line.setAttribute('x2', (MG.clamp(x, bx, bx + width) - x).toFixed(1));
      l.line.setAttribute('y2', (MG.clamp(y, by, by + height) - y).toFixed(1));
    }
  }

  /* ---- Controls & Live EN / IT Language Switch ---- */
  el.prev.addEventListener('click', () => go(curIdx - 1));
  el.next.addEventListener('click', () => go(curIdx + 1));
  el.callouts.addEventListener('click', () => {
    showLabels = !showLabels;
    el.callouts.setAttribute('aria-pressed', String(showLabels));
    el.labels.hidden = !showLabels;
    measureLabels = true;
  });
  el.pause.addEventListener('click', () => {
    paused = !paused;
    const U = MG_I18N.UI[MG.lang];
    el.pause.textContent = paused ? U.play : U.pause;
    el.pause.setAttribute('aria-pressed', paused ? 'true' : 'false');
  });
  el.reset.addEventListener('click', () => {
    if (osmMap && osmMap.isActive()) osmMap.resetView();
    else if (scenes) setCameraGoal(stopCamera(), false);
  });

  function setLang(next) {
    if (MG.lang === next || !MG_I18N.UI[next]) return;
    MG.lang = next;
    renderPanel(); // live switch preserving camera, stop, and interactive state!
    if (MG.refreshGallettoModal) MG.refreshGallettoModal();
  }
  el.langBtns.forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (MG.inspectingSign() && e.key.toLowerCase() !== 'l') return;
    if (e.key === 'ArrowRight') go(curIdx + 1);
    else if (e.key === 'ArrowLeft') go(curIdx - 1);
    else if (e.key === ' ') { e.preventDefault(); el.pause.click(); }
    else if (e.key === 'r' || e.key === 'R') el.reset.click();
    else if (e.key === 'l' || e.key === 'L') setLang(MG.lang === 'en' ? 'it' : 'en');
  });

  /* Fit the authored camera frame into the space between the panel, toolbar and timeline. */
  let viewW = 1, viewH = 1;
  function fitCamera() {
    const wide = viewW > 860;
    const left = wide ? 416 : 0, bottom = wide ? 92 : 0, top = wide ? 60 : 46;
    const openH = Math.max(1, viewH - top - bottom);
    camera.zoom = Math.min(openH, (viewW - left) / frameAspect) / viewH;
    camera.setViewOffset(viewW, viewH, -left / 2, (bottom - top) / 2, viewW, viewH);
  }
  function resize() {
    const r = el.view.getBoundingClientRect();
    viewW = Math.max(1, r.width); viewH = Math.max(1, r.height);
    if (renderer && camera) {
      renderer.setSize(viewW, viewH, false);
      fitCamera();
      measureLabels = true;
    }
  }
  window.addEventListener('resize', resize);
  el.gl.addEventListener('webglcontextrestored', () => { needsRender = true; });
  window.addEventListener('galletto-loaded', () => { needsRender = true; });
  resize();

  go(0, true);
  if (renderer && activeScene) {
    let lastT = performance.now();
    function tick(now) {
      requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      if (MG.inspectingSign()) return;

      if (osmMap && osmMap.isActive()) {
        osmMap.update(dt, viewW, viewH, paused);
      } else {
        const still = paused || liveState.hillMode === 'closed1995';
        if (still && tween === 1 && !needsRender && !measureLabels) return;
        needsRender = false;
        if (tween < 1 && !userMoved) {
          tween = Math.min(1, tween + dt / tweenDur);
          const k = tween * tween * (3 - 2 * tween);
          camP.lerpVectors(fromP, toP, k);
          camT.lerpVectors(fromT, toT, k);
          frameAspect = MG.lerp(fromAspect, toAspect, k);
          fitCamera();
        }
        camera.position.copy(camP);
        camera.lookAt(camT);

        if (!still) activeScene.update(dt, liveState);
        if (meterUpdater) meterUpdater();

        renderer.render(activeScene.scene, camera);
        if (showLabels) projectLabels(viewW, viewH);
        else measureLabels = false;
      }
    }
    requestAnimationFrame(tick);
  }
})();

