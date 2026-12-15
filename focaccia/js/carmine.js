'use strict';

(function (F) {
  const T = THREE;

  F.paintFlag = (g, w, h) => {
    g.fillStyle = '#ae1919';
    g.fillRect(0, 0, w / 2, h);
    g.fillStyle = '#00263e';
    g.fillRect(w / 2, 0, w / 2, h);
    g.save();
    const scale = h * .78 / 64;
    g.translate(w / 2 - 24.5 * scale, h * .11);
    g.scale(scale, scale);
    for (const [fill, path] of F.crest) {
      g.fillStyle = fill;
      g.fill(new Path2D(path));
    }
    g.restore();
  };

  // Local metres: facing the bakery, east is forward (-Z), south is right (+X).
  // Simplified from OSM ways 167254751, 23515010, 232941464 and 107716421.
  F.carmine = () => {
    const scene = new T.Scene();
    const random = F.random(1921);
    const materials = new Map();
    function mat(color) {
      if (color.isMaterial) return color;
      if (!materials.has(color)) materials.set(color, new T.MeshLambertMaterial({ color: new T.Color(color).convertSRGBToLinear() }));
      return materials.get(color);
    }
    function group(parent, x, y, z, yaw = 0) {
      const obj = new T.Group();
      obj.position.set(x, y, z);
      obj.rotation.y = yaw;
      parent.add(obj);
      return obj;
    }
    function box(parent, color, ...args) {
      return F.box(parent, mat(color), ...args);
    }
    function ball(parent, color, x, y, z, w, h, d) {
      const obj = F.mesh(parent, new T.SphereGeometry(1, 12, 9), mat(color), x, y, z);
      obj.scale.set(w, h, d);
      return obj;
    }
    function cylinder(parent, color, x, y, z, top, base, height, sides = 24) {
      return F.mesh(parent, new T.CylinderGeometry(top, base, height, sides), mat(color), x, y, z);
    }
    function panel(parent, x, y, z, w, h, map, lit = false) {
      const material = lit ? new T.MeshBasicMaterial({ map }) : new T.MeshStandardMaterial({ map });
      const obj = F.mesh(parent, new T.PlaneGeometry(w, h), material, x, y, z);
      obj.castShadow = false;
      return obj;
    }
    function sign(parent, text, x, y, z, w, h, bg = '#303532', ink = '#fff1c6', font = 'Georgia') {
      const tex = F.texture(768, 160, g => {
        g.fillStyle = bg;
        g.fillRect(0, 0, 768, 160);
        g.strokeStyle = ink;
        g.lineWidth = 3;
        g.strokeRect(8, 9, 752, 142);
        g.fillStyle = ink;
        g.font = `bold ${Math.min(96, 1240 / text.length)}px ${font}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(text, 384, 86, 715);
      });
      return panel(parent, x, y, z, w, h, tex, true);
    }
    function tiles(w, h, cols, rows, colors, grout, stagger) {
      return F.texture(w, h, (g, width, height, rand) => {
        g.fillStyle = grout;
        g.fillRect(0, 0, w, h);
        const tw = w / cols, th = h / rows;
        for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
          const x = (i + (stagger ? .5 * (j % 2) : 0)) * tw;
          const y = j * th;
          g.fillStyle = colors[Math.floor(rand() * colors.length)];
          g.beginPath();
          g.roundRect(x, y, tw - 1.6, th - 1.6, 1 + rand() * 3);
          g.fill();
          g.fillStyle = '#ffe5cc45';
          g.fillRect(x + 2, y, tw - 5, 1.4);
        }
        patina(g, w, h, rand);
      });
    }
    function patina(g, w, h, rand) {
      for (let i = 0; i < 4400; i++) {
        g.fillStyle = rand() < .5 ? '#291a0e07' : '#ffffe609';
        g.fillRect(rand() * w, rand() * h, rand() * 28, rand() * 45);
      }
      const data = g.getImageData(0, 0, w, h);
      for (let i = 0; i < data.data.length; i += 4) {
        const n = (rand() - .5) * 31;
        for (let j = 0; j < 3; j++) data.data[i + j] += n;
      }
      g.putImageData(data, 0, 0);
    }
    function mapped(tex, rx, ry, tint = 0xffffff) {
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.repeat.set(rx, ry);
      return new T.MeshStandardMaterial({ map: tex, color: tint, bumpMap: tex, bumpScale: .016 });
    }
    const plaster = F.texture(512, 512, (g, w, h, rand) => {
      g.fillStyle = '#f3eee8';
      g.fillRect(0, 0, w, h);
      patina(g, w, h, rand);
    });
    const stucco = color => new T.MeshLambertMaterial({ color: mat(color).color, map: plaster });
    const stone = 0x9f8d7b, iron = 0x292c2e, cream = 0xffedcd;
    const paving = mapped(tiles(1024, 1024, 24, 34,
      ['#87756d', '#987e73', '#91786d', '#806d69', '#a48877', '#8a776e'], '#504646', true), 13, 14);
    box(scene, paving, 70, .15, 54, 0, -.076, 12);
    const brick = mapped(tiles(512, 512, 19, 36, ['#9b5540', '#b96e51', '#95503a', '#8f493c'], '#d3a27b', true), 1.6, 1);
    const slate = mapped(tiles(512, 512, 12, 22, ['#534d47', '#635958', '#554f54'], '#373534', true), 2, 3);
    const line = stucco(0xb6a18c);
    for (const x of [-3.5, 3.9, 9.85]) box(scene, line, .22, .01, 33, x, 0, 15);
    for (const z of [2.1, 8.5, 15, 21.5]) box(scene, line, 34, .012, .21, 0, 0, z);

    const windows = [0, 1, 2, 3].map(style => F.texture(256, 384, (g, w, h) => {
      g.fillStyle = style === 1 ? '#ffcc87' : '#36414a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#efdec3';
      for (const x of [0, 124, 247]) g.fillRect(x, 0, 10, h);
      for (const y of [0, 106, 376]) g.fillRect(0, y, w, 8);
      g.fillStyle = '#14141045';
      g.fillRect(0, 0, w, 22);
      if (style === 3) return;
      for (let x = 0; x < w; x += 128) {
        g.fillStyle = style === 0 ? '#1f403b' : '#26463e';
        g.fillRect(x, 0, 128, h);
        for (let i = 0; i < 30; i++) {
          g.fillStyle = '#142c2c';
          g.fillRect(x + 11, 11 + i * 12, 106, 8);
          g.fillStyle = '#537166';
          g.fillRect(x + 11, 14 + i * 12, 106, 3);
        }
        if (style === 1) {
          g.fillStyle = '#f6aa5d';
          g.fillRect(x + 12, 210, 104, 156);
        }
      }
    }));
    const panes = windows.map(map => new T.MeshLambertMaterial({ map }));
    const shutter = panes[0];
    function windowAt(p, x, y, open, w = 1.1, h = 1.85) {
      box(p, 0xdcbd98, w + .16, h + .15, .07, x, y, .038);
      box(p, open ? panes[3] : panes[random() < .14 ? 1 : 2], w, h, .09, x, y, .099);
      box(p, cream, w + .3, .094, .28, x, y - h / 2, .13);
      if (open) for (const sign of [-1, 1]) {
        box(p, shutter, w * .49, h, .075, x + sign * w * .78, y, .18).rotation.y = -sign * .19;
      }
    }
    function house(x, z, yaw, w, height, color, cols, base = 0, first = 5.23) {
      const p = group(scene, x, 0, z, yaw);
      box(p, stucco(color), w, height - base, 5, 0, (base + height) / 2, -2.5);
      if (!base) box(p, 0x635954, w, .62, .11, 0, .31, .04);
      box(p, stone, w + .28, .19, 5.5, 0, height, -2.42);
      box(p, slate, w + .48, .21, 5.7, 0, height + .17, -2.4);
      box(p, iron, .09, height, .1, -w / 2 + .11, height / 2, .12);
      for (let y = first; y < height - .92; y += 3.08) {
        for (let i = 0; i < cols; i++) {
          const a = ((i + .5) / cols - .5) * w;
          if (base && i === 0 && y < 7) continue;
          windowAt(p, a, y, random() < .48);
        }
      }
      return p;
    }
    const shopGlass = F.texture(256, 512, (g, w, h, rand) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#242929');
      grad.addColorStop(.55, '#6c5743');
      grad.addColorStop(1, '#26201c');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2; i++) {
        const y = 217 + 131 * i;
        g.fillStyle = '#c79463';
        g.fillRect(0, y, w, 6);
        for (let j = 0; j < 7; j++) {
          const x = 10 + j * 36;
          g.fillStyle = rand() > .5 ? '#403123' : '#25352a';
          g.fillRect(x, y - 59, 23, 59);
          g.fillRect(x + 6, y - 82, 10, 31);
          g.fillStyle = '#bd9975';
          g.fillRect(x + 2, y - 41, 19, 22);
        }
      }
      g.fillStyle = '#fbd3a32b';
      g.transform(1, -.45, 0, 1, 0, 0);
      g.fillRect(34, 49, 152, 392);
      g.fillRect(212, 49, 152, 392);
    });
    const display = new T.MeshBasicMaterial({ map: shopGlass });
    function shopfront(p, name, color) {
      for (const x of [-1.37, 1.37]) {
        box(p, 0x392f29, 2.46, 2.87, .13, x, 1.44, .06);
        box(p, 0x65503e, 2.23, 2.45, .1, x, 1.55, .14);
        for (let i = 0; i < 3; i++) box(p, display, .64, 2.21, .065, x - .71 + i * .71, 1.6, .24);
        for (let i = 0; i < 3; i++) box(p, 0x392f29, 2.22, .041, .077, x, 1.03 + i * .65, .292);
      }
      box(p, color, 5.85, .1, 1.25, 0, 3.17, .66).rotation.x = .22;
      box(p, color, 5.85, .4, .09, 0, 2.89, 1.28);
      sign(p, name, 0, 2.9, 1.34, 3.6, .36, '#343934');
    }
    const bakery = house(0, 0, 0, 6, 16.1, 0xeaae76, 2, 3.55, 5.1);
    const niche = group(bakery, -1.43, 5.06, .12);
    box(niche, 0xa57543, 1.62, 2.21, .28, 0, 0, 0);
    box(niche, 0x514a43, 1.21, 1.99, .18, 0, .02, .12);
    for (const d of [-1, 1]) {
      cylinder(niche, 0xe4bc7b, d * .73, .02, .2, .097, .113, 2.15);
      box(niche, 0x956a43, 1.21, .18, .62, d * .52, 1.4, .17).rotation.z = -d * .34;
      box(niche, 0xe8ca92, 1.9, .17, .57, 0, d * 1.12, .19);
    }
    cylinder(niche, cream, 0, -.24, .27, .11, .36, 1.11);
    ball(niche, 0xf3dec4, 0, .45, .27, .16, .21, .18);
    F.mesh(niche, new T.TorusGeometry(.28, .026, 8, 32), mat(0xf4c670), 0, .48, .26);
    sign(bakery, 'PIAZZA DEL CARMINE', 1.61, 3.89, .11, 2, .38, '#eee5d6', '#36312f');
    const medieval = house(9.3, -.02, 0, 6.4, 13, 0xe9b66d, 1, 0, 8.61);
    box(medieval, brick, 6.41, 3.6, .14, 0, 5.32, .1);
    box(medieval, stucco(0xe1caba), 6.41, 3.58, .19, 0, 1.79, .1);
    for (let i = 0; i < 8; i++) {
      F.mesh(medieval, new T.TorusGeometry(.294, .058, 6, 16, Math.PI), mat(0x69392a), -2.72 + i * .78, 6.28, .22);
    }
    const arch = F.mesh(medieval, new T.CircleGeometry(2, 40, 0, Math.PI), stucco(0xe9d1b7), .36, 3.73, .19);
    arch.scale.y = 1.12;
    windowAt(group(medieval, 0, 0, .21), .36, 4.64, false, 1.16, 1.56);
    const fabric = new T.PlaneGeometry(2.18, 1.46, 48, 14);
    const vertices = fabric.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), drop = .73 - vertices.getY(i);
      vertices.setY(i, vertices.getY(i) - .085 * (1 - (x / 1.09) ** 2));
      vertices.setZ(i, (.04 + .035 * drop) * Math.sin(11 * x + .5 * drop) + .055 * drop);
    }
    fabric.computeVertexNormals();
    F.mesh(medieval, fabric, new T.MeshLambertMaterial({ map: F.texture(768, 512, F.paintFlag),
      side: T.DoubleSide }), .36, 3.7, .57);
    box(medieval, iron, 2.32, .044, .05, .36, 4.43, .54);
    for (let j = 0; j < 32; j++) box(medieval, 0x514643, 2.42, .085, .13, .46, .051 + j * .09, .22);
    const gable = new T.Shape();
    gable.moveTo(-3.2, 0); gable.lineTo(0, 2.05); gable.lineTo(3.2, 0);
    F.mesh(medieval, new T.ShapeGeometry(gable), stucco(0xe9b66d), 0, 13, .48);
    for (const d of [-1, 1]) box(medieval, 0x6c4436, 4, .16, 5.9, d * 1.61, 14.03, -2.35).rotation.z = -d * .57;
    box(medieval, shutter, .93, .6, .06, 0, 13.73, .52);
    // The two stepped lanes frame the bakery. Their landings are not exits.
    for (const x of [-4.77, 4.55]) {
      const lane = group(scene, x, 0, 0);
      for (let i = 0; i < 35; i++) {
        box(lane, i % 4 === 0 ? 0x9d887c : 0x756357, 3.56, .17, .47, 0, .075 + i * .153, -.42 * i);
      }
      for (const sign of [-1, 1]) {
        box(lane, stucco(sign > 0 ? 0xbb7956 : 0xd39772), .26, 18, 15, sign * 1.69, 9, -7.55);
        for (let i = 1; i < 6; i++) {
          box(lane, shutter, .15, 1.72, .9, sign * 1.5, i * .88 + 4.1, -2.53 * i);
        }
      }
      house(x, -14.3, 0, 7.8, 23, 0xd48769, 2);
    }
    const cafe = house(-5.85, 5.65, .91, 10.94, 17.4, 0xd99264, 3);
    const bar = house(-1.72, 14.75, 1.456, 9.4, 18.3, 0xe8c39b, 3);
    const shop = house(12.6, 3, -1.79, 6.55, 17.2, 0xc98160, 2);
    shopfront(cafe, 'RISTORANTE', 0x425044);
    shopfront(bar, 'BAR', 0x873f35);
    shopfront(shop, 'CAFFÈ  ·  BAR', 0x465746);
    house(-2.93, 24.1, 1.22, 11, 19.6, 0xc79e77, 4);
    house(20, -5, 0, 18, 22, 0xdca187, 6);
    house(-12, -4, 0, 11, 21, 0xc99878, 4);
    house(-.4, -9, 0, 9, 21, 0xcf8060, 3);
    for (let i = 0; i < 4; i++) house(21.5, i * 10 + 10, -1.57, 10.2, 19 + 3 * random(), 0xe4bb97, 4);

    function plant(parent, x, z) {
      const p = group(parent, x, 0, z);
      cylinder(p, 0x9f563b, 0, .26, 0, .34, .23, .52);
      cylinder(p, 0xc1754d, 0, .51, 0, .38, .38, .085);
      for (let i = 0; i < 16; i++) {
        const a = 2.4 * i;
        const r = .13 + random() * .18;
        ball(p, i % 2 ? 0x3d5a27 : 0x667338, Math.sin(a) * r, .73 + random() * .42, Math.cos(a) * r,
          .14, .19 + random() * .24, .15).rotation.x = Math.cos(a) * .58;
      }
    }
    const pots = [[-2.44, .76], [2.49, .66], [-2.07, 6], [8.71, 6.65], [10.76, 14.3]];
    const tables = [[-2.44, 4.25], [.14, 9.21], [.24, 13.2], [.82, 16.54], [5.28, 7.45, true]];
    const chairs = [];
    for (const [x, z] of pots) plant(scene, x, z);
    for (const [x, z, sideways] of tables) {
      cylinder(scene, 0x752a22, x, .76, z, .48, .48, .065);
      cylinder(scene, iron, x, .38, z, .045, .045, .74);
      cylinder(scene, iron, x, .052, z, .22, .33, .085);
      const seats = group(scene, x, 0, z, sideways ? Math.PI / 2 : 0);
      chairs.push(seats.children);
      for (const d of [-1, 1]) {
        const chair = group(seats, 0, 0, d * .73, d === -1 ? Math.PI : 0);
        cylinder(chair, iron, 0, .44, 0, .213, .213, .05);
        for (const s of [-1, 1]) {
          box(chair, iron, .03, .83, .031, s * .18, .42, .18);
          box(chair, iron, .03, .43, .031, s * .18, .22, -.15);
        }
        F.mesh(chair, new T.TorusGeometry(.19, .021, 6, 18), mat(iron), 0, .79, .18);
      }
    }

    const market = group(scene, 13.2, 0, 15, -1.35);
    box(market, 0xb8a18b, 16.42, 2.05, 9.2, 0, 1.03, -4.62);
    box(market, 0x485157, 16.42, 2.84, 9, 0, 3.46, -4.62);
    for (let i = -2; i <= 2; i++) {
      const x = i * 3.23;
      box(market, iron, .12, 4.96, .16, x - 1.62, 2.48, .11);
      const rib = F.mesh(market, new T.TorusGeometry(1.57, .07, 6, 28, Math.PI), mat(iron), x, 3.39, .12);
      rib.scale.y = .69;
      for (let j = -1; j <= 1; j++) box(market, iron, .05, 2.75, .15, x + j * .8, 3.43, 0);
      box(market, iron, 3.23, .086, .17, x, 3.38, .1);
      if (i === 0) {
        box(market, 0x302b29, 3.1, 2.9, .15, 0, 1.46, .11);
        for (const d of [-1, 1]) {
          box(market, display, 1.28, 2.61, .061, d * .734, 1.38, .219);
          box(market, cream, .048, .62, .09, d * .148, 1.12, .26);
        }
        sign(market, 'MERCATO DEL CARMINE', 0, 3.26, .22, 3.11, .45, '#562b25');
      } else {
        box(market, stone, 3.17, .41, .14, x, .21, .04);
        for (const d of [-1, 1]) {
          box(market, cream, 1.09, .62, .12, x + d * .72, 1.38, .055);
          box(market, 0x383536, .96, .51, .12, x + d * .72, 1.38, .07);
        }
      }
    }
    box(market, iron, 17.44, .25, 10.4, 0, 4.9, -4.62);
    for (const d of [-1, 1]) box(market, slate, 17.48, .2, 5.6, 0, 5.75, -4.6 + d * 2.59).rotation.x = d * .31;
    for (let j = -32; j <= 32; j++) box(market, 0x563b33, .15, .31, .09, j * .266, 4.69, .56);
    const church = group(scene, 7, 0, 36, Math.PI + .24);
    box(church, stucco(0xf2dbad), 17.5, 20, 8, 0, 10, -4);
    box(church, 0x523a2a, 3.1, 5, .21, 0, 2.5, .12);
    for (const x of [-2.08, 0, 2.08]) {
      box(church, 0x974f35, 1.61, 5.6, .14, x, 8.47, .12);
      box(church, 0x444754, 1.26, 5.45, .18, x, 8.5, .14);
      F.mesh(church, new T.CircleGeometry(.63, 22), mat(0x444754), x, 11.2, .24);
    }
    F.mesh(church, new T.CircleGeometry(2.16, 48), mat(0x464954), 0, 15.2, .14);
    F.mesh(church, new T.TorusGeometry(2.24, .17, 12, 48), mat(0xa65439), 0, 15.2, .16);
    box(church, iron, .19, 1.28, .2, 0, 18.64, .16);
    box(church, iron, .8, .16, .2, 0, 18.73, .16);
    for (let i = 0; i < 6; i++) box(church, 0xb2a18b, 8.4, .18, 3.6 - i * .51, 0, .09 + i * .18, 1.8 - i * .255);
    for (const d of [-1, 1]) {
      box(church, stone, .42, 4.45, .49, d * 1.75, 3.29, .09);
      box(church, 0x39291e, 1.29, 3.58, .13, d * .747, 2.98, .23);
      box(church, 0x784d30, 1.11, 2.09, .14, d * .747, 3.52, .26);
      box(church, stone, 2.46, .31, .71, d * 1.02, 5.77, .16).rotation.z = -d * .34;
      box(church, stone, 1.01, 19.98, .52, d * 8.24, 10, .11);
    }
    for (let i = 0; i < 8; i++) box(church, iron, .055, 4.19, .07, 0, 15.2, .22).rotation.z = i * Math.PI / 8;
    box(church, 0xa9967c, 17.5, .29, .69, 0, 5.37, .05);
    for (const x of [-10, 23]) house(x, 32, Math.PI, 14, 18.8, 0xd8b598, 4);
    house(-3.9, 40.7, Math.PI, 13.6, 19.1, 0xb6876b, 4);
    for (const z of [3.5, 12, 19.5]) {
      const cable = new T.QuadraticBezierCurve3(new T.Vector3(-6, 7.8, z), new T.Vector3(2, 4.9, z + .3), new T.Vector3(14, 8.31, z + .5));
      F.mesh(scene, new T.TubeGeometry(cable, 26, .017, 5), mat(iron));
      const mid = cable.getPoint(.5);
      cylinder(scene, iron, mid.x, mid.y - .16, mid.z, .066, .33, .22);
      ball(scene, cream, mid.x, mid.y - .31, mid.z, .17, .125, .17);
    }
    scene.background = new T.Color(0xffe3c1);
    scene.fog = new T.FogExp2(0xf3d3b8, .017);
    const sky = F.texture(16, 512, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#5284ae');
      grad.addColorStop(.69, '#9fc6de');
      grad.addColorStop(1, '#ffebce');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    });
    const dome = F.mesh(scene, new T.SphereGeometry(74, 32, 20, 0, 2 * Math.PI, 0, 1.66),
      new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false }));
    dome.castShadow = false;
    const sun = new T.DirectionalLight(0xffdfab, 1.05);
    sun.position.set(21, 26, 14);
    sun.target.position.set(2, 0, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true;
    Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: .1, far: 65 });
    sun.shadow.bias = -.00025;
    sun.shadow.normalBias = .026;
    scene.add(sun, sun.target, new T.HemisphereLight(0xfff9ef, 0xd5b7a3, .73));
    return { scene, bakery, sun, pots, tables, chairs, group, box, ball, cylinder, panel, sign, mat, tiles, mapped, stucco };
  };
})(window.FG);
