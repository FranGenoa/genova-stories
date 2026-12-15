'use strict';

(function (F) {
  F.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  F.random = seed => () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  F.texture = (w, h, paint) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    paint(c.getContext('2d'), w, h, F.random(1876));
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  };

  F.mesh = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const obj = new THREE.Mesh(geometry, material);
    obj.position.set(x, y, z);
    obj.castShadow = obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  };

  F.box = (parent, material, w, h, d, ...p) =>
    F.mesh(parent, new THREE.BoxGeometry(w, h, d), material, ...p);

  F.wood = (g, w, h, rand) => {
    g.fillStyle = '#b58156';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3500; i++) {
      const x = rand() * w, y = rand() * h;
      g.strokeStyle = rand() < .6 ? '#643b24' : '#ffe0ac';
      g.globalAlpha = rand() * .18;
      g.lineWidth = rand() * 2;
      g.beginPath();
      for (let j = -400; j <= 400; j += 8) {
        g.lineTo(x + j, y + 4 * Math.sin((x + j) * .014 + y * .04) + rand());
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    for (let y = 0; y < h; y += h / 4) {
      g.fillStyle = `rgba(78,32,15,${rand() * .13})`;
      g.fillRect(0, y, w, h / 4);
      g.fillStyle = '#613719';
      g.fillRect(0, y, w, 2);
      g.fillStyle = '#deb98a';
      g.fillRect(0, y + 2, w, 1);
    }
  };

  F.linen = (g, w, h) => {
    g.fillStyle = '#f3e7ca';
    g.fillRect(0, 0, w, h);
    for (const x of [20, 30, w - 44, w - 24]) {
      g.fillStyle = '#a73730';
      g.fillRect(x, 0, x === 30 || x === w - 44 ? 14 : 4, h);
    }
    g.fillStyle = '#8c69442b';
    for (let i = 0; i < w; i += 4) {
      g.fillRect(i, 0, 2, h);
      g.fillRect(0, i, w, 1);
    }
  };

  // A painted view through the window, shared by the two ends of the story.
  F.street = (canvas, daylight, left) => {
    const w = canvas.width = canvas.clientWidth * 1.5;
    const h = canvas.height = canvas.clientHeight * 1.5;
    const g = canvas.getContext('2d'), rand = F.random(1543);
    const scale = Math.max((w - left * 1.5) / 1160, h / 1040);
    const sky = g.createLinearGradient(0, 0, 0, h * .5);
    sky.addColorStop(0, daylight ? '#9ad2e7' : '#6e8aa5');
    sky.addColorStop(1, '#ffe2b0');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.translate((w + left * 1.5) / 2, 0);
    g.scale(scale, scale);
    function rect(x, y, width, height, color) {
      g.fillStyle = color;
      g.fillRect(x, y, width, height);
    }
    for (let i = -4; i < 4; i++) {
      const x = i * 60, y = rand() * 48 + 56;
      rect(x, y, 61, 700, ['#bd9389', '#d8bda6', '#c59778'][Math.abs(i) % 3]);
      rect(x - 3, y - 3, 66, 6, '#6f5e62');
      rect(x + 11, y - 15, 6, 14, '#856c68');
      for (let j = 0; j < 9; j++) for (let k = 0; k < 3; k++) {
        rect(x + 6 + k * 18, y + 10 + 28 * j, 10, 16, rand() < .2 ? '#ffe4ab' : '#736e71');
      }
    }
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      for (let i = 0; i < 7; i++) {
        const x = 66 * 1.58 ** i, width = x * .58 + 1;
        const tint = (side === 1 ? ['#bc8463', '#d5976d', '#b6644c'] : ['#74798b', '#8e7472', '#5a6577'])[i % 3];
        g.save();
        g.translate(x, 184);
        g.transform(1, -.25, 0, 1, 0, 0);
        rect(0, -x * 2.6, width, 1400 + x * 2.6, tint);
        rect(0, -x * 2.6, 5, 1400 + x * 2.6, '#332c324f');
        for (let row = -3; row < 6; row++) {
          const y = (row * .69 + .07) * x;
          rect(0, y - x * .08, width, .018 * x, '#eed4ae57');
          for (let k = 0; k < 2; k++) {
            const a = x * (.075 + k * .28), b = x * .135;
            rect(a - 3, y - 3, b + 6, x * .39 + 6, '#f2d7af');
            rect(a, y, b, x * .39, rand() < .36 ? '#ffd283' : '#354655');
            rect(a + b * .48, y, b * .08, x * .39, '#463433');
            rect(a, y + b, b, b * .1, '#463433');
            for (const dx of [-b * .47, b]) {
              rect(a + dx, y, b * .47, x * .4, '#243f40');
              for (let l = 0; l < 15; l++) rect(a + dx, y + l * x * .026, b * .46, x * .006, '#789083');
            }
            rect(a - 5, y + x * .39, b + 10, 5, '#ffddac');
          }
        }
        g.restore();
      }
      g.restore();
    }
    rect(-1500, 0, 3000, 1300, daylight ? '#ffe59d24' : '#182e5052');
    for (const y of [-55, 35]) {
      g.strokeStyle = '#283340';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-600, y);
      g.quadraticCurveTo(-50, y + 150, 600, y - 45);
      g.stroke();
    }
    for (const x of [-360, 365]) {
      rect(x - 10, 0, 28, 1100, '#472e25');
      rect(x, 0, 6, 1100, '#855332');
    }
    rect(-1500, 0, 3000, 16, '#412b28');
    for (const x of [-245, 240]) {
      rect(x - 2, 0, 4, 83, '#231e1b');
      const glow = g.createRadialGradient(x, 110, 2, x, 110, 98);
      glow.addColorStop(0, '#ffdd86');
      glow.addColorStop(1, '#ffb94d00');
      rect(x - 100, 10, 200, 200, glow);
      g.fillStyle = '#ffefb8';
      g.beginPath();
      g.arc(x, 103, 15, 0, 2 * Math.PI);
      g.fill();
      g.fillStyle = '#473428';
      g.beginPath();
      g.arc(x, 102, 36, Math.PI, Math.PI * 2);
      g.fill();
      rect(x - 40, 99, 80, 5, '#bc884c');
    }
  };
})(window.FG);
