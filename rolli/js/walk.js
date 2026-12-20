'use strict';

// The same visitor, steering and route finder serve the street and palace.
(function (R, T) {
  const door = [2, -.6];
  const start = [76, -2.93], bend = [10, -3.5];
  R.streetRoute = [start, bend, door];
  const inside = [2, 4.35];
  const initialYaw = Math.atan2(start[0] - door[0], start[1] - door[1]);
  const streetPitch = .09;
  const smooth = t => (t = T.MathUtils.clamp(t, 0, 1)) * t * (3 - 2 * t);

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

    // The figure faces -Z.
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
    const contact = mesh(person, new T.CircleGeometry(.5, 24), shade, 0, .03, 0);
    contact.rotation.x = -Math.PI / 2;
    contact.scale.set(1.25, .85, 1);
    let phase = 0;
    function stride(distance, reading = false) {
      phase += distance * 4.68;
      const swing = distance ? Math.sin(phase) : 0;
      for (const { d, arm, leg, shin } of limbs) {
        arm.rotation.x = -d * swing * .54;
        leg.rotation.x = d * swing * .52;
        shin.rotation.x = distance ? -.61 * Math.max(0, d * Math.cos(phase)) : 0;
      }
      body.position.y = distance ? .034 * swing ** 2 : 0;
      head.rotation.y = -.083 * swing;
      head.rotation.x = reading ? -.16 : 0;
    }
    return { person, stride };
  }

  // Rasterise the second piano nobile once. Stroke into the free area to keep
  // shoulders clear of jambs, stair voids and the open sides of the courtyard.
  function passage(barriers) {
    const P = window.PALAZZO, fp = P.footprint, scale = 16;
    const mask = document.createElement('canvas');
    mask.width = 56 * scale;
    mask.height = 37 * scale;
    const ctx = mask.getContext('2d');
    ctx.scale(scale, scale);
    ctx.translate(38, 1);
    ctx.lineWidth = .58;
    ctx.lineJoin = 'round';
    function ring(points) {
      points.forEach(([x, z], i) => ctx[i ? 'lineTo' : 'moveTo'](x, z));
      ctx.closePath();
    }
    function obstacle(o, holes = []) {
      ctx.beginPath();
      ring(o);
      holes.forEach(ring);
      ctx.fill('evenodd');
      ctx.stroke();
    }
    function circle([x, z], r) {
      ctx.beginPath();
      ctx.arc(x, z, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    const wing = fp.palazzetto_upper;
    ctx.beginPath();
    ring(fp.main);
    ring(wing);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    for (const outline of [fp.main, wing]) {
      outline.forEach(([x, z], i) => {
        if (i === (outline === wing ? 3 : 2)) return;
        ctx.beginPath();
        ctx.moveTo(x, z);
        ctx.lineTo(...outline[(i + 1) % outline.length]);
        ctx.stroke();
      });
    }
    for (const { o, h } of P.floors[R.walkFloor].walls) obstacle(o, h);
    obstacle(fp.courtyard_hole);
    circle(fp.albini_center, fp.albini_radius);
    P.columns.loggia_f1_f3.forEach(c => circle(c, .4));
    barriers.forEach(o => obstacle(o));
    const { width, height } = mask, pixels = ctx.getImageData(0, 0, width, height).data;
    return (x, z) => {
      const a = Math.floor((x + 38) * scale), b = Math.floor((z + 1) * scale);
      return a >= 0 && a < width && b >= 0 && b < height && pixels[4 * (b * width + a) + 3] > 192;
    };
  }

  R.walker = function (scene, camera, kit, { target, rings, streetY, barriers }) {
    const { person, stride } = visitor(scene, kit);
    const keys = new Set();
    const ray = new T.Raycaster();
    const floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
    const point = new T.Vector3(), from = new T.Vector3(), aim = new T.Vector3();
    const porch = new T.Vector3(3.2, 2.1, -6.1), porchAim = new T.Vector3(2, 3, 1);
    const end = new T.Vector3(1.56, 2.08, 2.12), mapAim = new T.Vector3(1.08, 1.39, 6.1);
    const readingYaw = Math.atan2(inside[0] - R.stand.x, inside[1] - R.stand.z);
    const lookAt = new T.Vector3();
    const rooms = window.PALAZZO.rooms.filter(r => r.floor === R.walkFloor);
    const stair = window.PALAZZO.floors[R.walkFloor].stairs[0];
    const tread = (stair.x1 - stair.x0) / stair.steps;
    const landing = { x: stair.x1 + .85, z: (stair.z0 + stair.z1) / 2 };
    let climbing = false;
    let x, z, yaw, pitch, route, entry, level, indoor;

    function inRing(ring, px, pz) {
      let hit = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [a, b] = ring[i], [c, d] = ring[j];
        if ((b > pz) !== (d > pz) && px < a + (pz - b) * (c - a) / (d - b)) hit = !hit;
      }
      return hit;
    }
    function built(px, pz) {
      for (const r of rings) {
        if (px < r.x0 - .3 || px > r.x1 + .3 || pz < r.z0 - .3 || pz > r.z1 + .3) continue;
        if (inRing(r.ring, px, pz)) return true;
      }
      return false;
    }
    const portal = (px, pz) => Math.abs(px - door[0]) < 1.25 && pz > -.65 && pz < 1.2;
    function street(px, pz) {
      // Keep shoulders and camera clear of projecting sills and the forecourt corners.
      const edge = RolliStreet.outline, pad = .55;
      return inRing(edge, px - pad, pz - pad) && inRing(edge, px + pad, pz - pad) &&
        inRing(edge, px - pad, pz + pad) && inRing(edge, px + pad, pz + pad) && !built(px, pz);
    }
    // The follow camera can look over the stairwell, but walking stops at the landing.
    const cameraClear = (px, pz) => level >= 0 ? indoor(px, pz) : portal(px, pz) || street(px, pz);
    const clear = (px, pz) => cameraClear(px, pz) && !(level >= 0 && px > stair.x0 - .3 && px < stair.x1 + .3 &&
      pz > stair.z0 - .3 && pz < stair.z1 + .3);
    function ground(px, pz) {
      if (level < 0) return pz > -.2 && Math.abs(px - door[0]) < 2 ? 0 : streetY(px) + .08;
      const below = climbing ? Math.max(0, (stair.x1 - px) / tread - .5) * stair.rise : 0;
      return window.PALAZZO.floors[level].y0 + .045 - below;
    }

    // Find a route on a small grid, then drop waypoints that have a clear line of sight.
    function pathTo(tx, tz) {
      const grid = level >= 0 ? .2 : .5;
      function free(a, b, c, d) {
        const n = Math.ceil(Math.hypot(c - a, d - b) / (grid * .4));
        for (let i = 1; i <= n; i++) if (!clear(a + (c - a) * i / n, b + (d - b) * i / n)) return false;
        return true;
      }
      const dest = [tx, tz];
      if (free(x, z, tx, tz)) return [dest];
      const queue = [[x, z, null]], visited = new Set();
      for (let i = 0; i < queue.length && i < 60000; i++) {
        const node = queue[i], [a, b] = node;
        if (Math.hypot(a - tx, b - tz) < .6 && free(a, b, tx, tz)) {
          const path = [dest];
          for (let p = node; p[2]; p = p[2]) {
            if (!free(p[2][0], p[2][1], ...path[0])) path.unshift([p[0], p[1]]);
          }
          return path;
        }
        for (const [dx, dz] of [[0, -grid], [-grid, 0], [grid, 0], [0, grid]]) {
          const u = a + dx, v = b + dz;
          const key = Math.round((u - x) / grid) + 4096 * Math.round((v - z) / grid);
          if (!visited.has(key) && clear(u, v) && clear(u - dx / 2, v - dz / 2)) {
            visited.add(key);
            queue.push([u, v, node]);
          }
        }
      }
      return [];
    }

    function stop() {
      if (climbing) {
        x = landing.x;
        climbing = false;
      }
      keys.clear();
      route = [];
      stride(0);
    }
    function reset() {
      stop();
      level = -1;
      [x, z] = start;
      yaw = initialYaw;
      pitch = streetPitch;
      person.rotation.y = yaw;
      person.visible = true;
      entry = 0;
    }
    function enter(id, animateArrival = false) {
      const room = id === null ? landing : rooms.find(r => r.id === id);
      if (!room) throw new Error(`Not on the second piano nobile: ${id}`);
      stop();
      entry = 0;
      level = R.walkFloor;
      indoor ??= passage(barriers);
      ({ x, z } = room);
      if (!clear(x, z)) throw new Error(`Blocked palace entrance: ${level} ${id}`);
      if (room === landing) {
        yaw = -Math.PI / 2;
        pitch = -.26;
        climbing = animateArrival;
        if (climbing) x = stair.x1 - 5.5 * tread;
      } else {
        yaw = id === 'primavera' || id === 'autunno' ? Math.PI / 2 + .18 :
          id === 'loggia_rovine' ? Math.PI - .48 : id === 'inverno' ? 0 : Math.PI;
        pitch = R.seasons.includes(id) ? .09 : -.08;
      }
      person.rotation.y = yaw;
    }
    function visit(id) {
      stop();
      const room = rooms.find(r => r.id === id);
      if (level !== R.walkFloor || !room) return false;
      route = pathTo(room.x, room.z);
      return route.length > 0;
    }
    function guide() {
      if (entry) return;
      keys.clear();
      const viaCentre = x > bend[0];
      const waypoint = viaCentre ? bend : door;
      yaw = Math.atan2(x - waypoint[0], z - waypoint[1]);
      pitch = streetPitch;
      route = pathTo(...waypoint);
      if (viaCentre && route.length) route.push(door);
    }
    function followTarget() {
      const dx = Math.sin(yaw), dz = Math.cos(yaw);
      let d = 0;
      while (d < (level >= 0 ? 3.1 : 6.2) && cameraClear(x + dx * (d + .1), z + dz * (d + .1))) d += .1;
      return [d, dx, dz];
    }
    function follow() {
      let [d, dx, dz] = followTarget();
      if (level >= 0) d *= 1 - smooth((pitch - .14) / .45);
      const y = ground(x, z);
      camera.position.set(x + d * dx, y + 1.73 + (level >= 0 ? .19 : .055) * d, z + d * dz);
      aim.set(x - dx * 3, y + 1.91 + (d + 3) * Math.tan(pitch), z - dz * 3);
      camera.lookAt(aim);
      person.visible = d > 1.08;
    }
    const kioskFov = aspect => Math.max(35, 2 * Math.atan(.49 / aspect) * 180 / Math.PI);
    function kioskView(aspect) {
      camera.fov = kioskFov(aspect);
      camera.position.copy(end);
      camera.lookAt(mapAim);
      person.position.set(inside[0], .045, inside[1]);
      person.rotation.y = readingYaw;
      person.visible = true;
      stride(0, true);
    }
    function view(aspect, up = false) {
      const near = smooth(entry / .34), inward = smooth((entry - .24) / .63), approach = smooth((entry - .34) / .66);
      camera.fov = (level >= 0 ? 79 : 64) + T.MathUtils.clamp((1.12 - aspect) * 42, 0, 29);
      person.position.set(x, ground(x, z), z);
      if (up || (level >= 0 && pitch >= .59)) {
        person.visible = false;
        camera.position.set(x, ground(x, z) + 1.64, z);
        camera.rotation.set(up ? Math.PI / 2 : pitch, up ? 0 : yaw, 0, 'YXZ');
        if (up) camera.fov = Math.min(134, Math.max(111, 2 * Math.atan(1.32 / aspect) * 180 / Math.PI));
      } else if (!entry) follow();
      else {
        camera.fov = T.MathUtils.lerp(camera.fov, kioskFov(aspect), approach);
        camera.position.lerpVectors(from, porch, near).lerp(end, approach);
        lookAt.copy(aim).lerp(porchAim, near).lerp(mapAim, approach);
        camera.lookAt(lookAt);
        person.position.set(door[0], .045, door[1] + (inside[1] - door[1]) * inward);
        person.rotation.y = T.MathUtils.lerp(Math.PI, readingYaw, smooth((entry - .75) / .25));
        person.visible = true;
      }
    }
    function arrive(paused) {
      stop();
      yaw = Math.PI;
      x = door[0];
      z = door[1];
      follow();
      from.copy(camera.position);
      entry = paused ? 1 : .001;
    }
    function step(dt, paused) {
      if (climbing) {
        const travel = Math.min(landing.x - x, dt * 1.35);
        x += travel;
        if (paused || x >= landing.x) stop();
        else stride(travel);
        return climbing;
      }
      if (entry) {
        if (entry === 1) return false;
        entry = paused ? 1 : Math.min(1, entry + dt / 5.2);
        stride(entry > .24 && entry < .87 && !paused ? dt * 1.6 : 0, entry >= .87);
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
        if ((level >= 0 || route[0] === door) && len > .02) {
          const turn = Math.atan2(x - a, z - b) - yaw;
          yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 7);
        }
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
      if (level < 0 && Math.hypot(x - door[0], z - door[1]) < .8) {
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
      reset, stop, guide, step, view, kioskView, enter, visit,
      tap(ndc) {
        if (entry) return;
        stop();
        ray.setFromCamera(ndc, camera);
        if (level < 0 && target && ray.intersectObject(target, true).length) { guide(); return; }
        floor.constant = -ground(x, z);
        if (ray.ray.intersectPlane(floor, point) && clear(point.x, point.z)) route = pathTo(point.x, point.z);
        return route.length > 0;
      },
      finishRoute() {
        while (route.length && step(.1, true)) { /* Skip frames for reduced motion or Pause. */ }
        if (entry) entry = 1;
      },
      key(k, down) {
        if (entry) return;
        if (down && climbing) stop();
        if (down) { route = []; keys.add(k); } else keys.delete(k);
      },
      turn(dx, dy) {
        if (!entry) {
          yaw -= dx * .006;
          pitch = T.MathUtils.clamp(pitch + dy * .004, -.53, level >= 0 ? 1.55 : 1.15);
        }
      },
      look() { yaw = person.rotation.y; pitch = level >= 0 ? -.12 : streetPitch; },
      clear,
      get facing() { return person.rotation.y; },
      get level() { return level; },
      get inside() { return entry === 1; },
      get entering() { return entry > 0; },
      get routing() { return route.length > 0; },
      get keysDown() { return keys.size > 0; },
      get x() { return x; },
      get z() { return z; },
      get room() {
        return rooms.find(r => r.floor === level &&
          Math.abs(x - r.x) <= r.w / 2 && Math.abs(z - r.z) <= r.d / 2);
      },
      person,
      door
    };
  };
})(Rolli, THREE);
