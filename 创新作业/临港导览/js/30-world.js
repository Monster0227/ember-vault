/* ============================================================
   30 · world ?上海电力大学 · 临港校区（三维校园地?· 底图与景观）
   ============================================================ */
(function (AG) {
  'use strict';
  const U = AG.U;

  const W = {
    interactables: [],
    trees: [],
    keyLights: [],
    walkLanterns: [],
    lampSys: null,
    mapShapes: [],
    walkSegments: [],
    outdoorSurfaces: new Map(),
    facades: [],
    signs: [],
    flags: [],
    turbines: [],
    water: null,
    colliders: [],
    labels: [],
    details: [],
    _t: 0
  };

    /* 校园范围（按官方平面图比例：约 540 × 400 m） */
  const CB = { x0: -300, x1: 240, z0: -210, z1: 190 };
  /* 车行主环（东西向 4 条 + 南北向 3 条） */
  const RING = { x: 215, zs: 156, zn: -95 };

  /* 粒子体积（雨雪覆盖整个校区） */
  Object.assign(AG, { ENV: { xr: 300, z0: -220, z1: 200, h: 70 } });

  const M = {};

  // Four staggered courses of sawn stone. The joints and mineral specks share
  // the color and height map so grazing sunlight follows the same paving.
  function stonePavers(warm) {
    return U.tex(512, 512, (ctx, w, h) => {
      const rng = U.rng(warm ? 405 : 351);
      ctx.fillStyle = warm ? '#888982' : '#7a807b';
      ctx.fillRect(0, 0, w, h);
      const bw = 128, bh = 64;
      for (let row = 0; row < h / bh; row++) {
        for (let col = 0; col < w / bw; col++) {
          const x = col * bw - (row % 2) * bw / 2;
          const y = row * bh;
          const shade = Math.round((warm ? 182 : 164) + rng() * 14);
          ctx.fillStyle = 'rgb(' + (shade + 4) + ',' + (shade + 1) + ',' + (shade - (warm ? 5 : 1)) + ')';
          ctx.fillRect(x + 1, y + 1, bw - 1.7, bh - 1.7);
          if (x < 0) ctx.fillRect(x + w + 1, y + 1, bw - 1.7, bh - 1.7);
        }
      }
      const pixels = ctx.getImageData(0, 0, w, h);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const grain = (rng() - 0.5) * 12;
        pixels.data[i] += grain; pixels.data[i + 1] += grain; pixels.data[i + 2] += grain;
      }
      ctx.putImageData(pixels, 0, 0);
    }, { repeat: [1, 1] });
  }

  /* ------------------------------------------------------------
     材质
     ------------------------------------------------------------ */
  function makeMaterials() {
    M.grass = AG.Surfaces.finish(new THREE.MeshStandardMaterial({roughness:.99}), 'turf', .53);
    M.grass.userData.tileMeters = 2.8;

    const leafTexture=U.tex(128,96,(ctx,w,h)=>{
      const rng=U.rng(291);
      ctx.fillStyle='#889783';ctx.fillRect(0,0,w,h);
      for(let j=0;j<3700;j++){
        ctx.fillStyle=['#788773','#a1ab90','#9aa589','#bbc1a4','#87947b'][j%5];
        ctx.save();ctx.translate(rng()*w,rng()*h);ctx.rotate(rng()*Math.PI);
        ctx.beginPath();ctx.ellipse(0,0,1.5+rng()*2.2,.7+rng()*.8,0,0,Math.PI*2);ctx.fill();ctx.restore();
      }
    },{repeat:[4,1.3]});
    M.lawn = new THREE.MeshStandardMaterial({color:0x6d9459,map:leafTexture,roughness:.97});
    W.hedgeSeasonColor=M.lawn.color.clone();
    M.lawn.onBeforeCompile=shader=>AG.Surfaces.snowCaps(shader);

    M.road = AG.Surfaces.finish(new THREE.MeshStandardMaterial({color:0xc4c9c7,roughness:.74}), 'asphalt', .52);
    M.road.userData.tileMeters = 2.65;
    M.path = AG.Surfaces.finish(new THREE.MeshStandardMaterial({roughness:.90}), 'paving', .46);
    M.path.userData.tileMeters = 2.55;
    M.plaza = new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85,map:stonePavers(true)});
    M.plaza.userData.tileMeters=4.0;
    M.plaza.bumpMap=M.plaza.map;
    M.plaza.bumpScale=.020;

    M.brickPath = new THREE.MeshStandardMaterial({
      color: 0x8a7a68, roughness: 0.92,
      map: U.tex(256, 256, (x, w, h) => {
        x.fillStyle = '#a89a86'; x.fillRect(0, 0, w, h);
        const r = U.rng(11);
        const bw = 64, bh = 32;
        for (let j = 0; j < h / bh; j++) {
          for (let i = 0; i < w / bw + 1; i++) {
            const off = (j % 2) * bw / 2;
            const v = 150 + r() * 40;
            x.fillStyle = 'rgba(' + v + ',' + (v * 0.74) + ',' + (v * 0.62) + ',.55)';
            x.fillRect(i * bw - off + 2, j * bh + 2, bw - 4, bh - 4);
          }
        }
      }, { repeat: [18, 18] })
    });

    M.roof = new THREE.MeshStandardMaterial({ color: 0x74786f, roughness: 1.0, metalness: 0, envMapIntensity: 0.22 });
    M.roofDark = new THREE.MeshStandardMaterial({ color: 0x4b4f51, roughness: 0.95, metalness: 0.05, envMapIntensity: 0.2 });
    for (const roof of [M.roof,M.roofDark]) roof.onBeforeCompile=shader=>AG.Surfaces.snowCaps(shader);
    M.metal = new THREE.MeshStandardMaterial({ color: 0xaab1b8, roughness: 0.4, metalness: 0.78 });
    M.frame = new THREE.MeshStandardMaterial({ color: 0x4c525a, roughness: 0.45, metalness: 0.7 });
    M.glass = new THREE.MeshStandardMaterial({
      color: 0x93bccd, roughness: 0.26, metalness: 0.42,
      transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide
    });
    M.clearLobby=new THREE.MeshStandardMaterial({color:0x8eaaa9,transparent:true,opacity:.30,
      depthWrite:false,roughness:.19,metalness:.11,envMapIntensity:.76});
    M.lobbyStone=new THREE.MeshStandardMaterial({color:0xa49c89,roughness:.85});
    M.soffit=new THREE.MeshStandardMaterial({color:0xa29b89,roughness:.66,metalness:.19});
    M.portalLens=W.addNightMaterial(new THREE.MeshStandardMaterial({
      color:0xe9ddc7,emissive:0xffd49a,roughness:.38}),1.75,.06);
    M.pv=new THREE.MeshStandardMaterial({roughness:.27,metalness:.28,map:U.tex(256,128,(ctx,w,h)=>{
      ctx.fillStyle='#a9aeac';ctx.fillRect(0,0,w,h);
      for(let i=0;i<12;i++)for(let j=0;j<6;j++){
        const x=1+i*(w-2)/12,y=1+j*(h-2)/6;
        ctx.fillStyle=['#354c5b','#2f4658','#364e5e'][(i+2*j)%3];ctx.fillRect(x,y,20.4,20.4);
        ctx.fillStyle='rgba(201,209,203,.46)';ctx.fillRect(x+6,y,.6,20);ctx.fillRect(x+14,y,.6,20);
      }
    })});
    M.vent = new THREE.MeshStandardMaterial({roughness:.63,metalness:.19,
      map:U.tex(128,64,(ctx,w,h)=>{
        ctx.fillStyle='#858c89';ctx.fillRect(0,0,w,h);
        for(let i=7;i<h-4;i+=4){
          ctx.fillStyle='#505958';ctx.fillRect(6,i,w-12,2);
          ctx.fillStyle='#abb1a9';ctx.fillRect(6,i+2,w-12,.9);
        }
        ctx.fillStyle='#7d8783';ctx.fillRect(w*.5,3,3,h-6);
      })
    });
    M.white = new THREE.MeshStandardMaterial({ color: 0xe1dfd8, roughness: 0.84, metalness: 0.015 });
    M.dark = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.6, metalness: 0.35 });
    M.redMat = new THREE.MeshStandardMaterial({ color: 0xa02c2c, roughness: 0.6 });
    M.bark = new THREE.MeshStandardMaterial({ color: 0x4c3c2e, roughness: 0.95 });
    M.stone = new THREE.MeshStandardMaterial({
      color: 0xb8b3a8, roughness: 0.86,
      map: U.tex(128, 128, (x, w, h) => {
        x.fillStyle = '#bdb8ac'; x.fillRect(0, 0, w, h);
        const r = U.rng(21);
        for (let i = 0; i < 1800; i++) {
          const v = 130 + r() * 66;
          x.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 12) + ',.5)';
          x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
        }
      }, { repeat: [3, 3] })
    });
    M.court = new THREE.MeshStandardMaterial({ color: 0x2f6b8a, roughness: 0.8 });
    M.courtG = new THREE.MeshStandardMaterial({ color: 0x2f7a4a, roughness: 0.8 });
    M.line = new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.8 });
  }

  /* ------------------------------------------------------------
     立面：墙面几?+ 窗格贴图
     ------------------------------------------------------------ */
  const FACADES = {};
  function facadeTex(seed, base, litRatio, warm, style) {
    const r = U.rng(seed * 31 + 7);
    const cell = 88, n = 4, SZ = cell * n;
    const brick = style === 'brick';
    const mapC = U.canvas(SZ, SZ, (x) => {
      x.fillStyle = base; x.fillRect(0, 0, SZ, SZ);
      if (!brick) {
        const panelHeight = cell / (style === 'stone' ? 4 : 2);
        for (let j = 0; j < SZ / panelHeight; j++) {
          for (let i = -1; i < n * 2; i++) {
            const bx = i * cell / 2 + (j % 2) * cell / 4;
            const by = j * panelHeight;
            x.fillStyle = 'rgba(78,72,62,' + (0.01 + r() * 0.06) + ')';
            x.fillRect(bx, by, cell / 2, panelHeight);
            x.fillStyle = 'rgba(55,58,55,.20)';
            x.fillRect(bx, by, cell / 2, 0.85);
            x.fillRect(bx, by, 0.85, panelHeight);
          }
        }
      }
      if (brick) {
        for (let j = 0; j < SZ / 11; j++) {
          for (let i = 0; i < SZ / 22 + 1; i++) {
            const off = (j % 2) * 11;
            const v = r();
            x.fillStyle = 'rgba(' + (150 + v * 40) + ',' + (95 + v * 26) + ',' + (82 + v * 22) + ',.35)';
            x.fillRect(i * 22 - off, j * 11, 20, 9);
          }
        }
      }
      for (let j = 0; j < n; j++) {
        x.fillStyle = 'rgba(255,255,255,.11)';
        x.fillRect(0, j * cell, SZ, 5);
        x.fillStyle = 'rgba(0,0,0,.12)';
        x.fillRect(0, j * cell + 5, SZ, 3);
      }
      // 竖向壁柱（每开间一道，增强立面节奏）
      for (let i = 0; i < n; i++) {
        const bx = i * cell;
        x.fillStyle = 'rgba(255,255,255,.06)';
        x.fillRect(bx - 7, 0, 14, SZ);
        x.fillStyle = 'rgba(0,0,0,.035)';
        x.fillRect(bx + 5, 0, 5, SZ);
      }
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const px = i * cell, py = j * cell;
          const wx = px + 24, wy = py + 22, ww = cell - 48, wh = cell - 44;
          x.fillStyle = 'rgba(34,44,54,.94)';
          x.fillRect(wx, wy, ww, wh);
          const g = x.createLinearGradient(wx, wy, wx + ww, wy + wh);
          g.addColorStop(0, 'rgba(168,198,208,.66)');
          g.addColorStop(0.45, 'rgba(116,148,160,.56)');
          g.addColorStop(0.63, 'rgba(96,123,129,.40)');
          g.addColorStop(1, 'rgba(162,198,218,.14)');
          x.fillStyle = g;
          x.fillRect(wx, wy, ww, wh);
          if (r() > 0.65) {
            const drop = (0.13 + 0.38 * r()) * wh;
            x.fillStyle = 'rgba(171,168,148,.48)';
            x.fillRect(wx + 1, wy + 1, ww - 2, drop);
            x.fillStyle = 'rgba(46,53,51,.22)';
            for(let slat=2;slat<drop;slat+=2.7) x.fillRect(wx+1,wy+slat,ww-2,.65);
            x.fillStyle = 'rgba(46,48,44,.48)';
            x.fillRect(wx + 1, wy + drop, ww - 2, 1.1);
          }
          x.fillStyle = 'rgba(19,28,31,.45)';
          x.fillRect(wx, wy, 2, wh);
          x.fillRect(wx, wy, ww, 2.5);
          x.strokeStyle = style === 'white' ? 'rgba(240,244,248,.6)' : 'rgba(228,232,236,.48)';
          x.lineWidth = style === 'white' ? 2.7 : 2.3;
          x.strokeRect(wx, wy, ww, wh);
          // 窗棂
          x.beginPath();
          x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh);
          if (style === 'panel' || style === 'white' || style === 'lab') {
            x.moveTo(wx + ww * 0.25, wy); x.lineTo(wx + ww * 0.25, wy + wh);
            x.moveTo(wx + ww * 0.75, wy); x.lineTo(wx + ww * 0.75, wy + wh);
          }
          x.stroke();
          const reveal=x.createLinearGradient(0,wy,0,wy+7);
          reveal.addColorStop(0,'rgba(21,30,32,.54)');reveal.addColorStop(1,'rgba(21,30,32,0)');
          x.fillStyle=reveal;x.fillRect(wx+1,wy+1,ww-2,6);
          x.fillStyle='rgba(52,64,65,.51)';x.fillRect(wx,wy+wh*.29,ww,1.5);
          x.fillStyle='rgba(195,204,201,.64)';x.fillRect(wx,wy+wh*.29+1.5,ww,.8);

        }
      }
    });
    const emiC = U.canvas(SZ, SZ, (x) => {
      x.fillStyle = '#000'; x.fillRect(0, 0, SZ, SZ);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (r() > litRatio) continue;
          const px = i * cell, py = j * cell;
          const wx = px + 24, wy = py + 22, ww = cell - 48, wh = cell - 44;
          const palette=warm?['#e3cca5','#d4c7ac','#c3c9b4','#eac497']:['#c7d8d5','#c7d3c3','#b3c7cc','#dee1cf'];
          const light=x.createLinearGradient(0,wy,0,wy+wh);
          light.addColorStop(0,'#69726c');
          light.addColorStop(.20,palette[Math.floor(r()*palette.length)]);
          light.addColorStop(1,warm?'#ac9b80':'#879c98');
          x.fillStyle=light;x.fillRect(wx,wy,ww,wh);
          x.fillStyle='rgba(13,19,21,.68)';
          const curtain=ww*(.12+.34*r());
          if(r()>.38)x.fillRect(r()>.5?wx:wx+ww-curtain,wy,curtain,wh);
          if(r()>.44)x.fillRect(wx+2,wy+wh*.76,ww*.62,wh*.24);
          x.fillStyle='rgba(0,0,0,.77)';
          x.fillRect(wx+ww*.5-1.1,wy,2.2,wh);
          x.fillRect(wx,wy+wh*.29,ww,1.3);
          if(['panel','white','lab'].includes(style)){
            for(const u of [.25,.75])x.fillRect(wx+ww*u-.8,wy,1.6,wh);
          }
        }
      }
    });
    const map = new THREE.CanvasTexture(mapC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
    const emi = new THREE.CanvasTexture(emiC);
    emi.colorSpace = THREE.SRGBColorSpace;
    emi.wrapS = emi.wrapT = THREE.RepeatWrapping;
    emi.anisotropy = 4;
    return { map: map, emissive: emi };
  }

  const STYLE = {
    stone: { base: '#c3bdb1', u: 4.2, v: 4.0, warm: true },
    brick: { base: '#b07260', u: 3.0, v: 3.6, warm: true },
    white: { base: '#d7dce2', u: 4.6, v: 4.2, warm: false },
    panel: { base: '#c6ccd2', u: 4.0, v: 4.0, warm: false },
    lab: { base: '#d5cfc1', u: 5.0, v: 4.4, warm: false },
    dorm: { base: '#d6ccb8', u: 3.6, v: 3.7, warm: true }
  };

  let facadeResponse;
  function facadeMat(style, seed, litRatio) {
    // R encodes shallow frame relief; G separates rough masonry from window glass.
    if (!facadeResponse) {
      facadeResponse = U.tex(352, 352, (ctx, w, h) => {
        ctx.fillStyle = 'rgb(180,239,0)'; ctx.fillRect(0, 0, w, h);
        for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
          const x = col * 88 + 24, y = row * 88 + 22;
          ctx.fillStyle = 'rgb(103,67,0)'; ctx.fillRect(x, y, 40, 44);
          ctx.fillStyle = 'rgb(192,145,0)'; ctx.fillRect(x + 19, y, 2, 44);
          ctx.fillStyle = 'rgb(226,217,0)'; ctx.fillRect(x - 4, y + 43, 48, 5);
        }
      }, { linear: true, repeat: [1, 1] });
    }
    const s = STYLE[style] || STYLE.stone;
    const key = style + '|' + seed + '|' + litRatio;
    if (!FACADES[key]) {
      const t = facadeTex(seed, s.base, litRatio, s.warm, style);
      const m = new THREE.MeshStandardMaterial({
        color: 0xffffff, map: t.map, emissive: 0xffffff, emissiveMap: t.emissive,
        emissiveIntensity: 1.0, roughness: 0.97, roughnessMap: facadeResponse,
        bumpMap: facadeResponse, bumpScale: 0.045, metalness: 0.035
      });
      m.onBeforeCompile=AG.Surfaces.windowDepth;
      m.customProgramCacheKey=()=>'campus-window-bays';
      FACADES[key] = m;
      W.facades.push(m);
    }
    return FACADES[key];
  }

  /* ------------------------------------------------------------
     文字贴图
     ------------------------------------------------------------ */
  function signTex(text, sub, opt) {
    opt = opt || {};
    const W_ = opt.w || 1024, H_ = opt.h || 200;
    return U.tex(W_, H_, (x, w, h) => {
      if (opt.bg) { x.fillStyle = opt.bg; x.fillRect(0, 0, w, h); }
      else x.clearRect(0, 0, w, h);
      if (opt.border) {
        x.strokeStyle = opt.border; x.lineWidth = 6;
        x.strokeRect(8, 8, w - 16, h - 16);
      }
      x.fillStyle = opt.color || '#ffffff';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = (opt.weight || '700') + ' ' + (opt.size || 96) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
      x.fillText(text, w / 2, sub ? h * 0.41 : h * 0.52);
      if (sub) {
        x.fillStyle = opt.subColor || 'rgba(255,255,255,.72)';
        x.font = '500 ' + (opt.subSize || 30) + 'px "Inter","Microsoft YaHei",sans-serif';
        x.fillText(sub, w / 2, h * 0.76);
      }
    });
  }

  function addSign(parent, text, sub, x, y, z, w, h, opt) {
    opt = opt || {};
    const tex = signTex(text, sub, opt);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({
        map: tex, transparent: true,
        color: 0x1a1c1e, emissive: 0xffffff, emissiveMap: tex,
        emissiveIntensity: opt.glow === undefined ? 1.0 : opt.glow,
        roughness: 0.8, depthWrite: false, side: THREE.DoubleSide
      })
    );
    m.position.set(x, y, z);
    if (opt.ry) m.rotation.y = opt.ry;
    parent.add(m);
    W.signs.push(m.material);
    return m;
  }

  /* ------------------------------------------------------------
     单栋楼：墙体 + 屋顶 + 女儿?+ 屋顶设备 + 入口 + 楼名
     ------------------------------------------------------------ */
  /* ------------------------------------------------------------
     建筑细部实例池（檐口 / 女儿墙 / 屋面设备 / 空调 / 光伏 / 阳台）
     全校区只占 4 个 draw call
     ------------------------------------------------------------ */
  const DET = {};
  const detailOwners = new Map();
  function recordDetail(code, key, x, y, z, w, h, d, rx, ry) {
    (DET[key] = DET[key] || []).push({ code, x, y, z, w, h, d, rx: rx || 0, ry: ry || 0 });
  }
  const det = recordDetail.bind(null, null);

  function buildDetails(scene) {
    const mats = { white: M.white, dark: M.roofDark, metal: M.metal, roof: M.roof, stone: M.stone,
      vent:M.vent, solar:M.pv, soffit:M.soffit, lens:M.portalLens, lobbyPane:M.clearLobby };
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sv = new THREE.Vector3();
    Object.keys(DET).forEach((k) => {
      const list = DET[k];
      if (!list.length) return;
      const inst = new THREE.InstancedMesh(geo, mats[k] || M.white, list.length);
      inst.castShadow = false;
      inst.receiveShadow = true;
      list.forEach((it, i) => {
        p.set(it.x, it.y, it.z);
        q.setFromEuler(new THREE.Euler(it.rx, it.ry, 0, 'YXZ'));
        sv.set(it.w, it.h, it.d);
        m4.compose(p, q, sv);
        inst.setMatrixAt(i, m4);
        if (it.code) {
          if (!detailOwners.has(it.code)) detailOwners.set(it.code, []);
          detailOwners.get(it.code).push({ mesh: inst, index: i, height: it.y });
        }
      });
      inst.computeBoundingSphere();
      inst.instanceMatrix.needsUpdate = true;
      scene.add(inst);
      W.details.push(inst);
    });
    DET.white = DET.dark = DET.metal = DET.roof = DET.stone = null;
  }

  W.showBuildingDetails = function (code, visible) {
    const items = detailOwners.get(code);
    if (!items) return;
    const changed = new Set();
    for (const item of items) {
      // Preserve the original matrix and move only this building's instances below the scene.
      item.mesh.instanceMatrix.array[item.index * 16 + 13] = visible ? item.height : -8000;
      changed.add(item.mesh);
    }
    for (const mesh of changed) mesh.instanceMatrix.needsUpdate = true;
  };

  function block(o, parent) {
    const det = recordDetail.bind(null, o.code);
    const g = new THREE.Group();
    g.position.set(o.ox || 0, 0, o.oz || 0);
    const s = STYLE[o.style] || STYLE.stone;
    const litRatio = Math.min(0.52, (o.lit === undefined ? 0.42 : o.lit) * 0.72);
    const mat = facadeMat(o.style || 'stone', o.seed || 1, litRatio);

    const lobbyHalf=o.entrance ? Math.min(o.w*.42,15)*.46 : 0;
    const walls = AG.campusFacades.mesh(o.w, o.h, o.d, s.u, o.storey || s.v, lobbyHalf, mat, M.frame, !!o.residenceFront && o.style==='dorm');
    walls.castShadow = true; walls.receiveShadow = true;
    g.add(walls);

    const wx = (o.cx || 0) + (o.ox || 0);
    const wz = (o.cz || 0) + (o.oz || 0);

    for (const side of [-1,1]) {
      const pipeX=wx+side*(o.w/2-.44),pipeZ=wz-o.d/2-.16;
      det('metal',pipeX,o.h*.50+.1,pipeZ,.135,o.h-.4,.14);
      det('metal',pipeX,o.h+.02,pipeZ,.33,.39,.25);
      det('metal',pipeX,o.h+.34,pipeZ-.045,.39,.27,.34);
      det('dark',pipeX,.32,pipeZ-.08,.15,.20,.28,-.30);
      det('stone',pipeX,.065,pipeZ-.27,.35,.10,.56);
      for(let y=.55;y<o.h;y+=3.6) det('dark',pipeX,y,pipeZ,.17,.066,.18);
    }

    // 檐口线脚 + 女儿墙（实例化）
    // The slab bears directly on the wall, with a continuous curb and thin metal coping.
    det('white',wx,o.h+.14,wz,o.w+.66,.32,o.d+.66);
    det('roof',wx,o.h+.48,wz,o.w+.45,.40,o.d+.45);
    const pw=.22, ry=o.h+.78;
    for(const side of [-1,1]){
      const ez=wz+side*(o.d+.22)/2, ex=wx+side*(o.w+.22)/2;
      det('metal',wx,ry,ez,o.w+.45,.26,pw);
      det('metal',ex,ry,wz,pw,.26,o.d+.45);
      det('dark',wx,ry+.15,ez,o.w+.52,.064,pw+.10);
      det('dark',ex,ry+.15,wz,pw+.10,.064,o.d+.52);
    }

    // 屋面：楼梯间 / 机房 / 水箱
    if (o.roofKit !== false) {
      const base=o.h+.68,occupied=[];
      // Keep access aisles between housings, HVAC equipment and tilted arrays.
      function reserve(x,z,w,d){
        if(Math.abs(x)+w/2>o.w/2-.81 || Math.abs(z)+d/2>o.d/2-.81)return false;
        if(occupied.some(p=>Math.abs(p.x-x)<(p.w+w)/2+.70 && Math.abs(p.z-z)<(p.d+d)/2+.70))return false;
        occupied.push({x,z,w,d});return true;
      }
      if(o.code==='A8')occupied.push({x:-7.75,z:-7,w:4.15,d:2.5});
      if(o.code==='B3')occupied.push({x:-24,z:7,w:9.2,d:11.3});
      if(o.h>14){
        const sw=3.9,sd=3.3,sh=2.87, x=o.w*.26,z=-o.d*.25, sx=wx+x,sz=wz+z;
        if(reserve(x,z,sw+.48,sd+.48)){
          det('white',sx,base+sh/2,sz,sw,sh,sd);
          det('roof',sx,base+sh+.09,sz,sw+.35,.18,sd+.35);
          det('metal',sx-.4,base+1.05,sz+sd/2+.025,1.04,2.06,.10);
          det('dark',sx-.08,base+1.04,sz+sd/2+.12,.12,.045,.09);
          det('vent',sx+sw/2+.04,base+1.8,sz,.1,.85,1.8);
          det('dark',sx+sw/2+.08,base+1.33,sz,.17,.075,1.94);
        }
      }
      const count=Math.min(3,Math.max(1,Math.floor(o.w/12)));
      for(let i=0;i<count;i++){
        const x=-o.w/2+3.4+i*4.05,z=-o.d*.25,cx=wx+x,cz=wz+z;
        if(!reserve(x,z,3.10,1.88))continue;
        det('stone',cx,base+.105,cz,3.00,.21,1.78);
        det('vent',cx,base+.74,cz,2.76,1.07,1.5);
        det('metal',cx,base+1.31,cz,2.95,.11,1.69);
        det('dark',cx-.64,base+1.39,cz,.97,.065,1.04);
        det('dark',cx+.64,base+1.39,cz,.97,.065,1.04);
      }
      if(['lab','panel','white'].includes(o.style) && o.w>20){
        const columns=Math.min(4,Math.floor((o.w-4)/5.1));
        for(let row=0;row<2;row++)for(let col=0;col<columns;col++){
          const x=(col-(columns-1)/2)*5.21,z=o.d*.14+(row-.5)*3.08, cx=wx+x,cz=wz+z;
          if(!reserve(x,z,4.46,2.22))continue;
          for(const side of [-1,1]){
            const pz=side*.76,rise=.52+pz*.22;
            for(const lateral of [-1.57,1.57]){
              det('stone',cx+lateral,base+.056,cz+pz,.32,.11,.36);
              det('metal',cx+lateral,base+.10+(rise-.10)/2,cz+pz,.055,rise-.10,.067);
            }
          }
          det('metal',cx,base+.53,cz,4.46,.094,2.22,-.215);
          det('solar',cx,base+.592,cz-.009,4.37,.035,2.13,-.215);
        }
      }
      g.userData.roofEquipment=occupied;
    }

    // 空调外机（宿舍 / 实验楼立面）
    if ((o.style === 'dorm' || o.style === 'lab') && o.h > 10) {
      const floors=Math.max(1,Math.round(o.h/(o.storey||s.v))), fh=o.h/floors;
      const gallery=o.style==='dorm' && o.residenceFront, edge=gallery ? 1.6 : 0;
      const bays=gallery ? Math.max(5,Math.round(o.w/4.7)) : Math.max(2,Math.round(o.w/s.u));
      const bw=(o.w-2*edge)/bays;
      for(const side of o.style==='lab'?[-1]:[-1,1]){
        for(let bay=1;bay<bays;bay+=3){
          const ax=wx-o.w/2+edge+bay*bw, face=wz+side*o.d/2;
          for(let floor=0;floor<floors;floor++){
            if(floor===0 && o.entrance && side===1 && Math.abs(ax-wx)<8)continue;
            const y=(floor+.70)*fh;
            det('vent',ax,y,face+side*.24,.86,.54,.40);
            for(const dx of [-.28,.28])
              det('metal',ax+dx,y-.30,face+side*.23,.065,.08,.46);
          }
        }
      }
      if (o.style === 'dorm' && !o.residenceFront) {
        const railW = o.w * 0.72;
        for (let f = 1; f <= floors; f++) {
          const gap=f===1&&o.entrance ? Math.min(railW-1,Math.min(o.w*.42,15)+.7) : 0;
          const spans=gap ? [[-(railW+gap)/4,(railW-gap)/2],[(railW+gap)/4,(railW-gap)/2]] : [[0,railW]];
          for(const [centre,width] of spans){
            const z=wz+o.d/2;
            det('stone',wx+centre,f*fh-.90,z+.46,width+.12,.15,.99);
            det('white',wx+centre,f*fh-.48,z+.89,width,.72,.13);
            det('metal',wx+centre,f*fh-.095,z+.89,width+.06,.065,.15);
          }
        }
      }
    }

    // Vertical shade blades face the afternoon sun on the west-facing college row.
    // Shallower horizontal shades are cantilevered over the south-facing office bays.
    if(o.entrance && ['A6','A7','B1','B2','B3','B5','E1'].includes(o.code)){
      const west=['B1','B2','B5'].includes(o.code), n=Math.max(2,Math.round(o.w/s.u)), pitch=o.w/n;
      const floors=Math.max(1,Math.round(o.h/(o.storey||s.v))), fh=o.h/floors;
      for(const side of [-1,1]){
        const bay=side*(o.w/2-pitch*1.45);
        for(let f=1;f<floors;f++){
          const cz=wz+o.d/2, head=(f+.78)*fh;
          if(west){
            const edge=wx+bay-side*pitch*.31;
            det('soffit',edge,(f+.50)*fh,cz+.25,.12,fh*.59,.57);
            det('metal',edge+side*.27,(f+.50)*fh,cz+.18,.065,fh*.55,.42);
            det('stone',edge+side*.135,head,cz+.12,.56,.087,.36);
          }else{
            det('soffit',wx+bay,head,cz+.28,pitch*1.52,.104,.64,-.06);
            for(const dx of [-.54,.54])det('metal',wx+bay+dx*pitch,head-.13,cz+.21,.062,.065,.47,-.44);
          }
        }
      }
    }
    if(o.entrance && o.code==='A8'){
      for(const side of [-1,1]){
        const cx=wx+side*o.w*.34,face=wz+o.d/2,span=o.w*.255;
        for(let j=0;j<7;j++)
          det('soffit',cx,3.82-j*.039,face+.22+j*.235,span,.082,.192,-.24);
        for(const edge of [-1,1]){
          det('metal',cx+edge*span*.42,3.52,face+.88,.09,.13,1.82,-.16);
          det('metal',cx+edge*span*.42,3.12,face+.53,.065,.08,1.39,.64);
        }
      }
    }
    if(o.entrance && o.code==='E3'){
      const face=wx+o.w/2;
      for(const side of [-1,1]){
        const z=wz+side*o.d*.235;
        det('metal',face+.095,2.12,z,.23,2.7,4.38);
        det('dark',face+.22,2.12,z,.084,2.45,4.12);
        for(let j=0;j<11;j++)det('vent',face+.276,1.04+j*.215,z,.135,.11,4.02);
        det('soffit',face+.25,3.51,z,.59,.09,4.52);
      }
    }

    // 入口雨棚 + 台阶 + 门厅
    if (o.entrance) {
      const ez = o.d / 2;
      const ew = Math.min(o.w * 0.42, 15);
      g.add(U.box(ew,.22,3.8,M.white,0,4.40,ez+1.30,null));
      det('soffit',wx,4.255,wz+ez+1.30,ew-.16,.082,3.58);
      det('metal',wx,4.52,wz+ez+3.13,ew+.07,.072,.16);
      for(let seam=-ew/2+.95;seam<ew/2-.3;seam+=1.18)
        det('dark',wx+seam,4.209,wz+ez+1.30,.018,.013,3.51);
      for(const side of [-1,1]){
        det('dark',wx+side*ew*.28,4.20,wz+ez+1.30,ew*.25,.035,.14);
        det('lens',wx+side*ew*.28,4.177,wz+ez+1.30,ew*.24,.016,.083);
      }
      const entryW=ew*.92, opening=2.30, sideW=(entryW-opening)/2;
      U.box(entryW,3.96,.13,M.lobbyStone,0,1.98,ez-1.50,g);
      U.box(entryW,.12,1.57,M.soffit,0,3.94,ez-.70,g);
      U.box(entryW,.10,1.52,M.stone,0,.62,ez-.70,g);
      det('lobbyPane',wx,3.53,wz+ez+.12,entryW,.90,.045);
      U.box(entryW,.10,.23,M.frame,0,3.04,ez+.14,g);
      for(const side of [-1,1]){
        const cx=side*(opening+sideW)/2;
        det('lobbyPane',wx+cx,1.81,wz+ez+.12,sideW,2.42,.045);
        U.box(.14,3.99,1.50,M.lobbyStone,side*(entryW/2-.04),2.0,ez-.715,g);
        for(let j=0;j<3;j++)
          det('soffit',wx+cx+(j-1)*sideW*.29,1.76,wz+ez-1.41,.058,2.10,.09);
        det('lens',wx+cx,3.60,wz+ez-1.38,sideW*.86,.054,.065);
        det('metal',wx+cx,1.01,wz+ez-1.30,sideW*.91,.11,.25);
        U.box(sideW,.51,.25,M.stone,cx,.34,ez+.13,g);
        for(const u of [-.5,0,.5]) U.box(.075,3.85,.20,M.frame,cx+sideW*u,2.03,ez+.16,g);
        U.box(sideW,.05,.20,M.metal,cx,1.33,ez+.17,g);
      }
      det('metal',wx,4.515,wz+ez+1.30,ew-.08,.035,3.62);
      for (let i = 0; i < 3; i++) {
        const height=0.22*(i+1), depth=i===2?2.35:1.08;
        const offset=ez+[3.64,2.64,1.0][i];
        g.add(U.box(ew*0.94,height,depth,M.stone,0,height/2,offset,null));
        W.registerTread(o.code,wx,wz+offset,ew*0.94,depth,height,i===2?'sill':'tread');
      }
      // 雨棚柱
      for (const sgn of [-1, 1]) {
        g.add(U.cyl(0.14, 0.14, 4.2, M.metal, sgn * ew * 0.4, 2.1, ez + 2.5, null, 6));
      }
    }

    // 楼名
    if (o.name) {
      const signWidth = o.residenceFront ? Math.min(o.w * .29, 9.8) : Math.min(o.w * .7, 15);
      const signHeight = o.residenceFront ? 1 : 1.7;
      const y = o.residenceFront ? 4.20 : o.h - 1.4;
      const z = o.d / 2 + (o.residenceFront ? 3.29 : .13);
      U.box(signWidth + .35, signHeight - .06, .14, M.frame, 0, y, z, g);
      addSign(g, o.name, o.sub || '', 0, y, z + .085, signWidth, signHeight, {
        color: '#f4f6f8', size: 104, subSize: 32, glow: 0.9
      });
    }
    parent.add(g);
    W.colliders.push({ x: wx, z: wz, hw: o.w / 2 + 0.6, hd: o.d / 2 + 0.6, h: o.h, code: o.code || '' });
    return g;
  }

  function building(o) {
    const grp = new THREE.Group();
    grp.position.set(o.x, 0, o.z);
    W.scene.add(grp);

    // 主体
    block({
      cx: o.x, cz: o.z, w: o.w, d: o.d, h: o.h,
      style: o.style, seed: o.seed, lit: o.lit, code: o.code,
      entrance: o.entrance !== false, name: o.name, sub: o.sub,
      residenceFront: o.residenceFront, storey: o.storey,
      roofMat: o.roofMat, roofKit: o.roofKit
    }, grp);

    // 裙房 / 副楼
    (o.wings || []).forEach((wg, i) => {
      block({
        cx: o.x, cz: o.z, ox: wg.ox || 0, oz: wg.oz || 0, code: o.code,
        w: wg.w, d: wg.d, h: wg.h, style: wg.style || o.style,
        seed: (o.seed || 1) + 11 + i, lit: wg.lit === undefined ? (o.lit || 0.42) : wg.lit,
        entrance: false, name: wg.name || '', sub: wg.sub || '',
        roofMat: o.roofMat, roofKit: wg.roofKit, storey: wg.storey
      }, grp);
    });

    if (o.mapColor !== false) {
      W.mapShapes.push({
        t: 'rect', x: o.x, z: o.z, w: o.w, d: o.d,
        c: o.mapColor || '#c8ccd2', name: o.name || '', code:o.code
      });
    }
    if (o.name && o.label !== false) {
      W.labels.push({ name: o.name, x: o.x, y: o.h + 3.4, z: o.z, sub: o.sub || '' });
    }
    if (o.name && o.act) {
      const walls = grp.children[0].children[0];
      W.addInteract(walls, o.name, o.act);
    }
    if (o.code) {
      W.bld = W.bld || {};
      W.bld[o.code] = {
        code: o.code, x: o.x, z: o.z, w: o.w, d: o.d, h: o.h,
        group: grp, style: o.style,
        portal:o.entrance===false ? null : {x:0,z:o.d/2+.12,nx:0,nz:1}
      };
    }
    return grp;
  }

  /* ------------------------------------------------------------
     地面
     ------------------------------------------------------------ */
  function groundPlane(w, d, mat, x, z, y) {
    const geo = new THREE.PlaneGeometry(w, d);
    const meters = mat.userData.tileMeters;
    if (meters) {
      const uv = geo.getAttribute('uv'), pos = geo.getAttribute('position');
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (pos.getX(i) + x) / meters, (pos.getY(i) - z) / meters);
      }
    }
    const m = new THREE.Mesh(geo, mat);
    m.rotation.order = 'YXZ';
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y === undefined ? 0 : y, z);
    m.receiveShadow = true;
    return m;
  }

  function road(w, d, x, z, y) {
    return groundPlane(w, d, M.road, x, z, y === undefined ? 0.03 : y);
  }

    /* ------------------------------------------------------------
     底图：尚电环路 / 河道与五桥 / 操场 / 球场
     ------------------------------------------------------------ */
    /* ------------------------------------------------------------
     底图：路网 / 河道 / 草坪 / 操场 / 球场
     对照官方平面图：北侧大片草坪与预留地，中部教学核心，南侧生活区，
     东侧沪城环路，西侧体育区与建设指挥部
     ------------------------------------------------------------ */
  const ROADS = [-95, 20, 100, 156];
  W.gate2Street={x:166,west:158.6,east:174,from:-180,to:190,parcel:{x:143,z:129}};
  const ROAD_W = 12;
  const XROADS = [-200, 215];
  // The user-supplied satellite view places the green field opposite A6 and
  // the basketball apron opposite the library, north of the athletics track.
  const northPitch={x:-235,z:-64.8,w:41.7,d:54.4};
  const basketball={x:-239,z:-12.6,w:51.8,d:43.8,rows:[-27,-12.6,1.8]};
  // 外围道路及西南绿地按校方图的相对方位绘制。
  const site = [[-278,-210],[240,-210],[240,190],[-197,190],[-208,245],[-417,245]];
  W.walkBoundary = site;
  W.siteOutline = [[-288,-223],[254,-223],[254,204],[-186,204],[-197,258],[-435,258]];
  // The public plan shows open green space west of the sports precinct.
  // These low planted knolls are landscape interpretation, with level paving around them.
  const meadowKnolls = [
    {x:-313,z:89,rx:25,rz:19,h:0.66}, {x:-330,z:157,rx:29,rz:26,h:1.08},
    {x:-271,z:217,rx:25,rz:13,h:0.54}, {x:-371,z:212,rx:21,rz:16,h:0.74}
  ];
  function radiusAt(p, x, z) { return Math.hypot((x-p.x)/p.rx,(z-p.z)/p.rz); }
  function knollHeight(p, r) { return p.h * Math.max(0,1-r*r)**2; }
  const treadCells=new Map(),sills=new Map();
  const treadCell=(i,j)=>(i+64)*128+j+64;
  // Small objects use a separate spatial index so walking through a grove
  // does not require checking every lamp and tree on the campus per step.
  const propCells = new Map();
  function registerProp(x,z,hw,hd,top,yaw=0,bottom=0) {
    const cos=Math.cos(yaw),sin=Math.sin(yaw);
    const prop={x,z,hw,hd,top,bottom,cos,sin};
    const rx=Math.abs(cos)*hw+Math.abs(sin)*hd+.65;
    const rz=Math.abs(sin)*hw+Math.abs(cos)*hd+.65;
    for(let i=Math.floor((x-rx)/12);i<=Math.floor((x+rx)/12);i++)
      for(let j=Math.floor((z-rz)/12);j<=Math.floor((z+rz)/12);j++){
        const key=treadCell(i,j);
        if(!propCells.has(key))propCells.set(key,[]);
        propCells.get(key).push(prop);
      }
  }
  W.sceneryBlocks=function(x,z,footY=0,radius=.45) {
    const props=propCells.get(treadCell(Math.floor(x/12),Math.floor(z/12)));
    if(!props)return false;
    for(const p of props){
      if(footY>p.top+.08 || footY+1.65<p.bottom)continue;
      const dx=x-p.x,dz=z-p.z;
      const u=Math.max(0,Math.abs(dx*p.cos-dz*p.sin)-p.hw);
      const v=Math.max(0,Math.abs(dx*p.sin+dz*p.cos)-p.hd);
      if(u*u+v*v<radius*radius)return true;
    }
    return false;
  };
  // Keep the through lane clear, including where two sidewalk meshes intersect.
  function propFitsWalkway(x,z,r) {
    return !W.walkSegments.some(s=>nearWalk(x,z,s,Math.max(.72,Math.min(s.width*.5,1.1))+r-s.width*.5));
  }
  W.registerTread = function (code,x,z,w,d,height,kind='tread') {
    const patch={code,kind,left:x-w/2,right:x+w/2,near:z-d/2,far:z+d/2,height,upper:kind==='upper'};
    if(kind==='sill' && code) sills.set(code,patch);
    for(let i=Math.floor(patch.left/16);i<=Math.floor(patch.right/16);i++){
      for(let j=Math.floor(patch.near/16);j<=Math.floor(patch.far/16);j++){
        const cell=treadCell(i,j);
        if(!treadCells.has(cell))treadCells.set(cell,[]);
        treadCells.get(cell).push(patch);
      }
    }
  };
  W.floorToWorld = function (building, x, z) {
    const cos = building.frontCos ?? 1, sin = building.frontSin ?? 0;
    return { x: building.x + cos*x + sin*z, z: building.z - sin*x + cos*z };
  };
  W.worldToFloor = function (building, x, z) {
    const dx = x - building.x, dz = z - building.z;
    const cos = building.frontCos ?? 1, sin = building.frontSin ?? 0;
    return { x: cos*dx - sin*dz, z: sin*dx + cos*dz };
  };

  // Building geometry uses floor-local coordinates. The shared collision,
  // map, detail and tread collections instead store campus coordinates.
  W.orientBuilding = function (code, quarterTurns) {
    const b = W.bld[code], yaw = quarterTurns * Math.PI / 2;
    b.frontYaw = yaw;
    b.frontSin = Math.round(Math.sin(yaw));
    b.frontCos = Math.round(Math.cos(yaw));
    b.group.rotation.y = yaw;
    b.localWidth = b.w;
    b.localDepth = b.d;
    const swapAxes = b.frontSin !== 0;
    if (swapAxes) [b.w, b.d] = [b.d, b.w];

    function rotatePosition(item) {
      Object.assign(item, W.floorToWorld(b, item.x - b.x, item.z - b.z));
    }
    for (const box of W.colliders.filter(item => item.code === code)) {
      rotatePosition(box);
      if (swapAxes) [box.hw, box.hd] = [box.hd, box.hw];
    }
    for (const shape of W.mapShapes.filter(item => item.code === code && item.t === 'rect')) {
      rotatePosition(shape);
      if (swapAxes) [shape.w, shape.d] = [shape.d, shape.w];
    }
    for (const entries of Object.values(DET)) {
      for (const part of entries) {
        if (part.code !== code) continue;
        rotatePosition(part);
        part.ry += yaw;
      }
    }
    const treads = new Set();
    for (const [cell, patches] of treadCells) {
      const owned = patches.filter(p => p.code === code);
      if (!owned.length) continue;
      for (const patch of owned) treads.add(patch);
      treadCells.set(cell, patches.filter(p => p.code !== code));
    }
    for (const p of treads) {
      const center = W.floorToWorld(b, (p.left+p.right)/2-b.x, (p.near+p.far)/2-b.z);
      const w = p.right - p.left, d = p.far - p.near;
      W.registerTread(code, center.x, center.z, swapAxes ? d : w, swapAxes ? w : d, p.height, p.kind);
    }
  };
  W.entrySillHeight = function (code,x,z) {
    const p=sills.get(code),margin=0.46;
    return p && x>=p.left-margin && x<=p.right+margin && z>=p.near-margin && z<=p.far+margin?p.height:0;
  };
  function landscapeHeightAt(x,z) {
    for (const p of meadowKnolls) {
      if (Math.abs(x-p.x)<=p.rx && Math.abs(z-p.z)<=p.rz) return knollHeight(p,radiusAt(p,x,z));
    }
    return 0;
  }
  W.groundHeightAt = function(x,z,previousFootY) {
    const patches=treadCells.get(treadCell(Math.floor(x/16),Math.floor(z/16)));
    let height=0;
    if(patches)for(const p of patches) {
      if(x<p.left || x>p.right || z<p.near || z>p.far) continue;
      // A visitor under the raised canteen platform stays on the ground floor.
      if(p.upper && !(previousFootY>=p.height-0.45)) continue;
      height=Math.max(height,p.height);
    }
    return height || landscapeHeightAt(x,z);
  };
  function publishWalk(x1,z1,x2,z2,width,kind) {
    W.walkSegments.push({x1,z1,x2,z2,width,kind});
  }
  function pavedWalk(g,x1,z1,x2,z2,width,kind,y=0.056) {
    const strip=groundPlane(width,Math.hypot(x2-x1,z2-z1),M.path,(x1+x2)/2,(z1+z2)/2,y);
    strip.rotation.y=Math.atan2(x2-x1,z2-z1);
    g.add(strip);
    publishWalk(x1,z1,x2,z2,width,kind);
  }
  const BRIDGES = [
    { z: -95, name: '北段跨河桥' }, { z: -40, name: '学术区人行桥' },
    { z: 20, name: '中轴跨河桥' }, { z: 100, name: '生活区北桥' }, { z: 156, name: '生活区南桥' }
  ];

  function siteShape(points) {
    return new THREE.Shape(points.map(([x,z]) => new THREE.Vector2(x, -z)));
  }
  function landscapeRings(p,radii,heightAt,material) {
    const pos=[],uv=[],indices=[],sides=64;
    for (const r of radii) {
      for (let j=0; j<sides; j++) {
        const a=2*Math.PI*j/sides,x=p.x+p.rx*r*Math.cos(a),z=p.z+p.rz*r*Math.sin(a);
        pos.push(x,heightAt(r),z); uv.push(x/M.grass.userData.tileMeters,-z/M.grass.userData.tileMeters);
      }
    }
    for (let i=1; i<radii.length; i++) for(let j=0;j<sides;j++) {
      const a=(i-1)*sides+j,b=(i-1)*sides+(j+1)%sides;
      indices.push(a,b,b+sides,a,b+sides,a+sides);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,material); mesh.receiveShadow=true; return mesh;
  }
  function buildSite(g) {
    AG.buildHorizon(g,M.grass,canalX);
    const slab = new THREE.ExtrudeGeometry(siteShape(W.siteOutline), { depth: 1.9, curveSegments:32, bevelEnabled: false });
    slab.rotateX(-Math.PI / 2);
    const base = new THREE.Mesh(slab, new THREE.MeshStandardMaterial({ color: 0x82866c, roughness: 0.97 }));
    base.position.y = -2.1;
    base.receiveShadow = true;
    g.add(base);
    const ground = new THREE.ShapeGeometry(siteShape(site),32);
    const uv = ground.getAttribute('uv');
    for (let i=0; i<uv.count; i++) uv.setXY(i, uv.getX(i)/M.grass.userData.tileMeters, uv.getY(i)/M.grass.userData.tileMeters);
    ground.rotateX(-Math.PI / 2);
    const turf = new THREE.Mesh(ground, M.grass);
    turf.receiveShadow = true; g.add(turf);
    const meadow = M.grass;
    for (const p of meadowKnolls) {
      g.add(landscapeRings(p,[0,0.20,0.42,0.64,0.86,1],r=>knollHeight(p,r)+0.008,meadow));
    }
    for (let i=0; i<site.length; i++) {
      const [x1,z1]=site[i], [x2,z2]=site[(i+1)%site.length];
      const dx=x2-x1, dz=z2-z1, len=Math.hypot(dx,dz);
      const nx=dz/len, nz=-dx/len;
      const x=(x1+x2)/2+nx*6, z=(z1+z2)/2+nz*6;
      const strip=road(10, len+9, x, z, -0.12);
      strip.rotation.order='YXZ'; strip.rotation.y=Math.atan2(dx,dz);
      g.add(strip);
    }
    // Along Tangxia Road the university basemap shows a second channel outside the site.
    const shore=[[-305,-226],[-320,-178],[-349,-116],[-363,-52],[-375,14],[-400,99],[-423,176],[-452,256]];
    const positions=[],colors=[],indices=[];
    const section=[[-10,-1.85,0x8f9d76],[-7,-1.08,0x80916a],[-5,-1.58,0x709899],
      [5,-1.58,0x709899],[7,-1.06,0xa6ac87],[10,-0.54,0x9ca485],[0,-0.26,0xa6af8b]];
    for (let i=0;i<shore.length;i++) {
      const [x,z]=shore[i],a=shore[Math.max(0,i-1)],b=shore[Math.min(shore.length-1,i+1)];
      const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      for(let k=0;k<section.length;k++) {
        const [distance,height,tint]=section[k];
        if(k===section.length-1) positions.push(-278-(z+210)*139/455-7,height,z);
        else positions.push(x+dz/length*distance,height,z-dx/length*distance);
        const color=new THREE.Color(tint); colors.push(color.r,color.g,color.b);
      }
      if(i) for(let k=0;k<section.length-1;k++){
        const a0=(i-1)*section.length+k,b0=a0+section.length;
        indices.push(a0,b0,b0+1,a0,b0+1,a0+1);
      }
    }
    const bank=new THREE.BufferGeometry();
    bank.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    bank.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    bank.setIndex(indices);bank.computeVertexNormals();
    g.add(new THREE.Mesh(bank,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.86})));
  }

  // 从实际 A0 模型只采样一次正立面。在池面上按视线求倒影，不重绘整个校园。
  function preparePoolReflection(renderer, library) {
    const w = library.w + 5, h = library.h + 3;
    const target = W.poolTarget ||= new THREE.WebGLRenderTarget(256,256,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
    const elevation = new THREE.Scene();
    const clone = library.group.clone();
    const night=W.sky.night;
    elevation.add(clone,new THREE.HemisphereLight(0xc9deed,0x98948a,1.6-1.28*night));
    const sun=new THREE.DirectionalLight(night>.7?0xb8c9db:0xfff2d8,2.0-1.65*night);
    sun.position.set(5,8,-3); elevation.add(sun);
    const eye = new THREE.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,240);
    eye.position.set(library.x+115,h/2,library.z);
    eye.lookAt(library.x,h/2,library.z);
    const previous = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
    const color = renderer.getClearColor(new THREE.Color());
    renderer.setRenderTarget(target); renderer.setClearColor(0,0);
    renderer.clear(); renderer.render(elevation,eye);
    renderer.setRenderTarget(previous); renderer.setClearColor(color,alpha);
    clone.traverse(node=>{if(node.isInstancedMesh)node.dispose();});
    W.riverUniforms.poolElevation.value=target.texture;
    W.riverUniforms.poolFacade.value.set(library.x+library.w*.40,library.z,w,h);
  }

  // The east arcade has a distinctive two-tower silhouette. Keep one elevation
  // for wet paving, generated only on demand and reused until the lamps change.
  function captureWetPower(renderer) {
    const b=W.bld.A9, height=b.h+4, width=b.d+5;
    const target=W.powerWetTarget ||= new THREE.WebGLRenderTarget(AG.compactGPU?192:384,160,{
      minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
    const night=W.sky.night, scene=new THREE.Scene(), model=b.group.clone();
    scene.add(model,new THREE.HemisphereLight(0xc4d1d4,0x9c9588,1.55-1.35*night));
    const sun=new THREE.DirectionalLight(0xfff0d9,1.40-1.24*night);
    sun.position.set(4,8,3);scene.add(sun);
    const camera=new THREE.OrthographicCamera(-width/2,width/2,height/2,-height/2,.1,104);
    camera.position.set(b.x+81,height*.5,b.z);camera.lookAt(b.x,height*.5,b.z);
    const before=renderer.getRenderTarget(),clear=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha();
    const shadows=renderer.shadowMap.enabled;
    try{
      renderer.shadowMap.enabled=false;renderer.setRenderTarget(target);renderer.setClearColor(0,0);
      renderer.clear();renderer.render(scene,camera);
    } finally {
      renderer.setRenderTarget(before);renderer.setClearColor(clear,alpha);renderer.shadowMap.enabled=shadows;
      model.traverse(node=>{if(node.isInstancedMesh)node.dispose();});
    }
    W.wetReflections.wetPower.value=target.texture;
    W.wetReflections.powerFace.value.set(b.x+b.w*.5,b.z,width,height);
  }

  function crossGate2Street(g,z) {
    const street=W.gate2Street;
    publishWalk(street.west,z,street.east,z,2.8,'crossing');
    for(let x=street.x-4.5;x<street.x+5;x+=1.52)
      g.add(groundPlane(.69,2.8,M.line,x,z,.077));
  }

  function buildGate2Street(g) {
    const s=W.gate2Street;
    g.add(road(10,s.to+4-s.from,s.x,(s.from+s.to+4)/2,.036));
    W.mapShapes.push({t:'line',x1:s.x,z1:s.from,x2:s.x,z2:s.to,c:'#7f8985',w:4});
    // Continuous pavements and flush, striped crossings at the intervening roads.
    for(const x of [s.west,s.east]){
      let previous=-174.8;
      for(const row of ROADS){
        const kerb=row===20?9.15:7.7;
        pavedWalk(g,x,previous,x,row-kerb,2.8,'sidewalk');
        publishWalk(x,row-kerb,x,row+kerb,2.8,'crossing');
        for(let z=row-kerb+2.4;z<row+kerb-1.9;z+=1.56)
          g.add(groundPlane(2.8,.69,M.line,x,z,.077));
        previous=row+kerb;
      }
      pavedWalk(g,x,previous,x,188.8,2.8,'sidewalk');
    }
    crossGate2Street(g,-174.8);
    for(let z=-167;z<=181;z+=11){
      if(ROADS.some(r=>Math.abs(z-r)<14))continue;
      g.add(groundPlane(.14,3.5,M.line,s.x,z,.055));
    }
    const parcel=s.parcel;
    g.add(groundPlane(7.25,18.7,M.plaza,parcel.x+8.65,parcel.z,.052));
    pavedWalk(g,parcel.x+5.6,parcel.z,s.west,parcel.z,3.3,'parcel',.063);
    // Both panels point to the same forecourt when approached from opposite directions.
    const signX=s.west-2.08,signZ=parcel.z+9.1;
    U.box(.10,2.0,.10,M.frame,signX,1,signZ,g);
    U.box(2.48,.64,.14,M.frame,signX,1.86,signZ,g);
    addSign(g,'↑ 二号门','快递站 →',signX,1.86,signZ-.085,2.4,.58,{ry:Math.PI,color:'#f1eee0',size:92,subSize:49,glow:.45});
    addSign(g,'↑ 学院区','← 快递站',signX,1.86,signZ+.085,2.4,.58,{color:'#f1eee0',size:92,subSize:49,glow:.45});
  }

  function gardenWalk(g,points,width,y) {
    const vertices=[],uv=[],indices=[];
    for(let i=0;i<points.length;i++){
      const [x,z]=points[i];
      const [ax,az]=points[Math.max(0,i-1)],[bx,bz]=points[Math.min(points.length-1,i+1)];
      const dx=bx-ax,dz=bz-az,half=width*.5/Math.hypot(dx,dz);
      for(const side of [-1,1]){
        const u=x+side*dz*half,v=z-side*dx*half;
        vertices.push(u,y,v);uv.push(u/4,-v/4);
      }
      if(i){
        const j=i*2;
        indices.push(j-2,j,j-1,j,j+1,j-1);
        publishWalk(...points[i-1],x,z,width,'garden');
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,M.path);mesh.receiveShadow=true;g.add(mesh);
  }
  function curvedGardenWalk(g,points,width) {
    const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)));
    gardenWalk(g,curve.getPoints((points.length-1)*3).map(p=>[p.x,p.z]),width,.078);
  }
  // The aerial view shows a curved garden west of the library and a formal
  // rectangular forecourt extending east from the water. Both remain level.
  function buildLibraryGardens(g) {
    const paths = new THREE.Group();
    paths.name = '图文中心 · 西庭与东岸庭园';
    g.add(paths);
    const west = -120.8, north = -43, length = 53.85;
    for (const side of [-1,1]) {
      const points=[];
      for(let i=0;i<=14;i++){
        const angle=Math.PI*i/14;
        points.push([west+side*11.6*Math.sin(angle), north+length*(1-Math.cos(angle))*.5]);
      }
      gardenWalk(paths,points,2.40,.077);
    }
    // The east-side path runs around the basin head and through the lawns.
    const head=65.2, end=W.gate2Street.west;
    const first=65.8;
    paths.add(groundPlane(end-first,25.2,M.plaza,(first+end)/2,-9,.070));
    pavedWalk(paths,head,-21,head,3,3.6,'promenade',.091);
    pavedWalk(paths,head,-9,end,-9,4.6,'promenade',.092);
    for(const z of [-21,3])pavedWalk(paths,95,z,end,z,3.6,'garden',.091);
    const coping=new THREE.MeshStandardMaterial({color:0xaaa69a,roughness:.84});
    for(const [left,right] of [[68,92.8],[97.2,116.8],[121.2,138.9],[142.5,155.6]]) {
      for(const z of [-15,-3]) {
        const x=(left+right)/2,w=right-left,d=6.8;
        paths.add(groundPlane(w,d,M.grass,x,z,.126));
        for(const side of [-1,1]) {
          U.box(w+.30,.107,.15,coping,x,.098,z+side*(d+.15)/2,paths);
          U.box(.15,.107,d,coping,x+side*(w+.15)/2,.098,z,paths);
        }
      }
    }
    pavedWalk(paths,140.7,-21,140.7,3,2.65,'garden',.093);
  }

  function buildGround(scene) {
    const g = new THREE.Group();

    buildSite(g);
    g.add(road(10,38,-200,175,.036));
    W.mapShapes.push({t:'line',x1:-200,z1:156,x2:-200,z2:190,c:'#7f8985',w:4});
    buildGate2Street(g);
    // The northern cross street joins the top of the Gate 2 approach.
    g.add(road(8,89,-113,-137));
    for (const [left,right] of [[-113,canalX(-180)-16],[canalX(-180)+16,W.gate2Street.x]]) {
      g.add(road(right-left,7,(left+right)/2,-180));
    }

    // 东西向道路
    ROADS.forEach((z) => {
      const w = z === 20 ? 15 : ROAD_W;
      const bridge = W.bridges.find(b=>b.z===z);
      for (const [left,right] of [[XROADS[0]-9,bridge.x-bridge.halfDeck],[bridge.x+bridge.halfDeck,RING.x+23]]) {
        g.add(road(right-left,w,(left+right)/2,z));
      }
      W.mapShapes.push({ t: 'line', x1: XROADS[0], z1: z, x2: RING.x + 20, z2: z, c: '#71767c', w: 5 });
    });
    // 南北向道路
    XROADS.forEach((x) => {
      g.add(road(ROAD_W, RING.zs - RING.zn + 40, x, (RING.zs + RING.zn) / 2 + 10));
      W.mapShapes.push({ t: 'line', x1: x, z1: RING.zn - 20, x2: x, z2: RING.zs + 20, c: '#71767c', w: 4 });
    });

    // 中线虚线
    ROADS.forEach((z) => {
      for (let x = XROADS[0] + 10; x < RING.x + 14; x += 17) {
        if (Math.abs(x-canalX(z))<26 || Math.abs(x-W.gate2Street.x)<11 || XROADS.some(axis=>Math.abs(axis-x)<9)) continue;
        g.add(groundPlane(6.5, 0.3, M.line, x, z, 0.045));
      }
    });

    // 河道 + 五桥
    buildCanal(g);

    // 中央礼仪广场（图文信息中心南侧）
    g.add(groundPlane(96, 20, M.plaza, -77, 38, 0.04));
    W.mapShapes.push({ t: 'rect', x: -77, z: 38, w: 96, d: 20, c: '#9aa0a6', name: '中央广场' });
    // 图书馆东侧广场
    g.add(groundPlane(44, 28, M.plaza, -14, -40, 0.04));
    // 图文中心东侧的轴线由水面、沿水步道与入口广场相连。
    // A single continuous water surface widens into two arms before the library.
    // Use the river's own UV axes at these joins so ripples cross the old banks.
    g.add(groundPlane(16,39,M.plaza,-47.7,-12.5,.094));
    const coping = new THREE.MeshStandardMaterial({color:0xbab4a6,roughness:.88});
    const {north,south,west,east}=libraryBasin;
    for(const side of [-1,1]){
      const end=side<0?west:east;
      const shore=z=>canalX(z)+side*CAN.w*.5/CAN_C;
      const corners=[[end,north],[end,south],[shore(south),south],[shore(north),north]];
      if(side===1)corners.reverse();
      const positions=[],uv=[],mx=(CAN.x0+CAN.x1)/2,mz=(CAN.z0+CAN.z1)/2;
      for(const [x,z] of corners){
        positions.push(x,.07,z);
        uv.push(.5+((x-mx)*CAN_C-(z-mz)*CAN_S)/CAN.w,
                .5-((x-mx)*CAN_S+(z-mz)*CAN_C)/CAN_LEN);
      }
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
      const arm=new THREE.Mesh(geo,W.water);arm.receiveShadow=true;g.add(arm);
      U.box(.32,.17,south-north+.5,coping,end+side*.16,.12,(north+south)/2,g);
      for(const [z,edge] of [[north,-1],[south,1]]){
        const x=shore(z);
        U.box(Math.abs(end-x)+.44,.17,.32,coping,(end+x)/2,.12,z+edge*.16,g);
      }
    }
    W.mapShapes.push({t:'rect',x:(west+east)/2,z:(north+south)/2,w:east-west,d:south-north,c:'#84b8bc',name:'水景'});
    pavedWalk(g,west-2.5,-21,west-2.5,3,3.4,'waterfront',.102);
    for (const z of [3,-21]) {
      const westBank = canalX(z) - 12.5/CAN_C, eastBank = canalX(z) + 12.5/CAN_C;
      for (const [left,right] of [[-49,westBank],[eastBank,95]]) {
        pavedWalk(g,left,z,right,z,4.2,'waterfront',0.102);
      }
    }
    // 入口两侧的步行园路、绿篱与树阵延续河岸景观。
    // The updated map has one large uninterrupted lawn north of the east forecourt.
    for (const x of [95,119]) pavedWalk(g,x,-21,x,10.85,2.8,'path');
    buildLibraryGardens(g);
    const academicBridge=W.bridges.find(b=>b.z===-40);
    const landing=academicBridge.x+academicBridge.halfSpan;
    pavedWalk(g,landing,-40,72,-40,4.15,'promenade');
    const lawnEdge=[[72,-40],[76,-37],[76,-28],[73.5,-23],[70,-21]];
    curvedGardenWalk(g,lawnEdge,3.1);
    const northGarden=[[72,-40],[73,-53],[78,-68],[85,-77],[96,-81],[109,-80],[122,-76],[137,-78],[147,-81],[158.6,-81]];
    curvedGardenWalk(g,northGarden,2.9);
    // Mature trees and seating stay on the slight bend of the northern path.
    for(const [x,z] of [[101,-81],[137,-78]])
      g.add(groundPlane(8.2,2.8,M.plaza,x,z-2.5,.05));
    // 校门广场（1 号门，沪城环路）
    g.add(groundPlane(30, 74, M.plaza, 226, 20, 0.04));
    // South gate forecourts continue in the entrance module up to the street kerbs.

    // 操场与球场（西侧）
    buildStadium(g);
    buildNorthPitch(g);
    buildCourts(g);
    buildTennis(g);
    buildSoutheastCourts(g);

    // 绿地步道
    //西侧体育区园路接入三号门，北侧支路串联新公寓。
    for (const [x1,z1,x2,z2] of [
      [-211,-183,-211,13.4],[-211,4,-207.7,4],
      [-207.7,141.8,-300,141.8],[-300,141.8,-300,187.4],
      [-211,-158,-269,-158],[-269,-158,-269,4],[-211,-95.5,-269,-95.5],
      [-269,-125.5,-252.2,-125.5],[-211,-125.5,-215.8,-125.5],
      [-211,northPitch.z,-216.5,northPitch.z],[-269,northPitch.z,-253.8,northPitch.z],
      ...basketball.rows.flatMap(cz=>[[-211,cz,-218.6,cz],[-269,cz,-259.4,cz]]),
      [-211,13.4,-257,13.4],[-269,4,-320,4],[-320,4,-320,-55],[-320,-55,-269,-55],
      [-269,-28,-286.7,-28],[-269,-61,-313.5,-61],
      [-313.5,-61,-313.5,-87.6],[-313.5,-87.6,-269,-87.6],
      [-300,4,-300,35],[-300,35,-291,35],[-291,35,-291,141.8],
      [-291,141.8,-289,141.8],[-207.7,141.8,-207.7,185.65],
      [-291,78,-267,78],[-276.05,39,-276.05,117],[-207.7,78,-213,78],
      // Move behind the south portals before reaching the masonry piers.
      [-300,187.4,-221,187.4],[-221,187.4,-217,185.65],[-217,185.65,-205,185.65],
      [-195,185.65,-183,185.65],[-183,185.65,-179,187.4],[-179,187.4,-52.6,187.4],
      [-25.2,187.4,145,187.4],[145,187.4,149,185.65],[149,185.65,161,185.65],
      [171,185.65,174,185.65],
      [-118,-182,-118,-87.3],[-118,-174.8,50,-174.8],[124,-174.8,158.6,-174.8],
      [-17,-186,-17,-174.8],[30,-186,30,-174.8],
      [-192.3,-80,-140.5,-80]
    ]) pavedWalk(g,x1,z1,x2,z2,3,'path');
    // The cross path between the two enclosures and the one at the head
    // of the track land at actual fence openings.
    pavedWalk(g,-269,-36.1,-211,-36.1,2.05,'sport');
    for(const [ax,from,to] of [[-224.7,-95.5,-91.2],[-224.7,-38.2,-36.1],
      [-236.6,-36.1,-33.5],[-236.6,8.4,13.4],[-257,8.4,13.4],[-237,13.4,20.25],
      [-234,-158,-153.5],[-230.8,-104.1,-95.5]])
      pavedWalk(g,ax,from,ax,to,1.60,'sport');
    // Traffic remains on asphalt where the south boundary walk crosses the two drives.
    for(const x of [-200,166]){
      publishWalk(x-5,185.65,x+5,185.65,2.45,'crossing');
      for(let offset=-4.3;offset<=4.4;offset+=1.44)
        g.add(groundPlane(.64,2.45,M.line,x+offset,185.65,.111));
    }
    // A broad cross-campus walk serves both the laboratory and student affairs
    // entrances. Link it to the level bridge approach and the avenue sidewalks.
    for(const x of [-140.5,-78,-30])pavedWalk(g,x,-87.3,x,-43,3.8,'passage',.061);
    pavedWalk(g,-140.5,-43,-30,-43,5.6,'promenade',.064);
    pavedWalk(g,-30,-43,-21,-40,5.2,'promenade',.064);
    pavedWalk(g,-21,-40,2.7,-40,5.2,'promenade',.064);
    pavedWalk(g,-140.5,-43,-140.5,10.85,4.2,'passage',.060);
    pavedWalk(g,-105,-43,-105,10.85,3.4,'passage',.060);
    pavedWalk(g,-48,-43,-48,-28,3.4,'passage',.060);
    for(const x of [-137.25,-78.75])pavedWalk(g,x,29.15,x,92.3,4.0,'passage',.060);
    // The two small paved seating bays sit off the main walking surface.
    for(const x of [-121.5,-64])g.add(groundPlane(8.8,3.3,M.plaza,x,-47.3,.060));
    // Mid-block passages join the paved sidewalks on both sides of each group of buildings.
    const passages=[
      [-139.5,107.7,-139.5,148.3],[-90,107.7,-90,148.3],[72.5,107.7,72.5,148.3],
      [-107,163.7,-107,187.4],[20.75,163.7,20.75,187.4],[40.5,163.7,40.5,187.4],[77.5,163.7,77.5,187.4],
      [64.4,29.15,64.4,92.3],[128.5,29.15,128.5,92.3],
      [124,-174.8,124,-102.7],[99,-127.2,99,-102.7],
      [6.5,-174.8,6.5,-205.8],[-40,-205.8,52,-205.8],
      [-40,-205.8,-40,-174.8],[52,-205.8,52,-174.8],[50,-174.8,52,-174.8],
      [-274.75,141.8,-274.75,187.4]
    ];
    for(const [x1,z1,x2,z2] of passages)pavedWalk(g,x1,z1,x2,z2,2.45,'passage',.059);
    buildNorthParking(g);
    W.mapShapes.push({ t: 'line', x1: CAN.x0, z1: CAN.z0, x2: CAN.x1, z2: CAN.z1, c: '#3f7fa8', w: 9 });

    scene.add(g);
  }

