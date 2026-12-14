'use strict';
/* Procedural Montegalletto 23-passenger cabin (Poma Italia / Maspero Elevatori).
   Cabin 1 = Orange (#df6b24), Cabin 2 = Blue (#2467a8).
   Local frame: +x forward along tunnel, +y up, y = 0 at rail head (850 mm gauge -> z = ±0.425).
   Key verified features:
   - Solid coloured lower side panels, high panoramic side windows, glazed end-face sliding doors.
   - Permanent 850 mm flanged-wheel bogie that stays attached and rides UP the vertical shaft.
   - Roof-mounted hydraulic detachable grip (morsa) clamping the 15 mm overhead haulage rope. */
(function () {
  const T = THREE, C = MG.COL;
  const R_WHEEL = 0.21;

  function liveryTex(id, bodyCss) {
    return MG.canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = bodyCss; g.fillRect(0, 0, w, h);
      // subtle metallic seam lines
      g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, 0, w, 14);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h - 14, w, 14);
      // crisp AMT stripe + large cabin number
      g.fillStyle = 'rgba(255,255,255,.92)';
      g.fillRect(24, h - 52, w - 48, 8);
      g.font = '700 32px system-ui, "Segoe UI", sans-serif';
      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText('AMT GENOVA', 28, h - 82);
      g.font = '800 120px Georgia, serif';
      g.textAlign = 'right';
      g.fillText(String(id), w - 34, h * 0.44);
      g.font = '600 22px system-ui, "Segoe UI", sans-serif';
      g.fillStyle = 'rgba(255,255,255,.82)';
      g.textAlign = 'left';
      g.fillText('MONTEGALLETTO', 28, 56);
    });
  }

  function doorArrowTex() {
    return MG.canvasTex(128, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      // translucent glass tint + stainless frame bar + up/down directional arrow decal
      g.fillStyle = 'rgba(25, 42, 56, 0.34)'; g.fillRect(6, 6, w - 12, h - 12);
      g.strokeStyle = 'rgba(235, 240, 244, 0.9)'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
      // up/down white chevron decal
      g.fillStyle = 'rgba(255,255,255,0.88)';
      g.beginPath(); g.moveTo(w / 2, h * 0.36); g.lineTo(w * 0.72, h * 0.47); g.lineTo(w * 0.28, h * 0.47); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(w / 2, h * 0.64); g.lineTo(w * 0.72, h * 0.53); g.lineTo(w * 0.28, h * 0.53); g.closePath(); g.fill();
    });
  }

  MG.buildCabin = function (o) {
    o = o || {};
    const id = o.id || 1;
    const isOrange = id === 1;
    const bodyHex = isOrange ? C.orange : C.blue;
    const bodyCss = isOrange ? '#df6b24' : '#2467a8';
    const root = new T.Group();
    const ghostMats = [], deepMats = [];
    const G = (m) => { ghostMats.push(m); return m; };
    const D = (m) => { deepMats.push(m); return m; };

    const livTex = liveryTex(id, bodyCss);
    const M = {
      paint: G(MG.paint(bodyHex, { roughness: 0.42 })),
      livery: G(new T.MeshStandardMaterial({ map: livTex, roughness: 0.45, metalness: 0.08 })),
      trim: G(MG.metal(0xd5dae0, { roughness: 0.32, metalness: 0.75 })),
      roof: G(MG.mat(0x363d44, { roughness: 0.72 })),
      ceil: G(MG.mat(0xeae6dc, { roughness: 0.8 })),
      floor: G(MG.mat(0x4b5056, { roughness: 0.9 })),
      glass: G(MG.glass(0x1b2d3b, 0.34)),
      door: G(new T.MeshStandardMaterial({ map: doorArrowTex(), transparent: true, roughness: 0.14, metalness: 0.25, side: T.DoubleSide })),
      pole: G(MG.metal(0xcfd4da, { roughness: 0.25, metalness: 0.85 })),
      lamp: G(MG.basic(0xfff5d6)),
      // undercarriage (kept visible in normal ghost; fades slightly in deep ghost)
      chassis: D(MG.metal(0x2b3036, { roughness: 0.55, metalness: 0.6 })),
      tyreBar: D(MG.metal(0x464e56, { roughness: 0.42, metalness: 0.7 })),
      wheel: D(MG.metal(0x7c848d, { roughness: 0.28, metalness: 0.88, side: T.DoubleSide })),
      spring: D(MG.metal(0xb85028, { roughness: 0.45, metalness: 0.5 })),
      // roof-mounted hydraulic detachable grip (never ghosted)
      gripBody: MG.metal(0x282d33, { roughness: 0.42, metalness: 0.72 }),
      gripArm: MG.metal(0x8c959f, { roughness: 0.28, metalness: 0.85 }),
      gripHyd: MG.paint(0xc49222, { roughness: 0.35 }),
      jaw: MG.metal(0xd4a438, { roughness: 0.3, metalness: 0.8 })
    };

    const HL = 1.28, HW = 0.88, FLOOR = 0.48, BELT = 1.42, TOP = 2.48;
    const shell = MG.group(root);
    const B = (w, h, d, m, x, y, z, sh, par) => MG.box(w, h, d, m, par || shell, x, y, z, sh);

    /* ---- 1. Permanent 850 mm rail undercarriage (bogie) ---- */
    const bogie = MG.group(root);
    // main steel chassis beams & tyre-contact rub rails along both sides
    [-0.54, 0.54].forEach((z) => {
      MG.box(HL * 2 - 0.10, 0.13, 0.11, M.chassis, bogie, 0, 0.40, z, 3);
    });
    // outer friction rub-rails contacted by the track-level motorised rubber tyres
    [-0.80, 0.80].forEach((z) => {
      MG.box(HL * 1.88, 0.11, 0.08, M.tyreBar, bogie, 0, 0.34, z, 3);
      [-0.82, 0, 0.82].forEach((x) => MG.box(0.08, 0.08, 0.26, M.chassis, bogie, x, 0.36, z * 0.82, 1));
    });
    // crossbeams & suspension springs
    [-0.78, 0, 0.78].forEach((x) => MG.box(0.13, 0.11, 1.22, M.chassis, bogie, x, 0.40, 0, 3));
    [-0.78, 0.78].forEach((x) => [-0.425, 0.425].forEach((z) => {
      MG.cyl(0.062, 0.15, 'y', M.spring, bogie, x, 0.31, z, 1, 10);
      MG.box(0.16, 0.13, 0.11, M.chassis, bogie, x, 0.21, z + (z > 0 ? 0.1 : -0.1), 1);
    }));

    // 4 flanged rail wheels at exact 850 mm gauge (z = ±0.425, compact 1.56 m wheelbase)
    const wheelGeo = MG.latheGeo([
      [0.04, -0.045], [R_WHEEL + 0.025, -0.045], [R_WHEEL + 0.025, -0.028],
      [R_WHEEL, -0.018], [R_WHEEL, 0.045], [0.04, 0.045]
    ], 24, 'z');
    const axles = [];
    [-0.78, 0.78].forEach((x) => {
      const ax = MG.group(bogie, x, R_WHEEL, 0);
      ax.userData.dyn = true;
      MG.cyl(0.036, 0.96, 'z', M.chassis, ax, 0, 0, 0, 1, 12);
      [-1, 1].forEach((s) => {
        const w = MG.mesh(wheelGeo, M.wheel, ax, 0, 0, s * 0.425, 1);
        if (s > 0) w.rotation.y = Math.PI; // flange on inside of 850 mm rails
        // subtle spoke marks so rotation is unmistakable
        MG.box(R_WHEEL * 1.45, 0.026, 0.012, M.chassis, ax, 0, 0, s * (0.425 + 0.048), 0);
      });
      axles.push(ax);
    });
    MG.bake(bogie);

    /* ---- 2. Cabin body: compact boxy lift car matching the real Montegalletto units ---- */
    B(HL * 2, 0.07, HW * 2, M.floor, 0, FLOOR, 0);
    B(HL * 2 + 0.04, 0.09, HW * 2 + 0.04, M.roof, 0, TOP + 0.02, 0);
    B(HL * 1.9, 0.03, HW * 1.88, M.ceil, 0, TOP - 0.04, 0, 0);
    // interior ceiling light strip
    B(HL * 1.25, 0.02, 0.16, M.lamp, 0, TOP - 0.055, 0, 0);

    // solid coloured side panels with AMT livery + 2 wide panoramic high side windows
    [-1, 1].forEach((s) => {
      const z = s * HW;
      B(HL * 2, BELT - FLOOR, 0.055, M.paint, 0, (BELT + FLOOR) / 2, z);
      // livery decal plane on exterior side
      const lp = new T.Mesh(new T.PlaneGeometry(HL * 1.90, BELT - FLOOR - 0.06), M.livery);
      lp.position.set(0, (BELT + FLOOR) / 2, z + s * 0.031);
      if (s < 0) lp.rotation.y = Math.PI;
      shell.add(lp);
      // stainless beltline & roof cornice trim
      B(HL * 2 + 0.03, 0.05, 0.08, M.trim, 0, BELT, z);
      B(HL * 2 + 0.03, 0.06, 0.08, M.trim, 0, TOP - 0.02, z);
      // corner & central mullion framing 2 wide high side windows (like the real cabins!)
      [-HL + 0.06, 0, HL - 0.06].forEach((x) => {
        B(0.11, TOP - BELT, 0.075, M.paint, x, (TOP + BELT) / 2, z);
      });
      // high side glass panes
      B(HL * 1.90, TOP - BELT - 0.08, 0.016, M.glass, 0, (TOP + BELT) / 2, z - s * 0.01, 0);
      // interior grab rail + slim side perch
      MG.cyl(0.016, HL * 1.65, 'x', M.pole, shell, 0, 1.36, z - s * 0.1, 0, 8);
      B(HL * 1.35, 0.04, 0.22, M.trim, 0, 0.94, z - s * 0.15, 0);
    });
    // interior vertical stainless grab poles
    [-0.44, 0.44].forEach((x) => [-0.42, 0.42].forEach((z) => {
      MG.cyl(0.018, TOP - FLOOR - 0.08, 'y', M.pole, shell, x, (TOP + FLOOR) / 2, z, 0, 8);
    }));

    // End bulkheads (solid coloured corner pillars + wide glazed doorway for end-face sliding doors)
    [-1, 1].forEach((s) => {
      const x = s * HL;
      [-0.68, 0.68].forEach((z) => {
        B(0.07, TOP - FLOOR, 0.40, M.paint, x, (TOP + FLOOR) / 2, z);
      });
      B(0.08, 0.22, HW * 2, M.paint, x, TOP - 0.11, 0);
      // subtle headlight & red tail lamp bar on end header
      B(0.03, 0.075, 0.20, M.lamp, x + s * 0.04, TOP - 0.11, 0.56, 0);
      B(0.03, 0.075, 0.20, M.lamp, x + s * 0.04, TOP - 0.11, -0.56, 0);
    });

    // Animated glazed end-face sliding doors (both ends)
    const doors = [];
    [-1, 1].forEach((ex) => {
      [-1, 1].forEach((sz) => {
        const dp = new T.Mesh(new T.PlaneGeometry(0.48, TOP - FLOOR - 0.24), M.door);
        dp.rotation.y = Math.PI / 2;
        dp.position.set(ex * (HL + 0.015), FLOOR + (TOP - FLOOR - 0.24) / 2 + 0.03, sz * 0.245);
        dp.userData.dyn = true;
        root.add(dp);
        doors.push({ m: dp, side: sz, baseZ: sz * 0.245 });
      });
    });

    // Commuters inside the compact cabin (unless caller disables for miniature scale)
    const riders = MG.group(root);
    if (o.riders !== false) {
      const pm = MG.peopleMat();
      const spots = [[-0.68, 0.30, 0.4], [-0.18, -0.36, 2.5], [0.32, 0.34, -1.8], [0.72, -0.26, -2.6]];
      spots.forEach((p, i) => {
        MG.human(riders, p[0], FLOOR + 0.035, p[1], { face: p[2], seed: (id * 37) + i * 7, mat: pm, scale: 0.94 });
      });
      MG.bake(riders);
    }
    MG.bake(shell);

    /* ---- 3. Roof-mounted hydraulic detachable grip (morsa ad apertura idraulica) ---- */
    const grip = MG.group(root, 0, TOP + 0.06, 0);
    grip.userData.dyn = true;
    // base saddle & shock mount on roof
    MG.rbox(0.96, 0.12, 0.64, 0.04, 'y', M.gripBody, grip, 0, 0.06, 0, 3);
    MG.box(0.52, 0.24, 0.44, M.gripBody, grip, 0, 0.22, 0, 3);
    // hydraulic actuator cylinder (brass/gold highlight)
    MG.cyl(0.065, 0.46, 'x', M.gripHyd, grip, -0.28, 0.28, 0.22, 1, 14);
    const piston = MG.cyl(0.028, 0.32, 'x', M.gripArm, grip, 0.02, 0.28, 0.22, 1, 10);
    // Articulated jaws meet the rope at the centre of the brass pads.
    const jawL = MG.group(grip, 0, 0.34, -0.08);
    MG.box(0.42, 0.14, 0.07, M.gripArm, jawL, 0, 0.05, -0.02, 1);
    MG.box(0.38, 0.08, 0.055, M.jaw, jawL, 0, 0.10, 0.02, 1);

    const jawR = MG.group(grip, 0, 0.34, 0.08);
    MG.box(0.42, 0.14, 0.07, M.gripArm, jawR, 0, 0.05, 0.02, 1);
    MG.box(0.38, 0.08, 0.055, M.jaw, jawR, 0, 0.10, -0.02, 1);

    // guide rollers flanking the grip
    [-0.45, 0.45].forEach((x) => {
      MG.cyl(0.055, 0.08, 'z', M.gripArm, grip, x, 0.32, 0, 1, 12);
    });

    /* ---- API ---- */
    const origOp = ghostMats.map((m) => (m.transparent ? m.opacity : 1));
    const origTr = ghostMats.map((m) => m.transparent);
    const deepOp = deepMats.map((m) => (m.transparent ? m.opacity : 1));
    const deepTr = deepMats.map((m) => m.transparent);

    const hiGroups = {
      grip: [M.jaw, M.gripHyd, M.gripArm],
      bogie: [M.wheel, M.tyreBar, M.spring],
      doors: [M.door]
    };

    return {
      group: root,
      grip,
      bogie,
      ropeY: TOP + 0.06 + 0.44, // exact y of the 15 mm rope in local cabin coords (= 2.98)
      setGrip(v) {
        // v: 0 = detached (jaws open), 0.5 = switch/partial, 1 = clamped tight
        const k = MG.clamp(v, 0, 1);
        jawL.position.z = MG.lerp(-0.16, -0.0695, k);
        jawR.position.z = -jawL.position.z;
        jawL.rotation.x = MG.lerp(-0.32, 0, k);
        jawR.rotation.x = MG.lerp(0.32, 0, k);
        piston.position.x = MG.lerp(-0.04, 0.08, k);
      },
      setDoors(open) {
        const k = MG.clamp(open, 0, 1);
        for (let i = 0; i < doors.length; i++) {
          doors[i].m.position.z = doors[i].baseZ + doors[i].side * 0.44 * k;
        }
      },
      spin(metres) {
        const da = -metres / R_WHEEL;
        for (let i = 0; i < axles.length; i++) axles[i].rotation.z += da;
      },
      setGhost(g, deep) {
        riders.visible = g < 0.5;
        const a = 1 - MG.clamp(g, 0, 1) * 0.88;
        for (let i = 0; i < ghostMats.length; i++) {
          const m = ghostMats[i];
          m.transparent = g > 0.01 || origTr[i];
          m.opacity = origOp[i] * a;
          m.depthWrite = g < 0.12 && !origTr[i];
        }
        const da = 1 - MG.clamp(deep || 0, 0, 1) * 0.72;
        for (let i = 0; i < deepMats.length; i++) {
          const m = deepMats[i];
          m.transparent = (deep || 0) > 0.01 || deepTr[i];
          m.opacity = deepOp[i] * da;
          m.depthWrite = (deep || 0) < 0.12 && !deepTr[i];
        }
      },
      highlight(part, amt) {
        const list = hiGroups[part]; if (!list) return;
        const c = MG.lin(part === 'grip' ? 0xe8a825 : 0xd94b2b);
        for (let i = 0; i < list.length; i++) {
          if (list[i].emissive) { list[i].emissive.copy(c); list[i].emissiveIntensity = amt; }
        }
      }
    };
  };
})();
