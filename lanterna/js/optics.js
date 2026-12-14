'use strict';
/* Scene 4 (Stop 5 — How the Fresnel lens works):
   Dark optical lab showing the physical working of La Lanterna's OR 700 Fresnel optic (350 mm focal distance):
   - Mode 'bare': Bare lamp alone (spherical inverse-square scatter, massive wasted light)
   - Mode 'dioptric': Central refracting bull's-eye & dioptric rings collimate horizontal rays
   - Mode 'full': Complete catadioptric OR 700 4-panel optic (upper & lower reflecting prisms + 45° / 135° panel ring) */
(function () {
  const T = THREE;

  LN.buildOptics = function () {
    const scene = new T.Scene();
    scene.fog = new T.FogExp2(LN.COL.fogNight, 0.018);
    LN.sky(scene, 0x0b1220, 0x132036, LN.envNight);

    // Soft studio lighting for dark optical lab
    const key = new T.DirectionalLight(0xdcebff, 1.0);
    key.position.set(8, 12, 10);
    scene.add(key);
    scene.add(new T.HemisphereLight(0x4b6a94, 0x0c131f, 0.45));

    const root = LN.group(scene, 0, 0, 0);

    // Optical bench base grid & dark machined table
    const benchMat = LN.metal(0x1b2434, { roughness: 0.48, metalness: 0.65 });
    LN.cyl(5.4, 5.6, 0.24, 'y', benchMat, root, 0, -2.55, 0, 0, 48);
    const grid = new T.PolarGridHelper(5.2, 12, 5, 48, 0x2a3b55, 0x1e2c42);
    grid.position.y = -2.41;
    root.add(grid);

    const brassMat = LN.metal(LN.COL.brass, { roughness: 0.26, metalness: 0.9 });
    const crystalMat = LN.fresnelMat(0xa8dcff);
    const cataMat = LN.fresnelMat(0x7ec8ff);

    /* ---------- Central Lamp Source (Focal Point, f = 350 mm -> 1.8 u in diagram scale) ---------- */
    LN.cyl(0.14, 0.24, 2.35, 'y', brassMat, root, 0, -1.25, 0, 0, 16);
    const lampCore = LN.mesh(new T.SphereGeometry(0.24, 20, 16), LN.basic(LN.COL.beamCore), root, 0, 0, 0, 0);
    const lampHalo = LN.glow(root, 0, 0, .24, 0xffb955, 2.4);
    for (const [y, r] of [[-.32,.21],[-.47,.2],[-2.3,.41]]) LN.cyl(r,r,.08,'y',brassMat,root,0,y,0,1);
    const lampLight = new T.PointLight(0xfff1c4, 3.2, 16);
    root.add(lampLight);

    /* ---------- Hero Cross-Section Fresnel Profile (at x = +1.8, facing right for crystal-clear ray physics) ---------- */
    const heroLensX = 1.8;

    // 1. Central Dioptric Bull's-Eye & Refracting Rings
    const dioptricGrp = LN.group(root, heroLensX, 0, 0);
    crystalMat.side = T.DoubleSide;
    crystalMat.color.copy(LN.lin(0x8dd6f4));
    LN.dioptric(1.05, crystalMat, dioptricGrp).rotation.y = Math.PI / 2;
    // Brass holding frame for dioptric core
    const dFrame = new T.TorusGeometry(1.06, 0.04, 8, 32);
    dFrame.rotateY(Math.PI / 2);
    LN.mesh(dFrame, brassMat, dioptricGrp, 0, 0, 0, 0);

    // 2. Upper & Lower Catadioptric Reflecting Prisms
    const cataGrp = LN.group(root, heroLensX, 0, 0);
    [-1, 1].forEach((sign) => {
      for (let i = 0; i < 4; i++) {
        const y = sign * (1.26 + i * 0.28);
        const xOff = -0.1 - i * 0.14;
        const width = 1.55 - i * .14;
        const profile = new T.Shape();
        profile.moveTo(-.16, -.12); profile.lineTo(.13, -.12); profile.lineTo(.13, .15); profile.closePath();
        const geo = new T.ExtrudeGeometry(profile, {depth:width, bevelThickness:.012, bevelSize:.012, bevelSegments:1});
        geo.translate(0,0,-width/2);
        const prism = LN.mesh(geo, cataMat, cataGrp, xOff, y, 0, 0);
        prism.rotation.x = sign > 0 ? 0 : Math.PI;
        for (const side of [-1,1]) LN.box(.075,.07,.09,brassMat,cataGrp,xOff+.075,y,side*width/2,0);
      }
      // Brass side vertical bars framing the catadioptric crown
      LN.cyl(0.032, 0.032, 1.15, 'y', brassMat, cataGrp, -0.28, sign * 1.68, 0.72, 0, 8);
      LN.cyl(0.032, 0.032, 1.15, 'y', brassMat, cataGrp, -0.28, sign * 1.68, -0.72, 0, 8);
    });

    /* ---------- 4-Panel OR 700 Azimuthal Ring (0°, 45°, 180°, 225° Geometry Diagram) ---------- */
    const ringGrp = LN.group(root, 0, -2.25, 0);
    const ticks = LN.group(ringGrp);
    for (let i = 0; i < 72; i++) {
      const a = Math.PI * i / 36;
      LN.box(i % 9 ? .09 : .21,.014,.021,brassMat,ticks,Math.cos(a)*2.74,0,-Math.sin(a)*2.74,0).rotation.y = a;
    }
    LN.batch(ticks);
    // Horizontal azimuth reference circle
    const azRing = new T.TorusGeometry(2.4, 0.025, 8, 64);
    azRing.rotateX(Math.PI / 2);
    LN.mesh(azRing, brassMat, ringGrp, 0, 0, 0, 0);

    // 45° twin-panel sector highlight arc (gold) & 135° dark-gap arc (cool blue)
    const arc45 = new T.RingGeometry(2.15, 2.58, 24, 1, 0, Math.PI / 4);
    arc45.rotateX(-Math.PI / 2);
    LN.mesh(arc45, LN.basic(0xf2be42, { transparent: true, opacity: 0.48, side: T.DoubleSide }), ringGrp, 0, 0.02, 0, 0);

    const arc135 = new T.RingGeometry(2.22, 2.52, 36, 1, Math.PI / 4, (Math.PI * 3) / 4);
    arc135.rotateX(-Math.PI / 2);
    LN.mesh(arc135, LN.basic(0x3a6a9c, { transparent: true, opacity: 0.34, side: T.DoubleSide }), ringGrp, 0, 0.02, 0, 0);

    // 4 miniature Fresnel panel indicators around the azimuth ring at [0°, 45°, 180°, 225°]
    const miniBeams = [];
    LN.SPEC.panelAnglesDeg.forEach((deg) => {
      const a = (deg * Math.PI) / 180;
      const mg = LN.group(ringGrp, Math.cos(a) * 2.4, 0.16, -Math.sin(a) * 2.4);
      mg.rotation.y = a;
      LN.box(0.12, 0.34, 0.65, crystalMat, mg, 0, 0, 0, 0);
      LN.box(0.14, 0.38, 0.05, brassMat, mg, 0, 0, 0.34, 0);
      LN.box(0.14, 0.38, 0.05, brassMat, mg, 0, 0, -0.34, 0);
      // Outgoing direction vector arrow on floor ring
      const ray = LN.box(2.2, 0.03, 0.09, LN.basic(0xffe18a, { transparent: true, opacity: 0.6 }), mg, 1.15, -0.1, 0, 0);
      miniBeams.push(ray);
    });

    /* ---------- Animated Optical Ray Paths & Travelling Photon Pulses ---------- */
    const rayEntries = [];
    const rayColorDiop = 0xffe484;
    const rayColorCata = 0x86d5ff;
    const rayColorBare = 0xffb36b;

    function addRay(kind, pts) {
      const color = kind === 'cata' ? rayColorCata : (kind === 'diop' ? rayColorDiop : rayColorBare);
      const lineMat = new T.LineBasicMaterial({ color: LN.lin(color), transparent: true, opacity: .85, toneMapped: false });
      const line = new T.Line(new T.BufferGeometry().setFromPoints(pts), lineMat);
      root.add(line);
      const pulse = LN.glow(root, 0, 0, 0, color, .32);
      rayEntries.push({ kind, pts, line, lineMat, pulse });
    }

    // Bare scattered rays (shown when opticsMode === 'bare' or uncaptured rays in 'dioptric')
    [-1.15, -0.82, -0.45, -0.18, 0, 0.18, 0.45, 0.82, 1.15].forEach((ang) => {
      const p0 = new T.Vector3(0, 0, 0);
      const p1 = new T.Vector3(Math.cos(ang) * 5.6, Math.sin(ang) * 4.4, 0);
      addRay(Math.abs(ang) > 0.5 ? 'bareHigh' : 'bareMid', [p0, p1]);
    });
    // Also a few rearward wasted bare rays
    [2.1, 2.7, -2.7, -2.1].forEach((ang) => {
      addRay('bareBack', [new T.Vector3(0, 0, 0), new T.Vector3(Math.cos(ang) * 3.6, Math.sin(ang) * 3.2, 0)]);
    });

    // Dioptric refracted rays (from origin -> central bull's-eye/rings -> dead-horizontal collimated beam!)
    [-0.86, -0.58, -0.28, 0, 0.28, 0.58, 0.86].forEach((yHit) => {
      addRay('diop', [
        new T.Vector3(0, 0, 0),
        new T.Vector3(heroLensX, yHit, 0),
        new T.Vector3(6.6, yHit, 0)
      ]);
    });

    // Catadioptric reflected rays (steep rays hit upper/lower prisms -> total internal reflection -> parallel horizontal beam!)
    [-2.1, -1.82, -1.54, -1.26, 1.26, 1.54, 1.82, 2.1].forEach(yHit => {
      const xOff = heroLensX - .1 - (Math.abs(yHit) - 1.26) * .5;
      addRay('cata', [
        new T.Vector3(0, 0, 0),
        new T.Vector3(xOff, yHit, 0),
        new T.Vector3(6.6, yHit, 0)
      ]);
    });

    // Volumetric collimated beam cone on the right (grows brightest in 'full' mode)
    const beamMat = new T.MeshBasicMaterial({
      color: LN.lin(0xffd771),
      alphaMap: LN.beamFadeTex(),
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide
    });
    const beamCyl = LN.cyl(2.1, 2.1, 5.2, 'x', beamMat, root, heroLensX + 2.6, 0, 0, 0, 24, true);

    /* ---------- Bilingual 3D Labels ---------- */
    LN.label('optics', 'fresnel', 'op_lamp', root, 0, 0.45, 0, -44, -22);
    LN.label('optics', 'fresnel', 'op_bull', dioptricGrp, .2, 0, 0, 55, 18);
    LN.label('optics', 'fresnel', 'op_rings', dioptricGrp, .05, .83, .4, -48, -32);
    LN.label('optics', 'fresnel', 'op_cata', cataGrp, -.3, -1.85, .2, 40, 32);
    LN.label('optics', 'fresnel', 'op_aero', cataGrp, -.48, 2.1, .2, 42, -24);
    LN.label('optics', 'fresnel', 'op_pairs', ringGrp, 2.35, 0.2, -0.95, 36, 20);

    let simT = 0;

    function evalPolyline(pts, u) {
      let total = 0;
      const segs = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const d = pts[i].distanceTo(pts[i + 1]);
        segs.push(d);
        total += d;
      }
      let target = u * total;
      for (let i = 0; i < segs.length; i++) {
        if (target <= segs[i] || i === segs.length - 1) {
          const f = segs[i] > 0 ? target / segs[i] : 0;
          return new T.Vector3().lerpVectors(pts[i], pts[i + 1], f);
        }
        target -= segs[i];
      }
      return pts[pts.length - 1];
    }

    const activeRays = { bare: 0, dioptric: 0, full: 0 };
    for (const { kind } of rayEntries) {
      if (kind === 'diop') activeRays.dioptric++;
      if (kind === 'diop' || kind === 'cata') activeRays.full++;
    }
    return {
      scene,
      activeRays,
      update(dt, state) {
        simT += dt;
        const mode = (state && state.opticsMode) || 'full';

        dioptricGrp.visible = mode !== 'bare';
        cataGrp.visible = mode === 'full';
        ringGrp.visible = mode === 'full';

        // Gently pulse lamp halo
        const hp = 1 + Math.sin(simT * 4) * 0.08;
        lampHalo.scale.setScalar(2.4 * hp);

        // Toggle ray sets according to opticsMode
        rayEntries.forEach((r, idx) => {
          let show = false;
          if (mode === 'bare') {
            show = r.kind === 'bareMid' || r.kind === 'bareHigh' || r.kind === 'bareBack';
          } else if (mode === 'dioptric') {
            show = r.kind === 'diop' || r.kind === 'bareHigh' || r.kind === 'bareBack';
          } else {
            show = r.kind === 'diop' || r.kind === 'cata';
          }
          r.line.visible = show;
          r.pulse.visible = show;
          if (show) {
            const u = (simT * 0.55 + (idx * 0.13)) % 1;
            const pos = evalPolyline(r.pts, u);
            r.pulse.position.copy(pos);
            r.pulse.material.opacity = u < 0.08 ? u / 0.08 : (u > 0.88 ? (1 - u) / 0.12 : 0.95);
          }
        });

        // Collimated beam envelope intensity
        beamMat.opacity = mode === 'full' ? .042 : (mode === 'dioptric' ? .035 : 0);
        beamCyl.scale.set(1, mode === 'full' ? 1.0 : 0.55, mode === 'full' ? 1.0 : 0.55);

        // Subtle pulse on the 4-panel floor ring beams
        miniBeams.forEach((b, i) => {
          b.material.opacity = 0.45 + 0.25 * Math.sin(simT * 2.5 + i);
        });
      }
    };
  };
})();
