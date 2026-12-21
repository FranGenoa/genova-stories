'use strict';

// The interior of S 518 inside the pressure hull, in the hull frame of form.js (metres, bow +x, y up,
// starboard +z). Rooms follow the order of Galata's numbered cutaway; what the Commons photos show
// (torpedo doors, bunks among the torpedoes, helm, ballast manifold, periscope, commander's cabin,
// diesels, switchboard) is modelled after them, the rest is a common-sense reconstruction.
(function (S, T) {
  const F = S.form, IN = F.inside;
  const A = F.axis, R = IN.radius, FL = A + IN.floor, EYE = FL + 1.6;
  const PI = Math.PI, HP = PI / 2;
  const hz = y => Math.sqrt(Math.max(0, R * R - (y - A) ** 2));
  // The pressure hull follows the outer hull where it tapers aft: everything is modelled on
  // the nominal radius R, then vertices near the shell are pulled in to Rx(x) at merge time.
  // The deck plane stays flat and the shaft/motor core (r < 1.4) is untouched.
  const Rx = x => Math.min(R, S.radius(x) - .25), CORE = 1.4;
  function squeeze(p) {
    const k = Rx(p.x);
    if (!(k < R - 1e-4)) return;
    const y = p.y - A, z = p.z, r = Math.hypot(y, z);
    if (r <= CORE) return;
    const f = IN.floor;
    const y2 = y > 0 ? y * k / R : y < f ? f + (y - f) * (k + f) / (R + f) : y;
    const w = Math.sqrt(Math.max(0, R * R - y * y)), w2 = Math.sqrt(Math.max(0, k * k - y2 * y2));
    const z2 = w > 1e-3 ? z * w2 / w : z * k / R;
    const t = Math.min(1, (r - CORE) / (R - CORE)), s = t * t * (3 - 2 * t);
    p.y = A + y + (y2 - y) * s;
    p.z = z + (z2 - z) * s;
  }
  const V = (x, y, z) => new T.Vector3(x, y, z);

  S.interior = function (pal) {
    const mix = pal.mix;
    const col = c => c.clone().convertSRGBToLinear();
    let seed = 518;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

    // ---------------------------------------------------------------- textures (palette colours only)
    const st = c => c.getStyle();
    const C = {
      paper: st(pal.paper), ink: st(pal.ink), cream: st(pal.cream), grey: st(pal.grey), green: st(pal.green),
      signal: st(pal.signal), gold: st(pal.gold), blue: st(pal.blue), steel: st(pal.steel), wood: st(pal.wood),
      dim: st(mix(pal.ink, pal.paper, .18)), mid: st(mix(pal.ink, pal.paper, .45)), mint: st(mix(pal.green, pal.paper, .38)),
      lamp: st(mix(pal.green, pal.paper, .2)), deep: st(mix(pal.ink, pal.green, .25)),
    };
    function canvas(w, h, draw, wrap) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c);
      t.encoding = T.sRGBEncoding;
      t.anisotropy = 4;
      if (wrap) t.wrapS = t.wrapT = T.RepeatWrapping;
      return t;
    }
    const circle = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 2 * PI); g.fill(); };
    function meter(g, x, y, s, round) {
      g.fillStyle = C.ink;
      g.fillRect(x - 1, y - 1, s + 2, s + 2);
      if (round) circle(g, x + s / 2, y + s / 2, s / 2, C.paper);
      else { g.fillStyle = C.paper; g.fillRect(x + 1, y + 1, s - 2, s - 2); }
      g.strokeStyle = C.ink;
      g.lineWidth = 1;
      g.beginPath();
      g.arc(x + s / 2, y + s * .78, s * .55, PI * 1.25, PI * 1.75);
      g.stroke();
      g.beginPath();
      g.moveTo(x + s / 2, y + s * .78);
      g.lineTo(x + s * (.3 + rnd() * .4), y + s * .3);
      g.stroke();
    }
    const tex = {
      tread: canvas(64, 64, (g) => {
        g.fillStyle = C.mid; g.fillRect(0, 0, 64, 64);
        g.strokeStyle = C.grey; g.lineWidth = 3;
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
          const x = i * 16 + 8, y = j * 16 + 8, d = (i + j) % 2 ? 1 : -1;
          g.beginPath(); g.moveTo(x - 4, y - 4 * d); g.lineTo(x + 4, y + 4 * d); g.stroke();
        }
        g.strokeStyle = C.dim; g.lineWidth = 1; g.strokeRect(0, 0, 64, 64);
      }, true),
      cork: canvas(128, 128, (g) => {
        g.fillStyle = C.cream; g.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 900; i++) {
          g.fillStyle = rnd() < .5 ? st(mix(pal.cream, pal.gold, .35)) : st(mix(pal.cream, pal.ink, .14));
          g.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
        }
      }, true),
      dial: canvas(128, 128, (g) => {
        g.fillStyle = C.paper; g.fillRect(0, 0, 128, 128);
        g.strokeStyle = C.ink; g.lineWidth = 2;
        for (let i = 0; i <= 20; i++) {
          const a = PI * .75 + i / 20 * PI * 1.5, r0 = i % 5 ? 48 : 40;
          g.beginPath(); g.moveTo(64 + Math.cos(a) * r0, 64 + Math.sin(a) * r0);
          g.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); g.stroke();
        }
        g.strokeStyle = C.signal; g.lineWidth = 5;
        g.beginPath(); g.arc(64, 64, 52, PI * 1.95, PI * 2.25); g.stroke();
        g.strokeStyle = C.ink; g.lineWidth = 3;
        g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(-1.1) * 46, 64 + Math.sin(-1.1) * 46); g.stroke();
        circle(g, 64, 64, 6, C.ink);
      }),
      scope: canvas(128, 128, (g) => {
        g.fillStyle = C.ink; g.fillRect(0, 0, 128, 128);
        circle(g, 64, 64, 62, C.deep);
        g.strokeStyle = C.lamp; g.lineWidth = 1.5;
        for (const r of [16, 32, 48]) { g.beginPath(); g.arc(64, 64, r, 0, 2 * PI); g.stroke(); }
        g.beginPath(); g.moveTo(4, 64); g.lineTo(124, 64); g.moveTo(64, 4); g.lineTo(64, 124); g.stroke();
        g.lineWidth = 3; g.beginPath(); g.moveTo(64, 64); g.lineTo(108, 30); g.stroke();
        for (let i = 0; i < 9; i++) circle(g, 20 + rnd() * 88, 20 + rnd() * 88, 2, C.lamp);
      }),
      switchboard: canvas(256, 512, (g) => {
        g.fillStyle = C.cream; g.fillRect(0, 0, 256, 512);
        g.strokeStyle = C.mid; g.lineWidth = 2;
        for (let x = 0; x <= 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) meter(g, 10 + c * 64, 20 + r * 58, 42, false);
        g.strokeStyle = C.blue; g.lineWidth = 3;
        g.beginPath(); g.moveTo(10, 268); g.lineTo(246, 268); g.moveTo(64, 268); g.lineTo(64, 300); g.moveTo(192, 268); g.lineTo(192, 300); g.stroke();
        for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
          const x = 18 + c * 30, y = 320 + r * 44;
          circle(g, x, y, 9, C.ink);
          g.fillStyle = C.mid; g.fillRect(x - 2, y - 9, 4, 9);
          circle(g, x, y + 18, 4, (r + c) % 3 ? C.lamp : C.signal);
        }
        g.fillStyle = C.ink;
        for (let c = 0; c < 6; c++) g.fillRect(22 + c * 38, 468, 14, 26);
      }),
      console: canvas(256, 256, (g) => {
        g.fillStyle = C.dim; g.fillRect(0, 0, 256, 256);
        g.strokeStyle = C.mid; g.lineWidth = 2;
        for (let y = 16; y < 256; y += 60) g.strokeRect(8, y, 240, 50);
        for (let i = 0; i < 70; i++) {
          const x = 14 + (i % 14) * 17, y = 24 + Math.floor(i / 14) * 48 + (i % 2) * 14;
          g.fillStyle = [C.lamp, C.gold, C.signal, C.mid, C.paper][Math.floor(rnd() * 5)];
          g.fillRect(x, y, 9, 7);
        }
      }),
      helm: canvas(256, 256, (g) => {
        g.fillStyle = C.ink; g.fillRect(0, 0, 256, 256);
        g.strokeStyle = C.mid; g.lineWidth = 2; g.strokeRect(6, 6, 244, 244);
        for (let i = 0; i < 5; i++) meter(g, 14 + i * 48, 196, 38, true);
        for (let i = 0; i < 12; i++) circle(g, 20 + i * 20, 176, 4, i % 4 ? C.lamp : C.gold);
        g.fillStyle = C.dim; g.fillRect(14, 14, 228, 150);
      }),
      rack: canvas(128, 256, (g) => {
        g.fillStyle = C.mint; g.fillRect(0, 0, 128, 256);
        g.strokeStyle = C.mid; g.lineWidth = 2;
        for (let y = 0; y <= 256; y += 42) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
        for (let m = 0; m < 6; m++) {
          const y = m * 42;
          for (let i = 0; i < 5; i++) circle(g, 14 + i * 22, y + 14, 4, C.ink);
          g.fillStyle = C.ink;
          for (let i = 0; i < 4; i++) g.fillRect(10, y + 24 + i * 4, 50, 1.5);
          meter(g, 80, y + 22, 16, false);
          circle(g, 108, y + 32, 3, m % 2 ? C.signal : C.lamp);
        }
      }),
      locker: canvas(128, 256, (g) => {
        g.fillStyle = C.wood; g.fillRect(0, 0, 128, 256);
        g.fillStyle = C.cream; g.fillRect(10, 10, 108, 112); g.fillRect(10, 134, 108, 112);
        g.fillStyle = C.mid;
        for (let i = 0; i < 6; i++) { g.fillRect(30, 24 + i * 6, 68, 2); g.fillRect(30, 148 + i * 6, 68, 2); }
        g.fillStyle = C.ink; g.fillRect(100, 100, 8, 18); g.fillRect(100, 224, 8, 18);
      }),
      exhibit: canvas(256, 256, (g) => {
        g.fillStyle = C.paper; g.fillRect(0, 0, 256, 256);
        g.fillStyle = C.blue; g.fillRect(0, 0, 256, 34);
        g.fillStyle = C.paper; g.fillRect(14, 14, 150, 6);
        g.fillStyle = C.mid; g.fillRect(14, 48, 120, 90); g.fillRect(146, 48, 96, 64); g.fillRect(146, 120, 96, 64);
        g.strokeStyle = C.ink; g.lineWidth = 3; g.strokeRect(14, 48, 120, 90);
        g.fillStyle = C.ink;
        for (let i = 0; i < 9; i++) g.fillRect(14, 150 + i * 11, 116 - (i % 3) * 18, 3);
        for (let i = 0; i < 5; i++) g.fillRect(146, 194 + i * 11, 90 - (i % 2) * 20, 3);
      }),
      plate: canvas(256, 48, (g) => {
        g.fillStyle = C.ink; g.fillRect(0, 0, 256, 48);
        g.fillStyle = C.paper; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('COMANDANTE', 128, 25);
      }),
      chart: canvas(256, 192, (g) => {
        g.fillStyle = C.paper; g.fillRect(0, 0, 256, 192);
        g.fillStyle = st(mix(pal.paper, pal.blue, .2)); g.fillRect(0, 60, 256, 132);
        g.fillStyle = st(mix(pal.paper, pal.gold, .3));
        g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, 40); g.bezierCurveTo(180, 90, 90, 40, 0, 80); g.fill();
        g.strokeStyle = C.mid; g.lineWidth = 1;
        for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 192); g.stroke(); }
        g.strokeStyle = C.signal; g.lineWidth = 2; g.beginPath(); g.moveTo(30, 170); g.lineTo(120, 120); g.lineTo(200, 130); g.stroke();
      }),
      grating: canvas(64, 64, (g) => {
        g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64);
        g.fillStyle = '#fff';
        for (let i = 0; i < 64; i += 16) { g.fillRect(i, 0, 4, 64); g.fillRect(0, i, 64, 3); }
      }, true),
    };
    tex.grating.encoding = T.LinearEncoding;

    // ---------------------------------------------------------------- materials
    const mats = {}, every = [];
    const black = new T.Color(0, 0, 0);
    function mk(name, color, o = {}) {
      const m = new T.MeshStandardMaterial({
        color: col(color), roughness: o.r ?? .72, metalness: o.m ?? .05, side: T.DoubleSide,
        map: o.map || null, transparent: !!o.transparent, opacity: o.opacity ?? 1,
        alphaMap: o.alphaMap || null, alphaTest: o.alphaTest || 0,
        emissive: o.emissive ? col(o.emissive) : black, emissiveMap: o.emissiveMap || null, emissiveIntensity: o.ei ?? 1,
      });
      m.name = name;
      m.userData.role = o.role || null;
      m.userData.worldUV = o.worldUV || 0;
      m.userData.ei = o.ei ?? 1;
      if (o.transparent) m.depthWrite = false;
      mats[name] = m;
      every.push(m);
      return m;
    }
    const tint = pal.paper;
    mk('cork', tint, { map: tex.cork, r: .9 });
    mk('paint', mix(pal.cream, pal.paper, .4));
    mk('frame', mix(pal.cream, pal.ink, .1));
    mk('white', mix(pal.paper, pal.cream, .25), { r: .5 });
    mk('grey', pal.grey, { r: .6, m: .2 });
    mk('dark', mix(pal.ink, pal.slate, .35), { r: .55, m: .2 });
    mk('steel', pal.steel, { r: .35, m: .65 });
    mk('chrome', mix(pal.steel, pal.paper, .4), { r: .2, m: .85 });
    mk('brass', pal.brass, { r: .35, m: .8 });
    mk('wood', pal.wood, { r: .6 });
    mk('red', pal.signal, { r: .5 });
    mk('mattress', mix(pal.signal, pal.ink, .18), { r: .9 });
    mk('blanket', mix(pal.blue, pal.ink, .4), { r: .95 });
    mk('curtain', mix(pal.cream, pal.paper, .3), { r: .95 });
    mk('navy', mix(pal.blue, pal.ink, .55), { r: .95 });
    mk('mint', mix(pal.green, pal.paper, .38), { r: .6 });
    mk('engine', mix(pal.slate, pal.paper, .42), { r: .5, m: .3 });
    mk('lagging', mix(pal.paper, pal.grey, .45), { r: .45, m: .6 });
    mk('lino', mix(pal.signal, pal.ink, .5), { r: .6 });
    mk('tread', tint, { map: tex.tread, r: .45, m: .5, worldUV: 1.6 });
    mk('grating', mix(pal.steel, pal.ink, .25), { alphaMap: tex.grating, alphaTest: .5, r: .4, m: .6, worldUV: 1.8 });
    mk('glass', mix(pal.paper, pal.blue, .3), { transparent: true, opacity: .22, r: .1 });
    mk('cable', mix(pal.ink, pal.slate, .2), { r: .8 });
    mk('pipe', mix(pal.paper, pal.grey, .5), { r: .5, m: .3 });
    mk('pipeG', mix(pal.green, pal.ink, .15), { r: .5, m: .2 });
    mk('pipeB', mix(pal.blue, pal.paper, .25), { r: .5, m: .2 });
    mk('pipeR', pal.signal, { r: .5, m: .2 });
    mk('pipeY', mix(pal.gold, pal.paper, .15), { r: .5, m: .2 });
    mk('torpedo', mix(pal.ink, pal.green, .22), { r: .4, m: .4 });
    mk('battery', mix(pal.ink, pal.slate, .5), { r: .7 });
    mk('copper', mix(pal.gold, pal.signal, .35), { r: .3, m: .9 });
    mk('dial', tint, { map: tex.dial, r: .3 });
    mk('switchboard', tint, { map: tex.switchboard });
    mk('console', tint, { map: tex.console, r: .4 });
    mk('helmface', tint, { map: tex.helm, r: .4 });
    mk('rack', tint, { map: tex.rack });
    mk('locker', tint, { map: tex.locker });
    mk('exhibit', tint, { map: tex.exhibit, r: .8 });
    mk('plate', tint, { map: tex.plate, r: .4 });
    mk('chart', tint, { map: tex.chart, r: .9 });
    const lampWhite = mix(pal.paper, pal.gold, .12);
    mk('tube', lampWhite, { emissive: lampWhite, role: 'tube', r: .3 });
    mk('night', mix(pal.signal, pal.ink, .3), { emissive: pal.signal, role: 'night', ei: 0, r: .3 });
    mk('screen', tint, { map: tex.scope, emissive: pal.paper, emissiveMap: tex.scope, role: 'screen', ei: .9, r: .2 });
    mk('led', mix(pal.green, pal.blue, .5), { emissive: mix(pal.green, pal.blue, .5), role: 'screen', ei: .8 });

    // ---------------------------------------------------------------- geometry accumulation
    const cache = {};
    const geo = (key, make) => cache[key] || (cache[key] = make());
    const BOX = () => geo('box', () => new T.BoxGeometry(1, 1, 1));
    const PLANE = () => geo('plane', () => new T.PlaneGeometry(1, 1));
    const CIRC = () => geo('circ', () => new T.CircleGeometry(1, 24));
    const SPH = (w = 12, h = 8) => geo(`s${w}${h}`, () => new T.SphereGeometry(1, w, h));
    const CYL = (seg, top = 1, bot = 1, open = false) => geo(`c${seg}_${top}_${bot}_${open}`, () => new T.CylinderGeometry(top, bot, 1, seg, 1, open));
    const TOR = (t, rs, ts, arc = 2 * PI) => geo(`t${t}_${rs}_${ts}_${arc.toFixed(3)}`, () => new T.TorusGeometry(1, t, rs, ts, arc));
    const M = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) =>
      new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz));

    const stack = [new T.Matrix4()], acc = {}, tmp = V(0, 0, 0);
    let cur = null;
    function bucketAt(x) {
      const r = S.room(x);
      if (r) return r.id;
      return x > 0 ? 'torpedo' : 'motor';
    }
    function emit(m, g, mx) {
      const w = stack[stack.length - 1].clone();
      if (mx) w.multiply(mx);
      if (!g.boundingBox) g.computeBoundingBox();
      g.boundingBox.getCenter(tmp).applyMatrix4(w);
      const key = cur || bucketAt(tmp.x);
      const b = acc[key] || (acc[key] = {});
      (b[m] || (b[m] = [])).push([g, w]);
    }
    function within(id, fn) { const was = cur; cur = id; fn(); cur = was; }
    function frame(x, y, z, ry, fn, rx = 0, rz = 0) {
      stack.push(stack[stack.length - 1].clone().multiply(M(x, y, z, 1, 1, 1, rx, ry, rz)));
      fn();
      stack.pop();
    }
    const place = (m, g, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => emit(m, g, M(x, y, z, sx, sy, sz, rx, ry, rz));
    const bx = (m, x0, x1, y0, y1, z0, z1) =>
      place(m, BOX(), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    const box = (m, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => place(m, BOX(), x, y, z, sx, sy, sz, rx, ry, rz);
    function cyl(m, r, len, axis, x, y, z, seg = 12, top = 1, bot = 1, open = false) {
      const g = CYL(seg, top, bot, open);
      if (axis === 'x') place(m, g, x, y, z, r, len, r, 0, 0, -HP);
      else if (axis === 'z') place(m, g, x, y, z, r, len, r, HP, 0, 0);
      else place(m, g, x, y, z, r, len, r);
    }
    const up = V(0, 1, 0);
    function rod(m, a, b, r, seg = 6) {
      const d = b.clone().sub(a), len = d.length();
      const q = new T.Quaternion().setFromUnitVectors(up, d.normalize());
      emit(m, CYL(seg), new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, V(r, len, r)));
    }
    const sph = (m, r, x, y, z, sx = 1, sy = 1, sz = 1, w = 10, h = 7) => place(m, SPH(w, h), x, y, z, r * sx, r * sy, r * sz);
    function ring(m, r, t, axis, x, y, z, rs = 6, ts = 24) {
      const g = TOR(+(t / r).toFixed(3), rs, ts);
      if (axis === 'x') place(m, g, x, y, z, r, r, r, 0, HP, 0);
      else if (axis === 'y') place(m, g, x, y, z, r, r, r, HP, 0, 0);
      else place(m, g, x, y, z, r, r, r);
    }
    // Flat things facing local +z in the current frame.
    const face = (m, w, h, x, y, z) => place(m, PLANE(), x, y, z, w, h, 1);
    function gauge(r, x, y, z, bezel = 'brass') {
      cyl(bezel, r * 1.15, .03, 'z', x, y, z + .015, 16);
      place('dial', CIRC(), x, y, z + .031, r, r, 1);
    }
    function wheel(m, r, x, y, z) {
      ring(m, r, r * .14, 'z', x, y, z, 6, 18);
      box(m, x, y, z, r * 2, r * .14, r * .14);
      box(m, x, y, z, r * .14, r * 2, r * .14);
      cyl('steel', r * .25, .06, 'z', x, y, z - .02, 8);
    }
    // At a point on the hull: angle phi from the top (+ to starboard), inset d; local +z points inboard.
    function onHull(x, phi, d, fn) {
      frame(x, A + (R - d) * Math.cos(phi), (R - d) * Math.sin(phi), 0, fn, Math.atan2(Math.cos(phi), -Math.sin(phi)));
    }
    // A box from an inboard face to just inside the hull, on side s.
    function hullBox(m, x0, x1, y0, y1, zin, s, front) {
      const zo = Math.min(hz(y0), hz(y1)) - .07, zi = Math.abs(zin);
      if (s > 0) bx(m, x0, x1, y0, y1, zi, zo); else bx(m, x0, x1, y0, y1, -zo, -zi);
      if (front) place(front, PLANE(), (x0 + x1) / 2, (y0 + y1) / 2, s > 0 ? zi - .004 : -zi + .004, x1 - x0, y1 - y0, 1, 0, s > 0 ? PI : 0, 0);
    }
    // A panel lining the hull between two heights on side s, as slanted strips.
    function liner(m, x0, x1, y0, y1, s, n = 3, d = .06) {
      for (let i = 0; i < n; i++) {
        const ya = y0 + (y1 - y0) * i / n, yb = y0 + (y1 - y0) * (i + 1) / n;
        const za = hz(ya) - d, zb = hz(yb) - d, dy = yb - ya, dz = zb - za, len = Math.hypot(dy, dz);
        box(m, (x0 + x1) / 2, (ya + yb) / 2, s * (za + zb) / 2, x1 - x0, len + .01, .025, 0, Math.atan2(s * dz, dy));
      }
    }

    // Keep-out volumes for overhead runs: stairs, trunk, periscopes, big panels.
    const stairs = F.stairs.map(s => {
      const topY = A + Math.sqrt(F.radius ** 2 - s.z ** 2);
      return { id: s.id, top: s.top, bottom: s.bottom, z: s.z, topY, y: x => FL + (x - s.bottom) / (s.top - s.bottom) * (topY - FL) };
    });
    const outs = [];
    const keepOut = (x0, x1, y0, y1, z0, z1) => outs.push([x0, x1, y0, y1, z0, z1]);
    function blocked(x, y, z, pad = .06) {
      for (const s of stairs) {
        const lo = Math.min(s.top, s.bottom) - .4, hi = Math.max(s.top, s.bottom) + .1;
        if (x < lo || x > hi || Math.abs(z - s.z) > .5 + pad) continue;
        const t = Math.max(Math.min(s.top, s.bottom), Math.min(Math.max(s.top, s.bottom), x));
        const sy = s.y(t);
        if (y > sy - .35 - pad && y < sy + 2.15 + pad) return true;
      }
      for (const o of outs) if (x > o[0] - pad && x < o[1] + pad && y > o[2] - pad && y < o[3] + pad && z > o[4] - pad && z < o[5] + pad) return true;
      return false;
    }
    function free(x0, x1, y, z, pad) {
      const res = [];
      let a = null;
      const step = .05;
      for (let x = x0; x <= x1 + 1e-6; x += step) {
        const ok = !blocked(x, y, z, pad);
        if (ok && a === null) a = x;
        if ((!ok || x + step > x1 + 1e-6) && a !== null) {
          const b = ok ? x1 : x - step;
          if (b - a > .12) res.push([a, b]);
          a = null;
        }
      }
      return res;
    }

    const shellHoles = [
      (x, y, z) => y > A + 1 && x > -14.95 && x < -13.3 && z > .1 && z < 1.0,
      (x, y, z) => y > A + 1 && x > 16.7 && x < 18.1 && z > -1.0 && z < -.1,
      (x, y, z) => y > A + 1 && (x - 9.5) ** 2 + (z - .55) ** 2 < .44 ** 2,
    ];
    const frameGaps = [
      { x0: -14.95, x1: -13.3, z0: .1, z1: 1.0 },
      { x0: 16.7, x1: 18.1, z0: -1.0, z1: -.1 },
      { x0: 9.06, x1: 9.94, z0: .11, z1: .99 },
    ];
    const partitions = [20.0, 10.4, 2.4, -4.2, -11.4];
    const walls = [27.5, 15.05, -14.0, -19.6];

    // ---------------------------------------------------------------- shell, frames, bulkheads, decks
    function shell(id, x0, x1) {
      const nx = Math.max(1, Math.round((x1 - x0) / .3)), na = 96;
      const pos = [], nor = [], uv = [];
      const pt = (i, j) => {
        const x = x0 + (x1 - x0) * i / nx, a = j / na * 2 * PI;
        return [x, A + R * Math.sin(a), -R * Math.cos(a), a];
      };
      for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) {
        const xc = x0 + (x1 - x0) * (i + .5) / nx, ac = (j + .5) / na * 2 * PI;
        if (shellHoles.some(h => h(xc, A + R * Math.sin(ac), -R * Math.cos(ac)))) continue;
        const a = pt(i, j), b = pt(i + 1, j), c = pt(i, j + 1), d = pt(i + 1, j + 1);
        for (const p of [a, b, c, b, d, c]) {
          pos.push(p[0], p[1], p[2]);
          nor.push(0, -Math.sin(p[3]), Math.cos(p[3]));
          uv.push(p[0] / 1.1, p[3] * R / 1.1);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      within(id, () => emit('cork', g));
    }
    function frames() {
      const r = 3.07;
      for (let x = IN.back + .3; x < IN.front - .1; x += .6) {
        if ([...walls, ...partitions].some(w => Math.abs(w - x) < .12)) continue;
        const gap = frameGaps.find(g => x > g.x0 && x < g.x1);
        if (gap) {
          const a0 = Math.acos(-gap.z0 / r), a1 = Math.acos(-gap.z1 / r);
          const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
          place('frame', TOR(.026, 4, 48, +(2 * PI - (hi - lo)).toFixed(3)), x, A, 0, r, r, r * .45, 0, HP, hi);
        } else place('frame', TOR(.026, 4, 48), x, A, 0, r, r, r * .45, 0, HP, 0);
      }
    }
    function plate(x, outline, holes, d, m) {
      const shape = new T.Shape(outline.map(p => new T.Vector2(p[0], p[1])));
      for (const h of holes) shape.holes.push(new T.Path(h.map(p => new T.Vector2(p[0], p[1]))));
      const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 6 });
      place(m, g, x + d / 2, 0, 0, 1, 1, 1, 0, -HP, 0);
    }
    const disc = (cz, cy, r, n = 40) => Array.from({ length: n }, (_, i) => [cz + r * Math.cos(-i / n * 2 * PI), cy + r * Math.sin(-i / n * 2 * PI)]);
    function bulkheads() {
      const full = (clamp) => Array.from({ length: 120 }, (_, i) => {
        const t = i / 120 * 2 * PI;
        let z = R * Math.cos(t), y = A + R * Math.sin(t);
        if (clamp) y = clamp(z, y);
        return [z, y];
      });
      within('torpedo', () => plate(27.5 + .05, full(), [], .1, 'paint'));
      within('motor', () => plate(-19.65, full(), [], .1, 'paint'));
      // Watertight hatch between the two sections: a round door with a coaming, dogs and the leaf open.
      within('hatch', () => {
        const hy = FL + .85;
        plate(15.05, full(), [disc(0, hy, .45)], .14, 'paint');
        for (const sx of [-1, 1]) {
          ring('steel', .47, .05, 'x', 15.05 + sx * .08, hy, 0, 6, 32);
          for (let i = 0; i < 8; i++) {
            const a = i / 8 * 2 * PI;
            box('steel', 15.05 + sx * .11, hy + Math.sin(a) * .56, Math.cos(a) * .56, .05, .1, .05, 0, a);
          }
          bx('tread', 15.05 + sx * .14, 15.05 + sx * .45, FL + .2, FL + .24, -.3, .3);
          bx('steel', 15.05 + sx * .14, 15.05 + sx * .45, FL, FL + .2, -.3, -.27);
          bx('steel', 15.05 + sx * .14, 15.05 + sx * .45, FL, FL + .2, .27, .3);
        }
        // Leaf swung open flat against the forward face, beside the opening.
        frame(15.17, hy, -1.08, HP, () => {
          cyl('paint', .5, .08, 'z', 0, 0, 0, 32);
          ring('steel', .5, .03, 'z', 0, 0, .04, 6, 32);
          wheel('red', .16, 0, 0, .1);
          for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; box('steel', Math.cos(a) * .4, Math.sin(a) * .4, .06, .08, .05, .04, 0, 0, a); }
        });
        cyl('steel', .05, .2, 'z', 15.2, hy, -.56, 8);
      });
      // Motor-room bulkhead: a rounded door and a notch where the aft stair climbs over it.
      within('motor', () => {
        const s = stairs.find(t => t.id === 'aft'), cy = s.y(-14.0) - .4;
        const clamp = (z, y) => (Math.abs(z - s.z) < .52 && y > cy ? cy : y);
        const door = [], z0 = -.5, z1 = .4, y0 = FL + .25, y1 = FL + 1.85, r = .2;
        const corner = (cz, cy2, a0) => { for (let i = 0; i <= 4; i++) { const a = a0 + i / 4 * HP; door.push([cz + r * Math.cos(a), cy2 + r * Math.sin(a)]); } };
        corner(z1 - r, y1 - r, 0); corner(z0 + r, y1 - r, HP); corner(z0 + r, y0 + r, PI); corner(z1 - r, y0 + r, 1.5 * PI);
        plate(-13.95, full(clamp), [door], .1, 'paint');
        bx('steel', -14.08, -13.88, y0 - .05, y0, z0, z1);
        for (const z of [z0 - .04, z1 + .04]) bx('steel', -14.07, -13.89, y0, y1, z - .03, z + .03);
        bx('steel', -14.07, -13.89, y1, y1 + .06, z0 - .07, z1 + .07);
      });
      // Light partitions with walk-through doorways; two of them only a header over the corridor.
      for (const x of partitions) {
        const header = x === -4.2 || x === -11.4;
        const out = [];
        if (header) {
          const yh = FL + 2.05, t0 = Math.asin((yh - A) / R);
          for (let i = 0; i <= 40; i++) { const t = t0 + (PI - 2 * t0) * i / 40; out.push([R * Math.cos(t), A + R * Math.sin(t)]); }
        } else {
          const t0 = Math.asin((FL - A) / R);
          out.push([.42, FL]);
          for (let i = 0; i <= 60; i++) { const t = t0 + (PI - 2 * t0) * i / 60; out.push([R * Math.cos(t), A + R * Math.sin(t)]); }
          out.push([-.42, FL], [-.42, FL + 1.95], [.42, FL + 1.95]);
        }
        within(bucketAt(x + .01), () => {
          plate(x, out, [], .05, 'paint');
          if (!header) {
            for (const z of [-.44, .44]) bx('steel', x - .05, x + .05, FL, FL + 1.97, z - .025, z + .025);
            bx('steel', x - .05, x + .05, FL + 1.95, FL + 2.0, -.47, .47);
          } else bx('steel', x - .04, x + .04, FL + 2.02, FL + 2.08, -2.2, 2.2);
        });
      }
    }
    function deck(x0, x1, m, cut) {
      const w = 2.96;
      if (!cut) { bx(m, x0, x1, FL - .04, FL, -w, w); return; }
      const [c0, c1, cz] = cut;
      if (c0 > x0) bx(m, x0, c0, FL - .04, FL, -w, w);
      if (c1 < x1) bx(m, c1, x1, FL - .04, FL, -w, w);
      bx(m, c0, c1, FL - .04, FL, -w, -cz);
      bx(m, c0, c1, FL - .04, FL, cz, w);
    }
    function decks() {
      const tread = ['torpedo', 'control', 'diesels', 'school'];
      for (const r of F.rooms) {
        if (r.id === 'torpedo') { deck(20.0, 25.6, 'tread'); bx('tread', 25.6, 27.45, FL - .04, FL, -2.96, -1.35); bx('tread', 25.6, 27.45, FL - .04, FL, 1.35, 2.96); continue; }
        if (r.id === 'motor') {
          deck(-15.1, -14.0, 'tread'); deck(-19.6, -18.1, 'tread');
          bx('tread', -18.1, -15.1, FL - .04, FL, -2.96, -1.12); bx('tread', -18.1, -15.1, FL - .04, FL, 1.12, 2.96);
          continue;
        }
        if (r.id === 'ncos') { deck(r.to, r.from, 'lino', [.7, 1.9, .4]); continue; }
        deck(r.to, r.from, tread.includes(r.id) ? 'tread' : 'lino');
      }
      // Museum floor lights along the walkway edges.
      for (const r of F.rooms) {
        if (r.id === 'motor' || r.id === 'hatch') continue;
        for (const z of [-.4, .4]) for (const [a, b] of free(r.to + .1, r.from - .1, FL + .3, z, .02)) bx('led', a, b, FL, FL + .012, z - .012, z + .012);
      }
    }
    // Below the deck: beams, tank tops and the battery well.
    function underDeck() {
      for (let x = IN.back + .3; x < IN.front - .1; x += .6) {
        if ([...walls, ...partitions].some(w => Math.abs(w - x) < .12)) continue;
        if (x > -18.2 && x < -15.0) continue;
        bx('frame', x - .04, x + .04, FL - .22, FL - .04, -2.88, 2.88);
      }
      const tanks = [[16.9, 25.5], [2.5, 10.5], [-11.3, -4.3], [-13.9, -11.5]];
      for (const [a, b] of tanks) {
        bx('grey', a, b, FL - 1.25, FL - .24, -2.05, 2.05);
        for (let x = a + .4; x < b; x += 1.6) cyl('steel', .18, .04, 'y', x, FL - .22, 1.2, 16);
      }
      bx('grey', 25.6, 27.45, FL - 1.1, FL - 1.05, -1.35, 1.35);
      for (const s of [-1, 1]) bx('paint', 25.6, 27.45, FL - 1.05, FL - .04, s * 1.35, s * 1.4);
      bx('paint', 25.55, 25.6, FL - 1.05, FL - .04, -1.35, 1.35);
    }
    function batteries() {
      let n = 0;
      within('batteries', () => {
        for (const g of F.batteries) {
          const lo = g.to + .25, hi = g.from - .25;
          let rows = [];
          for (let s = .4; s > .2; s -= .005) {
            rows = [];
            for (let x = hi; x >= lo; x -= s) if (!walls.some(w => Math.abs(w - x) < .25)) rows.push(x);
            if (rows.length * 9 >= 148) break;
          }
          const cw = Math.min(.3, Math.abs(rows[0] - rows[1]) - .05);
          bx('battery', g.to + .05, g.from - .05, -2.72, -2.66, -1.95, 1.95);
          for (const s of [-1, 1]) bx('battery', g.to + .05, g.from - .05, -2.66, FL - .1, s * 1.92, s * 1.96);
          let left = 148;
          rows.forEach((x, i) => {
            for (let k = 0; k < 9 && left > 0; k++, left--, n++) {
              const z = -1.68 + k * .42;
              bx('battery', x - cw / 2, x + cw / 2, -2.64, -1.66, z - .18, z + .18);
              bx('grey', x - cw / 2 + .01, x + cw / 2 - .01, -1.66, -1.63, z - .17, z + .17);
              for (const dz of [-.09, .09]) cyl('brass', .025, .06, 'y', x, -1.6, z + dz, 8);
              if (k < 8) box('copper', x, -1.58, z + .21, .05, .015, .3);
            }
            if (i % 3 === 0) bx('copper', x - .02, x + .02, -1.58, -1.56, -1.7, 1.7);
          });
          for (const z of [-1.9, 1.9]) bx('steel', g.to + .1, g.from - .1, FL - .2, FL - .14, z - .1, z + .1);
          for (const z of [-1.9, 1.9]) for (let i = 0; i < 4; i++) cyl('cable', .02, g.from - g.to - .3, 'x', (g.from + g.to) / 2, FL - .12, z - .06 + i * .04, 6);
        }
      });
      return n;
    }

    // ---------------------------------------------------------------- reusable furniture
    function bunks(x0, x1, zi, zo, tiers, o = {}) {
      const s = Math.sign(zo), za = Math.min(zi, zo), zb = Math.max(zi, zo);
      const top = tiers[tiers.length - 1] + .5;
      for (const x of [x0 + .025, x1 - .025]) for (const z of [zi, zo]) bx('steel', x - .02, x + .02, FL, FL + top, z - .02, z + .02);
      tiers.forEach((h, i) => {
        const y = FL + h;
        for (const z of [zi, zo]) bx('steel', x0, x1, y - .04, y + .02, z - .02, z + .02);
        for (const x of [x0 + .02, x1 - .02]) bx('steel', x - .02, x + .02, y - .04, y + .02, za, zb);
        bx('grey', x0 + .03, x1 - .03, y - .01, y + .01, za + .02, zb - .02);
        bx('mattress', x0 + .04, x1 - .04, y + .01, y + .12, za + .03, zb - .03);
        const bl = o.blanket === false ? 0 : .55 + rnd() * .2;
        if (bl) bx('blanket', x0 + .05, x0 + .05 + (x1 - x0 - .1) * bl, y + .12, y + .145, za + .01, zb - .01);
        bx('white', x1 - .4, x1 - .07, y + .12, y + .19, za + .08, zb - .08);
        bx('steel', x0, x1, y + .17, y + .2, zi - .015, zi + .015);
        if (o.curtain !== false) {
          const yt = Math.min(y + .66, FL + (tiers[i + 1] ?? top + .2) - .05);
          rod('steel', V(x0, yt, zi), V(x1, yt, zi), .008, 4);
          const w = (x1 - x0) * (.25 + rnd() * .3), from = rnd() < .5 ? x0 : x1 - w;
          for (let k = 0; k < 4; k++) bx('curtain', from + k * w / 4, from + (k + 1) * w / 4, y + .2, yt - .01, zi - s * (.01 + (k % 2) * .03), zi - s * (.025 + (k % 2) * .03));
        }
      });
    }
    function lockers(x0, x1, y0, y1, z0, z1, s) {
      bx('wood', x0, x1, y0, y1, z0, z1);
      const zf = s > 0 ? Math.min(z0, z1) : Math.max(z0, z1);
      const n = Math.max(1, Math.round((x1 - x0) / .45));
      for (let i = 0; i < n; i++) {
        const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n;
        place('locker', PLANE(), (a + b) / 2, (y0 + y1) / 2, zf - s * .004, b - a - .02, y1 - y0 - .02, 1, 0, s > 0 ? PI : 0, 0);
      }
    }
    // A pedestal seat facing local +z.
    function seat(x, z, ry, m = 'navy') {
      frame(x, FL, z, ry, () => {
        cyl('steel', .17, .03, 'y', 0, .015, 0, 16);
        cyl('steel', .035, .45, 'y', 0, .24, 0, 8);
        box(m, 0, .5, 0, .42, .08, .4);
        box(m, 0, .78, -.19, .4, .42, .06);
        box('steel', 0, .55, -.19, .04, .12, .03);
      });
    }
    function extinguisher(x, z) {
      cyl('red', .085, .55, 'y', x, FL + .33, z, 12);
      sph('red', .085, x, FL + .6, z, 1, .6, 1);
      cyl('dark', .025, .08, 'y', x, FL + .68, z, 6);
      box('dark', x + .06, FL + .7, z, .14, .02, .03);
      rod('cable', V(x + .03, FL + .68, z), V(x + .1, FL + .3, z + Math.sign(z) * -.08), .012);
      bx('steel', x - .1, x + .1, FL + .02, FL + .05, z - .1, z + .1);
    }
    function fitting(x, y, z) {
      bx('paint', x - .62, x + .62, y, y + .07, z - .1, z + .1);
      for (const dz of [-.045, .045]) cyl('tube', .022, 1.15, 'x', x, y - .022, z + dz, 8);
      for (const dx of [-.55, .55]) bx('steel', x + dx - .02, x + dx + .02, y - .045, y, z - .08, z + .08);
      sph('night', .045, x + .75, y + .01, z, 1, .8, 1);
      cyl('steel', .05, .03, 'y', x + .75, y + .05, z, 10);
    }
    function panelBox(x, y, z, ry, w, h, d, body, front) {
      frame(x, y, z, ry, () => { box(body, 0, 0, 0, w, h, d); face(front, w * .94, h * .94, 0, 0, d / 2 + .003); });
    }
    function scope(r, x, y, z) {
      cyl('dark', r * 1.2, .04, 'z', x, y, z + .02, 24);
      place('screen', CIRC(), x, y, z + .042, r, r, 1);
      ring('dark', r * 1.1, .015, 'z', x, y, z + .045, 4, 24);
    }
    function torpedo(x0, x1, y, z) {
      const r = .267;
      cyl('torpedo', r, x1 - x0 - 1.0, 'x', (x0 + .55 + x1 - .45) / 2, y, z, 18);
      sph('torpedo', 1, x1 - .45, y, z, .45, r, r, 14, 8);
      cyl('torpedo', r, .45, 'x', x0 + .325, y, z, 18, 1, .45);
      for (const px of [x0 + .14, x0 + .04]) {
        cyl('brass', .05, .06, 'x', px, y, z, 8);
        for (let k = 0; k < 2; k++) box('brass', px, y, z, .025, .38, .06, 0, (px === x0 + .14 ? 0 : PI / 4) + k * HP);
      }
      box('dark', x0 + .3, y, z, .3, .5, .012);
      box('dark', x0 + .3, y, z, .3, .012, .5);
      ring('steel', r + .005, .008, 'x', x0 + 2.2, y, z, 4, 24);
      box('steel', x0 + 2.6, y + r, z, .1, .04, .04);
    }
    function stair(s) {
      const dx = s.top - s.bottom, dy = s.topY - FL, L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      for (const e of [-.47, .47]) {
        box('grey', s.bottom + dx / 2, FL + dy / 2 - .1, s.z + e, L, .24, .03, 0, 0, ang);
        const hx = .9 * dx / dy;
        rod('chrome', V(s.bottom, FL + .95, s.z + e * 1.04), V(s.top + hx * 0, s.topY + .95, s.z + e * 1.04), .022, 8);
        rod('chrome', V(s.bottom, FL + .5, s.z + e * 1.04), V(s.top, s.topY + .5, s.z + e * 1.04), .014, 6);
        for (let t = 0; t <= 1.001; t += .25) {
          const x = s.bottom + dx * t, y = FL + dy * t;
          rod('chrome', V(x, y, s.z + e * 1.04), V(x, y + .95, s.z + e * 1.04), .018, 6);
        }
      }
      const n = Math.round(dy / .21);
      for (let i = 1; i < n; i++) {
        const y = FL + dy * i / n, x = s.bottom + dx * i / n;
        bx('tread', x - .1, x + .1, y - .03, y, s.z - .45, s.z + .45);
        bx('steel', x - .1, x + .1, y - .06, y - .03, s.z - .45, s.z - .44);
      }
    }
    function genset(x0, s) {
      const z = s * 1.05, e1 = x0 + 2.2, g0 = e1 + .05, g1 = g0 + .85;
      bx('steel', x0 - .1, g1 + .05, FL, FL + .14, z - .55, z + .55);
      bx('engine', x0, e1, FL + .14, FL + .72, z - .45, z + .45);
      for (let i = 0; i < 4; i++) bx('engine', x0 + .1 + i * .52, x0 + .42 + i * .52, FL + .3, FL + .62, z - .48, z + .48);
      for (const b of [-1, 1]) {
        frame((x0 + e1) / 2, FL + .95, z + b * .24, 0, () => {
          box('engine', 0, 0, 0, 2.15, .48, .34);
          for (let i = 0; i < 8; i++) {
            const hx = -1 + .06 + i * .265;
            box('grey', hx, .3, b * .02, .2, .14, .3);
            box('engine', hx, .39, b * .02, .17, .05, .26);
            cyl('steel', .02, .12, 'y', hx, .2, b * .19, 6);
          }
        }, b * .5);
      }
      // Lagged exhaust manifold in the V, rising to the silencer overhead.
      cyl('lagging', .1, 2.1, 'x', (x0 + e1) / 2, FL + 1.32, z, 12);
      cyl('engine', .22, .45, 'z', x0 - .05, FL + 1.15, z, 16);
      cyl('lagging', .12, .55, 'z', x0 - .05, FL + 1.15, z - s * .4, 12);
      rod('lagging', V(x0 + .1, FL + 1.35, z), V(x0 + .1, FL + 2.05, z + s * .05), .1, 12);
      cyl('engine', .42, g1 - g0, 'x', (g0 + g1) / 2, FL + .66, z, 24);
      cyl('grey', .44, .08, 'x', g0 + .04, FL + .66, z, 24);
      cyl('grey', .44, .08, 'x', g1 - .04, FL + .66, z, 24);
      box('grey', g1 - .3, FL + 1.18, z, .3, .2, .35);
      cyl('steel', .09, .1, 'x', g0 - .02, FL + .66, z, 12);
      for (const b of [-1, 1]) {
        for (let i = 0; i < 3; i++) rod('cable', V(x0 + .2 + i * .6, FL + .6, z + b * .5), V(x0 + .35 + i * .6, FL + .9, z + b * .52), .012);
        rod('pipeY', V(x0, FL + .45, z + b * .47), V(e1, FL + .45, z + b * .47), .02);
      }
      // Gauge board on the walkway side.
      const gz = z - s * .56;
      bx('steel', g0 - .03, g0 + .03, FL, FL + 1.55, gz - .03, gz + .03);
      frame(g0 + .2, FL + 1.4, gz, s > 0 ? PI : 0, () => {
        box('dark', 0, 0, 0, .55, .32, .04);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) gauge(.05, -.17 + i * .17, -.07 + j * .14, .02, 'steel');
      });
    }
    // A console bank along a side: cabinet, desk, sloped panel, upper cabinet with texture.
    function consoleBank(x0, x1, s, zf, front, body, upper = 1.95) {
      const zo = s * (hz(FL + upper) - .1);
      const zfs = s * zf;
      bx(body, x0, x1, FL, FL + .72, zfs, zo);
      bx('dark', x0, x1, FL + .72, FL + .76, zfs - s * .22, zo);
      const tilt = .38, ph = .45;
      frame((x0 + x1) / 2, FL + .76 + ph / 2 * Math.cos(tilt), zfs - s * .2 + s * ph / 2 * Math.sin(tilt) + s * .02, s > 0 ? PI : 0, () => {
        box(body, 0, 0, -.03, x1 - x0, ph, .06);
        face('console', x1 - x0 - .04, ph - .04, 0, 0, .002);
      }, s * tilt);
      bx(body, x0, x1, FL + 1.18, FL + upper, zfs + s * .12, zo);
      place(front, PLANE(), (x0 + x1) / 2, FL + (1.18 + upper) / 2, zfs + s * .12 - s * .004, x1 - x0 - .04, upper - 1.22, 1, 0, s > 0 ? PI : 0, 0);
      bx('dark', x0, x1, FL + upper, FL + upper + .04, zfs + s * .1, zo);
    }

    // ---------------------------------------------------------------- rooms
    function torpedoRoom() {
      const rows = [1.85, .95, -.5];
      rows.forEach((h, ri) => [-1, 1].forEach(s => {
        const open = ri === 1 && s < 0;
        frame(27.5, FL + h, s * .68, -HP, () => {
          cyl('white', .46, .05, 'z', 0, 0, .025, 28);
          cyl('white', .41, .2, 'z', 0, 0, .14, 28);
          for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; cyl('steel', .022, .03, 'z', Math.cos(a) * .435, Math.sin(a) * .435, .065, 6); }
          ring('brass', .37, .045, 'z', 0, 0, .26, 6, 32);
          for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .3; box('brass', Math.cos(a) * .4, Math.sin(a) * .4, .27, .06, .04, .05, 0, 0, a); }
          box('brass', s * -.42, .3, .2, .05, .12, .08);
          box('brass', s * -.42, -.3, .2, .05, .12, .08);
          const leaf = () => {
            cyl('white', .35, .1, 'z', 0, 0, 0, 28);
            ring('white', .35, .025, 'z', 0, 0, .05, 6, 28);
            for (const hx of [-.11, .11]) box('dark', hx, 0, .07, .05, .3, .05);
            cyl('brass', .04, .04, 'z', 0, .2, .06, 10);
          };
          if (open) {
            place('dark', CIRC(), 0, 0, .25, .3, .3, 1);
            cyl('steel', .3, .2, 'z', 0, 0, .15, 24, 1, 1, true);
            frame(s * .42, 0, .3, s * 1.9, () => frame(-s * .42, 0, 0, 0, leaf));
          } else frame(0, 0, .31, 0, leaf);
          gauge(.05, 0, .48, .07, 'steel');
        });
      }));
      // Pipes and handwheels between the two columns, red handwheels and levers.
      for (const z of [-.12, .12]) cyl('pipe', .045, 3.4, 'y', 27.4, FL + .7, z, 10);
      for (const h of [1.4, .5, 2.25]) frame(27.22, FL + h, 0, -HP, () => { wheel('red', .12, 0, 0, .05); cyl('steel', .03, .12, 'z', 0, 0, -.04, 6); });
      for (const s of [-1, 1]) {
        cyl('pipeG', .035, 3.0, 'y', 27.36, FL + .9, s * 1.2, 8);
        cyl('pipe', .05, 2.6, 'y', 27.38, FL + .6, s * 1.32, 8);
      }
      // A small white step in front of the tubes.
      bx('white', 26.2, 26.6, FL, FL + .22, -.3, .3);
      bx('white', 26.4, 26.6, FL + .22, FL + .44, -.3, .3);
      // Grating over the pit with the bottom row of tubes.
      bx('grating', 25.6, 27.45, FL - .03, FL, -1.35, 1.35);
      for (let x = 25.8; x < 27.4; x += .4) bx('steel', x - .02, x + .02, FL - .1, FL - .03, -1.35, 1.35);
      // Firing panels with levers, air flasks.
      for (const s of [-1, 1]) {
        bx('paint', 26.75, 27.45, FL + .9, FL + 1.9, s * 1.45, s * 1.95);
        place('console', PLANE(), 26.745, FL + 1.4, s * 1.7, .48, .9, 1, 0, -HP, 0);
        for (let i = 0; i < 4; i++) {
          const z = s * (1.52 + i * .12);
          rod('steel', V(26.74, FL + 1.05, z), V(26.5, FL + 1.25, z), .015);
          sph('red', .03, 26.5, FL + 1.26, z);
        }
        cyl('steel', .16, 2.2, 'y', 27.15, FL + 1.2, s * 2.32, 16);
        sph('steel', .16, 27.15, FL + 2.3, s * 2.32);
        wheel('red', .07, 27.15, FL + 2.45, s * 2.32);
      }
      // Reload racks along both sides with torpedoes; bunks over them as in the photos.
      for (const s of [-1, 1]) {
        for (const xc of [20.9, 22.2, 23.5, 24.8, 26.05]) {
          bx('white', xc - .05, xc + .05, FL, FL + .28, s * .55, s * 1.88);
          for (const z of [.55, 1.88]) bx('white', xc - .05, xc + .05, FL, FL + .62, s * z - .03, s * z + .03);
          for (const z of [.85, 1.5]) for (const dz of [-.17, .17]) bx('wood', xc - .09, xc + .09, FL + .28, FL + .33, s * z + dz - .04, s * z + dz + .04);
          bx('white', xc - .04, xc + .04, FL + .95, FL + 1.02, s * 1.3, s * (hz(FL + 1) - .05));
          box('wood', xc, FL + 1.04, s * 1.65, .14, .04, .4);
        }
        for (const z of [.85, 1.5]) torpedo(20.2, 26.4, FL + .6, s * z);
        torpedo(20.4, 26.5, FL + 1.32, s * 1.65);
        bx('wood', 20.3, 26.4, FL + .28, FL + .31, s * 1.2, s * 1.22);
        if (s < 0) {
          bx('paint', 20.45, 26.0, FL, FL + .93, -.52, -.5);
          for (let x = 20.45; x < 26; x += 1.11) bx('steel', x, x + .02, FL, FL + .93, -.53, -.5);
          bunks(20.5, 22.45, -.5, -1.17, [1.0, 1.72]);
          bunks(23.3, 25.25, -.5, -1.17, [1.0, 1.72]);
        } else {
          bunks(21.0, 22.95, .5, 1.17, [1.75]);
          bunks(23.6, 25.55, .5, 1.17, [1.75]);
        }
      }
      // Loading rails overhead with a chain hoist.
      for (const z of [-1.0, 1.0]) {
        bx('steel', 20.3, 27.4, FL + 2.6, FL + 2.62, z - .07, z + .07);
        bx('steel', 20.3, 27.4, FL + 2.45, FL + 2.6, z - .01, z + .01);
        bx('steel', 20.3, 27.4, FL + 2.43, FL + 2.45, z - .07, z + .07);
        for (let x = 20.6; x < 27.4; x += 1.2) rod('steel', V(x, FL + 2.62, z), V(x, A + Math.sqrt(R * R - z * z) - .02, z * 1.05), .02);
      }
      box('grey', 24.1, FL + 2.33, 1.0, .3, .16, .22);
      rod('steel', V(24.1, FL + 2.25, 1.0), V(24.1, FL + 1.75, 1.0), .008);
      ring('steel', .05, .012, 'x', 24.1, FL + 1.7, 1.0, 4, 10);
      extinguisher(20.3, -2.4);
      extinguisher(26.6, 2.3);
      for (const s of [-1, 1]) hullBox('paint', 20.2, 21.6, FL + 2.1, FL + 2.55, s * 1.75, s, null);
    }
    function crewRoom() {
      bunks(17.9, 19.85, .45, 1.25, [.3, 1.0, 1.7]);
      lockers(16.85, 17.85, FL, FL + 2.0, .45, 1.3, 1);
      bunks(17.0, 18.95, -1.1, -1.88, [.3, 1.0, 1.7]);
      lockers(19.3, 19.95, FL, FL + 1.95, -.45, -1.4, -1);
      for (const s of [-1, 1]) {
        const x0 = s > 0 ? 17.9 : 17.0, x1 = s > 0 ? 19.85 : 18.95;
        const zi = s > 0 ? 1.32 : 1.95;
        lockers(x0, x1, FL + .1, FL + 1.9, s * zi, s * (Math.min(hz(FL + .1), hz(FL + 1.9)) - .07), s);
        hullBox('locker', x0, x1, FL + 2.0, FL + 2.45, s * (s > 0 ? 1.4 : 1.95), s, 'locker');
      }
      extinguisher(19.85, -2.5);
      stair(stairs.find(t => t.id === 'forward'));
      bx('wood', 16.9, 17.8, FL + 2.05, FL + 2.1, .45, 1.35);
    }
    function sonarRoom() {
      // Starboard: the sonar console with two round scopes and operator seats (photo).
      consoleBank(15.3, 16.7, 1, 1.0, 'rack', 'mint');
      for (const x of [15.65, 16.35]) {
        frame(x, FL + 1.55, 1.11, PI, () => {
          scope(.15, 0, 0, 0);
          for (let i = 0; i < 4; i++) cyl('dark', .02, .03, 'z', -.15 + i * .1, -.24, .02, 8);
        });
        seat(x, .66, 0);
      }
      // Port: electronics racks and a tall cylindrical unit.
      bx('mint', 16.0, 16.75, FL, FL + 1.95, -1.45, -.5);
      place('rack', PLANE(), 16.375, FL + .98, -.496, .72, 1.9, 1, 0, 0, 0);
      cyl('grey', .34, 1.5, 'y', 15.55, FL + .75, -.95, 20);
      cyl('dark', .36, .06, 'y', 15.55, FL + 1.52, -.95, 20);
      for (let i = 0; i < 3; i++) gauge(.05, 15.55 + (i - 1) * .12, FL + 1.15, -.6, 'steel');
      hullBox('rack', 15.25, 15.95, FL + .2, FL + 1.8, -1.35, -1, 'rack');
      extinguisher(16.7, 2.0);
    }
    function cabins() {
      // Port: officers' cabin with three-tier bunks behind a curtained wall.
      within('officers', () => {
        for (const [a, b] of [[12.3, 13.3], [14.0, 14.85]]) bx('paint', a, b, FL, FL + 2.05, -.46, -.42);
        bx('paint', 13.3, 14.0, FL + 1.95, FL + 2.05, -.46, -.42);
        rod('steel', V(13.3, FL + 1.93, -.44), V(14.0, FL + 1.93, -.44), .01);
        for (let k = 0; k < 5; k++) bx('navy', 13.32 + k * .08, 13.4 + k * .08, FL + .05, FL + 1.92, -.48 + (k % 2) * .03, -.45 + (k % 2) * .03);
        bunks(12.5, 14.45, -1.25, -2.02, [.3, 1.0, 1.7]);
        lockers(12.32, 12.9, FL, FL + 1.9, -.5, -1.15, -1);
        bx('wood', 14.3, 14.8, FL + .72, FL + .76, -.5, -1.15);
        bx('paint', 12.25, 12.3, FL, FL + 2.05, -.46, -2.9);
        // Starboard WC, closed door.
        bx('paint', 14.1, 14.9, FL, FL + 2.05, .42, .46);
        place('wood', PLANE(), 14.5, FL + .95, .415, .55, 1.8, 1, 0, PI, 0);
        cyl('steel', .02, .06, 'z', 14.3, FL + .95, .39, 8);
        bx('paint', 14.08, 14.12, FL, FL + 2.05, .46, 2.9);
        bx('white', 14.4, 14.85, FL, FL + .42, 1.0, 1.4);
        cyl('steel', .16, .12, 'y', 14.6, FL + .85, 2.2, 16);
      });
      // Starboard: the commander's cabin (photo): mint door frame, plate, bunk, desk, basin, wood panel.
      within('commander', () => {
        bx('paint', 12.2, 12.45, FL, FL + 2.05, .42, .46);
        bx('paint', 13.15, 14.1, FL, FL + 2.05, .42, .46);
        bx('paint', 12.45, 13.15, FL + 1.85, FL + 2.05, .42, .46);
        for (const x of [12.45, 13.15]) bx('mint', x - .04, x + .04, FL, FL + 1.89, .4, .48);
        bx('mint', 12.41, 13.19, FL + 1.85, FL + 1.91, .4, .48);
        place('plate', PLANE(), 12.8, FL + 1.97, .405, .5, .09, 1, 0, PI, 0);
        bx('wood', 13.2, 13.9, FL + .02, FL + 1.82, .5, .53);
        bx('wood', 12.2, 14.05, FL, FL + .55, 1.95, 2.6);
        for (let i = 0; i < 3; i++) bx('steel', 12.4 + i * .6, 12.6 + i * .6, FL + .35, FL + .38, 1.945, 1.95);
        bx('mattress', 12.22, 14.03, FL + .55, FL + .68, 1.98, 2.62);
        bx('blanket', 12.22, 13.2, FL + .68, FL + .7, 1.96, 2.64);
        bx('white', 13.6, 14.0, FL + .68, FL + .76, 2.05, 2.55);
        liner('wood', 12.22, 14.05, FL + .72, FL + 2.0, 1, 3, .05);
        for (let i = 0; i < 3; i++) onHull(12.6 + i * .5, 1.62, .08, () => box('brass', 0, 0, 0, .18, .24, .02));
        // Fold-down desk on the forward wall with safes above, red phone, books.
        bx('wood', 13.55, 14.08, FL + .74, FL + .78, .62, 1.6);
        bx('grey', 13.7, 14.08, FL + 1.2, FL + 1.75, 1.2, 1.75);
        place('dial', CIRC(), 13.695, FL + 1.5, 1.47, .06, .06, 1, 0, -HP, 0);
        bx('grey', 13.8, 14.08, FL + 1.85, FL + 2.15, .55, 1.15);
        box('red', 13.85, FL + .83, .9, .2, .1, .12);
        for (let i = 0; i < 7; i++) bx(i % 2 ? 'navy' : 'wood', 13.9, 14.06, FL + 1.0, FL + 1.18 + rnd() * .05, 1.3 + i * .05, 1.34 + i * .05);
        // Washbasin and mirror on the aft wall.
        bx('steel', 12.24, 12.62, FL + .78, FL + .86, .6, 1.1);
        bx('dark', 12.3, 12.56, FL + .8, FL + .861, .66, 1.04);
        rod('chrome', V(12.27, FL + .86, .85), V(12.38, FL + 1.0, .85), .012);
        bx('chrome', 12.21, 12.23, FL + 1.1, FL + 1.55, .65, 1.05);
        bx('paint', 12.18, 12.22, FL, FL + 2.05, .46, 2.9);
        fitting(13.1, FL + 2.15, 1.5);
      });
      // Wardroom: table with an outboard bench and wood panelling; pantry to port.
      within('wardroom', () => {
        bx('wood', 10.65, 11.95, FL + .7, FL + .75, .68, 1.45);
        for (const x of [10.85, 11.75]) cyl('steel', .04, .7, 'y', x, FL + .35, 1.06, 8);
        bx('mattress', 10.6, 12.1, FL + .4, FL + .5, 1.52, 2.1);
        bx('wood', 10.6, 12.1, FL, FL + .4, 1.52, 2.1);
        liner('mattress', 10.6, 12.1, FL + .5, FL + 1.0, 1, 1, .12);
        liner('wood', 10.45, 12.15, FL + 1.0, FL + 2.0, 1, 3, .06);
        for (const x of [10.85, 11.75]) seat(x, .5, 0, 'mattress');
        for (let i = 0; i < 4; i++) cyl('white', .035, .08, 'y', 10.9 + i * .3, FL + .79, .9 + (i % 2) * .3, 10);
        bx('wood', 12.1, 12.18, FL, FL + 2.05, .46, 2.9);
        bx('steel', 10.45, 12.15, FL, FL + .9, -.5, -1.2);
        bx('grey', 10.45, 12.15, FL + .9, FL + .93, -.45, -1.2);
        bx('dark', 11.4, 11.8, FL + .85, FL + .931, -.6, -1.0);
        hullBox('steel', 10.45, 12.15, FL + 1.45, FL + 2.0, -1.0, -1, 'locker');
        for (let i = 0; i < 6; i++) cyl('white', .035, .09, 'y', 10.6 + i * .12, FL + .98, -.9, 10);
        place('exhibit', PLANE(), 12.17, FL + 1.35, 1.6, .5, .4, 1, 0, -HP, 0);
      });
    }
    function controlRoom() {
      // Helm and planes station, port forward, facing the bow (photo): two yokes, seats, gauges.
      bx('dark', 9.95, 10.38, FL, FL + 1.95, -1.95, -.45);
      place('helmface', PLANE(), 9.946, FL + 1.4, -1.2, 1.45, 1.0, 1, 0, -HP, 0);
      bx('dark', 9.6, 9.95, FL + .82, FL + .88, -1.95, -.45);
      frame(9.94, FL + 1.55, -1.2, -HP, () => {
        gauge(.2, 0, 0, 0, 'steel');
        for (const dx of [-.5, .5]) gauge(.12, dx, -.05, 0, 'steel');
        for (let i = 0; i < 4; i++) gauge(.05, -.45 + i * .3, -.38, 0, 'steel');
        for (const dx of [-.3, .3]) {
          box('dark', dx, .34, .02, .32, .07, .04);
          sph('chrome', .022, dx + .05, .34, .05);
        }
      });
      for (const z of [-.85, -1.55]) {
        rod('steel', V(9.75, FL + .88, z), V(9.72, FL + 1.12, z), .05, 10);
        rod('steel', V(9.72, FL + 1.12, z), V(9.55, FL + 1.14, z), .025, 8);
        box('dark', 9.53, FL + 1.14, z, .05, .05, .42);
        for (const dz of [-.2, .2]) box('dark', 9.5, FL + 1.22, z + dz, .06, .2, .05);
        seat(9.1, z, HP);
      }
      bx('dark', 9.95, 10.38, FL + 1.95, FL + 2.25, -1.6, -.8);
      for (let i = 0; i < 2; i++) frame(9.945, FL + 2.1, -1.4 + i * .4, -HP, () => face('dial', .2, .2, 0, 0, 0));
      // Ballast and trim manifold along the port hull: rows of mushroom valves with small dials.
      keepOut(6.8, 9.6, FL + .3, FL + 2.2, -2.75, -2.15);
      bx('paint', 6.8, 9.6, FL + .4, FL + 2.05, -2.62, -2.55);
      for (let r = 0; r < 5; r++) {
        const y = FL + .62 + r * .32;
        cyl('pipe', .035, 2.7, 'x', 8.2, y - .1, -2.48, 8);
        for (let c = 0; c < 9; c++) {
          const x = 6.98 + c * .3;
          cyl('steel', .018, .2, 'z', x, y, -2.42, 6);
          sph(r === 4 && c % 3 === 0 ? 'red' : 'white', .055, x, y, -2.31, 1, 1, .55);
          if (c % 2 === 0) frame(x + .1, y + .1, -2.54, 0, () => gauge(.035, 0, 0, 0, 'steel'));
        }
      }
      for (let c = 0; c < 9; c++) sph(c % 2 ? 'night' : 'led', .02, 6.98 + c * .3, FL + 2.0, -2.53);
      frame(8.2, FL + 2.2, -2.5, 0, () => { box('dark', 0, 0, 0, 1.2, .25, .04); for (let i = 0; i < 4; i++) gauge(.08, -.45 + i * .3, 0, .02, 'steel'); });
      // Fire-control consoles, port aft.
      consoleBank(3.0, 6.6, -1, 1.25, 'console', 'grey');
      for (const x of [3.7, 4.8, 5.9]) {
        frame(x, FL + 1.55, -1.37, 0, () => { box('dark', 0, 0, 0, .5, .4, .04); face('screen', .36, .28, 0, 0, .022); });
        seat(x, -.85, PI);
      }
      // SACTIS combat consoles, starboard, mint with four round scopes (photo).
      consoleBank(5.8, 8.2, 1, 1.15, 'rack', 'mint');
      for (let i = 0; i < 4; i++) frame(6.1 + i * .6, FL + 1.55, 1.26, PI, () => scope(.14, 0, 0, 0));
      for (const x of [6.3, 7.0, 7.9]) seat(x, .78, 0);
      // Starboard aft: chart table with lamp; racks; hydraulic panel forward.
      bx('wood', 2.55, 3.85, FL + .95, FL + 1.0, .9, 1.65);
      place('chart', PLANE(), 3.2, FL + 1.003, 1.27, 1.2, .7, 1, -HP, 0, 0);
      bx('grey', 2.55, 3.85, FL, FL + .95, 1.0, 1.65);
      for (let i = 0; i < 3; i++) bx('steel', 2.6, 3.8, FL + .2 + i * .25, FL + .22 + i * .25, .995, 1.0);
      rod('steel', V(3.7, FL + 1.0, 1.55), V(3.5, FL + 1.5, 1.5), .012);
      cyl('grey', .08, .12, 'y', 3.45, FL + 1.48, 1.45, 10, .5, 1);
      hullBox('grey', 2.55, 3.85, FL + 1.25, FL + 2.0, 1.45, 1, 'console');
      for (const [a, b] of [[3.95, 4.8], [4.8, 5.65]]) {
        bx('grey', a + .01, b - .01, FL, FL + 1.95, 1.2, 1.95);
        place('rack', PLANE(), (a + b) / 2, FL + .98, 1.196, b - a - .06, 1.85, 1, 0, PI, 0);
      }
      bx('paint', 8.4, 10.3, FL + .3, FL + 2.0, 1.55, 1.6);
      for (let i = 0; i < 6; i++) {
        const x = 8.6 + i * .3;
        cyl('pipeY', .025, 1.6, 'y', x, FL + 1.15, 1.5, 6);
        rod('steel', V(x, FL + 1.1, 1.48), V(x - .05, FL + 1.3, 1.3), .015);
        sph('red', .035, x - .05, FL + 1.32, 1.29);
        frame(x, FL + 1.75, 1.54, PI, () => gauge(.05, 0, 0, 0, 'steel'));
      }
      // The Pilkington search periscope (photo): well ring, narrow foot, wide body, eyepiece box, handles.
      const px = 7.5;
      keepOut(px - .3, px + .3, FL, 4, -.5, .5);
      ring('steel', .32, .04, 'y', px, FL + .02, 0, 6, 28);
      cyl('dark', .3, .02, 'y', px, FL + .005, 0, 28);
      cyl('grey', .11, .62, 'y', px, FL + .31, 0, 16);
      cyl('grey', .2, .08, 'y', px, FL + .62, 0, 24, 1, .6);
      cyl('grey', .2, 1.0, 'y', px, FL + 1.12, 0, 24);
      ring('brass', .2, .015, 'y', px, FL + .9, 0, 4, 24);
      box('grey', px, FL + 1.74, 0, .44, .32, .38);
      box('dark', px - .27, FL + 1.74, 0, .12, .16, .2);
      cyl('dark', .055, .08, 'x', px - .36, FL + 1.76, 0, 12);
      for (const s of [-1, 1]) {
        rod('grey', V(px, FL + 1.66, s * .19), V(px, FL + 1.66, s * .42), .03);
        rod('dark', V(px, FL + 1.66, s * .42), V(px - .08, FL + 1.42, s * .44), .035);
      }
      cyl('steel', .14, 2.95 - (FL + 1.9), 'y', px, (2.95 + FL + 1.9) / 2, 0, 16);
      ring('steel', .17, .03, 'y', px, FL + 1.92, 0, 4, 20);
      // Attack periscope position: a plain steel tube (museum replacement).
      keepOut(8.45, 8.75, FL, 4, -.2, .2);
      cyl('steel', .1, 2.95 - FL - .1, 'y', 8.6, (2.95 + FL + .1) / 2, 0, 16);
      ring('steel', .14, .03, 'y', 8.6, FL + .1, 0, 4, 20);
      cyl('steel', .15, .03, 'y', 8.6, FL + .015, 0, 20);
      // Ladder to the conning-tower hatch and the trunk above.
      keepOut(9.15, 9.85, FL, 4, .2, .9);
      for (const dz of [-.21, .21]) bx('steel', 9.47, 9.53, FL, 3.7, .55 + dz - .02, .55 + dz + .02);
      for (let y = FL + .3; y < 3.6; y += .3) cyl('steel', .016, .42, 'z', 9.5, y, .55, 6);
      cyl('steel', .44, 1.05, 'y', 9.5, 3.22, .55, 24, 1, 1, true);
      ring('steel', .46, .04, 'y', 9.5, 2.72, .55, 6, 28);
      cyl('grey', .44, .06, 'y', 9.5, 3.72, .55, 24);
      wheel('red', .14, 9.5, 3.66, .55);
      // Navy curtain at the chart table, extinguishers.
      for (let k = 0; k < 6; k++) bx('navy', 2.45 + (k % 2) * .03, 2.48 + (k % 2) * .03, FL + .05, FL + 1.95, 1.65 + k * .1, 1.75 + k * .1);
      extinguisher(9.7, -2.45);
      extinguisher(2.7, -2.4);
      fitting(3.2, FL + 2.15, 1.27);
    }
    function ncoRoom() {
      bunks(-.45, 1.5, .45, 1.25, [.3, 1.0, 1.7]);
      bunks(.4, 2.35, -.45, -1.25, [.3, 1.0, 1.7]);
      lockers(1.6, 2.35, FL, FL + 1.95, .45, 1.3, 1);
      lockers(-.55, .3, FL, FL + 1.95, -.45, -1.3, -1);
      for (const s of [-1, 1]) {
        const x0 = s > 0 ? -.45 : .4, x1 = x0 + 1.95;
        lockers(x0, x1, FL + .1, FL + 1.9, s * 1.32, s * (Math.min(hz(FL + .1), hz(FL + 1.9)) - .07), s);
      }
      // Deck cut over the aft battery group: a glass panel in a steel frame.
      bx('glass', .7, 1.9, FL - .03, FL - .01, -.4, .4);
      for (const z of [-.42, .42]) bx('steel', .68, 1.92, FL - .04, FL + .01, z - .02, z + .02);
      for (const x of [.69, 1.91]) bx('steel', x - .02, x + .02, FL - .04, FL + .01, -.42, .42);
      bx('steel', 1.28, 1.32, FL - .04, FL - .01, -.4, .4);
    }
    function messRoom() {
      for (const s of [-1, 1]) {
        bx('wood', -2.45, -.75, FL + .72, FL + .76, s * .55, s * 1.28);
        for (const x of [-2.2, -1.0]) cyl('steel', .04, .72, 'y', x, FL + .36, s * .92, 8);
        bx('wood', -2.5, -.7, FL, FL + .4, s * 1.4, s * 1.88);
        bx('mattress', -2.5, -.7, FL + .4, FL + .48, s * 1.4, s * 1.88);
        liner('mattress', -2.5, -.7, FL + .5, FL + 1.0, s, 1, .1);
        liner('wood', -2.55, -.65, FL + 1.0, FL + 1.9, s, 2, .06);
        bx('mattress', -.7, -.62, FL, FL + .48, s * .55, s * 1.4);
        for (let i = 0; i < 3; i++) cyl('white', .035, .08, 'y', -2.2 + i * .5, FL + .8, s * (.75 + (i % 2) * .3), 10);
        box('grey', -1.6, FL + .79, s * .9, .22, .06, .32);
      }
      bx('dark', -1.9, -1.3, FL + 1.85, FL + 2.2, -.85, -.95);
      bx('steel', -1.9, -1.3, FL + 2.2, FL + 2.26, -.6, -1.0);
      place('exhibit', PLANE(), -.85, FL + 1.55, 2.4, .5, .4, 1, 0, PI, 0);
    }
    function galley() {
      // Port: stove with hood and counter.
      bx('steel', -3.95, -3.1, FL, FL + .88, -.48, -1.2);
      bx('dark', -3.95, -3.1, FL + .88, FL + .9, -.48, -1.2);
      for (const [dx, dz] of [[.2, .2], [.6, .2], [.2, .52], [.6, .52]]) cyl('dark', .13, .02, 'y', -3.95 + dx + .02, FL + .91, -.48 - dz - .02, 18);
      for (let i = 0; i < 4; i++) cyl('dark', .02, .03, 'z', -3.85 + i * .2, FL + .75, -.47, 8);
      bx('steel', -3.1, -2.65, FL, FL + .9, -.48, -1.2);
      frame(-3.52, FL + 1.75, -1.05, 0, () => box('steel', 0, 0, 0, .95, .3, .7), -.25);
      cyl('steel', .12, 1.0, 'y', -3.52, FL + 2.3, -1.3, 10);
      hullBox('steel', -4.15, -2.65, FL + 1.3, FL + 1.65, -1.3, -1, null);
      for (let i = 0; i < 4; i++) cyl('steel', .1, .18, 'y', -3.8 + i * .32, FL + 1.75, -1.55, 12);
      // Starboard: sink counter, fridge, wall cabinets.
      bx('steel', -3.3, -2.65, FL, FL + .9, .48, 1.2);
      bx('dark', -3.15, -2.8, FL + .78, FL + .901, .6, 1.0);
      rod('chrome', V(-2.97, FL + .9, 1.1), V(-2.97, FL + 1.12, 1.05), .015);
      rod('chrome', V(-2.97, FL + 1.12, 1.05), V(-2.97, FL + 1.1, .9), .012);
      bx('white', -4.15, -3.35, FL, FL + 1.75, .48, 1.15);
      bx('steel', -3.45, -3.42, FL + .9, FL + 1.5, .46, .48);
      hullBox('steel', -4.15, -2.65, FL + 1.4, FL + 1.95, 1.3, 1, 'locker');
      extinguisher(-2.75, -2.5);
    }
    function dieselRoom() {
      genset(-7.7, -1);
      genset(-11.2, -1);
      genset(-9.3, 1);
      for (const [a, b, s] of [[-11.2, -4.6, -1], [-9.3, -6.2, 1]]) {
        cyl('steel', .3, b - a, 'x', (a + b) / 2, FL + 2.3, s * 1.1, 20);
        for (const x of [a, b]) cyl('steel', .31, .06, 'x', x, FL + 2.3, s * 1.1, 20);
        for (let x = a + .4; x < b; x += 1.2) rod('steel', V(x, FL + 2.6, s * 1.1), V(x, A + Math.sqrt(R * R - 1.21) - .02, s * 1.15), .02);
      }
      // Handrails along the walkway.
      for (const s of [-1, 1]) {
        for (const h of [.5, .95]) rod('chrome', V(-11.25, FL + h, s * .48), V(-4.35, FL + h, s * .48), .02, 8);
        for (let x = -11.25; x <= -4.3; x += 1.15) rod('chrome', V(x, FL, s * .48), V(x, FL + .95, s * .48), .02, 8);
      }
      extinguisher(-4.5, 2.3);
      extinguisher(-11.1, 2.3);
      // Engine-room control stand at the aft end, starboard.
      bx('grey', -11.3, -10.0, FL, FL + 1.3, 1.6, 2.4);
      place('console', PLANE(), -10.65, FL + 1.0, 1.596, 1.2, .55, 1, 0, PI, 0);
      for (let i = 0; i < 4; i++) frame(-11.15 + i * .32, FL + 1.55, 1.75, PI, () => gauge(.07, 0, 0, 0, 'steel'));
      bx('dark', -11.3, -10.0, FL + 1.4, FL + 1.75, 1.78, 2.0);
    }
    function schoolRoom() {
      // Port: the propulsion switchboard (photo) with a control desk carrying handwheels.
      bx('paint', -13.9, -11.5, FL, FL + 2.05, -1.5, -2.25);
      place('switchboard', PLANE(), -12.7, FL + 1.25, -1.496, 2.3, 1.55, 1, 0, 0, 0);
      bx('dark', -13.9, -11.5, FL + 2.05, FL + 2.12, -1.45, -2.25);
      bx('paint', -13.7, -11.7, FL, FL + .8, -1.05, -1.5);
      frame(-12.7, FL + .9, -1.25, 0, () => {
        box('paint', 0, 0, 0, 2.0, .22, .45);
        face('console', 1.9, .18, 0, 0, .226);
      }, -.5);
      for (const x of [-13.2, -12.2]) frame(x, FL + 1.1, -1.08, 0, () => wheel('dark', .13, 0, 0, 0), -.5);
      frame(-12.7, FL + 1.12, -1.15, 0, () => gauge(.09, 0, 0, 0, 'steel'), -.5);
      // Starboard: museum display boards of the "Scuola dei sommergibilisti".
      for (const [a, b] of [[-13.85, -13.0], [-12.9, -12.05], [-11.95, -11.5]]) {
        bx('dark', a, b, FL + .35, FL + 1.95, 1.38, 1.42);
        place('exhibit', PLANE(), (a + b) / 2, FL + 1.15, 1.376, b - a - .06, 1.5, 1, 0, PI, 0);
        for (const x of [a + .05, b - .05]) bx('steel', x - .015, x + .015, FL, FL + .35, 1.39, 1.41);
      }
      stair(stairs.find(t => t.id === 'aft'));
      extinguisher(-11.6, -2.4);
    }
    function motorRoom() {
      const y = A;
      cyl('engine', 1.05, 2.6, 'x', -16.6, y, 0, 32);
      cyl('grey', 1.08, .12, 'x', -15.3, y, 0, 32);
      cyl('grey', 1.08, .12, 'x', -17.9, y, 0, 32);
      for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; box('steel', -16.6, y + Math.cos(a) * 1.06, Math.sin(a) * 1.06, 2.4, .05, .05, 0, a); }
      cyl('brass', .55, .3, 'x', -15.05, y, 0, 28);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; box('dark', -15.0, y + Math.cos(a) * .62, Math.sin(a) * .62, .12, .1, .08, 0, a); }
      bx('grey', -17.2, -16.0, y + 1.0, y + 1.45, -.5, .5);
      for (let i = 0; i < 4; i++) rod('cable', V(-16.8 + i * .2, y + 1.45, .3), V(-16.8 + i * .2, 2.4, .9), .04);
      for (const s of [-1, 1]) bx('steel', -18.0, -15.2, FL - .15, FL + .1, s * .8, s * 1.1);
      cyl('steel', .14, 1.8, 'x', -18.9, y, 0, 16);
      bx('grey', -19.3, -18.7, FL, y + .3, -.45, .45);
      cyl('grey', .3, .5, 'x', -19.0, y, 0, 20);
      for (const s of [-1, 1]) {
        bx('paint', -19.5, -18.4, FL, FL + 1.95, s * 1.6, s * 2.35);
        place('switchboard', PLANE(), -18.95, FL + 1.0, s * 1.596, 1.0, 1.8, 1, 0, s > 0 ? PI : 0, 0);
        rod('chrome', V(-18.1, FL + .95, s * 1.2), V(-15.2, FL + .95, s * 1.2), .02);
        for (const x of [-18.1, -16.6, -15.2]) rod('chrome', V(x, FL, s * 1.2), V(x, FL + .95, s * 1.2), .02);
      }
      cyl('grey', .3, .5, 'z', -14.6, FL + 2.0, -1.4, 20);
      extinguisher(-14.4, 2.3);
    }

    // ---------------------------------------------------------------- services along the whole hull
    function services() {
      const hug = [
        [.32, .16, .06, 'pipe'], [-.34, .16, .05, 'pipeG'], [.52, .14, .045, 'pipeB'], [-.54, .14, .05, 'pipe'],
        [.72, .15, .07, 'pipe'], [-.74, .15, .06, 'pipeR'], [.9, .13, .04, 'pipeG'], [-.92, .13, .045, 'pipe'],
        [1.08, .16, .055, 'pipe'], [-1.1, .16, .05, 'pipeB'], [1.28, .14, .04, 'pipeY'], [-1.3, .14, .04, 'pipe'],
        [1.62, .13, .045, 'pipe'], [-1.64, .13, .045, 'pipeG'], [1.9, .12, .04, 'pipeB'], [-1.92, .12, .04, 'pipe'],
      ];
      const flat = [
        [.45, 1.62, .05, 'pipe'], [-.45, 1.62, .05, 'pipe'], [.66, 1.5, .04, 'pipeG'], [-.66, 1.5, .035, 'pipeB'],
        [.84, 1.72, .06, 'pipe'], [-.86, 1.7, .05, 'pipeY'],
      ];
      for (const r of F.rooms) {
        const x0 = r.to, x1 = r.from;
        within(r.id, () => {
          for (const [phi, d, rad, m] of hug) {
            const z = (R - d) * Math.sin(phi), y = A + (R - d) * Math.cos(phi);
            for (const [a, b] of free(x0, x1, y, z, rad + .04)) {
              cyl(m, rad, b - a, 'x', (a + b) / 2, y, z, 8);
              for (let x = Math.ceil(a / 1.2) * 1.2; x < b - .05; x += 1.2) {
                cyl(m, rad * 1.5, .04, 'x', x, y, z, 8);
                rod('steel', V(x + .1, y, z), V(x + .1, A + (R - .01) * Math.cos(phi), (R - .01) * Math.sin(phi)), .012, 4);
              }
              if (Math.abs(phi) > .85 && Math.abs(phi) < 1.2) {
                for (let x = Math.ceil(a / 2.4) * 2.4 + .6; x < b - .3; x += 2.4) {
                  sph('steel', rad * 1.9, x, y, z, 1.4, 1, 1);
                  onHull(x, phi, d - rad - .02, () => { cyl('steel', .015, .22, 'z', 0, 0, .1, 6); wheel('red', .08, 0, 0, .22); });
                }
              }
            }
          }
          for (const [z, y, rad, m] of flat) for (const [a, b] of free(x0, x1, y, z, rad + .04)) {
            cyl(m, rad, b - a, 'x', (a + b) / 2, y, z, 8);
            for (let x = Math.ceil(a / 1.2) * 1.2 + .3; x < b - .05; x += 1.2) rod('steel', V(x, y, z), V(x, A + Math.sqrt(R * R - z * z) - .01, z), .01, 4);
          }
          // Cable trays both sides with bundles.
          for (const s of [-1, 1]) {
            const z = s * 1.05, y = 1.85;
            for (const [a, b] of free(x0, x1, y, z, .2)) {
              bx('steel', a, b, y - .02, y, z - .16, z + .16);
              for (let i = 0; i < 6; i++) cyl('cable', .022, b - a, 'x', (a + b) / 2, y + .022, z - .12 + i * .048, 6);
              for (let x = Math.ceil(a / 1.2) * 1.2 + .15; x < b; x += 1.2) rod('steel', V(x, y, z), V(x, A + Math.sqrt(R * R - z * z) - .01, z), .01, 4);
            }
          }
          // Ventilation trunk over the corridor.
          if (r.id !== 'control' && r.id !== 'hatch') {
            for (const [a, b] of free(x0 + .05, x1 - .05, 1.75, 0, .22)) {
              bx('paint', a, b, 1.61, 1.89, -.2, .2);
              for (let x = Math.ceil(a / 1.8) * 1.8 + .9; x < b - .2; x += 1.8) bx('dark', x - .12, x + .12, 1.6, 1.61, -.12, .12);
            }
          }
          // Light fittings in a row (two rows in the control room).
          const rows = r.id === 'control' ? [[-.95, 1.5], [.95, 1.5]] : [[0, 1.38]];
          if (r.id !== 'hatch') {
            for (const [z, y] of rows) for (let x = x0 + .8; x < x1 - .5; x += 1.6) {
              if (blocked(x, y, z, .3) || blocked(x - .6, y, z, .1) || blocked(x + .6, y, z, .1)) continue;
              fitting(x, y, z);
              if (z === 0) for (const dx of [-.5, .5]) rod('steel', V(x + dx, y + .07, 0), V(x + dx, 1.61, 0), .008, 4);
              else for (const dx of [-.5, .5]) rod('steel', V(x + dx, y + .07, z), V(x + dx, A + Math.sqrt(R * R - z * z) - .01, z), .008, 4);
            }
          }
          // Junction boxes and gauges high on the sides.
          for (let x = x0 + .4; x < x1 - .3; x += .9 + rnd() * .6) {
            const s = rnd() < .5 ? -1 : 1, phi = s * (1.15 + rnd() * .25);
            const y = A + (R - .2) * Math.cos(phi), z = (R - .2) * Math.sin(phi);
            if (blocked(x, y, z, .2)) continue;
            if (rnd() < .6) onHull(x, phi, .14, () => {
              box('grey', 0, 0, 0, .26, .3, .12);
              rod('steel', V(0, .15, 0), V(0, .5, -.03), .015, 4);
            });
            else onHull(x, phi, .09, () => { box('dark', 0, 0, -.01, .3, .18, .03); gauge(.06, -.07, 0, 0); gauge(.06, .07, 0, 0); });
          }
        });
      }
    }

    // ---------------------------------------------------------------- build
    for (const r of F.rooms) shell(r.id, r.to, r.from);
    frames();
    bulkheads();
    decks();
    underDeck();
    const cells = batteries();
    torpedoRoom();
    crewRoom();
    sonarRoom();
    cabins();
    controlRoom();
    ncoRoom();
    messRoom();
    galley();
    dieselRoom();
    schoolRoom();
    motorRoom();
    services();

    // ---------------------------------------------------------------- merge into meshes
    function merge(list, worldUV) {
      let n = 0;
      for (const [g] of list) n += g.index ? g.index.count : g.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      const p = V(0, 0, 0), q = V(0, 0, 0), nm = new T.Matrix3();
      let o = 0;
      for (const [g, w] of list) {
        nm.getNormalMatrix(w);
        const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, X = g.index;
        const c = X ? X.count : P.count, flip = w.determinant() < 0;
        for (let k = 0; k < c; k++) {
          const kk = flip ? k - (k % 3) + [0, 2, 1][k % 3] : k;
          const i = X ? X.getX(kk) : kk;
          p.fromBufferAttribute(P, i).applyMatrix4(w);
          squeeze(p);
          q.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
          pos[o * 3] = p.x; pos[o * 3 + 1] = p.y; pos[o * 3 + 2] = p.z;
          nor[o * 3] = q.x; nor[o * 3 + 1] = q.y; nor[o * 3 + 2] = q.z;
          if (worldUV) {
            const ax = Math.abs(q.x), ay = Math.abs(q.y), az = Math.abs(q.z);
            let u, v;
            if (ay >= ax && ay >= az) { u = p.x; v = p.z; } else if (ax >= az) { u = p.z; v = p.y; } else { u = p.x; v = p.y; }
            uv[o * 2] = u * worldUV; uv[o * 2 + 1] = v * worldUV;
          } else if (U) { uv[o * 2] = U.getX(i); uv[o * 2 + 1] = U.getY(i); }
          o++;
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.BufferAttribute(nor, 3));
      g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      g.computeBoundingSphere();
      return g;
    }

    const group = new T.Group();
    group.name = 'interior';
    const rooms = {}, buckets = {};
    for (const r of F.rooms) {
      const g = new T.Group();
      g.name = r.id;
      rooms[r.id] = buckets[r.id] = g;
      group.add(g);
    }
    buckets.batteries = new T.Group();
    buckets.batteries.name = 'batteries';
    group.add(buckets.batteries);
    const meshes = [];
    let triangles = 0;
    for (const key of Object.keys(acc)) for (const name of Object.keys(acc[key])) {
      const m = mats[name];
      const geometry = merge(acc[key][name], m.userData.worldUV);
      triangles += geometry.attributes.position.count / 3;
      const mesh = new T.Mesh(geometry, m);
      mesh.userData.base = m;
      mesh.userData.bucket = key;
      mesh.matrixAutoUpdate = false;
      buckets[key].add(mesh);
      meshes.push(mesh);
    }
    group.userData.triangles = Math.round(triangles);
    group.userData.cells = cells;
    group.userData.batteries = buckets.batteries;

    // ---------------------------------------------------------------- lights
    const lightAt = [
      [24.2, .9, 0], [17.6, .9, 0], [13.6, .9, 0], [11.2, .9, 0], [8.3, 1.0, 0], [4.4, 1.0, 0],
      [.4, .9, 0], [-3.0, .9, 0], [-7.6, .9, 0], [-12.8, .9, 0], [-16.6, 1.2, 0],
    ];
    const lights = lightAt.map(([x, y, z]) => {
      const l = new T.PointLight(pal.cream, 1, 7.5, 1.5);
      l.position.set(x, y, z);
      group.add(l);
      return l;
    });
    const well = new T.PointLight(pal.cream, .6, 4, 1.5);
    well.position.set(1.3, -1.8, 0);
    group.add(well);
    const ambient = new T.AmbientLight(pal.cream, .3);
    group.add(ambient);
    const white = col(lampWhite), redLight = col(pal.signal), creamLight = col(pal.cream);

    function setLight(mode) {
      const red = mode === 'red';
      for (const l of lights) { l.color.copy(red ? redLight : white); l.intensity = red ? .55 : 1.05; }
      well.color.copy(red ? redLight : white);
      well.intensity = red ? .3 : .6;
      ambient.color.copy(red ? redLight : creamLight);
      ambient.intensity = red ? .12 : .32;
      for (const m of every) {
        const role = m.userData.role;
        if (role === 'tube') m.emissiveIntensity = red ? .06 : 1;
        else if (role === 'night') m.emissiveIntensity = red ? 1.6 : 0;
        else if (role === 'screen') m.emissiveIntensity = m.userData.ei * (red ? 1.2 : 1);
      }
      group.userData.light = red ? 'red' : 'white';
    }
    setLight('white');

    let clip = null;
    function setClip(planes) {
      clip = planes && planes.length ? planes : null;
      for (const m of every) { m.clippingPlanes = clip; m.needsUpdate = true; }
    }
    function faded(m) {
      if (!m.userData.faded) {
        const f = m.clone();
        f.transparent = true;
        f.opacity = Math.min(.12, m.opacity);
        f.depthWrite = false;
        f.clippingPlanes = clip;
        f.userData = { role: m.userData.role, ei: m.userData.ei, twin: true };
        f.emissiveIntensity = m.emissiveIntensity;
        m.userData.faded = f;
        every.push(f);
      }
      return m.userData.faded;
    }
    function setFocus(id) {
      for (const mesh of meshes) {
        const base = mesh.userData.base;
        mesh.material = !id || mesh.userData.bucket === id ? base : faded(base);
      }
      // Keep the twins' emissive state in step with their solid materials.
      for (const m of every) if (m.userData.faded) m.userData.faded.emissiveIntensity = m.emissiveIntensity;
    }

    // ---------------------------------------------------------------- pins, views, route
    const pins = {};
    for (const r of F.rooms) pins[r.id] = V((r.from + r.to) / 2, FL + 2.1, 0);
    Object.assign(pins, {
      tubes: V(27.3, FL + 1.4, 0), torpedoes: V(23.3, FL + .9, 1.2), berths: V(18.9, FL + 1.3, .85),
      sonarConsole: V(16.0, FL + 1.5, 1.1), hatch: V(15.05, FL + .85, 0), commanderBunk: V(13.1, FL + .7, 2.3),
      wardroomTable: V(11.3, FL + .76, 1.05), helm: V(9.7, FL + 1.2, -1.2), ballast: V(8.2, FL + 1.2, -2.35),
      sactis: V(7.0, FL + 1.5, 1.2), periscope: V(7.5, FL + 1.75, 0), attackTube: V(8.6, FL + 1.6, 0),
      ladder: V(9.5, FL + 2.2, .55), diesel1: V(-6.6, FL + 1.3, -1.05), diesel2: V(-8.2, FL + 1.3, 1.05),
      diesel3: V(-10.1, FL + 1.3, -1.05), batteries: V(1.3, -1.6, 0), panels: V(-12.7, FL + 1.3, -1.5),
      exhibit: V(-12.5, FL + 1.2, 1.37), motor: V(-16.6, A + .6, 0), shaft: V(-18.9, A, 0),
      stairAft: V(-13.2, FL + 1.8, .55), stairForward: V(18.0, FL + 1.8, -.55), stove: V(-3.5, FL + .95, -.85),
      messTable: V(-1.6, FL + .76, .9),
    });
    const view = (p, t, fov = 60) => ({ position: V(...p), target: V(...t), fov });
    const views = {
      boarding: view([-11.55, EYE, -.3], [-13.9, FL + 2.5, .55], 62),
      panels: view([-11.7, EYE, .3], [-12.9, FL + 1.05, -1.5], 62),
      motor: view([-13.35, EYE - .05, .18], [-17.6, A - .3, -.5], 62),
      diesels: view([-11.2, EYE, -.1], [-5, FL + .7, .1], 64),
      batteries: view([1.85, FL + .7, -.3], [1.0, -2.2, .5], 64),
      mess: view([-3.95, EYE, -.25], [-1.3, FL + .75, 1.0], 62),
      helm: view([8.0, EYE + .05, -.72], [10.0, FL + 1.1, -1.28], 60),
      periscope: view([6.15, EYE, -.55], [7.6, FL + 1.3, .1], 58),
      red: view([2.9, EYE + .1, .15], [9.5, FL + 1.0, -.3], 66),
      wardroom: view([10.6, EYE, -.3], [11.45, FL + .7, 1.6], 64),
      commander: view([12.75, EYE, -.2], [13.15, FL + .8, 2.3], 64),
      sonar: view([15.4, EYE, -.25], [16.1, FL + 1.2, 1.6], 64),
      tubes: view([21.2, EYE, -.1], [27.5, FL + 1.0, 0], 58),
      berths: view([19.9, EYE, .1], [16.8, FL + .9, -.3], 64),
      exit: view([19.85, EYE, -.35], [17.3, FL + 3.6, -.55], 64),
    };
    const route = [
      [-12.2, EYE, .55], [-11.8, EYE, .2], [-11.0, EYE, 0], [-8.0, EYE, 0], [-4.2, EYE, 0], [-2.6, EYE, 0],
      [-.6, EYE, 0], [1.3, EYE, 0], [2.4, EYE, 0], [4.4, EYE, 0], [6.7, EYE, -.1], [7.5, EYE, -.68],
      [8.6, EYE, -.45], [9.25, EYE, -.2], [10.4, EYE, 0], [11.3, EYE, 0], [12.8, EYE, 0], [14.6, EYE, 0],
      [15.05, FL + 1.0, 0], [15.5, EYE, 0], [16.8, EYE, .1], [18.9, EYE, .15], [20.0, EYE, 0], [22.5, EYE, 0],
      [25.6, EYE, 0], [24.0, EYE, 0], [21.0, EYE, 0], [19.9, EYE, -.2], [19.3, EYE, -.55],
    ].map(p => V(...p));

    return { group, rooms, setLight, setClip, setFocus, pins, views, route };
  };
})(Sauro, THREE);
