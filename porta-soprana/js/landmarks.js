'use strict';

// Present-day Porta Soprana, Casa di Colombo exterior and Chiostro di Sant’Andrea.
// Frame from js/form.js: x east, y up, z south, origin at OSM gate node 187068136, grid north.
// Plan geometry: Comune CTC 2018 UN_VOL polygons (towers 1003 and 956, gate block 984/980/971,
// house 1019) read from the CTC GeoPackage. Heights: CTC base/top values from form.dimensions.
// y in the scene = CTC value - y0. y0 follows the interior slice so the two meet: opts.y0, then
// form.frame.y0, then PortaSoprana.y0, else the CTC house base.
// Everything the public sources do not measure is an estimate in EST and listed in
// group.userData.meta.estimated (RESEARCH.md gaps: arch size, roof/rear, medieval/restored boundary).
(function (S, T) {
  const F = S.form, D = F.dimensions;

  // ------------------------------------------------------------------ survey plan (CTC, metres)
  // Tower arcs: least-squares circles through the CTC vertices (largest residual 0.03 m).
  // Angles are atan2(z - cz, x - cx) in degrees; the arc runs a0 -> a1 through grid east.
  const PLAN = {
    northTower: { c: [3.371, -3.825], r: 3.257, a0: -73.4, a1: 110.5, start: [0.72, -7.72], end: [[-0.66, -2.25]] },
    southTower: { c: [0.277, 8.813], r: 3.386, a0: -85.1, a1: 110.7, start: [-2.22, 5.18], end: [[-3.19, 11.45]] },
    // gate block (UN_VOL 984 + 980 + 971) in a gate frame: a = passage axis (outward, ≈ grid ENE),
    // b = across the passage (≈ grid SSE). Mouth centres E (1.565, 1.695) and W (-2.405, 0.630).
    gate: { p0: [-0.420, 1.163], yaw: -0.2563, halfDepth: 2.055, halfSpan: 1.556, bNorth: -3.22, bSouth: 4.35 },
    // ref.: house rectangle and yaw are taken exactly as the interior slice uses them
    houseYaw: D.house.yaw
  };

  // ------------------------------------------------------------------ estimates (absolute CTC m)
  const EST = {
    floor: 29.75,                 // passage floor: Comune 1 m LiDAR DTM sample (29.74) at the gate node
    blockBase: 28.6,              // hidden footing of the gate block below the eastern ground
    blockTop: 43.928,             // CTC UN_VOL 971 top (984: 43.911); taken as the merlon tops
    walk: 41.65,                  // curtain walkway behind the parapet (not visible from the street)
    curtainFrieze: [41.2, 42.55], // corbel table with white inlays, from photo proportions
    towerLowerFrieze: [41.5, 42.7],
    towerMidCourse: 10.0,         // plain string course, metres below the tower top (photo ratio)
    towerTopFrieze: 2.0,          // cornice of hanging arches + sawtooth under the parapet
    merlonH: 1.35, merlonW: 1.05, merlonPitch: 1.9, parapetT: 0.5, corbel: 0.22, walkDrop: 1.0,
    outerImpost: 6.0, outerApex: 9.2,   // above the floor; museum photo: capitals at ≈ 2/3 of the apex height
    innerImpost: 4.4,                   // round inner arch, semicircle on the same 3.11 m span
    porchDepth: 1.2, porchHalf: 2.35, porchTop: 7.2,
    cityWindows: [43.6, 50.4], cityWindowSize: [1.1, 2.8],
    slitsN: [[-38, 36.2], [8, 38.6], [42, 34.4], [-12, 45.6], [62, 47.4], [24, 52.6], [-50, 53.4]],
    slitsS: [[-60, 36.0], [-18, 38.9], [28, 35.2], [-40, 46.0], [10, 47.8], [60, 52.4], [-5, 53.6]],
    shrine: { b: -4.15, y0: 1.55, w: 1.0, h: 2.05 },        // on the north tower city face (position unknown)
    inscriptions: { a: [0.75, 1.65], y: [1.8, 3.0] },     // inner sides of the passage
    flagPole: 8.0
  };
  // House façade openings: same values as js/interior.js (façade photo estimates), house-local.
  const HOUSE_OPEN = {
    entrance: { a0: -1.80, a1: -0.95, y0: 0.12, y1: 3.30, door: 2.75 },
    shop: { a0: -0.70, a1: 0.80, y0: 0.12, y1: 3.15 },
    win1: { a0: -1.45, a1: -0.60, y0: 4.95, y1: 6.85 },
    win2: { a0: 0.00, a1: 0.85, y0: 4.95, y1: 6.85 },
    panel: { a0: -2.05, a1: 1.05, spring: 3.42, rise: 0.40 }
  };

  // ------------------------------------------------------------------ small helpers
  const V = (x, y, z) => new T.Vector3(x, y, z);
  function seeded(seed) { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; }

  function towerPoly(p, d, segs) {
    // closed polygon starting at the city-face corner, arc points flagged smooth with radial normals
    const pts = [{ x: p.start[0], z: p.start[1], smooth: false }];
    const a0 = p.a0 * Math.PI / 180, a1 = p.a1 * Math.PI / 180;
    for (let i = 0; i <= segs; i++) {
      const a = a0 + (a1 - a0) * i / segs;
      pts.push({ x: p.c[0] + p.r * Math.cos(a), z: p.c[1] + p.r * Math.sin(a), smooth: true, n: [Math.cos(a), Math.sin(a)] });
    }
    p.end.forEach(e => pts.push({ x: e[0], z: e[1], smooth: false }));
    return d ? offsetPoly(pts, d) : pts;
  }
  function polyArea(P) { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p.x * q.z - q.x * p.z; } return a / 2; }
  function edgeNormals(P) {
    const sgn = polyArea(P) > 0 ? 1 : -1, out = [];
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length];
      const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1;
      out.push([sgn * dz / l, -sgn * dx / l]);
    }
    return out;
  }
  function offsetPoly(P, d) {
    const N = edgeNormals(P), n = P.length;
    return P.map((p, i) => {
      const n1 = N[(i - 1 + n) % n], n2 = N[i];
      const k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
      const ox = (n1[0] + n2[0]) / Math.max(k, .2), oz = (n1[1] + n2[1]) / Math.max(k, .2);
      return { x: p.x + d * ox, z: p.z + d * oz, smooth: p.smooth, n: p.n };
    });
  }
  function perimeter(P) { let s = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; s += Math.hypot(q.x - p.x, q.z - p.z); } return s; }
  function alongPoly(P, s) {
    const N = edgeNormals(P);
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], l = Math.hypot(q.x - p.x, q.z - p.z);
      if (s <= l || i === P.length - 1) {
        const f = Math.min(1, s / l);
        return { x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f, n: N[i], ang: Math.atan2(N[i][0], N[i][1]) };
      }
      s -= l;
    }
  }
  function centroid(P) { let x = 0, z = 0; P.forEach(p => { x += p.x; z += p.z; }); return [x / P.length, z / P.length]; }

  // pointed (two-centred) arch outline, (b, y) relative to the impost line, left springing to right
  function pointed(s, h, t, segs) {
    const r = (s * s + h * h) / (2 * s), c = r - s, R = r + (t || 0), out = [];
    const top = Math.acos(-c / R);
    for (let i = 0; i <= segs; i++) { const a = Math.PI - (Math.PI - top) * i / segs; out.push([c + R * Math.cos(a), R * Math.sin(a)]); }
    for (let i = segs - 1; i >= 0; i--) { const p = out[i]; out.push([-p[0], p[1]]); }   // apex appears once
    return out;
  }
  function round(R, segs) { const out = []; for (let i = 0; i <= segs; i++) { const a = Math.PI * (1 - i / segs); out.push([R * Math.cos(a), R * Math.sin(a)]); } return out; }
  function segmental(a0, a1, spring, rise, t, segs) {
    const c = (a1 - a0) / 2, m = (a0 + a1) / 2, R = (c * c + rise * rise) / (2 * rise), cy = spring + rise - R;
    const half = Math.asin(c / R), out = [];
    for (let i = 0; i <= segs; i++) { const a = Math.PI / 2 + half - 2 * half * i / segs; out.push([m + (R + (t || 0)) * Math.cos(a), cy + (R + (t || 0)) * Math.sin(a)]); }
    return out;
  }
  const shapeOf = pts => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); return s; };

  // ================================================================== builder
  S.landmarks = function (scene, theme, opts) {
    opts = opts || {};
    const pal = theme && theme.mix && theme.paper ? theme : S.palette(T);
    const mix = pal.mix;
    const y0 = typeof opts.y0 === 'number' ? opts.y0
      : F.frame && typeof F.frame.y0 === 'number' ? F.frame.y0
      : typeof S.y0 === 'number' ? S.y0 : D.house.base;
    const Y = v => v - y0;                           // absolute CTC height -> scene y
    const FLOOR = Y(EST.floor);
    const rnd = seeded(1155);
    const lin = c => c.clone().convertSRGBToLinear();
    const hex = h => new T.Color(h);
    const ink = pal.ink, paper = pal.paper;

    // ---------------------------------------------------------------- colours (photo × theme)
    const C = {
      north: pal.northTower, south: pal.southTower,
      curtain: mix(mix(pal.stone, hex('#9d968a'), .35), ink, .04),   // greyer, rougher block between the towers
      voussoir: mix(mix(pal.stone, hex('#8a877f'), .6), ink, .08),
      marble: mix(hex('#ebe8e1'), ink, .10),
      marbleGrey: mix(hex('#d3d0c8'), ink, .12),
      trim: mix(hex('#bdb6a8'), ink, .12),
      houseMasonry: pal.houseMasonry, houseBrick: mix(pal.houseBrick, ink, .06),
      plaster: mix(hex('#c3beb4'), ink, .12),
      door: mix(pal.darkDoors, paper, .048),
      frame: mix(hex('#3a3029'), ink, .08),
      glass: mix(hex('#2a2e33'), paper, .06),
      ivy: mix(hex('#41592c'), ink, .12), ivyDark: mix(hex('#2a3e20'), ink, .10),
      paving: mix(mix(pal.paving, hex('#8f8a82'), .55), ink, .05),
      metal: pal.metal, roof: pal.roof,
      shrineRed: mix(hex('#b0553d'), ink, .08), shrineOchre: mix(hex('#c99b4c'), ink, .08), stucco: mix(hex('#e6ddc8'), ink, .08),
      flagRed: hex('#c8102e')
    };
    const css = (c, k) => { const r = Math.min(255, c.r * 255 * (k == null ? 1 : k)), g = Math.min(255, c.g * 255 * (k == null ? 1 : k)), b = Math.min(255, c.b * 255 * (k == null ? 1 : k)); return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')'; };
    const grey = v => css(new T.Color(1, 1, 1), v);

    // ---------------------------------------------------------------- canvas textures
    const textures = [];
    function canvasTex(w, h, paint, repeat) {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true }); paint(g, w, h);
      const t = new T.CanvasTexture(cv);
      if (repeat !== false) t.wrapS = t.wrapT = T.RepeatWrapping;
      t.encoding = T.sRGBEncoding; t.anisotropy = 4;
      t.__mean = meanLinear(g, w, h);
      textures.push(t);
      return t;
    }
    function meanLinear(g, w, h) {
      const d = g.getImageData(0, 0, w, h).data, m = [0, 0, 0]; let n = 0;
      const toLin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
      for (let i = 0; i < d.length; i += 4 * 7) { m[0] += toLin(d[i]); m[1] += toLin(d[i + 1]); m[2] += toLin(d[i + 2]); n++; }
      return m.map(v => v / n);
    }
    // coursed blocks; col(v, kind) returns a css colour for lightness factor v
    function blocks(g, x0, y0b, w, h, ppm, o, col) {
      g.fillStyle = col(o.mortar, 'mortar'); g.fillRect(x0, y0b, w, h);
      let y = 0;
      while (y < h - 1) {
        let ch = Math.round(ppm * (o.course[0] + rnd() * (o.course[1] - o.course[0])));
        if (h - y < ch * 1.6) ch = h - y;
        let x = -Math.round(rnd() * ppm * o.block[0]);
        while (x < w) {
          const bw = Math.round(ppm * (o.block[0] + rnd() * (o.block[1] - o.block[0])));
          const v = o.v[0] + rnd() * (o.v[1] - o.v[0]);
          const kind = rnd() < o.greyShare ? 'grey' : rnd() < .25 ? 'warm' : 'base';
          for (const dx of [0, -w, w]) {
            const bx = x + dx;
            if (bx + bw < 0 || bx > w) continue;
            const j = o.joint;
            g.fillStyle = col(v, kind); g.fillRect(x0 + bx + j, y0b + y + j, bw - 2 * j, ch - 2 * j);
            g.fillStyle = col(v * 1.07, kind); g.fillRect(x0 + bx + j, y0b + y + j, bw - 2 * j, Math.max(1, j));
            g.fillStyle = col(v * .82, kind); g.fillRect(x0 + bx + j, y0b + y + ch - 2 * j, bw - 2 * j, Math.max(1, j));
            for (let k = 0; k < bw * ch / 160; k++) {
              g.fillStyle = col(v * (.86 + rnd() * .22), kind);
              g.fillRect(x0 + bx + j + rnd() * (bw - 2 * j - 2), y0b + y + j + rnd() * (ch - 2 * j - 2), 1 + rnd() * 3, 1 + rnd() * 2);
            }
          }
          x += bw;
        }
        y += ch;
      }
    }
    // tinted (neutral) colour function: the material colour supplies the hue
    const neutral = (v, kind) => kind === 'mortar' ? grey(v) : kind === 'grey' ? css(new T.Color(.95, .97, 1), v) : kind === 'warm' ? css(new T.Color(1, .975, .935), v) : grey(v);
    const tinted = base => (v, kind) => kind === 'mortar' ? css(mix(base, hex('#9a958c'), .4), v) : kind === 'grey' ? css(mix(base, hex('#a9a9a6'), .5), v) : kind === 'warm' ? css(mix(base, hex('#c9a66f'), .25), v) : css(base, v);

    const ASHLAR = { course: [.26, .40], block: [.45, 1.0], v: [.86, .98], greyShare: .3, mortar: .74, joint: 1 };
    const RUBBLE = { course: [.20, .36], block: [.30, .80], v: [.78, .97], greyShare: .35, mortar: .70, joint: 2 };
    const texAshlar = canvasTex(512, 512, (g, w, h) => blocks(g, 0, 0, w, h, w / 4, ASHLAR, neutral));           // 4 m tile
    const texRubble = canvasTex(512, 512, (g, w, h) => blocks(g, 0, 0, w, h, w / 3, RUBBLE, neutral));           // 3 m tile

    // frieze: 2.4 m × 2.0 m; v 0–0.45 hanging pointed arches, 0.45–0.6 sawtooth, 0.6–1 parapet blocks
    function paintFrieze(g, w, h, col, inlay) {
      const ppm = w / 2.4, yS = h * .4, yA = h * .55;
      blocks(g, 0, 0, w, yS, ppm, ASHLAR, col);
      // sawtooth band between two fillets
      g.fillStyle = col(.62); g.fillRect(0, yS, w, yA - yS);
      g.fillStyle = col(.98); g.fillRect(0, yS, w, 6);
      g.fillStyle = col(.70); g.fillRect(0, yA - 7, w, 7);
      const n = 16, tw = w / n;
      for (let i = 0; i < n; i++) {
        g.fillStyle = col(.93); g.beginPath(); g.moveTo(i * tw, yA - 7); g.lineTo(i * tw + tw / 2, yS + 7); g.lineTo(i * tw + tw, yA - 7); g.fill();
      }
      // corbel table: shadowed wall with light pointed lips and small corbels
      const grd = g.createLinearGradient(0, yA, 0, h);
      grd.addColorStop(0, col(.50)); grd.addColorStop(1, col(.78));
      g.fillStyle = grd; g.fillRect(0, yA, w, h - yA);
      g.fillStyle = col(.95); g.fillRect(0, yA, w, 10);
      const k = 4, aw = w / k, spring = yA + (h - yA) * .62;
      for (let i = 0; i < k; i++) {
        const x0 = i * aw + 12, x1 = (i + 1) * aw - 12, mid = (x0 + x1) / 2;
        const path = () => { g.beginPath(); g.moveTo(x0, spring); g.quadraticCurveTo(x0, yA + 30, mid, yA + 14); g.quadraticCurveTo(x1, yA + 30, x1, spring); };
        path(); g.lineTo(x1, yA + 10); g.lineTo(x0, yA + 10); g.closePath();
        g.fillStyle = col(.88); g.fill();
        path(); g.closePath();
        g.fillStyle = inlay || col(.42); g.fill();
        path(); g.lineWidth = 9; g.strokeStyle = col(.97); g.stroke();
        // corbel at the junction
        const cx = i * aw;
        for (const dx of [0, w]) {
          g.fillStyle = col(.92); g.fillRect(cx - dx - 13, yA + 10, 26, spring - yA + 8);
          g.fillStyle = col(.55); g.fillRect(cx - dx - 13, spring + 12, 26, 7);
        }
      }
    }
    const texFrieze = canvasTex(512, 512, (g, w, h) => paintFrieze(g, w, h, v => grey(v)));
    const texFriezeC = canvasTex(512, 512, (g, w, h) => paintFrieze(g, w, h, tinted(C.curtain), css(C.marble, .98)));

    // house walls: rubble with irregular brick courses and patches, 3 m tile
    const texHouse = canvasTex(512, 512, (g, w, h) => {
      const ppm = w / 3;
      const stone = (v, kind) => kind === 'mortar' ? css(mix(C.houseMasonry, hex('#c9c2b5'), .55), v) :
        kind === 'grey' ? css(mix(C.houseMasonry, hex('#a7a39b'), .5), v) : kind === 'warm' ? css(mix(C.houseMasonry, hex('#c2ab7f'), .45), v) : css(C.houseMasonry, v);
      blocks(g, 0, 0, w, h, ppm, { course: [.14, .46], block: [.18, .85], v: [.86, 1.12], greyShare: .3, mortar: .93, joint: 2 }, stone);
      const brickRow = (y, n, x0, x1) => {
        const bh = .075 * ppm;
        for (let r = 0; r < n; r++) {
          let x = x0 - (r % 2) * 20;
          while (x < x1) {
            const bw = .25 * ppm, v = .78 + rnd() * .38;
            g.fillStyle = css(mix(C.houseMasonry, hex('#c9c2b5'), .5)); g.fillRect(x, y + r * bh, bw, bh);
            g.fillStyle = css(C.houseBrick, v); g.fillRect(x + 1.5, y + r * bh + 1.5, bw - 3, bh - 3);
            x += bw;
          }
        }
      };
      for (let k = 0; k < 11; k++) { const x0 = rnd() * w, yy = rnd() * h; brickRow(yy, 2 + (rnd() * 4 | 0), x0, x0 + 50 + rnd() * 140); }
      // Chip the edges of the rubble and interrupt the regular mortar grid.
      const surface = g.getImageData(0, 0, w, h), source = surface.data.slice();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = Math.round(x + 2 * Math.sin(y * .19) + 4 * rnd() - 2);
        const v = Math.round(y + 2 * Math.sin(x * .08) + 4 * rnd() - 2);
        const i = ((v + h) % h * w + (u + w) % w) * 4;
        const grain = 44 * rnd() - 22 + 8 * Math.sin(x * .26 + y * .41);
        for (let k = 0; k < 3; k++) surface.data[(y * w + x) * 4 + k] = source[i + k] + grain;
      }
      g.putImageData(surface, 0, 0);
    });
    const texBrick = canvasTex(512, 256, (g, w, h) => {   // 2 m × 1 m
      const ppm = w / 2, bh = .075 * ppm, bw = .26 * ppm;
      g.fillStyle = css(mix(C.houseMasonry, hex('#c9c2b5'), .5)); g.fillRect(0, 0, w, h);
      for (let r = 0; r * bh < h; r++) for (let x = -(r % 2) * bw / 2; x < w; x += bw) {
        g.fillStyle = css(C.houseBrick, .78 + rnd() * .4); g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 3);
      }
    });
    const marks = (g, x0, y0b, w, rows, rowH, colr) => {      // abstract carved lettering, not a transcription
      g.fillStyle = colr;
      for (let r = 0; r < rows; r++) {
        let x = x0; const y = y0b + r * rowH;
        while (x < x0 + w - 8) { const lw = 4 + rnd() * 9; g.fillRect(x, y, lw, rowH * .5); x += lw + 3 + (rnd() < .18 ? 9 : 0); }
      }
    };
    const texInscription = canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = css(C.marble, .96); g.fillRect(0, 0, w, h);
      g.strokeStyle = css(C.marble, .7); g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
      marks(g, 26, 44, w - 52, 13, 33, css(C.marble, .45));
    }, false);
    const texPlaque = canvasTex(512, 128, (g, w, h) => {
      g.fillStyle = css(C.marble, .98); g.fillRect(0, 0, w, h);
      g.strokeStyle = css(C.marble, .72); g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = css(C.marble, .42); g.font = 'bold 26px Georgia, serif'; g.textAlign = 'center';
      g.fillText('NVLLA DOMVS TITVLO DIGNIOR', w / 2, 48);   // RESEARCH.md house_plaque (first words only)
      marks(g, 40, 62, w - 80, 4, 15, css(C.marble, .55));
    }, false);
    const texShrine = canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = css(C.shrineOchre); g.fillRect(0, 0, w, h);
      g.fillStyle = css(C.shrineRed); g.beginPath(); g.moveTo(16, h - 10); g.lineTo(16, 70); g.quadraticCurveTo(w / 2, 4, w - 16, 70); g.lineTo(w - 16, h - 10); g.fill();
      // stucco scrolls and sunburst
      g.strokeStyle = css(C.stucco); g.lineWidth = 7;
      for (const sx of [-1, 1]) { g.beginPath(); g.arc(w / 2 + sx * 62, 150, 26, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(w / 2 + sx * 88, 150); g.lineTo(w / 2 + sx * 96, 300); g.stroke(); }
      g.fillStyle = css(C.stucco);
      for (let i = 0; i < 13; i++) { const a = Math.PI * (1 + i / 12); g.save(); g.translate(w / 2, 175); g.rotate(a + Math.PI / 2); g.fillRect(-3, -70, 6, 58); g.restore(); }
      g.beginPath(); g.arc(w / 2, 175, 16, 0, Math.PI * 2); g.fill();
      // painting: a framed oil-on-slate copy, shown only as colour fields (not a reproduction)
      g.fillStyle = css(C.shrineOchre, .85); g.fillRect(48, 238, w - 96, 220);
      const pg = g.createLinearGradient(0, 250, 0, 446); pg.addColorStop(0, '#6f8fb6'); pg.addColorStop(.55, '#9db1c2'); pg.addColorStop(.6, '#8a8158'); pg.addColorStop(1, '#6b6143');
      g.fillStyle = pg; g.fillRect(58, 250, w - 116, 196);
      g.fillStyle = '#3d5d9a'; g.beginPath(); g.moveTo(118, 280); g.lineTo(142, 280); g.lineTo(152, 420); g.lineTo(106, 420); g.fill();
      g.fillStyle = '#e8e2d6'; g.beginPath(); g.arc(130, 272, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8a5a3a'; g.fillRect(150, 380, 22, 44);
    }, false);
    const texFlag = canvasTex(128, 64, (g, w, h) => {
      g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, w, h);
      g.fillStyle = css(C.flagRed); g.fillRect(w * .42, 0, w * .16, h); g.fillRect(0, h * .38, w, h * .24);
    }, false);
    const tricolour = canvasTex(128, 64, (g, w, h) => {
      ['#15704b', '#f4f4f2', css(C.flagRed)].forEach((tone, i) => {
        g.fillStyle = tone;
        g.fillRect(i * w / 3, 0, w / 3 + 1, h);
      });
    }, false);

    // ---------------------------------------------------------------- materials
    const mats = {};
    function mat(key, o) {
      const m = new T.MeshStandardMaterial({ roughness: o.rough == null ? .9 : o.rough, metalness: o.metal || 0, flatShading: !!o.flat, side: o.side || T.FrontSide });
      if (o.map) {
        m.map = o.map;
        const mean = o.map.__mean;
        if (o.tint) { const t = lin(o.tint); m.color.setRGB(Math.min(1, t.r / mean[0]), Math.min(1, t.g / mean[1]), Math.min(1, t.b / mean[2])); }
        else m.color.setRGB(1, 1, 1);
      } else m.color.copy(lin(o.color));
      m.userData.tile = o.tile || 1;
      mats[key] = m;
    }
    mat('north', { map: texAshlar, tint: C.north, tile: 4 });
    mat('south', { map: texAshlar, tint: C.south, tile: 4 });
    mat('friezeN', { map: texFrieze, tint: C.north });
    mat('friezeS', { map: texFrieze, tint: C.south });
    mat('friezeC', { map: texFriezeC });
    mat('curtain', { map: texRubble, tint: C.curtain, tile: 3 });
    mat('voussoir', { map: texRubble, tint: C.voussoir, tile: 2 });
    mat('marble', { color: C.marble, rough: .55 });
    mat('marbleGrey', { color: C.marbleGrey, rough: .6 });
    mat('trim', { color: C.trim, rough: .8 });
    mat('paving', { map: texRubble, tint: C.paving, tile: 2.5 });
    mat('dark', { color: C.door, rough: .8 });
    mat('inscription', { map: texInscription, rough: .6 });
    mat('shrine', { map: texShrine, rough: .75 });
    mat('metal', { color: C.metal, rough: .5, metal: .3 });
    mat('flag', { map: texFlag, rough: .9, side: T.DoubleSide });
    mat('towerFlag', { map: texFlag, rough: 1, side: T.DoubleSide });
    mats.towerFlag.color.setScalar(.74);
    mat('italy', { map: tricolour, rough: .9, side: T.DoubleSide });
    mat('house', { map: texHouse, tile: 3 });
    mat('houseBrick', { color: C.houseBrick });
    mat('brick', { map: texBrick, tile: 2 });
    mat('plaster', { color: C.plaster, rough: .95 });
    mat('door', { color: C.door, rough: .7 });
    mat('frame', { color: C.frame, rough: .7 });
    mat('glass', { color: C.glass, rough: .25, metal: .2 });
    mat('plaque', { map: texPlaque, rough: .55 });
    mat('roof', { color: C.roof, rough: .95 });
    mat('ivy', { color: C.ivy, rough: .85, flat: true });
    mat('ivyDark', { color: C.ivyDark, rough: .85, flat: true });
    for (const key of ['house', 'north', 'south', 'curtain', 'brick']) {
      mats[key].bumpMap = mats[key].map;
      mats[key].bumpScale = key === 'house' ? .036 : .018;
    }

    // ---------------------------------------------------------------- merge buckets
    const buckets = {};
    const bucket = (part, key) => buckets[part + '|' + key] || (buckets[part + '|' + key] = { part, key, p: [], n: [], u: [] });
    const vA = new T.Vector3(), vB = new T.Vector3(), vC = new T.Vector3();
    function pushTri(bk, P, N, U) {
      vA.set(P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]);
      vB.set(P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]);
      vC.crossVectors(vA, vB);
      const nx = N[0][0] + N[1][0] + N[2][0], ny = N[0][1] + N[1][1] + N[2][1], nz = N[0][2] + N[1][2] + N[2][2];
      const order = vC.x * nx + vC.y * ny + vC.z * nz < 0 ? [0, 2, 1] : [0, 1, 2];
      for (const i of order) { bk.p.push(P[i][0], P[i][1], P[i][2]); bk.n.push(N[i][0], N[i][1], N[i][2]); bk.u.push(U[i][0], U[i][1]); }
    }
    function quad(bk, a, b, c, d, na, nb, nc, nd, ua, ub, uc, ud) { pushTri(bk, [a, b, c], [na, nb, nc], [ua, ub, uc]); pushTri(bk, [a, c, d], [na, nc, nd], [ua, uc, ud]); }
    const boxUV = tile => (x, y, z, nx, ny, nz) => {
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      return ay >= ax && ay >= az ? [x / tile, z / tile] : ax >= az ? [z / tile, y / tile] : [x / tile, y / tile];
    };
    function textureCoordinates(g, key, uv) {
      const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count;
      const uvs = new Float32Array(n * 2);
      const fn = uv === 'keep' ? null : typeof uv === 'function' ? uv : boxUV(mats[key].userData.tile);
      for (let i = 0; i < n; i++) {
        if (fn) { const r = fn(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i)); uvs[2 * i] = r[0]; uvs[2 * i + 1] = r[1]; }
        else if (g.attributes.uv) { uvs[2 * i] = g.attributes.uv.getX(i); uvs[2 * i + 1] = g.attributes.uv.getY(i); }
      }
      return uvs;
    }
    function dressStone(mesh) {
      const uv = textureCoordinates(mesh.geometry, 'curtain');
      mesh.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
      mesh.material.dispose();
      mesh.material = mats.curtain;
    }
    // add a three.js geometry: local -> (uv computed here) -> frame (world)
    function add(part, key, geom, local, frame, uv) {
      let g = geom.index ? geom.toNonIndexed() : geom;
      if (local) g.applyMatrix4(local);
      if (!g.attributes.normal) g.computeVertexNormals();
      const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count;
      const uvs = textureCoordinates(g, key, uv);
      if (frame) g.applyMatrix4(frame);
      const bk = bucket(part, key);
      for (let i = 0; i < n; i++) { bk.p.push(pos.getX(i), pos.getY(i), pos.getZ(i)); bk.n.push(nor.getX(i), nor.getY(i), nor.getZ(i)); bk.u.push(uvs[2 * i], uvs[2 * i + 1]); }
      if (g !== geom) g.dispose();
      geom.dispose();
    }
    const M = () => new T.Matrix4();
    const at = (x, y, z, ry) => new T.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z);
    const boxGeom = (sx, sy, sz) => new T.BoxGeometry(sx, sy, sz);
    function box(part, key, x0, x1, y0b, y1, z0, z1, frame, uv) {
      if (x1 - x0 < 1e-4 || y1 - y0b < 1e-4 || z1 - z0 < 1e-4) return;
      add(part, key, boxGeom(x1 - x0, y1 - y0b, z1 - z0), at((x0 + x1) / 2, (y0b + y1) / 2, (z0 + z1) / 2), frame, uv);
    }

    // vertical prism walls along a closed polygon (x, z), u = perimeter metres
    function prism(part, key, P, yb, yt, o) {
      o = o || {};
      const bk = bucket(part, key), N = edgeNormals(P), sgn = o.inward ? -1 : 1;
      const uv = o.uv || ((s, y) => [s / mats[key].userData.tile, y / mats[key].userData.tile]);
      let s = 0;
      for (let i = 0; i < P.length; i++) {
        const p = P[i], q = P[(i + 1) % P.length], l = Math.hypot(q.x - p.x, q.z - p.z);
        const smooth = p.smooth && q.smooth && p.n && q.n;
        const np = smooth ? [p.n[0], 0, p.n[1]] : [N[i][0], 0, N[i][1]];
        const nq = smooth ? [q.n[0], 0, q.n[1]] : [N[i][0], 0, N[i][1]];
        np[0] *= sgn; np[2] *= sgn; nq[0] *= sgn; nq[2] *= sgn;
        quad(bk, [p.x, yb, p.z], [q.x, yb, q.z], [q.x, yt, q.z], [p.x, yt, p.z], np, nq, nq, np,
          uv(s, yb), uv(s + l, yb), uv(s + l, yt), uv(s, yt));
        s += l;
      }
      if (o.top) cap(part, o.capKey || key, P, yt, 1);
      if (o.bottom) cap(part, o.capKey || key, P, yb, -1);
    }
    function cap(part, key, P, y, dir) {
      const bk = bucket(part, key), tile = mats[key].userData.tile;
      const tris = T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(p.x, p.z)), []);
      const n = [0, dir, 0];
      for (const t of tris) pushTri(bk, t.map(i => [P[i].x, y, P[i].z]), [n, n, n], t.map(i => [P[i].x / tile, P[i].z / tile]));
    }
    function ringCap(part, key, A, B, y, dir) {        // flat ring between two polygons with equal vertex counts
      const bk = bucket(part, key), tile = mats[key].userData.tile, n = [0, dir, 0];
      for (let i = 0; i < A.length; i++) {
        const j = (i + 1) % A.length;
        quad(bk, [A[i].x, y, A[i].z], [A[j].x, y, A[j].z], [B[j].x, y, B[j].z], [B[i].x, y, B[i].z], n, n, n, n,
          [A[i].x / tile, A[i].z / tile], [A[j].x / tile, A[j].z / tile], [B[j].x / tile, B[j].z / tile], [B[i].x / tile, B[i].z / tile]);
      }
    }
    // a thin decal quad lying on a plane, centred at (x, y, z), facing horizontal normal angle
    function decal(part, key, cx, cy, cz, nx, nz, w, h, off) {
      const g = new T.PlaneGeometry(w, h);
      add(part, key, g, new T.Matrix4().makeRotationY(Math.atan2(nx, nz)).setPosition(cx + nx * off, cy, cz + nz * off), null, 'keep');
    }

    // ================================================================ towers
    const towerInfo = {};
    for (const id of ['northTower', 'southTower']) {
      const dim = D[id], plan = PLAN[id], wall = id === 'northTower' ? 'north' : 'south', frieze = id === 'northTower' ? 'friezeN' : 'friezeS';
      const P = towerPoly(plan, 0, 64);
      const base = Y(dim.base) - .6, top = Y(dim.top);
      const parapetTop = top - EST.merlonH, friezeBot = parapetTop - EST.towerTopFrieze, deck = parapetTop - EST.walkDrop;
      const Pc = offsetPoly(P, EST.corbel), Pin = offsetPoly(P, EST.corbel - EST.parapetT);
      const per = perimeter(Pc), nArch = Math.round(per / 2.4), uS = nArch / per;
      // shaft
      prism('towers', wall, P, base, friezeBot);
      // plain mid string course
      const Pm = offsetPoly(P, .1), ym = top - EST.towerMidCourse;
      prism('towers', wall, Pm, ym - .13, ym + .13);
      ringCap('towers', wall, P, Pm, ym + .13, 1); ringCap('towers', wall, P, Pm, ym - .13, -1);
      // lower corbel table at curtain level (arches + sawtooth only)
      const Pl = offsetPoly(P, .16), lf = EST.towerLowerFrieze, perL = perimeter(Pl), uL = Math.round(perL / 2.4) / perL;
      prism('towers', frieze, Pl, Y(lf[0]), Y(lf[1]), { uv: (s, y) => [s * uL, (y - Y(lf[0])) / 2.0] });
      ringCap('towers', wall, P, Pl, Y(lf[1]), 1); ringCap('towers', wall, P, Pl, Y(lf[0]), -1);
      // top cornice and parapet, corbelled out
      prism('towers', frieze, Pc, friezeBot, parapetTop, { uv: (s, y) => [s * uS, (y - friezeBot) / EST.towerTopFrieze] });
      ringCap('towers', wall, P, Pc, friezeBot, -1);
      ringCap('towers', wall, Pc, Pin, parapetTop, 1);
      prism('towers', wall, Pin, deck, parapetTop, { inward: true });
      cap('towers', 'curtain', Pin, deck, 1);
      // merlons (reconstructed battlements), square-topped
      const Pmid = offsetPoly(P, EST.corbel - EST.parapetT / 2), perM = perimeter(Pmid), nM = Math.round(perM / EST.merlonPitch);
      for (let k = 0; k < nM; k++) {
        const q = alongPoly(Pmid, (k + .5) * perM / nM);
        add('towers', wall, boxGeom(EST.merlonW, EST.merlonH, EST.parapetT), at(q.x, parapetTop + EST.merlonH / 2, q.z, q.ang));
      }
      // slit windows on the round outer face
      for (const [deg, yAbs] of (id === 'northTower' ? EST.slitsN : EST.slitsS)) {
        const a = deg * Math.PI / 180, nx = Math.cos(a), nz = Math.sin(a);
        decal('towers', 'dark', plan.c[0] + plan.r * nx, Y(yAbs), plan.c[1] + plan.r * nz, nx, nz, .14, 1.05, .02);
      }
      // two superimposed pointed windows on the square city face
      const a0 = P[P.length - 1], a1 = P[0];       // city-face segment (end vertex -> start vertex)
      const N = edgeNormals(P)[P.length - 1], cx = (a0.x + a1.x) / 2, cz = (a0.z + a1.z) / 2;
      const [ww, wh] = EST.cityWindowSize;
      for (const sill of EST.cityWindows) {
        const out = pointed(ww / 2, ww * .75, 0, 8).map(p => [p[0], p[1] + wh - ww * .75]);
        const winPts = [[-ww / 2, 0], [ww / 2, 0]].concat(out.slice().reverse()).map(p => p);
        const surround = pointed(ww / 2, ww * .75, .18, 8).map(p => [p[0], p[1] + wh - ww * .75]);
        const surPts = [[-ww / 2 - .18, -.12], [ww / 2 + .18, -.12]].concat(surround.slice().reverse());
        const rot = new T.Matrix4().makeRotationY(Math.atan2(N[0], N[1]));
        add('towers', 'trim', new T.ShapeGeometry(shapeOf(surPts)), rot.clone().setPosition(cx + N[0] * .02, Y(sill), cz + N[1] * .02), null);
        add('towers', 'dark', new T.ShapeGeometry(shapeOf(winPts)), rot.clone().setPosition(cx + N[0] * .035, Y(sill), cz + N[1] * .035), null);
      }
      // present-day flagpole and St George flag
      const [fx, fz] = centroid(Pin);
      const tip = deck + EST.flagPole, radius = .045, drop = .16, height = 1.2;
      add('towers', 'metal', new T.CylinderGeometry(radius, .06, EST.flagPole, 8), at(fx, tip - EST.flagPole / 2, fz));
      add('towers', 'metal', new T.SphereGeometry(.072, 10, 6), at(fx, tip, fz));
      for (const y of [tip - drop, tip - drop - height]) {
        add('towers', 'metal', new T.CylinderGeometry(.061, .061, .045, 10), at(fx, y, fz));
      }
      // Rotate about the hoist, not the cloth's centre. Only the free end billows.
      const cloth = new T.PlaneGeometry(1.8, height, 24, 8);
      const { position, uv } = cloth.attributes;
      const phase = id === 'northTower' ? .3 : 1.1;
      for (let i = 0; i < position.count; i++) {
        const u = uv.getX(i), v = uv.getY(i), wave = 8 * u + .85 * v + phase;
        position.setXYZ(i, radius + 1.8 * u,
          height * (v - 1) - .34 * u * u + .085 * u * Math.sin(wave),
          .22 * u * Math.sin(wave) + .045 * u * Math.sin(2 * wave));
      }
      cloth.computeVertexNormals();
      add('towers', 'towerFlag', cloth, at(fx, tip - drop, fz, Math.PI / 2 - .5), null, 'keep');
      towerInfo[id] = { P, top, deck, base };
    }

    // ================================================================ gate block, passage, porch
    const G = PLAN.gate, s = G.halfSpan, hd = G.halfDepth;
    const gateFrame = new T.Matrix4().makeRotationY(G.yaw).setPosition(G.p0[0], 0, G.p0[1]);
    const gUV = key => boxUV(mats[key].userData.tile);
    // extrude an outline drawn in (b, y) along the gate axis a ∈ [a0, a1]; shape x = -b keeps handedness
    function extrudeBY(part, key, pts, a0, a1, uv) {
      const geom = new T.ExtrudeGeometry(shapeOf(pts.map(p => [-p[0], p[1]])), { depth: a1 - a0, bevelEnabled: false, curveSegments: 1 });
      const m = new T.Matrix4().set(0, 0, 1, a0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1);
      add(part, key, geom, m, gateFrame, uv || gUV(key));
    }
    const yBase = Y(EST.blockBase), yWalk = Y(EST.walk), impO = FLOOR + EST.outerImpost, impI = FLOOR + EST.innerImpost;
    const hO = EST.outerApex - EST.outerImpost;
    const arcO = pointed(s, hO, 0, 14).map(p => [p[0], p[1] + impO]);
    const arcI = round(s, 16).map(p => [p[0], p[1] + impI]);
    const U = (arc, yb) => [[G.bNorth, yb], [-s, yb]].concat(arc).concat([[s, yb], [G.bSouth, yb], [G.bSouth, yWalk], [G.bNorth, yWalk]]);
    // pointed vault through the whole block (museum photo through the outer arch); the porch carries the round arch
    extrudeBY('gate', 'curtain', U(arcO, yBase), -hd, hd);
    // passage floor
    box('gate', 'paving', -hd - EST.porchDepth, hd + .4, FLOOR - .3, FLOOR, -s, s, gateFrame);
    // outer (east) face: corbel table with white inlays, parapet and four merlons
    const cf = EST.curtainFrieze;
    box('gate', 'friezeC', hd, hd + .18, Y(cf[0]), Y(cf[1]), G.bNorth + .5, G.bSouth - .3, gateFrame,
      (x, y, z, nx) => Math.abs(nx) > .5 ? [z / 2.4, (y - Y(cf[0])) / 2.0] : [x, (y - Y(cf[0])) / 2.0]);
    box('gate', 'curtain', hd - .35, hd, yWalk, Y(cf[1]), G.bNorth, G.bSouth, gateFrame);
    for (const b of [-1.73, -.13, 1.47, 3.07]) box('gate', 'curtain', hd - .3, hd + .18, Y(cf[1]), Y(EST.blockTop), b - .45, b + .45, gateFrame);
    // city-side parapet (plain; form not documented)
    box('gate', 'curtain', -hd, -hd + .45, yWalk, yWalk + 1.05, G.bNorth, G.bSouth, gateFrame);
    // pointed exterior arch: white marble moulding, grey voussoir ring, engaged columns with capitals
    const ring = (inner, outer) => outer.concat(inner.slice().reverse());
    const mould = ring(pointed(s, hO, 0, 14), pointed(s, hO, .26, 14)).map(p => [p[0], p[1] + impO]);
    const vous = ring(pointed(s, hO, .26, 14), pointed(s, hO, .62, 14)).map(p => [p[0], p[1] + impO]);
    extrudeBY('gate', 'voussoir', vous, hd, hd + .04);
    extrudeBY('gate', 'marble', mould, hd, hd + .09);
    const colTop = impO - .5;
    for (const sb of [-1, 1]) {
      const b = sb * (s + .17), a = hd - .02;
      box('gate', 'marble', a - .21, a + .21, FLOOR, FLOOR + .38, b - .21, b + .21, gateFrame);
      add('gate', 'marble', new T.CylinderGeometry(.15, .16, colTop - FLOOR - .38, 12), at(a, (colTop + FLOOR + .38) / 2, b), gateFrame);
      add('gate', 'marble', new T.CylinderGeometry(.27, .16, .42, 12), at(a, colTop + .21, b), gateFrame);
      box('gate', 'marble', a - .3, a + .3, colTop + .42, impO, b - .3, b + .3, gateFrame);
    }
    // the two 1155 inscriptions on the inner sides of the passage
    const ins = EST.inscriptions;
    for (const sb of [-1, 1]) {
      const g = new T.BoxGeometry(ins.a[1] - ins.a[0], ins.y[1] - ins.y[0], .05);
      const m = new T.Matrix4().makeRotationY(sb < 0 ? 0 : Math.PI).setPosition((ins.a[0] + ins.a[1]) / 2, FLOOR + (ins.y[0] + ins.y[1]) / 2, sb * (s - .02));
      add('gate', 'inscription', g, m, gateFrame, 'keep');
    }
    // projecting porch on the city side: round arch on two unequal reused columns
    const pa0 = -hd - EST.porchDepth, ph = EST.porchHalf, pTop = FLOOR + EST.porchTop;
    extrudeBY('gate', 'curtain', [[-ph, FLOOR - .3], [-s, FLOOR - .3]].concat(arcI).concat([[s, FLOOR - .3], [ph, FLOOR - .3], [ph, pTop], [-ph, pTop]]), pa0, -hd);
    // close the pointed vault above the porch roof on the city side
    extrudeBY('gate', 'curtain', [[-s - .05, pTop - .05]].concat(arcO.filter(p => p[1] > pTop)).concat([[s + .05, pTop - .05]]), -hd, -hd + .35);
    extrudeBY('gate', 'trim', ring(round(s, 16), round(s + .32, 16)).map(p => [p[0], p[1] + impI]), pa0 - .04, pa0);
    box('gate', 'trim', pa0 - .14, -hd, pTop, pTop + .24, -ph - .12, ph + .12, gateFrame);
    box('gate', 'trim', pa0 - .06, -hd, pTop + .24, pTop + .36, -ph, ph, gateFrame);
    const porchCols = [
      { b: -(s + .18), r: .17, base: .30, cap: 'block', key: 'marbleGrey' },   // eagle capital (shown as a block capital)
      { b: s + .18, r: .145, base: .62, cap: 'leaf', key: 'marble' }          // water-leaf capital, taller plinth
    ];
    for (const c of porchCols) {
      const a = pa0 + .02, capH = .42, shaftTop = impI - capH - .06;
      box('gate', c.key, a - .22, a + .22, FLOOR, FLOOR + c.base, c.b - .22, c.b + .22, gateFrame);
      add('gate', c.key, new T.CylinderGeometry(c.r * .94, c.r, shaftTop - FLOOR - c.base, 12), at(a, (shaftTop + FLOOR + c.base) / 2, c.b), gateFrame);
      if (c.cap === 'block') {
        box('gate', c.key, a - .24, a + .24, shaftTop, shaftTop + capH, c.b - .24, c.b + .24, gateFrame);
        for (const d of [-1, 1]) box('gate', c.key, a - .3, a + .3, shaftTop + .12, shaftTop + capH - .04, c.b + d * .24 - .05, c.b + d * .24 + .05, gateFrame);
      } else {
        add('gate', c.key, new T.CylinderGeometry(.27, c.r, capH, 12), at(a, shaftTop + capH / 2, c.b), gateFrame);
        for (let k = 0; k < 4; k++) {
          const ang = Math.PI / 4 + k * Math.PI / 2;
          add('gate', c.key, new T.ConeGeometry(.07, .26, 5), new T.Matrix4().makeRotationZ(Math.PI).setPosition(a + Math.cos(ang) * .22, shaftTop + capH - .1, c.b + Math.sin(ang) * .22), gateFrame);
        }
      }
      box('gate', c.key, a - .29, a + .29, shaftTop + capH, impI, c.b - .29, c.b + .29, gateFrame);
    }
    // present-day shrine on the city face of the north tower (exact position not published)
    const sh = EST.shrine, aFace = -1.108;
    box('gate', 'shrine', aFace - .1, aFace, FLOOR + sh.y0, FLOOR + sh.y0 + sh.h, sh.b - sh.w / 2, sh.b + sh.w / 2, gateFrame, 'keep');
    add('gate', 'metal', new T.BoxGeometry(.5, .06, sh.w + .2), new T.Matrix4().makeRotationZ(-.35).setPosition(aFace - .22, FLOOR + sh.y0 + sh.h + .06, sh.b), gateFrame);

    // Sant'Andrea: freestanding lower arcade, not a roofed building. The survey
    // supplies the outer corners; the photographs give the section and well.
    const clo = D.cloister, { plinth, spring, crown, thickness } = clo.estimated;
    const corners = clo.corners.map(([x, z]) => V(x, Y(clo.base), z));
    const center = corners.reduce((sum, p) => sum.add(p), V(0, 0, 0)).multiplyScalar(.25);
    const offset = thickness / 2;
    const axes = corners.map((p, i) => corners[(i + 1) % 4].clone().sub(p).normalize());
    const supports = corners.map((p, i) => p.clone().addScaledVector(axes[i], offset).addScaledVector(axes[(i + 3) % 4], -offset));
    const along = axes[0].clone().negate();
    const courtFrame = at(center.x, center.y, center.z, -Math.atan2(along.z, along.x));
    const well = V(3.1, .86, 0).applyMatrix4(courtFrame);
    const arcade = V(0, spring, 0).add(supports[3]).addScaledVector(axes[2], -2.1);
    const cloisterStone = canvasTex(512, 512, (g, w, h) => {
      blocks(g, 0, 0, w, h, w / 2.55, {
        course: [.16, .4], block: [.2, .73], v: [.7, 1.16], greyShare: .55, mortar: .58, joint: 2
      }, tinted(hex('#888172')));
      const image = g.getImageData(0, 0, w, h), original = image.data.slice();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = (x + w + Math.round(2 * Math.sin(y * .27) + 6 * rnd() - 3)) % w;
        const v = (y + h + Math.round(2 * Math.sin(x * .11) + 6 * rnd() - 3)) % h;
        const patina = 38 * rnd() - 19 + 10 * Math.sin(x * .07 + Math.sin(y * .09)) + 6 * Math.cos(y * .05);
        for (let k = 0; k < 3; k++) image.data[4 * (y * w + x) + k] = original[4 * (v * w + u) + k] + patina;
      }
      g.putImageData(image, 0, 0);
    });
    mat('arcade', { map: cloisterStone, tile: 2.55 });
    mats.arcade.bumpMap = cloisterStone;
    mats.arcade.bumpScale = .046;
    mat('cornice', { map: texAshlar, tint: hex('#756f60'), tile: 2.3 });
    mat('shaft', { color: hex('#cbc8c1'), rough: .7 });
    const grass = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#697445'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 17500; i++) {
        g.fillStyle = css(hex('#748650'), .56 + .83 * rnd());
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 6);
      }
    });
    mat('lawn', { map: grass, tile: 2 });
    const cb = (frame, key, x0, x1, y0b, y1, z0, z1) => box('cloister', key, x0, x1, y0b, y1, z0, z1, frame);
    const turn = (frame, key, x, z, profile, sides) => add('cloister', key,
      new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides), at(x, 0, z), frame);
    cb(courtFrame, 'paving', -7.48, 7.48, -.82, .09, -4.12, 4.12);
    cb(courtFrame, 'lawn', -6.28, 6.28, .09, .126, -3.16, 3.16);
    turn(courtFrame, 'arcade', 3.1, 0, [[0,.12],[.93,.12],[.93,.19],[.61,.19],[.61,.78],[.7,.8],[.7,.93],[.45,.93],[.45,.2]], 24);
    turn(courtFrame, 'cornice', 3.1, 0, [[.71,.9],[.73,.92],[.73,.98],[.44,.98],[.44,.91]], 32);
    turn(courtFrame, 'dark', 3.1, 0, [[.46,.22],[0,.22]], 24);
    const shaft = [[.16,plinth],[.16,.54],[.126,.57],[.14,.59],[.14,.625],[.10,.65],
      [.092,2.05],[.12,2.065],[.12,2.10],[.10,2.12],[.16,2.31],[.175,2.34],[.175,2.37]];
    function capital(frame, x, z) {
      turn(frame, 'shaft', x, z, shaft.slice(6), 12);
      for (let k = 0; k < 6; k++) {
        const angle = k * Math.PI / 3;
        const leaf = new T.SphereGeometry(.047, 6, 4).scale(1, 2.1, 1);
        add('cloister', 'marbleGrey', leaf, at(x + .129 * Math.cos(angle), 2.23, z + .129 * Math.sin(angle)), frame);
      }
    }
    function column(frame, x, z) {
      turn(frame, 'shaft', x, z, shaft.slice(0, 7), 12);
      capital(frame, x, z);
    }
    supports.forEach((start, i) => {
      const delta = supports[(i + 1) % 4].clone().sub(start);
      const len = delta.length(), count = clo.pairs[i] + 1, step = len / count;
      const frame = at(start.x, start.y, start.z, -Math.atan2(delta.z, delta.x));
      const slab = (key, a, b, low, high, r) => cb(frame, key, a, b, low, high, -r, r);
      // Five shafts under six capital units at each corner (FOSCA).
      for (const [x, z] of [[0,0],[-.2,-.2],[.2,-.2],[.2,.2],[-.2,.2]]) turn(frame, 'shaft', x, z, shaft.slice(0, 7), 12);
      for (const x of [-.25, 0, .25]) for (const z of [-.18, .18]) capital(frame, x, z);
      slab('marbleGrey', -.38, .38, 2.37, spring, .38);
      slab('arcade', -offset, offset, spring, crown, offset);
      for (let j = 1; j < count; j++) {
        const x = j * step;
        for (const z of [-.164, .164]) column(frame, x, z);
        slab('marbleGrey', x - .19, x + .19, 2.37, spring, .335);
        slab('shaft', x - .17, x + .17, spring - .055, spring, .35);
      }
      for (let j = 0; j < count; j++) {
        const a = j * step, b = a + step;
        const entry = i === 3 && j === 3;
        const left = j ? a : -offset, right = j + 1 === count ? b + offset : b;
        if (entry) {
          slab('paving', a, b, .09, .2, .46);
          for (const x of [a, b]) slab('arcade', x - .16, x + .16, .08, plinth, .34);
        } else {
          slab('arcade', left, right, .06, plinth - .08, .32);
          slab('cornice', left, right, plinth - .08, plinth, .35);
        }
        // A shallow point where the two arcs meet, with a recessed inner order.
        for (const inner of [false, true]) {
          const x0 = a + (j ? 0 : offset), x1 = b - (j + 1 === count ? offset : 0);
          const mid = (x0 + x1) / 2, r = (x1 - x0) / 2 - (inner ? .12 : .064);
          const depth = inner ? .42 : thickness;
          const shape = new T.Shape();
          shape.moveTo(x0, spring);
          shape.lineTo(mid - r, spring);
          shape.quadraticCurveTo(mid - r, spring + r * .86, mid, spring + r * 1.27);
          shape.quadraticCurveTo(mid + r, spring + r * .86, mid + r, spring);
          shape.lineTo(x1, spring);
          shape.lineTo(x1, inner ? spring + .69 : crown);
          shape.lineTo(x0, inner ? spring + .69 : crown);
          shape.closePath();
          add('cloister', inner ? 'cornice' : 'arcade', new T.ExtrudeGeometry(shape,
            { depth, bevelEnabled: false, curveSegments: 6 }), at(0, 0, -depth / 2), frame);
        }
        const piece = (right - left) / 4;
        for (let k = 0; k < 4; k++) {
          slab('arcade', left + k * piece, left + (k + 1) * piece, crown, crown + .02 + rnd() * .13, offset - rnd() * .055);
        }
      }
      slab('cornice', -.34, len + .34, crown - .58, crown - .48, .35);
      slab('arcade', -.36, len + .36, crown - .49, crown - .43, .37);
    });

    // ================================================================ Casa di Colombo (present house)
    const H = D.house, HW = H.footprintRectangle[1], HL = H.footprintRectangle[0], HT = H.height;
    const houseFrame = new T.Matrix4().makeRotationY(PLAN.houseYaw).setPosition(H.position.x, Y(H.base), H.position.z);
    const zf = HL / 2, O = HOUSE_OPEN;
    const hb = (key, x0, x1, yb, yt, z0, z1, uv) => box('house', key, x0, x1, yb, yt, z0, z1, houseFrame, uv);
    const flat = (key, pts, holes, z, ry) => {
      const shp = shapeOf(pts); (holes || []).forEach(h => shp.holes.push(new T.Path(h.map(p => new T.Vector2(p[0], p[1])))));
      add('house', key, new T.ShapeGeometry(shp, 1), at(0, 0, z, ry || 0), houseFrame);
    };
    const rect = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
    const panelTop = segmental(O.panel.a0, O.panel.a1, O.panel.spring, O.panel.rise, 0, 12);
    const panelPts = [[O.panel.a0, 0], [O.panel.a1, 0]].concat(panelTop.slice().reverse());
    // front (street) wall with the arched recess and the two windows cut out
    flat('house', rect(-HW / 2, HW / 2, -.35, HT), [panelPts, rect(O.win1.a0, O.win1.a1, O.win1.y0, O.win1.y1), rect(O.win2.a0, O.win2.a1, O.win2.y0, O.win2.y1)], zf);
    // other walls are plain (rear and side openings are not documented)
    flat('house', rect(-HW / 2, HW / 2, -.35, HT), null, -zf, Math.PI);
    hb('house', -HW / 2, -HW / 2 + .02, -.35, HT, -zf, zf);
    box('houseSide', 'house', HW / 2 - .02, HW / 2, -.35, HT, -zf, zf, houseFrame);
    // roof form unknown: flat neutral cap at the CTC top
    hb('roof', -HW / 2 + .02, HW / 2 - .02, HT - .06, HT, -zf + .02, zf - .02);
    // recessed plastered panel under a segmental brick arch, with the two closed dark doors
    const pz = zf - .08;
    const ent = O.entrance, shp = O.shop;
    flat('plaster', panelPts, [rect(ent.a0, ent.a1, ent.y0, ent.y1), rect(shp.a0, shp.a1, shp.y0, shp.y1)], pz);
    const reveal = (pts, z0, z1, key) => {
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        if (p[1] < .01 && q[1] < .01) continue;              // no reveal along the ground
        const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
        const n = [-dy / l, dx / l, 0];
        quad(bucket('house', key), [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], n, n, n, n, [0, 0], [l, 0], [l, .2], [0, .2]);
      }
    };
    // reveals are pushed in house-local coordinates, then the bucket slice is transformed below
    const local0 = {};
    const markLocal = key => { local0[key] = local0[key] || []; local0[key].push(bucket('house', key).p.length); };
    const endLocal = key => { local0[key].push(bucket('house', key).p.length); };
    const revealLocal = (pts, z0, z1, key, ccw) => { markLocal(key); reveal(ccw ? pts : pts.slice().reverse(), z0, z1, key); endLocal(key); };
    revealLocal(panelPts, zf, pz, 'plaster', true);
    for (const o of [ent, shp]) revealLocal(rect(o.a0, o.a1, o.y0, o.y1), pz, zf - .2, 'plaster', true);
    for (const o of [O.win1, O.win2]) revealLocal(rect(o.a0, o.a1, o.y0, o.y1), zf, zf - .22, 'house', true);
    // door leaves, transom grille, stone surrounds
    hb('door', ent.a0, ent.a1, ent.y0, ent.door, zf - .2, zf - .18);
    hb('glass', ent.a0, ent.a1, ent.door, ent.y1, zf - .2, zf - .19);
    for (let i = 1; i < 5; i++) { const x = ent.a0 + (ent.a1 - ent.a0) * i / 5; hb('metal', x - .015, x + .015, ent.door, ent.y1, zf - .19, zf - .16); }
    hb('frame', ent.a0, ent.a1, ent.door - .03, ent.door + .05, zf - .2, zf - .15);
    hb('door', shp.a0, (shp.a0 + shp.a1) / 2 - .01, shp.y0, shp.y1, zf - .2, zf - .18);
    hb('door', (shp.a0 + shp.a1) / 2 + .01, shp.a1, shp.y0, shp.y1, zf - .2, zf - .18);
    for (const o of [ent, shp]) {
      hb('trim', o.a0 - .12, o.a0, o.y0, o.y1 + .12, pz, pz + .04);
      hb('trim', o.a1, o.a1 + .12, o.y0, o.y1 + .12, pz, pz + .04);
      hb('trim', o.a0 - .12, o.a1 + .12, o.y1, o.y1 + .12, pz, pz + .04);
      hb('trim', o.a0 - .14, o.a1 + .14, -.02, o.y0, pz - .1, zf + .06);   // threshold
    }
    // windows: dark frames, mullion and transoms, sill on a moulded string course
    for (const o of [O.win1, O.win2]) {
      const b = .06, zg = zf - .2;
      hb('glass', o.a0, o.a1, o.y0, o.y1, zg - .01, zg);
      hb('frame', o.a0, o.a1, o.y0, o.y0 + b, zg, zg + .05); hb('frame', o.a0, o.a1, o.y1 - b, o.y1, zg, zg + .05);
      hb('frame', o.a0, o.a0 + b, o.y0, o.y1, zg, zg + .05); hb('frame', o.a1 - b, o.a1, o.y0, o.y1, zg, zg + .05);
      const xm = (o.a0 + o.a1) / 2; hb('frame', xm - .03, xm + .03, o.y0, o.y1, zg, zg + .06);
      for (let r = 1; r < 3; r++) { const y = o.y0 + (o.y1 - o.y0) * r / 3; hb('frame', o.a0, o.a1, y - .02, y + .02, zg + .01, zg + .05); }
    }
    hb('trim', -HW / 2 + .2, 1.35, 4.70, 4.90, zf, zf + .12);
    hb('trim', -HW / 2 + .2, 1.35, 4.66, 4.72, zf, zf + .07);
    // segmental brick arch over the recess
    const archInner = segmental(O.panel.a0, O.panel.a1, O.panel.spring, O.panel.rise, 0, 33);
    const archOuter = segmental(O.panel.a0, O.panel.a1, O.panel.spring, O.panel.rise, .3, 33);
    for (let i = 0; i < 33; i++) {
      const brick = [archInner[i], archInner[i+1], archOuter[i+1], archOuter[i]];
      flat('houseBrick', brick, null, zf + .012 + rnd() * .01);
      flat('trim', [archInner[i], [archInner[i][0]+.014,archInner[i][1]], [archOuter[i][0]+.014,archOuter[i][1]], archOuter[i]], null, zf + .025);
    }
    // brick corner pier, stepped, on the right of the front
    hb('brick', 1.82, HW / 2 + .04, -.35, 3.85, zf - .5, zf + .1);
    hb('brick', 1.98, HW / 2 + .04, 3.85, 4.35, zf - .5, zf + .05);
    // Latin plaque and carved crest above the windows
    hb('plaque', -1.45, .90, 7.0, 7.7, zf, zf + .07, 'keep');
    for (const y of [6.93, 7.7]) hb('trim', -1.55, 1, y, y + .07, zf, zf + .14);
    for (const x of [-1.49, .94]) hb('marbleGrey', x - .04, x + .04, 7, 7.7, zf, zf + .12);
    for (const x of [-.32, .42]) {
      const vent = new T.TorusGeometry(.076, .017, 6, 16).scale(1.45, 1, 1);
      add('house', 'metal', vent, at(x, 2.71, zf - .158), houseFrame);
      hb('frame', x - .012, x + .012, 2.63, 2.79, zf - .17, zf - .148);
    }
    // The two façade flags hang from brackets below the window sill.
    for (const [x, key] of [[-1.62, 'flag'], [.97, 'italy']]) {
      const pole = new T.CylinderGeometry(.022, .034, 3.08, 8).rotateX(.25);
      add('house', 'frame', pole, at(x, 5.72, zf + .45), houseFrame);
      const cloth = new T.PlaneGeometry(.65, 1.68, 12, 6), pos = cloth.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const t = pos.getX(i) + .325, y = pos.getY(i);
        pos.setXYZ(i, .56 * t + .055 * Math.sin(17 * t + y), y - t * .62, .54 * t + .24 * y);
      }
      cloth.computeVertexNormals();
      add('house', key, cloth, at(x, 6.31, zf + .61), houseFrame, 'keep');
    }
    const shield = [[-.28, 0], [-.28, .38], [-.14, .52], [.14, .52], [.28, .38], [.28, 0], [0, -.16]].map(p => [p[0] - .275, p[1] + 7.88]);
    add('house', 'marble', new T.ExtrudeGeometry(shapeOf(shield), { depth: .1, bevelEnabled: false }), at(0, 0, zf), houseFrame);
    // ivy (present-day planting) over the top, the left corner and the right shoulder
    const ivy = (x, y, z, r, part = 'house') => add(part, rnd() < .5 ? 'ivy' : 'ivyDark', new T.IcosahedronGeometry(r, 0),
      new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rnd() * 3, rnd() * 3, rnd() * 3)), V(1, .65, 1)), houseFrame);
    for (let i = 0; i < 120; i++) ivy(-HW / 2 + rnd() * HW, HT - .25 + rnd() * .4, zf + rnd() * .2, .09 + rnd() * .15);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 90; i++) ivy(side * (HW / 2 - rnd() * .18), HT - rnd() * 4.3, zf - rnd() * .34, .08 + rnd() * .16);
      for (let i = 0; i < 85; i++) {
        const z = -zf + rnd() * HL, drop = .7 + 1.8 * rnd();
        for (let j = 0; j < drop; j += .19) {
          ivy(side * (HW / 2 + rnd() * .1), HT - j, z + rnd() * .2, .1 + .13 * rnd(), side > 0 ? 'houseSide' : 'house');
        }
      }
    }

    // ---------------------------------------------------------------- finish: transform local slices, build meshes
    // house reveals were pushed in house-local coordinates; move those vertices to the world frame
    const nm = new T.Matrix3().getNormalMatrix(houseFrame), tv = new T.Vector3();
    for (const key of Object.keys(local0)) {
      const bk = bucket('house', key), r = local0[key];
      for (let k = 0; k < r.length; k += 2) for (let i = r[k]; i < r[k + 1]; i += 3) {
        tv.set(bk.p[i], bk.p[i + 1], bk.p[i + 2]).applyMatrix4(houseFrame); bk.p[i] = tv.x; bk.p[i + 1] = tv.y; bk.p[i + 2] = tv.z;
        tv.set(bk.n[i], bk.n[i + 1], bk.n[i + 2]).applyMatrix3(nm).normalize(); bk.n[i] = tv.x; bk.n[i + 1] = tv.y; bk.n[i + 2] = tv.z;
      }
    }
    const group = new T.Group(); group.name = 'porta-soprana-object';
    const parts = { towers: new T.Group(), gate: new T.Group(), house: new T.Group(), houseSide: new T.Group(), cloister: new T.Group() };
    Object.keys(parts).forEach(k => { parts[k].name = k; group.add(parts[k]); });
    parts.house.add(parts.houseSide);
    let tris = 0;
    for (const id of Object.keys(buckets)) {
      const bk = buckets[id]; if (!bk.p.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(bk.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(bk.n, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(bk.u, 2));
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g, mats[bk.key]);
      mesh.name = bk.part + ':' + bk.key;
      mesh.userData.keep = true;                // already merged per part and material
      mesh.userData.part = bk.part;
      parts[bk.part].add(mesh);
      tris += bk.p.length / 9;
    }

    // ---------------------------------------------------------------- pins, anchors, metadata
    const gp = (a, y, b) => V(a, y, b).applyMatrix4(gateFrame);
    const hp = (x, y, z) => V(x, y, z).applyMatrix4(houseFrame);
    const pc = PLAN.northTower.c, ps = PLAN.southTower.c;
    const pins = {
      northTower: V(pc[0] + PLAN.northTower.r + .3, Y(D.northTower.base) + 12, pc[1]),
      southTower: V(ps[0] + PLAN.southTower.r + .3, Y(D.southTower.base) + 12, ps[1]),
      gate: gp(hd + .3, FLOOR + EST.outerApex + .8, 0),
      house: hp(0, 4.4, zf + .3),
      cloister: center.clone().setY(center.y + crown)
    };
    const anchors = {
      arcade, well,
      outerArch: gp(hd + .1, impO, 0),
      innerPorch: gp(pa0 - .1, impI, 0),
      inscriptionNorth: gp((ins.a[0] + ins.a[1]) / 2, FLOOR + (ins.y[0] + ins.y[1]) / 2, -s + .05),
      inscriptionSouth: gp((ins.a[0] + ins.a[1]) / 2, FLOOR + (ins.y[0] + ins.y[1]) / 2, s - .05),
      shrine: gp(aFace - .12, FLOOR + sh.y0 + sh.h / 2, sh.b),
      battlementsNorth: V(pc[0] + PLAN.northTower.r, Y(D.northTower.top) - .6, pc[1]),
      battlementsSouth: V(ps[0] + PLAN.southTower.r, Y(D.southTower.top) - .6, ps[1]),
      curtainBattlements: gp(hd + .2, Y(EST.blockTop) - .6, .67),
      housePlaque: hp(-.275, 7.35, zf + .1),
      houseDoors: hp(-.5, 1.7, zf + .1),
      passageFloor: gp(0, FLOOR, 0)
    };
    const pinFacts = {
      northTower: ['gate_towers', 'tower_level_n', 'tower_base_n', 'battlements'],
      southTower: ['gate_towers', 'tower_level_s', 'tower_base_s', 'battlements'],
      gate: ['gate_period', 'gate_arch', 'gate_inscriptions', 'gate_opening'],
      house: ['house_family', 'house_birthplace', 'house_fabric', 'house_footprint', 'house_height', 'house_plaque'],
      cloister: ['cloister']
    };
    const meta = {
      datumY0: y0,
      frame: F.frame.axes,
      measured: {
        northTower: { source: D.northTower.source, base: D.northTower.base, top: D.northTower.top, plan: 'CTC UN_VOL 1003 (arc fitted r ' + PLAN.northTower.r + ')' },
        southTower: { source: D.southTower.source, base: D.southTower.base, top: D.southTower.top, plan: 'CTC UN_VOL 956 (arc fitted r ' + PLAN.southTower.r + ')' },
        gateBlock: { source: 'ctc_UN_VOL_984_980_971', top: EST.blockTop, passageMouth: 3.11, passageDepth: 4.11 },
        house: { source: H.source, base: H.base, top: H.base + HT, rectangle: H.footprintRectangle, position: H.position }
      },
      estimated: [
        { id: 'cloister_section', parts: ['cloister'], value: clo.estimated, basis: 'FOSCA support counts; section, capitals, garden and well estimated from photographs.' },
        { id: 'gate_opening', parts: ['gate_passage'], value: { clearWidth: 2 * s, outerImpost: EST.outerImpost, outerApex: EST.outerApex, innerImpost: EST.innerImpost, innerApex: EST.innerImpost + s },
          basis: 'Width = CTC UN_VOL 980 mouth (3.11 m). Heights above the DTM floor from the width : height ratio (about 1 : 3) of the museum and Commons photographs. Not the 5 × 9.5 m low-authority claim.' },
        { id: 'passage_profile', parts: ['gate_passage'], basis: 'Pointed vault through the block as seen through the outer arch in the museum photograph; the round arch belongs to the city-side porch. The vault section is not published.' },
        { id: 'passage_floor', value: EST.floor, basis: 'Comune 1 m LiDAR DTM sample at the gate node.' },
        { id: 'porch', parts: ['gate_passage'], value: { depth: EST.porchDepth, halfWidth: EST.porchHalf, top: EST.porchTop }, basis: 'Projecting porch with reused unequal columns (FOSCA); dimensions and capital forms are illustrative.' },
        { id: 'inscription_position', parts: ['gate_passage'], value: EST.inscriptions, basis: 'Inner sides of the passage (Musei di Genova); slab size and height from one museum photograph; lettering is abstract.' },
        { id: 'battlements', parts: ['battlements'], value: { merlonHeight: EST.merlonH, towerPitch: EST.merlonPitch, towerMerlonWidth: EST.merlonW, curtainMerlons: 4 }, basis: 'Reconstructed (1882–1935); drawn from present photographs, CTC tops taken as merlon tops.' },
        { id: 'tower_bands', parts: ['north_tower', 'south_tower'], value: { lowerFrieze: EST.towerLowerFrieze, midCourseBelowTop: EST.towerMidCourse, topFrieze: EST.towerTopFrieze }, basis: 'Photo proportions scaled from the CTC tower diameter.' },
        { id: 'tower_openings', parts: ['north_tower', 'south_tower'], value: { slits: 'scattered on the round faces', cityWindows: EST.cityWindows }, basis: 'FOSCA describes small slits outside and two superimposed pointed windows on each city face; positions and sizes are estimates.' },
        { id: 'walkway', value: EST.walk, basis: 'Curtain walk and city-side parapet are not documented; set behind the outer parapet.' },
        { id: 'painted_shrine_position', parts: ['painted_shrine'], value: { onFace: 'north tower, city side', bFromGateAxis: EST.shrine.b, bottomAboveFloor: EST.shrine.y0 }, basis: 'The museum and FOSCA do not give the wall position; placed beside the porch as in the museum photograph.' },
        { id: 'house_openings', parts: ['house'], value: HOUSE_OPEN, basis: 'Read from the museum and Commons façade photographs; identical to js/interior.js.' },
        { id: 'house_roof', parts: ['house'], basis: 'Roof form unknown (RESEARCH.md gap): flat neutral cap at the CTC top.' },
        { id: 'house_rear_and_sides', parts: ['house'], basis: 'Rear and side elevations not documented: plain walls, no openings.' },
        { id: 'ivy_and_flags', basis: 'Present-day planting and flags, shown approximately.' }
      ],
      omitted: ['medieval/restored stone boundary (not established; one masonry texture per element)', 'tower interiors and stairs', 'the original Grifo painting inside the tower entrance room', 'individual carved scenes on the capitals'],
      conflicts: ['CTC UN_VOL 980 base 32.643 would give a 2.9 m clear height over the DTM floor; the photographs show columns over 5 m, so it is not used as the arch height.'],
      triangles: Math.round(tris)
    };
    group.userData = { keep: true, kind: 'present_restored_exterior', meta, pinFacts };
    if (scene) scene.add(group);

    function setHouseShell(visible) { parts.house.visible = visible !== false; }
    function dispose() {
      if (group.parent) group.parent.remove(group);
      group.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
      Object.values(mats).forEach(m => m.dispose());
      textures.forEach(t => t.dispose());
    }
    return { group, pins, anchors, parts, meta, pinFacts, setHouseShell, dressStone, dispose };
  };
})(PortaSoprana, THREE);
