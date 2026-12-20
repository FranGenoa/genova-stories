'use strict';

// The east suite and south gallery share their openings with the walking model.
window.PalazzoRooms = (function (T, P) {
  function build(palazzo, dark, redraw) {
    const suite = new T.Group(), floor = P.floors[Rolli.walkFloor];
    suite.position.y = floor.y0;
    suite.name = 'secondo-piano-nobile';
    palazzo.group.add(suite);
    const cube = new T.BoxGeometry();
    const paint = hex => new T.MeshLambertMaterial({ color: new T.Color(hex).convertSRGBToLinear() });
    const plaster = paint(0xf4ecd9), stone = paint(0xd3c6ae), moulding = paint(0xede2c9);
    const shadow = paint(0x817362), timber = paint(0x604432), slate = paint(0x554f4a);
    const glass = new T.MeshBasicMaterial({ color: new T.Color(dark ? 0x8193a2 : 0xdbe9eb).convertSRGBToLinear() });
    const clearGlass = new T.MeshBasicMaterial({ color: plaster.color, transparent: true, opacity: .045, depthWrite: false });
    const gilt = paint(0xc38e41), lip = paint(0xf6d889);
    const spindle = new T.LatheGeometry([[.08, 0], [.08, .08], [.045, .1], [.075, .22], [.075, .28],
      [.036, .51], [.06, .57], [.06, .62]].map(([r, y]) => new T.Vector2(r, y)), 10);
    const walls = [0xb7bba4, 0xd4b689, 0xceb794, 0x93a4af, 0xcebfab].map(paint);
    const spring = floor.h - 1.55;
    const barriers = [], textures = [];

    function box(parent, mat, w, h, d, x, y, z) {
      const m = new T.Mesh(cube, mat);
      m.position.set(x, y, z);
      m.scale.set(w, h, d);
      parent.add(m);
    }

    // Quarter-circle coves spring from the cornice and meet a continuous crown.
    function vault(group, w, d, id) {
      const xyz = [], uv = [], indices = [], rise = 1.22;
      for (let j = 0; j <= 12; j++) {
        const a = j * Math.PI / 24, inset = rise * (1 - Math.cos(a));
        const x = w / 2 - inset, z = d / 2 - inset, y = spring + rise * Math.sin(a);
        xyz.push(-x, y, -z, x, y, -z, x, y, z, -x, y, z);
        // Unroll each cove by arc length so the paint does not pinch at the cornice.
        const u = rise * a / (w + rise * (Math.PI - 2));
        const v = rise * a / (d + rise * (Math.PI - 2));
        uv.push(u, v, 1 - u, v, 1 - u, 1 - v, u, 1 - v);
        if (!j) continue;
        for (let i = 0; i < 4; i++) {
          const u = (j - 1) * 4 + i, v = (j - 1) * 4 + (i + 1) % 4;
          indices.push(u, v, v + 4, u, v + 4, u + 4);
        }
      }
      indices.push(48, 49, 50, 48, 50, 51);
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const ceiling = new T.Mesh(geo, plaster);
      group.add(ceiling);
      if (Rolli.seasons.includes(id)) textures.push([ceiling, `vaults/${id}`]);
    }

    // Recess the canvas inside two bevelled rails. The centre picture in Autumn is octagonal.
    function picture(wall, id, x, y, w, h, corner = 0) {
      function outline(pad) {
        const a = w / 2 + pad, b = h / 2 + pad;
        const points = corner ? [[-a, b - corner], [-a + corner, b], [a - corner, b], [a, b - corner],
          [a, -b + corner], [a - corner, -b], [-a + corner, -b], [-a, -b + corner]] :
          [[-a, b], [a, b], [a, -b], [-a, -b]];
        return points.map(([u, v]) => new T.Vector2(u, v));
      }
      for (const [inner, outer, depth, material] of [[.035, .119, .079, gilt], [0, .035, .097, lip]]) {
        const rim = new T.Shape(outline(outer));
        rim.holes.push(new T.Path(outline(inner).reverse()));
        const frame = new T.Mesh(new T.ExtrudeGeometry(rim, { depth, bevelThickness: .015,
          bevelSize: .012, bevelSegments: 2 }), material);
        frame.position.set(x, y, .017);
        wall.add(frame);
      }
      const face = new T.ShapeGeometry(new T.Shape(outline(0)));
      const { position, uv } = face.attributes;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / w + .5, position.getY(i) / h + .5);
      const canvas = new T.Mesh(face, timber);
      canvas.position.set(x, y, .066);
      wall.add(canvas);
      textures.push([canvas, `paintings/${id}`]);
    }

    // Local +Z points into the room. Leave actual openings between consecutive rooms.
    function side(group, mat, angle, length, depth, openings, gallery = false) {
      const wall = new T.Group();
      wall.rotation.y = angle;
      wall.position.set(-Math.sin(angle) * depth / 2, 0, -Math.cos(angle) * depth / 2);
      group.add(wall);
      function solid(a, b, bottom, top, material = mat, thickness = .22, z = -.11) {
        if (b <= a || top <= bottom) return;
        box(wall, material, b - a, top - bottom, thickness, (a + b) / 2, (top + bottom) / 2, z);
        if (bottom <= 1.3 && top > 1.3) {
          const px = group.position.x + wall.position.x, pz = group.position.z + wall.position.z;
          barriers.push([[a, z - thickness / 2], [b, z - thickness / 2], [b, z + thickness / 2], [a, z + thickness / 2]]
            .map(([u, v]) => [px + u * Math.cos(angle) + v * Math.sin(angle), pz - u * Math.sin(angle) + v * Math.cos(angle)]));
        }
      }
      const edge = length / 2;
      let start = -edge;
      for (const [centre, width, kind] of openings) {
        const a = centre - width / 2, b = centre + width / 2;
        const window = kind === 'window', base = window ? (gallery ? .28 : .83) : 0, head = window ? (gallery ? 3.48 : 4.38) : 3.48;
        solid(start, a, 0, spring);
        solid(a, b, 0, base);
        if (gallery && window) {
          const radius = width / 2;
          const arch = new T.Shape();
          arch.moveTo(a, spring);
          arch.lineTo(a, head);
          arch.absarc(centre, head, radius, Math.PI, 0, true);
          arch.lineTo(b, spring);
          arch.closePath();
          const surround = new T.Mesh(new T.ExtrudeGeometry(arch, { depth: .24, bevelEnabled: false }), stone);
          surround.position.z = -.18;
          wall.add(surround);
          for (let i = 0; i < 16; i++) {
            const angle = (i + .5) * Math.PI / 16;
            const voussoir = new T.Mesh(cube, moulding);
            voussoir.position.set(centre + radius * Math.cos(angle), head + radius * Math.sin(angle), .07);
            voussoir.scale.set(.2, .23, .18);
            voussoir.rotation.z = angle;
            wall.add(voussoir);
          }
        } else solid(a, b, head, spring);
        if (window) {
          if (gallery) {
            solid(a, b, base, head + width / 2, clearGlass, .015, -.02);
            solid(centre - .009, centre + .009, base, head, slate, .025, 0);
            solid(a, b, head - .05, head, slate, .06, -.07);
            solid(a, b, .2, .32, stone, .35, -.2);
            for (let i = 1; i < 8; i++) {
              const baluster = new T.Mesh(spindle, moulding);
              baluster.position.set(a + width * i / 8, .32, -.2);
              wall.add(baluster);
            }
            solid(a, b, .94, 1.06, plaster, .32, -.2);
          } else {
            solid(a, b, base, head, glass, .04, -.16);
            solid(a - .16, b + .16, .74, .85, stone, .46, -.02);
            solid(centre - .035, centre + .035, base, head, timber, .07, -.1);
            for (let i = 1; i < 6; i++) {
              const y = base + (head - base) * i / 6;
              solid(a, b, y, y + .035, timber, .055, -.1);
            }
          }
        } else if (kind === 'closed') {
          solid(a, b, 0, head, timber, .09, -.1);
          for (const x of [centre - width / 4, centre + width / 4]) {
            for (const y of [.83, 2.5]) solid(x - .32, x + .32, y - .66, y + .66, shadow, .06, -.04);
          }
        }
        for (const x of [a - .1, b + .1]) solid(x - .1, x + .1, base, head, moulding, .32, -.04);
        if (!gallery || !window) {
          solid(a - .22, b + .22, head, head + .15, stone, .36, -.05);
          solid(a - .32, b + .32, head + .15, head + .24, plaster, .44, -.04);
        }
        start = b;
      }
      solid(start, edge, 0, spring);
      for (const [y, h, d, material] of [[spring - .34, .07, .1, shadow], [spring - .27, .13, .18, stone],
        [spring - .14, .16, .29, plaster], [.06, .12, .07, slate], [.18, .06, .08, stone]]) {
        let x = -edge;
        for (const [centre, width, kind] of openings) {
          if (kind === 'window' || y > 1) continue;
          solid(x, centre - width / 2, y, y + h, material, d, 0);
          x = centre + width / 2;
        }
        solid(x, edge, y, y + h, material, d, 0);
      }
      return wall;
    }

    const rooms = [...Rolli.seasons, 'loggia_rovine'].map(id => P.rooms.find(room => room.id === id));
    // Inner faces and clear doorways, in metres on the registered second piano nobile.
    const bounds = [[6.48, 13.56, .94, 8.6], [6.92, 13.66, 9.3, 16.82], [7.04, 13.98, 17.51, 24.91],
      [6.36, 13.9, 25.59, 32.78], [-2.8, 5.68, 29.72, 33.27]];
    rooms.forEach(({ id }, index) => {
      const [left, right, front, back] = bounds[index];
      const x = (left + right) / 2, z = (front + back) / 2;
      const group = new T.Group(), mat = walls[index], gallery = index === 4;
      group.position.set(x, 0, z);
      suite.add(group);
      const width = right - left, depth = back - front;
      const windows = gallery ? [-2.8, 0, 2.8].map(c => [c, 2.05, 'window']) :
        [[-1.8, 1.45, 'window'], [1.8, 1.45, 'window']];
      const doorX = [12.06, 11.91, 12.3];
      const west = [2.22, 15.53, null, 31.42, 31.55][index];
      side(group, mat, 0, width, depth, gallery || !index ? windows : [[doorX[index - 1] - x, 1.32, 'open']], gallery);
      side(group, mat, Math.PI, width, depth, gallery || index === 3 ? windows : [[x - doorX[index], 1.32, 'open']], gallery);
      const inner = side(group, mat, Math.PI / 2, depth, width, west ? [[z - west, 1.32, 'open']] : []);
      if (id === 'primavera') {
        picture(inner, 'vandyck_anton', z - 7.05, 2.46, 1.98, 2.82);
        picture(inner, 'vandyck_paolina', z - 4.59, 2.46, 1.98, 2.86);
      } else if (id === 'autunno') {
        picture(inner, 'autunno_top', 0, 3.53, 4.45, 2.45);
        picture(inner, 'autunno_left', -1.63, 1.36, 1.03, 1.29);
        picture(inner, 'autunno_centre', 0, 1.36, 1.24, 1.24, .39);
        picture(inner, 'autunno_right', 1.63, 1.36, 1.03, 1.29);
      }
      side(group, mat, -Math.PI / 2, depth, width, gallery ? [[31.42 - z, 1.32, 'open']] : windows);
      for (const sign of [-1, 1]) {
        box(group, slate, width - .8, .018, .09, 0, .061, sign * (depth / 2 - .44));
        box(group, slate, .09, .018, depth - .8, sign * (width / 2 - .44), .061, 0);
      }
      vault(group, width, depth, id);
    });
    const light = new T.PointLight(0xffefd6, .68, 10);
    suite.add(light);
    let loaded = false;
    return {
      barriers,
      show(visible) {
        suite.visible = visible;
        if (!visible || loaded) return;
        loaded = true;
        const loader = new T.TextureLoader();
        for (const [surface, path] of textures) {
          loader.load(`media/${path}.webp`, texture => {
            texture.encoding = T.sRGBEncoding;
            surface.material = new T.MeshLambertMaterial({ map: texture, emissiveMap: texture,
              emissive: plaster.color, emissiveIntensity: .38 });
            redraw();
          }, undefined, error => console.error(`Could not load ${path}`, error));
        }
      },
      illuminate(x, z) {
        light.position.set(x, 3.6, z);
      }
    };
  }
  return { build };
})(THREE, window.PALAZZO);
