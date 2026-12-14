'use strict';
/* Modelling kit for La Lanterna: Ligurian morning / golden-sunset / maritime-twilight IBL & skies,
   procedural stone ashlar, stratified Capo di Faro rock, Genoa red-cross coat of arms,
   red-and-white cupola, copper patina, and Fresnel glass materials. */
(function () {
  const T = THREE;

  /* ---------- image-based lighting presets ---------- */
  LN.setupEnv = function (renderer) {
    const pm = new T.PMREMGenerator(renderer);

    function makeEnv(horHex, zenHex, gndHex, sunRGB, sunPos) {
      const s = new T.Scene();
      const g = new T.SphereGeometry(50, 32, 16);
      const p = g.attributes.position;
      const col = new Float32Array(p.count * 3);
      const hor = LN.lin(horHex), zen = LN.lin(zenHex), gnd = LN.lin(gndHex), c = new T.Color();
      for (let i = 0; i < p.count; i++) {
        const t = p.getY(i) / 50;
        if (t >= 0) c.copy(hor).lerp(zen, Math.pow(t, 0.55));
        else c.copy(hor).lerp(gnd, Math.min(1, -t * 3));
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new T.BufferAttribute(col, 3));
      s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
      if (sunRGB) {
        const sm = new T.MeshBasicMaterial();
        sm.color.setRGB(sunRGB[0], sunRGB[1], sunRGB[2]);
        const sun = new T.Mesh(new T.SphereGeometry(4, 16, 12), sm);
        sun.position.set(sunPos[0], sunPos[1], sunPos[2]).normalize().multiplyScalar(44);
        s.add(sun);
      }
      return pm.fromScene(s, 0.035).texture;
    }

    LN.envDay = makeEnv(0xebf1f4, 0x7ea6c8, 0x8e8374, [15, 13.5, 11], [22, 42, 26]);
    LN.envSunset = makeEnv(0xf3c399, 0x45658e, 0x5c4b42, [16, 9.5, 5.2], [-34, 14, 24]);
    LN.envNight = makeEnv(0x162940, 0x07101c, 0x091320, [2.5, 3.0, 4.2], [-18, 26, -30]);
    pm.dispose();
  };

  LN.sky = function (scene, horHex, zenHex, envTex) {
    const g = new T.SphereGeometry(700, 40, 20);
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    const sky = { mesh: null, setColors: null };
    const attr = new T.BufferAttribute(col, 3);
    g.setAttribute('color', attr);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({
      vertexColors: true, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false
    }));
    m.renderOrder = -10;
    m.frustumCulled = false;
    scene.add(m);
    sky.mesh = m;
    sky.setColors = (hHex, zHex, eTex) => {
      const hor = LN.lin(hHex), zen = LN.lin(zHex), c = new T.Color();
      for (let i = 0; i < p.count; i++) {
        const t = p.getY(i) / 700;
        c.copy(hor);
        if (t > 0.01) c.lerp(zen, LN.smooth(0.01, 0.62, t));
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      attr.needsUpdate = true;
      if (eTex) scene.environment = eTex;
    };
    sky.setColors(horHex, zenHex === undefined ? 0x82a7c7 : zenHex, envTex || LN.envDay);
    return sky;
  };

  LN.sun = function (scene, pos, box, far, intensity) {
    const hemi = new T.HemisphereLight(0xedf5fa, 0x8b7e6d, 0.34);
    scene.add(hemi);
    const sun = new T.DirectionalLight(0xfff1d6, intensity || 1.15);
    sun.position.set(pos[0], pos[1], pos[2]);
    sun.castShadow = true;
    const ms = LN.small ? 1024 : 2048;
    sun.shadow.mapSize.set(ms, ms);
    const sc = sun.shadow.camera;
    sc.left = box[0]; sc.right = box[1]; sc.bottom = box[2]; sc.top = box[3];
    sc.near = 4; sc.far = far || 180;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 2.5;
    scene.add(sun);
    return { sun, hemi };
  };

  /* ---------- procedural architectural & optical textures ---------- */

  // Ashlar masonry texture
  LN.ashlarTex = (seed, hexBase, rows, cols) => {
    const base = new T.Color(hexBase === undefined ? 0xc4b8a2 : hexBase);
    const r = LN.rng(seed || 101);
    const R = rows || 16, C = cols || 6;
    const t = LN.canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#' + base.getHexString();
      g.fillRect(0, 0, w, h);
      const rh = h / R, cw = w / C;
      for (let row = 0; row < R; row++) {
        const off = (row % 2) * (cw * 0.5);
        for (let col = -1; col <= C; col++) {
          const x = col * cw + off;
          const y = row * rh;
          const shade = (r() - 0.5) * 34;
          const c = base.clone();
          c.r = LN.clamp(c.r + shade / 255, 0, 1);
          c.g = LN.clamp(c.g + shade / 255, 0, 1);
          c.b = LN.clamp(c.b + shade / 255, 0, 1);
          g.fillStyle = '#' + c.getHexString();
          g.fillRect(x + 1, y + 1, cw - 2, rh - 2);
        }
      }
      // Fine stone speckle & weathering streaks
      for (let i = 0; i < 6000; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,250,240,.05)';
        g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 3);
      }
      // Mortar joints
      g.strokeStyle = 'rgba(55, 48, 40, .46)';
      g.lineWidth = 1.2;
      for (let row = 0; row <= R; row++) {
        const y = row * rh;
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
        const off = (row % 2) * (cw * 0.5);
        for (let col = 0; col <= C; col++) {
          const x = (col * cw + off) % w;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + rh); g.stroke();
        }
        for (let i = 0; i < 420; i++) {
          g.fillStyle = r() < .6 ? '#402b1c0b' : '#f6efe509';
          g.fillRect(r() * w, r() * h, 1 + r() * 9, 10 + r() * 82);
        }
      }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };

  // Stratified Capo di Faro coastal rock texture
  LN.rockTex = (seed, hexBase) => {
    const base = new T.Color(hexBase === undefined ? 0x6f685f : hexBase);
    const r = LN.rng(seed || 29);
    const t = LN.canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#' + base.getHexString();
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 12 + Math.floor(r() * 18)) {
        g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,' + (0.05 + r() * 0.1) + ')' : 'rgba(245,238,225,' + (0.04 + r() * 0.06) + ')';
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(w * 0.33, y + (r() - 0.5) * 22, w * 0.66, y + (r() - 0.5) * 22, w, y + (r() - 0.5) * 14);
        g.lineTo(w, y + 20); g.lineTo(0, y + 20); g.closePath(); g.fill();
      }
      for (let i = 0; i < 7000; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.1)' : 'rgba(255,250,242,.06)';
        g.fillRect(r() * w, r() * h, 2 + r() * 5, 1 + r() * 4);
      }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };

  // Genoa Coat of Arms (Red St. George's Cross on white field, painted since 1340 by Evangelista di Milano)
  LN.genoaArmsTex = (crowned = true) => LN.canvasTex(256, 300, (g, w, h) => {
    if (crowned) {
      g.fillStyle = '#d6a258';
      g.strokeStyle = '#704327';
      g.lineWidth = 4;
      const frame = new Path2D('M128 41 Q163 23 180 59 Q228 52 214 100 C267 135 218 162 234 191 Q241 232 200 228 Q203 270 158 266 L128 292 98 266 Q53 270 56 228 Q15 232 22 191 C38 162 -11 135 42 100 Q28 52 76 59 Q93 23 128 41Z');
      g.fill(frame); g.stroke(frame);
      for (const s of [1, -1]) {
        g.save(); g.translate(128, 0); g.scale(s, 1);
        g.strokeStyle = '#ffe4a0'; g.lineWidth = 8;
        g.stroke(new Path2D('M16 65 Q89 45 67 94 C126 98 68 134 95 160 Q114 197 80 206 Q81 257 23 252'));
        g.restore();
      }
      g.fillStyle = '#a13c2c';
      const crown = new Path2D('M64 10 L93 27 104 6 127 25 147 6 161 27 192 10 178 52 78 52Z');
      g.fill(crown); g.stroke(crown);
      g.fillStyle = '#edc578'; g.fillRect(74, 39, 108, 10);
      g.translate(40, 58); g.scale(.69, .71);
    }
    // Shield silhouette (classic heraldic pointed shield)
    g.save();
    g.beginPath();
    g.moveTo(28, 22);
    g.lineTo(w - 28, 22);
    g.lineTo(w - 28, 178);
    g.quadraticCurveTo(w - 28, 245, w / 2, 278);
    g.quadraticCurveTo(28, 245, 28, 178);
    g.closePath();
    g.fillStyle = '#f4efe2';
    g.fill();
    g.clip();
    // St. George's Red Cross
    g.fillStyle = '#a41d29';
    g.fillRect(w / 2 - 26, 20, 52, 265);
    g.fillRect(20, 118, w - 40, 52);
    // Subtle plaster weathering
    const r = LN.rng(1340);
    for (let i = 0; i < 650; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(60,48,35,.06)' : 'rgba(255,252,244,.07)';
      g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 4);
    }
    g.restore();
    // Dark outline
    g.strokeStyle = '#3b332b';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(28, 22);
    g.lineTo(w - 28, 22);
    g.lineTo(w - 28, 178);
    g.quadraticCurveTo(w - 28, 245, w / 2, 278);
    g.quadraticCurveTo(28, 245, 28, 178);
    g.closePath();
    g.stroke();
  });

  // Alternating painted panels of the present-day cupola.
  LN.checkerTex = (cols, rows) => {
    const C = cols || 16, R = rows || 3;
    const t = LN.canvasTex(512, 128, (g, w, h) => {
      const cw = w / C, rh = h / R;
      for (let r = 0; r < R; r++) {
        for (let c = 0; c < C; c++) {
          g.fillStyle = (r + c) % 2 === 0 ? '#a41d29' : '#f4efe2';
          g.fillRect(c * cw, r * rh, cw + 0.5, rh + 0.5);
        }
      }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };

  // Suggest weathered lettering without inventing a transcription of the four prayers.
  LN.prayerPlaqueTex = () => LN.canvasTex(384, 160, (g, w, h) => {
    g.fillStyle = '#ddd6c7';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6c6458';
    g.lineWidth = 8;
    g.strokeRect(8, 8, w - 16, h - 16);
    const rng = LN.rng(1771);
    g.fillStyle = '#83796b';
    for (let row = 0; row < 4; row++) {
      const inset = [84, 42, 48, 96][row];
      for (let x = inset; x < w - inset; x += 9) {
        if (rng() > .18) g.fillRect(x, 33 + row * 27, 3 + 4 * rng(), 10 + 4 * rng());
      }
    }
  });

  LN.cupola = (parent, y, radius, modern) => {
    const group = LN.group(parent, 0, y, 0);
    const iron = LN.metal(0x354049);
    const roof = new T.SphereGeometry(radius, 48, 18, 0, Math.PI * 2, 0, Math.PI / 2);
    roof.scale(1, .71, 1);
    LN.mesh(roof, modern ? LN.mat(0xffffff, { map: LN.checkerTex(8, 2), roughness: .56 }) :
      LN.metal(0x738578, { roughness: .58 }), group, 0, 0, 0, 3);
    LN.cyl(radius * 1.025, radius * 1.025, radius * .075, 'y', iron, group, 0, 0, 0, 1, 48);
    for (let i = 0; i < 8; i++) {
      const rib = new T.TorusGeometry(radius, radius * .008, 5, 20, Math.PI / 2);
      rib.scale(1, .71, 1);
      LN.mesh(rib, iron, group, 0, 0, 0, 0).rotation.y = i * Math.PI / 4;
    }
    LN.cyl(radius * .17, radius * .22, radius * .2, 'y', iron, group, 0, radius * .76, 0, 1);
    LN.cyl(radius * .016, radius * .028, radius * .69, 'y', iron, group, 0, radius * 1.1, 0, 0);
    return group;
  };

  // Opaque white-to-black grayscale alphaMap for soft longitudinal beam fade (apex v=1 -> base v=0)
  LN.beamFadeTex = (() => {
    let cached = null;
    return () => {
      if (cached) return cached;
      cached = LN.canvasTex(64, 128, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0.0, '#ffffff');
        grad.addColorStop(0.22, '#a8a8a8');
        grad.addColorStop(0.58, '#383838');
        grad.addColorStop(0.86, '#0a0a0a');
        grad.addColorStop(1.0, '#000000');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
      });
      return cached;
    };
  })();

  // Optical glass & lantern pane materials
  LN.glass = (hex, opacity) => {
    const m = new T.MeshPhysicalMaterial({
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: opacity === undefined ? 0.34 : opacity,
      envMapIntensity: 1.6,
      side: T.DoubleSide
    });
    m.color.copy(LN.lin(hex === undefined ? 0xc8e4f0 : hex));
    return m;
  };

  LN.fresnelMat = (emissiveHex, emissiveIntensity) => {
    const m = new T.MeshPhysicalMaterial({
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.67,
      envMapIntensity: 1.8
    });
    m.color.copy(LN.lin(0xdaf0f8));
    if (emissiveHex) {
      m.emissive.copy(LN.lin(emissiveHex));
      m.emissiveIntensity = emissiveIntensity ?? 0.07;
    }
    return m;
  };

  // Turn a stepped glass profile around the optical axis, with a flat rear face.
  LN.dioptric = (radius, mat, parent) => {
    const points = [new T.Vector2(0, .24 * radius)];
    for (let i = 1; i <= 9; i++) {
      const r = radius * (.2 + .8 * i / 9);
      points.push(new T.Vector2(r, 0), new T.Vector2(r, radius * (.13 - i * .005)));
    }
    points.push(new T.Vector2(radius, -.04 * radius), new T.Vector2(0, -.04 * radius));
    const lens = new T.LatheGeometry(points.reverse(), 64);
    lens.rotateX(Math.PI / 2);
    return LN.mesh(lens, mat, parent, 0, 0, 0, 0);
  };

  LN.buildFresnelPanel = (scale, brassMat, glassMat) => {
    const s = scale || 1;
    const g = new T.Group();

    // Brass octagonal/vertical frame
    const fW = 0.88 * s, fH = 1.65 * s, fT = 0.045 * s;
    LN.box(fT, fH, fT * 1.4, brassMat, g, -fW / 2, 0, 0, 1);
    LN.box(fT, fH, fT * 1.4, brassMat, g, fW / 2, 0, 0, 1);
    LN.box(fW, fT, fT * 1.4, brassMat, g, 0, fH / 2, 0, 1);
    LN.box(fW, fT, fT * 1.4, brassMat, g, 0, -fH / 2, 0, 1);

    LN.dioptric(.423 * s, glassMat, g);
    LN.mesh(new T.TorusGeometry(.423 * s, .014 * s, 8, 48), brassMat, g, 0, 0, 0, 0);

    // Upper catadioptric prism strips (3 upper rows + aerial deflector slant)
    for (let i = 0; i < 4; i++) {
      const y = (0.48 + i * 0.095) * s;
      const w = (0.76 - i * 0.05) * s;
      const prism = new T.Mesh(new T.BoxGeometry(w, 0.058 * s, 0.055 * s), glassMat);
      prism.position.set(0, y, 0.02 * s);
      prism.rotation.x = -0.35 - i * 0.08;
      g.add(prism);
    }

    // Lower catadioptric prism strips (5 stepped rows)
    for (let i = 0; i < 5; i++) {
      const y = -(0.47 + i * 0.082) * s;
      const w = (0.78 - i * 0.03) * s;
      const prism = new T.Mesh(new T.BoxGeometry(w, 0.052 * s, 0.052 * s), glassMat);
      prism.position.set(0, y, 0.015 * s);
      prism.rotation.x = 0.32 + i * 0.07;
      g.add(prism);
    }

    return g;
  };
})();
