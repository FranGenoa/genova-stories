'use strict';

(function (F) {
  const T = THREE;
  const door = 1.07;
  const start = [3.55, 13.65];
  const initialYaw = Math.atan2(start[0] - door, start[1]);
  const bounds = [[-2.52, .48], [11.7, .48], [10.79, 6.66], [14.1, 22.84],
    [9.98, 28.13], [4.16, 29.78], [-1.33, 28.56], [-.41, 18.55], [-.49, 14.32],
    [-.35, 9.81], [-4.69, 5.41], [-1.89, 1.49]];

  function inSquare(x, z) {
    let inside = false;
    for (let i = 0, j = bounds.length - 1; i < bounds.length; j = i++) {
      const [a, b] = bounds[i], [c, d] = bounds[j];
      if ((b > z) !== (d > z) && x < a + (z - b) * (c - a) / (d - b)) inside = !inside;
    }
    return inside;
  }

  // Find a route on a small local grid, then remove waypoints with clear sight lines.
  function pathTo(x, z, tx, tz, clear) {
    function free(a, b, c, d) {
      const n = Math.ceil(Math.hypot(c - a, d - b) / .09);
      for (let i = 1; i <= n; i++) if (!clear(a + (c - a) * i / n, b + (d - b) * i / n)) return false;
      return true;
    }
    const target = [tx, tz];
    if (free(x, z, tx, tz)) return [target];
    const queue = [[x, z, null]], visited = new Set();
    for (let i = 0; i < queue.length; i++) {
      const point = queue[i], [a, b] = point;
      if (Math.hypot(a - tx, b - tz) < .5 && free(a, b, tx, tz)) {
        const route = [target];
        for (let p = point; p[2]; p = p[2]) {
          if (!free(p[2][0], p[2][1], ...route[0])) route.unshift([p[0], p[1]]);
        }
        return route;
      }
      for (const [dx, dz] of [[0, -.25], [-.25, 0], [.25, 0], [0, .25]]) {
        const u = a + dx, v = b + dz, key = Math.round(u * 4) + 128 * Math.round(v * 4);
        if (!visited.has(key) && clear(u, v) && clear(u - dx / 2, v - dz / 2)) {
          visited.add(key);
          queue.push([u, v, point]);
        }
      }
    }
    return [];
  }

  function face(world, body, height, skin, hair, smiling = false) {
    const { group, ball, cylinder } = world;
    const head = group(body, 0, height, 0);
    cylinder(body, skin, 0, height - .142, 0, .071, .086, .188);
    ball(head, skin, 0, 0, -.012, .139, .186, .156);
    ball(head, hair, 0, .066, .019, .151, .156, .169);
    ball(head, hair, 0, -.005, .094, .123, .133, .071);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4;
      ball(head, hair, .11 * Math.sin(a), .11 + .024 * Math.cos(a), .141 * Math.cos(a), .063, .071, .065);
    }
    ball(head, skin, 0, -.028, -.163, .021, .031, .025);
    if (smiling) {
      const smile = new T.QuadraticBezierCurve3(new T.Vector3(-.05, -.069, -.15),
        new T.Vector3(0, -.114, -.16), new T.Vector3(.05, -.069, -.15));
      F.mesh(head, new T.TubeGeometry(smile, 14, .007, 6), world.mat(0x773324));
    } else ball(head, 0x783f32, 0, -.086, -.146, .031, .006, .007);
    for (const d of [-1, 1]) {
      ball(head, 0x31241e, d * .059, .005, -.156, .011, .016, .01);
      ball(head, skin, d * .134, -.014, .004, .023, .044, .038);
    }
    return head;
  }

  function barista(world) {
    const { bakery, group, ball, cylinder } = world;
    const cotton = 0xfff8e8, apron = 0x16483f, skin = 0xc78359, hair = 0x44291e;
    const body = group(bakery, -.16, 0, -4.39, Math.PI + .28);
    const head = face(world, body, 1.68, skin, hair, true);
    cylinder(head, cotton, 0, .151, 0, .181, .166, .103);
    cylinder(head, apron, 0, .115, 0, .173, .17, .023);
    ball(head, cotton, 0, .206, .014, .187, .071, .167);
    cylinder(body, cotton, 0, 1.136, 0, .245, .208, .615).scale.z = .71;
    ball(body, cotton, 0, 1.352, 0, .272, .137, .169);
    cylinder(body, 0xb33624, 0, 1.484, 0, .106, .147, .061);
    ball(body, 0xb33624, 0, 1.457, -.137, .045, .04, .046);
    ball(body, apron, 0, 1.136, -.152, .181, .325, .067);
    for (const d of [-1, 1]) {
      ball(body, apron, .113 * d, 1.406, -.147, .023, .104, .034).rotation.x = .45;
      ball(body, cotton, .248 * d, 1.301, -.033, .098, .141, .098);
      cylinder(body, 0x343537, d * .1, .438, 0, .101, .084, .85);
    }
    ball(body, cotton, -.274, 1.209, -.113, .081, .16, .092).rotation.x = .55;
    ball(body, skin, -.285, 1.254, -.247, .063, .161, .064).rotation.x = -.79;
    ball(body, skin, -.286, 1.393, -.344, .067, .038, .091);

    ball(body, cotton, .312, 1.342, -.061, .16, .082, .087).rotation.z = .22;
    const arm = group(body, .398, 1.363, -.09);
    cylinder(arm, skin, 0, .154, 0, .041, .069, .304);
    cylinder(arm, cotton, 0, .052, 0, .082, .087, .127);
    ball(arm, skin, 0, .333, 0, .06, .075, .034);
    for (let i = 0; i < 4; i++) {
      ball(arm, skin, (i - 1.5) * .031, .402, 0, .015, i === 3 ? .047 : .062, .017).rotation.z = (1.5 - i) * .16;
    }
    ball(arm, skin, -.065, .334, 0, .023, .056, .022).rotation.z = .68;
    function greet(entry, ordered) {
      const lift = ordered ? 0 : F.clamp(entry / .38, 0, 1);
      const wave = F.clamp((entry - .38) / .62, 0, 1);
      arm.rotation.z = -3.06 + 2.81 * lift + .35 * Math.sin(4 * Math.PI * wave);
      head.rotation.x = ordered ? -.13 : -.085 * Math.sin(Math.PI * wave);
    }
    arm.traverse(obj => { obj.castShadow = false; });
    return { body, greet };
  }

  function neighbours(world) {
    const { scene, chairs, group, box, ball, cylinder, mat, panel } = world;
    const ivory = 0xfff4d9;
    const news = F.texture(384, 512, (g, w, h, rand) => {
      g.fillStyle = '#f5eddb';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2f393b';
      g.font = 'bold 46px Georgia';
      g.fillText('IL CARMINE', 16, 60, 350);
      g.fillRect(16, 75, 351, 7);
      g.fillRect(16, 101, 222, 141);
      for (let col = 0; col < 3; col++) {
        for (let y = col < 2 ? 257 : 100; y < 490; y += 11) g.fillRect(16 + col * 119, y, 74 + rand() * 34, 5);
      }
    });
    function sit(body, coat, skin, hair, activity) {
      const reading = activity === 'read', sipping = activity === 'sip';
      const head = face(world, body, 1.24, skin, hair);
      head.rotation.x = reading ? -.36 : -.08;
      if (reading) {
        for (const d of [-1, 1]) {
          F.mesh(head, new T.TorusGeometry(.046, .006, 6, 18), mat(0x372e29), d * .058, -.006, -.163);
          const page = panel(body, d * .172, .997, -.434, .36, .371, news);
          page.material.side = T.DoubleSide;
          page.rotation.set(.29, Math.PI - d * .28, 0);
        }
        box(head, 0x372e29, .034, .008, .01, 0, -.006, -.163);
      } else if (sipping) {
        ball(head, hair, 0, .088, .184, .104, .101, .104);
      }
      cylinder(body, coat, 0, .806, 0, .202, .181, .543).scale.z = .75;
      ball(body, coat, 0, 1.019, 0, .237, .121, .143);
      ball(body, 0x323640, 0, .55, 0, .19, .101, .143);
      for (const d of [-1, 1]) {
        ball(body, 0x323640, .1 * d, .536, -.181, .091, .091, .258);
        cylinder(body, 0x323640, .1 * d, .304, -.362, .08, .06, .44);
        ball(body, 0x493429, .1 * d, .07, -.41, .08, .066, .14);
        const elbow = new T.Vector3(.24 * d, .805, -.159);
        const hand = reading ? new T.Vector3(.302 * d, .966, -.417) :
          sipping && d === 1 ? new T.Vector3(.12, 1.156, -.23) : new T.Vector3(.188 * d, .85, -.485);
        const shoulder = new T.Vector3(.192 * d, 1.026, 0);
        for (const [a, b] of [[shoulder, elbow], [elbow, hand]]) {
          const mid = a.clone().lerp(b, .5);
          const sleeve = cylinder(body, coat, mid.x, mid.y, mid.z, .074, .062, a.distanceTo(b) + .045, 12);
          sleeve.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), a.clone().sub(b).normalize());
        }
        ball(body, skin, hand.x, hand.y, hand.z, .052, .055, .066);
      }
      const cup = group(body, sipping ? .048 : .134, sipping ? 1.145 : .863, sipping ? -.219 : -.604);
      cup.rotation.x = sipping ? .27 : 0;
      cylinder(cup, ivory, 0, 0, 0, .067, .042, .101);
      cylinder(cup, 0x4c2514, 0, .052, 0, .06, .06, .005);
      F.mesh(cup, new T.TorusGeometry(.028, .009, 6, 12), mat(ivory), .068, .004, 0);
      cylinder(body, ivory, .134, .801, -.604, .104, .087, .018);
    }
    sit(chairs[1][0], 0x385471, 0xc58c6b, 0xb7afa1, 'read');
    sit(chairs[4][0], 0xc25532, 0xb17651, 0x36261e, 'sip');
    sit(chairs[4][1], 0xc59a43, 0xe0a87d, 0x604434, 'talk');

    const cat = group(scene, 3.55, .313, -.43, -.39);
    const ginger = 0xd07737;
    ball(cat, ginger, 0, .193, -.038, .144, .207, .155);
    ball(cat, ivory, 0, .217, .064, .081, .143, .087);
    ball(cat, ginger, 0, .389, .044, .145, .121, .119);
    for (const d of [-1, 1]) {
      cylinder(cat, ginger, .092 * d, .49, .04, .006, .068, .15, 4).rotation.z = -d * .19;
      ball(cat, ivory, .067 * d, .046, .101, .042, .046, .077);
      ball(cat, 0x292318, .058 * d, .406, .151, .015, .019, .01);
      ball(cat, ivory, .026 * d, .356, .156, .04, .033, .023);
    }
    ball(cat, 0x6c352c, 0, .372, .179, .016, .01, .008);
    const tail = new T.CatmullRomCurve3([[0, .113, -.139], [.181, .053, -.11], [.334, .036, .021], [.48, .077, -.014], [.47, .17, -.05]]
      .map(p => new T.Vector3(...p)));
    F.mesh(cat, new T.TubeGeometry(tail, 18, .032, 8), mat(ginger));
    ball(cat, ivory, .47, .17, -.05, .033, .034, .034);
  }

  function visitor(world) {
    const { scene, group, box, ball, cylinder, mat } = world;
    const person = group(scene, 0, 0, 0);
    const body = group(person, 0, 0, 0);
    const coat = 0x215365, skin = 0xbd8059, hair = 0x392720, jeans = 0x263141, scarf = 0xc34725;
    const head = face(world, body, 1.58, skin, hair);
    cylinder(body, coat, 0, 1.09, 0, .191, .168, .56).scale.z = .73;
    ball(body, coat, 0, 1.298, 0, .241, .131, .145);
    ball(body, jeans, 0, .835, 0, .186, .121, .129);
    cylinder(body, scarf, 0, 1.399, 0, .143, .175, .105).rotation.z = .09;
    box(body, scarf, .099, .28, .028, .083, 1.256, -.146).rotation.z = .19;
    const leather = 0xa55529;
    ball(body, leather, 0, 1.123, .172, .179, .243, .109);
    box(body, leather, .305, .292, .123, 0, 1.104, .2);
    box(body, 0xc27839, .284, .133, .044, 0, 1.194, .268);
    const limbs = [];
    for (const d of [-1, 1]) {
      box(body, 0x65321f, .033, .28, .03, d * .09, 1.133, .292);
      box(body, 0xe5b464, .052, .04, .032, d * .09, 1.11, .303);
      const strap = F.mesh(body, new T.TorusGeometry(.16, .027, 8, 24), mat(leather), d * .155, 1.19, .015);
      strap.rotation.y = Math.PI / 2;
      strap.scale.y = 1.41;
      const arm = group(body, d * .22, 1.3, 0);
      arm.rotation.z = d * .072;
      ball(arm, coat, 0, -.14, 0, .081, .213, .083);
      cylinder(arm, coat, 0, -.407, -.032, .066, .055, .276).rotation.x = .24;
      ball(arm, skin, 0, -.585, -.079, .052, .084, .049);
      const leg = group(body, d * .094, .854, 0);
      cylinder(leg, jeans, 0, -.19, 0, .095, .081, .413);
      const shin = group(leg, 0, -.374, 0);
      ball(shin, jeans, 0, 0, 0, .081, .079, .08);
      cylinder(shin, jeans, 0, -.184, 0, .079, .062, .384);
      ball(shin, 0xd8c6a6, 0, -.406, -.048, .083, .066, .149);
      box(shin, 0x54413a, .147, .035, .239, 0, -.451, -.036);
      limbs.push({ d, arm, leg, shin });
    }
    const shadow = F.texture(128, 128, g => {
      const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, '#241711bc'); grad.addColorStop(1, '#24171100');
      g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    });
    const contact = F.mesh(person, new T.PlaneGeometry(1.29, .87),
      new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }), 0, .018, 0);
    contact.rotation.x = -Math.PI / 2;
    contact.castShadow = false;
    let phase = 0;
    function stride(distance) {
      phase += distance * 4.68;
      const swing = distance ? Math.sin(phase) : 0;
      for (const { d, arm, leg, shin } of limbs) {
        arm.rotation.x = -d * swing * .54;
        leg.rotation.x = d * swing * .52;
        shin.rotation.x = distance ? -.61 * Math.max(0, d * Math.cos(phase)) : 0;
      }
      body.position.y = distance ? .034 * swing ** 2 : 0;
      head.rotation.y = -.083 * swing;
    }
    return { person, head, stride };
  }

  // Batch the repeated static facade and furniture boxes by material.
  function batchBoxes(scene) {
    const batches = new Map();
    scene.updateMatrixWorld(true);
    scene.traverse(o => {
      if (!o.isMesh || o.geometry.type !== 'BoxGeometry' || o.material.transparent) return;
      if (!batches.has(o.material)) batches.set(o.material, []);
      batches.get(o.material).push(o);
    });
    const cube = new T.BoxGeometry();
    for (const [material, meshes] of batches) {
      if (meshes.length < 4) continue;
      const batch = new T.InstancedMesh(cube, material, meshes.length);
      batch.castShadow = batch.receiveShadow = true;
      meshes.forEach((o, i) => {
        const { width, height, depth } = o.geometry.parameters;
        batch.setMatrixAt(i, o.matrixWorld.scale(new T.Vector3(width, height, depth)));
        o.parent.remove(o);
        o.geometry.dispose();
      });
      scene.add(batch);
    }
  }

  F.piazza = (canvas, renderer, bread) => {
    const world = F.carmine();
    const { scene, pots, tables } = world;
    F.counter(world, bread);
    neighbours(world);
    batchBoxes(scene);
    const server = barista(world);
    const { person, head, stride } = visitor(world);
    person.traverse(o => { o.castShadow = false; });
    const camera = new T.PerspectiveCamera(58, 1, .055, 110);
    const ray = new T.Raycaster();
    const keys = new Set();
    const floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
    const point = new T.Vector3();
    const compass = document.querySelector('#compass');
    const marker = document.querySelector('#position');
    const outline = document.querySelector('#outline');
    outline.setAttribute('points', bounds.map(pair => pair.join(',')).join(' '));
    const furniture = document.querySelector('#furniture');
    for (const [a, b] of [...tables, ...pots]) {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', a);
      dot.setAttribute('cy', b);
      dot.setAttribute('r', .64);
      furniture.append(dot);
    }
    function locate() {
      // North is up: -Z points east and +X south. City scale is about 8 m per SVG unit.
      const { x, z } = person.position;
      const facing = point.set(0, 0, -1).transformDirection(head.matrixWorld);
      const heading = Math.atan2(facing.x, -facing.z) * 180 / Math.PI;
      const city = compass.getAttribute('aria-expanded') === 'true';
      const u = city ? 164.6 + (19 - z) * .126 : 164 - z * 4.4;
      const v = city ? 41.65 + (x - 9) * .126 : 58 + x * 4.4;
      marker.setAttribute('transform', `translate(${u} ${v}) rotate(${heading})`);
    }
    let x, z, yaw, pitch, left, route, entry, enteringFrom;
    function clear(a, b) {
      return inSquare(a, b) && !pots.some(([u, v]) => Math.hypot(a - u, b - v) < .67) &&
        !tables.some(([u, v, sideways]) => Math.abs(a - u) < (sideways ? 1.21 : .79) &&
          Math.abs(b - v) < (sideways ? .79 : 1.21));
    }
    function stop() {
      keys.clear();
      route = [];
      stride(0);
    }
    function reset() {
      stop();
      [x, z] = start;
      yaw = initialYaw;
      pitch = .018;
      person.rotation.y = yaw;
      entry = 0;
    }
    function guide() {
      if (entry) return;
      keys.clear();
      yaw = initialYaw;
      pitch = 0;
      route = pathTo(x, z, door, .61, clear);
    }
    function tap(clientX, clientY) {
      if (entry) return;
      stop();
      const rect = canvas.getBoundingClientRect();
      ray.setFromCamera({ x: 2 * (clientX - rect.left) / rect.width - 1,
        y: 1 - 2 * (clientY - rect.top) / rect.height }, camera);
      const facade = new T.Plane(new T.Vector3(0, 0, 1), 0);
      if (ray.ray.intersectPlane(facade, point) && Math.abs(point.x) < 2.3 && point.y >= 0 && point.y < 3.7) {
        guide();
      } else if (ray.ray.intersectPlane(floor, point) && clear(point.x, point.z)) {
        route = pathTo(x, z, point.x, point.z, clear);
      }
    }
    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      left = document.body.classList.contains('clean') || innerWidth <= 860 ? 0 :
        document.querySelector('aside').getBoundingClientRect().right;
      renderer.setSize(w, h, false);
      camera.setViewOffset(w, h, -left / 2, -Math.min(17, h * .04), w, h);
    }
    function follow() {
      const dx = Math.sin(yaw), dz = Math.cos(yaw);
      let d = .45;
      while (d < 4.8 && inSquare(x + dx * (d + .1), z + dz * (d + .1))) d += .1;
      camera.position.set(x + d * dx, 1.73 + .096 * d, z + d * dz);
      camera.lookAt(x - dx * 3, 1.91 + (d + 3) * Math.tan(pitch), z - dz * 3);
      person.visible = d > 1.08;
    }
    function render(ordered) {
      const aspect = (canvas.clientWidth - left) / canvas.clientHeight;
      const t = entry * entry * (3 - 2 * entry);
      camera.fov = 62 - t * 8 + F.clamp((1.12 - aspect) * 42, 0, 29);
      camera.updateProjectionMatrix();
      person.position.set(x, 0, z);
      if (!entry) follow();
      else {
        const end = new T.Vector3(.88, 1.74, -1.04 + F.clamp((1.12 - aspect) * 1.58, 0, .89));
        camera.position.lerpVectors(enteringFrom, end, t);
        camera.lookAt(door - .44 * t, 1.72 - .41 * t, -3.8);
        person.position.set(x + (door - x) * t, 0, z - t * 2.57);
        person.visible = entry < .66;
        person.rotation.y = 0;
      }
      server.greet(entry, ordered);
      renderer.render(scene, camera);
      locate();
      if (entry === 1) server.body.localToWorld(point.set(0, 1.99, 0));
      else point.set(door, 3.65, 0);
      point.project(camera);
      return [point.z > 1 || (entry && entry < 1) ? -1 : (1 + point.x) * canvas.clientWidth / 2,
        (1 - point.y) * canvas.clientHeight / 2, left];
    }
    function step(dt, paused) {
      if (entry) {
        if (entry === 1) return false;
        entry = paused ? 1 : Math.min(1, entry + dt / 1.57);
        stride(dt * 1.7);
        return entry < 1;
      }
      const distance = dt * 2.67;
      let dx = 0, dz = 0;
      if (route.length) {
        const [a, b] = route[0];
        const len = Math.hypot(a - x, b - z);
        const ratio = Math.min(1, distance / Math.max(.0001, len));
        dx = (a - x) * ratio;
        dz = (b - z) * ratio;
        if (ratio === 1) route.shift();
      } else {
        const right = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
        const back = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
        const scale = distance / Math.max(1, Math.hypot(right, back));
        dx = scale * (right * Math.cos(yaw) + back * Math.sin(yaw));
        dz = scale * (back * Math.cos(yaw) - right * Math.sin(yaw));
      }
      const oldX = x, oldZ = z;
      if (clear(x + dx, z + dz)) { x += dx; z += dz; }
      else if (clear(x + dx, z)) x += dx;
      else if (clear(x, z + dz)) z += dz;
      const moved = Math.hypot(x - oldX, z - oldZ);
      if (moved) person.rotation.y = Math.atan2(oldX - x, oldZ - z);
      if (Math.abs(x - door) < .66 && z <= .72) {
        stop();
        yaw = 0;
        follow();
        enteringFrom = camera.position.clone();
        entry = paused ? 1 : .001;
        return entry < 1;
      }
      if (!moved) route = [];
      const active = moved > 0 && (keys.size > 0 || route.length > 0);
      stride(active && !paused ? moved : 0);
      return active;
    }
    reset();
    return {
      resize, render, stop, reset, guide, tap, step,
      finishRoute() {
        while (route.length && step(.1, true)) { /* Skip intermediate frames for reduced motion. */ }
        if (entry) entry = 1;
      },
      get inside() { return entry === 1; },
      get entering() { return entry > 0; },
      turn(dx, dy) {
        if (entry) return;
        yaw -= dx * .006;
        pitch = F.clamp(pitch + dy * .004, -.53, .95);
      },
      key(key, down) {
        if (down) { keys.add(key); route = []; }
        else keys.delete(key);
      }
    };
  };
})(window.FG);
