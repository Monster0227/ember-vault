/* ============================================================
   90 · main — 启动流程 / 主循环
   ============================================================ */
(function (AG) {
  'use strict';
  const U = AG.U;
  const $ = (s) => document.querySelector(s);

  const app = {
    scene: null, camera: null, renderer: null, sky: null, fx: null,
    world: null, vehicles: null, npcs: null, weather: null,
    t: 0, fps: 60, ready: false
  };
  AG.app = app;

  const STEPS = [
    [6, '初始化 WebGL2 渲染上下文…'],
    [16, '编译 HDR 后处理管线…'],
    [26, '生成临港天空与 24 小时光照…'],
    [36, '铺设校园道路与冬涟河…'],
    [48, '建造图文信息中心与教学组团…'],
    [58, '布置田径场 · 球场 · 能源特色区…'],
    [68, '装配一期至三期的建筑模型…'],
    [78, '装配气候粒子与四季生态…'],
    [86, '准备建筑目录与触屏操作…'],
    [94, '连接楼前步道与学生路线…'],
    [100, '临港校区 · 就绪']
  ];

  function setStep(pct, txt) {
    const bar = $('#ldbar'), step = $('#ldstep'), pctEl = $('#ldpct');
    if (bar) bar.style.width = pct + '%';
    if (step) step.textContent = txt;
    if (pctEl) pctEl.textContent = Math.round(pct) + '%';
  }

  const tick = (ms) => new Promise((r) => setTimeout(r, ms));

  async function boot() {
    try {
      /* ---------- 渲染器 ---------- */
      const renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
        stencil: false
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, AG.compactGPU ? 1.25 : 1.75));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setClearColor(0x05070b, 1);
      $('#stage').appendChild(renderer.domElement);
      app.renderer = renderer;

      const scene = new THREE.Scene();
      app.scene = scene;

      const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 2200);
      camera.position.set(90, 230, 240);
      app.camera = camera;
      AG.camera = camera;

      setStep(STEPS[0][0], STEPS[0][1]);
      await tick(30);

      /* ---------- 天空 / 光照 ---------- */
      const sky = new AG.Sky(scene);
      app.sky = sky;
      setStep(STEPS[1][0], STEPS[1][1]);
      await tick(20);

      /* ---------- 后处理 ---------- */
      const fx = new AG.FX(renderer, scene, camera);
      app.fx = fx;
      setStep(STEPS[2][0], STEPS[2][1]);
      await tick(20);

      /* ---------- 世界 ---------- */
      setStep(STEPS[3][0], STEPS[3][1]);
      await tick(20);
      await AG.Surfaces.load(renderer);
      const world = AG.World.build(scene, sky);
      app.world = world;
      AG.batchCampus(world);

      /* ---------- 车辆 ---------- */
      setStep(STEPS[5][0], STEPS[5][1]);
      await tick(16);
      AG.Vehicles.build(scene);
      app.vehicles = AG.Vehicles;

      /* ---------- 天气 ---------- */
      setStep(STEPS[7][0], STEPS[7][1]);
      await tick(16);
      AG.Weather.build(scene, renderer, sky);
      app.weather = AG.Weather;

      /* ---------- UI ---------- */
      setStep(STEPS[8][0], STEPS[8][1]);
      await tick(16);
      AG.UI.init(app);

      setStep(STEPS[9][0], STEPS[9][1]);
      await tick(16);
      AG.World.connectFrontages();
      AG.NPCs.build(scene);
      app.npcs = AG.NPCs;
      const place = new URLSearchParams(location.search).get('place') ||
        document.querySelector('meta[name="campus-place"]')?.content;
      if (Object.hasOwn(AG.World.info,place)) {
        AG.UI.showInfo(place);
        AG.UI.setBuildingView('overview');
      }

      /* 初始季节天气 */
      AG.World.setSeason(AG.state.season);
      AG.World.setWeather(AG.state.weather);

      sky.update(5, 0, AG.state.weather);
      sky.buildEnv(renderer);

      setStep(STEPS[10][0], STEPS[10][1]);
      await tick(60);

      /* ---------- 尺寸 ---------- */
      const qualityButtons = document.querySelectorAll('[data-quality]');
      app.quality = 'auto';
      function updateQualityButtons() {
        for (const button of qualityButtons) {
          button.setAttribute('aria-pressed', String(button.dataset.quality === app.quality));
        }
      }
      function resize() {
        const w = window.innerWidth, h = window.innerHeight;
        const compact = window.matchMedia('(pointer:coarse)').matches || w < 760;
        fx.smooth = app.quality === 'smooth' || (app.quality === 'auto' && compact);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, fx.smooth ? 1.25 : 1.75));
        renderer.setSize(w, h, true);
        camera.aspect = w / h;
        const baseV = 45, refAspect = 1.6;
        if (camera.aspect >= refAspect) camera.fov = baseV;
        else {
          const halfH = Math.atan(Math.tan(THREE.MathUtils.degToRad(baseV / 2)) * (refAspect / camera.aspect));
          camera.fov = Math.min(THREE.MathUtils.radToDeg(halfH * 2), 70);
        }
        camera.updateProjectionMatrix();
        AG.RoomView.resize(camera.fov);
        const pr = renderer.getPixelRatio();
        fx.setSize(Math.round(w * pr), Math.round(h * pr));
        AG.UI.onResize();
      }
      for (const button of qualityButtons) {
        button.addEventListener('click', () => {
          app.quality = button.dataset.quality;
          updateQualityButtons();
          resize();
        });
      }
      updateQualityButtons();
      window.addEventListener('resize', resize);
      resize();

      /* ---------- 渲染一帧 ---------- */
      let nextShadowUpdate = 0;
      const shadowAnchor = new THREE.Vector3(Infinity, 0, 0);
      app.renderOnce = function (dt) {
        // On touch devices reuse the last shadow map between updates of moving people and vehicles.
        const shadows = renderer.shadowMap;
        shadows.autoUpdate = !fx.smooth;
        const now = performance.now();
        const anchor = sky.sun.target.position;
        const jump = sky.sun.shadow.camera.right * 0.12;
        if (shadows.enabled && fx.smooth && (now >= nextShadowUpdate || shadowAnchor.distanceToSquared(anchor) > jump * jump)) {
          shadows.needsUpdate = true;
          nextShadowUpdate = now + 100;
          shadowAnchor.copy(anchor);
        }
        fx.param('uFlash', U.clamp(AG.Weather.flash*(AG.RoomView.active?.13:AG.Transit.riding?.46:.90),0,1));
        const indoors = AG.RoomView.active;
        fx.param('uExposure', AG.state.exposure * (indoors ? 0.91 : 1.0));
        fx.param('uStrength', AG.state.bloom * (indoors ? 0.65 : 1.0));
        fx.render(dt, app.t);
      };

      /* ---------- 主循环 ---------- */
      const clock = new THREE.Clock();
      let acc = 0, audioRefresh = 0;

      function frame() {
        requestAnimationFrame(frame);
        const elapsed = clock.getDelta();
        const dt = Math.min(elapsed, 0.06);
        app.t += dt;

        if (AG.state.autoTime) {
          AG.state.time += dt * 0.32;
          if (AG.state.time >= 24) AG.state.time -= 24;
        }

        sky.update(dt, app.t, AG.state.weather);
        if (AG.state.autoTime) sky.buildEnv();
        world.update(dt, app.t);
        AG.Vehicles.update(dt, app.t);
        AG.UI.updateCamera(dt);
        AG.Weather.update(dt, app.t);
        if (AG.Audio.enabled && (audioRefresh-=elapsed)<=0){
          AG.Audio.setRain(AG.state.rain);
          audioRefresh=.45;
        }
        AG.Doors.update(dt);
        AG.NPCs.updateDetail(camera);

        sky.frameView(camera, AG.UI);
        AG.RoomView.updateLighting();

        app.renderOnce(dt);

        acc += elapsed;
        if (acc > 0.25) {
          app.fps = U.lerp(app.fps, 1 / Math.max(elapsed, 1e-3), 0.4);
          acc = 0;
        }
        AG.UI.updateStats(1 / Math.max(app.fps, 1));
        if (AG.Guide) AG.Guide.update(elapsed);
      }

      app.ready = true;
      frame();

      setTimeout(() => {
        const loader = $('#loader');
        if (loader) {
          loader.classList.add('done');
          setTimeout(() => { loader.style.display = 'none'; }, 900);
        }
      }, 240);

    } catch (err) {
      console.error(err);
      const step = $('#ldstep');
      if (step) {
        step.textContent = '此设备未能打开三维场景，可使用下方平面图继续导览。';
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.AG);
