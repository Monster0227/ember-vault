/* Low coastal landscape beyond the walkable campus. Batched tree cards keep distant
   foliage cheap in the overhead view and give the outdoor streets a horizon. */
(function(AG) {
  'use strict';

  function treelineTexture() {
    return AG.U.tex(768,256,(ctx)=>{
      const random=AG.U.rng(8316);
      for(let type=0;type<3;type++) {
        const ox=type*256;
        ctx.save();ctx.translate(ox,0);
        const height=type===1?168:136, radius=type===1?55:91;
        const tips=[];
        function branch(x,y,angle,len,width,depth) {
          const ex=x+Math.sin(angle)*len,ey=y-Math.cos(angle)*len;
          ctx.strokeStyle=depth>2?'#544c3d':'#685e4b';ctx.lineWidth=width;ctx.lineCap='round';
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();
          if(depth<=1){tips.push([ex,ey]);return;}
          branch(ex,ey,angle-.22-random()*.44,len*(.60+random()*.10),width*.64,depth-1);
          branch(ex,ey,angle+.21+random()*.40,len*(.63+random()*.10),width*.64,depth-1);
        }
        branch(128,249.5,-.05,height*.42,7,5);
        for(let n=0;n<230;n++){
          const theta=random()*Math.PI*2,r=Math.sqrt(random());
          const x=127+Math.cos(theta)*r*radius, y=100+Math.sin(theta)*r*(type===1?81:68);
          tips.push([x,y]);
        }
        tips.sort((a,b)=>b[1]-a[1]);
        for(const [x,y] of tips){
          const d=(1-y/225)*.8+(1-x/256)*.2;
          for(let j=0;j<19;j++){
            const a=random()*6.28,rad=Math.sqrt(random())*(5+random()*11);
            const l=18+d*15+random()*7;
            ctx.fillStyle='hsl('+(76+random()*17)+' '+(15+random()*9)+'% '+l+'%)';
            ctx.beginPath();ctx.ellipse(x+Math.cos(a)*rad,y+Math.sin(a)*rad,
              1.3+random()*2.8,1.1+random()*2.3,a,0,Math.PI*2);ctx.fill();
          }
        }
        ctx.restore();
      }
    });
  }

  AG.buildSeatingLawns=function(W,scene,benches) {
    // Each origin is on the adjoining footpath, with local +Z pointing into the lawn.
    const sites=[
      [114,-78.5,-.30,10.4,5.8], [64.4,44,Math.PI/2,8.0,5.4],
      [-118,-120,-Math.PI/2,9.3,5.8], [125,148.3,Math.PI,7.6,4.9]
    ];
    const lawnPos=[],lawnUv=[],lawnColors=[],blades=[],bladeColors=[],random=AG.U.rng(8439);
    W.seatingPads=[];
    const turf=W.M.grass.clone();turf.vertexColors=true;
    W.outdoorSurfaces.set(turf,'turf');
    for(const [cx,cz,yaw,rx,rz] of sites){
      const c=Math.cos(yaw),s=Math.sin(yaw);
      const at=(u,v)=>[cx+c*u+s*v,cz-s*u+c*v];
      const ground=(x,z)=>W.groundHeightAt(x,z);
      const [px,pz]=at(0,2.31);
      W.seatingPads.push({x:px,z:pz,c,s});
      const pad=W.fn.groundPlane(7.4,2.68,W.M.plaza,px,pz,ground(px,pz)+.074);
      pad.rotation.y=yaw;scene.add(pad);
      // Leave room for a wheelchair beside each pair of inward-facing seats.
      for(const u of [-2.18,.45]){const [x,z]=at(u,2.54);benches.push([x,z,yaw,.075]);}
      const edge=(u,side)=>9+rz*(side*Math.sqrt(Math.max(0,1-u*u))*(1+.10*Math.sin(3.6*u+.7*side))+.14*Math.sin(3.1*u));
      for(let i=0;i<22;i++){
        const a=i/11-1,b=(i+1)/11-1;
        const tint=(Math.floor(i/2)%2)*.044+.89;
        for(const [u,v] of [[a,edge(a,-1)],[a,edge(a,1)],[b,edge(b,1)],[a,edge(a,-1)],[b,edge(b,1)],[b,edge(b,-1)]]){
          const [x,z]=at(u*rx,v);
          lawnPos.push(x,ground(x,z)+.034,z);lawnUv.push(x/2.8,-z/2.8);
          lawnColors.push(tint*.91,tint,tint*.90);
        }
      }
      // Narrow clumps of ornamental grass follow the back curve, leaving open turf in front.
      for(let clump=0;clump<48;clump++){
        const u=(random()-.5)*1.83,v=edge(u,1)-random()*.87;
        const [x,z]=at(u*rx,v),base=ground(x,z)+.04;
        const tone=random(),height=.19+random()*.20;
        for(let j=0;j<8;j++){
          const a=random()*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a);
          const spread=.04+random()*.12,half=.014+random()*.014,lift=height*(.65+random()*.7);
          const bx=x+dx*spread,bz=z+dz*spread,lean=.08+random()*.13;
          blades.push(bx-dz*half,base,bz+dx*half,bx+dz*half,base,bz-dx*half,bx+dx*lean,base+lift,bz+dz*lean);
          bladeColors.push(.065,.12,.042, .085,.15,.05, .16+tone*.14,.23+tone*.11,.075+tone*.05);
        }
      }
    }
    function batch(name,positions,colors,material,uv){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      g.computeVertexNormals();
      const mesh=new THREE.Mesh(g,material);mesh.name=name;mesh.receiveShadow=true;scene.add(mesh);
    }
    batch('休憩草坪及花境',lawnPos,lawnColors,turf,lawnUv);
    W.borderGrasses=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.95});
    W.borderGrasses.onBeforeCompile=shader=>AG.Surfaces.snowCaps(shader);
    batch('草坪边缘的观赏草',blades,bladeColors,W.borderGrasses);
  };

  AG.buildHorizon=function(group, turf, canalX) {
    const geometry=new THREE.PlaneGeometry(3200,3200,80,80);
    geometry.rotateX(-Math.PI/2);
    const pos=geometry.attributes.position, uv=geometry.attributes.uv;
    const colors=[], tone=new THREE.Color();
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i)-45,z=pos.getZ(i);
      const out=Math.max(0,x-255,-443-x,z-260,-225-z);
      const ridge=Math.min(1,out/110);
      const broad=Math.sin(x*.0051+z*.0018)*Math.cos(z*.0073)+.45*Math.sin(z*.0134-x*.002);
      pos.setXYZ(i,x,-2.16+ridge*(1.48+Math.max(0,broad)*1.12),z);
      uv.setXY(i,x/8,-z/8);
      tone.setRGB(.86+.07*broad,.90+.04*broad,.81+.05*broad);
      colors.push(tone.r,tone.g,tone.b);
    }
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    const fields=new THREE.MeshStandardMaterial({map:turf.map,color:0xc0cba9,vertexColors:true,roughness:1});
    fields.onBeforeCompile=shader=>{
      shader.uniforms.canalLine={value:new THREE.Vector2(canalX(0),canalX(1)-canalX(0))};
      shader.fragmentShader='uniform vec2 canalLine;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 at=vMapUv*8.;
        float verge=abs(at.x-(canalLine.x+canalLine.y*at.y));
        float stream=(1.-smoothstep(8.,10.,verge))*smoothstep(196.,226.,abs(at.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.060,.133,.140),stream*.94);
      `);
    };
    const terrain=new THREE.Mesh(geometry,fields);
    terrain.name='校外林地与低平原';terrain.receiveShadow=true;group.add(terrain);

    const mat=new THREE.MeshStandardMaterial({map:treelineTexture(),alphaTest:.38,
      roughness:1,side:THREE.DoubleSide,vertexColors:false});
    const rng=AG.U.rng(5892),belts=[
      [-585,-298,460,-298,77],[-620,-410,630,-475,95],[350,-255,350,330,38],
      [475,-475,620,518,62],[-480,325,360,323,66],[-760,506,563,485,92],
      [-627,-348,-715,468,64],[-825,-640,-950,690,77]
    ];
    const clusters=[[],[],[]];
    for(const [ax,az,bx,bz,count] of belts)for(let i=0;i<count;i++){
      const t=(i+rng())/count, x=ax+(bx-ax)*t+(rng()-.5)*41, z=az+(bz-az)*t+(rng()-.5)*35;
      if(Math.abs(x-canalX(z))<21 || (i%21>16 && rng()>.45))continue;
      const type=Math.floor(rng()*3), h=5.8+rng()*7.2;
      clusters[type].push({x,z,h,w:h*(.78+rng()*.38),angle:rng()*Math.PI,shade:.63+rng()*.36});
    }
    const o=new THREE.Object3D(), rgb=new THREE.Color();
    clusters.forEach((trees,i)=>{
      const quad=new THREE.PlaneGeometry(1,1),uv=quad.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setX(j,(i+.004+uv.getX(j)*.992)/3);
      const mesh=new THREE.InstancedMesh(quad,mat,trees.length*2);
      let n=0;
      for(const t of trees)for(const angle of [t.angle,t.angle+Math.PI/2]){
        o.position.set(t.x,t.h*.5-1.55,t.z);o.scale.set(t.w,t.h,1);o.rotation.y=angle;o.updateMatrix();
        mesh.setMatrixAt(n,o.matrix);mesh.setColorAt(n++,rgb.setRGB(t.shade,t.shade,t.shade*.95));
      }
      mesh.name='远景林带';mesh.computeBoundingSphere();group.add(mesh);
    });
  };
})(window.AG);
