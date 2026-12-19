'use strict';

(function (B, T) {
  // The quay runs along X; the harbour opens towards negative Z. With data/city.js loaded, the
  // surroundings are Genoa as mapped in OpenStreetMap, on Terrarium elevation (tools/bake_city.py).
  B.port = function (scene) {
    const theme = getComputedStyle(document.documentElement);
    const color = key => new T.Color(theme.getPropertyValue('--cp-' + key).trim());
    const mix = (a, b, fraction) => a.clone().lerp(b, fraction);
    const linear = tint => tint.clone().convertSRGBToLinear();
    const dark = document.documentElement.dataset.theme === 'dark';
    const paper = color(dark ? 'text' : 'surface');
    const ink = color(dark ? 'surface' : 'text');
    const blue = color('link'), gold = color('warning'), green = color('success');
    const red = color('accent'), signal = color('danger'), slate = mix(ink, blue, .21);
    const stone = mix(mix(paper, gold, .16), ink, .16);
    const steel = mix(paper, blue, .055);
    const clay = mix(mix(color('danger'), gold, .38), ink, .23);
    const city = B.city;
    const V = (x, y, z) => new T.Vector3(x, y, z);
    const V2 = (x, y) => new T.Vector2(x, y);
    const up = V(0, 1, 0);
    const materials = new Map();
    function material(tint) {
      const key = tint.getHex();
      if (!materials.has(key)) materials.set(key, new T.MeshLambertMaterial({ color: linear(tint), side: T.DoubleSide }));
      return materials.get(key);
    }
    function mesh(parent, geometry, tint, x = 0, y = 0, z = 0) {
      const m = new T.Mesh(geometry, tint.isMaterial ? tint : material(tint));
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    }
    const cube = new T.BoxGeometry();
    function box(parent, tint, w, h, d, x, y, z) {
      const m = mesh(parent, cube, tint, x, y, z);
      m.scale.set(w, h, d);
      return m;
    }
    function rod(parent, tint, a, b, r, end = r, sides = 10) {
      const m = mesh(parent, new T.CylinderGeometry(end, r, a.distanceTo(b), sides), tint);
      m.position.copy(a).lerp(b, .5);
      m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
      return m;
    }
    // Static repetitions (pavers, ripples, viaduct spans) share a single draw call.
    const blocks = [];
    const block = (tint, w, h, d, x, y, z, yaw = 0) => blocks.push({ tint, w, h, d, x, y, z, yaw });
    let seed = 1992;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const hash = n => {
      const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    const smooth = (a, b, t) => (t = T.MathUtils.clamp((t - a) / (b - a), 0, 1)) * t * (3 - 2 * t);

    // Sky and haze: the far city fades into the horizon colour.
    const horizon = mix(paper, blue, .105);
    const reach = city ? 14000 : 720;
    scene.fog = new T.FogExp2(linear(horizon), city ? .00031 : .0034);
    const sky = new T.SphereGeometry(reach, 36, 40);
    const shades = [], positions = sky.attributes.position;
    for (let j = 0; j < positions.count; j++) {
      const t = Math.sqrt(Math.max(0, positions.getY(j) / reach));
      shades.push(...linear(mix(horizon, blue, .82 * t)).toArray());
    }
    sky.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
    mesh(scene, sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false }));
    scene.add(new T.HemisphereLight(paper, stone, .65));
    const sun = new T.DirectionalLight(paper, .66);
    sun.position.set(-80, 110, 52);
    scene.add(sun);

    // Sea. It stops at the quay wall, so the motor room beneath the landing stays dry.
    const sea = mix(mix(blue, green, .38), slate, .38);
    const rect = (x0, x1, z0, z1) => [V2(x0, -z0), V2(x1, -z0), V2(x1, -z1), V2(x0, -z1)];
    const reachSea = city ? 20000 : 450;
    const sheet = new T.Shape(rect(-reachSea, reachSea, -reachSea, reachSea));
    sheet.holes.push(new T.Path(rect(-22, 34, -4.6, city ? 30 : reachSea).reverse()));
    const seaGeometry = new T.ShapeGeometry(sheet);
    seaGeometry.rotateX(-Math.PI / 2);
    const water = mesh(scene, seaGeometry, new T.MeshPhongMaterial({
      color: linear(sea), specular: linear(mix(sea, paper, .45)), shininess: 60, side: T.DoubleSide,
    }), 0, -1.8, 0);
    for (let i = 0; i < 2400; i++) {
      block(mix(sea, paper, random() ** 4 * .65), .4 + random() * 3, .016, .09 + random() * .24,
        random() * 280 - 140, -1.69, -random() * 225, .15);
    }

    // Land plates. The piece round the Bigo is the quay that turns transparent over the motor room.
    const shape = rings => {
      const path = r => {
        const points = [];
        for (let i = 0; i < r.length; i += 2) points.push(V2(r[i], -r[i + 1]));
        return points;
      };
      const s = new T.Shape(path(rings[0]));
      for (const hole of rings.slice(1)) s.holes.push(new T.Path(path(hole)));
      return s;
    };
    function plate(polygons, depth, mat) {
      const g = new T.ExtrudeGeometry(polygons.map(shape), { depth, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      g.translate(0, -depth, 0);
      return mesh(scene, g, mat);
    }
    const quay = city ? plate(city.land, 8, new T.MeshLambertMaterial({ color: linear(stone), side: T.DoubleSide }))
      : box(scene, stone, 470, 8, 215, 0, -4, 102.5);

    // Calata Cattaneo: bollards, wind vanes and the paving of the walk.
    block(slate, 96, .26, .28, -12, -.42, -5);
    for (let i = -22; i <= 22; i++) {
      block(mix(stone, ink, .24), .024, .012, 31, i * 2, 0, 10.5);
      if (i < 17) block(steel, 1.96, .1, .7, i * 2 + 1, .01, -4.68);
    }
    for (let i = -5; i < 27; i++) block(mix(stone, ink, .23), 80, .012, .022, -5, 0, i);
    for (let i = -6; i <= 6; i++) {
      if (!i) continue;
      const x = i * 6;
      block(slate, .34, .48, .34, x, .24, -4.1);
      block(slate, .56, .1, .4, x, .51, -4.1);
      if (Math.abs(i) > 1) {
        rod(scene, steel, V(x, 0, -3), V(x, 11, -3), .1, .042);
        const vane = new T.BufferGeometry();
        vane.setAttribute('position', new T.Float32BufferAttribute([-2, 0, 0, 1, 1.5, .1, 0, -.1, .4, 0, 0, .4, 2, .2, 0, -1, -1.7, 0], 3));
        vane.computeVertexNormals();
        mesh(scene, vane, paper, x, 11, -3).rotation.y = random() * 3;
      }
    }
    const fronds = [];
    for (const x of [-69, -61, -53, -45, -37, -29, 62, 70, 78, 86, 94, 102, 110]) {
      for (const z of [4, 16]) {
        rod(scene, mix(stone, ink, .56), V(x, 0, z), V(x, 7, z), .25, .16);
        for (let j = 0; j < 9; j++) {
          const a = j * Math.PI * 2 / 9 + random();
          const dx = Math.cos(a), dz = Math.sin(a);
          const tip = [x + 3.6 * dx, 5.5 + random() * 2, z + 3.6 * dz];
          for (const side of [-.55, .55]) {
            fronds.push(x, 7, z, x + 1.6 * dx - side * dz, 7.8, z + 1.6 * dz + side * dx, ...tip);
          }
        }
      }
    }
    const palms = new T.BufferGeometry();
    palms.setAttribute('position', new T.Float32BufferAttribute(fronds, 3));
    palms.computeVertexNormals();
    mesh(scene, palms, mix(green, slate, .52));

    const transform = new T.Object3D();
    if (city) genoa();

    const town = new T.InstancedMesh(cube, new T.MeshLambertMaterial(), blocks.length);
    blocks.forEach(({ tint, w, h, d, x, y, z, yaw }, i) => {
      transform.position.set(x, y, z);
      transform.scale.set(w, h, d);
      transform.rotation.y = yaw;
      transform.updateMatrix();
      town.setMatrixAt(i, transform.matrix);
      town.setColorAt(i, linear(tint));
    });
    scene.add(town);
    return { V, mesh, rod, box, material, paper, steel, slate, ink, stone, red, signal, blue, gold, clay, green, mix, water, quay };

    function genoa() {
      const bytes = text => {
        const binary = atob(text), out = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
        return out.buffer;
      };
      plate(city.far, 3, material(mix(stone, ink, .06)));

      // Hillsides from the elevation grids. Cells hidden under the flat plates are skipped.
      const urban = mix(mix(stone, clay, .22), ink, .1);
      const scrub = mix(mix(green, slate, .55), gold, .12);
      const ridge = mix(mix(stone, slate, .35), green, .14);
      const groundTint = mix(stone, ink, .06);
      function terrain({ half, step, data }) {
        const raw = new Int16Array(bytes(data)), n = Math.round(2 * half / step) + 1;
        const position = new Float32Array(n * n * 3), shade = new Float32Array(n * n * 3), index = [];
        const tint = new T.Color();
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            const i = r * n + c;
            let y = raw[i] / 10;
            // Ease the lowest slopes under the plates so they do not flicker against them.
            if (y > -1) y -= .6 * Math.exp(-y / 3);
            position.set([-half + c * step, y, -half + r * step], 3 * i);
            const e = y + 6;
            tint.copy(mix(groundTint, urban, smooth(-2, 12, e))).lerp(scrub, smooth(110, 330, e) * .9).lerp(ridge, smooth(430, 800, e));
            linear(mix(tint, ink, (hash(i) - .5) * .08)).toArray(shade, 3 * i);
          }
        }
        for (let r = 0; r < n - 1; r++) {
          for (let c = 0; c < n - 1; c++) {
            const a = r * n + c, b = a + 1, d = a + n, e = d + 1;
            // Quads lying wholly at or below the flat land plates, or out at sea, are never seen.
            const top = Math.max(raw[a], raw[b], raw[d], raw[e]), low = Math.min(raw[a], raw[b], raw[d], raw[e]);
            if (top <= -6 || low < -250) continue;
            index.push(a, d, b, b, d, e);
          }
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(position, 3));
        g.setAttribute('color', new T.BufferAttribute(shade, 3));
        g.setIndex(index);
        g.computeVertexNormals();
        mesh(scene, g, new T.MeshLambertMaterial({ vertexColors: true }));
        return { raw, n, half, step };
      }
      const [near] = city.terrain.map(terrain);

      // Facades: a window grid with green Genoese shutters, shop fronts and a darker street level.
      const roofTint = mix(slate, paper, .36);
      const uniforms = {
        uGlass: { value: linear(mix(ink, blue, .25)) },
        uShutter: { value: linear(mix(green, slate, .5)) },
        uRoof: { value: linear(roofTint) },
      };
      function facade(instanced) {
        const m = new T.MeshLambertMaterial({ vertexColors: !instanced });
        m.extensions = { derivatives: true };
        m.customProgramCacheKey = () => 'facade' + instanced;
        m.onBeforeCompile = shader => {
          Object.assign(shader.uniforms, uniforms);
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec4 vFacade;\n' + (instanced ? '' : 'attribute vec4 facade;'))
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (instanced
              ? `vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
                 vFacade = vec4((position.x + .5) * s.x + (position.z + .5) * s.z, position.y * s.y, abs(normal.y) > .5 ? -2. : s.y, 0.);`
              : 'vFacade = facade;'));
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec4 vFacade;\nuniform vec3 uGlass, uShutter, uRoof;')
            .replace('#include <color_fragment>', `#include <color_fragment>
              if (vFacade.z < -1.5) diffuseColor.rgb = mix(diffuseColor.rgb, uRoof, .75);
              else if (vFacade.z > 0.) {
                float v = vFacade.y, top = vFacade.z, kind = vFacade.w;
                float allow = (kind < .5 || kind > 2.5) ? 1. : 0.;
                vec2 cell = vec2(vFacade.x / 3.4, (v - 3.9) / 3.3);
                vec2 f = fract(cell), id = floor(cell);
                float blur = clamp(max(fwidth(cell.x), fwidth(cell.y)) * 1.6 - .25, 0., 1.);
                float upper = step(3.9, v) * step(v, top - 1.3);
                float pane = abs(kind - 3.) < .5
                  ? step(.1, f.x) * step(f.x, .9) * step(.45, f.y) * step(f.y, .75)
                  : kind > 3.5
                  ? step(.24, f.x) * step(f.x, .76) * step(.12, f.y) * step(f.y, .84)
                  : step(.3, f.x) * step(f.x, .7) * step(.18, f.y) * step(f.y, .8);
                float shut = step(.42, fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453)) * step(kind, .5);
                vec3 opening = mix(uGlass, uShutter, shut);
                float g = fract(vFacade.x / 4.6);
                float shop = step(.14, g) * step(g, .86) * step(.3, v) * step(v, 3.2)
                  * ((kind < .5 || (kind > 3.5 && top < 6.)) ? 1. : 0.);
                vec3 c = mix(diffuseColor.rgb, opening, max(pane * upper, shop) * allow);
                vec3 distant = mix(diffuseColor.rgb, mix(uGlass, uShutter, .45), .17 * upper * allow);
                c = mix(c, distant, blur);
                c *= 1. + .12 * step(top - 1.1, v) * step(v, top - .5);
                c *= mix(.7, 1., smoothstep(0., 6., v));
                diffuseColor.rgb = c;
              }`);
        };
        return m;
      }

      // The two restored warehouses and the three parts of the aquarium share the city's
      // instanced details, aligned to the long axis of each mapped footprint.
      const glass = mix(slate, blue, .23), zinc = mix(steel, slate, .22);
      const millo = mix(mix(clay, gold, .24), paper, .25), plaster = mix(stone, millo, .23);
      const cladding = { millo, magazzini: plaster, acquario: zinc, cetacei: steel, nave: mix(blue, slate, .38) };
      function waterfront([name, x, z, yaw, length, depth], top) {
        const cos = Math.cos(yaw), sin = Math.sin(yaw);
        const part = (tint, w, h, d, u, v, t) =>
          block(tint, w, h, d, x + u * cos + t * sin, v, z + t * cos - u * sin, yaw);
        if (name === 'acquario') {
          // The western end overhangs the pier. Keep the columns on the quay.
          for (let u = -66; u <= 78; u += 12) {
            for (const t of [-12, u > -26 && u < 56 ? 13 : 0]) {
              const base = V(x + u * cos + t * sin, -.3, z + t * cos - u * sin);
              rod(scene, zinc, base, base.clone().setY(4.25), .65, .65, 10);
            }
          }
          // Stepped roof along the spine, with the highest plant just west of centre.
          part(mix(zinc, slate, .3), 157, 1.8, 9, 0, top + .9, -3);
          part(zinc, 30, 5.2, 7, -6, top + 2.6, -2);
          for (const u of [-19, -13, -7]) {
            part(steel, 4.8, 5.2, 5, u, 20.6, -2);
            part(millo, 4.9, 1, 5.1, u, 23.7, -2);
          }
        } else if (name === 'cetacei') {
          part(glass, length, 3.5, 8, 0, top + 1.75, 9);
          part(steel, length, .25, 8.5, 0, top + 3.5, 9);
          for (let i = 0; i < 4; i++) part(mix(sea, blue, .4), length / 4 - 1, .15, 13, (i - 1.5) * length / 4, top, -6);
          part(glass, 37, 8, 6, length / 2 - 18.5, top + 4, 3);
          part(zinc, 10, 11.8, 24, 27, top + 5.9, 0);
          part(steel, 4, 11.8, 6, length / 2 - 2, top + 5.9, 9);
        } else if (name === 'nave') {
          part(steel, length - 13, .45, depth - 1, 4, top + .2, 0);
          part(glass, length - 21, 3.2, depth - 6, 5, top + 1.9, 0);
          part(paper, length - 18, .4, depth - 4, 5, top + 3.7, 0);
        } else {
          const cotton = name === 'magazzini';
          const span = cotton ? depth / 2 : depth, rise = (cotton ? 21 : 20.3) - top;
          const run = cotton ? length : length - 20;
          const profile = new T.Shape([V2(-span / 2, 0), V2(0, rise), V2(span / 2, 0)]);
          const roof = new T.ExtrudeGeometry(profile, { depth: run, bevelEnabled: false });
          roof.translate(0, 0, -run / 2);
          for (const t of cotton ? [-span / 2, span / 2] : [0]) {
            mesh(scene, roof, cotton ? mix(clay, stone, .22) : zinc, x + t * sin, top, z + t * cos).rotation.y = yaw + Math.PI / 2;
          }
          part(mix(clay, ink, .42), length + .4, .34, depth + .4, 0, top - .15, 0);
          if (!cotton) {
            part(glass, length - 20, 2.7, depth + .3, 0, top - 1.9, 0);
            for (let u = -49; u <= 49; u += 3.5) part(slate, .14, 2.9, depth + .4, u, top - 1.9, 0);
          }
          const bays = cotton ? 90 : 24;
          const floors = cotton ? [6.6, 10.5, 14.5] : [7.2, 11];
          const ends = cotton ? 6 : 3;
          for (let i = 0; i < ends; i++) {
            const t = depth * ((i + .5) / ends - .5);
            part(glass, length + .35, 3.8, 2.6, 0, 1.9, t);
            for (const v of floors) part(slate, length + .35, 2, 1.45, 0, v, t);
          }
          for (let i = 0; i < bays; i++) {
            const u = length * ((i + .5) / bays - .5);
            const door = i % 3 === 1;
            part(glass, door ? 2.7 : 1.6, door ? 3.9 : 2.5, depth + .25, u, door ? 1.95 : 2.4, 0);
            for (const v of floors) {
              part(slate, 1.45, cotton ? 2.25 : 1.85, depth + .25, u, v, 0);
              part(stone, 1.75, .16, depth + .45, u, v - (cotton ? 1.15 : .96), 0);
            }
            if (cotton && i % 9 === 4) {
              for (const v of [5, 9, 13]) part(slate, 3.4, .24, depth + 2.6, u, v, 0);
            }
          }
        }
      }

      // OpenStreetMap footprints, merged into one mesh.
      const walls = [mix(gold, paper, .52), mix(signal, paper, .6), mix(mix(signal, gold, .5), paper, .5),
        mix(paper, gold, .2), mix(clay, paper, .32), mix(gold, clay, .3), mix(paper, stone, .35)]
        .map(c => linear(mix(c, stone, .18)));
      const roofs = [linear(roofTint), linear(mix(slate, paper, .24)), linear(mix(clay, paper, .2))];
      const special = [null, linear(steel), linear(mix(paper, stone, .4)), linear(mix(steel, slate, .3)), null, linear(slate)];
      const harbour = [mix(paper, stone, .3), mix(mix(clay, paper, .5), stone, .2), mix(gold, paper, .62), mix(steel, stone, .45)].map(linear);
      const P = [], N = [], C = [], F = [], I = [];
      const vert = (x, y, z, nx, ny, nz, c, u, v, top, kind) => {
        P.push(x, y, z); N.push(nx, ny, nz); C.push(c.r, c.g, c.b); F.push(u, v, top, kind);
        return P.length / 3 - 1;
      };
      // Emit a triangle wound so that it faces along the given normal.
      function tri(a, b, c, nx, ny, nz) {
        const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2];
        const vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2];
        const dot = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz;
        if (dot < 0) I.push(a, c, b); else I.push(a, b, c);
      }
      const data = new Int16Array(bytes(city.buildings));
      const occupied = new Set();
      for (let b = 0, k = 1; b < data[0]; b++) {
        const n = data[k], kind = data[k + 1], bottom = data[k + 2] / 10, top = data[k + 3] / 10;
        k += 4;
        const pts = [];
        for (let j = 0; j < n; j++, k += 2) pts.push([data[k] / 4, data[k + 1] / 4]);
        let area = 0, cx = 0, cz = 0;
        pts.forEach(([x, z], j) => {
          const [x2, z2] = pts[(j + 1) % n];
          area += x * z2 - x2 * z;
          cx += x / n;
          cz += z / n;
        });
        occupied.add(Math.round(cx / 90) + ',' + Math.round(cz / 90));
        const out = area > 0 ? 1 : -1;
        const site = city.details?.[b], aquarium = site?.[0] === 'acquario';
        const holes = city.courtyards?.[b] || [];
        if (site) waterfront(site, top);
        const r = hash(b + 1);
        const wall = site ? linear(cladding[site[0]]) : kind === 4 ? harbour[Math.floor(r * harbour.length)] : special[kind] || walls[Math.floor(r * walls.length)];
        const roof = site ? linear(zinc) : kind === 5 ? linear(mix(stone, clay, .36)) : kind === 4 ? linear(mix(stone, ink, .22))
          : kind ? special[kind] : roofs[Math.floor(hash(b + 7) * roofs.length)];
        const low = kind === 1 ? top - .5 : bottom, height = top - low;
        const mark = site || kind === 1 || kind === 5 ? -1 : height;
        let u = 0;
        // Inner rings run the opposite way, so the same normals face into the courtyard.
        for (const ring of [pts, ...holes]) for (let j = 0; j < ring.length; j++) {
          const [ax, az] = ring[j], [bx, bz] = ring[(j + 1) % ring.length];
          const len = Math.hypot(bx - ax, bz - az);
          if (len < .01) continue;
          const nx = out * (bz - az) / len, nz = -out * (bx - ax) / len;
          if (aquarium && len > 4) {
            const count = Math.ceil(len / 2.3);
            for (let i = 0; i < count; i++) {
              const t = (i + .5) / count;
              block(steel, .19, height, .25, ax + t * (bx - ax), low + height / 2, az + t * (bz - az), Math.atan2(az - bz, bx - ax));
            }
          }
          const v0 = vert(ax, low, az, nx, 0, nz, wall, u, 0, mark, kind);
          const v1 = vert(bx, low, bz, nx, 0, nz, wall, u + len, 0, mark, kind);
          const v2 = vert(bx, top, bz, nx, 0, nz, wall, u + len, height, mark, kind);
          const v3 = vert(ax, top, az, nx, 0, nz, wall, u, height, mark, kind);
          tri(v0, v1, v2, nx, 0, nz);
          tri(v0, v2, v3, nx, 0, nz);
          u += len;
        }
        // Small blocks get a low hipped roof when their outline is visible from its centre.
        const star = pts.every(([ax, az], j) => {
          const [bx, bz] = pts[(j + 1) % n];
          return out * ((bx - ax) * (cz - az) - (bz - az) * (cx - ax)) > 0;
        });
        const span = Math.abs(area) / 2;
        if (!kind && !holes.length && n <= 10 && star && span < 900) {
          const ridgeY = top + Math.min(3.2, .2 * Math.sqrt(span));
          for (let j = 0; j < n; j++) {
            const [ax, az] = pts[j], [bx, bz] = pts[(j + 1) % n];
            const normal = V(bx - ax, 0, bz - az).cross(V(cx - ax, ridgeY - top, cz - az)).normalize();
            if (normal.y < 0) normal.negate();
            const a = vert(ax, top, az, normal.x, normal.y, normal.z, roof, 0, -1, -1, kind);
            const c = vert(bx, top, bz, normal.x, normal.y, normal.z, roof, 0, -1, -1, kind);
            const apex = vert(cx, ridgeY, cz, normal.x, normal.y, normal.z, roof, 0, -1, -1, kind);
            tri(a, c, apex, normal.x, normal.y, normal.z);
          }
        } else {
          const contour = ring => ring.map(([x, z]) => V2(x, z));
          const faces = T.ShapeUtils.triangulateShape(contour(pts), holes.map(contour));
          const vertices = holes.length ? pts.concat(...holes) : pts;
          for (const [y, sign] of kind === 1 || aquarium ? [[top, 1], [low, -1]] : [[top, 1]]) {
            const base = P.length / 3;
            for (const [x, z] of vertices) vert(x, y, z, 0, sign, 0, roof, 0, -1, -1, kind);
            for (const [a, b2, c] of faces) tri(base + a, base + b2, base + c, 0, sign, 0);
          }
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      g.setAttribute('facade', new T.Float32BufferAttribute(F, 4));
      g.setIndex(I);
      mesh(scene, g, facade(false));

      // First upper window past the white corner facing the Bigo on the way to La Lanterna.
      const flag = new T.Group();
      flag.position.set(-103.31, 7, -92.61);
      flag.rotation.y = .82;
      scene.add(flag);
      block(steel, 2.04, .15, .38, -103.18, 6.94, -92.65, 1.873);
      const pole = V(.62, 2.8, .82);
      rod(flag, steel, V(0, 0, 0), pole, .055, .04);
      const canvas = document.createElement('canvas');
      canvas.width = 384;
      canvas.height = 256;
      paintGenoaFlag(canvas.getContext('2d'), canvas.width, canvas.height);
      const map = new T.CanvasTexture(canvas);
      map.encoding = T.sRGBEncoding;
      const cloth = new T.PlaneGeometry(1, 1, 24, 8);
      const vertices = cloth.attributes.position, folds = [];
      for (let i = 0; i < vertices.count; i++) {
        const u = vertices.getX(i) + .5, v = vertices.getY(i) + .5;
        const hoist = .15 + .78 * v, wave = 12 * u + 1.5 * v;
        vertices.setXYZ(i, pole.x * hoist + 3.3 * u,
          pole.y * hoist - .36 * u - .16 * Math.sin(Math.PI * u),
          pole.z * hoist + .24 * u * Math.sin(wave));
        const shade = 1 + .32 * Math.cos(wave);
        folds.push(shade, shade, shade);
      }
      cloth.setAttribute('color', new T.Float32BufferAttribute(folds, 3));
      mesh(flag, cloth, new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide }));

      // Banano Tsunami: an open terrace on the mapped hull, facing Ponte Embriaco.
      if (city.pins.banano) {
        const [x, y, z] = city.pins.banano;
        const yaw = .07, cos = Math.cos(yaw), sin = Math.sin(yaw);
        const deck = (tint, w, h, d, u, v, t) =>
          block(tint, w, h, d, x + u * cos + t * sin, y + v, z + t * cos - u * sin, yaw);
        for (const side of [-1, 1]) {
          deck(slate, .09, .09, 15.4, side * 7.8, 1, 0);
          deck(slate, 6.8, .09, .09, side * 4.4, 1, 7.7);
          for (let i = -3; i <= 3; i++) {
            deck(slate, .08, 1, .08, side * 7.8, .5, i * 2.55);
            if (i || side < 0) deck(slate, .08, 1, .08, i * 2.6, .5, side * 7.7);
          }
        }
        deck(slate, 15.6, .09, .09, 0, 1, -7.7);
        deck(paper, 12, .18, 5.3, 0, 3.1, -4.1);
        for (const u of [-5.8, 0, 5.8]) {
          for (const t of [-6.5, -1.7]) deck(steel, .15, 3.1, .15, u, 1.55, t);
        }
        const shade = new T.ConeGeometry(2, .65, 8);
        for (const u of [-4.6, 4.6]) {
          for (const t of [1.1, 5.4]) {
            deck(steel, .1, 2.6, .1, u, 1.3, t);
            mesh(scene, shade, paper, x + u * cos + t * sin, y + 2.8, z + t * cos - u * sin);
          }
        }
        // The landing is half a metre above the pontoon deck.
        const bridge = new T.Group();
        bridge.position.set(x + 8.7 * sin, y + .25, z + 8.7 * cos);
        bridge.rotation.set(-Math.atan2(.5, 2.5), yaw, 0, 'YXZ');
        scene.add(bridge);
        box(bridge, stone, 2, .15, 2.55, 0, -.06, 0);
        for (const side of [-1, 1]) {
          box(bridge, slate, .08, .08, 2.55, side, 1, 0);
          for (const t of [-1.2, 1.2]) box(bridge, slate, .08, 1, .08, side, .5, t);
        }
      }

      // Beyond the mapped centre, generic blocks follow the contours of the inhabited hillsides.
      // They suggest the density of the city; they are not individual buildings.
      const mask = new Uint8Array(bytes(city.fill));
      const spots = [];
      const at = (r, c) => near.raw[T.MathUtils.clamp(r, 0, near.n - 1) * near.n + T.MathUtils.clamp(c, 0, near.n - 1)] / 10;
      for (let r = 1; r < near.n - 1; r++) {
        for (let c = 1; c < near.n - 1; c++) {
          const i = r * near.n + c;
          if (!(mask[i >> 3] >> (7 - (i & 7)) & 1)) continue;
          const y = at(r, c), e = y + 6;
          if (hash(i * 3 + 1) > .66 * (1 - smooth(120, 300, e))) continue;
          const x = -near.half + c * near.step + (hash(i * 3 + 2) - .5) * 10;
          const z = -near.half + r * near.step + (hash(i * 3 + 3) - .5) * 10;
          if (occupied.has(Math.round(x / 90) + ',' + Math.round(z / 90))) continue;
          const gx = at(r, c + 1) - at(r, c - 1), gz = at(r + 1, c) - at(r - 1, c);
          const slope = Math.hypot(gx, gz) / (2 * near.step);
          const tall = e > 140 ? 7 + hash(i + 5) * 9 : 10 + hash(i + 5) * 19;
          const bottom = Math.max(y, 0) - 2 - slope * 9;
          spots.push([x, z, 13 + hash(i + 6) * 14, 9 + hash(i + 7) * 6, bottom, Math.max(y, 0) + tall, Math.atan2(gx, gz) || hash(i) * 3, walls[Math.floor(hash(i + 8) * walls.length)]]);
        }
      }
      const unit = new T.BoxGeometry();
      unit.translate(0, .5, 0);
      const fill = new T.InstancedMesh(unit, facade(true), spots.length);
      spots.forEach(([x, z, w, d, bottom, top, yaw, tint], i) => {
        transform.position.set(x, bottom, z);
        transform.scale.set(w, top - bottom, d);
        transform.rotation.set(0, yaw, 0);
        transform.updateMatrix();
        fill.setMatrixAt(i, transform.matrix);
        fill.setColorAt(i, tint);
      });
      scene.add(fill);

      // Elevated roads, chiefly the Sopraelevata Aldo Moro behind the Porto Antico.
      const deck = mix(stone, ink, .3), pier = mix(stone, ink, .18);
      for (const [width, ...p] of city.bridges) {
        let travelled = 0;
        for (let i = 3; i < p.length; i += 3) {
          const [x0, y0, z0, x1, y1, z1] = p.slice(i - 3, i + 3);
          const len = Math.hypot(x1 - x0, z1 - z0);
          if (len < .05) continue;
          const yaw = Math.atan2(x1 - x0, z1 - z0);
          block(deck, width, .9, len + .3, (x0 + x1) / 2, (y0 + y1) / 2 - .45, (z0 + z1) / 2, yaw);
          block(paper, .3, .9, len + .3, (x0 + x1) / 2 + Math.cos(yaw) * width / 2, (y0 + y1) / 2 + .3, (z0 + z1) / 2 - Math.sin(yaw) * width / 2, yaw);
          for (travelled += len; travelled > 27; travelled -= 27) {
            const t = 1 - (travelled - 27) / len;
            const y = y0 + (y1 - y0) * t;
            block(pier, Math.min(width * .55, 6), 14, 1.6, x0 + (x1 - x0) * t, y - 7.9, z0 + (z1 - z0) * t, yaw);
          }
        }
      }

      // La Lanterna on its rock: 40 m pedestal and 77 m tower, per the Lanterna story.
      // Tier widths and the crenellations are drawn from photographs, not measured.
      const [lx, , lz] = city.pins.lanterna;
      const light = new T.Group();
      light.position.set(lx, 0, lz);
      scene.add(light);
      const masonry = mix(paper, stone, .3);
      mesh(light, new T.CylinderGeometry(17, 25, 40, 11), mix(stone, ink, .38), 0, 14, 0);
      function tier(w, y0, h) {
        box(light, masonry, w, h, w, 0, y0 + h / 2, 0);
        box(light, mix(masonry, ink, .12), w + 2, .9, w + 2, 0, y0 + h + .45, 0);
        for (let s = 0; s < 4; s++) {
          for (let j = 0; j < 6; j++) {
            const along = -w / 2 - .5 + (j + .5) * (w + 1) / 6, edge = w / 2 + .6;
            const [x, z] = [[along, edge], [edge, -along], [-along, -edge], [-edge, along]][s];
            box(light, masonry, .9, 1.5, .9, x, y0 + h + 1.65, z);
          }
        }
        for (let j = 0; j < 4; j++) box(light, mix(masonry, ink, .5), .3, 2.4, 1.1, w / 2 + .02, y0 + 6 + j * h / 4.5, 0);
      }
      tier(14, 34, 36);
      tier(11.5, 70.9, 33.95);
      const glassTint = mix(blue, paper, .55);
      mesh(light, new T.CylinderGeometry(3, 3, 4.6, 16), glassTint, 0, 107.6, 0);
      mesh(light, new T.SphereGeometry(3.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mix(clay, green, .45), 0, 109.9, 0);
      rod(light, slate, V(0, 113, 0), V(0, 116, 0), .12, .05);

      // The Biosfera's mapped diameter is 20 m, but only 15.2 m rises above the deck.
      const [bx, , bz] = city.pins.biosfera;
      const centreY = 15.2 - 10, arc = Math.acos(-centreY / 10);
      const sphere = new T.MeshPhongMaterial({ color: linear(glassTint), specular: linear(paper), shininess: 90,
        transparent: true, opacity: .34, depthWrite: false, side: T.DoubleSide });
      mesh(scene, new T.SphereGeometry(10, 36, 20, 0, 2 * Math.PI, 0, arc), sphere, bx, centreY, bz);
      const lines = [];
      for (let j = 0; j < 12; j++) {
        const a = j * Math.PI / 6;
        for (let s = 0; s < 18; s++) {
          for (const t of [s, s + 1]) {
            const p = t * arc / 18;
            lines.push(bx + 10 * Math.sin(p) * Math.cos(a), centreY + 10 * Math.cos(p), bz + 10 * Math.sin(p) * Math.sin(a));
          }
        }
      }
      for (let s = 1; s < 6; s++) {
        const p = s * arc / 5, rr = 10 * Math.sin(p), y = centreY + 10 * Math.cos(p);
        for (let j = 0; j < 36; j++) {
          for (const t of [j, j + 1]) lines.push(bx + rr * Math.cos(t * Math.PI / 18), y, bz + rr * Math.sin(t * Math.PI / 18));
        }
      }
      const net = new T.BufferGeometry();
      net.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
      scene.add(new T.LineSegments(net, new T.LineBasicMaterial({ color: linear(steel) })));
      mesh(scene, new T.CylinderGeometry(8.6, 8.6, 2.4, 36), slate, bx, -1.16, bz);
    }
  };
})(Bigo, THREE);
