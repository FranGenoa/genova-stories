'use strict';

(function (S) {
  const C = S.city;
  const bytes = s => {
    const b = atob(s), a = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a;
  };
  const view = (s, Type) => { const u = bytes(s); return new Type(u.buffer, 0, u.byteLength / Type.BYTES_PER_ELEMENT); };

  // y = 0 of the scene. Baked heights use frame.datum; the lead may set form.frame.y0 or S.y0.
  C.y0 = function () {
    const F = S.form || {};
    if (F.frame && typeof F.frame.y0 === 'number') return F.frame.y0;
    if (typeof S.y0 === 'number') return S.y0;
    return C.frame.datum;
  };
  C.shift = () => C.frame.datum - C.y0();

  let grids = null;
  const gridData = () => grids || (grids = C.ground.map(g => ({
    start: g.start, step: g.step, count: g.count, y: view(g.y, Int16Array), green: bytes(g.green)
  })));

  // Ground height (scene y) on the same triangles the ground mesh uses.
  C.height = function (x, z) {
    for (const g of gridData()) {
      let u = (x - g.start) / g.step, v = (z - g.start) / g.step;
      if (u < 0 || v < 0 || u > g.count - 1 || v > g.count - 1) continue;
      const i = Math.min(Math.floor(u), g.count - 2), j = Math.min(Math.floor(v), g.count - 2);
      u -= i; v -= j;
      const n = g.count, q = C.quant;
      const h00 = g.y[j * n + i] * q, h10 = g.y[j * n + i + 1] * q;
      const h01 = g.y[(j + 1) * n + i] * q, h11 = g.y[(j + 1) * n + i + 1] * q;
      const y = u >= v ? h00 + u * (h10 - h00) + v * (h11 - h10) : h00 + v * (h01 - h00) + u * (h11 - h01);
      return y + C.shift();
    }
    return C.shift();
  };

  // Per kind: theme colour and the share of the measured (roofs) or estimated tint kept on top of it.
  function tones(T, P) {
    P = P || S.palette(T);
    const mix = (a, b, f) => a.clone().lerp(b, f);
    return [
      [mix(P.paper, P.ink, .05), .72],   // facade
      [P.roof, .62],                     // roof
      [P.paving, .55],                   // walk
      [mix(P.paper, P.ink, .55), .5],    // road
      [P.stone, .55],                    // steps
      [P.houseBrick, .55],               // brick
      [P.paving, .5],                    // ground
      [mix(P.paper, P.ink, .35), .85],   // green
      [P.stone, .55],                    // stone
      [mix(P.paper, P.ink, .4), .85],    // crown
      [mix(P.paper, P.ink, .6), .5],     // trunk
      [mix(P.paper, P.ink, .08), .5],    // far
      [mix(P.paper, P.ink, .25), 0],     // reserved
      [P.stone, .55]                     // curb
    ];
  }
  // Baked tints are sRGB bytes; the renderer outputs sRGB, so take them to linear before mixing.
  const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const blend = (base, f, r, g, b, out, k) => {
    out[k] = base.r + (lin(r) - base.r) * f;
    out[k + 1] = base.g + (lin(g) - base.g) * f;
    out[k + 2] = base.b + (lin(b) - base.b) * f;
  };

  // Baked mesh as an indexed BufferGeometry with position, normal and color.
  // name: buildings | far | paving | retaining | bastion | reserved
  // hide (buildings only): indices into C.parts to leave out, e.g. from C.blockers().
  C.geometry = function (T, name, palette, hide) {
    const m = C.meshes[name];
    if (!m) return null;
    const P = tones(T, palette), pos = view(m.position, Int16Array);
    const style = m.styleWide ? view(m.style, Uint16Array) : bytes(m.style), st = m.styles;
    const rgb = new Float32Array(st.length / 4 * 3);
    for (let i = 0; i < st.length / 4; i++) {
      const t = P[st[i * 4 + 3]];
      blend(t[0], t[1], st[i * 4], st[i * 4 + 1], st[i * 4 + 2], rgb, i * 3);
    }
    const n = m.count, q = C.quant, s = C.shift();
    const p = new Float32Array(n * 3), c = new Float32Array(n * 3);
    for (let i = 0, k = 0; i < n; i++, k += 3) {
      p[k] = pos[k] * q; p[k + 1] = pos[k + 1] * q + s; p[k + 2] = pos[k + 2] * q;
      const r = style[i] * 3;
      c[k] = rgb[r]; c[k + 1] = rgb[r + 1]; c[k + 2] = rgb[r + 2];
    }
    let index = m.wide ? view(m.index, Uint32Array) : view(m.index, Uint16Array);
    if (name === 'buildings' && hide && hide.length) {
      const drop = new Uint8Array(index.length / 3);
      hide.forEach(h => { const part = C.parts[h]; if (part) drop.fill(1, part[1], part[1] + part[2]); });
      const kept = new index.constructor(index.length);
      let w = 0;
      for (let t = 0; t < drop.length; t++) if (!drop[t]) { kept[w++] = index[3 * t]; kept[w++] = index[3 * t + 1]; kept[w++] = index[3 * t + 2]; }
      index = kept.subarray(0, w);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    g.setIndex(new T.BufferAttribute(index, 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  };

  // Near buildings (indices into C.parts: [fid, firstTriangle, triangleCount, minX, minZ, maxX, maxZ, top])
  // whose faces cut the sight line from camera to target, scene units. Pass the result as opts.hide.
  let partPos = null;
  C.blockers = function (camera, target) {
    const m = C.meshes.buildings, q = C.quant, s = C.shift();
    if (!partPos) partPos = { p: view(m.position, Int16Array), i: m.wide ? view(m.index, Uint32Array) : view(m.index, Uint16Array) };
    const o = camera, d = [target[0] - o[0], target[1] - o[1], target[2] - o[2]];
    const lo = [Math.min(o[0], target[0]), Math.min(o[2], target[2])], hi = [Math.max(o[0], target[0]), Math.max(o[2], target[2])];
    const out = [], P = partPos.p, I = partPos.i, v = k => [P[3 * k] * q, P[3 * k + 1] * q + s, P[3 * k + 2] * q];
    C.parts.forEach((part, n) => {
      if (part[5] < lo[0] || part[3] > hi[0] || part[6] < lo[1] || part[4] > hi[1]) return;
      for (let t = part[1]; t < part[1] + part[2]; t++) {
        const a = v(I[3 * t]), b = v(I[3 * t + 1]), c = v(I[3 * t + 2]);
        const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
        const det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
        if (Math.abs(det) < 1e-9) continue;
        const f = 1 / det, w = [o[0] - a[0], o[1] - a[1], o[2] - a[2]];
        const u = f * (w[0] * h[0] + w[1] * h[1] + w[2] * h[2]);
        if (u < 0 || u > 1) continue;
        const qv = [w[1] * e1[2] - w[2] * e1[1], w[2] * e1[0] - w[0] * e1[2], w[0] * e1[1] - w[1] * e1[0]];
        const vv = f * (d[0] * qv[0] + d[1] * qv[1] + d[2] * qv[2]);
        if (vv < 0 || u + vv > 1) continue;
        const tt = f * (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]);
        if (tt > 0 && tt < 1) { out.push(n); return; }
      }
    });
    return out;
  };

  // Terrain: 2 m cells within 128 m of the gate, 8 m cells out to 512 m, tinted green from the orthophoto.
  C.groundGeometry = function (T, palette) {
    const P = tones(T, palette), green = P[7][0], wild = [109, 122, 76], gt = C.groundTint || [171, 163, 149];
    const ground = [0, 0, 0];
    blend(P[6][0], P[6][1], gt[0], gt[1], gt[2], ground, 0);
    const pos = [], col = [], idx = [], s = C.shift(), q = C.quant;
    const inner = C.ground[0], lim = -inner.start;
    gridData().forEach((g, level) => {
      const n = g.count, o = pos.length / 3;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = j * n + i, w = g.green[k] / 255;
        pos.push(g.start + i * g.step, g.y[k] * q + s, g.start + j * g.step);
        const r = ground[0] + (green.r + (lin(wild[0]) - green.r) * .85 - ground[0]) * w;
        const gg = ground[1] + (green.g + (lin(wild[1]) - green.g) * .85 - ground[1]) * w;
        const b = ground[2] + (green.b + (lin(wild[2]) - green.b) * .85 - ground[2]) * w;
        col.push(r, gg, b);
      }
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
        if (level) {
          const x0 = g.start + i * g.step, z0 = g.start + j * g.step;
          if (x0 >= -lim && x0 + g.step <= lim && z0 >= -lim && z0 + g.step <= lim) continue;
        }
        const a = o + j * n + i, b = a + 1, c = a + n, d = c + 1;
        idx.push(a, d, b, a, c, d);
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  };

  // Trees found in the surface model: [x, groundY, z, crownRadius, height]. Low-poly, merged.
  C.treeGeometry = function (T, palette) {
    const P = tones(T, palette), s = C.shift();
    const crown = new T.IcosahedronGeometry(1, 1), trunk = new T.CylinderGeometry(.16, .22, 1, 5, 1, true).toNonIndexed();
    const cp = crown.attributes.position.array, tp = trunk.attributes.position.array;
    const per = cp.length + tp.length, pos = new Float32Array(C.trees.length * per), col = new Float32Array(C.trees.length * per);
    const leaf = [112, 124, 90], bark = [92, 80, 66];
    C.trees.forEach(([x, y, z, r, h], t) => {
      // Mediterranean street trees (olive, holm oak): broad crown filling the upper two thirds.
      const ch = Math.max(1.2, Math.min(r * .8, h * .36)), cy = y + s + h - ch, o = t * per, j = ((t * 2654435761) % 1000) / 1000;
      for (let k = 0; k < cp.length; k += 3) {
        pos[o + k] = x + cp[k] * r; pos[o + k + 1] = cy + cp[k + 1] * ch; pos[o + k + 2] = z + cp[k + 2] * r;
        blend(P[9][0], P[9][1], leaf[0] - 14 + 28 * j, leaf[1] - 10 + 20 * j, leaf[2], col, o + k);
      }
      const th = Math.max(.8, h - ch);
      for (let k = 0; k < tp.length; k += 3) {
        const b = o + cp.length + k, w = Math.max(1, r / 3);
        pos[b] = x + tp[k] * w; pos[b + 1] = y + s + (tp[k + 1] + .5) * th; pos[b + 2] = z + tp[k + 2] * w;
        blend(P[10][0], P[10][1], bark[0], bark[1], bark[2], col, b);
      }
    });
    crown.dispose(); trunk.dispose();
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  };

  // Material colour multiplier: scene.js lights sum to about 2.3 (hemisphere 1.1 + sun 1.2), so the
  // context is dimmed to keep the measured tints readable. Pass opts.exposure = 1 with softer lights.
  C.exposure = .6;

  // Whole context as a THREE.Group. opts.reserved adds grey blocks where the gate, house and cloister go.
  C.build = function (T, opts) {
    opts = opts || {};
    const palette = opts.palette || S.palette(T), group = new T.Group();
    group.name = 'city';
    const opts2 = opts, exposure = typeof opts2.exposure === 'number' ? opts2.exposure : C.exposure;
    const add = (name, geometry, extra) => {
      if (!geometry) return;
      const material = new T.MeshStandardMaterial(Object.assign({
        vertexColors: true, roughness: .93, metalness: 0, color: new T.Color(exposure, exposure, exposure)
      }, extra || {}));
      const mesh = new T.Mesh(geometry, material);
      mesh.name = 'city-' + name;
      mesh.userData.keep = true;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    };
    add('ground', C.groundGeometry(T, palette));
    add('paving', C.geometry(T, 'paving', palette), { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    add('buildings', C.geometry(T, 'buildings', palette, opts.hide));
    add('far', C.geometry(T, 'far', palette));
    add('retaining', C.geometry(T, 'retaining', palette));
    add('bastion', C.geometry(T, 'bastion', palette));
    add('trees', C.treeGeometry(T, palette), { flatShading: true });
    if (opts.reserved) add('reserved', C.geometry(T, 'reserved', palette), { transparent: true, opacity: .55 });
    return group;
  };

  // Pin or landmark position in scene units; top=true returns the roof or crest height instead of the ground.
  C.at = function (p, top) { return [p.x, (top ? p.top : p.y) + C.shift(), p.z]; };
})(PortaSoprana);

(function (S, T) {
  // Original elevation studies, not photographs. Each strip has eight bays;
  // the first two are the bank and the curved brick frontage on Piazza Dante.
  const plaster = ['#e4d8c6', '#aa5935', '#cbaf82', '#e8cb84', '#d89660', '#b45940', '#e7d8bc', '#b9a79a'];
  const fronts = new Map([
    [1163,0], [1197,0], [1198,0], [1112,0], [83778,1], [83770,1], [83773,1],
    [916,2], [840,2], [837,2], [882,3], [898,3], [910,4], [969,5], [936,6], [833,7], [842,7]
  ]);

  function elevations() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 2048;
    const g = canvas.getContext('2d');
    const rect = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    rect('#ffffff', 0, 0, 2048, 2048);
    plaster.forEach((wall, style) => {
      g.save();
      g.translate(style % 4 * 512, Math.floor(style / 4) * 1024);
      const bank = style === 0, brick = style === 1, flats = style === 2 || style === 7;
      const shutters = !bank && !brick && !flats;
      rect(wall, 0, 0, 512, 988);
      for (let floor = 0; floor < 10; floor++) {
        g.save();
        g.translate(0, 888 - floor * 96);
        const base = floor === 0, stone = (bank || brick) && floor < 2;
        if (stone) {
          rect('#c3bab0', 0, 0, 512, 96);
          for (let y = 0; y < 96; y += 12) {
            rect('#827970', 0, y, 512, 1.4);
            rect('#dbd4c6', 0, y + 1.4, 512, 1);
            for (let x = y % 24 ? 18 : 0; x < 512; x += 36) rect('#948d82', x, y + 1, 1, 11);
          }
        }
        if (brick && floor >= 2) {
          for (let y = 3; y < 96; y += 3) rect('#f1cbb229', 0, y, 512, .8);
          if (floor < 6) for (let x = 0; x <= 512; x += 64) {
            rect('#6b321e', x - 5, 0, 13, 96);
            rect('#e8dcca', x - 6, 0, 10, 96);
          }
        }
        if (bank || flats || (brick && [2, 6, 7].includes(floor))) {
          rect('#766657', 0, 0, 512, 7);
          rect('#e5daca', 0, 0, 512, 4);
          rect('#998672', 0, 9, 512, 1);
          if (floor === 2 || floor === 6) {
            rect('#43342680', 0, 6, 512, 10);
            rect('#fbefdb', 0, 1, 512, 6);
            rect('#bfae9c', 0, 8, 512, 3);
            if (bank) for (let x = 0; x < 512; x += 8) rect('#eadfc9', x, 11, 4, 4);
          }
        }
        for (let col = 0; col < 8; col++) {
          const j = (col * 7 + floor * 3 + style) % 11;
          const wide = flats || (base && brick);
          const x = col * 64 + (wide ? 7 : 18), w = wide ? 50 : 28;
          const y = bank ? 24 : 19, h = base ? 77 : bank && floor % 2 ? 39 : 53;
          rect('#00000030', x + 2, y - 2, w + 6, h + 8);
          rect(brick && !stone ? '#763d2b' : '#ebdfcc', x - 3, y - 3, w + 6, h + 6);
          rect('#28282a', x, y, w, h);
          rect(['#51585b','#6b7175','#454747','#363a3d'][j % 4], x + 3, y + 5, w - 4, h - 6);
          rect('#dfd7c8', x + w / 2 - 1, y, 2, h);
          rect('#b6aca0', x, y + h * .46, w, 1.5);
          if (shutters || (bank && j < 6)) {
            const closed = j < 3 || bank;
            for (const u of closed ? [x, x + 14] : [x - 14, x + w]) {
              rect(bank ? '#b0a99d' : '#234033', u, y, 14, h);
              for (let v = 3; v < h - 2; v += 3) rect(bank ? '#eee6d9' : '#496051', u + 1, y + v, 12, 1);
            }
          }
          if (bank) {
            rect('#867862', x - 6, y - 7, w + 12, 5);
            rect('#f2e8d1', x - 7, y - 8, w + 14, 3);
          }
          if (flats || (brick && j === 2)) {
            rect('#392d28', x - 4, y + h - 12, w + 8, 2);
            for (let a = -4; a < w + 5; a += 4) rect('#413834', x + a, y + h - 11, 1, 13);
            if (j < 6) rect('#9e5d30', x, y, w, 5 + 4 * j);
          }
          rect('#eee0ce', x - 5, y + h, w + 10, 3);
        }
        g.restore();
      }
      g.restore();
    });
    const pixels = g.getImageData(0, 0, canvas.width, canvas.height);
    let seed = 1950;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = Math.imul(seed, 1664525) + 1013904223 | 0;
      const grain = (seed >>> 28) - 8;
      for (let j = 0; j < 3; j++) pixels.data[i + j] += grain;
    }
    g.putImageData(pixels, 0, 0);
    const tex = new T.CanvasTexture(canvas);
    tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  function ground(city) {
    // The 2 m terrain grid interpolates the garden slope straight through the
    // house. Tie the adjoining triangles to the CTC threshold, not the garden.
    const house = S.form.dimensions.house, angle = house.yaw;
    const ca = Math.cos(angle), sa = Math.sin(angle), [length, width] = house.footprintRectangle;
    const datum = house.base - S.form.frame.y0;
    const level = (x, z) => {
      const dx = x - house.position.x, dz = z - house.position.z;
      const distance = Math.max(Math.abs(dx * ca - dz * sa) - width / 2, Math.abs(dz * ca + dx * sa) - length / 2);
      return datum - .09 + .31 * Math.max(0, distance - 1.5);
    };
    const terrain = city.getObjectByName('city-ground').geometry;
    const paving = city.getObjectByName('city-paving').geometry;
    const { start, step, count } = S.city.ground[0];
    const delta = new Float32Array(count * count);
    const p = terrain.attributes.position;
    for (let i = 0; i < delta.length; i++) {
      const x = p.getX(i), z = p.getZ(i);
      if (Math.abs(x - house.position.x) > 12 || Math.abs(z - house.position.z) > 14) continue;
      delta[i] = Math.min(0, level(x, z) - p.getY(i));
      p.setY(i, p.getY(i) + delta[i]);
    }
    // The paving was cut along the grid diagonals in bake_city.py. Interpolate
    // the same displacement on each triangle to preserve the original curb lift.
    const q = paving.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const x = (q.getX(i) - start) / step, z = (q.getZ(i) - start) / step;
      if (x < 0 || z < 0 || x >= count - 1 || z >= count - 1) continue;
      const a = Math.floor(z) * count + Math.floor(x);
      const u = x % 1, v = z % 1;
      const dy = (1 - Math.max(u, v)) * delta[a] + Math.min(u, v) * delta[a + count + 1]
        + Math.abs(u - v) * delta[a + (u > v ? 1 : count)];
      q.setY(i, q.getY(i) + dy);
    }
    terrain.computeVertexNormals();
    paving.computeVertexNormals();
  }

  function foliage(mesh, trees) {
    let seed = 1063;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const leaves = document.createElement('canvas');
    leaves.width = leaves.height = 256;
    const g = leaves.getContext('2d');
    g.fillStyle = 'white';
    g.fillRect(0, 0, 12, 12);
    for (let i = 0; i < 720; i++) {
      const a = random() * 2 * Math.PI, r = 112 * Math.pow(random(), .66);
      const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
      const light = 102 + random() * 100 + (128 - y) * .38;
      g.fillStyle = `rgb(${light * .88},${light},${light * .69})`;
      g.beginPath();
      g.ellipse(x, y, 5 + random() * 9, 2 + random() * 3, random() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    const map = new T.CanvasTexture(leaves);
    map.encoding = T.sRGBEncoding;
    const pos = [], uv = [], colors = [];
    const vertical = new T.Vector3(0, 1, 0);
    const branch = (a, b, radius) => {
      const dir = b.clone().sub(a);
      const wood = new T.CylinderGeometry(radius * .54, radius, dir.length(), 6, 1, true).toNonIndexed();
      wood.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(vertical, dir.normalize())));
      const mid = a.clone().lerp(b, .5);
      wood.translate(mid.x, mid.y, mid.z);
      pos.push(...wood.attributes.position.array);
      for (let k = 0; k < wood.attributes.position.count; k++) {
        uv.push(.02, .98);
        colors.push(.105, .077, .05);
      }
      wood.dispose();
    };
    // Fixed vertex count per tree, as required by the view's sight-line mask.
    for (const [x, y, z, r, h] of trees) {
      const ch = Math.max(1.2, Math.min(r * .8, h * .36)), base = y + S.city.shift();
      const trunk = new T.Vector3(x, base + (h - ch) * .63, z);
      branch(new T.Vector3(x, base - 1.8, z), trunk, .23);
      for (let j = 0; j < 5; j++) {
        const bearing = j * 2.4;
        const dx = Math.cos(bearing), dz = Math.sin(bearing);
        const tip = new T.Vector3(x + dx * r * .49, base + h - ch * (1.3 - j * .14), z + dz * r * .49);
        branch(trunk, tip, .135);
        for (let k = 0; k < 36; k++) {
          const a = random() * Math.PI * 2, b = random() * 2 - 1;
          const span = Math.sqrt(1 - b * b) * r * .43 * Math.sqrt(random());
          const cx = tip.x + span * Math.cos(a), cz = tip.z + span * Math.sin(a), cy = tip.y + ch * b * .52;
          const size = r * (.22 + .18 * random()), cos = Math.cos(k * 2.4), sin = Math.sin(k * 2.4);
          const tint = .32 + (cy - base - h + ch) / ch * .17 + random() * .15;
          for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) {
            pos.push(cx + size * (u * cos - v * sin * .42), cy + v * size, cz + size * (u * sin + v * cos * .42));
            uv.push((u + 1) / 2, (v + 1) / 2);
            colors.push(tint, tint, tint);
          }
        }
      }
    }
    mesh.geometry.dispose();
    mesh.geometry = new T.BufferGeometry();
    mesh.geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    mesh.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    mesh.geometry.computeVertexNormals();
    mesh.geometry.computeBoundingSphere();
    mesh.material.map = map;
    mesh.material.color.setScalar(1);
    mesh.material.side = T.DoubleSide;
    mesh.material.alphaTest = .46;
    mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: .46, side: T.DoubleSide });
  }

  S.dressCity = function (city) {
    ground(city);
    // The surface-model peak at the bastion is masonry, not a tree.
    const trees = S.city.trees.filter(([x, , z]) => x !== -2.5 || z !== 17.5);
    foliage(city.getObjectByName('city-trees'), trees);
    const mesh = city.getObjectByName('city-buildings'), geometry = mesh.geometry;
    const { position: p, color, normal } = geometry.attributes;
    const index = geometry.index.array, uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2);
    const [x0, z0, width, height] = S.map.extent;
    const plan = document.createElement('canvas');
    plan.width = 900; plan.height = 684;
    const g = plan.getContext('2d');
    g.scale(plan.width / width, plan.height / height);
    g.translate(-x0, -z0);
    const tone = new T.Color();
    // The bake emits unique vertices per vertical quad; roofs share vertices
    // within a facet. Keep their baked tints, including in the north-up plan.
    for (let i = 0; i < p.count; i++) uv.setXY(i, .125, .506);
    for (const [fid, first, count, minX, minZ, maxX, maxZ] of S.city.parts) {
      const style = fronts.get(fid) ?? (3 + fid % 5);
      const inPlan = maxX > x0 && minX < x0 + width && maxZ > z0 && minZ < z0 + height;
      const u = (style % 4) * 512, v = Math.floor(style / 4) * 1024;
      const end = (first + count) * 3;
      for (let t = first * 3; t < end; t += 3) {
        const a = index[t], b = index[t + 1], c = index[t + 2];
        if (Math.abs(normal.getY(a)) > .01) {
          if (!inPlan) continue;
          tone.fromBufferAttribute(color, a).multiplyScalar(.72).convertLinearToSRGB();
          g.fillStyle = '#' + tone.getHexString();
          g.beginPath();
          g.moveTo(p.getX(a), p.getZ(a));
          g.lineTo(p.getX(b), p.getZ(b));
          g.lineTo(p.getX(c), p.getZ(c));
          g.fill();
          continue;
        }
        if (t + 5 >= end || index[t + 3] !== a || index[t + 4] !== c) continue;
        const d = index[t + 5];
        t += 3;
        const span = Math.hypot(p.getX(a) - p.getX(b), p.getZ(a) - p.getZ(b));
        const h = Math.min(p.getY(c), p.getY(d)) - p.getY(a);
        if (span < 1.9 || h < 2.7) continue;
        const bays = Math.min(8, Math.max(1, Math.round(span / (style === 0 ? 4.3 : 3.15))));
        const floors = Math.min(10, Math.max(1, Math.round(h / (style === 0 ? 4.7 : 3.45))));
        const start = fid % (9 - bays), left = u + start * 64;
        for (const j of [a, b, c, d]) {
          uv.setXY(j, (left + (j === a || j === d ? 1 : bays * 64 - 1)) / 2048,
            1 - (v + 984 - (j === a || j === b ? 1 : floors * 96 - 1)) / 2048);
          color.setXYZ(j, 1, 1, 1);
        }
      }
    }
    mesh.material.map = elevations();
    geometry.setAttribute('uv', uv);
    // Only change the draw index on navigation; the façade UVs stay attached.
    const visible = index.slice();
    geometry.setIndex(new T.BufferAttribute(visible, 1));
    function hide(parts) {
      visible.set(index);
      for (const part of parts) {
        const [, first, count] = S.city.parts[part];
        visible.fill(0, first * 3, (first + count) * 3);
      }
      geometry.index.needsUpdate = true;
    }
    return { hide, trees, roofs: plan.toDataURL() };
  };
})(PortaSoprana, THREE);
