'use strict';
/* Scene 1: Full L-shaped cutaway of Monte Galletto.
   Via Balbi (22.41 m) -> 18 m underground winch room -> 236 m horizontal rock bore (+2.86 m climb)
   -> locale camerone (25.27 m) -> 69.33 m circular vertical shaft -> Corso Dogali & Castello d'Albertis (94.60 m).
   Supports 3 eras/modes: 'modern' (twin or single shuttle), 'era1929' (300 m pedestrian walk + vintage lifts), 'closed1995'. */
(function () {
  const T = THREE, C = MG.COL;

  MG.buildHill = function () {
    const scene = new T.Scene();
    scene.background = new T.Color(C.fog);
    scene.fog = new T.Fog(MG.lin(C.fog), 52, 165);
    MG.sky(scene, C.fog);
    MG.sun(scene, [-18, 42, 34], [-34, 34, -12, 30], 130, 1.15);

    const staticG = MG.group(scene);

    /* ---- Key schematic coordinates (1 unit ≈ ~6-8 m compressed horizontally, ~4.3 m vertically) ---- */
    const X_BALBI = -15.5;
    const X_CAM = 10.5;       // locale camerone (base of vertical shaft)
    const Y_BALBI = 0.0;      // 22.41 m a.s.l.
    const Y_CAM = 0.65;       // 25.27 m a.s.l. (+2.86 m gentle tunnel rise!)
    const Y_TOP = 16.4;       // 94.60 m a.s.l. (+69.33 m vertical shaft!)
    const X_SHAFT = 12.6;     // vertical shaft centerline

    /* ---- Procedural materials ---- */
    const rockT = MG.rockTex(19, 0x736a5f, true); rockT.repeat.set(0.07, 0.07);
    const rockMat = new T.MeshStandardMaterial({ map: rockT, roughness: 0.96, envMapIntensity: 0.35 });
    const rockCutT = MG.rockTex(42, 0x5c544b, true); rockCutT.repeat.set(0.07, 0.07);
    const rockCutMat = new T.MeshStandardMaterial({ map: rockCutT, roughness: 0.98, envMapIntensity: 0.35 });
    const rockBoxT = MG.rockTex(43, 0x5c544b, true); rockBoxT.repeat.set(4, 1);
    const rockBoxMat = new T.MeshStandardMaterial({ map: rockBoxT, roughness: 0.98, envMapIntensity: 0.35 });
    const grassMat = MG.mat(0x6d875c, { roughness: 0.95 });
    const concT = MG.concreteTex(11, 0xa8a59c, 6); concT.repeat.set(4, 1);
    const concMat = new T.MeshStandardMaterial({ map: concT, roughness: 0.9 });
    const paveMat = MG.mat(0xb8b3a6, { roughness: 0.9 });
    const seaMat = MG.mat(0x52809e, { roughness: 0.35, metalness: 0.15 });
    const railMat = MG.metal(0x6c737c, { roughness: 0.3, metalness: 0.85 });
    const darkSteel = MG.metal(0x2f353b, { roughness: 0.5 });
    const brassMat = MG.metal(C.brass, { roughness: 0.32, metalness: 0.8 });

    /* ---- Distant Ligurian Sea & Porto Antico shelf to the west (-x) ---- */
    MG.box(70, 0.4, 90, seaMat, staticG, -54, -2.2, -16, 2);
    MG.box(24, 2.4, 34, paveMat, staticG, -22, -1.2, -11, 3); // Piazza Acquaverde / Via Balbi street shelf

    /* ---- Cutaway Monte Galletto hillside massif (back solid behind z = -1.6) ---- */
    // Build a profiled extruded cliff slice behind the tunnel & shaft so the +z face is a dramatic architectural cross-section
    const cliff = new T.Shape();
    cliff.moveTo(-16.2, -3.5);
    cliff.lineTo(24, -3.5);
    cliff.lineTo(24, 16.8);
    cliff.lineTo(19.5, 17.0);
    cliff.lineTo(15.5, 16.5);
    cliff.lineTo(9.0, 16.4);     // Corso Dogali terrace
    cliff.lineTo(4.0, 13.8);
    cliff.lineTo(-2.5, 10.6);
    cliff.lineTo(-9.5, 6.2);
    cliff.lineTo(-15.8, 3.0);
    cliff.lineTo(-16.2, -3.5);
    const cliffGeo = new T.ExtrudeGeometry(cliff, { depth: 18, bevelEnabled: false });
    cliffGeo.translate(0, 0, -19.8);
    MG.mesh(cliffGeo, [rockCutMat, rockMat], staticG, 0, 0, 0, 3);

    // Lush hillside terrace cap on the slope
    const slopePts = [[-15.6, 3.1], [-9.4, 6.3], [-2.5, 10.7], [4.0, 13.9], [9.2, 16.5]];
    for (let i = 0; i < slopePts.length - 1; i++) {
      const a = slopePts[i], b = slopePts[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const cap = MG.box(len + 0.3, 0.45, 18.2, grassMat, staticG, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.15, -10.8, 3);
      cap.rotation.z = ang;
    }
    // Corso Dogali upper street terrace
    MG.box(16, 0.5, 18.4, paveMat, staticG, 16.5, Y_TOP + 0.25, -10.8, 3);
    // Cutaway rock floor beneath the tunnel
    MG.box(41, 3.4, 4.4, rockBoxMat, staticG, 3.8, -2.0, -0.4, 3);
    // Cutaway rock pillar to the right of the vertical shaft
    MG.box(9.2, 20.4, 4.2, rockBoxMat, staticG, 19.6, 6.6, -0.4, 3);
    // Cutaway rock massif ABOVE the horizontal tunnel and LEFT of the vertical shaft
    const upperRock = new T.Shape();
    upperRock.moveTo(-15.8, 2.35);
    upperRock.lineTo(10.6, 2.95);
    upperRock.lineTo(10.6, 16.4);
    upperRock.lineTo(9.0, 16.4);
    upperRock.lineTo(4.0, 13.8);
    upperRock.lineTo(-2.5, 10.6);
    upperRock.lineTo(-9.5, 6.2);
    upperRock.lineTo(-15.8, 3.0);
    upperRock.closePath();
    const urGeo = new T.ExtrudeGeometry(upperRock, { depth: 3.4, bevelEnabled: false });
    urGeo.translate(0, 0, -2.2);
    MG.mesh(urGeo, [rockCutMat, rockMat], staticG, 0, 0, 0, 3);

    /* ---- Via Balbi lower station, Genovese palazzi, 8% ramp, staffed pulpito & 18 m winch room ---- */
    // Pastel Genovese palazzi along Via Balbi (-x side)
    const p1 = MG.buildPalazzo(6.2, 11.2, 5.2, 0xd8a164, 11); p1.position.set(-20.5, -0.05, -7.2); staticG.add(p1);
    const p2 = MG.buildPalazzo(5.4, 9.8, 4.8, 0xc97358, 23); p2.position.set(-14.6, -0.05, -8.5); staticG.add(p2);
    const p3 = MG.buildPalazzo(6.0, 12.0, 5.2, 0xe3c388, 37); p3.position.set(-26.8, -0.05, -6.8); staticG.add(p3);
    // Mid-hillside houses
    const p4 = MG.buildPalazzo(5.0, 7.6, 4.4, 0xd4966e, 45); p4.position.set(-4.5, 9.2, -9.2); staticG.add(p4);
    const p5 = MG.buildPalazzo(4.8, 7.2, 4.2, 0xe0c896, 51); p5.position.set(3.2, 13.0, -10.0); staticG.add(p5);

    // Via Balbi entrance portal & 8% ramp
    MG.box(3.8, 3.2, 3.8, MG.mat(0xdcd4c2), staticG, -16.6, 1.5, -1.6, 3);
    MG.box(0.35, 2.5, 2.6, MG.mat(0x232a32), staticG, -18.52, 1.2, -0.6, 0);
    // Staffed operator booth (pulpito) at Via Balbi atrium
    MG.box(1.3, 1.85, 1.2, MG.paint(0x1f3652), staticG, -15.6, 0.92, -1.4, 3);
    MG.box(1.22, 0.72, 1.12, MG.glass(0x88b4cc, 0.55), staticG, -15.6, 1.38, -1.35, 0);

    /* ---- Corso Dogali upper station, 1929 hoist room, galletto sign & Castello d'Albertis ---- */
    // Castello d'Albertis crowning Monte Galletto
    const castello = MG.buildCastello(0.86);
    castello.position.set(17.8, Y_TOP + 0.48, -6.5);
    castello.rotation.y = -0.25;
    staticG.add(castello);

    // Upper 1929-footprint hoist machine room above the twin shafts
    MG.box(4.6, 2.3, 3.6, MG.mat(0xd7cfbe), staticG, X_SHAFT, Y_TOP + 1.65, -0.5, 3);
    MG.box(4.9, 0.3, 3.9, MG.mat(0x4b555e), staticG, X_SHAFT, Y_TOP + 2.9, -0.5, 3);
    const topSheave1 = MG.sheave2(0.58, 0.2, [0], MG.paint(0x3a6458), MG.paint(0x3a6458), 6);
    topSheave1.position.set(X_SHAFT - 0.55, Y_TOP + 1.75, 0.2); scene.add(topSheave1);
    const topSheave2 = MG.sheave2(0.58, 0.2, [0], MG.paint(0x3a6458), MG.paint(0x3a6458), 6);
    topSheave2.position.set(X_SHAFT + 0.65, Y_TOP + 1.75, -0.8); scene.add(topSheave2);

    // Clickable 3D Blender-sculpted Galletto sign mounted at Corso Dogali exit (in scene, not staticG!)
    MG.box(0.32, 3.6, 0.40, MG.mat(0xc39c62, { roughness: 0.9 }), staticG, X_SHAFT - 2.65, Y_TOP + 2.2, 0.8, 2);
    const hillGalletto = MG.buildGallettoSign({ scale: 0.92, stay: true });
    hillGalletto.position.set(X_SHAFT - 2.48, Y_TOP + 2.35, 0.8);
    scene.add(hillGalletto);

    /* ---- Tunnel & Circular Shaft Concrete Linings (shared structure) ---- */
    const tunLen = X_CAM - X_BALBI + 1.2;
    const tunAngle = Math.atan2(Y_CAM - Y_BALBI, X_CAM - X_BALBI);
    const tunG = MG.group(staticG, (X_BALBI + X_CAM) / 2, (Y_BALBI + Y_CAM) / 2, -0.4);
    tunG.rotation.z = tunAngle;
    MG.box(tunLen, 0.22, 2.5, concMat, tunG, 0, -0.12, 0, 2); // tunnel floor
    MG.box(tunLen, 2.35, 0.2, concMat, tunG, 0, 1.15, -1.25, 2); // back tunnel wall
    MG.box(tunLen, 0.22, 2.5, concMat, tunG, 0, 2.32, 0, 2); // tunnel ceiling

    // Circular 5 m rock shaft back half-shell (open strictly toward +z camera!)
    const shaftGeo = new T.CylinderGeometry(2.35, 2.35, Y_TOP - Y_CAM + 0.5, 28, 1, true, Math.PI * 0.42, Math.PI * 1.16);
    MG.mesh(shaftGeo, new T.MeshStandardMaterial({ map: concT, roughness: 0.9, side: T.DoubleSide }), staticG, X_SHAFT, (Y_TOP + Y_CAM) / 2, -0.5, 2);
    // Vertical guide rails inside shaft
    [-0.95, 0.15, 0.95].forEach((dx) => {
      MG.box(0.08, Y_TOP - Y_CAM, 0.08, railMat, staticG, X_SHAFT + dx, (Y_TOP + Y_CAM) / 2, -1.45, 1);
    });

    MG.bake(staticG);

    /* ---- Mode-specific layers ---- */
    // A. Modern 2004 hybrid layer (lower winch room, LED bays, rails, cable, rubber tyres, twin lift cages, Orange Cabin 1 & Blue Cabin 2)
    const modernG = MG.group(scene);
    // 18 m underground horizontal winch room (argano Balbi) built for the 2004 hybrid system
    MG.box(4.6, 2.1, 3.2, MG.mat(0x30363d), modernG, -17.0, -1.2, -0.5, 2);
    MG.box(4.8, 0.16, 3.4, concMat, modernG, -17.0, -0.1, -0.5, 3);
    const lowWinchWheel = MG.sheave2(0.72, 0.24, [0], MG.paint(0x2a604f), MG.paint(0x2a604f), 6);
    lowWinchWheel.position.set(-16.2, -1.15, -0.35);
    modernG.add(lowWinchWheel);
    MG.rbox(1.35, 0.85, 0.85, 0.12, 'z', MG.paint(0x2c5678), modernG, -18.1, -1.25, -0.45, 3);
    const trackG = MG.group(modernG, (X_BALBI + X_CAM) / 2, (Y_BALBI + Y_CAM) / 2, -0.35);
    trackG.rotation.z = tunAngle;
    [-0.28, 0.28].forEach((z) => MG.box(tunLen + 1.5, 0.06, 0.05, railMat, trackG, 0, 0.03, z, 1));
    // Modern 2004 tunnel ceiling light bays
    const ledMat = MG.basic(0xfff4d4);
    for (let x = -11; x <= 11; x += 3.2) MG.box(1.1, 0.06, 0.22, ledMat, trackG, x, 2.18, -0.25, 0);
    // 15 mm closed-loop overhead haulage rope (schematic)
    const ropePts = [
      new T.Vector3(X_BALBI - 0.5, Y_BALBI + 1.85, -0.35),
      new T.Vector3(X_CAM + 0.2, Y_CAM + 1.85, -0.35)
    ];
    const hRope = MG.ropeAlong(ropePts, 0.035, MG.ropeTex(0xcfd4da), false);
    modernG.add(hRope);
    // Track-level red-hubbed tyres in the locale camerone
    const tyreMats = { rubber: MG.mat(C.rubber), redHub: MG.paint(C.redHub), steel: MG.metal(0xb0b8c0) };
    const camTyres = [];
    for (let i = 0; i < 4; i++) {
      const tx = X_CAM - 0.3 + i * 0.65;
      [-0.65, 0.05].forEach((tz) => {
        const ty = MG.buildTyre(0.16, 0.08, tyreMats);
        ty.position.set(tx, Y_CAM + 0.14, tz);
        modernG.add(ty); camTyres.push(ty);
      });
    }

    // Twin vertical lift platforms (Lift 1 front-left, Lift 2 back-right)
    const makePlatform = (x, z, accentHex) => {
      const g = MG.group(modernG, x, Y_CAM, z);
      MG.box(2.35, 0.14, 1.35, darkSteel, g, 0, -0.07, 0, 3);
      MG.box(2.35, 0.09, 1.35, MG.paint(accentHex), g, 0, 1.98, 0, 1);
      [-1.12, 1.12].forEach((dx) => [-0.62, 0.62].forEach((dz) => MG.box(0.07, 2.05, 0.07, darkSteel, g, dx, 0.96, dz, 1)));
      [-0.28, 0.28].forEach((dz) => MG.box(2.2, 0.05, 0.04, railMat, g, 0, 0.02, dz, 0));
      // hoist rope up to upper machine room
      const rope = MG.cyl(0.025, 1, 'y', MG.metal(0xaeb6be), modernG, x, Y_TOP, z, 0, 8);
      return { g, rope };
    };
    const plat1 = makePlatform(X_SHAFT - 0.4, 0.25, C.orange);
    const plat2 = makePlatform(X_SHAFT + 0.45, -0.85, C.blue);

    // Miniature scaled versions of the exact Orange Cabin 1 and Blue Cabin 2
    const cab1 = MG.buildCabin({ id: 1, riders: false });
    cab1.group.scale.setScalar(0.56); modernG.add(cab1.group);
    const cab2 = MG.buildCabin({ id: 2, riders: false });
    cab2.group.scale.setScalar(0.56); modernG.add(cab2.group);

    // B. 1929–1995 Historical Pedestrian Tunnel + Vintage Twin Vertical Lifts layer
    const era1929G = MG.group(scene);
    const walkG = MG.group(era1929G, (X_BALBI + X_CAM) / 2, (Y_BALBI + Y_CAM) / 2, -0.35);
    walkG.rotation.z = tunAngle;
    MG.box(tunLen, 0.06, 1.8, MG.mat(0xc8bea6, { roughness: 0.92 }), walkG, 0, 0.03, 0, 2); // stone walkway
    // Warm vintage tungsten lamps (glowing in 1929, dimmed/switched off during 1995 closure)
    const bulbMat = MG.basic(0xffd27a);
    for (let x = -11; x <= 11; x += 3.5) MG.mesh(new T.SphereGeometry(0.11, 10, 8), bulbMat, walkG, x, 2.1, -0.2, 0);
    // Animated 1929 commuters walking 300 m underground on foot (hidden when closed in 1995!)
    const walkersG = MG.group(era1929G);
    const walkers = [];
    const wMat = MG.peopleMat();
    for (let i = 0; i < 10; i++) {
      const dir = i % 2 ? 1 : -1;
      const h = MG.human(walkersG, 0, 0, -0.35 + (dir > 0 ? 0.35 : -0.35), { face: dir > 0 ? Math.PI / 2 : -Math.PI / 2, seed: 100 + i, mat: wMat, scale: 0.62, walk: true });
      walkers.push({ g: h, u: i / 10, dir });
    }
    // Original 1929–1995 wooden-and-brass twin vertical lifts (no horizontal car!)
    const makeOldLift = (x, z) => {
      const g = MG.group(era1929G, x, Y_CAM, z);
      const wood = new T.MeshStandardMaterial({ map: MG.grainTex(0x7c4f2b), roughness: 0.7 });
      MG.box(1.5, 1.85, 1.2, wood, g, 0, 0.92, 0, 3);
      MG.box(1.56, 0.14, 1.26, brassMat, g, 0, 1.88, 0, 1);
      MG.box(0.85, 1.2, 0.05, MG.glass(0xffe7aa, 0.55), g, 0, 1.0, 0.61, 0);
      const rope = MG.cyl(0.022, 1, 'y', MG.metal(0xaeb6be), era1929G, x, Y_TOP, z, 0, 8);
      return { g, rope };
    };
    const oldLift1 = makeOldLift(X_SHAFT - 0.35, 0.2);
    const oldLift2 = makeOldLift(X_SHAFT + 0.45, -0.8);
    era1929G.visible = false;

    // C. 1995 Closure Barrier layer
    const closed1995G = MG.group(scene);
    const barTex = MG.canvasTex(256, 64, (g, w, h) => {
      g.fillStyle = '#f2efe6'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#b82a2a';
      for (let x = -32; x < w + 32; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 24, 0); g.lineTo(x + 4, h); g.lineTo(x - 20, h); g.closePath(); g.fill(); }
    });
    MG.mesh(new T.BoxGeometry(0.18, 0.42, 2.8), new T.MeshStandardMaterial({ map: barTex, roughness: 0.6 }), closed1995G, -18.55, 1.0, -0.5, 1);
    MG.box(0.12, 1.5, 0.12, darkSteel, closed1995G, -18.55, 0.75, -1.7, 1);
    MG.box(0.12, 1.5, 0.12, darkSteel, closed1995G, -18.55, 0.75, 0.7, 1);
    closed1995G.visible = false;

    /* ---- 3D bilingual labels ---- */
    const L = (set, key, x, y, z, dx, dy) => MG.label('hill', set, key, scene, x, y, z, dx, dy);
    L('overview', 'hill_balbi', -17.2, 1.2, 0.8, -36, -34);
    L('overview', 'hill_winch_low', -16.8, -1.2, 0.8, -20, 48);
    L('overview', 'hill_tunnel', -2.5, 1.4, 0.6, 20, -76);
    L('overview', 'hill_camerone', X_CAM, Y_CAM + 0.4, 0.8, -20, 56);
    L('overview', 'hill_shaft', X_SHAFT, 8.6, 1.2, 34, -10);
    L('overview', 'hill_dogali', 16.5, Y_TOP + 3.2, -3.5, 22, -46);

    L('ballet', 'hill_pulpito', -15.6, 1.8, -0.6, -24, -46);
    L('ballet', 'hill_camerone', X_CAM, Y_CAM + 0.5, 0.8, -20, 56);
    L('ballet', 'hill_hoist', X_SHAFT, Y_TOP + 2.4, 0.4, 30, -40);

    L('h1929', 'hill_walk1929', -3.0, 1.3, 0.5, -20, -52);
    L('h1929', 'hill_oldlifts', X_SHAFT, 8.5, 0.9, 34, -15);
    L('h1929', 'hill_dogali', 17.0, Y_TOP + 3.0, -3.5, 20, -44);

    L('h1995', 'hill_sealed', -18.4, 1.3, 0.2, 16, -56);
    L('h1995', 'hill_walk1995', -9.2, 1.1, 0.4, 24, 52);

    /* ---- Synchronized L-shaped relay choreography ---- */
    // Full twin cycle duration = 16 s:
    //  0..5s: Cab1 runs Balbi->Camerone; Cab2 descends Top->Camerone
    //  5..8s: Tyre swap in Camerone (Cab1 -> Plat1, Cab2 -> Tunnel)
    //  8..13s: Cab1 climbs Plat1->Top; Cab2 runs Camerone->Balbi
    //  13..16s: Boarding pause at ends (doors open!) then reverse symmetry
    let cyc = 0, singleCyc = 0;

    function updatePlatformRope(plat, py) {
      plat.g.position.y = py;
      const len = Math.max(0.2, (Y_TOP + 1.65) - (py + 2.0));
      plat.rope.scale.y = len;
      plat.rope.position.y = py + 2.0 + len / 2;
    }

    function updateOldLiftRope(lift, py) {
      lift.g.position.y = py;
      const len = Math.max(0.2, (Y_TOP + 1.65) - (py + 1.9));
      lift.rope.scale.y = len;
      lift.rope.position.y = py + 1.9 + len / 2;
    }

    function placeOnTunnel(cab, u, zOff) {
      // u: 0 = Balbi, 1 = Camerone
      const x = MG.lerp(X_BALBI, X_CAM, u);
      const y = MG.lerp(Y_BALBI, Y_CAM, u);
      cab.group.position.set(x, y, zOff);
      cab.group.rotation.z = tunAngle;
    }

    return {
      key: 'hill', scene,
      update(dt, st) {
        const mode = st.hillMode || 'modern';
        modernG.visible = mode === 'modern';
        hillGalletto.visible = mode === 'modern';
        era1929G.visible = mode === 'era1929' || mode === 'closed1995';
        closed1995G.visible = mode === 'closed1995';

        if (mode === 'era1929') {
          walkersG.visible = true;
          bulbMat.color.copy(MG.lin(0xffd27a));
          for (let i = 0; i < walkers.length; i++) {
            const w = walkers[i];
            w.u = (w.u + dt * 0.045 * w.dir + 1) % 1;
            w.g.position.x = MG.lerp(X_BALBI, X_CAM - 0.6, w.u);
            w.g.position.y = MG.lerp(Y_BALBI, Y_CAM, w.u) + 0.06 + Math.abs(Math.sin(w.u * 90)) * 0.04;
          }
          cyc += dt * 0.45;
          const k = 0.5 - 0.5 * Math.cos(cyc);
          updateOldLiftRope(oldLift1, MG.lerp(Y_CAM, Y_TOP - 1.5, k));
          updateOldLiftRope(oldLift2, MG.lerp(Y_TOP - 1.5, Y_CAM, k));
          topSheave1.rotation.z += dt * 0.9 * Math.sin(cyc);
          topSheave2.rotation.z -= dt * 0.9 * Math.sin(cyc);
          return;
        }

        if (mode === 'closed1995') {
          // 1995 closure: deserted pedestrian walkway (no horizontal car yet!) and parked vintage vertical lifts
          walkersG.visible = false;
          bulbMat.color.copy(MG.lin(0x645e54));
          updateOldLiftRope(oldLift1, Y_CAM);
          updateOldLiftRope(oldLift2, Y_CAM + 7.2);
          return;
        }

        // Modern 2004 mode: twin relay vs 2020-21 single-cabin shuttle
        const isSingle = st.balletMode === 'single';
        if (isSingle) {
          // Cabin 1 parked out-of-service in Lift 1 bay at top; Cabin 2 covers the whole L alone
          updatePlatformRope(plat1, Y_CAM);
          cab1.group.position.set(X_SHAFT - 0.4, Y_CAM, 0.25); cab1.group.rotation.z = 0; cab1.setGrip(0); cab1.setDoors(0);
          singleCyc = (singleCyc + dt) % 18;
          let py2 = Y_CAM, d2 = 0, grip2 = 0, movingH = 0, movingV = 0;
          if (singleCyc < 4.5) {
            const u = MG.smooth(0, 4.5, singleCyc);
            placeOnTunnel(cab2, u, -0.35); grip2 = 1; movingH = 1;
          } else if (singleCyc < 6.5) {
            const u = MG.smooth(4.5, 6.5, singleCyc);
            cab2.group.position.set(MG.lerp(X_CAM, X_SHAFT + 0.45, u), Y_CAM, MG.lerp(-0.35, -0.85, u));
            cab2.group.rotation.z = 0;
            camTyres.forEach((ty) => { ty.rotation.y += dt * 4.5; });
          } else if (singleCyc < 10.5) {
            const u = MG.smooth(6.5, 10.5, singleCyc);
            py2 = MG.lerp(Y_CAM, Y_TOP - 1.5, u);
            cab2.group.position.set(X_SHAFT + 0.45, py2, -0.85); cab2.group.rotation.z = 0; movingV = 1;
          } else if (singleCyc < 12.0) {
            py2 = Y_TOP - 1.5; d2 = 1;
            cab2.group.position.set(X_SHAFT + 0.45, py2, -0.85); cab2.group.rotation.z = 0;
          } else if (singleCyc < 15.0) {
            const u = MG.smooth(12.0, 15.0, singleCyc);
            py2 = MG.lerp(Y_TOP - 1.5, Y_CAM, u);
            cab2.group.position.set(X_SHAFT + 0.45, py2, -0.85); cab2.group.rotation.z = 0; movingV = -1;
          } else {
            const u = MG.smooth(15.0, 18.0, singleCyc);
            placeOnTunnel(cab2, 1 - u, -0.35); grip2 = 1; movingH = -1;
          }
          updatePlatformRope(plat2, py2);
          cab2.setGrip(grip2); cab2.setDoors(d2);
          if (movingH) { MG.ropeAdvance(hRope, movingH * dt * 4.5); lowWinchWheel.rotation.z -= movingH * dt * 4; cab2.spin(movingH * dt * 4.5); }
          if (movingV) topSheave2.rotation.z += movingV * dt * 3;
          return;
        }

        // Twin-cabin synchronized 2-leg symmetric relay (28 s seamless loop: no jump at wrap!)
        // Leg 1 (0..14s): Cab 1 Balbi->Top (via Lift 1), Cab 2 Top->Balbi (via Lift 2)
        // Leg 2 (14..28s): Cab 1 Top->Balbi (via Lift 1), Cab 2 Balbi->Top (via Lift 2)
        cyc = (cyc + dt) % 28;
        const leg2 = cyc >= 14;
        const lt = leg2 ? cyc - 14 : cyc;
        const upCab = leg2 ? cab2 : cab1, dnCab = leg2 ? cab1 : cab2;
        const upZ = leg2 ? -0.85 : 0.25, dnZ = leg2 ? 0.25 : -0.85;
        const upX = leg2 ? X_SHAFT + 0.45 : X_SHAFT - 0.4;
        const dnX = leg2 ? X_SHAFT - 0.4 : X_SHAFT + 0.45;
        let upPy = Y_CAM, dnPy = Y_CAM, hDir = 0, tyresSpin = 0;

        if (lt < 4.8) {
          // A: upCab runs Balbi->Camerone; dnCab descends Top->Camerone
          const u = MG.smooth(0, 4.8, lt);
          placeOnTunnel(upCab, u, -0.35); upCab.setGrip(1); upCab.setDoors(0); upCab.spin(dt * 4.5);
          dnPy = MG.lerp(Y_TOP - 1.5, Y_CAM, u);
          dnCab.group.position.set(dnX, dnPy, dnZ); dnCab.group.rotation.z = 0; dnCab.setGrip(0); dnCab.setDoors(0);
          hDir = 1;
          (leg2 ? topSheave1 : topSheave2).rotation.z -= dt * 3.0;
        } else if (lt < 7.4) {
          // B: Tyre relay swap in locale camerone!
          const u = MG.smooth(4.8, 7.4, lt);
          upCab.group.position.set(MG.lerp(X_CAM, upX, u), Y_CAM, MG.lerp(-0.35, upZ, u));
          upCab.group.rotation.z = 0; upCab.setGrip(0); upCab.setDoors(0); upCab.spin(dt * 0.8);
          dnCab.group.position.set(MG.lerp(dnX, X_CAM, u), Y_CAM, MG.lerp(dnZ, -0.35, u));
          dnCab.group.rotation.z = 0; dnCab.setGrip(u > 0.72 ? 1 : 0); dnCab.setDoors(0); dnCab.spin(-dt * 0.8);
          tyresSpin = 1;
        } else if (lt < 12.2) {
          // C: upCab climbs lift -> Top; dnCab runs Camerone -> Balbi
          const u = MG.smooth(7.4, 12.2, lt);
          upPy = MG.lerp(Y_CAM, Y_TOP - 1.5, u);
          upCab.group.position.set(upX, upPy, upZ); upCab.group.rotation.z = 0; upCab.setGrip(0); upCab.setDoors(0);
          placeOnTunnel(dnCab, 1 - u, -0.35); dnCab.setGrip(1); dnCab.setDoors(0); dnCab.spin(-dt * 4.5);
          hDir = -1;
          (leg2 ? topSheave2 : topSheave1).rotation.z += dt * 3.0;
        } else {
          // D: Boarding pause at Corso Dogali & Via Balbi (end doors slide open & close cleanly)
          const d = Math.sin(((lt - 12.2) / 1.8) * Math.PI);
          upPy = Y_TOP - 1.5;
          upCab.group.position.set(upX, upPy, upZ); upCab.group.rotation.z = 0; upCab.setGrip(0); upCab.setDoors(d);
          placeOnTunnel(dnCab, 0, -0.35); dnCab.setGrip(1); dnCab.setDoors(d);
        }

        updatePlatformRope(plat1, leg2 ? dnPy : upPy);
        updatePlatformRope(plat2, leg2 ? upPy : dnPy);
        if (hDir) { MG.ropeAdvance(hRope, hDir * dt * 4.5); lowWinchWheel.rotation.z -= hDir * dt * 4.0; }
        if (tyresSpin) camTyres.forEach((ty) => { ty.rotation.y += dt * 5.0; });
      }
    };
  };
})();
