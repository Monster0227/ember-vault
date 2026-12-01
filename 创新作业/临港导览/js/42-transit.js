/* Shanghai Lingang campus transit. Local +X is forward, +Z is the kerb side. */
(function (AG) {
  'use strict';
  const T = AG.Transit = { buses: [], stops: [], riding: null };
  const U = AG.U, halfPi = Math.PI / 2;
  const cream = 0xece9dc, jade = 0x286f68, graphite = 0x25353a, steel = 0x9eaead;
  const timber = 0xb68a63, amber = 0xf1b954, turquoise = 0x528b82;
  const block = new THREE.BoxGeometry(), round = new THREE.CylinderGeometry(.5, .5, 1, 20);
  const ellipsoid = new THREE.SphereGeometry(.5,12,9);
  const steeringRim = new THREE.TorusGeometry(.18,.017,8,24);
  const painted = new THREE.MeshStandardMaterial({ roughness: .58, metalness: .17 });
  const glazing = new THREE.MeshStandardMaterial({color:0x9fc3c5, roughness:.18, metalness:.14,
    transparent:true, opacity:.22, depthWrite:false});
  const ink = new Map();
  const lamps = new THREE.MeshBasicMaterial({color:0xffedc2,toneMapped:false});
  const rearLamps = new THREE.MeshBasicMaterial({color:0xe94c39,toneMapped:false});
  let cabinLamp;

  // Batch parts by shape so dozens of seats and window frames share a draw call.
  function workshop(parent) {
    const buckets = new Map(), pose = new THREE.Object3D();
    function put(shape, color, x,y,z,w,h,d,rx=0,ry=0,rz=0) {
      if (!buckets.has(shape)) buckets.set(shape, []);
      pose.position.set(x,y,z); pose.scale.set(w,h,d); pose.rotation.set(rx,ry,rz); pose.updateMatrix();
      buckets.get(shape).push([pose.matrix.clone(), new THREE.Color(color)]);
    }
    return {
      box: (...args) => put(block,...args),
      cyl: (...args) => put(round,...args),
      oval: (...args) => put(ellipsoid,...args),
      glass(x,y,z,w,h,d,rz=0) {
        const m = new THREE.Mesh(block,glazing); m.scale.set(w,h,d); m.position.set(x,y,z);
        m.rotation.z=rz; parent.add(m); return m;
      },
      finish() {
        for (const [shape,parts] of buckets) {
          const m = new THREE.InstancedMesh(shape,painted,parts.length);
          parts.forEach(([matrix,color],i) => { m.setMatrixAt(i,matrix); m.setColorAt(i,color); });
          m.castShadow=true; m.receiveShadow=true; parent.add(m);
        }
      }
    };
  }

  function print(parent, key, x,y,z,w,h,angle,draw) {
    if (!ink.has(key)) {
      const map = U.tex(1024, Math.max(64, Math.round(1024*h/w)),draw);
      ink.set(key,new THREE.MeshBasicMaterial({map,toneMapped:false}));
    }
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(w,h), ink.get(key));
    plate.rotation.y=angle; plate.position.set(x,y,z); parent.add(plate); return plate;
  }
  function lettering(background,foreground,title,sub) {
    return (ctx,w,h) => {
      ctx.fillStyle=background; ctx.fillRect(0,0,w,h);
      ctx.textBaseline='middle'; ctx.textAlign='center'; ctx.fillStyle=foreground;
      ctx.font='700 '+Math.round(h*(sub ? .48 : .66))+'px "Microsoft YaHei",sans-serif';
      ctx.fillText(title,w/2,h*(sub ? .37 : .52),w*.92);
      if (sub) {
        ctx.font='550 '+Math.round(h*.21)+'px Arial,"Microsoft YaHei",sans-serif';
        ctx.fillText(sub,w/2,h*.78,w*.92);
      }
    };
  }

  let distantShell;
  function distantBus() {
    if(distantShell) return distantShell.clone();
    const parts=[];
    function part(geo,color,x,y,z){
      parts.push({geo,color:new THREE.Color(color),pos:new THREE.Vector3(x,y,z)});
    }
    function panel(color,x,y,z,w,h,d){part(new THREE.BoxGeometry(w,h,d),color,x,y,z);}
    panel(jade,0,.71,0,10.46,.62,2.4);
    panel(cream,0,1.2,0,10.47,.56,2.41);
    panel(0x4a686c,0,2.1,0,10.38,1.21,2.36);
    panel(graphite,0,2.765,0,10.48,.19,2.42);
    panel(cream,0,2.99,0,10.63,.255,2.46);
    panel(0xb6c3bb,-.92,3.17,0,3.6,.18,1.47);
    for(const side of [-1,1]){
      panel(turquoise,0,1.364,side*1.213,10.42,.092,.016);
      for(const x of [-5.12,-3.88,-2.44,-.97,.48,1.91,3.35,4.65,5.12]){
        panel(graphite,x,2.08,side*1.185,.072,1.21,.029);
      }
      for(const x of [-3.42,3]){
        part(new THREE.CylinderGeometry(.51,.51,.27,10).rotateX(halfPi),0x222a29,x,.515,side*1.12);
        part(new THREE.CylinderGeometry(.267,.267,.023,8).rotateX(halfPi),steel,x,.515,side*1.264);
      }
      panel(0xffe9b7,5.245,.88,side*.84,.029,.109,.52);
      panel(0xa54b42,-5.245,1.1,side*1.01,.029,.32,.12);
    }
    // Dark door panels and amber route strip remain legible in overhead views.
    for(const x of [3.57,-1.2]){
      panel(0x395354,x,1.64,1.221,1.22,1.98,.035);
      panel(graphite,x,1.65,1.245,.057,2,.018);
      panel(jade,x,.745,1.246,1.22,.225,.018);
    }
    panel(0xe3a958,5.251,2.76,0,.022,.085,.93);
    const shell=AG.World.fn.mergeColored(parts);
    const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.18});
    distantShell=new THREE.Mesh(shell,material);
    distantShell.castShadow=true; distantShell.receiveShadow=true;
    return distantShell.clone();
  }

  function passengerBus() {
    const bus=new THREE.Group(), a=workshop(bus), box=a.box, cyl=a.cyl;
    // Low floor and opaque lower panels leave an actual aisle and sight lines.
    box(0x535c59,0,.52,0,10.48,.18,2.4);
    box(0x374044,-.2,.31,0,8.7,.22,1.89);
    box(cream,0,2.98,0,10.65,.17,2.46);
    box(0xd6dbd2,0,2.89,0,10.39,.07,2.28);
    box(0xc4cec9,-.92,3.16,0,3.7,.27,1.48);
    for(let x=-2.55;x<.7;x+=.27) box(0x879893,x,3.305,0,.09,.02,1.02);
    box(0xc7d3cd,2.11,3.085,0,1.22,.1,1.13);
    const doors=[3.57,-1.2], wheelX=[-3.42,3.0];
    for(const side of [-1,1]) {
      const z=side*1.19;
      const spans=side<0?[[-5.21,5.21]]:[[-5.21,-1.87],[-.53,2.9],[4.24,5.21]];
      for(const [l,r] of spans) {
        const len=r-l, mid=(l+r)/2;
        box(cream,mid,1.03,z,len,.95,.08);
        box(jade,mid,.6,z,len,.38,.11);
        box(turquoise,mid,1.35,z,len,.085,.105);
      }
      box(graphite,0,2.76,z,10.44,.35,.1);
      // Large side glazing with visible rubber seals and hopper-window rails.
      for(const [l,r] of spans) {
        const count=Math.max(1,Math.round((r-l)/1.36));
        a.glass((l+r)/2,2.046,z,r-l,1.12,.022);
        box(graphite,(l+r)/2,1.515,z,r-l,.06,.11);
        box(graphite,(l+r)/2,2.4,z,r-l,.035,.085);
        for(let i=0;i<=count;i++) box(graphite,l+(r-l)*i/count,2.07,z,.063,1.18,.12);
      }
      box(steel,0,2.913,side*1.221,10.37,.035,.03);
      for (const x of [-4.71,-1.96,.02,2.49,4.68]) {
        if(side===1 && doors.some(dx=>Math.abs(dx-x)<.73)) continue;
        box(0x48665f,x,.91,side*1.241,.014,.55,.012);
        box(steel,x+.14,1.16,side*1.246,.12,.03,.015);
      }
      for(let j=0;j<8;j++) box(0x53655d,-4.77+j*.077,1.092,side*1.243,.033,.27,.01);
      for(const wx of wheelX) {
        cyl(0x202523,wx,.53,side*1.12,1.03,.32,1.03,halfPi);
        cyl(steel,wx,.53,side*1.286,.6,.035,.6,halfPi);
        cyl(0x455451,wx,.53,side*1.311,.25,.03,.25,halfPi);
        for(let i=0;i<7;i++) {
          const t=i*Math.PI*2/7;
          cyl(0x485757,wx+Math.cos(t)*.2,.53+Math.sin(t)*.2,side*1.31,.058,.018,.058,halfPi);
        }
      }
      for(const x of [-4.75,-.15,4.7]) box(amber,x,.78,side*1.259,.11,.045,.014);
      box(graphite,4.84,2.53,side*1.34,.08,.09,.35);
      box(graphite,4.84,2.39,side*1.5,.21,.32,.12);
      box(0xb7ccd2,4.728,2.4,side*1.5,.013,.24,.095);
    }
    // End panels, windscreen, wipers and destination blind.
    box(jade,5.18,.73,0,.16,.63,2.42);
    box(cream,5.19,1.15,0,.14,.31,2.41);
    box(graphite,5.18,2.74,0,.15,.31,2.43);
    a.glass(5.19,1.96,0,.025,1.35,2.26,.057);
    box(graphite,5.19,1.315,0,.1,.09,2.32);
    for(const side of [-1,1]) {
      box(graphite,5.195,1.97,side*1.155,.135,1.48,.095,.0,0,.054);
      box(0x323c3e,5.278,.89,side*.82,.035,.2,.57);
      box(0xf6e7c1,5.3,.925,side*.82,.015,.079,.49);
      box(0xe1a149,5.302,.835,side*1.01,.016,.04,.12);
    }
    const wipers=[];
    for(const z of [-.99,.09]){
      const mount=new THREE.Group(),hinge=new THREE.Group();
      mount.position.set(5.247,1.37,z);mount.rotation.z=.057;
      const blades=workshop(hinge);
      blades.box(0x404b4b,0,.022,.24,.030,.029,.48);
      blades.box(0x202728,.009,.049,.59,.028,.040,.69);
      blades.finish();mount.add(hinge);bus.add(mount);wipers.push(hinge);
    }
    bus.userData.wipers=wipers;bus.userData.wiperPhase=0;
    box(0xe3c85a,5.283,.62,0,.019,.13,.44);
    box(cream,-5.2,1.09,0,.13,1.12,2.42);
    box(jade,-5.2,.59,0,.16,.32,2.43);
    box(graphite,-5.2,2.74,0,.14,.31,2.41);
    a.glass(-5.208,2.1,0,.024,.93,2.22);
    for(const side of [-1,1]){
      box(cream,-5.2,2.07,side*1.15,.15,1.42,.13);
      box(0xab4840,-5.291,1.18,side*1.006,.025,.4,.13);
    }
    for(let i=0;i<6;i++) box(0x52635f,-5.283,1.06+i*.064,0,.021,.027,1.25);

    for(const z of [-.8,.8]) for(const x of [-4.5,-3.45,-2.42,-.12,.95,2.02]) {
      if(z>0 && x===-.12) continue;
      box(steel,x,.815,z,.11,.41,.12);
      box(jade,x,1.055,z,.53,.115,.52);
      box(turquoise,x-.245,1.32,z,.095,.51,.52,0,0,.085);
      box(0x3f625c,x-.255,1.565,z,.105,.06,.54);
      a.oval(0x68978c,x-.235,1.573,z,.119,.13,.48);
      a.oval(0x397568,x+.036,1.116,z,.47,.068,.48);
      box(steel,x-.315,1.416,z,.018,.032,.31);
    }
    box(graphite,4.51,1.19,-.53,.81,.28,.83);
    box(0x536765,4.55,1.37,-.56,.55,.12,.52,0,0,.13);
    const wheel=new THREE.Mesh(steeringRim,painted.clone());
    wheel.material.color.setHex(0x273231); wheel.position.set(4.25,1.46,-.57);
    wheel.rotation.set(.0,-1.08,halfPi,'YXZ'); bus.add(wheel);
    cyl(0x33403d,4.25,1.46,-.57,.13,.08,.13,0,0,-.65);
    // Driver seated behind the steering column.
    a.oval(0x273d4c,3.87,1.18,-.7,.53,.2,.44);
    a.oval(0x536c77,3.86,1.46,-.7,.35,.54,.43,0,0,.065);
    a.oval(0xc99e80,3.88,1.845,-.70,.212,.28,.211);
    a.oval(0x403a34,3.856,1.939,-.7,.228,.15,.219);
    for(const z of [-.86,-.55]){
      cyl(0x536c77,3.954,1.48,z,.12,.23,.12,0,0,.56);
      a.oval(0xc99e80,4.1,1.449,z,.27,.086,.086,0,0,.06);
    }
    // Fare validator and partition at the boarding door.
    cyl(steel,4.55,1.14,.55,.061,1.05,.061);
    box(0x344b4c,4.55,1.7,.55,.193,.31,.245,0,0,.13);
    box(0x92c4aa,4.439,1.73,.55,.018,.137,.162,0,0,.13);
    box(jade,3.88,1.04,-.72,.57,.13,.55);
    box(turquoise,3.58,1.32,-.72,.09,.58,.54);
    for(const x of [-4.42,-2.05,.35,2.8]) {
      cyl(amber,x,1.765,.39,.048,2.25,.048);
      cyl(amber,x,1.765,-.39,.048,2.25,.048);
    }
    for(const z of [-.4,.4]) {
      cyl(amber,-.28,2.57,z,.048,8.5,.048,0,0,halfPi);
      for(const x of [-3.92,-2.92,-1.6,-.6,.72,1.72,2.92]) {
        box(graphite,x,2.46,z,.03,.19,.034);
        cyl(amber,x-.033,2.335,z,.029,.13,.032,0,0,-.47);
        cyl(amber,x+.033,2.335,z,.029,.13,.032,0,0,.47);
        box(amber,x,2.281,z,.135,.036,.04);
      }
      box(0xfff1ce,0,2.831,z*1.68,8.05,.027,.077);
    }
    for(const x of doors){
      box(amber,x,.64,1.035,1.28,.03,.15);
      box(amber,x,.64,.82,1.28,.025,.045);
    }
    a.finish();
    const sign=lettering('#192522','#ffd577','校园接驳','LINGANG  ·  CAMPUS SHUTTLE');
    print(bus,'shuttle-front',5.268,2.744,0,2.11,.26,halfPi,sign);
    print(bus,'shuttle-side',1.42,2.747,1.25,2.38,.23,0,sign);
    print(bus,'shuttle-livery',.98,1.085,1.24,1.56,.29,0,
      lettering('#e9e7db','#23695d','上电校园接驳','SHANGHAI UNIVERSITY OF ELECTRIC POWER'));
    print(bus,'shuttle-livery',-.42,1.085,-1.242,1.56,.29,Math.PI,
      lettering('#e9e7db','#23695d','上电校园接驳','SHANGHAI UNIVERSITY OF ELECTRIC POWER'));
    const displays=T.stops.map((stop,index)=>print(bus,'in-bus-stop-'+index,4.45,2.64,-.07,1.81,.31,-halfPi,
      lettering('#182b24','#ffc66e','下一站　'+stop.name,'CAMPUS SHUTTLE')));
    bus.userData.displays=displays;
    const leaves=[];
    for(const x of doors) for(const dir of [-1,1]) {
      const leaf=new THREE.Group(), p=workshop(leaf);
      p.box(graphite,0,.655,0,.65,.18,.085);
      p.box(jade,0,.865,0,.64,.24,.086);
      p.box(graphite,0,2.605,0,.65,.1,.085);
      p.box(graphite,0,1.36,0,.64,.063,.087);
      for(const edge of [-.297,.297]) p.box(graphite,edge,1.77,0,.052,1.93,.085);
      p.glass(0,1.77,0,.56,1.65,.023);
      p.finish(); const closed=x+dir*.325;
      leaf.position.set(closed,0,1.2); bus.add(leaf); leaves.push({leaf,dir,closed});
    }
    const lighting=new THREE.Group();
    for(const side of [-1,1]) {
      const front=new THREE.Mesh(block,lamps);
      front.scale.set(.02,.08,.48); front.position.set(5.31,.927,side*.82);
      const rear=new THREE.Mesh(block,rearLamps);
      rear.scale.set(.02,.26,.095); rear.position.set(-5.31,1.18,side*1.006);
      lighting.add(front,rear);
    }
    const pool=U.lightPool(0xffe2ad,7,.12);
    pool.position.set(7.8,.07,0); pool.scale.set(1.6,1,.74);
    lighting.add(pool); lighting.visible=false; bus.add(lighting);
    bus.userData.lighting=lighting;
    bus.userData.leaves=leaves; bus.userData.kind='shuttle';
    const vehicle=new THREE.LOD();
    vehicle.userData=bus.userData; bus.userData={};
    vehicle.addLevel(bus,0);
    vehicle.addLevel(distantBus(),88,.15);
    return vehicle;
  }

  function routeBoard(stops,index) {
    return (ctx,w,h)=>{
      ctx.fillStyle='#edf0e6'; ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#23665a'; ctx.fillRect(0,0,w,h*.28);
      ctx.textBaseline='middle'; ctx.fillStyle='#ffefc8';
      ctx.font='bold '+h*.064+'px "Microsoft YaHei",sans-serif';
      ctx.fillText('上电校园接驳',w*.085,h*.092);
      ctx.font='500 '+h*.047+'px "Microsoft YaHei",sans-serif';
      ctx.fillText(stops[index].name,w*.085,h*.202,w*.83);
      ctx.lineWidth=w*.017; ctx.strokeStyle='#5e897b';
      ctx.beginPath(); ctx.moveTo(w*.13,h*.43); ctx.lineTo(w*.13,h*.753); ctx.stroke();
      stops.forEach((stop,i)=>{
        const y=h*(.43+i*.16);
        ctx.beginPath();ctx.arc(w*.13,y,w*.032,0,Math.PI*2);
        ctx.fillStyle=i===index?'#b86d36':'#37685d';ctx.fill();
        ctx.fillStyle='#183e36';ctx.font='600 '+h*.048+'px "Microsoft YaHei",sans-serif';
        ctx.fillText(stop.name,w*.216,y,w*.74);
      });
      ctx.fillStyle='#405650';ctx.font=h*.036+'px "Microsoft YaHei",sans-serif';
      ctx.fillText('校园场景模拟班次',w*.09,h*.912);
    };
  }

  T.buildShelters=function(parent,stops) {
    T.stops=stops;
    const ceilingLamp=AG.World.addNightMaterial(new THREE.MeshStandardMaterial({
      color:0xe0e5da,roughness:.58,emissive:0xe5f2ef}),2.35);
    stops.forEach((stop,index)=>{
      stop.angle=[halfPi,0,-halfPi][index];
      const shelter=new THREE.Group(), a=workshop(shelter);
      shelter.position.set(stop.x,0,stop.z); shelter.rotation.y=stop.angle;
      parent.add(shelter);
      // The kerb and boarding strip stay clear of the shelter furniture.
      a.box(0xc6c8bd,-.4,.072,.53,11.3,.13,3.75);
      a.box(0xc5b07b,-.4,.144,-.96,10.9,.018,.28);
      for(let x=-5.6;x<5.1;x+=.36) a.box(0xa69364,x,.156,-.96,.045,.008,.235);
      a.box(jade,-.7,3.03,.63,8.63,.17,3.32);
      a.box(0xcbd4ca,-.7,3.132,.63,8.68,.06,3.38);
      const lamp=new THREE.Mesh(block,ceilingLamp);
      lamp.scale.set(7.89,.032,.085);lamp.position.set(-.7,2.932,-.53);shelter.add(lamp);
      const platformLight=new THREE.PointLight(0xe5eee3,0,11,2);
      platformLight.position.set(-.7,2.74,.40);
      platformLight.userData.i0=38;shelter.add(platformLight);
      AG.World.keyLights.push(platformLight);
      for(const x of [-4.68,-1.48,1.9,3.28]) {
        a.box(steel,x,1.55,2.02,.095,2.84,.13);
        a.box(steel,x,2.88,.79,.09,.1,2.63);
        a.box(graphite,x,.2,2.02,.19,.09,.22);
      }
      a.glass(-1.35,1.56,2.043,6.49,2.19,.037);
      for(const y of [1.21,1.32]) a.box(0x96b3a9,-1.35,y,2.015,6.49,.037,.015);
      for(const x of [-3.82,-1.66,.48]) {
        a.box(graphite,x,.38,1.4,.115,.49,.59);
        a.box(steel,x,.59,1.4,.1,.09,.72);
      }
      for(const z of [1.16,1.35,1.54]) a.box(timber,-1.66,.67,z,5.22,.092,.153);
      a.box(timber,-1.66,.98,1.68,5.22,.21,.078);
      a.box(jade,2.58,1.67,1.986,1.35,1.74,.11);
      print(shelter,'stop-board-'+index,2.58,1.67,1.921,1.27,1.64,Math.PI,routeBoard(stops,index));
      print(shelter,'stop-fascia-'+index,-.7,2.995,-1.059,7.5,.15,Math.PI,
        lettering('#23675c','#f4ebce','上电校园接驳　｜　'+stop.name));
      // A tall flag is readable from the approaching lane in either direction.
      a.box(jade,4.64,1.81,.52,.13,3.35,.13);
      a.box(cream,4.64,2.91,.52,.18,.86,.96);
      for(const side of [-1,1]) print(shelter,'stop-flag-'+index,4.64+side*.096,2.91,.52,.90,.77,side*halfPi,
        lettering('#286a60','#fff1c9','0'+(index+1),'校园接驳'));
      a.finish();
    });
  };

  // Sample the return lane separately. The bus only opens its right-hand doors
  // on the three platforms of the north-ring service, in their published order.
  const points=[], distances=[], stopS=[];
  let total=0;
  function point(x,z) {
    const p=points[points.length-1];
    if(p) total+=Math.hypot(x-p.x,z-p.z);
    points.push({x,z}); distances.push(total);
  }
  function turn(cx,cz,tx,tz) {
    const p=points[points.length-1];
    for(let j=1;j<=16;j++){
      const u=j/16, v=1-u;
      point(v*v*p.x+2*v*u*cx+u*u*tx,v*v*p.z+2*v*u*cz+u*u*tz);
    }
  }
  function buildRoute() {
    point(-196.25,82); point(-196.25,67.57); stopS.push(total);
    point(-196.25,-80); turn(-196.25,-91.25,-185,-91.25);
    point(-37.57,-91.25); stopS.push(total);
    point(200,-91.25); turn(211.25,-91.25,211.25,-80);
    point(211.25,-31.57); stopS.push(total);
    point(211.25,15); turn(211.25,21.5,215,21.5); turn(218.75,21.5,218.75,15);
    point(218.75,-85); turn(218.75,-98.75,205,-98.75);
    point(-190,-98.75); turn(-203.75,-98.75,-203.75,-85);
    point(-203.75,87); turn(-203.75,93.5,-200,93.5); turn(-196.25,93.5,-196.25,87);
    point(-196.25,82);
  }
  const wrap=s=>(s+total)%total;
  function pathAt(s) {
    s=wrap(s);
    let l=1,r=points.length-1;
    while(l<r){ const m=(l+r)>>1; if(distances[m]<s) l=m+1; else r=m; }
    const a=points[l-1], b=points[l], t=(s-distances[l-1])/(distances[l]-distances[l-1]);
    return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
  }
  function roadPose(s) {
    const p=pathAt(s),fore=pathAt(s+1.1),aft=pathAt(s-1.1);
    p.yaw=Math.atan2(aft.z-fore.z,fore.x-aft.x);return p;
  }
  function place(bus) {
    const d=bus.userData, p=roadPose(d.s);
    bus.rotation.y=p.yaw;
    bus.position.set(p.x,AG.World.bridgeHeightAt(p.x,p.z)||0,p.z);
    d.displays.forEach((panel,i)=>{panel.visible=i===d.next;});
    for(const {leaf,dir,closed} of d.leaves){
      leaf.position.x=closed+dir*.63*d.door;
      leaf.position.z=1.20+.072*Math.min(1,d.door*4);
    }
  }
  const dwellTime=11, cruise=9.2;
  function arrive(bus,i) {
    const d=bus.userData;
    d.s=stopS[i]; d.at=i; d.next=(i+1)%T.stops.length; d.dwell=dwellTime; d.speed=0;
  }
  function advance(bus,dt) {
    const d=bus.userData;
    if(d.at!==null) {
      d.dwell=Math.max(0,d.dwell-dt);
      d.door=THREE.MathUtils.clamp(d.door+(d.dwell>.95?1:-1)*dt*1.36,0,1);
      if(d.dwell<=0&&d.door<=.01){ d.door=0; d.at=null; }
      return;
    }
    const remaining=wrap(stopS[d.next]-d.s);
    const p=pathAt(d.s), inTurn=(p.x<-190||p.x>200)&&(p.z < -76 || p.z>81 || (p.x>200&&p.z>12));
    const permitted=Math.min(inTurn?4.7:cruise,Math.sqrt(2*2.2*remaining));
    d.speed=THREE.MathUtils.clamp(permitted,Math.max(0,d.speed-2.8*dt),d.speed+1.8*dt);
    const travel=Math.max(.16,d.speed)*dt;
    const reached=remaining<=travel+.006, candidate=reached?stopS[d.next]:wrap(d.s+travel);
    const next=roadPose(candidate),foot=AG.World.bridgeHeightAt(next.x,next.z)||0;
    if(AG.NPCs?.vehicleYields(bus,next.x,next.z,next.yaw,foot)){
      d.speed=0;return;
    }
    if(reached)arrive(bus,d.next);
    else d.s=candidate;
    bus.position.set(next.x,foot,next.z);bus.rotation.y=next.yaw;
  }
  function available(index) {
    return T.buses.find(bus=>bus.userData.at===index && bus.userData.door>.78 && bus.userData.dwell>1.15);
  }

  function nearestStop() {
    const p=AG.UI.WALK.pos;
    let index=0,best=Infinity;
    T.stops.forEach((stop,i)=>{
      const d=Math.hypot(stop.x-p.x,stop.z-p.z);
      if(d<best){best=d;index=i;}
    });
    return {index,distance:best};
  }
  function standAt(index) {
    const stop=T.stops[index], w=AG.UI.WALK;
    const sideX=Math.sin(stop.angle),sideZ=Math.cos(stop.angle);
    // The curb-side tactile strip connects directly to the existing sidewalk.
    AG.UI.teleport(stop.x-sideX*.56,stop.z-sideZ*.56);
    w.fly=false; w.yaw=stop.angle+.55; w.pitch=-.026;
    AG.UI.resetWalkInput();
  }
  function futureArrival(index) {
    let best=Infinity;
    for(const bus of T.buses){
      const d=bus.userData;
      if(d.at===index && d.dwell>1.15) return 0;
      let via=0, i=d.next;
      while(i!==index){via++;i=(i+1)%T.stops.length;}
      const meters=(d.at===index?total:wrap(stopS[index]-d.s));
      const estimate=meters/cruise+(d.at===null?0:d.dwell)+via*dwellTime;
      best=Math.min(best,estimate);
    }
    return Math.ceil(best);
  }
  let streetTime=0;
  function advanceStreet(dt,lightsOn){
    streetTime+=dt;
    AG.NPCs.update(dt,streetTime);
    AG.GateLife.moveCars(dt,lightsOn);
    if(AG.state.traffic)for(const bus of T.buses)advance(bus,dt);
  }
  function waitFor(index) {
    // Advance the whole fleet in the same clock, preserving its spacing.
    for(let tick=0;tick<1800&&!available(index);tick++){
      // A pedestrian already on a crossing continues to the other kerb while time advances.
      advanceStreet(.2,AG.Vehicles.runningLights());
    }
    T.buses.forEach(place); drawPanel();
  }
  function board(bus) {
    const w=AG.UI.WALK, d=bus.userData;
    T.riding=bus; currentStop=d.at; requested=null; fast=false;
    w.fly=false; w.yaw=bus.rotation.y-halfPi; w.pitch=-.035; lastYaw=bus.rotation.y;
    AG.UI.resetWalkInput();
    if(document.pointerLockElement) document.exitPointerLock();
    document.body.classList.add('onCampusBus');
    T.updateCamera(); drawPanel();
  }
  function alight(index) {
    T.riding=null; requested=null; fast=false;
    document.body.classList.remove('onCampusBus');
    standAt(index); drawPanel();
  }
  T.cancelRide=function(){
    if(T.riding) alight(currentStop);
  };
  const seat=new THREE.Vector3(-.64,1.83,-.78),eye=new THREE.Vector3(),rotation=new THREE.Euler(0,0,0,'YXZ');
  let currentStop=0, requested=null, fast=false, lastYaw=0;
  T.updateCamera=function(){
    const bus=T.riding; if(!bus) return;
    const camera=AG.app.camera, w=AG.UI.WALK;
    const offset=bus.rotation.y-lastYaw;
    w.yaw+=Math.atan2(Math.sin(offset),Math.cos(offset)); lastYaw=bus.rotation.y;
    bus.updateMatrixWorld(true); eye.copy(seat).applyMatrix4(bus.matrixWorld);
    camera.position.copy(eye); w.pos.copy(eye);
    camera.quaternion.setFromEuler(rotation.set(w.pitch,w.yaw,0,'YXZ'));
    AG.UI.rig.target.copy(eye);
  };

  let ui;
  function createPanel() {
    const el=document.createElement('section');
    el.id='transitPanel'; el.className='pe'; el.hidden=true; el.setAttribute('aria-label','校园公交');
    el.innerHTML='<div class="transitMessage"><strong></strong><small></small></div>'+
      '<label id="transitDestination" hidden><span>到站下车</span><select aria-label="选择下车站">'+
      '<option value="">选择车站</option>'+T.stops.map((s,i)=>'<option value="'+i+'">'+s.name+'</option>').join('')+
      '</select></label><div class="transitButtons"><button id="transitAction" type="button"></button>'+
      '<button id="transitSpeed" type="button" hidden>加速乘车</button></div>';
    document.getElementById('hud').appendChild(el);
    ui={el,title:el.querySelector('strong'),detail:el.querySelector('small'),action:el.querySelector('#transitAction'),
      speed:el.querySelector('#transitSpeed'),label:el.querySelector('label'),select:el.querySelector('select')};
    ui.action.addEventListener('click',()=>{
      if(!T.riding && !atPlatform(nearestStop())) standAt(nearestStop().index);
      else T.interact();
      drawPanel();
    });
    ui.select.addEventListener('change',()=>{
      requested=ui.select.value===''?null:Number(ui.select.value);
      ui.select.blur(); drawPanel();
    });
    ui.speed.addEventListener('click',()=>{fast=!fast;drawPanel();});
  }
  function showText(el,value){if(el.textContent!==value) el.textContent=value;}
  function visible(el,on){if(el.hidden===on) el.hidden=!on;}
  function exteriorWalk() {
    return AG.UI?.WALK.active && !AG.RoomView?.active && !AG.Interiors?.active;
  }
  function atPlatform(near){
    const w=AG.UI.WALK, stop=T.stops[near.index];
    const across=(w.pos.x-stop.x)*Math.sin(stop.angle)+(w.pos.z-stop.z)*Math.cos(stop.angle);
    return !w.fly && w.pos.y<3.6 && near.distance<=6.2 && across>=-1.9 && across<=3.4;
  }
  function drawPanel() {
    if(!ui) return;
    const active=AG.state.traffic&&exteriorWalk();
    visible(ui.el,active); if(!active) return;
    const bus=T.riding, near=nearestStop(), at=atPlatform(near);
    ui.el.classList.toggle('transitShortcut',!bus&&!at);
    visible(ui.label,!!bus); visible(ui.speed,!!bus);
    if(bus){
      const d=bus.userData, open=d.at!==null&&d.door>.78&&d.dwell>1.15;
      showText(ui.title,open?'停靠 · '+T.stops[d.at].name:'下一站 · '+T.stops[d.next].name);
      showText(ui.detail,requested===null?'校园接驳　｜　模拟班次':'已预约在「'+T.stops[requested].name+'」下车');
      showText(ui.action,open?'本站下车':'下一站下车');
      showText(ui.speed,fast?'恢复车速':'加速乘车');
      ui.speed.setAttribute('aria-pressed',String(fast));
      const value=requested===null?'':String(requested);
      if(ui.select.value!==value) ui.select.value=value;
      // A vehicle at the boarding stop can already be left via the action button.
      for(const opt of ui.select.options) opt.disabled=opt.value!==''&&d.at!==null&&Number(opt.value)===d.at;
    } else if(at){
      const index=near.index, open=available(index), eta=futureArrival(index);
      showText(ui.title,T.stops[index].name);
      showText(ui.detail,open?'车门已开 · 可以上车':eta===0?'公交车正在开门':'模拟班次 · 约 '+eta+' 秒到站');
      showText(ui.action,open?'上车　E':'快进候车　E');
    } else showText(ui.action,'去公交站');
  }
  T.interact=function(){
    if(!AG.state.traffic||!exteriorWalk()) return false;
    if(T.riding){
      const d=T.riding.userData;
      if(d.at!==null&&d.door>.78&&d.dwell>1.15) alight(d.at);
      else {requested=d.next;drawPanel();}
      return true;
    }
    const near=nearestStop(); if(!atPlatform(near)) return false;
    const bus=available(near.index);
    if(bus) board(bus);
    else waitFor(near.index);
    return true;
  };
  T.build=function(scene,vehicles) {
    buildRoute();
    for(let i=0;i<3;i++){
      const bus=passengerBus(), d=bus.userData;
      bus.name='校园低地板公交 '+(i+1);
      d.roadBody={length:5.31,width:1.31,height:3.12};
      d.door=1; arrive(bus,i);
      bus.visible=AG.state.traffic;
      scene.add(bus); vehicles.cars.push(bus); vehicles.shuttles.push(bus); T.buses.push(bus);
      AG.World.addInteract(bus,bus.name,()=>{
        if(!bus.visible) return;
        if(!T.interact()) U.bus.emit('toast','切换步行后，前往公交站乘车');
      });
      place(bus);
    }
    cabinLamp=new THREE.PointLight(0xffe8bd,1.9,8,1.7);
    cabinLamp.visible=false; scene.add(cabinLamp);
    createPanel();
  };
  let refresh=0;
  T.update=function(dt,lightsOn=false) {
    if(!AG.state.traffic && T.riding) T.cancelRide();
    const scaled=dt*(fast?4:1), steps=Math.max(1,Math.ceil(scaled/.12));
    for(let i=0;i<steps;i++)advanceStreet(scaled/steps,lightsOn);
    for(const bus of T.buses){
      bus.visible=!!AG.state.traffic;
      bus.userData.lighting.visible=lightsOn;
      if(!bus.visible) continue;
      const d=bus.userData, rain=AG.Surfaces.rainfall.value, snow=AG.state.weather==='snow'?AG.state.rain*.42:0;
      const sweep=Math.max(rain,snow);
      if (sweep>.035 || d.wiperPhase>0) {
        d.wiperPhase+=dt*(.50+1.25*sweep);
        if(d.wiperPhase>=1) d.wiperPhase=sweep>.035?d.wiperPhase%1:0;
      }
      const angle=-.075-1.27*(.5-.5*Math.cos(d.wiperPhase*Math.PI*2));
      for(const blade of d.wipers) blade.rotation.x=angle;
      place(bus);
    }
    if(T.riding){
      const d=T.riding.userData;
      if(d.at!==null) {
        currentStop=d.at;
        if(d.at===requested&&d.door>.78) alight(d.at);
      }
    }
    cabinLamp.visible=!!(T.riding&&lightsOn);
    if(cabinLamp.visible) cabinLamp.position.copy(T.riding.position).y+=2.68;
    refresh-=dt;
    if(refresh<=0){refresh=.16;drawPanel();}
  };
})(window.AG);
