/* ============================================================
   00 · util — 数学、纹理、几何工具与全局状态
   ============================================================ */
window.AG = window.AG || {};

(function (AG) {
  'use strict';

  const U = {};

  /* ---------- math ---------- */
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  U.sat = (v) => Math.min(1, Math.max(0, v));
  U.smooth = (t) => { t = U.sat(t); return t * t * (3 - 2 * t); };
  U.smoothstep = (e0, e1, x) => { const t = U.sat((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  U.damp = (a, b, l, dt) => U.lerp(a, b, 1 - Math.exp(-l * dt));
  U.rand = (a, b) => a + Math.random() * (b - a);
  U.rndInt = (a, b) => Math.floor(U.rand(a, b + 1));
  U.pick = (arr) => arr[(Math.random() * arr.length) | 0];
  U.rng = (seed) => {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.angleLerp = (a, b, t) => {
    let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  };
  U.fmtTime = (h) => {
    const hh = Math.floor(((h % 24) + 24) % 24);
    const mm = Math.floor((h - Math.floor(h)) * 60);
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  };

  /* ---------- canvas / texture ---------- */
  U.canvas = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    return c;
  };

  U.tex = (w, h, draw, opts) => {
    opts = opts || {};
    const t = new THREE.CanvasTexture(U.canvas(w, h, draw));
    t.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (opts.repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(opts.repeat[0], opts.repeat[1]);
    }
    t.needsUpdate = true;
    return t;
  };

  U._glow = null;
  U.glowTex = () => {
    if (U._glow) return U._glow;
    U._glow = U.tex(128, 128, (x, w, h) => {
      const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0.0, 'rgba(255,255,255,1)');
      g.addColorStop(0.22, 'rgba(255,255,255,.62)');
      g.addColorStop(0.52, 'rgba(255,255,255,.16)');
      g.addColorStop(1.0, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, { linear: true });
    return U._glow;
  };

  U._soft = null;
  U.softDot = () => {
    if (U._soft) return U._soft;
    U._soft = U.tex(64, 64, (x, w, h) => {
      const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.5, 'rgba(255,255,255,.5)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, { linear: true });
    return U._soft;
  };

  /* 径向地面光斑 */
  U.lightPool = (color, size, opacity) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({
        map: U.glowTex(), color: color, transparent: true, opacity: opacity === undefined ? 0.28 : opacity,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 3;
    return m;
  };

  U._softGlow = null;
  U.softGlowTex = () => {
    if (U._softGlow) return U._softGlow;
    U._softGlow = U.tex(192, 192, (x, w, h) => {
      const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0.0, 'rgba(255,255,255,.55)');
      g.addColorStop(0.18, 'rgba(255,255,255,.34)');
      g.addColorStop(0.42, 'rgba(255,255,255,.13)');
      g.addColorStop(0.72, 'rgba(255,255,255,.035)');
      g.addColorStop(1.0, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, { linear: true });
    return U._softGlow;
  };

  /* 华光贴片（广告牌/灯管外的柔光） */
  U.halo = (color, size, opacity) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: U.softGlowTex(), color: color, transparent: true, opacity: opacity === undefined ? 0.7 : opacity,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, toneMapped: false
    }));
    s.scale.set(size, size, 1);
    return s;
  };

  /* ---------- geometry ---------- */
  const geoCache = new Map();
  U.boxGeo = (w, h, d) => {
    const k = w.toFixed(3) + '|' + h.toFixed(3) + '|' + d.toFixed(3);
    let g = geoCache.get(k);
    if (!g) { g = new THREE.BoxGeometry(w, h, d); geoCache.set(k, g); }
    return g;
  };
  U.cylGeo = (rt, rb, h, seg) => {
    const k = 'c' + rt.toFixed(2) + '|' + rb.toFixed(2) + '|' + h.toFixed(2) + '|' + seg;
    let g = geoCache.get(k);
    if (!g) { g = new THREE.CylinderGeometry(rt, rb, h, seg || 12); geoCache.set(k, g); }
    return g;
  };

  U.box = (w, h, d, mat, x, y, z, parent) => {
    const m = new THREE.Mesh(U.boxGeo(w, h, d), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  };
  U.cyl = (rt, rb, h, mat, x, y, z, parent, seg) => {
    const m = new THREE.Mesh(U.cylGeo(rt, rb, h, seg), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  };

  /* ---------- materials ---------- */
  const M = {};
  U.mat = {
    asphalt: () => M.asphalt || (M.asphalt = new THREE.MeshStandardMaterial({
      color: 0x0a0c11, roughness: 0.62, metalness: 0.06, envMapIntensity: 0.35,
      map: U.tex(512, 512, (x, w, h) => {
        x.fillStyle = '#191c22'; x.fillRect(0, 0, w, h);
        const r = U.rng(7);
        for (let i = 0; i < 9000; i++) {
          const a = r() * 0.1;
          const v = 22 + r() * 40;
          x.fillStyle = 'rgba(' + v + ',' + (v + 2) + ',' + (v + 6) + ',' + a.toFixed(2) + ')';
          x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
        }
        for (let i = 0; i < 26; i++) {
          x.strokeStyle = 'rgba(6,8,10,.5)'; x.lineWidth = r() * 1.6;
          x.beginPath(); x.moveTo(r() * w, 0);
          x.bezierCurveTo(r() * w, h * .4, r() * w, h * .7, r() * w, h); x.stroke();
        }
      }, { repeat: [8, 8] })
    })),

    concrete: () => M.concrete || (M.concrete = new THREE.MeshStandardMaterial({
      color: 0x2f333a, roughness: 0.82, metalness: 0.05,
      map: U.tex(256, 256, (x, w, h) => {
        x.fillStyle = '#3a3f47'; x.fillRect(0, 0, w, h);
        const r = U.rng(11);
        for (let i = 0; i < 4000; i++) {
          const v = 40 + r() * 40;
          x.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 4) + ',.5)';
          x.fillRect(r() * w, r() * h, 1, 1);
        }
        x.strokeStyle = 'rgba(16,18,22,.55)'; x.lineWidth = 3;
        x.strokeRect(0, 0, w, h);
      }, { repeat: [6, 6] })
    })),

    metal: (c, rough, metal) => new THREE.MeshStandardMaterial({
      color: c === undefined ? 0x2a2e35 : c,
      roughness: rough === undefined ? 0.42 : rough,
      metalness: metal === undefined ? 0.78 : metal
    }),

    glass: (c, op) => new THREE.MeshStandardMaterial({
      color: c === undefined ? 0x9dc6dc : c,
      roughness: 0.08, metalness: 0.55,
      transparent: true, opacity: op === undefined ? 0.28 : op,
      depthWrite: false, side: THREE.DoubleSide
    }),

    emissive: (c, i) => new THREE.MeshStandardMaterial({
      color: 0x0a0a0a, emissive: c, emissiveIntensity: i === undefined ? 1.6 : i,
      roughness: 0.6, metalness: 0.1
    }),

    basic: (c, op, blend) => new THREE.MeshBasicMaterial({
      color: c, transparent: op !== undefined && op < 1, opacity: op === undefined ? 1 : op,
      blending: blend || THREE.NormalBlending, toneMapped: false,
      depthWrite: op === undefined || op >= 1
    })
  };

  /* ---------- event bus ---------- */
  const listeners = {};
  U.bus = {
    on: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
    emit: (ev, data) => { (listeners[ev] || []).forEach((f) => { try { f(data); } catch (e) { console.warn(e); } }); }
  };

  /* ---------- 场景布局常量 ---------- */
  U.CFG = {
    xMin: -78, xMax: 78,
    roadZ0: -3.2, roadZ1: 10.8,
    northWalk: [-8.2, -3.2],
    southWalk: [10.8, 15.4],
    cross: [9.0, 14.2],
    building: { x0: -13.4, x1: 6.2, zFace: -8.2, depth: 15, height: 8.8 },
    garage: { x0: -12.8, x1: -5.4, h: 4.55 },
    lanes: [
      { z: -1.55, dir: 1 },
      { z: 1.75, dir: 1 },
      { z: 4.55, dir: -1 },
      { z: 7.35, dir: -1 }
    ]
  };

  /* ---------- 全局状态 ---------- */
  AG.compactGPU = matchMedia('(pointer: coarse)').matches || window.innerWidth < 760;
  AG.weatherNames = Object.freeze({ clear: '晴天', overcast: '阴天', fog: '雾天', rain: '降雨', snow: '降雪', storm: '雷暴' });
  const weatherKey='suep-campus.weather.v1';
  let weatherHost=null, savedClimate={};
  try {
    if(location.href==='about:srcdoc' && window.frameElement?.id==='campus') weatherHost=window.parent;
    savedClimate=weatherHost?.campusClimate || JSON.parse(sessionStorage.getItem(weatherKey)) || {};
  } catch {}
  AG.rememberClimate=function(){
    const {season,weather,rain}=AG.state, value={season,weather,rain};
    if(weatherHost)weatherHost.campusClimate=value;
    try {sessionStorage.setItem(weatherKey,JSON.stringify(value));} catch {}
  };
  AG.state = {
    season: ['spring','summer','autumn','winter'].includes(savedClimate.season)?savedClimate.season:'summer',
    weather: Object.hasOwn(AG.weatherNames,savedClimate.weather)?savedClimate.weather:'clear',
    time: window.CampusLighting.clock.hour,
    autoTime: window.CampusLighting.clock.auto,
    rain: Number.isFinite(savedClimate.rain)?U.clamp(savedClimate.rain,0,1):.25,
    exposure: 1.12,
    bloom: 0.22,
    shadows: true,
    neon: true,
    peds: true,
    traffic: true,
    audio: false,
    reflection: true,
    labels: true
  };

  AG.U = U;
})(window.AG);
