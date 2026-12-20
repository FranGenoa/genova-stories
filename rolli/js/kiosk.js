'use strict';

// The stand and the pocket map share the visitor-plan coordinates, with Via Garibaldi at the top.
(function (R, T, P) {
  const style = getComputedStyle(document.documentElement);
  const colour = name => style.getPropertyValue('--cp-' + name).trim();
  const paper = colour('surface'), ink = colour('text'), accent = colour('accent');
  const x = .55, z = 6.2;
  R.stand = { x, z, width: 2.6, depth: .8 };
  const mapX = v => 38 + v, mapZ = v => 1 + v;
  function plan(ctx, floor, selected, scale, visitor) {
    ctx.save();
    ctx.scale(scale, scale);
    const fp = P.footprint;
    function polygon(ring) {
      ring.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](mapX(a), mapZ(b)));
      ctx.closePath();
    }
    ctx.fillStyle = paper;
    ctx.strokeStyle = ink;
    ctx.lineWidth = .16;
    ctx.beginPath();
    polygon(fp.main);
    polygon(floor ? fp.palazzetto_upper : fp.palazzetto_f0);
    if (floor) polygon(fp.courtyard_hole);
    ctx.fill('evenodd');
    ctx.stroke();
    ctx.fillStyle = ink;
    for (const wall of P.floors[floor].walls) {
      ctx.beginPath();
      polygon(wall.o);
      wall.h?.forEach(polygon);
      ctx.fill('evenodd');
    }
    ctx.lineWidth = .085;
    ctx.beginPath();
    for (const { x0, x1, z0, z1, steps, axis } of P.floors[floor].stairs) {
      if (!steps) continue;
      ctx.rect(mapX(x0), mapZ(z0), x1 - x0, z1 - z0);
      for (let i = 1; i < steps; i++) {
        if (axis.endsWith('x')) {
          const x = mapX(x0 + (x1 - x0) * i / steps);
          ctx.moveTo(x, mapZ(z0));
          ctx.lineTo(x, mapZ(z1));
        } else {
          const z = mapZ(z0 + (z1 - z0) * i / steps);
          ctx.moveTo(mapX(x0), z);
          ctx.lineTo(mapX(x1), z);
        }
      }
    }
    if (floor > 0) {
      const point = t => PalazzoRosso.octagon(t, fp.albini_radius);
      polygon(Array.from({ length: 8 }, (_, k) => point(k)));
      for (let i = 0; i <= (floor === 1 ? 8 : 14); i++) {
        const [x, z] = point(i / 2), [u, v] = PalazzoRosso.octagon(i / 2, .48);
        ctx.moveTo(mapX(u), mapZ(v));
        ctx.lineTo(mapX(x), mapZ(z));
      }
    }
    ctx.stroke();
    const pins = P.rooms.filter(r => r.floor === floor);
    if (!visitor) {
      ctx.font = 'bold 1.65px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      pins.forEach((room, i) => {
        const a = mapX(room.x), b = mapZ(room.z);
        ctx.beginPath();
        ctx.arc(a, b, room.id === selected ? 2.1 : 1.48, 0, Math.PI * 2);
        ctx.fillStyle = room.id === selected ? accent : ink;
        ctx.fill();
        ctx.fillStyle = room.id === selected ? colour('accent-fg') : paper;
        ctx.fillText(i + 1, a, b);
      });
    } else {
      ctx.translate(mapX(visitor.x), mapZ(visitor.z));
      ctx.rotate(-visitor.facing);
      ctx.beginPath();
      ctx.moveTo(0, -2.7);
      ctx.lineTo(1.7, 1.7);
      ctx.lineTo(0, 1);
      ctx.lineTo(-1.7, 1.7);
      ctx.closePath();
      ctx.strokeStyle = paper;
      ctx.lineWidth = .6;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.fill();
    }
    ctx.restore();
    return pins;
  }
  R.pocketMap = (canvas, floor, visitor) => {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    plan(ctx, floor, '', canvas.width / 56, visitor);
  };

  R.kiosk = function (scene, { box, mesh, colors }) {
    const { slate, stone, gold, ink: frame } = colors;
    const group = new T.Group();
    group.position.set(x, .04, z);
    scene.add(group);
    box(group, slate, 1.85, .09, .8, 0, .045, 0);
    for (const side of [-1, 1]) {
      box(group, frame, .1, 1.35, .15, side * .78, .73, 0);
      box(group, gold, .12, .07, .17, side * .78, .23, 0);
    }
    box(group, stone, 2.6, 1.7, .12, 0, 1.48, 0);
    box(group, slate, 2.57, 1.67, .11, 0, 1.48, -.03);
    const cv = document.createElement('canvas');
    cv.width = 1500;
    cv.height = 960;
    const ctx = cv.getContext('2d'), map = new T.CanvasTexture(cv);
    map.encoding = T.sRGBEncoding;
    const screen = mesh(group, new T.PlaneGeometry(2.5, 1.6), new T.MeshBasicMaterial({ map }), 0, 1.48, -.09);
    screen.rotation.y = Math.PI;
    const walkButton = { x: 904, y: 824 };
    let pins, key, walkable;
    function update(s) {
      group.visible = s.stop === 0 || s.stop === 2 || (s.stop === 3 && s.phase === 0);
      if (!group.visible) return;
      const floor = s.stop === 2 ? s.phase : 0, selected = s.stop === 2 ? s.room : '';
      const next = `${floor}:${selected}:${s.lang}`;
      if (key === next) return;
      key = next;
      const ui = R[s.lang];
      walkable = floor === R.walkFloor;
      ctx.fillStyle = colour('bg');
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 1500, 130);
      ctx.fillStyle = colour('accent-fg');
      ctx.font = 'bold 68px Georgia, serif';
      ctx.fillText('Palazzo Rosso', 52, 88);
      ctx.textAlign = 'right';
      ctx.font = '600 36px "Segoe UI", sans-serif';
      ctx.fillText(ui.pins['f' + floor], 1448, 82);
      ctx.textAlign = 'left';
      ctx.save();
      ctx.translate(28, 184);
      pins = plan(ctx, floor, selected, 18, null);
      ctx.restore();
      ctx.fillStyle = ink;
      ctx.font = '600 28px "Segoe UI", sans-serif';
      ctx.fillText('VIA GARIBALDI  ·  18', 605, 181);
      ctx.font = '600 42px "Segoe UI", sans-serif';
      ui.stops[2].choices.forEach((label, i) => {
        ctx.fillStyle = i === floor ? accent : paper;
        ctx.fillRect(1060, 182 + i * 130, 392, 114);
        ctx.fillStyle = i === floor ? colour('accent-fg') : ink;
        ctx.fillText(label, 1092, 252 + i * 130);
      });
      ctx.fillStyle = accent;
      ctx.font = 'bold 36px "Segoe UI", sans-serif';
      ctx.fillText(ui.openPlan + '  →', 52, 905);
      ctx.textAlign = 'right';
      if (walkable) ctx.fillText(ui.walkHere + '  →', 1448, 905);
      if (selected) ctx.fillText(ui.pins[selected], walkable ? walkButton.x - 36 : 1448, 905, 460);
      ctx.textAlign = 'left';
      map.needsUpdate = true;
    }
    function hit(ray) {
      const uv = ray.intersectObject(screen)[0]?.uv;
      if (!uv) return null;
      const a = uv.x * cv.width, b = (1 - uv.y) * cv.height;
      if (walkable && a >= walkButton.x && b >= walkButton.y) return { walk: true };
      if (a > 1040 && b >= 174 && b < 824) return { floor: Math.floor((b - 174) / 130) };
      const room = pins.find(r => Math.hypot((a - 28) / 18 - mapX(r.x), (b - 184) / 18 - mapZ(r.z)) < 2.8);
      return room ? { room: room.id } : { plan: true };
    }
    return { update, hit };
  };
})(Rolli, THREE, window.PALAZZO);
