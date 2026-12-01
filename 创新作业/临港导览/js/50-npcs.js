/* ============================================================
   50 · npcs — 校园行人：走廊式路网 + A* + 步态 + 雨伞 + 对话
   ============================================================ */
(function (AG) {
  'use strict';
  const U = AG.U;

  const N = { nodes: [], walkers: [], statics: [], indoorStudents: [], activeIndoorCount:0, debug:false };

  let pools = [];
  function groundAt(x,z) {
    return AG.World.bridgeHeightAt(x,z) ?? Math.max(.053,AG.World.groundHeightAt?.(x,z) ?? 0);
  }
  function walkable(x,z) {
    const W = AG.World, boundary = W.walkBoundary;
    let inside = false;
    for (let i=0,j=boundary.length-1; i<boundary.length; j=i++) {
      const [ax,az]=boundary[i], [bx,bz]=boundary[j];
      if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
    }
    if ((!inside && !AG.GateLife?.gateApronContains(x,z)) || W.colliders.some(c => Math.abs(x-c.x)<c.hw+.34 && Math.abs(z-c.z)<c.hd+.34)) return false;
    if (AG.UI.pickBuildings && !AG.UI.canStandOutside(x,z)) return false;
    const island=W.gateIsland;
    if (island && ((x-island.x)/(island.rx+.36))**2+((z-island.z)/(island.rz+.36))**2<1) return false;
    if (W.bridgeHeightAt(x,z)!==null) return true;
    const c=W.canal;
    if (c && z>=c.z0 && z<=c.z1 && Math.abs((x-c.x(z))*Math.cos(c.at))<c.w/2+1.10) return false;
    return !pools.some(p=>p.t==='rect' ? Math.abs(x-p.x)<p.w/2+.38 && Math.abs(z-p.z)<p.d/2+.38 :
      ((x-p.x+1)/12.8)**2+((z-p.z)/7.4)**2<1);
  }
  function clearSegment(a,b) {
    const dx=b.x-a.x, dz=b.z-a.z, steps=Math.ceil(Math.hypot(dx,dz)/.27);
    for (let j=0;j<=steps;j++) {
      const f=steps?j/steps:0;
      if (!walkable(a.x+dx*f,a.z+dz*f)) return false;
    }
    return true;
  }
  function buildGraph() {
    const W=AG.World, segments=[], pts=[], keys=new Map();
    pools=W.mapShapes.filter(s=>s.name==='水景');
    function segment(x1,z1,x2,z2) {
      const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);
      if (len>.35) segments.push({x:x1,z:z1,dx,dz,len,ts:[0,1]});
    }
    for (const s of W.walkSegments||[]) segment(s.x1,s.z1,s.x2,s.z2);
    // Walk on the paved sidewalks and use the striped crossings to change sides.
    for(const z of W.bridges.filter(b=>b.halfWidth>0).map(b=>b.z)) {
      const sidewalks=(W.walkSegments||[]).filter(s=>s.kind==='sidewalk'&&s.z1===s.z2&&Math.abs(s.z1-z)<10);
      if(!sidewalks.length)continue;
      const lo=Math.min(...sidewalks.map(s=>s.z1)),hi=Math.max(...sidewalks.map(s=>s.z1));
      for(const x of [-201,-56,40,201]) segment(x,lo,x,hi);
    }
    const gates=W.mapShapes.filter(s=>s.name&&/号门|校门/.test(s.name));
    const sites=[];
    for(const b of Object.values(W.bld)) {
      const door=AG.UI.pickBuildings&&AG.Doors.entrance(b.code);
      const site={x:door?door.x+door.nx*3.2:b.x,z:door?door.z+door.nz*3.2:b.z+b.d/2+2.4,
        tag:W.info[b.code]?.name||b.code,code:b.code};
      sites.push(site);
    }
    for(const g of gates) sites.push({x:g.x,z:g.z,tag:g.name});
    for(const s of W.mapShapes.filter(s=>s.name==='中央广场'||s.name==='田径场')) {
      sites.push({x:s.x+(s.t==='ellipse'?s.w/2+1.4:0),z:s.z,tag:s.name});
    }
    // Crossings on sloped footpaths and road shoulders must resolve to the same node.
    for(let i=0;i<segments.length;i++) for(let j=i+1;j<segments.length;j++) {
      const a=segments[i],b=segments[j],cross=a.dx*b.dz-a.dz*b.dx;
      if(Math.abs(cross)<.001) continue;
      const dx=b.x-a.x,dz=b.z-a.z;
      const t=(dx*b.dz-dz*b.dx)/cross, u=(dx*a.dz-dz*a.dx)/cross;
      if(t>=0&&t<=1&&u>=0&&u<=1) {a.ts.push(t); b.ts.push(u);}
    }
    function node(x,z) {
      const key=Math.round(x*25)+','+Math.round(z*25);
      if(keys.has(key)) return keys.get(key);
      const n={x,z,nb:[],tag:'',index:pts.length};
      keys.set(key,n);pts.push(n);return n;
    }
    function join(a,b) {
      if(a===b||a.nb.some(e=>e.i===b.index)) return;
      const w=Math.hypot(a.x-b.x,a.z-b.z);
      a.nb.push({i:b.index,w}); b.nb.push({i:a.index,w});
    }
    const ends=new Set();
    for(const s of segments) {
      const ts=[...new Set(s.ts)].sort((a,b)=>a-b);
      for(let k=1;k<ts.length;k++) {
        const a=ts[k-1],b=ts[k],steps=Math.max(1,Math.ceil((b-a)*s.len/7));
        let prev=null;
        for(let i=0;i<=steps;i++) {
          const t=a+(b-a)*i/steps, x=s.x+s.dx*t,z=s.z+s.dz*t;
          if(!walkable(x,z)) {prev=null;continue;}
          const n=node(x,z);
          if(prev&&clearSegment(prev,n)) join(prev,n);
          if(i===0||i===steps) ends.add(n);
          prev=n;
        }
      }
    }
    function attach(anchor,limit,skip) {
      const neighbors=pts.filter(n=>n!==anchor&&!skip?.has(n.index))
        .map(n=>({n,d:Math.hypot(anchor.x-n.x,anchor.z-n.z)}))
        .filter(o=>o.d<limit).sort((a,b)=>a.d-b.d);
      return neighbors.find(o=>clearSegment(anchor,o.n))?.n;
    }
    // Join lane endings to a nearby bridge, sidewalk or perpendicular shoulder.
    for (const n of ends) {
      const skip=new Set(n.nb.map(e=>e.i));
      for (const e of n.nb) pts[e.i].nb.forEach(q=>skip.add(q.i));
      const adjacent=attach(n,9,skip);
      if(adjacent) join(n,adjacent);
    }
    for(const s of sites) {
      if(!walkable(s.x,s.z)) continue;
      const n=attach(s,22);
      if(n) join(node(s.x,s.z),n);
    }
    // Disconnected pieces cannot be selected as an A* destination.
    const seen=new Set(); let largest=[];
    for(const start of pts) {
      if(seen.has(start.index)) continue;
      const component=[start];seen.add(start.index);
      for(let j=0;j<component.length;j++) for(const e of component[j].nb) {
        if(!seen.has(e.i)){seen.add(e.i);component.push(pts[e.i]);}
      }
      if(component.length>largest.length) largest=component;
    }
    const ids=new Map(largest.map((n,i)=>[n.index,i]));
    largest.forEach((n,i)=>{n.index=i;n.nb=n.nb.map(e=>({i:ids.get(e.i),w:e.w}));});
    for(const s of sites) {
      const n=largest.reduce((best,n)=>!best||Math.hypot(n.x-s.x,n.z-s.z)<Math.hypot(best.x-s.x,best.z-s.z)?n:best,null);
      if(n&&!n.tag) {n.tag=s.tag;n.siteCode=s.code;}
    }
    N.nodes=largest;
  }
  N.walkable=walkable;

  function heuristic(a, b) {
    return Math.hypot(N.nodes[a].x - N.nodes[b].x, N.nodes[a].z - N.nodes[b].z);
  }

  function findPath(start, goal) {
    if (start === goal) return [goal];
    const open = [start], came = {}, gScore = { [start]: 0 }, fScore = { [start]: heuristic(start, goal) };
    const closed = new Set();
    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if ((fScore[open[i]] || 1e9) < (fScore[open[bi]] || 1e9)) bi = i;
      const cur = open.splice(bi, 1)[0];
      if (cur === goal) {
        const path = [cur];
        let c = cur;
        while (came[c] !== undefined) { c = came[c]; path.unshift(c); }
        return path;
      }
      closed.add(cur);
      for (const e of N.nodes[cur].nb) {
        if (closed.has(e.i)) continue;
        const tentative = (gScore[cur] || 0) + e.w;
        if (gScore[e.i] === undefined || tentative < gScore[e.i]) {
          came[e.i] = cur;
          gScore[e.i] = tentative;
          fScore[e.i] = tentative + heuristic(e.i, goal);
          if (open.indexOf(e.i) === -1) open.push(e.i);
        }
      }
    }
    return [];
  }

  /* ------------------------------------------------------------
     人物模型
     ------------------------------------------------------------ */
  const CLOTHES = [[0x416883,0x303a47],[0xb57c57,0x454040],[0x7c936e,0x35413f],
    [0xe2cfa7,0x505969],[0x9c819c,0x383541],[0xbd6860,0x4c3f3a],[0x538c88,0x414f54],[0xe1ded3,0x575b63]];
  const SKIN=[0xe0b392,0xce9e7e,0xdab593,0xe9c5a9];
  const assets=new Map();
  const personMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.83,metalness:0});
  const midMat=new THREE.MeshLambertMaterial({vertexColors:true});
  function geometry(parts) {
    const result=AG.World.fn.mergeColored(parts);
    parts.forEach(p=>p.geo.dispose());
    return result;
  }
  function partsList(){
    const parts=[];
    function add(g,c,x,y,z) { parts.push({geo:g,pos:new THREE.Vector3(x,y,z),color:new THREE.Color(c)}); }
    return {
      surface(g,c){add(g,c,0,0,0);},
      oval(c,x,y,z,rx,ry,rz,pitch,roll){
        add(new THREE.SphereGeometry(1,12,8).scale(rx,ry,rz).rotateX(pitch).rotateZ(roll),c,x,y,z);
      },
      ball(c,x,y,z,rx,ry,rz){add(new THREE.SphereGeometry(1,9,6).scale(rx,ry,rz),c,x,y,z);},
      box(c,x,y,z,w,h,d){add(new THREE.BoxGeometry(w,h,d),c,x,y,z);},
      taper(c,x,y,z,top,base,height,depth=1){add(new THREE.CylinderGeometry(top,base,height,9).scale(1,1,depth),c,x,y,z);},
      limb(c,a,b,r0,r1) {
        const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);
        const g=new THREE.CylinderGeometry(r1,r0,delta.length(),8);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));
        const mid=start.add(end).multiplyScalar(.5); add(g,c,mid.x,mid.y,mid.z);
      },
      finish(){return geometry(parts);}
    };
  }
  // Elliptical contours follow changes in width, depth and forward lean at each height.
  function contour(part,color,rings,segments=16,folds=false) {
    const pos=[],idx=[],shades=[],tint=folds&&new THREE.Color(color);
    for(const [y,rx,rz,z] of rings) for(let i=0;i<segments;i++){
      const a=i*2*Math.PI/segments;
      let drape=0;
      if(folds){
        const height=y-rings[0][0],bunch=Math.exp(-(((height-.14)/.14)**2));
        drape=(.0030+.0048*bunch)*Math.sin(a*7+height*9)+.0025*Math.sin(a*4-height*12);
        const shade=.985+.035*drape/.008;
        shades.push(tint.r*shade,tint.g*shade,tint.b*shade);
      }
      pos.push((rx+drape)*Math.sin(a),y,z+(rz+drape)*Math.cos(a));
    }
    for(let j=1;j<rings.length;j++) for(let i=0;i<segments;i++){
      const a=(j-1)*segments+i,b=(j-1)*segments+(i+1)%segments;
      idx.push(a,b,b+segments,a,b+segments,a+segments);
    }
    for(let i=1;i<segments-1;i++){
      const top=(rings.length-1)*segments;
      idx.push(0,i+1,i,top,top+i,top+i+1);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
    if(folds)g.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
    g.computeVertexNormals();part.surface(g,folds?0xffffff:color);
  }
  function haircut(part,id,hair,y,z) {
    // Curved hairline at the temples, a lower nape, and an asymmetric front part.
    const pos=[],idx=[],colors=[],sides=36,rows=11,style=id%4,baseColor=new THREE.Color(hair);
    const levels=[[-.13,.046,.063,.019],[-.07,.095,.100,.016],[-.026,.108,.111,.009],
      [.019,.114,.111,.002],[.070,.113,.109,-.001],[.111,.098,.099,-.004],
      [.145,.056,.065,-.006],[.156,.002,.003,-.009]];
    for(let j=0;j<=rows;j++) for(let i=0;i<sides;i++){
      const a=i/sides*Math.PI*2,front=Math.cos(a),side=Math.sin(a);
      const edge=-.005+.044*front-(style===2?.049:.026)*Math.max(0,-front)
        -(style===1?.029:.014)*Math.sin(2*a+.6)-.037*Math.abs(side)**7;
      const h=.156+(edge-.156)*j/rows;
      let k=0;while(k<levels.length-2&&levels[k+1][0]<h)k++;
      const lo=levels[k],hi=levels[k+1],f=(h-lo[0])/(hi[0]-lo[0]);
      const w=U.lerp(lo[1],hi[1],f),d=U.lerp(lo[2],hi[2],f);
      const crown=Math.sin(j/rows*Math.PI),sweep=a+(.82-j/rows)*(.62+.13*style);
      const wave=Math.cos(sweep*(style===2?12:16)),ridge=.0023*wave*crown;
      const sweepVolume=Math.max(0,side)*(style===1?.010:.004)*crown;
      pos.push((w+.004+sweepVolume+ridge)*side,y+h+.002,z+U.lerp(lo[3],hi[3],f)+(d+.007+ridge)*front);
      const lit=.80+.22*(.5+.5*wave)*crown+.16*Math.max(0,front)*crown;
      colors.push(baseColor.r*lit,baseColor.g*lit,baseColor.b*lit);
    }
    for(let j=0;j<rows;j++)for(let i=0;i<sides;i++){
      const a=j*sides+i,b=j*sides+(i+1)%sides;
      idx.push(a,a+sides,b+sides,a,b+sides,b);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
    part.surface(g,0xffffff);
    if(style===2){
      part.ball(hair,0,y-.042,z-.110,.064,.069,.058);
      part.oval(hair,.008,y-.115,z-.145,.049,.078,.042,-.36,0);
    } else if(style===3)part.ball(hair,0,y+.060,z-.102,.069,.058,.055);
  }
  function uniformTint(color,lightness) {
    return new THREE.Color(color).offsetHSL(0,0,lightness);
  }
  // Round the shoulder and follow the elbow with continuous cross-sections.
  function armSleeve(parts,shirt,skin,side,elbow,hand,short){
    const shoulder=new THREE.Vector3(-side*.014,-.040,0);
    const e=new THREE.Vector3(...elbow),w=new THREE.Vector3(...hand);
    const sections=[[shoulder.clone().add(new THREE.Vector3(-side*.010,.073,0)),.019],
      [shoulder.clone().add(new THREE.Vector3(-side*.006,.052,0)),.054],
      [shoulder,.071],[shoulder.clone().lerp(e,.35),.067],[shoulder.clone().lerp(e,.67),.0585],
      [shoulder.clone().lerp(e,.69),.058],[shoulder.clone().lerp(e,.75),short?.052:.057],
      [shoulder.clone().lerp(e,.93),.050],[e,.049],[e.clone().lerp(w,.19),.048],
      [e.clone().lerp(w,.52),.041],[e.clone().lerp(w,.84),.034],[w,.030]];
    const pos=[],idx=[],col=[],sides=14;
    const fabric=new THREE.Color(shirt),bare=new THREE.Color(skin);
    for(let j=0;j<sections.length;j++){
      const [center,radius]=sections[j];
      const axis=sections[Math.min(j+1,sections.length-1)][0].clone().sub(sections[Math.max(0,j-1)][0]).normalize();
      const dx=new THREE.Vector3(1,0,0);dx.addScaledVector(axis,-dx.dot(axis)).normalize();
      const dz=new THREE.Vector3().crossVectors(axis,dx);
      for(let i=0;i<sides;i++){
        const a=i*2*Math.PI/sides,x=Math.sin(a),z=Math.cos(a);
        const v=center.clone().addScaledVector(dx,radius*x).addScaledVector(dz,radius*z*.96);
        pos.push(v.x,v.y,v.z);
        const c=short&&j>=6?bare:fabric;
        const fold=(!short && (j===7||j===9))?.93+.047*Math.sin(a*2):1;
        col.push(c.r*fold,c.g*fold,c.b*fold);
        if(j){const u=(j-1)*sides+i,t=(j-1)*sides+(i+1)%sides;idx.push(u,u+sides,t+sides,u,t+sides,t);}
      }
    }
    const last=(sections.length-1)*sides;
    for(let i=1;i<sides-1;i++)idx.push(0,i,i+1,last,last+i+1,last+i);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();parts.surface(g,0xffffff);
  }
  const workwear={
    teacher:[0x5b6467,0x7a6259,0x515c71,0x797163],
    staff:[0x547083,0x67756a,0x536a75,0x636f77],
    researcher:[0xd0d2c7,0xb6c7c6,0xc5cccb,0xd2c5ae],
    clinician:[0xd7ded8,0xa5c6c6,0xd2dbd9,0xb3c9c2],
    librarian:[0x68796b,0x81766d,0x646a76,0x666e64],
    cook:[0xe0d8c8,0xcad2cc,0xdcd6c8,0xd9d6ce],
    coach:[0x3c5c68,0x834942,0x455b78,0x537160]
  };
  function clothPatch(parts,color,outline,rings,offset){
    // Conform the sewn panel to the curved chest. A single flat polygon
    // disappears inside the body between its corners, particularly when seated.
    const points=outline.map(([x,y])=>new THREE.Vector2(x,y)),pos=[],idx=[],cuts=5;
    function front(x,y){
      let j=0;while(j<rings.length-2&&y>rings[j+1][0])j++;
      const a=rings[j],b=rings[j+1],t=U.clamp((y-a[0])/(b[0]-a[0]),0,1);
      const h=y-rings[0][0],w=U.lerp(a[1],b[1],t),d=U.lerp(a[2],b[2],t);
      let angle=Math.asin(U.clamp(x/w,-.97,.97)),fold;
      for(let i=0;i<2;i++){
        fold=(.003+.0048*Math.exp(-(((h-.14)/.14)**2)))*Math.sin(angle*7+h*9)+.0025*Math.sin(angle*4-h*12);
        angle=Math.asin(U.clamp(x/(w+fold),-.97,.97));
      }
      return U.lerp(a[3],b[3],t)+(d+fold)*Math.cos(angle)+offset;
    }
    for(const face of THREE.ShapeUtils.triangulateShape(points,[])){
      const [a,b,c]=face.map(i=>points[i]),start=pos.length/3;
      const reverse=(b.x-a.x)*(c.y-a.y)<(b.y-a.y)*(c.x-a.x);
      const tri=(i,j,k)=>idx.push(...(reverse?[i,k,j]:[i,j,k]));
      for(let i=0;i<=cuts;i++)for(let j=0;j<=cuts-i;j++){
        const x=a.x+(b.x-a.x)*i/cuts+(c.x-a.x)*j/cuts;
        const y=a.y+(b.y-a.y)*i/cuts+(c.y-a.y)*j/cuts;
        const n=start+i*(cuts+1)-i*(i-1)/2+j,next=n+cuts+1-i;
        pos.push(x,y,front(x,y));
        if(j<cuts-i){tri(n,next,n+1);if(j+1<cuts-i)tri(n+1,next,next+1);}
      }
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setIndex(idx);geo.computeVertexNormals();parts.surface(geo,color);
  }
  function faceMesh(parts,skin,id,base,faceZ) {
    const shape=[
      [1.463,.034,.046,.024], [1.478,.056,.071,.027], [1.500,.076,.089,.022],
      [1.524,.090,.097,.017], [1.551,.099,.103,.012], [1.579,.105,.104,.009],
      [1.598,.107,.103,.005], [1.619,.107,.105,.004], [1.653,.107,.104,.001],
      [1.686,.094,.093,-.003], [1.711,.071,.071,-.005],[1.728,.036,.042,-.006]
    ];
    const pos=[],color=[],idx=[],steps=28,baseTint=new THREE.Color(skin);
    const blush=new THREE.Color(0xb57367),jaw=(id%3-1)*.045;
    for(let j=0;j<shape.length;j++)for(let i=0;i<steps;i++){
      const [y,w,d,offset]=shape[j],a=i*Math.PI*2/steps,side=Math.sin(a),front=Math.cos(a);
      const x=w*side*(1+jaw*Math.max(0,1-(y-1.46)/.116));
      const bell=(cx,cy,rx,ry)=>Math.exp(-(((Math.abs(x)-cx)/rx)**2+((y-cy)/ry)**2));
      const cheek=bell(.060,1.565,.032,.020),brow=bell(.044,1.61,.035,.012);
      const socket=bell(.041,1.594,.023,.011),chin=bell(0,1.487,.038,.017);
      const relief=.014*cheek+.008*brow+.010*chin-.009*socket;
      pos.push(x,y+base,faceZ+offset+d*front+Math.max(0,front)*relief);
      const c=baseTint.clone().lerp(blush,Math.max(0,front)*(.12*cheek+.085*socket));
      color.push(c.r,c.g,c.b);
      if(j>0){const p=(j-1)*steps+i,q=(j-1)*steps+(i+1)%steps;
        idx.push(p,q,q+steps,p,q+steps,p+steps);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));g.setIndex(idx);g.computeVertexNormals();
    parts.surface(g,0xffffff);
  }
  function model(seed,pose,role='student') {
    const id=(seed>>>0)%8,key=id+'/'+pose+'/'+role;
    if(assets.has(key)) return assets.get(key);
    const professional=!!workwear[role];
    const shirt=professional?workwear[role][id%4]:CLOTHES[id][0];
    const pants=professional?[0x464549,0x464e51,0x5b514b,0x4a5358][id%4]:CLOTHES[id][1];
    const skin=SKIN[id%4], hair=professional&&id%3===1?0x4d4946:[0x291f1f,0x3e302c,0x342a29][id%3];
    const seated=pose==='listen'||pose==='write'||pose==='read'||pose==='eat';
    const base=seated?-.30:0, forward=seated&&pose!=='listen'?.065:0;
    const s=partsList();
    const shade=uniformTint(shirt,-.072), trim=uniformTint(shirt,.105);
    const denimSeam=uniformTint(pants,.082), bob=id%4===3;
    const bulk=[1,.96,.96,1.04,1,.965,1.035,.97][id];
    const waist=id%3===1?.163:.178;
    const ring=(y,w,d,z=0)=>[y+base,w*bulk,d,z+forward*(y-.84)/.58];
    contour(s,pants,[ring(.805,.145,.106),ring(.87,.173,.124),ring(.97,waist,.108)]);
    const torso=[ring(.91,waist+.006,.118),ring(.95,waist+.011,.125),ring(.996,waist+.003,.122),
      ring(1.035,waist+.001,.120),ring(1.065,waist,.119),ring(1.125,.181,.126),
      ring(1.21,.197,.135,.010),ring(1.27,.207,.129,.012),ring(1.315,.213,.124,.010),
      ring(1.354,.204,.101),ring(1.380,.161,.084),ring(1.393,.14,.077),ring(1.402,.081,.068)];
    contour(s,shirt,torso,32,true);
    contour(s,shade,[ring(.91,waist+.007,.119),ring(.931,waist+.012,.126)]);
    contour(s,skin,[[1.377,.076,.067,-.003],[1.407,.057,.055,-.003],[1.456,.055,.054,.002],
      [1.486,.060,.062,.010]].map(([y,w,d,z])=>[y+base,w,d,z+forward]),18);
    s.taper(id%3===1?0xcacaca:trim,0,1.398+base,forward,.073,.094,.022,.88);
    const faceZ=forward+.007;
    faceMesh(s,skin,id,base,faceZ);
    haircut(s,id,hair,1.586+base,faceZ);
    for(const side of [-1,1]){
      s.ball(skin,side*.105,1.565+base,faceZ-.002,.016,.030,.017);
      s.ball(uniformTint(skin,-.07),side*.118,1.565+base,faceZ-.002,.003,.014,.009);
      const brow=side*.041;
      s.oval(0xccbdb1,brow,1.594+base,faceZ+.099,.0176,.0048,.005,0,side*.035);
      s.oval(0x45362c,brow,1.594+base,faceZ+.103,.0062,.0048,.003,0,0);
      s.ball(0x201d1c,brow,1.594+base,faceZ+.105,.0031,.0037,.0018);
      s.oval(uniformTint(skin,-.095),brow,1.598+base,faceZ+.101,.0181,.0020,.004,0,side*.045);
      s.oval(hair,brow,1.609+base,faceZ+.104,.0205,.0038,.0038,0,side*-.085);
      if(bob)s.oval(hair,side*.101,1.566+base,faceZ-.044,.015,.064,.060,-.16,side*.05);
    }
    contour(s,skin,[[1.548,.010,.008,.118],[1.553,.016,.013,.120],[1.559,.014,.017,.120],
      [1.572,.011,.015,.114],[1.592,.008,.011,.106],[1.606,.008,.008,.103]]
      .map(([y,w,d,z])=>[y+base,w,d,faceZ+z]),14);
    const lip=new THREE.Color(skin).lerp(new THREE.Color(0xb16c65),.58);
    for(const side of [-1,1]){
      s.oval(skin,.013*side,1.553+base,faceZ+.119,.008,.005,.008,0,0);
      s.oval(uniformTint(skin,-.14),.012*side,1.550+base,faceZ+.125,.0038,.0017,.002,0,side*.20);
      s.oval(lip,.0105*side,1.527+base,faceZ+.114,.014,.0030,.0054,0,side*-.07);
    }
    s.oval(lip.clone().lerp(new THREE.Color(skin),.30),0,1.522+base,faceZ+.114,.0215,.0036,.006,0,0);
    if(id===1||id===5){
      const frame=0x514b43;
      for(const side of [-1,1]){
        const cx=.042*side;
        for(let j=0;j<12;j++){
          const a=2*Math.PI*j/12,b=2*Math.PI*(j+1)/12;
          s.limb(frame,[cx+.030*Math.cos(a),1.593+base+.018*Math.sin(a),faceZ+.112],
            [cx+.030*Math.cos(b),1.593+base+.018*Math.sin(b),faceZ+.112],.0026,.0026);
        }
        s.limb(frame,[cx+side*.028,1.595+base,faceZ+.111],[side*.105,1.594+base,faceZ+.003],.0027,.003);
      }
      s.limb(frame,[-.012,1.597+base,faceZ+.113],[.012,1.597+base,faceZ+.113],.0025,.0025);
    }
    if(professional){
      const at=(x,y,z)=>[x,y+base,z+forward*(y-.84)/.58];
      const panel=(color,points,offset=.008)=>clothPatch(s,color,points.map(q=>at(...q)),torso,offset);
      const inner=role==='clinician'?0x6e9298:role==='researcher'?0x8499a4:0xc8cbbe;
      if(role!=='cook')panel(inner,[[-.066,1.392,.068],[.066,1.392,.068],[.061,1.313,.137],[0,1.206,.148],[-.061,1.313,.137]],.0038);
      if(role==='cook'){
        s.taper(0xe6e2d6,0,1.705+base,faceZ-.009,.128,.112,.067,.87);
        s.oval(0xe4dfd0,0,1.746+base,faceZ-.006,.132,.032,.110,0,0);
        panel(0x676d61,[[-.117,1.257,.140],[.117,1.257,.140],[.150,.966,.107],[-.150,.966,.107]]);
        for(const side of [-1,1])s.limb(0x8b9081,at(side*.115,1.252,.143),at(side*.075,1.38,.082),.008,.008);
      }else if(role==='coach'){
        for(const side of [-1,1]){
          panel(trim,[[side*.087,1.393,.069],[side*.025,1.365,.100],[side*.078,1.321,.128]]);
          s.limb(0xc3c5b4,at(side*.185,1.329,.069),at(side*.187,1.225,.074),.005,.005);
        }
      }else{
        const coat=role==='researcher'||role==='clinician';
        for(const side of [-1,1]){
          const v=(x,y,z)=>[side*x,y,z];
          panel(trim,[v(.082,1.395,.068),v(.132,1.350,.100),v(.093,1.330,.129),
            v(.113,1.307,.128),v(.017,1.211,.148),v(.049,1.325,.136)]);
        }
        if(coat&&!seated){
          contour(s,shirt,[ring(.763,.207,.150),ring(.798,.202,.148),ring(.939,waist+.019,.139)]);
          s.limb(shade,at(0,.775,.151),at(0,1.216,.147),.003,.003);
        }
        for(let i=0;i<3;i++)s.ball(shade,...at(.008,1.188-i*.068,.146-i*.006),.005,.005,.003);
        panel(shirt,[[.055,1.273,.145],[.122,1.272,.121],[.118,1.199,.127],[.085,1.185,.142],[.055,1.197,.145]]);
        s.limb(trim,at(.056,1.269,.146),at(.121,1.269,.124),.0035,.0035);
        if(coat){
          s.limb(0x587986,at(.078,1.273,.142),at(.078,1.297,.139),.003,.003);
          s.limb(0x595a5c,at(.091,1.273,.139),at(.091,1.292,.135),.003,.003);
        }
      }
      if(role==='staff'||role==='librarian'||role==='teacher'){
        for(const side of [-1,1]){
          const strap=[[side*.067,1.397,.065],[side*.054,1.335,.126],[side*.025,1.24,.152],[side*.009,1.177,.154]];
          for(let j=1;j<strap.length;j++)s.limb(0x3f5c64,at(...strap[j-1]),at(...strap[j]),.0035,.0035);
        }
        s.box(0xd7d4c7,...at(0,1.145,.156),.051,.068,.005);
        s.box(0x526f7c,...at(0,1.166,.160),.045,.012,.002);
      }
    }else if(id%4===0||id%4===1) {
      s.limb(trim,[0,1.389+base,forward+.077],[0,.949+base,.126],.004,.004);
      for(const side of [-1,1]){
        s.limb(shade,[side*.104,1.063+base,.109],[side*.149,1.125+base,.090],.007,.006);
        s.limb(trim,[side*.011,1.386+base,forward+.067],[side*.076,1.339+base,forward+.108],.008,.004);
      }
    } else if(id%4===2){
      for(const y of [1.180,1.204])contour(s,trim,[ring(y,.198,.138,.008),ring(y+.007,.199,.139,.008)]);
    } else {
      s.box(0xcac3b8,.091,1.262+base,forward+.132,.041,.016,.005);
    }
    if(!professional&&!seated&&pose!=='jog'&&pose!=='stretch'&&id%3!==1){
      const bag=id%2?0x414b56:0x655d4f;
      contour(s,bag,[[.961,.091,.051,-.160],[.975,.131,.063,-.169],[1.013,.146,.071,-.182],
        [1.198,.147,.074,-.178],[1.280,.140,.072,-.159],[1.333,.107,.059,-.145],[1.345,.062,.039,-.137]]);
      contour(s,uniformTint(bag,.038),[[.99,.082,.023,-.229],[1.015,.114,.028,-.231],
        [1.116,.119,.027,-.229],[1.139,.103,.023,-.226]]);
      s.limb(0xaea79a,[-.090,1.126,-.246],[.090,1.126,-.246],.003,.003);
      s.limb(0xa5a099,[.065,1.125,-.249],[.066,1.105,-.253],.003,.004);
      for(const side of [-1,1]){
        const strip=[[.087,1.302,-.181],[.107,1.377,-.075],[.117,1.399,-.012],
          [.124,1.390,.049],[.130,1.350,.090],[.139,1.282,.116],[.126,1.065,.107],
          [.159,1.033,.071],[.174,1.027,-.027],[.139,1.044,-.141]];
        for(let j=1;j<strip.length;j++){
          const prev=strip[j-1],next=strip[j],pos=[];
          for(const [pt,k] of [[prev,-1],[prev,1],[next,1],[next,-1]])pos.push(side*pt[0]+k*.014,pt[1],pt[2]);
          const g=new THREE.BufferGeometry();
          g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
          const indices=next[1]>prev[1]?[0,2,1,0,3,2]:[0,1,2,0,2,3];
          g.setIndex(indices);g.computeVertexNormals();s.surface(g,0x525457);
          const reverse=g.clone();reverse.setIndex(indices.slice().reverse());reverse.computeVertexNormals();s.surface(reverse,0x525457);
        }
      }
    }
    const legs=[],shins=[],feet=[],arms=[];
    for(const side of [-1,1]){
      const x=side*.102,shoe=[0x43484a,0xe1dbcb,0x394151,0x857164][id%4];
      if(seated) {
        s.limb(pants,[x,.58,-.01],[x,.563,.30],.091,.067);
        s.limb(pants,[x,.563,.30],[x,.11,.318],.067,.048);
        s.oval(shoe,x,.082,.36,.066,.052,.118,-.06,0);
        s.oval(0xb7b4a9,x,.047,.371,.069,.014,.115,0,0);
      } else {
        const thigh=partsList(),calf=partsList(),foot=partsList();
        if(pose==='jog'){
          contour(thigh,skin,[[-.415,.057,.059,0],[-.22,.078,.080,.002],[-.15,.079,.080,.005]],12);
          contour(thigh,pants,[[-.249,.082,.081,.004],[-.214,.086,.083,.003],
            [-.056,.094,.098,-.002],[.029,.080,.080,-.004]],12);
          thigh.limb(0xc6c4b9,[side*.090,-.05,0],[side*.081,-.244,.003],.004,.004);
          contour(calf,skin,[[-.39,.038,.039,0],[-.257,.043,.050,-.006],[-.14,.057,.064,-.012],
            [-.044,.050,.053,0],[.015,.056,.057,.001]],12);
          calf.taper(0xe0ddcf,0,-.339,0,.044,.041,.117,1.09);
        }else{
          contour(thigh,pants,[[-.412,.060,.060,0],[-.345,.065,.067,.002],[-.17,.087,.088,.005],
            [-.045,.094,.099,-.004],[.027,.078,.080,-.004]],12);
          thigh.limb(denimSeam,[side*.090,-.038,0],[side*.062,-.391,-.004],.0025,.0025);
          contour(calf,pants,[[-.386,.047,.048,0],[-.352,.045,.049,-.002],[-.213,.059,.061,-.010],
            [-.118,.065,.071,-.011],[-.038,.058,.061,0],[.015,.058,.059,.001]],12);
          calf.taper(denimSeam,0,-.374,0,.047,.047,.014,1.05);
        }
        foot.ball(0xe0d6c4,0,.028,-.001,.043,.051,.046);
        contour(foot,0xdad5c6,[[-.085,.057,.102,.034],[-.079,.068,.117,.034],[-.061,.067,.115,.033]],14);
        contour(foot,shoe,[[-.062,.067,.114,.033],[-.043,.065,.108,.029],
          [-.027,.060,.089,.014],[.002,.046,.057,-.003],[.010,.040,.042,-.009]],14);
        for(const z of [.036,.053,.069])foot.limb(0xbebbad,[-.027,-.002,z],[.027,-.003,z+.004],.0035,.0035);
        legs.push(thigh.finish());shins.push(calf.finish());feet.push(foot.finish());
      }
      const presenting=side===1&&(pose==='teach'||pose==='assist');
      const bent=seated||presenting||pose==='inspect'||pose==='phone'||pose==='parcel'||pose==='jog'||(pose==='chat'&&side===1);
      const a=partsList(), elbow=pose==='stretch'?(side===1?[-.14,-.10,.19]:[.018,-.233,.104]):
        bent?[side*.019,-.266,.084]:[side*.018,-.254,.004];
      const hand=pose==='stretch'?(side===1?[-.34,-.085,.132]:[.170,-.092,.177]):
        bent?(presenting?[.105,-.208,.313]:pose==='inspect'?[side*-.095,-.264,.265]:
        pose==='phone'?[side*-.148,-.166,.28]:pose==='parcel'?[side*-.064,-.39,.238]:
        pose==='eat'&&side===1?[side*-.10,-.13,.214]:pose==='listen'?[side*-.026,-.34,.20]:
        pose==='read'?[side*-.083,-.245,.302]:
        [side*-.068,-.269,.316]):[side*.014,-.502,.043];
      armSleeve(a,shirt,skin,side,elbow,hand,(!professional&&id%3===0)||role==='coach'||role==='cook');
      const direction=new THREE.Vector3(...hand).sub(new THREE.Vector3(...elbow)).normalize();
      const palm=new THREE.Vector3(...hand).addScaledVector(direction,.030);
      const tip=palm.clone().addScaledVector(direction,.048);
      a.limb(skin,hand,tip.toArray(),.031,.026);
      a.oval(skin,palm.x,palm.y,palm.z,.034,.041,.026,bent?-.88:-.06,side*.07);
      for(let finger=0;finger<4;finger++){
        const start=tip.clone();start.x+=(finger-1.5)*.012*side;
        const end=start.clone().addScaledVector(direction,[.028,.038,.040,.033][finger]);
        end.z+=bent?.006:.012;
        a.limb(skin,start.toArray(),end.toArray(),.0072,.0052);
      }
      a.limb(skin,[palm.x-side*.023,palm.y,palm.z+.009],
        [tip.x-side*.031,tip.y+.006,tip.z+.023],.012,.008);
      if(seated) {
        const armGeo=a.finish().translate(side*.205,1.351+base,forward);
        arms.push(armGeo);
      } else arms.push(a.finish());
    }
    if(pose==='phone')s.box(0x292d33,0,1.22,.287,.097,.16,.014);
    if(pose==='inspect'){
      s.box(0x555d60,0,1.083,.302,.260,.014,.152);
      s.box(0xc8d6d6,0,1.092,.302,.240,.004,.131);
    }
    if(pose==='parcel'){
      s.box(0xb89365,0,1.01,.241,.31,.215,.265);
      s.box(0xdbbe88,0,1.12,.242,.051,.006,.262);
      s.box(0xe9e2cf,.092,1.12,.252,.095,.007,.074);
    }
    if(pose==='read') {
      s.box(0x607f85,0,.815,.355,.30,.023,.21);
      s.box(0xe5ddc9,0,.831,.355,.281,.014,.194);
    }
    if(pose==='eat') {
      s.taper(0xded7bd,0,.797,.410,.099,.058,.060);
      s.taper(0xcba065,0,.824,.410,.085,.081,.008);
      for(const x of [.109,.120])s.limb(0x8c6544,[x,.917,.28],[x-.036,.864,.383],.005,.004);
    }
    if(pose==='write')s.limb(0x334b53,[.116,.797,.362],[.139,.840,.292],.005,.006);
    let trunk=s.finish();
    if (seated) {
      const all=[{geo:trunk,pos:new THREE.Vector3(),color:new THREE.Color(0xffffff)}];
      arms.forEach(g=>all.push({geo:g,pos:new THREE.Vector3(),color:new THREE.Color(0xffffff)}));
      trunk=geometry(all); arms.length=0;
    }else if(['stand','teach','inspect','assist','stretch'].includes(pose)){
      // A static occupant needs a single mesh, including the arms and the soles.
      const white=new THREE.Color(0xffffff);
      const all=[{geo:trunk,pos:new THREE.Vector3(0,.040,0),color:white}];
      for(let i=0;i<2;i++){
        const side=i?1:-1,footZ=side*.038;
        all.push({geo:arms[i],pos:new THREE.Vector3(side*.205,1.391,0),color:white},
          {geo:legs[i],pos:new THREE.Vector3(side*.102,.900,0),color:white},
          {geo:shins[i].rotateX(-side*.087),pos:new THREE.Vector3(side*.102,.488,0),color:white},
          {geo:feet[i].rotateY(side*.08),pos:new THREE.Vector3(side*.102,.085,footZ),color:white});
      }
      trunk=geometry(all);arms.length=legs.length=shins.length=feet.length=0;
    }
    const asset={trunk,arms,legs,shins,feet}; assets.set(key,asset);return asset;
  }
  N.indoorGeometry=(seed,pose,role)=>model(seed,pose,role).trunk;

  const canopyAssets=new Map();
  const canopyFabric=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.76,side:THREE.DoubleSide});
  function umbrellaAsset(seed){
    const colours=[[0x375369,0x405f75],[0x814c48,0x905e56],[0x69775b,0x788568],[0x706480,0x80728e],[0x55616a,0x69737a]];
    const key=seed%colours.length;
    if(canopyAssets.has(key))return canopyAssets.get(key);
    const parts=partsList();
    parts.limb(0x646b6e,[0,.12,0],[0,1.105,0],.009,.008);
    parts.limb(0x393b3b,[0,.13,0],[0,.043,0],.019,.019);
    parts.limb(0x393b3b,[0,.043,0],[-.038,.020,0],.019,.018);
    parts.limb(0x393b3b,[-.038,.020,0],[-.065,.060,0],.018,.015);
    const panels=8, sections=[[.012,1.114],[.29,1.061],[.51,.973],[.586,.894]];
    for(let n=0;n<panels;n++){
      const vertices=[],indices=[];
      for(const [r,y] of sections)for(let k=0;k<5;k++){
        const s=k*.25,a=(n+s)*Math.PI*2/panels;
        const sag=Math.sin(s*Math.PI)*.028*(r/.586)**2;
        vertices.push(r*Math.sin(a),y-sag,r*Math.cos(a));
      }
      for(let row=0;row<3;row++)for(let col=0;col<4;col++){
        const i=row*5+col;indices.push(i,i+5,i+1,i+1,i+5,i+6);
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      g.setIndex(indices);g.computeVertexNormals();parts.surface(g,colours[key][n%2]);
      const a=n*Math.PI*2/panels,dx=Math.sin(a),dz=Math.cos(a);
      parts.limb(0x585955,[.018*dx,1.078,.018*dz],[.32*dx,1.024,.32*dz],.005,.004);
      parts.limb(0x585955,[.32*dx,1.024,.32*dz],[.584*dx,.890,.584*dz],.004,.005);
    }
    parts.ball(0x384140,0,1.119,0,.024,.018,.024);
    const geo=parts.finish();canopyAssets.set(key,geo);return geo;
  }
  function opensUmbrella(person,falling){
    const p=person.position;
    return falling && AG.Weather.coverHeightAt(p.x,p.z)<p.y+2.2;
  }

  function buildPed(seed,pose='walking'){
    const asset=model(seed,pose),grp=new THREE.Group(),body=new THREE.Group(),shoulders=new THREE.Group();
    shoulders.position.y=.91;body.add(shoulders);
    const add=(g,x,y,z,parent=body)=>{
      const mesh=new THREE.Mesh(g,personMat);mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;
    };
    const height=.935+(seed%9)*.015;body.scale.setScalar(height);
    add(asset.trunk,0,-.91,0,shoulders);
    const arms=asset.arms.map((g,i)=>add(g,(i?1:-1)*.205,.441,0,shoulders));
    const legs=asset.legs.map((g,i)=>add(g,(i?1:-1)*.102,.86,0));
    const shins=asset.shins.map((g,i)=>add(g,0,-.412,0,legs[i]));
    const feet=asset.feet.map((g,i)=>add(g,0,-.403,0,shins[i]));
    const umb=new THREE.Mesh(umbrellaAsset(seed),canopyFabric);
    umb.castShadow=true;
    umb.position.set(.20,.13,.11);umb.rotation.z=.09;umb.visible=false;shoulders.add(umb);
    grp.add(body);
    grp.userData={body,shoulders,legs,shins,feet,arms,umb,phase:seed*1.74,pose,seed};
    gait(grp,0,0,false);
    return grp;
  }

  // The stance foot travels backwards as the hips advance. Solve the knee and
  // ankle separately so the sole stays level on the ground through that phase.
  function gait(p,distance,speed,jog){
    const u=p.userData, lift= jog?.145:.083;
    const halfStride=jog?.320:.235, strength=Math.min(1,speed/.75);
    const scale=u.body.scale.y;
    u.phase+=distance*Math.PI/(halfStride*2*scale);
    if(!p.visible)return;
    const bounce=(1-strength)*.036-strength*(jog?.029:.015)*Math.cos(u.phase*2);
    u.body.position.y=bounce*scale;
    u.shoulders.rotation.y=(jog?.092:.060)*Math.cos(u.phase)*strength;
    u.shoulders.rotation.z=.017*Math.sin(u.phase)*strength;
    u.shoulders.rotation.x=(jog?.078:.018)*strength;
    for(let i=0;i<2;i++){
      const phase=u.phase+i*Math.PI;
      const f=((phase/(Math.PI*2))%1+1)%1;
      const swing=f>=.5,s=swing?(f-.5)*2:f*2;
      const travel=swing?Math.cos(s*Math.PI)*-halfStride:halfStride*(1-2*s);
      const z=travel*strength;
      const height=.86-.086+bounce-(swing?Math.sin(Math.PI*s)*lift*strength:0);
      const len=Math.hypot(z,height),upper=.412,lower=.403;
      const knee=Math.acos(U.clamp((len*len-upper*upper-lower*lower)/(2*upper*lower),-1,1));
      const hip= -Math.atan2(z,height)-Math.acos(U.clamp((upper*upper+len*len-lower*lower)/(2*upper*len),-1,1));
      u.legs[i].rotation.x=hip;u.shins[i].rotation.x=knee;
      u.feet[i].rotation.x=-hip-knee+(swing?.22*Math.sin(2*Math.PI*s)*strength:0);
      if(speed>0||u.pose==='walking'||u.pose==='jog'){
        u.arms[i].rotation.x=(jog?.40:.30)*Math.cos(phase)*strength;
        u.arms[i].rotation.z=(i?1:-1)*(.028+.015*Math.sin(phase)*strength);
        if(i===1 && u.umb.visible)u.arms[i].rotation.x=-.32;
      }
    }
  }
  N.gait=gait;
  
  function bubbleTex(text) {
    const c = U.canvas(512, 160, (x, w, h) => {
      x.clearRect(0, 0, w, h);
      const fontSize = 34;
      x.font = '500 ' + fontSize + 'px "Microsoft YaHei","PingFang SC",sans-serif';
      const tw = Math.min(w - 60, x.measureText(text).width);
      const bw = tw + 44, bh = 70;
      const bx = (w - bw) / 2, by = 18, rr = 14;
      x.fillStyle = 'rgba(12,16,22,.9)';
      x.strokeStyle = 'rgba(120,190,255,.8)';
      x.lineWidth = 2.5;
      x.beginPath();
      x.moveTo(bx + rr, by);
      x.lineTo(bx + bw - rr, by); x.quadraticCurveTo(bx + bw, by, bx + bw, by + rr);
      x.lineTo(bx + bw, by + bh - rr); x.quadraticCurveTo(bx + bw, by + bh, bx + bw - rr, by + bh);
      x.lineTo(bx + 18, by + bh); x.lineTo(bx + 8, by + bh + 14); x.lineTo(bx + 8, by + bh - rr);
      x.quadraticCurveTo(bx + 8, by + bh, bx + 8, by + bh - rr);
      x.lineTo(bx + rr, by + bh); x.quadraticCurveTo(bx, by + bh, bx, by + bh - rr);
      x.lineTo(bx, by + rr); x.quadraticCurveTo(bx, by, bx + rr, by + rr);
      x.closePath();
      x.fill(); x.stroke();
      x.fillStyle = '#e8f0fa';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(text, w / 2, by + bh / 2 + 1, w - 60);
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  const LINES = {
    rain: ['忘带伞了…', '这雨下得真大', '先去图文躲一下', '临港的妖风'],
    snow: ['下雪了！', '好冷，回宿舍', '临港的风更冷了'],
    clear: ['去图文自习', '食堂三楼新窗口', '今晚有电力讲座', '图书馆占座了吗', '电力科技大楼的报告'],
    day: ['上课要迟到了', '实验报告写完没', '去操场跑两圈', '这天气真舒服'],
    night: ['夜跑走起', '回宿舍打游戏', '明天早八', '湖畔风好大']
  };

  function pickLine() {
    const st = AG.state;
    const w = st.weather;
    if (st.rain>.015 && (w === 'rain' || w === 'storm')) return U.pick(LINES.rain);
    if (st.rain>.015 && w === 'snow') return U.pick(LINES.snow);
    return U.pick(LINES[st.time > 18 || st.time < 6 ? 'night' : 'day']);
  }

  function showBubble(w, text) {
    if (w.bubble) {
      w.el.userData.body.remove(w.bubble);
      w.bubble.material.map.dispose();
      w.bubble.material.dispose();
      w.bubble = null;
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: bubbleTex(text), transparent: true, depthTest: false, depthWrite: false, toneMapped: false
    }));
    sp.scale.set(2.6, 0.81, 1);
    sp.position.set(0, 2.3, 0);
    sp.renderOrder = 30;
    w.el.userData.body.add(sp);
    w.bubble = sp;
    w.bubbleT = 3.6;
  }

  const PEOPLE_CLEARANCE=.72;
  const people=[];
  function touchesDisc(ax,az,bx,bz,px,pz,radius,allowExit){
    const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz;
    const qx=px-ax,qz=pz-az;
    const along=qx*dx+qz*dz;
    if(allowExit && l2>0 && along<=0 && qx*qx+qz*qz<radius*radius)return false;
    const f=l2>0?U.clamp(along/l2,0,1):0;
    return (qx-dx*f)**2+(qz-dz*f)**2<radius*radius;
  }
  function closePeople(x,z,y,range,actor,includePlayer){
    const near=[];
    for(const p of people){
      if(p===actor)continue;
      const q=p.position;
      if(Math.abs(q.x-x)<range&&Math.abs(q.z-z)<range&&Math.abs(q.y-y)<1.48)near.push(p);
    }
    const player=AG.UI?.WALK;
    if(includePlayer&&player?.active&&!AG.RoomView?.active&&!AG.Transit?.riding){
      const q=player.pos;
      if(Math.abs(q.x-x)<range&&Math.abs(q.z-z)<range&&Math.abs(q.y-1.7-y)<1.48)near.push(playerDisc);
    }
    return near;
  }
  const playerDisc={get position(){return AG.UI.WALK.pos;},userData:{}};
  function crowdBlocked(near,ax,az,bx,bz,radius,actor){
    for(const person of near){
      const q=person.position;
      const gap=actor?.userData.umb?.visible&&person.userData.umb?.visible?Math.max(radius,1.23):radius;
      if(touchesDisc(ax,az,bx,bz,q.x,q.z,gap,true))return true;
    }
    return false;
  }
  function vehicleClearance(px,pz,x,z,yaw,length,width){
    const dx=px-x,dz=pz-z,c=Math.cos(yaw),s=Math.sin(yaw);
    const longitudinal=Math.abs(dx*c-dz*s)-length;
    const lateral=Math.abs(dx*s+dz*c)-width;
    // Signed box distance with round corners for the pedestrian's body radius.
    return Math.hypot(Math.max(0,longitudinal),Math.max(0,lateral))+
      Math.min(0,Math.max(longitudinal,lateral));
  }
  function vehicleBlocks(ax,az,bx,bz,foot){
    if(!AG.state.traffic)return false;
    for(const v of AG.Vehicles.cars){
      const box=v.userData.roadBody;if(!box||!v.visible)continue;
      const q=v.position,extent=box.length+1.25+Math.hypot(bx-ax,bz-az);
      if(Math.abs(bx-q.x)>extent||Math.abs(bz-q.z)>extent||foot>q.y+box.height||foot<q.y-1.5)continue;
      const end=vehicleClearance(bx,bz,q.x,q.z,v.rotation.y,box.length,box.width);
      if(end<.33){
        const start=vehicleClearance(ax,az,q.x,q.z,v.rotation.y,box.length,box.width);
        if(end<=start+.00001)return true;
      }
    }
    return false;
  }
  N.vehicleYields=function(vehicle,x,z,yaw,foot){
    const q=vehicle.position,box=vehicle.userData.roadBody;
    const near=closePeople(x,z,foot,box.length+2,vehicle,true);
    for(const p of near){
      if(p!==playerDisc && !AG.state.peds)continue;
      const point=p.position;
      const end=vehicleClearance(point.x,point.z,x,z,yaw,box.length,box.width);
      if(end<.52){
        const start=vehicleClearance(point.x,point.z,q.x,q.z,vehicle.rotation.y,box.length,box.width);
        if(end<=start+.00001)return true;
      }
    }
    // A second vehicle on the same lane also waits behind a yielding vehicle.
    const cs=Math.cos(yaw),sn=Math.sin(yaw);
    for(const other of AG.Vehicles.cars){
      if(other===vehicle||!other.visible||!other.userData.roadBody)continue;
      if(Math.cos(other.rotation.y-yaw)<.89)continue;
      const dx=other.position.x-x,dz=other.position.z-z,along=dx*cs-dz*sn;
      if(along>0 && along<box.length+other.userData.roadBody.length+.55 &&
         Math.abs(dx*sn+dz*cs)<box.width+other.userData.roadBody.width+.04)return true;
    }
    return false;
  };
  // Used by the player, gate lanes and jogging lanes as well as free pedestrians.
  // Keeping actors separate from walkable() leaves the A* graph valid as they move.
  N.actorBlocked=function(ax,az,bx,bz,foot,actor=null){
    if(vehicleBlocks(ax,az,bx,bz,foot))return true;
    if(!AG.state.peds)return false;
    const near=closePeople(ax,az,foot,Math.hypot(bx-ax,bz-az)+1.4,actor,!!actor);
    return crowdBlocked(near,ax,az,bx,bz,PEOPLE_CLEARANCE,actor);
  };
  N.seatBlocked=function(floor,ax,az,bx,bz){
    if(!AG.state.peds||floor!==indoorFloor)return false;
    for(const s of visibleSpots){
      if(Math.abs(s.localX-bx)>.96||Math.abs(s.localZ-bz)>.96)continue;
      if(touchesDisc(ax,az,bx,bz,s.localX,s.localZ,.53,true))return true;
    }
    return false;
  };
  const turns=[0,.62,-.62,1.12,-1.12,1.53,-1.53];
  function stepTowards(w,target,distance){
    const pos=w.el.position,dx=target.x-pos.x,dz=target.z-pos.z,remaining=Math.hypot(dx,dz);
    if(remaining<.002)return 0;
    const step=Math.min(distance,remaining),heading=Math.atan2(dx,dz);
    const near=closePeople(pos.x,pos.z,pos.y,2.9,w.el,true);
    for(const turn of turns){
      // Walkers meeting head-on both keep to their own right. Test a full
      // shoulder width ahead, so they can start passing before they touch.
      const angle=heading+turn,fx=Math.sin(angle),fz=Math.cos(angle);
      const x=pos.x+step*fx,z=pos.z+step*fz;
      const look=Math.min(Math.max(step,.75),remaining);
      if(near.length && crowdBlocked(near,pos.x,pos.z,pos.x+look*fx,pos.z+look*fz,PEOPLE_CLEARANCE,w.el))continue;
      if(vehicleBlocks(pos.x,pos.z,pos.x+look*fx,pos.z+look*fz,pos.y))continue;
      // The straight centreline was sampled when the graph was built.
      if((turn!==0 || !w.onEdge) && !walkable(x,z))continue;
      if(AG.GateLife?.blocksWing(x,z))continue;
      w.onEdge=w.onEdge&&turn===0;
      pos.set(x,.006+groundAt(x,z),z);
      w.el.rotation.y=U.angleLerp(w.el.rotation.y,angle,Math.min(1,distance*5));
      return step;
    }
    return 0;
  }

  function makeWalker(seed) {
    const r = U.rng(seed * 91 + 7);
    const el=buildPed(seed);
    let startIdx=Math.floor(((seed*.618033989)%1)*N.nodes.length);
    for(let i=0;i<N.nodes.length;i++){
      const n=N.nodes[startIdx];
      if(!N.actorBlocked(n.x,n.z,n.x,n.z,groundAt(n.x,n.z),el))break;
      startIdx=(startIdx+1)%N.nodes.length;
    }
    const node = N.nodes[startIdx];
    el.position.x = node.x; el.position.z = node.z;
    el.position.y = .006+groundAt(node.x,node.z);

    return {
      el: el, node: startIdx, path: [], speed: 1.1 + r() * 0.6,
      state: 'idle', onEdge:true, stalled:0, wait: r() * 3, bubble: null, bubbleT: 0, seed: seed, line: null
    };
  }

  function pickDestination(w) {
    const cands = [];
    N.nodes.forEach((n, i) => {
      if (i === w.node) return;
      const d = Math.hypot(n.x - w.el.position.x, n.z - w.el.position.z);
      if (d < 24) return;
      cands.push(i);
    });
    if (!cands.length) return N.nodes.length - 1;
    const named = cands.filter((i) => N.nodes[i].tag);
    if (named.length && Math.random() < 0.6) return U.pick(named);
    return U.pick(cands);
  }

  function setPath(w, goal) {
    const path = findPath(w.node, goal);
    if (!path.length) return false;
    w.path = path;
    if (w.line) {
      const pts = [w.el.position.clone()];
      path.forEach((i) => pts.push(new THREE.Vector3(N.nodes[i].x, 0.1, N.nodes[i].z)));
      w.line.geometry.dispose();
      w.line.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    }
    return true;
  }

  function trackPose(track,lane,meters) {
    // The track drawing has a 510/1024 straight between the two semicircles.
    const straight=track.rz*2*510/1024, radius=track.rx*(.95-lane*.031);
    const arc=Math.PI*radius, length=2*(straight+arc), d=meters%length;
    let x,z,angle;
    if(d<straight) {x=radius;z=straight/2-d;angle=Math.PI;}
    else if(d<straight+arc) {
      const a=(d-straight)/radius;
      x=radius*Math.cos(a);z=-straight/2-radius*Math.sin(a);angle=Math.PI+a;
    } else if(d<2*straight+arc){x=-radius;z=-straight/2+d-straight-arc;angle=0;}
    else {
      const a=(d-2*straight-arc)/radius;
      x=-radius*Math.cos(a);z=straight/2+radius*Math.sin(a);angle=a;
    }
    return {x:track.cx+x,z:track.cz+z,angle,length};
  }
  function setupRunners(scene) {
    const track=AG.World.track;
    if(!track)return;
    const count=AG.compactGPU?3:5;
    for(let i=0;i<count;i++){
      const lane=i+1, p=buildPed(121+i,'jog');
      let clear=true;
      for(let d=0;d<trackPose(track,lane,0).length;d+=.65) {
        const point=trackPose(track,lane,d);
        if(!walkable(point.x,point.z)){clear=false;break;}
      }
      if(!clear)continue;
      const stride=trackPose(track,lane,33.1*i+12);
      p.userData.run={track,lane,meters:33.1*i+12,speed:2.25+.14*i};
      p.position.set(stride.x,.175,stride.z);p.rotation.y=stride.angle;
      scene.add(p);N.statics.push(p);
      AG.World.addInteract(p,'跑步的同学',()=>U.bus.emit('toast','跑步的同学 · 还剩最后一圈。'));
    }
  }
  function setupGatherings(scene) {
    const W=AG.World,used=[];
    const probe=new THREE.Raycaster(),origin=new THREE.Vector3(),direction=new THREE.Vector3();
    const spots=[
      ['A0','read',3,'刚借完书，等同学一起走。'],['D2','chat',3,'球拍带了吗？一会儿去打球。'],
      ['D3','chat',3,'等人齐了去跑两圈。'],
      ['EXP2','parcel',3,'我取好件了，往前就是二号门。'],
      ['C10','chat',3,'我先去看看今天的窗口。'],['A8','chat',2,'吃完饭一起回教学楼。'],
      ['B3','phone',3,'今天的实验报告发到群里了。'],['B1','chat',3,'教室换到这栋楼了。'],
      ['B5','chat',2,'下节是实验课。'],['A1','phone',2,'我在门外等你。']
    ];
    const spare=Object.values(W.bld).filter(b=>!spots.some(s=>s[0]===b.code));
    for(const b of spare.filter((b,i)=>i%3===0)) spots.push([b.code,'chat',2,'我们一起走吧。']);
    let seed=88;
    for(const [code,activity,num,text] of spots) {
      const b=W.bld[code];if(!b)continue;
      const door=AG.UI.pickBuildings&&AG.Doors.entrance(code);
      const fx=door?door.nx:0,fz=door?door.nz:1;
      const tag=activity==='parcel'?'取件的同学':activity==='phone'?'看手机的同学':activity==='read'?'等候的同学':'交谈的同学';
      const front=door?{x:door.x+fx*3.2,z:door.z+fz*3.2}:{x:b.x,z:b.z+b.d/2+3.05};
      const count=AG.compactGPU?Math.min(num,2):num;
      let positions;
      const offsets=[2.95,-2.95,4.65,-4.65,7.15,-7.15];
      for (const [offset,setback] of [0,2.35,4.8].flatMap(depth=>offsets.map(offset=>[offset,depth]))) {
        const x=front.x+fz*offset+fx*setback,z=front.z-fx*offset+fz*setback;
        if(!walkable(x,z)||used.some(q=>Math.hypot(q.x-x,q.z-z)<3))continue;
        const group=[];
        for(let j=0;j<count;j++) {
          const a=j*Math.PI*2/count+.45,px=x+Math.sin(a)*.89,pz=z+Math.cos(a)*.89;
          if(!walkable(px,pz))break;
          // The broad building collider leaves the space under a canopy open.
          // Probe the built facade at body height to avoid its columns and rails.
          const floorY=groundAt(px,pz);
          // Both feet must fit on one landing, even when the group is beside a stair.
          if([[.27,0],[-.27,0],[0,.27],[0,-.27]].some(([dx,dz])=>Math.abs(groundAt(px+dx,pz+dz)-floorY)>.065))break;
          let clipped=false;
          for(const [ux,uz] of [[fx,fz],[-fx,-fz],[fz,-fx],[-fz,fx]]){
            direction.set(-ux,0,-uz);origin.set(px+ux*.84,floorY+1.05,pz+uz*.84);
            probe.set(origin,direction);probe.far=1.30;
            if(probe.intersectObject(b.group,true).length){clipped=true;break;}
          }
          if(clipped)break;
          group.push({x:px,z:pz,a});
        }
        if(group.length===count && group.every(q=>Math.abs(groundAt(q.x,q.z)-groundAt(group[0].x,group[0].z))<.12)){
          positions=group;used.push({x,z});break;
        }
      }
      if(!positions)continue;
      for(const [j,{x,z,a}] of positions.entries()) {
        const pose=activity==='read'?'phone':activity==='parcel'&&j===1?'phone':activity;
        const p=buildPed(++seed,pose);
        p.position.set(x,groundAt(x,z)+.006,z);p.rotation.y=a+Math.PI;
        p.userData.site=code;
        scene.add(p);N.statics.push(p);
        W.addInteract(p,tag,()=>U.bus.emit('toast',tag+' · '+text));
      }
    }
  }

  const indoorMat=personMat.clone();
  const indoorSpots=[];
  const visibleSpots=[];
  let indoorFloor=null;
  const occupantLabel=document.getElementById('roomOccupants');
  const roleNames={student:'学生',teacher:'教师',researcher:'实验教师',staff:'工作人员',
    librarian:'馆员',clinician:'医务人员',cook:'食堂师傅',coach:'体育教师'};

  function roomCast(code,room) {
    const name=room.name,kind=room.kind;
    if(/更衣|淋浴|浴室|洗浴|洗澡|卫生间|盥洗|洗衣|洗烘|烘干/.test(name))return null;
    if(code==='C11')return /后勤/.test(name)?{seated:'staff',pose:'write'}:
      {lead:'clinician',seated:'student',pose:'listen',visitor:/门诊|挂号|理疗|诊室/.test(name)};
    if(code==='E3')return {lead:'staff',seated:'staff',pose:'write'};
    if(code==='EXP2'||code==='D3')return {lead:'staff',seated:'student',pose:'listen',visitor:/柜台|检录|借用/.test(name)};
    if(code==='Z1'&&kind==='service')return {lead:'staff',seated:'student',pose:'listen',visitor:true};
    if(/(备餐|后厨|供餐|餐饮|面档|备菜|餐具)/.test(name) ||
      (kind==='canteen' && ['A8','C10'].includes(code)))return {lead:'cook',seated:'student',pose:'eat'};
    if(kind==='dinehall')return {seated:'student',pose:'eat'};
    if(kind==='dorm')return {seated:/教师|外教|教工/.test(name)?'teacher':'student',pose:'read'};
    if(code==='A0' && (kind==='shelf'||/借阅|书库|借还|图书|特藏|馆藏/.test(name)))
      return {lead:'librarian',seated:'student',pose:'read'};
    if(kind==='shelf')return {seated:'student',pose:'read'};
    if(kind==='class'||kind==='aud')return {lead:'teacher',seated:'student',pose:'listen'};
    if(kind==='lab')return {lead:'researcher',seated:'student',pose:'write'};
    if(kind==='gym')return {lead:code==='B4'?'student':'coach',seated:'student',pose:'listen',visitor:true};
    if(kind==='office'){
      const role=/教师|教研|辅导员|教授|导师/.test(name)?'teacher':
        /学生社团|社团|研究生|学生工作室/.test(name)?'student':'staff';
      return {seated:role,pose:'write'};
    }
    if(kind==='meeting')return {seated:/^C\d|^Z1|^B4/.test(code)?'student':'teacher',pose:'listen'};
    if(kind==='study')return {seated:'student',pose:'read'};
    if(/共享厨房|公共厨房|快递柜/.test(name))return {seated:'student',pose:'listen'};
    if(kind==='store'||kind==='service')return {lead:'staff',seated:'student',pose:'listen'};
    return {seated:'student',pose:'listen'};
  }

  function separated(x,z,point,dist) {
    return !point || (x-point.x)**2+(z-point.z)**2>=dist*dist;
  }
  // Reserve the entire swing and both approaches, including rooms with two doors.
  function clearOfDoors(doors,x,z) {
    return doors.every(d=>{
      const along=d.axis==='x'?x:z, across=d.axis==='x'?z:x;
      return along < d.a-.53 || along > d.b+.53 || Math.abs(across-d.at)>d.b-d.a+.68;
    });
  }
  function standingSpot(room,L,doors,eye,role,occupied,companion=null) {
    const cx=(room.x0+room.x1)*.5,cz=(room.z0+room.z1)*.5;
    const teaching=role==='teacher' && (room.kind==='class'||room.kind==='aud');
    const target=companion || (teaching?{x:cx,z:cz}:room.look||{x:cx,z:cz});
    // Speakers stay at the board. Other standing figures work along the edges,
    // leaving the central aisle between desks, counters or beds passable.
    const anchor=companion?{x:companion.x-.98,z:companion.z+(cz>companion.z?1:-1)*1.13}:
      teaching?{x:cx+Math.min(1.1,room.w*.22),z:room.z0+.82}:
      {x:room.x1-.85,z:room.entry?.insideZ===1?room.z1-1.15:room.z0+1.15};
    const xs=[.12,.27,.42,.58,.73,.88],zs=[.10,.25,.41,.59,.75,.90];
    const points=[anchor];
    for(const u of xs)for(const v of zs)points.push({x:room.x0+u*room.w,z:room.z0+v*room.d});
    points.sort((a,b)=>(a.x-anchor.x)**2+(a.z-anchor.z)**2-(b.x-anchor.x)**2-(b.z-anchor.z)**2);
    for(const p of points){
      const x=p.x,z=p.z;
      if(x<room.x0+.53||x>room.x1-.53||z<room.z0+.53||z>room.z1-.53)continue;
      if(!separated(x,z,eye,1.02)||!clearOfDoors(doors,x,z)||
        !occupied.every(s=>separated(x,z,s,.91)))continue;
      if(room.solids.some(s=>Math.abs(x-s.x)<s.hw+.37&&Math.abs(z-s.z)<s.hd+.37))continue;
      if(!AG.Doors.canStand(L,x,z))continue;
      return {x,z,yaw:Math.atan2(target.x-x,target.z-z)};
    }
    return null;
  }

  function populateFloor(rec,floor) {
    const L=floor.layout,code=rec.code;
    const codeSeed=Array.from(code).reduce((v,c)=>v*33+c.charCodeAt(0),3);
    for(const [index,room] of L.rooms.entries()){
      const cast=roomCast(code,room);
      if(!cast)continue;
      const random=U.rng(codeSeed+index*197+L.f*191);
      if(room.kind==='dorm' && (index+L.f)%4===1 && L.rooms.length>=4)continue;
      const doors=L.doors.filter(d=>d.room===room);
      // The room-view shortcut resolves its eye around obstructing furniture.
      const eye=AG.Doors.freePoint(L,room.eye||{x:room.x0+room.w*.2,z:room.z1-.7},room);
      const seats=(room.seats||[]).filter(s=>separated(s.x,s.z,eye,1.02)&&clearOfDoors(doors,s.x,s.z));
      const count=Math.min(AG.compactGPU?6:10,Math.max(seats.length?1:0,Math.round(seats.length*(cast.pose==='listen'?.38:.25))));
      const local=[];
      function place(p,pose,role,standing) {
        const seed=role==='student'?Math.floor(random()*8):Math.floor(random()*2);
        const spot={...AG.World.floorToWorld(rec.bld,p.x,p.z),y:L.y0+(standing?.025:.049),yaw:p.yaw+(rec.bld.frontYaw||0),
          localX:p.x,localZ:p.z,seed,pose,role,room:index};
        indoorSpots.push(spot);local.push(p);
      }
      for(let i=0;i<count;i++){
        const j=i+Math.floor(random()*(seats.length-i));
        [seats[i],seats[j]]=[seats[j],seats[i]];
        if(local.every(p=>separated(seats[i].x,seats[i].z,p,.56)))
          place(seats[i],cast.pose==='listen'&&cast.seated==='student'&&i%3===1?'write':cast.pose,cast.seated,false);
      }
      if(cast.lead||!local.length) {
        const role=cast.lead||cast.seated;
        const stand=standingSpot(room,L,doors,eye,role,local);
        if(stand) {
          const pose=role==='teacher'||role==='coach'?'teach':role==='researcher'?'inspect':
            ['staff','cook','clinician','librarian'].includes(role)?'assist':'stand';
          place(stand,pose,role,true);
          if(cast.visitor && local.length===1) {
            const visitor=standingSpot(room,L,doors,eye,'student',local,stand);
            if(visitor){
              const lead=indoorSpots[indoorSpots.length-1];
              lead.yaw=Math.atan2(visitor.x-stand.x,visitor.z-stand.z)+(rec.bld.frontYaw||0);
              place(visitor,room.kind==='gym'?'stretch':'stand','student',true);
            }
          }
        }
      }
    }
  }

  function updateIndoors(camera) {
    const state=AG.Interiors.active,rec=state&&AG.Interiors.cache[state.code];
    const floor=rec&&!state.all?rec.floors[state.floor]:null;
    if(floor!==indoorFloor){
      indoorFloor=floor;indoorSpots.length=0;
      if(floor&&!floor.low)populateFloor(rec,floor);
    }
    const oldCount=N.activeIndoorCount;
    visibleSpots.length=0;
    const room=AG.RoomView?.room,close=AG.RoomView?.active;
    let roleText='';
    if(floor && AG.state.peds && indoorSpots.length){
      const eye=close?AG.RoomView.position:camera.position;
      const list=close?indoorSpots.filter(s=>(s.x-eye.x)**2+(s.z-eye.z)**2<32*32):indoorSpots;
      const roomIndex=room?floor.layout.rooms.indexOf(room):-1;
      if(close) {
        const priority=s=>(s.x-eye.x)**2+(s.z-eye.z)**2-(s.room===roomIndex?2048:0);
        list.sort((a,b)=>priority(a)-priority(b));
      }
      const max=Math.min(list.length,AG.compactGPU?20:36);
      const roles=new Set();
      for(let i=0;i<max;i++){
        const s=list[close?i:Math.floor(i*list.length/max)];
        let p=N.indoorStudents[i];
        if(!p){
          p=new THREE.Mesh(N.indoorGeometry(s.seed,s.pose,s.role),indoorMat);
          p.castShadow=true;p.receiveShadow=true;
          N.scene.add(p);N.indoorStudents.push(p);AG.RoomView?.lightFinish?.(p);
        }
        if(p.userData.spot!==s){
          p.geometry=N.indoorGeometry(s.seed,s.pose,s.role);p.rotation.y=s.yaw;p.position.set(s.x,s.y,s.z);
          Object.assign(p.userData,{spot:s,room:s.room,role:s.role,pose:s.pose});
        }
        p.visible=true;visibleSpots.push(s);
        if(close && s.room===roomIndex)roles.add(roleNames[s.role]);
      }
      roleText=[...roles].join('、');
    }
    N.activeIndoorCount=visibleSpots.length;
    for(let i=N.activeIndoorCount;i<oldCount;i++){N.indoorStudents[i].visible=false;N.indoorStudents[i].userData.spot=null;}
    if(occupantLabel.textContent!==roleText){occupantLabel.textContent=roleText;occupantLabel.hidden=!roleText;}
  }
  function distantGeometry() {
    const s=partsList();
    contour(s,0xffffff,[[.90,.175,.115,0],[1.06,.17,.121,0],[1.29,.209,.133,.006],
      [1.35,.202,.114,.006],[1.407,.080,.068,0]],10);
    s.taper(0xd8b195,0,1.443,0,.056,.065,.096,.88);
    s.ball(0xdeba9b,0,1.585,.012,.108,.138,.110);
    s.oval(0x392e29,0,1.648,-.014,.114,.095,.113,-.14,0);
    for(const side of [-1,1]){
      s.limb(0x4a4e50,[side*.098,.91,0],[side*.104,.48,side*.038],.092,.063);
      s.limb(0x44484b,[side*.104,.48,side*.038],[side*.108,.09,side*.075],.064,.043);
      s.oval(0x5b5d5d,side*.108,.077,side*.075+.035,.061,.053,.107,0,0);
      s.limb(0xffffff,[side*.201,1.331,0],[side*.232,1.085,-side*.045],.068,.054);
      s.limb(0xffffff,[side*.232,1.085,-side*.045],[side*.247,.873,-side*.084],.054,.034);
      s.ball(0xd8b195,side*.247,.842,-side*.084,.034,.053,.032);
    }
    const g=s.finish(),c=g.getAttribute('color');
    const tint=new Float32Array(c.count);
    for(let i=0;i<c.count;i++)tint[i]=c.getX(i)>.99&&c.getY(i)>.99?1:0;
    g.setAttribute('clothTint',new THREE.BufferAttribute(tint,1));return g;
  }
  function configureDetails(scene) {
    
    // Use the instance palette on garments only. Faces, hair and shoes keep
    // their base colours when switching between the two levels of detail.
    midMat.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float clothTint;\n'+shader.vertexShader.replace('#include <color_vertex>',
        THREE.ShaderChunk.color_vertex.replace('vColor.xyz *= instanceColor.xyz;',
          'vColor.xyz *= mix(vec3(1.), instanceColor.xyz, clothTint);'));
    };
    const marker=new THREE.InstancedMesh(distantGeometry(),midMat,people.length);
    marker.frustumCulled=false;marker.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(marker);
    const m=new THREE.Matrix4(),colors=CLOTHES.map(c=>new THREE.Color(c[0]));
    const dir=new THREE.Vector3(),delta=new THREE.Vector3();
    N.updateDetail=function(camera) {
      updateIndoors(camera);
      const indoors=!!AG.RoomView?.active;
      const active=AG.state.peds&&!indoors;
      camera.getWorldDirection(dir);
      const cutoff=Math.min(82,innerHeight*.13/Math.tan(THREE.MathUtils.degToRad(camera.fov/2)));
      const close=active?people.filter(p=>{
        delta.subVectors(p.position,camera.position);
        p.userData.eyeDist=delta.lengthSq();
        return p.userData.eyeDist<cutoff*cutoff&&delta.dot(dir)>-1.4;
      }).sort((a,b)=>a.userData.eyeDist-b.userData.eyeDist).slice(0,AG.compactGPU?8:18):[];
      const near=new Set(close);
      let count=0;
      for(const p of people) {
        p.visible=near.has(p);
        if(active&&!p.visible) {
          m.compose(p.position,p.quaternion,p.userData.body.scale);marker.setMatrixAt(count,m);
          marker.setColorAt(count++,colors[p.userData.seed%colors.length]);
        }
      }
      marker.count=count;marker.visible=count>0;
      if(count){marker.instanceMatrix.needsUpdate=true;marker.instanceColor.needsUpdate=true;}
    };
  }

  N.build = function (scene) {
    buildGraph();
    N.scene = scene;

    const pts = [];
    N.nodes.forEach((n, i) => {
      n.nb.forEach((e) => {
        if (e.i > i) {
          const m = N.nodes[e.i];
          pts.push(new THREE.Vector3(n.x, 0.12, n.z), new THREE.Vector3(m.x, 0.12, m.z));
        }
      });
    });
    N.graphLine = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x5ad8ff, transparent: true, opacity: 0.35, depthTest: false, toneMapped: false }));
    N.graphLine.renderOrder = 20;
    N.graphLine.visible = false;
    scene.add(N.graphLine);

    N.nodeDots = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.6, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xffd479, toneMapped: false, depthTest: false }),
      N.nodes.length
    );
    const m4 = new THREE.Matrix4();
    N.nodes.forEach((n, i) => { m4.makeTranslation(n.x, 0.14, n.z); N.nodeDots.setMatrixAt(i, m4); });
    N.nodeDots.renderOrder = 21;
    N.nodeDots.visible = false;
    scene.add(N.nodeDots);

    setupGatherings(scene);
    setupRunners(scene);
    AG.GateLife.buildStudents(scene,buildPed,N.statics);
    people.push(...N.statics);
    const COUNT = N.nodes.length ? (AG.compactGPU ? 38 : 64) : 0;
    for (let i = 0; i < COUNT; i++) {
      const w = makeWalker(i + 1);
      N.walkers.push(w);people.push(w.el);
      scene.add(w.el);
      w.line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({
        color: 0x63e08c, transparent: true, opacity: 0.8, depthTest: false, toneMapped: false
      }));
      w.line.renderOrder = 22;
      w.line.visible = false;
      scene.add(w.line);

      AG.World.addInteract(w.el, '同学', () => {
        const t = pickLine();
        showBubble(w, t);
        U.bus.emit('toast', '同学 · ' + t);
      });
    }

    configureDetails(scene);
    N.setDebug(false);
  };

  N.setDebug = function (on) {
    N.debug = on;
    if (N.graphLine) N.graphLine.visible = on;
    if (N.nodeDots) N.nodeDots.visible = on;
    N.walkers.forEach((w) => { if (w.line) w.line.visible = on && w.path.length > 0; });
  };

  N.update = function (dt, t) {
    const st = AG.state;
    const show = st.peds;
    const falling=st.rain>.015 && ['rain','storm','snow'].includes(st.weather);

    N.walkers.forEach((w) => {

      if (!show) return;
      const ud = w.el.userData;

      if (w.bubbleT > 0) {
        w.bubbleT -= dt;
        if (w.bubbleT <= 0 && w.bubble) {
          ud.body.remove(w.bubble);
          w.bubble.material.map.dispose();
          w.bubble.material.dispose();
          w.bubble = null;
        }
      }

      const umbrella = opensUmbrella(w.el,falling);
      ud.umb.visible = umbrella;

      if (w.state === 'idle') {
        w.wait -= dt;
        gait(w.el,0,0,false);
        if (w.wait <= 0) {
          const goal = pickDestination(w);
          if (setPath(w, goal)) w.state = 'walk';
          else w.wait = 1.2;
        }
        return;
      }

      if (!w.path.length) { w.state = 'idle'; w.wait = 1.0 + Math.random() * 3.0; return; }

      const nextIdx=w.path[0], target=N.nodes[nextIdx], pos=w.el.position;
      const speed=w.speed*(umbrella?.90:1);
      const moved=stepTowards(w,target,speed*dt);
      const remaining=Math.hypot(target.x-pos.x,target.z-pos.z);
      w.stalled=moved>0?0:w.stalled+dt;
      if(remaining<.003 || (remaining<1.4 && w.stalled>.38)){
        w.node=nextIdx;w.path.shift();w.stalled=0;
        w.onEdge=remaining<.003;
      } else if(w.stalled>2.4){
        // A group can stop across an entire narrow path. Route again from a
        // reachable graph node, including the path back out of a cul-de-sac.
        let nearest=null,dist=Infinity;
        for(const n of N.nodes){
          const d=(n.x-pos.x)**2+(n.z-pos.z)**2;
          if(d<dist && d<144 && clearSegment(pos,n) &&
             !N.actorBlocked(pos.x,pos.z,n.x,n.z,pos.y,w.el)){nearest=n;dist=d;}
        }
        if(nearest){
          w.node=nearest.index;w.onEdge=false;setPath(w,pickDestination(w));
        }
        w.stalled=0;
      }
      gait(w.el,moved,moved>0?speed:0,false);

      if (w.line) w.line.visible = N.debug;
    });

    AG.GateLife.moveStudents(dt);
    N.statics.forEach((p, i) => {
      const u=p.userData;
      if(u.gateStudent)return;
      if(!show)return;
      if(u.run){
        const run=u.run;
        const meters=run.meters+dt*run.speed, stride=trackPose(run.track,run.lane,meters);
        if(N.actorBlocked(p.position.x,p.position.z,stride.x,stride.z,p.position.y,p)){
          gait(p,0,0,true);return;
        }
        run.meters=meters;p.position.set(stride.x,.175,stride.z);p.rotation.y=stride.angle;
        gait(p,dt*run.speed,run.speed,true);
        return;
      }
      if(!p.visible)return;
      u.umb.visible=opensUmbrella(p,falling);
      if(u.pose==='chat'){
        u.arms[1].rotation.x=-.14+.13*Math.sin(t*1.6+i);
        u.arms[0].rotation.x=.05*Math.sin(t+i);
      }
    });
  };

  N.population = function () { return N.walkers.length + N.statics.length + N.activeIndoorCount; };
  AG.NPCs = N;
})(window.AG);
