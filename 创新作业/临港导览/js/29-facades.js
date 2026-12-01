/* Masonry openings, folded sills and glazed frames, built in facade coordinates. */
(function (AG) {
  'use strict';
  const cache = new Map(), walls = [], center = new THREE.Vector3();

  function makeShell(w, h, d, baySize, storey, door, detailed, balconies) {
    const p = [], uv = [], shell = [], frames = [];
    let windows = 0;
    for (const [nx, nz] of [[0,1], [1,0], [0,-1], [-1,0]]) {
      const run = nz ? w : d, outward = (nz ? d : w) / 2;
      const gallery=balconies && nz !== 0, margin=gallery ? 1.6 : 0;
      const columns = gallery ? Math.max(5,Math.round(run/4.7)) : Math.max(1, Math.round(run / baySize));
      const rows = Math.max(1, Math.round(h / storey));
      const bw = (run-2*margin) / columns, fh = h / rows;
      const leftEdge=gallery ? .155 : 24/88, lowerEdge=gallery ? .48/fh+.04 : .25;
      const upperEdge=gallery ? lowerEdge+.64 : .75;
      const opening = door && nz === 1 ? (typeof door==='number' ? door : 1.15) : 0;
      // Each corner is [along, elevation, relief]. Positive relief projects outside.
      function quad(a,b,c,e, range, metal=false) {
        const base = p.length / 3;
        for (const [x,y,z] of [a,b,c,e]) {
          p.push(nz*x + nx*(outward+z), y, -nx*x + nz*(outward+z));
        }
        uv.push(range[0],range[1],range[2],range[1],range[2],range[3],range[0],range[3]);
        (metal ? frames : shell).push(base,base+1,base+2,base,base+2,base+3);
      }
      // Re-map the same glass swatch to each actual balcony aperture.
      function swatchAxis(value,lo,hi,a,b){
        const index=Math.floor(value), t=value-index;
        if(t<lo)return (index+a*t/lo)/4;
        if(t<hi)return (index+a+(b-a)*(t-lo)/(hi-lo))/4;
        return (index+b+(1-b)*(t-hi)/(1-hi))/4;
      }
      const coords=(x,y)=>gallery ? [swatchAxis((x+run/2-margin)/bw,leftEdge,1-leftEdge,24/88,64/88),
        swatchAxis(y/fh,lowerEdge,upperEdge,.25,.75)] : [(x+run/2)/bw/4, y/fh/4];
      function patch(l,r,b,t,z,range,metal=false) {
        if (r-l<.001 || t-b<.001) return;
        quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],range || [...coords(l,b),...coords(r,t)],metal);
      }
      // Preserve an actual empty doorway at *both* detail levels. A ray can pass
      // through it while the animated leaf rotates; the two jambs have real depth.
      const lintel=typeof door==='number'&&door>0 ? 3.99 : 3.04, plain=[.008,.055,.046,.21];
      if (!detailed && !gallery) {
        if (opening) {
          patch(-run/2,-opening,0,lintel,0);
          patch(opening,run/2,0,lintel,0);
          patch(-run/2,run/2,lintel,h,0);
        } else patch(-run/2,run/2,0,h,0);
        continue;
      }
      if(margin){
        patch(-run/2,-run/2+margin,0,h,0,plain);
        patch(run/2-margin,run/2,0,h,0,plain);
      }
      for (let row=0; row<rows; row++) {
        const b=row*fh, t=b+fh;
        for (let col=0; col<columns; col++) {
          const l=-run/2+margin+col*bw, r=l+bw;
          if (opening && b<lintel && l<opening && r>-opening) {
            patch(l,Math.min(r,-opening),b,Math.min(t,lintel),0,plain);
            patch(Math.max(l,opening),r,b,Math.min(t,lintel),0,plain);
            patch(l,r,Math.max(b,lintel),t,0,plain);
            continue;
          }
          const left=l+bw*leftEdge, right=r-bw*leftEdge, sill=b+fh*lowerEdge, head=b+fh*upperEdge;
          const reveal=.245, rebate=-reveal, frameZ=rebate+.087;
          patch(l,r,b,sill,0);
          patch(l,r,head,t,0);
          patch(l,left,sill,head,0);
          patch(right,r,sill,head,0);
          if(!detailed){
            patch(left,right,sill,head,0);
            continue;
          }
          // Four masonry returns turn into the opening, with independent normals.
          quad([left,sill,0],[left,sill,rebate],[left,head,rebate],[left,head,0],plain);
          quad([right,sill,rebate],[right,sill,0],[right,head,0],[right,head,rebate],plain);
          quad([left,head,0],[left,head,rebate],[right,head,rebate],[right,head,0],plain);
          quad([left,sill,rebate],[left,sill,0],[right,sill,0],[right,sill,rebate],plain);
          patch(left,right,sill,head,rebate);
          // Projecting metal ribs and the transom shade the glass at grazing angles.
          const width=right-left, post=.052, cross=head-(head-sill)*.29;
          for (const x of [left+post/2,(left+right)/2,right-post/2]) {
            patch(x-post/2,x+post/2,sill,head,frameZ,plain,true);
            quad([x+post/2,sill,frameZ],[x+post/2,sill,rebate],[x+post/2,head,rebate],[x+post/2,head,frameZ],plain,true);
            quad([x-post/2,sill,rebate],[x-post/2,sill,frameZ],[x-post/2,head,frameZ],[x-post/2,head,rebate],plain,true);
          }
          patch(left,right,head-post,head,frameZ,plain,true);
          patch(left,right,cross-.031,cross+.031,frameZ+.005,plain,true);
          quad([left,cross+.031,frameZ],[right,cross+.031,frameZ],[right,cross+.031,rebate],[left,cross+.031,rebate],plain,true);
          const sl=left-.10,sr=sl+width+.20;
          quad([sl,sill-.04,.18],[sr,sill-.04,.18],[sr,sill+.027,-.12],[sl,sill+.027,-.12],plain);
          patch(sl,sr,sill-.12,sill-.04,.18,plain);
          windows++;
        }
      }
      if (opening) {
        for (const side of [-1,1]) {
          const x=side*opening, z1=side<0?0:-.28, z2=side<0?-.28:0;
          quad([x,0,z1],[x,0,z2],[x,lintel,z2],[x,lintel,z1],plain);
        }
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(shell.concat(frames));
    g.addGroup(0,shell.length,0);
    if (frames.length) g.addGroup(shell.length,frames.length,1);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    g.userData.openings=windows;
    return g;
  }

  function mesh(w,h,d,bay,storey,hasDoor,cladding,frame,balconies=false) {
    const key=[w,h,d,bay,storey,hasDoor||0,balconies].join('/');
    if (!cache.has(key)) {
      cache.set(key,{near:makeShell(w,h,d,bay,storey,hasDoor,true,balconies),
        far:makeShell(w,h,d,bay,storey,hasDoor,false,balconies)});
    }
    const shapes=cache.get(key);
    const wall=new THREE.Mesh(shapes.far,[cladding,frame]);
    wall.castShadow=wall.receiveShadow=true;
    wall.userData.windowCount=shapes.near.userData.openings;
    walls.push({wall,shapes});
    return wall;
  }
  const entrances=[];
  const guardMeshes=[];
  let guardMetal;
  function balconyGuards(parent,w,d,floors,height) {
    const pos=[], indices=[];
    // Each slender square picket has a front and an edge. The existing slab, top rail
    // and bay piers complete the guard. Drop the fine lattice at distant camera ranges.
    const n=Math.max(8,Math.round((w-2.0)/.19)),step=(w-2.0)/n;
    for(const side of [-1,1]){
      const z=side*(d/2+.84);
      for(let f=1;f<floors;f++){
        const bottom=f*height/floors+.49,top=bottom+.74;
        for(let j=0;j<=n;j++){
          const x=-w/2+1+j*step,k=pos.length/3;
          pos.push(x-.012,bottom,z,x+.012,bottom,z,x+.012,top,z,x-.012,top,z,
            x+.012,bottom,z-side*.026,x+.012,top,z-side*.026);
          indices.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+5,k+1,k+5,k+2);
        }
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
    guardMetal||=new THREE.MeshStandardMaterial({color:0x838e88,roughness:.47,metalness:.42,side:THREE.DoubleSide});
    const m=new THREE.Mesh(g,guardMetal);m.receiveShadow=true;m.name='balcony-guards';parent.add(m);guardMeshes.push(m);
  }
  const wet={value:0}, evening={value:0};
  let lobbyMaterial;
  const uses={
    A0:'library', A6:'lab', A7:'service', A8:'canteen', A9:'exhibit', B1:'teaching',
    B2:'lab', B3:'lab', B4:'arts', B5:'lab', C10:'canteen', C11:'clinic',
    D2:'sport', D3:'track', E1:'office', E2:'workshop', E3:'plant', EXP2:'parcel', Z1:'service'
  };
  const boardTypes=[
    ['教学信息','ACADEMIC SERVICES','#38746d'],['实验教学','LABORATORY','#4e6b7e'],
    ['餐厅公示','DINING HALL','#9c633c'],['学生事务','STUDENT SERVICES','#487e79'],
    ['校园活动','STUDENT ACTIVITIES','#945955'],['医疗服务','CAMPUS CLINIC','#468774'],
    ['体育教学','SPORTS HALL','#466d89'],['赛事服务','ATHLETICS','#3d756c'],
    ['工程实训','ENGINEERING','#94704e'],['项目资料','PROJECTS','#716b5a'],
    ['能源展示','ENERGY EXHIBIT','#995047'],['能源运行','ENERGY CENTRE','#426e74'],
    ['自助还书','BOOK RETURN','#4a5c55'],['自助寄件','PARCEL DROP','#3d5b55']
  ];
  function noticeAtlas() {
    const size=256;
    const canvas=AG.U.canvas(1024,1024,(ctx)=>{
      boardTypes.forEach(([name,english,ink],i)=>{
        ctx.save();ctx.translate(i%4*size,Math.floor(i/4)*size);
        if(i>=12){
          ctx.fillStyle=ink;ctx.fillRect(0,0,size,size);ctx.fillStyle='#efe9d3';
          ctx.textAlign='center';ctx.scale(1,3.08);ctx.font='600 34px "Microsoft YaHei",sans-serif';
          ctx.fillText(name,128,47);ctx.font='14px sans-serif';ctx.fillText(english,128,67);
          ctx.restore();return;
        }
        ctx.fillStyle='#e7e3d8';ctx.fillRect(0,0,size,size);
        ctx.fillStyle=ink;ctx.fillRect(0,0,size,63);
        ctx.fillStyle='#fbf4de';ctx.font='600 24px "Microsoft YaHei",sans-serif';ctx.fillText(name,15,32);
        ctx.font='10px sans-serif';ctx.fillText(english,16,51);
        for(let page=0;page<2;page++){
          const x=12+page*119,y=76+page*3;
          ctx.fillStyle='#c7c7bc';ctx.fillRect(x+2,y+3,110,155);
          ctx.fillStyle=page?'#ede9db':'#f7f3e6';ctx.fillRect(x,y,110,155);
          ctx.fillStyle=ink;ctx.fillRect(x+9,y+11,65,4);
          ctx.strokeStyle=ink;ctx.lineWidth=2;
          if(i===6||i===7){
            ctx.strokeRect(x+12,y+33,83,52);ctx.beginPath();ctx.arc(x+54,y+59,12,0,Math.PI*2);ctx.stroke();
            ctx.beginPath();ctx.moveTo(x+54,y+33);ctx.lineTo(x+54,y+85);ctx.stroke();
          }else if(i===1||i>=8){
            for(let line=0;line<4;line++){
              ctx.strokeRect(x+10+line*18,y+37+line%2*10,16,24);
              ctx.beginPath();ctx.moveTo(x+18+line*18,y+71);ctx.lineTo(x+37+line*18,y+71);ctx.stroke();
            }
          }else{
            const heights=[26,15,34,22,30];
            for(let c=0;c<5;c++)ctx.fillRect(x+12+c*17,y+73-heights[(c+i+page)%5],11,heights[(c+i+page)%5]);
          }
          for(let line=0;line<7;line++){
            ctx.fillStyle=line===3?ink:'#95998c';
            ctx.fillRect(x+9,y+91+line*7,85-((i*13+page*7+line*17)%37),line===3?2.5:1.4);
          }
          ctx.fillStyle='#777d72';ctx.fillRect(x+48,y-2,14,5);
        }
        ctx.restore();
      });
    });
    const atlas=new THREE.CanvasTexture(canvas);atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;return atlas;
  }
  function entranceMaterial(){
    if(lobbyMaterial)return lobbyMaterial;
    const records=noticeAtlas();
    lobbyMaterial=new THREE.MeshStandardMaterial({roughness:.68,metalness:.15});
    lobbyMaterial.onBeforeCompile=shader=>{
      shader.uniforms.entranceWet=wet;shader.uniforms.entranceNight=evening;shader.uniforms.entranceRecords={value:records};
      const vary='varying float entranceFinish; varying vec2 recordUv; varying float recordFace;\n';
      shader.vertexShader='attribute float finishId;\n'+vary+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n entranceFinish=finishId;recordUv=uv;recordFace=normal.z;');
      shader.fragmentShader='uniform float entranceWet,entranceNight;uniform sampler2D entranceRecords;\n'+vary+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(entranceFinish>=4. && recordFace>.95){
          float tile=entranceFinish-4.;
          vec2 tileUV=vec2(mod(tile,4.),3.-floor(tile/4.));
          diffuseColor.rgb*=texture2D(entranceRecords,(tileUV+.002+.996*recordUv)/4.).rgb;
        }
      `).replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        if(entranceFinish<.5){roughnessFactor=.83;metalnessFactor=.035;}
        else if(entranceFinish<1.5){roughnessFactor=.41-.09*entranceWet;metalnessFactor=.57;}
        else if(entranceFinish<2.5){roughnessFactor=.62;metalnessFactor=.05;}
        else if(entranceFinish<3.5){roughnessFactor=.37;totalEmissiveRadiance+=diffuseColor.rgb*(.08+2.6*entranceNight);}
        else {roughnessFactor=.37;metalnessFactor=.085;}
      `);
    };
    return lobbyMaterial;
  }
  const noticeIndex={teaching:0,lab:1,canteen:2,service:3,arts:4,clinic:5,sport:6,track:7,workshop:8,office:9,exhibit:10,plant:11};
  function entranceFittings(world,door){
    const b=world.bld[door.code],kind=world.program[door.code].kind;
    const use=uses[door.code] || (kind==='dorm' ? 'residence' : 'teaching');
    const parts=[];
    function box(color,x,y,z,w,h,d,finish=0,rx=0,rz=0){parts.push({color,x,y,z,w,h,d,finish,rx,rz});}
    const frame=0x596363, silver=0xb1b5aa, dark=0x333b39, cream=0xd4d1bd;
    const residence=use==='residence', accent=({residence:0xa38468,library:0x927859,canteen:0xa57951,
      clinic:0x779f92,exhibit:0xa45549,workshop:0x8d7459,sport:0x688091,track:0x698584})[use]||0x798781;
    // The mat and its coir strips are behind the sill on the vestibule floor.
    box(dark,0,.079,-.63,1.88,.023,.94);
    for(let i=0;i<11;i++)box(0x787162,0,.094,-1.025+i*.079,1.82,.008,.033,2);
    for(const side of [-1,1]){
      box(0x616b66,side*.94,1.3,-1.23,.085,2.42,.06,1);
      box(accent,side*.72,.63,-1.225,.37,1.02,.052);
    }
    box(dark,0,2.36,-1.21,1.74,.12,.15,1);
    box(0xffe1b1,0,2.33,-1.115,1.51,.036,.034,3);
    // Doors have a wall-mounted visitor call panel, a pinhole speaker grille and an edge indicator.
    box(frame,-1.34,1.37,.125,.26,.44,.083,1);
    box(0x263637,-1.34,1.435,.171,.18,.146,.018,1);
    box(0x95b4a8,-1.34,1.427,.183,.12,.065,.008,2);
    for(let i=0;i<4;i++)box(dark,-1.34,1.335-i*.018,.172,.116,.007,.012,1);
    box(silver,-1.34,1.226,.182,.064,.049,.022,1);
    const sx=(door.code==='D3'||door.code==='B4')?-2.45:2.47;
    if(residence){
      // Individual letter slots are recessed inside a timber-lined bank.
      const number=parseInt(door.code.slice(1),10)||0,cols=number%2?4:3,bankW=cols*.30+.15;
      box(accent,sx,1.45,.125,bankW+.12,1.09,.22);
      box(dark,sx,1.45,.244,bankW,.92,.025);
      for(let row=0;row<3;row++)for(let col=0;col<cols;col++){
        const x=sx+(col-(cols-1)/2)*.30,y=1.45+(row-1)*.27;
        box(row%2?0xb7b8ae:0xa4aaa2,x,y,.263,.284,.255,.05,1);
        box(dark,x,y+.032,.291,.215,.025,.012);
        box(cream,x-.062,y-.067,.293,.102,.036,.012);
        box(frame,x+.09,y-.065,.295,.019,.023,.013,1);
      }
      box(frame,sx,2.03,.15,bankW+.27,.05,.34,1);
    } else if(use==='library'||use==='parcel'){
      const library=use==='library';
      box(0x707c79,sx,1.23,.16,1.49,1.43,.32,1);
      box(0xffffff,sx,1.77,.334,1.04,.23,.025,4+(library?12:13));
      box(dark,sx,1.30,.33,1.18,.35,.06);
      box(accent,sx,1.50,.38,1.35,.095,.22,1,-.17);
      box(silver,sx,1.17,.39,1.18,.075,.24,1,-.14);
      box(0x3e4948,sx,.76,.335,1.19,.48,.032);
      box(0x87938f,sx,.76,.36,1.11,.42,.035,1);
      box(frame,sx+.41,.86,.39,.12,.032,.027,1);
      if(library){
        for(let i=0;i<3;i++)box([0x8d624d,0xa19b7a,0x617f7c][i],sx-.34+i*.098,1.33,.35,.074,.20,.062,2,0,-.085*i);
      }else{
        box(dark,sx-.45,1.71,.34,.15,.20,.018);
        box(0xb1c8b7,sx-.45,1.73,.354,.11,.10,.012,3);
      }
    }else{
      const slot=noticeIndex[use], vertical=use==='track'||use==='clinic';
      const w=vertical?1.10:use==='canteen'?1.99:1.60, h=vertical?1.38:1.11, y=1.60;
      box(dark,sx,y,.10,w+.09,h+.09,.17,1);
      box(0xffffff,sx,y,.20,w,h,.037,4+slot);
      for(const side of [-1,1]){
        box(silver,sx+side*(w+.035)/2,y,.23,.047,h+.09,.095,1);
        box(frame,sx,y+side*(h+.028)/2,.232,w+.10,.049,.088,1);
      }
      box(accent,sx,y+h/2+.077,.160,w+.23,.066,.35,1,-.095);
      box(silver,sx-.06,y-h/2-.025,.294,.084,.021,.028,1);
      if(use==='workshop'||use==='plant'){
        for(let i=0;i<5;i++)box(frame,sx-.54+i*.26,.80,.16,.19,.052,.16,1,-.22);
      }else if(use==='canteen'||use==='service'){
        box(accent,sx,.94,.16,w-.07,.066,.29,2);
        for(const side of [-1,1])box(frame,sx+side*w*.34,.87,.105,.054,.14,.16,1);
      }
    }
    // A continuous threshold toe keeps tiny fittings outside the swinging leaves.
    const geometry=new THREE.BoxGeometry(1,1,1);
    geometry.setAttribute('finishId',new THREE.InstancedBufferAttribute(Float32Array.from(parts,p=>p.finish),1));
    const details=new THREE.InstancedMesh(geometry,entranceMaterial(),parts.length);
    const t=new THREE.Object3D(),color=new THREE.Color();
    parts.forEach((p,i)=>{
      t.position.set(p.x,p.y,p.z);t.scale.set(p.w,p.h,p.d);t.rotation.set(p.rx,0,p.rz);t.updateMatrix();
      details.setMatrixAt(i,t.matrix);details.setColorAt(i,color.setHex(p.color));
    });
    details.name='entrance-fittings';
    details.userData.components=parts.length;details.userData.use=use;
    details.receiveShadow=true;
    const base=door.baseY??world.entrySillHeight(door.code,door.x,door.z);
    details.position.copy(b.group.worldToLocal(new THREE.Vector3(door.x+door.nx*.10,base,door.z+door.nz*.10)));
    details.rotation.y=Math.atan2(door.nx,door.nz)-b.group.rotation.y;
    b.group.add(details);details.updateWorldMatrix(true,false);
    entrances.push({details,at:details.getWorldPosition(new THREE.Vector3())});
  }
  function update(camera) {
    if (!camera) return;
    wet.value=AG.Surfaces.wetness.value;evening.value=AG.state.neon ? AG.World.sky?.night || 0 : 0;
    for(const {details,at} of entrances){
      const range=(AG.compactGPU?36:57)+(details.visible?4:0);
      details.visible=at.distanceToSquared(camera.position)<range*range;
    }
    for(const m of guardMeshes){
      const sphere=m.geometry.boundingSphere,limit=sphere.radius+(AG.compactGPU?26:44)+(m.visible?4:0);
      center.copy(sphere.center).applyMatrix4(m.matrixWorld);m.visible=center.distanceToSquared(camera.position)<limit*limit;
    }
    for (const {wall,shapes} of walls) {
      const sphere=shapes.near.boundingSphere;
      center.copy(sphere.center).applyMatrix4(wall.matrixWorld);
      const range=sphere.radius+(AG.compactGPU ? 59 : 93)+(wall.geometry===shapes.near ? 12 : 0);
      wall.geometry=center.distanceToSquared(camera.position)<range*range ? shapes.near : shapes.far;
    }
  }
  AG.campusFacades={mesh,update,entranceFittings,balconyGuards};
})(window.AG);
