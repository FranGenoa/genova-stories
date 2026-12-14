'use strict';
/* Scene 3 (Stop 4: Inside the 4-metre L4 lantern & Stop 12: 1840-1936 Fresnel & Navy):
   Scale: 1 unit = 1 metre.
   - Circular L4 lantern (diameter 4.0 m -> radius 2.0 u, glazing 3.48 m tall)
   - Painted cupola above the glazed drum (front cutaway open for clear viewing)
   - Rotating OR 700 Fresnel optic (350 mm focal distance) with 4 lenticular panels at 0, 45, 180, 225 deg
   - Switchable AL 1000 W main halogen / LABI 100 W FIR emergency lamp / pre-1970 falling-weight clockwork
   - 1840 historical mode revealing Giovanni Plana's wheeled chariot ring & clockwork drum */
(function () {
  const T = THREE;

  LN.buildLantern = function () {
    const scene = new T.Scene();
    scene.fog = new T.FogExp2(LN.COL.fog, 0.012);
    const sky = LN.sky(scene, 0x536b80, 0x253a52, LN.envDay);
    LN.sun(scene, [-12, 18, 16], [-6, 6, -4, 8], 50, .94);

    const root = LN.group(scene, 0, 0, 0);

    const ironMat = LN.metal(LN.COL.iron, { roughness: 0.42, metalness: 0.82 });
    const brassMat = LN.metal(LN.COL.brass, { roughness: 0.25, metalness: 0.9 });
    const stoneMat = LN.mat(0x968775, { roughness: 0.86 });
    const deckMat = LN.metal(0x4a525a, { roughness: 0.58, metalness: 0.65 });
    const glassMat = LN.glass(0xdaf3ff, 0.24);
    const fresnelGlass = LN.fresnelMat(0x9adfff);
    fresnelGlass.color.copy(LN.lin(0x86c9dc));
    fresnelGlass.opacity = .56;

    // Upper tower gallery slab (y = 0)
    LN.box(5.6, 0.45, 5.6, stoneMat, root, 0, -0.22, 0, 3);
    // Exterior cast-iron circular catwalk ring around lantern
    const catwalkGeo = new T.RingGeometry(2.05, 2.55, 36);
    catwalkGeo.rotateX(-Math.PI / 2);
    LN.mesh(catwalkGeo, deckMat, root, 0, 0.04, 0, 2);

    // Circular service floor inside lantern
    LN.cyl(2.0, 2.0, 0.14, 'y', deckMat, root, 0, 0.07, 0, 2, 36);

    /* The back of the drum is retained in section. */
    const drumMat = LN.mat(0x696e6b, { side: T.DoubleSide, metalness: .32, roughness: .6 });
    const muretteGeo = new T.CylinderGeometry(2.02, 2.04, 1.15, 32, 1, true, Math.PI * 0.34, Math.PI * 1.32);
    LN.mesh(muretteGeo, drumMat, root, 0, 0.6, 0, 3);
    // Top & bottom brass cornice rings on murette
    const ringGeo = new T.TorusGeometry(2.02, 0.055, 10, 36, Math.PI * 1.32);
    ringGeo.rotateX(Math.PI / 2);
    ringGeo.rotateY(-Math.PI * .84);
    LN.mesh(ringGeo, ironMat, root, 0, 1.18, 0, 1);

    /* ---------- Glazed L4 Lantern Cylinder (3.48 m tall, front window open for cutaway) ---------- */
    const glazeGeo = new T.CylinderGeometry(1.96, 1.96, 3.48, 32, 1, true, Math.PI * 0.34, Math.PI * 1.32);
    LN.mesh(glazeGeo, glassMat, root, 0, 1.18 + 1.74, 0, 0);

    const rails = LN.group(root);
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (.34 + i / 12 * 1.32);
      const x = Math.sin(a), z = Math.cos(a);
      LN.cyl(.034,.034,3.48,'y',ironMat,rails,x*1.97,2.92,z*1.97,0,8);
      LN.cyl(.026,.026,1.1,'y',ironMat,rails,x*2.49,.59,z*2.49,0,8);
      LN.cyl(.038,.038,1.12,'y',deckMat,rails,x*2.03,.6,z*2.03,0,8);
      for (const y of [.12,1.14,2.32,3.48,4.61]) LN.mesh(new T.SphereGeometry(.047, 8, 6),brassMat,rails,x*1.94,y,z*1.94,0);
    }
    LN.batch(rails);
    // Horizontal glazing transoms
    [2.32, 3.48, 4.64].forEach((y) => {
      const tr = new T.TorusGeometry(1.97, 0.032, 8, 36, Math.PI * 1.32);
      tr.rotateX(Math.PI / 2);
      tr.rotateY(-Math.PI * 0.84);
      LN.mesh(tr, ironMat, root, 0, y, 0, 0);
    });
    for (const y of [.58,1.14]) {
      const rail = ringGeo.clone();
      rail.scale(1.235,.6,1.235);
      LN.mesh(rail, ironMat, root, 0, y, 0, 0);
    }

    /* ---------- Copper Cupola Dome + 1970 Red Aviation Warning Beacon ---------- */
    const cupola = LN.cupola(root, 4.66, 2.04, true);
    const oldCupola = LN.cupola(root, 4.66, 2.04, false);
    const aeroMat = LN.basic(LN.COL.redBeacon);
    const aeroLight = new T.PointLight(0xff2b2b, 1.2, 6);
    aeroLight.position.set(0, 2.37, 0);
    cupola.add(aeroLight);
    LN.mesh(new T.SphereGeometry(.116, 14, 10), aeroMat, cupola, 0, 2.37, 0, 0);
    const warning = LN.glow(cupola, 0, 2.37, .12, 0xff2323, 1.25);

    /* ---------- Central Cast-Iron Pedestal & Drive Mechanisms ---------- */
    // Cast-iron service pedestal (y = 0 .. 2.05)
    LN.cyl(0.68, 0.86, 1.72, 'y', ironMat, root, 0, 0.86, 0, 3, 24);
    LN.cyl(0.95, 0.72, 0.24, 'y', ironMat, root, 0, 1.84, 0, 3, 24);
    const detail = LN.group(root);
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16, x = Math.sin(a), z = Math.cos(a);
      LN.box(.075,.15,.1,brassMat,detail,x*.945,1.9,z*.945,1).rotation.y = a;
      LN.cyl(.046,.046,.084,'y',brassMat,detail,x*1.15,.17,z*1.15,1,6);
      if (i%4===0) LN.strut(detail,deckMat,[x*.86,.17,z*.86],[x*.69,1.7,z*.69],.048);
    }
    LN.batch(detail);

    // Modern 1970 electric rotation drive motor + gear pinion (front-right of pedestal)
    const elecDriveGrp = LN.group(root, 0.92, 1.55, 0.45);
    LN.cyl(0.2, 0.2, 0.52, 'x', LN.metal(0x2d4a6a, { roughness: 0.35, metalness: 0.7 }), elecDriveGrp, 0, 0, 0, 2, 16);
    const elecGear = LN.cyl(0.16, 0.16, 0.08, 'y', brassMat, elecDriveGrp, -0.22, 0.34, -0.1, 1, 16);

    // Pre-1970 Falling-Weight Clockwork (orologio peso motore) + 1840 Wheeled Chariot
    const clockworkGrp = LN.group(root, 0, 0, 0);
    // Brass clockwork housing & toothed drum
    LN.box(0.56, 0.68, 0.48, brassMat, clockworkGrp, -0.96, 1.32, 0.35, 2);
    const clockGear1 = LN.cyl(0.24, 0.24, 0.09, 'z', brassMat, clockworkGrp, -0.96, 1.42, 0.62, 1, 18);
    const clockGear2 = LN.cyl(0.14, 0.14, 0.09, 'z', ironMat, clockworkGrp, -0.76, 1.18, 0.62, 1, 14);
    for (const [gear, count, radius] of [[clockGear1,24,.24],[clockGear2,14,.14]]) {
      const teeth = LN.group(gear);
      for (let i = 0; i < count; i++) {
        const a = i * Math.PI * 2 / count;
        LN.box(.031,.052,.085,brassMat,teeth,Math.sin(a)*radius,Math.cos(a)*radius,0,1).rotation.z = -a;
      }
      LN.batch(teeth);
      LN.cyl(.045,.045,.16,'z',deckMat,gear,0,0,0,1);
    }
    // Descending cast-iron counterweight inside drop tube
    LN.cyl(0.018, 0.018, 1.55, 'y', ironMat, clockworkGrp, -0.96, 0.75, 0.35, 0, 8);
    const dropWeight = LN.cyl(0.16, 0.16, 0.42, 'y', LN.metal(0x3a3e44), clockworkGrp, -0.96, 0.55, 0.35, 2, 14);
    clockworkGrp.visible = false;

    // 1840 Giovanni Plana wheeled chariot ring (conical brass rollers around the bearing track)
    const chariotGrp = LN.group(root, 0, 1.98, 0);
    LN.mesh(new T.TorusGeometry(0.84, 0.045, 10, 32), brassMat, chariotGrp, 0, 0, 0, 1).rotation.x = Math.PI / 2;
    const chariotWheels = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const wg = LN.group(chariotGrp, Math.cos(a) * 0.84, 0.06, Math.sin(a) * 0.84);
      wg.rotation.y = -a;
      const w = LN.cyl(0.085, 0.085, 0.06, 'x', brassMat, wg, 0, 0, 0, 1, 12);
      chariotWheels.push(w);
    }

    /* ---------- Rotating OR 700 Fresnel Optic (4 Panels at 0°, 45°, 180°, 225°) ---------- */
    const opticRot = LN.group(root, 0, 2.95, 0);
    // Top & bottom brass mounting rings
    const botRing = LN.mesh(new T.TorusGeometry(0.84, 0.055, 12, 36), brassMat, opticRot, 0, -0.84, 0, 2);
    botRing.rotation.x = Math.PI / 2;
    const topRing = LN.mesh(new T.TorusGeometry(0.84, 0.055, 12, 36), brassMat, opticRot, 0, 0.84, 0, 2);
    topRing.rotation.x = Math.PI / 2;

    // Brass vertical stiles & 4 genuine Fresnel lenticular panels paired at 45° and 135°
    const beamMat = new T.MeshBasicMaterial({
      color: LN.lin(LN.COL.beamWarm),
      alphaMap: LN.beamFadeTex(),
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide
    });

    const modernOptic = LN.group(opticRot), antique = LN.group(opticRot);
    for (let i = 0; i < 14; i++) {
      const prism = new T.TorusGeometry(.72 - .004 * (i - 6.5) ** 2, .054, 8, 48);
      prism.rotateX(Math.PI / 2);
      LN.mesh(prism, fresnelGlass, antique, 0, (i - 6.5) * .106, 0, 0);
    }
    LN.cyl(.18,.27,.21,'y',brassMat,antique,0,-.22,0,1);
    const wick = LN.mesh(new T.SphereGeometry(.1,16,12),LN.basic(0xffcc67),antique,0,.04,0,0);
    wick.scale.y = 1.9;
    LN.SPEC.panelAnglesDeg.forEach((deg) => {
      const pGrp = LN.group(modernOptic, 0, 0, 0);
      pGrp.rotation.y = (deg * Math.PI) / 180;
      const panel = LN.buildFresnelPanel(.72, brassMat, fresnelGlass);
      panel.scale.y = 1.34;
      panel.position.set(0, 0, 0.78);
      pGrp.add(panel);
      // Collimated light beam emerging horizontally from each lenticular panel
      const cone = new T.ConeGeometry(0.55, 7.2, 16, 1, true);
      cone.translate(0, -3.6, 0);
      cone.rotateX(-Math.PI / 2);
      LN.mesh(cone, beamMat, pGrp, 0, 0, 0.85, 0);
    });

    // Subtle brass framing ribs across the 135° dark gaps
    [90, 135, 270, 315].forEach((deg) => {
      const a = (deg * Math.PI) / 180;
      LN.cyl(0.025, 0.025, 1.68, 'y', brassMat, opticRot, Math.sin(a) * 0.84, 0, Math.cos(a) * 0.84, 0, 8);
    });

    /* ---------- Central Lamp Assembly (Main AL 1000 W + Reserve LABI 100 W FIR) ---------- */
    const lampStand = LN.group(root, 0, 2.02, 0);
    LN.cyl(0.07, 0.11, 0.72, 'y', brassMat, lampStand, 0, 0.36, 0, 1, 14);
    const mainLampMat = LN.basic(LN.COL.beamCore);
    const mainLamp = LN.mesh(new T.SphereGeometry(0.16, 18, 14), mainLampMat, lampStand, 0, 0.92, 0, 0);
    const lampGlow = new T.PointLight(0xfff3d4, 2.8, 12);
    lampGlow.position.set(0, 0.92, 0);
    lampStand.add(lampGlow);

    // Reserve FIR 100 W emergency lamp on side swing-arm
    const resLampMat = LN.basic(0xffb44c);
    const resArm = LN.group(lampStand, 0, 0.72, 0);
    LN.box(0.28, 0.035, 0.035, brassMat, resArm, 0.14, 0, 0, 0);
    const resLamp = LN.mesh(new T.SphereGeometry(0.095, 12, 10), resLampMat, resArm, 0.28, 0.18, 0, 0);
    const lampHalo = LN.glow(root, 0, 2.95, 0, 0xffda89, 2.6);

    /* ---------- Bilingual 3D Labels ---------- */
    // Stop 4: Inside the 4-metre lantern
    LN.label('lantern', 'lantern', 'ln_checker', cupola, -1.35, .87, .84, -46, 16);
    LN.label('lantern', 'lantern', 'ln_optic', root, 0.85, 3.35, 0.5, 44, -18);
    LN.label('lantern', 'lantern', 'ln_main', mainLamp, 0, 0, .15, -100, 4);
    LN.label('lantern', 'lantern', 'ln_fir', resLamp, 0, 0, .09, 100, 32);
    LN.label('lantern', 'lantern', 'ln_drive', elecDriveGrp, 0, 0, .15, 46, 8);
    LN.label('lantern', 'lantern', 'ln_weight', clockworkGrp, -.96, 1.25, .62, -48, 12);
    LN.label('lantern', 'lantern', 'ln_glaze', root, -1.95, 3.2, 0.3, -46, -42);
    LN.label('lantern', 'lantern', 'ln_aero', cupola, 0.0, 2.37, 0.0, 40, -24);

    // Stop 12: 1840-1936 Fresnel & Navy
    LN.label('lantern', 'h1840', 'ln_old', root, 0.62, 3.35, 0.3, 44, -18);
    LN.label('lantern', 'h1840', 'ln_plana', root, 0.86, 2.02, 0.2, 46, 4);
    LN.label('lantern', 'h1840', 'ln_weight', root, -0.96, 1.25, 0.45, -48, 12);
    LN.label('lantern', 'h1840', 'ln_oil', root, 0.0, 2.95, 0.15, -46, -14);

    let simT = 0, lastEra;

    return {
      scene,
      update(dt, state) {
        simT += dt;
        const lMode = (state && state.lanternMode) || 'main';
        const era = (state && state.lanternEra) || 'modern';
        const is1840 = era === 'h1840';
        if (era !== lastEra) {
          lastEra = era;
          modernOptic.visible = cupola.visible = !is1840;
          antique.visible = oldCupola.visible = chariotGrp.visible = is1840;
          sky.setColors(is1840 ? 0x88644e : 0x536b80, is1840 ? 0x493c39 : 0x253a52, is1840 ? LN.envSunset : LN.envDay);
        }
        mainLamp.visible = !is1840 && lMode !== 'reserve';
        resArm.visible = !is1840;
        resLamp.visible = lMode === 'reserve';
        resArm.position.x = lMode === 'reserve' ? -.28 : 0;
        lampHalo.material.opacity = is1840 ? .85 : lMode === 'reserve' ? .31 : .62;

        // True 1.5 RPM (40 s per full rotation)
        const rot = (simT / (is1840 ? 120 : LN.SPEC.revS)) * Math.PI * 2;
        opticRot.rotation.y = rot;
        chariotGrp.rotation.y = rot * 0.5;
        chariotWheels.forEach((w) => { w.rotation.x = rot * 6; });

        const showClockwork = is1840 || lMode === 'weight' || lMode === 'clockwork';
        clockworkGrp.visible = showClockwork;
        elecDriveGrp.visible = !showClockwork;

        if (showClockwork) {
          clockGear1.rotation.z = -simT * 0.85;
          clockGear2.rotation.z = simT * 1.45;
          const drop = (simT * 0.08) % 1;
          dropWeight.position.y = 1.0 - drop * 0.72;
        } else {
          elecGear.rotation.y = -simT * 2.4;
        }

        // Lamp brightness & beam color/intensity
        if (is1840) {
          // Warm oil/acetylene historic lantern glow
          mainLamp.scale.setScalar(1.0);
          mainLampMat.color.copy(LN.lin(0xffd27a));
          lampGlow.color.copy(LN.lin(0xffc96b));
          lampGlow.intensity = 2.2 + Math.sin(simT * 7) * 0.12;
          beamMat.color.copy(LN.lin(0xffcf70));
          beamMat.opacity = 0.24;
          resArm.rotation.y = 0;
        } else if (lMode === 'reserve') {
          // Emergency 100 W FIR lamp swings into focus; main 1000 W dims
          mainLamp.scale.setScalar(0.55);
          mainLampMat.color.copy(LN.lin(0x665e54));
          resArm.rotation.y = 0;
          resLampMat.color.copy(LN.lin(0xffcf6a));
          lampGlow.color.copy(LN.lin(0xffbd59));
          lampGlow.intensity = 1.65;
          beamMat.color.copy(LN.lin(LN.COL.beamWarm));
          beamMat.opacity = .045;
        } else {
          // Main AL 1000 W halogen -> 25 NM crisp white beam
          mainLamp.scale.setScalar(1.0);
          mainLampMat.color.copy(LN.lin(LN.COL.beamCore));
          resArm.rotation.y = LN.approach(resArm.rotation.y, 0.25, 5, dt);
          resLampMat.color.copy(LN.lin(0x6c655c));
          lampGlow.color.copy(LN.lin(0xfff6dc));
          lampGlow.intensity = 3.0;
          beamMat.color.copy(LN.lin(LN.COL.beamWarm));
          beamMat.opacity = .095;
        }

        // 1970 red cupola aviation beacon (hidden in 1840 mode)
        aeroLight.visible = !is1840;
        const blink = !is1840 && Math.sin(simT * 3.8) > 0.2 ? 1.0 : 0.18;
        aeroMat.color.copy(LN.lin(is1840 ? 0x6b6048 : LN.COL.redBeacon)).multiplyScalar(is1840 ? 0.5 : blink);
        aeroLight.intensity = !is1840 && blink > 0.5 ? 1.5 : 0.1;

        warning.material.opacity = blink;
      }
    };
  };
})();
