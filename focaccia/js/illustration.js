'use strict';

(function (F) {
  F.illustration = canvas => {
    const g = canvas.getContext('2d');
    let step, state, left, unit, x, y, bottle, bowl;
    function oval(a, b, rx, ry, fill) {
      g.fillStyle = fill;
      g.beginPath();
      g.ellipse(a, b, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
    function rect(a, b, w, h, r, fill) {
      g.fillStyle = fill;
      g.beginPath();
      g.roundRect(a, b, w, h, r);
      g.fill();
    }
    function crumb(x, y, w, h, raw = false) {
      const edge = g.createLinearGradient(0, y, 0, y + h);
      edge.addColorStop(0, '#e8a449');
      edge.addColorStop(.45, '#ffedc8');
      edge.addColorStop(1, '#fff4df');
      rect(x, y, w, h, raw ? .44 : .04, raw ? '#fff1d7' : edge);
      g.save();
      g.clip();
      const rand = F.random(1893);
      for (let i = 0; i < w * h * 45; i++) {
        const r = raw ? .02 + h * .055 * rand() ** 3 : .008 + .031 * rand() ** 3;
        oval(x + .04 + rand() * (w - .08), y + .04 + rand() * (h - .08), r, r * .8, raw ? '#d4c7af' : '#d6b585');
      }
      g.restore();
    }
    function opening(inside) {
      const green = '#1f473b', ivory = '#fff1ce';
      g.fillStyle = '#dfaa7a';
      g.fillRect(-12, -8, 24, 16);
      if (!inside) {
        for (const side of [-1, 1]) {
          rect(side * 4 - 1, -8, 2, 10, 0, '#704834');
          for (let i = 0; i < 12; i++) rect(side * 4 - 1, 1.8 - i * .25, 2, .22, 0, '#a9856e');
          rect(side * 1.75 - .45, -4.2, .9, 1.93, 0, green);
        }
        rect(-12, 2, 24, 6, 0, '#90736a');
        rect(-2.58, -1.96, 5.16, 3.96, 0, green);
        rect(-2.37, -.86, 2.5, 2.4, 0, '#ffe2a6');
        rect(.29, -.86, 2.09, 2.86, 0, '#553521');
        rect(-2.26, .49, 2.28, .53, .05, '#c37626');
        g.fillStyle = ivory;
        g.font = 'bold .43px Georgia';
        g.textAlign = 'center';
        g.fillText('Focacceria Genovese', 0, -1.26);
        rect(-1.08, 1, .92, 1.5, .23, '#205465');
        oval(-.62, .7, .36, .4, '#40291f');
        rect(-.93, 1.27, .62, .88, .17, '#a8562a');
        g.save();
        g.translate(.91, -3.2);
        g.scale(1.68 / 384, 1.12 / 256);
        paintGenoaFlag(g, 384, 256);
        g.restore();
        oval(3.28, 1.42, .21, .34, '#c96e32');
        oval(3.28, 1.11, .23, .19, '#c96e32');
        for (const d of [-1, 1]) {
          oval(3.28 + d * .155, .973, .06, .143, '#c96e32');
          oval(3.28 + d * .088, 1.11, .023, .027, '#342d26');
          const a = 2.35 * d;
          rect(a - .34, 1.23, .68, .86, .16, d < 0 ? '#385471' : '#c25532');
          oval(a, 1.04, .26, .3, '#bf835e');
          oval(a, .87, .28, .166, d < 0 ? '#c4b9a7' : '#36261e');
          rect(a - .73, 1.84, 1.46, .124, .05, '#752a22');
          rect(a - .07, 1.96, .14, .77, 0, '#35291e');
        }
        rect(-2.89, 1.15, 1.08, .68, .02, ivory);
        for (let i = 0; i < 6; i++) rect(-2.8, 1.24 + .094 * i, .9, i ? .026 : .062, 0, '#4b3f38');
        rect(2.13, 1.2, .27, .22, .06, ivory);
        return;
      }
      rect(-6, -1.73, 6.2, .13, 0, '#684a38');
      for (let i = 0; i < 8; i++) rect(-4.56 + i * .55, -2.15, .35, .42, .07, ivory);
      rect(1.03, -2.28, 3.27, 2.52, .17, '#922e21');
      rect(.94, -1.92, 3.44, .45, .04, '#ded6c6');
      for (const a of [1.76, 3.24]) {
        rect(a, -1.49, .44, .46, .05, '#32291c');
        rect(a, -1.22, 1, .12, .05, '#32291c');
        rect(a - .09, -.77, .61, .48, .09, ivory);
      }
      const skin = '#cc8961';
      rect(-1.34, -1.1, 1.82, 1.37, .35, ivory);
      rect(-1.02, -1.08, 1.17, 1.3, .17, green);
      oval(-.43, -1.63, .59, .69, '#44291e');
      oval(-.43, -1.51, .52, .59, skin);
      for (const a of [-.63, -.23]) oval(a, -1.53, .048, .066, '#30211d');
      g.beginPath();
      g.arc(-.43, -1.4, .21, .42, Math.PI - .42);
      g.strokeStyle = '#773324';
      g.lineWidth = .045;
      g.stroke();
      rect(-1.05, -2.39, 1.24, .53, .16, ivory);
      rect(-1.05, -1.98, 1.24, .09, .03, green);
      if (state.breakfast === null) {
        rect(-1.87, -.92, .8, .46, .2, ivory);
        rect(-1.91, -1.46, .32, .74, .15, skin);
        oval(-1.75, -1.52, .24, .31, skin);
        for (let j = 0; j < 4; j++) rect(-1.985 + j * .124, -1.99, .1, .47, .05, skin);
        oval(-1.5, -1.52, .1, .18, skin);
      }
      rect(-12, 1.39, 24, 6, 0, '#845136');
      for (let i = 0; i < 3; i++) {
        const a = i * 2.95 - 4.39;
        rect(a, .52, 2.89, .88, .08, '#584c42');
        crumb(a + .08, 1.06, 2.72, .23);
        rect(a + .08, .56, 2.72, .59, .09, '#e5a147');
        for (let j = 0; j < 18; j++) oval(a + .29 + j % 6 * .427, .68 + Math.floor(j / 6) * .18, .085, .05, '#ffebbb');
        rect(a, -.43, .054, 1.89, 0, ivory);
      }
      rect(-4.38, -.43, 8.82, 1.89, .02, '#c8eff432');
      rect(-4.38, -.43, 8.82, .067, 0, ivory);
    }
    function mitts(bake) {
      const reach = 1 - bake.grip;
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        g.translate(4.24 + 1.5 * reach, .45 + 8 * reach);
        g.rotate(-.22);
        rect(-.34, .62, .68, 7, .08, '#ffecd3');
        rect(-.47, -.81, .94, 1.77, .44, '#ac3728');
        rect(-.46, .31, .92, .73, .09, '#a53426');
        rect(-.47, .84, .94, .09, 0, '#ffecd3');
        rect(-.48, .99, .96, .08, 0, '#721c12');
        g.rotate(-.5);
        oval(-.38, -.29, .203, .46, '#bc4532');
        g.restore();
      }
    }
    function render() {
      const s = state, w = canvas.width = canvas.clientWidth, h = canvas.height = canvas.clientHeight;
      left = document.body.classList.contains('clean') || innerWidth <= 860 ? 0 : document.querySelector('aside').getBoundingClientRect().right;
      const breakfast = step === 'breakfast', slice = breakfast || step === 'break' || step === 'order';
      const baked = slice || (step === 'oven' && s.oven);
      const oil = baked || step === 'oven' || (step === 'oil' && s.season >= 2);
      const seasoning = step === 'oil' && s.season < 4;
      const open = step === 'break' && s.break || breakfast;
      unit = Math.min((w - left) / 10, (h - 76) / (seasoning ? 7.6 : 6));
      x = (w + left) / 2 - (breakfast ? 1.52 * unit : 0);
      y = h / 2 + 14 + (seasoning ? unit : 0);
      g.fillStyle = '#b8865d';
      g.fillRect(0, 0, w, h);
      g.translate(x, y);
      g.scale(unit, unit);
      if (step === 'shutter') {
        opening(s.inside);
        return [x - .43 * unit, y - 2.39 * unit, left];
      }
      if (s.bake) {
        const scale = 1 - .18 * s.bake.grip + .07 * s.bake.lift;
        g.translate(0, (h / unit + 3) * s.bake.travel - .23 * s.bake.lift);
        g.scale(scale, scale);
      }
      if (breakfast) {
        const r = s.breakfast ? 1.18 : .56;
        const saucer = s.breakfast ? 1.62 : .92;
        oval(4.35, -.26, saucer, saucer, '#dfd5c7');
        oval(4.35, -.26, r, r, '#fff9eb');
        oval(4.35, -.26, r - .12, r - .12, s.breakfast ? '#bf8657' : '#462010');
        if (s.breakfast) oval(4.35, -.26, .68, .7, '#fff1d9');
      }
      if (step === 'rest') {
        const size = s.rest ? 1.9 : 1;
        crumb(-3, 1 - size, 6, size, true);
      } else {
        if (!slice) rect(-4, -2.53, 8, 5.06, .2, '#574f46');
        else if (step !== 'order' || s.order) rect(-3.22, -2.17, 6.44, 4.34, .1, '#fff1cc');
        if (step === 'tray') {
          g.beginPath();
          for (let i = 0; i <= 128; i++) {
            const angle = i * Math.PI / 64, a = Math.cos(angle), b = Math.sin(angle);
            const scale = F.spreadScale(3.8 * a, 2.3 * b, s.tray) / Math.max(Math.abs(a), Math.abs(b));
            g.lineTo(3.8 * a * scale, 2.3 * b * scale);
          }
          g.fillStyle = '#f6d595';
          g.fill();
          return [x, y, left];
        }
        if (slice) g.scale(1.23, 1.23);
        const mark = s.mark || (step === 'press' ? null : F.mark());
        const holes = F.impressions(mark, step === 'press' ? s.press : undefined);
        for (const sign of slice ? [-1, 1] : [0]) {
          g.save();
          g.translate(open ? sign * .48 : 0, 0);
          const a = sign ? Math.min(0, sign * 1.9) : -3.8;
          const inside = step === 'break' && s.break === 2;
          const b = inside ? -.31 : sign ? -1.15 : -2.3;
          if (sign && !inside) crumb(a, -b - .15, 1.9, .35);
          rect(a, b, sign ? 1.9 : 7.6, -2 * b, .14, baked ? '#e8a449' : oil ? '#f0c169' : '#f6d595');
          if (inside) crumb(a, b + .08, 1.9, -2 * b - .12);
          if (!inside) for (const [dx, dz, r] of holes) {
            if (sign && (dx * sign < 0 || Math.abs(dx) > 1.74 || Math.abs(dz) > 1)) continue;
            oval(dx, dz, .162 * r, .21 * r, baked ? '#bd641c' : '#c18d50');
            if (oil) oval(dx, dz + .04, .133 * r, .16 * r, baked ? '#ffebbb' : '#ffd25d');
          }
          if (oil && !seasoning && !inside) {
            const rand = F.random(412);
            for (let i = 0; i < (sign ? 18 : 116); i++) {
              oval(a + .1 + rand() * (sign ? 1.7 : 7.4), b + .1 + rand() * (-2 * b - .2), .028, .024, '#fffef4');
            }
          }
          g.restore();
        }
        if (s.bake) mitts(s.bake);
        if (seasoning) {
          bottle = s.season === 1 ? [-2.26, -1.3] : [-1.48, -3.41];
          bowl = s.season === 3 ? [2.26, -1.3] : [1.48, -3.41];
          g.save();
          g.translate(...bottle);
          if (s.season === 1) g.rotate(.85);
          rect(-.33, -.5, .66, 1.11, .14, '#40511a');
          rect(-.13, -1.05, .26, .65, .06, '#40511a');
          rect(-.33, -.24, .66, .48, 0, '#fae4ad');
          g.fillStyle = '#364014';
          g.textAlign = 'center';
          g.font = 'bold .19px Georgia';
          g.fillText('OLIO', 0, .06);
          g.restore();
          g.save();
          g.translate(...bowl);
          if (s.season === 3) g.rotate(-.56);
          oval(0, .09, .69, .48, '#ae9d84');
          oval(0, -.04, .69, .39, '#f1e4d1');
          oval(0, -.05, .57, .3, '#fffef7');
          g.restore();
          const [a, b] = s.season === 0 ? bottle : s.season === 2 ? bowl : [0, 0];
          return [x + a * unit, y + b * unit, left];
        }
        if (step === 'oil') {
          const corner = s.oil === 1;
          g.lineWidth = .055;
          g.strokeStyle = '#7d3318';
          g.beginPath();
          g.ellipse(corner ? 2.96 : mark[0], corner ? 1.61 : mark[1], .82, .58, 0, 0, 2 * Math.PI);
          g.stroke();
        }
      }
      if (breakfast) return [(w + left) / 2, y - 1.9 * unit, left];
      return [x, y, left];
    }
    return {
      set(id, s) { step = id; state = s; },
      render, resize() {}, progress() {},
      pick(a, b) {
        const rect = canvas.getBoundingClientRect();
        a -= rect.left;
        b -= rect.top;
        const dx = (a - x) / unit, dz = (b - y) / unit;
        if (step === 'oil' && state.season < 4) {
          if (Math.abs(dx - bottle[0]) < .47 && Math.abs(dz - bottle[1] + .2) < .87) return 'bottle';
          if (Math.hypot(dx - bowl[0], dz - bowl[1]) < .7) return 'bowl';
        }
        if (step === 'rest') return Math.abs(dx) <= 3 && dz <= 1 && dz >= (state.rest ? -.9 : 0) ? [dx, dz] : null;
        const scale = step === 'tray' ? F.spreadScale(dx, dz, state.tray) : 1;
        return Math.abs(dx) <= 3.8 * scale && Math.abs(dz) <= 2.3 * scale ? [dx, dz] : null;
      }
    };
  };
})(window.FG);
