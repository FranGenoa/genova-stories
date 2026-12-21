'use strict';

// Third-person walk along Calata De Mari to the aft gangway, modelled on the Bigo quay walk.
// The quay outline, start and gangway come from the Darsena bake (darsena.walk).
(function (S, T) {
  const smooth = t => (t = T.MathUtils.clamp(t, 0, 1)) * t * (3 - 2 * t);

  function inside(polygon, x, z) {
    let hit = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [a, b] = polygon[i], [c, d] = polygon[j];
      if ((b > z) !== (d > z) && x < a + (z - b) * (c - a) / (d - b)) hit = !hit;
    }
    return hit;
  }

  function visitor(scene, { mesh, box, material, pal }) {
    const { paper, slate, ink, stone, blue, gold, signal, mix } = pal;
    const clay = mix(signal, gold, .5);
    const coat = mix(blue, slate, .42), jeans = mix(slate, ink, .45), scarf = mix(gold, clay, .35);
    const skin = mix(clay, paper, .42), hair = mix(ink, clay, .22), shoe = mix(paper, stone, .5);
    const bag = mix(gold, clay, .5);
    const sphere = new T.SphereGeometry(1, 14, 10);
    const group = (parent, x = 0, y = 0, z = 0) => {
      const g = new T.Group();
      g.position.set(x, y, z);
      parent.add(g);
      return g;
    };
    const ball = (parent, tint, x, y, z, rx, ry, rz) => {
      const m = mesh(parent, sphere, tint, x, y, z);
      m.scale.set(rx, ry, rz);
      return m;
    };
    const cylinder = (parent, tint, x, y, z, top, bottom, h) =>
      mesh(parent, new T.CylinderGeometry(top, bottom, h, 14), tint, x, y, z);

    // The figure faces -Z, like the Bigo and Focaccia visitors.
    const person = group(scene);
    const body = group(person);
    cylinder(body, coat, 0, 1.09, 0, .191, .168, .56).scale.z = .73;
    ball(body, coat, 0, 1.298, 0, .241, .131, .145);
    ball(body, jeans, 0, .835, 0, .186, .121, .129);
    cylinder(body, scarf, 0, 1.399, 0, .143, .175, .105);
    box(body, scarf, .099, .28, .028, .083, 1.256, -.146).rotation.z = .19;
    box(body, bag, .3, .32, .14, 0, 1.12, .2);
    cylinder(body, skin, 0, 1.438, 0, .071, .086, .188);
    const head = group(body, 0, 1.58, 0);
    ball(head, skin, 0, 0, -.012, .139, .186, .156);
    ball(head, hair, 0, .066, .019, .151, .156, .169);
    const limbs = [];
    for (const d of [-1, 1]) {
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
      ball(shin, shoe, 0, -.406, -.048, .083, .066, .149);
      box(shin, slate, .147, .035, .239, 0, -.451, -.036);
      limbs.push({ d, arm, leg, shin });
    }
    const shade = new T.MeshBasicMaterial({ color: material(ink).color, transparent: true, opacity: .2, depthWrite: false });
    const contact = mesh(person, new T.CircleGeometry(.5, 24), shade, 0, .02, 0);
    contact.rotation.x = -Math.PI / 2;
    contact.scale.set(1.25, .85, 1);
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
    return { person, stride, contact };
  }

  // opts: { polygon, start, door, ground(x, z), boat (Object3D to tap), aboard: [x, y, z] path end, hatch: [x, y, z] }
  S.walker = function (scene, camera, kit, opts) {
    const { polygon, start, door, ground, boat } = opts;
    const { person, stride, contact } = visitor(scene, kit);
    const keys = new Set();
    const ray = new T.Raycaster();
    const point = new T.Vector3(), from = new T.Vector3(), aim = new T.Vector3(), target = new T.Vector3();
    const lookAt = new T.Vector3(), fromAim = new T.Vector3();
    // Boarding: across the gangway onto the casing, then down through the aft shelter.
    const deck = opts.aboard, hatch = opts.hatch;
    const onBoat = T.MathUtils.clamp(deck[2] + 1.2, deck[2], door[1] - .4);
    const crossing = [door, [door[0] + .3, onBoat], [deck[0], deck[2]], [hatch[0], hatch[2]]];
    const end = new T.Vector3(...opts.wide.position), endAim = new T.Vector3(...opts.wide.target);
    const initialYaw = Math.atan2(start[0] - door[0], start[1] - door[1]);
    let x, z, yaw, pitch, route, entry, lookYaw, lookPitch;

    const clear = (u, v) => inside(polygon, u, v);
    const floorAt = (u, v) => ground(u, v);
    // Over water the follow camera has nothing to collide with.
    const open = (u, v) => clear(u, v) || floorAt(u, v) < .6;

    function pathTo(ax, az, tx, tz) {
      function free(a, b, c, d) {
        const n = Math.ceil(Math.hypot(c - a, d - b) / .12);
        for (let i = 1; i <= n; i++) if (!clear(a + (c - a) * i / n, b + (d - b) * i / n)) return false;
        return true;
      }
      const goal = [tx, tz];
      if (free(ax, az, tx, tz)) return [goal];
      const queue = [[ax, az, null]], visited = new Set();
      const stepSize = .5;
      for (let i = 0; i < queue.length && i < 60000; i++) {
        const node = queue[i], [a, b] = node;
        if (Math.hypot(a - tx, b - tz) < .8 && free(a, b, tx, tz)) {
          const path = [goal];
          for (let p = node; p[2]; p = p[2]) {
            if (!free(p[2][0], p[2][1], ...path[0])) path.unshift([p[0], p[1]]);
          }
          return path;
        }
        for (const [dx, dz] of [[0, -stepSize], [-stepSize, 0], [stepSize, 0], [0, stepSize]]) {
          const u = a + dx, v = b + dz, key = Math.round(u * 2) + 4096 * Math.round(v * 2);
          if (!visited.has(key) && clear(u, v)) {
            visited.add(key);
            queue.push([u, v, node]);
          }
        }
      }
      return [];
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
      pitch = .16;
      lookYaw = lookPitch = 0;
      person.rotation.y = yaw;
      person.visible = true;
      contact.visible = true;
      entry = 0;
    }
    function guide() {
      if (entry) return;
      keys.clear();
      yaw = Math.atan2(x - door[0], z - door[1]);
      route = pathTo(x, z, door[0], door[1]);
    }
    function follow() {
      const dx = Math.sin(yaw), dz = Math.cos(yaw);
      let d = .45;
      while (d < 4.8 && open(x + dx * (d + .1), z + dz * (d + .1))) d += .1;
      const y = floorAt(x, z);
      camera.position.set(x + d * dx, y + 1.73 + .096 * d, z + d * dz);
      aim.set(x - dx * 3, y + 1.91 + (d + 3) * Math.tan(pitch), z - dz * 3);
      camera.lookAt(aim);
      person.visible = d > 1.08;
    }
    // Position along the boarding path: gangway, casing, then down the shelter stair.
    function boardingPoint(t, out) {
      const legs = crossing.length - 1, k = Math.min(legs - 1, Math.floor(t * legs)), f = t * legs - k;
      const [a, b] = crossing[k], [c, d] = crossing[k + 1];
      out.x = a + (c - a) * f;
      out.z = b + (d - b) * f;
      const quay = floorAt(door[0], door[1]);
      const rise = smooth(T.MathUtils.clamp(t * legs, 0, 1));
      out.y = quay + (deck[1] - quay) * rise - (t > (legs - 1) / legs ? (t * legs - (legs - 1)) * 2.2 : 0);
      return out;
    }
    function view(aspect) {
      const wide = smooth((entry - .55) / .45);
      camera.fov = 60 + T.MathUtils.clamp((1.12 - aspect) * 40, 0, 28);
      if (!entry) {
        person.position.set(x, floorAt(x, z), z);
        follow();
        return;
      }
      // Walk across (0–.7), drop into the shelter (.7–.85), pull back to the boat (.55–1).
      const walkT = smooth(entry / .85);
      boardingPoint(walkT, point);
      person.position.copy(point);
      const ahead = boardingPoint(Math.min(1, walkT + .02), target);
      if (Math.hypot(ahead.x - point.x, ahead.z - point.z) > 1e-4) {
        person.rotation.y = Math.atan2(point.x - ahead.x, point.z - ahead.z);
      }
      person.visible = entry < .86;
      contact.visible = false;
      const near = smooth(entry / .5);
      camera.position.copy(from).lerp(point.clone().add(new T.Vector3(1.4, 3.2, 5.2)), near * .8).lerp(end, wide);
      lookAt.copy(fromAim).lerp(point.clone().add(new T.Vector3(0, 1.2, 0)), near).lerp(aimAt(), wide);
      camera.lookAt(lookAt);
    }
    function aimAt() {
      const dir = endAim.clone().sub(end);
      const r = dir.length(), az = Math.atan2(dir.x, -dir.z) + lookYaw;
      const el = T.MathUtils.clamp(Math.asin(dir.y / r) + lookPitch, -1.2, 1.2);
      return target.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(r).add(end);
    }
    function arrive(paused) {
      stop();
      x = door[0];
      z = door[1];
      yaw = Math.atan2(-(crossing[1][0] - door[0]), -(crossing[1][1] - door[1]));
      follow();
      from.copy(camera.position);
      fromAim.copy(aim);
      entry = paused ? 1 : .001;
    }
    function step(dt, paused) {
      if (entry) {
        if (entry === 1) return false;
        entry = paused ? 1 : Math.min(1, entry + dt / 6);
        stride(entry < .85 && !paused ? dt * 2.3 : 0);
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
        const down = (...names) => Number(names.some(k => keys.has(k)));
        const right = down('d', 'arrowright') - down('a', 'arrowleft');
        const back = down('s', 'arrowdown') - down('w', 'arrowup');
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
      if (Math.hypot(x - door[0], z - door[1]) < .8) {
        arrive(paused);
        return entry < 1;
      }
      if (!moved && distance) route = [];
      const active = (moved > 0 || !distance) && (keys.size > 0 || route.length > 0);
      stride(active && !paused ? moved : 0);
      return active;
    }
    reset();
    return {
      reset, stop, guide, step, view,
      tap(ndc) {
        if (entry) return;
        stop();
        ray.setFromCamera(ndc, camera);
        if (boat && ray.intersectObject(boat, true).length) { guide(); return; }
        // Walk to the tapped spot on the quay surface.
        const plane = new T.Plane(new T.Vector3(0, 1, 0), -floorAt(x, z));
        if (ray.ray.intersectPlane(plane, point) && clear(point.x, point.z)) route = pathTo(x, z, point.x, point.z);
      },
      finishRoute() {
        let guard = 0;
        while (route.length && step(.1, true) && guard++ < 5000) { /* Skip frames for reduced motion or Pause. */ }
        if (entry) entry = 1;
      },
      board() {
        if (entry) { entry = 1; return; }
        guide();
        this.finishRoute();
        if (!entry) {
          [x, z] = door;
          arrive(true);
        }
      },
      key(k, down) {
        if (entry) return;
        if (down) { route = []; keys.add(k); } else keys.delete(k);
      },
      turn(dx, dy) {
        if (entry === 1) {
          lookYaw -= dx * .006;
          lookPitch = T.MathUtils.clamp(lookPitch - dy * .005, -.8, 1);
        } else if (!entry) {
          yaw -= dx * .006;
          pitch = T.MathUtils.clamp(pitch + dy * .004, -.53, 1.15);
        }
      },
      look() { lookYaw = lookPitch = 0; },
      get inside() { return entry === 1; },
      get entering() { return entry > 0; },
      get routing() { return route.length > 0; },
      get keysDown() { return keys.size > 0; },
      get x() { return person.position.x; },
      get z() { return person.position.z; },
      person,
      door,
    };
  };
})(Sauro, THREE);
