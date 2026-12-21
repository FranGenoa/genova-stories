'use strict';

// Fallback when WebGL is unavailable: a side profile drawn from the same form, with the stop's rooms marked.
(function (S) {
  const F = S.form;
  const accent = 'var(--cp-accent)', line = 'var(--cp-text)', muted = 'var(--cp-text-muted)', bg = 'var(--cp-bg)';
  const water = 'var(--cp-link)';
  const k = 13, ox = 40 - F.stern * k, oy = 150;
  const X = x => (ox + x * k).toFixed(1), Y = y => (oy - y * k).toFixed(1);
  const deck = F.axis + F.radius + F.casing.rise;

  const profile = (() => {
    const top = [], bottom = [];
    for (let x = F.stern; x <= F.bow + .01; x += .5) {
      const r = S.radius(Math.min(x, F.bow - .01));
      top.push(`${X(x)} ${Y(F.axis + r)}`);
      bottom.unshift(`${X(x)} ${Y(F.axis - r)}`);
    }
    return `M${top.join('L')}L${bottom.join('L')}Z`;
  })();
  const sail = `M${X(F.sail.to)} ${Y(deck)}L${X(F.sail.to - .6)} ${Y(deck + F.sail.height)}H${X(F.sail.from + 1)}` +
    `Q${X(F.sail.from)} ${Y(deck + F.sail.height)} ${X(F.sail.from)} ${Y(deck + F.sail.height - 1.2)}V${Y(deck)}Z`;
  const masts = F.masts.map(m => `M${X(m.x)} ${Y(deck + F.sail.height)}V${Y(deck + F.sail.height + m.rise)}`).join('');
  const housings = F.housings.map(h => `<rect x="${X(h.from)}" y="${Y(deck + h.height)}" width="${((h.to - h.from) * k).toFixed(1)}"` +
    ` height="${(h.height * k).toFixed(1)}" fill="${bg}" stroke="${line}" stroke-width="1.5"/>`).join('');

  const rooms = {
    1: [['torpedo', 'crew', 'sonar', 'wardroom', 'control', 'diesels', 'motor'], [], ['torpedo', 'crew', 'sonar', 'wardroom', 'control', 'diesels', 'motor']],
    2: [['school'], ['school'], ['motor']],
    3: [['diesels'], ['mess', 'galley'], ['mess', 'galley']],
    4: [['control'], ['control'], ['control']],
    5: [['wardroom', 'officers'], ['commander'], ['sonar', 'hatch']],
    6: [['torpedo'], ['crew'], ['crew']],
  };

  S.illustrate = function (s, ui) {
    const { stop, phase } = s;
    const lit = new Set((rooms[stop] || [])[phase] || []);
    const floor = F.axis + F.inside.floor, roof = F.axis + F.inside.overhead;
    const plan = F.rooms.map(r => {
      const on = lit.has(r.id);
      const w = (r.from - r.to) * k;
      return `<rect x="${X(r.to)}" y="${Y(roof)}" width="${w.toFixed(1)}" height="${((roof - floor) * k).toFixed(1)}"` +
        ` fill="${on ? accent : bg}" fill-opacity="${on ? .22 : 1}" stroke="${on ? accent : muted}" stroke-width="${on ? 2 : 1}"/>` +
        (w > 22 ? `<text x="${X((r.from + r.to) / 2)}" y="${Y(floor) - 6}" font-size="11" text-anchor="middle" fill="${on ? accent : muted}" stroke="none">${r.n}</text>` : '');
    }).join('');
    const names = [...lit].slice(0, 4).map((id, i) => `<text x="40" y="${300 + i * 18}" font-size="14" fill="${line}" stroke="none">` +
      `${F.rooms.find(r => r.id === id).n} · ${ui.rooms[id]}</text>`).join('');
    const quay = stop === 0 || stop === 7
      ? `<path d="M0 ${Y(F.quay.top)}H920" stroke="${muted}" stroke-width="3" stroke-dasharray="10 5"/>` : '';
    const walker = stop === 0 && !s.arrived
      ? `<path d="M${X(-23)} ${Y(F.quay.top) - 4}h20l-6 -6" stroke="${accent}" stroke-width="3"/>` : '';
    const below = stop === 1 && phase === 1;
    const gangway = F.gangways.find(g => g.id === 'aft');
    return `<svg viewBox="0 0 920 380" aria-hidden="true" fill="none" stroke="${line}" stroke-width="2" stroke-linejoin="round">
      <rect x="0" y="${Y(0)}" width="920" height="${380 - Y(0)}" fill="${water}" fill-opacity="${below ? .26 : .14}" stroke="none"/>
      <path d="M0 ${Y(0)}H920" stroke="${water}" stroke-width="1.5"/>
      ${quay}${walker}
      <path d="${profile}" fill="${bg}" stroke="${below ? accent : line}" stroke-width="2.5"/>
      <path d="${sail}" fill="${bg}" stroke="${stop === 7 && phase === 1 ? accent : line}" stroke-width="2.5"/>
      <path d="${masts}" stroke="${stop === 4 && phase === 1 ? accent : line}" stroke-width="3"/>
      ${housings}
      <path d="M${X(gangway.from)} ${Y(deck)}L${X(gangway.from - 1.2)} ${Y(F.quay.top)}" stroke="${stop === 0 ? accent : line}" stroke-width="3"/>
      ${plan}
      ${names}
    </svg>`;
  };
})(Sauro);
