'use strict';

(function (F) {
  const T = THREE;
  const rand = F.random(1893);
  const grain = Float32Array.from({ length: 65536 }, () => rand() - .5);
  const mix = (a, b, t) => a + (b - a) * t;
  function noise(x, z, frequency) {
    x *= frequency;
    z *= frequency;
    const i = Math.floor(x), j = Math.floor(z);
    const k = (i + 256 * j) & 65535;
    return mix(mix(grain[k], grain[(k + 1) & 65535], x - i),
      mix(grain[(k + 256) & 65535], grain[(k + 257) & 65535], x - i), z - j);
  }

  // One coordinate system for the whole tray and the portion cut from its centre.
  const dimples = [];
  for (let row = -3; row <= 3; row++) {
    for (let col = -5; col <= 5; col++) {
      const x = col * .65 + (rand() - .5) * .35 + (row % 2) * .11;
      const z = row * .61 + (rand() - .5) * .24;
      if (Math.abs(x) < 1.06 && Math.abs(z) < .68 || x > 2.15 && z > .95) continue;
      dimples.push([x, z, .76 + .42 * rand()]);
    }
  }
  F.mark = (x = 0, z = 0) => [F.clamp(x, -.18, .18), F.clamp(z, -.24, .24)];
  // Work outwards from the middle. Repeated presses reach the nearest unfinished patch.
  F.patches = [4, 3, 5, 1, 7, 0, 2, 6, 8];
  F.nextPatch = (done, [x, z] = [0, 0]) => {
    let best, distance = Infinity;
    for (const i of F.patches) {
      const d = (x / 2.53 - (i % 3 - 1)) ** 2 + (z / 1.53 - (Math.floor(i / 3) - 1)) ** 2;
      if (!done.includes(i) && d < distance) { best = i; distance = d; }
    }
    return best;
  };
  F.impressions = (mark, patches = F.patches) => {
    const holes = dimples.filter(([x, z]) => patches.includes(F.nextPatch([], [x, z])));
    if (mark && patches.includes(4)) holes.push(
      [mark[0] - .34, mark[1] - .055, 1.18], [mark[0] + .34, mark[1] + .055, 1.16]);
    return holes;
  };

  const perimeter = [5, 8, 7, 6, 3, 0, 1, 2];
  F.spreadScale = (x, z, patches) => {
    const u = x / 3.8, v = z / 2.3;
    const sector = (Math.atan2(v, u) * 4 / Math.PI + 8) % 8;
    const i = Math.floor(sector), f = sector - i;
    // Blend neighbouring directions so a single stretch doesn't leave sharp ridges.
    const weight = k => Number(patches.includes(perimeter[(k + 8) % 8]));
    const edge = (weight(i - 1) * (1 - f) ** 3 + weight(i) * (4 - 6 * f ** 2 + 3 * f ** 3) +
      weight(i + 1) * (1 + 3 * f + 3 * f ** 2 - 3 * f ** 3) + weight(i + 2) * f ** 3) / 6;
    const round = .55 * Math.max(Math.abs(u), Math.abs(v)) / (Math.hypot(u, v) || 1);
    return mix(round, 1, (patches.includes(4) ? .32 : 0) + .68 * edge);
  };

  function texture(crumb) {
    return F.texture(768, 384, (g, w, h, random) => {
      const base = g.createLinearGradient(0, 0, 0, h);
      base.addColorStop(0, '#eda75e');
      base.addColorStop(.16, '#ffdb9f');
      base.addColorStop(.42, '#fff0d2');
      base.addColorStop(.82, '#fff4df');
      base.addColorStop(.94, '#f7dfad');
      base.addColorStop(1, '#c48741');
      g.fillStyle = crumb ? base : '#fffaf1';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < (crumb ? 1850 : 13500); i++) {
        const x = random() * w, y = random() * h;
        const r = crumb ? .85 + 8.5 * random() ** 5 : .3 + random() ** 5 * 1.25;
        g.fillStyle = crumb ? '#ad804e' : '#8e471c';
        g.globalAlpha = crumb ? .15 + random() * .44 : random() * .24;
        g.beginPath();
        g.ellipse(x, y, r, r * (crumb ? 1.3 + random() * 1.3 : .31 + random() * .67), random() * .48 - .24, 0, Math.PI * 2);
        g.fill();
        if (crumb) {
          g.strokeStyle = '#fff4da';
          g.lineWidth = r * .28;
          g.stroke();
        }
      }
    });
  }

  F.bread = () => {
    const crust = texture(false), crumb = texture(true);
    const saltMat = new T.MeshPhongMaterial({ color: 0xfffbe3 });
    const crystal = new T.OctahedronGeometry(1);
    // Diffuse light in the porous crumb keeps shaded cut faces ivory under the warm bakery lights.
    const cut = new T.MeshStandardMaterial({ map: crumb, emissiveMap: crumb, emissive: 0x49505a,
      bumpMap: crumb, bumpScale: .018, side: T.DoubleSide });
    const bottom = new T.MeshStandardMaterial({ color: 0xb86626, map: crust, bumpMap: crust, bumpScale: .035 });
    function piece(side, mark, baked, oiled, { plain, display, patches } = {}) {
      const part = new T.Group();
      const holes = plain ? [] : F.impressions(mark, patches);
      const nx = side ? 82 : display ? 88 : 220, nz = side ? 86 : display ? 54 : 134;
      const geo = new T.PlaneGeometry(1, 1, nx, nz);
      const pos = geo.attributes.position;
      const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
      geo.setAttribute('color', colors);
      const color = new T.Color();
      function surface(x, z) {
        const a = noise(x, z, 2.8), b = noise(x, z, 6), c = noise(x, z, 18);
        let dip = 0;
        for (const [hx, hz, radius] of holes) {
          const dx = x - hx + .055 * b, dz = z - hz + .06 * a;
          if (Math.abs(dx) > .6 || Math.abs(dz) > .6) continue;
          const r2 = (dx * dx * 21 + dz * dz * 15 + dx * dz * 4) / (radius * radius);
          if (r2 < 6) dip = Math.max(dip, Math.exp(-r2));
        }
        const edge = side ? 0 : Math.max(0, 1 - Math.min(3.8 - Math.abs(x), 2.3 - Math.abs(z)) * 5);
        const bumps = (a * .11 + b * .054 + c * .022) * (plain ? .36 : 1);
        const dome = plain ? .11 - .09 * ((x / (side ? 1.9 : 3.8)) ** 2 + (z / (side ? 1.15 : 2.3)) ** 2) : 0;
        const y = (baked ? .38 : .365) + bumps * (1 - dip) - (baked ? .19 : .24) * dip - .13 * edge ** 2 + dome;
        if (baked) {
          const toast = F.clamp(.62 + a * .94 + b * .55 + c * .32 - dip + edge * .32, 0, 1);
          color.setRGB(1 - .53 * toast ** 3, .84 - .75 * toast, .56 * (1 - toast) ** 2 + .014);
        } else {
          const t = bumps - .24 * dip;
          color.setRGB(.91 + t, .7 + t - (oiled ? .15 : 0), .43 + t - (oiled ? .18 : 0));
        }
        return y;
      }
      for (let j = 0; j <= nz; j++) {
        const v = j / nz, z = (v - .5) * (side ? 2.3 : 4.6);
        const seam = .054 * Math.sin(z * 17) + .08 * noise(z, 1, 34);
        for (let i = 0; i <= nx; i++) {
          const u = i / nx, k = j * (nx + 1) + i;
          let x = (u - .5) * 7.6, depth = z;
          if (side) {
            x = side < 0 ? mix(-1.9, seam, u) : mix(seam, 1.9, u);
          } else {
            x *= 1 - .037 * (2 * v - 1) ** 18 + .008 * noise(z, 1, 4);
            depth *= 1 - .044 * (2 * u - 1) ** 18 + .012 * noise(x, 1, 3);
          }
          pos.setXYZ(k, x - side * .95, surface(x, depth), depth);
          colors.setXYZ(k, color.r, color.g, color.b);
        }
      }
      geo.computeVertexNormals();
      const material = new T.MeshPhongMaterial({
        vertexColors: true, map: baked ? crust : null, bumpMap: crust, bumpScale: .007,
        shininess: oiled ? 38 : 9, specular: oiled ? 0x41311b : 0x120f0a
      });
      const top = F.mesh(part, geo, material);
      // The cut faces follow the actual top profile, including the matching torn seam.
      const rim = side || display ? cut :
        new T.MeshStandardMaterial({ color: baked ? 0x983e10 : 0xf1ce90, side: T.DoubleSide, map: crust });
      function wall(n, index) {
        const face = new T.PlaneGeometry(1, 1, n, 1);
        const points = face.attributes.position;
        for (let i = 0; i <= n; i++) {
          const k = index(i);
          points.setXYZ(i, pos.getX(k), pos.getY(k), pos.getZ(k));
          points.setXYZ(i + n + 1, pos.getX(k), 0, pos.getZ(k));
          if (side && !baked) {
            face.attributes.uv.setY(i, .82);
            face.attributes.uv.setY(i + n + 1, .09);
          }
        }
        face.computeVertexNormals();
        F.mesh(part, face, rim);
      }
      wall(nx, i => i);
      wall(nx, i => nz * (nx + 1) + i);
      wall(nz, i => i * (nx + 1));
      wall(nz, i => i * (nx + 1) + nx);
      if (plain && !side) {
        const surfaces = part.children.map(m => m.geometry);
        const original = surfaces.map(g => g.attributes.position.array.slice());
        part.userData.spread = (from, to) => {
          const targets = [from, to].map(patches => original.map(points => {
            const out = points.slice();
            for (let i = 0; i < out.length; i += 3) {
              const scale = F.spreadScale(points[i], points[i + 2], patches);
              out[i] *= scale;
              out[i + 2] *= scale;
            }
            return out;
          }));
          return t => {
            surfaces.forEach((g, n) => {
              const p = g.attributes.position;
              const start = targets[0][n], end = targets[1][n];
              for (let i = 0; i < p.array.length; i++) p.array[i] = mix(start[i], end[i], t);
              p.needsUpdate = true;
              g.computeBoundingSphere();
              g.computeVertexNormals();
            });
          };
        };
      }
      if (side) {
        const base = geo.clone();
        const bp = base.attributes.position;
        for (let k = 0; k < bp.count; k++) bp.setY(k, 0);
        base.computeVertexNormals();
        bottom.side = T.BackSide;
        F.mesh(part, base, bottom);
      }
      if (oiled) {
        const salt = new T.InstancedMesh(crystal, saltMat, side ? 24 : 196);
        const random = F.random(412);
        const grain = new T.Object3D();
        for (let i = 0; i < salt.count; i++) {
          const k = Math.floor(random() * pos.count), r = .012 + .014 * random();
          grain.position.fromBufferAttribute(pos, k);
          grain.position.y += .008;
          grain.rotation.set(random(), random(), random());
          grain.scale.set(r, r * .62, r * 1.12);
          grain.updateMatrix();
          salt.setMatrixAt(i, grain.matrix);
        }
        part.add(salt);
        part.userData.salt = salt;
      }
      if (oiled && !baked) {
        const pool = new T.Object3D();
        const drop = new T.SphereGeometry(1, 20, 8);
        const points = drop.attributes.position;
        for (let i = 0; i < points.count; i++) {
          const x = points.getX(i), z = points.getZ(i);
          const r = 1 + .15 * noise(x, z, 3);
          points.setXYZ(i, r * x, points.getY(i), r * z);
        }
        drop.computeVertexNormals();
        const pools = new T.InstancedMesh(drop,
          new T.MeshPhongMaterial({ color: 0xb66b05, specular: 0xffecbe, transparent: true, opacity: .74, shininess: 52 }), holes.length);
        holes.forEach(([x, z, r], i) => {
          pool.position.set(x, surface(x, z) + .037, z);
          pool.rotation.set(0, -.24, -.05);
          pool.scale.set(.17 * r, .026, .2 * r);
          pool.updateMatrix();
          pools.setMatrixAt(i, pool.matrix);
        });
        part.add(pools);
        part.userData.pools = pools;
      }
      part.userData.top = top;
      return part;
    }
    return { piece, crystal, sharedMaterials: [saltMat, cut, bottom] };
  };
})(window.FG);
