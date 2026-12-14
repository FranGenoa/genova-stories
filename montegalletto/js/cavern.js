'use strict';
/* Scene 3: Locale Camerone — Underground Transfer Cavern (Stops 4, 5, and 13).
   Single-track rock bore fans into the curved double-track fork (Line 1 = 236.05 m, Line 2 = 233.88 m),
   flanked by floor/track-level red-hubbed motorised rubber tyres (traslatore) and two side-by-side
   vertical lift platforms equipped with blue geared drive motors and between-rail tyres.
   Orange Cabin 1 and Blue Cabin 2 execute the exact Montegalletto wheel-on-platform swap! */
(function () {
  const T = THREE, C = MG.COL;

  // Smooth S-curve centerline for Line 1 (+1.85 m) and Line 2 (-1.85 m) from x = -4.2 to x = +3.6
  function forkZ(x, side) {
    if (x <= -4.2) return 0;
    if (x >= 3.6) return side * 1.85;
    const u = (x + 4.2) / 7.8;
    return side * 1.85 * (u * u * (3 - 2 * u));
  }
  function forkYaw(x, side) {
    if (x <= -4.2 || x >= 3.6) return 0;
    const u = (x + 4.2) / 7.8;
    const dzdx = side * 1.85 * (6 * u * (1 - u)) / 7.8;
    return -Math.atan(dzdx);
  }

  MG.buildCavern = function () {
    const scene = new T.Scene();
    scene.background = new T.Color(0x21272e);
    scene.fog = new T.Fog(MG.lin(0x21272e), 22, 68);
    if (MG.envTex) scene.environment = MG.envTex;

    // Bright industrial subterranean lighting so tyres, blue motors, rails & cabins read with crisp clarity
    scene.add(new T.HemisphereLight(0xe4edf5, 0x4c4842, 0.58));
    const key = new T.DirectionalLight(0xfff5e4, 1.15);
    key.position.set(-4, 18, 16); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera; sc.left = -18; sc.right = 18; sc.bottom = -12; sc.top = 14; sc.near = 2; sc.far = 55;
    key.shadow.bias = -0.0005; scene.add(key);

    const staticG = MG.group(scene);
    const concT = MG.concreteTex(41, 0x9c998f, 6); concT.repeat.set(6, 3);
    const concMat = new T.MeshStandardMaterial({ map: concT, roughness: 0.9 });
    const floorT = MG.concreteTex(55, 0x777978, 8); floorT.repeat.set(8, 5);
    const floorMat = new T.MeshStandardMaterial({ map: floorT, roughness: 0.92 });
    const rockT = MG.rockTex(77, 0x564e46, true); rockT.repeat.set(5, 2);
    const rockMat = new T.MeshStandardMaterial({ map: rockT, roughness: 0.96 });
    const railMat = MG.metal(0x88919b, { roughness: 0.25, metalness: 0.88 });
    const steelMat = MG.metal(0x363d45, { roughness: 0.48, metalness: 0.65 });
    const safetyMat = MG.paint(0xe0a824, { roughness: 0.45 });
    const ledMat = MG.basic(0xfff7e0);

    /* ---- Cavern architecture (cutaway on +z side) ---- */
    // Cavern concrete floor & lift pit recess beneath x = 4.2..9.4
    MG.box(19, 0.5, 9.6, floorMat, staticG, -5.0, -0.3, 0, 2);
    MG.box(8.5, 0.4, 9.6, MG.mat(0x2a2f35), staticG, 7.2, -1.35, 0, 2); // shaft pit floor
    MG.box(0.5, 1.2, 9.6, concMat, staticG, 4.15, -0.75, 0, 2);        // pit edge curb
    // Back cavern concrete wall & rock surround (z = -4.6)
    MG.box(27, 6.2, 0.4, concMat, staticG, 0.2, 2.8, -4.6, 2);
    MG.box(28, 7.6, 1.8, rockMat, staticG, 0.2, 3.2, -5.6, 2);
    // Back shaft wall rising high into the circular vertical shaft (open toward +z & -x cavern entry!)
    const shaftBack = new T.CylinderGeometry(3.45, 3.45, 14, 30, 1, true, Math.PI * 0.35, Math.PI * 0.95);
    MG.mesh(shaftBack, new T.MeshStandardMaterial({ map: concT, roughness: 0.9, side: T.DoubleSide }), staticG, 6.8, 6.2, 0, 2);
    // Cavern ceiling beam & industrial light fixtures
    MG.box(18, 0.35, 9.4, concMat, staticG, -4.6, 5.65, 0, 2);
    for (let x = -11; x <= 2; x += 4.2) {
      [-2.2, 2.2].forEach((z) => MG.box(1.9, 0.08, 0.22, ledMat, staticG, x, 5.42, z, 0));
    }
    // Tunnel throat portal entering from Via Balbi on the left (x = -13.5)
    MG.box(1.2, 5.8, 3.2, rockMat, staticG, -13.2, 2.7, -3.1, 2);
    MG.box(1.2, 2.2, 9.4, rockMat, staticG, -13.2, 4.7, 0, 2);
    // Yellow safety walkway markings
    MG.box(8.2, 0.02, 0.12, safetyMat, staticG, -0.2, -0.04, -3.8, 0);
    MG.box(8.2, 0.02, 0.12, safetyMat, staticG, -0.2, -0.04, 3.8, 0);

    /* ---- 850 mm gauge track: straight single bore -> curved double-track fork! ---- */
    // Straight single track entering from x = -14 to x = -4.2
    [-0.425, 0.425].forEach((z) => MG.box(9.9, 0.08, 0.055, railMat, staticG, -9.15, -0.01, z, 3));
    for (let x = -13.5; x <= -4.4; x += 0.75) MG.box(0.16, 0.05, 1.35, steelMat, staticG, x, -0.04, 0, 2);

    // Curved Line 1 (+1) and Line 2 (-1) rails via procedural tubes along forkZ
    const addCurvedRails = (side) => {
      [-0.425, 0.425].forEach((rz) => {
        const pts = [];
        for (let i = 0; i <= 24; i++) {
          const x = MG.lerp(-4.2, 4.35, i / 24);
          const z = forkZ(x, side);
          const yaw = forkYaw(x, side);
          pts.push(new T.Vector3(x + Math.sin(yaw) * rz, -0.01, z + Math.cos(yaw) * rz));
        }
        const geo = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 28, 0.032, 6, false);
        MG.mesh(geo, railMat, staticG, 0, 0, 0, 3);
      });
      // curved sleepers
      for (let i = 0; i <= 11; i++) {
        const x = MG.lerp(-3.8, 3.8, i / 11);
        const s = MG.box(0.15, 0.045, 1.32, steelMat, staticG, x, -0.045, forkZ(x, side), 2);
        s.rotation.y = forkYaw(x, side);
      }
    };
    addCurvedRails(1);   // Line 1 (236.05 m) — front
    addCurvedRails(-1);  // Line 2 (233.88 m) — back

    // Switch point tongue actuator box at x = -4.2
    MG.box(0.55, 0.22, 0.42, safetyMat, staticG, -4.2, 0.08, 1.15, 3);
    MG.cyl(0.03, 1.0, 'z', steelMat, staticG, -4.2, 0.04, 0.6, 1, 8);

    // Overhead 15 mm haulage cable returning around horizontal/vertical bullwheel at switch throat
    MG.box(10.5, 0.14, 0.16, steelMat, staticG, -9.0, 3.24, 0, 1);
    const retWheel = MG.sheave2(0.42, 0.14, [0], MG.paint(0x2a604f), MG.paint(0x2a604f), 6);
    retWheel.rotation.x = Math.PI / 2;
    retWheel.position.set(-3.6, 2.98, 0);
    scene.add(retWheel);
    const boreRope = MG.ropeAlong([new T.Vector3(-14.0, 2.98, 0), new T.Vector3(-3.6, 2.98, 0)], 0.022, MG.ropeTex(0xc6ccd2), false);
    scene.add(boreRope);

    // Vertical shaft guide columns for Platform 1 & Platform 2
    [1.85, -1.85].forEach((pz) => {
      [4.55, 9.05].forEach((px) => {
        MG.box(0.12, 13.5, 0.12, steelMat, staticG, px, 6.1, pz - 1.18, 2);
        MG.box(0.12, 13.5, 0.12, steelMat, staticG, px, 6.1, pz + 1.18, 2);
      });
    });

    MG.bake(staticG);

    /* ---- Track-level motorised red-hubbed rubber tyres (traslatore) flanking the curving rails! ---- */
    const tyreMats = {
      rubber: MG.mat(C.rubber, { roughness: 0.92 }),
      redHub: MG.paint(C.redHub, { roughness: 0.35 }),
      steel: MG.metal(0xb0b8c0, { roughness: 0.3 })
    };
    const blueMotorMat = MG.paint(C.motorBlue, { roughness: 0.38 });
    const trackTyres1 = [], trackTyres2 = [];

    const addTrackTyres = (side, arr) => {
      const xs = [-2.5, -1.0, 0.5, 2.0, 3.35];
      xs.forEach((x) => {
        const cz = forkZ(x, side), yaw = forkYaw(x, side);
        [-1, 1].forEach((s) => {
          // Tyre mounted at floor/track level (y = 0.34) right outside the bogie's rub-rail (offset ±0.98)
          const off = s * 1.00;
          const tx = x + Math.sin(yaw) * off;
          const tz = cz + Math.cos(yaw) * off;
          const holder = MG.group(scene, tx, 0, tz);
          // Floor pedestal + compact blue drive motor underneath each tyre
          MG.cyl(0.08, 0.24, 'y', blueMotorMat, holder, 0, 0.12, 0, 1, 12);
          MG.box(0.26, 0.06, 0.26, steelMat, holder, 0, 0.03, 0, 1);
          const wheel = MG.buildTyre(0.17, 0.10, tyreMats);
          wheel.position.y = 0.34;
          holder.add(wheel);
          arr.push({ w: wheel, dir: -s }); // left/right tyres counter-rotate to drive cabin in +x
        });
      });
    };
    addTrackTyres(1, trackTyres1);
    addTrackTyres(-1, trackTyres2);

    /* ---- Twin vertical lift platforms (with 850 mm rails + blue gear-motors + between-rail tyres!) ---- */
    const makeLiftPlatform = (zCenter, accentHex) => {
      const g = MG.group(scene, 6.8, 0, zCenter);
      const motors = [], platTyres = [];
      // Heavy steel lift deck & overhead crosshead beam (snug around the compact 2.56 m cabin!)
      MG.box(3.40, 0.28, 2.32, steelMat, g, 0, -0.18, 0, 3);
      MG.box(3.40, 0.16, 2.32, MG.paint(accentHex, { roughness: 0.45 }), g, 0, 3.22, 0, 2);
      // 4 corner structural cage posts
      [-1.62, 1.62].forEach((dx) => [-1.1, 1.1].forEach((dz) => MG.box(0.11, 3.35, 0.11, steelMat, g, dx, 1.54, dz, 2)));
      // 850 mm rails ON THE LIFT PLATFORM (the wheeled car rolls straight onto these!)
      [-0.425, 0.425].forEach((rz) => MG.box(3.30, 0.075, 0.055, railMat, g, 0, -0.005, rz, 3));
      // Blue geared motors & between-rail horizontal rubber tyres (verified from Maspero build photos!)
      [-1.05, 0, 1.05].forEach((mx) => {
        const m = MG.rbox(0.46, 0.22, 0.32, 0.06, 'x', blueMotorMat, g, mx, -0.01, -0.14, 1);
        motors.push(m);
        const ty = MG.buildTyre(0.15, 0.09, tyreMats);
        ty.position.set(mx, 0.18, 0.16);
        g.add(ty); platTyres.push(ty);
      });
      // Wheel-lock chock clamps at ends of platform rails (pop up when cabin locks in!)
      const chockL = MG.box(0.16, 0.14, 0.98, safetyMat, g, -1.36, 0.02, 0, 1);
      const chockR = MG.box(0.16, 0.14, 0.98, safetyMat, g, 1.36, 0.02, 0, 1);
      // Hoist ropes extending up into the vertical shaft
      const ropes = [-0.18, 0.18].map((rz) => MG.cyl(0.024, 14, 'y', MG.metal(0xb0b8c0), g, 0, 10.2, rz, 0, 8));
      return {
        g, platTyres, chockL, chockR, ropes,
        setLock(locked) {
          const y = locked ? 0.09 : -0.06;
          chockL.position.y = y; chockR.position.y = y;
        }
      };
    };
    const plat1 = makeLiftPlatform(1.85, C.orange);
    const plat2 = makeLiftPlatform(-1.85, C.blue);

    /* ---- Hero Cabins: Orange Cabin 1 & Blue Cabin 2 ---- */
    const cab1 = MG.buildCabin({ id: 1, riders: true }); scene.add(cab1.group);
    const cab2 = MG.buildCabin({ id: 2, riders: true }); scene.add(cab2.group);

    /* ---- Bilingual 3D labels (matching MG_I18N.LABELS) ---- */
    const L = (set, key, x, y, z, dx, dy, par) => MG.label('cavern', set, key, par || scene, x, y, z, dx, dy);
    L('fork', 'cav_single', -9.2, 1.4, 0, -28, -42);
    L('fork', 'cav_fork', -1.8, 0.2, 0.4, -20, 52);
    L('fork', 'cav_tyres', 2.0, 0.36, 2.85, 34, 40);
    L('fork', 'cav_lift1', 6.8, 3.25, 1.85, 34, -36, plat1.g);

    L('handoff', 'cav_tyres', 2.0, 0.36, 2.85, -18, 52);
    L('handoff', 'cav_lock', 5.65, 0.25, 2.35, -24, 48);
    L('handoff', 'cav_lift1', 6.8, 3.25, 1.85, 34, -36, plat1.g);
    L('handoff', 'cav_lift2', 6.8, 3.25, -1.85, 22, -46, plat2.g);

    L('h2004', 'cav_lift1', 6.8, 3.25, 1.85, 34, -36, plat1.g);
    L('h2004', 'cav_lift2', 6.8, 3.25, -1.85, 22, -46, plat2.g);
    L('h2004', 'cav_tyres', 0.5, 0.36, 2.8, -22, 50);

    /* ---- Choreography state ---- */
    let cyc = 0, phase1 = 'tyres_in', phase2 = 'tyres_out', t = 0;

    function placeCabin(cab, x, side, y) {
      cab.group.position.set(x, y, forkZ(x, side));
      cab.group.rotation.y = forkYaw(x, side);
    }

    return {
      key: 'cavern', scene,
      get phase1() { return phase1; },
      get phase2() { return phase2; },
      update(dt, st) {
        t += dt;
        const cm = st.cavernMode || 'auto';
        if (cm === 'auto') {
          cyc = (cyc + dt) % 14.0;
        } else if (cm === 'arrive') {
          cyc = (cyc + dt * 0.85) % 3.5;
        } else if (cm === 'tyres') {
          cyc = 3.6 + ((t * 0.9) % 5.4);
        } else if (cm === 'depart') {
          cyc = 9.2 + ((t * 0.9) % 4.6);
        }

        let x1 = -11, y1 = 0, g1 = 1, lock1 = false, spin1 = 0, t1Dir = 0;
        let x2 = 6.8, y2 = 6.0, g2 = 0, lock2 = true, spin2 = 0, t2Dir = 0;

        if (cyc < 3.5) {
          const u = MG.smooth(0, 3.5, cyc);
          x1 = MG.lerp(-11.5, -3.4, u); y1 = 0;
          g1 = u < 0.72 ? 1 : MG.lerp(1, 0, (u - 0.72) / 0.28);
          spin1 = dt * 2.2;
          x2 = 6.8; y2 = MG.lerp(6.8, 0, u); g2 = 0; lock2 = u < 0.9;
          phase1 = 'approach'; phase2 = 'descend';
        } else if (cyc < 9.2) {
          const u = MG.smooth(3.5, 9.2, cyc);
          x1 = MG.lerp(-3.4, 6.8, u); y1 = 0; g1 = 0; spin1 = dt * 1.4; t1Dir = 1;
          x2 = MG.lerp(6.8, -3.6, u); y2 = 0; g2 = u > 0.88 ? (u - 0.88) / 0.12 : 0; spin2 = -dt * 1.4; t2Dir = -1;
          lock1 = u > 0.94; lock2 = false;
          phase1 = u > 0.92 ? 'lock' : 'tyres_in';
          phase2 = u > 0.86 ? 'clamp' : 'tyres_out';
        } else {
          const u = MG.smooth(9.2, 14.0, cyc);
          x1 = 6.8; y1 = MG.lerp(0, 6.8, u); g1 = 0; lock1 = true;
          x2 = MG.lerp(-3.6, -12.0, u); y2 = 0; g2 = 1; spin2 = -dt * 3.0;
          phase1 = u < 0.18 ? 'lock' : 'ascend';
          phase2 = 'tunnel';
        }

        placeCabin(cab1, x1, 1, y1); cab1.setGrip(g1); cab1.setDoors(0); cab1.spin(spin1);
        placeCabin(cab2, x2, -1, y2); cab2.setGrip(g2); cab2.setDoors(0); cab2.spin(spin2);

        plat1.g.position.y = y1; plat1.setLock(lock1);
        plat2.g.position.y = y2; plat2.setLock(lock2);

        // Spin track-level red-hubbed tyres & platform tyres whenever cabins are in the tyre zone
        const ts1 = t1Dir ? t1Dir * dt * 6.5 : dt * 1.2;
        const ts2 = t2Dir ? t2Dir * dt * 6.5 : -dt * 1.2;
        for (let i = 0; i < trackTyres1.length; i++) trackTyres1[i].w.rotation.y += ts1 * trackTyres1[i].dir;
        for (let i = 0; i < trackTyres2.length; i++) trackTyres2[i].w.rotation.y += ts2 * trackTyres2[i].dir;
        for (let i = 0; i < plat1.platTyres.length; i++) plat1.platTyres[i].rotation.y += t1Dir * dt * 6.5;
        for (let i = 0; i < plat2.platTyres.length; i++) plat2.platTyres[i].rotation.y += t2Dir * dt * 6.5;

        // Spin return bullwheel & advance overhead haulage rope
        MG.ropeAdvance(boreRope, dt * 3.2);
        retWheel.rotation.z -= dt * 4.5;

        // Subtle pulse on red hubs during tyre handoff stop
        const p = 0.5 + 0.5 * Math.sin(t * 4);
        tyreMats.redHub.emissive.copy(MG.lin(0xd93829));
        tyreMats.redHub.emissiveIntensity = st.hi === 'tyres' ? 0.18 + 0.22 * p : 0;
        blueMotorMat.emissive.copy(MG.lin(0x2874c4));
        blueMotorMat.emissiveIntensity = st.hi === 'tyres' ? 0.14 + 0.16 * p : 0;
      }
    };
  };
})();
