'use strict';

// The Darsena round S 518, in the hull frame of form.js: x along the boat (bow to the south-east),
// z towards the Calata De Mari quay, y up from the sea. With data/city.js loaded, the surroundings
// are Genoa as mapped in OpenStreetMap, with heights from the Comune di Genova survey and LiDAR and
// hills from Terrarium elevation (tools/bake_city.py). Adapted from the Bigo story's port.js.
(function (S, T) {
  S.darsena = function (scene, pal) {
    const F = S.form, city = S.city;
    const { mix, paper, ink, blue, gold, signal, slate, steel, stone } = pal;
    const green = pal.green, wood = pal.wood;
    const clay = mix(mix(signal, gold, .38), ink, .23);
    const linear = tint => tint.clone().convertSRGBToLinear();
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
    // Static repetitions (railings, bollards and piers) share a single draw call.
    const blocks = [], cabins = [], wheels = [];
    const block = (tint, w, h, d, x, y, z, yaw = 0, list = blocks) => list.push({ tint, w, h, d, x, y, z, yaw });
    // A box of length w from (ax, az) to (bx, bz).
    const beam = (tint, ax, az, bx, bz, h, d, y) =>
      block(tint, Math.hypot(bx - ax, bz - az), h, d, (ax + bx) / 2, y, (az + bz) / 2, Math.atan2(az - bz, bx - ax));
    let seed = 518;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const hash = n => {
      const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    const smooth = (a, b, t) => (t = T.MathUtils.clamp((t - a) / (b - a), 0, 1)) * t * (3 - 2 * t);
    const bytes = text => {
      const binary = atob(text), out = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
      return out.buffer;
    };

    const QUAY = city ? city.quay.top : F.quay.top;
    const FACE = city ? city.quay.face : F.quay.face;
    const HEAD = city ? city.quay.head : -60;
    const landing = city ? city.quay.landing : null;
    const notch = city ? city.quay.notch : null;

    // Sky and haze: the far city fades into the horizon colour.
    const horizon = mix(paper, blue, .105);
    const reach = city ? 14000 : 720;
    scene.background = linear(horizon);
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
    // Late-afternoon light from the west, as in the 2026 photograph.
    sun.position.set(-110, 95, -60);
    scene.add(sun);

    // Keep the surface at the museum waterline. Two drifting scales of filtered noise
    // disturb the reflection and project the same light pattern onto submerged surfaces.
    const sea = mix(mix(blue, green, .55), slate, .32);
    const deep = mix(sea, slate, .62);
    const noise = new Uint8Array(128 * 128 * 4);
    for (let i = 0; i < noise.length; i++) noise[i] = hash(i) * 255;
    const texture = new T.DataTexture(noise, 128, 128);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.generateMipmaps = true;
    texture.minFilter = T.LinearMipmapLinearFilter;
    texture.magFilter = T.LinearFilter;
    texture.needsUpdate = true;
    const passageBounds = new T.Vector4(0, 0, 0, 0);
    const waterUniforms = {
      uNoise: { value: texture }, uTime: { value: 0 }, uDive: { value: 0 }, uPassage: { value: passageBounds },
      uSea: { value: linear(sea) }, uDeep: { value: linear(deep) },
      uSky: { value: linear(mix(horizon, blue, .34)) }, uSun: { value: sun.position.clone().normalize() },
    };
    function harbourShader(mat, key, shading) {
      mat.customProgramCacheKey = () => 'darsena-' + key;
      mat.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, waterUniforms);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vPort;')
          .replace('#include <project_vertex>', `#include <project_vertex>
            vec4 localPoint = vec4(transformed, 1.);
            #ifdef USE_INSTANCING
              localPoint = instanceMatrix * localPoint;
            #endif
            vPort = (modelMatrix * localPoint).xyz;`);
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
            varying vec3 vPort;
            uniform sampler2D uNoise;
            uniform float uTime, uDive;
            uniform vec4 uPassage;
            uniform vec3 uSea, uDeep, uSky, uSun;
            vec3 swell(vec2 p) {
              vec2 t = vec2(.002, -.0014) * uTime;
              vec3 a = texture2D(uNoise, p * vec2(.009, .023) + t).rgb;
              vec3 b = texture2D(uNoise, mat2(.031, .014, -.027, .057) * p - t.yx).rgb;
              return a + .55 * b - .775;
            }`)
          .replace('#include <envmap_fragment>', `#include <envmap_fragment>\n${shading}`);
      };
    }
    const submerged = `
      if (vPort.y < 0.) {
        float depth = -vPort.y;
        vec2 p = vPort.xz + uSun.xz * depth;
        vec3 light = swell(p * .58);
        float lace = 1. - smoothstep(.012, .10, abs(light.z + .23 * light.x));
        float glow = (.035 + .16 * lace) * (.65 + light.y) * exp(-.095 * depth);
        outgoingLight = mix(outgoingLight * vec3(.64, .91, .98), uDeep, .15 + .45 * smoothstep(0., 9., depth));
        outgoingLight += (uSea + outgoingLight) * glow;
      }`;
    function lightHull(group) {
      const mats = new Set();
      group.traverse(o => { if (o.isMesh) mats.add(o.material); });
      for (const mat of mats) harbourShader(mat, 'hull', submerged + `
        outgoingLight *= 1. - uDive * .46 * smoothstep(0., 3.5, -vPort.y);`);
    }
    const reachSea = city ? 20000 : 450;
    const seaGeometry = new T.PlaneGeometry(2 * reachSea, 2 * reachSea);
    seaGeometry.rotateX(-Math.PI / 2);
    const waterMaterial = new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, fog: false });
    harbourShader(waterMaterial, 'water', `
      vec3 eye = normalize(cameraPosition - vPort);
      vec3 wave = swell(vPort.xz) + .38 * swell(vPort.xz * 3.6);
      vec3 normalWater = normalize(vec3(.18 * wave.x, 1., .26 * wave.y));
      float facing = min(1., abs(dot(eye, normalWater)));
      float fresnel = pow(1. - facing, 4.);
      vec3 reflectDir = reflect(-eye, normalWater);
      float glint = pow(max(0., dot(reflectDir, uSun)), 150.);
      vec3 surface = mix(uDeep, uSea, .64 + .43 * wave.z);
      surface = mix(surface, uSky, .012 + .26 * fresnel) + uSky * glint;
      float boat = length(vec2(max(0., abs(vPort.x) - 24.), vPort.z));
      surface *= .52 + .48 * smoothstep(3., 10., boat + wave.z);
      surface = mix(surface, uSky, smoothstep(450., 3200., distance(cameraPosition, vPort)));
      // Looking up through water, grazing rays reflect the basin rather than the city.
      float windowLight = smoothstep(.51, .78, facing);
      vec3 underside = mix(uDeep, uSea, .4 + .55 * wave.z + .42 * reflectDir.y);
      underside += uSky * (.024 + .39 * windowLight + .39 * facing * facing);
      underside += uSea * smoothstep(.24, .67, wave.x + wave.y * .34) * 1.15;
      outgoingLight = mix(surface, underside, uDive);
      // Retain a band of transmission towards the boat so the labelled fittings stay visible.
      float through = 1. - smoothstep(8., 19., boat);
      diffuseColor.a = mix(opacity, .96 - .37 * windowLight - .48 * through, uDive);`);
    const water = mesh(scene, seaGeometry, waterMaterial);
    water.renderOrder = 4;
    const bedY = -9;
    const bedGeometry = new T.PlaneGeometry(600, 600);
    bedGeometry.rotateX(-Math.PI / 2);
    const bed = new T.MeshLambertMaterial({ color: linear(mix(stone, deep, .5)) });
    harbourShader(bed, 'bed', submerged + `
      vec2 silt = texture2D(uNoise, vPort.xz * .037).rg;
      float shade = 1. - smoothstep(2., 7., length(vec2(max(abs(vPort.x - 6.) - 25., 0.), vPort.z - 4.)));
      outgoingLight *= (.49 + .23 * silt.x + .24 * silt.y) * (1. - .68 * shade);
      outgoingLight += uSea * .28 * smoothstep(5., 36., distance(vPort, cameraPosition));`);
    mesh(scene, bedGeometry, bed).position.y = bedY;

    const land = new T.Group(), buildings = new T.Group();
    scene.add(land, buildings);
    const transform = new T.Object3D();

    // Land plates: the quays and the flat waterfront, extruded down past the sea floor of the Darsena.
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
      g.translate(0, QUAY - depth, 0);
      return mesh(land, g, mat);
    }
    const quayMaterial = new T.MeshLambertMaterial({ color: linear(stone), side: T.DoubleSide });
    harbourShader(quayMaterial, 'quay', submerged + `
      if (vPort.y < .3) {
        outgoingLight = mix(uDeep, outgoingLight, .1 + .27 * smoothstep(-6., .3, vPort.y));
        outgoingLight += uSea * (.12 + .6 * smoothstep(-8., 0., vPort.y));
      } else if (uPassage.w > 0.) {
        vec2 p = vPort.xz;
        float cover = smoothstep(uPassage.z - 1., uPassage.z + 1., p.y)
          * (1. - smoothstep(uPassage.w - .8, uPassage.w + 1., p.y));
        float approach = smoothstep(uPassage.x - 1., uPassage.x, p.x)
          * (1. - smoothstep(uPassage.y, uPassage.y + 1., p.x));
        float paving = texture2D(uNoise, p * .009).r;
        float street = smoothstep(uPassage.w, uPassage.w + 1., p.y) * (1. - smoothstep(55., 56., p.y))
          * smoothstep(-82., -80., p.x) * (1. - smoothstep(78., 80., p.x));
        float arcade = smoothstep(12., 16., p.y) * (1. - smoothstep(17., 18., p.y))
          * smoothstep(uPassage.y, uPassage.y + 1., p.x) * (1. - smoothstep(81., 83., p.x));
        outgoingLight *= (.94 + .11 * paving) * (1. - .64 * cover * approach) * (1. - .49 * street - .38 * arcade);
      }`);
    const nearLand = city ? city.land : [[[-400, FACE, 400, FACE, 400, 300, -400, 300]]];
    plate(nearLand, QUAY - bedY + .5, quayMaterial);

    // Walkable outline and ground height for the walker.
    const walk = city ? {
      polygon: city.walk.polygon, height: QUAY, start: city.walk.start, gangways: city.walk.gangways,
    } : {
      polygon: [[-70, +(FACE + .3).toFixed(2)], [80, +(FACE + .3).toFixed(2)], [80, 13], [-70, 13]], height: QUAY, start: [-70 + 6, 9.5],
      gangways: { aft: [-16, FACE + .45], forward: [11.5, FACE + .45] },
    };
    const inRings = (rings, x, z) => {
      let inside = false;
      for (const r of rings) {
        for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
          const xi = r[i], zi = r[i + 1], xj = r[j], zj = r[j + 1];
          if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
        }
      }
      return inside;
    };
    function ground(x, z) {
      if (landing && x >= landing[0] && x <= landing[1] && z >= landing[2] && z <= landing[3] + .05) return landing[4];
      return nearLand.some(rings => inRings(rings, x, z)) ? QUAY : 0;
    }

    // Quay furniture: the edge railing along the boat, bollards and the joints of the paving.
    const rail = mix(steel, slate, .45), bollard = mix(slate, ink, .3);
    function railing(ax, az, bx, bz, y, h = 1.05, gaps = []) {
      const len = Math.hypot(bx - ax, bz - az), count = Math.max(1, Math.round(len / 1.6));
      const at = t => [ax + (bx - ax) * t, az + (bz - az) * t];
      let open = null;
      const cut = t => gaps.some(([g0, g1]) => {
        const [x] = at(t);
        return x > g0 && x < g1;
      });
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        if (cut(t)) continue;
        const [x, z] = at(t);
        block(rail, .06, h, .06, x, y + h / 2, z);
      }
      // Top and middle rails, broken at the gaps.
      const segments = [];
      for (let i = 0; i < 64; i++) {
        const t0 = i / 64, t1 = (i + 1) / 64, blocked = cut((t0 + t1) / 2);
        if (!blocked && open === null) open = t0;
        if ((blocked || i === 63) && open !== null) {
          segments.push([open, blocked ? t0 : t1]);
          open = null;
        }
      }
      for (const [t0, t1] of segments) {
        const [x0, z0] = at(t0), [x1, z1] = at(t1);
        beam(rail, x0, z0, x1, z1, .05, .06, y + h);
        beam(rail, x0, z0, x1, z1, .03, .04, y + h * .5);
      }
    }
    const gangGaps = F.gangways.map(g => [g.from - .25, g.to + .25]);
    if (city) {
      railing(landing[1], FACE + .12, 80, FACE + .12, QUAY, 1.05, gangGaps);
      railing(landing[0], FACE + .12, landing[1], FACE + .12, landing[4], 1.05, gangGaps);
      railing(notch[0] + .12, notch[3] + .12, notch[1], notch[3] + .12, QUAY);
      railing(HEAD - .12, -60, HEAD - .12, notch[3] + .12, QUAY);
      // The landing deck on piles under the stern gangway, half a step below the quay.
      const [x0, x1, z0, z1, top] = landing;
      block(wood, x1 - x0, .28, z1 - z0, (x0 + x1) / 2, top - .14, (z0 + z1) / 2);
      for (let x = x0 + .4; x <= x1; x += 2.2) {
        for (const z of [z0 + .3, (z0 + z1) / 2, z1 - .2]) block(mix(wood, ink, .4), .3, top - bedY, .3, x, (top + bedY) / 2, z);
      }
      for (let x = x0 + .3; x < x1; x += .36) block(mix(wood, ink, .18), .05, .02, z1 - z0, x, top + .01, (z0 + z1) / 2);
      block(stone, x1 - x0, QUAY - top, .4, (x0 + x1) / 2, (QUAY + top) / 2, z1 + .2);
      for (let x = 20; x <= 78; x += 9.5) {
        block(bollard, .38, .5, .38, x, QUAY + .25, FACE + .55);
        block(bollard, .56, .1, .5, x, QUAY + .55, FACE + .55);
      }
      for (let x = -14; x < 82; x += 1.2) block(mix(stone, ink, .2), .02, .012, 7.8, x, QUAY + .006, FACE + 4.1);
      for (let z = FACE + .6; z < 14; z += 1.2) block(mix(stone, ink, .2), 96, .012, .02, 33, QUAY + .006, z);
    } else {
      railing(-70, FACE + .12, 80, FACE + .12, QUAY, 1.05, gangGaps);
    }

    // The yellow oil boom, about 3.5 m off the port side and round both ends to the quay.
    const offset = 3.5, boom = [];
    boom.push(V(HEAD + .4, 0, Math.min(FACE - 1, 3)), V(Math.max(HEAD + .9, F.stern - 1), 0, -(S.radius(F.stern + 2) + offset)));
    for (let x = F.stern + 3; x <= F.bow - 3; x += 3) boom.push(V(x, 0, -(S.radius(x) + offset)));
    boom.push(V(F.bow + offset * .6, 0, -offset * .8), V(F.bow + offset, 0, 1.5), V(F.bow + offset, 0, FACE - .2));
    const boomCurve = new T.CatmullRomCurve3(boom);
    const floats = Math.round(boomCurve.getLength() / .62);
    const floatGeometry = new T.CylinderGeometry(.2, .2, .52, 10);
    floatGeometry.rotateZ(Math.PI / 2);
    const boomMesh = new T.InstancedMesh(floatGeometry, material(gold), floats);
    harbourShader(boomMesh.material, 'boom', 'outgoingLight = mix(outgoingLight, uSea, uDive * .82);');
    for (let i = 0; i < floats; i++) {
      const t = (i + .5) / floats, p = boomCurve.getPointAt(t), d = boomCurve.getTangentAt(t);
      transform.position.set(p.x, .06, p.z);
      transform.scale.set(1, 1, 1);
      transform.rotation.set(0, Math.atan2(-d.z, d.x), 0);
      transform.updateMatrix();
      boomMesh.setMatrixAt(i, transform.matrix);
    }
    scene.add(boomMesh);
    const boomLine = new T.TubeGeometry(boomCurve, 220, .04, 5, false);
    const rope = mesh(scene, boomLine, mix(gold, ink, .35), 0, .02, 0);
    harbourShader(rope.material, 'rope', 'outgoingLight = mix(outgoingLight, uSea, uDive * .82);');

    const pins = {};
    let residenceMesh = null;
    if (city) genoa();
    else schematic();

    function batch(geometry, instances) {
      const group = new T.InstancedMesh(geometry, new T.MeshLambertMaterial(), instances.length);
      if (instances === blocks) harbourShader(group.material, 'quay-fittings', submerged);
      instances.forEach(({ tint, w, h, d, x, y, z, yaw }, i) => {
        transform.position.set(x, y, z);
        transform.scale.set(w, h, d);
        transform.rotation.set(0, yaw, 0);
        transform.updateMatrix();
        group.setMatrixAt(i, transform.matrix);
        group.setColorAt(i, linear(tint));
      });
      scene.add(group);
    }
    batch(cube, blocks);
    if (cabins.length) {
      const cabin = cube.clone(), pos = cabin.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        if (pos.getY(i) > 0) pos.setXYZ(i, pos.getX(i) * .67, .5, pos.getZ(i) * .83);
      }
      cabin.computeVertexNormals();
      batch(cabin, cabins);
      batch(new T.CylinderGeometry(.5, .5, 1, 12).rotateX(Math.PI / 2), wheels);
    }

    const [sx, sz] = walk.start, [gx, gz] = walk.gangways.aft;
    pins.start = V(sx, ground(sx, sz) + 1.7, sz);
    pins.gangway = V(gx, ground(gx, gz) + 1.4, gz);

    const air = scene.fog, waterFog = new T.FogExp2(linear(deep));
    function setWater(height, clear, time) {
      const dive = clear ? smooth(0, 1.35, -height) : 0;
      waterUniforms.uTime.value = time;
      waterUniforms.uDive.value = dive;
      waterMaterial.opacity = clear ? .16 : 1;
      waterMaterial.depthWrite = !clear;
      waterFog.density = air.density + dive * .021;
      waterFog.color.copy(air.color).lerp(deep, dive);
      scene.fog = dive ? waterFog : air;
    }

    return {
      V, mesh, box, rod, material, water, setWater, lightHull, land, buildings, walk, pins, ground,
      residence: residenceMesh,
    };

    // Without the baked city: a plain quay and a white block behind the boat.
    function schematic() {
      box(buildings, mix(paper, stone, .2), 125, 17.7 - QUAY, 20, 20, (17.7 + QUAY) / 2, 26);
      pins.residence = V(20, 19, 26);
      pins.galata = V(-90, 30, -30);
      pins.lanterna = V(-740, 110, 1670);
      pins.bigo = V(516, 40, 322);
      pins.oldCity = V(850, 60, 218);
    }

    function genoa() {
      const farTint = mix(stone, ink, .06);
      plate(city.far, 3, material(farTint));
      const q10 = Math.round(QUAY * 10);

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
            let y = raw[i] / 10 - QUAY;
            // Ease the lowest slopes under the plates so they do not flicker against them.
            if (y > -1) y -= .6 * Math.exp(-y / 3);
            position.set([-half + c * step, y + QUAY, -half + r * step], 3 * i);
            const e = y + 6;
            tint.copy(mix(groundTint, urban, smooth(-2, 12, e))).lerp(scrub, smooth(110, 330, e) * .9).lerp(ridge, smooth(430, 800, e));
            linear(mix(tint, ink, (hash(i) - .5) * .08)).toArray(shade, 3 * i);
          }
        }
        for (let r = 0; r < n - 1; r++) {
          for (let c = 0; c < n - 1; c++) {
            const a = r * n + c, b = a + 1, d = a + n, e = d + 1;
            const top = Math.max(raw[a], raw[b], raw[d], raw[e]), low = Math.min(raw[a], raw[b], raw[d], raw[e]);
            if (top <= q10 - 6 || low < q10 - 250) continue;
            index.push(a, d, b, b, d, e);
          }
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(position, 3));
        g.setAttribute('color', new T.BufferAttribute(shade, 3));
        g.setIndex(index);
        g.computeVertexNormals();
        mesh(land, g, new T.MeshLambertMaterial({ vertexColors: true }));
        return { raw, n, half, step };
      }
      const [near] = city.terrain.map(terrain);

      // Facades. Ordinary buildings get the Bigo story's window grid with green Genoese shutters.
      // Landmarks (kinds 6–9) are drawn in absolute heights: the Cembalo block with its arched
      // ground floor, window bays and cornice; its attic; Galata's arched stone; and glass.
      const res = city.landmarks.residence;
      const [west, east] = res.passage;
      const roofTint = mix(slate, paper, .36);
      const uniforms = {
        uGlass: { value: linear(mix(ink, blue, .25)) },
        uShutter: { value: linear(mix(green, slate, .5)) },
        uRoof: { value: linear(roofTint) },
        uDoor: { value: linear(mix(blue, slate, .35)) },
        uBlind: { value: linear(mix(paper, ink, .34)) },
        uRail: { value: linear(mix(slate, paper, .25)) },
        uSteel: { value: linear(mix(steel, slate, .3)) },
        uQuay: { value: QUAY },
        uGallery: { value: res.gallery.top },
      };
      const landmarkGLSL = `
        float u = vFacade.x, y = vFacade.y, top = vFacade.z, kind = vFacade.w;
        vec3 c = diffuseColor.rgb;
        float g = y - uQuay;
        float blur = clamp(fwidth(u) * .8 - .15, 0., 1.);
        if (kind < 6.5 || kind > 9.5) {
          float bay = 7.1, fx = (fract(u / bay) - .5) * bay, id = floor(u / bay);
          float pier = step(2.9, abs(fx));
          vec3 far = c;
          c *= 1. + .05 * pier - .14 * step(abs(abs(fx) - 2.9), .07) * step(uGallery, y);
          if (y < uGallery) {
            // A shallow segmental arch, stone surround and paired, glazed door leaves.
            float w = 1.04, crown = 3.88 - .23 * fx * fx;
            float arch = step(abs(fx), w) * step(g, crown) * step(0., g);
            float surround = step(abs(fx), w + .19) * step(g, crown + .19);
            c = mix(c, uBlind, .55 * surround);
            c = mix(c, uBlind, .32 * step(g, 1.08));
            vec3 door = mix(uDoor, uBlind, .45 * hh(id));
            float pane = step(abs(abs(fx) - .5), .2) * step(abs(g - 2.72), .23);
            door = mix(door, uGlass, max(pane, step(3.4, g)));
            door *= .75 + .25 * smoothstep(0., .16, min(w - abs(fx), crown - g));
            door *= 1. - .38 * step(abs(fx), .023) - .1 * step(fract(g * 5.), .09);
            if (kind < 6.5) c = mix(c, door, arch);
            else c = diffuseColor.rgb;
            c *= 1. - .14 * step(g, .45) - .29 * smoothstep(3.5, 5., g);
            far = mix(far, uDoor, .08);
          } else if (y < top - 1.1) {
            float storey = (top - 1.1 - uGallery) / 3.;
            float sy = (y - uGallery) / storey, fy = fract(sy), row = floor(sy);
            float h = hh(id * 7. + row);
            float win = h > .55 ? step(abs(fx), 2.35) : step(.95, abs(fx)) * step(abs(fx), 2.45);
            win *= step(.14, fy) * step(fy, .84);
            float blind = step(.84 - (.2 + .55 * hh(id * 3. + row * 5.)) * .7, fy);
            c = mix(c, mix(uGlass, uBlind, blind), win);
            float balcony = step(.45, hh(id * 11. + row)) * step(abs(fx), 2.6) * step(.1, fy) * step(fy, .4);
            float bars = max(step(.72, fract(u * 6.)), max(step(fy, .13), step(.37, fy)));
            c = mix(c, uRail, balcony * bars * .85);
            c *= 1. - .12 * step(fy, .045);
            far = mix(far, uGlass, .22);
          } else {
            c *= 1.08 - .2 * step(y, top - .75) * step(top - 1.,  y);
          }
          c = mix(c, far, blur);
        } else if (kind < 7.5) {
          float fx = (fract(u / 3.4) - .5) * 3.4;
          c = mix(c, uGlass, step(abs(fx), .55) * step(top - 3.1, y) * step(y, top - 1.3));
          c *= 1.06 - .15 * step(y, top - .4) * step(top - .7, y);
        } else {
          float fx = (fract(u / 4.8) - .5) * 4.8, gy = mod(g, 5.6), row = floor(g / 5.6);
          float w = row < .5 ? 1.55 : .82, spring = row < .5 ? 3.3 : 3.5, sill = row < .5 ? .25 : 1.3;
          float open = step(abs(fx), w) * step(sill, gy) * step(gy, spring + sqrt(max(0., w * w - fx * fx)));
          open *= step(y, top - 1.4);
          c = mix(c, uGlass, open);
          c *= 1. - .1 * step(abs(fx), w + .3) * step(gy, spring + w + .3) * (1. - open);
          c *= 1. + .1 * step(5.25, gy) + .1 * step(top - 1., y);
          c = mix(c, mix(diffuseColor.rgb, uGlass, .18), blur);
        }
        c *= mix(.78, 1., smoothstep(0., 5., g));
        diffuseColor.rgb = c;`;
      function facade(instanced) {
        const m = new T.MeshLambertMaterial({ vertexColors: !instanced });
        m.extensions = { derivatives: true };
        m.customProgramCacheKey = () => 'darsena-facade' + instanced;
        m.onBeforeCompile = shader => {
          Object.assign(shader.uniforms, uniforms);
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec4 vFacade;\n' + (instanced ? '' : 'attribute vec4 facade;'))
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (instanced
              ? `vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
                 vFacade = vec4((position.x + .5) * s.x + (position.z + .5) * s.z, position.y * s.y, abs(normal.y) > .5 ? -2. : s.y, 0.);`
              : 'vFacade = facade;'));
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>
              varying vec4 vFacade;
              uniform vec3 uGlass, uShutter, uRoof, uDoor, uBlind, uRail;
              uniform float uQuay, uGallery;
              float hh(float n) { return fract(sin(n * 12.9898 + 78.233) * 43758.5453); }`)
            .replace('#include <color_fragment>', `#include <color_fragment>
              if (vFacade.z < -2.5) {
                float x = abs(vFacade.x);
                float edge = step(abs(x - .84), .021);
                float dash = step(x, .023) * step(fract(vFacade.y / 7.), .43);
                diffuseColor.rgb = mix(diffuseColor.rgb, uBlind, max(dash, edge));
              }
              else if (vFacade.z < -1.5) diffuseColor.rgb = mix(diffuseColor.rgb, uRoof, .75);
              else if (vFacade.z > 0. && vFacade.w > 5.5) { ${landmarkGLSL} }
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
      // Glass volumes: translucent panes in a steel frame.
      const glassMaterial = new T.MeshPhongMaterial({
        color: linear(mix(mix(slate, blue, .35), paper, .3)), specular: linear(paper), shininess: 80,
        transparent: true, opacity: .5, depthWrite: false, side: T.DoubleSide,
      });
      glassMaterial.customProgramCacheKey = () => 'darsena-glass';
      glassMaterial.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec4 vFacade;\nattribute vec4 facade;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFacade = facade;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec4 vFacade;\nuniform vec3 uSteel;\nuniform float uQuay;')
          .replace('#include <color_fragment>', `#include <color_fragment>
            if (vFacade.z > 0.) {
              float mu = fract(vFacade.x / 1.6), mv = fract((vFacade.y - uQuay) / 3.5);
              float frame = max(step(mu, .07), step(mv, .05));
              diffuseColor.rgb = mix(diffuseColor.rgb, uSteel, frame);
              diffuseColor.a = mix(diffuseColor.a, 1., frame);
            }`);
      };

      // OpenStreetMap footprints, merged into one opaque mesh and one glass mesh.
      const walls = [mix(gold, paper, .52), mix(signal, paper, .6), mix(mix(signal, gold, .5), paper, .5),
        mix(paper, gold, .2), mix(clay, paper, .32), mix(gold, clay, .3), mix(paper, stone, .35)]
        .map(c => linear(mix(c, stone, .18)));
      const roofs = [linear(roofTint), linear(mix(slate, paper, .24)), linear(mix(clay, paper, .2))];
      const special = [null, linear(steel), linear(mix(paper, stone, .4)), linear(mix(steel, slate, .3)), null, linear(slate)];
      const harbour = [mix(paper, stone, .3), mix(mix(clay, paper, .5), stone, .2), mix(gold, paper, .62), mix(steel, stone, .45)].map(linear);
      const landmarkWall = {
        residence: linear(mix(paper, stone, .12)),
        residenceWest: linear(mix(mix(gold, clay, .35), paper, .42)),
        galata: linear(mix(mix(clay, gold, .3), paper, .22)),
      };
      const landmarkRoof = {
        residence: linear(mix(paper, slate, .3)), residenceWest: linear(mix(clay, paper, .3)), galata: linear(mix(stone, slate, .3)),
      };
      function sink() {
        const P = [], N = [], C = [], A = [], I = [];
        return {
          P, I,
          vert(x, y, z, nx, ny, nz, c, u, v, top, kind) {
            P.push(x, y, z); N.push(nx, ny, nz); C.push(c.r, c.g, c.b); A.push(u, v, top, kind);
            return P.length / 3 - 1;
          },
          // Emit a triangle wound so that it faces along the given normal.
          tri(a, b, c, nx, ny, nz) {
            const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2];
            const vx = P[3 * c] - P[3 * a], vy = P[3 * c + 1] - P[3 * a + 1], vz = P[3 * c + 2] - P[3 * a + 2];
            const dot = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz;
            if (dot < 0) I.push(a, c, b); else I.push(a, b, c);
          },
          geometry() {
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
            g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
            g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
            g.setAttribute('facade', new T.Float32BufferAttribute(A, 4));
            g.setIndex(I);
            return g;
          },
        };
      }
      const solid = sink(), glazed = sink();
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
        const site = city.sites?.[b];
        const holes = city.courtyards?.[b] || [];
        const s = kind === 9 ? glazed : solid;
        const landmark = kind >= 6;
        const r = hash(b + 1);
        const wall = landmark ? (landmarkWall[site] || (kind === 9 ? linear(paper) : landmarkWall.residence))
          : kind === 4 ? harbour[Math.floor(r * harbour.length)] : special[kind] || walls[Math.floor(r * walls.length)];
        const roof = site === 'depuratore' ? linear(mix(stone, slate, .49))
          : landmark ? (landmarkRoof[site] || landmarkRoof.residence)
          : kind === 5 ? linear(mix(stone, clay, .36)) : kind === 4 ? linear(mix(stone, ink, .22))
            : kind ? special[kind] : roofs[Math.floor(hash(b + 7) * roofs.length)];
        const low = kind === 1 ? top - .5 : bottom, height = top - low;
        const mark = kind === 1 || kind === 5 ? -1 : landmark ? top : height;
        const arcade = kind === 6;
        const passage = arcade && low > QUAY;
        if (passage) {
          const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
          passageBounds.set(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs));
        }
        if (site === 'depuratore') plantRoof(pts, top);
        let u = 0;
        // Inner rings run the opposite way, so the same normals face into the courtyard.
        for (const ring of [pts, ...holes]) {
          for (let j = 0; j < ring.length; j++) {
            const [ax, az] = ring[j], [bx, bz] = ring[(j + 1) % ring.length];
            const len = Math.hypot(bx - ax, bz - az);
            if (len < .01) continue;
            const nx = out * (bz - az) / len, nz = -out * (bx - ax) / len;
            // Each return starts a whole bay. No door above the opening or on its reveals.
            const reveal = arcade && Math.abs(ax - bx) < .3 && (Math.abs(ax - west) < .2 || Math.abs(ax - east) < .2);
            const blank = arcade && (reveal || len < 4);
            const start = arcade ? 0 : u, end = arcade ? Math.max(1, Math.round(len / 7.1)) * 7.1 : u + len;
            // Right-hand window in the second bay from the east, above the gallery.
            if (arcade && ax >= res.gallery.to && bx <= res.gallery.from && nz < 0) {
              const t = (1.5 * 7.1 + 1.7) / end, storey = (top - 1.1 - res.gallery.top) / 3;
              windowBanner(ax + t * (bx - ax), res.gallery.top + 1.14 * storey, az + t * (bz - az), nx, nz);
            }
            const tint = reveal ? mix(wall, linear(ink), .58) : wall;
            // Shader kind 10 keeps the upper storeys but leaves the lintel solid.
            const corner = (x, y, z, t) => s.vert(x, y, z, nx, 0, nz, tint, t, landmark ? y : y - low,
              blank ? -1 : mark, passage ? 10 : kind);
            const v0 = corner(ax, low, az, start), v1 = corner(bx, low, bz, end);
            const v2 = corner(bx, top, bz, end), v3 = corner(ax, top, az, start);
            s.tri(v0, v1, v2, nx, 0, nz);
            s.tri(v0, v2, v3, nx, 0, nz);
            u += len;
          }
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
            const a = s.vert(ax, top, az, normal.x, normal.y, normal.z, roof, 0, -1, -1, kind);
            const c = s.vert(bx, top, bz, normal.x, normal.y, normal.z, roof, 0, -1, -1, kind);
            const apex = s.vert(cx, ridgeY, cz, normal.x, normal.y, normal.z, roof, 0, -1, -1, kind);
            s.tri(a, c, apex, normal.x, normal.y, normal.z);
          }
        } else {
          const contour = ring => ring.map(([x, z]) => V2(x, z));
          const faces = T.ShapeUtils.triangulateShape(contour(pts), holes.map(contour));
          const vertices = holes.length ? pts.concat(...holes) : pts;
          // Raised volumes such as the Cembalo passage soffit are closed underneath.
          const under = kind === 1 || (landmark && low > QUAY + .5);
          for (const [y, sign] of under ? [[top, 1], [low, -1]] : [[top, 1]]) {
            const base = s.P.length / 3;
            const shade = sign > 0 ? roof : passage ? mix(wall, linear(ink), .7) : wall;
            for (const [x, z] of vertices) s.vert(x, y, z, 0, sign, 0, shade, 0, -1, -1, kind);
            for (const [a, b2, c] of faces) s.tri(base + a, base + b2, base + c, 0, sign, 0);
          }
        }
      }
      for (const road of city.bridges) viaduct(road);
      residenceMesh = mesh(buildings, solid.geometry(), facade(false));
      const glassMesh = mesh(buildings, glazed.geometry(), glassMaterial);
      glassMesh.renderOrder = 3;

      residenceDetails(res);

      // Beyond the mapped centre, generic blocks follow the contours of the inhabited hillsides.
      // They suggest the density of the city; they are not individual buildings.
      const mask = new Uint8Array(bytes(city.fill));
      const spots = [];
      const at = (r, c) => near.raw[T.MathUtils.clamp(r, 0, near.n - 1) * near.n + T.MathUtils.clamp(c, 0, near.n - 1)] / 10 - QUAY;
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
          const bottom = Math.max(y, 0) + QUAY - 2 - slope * 9;
          spots.push([x, z, 13 + hash(i + 6) * 14, 9 + hash(i + 7) * 6, bottom, Math.max(y, 0) + QUAY + tall,
            Math.atan2(gx, gz) || hash(i) * 3, walls[Math.floor(hash(i + 8) * walls.length)]]);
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
      buildings.add(fill);

      // Sweep a single deck and parapet profile through shared stations, including the grades.
      function viaduct([width, ...p]) {
        const asphalt = linear(mix(slate, stone, .28)), concrete = linear(mix(stone, slate, .38));
        const rim = linear(mix(steel, slate, .3)), pier = mix(stone, slate, .32);
        const half = width / 2, stations = [];
        let distance = 0, support = 27;
        for (let i = 0; i < p.length; i += 3) {
          const pos = V(p[i], p[i + 1], p[i + 2]), prev = stations[stations.length - 1];
          if (prev) {
            const d = pos.clone().sub(prev.pos);
            const len = Math.hypot(d.x, d.z);
            if (len < .05) continue;
            const side = V(-d.z / len, 0, d.x / len);
            prev.side = prev.side ? prev.side.add(side).normalize() : side.clone();
            for (; support <= distance + len; support += 27) {
              const { x, y, z } = prev.pos.clone().lerp(pos, (support - distance) / len);
              const yaw = Math.atan2(d.x, d.z);
              block(pier, Math.min(width * .35, 3), y + 1, 1.55, x, (y - 1) / 2 - 1.4, z, yaw);
              block(pier, width * .78, .56, 1.8, x, y - 1.16, z, yaw);
            }
            distance += len;
            stations.push({ pos, side, distance });
          } else stations.push({ pos, distance });
        }
        // Cross-section runs from the inner barrier over the roadway to the outside rail.
        const profile = [[-half, -.9, concrete], [-half, .68, rim], [.24 - half, .68, rim],
          [.24 - half, 0, asphalt], [half - .24, 0, rim], [half - .24, .78, rim],
          [half, .78, concrete], [half, -.9, concrete]];
        if (stations.length < 2) return;
        for (let j = 0; j < profile.length; j++) {
          const [a, h, tint] = profile[j], [b, k] = profile[(j + 1) % profile.length];
          const road = tint === asphalt;
          let last;
          for (const { pos, side, distance } of stations) {
            const n = side.clone().multiplyScalar(h - k);
            n.y = b - a;
            n.normalize();
            const point = (u, v) => solid.vert(pos.x + side.x * u, pos.y + v, pos.z + side.z * u,
              n.x, n.y, n.z, tint, u / half, distance, road && width >= 7 ? -3 : -1, 0);
            const l = point(a, h), r = point(b, k);
            if (last !== undefined) {
              solid.tri(last, last + 1, l, n.x, n.y, n.z);
              solid.tri(l, last + 1, r, n.x, n.y, n.z);
            }
            last = l;
          }
        }
        const cap = T.ShapeUtils.triangulateShape(profile.map(([x, y]) => V2(x, y)), []);
        for (const sign of [-1, 1]) {
          const { pos, side } = stations[sign < 0 ? 0 : stations.length - 1];
          const nx = sign * side.z, nz = -sign * side.x;
          const base = solid.P.length / 3;
          for (const [x, y] of profile) {
            solid.vert(pos.x + side.x * x, pos.y + y, pos.z + side.z * x, nx, 0, nz, concrete, 0, 0, -1, 0);
          }
          for (const [a, b, c] of cap) solid.tri(base + a, base + b, base + c, nx, 0, nz);
        }
      }

      moorings();

      // La Lanterna on its rock: 40 m pedestal and 77 m tower, as in the Lanterna story.
      const [lx, , lz] = city.pins.lanterna;
      const light = new T.Group();
      light.position.set(lx, QUAY - .7, lz);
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
      }
      tier(14, 34, 36);
      tier(11.5, 70.9, 33.95);
      const glassTint = mix(blue, paper, .55);
      mesh(light, new T.CylinderGeometry(3, 3, 4.6, 16), glassTint, 0, 107.6, 0);
      mesh(light, new T.SphereGeometry(3.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mix(clay, green, .45), 0, 109.9, 0);
      rod(light, slate, V(0, 113, 0), V(0, 116, 0), .12, .05);
      pins.lanterna = V(lx, QUAY + 108, lz);

      // The Bigo: white derrick arms rising from a common foot on the Calata Spinola.
      const [bx, , bz] = city.pins.bigo;
      const foot = V(bx, QUAY, bz);
      for (const [yaw, lean, len, r] of [[0, .05, 40, .55], [2.4, .55, 38, .4], [-2.2, .62, 36, .4], [.9, .9, 34, .35],
        [-.7, .95, 30, .32], [3.0, .25, 26, .3]]) {
        const tip = foot.clone().add(V(Math.sin(lean) * Math.cos(yaw) * len, Math.cos(lean) * len, Math.sin(lean) * Math.sin(yaw) * len));
        rod(scene, paper, foot, tip, r, r * .55, 8);
      }
      pins.bigo = V(bx, QUAY + 40, bz);

      for (const key of ['galata', 'residence', 'oldCity']) {
        if (city.pins[key]) pins[key] = V(...city.pins[key]);
      }
    }

    // Parked cars give scale to the two parking areas visible in the 2021 orthophoto.
    function parked(x, z, y, yaw, i) {
      const paint = [steel, slate, ink, mix(signal, ink, .42), paper, rail][Math.floor(hash(i + 31) * 6)];
      const glass = mix(slate, ink, .45);
      const length = 3.6 + hash(i) * .85;
      block(ink, length - .2, .025, 1.68, x, y + .013, z, yaw);
      block(paint, length, .66, 1.72, x, y + .61, z, yaw);
      block(glass, length - .94, .52, 1.67, x, y + 1.2, z, yaw, cabins);
      block(paint, (length - .94) * .67, .065, 1.39, x, y + 1.48, z, yaw);
      block(paint, .09, .54, 1.6, x, y + 1.19, z, yaw);
      for (const side of [-1, 1]) {
        const dx = Math.cos(yaw) * side, dz = -Math.sin(yaw) * side;
        block(ink, .64, .64, 1.78, x + dx * length * .31, y + .32, z + dz * length * .31, yaw, wheels);
        for (const offset of [-.61, .61]) {
          block(side < 0 ? signal : steel, .05, .16, .34, x + dx * length / 2 - dz * offset, y + .75,
            z + dz * length / 2 + dx * offset, yaw);
        }
      }
    }
    function plantRoof(pts, top) {
      for (let j = 0; j < pts.length; j++) {
        const [x, z] = pts[j], [u, v] = pts[(j + 1) % pts.length];
        beam(rail, x, z, u, v, .72, .2, top + .36);
      }
      for (let row = 0; row < 7; row++) {
        const x = -72 - 13.4 * row, edge = -80.2 - (x + 72) * .033;
        for (let i = 0; i < 5; i++) {
          const z = edge - i * 2.53;
          block(steel, 10, .02, .085, x, top + .012, z);
          if (!i) continue;
          for (const side of [-1, 1]) {
            const id = 10 * row + 2 * i + (side > 0 ? 1 : 0);
            if (hash(id) > .27) parked(x + 2.5 * side, z + 1.2, top, 0, id);
          }
        }
      }
    }

    // The same draped striscione seen from Palazzo Rosso's Loggia delle Rovine.
    function windowBanner(x, y, z, nx, nz) {
      const canvas = document.createElement('canvas');
      canvas.width = 768;
      canvas.height = 512;
      paintGenoaFlag(canvas.getContext('2d'), canvas.width, canvas.height);
      const map = new T.CanvasTexture(canvas);
      map.encoding = T.sRGBEncoding;
      map.anisotropy = 4;
      const cloth = new T.PlaneGeometry(1.44, .96, 36, 24);
      const pos = cloth.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        // The top hem runs out over the sill before the fabric falls between the windows.
        const u = pos.getX(i), length = .48 - pos.getY(i);
        const lip = Math.min(1, length / .12), drop = Math.max(0, length - .12);
        const fold = .11 + .045 * Math.sin(13 * u + drop);
        pos.setXYZ(i, u, .025 - .03 * lip ** 3 - drop, .24 * lip + drop * fold);
      }
      cloth.computeVertexNormals();
      const yaw = Math.atan2(nx, nz);
      block(stone, 1.66, .09, .2, x + nx * .1, y - .045, z + nz * .1, yaw);
      const banner = mesh(buildings, cloth, new T.MeshLambertMaterial({ map, side: T.DoubleSide }), x, y, z);
      banner.name = 'striscione';
      banner.rotation.y = yaw;
    }

    // Quartiere Cembalo: the railed first-floor gallery over the arcade, rooftop rails, chimneys and panels.
    function residenceDetails(r) {
      if (!r) return;
      const [x0, z0, x1, z1] = r.front;
      const frontAt = x => z0 + (z1 - z0) * (x - x0) / (x1 - x0);
      const len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
      const nx = dz, nz = -dx; // towards the water
      const { from, to, depth, top } = r.gallery;
      const edge = (x, t) => [x + nx * t, frontAt(x) + nz * t];
      const slab = mix(paper, stone, .18);
      const { x: west, y: east, z: entry, w: exit } = passageBounds;
      const soffit = r.passage[2], mid = (west + east) / 2, run = exit - entry;
      const base = mix(stone, slate, .46);
      for (const side of [-1, 1]) {
        const wall = side < 0 ? west : east;
        block(base, .14, .65, run, wall, QUAY + .325, entry + run / 2);
        block(rail, .29, .12, run, wall, QUAY + .06, entry + run / 2);
        block(base, .25, soffit - QUAY, .28, wall, (QUAY + soffit) / 2, entry);
        block(base, .08, .16, run, mid + side * 1.9, soffit - .08, entry + run / 2);
      }
      block(slab, east - west + .6, .38, .68, mid, soffit + .18, entry);
      for (let z = entry + 2; z < exit; z += 4.3) {
        block(base, 1.26, .11, .34, mid, soffit - .06, z);
        block(steel, 1.11, .04, .25, mid, soffit - .13, z);
      }
      for (let i = 0; i < 5; i++) parked(-53 + 2.85 * i, 45.3, QUAY, -.96, i + 2);
      for (let i = 0; i < 5; i++) parked(-57 + 3.6 * i, 59, QUAY, 1.45, i + 6);
      beam(base, -71, 56, -34, 55, .64, .35, QUAY + .32);
      railing(-71, 56, -34, 55, QUAY + .64, .9);
      const [ax, az] = edge(from, depth / 2), [bx, bz] = edge(to, depth / 2);
      beam(slab, ax, az, bx, bz, .32, depth, top - .16);
      beam(mix(slab, ink, .1), ax, az, bx, bz, .22, .1, top - .2);
      const [cx, cz] = edge(from, depth - .08), [ex, ez] = edge(to, depth - .08);
      railing(cx, cz, ex, ez, top, 1.05);
      // Brackets under the slab at every bay pier.
      for (let x = from + 3.55; x < to; x += 7.1) {
        const [px, pz] = edge(x, depth / 2);
        block(slab, .5, .5, depth - .4, px, top - .55, pz, Math.atan2(-dz, dx));
      }
      // The roof of the main body: a railing along the cornice, solar panels and the attic's chimneys.
      const roofY = r.top;
      railing(-35, frontAt(-35) + .3, 82, frontAt(82) + .3, roofY, 1.0);
      const panel = mix(mix(blue, ink, .55), slate, .2);
      for (let i = 0; i < 6; i++) {
        const xc = -14 + i * 17.5 + (hash(i) - .5) * 3;
        if (xc > 68) continue;
        for (let row = 0; row < 2; row++) {
          const z = frontAt(xc) + 3.2 + row * 1.9;
          block(panel, 6.5, .08, 1.6, xc, roofY + .55 + row * .02, z, Math.atan2(-dz, dx));
          block(rail, 6.3, .5, .05, xc, roofY + .25, z + .75, Math.atan2(-dz, dx));
        }
      }
      const atticY = r.attic || roofY + 3.5;
      const chimney = mix(slate, ink, .2), cap = mix(paper, stone, .3);
      for (let x = -31; x < 68; x += 5.4) {
        if (hash(x * 3.1) < .3) continue;
        const z = frontAt(x) + 7.6 + hash(x) * 1.5;
        const h = .9 + hash(x + 5) * 1.1;
        block(cap, .7, h, .7, x, atticY + h / 2, z);
        block(chimney, 1.0, .18, 1.0, x, atticY + h + .09, z);
      }
      railing(-33, frontAt(-33) + 7.1, 68, frontAt(68) + 7.1, atticY, .9);
    }

    // Yachts and working boats along the mapped pontoons, bows out to the water.
    function moorings() {
      const hullShape = new T.Shape([V2(-.5, -.15), V2(.22, -.15), V2(.5, 0), V2(.22, .15), V2(-.5, .15)]);
      const hullGeometry = new T.ExtrudeGeometry(hullShape, { depth: 1, bevelEnabled: false });
      hullGeometry.rotateX(-Math.PI / 2);
      const boats = [];
      for (const [ax, az, bx, bz, side] of city.moorings) {
        const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
        const nx = side * dz, nz = -side * dx;
        beam(mix(wood, slate, .3), ax, az, bx, bz, .35, 1.8, .3);
        for (let t = 2.2; t < len - 1.5; t += 4.3) {
          if (random() < .18) continue;
          const L = 7 + random() * 7, x = ax + dx * t + nx * (L / 2 + 1.2), z = az + dz * t + nz * (L / 2 + 1.2);
          if (Math.hypot(x, z) < 40 && Math.abs(z) < FACE + 1 && Math.abs(x) < F.bow + 6) continue;
          boats.push({ L, x, z, yaw: Math.atan2(-nz, nx), sail: random() < .55, tint: random() });
        }
      }
      const hulls = new T.InstancedMesh(hullGeometry, new T.MeshLambertMaterial(), boats.length);
      boats.forEach(({ L, x, z, yaw, sail, tint }, i) => {
        transform.position.set(x, -.3, z);
        transform.scale.set(L, L * .11, L);
        transform.rotation.set(0, yaw, 0);
        transform.updateMatrix();
        hulls.setMatrixAt(i, transform.matrix);
        hulls.setColorAt(i, linear(tint < .8 ? mix(paper, stone, tint * .2) : mix(blue, paper, .35)));
        const c = Math.cos(yaw), s = Math.sin(yaw);
        const off = (u, w, h, d, y, t) => block(t, w, h, d, x + u * c, y, z - u * s, yaw);
        off(-.08 * L, .4 * L, .9, .22 * L, L * .11 - .3 + .45, mix(steel, paper, .5));
        if (sail) block(mix(paper, steel, .3), .12, 1.25 * L, .12, x + .05 * L * c, L * .62, z - .05 * L * s);
      });
      buildings.add(hulls);
    }
  };
})(Sauro, THREE);
