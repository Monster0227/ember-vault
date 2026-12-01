/* ============================================================
   36 · interiors — 楼内建模 / 楼层剖切 / 房间资料
   根据 35-buildings.js 的楼内程序（W.program）逐层生成：
   楼板 · 走廊 · 房间隔墙 · 门洞 · 楼梯 · 电梯 · 家具 · 灯带
   详细楼层按饰面合批，展开全楼时使用简化剖面。
   ============================================================ */
(function (AG) {
  'use strict';
  const U = AG.U;
  const EXPLODE = 4.4;   // 全楼模式：层间展开高度（米）

  const I = {
    root: null,
    cache: {},        // code -> { bld, plan, fh, floors: [], shell, corridorZ }
    active: null,     // { code, floor, all, floors }
    built: 0,
    rooms: 0
  };
  AG.Interiors = I;

  /* ---------------- 调色板 ---------------- */
  const C = {
    slab: 0x8d959c, slabEdge: 0x6f777e,
    wall: 0xe4e0d6, wallIn: 0xdfd9cd, corrWall: 0xdcd6ca,
    corr: 0x7d878e, door: 0x4f4a42,
    lift: 0x5d646b, stair: 0x9aa0a6, stairRail: 0x4a5058,
    glass: 0x7fb0c8, white: 0xd8dde2, frame: 0x424850,
    desk: 0x8d6238, deskDark: 0x6b492a, seat: 0x2f5f70,
    bed: 0xc9d1d7, bedHead: 0x7d858c, ward: 0x8a663f,
    bench: 0x6f757c, rack: 0x7d6344, stone: 0xb9b4a6,
    counter: 0x8a6238, sofa: 0x46586a,
    courtB: 0x8e3f30, courtG: 0x2a6b4c, line: 0xe8e4da,
    turf: 0x3e6339, equip: 0x4a5158
  };

  /* ---------------- 材质 ---------------- */
  const MAT = {
    solid: new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.86, metalness: 0
    }),
    glow: new THREE.MeshBasicMaterial({ vertexColors:true, toneMapped:false, side:THREE.DoubleSide }),
    shell: new THREE.MeshStandardMaterial({
      color: 0xdfeaf2, transparent: true, opacity: 0.026, roughness: 0.35,
      metalness: 0.2, depthWrite: false, side: THREE.DoubleSide
    }),
    edge: new THREE.LineBasicMaterial({ color: 0x86b4cb, transparent: true, opacity: 0.2 }),
    hit: new THREE.MeshBasicMaterial({ visible: false })
  };

  // All coordinates in the finish maps are measured in metres. One shared map per
  // finish keeps the grain, tile joints and carpet pile at the same scale in every building.
  const finishCache = new Map();
  let clockMap,clockMinute=-1;
  I.syncClock=function(hour){
    const minute=Math.floor(hour*60)%1440;
    if(!clockMap || minute===clockMinute)return;
    clockMinute=minute;
    const ctx=clockMap.image.getContext('2d'),size=128,c=size/2;
    ctx.fillStyle='#e9e6d7';ctx.fillRect(0,0,size,size);
    ctx.save();ctx.translate(c,c);
    for(let n=0;n<60;n++){
      ctx.save();ctx.rotate(n*Math.PI/30);ctx.fillStyle=n%5?'#aaa99a':'#485456';
      ctx.fillRect(n%5?-.65:-1.8,-57,n%5?1.3:3.6,n%5?3:7);ctx.restore();
    }
    ctx.fillStyle='#46534f';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 14px Arial';
    for(const [n,x,y] of [['12',0,-41],['3',41,0],['6',0,41],['9',-41,0]])ctx.fillText(n,x,y);
    function hand(angle,length,width,color){
      ctx.save();ctx.rotate(angle);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(0,5);ctx.lineTo(0,-length);ctx.stroke();ctx.restore();
    }
    hand(minute*Math.PI/360,26,4.4,'#495558');
    hand(minute*Math.PI/30,41,2.8,'#945f49');
    ctx.beginPath();ctx.arc(0,0,3.2,0,Math.PI*2);ctx.fillStyle='#4a5655';ctx.fill();ctx.restore();
    clockMap.needsUpdate=true;
  };
  function finishMap(name) {
    const size = 256, random = U.rng(506 + name.charCodeAt(0));
    const canvas = U.canvas(size, size, (ctx) => {
      const image = ctx.createImageData(size, size), data = image.data;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        let grey = 232 + random() * 12;
        if (name === 'fabric') {
          grey = 218 + (x % 6 < 3 ? 6 : -6) + (y % 5 < 3 ? 5 : -5) + random() * 12;
        } else if (name === 'tile' || name === 'glazetile') {
          const wall=name==='glazetile',tileX=wall?64:128,tileY=wall?32:128;
          const offset=wall && Math.floor(y/tileY)%2 ? tileX/2 : 0;
          const tx=(x+offset)%tileX,ty=y%tileY;
          const variant=(Math.floor((x+offset)/tileX)*11+Math.floor(y/tileY)*7)%5;
          const edge=Math.min(tx,ty,tileX-1-tx,tileY-1-ty);
          grey=edge===0?(wall?171:169):edge===1?(tx===1 || ty===1?242:217):234+variant*2+random()*5;
        } else if(name==='slats'){
          const u=x%16;
          grey=u<4?110+random()*6:u===4?159:u>13?191+random()*4:223+Math.sin((x+y*.019)*1.31)*5+random()*7;
        } else if (name === 'ceiling') {
          const edge = Math.min(x, y, size - 1 - x, size - 1 - y);
          if (edge < (name === 'ceiling' ? 2 : 1)) grey = name === 'ceiling' ? 146 : 173;
          if (name === 'ceiling' && random() < 0.044) grey -= 32;
        } else if (name === 'paint') {
          grey = 244 + random() * 7;
        }
        const i = (y * size + x) * 4;
        data[i] = data[i+1] = data[i+2] = grey;
        data[i+3] = 255;
      }
      ctx.putImageData(image, 0, 0);
    });
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    const repeat = {fabric:[3.4,3.4],ceiling:[.83,1.67],paint:[.85,.85],
      tile:[.835,.835],glazetile:[.84,.84],slats:[1.1,.68]}[name];
    texture.repeat.set(repeat[0], repeat[1]);
    texture.anisotropy = 4;
    return texture;
  }

  function finishMaterial(name) {
    if (name === 'plain') return MAT.solid;
    if (finishCache.has(name)) return finishCache.get(name);
    let m;
    if(name==='clock'){
      if(!clockMap){
        clockMap=new THREE.CanvasTexture(U.canvas(128,128,()=>{}));clockMap.colorSpace=THREE.SRGBColorSpace;
        I.syncClock(AG.state.time);
      }
      m=new THREE.MeshStandardMaterial({map:clockMap,roughness:.77});
    } else if (name === 'glass' || name==='exteriorGlass') {
      m = new THREE.MeshStandardMaterial({ color: 0xb9d9d6, metalness: 0.04, roughness: 0.21,
        transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide });
      m.forceSinglePass = true;
      if(name==='exteriorGlass')m.userData.exteriorWindow=true;
    } else {
      const rough = { wood: 0.65, plank: 0.64, fabric: 0.99, terrazzo: 0.68, tile: 0.53,
        paint: 0.96, metal: 0.43, books: 0.84, chalk: 0.96, print: 0.86, ceiling: 0.97,
        glazetile:.36,slats:.78 }[name];
      let map = null;
      const scan = {wood:'timber',plank:'timber',terrazzo:'terrazzo'}[name];
      if (name === 'books') map = AG.Furnishings.bookTexture();
      else if (name === 'chalk') map = AG.Furnishings.boardTexture();
      else if (name === 'print') map = AG.Furnishings.printTexture();
      else if (name !== 'metal' && !scan) map = finishMap(name);
      m = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: rough,
        metalness: name === 'metal' ? 0.46 : 0 });
      if (scan) {
        const repeat = name==='wood'?[.98,1.38]:name==='plank'?[.56,.81]:[.55,.55];
        AG.Surfaces.finish(m,scan,name==='wood'?.23:.36,repeat);
      }
    }
    m.name = '室内/' + name;
    finishCache.set(name,m);
    return m;
  }

  /* ---------------- 合并几何构造器 ---------------- */
  function MB(simple) {
    this.p = []; this.n = []; this.c = []; this.uv = []; this.i = []; this.v = 0;
    this.simple = !!simple;
    this.finishes = new Map();
  }
  MB.prototype.finish = function (name) {
    if (this.simple || name === 'plain') return this;
    if (!this.finishes.has(name)) {
      const batch = new MB();
      batch.parentBuilder = this;
      this.finishes.set(name,batch);
    }
    return this.finishes.get(name);
  };
  MB.prototype.quad = function (hex, p) {
    const c = new THREE.Color(hex);
    const ax = p[1][0] - p[0][0], ay = p[1][1] - p[0][1], az = p[1][2] - p[0][2];
    const bx = p[2][0] - p[0][0], by = p[2][1] - p[0][1], bz = p[2][2] - p[0][2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    const base = this.v;
    for (let k = 0; k < 4; k++) {
      this.p.push(p[k][0], p[k][1], p[k][2]);
      this.n.push(nx, ny, nz);
      this.c.push(c.r, c.g, c.b);
      if (Math.abs(ny) > 0.68) this.uv.push(p[k][0], p[k][2]);
      else this.uv.push(Math.abs(nx) > Math.abs(nz) ? p[k][2] : p[k][0], p[k][1]);
    }
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    this.v += 4;
  };
  MB.prototype.box = function (hex, cx, cy, cz, w, h, d) {
    if (w <= 0 || h <= 0 || d <= 0) return;
    const contact = (this.parentBuilder || this).contact;
    if (contact) {
      const lift = cy - h/2 - contact.y;
      if (lift < 0.18 || (lift < 1.18 && w*d > 0.19)) contact.items.push({cx,cz,w,d,lift});
    }
    const x0 = cx - w / 2, x1 = cx + w / 2;
    const y0 = cy - h / 2, y1 = cy + h / 2;
    const z0 = cz - d / 2, z1 = cz + d / 2;
    this.quad(hex, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]);
    this.quad(hex, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]);
    this.quad(hex, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]);
    this.quad(hex, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]);
    this.quad(hex, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]);
    this.quad(hex, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
  };
  /* 水平地面片（朝上） */
  MB.prototype.plate = function (hex, cx, cy, cz, w, d) {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    this.quad(hex, [[x0, cy, z1], [x1, cy, z1], [x1, cy, z0], [x0, cy, z0]]);
  };
  MB.prototype.geo = function () {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    const IndexArray = this.v > 65535 ? Uint32Array : Uint16Array;
    g.setIndex(new THREE.BufferAttribute(new IndexArray(this.i), 1));
    g.computeBoundingSphere();
    return g;
  };
  MB.prototype.empty = function () { return this.v === 0; };

  /* ---------------- 平面排版 ---------------- */
  const DEF = {
    library: [['阅览区', 'shelf', 3], ['自习区', 'study', 2], ['书库', 'store', 2]],
    teach: [['标准教室', 'class', 2], ['标准教室', 'class', 2], ['教师休息室', 'office', 1]],
    lab: [['实验室', 'lab', 3], ['实验室', 'lab', 3], ['准备室', 'store', 1]],
    office: [['办公室', 'office', 2], ['办公室', 'office', 2], ['会议室', 'meeting', 2]],
    dorm: [['四人间', 'dorm', 2], ['四人间', 'dorm', 2], ['四人间', 'dorm', 2], ['四人间', 'dorm', 2]],
    canteen: [['餐厅', 'canteen', 3], ['窗口', 'canteen', 2], ['后厨', 'store', 1]],
    gym: [['场馆', 'gym', 4], ['更衣室', 'service', 2]],
    service: [['服务大厅', 'service', 3], ['办公区', 'office', 2]]
  };

  /* 各类房间的典型面积（m²）：按面积把楼层拆成合理数量的房间 */
  const MOD = {
    dorm: 34, class: 95, lab: 130, office: 70, meeting: 55,
    shelf: 220, study: 130, canteen: 70, gym: 420, store: 70,
    hall: 220, service: 70, dinehall: 380, aud: 300
  };

  function levelList(P, f) {
    return P.levels[f] || P.levels.std || DEF[P.kind] || DEF.office;
  }

  /* 可再分割的房间类型（大厅、场馆不拆分） */
  const SPLITABLE = {
    class: 1, lab: 1, office: 1, dorm: 1, shelf: 1,
    study: 1, meeting: 1, store: 1, canteen: 1, service: 1
  };

  /* 把楼层面积按典型房间面积拆分成 count 间：优先拆分数值最大的房间 */
  function explode(list, count) {
    const items = list.map((r) => ({ n: r[0], t: r[1], w: Math.max(1, r[2] || 1) }));
    const cap = 46;
    count = Math.min(cap, Math.max(items.length, count));
    let guard = 0;
    while (items.length < count && guard++ < 200) {
      let best = -1;
      for (let i = 0; i < items.length; i++) {
        if (!SPLITABLE[items[i].t]) continue;
        if (best < 0 || items[i].w > items[best].w) best = i;
      }
      if (best < 0) break;
      const it = items[best];
      it.w = it.w / 2;
      items.push({ n: it.n, t: it.t, w: it.w });
    }
    return items.map((it) => [it.n, it.t, it.w]);
  }

  function planFloor(P, bld, f) {
    // The bridge opens onto a gallery running along the dining room's south windows.
    const open = P.open || (bld.code==='C10' && f===2);
    const fh = bld.h / P.floors;
    const y0 = (f - 1) * fh;
    const w = (bld.localWidth??bld.w) - 0.7;
    const d = (bld.localDepth??bld.d) - 0.7;
    const program = levelList(P, f);
    const residenceGround = P.kind === 'dorm' && f === 1;
    const reserve = P.floors>1 ? Math.min(5.8,w*.42,Math.max(2.86,w*.24)) : Math.min(5.8,w*.24);
    const usable = w-reserve;
    const sleepingFloor = program.every(([,kind])=>kind==='dorm');
    // Wet facilities use the full building depth. Shallow residences also use a
    // single-loaded gallery upstairs so two adult-length beds fit along either wall.
    let plannedRows = P.rows || (d>25 ? 3 : 2);
    if (residenceGround) plannedRows = 1;
    if (sleepingFloor) plannedRows = (d-2.6)/2 >= 4.9 ? 2 : 1;
    const corridorArea = (plannedRows===3 ? 2.4 : 2.6)*Math.max(1,plannedRows-1)*usable;
    const target = sleepingFloor ? Math.min(plannedRows*Math.max(1,Math.floor(usable/4.1)),
      Math.round((usable*d-corridorArea)/29)) : Math.round(w*d/(MOD[P.kind]||90));
    const list = open || residenceGround ? program.map(item => item.slice()) : explode(program,target);
    const rows = Math.min(list.length, open ? (d > 25 && list.length >= 4 ? 2 : 1) : plannedRows);
    const corr = open ? 2.7 : (rows === 3 ? 2.4 : 2.6);
    // Single-row plans have a gallery on the south; the other plans share galleries between rows.
    const rd = (d - corr * Math.max(1, rows - 1)) / rows;
    // The core sits along the east edge. All room endpoints use the same origin.
    const left = -w / 2, right = left + usable;
    const counts = {}, seen = {};
    let bedroomNumber = f * 100;
    for (const [name] of list) counts[name] = (counts[name] || 0) + 1;
    for (const item of list) {
      const [name,kind] = item;
      if (kind === 'dorm') {
        const number=++bedroomNumber;
        item[0] = P.code==='B6' ? number+' · '+name : number+' 室 · 四人寝';
        continue;
      }
      if (counts[name] < 2) continue;
      seen[name] = (seen[name] || 0) + 1;
      if (['canteen','store','service','meeting','office','lab'].includes(kind)) item[0] += ' ' + seen[name];
    }
    // Partition contiguous entries, then distribute each row's exact width. Even the last
    // program entry gets a room when several different widths land on a row break.
    const weights = list.map(item => sleepingFloor ? 1 : Math.max(0.25,item[2]||1));
    const rooms = [];
    let first = 0, remaining = weights.reduce((sum,v) => sum + v, 0);
    for (let row = 0; row < rows; row++) {
      const target = remaining / (rows-row);
      let end = first + 1, total = weights[first];
      while (end < list.length - (rows-row-1) &&
          (row === rows-1 || total + weights[end]/2 <= target)) total += weights[end++];
      const cols=end-first, average=usable/cols;
      const smallest=usable*Math.min(...weights.slice(first,end))/total;
      const minimum=Math.min(average,sleepingFloor?4.1:2.20);
      const blend=smallest<minimum && average>smallest ? (minimum-smallest)/(average-smallest) : 0;
      let x0 = left;
      const z0 = -d/2 + row*(rd+corr);
      for (let i = first; i < end; i++) {
        const x1 = i === end-1 ? right : x0 + (1-blend)*usable*weights[i]/total + blend*average;
        rooms.push({ name:list[i][0], kind:list[i][1], row, throughRoom:row>0 && row<rows-1,
          x0, x1, z0, z1:z0+rd, w:x1-x0, d:rd });
        x0 = x1;
      }
      first = end;
      remaining -= total;
    }
    if (['A1', 'A2', 'A3'].includes(bld.code) && AG.Rooms && AG.Rooms.labelFloor) {
      AG.Rooms.labelFloor(rooms, f);
    }
    return {
      f: f, y0: y0, fh: fh, w: w, d: d, rows: rows, corr: corr, rd: rd,
      usable: usable, reserve: reserve, rooms: rooms, open,
      stair: AG.Stairwells.plan(w,d,reserve,fh,P.floors),
      // The lift shaft stays on a single plumb line and leaves a lobby inside the entrance.
      lift: P.floors >= 8 ? { x0:w/2-2.65, x1:w/2-.23, z0:d/2-5.55, z1:d/2-2.65 } : null
    };
  }

  const FLOORS = {
    class: ['terrazzo',0xc9c3af], lab:['tile',0xb6c5bb], office:['plank',0xc7aa84],
    study:['plank',0xc4ab89], shelf:['plank',0xc5aa84], dorm:['tile',0xc5c2ad],
    canteen:['tile',0xd3cbb7], dinehall:['terrazzo',0xc6c4b1], gym:['plank',0xc69d68],
    store:['terrazzo',0xadb8b3], hall:['terrazzo',0xd3cab5], meeting:['fabric',0x909d97],
    service:['terrazzo',0xc0beb0], aud:['fabric',0x8d9a94]
  };
  const BRUSHED = 0x777e7c, PLASTER = 0xece5d5, BASEBOARD = 0x77766a;
  const corridorFinishes = {
    library:[0xb9b8a1,0x987955],teach:[0xacbcb2,0x927f65],lab:[0xa7b9bd,0x6e8689],
    dorm:[0xc4b5a6,0xa57d65],canteen:[0xb3bba2,0x798c71],gym:[0xa8b7b5,0x688684],
    office:[0xb1b3b4,0x777f86],service:[0xbab5a4,0x928071]
  };
  function addBatches(parent,builder,detailed) {
    const groups = [['plain',builder], ...builder.finishes.entries()];
    for (const [name,batch] of groups) {
      if (batch.empty()) continue;
      const mesh = new THREE.Mesh(batch.geo(),finishMaterial(name));
      mesh.castShadow = detailed && name !== 'glass' && name !== 'exteriorGlass';
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }

  // Bake soft contact at furniture feet, plinths and room corners once when a detailed
  // floor opens. Every item keeps its natural metre-scale footprint in a single draw.
  function floorContacts(layout,items) {
    const px = Math.min(16,640/Math.max(layout.w,layout.d));
    const w = Math.ceil(layout.w*px), h = Math.ceil(layout.d*px);
    const mask = document.createElement('canvas');
    mask.width=w;mask.height=h;
    const layer=mask.getContext('2d');
    const image=U.canvas(w,h,ctx=>{
      for (const pass of ['raised','feet','walls']) {
        layer.clearRect(0,0,w,h);
        layer.fillStyle='#423a30';
        const spread = pass==='raised' ? 0.17 : 0.04;
        if (pass==='walls') {
          layer.strokeStyle='#423a30';layer.lineWidth=0.19*px;
          for(const r of layout.rooms) layer.strokeRect((r.x0+layout.w/2)*px,(r.z0+layout.d/2)*px,r.w*px,r.d*px);
        } else {
          for(const b of items) {
            if ((pass==='feet') !== (b.lift<0.18)) continue;
            layer.fillRect((b.cx-b.w/2+layout.w/2-spread)*px,(b.cz-b.d/2+layout.d/2-spread)*px,
              (b.w+2*spread)*px,(b.d+2*spread)*px);
          }
        }
        const blur = (pass==='raised' ? 0.31 : pass==='feet' ? 0.088 : 0.16)*px;
        ctx.filter='blur('+blur+'px)';
        ctx.globalAlpha=pass==='raised' ? 0.20 : pass==='feet' ? 0.52 : 0.32;
        ctx.drawImage(mask,0,0);
      }
      const hole=layout.f>1 && layout.stair;
      if(hole) {
        ctx.filter='none';
        ctx.clearRect((hole.left+layout.w/2)*px,(hole.back+layout.d/2)*px,
          (hole.right-hole.left)*px,(hole.front-hole.back)*px);
      }
    });
    const map = new THREE.CanvasTexture(image);
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=4;
    const m = new THREE.MeshBasicMaterial({ map, transparent:true, opacity:0.77, depthWrite:false,
      polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(layout.w,layout.d),m);
    mesh.rotation.x=-Math.PI/2;
    mesh.position.y=layout.y0+0.032;
    mesh.renderOrder=-1;
    mesh.userData.floorContact=true;
    return mesh;
  }

  /* ---------------- 单层几何 ---------------- */
  function buildFloor(code, f, low) {
    const rec = I.cache[code], P = rec.plan, bld = rec.bld;
    const L = planFloor(P,bld,f), fh = L.fh, y0 = L.y0;
    const w = bld.localWidth??bld.w, d = bld.localDepth??bld.d, clear = fh - 0.20;
    const g = new THREE.Group(), roomEnvelope = new THREE.Group();
    g.position.set(bld.x,0,bld.z);
    g.rotation.y=bld.frontYaw||0;
    const mb = new MB(low), upper = new MB(), lights = new MB();
    const contact = low ? null : { y:y0, items:[] };
    const lowCut = low ? 0.74 : 1.08;
    const left = -L.w/2, coreEdge = left + L.usable;
    const finishes=corridorFinishes[P.kind] || corridorFinishes.service;
    const skirtingH = 0.13;
    L.walls = []; L.doors = []; L.privacyDoors = [];
    const floorOpening=f>1?L.stair:null;
    AG.Stairwells.deck(mb,0xa8a59a,w-.1,d-.1,y0-.18,.34,floorOpening);

    // Endpoints and cut heights are local to the floor. The upper part of each element is
    // emitted only once, into the envelope used by a visitor standing inside the room.
    function panel(kind,color,axis,at,start,end,bottom,top,depth,cut) {
      if (end <= start || top <= bottom) return;
      const mid = (start+end)/2;
      function slice(builder,y1,y2) {
        if (y2-y1 < 0.004) return;
        const y = y0 + (y1+y2)/2, b = builder.finish(kind==='glass'?'exteriorGlass':kind);
        if (kind === 'glass') {
          if (axis === 'x') b.quad(color,[[start,y0+y1,at],[end,y0+y1,at],[end,y0+y2,at],[start,y0+y2,at]]);
          else b.quad(color,[[at,y0+y1,start],[at,y0+y2,start],[at,y0+y2,end],[at,y0+y1,end]]);
          return;
        }
        if (axis === 'x') b.box(color,mid,y,at,end-start,y2-y1,depth);
        else b.box(color,at,y,mid,depth,y2-y1,end-start);
      }
      if (kind !== 'glass' || !low) slice(mb,bottom,Math.min(top,cut));
      if (!low) slice(upper,Math.max(bottom,cut),top);
    }
    function wall(axis,at,a,b,thick,cut) {
      if (!low && b > a) L.walls.push({axis,at,a,b,half:thick/2});
      panel('paint',PLASTER,axis,at,a,b,0,clear,thick,cut);
      panel('plain',BASEBOARD,axis,at,a,b,0.035,skirtingH,thick+0.023,cut);
    }
    function doorway(axis,at,a,b,cut,roomSide,wide,room,exit=false) {
      const h = Math.min(2.12,clear-0.15);
      panel('paint',PLASTER,axis,at,a,b,h+0.065,clear,0.16,cut);
      for (const edge of [a,b]) panel('metal',BRUSHED,axis,at,edge-0.04,edge+0.04,0,h+0.065,0.205,cut);
      panel('metal',BRUSHED,axis,at,a,b,h,h+0.07,0.205,cut);
      panel('metal',0xacae9f,axis,at,a,b,0.018,0.031,0.22,cut);
      if (!low && (room || exit)) L.doors.push({axis,at,a,b,h,side:roomSide,room,exit,angle:0,target:0});
    }
    function corridorWall(room,z,side) {
      const gap = Math.min(L.open ? 2.7 : 1.14,room.w-.22);
      const margin = room.kind==='dorm' ? (room.w-gap)/2 :
        room.kind==='class' && side===1 ? .15 : Math.min(room.w*.20,1.1);
      const start = room.x0 + Math.max(.10,Math.min(margin,room.w-gap-.11));
      const end = Math.min(room.x1-0.12,start+gap);
      wall('x',z,room.x0,start,0.16,lowCut);
      wall('x',z,end,room.x1,0.16,lowCut);
      // Washable lower wall and a narrow timber rail protect the public side of each gallery.
      if (!low) for (const [from,to] of [[room.x0,start],[end,room.x1]]) {
        if(to-from<.10)continue;
        const face=z-side*.091;
        panel('paint',finishes[0],'x',face,from,to,.14,.86,.023,lowCut);
        panel('wood',finishes[1],'x',face-side*.012,from,to,.855,.915,.036,lowCut);
      }
      doorway('x',z,start,end,lowCut,side,L.open,room);
      if (!room.entry) room.entry = { x:(start+end)/2, z, insideZ:side };
    }
    function shade(axis,at,a,b,sill,head,index) {
      if(low || b-a<.85 || head-sill<.60)return;
      const mid=(a+b)/2, inner=-Math.sign(at);
      const r=L.rooms.find(room=>axis==='x'
        ? mid>room.x0 && mid<room.x1 && Math.min(Math.abs(at-room.z0),Math.abs(at-room.z1))<.55
        : mid>room.z0 && mid<room.z1 && Math.min(Math.abs(at-room.x0),Math.abs(at-room.x1))<.55);
      if(!r || ['gym','store','service','hall','dinehall','canteen'].includes(r.kind))return;
      const face=at+inner*.165, width=b-a;
      panel('metal',0x8c958d,axis,face,a-.035,b+.035,head-.035,head+.035,.095,lowCut);
      const phase=(index+L.f+Math.floor(Math.abs(at)))%7;
      if(r.kind==='dorm'){
        // Drawn-back cloth leaves most of the glazing exposed. Pleats alternate in depth.
        for(const side of [-1,1]) {
          const extent=Math.min(.40,width*(phase%3===0?.19:.12));
          const start=side<0?a:b-extent;
          panel('fabric',phase%2?0xc6b6a2:0xaebeb4,axis,face+inner*.034,start,start+extent,sill+.07,head-.033,.025,lowCut);
          for(let j=1;j<=3;j++) {
            const pos=start+j*extent/4;
            panel('fabric',phase%2?0xb5a792:0x9fafa4,axis,face+inner*.054,pos-.012,pos+.012,sill+.07,head-.033,.029,lowCut);
          }
        }
      }else{
        const hem=head-.06-(head-sill)*[.13,.29,.09,.19,.36,.17,.08][phase];
        panel('fabric',r.kind==='lab'?0xbccabd:0xd2c5a8,axis,face,a+.028,b-.028,hem,head-.033,.018,lowCut);
        panel('metal',0x969c8b,axis,face,a+.022,b-.022,hem-.016,hem+.012,.025,lowCut);
      }
    }
    function perimeter(axis,at,start,end,door,cut,exit=true) {
      const sill = Math.min(0.82,clear*0.29), head = Math.min(clear-0.15,Math.max(2.38,clear*0.77));
      function regularBays(a,b) {
        if (b-a < 0.2) return;
        const n = Math.max(1,Math.round((b-a)/3.25));
        const step = (b-a)/n;
        panel('paint',0xe1ddcf,axis,at,a,b,0,sill,0.24,cut);
        panel('plain',BASEBOARD,axis,at,a,b,0.035,skirtingH,0.263,cut);
        panel('terrazzo',0xc0bead,axis,at,a,b,sill,sill+0.055,0.36,cut);
        panel('paint',0xe6e2d8,axis,at,a,b,head,clear,0.25,cut);
        for (let i=0;i<n;i++) {
          const x = a + i*step, a1=x+Math.min(step*0.18,0.32), b1=x+step-Math.min(step*0.18,0.32);
          panel('paint',0xe4dfd2,axis,at,x,a1,sill,head,0.25,cut);
          panel('paint',0xe4dfd2,axis,at,b1,x+step,sill,head,0.25,cut);
          for (const side of [a1,b1,(a1+b1)/2]) panel('metal',BRUSHED,axis,at,side-0.031,side+0.031,sill+0.05,head,0.10,cut);
          panel('metal',BRUSHED,axis,at,a1,b1,sill+0.052,sill+0.10,0.10,cut);
          const transom = head-Math.min(0.46,(head-sill)*0.32);
          panel('metal',BRUSHED,axis,at,a1,b1,transom,transom+0.05,0.10,cut);
          const panes=Math.max(1,Math.round((transom-sill)/1.82));
          for(let j=1;j<panes;j++){
            const rail=sill+(transom-sill)*j/panes;
            panel('metal',BRUSHED,axis,at,a1,b1,rail-.025,rail+.025,.095,cut);
          }
          panel('metal',BRUSHED,axis,at,a1,b1,head-0.055,head,0.10,cut);
          if (!low) panel('glass',0xd3e4df,axis,at,a1,b1,sill+0.102,head-0.056,0.012,cut);
          shade(axis,at,a1,b1,sill,head,i);
        }
      }
      function bays(a,b) {
        const sections=L.rooms.filter(r=>r.wetUse && (axis==='x'
          ? Math.min(Math.abs(at-r.z0),Math.abs(at-r.z1))
          : Math.min(Math.abs(at-r.x0),Math.abs(at-r.x1)))<.55);
        let cursor=a;
        for(const room of sections.sort((r,s)=>axis==='x'?r.x0-s.x0:r.z0-s.z0)){
          const from=Math.max(cursor,axis==='x'?room.x0:room.z0),to=Math.min(b,axis==='x'?room.x1:room.z1);
          if(to<=from)continue;
          regularBays(cursor,from);
          const sill=Math.min(2.02,clear-.65),head=Math.min(clear-.10,sill+.68);
          panel('glazetile',0xc4d2c7,axis,at,from,to,0,sill,.25,cut);
          panel('paint',PLASTER,axis,at,from,to,head,clear,.25,cut);
          // Solid opal panels transmit no views, even from a higher neighbouring floor.
          panel('plain',0xc7dbd7,axis,at,from,to,sill,head,.08,cut);
          for(const up of [sill,head-.05])panel('metal',BRUSHED,axis,at,from,to,up,up+.05,.14,cut);
          const n=Math.max(1,Math.ceil((to-from)/1.40));
          for(let i=0;i<=n;i++){
            const pos=from+(to-from)*i/n;
            panel('metal',BRUSHED,axis,at,Math.max(from,pos-.03),Math.min(to,pos+.03),sill,head,.13,cut);
          }
          cursor=to;
        }
        regularBays(cursor,b);
      }
      if (door == null) bays(start,end);
      else {
        const half = Math.min(1.27,(end-start)*0.09);
        bays(start,door-half);bays(door+half,end);
        doorway(axis,at,door-half,door+half,cut,-1,true,null,exit);
      }
    }

    // Only the inset side of an existing room partition is dressed; the recessed
    // jambs, wider open-plan aisle and both gallery door swings remain clear.
    function wallFinish(room) {
      if(low || room.d<3.1)return;
      const x=room.x1-.078,openEnd=L.open && room.x1>=coreEdge-.02;
      const start=room.z0+(openEnd?Math.min(2.6,room.d*.37)+.13:.14),end=room.z1-.14;
      if(end-start<1.35)return;
      if(['lab','canteen','dinehall','service'].includes(room.kind)){
        const kitchen=room.kind==='canteen'||room.kind==='dinehall';
        const tone=kitchen?0xbdcbb8:room.kind==='lab'?0xbfceca:0xcdcbbb;
        panel('glazetile',tone,'z',x,start,end,.14,kitchen?1.23:1.04,.014,lowCut);
        const line=kitchen?1.23:1.04;
        panel('metal',kitchen?0x829886:0x92a39e,'z',x-.006,start,end,line,line+.026,.020,lowCut);
        if(kitchen && end-start>4.6 && clear>2.5){
          // Timber strips break up the reverberant upper wall above the wipe-clean dado.
          for(let z=start+.18;z+1.15<end-.12;z+=1.82){
            panel('slats',0xbf9d74,'z',x-.011,z,z+1.13,1.63,Math.min(clear-.19,2.57),.020,lowCut);
          }
        }
      }else if(['class','study','shelf','meeting','aud','office','gym'].includes(room.kind)){
        const sports=room.kind==='gym', acoustic=room.kind==='aud'||room.kind==='meeting';
        const bottom=sports?.18:acoustic?.30:1.18,top=sports?1.28:acoustic?Math.min(2.43,clear-.22):Math.min(2.18,clear-.25);
        const tone=sports?0x879e98:acoustic?0xb29473:0xc5aa82;
        const startInset=.25, pitch=sports?1.12:1.37, width=sports?1.08:1.15;
        for(let z=start+startInset;z+width<end-.13;z+=pitch){
          panel(sports?'fabric':'slats',tone,'z',x-.013,z,z+width,bottom,top,.026,lowCut);
        }
      }
    }

    function wallClock(x,z,height,side){
      const y=y0+height, radius=.168, n=24,oriented=(a,r,out)=>[x+side*r*Math.cos(a),y+r*Math.sin(a),z+side*out];
      const rim=upper.finish('metal'),dial=upper.finish('clock');
      for(let j=0;j<n;j++){
        const a=j*Math.PI*2/n,b=(j+1)*Math.PI*2/n;
        rim.quad(0x707c76,[oriented(a,radius,0),oriented(b,radius,0),oriented(b,radius,.035),oriented(a,radius,.035)]);
        rim.quad(0xabb2a5,[oriented(a,radius,.035),oriented(b,radius,.035),oriented(b,radius-.014,.038),oriented(a,radius-.014,.038)]);
        const center=oriented(0,0,.039);
        dial.quad(0xffffff,[center,oriented(a,radius-.014,.039),oriented(b,radius-.014,.039),center]);
        const uv=[.5,.5,.5+.5*Math.cos(a),.5+.5*Math.sin(a),.5+.5*Math.cos(b),.5+.5*Math.sin(b),.5,.5];
        for(let i=0;i<8;i++)dial.uv[dial.uv.length-8+i]=uv[i];
      }
    }

    AG.Stairwells.deck(mb.finish('terrazzo'),0xc7c3b1,L.w,L.d,y0+.012,0,floorOpening);
    const galleries = Math.max(1,L.rows-1);
    for (let i=0;i<galleries;i++) {
      const z = -L.d/2 + L.rd + i*(L.rd+L.corr) + L.corr/2;
      if (!low) {
        for (const edge of [-1,1]) mb.plate(0x8a9288,left+L.usable/2,y0+0.024,z+edge*(L.corr/2-0.17),L.usable,0.065);
      }
    }
    for (const room of L.rooms) {
      if(f===1 && P.kind==='dorm'){
        if(/浴室|淋浴/.test(room.name))room.wetUse='bath';
        else if(/洗衣/.test(room.name))room.wetUse='laundry';
      }
      const [mat,tone] = room.wetUse?['tile',room.wetUse==='bath'?0xafbdb1:0xc8c7b8]:FLOORS[room.kind] || FLOORS.hall;
      const cx=(room.x0+room.x1)/2, cz=(room.z0+room.z1)/2;
      mb.finish(mat).plate(tone,cx,y0+0.025,cz,room.w-0.07,room.d-0.07);
      // One shared partition per pair of rooms stops coincident wall faces flickering.
      if (room.x1 < coreEdge-0.02) wall('z',room.x1,room.z0,room.z1,0.14,lowCut);
      if (L.open && room.x1 >= coreEdge-0.02) {
        const pass = Math.min(2.6,room.d*0.37);
        wall('z',coreEdge,room.z0+pass,room.z1,0.14,lowCut);
      } else if (room.x1 >= coreEdge-0.02) wall('z',coreEdge,room.z0,room.z1,0.14,lowCut);
      if (room.row > 0) corridorWall(room,room.z0,1);
      if (room.row === 0 || room.row < L.rows-1) corridorWall(room,room.z1,-1);
      wallFinish(room);
      if(!low && room.kind==='class' && room.w>3.6 && clear>2.58){
        const wallZ=room.row===0?-d/2+.247:room.z0+.081;
        wallClock(cx+room.w*.19,wallZ,2.37,1);
      }
      mb.contact=contact;
      AG.Furnishings.draw(mb,room,y0,low,code,L.privacyDoors);
      mb.contact=null;
    }
    const rearCut = low ? lowCut : Math.min(2.06,clear*0.63);
    const north = -d/2+0.12;
    let cursor = -w/2;
    for (const room of L.rooms) {
      if (room.row !== 0 || room.kind !== 'class') continue;
      if (room.x0-cursor > 0.28) perimeter('x',north,cursor,room.x0,null,rearCut);
      // Keep a solid teaching wall behind the blackboard. A clerestory above
      // it brings in daylight when neighbouring classrooms occupy both side walls.
      const sill = Math.min(2.46,clear-0.51), head = Math.min(clear-0.16,sill+0.75);
      panel('paint',PLASTER,'x',north,room.x0,room.x1,0,sill,0.24,rearCut);
      panel('plain',BASEBOARD,'x',north,room.x0,room.x1,0.035,skirtingH,0.263,rearCut);
      panel('paint',PLASTER,'x',north,room.x0,room.x1,head,clear,0.24,rearCut);
      for (const edge of [room.x0,room.x1-0.24]) panel('paint',PLASTER,'x',north,edge,edge+0.24,sill,head,0.24,rearCut);
      panel('metal',BRUSHED,'x',north,room.x0+0.24,room.x1-0.24,sill,sill+0.055,0.14,rearCut);
      panel('metal',BRUSHED,'x',north,room.x0+0.24,room.x1-0.24,head-0.055,head,0.14,rearCut);
      const count = Math.max(1,Math.round((room.w-0.48)/1.40));
      for (let i=0;i<=count;i++) {
        const pos=room.x0+0.24+i*(room.w-0.48)/count;
        panel('metal',BRUSHED,'x',north,pos-0.024,pos+0.024,sill,head,0.10,rearCut);
      }
      panel('glass',0xd3e4df,'x',north,room.x0+0.24,room.x1-0.24,sill+0.06,head-0.06,0.012,rearCut);
      cursor = room.x1;
    }
    perimeter('x',north,cursor,w/2,null,rearCut);
    const eastEntrance=code==='A0'||bld.eastEntrance;
    const bridgeDoor = f===2 && code==='C10' ? AG.FoodBridge?.door : null;
    const southExit = bridgeDoor ? bridgeDoor.x-bld.x : (f===1 && !eastEntrance ? coreEdge+L.reserve/2 : null);
    perimeter('x',d/2-0.12,-w/2,w/2,southExit,lowCut,bridgeDoor ? 'skywalk' : true);
    perimeter('z',-w/2+0.12,-d/2+0.24,d/2-0.24,null,rearCut);
    perimeter('z',w/2-0.12,-d/2+0.24,d/2-0.24,(f===1 && eastEntrance) ? 0 : null,lowCut);
    L.walkDoors=L.privacyDoors.length?L.doors.concat(L.privacyDoors):L.doors;

    if (!low) AG.Doors.furnishHall(mb,L,code);
    if(!low && clear>2.56){
      const door=L.doors.find(d=>d.room && d.room.x1-d.b>1.6);
      if(door)wallClock(door.room.x1-.34,door.at-door.side*.084,2.30,-door.side);
    }
    if (!low) for(const door of L.doors.filter(d=>d.exit)) {
      const mid=(door.a+door.b)/2,depth=.82,across=door.at+door.side*(.18+depth/2);
      const width=Math.min(2.32,door.b-door.a-.08),alongX=door.axis==='x';
      mb.finish('fabric').plate(0x717873,alongX?mid:across,y0+.039,alongX?across:mid,
        alongX?width:depth,alongX?depth:width);
      for(let j=-3;j<=3;j++)mb.plate(0x828781,alongX?mid:across+j*.093,y0+.041,
        alongX?across+j*.093:mid,alongX?width-.065:.015,alongX?.015:width-.065);
    }

    // Cutaway and eye-level exploration use the same stair footprint and riser schedule.
    const cutStair=new THREE.Group();
    if(L.stair){
      const geometry=new MB(low);
      if(f<P.floors) AG.Stairwells.buildFlight(geometry,L.stair,y0,low);
      // In the single-floor section, show what is physically below the opening.
      if(f>1 && !low) AG.Stairwells.buildFlight(geometry,L.stair,y0-fh,true);
      addBatches(cutStair,geometry,!low);
      g.add(cutStair);
    }
    if (L.lift) {
      const lx=(L.lift.x0+L.lift.x1)/2, z=L.lift.z0+1;
      wall('x',z+1.9,lx-1.18,lx+1.18,0.18,lowCut);
      for (const edge of [-1,1]) wall('z',lx+edge*1.14,z,z+1.9,0.17,lowCut);
      const doorH=Math.min(2.2,clear-0.16);
      if (!low) L.walls.push({axis:'x',at:z,a:lx-1.18,b:lx+1.18,half:0.07});
      panel('metal',0x9fa7a4,'x',z,lx-0.97,lx-0.012,0,doorH,0.10,lowCut);
      panel('metal',0xa5aeab,'x',z,lx+0.012,lx+0.97,0,doorH,0.10,lowCut);
      panel('paint',PLASTER,'x',z,lx-1.18,lx+1.18,doorH,clear,0.18,lowCut);
      for (const edge of [-1,1]) panel('metal',0x545e60,'x',z,lx+edge*1.03-0.06,lx+edge*1.03+0.06,0,doorH+0.07,0.18,lowCut);
      panel('metal',0x545e60,'x',z,lx-1.04,lx+1.04,doorH,doorH+0.07,0.18,lowCut);
    }

    if (!low) {
      AG.Stairwells.deck(upper.finish('ceiling'),0xeae8dc,L.w+.26,L.d+.26,y0+clear+.06,.12,f<P.floors?L.stair:null);
      L.hallFixtures=[];
      const metal=upper.finish('metal'),lampY=y0+clear;
      function roofTruss(r,z){
        const a=r.x0+.12,b=r.x1-.12,span=b-a;
        const depth=Math.min(.64,span*.049,clear*.072);
        const high=lampY-.09,low=high-depth,color=0x8d9d9c;
        for(const y of [high,low])metal.box(color,(a+b)/2,y,z,span,.059,.092);
        const bays=Math.max(2,Math.ceil(span/1.45));
        for(let j=0;j<bays;j++){
          const x0=a+span*j/bays,x1=a+span*(j+1)/bays;
          const y0=j%2?low:high,y1=j%2?high:low;
          const thickness=.025;
          const q=[[x0,y0-thickness,z-.026],[x1,y1-thickness,z-.026],
            [x1,y1+thickness,z-.026],[x0,y0+thickness,z-.026]];
          const front=q.map(([x,y])=>[x,y,z+.026]);
          metal.quad(color,q.slice().reverse());metal.quad(color,front);
          for(const side of [0,2])metal.quad(color,[q[side],q[side+1],front[side+1],front[side]]);
        }
      }
      const fixture = (x,z,length,room) => {
        const kind=room?.kind, warm=['shelf','study','meeting','dorm','aud','dinehall','canteen'].includes(kind);
        const color=warm?0xffecd1:0xf0f3e7;
        let y=lampY-.07;
        if(kind==='dorm'||kind==='gym'||kind==='dinehall'||kind==='canteen'){
          // A shallow spun shade for dining, deeper metal shades for high sports roofs.
          const suspended=kind!=='dorm' && clear>2.95;
          const drop=suspended?Math.min(kind==='gym'?.76:.44,clear-2.68):.025;
          const radius=kind==='gym'?.27:kind==='dorm'?.20:.245;
          const height=suspended?.14:.045;
          y=lampY-drop-height;
          if(suspended){
            metal.box(0x818781,x,lampY-drop*.50,z,.024,drop,.024);
            metal.box(0xa3a59a,x,lampY-.019,z,.115,.038,.115);
          }else metal.box(0xb3b4a8,x,lampY-.014,z,radius*.68,.034,radius*.68);
          const shell=kind==='gym'?0x788485:kind==='dorm'?0xbdb7a8:0x978169;
          const segments=12;
          for(let n=0;n<segments;n++){
            const a=n*2*Math.PI/segments,b=(n+1)*2*Math.PI/segments;
            const pt=(angle,rad,up)=>[x+Math.cos(angle)*rad,y+up,z+Math.sin(angle)*rad];
            metal.quad(shell,[pt(a,radius,0),pt(a,radius*.47,height),pt(b,radius*.47,height),pt(b,radius,0)]);
            const crown=[x,y+height,z];
            metal.quad(shell,[crown,pt(b,radius*.47,height),pt(a,radius*.47,height),crown]);
            lights.quad(color,[[x,y-.002,z],pt(a,radius*.94,-.002),pt(b,radius*.94,-.002),[x,y-.002,z]]);
          }
        }else if(['shelf','study','meeting','aud'].includes(kind) && clear>3.05){
          y=lampY-.28;
          length=Math.min(1.8,room.w*.47);
          for(const side of [-1,1])metal.box(0x817e70,x+side*length*.33,lampY-.12,z,.014,.24,.014);
          upper.finish('wood').box(0x9f8869,x,y+.03,z,length+.07,.097,.16);
          lights.box(color,x,y-.025,z,length,.015,.109);
        }else if(kind==='lab' || kind==='office'){
          const width=kind==='lab'?.41:.56;
          length=Math.min(room.w*.48,kind==='lab'?1.02:.56);
          metal.box(0xa1aba5,x,y+.026,z,length+.058,.066,width+.055);
          lights.box(color,x,y-.011,z,length,.014,width);
          if(kind==='lab')metal.box(0xa7afa6,x,y-.021,z,length,.009,.024);
        }else{
          metal.box(0x979c96,x,y+.039,z,length+.055,.062,.27);
          lights.box(color,x,y+.002,z,length,.018,.216);
        }
        const loc=AG.World.floorToWorld(bld,x,z);
        (room?room.fixtures:L.hallFixtures).push(new THREE.Vector3(loc.x,y-.055,loc.z));
      };
      for (const r of L.rooms) {
        r.fixtures=[];
        const pitch=r.kind==='gym'?6.3:r.kind==='dorm'?5.1:4.45;
        const nx=Math.max(1,Math.round(r.w/pitch)), nz=Math.max(1,Math.round(r.d/(pitch+.28)));
        if(clear>5 && r.w>6 && ['gym','aud','dinehall'].includes(r.kind)){
          for(let iz=0;iz<nz;iz++)roofTruss(r,r.z0+r.d*(iz+.5)/nz);
        }
        for(let ix=0;ix<nx;ix++) for(let iz=0;iz<nz;iz++) {
          fixture(r.x0+r.w*(ix+0.5)/nx,r.z0+r.d*(iz+0.5)/nz,Math.min(1.22,r.w*0.50),r);
        }
        // Linear return grilles sit beside, rather than in front of, the luminaires.
        if (r.w > 3 && r.d > 4 && r.kind !== 'dorm') {
          const z = r.z0 + Math.min(0.78,r.d*0.15);
          const x = r.x1 - Math.min(1.4,r.w*0.26), y = y0+clear;
          const metal = upper.finish('metal');
          metal.box(0x666c69,x,y-0.029,z,0.88,0.054,0.31);
          for (let line=0;line<5;line++) {
            metal.box(0xb2b4a8,x,y-0.059,z-0.106+line*0.053,0.82,0.017,0.020);
          }
        }
      }
      for (let i=0;i<galleries;i++) {
        const z = -L.d/2+L.rd+i*(L.rd+L.corr)+L.corr/2;
        for (let x=left+1.6;x<left+L.usable;x+=4.0) fixture(x,z,1.20,null);
      }
      const lobbyX=coreEdge+L.reserve*.50;
      for(let z=(L.stair?L.stair.front+.85:-L.d/2+1.1);z<L.d/2-.45;z+=4.1)fixture(lobbyX,z,.96,null);
      if(L.stair){
        const s=L.stair,loc=AG.World.floorToWorld(bld,s.center,s.back+.12);
        // Match the constructed wall-mounted strips on either side of a floor change.
        for(const level of [f-1,f]){
          if(level>0 && level<P.floors)L.hallFixtures.push(new THREE.Vector3(loc.x,(level-.5)*fh+1.45,loc.z));
        }
      }
      AG.Gallery.build(upper,roomEnvelope,L,code);
      addBatches(roomEnvelope,upper,true);
      if (!lights.empty()) roomEnvelope.add(new THREE.Mesh(lights.geo(),MAT.glow));
      roomEnvelope.visible=false;
      g.add(roomEnvelope);
      g.add(floorContacts(L,contact.items));
    }
    addBatches(g,mb,!low);

    // 房间名标签
    const labels = new THREE.Group();
    if (!low) L.rooms.forEach((r) => {
      if (r.w < 4 || r.d < 3) return;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: roomTex(r.name, Math.round(r.w * r.d) + ' m² · ' + f + 'F'),
        transparent: true, depthTest: false, depthWrite: false, toneMapped: false, opacity: 0.95
      }));
      sp.position.set((r.x0 + r.x1) / 2, y0 + Math.min(2.4, fh * 0.7), (r.z0 + r.z1) / 2);
      const s = Math.min(6.2, Math.max(3.2, r.w * 0.72));
      sp.scale.set(s, s * 0.22, 1);
      sp.renderOrder = 30;
      labels.add(sp);
    });
    g.add(labels);

    g.visible = false;
    rec.root.add(g);
    const floorRec = { f: f, group: g, labels: labels, layout: L, cutStair, roomEnvelope: low ? null : roomEnvelope, low: !!low };
    if (low) {
      rec.floorsLow = rec.floorsLow || {};
      rec.floorsLow[f] = floorRec;
    } else {
      rec.floors[f] = floorRec;
    }
    I.built++;
    return floorRec;
  }

  const texCache = {};
  function roomTex(name, sub) {
    const key = name + '|' + sub;
    if (texCache[key]) {
      texCache[key].userData.roomLabels++;
      return texCache[key];
    }
    const w = 320, h = 76;
    const c = U.canvas(w, h, (x) => {
      x.clearRect(0, 0, w, h);
      x.fillStyle = 'rgba(10,15,20,.78)';
      x.strokeStyle = 'rgba(233,184,102,.5)';
      x.lineWidth = 1.5;
      const rr = 8;
      x.beginPath();
      x.moveTo(rr, 1); x.lineTo(w - rr, 1); x.quadraticCurveTo(w - 1, 1, w - 1, 1 + rr);
      x.lineTo(w - 1, h - 1 - rr); x.quadraticCurveTo(w - 1, h - 1, w - 1 - rr, h - 1);
      x.lineTo(rr, h - 1); x.quadraticCurveTo(1, h - 1, 1, h - 1 - rr);
      x.lineTo(1, 1 + rr); x.quadraticCurveTo(1, 1, rr, 1);
      x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#f3f7fb';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '600 26px "Microsoft YaHei","PingFang SC",sans-serif';
      x.fillText(name, w / 2, 27, w - 16);
      x.fillStyle = 'rgba(206,220,234,.72)';
      x.font = '500 17px Inter,sans-serif';
      x.fillText(sub, w / 2, 56);
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.userData.labelKey = key;
    t.userData.roomLabels = 1;
    texCache[key] = t;
    return t;
  }

  /* ---------------- 建筑级装配 ---------------- */
  /* 剖切时临时隐藏覆盖全校的大气/雾层网格（半透明白幕会把内景冲掉） */
  function hideAtmos() {
    if (I.atmosHidden) return;
    I.atmosHidden = [];
    const kids = AG.app.scene.children;
    for (let i = 0; i < kids.length; i++) {
      const o = kids[i];
      if (o.type !== 'Mesh' || o.isInstancedMesh || !o.visible || !o.material?.transparent) continue;
      if (o.material.type === 'ShaderMaterial') continue;   // 天空穹顶
      const b = new THREE.Box3().setFromObject(o);
      if (!isFinite(b.min.x)) continue;
      const s = b.max.clone().sub(b.min);
      if (s.x > 400 && s.y > 18) {
        o.visible = false;
        I.atmosHidden.push(o);
      }
    }
  }
  function restoreAtmos() {
    if (!I.atmosHidden) return;
    I.atmosHidden.forEach((o) => { o.visible = true; });
    I.atmosHidden = null;
  }

  function ensure(code) {
    if (I.cache[code]) return I.cache[code];
    const bld = AG.World.bld ? AG.World.bld[code] : null;
    const plan = AG.World.program ? AG.World.program[code] : null;
    if (!bld || !plan) return null;

    const root = new THREE.Group();
    AG.app.scene.add(root);

    const rec = {
      code: code, bld: bld, plan: plan, root: root,
      fh: bld.h / plan.floors, floors: {}, floorsN: plan.floors
    };
    I.cache[code] = rec;

    // 半透明壳 + 轮廓（剖切时保留体量感）
    const shellB = new MB();
    shellB.box(0xffffff, 0, bld.h / 2, 0, bld.w, bld.h, bld.d);
    const shell = new THREE.Mesh(shellB.geo(), MAT.shell);
    shell.position.set(bld.x, 0, bld.z);
    shell.renderOrder = 2;
    const boxGeo = new THREE.BoxGeometry(bld.w, bld.h, bld.d);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo), MAT.edge);
    edges.position.set(bld.x, bld.h / 2, bld.z);
    if (bld.podium) {
      const pod = new THREE.BoxGeometry(bld.podium.w, bld.podium.h, bld.podium.d);
      const pe = new THREE.LineSegments(new THREE.EdgesGeometry(pod), MAT.edge);
      pe.position.set(bld.x, bld.podium.h / 2, bld.z);
      root.add(pe);
    }
    root.add(shell, edges);
    root.visible = false;
    rec.shell = shell;
    rec.edges = edges;
    return rec;
  }

  // Keep only the most recently inspected detailed levels and one exploded building.
  // This bounds GPU geometry and label textures during a long mobile visit.
  let floorVisit = 0;
  function releaseFloor(store, fr) {
    fr.group.removeFromParent();
    fr.group.traverse(obj => {
      if (obj.isMesh) obj.geometry.dispose();
      if (obj.userData.floorContact) {
        obj.material.map.dispose();
        obj.material.dispose();
      }
      else if (obj.isSprite) {
        const t = obj.material.map;
        obj.material.dispose();
        if (--t.userData.roomLabels === 0) {
          delete texCache[t.userData.labelKey];
          t.dispose();
        }
      }
    });
    delete store[fr.f];
  }
  function trimFloors(code) {
    const detailed = [];
    for (const record of Object.values(I.cache)) {
      for (const fr of Object.values(record.floors)) detailed.push([record.floors,fr]);
      if (record.code !== code && record.floorsLow) {
        for (const fr of Object.values(record.floorsLow)) releaseFloor(record.floorsLow,fr);
      }
    }
    if (detailed.length <= 3) return;
    detailed.sort((a,b) => b[1].visited-a[1].visited);
    for (const [store,fr] of detailed.slice(3)) releaseFloor(store,fr);
  }
  function showFloor(code, f, all) {
    const rec = ensure(code);
    if (!rec) return null;
    let target = null;
    const n = rec.floorsN;
    const store = all ? (rec.floorsLow = rec.floorsLow || {}) : rec.floors;
    const list = all ? Array.from({ length: n }, (_, i) => i + 1) : [f];
    for (let i = 1; i <= n; i++) {
      const fr = rec.floors[i];
      if (fr) fr.group.visible = all ? false : (list.indexOf(i) >= 0);
      const fl = rec.floorsLow && rec.floorsLow[i];
      if (fl) fl.group.visible = all;
    }
    list.forEach((k) => {
      let fr = store[k];
      if (!fr) fr = buildFloor(code, k, all);
      fr.visited = ++floorVisit;
      fr.group.visible = true;
      fr.group.position.y = all ? EXPLODE * (k - 1) : 0;
      fr.labels.visible = !all;
      if (!fr.meshSwapped) { fr.meshSwapped = true; }
      if (k === f) target = fr;
    });
    // 其它未构建层保持隐藏
    for (let i = 1; i <= n; i++) {
      const fr = rec.floors[i];
      if (fr && list.indexOf(i) < 0) fr.group.visible = false;
    }
    trimFloors(code);
    return target;
  }

  I.open = function (code, opts) {
    AG.RoomView?.leave();
    opts = opts || {};
    const UI = AG.UI;
    const rec = ensure(code);
    if (!rec) {
      if (UI && UI.toast) UI.toast('该建筑暂无楼内资料');
      return false;
    }
    const prevCode = I.active ? I.active.code : null;
    if (I.active && prevCode !== code) I.close(true);
    const bld = rec.bld;
    const n = rec.floorsN;
    const floor = opts.floor || (prevCode === code ? I.activeFloor : 1) || 1;
    I.activeFloor = Math.min(n, Math.max(1, floor));
    I.active = { code: code, floor: I.activeFloor, all: !!opts.all };

    // 隐藏外观，显示内部
    bld.group.visible = false;
    AG.World.showBuildingDetails(code, false);
    hideAtmos();
    rec.root.visible = true;
    rec.shell.visible = !I.active.all;
    rec.edges.visible = !I.active.all;

    const fr = showFloor(code, I.activeFloor, I.active.all);

    // 相机
    const size = Math.max(bld.w, bld.d);
    const stackH = bld.h + (I.active.all ? EXPLODE * (n - 1) : 0);
    if (UI && UI.rig) {
      if (I.active.all) {
        UI.rig.goalTarget.set(bld.x, stackH * 0.5, bld.z);
        UI.rig.gr = Math.max(110, size * 2.1 + stackH * 1.05);
        UI.rig.gphi = 0.62;
      } else {
        UI.rig.goalTarget.set(bld.x, fr.layout.y0 + fr.layout.fh * 0.8, bld.z);
        UI.rig.gr = Math.max(72, size * 2.25 + fr.layout.fh * 5);
        UI.rig.gphi = 0.72;
      }
      UI.rig.gtheta = 0.86;
    }
    if (UI && UI.showInteriorPanel) UI.showInteriorPanel(code);
    return true;
  };

  I.close = function (silent) {
    if (!I.active) return;
    AG.RoomView?.leave();
    const rec = I.cache[I.active.code];
    if (rec) {
      rec.root.visible = false;
      if (rec.bld && rec.bld.group) rec.bld.group.visible = true;
      AG.World.showBuildingDetails(rec.code, true);
    }
    I.active = null;
    I.activeFloor = 1;
    restoreAtmos();
    const UI = AG.UI;
    if (!silent && UI && UI.interiorPanelOff) UI.interiorPanelOff();
  };

  // Only the current storey contains a fully furnished floor. Neighbouring stair sections
  // share its coordinates, so entering the next gallery needs no camera jump.
  let walkCore=null;
  I.setWalkCore=function(rec,fr) {
    if(walkCore && walkCore.rec!==rec) {
      for(const g of walkCore.sections.values()){
        g.removeFromParent();g.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
      }
      walkCore=null;
    }
    if(!rec || !fr.layout.stair)return;
    if(!walkCore)walkCore={rec,sections:new Map()};
    const levels=new Set([fr.f-1,fr.f,fr.f+1].filter(f=>f>=1&&f<=rec.floorsN));
    for(const [f,g] of walkCore.sections)if(!levels.has(f)){
      g.removeFromParent();g.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
      walkCore.sections.delete(f);
    }
    for(const f of levels)if(!walkCore.sections.has(f)) {
      const g=new THREE.Group(),mb=new MB();
      g.name='公共楼梯 · '+f+'F';g.position.set(rec.bld.x,0,rec.bld.z);g.rotation.y=rec.bld.frontYaw||0;
      AG.Stairwells.section(mb,g,fr.layout.stair,f);addBatches(g,mb,false);
      g.traverse(o=>{if(o.isMesh)AG.RoomView.lightFinish(o);});
      rec.root.add(g);walkCore.sections.set(f,g);
    }
  };
  I.walkToFloor=function(f){
    const rec=I.cache[I.active.code];
    I.active.floor=I.activeFloor=f;
    return showFloor(rec.code,f,false);
  };

  I.setFloor = function (f) {
    if (!I.active) return;
    AG.RoomView?.leave();
    const rec = I.cache[I.active.code];
    const n = rec.floorsN;
    I.active.floor = Math.min(n, Math.max(1, f));
    I.activeFloor = I.active.floor;
    I.active.all = false;
    const fr = showFloor(I.active.code, I.active.floor, false);
    if (AG.UI && AG.UI.rig && fr) {
      AG.UI.rig.goalTarget.set(rec.bld.x, fr.layout.y0 + fr.layout.fh * 0.8, rec.bld.z);
      AG.UI.rig.gr = Math.max(72, Math.max(rec.bld.w, rec.bld.d) * 2.25 + fr.layout.fh * 5);
      AG.UI.rig.gphi = 0.72;
    }
    if (AG.UI && AG.UI.showInteriorPanel) AG.UI.showInteriorPanel(I.active.code);
    return fr;
  };

  I.setAll = function (all) {
    if (!I.active) return;
    I.active.all = !!all;
    I.open(I.active.code, { floor: I.active.floor, all: I.active.all });
    if (AG.UI && AG.UI.showInteriorPanel) AG.UI.showInteriorPanel(I.active.code);
  };

  I.clearance = function () { return 0; };

  I.desc = function (code, f) {
    const rec = I.cache[code];
    if (!rec) return null;
    const fr = rec.floors[f];
    const L = fr ? fr.layout : planFloor(rec.plan, rec.bld, f);
    return { layout: L, floorsN: rec.floorsN, bld: rec.bld, plan: rec.plan };
  };

  I.floorList = function (code, f) {
    const rec = I.cache[code];
    if (!rec) return [];
    const L = rec.floors[f] ? rec.floors[f].layout : planFloor(rec.plan, rec.bld, f);
    return L.rooms.map((r) => ({
      name: r.name, kind: r.kind,
      area: Math.round(r.w * r.d)
    }));
  };

  /* 拾取房间：把相机射线投到当前楼层平面上，再做矩形判定 */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const _o = new THREE.Vector3();
  const _d = new THREE.Vector3();

  I.pick = function (cx, cy) {
    if (!I.active || I.active.all) return null;
    const rec = I.cache[I.active.code];
    const fr = rec.floors[I.active.floor];
    if (!fr) return null;
    const L = fr.layout;
    const rect = document.body.getBoundingClientRect();
    ndc.x = (cx / rect.width) * 2 - 1;
    ndc.y = -(cy / rect.height) * 2 + 1;
    ray.setFromCamera(ndc, AG.app.camera);
    _o.copy(ray.ray.origin);
    _d.copy(ray.ray.direction);
    if (Math.abs(_d.y) < 1e-4) return null;
    const py = L.y0 + Math.min(1.6, L.fh * 0.4);
    const t = (py - _o.y) / _d.y;
    if (t <= 0) return null;
    const {x:lx,z:lz}=AG.World.worldToFloor(rec.bld,_o.x+_d.x*t,_o.z+_d.z*t);
    for (let i = 0; i < L.rooms.length; i++) {
      const r = L.rooms[i];
      if (lx >= r.x0 && lx <= r.x1 && lz >= r.z0 && lz <= r.z1) {
        return {
          name: r.name, kind: r.kind, floor: I.active.floor,
          area: Math.round(r.w * r.d), w: r.w, d: r.d, index: i
        };
      }
    }
    return null;
  };

  I.count = function () {
    return { buildings: Object.keys(I.cache).length, floors: I.built, rooms: I.rooms };
  };
})(window.AG);
