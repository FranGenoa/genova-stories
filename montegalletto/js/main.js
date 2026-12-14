'use strict';
/* Main app controller: 14 stops across 2 acts (How It Works + History),
   5 procedural 3D scenes, fog-wipe scene crossfades, smooth camera orbit/pinch/zoom,
   4 hands-on interactive controls with live meters, and instant live EN / IT switching. */
(function () {
  const T = THREE, $ = (id) => document.getElementById(id);
  const el = {
    view: $('view'), gl: $('gl'), osm: $('osm'), labels: $('labels'), wipe: $('wipe'), nogl: $('nogl'),
    panel: $('panel'), stop: $('stop'), plateTitle: $('plate-title'), plateSub: $('plate-sub'), plateHome: $('plate-home'),
    prev: $('prev'), next: $('next'), pause: $('pause'), reset: $('reset'), strip: $('strip'),
    langBtns: Array.from(document.querySelectorAll('.lang button[data-lang]'))
  };

  /* ---- 14-Stop Tour Choreography (aligned 1-to-1 with MG_I18N.STOPS_COPY) ---- */
  const STOPS = [
    // Act 0: How It Works
    {
      id: 'overview', act: 'works', scene: 'hill', labels: 'overview',
      cam: { p: [-1.0, 13.5, 58], t: [0.5, 7.2, -1] },
      state: { hillMode: 'modern', balletMode: 'twin' }
    },
    {
      id: 'bore', act: 'works', scene: 'tunnel', labels: 'bore',
      cam: { p: [5.4, 2.5, 7.8], t: [0.0, 1.45, 0] },
      state: { cut: 1, ghost: 0, deep: 0, tunGrip: 2, hi: '' }
    },
    {
      id: 'grip', act: 'works', scene: 'tunnel', labels: 'grip',
      cam: { p: [2.8, 3.25, 4.4], t: [0, 2.35, 0] },
      state: { cut: 1, ghost: 0.88, deep: 0.25, tunGrip: 2, hi: 'grip' },
      ctrl: 'grip'
    },
    {
      id: 'fork', act: 'works', scene: 'cavern', labels: 'fork',
      cam: { p: [-9.2, 10.5, 16.5], t: [0.5, 0.8, 0] },
      state: { cavernMode: 'auto', hi: '' }
    },
    {
      id: 'handoff', act: 'works', scene: 'cavern', labels: 'handoff',
      cam: { p: [2.4, 6.4, 15.2], t: [3.2, 1.2, 0.2] },
      state: { cavernMode: 'auto', hi: 'tyres' },
      ctrl: 'cavern'
    },
    {
      id: 'shaft', act: 'works', scene: 'shaft', labels: 'shaft',
      cam: { p: [5.2, 11.2, 26.5], t: [0.5, 9.6, -0.3] },
      state: { shaftMode: 'climb' },
      ctrl: 'shaft'
    },
    {
      id: 'ballet', act: 'works', scene: 'hill', labels: 'ballet',
      cam: { p: [0.5, 12.2, 54], t: [0.5, 7.2, -0.5] },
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
      cam: { p: [-1.0, 11.2, 50], t: [-0.5, 6.2, -0.5] },
      state: { hillMode: 'era1929' }
    },
    {
      id: 'h1976', act: 'history', year: '1963–1976', scene: 'map', labels: 'h1976',
      cam: { p: [4.2, 22.0, 30.5], t: [0.5, 1.5, -1.2] },
      map: { era: 1976, show: ['mg', 'sa', 'zr', 'cl', 'gr'], dots: false }
    },
    {
      id: 'h1995', act: 'history', year: '1995', scene: 'hill', labels: 'h1995',
      cam: { p: [-15.5, 5.4, 21.5], t: [-13.5, 1.6, -0.5] },
      state: { hillMode: 'closed1995' }
    },
    {
      id: 'h2004', act: 'history', year: '2004', scene: 'cavern', labels: 'h2004',
      cam: { p: [1.0, 6.8, 16.0], t: [3.0, 1.2, 0.2] },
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
      map: MG.buildMap()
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
  const sph = new T.Spherical();

  function setCameraGoal(cam, instant) {
    fromP.copy(camP); fromT.copy(camT);
    toP.set(cam.p[0], cam.p[1], cam.p[2]);
    toT.set(cam.t[0], cam.t[1], cam.t[2]);
    userMoved = false;
    if (instant) { camP.copy(toP); camT.copy(toT); tween = 1; }
    else tween = 0;
  }

  let dragging = false, lx = 0, ly = 0, downX = 0, downY = 0;
  const raycaster = new T.Raycaster();
  const ptrNdc = new T.Vector2();

  function pickGalletto(clientX, clientY) {
    if (!activeScene || !camera || (osmMap && osmMap.isActive())) return false;
    const r = el.gl.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    ptrNdc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ptrNdc, camera);
    const hits = raycaster.intersectObjects(activeScene.scene.children, true);
    for (let i = 0; i < hits.length; i++) {
      let o = hits[i].object;
      while (o) {
        if (o.userData && o.userData.galletto) return true;
        o = o.parent;
      }
    }
    return false;
  }

  el.gl.addEventListener('pointerdown', (e) => {
    dragging = true; lx = downX = e.clientX; ly = downY = e.clientY;
    el.gl.classList.add('drag');
    el.gl.setPointerCapture(e.pointerId);
    userMoved = true; tween = 1;
  });
  el.gl.addEventListener('pointermove', (e) => {
    if (!dragging) {
      el.gl.style.cursor = pickGalletto(e.clientX, e.clientY) ? 'pointer' : '';
      return;
    }
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    const off = camP.clone().sub(camT);
    sph.setFromVector3(off);
    sph.theta -= dx * 0.006;
    sph.phi = MG.clamp(sph.phi - dy * 0.005, 0.14, Math.PI * 0.49);
    camP.copy(camT).add(off.setFromSpherical(sph));
  });
  const endDrag = (e) => {
    const wasClick = dragging && e && Math.hypot(e.clientX - downX, e.clientY - downY) < 6;
    dragging = false;
    el.gl.classList.remove('drag');
    if (wasClick && pickGalletto(e.clientX, e.clientY) && MG.openGallettoModal) {
      MG.openGallettoModal();
    }
  };
  el.gl.addEventListener('pointerup', endDrag);
  el.gl.addEventListener('pointercancel', () => { dragging = false; el.gl.classList.remove('drag'); });
  el.gl.addEventListener('wheel', (e) => {
    e.preventDefault();
    userMoved = true; tween = 1;
    const off = camP.clone().sub(camT);
    off.setLength(MG.clamp(off.length() * (e.deltaY > 0 ? 1.09 : 0.92), 2.2, 90));
    camP.copy(camT).add(off);
  }, { passive: false });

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
          if (ctrlId === 'cavern') liveState.cavernMode = o[0];
          else liveState.shaftMode = o[0];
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
  }

  /* ---- Stop Navigation with Ligurian Fog Wipe ---- */
  let switching = false;
  function go(idx, instant) {
    idx = MG.clamp(idx, 0, STOPS.length - 1);
    const prevStop = STOPS[curIdx];
    const nextStop = STOPS[idx];
    const diffScene = !prevStop || prevStop.scene !== nextStop.scene;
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
          activeScene.update(0.016, liveState);
          liveState.snap = false;
        }
      }
      renderPanel();
    };

    if (diffScene && !instant && !switching && scenes) {
      switching = true;
      el.wipe.classList.add('on');
      setTimeout(() => {
        applyStop();
        requestAnimationFrame(() => { el.wipe.classList.remove('on'); switching = false; });
      }, 210);
    } else {
      applyStop();
    }
  }

  /* ---- 3D-Pinned Callout Projection (safe-clamped inside open stage) ---- */
  const projV = new T.Vector3();
  function projectLabels(w, h) {
    if (osmMap && osmMap.isActive()) return;
    const wide = w > 860;
    const minX = wide ? 430 : 12;
    const maxX = w - 12;
    const minY = 64;
    const maxY = wide ? h - 104 : h - 16;
    for (let i = 0; i < MG.labels.length; i++) {
      const L = MG.labels[i];
      if (!L.on || L.scene === 'osm-map') continue;
      L.a.getWorldPosition(projV);
      projV.project(camera);
      if (projV.z > 1 || projV.z < -1) { L.el.style.display = 'none'; continue; }
      const x = (projV.x * 0.5 + 0.5) * w;
      const y = (-projV.y * 0.5 + 0.5) * h;
      if (x < (wide ? 404 : 6) || x > w - 6 || y < 20 || y > h - (wide ? 96 : 8)) {
        L.el.style.display = 'none'; continue;
      }
      L.el.style.display = 'block';
      L.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      const cw = L.chip.offsetWidth || 150;
      const ch = L.chip.offsetHeight || 26;
      let left = L.dx < 0 ? (x + L.dx - cw) : (x + L.dx);
      let top = L.dy < 0 ? (y + L.dy - ch) : (y + L.dy);
      if (left < minX && L.dx < 0) left = x + Math.abs(L.dx);
      if (left + cw > maxX && L.dx >= 0) left = x - Math.abs(L.dx) - cw;
      left = MG.clamp(left, minX, Math.max(minX, maxX - cw));
      top = MG.clamp(top, minY, Math.max(minY, maxY - ch));
      const rl = left - x;
      const rt = top - y;
      L.chip.style.left = rl.toFixed(1) + 'px';
      L.chip.style.top = rt.toFixed(1) + 'px';
      L.chip.style.transform = 'none';
      const ex = rl > 0 ? rl : (rl + cw < 0 ? rl + cw : rl + cw * 0.5);
      const ey = rt + ch * 0.5;
      L.line.setAttribute('x2', ex.toFixed(1));
      L.line.setAttribute('y2', ey.toFixed(1));
    }
  }

  /* ---- Controls & Live EN / IT Language Switch ---- */
  el.prev.addEventListener('click', () => go(curIdx - 1));
  el.next.addEventListener('click', () => go(curIdx + 1));
  el.pause.addEventListener('click', () => {
    paused = !paused;
    const U = MG_I18N.UI[MG.lang];
    el.pause.textContent = paused ? U.play : U.pause;
    el.pause.setAttribute('aria-pressed', paused ? 'true' : 'false');
  });
  el.reset.addEventListener('click', () => {
    if (osmMap && osmMap.isActive()) osmMap.resetView();
    else setCameraGoal(STOPS[curIdx].cam, false);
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
    if (e.key === 'ArrowRight') go(curIdx + 1);
    else if (e.key === 'ArrowLeft') go(curIdx - 1);
    else if (e.key === ' ') { e.preventDefault(); el.pause.click(); }
    else if (e.key === 'r' || e.key === 'R') el.reset.click();
    else if (e.key === 'l' || e.key === 'L') setLang(MG.lang === 'en' ? 'it' : 'en');
  });

  /* ---- Resize & Optical Centering (offset 3D center into open canvas right of #panel!) ---- */
  let viewW = 1, viewH = 1;
  function resize() {
    const r = el.view.getBoundingClientRect();
    viewW = Math.max(1, r.width); viewH = Math.max(1, r.height);
    if (renderer && camera) {
      renderer.setSize(viewW, viewH, false);
      const wide = window.innerWidth > 860;
      const panelW = wide ? 416 : 0;
      const barH = wide ? 92 : 0;
      const openW = Math.max(240, viewW - panelW);
      const openH = Math.max(240, viewH - barH);
      // Widen vertical FOV slightly when open viewport is narrow (portrait split-pane) so wide scenes never clip!
      const openAspect = openW / openH;
      camera.fov = openAspect < 1.0 ? MG.clamp(40 / Math.max(0.58, openAspect), 40, 62) : 40;
      camera.aspect = viewW / viewH;
      if (wide) {
        camera.setViewOffset(viewW, viewH, -panelW * 0.5, barH * 0.5, viewW, viewH);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
    }
  }
  window.addEventListener('resize', resize);
  resize();

  go(0, true);
  if (renderer && activeScene) {
    let lastT = performance.now();
    function tick(now) {
      requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;

      if (osmMap && osmMap.isActive()) {
        osmMap.update(dt, viewW, viewH, paused);
      } else {
        if (tween < 1 && !userMoved) {
          tween = Math.min(1, tween + dt / tweenDur);
          const k = tween * tween * (3 - 2 * tween);
          camP.lerpVectors(fromP, toP, k);
          camT.lerpVectors(fromT, toT, k);
        }
        camera.position.copy(camP);
        camera.lookAt(camT);

        if (!paused) activeScene.update(dt, liveState);
        if (meterUpdater) meterUpdater();

        renderer.render(activeScene.scene, camera);
        projectLabels(viewW, viewH);
      }
    }
    requestAnimationFrame(tick);
  }
})();

