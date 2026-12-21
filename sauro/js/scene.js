'use strict';

// The 3D model: the Darsena, the hull and the interior in one scene, with a camera per stop and phase.
(function (S, T) {
  const F = S.form;
  const deckY = F.axis + F.radius + F.casing.rise;
  const floorY = F.axis + F.inside.floor;

  S.build = function (canvas, context) {
    const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, logarithmicDepthBuffer: true });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.localClippingEnabled = true;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(56, 1, .05, 16000);
    const pal = S.palette(T);

    // Everything the Darsena adds to the scene is "outside": hidden while the camera is aboard.
    const before = new Set(scene.children);
    const port = S.darsena(scene, pal);
    const outside = scene.children.filter(c => !before.has(c));
    const sky = { background: scene.background, fog: scene.fog };
    const { V, mesh, box, material } = port;

    const hull = S.hull(pal);
    port.lightHull(hull.group);
    scene.add(hull.group);
    const inner = S.interior(pal);
    scene.add(inner.group);
    const dark = pal.mix(pal.ink, pal.blue, .12).convertSRGBToLinear();

    const walkData = port.walk;
    const aftGang = F.gangways.find(g => g.id === 'aft');
    const aftHouse = F.housings.find(h => h.id === 'aft');
    const walk = S.walker(scene, camera, { mesh, box, material, pal }, {
      polygon: walkData.polygon,
      start: walkData.start,
      door: walkData.gangways.aft,
      ground: port.ground,
      boat: hull.group,
      aboard: [(aftGang.from + aftGang.to) / 2, deckY, .9],
      hatch: [(aftHouse.from + aftHouse.to) / 2, deckY, aftHouse.z],
      wide: { position: [-34, 11, -34], target: [-2, 2.5, 0] },
    });

    // Stops, phases and what each shows. Interior views come from the interior builder.
    const inside = {
      2: ['boarding', 'panels', 'motor'],
      3: ['diesels', 'batteries', 'mess'],
      4: ['helm', null, 'red'],
      5: ['wardroom', 'commander', 'sonar'],
      6: ['tubes', 'berths', 'exit'],
    };
    const roomsOf = {
      2: [['school'], ['school'], ['motor']],
      3: [['diesels'], ['galley', 'mess'], ['mess', 'galley']],
      4: [['control'], [], ['control']],
      5: [['wardroom', 'officers'], ['commander'], ['sonar', 'hatch']],
      6: [['torpedo'], ['torpedo', 'crew'], ['crew']],
    };
    const pinsOf = {
      2: [['stairAft', 'panels'], ['panels', 'exhibit'], ['shaft']],
      3: [['diesel1', 'diesel2', 'diesel3'], ['batteries'], ['messTable', 'stove']],
      4: [['helm', 'ballast', 'sactis', 'periscope', 'attackTube', 'ladder'], [], ['periscope', 'helm', 'sactis']],
      5: [['wardroomTable'], ['commanderBunk'], ['sonarConsole', 'hatch']],
      6: [['tubes', 'torpedoes'], ['berths', 'torpedoes'], ['stairForward']],
    };
    const cutaway = ['torpedo', 'crew', 'sonar', 'wardroom', 'control', 'diesels', 'motor'];
    const aboard = (stop, phase) => !!inside[stop] && !(stop === 4 && phase === 1);
    const scoping = (stop, phase) => stop === 4 && phase === 1;
    const periscopeTop = V(F.masts.find(m => m.id === 'search').x, deckY + F.sail.height + F.masts.find(m => m.id === 'search').rise + .4, 0);

    let width = 1, height = 1, fit = 1, freeHeight = 1, current = null, red = null;
    const tween = { t: 1, start: 0, pos: V(0, 0, 0), quat: new T.Quaternion(), fov: 56 };
    const goal = { pos: V(0, 0, 0), quat: new T.Quaternion(), fov: 56 };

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

    function setSpace(stop, phase) {
      const aboardNow = aboard(stop, phase);
      const cut = stop === 1 && phase === 2;
      for (const o of outside) o.visible = !aboardNow;
      scene.background = aboardNow ? dark : sky.background;
      scene.fog = aboardNow ? null : sky.fog;
      hull.group.visible = !aboardNow;
      hull.setMode(cut ? 'section' : 'solid');
      inner.group.visible = aboardNow || cut;
      inner.setClip(cut ? [hull.section] : null);
      inner.setFocus(null);
      walk.person.visible = stop === 0;
    }

    function draw(s) {
      const { stop, phase, yaw, pitch, zoom } = s;
      const key = `${stop}:${phase}`;
      if (key !== current) {
        const sameStop = current && current.split(':')[0] === String(stop);
        const was = current && current.split(':').map(Number);
        const smoothMove = sameStop && stop !== 0 && aboard(...was) === aboard(stop, phase) && !scoping(...was) && !scoping(stop, phase);
        current = key;
        setSpace(stop, phase);
        tween.t = smoothMove && !s.reduced ? 0 : 1;
        tween.start = performance.now();
        tween.pos.copy(camera.position);
        tween.quat.copy(camera.quaternion);
        tween.fov = camera.fov;
      }
      const wantRed = s.red || (stop === 4 && phase === 2);
      if (wantRed !== red) {
        red = wantRed;
        inner.setLight(red ? 'red' : 'white');
      }

      camera.zoom = 1;
      camera.fov = 54;
      // cap keeps the camera over open water; beyond it the view widens instead of backing off.
      function orbit(centre, distance, bearing, elevation, extent, low = .05, cap = Infinity) {
        const az = yaw + bearing;
        const want = Math.max(distance, extent / fit) * zoom;
        const radius = Math.min(want, cap);
        if (stop === 1) {
          // Rise over the quay on the landward half of the orbit. The line of sight
          // must clear both the quay lip and the gallery over Calata De Mari.
          const towardQuay = Math.cos(az);
          const rim = (F.quay.top + 1.3 - centre.y) / F.quay.face;
          const roof = ((S.city?.landmarks.residence.attic || 21.5) + 1 - centre.y) / 14;
          const clearance = Math.atan(Math.max(rim, roof) * Math.max(0, towardQuay));
          low = T.MathUtils.lerp(low, Math.max(.35, clearance + .13), T.MathUtils.smoothstep(towardQuay, -.45, -.1));
        }
        const el = T.MathUtils.clamp(elevation + pitch, low, 1.46);
        if (want > cap) camera.fov = Math.min(100, 2 * T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * want / cap)));
        camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
          .multiplyScalar(radius).add(centre);
        camera.lookAt(centre);
      }
      function look(position, target, fov) {
        const dir = target.clone().sub(position).normalize();
        const az = Math.atan2(dir.x, -dir.z), el = Math.asin(T.MathUtils.clamp(dir.y, -1, 1));
        camera.position.copy(position);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(T.MathUtils.clamp(el + pitch, -1.45, 1.45), -az - yaw, 0);
        camera.fov = T.MathUtils.clamp(fov * zoom, 18, 100) + T.MathUtils.clamp((1.1 - fit) * 26, 0, 20);
      }

      const pins = port.pins, hp = hull.pins, ip = inner.pins;
      if (stop === 0) {
        walk.view(fit);
      } else if (stop === 1) {
        if (phase === 0) orbit(V(1, 2, 0), 48, Math.PI - .62, .2, 74);
        // The yacht pontoon opposite lies about 42 m off the port side, the head quay 32 m astern.
        else if (phase === 1) orbit(V(1.6, -1.6, 0), 32, Math.PI - .14, -.11, 76, -.16, 32);
        else orbit(V(2, -.4, 0), 34, Math.PI - .04, .16, 70, -.1, 34);
      } else if (scoping(stop, phase)) {
        const toward = (pins.galata || V(-120, 0, 60)).clone();
        toward.y = periscopeTop.y - 2;
        look(periscopeTop, toward, 38);
      } else if (inside[stop]) {
        const v = inner.views[inside[stop][phase]] || inner.views.boarding;
        look(v.position.clone ? v.position.clone() : V(...v.position), v.target.clone ? v.target.clone() : V(...v.target), v.fov || 70);
      } else if (stop === 7) {
        if (phase === 0) orbit(V(0, 2, 0), 150, Math.PI - .95, .42, 150);
        else if (phase === 1) orbit(V((F.sail.from + F.sail.to) / 2, deckY + 2.6, 0), 15, Math.PI - .42, .16, 15);
        else {
          const g = pins.galata ? pins.galata.clone() : V(-120, 0, 60);
          const c = g.clone().multiplyScalar(.45);
          c.y = 4;
          orbit(c, 160, Math.atan2(-g.x, -g.z) + .55, .5, 180);
        }
      }

      // Ease between phases of the same stop.
      if (stop !== 0 && tween.t < 1) {
        tween.t = Math.min(1, (performance.now() - tween.start) / 900);
        const k = tween.t * tween.t * (3 - 2 * tween.t);
        goal.pos.copy(camera.position);
        goal.quat.copy(camera.quaternion);
        goal.fov = camera.fov;
        camera.position.copy(tween.pos).lerp(goal.pos, k);
        camera.quaternion.copy(tween.quat).slerp(goal.quat, k);
        camera.fov = tween.fov + (goal.fov - tween.fov) * k;
      }
      if (!aboard(stop, phase)) port.setWater(camera.position.y, stop === 1 && phase > 0, s.waterTime);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      renderer.render(scene, camera);

      const out = [];
      const range = aboard(stop, phase) ? 16 : Infinity;
      function pin(label, p) {
        if (!p) return;
        p = p.clone();
        const local = p.clone().applyMatrix4(camera.matrixWorldInverse);
        if (local.z >= 0 || -local.z > range) return;
        p.project(camera);
        if (Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05) return;
        out.push([label, (p.x + 1) * width / 2, (1 - p.y) * height / 2]);
      }
      const roomLabel = id => s.ui.rooms && s.ui.rooms[id] ? s.ui.rooms[id] : id;
      if (stop === 0) {
        if (!walk.inside) {
          if (!walk.entering) pin('gangway', pins.gangway || V(walk.door[0], 2.5, walk.door[1]));
          pin('galata', pins.galata);
        } else {
          pin('sail', hp.sail);
          pin('aftHousing', hp.aftHousing);
        }
      } else if (stop === 1) {
        if (phase === 0) for (const k of ['sail', 'masts', 'planes', 'bow', 'aftHousing', 'forwardHousing']) pin(k, hp[k]);
        else if (phase === 1) for (const k of ['waterline', 'sonar', 'hydrophones', 'rudder', 'propeller']) pin(k, hp[k]);
        else for (const id of cutaway) pin(roomLabel(id), ip[id]);
      } else if (scoping(stop, phase)) {
        pin('galata', pins.galata);
        pin('lanterna', pins.lanterna);
      } else if (inside[stop]) {
        for (const id of roomsOf[stop][phase]) pin(roomLabel(id), ip[id]);
        for (const k of pinsOf[stop][phase]) pin(k, ip[k]);
      } else if (stop === 7) {
        if (phase === 0) { pin('galata', pins.galata); pin('lanterna', pins.lanterna); pin('bigo', pins.bigo); }
        else if (phase === 1) { pin('sail', hp.sail); pin('masts', hp.masts); }
        else { pin('galata', pins.galata); pin('residence', pins.residence); pin('oldCity', pins.oldCity); }
      }
      return out;
    }

    function tap(x, y) {
      walk.tap(new T.Vector2(x / width * 2 - 1, 1 - y / height * 2));
    }
    // Heading of the walk camera in the hull frame, for the quay map.
    function heading() {
      const f = camera.getWorldDirection(V(0, 0, 0));
      return Math.atan2(f.z, f.x);
    }
    const map = {
      polygon: walkData.polygon,
      start: walkData.start,
      gangway: walkData.gangways.aft,
      galata: port.pins.galata ? [port.pins.galata.x, port.pins.galata.z] : null,
    };
    return {
      resize, draw, tap, heading, walk, map,
      busy: () => tween.t < 1,
      setPixelRatio: r => renderer.setPixelRatio(r),
    };
  };
})(Sauro, THREE);
