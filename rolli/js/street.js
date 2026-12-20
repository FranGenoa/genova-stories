/* Genoa Centro Storico & Via Garibaldi builder — adapted from bigo/js/port.js
   using Comune di Genova CTC 2018 UN_VOL, 1m LiDAR DTM, Terrarium DEM, and
   Palazzi dei Rolli GeoJSON (CC BY 4.0). */
window.RolliStreet = (function () {
  const S = window.STREET;
  const PI = Math.PI;

  function decodeI16(b64) {
    const bin = atob(b64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Int16Array(u8.buffer);
  }

  function hash2(x, z) {
    let h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
    return h - Math.floor(h);
  }

  const grids = [S.local, S.near, S.far].map(g => ({ ...g, y: decodeI16(g.y) }));
  function contains(g, x, z) {
    return x >= g.x0 && x <= g.x1 && z >= g.z0 && z <= g.z1;
  }
  function streetGroundY(x, z) {
    return sampleGrid(contains(grids[0], x, z) ? grids[0] : grids[1], x, z);
  }
  function sampleGrid(g, x, z) {
    const u = Math.max(0, Math.min(1, (x - g.x0) / (g.x1 - g.x0))) * (g.nx - 1);
    const v = Math.max(0, Math.min(1, (z - g.z0) / (g.z1 - g.z0))) * (g.nz - 1);
    const ix = Math.min(g.nx - 2, Math.floor(u));
    const iz = Math.min(g.nz - 2, Math.floor(v));
    const fx = u - ix, fz = v - iz;
    const i00 = iz * g.nx + ix;
    const y00 = g.y[i00] * 0.1, y10 = g.y[i00 + 1] * 0.1;
    const y01 = g.y[i00 + g.nx] * 0.1, y11 = g.y[i00 + g.nx + 1] * 0.1;
    return (y00 * (1 - fx) + y10 * fx) * (1 - fz) + (y01 * (1 - fx) + y11 * fx) * fz;
  }

  // Exact street centerline elevation along Via Garibaldi (-95 <= x <= 225)
  function viaGaribaldiY(x) {
    const pts = S.street;
    if (!pts || !pts.length) return 0;
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (x >= a[0] && x <= b[0]) {
        const t = (x - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * t;
      }
    }
    return 0;
  }

  // Each wall has its own bay and storey coordinates. Roofs and soffits have negative U.
  function makeFacadeMaterial(dark) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uShutter = { value: new THREE.Color(dark ? 0x263d35 : 0x385a4d).convertSRGBToLinear() };
      sh.uniforms.uGlass = { value: new THREE.Color(dark ? 0x243447 : 0x384551).convertSRGBToLinear() };
      sh.uniforms.uTrim = { value: new THREE.Color(dark ? 0x94887d : 0xe8dcc6).convertSRGBToLinear() };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vBay;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBay = uv;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>',
          '#include <common>\nuniform vec3 uShutter;\nuniform vec3 uGlass;\nuniform vec3 uTrim;\nvarying vec2 vBay;')
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'if (vBay.x >= 0.0) {',
          '  vec3 wall = diffuseColor.rgb;',
          '  float x = abs(fract(vBay.x) - .5), y = fract(vBay.y);',
          '  float bay = floor(vBay.x) + 13.0 * floor(vBay.y);',
          '  float variation = fract(sin(bay * 41.7 + wall.g * 9.0) * 143.1);',
          '  float light = .74 + .26 * smoothstep(.19, .73, y);',
          '  if (vBay.y < .08 || (x < .204 && y > .18 && y < .774)) diffuseColor.rgb = uTrim;',
          '  if (x < .168 && y > .21 && y < .735) {',
          '    diffuseColor.rgb = uGlass * light * (.76 + variation);',
          '    if (x < .007 || abs(y - .4) < .008) diffuseColor.rgb = uTrim * .55;',
          '    if (variation < .27) diffuseColor.rgb = uShutter * (.76 + .24 * step(.28, fract(y * 30.0)));',
          '  } else if (variation >= .27 && variation < .86 && x > .208 && x < .351 && y > .21 && y < .735) {',
          '    diffuseColor.rgb = uShutter * (.82 + .18 * step(.25, fract(y * 32.0)));',
          '  }',
          '  diffuseColor.rgb = mix(diffuseColor.rgb, wall * .82, smoothstep(60.0, 320.0, 1.0 / gl_FragCoord.w));',
          '  diffuseColor.rgb *= .65 + .35 * smoothstep(.04, .18, vBay.y);',
          '} else if (vBay.x < -2.0) {',
          '  float row = vBay.y * 3.8;',
          '  vec2 tile = vec2(vBay.x * 2.25 + mod(floor(row), 2.0) * .5, row);',
          '  float tone = fract(sin(dot(floor(tile), vec2(13.7, 73.3))) * 231.5);',
          '  float seam = min(smoothstep(.0, .06, fract(row)), smoothstep(.0, .04, fract(tile.x)));',
          '  diffuseColor.rgb *= mix(.72 + .2 * seam + .14 * tone, 1.0, smoothstep(30.0, 95.0, 1.0 / gl_FragCoord.w));',
          '}',
        ].join('\n'));
    };
    return mat;
  }

  function buildTerrain(grid, level, colorHex) {
    const { x0, x1, z0, z1, nx, nz, y: ys } = grid;
    const inner = grids[level - 1], outer = grids[level + 1];
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx - 1, nz - 1);
    geo.rotateX(-PI / 2);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color(colorHex);
    const cHigh = new THREE.Color(colorHex).offsetHSL(0.04, 0.06, -0.05);
    const cHill = new THREE.Color(0x6d7d5e);
    const tmp = new THREE.Color();
    const cx = 0.5 * (x0 + x1), cz = 0.5 * (z0 + z1);
    const indices = [];
    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const idx = iz * nx + ix;
        const wx = pos.getX(idx) + cx, wz = pos.getZ(idx) + cz;
        // Remove whole coarse cells under the finer grid and stitch its rim to their edges.
        if (ix < nx - 1 && iz < nz - 1 &&
            !(inner && contains(inner, wx, wz) && wx < inner.x1 && wz < inner.z1)) {
          indices.push(idx, idx + nx, idx + 1, idx + nx, idx + nx + 1, idx + 1);
        }
        const rim = !ix || !iz || ix === nx - 1 || iz === nz - 1;
        let y = (outer && rim ? sampleGrid(outer, wx, wz) : ys[idx] * .1) - .35;
        if (!inner) {
          if (wx >= -96 && wx <= 220 && wz >= -10 && wz <= 6) {
            y = Math.min(y, viaGaribaldiY(wx) - 0.45);
          }
          if (wx >= -34 && wx <= 18 && wz >= -2 && wz <= 38) {
            y = Math.min(y, -0.55);
          }
        }
        pos.setY(idx, y);
        const t = Math.max(0, Math.min(1, (y + 15) / 95));
        tmp.copy(cLow).lerp(cHigh, t);
        if (y > 28) tmp.lerp(cHill, Math.min(0.62, (y - 28) / 85));
        if (!inner && ((wx > -17 && wx < 16 && wz < -13 && wz > -42) ||
            (wx > 55 && wx < 88 && wz < -13 && wz > -69))) {
          const path = Math.abs(wx + 9.5) < 1.5 || Math.abs(wx - 69) < 1.5 ||
            Math.abs(wz + 26) < 1.5 || Math.abs(wz + 46) < 2 || Math.abs(wz + 58) < 1.5;
          if (!path) tmp.lerp(cHill, .77);
        }
        tmp.convertSRGBToLinear();
        cols[idx * 3] = tmp.r;
        cols[idx * 3 + 1] = tmp.g;
        cols[idx * 3 + 2] = tmp.b;
      }
    }
    geo.setIndex(indices);
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.translate(cx, 0, cz);
    geo.computeVertexNormals();
    const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    terrain.receiveShadow = true;
    return terrain;
  }

  function gardenTrees(dark) {
    const trees = new THREE.Group();
    const bark = new THREE.MeshLambertMaterial({ color: new THREE.Color(0x67533e).convertSRGBToLinear() });
    const foliage = new THREE.MeshLambertMaterial();
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.18, .35, 1, 7), bark, S.trees.length);
    const canopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), foliage, S.trees.length * 5);
    const o = new THREE.Object3D();
    S.trees.forEach(([x, z, r, h], i) => {
      const ground = streetGroundY(x, z) - .35;
      o.position.set(x, ground + .32 * h, z);
      o.scale.set(1, h * .7, 1);
      o.updateMatrix();
      trunk.setMatrixAt(i, o.matrix);
      const depth = Math.min(h * .7, r * 2.6);
      for (let j = 0; j < 5; j++) {
        const a = j * PI / 2 + i, offset = j ? r * .43 : 0;
        o.position.set(x + offset * Math.cos(a), ground + h - depth * (j ? .62 : .5), z + offset * Math.sin(a));
        o.scale.set(r * .64, depth * (j ? .37 : .5), r * .64);
        o.updateMatrix();
        canopy.setMatrixAt(i * 5 + j, o.matrix);
        canopy.setColorAt(i * 5 + j, new THREE.Color(0x617246).convertSRGBToLinear()
          .multiplyScalar((dark ? .36 : .68) + hash2(i, j) * .48));
      }
    });
    trees.add(trunk, canopy);
    return trees;
  }

  // CTC 2018 UN_VOL frontage breaks [x, uphill z, harbour z], in metres.
  // Bridge side lanes, but follow the two returns into the Torrette forecourt.
  const sections = [
    [-46, -7.05, 0], [-17.65, -7.45, -.05], [-11.85, -7.35, 0],
    [3.5, -7.1, 0], [14.6, -6.92, 0], [17, -6.9, .2],
    [23.3, -6.88, .35], [23.3, -6.88, 3.5], [47.85, -6.72, 3.55], [47.85, -6.72, .8],
    [56.3, -6.65, .85], [80.55, -6.54, .7], [84.3, -6.52, 1.3],
    [113.6, -6.3, 1.8], [118.5, -6.25, 1.6], [147.3, -6.05, 1.85],
    [151.5, -6.05, 2.35], [179.5, -5.85, 2.65], [184, -5.8, 1.95], [212, -5.6, 2.4]
  ];
  const outline = sections.map(([x, north]) => [x, north])
    .concat(sections.map(([x, , south]) => [x, south]).reverse());

  function buildViaGaribaldi(dark) {
    const geo = new THREE.BufferGeometry();
    const pos = [], norm = [], uv = [], idx = [];
    // Split at each terrain sample. Keep the same stone size through the wider forecourt.
    const spans = [[-92, -8, .7], ...sections, [215, -5.6, 2.4]];
    function course(x, north, south, join = true) {
      const y = viaGaribaldiY(x) + .08;
      const a = pos.length / 3;
      if (join) idx.push(a - 2, a - 1, a, a - 1, a + 1, a);
      for (const z of [north - .2, south + .2]) {
        pos.push(x, y, z);
        norm.push(0, 1, 0);
        uv.push(x / 5.6, z / 5.6);
      }
    }
    course(...spans[0], false);
    for (let i = 1; i < spans.length; i++) {
      const [x0, n0, s0] = spans[i - 1], [x1, n1, s1] = spans[i];
      for (const [x] of S.street) {
        if (x <= x0 || x >= x1) continue;
        const t = (x - x0) / (x1 - x0);
        course(x, n0 + (n1 - n0) * t, s0 + (s1 - s0) * t);
      }
      course(x1, n1, s1, x1 !== x0);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);

    // Procedural Genoese porphyry/basoli paving canvas texture
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = dark ? '#3b3d42' : '#807e7b';
    ctx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 16; r++) {
      for (let c = 0; c < 8; c++) {
        const j = ((r * 13 + c * 7) % 11) - 5;
        const v = (dark ? 76 : 158) + j * 1.5;
        ctx.fillStyle = `rgb(${v},${v - 2},${v - 5})`;
        const ox = (r % 2) * 16;
        ctx.fillRect(c * 32 + ox, r * 16, 31, 15);
        if (ox && c === 7) ctx.fillRect(0, r * 16, 15, 15);
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    const road = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex }));
    road.name = 'via-garibaldi-paving';
    road.receiveShadow = true;
    return road;
  }

  // As in Bigo, the 20 m glass sphere rises 15.2 m above the quay.
  function biosfera(x, z, dark) {
    const group = new THREE.Group();
    group.name = 'biosfera';
    group.position.set(x, S.meta.sea_y + 1.8, z);
    const glass = new THREE.MeshPhongMaterial({
      color: new THREE.Color(dark ? 0x43768a : 0x639aad).convertSRGBToLinear(),
      specular: 0xffffff, shininess: 36, transparent: true, opacity: .88
    });
    const globe = new THREE.Mesh(new THREE.SphereGeometry(10, 36, 24), glass);
    globe.position.y = globe.geometry.parameters.radius;
    // Trace the ribs on the glass vertices so their chords never cut inside the sphere.
    const grid = new THREE.BufferGeometry(), lines = [];
    grid.setAttribute('position', globe.geometry.attributes.position);
    for (let row = 0; row < 24; row++) {
      for (let col = 0; col < 36; col++) {
        const i = row * 37 + col;
        if (col % 3 === 0) lines.push(i, i + 37);
        if (row && row % 4 === 0) lines.push(i, i + 1);
      }
    }
    grid.setIndex(lines);
    const ribs = new THREE.LineSegments(grid,
      new THREE.LineBasicMaterial({ color: 0xd8dfe6, transparent: true, opacity: .42 }));
    ribs.scale.setScalar(1.003);
    ribs.renderOrder = 1;
    globe.add(ribs);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.6, 1.8, 36),
      new THREE.MeshLambertMaterial({ color: 0x485058 }));
    base.position.y = -.9;
    group.add(globe, base);
    return group;
  }

  // Hang the cloth from the lower part of the window, as in Fügassa.
  function loggiaBanner(a, b, storey) {
    const mount = new THREE.Group();
    mount.name = 'striscione';
    const dx = b[0] - a[0], dz = b[1] - a[1];
    mount.rotation.y = PI - Math.atan2(dz, dx);
    mount.position.set(a[0] + .75 * dx, a[2] - .62 * storey, a[1] + .75 * dz);
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 512;
    paintGenoaFlag(canvas.getContext('2d'), canvas.width, canvas.height);
    const map = new THREE.CanvasTexture(canvas);
    map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 4;
    const cloth = new THREE.PlaneGeometry(2.52, 1.68, 48, 14);
    const pos = cloth.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), drop = .84 - pos.getY(i);
      const sag = .09 * (1 - (x / 1.26) ** 2);
      pos.setXYZ(i, x, -drop - sag, .13 + drop * (.06 + .045 * Math.sin(10 * x + .6 * drop)));
    }
    cloth.computeVertexNormals();
    const rod = new THREE.Mesh(new THREE.BoxGeometry(2.68, .05, .16),
      new THREE.MeshLambertMaterial({ color: 0x393937 }));
    rod.position.z = .08;
    mount.add(rod, new THREE.Mesh(cloth, new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide })));
    return mount;
  }

  // Build distant Genoa landmarks visible from Palazzo Rosso's Mirador rooftop (exact baked coords)
  function buildLandmarks(dark) {
    const grp = new THREE.Group();
    grp.name = 'genoa-landmarks';
    const stone = new THREE.MeshLambertMaterial({ color: dark ? 0xc8c0b4 : 0xe4dccf });
    const white = new THREE.MeshLambertMaterial({ color: 0xf4f0e8 });
    const steel = new THREE.MeshLambertMaterial({ color: 0xd8dfe6 });
    const slate = new THREE.MeshLambertMaterial({ color: 0x485058 });

    (S.landmarks || []).forEach(function (lm) {
      if (lm.id === 'lanterna') {
        const g = new THREE.Group();
        g.position.set(lm.x, lm.y, lm.z);
        const rock = new THREE.Mesh(new THREE.CylinderGeometry(18, 26, 36, 10), stone);
        rock.position.y = 18;
        const lower = new THREE.Mesh(new THREE.BoxGeometry(10, 42, 10), stone);
        lower.position.y = 57;
        const upper = new THREE.Mesh(new THREE.BoxGeometry(7.5, 34, 7.5), white);
        upper.position.y = 94;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 7, 10), white);
        cap.position.y = 114;
        g.add(rock, lower, upper, cap);
        grp.add(g);
      } else if (lm.id === 'bigo') {
        const g = new THREE.Group();
        g.position.set(lm.x, Math.max(S.meta.sea_y, lm.y), lm.z);
        // Signature fanned white masts of Renzo Piano's Bigo crane!
        [[-0.35, 38], [-0.15, 48], [0.05, 56], [0.28, 44], [0.55, 34]].forEach(function (a) {
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.0, a[1], 6), steel);
          mast.position.set(Math.sin(a[0]) * a[1] * 0.45, Math.cos(a[0]) * a[1] * 0.48, 0);
          mast.rotation.z = -a[0];
          g.add(mast);
        });
        grp.add(g);
      } else if (lm.id === 'sanlorenzo') {
        const g = new THREE.Group();
        g.position.set(lm.x, lm.y, lm.z);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(9, 14, 10, 0, PI * 2, 0, PI * 0.55), slate);
        dome.position.y = 32;
        const tower = new THREE.Mesh(new THREE.BoxGeometry(7.5, 54, 7.5), stone);
        tower.position.set(-14, 27, -6);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(4.5, 11, 4), slate);
        spire.position.set(-14, 59, -6);
        g.add(dome, tower, spire);
        grp.add(g);
      }
    });
    return grp;
  }

  // Bussoli overlay: one post per palace, its height counting the rolls (1576–1664) that list it.
  function buildRolliOverlay() {
    const grp = new THREE.Group();
    grp.name = 'rolli-bussolo-overlay';
    grp.visible = false;
    const listed = new THREE.MeshBasicMaterial({ color: 0xc99a3c });
    const rosso = new THREE.MeshBasicMaterial({ color: 0xc0322b });
    (S.rolli || []).forEach(function (r) {
      const rolls = r.bussoli.filter(function (b) { return b > 0; }).length;
      const mat = r.num === 18 ? rosso : listed;
      const y = viaGaribaldiY(r.fx) + 0.12;
      const z = r.side === 'S' ? -0.9 : r.fz + 1.3;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(Math.max(8, Math.min(30, r.w * 0.72)), 0.16, 0.8), mat);
      bar.position.set(r.fx, y, z);
      grp.add(bar);
      const h = 1.5 + rolls * 3.2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, h, 8), mat);
      post.position.set(r.fx, y + h / 2, z);
      grp.add(post);
    });
    return grp;
  }

  const frontColours = { 9: 0xc99c86, 11: 0xe5c5ab, 12: 0xd9ad83, 14: 0xe0ba96, 16: 0xe2bb98, 18: 0xa53c31, 19: 0xc5a58b };
  const frontFloors = { 9: 4, 11: 5, 12: 5, 14: 5, 16: 3, 18: 5, 19: 2 };

  // Model each continuous frontage across the survey's separate wall and portico records.
  // Positions are in the street frame; mouldings and window depths are illustrative.
  function streetFronts(part, vertex, dark) {
    const tint = hex => new THREE.Color(hex).convertSRGBToLinear().multiplyScalar(dark ? .68 : 1);
    const marble = tint(0xeee3cd), stone = tint(0xc2ad96), slate = tint(0x675e56);
    const glass = tint(0x34424a), shutter = tint(0x365447), oak = tint(0x493129);
    const recess = tint(0x252829), rust = tint(0xb28570), iron = tint(0x272925);
    const cube = new THREE.BoxGeometry(), v = new THREE.Vector3();
    function front(id, x0, z0, x1, z1, top, bays) {
      const dir = z0 < 0 ? 1 : -1, width = x1 - x0, mid = width / 2, pitch = width / bays;
      const base = viaGaribaldiY(x0 + mid), height = top - base;
      const tursi = id === 9, loggia = id === 19, tower = id === 14, court = id === 16;
      function block(col, x, y, w, h, depth = .12, offset = .04, angle = 0) {
        const start = part.positions.length / 3, cos = Math.cos(angle), sin = Math.sin(angle);
        for (let i = 0; i < cube.attributes.position.count; i++) {
          v.fromBufferAttribute(cube.attributes.position, i);
          const u = x + v.x * w * cos - v.y * h * sin;
          const z = z0 + (z1 - z0) * u / width + dir * offset + v.z * depth;
          vertex(part, [x0 + u, z], base + y + v.y * h * cos + v.x * w * sin, col);
        }
        for (const i of cube.index.array) part.indices.push(start + i);
      }
      function arch(x, y, radius, trim) {
        for (let k = 0; k < 16; k++) {
          const a = Math.PI * (k + .5) / 16;
          const dy = radius * Math.sin(a);
          block(recess, x + radius * Math.cos(a), y + dy / 2, dy * .206, dy + .02, .1, .11);
          block(trim, x + radius * Math.cos(a), y + dy, radius * .21, .23, .26, .17, a - PI / 2);
        }
      }
      function cornice(y, wide) {
        block(slate, mid, y - .19, width, .15, .25, .08);
        block(marble, mid, y, width, .25, wide ? .65 : .36, .16);
        block(stone, mid, y + .17, width, .09, wide ? .78 : .48, .2);
      }
      function windowBay(x, y, w, h, style) {
        block(stone, x, y, w + .36, h + .34, .18, .08);
        block(glass, x, y, w, h, .08, .15);
        block(marble, x, y, .055, h, .045, .2);
        for (let j = 1; j < Math.round(h / .69); j++) {
          block(stone, x, y - h / 2 + j * h / Math.round(h / .69), w, .046, .045, .2);
        }
        block(marble, x, y - h / 2 - .09, w + .55, .15, .38, .19);
        if (style === 'grille') {
          for (let j = -3; j <= 3; j++) block(iron, x + j * w / 8, y, .04, h, .05, .25);
        } else if (style === 'shutters') {
          for (const sign of [-1, 1]) {
            const centre = x + sign * w * .73;
            block(shutter, centre, y, w * .39, h, .09, .21);
            for (let k = 1; k < h / .18; k++) {
              block(shutter, centre, y - h / 2 + k * .18, w * .32, .06, .065, .26);
            }
          }
        } else if (style === 'pediment') {
          for (const sign of [-1, 1]) block(marble, x + sign * w * .32, y + h / 2 + .48, w * .72, .18, .4, .18, -sign * .32);
        }
      }
      block(slate, mid, .4, width, 1.3, .16);
      cornice(height - .23, true);
      if (tursi) {
        block(stone, mid, 1.68, width, 3.65, .14);
        for (let j = 0; j <= bays; j++) {
          const x = 17.5 + (j - 4.5) * 3.86;
          for (let k = 0; k < 10; k++) block(rust, x, 3.9 + k * .79, .91, .72, .24, .12);
          block(marble, x, 17.85, .83, 9.5, .31, .16);
          block(stone, x, 22.52, 1.24, .43, .51, .19);
        }
        cornice(3.35);
        cornice(12.47, true);
      } else if (loggia) {
        cornice(5.15);
        block(stone, mid, height + .24, width, .56, .27);
        block(marble, mid, height + .56, width, .1, .41);
      }
      else cornice(5.3);
      for (let i = 0; i < bays; i++) {
        const x = tursi ? 17.5 + (i - 4) * 3.86 : (i + .5) * pitch;
        const portal = i === (bays - 1) / 2 && !loggia && !tower;
        if (portal) {
          const r = tursi ? 1.92 : 1.32, spring = tursi ? 5.35 : 3.45;
          block(recess, x, spring / 2, r * 2, spring, .14, .17);
          if (!court && !tursi) block(oak, x, spring / 2, r * 1.84, spring, .11, .21);
          arch(x, spring, r, marble);
          for (const sign of [-1, 1]) {
            block(marble, x + sign * (r + .36), spring * .7, .54, spring * 1.42, .63, .27);
          }
          block(stone, x, spring * 1.46, 2 * r + 1.5, .56, .86, .31);
          block(marble, x, spring * 1.46 + .39, 2 * r + 1.9, .24, 1.1, .38);
        }
        if (loggia) {
          const r = pitch * .38;
          windowBay(x, 2.35, 1.45, 2.25, 'grille');
          block(recess, x, 7.65, r * 2, 3.94, .14, .09);
          arch(x, 9.62, r, marble);
          for (const sign of [-1, 1]) block(stone, x + sign * (r + .14), 7.57, .31, 4.1, .34, .18);
          block(marble, x, 6.47, r * 2, .12, .23, .25);
          for (let k = -4; k <= 4; k++) block(stone, x + r * k / 5, 6.05, .1, .8, .14, .23);
        } else if (tursi) {
          if (!portal) {
            windowBay(x, 1.78, 1.35, 1.26, 'grille');
            windowBay(x, 6.55, 1.84, 3.85, 'shutters');
            windowBay(x, 10.6, 1.25, 1.18);
          }
          windowBay(x, 16.34, 2.07, 4.68, 'pediment');
          windowBay(x, 21.13, 1.41, 1.45);
        } else {
          if (!portal) windowBay(x, 2.56, 1.59, 3.5, 'grille');
          const rows = court ? 2 : 4;
          const step = (height - 5.5) / rows;
          for (let j = 0; j < rows; j++) {
            const small = !court && j % 2;
            windowBay(x, 5.52 + (j + .5) * step, small ? 1.23 : 1.56, step * (small ? .39 : .71),
              small ? '' : id === 11 && j === 2 ? 'pediment' : 'shutters');
          }
        }
      }
    }
    front(11, -45.15, -7.05, -17.65, -7.45, 24.9, 7);
    front(19, -17.65, -7.45, 16.5, -6.9, 12.5, 8);
    front(9, 16.5, -6.9, 54.85, -6.65, 23.45, 9);
    front(19, 54.85, -6.65, 71.55, -6.6, 12.5, 4);
    front(19, 73.7, -6.6, 91.7, -6.45, 12.75, 4);
    front(14, 17, .2, 23.3, .35, 21.8, 2);
    front(16, 23.3, 3.5, 47.9, 3.55, 12.95, 7);
    front(14, 47.85, .8, 53.9, .85, 22.15, 2);
    front(12, 56.3, .85, 80.55, .7, 21.05, 7);
    cube.dispose();
  }

  // Dormer centres read off the rectified 2021 ortho. Seat each gable on its own
  // surveyed slope, not at a nominal storey height. Local -Z faces downhill.
  function dormers(shell, positions, dark) {
    const ray = new THREE.Raycaster();
    const group = new THREE.Group();
    const slate = new THREE.MeshLambertMaterial({ color: new THREE.Color(dark ? 0x635f5c : 0x8e877f).convertSRGBToLinear() });
    const stone = new THREE.MeshLambertMaterial({ color: new THREE.Color(0xcabda9).convertSRGBToLinear() });
    const glass = new THREE.MeshLambertMaterial({ color: new THREE.Color(0x364650).convertSRGBToLinear() });
    const cube = new THREE.BoxGeometry();
    for (const [x, z, angle] of positions) {
      ray.set(new THREE.Vector3(x, 55, z), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(shell)[0];
      if (!hit) throw new Error(`Missing dormer roof at ${x}, ${z}`);
      const unit = new THREE.Group();
      unit.position.copy(hit.point);
      unit.rotation.y = angle;
      group.add(unit);
      function box(material, w, h, d, x, y, z, rotation = 0) {
        const mesh = new THREE.Mesh(cube, material);
        mesh.scale.set(w, h, d);
        mesh.position.set(x, y, z);
        mesh.rotation.z = rotation;
        unit.add(mesh);
      }
      box(stone, 1.36, 1.73, 2.1, 0, -.39, 0);
      box(glass, .93, .88, .08, 0, -.12, -1.05);
      box(stone, .065, .92, .09, 0, -.12, -1.09);
      for (const sign of [-1, 1]) {
        box(slate, .94, .13, 2.5, sign * .4, .49, 0, -sign * .48);
      }
    }
    shell.add(group);
    return group;
  }

  function build(dark) {
    const root = new THREE.Group();
    root.name = 'genoa-street-city';

    // Group whole survey volumes, with their roof planes, by focus behaviour.
    const raw = decodeI16(S.buildings);
    const count = raw[0];
    let p = 1;

    // Warm Ligurian palette matching Bigo (pale ochre, terracotta, Genoese rose, travertine, warm sand)
    const fabricPalette = dark
      ? [0x7a6554, 0x876a56, 0x6f685f, 0x8c785c, 0x7a5c52, 0x736b64]
      : [0xd9c2a3, 0xe0b996, 0xd4a488, 0xe4d5bc, 0xcfae94, 0xcbc2b4];
    const rolliPalette = dark
      ? [0x9c8669, 0x9e7d63, 0x8e8679, 0xa88f6d]
      : [0xe9dcc6, 0xe8cfb0, 0xdfd4c3, 0xebd7b8];
    const monoPalette = dark
      ? [0x78736c, 0x877f73]
      : [0xd7d0c4, 0xe2dad0];

    // Buildings around Palazzo Rosso go in their own mesh so they can fade when the palace is in focus.
    const focus = [2, 17], focusRadius = 82;
    const parts = ['neighbours', 'city', 'palace'].map(name =>
      ({ name, positions: [], colors: [], uv: [], indices: [] }));
    const rings = [];
    let banner;
    const cTmp = new THREE.Color();
    function readColour(seed) {
      const r = raw[p++], g = raw[p++], b = raw[p++];
      const slate = new THREE.Color();
      if (r < 0) slate.setHex(0x85817b).multiplyScalar(.77 + seed * .38);
      else slate.setRGB(r / 255, g / 255, b / 255);
      // The orthophoto already contains shadows; temper them before lighting the mesh again.
      return slate.lerp(new THREE.Color(0x96918a), .33).convertSRGBToLinear().multiplyScalar(dark ? .6 : 1);
    }
    function readPolygon(height) {
      const contours = [], size = raw[p++];
      for (let j = 0; j < size; j++) {
        const n = raw[p++], contour = [];
        for (let k = 0; k < n; k++) {
          const x = raw[p++] / 20, z = raw[p++] / 20;
          contour.push([x, z, height === undefined ? raw[p++] / 20 : height]);
        }
        contours.push(contour);
      }
      return contours;
    }
    function vertex(part, point, y, color, u = -1, v = 0) {
      part.positions.push(point[0], y, point[1]);
      part.colors.push(color.r, color.g, color.b);
      part.uv.push(u, v);
    }
    function surface(part, contours, color, underside, pitched = false) {
      const paths = contours.map(r => r.map(([x, z]) => new THREE.Vector2(x, z)));
      const triangles = THREE.ShapeUtils.triangulateShape(paths[0], paths.slice(1));
      const points = contours.flat();
      const start = part.positions.length / 3;
      // Lay courses parallel to the longest level eave, including on rotated blocks.
      let axisX = 1, axisZ = 0, longest = 0;
      if (pitched) edges(contours, (a, b) => {
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
        if (len > longest && Math.abs(a[2] - b[2]) < .1) {
          axisX = dx / len; axisZ = dz / len; longest = len;
        }
      });
      for (const point of points) {
        const [x, z, y] = point;
        if (pitched) vertex(part, point, y, color, x * axisX + z * axisZ - 1300, z * axisX - x * axisZ);
        else vertex(part, point, y, color);
      }
      for (const [a, b, c] of triangles) {
        // Earcut returns CCW in XY. In XZ this faces down.
        part.indices.push(start + a, start + c, start + b);
      }
      if (underside !== undefined) {
        const base = part.positions.length / 3;
        for (const point of points) vertex(part, point, underside, color);
        for (const [a, b, c] of triangles) part.indices.push(base + a, base + b, base + c);
      }
    }
    function wall(part, a, b, bottom, colour, storey, bayWidth) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = storey && len > 2.3 ? Math.max(1, Math.round(len / bayWidth)) : -1;
      const start = part.positions.length / 3;
      vertex(part, a, a[2], colour, n < 0 ? -1 : 0);
      vertex(part, b, b[2], colour, n);
      vertex(part, b, bottom, colour, n, storey ? (b[2] - bottom) / storey : 0);
      vertex(part, a, bottom, colour, n < 0 ? -1 : 0, storey ? (a[2] - bottom) / storey : 0);
      part.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
    function edges(contours, emit) {
      contours.forEach((ring, hole) => {
        const signed = ring.reduce((area, a, j) => {
          const b = ring[(j + 1) % ring.length];
          return area + a[0] * b[1] - a[1] * b[0];
        }, 0);
        const reverse = (signed < 0) !== (hole > 0);
        ring.forEach((a, j) => {
          const b = ring[(j + 1) % ring.length];
          if (reverse) emit(b, a); else emit(a, b);
        });
      });
    }

    for (let i = 0; i < count; i++) {
      const kind = raw[p++];
      const bot = raw[p++] / 20, top = raw[p++] / 20, levels = raw[p++], raised = raw[p++], front = raw[p++];
      const cap = readColour(hash2(i, top));
      const contours = readPolygon(top), ring = contours[0], n = ring.length;
      let cx = 0, cz = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [x, z] of ring) {
        cx += x; cz += z;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
      }
      cx /= n; cz /= n;
      if (i === S.features.biosfera) {
        // UN_VOL 3789 is a flat-topped envelope, not an additional building.
        if (raw[p++] !== 0) throw new Error('Unexpected Biosfera roof facets');
        root.add(biosfera((x0 + x1) / 2, (z0 + z1) / 2, dark));
        continue;
      }
      const palace = kind >= 3;
      if (!palace && x1 > -60 && x0 < 240 && z1 > -60 && z0 < 60 && top - bot > 1.5) {
        rings.push({ ring: ring, kind: kind, x0: x0, x1: x1, z0: z0, z1: z1, top: top });
      }
      const near = front || Math.hypot(Math.max(x0 - focus[0], 0, focus[0] - x1), Math.max(z0 - focus[1], 0, focus[1] - z1)) < focusRadius;
      const part = parts[palace ? 2 : near ? 0 : 1];
      // Pick deterministic Ligurian wall color
      const h = hash2(cx, cz);
      const pal = kind === 1 ? rolliPalette : (kind === 2 ? monoPalette : fabricPalette);
      cTmp.setHex(pal[Math.floor(h * pal.length) % pal.length]);
      cTmp.offsetHSL((h - 0.5) * 0.02, 0, (hash2(cz, cx) - 0.5) * 0.05);
      if (front) cTmp.setHex(frontColours[front]);
      if (palace) cTmp.setHex(kind === 6 ? 0xc9967a : 0xa53c31);
      cTmp.convertSRGBToLinear();
      const streetSide = z1 > -10 && z0 < 5 && x0 < 215 && x1 > -47;
      const ground = streetSide ? viaGaribaldiY(cx) : bot + (raised ? 0 : 3);
      const height = top - ground;
      const storey = height < 3 ? 0 : height / (frontFloors[front] || levels || Math.max(1, Math.round(height / (kind === 1 ? 4.45 : 3.45))));
      const base = raised ? bot : Math.min(bot, ground - 1, ...ring.map(([x, z]) => streetGroundY(x, z) - 2));
      edges(contours, (a, b) => {
        // UN_VOL 4516: second of the two bays on the wall facing Palazzo Rosso.
        if (i === S.features.loggia_view && a[0] === -6.9 && a[1] === 84.35) {
          banner = loggiaBanner(a, b, storey);
          root.add(banner);
        }
        // The street front has a separate model with an open portal.
        if (kind === 3 && !a[1] && !b[1]) return;
        const detailed = front && Math.abs(b[1] - a[1]) < .6 &&
          (front === 9 || front === 11 || front === 19 ? a[1] > -7.6 && a[1] < -6.3 : a[1] < (front === 16 ? 3.7 : 1));
        wall(part, a, b, base, cTmp, detailed ? 0 : storey, front || kind === 1 ? 3.9 : 3.05);
      });
      surface(part, contours, cap, raised ? base : undefined);
      const facets = raw[p++];
      const returns = new Map();
      for (let j = 0; j < facets; j++) {
        const colour = readColour(h);
        const roof = readPolygon();
        surface(part, roof, colour, undefined, true);
        // Only the exposed boundary needs a return, not every internal hip and ridge.
        edges(roof, (a, b) => {
          if (Math.max(a[2], b[2]) <= top) return;
          if (!returns.delete(`${b}:${a}`)) returns.set(`${a}:${b}`, [a, b]);
        });
      }
      for (const [a, b] of returns.values()) wall(part, a, b, top, cTmp, 0);
    }
    if (p !== raw.length) throw new Error('Invalid survey mesh length');
    if (!banner) throw new Error('Missing window opposite the Loggia on UN_VOL 4516');
    streetFronts(parts[0], vertex, dark);

    const facade = makeFacadeMaterial(dark);
    const ghost = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .035, depthWrite: false });
    const meshes = parts.map(function (part) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(part.positions, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(part.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(part.colors, 3));
      g.setIndex(part.indices);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, facade);
      m.name = part.name;
      root.add(m);
      return m;
    });
    const nearMesh = meshes[0];
    const streetDormers = dormers(nearMesh, [
      ...[23, 35, 47.3].map(x => [x, -9.9, PI]),
      ...[27.7, 35.9, 44.1].map(x => [x, -22.3, 0]),
      ...[-32.3, -36.6, -40.5, -44.8, -49].map(z => [23, z, -PI / 2]),
      ...[-34.7, -38.3, -42, -46.2, -50.2].map(z => [48.8, z, PI / 2]),
      ...[31.2, 39.7].map(x => [x, 6.1, 0]),
      [-33, -10, PI], [-32, -20, 0],
      ...[27.45, 31.7, 35.9, 40.1, 44.3].map(x => [x, -67.9, 0]),
      ...[-14.5, -23, -31.4, -40, -48.6, -57, -61.2, -65.3].map(z => [52.7, z, -PI / 2]),
      ...[-14, -22, -30.8, -39.3, -47.7, -56.4, -65].map(z => [18.5, z, PI / 2])
    ], dark);
    dormers(meshes[2], [
      ...[-4.6, -.9, 1.6, 4.1, 7.6].map(x => [x, 4.8, 0]),
      [-.35, 16.2, PI], [2.8, 16.2, PI],
      [-7.4, 7.6, PI / 2], [-7, 12, PI / 2], [-7.3, 14.6, PI / 2],
      [9.1, 7.65, -PI / 2], [9.1, 11.8, -PI / 2],
    ], dark);
    // 2. Terrains (near LiDAR carved cleanly beneath Via Garibaldi & Palazzo Rosso + far hills)
    const trees = gardenTrees(dark);
    root.add(trees);
    grids.forEach((grid, level) => root.add(buildTerrain(grid, level, level < 2
      ? (dark ? 0x3b3d38 : 0xbcb5a6) : (dark ? 0x353c36 : 0xa3ad95))));

    // 3. Ligurian Sea plane (visible south from Loggia delle Rovine and Mirador!)
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(5200, 3400),
      new THREE.MeshLambertMaterial({ color: dark ? 0x1d354d : 0x5c89a8 })
    );
    sea.rotation.x = -PI / 2;
    sea.position.set(-200, S.meta.sea_y, 1700);
    root.add(sea);

    // 4. Via Garibaldi and the Palazzo delle Torrette forecourt
    root.add(buildViaGaribaldi(dark));
    for (const group of [nearMesh, trees]) {
      group.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
    }
    meshes[1].castShadow = meshes[1].receiveShadow = true;

    // 5. Distant Genoa landmarks (La Lanterna, Il Bigo, San Lorenzo)
    root.add(buildLandmarks(dark));

    // 6. Toggleable Rolli bussolo overlay
    const rolliOverlay = buildRolliOverlay();
    root.add(rolliOverlay);

    return {
      group: root,
      rolliOverlay: rolliOverlay,
      groundY: streetGroundY,
      viaGaribaldiY: viaGaribaldiY,
      rings: rings,
      near: nearMesh,
      palace: meshes[2],
      // Fade the neighbouring blocks so the palace reads as a cutaway.
      setFocus: function (on) {
        nearMesh.material = on ? ghost : facade;
        nearMesh.castShadow = !on;
        nearMesh.renderOrder = on ? 2 : 0;
        streetDormers.visible = trees.visible = banner.visible = !on;
      },
    };
  }

  return { build, outline, viaGaribaldiY, groundY: streetGroundY };
})();
