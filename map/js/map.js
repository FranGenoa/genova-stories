// Map view of the landing page: the same story cards, pinned to their real position in Genoa.
// Each .card in index.html carries data-lat, data-lon, data-short and data-place.
(function () {
  const root = document.getElementById('city-map');
  const stage = root.querySelector('.map-stage');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const panel = root.querySelector('.map-panel');
  const slot = panel.querySelector('.map-slot');
  const status = root.querySelector('.map-status');
  const [zoomIn, zoomOut, showAll] = ['in', 'out', 'all'].map((k) => root.querySelector(`[data-zoom="${k}"]`));
  const scaleBar = root.querySelector('.map-scale');
  const layers = ['lines', 'dots', 'cards'].map((k) => root.querySelector(`.map-${k}`));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const t = (key) => window.GenovaStories.t(key);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const MAX_SCALE = 3.2, STORY_SCALE = 1.05; // screen pixels per metre
  let map, paths, relief, size = { w: 0, h: 0 }, cardSize = { w: 0, h: 0 };
  let view = { x: 0, y: 0, k: .3 }, home = null, flight = 0, frame = 0, settleTimer = 0;
  let selected = null, touched = false;
  let sheet = null, overview = null, motion = 'still'; // 'still', 'hand' (dragging, wheel, keys) or 'flight'

  const stories = Array.from(document.querySelectorAll('.grid .card')).map((tile) => {
    const [line, dot] = ['line', 'dot'].map((k) => Object.assign(document.createElement('div'), { className: `map-${k}` }));
    const card = Object.assign(document.createElement('button'), { type: 'button', className: 'map-card' });
    const thumb = tile.querySelector('.thumb').cloneNode(true);
    thumb.querySelector('.badge').remove();
    thumb.querySelectorAll('img').forEach((img) => { img.alt = ''; img.draggable = false; });
    const title = document.createElement('strong'), place = document.createElement('small');
    title.textContent = tile.dataset.short;
    place.textContent = tile.dataset.place;
    card.append(thumb, title, place);
    card.dataset.story = tile.id;
    const story = { tile, line, dot, card, lat: +tile.dataset.lat, lon: +tile.dataset.lon, dx: 0, dy: 0 };
    [line, dot, card].forEach((el, i) => layers[i].append(el));
    card.setAttribute('aria-expanded', 'false');
    card.addEventListener('click', () => select(story));
    card.addEventListener('focus', () => { if (map && card.matches(':focus-visible')) reveal(story); });
    return story;
  });

  // Coordinates ---------------------------------------------------------------------------------
  const project = (lat, lon) => [(lon - map.lon0) * map.mx, (map.lat0 - lat) * map.my];
  const toScreen = (x, y) => [(x - view.x) * view.k + size.w / 2, (y - view.y) * view.k + size.h / 2];
  const phone = () => size.w < 676;
  const frameMetres = () => map.frame.map((v) => v * map.step);

  // The part of the map that the open story panel leaves free.
  function freeArea() {
    const area = { x0: 8, y0: 60, x1: size.w - 8, y1: size.h - 34 };
    if (selected) {
      if (phone()) area.y1 = panel.offsetTop - 8; else area.x1 = panel.offsetLeft - 10;
    }
    return area;
  }

  function limit() {
    const [x0, y0, x1, y1] = frameMetres();
    view.k = clamp(view.k, home.k, MAX_SCALE);
    const hw = size.w / 2 / view.k, hh = size.h / 2 / view.k;
    view.x = clamp(view.x, x0 + hw, x1 - hw);
    view.y = clamp(view.y, y0 + hh, y1 - hh);
  }

  // The opening view: every story in frame, with room around the outer ones for their cards.
  function findHome() {
    const xs = stories.map((s) => s.x), ys = stories.map((s) => s.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const padX = cardSize.w * (phone() ? .56 : 1.35), padY = cardSize.h * (phone() ? 1.7 : 1.3);
    const [fx0, fy0, fx1, fy1] = frameMetres();
    const k = Math.max(Math.min((size.w - padX * 2) / (x1 - x0), (size.h - padY * 2) / (y1 - y0)),
      size.w / (fx1 - fx0), size.h / (fy1 - fy0));
    home = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - 10 / k, k };
  }

  // Card placement ------------------------------------------------------------------------------
  // Cards keep a fixed size, so close neighbours are fanned out. The dot always marks the true
  // position; the search looks for short, uncrossed leader lines that leave every dot visible.
  const overlap = (a, b, gap) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + gap)
    * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) + gap);
  const side = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const crosses = (a, b) => side(a.ax, a.ay, a.cx, a.cy, b.ax, b.ay) * side(a.ax, a.ay, a.cx, a.cy, b.cx, b.cy) < 0
    && side(b.ax, b.ay, b.cx, b.cy, a.ax, a.ay) * side(b.ax, b.ay, b.cx, b.cy, a.cx, a.cy) < 0;
  const covers = (r, x, y, gap) => x > r.x0 - gap && x < r.x1 + gap && y > r.y0 - gap && y < r.y1 + gap;
  function runsUnder(a, r) {
    if (Math.max(a.ax, a.cx) < r.x0 - 3 || Math.min(a.ax, a.cx) > r.x1 + 3
      || Math.max(a.ay, a.cy) < r.y0 - 3 || Math.min(a.ay, a.cy) > r.y1 + 3) return false;
    for (let i = 1; i < 12; i++) if (covers(r, a.ax + (a.cx - a.ax) * i / 12, a.ay + (a.cy - a.ay) * i / 12, 3)) return true;
    return false;
  }
  const clash = (a, b) => overlap(a, b, 10) * 4
    + (covers(a, b.ax, b.ay, 9) ? 3000 : 0) + (covers(b, a.ax, a.ay, 9) ? 3000 : 0)
    + (crosses(a, b) ? 1500 : 0) + (runsUnder(a, b) ? 4000 : 0) + (runsUnder(b, a) ? 4000 : 0);

  function options(story, area) {
    const [ax, ay] = toScreen(story.x, story.y), { w, h } = cardSize, list = [];
    for (let i = 0; i < 24; i++) {
      const c = Math.cos(i * Math.PI / 12), s = Math.sin(i * Math.PI / 12);
      const edge = Math.min(w / 2 / Math.max(Math.abs(c), 1e-6), h / 2 / Math.max(Math.abs(s), 1e-6));
      for (const gap of [16, 34, 58, 88, 124, 168, 220, 290]) {
        const cx = ax + c * (edge + gap), cy = ay + s * (edge + gap);
        const o = { ax, ay, cx, cy, out: 0, x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 };
        o.out = Math.max(0, area.x0 - o.x0) + Math.max(0, o.x1 - area.x1)
          + Math.max(0, area.y0 - o.y0) + Math.max(0, o.y1 - area.y1);
        const moved = story.placed ? Math.min(70, Math.hypot(cx - ax - story.dx, cy - ay - story.dy) * .5) : 0;
        // Zoomed in, leave a margin so the card does not hide its own landmark.
        o.cost = Math.max(gap, 2 * Math.min(40, 45 * view.k) - gap) + gap * gap / 60 + (s > 0 ? 8 : 0) + o.out * 60 + moved;
        list.push(o);
      }
    }
    const inside = list.filter((o) => !o.out);
    return (inside.length ? inside : list).sort((a, b) => a.cost - b.cost);
  }

  function arrange() {
    const area = freeArea();
    const shown = stories.filter((s) => covers(area, ...toScreen(s.x, s.y), 20));
    const choices = shown.map((s) => options(s, area));
    // Improve one card at a time until nothing changes, then shake a few cards loose and try again
    // from the best layout so far. The fixed sequence gives the same layout for the same view.
    let best = null, seed = 7;
    const random = (n) => { seed = seed * 16807 % 2147483647; return seed % n; };
    const sum = (pick) => pick.reduce((total, o, i) => {
      for (let j = 0; j < i; j++) total += clash(o, pick[j]);
      return total + o.cost;
    }, 0);
    for (let round = 0; round < 90 && shown.length; round++) {
      const pick = best && round % 15 ? best.pick.slice() : [];
      for (let n = 0; pick.length && n < 3; n++) pick[random(shown.length)] = null;
      let total = Infinity;
      for (let pass = 0; pass < 6; pass++) {
        const first = random(shown.length);
        const order = shown.map((_, i) => (i + first) % shown.length).sort((i, j) => !!pick[i] - !!pick[j]);
        for (const i of order) {
          let low = Infinity, chosen;
          for (const o of choices[i]) {
            if (o.cost >= low) break;
            let cost = o.cost;
            for (let j = 0; j < shown.length && cost < low; j++) if (j !== i && pick[j]) cost += clash(o, pick[j]);
            if (cost < low) { low = cost; chosen = o; }
          }
          pick[i] = chosen;
        }
        const now = sum(pick);
        if (now >= total) break;
        total = now;
      }
      if (!best || total < best.total) best = { total, pick };
    }
    for (const s of stories) {
      const o = best && best.pick[shown.indexOf(s)];
      if (o) { s.dx = o.cx - o.ax; s.dy = o.cy - o.ay; s.placed = true; }
      else if (!s.placed) s.dy = -cardSize.h / 2 - 16;
    }
  }

  function place() {
    for (const s of stories) {
      const [x, y] = toScreen(s.x, s.y);
      s.dot.style.transform = `translate(${x}px, ${y}px)`;
      s.card.style.transform = `translate(${x + s.dx}px, ${y + s.dy}px)`;
      s.line.style.width = `${Math.hypot(s.dx, s.dy)}px`;
      s.line.style.transform = `translate(${x}px, ${y}px) rotate(${Math.atan2(s.dy, s.dx)}rad)`;
    }
  }

  // Drawing -------------------------------------------------------------------------------------
  function text(str, x, y, { px, face = '"Segoe UI", system-ui, sans-serif', style = '600', fill, angle = 0, spacing = 0, halo = true }, taken) {
    ctx.font = `${style} ${px}px ${face}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
    const w = ctx.measureText(str).width, c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
    const bw = (w * c + px * s) / 2 + 5, bh = (w * s + px * c) / 2 + 4;
    const r = { x0: x - bw, x1: x + bw, y0: y - bh, y1: y + bh };
    if (r.x0 < 4 || r.x1 > size.w - 4 || r.y0 < 4 || r.y1 > size.h - 4 || taken.some((o) => overlap(o, r, 0) > 0)) return false;
    taken.push(r);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    if (halo) { ctx.strokeStyle = 'rgba(247, 244, 236, .9)'; ctx.strokeText(str, 0, 0); }
    ctx.fillStyle = fill;
    ctx.fillText(str, 0, 0);
    ctx.restore();
    return true;
  }

  function paint(ctx, ratio, { x, y, k }, w, h) {
    const u = map.step, px = 1 / (k * u);
    const metres = (m, least) => Math.max(m / u, least * px);
    const fill = (path, color) => { ctx.fillStyle = color; ctx.fill(path, 'evenodd'); };
    const stroke = (path, color, width) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(path); };
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = '#cbdadd';
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2 - x * k, h / 2 - y * k);
    ctx.scale(k * u, k * u);
    ctx.lineJoin = ctx.lineCap = 'round';

    stroke(paths.land, 'rgba(255, 255, 255, .45)', 9 * px);
    fill(paths.land, '#f3eee1');
    fill(paths.green, '#d5dcbd');
    if (relief.complete && relief.naturalWidth) {
      const [x0, y0, x1, y1] = map.frame;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(relief, x0, y0, x1 - x0, y1 - y0);
    }
    fill(paths.ponds, '#cbdadd');
    stroke(paths.land, '#7d929a', 1.1 * px);
    fill(paths.squares, '#fffdf7');
    if (k > .75) stroke(paths.roads[2], '#fffdf7', metres(2.2, .7));
    if (k > .22) stroke(paths.roads[1], '#fffdf7', metres(5, .8));
    fill(paths.far, '#dccdb4');
    fill(paths.near, '#d8c5a6');
    if (k > .55) stroke(paths.near, 'rgba(122, 96, 62, .55)', .7 * px);
    ctx.setLineDash([7 * px, 4 * px]);
    stroke(paths.rail, '#8b8f90', 1.2 * px);
    ctx.setLineDash([]);
    stroke(paths.roads[0], '#c9a977', metres(11, 2.2));
    stroke(paths.roads[0], '#fbefd2', metres(8.5, 1.2));
    stroke(paths.lift, '#9a2f2f', metres(4, 2));
    fill(paths.stories, '#9a2f2f');
    stroke(paths.stories, '#6f1d1d', .9 * px);
  }

  // Painting the vectors takes too long to repeat every frame, so they go onto a sheet a little
  // larger than the window, which slides and stretches while the map moves. The whole city at
  // opening scale lies underneath for long flights.
  function makeSheet(v, w, h, ratio) {
    const surface = document.createElement('canvas');
    surface.width = Math.round(w * ratio);
    surface.height = Math.round(h * ratio);
    paint(surface.getContext('2d'), ratio, v, w, h);
    return { surface, ...v, w, h };
  }

  function lay(s) {
    const f = view.k / s.k, [x, y] = toScreen(s.x, s.y);
    ctx.drawImage(s.surface, x - s.w * f / 2, y - s.h * f / 2, s.w * f, s.h * f);
  }

  function covered() {
    if (!sheet) return false;
    const f = sheet.k / view.k;
    return f < 2 && f > .4 && Math.abs(view.x - sheet.x) * sheet.k + size.w * f / 2 <= sheet.w / 2 + 1
      && Math.abs(view.y - sheet.y) * sheet.k + size.h * f / 2 <= sheet.h / 2 + 1;
  }

  function draw() {
    const ratio = canvas.width / size.w, k = view.k, u = map.step;
    if (!overview) {
      const [x0, y0, x1, y1] = frameMetres();
      overview = makeSheet({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: home.k }, (x1 - x0) * home.k, (y1 - y0) * home.k, 1);
    }
    const exact = sheet && sheet.x === view.x && sheet.y === view.y && sheet.k === k;
    if (motion === 'still' ? !exact : motion === 'hand' && !covered()) sheet = makeSheet({ ...view }, size.w * 1.5, size.h * 1.5, ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    lay(overview);
    if (sheet) lay(sheet);

    // Names give way to the dots and cards.
    const taken = [{ x0: 0, x1: 330, y0: size.h - 46, y1: size.h }, { x0: 0, x1: 220, y0: 0, y1: 60 }], { w, h } = cardSize;
    for (const s of stories) {
      const [x, y] = toScreen(s.x, s.y);
      taken.push({ x0: x - 10, x1: x + 10, y0: y - 10, y1: y + 10 },
        { x0: x + s.dx - w / 2, x1: x + s.dx + w / 2, y0: y + s.dy - h / 2, y1: y + s.dy + h / 2 });
    }
    const sea = { px: phone() ? 15 : 20, face: 'Georgia, serif', style: 'italic 400', fill: '#46646f', halo: false, spacing: 1.5 };
    [['map_port', [44.4062, 8.9195], [44.4105, 8.9195], [44.4035, 8.9195]],
      ['map_sea', [44.3992, 8.9], [44.3975, 8.909], [44.3935, 8.925], [44.392, 8.94]]].forEach(([key, ...spots]) => {
      spots.some((spot) => text(t(key), ...toScreen(...project(...spot)), sea, taken));
    });
    for (const [name, x, y, rank] of map.places) {
      if (k < [.32, 0, .28, .5][rank]) continue;
      const at = toScreen(x * u, y * u);
      if (rank === 0) text(name, ...at, { px: 11.5, fill: '#1b365d' }, taken);
      else text(name.toUpperCase(), ...at, { px: rank === 1 ? 12 : 11, style: '700', fill: '#54616c', spacing: 1.6 }, taken);
    }
    if (k > .6) {
      for (const [name, x, y, angle, length] of map.names) {
        if (name.length * 5.6 < length * k * 1.15) {
          text(name, ...toScreen(x * u, y * u), { px: 11, style: '500', fill: '#17232c', angle: angle * Math.PI / 180 }, taken);
        }
      }
    }

    const target = 110 / k, unit = 10 ** Math.floor(Math.log10(target));
    const length = [5, 2, 1].find((n) => n * unit <= target) * unit;
    scaleBar.firstElementChild.style.width = `${length * k}px`;
    scaleBar.lastElementChild.textContent = length >= 1000 ? `${length / 1000} km` : `${length} m`;
    zoomIn.disabled = k >= MAX_SCALE - 1e-3;
    zoomOut.disabled = k <= home.k + 1e-3;
  }

  function redraw() {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (map && size.w) { place(); draw(); } });
  }

  // Once the map stops, let the cards find better places for the new view.
  function settle(delay = 160) {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      if (!map || !size.w) return;
      motion = 'still';
      stage.classList.add('settle');
      arrange();
      redraw();
      settleTimer = setTimeout(() => stage.classList.remove('settle'), 340);
    }, delay);
  }

  // Moving about --------------------------------------------------------------------------------
  function moving() {
    cancelAnimationFrame(flight);
    clearTimeout(settleTimer);
    stage.classList.remove('settle');
    motion = 'hand';
    touched = true;
  }

  function zoomAt(factor, sx, sy) {
    const wx = view.x + (sx - size.w / 2) / view.k, wy = view.y + (sy - size.h / 2) / view.k;
    view.k = clamp(view.k * factor, home.k, MAX_SCALE);
    view.x = wx - (sx - size.w / 2) / view.k;
    view.y = wy - (sy - size.h / 2) / view.k;
    limit();
    redraw();
  }

  function fly(to) {
    moving();
    motion = 'flight';
    const from = { ...view }, began = performance.now(), time = calm.matches ? 0 : 520;
    const step = (now) => {
      const p = time ? clamp((now - began) / time, 0, 1) : 1, e = p * p * (3 - 2 * p);
      view.k = from.k * (to.k / from.k) ** e;
      view.x = from.x + (to.x - from.x) * e;
      view.y = from.y + (to.y - from.y) * e;
      limit();
      redraw();
      if (p < 1) flight = requestAnimationFrame(step); else settle(0);
    };
    flight = requestAnimationFrame(step);
  }

  function centreOn(story, k) {
    const area = freeArea();
    fly({ k, x: story.x - ((area.x0 + area.x1) / 2 - size.w / 2) / k, y: story.y - ((area.y0 + area.y1) / 2 - size.h / 2) / k });
  }

  // Tabbing to a card that has been panned out of sight brings it back.
  function reveal(story) {
    const [x, y] = toScreen(story.x, story.y);
    if (!covers(freeArea(), x + story.dx, y + story.dy, 0)) centreOn(story, view.k);
  }

  // Selecting -----------------------------------------------------------------------------------
  function fillPanel() {
    if (!selected) return;
    const copy = selected.tile.cloneNode(true);
    copy.removeAttribute('id');
    slot.replaceChildren(copy);
  }

  function mark() {
    for (const s of stories) {
      for (const el of [s.line, s.dot, s.card]) el.classList.toggle('on', s === selected);
      s.card.setAttribute('aria-expanded', String(s === selected));
    }
  }

  function select(story) {
    selected = story;
    fillPanel();
    panel.hidden = false;
    panel.scrollTop = 0;
    mark();
    centreOn(story, Math.max(view.k, STORY_SCALE));
    slot.firstElementChild.focus({ preventScroll: true });
    root.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
  }

  function close(refocus) {
    if (!selected) return;
    const story = selected;
    selected = null;
    panel.hidden = true;
    mark();
    if (refocus) story.card.focus({ preventScroll: true });
    settle(0);
  }

  // Input ---------------------------------------------------------------------------------------
  const fingers = new Map();
  let drag = null, blockClick = false;
  const local = (x, y) => { const box = stage.getBoundingClientRect(); return [x - box.left, y - box.top]; };
  stage.addEventListener('pointerdown', (e) => {
    if (e.button || !map) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 1) { drag = { x: e.clientX, y: e.clientY, on: false }; blockClick = false; }
  });
  stage.addEventListener('pointermove', (e) => {
    const last = fingers.get(e.pointerId);
    if (!last || !drag) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5 && fingers.size < 2) return;
      drag.on = blockClick = true;
      moving();
      stage.classList.add('dragging');
    }
    if (!stage.hasPointerCapture(e.pointerId)) stage.setPointerCapture(e.pointerId);
    const pair = () => [...fingers.values()].slice(0, 2);
    const spread = () => { const [a, b] = pair(); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    const before = fingers.size === 2 ? spread() : 0;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    view.x -= (e.clientX - last[0]) / view.k / fingers.size;
    view.y -= (e.clientY - last[1]) / view.k / fingers.size;
    if (before > 0) {
      const [a, b] = pair();
      zoomAt(spread() / before, ...local((a[0] + b[0]) / 2, (a[1] + b[1]) / 2));
    }
    limit();
    redraw();
  });
  function release(e) {
    if (!fingers.delete(e.pointerId) || fingers.size) return;
    if (drag && drag.on) settle();
    drag = null;
    stage.classList.remove('dragging');
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  stage.addEventListener('click', (e) => {
    if (!blockClick) return;
    blockClick = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);
  stage.addEventListener('dblclick', (e) => {
    if (!map || e.target.closest('.map-card')) return;
    moving();
    zoomAt(1.8, ...local(e.clientX, e.clientY));
    settle();
  });
  stage.addEventListener('wheel', (e) => {
    // At the widest view, scrolling on continues down the page.
    if (!map || (e.deltaY > 0 && view.k <= home.k + 1e-3)) return;
    e.preventDefault();
    moving();
    zoomAt(Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -160, 160) * .0022), ...local(e.clientX, e.clientY));
    settle();
  }, { passive: false });

  const focusPoint = () => (selected ? toScreen(selected.x, selected.y) : [size.w / 2, size.h / 2]);
  stage.addEventListener('keydown', (e) => {
    if (!map || e.ctrlKey || e.metaKey || e.altKey) return;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!move && !['+', '=', '-'].includes(e.key)) return;
    e.preventDefault();
    moving();
    if (move) { view.x += move[0] * 90 / view.k; view.y += move[1] * 90 / view.k; limit(); redraw(); }
    else zoomAt(e.key === '-' ? 1 / 1.35 : 1.35, ...focusPoint());
    settle();
  });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(true); });
  for (const [button, factor] of [[zoomIn, 1.6], [zoomOut, 1 / 1.6]]) {
    button.addEventListener('click', () => { if (map) { moving(); zoomAt(factor, ...focusPoint()); settle(0); } });
  }
  showAll.addEventListener('click', () => { if (map) { close(false); fly(home); touched = false; } });
  panel.querySelector('.map-close').addEventListener('click', () => close(true));

  // Start-up ------------------------------------------------------------------------------------
  function resize() {
    size = { w: stage.clientWidth, h: stage.clientHeight };
    if (!map || !size.w) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size.w * ratio);
    canvas.height = Math.round(size.h * ratio);
    const [w, thumb, h] = phone() ? size.w < 350 ? [88, 48, 70] : [98, 54, 77] : size.w < 1000 ? [136, 78, 124] : [148, 86, 134];
    cardSize = { w, h };
    for (const [key, v] of [['--card-w', w], ['--thumb-h', thumb], ['--card-h', h]]) stage.style.setProperty(key, `${v}px`);
    sheet = overview = null;
    motion = 'still';
    findHome();
    if (!touched) view = { ...home };
    limit();
    stories.forEach((s) => { s.placed = false; });
    arrange();
    redraw();
  }

  let loading = false;
  function load() {
    if (map || loading) return;
    loading = true;
    status.hidden = false;
    status.textContent = t('map_loading');
    const script = document.createElement('script');
    script.src = 'map/data/genova.js';
    script.onload = () => {
      map = window.GENOVA_MAP;
      paths = Object.fromEntries(['land', 'ponds', 'green', 'squares', 'near', 'far', 'stories', 'lift', 'rail']
        .map((key) => [key, new Path2D(map[key])]));
      paths.roads = map.roads.map((d) => new Path2D(d));
      relief = new Image();
      relief.onload = () => { sheet = overview = null; redraw(); };
      relief.src = 'map/data/relief.webp';
      stories.forEach((s) => { [s.x, s.y] = project(s.lat, s.lon); });
      status.hidden = true;
      layers.forEach((layer) => { layer.hidden = false; });
      resize();
    };
    script.onerror = () => { script.remove(); loading = false; status.textContent = t('map_error'); };
    document.head.append(script);
  }

  layers.forEach((layer) => { layer.hidden = true; });
  new ResizeObserver(resize).observe(stage);
  document.addEventListener('storieslang', () => {
    fillPanel();
    if (!status.hidden) status.textContent = t(loading ? 'map_loading' : 'map_error');
    redraw();
  });

  // Tiles or map --------------------------------------------------------------------------------
  const KEY = 'genova-stories-view';
  const buttons = Array.from(document.querySelectorAll('.view-switch button'));
  function show(mode) {
    document.body.classList.toggle('map-view', mode === 'map');
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === mode)));
    if (mode === 'map') load();
  }
  // Remember the choice, so coming back from a story returns to the same view.
  buttons.forEach((b) => b.addEventListener('click', () => {
    const mode = b.dataset.view, url = new URL(location.href);
    show(mode);
    if (mode === 'map') url.searchParams.set('view', 'map'); else url.searchParams.delete('view');
    try { history.replaceState(null, '', url); sessionStorage.setItem(KEY, mode); } catch (_) { /* blocked on file:// or by privacy settings */ }
  }));
  let saved = null;
  try { saved = sessionStorage.getItem(KEY); } catch (_) { /* storage may be blocked */ }
  show((new URLSearchParams(location.search).get('view') || saved) === 'map' ? 'map' : 'tiles');
})();
