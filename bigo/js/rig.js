'use strict';

(function (B, T) {
  const tau = Math.PI * 2;
  B.build = function (canvas, context) {
    const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, logarithmicDepthBuffer: !!B.city });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(56, 1, .065, B.city ? 16000 : 900);
    const { V, mesh, rod, box, material, paper, steel, slate, ink, stone, red, signal, blue, gold, clay, mix, water, quay } = B.port(scene);
    // Viewpoints from the top of the ride: real landmark positions when the mapped city is loaded.
    const sites = B.city && B.city.pins;
    const landmark = {
      magazzini: sites ? V(...sites.magazzini).add(V(0, 2, 0)) : V(-104, 19, -89),
      lanterna: sites && V(...sites.lanterna).add(V(0, 112, 0)),
      oldCity: sites ? V(...sites.oldCity) : V(20, 24, 90),
    };
    const bearing = p => Math.atan2(p.x, -p.z);
    const view = sites
      ? { harbour: (bearing(landmark.magazzini) + bearing(landmark.lanterna)) / 2, town: bearing(landmark.oldCity) }
      : { harbour: -.95, town: 2.95 };
    const group = (parent = scene) => {
      const g = new T.Group();
      parent.add(g);
      return g;
    };
    const lift = group(), canopy = group(), other = group();
    const base = V(16, .6, -41), head = V(0, 54, 0);
    const roofTips = [V(44, 38, -28), V(46, 38, -59)];
    const upright = V(16, 47, -41);
    const backs = [V(-13, 22, -33), V(-14, 26, -47), V(-4, 29, -65), V(14, 33, -72)];
    const disk = (parent, tint, r, h, y, x = 0, z = 0) =>
      mesh(parent, new T.CylinderGeometry(r, r, h, 64), tint, x, y, z);
    disk(scene, slate, 5.3, 2.6, -.88, base.x, base.z);
    disk(scene, steel, 5.12, .24, .48, base.x, base.z);
    const foundations = group();
    for (const x of [13, 19]) {
      disk(foundations, stone, 1.25, 9, -6, x, -41);
      box(foundations, slate, 5, 1, 7, x, -10.5, -41);
    }
    function boom(parent, tip, radius) {
      const foot = base.clone().addScaledVector(V(tip.x - base.x, 0, tip.z - base.z).normalize(), 2.4);
      const points = [0, .1, .37, .63, .88, 1], widths = [.38, .67, 1, 1, .72, .46];
      let p = foot;
      for (let i = 1; i < points.length; i++) {
        const q = foot.clone().lerp(tip, points[i]);
        rod(parent, steel, p, q, widths[i - 1] * radius, widths[i] * radius, 20);
        p = q;
      }
      disk(parent, slate, .58, .64, .88, foot.x, foot.z);
    }
    boom(lift, head, 1.15);
    boom(other, upright, .73);
    for (const tip of backs) {
      boom(other, tip, .76);
      rod(other, slate, tip, upright, .067);
      rod(other, slate, tip, V(tip.x, -2, tip.z), .048);
    }
    for (const tip of roofTips) boom(canopy, tip, .88);
    for (const tip of [backs[2], backs[3]]) rod(lift, slate, head, tip, .075);
    for (let i = 0; i < 2; i++) {
      rod(canopy, slate, roofTips[i], upright, .064);
      rod(canopy, slate, roofTips[i], backs[i], .068);
    }
    // Follow Ponte Embriaco's sloping edges. The mapped quay already includes the pier.
    if (!sites) box(scene, stone, 32, 2.5, 92, 50, -1.25, -50).rotation.y = .06;
    const arch = (n, u) => {
      const z = -33 - n * 11, across = (u - .5) * 36;
      return V(49.6 + .06 * (z + 50) + across, 5 + 8 * Math.sin(Math.PI * u), z - .06 * across);
    };
    for (let n = 0; n < 4; n++) {
      const curve = new T.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => arch(n, i / 16)));
      mesh(canopy, new T.TubeGeometry(curve, 32, .22, 8), steel);
      const tip = roofTips[n < 2 ? 0 : 1];
      const node = tip.clone().add(V(0, -2, 0));
      rod(canopy, steel, tip, node, .15, .56);
      for (let j = 0; j <= 7; j++) rod(canopy, slate, node, arch(n, j / 7), .047);
      for (const end of [0, 1]) {
        const p = arch(n, end);
        rod(canopy, steel, p, p.clone().add(V(end ? -4 : 4, -5, 0)), .14);
      }
    }
    for (let n = 0; n < 5; n++) {
      const fabric = new T.PlaneGeometry(1, 1, 32, 12);
      const p = fabric.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) + .5, v = p.getY(i) + .5;
        const a = arch(n - .95 + v * .9, u);
        p.setXYZ(i, a.x + Math.cos(Math.PI * u) * Math.sin(Math.PI * v) * 2,
          a.y - .45 - Math.sin(Math.PI * v) * 1.3, a.z);
      }
      fabric.computeVertexNormals();
      mesh(canopy, fabric, paper);
    }
    // Colours follow Porto Antico's 2026 restoration photos: white steel, dark rigging and
    // fittings, a blue band round the cabin. Only the head pulleys and guide clamps are red.
    const cradle = group(), guides = group(), suspension = group(), landing = group();
    const spread = 3.65, top = 51.5, sheaveY = 52.7, hook = 4.32, under = -.86;
    // Below the landing (illustrative layout): the winch drum and the two balance beams.
    const floorY = -6, beamY = -3.2, drumY = -3.4, drumR = .7, drumZ = -drumR;
    const rigging = mix(slate, ink, .35);
    rod(cradle, steel, head, V(0, sheaveY + .62, 0), .3, .2);
    for (const x of [-.55, .55]) {
      rod(cradle, slate, V(0, sheaveY + .64, 0), V(x, sheaveY, -.12), .05);
      rod(cradle, slate, V(0, sheaveY + .64, 0), V(x, sheaveY, .12), .05);
      mesh(cradle, new T.CylinderGeometry(.44, .44, .15, 28), signal, x, sheaveY, 0).rotation.x = Math.PI / 2;
      mesh(cradle, new T.CylinderGeometry(.11, .11, .26, 12), slate, x, sheaveY, 0).rotation.x = Math.PI / 2;
    }
    // Rocking cradle: the dark cross seen from below, with a guide cable at each end of the long arm.
    rod(cradle, slate, V(0, sheaveY - .44, 0), V(0, top, 0), .12);
    box(cradle, slate, spread * 2 + .3, .22, .26, 0, top, 0);
    box(cradle, slate, .26, .22, 2.6, 0, top, 0);
    for (const x of [-spread, spread]) {
      rod(cradle, slate, V(0, top + .9, 0), V(x, top, 0), .08);
      disk(cradle, slate, .2, .34, top, x);
      rod(guides, rigging, V(x, beamY, 0), V(x, top, 0), .047);
      disk(landing, slate, .26, .32, .16, x);
    }
    // Each rope rises from the frame, runs over a head pulley and comes back down through
    // the hollow column to the winch, so hauling it in lifts the cabin.
    const rope = new T.CylinderGeometry(.042, .042, 1, 6);
    const lifting = [-.99, .99].map(x => mesh(suspension, rope, rigging, x));
    for (const x of [-.11, .11]) rod(suspension, rigging, V(x, sheaveY, 0), V(x, drumY, 0), .042, .042, 6);
    const moving = group(), frame = group(moving), rotor = group(moving), cabin = group(rotor);
    // Landing: the cabin settles into a recess in the quay, inside a dark railing.
    const rim = mesh(landing, new T.RingGeometry(3.08, 3.72, 64), steel, 0, .015, 0);
    rim.rotation.x = -Math.PI / 2;
    const gap = Math.PI / 12, railR = 4.75, railTint = mix(slate, ink, .2);
    const onRail = (a, y) => V(railR * Math.sin(a), y, railR * Math.cos(a));
    for (let i = 0; i <= 22; i++) {
      const a = gap + i * (tau - 2 * gap) / 22;
      rod(landing, railTint, onRail(a, 0), onRail(a, 1.06), .035);
      if (i < 22) {
        const b = gap + (i + 1) * (tau - 2 * gap) / 22;
        for (const y of [.52, 1.06]) rod(landing, railTint, onRail(a, y), onRail(b, y), .028);
      }
    }
    // Frame: a central column with a yoke above and below. Its clamps ride on the guides.
    disk(frame, steel, .36, hook - under, (hook + under) / 2);
    for (const y of [under, 3.62]) {
      disk(frame, slate, y < 0 ? 2.3 : 1.2, .18, y);
      box(frame, slate, spread * 2 + .22, .18, .31, 0, y, 0);
      for (const x of [-spread, spread]) disk(frame, signal, .17, .42, y, x);
    }
    box(frame, slate, .31, .18, 4.6, 0, under, 0);
    box(frame, slate, 2.2, .14, .22, 0, hook, 0);
    for (const x of [-2.24, 2.24]) rod(frame, slate, V(x, 3.66, 0), V(0, hook, 0), .09);
    for (let i = 0; i < 6; i++) box(frame, ink, 5.6, .14, .2, 0, -.81, 0).rotation.y = i * Math.PI / 6;
    // Only the passenger drum turns about the guided chassis (Arup, p. 14).
    const door = Math.PI / 12;
    const band = (tint, r, y0, y1, gapped = true) => mesh(cabin, new T.CylinderGeometry(r, r, y1 - y0, 72, 1, true,
      gapped ? door : 0, gapped ? tau - 2 * door : tau), tint, 0, (y0 + y1) / 2, 0);
    band(paper, 3, -.62, 0, false);
    disk(cabin, slate, 2.98, .08, -.62);
    disk(cabin, mix(mix(clay, gold, .45), paper, .35), 2.97, .08, .01);
    band(paper, 3.02, 0, .22);
    band(mix(blue, ink, .28), 3.03, .22, .68);
    band(mix(blue, paper, .4), 3.036, .4, .5);
    band(paper, 3.02, .68, .86);
    const glass = new T.MeshBasicMaterial({
      color: mix(blue, slate, .62).convertSRGBToLinear(), transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide
    });
    mesh(cabin, new T.CylinderGeometry(2.99, 2.99, 1.76, 72, 1, true, door, tau - 2 * door), glass, 0, 1.74, 0);
    band(paper, 3.02, 2.62, 3.06, false);
    disk(cabin, paper, 3.03, .08, 3.06);
    for (let i = 0; i < 12; i++) {
      const a = door + i * 2 * door;
      box(cabin, paper, .2, 1.8, .09, 3 * Math.sin(a), 1.73, 3 * Math.cos(a)).rotation.y = a;
    }
    const handrail = mesh(cabin, new T.TorusGeometry(2.8, .035, 6, 64, tau - 2 * door), slate, 0, 1.02, 0);
    handrail.rotation.set(Math.PI / 2, 0, Math.PI / 2 + door);
    // Keep the four shade gaps aligned with the chassis, clear of the guide ropes.
    disk(frame, slate, 1.2, .46, 3.32);
    disk(frame, paper, 3.22, .12, 3.32);
    for (let k = 0; k < 4; k++) {
      const c = Math.PI / 4 + k * Math.PI / 2, n = 8, m = 10, points = [], index = [];
      for (let i = 0; i <= n; i++) {
        for (let j = 0; j <= m; j++) {
          const u = i / n, a = c + (j / m * 2 - 1) * .68, r = 3.15 + 1.08 * u;
          points.push(r * Math.sin(a), 3.36 - .22 * u ** 1.7, r * Math.cos(a));
          if (i < n && j < m) {
            const p = i * (m + 1) + j;
            index.push(p, p + m + 1, p + 1, p + m + 1, p + m + 2, p + 1);
          }
        }
      }
      const visor = new T.BufferGeometry();
      visor.setAttribute('position', new T.Float32BufferAttribute(points, 3));
      visor.setIndex(index);
      visor.computeVertexNormals();
      mesh(frame, visor, paper);
    }
    const roofRail = mesh(frame, new T.TorusGeometry(2.62, .03, 6, 64), steel, 0, 3.95, 0);
    roofRail.rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12 + .13;
      rod(frame, steel, V(2.62 * Math.sin(a), 3.38, 2.62 * Math.cos(a)), V(2.62 * Math.sin(a), 3.95, 2.62 * Math.cos(a)), .025);
    }
    box(frame, slate, .9, .57, .7, -1.25, 3.665, -1.3);
    // Sliding door, facing the quay. Illustrative: the photos do not show how it opens.
    const marker = group(cabin), leaves = [];
    for (const side of [-1, 1]) {
      const leaf = group(marker);
      mesh(leaf, new T.CylinderGeometry(3.045, 3.045, 2.58, 8, 1, true, side < 0 ? -door : 0, door), glass, 0, 1.33, 0);
      const edge = side * .012;
      box(leaf, slate, .07, 2.58, .06, 3.045 * Math.sin(edge), 1.33, 3.045 * Math.cos(edge));
      const far = side * door * .97;
      box(leaf, slate, .07, 2.58, .06, 3.045 * Math.sin(far), 1.33, 3.045 * Math.cos(far)).rotation.y = far;
      for (const y of [.06, 2.6]) {
        const a = side * door / 2;
        box(leaf, slate, 3.045 * door, .07, .06, 3.045 * Math.sin(a), y, 3.045 * Math.cos(a)).rotation.y = a;
      }
      leaves.push([leaf, side]);
    }
    const walk = B.walker(scene, camera,
      { mesh, box, material, colors: { paper, slate, ink, stone, red, blue, gold, clay, mix } }, moving);
    // Ticket kiosk beside the gap in the railing, as in the 2021 photos of the landing.
    const [kx, kz] = walk.kiosk;
    for (const dx of [-.7, .7]) {
      for (const dz of [-.7, .7]) rod(landing, railTint, V(kx + dx, 0, kz + dz), V(kx + dx, 2.5, kz + dz), .04);
    }
    mesh(landing, new T.BoxGeometry(1.4, 2.4, 1.4), glass, kx, 1.2, kz);
    box(landing, slate, 1.6, .14, 1.6, kx, 2.55, kz);
    box(landing, mix(blue, ink, .28), .06, .9, .7, kx - .74, 1.75, kz);
    // Motor room under the landing. Arup places it here and names its two jobs; no published
    // drawing shows its layout, so the machines are simple stand-ins.
    const below = group(), room = group(below), drive = group(below), balance = group(below);
    const concrete = mix(stone, ink, .22), machine = mix(slate, ink, .3), weight = mix(stone, ink, .45);
    const ghost = (tint, opacity) => {
      const m = material(tint).clone();
      m.transparent = true;
      m.opacity = opacity;
      m.depthWrite = false;
      return m;
    };
    const wall = ghost(concrete, .3);
    box(room, concrete, 19.6, .3, 7, 0, floorY - .15, 0);
    box(room, wall, 19.6, 5, .25, 0, floorY + 2.5, -3.5);
    for (const side of [-1, 1]) box(room, wall, .25, 5, 7, side * 9.8, floorY + 2.5, 0);
    const outline = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(19.6, 5, 7)),
      new T.LineBasicMaterial({ color: slate.clone().convertSRGBToLinear() }));
    outline.position.set(0, floorY + 2.5, 0);
    room.add(outline);
    mesh(room, new T.CylinderGeometry(3.85, 3.85, 1, 48, 1, true), wall, 0, -.5, 0);
    // Winch: a motor and gearbox turn a drum that winds in the ropes from the head pulleys.
    const spool = group(drive);
    spool.position.set(0, drumY, drumZ);
    mesh(spool, new T.CylinderGeometry(drumR, drumR, 1.3, 32), steel).rotation.z = Math.PI / 2;
    for (const x of [-.7, .7]) mesh(spool, new T.CylinderGeometry(drumR + .16, drumR + .16, .08, 32), machine, x).rotation.z = Math.PI / 2;
    box(spool, machine, 1.28, .12, .1, 0, drumR, 0);
    for (const x of [-.9, .9]) {
      box(drive, machine, .16, drumY - floorY, 1.2, x, (drumY + floorY) / 2, drumZ);
    }
    box(drive, machine, 3.8, .3, 1.6, .8, floorY + .15, drumZ);
    box(drive, machine, .8, .9, .9, 1.45, drumY, drumZ);
    mesh(drive, new T.CylinderGeometry(.48, .48, 1.4, 24), mix(blue, ink, .45), 2.55, drumY, drumZ).rotation.z = Math.PI / 2;
    box(drive, machine, 1.8, drumY - .48 - floorY - .3, .8, 2.2, (drumY - .48 + floorY + .3) / 2, drumZ);
    mesh(drive, new T.CylinderGeometry(.62, .62, .1, 24), ink, -1.1, drumY, drumZ).rotation.z = Math.PI / 2;
    // Balance beams: each guide is pinned to the inner end, the fulcrum is at the outer end and
    // the weight hangs between them, so it keeps pulling the guide down at a steady tension.
    for (const side of [-1, 1]) {
      const pivot = side * 8.6;
      box(balance, concrete, 2.2, .3, 1.3, pivot, floorY + .15, 0);
      for (const dz of [-.36, .36]) {
        for (const dx of [-.8, .8]) rod(balance, machine, V(pivot + dx, floorY + .3, dz), V(pivot, beamY - .12, dz), .07);
      }
      mesh(balance, new T.CylinderGeometry(.2, .2, .95, 16), ink, pivot, beamY, 0).rotation.x = Math.PI / 2;
      box(balance, machine, 5.8, .42, .46, side * 6.2, beamY, 0);
      mesh(balance, new T.CylinderGeometry(.16, .16, .6, 12), ink, side * spread, beamY, 0).rotation.x = Math.PI / 2;
      rod(balance, machine, V(side * 6.2, beamY, 0), V(side * 6.2, beamY - 1.05, 0), .06);
      box(balance, weight, 1.5, 1.5, 1.5, side * 6.2, beamY - 1.8, 0);
    }
    below.visible = false;
    const faded = material(steel).clone();
    faded.transparent = true;
    faded.opacity = .16;
    faded.depthWrite = false;
    const wet = water.material.clone();
    wet.transparent = true;
    wet.opacity = .32;
    wet.depthWrite = false;
    function highlight(g, mat) {
      g.traverse(m => {
        if (!m.isMesh) return;
        if (!m.userData.original) m.userData.original = m.material;
        m.material = mat || m.userData.original;
      });
    }
    // The Millo frontage begins about 24 m behind the lift.
    const quayRadius = 22;
    let width, height, fit = 1, freeHeight = 1, current;
    // The panel and transit line cover part of the canvas, so centre the view in the free area.
    function resize(w, h, left = 0, bottom = 0) {
      width = w;
      height = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      fit = Math.max(.3, (w - left) / h);
      freeHeight = (h - bottom) / h;
      if (left || bottom) camera.setViewOffset(w, h, -left / 2, bottom / 2, w, h);
      else camera.clearViewOffset();
    }
    function draw(s, pose) {
      const { stop, phase, yaw, pitch, zoom } = s;
      const key = `${stop}:${phase}`;
      const underQuay = (stop === 2 && phase === 1) || (stop === 3 && phase === 0);
      const showFrame = stop === 4 && phase === 0;
      if (key !== current) {
        current = key;
        // Focus by fading the context, so every part keeps its real colour.
        highlight(canopy, stop === 1 && phase === 0 ? faded : null);
        highlight(lift, stop === 1 && phase === 1 ? faded : null);
        highlight(guides, stop === 2 ? faded : null);
        highlight(suspension, stop === 3 ? faded : null);
        highlight(frame, underQuay ? faded : null);
        highlight(landing, underQuay ? faded : null);
        highlight(cabin, underQuay || showFrame ? faded : null);
        highlight(drive, stop === 3 ? faded : null);
        highlight(balance, stop === 2 ? faded : null);
        below.visible = underQuay;
        quay.material = underQuay ? see : solid;
        foundations.visible = stop === 1;
        water.material = foundations.visible ? wet : materialWater;
      }
      const y = pose.height;
      moving.position.y = y;
      spool.rotation.x = -y / drumR;
      rotor.rotation.y = -pose.angle;
      const open = stop === 0 ? walk.doorOpen : 0;
      for (const [leaf, side] of leaves) leaf.rotation.y = side * open * door * 1.9;
      const upper = y + hook;
      for (const r of lifting) {
        r.position.y = (upper + sheaveY) / 2;
        r.scale.y = sheaveY - upper;
      }
      camera.fov = 54;
      camera.zoom = 1;
      function orbit(centre, distance, bearing, elevation, extent, limit = Infinity) {
        const el = T.MathUtils.clamp(elevation + pitch, .05, 1.46);
        const az = yaw + bearing;
        // Widen the lens rather than backing through the warehouse on tall screens.
        const requested = Math.max(distance, extent / fit) * zoom;
        const radius = Math.min(requested, limit);
        camera.zoom = radius / requested;
        camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
          .multiplyScalar(radius).add(centre);
        camera.lookAt(centre);
      }
      function look(position, az, el) {
        camera.position.copy(position);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(T.MathUtils.clamp(el + pitch, -1.48, 1.48), -az - yaw, 0);
      }
      if (stop !== 0) walk.ride(rotor, !underQuay && !showFrame && (stop < 5 || (stop === 5 && phase === 1)));
      if (stop === 0) {
        walk.view(fit);
      } else if (stop === 1) {
        orbit(V(24, 19, -35), 112, -1.06, .4, 108);
      } else if (stop === 2 && phase === 2) {
        orbit(V(0, 28, 0), 70 / freeHeight, -1.19, .17, 32);
      } else if (underQuay) {
        orbit(V(0, -2.2, 0), 22, -.42, .42, 22, quayRadius);
      } else if (stop === 2) {
        orbit(V(0, 4, 0), 16, -.46, .29, 12, quayRadius);
      } else if (stop === 3 && phase === 1) {
        orbit(V(0, top, 0), 12, .37, .17, 11);
      } else if (stop <= 4) {
        orbit(V(0, y + 2, 0), 12, -.87, .15, 11, quayRadius);
      } else if (stop === 5 && phase === 1) {
        orbit(V(0, y + 1.8, 0), 17, -.94, .15, 12, quayRadius);
      } else {
        camera.fov = 76;
        if (stop === 6 && phase === 0) {
          look(V(1.22, y + 1.8, -2.23), .83, -.7);
        } else if (sites && stop === 6 && phase === 2) {
          // Look down through one door pane so the near roof clears the handrail.
          look(V(.3, y + 1.7, 2.48), view.town, -.34);
        } else {
          const az = stop === 5 ? .59 + pose.angle : phase === 1 ? view.harbour : view.town;
          look(V(Math.sin(az) * 1.4, y + 1.7, -Math.cos(az) * 1.4), az, -.19);
        }
      }
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      const pins = [];
      function pin(label, p) {
        if (p.clone().applyMatrix4(camera.matrixWorldInverse).z >= 0) return;
        p.project(camera);
        pins.push([label, (p.x + 1) * width / 2, (1 - p.y) * height / 2]);
      }
      if (stop === 0) {
        if (!walk.inside) pin(0, V(0, 4.6, 0));
        else {
          pin('sheaves', V(.55, sheaveY + .2, 0));
          pin(3, V(.99, 30, 0));
          pin(4, V(-spread, 13, 0));
        }
      }
      if (stop === 1) {
        if (phase !== 1) pin(1, V(6, 35, -14));
        if (phase !== 0) pin(2, arch(1, .5));
        if (phase === 0) pin('support', V(16, -6, -41));
      }
      if (stop === 2) {
        if (phase === 1) {
          pin('drive', V(1.6, drumY + .9, drumZ));
          pin(3, V(.11, 2, 0));
        } else pin(3, V(.99, phase === 2 ? (upper + sheaveY) / 2 : 6, 0));
        if (phase === 2) pin(1, V(6, 35, -14));
      }
      if (stop === 3) {
        if (phase === 0) {
          pin(4, V(spread, 3, 0));
          pin('beams', V(-6.2, beamY + .4, 0));
          pin('weight', V(6.2, beamY - 1.1, 0));
        } else if (phase === 1) pin(5, V(0, top + 1, 0));
        else pin(4, V(spread, y + 6.5, 0));
        if (phase === 2) pin(6, V(-spread, y + 3.62, 0));
      }
      if (stop === 4) {
        if (phase !== 1) pin(6, V(-spread, y + 3.62, 0));
        if (phase) pin(7, V(0, 1.6, 3.05).applyMatrix4(marker.matrixWorld));
      }
      if (stop === 5 && phase === 1) pin(0, V(0, y + 3.4, 0));
      if (stop === 6) {
        if (!phase) pin(2, arch(1, .45));
        else if (phase === 1) {
          pin('Magazzini del Cotone', landmark.magazzini.clone());
          if (landmark.lanterna) pin('La Lanterna', landmark.lanterna.clone());
        } else pin(8, landmark.oldCity.clone());
      }
      return pins;
    }
    const materialWater = water.material, solid = quay.material, see = solid.clone();
    see.transparent = true;
    see.opacity = .22;
    see.depthWrite = false;
    function tap(x, y) {
      walk.tap(new T.Vector2(x / width * 2 - 1, 1 - y / height * 2));
    }
    // Heading of the walk camera, for the schematic quay map.
    function heading() {
      const f = camera.getWorldDirection(V(0, 0, 0));
      return Math.atan2(-f.z, f.x) * 180 / Math.PI;
    }
    return { resize, draw, tap, heading, walk, setPixelRatio: r => renderer.setPixelRatio(r) };
  };
})(Bigo, THREE);
