'use strict';
/* Authentic 3D Corso Dogali Wrought-Iron "Galletto" (Rooster) Sign + Interactive 3D Close-Up Inspector.
   Modeled directly from the real AMT Genova cantilevered steel sign at Corso Dogali (Wikimedia Commons:
   File:Genova winda znak.jpg):
   - Dark slate-charcoal cut-steel bracket bolted to the ochre Genoese palazzo facade
   - Diagonal tension stay cable + turnbuckle clevis
   - Genoese crimson top bar: "ASCENSORE | CASTELLO D'ALBERTIS MONTEGALLETTO"
   - Rounded white AMT Genova plate: blue elevator pictogram + "Ascensore Montegalletto Balbi-Dogali · Dogali"
   - Outer-tip crowing cut-steel rooster (galletto) perched above a crimson semicircular steel pulley/tail disk. */
(function () {
  const T = THREE;

  // Double-sided canvas texture for the crimson top bar
  function topBarTex() {
    return MG.canvasTex(1024, 160, (g, w, h) => {
      g.fillStyle = '#993a3a';
      g.fillRect(0, 0, w, h);
      // subtle brushed painted-steel vertical grain
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fillRect(0, 0, w, 14);
      g.fillStyle = 'rgba(0,0,0,0.16)';
      g.fillRect(0, h - 14, w, 14);

      g.fillStyle = '#f5f0e4';
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      g.font = '600 84px "Palatino Linotype", "Book Antiqua", Georgia, serif';
      g.fillText('ASCENSORE', 148, h * 0.54);

      g.font = '600 37px "Palatino Linotype", "Book Antiqua", Georgia, serif';
      g.fillText("CASTELLO D\u2019ALBERTIS", 626, h * 0.34);
      g.fillText('MONTEGALLETTO', 626, h * 0.69);
    });
  }

  // Double-sided canvas texture for the rounded white AMT Genova "Dogali" sign plate
  function amtPlateTex() {
    return MG.canvasTex(1024, 280, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      // Rounded white enamel plate with metallic border
      const r = 34;
      g.fillStyle = '#f4f4f1';
      g.beginPath();
      g.moveTo(r, 8); g.lineTo(w - r, 8); g.quadraticCurveTo(w - 8, 8, w - 8, r);
      g.lineTo(w - 8, h - r); g.quadraticCurveTo(w - 8, h - 8, w - r, h - 8);
      g.lineTo(r, h - 8); g.quadraticCurveTo(8, h - 8, 8, h - r);
      g.lineTo(8, r); g.quadraticCurveTo(8, 8, r, 8);
      g.closePath();
      g.fill();
      g.strokeStyle = '#adb4b9';
      g.lineWidth = 8;
      g.stroke();

      // Blue elevator pictogram badge on left
      const bx = 38, by = 46, bs = 186, br = 24;
      g.fillStyle = '#24589d';
      g.beginPath();
      g.moveTo(bx + br, by); g.lineTo(bx + bs - br, by); g.quadraticCurveTo(bx + bs, by, bx + bs, by + br);
      g.lineTo(bx + bs, by + bs - br); g.quadraticCurveTo(bx + bs, by + bs, bx + bs - br, by + bs);
      g.lineTo(bx + br, by + bs); g.quadraticCurveTo(bx, by + bs, bx, by + bs - br);
      g.lineTo(bx, by + br); g.quadraticCurveTo(bx, by, bx + br, by);
      g.closePath();
      g.fill();

      // Inner white cabin frame + up/down arrows + 2 commuter figures
      g.strokeStyle = '#f8f9fa';
      g.fillStyle = '#f8f9fa';
      g.lineWidth = 7;
      // Down arrow (top-left) & Up arrow (top-right)
      g.beginPath();
      g.moveTo(bx + 60, by + 22); g.lineTo(bx + 60, by + 62);
      g.moveTo(bx + 46, by + 48); g.lineTo(bx + 60, by + 64); g.lineTo(bx + 74, by + 48);
      g.moveTo(bx + 126, by + 64); g.lineTo(bx + 126, by + 24);
      g.moveTo(bx + 112, by + 38); g.lineTo(bx + 126, by + 22); g.lineTo(bx + 140, by + 38);
      g.stroke();
      // Elevator box
      g.strokeRect(bx + 36, by + 76, 114, 86);
      // Two stylized rider silhouettes
      [bx + 74, bx + 112].forEach((px) => {
        g.beginPath(); g.arc(px, by + 99, 10, 0, Math.PI * 2); g.fill();
        g.fillRect(px - 10, by + 113, 20, 26);
        g.fillRect(px - 8, by + 139, 6, 17);
        g.fillRect(px + 2, by + 139, 6, 17);
      });

      // Top-right AMTGenova logo
      g.textBaseline = 'middle';
      g.textAlign = 'right';
      g.font = '700 34px system-ui, "Segoe UI", Arial, sans-serif';
      g.fillStyle = '#c43640';
      g.fillText('AMT', w - 168, 52);
      g.fillStyle = '#606870';
      g.fillText('Genova', w - 46, 52);

      // Subtitle + Bold "Dogali"
      g.textAlign = 'left';
      g.fillStyle = '#4e5860';
      g.font = '500 40px system-ui, "Segoe UI", Arial, sans-serif';
      g.fillText('Ascensore Montegalletto ', 254, 118);
      const sw = g.measureText('Ascensore Montegalletto ').width;
      g.font = '700 40px system-ui, "Segoe UI", Arial, sans-serif';
      g.fillStyle = '#36414a';
      g.fillText('Balbi-Dogali', 254 + sw, 118);

      g.font = '700 94px system-ui, "Segoe UI", Arial, sans-serif';
      g.fillStyle = '#3a4650';
      g.fillText('Dogali', 252, 204);
    });
  }

  // The eye and the larger opening in the bracket are both pierced through the steel.
  function buildRoosterGeo() {
    const s = new T.Shape();
    s.moveTo(-0.24, -0.43);
    s.lineTo(-0.105, -0.43);
    s.lineTo(-0.105, -0.145);
    s.lineTo(0, -0.145);
    s.bezierCurveTo(0.176, -0.145, 0.197, 0.112, 0.025, 0.145);
    // Diagonal cut above the red disc, then the breast and throat.
    s.lineTo(0.139, 0.327);
    s.lineTo(0.132, 0.288);
    s.quadraticCurveTo(0.233, 0.252, 0.279, 0.163);
    s.bezierCurveTo(0.335, 0.323, 0.235, 0.458, 0.088, 0.478);
    s.quadraticCurveTo(0.052, 0.484, 0.050, 0.52);
    s.bezierCurveTo(0.087, 0.501, 0.101, 0.543, 0.079, 0.58);
    // Two curved mandibles separated by a deep, open notch.
    s.bezierCurveTo(0.093, 0.625, 0.169, 0.615, 0.191, 0.693);
    s.quadraticCurveTo(0.136, 0.657, 0.077, 0.658);
    s.bezierCurveTo(0.116, 0.719, 0.167, 0.749, 0.214, 0.742);
    s.quadraticCurveTo(0.164, 0.788, 0.093, 0.759);
    // The comb sweeps back from small teeth into a rounded rear lobe.
    s.quadraticCurveTo(0.095, 0.803, 0.077, 0.835);
    s.lineTo(0.065, 0.817);
    s.lineTo(0.055, 0.849);
    s.lineTo(0.039, 0.824);
    s.lineTo(0.035, 0.87);
    s.lineTo(0.009, 0.842);
    s.lineTo(0.006, 0.902);
    s.lineTo(-0.029, 0.858);
    s.quadraticCurveTo(-0.039, 0.905, -0.068, 0.955);
    s.quadraticCurveTo(-0.093, 0.899, -0.097, 0.845);
    s.quadraticCurveTo(-0.137, 0.868, -0.168, 0.865);
    s.quadraticCurveTo(-0.148, 0.835, -0.145, 0.796);
    s.lineTo(-0.206, 0.803);
    s.lineTo(-0.164, 0.743);
    s.quadraticCurveTo(-0.198, 0.748, -0.24, 0.736);
    s.lineTo(-0.203, 0.674);
    s.lineTo(-0.248, 0.666);
    s.bezierCurveTo(-0.217, 0.583, -0.156, 0.572, -0.103, 0.651);
    s.bezierCurveTo(-0.116, 0.547, -0.214, 0.491, -0.107, 0.333);
    s.lineTo(-0.24, 0.31);
    s.closePath();

    for (const [x, y, r] of [[0, 0, 0.062], [0.017, 0.68, 0.016]]) {
      const hole = new T.Path();
      hole.absarc(x, y, r, 0, Math.PI * 2, true);
      s.holes.push(hole);
    }

    const geo = new T.ExtrudeGeometry(s, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.002,
      bevelSegments: 2,
      curveSegments: 10
    });
    geo.translate(0, 0, -0.021);
    return geo;
  }

  // Semicircular crimson steel tail / pulley-wheel disk wrapping behind the rooster
  function buildTailDiskGeo() {
    const s = new T.Shape();
    s.absarc(0, 0, 0.32, -Math.PI * 0.59, Math.PI * 0.4, false);
    s.absarc(0, 0, 0.105, Math.PI * 0.4, -Math.PI * 0.59, true);
    s.closePath();
    const geo = new T.ExtrudeGeometry(s, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 24
    });
    geo.translate(0, 0, -0.014);
    return geo;
  }

  // Shared cached textures & materials so every sign instance is crisp & zero-overhead
  let shared = null;
  function getShared() {
    if (shared) return shared;
    const tTex = topBarTex();
    const aTex = amtPlateTex();
    shared = {
      slate: MG.metal(0x354c61, { roughness: 0.65, metalness: 0.20 }),
      crimson: MG.paint(0x993a3a, { roughness: 0.42 }),
      bolt: MG.metal(0xd5dce2, { roughness: 0.24, metalness: 0.88 }),
      cable: MG.metal(0x454e56, { roughness: 0.38, metalness: 0.78 }),
      topFace: new T.MeshStandardMaterial({ map: tTex, roughness: 0.42, metalness: 0.12 }),
      amtFace: new T.MeshStandardMaterial({ map: aTex, roughness: 0.34, metalness: 0.06, transparent: true }),
      whiteRim: MG.paint(0xd8dcd9, { roughness: 0.45 }),
      roosterGeo: buildRoosterGeo(),
      tailGeo: buildTailDiskGeo()
    };
    return shared;
  }

  /* ---- Blender GLB Loader (with automatic procedural fallback for file:// offline use) ---- */
  let glbTemplate = null, glbState = 'idle'; // 'idle' | 'loading' | 'ready' | 'failed'
  const glbWaiters = [];

  function cloneGlbInto(holder, opts) {
    if (!glbTemplate) return;
    while (holder.children.length) holder.remove(holder.children[0]);
    const inst = glbTemplate.clone(true);
    const hideStay = opts && opts.stay === false;
    inst.traverse((o) => {
      if (hideStay && o.name && /Stay|Turnbuckle|Anchor/i.test(o.name)) {
        o.visible = false;
      }
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    holder.add(inst);
  }

  function requestGlb(holder, opts) {
    if (glbState === 'ready') { cloneGlbInto(holder, opts); return; }
    if (glbState === 'failed' || typeof T.GLTFLoader !== 'function') return;
    glbWaiters.push({ holder, opts });
    if (glbState === 'loading') return;
    glbState = 'loading';
    try {
      const loader = new T.GLTFLoader();
      loader.load(
        'assets/galletto_sign.glb',
        (gltf) => {
          glbTemplate = gltf.scene;
          glbState = 'ready';
          while (glbWaiters.length) {
            const w = glbWaiters.shift();
            cloneGlbInto(w.holder, w.opts);
          }
          window.dispatchEvent(new Event('galletto-loaded'));
        },
        undefined,
        () => {
          glbState = 'failed';
          glbWaiters.length = 0; // keep procedural fallback seamlessly
        }
      );
    } catch (_) {
      glbState = 'failed';
      glbWaiters.length = 0;
    }
  }

  /**
   * Build the real Corso Dogali cantilevered wrought-iron Galletto sign.
   * Uses the Blender-sculpted assets/galletto_sign.glb when served over HTTP(S),
   * with an instant procedural Three.js version shown immediately / as offline fallback.
   * Local coordinates: wall mounting face at x = 0, sign cantilevers out along +x to x ≈ 2.25 m,
   * center of sign at y = 0, front/back faces along ±z.
   */
  MG.buildGallettoSign = function (opts) {
    opts = opts || {};
    const S = getShared();
    const g = new T.Group();
    const scale = opts.scale || 1;
    g.scale.setScalar(scale);

    // 1. Wall-mounting steel backplates (dark slate + layered crimson accents)
    MG.box(0.14, 0.96, 0.055, S.slate, g, 0.07, -0.06, 0, 3);
    MG.box(0.13, 0.86, 0.042, S.crimson, g, 0.19, -0.14, 0.012, 3);
    MG.box(0.12, 0.78, 0.040, S.crimson, g, 0.46, -0.26, -0.010, 3);
    MG.box(0.10, 0.62, 0.036, S.slate, g, 0.56, -0.20, 0.012, 2);

    // 2. Top Genoese crimson bar ("ASCENSORE CASTELLO D'ALBERTIS MONTEGALLETTO")
    const barW = 1.66, barH = 0.22, barD = 0.044;
    MG.box(barW, barH, barD, S.crimson, g, 0.96, 0.29, 0, 3);
    [-1, 1].forEach((side) => {
      const p = new T.Mesh(new T.PlaneGeometry(barW - 0.02, barH - 0.01), S.topFace);
      p.position.set(0.96, 0.29, side * (barD * 0.5 + 0.002));
      if (side < 0) p.rotation.y = Math.PI;
      g.add(p);
    });

    // 3. Lower horizontal dark slate-steel main beam
    MG.box(1.74, 0.14, 0.048, S.slate, g, 0.96, -0.19, 0, 3);

    // 4. Diagonal lower brace strut + gusset bracket (just like the photo!)
    const brace = MG.box(1.22, 0.10, 0.042, S.slate, g, 1.12, -0.44, 0, 3);
    brace.rotation.z = 0.28;
    MG.box(0.14, 0.28, 0.038, S.slate, g, 0.68, -0.34, 0, 2);

    // 5. Rounded white AMT Genova "Dogali" nameplate nestled between the bars
    const plateW = 1.24, plateH = 0.34, plateD = 0.056;
    MG.rbox(plateW, plateH, plateD, 0.035, 'z', S.whiteRim, g, 1.07, 0.02, 0, 3);
    [-1, 1].forEach((side) => {
      const p = new T.Mesh(new T.PlaneGeometry(plateW - 0.02, plateH - 0.01), S.amtFace);
      p.position.set(1.07, 0.02, side * (plateD * 0.5 + 0.002));
      if (side < 0) p.rotation.y = Math.PI;
      g.add(p);
    });

    // 6. Stainless hex bolt heads on wall & beam joints
    [[0.22, 0.29], [0.34, 0.29], [0.22, -0.19], [0.34, -0.19], [0.19, 0.08], [0.46, -0.42]].forEach((pt) => {
      MG.cyl(0.018, 0.072, 'z', S.bolt, g, pt[0], pt[1], 0, 1, 6);
    });

    // 7. Iconic cut-steel Galletto (rooster) + crimson semicircular pulley/tail disk at outer tip!
    const tip = MG.group(g, 1.98, 0.09, 0);
    MG.mesh(S.roosterGeo, S.slate, tip, 0, 0, 0, 3);
    MG.mesh(S.tailGeo, S.crimson, tip, 0, 0, -0.004, 3);

    // 8. Diagonal steel tension stay cable + silver turnbuckle clevis
    if (opts.stay !== false) {
      const pStart = new T.Vector3(1.74, 0.40, 0);
      const pEnd = new T.Vector3(0.04, 1.72, 0);
      const dir = new T.Vector3().subVectors(pEnd, pStart);
      const len = dir.length();
      const wire = MG.cyl(0.011, len, 'y', S.cable, g, 0, 0, 0, 0, 8);
      wire.position.copy(pStart).addScaledVector(dir, 0.5);
      wire.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize());
      const tb = MG.cyl(0.024, 0.20, 'y', S.bolt, g, 0, 0, 0, 1, 10);
      tb.position.copy(pStart).addScaledVector(dir, 0.12);
      tb.quaternion.copy(wire.quaternion);
      MG.box(0.06, 0.14, 0.10, S.slate, g, 0.03, 1.72, 0, 1);
    }

    requestGlb(g, opts);
    return g;
  };

  /* ---- Interactive 3D Close-Up Modal Inspector ---- */
  let modalEl = null, canvasEl = null, titleEl = null, descEl = null, hintEl = null, closeBtn = null, resetBtn = null;
  let mRen = null, mScene = null, mCam = null, mSign = null, rafId = 0, isOpen = false;
  let yaw = 0.34, pitch = 0.12, dist = 3.6, tYaw = 0.34, tPitch = 0.12, tDist = 3.6;
  let idleTime = 0, userOrbited = false;
  let previousFocus;
  MG.inspectingSign = () => isOpen;

  function updateModalCopy() {
    if (!modalEl) return;
    const G = MG_I18N.GALLETTO[MG.lang];
    titleEl.textContent = G.title;
    descEl.innerHTML = G.desc;
    hintEl.textContent = G.hint;
    resetBtn.textContent = MG_I18N.UI[MG.lang].reset;
    closeBtn.setAttribute('aria-label', G.closeAria);
  }

  function buildBackdrop(scene) {
    // Warm ochre Genoese palazzo facade corner + classic stucco cornice & shuttered window edge
    const plasterT = MG.concreteTex(91, 0xc39c62, 10);
    plasterT.repeat.set(2, 2);
    const wallMat = new T.MeshStandardMaterial({ map: plasterT, roughness: 0.90 });
    const trimMat = MG.mat(0xa88652, { roughness: 0.88 });
    const stoneMat = MG.mat(0x887d6d, { roughness: 0.92 });
    const shutterMat = MG.paint(0x3a4d3c, { roughness: 0.65 }); // classic Genoese green persiana

    const wall = MG.group(scene, -0.05, 0, 0);
    // Main facade pier behind x = 0
    MG.box(0.45, 5.2, 4.4, wallMat, wall, -0.22, 0.3, 0, 2);
    // Carved horizontal cornice & lower quoins
    MG.box(0.54, 0.14, 4.45, trimMat, wall, -0.22, -0.82, 0, 2);
    MG.box(0.54, 0.16, 4.45, trimMat, wall, -0.22, 1.98, 0, 2);
    // Recessed window casing on the +z side of the pier for architectural context
    MG.box(0.12, 1.9, 0.95, stoneMat, wall, 0.01, 0.72, -1.35, 2);
    MG.box(0.06, 1.65, 0.76, MG.glass(0x1f303d, 0.72), wall, 0.04, 0.72, -1.35, 0);
    MG.box(0.08, 1.72, 0.38, shutterMat, wall, 0.06, 0.72, -0.78, 1);
  }

  function ensureModal() {
    if (modalEl) return;
    modalEl = document.getElementById('galletto-modal');
    if (!modalEl) return;
    canvasEl = modalEl.querySelector('canvas');
    titleEl = modalEl.querySelector('.gm-title');
    descEl = modalEl.querySelector('.gm-desc');
    hintEl = modalEl.querySelector('.gm-hint');
    closeBtn = modalEl.querySelector('.gm-close');
    resetBtn = modalEl.querySelector('.gm-reset');

    // Dedicated crisp Three.js renderer inside the inspector modal
    mRen = new T.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });
    mRen.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mRen.outputEncoding = T.sRGBEncoding;
    mRen.toneMapping = T.ACESFilmicToneMapping;
    mRen.toneMappingExposure = 1.08;
    mRen.shadowMap.enabled = true;
    mRen.shadowMap.type = T.PCFSoftShadowMap;

    mScene = new T.Scene();
    mScene.background = new T.Color(0xd3dfe6);
    if (MG.envTex) mScene.environment = MG.envTex;

    mScene.add(new T.HemisphereLight(0xf6f9fc, 0x8e7c64, 0.65));
    const sun = new T.DirectionalLight(0xfff4df, 1.25);
    sun.position.set(4.5, 6.5, 5.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera;
    sc.left = -3; sc.right = 3; sc.bottom = -3; sc.top = 3; sc.near = 1; sc.far = 20;
    sun.shadow.bias = -0.0005;
    mScene.add(sun);

    const fill = new T.DirectionalLight(0xcde0f2, 0.45);
    fill.position.set(-3, 2, -4.5);
    mScene.add(fill);

    buildBackdrop(mScene);
    mSign = MG.buildGallettoSign({ scale: 1.0, stay: true });
    mSign.position.set(0, 0.05, 0);
    mScene.add(mSign);

    mCam = new T.PerspectiveCamera(34, 1.5, 0.1, 40);

    // Orbit + zoom interactions on modal canvas
    MG.orbitControls(canvasEl, (dx, dy) => {
      userOrbited = true;
      tYaw = MG.clamp(tYaw - dx * 0.0085, -1.45, 1.45);
      tPitch = MG.clamp(tPitch + dy * 0.007, -0.52, 0.72);
    }, (factor) => {
      tDist = MG.clamp(tDist * factor, 1.85, 5.4);
    });

    resetBtn.addEventListener('click', () => {
      tYaw = 0.34; tPitch = 0.12; tDist = 3.55; userOrbited = false;
    });
    closeBtn.addEventListener('click', MG.closeGallettoModal);
    modalEl.addEventListener('click', (e) => { if (e.target === modalEl) MG.closeGallettoModal(); });
    window.addEventListener('keydown', (e) => { if (isOpen && e.key === 'Escape') MG.closeGallettoModal(); });
  }

  function resizeModal() {
    if (!mRen || !canvasEl) return;
    const rect = canvasEl.parentElement.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
    mRen.setSize(w, h, false);
    mCam.aspect = w / h;
    mCam.zoom = Math.min(1, mCam.aspect / 1.32);
    mCam.updateProjectionMatrix();
  }

  function tickModal() {
    if (!isOpen) return;
    rafId = requestAnimationFrame(tickModal);
    idleTime += 0.016;
    const goalYaw = userOrbited ? tYaw : 0.34 + Math.sin(idleTime * 0.55) * 0.22;
    yaw += (goalYaw - yaw) * 0.12;
    pitch += (tPitch - pitch) * 0.12;
    dist += (tDist - dist) * 0.12;

    const targetX = 1.12, targetY = 0.24, targetZ = 0;
    const cp = Math.cos(pitch);
    mCam.position.set(
      targetX + Math.sin(yaw) * cp * dist,
      targetY + Math.sin(pitch) * dist,
      targetZ + Math.cos(yaw) * cp * dist
    );
    mCam.lookAt(targetX, targetY, targetZ);
    mRen.render(mScene, mCam);
  }

  MG.openGallettoModal = function () {
    ensureModal();
    if (!modalEl) return;
    updateModalCopy();
    modalEl.hidden = false;
    isOpen = true;
    previousFocus = document.activeElement;
    document.getElementById('app').inert = true;
    closeBtn.focus({ preventScroll: true });
    userOrbited = false;
    tYaw = 0.34; tPitch = 0.12; tDist = 3.55;
    yaw = 0.55; pitch = 0.16; dist = 4.1;
    resizeModal();
    cancelAnimationFrame(rafId);
    tickModal();
  };

  MG.closeGallettoModal = function () {
    if (!modalEl) return;
    isOpen = false;
    cancelAnimationFrame(rafId);
    modalEl.hidden = true;
    document.getElementById('app').inert = false;
    if (previousFocus && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
  };

  MG.refreshGallettoModal = function () {
    if (isOpen) { updateModalCopy(); resizeModal(); }
  };

  window.addEventListener('resize', () => { if (isOpen) resizeModal(); });
})();
