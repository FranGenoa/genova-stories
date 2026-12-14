'use strict';
/* Scene 2 (Stop 3): Cutaway vertical core of La Lanterna's 365 internal masonry steps.
   - Steps 1 -> 172 (Lower 36 m tier, open to visitors) up to the 1st panoramic terrace (~76 m a.s.l.)
   - Steps 172 -> 365 (Upper 33.95 m tier, Marina Militare restricted) alongside the 1956 stairwell hoist.
   Drives live Step # and Altitude (m a.s.l.) meters in the editorial panel. */
(function () {
  const T = THREE;

  LN.buildStairs = function () {
    const scene = new T.Scene();
    scene.fog = new T.FogExp2(LN.COL.fog, 0.0085);
    LN.sky(scene, 0x879eb0, 0x365a74, LN.envDay);
    LN.sun(scene, [-10, 26, 18], [-14, 14, -4, 28], 100, 1.05);

    const root = LN.group(scene, 0, 0, 0);

    const stoneTex = LN.ashlarTex(404, 0xc3b7a1, 18, 6);
    stoneTex.repeat.set(1.8, 5.2);
    const wallMat = LN.mat(0xb7aea2, { map: stoneTex, bumpMap: stoneTex, bumpScale: .04, envMapIntensity: .25 });
    const cutFaceMat = LN.mat(0x625747);
    const stepPubMat = LN.mat(0xd7a76b, { envMapIntensity: .46 });
    const stepNavyMat = LN.mat(0x648293, { envMapIntensity: .46 });
    const railMat = LN.metal(LN.COL.iron, { roughness: 0.45, metalness: 0.75 });
    const hoistMat = LN.metal(0xc85524, { roughness: 0.4, metalness: 0.65 });
    const trimMat = LN.mat(0xd7cebe, { roughness: 0.78 });

    // Ground/Rock base plinth at y = 0 (represents 40 m a.s.l. tower entrance)
    const rockTex = LN.rockTex(88, 0x6f685f);
    LN.cyl(5.2, 6.2, 2.0, 'y', new T.MeshStandardMaterial({ map: rockTex, roughness: 0.95 }), root, 0, -1.0, 0, 2, 16);
    LN.box(5.6, 0.35, 5.6, trimMat, root, 0, 0.15, 0, 2);

    // Lower Tier Cutaway Shell (y = 0 .. 11.2 -> 36 m / 172 public steps)
    const W1 = 4.6, T1 = 0.68, H1 = 11.2;
    LN.box(W1, H1, T1, wallMat, root, 0, H1 / 2, -W1 / 2 + T1 / 2, 3); // back
    LN.box(T1, H1, W1, wallMat, root, -W1 / 2 + T1 / 2, H1 / 2, 0, 3); // left
    // Cutaway edge caps
    LN.box(T1, H1, 0.14, cutFaceMat, root, -W1 / 2 + T1 / 2, H1 / 2, W1 / 2, 0);
    LN.box(0.14, H1, T1, cutFaceMat, root, W1 / 2, H1 / 2, -W1 / 2 + T1 / 2, 0);

    // First Panoramic Terrace (y = 11.2 -> ~76 m a.s.l., Step 172!)
    // Keep the stairwell open through the terrace.
    for (const sign of [-1, 1]) {
      LN.box(5.8, .25, 1.3, trimMat, root, 0, H1 - .125, sign * 2.25, 3);
      LN.box(1.3, .25, 3.2, trimMat, root, sign * 2.25, H1 - .125, 0, 3);
    }
    // Terrace stone parapet on back/left/right sides (leaving front cutaway open)
    LN.box(5.8, 0.75, 0.22, wallMat, root, 0, H1 + .375, -2.79, 3);
    LN.box(0.22, 0.75, 5.8, wallMat, root, -2.79, H1 + .375, 0, 3);
    LN.box(0.22, 0.75, 2.9, wallMat, root, 2.79, H1 + .375, -1.45, 3);

    // Upper Tier Cutaway Shell (y = 11.3 .. 22.0 -> 33.95 m / 193 Marina Militare steps)
    const W2 = 3.55, T2 = 0.55, H2 = 10.7;
    LN.box(W2, H2, T2, wallMat, root, 0, H1 + H2 / 2, -W2 / 2 + T2 / 2, 3);
    LN.box(T2, H2, W2, wallMat, root, -W2 / 2 + T2 / 2, H1 + H2 / 2, 0, 3);
    // Upper watch-deck slab (Step 365, ~110 m a.s.l.) + partial lantern base above
    LN.box(4.5, 0.32, 4.5, trimMat, root, 0, H1 + H2 + 0.12, 0, 3);
    LN.cyl(1.18, 1.24, .65, 'y', wallMat, root, 0, H1 + H2 + .55, 0, 3, 24);
    LN.cyl(1.05, 1.05, 1.3, 'y', LN.glass(0xdaf1fa, .42), root, 0, H1 + H2 + 1.52, 0, 0, 24, true);
    LN.cupola(root, H1 + H2 + 2.17, 1.12, true);
    for (let i = 0; i < 12; i++) LN.cyl(.025, .025, 1.3, 'y', railMat, root,
      1.05 * Math.sin(i * Math.PI / 6), H1 + H2 + 1.52, 1.05 * Math.cos(i * Math.PI / 6), 0, 6);

    /* ---------- Winding Masonry Steps (visualized with crisp readable flights) ---------- */
    // Path helper mapping normalized u in [0..1] (steps 1..365) -> 3D position along inner stairwell
    function stepPos(stepNum) {
      const { isUpper, ang, progress } = LN.stairPoint(stepNum);
      const y = isUpper ? H1 + progress * H2 : .35 + progress * (H1 - .35);
      const rad = isUpper ? .87 : 1.14;
      return { x: Math.cos(ang) * rad, y, z: Math.sin(ang) * rad, ang, isUpper };
    }

    const flights = LN.group(root);
    for (const [first, last, mat] of [[1, 172, stepPubMat], [173, 365, stepNavyMat]]) {
      const handrail = [];
      for (let n = first; n <= last; n++) {
        const p = stepPos(n), width = p.isUpper ? .68 : .93;
        const tread = LN.box(width, .066, p.isUpper ? .185 : .25, mat, flights, p.x, p.y - .033, p.z, 3);
        tread.rotation.y = -p.ang;
        const x = p.x - .47 * width * Math.cos(p.ang), z = p.z - .47 * width * Math.sin(p.ang);
        handrail.push(new T.Vector3(x, p.y + .44, z));
        if (n % 5 === 0 || n === first || n === last) LN.box(.028, .44, .028, railMat, flights, x, p.y + .22, z, 0);
      }
      LN.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(handrail), 220, .028, 6), railMat, root, 0, 0, 0, 0);
    }
    LN.batch(flights);

    /* ---------- Narrow 1956 Stairwell Service Hoist (montacarichi) ---------- */
    const hoistX = 0, hoistZ = 0;
    LN.cyl(0.035, 0.035, H1 + H2 - 0.5, 'y', railMat, root, hoistX - 0.22, (H1 + H2) / 2, hoistZ, 0, 8);
    LN.cyl(0.035, 0.035, H1 + H2 - 0.5, 'y', railMat, root, hoistX + 0.22, (H1 + H2) / 2, hoistZ, 0, 8);
    const hoistCable = LN.cyl(0.015, 0.015, H1 + H2, 'y', LN.metal(0x888f96), root, hoistX, (H1 + H2) / 2, hoistZ, 0, 6);
    const hoistCage = LN.group(root, hoistX, 6.0, hoistZ);
    for (const sign of [-1, 1]) {
      LN.box(.55, .1, .55, hoistMat, hoistCage, 0, sign * .38, 0, 1);
      for (const side of [-1, 1]) LN.box(.05, .75, .05, hoistMat, hoistCage, sign * .24, 0, side * .24, 1);
    }
    LN.box(.46, .65, .46, LN.glass(0x283845, .65), hoistCage, 0, 0, 0, 0);

    /* ---------- Animated Climber Beacon Marker ---------- */
    const climber = LN.group(root, 0, 0.6, 0);
    const climbMat = LN.mat(LN.COL.crimson, { emissive: LN.lin(LN.COL.crimson), emissiveIntensity: 0.45, roughness: 0.35 });
    LN.mesh(new T.SphereGeometry(.105, 16, 12), climbMat, climber, 0, .52, 0, 1);
    LN.cyl(.11, .085, .23, 'y', climbMat, climber, 0, .3, 0, 1, 12);
    for (const side of [-1,1]) {
      LN.box(.065,.22,.08,railMat,climber,side*.052,.11,0,1);
      LN.box(.05,.19,.06,climbMat,climber,side*.122,.31,0,1).rotation.x = side*.55;
    }
    LN.glow(climber, 0, .25, 0, 0xffbc4b, 1.42);
    const ringMat = LN.basic(0xf2be42, { transparent: true, opacity: 0.85, side: T.DoubleSide });
    const ring = LN.mesh(new T.RingGeometry(0.32, 0.44, 24), ringMat, climber, 0, 0.06, 0, 0);
    ring.rotation.x = -Math.PI / 2;

    /* ---------- Bilingual 3D Labels ---------- */
    LN.label('stairs', 'stairs', 'st_public', root, -1.6, 5.6, 1.4, -48, 0);
    LN.label('stairs', 'stairs', 'st_t1', root, 2.7, H1 + 0.3, 1.2, 44, -8);
    LN.label('stairs', 'stairs', 'st_navy', root, -1.3, 16.5, 1.0, -48, -10);
    LN.label('stairs', 'stairs', 'st_entry', root, 2.2, 0.4, 2.0, 42, 16);
    LN.label('stairs', 'stairs', 'st_hoist', hoistCage, 0.26, 0.2, 0.26, 46, 10);
    LN.label('stairs', 'stairs', 'st_top', root, 1.8, H1 + H2 + 0.3, 1.1, 44, -22);

    const api = {
      scene,
      step: 1,
      altitude: 40.0,
      simT: 0,
      update(dt, state) {
        api.simT += dt;
        const mode = (state && state.stairsMode) || 'visitor';
        const cycle = (api.simT * .066) % 1;
        // Smooth ping-pong climb within selected zone
        const tri = cycle < 0.82 ? cycle / 0.82 : 1 - (cycle - 0.82) / 0.18;
        const s = mode === 'navy'
          ? LN.lerp(LN.SPEC.stepsPublic, LN.SPEC.stepsTotal, tri)
          : LN.lerp(1, LN.SPEC.stepsPublic, tri);
        api.step = Math.round(s);
        // 40 m rock entry -> ~110 m watch deck (70 m climb across 365 steps)
        api.altitude = LN.SPEC.rockH + LN.stairPoint(api.step).rise;
        stepPubMat.color.copy(LN.lin(mode === 'visitor' ? 0xe6af63 : 0x9b938a));
        stepNavyMat.color.copy(LN.lin(mode === 'navy' ? 0x63a6ca : 0x7b858e));

        const p = stepPos(s);
        climber.position.set(p.x, p.y, p.z);
        climber.rotation.y = -p.ang;
        climbMat.color.copy(LN.lin(mode === 'navy' ? LN.COL.navy : LN.COL.crimson));
        climbMat.emissive.copy(LN.lin(mode === 'navy' ? 0x26548a : LN.COL.crimson));
        const pulse = 1 + Math.sin(api.simT * 5) * 0.15;
        ring.scale.set(pulse, pulse, 1);

        // Animate 1956 stairwell hoist gently between lower and upper tiers
        const hoistY = 2.0 + (0.5 + 0.5 * Math.sin(api.simT * 0.45)) * (H1 + H2 - 3.6);
        hoistCage.position.y = hoistY;
        hoistCable.scale.y = (H1 + H2 - hoistY) / (H1 + H2);
        hoistCable.position.y = hoistY + (H1 + H2 - hoistY) / 2;
      }
    };
    return api;
  };
})();
