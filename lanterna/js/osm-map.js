'use strict';
/* Flat keyless OpenStreetMap slippy-tile harbor map for Stop 7 (25 NM Reach & Passeggiata)
   and Stop 13 (1920s-30s San Benigno Hill Quarrying, Reclaimed Piers & Porta Nuova 90° Move).
   Zero API keys, pan/wheel/pinch-zoom, safe desktop optical centering around the left panel. */
(function () {
  const TILE_SIZE = 256;

  // Reference points; the historical footprints and walking route are schematic.
  const PT = {
    lanterna:    { lat: 44.40457, lon: 8.90472 }, // La Lanterna (44°24'16.44"N, 8°54'17.00"E)
    diga:        { lat: 44.39760, lon: 8.90850 }, // Diga Foranea breakwater
    greci:       { lat: 44.40595, lon: 8.92190 }, // Molo Vecchio / medieval Torre dei Greci site
    airport:     { lat: 44.41330, lon: 8.83750 }, // Cristoforo Colombo Airport (west)
    ferryStart:  { lat: 44.41060, lon: 8.90760 }, // Passeggiata entry near Terminal Traghetti / Dinegro
    portanuova:  { lat: 44.40505, lon: 8.90565 }, // Porta Nuova del Chiodo (rotated 90° in 1935)
    portanuova0: { lat: 44.40550, lon: 8.90565 },
    sanBenigno:  { lat: 44.40860, lon: 8.90320 }, // Former San Benigno promontory (quarried 1920s-30s)
    piers:       { lat: 44.40420, lon: 8.89350 }  // Reclaimed Sampierdarena container/ferry piers
  };

  // 800 m Passeggiata della Lanterna polyline (opened 2001)
  const PASSEGGIATA = [
    [44.41060, 8.90760],
    [44.40915, 8.90710],
    [44.40760, 8.90665],
    [44.40615, 8.90610],
    [44.40515, 8.90555],
    [44.40468, 8.90495]
  ];

  // Approximate footprint of the quarried San Benigno promontory (1920s-30s)
  const SAN_BENIGNO_POLY = [
    [44.4063, 8.9046],
    [44.4095, 8.9062],
    [44.4112, 8.9034],
    [44.4103, 8.8998],
    [44.4076, 8.8996],
    [44.4060, 8.9022]
  ];

  // Approximate footprint of the reclaimed Sampierdarena piers built from San Benigno rock fill
  const RECLAIMED_PIERS_POLY = [
    [44.4072, 8.8986],
    [44.4078, 8.8878],
    [44.4018, 8.8866],
    [44.4008, 8.8978]
  ];

  const MODES = {
    reach: { center: { lat: 44.4032, lon: 8.9055 }, zoom: 13.7 },
    h1930: { center: { lat: 44.4065, lon: 8.9006 }, zoom: 14.7 }
  };

  function lonToWorldX(lon, z) {
    return ((lon + 180) / 360) * TILE_SIZE * Math.pow(2, z);
  }
  function latToWorldY(lat, z) {
    const rad = (lat * Math.PI) / 180;
    return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * TILE_SIZE * Math.pow(2, z);
  }

  function destination(nm, bearing) {
    const rad = Math.PI / 180, lat = PT.lanterna.lat * rad;
    const d = nm * 1852 / 6371000, a = bearing * rad;
    const y = Math.asin(Math.sin(lat) * Math.cos(d) + Math.cos(lat) * Math.sin(d) * Math.cos(a));
    const x = Math.atan2(Math.sin(a) * Math.sin(d) * Math.cos(lat), Math.cos(d) - Math.sin(lat) * Math.sin(y));
    return [y / rad, PT.lanterna.lon + x / rad];
  }

  LN.buildOsmMap = function () {
    const host = document.getElementById('osm');
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
    host.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'osm-svg');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;';
    host.appendChild(svg);

    const pinsEl = document.createElement('div');
    pinsEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;';
    host.appendChild(pinsEl);

    const attr = document.createElement('div');
    attr.className = 'osm-attrib';
    attr.innerHTML = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
    host.appendChild(attr);
    const rangeBtn = document.createElement('button');
    rangeBtn.className = 'map-range';
    rangeBtn.type = 'button';
    host.appendChild(rangeBtn);
    const notice = document.createElement('span');
    attr.prepend(notice);

    const tileCache = new Map();
    let mode = 'reach';
    let centerLat = MODES.reach.center.lat;
    let centerLon = MODES.reach.center.lon;
    let zoom = MODES.reach.zoom;
    let visible = false;
    let needsDraw = true;
    let pulseT = 0;
    let sweepGrp = null;
    let lanOrigin = { x: 0, y: 0 };
    const placed = [];

    function getViewportCenter() {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      const wide = window.innerWidth > 860 && !document.body.classList.contains('clean');
      return {
        w, h,
        cx: wide ? (418 + w) * 0.5 : w * 0.5,
        cy: wide ? (h - 52) * 0.5 : h * .52
      };
    }

    function project(lat, lon) {
      const vp = getViewportCenter();
      const cX = lonToWorldX(centerLon, zoom);
      const cY = latToWorldY(centerLat, zoom);
      return {
        x: vp.cx + (lonToWorldX(lon, zoom) - cX),
        y: vp.cy + (latToWorldY(lat, zoom) - cY)
      };
    }

    function requestTile(z, x, y) {
      const key = `${z}/${x}/${y}`;
      let rec = tileCache.get(key);
      if (rec) return rec;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      rec = { img, loaded: false, failed: false };
      tileCache.set(key, rec);
      img.onload = () => { rec.loaded = true; needsDraw = true; };
      img.onerror = () => { rec.failed = true; needsDraw = true; };
      img.src = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
      return rec;
    }

    function drawTiles() {
      const vp = getViewportCenter();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(vp.w * dpr) || canvas.height !== Math.round(vp.h * dpr)) {
        canvas.width = Math.round(vp.w * dpr);
        canvas.height = Math.round(vp.h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#b3d5e4';
      ctx.fillRect(0, 0, vp.w, vp.h);
      // A simplified shoreline keeps the overlay legible when tiles are unavailable.
      ctx.fillStyle = '#e0dcc7';
      ctx.beginPath();
      ctx.moveTo(0,0);
      for (const pt of [[43.7,7],[44.24,8.44],[44.43,8.76],[44.415,8.87],[44.407,8.89],
        [44.411,8.9],[44.404,8.905],[44.411,8.91],[44.413,8.926],[44.405,8.93],[44.39,8.945],
        [44.38,9.05],[44.305,9.21],[44.35,9.32],[44.26,9.45],[43.7,11]]) {
        const p = project(...pt);
        ctx.lineTo(p.x,p.y);
      }
      ctx.lineTo(vp.w,0);
      ctx.fill();
      let missing = false;
      const tileZ = Math.min(18, Math.round(zoom));
      const scale = Math.pow(2, zoom - tileZ);
      const drawSize = TILE_SIZE * scale;
      const cX = lonToWorldX(centerLon, tileZ);
      const cY = latToWorldY(centerLat, tileZ);
      const maxT = Math.pow(2, tileZ);

      const minTx = Math.floor((cX - vp.cx / scale) / TILE_SIZE);
      const maxTx = Math.floor((cX + (vp.w - vp.cx) / scale) / TILE_SIZE);
      const minTy = Math.floor((cY - vp.cy / scale) / TILE_SIZE);
      const maxTy = Math.floor((cY + (vp.h - vp.cy) / scale) / TILE_SIZE);

      for (let tx = minTx; tx <= maxTx; tx++) {
        for (let ty = minTy; ty <= maxTy; ty++) {
          if (ty < 0 || ty >= maxT) continue;
          const wrapX = ((tx % maxT) + maxT) % maxT;
          const rec = requestTile(tileZ, wrapX, ty);
          const sx = vp.cx + (tx * TILE_SIZE - cX) * scale;
          const sy = vp.cy + (ty * TILE_SIZE - cY) * scale;
          if (rec.loaded) {
            ctx.drawImage(rec.img, sx, sy, drawSize + 0.6, drawSize + 0.6);
          } else {
            missing ||= rec.failed;
          }
          notice.textContent = missing ? window.LN_I18N.UI[LN.lang].offline + ' · ' : '';
        }
      }
      // Subtle warm editorial paper glaze matching Montegalletto map palette
      ctx.fillStyle = 'rgba(246,243,235,0.16)';
      ctx.fillRect(0, 0, vp.w, vp.h);
    }

    function svgEl(tag, attrs) {
      const el = document.createElementNS(svgNS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      svg.appendChild(el);
      return el;
    }

    function drawOverlay() {
      const vp = getViewportCenter();
      svg.setAttribute('viewBox', `0 0 ${vp.w} ${vp.h}`);
      svg.innerHTML = '';
      pinsEl.innerHTML = '';
      placed.length = 0;
      rangeBtn.hidden = mode !== 'reach';
      const regional = zoom < 11;
      const ui = window.LN_I18N.UI[LN.lang];
      rangeBtn.textContent = regional ? ui.localMap : ui.rangeMap;

      const pLan = project(PT.lanterna.lat, PT.lanterna.lon);

      if (mode === 'reach') {
        // Sample equal-distance arcs over the sea, not a charted visibility sector.
        for (const nm of [LN.SPEC.mainNm, LN.SPEC.reserveNm]) {
          const points = [];
          for (let bearing = 108; bearing <= 252; bearing += 2) {
            const p = project(...destination(nm, bearing));
            points.push(`${p.x},${p.y}`);
          }
          const main = nm === LN.SPEC.mainNm;
          svgEl('polyline', { points: points.join(' '), fill:'none', stroke: main ? '#961c2c' : '#1d3557',
            'stroke-width': 2.5, 'stroke-dasharray': main ? 'none' : '6 4' });
          if (regional) {
            const p = project(...destination(nm, main ? 165 : 195));
            addPin(p.x, p.y, main ? 'map_main' : 'map_reserve', main, main ? 18 : -18, -12);
          }
        }

        // Animated twin-beam rotating pulse indicator at La Lanterna (lightweight SVG <g> transform)
        lanOrigin = { x: pLan.x, y: pLan.y };
        sweepGrp = svgEl('g', {
          transform: `translate(${pLan.x.toFixed(1)} ${pLan.y.toFixed(1)}) rotate(${((pulseT / LN.SPEC.revS) * 360).toFixed(1)})`
        });
        if (!regional) LN.SPEC.panelAnglesDeg.forEach((deg) => {
          const ang = (deg * Math.PI) / 180;
          const line = document.createElementNS(svgNS, 'line');
          line.setAttribute('x1', '0');
          line.setAttribute('y1', '0');
          line.setAttribute('x2', (Math.cos(ang) * 145).toFixed(1));
          line.setAttribute('y2', (Math.sin(ang) * 145).toFixed(1));
          line.setAttribute('stroke', 'rgba(220,162,24,0.52)');
          line.setAttribute('stroke-width', '3');
          line.setAttribute('stroke-linecap', 'round');
          sweepGrp.appendChild(line);
        });

        addPin(pLan.x, pLan.y, 'map_lanterna', true, -28, 34);
        if (regional) return;
        const ptsStr = PASSEGGIATA.map(([la, lo]) => {
          const p = project(la, lo);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        }).join(' ');
        svgEl('polyline', {
          points: ptsStr,
          fill: 'none',
          stroke: '#961c2c',
          'stroke-width': '3.5',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round'
        });

        // Markers (staggered left/right & vertically for zero overlap)
        const pPass = project(44.4080, 8.9068);
        addPin(pPass.x, pPass.y, 'map_walk', false, 24, -4);
        const pFerry = project(PT.ferryStart.lat, PT.ferryStart.lon);
        addPin(pFerry.x, pFerry.y, 'map_ferry', false, 22, -26);
        const pDiga = project(PT.diga.lat, PT.diga.lon);
        addPin(pDiga.x, pDiga.y, 'map_diga', false, 24, 34);
        const pGreci = project(PT.greci.lat, PT.greci.lon);
        addPin(pGreci.x, pGreci.y, 'map_greci', false, 22, 16);
        // Airport arrow indicator along western margin
        const pAir = project(PT.airport.lat, PT.airport.lon);
        addPin(pAir.x, pAir.y, 'map_airport', false, 18, -14);
      } else {
        // Stop 13 (1920s-2024): Quarried San Benigno promontory + reclaimed Sampierdarena piers + Porta Nuova 90° move
        const sbStr = SAN_BENIGNO_POLY.map(([la, lo]) => {
          const p = project(la, lo);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        }).join(' ');
        svgEl('polygon', {
          points: sbStr,
          fill: 'rgba(150,28,44,0.18)',
          stroke: '#961c2c',
          'stroke-width': '2.2',
          'stroke-dasharray': '6 4'
        });

        const pierStr = RECLAIMED_PIERS_POLY.map(([la, lo]) => {
          const p = project(la, lo);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        }).join(' ');
        svgEl('polygon', {
          points: pierStr,
          fill: 'rgba(29,53,87,0.17)',
          stroke: '#1d3557',
          'stroke-width': '2.2'
        });

        // Curved relocation arrow showing 1935 Porta Nuova 90° move
        const pOld = project(PT.portanuova0.lat, PT.portanuova0.lon);
        const pNew = project(PT.portanuova.lat, PT.portanuova.lon);
        const mx = (pOld.x + pNew.x) * 0.5 + 22;
        const my = (pOld.y + pNew.y) * 0.5 - 6;
        svgEl('path', {
          d: `M ${pOld.x} ${pOld.y} Q ${mx} ${my} ${pNew.x} ${pNew.y}`,
          fill: 'none',
          stroke: '#c49222',
          'stroke-width': '2.6',
          'stroke-dasharray': '5 3'
        });

        // 2001 Passeggiata trail
        const ptsStr = PASSEGGIATA.map(([la, lo]) => {
          const p = project(la, lo);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        }).join(' ');
        svgEl('polyline', {
          points: ptsStr,
          fill: 'none',
          stroke: '#1d3557',
          'stroke-width': '2.8',
          'stroke-dasharray': '3 3'
        });

        addPin(pLan.x, pLan.y, 'map_lanterna', true, 22, 42);
        const pSB = project(PT.sanBenigno.lat, PT.sanBenigno.lon);
        addPin(pSB.x, pSB.y, 'map_sanbenigno', false, -28, -42);
        const pPiers = project(PT.piers.lat, PT.piers.lon);
        addPin(pPiers.x, pPiers.y, 'map_piers', false, -20, 48);
        addPin(pNew.x, pNew.y, 'map_porta', false, 28, -4);
        const pPass = project(44.4092, 8.9071);
        addPin(pPass.x, pPass.y, 'map_walk', false, 26, -34);
      }
    }

    function addPin(x, y, key, hero, ox, oy) {
      if (document.body.matches('.clean, .unmarked')) return;
      const vp = getViewportCenter();
      const el = document.createElement('div'), chip = document.createElement('span');
      el.className = 'lab';
      el.style.display = 'block';
      el.style.transform = `translate(${x}px, ${y}px)`;
      chip.textContent = LN.tLabel(key);
      el.appendChild(chip);
      pinsEl.appendChild(el);
      const end = LN.placeChip(chip,x,y,ox,oy,placed,vp.w,vp.h - 34);
      if (!end) { el.remove(); return; }
      // Anchor dot
      svgEl('circle', {
        cx: x, cy: y,
        r: hero ? '5.5' : '4',
        fill: hero ? '#961c2c' : '#1d3557',
        stroke: '#f6f3eb',
        'stroke-width': '2'
      });
      svgEl('line', {
        x1: x, y1: y, x2: end.x, y2: end.y,
        stroke: hero ? 'rgba(150,28,44,0.65)' : 'rgba(29,53,87,0.48)',
        'stroke-width': '1.2'
      });

    }

    /* ---------- Pan & Wheel/Pinch Zoom Interaction ---------- */
    rangeBtn.addEventListener('click', () => {
      if (zoom < 11) {
        zoom = MODES.reach.zoom;
        centerLat = MODES.reach.center.lat;
        centerLon = MODES.reach.center.lon;
      } else {
        const vp = getViewportCenter();
        const width = vp.w - (window.innerWidth > 860 ? 416 : 0);
        const radius = Math.min(width * .425, vp.h * .55);
        zoom = LN.clamp(Math.log2(radius / (latToWorldY(destination(25,180)[0],0) - latToWorldY(PT.lanterna.lat,0))), 7, 10.9);
        centerLat = PT.lanterna.lat - .2;
        centerLon = PT.lanterna.lon;
      }
      needsDraw = true;
    });
    const pointers = new Map();
    const dist = ([a,b]) => Math.hypot(a.clientX - b.clientX,a.clientY - b.clientY);
    host.addEventListener('pointerdown', (e) => {
      if (!visible || e.target.closest('a,button')) return;
      pointers.set(e.pointerId,e);
      host.classList.add('dragging');
      host.setPointerCapture(e.pointerId);
    });
    host.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      const prev = pointers.get(e.pointerId);
      const oldDist = pointers.size === 2 ? dist(pointers.values()) : 0;
      pointers.set(e.pointerId,e);
      if (oldDist) {
        zoom = LN.clamp(zoom + Math.log2(dist(pointers.values()) / oldDist), 7, 17.5);
        needsDraw = true;
        return;
      }
      const dx = e.clientX - prev.clientX, dy = e.clientY - prev.clientY;
      const cX = lonToWorldX(centerLon, zoom) - dx;
      const cY = latToWorldY(centerLat, zoom) - dy;
      const world = TILE_SIZE * Math.pow(2, zoom);
      centerLon = (cX / world) * 360 - 180;
      const n = Math.PI - (2 * Math.PI * cY) / world;
      centerLat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
      needsDraw = true;
    });
    const endDrag = e => {
      pointers.delete(e.pointerId);
      if (!pointers.size) host.classList.remove('dragging');
    };
    host.addEventListener('pointerup', endDrag);
    host.addEventListener('pointercancel', endDrag);

    host.addEventListener('wheel', (e) => {
      if (!visible) return;
      e.preventDefault();
      zoom = LN.clamp(zoom - e.deltaY * 0.0018, 7, 17.5);
      needsDraw = true;
    }, { passive: false });

    return {
      setVisible(v) {
        visible = !!v;
        host.hidden = !visible;
        if (visible) needsDraw = true;
      },
      setMode(m) {
        if (!MODES[m]) return;
        const changed = mode !== m;
        mode = m;
        if (changed) {
          centerLat = MODES[m].center.lat;
          centerLon = MODES[m].center.lon;
          zoom = MODES[m].zoom;
        }
        needsDraw = true;
      },
      resetView() {
        const cfg = MODES[mode] || MODES.reach;
        centerLat = cfg.center.lat;
        centerLon = cfg.center.lon;
        zoom = cfg.zoom;
        needsDraw = true;
      },
      refreshLang() { needsDraw = true; },
      onResize() { needsDraw = true; },
      tick(dt) {
        if (!visible) return;
        pulseT += dt;
        if (needsDraw) {
          sweepGrp = null;
          drawTiles();
          drawOverlay();
          needsDraw = false;
        } else if (mode === 'reach' && sweepGrp) {
          const deg = (pulseT / LN.SPEC.revS) * 360;
          sweepGrp.setAttribute('transform', `translate(${lanOrigin.x.toFixed(1)} ${lanOrigin.y.toFixed(1)}) rotate(${deg.toFixed(1)})`);
        }
      }
    };
  };
})();
