'use strict';
/* Scene 4: The 69.33-metre Circular Vertical Shaft & Corso Dogali Hoist Room (Stop 6).
   Verified engineering details:
   - 5 m diameter circular rock shaft sliced open on +z face.
   - Masonry-separated service staircase & emergency exit doors on the left arc.
   - Wheeled Orange Cabin 1 locked intact onto 850 mm rails inside the vertical lift cage (1.6 m/s; 0.1 m/s docking).
   - Upper hoist machine room occupying the 1929 footprint at Corso Dogali (AC traction winches; no undocumented counterweights).
   - Auxiliary battery accumulators (fail-safe blackout mode climbs cabin to Corso Dogali under amber emergency lighting).
   - Corso Dogali street exit with wrought-iron galletto (rooster) sign & Castello d'Albertis spire behind. */
(function () {
  const T = THREE, C = MG.COL;

  MG.buildShaft = function () {
    const scene = new T.Scene();
    scene.background = new T.Color(C.fog);
    scene.fog = new T.Fog(MG.lin(C.fog), 34, 115);
    MG.sky(scene, C.fog);

    const sun = MG.sun(scene, [-14, 34, 24], [-18, 18, -6, 26], 90, 1.05);
    // Emergency amber shaft light (lights up in blackout battery mode!)
    const emergLight = new T.PointLight(0xffa428, 0, 26, 1.5);
    emergLight.position.set(0.6, 11, 2.5);
    scene.add(emergLight);

    const staticG = MG.group(scene);
    const Y_BOT = 0.0;
    const Y_TOP_LANDING = 13.8; // Corso Dogali upper landing (94.60 m a.s.l.)
    const Y_MACH = 17.55;       // Leave clearance above the cage crosshead at the top landing.

    const concT = MG.concreteTex(61, 0xa29f95, 6); concT.repeat.set(3, 8);
    const concMat = new T.MeshStandardMaterial({ map: concT, roughness: 0.9 });
    const rockT = MG.rockTex(72, 0x62594f, true); rockT.repeat.set(3, 6);
    const rockMat = new T.MeshStandardMaterial({ map: rockT, roughness: 0.96 });
    const brickT = MG.concreteTex(83, 0xa36450, 10); brickT.repeat.set(2, 6);
    const brickMat = new T.MeshStandardMaterial({ map: brickT, roughness: 0.9 });
    const railMat = MG.metal(0x88929c, { roughness: 0.25, metalness: 0.88 });
    const steelMat = MG.metal(0x343b43, { roughness: 0.48, metalness: 0.65 });
    const motorBlue = MG.paint(C.motorBlue, { roughness: 0.36 });
    const winchGreen = MG.paint(0x2c6152, { roughness: 0.42 });
    const safetyMat = MG.paint(0xe0a824, { roughness: 0.45 });
    const grassMat = MG.mat(0x6d875c, { roughness: 0.95 });
    const paveMat = MG.mat(0xc0baa8, { roughness: 0.9 });

    /* ---- 5 m diameter circular rock shaft (open strictly toward +z camera!) ---- */
    const R_SHAFT = 2.85;
    const shaftH = Y_TOP_LANDING + 3.2;
    const linerGeo = new T.CylinderGeometry(R_SHAFT, R_SHAFT, shaftH, 32, 1, true, Math.PI * 0.42, Math.PI * 1.16);
    MG.mesh(linerGeo, new T.MeshStandardMaterial({ map: concT, roughness: 0.9, side: T.DoubleSide }), staticG, 0.3, shaftH / 2 - 0.6, -0.3, 2);
    // Surrounding bedrock cutaway flanks (strictly behind the open shaft face)
    const rockOuter = new T.CylinderGeometry(R_SHAFT + 1.5, R_SHAFT + 1.5, Y_TOP_LANDING + 0.4, 24, 1, true, Math.PI * 0.42, Math.PI * 1.16);
    MG.mesh(rockOuter, new T.MeshStandardMaterial({ map: rockT, roughness: 0.96, side: T.DoubleSide }), staticG, 0.3, Y_TOP_LANDING / 2 - 0.4, -0.3, 2);
    MG.box(3.8, Y_TOP_LANDING + 0.6, 2.2, rockMat, staticG, 4.9, Y_TOP_LANDING / 2 - 0.3, -1.7, 3);
    MG.box(3.8, Y_TOP_LANDING + 0.6, 2.2, rockMat, staticG, -4.6, Y_TOP_LANDING / 2 - 0.3, -1.7, 3);

    // Concrete horizontal collar rings every 3.4 m along the back arc of the shaft
    for (let y = 1.8; y < Y_TOP_LANDING; y += 3.4) {
      const ring = new T.TorusGeometry(R_SHAFT - 0.06, 0.08, 8, 28, Math.PI * 1.12);
      ring.rotateX(Math.PI / 2); ring.rotateY(-Math.PI * 1.06);
      MG.mesh(ring, concMat, staticG, 0.3, y, -0.3, 0);
    }

    // Masonry-separated service staircase & emergency exit doors on the left arc (-x)
    MG.box(0.24, Y_TOP_LANDING + 0.2, 2.1, brickMat, staticG, -1.65, Y_TOP_LANDING / 2 - 0.2, -0.5, 3);
    for (let y = 0.4; y < Y_TOP_LANDING - 0.5; y += 2.2) {
      // Spiral/switchback metal stair treads visible behind the cutaway masonry partition
      MG.box(1.1, 0.1, 1.3, steelMat, staticG, -2.35, y, -0.6, 2);
      for (let s = 0; s < 5; s++) {
        MG.box(0.32, 0.06, 0.95, steelMat, staticG, -2.2 - s * 0.14, y + 0.42 * s, -0.35, 1);
      }
      // Emergency exit door in masonry wall every other landing
      if (Math.round(y) % 2 === 0) {
        MG.box(0.08, 1.65, 0.78, MG.paint(0x3a7054), staticG, -1.52, y + 0.85, -0.45, 1);
        MG.box(0.09, 0.14, 0.34, MG.basic(0x52e078), staticG, -1.50, y + 1.82, -0.45, 0); // green exit sign
      }
    }

    // Twin T-section vertical steel guide rails for Lift 1
    [-1.18, 1.18].forEach((dx) => {
      MG.box(0.10, shaftH, 0.14, railMat, staticG, 0.55 + dx, shaftH / 2 - 0.4, -0.95, 2);
      MG.box(0.10, shaftH, 0.14, railMat, staticG, 0.55 + dx, shaftH / 2 - 0.4, 0.65, 2);
    });

    /* ---- Corso Dogali Upper Landing (94.60 m) & Wrought-Iron Galletto Sign ---- */
    MG.box(16, 0.55, 7.7, paveMat, staticG, 0.6, Y_TOP_LANDING - 0.28, -5.5, 3);
    MG.box(4.8, 0.55, 4.4, paveMat, staticG, 4.9, Y_TOP_LANDING - 0.28, 1.8, 3);
    MG.box(5.0, 0.55, 4.4, grassMat, staticG, -4.8, Y_TOP_LANDING - 0.28, 1.8, 3);
    // Upper portal stone facade & glass lobby doors
    MG.box(5.4, 3.2, 0.35, MG.mat(0xdad2bf), staticG, 3.8, Y_TOP_LANDING + 1.6, -1.6, 3);
    MG.box(1.5, 2.35, 0.12, MG.glass(0x284357, 0.42), staticG, 3.1, Y_TOP_LANDING + 1.2, -1.4, 0);
    // Stone Corso Dogali balustrade & ochre portal pier supporting the iconic wrought-iron Galletto sign
    MG.box(4.6, 0.95, 0.24, MG.mat(0xd4ccb8), staticG, 4.9, Y_TOP_LANDING + 0.48, 3.7, 3);
    MG.box(0.42, 4.15, 0.56, MG.mat(0xc39c62, { roughness: 0.9 }), staticG, 3.25, Y_TOP_LANDING + 2.08, 1.8, 3);
    MG.box(0.50, 0.14, 0.64, MG.mat(0xa88652, { roughness: 0.88 }), staticG, 3.25, Y_TOP_LANDING + 4.18, 1.8, 2);

    // Clickable 3D Blender-sculpted Galletto sign mounted on the Corso Dogali pier! (in scene, not staticG)
    const gallettoSign = MG.buildGallettoSign({ scale: 0.96, stay: true });
    gallettoSign.position.set(3.45, Y_TOP_LANDING + 2.42, 1.8);
    scene.add(gallettoSign);

    // Castello d'Albertis peeking heroically in the sunlit distance above Corso Dogali
    const castleBg = MG.buildCastello(0.55);
    castleBg.position.set(-4.8, Y_TOP_LANDING + 0.02, -6.2);
    castleBg.rotation.y = 0.35;
    staticG.add(castleBg);

    /* ---- Upper Hoist Machine Room (1929 footprint) + Auxiliary Battery Backup Racks ---- */
    // Machine room floor slab & open cutaway walls
    MG.box(6.8, 0.32, 4.8, concMat, staticG, 0.6, Y_MACH - 0.16, -0.5, 3);
    MG.box(6.8, 3.0, 0.3, MG.mat(0xd7cfbe), staticG, 0.6, Y_MACH + 1.5, -2.75, 3);
    MG.box(7.2, 0.32, 5.2, MG.mat(0x4b555e), staticG, 0.6, Y_MACH + 3.1, -0.5, 3);
    // AC Traction Hoist Motor & Rossi Gearbox (mounted above shaft)
    MG.rbox(1.5, 0.95, 1.0, 0.15, 'x', winchGreen, staticG, -0.65, Y_MACH + 0.68, -0.25, 3);
    MG.box(0.9, 0.85, 0.95, motorBlue, staticG, -1.75, Y_MACH + 0.62, -0.25, 3);
    MG.box(2.8, 0.22, 1.35, steelMat, staticG, -0.6, Y_MACH + 0.11, -0.25, 2);

    // Auxiliary Battery Backup Cabinets (accumulatori di emergenza) — glowing amber in blackout mode!
    const battMat = MG.metal(0x3a424b, { roughness: 0.5 });
    const battLedMat = MG.basic(0x3bd16f);
    const conduitMat = MG.mat(0x5a626b, { roughness: 0.45 });
    MG.box(1.45, 1.85, 0.85, battMat, staticG, 2.75, Y_MACH + 0.93, -1.55, 3);
    MG.box(1.32, 0.28, 0.04, MG.mat(0x1f252c), staticG, 2.75, Y_MACH + 1.52, -1.11, 0);
    const battLed = MG.box(0.95, 0.12, 0.05, battLedMat, scene, 2.75, Y_MACH + 1.52, -1.09, 0);
    // Power conduit connecting battery rack -> AC traction hoist motor
    const conduit = MG.cyl(0.055, 3.6, 'x', conduitMat, scene, 0.95, Y_MACH + 1.65, -1.15, 0, 10);

    // Shaft interior ceiling lamp strips (turn amber in blackout mode)
    const shaftLampMat = MG.basic(0xfff4d8);
    const shaftLamps = [];
    for (let y = 2.0; y <= 13.0; y += 3.6) {
      shaftLamps.push(MG.box(0.14, 0.72, 0.12, shaftLampMat, scene, 2.65, y, -0.2, 0));
    }

    MG.bake(staticG);

    /* ---- Dynamic Traction Sheave & Vertical Lift Cage carrying Wheeled Orange Cabin 1! ---- */
    const hoistSheave = MG.sheave2(0.76, 0.28, [-0.07, 0, 0.07], winchGreen, winchGreen, 6);
    hoistSheave.position.set(0.55, Y_MACH + 0.95, -0.15);
    scene.add(hoistSheave);

    // Vertical lift cage (snug around the compact 2.56 m cabin, with 850 mm rails & blue gear-motors)
    const cage = MG.group(scene, 0.55, Y_BOT, -0.15);
    MG.box(3.25, 0.26, 2.25, steelMat, cage, 0, -0.16, 0, 3);
    MG.box(3.25, 0.16, 2.25, MG.paint(C.orange, { roughness: 0.45 }), cage, 0, 3.16, 0, 2);
    [-1.56, 1.56].forEach((dx) => [-1.06, 1.06].forEach((dz) => MG.box(0.10, 3.28, 0.10, steelMat, cage, dx, 1.50, dz, 2)));
    // 850 mm rails ON THE CAGE FLOOR + yellow wheel-lock chocks!
    [-0.425, 0.425].forEach((rz) => MG.box(3.15, 0.07, 0.05, railMat, cage, 0, -0.005, rz, 3));
    [-1.06, 1.06].forEach((cx) => MG.box(0.15, 0.14, 0.96, safetyMat, cage, cx, 0.08, 0, 1));
    // Blue gear-motors between the platform rails
    [-0.95, 0, 0.95].forEach((mx) => MG.rbox(0.42, 0.18, 0.28, 0.05, 'x', motorBlue, cage, mx, -0.02, -0.12, 1));
    // Guide shoes hugging the shaft's vertical T-rails
    [-1.18, 1.18].forEach((dx) => [-0.8, 0.8].forEach((dz) => {
      MG.box(0.18, 0.34, 0.18, safetyMat, cage, dx, 0.1, dz, 1);
      MG.box(0.18, 0.34, 0.18, safetyMat, cage, dx, 3.05, dz, 1);
    }));

    // Hero Orange Cabin 1 sitting completely intact on its 4 flanged steel rail wheels INSIDE the cage!
    const cabin = MG.buildCabin({ id: 1, riders: true });
    cabin.setGrip(0); // roof grip detached for the vertical climb!
    cage.add(cabin.group);

    // Three multi-strand vertical steel hoist ropes connecting cage crosshead -> upper hoist sheave
    const hoistRopes = [-0.07, 0, 0.07].map((rz) => MG.cyl(0.022, 1, 'y', MG.metal(0xb6bec6), scene, 1.29, Y_MACH, -0.15 + rz, 0, 8));

    /* ---- Bilingual 3D labels (matching MG_I18N.LABELS) ---- */
    const L = (set, key, x, y, z, dx, dy, par) => MG.label('shaft', set, key, par || scene, x, y, z, dx, dy);
    L('shaft', 'sh_winch', -0.4, Y_MACH + 1.0, 0.5, -36, -42);
    L('shaft', 'sh_batt', 2.8, Y_MACH + 1.2, -0.9, 34, -34);
    const gallLab = L('shaft', 'sh_galletto', 4.6, Y_TOP_LANDING + 2.45, 1.8, 18, 28);
    L('shaft', 'sh_stair', -2.3, 7, 0.2, -40, 0);
    L('shaft', 'sh_cage', 1.56, 2.8, 1.06, 38, 12, cage);
    L('shaft', 'sh_clamps', -1.06, 0.12, 0.48, -42, 24, cage);
    gallLab.chip.classList.add('click');
    gallLab.el.style.pointerEvents = 'auto';
    gallLab.chip.addEventListener('click', () => { if (MG.openGallettoModal) MG.openGallettoModal(); });

    let yPos = 2.0, v = MG.VV, dir = 1, doorOpen = 0, t = 0, lastMode;

    return {
      key: 'shaft', scene, sign: gallettoSign,
      get altitude() { return 25.27 + yPos / Y_TOP_LANDING * 69.33; },
      get vSpeed() { return Math.abs(v); },
      update(dt, st) {
        t += dt;
        const sm = st.shaftMode || 'climb';
        const TOP_Y = Y_TOP_LANDING;
        const isBlackout = sm === 'blackout';
        if (st.snap || lastMode !== sm) {
          if (sm === 'dock') yPos = TOP_Y - 1.4;
          if (isBlackout && yPos >= TOP_Y - 0.1) yPos = TOP_Y * 0.45;
          if (sm === 'climb') {
            if (st.snap) yPos = Y_BOT;
            dir = yPos >= TOP_Y ? -1 : 1;
            v = dir * MG.VV;
          }
          doorOpen = 0;
          lastMode = sm;
        }
        const previousY = yPos;

        // Adjust lighting for normal Ligurian sun vs emergency battery blackout!
        sun.intensity = MG.approach(sun.intensity, isBlackout ? 0.32 : 1.05, 4, dt);
        emergLight.intensity = MG.approach(emergLight.intensity, isBlackout ? 1.8 + 0.5 * Math.sin(t * 5) : 0, 5, dt);
        battLedMat.color.copy(MG.lin(isBlackout ? 0xffaa1d : 0x3bd16f));
        conduitMat.emissive.copy(MG.lin(0xff9b19));
        conduitMat.emissiveIntensity = isBlackout ? 0.45 + 0.35 * Math.sin(t * 6) : 0;
        shaftLampMat.color.copy(MG.lin(isBlackout ? 0xffb347 : 0xfff4d8));
        void battLed; void conduit; void shaftLamps;

        if (sm === 'climb') {
          doorOpen = MG.approach(doorOpen, 0, 5, dt);
          const targetV = dir * MG.VV;
          v = MG.approach(v, targetV, 2.5, dt);
          yPos += v * dt * 1.15;
          if (yPos >= TOP_Y && v > 0) { yPos = TOP_Y; dir = -1; v = 0; }
          if (yPos <= Y_BOT && v < 0) { yPos = Y_BOT; dir = 1; v = 0; }
        } else if (sm === 'dock') {
          // Gentle 0.1 m/s final docking into Corso Dogali + open glazed end doors!
          const dist = TOP_Y - yPos;
          if (dist > 0.01) {
            v = 0.1;
            yPos = Math.min(TOP_Y, yPos + 0.32 * dt);
            doorOpen = MG.approach(doorOpen, 0, 4, dt);
          } else {
            yPos = TOP_Y; v = 0;
            doorOpen = MG.approach(doorOpen, 1, 3, dt);
          }
        } else if (isBlackout) {
          // Fail-safe battery backup climbs the cabin steadily to Corso Dogali and opens doors
          const dist = TOP_Y - yPos;
          if (dist > 0.02) {
            v = 0.85;
            yPos = Math.min(TOP_Y, yPos + 1.1 * dt);
            doorOpen = MG.approach(doorOpen, 0, 4, dt);
          } else {
            yPos = TOP_Y; v = 0;
            doorOpen = MG.approach(doorOpen, 1, 3, dt);
          }
        }

        cage.position.y = yPos;
        cabin.setDoors(doorOpen);
        hoistSheave.rotation.z += (yPos - previousY) / 0.74;

        // Keep hoist cables taut between cage crosshead & upper traction sheave
        const rTop = Y_MACH + 0.95;
        const rBot = yPos + 3.18;
        const rLen = Math.max(0.2, rTop - rBot);
        for (let i = 0; i < hoistRopes.length; i++) {
          hoistRopes[i].scale.y = rLen;
          hoistRopes[i].position.y = rBot + rLen / 2;
        }
      }
    };
  };
})();
