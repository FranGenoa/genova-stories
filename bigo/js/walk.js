'use strict';

// Third-person walk along Calata Cattaneo, modelled on the Focaccia story's piazza walk.
(function (B, T) {
  const door = [0, 4.9];
  const kiosk = [2.4, 6];
  const start = [-12, 19];
  const windowSeat = [-1.1, 1.91];
  const facingOut = Math.atan2(-windowSeat[0], -windowSeat[1]);
  const initialYaw = Math.atan2(start[0] - door[0], start[1] - door[1]);
  // Schematic quay: the paved strip between the water's edge and the warehouse frontage.
  const bounds = [[-26, -3.4], [26, -3.4], [26, 23], [-26, 23]];
  const poles = [-24, -18, -12, 12, 18, 24].map(x => [x, -3]);
  const smooth = t => (t = T.MathUtils.clamp(t, 0, 1)) * t * (3 - 2 * t);

  function inQuay(x, z) {
    let inside = false;
    for (let i = 0, j = bounds.length - 1; i < bounds.length; j = i++) {
      const [a, b] = bounds[i], [c, d] = bounds[j];
      if ((b > z) !== (d > z) && x < a + (z - b) * (c - a) / (d - b)) inside = !inside;
    }
    return inside;
  }
  // Keep outside the railing round the landing, except through the gap facing the door.
  function clear(x, z) {
    const r = Math.hypot(x, z);
    return inQuay(x, z) && (r > 5.05 || (z > 0 && Math.abs(x) < 1.05 && r > 4.25)) &&
      (Math.abs(x - kiosk[0]) > 1 || Math.abs(z - kiosk[1]) > 1) &&
      poles.every(([u, v]) => Math.hypot(x - u, z - v) > .45);
  }

  // Find a route on a small grid, then drop waypoints that have a clear line of sight.
  function pathTo(x, z, tx, tz) {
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
        const u = a + dx, v = b + dz, key = Math.round(u * 4) + 512 * Math.round(v * 4);
        if (!visited.has(key) && clear(u, v) && clear(u - dx / 2, v - dz / 2)) {
          visited.add(key);
          queue.push([u, v, point]);
        }
      }
    }
    return [];
  }

  function visitor(scene, { mesh, box, material, colors }) {
    const { paper, slate, ink, stone, blue, gold, clay, mix } = colors;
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
    const cube = (parent, tint, w, h, d, x, y, z) => box(parent, tint, w, h, d, x, y, z);

    // The figure faces -Z, like the Focaccia visitor.
    const person = group(scene);
    const body = group(person);
    cylinder(body, coat, 0, 1.09, 0, .191, .168, .56).scale.z = .73;
    ball(body, coat, 0, 1.298, 0, .241, .131, .145);
    ball(body, jeans, 0, .835, 0, .186, .121, .129);
    cylinder(body, scarf, 0, 1.399, 0, .143, .175, .105);
    cube(body, scarf, .099, .28, .028, .083, 1.256, -.146).rotation.z = .19;
    cube(body, bag, .3, .32, .14, 0, 1.12, .2);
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
      cube(shin, slate, .147, .035, .239, 0, -.451, -.036);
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
    return { person, head, stride };
  }

  B.walker = function (scene, camera, kit, cabin) {
    const { person, stride } = visitor(scene, kit);
    const keys = new Set();
    const ray = new T.Raycaster();
    const floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
    const point = new T.Vector3(), from = new T.Vector3(), aim = new T.Vector3(), target = new T.Vector3();
    // Boarding: behind the visitor at the door, then a wide shot from the quay up the cables.
    const porch = new T.Vector3(.9, 2.2, 9.4), porchAim = new T.Vector3(0, 1.4, 1);
    const end = new T.Vector3(50, 10, 20), endAz = -1.19, endEl = .24;
    const lookAt = new T.Vector3();
    let x, z, yaw, pitch, route, entry, lookYaw, lookPitch;

    function stop() {
      keys.clear();
      route = [];
      stride(0);
    }
    function reset() {
      stop();
      if (person.parent !== scene) scene.add(person);
      [x, z] = start;
      yaw = initialYaw;
      pitch = .2;
      lookYaw = lookPitch = 0;
      person.rotation.y = yaw;
      person.visible = true;
      entry = 0;
    }
    function guide() {
      if (entry) return;
      keys.clear();
      yaw = Math.atan2(x - door[0], z - door[1]);
      pitch = .2;
      route = pathTo(x, z, door[0], door[1]);
    }
    function followTarget() {
      const dx = Math.sin(yaw), dz = Math.cos(yaw);
      let d = .45;
      while (d < 4.8 && inQuay(x + dx * (d + .1), z + dz * (d + .1))) d += .1;
      return [d, dx, dz];
    }
    function follow() {
      const [d, dx, dz] = followTarget();
      camera.position.set(x + d * dx, 1.73 + .096 * d, z + d * dz);
      aim.set(x - dx * 3, 1.91 + (d + 3) * Math.tan(pitch), z - dz * 3);
      camera.lookAt(aim);
      person.visible = d > 1.08;
    }
    function endTarget() {
      const az = endAz + lookYaw, el = T.MathUtils.clamp(endEl + lookPitch, -.4, 1.45);
      return target.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(45).add(end);
    }
    function view(aspect) {
      const wide = smooth((entry - .52) / .48);
      camera.fov = 62 - wide * 2 + T.MathUtils.clamp((1.12 - aspect) * 42, 0, 29);
      person.position.set(x, 0, z);
      if (!entry) follow();
      else {
        // Door opens (0–.12), visitor steps in (.14–.44), door closes (.46–.58), camera pulls back (.52–1).
        const near = smooth(entry / .45);
        camera.position.lerpVectors(from, porch, near).lerp(end, wide);
        camera.position.y += Math.sin(Math.PI * wide) * 6;
        lookAt.copy(aim).lerp(porchAim, near).lerp(endTarget(), wide);
        camera.lookAt(lookAt);
        const inward = smooth((entry - .14) / .3);
        const across = smooth((inward - .74) / .26);
        person.position.set(windowSeat[0] * across, .05 * inward, door[1] + (windowSeat[1] - door[1]) * inward);
        person.rotation.y = facingOut * smooth((entry - .33) / .18);
        person.visible = true;
      }
    }
    function ride(rotor, visible) {
      if (person.parent !== rotor) {
        rotor.add(person);
        person.position.set(windowSeat[0], .05, windowSeat[1]);
        person.rotation.y = facingOut;
        stride(0);
      }
      person.visible = visible;
    }
    function arrive(paused) {
      stop();
      yaw = 0;
      x = door[0];
      z = door[1];
      follow();
      from.copy(camera.position);
      entry = paused ? 1 : .001;
    }
    function step(dt, paused) {
      if (entry) {
        if (entry === 1) return false;
        const before = entry;
        entry = paused ? 1 : Math.min(1, entry + dt / 5.2);
        stride(before > .14 && before < .44 && !paused ? dt * 2.2 : 0);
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
      if (Math.hypot(x - door[0], z - door[1]) < .7) {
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
      reset, stop, guide, step, view, ride,
      tap(ndc) {
        if (entry) return;
        stop();
        ray.setFromCamera(ndc, camera);
        if (ray.intersectObject(cabin, true).length) guide();
        else if (ray.ray.intersectPlane(floor, point) && clear(point.x, point.z)) route = pathTo(x, z, point.x, point.z);
      },
      finishRoute() {
        while (route.length && step(.1, true)) { /* Skip frames for reduced motion or Pause. */ }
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
      // 0 closed … 1 open: opens as the visitor arrives, closes once they are aboard.
      get doorOpen() {
        if (!entry || entry === 1) return 0;
        return smooth(entry / .12) * (1 - smooth((entry - .46) / .12));
      },
      get routing() { return route.length > 0; },
      get keysDown() { return keys.size > 0; },
      get x() { return person.position.x; },
      get z() { return person.position.z; },
      person,
      door,
      kiosk
    };
  };
})(Bigo, THREE);
