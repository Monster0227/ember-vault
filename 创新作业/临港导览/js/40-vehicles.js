/* ============================================================
   40 · vehicles — 校园环路接驳车 / 停车场 / 车灯
   ============================================================ */
(function (AG) {
  'use strict';
  const U = AG.U;

  const V = { cars: [], parked: [], shuttles: [], _t: 0 };

  const MAT = {};
  /* 车身：+x 为车头；合并为一个几何体 */
  function mergeParts(items) {
    let vT = 0, iT = 0;
    items.forEach((it) => {
      vT += it.geo.attributes.position.count;
      iT += it.geo.index ? it.geo.index.count : 0;
    });
    const pos = new Float32Array(vT * 3), nor = new Float32Array(vT * 3), uv = new Float32Array(vT * 2);
    const idx = new Uint32Array(iT);
    let vo = 0, io = 0;
    const v = new THREE.Vector3(), m4 = new THREE.Matrix4(), m3 = new THREE.Matrix3();
    items.forEach((it) => {
      m4.compose(it.pos || new THREE.Vector3(), it.quat || new THREE.Quaternion(), it.scale || new THREE.Vector3(1, 1, 1));
      m3.getNormalMatrix(m4);
      const p = it.geo.attributes.position, n = it.geo.attributes.normal, u = it.geo.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m4);
        pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
        v.fromBufferAttribute(n, i).applyMatrix3(m3).normalize();
        nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
        uv[(vo + i) * 2] = u.getX(i); uv[(vo + i) * 2 + 1] = u.getY(i);
      }
      const ind = it.geo.index;
      if (ind) for (let i = 0; i < ind.count; i++) idx[io + i] = ind.getX(i) + vo;
      vo += p.count; io += ind ? ind.count : 0;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    return g;
  }

  // Indexed, faceted bodywork uses a common wheelbase and distinct roof profiles.
  const designs={sedan:{rear:-1.46,back:-.84,front:.45,top:1.48},
    hatch:{rear:-1.86,back:-1.51,front:.42,top:1.53},
    wagon:{rear:-1.96,back:-1.68,front:.30,top:1.63}};
  const carGeometry={};
  function chassis(variant){
    if(carGeometry[variant])return carGeometry[variant];
    const design=designs[variant],base=.28,top=design.top;
    const shellParts=[],details=[],glassParts=[];
    const quat=(a,b,c)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(a,b,c));
    function piece(list,shape,x,y,z,color,rotation){
      list.push({geo:shape,pos:new THREE.Vector3(x,y,z),color,quat:rotation});
    }
    function box(list,color,x,y,z,w,h,d,rotation){
      piece(list,new THREE.BoxGeometry(w,h,d),x,y,z,color,rotation);
    }
    function poly(list,vertices,color){
      const geometry=new THREE.BufferGeometry(),idx=[];
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flat(),3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(vertices.flatMap(()=>[0,0]),2));
      for(let i=2;i<vertices.length;i++)idx.push(0,i-1,i);
      geometry.setIndex(idx);geometry.computeVertexNormals();
      list.push({geo:geometry,color});
    }
    const stations=[[-2.23,.68,.81],[-2.05,.92,.88],[-1.64,1.02,.92],[.97,1.015,.93],[1.86,.88,.88],[2.22,.72,.77]];
    const rings=stations.map(([x,y,w])=>[
      [x,base,-w*.86],[x,base+.13,-w],[x,y-.11,-w],[x,y,-w*.83],
      [x,y,w*.83],[x,y-.11,w],[x,base+.13,w],[x,base,w*.86]
    ]);
    rings.slice(1).forEach((next,i)=>{
      for(let j=0;j<8;j++){
        const k=(j+1)%8;
        poly(shellParts,[rings[i][j],rings[i][k],next[k],next[j]],0xffffff);
      }
    });
    poly(shellParts,rings[0].slice().reverse(),0xffffff);
    poly(shellParts,rings.at(-1),0xffffff);
    const roofR=design.back,roofF=design.front,baseR=design.rear,baseF=1.27;
    for(const side of [-1,1]){
      const q=(x,y,z)=>[x,y,side*z];
      const sill=1.02,high=top-.07, belt=.855,head=.655,mid=-.29;
      const face=(a,b,c,d,paint=false)=>poly(paint?shellParts:glassParts,side>0?[a,b,c,d]:[d,c,b,a],0xffffff);
      face(q(baseR,sill,belt),q(roofR,high,head),q(roofF,high,head),q(baseF,sill,belt));
      face(q(baseR,sill,belt+.012),q(roofR,high,head+.012),q(roofR+.10,high,head+.014),q(baseR+.17,sill,belt+.014),true);
      face(q(mid-.04,sill,belt+.015),q(mid-.07,high,head+.013),q(mid+.04,high,head+.013),q(mid+.05,sill,belt+.015),true);
      face(q(roofF-.07,high,head+.014),q(roofF+.04,high,head+.015),q(baseF+.05,sill,belt+.015),q(baseF-.06,sill,belt+.015),true);
      box(details,0x495458,-.10,1.018,side*.85,2.45,.029,.055);
      box(details,0x6d797b,mid+.24,.88,side*.935,.18,.035,.04);
      box(details,0x6d797b,roofR+.27,.88,side*.928,.17,.035,.04);
      box(details,0x3e494c,.64,1.06,side*.96,.13,.079,.20);
      box(shellParts,0xffffff,.65,1.12,side*1.047,.23,.13,.16);
      // Dark rocker mouldings, bumpers, rear lenses and recessed front lamps.
      box(details,0x343e41,-.02,.34,side*.885,2.19,.11,.07);
      box(details,0xbfcfd2,2.106,.756,side*.555,.175,.099,.35);
      box(details,0x9a4242,-2.12,.751,side*.59,.18,.122,.32);
      for(const x of [-1.43,1.41]){
        piece(details,new THREE.CylinderGeometry(.338,.338,.18,20),x,.34,side*.835,0x202529,quat(Math.PI/2,0,0));
        piece(details,new THREE.CylinderGeometry(.213,.213,.032,16),x,.34,side*.935,0x717c80,quat(Math.PI/2,0,0));
        piece(details,new THREE.CylinderGeometry(.142,.142,.040,14),x,.34,side*.952,0x333d41,quat(Math.PI/2,0,0));
        for(let spoke=0;spoke<5;spoke++)
          box(details,0xb3bab5,x,.34,side*.977,.035,.31,.016,quat(0,0,spoke*Math.PI/5));
      }
    }
    poly(glassParts,[[baseF,1.015,.85],[roofF,top-.065,.66],[roofF,top-.065,-.66],[baseF,1.015,-.85]],0xffffff);
    poly(glassParts,[[baseR,1.015,-.85],[roofR,top-.065,-.66],[roofR,top-.065,.66],[baseR,1.015,.85]],0xffffff);
    box(shellParts,0xffffff,(roofR+roofF)/2,top-.035,0,roofF-roofR+.067,.078,1.35);
    box(details,0x373e40,2.217,.566,0,.058,.165,1.00);
    box(details,0x707e7d,2.251,.658,0,.025,.029,1.00);
    box(details,0x678497,2.26,.555,0,.024,.135,.42);
    box(details,0x5d737e,-2.244,.605,0,.028,.13,.42);
    if(variant==='wagon')for(const side of [-1,1])box(details,0xa6afb2,(roofR+roofF)/2,top+.04,side*.55,roofF-roofR-.10,.060,.065);
    const trim=mergeParts(details),colorValues=[];
    for(const p of details){
      const c=new THREE.Color(p.color);
      for(let i=0;i<p.geo.attributes.position.count;i++)colorValues.push(c.r,c.g,c.b);
    }
    trim.setAttribute('color',new THREE.Float32BufferAttribute(colorValues,3));
    carGeometry[variant]={shell:mergeParts(shellParts),glass:mergeParts(glassParts),trim};
    for(const p of [...shellParts,...glassParts,...details])p.geo.dispose();
    return carGeometry[variant];
  }

  function vehicleSurfaces(){
    if(!MAT.glazing){
      MAT.head=new THREE.MeshStandardMaterial({color:0xd0d8d5,emissive:0xffe9bc,emissiveIntensity:0,roughness:.31});
      MAT.tail=new THREE.MeshStandardMaterial({color:0x8e3132,emissive:0xff2012,emissiveIntensity:0,roughness:.34});
      MAT.glazing=new THREE.MeshStandardMaterial({color:0x566d78,roughness:.23,metalness:.29,side:THREE.DoubleSide});
      MAT.trim=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.14,side:THREE.DoubleSide});
      MAT.paint=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.34,metalness:.28,side:THREE.DoubleSide});
    }
  }

  function makeVehicle(kind,color,plate){
    vehicleSurfaces();
    const group=new THREE.Group(),model=chassis('sedan');
    const paint=MAT.paint.clone();paint.color.setHex(color);
    for(const [geo,material] of [[model.shell,paint],[model.glass,MAT.glazing],[model.trim,MAT.trim]]){
      const mesh=new THREE.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
    }
    const pool=U.lightPool(0xffe6b8,6.5,.10);pool.position.set(4.2,.07,0);pool.scale.set(1.7,1,.85);group.add(pool);
    const halos=[];
    for(const side of [-1,1]){
      U.box(.048,.084,.32,MAT.head,2.196,.748,side*.555,group);
      U.box(.046,.102,.29,MAT.tail,-2.216,.728,side*.59,group);
      const halo=U.halo(0xfff0cc,.52,.16);halo.position.set(2.20,.78,side*.56);group.add(halo);halos.push(halo);
    }
    group.userData.pool=pool;group.userData.halos=halos;group.userData.kind=kind;group.userData.plate=plate||'';
    return group;
  }

  function placeParked(scene){
    vehicleSurfaces();
    const specs=AG.World.parkedVehicleSpecs;
    const parkedPaint=MAT.paint.clone();
    parkedPaint.onBeforeCompile=shader=>AG.Surfaces.snowCaps(shader);
    for(const type of Object.keys(designs)){
      const list=specs.filter(s=>s.type===type),model=chassis(type);
      if(!list.length)continue;
      for(const [geo,material,colored] of [[model.shell,parkedPaint,true],[model.glass,MAT.glazing,false],[model.trim,MAT.trim,false]]){
        const mesh=new THREE.InstancedMesh(geo,material,list.length);mesh.name='停车场 · '+type;
        const pose=new THREE.Object3D(),tint=new THREE.Color();
        list.forEach((s,i)=>{
          pose.position.set(s.x,s.y,s.z);pose.rotation.y=s.yaw;pose.updateMatrix();
          mesh.setMatrixAt(i,pose.matrix);
          if(colored){mesh.setColorAt(i,tint.setHex(s.color));V.parked.push(s);}
        });
        mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
      }
    }
  }
  V.build = function (scene) {
    V.scene = scene;

    AG.Transit.build(scene, V);

    AG.GateLife.buildCars(scene,makeVehicle,V.cars);
    placeParked(scene);
  };

  V.honk = function (car) {
    if (!AG.audioCtx) return;
    const ctx = AG.audioCtx;
    const t = ctx.currentTime;
    [0, 0.14].forEach((d, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.value = i === 0 ? 380 : 470;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.04, t + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.16);
      o.connect(g); g.connect(ctx.destination);
      o.start(t + d); o.stop(t + d + 0.18);
    });
  };

  V.runningLights = () => (AG.World.sky?.night || 0)>.35 || ['fog','storm'].includes(AG.state.weather) ||
    (AG.state.weather==='rain' && AG.state.rain>.48) || (AG.state.weather==='snow' && AG.state.rain>.55);
  V.update = function (dt, t) {
    const lightsOn = V.runningLights();
    MAT.head.emissiveIntensity=lightsOn?2.25:0;
    MAT.tail.emissiveIntensity=lightsOn?1.25:0;
    AG.Transit.update(dt, lightsOn);


  };

  AG.Vehicles = V;
})(window.AG);
