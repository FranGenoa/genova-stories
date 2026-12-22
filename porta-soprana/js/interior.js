'use strict';

// Casa di Colombo: a labelled museum-interpretation cutaway of the two present floors.
// Built in a local house frame and placed with the CTC footprint (form.dimensions.house).
//   local x = u, across the street front, viewer's left (≈ west) to right (≈ east)
//   local z = w, along the long axis, positive towards the street front (≈ south)
//   local y = metres above the CTC house base (form.dimensions.house.base)
// What is shown follows RESEARCH.md: two present levels (house_levels); entrance on the left and
// the shop to its right, a rear room with the hearth, water feature and latrine described by the
// museum; two small upper rooms whose uses are only conjectural. No stair is modelled (its position
// is unpublished), no roof or ceiling is modelled (unknown), and the only furniture is today's
// museum staging (ticket desk, panels, a set table), never presented as Colombo possessions.
(function (S, T) {
  const F = S.form, D = F.dimensions, H = D.house;

  // ------------------------------------------------------------------ frame and estimates
  const L = H.footprintRectangle[0];            // 10.93 m long side (CTC minimum rectangle)
  const W = H.footprintRectangle[1];            // 4.75 m street front
  // Yaw of the long axis from the CTC EDIFIC 20038 corners (research-soprana-site.md):
  // street-front edge (50.45,0.64)→(55.09,1.63), long edge (55.09,1.63)→(52.81,12.32) in E,N.
  const YAW = H.yaw;                            // ≈ 0.210 rad: front faces grid bearing ≈ 168°
  const WALL = 0.55;                            // estimate: rubble masonry wall thickness
  const IW = W / 2 - WALL, IL = L / 2 - WALL;   // inner half-width / half-length
  const FLOOR0 = 0.12;                          // estimate: ground-floor finish above CTC base
  const DECK = 4.40;                            // estimate: top of the timber upper floor (façade photo)
  const BEAM = 0.22, BOARD = 0.05;              // estimate: joist depth, plank thickness
  const SPLIT = DECK - BOARD - BEAM - 0.02;     // ground / upper level split for setLevel()
  const TOP = H.height - 0.02;                  // uncut walls stop just inside the CTC top
  const CUT_OUT = .18;                          // retain the stone sill under the transparent section
  const CUT_IN = 1.20;                          // section height of ground partitions
  const CUT_UP = DECK + 1.10;                   // section height of the upper partition
  const EPS = 0.02;                             // inset from the exterior shell to avoid z-fighting

  // Openings in the street front, read from the museum façade photograph (estimates).
  const OPEN = {
    entrance: { a0: -1.80, a1: -0.95, y0: FLOOR0, y1: 3.30, door: 2.75 },  // narrow door + grille
    shop: { a0: -0.70, a1: 0.80, y0: FLOOR0, y1: 3.15 },                    // wide double door
    win1: { a0: -1.45, a1: -0.60, y0: DECK + 0.55, y1: DECK + 2.45 },
    win2: { a0: 0.00, a1: 0.85, y0: DECK + 0.55, y1: DECK + 2.45 }
  };
  // Plan (inner coordinates, estimates; the museum publishes relationships, not a plan).
  const PASS = { x0: -IW, x1: -0.95 };          // entrance passage on the left
  const PART_X = [-0.95, -0.80];                // passage / shop partition
  const PART_Z = [0.40, 0.55];                  // shop / rear-room partition
  const UP_Z = [0.25, 0.37];                    // partition between the two upper rooms

  S.interior = function (scene, theme, opts) {
    opts = opts || {};
    const pal = theme && theme.mix && theme.paper ? theme : S.palette(T);
    const mix = pal.mix;
    const lin = c => c.clone().convertSRGBToLinear();
    const css = c => '#' + c.getHexString();
    let seed = 1455;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

    // vertical datum: house base sits at y = base - y0
    const y0 = typeof opts.y0 === 'number' ? opts.y0
      : F.frame && typeof F.frame.y0 === 'number' ? F.frame.y0
      : typeof S.y0 === 'number' ? S.y0 : H.base;

    // which outer walls face the viewer and are cut open (default: the house_interior stop)
    const stop = F.stops.find(s => s.id === 'house_interior');
    const from = opts.viewFrom || (stop ? [stop.camera[0], stop.camera[2]] : [44, -12]);
    const c = Math.cos(YAW), s = Math.sin(YAW);
    const dx = from[0] - H.position.x, dz = from[1] - H.position.z;
    const cu = dx * c - dz * s, cw = dx * s + dz * c;
    const cut = { west: cu < -W / 2, east: cu > W / 2, rear: cw < -L / 2, front: cw > L / 2 };

    // ---------------------------------------------------------------- colours and textures
    const C = {
      plaster: mix(mix(pal.paper, pal.houseMasonry, .45), pal.houseBrick, .10),
      masonry: pal.houseMasonry,
      brick: pal.houseBrick,
      floor: mix(pal.stone, pal.ink, .18),
      joint: mix(pal.stone, pal.ink, .45),
      beam: mix(pal.houseBrick, pal.darkDoors, .52),
      plank: mix(pal.houseBrick, pal.paper, .18),
      frame: mix(pal.houseBrick, pal.darkDoors, .28),
      door: pal.darkDoors,
      cut: mix(pal.ink, pal.accent, .14),
      hearth: mix(pal.stone, pal.ink, .30),
      soot: mix(pal.ink, pal.stone, .18),
      stain: mix(mix(pal.paper, pal.stone, .5), pal.ink, .38),
      water: mix(pal.ink, pal.paper, .32),
      modern: mix(pal.paper, pal.ink, .10),
      panel: mix(pal.paper, pal.ink, .04),
      terracotta: mix(pal.houseBrick, pal.paper, .22),
      glaze: mix(pal.paper, pal.houseMasonry, .18),
      fruit: mix(pal.accent, pal.houseBrick, .45),
      grape: mix(pal.accent, pal.ink, .55),
      metal: pal.metal
    };
    function canvas(w, h, draw) {
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      draw(cv.getContext('2d'), w, h);
      const t = new T.CanvasTexture(cv);
      t.encoding = T.sRGBEncoding;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 4;
      return t;
    }
    const shade = (col, k) => css(k >= 0 ? mix(col, pal.paper, k) : mix(col, pal.ink, -k));
    // 1 texture tile = 1.2 m: grey stone/brick paving like the passage photograph
    const floorTex = canvas(256, 256, (g, w, h) => {
      g.fillStyle = css(C.joint); g.fillRect(0, 0, w, h);
      const bw = 64, bh = 32;
      for (let r = 0; r < h / bh; r++) for (let k = -1; k < w / bw + 1; k++) {
        const x = k * bw + (r % 2 ? bw / 2 : 0), y = r * bh;
        g.fillStyle = shade(C.floor, (rnd() - .5) * .22);
        g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      }
    });
    // 1 tile = 2 m: mottled lime plaster
    const plasterTex = canvas(256, 256, (g, w, h) => {
      g.fillStyle = css(C.plaster); g.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = shade(C.plaster, (rnd() - .55) * .16);
        g.globalAlpha = .35;
        const r = 6 + rnd() * 26;
        g.beginPath(); g.arc(rnd() * w, rnd() * h, r, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
    });
    // 1 tile = 1.2 m: rubble with brick courses (exposed wall cores at the cut)
    const rubbleTex = canvas(256, 256, (g, w, h) => {
      g.fillStyle = shade(C.masonry, -.2); g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        const brick = rnd() < .35;
        g.fillStyle = brick ? shade(C.brick, (rnd() - .5) * .2) : shade(C.masonry, (rnd() - .4) * .3);
        const bw = brick ? 28 : 26 + rnd() * 40, bh = brick ? 10 : 18 + rnd() * 22;
        g.fillRect(rnd() * w, rnd() * h, bw, bh);
      }
    });
    // 1 tile = 1 m: floor boards along u
    const plankTex = canvas(256, 256, (g, w, h) => {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = shade(C.plank, (rnd() - .5) * .16);
        g.fillRect(0, i * 32, w, 32);
        g.fillStyle = shade(C.plank, -.35); g.fillRect(0, i * 32, w, 2);
        g.strokeStyle = shade(C.plank, -.12); g.lineWidth = 1;
        for (let k = 0; k < 3; k++) { g.beginPath(); const y = i * 32 + 6 + rnd() * 22; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 3, w * .6, y - 3, w, y); g.stroke(); }
      }
    });

    const mats = {};
    const mk = (key, color, o) => (mats[key] = new T.MeshStandardMaterial(Object.assign(
      { color: color ? lin(color) : 0xffffff, roughness: .9, metalness: 0 }, o || {})));
    mk('floor', null, { map: floorTex, roughness: .85 });
    mk('plaster', null, { map: plasterTex, roughness: .95 });
    mk('masonry', null, { map: rubbleTex, roughness: .95 });
    mk('plank', null, { map: plankTex, roughness: .8 });
    mk('beam', C.beam, { roughness: .8 });
    mk('frame', C.frame, { roughness: .7 });
    mk('door', C.door, { roughness: .6 });
    mk('glass', mix(pal.paper, pal.warning, .08), { emissive: lin(mix(pal.paper, pal.warning, .10)), emissiveIntensity: .55, roughness: .2 });
    const glazing = canvas(256, 512, (g, w, h) => {
      const shine = g.createLinearGradient(0, 0, w, h * .26);
      for (const [stop, alpha] of [[0,.26],[.32,.07],[.33,.29],[.4,.18],[.41,.07],[.49,.07],[.5,.19],[.51,.06],[1,.16]]) {
        shine.addColorStop(stop, `rgba(167,221,239,${alpha})`);
      }
      g.fillStyle = shine;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(228,249,255,.8)';
      g.lineWidth = 3;
      g.strokeRect(0, 0, w, h);
    });
    mats.section = new T.MeshBasicMaterial({ map: glazing, transparent: true, depthWrite: false, side: T.DoubleSide });
    mk('cut', C.cut, { roughness: 1 });
    mk('hearth', C.hearth, { roughness: 1 });
    mk('soot', C.soot, { roughness: 1 });
    mk('stain', C.stain, { roughness: 1 });
    mk('water', C.water, { roughness: .12, metalness: .15 });
    mk('modern', C.modern, { roughness: .55 });
    mk('panel', C.panel, { roughness: .7 });
    mk('terracotta', C.terracotta, { roughness: .75 });
    mk('glaze', C.glaze, { roughness: .35 });
    mk('fruit', C.fruit, { roughness: .45 });
    mk('grape', C.grape, { roughness: .4 });
    mk('metal', C.metal, { roughness: .45, metalness: .6 });
    mk('interp', pal.accent, { roughness: .6, emissive: lin(pal.accent), emissiveIntensity: .25 });
    mk('conj', pal.warning, { roughness: .6, emissive: lin(pal.warning), emissiveIntensity: .25 });

    // ---------------------------------------------------------------- geometry buckets
    const buckets = {};          // level|mat -> [geometry]
    let level = 'ground';
    function push(m, g, mtx) {
      g = g.index ? g.toNonIndexed() : g;
      if (mtx) g.applyMatrix4(mtx);
      const k = level + '|' + m;
      (buckets[k] = buckets[k] || []).push(g);
    }
    // axis-aligned box in the local frame, UVs in metres / tile (continuous across boxes)
    function box(m, x0, x1, y0b, y1, z0, z1, tile) {
      if (x1 - x0 < 1e-4 || y1 - y0b < 1e-4 || z1 - z0 < 1e-4) return;
      if (level === 'ground' && y0b >= SPLIT - 1e-3) {   // anything wholly above the split is upper
        level = 'upper'; box(m, x0, x1, y0b, y1, z0, z1, tile); level = 'ground'; return;
      }
      if (m === 'plaster' || m === 'masonry') {
        if (y0b < SPLIT && y1 > SPLIT + 1e-3) {   // walls are split for setLevel()
          const was = level;
          level = 'ground'; box(m, x0, x1, y0b, SPLIT, z0, z1, tile);
          level = 'upper'; box(m, x0, x1, SPLIT, y1, z0, z1, tile);
          level = was; return;
        }
      }
      const sx = x1 - x0, sy = y1 - y0b, sz = z1 - z0;
      const g = new T.BoxGeometry(sx, sy, sz);
      const t = tile || { floor: 1.2, plaster: 2, masonry: 1.2, plank: 1 }[m];
      if (t) {
        const uv = g.attributes.uv;
        // face order px nx py ny pz nz
        const f = [[sz, sy, z0, y0b], [sz, sy, z0, y0b], [sx, sz, x0, z0], [sx, sz, x0, z0], [sx, sy, x0, y0b], [sx, sy, x0, y0b]];
        for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
          const k = i * 4 + j;
          uv.setXY(k, (uv.getX(k) * f[i][0] + f[i][2]) / t, (uv.getY(k) * f[i][1] + f[i][3]) / t);
        }
      }
      push(m, g, new T.Matrix4().makeTranslation((x0 + x1) / 2, (y0b + y1) / 2, (z0 + z1) / 2));
    }
    const at = (x, y, z, ry) => new T.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z);
    function lathe(m, prof, x, y, z, seg) {
      push(m, new T.LatheGeometry(prof.map(p => new T.Vector2(p[0], p[1])), seg || 14), at(x, y, z));
    }

    // ---------------------------------------------------------------- walls
    // A straight wall with rectangular openings; along 'x' (end walls) or 'z' (long walls).
    // Masonry core + plaster skin on the room side; cut walls get a section cap.
    function wall(o) {
      const { axis, a0, a1, t0, t1, inner, dir, top, ops, isCut } = o;
      const list = (ops || []).filter(p => p.y0 < top).sort((p, q) => p.a0 - q.a0);
      const piece = (m, b0, b1, yb, yt, s0, s1) => axis === 'x' ? box(m, b0, b1, yb, yt, s0, s1) : box(m, s0, s1, yb, yt, b0, b1);
      function run(m, b0, b1, s0, s1, capped) {
        // Slice horizontally first: the upper windows overlap the doors in plan.
        const levels = [...new Set([0, top, ...list.flatMap(p => [p.y0, Math.min(p.y1, top)])])].sort((a, b) => a - b);
        for (let i = 1; i < levels.length; i++) {
          const low = levels[i - 1], high = levels[i];
          let a = b0;
          for (const p of list) {
            if (p.y0 >= high || p.y1 <= low || p.a0 >= b1 || p.a1 <= a) continue;
            if (p.a0 > a) piece(m, a, p.a0, low, high, s0, s1);
            a = Math.min(p.a1, b1);
          }
          if (a < b1) piece(m, a, b1, low, high, s0, s1);
        }
        if (capped) piece('cut', b0, b1, top, top + .012, s0, s1);
      }
      run('masonry', a0, a1, t0, t1, isCut);
      const sk0 = Math.min(inner, inner + dir * .015), sk1 = Math.max(inner, inner + dir * .015);
      run('plaster', o.i0, o.i1, sk0, sk1, false);
    }
    const shellTop = side => cut[side] ? CUT_OUT : TOP;
    const frontOps = [OPEN.entrance, OPEN.shop, OPEN.win1, OPEN.win2];
    // street front and rear wall (along x)
    wall({ axis: 'x', a0: -W / 2 + EPS, a1: W / 2 - EPS, t0: IL, t1: L / 2 - .22, inner: IL, dir: -1, i0: -IW, i1: IW,
      top: shellTop('front'), ops: frontOps, isCut: cut.front });
    wall({ axis: 'x', a0: -W / 2 + EPS, a1: W / 2 - EPS, t0: -L / 2 + EPS, t1: -IL, inner: -IL, dir: 1, i0: -IW, i1: IW,
      top: shellTop('rear'), ops: [], isCut: cut.rear });
    // long walls (along z), between the end walls
    wall({ axis: 'z', a0: -IL, a1: IL, t0: -W / 2 + EPS, t1: -IW, inner: -IW, dir: 1, i0: -IL, i1: IL,
      top: shellTop('west'), ops: [], isCut: cut.west });
    wall({ axis: 'z', a0: -IL, a1: IL, t0: IW, t1: W / 2 - EPS, inner: IW, dir: -1, i0: -IL, i1: IL,
      top: shellTop('east'), ops: [], isCut: cut.east });

    // plinth and ground floor
    box('masonry', -W / 2 + EPS, W / 2 - EPS, -0.35, 0, -L / 2 + EPS, L / 2 - EPS);
    box('floor', -IW, IW, 0, FLOOR0, -IL, IL);

    // The transparent side is a diagram overlay, not an opening in the historic wall.
    if (cut.east) {
      const x = W / 2, pane = 2 * IL / 4;
      for (const [low, high] of [[CUT_OUT + EPS, SPLIT], [DECK, TOP - .14]]) {
        level = low < SPLIT ? 'ground' : 'upper';
        for (let i = 0; i < 4; i++) {
          const z = -IL + (i + .5) * pane;
          push('section', new T.PlaneGeometry(pane, high - low), at(x, (low + high) / 2, z, Math.PI / 2));
        }
        for (const z of [-IL, 0, IL]) box('metal', x - .04, x, low, high, z - .018, z + .018);
      }
      box('beam', IW, x, SPLIT, DECK, -IL, IL);
      box('beam', IW, x, TOP - .14, TOP, -IL, IL);
      level = 'ground';
    }

    // ground partitions (cut low so the rooms read in plan)
    function partition(x0, x1, z0, z1, top, ops) {
      const alongX = (x1 - x0) > (z1 - z0);
      const o = alongX
        ? { axis: 'x', a0: x0, a1: x1, t0: z0, t1: z1, ops }
        : { axis: 'z', a0: z0, a1: z1, t0: x0, t1: x1, ops };
      const list = (ops || []).sort((p, q) => p.a0 - q.a0);
      const piece = (m, b0, b1, yb, yt) => o.axis === 'x' ? box(m, b0, b1, yb, yt, o.t0, o.t1) : box(m, o.t0, o.t1, yb, yt, b0, b1);
      let a = o.a0;
      const base = o.base || 0;
      for (const p of list) { if (p.a0 > a) { piece('plaster', a, p.a0, top.y0, top.y1); piece('cut', a, p.a0, top.y1, top.y1 + .012); } a = p.a1; }
      if (o.a1 > a) { piece('plaster', a, o.a1, top.y0, top.y1); piece('cut', a, o.a1, top.y1, top.y1 + .012); }
      return base;
    }
    partition(PART_X[0], PART_X[1], PART_Z[0], IL, { y0: FLOOR0, y1: CUT_IN });
    partition(PART_X[0], IW, PART_Z[0], PART_Z[1], { y0: FLOOR0, y1: CUT_IN });

    // street-front joinery seen from inside (only where that wall is not cut away)
    if (!cut.front) {
      const e = OPEN.entrance, sh = OPEN.shop, zm = IL + .26;
      box('door', e.a0 + .02, e.a1 - .02, FLOOR0, e.door, zm, zm + .06);
      box('frame', e.a0, e.a1, e.door, e.door + .08, zm - .02, zm + .08);
      for (let i = 1; i < 5; i++) { const x = e.a0 + (e.a1 - e.a0) * i / 5; box('metal', x - .012, x + .012, e.door + .08, e.y1, zm + .02, zm + .04); }
      box('door', sh.a0 + .02, (sh.a0 + sh.a1) / 2 - .005, FLOOR0, sh.y1, zm, zm + .06);
      box('door', (sh.a0 + sh.a1) / 2 + .005, sh.a1 - .02, FLOOR0, sh.y1, zm, zm + .06);
      level = 'upper';
      for (const wnd of [OPEN.win1, OPEN.win2]) {
        const zf = IL + .04, b = .06;
        box('glass', wnd.a0, wnd.a1, wnd.y0, wnd.y1, zf + .03, zf + .04);
        box('frame', wnd.a0, wnd.a1, wnd.y0, wnd.y0 + b, zf, zf + .07);
        box('frame', wnd.a0, wnd.a1, wnd.y1 - b, wnd.y1, zf, zf + .07);
        box('frame', wnd.a0, wnd.a0 + b, wnd.y0, wnd.y1, zf, zf + .07);
        box('frame', wnd.a1 - b, wnd.a1, wnd.y0, wnd.y1, zf, zf + .07);
        const xm = (wnd.a0 + wnd.a1) / 2;
        box('frame', xm - .03, xm + .03, wnd.y0, wnd.y1, zf - .005, zf + .075);
        for (let r = 1; r < 3; r++) { const y = wnd.y0 + (wnd.y1 - wnd.y0) * r / 3; box('frame', wnd.a0, wnd.a1, y - .02, y + .02, zf + .01, zf + .06); }
        box('frame', wnd.a0 - .04, wnd.a1 + .04, wnd.y0 - .05, wnd.y0, zf - .06, zf + .07); // sill board
      }
      level = 'ground';
    }

    // ---------------------------------------------------------------- interpretation bands
    // Coloured floor outlines: accent = museum interpretation, warning (dashed) = conjectural use.
    function band(m, x0, x1, z0, z1, y, dash) {
      const wd = .07, h = .012, ins = .10;
      x0 += ins; x1 -= ins; z0 += ins; z1 -= ins;
      const edge = (a0, a1, fn) => {
        if (!dash) return fn(a0, a1);
        for (let a = a0; a < a1; a += .5) fn(a, Math.min(a + .3, a1));
      };
      edge(x0, x1, (a, b) => box(m, a, b, y, y + h, z0, z0 + wd));
      edge(x0, x1, (a, b) => box(m, a, b, y, y + h, z1 - wd, z1));
      edge(z0 + wd, z1 - wd, (a, b) => box(m, x0, x0 + wd, y, y + h, a, b));
      edge(z0 + wd, z1 - wd, (a, b) => box(m, x1 - wd, x1, y, y + h, a, b));
    }
    band('interp', PART_X[1], IW, PART_Z[1], IL, FLOOR0, false);       // shop
    band('interp', -IW, IW, -IL, PART_Z[0], FLOOR0, false);             // rear room

    // ---------------------------------------------------------------- ground floor contents
    // Shop room: today's ticket office (modern desk) and interpretation panels.
    box('modern', .55, 1.60, FLOOR0, 1.00, 2.70, 3.30);
    box('plank', .50, 1.65, 1.00, 1.04, 2.66, 3.34);
    function panel(z0, z1) {
      const strip = (key, start, end, low, high, a, b) => {
        const x = cut.east ? -IW + start : IW - end;
        box(key, x, x + end - start, low, high, a, b);
      };
      strip('panel', .016, .03, 1.15, 2.05, z0, z1);
      strip('interp', .03, .035, 1.15, 1.19, z0, z1);
      strip('cut', .03, .036, 1.93, 1.98, z0 + .08, z0 + (z1 - z0) * .55);
      for (let i = 0; i < 4; i++) strip('cut', .03, .036, 1.85 - i * .16, 1.875 - i * .16, z0 + .08, z1 - .08 - (i === 3 ? (z1 - z0) * .35 : 0));
    }
    panel(1.05, 2.15);
    panel(3.80, 4.60);

    // Rear room, back corner: rough stone hearth (museum interpretation; corner chosen so that it
    // stands against an uncut side wall and stays visible). Basin and latrine on the other side.
    const HS = cut.east && !cut.west ? -1 : 1;              // +1 = east (+u) side
    const ux = (a0, a1) => HS > 0 ? [IW - a1, IW - a0] : [-IW + a0, -IW + a1];
    const hb = (m, a0, a1, y0b, y1, b0, b1) => { const [p, q] = ux(a0, a1); box(m, p, q, y0b, y1, -IL + b0, -IL + b1); };
    const sideTop = cut[HS > 0 ? 'east' : 'west'] ? CUT_OUT : 2.35;
    const rearTop = cut.rear ? CUT_OUT : 2.35;
    {
      const sx = .95, sz = .85, hgt = .42;
      for (let a = 0; a < sx - .01; a += .24 + rnd() * .06) hb('hearth', a, Math.min(sx, a + .22), FLOOR0, FLOOR0 + hgt - rnd() * .07, sz - .2, sz);
      for (let b = 0; b < sz - .21; b += .22 + rnd() * .05) hb('hearth', sx - .2, sx, FLOOR0, FLOOR0 + hgt - rnd() * .07, b, Math.min(sz - .2, b + .2));
      hb('hearth', 0, sx - .2, FLOOR0, FLOOR0 + .24, 0, sz - .2);
      hb('soot', .02, sx - .22, FLOOR0 + .24, FLOOR0 + .26, .02, sz - .22);
      // rough facing stones on the two corner walls (lower part), with a soot stain fading upward
      for (let y = FLOOR0 + .24; y < Math.min(.85, Math.max(sideTop, rearTop)) - .05; y += .19) {
        const h = .17, yr = Math.min(rearTop, y + h), ys = Math.min(sideTop, y + h), m = y > .45 ? 'soot' : 'hearth';
        let a = .07 + rnd() * .1;
        if (y < rearTop - .05) for (; a < sx + .15; a += .3) hb(m, a, Math.min(sx + .2, a + .285), y, yr, 0, .05 + rnd() * .035);
        if (y < sideTop - .05) for (let b = rnd() * .12; b < sz + .15; b += .3) hb(m, 0, .05 + rnd() * .035, y, ys, b, Math.min(sz + .2, b + .285));
      }
      // stain: thin dark layers narrowing toward the top, behind/above the stones
      for (let i = 0; i < 4; i++) {
        const y0s = FLOOR0 + .24 + i * .45, w = sx + .2 - i * .18, d = sz + .2 - i * .16;
        if (y0s < rearTop - .02) hb('stain', 0, w, y0s, Math.min(rearTop, y0s + .55), 0, .02);
        if (y0s < sideTop - .02) hb('stain', 0, .02, y0s, Math.min(sideTop, y0s + .55), 0, d);
      }
    }
    // Water-collecting basin ("impluvium") and the rough latrine beside it; positions illustrative.
    {
      const [bx0, bx1] = HS > 0 ? [-IW + .20, -IW + 1.05] : [IW - 1.05, IW - .20];
      const bz0 = -IL + .25, bz1 = -IL + 1.10, k = .10, hk = FLOOR0 + .16;
      box('hearth', bx0, bx1, FLOOR0 - .02, hk, bz0, bz0 + k);
      box('hearth', bx0, bx1, FLOOR0 - .02, hk, bz1 - k, bz1);
      box('hearth', bx0, bx0 + k, FLOOR0 - .02, hk, bz0 + k, bz1 - k);
      box('hearth', bx1 - k, bx1, FLOOR0 - .02, hk, bz0 + k, bz1 - k);
      box('water', bx0 + k, bx1 - k, FLOOR0 + .06, FLOOR0 + .08, bz0 + k, bz1 - k);
      const lz0 = bz1 + .12, lz1 = lz0 + .62;
      const [l0, l1] = HS > 0 ? [-IW, -IW + .62] : [IW - .62, IW];
      const [s0, s1] = HS > 0 ? [-IW + .20, -IW + .40] : [IW - .40, IW - .20];
      box('hearth', l0, l1, FLOOR0, FLOOR0 + .44, lz0, lz1);
      box('soot', s0, s1, FLOOR0 + .44, FLOOR0 + .452, lz0 + .21, lz1 - .21);
    }
    // One interpretation panel on the rear-room wall.
    panel(-1.30, -.30);

    // ---------------------------------------------------------------- upper floor (conjectural uses)
    level = 'upper';
    const xw = -IW;    // deck and joists stop at the inner face; the west wall is cut away
    for (let z = -IL + .28; z < IL - .1; z += .55) {
      box('beam', cut.west ? xw : -W / 2 + EPS + .1, IW + .2, DECK - BOARD - BEAM, DECK - BOARD, z - .08, z + .08);
      if (cut.west) box('cut', xw - .01, xw, DECK - BOARD - BEAM, DECK - BOARD, z - .08, z + .08);
    }
    box('plank', -IW, IW, DECK - BOARD, DECK, -IL, IL);
    if (cut.west) box('cut', xw - .012, xw, DECK - BOARD, DECK, -IL, IL);
    if (cut.rear) box('cut', -IW, IW, DECK - BOARD, DECK, -IL - .012, -IL);
    if (cut.front) box('cut', -IW, IW, DECK - BOARD, DECK, IL, IL + .012);
    if (cut.east) box('cut', IW, IW + .012, DECK - BOARD, DECK, -IL, IL);
    // the two small rooms
    {
      const z0 = UP_Z[0], z1 = UP_Z[1], dx0 = -1.70, dx1 = -.90;  // doorway position illustrative
      for (const [a, b] of [[-IW, dx0], [dx1, IW]]) {
        box('plaster', a, b, DECK, CUT_UP, z0, z1);
        box('cut', a, b, CUT_UP, CUT_UP + .012, z0, z1);
      }
    }
    band('conj', -IW, IW, UP_Z[1], IL, DECK, true);   // front room: possibly for meals
    band('conj', -IW, IW, -IL, UP_Z[0], DECK, true);  // rear room: possibly for the night

    // Front upper room: today's staged table (trestles, jugs, bowls, fruit), as in the museum gallery.
    {
      const tx0 = -.85, tx1 = 1.15, tz0 = 2.45, tz1 = 3.20, th = DECK + .78;
      box('plank', tx0, tx1, th - .05, th, tz0, tz1);
      for (const x of [tx0 + .3, tx1 - .3]) {
        box('frame', x - .04, x + .04, th - .16, th - .05, tz0 + .02, tz1 - .02);
        for (const z of [tz0 + .08, tz1 - .08]) box('frame', x - .035, x + .035, DECK, th - .16, z - .035, z + .035);
        box('frame', x - .03, x + .03, DECK + .2, DECK + .25, tz0 + .08, tz1 - .08);
      }
      const jug = [[0, 0], [.08, 0], [.11, .06], [.12, .14], [.10, .22], [.07, .27], [.075, .31], [0, .31]];
      lathe('terracotta', jug, tx0 + .25, th, tz0 + .25, 14);
      lathe('glaze', jug.map(p => [p[0] * .9, p[1] * .95]), tx0 + .95, th, tz0 + .22, 14);
      lathe('glaze', jug.map(p => [p[0] * .8, p[1] * .8]), tx0 + 1.35, th, tz0 + .45, 14);
      const bowl = [[0, 0], [.05, 0], [.09, .03], [.11, .07], [.105, .07], [.085, .035], [0, .02]];
      lathe('terracotta', bowl, tx0 + .62, th, tz0 + .2, 14);
      lathe('glaze', bowl.map(p => [p[0] * .8, p[1] * .8]), tx0 + .72, th, tz0 + .5, 14);
      lathe('glaze', bowl.map(p => [p[0] * .7, p[1] * .7]), tx0 + 1.05, th, tz0 + .52, 14);
      for (let i = 0; i < 7; i++) {
        push('fruit', new T.SphereGeometry(.04, 8, 6), at(tx0 + .9 + rnd() * .95, th + .04, tz0 + .1 + rnd() * .55));
      }
      for (let i = 0; i < 9; i++) push('grape', new T.SphereGeometry(.018, 6, 4), at(tx0 + .42 + rnd() * .1, th + .02 + (i > 5 ? .02 : 0), tz0 + .5 + rnd() * .1));
    }
    // Rear upper room: kept empty apart from an interpretation panel on a stand.
    {
      const px = .2, pz = -2.4;
      box('panel', px - .5, px + .5, DECK + .75, DECK + 1.65, pz - .015, pz + .015);
      box('conj', px - .5, px + .5, DECK + .75, DECK + .79, pz + .016, pz + .026);
      box('conj', px - .5, px + .5, DECK + .75, DECK + .79, pz - .026, pz - .016);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
        const y = DECK + 1.45 - i * .15, zz = pz + s * .0175;
        box('cut', px - .42, px + .42 - (i === 3 ? .35 : 0), y, y + .025, zz - .0025, zz + .0025);
      }
      box('metal', px - .45, px - .42, DECK, DECK + .75, pz - .015, pz + .015);
      box('metal', px + .42, px + .45, DECK, DECK + .75, pz - .015, pz + .015);
      box('metal', px - .5, px + .5, DECK, DECK + .02, pz - .2, pz + .2);
    }
    level = 'ground';

    // ---------------------------------------------------------------- merge
    const group = new T.Group();
    group.name = 'house_interior';
    const meshes = { ground: [], upper: [] };
    for (const k of Object.keys(buckets)) {
      const [lv, m] = k.split('|');
      const list = buckets[k];
      let n = 0;
      list.forEach(g => { n += g.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      let o = 0;
      for (const g of list) {
        const cnt = g.attributes.position.count;
        pos.set(g.attributes.position.array, o * 3);
        nor.set(g.attributes.normal.array, o * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
        o += cnt;
        g.dispose();
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
      geo.computeBoundingSphere();
      const mesh = new T.Mesh(geo, mats[m]);
      mesh.name = 'interior_' + lv + '_' + m;
      mesh.userData.level = lv;
      mesh.userData.keep = true;   // already merged per level/material; keep for setLevel()
      group.add(mesh);
      meshes[lv].push(mesh);
    }
    // soft interior fill so the rooms read under the shell (no shadows in the shared rig)
    const warm = lin(mix(pal.paper, pal.warning, .25));
    const lamp0 = new T.PointLight(warm, .85, 7.5, 2);
    lamp0.position.set(0, 2.6, -1.2);
    const lamp1 = new T.PointLight(warm, .45, 6.5, 2);
    lamp1.position.set(0, DECK + 2.0, 1.4);
    lamp0.userData.keep = lamp1.userData.keep = true;
    lamp0.userData.level = 'ground'; lamp1.userData.level = 'upper';
    group.add(lamp0, lamp1);

    group.position.set(H.position.x, H.base - y0, H.position.z);
    group.rotation.y = YAW;
    group.userData = {
      keep: true, kind: 'museum_interpretation', parts: ['house_shop', 'house_upper'],
      cut, yaw: YAW, datumY0: y0,
      estimates: { wall: WALL, floor0: FLOOR0, deck: DECK, beam: BEAM, cutOuter: CUT_OUT, cutPartitions: CUT_IN }
    };
    if (scene) scene.add(group);

    // ---------------------------------------------------------------- pins
    const local = {
      shop: new T.Vector3(.6, 1.44, 2.05),
      rear: new T.Vector3(.2, 1.7, -2.6),
      hearth: new T.Vector3(HS * (IW - .45), FLOOR0 + .9, -IL + .4),
      water: new T.Vector3(-HS * (IW - .625), FLOOR0 + .16, -IL + .675),
      upper: new T.Vector3(0, DECK + .98, 2.75)
    };
    // Shrine: on the city (west) face of the gate. The museum page gives no exact wall position,
    // so this world point is an estimate: ≈ 2.6 m above the north-tower base, 4.5 m inside the city.
    const shrineWorld = () => new T.Vector3(-4.5, D.northTower.base - y0 + 2.6, 0);
    const pins = {};
    function refresh() {
      group.updateMatrixWorld(true);
      for (const k of Object.keys(local)) {
        pins[k] = pins[k] || new T.Vector3();
        pins[k].copy(local[k]);
        group.localToWorld(pins[k]);
      }
      pins.shrine = pins.shrine || new T.Vector3();
      pins.shrine.copy(shrineWorld());
      return pins;
    }
    refresh();

    const notes = {
      shop: { level: 'ground', part: 'house_shop', room: 'house_shop', confidence: 'museum_interpretation', facts: ['house_levels', 'house_fabric'],
        en: 'Shop room, as the museum interprets it; today the ticket office', it: 'Bottega secondo l’interpretazione del museo; oggi biglietteria' },
      rear: { level: 'ground', part: 'house_shop', room: 'house_rear_room', confidence: 'museum_interpretation', facts: ['house_levels'],
        en: 'Rear room: hearth, water basin and latrine, as described by the museum (positions illustrative)',
        it: 'Vano retrostante: focolare, raccolta dell’acqua e latrina descritti dal museo (posizioni indicative)' },
      hearth: { level: 'ground', part: 'house_shop', room: 'house_rear_room', confidence: 'museum_interpretation', facts: ['house_fabric'],
        en: 'Rough stone hearth in the corner; its date is not established', it: 'Focolare in pietra grezza nell’angolo; la datazione non è accertata' },
      upper: { level: 'upper', part: 'house_upper', room: 'house_dining_upper', confidence: 'conjectural', facts: ['house_levels', 'house_fabric'],
        en: 'Two small upper rooms, perhaps for meals and for sleeping; the table is today’s museum display',
        it: 'Due piccoli ambienti al piano superiore, forse per i pasti e per la notte; la tavola è un allestimento attuale' },
      shrine: { level: 'outside', part: 'painted_shrine', confidence: 'present_day_feature', facts: ['painted_shrine'], estimatedPosition: true,
        en: 'Shrine: a 2015 copy of Giovanni Grifo’s Madonna; the original is kept by the tower entrance',
        it: 'Edicola: copia del 2015 della Madonna di Giovanni Grifo; l’originale è nel vano d’ingresso alle torri' }
    };
    const legend = [
      { key: 'museum_interpretation', color: '#' + pal.accent.getHexString(), en: 'Museum interpretation', it: 'Interpretazione del museo' },
      { key: 'conjectural', color: '#' + pal.warning.getHexString(), en: 'Conjectural use', it: 'Uso ipotetico' },
      { key: 'section', color: '#' + C.cut.getHexString(), en: 'Cut walls; stair and roof not shown', it: 'Muri sezionati; scala e tetto non rappresentati' }
    ];

    function setLevel(which) {
      const showG = which !== 'upper', showU = which !== 'ground';
      meshes.ground.forEach(m => { m.visible = showG; });
      meshes.upper.forEach(m => { m.visible = showU; });
      lamp0.visible = showG; lamp1.visible = showU;
    }
    function dispose() {
      if (group.parent) group.parent.remove(group);
      [...meshes.ground, ...meshes.upper].forEach(m => m.geometry.dispose());
      Object.values(mats).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
    }

    return { group, pins, notes, legend, setLevel, refresh, dispose, cut, yaw: YAW, local };
  };
})(PortaSoprana, THREE);
