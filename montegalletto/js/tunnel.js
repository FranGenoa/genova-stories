'use strict';
/* Scene 2: Inside the 236-metre horizontal rock bore (Stops 2 & 3).
   Orange Cabin 1 stays centered at x = 0 while the vaulted tunnel, 850 mm rails, sleepers,
   wall ribs, LED light bays, and overhead 15 mm cable sheaves scroll smoothly past.
   Supports cutaway of the near wall/rock, cabin shell X-ray ghosting, and interactive hydraulic morsa control. */
(function () {
  const T = THREE, C = MG.COL;

  MG.buildTunnel = function () {
    const scene = new T.Scene();
    scene.background = new T.Color(0x232930);
    scene.fog = new T.Fog(MG.lin(0x232930), 14, 52);
    if (MG.envTex) scene.environment = MG.envTex;

    // Warm tunnel interior lighting + directional cutaway fill so every mechanical part pops clearly
    scene.add(new T.HemisphereLight(0xdfe8f0, 0x524c44, 0.48));
    const key = new T.DirectionalLight(0xfff1d8, 1.05);
    key.position.set(8, 14, 18); key.castShadow = true;
    const shadowSize = window.innerWidth <= 860 ? 1024 : 2048;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    const sc = key.shadow.camera; sc.left = -16; sc.right = 16; sc.bottom = -8; sc.top = 12; sc.near = 2; sc.far = 60;
    key.shadow.bias = -0.0005; scene.add(key);

    // Gentle authentic +2.86 m / 236 m = ~1.2% grade tilt!
    const slope = Math.atan(2.86 / 236.05);
    const world = MG.group(scene);
    world.rotation.z = slope;

    const concT = MG.concreteTex(22, 0x9b988e, 4); concT.repeat.set(14, 2);
    const concMat = new T.MeshStandardMaterial({ map: concT, roughness: 0.9 });
    const rockT = MG.rockTex(33, 0x5e564d, true); rockT.repeat.set(10, 2);
    const rockMat = new T.MeshStandardMaterial({ map: rockT, roughness: 0.96 });
    const railMat = MG.metal(0x7a828b, { roughness: 0.25, metalness: 0.88 });
    const ironMat = MG.metal(0x3a4046, { roughness: 0.55 });
    const darkMat = MG.mat(0x2b3036, { roughness: 0.85 });
    const ledMat = MG.basic(0xfff6dc);

    const X = 60, P = 12; // 12 m repeating tunnel bay
    const cabin = MG.buildCabin({ id: 1, riders: true });
    world.add(cabin.group);

    /* ---- Solid far half & floor slab ---- */
    MG.box(X * 2, 0.36, 3.4, concMat, world, 0, -0.24, 0, 2);       // concrete invert floor
    MG.box(X * 2, 0.9, 5.2, rockMat, world, 0, -0.87, -0.4, 2);      // bedrock beneath
    // Far curved tunnel wall (z < 0, always solid)
    const archFar = new T.CylinderGeometry(1.72, 1.72, X * 2, 24, 1, true, Math.PI * 0.5, Math.PI * 0.55);
    archFar.rotateZ(Math.PI / 2);
    MG.mesh(archFar, new T.MeshStandardMaterial({ map: concT, roughness: 0.92, side: T.DoubleSide }), world, 0, 1.95, 0, 2);
    MG.box(X * 2, 2.2, 0.28, concMat, world, 0, 0.95, -1.65, 2);     // far lower concrete wall
    MG.box(X * 2, 4.8, 1.8, rockMat, world, 0, 1.8, -2.65, 2);       // rock backing
    // Emergency walkway & yellow handrail along far wall
    MG.box(X * 2, 0.14, 0.45, MG.mat(0x7c7f82), world, 0, 0.02, -1.32, 2);
    MG.cyl(0.028, X * 2, 'x', MG.paint(0xd9a521), world, 0, 1.05, -1.16, 0, 8);

    // Removable near cutaway wall (fades smoothly with st.cut)
    const cutMatConc = concMat.clone();
    const cutMatRock = rockMat.clone();
    const cutGroup = MG.group(world);
    const archNear = new T.CylinderGeometry(1.72, 1.72, X * 2, 24, 1, true, 0, Math.PI * 0.5);
    archNear.rotateZ(Math.PI / 2);
    MG.mesh(archNear, cutMatConc, cutGroup, 0, 1.95, 0, 0);
    MG.box(X * 2, 2.2, 0.25, cutMatConc, cutGroup, 0, 0.95, 1.65, 0);
    MG.box(X * 2, 4.4, 0.9, cutMatRock, cutGroup, 0, 1.8, 2.2, 0);

    // 850 mm gauge running rails (z = ±0.425)
    [-0.425, 0.425].forEach((z) => {
      MG.box(X * 2, 0.085, 0.055, railMat, world, 0, -0.02, z, 3);
      MG.box(X * 2, 0.025, 0.11, ironMat, world, 0, -0.06, z, 2);
    });
    // Overhead steel I-beam carrying the 15 mm haulage cable sheaves
    MG.box(X * 2, 0.12, 0.14, ironMat, world, 0, 3.24, 0, 1);

    /* ---- Scrolling tunnel bays (sleepers, structural ribs, wall lamps, overhead sheaves) ---- */
    const scroll = MG.group(world);
    const pulleys = [];
    const pulGeo = MG.latheGeo([
      [0.025, -0.045], [0.13, -0.045], [0.13, -0.03], [0.10, -0.012],
      [0.10, 0.012], [0.13, 0.03], [0.13, 0.045], [0.025, 0.045]
    ], 20, 'z');
    const pulMat = MG.metal(0x9ca4ad, { roughness: 0.3, side: T.DoubleSide });

    const bay = new T.Group();
    // Sleepers every 0.8 m
    for (let x = 0; x < P; x += 0.8) {
      MG.box(0.18, 0.06, 1.35, darkMat, bay, x, -0.075, 0, 2);
    }
    // Concrete structural ribs & light strips every 4 m
    for (let x = 0; x < P; x += 4.0) {
      MG.box(0.28, 2.2, 0.16, MG.mat(0x828078), bay, x, 1.0, -1.52, 2);
      MG.box(1.5, 0.07, 0.1, ledMat, bay, x + 2.0, 2.55, -1.35, 0);
      // Handrail stanchions
      MG.cyl(0.022, 1.05, 'y', MG.paint(0xd9a521), bay, x, 0.52, -1.16, 0, 8);
    }
    MG.bake(bay);
    for (let c = -4; c <= 4; c++) {
      const b = c ? bay.clone(true) : bay;
      b.position.x = c * P;
      scroll.add(b);
    }
    // Overhead rope-guide sheaves every 6 m (separate so they spin!)
    for (let k = -8; k <= 8; k++) {
      const pg = MG.group(scroll, 3 + k * 6, 3.12, 0);
      MG.box(0.16, 0.22, 0.06, ironMat, pg, 0, 0.12, -0.08, 0);
      const wh = MG.group(pg);
      MG.mesh(pulGeo, pulMat, wh, 0, 0, 0, 1);
      MG.box(0.18, 0.02, 0.095, ironMat, wh, 0, 0, 0, 0);
      pulleys.push(wh);
    }

    /* ---- Overhead 15 mm closed-loop steel haulage cable ---- */
    const ROPE_REST = 3.00;
    const ROPE_CLAMP = cabin.ropeY;
    const cable = MG.flexRope('x', -X, X, 0.35, 0.022, MG.ropeTex(0xc6ccd2));
    world.add(cable);
    let lastGrip = -1;
    function shapeCable(g) {
      cable.userData.shape((x) => {
        const d = Math.max(0, Math.abs(x) - 0.22);
        return ROPE_REST + (ROPE_CLAMP - ROPE_REST) * g * Math.exp(-(d * d) / 2.6);
      });
    }

    /* ---- Bilingual 3D labels ---- */
    const L = (set, key, x, y, z, dx, dy, par) => MG.label('tunnel', set, key, par || world, x, y, z, dx, dy);
    L('bore', 'tun_rails', 2.4, 0.0, 0.425, 36, 42);
    L('bore', 'tun_cable', -2.3, ROPE_REST, 0, -34, -44);
    const pulleyLabel = L('bore', 'tun_pulley', 3, 3.12, 0, 34, -42);
    L('bore', 'tun_doors', 1.32, 1.55, 0, 38, 12);

    L('grip', 'tun_grip', -0.29, 0.28, 0.28, -62, 28, cabin.grip);
    L('grip', 'tun_jaws', 0.12, 0.44, 0.08, 48, -44, cabin.grip);
    L('grip', 'tun_cable', -1.8, ROPE_REST, 0, -30, -42);
    L('grip', 'tun_bogie', -0.78, 0.25, 0.48, -36, 48);

    let gVal = 1, v = MG.VH, cableV = MG.VH, s = 0, cut = 0, ghost = 0, deep = 0, t = 0;

    return {
      key: 'tunnel', scene, cabin,
      get speed() { return v; },
      get cableSpeed() { return cableV; },
      update(dt, st) {
        t += dt;
        const targetMode = st.tunGrip !== undefined ? st.tunGrip : 2; // 0=detached, 1=switch(1.5), 2=clamped(4.5)
        const targetG = targetMode === 0 ? 0 : 1;
        const targetV = targetMode === 0 ? 0 : (targetMode === 1 ? MG.VS : MG.VH);
        const targetCableV = targetMode === 1 ? MG.VS : MG.VH;

        if (st.snap) {
          cut = st.cut || 0; ghost = st.ghost || 0; deep = st.deep || 0;
          gVal = targetG; v = targetV; cableV = targetCableV;
        }
        gVal = MG.approach(gVal, targetG, 6, dt);
        v = MG.approach(v, targetV, targetMode === 0 ? 1.8 : 2.6, dt);
        cableV = MG.approach(cableV, targetCableV, 3.0, dt);

        cut = MG.approach(cut, st.cut || 0, 3.5, dt);
        ghost = MG.approach(ghost, st.ghost || 0, 4.0, dt);
        deep = MG.approach(deep, st.deep || 0, 4.0, dt);

        [cutMatConc, cutMatRock].forEach((m) => {
          m.transparent = cut > 0.005; m.opacity = 1 - cut; m.depthWrite = cut < 0.5;
        });
        cutGroup.visible = cut < 0.985;

        cabin.setGrip(gVal);
        cabin.setGhost(ghost, deep);
        cabin.setDoors(0);

        s += v * dt;
        scroll.position.x = -(s % P);
        pulleyLabel.a.position.x = 3 - (s % 6);
        cabin.spin(v * dt);
        cabin.group.position.y = 0.004 * Math.sin(t * 28) * (v / MG.VH);

        // Relative cable slip when detached vs zero slip when clamped!
        const ropeRel = (cableV - v) * dt;
        MG.ropeAdvance(cable, ropeRel);
        for (let i = 0; i < pulleys.length; i++) pulleys[i].rotation.z += cableV * dt / 0.10;

        if (Math.abs(gVal - lastGrip) > 0.002) { shapeCable(gVal); lastGrip = gVal; }

        const pulse = 0.5 + 0.5 * Math.sin(t * 3.5);
        cabin.highlight('grip', st.hi === 'grip' ? 0.24 + 0.25 * pulse : 0);
        cabin.highlight('bogie', st.hi === 'grip' ? 0.12 : 0);
      }
    };
  };
})();
