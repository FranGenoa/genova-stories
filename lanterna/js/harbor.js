'use strict';
/* Scene 5 (Stop 6 — Reading the double flash: Fl(2) W 20s):
   Maritime twilight offshore perspective looking back across the Diga Foranea breakwater
   and Ligurian Sea toward La Lanterna perched 117 m above the waves.
   - Rotating 4-panel OR 700 volumetric beams at [0, 45, 180, 225] deg (40 s per full rotation = 20 s double-flash cycle)
   - Synchronized with LN.flashIntensity so the offshore ship bridge & 20 s UI pulse-bar flash in exact lockstep
   - Modes: 'realtime' (1x = 20 s cycle), 'fast' (4x = 5 s cycle), 'reserve' (100 W FIR emergency lamp in maritime haze) */
(function () {
  const T = THREE;

  LN.buildHarbor = function (offshoreTower) {
    const scene = new T.Scene();
    scene.fog = new T.FogExp2(LN.COL.fogNight, 0.0068);
    LN.sky(scene, 0x081637, 0x070d19, LN.envNight);
    const coast = LN.coast(scene, 'night');

    // Cool moonlight / twilight rim lighting
    const moon = new T.DirectionalLight(0x88b0e0, 0.92);
    moon.position.set(-22, 30, 18);
    scene.add(moon);
    scene.add(new T.HemisphereLight(0x3a5882, 0x0a1322, 0.42));

    const root = LN.group(scene, 0, 0, 0);

    LN.docks(root, true);

    /* ---------- Capo di Faro Rock & La Lanterna Silhouette (at x = -12, z = -10) ---------- */
    const lanX = -12, lanZ = -10;
    const lanGrp = LN.group(root, lanX, 0, lanZ);

    const rockMat = LN.mat(0x786e62, { map: LN.ashlarTex(18,0xc2b7a8,18,28), roughness: .94, flatShading: true });
    const rock = new T.CylinderGeometry(2.94, 5.7, 7.2, 4);
    rock.rotateY(Math.PI / 4);
    LN.mesh(rock, rockMat, lanGrp, 0, 3.6, 0, 1);
    for (let i = 0; i < 6; i++) {
      const x = i * 2.2 - 5.5, h = i % 2 ? 2.6 : 2.1;
      LN.box(2.2, h, 4, rockMat, lanGrp, x, h / 2, 3.4, 0);
      LN.glow(lanGrp, x, h, 5.5, 0xffa348, 1.45);
    }

    offshoreTower.scale.setScalar(.72);
    offshoreTower.position.y = 7.2;
    lanGrp.add(offshoreTower);
    const aviation = offshoreTower.getObjectByName('aviationLight');
    aviation.material = aviation.material.clone();
    const lanternY = 7.2 + .72 * 18.49;
    LN.glow(lanGrp, 0, lanternY, .45, 0xffeda8, 4.6);
    for (const y of [7.35, 13.85]) {
      const light = new T.PointLight(0xffdb9b, 5.2, 8);
      light.position.set(.92, y + .67, 1.45);
      lanGrp.add(light);
      LN.glow(lanGrp, .25, y, 1.15, 0xffcc7c, 1.6);
    }
    const portLights = LN.group(root);
    for (let i = 0; i < 10; i++) {
      const x = i * 1.7 - 13;
      LN.box(.045,1.28,.045,rockMat,portLights,x,1.24,2.24,0);
      LN.glow(portLights,x,1.9,2.24,0xffb559,1.55);
    }
    LN.batch(portLights);

    // Rotating 4-panel volumetric twin beams (0°, 45°, 180°, 225°) with grayscale atmospheric fade
    const beamFadeTex = LN.beamFadeTex();
    const opticRot = LN.group(lanGrp, 0, lanternY, 0);
    const beamMat = new T.MeshBasicMaterial({
      color: LN.lin(LN.COL.beamWarm),
      alphaMap: beamFadeTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide
    });
    const beamCoreMat = new T.MeshBasicMaterial({
      color: LN.lin(LN.COL.beamCore),
      alphaMap: beamFadeTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide
    });
    const beamCones = [];
    LN.SPEC.panelAnglesDeg.forEach((deg) => {
      const bGrp = LN.group(opticRot, 0, 0, 0);
      bGrp.rotation.y = (deg * Math.PI) / 180;
      // Outer volumetric atmospheric cone (softly fading to zero at tip)
      const outerGeo = new T.ConeGeometry(2.1, 56, 20, 1, true);
      outerGeo.translate(0, -28, 0);
      outerGeo.rotateZ(Math.PI / 2);
      const outer = LN.mesh(outerGeo, beamMat, bGrp, 0.4, 0, 0, 0);
      // Inner sharp bright pencil core
      const innerGeo = new T.ConeGeometry(0.68, 52, 14, 1, true);
      innerGeo.translate(0, -26, 0);
      innerGeo.rotateZ(Math.PI / 2);
      const inner = LN.mesh(innerGeo, beamCoreMat, bGrp, 0.4, 0, 0, 0);
      beamCones.push(outer, inner);
    });

    /* ---------- Diga Foranea Harbor Breakwater (between Lanterna & offshore sea) ---------- */
    const digaMat = LN.mat(0x303949, { roughness: 0.92 });
    LN.box(46, 1.1, 2.2, digaMat, root, -6, 0.55, 6, 0);
    // Green & red harbour entrance beacon tips
    LN.cyl(0.24, 0.28, 1.4, 'y', LN.mat(0xdce2e8), root, 16.5, 1.2, 6, 0, 10);
    LN.mesh(new T.SphereGeometry(0.22, 10, 8), LN.basic(0x32d67a), root, 16.5, 2.1, 6, 0);
    LN.glow(root, 16.5, 2.1, 6, 0x32d67a, 2.8);
    for (let i = -24; i < 16; i += 3) LN.glow(root, i, 1.2, 6.91, 0xffbd59, 1);

    /* ---------- Approaching Offshore Vessel (Observer receiving Fl(2) W 20s) ---------- */
    const shipX = 13, shipZ = 14;
    const ship = LN.group(root, shipX, 0.5, shipZ);
    ship.rotation.y = -0.58;
    // Hull, deckhouse, funnel & warm cabin lights
    LN.box(6.4, 1.1, 1.7, LN.mat(0x233042), ship, 0, 0.25, 0, 0);
    LN.box(6.45, 0.28, 1.72, LN.mat(0x961c2c), ship, 0, -0.3, 0, 0);
    LN.box(1.9, 1.35, 1.35, LN.mat(0xd6dce4), ship, -1.6, 1.3, 0, 0);
    const bow = new T.CylinderGeometry(1, .45, 1.1, 3);
    bow.rotateY(Math.PI / 2);
    bow.scale(1.36, 1, .98);
    LN.mesh(bow, LN.mat(0x233042), ship, 3.75, .25, 0, 0);
    const windows = LN.basic(0xffdc94, { toneMapped: false });
    for (let i = 0; i < 5; i++) LN.box(.2, .19, 1.4, windows, ship, -2.3 + i * .35, 1.65, 0, 0);
    const railing = LN.mat(0xb0bec8);
    LN.box(2.15, .09, 1.59, railing, ship, -1.6, 2.01, 0, 0);
    LN.box(.07, 1.44, .07, railing, ship, 2.2, 1.47, 0, 0);
    for (let i = 0; i < 9; i++) LN.box(.04, .37, .04, railing, ship, -.5 + i * .45, .97, .82, 0);
    LN.box(3.7, .04, .04, railing, ship, 1.35, 1.16, .82, 0);
    LN.batch(ship);
    LN.cyl(0.26, 0.3, 0.95, 'y', LN.mat(0x961c2c), ship, -2.0, 2.25, 0, 0, 10);
    // Navigation lights (port red, starboard green, masthead white)
    LN.mesh(new T.SphereGeometry(0.12, 8, 8), LN.basic(0xff3838), ship, -1.2, 1.8, 0.72, 0);
    LN.mesh(new T.SphereGeometry(0.12, 8, 8), LN.basic(0x38e078), ship, -1.2, 1.8, -0.72, 0);
    LN.mesh(new T.SphereGeometry(0.14, 8, 8), LN.basic(0xfff4d4), ship, 2.2, 2.1, 0, 0);
    // Bridge flash-received glint halo (illuminates exactly when beam sweeps the ship!)
    const glintHalo = LN.glow(ship, -1, 1.75, .78, 0xfff6d0, 4);
    const shipFlashLight = new T.PointLight(0xfff2c2, 0, 14);
    shipFlashLight.position.set(-1.0, 2.2, 0);
    ship.add(shipFlashLight);

    // Observer azimuth angle from Lanterna to Ship (in Three.js rotation.y convention where +X beam rotates by -rotY in XZ)
    // Beam 0 starts along +X; rotating opticRot.rotation.y by theta moves +X to (cos(theta), -sin(theta))
    const dx = shipX - lanX;
    const dz = shipZ - lanZ;
    // Direction from Lanterna to Ship: (dx, dz). Matching (cos(theta), -sin(theta)) => obsRad = atan2(-dz, dx)
    const obsRad = Math.atan2(-dz, dx);

    /* ---------- Bilingual 3D Labels ---------- */
    LN.label('harbor', 'signal', 'hb_tower', lanGrp, 0, lanternY, 0, -40, -24);
    LN.label('harbor', 'signal', 'hb_range', ship, 0, 2.4, 0, 38, 14);
    LN.label('harbor', 'signal', 'hb_pair1', opticRot, 11, 0, 0, 44, -60);
    LN.label('harbor', 'signal', 'hb_diga', root, 2, 1.4, 6, -34, 18);
    LN.label('harbor', 'signal', 'hb_gap', opticRot, -4.6, 0, -11, -48, 62);

    const api = {
      scene,
      simT: 0,
      cycleS: 0,
      flashVal: 0,
      isFlash: false,
      update(dt, state) {
        const mode = (state && state.signalMode) || 'realtime';
        const speedMul = mode === 'fast' ? 4.0 : 1.0;
        api.simT += dt * speedMul;

        coast('night', api.simT);
        aviation.material.color.copy(LN.lin(LN.COL.redBeacon)).multiplyScalar(Math.sin(api.simT * 3.8) > .2 ? 1 : .2);
        ship.position.y = .5 + .07 * Math.sin(api.simT * 1.6);
        ship.rotation.z = .022 * Math.sin(api.simT * 1.1);
        const cyclePos = (api.simT % LN.SPEC.periodS); // 0 .. 20 s
        api.cycleS = cyclePos;

        // 40 s for 360 deg => angular speed = 2*PI / 40 rad/s
        const rotPhase = ((api.simT - .125) / LN.SPEC.revS) * Math.PI * 2;
        const rotY = obsRad - rotPhase;
        opticRot.rotation.y = rotY;
        const flashVal = LN.flashIntensity(rotY, obsRad);
        api.flashVal = flashVal;
        api.isFlash = cyclePos < .25 || (cyclePos >= 5 && cyclePos < 5.25);

        // Ship bridge glint + deck flash lighting
        glintHalo.material.opacity = flashVal;
        shipFlashLight.intensity = flashVal * 4.2;

        // The relative lengths illustrate nominal range, not a visibility forecast.
        const isRes = mode === 'haze' || mode === 'reserve';
        scene.fog.density = isRes ? .0102 : .0068;
        beamMat.opacity = isRes ? .086 : .13;
        beamCoreMat.opacity = isRes ? .19 : .28;
        const beamLenScale = isRes ? LN.SPEC.reserveNm / LN.SPEC.mainNm : 1;
        beamCones.forEach(c => { c.scale.x = beamLenScale; });
      }
    };
    return api;
  };
})();
