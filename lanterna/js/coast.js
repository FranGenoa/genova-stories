'use strict';
/* A common distant shoreline for the two exterior views. The skyline is an
   illustration, not surveyed terrain. Foreground port equipment is in 3D. */
(function () {
  const T = THREE;
  const tau = Math.PI * 2;

  LN.strut = (parent, mat, a, b, radius) => {
    const from = new T.Vector3(...a), to = new T.Vector3(...b);
    const mid = from.clone().lerp(to, 0.5);
    const bar = LN.cyl(radius, radius, from.distanceTo(to), 'y', mat, parent, mid.x, mid.y, mid.z, 0, 6);
    bar.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize());
    return bar;
  };

  // Batch repeated static details without baking in their parent's transform.
  LN.batch = group => {
    const sets = new Map();
    for (const mesh of group.children) {
      if (!mesh.isMesh || !['BoxGeometry', 'CylinderGeometry'].includes(mesh.geometry.type)) continue;
      const key = [mesh.geometry.type, mesh.material.id, mesh.castShadow, mesh.receiveShadow].join(':');
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(mesh);
    }
    sets.forEach(items => {
      if (items.length < 3) return;
      const first = items[0], box = first.geometry.type === 'BoxGeometry';
      const unit = box ? new T.BoxGeometry() : new T.CylinderGeometry(1, 1, 1, 8);
      const instances = new T.InstancedMesh(unit, first.material, items.length);
      instances.castShadow = first.castShadow;
      instances.receiveShadow = first.receiveShadow;
      items.forEach((mesh, i) => {
        const p = mesh.geometry.parameters;
        const scale = box ? new T.Vector3(p.width, p.height, p.depth) : new T.Vector3(p.radiusTop, p.height, p.radiusTop);
        mesh.updateMatrix();
        instances.setMatrixAt(i, mesh.matrix.clone().scale(scale));
        group.remove(mesh);
        mesh.geometry.dispose();
      });
      group.add(instances);
    });
  };

  let glowTex;
  LN.glow = (parent, x, y, z, color, size) => {
    if (!glowTex) glowTex = LN.canvasTex(128, 128, ctx => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      ['#fff', '#ffffff90', '#ffffff24', '#ffffff00'].forEach((c, i) => g.addColorStop([0, .09, .4, 1][i], c));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    });
    const sprite = new T.Sprite(new T.SpriteMaterial({
      map: glowTex, color: LN.lin(color), transparent: true, blending: T.AdditiveBlending,
      depthWrite: false, toneMapped: false
    }));
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    parent.add(sprite);
    return sprite;
  };

  const skies = {
    day: ['#6296ba', '#ffe8cf', '#acc3cd', '#8ba6b0', '#607f88', '#2b617b'],
    dusk: ['#797fa4', '#ffc590', '#d59780', '#9c7880', '#574e68', '#455b77'],
    night: ['#081637', '#b67d7a', '#655a75', '#393e5e', '#1c2843', '#102e4c'],
    past: ['#7598ab', '#ffe4c4', '#c3b7a6', '#9b9e92', '#597574', '#427e84'],
    fire: ['#252b4d', '#f3a36e', '#b27b67', '#765864', '#36394b', '#253d55']
  };

  function paintShore(ctx, w, h, mood) {
    const r = LN.rng(1569), colors = skies[mood];
    const historic = mood === 'past' || mood === 'fire';
    const night = mood === 'night' || mood === 'fire', warm = mood === 'dusk';
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, colors[0]);
    sky.addColorStop(.42, colors[0]);
    sky.addColorStop(1, colors[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 145; i++) {
      const x = r() * w, y = h * (.43 + r() * .47);
      ctx.fillStyle = night ? '#ffe3c609' : '#fff7e918';
      for (let j = 0; j < 8; j++) {
        ctx.beginPath();
        ctx.ellipse(x + r() * 195, y + r() * 7, 8 + r() * 55, .6 + r() * 3, -.043, 0, tau);
        ctx.fill();
      }
    }
    if (night) {
      for (let i = 0; i < 950; i++) {
        ctx.fillStyle = i % 5 ? '#fffffa65' : '#ffffffac';
        ctx.fillRect(r() * w, r() * h * .7, 1.15, 1.15);
      }
    }
    if (warm || mood === 'fire') {
      const x = w * .541, y = h * .70;
      const halo = ctx.createRadialGradient(x, y, 8, x, y, 172);
      halo.addColorStop(0, '#fff3b8fa'); halo.addColorStop(.28, '#ffba685c'); halo.addColorStop(1, '#ffb16500');
      ctx.fillStyle = halo; ctx.fillRect(x - 172, y - 172, 344, 344);
      ctx.fillStyle = '#fff9d5'; ctx.beginPath(); ctx.arc(x, y, 12, 0, tau); ctx.fill();
    }
    for (let layer = 0; layer < 3; layer++) {
      ctx.fillStyle = colors[2 + layer];
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= w; x++) {
        const t = tau * x / w, a = layer * 4.3;
        const shore = LN.smooth(-.45, .24, -Math.cos(t));
        const ridge = 96 - 27 * layer + 17 * Math.sin(t * 9 + a) + 7 * Math.sin(t * 26 + a)
          + 3 * Math.cos(t * 84 + a) + 2 * Math.sin(t * 183) + 2 * r();
        ctx.lineTo(x, h - shore * Math.max(12, ridge));
      }
      ctx.lineTo(w, h); ctx.fill();
    }
    const plaster = ['#d1b195', '#c88f74', '#cfbfac', '#d8c9b9', '#b4a596', '#b89580'];
    for (let i = 0; i < (historic ? 210 : 2600); i++) {
      const x = w * (.24 + .52 * r()), t = tau * x / w;
      const high = (1 + Math.sin(9 * t + 8.6) * .48) * (historic ? 8 : 28);
      const y = h - (1 - i / 2600) * r() * high;
      const width = 2 + r() * 4, height = 2 + r() * (historic ? 3 : 8);
      ctx.fillStyle = night ? '#17253b' : warm ? '#685569' : plaster[i % plaster.length];
      ctx.fillRect(x, y - height, width, h - y + height + 2);
      ctx.fillStyle = night ? '#131f34' : warm ? '#4a4256' : '#955f48';
      ctx.fillRect(x - .5, y - height, width + 1, 1.35);
      ctx.fillStyle = (night || warm) ? (r() < .45 ? '#ffdb85' : '#f8ede2') : '#62585891';
      for (let k = 0; k < 3; k++) ctx.fillRect(x + 1 + r() * (width - 2), y - 1 - r() * (height - 2), 1.15, 1.25);
    }
    const mist = ctx.createLinearGradient(0, h - 134, 0, h);
    mist.addColorStop(0, '#ffffff00');
    mist.addColorStop(1, night ? '#39446630' : warm ? '#ec86722c' : '#e0edf075');
    ctx.fillStyle = mist;
    ctx.fillRect(0, h - 134, w, 134);
  }

  LN.coast = (scene, initial) => {
    const tex = LN.canvasTex(4096, 512, (ctx, w, h) => paintShore(ctx, w, h, initial));
    tex.wrapS = T.RepeatWrapping;
    const mat = new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, toneMapped: false });
    LN.mesh(new T.CylinderGeometry(155, 155, 122, 160, 1, true), mat, scene, 0, 60.7, 0, 0);
    const sea = new T.ShaderMaterial({
      uniforms: { clock: { value: 0 }, deep: { value: new T.Color() }, haze: { value: new T.Color() }, lights: { value: 0 } },
      vertexShader: `varying vec3 pos;
        void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
      fragmentShader: `varying vec3 pos;
        uniform float clock,lights;
        uniform vec3 deep,haze;
        float hash(vec2 v){vec3 p=fract(vec3(v.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
        float wave(vec2 p){
          vec2 q=floor(p),u=fract(p);u=u*u*(3.-2.*u);
          return mix(mix(hash(q),hash(q+vec2(1,0)),u.x),mix(hash(q+vec2(0,1)),hash(q+1.),u.x),u.y);
        }
        void main(){
          vec3 v=normalize(cameraPosition-pos);
          vec2 p=pos.xz*vec2(.67,4.8);
          float n=wave(p+vec2(clock*.29,clock*.75))*.63+wave(p*2.4-clock*.84)*.37;
          float f=pow(1.-max(0.,v.y),4.);
          vec3 col=mix(deep,haze,.29*f+.08*n)*(.78+.35*n);
          float path=pow(max(dot(normalize(v.xz),vec2(.197,.9804)),0.),100.);
          float ripple=smoothstep(.69,.99,n)*smoothstep(.02,.26,v.y);
          col+=vec3(1.,.87,.64)*ripple*(.12+path*.48)*(1.-lights);
          float band=pow(max(0.,sin(atan(v.x,v.z)*89.+n*2.)),12.);
          col+=lights*vec3(1.,.57,.21)*band*ripple*.95;
          gl_FragColor=vec4(col,1.);
        }`
    });
    LN.mesh(new T.PlaneGeometry(520, 520), sea, scene, 0, 0, 0, 0).rotation.x = -Math.PI / 2;
    let current = '';
    return (mood, time) => {
      sea.uniforms.clock.value = time;
      if (current === mood) return;
      if (current) {
        paintShore(tex.image.getContext('2d'), tex.image.width, tex.image.height, mood);
        tex.needsUpdate = true;
      }
      current = mood;
      sea.uniforms.deep.value.set(skies[mood][5]);
      sea.uniforms.haze.value.set(skies[mood][1]);
      sea.uniforms.lights.value = mood === 'night' ? 1 : mood === 'dusk' || mood === 'fire' ? .72 : 0;
    };
  };

  const paving = LN.canvasTex(512, 512, (ctx,w,h) => {
    const rng = LN.rng(1626);
    ctx.fillStyle = '#bcbab5';
    ctx.fillRect(0,0,w,h);
    for (let i = 0; i < 11000; i++) {
      ctx.fillStyle = rng() < .45 ? '#281e1810' : '#fffff810';
      ctx.fillRect(rng()*w,rng()*h,1+rng()*6,1+rng()*4);
    }
    for (let i = 0; i < w; i += 64) {
      ctx.fillStyle = '#44393149';
      ctx.fillRect(i,0,1,h);
      ctx.fillRect(0,i,w,1);
    }
  });
  paving.wrapS = paving.wrapT = T.RepeatWrapping;
  paving.repeat.set(2,1);
  const corrugation = LN.canvasTex(256,64,(ctx,w,h) => {
    ctx.fillStyle = '#dadada';
    ctx.fillRect(0,0,w,h);
    for (let i = 0; i < 256; i += 8) {
      ctx.fillStyle = '#aaaaaa';
      ctx.fillRect(i,2,3,h-4);
      ctx.fillStyle = '#eeeeee';
      ctx.fillRect(i+3,2,1,h-4);
    }
    ctx.strokeStyle = '#686868';
    ctx.lineWidth = 4;
    ctx.strokeRect(0,0,w,h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10,10,26,8);
  });
  LN.docks = (parent, night) => {
    const port = LN.group(parent), steel = LN.mat(0x3e535d), quay = LN.mat(0x92928c, {map:paving,envMapIntensity:.38});
    const frame = LN.mat(0xac5339), pale = LN.mat(0xa8a59f, {envMapIntensity:.45});
    const colors = [0x964339, 0x386983, 0xc9984c, 0x416e66, 0xb9b3a7].map(c => LN.mat(c,{map:corrugation}));
    const rng = LN.rng(1935);
    const lamps = LN.basic(0xffd188, { toneMapped: false });
    LN.box(178, .74, 42, quay, port, 0, .35, -83, 2);
    LN.box(10, .75, 60, quay, port, 46, .35, -52, 2);
    LN.box(12, .75, 28, quay, port, -64, .35, -54, 2);
    LN.box(17, .68, 31, quay, port, -5, .31, -13, 2);
    LN.box(26, .67, 9, quay, port, -6, .3, -9, 2);
    for (let i = 0; i < 8; i++) {
      const z = -19.5 + i * 1.67;
      for (let j = 0; j < 3; j++) {
        const x = -11 + j * 4.5;
        if ((j+i)%5 === 0 || (night && z > -15 && x < -6)) continue;
        for (let k = 0; k < 1 + (i+j)%3; k++)
          LN.box(2.48,.65,.74,colors[(i+j+k)%5],port,x,.975+k*.66,z,3);
      }
    }
    for (let i = 0; i < 38; i++) {
      const x = i * 4.5 - 82, height = 1 + rng() * 3.8;
      LN.box(4.3, height, 7, i % 2 ? pale : quay, port, x, .7 + height/2, -68, 0);
      LN.box(4.4, .24, 7.2, steel, port, x, .8 + height, -68, 0);
      for (let j = -2; j <= 2; j++) LN.box(.58, .38, .1, night ? lamps : steel, port, x + j * .77, .5 + height, -64.48, 0);
    }
    for (let i = 0; i < 3; i++) {
      const z = -28 - i * 18, x = i === 1 ? -42 : 24;
      LN.box(54, .9, 13, quay, port, x, .32, z, 2);
      for (let j = 0; j < 20; j++) {
        for (let k = 0, n = 1 + Math.floor(rng() * 4); k < n; k++)
          LN.box(2.48, .65, .74, colors[Math.floor(rng() * colors.length)], port, x - 24 + j * 2.54, 1.1 + k * .67, z, 0);
        const px = x - 24 + j * 2.54;
        LN.box(.31,.73,.17,steel,port,px,.45,z+6.56,0);
        LN.box(1.24,.035,.05,pale,port,px,.79,z+4.88,0);
        if (night) LN.box(.16, .12, .16, lamps, port, px, .84, z + 6.2, 0);
        if (j % 6 === 0) {
          LN.box(.085,3.2,.085,steel,port,px,2.4,z+5.35,0);
          LN.box(.55,.16,.24,night ? lamps : steel,port,px,4,z+5.35,0);
          if (night) LN.glow(port,px,4,z+5.51,0xffb351,2.7);
        }
      }
      for (const cx of [x - 13, x + 13]) {
        const h = 7 + rng() * 3;
        for (const s of [-1, 1]) {
          for (const t of [-1, 1])
            LN.strut(port, frame, [cx + s * 1.8, .8, z + 3 + t * 1.4], [cx + s, h, z + 3 + t * .45], .14);
          LN.strut(port, steel, [cx, h + 3.6, z + 3], [cx + s * 6, h, z + 3], .045);
          LN.box(.18, 3.6, .18, frame, port, cx + s * .45, h + 1.8, z + 3, 0);
        }
        LN.box(14, .39, .58, frame, port, cx, h, z + 3, 0);
        for (let j = -6; j <= 6; j++) {
          LN.strut(port, frame, [cx+j-.5,h+.17,z+3],[cx+j,h+.79,z+3],.044);
          LN.strut(port, frame, [cx+j+.5,h+.17,z+3],[cx+j,h+.79,z+3],.044);
        }
        LN.box(13, .11, .15, frame, port, cx, h + .79, z + 3, 0);
        LN.box(1.4, .93, 1.05, pale, port, cx + 3.5, h - .55, z + 3, 0);
        LN.box(.04, 3.4, .04, steel, port, cx - 5, h - 1.7, z + 3, 0);
        if (night) LN.glow(port, cx, h + 3.6, z + 3, 0xff9351, 1.7);
      }
    }
    LN.batch(port);
    return quay;
  };
})();
