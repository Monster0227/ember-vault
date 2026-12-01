/* The first dining hall's second-floor gallery continues across the winter canal. */
(function (AG) {
  'use strict';
  const deckY = 5.60, halfWidth = 1.80, steps = 16, tread = .36, landing = 1.65;
  const run = steps * tread, rise = deckY / (2 * steps);
  let west, east, toe, zMid, terrace, door;
  AG.FoodBridge = {
    get door() { return door; },
    get approach() { return door && {x:toe+2,z:zMid}; },
    build, heightAt, blocksStep, reserves,
    returnToGallery() {
      const walk = AG.UI.WALK;
      walk.fly = false;
      walk.pos.set(door.x, deckY + 1.70, zMid);
      walk.yaw = -Math.PI / 2;
      walk.pitch = -.035;
      AG.UI.updateCamera(0);
    }
  };

  function treadHeight(x) {
    const distance = x - east;
    if (distance <= 0) return deckY;
    if (distance < run) return deckY - rise * (1 + Math.floor(distance / tread));
    if (distance < run + landing) return deckY / 2;
    if (x < toe) return Math.max(0, deckY / 2 - rise * (1 + Math.floor((distance - run - landing) / tread)));
    return 0;
  }

  function heightAt(x, z, footY = 0) {
    if (!door || x < west - .04 || x > toe || Math.abs(z-zMid) > halfWidth - .11) return null;
    const h = treadHeight(x);
    // The riverbank walk and the route below the dining terrace occupy a second, lower level.
    return footY >= h - .44 ? h : null;
  }

  function blocksStep(x, z, footY, nx, nz) {
    if (!door) return false;
    const h = treadHeight(Math.max(x, nx));
    const beside = Math.abs(nz-zMid);
    if (nx >= west && nx < toe && beside > halfWidth-.24 && beside < halfWidth+.22 &&
        Math.abs(footY-h) < .48) return true;
    if (nx >= west && nx < toe && beside <= halfWidth+.12 && footY < h-.44 &&
        h-footY < 2.16) return true;
    // Close the corners between the narrower river span and the wider balcony.
    const corner = x < west && nx >= west && Math.abs(nz-zMid)>halfWidth-.24 &&
      Math.abs(z-zMid)<2.34 && footY>deckY-.44;
    const balconyRail = nx >= terrace && nx < west && Math.abs(footY-deckY)<.44 &&
      nz>zMid+1.99 && nz<zMid+2.53;
    return corner || balconyRail;
  }

  function reserves(x,z,margin = 0) {
    return !!door && x > terrace-14.4-margin && x < toe+3+margin && Math.abs(z-zMid)<halfWidth+margin+1.5;
  }

  function build(W,scene) {
    if (door) return;
    const b = W.bld.C10;
    zMid = b.z + 11.62;
    terrace = b.x - 5.60;
    west = b.x + 20.60;
    east = W.canal.x(zMid) + W.canal.w / (2 * Math.cos(W.canal.at)) + 6.05;
    toe = east + 2 * run + landing;
    door = {code:'C10',level:2,baseY:deckY,x:b.x-1.20,z:b.z+9.44,nx:0,nz:1,
      width:3.76,h:3.00,angle:0,target:0};
    const g = new THREE.Group();
    g.name = '一号食堂二层跨河天桥';
    scene.add(g);
    const concrete = [], steel = [], geometry = new THREE.BoxGeometry(1,1,1);
    const pale = 0xbcc0b6, slab = 0x9b9e96, dark = 0x405952, brushed = 0x8c9992;
    function box(parts,color,x,y,z,w,h,d,angle=0) { parts.push([color,x,y,z,w,h,d,angle]); }
    function beam(parts,color,x1,y1,x2,y2,z,h,d) {
      box(parts,color,(x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1),h,d,Math.atan2(y2-y1,x2-x1));
    }
    function floor(x1,x2,y) {
      box(concrete,pale,(x1+x2)/2,y-.105,zMid,x2-x1,.21,halfWidth*2);
      for (const s of [-1,1]) box(concrete,slab,(x1+x2)/2,y-.26,zMid+s*(halfWidth-.21),x2-x1,.19,.42);
    }
    function rail(x1,y1,x2,y2) {
      const bays = Math.max(1,Math.round((x2-x1)/1.75));
      const yAt = t => y1 + t*(y2-y1);
      for (const s of [-1,1]) {
        const z = zMid+s*(halfWidth-.10);
        beam(steel,brushed,x1,y1+1.10,x2,y2+1.10,z,.081,.091);
        for (const level of [.16,.71]) beam(steel,dark,x1,y1+level,x2,y2+level,z,.048,.056);
        for (let i=0;i<=bays*6;i++) {
          const main = i%6===0, f=i/(bays*6), y=yAt(f), x=x1+(x2-x1)*f;
          box(steel,main?dark:brushed,x,y+(main?.54:.44),z,main?.074:.025,main?1.08:.54,main?.088:.026);
          if(main) box(steel,dark,x,y+.028,z,.16,.055,.18);
        }
      }
    }
    floor(west,east,deckY);
    const span = east-west, panels = Math.ceil(span/3.4);
    // Weathered steel plate girders, cross diaphragms and bolted stiffeners below the deck.
    for (const s of [-1,1]) {
      const z=zMid+s*(halfWidth-.32);
      for(const [drop,h,d] of [[.48,.57,.11],[.78,.085,.31]]) {
        box(steel,dark,(west+east)/2,deckY-drop,z,span,h,d);
      }
      for(let i=0;i<=panels;i++) {
        const x=west+i*span/panels;
        box(steel,brushed,x,deckY-.5,z+s*.07,.065,.49,.10);
        if(s>0 && i%2===0) box(steel,dark,x,deckY-.48,zMid,.13,.28,halfWidth*2-.55);
      }
    }
    for(let i=1;i<panels;i++) box(concrete,0x898e83,west+span*i/panels,deckY+.003,zMid,.025,.007,2*halfWidth-.28);
    for(const x of [west+1.0,east-.65]) {
      box(concrete,slab,x,.12,zMid,1.45,.34,2.35);
      box(concrete,0xafb4aa,x,2.32,zMid,.73,4.46,1.40);
      box(concrete,slab,x,4.66,zMid,1.05,.53,2*halfWidth-.23);
      W.colliders.push({x,z:zMid,hw:.39,hd:.72,h:4.55});
      for (const s of [-1,1]) box(steel,dark,x,4.925,zMid+s*(halfWidth-.32),.67,.12,.50);
    }
    rail(west,deckY,east,deckY);
    for(let flight=0;flight<2;flight++) {
      const start = east + flight*(run+landing), high=deckY*(1-flight*.5);
      for(let i=0;i<steps;i++) {
        const x=start+tread*(i+.5), y=high-(i+1)*rise;
        box(concrete,pale,x,y-.105,zMid,tread+.006,.21,halfWidth*2);
        box(concrete,0x7f8377,x-tread*.34,y+.002,zMid,.034,.007,2*halfWidth-.22);
      }
      for(const s of [-1,1]) beam(steel,dark,start,high-.33,start+run,high-deckY/2-.33,
        zMid+s*(halfWidth-.27),.27,.18);
      rail(start,high,start+run,high-deckY/2);
    }
    floor(east+run,east+run+landing,deckY/2);
    rail(east+run,deckY/2,east+run+landing,deckY/2);
    for (const side of [-1,1]) {
      const x=east+run+landing/2, z=zMid+side*1.23;
      box(concrete,slab,x,1.24,z,.38,2.56,.38);
      W.colliders.push({x,z,hw:.19,hd:.19,h:2.52});
    }
    const apron = W.fn.groundPlane(4.4,3.85,W.M.path,toe+2.08,zMid,.097);
    g.add(apron);
    const approachX=toe+2, sidewalkZ=W.bridges.find(b=>b.name==='生活区南桥').z-7.7;
    const footpathStart=zMid+1.85;
    g.add(W.fn.groundPlane(2.65,sidewalkZ-footpathStart,W.M.path,approachX,(footpathStart+sidewalkZ)/2,.065));
    W.walkSegments.push({x1:approachX,z1:zMid,x2:approachX,z2:sidewalkZ,width:2.65,kind:'footpath'});
    for(const [x,y] of [[east-.54,deckY],[toe+.58,.098]]) {
      for(let i=0;i<4;i++) box(concrete,0xc7b387,x+i*.074,y+.014,zMid,.041,.021,halfWidth*2-.55);
    }
    // One direction sign faces the road approach; a second is legible from the foot of the stairs.
    const signX=toe-.20, signZ=zMid+halfWidth+.47;
    const signStyle={bg:'#355450',color:'#f2eee0',subColor:'#d2cfb4',size:77};
    box(steel,dark,signX,.81,signZ-.08,.13,1.62,.12);
    box(steel,dark,signX,1.72,signZ,1.96,.57,.09);
    W.fn.addSign(g,'← 一号食堂　二楼','DINING HALL 1   /   LEVEL 2',signX,1.72,signZ+.05,1.92,.53,signStyle);
    const bladeX=east+run+landing/2, bladeZ=zMid-halfWidth+.12;
    box(steel,dark,bladeX-.08,3.62,bladeZ,.11,1.63,.11);
    box(steel,dark,bladeX,4.49,bladeZ,.09,.56,1.92);
    W.fn.addSign(g,'↑ 一号食堂　2F','SKYBRIDGE   /   DINING HALL',bladeX+.05,4.49,bladeZ,1.88,.52,
      {...signStyle,ry:Math.PI/2});
    const matrix=new THREE.Object3D(),tint=new THREE.Color();
    for(const [parts,roughness,metalness] of [[concrete,.91,.01],[steel,.55,.46]]) {
      const m=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({roughness,metalness}),parts.length);
      for(const [i,p] of parts.entries()) {
        const [color,x,y,z,w,h,d,angle]=p;
        matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.rotation.z=angle;matrix.updateMatrix();
        m.setMatrixAt(i,matrix.matrix);m.setColorAt(i,tint.setHex(color));
      }
      m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();g.add(m);
    }
    W.mapShapes.push({t:'line',x1:west,z1:zMid,x2:toe,z2:zMid,w:halfWidth*2,c:'#bdaf94',name:'一号食堂二层天桥'});
  }
})(window.AG);
