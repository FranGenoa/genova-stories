'use strict';

(function (B) {
  const accent = 'var(--cp-accent)', line = 'var(--cp-text)', bg = 'var(--cp-bg)';
  const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" fill="none" stroke="${line}" stroke-width="2" stroke-linejoin="round">${body}</svg>`;
  const text = (x, y, label) => `<text x="${x}" y="${y}" fill="${line}" stroke="none" font-size="15" text-anchor="middle">${label}</text>`;
  const path = (d, color = line, width = 2) => `<path d="${d}" stroke="${color}" stroke-width="${width}"/>`;

  B.locator = (phase, height) => svg(64, 154,
    path('M12 134V24L32 14L52 24V134 M12 24H52 M6 134H58') +
    `<path d="M32 24V${112 - 2 * height}" stroke="${line}" stroke-dasharray="4 3"/>
     <rect x="16" y="${112 - 2 * height}" width="32" height="18" rx="4" fill="${bg}"/>
     <rect x="6" y="${phase === 0 ? 110 : phase === 1 ? 7 : 106 - 2 * height}" width="52" height="32" rx="5"
       stroke="${accent}" stroke-width="4"/>`);

  // The same pose drives the still diagrams, including the guide pair and moving window mark.
  B.illustrate = function (s, pose, ui) {
    const { stop, phase } = s;
    const y = 280 - pose.height * 4.55;
    const roof = stop === 1 && phase === 1 ? accent : line;
    const lift = stop === 1 && !phase ? accent : line;
    const guide = stop === 3 ? accent : line;
    const windowX = 94 - 24 * Math.sin(pose.angle);
    const passengerX = 94 - 18 * Math.sin(pose.angle + Math.PI / 6);
    const rig = path('M22 307H452 M176 307V324H239V307 M207 307L151 166 M207 307L117 198 M207 307L193 112 M207 307L207 68 M207 307L253 142', line, 5) +
      path('M207 307L94 51', lift, 9) + path('M94 51L207 68L253 142L151 166L117 198 M94 51L193 112', lift) +
      path('M207 307L303 100 M207 307L381 126', roof, 7) +
      [0, 1, 2, 3].map(i => {
        const x = 269 + i * 42, tip = i < 2 ? '303 100' : '381 126';
        return path(`M${x} 266Q${x + 21} 216 ${x + 42} 266V307 M${x} 266L${tip}L${x + 21} 241 M${tip}L${x + 42} 266`, roof);
      }).join('') +
      path('M60 308V65L94 51L128 65V308 M60 65H128', guide, 3) +
      `<path d="M94 65V${y - 23}" stroke="${stop === 2 ? accent : line}" stroke-width="4" stroke-dasharray="7 3"/>` +
      `<rect x="66" y="${y - 19}" width="56" height="38" rx="9" fill="${bg}"/>` +
      path(`M60 ${y - 21}H128 M60 ${y + 21}H128 M66 ${y - 11}H122 M66 ${y + 11}H122`, stop === 4 && !phase ? accent : line, 3) +
      path(`M${windowX} ${y - 11}v22`, accent, 4) +
      (stop === 5 && phase ? `<circle cx="${passengerX}" cy="${y - 4}" r="3" fill="${line}"/>` +
        path(`M${passengerX} ${y}v10`, 'var(--cp-link)', 6) : '');
    let body = rig;
    if (stop === 0 && !s.arrived) body += path(`M${28 + s.progress * 60} 329h14l-5 -5`, accent, 4);
    if (stop === 4) {
      body = `<g transform="translate(242 188)"><circle r="101" fill="${bg}"/>
        <circle r="35" stroke-width="6" stroke="${phase ? line : accent}"/>
        ${path('M-121 0H121', line, 5)}
        <circle cx="-121" r="7" fill="${line}"/><circle cx="121" r="7" fill="${line}"/>
        <g transform="rotate(${pose.angle * 180 / Math.PI})">
        <circle r="90" stroke-dasharray="31 4.34" stroke-width="9"/>
        ${path('M-12 89H12', accent, 12)}
        ${phase ? '<circle cx="-33" cy="57" r="8" fill="var(--cp-link)"/>' : ''}</g></g>`;
    }
    if ((stop === 5 && !phase) || (stop === 6 && phase)) {
      const x = stop === 5 ? pose.angle * 480 / Math.PI : phase === 1 ? 0 : 480;
      const skyline = Array.from({ length: 36 }, (_, i) => {
        const h = i % 24 < 12 ? 45 : 48 + (i * 17 % 57);
        return `<rect x="${i * 40}" y="${-h}" width="40" height="${h}" fill="${bg}"/>` +
          path(`M${i * 40} ${-h}l20 -13l20 13 M${i * 40 + 10} ${-h + 10}v10m17 0v-10`, line, 4);
      }).join('');
      body = `<g transform="translate(${-x} ${292 - pose.height * 2.1})">${skyline}</g>` +
        path('M0 304H480 M42 304V38 M438 304V38 M0 53H480', line, 10);
    }
    if (s.labels) {
      const labels = [ui.pins[0], [ui.pins[1], ui.pins[2], 'Piazza delle Feste'][phase],
        ui.pins[3], phase === 1 ? ui.pins[5] : ui.guides, phase ? ui.pins[7] : ui.pins[6],
        'Porto Antico', ['Piazza delle Feste', 'Magazzini del Cotone', ui.pins[8]][phase]];
      body += text(240, 360, labels[stop]);
    }
    return svg(480, 395, body);
  };
})(Bigo);
