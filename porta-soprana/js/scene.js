'use strict';

(function (S, T) {
  S.makeScene = function (canvas, suppliedContext) {
    let context = suppliedContext || null;
    if (!context) {
      try {
        context = canvas.getContext('webgl', { antialias: true, alpha: false });
      } catch (_) {}
    }
    if (!context) return null;
    const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(42, 1, .1, 1000);
    const palette = S.palette(T);
    scene.background = new T.Color(0xb9d4e6);
    scene.fog = new T.FogExp2(scene.background, .0038);
    const ambient = new T.HemisphereLight(0xe9f2ff, 0x897966, .96);
    scene.add(ambient);
    const sun = new T.DirectionalLight(0xfff1dc, 1.28);
    sun.position.set(67, 74, 46);
    sun.target.position.set(26, 4, -5);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -43, right: 43, bottom: -40, top: 40, near: 10, far: 160 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = .035;
    sun.shadow.bias = -.00016;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    scene.add(sun, sun.target);
    return {
      renderer, scene, camera, palette,
      // left/bottom: pixels covered by the panel and the stop line; the subject is centred in the rest.
      resize(w, h, left = 0, bottom = 0) {
        renderer.setSize(w, h, false);
        camera.aspect = w / Math.max(1, h);
        // A tall side panel can leave less than half the canvas for the model.
        // Keep the same horizontal framing as a portrait phone in that space.
        camera.zoom = Math.min(1, (w - left) / (.9 * h));
        if (left || bottom) camera.setViewOffset(w, h, -left / 2, bottom / 2, w, h);
        else camera.clearViewOffset();
        camera.updateProjectionMatrix();
      },
      look(target, position) {
        camera.position.set(position[0], position[1], position[2]);
        camera._target = new T.Vector3(target[0], target[1], target[2]);
        camera.lookAt(camera._target);
      },
      draw() { renderer.render(scene, camera); }
    };
  };
})(PortaSoprana, THREE);