/* 河道：自东北向西南斜穿校区（对照官方平面图）
     z=-105 → x=116 ，z=+120 → x=10 ，宽 20 m */
  const CAN = { z0: -210, z1: 190, x0: 76, x1: -40, w: 20 };
  const libraryBasin={north:-17.5,south:-.5,west:-41.5,east:62.5};
  const CAN_A = Math.atan2(CAN.x1 - CAN.x0, CAN.z1 - CAN.z0);
  const CAN_C = Math.cos(CAN_A), CAN_S = Math.sin(CAN_A);
  const CAN_LEN = Math.hypot(CAN.x1 - CAN.x0, CAN.z1 - CAN.z0);
  const canalX = (z) => CAN.x0 + (CAN.x1 - CAN.x0) * ((z - CAN.z0) / (CAN.z1 - CAN.z0));

  W.bridges = BRIDGES.map(({ z, name }) => ({
    x: canalX(z), z, name, halfDeck: 15, halfSpan: 23,
    halfWidth: z === 20 ? 8.1 : 4.65, deckY: z===20?1.56:z===-40?1.20:1.03, approachY: 0.05
  }));

  // A shallow crown flattens into the two approaches. Walking, wheels and the visible deck
  // interpolate between the same sections, including the transition onto the shore.
  function bridgeSurface(b,x) {
    const t=U.sat(Math.abs(x)/b.halfSpan)*12,i=Math.floor(t),f=t-i;
    const rise=n=>0.5+0.5*Math.cos(Math.PI*Math.min(12,n)/12);
    return b.approachY+(b.deckY-b.approachY)*U.lerp(rise(i),rise(i+1),f);
  }
  W.bridgeHeightAt = function (x, z) {
    for (const b of W.bridges) {
      const distance = Math.abs(x - b.x);
      if (distance > b.halfSpan || Math.abs(z - b.z) > b.halfWidth) continue;
      return bridgeSurface(b,distance);
    }
    return null;
  };

  // Two orthographic elevations use the model's real buildings and tree instances.
  // Capture each bank once; moving the viewer only changes the lookup on the river.
  function captureRiverBanks(renderer) {
    const u=W.riverUniforms,midX=(CAN.x0+CAN.x1)/2,midZ=(CAN.z0+CAN.z1)/2;
    const span=CAN_LEN+54, previous=renderer.getRenderTarget();
    const clear=renderer.getClearColor(new THREE.Color()), alpha=renderer.getClearAlpha();
    const oldShadows=renderer.shadowMap.enabled;
    renderer.shadowMap.enabled=false;
    try {
      for(const s of [-1,1]) {
        const view=new THREE.Scene();
        const night=W.sky.night;
        view.add(new THREE.HemisphereLight(0xd8e3ee,0x91987f,1.65-1.42*night));
        const sun=new THREE.DirectionalLight(night>.7?0xb8c9db:0xfff0d3,1.55-1.22*night);
        sun.position.set(-s*21,45,18);view.add(sun);
        for(const b of Object.values(W.bld)) {
          const distance=s*((b.x-midX)*CAN_C-(b.z-midZ)*CAN_S);
          if(distance>4 && distance<142) view.add(b.group.clone());
        }
        for(const t of W.trees) view.add(t.inst.clone());
        const cam=new THREE.OrthographicCamera(-span/2,span/2,36,-36,6,151);
        cam.position.set(midX,36,midZ);cam.lookAt(midX+s*CAN_C,36,midZ-s*CAN_S);
        const targetIndex=s<0?0:1;
        const target=W.riverCaptures[targetIndex] ||= new THREE.WebGLRenderTarget(AG.compactGPU?640:1024,AG.compactGPU?96:144,
          {minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true});
        renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(view,cam);
        u[s<0?'westBank':'eastBank'].value=target.texture;
        view.traverse(node=>{if(node.isInstancedMesh)node.dispose();});
      }
    } finally {
      renderer.setRenderTarget(previous);renderer.setClearColor(clear,alpha);renderer.shadowMap.enabled=oldShadows;
    }
  }

  function buildCanal(parent) {
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x528987, roughness: 0.25, metalness: 0.055, envMapIntensity: 0.8
    });
    const ripples = U.tex(128, 128, (ctx, w, h) => {
      const data = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = 2 * Math.PI * x / w, v = 2 * Math.PI * y / h;
        const ripple = Math.sin(2*u + 4*v + 0.6*Math.sin(u-v)) + 0.42*Math.sin(5*u - 3*v);
        const i = (x + y*w) * 4;
        data.data[i] = data.data[i+1] = data.data[i+2] = 128 + ripple * 72;
        data.data[i+3] = 255;
      }
      ctx.putImageData(data, 0, 0);
    }, { linear: true, repeat: [2, 34] });
    waterMat.bumpMap = ripples;
    waterMat.bumpScale = 0.014;
    waterMat.userData.noSnow=true;
    W.riverCaptures=[];
    W.riverUniforms={westBank:{value:null},eastBank:{value:null},riverTime:{value:0},
      bankStrength:{value:0},riverDusk:{value:0},bridgeLightLevel:{value:0},
      riverRain:AG.Surfaces.rainfall,riverWind:{value:0},
      poolElevation:{value:null},poolFacade:{value:new THREE.Vector4()},poolReflection:{value:0},riverAxis:{value:new THREE.Vector2(CAN_S,CAN_C)},
      riverMid:{value:new THREE.Vector2((CAN.x0+CAN.x1)/2,(CAN.z0+CAN.z1)/2)},
      riverSpan:{value:CAN_LEN+54},bridgeGlow:{value:W.bridges.map(b=>new THREE.Vector4(b.x,b.z,b.halfWidth,b.deckY))}};
    waterMat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,W.riverUniforms);
      shader.vertexShader='varying vec3 riverWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',
        'riverWorld=(modelMatrix*vec4(transformed,1.0)).xyz;\n#include <project_vertex>');
      shader.fragmentShader='varying vec3 riverWorld; uniform sampler2D westBank,eastBank,poolElevation; uniform vec4 poolFacade; uniform float poolReflection,riverTime,bankStrength,riverDusk,riverSpan,bridgeLightLevel,riverRain,riverWind; uniform vec2 riverAxis,riverMid; uniform vec4 bridgeGlow[5];\n'+
        shader.fragmentShader.replace('#include <normal_fragment_maps>',[
          '#include <normal_fragment_maps>',
          'vec2 across=vec2(riverAxis.y,-riverAxis.x), base=riverWorld.xz-riverMid;',
          'float along=dot(base,riverAxis), lateral=dot(base,across);',
          // Join the canal and library inlet into a single depth field. Water in the
          // inlet and in the lee of the bank has shorter, less directional waves.
          'float inlet=min(min(riverWorld.x+41.5,62.5-riverWorld.x),8.5-abs(riverWorld.z+9.));',
          'float bankDist=max(10.-abs(lateral),inlet);',
          'float mainChannel=1.-smoothstep(7.,15.,abs(lateral));',
          'float stream=along-riverTime*.76;',
          'float bend=.70*sin(.48*lateral+.13*stream)+.39*sin(.86*lateral-.19*stream);',
          'float phaseA=2.06*stream+.52*lateral+1.53*bend+.79*sin(.42*stream-.66*lateral);',
          'float phaseB=3.92*stream-1.14*lateral+.71*bend+1.1*sin(.31*along+.84*lateral);',
          'float chop=sin(phaseA),crossWave=sin(phaseB);',
          'float fineFade=1.-smoothstep(54.,166.,length(cameraPosition-riverWorld));',
          'float windPhase=3.1*lateral+.67*along-riverTime*(.81+riverWind*.65);',
          'float fetch=(.39+.61*mainChannel)*(.55+.45*smoothstep(.2,3.8,bankDist));',
          'float ripplet=sin(7.8*along+3.7*lateral-4.5*riverTime+2.7*bend)*sin(windPhase*.33);',
          'float longSlope=(.049*cos(phaseA)+(.035*cos(phaseB)+.023*ripplet)*fineFade)*fetch;',
          'float sideSlope=(.016*cos(phaseA)-.017*cos(phaseB)+(.022+.045*riverWind)*cos(windPhase)+.014*ripplet)*fineFade;',
          'vec2 slope=riverAxis*longSlope+across*sideSlope;',
          'normal=normalize(normal-mat3(viewMatrix)*vec3(slope.x,0.,slope.y));'
        ].join('\n')).replace('#include <opaque_fragment>',[
          'vec3 ray=normalize(riverWorld-cameraPosition); ray.y=abs(ray.y);',
          'float crossRay=dot(ray.xz,across),bankSide=sign(crossRay);',
          'float dist=(47.0*bankSide-dot(base,across))/(bankSide*max(abs(crossRay),0.001)+0.00001);',
          'float capillary=sin(windPhase)*sin(lateral*.71+riverTime*.42);',
          'float wave=fetch*(chop+(.34*crossWave+riverWind*.78*capillary)*fineFade);',
          'float impact=0.;',
          'if(riverRain>.01 && fineFade>.02){',
          ' vec2 cell=riverWorld.xz*1.36;vec2 id=floor(cell);',
          ' vec3 h=fract(vec3(id.xyx)*vec3(.1031,.1030,.0973));h+=dot(h,h.yxz+33.33);',
          ' vec2 jitter=fract((h.xx+h.yz)*h.zy);vec2 centre=.32+(jitter*.36);',
          ' float phase=fract(riverTime*(1.24+jitter.y)+jitter.x*7.);',
          ' float radial=length(fract(cell)-centre);',
          ' float band=abs(radial-(.025+.31*phase));',
          ' impact=(1.-smoothstep(.009,.034,band))*(1.-phase)*step(jitter.y,riverRain)*fineFade;',
          ' wave+=impact*.66;} ',
          'vec2 buv=vec2(.5+bankSide*dot(base+dist*ray.xz,riverAxis)/riverSpan,(riverWorld.y+ray.y*dist)/72.0);',
          'buv+=vec2(.033*sideSlope,.079*longSlope+.0054*wave)*(1.+.52*riverWind);',
          'if(dist>0.0 && buv.x>0.0 && buv.x<1.0 && buv.y>0.0 && buv.y<1.0){',
          ' vec2 blur=vec2(.00083,.0019)*(1.+riverWind+riverRain);',
          ' vec4 reflected=crossRay>0.0?(texture2D(eastBank,buv-blur)+texture2D(eastBank,buv+blur))*.5:(texture2D(westBank,buv-blur)+texture2D(westBank,buv+blur))*.5;',
          ' float amount=reflected.a*bankStrength*pow(1.0-ray.y,1.2)*smoothstep(.07,.24,abs(crossRay));',
          ' outgoingLight=mix(outgoingLight,reflected.rgb*mix(vec3(.66,.79,.75),vec3(.48,.57,.60),riverDusk),amount*(1.-.31*riverRain));',
          '}',
          'if(abs(riverWorld.z+9.)<8.51 && ray.x<-.001 && poolReflection>0.){',
          ' float dist=(poolFacade.x-riverWorld.x)/ray.x;',
          ' vec3 hit=riverWorld+ray*dist;',
          ' vec2 luv=vec2(.5+(poolFacade.y-hit.z)/poolFacade.z,hit.y/poolFacade.w);',
          ' luv+=vec2(.0014*wave,.0022*crossWave);',
          ' if(dist>0. && all(greaterThan(luv,vec2(0.))) && all(lessThan(luv,vec2(1.)))){',
          ' vec4 mirror=texture2D(poolElevation,luv);outgoingLight=mix(outgoingLight,mirror.rgb*vec3(.65,.80,.85),mirror.a*poolReflection*pow(1.-ray.y,1.2));}}',
          'float shoal=(1.-smoothstep(.28,2.25,bankDist+.14*bend))*ray.y*(1.-riverDusk);',
          'float bedMottle=.5+.5*sin(1.13*along+.63*lateral+1.6*sin(.77*along-.93*lateral));',
          'outgoingLight=mix(outgoingLight,vec3(.091,.108,.060)*(.82+.36*bedMottle),shoal*.56);',
          'outgoingLight*=1.-.17*(1.-smoothstep(.03,.29,bankDist));',
          // Moving ridges borrow the colour of the sky. Break them into short patches
          // across the current instead of bright parallel stripes spanning the canal.
          'float rippleMask=.56+.44*sin(.93*lateral+.22*stream+1.45*sin(.37*lateral-.13*stream));',
          'float ridge=pow(max(0.0,.76*chop+.24*crossWave),5.0)*rippleMask;',
          'outgoingLight*=1.0+.040*chop*rippleMask*fineFade;',
          'outgoingLight+=mix(vec3(.087,.125,.132),vec3(.016,.028,.037),riverDusk)*ridge*(.32+.68*fineFade)*fetch;',
          'outgoingLight+=impact*mix(vec3(.14,.18,.20),vec3(.040,.056,.069),riverDusk);',
          'if(bridgeLightLevel>.02 && abs(ray.z)>.07){for(int j=0;j<5;j++){',
          ' vec4 b=bridgeGlow[j];float d=(b.y-sign(ray.z)*b.z-riverWorld.z)/ray.z;',
          ' float xx=riverWorld.x+ray.x*d-b.x;float h=(b.w-.05)*(.5+.5*cos(3.14159*min(abs(xx)/23.0,1.0)))+.05-.16;',
          ' if(d>0.0 && abs(xx)<15.7){float hit=riverWorld.y+d*ray.y-h;float glow=exp(-abs(hit+.08*wave)*5.0);',
          ' outgoingLight+=vec3(.83,.39,.095)*glow*(.48+.22*wave)*bridgeLightLevel*bankStrength;',
          ' if(j==2){float band=.365+.38*(1.-cos((xx/31.4+.5)*43.9823));',
          ' outgoingLight+=vec3(.80,.56,.24)*exp(-abs(hit-band+wave*.12)*7.)*.62*bridgeLightLevel*bankStrength;}}}}',
          '#include <opaque_fragment>'
        ].join('\n'));
    };
    // The library reflection and the main current now share the same continuous surface.
    W.water=W.pool=waterMat;
    const u=W.riverUniforms;
    W.poolReflection={poolElevation:u.poolElevation,poolTime:u.riverTime,poolFacade:u.poolFacade,poolReflection:u.poolReflection};

    const g = new THREE.Group();
    const midX = (CAN.x0 + CAN.x1) / 2, midZ = (CAN.z0 + CAN.z1) / 2;
    const pxn = CAN_C, pzn = -CAN_S;   // 河道法线方向

    // 水面
    const wg = new THREE.PlaneGeometry(CAN.w, CAN_LEN);
    wg.rotateX(-Math.PI / 2);
    wg.rotateY(CAN_A);
    const water = new THREE.Mesh(wg, waterMat);
    water.position.set(midX, 0.07, midZ);
    water.receiveShadow = true;
    g.add(water);

    // A few dispersed leaves give bridge-level observers a reference for current speed.
    const leaves = new THREE.BufferGeometry();
    const pts=[], colors=[], drifts=[], rng=U.rng(4718);
    for(let i=0;i<86;i++){
      const lane=(rng()-.5)*(CAN.w-1.8), start=rng()*CAN_LEN, angle=rng()*6.283;
      const size=.075+.065*rng(), pigment=new THREE.Color().setHSL(.081+.12*rng(),.31,.32+.18*rng());
      const shape=[[-1,0],[-.23,.46],[1,0],[-1,0],[1,0],[-.2,-.47]];
      for(const [lx,lz] of shape){
        pts.push(size*(lx*Math.cos(angle)-lz*Math.sin(angle)),0,size*(lx*Math.sin(angle)+lz*Math.cos(angle)));
        colors.push(pigment.r,pigment.g,pigment.b);
        drifts.push(lane,start);
      }
    }
    leaves.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    leaves.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    leaves.setAttribute('drift',new THREE.Float32BufferAttribute(drifts,2));
    leaves.computeVertexNormals();
    const leafMaterial=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
    leafMaterial.onBeforeCompile=shader=>{
      shader.uniforms.riverTime=W.riverUniforms.riverTime;
      shader.uniforms.riverLength={value:CAN_LEN};
      shader.vertexShader='attribute vec2 drift; uniform float riverTime, riverLength;\n'+
        shader.vertexShader.replace('#include <begin_vertex>',[
          '#include <begin_vertex>',
          'float speed=mix(.36,1.15,1.0-smoothstep(4.,10.,abs(drift.x)));',
          'float travel=mod(drift.y+riverTime*speed,riverLength);',
          'float spin=.46*sin(travel*.21+drift.y)+.12*sin(travel*.75+drift.x);',
          'transformed.xz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*transformed.xz;',
          'transformed.y+=.009*sin(travel*1.64+drift.x);',
          'transformed.x+=drift.x+.19*sin(.27*travel+drift.x); transformed.z+=travel-.5*riverLength;'
        ].join('\n'));
    };
    const driftMesh=new THREE.Mesh(leaves,leafMaterial);
    driftMesh.name='水面漂叶';driftMesh.position.set(midX,.095,midZ);
    driftMesh.rotation.y=CAN_A;driftMesh.frustumCulled=false;g.add(driftMesh);

    // 河床（略暗，增加水深感）
    const bedGeo = new THREE.PlaneGeometry(CAN.w + 2.4, CAN_LEN);
    bedGeo.rotateX(-Math.PI / 2);
    bedGeo.rotateY(CAN_A);
    const bed = new THREE.Mesh(bedGeo, new THREE.MeshStandardMaterial({ color: 0x16262e, roughness: 1 }));
    bed.position.set(midX, 0.02, midZ);
    g.add(bed);

    // 驳岸栏杆分段，给每座桥的接坡留出净宽。
    const bankMat = new THREE.MeshStandardMaterial({color:0xb5afa0,roughness:.92});
    bankMat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 copingPos;\n'+shader.vertexShader.replace('#include <project_vertex>',
        'copingPos=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
      shader.uniforms.waterCourse=W.riverUniforms.riverAxis;
      shader.fragmentShader='varying vec3 copingPos; uniform vec2 waterCourse;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float chainage=dot(copingPos.xz,waterCourse);
        float tide=.127+.010*sin(chainage*1.6)+.006*cos(chainage*3.1);
        float wet=1.-smoothstep(tide-.012,tide+.018,copingPos.y);
        float joint=abs(fract(chainage/2.18+.11)-.5)*2.18;
        float mortar=(1.-smoothstep(.008,.021,joint))*(1.-smoothstep(21.,75.,length(copingPos-cameraPosition)));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.56,.44),wet)*(1.-.26*mortar);
      `);
    };
    const railMat = new THREE.MeshStandardMaterial({color:0x3f4c4a,metalness:.36,roughness:.58});
    const stonePaving=U.tex(256,256,(ctx,w,h)=>{
      const rnd=U.rng(454);
      ctx.fillStyle='#a8a99e';ctx.fillRect(0,0,w,h);
      for(let row=0;row<6;row++) for(let col=-1;col<4;col++) {
        const tone=Math.round(181+rnd()*15);
        ctx.fillStyle='rgb('+tone+','+(tone-1)+','+(tone-8)+')';
        ctx.fillRect(col*85.33+(row%2)*42.67+1,row*42.67+1,83.7,41.2);
      }
      for(let j=0;j<7800;j++){
        ctx.fillStyle=rnd()>.38?'rgba(87,88,80,.13)':'rgba(248,246,237,.25)';
        ctx.fillRect(rnd()*w,rnd()*h,1.1,1.1);
      }
    });
    stonePaving.wrapS=stonePaving.wrapT=THREE.RepeatWrapping;
    const deckMat=new THREE.MeshStandardMaterial({color:0xf1efe8,map:stonePaving,roughness:.93});
    deckMat.userData.tileMeters=3.7;
    const capLight=W.addNightMaterial(new THREE.MeshStandardMaterial({
      color:0xd8c8a1,emissive:0xffc887,roughness:.52}),2.1);
    W.bankLighting={deckMat, fixtures:[]};
    // One mesh holds the shallow hanging chains along the central promenade.
    const chainPos=[],chainIdx=[];
    function chain(x0,z0,x1,z1) {
      const first=chainPos.length/3;
      for(let i=0;i<=4;i++){
        const t=i/4,x=U.lerp(x0,x1,t),z=U.lerp(z0,z1,t),y=.83-.18*Math.sin(t*Math.PI);
        for(let j=0;j<4;j++){
          const a=j*Math.PI/2;chainPos.push(x+CAN_C*Math.cos(a)*.022,y+Math.sin(a)*.022,z-CAN_S*Math.cos(a)*.022);
          if(i){const k=first+4*i+j,next=first+4*i+(j+1)%4;chainIdx.push(k-4,next-4,k,next-4,next,k);}
        }
      }
    }
    const spans = [];
    let fromZ = CAN.z0 + 3;
    for (const bridge of W.bridges) {
      const gap = bridge.halfWidth + 0.8;
      spans.push([fromZ, bridge.z - gap]);
      fromZ = bridge.z + gap;
    }
    spans.push([fromZ, CAN.z1 - 3]);
    const opening=spans.findIndex(([a,b])=>a<libraryBasin.north && b>libraryBasin.south);
    const [a,b]=spans[opening];
    spans.splice(opening,1,[a,libraryBasin.north],[libraryBasin.south,b]);
    for (const side of [-1, 1]) {
      for (const [start, end] of spans) {
        const z = (start + end) / 2, length = (end - start) / CAN_C;
        const bankX = canalX(z) + side * (CAN.w / 2 + 0.38) / CAN_C;
        U.box(0.85, 0.34, length, bankMat, bankX, 0.14, z, g).rotation.y = CAN_A;
        const central=start>=-90 && end<=96;
        if(!central) for (const y of [0.65, 1.02]) U.box(0.07, 0.07, length, railMat, bankX, y, z, g).rotation.y = CAN_A;
        const count = Math.ceil(length /(central?3.10:4.3));
        for (let i = 0; i <= count; i++) {
          const postZ = start + (end - start) * i / count;
          const postX=canalX(postZ)+side*(CAN.w/2+.38)/CAN_C;
          if(central){
            U.cyl(.066,.095,.74,railMat,postX,.55,postZ,g,7);
            U.cyl(.105,.14,.15,railMat,postX,.235,postZ,g,7);
            U.cyl(.038,.084,.105,railMat,postX,.96,postZ,g,7);
            if(i){const prev=postZ-(end-start)/count;chain(canalX(prev)+side*(CAN.w/2+.38)/CAN_C,prev,postX,postZ);}
          }else U.box(.10,.91,.10,railMat,postX,.58,postZ,g);
          // Shielded lights on existing posts face the path and leave the river side dark.
          if(i%4===2 && i<count-1) {
            const cap=U.box(.29,.15,.32,railMat,postX,1.08,postZ,g);
            cap.rotation.y=CAN_A;
            const slit=U.box(.027,.058,.27,capLight,postX+side*CAN_C*.151,1.077,postZ-side*CAN_S*.151,g);
            slit.rotation.y=CAN_A;
            W.bankLighting.fixtures.push([postX+side*1.1,postZ,-CAN_A]);
          }
        }
        const offset=side*(CAN.w/2+0.38+1.95)/CAN_C;
        const walkStart=start===libraryBasin.south?3:start;
        const walkEnd=end===libraryBasin.north?-21:end;
        const corners=side===1 && start<45 && end>64 ?
          [[start,0],[45,0],[50,-1.07],[59,-1.07],[64,0],[end,0]] : [[walkStart,0],[walkEnd,0]];
        for(let i=1;i<corners.length;i++) {
          const [z1,d1]=corners[i-1],[z2,d2]=corners[i];
          const x1=canalX(z1)+offset+d1,x2=canalX(z2)+offset+d2;
          const width=d1||d2?1.75:2.9;
          const walk=groundPlane(width,Math.hypot(x2-x1,z2-z1),deckMat,(x1+x2)/2,(z1+z2)/2,0.096);
          walk.rotation.y=Math.atan2(x2-x1,z2-z1);g.add(walk);
          publishWalk(x1,z1,x2,z2,width,'waterfront');
        }
      }
    }
    if(chainPos.length) {
      const geom=new THREE.BufferGeometry();
      geom.setAttribute('position',new THREE.Float32BufferAttribute(chainPos,3));geom.setIndex(chainIdx);geom.computeVertexNormals();
      g.add(new THREE.Mesh(geom,railMat));
    }
    // 亲水平台
    for (const z of [-56, 44, 92]) {
      const cx = canalX(z) - pxn * (CAN.w / 2 + 5.5);
      const cz = z - pzn * (CAN.w / 2 + 5.5);
      const plate = U.box(9, 0.3, 6, deckMat, cx, 0.16, cz, g);
      plate.rotation.y = CAN_A;
      for (const s2 of [-1, 1]) {
        const post = U.cyl(0.1, 0.1, 1.0, M.stone, cx + pxn * s2 * 3, 0.5, cz + pzn * s2 * 3, g, 6);
        post.rotation.y = CAN_A;
      }
    }

    // The environmental college's campus photograph shows a low illuminated arch.
    const soffit=new THREE.MeshStandardMaterial({color:0xb9b7ab,roughness:.88});
    const steel=new THREE.MeshStandardMaterial({color:0x474d4a,metalness:.43,roughness:.54});
    const rail=new THREE.MeshStandardMaterial({color:0x9e9a86,metalness:.56,roughness:.36});
    const lightStrip=W.bridgeLightMat=new THREE.MeshStandardMaterial({color:0xc5b59a,
      emissive:0xffb560,emissiveIntensity:0.04,roughness:.58});
    for (const b of W.bridges) {
      const bridge=new THREE.Group();bridge.position.set(b.x,0,b.z);b.group=bridge;
      const width=b.halfWidth;
      // Each strip is one indexed extrusion with separate normals at the fascias.
      function band(from,to,z0,z1,base,cap,material) {
        const pos=[],uv=[],idx=[],step=b.halfSpan/12;
        const xs=[from];
        for(let i=-11;i<=11;i++)if(i*step>from+.001 && i*step<to-.001)xs.push(i*step);
        xs.push(to);
        const sides=[[z0,cap,z1,cap],[z1,cap,z1,base],[z1,base,z0,base],[z0,base,z0,cap]];
        const tile=material.userData.tileMeters||4;
        for(const [za,ya,zb,yb] of sides) {
          const first=pos.length/3;
          for(let i=0;i<xs.length;i++) {
            const x=xs[i],top=bridgeSurface(b,x);
            pos.push(x,top+ya,za,x,top+yb,zb);
            uv.push((b.x+x)/tile,(b.z+za+ya)/tile,(b.x+x)/tile,(b.z+zb+yb)/tile);
            if(i){const k=first+2*i;idx.push(k-2,k-1,k,k-1,k+1,k);}
          }
        }
        const geo=new THREE.BufferGeometry();
        geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
        geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
        geo.setIndex(idx);geo.computeVertexNormals();
        const mesh=new THREE.Mesh(geo,material);mesh.receiveShadow=true;mesh.castShadow=material===soffit;
        bridge.add(mesh);
      }
      band(-b.halfSpan,b.halfSpan,-width-.18,width+.18,-.46,-.055,soffit);
      const roadHalf=b.z===-40?0:width-(b.z===20?2.30:1.38);
      if(roadHalf) band(-b.halfSpan,b.halfSpan,-roadHalf,roadHalf,-.057,0,M.road);
      for(const s of [-1,1]) {
        const bounds=(a,bb)=>[Math.min(s*a,s*bb),Math.max(s*a,s*bb)];
        band(-b.halfSpan,b.halfSpan,...bounds(roadHalf,width+.08),-.058,0,M.path);
        if(roadHalf) band(-b.halfSpan,b.halfSpan,...bounds(roadHalf,roadHalf+.10),0,.015,M.stone);
        const length=b.halfDeck+.7;
        registerProp(b.x,b.z+s*(width-.075),length,.065,b.deckY+1.11);
        band(-length,length,...bounds(width-.17,width+.06),-.03,.12,bankMat);
        band(-length,length,...bounds(width-.12,width-.025),1.025,1.105,rail);
        for(const h of [.42,.72]) band(-length,length,...bounds(width-.105,width-.055),h,h+.042,steel);
        band(-length,length,...bounds(width+.184,width+.21),-.20,-.105,lightStrip);
        if (b.z===20) {
          // The photographed railing carries a continuous warm wave in front
          // of slim steel balusters. Follow the arched walking surface at every joint.
          const lens=W.bridgeWaveLens ||= W.addNightMaterial(new THREE.MeshStandardMaterial({
            color:0xd5c9a9,emissive:0xffdc96,roughness:.42}),2.7,.015);
          const waves=7, subdivisions=waves*12;
          let lastX=-length,lastY=bridgeSurface(b,-length)+.205;
          for(let j=1;j<=subdivisions;j++){
            const t=j/subdivisions,x=(2*t-1)*length;
            const y=bridgeSurface(b,x)+.205+.76*(1-Math.cos(t*waves*2*Math.PI))/2;
            const strip=U.box(Math.hypot(x-lastX,y-lastY)+.006,.048,.064,lens,
              (x+lastX)/2,(y+lastY)/2,s*(width-.008),bridge);
            strip.rotation.z=Math.atan2(y-lastY,x-lastX);
            if(j%2===1)U.box(.034,.895,.045,steel,x,bridgeSurface(b,x)+.573,s*(width-.095),bridge);
            lastX=x;lastY=y;
          }
        }
        for(let j=-7;j<=7;j++){
          const x=j*length/7,z=s*(width-.075),y=bridgeSurface(b,x);
          U.box(.082,.96,.08,steel,x,y+.57,z,bridge);
          if(j%2===0) U.box(.18,.08,.18,bankMat,x,y+.14,z,bridge);
        }
        for(const x of [-length,length]) {
          const y=bridgeSurface(b,x);
          U.box(.48,1.13,.38,bankMat,x,y+.565,s*width,bridge);
          U.box(.54,.10,.43,soffit,x,y+1.15,s*width,bridge);
        }
      }
      parent.add(bridge);
      W.mapShapes.push({t:'rect',x:b.x,z:b.z,w:2*b.halfDeck,d:2*width+.35,c:'#c3bfb1',name:b.name});
    }

    // Bridge and bank reflections now follow the camera ray on the water surface.
    parent.add(g);
    W.canal = { x0: CAN.x0, z0: CAN.z0, x1: CAN.x1, z1: CAN.z1, w: CAN.w, at: CAN_A, x: canalX };
  }

  /* 田径场（西侧，环路外） */
  function pitchMarkings(ctx, x, y, w, h) {
    ctx.fillStyle = '#689954';
    ctx.fillRect(x, y, w, h);
    for (let i = 0; i < 10; i += 2) {
      ctx.fillStyle = '#76a35e';
      ctx.fillRect(x, y + h * i / 10, w, h / 10);
    }
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#f4f4df';
    ctx.strokeRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h / 2);
    ctx.lineTo(x + w, y + h / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, w * 0.128, 0, Math.PI * 2);
    ctx.stroke();
    for (const end of [0, 1]) {
      for (const [width, depth] of [[0.55, 0.145], [0.27, 0.053]]) {
        ctx.strokeRect(x + w * (1 - width) / 2, y + (end ? h * (1 - depth) : 0), w * width, h * depth);
      }
    }
  }

  const goalCord=new THREE.LineBasicMaterial({color:0xe4e8df,transparent:true,opacity:.53});
  function footballGoals(parent,cx,cz,halfLength) {
    const cords=[];
    for(const end of [-1,1]) {
      const front=cz+end*halfLength,back=front+end*1.18;
      const high=2.36,lowBack=1.72;
      for(const side of [-1,1]) {
        const x=cx+side*3.2;
        U.cyl(.082,.082,high,M.white,x,high/2,front,parent,8);
        U.cyl(.04,.04,lowBack,M.white,x,lowBack/2,back,parent,6);
        U.box(.065,.065,1.18,M.white,x,.12,(front+back)/2,parent);
        for(let j=0;j<=8;j++){
          const f=j/8;
          cords.push(x,.12+(high-.12)*f,front,x,.12+(lowBack-.12)*f,back);
        }
        W.colliders.push({x,z:(front+back)/2,hw:.075,hd:.6,h:high});
      }
      U.box(6.56,.15,.15,M.white,cx,high,front,parent);
      U.box(6.48,.075,.075,M.white,cx,lowBack,back,parent);
      for(let j=0;j<=24;j++){
        const x=cx-3.2+6.4*j/24;
        cords.push(x,.12,back,x,lowBack,back,x,lowBack,back,x,high,front);
      }
      for(let j=0;j<=7;j++){
        const y=.12+(lowBack-.12)*j/7;
        cords.push(cx-3.2,y,back,cx+3.2,y,back);
      }
      W.colliders.push({x:cx,z:back,hw:3.2,hd:.04,h:lowBack});
    }
    const mesh=new THREE.BufferGeometry();
    mesh.setAttribute('position',new THREE.Float32BufferAttribute(cords,3));
    parent.add(new THREE.LineSegments(mesh,goalCord));
  }

  function buildNorthPitch(parent) {
    const map = U.tex(384, 640, (ctx, w, h) => {
      ctx.fillStyle = '#64884e';
      ctx.fillRect(0, 0, w, h);
      pitchMarkings(ctx, 14, 18, w - 28, h - 36);
    });
    const surface = new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
    W.outdoorSurfaces.set(surface,'turf');
    const {x,z,w,d}=northPitch;
    parent.add(groundPlane(w,d,surface,x,z,.095));
    footballGoals(parent,x,z,d*(.5-18/640));
    ballFence(parent,'PITCH-FENCE',3.75,x-w/2-.50,z-d/2-.46,x+w/2+.50,z+d/2+.46,{
      north:[[-224.7,2.8]],south:[[-224.7,2.8]],west:[[z,3.2]],east:[[z,3.2]]
    });
    W.mapShapes.push({t:'rect',x,z,w,d,c:'#84a871',name:'足球场'});
  }

  function buildStadium(parent) {
    const cx = -237, cz = 78, rx = 28, rz = 57;
    const track = U.tex(512, 1024, (ctx) => {
      // 两段直道和两个半圆构成跑道，纵轴与校方导览图一致。
      function oval(radius) {
        ctx.beginPath();
        ctx.arc(256, 257, radius, Math.PI, Math.PI * 2);
        ctx.arc(256, 767, radius, 0, Math.PI);
        ctx.closePath();
      }
      oval(250);
      ctx.fillStyle = '#be7058'; ctx.fill();
      ctx.strokeStyle = '#f6e3ce'; ctx.lineWidth = 2;
      for (let i = 0; i <= 8; i++) { oval(250 - i * 7.5); ctx.stroke(); }
      oval(188); ctx.fillStyle = '#729b5a'; ctx.fill();
      pitchMarkings(ctx, 114, 176, 284, 672);
    });
    const trackMat = new THREE.MeshStandardMaterial({ map: track, alphaTest: 0.5, roughness: 0.94 });
    W.outdoorSurfaces.set(trackMat,'rubber');
    parent.add(groundPlane(rx * 2, rz * 2, trackMat, cx, cz, 0.16));
    footballGoals(parent,cx,cz,37.4);

    /* 西侧看台 */
    const SX = cx - rx - 2.5;
    const standLen = 76;
    const standC = new THREE.Group();
    standC.position.set(SX, 0, cz);
    const entryHalf=2.65, aisles=[-21,21];
    const steelBlue=new THREE.MeshStandardMaterial({color:0x416989,roughness:.83});
    const seatBlue=new THREE.MeshStandardMaterial({color:0x6086a1,roughness:.78});
    function standWall(x,z,w,h,d,mat) {
      U.box(w,h,d,mat,x,h/2,z,standC);
      W.colliders.push({code:'D3',x:SX+x,z:cz+z,hw:w/2,hd:d/2,h});
    }
    for (let i = 0; i < 8; i++) {
      const rowDepth = 1.45;
      const x = -i * rowDepth;
      const y = 0.55 + i * 0.62;
      const top=y-.005,outer=(standLen-i*.36)/2;
      const spans=i<5?[[-outer,-entryHalf],[entryHalf,outer]]:[[-outer,outer]];
      for(const [a,b] of spans) {
        U.box(rowDepth+.10,.55,b-a,i%2?M.white:M.stone,x,y-.28,(a+b)/2,standC);
        W.registerTread('D3',SX+x,cz+(a+b)/2,rowDepth+.1,b-a,top,i>=4?'upper':'tread');
      }
      const seat=i%2?seatBlue:steelBlue;
      for(const [a,b] of [[-outer+1,aisles[0]-.72],[aisles[0]+.72,-entryHalf-.17],[entryHalf+.17,aisles[1]-.72],[aisles[1]+.72,outer-1]]) {
        U.box(.65,.17,b-a,seat,x-.19,y+.095,(a+b)/2,standC);
        U.box(.16,.38,b-a,seat,x-.49,y+.24,(a+b)/2,standC);
      }
      for(const lane of aisles) {
        const half=i?top-0.31:top/2,tx=x+rowDepth/2+0.32;
        const depth=Math.min(.26,half);
        U.box(.65,depth,1.30,M.stone,tx,half-depth/2,lane,standC);
        W.registerTread('D3',SX+tx,cz+lane,.65,1.30,half,i>=4?'upper':'tread');
      }
    }
    // Open both ends of the high bay. The cross-passage also reaches the lawn
    // through a break in the low terraces, with the press deck bridging overhead.
    for(const side of [-1,1]) {
      const span=standLen/2-entryHalf;
      standWall(-11.6,side*(entryHalf+span/2),.56,6.6,span,M.stone);
      standWall(-5.7,side*(entryHalf+span/2),.24,2.36,span,M.stone);
    }
    U.box(.56,3.2,entryHalf*2,M.stone,-11.6,5.0,0,standC);
    U.box(6.3,.075,standLen+2,M.path,-8.65,.045,0,standC);
    U.box(15.4,.075,entryHalf*2,M.path,-5.7,.05,0,standC);
    for(const end of [-1,1]) {
      const z=end*(standLen/2-.24);
      standWall(-3.05,z,5.2,2.2,.42,M.stone);
      standWall(-11.10,z,.45,5.2,.42,M.stone);
      U.box(5.65,1.0,.42,M.stone,-8.2,4.45,z,standC);
    }
    for(const z of [-30,-14,14,30]){
      standWall(-10.86,z,.38,4.1,.46,M.stone);
      U.box(3.6,.33,.46,M.stone,-8.92,3.81,z,standC);
    }
    standC.add(U.box(0.9, 0.9, standLen + 1.4, M.white, -11.4, 7.0, 0, standC));
    // 雨篷（悬挑）
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.4, standLen + 1.6), new THREE.MeshStandardMaterial({
      color: 0xd8dde2, roughness: 0.5, metalness: 0.35
    }));
    canopy.position.set(-5.2, 8.4, 0);
    canopy.rotation.z = 0.13;
    canopy.castShadow = true;
    standC.add(canopy);
    for(let lane=-standLen/2+2;lane<standLen/2;lane+=7.2) {
      const rib=U.box(13.4,.09,.13,M.metal,-5.2,8.65,lane,standC);
      rib.rotation.z=canopy.rotation.z;
      if(Math.abs(lane)>entryHalf+.5)U.box(.21,6.1,.20,M.white,-11.91,3.05,lane,standC);
    }
    addSign(standC,'田径场','ATHLETICS',-11.96,4.21,0,4.9,.89,{ry:-Math.PI/2,size:96,glow:.65});
    for (let i = 0; i < 6; i++) {
      U.cyl(.25,.27,8,M.metal,.48,4,-standLen/2+2+i*(standLen-4)/5,standC,8);
    }
    parent.add(standC);
    W.addInteract(standC, '体育场看台', () => AG.UI.showInfo('D3'));

    // 主席台
    const deck = new THREE.Group();
    deck.position.set(SX - 9.2, 0, cz);
    deck.add(U.box(6,.42,16,M.stone,0,4.84,0,deck));
    deck.add(U.box(6.6, 0.35, 17, M.white, 0, 5.2, 0, deck));
    deck.add(U.box(0.3, 1.0, 15, new THREE.MeshStandardMaterial({ color: 0x2f5c86, roughness: 0.7 }), 3.2, 5.9, 0, deck));
    parent.add(deck);
    buildTrackFence(parent,cx,cz,rx,rz);

    // 四座灯塔
    const lampHead = new THREE.MeshStandardMaterial({
      color:0x697274,roughness:.50,metalness:.42
    });
    const floodLens=W.addNightMaterial(new THREE.MeshStandardMaterial({
      color:0xc7cece,emissive:0xd3e7ff,roughness:.30}),2.8);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const g = new THREE.Group();
        g.position.set(cx + sx * (rx + 12), 0, cz + sz * (rz + 10));
        g.add(U.cyl(0.32, 0.5, 20, M.metal, 0, 10, 0, g, 8));
        g.add(U.box(4.6, 2.4, 0.9, lampHead, 0, 21, 0, g));
        for (let i = 0; i < 4; i++) {
          g.add(U.box(.9,.9,.3,floodLens,-1.6+i*1.05,21,-sz*.5,g));
        }
        parent.add(g);
      }
    }

    W.mapShapes.push({ t: 'ellipse', x: cx, z: cz, w: rx * 2, d: rz * 2, c: '#a85a44', name: '田径场' });
    W.mapShapes.push({ t: 'rect', x: SX - 5, z: cz, w: 14, d: standLen, c: '#7f8b96', name: '看台' });
    W.labels.push({ name: '田径场 · 看台', x: cx - 6, y: 3, z: cz, sub: 'TRACK & GRANDSTAND' });
    W.track = { cx,cz,rx,rz,standX:SX-5,standLength:standLen,standGroup:standC };
  }

  let sportsNetMaterial, sportsFrameMaterial;
  // One wire mesh and one instanced frame per enclosure; gates cut both geometry and collision.
  function ballFence(parent,code,height,xMin,zMin,xMax,zMax,layout) {
    if(!sportsNetMaterial) {
      const mesh=U.tex(64,64,(ctx,w,h)=>{
        ctx.clearRect(0,0,w,h);ctx.strokeStyle='#537164';ctx.lineWidth=3.35;
        ctx.beginPath();
        ctx.moveTo(0,0);ctx.lineTo(w,h);ctx.moveTo(w,0);ctx.lineTo(0,h);ctx.stroke();
      },{repeat:[1,1]});
      sportsNetMaterial=new THREE.MeshBasicMaterial({map:mesh,side:THREE.DoubleSide,transparent:true,
        depthWrite:false,alphaTest:.015});
      sportsNetMaterial.forceSinglePass=true;
      sportsFrameMaterial=new THREE.MeshStandardMaterial({color:0x4e6b5d,roughness:.69,metalness:.24});
    }
    const pos=[],uv=[],idx=[],frames=[];
    function panel(x1,z1,x2,z2) {
      const dx=x2-x1,dz=z2-z1,length=Math.hypot(dx,dz);
      const x=(x1+x2)/2,z=(z1+z2)/2,w=Math.max(.09,Math.abs(dx)),d=Math.max(.09,Math.abs(dz));
      const bottom=.13,base=pos.length/3;
      pos.push(x1,bottom,z1,x2,bottom,z2,x2,height,z2,x1,height,z1);
      uv.push(0,0,length/.29,0,length/.29,(height-bottom)/.29,0,(height-bottom)/.29);
      idx.push(base,base+1,base+2,base,base+2,base+3);
      W.colliders.push({code,x,z,hw:w/2,hd:d/2,h:height+.08});
      frames.push([x,height,z,w,.085,d],[x,.18,z,w,.075,d]);
      const posts=Math.ceil(length/4);
      for(let i=0;i<=posts;i++)frames.push([x1+dx*i/posts,(height+.11)/2,z1+dz*i/posts,.11,height+.11,.11]);
    }
    function side(alongX,fixed,from,to,gates=[]) {
      let edge=from;
      function span(end) {
        if(end>edge+.05) {
          if(alongX)panel(edge,fixed,end,fixed);
          else panel(fixed,edge,fixed,end);
        }
      }
      for(const [center,width] of gates) {
        span(center-width/2);edge=center+width/2;
      }
      span(to);
    }
    side(true,zMin,xMin,xMax,layout.north);
    side(true,zMax,xMin,xMax,layout.south);
    if(!layout.openWest)side(false,xMin,zMin,zMax,layout.west);
    side(false,xMax,zMin,zMax,layout.east);
    for(const [x,gates] of layout.columns||[])side(false,x,zMin,zMax,gates);
    for(const [z,gates] of layout.rows||[])side(true,z,xMin,xMax,gates);
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geom.setIndex(idx);
    const wire=new THREE.Mesh(geom,sportsNetMaterial);wire.name=code;parent.add(wire);
    const steel=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),sportsFrameMaterial,frames.length);
    const transform=new THREE.Matrix4();
    frames.forEach(([x,y,z,w,h,d],i)=>{
      transform.makeScale(w,h,d);transform.setPosition(x,y,z);steel.setMatrixAt(i,transform);
    });
    steel.castShadow=true;steel.receiveShadow=true;parent.add(steel);
  }

  function buildTrackFence(group,cx,cz,rx,rz) {
    ballFence(group,'TRACK-FENCE',2.16,cx-rx,cz-rz-2.7,cx+rx-.15,cz+rz+2.7,{
      north:[[cx,5.2]],south:[[cx,5.2]],east:[[cz,6]],openWest:true
    });
  }

  function buildCourts(parent) {
    // 2026 年 11 月校方交通底图的西部室外球场为五列三排。
    const finish=U.tex(256,512,(ctx,w,h)=>{
      ctx.fillStyle='#ad796c'; ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#f4eee0'; ctx.lineWidth=2.3;
      ctx.strokeRect(10,11,w-20,h-22);
      ctx.beginPath(); ctx.moveTo(10,h/2); ctx.lineTo(w-10,h/2); ctx.stroke();
      ctx.beginPath(); ctx.arc(w/2,h/2,26,0,2*Math.PI); ctx.stroke();
      for (let i=0;i<2;i++) {
        ctx.save(); ctx.translate(w/2,i?h-11:11); ctx.scale(1,i?-1:1);
        ctx.fillStyle='#73978d'; ctx.fillRect(-34,0,68,80); ctx.strokeRect(-34,0,68,80);
        ctx.beginPath(); ctx.arc(0,80,27,0,Math.PI); ctx.stroke();
        ctx.beginPath(); ctx.arc(0,13,97,0,Math.PI); ctx.stroke();
        ctx.restore();
      }
      const rand=U.rng(54); ctx.fillStyle='rgba(60,45,38,.09)';
      for(let i=0;i<5400;i++)ctx.fillRect(rand()*w,rand()*h,1.3,1.3);
    });
    const rubber=new THREE.MeshStandardMaterial({map:finish,roughness:0.97});
    W.outdoorSurfaces.set(rubber,'rubber');
    const hoop=new THREE.MeshStandardMaterial({color:0xbf5639,roughness:0.65});
    const rim=new THREE.TorusGeometry(0.29,0.036,5,12);
    const centersX=[-259.4,-249.2,-239,-228.8,-218.6],centersZ=basketball.rows;
    const pad=basketball, courtDepth=13.55;
    parent.add(groundPlane(pad.w,pad.d,M.path,pad.x,pad.z,.046));
    for(const x of centersX) for(const z of centersZ) {
      parent.add(groundPlane(8.45,courtDepth,rubber,x,z,.078));
      for(const side of [-1,1]) {
        const end=z+side*(courtDepth/2-.10);
        U.box(.12,2.85,.12,M.frame,x,1.5,end,parent);
        W.colliders.push({code:'BASKET-HOOP',x,z:end,hw:.06,hd:.06,h:2.93});
        U.box(.11,.10,.76,M.frame,x,2.86,end-side*.26,parent);
        U.box(1.03,.62,.07,M.white,x,2.94,end-side*.59,parent);
        const ring=new THREE.Mesh(rim,hoop);
        ring.rotation.x=Math.PI/2; ring.position.set(x,2.70,end-side*.91);parent.add(ring);
      }
    }
    const sideEntries=centersZ.map(z=>[z,2.4]);
    const endEntries=centersX.map(x=>[x+2.4,1.7]);
    for(const z of centersZ)publishWalk(centersX[0],z,centersX[4],z,1.5,'sport');
    ballFence(parent,'COURTS-FENCE',2.72,pad.x-pad.w/2,pad.z-pad.d/2,pad.x+pad.w/2,pad.z+pad.d/2,{
      west:sideEntries,east:sideEntries,north:endEntries,south:endEntries,
      columns:centersX.slice(0,-1).map(x=>[x+5.1,sideEntries]),
      rows:centersZ.slice(1).map((z,i)=>[(z+centersZ[i])/2,endEntries])
    });
    W.mapShapes.push({t:'rect',x:pad.x,z:pad.z,w:pad.w,d:pad.d,c:'#bc877b',name:'篮球场'});
    W.labels.push({name:'篮球场',x:pad.x,y:3,z:pad.z,sub:'BASKETBALL'});
  }

  function buildTennis(parent) {
    const finish=U.tex(256,512,(ctx,w,h)=>{
      ctx.fillStyle='#647d76';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#667fa8';ctx.fillRect(21,25,w-42,h-50);
      ctx.lineWidth=2.2;ctx.strokeStyle='#f1eee3';ctx.strokeRect(32,37,w-64,h-74);
      ctx.strokeRect(54,37,w-108,h-74);ctx.strokeRect(54,131,w-108,h-262);
      ctx.beginPath();ctx.moveTo(w/2,131);ctx.lineTo(w/2,h-131);ctx.stroke();
    });
    const surface=new THREE.MeshStandardMaterial({map:finish,roughness:0.95});
    W.outdoorSurfaces.set(surface,'rubber');
    const mesh=U.tex(32,32,(ctx,w,h)=>{
      ctx.clearRect(0,0,w,h);ctx.fillStyle='#4e5d59';
      ctx.fillRect(0,0,3,h);ctx.fillRect(0,0,w,3);
    },{repeat:[30,3]});
    const netMat=new THREE.MeshStandardMaterial({map:mesh,alphaTest:0.45,side:THREE.DoubleSide,roughness:1});
    // Three full courts and two smaller south courts occupy the rectangle
    // immediately north of the cross-campus lane in the satellite image.
    parent.add(groundPlane(39.3,52.2,M.path,-234,-129.1,.048));
    function court(x,z,w,d,netWidth) {
      parent.add(groundPlane(w,d,surface,x,z,.09));
      const net=new THREE.Mesh(new THREE.PlaneGeometry(netWidth,.83),netMat);
      net.position.set(x,0.61,z);parent.add(net);
      U.box(netWidth+.17,.055,.055,M.white,x,1.02,z,parent);
      for(const side of [-1,1])U.cyl(.065,.065,1.1,M.frame,x+side*(netWidth/2+.09),.62,z,parent,6);
      W.colliders.push({code:'TENNIS-NET',x,z,hw:netWidth/2+.13,hd:.065,h:1.15});
    }
    for(const x of [-246,-234,-222])court(x,-139.6,11.65,26.3,9.10);
    for(const x of [-241.9,-232.5])court(x,-114.9,9.05,18.4,7.10);
    const entries=[[-125.5,3.0]];
    ballFence(parent,'TENNIS-FENCE',3.18,-253.65,-155.20,-214.35,-103.0,{
      north:[[-246,2.3],[-234,2.6],[-222,2.3]],south:[[-230.8,2.8]],
      east:entries,west:entries
    });
    publishWalk(-252.2,-125.5,-215.8,-125.5,1.8,'sport');
    W.mapShapes.push({t:'rect',x:-234,z:-129.1,w:39.3,d:52.2,c:'#748aa2',name:'网球场'});
    W.labels.push({name:'网球场',x:-234,y:3,z:-129.1,sub:'TENNIS'});
  }

  function buildSoutheastCourts(parent) {
    // The four courts appear in the university's November map without sport labels.
    const surf=new THREE.MeshStandardMaterial({color:0x739a79,roughness:0.94});
    const surround=new THREE.MeshStandardMaterial({color:0xb18577,roughness:0.96});
    W.outdoorSurfaces.set(surf,'rubber');W.outdoorSurfaces.set(surround,'rubber');
    parent.add(groundPlane(43.2,20,surround,196,175,0.07));
    for(let i=0;i<4;i++) {
      const x=180.4+10.4*i;
      parent.add(groundPlane(8.25,16.9,surf,x,175,0.086));
      for(const s of [-1,1]) {
        parent.add(groundPlane(7.8,0.1,M.line,x,175+s*8,0.1));
        parent.add(groundPlane(0.1,16,M.line,x+s*3.9,175,0.1));
      }
      parent.add(groundPlane(7.8,0.095,M.line,x,175,0.1));
    }
    const gates=[180.4,190.8,201.2,211.6].map(x=>[x,2.4]);
    ballFence(parent,'SECOURTS-FENCE',2.68,175.1,165.4,217.4,184.66,{
      north:gates,west:[[175,2.5]],east:[[175,2.5]],
      columns:[185.6,196,206.4].map(x=>[x,[[175,2.3]]])
    });
    for(const [x] of gates) {
      pavedWalk(parent,x,164,x,166.6,1.9,'sport');
      publishWalk(x,166.6,x,175,1.5,'sport');
    }
    publishWalk(W.gate2Street.east,175,216,175,1.5,'sport');
    pavedWalk(parent,W.gate2Street.east,164,220,164,2.6,'sport');
    W.mapShapes.push({t:'rect',x:196,z:175,w:43.2,d:20,c:'#81a48c',name:'东南球场'});
    W.labels.push({name:'东南球场',x:196,y:2.5,z:175,sub:'OUTDOOR COURTS'});
  }

  /* 能源特色区：风机 + 光伏 + 微电网方舱（西北角，环路外） */
  function buildEnergy(scene) {
    AG.EnergyParking.buildGarden(W,scene,pavedWalk);
  }

  /* 沪城环路一号门及玉柏路二、三号门。 */
  const GATES = [
    {
      x: 240, z: 20, ry: Math.PI / 2, halfW: 15, h: 8.6, tag: '1 号 门', tagSub: 'GATE 1 · HUCHENG RD.',
      sub2: '临 港 校 区', kind: 'main', booth: 1
    },
    {
      x: 166, z: 190, ry: 0, halfW: 12, h: 8.0, tag: '2 号 门', tagSub: 'GATE 2 · YUBAI RD.',
      sub2: '玉 柏 路', kind: 'side', booth: -1
    },
    {
      x: -200, z: 190, ry: 0, halfW: 10, h: 7.4, tag: '3 号 门', tagSub: 'GATE 3 · YUBAI RD.',
      sub2: '玉 柏 路', kind: 'side', booth: 1
    }
  ]

  function buildEastGate(scene, o) {
    const g = new THREE.Group();
    g.name = '东门入口';
    W.gateIsland = { x:237, z:o.z, rx:7.88, rz:9.3 };
    g.position.set(W.gateIsland.x, 0, W.gateIsland.z);
    g.rotation.y = o.ry;
    const stone = M.stone.clone();
    stone.color.setHex(0xdedbd3);
    const plinth = new THREE.MeshStandardMaterial({ color: 0x545b5c, roughness: 0.88 });
    function oval(rx, rz, y, h, z, material) {
      const disk = U.cyl(1, 1, h, material, 0, y, z, g, 48);
      disk.scale.set(rx, 1, rz);
      return disk;
    }
    oval(W.gateIsland.rz, W.gateIsland.rx, 0.13, 0.18, 0, stone);
    AG.GateLife.plantIsland(g,oval);
    U.box(15.85, 0.38, 1.7, plinth, 0, 0.45, -2.3, g);
    const polished = U.tex(512,128,(ctx,w,h)=>{
      const rng=U.rng(3304), data=ctx.createImageData(w,h);
      for(let i=0;i<w*h;i++){
        const grain=(rng()-.5)*13-(rng()>.98?24:0), k=i*4;
        data.data[k]=228+grain;data.data[k+1]=225+grain;data.data[k+2]=216+grain;data.data[k+3]=255;
      }
      ctx.putImageData(data,0,0);
      for(let cut=1;cut<6;cut++){
        ctx.fillStyle='rgba(83,83,77,.27)';ctx.fillRect(cut*w/6,0,.75,h);
      }
    });
    const nameStone=new THREE.MeshStandardMaterial({map:polished,roughness:.68,metalness:.035});
    const blockGeo=new THREE.BoxGeometry(15.8,1.68,1.66);
    const points=blockGeo.attributes.position;
    for(let i=0;i<points.count;i++) {
      if(points.getY(i)>0){
        points.setX(i,points.getX(i)*.972);
        points.setZ(i,points.getZ(i)*.78);
      }
    }
    blockGeo.computeVertexNormals();
    const wall=new THREE.Mesh(blockGeo,nameStone);
    wall.position.set(0,1.39,-2.3);wall.castShadow=wall.receiveShadow=true;g.add(wall);
    const name = U.tex(1024, 144, (ctx, width, height) => {
      ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      ctx.font = 'bold 107px KaiTi, STKaiti, "Noto Serif CJK SC", serif';
      ctx.fillStyle = '#172335';
      [...'上海电力大学'].forEach((ch,i) => ctx.fillText(ch, width*(i+0.5)/6, height*0.52));
    });
    const ink = new THREE.MeshStandardMaterial({ map:name, transparent:true, alphaTest:0.12, roughness:0.72 });
    const lettering = new THREE.Mesh(new THREE.PlaneGeometry(11.7, 1.49), ink);
    lettering.rotation.x=-.108;lettering.position.set(0,1.40,-1.551); g.add(lettering);
    W.colliders.push({ x:234.7, z:o.z, hw:0.89, hd:7.95, h:2.23 });
    W.addInteract(wall, '东门校名墙', () => U.bus.emit('toast','上海电力大学 · 临港校区东门'));
    // 入口两翼的浅石列柱向内延伸，留出两边人行通道。
    const glazing = new THREE.MeshStandardMaterial({ color:0x586e77, metalness:0.27, roughness:0.48 });
    for (const side of [-1,1]) {
      const x = side * 23.6;
      U.box(7.4,0.23,19.5,plinth,x,0.14,-4.0,g);
      U.box(7.2,0.54,19.2,stone,x,6.0,-4.0,g);
      U.box(6.95,1.58,18.92,glazing,x,7.05,-4.0,g);
      U.box(7.24,0.31,19.23,stone,x,7.96,-4.0,g);
      for (let bay=0; bay<13; bay++) {
        const z=5.16-bay*1.52;
        for (const edge of [-1,1]) U.box(0.22,1.67,0.49,stone,x+edge*3.48,7.09,z,g);
      }
      for (const z of [-13.45,5.45]) {
        for (let bay=0;bay<5;bay++) U.box(0.48,1.67,0.23,stone,x-3.18+bay*1.59,7.09,z,g);
      }
      for (let bay=0; bay<5; bay++) {
        const z=4.85-bay*4.35;
        for (const edge of [-1,1]) {
          U.box(0.76,5.55,0.96,stone,x+edge*2.99,3.0,z,g);
          U.box(0.79,0.28,0.98,plinth,x+edge*2.99,0.38,z,g);
          for (let seam=1;seam<=5;seam++)
            U.box(.769,.023,.969,plinth,x+edge*2.99,.52+seam*.87,z,g);
        }
      }
    }
    scene.add(g);
    W.mapShapes.push({t:'rect', x:234.7,z:o.z,w:2,d:15.6,c:'#c4c1b7',name:o.tag});
    W.labels.push({name:'1号门', x:235,y:5.5,z:o.z,sub:o.tagSub});
  }

  function buildNorthParking(g) {
    // A low campus marker closes each fence end; the two footways flank a clear driveway.
    const west=-84.4,east=-71.6,streetWalk=-222.0;
    const bronze=new THREE.MeshStandardMaterial({color:0x776048,roughness:.52,metalness:.56});
    const lens=W.addNightMaterial(new THREE.MeshStandardMaterial({color:0xf6d7a4,emissive:0xffcf89,roughness:.43}),2.0,.045);
    g.add(road(8.6,116,-78,-153,.042));
    // The shallow raised table meets the existing Huabai Road surface at both ends.
    const columns=[[-102,-.118],[-99,.042],[-58,.042],[-55,-.118]],positions=[],uv=[],index=[];
    for(const [x,y] of columns)for(const z of [-221,-211]){
      positions.push(x,y,z);uv.push(x/M.road.userData.tileMeters,-z/M.road.userData.tileMeters);
    }
    for(let i=0;i<3;i++){const a=i*2;index.push(a,a+1,a+3,a,a+3,a+2);}
    const table=new THREE.BufferGeometry();
    table.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    table.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));table.setIndex(index);table.computeVertexNormals();
    const crossing=new THREE.Mesh(table,M.road);crossing.receiveShadow=true;g.add(crossing);

    pavedWalk(g,west,-211,west,-102.7,2.6,'sidewalk',.064);
    pavedWalk(g,east,-210.5,east,-102.7,2.6,'sidewalk',.064);
    pavedWalk(g,-99.5,streetWalk,-57,streetWalk,2.15,'sidewalk',.063);
    publishWalk(west,streetWalk,west,-210.4,2.60,'crossing');
    for(let z=-220.2;z<-210.9;z+=1.28)g.add(groundPlane(2.70,.57,M.line,west,z,.061));
    publishWalk(west,-202.65,east,-202.65,2.4,'crossing');
    for(let x=-81.38;x<-73.7;x+=1.18)g.add(groundPlane(.52,2.40,M.line,x,-202.65,.066));
    for(const x of [west,east]){
      const kerb=x< -78?x+1.37:x-1.37;
      for(const [from,to] of [[-210.4,-204.05],[-201.25,-193.7]])
        U.box(.16,.115,to-from,M.stone,kerb,.046,(from+to)/2,g);
      for(const z of [-205.95,-198.4]){
        const side=x< -78?-1:1, bx=x+side*1.78;
        U.box(.32,.66,.31,M.frame,bx,.34,z,g);
        U.box(.35,.08,.34,bronze,bx,.71,z,g);
        U.box(.333,.080,.319,lens,bx,.624,z,g);
        W.colliders.push({x:bx,z,hw:.18,hd:.18,h:.76});
      }
    }
    // Extend the walking boundary only over the surfaced entrance and opposite pavement.
    W.walkBoundary=[site[0],[-86.6,-210],[-86.6,-220.9],[-100.6,-220.9],[-100.6,-223.15],
      [-55.9,-223.15],[-55.9,-220.9],[-69.4,-220.9],[-69.4,-210],...site.slice(1)];
    for(const z of [-198.1,-191,-184])g.add(groundPlane(.115,2.8,M.line,-78,z,.065));
    function marker(x,w,main,sub,height){
      const z=-210,d=.68;
      U.box(w+.20,.18,d+.23,M.stone,x,.09,z,g);
      U.box(w,height-.22,d,M.stone,x,height/2+.03,z,g);
      U.box(w+.08,.105,d+.065,bronze,x,height-.045,z,g);
      for(const side of [-1,1]){
        const zz=z+side*(d/2+.022),yaw=side<0?Math.PI:0;
        U.box(w-.25,height-.41,.055,M.frame,x,height/2+.035,zz,g);
        U.box(w-.48,.027,.047,lens,x,height-.206,zz+side*.032,g);
        const text=addSign(g,main,sub,x,height*.54,zz+side*.038,w-.64,height-.58,
          {ry:yaw,w:768,h:180,size:w>6?86:78,subSize:30,color:'#f4efe2',subColor:'#cfb48b'});
        text.material.side=THREE.FrontSide;
      }
      W.colliders.push({x,z,hw:w/2+.04,hd:d/2+.045,h:height});
    }
    marker(-91.22,8.50,'上海电力大学','临港校区  /  LINGANG CAMPUS',1.72);
    marker(-66.35,5.30,'八 号 门','花柏路  /  GATE 08',1.47);
    W.mapShapes.push({t:'rect',x:-78,z:-209,w:18,d:2.5,c:'#b7bdb9',name:'8号门'});
    W.labels.push({name:'8号门',x:-78,y:3.2,z:-209,sub:'GATE 8 · HUABAI RD.'});
    W.mapShapes.push({t:'line',x1:-78,z1:-215,x2:-78,z2:-95,c:'#808883',w:3});

    AG.EnergyParking.buildParking(W,g,pavedWalk);
    // Public approach markers show the two locations; their canopies are interpreted.
    for(const [x,z,side] of [[-184,5,1],[-151,-82,-1]]) {
      const streetZ=side===1?20:-95;
      g.add(road(5.8,Math.abs(streetZ-z)+4,x,(z+streetZ)/2,0.075));
      for(const sx of [-1,1]) {
        U.box(0.28,0.42,6,M.stone,x+sx*2.93,0.22,z,g);
        U.box(0.16,2.45,0.16,M.frame,x+sx*2.78,1.26,z-side*2,g);
      }
      U.box(6,0.17,2.2,M.frame,x,2.53,z-side*2,g);
      addSign(g,'P · 科技楼车库','地下停车',x,2.27,z-side*2+side*1.08,4.4,0.51,
        {size:72,subSize:24,glow:0.1,ry:side===1?0:Math.PI});
      W.mapShapes.push({t:'rect',x,z,w:5.8,d:7,c:'#828a86',name:'科技楼地库入口'});
    }
  }
  function buildGate(scene) {
    buildEastGate(scene,GATES[0]);
    AG.GateLife.build(scene,GATES.slice(1));
  }

function mergeColored(items) {
    let vTotal = 0, iTotal = 0;
    items.forEach((it) => {
      vTotal += it.geo.attributes.position.count;
      iTotal += it.geo.index ? it.geo.index.count : it.geo.attributes.position.count;
    });
    const pos = new Float32Array(vTotal * 3);
    const nor = new Float32Array(vTotal * 3);
    const col = new Float32Array(vTotal * 3);
    const idx = new Uint32Array(iTotal);
    let vo = 0, io = 0;
    const v = new THREE.Vector3();
    const m4 = new THREE.Matrix4();
    items.forEach((it) => {
      m4.makeTranslation(it.pos.x, it.pos.y, it.pos.z);
      const p = it.geo.attributes.position;
      const n = it.geo.attributes.normal;
      const tint = it.geo.attributes.color;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m4);
        pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
        v.fromBufferAttribute(n, i);
        nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
        col[(vo + i) * 3] = it.color.r * (tint ? tint.getX(i) : 1);
        col[(vo + i) * 3 + 1] = it.color.g * (tint ? tint.getY(i) : 1);
        col[(vo + i) * 3 + 2] = it.color.b * (tint ? tint.getZ(i) : 1);
      }
      const ind = it.geo.index;
      if (ind) for (let i = 0; i < ind.count; i++) idx[io + i] = ind.getX(i) + vo;
      else for (let i = 0; i < p.count; i++) idx[io + i] = vo + i;
      vo += p.count; io += ind ? ind.count : p.count;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    return g;
  }

  function foliageTexture() {
    // One local cutout atlas serves every instance. The opaque corner colours the bark.
    return U.tex(256,256,(c,w,h)=>{
      c.clearRect(0,0,w,h);
      const rand=U.rng(7664);
      const twigs=[];
      for(let i=0;i<9;i++){
        const a=2*Math.PI*i/9+rand()*.23, reach=0.67+rand()*.22;
        const x=128+96*reach*Math.cos(a),y=128+96*reach*Math.sin(a);
        twigs.push([x,y]);
        c.strokeStyle='rgba(118,118,101,.84)';c.lineWidth=2.15;c.beginPath();
        c.moveTo(128,143);c.quadraticCurveTo(128+(x-128)*.67,146+(y-128)*.12,x,y);c.stroke();
      }
      // Overlapping sprays leave small openings near the perimeter and between twigs.
      const clusters=[[128,128],[116,109],[145,131],...twigs];
      for(const [x,y] of clusters)for(let j=0;j<122;j++){
        const a=rand()*Math.PI*2,r=Math.sqrt(rand()),px=x+31*r*Math.cos(a),py=y+27*r*Math.sin(a);
        const v=Math.round(164+72*rand()+16*(1-py/h));
        c.fillStyle='rgb('+v+','+v+','+Math.round(v*.98)+')';
        c.beginPath();c.ellipse(px,py,2.3+rand()*4.1,1.2+rand()*2.5,a+rand(),0,Math.PI*2);c.fill();
      }
      c.fillStyle='#cfc5b8';c.fillRect(0,0,15,h);
      for(let i=0;i<430;i++){
        const v=Math.round(137+rand()*83);c.strokeStyle='rgb('+v+','+Math.round(v*.94)+','+Math.round(v*.84)+')';
        const x=1+rand()*12,y=rand()*h;c.beginPath();c.moveTo(x,y);c.lineTo(Math.min(14,x+rand()*1.5),y+2+rand()*13);c.stroke();
      }
    });
  }

  function treeGeo(kind) {
    const parts=[],rand=U.rng(kind==='pine'?951:kind==='round'?443:224);
    const bark=new THREE.Color(0xb3a08c),wood=new THREE.Color(0xb7a98e);
    const add=(geo,x,y,z,color,leaf)=>parts.push({geo,pos:new THREE.Vector3(x,y,z),color,leaf});
    const origin=new THREE.Vector3(0,-.12,0),up=new THREE.Vector3(0,1,0);
    function limb(a,b,base,tip,tint) {
      const delta=b.clone().sub(a);
      const geo=new THREE.CylinderGeometry(tip,base,delta.length(),base<0.10 ? 4 : 6,1,base<0.10);
      geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,delta.normalize()));
      const center=a.clone().lerp(b,.5);add(geo,center.x,center.y,center.z,tint,false);
    }
    function leaves(x,y,z,width,height,tone,offset) {
      // Three intersecting cutouts cover eye-level, oblique and overhead views.
      const color=new THREE.Color().setRGB(tone,tone*(kind==='pine' ? .99 : 1.02),tone*.87);
      for(let i=0;i<3;i++) {
        const geo=new THREE.PlaneGeometry(width,height,1,1);
        geo.rotateX(i===2?-1.18:(i?-.31:.20));geo.rotateY(offset+i*1.19);
        const n=geo.getAttribute('normal'),pos=geo.getAttribute('position');
        for(let j=0;j<n.count;j++) {
          const dir=new THREE.Vector3(x+pos.getX(j)*.24,1.62+pos.getY(j)*.20,z+pos.getZ(j)*.24).normalize();
          n.setXYZ(j,dir.x,dir.y,dir.z);
        }
        add(geo,x,y,z,color,true);
      }
    }
    const pine=kind==='pine',pill=kind==='pill',count=pine?18:pill?10:12;
    const fork=new THREE.Vector3(.08,pine?2.0:2.35,-.06);
    const tip=new THREE.Vector3(-.12,pine?7.15:pill?5.0:5.62,.14);
    const foot=new THREE.Vector3(.015,.35,-.007);
    limb(origin,foot,.34,.215,bark);limb(foot,fork,.215,.14,bark);limb(fork,tip,.15,.048,wood);
    for(let i=0;i<count;i++) {
      const level=i/(count-1),angle=i*2.39996+rand()*.28;
      const spread=pine?1.46*(1-.82*level):(.92+Math.sin(level*Math.PI)*.96)*(pill?.85:1);
      const by=pine?2.48+level*4.16:2.46+level*2.08;
      const branch=new THREE.Vector3(Math.cos(angle)*spread,by+(pine?.08:.76)+rand()*.24,Math.sin(angle)*spread);
      limb(new THREE.Vector3(.03,by-.50,0),branch,pine ? .072 : .092,.025,wood);
      const width=pine?2.25*(1-.62*level):2.3+rand()*.55;
      leaves(branch.x,branch.y+.28,branch.z,width,pine?width*.85:width*.91,.74+level*.20+rand()*.09,angle);
    }
    leaves(tip.x,tip.y+.15,tip.z,pine?1.36:2.42,pine?1.76:2.08,1.03,.43);
    const geo=mergeColored(parts),uv=[];
    for(const part of parts) {
      const source=part.geo.getAttribute('uv'),count=part.geo.getAttribute('position').count;
      for(let i=0;i<count;i++) uv.push(part.leaf ? .068+.93*source.getX(i) : .005+.044*source.getX(i),source.getY(i));
    }
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    return geo;
  }

  const TREE_SPOTS = { round: [], pine: [], cherry: [] };

      /* 行道树与绿地种植点 */
  function planTrees() {
    const T = TREE_SPOTS;
    const X0 = -215, X1 = RING.x;
    const riverPlants=U.rng(297);
    for(const side of [-1,1]) for(let z=-184;z<178;z+=12+riverPlants()*7){
      const offset=19.8+riverPlants()*4;
      if(W.bridges.every(b=>Math.abs(z-b.z)>b.halfWidth+3.8))
        T.round.push([canalX(z)+side*offset/CAN_C,z]);
    }

    // 东西向道路两侧
    ROADS.forEach((z, i) => {
      for (let x = X0 + 12; x <= X1 + 6; x += 18) {
        if (Math.abs(x - canalX(z)) < 17) continue;
        const verge=z===20?13.1:11.8;
        T[(i + 1) % 3 === 0 ? 'cherry' : 'round'].push([x, z-verge]);
        T[z === 20 ? 'round' : (i + 2) % 3 === 0 ? 'cherry' : 'pine'].push([x, z+verge]);
      }
    });
    // 南北向道路两侧
    XROADS.forEach((x, i) => {
      for (let z = RING.zn - 10; z <= RING.zs + 10; z += 18) {
        if (Math.abs(x - canalX(z)) < 17) continue;
        T.round.push([x-11.7,z]);
        T.pine.push([x+11.7,z]);
      }
    });
    // 河岸
    for (let z = -190; z <= 170; z += 10) {
      if (ROADS.some((rz) => Math.abs(z - rz) < 8)) continue;
      T.round.push([canalX(z) - 15, z]);
      T.round.push([canalX(z) + 15, z]);
    }
    for (let x = -284; x < 231; x += 11) {
      if (Math.abs(x - canalX(-199)) > 15) T.round.push([x, -199]);
    }
    for (let z = -190; z < 188; z += 11) {
      if (Math.abs(z - 20) > 23) T.round.push([230, z]);
      const west = -278 - (z + 210) * 139 / 455;
      T.round.push([west + 6, z]);
    }
    // 西侧林带和校界树列。以确定的种子保持各次打开的布局一致。
    const grove = U.rng(819);
    for (let i=0; i<245; i++) {
      const z = -118 + grove()*353;
      const west = -278 - (z+210)*139/455;
      const east = z > 194 ? -216 : -302;
      if (east-west < 12) continue;
      T.round.push([west+7+grove()*(east-west-12), z]);
    }
    // The faculty garden retains open grass between its shaded paths and seating bays.
    T.round.push([86,-83],[101,-85],[114,-83],[131,-82],[143,-84],[80,-51],[82,-60],[151,-57]);
    for(const x of [73,86,104,112,128,148.5])for(const z of [-15,-3])T.round.push([x,z]);
    T.cherry.push([88,-73],[134,-73],[147,-26]);
    // 北区大草坪：疏林
    for (let i = 0; i < 26; i++) {
      const x = -200 + (i % 8) * 30 + (i > 7 ? 14 : 0);
      const z = -175 + Math.floor(i / 8) * 26;
      T[(i % 3 === 0) ? 'pine' : (i % 3 === 1 ? 'round' : 'cherry')].push([x, z]);
    }
    // 中央广场两侧
    for (let i = 0; i < 6; i++) T.cherry.push([-124 + i * 6, 30]);
    for (let i = 0; i < 6; i++) T.cherry.push([-36 + i * 6, 30]);
    // 教学区宅间
    T.round.push([-131,-47.8],[-88,-47.8],[-56,-37.5],[-113,-33.7],[-122,-18]);
    for (let i = 0; i < 5; i++) T.round.push([-170 + i * 26, 82]);
    for (let i = 0; i < 4; i++) T.pine.push([-100 + i * 24, 82]);
    // 宿舍区
    for (let i = 0; i < 6; i++) T.round.push([-160 + i * 34, 120]);
    for (let i = 0; i < 5; i++) T.cherry.push([-140 + i * 46, 165]);
    for (let i = 0; i < 4; i++) T.round.push([10 + i * 34, 120]);
    for (let i = 0; i < 3; i++) T.pine.push([60 + i * 34, 165]);
    // 操场 / 球场
    for (let i = 0; i < 10; i++) {
      T.pine.push([-238 + Math.cos(i / 10 * 6.283) * 48, 102 + Math.sin(i / 10 * 6.283) * 40]);
    }
    for (let i = 0; i < 5; i++) T.round.push([-268 + i * 18, -120]);
    // 东侧学院区
    // Keep the approach to each canopy and the sightlines at junctions open.
    for(const z of [-163,-147,-112,-76,-58,-15,1,39,82,117,143]) {
      T.round.push([154.5,z]);
      T.round.push([177.7,z+1.6]);
    }
    for (let i = 0; i < 6; i++) T.round.push([218, -70 + i * 30]);
    // 西侧预留绿地
    for (let i = 0; i < 8; i++) T.round.push([-268 + i * 20, 40]);
    for (let i = 0; i < 6; i++) T.pine.push([-268 + i * 22, -60]);
  }

  function nearWalk(x,z,s,margin) {
    const dx=s.x2-s.x1,dz=s.z2-s.z1;
    const t=U.sat(((x-s.x1)*dx+(z-s.z1)*dz)/(dx*dx+dz*dz||1));
    return Math.hypot(x-s.x1-t*dx,z-s.z1-t*dz)<s.width*0.5+margin;
  }
  W.connectFrontages = function () {
    if (W.frontageReport) return W.frontageReport;
    const report=W.frontageReport={connected:[],unconnected:[]};
    const positions=[],uv=[],indices=[],added=[];
    const roads=W.walkSegments.filter(s=>s.kind!=='bridge');
    const pitches=W.mapShapes.filter(s=>['篮球场','足球场','田径场','网球场','东南球场','北区临时停车场'].includes(s.name));
    function clear(a,b) {
      const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
      if(l<0.05) return true;
      const steps=Math.ceil(l/0.72);
      for(let i=0;i<=steps;i++) {
        const x=a.x+dx*i/steps,z=a.z+dz*i/steps;
        for(const edge of [-0.69,0.69]) {
          if(!AG.UI.canStandOutside(x+edge*dz/l,z-edge*dx/l)) return false;
        }
        if(pitches.some(p=>Math.abs(x-p.x)<p.w/2 && Math.abs(z-p.z)<p.d/2)) return false;
      }
      return true;
    }
    function strip(a,b) {
      const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),half=1.08;
      if(l<0.08)return;
      const nx=half*dz/l,nz=-half*dx/l,start=positions.length/3;
      for(const [x,z] of [[a.x+nx,a.z+nz],[b.x+nx,b.z+nz],[b.x-nx,b.z-nz],[a.x-nx,a.z-nz]]) {
        positions.push(x,Math.max(0,landscapeHeightAt(x,z))+0.058,z); uv.push(x/6,-z/6);
      }
      indices.push(start,start+2,start+1,start,start+3,start+2);
      publishWalk(a.x,a.z,b.x,b.z,2*half,'frontage'); added.push(W.walkSegments[W.walkSegments.length-1]);
    }
    for(const code of Object.keys(W.bld)) {
      const d=AG.Doors.entrance(code); if(!d)continue;
      let start;
      for(const offset of [1.75,2.4,3.2,0.9]) {
        const p={x:d.x+d.nx*offset,z:d.z+d.nz*offset};
        if(AG.UI.canStandOutside(p.x,p.z)){start=p;break;}
      }
      if(!start){report.unconnected.push(code);continue;}
      const candidates=[];
      for(const s of roads) {
        const dx=s.x2-s.x1,dz=s.z2-s.z1;
        const t=U.sat(((start.x-s.x1)*dx+(start.z-s.z1)*dz)/(dx*dx+dz*dz||1));
        const end={x:s.x1+t*dx,z:s.z1+t*dz};
        const dist=Math.hypot(end.x-start.x,end.z-start.z);
        if(dist>65)continue;
        const bend=(Math.abs(dx)>Math.abs(dz)) ? {x:start.x,z:end.z} : {x:end.x,z:start.z};
        const straight=[start,end], corner=[start,bend,end];
        candidates.push({points:straight,cost:dist},{points:corner,cost:Math.abs(end.x-start.x)+Math.abs(end.z-start.z)+0.18});
      }
      candidates.sort((a,b)=>a.cost-b.cost);
      const chosen=candidates.find(c=>c.points.slice(1).every((b,i)=>clear(c.points[i],b)));
      if(!chosen){report.unconnected.push(code);continue;}
      report.connected.push(code);
      if(chosen.cost<1.45)continue;
      for(let i=1;i<chosen.points.length;i++) strip(chosen.points[i-1],chosen.points[i]);
    }
    if(indices.length) {
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(indices);geo.computeVertexNormals();
      const mesh=new THREE.Mesh(geo,M.path);mesh.receiveShadow=true;W.scene.add(mesh);
    }
    const matrix=new THREE.Matrix4(),colour=new THREE.Color();
    for(const inst of [...W.trees.map(v=>v.inst),...(W.lowPlantings||[])]) {
      let count=0;
      for(let i=0;i<inst.count;i++) {
        inst.getMatrixAt(i,matrix);
        if(added.some(s=>nearWalk(matrix.elements[12],matrix.elements[14],s,0.95))) continue;
        if(i!==count) {
          inst.setMatrixAt(count,matrix);
          if(inst.instanceColor) {inst.getColorAt(i,colour);inst.setColorAt(count,colour);}
        }
        count++;
      }
      inst.count=count;inst.instanceMatrix.needsUpdate=true;
      if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
    }
    // Register only the final rendered trunk positions, after clearing front doors.
    const woodlands = [...W.trees.map(t=>t.inst),W.lowPlantings[0]];
    for(const trees of woodlands)for(let i=0;i<trees.count;i++){
      trees.getMatrixAt(i,matrix);
      const a=matrix.elements,sc=Math.hypot(a[0],a[2]);
      registerProp(a[12],a[14],.215*sc,.215*sc,a[13]+3.9*sc,0,a[13]);
    }
    return report;
  };
  function plantingSpace(x,z,margin) {
    if (AG.FoodBridge?.reserves(x,z,margin)) return false;
    if (W.seatingPads?.some(p=>Math.abs((x-p.x)*p.c-(z-p.z)*p.s)<3.7+margin &&
      Math.abs((x-p.x)*p.s+(z-p.z)*p.c)<1.34+margin)) return false;
    // The open colonnade has no ground-level walls but still carries an upper wing.
    const lab=W.bld?.A9;
    if(lab && Math.abs(x-lab.x)<lab.w/2+margin+1 && Math.abs(z-lab.z)<lab.d/2+margin+1) return false;
    if (W.colliders.some(b=>Math.abs(x-b.x)<b.hw+margin+1 && Math.abs(z-b.z)<b.hd+margin+1)) return false;
    if (Math.abs((x-canalX(z))*CAN_C)<CAN.w/2+2) return false;
    if (Math.abs(x+78)<5+margin && z<=-95 || z<-201 && Math.abs(x+78)<15) return false;
    if (W.walkSegments.some(s=>nearWalk(x,z,s,margin))) return false;
    if (x>=-210-margin && x<=236 && ROADS.some(r=>Math.abs(z-r)<(r===20?7.5:6)+margin)) return false;
    if (z>=-116 && z<=187 && XROADS.some(r=>Math.abs(x-r)<6+margin)) return false;
    if (z>176 && z<213 && (Math.abs(x+200)<18+margin || Math.abs(x-W.gate2Street.x)<18+margin)) return false;
    if (z>150 && z<190 && Math.abs(x+200)<12 || z>=W.gate2Street.from-2 && z<192 && Math.abs(x-W.gate2Street.x)<6+margin) return false;
    if (z<-92 && z>-185 && Math.abs(x+113)<5+margin) return false;
    if (z<-176+margin && z>-184-margin && x>-116 && x<149) return false;
    if (x>219 && Math.abs(z-20)<38 || z>-14.5 && z<-3.5 && x>-43 && x<70) return false;
    return !W.mapShapes.some(s=>s.w && s.d && ['足球场','篮球场','田径场','网球场','东南球场','水景','光伏阵列','能源展示用地','路侧短停','中央广场','北区临时停车场','科技楼地库入口'].includes(s.name)
      && Math.abs(x-s.x)<s.w/2+margin && Math.abs(z-s.z)<s.d/2+margin);
  }

  function buildVegetation(scene) {
    planTrees();
    const treeMat = new THREE.MeshStandardMaterial({map:foliageTexture(),alphaTest:.34,
      side:THREE.DoubleSide,vertexColors:true,roughness:.98,metalness:0});
    const windVector={value:new THREE.Vector2()}, windTime={value:0};
    W.foliageWind={direction:windVector,time:windTime};
    function bendCanopy(shader){
      shader.uniforms.canopyWind=windVector;shader.uniforms.windTime=windTime;
      shader.vertexShader='uniform vec2 canopyWind; uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 site=instanceMatrix[3].xz;
          float height=smoothstep(1.7,9.8,position.y);
          float wave=sin(windTime*1.62-dot(site,vec2(.085,.033)));
          float tip=uv.x>.061 ? .17*sin(windTime*3.13+position.y+site.x*.37) : 0.;
          vec2 sway=canopyWind*height*(.030+.046*wave+.036*tip);
          vec2 axisX=instanceMatrix[0].xz, axisZ=instanceMatrix[2].xz;
          transformed.x+=dot(sway,axisX)/max(.01,dot(axisX,axisX));
          transformed.z+=dot(sway,axisZ)/max(.01,dot(axisZ,axisZ));
        #endif
      `);
    }
    const crownDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:treeMat.map,alphaTest:treeMat.alphaTest,side:THREE.DoubleSide});
    crownDepth.onBeforeCompile=bendCanopy;
    treeMat.onBeforeCompile=shader=>{
      bendCanopy(shader);
      AG.Surfaces.snowCaps(shader,true);
      shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',
        '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nif(uv.x<.061) vColor.xyz=color.rgb;\n#endif');
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        #ifdef DOUBLE_SIDED
          // The leaf clusters use outward crown normals on both sides of each card.
          if(vMapUv.x>.061 && !gl_FrontFacing) normal=-normal;
        #endif
      `);
    };
    const rnd = U.rng(77);

    ['round', 'pine', 'cherry'].forEach((k) => {
      const list=TREE_SPOTS[k].filter(([x,z])=>plantingSpace(x,z,1.2));
      const geo = treeGeo(k === 'cherry' ? 'pill' : k);
      const inst = new THREE.InstancedMesh(geo, treeMat, list.length);
      inst.customDepthMaterial=crownDepth;
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), p = new THREE.Vector3();
      const c = new THREE.Color();
      list.forEach(([x, z], i) => {
        const sc = 0.8 + rnd() * 0.55;
        p.set(x + rnd() - 0.5, W.groundHeightAt(x,z), z + rnd() - 0.5);
        q.setFromEuler(new THREE.Euler(0, rnd() * 6.28, 0));
        sv.set(sc, sc * (0.9 + rnd() * 0.3), sc);
        m4.compose(p, q, sv);
        inst.setMatrixAt(i, m4);
        if (k === 'cherry') c.setHSL(0.95, 0.45, 0.72);
        else c.setHSL(0.26 + rnd() * 0.06, 0.34 + rnd() * 0.2, 0.44 + rnd() * 0.16);
        inst.setColorAt(i, c);
      });
      inst.castShadow = true;
      inst.receiveShadow = true;
      inst.instanceColor.needsUpdate = true;
      scene.add(inst);
      W.trees.push({ inst: inst, kind: k, count: list.length });
    });

    // 绿篱
    const hedgeGeo=new THREE.SphereGeometry(1,14,8), hedgePoints=hedgeGeo.attributes.position;
    const rounded=n=>Math.sign(n)*Math.pow(Math.abs(n)<1e-6?0:Math.abs(n),.46);
    for(let i=0;i<hedgePoints.count;i++) {
      const x=hedgePoints.getX(i),y=hedgePoints.getY(i),z=hedgePoints.getZ(i);
      const edge=1+.037*Math.sin(9*x+3*y)*Math.cos(11*z-y);
      hedgePoints.setXYZ(i,2.31*rounded(x)*edge,.59*rounded(y)*edge,.72*rounded(z)*edge);
    }
    hedgeGeo.computeVertexNormals();
    let hedgeSpots = [];
    for (let i = 0; i < 26; i++) hedgeSpots.push([-40 + i * 3.4, 124]);
    for (const x of [-36,-30,-24,-18,-12,-6,0,51,57]) hedgeSpots.push([x, -24.8]);
    for (const x of [-36,-30,-24,-18,-12,-6,0,51,57]) hedgeSpots.push([x, 6.2]);
    for (let z = -92; z <= 112; z += 7) {
      if (ROADS.some((rz) => Math.abs(z - rz) < 7)) continue;
      hedgeSpots.push([canalX(z) - 16.8, z]);
      hedgeSpots.push([canalX(z) + 16.8, z]);
    }
    for (let i = 0; i < 66; i++) hedgeSpots.push([-160 + i * 4.9, -97]);
    for (let i = 0; i < 66; i++) hedgeSpots.push([-160 + i * 4.9, 112]);
    for(const [x,z] of [[101,-81],[137,-78]])
      for(const offset of [-3.3,0,3.3]) hedgeSpots.push([x+offset,z-5.6]);
    hedgeSpots=hedgeSpots.filter(([x,z])=>plantingSpace(x,z,1.55));
    const hInst = new THREE.InstancedMesh(hedgeGeo, M.lawn, hedgeSpots.length);
    const hm = new THREE.Matrix4();
    hedgeSpots.forEach(([x, z], i) => { hm.makeTranslation(x, 0.55, z); hInst.setMatrixAt(i, hm); });
    hInst.castShadow = false;hInst.receiveShadow=true;
    scene.add(hInst);

    // 花坛花丛
    const flowerGeo = new THREE.SphereGeometry(0.24, 6, 5);
    const flowerMat = new THREE.MeshStandardMaterial({ vertexColors: false, roughness: 0.9 });
    let flowers = [];
    for (let i = 0; i < 70; i++) flowers.push([U.rand(-38, 38), 132 + U.rand(-7, 7), [340, 20, 55, 300][i % 4]]);
    for (let i = 0; i < 70; i++) flowers.push([-39 + U.rand(0, 35), -24.4 + U.rand(-0.8, 0.8), [340, 45, 60, 280][i % 4]]);
    for (let i = 0; i < 60; i++) {
      const s = i % 2 ? 1 : -1;
      const fz = U.rand(-92, 112);
      flowers.push([canalX(fz) + s * 17.4 + U.rand(-0.8, 0.8), fz, [338, 30, 55, 265][i % 4]]);
    }
    flowers=flowers.filter(([x,z])=>plantingSpace(x,z,0.25));
    const fInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowers.length);
    const fc = new THREE.Color();
    flowers.forEach(([x, z, hh], i) => {
      hm.makeTranslation(x, 0.24, z);
      fInst.setMatrixAt(i, hm);
      fc.setHSL((hh / 360) % 1, 0.62, 0.62);
      fInst.setColorAt(i, fc);
    });
    fInst.instanceColor.needsUpdate = true;
    scene.add(fInst);
    W.flowers = fInst;

    // 校园外围林带（框住场地）
    const borderGeo = treeGeo('pine');
    const borderSpots = [];
    for(let i=0;i<site.length;i++) {
      const [x1,z1]=site[i],[x2,z2]=site[(i+1)%site.length];
      const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);
      for(let d=8;d<len-7;d+=11+rnd()*4) {
        const inset=3.8+rnd()*2.4,x=x1+dx*d/len-dz*inset/len,z=z1+dz*d/len+dx*inset/len;
        if(plantingSpace(x,z,1.9)) borderSpots.push([x,z]);
      }
    }
    for (const p of meadowKnolls) for (let j=0;j<11;j++) {
      const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*0.92;
      const x=p.x+p.rx*r*Math.cos(a),z=p.z+p.rz*r*Math.sin(a);
      if(plantingSpace(x,z,1.6)) borderSpots.push([x,z]);
    }
    const bInst = new THREE.InstancedMesh(borderGeo, treeMat, borderSpots.length);
    const bp = new THREE.Vector3(), bq = new THREE.Quaternion(), bsv = new THREE.Vector3(), bm = new THREE.Matrix4();
    const bc = new THREE.Color();
    borderSpots.forEach(([x, z], i) => {
      const sc = 1.0 + rnd() * 0.7;
      bp.set(x, W.groundHeightAt(x,z), z);
      bq.setFromEuler(new THREE.Euler(0, rnd() * 6.28, 0));
      bsv.set(sc, sc * (0.9 + rnd() * 0.3), sc);
      bm.compose(bp, bq, bsv);
      bInst.setMatrixAt(i, bm);
      bc.setHSL(0.28, 0.3, 0.26 + rnd() * 0.08);
      bInst.setColorAt(i, bc);
    });
    bInst.instanceColor.needsUpdate = true;
    bInst.castShadow = false;
    scene.add(bInst);
    W.lowPlantings=[bInst,hInst,fInst];
  }

  /* ------------------------------------------------------------
     街道家具：路?/ 长椅 / 垃圾?/ 自行?/ 道旗 / 导视
     ------------------------------------------------------------ */
  function clearOfRiver(x,z,margin) {
    const b=libraryBasin;
    if(x>=b.west-margin && x<=b.east+margin && z>=b.north-margin && z<=b.south+margin)return false;
    if(Math.abs((x-canalX(z))*CAN_C)<CAN.w/2+margin)return false;
    return W.bridges.every(b=>Math.abs(x-b.x)>b.halfSpan+margin || Math.abs(z-b.z)>b.halfWidth+margin);
  }
  function buildStreetFurniture(scene) {
    const clearOfBuildings=(x,z,margin)=>!W.colliders.some(c=>c.code && W.bld[c.code] &&
      Math.abs(x-c.x)<=c.hw+margin && Math.abs(z-c.z)<=c.hd+margin);
    let lampSpots = [];
    ROADS.forEach((z) => {
      for (let x = XROADS[0] + 16; x <= RING.x - 4; x += 42) {
        if (Math.abs(x - canalX(z)) < 16) continue;
        lampSpots.push([x,z-6.2,-Math.PI/2]);
      }
    });
    XROADS.forEach((x) => {
      for (let z = RING.zn + 12; z <= RING.zs - 8; z += 44) {
        if (Math.abs(x - canalX(z)) < 16) continue;
        lampSpots.push([x+6.2,z,Math.PI]);
      }
    });
    for(const z of [-160,-121,-73,-34,48,80,120,142,177]) {
      const s=W.gate2Street;
      lampSpots.push([s.x-5.75,z,0],[s.x+5.75,z,Math.PI]);
    }
    // 中央广场与河岸
    for (let i = 0; i < 7; i++) lampSpots.push([-118+i*14,28,Math.PI/2]);
    for (const x of [-36,-14,53]) for (const z of [-23.3,5.7]) lampSpots.push([x,z,z>0?Math.PI/2:-Math.PI/2]);
    for(const x of [-126,-94,-68,-37]) lampSpots.push([x,-46.4,-Math.PI/2]);
    // 灯杆沿展示园步道和停车场边缘布置，给车位和穿行车道留出净空。
    for (const x of [-120,-86,-18,16,50]) lampSpots.push([x,-140,-Math.PI/2]);
    for (const x of [-191,-157,-128]) lampSpots.push([x,-154.90,Math.PI/2]);
    for (const x of [-186,-153,-129]) lampSpots.push([x,-197.08,-Math.PI/2]);
    lampSpots.push([-167.9,-177.9,Math.PI],[-69.35,-131.0,0],
      [-30.74,-134.0,Math.PI],[-49.6,-158.88,-Math.PI/2],[-49.6,-116.48,Math.PI/2]);
    lampSpots=lampSpots.filter(([x,z])=>clearOfBuildings(x,z,.42) && clearOfRiver(x,z,.45) && propFitsWalkway(x,z,.18));

    const metalC = new THREE.Color(0x3d444c);
    const headC = new THREE.Color(0x8d939b);
    const poleGeo = mergeColored([
      { geo: new THREE.CylinderGeometry(0.11, 0.16, 7.4, 6), pos: new THREE.Vector3(0, 3.7, 0), color: metalC },
      { geo: new THREE.BoxGeometry(1.7, 0.11, 0.15), pos: new THREE.Vector3(0.8, 7.4, 0), color: metalC },
      { geo: new THREE.BoxGeometry(0.56, 0.18, 0.3), pos: new THREE.Vector3(1.6, 7.32, 0), color: headC }
    ]);
    const lensGeo = new THREE.BoxGeometry(0.5, 0.05, 0.26);
    lensGeo.translate(1.6, 7.2, 0);

    const poleInst = new THREE.InstancedMesh(poleGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.55 }), lampSpots.length);
    poleInst.castShadow = true;
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x101010, emissive: 0xffe6b8, emissiveIntensity: 0.2, roughness: 0.5
    });
    const lensInst = new THREE.InstancedMesh(lensGeo, lensMat, lampSpots.length);

    const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion();
    lampSpots.forEach(([x,z,yaw], i) => {
      m4.makeRotationY(yaw).setPosition(x,0,z);
      registerProp(x,z,.16,.16,7.4);
      poleInst.setMatrixAt(i,m4);
      lensInst.setMatrixAt(i,m4);
    });
    scene.add(poleInst,lensInst);
    W.lampSys={lensMat,positions:lampSpots,count:lampSpots.length};

    // 关键位置点光
    [[-77, 10, 34, 150, 70], [-77, 12, 1, 120, 60], [226, 9, 20, 120, 64],
      [-30, 9, -198, 110, 56], [90, 9, -198, 100, 52], [-296, 9, 120, 100, 52],
      [43, 7, -95, 50, 50], [9, 7, 20, 44, 50], [-30, 7, 156, 50, 50]]
      .forEach(([x, y, z, i0, dist]) => {
        const pl = new THREE.PointLight(0xffd8a8, 0, dist, 2);
        pl.position.set(x, y, z);
        pl.userData.i0 = i0;
        scene.add(pl);
        W.keyLights.push(pl);
      });

    // 长椅 / 垃圾桶 / 自行车
    const seatParts=[], wood=[0xa97e55,0xac8661,0xa37a53,0xb08a62,0xa5815e],frame=0x475350;
    function seatPart(x,y,z,w,h,d,color,tilt=0){
      const geo=new THREE.BoxGeometry(w,h,d);geo.rotateX(tilt);
      seatParts.push({geo,pos:new THREE.Vector3(x,y,z),color:new THREE.Color(color)});
    }
    for(let i=0;i<5;i++)seatPart(0,.462,-.215+i*.108,2.18,.053,.092,wood[i]);
    for(let i=0;i<3;i++)seatPart(0,.601+i*.113,-.250-i*.019,2.15,.088,.048,wood[4-i],-.15);
    for(const side of [-.82,.82]){
      seatPart(side,.048,.012,.18,.07,.50,frame);
      seatPart(side,.235,0,.085,.38,.12,frame);
      seatPart(side,.410,0,.115,.072,.57,frame);
      seatPart(side,.633,-.274,.072,.49,.060,frame,-.14);
      seatPart(side,.569,.150,.051,.23,.055,frame);
      seatPart(side,.691,-.031,.063,.043,.414,frame);
    }
    const benchGeo=mergeColored(seatParts);
    let benchSpots = [];
    for (let i = 0; i < 8; i++) benchSpots.push([-116 + i * 11, 46, 0]);
    for (let i = 0; i < 5; i++) benchSpots.push([canalX(-70 + i * 32) - 17, -70 + i * 32, -Math.PI / 2]);
    for (let i = 0; i < 5; i++) benchSpots.push([canalX(-60 + i * 32) + 17, -60 + i * 32, Math.PI / 2]);
    for (const x of [-32,-13,52]) {
      benchSpots.push([x,4.4,Math.PI],[x,-22.1,0]);
    }
    benchSpots.push([-124,-47.7,0],[-119.5,-47.7,0],[-66.1,-47.7,0],[-61.8,-47.7,0],
      [-14,-30,0],[60,60,0],[150,60,0],[40,120,0]);
    for(const [x,z] of [[101,-81],[137,-78]])
      benchSpots.push([x-2.05,z-2.9,0],[x+2.05,z-2.9,0]);
    AG.buildSeatingLawns(W,scene,benchSpots);
    benchSpots=benchSpots.filter(([x,z])=>clearOfBuildings(x,z,1.3) && clearOfRiver(x,z,1.8) && propFitsWalkway(x,z,1.1));
    const benchInst = new THREE.InstancedMesh(benchGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), benchSpots.length);
    benchInst.name='校园木条长椅';
    benchInst.castShadow=benchInst.receiveShadow=true;
    benchSpots.forEach(([x,z,ry,lift=0], i) => {
      const y=landscapeHeightAt(x,z)+lift;
      m4.compose(new THREE.Vector3(x,y,z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
      registerProp(x,z,1.1,.315,y+.91,ry,y);
      benchInst.setMatrixAt(i, m4);
    });
    scene.add(benchInst);

    const binGeo = mergeColored([
      { geo: new THREE.CylinderGeometry(0.36, 0.32, 1.05, 8), pos: new THREE.Vector3(0, 0.52, 0), color: new THREE.Color(0x36523f) },
      { geo: new THREE.CylinderGeometry(0.38, 0.38, 0.09, 8), pos: new THREE.Vector3(0, 1.09, 0), color: new THREE.Color(0x8d939b) }
    ]);
    const binSpots = [[-110, 46], [-42, 46], [-118, 14], [canalX(20) - 24, 30.5], [canalX(20) + 24, 30.5],
      [-30, -190], [90, -190], [-150, 130], [-60, 130], [40, 130], [110, 130], [-42, -22.5]].filter(([x,z])=>clearOfBuildings(x,z,.55) && clearOfRiver(x,z,.55) && propFitsWalkway(x,z,.39));
    const binInst = new THREE.InstancedMesh(binGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), binSpots.length);
    binInst.castShadow = false;
    binSpots.forEach(([x, z], i) => {
      m4.compose(new THREE.Vector3(x, 0, z), q0, new THREE.Vector3(1, 1, 1));
      registerProp(x,z,.355,.355,1.14);
      binInst.setMatrixAt(i, m4);
    });
    scene.add(binInst);

    // Paved bicycle bays sit beside the two lobbies with a clear approach down the centre.
    for (const x of [-153.25,-101.85]) {
      scene.add(groundPlane(10.7,5.6,M.path,x,145.75,.062));
      scene.add(groundPlane(10.7,.10,M.line,x,143.04,.075));
      for (const side of [-1,1]) scene.add(groundPlane(.10,5.4,M.line,x+side*5.25,145.75,.075));
    }
    const bikeGeo = mergeColored([
      { geo: new THREE.TorusGeometry(0.34, 0.035, 5, 12), pos: new THREE.Vector3(-0.55, 0.34, 0), color: new THREE.Color(0x1a1c20) },
      { geo: new THREE.TorusGeometry(0.34, 0.035, 5, 12), pos: new THREE.Vector3(0.55, 0.34, 0), color: new THREE.Color(0x1a1c20) },
      { geo: new THREE.BoxGeometry(1.1, 0.06, 0.06), pos: new THREE.Vector3(0, 0.62, 0), color: new THREE.Color(0x2f4a6a) },
      { geo: new THREE.BoxGeometry(0.06, 0.36, 0.06), pos: new THREE.Vector3(0.1, 0.5, 0), color: new THREE.Color(0x2f4a6a) }
    ]);
    const bikeInst = new THREE.InstancedMesh(bikeGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.4 }), 30);
    for (let i = 0; i < 30; i++) {
      const row = i < 15 ? 0 : 1;
      const bay=i%15;
      const x=bay<8?-157.8+bay*1.3:-105.75+(bay-8)*1.3;
      m4.compose(new THREE.Vector3(x, .066, 144.35 + row * 2.65),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 1.57 + U.rand(-0.15, 0.15), 0)),
        new THREE.Vector3(1, 1, 1));
      bikeInst.setMatrixAt(i, m4);
    }
    bikeInst.castShadow = false;
    scene.add(bikeInst);

    // 旗杆（中央广场）
    const flagGroup = new THREE.Group();
    flagGroup.add(U.cyl(0.14, 0.2, 22, M.metal, -77, 11, 26, flagGroup, 10));
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), M.metal);
    knob.position.set(-77, 22.2, 26);
    flagGroup.add(knob);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 4.9, 16, 10), new THREE.MeshStandardMaterial({
      color: 0xd42a2a, roughness: 0.85, side: THREE.DoubleSide
    }));
    flag.position.set(-73.3, 19.2, 26);
    flagGroup.add(flag);
    scene.add(flagGroup);
    W.flags.push(flag);

    // 道旗（1 号门内主路）
    const banners = ['爱国', '勤学', '务实', '奋进'];
    const bannerGroup = new THREE.Group();
    banners.forEach((txt, i) => {
      const tex = U.tex(128, 320, (x, w, h) => {
        x.fillStyle = '#1f4f8a';
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#eef4fb';
        x.font = '700 92px "Microsoft YaHei","PingFang SC",sans-serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        const chars = txt.split('');
        chars.forEach((ch, k) => { x.fillText(ch, w / 2, h * (k + 0.5) / chars.length); });
      });
      const mat = new THREE.MeshStandardMaterial({
        map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25,
        roughness: 0.85, side: THREE.DoubleSide
      });
      for (const s of [-1, 1]) {
        const z = 20 + s * 9;
        const x = 196 - i * 14;
        U.cyl(0.055, 0.055, 5.2, M.metal, x, 2.6, z, bannerGroup, 6);
        const b = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.7), mat);
        b.position.set(x, 3.6, z + (s > 0 ? 0.02 : -0.02));
        bannerGroup.add(b);
      }
    });
    scene.add(bannerGroup);

    // 校园导视牌
    const signposts = [[-77, 28.7, 0], [-100, -30, 0], [canalX(20) + 23.5, 29.3, 0],
      [canalX(156) + 23.5, 163.2, 0], [-30, -186, 0], [90, -186, 0], [200, 30, 0], [-190, 29, 0]];
    signposts.forEach(([x, z]) => {
      const sg = new THREE.Group();
      sg.position.set(x, 0, z);
      sg.add(U.cyl(0.09, 0.09, 3.0, M.frame, 0, 1.5, 0, sg, 8));
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), new THREE.MeshStandardMaterial({
        map: signTex('校园导视', 'CAMPUS GUIDE', { color: '#eaf2fa', size: 90, subSize: 28, bg: '#1b3a5c' }),
        roughness: 0.7, side: THREE.DoubleSide, emissive: 0xffffff,
        emissiveIntensity: 0.3, transparent: false
      }));
      panel.position.set(0, 2.4, 0.06);
      sg.add(panel);
      scene.add(sg);
    });

    W.furniture = flagGroup;
  }

  // An irradiance map lets the lamp footprints follow the material of the ground
  // (stone, lawn or asphalt) and the slope of a bridge without extra point lights.

  // Cast-iron curb inlets sit flush with the carriageway, upstream of the
  // crossings. Keep them off bridge decks, where the drainage detail differs.
  function buildCurbInlets(scene) {
    const sites=[];
    for(const z of ROADS){
      const bridge=W.bridges.find(b=>b.z===z),offset=(z===20?7.5:6)-.33;
      for(const x of [-183,-135,-76,-20,64,114,182,201]){
        if(Math.abs(x-bridge.x)<bridge.halfSpan+4)continue;
        for(const side of [-1,1]) sites.push([x,z+side*offset,0]);
      }
    }
    for(const x of [-200,166,215]){
      const offset=(x===166?5:6)-.33;
      for(const z of [-78,-34,2,51,80,123,141]){
        for(const side of [-1,1])sites.push([x+side*offset,z,Math.PI/2]);
      }
    }
    const parts=[];
    function bar(x,y,z,w,h,d,colour){
      parts.push({geo:new THREE.BoxGeometry(w,h,d),pos:new THREE.Vector3(x,y,z),color:new THREE.Color(colour)});
    }
    bar(0,.006,0,.95,.012,.39,0x393e3e);
    for(const side of [-1,1]){
      bar(0,.017,side*.185,.95,.016,.027,0x6c7371);
      bar(side*.466,.017,0,.026,.016,.35,0x626866);
    }
    for(let j=-6;j<=6;j++)bar(j*.070,.017,0,.027,.016,.35,0x69716d);
    bar(0,.015,0,.9,.012,.015,0x585e59);
    const geometry=mergeColored(parts);parts.forEach(p=>p.geo.dispose());
    const metal=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.65});
    metal.onBeforeCompile=shader=>AG.Surfaces.snowCaps(shader);
    const mesh=new THREE.InstancedMesh(geometry,metal,sites.length),matrix=new THREE.Matrix4();
    sites.forEach(([x,z,yaw],i)=>mesh.setMatrixAt(i,matrix.makeRotationY(yaw).setPosition(x,.041,z)));
    mesh.name='道路边沟 · 雨水篦';mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
  }
  function buildPavementLighting() {
    W.wetReflections={wetPower:{value:null},powerFace:{value:new THREE.Vector4()},
      wetLibrary:W.riverUniforms.poolElevation,libraryFace:W.riverUniforms.poolFacade,wetMirror:{value:0}};
    const streetLevel={value:0}, xmin=-432, zmin=-224, width=704, depth=480;
    const irradiance=U.tex(704,480,(ctx)=>{
      ctx.fillStyle='#000';ctx.fillRect(0,0,width,depth);
      ctx.globalCompositeOperation='lighter';
      function spread(x,z,rx,rz,angle,rgb,brightness) {
        ctx.save();ctx.translate(x-xmin,z-zmin);ctx.rotate(angle);ctx.scale(rx,rz);
        const g=ctx.createRadialGradient(0,0,0,0,0,1);
        for(const [at,intensity] of [[0,1],[.24,.83],[.52,.38],[.78,.09],[1,0]])
          g.addColorStop(at,'rgba('+rgb+','+brightness*intensity+')');
        ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
      }
      for(const x of [-86.18,-69.82])for(const z of [-205.95,-198.4])spread(x,z,3.25,3.65,0,'255,208,142',.60);
      for(const x of [-91.22,-66.35])spread(x,-210,5.1,3.6,0,'255,203,143',.66);
      for(const [x,z,yaw] of W.lampSys.positions) {
        spread(x+3.8*Math.cos(yaw),z-3.8*Math.sin(yaw),12,15,-yaw,'255,186,108',.86);
      }
      for(const [x,z] of W.walkLanterns) spread(x,z,3.9,4.7,0,'255,187,105',.79);
      for(const [x,z,angle] of W.bankLighting.fixtures) spread(x,z,4.2,6.0,angle,'255,169,82',.76);
      for(const b of W.bridges) for(const side of [-1,1])
        spread(b.x,b.z+side*(b.halfWidth-.65),b.halfDeck+2.4,2.7,0,'255,183,101',.65);
      for(const x of [-200,166])for(const dx of [-7.8,0,7.8])
        spread(x+dx,190,6.3,5.6,0,'255,203,145',.88);
      for(const z of [-3.6,20,43.6])spread(237.5,z,8.0,5.8,0,'255,207,152',.78);
      for(const stop of W.busStops) spread(stop.x,stop.z,7.3,5.4,-stop.angle,'203,227,240',.83);
      // Existing floodlight towers aim down onto the perimeter of the running track.
      const t=W.track;
      for(const sx of [-1,1]) for(const sz of [-1,1])
        spread(t.cx+sx*(t.rx-5),t.cz+sz*(t.rz-14),20,26,0,'202,220,239',.71);
    },{linear:true});
    W.streetIrradiance=irradiance;
    W.lampSys.streetLevel=streetLevel;
    const surfaces=[M.grass,M.path,M.road,M.brickPath,M.plaza,M.stone,M.line,W.bankLighting.deckMat,...W.outdoorSurfaces.keys()];
    for(const material of surfaces) {
      const groundType=W.outdoorSurfaces.get(material) || (material===M.grass?'turf':material===M.road?'asphalt':
        [M.path,M.plaza,M.brickPath,W.bankLighting.deckMat].includes(material)?'paving':'fixture');
      material.customProgramCacheKey=()=>'campus-street-'+groundType;
      material.onBeforeCompile=shader=>{
        shader.uniforms.streetIrradiance={value:irradiance};
        shader.uniforms.streetLevel=streetLevel;
        shader.vertexShader='varying vec3 streetPos;\n'+shader.vertexShader.replace('#include <project_vertex>',[
          'vec4 streetVertex=vec4(transformed,1.);',
          '#ifdef USE_INSTANCING','streetVertex=instanceMatrix*streetVertex;','#endif',
          'streetPos=(modelMatrix*streetVertex).xyz;','#include <project_vertex>'].join('\n'));
        shader.fragmentShader='varying vec3 streetPos; uniform sampler2D streetIrradiance; uniform float streetLevel;\n'+
          shader.fragmentShader.replace('#include <lights_fragment_end>',[
            '#include <lights_fragment_end>',
            'if(streetLevel>.001 && streetPos.y<6.){',
            'vec2 at=(streetPos.xz+vec2(432.,224.))/vec2(704.,480.);',
            'vec3 light=texture2D(streetIrradiance,vec2(at.x,1.-at.y)).rgb;',
            'reflectedLight.indirectDiffuse+=diffuseColor.rgb*light*(1.-smoothstep(1.8,6.,streetPos.y))*streetLevel*1.45;',
            '}'].join('\n'));
        if(groundType!=='fixture') AG.Surfaces.outdoorShader(shader,groundType);
      };
    }
  }

  /* ------------------------------------------------------------
     场景细腻化：人行道 / 斑马线 / 河岸芦苇与石组 / 花箱 / 雕塑
     ------------------------------------------------------------ */
  function buildRefine(scene) {
    const g = new THREE.Group();

    // Each sidewalk curves onto a bridge approach, with a clear space over open water.
    for (const z of ROADS) {
      const b=W.bridges.find(bridge=>bridge.z===z);
      for (const side of [-1,1]) {
        const edge=z+side*(z===20?9.15:7.7), deckZ=z+side*(b.halfWidth-1.1);
        for (const [start,direction] of [[-207.7,-1],[222.7,1]]) {
          const junction=b.x+direction*(b.halfSpan+4.6), toe=b.x+direction*b.halfSpan;
          const via=[[start,edge]];
          via.push([junction,edge]);
          for(let i=1;i<via.length;i++) {
            const [ax,az]=via[i-1],[bx,bz]=via[i];
            const s=W.gate2Street;
            if(az===bz && ax>s.east && bx<s.west){
              pavedWalk(g,ax,az,s.east,bz,2.6,'sidewalk',.061);
              crossGate2Street(g,bz);
              pavedWalk(g,s.west,az,bx,bz,2.6,'sidewalk',.061);
            } else pavedWalk(g,ax,az,bx,bz,az===edge&&bz===edge?2.6:1.7,'sidewalk',.061);
          }
          pavedWalk(g,junction,edge,toe,deckZ,2.6,'sidewalk',0.062);
        }
        publishWalk(b.x-b.halfSpan,deckZ,b.x+b.halfSpan,deckZ,1.7,'bridge');
      }
    }
    for (const x of [-207.7,-192.3,207.3,222.7]) pavedWalk(g,x,-102.7,x,163.7,2.65,'sidewalk');
    const academicBridge=W.bridges.find(b=>b.z===-40);
    publishWalk(academicBridge.x-academicBridge.halfSpan,-40,academicBridge.x+academicBridge.halfSpan,-40,3.8,'bridge');
    // Island refuge and frontage stops on the November 2026 staff bus route.
    W.busStops = [
      {x:-192.3,z:64,name:'操场与一教之间',side:1},
      {x:-34,z:-87.3,name:'学术楼 · 泰山石',side:0},
      {x:207.3,z:-28,name:'文科学部楼前',side:-1}
    ];
    AG.Transit.buildShelters(g, W.busStops);
    // 沿路口的斑马线（每条横路两端 + 中央广场两侧）
    const zebraSpots = [];
    ROADS.forEach((z) => {
      for (const x of [-RING.x + 14, RING.x - 14, -56, 40]) {
        zebraSpots.push([x, z]);
      }
    });
    const zGeo = new THREE.BoxGeometry(1.9, 0.02, 0.62);
    const zInst = new THREE.InstancedMesh(zGeo, M.line, zebraSpots.length * 6);
    const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion();
    let zi = 0;
    zebraSpots.forEach(([x, z]) => {
      for (let i = 0; i < 6; i++) {
        m4.compose(new THREE.Vector3(x, 0.05, z - 4.6 + i * 1.85), q0, new THREE.Vector3(1, 1, 1));
        zInst.setMatrixAt(zi++, m4);
      }
    });
    zInst.count = zi;
    scene.add(zInst);

    // 河岸芦苇 + 石组
    const reedGeo=new THREE.BufferGeometry(),blades=[],colours=[],bladeIndices=[],leafRand=U.rng(913);
    for(let i=0;i<15;i++){
      const a=i*2.39996,c=Math.cos(a),s=Math.sin(a),r=.12+leafRand()*.28,h=.47+leafRand()*.62;
      const first=blades.length/3,w=.033+leafRand()*.016;
      blades.push(c*r-s*w,0,s*r+c*w,c*r+s*w,0,s*r-c*w,
        c*(r+.13)-s*w*.55,h*.64,s*(r+.13)+c*w*.55,c*(r+.13)+s*w*.55,h*.64,s*(r+.13)-c*w*.55,
        c*(r+.27),h,s*(r+.27));
      for(const tone of [.40,.43,.71,.74,.85])colours.push(tone*.68,tone*.72,tone*.31);
      bladeIndices.push(first,first+1,first+2,first+1,first+3,first+2,first+2,first+3,first+4);
    }
    reedGeo.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));
    reedGeo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
    reedGeo.setIndex(bladeIndices);reedGeo.computeVertexNormals();
    const reedMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.96});
    reedMat.onBeforeCompile=shader=>{
      shader.uniforms.reedTime=W.riverUniforms.riverTime;
      shader.uniforms.reedWind=W.riverUniforms.riverWind;
      shader.vertexShader='uniform float reedTime,reedWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 bank=instanceMatrix[3].xz;
        float tip=position.y*position.y;
        float breeze=sin(dot(bank,vec2(.17,.29))-reedTime*1.55)+.38*sin(bank.y*.76-reedTime*2.21);
        transformed.xz+=tip*vec2(.072,.043)*breeze*(.31+reedWind);
      `);
    };
    const reedCount = 190;
    const reedInst = new THREE.InstancedMesh(reedGeo, reedMat, reedCount);
    const rockGeo = new THREE.DodecahedronGeometry(0.9, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x8b8880, roughness: 0.95 });
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, 90);
    const rnd = U.rng(909);
    let ri = 0, rki = 0;
    for (let i = 0; i < reedCount; i++) {
      const t = rnd();
      const z = CAN.z0 + (CAN.z1 - CAN.z0) * t;
      const s = i % 2 ? 1 : -1;
      const off = s * (CAN.w/2-.32-rnd()*.68);
      const x = canalX(z) + Math.cos(CAN_A) * off;
      const zz = z - Math.sin(CAN_A) * off;
      if(Math.sin(zz*.20+s)<-.22 || zz>-27 && zz<16 || W.bridges.some(b=>Math.abs(zz-b.z)<b.halfWidth+2))continue;
      m4.compose(new THREE.Vector3(x,.05,zz),q0,new THREE.Vector3(.82+rnd()*.58,.7+rnd()*.55,.82+rnd()*.58));
      reedInst.setMatrixAt(ri++, m4);
    }
    reedInst.count = ri;
    for (let i = 0; i < 90; i++) {
      const t = rnd();
      const z = CAN.z0 + (CAN.z1 - CAN.z0) * t;
      const s = i % 2 ? 1 : -1;
      const off = s*(CAN.w/2-.22-rnd()*.42);
      const x = canalX(z) + Math.cos(CAN_A) * off;
      const zz = z - Math.sin(CAN_A) * off;
      if (W.bridges.some(b => Math.abs(zz-b.z) < b.halfWidth + 0.9)) continue;
      if(zz>-54 && zz<45)continue;
      const sc = 0.26 + rnd() * 0.38;
      m4.compose(new THREE.Vector3(x, 0.16, zz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(), rnd() * 6.28, rnd())),
        new THREE.Vector3(sc * 1.3, sc * 0.7, sc));
      rockInst.setMatrixAt(rki++, m4);
    }
    rockInst.count = rki;
    reedInst.castShadow = false;
    rockInst.castShadow = false;
    scene.add(reedInst, rockInst);

    // 花箱（广场与路口）
    const planterGeo = mergeColored([
      { geo: new THREE.BoxGeometry(2.4, 0.75, 0.9), pos: new THREE.Vector3(0, 0.38, 0), color: new THREE.Color(0x9a958a) },
      { geo: new THREE.BoxGeometry(2.1, 0.28, 0.66), pos: new THREE.Vector3(0, 0.78, 0), color: new THREE.Color(0x4d7a3c) }
    ]);
    let planterSpots = [];
    for (const x of [-35,-21,-7,49,61]) planterSpots.push([x, -23.4]);
    for (const x of [-35,-21,-7,49,61]) planterSpots.push([x, 5.3]);
    for (let i = 0; i < 6; i++) planterSpots.push([-30 + i * 12, 132]);
    for (let i = 0; i < 5; i++) planterSpots.push([-120 + i * 30, 42]);
    planterSpots=planterSpots.filter(([x,z])=>clearOfRiver(x,z,2.6) && propFitsWalkway(x,z,1.25));
    const pInst = new THREE.InstancedMesh(planterGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), planterSpots.length);
    planterSpots.forEach(([x, z], i) => {
      m4.compose(new THREE.Vector3(x, 0, z), q0, new THREE.Vector3(1, 1, 1));
      registerProp(x,z,1.2,.45,.94);
      pInst.setMatrixAt(i, m4);
    });
    pInst.castShadow = true;
    scene.add(pInst);

    // 校园照片中的四叶橙色风车位于图文中心前；以折弯曲面表现叶片。
    const sculpture = new THREE.Group();
    sculpture.name = '图文中心前风车';
    sculpture.position.set(-48.7,0,-18.7);
    sculpture.rotation.y = Math.PI * 0.5;
    const steel = new THREE.MeshStandardMaterial({color:0xb9c3c7, metalness:0.65, roughness:0.34});
    U.cyl(0.29,0.33,0.19,steel,0,0.19,0,sculpture,12);
    U.cyl(0.10,0.17,6.7,steel,0,3.52,0,sculpture,12);
    const positions = [], indices = [];
    const across=6, along=12, radius=2.05;
    for (let j=0;j<=along;j++) {
      const t=j/along;
      const breadth=0.026 + 0.47*Math.pow(Math.sin(Math.PI*t),0.82);
      const curve = -0.44*(1-t) + 0.48*t*t;
      for (let k=0;k<=across;k++) {
        const u=2*k/across-1;
        const twist=1.26*(1-t) - 0.75*t;
        positions.push(radius*(curve*t + u*breadth*Math.cos(twist)), radius*(0.038+0.962*t),
          radius*(0.24*Math.sin(Math.PI*t) + u*breadth*Math.sin(twist) + 0.11*(1-u*u)*Math.sin(2*Math.PI*t)));
        if (j<along && k<across) {
          const n=j*(across+1)+k;
          indices.push(n,n+1,n+across+1, n+1,n+across+2,n+across+1);
        }
      }
    }
    const bladeGeo=new THREE.BufferGeometry();
    bladeGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    bladeGeo.setIndex(indices); bladeGeo.computeVertexNormals();
    const enamel=new THREE.MeshStandardMaterial({color:0xff742d, emissive:0x6c2008, emissiveIntensity:0.16, metalness:0.06,roughness:0.53,side:THREE.DoubleSide});
    for (let i=0;i<4;i++) {
      const blade=new THREE.Mesh(bladeGeo,enamel);
      blade.position.set(0,6.66,0.19); blade.rotation.z=0.91+i*Math.PI/2;
      blade.castShadow=true; blade.receiveShadow=true;
      sculpture.add(blade);
    }
    const hub=U.cyl(0.15,0.19,0.32,steel,0,6.66,0.22,sculpture,12);
    hub.rotation.x=Math.PI/2;
    W.colliders.push({x:sculpture.position.x,z:sculpture.position.z,hw:0.23,hd:0.23,h:6.85});
    W.pinwheel = { x:sculpture.position.x, y:6.66, z:sculpture.position.z };
    scene.add(sculpture);
    W.labels.push({ name: '中央广场', x: -77, y: 5, z: 38, sub: 'CENTRAL PLAZA' });

    scene.add(g);
  }

  W.addInteract = function (mesh, label, action) {
    if (!mesh) return;
    mesh.userData = mesh.userData || {};
    mesh.userData.interact = { label: label, action: action };
    W.interactables.push(mesh);
  };

