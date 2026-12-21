'use strict';

// The outside of S 518 as she floats in the Darsena: the hull, casing, sail, tail and propeller, plus the
// museum shelters and gangways. Main dimensions come from form.js. Details marked "est." are read from
// the 2010 and 2026 Commons photos and the 2021 orthophoto, and are not documented.
(function (S, T) {
  const F = S.form;

  S.hull = function (pal) {
    const A = F.axis, R = F.radius, C = F.casing, SL = F.sail;
    const deckY = A + R + C.rise;
    const sailTop = deckY + SL.height;
    const V = (x, y, z) => new T.Vector3(x, y, z);
    const clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp;
    const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const linear = c => c.clone().convertSRGBToLinear();
    const mix = pal.mix;
    const range = (a, b, step) => { const out = []; for (let x = a; x <= b + 1e-6; x += step) out.push(x); return out; };
    const tidy = list => list.sort((a, b) => a - b).filter((x, i, l) => i === 0 || x - l[i - 1] > 1e-4);

    const group = new T.Group();
    group.name = 'hull';
    const parts = {};
    for (const k of ['body', 'casing', 'sail', 'planes', 'masts', 'rudders', 'propeller', 'housings', 'gangways', 'fittings']) {
      parts[k] = new T.Group();
      parts[k].name = k;
      group.add(parts[k]);
    }

    // The cut keeps z >= 0 (starboard), so the interior is seen from the port side. It is kept in world
    // space for the interior builder, which clips with the same plane.
    const localCut = new T.Plane(V(0, 0, 1), 0);
    const section = localCut.clone();
    const updateWorld = group.updateMatrixWorld;
    group.updateMatrixWorld = function (force) {
      updateWorld.call(this, force);
      section.copy(localCut).applyMatrix4(this.matrixWorld);
    };

    // Materials by role, one per mode, created once.
    const roles = {};
    const paperLinear = linear(pal.paper);
    function role(name, tint, xray, o = {}) {
      const solid = new T.MeshLambertMaterial({
        color: tint ? linear(tint) : new T.Color(1, 1, 1), vertexColors: !!o.vc, side: o.map ? T.FrontSide : T.DoubleSide,
      });
      if (o.map) Object.assign(solid, { map: o.map, transparent: true, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const xr = solid.clone();
      Object.assign(xr, { transparent: true, opacity: xray, depthWrite: false });
      if (o.map) xr.alphaTest = .05;
      if (o.shell) xr.side = T.FrontSide;
      if (o.lift) xr.color.lerp(paperLinear, o.lift);
      let cut = solid;
      if (!o.noClip) {
        cut = solid.clone();
        cut.clippingPlanes = [section];
      }
      roles[name] = { solid, xray: xr, section: cut, only: o.only };
    }
    const dark = mix(pal.hull, pal.ink, .55);
    role('body', null, .18, { vc: true, shell: true });
    role('casing', null, .18, { vc: true, shell: true });
    role('sail', pal.hull, .2, { shell: true });
    role('fin', pal.hull, .45, { lift: .2 });
    role('dark', dark, .3);
    role('mast', mix(pal.hull, pal.ink, .2), .5, { lift: .15 });
    role('paper', pal.paper, .5);
    role('glass', mix(pal.blue, pal.ink, .55), .4);
    role('shelter', pal.shelter, .55, { lift: .2 });
    role('trim', pal.cream, .55, { lift: .2 });
    role('panel', mix(pal.shelter, pal.ink, .16), .5, { lift: .2 });
    role('void', mix(pal.ink, pal.hull, .25), .5);
    role('steel', pal.steel, .6, { lift: .1 });
    role('tread', mix(pal.steel, pal.ink, .3), .6, { lift: .2 });
    role('prop', mix(pal.brass, pal.hull, .35), .55, { lift: .2 });
    role('rope', mix(pal.wood, pal.cream, .45), .6);
    role('bollard', mix(pal.ink, pal.hull, .45), .6);
    role('seam', mix(pal.casing, pal.ink, .3), .18);
    role('coaming', mix(pal.hull, pal.paper, .3), .3);
    role('inner', mix(pal.paper, pal.hull, .38), 1, { only: 'section' });
    role('cut', mix(pal.hull, pal.paper, .5), 1, { only: 'section' });
    role('rim', mix(pal.paper, pal.gold, .45), 1, { only: 'section', noClip: true });

    const registry = [];
    function add(part, geometry, roleName) {
      const m = new T.Mesh(geometry, roles[roleName].solid);
      registry.push({ mesh: m, role: roleName });
      part.add(m);
      return m;
    }

    // Repeated small items (stanchions, ticks, slots, seams, posts) share one instanced draw per role.
    const unitRod = new T.CylinderGeometry(1, 1, 1, 8, 1);
    const unitDrum = new T.CylinderGeometry(1, 1, 1, 22, 1);
    const unitBox = new T.BoxGeometry(1, 1, 1);
    const unitDome = new T.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const batches = new Map();
    const tq = new T.Quaternion(), ts = V(0, 0, 0), tp = V(0, 0, 0), te = new T.Euler(), up = V(0, 1, 0), td = V(0, 0, 0);
    function batch(part, roleName, geometry) {
      const key = part.name + '|' + roleName + '|' + geometry.uuid;
      if (!batches.has(key)) batches.set(key, { part, roleName, geometry, list: [] });
      return batches.get(key).list;
    }
    function rod(part, roleName, a, b, r, geometry = unitRod) {
      td.subVectors(b, a);
      const len = td.length();
      tq.setFromUnitVectors(up, td.normalize());
      tp.addVectors(a, b).multiplyScalar(.5);
      batch(part, roleName, geometry).push(new T.Matrix4().compose(tp, tq, ts.set(r, len, r)));
    }
    function block(part, roleName, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, geometry = unitBox) {
      tq.setFromEuler(te.set(rx, ry, rz));
      batch(part, roleName, geometry).push(new T.Matrix4().compose(tp.set(x, y, z), tq, ts.set(w, h, d)));
    }
    function flush() {
      for (const b of batches.values()) {
        const m = new T.InstancedMesh(b.geometry, roles[b.roleName].solid, b.list.length);
        b.list.forEach((matrix, i) => m.setMatrixAt(i, matrix));
        m.frustumCulled = false;
        registry.push({ mesh: m, role: b.roleName });
        b.part.add(m);
      }
    }

    // A parametric grid: point(u, v, out) for every u in us and v in vs. Quads can be skipped (openings);
    // the winding is turned so normals point away from ref(p).
    function sheet(us, vs, point, o = {}) {
      const nu = us.length, nv = vs.length, count = nu * nv;
      const pos = new Float32Array(count * 3), col = o.colour ? new Float32Array(count * 3) : null;
      const uv = o.uv ? new Float32Array(count * 2) : null;
      const p = V(0, 0, 0), c = new T.Color();
      for (let i = 0; i < nu; i++) {
        for (let j = 0; j < nv; j++) {
          const k = i * nv + j;
          point(us[i], vs[j], p, i, j);
          p.toArray(pos, k * 3);
          if (col) { o.colour(p, us[i], vs[j], c); c.toArray(col, k * 3); }
          if (uv) { const [s, t] = o.uv(us[i], vs[j]); uv[k * 2] = s; uv[k * 2 + 1] = t; }
        }
      }
      const index = [], q = V(0, 0, 0);
      for (let i = 0; i < nu - 1; i++) {
        for (let j = 0; j < nv - 1; j++) {
          const a = i * nv + j, b = (i + 1) * nv + j, cc = (i + 1) * nv + j + 1, d = i * nv + j + 1;
          if (o.skip) {
            q.set(0, 0, 0);
            for (const n of [a, b, cc, d]) q.x += pos[n * 3] / 4, q.y += pos[n * 3 + 1] / 4, q.z += pos[n * 3 + 2] / 4;
            if (o.skip(q)) continue;
          }
          index.push(a, d, b, b, d, cc);
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.BufferAttribute(pos, 3));
      if (col) geometry.setAttribute('color', new T.BufferAttribute(col, 3));
      if (uv) geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
      geometry.setIndex(index);
      orient(geometry, o.ref || ((p, out) => out.set(p.x, A, 0)));
      return geometry;
    }
    function orient(geometry, ref) {
      const p = geometry.attributes.position, idx = geometry.index.array;
      const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), n = V(0, 0, 0), e = V(0, 0, 0), r = V(0, 0, 0);
      let sum = 0;
      for (let i = 0; i < idx.length; i += 3) {
        a.fromBufferAttribute(p, idx[i]);
        b.fromBufferAttribute(p, idx[i + 1]);
        c.fromBufferAttribute(p, idx[i + 2]);
        n.subVectors(b, a).cross(e.subVectors(c, a));
        a.add(b).add(c).multiplyScalar(1 / 3);
        ref(a, r);
        sum += n.dot(r.subVectors(a, r));
      }
      if (sum < 0) {
        for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
        geometry.index.needsUpdate = true;
      }
      geometry.computeVertexNormals();
    }

    // ---- Casing cross-section (est. from the photos): a flat deck 1.7 m wide, flanks that fall to a crease
    // where the casing plating meets the hull, about 46–54° from the top.
    const env = x => smooth(C.to, C.to + 1, x) * (1 - smooth(C.from - 1.2, C.from, x));
    function casingSection(x) {
      const r = S.radius(x), e = env(x), h = C.rise * e;
      const wFrac = clamp((x - C.to) / 8.1, .03, 1) ** .8;
      const w = C.width / 2 * wFrac * (1 - .55 * smooth(27.2, C.from, x));
      const top = r + h;
      const phiW = Math.atan2(w, top);
      const phiC = Math.max(phiW + .22, lerp(.8, .95, smooth(-15, 22, x)) * (.55 + .45 * wFrac));
      const lip = .012 + .023 * smooth(-16, -15, x) * (1 - smooth(21.5, 22.5, x));
      return { r, e, h, w, top, phiW, phiC, lip, rho0: Math.hypot(w, top) };
    }
    function rhoAt(c, phi) {
      const a = Math.abs(phi);
      let d;
      if (a <= c.phiW) d = c.top / Math.cos(a) - c.r;
      else if (a <= c.phiC) d = c.lip + (c.rho0 - c.r - c.lip) * (1 - (a - c.phiW) / (c.phiC - c.phiW)) ** 1.5;
      else return c.r - .03;
      return c.r + c.e * d + (c.e - 1) * .03;
    }
    const surfaceRho = (x, phi) => Math.max(S.radius(x), rhoAt(casingSection(x), phi));
    // Height of the outer surface (casing or hull) above the point (x, z).
    function casingY(x, z) {
      const az = Math.abs(z);
      let lo = 0, hi = 1.55;
      for (let i = 0; i < 36; i++) {
        const m = (lo + hi) / 2;
        if (surfaceRho(x, m) * Math.sin(m) < az) lo = m; else hi = m;
      }
      return A + surfaceRho(x, lo) * Math.cos(lo);
    }
    const deckAt = x => A + surfaceRho(x, 0);
    const rIn = x => S.radius(x) - .25;
    const inner = F.inside;

    // ---- Museum openings: holes in the top of the hull under each shelter, at the top of each stair.
    const openings = F.stairs.map(st => {
      const h = F.housings.find(k => k.id === st.id);
      const dir = Math.sign(st.bottom - st.top) || 1;
      const a = st.top - .45 * dir, b = st.top + 1.05 * dir;
      return {
        id: st.id,
        x0: Math.max(Math.min(a, b), h.from + .12), x1: Math.min(Math.max(a, b), h.to - .12),
        z0: clamp(st.z - .45, -.8, .8), z1: clamp(st.z + .45, -.8, .8),
      };
    });
    const inOpening = p => p.y > A + 1 && openings.some(o => p.x > o.x0 && p.x < o.x1 && p.z > o.z0 && p.z < o.z1);
    const openX = openings.flatMap(o => [o.x0, o.x1]);
    const openPhi = radius => openings.flatMap(o => [Math.asin(o.z0 / radius), Math.asin(o.z1 / radius)]);

    // ---- Pressure hull and outer hull, one surface sampled from S.radius: dense at the blunt nose.
    const noseX = [];
    for (let k = 0; k <= 44; k++) noseX.push(F.bow - 4.6 + 4.6 * Math.sin(Math.PI / 2 * k / 44));
    const bodyX = tidy([...noseX, ...range(F.stern + 21, F.bow - 4.6, 1), ...range(F.stern + .02, F.stern + 21, .25), F.stern, ...openX]);
    const waterPhi = Math.acos(-A / R);
    const ring = n => range(0, n, 1).map(k => -Math.PI + 2 * Math.PI * k / n);
    const bodyPhi = tidy([...ring(96), waterPhi - .02, waterPhi + .02, -waterPhi - .02, -waterPhi + .02, ...openPhi(R)]);
    const above = linear(pal.hull), below = linear(mix(pal.hull, pal.ink, .35)), sonarTint = linear(dark);
    const body = sheet(bodyX, bodyPhi, (x, phi, p) => {
      const r = S.radius(x);
      p.set(x, A + r * Math.cos(phi), r * Math.sin(phi));
    }, {
      skip: inOpening,
      colour: (p, x, phi, c) => {
        c.copy(below).lerp(above, smooth(-.04, .04, p.y));
        // Darker sonar window high on the bow (orthophoto: dark cap from about 2 m behind the stem).
        c.lerp(sonarTint, .7 * smooth(29.4, 29.9, x) * smooth(.1, .6, p.y));
      },
    });
    add(parts.body, body, 'body');

    // Inner face of the pressure hull and the cut faces, shown in section mode only.
    const innerX = tidy([...range(inner.back, inner.front, .5), ...openX]);
    add(parts.body, sheet(innerX, tidy([...ring(72), ...openPhi(R - .25)]), (x, phi, p) => {
      const r = rIn(x);
      p.set(x, A + r * Math.cos(phi), r * Math.sin(phi));
    }, { skip: inOpening, ref: (p, out) => out.set(p.x, 2 * p.y - A, 2 * p.z) }), 'inner');
    const shellX = tidy([...bodyX.filter(x => x > F.stern + .01 && x < F.bow - .01), inner.back - .001, inner.back + .001, inner.front - .001, inner.front + .001]);
    const thick = x => (x >= inner.back && x <= inner.front ? .25 : .04);
    for (const s of [1, -1]) {
      add(parts.body, sheet(shellX, [0, 1], (x, v, p) => {
        const r = S.radius(x);
        p.set(x, A + s * (r - thick(x) * (1 - v)), .003);
      }, { ref: (p, out) => out.set(p.x, p.y, 1) }), 'cut');
    }
    for (const xb of [inner.front + .05, inner.back - .05]) {
      const disc = new T.CircleGeometry(rIn(xb), 40, -Math.PI / 2, Math.PI);
      disc.rotateY(-Math.PI / 2);
      disc.translate(xb, A, 0);
      add(parts.body, disc, 'inner');
    }

    // ---- Casing: the free-flooding deck along the top.
    const casingX = tidy([
      ...range(C.to - .05, C.to + 8, .2), ...range(C.to + 8, 26, .5), ...range(26, C.from + .05, .15), ...openX,
    ]);
    const casingV = [{ k: 'tuck', s: -1 }];
    for (let i = 10; i >= 1; i--) casingV.push({ k: 'flank', s: -1, t: i / 10 });
    const deckQ = tidy([...range(-1, 1, 1 / 8), ...openings.flatMap(o => [o.z0 / (C.width / 2), o.z1 / (C.width / 2)])]);
    for (const q of deckQ) casingV.push({ k: 'deck', q });
    for (let i = 1; i <= 10; i++) casingV.push({ k: 'flank', s: 1, t: i / 10 });
    casingV.push({ k: 'tuck', s: 1 });
    const deckTint = linear(pal.casing), sideTint = linear(pal.hull), creaseTint = linear(mix(pal.hull, pal.ink, .55));
    const casing = sheet(casingX, casingV, (x, d, p) => {
      const c = casingSection(x);
      let phi, rho;
      if (d.k === 'deck') {
        phi = Math.atan2(d.q * c.w, c.top);
        rho = rhoAt(c, phi);
      } else if (d.k === 'flank') {
        phi = d.s * (c.phiW + (c.phiC - c.phiW) * d.t);
        rho = rhoAt(c, phi);
      } else {
        phi = d.s * (c.phiC + .002);
        rho = c.r - .03;
      }
      p.set(x, A + rho * Math.cos(phi), rho * Math.sin(phi));
    }, {
      skip: inOpening,
      // The shadow under the plating lip reads as the long crease line in the photos.
      colour: (p, x, d, c) => {
        c.copy(d.k === 'deck' ? deckTint : sideTint);
        if (d.k !== 'deck') c.lerp(creaseTint, (d.k === 'tuck' ? 1 : smooth(.9, 1, d.t)) * smooth(.014, .03, casingSection(x).lip));
      },
    });
    add(parts.casing, casing, 'casing');
    // The deck plate in the cut.
    const deckCutX = casingX.filter(x => env(x) > .02);
    add(parts.casing, sheet(deckCutX, [0, 1], (x, v, p) => p.set(x, deckAt(x) - .045 * (1 - v), .003),
      { ref: (p, out) => out.set(p.x, p.y, 1) }), 'cut');

    // Coaming walls round each opening, from the inner face of the pressure hull to the deck.
    for (const o of openings) {
      const edges = [
        [o.x0, o.z0, o.x1, o.z0], [o.x1, o.z0, o.x1, o.z1], [o.x1, o.z1, o.x0, o.z1], [o.x0, o.z1, o.x0, o.z0],
      ];
      for (const [xa, za, xb, zb] of edges) {
        add(parts.body, sheet(range(0, 1, 1 / 6), [0, 1], (f, v, p) => {
          const x = lerp(xa, xb, f), z = lerp(za, zb, f);
          p.set(x, lerp(A + Math.sqrt(rIn(x) ** 2 - z * z), casingY(x, z), v), z);
        }, { ref: (p, out) => out.set((o.x0 + o.x1) / 2, p.y, (o.z0 + o.z1) / 2) }), 'coaming');
      }
      // A bright rim marks the opening in the cutaway, including the forward one on the cut-away side.
      const y = deckAt((o.x0 + o.x1) / 2) + .02;
      const zc = (o.z0 + o.z1) / 2, xc = (o.x0 + o.x1) / 2;
      block(parts.body, 'rim', xc, y, o.z0, o.x1 - o.x0 + .1, .04, .05);
      block(parts.body, 'rim', xc, y, o.z1, o.x1 - o.x0 + .1, .04, .05);
      block(parts.body, 'rim', o.x0, y, zc, .05, .04, o.z1 - o.z0);
      block(parts.body, 'rim', o.x1, y, zc, .05, .04, o.z1 - o.z0);
    }

    // Transverse deck joints (est. every 2.4 m), clear of the sail and the shelters.
    const busy = x => (x > SL.from - .3 && x < SL.to + .2) || F.housings.some(h => x > h.from - .2 && x < h.to + .2);
    for (let x = -24; x < 27; x += 2.4) {
      if (busy(x)) continue;
      const c = casingSection(x);
      block(parts.casing, 'seam', x, deckAt(x) + .004, 0, .035, .01, 2 * c.w);
    }
    // Limber slots: one row along the upper bow, both sides (2010 and 2026 photos).
    for (let i = 0; i < 16; i++) {
      const x = 29 - i * .5;
      for (const s of [1, -1]) {
        const phi = s * .63, rho = surfaceRho(x, phi) + .004;
        block(parts.casing, 'dark', x, A + rho * Math.cos(phi), rho * Math.sin(phi), .32, .02, .075, phi);
      }
    }
    // Draught marks on the stem, every 20 cm, longer every metre.
    function stemX(y, z) {
      const need = Math.hypot(y - A, z);
      let lo = F.bow - 4.6, hi = F.bow;
      for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (S.radius(m) > need) lo = m; else hi = m; }
      return lo;
    }
    for (let k = 1; k <= 15; k++) {
      const y = k * .2, long = k % 5 === 0;
      for (const s of [1, -1]) {
        const x = stemX(y, .32), r = S.radius(x), yy = y - A;
        const zs = Math.sqrt(Math.max(1e-6, r * r - yy * yy));
        const dzdx = r * (S.radius(x + .01) - S.radius(x - .01)) / .02 / zs;
        const yaw = Math.atan2(-s * dzdx, 1);
        block(parts.fittings, 'paper', x, y, s * zs, long ? .42 : .24, .04, .02, 0, yaw);
      }
    }
    // Hydrophone fairings: six fins on the upper sides, three per side (RESEARCH: six MD100S hydrophones).
    // Positions are read from the photos and the orthophoto (est.); the forward pair is the raised
    // "box" seen on the bow casing.
    const fins = [{ x: 28.3, L: 2.0, H: 1.2, t: .34 }, { x: 1.5, L: 1.3, H: .85, t: .24 }, { x: -20.3, L: 1.3, H: .85, t: .24 }];
    const finPins = [];
    for (const f of fins) {
      for (const s of [1, -1]) {
        const z = s * (1.3 - f.t / 2), base = casingY(f.x, z) - .35, top = casingY(f.x, z) + f.H, hh = top - base, rr = Math.min(.45, f.L / 2);
        const shape = new T.Shape();
        shape.moveTo(-f.L / 2, 0);
        shape.lineTo(f.L / 2, 0);
        shape.lineTo(f.L / 2, hh - rr);
        shape.quadraticCurveTo(f.L / 2, hh, f.L / 2 - rr, hh);
        shape.lineTo(-f.L / 2 + rr, hh);
        shape.quadraticCurveTo(-f.L / 2, hh, -f.L / 2, hh - rr);
        shape.closePath();
        const g = new T.ExtrudeGeometry(shape, { depth: f.t - .08, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 2, curveSegments: 6 });
        g.translate(f.x, base, z - (f.t - .08) / 2);
        add(parts.fittings, g, 'fin');
        if (s < 0) finPins.push(V(f.x, top, z));
      }
    }
    // Two drum-shaped mushroom vents on the aft casing, nearly touching and slightly staggered
    // (2026 photos: about 1.2 m across, tops about 1.1 m above the deck; est.).
    for (const [x, z] of [[-23.4, .18], [-24.7, -.18]]) {
      const y = deckAt(x) - .25, top = deckAt(x) + 1.12;
      rod(parts.fittings, 'fin', V(x, y, z), V(x, top - .14, z), .58, unitDrum);
      rod(parts.fittings, 'mast', V(x, y + .55, z), V(x, y + .6, z), .595, unitDrum);
      block(parts.fittings, 'fin', x, top - .14, z, .58, .14, .58, 0, 0, 0, unitDome);
    }
    // Mooring bollards on the casing.
    const deckBollards = [-26.2, -2.2, 26.9];
    for (const x of deckBollards) {
      for (const dx of [-.22, .22]) {
        const y = deckAt(x + dx);
        rod(parts.fittings, 'bollard', V(x + dx, y - .1, 0), V(x + dx, y + .32, 0), .09, unitDrum);
        rod(parts.fittings, 'bollard', V(x + dx, y + .3, 0), V(x + dx, y + .36, 0), .13, unitDrum);
      }
    }

    // ---- Sail. Profile from the photos: vertical leading edge with a rounded top corner, a trailing edge
    // raked forward about 0.7 m, the top a little narrower; plan from the orthophoto with a rounded nose
    // and a tapered tail.
    const sailFront = y => {
      const yc = sailTop - .5;
      return y > yc ? SL.to - (.5 - Math.sqrt(Math.max(0, .25 - (y - yc) ** 2))) : SL.to;
    };
    const sailLevel = y => clamp((y - deckY) / SL.height, 0, 1);
    const sailAft = y => SL.from + .73 * sailLevel(y);
    const tailEnd = (SL.from + SL.to) / 2;
    function sailHalf(x, y) {
      const l = sailLevel(y), xa = sailAft(y), xf = sailFront(y);
      if (x < xa || x > xf) return 0;
      const d = xf - x, nose = d < 1.25 ? Math.sqrt(Math.max(0, 1 - (1 - d / 1.25) ** 2)) : 1;
      const t = clamp((x - xa) / (tailEnd - xa), 0, 1);
      const tail = .14 + .86 * Math.sin(t * Math.PI / 2) ** 1.1;
      const s = clamp((y - (sailTop - .12)) / .12, 0, 1);
      return Math.max(0, SL.width / 2 * nose * tail * (1 - .07 * l) - .12 * (1 - Math.sqrt(1 - s * s)));
    }
    const sailYs = tidy([deckY - .35, ...range(deckY, sailTop - .55, .4), ...range(0, 10, 1).map(k => sailTop - .5 + .5 * Math.sin(Math.PI / 2 * k / 10))]);
    const sailTheta = ring(72).map(t => t + Math.PI);
    const sailPoint = (y, th, p) => {
      const xa = sailAft(y), xf = sailFront(y), x = xa + (xf - xa) * (1 + Math.cos(th)) / 2;
      const sn = Math.sin(th);
      p.set(x, y, (Math.abs(sn) < 1e-9 ? 0 : Math.sign(sn)) * sailHalf(x, y));
    };
    add(parts.sail, sheet(sailYs, sailTheta, sailPoint, { ref: (p, out) => out.set(p.x, p.y, 0) }), 'sail');
    const topCentre = V((sailAft(sailTop) + sailFront(sailTop)) / 2, sailTop, 0);
    add(parts.sail, sheet([0, 1], sailTheta, (f, th, p) => {
      sailPoint(sailTop, th, p);
      p.lerp(topCentre, f);
    }, { ref: (p, out) => out.set(p.x, p.y - 1, p.z) }), 'sail');
    // A thin plate across the aft top, overhanging the raked trailing edge (photos).
    {
      const xaTop = sailAft(sailTop), y = sailTop - .13, pts = [];
      for (let x = 5; x >= 1.8 - 1e-6; x -= .2) {
        pts.push([x, x >= xaTop + .05 ? sailHalf(x, y) + .03 : lerp(.15, sailHalf(xaTop + .05, y) + .03, (x - 1.8) / (xaTop + .05 - 1.8))]);
      }
      const shape = new T.Shape();
      pts.forEach(([x, z], i) => (i ? shape.lineTo(x, z) : shape.moveTo(x, z)));
      for (let i = pts.length - 1; i >= 0; i--) shape.lineTo(pts[i][0], -pts[i][1]);
      shape.closePath();
      const g = new T.ExtrudeGeometry(shape, { depth: .14, bevelEnabled: false });
      g.rotateX(Math.PI / 2);
      g.translate(0, sailTop + .02, 0);
      add(parts.sail, g, 'sail');
    }
    // Bridge cockpit near the front of the top, with a small windscreen, and windows at the front.
    {
      const width = 2 * sailHalf(9.9, sailTop - .13) - .3;
      block(parts.sail, 'void', 9.85, sailTop + .006, 0, 1.0, .02, width);
      block(parts.sail, 'glass', 10.48, sailTop + .14, 0, .04, .28, width * .9, 0, 0, .28);
      for (const x of [10.05, 10.5]) {
        for (const s of [1, -1]) {
          const y = sailTop - .42, z = sailHalf(x, y);
          const slope = (sailHalf(x + .05, y) - sailHalf(x - .05, y)) / .1;
          block(parts.sail, 'glass', x, y, s * (z + .006), .26, .15, .02, 0, Math.atan2(-s * slope, 1));
        }
      }
    }
    // "518" in white on both sides: aft half of the sail, upper middle (2026 photo), squared digits.
    {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 256;
      const g = canvas.getContext('2d');
      g.fillStyle = '#' + pal.paper.getHexString();
      const w = 138, h = 222, t = 36, top = 17;
      const seg = (x, k) => {
        const half = h / 2 + t / 2, mid = top + h / 2 - t / 2;
        const rects = {
          a: [x, top, w, t], b: [x + w - t, top, t, half], c: [x + w - t, mid, t, half], d: [x, top + h - t, w, t],
          e: [x, mid, t, half], f: [x, top, t, half], g: [x, mid, w, t],
        };
        for (const s of k) g.fillRect(...rects[s]);
      };
      seg(22, 'afgcd');
      g.fillRect(22 + 166 + w / 2 - t / 2, top, t, h);
      g.fillRect(22 + 166 + w / 2 - t / 2 - 34, top, 34, t);
      seg(22 + 332, 'abcdefg');
      const map = new T.CanvasTexture(canvas);
      map.encoding = T.sRGBEncoding;
      map.anisotropy = 4;
      role('decal', null, .35, { map });
      const xc = 6.2, yc = deckY + 1.8, dw = 2.2, dh = 1.1;
      for (const s of [1, -1]) {
        add(parts.sail, sheet(range(0, 1, 1 / 14), range(0, 1, 1 / 4), (u, v, p) => {
          const x = xc - dw / 2 + dw * u, y = yc - dh / 2 + dh * v;
          p.set(x, y, s * (sailHalf(x, y) + .012));
        }, { uv: (u, v) => [s > 0 ? u : 1 - u, v], ref: (p, out) => out.set(p.x, p.y, 0) }), 'decal');
      }
    }
    // Fairwater planes on the sail: about half its height (photos; form gives the stock and span).
    const planeY = deckY + 2.1;
    const planeRoot = sailHalf(SL.planeX, planeY);
    for (const s of [1, -1]) {
      const z0 = s * (planeRoot - .08), z1 = s * (planeRoot + SL.planeSpan), k = s * .25, j = s * .3;
      const shape = new T.Shape();
      shape.moveTo(10.2, z0);
      shape.lineTo(9.55, z1 - k);
      shape.quadraticCurveTo(9.4, z1, 9.05, z1);
      shape.lineTo(8.35, z1);
      shape.quadraticCurveTo(8.0, z1, 8.0, z1 - j);
      shape.lineTo(7.9, z0);
      shape.closePath();
      const g = new T.ExtrudeGeometry(shape, { depth: .08, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 2, curveSegments: 6 });
      g.rotateX(Math.PI / 2);
      g.translate(0, planeY + .04, 0);
      add(parts.planes, g, 'fin');
    }

    // Masts from the sail top, at form x and rise (est. heads from the photos).
    const mastTop = {};
    for (const m of F.masts) {
      const yTop = sailTop + m.rise;
      mastTop[m.id] = V(m.x, yTop, 0);
      rod(parts.masts, 'mast', V(m.x, sailTop - .2, 0), V(m.x, yTop, 0), m.r, unitDrum);
      rod(parts.masts, 'mast', V(m.x, sailTop, 0), V(m.x, sailTop + .12, 0), m.r + .07, unitDrum);
      if (m.id === 'search') {
        rod(parts.masts, 'mast', V(m.x, yTop - .5, 0), V(m.x, yTop + .02, 0), m.r * .75, unitDrum);
        block(parts.masts, 'glass', m.x + m.r * .7, yTop - .22, 0, .04, .12, .12);
      } else if (m.id === 'attack') {
        rod(parts.masts, 'mast', V(m.x, yTop - .02, 0), V(m.x, yTop + .3, 0), .055, unitDrum);
      } else if (m.id === 'snort') {
        rod(parts.masts, 'mast', V(m.x, yTop, 0), V(m.x, yTop + .22, 0), .3, unitDrum);
        block(parts.masts, 'mast', m.x, yTop + .22, 0, .3, .1, .3, 0, 0, 0, unitDome);
      } else if (m.id === 'radar') {
        rod(parts.masts, 'mast', V(m.x + .05, yTop - .05, 0), V(m.x - .75, yTop - .05, 0), .05, unitDrum);
        block(parts.masts, 'mast', m.x - .78, yTop - .05, 0, .16, .16, .16, 0, 0, 0, unitDome);
        block(parts.masts, 'mast', m.x - .78, yTop - .05, 0, .16, .16, .16, Math.PI, 0, 0, unitDome);
      }
    }

    // ---- Tail: cruciform rudders and stern planes (upper fin from the 2026 photo; the rest est. alike).
    const tail = [{ k: 0, span: 3.2 }, { k: 1, span: 3.3 }, { k: 2, span: 3.1 }, { k: 3, span: 3.3 }];
    for (const t of tail) {
      const S2 = t.span, shape = new T.Shape();
      shape.moveTo(-28.1, 0);
      shape.lineTo(-28.85, S2 - .45);
      shape.quadraticCurveTo(-28.9, S2, -29.35, S2);
      shape.lineTo(-30.75, S2);
      shape.quadraticCurveTo(-30.85, S2, -30.85, S2 - .1);
      shape.lineTo(-30.85, 0);
      shape.closePath();
      const g = new T.ExtrudeGeometry(shape, { depth: .24, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 2, curveSegments: 6 });
      g.translate(0, 0, -.12);
      g.rotateX(t.k * Math.PI / 2);
      g.translate(0, A, 0);
      add(parts.rudders, g, 'fin');
    }
    // Draught ticks on the trailing edge of the upper fin (2010 and 2026 photos).
    for (let y = .6; y < 2.9; y += .2) {
      for (const s of [1, -1]) block(parts.rudders, 'paper', -30.66, y, s * .175, .2, .035, .012);
    }

    // ---- Propeller: seven skewed blades on a hub, behind the shaft fairing.
    {
      const P = F.propeller, hubR = .46, rootR = .38, pitch = 3.6, pos = [], index = [];
      const ns = 12, nc = 8;
      for (let b = 0; b < P.blades; b++) {
        const base = pos.length / 3, theta0 = b * 2 * Math.PI / P.blades;
        for (let i = 0; i <= ns; i++) {
          const s = i / ns, rho = rootR + (P.r - rootR) * s;
          const half = .55 * Math.sin(Math.PI * (.18 + .82 * s)) ** .6;
          const beta = Math.atan(pitch / (2 * Math.PI * rho));
          for (let j = 0; j <= nc; j++) {
            const l = (j / nc * 2 - 1) * half;
            const th = theta0 + .45 * s * s + l * Math.cos(beta) / rho;
            pos.push(P.x + l * Math.sin(beta) - .12 * s, A + rho * Math.cos(th), rho * Math.sin(th));
          }
        }
        for (let i = 0; i < ns; i++) {
          for (let j = 0; j < nc; j++) {
            const a = base + i * (nc + 1) + j, c = a + nc + 1;
            index.push(a, c, a + 1, a + 1, c, c + 1);
          }
        }
      }
      const blades = new T.BufferGeometry();
      blades.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      blades.setIndex(index);
      blades.computeVertexNormals();
      add(parts.propeller, blades, 'prop');
      const hub = new T.CylinderGeometry(hubR, hubR - .04, .65, 28);
      hub.rotateZ(Math.PI / 2);
      hub.translate(P.x - .025, A, 0);
      add(parts.propeller, hub, 'prop');
      const cap = new T.LatheGeometry(range(0, 1, 1 / 10).map(t => new T.Vector2(hubR * Math.sqrt(1 - t * t), .65 * t)), 28);
      cap.rotateZ(Math.PI / 2);
      cap.translate(P.x - .35, A, 0);
      add(parts.propeller, cap, 'prop');
    }

    // ---- Museum shelters on the casing, with the gangways to the quay.
    const housingPins = {};
    for (const h of F.housings) {
      const L = h.to - h.from, H = h.height, W = h.width, low = .3 * H, slope = .55 * L, y0 = -.45;
      const forward = h.slope === 'forward';
      // Roof height above the deck at local position u (0 at h.from).
      const roof = u => {
        const d = forward ? L - u : u;
        return d >= slope ? H : low + (H - low) * d / slope;
      };
      const outline = forward
        ? [[0, y0], [L, y0], [L, low], [L - slope, H], [0, H]]
        : [[0, y0], [L, y0], [L, H], [slope, H], [0, low]];
      const shape = new T.Shape(outline.map(([u, v]) => new T.Vector2(u, v)));
      const g = new T.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false });
      const base = deckAt((h.from + h.to) / 2);
      g.translate(h.from, base, h.z - W / 2);
      add(parts.housings, g, 'shelter');
      housingPins[h.id] = V((h.from + h.to) / 2, base + H + .1, h.z);
      // Trim along the roof edges and the corners, panel seams on the sides.
      const roofLine = forward ? [[0, H], [L - slope, H], [L, low]] : [[0, low], [slope, H], [L, H]];
      for (const s of [1, -1]) {
        const z = h.z + s * (W / 2 + .01);
        for (let i = 0; i < roofLine.length - 1; i++) {
          const [ua, va] = roofLine[i], [ub, vb] = roofLine[i + 1];
          rod(parts.housings, 'trim', V(h.from + ua, base + va, z), V(h.from + ub, base + vb, z), .035);
        }
        for (const u of [0, L]) rod(parts.housings, 'trim', V(h.from + u, base, z), V(h.from + u, base + roof(u), z), .035);
        for (let u = .95; u < L - .3; u += .95) block(parts.housings, 'panel', h.from + u, base + roof(u) / 2, z + s * .005, .025, roof(u) - .05, .01);
      }
      for (const u of [0, L]) rod(parts.housings, 'trim', V(h.from + u, base + roof(u), h.z - W / 2), V(h.from + u, base + roof(u), h.z + W / 2), .035);
      // Door on the end facing the gangway if that end is tall; otherwise on the quay side past the slope.
      const gw = F.gangways.find(k => k.id === h.id);
      const gx = (gw.from + gw.to) / 2, atStart = gx < (h.from + h.to) / 2;
      const endU = atStart ? 0 : L;
      if (roof(endU) > 2.1) {
        const dh = Math.min(2.0, roof(endU) - .15), x = h.from + endU + (atStart ? -.012 : .012);
        block(parts.housings, 'void', x, base + dh / 2, h.z + .1, .03, dh, .95);
        block(parts.housings, 'trim', x, base + dh + .03, h.z + .1, .04, .06, 1.05);
      } else {
        const u = atStart ? slope + .6 : L - slope - .6, dh = Math.min(2.0, roof(u) - .15), z = h.z + W / 2 + .012;
        block(parts.housings, 'void', h.from + u, base + dh / 2, z, .95, dh, .03);
        block(parts.housings, 'trim', h.from + u, base + dh + .03, z, 1.05, .06, .04);
      }
    }
    // Gangways: steel bridges from the hull across to the quay face (plan from the orthophoto).
    for (const gw of F.gangways) {
      const x = (gw.from + gw.to) / 2, W = Math.max(1.1, gw.to - gw.from - .2);
      const a = V(x, deckAt(x) + .08, .95), b = V(x, F.quay.top + .06, F.quay.face + .45);
      const dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dy, dz), tilt = Math.atan2(-dy, dz);
      const at = f => a.clone().lerp(b, f);
      const mid = at(.5);
      block(parts.gangways, 'tread', x, mid.y, mid.z, W, .06, L, tilt);
      for (const s of [1, -1]) {
        block(parts.gangways, 'steel', x + s * W / 2, mid.y - .06, mid.z, .06, .22, L, tilt);
        const n = Math.max(3, Math.round(L / 1.0));
        for (let i = 0; i <= n; i++) {
          const p = at(i / n).setX(x + s * W / 2);
          rod(parts.gangways, 'steel', p, p.clone().setY(p.y + 1.05), .025);
        }
        for (const hgt of [1.05, .55]) {
          rod(parts.gangways, 'steel', at(0).setX(x + s * W / 2).setY(a.y + hgt), at(1).setX(x + s * W / 2).setY(b.y + hgt), .022);
        }
      }
      block(parts.gangways, 'tread', x, a.y - .02, a.z - .2, W, .05, .5);
      block(parts.gangways, 'tread', x, b.y - .02, b.z + .2, W, .05, .6);
    }

    // Deck railing between the shelters, on both sides; it bends out round the sail.
    {
      const aft = F.housings.find(h => h.id === 'aft'), fwd = F.housings.find(h => h.id === 'forward');
      const fg = F.gangways.find(g => g.id === 'forward');
      const sailWide = x => {
        let m = 0;
        for (let dx = -.6; dx <= .6; dx += .3) m = Math.max(m, sailHalf(x + dx, deckY + .3));
        return m;
      };
      for (const s of [1, -1]) {
        let prev = null;
        for (let x = aft.to + .3; x <= fwd.from - .3 + 1e-6; x += (fwd.from - aft.to - .6) / 20) {
          if (s > 0 && x > fg.from - .2 && x < fg.to + .2) { prev = null; continue; }
          const z = s * Math.max(.8, sailWide(x) + .3), y = casingY(x, z);
          const foot = V(x, y - .05, z), head = V(x, y + 1.0, z);
          rod(parts.fittings, 'steel', foot, head, .025);
          if (prev) {
            rod(parts.fittings, 'steel', prev.head, head, .018);
            rod(parts.fittings, 'steel', prev.head.clone().setY(prev.head.y - .5), head.clone().setY(head.y - .5), .015);
          }
          prev = { head };
        }
      }
    }

    // Mooring: rigid white struts from the hull to the quay (orthophoto) and a few lines to quay bollards.
    const quayZ = F.quay.face, quayY = F.quay.top;
    for (const [hx, ends] of [[-6.5, [-6.2, -15.9]], [24.6, [24.1, 33.6]]]) {
      const hy = 1.1, hz = Math.sqrt(R * R - (hy - A) ** 2) + .03;
      block(parts.fittings, 'steel', hx, hy, hz, .5, .5, .06);
      for (const qx of ends) {
        rod(parts.fittings, 'steel', V(hx, hy, hz + .02), V(qx, quayY + .12, quayZ + .3), .1);
        block(parts.fittings, 'steel', qx, quayY + .05, quayZ + .3, .5, .1, .5);
      }
    }
    const ropes = [[deckBollards[0], -35.5], [deckBollards[1], -4.5], [deckBollards[2], 35.5]];
    for (const [hx, qx] of ropes) {
      const a = V(hx, deckAt(hx) + .25, 0), b = V(qx, quayY + .4, quayZ + .7), pts = [];
      const sag = .04 * a.distanceTo(b);
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        pts.push(a.clone().lerp(b, t).setY(lerp(a.y, b.y, t) - sag * 4 * t * (1 - t)));
      }
      add(parts.fittings, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .035, 6, false), 'rope');
      rod(parts.fittings, 'bollard', V(qx, quayY - .05, quayZ + .7), V(qx, quayY + .45, quayZ + .7), .16, unitDrum);
      rod(parts.fittings, 'bollard', V(qx, quayY + .42, quayZ + .7), V(qx, quayY + .52, quayZ + .7), .23, unitDrum);
    }

    flush();

    let mode = 'solid';
    function setMode(next) {
      mode = roles.body[next] ? next : 'solid';
      for (const { mesh, role: r } of registry) {
        const spec = roles[r];
        mesh.visible = !spec.only || spec.only === mode;
        mesh.material = spec[mode];
      }
    }
    setMode('solid');

    const pins = {
      sail: V((SL.from + SL.to) / 2, sailTop + .15, 0),
      planes: V(8.9, planeY + .1, -(planeRoot + SL.planeSpan - .2)),
      masts: mastTop.search.clone().setY(mastTop.search.y + .1),
      sonar: V(30.6, A + S.radius(30.6) + .05, 0),
      hydrophones: finPins[0],
      rudder: V(-30.1, A + tail[0].span + .05, 0),
      propeller: V(F.propeller.x, A + F.propeller.r * .85, 0),
      aftHousing: housingPins.aft,
      forwardHousing: housingPins.forward,
      waterline: V(-4, 0, -Math.sqrt(R * R - A * A)),
      casing: V(20, deckAt(20) + .02, 0),
      bow: V(31.2, 1.6, 0),
      stern: V(C.to, deckAt(C.to + .5), 0),
    };

    return { group, parts, section, setMode, pins, get mode() { return mode; } };
  };
})(Sauro, THREE);
