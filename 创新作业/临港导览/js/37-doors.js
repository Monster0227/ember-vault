/* Doors, accessible thresholds and shared circulation for the walkable floor plans. */
(function (AG) {
  'use strict';
  const entrances = new Map();
  const ray = new THREE.Raycaster();
  const origin = new THREE.Vector3(), inward = new THREE.Vector3();
  const button = document.querySelector('#useDoor');
  const actions = document.querySelector('#doorActions');
  const down = document.querySelector('#floorDown');
  let action = null, pending = null, layer, solid, glazing, timber;
  let lastKey = '', previousLabel = '';
  const signs = new Map(), shownSigns = [];
  const cube = new THREE.BoxGeometry(1,1,1);
  const transform = new THREE.Object3D(), tint = new THREE.Color();

  // Find the facade at pedestrian height. Some buildings have a recessed entrance or a courtyard.
  function entrance(code) {
    if (entrances.has(code)) return entrances.get(code);
    const b = AG.World.bld[code];
    if (!b || !AG.World.program[code]) return null;
    if(b.portal){
      const p=b.portal, pos=AG.World.floorToWorld(b,p.x,p.z), n=AG.World.floorToWorld(b,p.x+p.nx,p.z+p.nz);
      const nx=n.x-pos.x,nz=n.z-pos.z;
      if(AG.UI.canStandOutside(pos.x+nx*3.2,pos.z+nz*3.2)){
        const d={code,x:pos.x,z:pos.z,nx,nz,angle:0,target:0,h:2.52,width:2.22};
        entrances.set(code,d);return d;
      }
    }
    const east = code === 'A0' || b.eastEntrance;
    const order = b.frontYaw ? [[b.frontSin,b.frontCos]] :
      east ? [[1,0],[0,1],[0,-1],[-1,0]] : [[0,1],[0,-1],[1,0],[-1,0]];
    const offset = { B4:15.9, C10:8.8, D2:0 }[code] || 0;
    const reach = Math.max(b.w,b.d,35)+18;
    b.group.updateWorldMatrix(true,true);
    let fallback = null;
    for (const [nx,nz] of order) {
      for (const lateral of [offset, -0.23*(nx?b.d:b.w), 0.23*(nx?b.d:b.w)]) {
        origin.set(b.x + nx*reach + nz*lateral,code==='A0'?2.55:1.34,b.z + nz*reach - nx*lateral);
        inward.set(-nx,0,-nz); ray.set(origin,inward); ray.far=reach+2;
        const hit=ray.intersectObject(b.group,true)[0];
        const offsetOut=hit ? reach-hit.distance+0.13 : (nx?b.w:b.d)/2+0.12;
        const x=b.x+nx*offsetOut+nz*lateral, z=b.z+nz*offsetOut-nx*lateral;
        const door={code,x,z,nx,nz,angle:0,target:0,h:2.52,width:2.22};
        fallback ||= door;
        if (AG.UI.canStandOutside(x+nx*3.2,z+nz*3.2)) {
          entrances.set(code,door);
          return door;
        }
      }
    }
    entrances.set(code,fallback);
    return fallback;
  }

  function landing(L) {
    if(L.stair) return {x:L.stair.center,z:L.stair.front+.72};
    return {x:L.w/2-L.reserve+.48,z:-L.d/2+L.rd+L.corr/2};
  }
  function midpoint(d) {
    const m=(d.a+d.b)/2;
    return d.axis==='x' ? [m,d.at] : [d.at,m];
  }
  function nearSegment(x,z,ax,az,bx,bz,radius) {
    const dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
    return (x-ax-t*dx)**2+(z-az-t*dz)**2<radius*radius;
  }
  function canStand(L,x,z) {
    const r=0.19;
    if(Math.abs(x)>L.w/2-r || Math.abs(z)>L.d/2-r) return false;
    for(const w of L.walls) {
      const along=w.axis==='x'?x:z, across=w.axis==='x'?z:x;
      if(along>w.a-r && along<w.b+r && Math.abs(across-w.at)<w.half+r) return false;
    }
    for(const d of L.walkDoors || L.doors) {
      const along=d.axis==='x'?x:z, across=d.axis==='x'?z:x;
      if(along<d.a-r || along>d.b+r || Math.abs(across-d.at)>d.b-d.a+r) continue;
      // Campus exits swing out of the gallery, leaving its circulation width usable.
      const len=d.b-d.a-0.08, sign=d.exit?-d.side:d.side, swing=d.angle;
      if(nearSegment(along,across,d.a+0.04,d.at,d.a+0.04+len*Math.cos(swing),d.at+sign*len*Math.sin(swing),r+0.03)) return false;
    }
    for(const room of L.rooms) {
      if(x<room.x0-r || x>room.x1+r || z<room.z0-r || z>room.z1+r) continue;
      if(room.solids?.some(s=>Math.abs(x-s.x)<s.hw+r && Math.abs(z-s.z)<s.hd+r)) return false;
    }
    if(L.hallSolids?.some(s=>Math.abs(x-s.x)<s.hw+r && Math.abs(z-s.z)<s.hd+r)) return false;
    if(AG.Stairwells.profile(L.stair,x,z)===-1) return false;
    return true;
  }
  function freePoint(L,p,room) {
    if(canStand(L,p.x,p.z)) return p;
    for(let radius=.18;radius<Math.max(room.w,room.d);radius+=.24) {
      for(let dir=0;dir<16;dir++) {
        const x=p.x+radius*Math.cos(dir*Math.PI/8),z=p.z+radius*Math.sin(dir*Math.PI/8);
        if(x>room.x0+.2 && x<room.x1-.2 && z>room.z0+.2 && z<room.z1-.2 && canStand(L,x,z)) return {x,z};
      }
    }
    return landing(L);
  }

  function furnishHall(mb,L,code) {
    const wood=mb.finish('wood'), metal=mb.finish('metal'), paint=mb.finish('paint');
    const end=-L.w/2, aisleZ=-L.d/2+L.rd+L.corr/2, y=L.y0;
    L.hallSolids=[];
    // Recessed drinking station at the end of the gallery, with bottle bay, tap, drain and controls.
    const x=end+.32;
    metal.box(0x818e89,x,y+.49,aisleZ,.46,.94,.80);
    metal.box(0xb8c1b9,x-.14,y+1.17,aisleZ,.14,.43,.76);
    metal.box(0x52605d,x+.10,y+.97,aisleZ,.20,.025,.53);
    metal.box(0x465653,x-.02,y+1.23,aisleZ,.18,.043,.036);
    metal.box(0x397578,x-.045,y+1.15,aisleZ+.23,.045,.062,.065);
    L.hallSolids.push({x,z:aisleZ,hw:.23,hd:.40});
    // A bench, glazed notices and a floor directory along the east wall, outside the stair approach.
    const wallX=L.w/2-.23, benchZ=Math.min(L.d/2-1.72,aisleZ+1.85);
    if(L.d>9 && Math.abs(benchZ)>1.25 && !L.lift) {
      const bx=wallX-.28;
      for(const zz of [-.65,.65]) metal.box(0x404f4e,bx,y+.23,benchZ+zz,.33,.42,.065);
      for(const slat of [-.14,0,.14]) wood.box(0xad8966,bx+slat,y+.47,benchZ,.123,.07,1.75);
      wood.box(0xaa8665,wallX-.04,y+.73,benchZ,.06,.27,1.75);
      L.hallSolids.push({x:bx,z:benchZ,hw:.23,hd:.88});
    }
    const signZ=aisleZ;
    if(!((code==='A0'||AG.World.bld[code].eastEntrance) && L.f===1 && Math.abs(signZ)<2.3)){
      metal.box(0x414f50,wallX,y+1.70,signZ,.055,.86,1.30);
      paint.box(0xb4ac94,wallX-.037,y+1.70,signZ,.035,.76,1.20);
      [0xe8e5d9,0xb3c9ca,0xd2a886].forEach((color,i)=>{
        const pz=signZ-.37+i*.36;
        paint.box(color,wallX-.066,y+1.71,pz,.015,.46,.28);
        for(let line=0;line<3;line++) paint.box(0x78887e,wallX-.077,y+1.77-line*.062,pz,.007,.016,.18-line*.026);
      });
    }
  }

  function grain() {
    const c=document.createElement('canvas'); c.width=128;c.height=128;
    const ctx=c.getContext('2d');ctx.fillStyle='#f2eee6';ctx.fillRect(0,0,128,128);
    for(let i=0;i<120;i++){
      ctx.strokeStyle='rgba(74,46,22,'+(0.025+0.035*(.5+.5*Math.sin(i*23)))+')';
      ctx.beginPath();ctx.moveTo(i*1.11,0);ctx.bezierCurveTo(i*1.11+3,44,i*1.11-4,81,i*1.11,128);ctx.stroke();
    }
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
  }
  function initLayer() {
    if(layer) return;
    layer=new THREE.Group(); AG.app.scene.add(layer);
    const batch=(material,capacity)=>{
      const m=new THREE.InstancedMesh(cube,material,capacity);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.count=0;layer.add(m);return m;
    };
    solid=batch(new THREE.MeshStandardMaterial({roughness:.57,metalness:.26}),1700);
    glazing=batch(new THREE.MeshStandardMaterial({roughness:.25,metalness:.16,transparent:true,opacity:.72,depthWrite:false}),180);
    timber=batch(new THREE.MeshStandardMaterial({roughness:.75,map:grain()}),700);
    for(const mesh of [solid,glazing,timber]) AG.RoomView.lightFinish(mesh);
  }
  function part(batch,color,x,y,z,width,height,depth,yaw) {
    const i=batch.count;
    if(i>=batch.instanceMatrix.count) return;
    transform.position.set(x,y,z); transform.scale.set(width,height,depth);
    transform.rotation.set(0,yaw,0);transform.updateMatrix();
    batch.setMatrixAt(i,transform.matrix);batch.setColorAt(i,tint.setHex(color));batch.count++;
  }
  function leaf(x,y,z,yaw,width,h,glass,reverse,street=false,privateDoor=null) {
    const c=Math.cos(yaw),s=Math.sin(yaw);
    function piece(batch,color,along,up,depth,w,height,t) {
      part(batch,color,x+c*along+s*depth,y+up,z-s*along+c*depth,w,height,t,yaw);
    }
    if(privateDoor){
      const stall=privateDoor.stall;
      piece(solid,stall?0x688c82:0x73938a,width/2,h/2,0,width,h,.06);
      for(const face of [-1,1]){
        piece(solid,0x8fa39a,width/2,.14,face*.034,width-.063,.18,.009);
        piece(solid,0x435e55,width-.145,1.02,face*.041,.065,.18,.024);
        piece(solid,0xc8d0c6,width-.171,1.04,face*.071,.133,.037,.054);
        if(stall)piece(solid,privateDoor.latched?0xb46653:0xb3ceaf,width-.145,1.145,face*.057,.047,.036,.013);
      }
      return;
    }
    const frame=glass?solid:timber, finish=glass?0x415756:0xaf8b63;
    const lo=glass?.25:h*.52,hi=h-.20;
    piece(frame,finish,width/2,lo/2,0,width,lo,.058);
    piece(frame,finish,width/2,(h+hi)/2,0,width,h-hi,.058);
    for(const a of [.048,width-.048])piece(frame,finish,a,(hi+lo)/2,0,.096,hi-lo,.058);
    piece(glazing,street?0x789a97:0xb8d0c9,width/2,(hi+lo)/2,0,Math.max(.04,width-.18),hi-lo,.023);
    const handle=reverse?.14:width-.14;
    for(const face of [-1,1]){
      if(street){
        for(const up of [.91,1.29])piece(solid,0x89958f,handle,up,face*.071,.044,.043,.09);
        piece(solid,0xc8cec4,handle,1.10,face*.115,.043,.43,.046);
      }else{
        piece(solid,0x46544e,handle,1.04,face*.042,.045,.17,.031);
        piece(solid,0xd3d5c7,handle-.036,1.04,face*.072,.13,.028,.044);
      }
    }
    if(street){
      piece(solid,0x747e79,.23,h-.10,-.069,.32,.083,.087);
      piece(solid,0xa9afa7,.15,h-.043,-.12,.21,.022,.023);
    }
    piece(solid,0x9fa69b,width/2,.115,.033,width-.09,.16,.009);
  }

  function placard(title,sub,x,y,z,yaw,width) {
    const key=title+'|'+sub+'|'+x.toFixed(2)+'|'+z.toFixed(2);
    let m=signs.get(key);
    if(!m) {
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=100;
      const c=canvas.getContext('2d');
      c.fillStyle='#234c4b';c.fillRect(0,0,512,100);c.fillStyle='#d8bd8c';c.fillRect(0,0,9,100);
      const numeric=/^\d{3}$/.test(title);
      c.fillStyle='#ecede1';c.font=(numeric?'bold 64px ':'bold 39px ')+'"Microsoft YaHei", sans-serif';
      c.textAlign=numeric?'center':'left';
      c.fillText(title,numeric?256:24,numeric?58:48,468);
      c.textAlign='left';
      c.fillStyle='#c5d6cd';c.font='20px "Microsoft YaHei", sans-serif';
      c.fillText(sub,numeric?190:26,numeric?88:82,numeric?280:460);
      const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
      m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,toneMapped:false}));
      signs.set(key,m);layer.add(m);
    }
    m.visible=true;m.position.set(x,y,z);m.rotation.y=yaw;m.scale.set(width,width/5.12,1);shownSigns.push(m);
  }

  let campusDoors;
  function exteriorDoors() {
    if(!campusDoors){
      campusDoors=Object.keys(AG.World.program).map(entrance).filter(Boolean);
      for(const d of campusDoors)AG.campusFacades.entranceFittings(AG.World,d);
      if(AG.FoodBridge?.door)campusDoors.push(AG.FoodBridge.door);
    }
    return campusDoors;
  }
  function drawExterior(d,showSign) {
    const yaw=Math.atan2(d.nx,d.nz),c=Math.cos(yaw),s=Math.sin(yaw),w=d.width,h=d.h;
    const x=d.x+d.nx*.10,z=d.z+d.nz*.10;
    const base=d.baseY ?? AG.World.entrySillHeight?.(d.code,d.x,d.z) ?? 0;
    for(const side of [-1,1])part(solid,0x364c49,x+c*side*w/2,base+h/2,z-s*side*w/2,.095,h,.18,yaw);
    // Set the vestibule back so the moving leaves open into a visible recess.
    part(solid,0x333d3b,x-d.nx*1.32,base+h/2,z-d.nz*1.32,w-.08,h-.08,.08,yaw);
    for(const side of [-1,1]){
      part(solid,0x717a72,x+c*side*w/2-d.nx*.65,base+h/2,z-s*side*w/2-d.nz*.65,.08,h,1.32,yaw);
    }
    part(solid,0x8d9288,x-d.nx*.65,base+h,z-d.nz*.65,w,.08,1.32,yaw);
    part(solid,0x656c66,x-d.nx*.65,base+.03,z-d.nz*.65,w,.07,1.32,yaw);
    part(solid,0x3f5552,x,base+h+.06,z,w+.14,.16,.20,yaw);
    part(solid,0x65706a,x,base+.039,z,w+.18,.07,.55,yaw);
    for(const sign of [-1,1]){
      const angle=yaw+(sign<0?0:Math.PI)+(sign<0?-1:1)*d.angle;
      leaf(x+c*sign*(w/2-.045),base+.065,z-s*sign*(w/2-.045),angle,w/2-.065,h-.08,true,false,true);
    }
    if(!showSign)return;
    const name = AG.World.info[d.code]?.name || d.code;
    placard(d.level===2 ? name+' · 二楼' : name,d.level===2 ? '天桥入口  /  SKYBRIDGE' : '校园入口  /  ENTRANCE',
      x+d.nx*.12,base+h+.29,z+d.nz*.12,yaw,2.05);
  }

  function drawInterior(d,b,L) {
    const x=d.axis==='x'?d.a+.04:d.at, z=d.axis==='x'?d.at:d.a+.04;
    const swing=d.exit?-d.side:d.side;
    const yaw=d.axis==='x'?-swing*d.angle:-Math.PI/2+swing*d.angle;
    leaf(x,L.y0+.035,z,yaw,d.b-d.a-.08,d.h-.07,d.exit||d.b-d.a>1.65,false,false,d.room?.wetUse?d:null);
    const [mx,mz]=midpoint(d),face=d.exit?d.side:-d.side,nx=d.axis==='z'?face:0,nz=d.axis==='x'?face:0;
    const signYaw=Math.atan2(nx,nz),label=d.exit==='skywalk'?'二楼天桥':d.exit?'校园出口':d.room.name;
    if(d.stall){
      placard(String(d.stall).padStart(2,'0'),'淋浴隔间',d.b+nx*.07+.21,L.y0+1.80,mz+nz*.07,signYaw,.35);
    }else placard(label,/^\d{3}$/.test(label)?L.f+'楼教室':d.exit?'EXIT':L.f+'F  /  '+b.code,mx+nx*.11,L.y0+d.h+.17,mz+nz*.11,signYaw,/^\d{3}$/.test(label)?0.72:Math.min(1.18,d.b-d.a));
  }
  function refreshGeometry(items,b,L,key) {
    if(key===lastKey) return;
    lastKey=key;
    initLayer();
    glazing.material.opacity=L ? .72 : .40;
    layer.rotation.y = L ? b.frontYaw || 0 : 0;
    layer.position.set(L ? b.x : 0, 0, L ? b.z : 0);
    for(const m of shownSigns)m.visible=false;
    shownSigns.length=0;
    for(const m of [solid,glazing,timber])m.count=0;
    if(L){
      for(const d of items)drawInterior(d,b,L);
    }else{
      const nearby=AG.UI.WALK.active ? new Set(items) : null;
      for(const d of exteriorDoors())drawExterior(d,nearby ? nearby.has(d) : AG.UI.activeInfo===d.code);
    }
    if (L) {
      const hall=landing(L);
      const exit=L.f===1?'校园出口  /  EXIT':'公共楼梯  /  STAIRS';
      placard(L.f+'F  ·  '+(AG.World.info[b.code]?.name||b.code),exit,
        L.w/2-.42,L.y0+Math.min(2.27,L.fh-.43),hall.z,-Math.PI/2,1.62);
    }
    for(const m of [solid,glazing,timber]) {
      m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
    if(signs.size>80) for(const [id,m] of signs) if(!m.visible) {
      signs.delete(id);layer.remove(m);m.material.map.dispose();m.material.dispose();m.geometry.dispose();
      if(signs.size<=50)break;
    }
  }

  function floorStep(delta) {
    const inside=AG.Interiors.active;
    if(!inside || !AG.RoomView.active)return;
    AG.Interiors.setFloor(inside.floor+delta);
    AG.RoomView.enter({hall:true}); lastKey='';
  }
  function show(a) {
    action=a;
    const label=a?.label||'';
    if(label!==previousLabel) {button.querySelector('span').textContent=label;previousLabel=label;}
    if(actions.hidden!==!a)actions.hidden=!a;
    const hideDown=!(a?.kind==='stairs' && a.both);
    if(down.hidden!==hideDown)down.hidden=hideDown;
  }
  function use() {
    if(pending || !action || AG.UI.settingsOpen)return;
    const a=action,d=a.d;
    if(a.kind==='stairs'){floorStep(a.delta);return;}
    if(a.kind==='door') {
      const opening=d.target===0;
      if(d.stall && opening && d.latched && !a.within)return;
      if(!opening) {
        const p=AG.RoomView.position,b=AG.World.bld[AG.Interiors.active.code];
        const local=AG.World.worldToFloor(b,p.x,p.z);
        const along=d.axis==='x'?local.x:local.z, across=d.axis==='x'?local.z:local.x;
        if(along>d.a-.18 && along<d.b+.18 && (across-d.at)*d.side>-.22 && (across-d.at)*d.side<d.b-d.a+.18) {
          AG.UI.toast('退开一步，即可关门');return;
        }
      }
      if(d.stall)d.latched=!opening && a.within;
      d.target=opening?1.58:0;
    } else {
      d.target=1.48;pending={d,kind:a.kind,code:a.code};
    }
    show(null);
  }
  function update(dt) {
    const indoor=AG.RoomView.active,walking=AG.UI.WALK.active;
    if(!indoor && !walking) {
      if(!AG.Interiors.active){
        // All exterior leaves stay visible in the overview, using just two instance batches.
        refreshGeometry(exteriorDoors(),null,null,'campus/'+(AG.UI.activeInfo||''));
        layer.visible=true;
      } else if(layer){layer.visible=false;lastKey='';}
      if(pending){pending.d.angle=pending.d.target=0;pending=null;}
      show(null);return;
    }
    const p=indoor?AG.RoomView.position:AG.UI.WALK.pos;
    const inside=AG.Interiors.active;
    const b=indoor?AG.World.bld[inside.code]:null, L=indoor?AG.RoomView.floor.layout:null;
    let best=null,dist=Infinity,items=[],localVisitor,key=indoor?inside.code+'/'+L.f:'outside';
    if(layer)layer.visible=true;
    function offer(distance,a){if(distance<dist){dist=distance;best=a;}}
    if(indoor) {
      localVisitor=AG.World.worldToFloor(b,p.x,p.z);
      const {x:px,z:pz}=localVisitor;
      const onStairs=AG.RoomView.onStairs;
      for(const [i,d] of (L.walkDoors || L.doors).entries()){
        const [x,z]=midpoint(d),gap=Math.hypot(px-x,pz-z);
        if(gap<23 || d===pending?.d){items.push(d);key+=':'+i;}
        if(d.stall){
          const r=d.inside, within=px>r.x0 && px<r.x1 && pz>r.z0 && pz<r.z1;
          // Moving away via the floor selector vacates a latched cubicle.
          if(!within)d.latched=false;
          if(!onStairs && gap<1.98 && AG.RoomView.room===d.room && (within ||
              (pz-d.at)*d.side<=0 && px>d.a-.42 && px<d.b+.42)){
            const verb=d.target?(within?'关门上锁':'关门'):(d.latched?'解锁开门':'开门');
            offer(gap,{d,within,kind:'door',label:verb+' · '+d.stall+' 号淋浴隔间'});
          }
        }else if(!onStairs && gap<2.05)offer(gap,{d,kind:d.exit?'exit':'door',code:inside.code,label:d.exit==='skywalk'?'走上二楼天桥':d.exit?'开门回到校园':(d.target?'关门':'开门')+' · '+d.room.name});
      }
      const landingPos=landing(L),gap=Math.hypot(px-landingPos.x,pz-landingPos.z);
      const max=AG.Interiors.cache[inside.code].floorsN;
      if(!onStairs && gap<1.45 && max>1)offer(gap+.20,{kind:'stairs',delta:L.f<max?1:-1,both:L.f>1&&L.f<max,label:L.f<max?'上楼 · '+(L.f+1)+'F':'下楼 · '+(L.f-1)+'F'});
    } else {
      for(const [code,building] of Object.entries(AG.World.bld)) {
        if(!AG.World.program[code] || Math.hypot(p.x-building.x,p.z-building.z)>Math.max(building.w,building.d)*.65+42)continue;
        const main=entrance(code),upper=code==='C10' && AG.FoodBridge?.door;
        for(const d of upper ? [main,upper] : [main]) {
          const gap=Math.hypot(p.x-d.x,p.z-d.z);
          if(gap<38 || d===pending?.d){items.push(d);key+=':'+code+'/'+(d.level||1);}
          const outward=(p.x-d.x)*d.nx+(p.z-d.z)*d.nz;
          const base=d.baseY ?? AG.World.entrySillHeight?.(code,d.x,d.z) ?? 0;
          if(gap<6.65 && outward>-.55 && p.y>base+.32 && p.y<base+3.3)
            offer(gap,{kind:'enter',d,code,label:'进入 · '+(AG.World.info[code]?.name||code)+(d.level===2?'二楼':'')});
        }
      }
    }
    if(pending && ((pending.kind==='enter')===indoor || (indoor && pending.code!==inside.code) || !items.includes(pending.d))){
      pending.d.target=0;pending=null;
    }
    for(const d of items) {
      const diff=d.target-d.angle, delta=Math.sign(diff)*Math.min(Math.abs(diff),dt*5.4);
      if(d.stall && delta){
        // Keep the moving leaf clear of someone who steps into its sweep mid-animation.
        const steps=Math.ceil(Math.abs(delta)/.085), hinge=d.a+.04, length=d.b-d.a-.08;
        for(let j=0;j<steps;j++){
          const angle=d.angle+delta/steps;
          if(nearSegment(localVisitor.x,localVisitor.z,hinge,d.at,hinge+length*Math.cos(angle),
              d.at+d.side*length*Math.sin(angle),.208))break;
          d.angle=angle;
        }
      }else d.angle+=delta;
      key+=','+d.angle.toFixed(3)+(d.latched?'L':'');
    }
    refreshGeometry(items,b,L,key);
    if(pending && pending.d.angle>1.22) {
      const go=pending;pending=null;go.d.target=go.d.angle=0;
      show(null);lastKey='';
      if(go.kind==='enter'){
        AG.UI.openInterior(go.code);
        if(go.d.level) AG.Interiors.setFloor(go.d.level);
        AG.RoomView.enter({hall:true,portal:go.d.level===2?'skywalk':true});
      } else {
        AG.UI.setMode('walk');
        if(go.d.exit==='skywalk') AG.FoodBridge.returnToGallery();
        else {
          const door=entrance(go.code),walk=AG.UI.WALK;
          const x=door.x+1.24*door.nx,z=door.z+1.24*door.nz;
          if(AG.UI.canStandOutside(x,z)) walk.pos.set(x,1.70+AG.World.groundHeightAt(x,z),z);
          walk.yaw=Math.atan2(-door.nx,-door.nz);
          walk.pitch=-.035;
          AG.UI.updateCamera(0);
        }
      }
      return;
    }
    show(pending||AG.UI.settingsOpen?null:best);
  }
  button.addEventListener('click',use);
  down.addEventListener('click',()=>{if(action?.kind==='stairs' && action.both)floorStep(-1);});
  AG.Doors={entrance,landing,canStand,freePoint,furnishHall,use,update};
})(window.AG);
