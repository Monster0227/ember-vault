/* Campus entrance scenery and routine, fictional pedestrian/traffic animation. */
(function (AG) {
  'use strict';
  const U=AG.U, W=AG.World;
  const east={x:237,z:20,rotation:Math.PI/2,number:1}, south={x:166,z:190,rotation:0,number:2};
  const sports={x:-200,z:190,rotation:0,number:3};
  const gates=[east,south,sports], lanes=[], barriers=[], cars=[];
  const paint={};
  function plantIsland(group,oval) {
    const rand=U.rng(21319);
    const turfMap=U.tex(256,256,ctx=>{
      ctx.fillStyle='#a5b67c';ctx.fillRect(0,0,256,256);
      for(let i=0;i<12500;i++){
        const x=rand()*256,y=rand()*256;
        ctx.strokeStyle=rand()>.5?'rgba(45,66,34,.26)':'rgba(222,231,167,.33)';
        ctx.lineWidth=.56+rand()*.75;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*2,y-1-rand()*3);ctx.stroke();
      }
    });
    turfMap.wrapS=turfMap.wrapT=THREE.RepeatWrapping;turfMap.repeat.set(6,4);
    const turf=new THREE.MeshStandardMaterial({map:turfMap,color:0xe4e5c9,roughness:1});
    const chips=U.tex(128,128,ctx=>{
      ctx.fillStyle='#cac5ad';ctx.fillRect(0,0,128,128);
      for(let i=0;i<2300;i++){
        ctx.fillStyle=rand()>.5?'rgba(94,89,72,.22)':'rgba(250,248,229,.77)';
        ctx.fillRect(rand()*128,rand()*128,1.0+rand()*2.4,1.0+rand()*1.6);
      }
    });
    chips.wrapS=chips.wrapT=THREE.RepeatWrapping;chips.repeat.set(5,2);
    const gravel=new THREE.MeshStandardMaterial({map:chips,roughness:1});
    const bedMap=U.tex(256,128,ctx=>{
      ctx.fillStyle='#494e37';ctx.fillRect(0,0,256,128);
      for(let i=0;i<6100;i++) {
        ctx.fillStyle=['#555c42','#6e7148','#916753','#ab6554','#8c5746'][i%5];
        ctx.fillRect(rand()*256,rand()*128,1+rand()*2,1+rand()*1.7);
      }
    });
    bedMap.wrapS=bedMap.wrapT=THREE.RepeatWrapping;bedMap.repeat.set(4,2);
    const soil=new THREE.MeshStandardMaterial({map:bedMap,roughness:1});
    oval(9.10,7.65,.232,.109,0,turf);
    oval(7.14,2.05,.287,.043,.89,gravel);
    oval(6.82,1.80,.306,.038,.89,soil);
    const verts=[],colors=[],index=[];
    function leaf(x,y,z,angle,length,width,rise,cBase,cEdge) {
      const dx=Math.cos(angle),dz=Math.sin(angle),start=verts.length/3;
      const vertex=(u,v,h,c)=>{
        verts.push(x+dx*u-dz*v,y+h,z+dz*u+dx*v);
        const col=new THREE.Color(c); colors.push(col.r,col.g,col.b);
      };
      vertex(0,0,0,cBase);vertex(length*.55,-width,rise*.54,cEdge);
      vertex(length*.44,0,rise*.68,cEdge);vertex(length,0,rise,cEdge);
      vertex(length*.55,width,rise*.54,cEdge);
      index.push(start,start+2,start+1,start+1,start+2,start+3,start+2,start+4,start+3,start,start+4,start+2);
    }
    for(let i=0;i<11;i++){
      const a=i*2.40,r=.12+rand()*.09;
      leaf(.028*Math.cos(a),.008,.028*Math.sin(a),a,r,.038+rand()*.022,.085+rand()*.10,0x334e34,i%2?0x618456:0x78955a);
    }
    for(let i=0;i<5;i++) {
      const a=i*2.4,r=i===0?.015:.056+rand()*.067, x=Math.cos(a)*r,z=Math.sin(a)*r;
      const h=.126+rand()*.083;
      leaf(0,.008,0,a,r,.013,h,0x465d37,0x7e8850);
      const dark=[0xa13c36,0xa9473b,0xbb4a38][i%3],bright=[0xd37658,0xe67e65,0xcb5e55][i%3];
      for(let k=0;k<5;k++)leaf(x,h,z,a+k*1.257,.046+rand()*.022,.025,.023+rand()*.026,dark,bright);
      for(let k=0;k<3;k++)leaf(x,h+.013,z,a+k*2.094,.027,.014,.018,0xaa6240,0xedab60);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(index);geo.computeVertexNormals();
    const patches=[];
    for(let row=0;row<10;row++){
      const z=-1.56+row*.346,edge=6.50*Math.sqrt(1-(z/1.72)**2);
      for(let x=-edge+.15;x<edge;x+=.345)patches.push([x+(rand()-.5)*.12,z+(rand()-.5)*.13]);
    }
    const bed=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}),patches.length);
    const transform=new THREE.Object3D();
    for(const [i,[x,z]] of patches.entries()){
      transform.position.set(x,.325,.89+z);transform.rotation.y=rand()*Math.PI*2;
      const s=.83+rand()*.40;transform.scale.set(s,s*(.94+rand()*.20),s);
      transform.updateMatrix();bed.setMatrixAt(i,transform.matrix);
    }
    bed.receiveShadow=true;
    const lod=new THREE.LOD();
    lod.addLevel(bed,0);lod.addLevel(new THREE.Group(),AG.compactGPU?42:65);group.add(lod);
  }
  function world(g,x,z) {
    return g===east?{x:g.x+z,z:g.z-x}:{x:g.x+x,z:g.z+z};
  }
  function local(g,x,z) {
    return g===east?{x:g.z-z,z:x-g.x}:{x:x-g.x,z:z-g.z};
  }
  function plate(group,text,sub,x,y,z,w,h,dir=1) {
    const opt={size:78,subSize:24,color:'#f4f3e4',subColor:'#d4e1dd',glow:.65,ry:dir>0?0:Math.PI};
    W.fn.addSign(group,text,sub,x,y,z,w,h,opt);
  }
  function arrow(g,x,z,direction) {
    const shape=new THREE.Shape();
    shape.moveTo(-.15,-1.55);shape.lineTo(.15,-1.55);shape.lineTo(.15,.49);
    shape.lineTo(.60,.49);shape.lineTo(0,1.62);shape.lineTo(-.60,.49);
    shape.lineTo(-.15,.49);shape.closePath();
    const m=new THREE.Mesh(new THREE.ShapeGeometry(shape),paint.line);
    m.rotation.order='YXZ';m.rotation.x=-Math.PI/2;m.rotation.y=direction>0?Math.PI:0;
    m.position.set(x,.111,z);g.add(m);
  }
  function terminal(g,site,x) {
    const M=W.M, group=new THREE.Group();group.position.x=x;g.add(group);
    const floor=site===east?.265:.104;
    const inner=site===east?-12.6:-11,kerb=site===east?6.5:2.3;
    const base=W.fn.groundPlane(2.45,kerb-inner,M.path,0,(kerb+inner)/2,floor);
    group.add(base);
    const wings=[], lights=new THREE.MeshBasicMaterial({color:0xeeb34d});
    for (const side of [-1,1]) {
      U.box(.36,.18,1.43,paint.plinth,side*.80,floor+.09,0,group);
      U.box(.29,.84,1.31,M.metal,side*.8,floor+.57,0,group);
      U.box(.30,.07,1.34,paint.teal,side*.80,floor+1.02,0,group);
      U.box(.19,.035,.72,lights,side*.8,floor+1.065,0,group);
      U.box(.083,.24,.08,M.frame,side*.80,floor+1.17,.24,group);
      const display=U.box(.23,.27,.072,paint.teal,side*.80,floor+1.36,.24,group);
      display.rotation.x=-.14;
      U.box(.15,.09,.011,lights,side*.80,floor+1.36,.292,group);
      const hinge=new THREE.Group();hinge.position.set(side*.643,floor+.68,0);group.add(hinge);
      U.box(.59,.42,.035,paint.wing,-side*.31,0,0,hinge);
      U.box(.60,.028,.039,M.metal,-side*.31,.219,0,hinge);
      wings.push(hinge);
      for(const dz of [-2.08,2.08]){
        U.cyl(.052,.07,.90,M.metal,side*1.12,floor+.45,dz,group,8);
        U.box(.06,.065,1.74,M.metal,side*1.12,floor+.83,dz-Math.sign(dz)*.84,group);
      }
      const p=world(site,x+side*.8,0);
      W.colliders.push({x:p.x,z:p.z,hw:site===east?.65:.15,hd:site===east?.15:.65,h:1.5});
    }
    U.box(2.72,.48,.16,paint.teal,0,2.82,-.84,group);
    U.box(.085,2.77,.085,M.frame,-1.22,1.43,-.84,group);
    U.box(.085,2.77,.085,M.frame,1.22,1.43,-.84,group);
    plate(group,'学生通道','PEDESTRIANS',0,2.82,-.75,2.47,.42);
    plate(group,'行人通道','PEDESTRIANS',0,2.82,-.934,2.47,.42,-1);
    for(const dz of [-3.8,site===east?5.83:1.76])group.add(W.fn.groundPlane(1.85,.41,paint.tactile,0,dz,floor+.011));
    lanes.push({site,x,floor,wings,lights,angle:0,timer:0,playerTime:0,phase:'approach'});
  }
  function vehicleLane(g,site,x,dir) {
    const M=W.M, w=site===east?6.55:4.1;
    const inner=site===east?-11.7:-12.5,outer=site===east?6.6:2.0;
    g.add(W.fn.groundPlane(w,outer-inner,M.road,x,(inner+outer)/2,.078));
    for(const side of [-1,1]) {
      g.add(W.fn.groundPlane(.105,outer-inner-.45,paint.line,x+side*(w*.50-.15),(inner+outer-.45)/2,.087));
    }
    arrow(g,x,site===east?-6.4:-8.5,dir);
    const pivotX=x+(dir>0?1:-1)*(w/2+.12),armSide=Math.sign(x-pivotX);
    U.box(.43,.16,.79,paint.plinth,pivotX,.14,0,g);
    U.box(.35,.95,.51,paint.amber,pivotX,.67,0,g);
    U.box(.36,.09,.52,paint.teal,pivotX,1.16,0,g);
    const hinge=new THREE.Group();hinge.position.set(pivotX,1.04,0);g.add(hinge);
    const armLength=w-.20;
    U.box(armLength,.125,.088,paint.line,armSide*armLength/2,0,0,hinge);
    for(let i=.45;i<armLength-.08;i+=.88)U.box(.37,.131,.092,paint.red,armSide*i,0,0,hinge);
    const lamp=new THREE.MeshBasicMaterial({color:0xe6a544});
    U.box(.16,.125,.03,lamp,pivotX,.86,.267,g);
    U.box(.16,.125,.03,lamp,pivotX,.86,-.267,g);
    const sx=pivotX+(pivotX>x?.46:-.46);
    U.box(.10,2.11,.10,M.frame,sx,1.09,1.55,g);
    U.box(1.38,.58,.12,paint.teal,sx,2.09,1.55,g);
    plate(g,dir<0?'车辆入口':'车辆出口',dir<0?'ENTRY':'EXIT',sx,2.09,1.619,1.24,.47);
    plate(g,dir<0?'车辆入口':'车辆出口',dir<0?'ENTRY':'EXIT',sx,2.09,1.477,1.24,.47,-1);
    barriers.push({site,x,dir,hinge,lamp,armSide,angle:0});
  }

  function finishEast(g) {
    const M=W.M;
    const spandrel=new THREE.MeshStandardMaterial({color:0x455456,metalness:.29,roughness:.33});
    const windowMat=new THREE.MeshStandardMaterial({color:0x759292,metalness:.36,roughness:.23});
    const limestone=new THREE.MeshStandardMaterial({color:0xc3c2b7,roughness:.83});
    for(const side of [-1,1]) {
      const x=side*23.6;
      // An open public gallery continues the colonnade on each flank. The planted
      // boundary meets the stone end wall; the interior is reached from the colonnade.
      const lodgeX=side*31.50,lodgeZ=1.85;
      U.box(8.72,.115,4.72,paint.plinth,lodgeX,.09,lodgeZ,g);
      U.box(8.72,.065,4.72,M.plaza,lodgeX,.18,lodgeZ,g);
      U.box(8.61,.16,4.54,spandrel,lodgeX,3.41,lodgeZ,g);
      U.box(9.02,.27,4.98,limestone,lodgeX,3.61,lodgeZ,g);
      U.box(8.35,3.17,.30,limestone,lodgeX,1.76,-.24,g);
      obstacle(east,lodgeX,-.24,8.35,.30,3.47);
      U.box(.40,3.19,4.38,limestone,side*35.64,1.76,lodgeZ,g);
      obstacle(east,side*35.64,lodgeZ,.4,4.38,3.44);
      for(const dx of [-3.77,0,3.77]){
        U.box(.24,3.16,.30,spandrel,lodgeX+dx,1.78,3.86,g);
        obstacle(east,lodgeX+dx,3.86,.24,.30,3.4);
      }
      for(const dx of [-2.25,2.25])U.box(1.65,.09,.16,paint.wash,lodgeX+dx,3.28,2.52,g);
      publicSeat(g,east,lodgeX-.95,.50);
      publicNotice(g,lodgeX+1.3,-.026,1,1);
      for(const z of [1.18,2.6])U.box(.16,1.56,1.06,windowMat,side*35.4,1.98,z,g);
      // Fin walls and a deep return give the opening a masonry profile from the approach.
      for(const z of [5.0,-12.8]){
        const pierX=x+side*2.98;
        U.box(.85,5.62,1.58,limestone,pierX,3.02,z,g);
        U.box(.96,.28,1.67,paint.plinth,pierX,.38,z,g);
      }
      U.box(6.77,.12,18.57,paint.soffit,x,5.72,-4,g);
      for(let z=-12;z<5.8;z+=2.18) {
        U.box(6.54,.045,.046,M.frame,x,5.648,z,g);
        U.box(.95,.04,.22,paint.luminaire,x,5.627,z+.4,g);
      }
      for(const end of [-1,1]) {
        for(let b=0;b<7;b++)
          U.box(.09,2.1,.48,paint.plinth,x+end*3.71,6.97,4.7-b*2.62,g);
      }
      U.box(3.26,.94,.19,paint.teal,x,3.85,5.55,g);
      plate(g,'一号门','GATE 1   ·   沪城环路',x,3.84,5.65,2.93,.77);
      for(let i=0;i<5;i++) {
        const px=side*(18.20+i*.62);
        U.box(.31,.105,1.97,paint.tactile,px,.145,7.3,g);
      }
    }
    // Recessed ground lights wash the stone from the flower bed.
    for(const side of [-1,1]) {
      for(let i=0;i<3;i++){
        const px=side*(1.45+i*2.43);
        U.box(.38,.07,.24,spandrel,px,.321,-1.10,g);
        U.box(.28,.022,.13,paint.luminaire,px,.367,-1.10,g);
      }
      for(let i=0;i<7;i++){
        const z=6.50+i*.56, stripeX=side*13.7;
        if(i%2===0)U.box(5.78,.034,.23,paint.tactile,stripeX,.101,z,g);
      }
    }
  }
  // A pavement polygon uses the same metre-scale texture as the campus road.
  function surface(g,points,material,y) {
    const shape=new THREE.Shape();
    points.forEach(([x,z],i)=>{if(i===0)shape.moveTo(x,-z);else shape.lineTo(x,-z);});
    shape.closePath();
    const geo=new THREE.ShapeGeometry(shape),uv=geo.attributes.uv;
    const scale=material.userData.tileMeters||4;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/scale,uv.getY(i)/scale);
    geo.rotateX(-Math.PI/2);
    const mesh=new THREE.Mesh(geo,material);mesh.position.y=y;mesh.receiveShadow=true;g.add(mesh);
  }
  function stoneFinish(color) {
    const material=new THREE.MeshStandardMaterial({color,map:paint.grain,bumpMap:paint.grain,
      roughness:.76,metalness:.04,bumpScale:.027});
    return material;
  }
  function gateLetterMaterial() {
    const map=U.tex(1536,192,(c,width,height)=>{
      c.textBaseline='middle';c.textAlign='center';
      c.font='bold 127px KaiTi, STKaiti, "Microsoft YaHei", serif';
      for(const [i,ch] of Array.from('上海电力大学').entries()){
        const x=width*(i+.52)/6;
        c.fillStyle='#302e2a';c.fillText(ch,x+2,75+3);
        c.fillStyle='#fff6df';c.fillText(ch,x,75);
      }
      c.font='35px "Segoe UI", sans-serif';c.fillStyle='#dcd3b8';c.fillText('SHANGHAI UNIVERSITY OF ELECTRIC POWER',width/2,164);
    });
    return W.addNightMaterial(new THREE.MeshStandardMaterial({map,color:0xffffff,emissive:0xffedcf,
      emissiveMap:map,alphaTest:.18,roughness:.55,metalness:.12}),.78,.06);
  }
  function engravedName(g,z,y,w,h,reverse) {
    const face=new THREE.Mesh(new THREE.PlaneGeometry(w,h),paint.lettering);
    face.position.set(0,y,z);face.rotation.y=reverse?Math.PI:0;g.add(face);
  }
  function obstacle(site,x,z,w,d,height) {
    const p=world(site,x,z);
    W.colliders.push({x:p.x,z:p.z,hw:(site===east?d:w)/2,hd:(site===east?w:d)/2,h:height});
  }
  function publicSeat(g,site,x,z) {
    for(const dz of [-.20,0,.20])U.box(2.1,.09,.17,paint.wood,x,.50,z+dz,g);
    for(const dx of [-.78,.78])U.box(.12,.43,.54,paint.brass,x+dx,.248,z,g);
    obstacle(site,x,z,2.1,.58,.57);
  }
  function publicNotice(g,x,z,front,num) {
    const body=U.box(1.42,1.16,.095,paint.brass,x,1.50,z,g);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(1.32,1.07),paint.noticeFace);
    face.position.set(x,1.50,z+front*.052);face.rotation.y=front<0?Math.PI:0;g.add(face);
    W.addInteract(body,'校门导览',()=>U.bus.emit('toast',num+'号门 · 校园导览'));
  }
  function canopyBed(g,site,x,z) {
    const stones=W.M.stone;
    U.box(2.38,.31,4.78,stones,x,.16,z,g);
    U.box(2.13,.044,4.52,paint.soil,x,.335,z,g);
    obstacle(site,x,z,2.38,4.78,.8);
    // Arching ornamental grass is gathered into one mesh per planting bed.
    const positions=[],inks=[],rng=U.rng(860+site.number+(x<0?11:29));
    for(let i=0;i<72;i++){
      const cx=x+(rng()-.5)*1.87,cz=z+(rng()-.5)*4.27;
      const h=.29+rng()*.23;
      for(let j=0;j<6;j++){
        const phi=rng()*Math.PI*2,r=.13+rng()*.16;
        const dx=Math.cos(phi),dz=Math.sin(phi),w=.025+rng()*.018;
        const root=[cx,.35,cz],a=[cx+dx*r*.45+dz*w,.35+h*.75,cz+dz*r*.45-dx*w];
        const b=[cx+dx*r*.45-dz*w,.35+h*.75,cz+dz*r*.45+dx*w],tip=[cx+dx*r,.35+h,cz+dz*r];
        positions.push(...root,...b,...a,...a,...b,...tip);
        const base=new THREE.Color(0x46543c),mid=new THREE.Color(i%4===0?0xa6a16b:0x74805a);
        const peak=new THREE.Color(i%4===0?0xc6b878:0x97a877);
        for(const c of [base,mid,mid,mid,mid,peak])inks.push(c.r,c.g,c.b);
      }
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(inks,3));geo.computeVertexNormals();
    const field=new THREE.Mesh(geo,paint.grasses);field.receiveShadow=true;g.add(field);
  }
  function buildSouthPortal(g,site,info) {
    const isTwo=site===south, halfPier=isTwo?11.7:11.45, eave=halfPier+2.6;
    const base=isTwo?5.6:5.17,height=isTwo?1.22:1.14;
    const face=isTwo?paint.basalt:paint.slate,frame=isTwo?paint.limestone:paint.sandstone;
    const m=W.M,box=(w,h,d,mat,x,y,z)=>U.box(w,h,d,mat,x,y,z,g);

    // Kerb returns widen only where the two local lanes meet Yubai Road.
    surface(g,[[-5,-16],[5,-16],[5,1.2],[5.4,2.8],[6.8,3.9],[8.7,4.9],
      [8.7,8.3],[-8.7,8.3],[-8.7,4.9],[-6.8,3.9],[-5.4,2.8],[-5,1.2]],m.road,.069);
    // Accessible, flush forecourt. The city-side landing is kept off the moving lane.
    for(const side of [-1,1]){
      const edge=side===1?8:(isTwo?7.4:7.7),center=side*edge;
      surface(g,[[side*5.07,-12],[side*(eave+1.8),-12],[side*(eave+1.8),3.30],
        [side*9.15,4.52],[side*7.08,3.44],[side*5.55,2.44],[side*5.07,.95]],m.path,.082);

      for(const px of [center-side*1.05,center+side*1.07]){
        for(const zz of [-9.8,-7.1,-4.4])box(.09,.025,1.65,paint.band,px,.099,zz);
      }
      for(const zz of [-8.6,2.62]) {
        const strip=W.fn.groundPlane(1.72,.4,paint.tactile,center,zz,.109);g.add(strip);
      }
      const pier=side*halfPier;
      // A recessed back wall and fins leave a covered walk beside each drive lane.
      box(2.66,base+.03,4.44,face,pier,base/2,0);
      box(2.76,.26,4.54,paint.darkStone,pier,.16,0);
      box(2.51,base-.38,.18,frame,pier,(base+.27)/2,2.28);
      for(let n=1;n<7;n++){
        const y=.33+n*(base-.40)/7;
        box(2.52,.027,.025,paint.band,pier,y,2.375);
        box(.018,.025,4.34,paint.band,pier-side*1.335,y,0);
      }
      for(const z of [-1.84,-.80,.24,1.28]){
        box(.23,base-.36,.18,paint.brass,pier-side*1.40,(base+.28)/2,z);
      }
      obstacle(site,pier,0,2.65,4.58,base);
      // Flush boundary connection. The gate pavilion is an open arcade with a bench.
      const corner=side*(eave+.6);
      box(2.30,1.18,.61,frame,corner,.63,0);
      box(2.37,.09,.66,paint.darkStone,corner,1.26,0);
      obstacle(site,corner,0,2.3,.61,1.3);
      if(side===-1){
        publicSeat(g,site,-halfPier-1.05,-6.95);
        canopyBed(g,site,-halfPier-1.15,-10.7);
      }else{
        publicNotice(g,pier,-2.29,-1,site.number);
        canopyBed(g,site,halfPier+1.05,-8.8);
      }
    }
    // Continuous graphite fascia, narrow stone coping and a bronze-edged soffit.
    box(eave*2,height,5.10,face,0,base+height/2,0);
    box(eave*2+.22,.115,5.25,frame,0,base+height+.054,0);
    box(eave*2-.18,.16,5.03,paint.brass,0,base-.07,0);
    box(eave*2-.32,.12,4.92,paint.soffit,0,base-.17,0);
    for(let x=-eave+1.1;x<eave-.75;x+=1.70){
      for(const s of [-1,1])box(.021,height-.04,.020,paint.darkStone,x,base+height/2,s*2.556);
      box(.030,.023,4.88,paint.band,x,base-.242,0);
    }
    for(const z of [-1.78,1.78]){
      box(2*halfPier-2.15,.032,.094,paint.wash,0,base-.249,z);
      for(const x of [-halfPier+.86,halfPier-.86])box(.11,.04,.22,paint.wash,x,base-.248,z);
    }
    for(const sign of [-1,1])
      engravedName(g,sign*2.572,base+height*.53,14.3,height*.92,sign<0);
    const tag=isTwo?'二号门':'三号门';
    const tagBlock=box(1.84,.83,.056,paint.basalt,halfPier,2.47,2.395);
    plate(g,tag,'GATE 0'+site.number,halfPier,2.47,2.427,1.72,.70,1);
    W.addInteract(tagBlock,tag,()=>U.bus.emit('toast',tag+' · 玉柏路'));
    if(site===sports){
      for(const x of [-2.55,2.55]){
        arrow(g,x,-8.5,Math.sign(-x));
        g.add(W.fn.groundPlane(.10,15.2,paint.line,x+Math.sign(x)*2.08,-3.3,.094));
      }
      for(const z of [-15.0,-10.0])g.add(W.fn.groundPlane(.12,2.4,paint.tactile,0,z,.096));
    }
    W.mapShapes.push({t:'rect',x:site.x,z:site.z,w:eave*2,d:5.25,c:'#a19787',name:info.tag});
    W.labels.push({name:site.number+'号门',x:site.x,y:base+height+2.45,z:site.z,sub:info.tagSub});
  }
  function eastForecourt(g) {
    const m=W.M;
    // These tapered approaches follow the turning traffic on both sides of the name stone.
    for(const s of [-1,1]){
      surface(g,[[s*1.1,-22],[s*6.5,-22],[s*8.25,-16.3],[s*16.78,-7.7],
        [s*17.25,-2],[s*17.25,10.9],[s*9.8,10.9],[s*9.8,-5.2],[s*1.1,-16.8]],m.road,.069);
      const x=s*23.6;
      surface(g,[[x-4.1,-14.2],[x+4.1,-14.2],[x+4.1,9.0],[x-4.1,9.0]],m.path,.076);
      for(const z of [-10.8,5.95])for(const a of [-1,1])U.box(1.05,.06,.14,paint.wash,x+a*2.17,.18,z,g);
      // Low luminous letter rail on the two glazed upper galleries.
      U.box(6.75,.085,.12,paint.brass,x,7.88,5.65,g);
      U.box(6.59,.037,.095,paint.wash,x,7.83,5.67,g);
      for(const lx of [-2.85,2.85])U.box(.049,5.28,.072,paint.wash,x+lx,3.01,5.37,g);
    }
    // Front and back approaches have an unbroken granite kerb around the planted island.
    for(const side of [-1,1]){
      const wall=U.box(14.96,.047,.13,paint.brass,0,2.222,-2.3+side*.57,g);
      wall.receiveShadow=true;
    }
  }
  function streetFrontages(scene) {
    const g=new THREE.Group();g.name='玉柏路与沪城环路门前街景';scene.add(g);
    const p=(w,d,m,x,z,y)=>g.add(W.fn.groundPlane(w,d,m,x,z,y));
    // Complete both carriageways to their common corner. Raised outer sidewalks and
    // flush crossing strips make a legible threshold from the city to the campus.
    const m=W.M;
    surface(g,[[242,-209],[253,-209],[253,200.5],[251.5,202.3],[249,203.5],
      [-205,203.5],[-205,192.0],[240,192.0],[242,191]],m.road,.058);
    surface(g,[[-212,192.0],[-201,192.0],[-201,203.5],[-201,210.2],
      [-204,217.8],[-210,243],[-217.3,244.6],[-211.4,215.7],[-209.8,207.2]],m.road,.058);
    // Sidewalks trace the exterior kerb without extending the school fence.
    surface(g,[[253,-209],[258,-209],[258,202.7],[255.6,206.0],[251,208.4],
      [-201,208.4],[-201,203.5],[249,203.5],[251.5,202.3],[253,200.5]],m.path,.064);
    const yard=m.path;
    for(const [x,z] of [[166,190],[-200,190]])p(32,1.45,yard,x,z+1.32,.061);
    const corners=[[253,-209,253,200.5],[253,200.5,251.5,202.3],[251.5,202.3,249,203.5],[249,203.5,-201,203.5]];
    for(const [ax,az,bx,bz] of corners){
      const dx=bx-ax,dz=bz-az;
      const beam=U.box(Math.hypot(dx,dz),.076,.20,paint.limestone,(ax+bx)/2,.062,(az+bz)/2,g);
      beam.rotation.y=-Math.atan2(dz,dx);
    }
    for(let z=-203;z<185;z+=11.8)if(Math.abs(z-20)>30)p(.13,3.8,paint.tactile,247.8,z,.074);
    for(let x=-197;x<240;x+=11.8)if(Math.abs(x-166)>14 && Math.abs(x+200)>14)p(3.8,.13,paint.tactile,x,197.7,.074);
    for(const site of gates){
      const e=site===east,edges=e?[-23.6,23.6]:[site===south?8:7.7];
      for(const edge of edges){
        const inner=e?6.25:2.20,outer=e?16.3:13.6;
        const localG=new THREE.Group();localG.position.set(site.x,0,site.z);localG.rotation.y=site.rotation;g.add(localG);
        for(let depth=inner+.42;depth<outer-.24;depth+=1.24)
          localG.add(W.fn.groundPlane(2.45,.49,paint.line,edge,depth,.095));
        localG.add(W.fn.groundPlane(2.40,.48,paint.tactile,edge,outer+.49,.098));
      }
    }
  }
  function build(scene,signs) {
    const standard=(color,roughness=.84,metalness=.08)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
    paint.grain=U.tex(320,192,(c,w,h)=>{
      const r=U.rng(4926),data=c.createImageData(w,h);
      for(let k=0;k<data.data.length;k+=4){
        const v=Math.min(255,Math.max(140,223+(r()-.5)*26+(r()>.984?-44:0)));
        data.data[k]=v+3;data.data[k+1]=v+2;data.data[k+2]=v;data.data[k+3]=255;
      }
      c.putImageData(data,0,0);
    });
    paint.lettering=gateLetterMaterial();
    paint.notice=U.tex(256,200,(c,w,h)=>{
      c.fillStyle='#ede9d6';c.fillRect(0,0,w,h);c.fillStyle='#3e514c';c.fillRect(0,0,w,41);
      c.fillStyle='#faf7ed';c.font='bold 23px "Microsoft YaHei",sans-serif';c.fillText('临港校区',13,29);
      c.strokeStyle='#698579';c.lineWidth=3;
      for(let j=0;j<4;j++){c.beginPath();c.moveTo(12,63+29*j);c.lineTo(160,58+29*j);c.stroke();}
      for(let j=0;j<4;j++){c.beginPath();c.moveTo(29+38*j,52);c.lineTo(24+38*j,174);c.stroke();}
      for(let i=0;i<12;i++){c.fillStyle=i===8?'#a07e53':'#a6b6a0';c.fillRect(32+i%4*37,67+Math.floor(i/4)*29,21,14);}
      c.fillStyle='#66746b';for(let j=0;j<6;j++)c.fillRect(178,64+j*17,54-(j%3)*10,3);
    });
    paint.noticeFace=new THREE.MeshStandardMaterial({map:paint.notice,roughness:.59,metalness:.08});
    paint.limestone=stoneFinish(0xe1d9c7);paint.sandstone=stoneFinish(0xc9baa0);
    paint.slate=stoneFinish(0x625f58);paint.basalt=stoneFinish(0x565d60);
    paint.darkStone=stoneFinish(0x484b47);paint.brass=standard(0x968165,.51,.46);
    paint.wood=standard(0x897058);paint.soil=standard(0x454b39);
    paint.grasses=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide});
    paint.band=standard(0x756d5f);paint.plinth=standard(0x656b69);paint.teal=standard(0x294a47,.59,.20);
    paint.soffit=standard(0xc3b8a4);paint.amber=standard(0xde8f31);
    paint.red=standard(0xad5145);paint.line=standard(0xece4ce);
    paint.wing=new THREE.MeshStandardMaterial({color:0x8abbb5,roughness:.29,metalness:.18,transparent:true,opacity:.65});
    paint.tactile=standard(0xc4ab76);
    paint.luminaire=W.addNightMaterial(new THREE.MeshStandardMaterial({color:0xf1ead6,emissive:0xffd9a1,roughness:.54}),2.8,.06);
    paint.wash=W.addNightMaterial(new THREE.MeshStandardMaterial({color:0xffedc6,emissive:0xffd3a0,roughness:.58}),3.1,.08);
    streetFrontages(scene);
    for(const site of gates) {
      const g=new THREE.Group();g.position.set(site.x,0,site.z);g.rotation.y=site.rotation;scene.add(g);
      if(site===east) {
        eastForecourt(g);finishEast(g);terminal(g,site,23.6);terminal(g,site,-23.6);
        vehicleLane(g,site,13.7,-1);vehicleLane(g,site,-13.7,1);
      } else {
        buildSouthPortal(g,site,signs[site===south?0:1]);
        terminal(g,site,site===south?8:7.7);
        if(site===south){vehicleLane(g,site,2.6,-1);vehicleLane(g,site,-2.6,1);}
      }
    }
  }
  function roundedCircuit(points) {
    const path=new THREE.CurvePath(),vec=([x,z])=>new THREE.Vector3(x,0,z),ends=[];
    for(let i=0;i<points.length;i++) {
      const a=vec(points[(i+points.length-1)%points.length]), b=vec(points[i]), c=vec(points[(i+1)%points.length]);
      const radius=Math.min(3.25,b.distanceTo(a)*.36,b.distanceTo(c)*.36);
      ends.push({b,before:b.clone().add(a.sub(b).normalize().multiplyScalar(radius)),
        after:b.clone().add(c.sub(b).normalize().multiplyScalar(radius))});
    }
    for(let i=0;i<ends.length;i++) {
      const a=ends[i],b=ends[(i+1)%ends.length];
      path.add(new THREE.QuadraticBezierCurve3(a.before,a.b,a.after));
      path.add(new THREE.LineCurve3(a.after,b.before));
    }
    const length=path.getLength(),samples=path.getSpacedPoints(Math.ceil(length/.8));
    return {length,samples};
  }
  function placeCar(car,distance=car.distance) {
    const r=car.route, samples=r.samples, f=(distance%r.length)/r.length*(samples.length-1);
    const i=Math.floor(f), a=samples[i], b=samples[i+1];
    const x=U.lerp(a.x,b.x,f-i),z=U.lerp(a.z,b.z,f-i),yaw=Math.atan2(a.z-b.z,b.x-a.x);
    if(distance!==car.distance && AG.NPCs?.vehicleYields(car.mesh,x,z,yaw,0))return;
    car.distance=distance;car.mesh.position.set(x,0,z);car.mesh.rotation.y=yaw;
  }
  function buildCars(scene,makeVehicle,allCars) {
    // These two continuous game circuits have opposite approach lanes, rounded turns and
    // a return along the decorative perimeter road. Vehicles never respawn at the gate.
    const circuits=[
      [[246.2,6.3],[237,6.3],[230,6.3],[222,18.0],[212.8,18],[212.8,154.2],[163.4,154.2],[163.4,190],[163.4,194.9],[246.2,194.9]],
      [[249.2,198.0],[168.6,198.0],[168.6,190],[168.6,158.1],[217.2,158.1],[217.2,22.1],[222,22.1],[230,33.7],[237,33.7],[249.2,33.7]]
    ].map(roundedCircuit);
    const palette=[0x647e85,0xdad4c5,0xa9b4bc,0x924d42,0x474c54,0x76876e];
    for(let i=0;i<6;i++) {
      const route=circuits[i%2],v=makeVehicle('car',palette[i],'校内车辆');
      v.userData.roadBody={length:2.24,width:.94,height:1.55};
      const car={mesh:v,route,distance:route.length*(Math.floor(i/2)/3)+(i%2?79:1.1),speed:4.0};
      placeCar(car);cars.push(car);allCars.push(v);scene.add(v);
      W.addInteract(v,'小汽车',()=>U.bus.emit('toast','校园通行车辆'));
    }
  }
  function moveCars(dt,night) {
    const show=AG.state.traffic;
    for(const bar of barriers) {
      let target=0;
      if(show)for(const car of cars) {
        const p=local(bar.site,car.mesh.position.x,car.mesh.position.z);
        if(Math.abs(p.x-bar.x)<1.6 && p.z*bar.dir>=-9.0 && p.z*bar.dir<=4.0) {target=1.43;break;}
      }
      const da=U.clamp(target-bar.angle,-dt*1.23,dt*1.75);
      bar.angle+=da;bar.hinge.rotation.z=bar.angle*bar.armSide;
      bar.lamp.color.setHex(bar.angle>1.15?0x71d2a4:0xe6a544);
    }
    for(const car of cars) {
      const v=car.mesh;v.visible=show;
      if(!show)continue;
      let drive=true;
      for(const bar of barriers){
        const p=local(bar.site,v.position.x,v.position.z);
        const ahead=-p.z*bar.dir;
        if(Math.abs(p.x-bar.x)<1.3 && ahead>1.8 && ahead<3.6 && bar.angle<1.20){drive=false;break;}
      }
      if(drive)placeCar(car,car.distance+dt*car.speed);
      v.userData.pool.material.opacity=night?.10:0;
      for(const h of v.userData.halos)h.material.opacity=night?.18:.04;
    }
  }
  function buildStudents(scene,buildPed,people) {
    for(const [i,lane] of lanes.entries()){
      const person=buildPed(57+i*9);
      person.userData.gateStudent=true;
      Object.assign(lane,{person,s:(i===0?2.35:i===1?-6.5:4.0),dir:i===1?1:-1,phase:'approach',step:i});
      placeStudent(lane,0);
      people.push(person);scene.add(person);
      W.addInteract(person,'过校门的同学',()=>U.bus.emit('toast','同学 · 今天从这边进校。'));
    }
  }
  function placeStudent(l,dt) {
    const p=world(l.site,l.x,l.s);
    l.person.position.set(p.x,l.floor+.012,p.z);
    const forward=l.site.rotation+(l.dir<0?Math.PI:0);
    l.person.rotation.y=dt?U.angleLerp(l.person.rotation.y,forward,Math.min(1,dt*7)):forward;
    const moving=dt>0&&(l.phase==='approach'||l.phase==='pass')&&!l.yielding;
    AG.NPCs.gait(l.person,moving?dt*1.34:0,moving?1.34:0,false);
  }
  function moveStudents(dt) {
    const observer=AG.UI.WALK;
    for(const l of lanes) {
      let player=false;
      if(observer?.active&&!AG.RoomView?.active) {
        const p=local(l.site,observer.pos.x,observer.pos.z);
        player=Math.abs(p.x-l.x)<.72 && Math.abs(p.z)<2.25;
      }
      l.playerTime=player?l.playerTime+dt:0;
      const active=AG.state.peds&&l.person, walkSpeed=1.34;
      if(active) {
        const next=world(l.site,l.x,l.s+l.dir*walkSpeed*dt);
        l.yielding=AG.NPCs.actorBlocked(l.person.position.x,l.person.position.z,next.x,next.z,l.floor,l.person);
        if(l.phase==='approach'&&!l.yielding){
          l.s+=l.dir*walkSpeed*dt;
          if(l.s*l.dir>=-1.02){l.s=-1.02*l.dir;l.timer=.92;l.phase='pause';}
        } else if(l.phase==='pause') {
          l.timer-=dt;if(l.timer<=0)l.phase='open';
        } else if(l.phase==='open') {
          if(l.angle>1.31)l.phase='pass';
        } else if(l.phase==='pass'&&!l.yielding) {
          l.s+=l.dir*walkSpeed*dt;
          if(l.s*l.dir>=(l.dir>0?6.65:10.6)){l.timer=1.35;l.phase='turn';}
        } else if(l.phase==='turn') {
          l.timer-=dt;
          if(l.timer<=0){l.dir=-l.dir;l.phase='approach';}
        }
        placeStudent(l,dt);
      }
      const wantsOpen=l.playerTime>.52 || active&&(l.phase==='open'||l.phase==='pass'&&l.s*l.dir<1.52);
      const target=wantsOpen?1.52:0;
      l.angle+=U.clamp(target-l.angle,-dt*2.15,dt*2.6);
      l.wings[0].rotation.y=l.angle;l.wings[1].rotation.y=-l.angle;
      l.lights.color.setHex(l.angle>.75?0x55da9f:(player||active&&l.phase==='pause')?0xffbd50:0x6cabb5);
    }
  }
  function gateApronContains(x,z) {
    for(const site of gates){
      const p=local(site,x,z),edge=site===east?Math.abs(p.x):p.x,mid=site===east?23.6:site===south?8:7.7;
      const curb=site===east?16.3:13.6;
      if(Math.abs(edge-mid)<1.24 && p.z>1 && p.z<curb+3.8)return true;
      if(Math.abs(p.x)<(site===east?35:17) && p.z>=curb && p.z<=curb+4.64)return true;
    }
    // Only the paved city-side landings and covered public galleries extend the walkable campus.
    for(const site of gates){
      const p=local(site,x,z),side=Math.abs(p.x);
      if(site===east && side>=19.6 && side<=35.78 && p.z>=-2 && p.z<=9.05)return true;
      if(site!==east && side>=6.4 && side<=15.8 && p.z>=-2 && p.z<=3.4)return true;
    }
    return lanes.some(l=>{
      const p=local(l.site,x,z);
      return Math.abs(p.x-l.x)<1.03 && p.z>=-1.35 && p.z<=(l.site===east?10.8:9.0);
    });
  }
  function blocksWing(x,z) {
    return lanes.some(l=>{
      const p=local(l.site,x,z);
      return Math.abs(p.x-l.x)<.76 && Math.abs(p.z)<.35 && l.angle<1.22;
    });
  }
  AG.GateLife={build,plantIsland,buildCars,moveCars,buildStudents,moveStudents,gateApronContains,blocksWing,
    lanes,barriers,cars};
})(window.AG);

