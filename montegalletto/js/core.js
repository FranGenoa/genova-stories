'use strict';
/* Shared helpers: materials, meshes, textures, ropes, sheaves, and bilingual 3D labels. */
window.MG = {};
(function () {
  const T = THREE;

  MG.lang = 'en';
  MG.VH = 4.5;   // horizontal cruise speed, m/s
  MG.VS = 1.5;   // switch approach speed, m/s
  MG.VT = 0.25;  // pneumatic tyre transfer speed, m/s
  MG.VV = 1.6;   // vertical lift speed, m/s (Poma data plate)

  MG.COL = {
    fog: 0xcedbe3,
    crimson: 0x961c2c,
    navy: 0x1d3557,
    brass: 0xc49222,
    orange: 0xdf6b24,
    blue: 0x2467a8,
    cream: 0xefe7d4,
    ochre: 0xd9a86c,
    terra: 0xc27052,
    slate: 0x454f57,
    rock: 0x6c655c,
    rockDark: 0x49443e,
    concrete: 0x9b9991,
    steel: 0x4a5058,
    iron: 0x2f3338,
    dark: 0x1f2328,
    rubber: 0x22252a,
    redHub: 0xb82e2a,
    motorBlue: 0x1f6aa5,
    santanna: 0x1f7a8c,
    righi: 0xd08c1f,
    castelletto: 0x2f855a,
    granarolo: 0x6b4c9a
  };

  MG.lin = (hex) => new T.Color(hex).convertSRGBToLinear();
  MG.mat = (hex, o) => {
    const m = new T.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o || {}));
    m.color.copy(MG.lin(hex));
    return m;
  };
  MG.metal = (hex, o) => MG.mat(hex, Object.assign({ roughness: 0.42, metalness: 0.68 }, o || {}));
  MG.basic = (hex, o) => {
    const m = new T.MeshBasicMaterial(o || {});
    m.color.copy(MG.lin(hex));
    return m;
  };

  // sh: bit 1 = cast shadow, bit 2 = receive shadow
  MG.mesh = (geo, mat, parent, x, y, z, sh) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (sh === undefined) sh = 3;
    m.castShadow = !!(sh & 1);
    m.receiveShadow = !!(sh & 2);
    if (parent) parent.add(m);
    return m;
  };
  MG.box = (w, h, d, mat, parent, x, y, z, sh) => MG.mesh(new T.BoxGeometry(w, h, d), mat, parent, x, y, z, sh);
  MG.cyl = (r, len, axis, mat, parent, x, y, z, sh, seg, open) => {
    const g = new T.CylinderGeometry(r, r, len, seg || 20, 1, !!open);
    if (axis === 'x') g.rotateZ(Math.PI / 2);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    return MG.mesh(g, mat, parent, x, y, z, sh);
  };
  MG.group = (parent, x, y, z) => {
    const g = new T.Group();
    g.position.set(x || 0, y || 0, z || 0);
    if (parent) parent.add(g);
    return g;
  };

  MG.canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  };

  MG.rng = (seed) => {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  MG.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  MG.lerp = (a, b, t) => a + (b - a) * t;
  MG.smooth = (a, b, v) => { const t = MG.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  MG.approach = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, rate * dt);

  // A second pointer changes orbit into pinch; lifting it must not register a tap.
  MG.orbitControls = (canvas, rotate, zoom, tap, hover) => {
    const pointers = new Map();
    let start = null;
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, e);
      start = pointers.size === 1 ? e : null;
      canvas.classList.add('drag');
      canvas.style.cursor = '';
    });
    canvas.addEventListener('pointermove', (e) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) {
        if (hover && !pointers.size) canvas.style.cursor = hover(e) ? 'pointer' : '';
        return;
      }
      pointers.set(e.pointerId, e);
      if (pointers.size === 1) {
        if (start && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) < 4) return;
        start = null;
        rotate(e.clientX - prev.clientX, e.clientY - prev.clientY);
      } else if (pointers.size === 2) {
        const [a, b] = pointers.values();
        const other = a === e ? b : a;
        const distance = p => Math.max(1, Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY));
        zoom(distance(prev) / distance(e));
      }
    });
    function end(e) {
      if (!pointers.delete(e.pointerId)) return;
      if (!pointers.size) canvas.classList.remove('drag');
      if (tap && start && e.type === 'pointerup') tap(e);
      start = null;
    }
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('lostpointercapture', end);
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      zoom(Math.exp(MG.clamp(e.deltaY * 0.001, -0.25, 0.25)));
    }, { passive: false });
  };

  // Wire-rope texture with helical strands
  MG.ropeTex = (tintHex) => {
    const base = new T.Color(tintHex === undefined ? 0xa3aab0 : tintHex);
    const hi = base.clone().lerp(new T.Color(0xffffff), 0.45);
    const lo = base.clone().lerp(new T.Color(0x000000), 0.45);
    const t = MG.canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#' + lo.getHexString(); g.fillRect(0, 0, w, h);
      g.lineCap = 'butt';
      for (let i = -2; i < 8; i++) {
        g.strokeStyle = '#' + (i % 2 ? base : hi).getHexString();
        g.lineWidth = 7;
        g.beginPath(); g.moveTo(i * 16, h + 4); g.lineTo(i * 16 + 32, -4); g.stroke();
      }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };

  MG.ropeAlong = (pts, radius, tex, closed) => {
    const curve = new T.CatmullRomCurve3(pts, !!closed, 'centripetal');
    const len = curve.getLength();
    const geo = new T.TubeGeometry(curve, Math.max(36, Math.round(len * 3)), radius, 8, !!closed);
    const tx = tex.clone(); tx.needsUpdate = true;
    tx.repeat.set(Math.max(1, len / (radius * 12)), 2);
    const m = new T.MeshStandardMaterial({ map: tx, roughness: 0.5, metalness: 0.4 });
    const mesh = new T.Mesh(geo, m);
    mesh.castShadow = true;
    mesh.userData.tex = tx; mesh.userData.len = len; mesh.userData.unit = radius * 12;
    return mesh;
  };
  MG.ropeAdvance = (mesh, metres) => {
    if (!mesh || !mesh.userData.tex) return;
    const tx = mesh.userData.tex;
    tx.offset.x = (tx.offset.x - metres / mesh.userData.unit) % 1;
  };

  // Straight rope along 'x' or 'y' whose deflection can be shaped per frame
  MG.flexRope = (axis, from, to, step, radius, tex) => {
    const n = Math.round((to - from) / step) + 1, R = 8;
    const pos = new Float32Array(n * (R + 1) * 3), nor = new Float32Array(n * (R + 1) * 3), uv = new Float32Array(n * (R + 1) * 2);
    const idx = [];
    const unit = radius * 12;
    for (let i = 0; i < n; i++) {
      const s = from + (to - from) * i / (n - 1);
      for (let j = 0; j <= R; j++) {
        const a = j / R * Math.PI * 2, k = (i * (R + 1) + j);
        const cy = Math.cos(a), cl = Math.sin(a);
        if (axis === 'x') { pos[k * 3] = s; pos[k * 3 + 2] = cl * radius; nor[k * 3 + 2] = cl; }
        else { pos[k * 3 + 2] = s; pos[k * 3] = cl * radius; nor[k * 3] = cl; }
        pos[k * 3 + 1] = cy * radius; nor[k * 3 + 1] = cy;
        uv[k * 2] = s / unit; uv[k * 2 + 1] = j / R * 2;
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < R; j++) {
      const a = i * (R + 1) + j, b = a + R + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const tx = tex.clone(); tx.needsUpdate = true; tx.repeat.set(1, 1);
    const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tx, roughness: 0.5, metalness: 0.4, side: T.DoubleSide }));
    mesh.castShadow = true; mesh.frustumCulled = false;
    const baseY = new Float32Array(n * (R + 1));
    for (let k = 0; k < baseY.length; k++) baseY[k] = pos[k * 3 + 1];
    mesh.userData = {
      tex: tx, unit,
      shape(fn) {
        for (let i = 0; i < n; i++) {
          const s = from + (to - from) * i / (n - 1), y = fn(s);
          for (let j = 0; j <= R; j++) { const k = i * (R + 1) + j; pos[k * 3 + 1] = baseY[k] + y; }
        }
        geo.attributes.position.needsUpdate = true;
      }
    };
    return mesh;
  };

  /* ---------- bilingual 3D labels ---------- */
  MG.labels = [];
  MG.tLabel = (key) => {
    const dict = window.MG_I18N.LABELS[MG.lang] || window.MG_I18N.LABELS.en;
    return dict[key] || key;
  };
  MG.refreshLabels = () => {
    for (let i = 0; i < MG.labels.length; i++) {
      MG.labels[i].chip.textContent = MG.tLabel(MG.labels[i].key);
    }
  };
  MG.label = (sceneKey, set, key, parent, x, y, z, dx, dy) => {
    const a = new T.Object3D(); a.position.set(x, y, z); parent.add(a);
    const el = document.createElement('div');
    el.className = 'lab';
    dx = dx === undefined ? 34 : dx; dy = dy === undefined ? -30 : dy;
    el.innerHTML = '<svg width="2" height="2"><line x1="0" y1="0" x2="' + dx + '" y2="' + dy + '"/></svg><i></i><span></span>';
    const chip = el.querySelector('span');
    const line = el.querySelector('line');
    chip.textContent = MG.tLabel(key);
    chip.style.whiteSpace = 'normal';
    chip.style.width = 'max-content';
    document.getElementById('labels').appendChild(el);
    const L = { scene: sceneKey, set, key, a, el, chip, line, dx, dy, on: false };
    MG.labels.push(L);
    return L;
  };
})();
