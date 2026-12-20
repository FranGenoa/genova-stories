'use strict';

// Still diagrams for browsers without WebGL, drawn from the same survey and museum plan data.
(function (R) {
  const S = window.STREET, P = window.PALAZZO;
  const accent = 'var(--cp-accent)', line = 'var(--cp-text)', muted = 'var(--cp-text-muted)';
  const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" fill="none" stroke="${line}" stroke-width="2" stroke-linejoin="round">${body}</svg>`;
  const text = (x, y, label, color = line, size = 14) =>
    `<text x="${x}" y="${y}" fill="${color}" stroke="none" font-size="${size}" text-anchor="middle">${label}</text>`;
  const poly = (points, fx, fy, color = line, width = 2, fill = 'none') =>
    `<path d="M${points.map(([x, z]) => `${fx(x).toFixed(1)} ${fy(z).toFixed(1)}`).join('L')}Z" stroke="${color}" stroke-width="${width}" fill="${fill}"/>`;

  // Street plan: palaces either side of Via Garibaldi, numbered as in the Rolli list.
  function street(s, ui) {
    const fx = x => 40 + (x + 50) * 2.2, fy = z => 210 + z * 3.2;
    let body = poly(RolliStreet.outline, fx, fy, muted);
    for (const r of S.rolli) {
      const rosso = r.num === 18, w = r.w * 1.5, depth = 70;
      const x = fx(r.fx) - w / 2, y = r.side === 'N' ? fy(-9.2) - 14 - depth : fy(0) + 14;
      const color = rosso ? accent : line;
      body += `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${depth}" rx="3" stroke="${color}" stroke-width="${rosso ? 4 : 2}"/>`;
      const label = s.stop === 1 && s.phase === 1
        ? r.bussoli.map(n => n || '–').join(' ')
        : String(r.num);
      body += text(fx(r.fx), y + depth / 2 + 5, label, color, s.stop === 1 && s.phase === 1 ? 11 : 15);
    }
    const [x, z] = R.streetRoute[0];
    if (s.stop === 0) body += `<polyline points="${R.streetRoute.map(([a, b]) => `${fx(a)},${fy(b)}`).join(' ')}" stroke="${accent}" stroke-width="3" stroke-dasharray="7 6"/>` +
      `<circle cx="${fx(x)}" cy="${fy(z)}" r="6" fill="${accent}" stroke="none"/>`;
    body += text(fx(82), fy(z) + 22, ui.pins.street, muted, 13);
    return svg(680, 420, body);
  }

  // Plan of the palace from the museum floor plan footprint, with the rooms on the chosen floor.
  function plan(s, ui) {
    const f = P.footprint, k = 9, fx = x => 350 + x * k, fy = z => 60 + z * k;
    const floor = s.stop === 2 || s.stop === 3 ? s.phase :
      s.stop === 6 ? 5 : s.stop === 5 && s.phase === 1 ? 0 : R.walkFloor;
    let body = poly(f.main, fx, fy, line, 3) + poly(floor ? f.palazzetto_upper : f.palazzetto_f0, fx, fy, line, 2) +
      poly(f.courtyard_hole, fx, fy, muted, 2);
    const focus = s.room || (s.stop === 4 ? R.seasons[s.phase] : s.stop === 5 ? (s.phase === 1 ? 'cortile' : 'loggia_rovine') : null);
    for (const wall of P.floors[floor]?.walls || []) body += poly(wall.o, fx, fy, muted, .4, muted);
    for (const room of P.rooms) {
      if (room.floor !== floor) continue;
      const on = !focus || room.id === focus, color = on ? accent : muted;
      body += `<rect x="${fx(room.x - room.w / 2).toFixed(1)}" y="${fy(room.z - room.d / 2).toFixed(1)}" width="${(room.w * k).toFixed(1)}" height="${(room.d * k).toFixed(1)}" rx="3" stroke="${color}" stroke-width="${on ? 3 : 1.5}"/>`;
      body += text(fx(room.x), fy(room.z) + 5, ui.pins[room.id] || room[s.lang], color, 11);
    }
    body += `<path d="M${fx(-60)} ${fy(-4.6)}H${fx(30)}" stroke="${muted}" stroke-dasharray="5 5"/>`;
    body += text(fx(2), fy(-2), ui.pins.street, muted, 13);
    if (floor < 5) body += text(fx(-24), fy(4), ui.pins['f' + floor], line, 15);
    return svg(600, 420, body);
  }

  R.illustrate = (s, pose, ui) => s.stop < 2 ? street(s, ui) : plan(s, ui);
})(Rolli);
