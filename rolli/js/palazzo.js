/* Palazzo Rosso: museum visitor plans registered to Comune CTC 2018. */
window.PalazzoRosso = (function () {
  const P = window.PALAZZO;
  const PI = Math.PI;

  // Build THREE.Shape in XZ plane (note: Shape uses (x, -z) then rotateX(-PI/2) maps (x, y) -> (x, 0, -y) = (x, 0, z))
  function makeShape(pts, holes) {
    const sh = new THREE.Shape();
    pts.forEach(function (p, i) {
      if (i === 0) sh.moveTo(p[0], -p[1]);
      else sh.lineTo(p[0], -p[1]);
    });
    sh.closePath();
    if (holes) {
      holes.forEach(function (h) {
        const path = new THREE.Path();
        h.forEach(function (p, i) {
          if (i === 0) path.moveTo(p[0], -p[1]);
          else path.lineTo(p[0], -p[1]);
        });
        path.closePath();
        sh.holes.push(path);
      });
    }
    return sh;
  }

  // Extrude 2D (x, z) polygon upward from y0 to y0 + height
  function extrudeXZ(pts, holes, y0, height, mat) {
    const sh = makeShape(pts, holes);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: height, bevelEnabled: false, curveSegments: 8 });
    geo.rotateX(-PI / 2);
    geo.translate(0, y0, 0);
    return new THREE.Mesh(geo, mat);
  }

  // Restrained stone and aggregate finishes so the plan remains legible at a distance.
  function makeFloorTexture(kind, dark) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const ctx = cv.getContext('2d');
    if (kind === 'stone') {
      ctx.fillStyle = dark ? '#766c62' : '#b3a99b';
      ctx.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const shade = (dark ? 145 : 208) + Math.round(5 * Math.sin(35 * r + 91 * c));
          ctx.fillStyle = `rgb(${shade},${shade - 7},${shade - 19})`;
          ctx.fillRect(c * 32, r * 32, 31, 31);
        }
      }
    } else if (kind === 'terrazzo') {
      ctx.fillStyle = dark ? '#8e7d6c' : '#dfd2be';
      ctx.fillRect(0, 0, 256, 256);
      const chips = ['#ab7962', '#eee3cd', '#796c63', '#c8a878'];
      ctx.globalAlpha = .45;
      for (let i = 0; i < 2200; i++) {
        ctx.fillStyle = chips[i % chips.length];
        const x = Math.sin(i * 13.13) * 43758, y = Math.sin(i * 71.7) * 21941;
        ctx.fillRect((x - Math.floor(x)) * 256, (y - Math.floor(y)) * 256, 1.6, 1.6);
      }
    } else if (kind === 'cotto') {
      ctx.fillStyle = dark ? '#7d4d3e' : '#b8765c';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = dark ? '#5b382d' : '#945b45';
      ctx.lineWidth = 2;
      for (let y = 0; y < 256; y += 32) {
        for (let x = -64; x < 256; x += 64) {
          ctx.strokeRect(x + ((y / 32) % 2) * 32, y, 64, 32);
        }
      }
    } else {
      // Staggered walnut boards.
      ctx.fillStyle = dark ? '#6e4e37' : '#9c714d';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = dark ? '#523826' : '#7b5537';
      ctx.lineWidth = 2;
      for (let y = 0; y < 256; y += 16) {
        for (let x = -32; x < 256; x += 32) {
          ctx.strokeRect(x + ((y / 16) % 2) * 16, y, 32, 16);
        }
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(0.18, 0.18);
    return tex;
  }

  // Build Tuscan-Doric marble column
  function makeColumn(x, z, y0, h, radius, matMarble, matBase) {
    const g = new THREE.Group();
    g.position.set(x, y0, z);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.8, 0.42, radius * 2.8), matBase);
    plinth.position.y = 0.21;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.86, radius, h - 0.84, 14), matMarble);
    shaft.position.y = 0.42 + (h - 0.84) * 0.5;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.32, radius * 0.9, 0.24, 14), matMarble);
    cap.position.y = h - 0.30;
    const abacus = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.75, 0.18, radius * 2.75), matBase);
    abacus.position.y = h - 0.09;
    g.add(plinth, shaft, cap, abacus);
    return g;
  }

  function grandStair(group, floor, marble, stone, carpet, steel, plaster) {
    const { block, finish } = detailing(group);
    for (const { x0, x1, z0, z1, y, steps, axis, rise } of floor.stairs) {
      const base = y + .04, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (!steps) {
        block(marble, cx, base - .1, cz, x1 - x0, .2, z1 - z0);
        continue;
      }
      const alongX = axis.endsWith('x'), sign = axis.startsWith('-') ? -1 : 1;
      const length = alongX ? x1 - x0 : z1 - z0, width = alongX ? z1 - z0 : x1 - x0;
      const run = length / steps, height = rise * steps;
      function part(mat, along, up, side, w, h, d, slope = 0) {
        const offset = sign * (along - length / 2);
        block(mat, cx + (alongX ? offset : side), base + up, cz + (alongX ? side : offset),
          w, h, d, sign * slope, alongX ? 0 : -PI / 2);
      }
      for (let i = 0; i < steps; i++) {
        const centre = (i + .5) * run, top = (i + 1) * rise;
        const depth = rise - .036 + (i ? .055 : 0);
        part(stone, centre, top - .036 - depth / 2, 0, run, depth, width);
        part(marble, centre + .012, top - .018, 0, run - .024, .036, width);
        part(stone, i * run + .012, top - .018, 0, .024, .036, width);
        // The museum's entrance photograph shows a central red runner.
        if (floor.idx === 0 && axis === '-x') {
          part(carpet, centre, top + .004, 0, run, .008, width * .62);
          part(carpet, i * run - .004, top - rise / 2, 0, .008, rise, width * .62);
        }
      }
      for (const edge of [-1, 1]) {
        const side = edge * (width / 2 - .09);
        part(steel, length / 2, height / 2 + .94, side, Math.hypot(length, height),
          .055, .055, Math.atan2(height, length));
        for (let i = 0; i <= steps; i++) {
          if (i % 3 && i !== steps) continue;
          const end = i === steps;
          const at = end ? length - .055 : i * run + .055;
          const bottom = (end ? i : i + 1) * rise, h = at * height / length + .94 - bottom;
          part(steel, at, bottom + h / 2, side, .048, h, .048);
        }
      }
      // Guard the exposed sides of the upper well, leaving the salone exit open.
      if (floor.idx === 3) {
        const top = floor.y0 + .04;
        block(steel, x0, top + .94, cz, .055, .055, width);
        for (const z of [z0, z1]) {
          block(plaster, cx, base + height / 2 - .09, z === z0 ? z - .03 : z + .03,
            length, height - .18, .06);
          block(steel, cx, top + .94, z, length, .055, .055);
          for (let i = 0; i <= 6; i++) block(steel, x0 + i * length / 6, top + .47, z, .05, .94, .05);
        }
      }
    }
    finish();
  }

  // Interpolate along the eight straight edges, not around a circle inside the slab.
  function octagon(t, radius) {
    const [cx, cz] = P.footprint.albini_center;
    const a = PI + PI / 8 - .1 + Math.floor(t) * PI / 4, b = a + PI / 4;
    const f = t - Math.floor(t);
    return [cx + radius * THREE.MathUtils.lerp(Math.cos(a), Math.cos(b), f),
      cz + radius * THREE.MathUtils.lerp(Math.sin(a), Math.sin(b), f)];
  }

  function albiniStair(group, floor, carpet, steel, handrail) {
    const radius = P.footprint.albini_radius, inner = .48, outer = radius - .1;
    const base = floor.y0 + .04, { block, finish } = detailing(group);
    // One broad sector joins the steps to the Palazzetto floor at each stop.
    if (floor.idx > 1) {
      group.add(extrudeXZ([octagon(7, inner), octagon(7, radius), octagon(8, radius),
        octagon(8, inner)], null, base - .12, .12, carpet));
    }
    for (let k = 0; k < 8; k++) {
      const [x, z] = octagon(k, radius);
      if (floor.idx > 1) {
        block(steel, x, base + .47, z, .04, .94, .04);
        if (k < 7) {
          const [u, v] = octagon(k + 1, radius);
          block(handrail, (x + u) / 2, base + .94, (z + v) / 2,
            Math.hypot(u - x, v - z), .06, .06, 0, -Math.atan2(v - z, u - x));
        }
      }
    }
    finish();
    if (floor.idx === P.floors.length - 1) return;
    // In a plan cut, show only the start of the outgoing spiral, not a flight
    // suspended in mid-air after the floor supporting its rods has been peeled.
    const upper = new THREE.Group();
    group.userData.spiral = upper;
    group.add(upper);
    const start = detailing(group), rest = detailing(upper);
    const turns = Math.round(floor.h / 3.2), steps = (8 * turns - 1) * 2;
    const rise = floor.h / steps;
    for (let k = 0; k < 8; k++) {
      const [x, z] = octagon(k, outer);
      rest.block(steel, x, base + floor.h / 2, z, .036, floor.h, .036);
    }
    for (let i = 0; i < steps; i++) {
      const a = i / 2, b = (i + 1) / 2, top = base + (i + 1) * rise;
      const { block } = i < 8 ? start : rest;
      const tread = [octagon(a, inner), octagon(a, outer), octagon(b, outer), octagon(b, inner)];
      const parent = i < 8 ? group : upper;
      parent.add(extrudeXZ(tread, null, top - .078, .06, steel));
      parent.add(extrudeXZ(tread, null, top - .018, .018, carpet));
      for (const radius of [inner, outer]) {
        const [x, z] = octagon(a, radius), [u, v] = octagon(b, radius);
        const span = Math.hypot(u - x, v - z);
        block(steel, x, top + .42, z, .028, .84, .028);
        block(handrail, (x + u) / 2, top + .84 + rise / 2, (z + v) / 2,
          Math.hypot(span, rise), .056, .056, Math.atan2(rise, span), -Math.atan2(v - z, u - x));
        if (i === 7 || i === steps - 1) block(steel, u, top + (.84 + rise) / 2, v, .028, .84 + rise, .028);
      }
    }
    start.finish();
    rest.finish();
  }

  // Batch the narrow mouldings, glazing bars and stone courses by material.
  function detailing(parent) {
    const batches = new Map(), item = new THREE.Object3D();
    function block(mat, x, y, z, w, h, d, angle = 0, yaw = 0) {
      item.position.set(x, y, z);
      item.scale.set(w, h, d);
      item.rotation.set(0, yaw, angle);
      item.updateMatrix();
      if (!batches.has(mat)) batches.set(mat, []);
      batches.get(mat).push(item.matrix.clone());
    }
    function finish() {
      const cube = new THREE.BoxGeometry();
      for (const [material, matrices] of batches) {
        const group = new THREE.InstancedMesh(cube, material, matrices.length);
        matrices.forEach((matrix, i) => group.setMatrixAt(i, matrix));
        parent.add(group);
      }
    }
    return { block, finish };
  }

  function courtyard() {
    const court = new THREE.Group(), { block, finish } = detailing(court);
    // The detailed gallery replaces this part of the courtyard shell indoors.
    const cover = new THREE.Group(), facade = detailing(cover);
    court.add(cover);
    court.userData.loggiaCover = cover;
    const plaster = new THREE.MeshLambertMaterial({ color: new THREE.Color(0xdcc3a9).convertSRGBToLinear() });
    const frame = new THREE.MeshLambertMaterial({ color: new THREE.Color(0xeadbc7).convertSRGBToLinear() });
    const glass = new THREE.MeshLambertMaterial({ color: new THREE.Color(0x54636a).convertSRGBToLinear() });
    const trim = new THREE.MeshLambertMaterial({ color: new THREE.Color(0x7e483b).convertSRGBToLinear() });
    for (const sign of [-1, 1]) {
      const x = 1.5 + sign * 4.42, z = 24.8 + sign * 4.06;
      const top = sign < 0 ? 27.05 : 22.8;
      const base = P.floors[1].y0;
      block(plaster, x, (27.05 + base) / 2, 24.8, .24, 27.05 - base, 8.48);
      const lower = sign > 0 ? P.floors[3].y0 : top;
      block(plaster, 1.5, (lower + base) / 2, z, 9.1, lower - base, .2);
      if (sign > 0) {
        const upper = P.floors[4].y0;
        facade.block(plaster, 1.5, (lower + upper) / 2, z, 9.1, upper - lower, .2);
        block(plaster, 1.5, (upper + top) / 2, z, 9.1, top - upper, .2);
      }
      for (const y of [5.32, 14.9, 21.8, 26.92]) {
        block(trim, x, y, 24.8, .44, .26, 8.5);
        if (y < top) block(trim, 1.5, y, z, 9.1, .26, .44);
      }
      for (let i = -1; i <= 1; i++) {
        const centre = 1.5 + i * 2.91;
        for (const [y, h] of [[8.2, 3.45], [13.1, 1.28], [17.96, 3.66], [24, 1.65]]) {
          const sx = x - sign * .15;
          block(frame, sx, y, 24.8 + i * 2.65, .12, h + .26, 1.64);
          block(glass, sx - sign * .065, y, 24.8 + i * 2.65, .055, h, 1.4);
          block(frame, sx - sign * .1, y, 24.8 + i * 2.65, .06, h, .05);
          for (let j = 1; j < Math.ceil(h / .8); j++) {
            block(frame, sx - sign * .1, y - h / 2 + j * h / Math.ceil(h / .8), 24.8 + i * 2.65, .06, .05, 1.4);
          }
          if (y > top) continue;
          const sz = z - sign * .14;
          const panel = sign > 0 && y > lower ? facade.block : block;
          if (h < 2) {
            block(glass, centre, y, sz, 1.3, h, .13);
            block(frame, centre, y, sz - sign * .08, .07, h, .06);
          } else {
            const spring = y + 1.24;
            panel(glass, centre, y - .28, sz, 2.4, 3.05, .08);
            for (let k = 0; k < 18; k++) {
              const angle = (k + .5) * PI / 18, dx = Math.cos(angle) * 1.21, dy = Math.sin(angle) * 1.21;
              panel(glass, centre + dx, spring + dy / 2, sz, dy * .186, dy + .05, .08);
              panel(frame, centre + dx, spring + dy, sz - sign * .05, .24, .18, .23, angle - PI / 2);
            }
            panel(frame, centre, y - 1.86, sz, 2.68, .16, .36);
            panel(frame, centre, spring, sz - sign * .06, 2.4, .065, .08);
            for (const dx of [-.6, 0, .6]) panel(frame, centre + dx, y - .28, sz - sign * .06, .05, 3.05, .08);
          }
        }
      }
    }
    facade.finish();
    finish();
    return court;
  }

  // Build Palazzo Rosso's Baroque Via Garibaldi 18 Exterior Shell + Slate Roof + Mirador
  function buildExteriorShell(dark, survey) {
    const ext = new THREE.Group();
    ext.name = 'palazzo-rosso-exterior';

    ext.add(survey);
    const matRed = new THREE.MeshLambertMaterial({ color: new THREE.Color(dark ? 0x8a342b : 0xa53c31).convertSRGBToLinear() });
    const matRedDeep = new THREE.MeshLambertMaterial({ color: new THREE.Color(dark ? 0x732a22 : 0x8e3228).convertSRGBToLinear() });
    const matMarble = new THREE.MeshLambertMaterial({ color: dark ? 0xd2cbc0 : 0xf0eae0 });
    const matStone = new THREE.MeshLambertMaterial({ color: dark ? 0xa9a296 : 0xd8d0c2 });
    const matGlass = new THREE.MeshLambertMaterial({ color: new THREE.Color(dark ? 0x1e2c3a : 0x3b4f63).convertSRGBToLinear() });
    const matIron = new THREE.MeshLambertMaterial({ color: new THREE.Color(0x242628).convertSRGBToLinear() });
    const { block, finish } = detailing(ext);
    const xW = -11.87, xE = 14.6, W = xE - xW, xMid = 0.5 * (xW + xE);
    const zN = 0.0, H = 27.05;

    const portalX = 1.6;
    const pHalf = 1.46, pH = 4.4;

    // Ground story rusticated red facade piers flanking open carriage portal
    const gEastW = xE - (portalX + pHalf);
    const gWestW = (portalX - pHalf) - xW;
    const fGroundE = new THREE.Mesh(new THREE.BoxGeometry(gEastW, 5.4, 0.55), matRedDeep);
    fGroundE.position.set(portalX + pHalf + gEastW * 0.5, 2.7, zN + 0.15);
    const fGroundW = new THREE.Mesh(new THREE.BoxGeometry(gWestW, 5.4, 0.55), matRedDeep);
    fGroundW.position.set(xW + gWestW * 0.5, 2.7, zN + 0.15);
    const fPortalTop = new THREE.Mesh(new THREE.BoxGeometry(pHalf * 2, 1.0, 0.55), matRedDeep);
    fPortalTop.position.set(portalX, 4.9, zN + 0.15);
    ext.add(fGroundE, fGroundW, fPortalTop);

    // Monumental white Carrara marble portal surround + Brignole-Sale keystone crest
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.55, pH, 0.78), matMarble);
    jambL.position.set(portalX - pHalf - 0.15, pH * 0.5, zN + 0.08);
    const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.55, pH, 0.78), matMarble);
    jambR.position.set(portalX + pHalf + 0.15, pH * 0.5, zN + 0.08);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(pHalf * 2 + 1.4, 0.65, 0.92), matMarble);
    lintel.position.set(portalX, pH + 0.32, zN + 0.05);
    const crest = new THREE.Mesh(new THREE.SphereGeometry(.54, 10, 8), matStone);
    crest.scale.set(.88, 1.13, .55);
    crest.position.set(portalX, pH + .85, zN - .55);
    ext.add(jambL, jambR, lintel, crest);

    // Upper facade stories (1° Nobile, Ammezzato, 2° Nobile, Appartamenti)
    const upperFace = new THREE.Mesh(new THREE.BoxGeometry(W, H - 5.4, 0.45), matRed);
    upperFace.position.set(xMid, 5.4 + (H - 5.4) * 0.5, zN + 0.22);
    ext.add(upperFace);

    // Central 3-bay avant-corps slight projection
    const avant = new THREE.Mesh(new THREE.BoxGeometry(11.6, H - 5.4, 0.22), matRed);
    avant.position.set(portalX, 5.4 + (H - 5.4) * 0.5, zN - 0.04);
    ext.add(avant);

    // Horizontal marble stringcourses & bold dentil eaves cornice
    [5.4, 15.0, H].forEach(function (y, i) {
      const proj = i === 2 ? 1.15 : .55;
      const thick = i === 2 ? .68 : .34;
      const band = new THREE.Mesh(new THREE.BoxGeometry(W + proj * 0.6, thick, proj), matMarble);
      band.position.set(xMid, y, zN - proj * 0.35);
      ext.add(band);
      block(matStone, xMid, y - thick / 2 - .12, -.2, W, .13, .54);
    });
    for (let k = 0; k < 39; k++) block(matStone, xW + .39 + k * .675, H - .61, -.29, .26, .39, .54);
    for (const x of [xW + .46, -3.78, 7.08, xE - .46]) {
      for (let k = 0; k < 36; k++) block(matRedDeep, x, .4 + k * .73, k % 2 ? -.13 : -.15, k % 2 ? .66 : .88, .68, .22);
    }

    // 7-bay Baroque windows across Via Garibaldi facade (with alternating pediments & balconies!)
    const bayXs = [-9.25, -5.6, -1.7, 1.6, 4.95, 8.45, 12.25];
    const stories = [
      { y: .85, h: 3.55 },
      { y: 6.4, h: 4.05, balc: true },
      { y: 12.45, h: 1.4 },
      { y: 16.0, h: 4.65, ped: true, balc: true },
      { y: 23.65, h: 1.45 },
    ];
    stories.forEach(function (st) {
      bayXs.forEach(function (bx, bi) {
        if (st.y < 5 && bi === 3) return;
        const isCenter = bi >= 2 && bi <= 4;
        const wz = isCenter ? zN - 0.14 : zN - 0.02;
        const ww = st.h > 3 ? 1.55 : 1.35;
        // Marble frame + glass recess
        const frame = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.42, st.h + 0.42, 0.22), matMarble);
        frame.position.set(bx, st.y + st.h * 0.5, wz);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(ww, st.h, 0.25), matGlass);
        glass.position.set(bx, st.y + st.h * 0.5, wz - 0.02);
        ext.add(frame, glass);
        const windowY = st.y + st.h / 2;
        block(matStone, bx, windowY, wz - .175, .064, st.h, .07);
        const rows = Math.ceil(st.h / .81);
        for (let j = 1; j < rows; j++) block(matStone, bx, st.y + j * st.h / rows, wz - .175, ww, .05, .07);
        if (st.y < 5) {
          for (let j = -4; j <= 4; j++) block(matIron, bx + j * .17, windowY, wz - .24, .043, st.h, .06);
        }
        if (st.balc) {
          block(matMarble, bx, st.y + st.h + .28, wz - .16, ww + .72, .22, .44);
          block(matStone, bx, st.y + st.h + .39, wz - .31, .34, .5, .28);
          block(matStone, bx, st.y - .24, wz - .16, ww + .62, .18, .36);
        }
        if (st.ped) {
          const y = st.y + st.h + .51;
          if (bi % 2) {
            for (const sign of [-1, 1]) block(matMarble, bx + sign * .58, y + .35, wz - .19, 1.4, .18, .41, -sign * .54);
          } else {
            for (let k = -5; k <= 5; k++) {
              const a = k * .19;
              block(matMarble, bx + 1.37 * Math.sin(a), y + 1.37 * Math.cos(a) - .7, wz - .19, .28, .19, .39, -a);
            }
          }
        }
        if (st.balc && bi === 3) {
          block(matStone, bx, st.y - .24, -.59, 9.15, .25, 1.14);
          block(matMarble, bx, st.y + .78, -1.08, 9.15, .14, .16);
          for (let k = -16; k <= 16; k++) block(matStone, bx + k * .28, st.y + .31, -1.08, .105, .92, .105);
        }
      });
    });
    finish();

    // The small opening on the ridge is the lift, not the courtyard.
    const mirY = P.meta.mirador_y;
    const { x, z, w, d } = P.rooms.find(room => room.id === 'mirador');
    const lift = new THREE.Mesh(new THREE.BoxGeometry(w, mirY - H, d), matStone);
    lift.position.set(x, (H + mirY) / 2, z);
    ext.add(lift);
    const mirDeck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, d), matStone);
    mirDeck.position.set(x, mirY, z);
    ext.add(mirDeck);
    // Low panoramic parapet + delicate iron railing around all 4 sides of the Mirador
    [
      [x, z - d / 2, w, .1], [x, z + d / 2, w, .1],
      [x - w / 2, z, .1, d], [x + w / 2, z, .1, d],
    ].forEach(function (r) {
      const pWall = new THREE.Mesh(new THREE.BoxGeometry(r[2], 0.52, r[3]), matMarble);
      pWall.position.set(r[0], mirY + 0.38, r[1]);
      // An open railing: a top bar on slender posts, so the view stays visible through it.
      const pRail = new THREE.Mesh(new THREE.BoxGeometry(r[2], .04, r[3]), matIron);
      pRail.position.set(r[0], mirY + 1.18, r[1]);
      ext.add(pWall, pRail);
      const span = Math.max(r[2], r[3]), along = r[2] > r[3];
      for (let k = 0; k <= Math.round(span / 1.1); k++) {
        const o = -span / 2 + k * span / Math.round(span / 1.1);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.54, 0.04), matIron);
        post.position.set(r[0] + (along ? o : 0), mirY + 0.91, r[1] + (along ? 0 : o));
        ext.add(post);
      }
    });
    return ext;
  }

  function build(dark, survey) {
    const root = new THREE.Group();
    root.name = 'palazzo-rosso-root';

    const matWall = new THREE.MeshLambertMaterial({ color: new THREE.Color(dark ? 0xcfc4b4 : 0xede6d9).convertSRGBToLinear() });
    const matCap = new THREE.MeshLambertMaterial({ color: new THREE.Color(dark ? 0x393639 : 0x685b53).convertSRGBToLinear() });
    const matMarble = new THREE.MeshLambertMaterial({ color: dark ? 0xd9d3c8 : 0xf4efe6 });
    const matBase = new THREE.MeshLambertMaterial({ color: dark ? 0x9b958b : 0xd0c9bc });
    const glazing = new THREE.MeshBasicMaterial({ color: matBase.color.clone().lerp(matMarble.color, .65) });
    const matRedCarpet = new THREE.MeshLambertMaterial({ color: new THREE.Color(0xa71e21).convertSRGBToLinear() });
    const matTread = new THREE.MeshLambertMaterial({ color: matMarble.color.clone().multiplyScalar(.8) });
    const matRiser = new THREE.MeshLambertMaterial({ color: matBase.color.clone().multiplyScalar(.52) });
    const matSteel = new THREE.MeshLambertMaterial({ color: dark ? 0x8e959e : 0x363b42 });
    const matHandrail = new THREE.MeshLambertMaterial({ color: dark ? 0x765140 : 0x513124 });

    const floorTextures = [
      makeFloorTexture('stone', dark),
      makeFloorTexture('terrazzo', dark),
      makeFloorTexture('cotto', dark),
      makeFloorTexture('terrazzo', dark),
      makeFloorTexture('parquet', dark),
    ];

    const floorGroups = [];
    const albiniHole = Array.from({ length: 8 }, (_, i) => octagon(i, P.footprint.albini_radius));
    function mainHoles(level) {
      if (!level) return [];
      const holes = [P.footprint.courtyard_hole];
      const opening = P.floors[level]?.opening;
      if (opening?.length) holes.push(opening);
      return holes;
    }

    P.floors.forEach(function (fl, fi) {
      const grp = new THREE.Group();
      grp.name = 'floor-' + fl.id;

      // Each ceiling shares the openings of the slab immediately above it.
      const slabMat = new THREE.MeshLambertMaterial({ map: floorTextures[fi] });
      const mainSlab = extrudeXZ(P.footprint.main, mainHoles(fi), fl.y0 - 0.14, 0.18, slabMat);
      grp.add(mainSlab);

      const palFoot = fi === 0 ? P.footprint.palazzetto_f0 : P.footprint.palazzetto_upper;
      const palHoles = fi >= 2 ? [albiniHole] : [];
      const palSlab = extrudeXZ(palFoot, palHoles, fl.y0 - 0.14, 0.18, slabMat);
      grp.add(palSlab);

      // The plan cuts through windows. Reconnect the piers below the sills and
      // above the lintels, leaving the street portal and passage over the lane open.
      const masonry = new THREE.Group();
      grp.add(masonry);
      const bands = new THREE.Group();
      masonry.add(bands);
      grp.userData.bands = bands;
      const wallH = fl.h - .22;
      const interior = new THREE.Group();
      grp.add(interior);
      grp.userData.interior = interior;
      interior.add(extrudeXZ(P.footprint.main, mainHoles(fi + 1), fl.y0 + wallH, .1, matWall));
      interior.add(extrudeXZ(palFoot, fi >= 1 && fi < 4 ? [albiniHole] : [], fl.y0 + wallH, .1, matWall));
      function band(a, b, y, h, mat, parent = bands, depth = .28) {
        const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(length, h, depth), mat);
        strip.rotation.y = -Math.atan2(dz, dx);
        strip.position.set((a[0] + b[0]) / 2, fl.y0 + y + h / 2, (a[1] + b[1]) / 2);
        parent.add(strip);
      }
      for (const outline of [P.footprint.main, palFoot]) {
        outline.forEach((a, i) => {
          if (fi && ((outline === palFoot && i === 3) || (outline === P.footprint.main && i === 2))) return;
          const b = outline[(i + 1) % outline.length];
          if (!fi && i === 0 && outline === P.footprint.main) {
            band(a, [3.06, 0], 0, .76, matWall);
            band([.14, 0], b, 0, .76, matWall);
            band(a, [3.06, 0], .76, wallH - 1.31, glazing, interior, .04);
            band([.14, 0], b, .76, wallH - 1.31, glazing, interior, .04);
          } else if (fi === 3 && outline === P.footprint.main && i === 3) {
            // Only the two flanking rooms have opaque glazing on the sea front.
            const at = x => [x, a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0])];
            band(a, at(-2.8), 0, .76, matWall);
            band(at(5.68), b, 0, .76, matWall);
            band(a, at(-2.8), .76, wallH - 1.31, glazing, interior, .04);
            band(at(5.68), b, .76, wallH - 1.31, glazing, interior, .04);
          } else {
            band(a, b, 0, .76, matWall);
            band(a, b, .76, wallH - 1.31, glazing, interior, .04);
          }
          band(a, b, wallH - .55, .55, matWall);
          band(a, b, wallH, .078, matCap);
        });
      }
      const mouldings = detailing(interior);
      function trim(a, b, y, h, depth, mat) {
        const dx = b[0] - a[0], dz = b[1] - a[1];
        mouldings.block(mat, (a[0] + b[0]) / 2, fl.y0 + y, (a[1] + b[1]) / 2,
          Math.hypot(dx, dz), h, depth, 0, -Math.atan2(dz, dx));
      }
      fl.walls.forEach(function (wp) {
        if (!wp.o || wp.o.length < 3) return;
        const height = wp.height ?? wallH;
        masonry.add(extrudeXZ(wp.o, wp.h || null, fl.y0, height, matWall));
        masonry.add(extrudeXZ(wp.o, wp.h || null, fl.y0 + height, 0.08, matCap));
        if (wp.height) return;
        wp.o.forEach((a, i) => {
          const b = wp.o[(i + 1) % wp.o.length];
          if (Math.hypot(a[0] - b[0], a[1] - b[1]) < .5) return;
          trim(a, b, .14, .2, .08, matBase);
          trim(a, b, wallH - .32, .09, .14, matBase);
          trim(a, b, wallH - .17, .22, .24, matMarble);
        });
      });
      mouldings.finish();

      // 3. Exact columns for each floor
      if (fi === 0) {
        // 12 Tuscan-Doric courtyard columns + 2 atrium columns + stone entablature ring
        P.columns.courtyard_f0.forEach(function (c) {
          grp.add(makeColumn(c[0], c[1], fl.y0, fl.h - 0.2, 0.34, matMarble, matBase));
        });
        P.columns.atrium_f0.forEach(function (c) {
          grp.add(makeColumn(c[0], c[1], fl.y0, fl.h - 0.2, 0.36, matMarble, matBase));
        });
        // Courtyard stone architrave framing the 12 columns
        const entab = extrudeXZ(
          [[6.5, 20.2], [-3.5, 20.2], [-3.5, 29.4], [6.5, 29.4]],
          [[[5.7, 21], [-2.7, 21], [-2.7, 28.6], [5.7, 28.6]]],
          fl.y0 + fl.h - 0.55, 0.42, matBase
        );
        grp.add(entab);
      } else if (fi === 1 || fi === 3) {
        // Twin marble loggia columns framing courtyard & Loggia delle Rovine
        P.columns.loggia_f1_f3.forEach(function (c) {
          grp.add(makeColumn(c[0], c[1], fl.y0, fl.h - 0.25, 0.28, matMarble, matBase));
        });
      }

      grandStair(grp, fl, matTread, matRiser, matRedCarpet, matSteel, matWall);
      if (fi >= 1) albiniStair(grp, fl, matRedCarpet, matSteel, matHandrail);

      root.add(grp);
      floorGroups.push(grp);
    });

    // 6. Full Baroque Red Exterior Shell + Slate Roof + Mirador
    const exterior = buildExteriorShell(dark, survey);
    root.add(exterior);
    const court = courtyard();
    root.add(court);

    // 7. Interactive Room Highlight Pins (clickable in Cutaway & Interior views!)
    const pinGroup = new THREE.Group();
    pinGroup.name = 'room-pins';
    const pinMeshes = [];
    const pinMatHero = new THREE.MeshBasicMaterial({ color: 0xc24c38 });
    const pinMatSub = new THREE.MeshBasicMaterial({ color: 0x3d6b99 });
    P.rooms.forEach(function (rm) {
      const fy = rm.floor < P.floors.length ? P.floors[rm.floor].y0 + 1.4 : P.meta.mirador_y + 1.2;
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(rm.hero ? 0.55 : 0.4, 12, 10),
        rm.hero ? pinMatHero : pinMatSub
      );
      sphere.position.set(rm.x, fy, rm.z);
      sphere.userData = { room: rm };
      pinGroup.add(sphere);
      pinMeshes.push(sphere);
    });
    root.add(pinGroup);

    let currentPeel = 5;
    let pinsEnabled = true;
    function syncPins() {
      pinMeshes.forEach(function (m) {
        const f = m.userData.room.floor;
        m.visible = pinsEnabled && ((currentPeel < 5 && f === currentPeel) || (currentPeel === 5 && f === 5));
      });
    }
    function setPeel(level, inside) {
      currentPeel = Math.max(0, Math.min(5, level));
      for (let i = 0; i < floorGroups.length; i++) {
        const floor = floorGroups[i];
        // Keep the storey seen through the stair openings, not the entire stack, while walking.
        floor.visible = currentPeel === 5 ? i === 0 : i <= currentPeel && (!inside || i >= currentPeel - 1);
        floor.userData.interior.visible = (inside && i === currentPeel) || currentPeel === 5;
        floor.userData.bands.visible = currentPeel < 5;
        if (floor.userData.spiral) floor.userData.spiral.visible = inside || i < currentPeel;
      }
      court.visible = inside || currentPeel === 5;
      court.userData.loggiaCover.visible = !(inside && currentPeel === 3);
      exterior.visible = currentPeel === 5;
      syncPins();
    }
    function setPinsVisible(on) {
      pinsEnabled = !!on;
      syncPins();
    }

    setPeel(5);

    return {
      group: root,
      floorGroups: floorGroups,
      exterior: exterior,
      pinMeshes: pinMeshes,
      setPeel: setPeel,
      setPinsVisible: setPinsVisible,
      getPeel: function () { return currentPeel; },
    };
  }

  return { build, octagon };
})();
