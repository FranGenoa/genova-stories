'use strict';
/* Scene 5: 3D Relief Map of Genoa's Vertical Transit Amphitheatre (Stops 8, 9, 11, 14).
   Ligurian Sea & Porto Antico + La Lanterna -> coastal Via Balbi / Piazza Principe / Zecca / Portello
   -> amphitheatre hills: Monte Galletto (Castello d'Albertis), Granarolo, Spianata Castelletto, Sant'Anna, Righi.
   Animated draped transit lines highlight by historical era (1886, 1976, 2026). */
(function () {
  const T = THREE, C = MG.COL;

  // Genoa amphitheatre elevation function H(x, z)
  // South (+z) = Ligurian Sea & harbour; North (-z) = Apennine coastal ridge rising steeply!
  function elev(x, z) {
    if (z > 6.6) return -0.5;
    // Coastal flat shelf around z = 4.2..6.6, steep amphitheatre slope north of z = 4.0
    const inland = Math.max(0, 4.8 - z);
    let h = Math.pow(inland, 1.32) * 0.36;
    // Monte Galletto promontory (x ≈ -4.5, z ≈ -1.2)
    h += 1.65 * Math.exp(-((x + 4.5) * (x + 4.5) / 14 + (z + 1.2) * (z + 1.2) / 10));
    // Granarolo western spur (x ≈ -11.5, z ≈ -7.5)
    h += 2.2 * Math.exp(-((x + 11.5) * (x + 11.5) / 22 + (z + 7.5) * (z + 7.5) / 18));
    // Righi central peak (x ≈ +2.8, z ≈ -10.5 — highest at 279 m!)
    h += 3.3 * Math.exp(-((x - 2.8) * (x - 2.8) / 28 + (z + 10.5) * (z + 10.5) / 20));
    // Spianata Castelletto terrace (x ≈ +7.5, z ≈ -1.5)
    h += 1.45 * Math.exp(-((x - 7.5) * (x - 7.5) / 14 + (z + 1.5) * (z + 1.5) / 9));
    // Sant'Anna ridge (x ≈ +11.2, z ≈ -4.0)
    h += 1.55 * Math.exp(-((x - 11.2) * (x - 11.2) / 16 + (z + 4.0) * (z + 4.0) / 12));
    // Smooth coastal ramp to harbour quay
    const quay = MG.smooth(6.6, 4.4, z);
    return Math.max(0.08, h) * quay - 0.35 * (1 - quay);
  }

  MG.buildMap = function () {
    const scene = new T.Scene();
    scene.background = new T.Color(C.fog);
    scene.fog = new T.Fog(MG.lin(C.fog), 42, 130);
    MG.sky(scene, C.fog);
    MG.sun(scene, [-16, 38, 28], [-24, 24, -18, 18], 100, 1.1);

    const staticG = MG.group(scene);

    /* ---- Terrain mesh with elevation-tinted Mediterranean colours ---- */
    const W = 44, D = 32, NX = 88, NZ = 64;
    const tGeo = new T.PlaneGeometry(W, D, NX, NZ);
    tGeo.rotateX(-Math.PI / 2);
    const pos = tGeo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cLow = MG.lin(0x98ab7e), cMid = MG.lin(0x698854), cHigh = MG.lin(0x4a693d), cQuay = MG.lin(0xaba393);
    const tmp = new T.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = elev(x, z);
      pos.setY(i, y);
      if (z > 4.6) tmp.copy(cQuay);
      else if (y < 2.2) tmp.lerpColors(cLow, cMid, MG.clamp(y / 2.2, 0, 1));
      else tmp.lerpColors(cMid, cHigh, MG.clamp((y - 2.2) / 5.5, 0, 1));
      cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
    }
    tGeo.setAttribute('color', new T.BufferAttribute(cols, 3));
    tGeo.computeVertexNormals();
    MG.mesh(tGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.32 }), staticG, 0, 0, 0, 3);

    // Ligurian Sea & Porto Antico water plane
    const sea = MG.mesh(new T.PlaneGeometry(90, 44), MG.mat(0x4b7c9c, { roughness: 0.3, metalness: 0.18 }), staticG, 0, -0.08, 22, 2);
    sea.rotation.x = -Math.PI / 2;
    // Harbour piers & Molo Vecchio
    MG.box(1.4, 0.35, 3.8, MG.mat(0xc2bbb0), staticG, -3.5, 0.08, 7.6, 2);
    MG.box(1.4, 0.35, 4.4, MG.mat(0xc2bbb0), staticG, 1.8, 0.08, 7.8, 2);
    MG.box(5.8, 0.35, 1.3, MG.mat(0xc2bbb0), staticG, 6.2, 0.08, 8.2, 2);

    // Iconic La Lanterna lighthouse on western headland!
    const lant = MG.group(staticG, -15.5, 0.25, 8.4);
    MG.box(2.2, 0.5, 2.2, MG.mat(0x8a8275), lant, 0, 0.25, 0, 2);
    MG.box(0.72, 2.4, 0.72, MG.mat(0xe6dfd0), lant, 0, 1.65, 0, 3);
    MG.box(0.56, 1.9, 0.56, MG.mat(0xede7d8), lant, 0, 3.7, 0, 3);
    MG.cyl(0.24, 0.45, 'y', MG.basic(0xfff1ba), lant, 0, 4.85, 0, 0, 10);

    // Miniature Castello d'Albertis crowning Monte Galletto!
    const castle = MG.buildCastello(0.32);
    castle.position.set(-4.5, elev(-4.5, -1.2) - 0.05, -1.2);
    staticG.add(castle);

    MG.bake(staticG);

    /* ---- Instanced pastel Genovese city blocks (morphs softly by historical era) ---- */
    const palette = [0xdca267, 0xc97358, 0xe4c48a, 0xd8b498, 0xceb89e, 0xc38968];
    const bData = [];
    let seed = 1886;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 340; i++) {
      const x = -16.5 + rnd() * 32;
      const z = -6.5 + rnd() * 11.8;
      if (z > 5.2) continue;
      // Avoid overlapping Castello d'Albertis footprint
      if (Math.hypot(x + 4.5, z + 1.2) < 1.9) continue;
      const y = elev(x, z);
      const isHistoric = z > 1.0 && Math.abs(x) < 11;
      const w = 0.55 + rnd() * 0.65, d = 0.48 + rnd() * 0.55;
      const h1886 = isHistoric ? (0.45 + rnd() * 0.55) : (rnd() < 0.28 ? 0.25 + rnd() * 0.25 : 0.001);
      const h1976 = isHistoric ? (0.55 + rnd() * 0.65) : (0.35 + rnd() * 0.55);
      const h2026 = h1976 * (0.95 + rnd() * 0.15);
      bData.push({ x, y, z, w, d, rot: (rnd() - 0.5) * 0.35, h1886, h1976, h2026, curH: h2026, col: palette[i % palette.length] });
    }
    const bMesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.88 }), bData.length);
    bMesh.castShadow = true; bMesh.receiveShadow = true;
    const dummy = new T.Object3D();
    for (let i = 0; i < bData.length; i++) {
      bMesh.setColorAt(i, MG.lin(bData[i].col));
    }
    if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
    scene.add(bMesh);

    /* ---- Draped vertical transit lines + animated cars ---- */
    const lines = {};
    function addLine(id, ptsXZ, colHex, carCount, isHybrid) {
      const pts3 = ptsXZ.map(([x, z]) => new T.Vector3(x, elev(x, z) + 0.16, z));
      const curve = new T.CatmullRomCurve3(pts3);
      const tubeMat = new T.MeshStandardMaterial({ color: MG.lin(colHex), emissive: MG.lin(colHex), emissiveIntensity: 0.25, roughness: 0.4, transparent: true, opacity: 1 });
      const tube = MG.mesh(new T.TubeGeometry(curve, 32, isHybrid ? 0.14 : 0.095, 8, false), tubeMat, scene, 0, 0, 0, 0);
      // Endpoint beacons
      const pinGeo = new T.SphereGeometry(isHybrid ? 0.24 : 0.18, 12, 10);
      const p0 = MG.mesh(pinGeo, tubeMat, scene, pts3[0].x, pts3[0].y + 0.08, pts3[0].z, 0);
      const p1 = MG.mesh(pinGeo, tubeMat, scene, pts3[pts3.length - 1].x, pts3[pts3.length - 1].y + 0.08, pts3[pts3.length - 1].z, 0);
      const cars = [];
      const carGeo = new T.BoxGeometry(isHybrid ? 0.48 : 0.38, isHybrid ? 0.28 : 0.22, isHybrid ? 0.28 : 0.22);
      const carMat = new T.MeshStandardMaterial({ color: MG.lin(0xffffff), emissive: MG.lin(colHex), emissiveIntensity: 0.45, roughness: 0.35, transparent: true, opacity: 1 });
      for (let i = 0; i < carCount; i++) {
        const cm = new T.Mesh(carGeo, carMat);
        scene.add(cm);
        cars.push({ m: cm, u: i / carCount, dir: i % 2 ? -1 : 1 });
      }
      lines[id] = { curve, tube, p0, p1, cars, tubeMat, carMat, targetOp: 1, curOp: 1 };
    }

    // 1. Montegalletto Hybrid (Via Balbi -> Monte Galletto / Castello d'Albertis)
    addLine('mg', [[-6.2, 4.1], [-5.2, 1.4], [-4.5, -1.0]], C.crimson, 2, true);
    // 2. Funicolare Sant'Anna (Piazza Portello -> Corso Magenta / Sant'Anna, 1891)
    addLine('sa', [[9.6, 3.8], [10.4, 0.2], [11.0, -3.6]], C.santanna, 2, false);
    // 3. Funicolare Zecca–Righi (Largo Zecca -> Righi peak, 1895/97 — longest 1,428 m!)
    addLine('zr', [[2.4, 3.8], [2.6, -2.5], [2.8, -10.2]], C.righi, 2, false);
    // 4. Ascensore Castelletto Levante (Piazza Portello -> Spianata Castelletto, 1909)
    addLine('cl', [[7.2, 3.9], [7.4, 1.2], [7.5, -1.4]], C.castelletto, 1, false);
    // 5. Ferrovia Principe–Granarolo rack railway (Piazza Principe -> Granarolo, 1901)
    addLine('gr', [[-8.6, 4.1], [-10.0, -1.5], [-11.5, -7.2]], C.granarolo, 1, false);

    // Subtle amber beacons for the other active AMT neighbourhood lifts (Villa Scassi, Quezzi, Magenta-Crocco, etc.)
    const otherLiftsG = MG.group(scene);
    const otherCoords = [[-13.5, 2.5], [-1.5, 1.8], [5.2, 0.8], [12.5, 1.0], [-7.8, -0.5], [0.2, -1.8]];
    const dotMat = MG.basic(0xd4a438);
    otherCoords.forEach(([x, z]) => {
      MG.mesh(new T.SphereGeometry(0.14, 10, 8), dotMat, otherLiftsG, x, elev(x, z) + 0.35, z, 0);
      MG.cyl(0.03, 0.45, 'y', dotMat, otherLiftsG, x, elev(x, z) + 0.15, z, 0, 6);
    });

    /* ---- Bilingual 3D labels (matching MG_I18N.LABELS) ---- */
    const L = (set, key, x, z, dx, dy, yOff) => MG.label('map', set, key, scene, x, elev(x, z) + (yOff || 0.45), z, dx, dy);
    L('web', 'map_montegalletto', -4.5, -1.0, -34, -44, 1.2);
    L('web', 'map_santanna', 11.0, -3.6, 36, -28, 0.5);
    L('web', 'map_righi', 2.8, -10.2, 26, -42, 0.6);
    L('web', 'map_castelletto', 7.5, -1.4, 34, 24, 0.5);
    L('web', 'map_granarolo', -11.5, -7.2, -36, -34, 0.5);
    L('web', 'map_porto', -1.0, 10.5, 0, 32, 0.3);

    L('h1886', 'map_castello', -4.5, -1.2, -32, -48, 1.4);
    L('h1886', 'map_santanna', 11.0, -3.6, 36, -24, 0.5);
    L('h1886', 'map_righi', 2.8, -10.2, 26, -40, 0.6);
    L('h1886', 'map_lanterna', -15.5, 8.4, 26, -34, 4.9);

    L('h1976', 'map_montegalletto', -4.5, -1.0, -34, -44, 1.2);
    L('h1976', 'map_principe', -6.2, 4.1, -34, 34, 0.4);
    L('h1976', 'map_righi', 2.8, -10.2, 26, -40, 0.6);
    L('h1976', 'map_castelletto', 7.5, -1.4, 34, 24, 0.5);

    L('today', 'map_montegalletto', -4.5, -1.0, -34, -44, 1.2);
    L('today', 'map_santanna', 11.0, -3.6, 36, -26, 0.5);
    L('today', 'map_righi', 2.8, -10.2, 26, -40, 0.6);
    L('today', 'map_castelletto', 7.5, -1.4, 34, 24, 0.5);
    L('today', 'map_granarolo', -11.5, -7.2, -36, -34, 0.5);

    let cfg = { era: 2026, show: ['mg', 'sa', 'zr', 'cl', 'gr'], dots: true };
    let t = 0;

    return {
      key: 'map', scene,
      configure(next) {
        cfg = next || cfg;
        const set = new Set(cfg.show || ['mg', 'sa', 'zr', 'cl', 'gr']);
        Object.keys(lines).forEach((k) => { lines[k].targetOp = set.has(k) ? 1 : 0.08; });
        otherLiftsG.visible = cfg.dots !== false;
      },
      update(dt) {
        t += dt;
        // Morph city blocks softly to current historical era
        const era = cfg.era || 2026;
        for (let i = 0; i < bData.length; i++) {
          const b = bData[i];
          const th = era <= 1900 ? b.h1886 : (era <= 1985 ? b.h1976 : b.h2026);
          b.curH = MG.approach(b.curH, th, 3.5, dt);
          dummy.position.set(b.x, b.y + b.curH / 2 - 0.06, b.z);
          dummy.rotation.set(0, b.rot, 0);
          dummy.scale.set(b.w, Math.max(0.001, b.curH), b.d);
          dummy.updateMatrix();
          bMesh.setMatrixAt(i, dummy.matrix);
        }
        bMesh.instanceMatrix.needsUpdate = true;

        // Animate vertical transit cars & fade inactive lines cleanly
        const pTmp = new T.Vector3(), tanTmp = new T.Vector3();
        Object.keys(lines).forEach((k) => {
          const ln = lines[k];
          ln.curOp = MG.approach(ln.curOp, ln.targetOp, 4, dt);
          ln.tubeMat.opacity = ln.curOp;
          ln.carMat.opacity = ln.curOp;
          ln.tube.visible = ln.curOp > 0.03;
          ln.p0.visible = ln.p1.visible = ln.tube.visible;
          for (let i = 0; i < ln.cars.length; i++) {
            const c = ln.cars[i];
            c.m.visible = ln.curOp > 0.25;
            c.u += dt * 0.18 * c.dir;
            if (c.u > 0.96) { c.u = 0.96; c.dir = -1; }
            if (c.u < 0.04) { c.u = 0.04; c.dir = 1; }
            ln.curve.getPoint(c.u, pTmp);
            ln.curve.getTangent(c.u, tanTmp);
            c.m.position.copy(pTmp).add(new T.Vector3(0, 0.12, 0));
            c.m.rotation.y = Math.atan2(tanTmp.x, tanTmp.z);
          }
        });
      }
    };
  };
})();
