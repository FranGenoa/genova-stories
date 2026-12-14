'use strict';
/* Scene 1: La Lanterna di Genova on the 40 m Capo di Faro / San Benigno rock pedestal.
   Scale: 1 unit = 4 metres (40 m rock = 10 u, 36 m tier 1 = 9 u, 33.95 m tier 2 = 8.49 u, 7.05 m lantern = 1.76 u).
   Supports all architectural & historical states:
   - modern (Stop 1 overview, Stop 2 exterior)
   - cutaway (Stop 2 masonry section revealing 1771 iron tie-rods & hollow stairwell)
   - lightning (Stop 2 & Stop 11: 18th-century prayer plaques and 1778 conductor)
   - era1128 (Stop 8: 3-tier medieval crenellated tower + brugo/brusca bonfire + Via di Francia)
   - era1326 (Stop 9: medieval tower + 1326 olive-oil glass lantern + 1340 Genoa arms + 1405 golden cross/fish)
   - era1543 (Stop 10: Fortezza della Briglia at base + mezza-torre scar + 1543 Renaissance rebuild)
   - today (Stop 14: golden Ligurian sunset + active Fl(2) W 20s sweeping beams + Museo della Lanterna) */
(function () {
  const T = THREE;

  LN.buildTower = function () {
    const scene = new T.Scene();
    scene.fog = new T.FogExp2(LN.COL.fog, 0.0052);
    const sky = LN.sky(scene, 0x5399c6, 0x225d91, LN.envDay);
    const coast = LN.coast(scene, 'day');
    const { sun, hemi } = LN.sun(scene, [-26, 38, 32], [-24, 24, -16, 36], 160, 1.45);

    const root = LN.group(scene, 0, 0, 0);

    // Procedural textures & materials
    const stoneTex1 = LN.ashlarTex(101, 0x958c86, 23, 11);
    stoneTex1.repeat.set(4, 4.2);
    const stoneMat = LN.mat(0xffffff, { map: stoneTex1, bumpMap: stoneTex1, bumpScale: .026, envMapIntensity: .36, flatShading: true });

    const stoneTex2 = LN.ashlarTex(202, 0x978e88, 23, 9);
    stoneTex2.repeat.set(4, 4);
    const stoneDarkMat = LN.mat(0xffffff, { map: stoneTex2, bumpMap: stoneTex2, bumpScale: .022, envMapIntensity: .36, flatShading: true });

    const medStoneTex = LN.ashlarTex(303, 0xa89b87, 16, 6);
    medStoneTex.repeat.set(1.5, 3.2);
    const medStoneMat = LN.mat(0xe1d0bc, { map: medStoneTex, bumpMap: medStoneTex, bumpScale: .045, envMapIntensity: .26 });

    const rockTex = LN.rockTex(77, 0x6f685f);
    rockTex.repeat.set(3.5, 2.2);
    const rockMat = LN.mat(0xb3b4ae, { map: rockTex, bumpMap: rockTex, bumpScale: .25, flatShading: true, envMapIntensity: .38 });

    const trimMat = LN.mat(0x918b87, { roughness: 0.78, envMapIntensity: .35 });
    const copperMat = LN.metal(LN.COL.copper, { roughness: 0.44, metalness: 0.52 });
    const ironMat = LN.metal(LN.COL.iron, { roughness: 0.48, metalness: 0.78 });
    const brassMat = LN.metal(LN.COL.brass, { roughness: 0.3, metalness: 0.85 });
    const glassMat = LN.glass(0xdaf1fa, 0.38);
    const armsMat = LN.mat(0xffffff, { map: LN.genoaArmsTex(), alphaTest: .45, envMapIntensity: .35 });
    const earlyArms = LN.mat(0xffffff, { map: LN.genoaArmsTex(false), alphaTest: .45 });
    const plaqueMat = new T.MeshStandardMaterial({ map: LN.prayerPlaqueTex(), roughness: 0.72 });

    /* ---------- Ligurian Sea & Harbor Surroundings (y = 0) ---------- */
    const modernPortGrp = LN.group(root, 0, 0, 0);
    const quayMat = LN.docks(modernPortGrp, false);
    LN.box(58, .7, 28, quayMat, modernPortGrp, -4, .35, 9, 2);
    const grounds = LN.group(modernPortGrp);
    const grass = LN.mat(0x657844), gravel = LN.mat(0xc0ad8b);
    LN.box(25,.32,16,LN.mat(0x635e57),grounds,1,.86,2,3);
    LN.box(24.9,.12,15.9,grass,grounds,1,1.07,2,2);
    for (let i = 0; i < 3; i++) {
      LN.box(22,.13,.83,gravel,grounds,1,1.14,5.5 + i * 1.75,2);
      LN.box(22,.26,.15,trimMat,grounds,1,1.2,5.95 + i * 1.75,3);
    }
    for (const side of [-1,1]) {
      LN.box(1.7,.12,27,ironMat,grounds,side*16,.76,9,2);
      for (let i = 0; i < 22; i++) LN.box(.043,.02,.54,trimMat,grounds,side*16,.83,-4 + i*1.21,0);
      for (let i = 0; i < 5; i++) {
        const x = side*14.8, z = -4.5 + 6*i;
        LN.box(.08,2.34,.08,ironMat,grounds,x,1.87,z,1);
        LN.box(.52,.11,.18,ironMat,grounds,x + side*.23,3.06,z,1);
        LN.box(.32,.052,.14,gravel,grounds,x + side*.31,2.99,z,0);
      }
    }
    LN.batch(grounds);
    // Distant Diga Foranea breakwater silhouette
    LN.box(95, 0.9, 2.4, LN.mat(0x7c7b77), modernPortGrp, -4, 0.45, 34, 2);
    // Savoy fortifications & Museo della Lanterna bastion on the right/north flank
    const fortTex = LN.ashlarTex(23, 0x6e6861, 28, 24);
    fortTex.repeat.set(2,1);
    const fortMat = LN.mat(0xffffff, { map: fortTex, bumpMap: fortTex, bumpScale: .055, envMapIntensity: .32, flatShading: true });
    LN.box(9.5, 4.2, 6.2, fortMat, modernPortGrp, 7.6, 2.1, -3.5, 3);
    LN.box(10.0, 0.45, 6.7, trimMat, modernPortGrp, 7.6, 4.35, -3.5, 3);
    // Arched casemate openings on the Savoy fortification
    for (let i = 0; i < 4; i++) {
      const x = 4.4 + i * 2.1;
      LN.box(1.1, 1.5, 0.3, ironMat, modernPortGrp, x, 2.3, -0.35, 0);
      LN.cyl(.55, .55, .3, 'z', ironMat, modernPortGrp, x, 3.05, -.35, 0);
      LN.mesh(new T.TorusGeometry(.6, .075, 6, 18, Math.PI), trimMat, modernPortGrp, x, 3.05, -.23, 0);
    }
    // Relocated Porta Nuova neoclassical facade (1935)
    LN.box(4.2, 2.8, 0.7, LN.mat(0xd8d0c0), modernPortGrp, 5.4, 1.4, 3.8, 3);
    LN.box(1.1, 1.7, 0.8, LN.mat(0x2a2f35), modernPortGrp, 4.5, 0.85, 3.8, 0);
    LN.box(1.1, 1.7, 0.8, LN.mat(0x2a2f35), modernPortGrp, 6.3, 0.85, 3.8, 0);
    LN.box(4.5, 0.45, 0.9, trimMat, modernPortGrp, 5.4, 2.95, 3.8, 3);

    /* ---------- 40 m Capo di Faro Natural Rock Pedestal (y = 0..10) ---------- */
    const rockGeo = new T.CylinderGeometry(2.65, 8.8, 10.0, 38, 14);
    const rp = rockGeo.attributes.position;
    const rng = LN.rng(1543);
    for (let i = 0; i < rp.count; i++) {
      const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
      const r = Math.hypot(x, z);
      if (r > 0.2) {
        const ang = Math.atan2(z, x);
        const crag = 1 + 0.14 * Math.sin(ang * 3 + y * 0.45) + 0.09 * Math.cos(ang * 5 - y * 0.7) + .07 * Math.sin(ang * 17 + y * 2);
        const topClamp = (y > 4.6 ? .92 : crag) * (1 - .3 * LN.smooth(-2, 2, y));
        rp.setX(i, x * topClamp);
        rp.setZ(i, z * topClamp);
      }
    }
    rockGeo.computeVertexNormals();
    const rock = LN.mesh(rockGeo, rockMat, root, 0, 5.0, 0, 3);

    // Stone parapet platform crowning the 40 m rock (y = 10.0)
    const bastion = LN.group(modernPortGrp);
    const rampart = new T.CylinderGeometry(4.1, 7.6, 6.8, 4);
    rampart.rotateY(Math.PI / 4);
    LN.mesh(rampart, fortMat, bastion, 0, 6.6, 0, 3);
    LN.box(5.96, .18, 5.96, trimMat, bastion, 0, 10.05, 0, 3);
    LN.box(6.76,.13,6.76,trimMat,bastion,0,8.85,0,3);
    const downpipe = [[1.16,10.12,1.24],[1.16,10.12,2.96],[1.16,8.85,3.42],[1.16,3.2,5.44]];
    downpipe.slice(1).forEach((p,i) => LN.strut(bastion, ironMat, downpipe[i],p,.038));
    LN.box(2.25, 3.4, 2.9, fortMat, bastion, 2.15, 10.15, -.7, 3);
    LN.box(2.42, .16, 3.08, ironMat, bastion, 2.15, 11.88, -.7, 3);
    for (let i = 0; i < 3; i++) LN.box(.04, .39, .32, ironMat, bastion, 3.28, 11.28, -1.6 + i * .88, 0);
    for (let side = 0; side < 4; side++) {
      const fence = LN.group(bastion);
      fence.rotation.y = side * Math.PI / 2;
      for (let i = 0; i < 16; i++) LN.box(.025, .34, .025, ironMat, fence, -2.85 + i * .38, 10.3, 2.85, 0);
      LN.box(5.74, .03, .03, ironMat, fence, 0, 10.46, 2.85, 0);
      LN.batch(fence);
    }

    // Mediterranean umbrella pines (Pinus pinea) perched on the rock terraces
    const pineMat = LN.mat(0x3a5d3e, { roughness: 0.9 });
    const pineTopMat = LN.mat(0x4b704c, { roughness: 0.88 });
    const trunkMat = LN.mat(0x5b4636, { roughness: 0.92 });
    const treePts = [[-4.2, 5.2, 2.6], [-5.2, 4.4, -1.8], [4.5, 4.3, 1.9], [3.6, 5.9, -2.8], [-3.8, 5.4, 3.2]];
    treePts.forEach((p, idx) => {
      const s = 0.68 + (idx % 3) * 0.22;
      LN.cyl(0.08 * s, 0.13 * s, 1.3 * s, 'y', trunkMat, root, p[0], p[1] + 0.65 * s, p[2], 1, 8);
      for (let j = 0; j < 7; j++) {
        const crown = new T.IcosahedronGeometry((.46 + rng() * .29) * s, 0);
        crown.scale(1.25, .65, 1.1);
        LN.mesh(crown, j % 3 ? pineMat : pineTopMat, root, p[0] + .52 * Math.cos(j), p[1] + (1.23 + rng() * .38) * s, p[2] + .52 * Math.sin(j), 3);
      }
    });

    // Medieval San Benigno headland extension + Via di Francia (visible in 1128 / 1326 / 1513 stops)
    const medievalLandGrp = LN.group(root, 0, 0, 0);
    const hillGeo = new T.IcosahedronGeometry(1, 2);
    hillGeo.scale(24, 10.2, 8.2);
    LN.mesh(hillGeo, rockMat, medievalLandGrp, 14, -.8, -6.5, 3);
    for (let i = 0; i < 48; i++) {
      const x = rng() * 28, z = -9 + 6 * rng();
      const y = 10.2 * Math.sqrt(1 - ((x - 14) / 24) ** 2 - ((z + 6.5) / 8.2) ** 2) - .96;
      const crown = new T.IcosahedronGeometry(.36 + rng() * .68, 1);
      crown.scale(1.38,.78,1);
      LN.mesh(crown, i%3 ? pineMat : pineTopMat, medievalLandGrp, x, y, z, 3);
    }
    // Coastal Via di Francia roadway curving past Capo di Faro
    const roadMat = LN.mat(0xb8a88d, { roughness: 0.92 });
    const path = new T.CatmullRomCurve3([[-9,1,1],[-6,1.3,7],[0,1.4,9],[6,1.6,7],[13,1.6,1.4],[28,1.6,-1]].map(v => new T.Vector3(...v)));
    const roadway = LN.group(medievalLandGrp);
    for (let i = 0; i <= 60; i++) {
      const p = path.getPoint(i / 60), d = path.getTangent(i / 60);
      const a = -Math.atan2(d.z, d.x);
      LN.box(.94, p.y, 1.28, fortMat, roadway, p.x, p.y / 2, p.z, 3).rotation.y = a;
      LN.box(.94, .1, 1.28, roadMat, roadway, p.x, p.y, p.z, 3).rotation.y = a;
    }
    LN.batch(roadway);
    // Fortezza della Briglia (1507 French fortress at the foot of the Lanterna — shown on Stop 10)
    const brigliaGrp = LN.group(root, 0, 0, 0);
    brigliaGrp.position.set(-1.6,0,1.6);
    const brigMat = fortMat;
    LN.box(7.4, 4.4, 5.8, brigMat, brigliaGrp, -5.8, 2.2, 3.2, 3);
    LN.cyl(1.8, 2.0, 5.2, 'y', brigMat, brigliaGrp, -9.2, 2.6, 5.6, 3, 14);
    LN.cyl(1.6, 1.8, 4.8, 'y', brigMat, brigliaGrp, -2.5, 2.4, 5.8, 3, 14);
    // Crenellations along Briglia parapet
    for (let i = 0; i < 6; i++) {
      LN.box(0.65, 0.55, 0.5, brigMat, brigliaGrp, -8.5 + i * 1.15, 4.65, 5.9, 1);
    }

    /* ---------- Helper: Build Renaissance Corbelled Gallery ---------- */
    function buildGallery(parent, y, innerW, outerW) {
      const g = LN.group(parent, 0, y, 0);
      const count = innerW > 2 ? 9 : 7;
      const step = outerW / count;
      const recess = LN.mat(0x433d37, { envMapIntensity: .18 });
      for (const [height, width] of [[-1.1, innerW + .08], [-.59, outerW - .18], [-.06, outerW + .06]]) {
        LN.box(width, .09, width, trimMat, g, 0, height, 0, 3);
      }
      for (let side = 0; side < 4; side++) {
        const sg = LN.group(g, 0, 0, 0);
        sg.rotation.y = (side * Math.PI) / 2;
        for (let j = 0; j < 2; j++) {
          const y = -.87 + j * .52, z = outerW / 2 - .22 + .12 * j;
          LN.box(outerW - .28, .4, .08, recess, sg, 0, y, z - .1, 2);
          for (let i = 0; i <= count; i++) {
            const x = (i - count / 2) * step * .91;
            LN.box(.126, .38, .31, trimMat, sg, x, y, z, 3).rotation.x = .36;
            LN.box(.2, .085, .38, trimMat, sg, x, y + .18, z, 3);
          }
          LN.box(outerW - .22 + .14 * j, .14, .32, trimMat, sg, 0, y - .17, z - .07, 3);
        }
        LN.box(outerW, .13, .11, trimMat, sg, 0, .065, outerW / 2 - .06, 3);
        for (let i = 0; i < count; i++) LN.box(.02, .29, .02, ironMat, sg, -outerW/2 + i * step, .245, outerW / 2 - .035, 0);
        for (const h of [.24, .39]) LN.box(outerW, .022, .022, ironMat, sg, 0, h, outerW / 2 - .035, 0);
        LN.batch(sg);
      }
      LN.batch(g);
      return g;
    }

    /* ========== MODERN 1543 RENAISSANCE TOWER (y = 10.2 .. 29.5) ========== */
    const modernTower = LN.group(root, 0, 10.1, 0);

    // The 1778 section opens only the lower tier, keeping the four prayer plaques in place.
    const extShell = LN.group(modernTower, 0, 0, 0);
    const upperShell = LN.group(modernTower);

    // First square tier (36.00 m -> 9.00 u) — subtly tapered square prism (4-sided cylinder rotated 45°)
    const t1Geo = new T.CylinderGeometry(1.59, 1.67, 9.0, 4, 1);
    t1Geo.rotateY(Math.PI / 4);
    LN.mesh(t1Geo, stoneMat, extShell, 0, 4.5, 0, 3);
    const foot = new T.CylinderGeometry(1.67, 2.08, 1.12, 4);
    foot.rotateY(Math.PI / 4);
    LN.mesh(foot, fortMat, extShell, 0, .56, 0, 3);
    LN.box(2.42, .07, 2.42, trimMat, extShell, 0, 1.12, 0, 3);
    LN.box(.42, .78, .12, ironMat, extShell, 0, .39, 1.405, 0).rotation.x = -.25;

    // Vertical slit windows on lower tier (kept cleanly below the 1340 St. George's Cross arms)
    [2.1, 4.05, 7.39].forEach((wy, i) => {
      LN.box(.1, .23, .08, ironMat, extShell, 0, wy, 1.18 - wy * .006, 0);
      LN.box(.08, .23, .1, ironMat, extShell, 1.18 - wy * .006, wy + (i === 2 ? 0 : .65), 0, 0);
      LN.box(.08, .23, .1, ironMat, extShell, -1.18 + wy * .006, wy + .34, 0, 0);
    });

    // Genoa Red St. George's Cross Coat of Arms (painted since 1340 on upper face of 1st tier)
    const armsFront = LN.mesh(new T.PlaneGeometry(1.88, 2.71), armsMat, extShell, 0, 5.87, 1.155, 2);
    armsFront.rotation.x = -.006;

    // 1st Panoramic Terrace (y = 9.0, 172 steps)
    buildGallery(modernTower, 9.0, 2.24, 2.94);

    // Second square tier (33.95 m -> 8.49 u)
    const t2Geo = new T.CylinderGeometry(1.19, 1.26, 8.49, 4, 1);
    t2Geo.rotateY(Math.PI / 4);
    LN.mesh(t2Geo, stoneDarkMat, upperShell, 0, 9.0 + 4.245, 0, 3);

    // Slit windows on upper tier
    for (let i = 0; i < 3; i++) {
      LN.box(.1, .25, .09, ironMat, upperShell, 0, 11.2 + i * 2.14, .88 - i * .013, 0);
      LN.box(.09, .24, .1, ironMat, upperShell, .88 - i * .013, 10.55 + i * 2.1, 0, 0);
      LN.box(.09, .24, .1, ironMat, upperShell, -.88 + i * .013, 10.55 + i * 2.1, 0, 0);
    }
    for (const [y,w] of [[1.78,2.39],[7.76,2.29],[9.73,1.81],[16.19,1.73]]) {
      LN.box(w,.045,w,trimMat,y < 9 ? extShell : upperShell,0,y,0,1);
    }

    // Illustrative "mezza torre" line, not a surviving scar.
    const scarMat = LN.basic(0xc6362b, { transparent: true, opacity: 0.75 });
    const scarBand = LN.box(2.42, 0.16, 2.42, scarMat, modernTower, 0, 7.57, 0, 0);
    scarBand.visible = false;

    const plaques = LN.group(upperShell, 0, 9.99, 0);
    const plaqueGeo = new T.PlaneGeometry(.95, .42);
    for (let i = 0; i < 4; i++) {
      const face = LN.group(plaques);
      face.rotation.y = i * Math.PI / 2;
      LN.mesh(plaqueGeo, plaqueMat, face, 0, 0, .895, 0);
    }

    // 2nd Terrace (y = 17.49, Marina Militare deck)
    buildGallery(modernTower, 17.49, 1.62, 2.26);

    /* ---------- Masonry Cutaway Core (shown in masonryMode === 'cutaway') ---------- */
    const cutShell = LN.group(modernTower, 0, 0, 0);
    cutShell.visible = false;
    // Back & left L-shaped cutaway walls of Tier 1
    LN.box(2.3, 9.0, 0.46, stoneMat, cutShell, 0, 4.5, -0.92, 3);
    LN.box(0.46, 9.0, 2.3, stoneMat, cutShell, -0.92, 4.5, 0, 3);
    // Back & left L-shaped cutaway walls of Tier 2
    const upperCut = LN.group(cutShell);
    LN.box(1.66, 8.49, 0.36, stoneDarkMat, upperCut, 0, 13.25, -0.66, 3);
    LN.box(0.36, 8.49, 1.66, stoneDarkMat, upperCut, -0.66, 13.25, 0, 3);
    // Internal spiral stair flights inside cutaway void
    const stairStepMat = LN.mat(0xd8cfbe, { roughness: 0.82 });
    const treads = LN.group(cutShell);
    const upperTreads = LN.group(upperCut);
    for (let i = 1; i <= LN.SPEC.stepsTotal; i++) {
      const { rise, ang, isUpper } = LN.stairPoint(i);
      const r = isUpper ? .32 : .46;
      LN.box(r, .054, r * .24, stairStepMat, isUpper ? upperTreads : treads, Math.cos(ang) * r, rise / 4, Math.sin(ang) * r, 2).rotation.y = -ang;
    }
    LN.batch(treads);
    LN.batch(upperTreads);
    // 1771 iron tie-rods (chiavarde) highlighted in section
    const tieMat = LN.metal(0xd96b27, { roughness: 0.35, metalness: 0.8, emissive: LN.lin(0x88240c), emissiveIntensity: 0.45 });
    [2.4, 5.2, 8.0, 11.2, 14.4, 16.8].forEach((ty) => {
      const w = ty < 9.0 ? 2.48 : 1.78;
      const tier = ty < 9.0 ? cutShell : upperCut;
      LN.cyl(0.045, 0.045, w, 'x', tieMat, tier, 0, ty, 0, 0, 10);
      LN.cyl(0.045, 0.045, w, 'z', tieMat, tier, 0, ty, 0, 0, 10);
      // Anchor plates (capochiavi) on exterior wall ends
      LN.box(0.08, 0.42, 0.14, tieMat, tier, -w / 2, ty, 0, 0);
      LN.box(0.14, 0.42, 0.08, tieMat, tier, 0, ty, -w / 2, 0);
    });

    /* ---------- 1778 Lightning Conductor ---------- */
    const lightningGrp = LN.group(modernTower, 0, 0, 0);
    const copperRodMat = LN.metal(0xe07b39, { roughness: 0.28, metalness: 0.9, emissive: LN.lin(0x9a3b10), emissiveIntensity: 0.3 });
    // Vertical copper conductor from finial down Tier 2 & Tier 1 corner to rock ground
    const route = [[0,19.75,0],[.94,17.52,.94],[.94,9.1,.94],[1.26,9.1,1.26],[1.26,1,1.26],[1.57,0,1.57],[3.04,0,3.04],[5.44,-7,5.44]];
    route.slice(1).forEach((point, i) => LN.strut(lightningGrp, copperRodMat, route[i], point, .043));
    // Animated lightning arc bolt (brief flash during lightning mode)
    const boltPts = [
      new T.Vector3(3.5, 25.5, 2.2),
      new T.Vector3(1.8, 23.2, 1.4),
      new T.Vector3(2.2, 21.8, 1.0),
      new T.Vector3(0.0, 19.6, 0.0)
    ];
    const boltMat = new T.LineBasicMaterial({ color: 0xbbeeff, transparent: true, opacity: 0 });
    const boltLine = new T.Line(new T.BufferGeometry().setFromPoints(boltPts), boltMat);
    lightningGrp.add(boltLine);
    lightningGrp.visible = false;

    /* ---------- Glazed L4 Lantern Room & Copper Cupola (y = 17.5 .. 19.3) ---------- */
    const lanternBase = LN.group(modernTower, 0, 17.49, 0);
    LN.cyl(.53, .59, .53, 'y', trimMat, lanternBase, 0, .265, 0, 3, 24);
    for (const y of [.51, .62, .89, 1.15, 1.39]) LN.cyl(y === .51 ? .76 : .524, y === .51 ? .76 : .524, .035, 'y', ironMat, lanternBase, 0, y, 0, 1, 32);
    // Circular glass glazing (3.48 m -> 0.87 u)
    LN.cyl(.5, .5, .87, 'y', glassMat, lanternBase, 0, .965, 0, 0, 24, true);
    // Vertical iron mullions
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      LN.cyl(.017, .017, .87, 'y', ironMat, lanternBase, Math.cos(a) * .51, .965, Math.sin(a) * .51, 0, 6);
    }
    // Copper cupola dome + finial + red aviation warning beacon (1970)
    const dome = LN.cupola(lanternBase, 1.4, .54, true);
    const oldDome = LN.cupola(lanternBase, 1.4, .54, false);
    oldDome.visible = false;
    const aeroMat = LN.basic(LN.COL.redBeacon);
    const aeroBeacon = LN.mesh(new T.SphereGeometry(.055, 12, 8), aeroMat, lanternBase, 0, 2.04, 0, 0);
    aeroBeacon.name = 'aviationLight';

    // Internal rotating optic & volumetric sunset/twilight beams (4 panels at 0°, 45°, 180°, 225°)
    const opticRot = LN.group(lanternBase, 0, 1.0, 0);
    const beaconGlow = LN.glow(lanternBase, 0, 1, .46, 0xffdb8a, 3.1);
    const lampCoreMat = LN.basic(LN.COL.beamCore);
    LN.mesh(new T.SphereGeometry(0.24, 14, 10), lampCoreMat, opticRot, 0, 0, 0, 0);
    const beamMat = new T.MeshBasicMaterial({
      color: LN.lin(LN.COL.beamWarm),
      alphaMap: LN.beamFadeTex(),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide
    });
    LN.SPEC.panelAnglesDeg.forEach((deg) => {
      const bGrp = LN.group(opticRot, 0, 0, 0);
      bGrp.rotation.y = (deg * Math.PI) / 180;
      const coneGeo = new T.ConeGeometry(1.9, 28, 16, 1, true);
      coneGeo.translate(0, -14, 0);
      coneGeo.rotateZ(Math.PI / 2);
      LN.mesh(coneGeo, beamMat, bGrp, 0.5, 0, 0, 0);
    });

    // Share the current tower, including its galleries, with the offshore view.
    opticRot.name = 'dayOptic';
    const offshoreTower = modernTower.clone();
    const dayOptic = offshoreTower.getObjectByName('dayOptic');
    dayOptic.parent.remove(dayOptic);

    /* ========== MEDIEVAL 3-TIER CRENELLATED TOWER (1128 & 1326–1449) ========== */
    const medievalTower = LN.group(root, 0, 10.2, 0);
    medievalTower.visible = false;

    function addCrenels(parent, y, size) {
      const n = 4, step = size / n;
      for (let s = 0; s < 4; s++) {
        const sg = LN.group(parent, 0, y, 0);
        sg.rotation.y = (s * Math.PI) / 2;
        for (let i = 0; i < n; i++) {
          LN.box(0.32, 0.42, 0.22, medStoneMat, sg, -size / 2 + step * (i + 0.5), 0.21, size / 2 - 0.11, 1);
        }
      }
    }

    // Three stacked crenellated square tiers
    LN.box(2.45, 5.8, 2.45, medStoneMat, medievalTower, 0, 2.9, 0, 3);
    addCrenels(medievalTower, 5.8, 2.62);
    LN.box(1.92, 5.0, 1.92, medStoneMat, medievalTower, 0, 8.3, 0, 3);
    addCrenels(medievalTower, 10.8, 2.08);
    LN.box(1.42, 4.2, 1.42, medStoneMat, medievalTower, 0, 12.9, 0, 3);
    addCrenels(medievalTower, 15.0, 1.56);
    for (const [y, w] of [[5.8, 2.62], [10.8, 2.08], [15, 1.56]]) {
      LN.box(w, .14, w, trimMat, medievalTower, 0, y - .07, 0, 3);
      for (const h of [y - 1.1, y - 3.1]) {
        LN.box(.12, .44, .18, ironMat, medievalTower, 0, h, w / 2 - .12, 0);
        LN.box(.18, .44, .12, ironMat, medievalTower, w / 2 - .12, h, 0, 0);
      }
    }

    // 1128 open summit bonfire (heather brugo & broom brusca)
    const bonfireGrp = LN.group(medievalTower, 0, 15.1, 0);
    LN.cyl(0.55, 0.42, 0.45, 'y', ironMat, bonfireGrp, 0, 0.22, 0, 1, 12);
    const flameMat1 = LN.basic(0xff7a1a);
    const flameMat2 = LN.basic(0xffd24a);
    const flame1 = LN.mesh(new T.ConeGeometry(0.45, 1.55, 9), flameMat1, bonfireGrp, 0, 1.15, 0, 0);
    const flame2 = LN.mesh(new T.ConeGeometry(0.28, 1.15, 8), flameMat2, bonfireGrp, 0.08, 1.0, -0.05, 0);
    const fireLight = new T.PointLight(0xff8a2b, 2.2, 18);
    fireLight.position.set(0, 1.4, 0);
    bonfireGrp.add(fireLight);
    const flameGlow = LN.glow(bonfireGrp, 0, 1, .48, 0xff8831, 5);
    // Rising smoke/ember puffs
    const embers = [];
    for (let i = 0; i < 8; i++) {
      const em = LN.glow(bonfireGrp, 0, 1.8, 0, 0xffb05b, .19);
      embers.push(em);
    }

    // 1326–1449 medieval upgrades (olive-oil glass lantern, 1340 Genoa arms, 1405 golden cross & fish)
    const med1326Grp = LN.group(medievalTower, 0, 0, 0);
    med1326Grp.visible = false;
    // 1326 glass oil lantern
    LN.cyl(0.56, 0.56, 0.85, 'y', glassMat, med1326Grp, 0, 15.5, 0, 0, 12);
    LN.mesh(new T.SphereGeometry(0.22, 10, 8), LN.basic(0xffd066), med1326Grp, 0, 15.5, 0, 0);
    LN.mesh(new T.ConeGeometry(0.64, 0.72, 12), copperMat, med1326Grp, 0, 16.25, 0, 1);
    // 1405 golden cross & fish atop cupola
    LN.box(0.06, 0.58, 0.06, brassMat, med1326Grp, 0, 16.9, 0, 0);
    LN.box(0.36, 0.06, 0.06, brassMat, med1326Grp, 0, 17.0, 0, 0);
    LN.box(0.34, 0.12, 0.05, brassMat, med1326Grp, 0.12, 16.72, 0, 0);
    // 1340 Genoa coat of arms on lower medieval tier
    LN.mesh(new T.PlaneGeometry(1.1, 1.28), earlyArms, med1326Grp, 0, 4.3, 1.24, 0);
    LN.glow(med1326Grp, 0, 15.5, .49, 0xffcd71, 2.8);
    for (let i = 0; i < 8; i++) LN.cyl(.023,.023,.85,'y',brassMat,med1326Grp,.56*Math.sin(i*Math.PI/4),15.5,.56*Math.cos(i*Math.PI/4),0,6);
    // Illustrative prison window
    LN.box(0.55, 0.62, 0.1, ironMat, med1326Grp, -0.45, 2.2, 1.23, 0);

    /* ---------- Bilingual 3D Labels (grouped per stop set) ---------- */
    // Stop 1: Overview
    LN.label('tower', 'overview', 'tw_lantern', root, .54, 28.6, .25, 48, 12);
    LN.label('tower', 'overview', 'tw_arms', root, .7, 16, 1.18, 52, -12);
    LN.label('tower', 'overview', 'tw_terrace1', root, -1.48, 19.3, 0.8, -46, -10);
    LN.label('tower', 'overview', 'tw_tier2', root, -.84, 23.6, -.62, -48, -12);
    LN.label('tower', 'overview', 'tw_rock', root, -3.5, 3.8, 3.0, -44, 18);
    LN.label('tower', 'overview', 'tw_tier1', root, 1.25, 14.2, 1.1, 44, 12);

    // Stop 2: Two tiers (masonry)
    LN.label('tower', 'masonry', 'tw_corbels', modernTower, 1.45, 9.0, 1.0, 44, -14);
    LN.label('tower', 'masonry', 'tw_ties', cutShell, -1.24, 5.2, 0.4, -48, -10);
    LN.label('tower', 'masonry', 'tw_plaque', plaques, 0, 0, .92, -46, -24);
    LN.label('tower', 'masonry', 'tw_rod', lightningGrp, .94, 14.5, .94, 44, -18);

    // Stop 8: 1128
    LN.label('tower', 'h1128', 'tw_med_tiers', medievalTower, -1.1, 8.8, 1.0, -46, -14);
    LN.label('tower', 'h1128', 'tw_med_fire', medievalTower, 0.2, 16.3, 0.3, 42, -24);
    LN.label('tower', 'h1128', 'tw_med_road', root, 6, 1.6, 7, 38, 22);

    // Stop 9: 1326-1449
    LN.label('tower', 'h1326', 'tw_oil_lantern', medievalTower, 0.5, 15.6, 0.4, 44, -16);
    LN.label('tower', 'h1326', 'tw_cross1405', medievalTower, 0.0, 17.1, 0.1, -44, -24);
    LN.label('tower', 'h1326', 'tw_arms', medievalTower, 0.0, 4.3, 1.28, 44, 0);
    LN.label('tower', 'h1326', 'tw_prison', medievalTower, -0.5, 2.2, 1.28, -46, 18);

    // Stop 10: 1507-1543
    LN.label('tower', 'h1543', 'tw_briglia', brigliaGrp, -6.2, 4.4, 5.6, -44, 16);
    LN.label('tower', 'h1543', 'tw_half', scarBand, 1.21, 0, 1.0, 46, 4);
    LN.label('tower', 'h1543', 'tw_corbels', modernTower, -1.35, 17.5, 0.8, -46, -20);

    // Stop 11: 1684-1778
    LN.label('tower', 'h1778', 'tw_ties', cutShell, -1.24, 5.2, 0.4, -46, 6);
    LN.label('tower', 'h1778', 'tw_plaque', plaques, 0, 0, .92, -46, -24);
    LN.label('tower', 'h1778', 'tw_rod', modernTower, 0.9, 15.2, 0.9, 44, -20);

    // Stop 14: Today (golden sunset)
    LN.label('tower', 'today', 'tw_beacon_today', modernTower, 0.5, 19.9, 0.2, 44, -22);
    LN.label('tower', 'today', 'tw_terrace1', modernTower, -1.4, 9.2, 0.9, -46, -12);
    LN.label('tower', 'today', 'tw_museum', root, 7.8, 4.3, -2.5, 36, 18);

    let simT = 0;
    let curMood = '';

    function setMood(mood) {
      if (curMood === mood) return;
      curMood = mood;
      if (mood === 'dusk' || mood === 'fire') {
        scene.fog.color.copy(LN.lin(LN.COL.fogSunset));
        scene.fog.density = 0.0046;
        sky.setColors(mood === 'fire' ? 0x252b4d : 0x797fa4, 0x283658, mood === 'fire' ? LN.envNight : LN.envSunset);
        sun.color.copy(LN.lin(0xffb570));
        sun.intensity = mood === 'fire' ? .42 : 1.7;
        sun.position.set(-36, 16, 26);
        hemi.color.copy(LN.lin(0xffd7b3));
        hemi.groundColor.copy(LN.lin(0x4a3d38));
        hemi.intensity = 0.42;
      } else {
        scene.fog.color.copy(LN.lin(LN.COL.fog));
        scene.fog.density = 0.0052;
        sky.setColors(mood === 'past' ? 0x7598ab : 0x5399c6, 0x225d91, LN.envDay);
        sun.color.copy(LN.lin(0xfff1d6));
        sun.intensity = 1.48;
        sun.position.set(-39, 32, 14);
        hemi.color.copy(LN.lin(0xedf5fa));
        hemi.groundColor.copy(LN.lin(0x8b7e6d));
        hemi.intensity = .46;
      }
    }

    return {
      scene, offshoreTower,
      update(dt, state) {
        simT += dt;
        const mode = (state && state.towerMode) || 'modern';
        const masonryMode = (state && state.masonryMode) || 'exterior';

        const isMedieval = mode === 'era1128' || mode === 'era1326';
        modernTower.visible = !isMedieval;
        medievalTower.visible = isMedieval;
        const historic = mode.startsWith('era');
        rock.scale.set(1, historic ? 1.04 : 1, 1);
        medievalLandGrp.visible = historic;
        modernPortGrp.visible = !historic;
        dome.visible = aeroBeacon.visible = !historic;
        oldDome.visible = historic;
        plaques.visible = mode !== 'era1543';
        armsFront.material = historic ? earlyArms : armsMat;
        brigliaGrp.visible = mode === 'era1543';

        if (isMedieval) {
          bonfireGrp.visible = mode === 'era1128';
          med1326Grp.visible = mode === 'era1326';
          if (mode === 'era1128') {
            flame1.scale.set(1 + Math.sin(simT * 9) * 0.12, 1 + Math.cos(simT * 11) * 0.18, 1);
            flame2.scale.set(1 + Math.cos(simT * 13) * 0.14, 1 + Math.sin(simT * 10) * 0.2, 1);
            fireLight.intensity = 2.0 + Math.sin(simT * 12) * 0.5;
            flameGlow.material.opacity = .82 + .16 * Math.sin(simT * 13);
            embers.forEach((em, idx) => {
              const p = (simT * 0.45 + idx / embers.length) % 1;
              em.position.set(Math.sin(simT * 2 + idx) * 0.55 * p, 1.4 + p * 4.2, Math.cos(simT * 1.7 + idx) * 0.35 * p);
              em.material.opacity = (1 - p) * 0.42;
            });
          }
        } else {
          const isCut = mode === 'masonry' && masonryMode === 'cutaway';
          const isLight = (mode === 'masonry' && masonryMode === 'lightning') || mode === 'era1778';
          cutShell.visible = isCut || mode === 'era1778';
          upperCut.visible = isCut;
          extShell.visible = !cutShell.visible;
          upperShell.visible = !isCut;
          lightningGrp.visible = isLight;
          scarBand.visible = mode === 'era1543';

          // Occasional brief grounded lightning discharge in lightning mode
          if (isLight) {
            const cyc = simT % 3.6;
            const flash = cyc < 0.14 ? (1 - cyc / 0.14) : (cyc > 0.2 && cyc < 0.28 ? 0.7 : 0);
            boltMat.opacity = flash;
            copperRodMat.emissiveIntensity = 0.28 + flash * 1.6;
          }

          opticRot.visible = !historic;
          opticRot.rotation.y = (simT / LN.SPEC.revS) * Math.PI * 2;
          // Volumetric beams glow brightly at golden sunset (Stop 14)
          beamMat.opacity = mode === 'today' ? .14 : 0;
          beaconGlow.visible = mode === 'today';
          // Red aviation beacon pulse
          const blink = Math.sin(simT * 3.8) > 0.2 ? 1.0 : 0.22;
          aeroMat.color.copy(LN.lin(LN.COL.redBeacon)).multiplyScalar(blink);
        }

        const mood = mode === 'today' ? 'dusk' : mode === 'era1128' ? 'fire' : historic ? 'past' : 'day';
        coast(mood, simT);
        setMood(mood);
      }
    };
  };
})();
