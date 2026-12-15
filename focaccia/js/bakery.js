'use strict';

(function (F) {
  const T = THREE;
  const mat = (color, extra) => new T.MeshStandardMaterial({ color, ...extra });
  function lathe(parent, material, points, x = 0, z = 0) {
    const shape = points.map(([r, y]) => new T.Vector2(r, y));
    return F.mesh(parent, new T.LatheGeometry(shape, 56), material, x, 0, z);
  }
  function tray(parent, w, d) {
    const metal = mat(0x514943, { metalness: .26, roughness: .43 });
    const lip = mat(0xa49888, { metalness: .27, roughness: .3 });
    F.box(parent, metal, w, .1, d, 0, .05, 0);
    for (const s of [-1, 1]) {
      F.box(parent, metal, w, .24, .08, 0, .17, s * d / 2);
      F.box(parent, metal, .08, .24, d, s * w / 2, .17, 0);
      F.box(parent, lip, w + .14, .048, .135, 0, .29, s * d / 2);
      F.box(parent, lip, .135, .048, d, s * w / 2, .29, 0);
    }
  }

  function ovenMitts(carrier) {
    const quilt = F.texture(256, 256, (g, w, h) => {
      g.fillStyle = '#a53426';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#da8261';
      g.lineWidth = 2;
      for (let i = -w; i <= w; i += 64) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + w, h);
        g.moveTo(i + w, 0);
        g.lineTo(i, h);
        g.stroke();
      }
    });
    const cloth = mat(0xffffff, { map: quilt, bumpMap: quilt, bumpScale: .018 });
    const trim = mat(0x721c12), cotton = mat(0xffecd3);
    const mitts = new T.Group();
    carrier.add(mitts);
    for (const side of [-1, 1]) {
      const hand = new T.Group();
      mitts.add(hand);
      hand.scale.x = side;
      const palm = F.mesh(hand, new T.SphereGeometry(1, 32, 18), cloth, 0, .28, 0);
      palm.scale.set(.46, .284, .78);
      const thumb = F.mesh(hand, palm.geometry, cloth, -.398, .491, -.09);
      thumb.scale.set(.205, .157, .413);
      thumb.rotation.y = .49;
      function cuff(material, z, length, radius) {
        const band = F.mesh(hand, new T.CylinderGeometry(radius, radius * 1.06, length, 28), material, .02, .29, z);
        band.rotation.x = Math.PI / 2;
        band.scale.z = .71;
      }
      cuff(cotton, 4.6, 7.6, .375);
      cuff(cloth, .681, .58, .399);
      cuff(cotton, .79, .076, .416);
      cuff(trim, .958, .073, .432);
    }
    return (bake, span) => {
      mitts.visible = !!bake && bake.grip > 0;
      carrier.visible = bake?.travel !== 1;
      carrier.position.set(0, bake ? .91 * bake.lift : 0, bake ? (span * .7 + 3.6) * bake.travel : 0);
      if (!mitts.visible) return;
      const reach = 1 - bake.grip;
      for (const hand of mitts.children) {
        const side = hand.scale.x;
        hand.position.set(side * (4.32 + 1.5 * reach), .25 * reach, .42 + span * .84 * reach);
        hand.rotation.y = side * (.21 + .17 * reach);
      }
    };
  }

  function coffee(parent, china) {
    const cup = new T.Group();
    parent.add(cup);
    const saucer = lathe(cup, china, [[0, 0], [.82, 0], [1.28, .08], [1.3, .13], [1.28, .15], [.61, .09], [0, .09]]);
    lathe(cup, china, [[.34, .08], [.36, .17], [.56, .27], [.68, .5], [.71, .92], [.66, .92], [.63, .59], [0, .55]]);
    const loop = F.mesh(cup, new T.TorusGeometry(.25, .061, 12, 40), china, .8, .59, 0);
    loop.scale.y = .92;
    const foam = F.texture(384, 384, (g, w, h, rand) => {
      g.fillStyle = '#9b5427';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5600; i++) {
        g.fillStyle = rand() < .5 ? '#fff1c257' : '#4f1a0c36';
        g.fillRect(rand() * w, rand() * h, 2, 2);
      }
      g.translate(192, 192);
      for (let i = 0; i < 6; i++) {
        g.scale(.81, .81);
        g.fillStyle = i % 2 ? '#ce8953' : '#fff5db';
        g.beginPath();
        g.moveTo(0, 150);
        g.bezierCurveTo(-255, -49, -69, -177, 0, -70);
        g.bezierCurveTo(69, -177, 255, -49, 0, 150);
        g.fill();
        g.translate(0, -9);
      }
    });
    const drink = F.mesh(cup, new T.CircleGeometry(.663, 64), mat(0xffffff, { map: foam }), 0, .842, 0);
    drink.rotation.x = -Math.PI / 2;
    return cappuccino => {
      if (cappuccino) cup.scale.setScalar(1.15);
      else cup.scale.set(.55, .67, .55);
      const width = cappuccino ? 1 : .9;
      saucer.scale.set(width, 1, width);
      drink.material.map = cappuccino ? foam : null;
      drink.material.color.setHex(cappuccino ? 0xffffff : 0x552309);
      drink.material.needsUpdate = true;
      cup.position.set(1.97, 0, -.72);
    };
  }

  function bench(scene, bread) {
    const wood = F.texture(1024, 1024, F.wood);
    wood.wrapS = wood.wrapT = T.RepeatWrapping;
    wood.repeat.set(4, 2);
    F.box(scene, mat(0xffffff, { map: wood, bumpMap: wood, bumpScale: .018 }), 42, .4, 24, 0, -.2, 4);
    const china = mat(0xfff8e8, { roughness: .19 });
    const props = new T.Group();
    scene.add(props);
    props.position.z = -3.85;
    const oil = new T.Group();
    props.add(oil);
    oil.position.x = -1.55;
    oil.scale.setScalar(.82);
    const bottle = mat(0x344315, { roughness: .15, metalness: .25 });
    lathe(oil, bottle, [[0, 0], [.45, 0], [.49, .09], [.49, 1.52], [.46, 1.65], [.19, 1.91],
      [.17, 2.57], [.21, 2.58], [.21, 2.7], [0, 2.7]]);
    const cork = lathe(oil, mat(0xb7834b), [[.154, 2.66], [.16, 2.83], [0, 2.83]]);
    const label = F.texture(768, 244, (g, w, h) => {
      g.fillStyle = '#f3e2b2';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#3c4927';
      g.textAlign = 'center';
      for (const x of [0, w / 2, w]) {
        g.font = 'bold 45px Georgia';
        g.fillText('OLIO', x, 140);
        g.font = 'bold 16px Georgia';
        g.fillText('E X T R A V E R G I N E', x, 167);
        for (let i = -1; i <= 1; i++) {
          g.beginPath();
          g.ellipse(x + i * 18, 77, 6, 17, i * .95, 0, 2 * Math.PI);
          g.fill();
        }
      }
    });
    lathe(oil, mat(0xffffff, { map: label }), [[.494, .36], [.494, 1.29]]).rotation.y = .42;
    for (const y of [.45, 1.18]) lathe(oil, bottle, [[.496, y], [.496, y + .028]]);
    const bowl = new T.Group();
    props.add(bowl);
    bowl.position.x = 1.48;
    lathe(bowl, china, [[0, 0], [.31, 0], [.51, .17], [.67, .49], [.61, .49], [.46, .26], [0, .22]]);
    const salt = F.mesh(bowl, new T.SphereGeometry(.57, 36, 18), mat(0xfffdf6), 0, .395, 0);
    salt.scale.y = .21;
    const stream = F.mesh(scene, new T.CylinderGeometry(.037, .055, 1, 12),
      new T.MeshPhongMaterial({ color: 0xe3970a, specular: 0xfff0a1, shininess: 55 }));
    const grains = new T.InstancedMesh(bread.crystal, salt.material, 42);
    scene.add(grains);
    const grain = new T.Object3D();
    const rim = new T.Vector3();
    function season(phase, applying, t, point = [0, 0]) {
      oil.position.set(-1.55, 0, 0);
      bowl.position.set(1.48, 0, 0);
      oil.rotation.z = bowl.rotation.z = 0;
      cork.visible = true;
      stream.visible = grains.visible = false;
      if (!phase || (!applying && phase % 2 === 0)) return;

      const pouring = phase <= 2, item = pouring ? oil : bowl;
      const lift = applying ? 1 - F.clamp((t - .63) / .17, 0, 1) : t;
      item.position.x += (pouring ? -.58 : .42) * lift;
      item.position.y = 1.18 * lift;
      item.position.z = 2.63 * lift;
      item.rotation.z = (pouring ? -.58 : .27) * lift;
      cork.visible = !pouring || lift === 0;
      if (!applying) return;

      // Rotate about the lip so the stream stays attached as the vessel tips.
      const tilt = Math.min(1, t / .18, Math.max(0, (.76 - t) / .14));
      const sweep = F.clamp((t - .18) / .44, 0, 1);
      const x = F.clamp(point[0], -2.3, 2.3) * (1 - sweep) + 1.75 * Math.sin(2 * Math.PI * sweep);
      const z = F.clamp(point[1], -1.4, 1.4) * (1 - sweep) + 1.1 * Math.sin(4 * Math.PI * sweep);
      item.rotation.z += ((pouring ? -1.98 : 1.12) - item.rotation.z) * tilt;
      if (pouring) rim.set(0, 2.7 * oil.scale.y, 0);
      else rim.set(-.64, .49, 0);
      rim.applyQuaternion(item.quaternion);
      item.position.lerp(new T.Vector3(x, 1.72, z - props.position.z).sub(rim), tilt);
      if (t < .18 || t > .62) return;
      if (pouring) {
        stream.visible = true;
        stream.position.set(x, 1.03, z);
        stream.scale.y = 1.39;
      } else {
        grains.visible = true;
        for (let i = 0; i < grains.count; i++) {
          const fall = (sweep * 5 + i * .618) % 1;
          const r = (.05 + fall * .66) * (.5 + i % 5 / 7);
          grain.position.set(x + r * Math.cos(i * 5), 1.72 - 1.33 * fall * fall, z + r * Math.sin(i * 5));
          grain.rotation.set(i, fall * 4, i);
          grain.scale.setScalar(.038);
          grain.updateMatrix();
          grains.setMatrixAt(i, grain.matrix);
        }
        grains.instanceMatrix.needsUpdate = true;
      }
    }
    const cloth = mat(0xffffff, { map: F.texture(512, 512, F.linen), side: T.DoubleSide });
    const towel = F.box(scene, cloth, 2.2, .048, 6, 4.77, .026, .08);
    towel.rotation.y = -.28;
    const veil = new T.PlaneGeometry(5.1, 3.3, 48, 30);
    const p = veil.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, .043 * Math.sin(x * 12 + y) - .6 * (Math.abs(x / 2.55) ** 8 + Math.abs(y / 1.65) ** 6));
    }
    veil.computeVertexNormals();
    const cover = F.mesh(scene, veil, cloth);
    cover.rotation.x = -Math.PI / 2;
    const paper = F.box(scene, mat(0xffecc7), 5.65, .022, 3.64);
    paper.rotation.y = -.095;
    const close = new T.Group();
    scene.add(close);
    tray(close, 7.89, 4.87);
    const breakfast = new T.Group();
    scene.add(breakfast);
    const setDrink = coffee(breakfast, china);
    const onion = new T.Group();
    scene.add(onion);
    tray(onion, 5.4, 2.7);
    onion.position.set(-1.7, 0, -3.12);
    onion.rotation.y = -.1;
    const slab = bread.piece(0, F.mark(), true, false);
    slab.position.y = .102;
    slab.scale.set(.68, .73, .54);
    onion.add(slab);
    const rand = F.random(56);
    const onionMat = mat(0xf0ba75);
    for (let i = 0; i < 65; i++) {
      const ring = F.mesh(onion, new T.TorusGeometry(.14 + rand() * .23, .028, 6, 24, 4.4),
        onionMat, rand() * 4.52 - 2.26, .367 + rand() * .032, rand() * 1.82 - .91);
      ring.rotation.set(Math.PI / 2, .12, rand() * 6);
      ring.scale.y = .32 + rand() * .62;
    }
    return { props, oil, bowl, season, cover, paper, close, breakfast, setDrink, onion };
  }

  F.bakery = (canvas, renderer, bread) => {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(34, 1, .08, 70);
    scene.add(new T.HemisphereLight(0xfff6ec, 0xe5b78b, .42));
    const sun = new T.DirectionalLight(0xffecd4, .72);
    sun.position.set(-6, 5, -3.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: .1, far: 24 });
    sun.shadow.normalBias = .011;
    sun.shadow.bias = -.00015;
    scene.add(sun);
    const fill = new T.DirectionalLight(0xfff6e5, .16);
    fill.position.set(4, 2, 3);
    scene.add(fill);
    const desk = bench(scene, bread);
    const food = new T.Group();
    const carrier = new T.Group();
    scene.add(carrier);
    carrier.add(desk.close, food);
    const carry = ovenMitts(carrier);
    const ray = new T.Raycaster();
    let key, step, animation, anchor, previousDay, previousBreak = 0, previousSpread = [], left = 0;
    let separation = 0;
    const view = { az: 0, el: 0, zoom: 1 };
    let shot, bake;

    function replaceFood(next, mark, baked, oil, plain, split, patches) {
      if (key === next) return;
      key = next;
      const materials = new Set();
      food.traverse(obj => {
        if (!obj.isMesh) return;
        if (obj.geometry !== bread.crystal) obj.geometry.dispose();
        if (!bread.sharedMaterials.includes(obj.material)) materials.add(obj.material);
        if (obj.isInstancedMesh) obj.dispose();
      });
      materials.forEach(m => m.dispose());
      food.clear();
      for (const side of split ? [-1, 1] : [0]) food.add(bread.piece(side, mark, baked, oil, { plain, patches }));
    }

    // Camera target, azimuth, elevation and minimum horizontal/vertical framing.
    function preset(s) {
      const [x, z] = s.mark || [0, 0];
      switch (step) {
        case 'rest': return [0, .46, 0, .21, .28, 6.65, 3.75];
        case 'tray': return [0, .38, -.64, .07, .92, 9.8, 8.1];
        case 'press': return [0, .36, -.48, .04, 1.03, 9.55, 8.1];
        case 'oil': return s.season < 4 ? [0, .45, -.84, 0, .91, 10.2, 8.7] :
          s.oil === 1 ? [2.82, .46, 1.61, .26, .48, 3.75, 2.4] :
          [x, .4, z, -.22, .58, 4.46, 2.86];
        case 'oven': return [0, .42, 0, 0, .95, 9.7, 6.1];
        case 'order': return [0, .34, -.44, -.27, .72, 7.9, 4.75];
        case 'break': return [0, .47, 0, .07, [ .58, 1.28, .32 ][s.break], 7.42, s.break === 2 ? 3.3 : 4.5];
        case 'breakfast': return [0, .76, 0, -.12, .51, 9.1, 5.15];
      }
    }

    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      left = document.body.classList.contains('clean') || innerWidth <= 860 ? 0 :
        document.querySelector('aside').getBoundingClientRect().right;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.setViewOffset(w, h, -left / 2, -Math.min(20, h * .07), w, h);
      F.street(document.querySelector('#street'), previousDay, left);
    }

    function render() {
      const [x, y, z, , , width, height] = shot;
      const landscape = canvas.clientHeight < 240 && canvas.clientWidth - left > 460;
      const padding = landscape && ['tray', 'press', 'oil'].includes(step) ? 16 : 48;
      const framing = bake ? 1 + .27 * bake.grip : 1;
      const span = framing * Math.max(width * canvas.clientHeight / (canvas.clientWidth - left),
        height * canvas.clientHeight / Math.max(1, canvas.clientHeight - padding));
      carry(bake, span);
      const d = span / (2 * Math.tan(camera.fov * Math.PI / 360)) * view.zoom;
      const horizontal = d * Math.cos(view.el);
      camera.position.set(x + horizontal * Math.sin(view.az), y + d * Math.sin(view.el), z + horizontal * Math.cos(view.az));
      camera.lookAt(x, y, z);
      renderer.render(scene, camera);
      let point;
      if (step === 'breakfast') {
        // Frame both objects in screen space as the camera orbits the table.
        const projection = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        const bounds = new T.Box3().setFromObject(food).applyMatrix4(projection);
        bounds.union(new T.Box3().setFromObject(desk.breakfast).applyMatrix4(projection));
        point = bounds.getCenter(new T.Vector3());
        point.y = bounds.max.y;
      } else {
        point = anchor().project(camera);
      }
      return [(1 + point.x) * canvas.clientWidth / 2, (1 - point.y) * canvas.clientHeight / 2, left];
    }

    function set(id, s, action, point) {
      const changed = step !== id;
      step = id;
      const day = step === 'breakfast';
      if (day !== previousDay) {
        previousDay = day;
        resize();
      }
      const rest = step === 'rest', order = step === 'order', tearing = step === 'break';
      const serving = day || order || tearing;
      const plain = rest || step === 'tray';
      const baked = serving || (step === 'oven' && s.oven === 1);
      const phase = step === 'oil' ? s.season : 0;
      const oil = baked || step === 'oven' || phase >= 2;
      const mark = s.mark || (step === 'press' ? null : F.mark());
      const split = serving || rest;
      const oldTop = !changed && action === 'change' && !split && food.children[0].userData.top.geometry;
      const patches = step === 'press' ? s.press : undefined;
      replaceFood([split, mark, baked, oil, plain, patches].join(':'), mark, baked, oil, plain, split, patches);
      desk.close.visible = !split;
      desk.props.visible = !serving;
      desk.onion.visible = order;
      desk.breakfast.visible = day;
      desk.paper.visible = serving;
      desk.cover.visible = rest;
      if (day) desk.setDrink(s.breakfast);
      const oldShot = shot;
      const next = preset(s);
      const reset = changed || action === 'reset' || action === 'replay' || ['oil', 'break'].includes(id);
      if (reset) Object.assign(view, { az: next[3], el: next[4], zoom: 1 });
      const [mx, mz] = mark || [0, 0];
      const leftPiece = food.children[0];
      const top = leftPiece.userData.top.geometry;
      const morph = oldTop && top !== oldTop;
      const target = morph && ['position', 'color'].map(name => top.attributes[name].array.slice());
      const pool = leftPiece.userData.pools;
      const applying = action === 'season' && phase % 2 === 0;
      const crystals = leftPiece.userData.salt;
      if (crystals) crystals.visible = step !== 'oil' || phase === 4;
      const fromBreak = changed || action === 'reset' ? s.break : previousBreak;
      const startGap = changed ? 0 : separation;
      separation = 0;
      previousBreak = s.break;
      const fromSpread = changed ? s.tray : previousSpread;
      const spread = step === 'tray' && leftPiece.userData.spread(fromSpread, s.tray);
      previousSpread = s.tray;
      anchor = () => {
        if (step === 'oil' && phase === 0) return desk.oil.localToWorld(new T.Vector3(0, .94, 0));
        if (step === 'oil' && phase === 2) return desk.bowl.localToWorld(new T.Vector3(0, .44, 0));
        if (step === 'oil' && phase < 4) return new T.Vector3(0, .4, 0);
        if (rest) return new T.Vector3(0, s.rest ? .83 : .45, .9);
        if (order && !s.order) return new T.Vector3(-1.45, .42, -2.21);
        if (tearing && !s.break || step === 'press' && !s.mark) return new T.Vector3(0, .48, 0);
        if (tearing && s.break === 2) return leftPiece.localToWorld(new T.Vector3(.95, .18, .18));
        if (step === 'oil' && s.oil === 1) return new T.Vector3(2.84, .48, 1.61);
        if (step === 'oven' || step === 'tray') return new T.Vector3(-2.56, .36, 2.33);
        if (serving) return leftPiece.localToWorld(new T.Vector3(.61 + mx, .21, mz));
        return new T.Vector3(mx - .34, .37, mz);
      };
      const animateCamera = !changed && reset && action !== 'reset' && action !== 'replay';
      animation = t => {
        bake = s.bake;
        desk.season(phase, applying, action === 'season' ? t : 1, point);
        const deposited = applying ? F.clamp((t - .21) / .45, 0, 1) : t;
        if (morph) {
          for (const [i, name] of ['position', 'color'].entries()) {
            const attr = top.attributes[name], from = oldTop.attributes[name].array;
            for (let j = 0; j < attr.array.length; j++) {
              attr.array[j] = from[j] + deposited * (target[i][j] - from[j]);
            }
            attr.needsUpdate = true;
          }
          top.computeVertexNormals();
        }
        if (applying && phase === 2) {
          pool.material.opacity = .74 * deposited;
          pool.position.y = -.07 * (1 - deposited);
        }
        if (applying && phase === 4) {
          crystals.count = Math.floor(crystals.instanceMatrix.count * deposited);
        }
        shot = next;
        if (animateCamera) {
          const progress = applying ? F.clamp((t - .76) / .24, 0, 1) : t;
          shot = next.map((v, i) => oldShot[i] + (v - oldShot[i]) * progress);
          view.az = shot[3];
          view.el = shot[4];
        }
        food.scale.setScalar(1);
        if (spread) {
          spread(t);
          const count = fromSpread.length + (s.tray.length - fromSpread.length) * t;
          food.scale.y = 1 + (1 - count / F.patches.length) * 1.55;
        }
        food.position.set(0, split ? .028 : .107, 0);
        if (rest) {
          const rise = s.rest ? t : 0;
          food.scale.set(.84 + .16 * rise, 1.25 + rise * 1.26, .87 + .13 * rise);
          desk.cover.position.set(0, 1.15 + t * 2.2, -t * 4.2);
          desk.cover.visible = t < .98;
        }
        if (order) food.position.z = s.order ? -.27 * (1 - t) : -.27;
        if (day) food.position.set(-1.43, .028, .35);
        desk.paper.position.set(day ? -1.43 : 0, .012, day ? .35 : order ? 1.82 * (s.order ? 1 - t : 1) : 0);
        if (day) desk.paper.scale.set(.91, 1, .94);
        else desk.paper.scale.setScalar(1);
        if (split) food.children.forEach((piece, i) => {
          const sign = i ? 1 : -1;
          const open = day ? 1 : tearing && s.break ? (fromBreak ? 1 : startGap + (1 - startGap) * t) : 0;
          const inside = tearing && s.break === 2;
          const turn = tearing && fromBreak === 2 ? 1 - t : 0;
          piece.position.set(sign * (.95 + open * (day ? .19 : .69)), 0, day ? sign * .13 : 0);
          piece.rotation.y = sign * open * (.13 + .86 * (turn + (inside ? t : 0)));
        });
      };
    }
    return {
      set, resize, view, render, progress: t => animation(t),
      pull(amount) {
        separation = amount;
        food.children.forEach((piece, i) => {
          piece.position.x = (i ? 1 : -1) * (.95 + .69 * amount);
        });
      },
      pick(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        ray.setFromCamera({ x: 2 * (clientX - rect.left) / rect.width - 1,
          y: 1 - 2 * (clientY - rect.top) / rect.height }, camera);
        if (step === 'oil') {
          if (ray.intersectObject(desk.oil, true).length) return 'bottle';
          if (ray.intersectObject(desk.bowl, true).length) return 'bowl';
        }
        const hit = ray.intersectObjects(food.children, true)[0];
        return hit ? [hit.point.x, hit.point.z] : null;
      }
    };
  };
})(window.FG);
