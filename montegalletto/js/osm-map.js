'use strict';
/* Flat OpenStreetMap City Map for Genoa's Vertical Transit Amphitheatre (zero tokens, zero external libs).
   Used for the 4 city-scale stops: web (Stop 8), h1886 (Stop 9), h1976 (Stop 11), today (Stop 14).
   Features crisp OSM slippy tiles, drag-to-pan, wheel/pinch zoom, smooth stop transitions,
   always-on-top SVG transit routes + animated shuttles, and live bilingual EN / IT callouts. */
(function () {
  const TILE_SIZE = 256;
  const MIN_ZOOM = 13.5, MAX_ZOOM = 17.5;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Exact OpenStreetMap WGS84 coordinates (lon, lat) for Genoa's 5 vertical transit lines
  const LINES = {
    mg: {
      color: '#c82032',
      light: '#f04252',
      width: 6.5,
      pts: [
        [8.92373, 44.41645], // Via Balbi 38r lower portal
        [8.92440, 44.41785], // Horizontal rock bore under Monte Galletto
        [8.92497, 44.41871]  // Corso Dogali / Castello d'Albertis upper exit (+69.33 m shaft)
      ],
      speed: 0.18,
      shaft: [8.92497, 44.41871]
    },
    sa: {
      color: '#1b8a9f',
      light: '#2cb3cc',
      width: 5,
      pts: [
        [8.93515, 44.41167], // Piazza Portello (OSM way/22690822)
        [8.93679, 44.41347],
        [8.93757, 44.41430]  // Via Bertani / Corso Magenta
      ],
      speed: 0.14
    },
    zr: {
      color: '#d4820a',
      light: '#f2a52c',
      width: 5,
      pts: [
        [8.93060, 44.41346], // Largo della Zecca (OSM rel/2670894)
        [8.93170, 44.41677], // Carbonara
        [8.93179, 44.41991], // San Nicola
        [8.93282, 44.42151], // Madonnetta
        [8.93432, 44.42235], // Via Preve
        [8.93565, 44.42300], // San Simone
        [8.93769, 44.42407]  // Righi (1,428 m)
      ],
      speed: 0.09
    },
    cl: {
      color: '#238c4e',
      light: '#37b56b',
      width: 5,
      pts: [
        [8.93440, 44.41188], // Piazza Portello tunnel entrance
        [8.93337, 44.41236]  // Spianata Castelletto / Belvedere Montaldo (OSM node/267315335)
      ],
      speed: 0.19
    },
    gr: {
      color: '#7348be',
      light: '#946be0',
      width: 5,
      pts: [
        [8.91772, 44.41733], // Principe / Via del Lagaccio (OSM rel/2581231)
        [8.91732, 44.41816], // Salita San Rocco
        [8.91663, 44.41997], // Centurione
        [8.91665, 44.42083], // Bari
        [8.91594, 44.42235], // Cambiaso
        [8.91517, 44.42365], // Salita Granarolo
        [8.91416, 44.42437], // Chiassaiuola
        [8.91236, 44.42599]  // Granarolo (1,130 m)
      ],
      speed: 0.10
    }
  };

  // Framing presets (center lon, lat, Web Mercator zoom) — optically centered right of #panel
  const POSES = {
    web:   { lon: 8.9258, lat: 44.4182, zoom: 14.85 },
    h1886: { lon: 8.9312, lat: 44.4175, zoom: 15.05 },
    h1976: { lon: 8.9258, lat: 44.4186, zoom: 14.85 },
    today: { lon: 8.9225, lat: 44.4182, zoom: 15.75 }
  };

  // Bilingual callouts per city stop (every visible line clearly labeled, non-overlapping)
  const LABEL_DEFS = [
    // Stop 8: Vertical web (all 5 lines)
    { set: 'web',   key: 'map_montegalletto', lon: 8.92497, lat: 44.41871, dx: -24, dy: -36 },
    { set: 'web',   key: 'map_righi',         lon: 8.93769, lat: 44.42407, dx: -26, dy: -26 },
    { set: 'web',   key: 'map_castelletto',   lon: 8.93337, lat: 44.41236, dx: 20,  dy: 36  },
    { set: 'web',   key: 'map_santanna',      lon: 8.93757, lat: 44.41430, dx: 22,  dy: -24 },
    { set: 'web',   key: 'map_granarolo',     lon: 8.91236, lat: 44.42599, dx: 24,  dy: -16 },
    { set: 'web',   key: 'map_porto',         lon: 8.92520, lat: 44.40960, dx: -24, dy: 24  },
    // Stop 9: 1886–1909
    { set: 'h1886', key: 'map_castello',      lon: 8.92465, lat: 44.41855, dx: 24,  dy: -32 },
    { set: 'h1886', key: 'map_santanna',      lon: 8.93757, lat: 44.41430, dx: -22, dy: -28 },
    { set: 'h1886', key: 'map_righi',         lon: 8.93282, lat: 44.42151, dx: -24, dy: -24 },
    // Stop 11: 1963–1976
    { set: 'h1976', key: 'map_montegalletto', lon: 8.92497, lat: 44.41871, dx: 24,  dy: -32 },
    { set: 'h1976', key: 'map_castelletto',   lon: 8.93337, lat: 44.41236, dx: -24, dy: 26  },
    { set: 'h1976', key: 'map_granarolo',     lon: 8.91236, lat: 44.42599, dx: 24,  dy: -16 },
    { set: 'h1976', key: 'map_righi',         lon: 8.93769, lat: 44.42407, dx: -26, dy: -26 },
    // Stop 14: Today (close-up on Montegalletto + Castello d'Albertis + Granarolo)
    { set: 'today', key: 'map_montegalletto', lon: 8.92497, lat: 44.41871, dx: 28,  dy: -36 },
    { set: 'today', key: 'map_castello',      lon: 8.92445, lat: 44.41855, dx: 26,  dy: 26  },
    { set: 'today', key: 'map_principe',      lon: 8.92190, lat: 44.41700, dx: 24,  dy: 32  },
    { set: 'today', key: 'map_granarolo',     lon: 8.91663, lat: 44.41997, dx: 24,  dy: -24 }
  ];

  // Standard Web Mercator projection helpers
  function lonToX(lon, z) {
    return ((lon + 180) / 360) * TILE_SIZE * Math.pow(2, z);
  }
  function latToY(lat, z) {
    const rad = lat * Math.PI / 180;
    return (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) * 0.5 * TILE_SIZE * Math.pow(2, z);
  }
  function xToLon(wx, z) {
    return (wx / (TILE_SIZE * Math.pow(2, z))) * 360 - 180;
  }
  function yToLat(wy, z) {
    const n = Math.PI - (2 * Math.PI * wy) / (TILE_SIZE * Math.pow(2, z));
    return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  }

  function svgEl(tag, attrs, parent) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(el);
    return el;
  }

  function sampleLonLat(pts, u) {
    const segs = pts.length - 1;
    const f = Math.max(0, Math.min(0.9999, u)) * segs;
    const i = Math.floor(f), t = f - i;
    const a = pts[i], b = pts[i + 1];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  MG.buildOsmMap = function (container) {
    if (!container) return null;

    // Build internal DOM: tile layer + always-on-top SVG vector overlay + OSM attribution
    const tileLayer = document.createElement('div');
    tileLayer.className = 'osm-tiles';
    const svg = svgEl('svg', { class: 'osm-svg', 'aria-hidden': 'true' });
    const attrib = document.createElement('div');
    attrib.className = 'osm-attrib';
    attrib.innerHTML = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';
    container.append(tileLayer, svg, attrib);

    // State
    let active = false;
    let currentStopId = 'web';
    let currentCfg = { era: 2026, show: ['mg', 'sa', 'zr', 'cl', 'gr'], dots: true };
    let simT = 0;

    // Camera state (lon, lat, zoom) + smooth tween
    let lon = POSES.web.lon, lat = POSES.web.lat, zoom = POSES.web.zoom;
    let fromLon = lon, fromLat = lat, fromZoom = zoom;
    let toLon = lon, toLat = lat, toZoom = zoom;
    let tween = 1, userMoved = false;

    const tileCache = new Map(); // "z/x/y" -> HTMLImageElement
    const labels = [];
    const svgRoutes = {};

    // Build SVG elements for every Genoa vertical transit line (always rendered ON TOP of OSM tiles!)
    Object.keys(LINES).forEach((id) => {
      const def = LINES[id];
      const g = svgEl('g', { 'data-line': id }, svg);
      // Dark outer casing for crisp legibility over busy street maps
      const casing = svgEl('polyline', {
        fill: 'none',
        stroke: '#17232c',
        'stroke-opacity': '0.88',
        'stroke-width': def.width + 4,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      }, g);
      // White inner halo for editorial transit-map contrast
      const halo = svgEl('polyline', {
        fill: 'none',
        stroke: '#f6f3eb',
        'stroke-opacity': '0.92',
        'stroke-width': def.width + 2,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      }, g);
      // Main coloured route stroke
      const stroke = svgEl('polyline', {
        fill: 'none',
        stroke: def.color,
        'stroke-width': def.width,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      }, g);

      // Subtle animated inner highlight dash for Montegalletto's underground horizontal bore
      const boreDash = id === 'mg' ? svgEl('polyline', {
        fill: 'none',
        stroke: '#ffd5c2',
        'stroke-width': 2.2,
        'stroke-dasharray': '5 6',
        'stroke-linecap': 'round'
      }, g) : null;

      // Endpoint station markers
      const endA = svgEl('circle', { r: id === 'mg' ? 6.5 : 5, fill: def.light, stroke: '#ffffff', 'stroke-width': 2.2 }, g);
      const endB = svgEl('circle', { r: id === 'mg' ? 7.5 : 5, fill: def.light, stroke: '#ffffff', 'stroke-width': 2.2 }, g);

      // Concentric shaft ring at Castello d'Albertis upper vertical shaft
      const shaftRing = def.shaft ? svgEl('circle', {
        r: 12,
        fill: 'none',
        stroke: def.color,
        'stroke-width': 2.2,
        'stroke-dasharray': '3 3'
      }, g) : null;

      // Animated moving shuttle marker
      const dot = svgEl('circle', {
        r: id === 'mg' ? 7.5 : 5.5,
        fill: id === 'mg' ? '#ff8833' : '#ffffff',
        stroke: '#17232c',
        'stroke-width': 2.4
      }, g);

      svgRoutes[id] = { g, def, casing, halo, stroke, boreDash, endA, endB, shaftRing, dot };
    });

    // Register bilingual DOM callouts upfront so MG.refreshLabels() translates them live
    LABEL_DEFS.forEach((d) => {
      const el = document.createElement('div');
      el.className = 'lab';
      el.innerHTML = '<svg width="2" height="2"><line x1="0" y1="0" x2="' + d.dx + '" y2="' + d.dy + '"/></svg><i></i><span></span>';
      const chip = el.querySelector('span');
      const line = el.querySelector('line');
      chip.textContent = MG.tLabel(d.key);
      document.getElementById('labels').appendChild(el);
      const L = { scene: 'osm-map', set: d.set, key: d.key, lon: d.lon, lat: d.lat, el, chip, line, dx: d.dx, dy: d.dy, on: false };
      labels.push(L);
      MG.labels.push(L);
    });

    // Compute optical center of the unobstructed right stage beside #panel
    function stageCenter(w, h) {
      const wide = w > 860;
      const panelW = wide ? 416 : 0;
      const barH = wide ? 92 : 0;
      return {
        cx: wide ? panelW + (w - panelW) * 0.5 : w * 0.5,
        cy: wide ? (h - barH) * 0.5 : h * 0.5
      };
    }

    function project(pLon, pLat, w, h) {
      const { cx, cy } = stageCenter(w, h);
      const wx0 = lonToX(lon, zoom), wy0 = latToY(lat, zoom);
      return [
        cx + (lonToX(pLon, zoom) - wx0),
        cy + (latToY(pLat, zoom) - wy0)
      ];
    }

    // Drag-to-pan + wheel/pinch zoom directly on #osm
    const ptrs = new Map();
    let pinchDist = 0;

    container.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a')) return;
      container.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      container.classList.add('drag');
      userMoved = true;
      if (ptrs.size === 2) {
        const [a, b] = Array.from(ptrs.values());
        pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      }
    });

    container.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return;
      const prev = ptrs.get(e.pointerId);
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (ptrs.size === 1) {
        const wx = lonToX(lon, zoom) - dx;
        const wy = latToY(lat, zoom) - dy;
        lon = MG.clamp(xToLon(wx, zoom), 8.84, 9.02);
        lat = MG.clamp(yToLat(wy, zoom), 44.36, 44.47);
      } else if (ptrs.size === 2) {
        const [a, b] = Array.from(ptrs.values());
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist > 0) zoom = MG.clamp(zoom + Math.log2(d / pinchDist), MIN_ZOOM, MAX_ZOOM);
        pinchDist = d;
      }
    });

    const endPtr = (e) => {
      ptrs.delete(e.pointerId);
      if (ptrs.size === 0) container.classList.remove('drag');
    };
    container.addEventListener('pointerup', endPtr);
    container.addEventListener('pointercancel', endPtr);

    container.addEventListener('wheel', (e) => {
      e.preventDefault();
      userMoved = true;
      const r = container.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      const { cx, cy } = stageCenter(r.width, r.height);
      // Zoom smoothly around cursor position
      const wxBefore = lonToX(lon, zoom) + (mx - cx);
      const wyBefore = latToY(lat, zoom) + (my - cy);
      const mLon = xToLon(wxBefore, zoom), mLat = yToLat(wyBefore, zoom);
      const nextZoom = MG.clamp(zoom - e.deltaY * 0.0018, MIN_ZOOM, MAX_ZOOM);
      const wxAfter = lonToX(mLon, nextZoom) - (mx - cx);
      const wyAfter = latToY(mLat, nextZoom) - (my - cy);
      zoom = nextZoom;
      lon = MG.clamp(xToLon(wxAfter, zoom), 8.84, 9.02);
      lat = MG.clamp(yToLat(wyAfter, zoom), 44.36, 44.47);
    }, { passive: false });

    function setGoal(stopId, instant) {
      const p = POSES[stopId] || POSES.web;
      fromLon = lon; fromLat = lat; fromZoom = zoom;
      toLon = p.lon; toLat = p.lat; toZoom = p.zoom;
      userMoved = false;
      if (instant) { lon = toLon; lat = toLat; zoom = toZoom; tween = 1; }
      else tween = 0;
    }

    function setLabelsForStop(stopId) {
      for (let i = 0; i < labels.length; i++) {
        const L = labels[i];
        L.on = active && (L.set === stopId);
        if (!L.on) L.el.style.display = 'none';
      }
    }

    function renderTiles(w, h) {
      const tileZ = Math.max(13, Math.min(18, Math.round(zoom)));
      const scale = Math.pow(2, zoom - tileZ);
      const tilePx = TILE_SIZE * scale;
      const { cx, cy } = stageCenter(w, h);
      const wx0 = lonToX(lon, tileZ);
      const wy0 = latToY(lat, tileZ);

      const minX = w > 860 ? 390 : 0;
      const minTx = Math.floor((wx0 + (minX - cx) / scale) / TILE_SIZE);
      const maxTx = Math.floor((wx0 + (w - cx) / scale) / TILE_SIZE);
      const minTy = Math.floor((wy0 - cy / scale) / TILE_SIZE);
      const maxTy = Math.floor((wy0 + (h - cy) / scale) / TILE_SIZE);
      const maxN = Math.pow(2, tileZ);

      const needed = new Set();
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (tx < 0 || tx >= maxN) continue;
        for (let ty = minTy; ty <= maxTy; ty++) {
          if (ty < 0 || ty >= maxN) continue;
          const key = tileZ + '/' + tx + '/' + ty;
          needed.add(key);
          let img = tileCache.get(key);
          if (!img) {
            img = document.createElement('img');
            img.alt = '';
            img.decoding = 'async';
            img.draggable = false;
            img.src = 'https://tile.openstreetmap.org/' + key + '.png';
            tileLayer.appendChild(img);
            tileCache.set(key, img);
          }
          const left = cx + (tx * TILE_SIZE - wx0) * scale;
          const top = cy + (ty * TILE_SIZE - wy0) * scale;
          img.style.width = (tilePx + 0.6).toFixed(2) + 'px';
          img.style.height = (tilePx + 0.6).toFixed(2) + 'px';
          img.style.transform = 'translate3d(' + left.toFixed(2) + 'px,' + top.toFixed(2) + 'px,0)';
          img.style.display = 'block';
        }
      }

      // Hide unused zoom tiles (keep a small cache so panning back is instant)
      tileCache.forEach((img, key) => {
        if (!needed.has(key)) img.style.display = 'none';
      });
      if (tileCache.size > 140) {
        for (const [key, img] of tileCache) {
          if (!needed.has(key)) {
            img.remove();
            tileCache.delete(key);
            if (tileCache.size <= 100) break;
          }
        }
      }
    }

    function renderRoutes(w, h) {
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      const showSet = new Set(currentCfg.show || []);

      Object.keys(svgRoutes).forEach((id) => {
        const R = svgRoutes[id];
        const vis = showSet.has(id);
        R.g.style.display = vis ? 'inline' : 'none';
        if (!vis) return;

        const pts = R.def.pts.map((p) => project(p[0], p[1], w, h));
        const str = pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
        R.casing.setAttribute('points', str);
        R.halo.setAttribute('points', str);
        R.stroke.setAttribute('points', str);
        if (R.boreDash) {
          R.boreDash.setAttribute('points', str);
          R.boreDash.setAttribute('stroke-dashoffset', (-simT * 18).toFixed(1));
        }

        const first = pts[0], last = pts[pts.length - 1];
        R.endA.setAttribute('cx', first[0].toFixed(1));
        R.endA.setAttribute('cy', first[1].toFixed(1));
        R.endB.setAttribute('cx', last[0].toFixed(1));
        R.endB.setAttribute('cy', last[1].toFixed(1));

        if (R.shaftRing) {
          const sp = project(R.def.shaft[0], R.def.shaft[1], w, h);
          R.shaftRing.setAttribute('cx', sp[0].toFixed(1));
          R.shaftRing.setAttribute('cy', sp[1].toFixed(1));
          R.shaftRing.setAttribute('r', (11 + Math.sin(simT * 3.2) * 2.2).toFixed(1));
        }

        if (currentCfg.dots) {
          const phase = id === 'mg' ? 0 : id === 'zr' ? 0.35 : id === 'sa' ? 0.6 : 0.2;
          const cyc = (simT * R.def.speed + phase) % 2;
          const u = cyc < 1 ? cyc : 2 - cyc;
          const ll = sampleLonLat(R.def.pts, u);
          const dp = project(ll[0], ll[1], w, h);
          R.dot.style.display = 'inline';
          R.dot.setAttribute('cx', dp[0].toFixed(1));
          R.dot.setAttribute('cy', dp[1].toFixed(1));
        } else {
          R.dot.style.display = 'none';
        }
      });
    }

    function projectLabels(w, h) {
      if (!active) return;
      const wide = w > 860;
      const minX = wide ? 430 : 12;
      const maxX = w - 12;
      const minY = 64;
      const maxY = wide ? h - 126 : h - 34;

      for (let i = 0; i < labels.length; i++) {
        const L = labels[i];
        if (!L.on) continue;
        const [x, y] = project(L.lon, L.lat, w, h);
        if (x < (wide ? 404 : 6) || x > w - 6 || y < 20 || y > h - (wide ? 96 : 8)) {
          L.el.style.display = 'none'; continue;
        }
        L.el.style.display = 'block';
        L.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        const cw = L.chip.offsetWidth || 150;
        const ch = L.chip.offsetHeight || 26;
        let left = L.dx < 0 ? (x + L.dx - cw) : (x + L.dx);
        let top = L.dy < 0 ? (y + L.dy - ch) : (y + L.dy);
        if (left < minX && L.dx < 0) left = x + Math.abs(L.dx);
        if (left + cw > maxX && L.dx >= 0) left = x - Math.abs(L.dx) - cw;
        left = MG.clamp(left, minX, Math.max(minX, maxX - cw));
        top = MG.clamp(top, minY, Math.max(minY, maxY - ch));
        const rl = left - x;
        const rt = top - y;
        L.chip.style.left = rl.toFixed(1) + 'px';
        L.chip.style.top = rt.toFixed(1) + 'px';
        L.chip.style.transform = 'none';
        const ex = rl > 0 ? rl : (rl + cw < 0 ? rl + cw : rl + cw * 0.5);
        const ey = rt + ch * 0.5;
        L.line.setAttribute('x2', ex.toFixed(1));
        L.line.setAttribute('y2', ey.toFixed(1));
      }
    }

    return {
      show(stopId, mapCfg, instant) {
        active = true;
        currentStopId = stopId;
        if (mapCfg) currentCfg = mapCfg;
        container.hidden = false;
        setLabelsForStop(stopId);
        setGoal(stopId, instant);
      },
      hide() {
        active = false;
        container.hidden = true;
        for (let i = 0; i < labels.length; i++) {
          labels[i].on = false;
          labels[i].el.style.display = 'none';
        }
      },
      resetView() {
        if (active) setGoal(currentStopId, false);
      },
      update(dt, w, h, paused) {
        if (!active) return;
        if (!paused) simT += dt;
        if (tween < 1 && !userMoved) {
          tween = Math.min(1, tween + dt / 0.85);
          const k = tween * tween * (3 - 2 * tween);
          lon = fromLon + (toLon - fromLon) * k;
          lat = fromLat + (toLat - fromLat) * k;
          zoom = fromZoom + (toZoom - fromZoom) * k;
        }
        renderTiles(w, h);
        renderRoutes(w, h);
        projectLabels(w, h);
      },
      isActive: () => active
    };
  };
})();
