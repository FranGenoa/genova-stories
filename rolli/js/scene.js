'use strict';

// Scene and cameras for each stop. The city, palace and rooms come from street.js, palazzo.js and rooms.js.
(function (R, T) {
  R.build = function (canvas, context, redraw) {
    const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, logarithmicDepthBuffer: true });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(56, 1, .08, 12000);
    const dark = document.documentElement.dataset.theme === 'dark';

    // Colours come from the shared theme, as in the Bigo and Lanterna stories.
    const theme = getComputedStyle(document.documentElement);
    const color = key => new T.Color(theme.getPropertyValue('--cp-' + key).trim());
    const mix = (a, b, f) => a.clone().lerp(b, f);
    const linear = tint => tint.clone().convertSRGBToLinear();
    const paper = color(dark ? 'text' : 'surface'), ink = color(dark ? 'surface' : 'text');
    const blue = color('link'), gold = color('warning'), slate = mix(ink, blue, .21);
    const stone = mix(mix(paper, gold, .16), ink, .16);
    const clay = mix(mix(color('danger'), gold, .38), ink, .23);
    const V = (x, y, z) => new T.Vector3(x, y, z);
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

    // Sky and haze: the far city fades into the horizon colour.
    const horizon = mix(paper, blue, .105), reach = 9000;
    scene.fog = new T.FogExp2(linear(horizon), .00031);
    const sky = new T.SphereGeometry(reach, 36, 40), shades = [], positions = sky.attributes.position;
    for (let j = 0; j < positions.count; j++) {
      const t = Math.sqrt(Math.max(0, positions.getY(j) / reach));
      shades.push(...linear(mix(horizon, blue, .82 * t)).toArray());
    }
    sky.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
    mesh(scene, sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false }));
    scene.add(new T.HemisphereLight(paper, stone, .65));
    const sun = new T.DirectionalLight(paper, .66);
    sun.target.position.set(78, 12, -5);
    sun.position.copy(sun.target.position).add(V(-80, 110, 52));
    scene.add(sun, sun.target);
    // The street is static. Refresh the local shadow map only when a cutaway
    // changes the set of opaque buildings, not while the visitor is walking.
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -144, right: 144, top: 148, bottom: -148, near: 1, far: 340 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = .12;
    sun.shadow.bias = -.0002;

    const street = RolliStreet.build(dark);
    scene.add(street.group);
    const palazzo = PalazzoRosso.build(dark, street.palace);
    palazzo.exterior.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
    palazzo.setPinsVisible(false);
    scene.add(palazzo.group);
    const rooms = PalazzoRooms.build(palazzo, dark, redraw);
    const kit = { mesh, box, material, colors: { paper, slate, ink, stone, blue, gold, clay, mix } };
    const kiosk = R.kiosk(scene, kit);
    const walk = R.walker(scene, camera, kit, { target: palazzo.exterior, rings: street.rings,
      streetY: street.viaGaribaldiY, barriers: rooms.barriers });
    const ray = new T.Raycaster();

    const P = window.PALAZZO, S = window.STREET;
    const floorY = i => P.floors[i].y0;
    const landmark = id => S.landmarks.find(l => l.id === id);
    const deck = P.rooms.find(r => r.id === 'mirador');
    const mirador = V(deck.x, P.meta.mirador_y + 1.8, deck.z);
    const bearing = (from, l) => Math.atan2(l.x - from.x, -(l.z - from.z));
    const views = {
      harbour: (bearing(mirador, landmark('bigo')) + bearing(mirador, landmark('sanlorenzo')) - 2 * Math.PI) / 2,
      lanterna: bearing(mirador, landmark('lanterna')),
      castelletto: bearing(mirador, landmark('castelletto'))
    };
    let width = 1, height = 1, fit = 1, current, shadowState;
    // The panel and transit line cover part of the canvas, so centre the view in the free area.
    function resize(w, h, left = 0, bottom = 0) {
      width = w;
      height = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      fit = Math.max(.3, (w - left) / h);
      if (left || bottom) camera.setViewOffset(w, h, -left / 2, bottom / 2, w, h);
      else camera.clearViewOffset();
    }

    function draw(s) {
      const { stop, phase, yaw, pitch, zoom } = s;
      const roaming = R.roaming(s);
      const key = `${stop}:${phase}:${s.plan}`;
      kiosk.update(s);
      street.palace.visible = !(stop === 0 && walk.entering);
      if (key !== current) {
        current = key;
        const interior = roaming || (stop === 5 && phase === 2);
        const peel = interior ? R.walkFloor : stop === 2 ? 0 : stop === 3 ? phase : 5;
        palazzo.setPeel(peel, interior || stop === 2);
        rooms.show(interior);
        street.group.visible = stop !== 2;
        // Keep the city solid beyond the windows, but fade it around cutaways.
        const focus = (stop === 1 && phase === 2) || stop === 2 || s.plan;
        street.setFocus(focus);
        const state = `${focus}:${palazzo.exterior.visible}`;
        if (state !== shadowState) {
          renderer.shadowMap.needsUpdate = true;
          shadowState = state;
        }
        street.rolliOverlay.visible = stop === 1 && phase === 1;
      }
      walk.person.visible = stop === 0 || (s.plan && phase === R.walkFloor && walk.level === phase);
      camera.fov = 54;
      camera.zoom = 1;
      function orbit(centre, distance, az0, elevation, extent, limit = 64) {
        const el = T.MathUtils.clamp(elevation + pitch, stop === 1 && phase < 2 ? .52 : .12, 1.46);
        const az = yaw + az0;
        const requested = Math.max(distance, extent / fit) * zoom;
        const radius = Math.min(requested, limit);
        camera.zoom = radius / requested;
        camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
          .multiplyScalar(radius).add(centre);
        camera.lookAt(centre);
      }
      // az is a compass bearing: 0 looks north along -z, π/2 looks east.
      function look(position, az, el) {
        camera.position.copy(position);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(T.MathUtils.clamp(el + pitch, -1.48, 1.48), -az - yaw, 0);
      }
      const north = Math.PI;
      if (stop === 0) walk.view(fit);
      else if (stop === 2) walk.kioskView(fit);
      else if (roaming) {
        walk.view(fit, s.up);
        rooms.illuminate(walk.x, walk.z);
      }
      else if (stop === 1 && phase < 2) orbit(V(83, 12, -4), 193, north - .4, .92, 285, Infinity);
      else if (stop === 1) orbit(V(1, 15, 9), 60, north - .48, .47, 52, 60);
      else if (stop === 3) orbit(V(-10, floorY(phase) + 1, 18), 64, north - .36, 1.1, 64, 68);
      else {
        camera.fov = stop === 6 ? 70 : 74;
        if (stop === 5 && phase === 2) {
          look(V(1.94, floorY(R.walkFloor) + 1.75, 32.1), Math.PI, -.04);
          rooms.illuminate(1.94, 32.1);
        }
        else if (stop === 5) look(V(1.5, floorY(R.walkFloor) + 1.65, 28.44), 0, -1.03);
        else {
          const az = [views.harbour, views.lanterna, views.castelletto][phase];
          look(mirador, az, [-.1, -.065, .05][phase]);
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
      const ground = x => street.viaGaribaldiY(x);
      const roomPin = room => pin(room.id, V(room.x, floorY(room.floor) + 1.6, room.z));
      if (roaming) {
        if (!s.up) {
          const room = walk.room;
          if (room) {
            // Keep the room card accessible without covering the canvases or the skyline.
            pins.push([room.id, width - Math.min(210, width * .42), height < 500 ? 74 : 97]);
          }
        }
      } else if (stop === 0) {
        if (!walk.entering) {
          pin('rosso', V(2, 23, 0));
          for (const [name, x, z] of S.osmNames) {
            if (Math.abs(walk.x - x) < 60) pin(name, V(x, ground(x) + 10, z > 0 ? 1.1 : -6));
          }
          pin('Palazzo Doria Tursi', V(34, 15, -6.7));
        }
      } else if (stop === 1 && phase < 2) {
        for (const r of S.rolli) {
          const x = r.fx, z = r.side === 'S' ? 7 : -14;
          const rolls = r.bussoli.filter(Boolean).length;
          const name = phase === 0
            ? `${r.num} · ${R.palaces[r.num]}`
            : `${r.num} · ${r.bussoli.map(b => b || '–').join(' ')}`;
          pin(name, V(x, ground(x) + (phase === 1 ? 3 + rolls * 3.2 : 24), phase === 1 ? (r.side === 'S' ? -.9 : r.fz + 1.3) : z));
        }
        if (!phase) for (const [name, x, z] of S.osmNames) {
          if (name === 'Palazzo delle Torrette') pin(name, V(x, 15, z));
        }
      } else if (stop === 1) {
        pin('rosso', V(2, 25, 0));
        const [x, z] = R.streetRoute[1];
        pin('street', V(x, ground(x) + 1, z));
      } else if (stop === 3) {
        for (const room of P.rooms) if (room.floor === phase) roomPin(room);
      } else if (stop === 5 && phase === 1) {
        pin('cortile', V(1.5, 1.6, 24.5));
      } else if (stop === 6) {
        const at = (id, lift) => { const l = landmark(id); return V(l.x, l.y + lift, l.z); };
        if (phase === 0) {
          pin('bigo', at('bigo', 42));
          pin('sanlorenzo', at('sanlorenzo', 62));
        } else if (phase === 1) pin('lanterna', at('lanterna', 118));
        else pin('castelletto', at('castelletto', 10));
      }
      return pins;
    }

    function tap(x, y, s) {
      const ndc = new T.Vector2(x / width * 2 - 1, 1 - y / height * 2);
      if (s.stop === 2) {
        ray.setFromCamera(ndc, camera);
        return kiosk.hit(ray);
      }
      if (s.stop === 0) walk.tap(ndc);
      else if (R.roaming(s) && !walk.tap(ndc)) return { blocked: true };
    }
    // The visitor faces local -Z. The street map doubles the north–south scale.
    function heading() {
      return Math.atan2(-2 * Math.cos(walk.facing), -Math.sin(walk.facing)) * 180 / Math.PI;
    }
    return { resize, draw, tap, heading, walk, rings: street.rings, setPixelRatio: r => renderer.setPixelRatio(r) };
  };
})(Rolli, THREE);
