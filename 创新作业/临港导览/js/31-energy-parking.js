/* Public visitor paths, energy demonstrations and parking in the north precinct. */
(function(AG){
  'use strict';
  const U=AG.U;
  const finish=(color,roughness=.78,metalness=.08)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const pvPitch=.28;
  let moduleMaterial;
  function pvSurface(){
    if(moduleMaterial)return moduleMaterial;
    const cellMap=U.tex(256,128,(ctx,w,h)=>{
      ctx.fillStyle='#afbec3';ctx.fillRect(0,0,w,h);
      const rand=U.rng(4625), step=21.15;
      for(let r=0;r<6;r++)for(let c=0;c<12;c++){
        const x=1+c*step,z=1+r*step,t=rand();
        ctx.fillStyle=t>.67?'#26445a':t>.3?'#1c384e':'#29495e';
        ctx.beginPath();ctx.moveTo(x+2,z+.7);ctx.lineTo(x+18,z+.7);ctx.lineTo(x+20,z+2.7);
        ctx.lineTo(x+20,z+18);ctx.lineTo(x+18,z+20);ctx.lineTo(x+2,z+20);ctx.lineTo(x+.7,z+18);ctx.lineTo(x+.7,z+2.7);ctx.closePath();ctx.fill();
        ctx.fillStyle='rgba(178,204,213,.28)';for(let k=3;k<=17;k+=7)ctx.fillRect(x+k,z+1,.7,18);
      }
    });
    moduleMaterial=new THREE.MeshStandardMaterial({color:0xffffff,map:cellMap,roughness:.30,metalness:.23});
    return moduleMaterial;
  }
  function obstacle(W,x,z,w,d,h){
    W.colliders.push({x,z,hw:w/2,hd:d/2,h});
  }
  function modulePanel(parent,x,y,z,w,d,pitch,palette){
    const panel=new THREE.Group();panel.position.set(x,y,z);panel.rotation.x=pitch;parent.add(panel);
    U.box(w,.12,d,palette.aluminum,0,0,0,panel);
    U.box(w-.08,.025,d-.08,pvSurface(),0,.074,0,panel);
  }
  function palette(W){
    return {aluminum:W.M.metal,stone:W.M.stone,iron:finish(0x526462,.65,.35),
      dark:finish(0x28433f),chalk:finish(0xd5d9cc),white:finish(0xf2eee2),blue:finish(0x326680),
      wood:finish(0x98764d),amber:finish(0xdab45c)};
  }
  function sign(W,parent,text,small,x,y,z,w,h,pal){
    const face=U.box(w,h,.12,pal.dark,x,y,z,parent);
    W.fn.addSign(parent,text,small,x,y,z+.07,w-.11,h-.08,{size:87,subSize:34,color:'#f3f1df',glow:.18});
    return face;
  }
  function turbine(W,parent,x,z,scale,angle,pal){
    const tower=new THREE.Group();tower.position.set(x,0,z);tower.scale.setScalar(scale);parent.add(tower);
    U.cyl(3.05,3.22,.25,pal.stone,0,.145,0,tower,32);
    U.cyl(.37,.77,19.7,pal.white,0,10.07,0,tower,16);
    U.cyl(.81,.83,.26,pal.iron,0,.46,0,tower,20);
    U.box(.49,1.31,.09,pal.iron,0,1.14,.68,tower);
    const head=new THREE.Group();head.position.y=19.9;head.rotation.y=angle;tower.add(head);
    const nacelle=U.box(1.04,1.13,2.76,pal.white,0,0,-.28,head);
    const rotor=new THREE.Group();rotor.position.set(0,0,1.35);head.add(rotor);
    rotor.rotation.z=scale*2;rotor.userData.spin=.58/scale;W.turbines.push(rotor);
    const geom=new THREE.BufferGeometry(),points=[],indices=[];
    for(const [radius,chord,sweep,twist] of [[.34,.13,0,.85],[1.6,.62,.13,.48],[3.5,.53,.20,.28],[7.0,.29,.35,.14],[9.2,.085,.55,.03],[9.65,.018,.60,0]]){
      for(const [u,v] of [[-.36,0],[.03,.15],[.65,0],[.01,-.12]]){
        points.push(sweep+chord*(u*Math.cos(twist)-v*Math.sin(twist)),radius,chord*(u*Math.sin(twist)+v*Math.cos(twist)));
      }
    }
    for(let ring=0;ring<5;ring++)for(let j=0;j<4;j++){
      const a=ring*4+j,b=ring*4+(j+1)%4;
      indices.push(a,b,b+4,a,b+4,a+4);
    }
    geom.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geom.setIndex(indices);geom.computeVertexNormals();
    const bladeMat=finish(0xebece7,.51);bladeMat.side=THREE.DoubleSide;
    for(let blade=0;blade<3;blade++){
      const mesh=new THREE.Mesh(geom,bladeMat);mesh.rotation.z=blade*2*Math.PI/3;mesh.castShadow=true;rotor.add(mesh);
    }
    const hub=U.cyl(.10,.53,.76,pal.white,0,0,.2,rotor,14);hub.rotation.x=Math.PI/2;
    obstacle(W,x,z,1.75*scale,1.75*scale,20*scale);
    W.addInteract(nacelle,'风力发电展示',()=>U.bus.emit('toast','风轮带动发电机，风向变化时机舱可转向迎风。'));
  }
  function information(W,parent,x,z,title,sub,detail,pal){
    const board=sign(W,parent,title,sub,x,1.66,z,4.35,1.22,pal);
    for(const off of [-1.75,1.75])U.box(.10,1.09,.14,pal.iron,x+off,.55,z,parent);
    obstacle(W,x,z,4.35,.2,2.27);
    W.addInteract(board,title,()=>U.bus.emit('toast',detail));
  }
  // One instanced clump across each planting bed, with bent blades and ochre seed tips.
  function grasses(parent,sites,seed){
    const rand=U.rng(seed),verts=[],colors=[],indices=[];
    for(let j=0;j<12;j++){
      const a=j*2.40+rand()*.33,h=.35+rand()*.48,w=.022+rand()*.025,r=.1+rand()*.18;
      const ux=Math.cos(a),uz=Math.sin(a),first=verts.length/3;
      for(const [span,width,y,tint] of [[.055,w,0,0x46553a],[r*.60,w*.68,h*.66,0x65794e],[r,.008,h,j%3===0?0xa19869:0x84945b]]){
        const c=new THREE.Color(tint);
        for(const side of [-1,1]){
          verts.push(span*ux+side*width*uz,y,span*uz-side*width*ux);colors.push(c.r,c.g,c.b);
        }
      }
      indices.push(first,first+1,first+2,first+1,first+3,first+2,first+2,first+3,first+4,first+3,first+5,first+4);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,side:THREE.DoubleSide});
    const mesh=new THREE.InstancedMesh(geo,mat,sites.length),pose=new THREE.Object3D();
    sites.forEach(([x,z],i)=>{
      pose.position.set(x,.15,z);pose.scale.setScalar(.74+rand()*.5);pose.rotation.y=rand()*Math.PI*2;
      pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
    });
    mesh.receiveShadow=true;parent.add(mesh);
  }
  function buildGarden(W,scene,pavedWalk){
    const g=new THREE.Group(),pal=palette(W),{groundPlane}=W.fn;
    g.name='能源特色区 · 风光储展示园';scene.add(g);
    const pad=(w,d,m,x,z,y=.047)=>g.add(groundPlane(w,d,m,x,z,y));
    const path=(x,z,x2,z2,width=2.8)=>pavedWalk(g,x,z,x2,z2,width,'energy',.077);
    // Two entrances join the same public path; the exhibits stay inside its loop.
    path(-211,-157,-118,-157,3.4);
    path(-198,-157,-198,-195);path(-198,-195,-123,-195);
    path(-123,-195,-123,-157);path(-170,-195,-170,-157);
    path(-170,-176,-123,-176);
    W.mapShapes.push({t:'rect',x:-159,z:-176,w:76,d:40,c:'#a6b696',name:'能源展示用地'});
    W.labels.push({name:'能源特色区',x:-151,y:13,z:-169,sub:'ENERGY GARDEN'});
    pad(21.5,16,W.M.path,-184.7,-184.7);
    for(const z of [-189.5,-184.7,-179.9]){
      for(let col=0;col<8;col++)modulePanel(g,-193.0+col*2.36,1.47,z,2.32,2.86,pvPitch,pal);
      for(const x of [-191,-184.65,-178]){
        for(const d of [-.98,.98]){
          const h=1.42-d*Math.tan(pvPitch);
          U.box(.19,h,.18,pal.aluminum,x,h*.5,z+d,g);
          U.box(.63,.17,.54,pal.stone,x,.11,z+d,g);
        }
      }
      obstacle(W,-184.74,z,18.8,2.85,1.95);
    }
    W.mapShapes.push({t:'rect',x:-184.7,z:-184.7,w:21.5,d:16,c:'#374e62',name:'光伏阵列'});
    // The inverter kiosk faces the visitor's central path, beside the panel frames.
    pad(2.5,2.05,W.M.plaza,-172.40,-182.2,.058);
    U.box(.83,1.79,1.27,pal.chalk,-173,1.05,-182.2,g);
    U.box(.90,.14,1.35,pal.iron,-173,2.00,-182.2,g);
    U.box(.05,.50,.72,pal.dark,-172.55,1.47,-182.20,g);
    for(let k=0;k<6;k++)U.box(.06,.030,.78,pal.aluminum,-172.54,.56+k*.061,-182.2,g);
    obstacle(W,-173,-182.2,.88,1.32,2.09);
    const bedColor=finish(0x717656),plants=[];
    for(const bz of [-168.4,-171.5]){
      pad(15.7,1.36,bedColor,-185.3,bz,.049);
      for(let j=0;j<23;j++)plants.push([-192.65+j*.66,bz+(j%3-1)*.22]);
    }
    for(const bz of [-184.8,-189.8]){
      pad(1.12,4.5,bedColor,-125.8,bz,.049);
      for(let j=0;j<7;j++)plants.push([-125.8+(j%2-.5)*.28,bz-1.94+j*.63]);
    }
    grasses(g,plants,8361);
    W.turbines=[];
    turbine(W,g,-159.8,-184.8,1.10,-.55,pal);
    turbine(W,g,-139,-187,.78,-.55,pal);
    const x=-131,z=-165;
    pad(13,9.5,W.M.plaza,x,z);
    const cabin=U.box(9,2.9,4.15,pal.chalk,x,1.62,z,g);
    U.box(9.25,.22,4.47,pal.iron,x,3.13,z,g);
    U.box(9.10,.34,4.28,pal.stone,x,.23,z,g);
    for(let i=0;i<4;i++){
      const dx=x-3.27+i*2.16;
      U.box(2.03,2.28,.075,pal.white,dx,1.61,z+2.11,g);
      U.box(.66,.54,.09,pal.iron,dx,2.18,z+2.16,g);
      for(let k=0;k<4;k++)U.box(.60,.035,.08,pal.aluminum,dx,1.99+k*.12,z+2.22,g);
      U.box(.055,.27,.065,pal.iron,dx+.78,1.55,z+2.20,g);
      U.box(1.82,.08,.03,pal.dark,dx,.61,z+2.16,g);
    }
    obstacle(W,x,z,9.25,4.47,3.25);
    W.addInteract(cabin,'储能展示舱',()=>U.bus.emit('toast','储能电池可在风光出力充足时充电，再向示范负荷供电。'));
    information(W,g,-184.6,-160.0,'光伏发电','PHOTOVOLTAICS','组件把光能转为直流电，逆变器再将直流转为交流。',pal);
    information(W,g,-153.8,-179.0,'风能转换','WIND ENERGY','风轮、主轴与发电机组成风能转换链。',pal);
    information(W,g,-131,-160.0,'储能与微电网','ENERGY STORAGE','光伏、风机与储能可以在微电网中协调供电。',pal);
    sign(W,g,'能源特色区','风能　／　光伏　／　储能',-126.5,1.27,-153.3,6.2,1.22,pal);
    W.fn.addSign(g,'能源特色区','WIND · SOLAR · STORAGE',-126.5,1.27,-153.37,5.95,1.11,{ry:Math.PI,size:88,subSize:30,color:'#f3f1df',glow:.15});
    U.box(6.28,.66,.55,pal.stone,-126.5,.345,-153.3,g);
    obstacle(W,-126.5,-153.3,6.3,.6,1.9);
    for(const bx of [-181,-148]){
      pad(4.5,2.1,W.M.plaza,bx,-154.6);
      for(let j=0;j<4;j++)U.box(3.0,.09,.12,pal.wood,bx,.53,-154.9+j*.16,g);
      for(const off of [-1.01,1.01])U.box(.24,.47,.59,pal.iron,bx+off,.26,-154.66,g);
      obstacle(W,bx,-154.66,3.1,.71,.58);
    }
  }


  function buildParking(W,g,pavedWalk){
    const pal=palette(W),{groundPlane}=W.fn;
    const pad=(w,d,mat,x,z,y)=>g.add(groundPlane(w,d,mat,x,z,y));
    const surface=finish(0xaaa999);
    surface.map=W.M.path.map;surface.userData.tileMeters=4.0;
    const green=finish(0x52776b),white=finish(0xe2dfc9);
    for(const mat of [surface,green,white]) W.outdoorSurfaces.set(mat,'paving');
    pad(42,48,W.M.road,-48,-138,.069);
    // Two cross aisles link the parallel six-metre driving aisles. Each crosses
    // the Gate 8 sidewalk at a painted pedestrian-priority entrance.
    for(const z of [-155.6,-120.4]){
      pad(12.5,6.6,W.M.road,-73.3,z,.074);
      for(let i=-2;i<=2;i++)pad(2.3,.54,white,-71.6,z+i*1.15,.089);
    }
    pavedWalk(g,-71.6,-114.8,-29.2,-114.8,2.35,'parking',.084);
    pavedWalk(g,-29.2,-114.8,-29.2,-160.5,2.2,'parking',.084);
    pavedWalk(g,-29.2,-160.5,-71.6,-160.5,2.35,'parking',.084);
    pavedWalk(g,-71.6,-146.375,-67.7,-146.375,1.85,'parking',.086);
    const wheelchair=U.tex(128,128,ctx=>{
      ctx.strokeStyle=ctx.fillStyle='#f0f0d9';ctx.lineWidth=8;ctx.lineCap=ctx.lineJoin='round';
      ctx.beginPath();ctx.arc(52,27,9,0,2*Math.PI);ctx.fill();
      ctx.beginPath();ctx.moveTo(51,43);ctx.lineTo(55,68);ctx.lineTo(81,68);
      ctx.lineTo(92,90);ctx.lineTo(101,86);ctx.moveTo(54,54);ctx.lineTo(76,54);ctx.stroke();
      ctx.beginPath();ctx.arc(52,81,22,.12,4.22);ctx.stroke();
    });
    const symbol=new THREE.MeshBasicMaterial({map:wheelchair,transparent:true,depthWrite:false});
    pad(1.80,1.80,symbol,-65.05,-149.125,.096);
    for(const [x,direction] of [[-59.2,1],[-40.8,-1]]){
      pad(.18,2.5,white,x,-138,.093);
      for(const side of [-1,1]){
        const tip=U.box(.14,.013,1.06,white,x+side*.30,.098,-138+direction*.84,g);
        tip.rotation.y=-side*direction*.59;
      }
    }
    W.parkingBays=[];
    W.parkedVehicleSpecs=[];
    const occupancies=[[0,2,4,7],[1,4,6,8],[0,3,7],[1,2,5,8]];
    const colors=[0xd4cfc2,0x465f71,0x763f42,0x979d94,0x3f5859,0xc1ccd1,0x454849,0x577879];
    function bay(x,z,yaw,occupied,type,kind='regular'){
      const rec={x,z,yaw,type,kind,occupied};
      W.parkingBays.push(rec);
      if(!occupied)return;
      const sequence=W.parkedVehicleSpecs.length;
      W.parkedVehicleSpecs.push({...rec,color:colors[(sequence*3+Math.floor(sequence/4))%colors.length],y:.084});
      obstacle(W,x,z,4.48,1.80,type==='wagon'?1.67:1.52);
    }
    const rowX=[-65.2,-53.2,-46.8,-34.8];
    rowX.forEach((x,row)=>{
      const forward=row===0||row===2?1:-1, yaw=forward===1?0:Math.PI;
      pad(5.34,24.75,surface,x,-138.12,.076);
      for(let i=0;i<10;i++)pad(5.26,.085,white,x,-150.5+i*2.75,.087);
      pad(.075,24.83,white,x-forward*2.60,-138.12,.09);
      for(let col=0;col<9;col++){
        const z=-149.125+col*2.75;
        const ev=row===3&&col<3;
        const access=row===0&&(col===0||col===1);
        if(ev||access)pad(5.04,2.57,ev?green:pal.blue,x,z,.081);
        if(row===0&&col===1){
          for(let k=-3;k<=3;k++) {
            const line=U.box(.12,.018,2.46,white,x+k*.61,.10,z,g);line.rotation.y=.34;
          }
          continue;
        }
        for(const side of [-1,1]){
          U.box(.18,.105,.46,pal.stone,x-forward*1.99,.14,z+side*.67,g);
          U.box(.185,.025,.18,pal.amber,x-forward*1.99,.205,z+side*.67,g);
        }
        const variant=['sedan','hatch','wagon'][(col+row)%3];
        bay(x,z,yaw,occupancies[row].includes(col)&&!access,variant,ev?'charging':access?'accessible':'regular');
        if(ev){
          const back=x-forward*3.10;
          U.box(.26,1.28,.55,pal.white,back,.74,z,g);
          U.box(.12,.38,.38,pal.iron,back+forward*.15,1.05,z,g);
          obstacle(W,back,z,.35,.6,1.4);
        }
      }
    });
    // A narrow planted drainage strip separates opposing rows without consuming an aisle.
    const medianX=-50,medianZ=-138.1;
    U.box(1.04,.115,25.12,pal.stone,medianX,.104,medianZ,g);
    U.box(.83,.06,24.88,finish(0x625e45),medianX,.166,medianZ,g);
    grasses(g,Array.from({length:33},(_,i)=>[medianX+(i%2-.5)*.21,medianZ-11.8+i*.737]),4001);
    for(const z of [-150.35,-125.9]){
      U.box(.78,.038,.56,pal.iron,medianX,.20,z,g);
      for(let i=0;i<4;i++)U.box(.052,.020,.47,pal.aluminum,medianX-.26+i*.17,.228,z,g);
    }
    const accessSign=sign(W,g,'无障碍车位','ACCESSIBLE',-67.9,1.68,-151.4,2.1,.62,pal);
    U.box(.085,1.45,.085,pal.iron,-67.9,.76,-151.4,g);
    W.addInteract(accessSign,'无障碍停车位',()=>U.bus.emit('toast','蓝色车位旁的斜线区留作轮椅上下车通道。'));
    const canopyX=-34.80, canopyZ=-146.38;
    const roof=new THREE.Group();roof.position.set(canopyX,3.56,canopyZ);roof.rotation.z=-.052;g.add(roof);
    U.box(5.81,.16,8.52,pal.iron,0,0,0,roof);
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
      const m=U.box(1.84,.075,2.02,pvSurface(),(i-1)*1.92,.12,(j-1.5)*2.09,roof);
      m.receiveShadow=true;
    }
    const lens=W.addNightMaterial(new THREE.MeshStandardMaterial({
      color:0xcbd0c8,emissive:0xffe9ba,roughness:.42}),1.9,.045);
    for(const z of [-148.2,-144.5])U.box(2.75,.05,.15,lens,canopyX,3.32,z,g);
    for(const z of [-150.37,-142.38]){
      const px=-31.83;
      U.box(.20,3.28,.23,pal.aluminum,px,1.72,z,g);
      U.box(.48,.21,.50,pal.stone,px,.16,z,g);
      U.box(5.7,.24,.16,pal.aluminum,-34.55,3.36,z,g);
      obstacle(W,px,z,.45,.52,3.42);
    }
    const postText=sign(W,g,'P  北区停车场','入口　　访客慢行',-69.4,1.83,-124.7,3.18,1.04,pal);
    U.box(.19,1.40,.20,pal.aluminum,-69.4,.76,-124.7,g);
    W.addInteract(postText,'北区停车场',()=>U.bus.emit('toast','沿八号门内道路驶入。停车区设充电位、无障碍位和独立步行出口。'));
    W.mapShapes.push({t:'rect',x:-48,z:-138,w:42,d:48,c:'#a3a699',name:'北区临时停车场'});
    W.labels.push({name:'北区临时停车场',x:-49,y:3.3,z:-140,sub:'PARKING'});
    // In-line short-stay bays off the east shoulder of the north service street.
    pad(2.7,26.0,W.M.road,-107.74,-139.2,.077);
    for(let i=0;i<=4;i++)pad(2.46,.092,white,-107.72,-151.60+i*6.20,.09);
    pad(.10,24.8,white,-106.50,-139.20,.09);
    for(const [i,variant] of [[0,'hatch'],[2,'sedan']]){
      const z=-148.50+i*6.2;
      W.parkedVehicleSpecs.push({x:-107.75,z,y:.082,yaw:Math.PI/2,type:variant,color:colors[i+1],kind:'parallel'});
      obstacle(W,-107.75,z,1.81,4.53,1.55);
    }
    W.mapShapes.push({t:'rect',x:-107.74,z:-139.2,w:2.7,d:26,c:'#929b93',name:'路侧短停'});

    // Parallel parking follows the kerb. The two southern strips use the outer
    // edge of existing asphalt; the narrow north service road has a lay-by.
    const kerbs=[
      {x:-56,z:-184.7,side:-1,layBy:true, cars:['wagon',null,'hatch','sedan']},
      {x:135,z:104.65,side:1, cars:['sedan','hatch',null,'wagon']},
      {x:-148,z:151.35,side:-1, cars:['hatch',null,'sedan',null]}
    ];
    for(const site of kerbs){
      const spacing=6.15,length=site.cars.length*spacing,first=site.x-length/2;
      if(site.layBy)pad(length+1.1,2.75,W.M.road,site.x,site.z,.065);
      const y=site.layBy?.076:.052;
      pad(length,.095,white,site.x,site.z-site.side*1.14,y);
      for(let i=0;i<=site.cars.length;i++){
        const end=i===0||i===site.cars.length, x=first+i*spacing;
        pad(.094,end?2.29:.59,white,x,site.z+(end?0:-site.side*.86),y);
        if(!end)pad(.094,.49,white,x,site.z+site.side*.91,y);
      }
      site.cars.forEach((type,i)=>{
        const x=first+(i+.5)*spacing;
        const yaw=site.side>0?0:Math.PI;
        const rec={x,z:site.z,yaw,type,kind:'curb',occupied:!!type};
        W.parkingBays.push(rec);
        if(!type)return;
        W.parkedVehicleSpecs.push({...rec,color:colors[(i+3+W.parkedVehicleSpecs.length)%colors.length],y:y-.010});
        obstacle(W,x,site.z,4.53,1.84,type==='wagon'?1.67:1.52);
      });
      W.mapShapes.push({t:'rect',x:site.x,z:site.z,w:length,d:2.4,c:'#90988f',name:'路侧短停'});
    }
  }
  AG.EnergyParking={buildGarden,buildParking};
})(window.AG);

