'use strict';
/* Main controller for La Lanterna di Genova in 3D:
   14 stops across Act I (How It Works, 7 stops) & Act II (History, 7 stops).
   Matches Ascensore Montegalletto's exact UI architecture, optical centering,
   fog-wipe crossfades, live EN/IT toggle, 5 hands-on controls, and safe-clamped 3D labels. */
(function () {
  const T = THREE;
  const I18N = window.LN_I18N;
  const canvas = document.getElementById('gl');
  const nogl = document.getElementById('nogl');
  const wipe = document.getElementById('wipe');
  const viewEl = document.getElementById('view');

  /* ---------- Renderer & Camera ---------- */
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .91;
    renderer.outputEncoding = T.sRGBEncoding;
    LN.setupEnv(renderer);
  } catch (err) {
    console.error(err);
    nogl.textContent = I18N.UI[LN.lang].nogl;
    nogl.hidden = false;
    renderer = null;
  }

  const camera = new T.PerspectiveCamera(40, 1, 0.2, 1400);

  /* ---------- Build all 5 3D Scenes + Keyless OSM Harbor Map ---------- */
  const tower = renderer && LN.buildTower();
  const scenes = renderer ? {
    tower,
    stairs:  LN.buildStairs(),
    lantern: LN.buildLantern(),
    optics:  LN.buildOptics(),
    harbor:  LN.buildHarbor(tower.offshoreTower)
  } : {};
  const osmMap = LN.buildOsmMap();

  /* ---------- Interactive Control State ---------- */
  const state = {
    paused: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    towerMode: 'modern',
    masonryMode: 'exterior',
    stairsMode: 'visitor',
    lanternMode: 'main',
    lanternEra: 'modern',
    opticsMode: 'full',
    signalMode: 'realtime'
  };

  /* ---------- 14-Stop Choreography ---------- */
  const STOPS = [
    // Act I: How It Works (7 stops)
    {
      id: 'overview', act: 'works', scene: 'tower', labels: 'overview',
      towerMode: 'modern',
      cam: { t: [0, 16.1, 0], az: -.69, el: .07, d: 51 }
    },
    {
      id: 'masonry', act: 'works', scene: 'tower', labels: 'masonry',
      towerMode: 'masonry', control: 'masonry',
      cam: { t: [0, 19.8, 0], az: 0.63, el: 0.12, d: 35 }
    },
    {
      id: 'stairs', act: 'works', scene: 'stairs', labels: 'stairs',
      control: 'stairs',
      cam: { t: [0, 12.6, 0], az: 0.72, el: 0.21, d: 44 }
    },
    {
      id: 'lantern', act: 'works', scene: 'lantern', labels: 'lantern',
      lanternEra: 'modern', control: 'lantern',
      cam: { t: [0, 3.46, 0], az: 0.34, el: 0.115, d: 14.5 }
    },
    {
      id: 'fresnel', act: 'works', scene: 'optics', labels: 'fresnel',
      night: true, control: 'optics',
      cam: { t: [1.6, -0.35, 0], az: 0.53, el: 0.25, d: 11.6 }
    },
    {
      id: 'signal', act: 'works', scene: 'harbor', labels: 'signal',
      night: true, control: 'signal',
      cam: { t: [0, 8.6, 2], az: 0.52, el: 0.125, d: 59 }
    },
    {
      id: 'reach', act: 'works', scene: 'osm', mapMode: 'reach', labels: ''
    },

    // Act II: History (7 stops)
    {
      id: 'h1128', act: 'history', scene: 'tower', labels: 'h1128',
      towerMode: 'era1128',
      cam: { t: [0.5, 13.6, 0.5], az: 0.58, el: 0.10, d: 52 }
    },
    {
      id: 'h1326', act: 'history', scene: 'tower', labels: 'h1326',
      towerMode: 'era1326',
      cam: { t: [0, 15.6, 0], az: 0.46, el: 0.085, d: 44 }
    },
    {
      id: 'h1543', act: 'history', scene: 'tower', labels: 'h1543',
      towerMode: 'era1543',
      cam: { t: [-1.4, 15.6, 0.8], az: 0.68, el: 0.12, d: 53 }
    },
    {
      id: 'h1778', act: 'history', scene: 'tower', labels: 'h1778',
      towerMode: 'era1778',
      cam: { t: [0, 19.6, 0], az: 0.78, el: 0.18, d: 34 }
    },
    {
      id: 'h1840', act: 'history', scene: 'lantern', labels: 'h1840',
      lanternEra: 'h1840',
      cam: { t: [0, 3.44, 0], az: -0.46, el: 0.16, d: 14.5 }
    },
    {
      id: 'h1930', act: 'history', scene: 'osm', mapMode: 'h1930', labels: ''
    },
    {
      id: 'today', act: 'history', scene: 'tower', labels: 'today',
      towerMode: 'today',
      cam: { t: [1.5, 15.3, 0], az: 0.48, el: 0.08, d: 54 }
    }
  ];

  /* ---------- Camera Orbit & Optical Centering ---------- */
  const camCur = { t: new T.Vector3(0, 16.5, 0), az: 0.62, el: 0.22, d: 34 };
  const camDst = { t: new T.Vector3(0, 16.5, 0), az: 0.62, el: 0.22, d: 34 };
  let userMoved = false;
  let curStop = 0;
  let activeScene = 'tower';
  let activeLabels = 'overview';
  let wipeTimer = null;
  let clean = false;
  let marked = true;

  function resize() {
    const w = viewEl.clientWidth || window.innerWidth;
    const h = viewEl.clientHeight || window.innerHeight;
    renderer?.setSize(w, h, false);
    camera.aspect = w / h;
    if (!clean && window.innerWidth > 860) {
      camera.setViewOffset(w, h, -208, 24, w, h);
    } else if (!clean) {
      camera.setViewOffset(w, h, 0, -21, w, h);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
    osmMap.onResize();
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- Orbit / Zoom Pointer & Touch Controls ---------- */
  function panHeight(pixels) {
    const preset = STOPS[curStop].cam;
    if (!preset) return;
    const limit = preset.d * .33;
    camDst.t.y = LN.clamp(camDst.t.y + pixels * camDst.d * .73 / viewEl.clientHeight,
      preset.t[1] - limit, preset.t[1] + limit);
  }
  const ptrs = new Map();
  let pinchDist = 0;
  canvas.addEventListener('pointerdown', (e) => {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    if (ptrs.size === 2) {
      const a = Array.from(ptrs.values());
      pinchDist = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const prev = ptrs.get(e.pointerId);
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) {
      userMoved = true;
      if (e.shiftKey) {
        panHeight(dy);
        return;
      }
      camDst.az -= dx * 0.0065;
      camDst.el = LN.clamp(camDst.el + dy * 0.0052, -0.05, 1.32);
    } else if (ptrs.size === 2) {
      const a = Array.from(ptrs.values());
      const nd = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      if (pinchDist > 0 && nd > 0) {
        userMoved = true;
        panHeight(dy / 2);
        const baseD = (STOPS[curStop].cam && STOPS[curStop].cam.d) || 24;
        camDst.d = LN.clamp(camDst.d * (pinchDist / nd), baseD * 0.42, baseD * 2.1);
      }
      pinchDist = nd;
    }
  });
  const endPtr = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinchDist = 0; };
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);

  canvas.addEventListener('wheel', (e) => {
    if (activeScene === 'osm') return;
    e.preventDefault();
    userMoved = true;
    const baseD = (STOPS[curStop].cam && STOPS[curStop].cam.d) || 24;
    camDst.d = LN.clamp(camDst.d * (1 + e.deltaY * 0.0011), baseD * 0.42, baseD * 2.1);
  }, { passive: false });

  /* ---------- UI Chrome, Bottom Two-Act Strip & Panel Rendering ---------- */
  const elStrip = document.getElementById('strip');
  const elStop = document.getElementById('stop');
  const elPlateTitle = document.getElementById('plate-title');
  const elPlateSub = document.getElementById('plate-sub');
  const elPlateHome = document.getElementById('plate-home');
  const elPrev = document.getElementById('prev');
  const elNext = document.getElementById('next');
  const elPause = document.getElementById('pause');
  const elReset = document.getElementById('reset');
  const elPins = document.getElementById('pins');
  const elFocus = document.getElementById('focus');
  const langBtns = Array.from(document.querySelectorAll('.lang button[data-lang]'));

  let stripBtns = [];
  let liveMeters = {};
  let pulseHeadEl = null;

  function buildStrip() {
    const ui = I18N.UI[LN.lang];
    const copyDict = I18N.STOPS_COPY[LN.lang];
    elStrip.innerHTML = '';
    stripBtns = [];

    ['works', 'history'].forEach((act) => {
      const sec = document.createElement('div');
      sec.className = 'segm' + (act === 'history' ? ' history' : '');
      const cap = document.createElement('span');
      cap.className = 'cap';
      cap.textContent = ui[act];
      sec.appendChild(cap);

      const ol = document.createElement('ol');
      STOPS.forEach((s, idx) => {
        if (s.act !== act) return;
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = '<i></i><span></span>';
        b.querySelector('span').textContent = copyDict[s.id].short;
        b.title = `${idx + 1} · ${copyDict[s.id].title}`;
        b.setAttribute('aria-label', b.title);
        b.addEventListener('click', () => goStop(idx));
        li.appendChild(b);
        ol.appendChild(li);
        stripBtns[idx] = b;
      });
      sec.appendChild(ol);
      elStrip.appendChild(sec);
    });
  }

  function updateStripState() {
    stripBtns.forEach((b, i) => {
      if (!b) return;
      b.classList.toggle('done', i < curStop);
      if (i === curStop) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    stripBtns[curStop].scrollIntoView({block: 'nearest', inline: 'nearest'});
  }

  function buildControlEl(stop) {
    liveMeters = {};
    pulseHeadEl = null;
    if (!stop.control || !renderer) return null;
    const spec = I18N.CONTROLS[LN.lang][stop.control];
    if (!spec) return null;

    const ctl = document.createElement('div');
    ctl.className = 'ctl';
    const keyMap = {
      masonry: 'masonryMode',
      stairs:  'stairsMode',
      lantern: 'lanternMode',
      optics:  'opticsMode',
      signal:  'signalMode'
    };
    const stateKey = keyMap[stop.control];

    let noteEl = null;

    if (stop.control === 'stairs') {
      // Two rich radio-toggle cards
      const tog = document.createElement('div');
      tog.className = 'tog';
      tog.setAttribute('role', 'group');
      tog.setAttribute('aria-label', spec.aria);
      spec.opts.forEach(([val, heading, desc]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-pressed', state[stateKey] === val ? 'true' : 'false');
        b.innerHTML = `<b>${heading}</b><span>${desc}</span>`;
        b.addEventListener('click', () => {
          state[stateKey] = val;
          tog.querySelectorAll('button').forEach((x, xi) => {
            x.setAttribute('aria-pressed', spec.opts[xi][0] === val ? 'true' : 'false');
          });
          updateMeters(stop.control);
        });
        tog.appendChild(b);
      });
      ctl.appendChild(tog);
    } else {
      // Three-way segmented selector + live explanatory note
      const seg = document.createElement('div');
      seg.className = 'seg';
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', spec.aria);
      noteEl = document.createElement('p');
      noteEl.className = 'note';

      const setNote = () => {
        const idx = Math.max(0, spec.opts.findIndex((o) => o[0] === state[stateKey]));
        noteEl.textContent = spec.notes[idx] || '';
      };

      spec.opts.forEach(([val, label]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.setAttribute('aria-pressed', state[stateKey] === val ? 'true' : 'false');
        b.addEventListener('click', () => {
          state[stateKey] = val;
          seg.querySelectorAll('button').forEach((x, xi) => {
            x.setAttribute('aria-pressed', spec.opts[xi][0] === val ? 'true' : 'false');
          });
          setNote();
          updateMeters(stop.control);
        });
        seg.appendChild(b);
      });
      ctl.appendChild(seg);
      setNote();
      ctl.appendChild(noteEl);
    }

    // 20-second Fl(2) W 20s pulse visualizer bar on Stop 6
    if (stop.control === 'signal') {
      const pb = document.createElement('div');
      pb.className = 'pulse-bar';
      pb.innerHTML =
        '<div class="p-flash" style="left:0;width:1.25%"></div>' +
        '<div class="p-flash" style="left:25%;width:1.25%"></div>' +
        '<div class="p-head"></div>' +
        '<div class="p-ticks"><span>0s</span><span>5s</span><span>10s</span><span>15s</span><span>20s</span></div>';
      ctl.appendChild(pb);
      pulseHeadEl = pb.querySelector('.p-head');
    }

    // Dual tabular-numeral readout meters
    const meters = document.createElement('div');
    meters.className = 'meters';
    meters.innerHTML =
      `<div><b data-m="m1">—</b><span>${spec.m1}</span></div>` +
      `<div><b data-m="m2">—</b><span>${spec.m2}</span></div>`;
    ctl.appendChild(meters);
    liveMeters.m1 = meters.querySelector('[data-m="m1"]');
    liveMeters.m2 = meters.querySelector('[data-m="m2"]');

    updateMeters(stop.control);
    return ctl;
  }

  function updateMeters(ctl) {
    if (!ctl || !liveMeters.m1 || !liveMeters.m2) return;
    const spec = I18N.CONTROLS[LN.lang][ctl];
    liveMeters.m1.className = '';
    liveMeters.m2.className = '';

    if (ctl === 'masonry') {
      liveMeters.m1.textContent = LN.SPEC.towerH;
      liveMeters.m2.textContent = LN.SPEC.focalH;
    } else if (ctl === 'stairs') {
      liveMeters.m1.textContent = `${scenes.stairs.step} / 365`;
      liveMeters.m2.textContent = scenes.stairs.altitude.toFixed(1).replace('.', LN.lang === 'it' ? ',' : '.');
      if (state.stairsMode === 'navy') liveMeters.m1.className = 'navy';
    } else if (ctl === 'lantern') {
      const weight = state.lanternMode === 'weight';
      liveMeters.m1.nextElementSibling.textContent = weight ? spec.speed : spec.m1;
      liveMeters.m2.nextElementSibling.textContent = weight ? spec.turn : spec.m2;
      if (state.lanternMode === 'main') {
        liveMeters.m1.textContent = LN.lang === 'it' ? '1.000 W' : '1,000 W';
        liveMeters.m2.textContent = LN.lang === 'it' ? '25 Mn' : '25 NM';
      } else if (state.lanternMode === 'reserve') {
        liveMeters.m1.textContent = '100 W';
        liveMeters.m2.textContent = LN.lang === 'it' ? '18 Mn' : '18 NM';
        liveMeters.m1.className = 'amber';
      } else {
        liveMeters.m1.textContent = LN.lang === 'it' ? '1,5 giri/min' : '1.5 RPM';
        liveMeters.m2.textContent = '40 s';
        liveMeters.m1.className = 'navy';
      }
    } else if (ctl === 'optics') {
      liveMeters.m1.textContent = scenes.optics.activeRays[state.opticsMode];
      liveMeters.m2.textContent = state.opticsMode === 'bare' ? '—' : `${LN.SPEC.focalMm} mm`;
    } else if (ctl === 'signal') {
      const hb = scenes.harbor;
      liveMeters.m1.textContent = `${hb.cycleS.toFixed(2).replace('.', LN.lang === 'it' ? ',' : '.')} s`;
      liveMeters.m2.textContent = hb.isFlash ? spec.flashOn : spec.flashOff;
      if (hb.isFlash) liveMeters.m2.className = 'flash-on';
      if (pulseHeadEl) {
        pulseHeadEl.style.left = `${(hb.cycleS / LN.SPEC.periodS) * 100}%`;
      }
    }
  }

  function updateTools() {
    const ui = I18N.UI[LN.lang];
    elPins.textContent = ui.pins;
    elPins.setAttribute('aria-pressed', String(marked));
    elFocus.title = clean ? ui.showGuide : ui.hideGuide;
    elFocus.setAttribute('aria-label', elFocus.title);
    elFocus.setAttribute('aria-pressed', String(clean));
    nogl.hidden = !!renderer || activeScene === 'osm';
    nogl.textContent = ui.nogl;
    for (const b of [elPins, elFocus, elReset, elPause]) b.disabled = !nogl.hidden;
  }

  function renderPanel() {
    const ui = I18N.UI[LN.lang];
    const s = STOPS[curStop];
    const c = I18N.STOPS_COPY[LN.lang][s.id];

    document.documentElement.lang = LN.lang;
    document.title = ui.pageTitle;
    elPlateTitle.textContent = ui.plateTitle;
    elPlateSub.textContent = ui.plateSub;
    elPlateHome.textContent = ui.plateHome;
    elPause.textContent = state.paused ? ui.play : ui.pause;
    elPause.setAttribute('aria-pressed', state.paused ? 'true' : 'false');
    elReset.textContent = ui.reset;
    elPrev.setAttribute('aria-label', ui.prevAria);
    canvas.setAttribute('aria-label', ui.canvasAria);
    document.querySelector('.lang').setAttribute('aria-label', ui.language);
    document.getElementById('line').setAttribute('aria-label', ui.stops);
    document.getElementById('osm').setAttribute('aria-label', ui.map);
    updateTools();

    langBtns.forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.lang === LN.lang ? 'true' : 'false');
    });

    // Build #stop content matching Montegalletto markup
    elStop.innerHTML = '';

    const kick = document.createElement('p');
    kick.className = 'kicker' + (s.act === 'history' ? ' history' : '');
    kick.innerHTML = `${ui[s.act]}<span>${curStop + 1} ${ui.of} ${STOPS.length}</span>`;
    elStop.appendChild(kick);

    const h1 = document.createElement('h1');
    h1.innerHTML = (c.year ? `<span class="yr">${c.year}</span>` : '') + c.title;
    elStop.appendChild(h1);

    const bodyWrap = document.createElement('div');
    bodyWrap.innerHTML = c.body;
    while (bodyWrap.firstChild) elStop.appendChild(bodyWrap.firstChild);

    if (c.after) elStop.insertAdjacentHTML('beforeend', c.after);

    const ctlEl = buildControlEl(s);
    if (ctlEl) elStop.appendChild(ctlEl);

    if (c.stats && c.stats.length) {
      const dl = document.createElement('dl');
      dl.className = 'stats';
      c.stats.forEach(([val, desc]) => {
        const d = document.createElement('div');
        d.innerHTML = `<dt>${val}</dt><dd>${desc}</dd>`;
        dl.appendChild(d);
      });
      elStop.appendChild(dl);
    }

    elStop.insertAdjacentHTML('beforeend', I18N.sources(s.id, LN.lang));
    elStop.scrollTop = 0;

    // Pager buttons
    elPrev.disabled = curStop === 0;
    if (curStop < STOPS.length - 1) {
      const nextC = I18N.STOPS_COPY[LN.lang][STOPS[curStop + 1].id];
      elNext.disabled = false;
      elNext.textContent = `${ui.nextPrefix}${nextC.short} →`;
    } else {
      elNext.disabled = true;
      elNext.textContent = ui.endLine;
    }

    updateStripState();
    LN.refreshLabels();
    osmMap.refreshLang();
  }

  function applyStopState(s, instantCam) {
    document.body.classList.toggle('night', !!s.night);
    if (s.towerMode) state.towerMode = s.towerMode;
    if (s.lanternEra) state.lanternEra = s.lanternEra;

    const isOsm = s.scene === 'osm';
    if (!renderer && clean && !isOsm) toggleFocus();
    osmMap.setVisible(isOsm);
    if (isOsm) {
      osmMap.setMode(s.mapMode);
    } else if (s.cam) {
      camDst.t.set(s.cam.t[0], s.cam.t[1], s.cam.t[2]);
      camDst.az = s.cam.az;
      camDst.el = s.cam.el;
      camDst.d = s.cam.d;
      userMoved = false;
      if (instantCam) {
        camCur.t.copy(camDst.t);
        camCur.az = camDst.az;
        camCur.el = camDst.el;
        camCur.d = camDst.d;
      }
    }
    activeScene = s.scene;
    activeLabels = s.labels || '';
    updateLabelVisibility();
    renderPanel();
  }

  function goStop(idx) {
    clearTimeout(wipeTimer);
    idx = LN.clamp(idx, 0, STOPS.length - 1);
    const nextS = STOPS[idx];
    const sceneChanging = nextS.scene !== activeScene;
    curStop = idx;

    if (sceneChanging && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      wipe.classList.add('on');
      wipeTimer = setTimeout(() => {
        applyStopState(nextS, true);
        wipe.classList.remove('on');
      }, 170);
    } else {
      wipe.classList.remove('on');
      applyStopState(nextS, sceneChanging || state.paused);
    }
  }

  /* ---------- Toolbar & Keyboard Handlers ---------- */
  elPrev.addEventListener('click', () => goStop(curStop - 1));
  elNext.addEventListener('click', () => goStop(curStop + 1));

  function setLang(lang) {
    if (lang !== 'en' && lang !== 'it') return;
    LN.lang = lang;
    buildStrip();
    renderPanel();
  }
  langBtns.forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

  elPause.addEventListener('click', () => {
    state.paused = !state.paused;
    const ui = I18N.UI[LN.lang];
    elPause.textContent = state.paused ? ui.play : ui.pause;
    elPause.setAttribute('aria-pressed', state.paused ? 'true' : 'false');
  });

  function resetView() {
    const s = STOPS[curStop];
    if (s.scene === 'osm') {
      osmMap.resetView();
    } else if (s.cam) {
      camDst.t.set(s.cam.t[0], s.cam.t[1], s.cam.t[2]);
      camDst.az = s.cam.az;
      camDst.el = s.cam.el;
      camDst.d = s.cam.d;
      userMoved = false;
    }
  }
  elReset.addEventListener('click', resetView);
  elPins.addEventListener('click', () => {
    marked = !marked;
    document.body.classList.toggle('unmarked', !marked);
    updateTools();
    osmMap.onResize();
  });
  function toggleFocus() {
    clean = !clean;
    document.body.classList.toggle('clean', clean);
    updateTools();
    resize();
  }
  elFocus.addEventListener('click', toggleFocus);

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') goStop(curStop + 1);
    else if (e.key === 'ArrowLeft') goStop(curStop - 1);
    else if (e.key === ' ') { e.preventDefault(); elPause.click(); }
    else if (e.key === 'r' || e.key === 'R') resetView();
    else if (e.key.toLowerCase() === 'f' || (clean && e.key === 'Escape')) elFocus.click();
    else if (e.key.toLowerCase() === 'a') elPins.click();
    else if (e.key === 'l' || e.key === 'L') setLang(LN.lang === 'en' ? 'it' : 'en');
    else if (e.key >= '1' && e.key <= '9') {
      const n = parseInt(e.key, 10) - 1;
      if (n < STOPS.length) goStop(n);
    }
  });

  /* ---------- Safe-Clamped 3D Leader-Line Label Projection ---------- */
  const projV = new T.Vector3();

  function updateLabelVisibility() {
    for (let i = 0; i < LN.labels.length; i++) {
      const L = LN.labels[i];
      L.on = L.scene === activeScene && L.set === activeLabels;
      // Only show a callout once the new scene has projected its anchor.
      L.el.style.display = 'none';
    }
  }

  function projectLabels() {
    if (activeScene === 'osm' || !marked || clean) return;
    const w = viewEl.clientWidth || window.innerWidth;
    const h = viewEl.clientHeight || window.innerHeight;
    const placed = [];
    const compact = w - (window.innerWidth > 860 ? 416 : 0) < 540;
    const mid = (w + (window.innerWidth > 860 ? 416 : 0)) / 2;
    if (compact && (activeScene === 'lantern' || activeScene === 'optics')) {
      const margin = Math.min(66, w * .13);
      placed.push({ l: mid - margin, r: mid + margin, t: h * .33, b: h * .63 });
    }
    let count = 0;

    for (let i = 0; i < LN.labels.length; i++) {
      const L = LN.labels[i];
      if (!L.on) continue;

      let parent = L.a;
      while (parent && parent.visible) parent = parent.parent;
      if (parent || (compact && count >= 3)) {
        L.el.style.display = 'none';
        continue;
      }
      projV.setFromMatrixPosition(L.a.matrixWorld);
      projV.project(camera);
      if (Math.abs(projV.z) > 1) {
        L.el.style.display = 'none';
        continue;
      }
      L.el.style.display = 'block';
      const sx = (projV.x * 0.5 + 0.5) * w;
      const sy = (-projV.y * 0.5 + 0.5) * h;

        const dir = activeScene === 'harbor' && L.key !== 'hb_tower' ? (sx > mid - w * .06 ? 1 : -1) : Math.sign(L.dx);
      const end = LN.placeChip(L.chip, sx, sy, dir * Math.abs(L.dx), L.dy, placed, w, h);
      if (!end) {
        L.el.style.display = 'none';
        continue;
      }
      count++;
      L.el.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`;
      L.line.setAttribute('x2', end.x - sx);
      L.line.setAttribute('y2', end.y - sy);
    }
  }

  /* ---------- Init & Main Animation Loop ---------- */
  buildStrip();
  applyStopState(STOPS[0], true);

  let lastT = performance.now();
  let idleT = 0;
  document.addEventListener('visibilitychange', () => { lastT = performance.now(); });

  const fit = { tower: .45, stairs: .38, lantern: .76, optics: 1.12, harbor: 1.08 };
  function frame(now) {
    requestAnimationFrame(frame);
    const rawDt = Math.max(0, (now - lastT) / 1000);
    lastT = now;
    const dt = state.paused || document.hidden ? 0 : rawDt;
    idleT += dt;

    if (activeScene === 'osm') {
      osmMap.tick(dt);
      return;
    }

    camCur.t.lerp(camDst.t, 1 - Math.exp(-5.5 * rawDt));
    camCur.az = LN.approach(camCur.az, camDst.az, 5.5, rawDt);
    camCur.el = LN.approach(camCur.el, camDst.el, 5.5, rawDt);
    camCur.d = LN.approach(camCur.d, camDst.d, 5.5, rawDt);

    const sway = userMoved ? 0 : Math.sin(idleT * 0.25) * 0.045;
    const az = camCur.az + sway;
    const el = camCur.el;
    const aspect = camera.aspect - (!clean && window.innerWidth > 860 ? 416 / viewEl.clientHeight : 0);
    const distance = Math.min(135, camCur.d * Math.max(1, fit[activeScene] / aspect, !clean && window.innerWidth <= 860 ? 1.09 : 1));
    camera.position.set(
      camCur.t.x + Math.cos(el) * Math.sin(az) * distance,
      camCur.t.y + Math.sin(el) * distance,
      camCur.t.z + Math.cos(el) * Math.cos(az) * distance
    );
    camera.lookAt(camCur.t);

    const sc = scenes[activeScene];
    if (sc) {
      sc.update(dt, state);
      renderer.render(sc.scene, camera);
    }

    if (activeScene === 'stairs' || activeScene === 'harbor') {
      updateMeters(activeScene === 'stairs' ? 'stairs' : 'signal');
    }

    projectLabels();
  }
  requestAnimationFrame(frame);
})();
