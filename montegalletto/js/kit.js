'use strict';
/* Modelling kit: Ligurian IBL & sky, procedural plaster/rock/wood textures, geometry helpers,
   static mesh baking, commuters, sheaves, and Genoa architectural props (Castello d'Albertis, palazzi, rubber tyres). */
(function () {
  const T = THREE;

  /* ---------- image-based lighting (Ligurian morning) ---------- */
  MG.setupEnv = function (renderer) {
    const pm = new T.PMREMGenerator(renderer);
    const s = new T.Scene();
    const g = new T.SphereGeometry(50, 32, 16), p = g.attributes.position, col = new Float32Array(p.count * 3);
    const hor = MG.lin(0xebf1f4), zen = MG.lin(0x7ea6c8), gnd = MG.lin(0x8e8374), c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / 50;
      if (t >= 0) c.copy(hor).lerp(zen, Math.pow(t, 0.55));
      else c.copy(hor).lerp(gnd, Math.min(1, -t * 3));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const sm = new T.MeshBasicMaterial(); sm.color.setRGB(15, 13.5, 11);
    const sun = new T.Mesh(new T.SphereGeometry(4, 16, 12), sm);
    sun.position.set(18, 42, 28).normalize().multiplyScalar(44); s.add(sun);
    MG.envTex = pm.fromScene(s, 0.035).texture;
    pm.dispose();
  };

  MG.sky = function (scene, fogHex, zenHex) {
    const radius = 250; // Inside the tour camera's far plane, even when zoomed out.
    const g = new T.SphereGeometry(radius, 40, 20), p = g.attributes.position, col = new Float32Array(p.count * 3);
    const hor = MG.lin(fogHex), zen = MG.lin(zenHex === undefined ? 0x82a7c7 : zenHex), c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / radius;
      c.copy(hor); if (t > 0.02) c.lerp(zen, MG.smooth(0.02, 0.62, t));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    m.renderOrder = -10; m.frustumCulled = false; scene.add(m);
    if (MG.envTex) scene.environment = MG.envTex;
    return m;
  };

  MG.sun = function (scene, pos, box, far, intensity) {
    scene.add(new T.HemisphereLight(0xedf5fa, 0x918574, 0.28));
    const sun = new T.DirectionalLight(0xfff1d6, intensity || 1.1);
    sun.position.set(pos[0], pos[1], pos[2]); sun.castShadow = true;
    const ms = window.innerWidth <= 860 ? 1024 : 2048; sun.shadow.mapSize.set(ms, ms);
    const sc = sun.shadow.camera;
    sc.left = box[0]; sc.right = box[1]; sc.bottom = box[2]; sc.top = box[3]; sc.near = 4; sc.far = far || 140;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; sun.shadow.radius = 2.5;
    scene.add(sun);
    return sun;
  };

  /* ---------- materials & procedural textures ---------- */
  MG.paint = (hex, o) => {
    const m = new T.MeshPhysicalMaterial(Object.assign({ roughness: 0.45, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.8 }, o || {}));
    m.color.copy(MG.lin(hex)); return m;
  };
  MG.glass = (hex, opacity) => {
    const m = new T.MeshStandardMaterial({ roughness: 0.06, metalness: 0.25, transparent: true, opacity: opacity === undefined ? 0.38 : opacity, envMapIntensity: 1.5 });
    m.color.copy(MG.lin(hex === undefined ? 0x1d2b36 : hex)); return m;
  };
  MG.pane = (hex) => {
    const m = new T.MeshStandardMaterial({ roughness: 0.08, metalness: 0.5, envMapIntensity: 1.4 });
    m.color.copy(MG.lin(hex === undefined ? 0x263847 : hex)); return m;
  };

  MG.rockTex = (seed, hexBase, strata) => {
    const base = new T.Color(hexBase === undefined ? 0x6b645b : hexBase);
    const t = MG.canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#' + base.getHexString(); g.fillRect(0, 0, w, h);
      const r = MG.rng(seed || 17);
      if (strata !== false) {
        for (let y = 0; y < h; y += 14 + Math.floor(r() * 18)) {
          g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,' + (0.04 + r() * 0.09) + ')' : 'rgba(255,248,235,' + (0.03 + r() * 0.06) + ')';
          g.beginPath(); g.moveTo(0, y);
          g.bezierCurveTo(w * 0.33, y + (r() - 0.5) * 18, w * 0.66, y + (r() - 0.5) * 18, w, y + (r() - 0.5) * 10);
          g.lineTo(w, y + 18); g.lineTo(0, y + 18); g.closePath(); g.fill();
        }
      }
      for (let i = 0; i < 6500; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.06)';
        g.fillRect(r() * w, r() * h, 2 + r() * 5, 1 + r() * 4);
      }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  };

  MG.concreteTex = (seed, hexBase, tiles) => {
    const base = new T.Color(hexBase === undefined ? 0x99978f : hexBase);
    const t = MG.canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#' + base.getHexString(); g.fillRect(0, 0, w, h);
      const r = MG.rng(seed || 31);
      for (let i = 0; i < 5000; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.05)';
        g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3);
      }
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2;
      const n = tiles || 4;
      for (let i = 0; i <= n; i++) {
        g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.stroke();
        g.beginPath(); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke();
      }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  };

  MG.grainTex = (hex, planks) => {
    const base = new T.Color(hex);
    const t = MG.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#' + base.getHexString(); g.fillRect(0, 0, w, h);
      const r = MG.rng(hex & 0xffff);
      for (let i = 0; i < 200; i++) {
        const y = r() * h;
        g.strokeStyle = r() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.05)';
        g.lineWidth = 0.6 + r() * 1.4;
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 4); g.stroke();
      }
      if (planks) { g.fillStyle = 'rgba(0,0,0,.38)'; for (let y = 0; y < h; y += h / planks) g.fillRect(0, y, w, 2); }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  };

  /* ---------- geometry helpers ---------- */
  MG.rboxGeo = (w, h, d, r, axis) => {
    r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 5 });
    g.translate(0, 0, -d / 2);
    if (axis === 'x') g.rotateY(Math.PI / 2);
    if (axis === 'y') g.rotateX(Math.PI / 2);
    return g;
  };
  MG.rbox = (w, h, d, r, axis, mat, parent, x, y, z, sh) => MG.mesh(MG.rboxGeo(w, h, d, r, axis), mat, parent, x, y, z, sh);

  MG.tube = (pts, r, mat, parent, sh, seg) => {
    const v = pts.map((p) => new T.Vector3(p[0], p[1], p[2]));
    const c = v.length > 2 ? new T.CatmullRomCurve3(v, false, 'centripetal') : new T.LineCurve3(v[0], v[1]);
    return MG.mesh(new T.TubeGeometry(c, v.length > 2 ? v.length * 6 : 1, r, seg || 8, false), mat, parent, 0, 0, 0, sh);
  };

  MG.latheGeo = (prof, seg, axis) => {
    const g = new T.LatheGeometry(prof.map((p) => new T.Vector2(p[0], p[1])), seg || 28);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    if (axis === 'x') g.rotateZ(-Math.PI / 2);
    return g;
  };

  /* ---------- merge static meshes by material ---------- */
  MG.bake = function (root) {
    root.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(root.matrixWorld).invert(), buckets = new Map(), gone = [];
    (function walk(o) {
      if (o !== root && o.userData.dyn) return;
      if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.userData.keep) {
        let b = buckets.get(o.material);
        if (!b) buckets.set(o.material, b = { list: [], cast: false, recv: false, order: o.renderOrder });
        b.list.push(o); b.cast = b.cast || o.castShadow; b.recv = b.recv || o.receiveShadow; gone.push(o);
        return;
      }
      o.children.slice().forEach(walk);
    })(root);
    const v = new T.Vector3(), nm = new T.Matrix3(), mx = new T.Matrix4();
    buckets.forEach((b, mat) => {
      let n = 0;
      const parts = b.list.map((m) => { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; n += g.attributes.position.count; return [g, m.matrixWorld]; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = mat.vertexColors ? new Float32Array(n * 3) : null;
      let o = 0;
      parts.forEach(([g, mw], pi) => {
        const vc = b.list[pi].userData.vc;
        mx.multiplyMatrices(inv, mw); nm.getNormalMatrix(mx);
        const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, Cattr = g.attributes.color;
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(mx); pos[(o + i) * 3] = v.x; pos[(o + i) * 3 + 1] = v.y; pos[(o + i) * 3 + 2] = v.z;
          if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(o + i) * 3] = v.x; nor[(o + i) * 3 + 1] = v.y; nor[(o + i) * 3 + 2] = v.z; }
          if (U) { uv[(o + i) * 2] = U.getX(i); uv[(o + i) * 2 + 1] = U.getY(i); }
          if (col) {
            if (Cattr) { col[(o + i) * 3] = Cattr.getX(i); col[(o + i) * 3 + 1] = Cattr.getY(i); col[(o + i) * 3 + 2] = Cattr.getZ(i); }
            else { col[(o + i) * 3] = vc ? vc.r : 1; col[(o + i) * 3 + 1] = vc ? vc.g : 1; col[(o + i) * 3 + 2] = vc ? vc.b : 1; }
          }
        }
        o += P.count;
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      if (col) g.setAttribute('color', new T.BufferAttribute(col, 3));
      const mesh = new T.Mesh(g, mat); mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; mesh.renderOrder = b.order;
      mesh.userData.keep = true; root.add(mesh);
    });
    gone.forEach((m) => { if (m.parent) m.parent.remove(m); });
    return root;
  };

  /* ---------- stylized people ---------- */
  const HAIR = [0x2b2019, 0x4a3524, 0x15130f, 0x7c5c34, 0x999590, 0x522a1a];
  const SKIN = [0xe4bfa0, 0xd09e78, 0xa87650, 0xf0d0b8];
  const COAT = [0x2f4d68, 0x8f5d38, 0x506b57, 0x8b3a44, 0x434f5e, 0xc7a872, 0x2a3542, 0xb36246, 0xd9d2c4, 0x375548];
  const LEG = [0x262c34, 0x384354, 0x4a4035, 0x1e2126];
  const PM = { hair: HAIR.map(MG.lin), skin: SKIN.map(MG.lin), coat: COAT.map(MG.lin), leg: LEG.map(MG.lin), shoe: MG.lin(0x1b1918), uniform: MG.lin(0x1f3652), cap: MG.lin(0x19293e) };
  MG.peopleMat = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const gTorso = new T.CylinderGeometry(0.16, 0.135, 0.48, 12).scale(1, 1, 0.64);
  const gShould = new T.SphereGeometry(0.16, 12, 8).scale(1.18, 0.48, 0.72);
  const gHead = new T.SphereGeometry(0.098, 14, 10).scale(0.95, 1.14, 1.04);
  const gHair = new T.SphereGeometry(0.104, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(0.97, 1.15, 1.07);
  const gLeg = new T.CylinderGeometry(0.072, 0.055, 0.82, 8);
  const gArm = new T.CylinderGeometry(0.045, 0.036, 0.52, 8).translate(0, -0.26, 0);
  const gShoe = new T.BoxGeometry(0.09, 0.065, 0.23);

  MG.human = (parent, x, y, z, o) => {
    o = o || {};
    const r = MG.rng(o.seed || 1), pick = (a) => a[Math.floor(r() * a.length)], pmat = o.mat || MG.peopleMat();
    const put = (geo, c, par, px, py, pz) => { const m = MG.mesh(geo, pmat, par, px, py, pz, 1); m.userData.vc = c; return m; };
    const coat = o.crew ? PM.uniform : pick(PM.coat), leg = o.crew ? PM.uniform : pick(PM.leg), skin = pick(PM.skin), hair = pick(PM.hair);
    const g = MG.group(parent, x, y, z); g.rotation.y = o.face || 0;
    const sc = o.scale || (0.92 + r() * 0.12); g.scale.setScalar(sc);
    [-1, 1].forEach((sd) => {
      put(gLeg, leg, g, sd * 0.085, 0.43, 0);
      put(gShoe, PM.shoe, g, sd * 0.085, 0.032, 0.04);
      const a = put(gArm, coat, g, sd * 0.2, 1.36, 0);
      a.rotation.z = sd * 0.12;
      if (o.walk) a.rotation.x = sd * 0.35;
    });
    put(gTorso, coat, g, 0, 1.12, 0);
    put(gShould, coat, g, 0, 1.36, 0);
    put(gHead, skin, g, 0, 1.56, 0.01);
    put(gHair, o.crew ? PM.cap : hair, g, 0, 1.58, -0.005);
    return g;
  };

  /* ---------- cast sheave (grooved wheel) ---------- */
  MG.wheelGeo = (R, width, grooves, gw) => {
    const w2 = width / 2, lip = R + 0.05, prof = [[R - 0.13, -w2], [lip, -w2]];
    gw = gw || 0.11;
    for (let k = 0; k < grooves.length; k++) {
      const a = grooves[k];
      prof.push([lip, a - gw / 2], [R - 0.04, a - gw / 5], [R - 0.04, a + gw / 5], [lip, a + gw / 2]);
    }
    prof.push([lip, w2], [R - 0.13, w2], [R - 0.13, -w2]);
    return MG.latheGeo(prof, 48, 'z');
  };
  MG.sheave2 = (R, width, grooves, rimMat, spokeMat, nSpokes) => {
    const g = new T.Group();
    MG.mesh(MG.wheelGeo(R, width, grooves), rimMat, g, 0, 0, 0, 3);
    const rh = R * 0.16, len = Math.max(0.08, R - 0.13 - rh * 0.8), n = nSpokes || 6;
    const sp = new T.BoxGeometry(R * 0.065, len, width * 0.45).translate(0, rh * 0.8 + len / 2, 0);
    for (let i = 0; i < n; i++) { const m = MG.mesh(sp, spokeMat, g, 0, 0, 0, 3); m.rotation.z = i / n * Math.PI * 2; }
    MG.cyl(rh, width * 1.25, 'z', spokeMat, g, 0, 0, 0, 3, 20);
    MG.bake(g);
    return g;
  };

  /* ---------- red-hubbed motorised rubber tyre (track-level traslatore wheel) ---------- */
  MG.buildTyre = (radius, width, mats) => {
    const g = new T.Group();
    const tireMat = mats.rubber || MG.mat(MG.COL.rubber, { roughness: 0.92 });
    const hubMat = mats.redHub || MG.paint(MG.COL.redHub, { roughness: 0.45 });
    const boltMat = mats.steel || MG.metal(0xb8bec4, { roughness: 0.3 });
    MG.cyl(radius, width, 'y', tireMat, g, 0, 0, 0, 1, 20);
    MG.cyl(radius * 0.56, width * 1.04, 'y', hubMat, g, 0, 0, 0, 1, 16);
    MG.cyl(radius * 0.18, width * 1.18, 'y', boltMat, g, 0, 0, 0, 0, 10);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2;
      MG.cyl(radius * 0.06, width * 1.08, 'y', boltMat, g, Math.cos(a) * radius * 0.36, 0, Math.sin(a) * radius * 0.36, 0, 6);
    }
    MG.bake(g);
    return g;
  };

  /* ---------- procedural Castello d'Albertis (neo-Gothic hilltop landmark) ---------- */
  MG.buildCastello = (scale) => {
    const s = scale || 1;
    const g = new T.Group();
    const stone = MG.mat(0xb8ad9b, { roughness: 0.92 });
    const stoneDark = MG.mat(0x8c8170, { roughness: 0.95 });
    const slate = MG.mat(0x46515a, { roughness: 0.78 });
    const win = MG.pane(0x202d38);
    // 16th-century bastion base
    MG.box(9.2, 2.8, 7.0, stoneDark, g, 0, 1.4, 0, 3);
    // main castle body
    MG.box(7.2, 4.4, 5.2, stone, g, -0.4, 5.0, 0, 3);
    // crenellations along main parapet
    for (let x = -3.8; x <= 3.0; x += 0.85) {
      MG.box(0.45, 0.55, 0.38, stone, g, x, 7.45, 2.42, 1);
      MG.box(0.45, 0.55, 0.38, stone, g, x, 7.45, -2.42, 1);
    }
    // tall neo-Gothic corner tower (iconic silhouette above Montegalletto)
    MG.box(2.7, 7.8, 2.7, stone, g, 2.6, 6.6, 1.1, 3);
    MG.box(3.0, 0.45, 3.0, stoneDark, g, 2.6, 10.6, 1.1, 3);
    for (let a = -1.2; a <= 1.25; a += 0.8) {
      MG.box(0.42, 0.55, 0.35, stone, g, 2.6 + a, 11.05, 2.45, 1);
      MG.box(0.42, 0.55, 0.35, stone, g, 2.6 + a, 11.05, -0.25, 1);
      MG.box(0.35, 0.55, 0.42, stone, g, 1.25, 11.05, 1.1 + a, 1);
      MG.box(0.35, 0.55, 0.42, stone, g, 3.95, 11.05, 1.1 + a, 1);
    }
    // pitched slate spire on secondary turret
    MG.cyl(1.15, 5.6, 'y', stone, g, -3.5, 5.6, -1.5, 3, 12);
    MG.mesh(new T.ConeGeometry(1.35, 2.5, 12), slate, g, -3.5, 9.65, -1.5, 1);
    // arched Gothic windows
    [-2.4, -0.8, 0.8].forEach((x) => {
      MG.box(0.65, 1.25, 0.08, win, g, x, 5.4, 2.62, 0);
      MG.box(0.65, 1.0, 0.08, win, g, x, 3.8, 2.62, 0);
    });
    MG.box(0.7, 1.4, 0.08, win, g, 2.6, 8.6, 2.47, 0);
    g.scale.setScalar(s);
    MG.bake(g);
    return g;
  };

  /* ---------- Genovese pastel palazzo façade ---------- */
  MG.buildPalazzo = (w, h, d, hex, seed, banner) => {
    const g = new T.Group();
    const r = MG.rng(seed || 7);
    const wall = MG.mat(hex, { roughness: 0.88 });
    const trim = MG.mat(0xede6d6, { roughness: 0.85 });
    const shutter = MG.mat(0x2f5a42, { roughness: 0.82 }); // classic Genovese dark green shutters
    const roof = MG.mat(0x4a535b, { roughness: 0.82 });    // Ligurian ardesia (slate) roof
    const win = MG.pane(0x22303c);
    MG.box(w, h, d, wall, g, 0, h / 2, 0, 3);
    MG.box(w + 0.25, 0.35, d + 0.25, trim, g, 0, h + 0.1, 0, 3);
    MG.box(w + 0.15, 0.45, d + 0.15, roof, g, 0, h + 0.45, 0, 3);
    const floors = Math.max(2, Math.floor((h - 1.2) / 3.1));
    const cols = Math.max(2, Math.floor(w / 2.2));
    for (let fl = 0; fl < floors; fl++) {
      const y = 2.6 + fl * 3.0;
      for (let c = 0; c < cols; c++) {
        const x = -w / 2 + (c + 0.5) * w / cols;
        MG.box(0.88, 1.55, 0.06, win, g, x, y, d / 2 + 0.02, 0);
        [-0.56, 0.56].forEach((sx) => MG.box(0.24, 1.58, 0.07, shutter, g, x + sx, y, d / 2 + 0.03, 1));
        const sill = MG.box(1.12, 0.14, 0.12, trim, g, x, y - 0.84, d / 2 + 0.04, 0);
        if (banner && fl === floors - 1 && c === cols - 1) {
          banner.position.copy(sill.position);
          banner.userData.keep = true; // Keep the banner separate for the historical views.
          g.add(banner);
        }
        if (r() < 0.35 && fl > 0) MG.box(1.05, 0.12, 0.1, trim, g, x, y + 0.84, d / 2 + 0.04, 0);
      }
    }
    MG.bake(g);
    return g;
  };
})();