W.build = function (scene, sky) {
    makeMaterials();
    W.scene = scene;
    W.sky = sky;
    W.M = M;
    W.fn = {
      facadeMat: facadeMat, signTex: signTex, addSign: addSign,
      building: building, block: block, groundPlane: groundPlane, road: road,
      mergeColored: mergeColored, STYLE: STYLE, det: det
    };
    buildGround(scene);
    buildGate(scene);
    buildEnergy(scene);
    buildRefine(scene);

    // 建筑模型由 35-buildings.js 提供。
    if (AG.Buildings && AG.Buildings.buildAll) AG.Buildings.buildAll(W, M);
    AG.FoodBridge.build(W, scene);
    buildStreetFurniture(scene);
    buildCurbInlets(scene);
    buildPavementLighting();

    // 每栋楼外的铺地将门厅接到院落；铺装高度低于道路及门廊。
    const apron = M.path;
    Object.values(W.bld || {}).forEach(b => {
      if (b.w && b.d) scene.add(groundPlane(b.w + 4, b.d + 4, apron, b.x, b.z, 0.018));
    });
    buildVegetation(scene);
    if (W.buildFacadePanoramas) W.buildFacadePanoramas();

    // 建筑细部实例化（檐口 / 屋面设备 / 空调 / 阳台）
    buildDetails(scene);

    // 围墙
    W.addBorderWalls();
    return W;
  };

  W.addBorderWalls = function () {
    const iron=0x4f5e55, cap=0xc0bcae, stone=0xa69f90;
    const parts=[], panels=[], uv=[];
    const texture=U.tex(256,128,(ctx,w,h)=>{
      ctx.clearRect(0,0,w,h);
      for(let i=0;i<10;i++){
        const x=(i+.5)*w/10;
        ctx.fillStyle='#505f55';ctx.fillRect(x-2.25,7,4.5,h-7);
        ctx.fillStyle='#a0aa98';ctx.fillRect(x-2.25,9,1.2,h-9);
        ctx.fillStyle='#606c60';ctx.beginPath();ctx.moveTo(x-2.25,8);ctx.lineTo(x,3);ctx.lineTo(x+2.25,8);ctx.fill();
      }
    });
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
    const panelMat=new THREE.MeshStandardMaterial({map:texture,alphaTest:.32,side:THREE.DoubleSide,roughness:.76,metalness:.20});
    const ironwork=new THREE.Group();ironwork.name='校园周界栏杆';
    function span(x1,z1,x2,z2){
      const dx=x2-x1,dz=z2-z1,length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length;
      const yaw=-Math.atan2(dz,dx),n=Math.max(1,Math.round(length/3.35)),pitch=length/n;
      const box=(t,y,w,h,d,color)=>parts.push({x:x1+ux*t,z:z1+uz*t,y,w,h,d,color,yaw});
      box(length/2,.145,length,.29,.31,stone);
      box(length/2,.302,length,.07,.37,cap);
      for (const y of [.53,1.48]) box(length/2,y,length,.063,.075,iron);
      for(let i=0;i<=n;i++){
        const t=i*pitch, pier=i===0||i===n||i%5===0;
        if(pier){
          box(t,1.00,.38,2,.40,stone);box(t,1.98,.47,.13,.47,cap);
          box(t,.22,.46,.40,.46,stone);box(t,1.67,.40,.065,.42,cap);
        }else box(t,.98,.082,1.36,.082,iron);
        if(i===n)continue;
        const s=t+.04,e=(i+1)*pitch-.04;
        const ax=x1+ux*s,az=z1+uz*s,bx=x1+ux*e,bz=z1+uz*e;
        panels.push(ax,.33,az,bx,.33,bz,bx,1.71,bz,ax,.33,az,bx,1.71,bz,ax,1.71,az);
        uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
      }
    }
    // Follow the campus boundary. The four marked entrances and both river mouths remain open.
    for(const [start,end] of [[-278,-95.54],[-63.64,canalX(-210)-12],[canalX(-210)+12,240]])span(start,-210,end,-210);
    for(const [start,end] of [[-210,-15.7],[55.7,190]])span(240,start,240,end);
    for(const [start,end] of [[-184,canalX(190)-12],[canalX(190)+12,151],[181,240]])span(start,190,end,190);
    span(-278,-210,-417,245);span(-417,245,-208,245);span(-208,245,-203.5,218);span(-203.5,218,-206.8,206);
    span(-206.8,206,-215.8,197);span(-215.8,197,-215.8,190);
    const stonework=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
      new THREE.MeshStandardMaterial({roughness:.86}),parts.length);
    const t=new THREE.Object3D(),tint=new THREE.Color();
    parts.forEach((v,i)=>{
      t.position.set(v.x,v.y,v.z);t.rotation.y=v.yaw;t.scale.set(v.w,v.h,v.d);t.updateMatrix();
      stonework.setMatrixAt(i,t.matrix);stonework.setColorAt(i,tint.setHex(v.color));
    });
    stonework.castShadow=stonework.receiveShadow=true;ironwork.add(stonework);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(panels,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,panelMat);mesh.receiveShadow=true;ironwork.add(mesh);
    W.scene.add(ironwork);
  };

  W.setSeason = function (season) {
    if(W.riverCaptures?.length && W.riverSeason!==season){
      for(const target of W.riverCaptures) target.dispose();
      W.riverCaptures.length=0;
      W.riverUniforms.westBank.value=null;W.riverUniforms.eastBank.value=null;
    }
    W.riverSeason=season;
    const lawnCol = { spring: 0x76a05c, summer: 0x66934f, autumn: 0x8f7f4a, winter: 0x84907a }[season];
    W.hedgeSeasonColor.setHex(lawnCol);
    if(W.borderGrasses)W.borderGrasses.color.setHex(({spring:0xedffe0,summer:0xffffff,autumn:0xe6c491,winter:0xc6bf9e})[season]);
    // 树冠随季节变…
    const treeCol = {
      spring: [0.21, 0.42, 0.68], summer: [0.25, 0.48, 0.55], autumn: [0.10, 0.51, 0.58], winter: [0.26, 0.12, 0.51]
    }[season];
    W.trees.forEach((t) => {
      if (!t.inst.instanceColor) return;
      const c = new THREE.Color();
      for (let i = 0; i < t.count; i++) {
        const k = 0.88 + (i % 7) * 0.035;
        if (t.kind === 'cherry') {
          if (season === 'spring') c.setHSL(0.96, 0.42, 0.74);
          else if (season === 'winter') c.setHSL(0.45, 0.05, 0.42);
          else c.setHSL(0.3, 0.42, 0.46 * k);
        } else {
          if (t.kind === 'pine') c.setHSL(0.28, 0.36, (season === 'winter' ? 0.43 : 0.49) * k);
          else c.setHSL(treeCol[0], treeCol[1], treeCol[2] * k);
        }
        t.inst.setColorAt(i, c);
      }
      t.inst.instanceColor.needsUpdate = true;
    });
  };

  W.setWeather = function (weather) {
    // Surface response follows precipitation in update(), including drying after a shower.
    if (Object.hasOwn(AG.weatherNames,weather)) AG.state.weather = weather;
  };

  const nightMaterials=new Map();
  W.addNightMaterial=function(material, peak=1, day=0) {
    material.emissiveIntensity=day;
    nightMaterials.set(material,{peak,day});
    return material;
  };

  W.update = function (dt, t) {
    AG.campusFacades.update(AG.app.camera);
    AG.Surfaces.updateWeather(dt,t,AG.state);

    W._t += dt;
    const nf = W.sky ? W.sky.night : 1;


    M.lawn.color.copy(W.hedgeSeasonColor).multiplyScalar(1-.48*nf);
    const on = AG.state.neon ? U.smoothstep(0.3, 0.72, nf) : 0;
    if (W.lampSys) {
      W.lampSys.lensMat.emissiveIntensity=on*3.0;
      W.lampSys.streetLevel.value=on;
    }
    W.keyLights.forEach((pl) => { pl.intensity = (pl.userData.i0 || 30) * on; });

    if (W.gateLamps) {
      W.gateLamps.forEach((m) => { m.emissiveIntensity = on * 3.1; });
    }

    const lit = AG.state.neon ? 0.03 + nf * 0.88 : 0;
    for (const [mat,level] of nightMaterials) {
      mat.emissiveIntensity=AG.state.neon ? U.lerp(level.day,level.peak,on) : 0;
    }
    W.facades.forEach((m) => { m.emissiveIntensity = lit; });
    W.signs.forEach((m) => { m.emissiveIntensity = AG.state.neon ? 0.35 + nf * 0.95 : 0; });

    if (W.foliageWind && AG.Weather.wind) {
      W.foliageWind.time.value=t;
      W.foliageWind.direction.value.copy(AG.Weather.wind);
      if(AG.Weather.reducedMotion?.matches) W.foliageWind.direction.value.multiplyScalar(.22);
    }
    const wind=AG.Weather.wind ? U.clamp(AG.Weather.wind.length()/6.5,0,1) : .2;
    (W.turbines || []).forEach((rotor) => {
      rotor.rotation.z += dt * (rotor.userData.spin || 0.5) * (.55+wind*1.55);
    });

    W.flags.forEach((f) => {
      const pos = f.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        const free=U.clamp((x+3.7)/7.4,0,1);
        pos.setZ(i,free*(Math.sin(x*1.12-t*(2.2+wind*2.0))*(.20+wind*.68)+Math.sin(y*1.3-x*.8+t*3.2)*(.08+wind*.14)));
      }
      pos.needsUpdate = true;
      f.geometry.computeVertexNormals();
    });

    if (W.water) {
      // Reuse the render targets across frames. Recapture the same facades when
      // windows switch on or the lamps go out, including a saved nighttime start.
      const reflectionPhase=nf<.38?0:(nf<.76?1:3)+(AG.state.neon?1:0);
      if (AG.app.renderer && W.bld.A0 && AG.state.reflection && W.poolPhase!==reflectionPhase) {
        W.poolPhase=reflectionPhase;
        preparePoolReflection(AG.app.renderer, W.bld.A0);
      }
      W.wetReflections.wetMirror.value=AG.state.reflection?1:0;
      if(AG.state.reflection && AG.Surfaces.wetness.value>.10 && W.wetPowerPhase!==reflectionPhase){
        W.wetPowerPhase=reflectionPhase;
        captureWetPower(AG.app.renderer);
      }
      W.riverUniforms.poolReflection.value=AG.state.reflection ? .68-.13*nf : 0;
      W.water.bumpMap.offset.x = (W._t * 0.013) % 1;
      const day = 1 - nf;
      if(AG.state.reflection && (!W.riverCaptures.length || W.bankPhase!==W.poolPhase) && AG.app.renderer && W.bld.A0){
        W.bankPhase=W.poolPhase;
        captureRiverBanks(AG.app.renderer);
      }
      W.riverUniforms.riverTime.value=W._t;
      W.riverUniforms.riverWind.value=wind;
      W.riverUniforms.bankStrength.value=AG.state.reflection ? 0.79 : 0;
      W.riverUniforms.riverDusk.value=nf;
      W.riverUniforms.bridgeLightLevel.value=on;
      if(W.bridgeLightMat) W.bridgeLightMat.emissiveIntensity=on*2.35;
      W.water.color.setRGB(
        U.lerp(0.037, 0.075, day),
        U.lerp(0.062, 0.149, day),
        U.lerp(0.079, 0.121, day)
      );
      W.water.envMapIntensity = AG.state.reflection ? (.45+day*.75)*(1-.19*AG.Surfaces.rainfall.value) : 0;
    }
  };

  W.M = M;
  W.CB = CB;
  W.RING = RING;
  AG.World = W;
})(window.AG);
