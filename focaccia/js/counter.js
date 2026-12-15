'use strict';

(function (F) {
  const T = THREE;
  F.counter = (world, bread) => {
    const { bakery, group, box, ball, mat, cylinder, sign, panel, mapped, tiles, stucco } = world;
    const room = group(bakery, 0, 0, 0);
    const milk = 0xfff3da, red = 0x932d21, green = 0x193f39, brown = 0x5d3021, black = 0x232526;
    const chrome = new T.MeshPhongMaterial({ color: 0x94918b, specular: 0xffffff, shininess: 46 });
    const brass = new T.MeshPhongMaterial({ color: 0xa56c2a, specular: 0xffe499 });
    const glass = new T.MeshPhongMaterial({ color: 0xa0e4ed, opacity: .14, transparent: true, depthWrite: false,
      side: T.DoubleSide, specular: 0xffffff, shininess: 80 });
    const plaster = stucco(0xeaae76);
    const wood = mapped(F.texture(512, 512, F.wood), 2, 1, 0x7b4c35);
    const tile = mapped(tiles(512, 512, 8, 13, ['#ede3cb', '#fff5de', '#eddfca'], '#ad9b86', true), 3, 1);
    const floor = mapped(tiles(512, 512, 9, 9, ['#c1987e', '#c69b7a', '#d9ac8a'], '#715344', false), 3, 3);
    for (const d of [-1, 1]) {
      box(room, plaster, .86, 3.56, .38, d * 2.57, 1.77, -.17);
      box(room, 0x50463f, .86, .64, .42, d * 2.57, .32, -.16);
      box(room, tile, .12, 3.56, 6.8, d * 2.94, 1.77, -3.43);
      box(room, green, .14, 2.92, .28, d * 2.08, 1.46, .05);
    }
    box(room, green, 4.38, .72, .35, 0, 3.2, 0);
    box(room, brass, 4.53, .07, .49, 0, 3.53, .03);
    box(room, brass, 4.47, .044, .4, 0, 2.85, .03);
    sign(room, 'Focacceria Genovese', 0, 3.2, .19, 4.21, .59, '#173b35', '#ffedbc');
    sign(room, '11 R', 2.57, 2.28, .058, .43, .25, '#f7e7d6', '#981f18');
    box(room, milk, 4.6, .08, .76, 0, 2.8, .45).rotation.x = .21;
    for (let i = -7; i <= 7; i++) {
      box(room, (i % 2 ? green : milk), .307, .16, .065, i * .307, 2.66, .811);
    }
    box(room, green, .15, 2.78, .24, .09, 1.39, .052);
    box(room, green, 2.22, .59, .32, -.97, .29, .01);
    box(room, glass, 2.08, 2.13, .037, -.96, 1.64, .1).castShadow = false;
    sign(room, 'APERTO', -.88, 1.94, .145, .9, .24, '#802a22');
    box(room, floor, 6, .065, 6.7, 0, -.022, -3.3);
    box(room, milk, 5.95, .08, 6.74, 0, 3.49, -3.38);
    box(room, tile, 6, 3.5, .12, 0, 1.76, -6.55);
    box(room, wood, 5.84, .94, .75, 0, .48, -6.05);
    box(room, milk, 5.87, .087, .84, 0, .97, -6.05);
    for (let i = -3; i <= 3; i++) {
      box(room, brown, .773, .71, .06, .8 * i, .52, -5.64);
      box(room, brass, .24, .026, .05, .8 * i, .8, -5.58);
    }

    function cup(x, y, z, scale = 1) {
      const p = group(room, x, y, z);
      p.scale.setScalar(scale);
      cylinder(p, milk, 0, .06, 0, .085, .058, .12);
      F.mesh(p, new T.TorusGeometry(.039, .011, 8, 16), mat(milk), .085, .071, 0);
      cylinder(p, red, 0, .078, 0, .078, .076, .012);
      cylinder(p, 0x673823, 0, .121, 0, .071, .071, .005);
    }
    for (const y of [1.51, 1.95, 2.39]) {
      box(room, wood, 2.2, .077, .42, -1.64, y, -6.26);
      for (let i = 0; i < 7; i++) {
        const x = -2.48 + i * .28;
        if (y === 1.51) cup(x, y + .04, -6.19);
        else {
          cylinder(room, i % 2 ? green : red, x, y + .19, -6.25, .104, .104, .3);
          cylinder(room, brass, x, y + .352, -6.25, .109, .109, .035);
          cylinder(room, milk, x, y + .21, -6.25, .106, .106, .089);
        }
      }
    }
    box(room, wood, 2.25, 1.15, .105, .83, 2.56, -6.36);
    const menu = F.texture(768, 384, (g, w, h) => {
      g.fillStyle = '#23332e';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffedc7';
      g.textAlign = 'center';
      g.font = 'italic bold 74px Georgia';
      g.fillText('Colazione', w / 2, 96);
      g.fillRect(85, 130, w - 170, 3);
      g.font = 'italic 55px Georgia';
      g.fillText('Focaccia e caffè', w / 2, 214);
      g.fillText('Focaccia e cappuccino', w / 2, 305);
    });
    panel(room, .83, 2.56, -6.29, 2.13, 1.03, menu, true);
    // Twin-group lever machine, with a cup rail, portafilters and a steam wand.
    const machine = group(room, 1.41, 1.02, -5.91);
    box(machine, chrome, 1.6, .12, .81, 0, .06, .018);
    box(machine, red, 1.54, .76, .45, 0, .47, -.13);
    box(machine, chrome, 1.58, .33, .72, 0, .704, 0);
    box(machine, red, 1.59, .21, .056, 0, .725, .374);
    box(machine, brass, 1.62, .041, .77, 0, .895, 0);
    for (const x of [-.68, .68]) {
      cylinder(machine, chrome, x, .36, .26, .055, .055, .52);
      cylinder(machine, black, x, .68, .411, .072, .072, .088).rotation.x = Math.PI / 2;
    }
    for (const x of [-.31, .31]) {
      cylinder(machine, chrome, x, .491, .289, .145, .107, .14);
      cylinder(machine, black, x + .067, .451, .53, .035, .043, .41).rotation.set(Math.PI / 2, 0, -.33);
      for (let i = -1; i <= 1; i++) ball(machine, milk, x + .104 * i, .732, .408, .035, .035, .018);
      cup(1.41 + x, 1.155, -5.62);
    }
    for (let i = -3; i <= 3; i++) cup(1.41 + .19 * i, 1.94, -5.72, .93);
    cylinder(machine, chrome, .59, .386, .443, .016, .016, .48).rotation.z = .34;
    cylinder(machine, milk, 0, .71, .418, .086, .086, .041).rotation.x = Math.PI / 2;
    box(machine, black, .012, .07, .008, .012, .73, .441).rotation.z = -.48;
    box(room, black, .42, .41, .46, .16, 1.23, -5.94);
    cylinder(room, 0x583529, .16, 1.6, -5.95, .25, .14, .35);
    cylinder(room, black, .16, 1.792, -5.95, .26, .26, .043);
    for (const x of [-1.84, 0, 1.84]) {
      cylinder(room, black, x, 3.08, -3.89, .016, .016, .86);
      cylinder(room, green, x, 2.61, -3.89, .107, .295, .217);
      ball(room, new T.MeshBasicMaterial({ color: 0xffe5a4 }), x, 2.48, -3.89, .196, .066, .196);
    }
    const warm = new T.PointLight(0xffddaf, .62, 6);
    warm.position.set(0, 2.67, -3.49);
    room.add(warm);
    const back = new T.PointLight(0xffefdb, .54, 4.35);
    back.position.set(1.3, 2.56, -5.01);
    room.add(back);
    box(room, wood, 5.59, .76, 1, 0, .39, -3.57);
    for (let i = -13; i <= 13; i++) box(room, brown, .025, .68, .045, .202 * i, .39, -3.057);
    box(room, milk, 5.69, .066, 1.05, 0, .797, -3.57);
    box(room, brass, 5.71, .043, .056, 0, .756, -3.019);
    box(room, green, 1.42, .218, .98, 2.04, .92, -3.57);
    box(room, milk, 1.47, .061, 1.04, 2.04, 1.06, -3.57);
    for (const x of [1.66, 2.09]) {
      cylinder(room, milk, x, 1.11, -3.48, .165, .132, .025);
      cup(x, 1.124, -3.48, x < 2 ? 1 : 1.36);
    }
    const loaf = bread.piece(0, F.mark(), true, false, { display: true });
    // Share the detailed crust and edges between display trays.
    const rand = F.random(37);
    for (let i = 0; i < 3; i++) {
      const x = -2.035 + i * 1.31;
      const tray = group(room, x, .896, -3.57);
      tray.rotation.x = .142;
      box(tray, black, 1.27, .033, .84, 0, 0, 0);
      box(tray, chrome, 1.27, .032, .022, 0, .013, .418);
      for (const mesh of loaf.children) {
        const piece = mesh.clone();
        piece.scale.set(.158, .12, .169);
        piece.position.y = .019;
        piece.castShadow = false;
        tray.add(piece);
      }
      if (i === 0) for (let j = 0; j < 25; j++) {
        ball(tray, 0xb32d17, rand() * 1.1 - .55, .064, rand() * .67 - .33, .073, .015, .056);
      }
      if (i === 1) for (let j = 0; j < 47; j++) {
        const onion = F.mesh(tray, new T.TorusGeometry(.054, .007, 5, 13, 4.8), mat(0xffd48e),
          rand() * 1.06 - .53, .069, rand() * .67 - .335);
        onion.rotation.set(Math.PI / 2, 0, rand() * 6);
        onion.scale.y = .51;
      }
      sign(room, ['Pomodoro', 'Cipolle', 'Genovese'][i], x, .741, -2.982, .59, .139);
    }
    for (const x of [-2.75, -1.38, -.077, 1.29]) {
      box(room, chrome, .028, .548, .032, x, 1.098, -3.12).rotation.x = -.256;
      box(room, chrome, .025, .03, .93, x, 1.36, -3.63);
    }
    const sheen = F.texture(1024, 128, (g, w, h) => {
      const gradient = g.createLinearGradient(0, 0, 0, h);
      gradient.addColorStop(0, '#d9fcff4d');
      gradient.addColorStop(.44, '#d9fcff06');
      gradient.addColorStop(1, '#d9fcff1c');
      g.fillStyle = gradient;
      g.fillRect(0, 0, w, h);
      g.transform(1, 0, -.55, 1, 0, 0);
      g.fillStyle = '#fffdec26';
      for (const x of [136, 461, 879]) {
        g.fillRect(x, 0, 36, h);
        g.fillRect(x + 45, 0, 8, h);
      }
    });
    const front = panel(room, -.73, 1.098, -3.12, 4.06, .535, sheen, true);
    front.rotation.x = -.256;
    front.material.transparent = true;
    front.material.depthWrite = false;
    box(room, glass, 4.06, .012, .915, -.73, 1.36, -3.63);
    box(room, chrome, 4.1, .029, .036, -.73, 1.36, -3.18);
    box(room, brass, 4.1, .021, .031, -.73, 1.352, -4.087);
    for (const x of [-2.75, 1.29]) box(room, glass, .012, .52, .9, x, 1.092, -3.62);
    room.traverse(obj => {
      if (obj.material === glass) obj.castShadow = false;
    });
  };
})(window.FG);
