'use strict';
/* Shared core helpers for La Lanterna in 3D: dimensions & optical model,
   Three.js geometry/material builders, deterministic PRNG, and bilingual 3D labels. */
window.LN = {};
(function () {
  const T = THREE;

  LN.lang = 'en';
  LN.small = window.innerWidth < 860;

  /* Museum dimensions, Navy light listing #1569 and derived simulation values. */
  LN.SPEC = {
    rockH: 40.0,       // San Benigno / Capo di Faro natural rock pedestal (m)
    tier1H: 36.0,      // First square masonry tier (m)
    tier2H: 33.95,     // Second square masonry tier (m)
    lanternH: 7.05,    // Glazed lantern room + copper cupola (m)
    towerH: 77.0,      // Total structure height (m; 76 m in Marina Militare registry)
    focalH: 117.0,     // Focal plane above sea level (m)
    stepsPublic: 172,  // Steps to 1st panoramic terrace (open to visitors)
    stepsTotal: 365,   // Total internal masonry steps to top
    lanternDia: 4.0,   // Circular lantern room diameter (m)
    glazeH: 3.48,      // Lantern glazing height (m, Marina Militare L4)
    focalMm: 350,      // OR 700 rotating Fresnel optic focal distance (mm)
    periodS: 20.0,     // Fl(2) W 20s period (seconds)
    revS: 40.0,        // Full 360° optic rotation period (1.5 RPM)
    panelAnglesDeg: [0, 45, 180, 225], // 4 lenticular panels paired at 45° and 135°
    mainW: 1000,       // Main halogen lamp AL 1000 W (120 V)
    reserveW: 100,     // Reserve FIR lamp LABI 100 W
    mainNm: 25,        // Main nominal range (nautical miles)
    reserveNm: 18      // Reserve nominal range (nautical miles)
  };

  LN.COL = {
    fog: 0xcedbe3,
    fogSunset: 0xd9b89c,
    fogNight: 0x0b1626,
    crimson: 0x961c2c,
    navy: 0x1d3557,
    brass: 0xc49222,
    copper: 0x5c8b78,
    copperFresh: 0xa6633c,
    stone: 0xc5baa5,
    stoneWarm: 0xb7aa92,
    stoneDark: 0x827768,
    rock: 0x6f685f,
    rockDark: 0x48433d,
    iron: 0x2d3238,
    steel: 0x555d66,
    plaster: 0xede6d6,
    seaDay: 0x2c6184,
    seaNight: 0x0b1c30,
    beamWarm: 0xfff0b8,
    beamCore: 0xfffce8,
    redBeacon: 0xe62e36
  };

  LN.lin = (hex) => new T.Color(hex).convertSRGBToLinear();
  LN.mat = (hex, o) => {
    const m = new T.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o || {}));
    m.color.copy(LN.lin(hex));
    return m;
  };
  LN.metal = (hex, o) => LN.mat(hex, Object.assign({ roughness: 0.38, metalness: 0.72 }, o || {}));
  LN.basic = (hex, o) => {
    const m = new T.MeshBasicMaterial(o || {});
    m.color.copy(LN.lin(hex));
    return m;
  };

  // sh: bit 1 = cast shadow, bit 2 = receive shadow
  LN.mesh = (geo, mat, parent, x, y, z, sh) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (sh === undefined) sh = 3;
    m.castShadow = !!(sh & 1);
    m.receiveShadow = !!(sh & 2);
    if (parent) parent.add(m);
    return m;
  };
  LN.box = (w, h, d, mat, parent, x, y, z, sh) => LN.mesh(new T.BoxGeometry(w, h, d), mat, parent, x, y, z, sh);
  LN.cyl = (rTop, rBot, len, axis, mat, parent, x, y, z, sh, seg, open) => {
    const g = new T.CylinderGeometry(rTop, rBot, len, seg || 24, 1, !!open);
    if (axis === 'x') g.rotateZ(Math.PI / 2);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    return LN.mesh(g, mat, parent, x, y, z, sh);
  };
  LN.group = (parent, x, y, z) => {
    const g = new T.Group();
    g.position.set(x || 0, y || 0, z || 0);
    if (parent) parent.add(g);
    return g;
  };

  LN.canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  };

  LN.rng = (seed) => {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  LN.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  LN.lerp = (a, b, t) => a + (b - a) * t;
  LN.smooth = (a, b, v) => { const t = LN.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  LN.approach = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, rate * dt);

  // The tower section and the enlarged stair model use the same illustrative flights.
  LN.stairPoint = n => {
    const split = LN.SPEC.stepsPublic, isUpper = n > split;
    const progress = isUpper ? (n - split) / (LN.SPEC.stepsTotal - split) : n / split;
    const ang = (isUpper ? 4.2 + progress * 4.5 : progress * 4.2) * Math.PI * 2;
    const rise = isUpper ? LN.SPEC.tier1H + progress * LN.SPEC.tier2H : progress * LN.SPEC.tier1H;
    return { ang, rise, progress, isUpper };
  };

  /* Optical characteristic helper:
     Given optic rotation angle (radians, advancing at 2*PI / 40 s), returns whether any of the
     4 panels (at 0°, 45°, 180°, 225°) points within half-beam-width toward observer angle obsRad.
     Each 0.25 s flash sweeps 2.25° during a 40 s revolution. */
  LN.flashIntensity = (rotRad, obsRad) => {
    const halfCone = Math.PI * .25 / LN.SPEC.revS;
    let peak = 0;
    const degs = LN.SPEC.panelAnglesDeg;
    for (let i = 0; i < degs.length; i++) {
      const a = rotRad + (degs[i] * Math.PI) / 180;
      let d = Math.atan2(Math.sin(a - obsRad), Math.cos(a - obsRad));
      d = Math.abs(d);
      if (d < halfCone) {
        const k = 1 - d / halfCone;
        peak = Math.max(peak, Math.sqrt(k));
      }
    }
    return peak;
  };

  /* ---------- bilingual 3D labels ---------- */
  LN.placeChip = (chip, x, y, dx, dy, placed, w, h) => {
    const wide = window.innerWidth > 860;
    const left = wide ? 428 : 8, top = wide ? 66 : 50;
    const right = w - 8, bottom = h - (wide ? 102 : 8);
    const cw = chip.offsetWidth, ch = chip.offsetHeight;
    if (x < left || x > right || y < 0 || y > bottom || !cw || !ch) return null;
    for (const dir of [Math.sign(dx), -Math.sign(dx)]) {
      const near = dir > 0 ? Math.min(x + Math.abs(dx), right - cw) : Math.max(x - Math.abs(dx), left + cw);
      if ((near - x) * dir < 9) continue;
      const l = dir > 0 ? near : near - cw;
      for (const shift of [0, 1, -1, 2, -2, 3, -3]) {
        const t = LN.clamp(y + dy - ch / 2 + shift * (ch + 6), top, bottom - ch);
        if (t < top || placed.some(p => l < p.r + 6 && l + cw > p.l - 6 && t < p.b + 6 && t + ch > p.t - 6)) continue;
        placed.push({ l, t, r: l + cw, b: t + ch });
        chip.style.left = `${l - x}px`;
        chip.style.top = `${t - y}px`;
        return { x: near, y: t + ch / 2 };
      }
    }
    return null;
  };
  LN.labels = [];
  LN.tLabel = (key) => {
    const dict = window.LN_I18N.LABELS[LN.lang] || window.LN_I18N.LABELS.en;
    return dict[key] || key;
  };
  LN.refreshLabels = () => {
    for (let i = 0; i < LN.labels.length; i++) {
      LN.labels[i].chip.textContent = LN.tLabel(LN.labels[i].key);
    }
  };
  LN.label = (sceneKey, set, key, parent, x, y, z, dx, dy) => {
    const a = new T.Object3D();
    a.position.set(x, y, z);
    parent.add(a);
    const el = document.createElement('div');
    el.className = 'lab';
    dx = dx === undefined ? 34 : dx;
    dy = dy === undefined ? -28 : dy;
    el.innerHTML = '<svg width="2" height="2"><line x1="0" y1="0" x2="' + dx + '" y2="' + dy + '"/></svg><i></i><span></span>';
    const chip = el.querySelector('span');
    const line = el.querySelector('line');
    chip.textContent = LN.tLabel(key);
    document.getElementById('labels').appendChild(el);
    const L = { scene: sceneKey, set, key, a, el, chip, line, dx, dy, on: false };
    LN.labels.push(L);
    return L;
  };
})();
