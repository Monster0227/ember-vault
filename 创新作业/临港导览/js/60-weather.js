/* Rain, snow and seasonal foliage share a world-space precipitation field. */
(function (AG) {
  'use strict';
  const U = AG.U;
  const WE = { rain:null, snow:null, leaf:null, splash:null, flash:0, stormTimer:4, wind:new THREE.Vector2() };
  const campus = { left:-440, right:280, near:-250, far:270 };
  const forward = new THREE.Vector3();
  const random = U.rng(250817);
  const anchor = new THREE.Vector2(), windTravel = new THREE.Vector2();
  const shared = {
    uTime:{value:0}, uAnchor:{value:anchor}, uWind:{value:WE.wind}, uTravel:{value:windTravel},
    uAltitude:{value:0}, uDensity:{value:0}, uPixelScale:{value:1}, uNight:{value:0},
    uLamps:{value:null}, uLightsOn:{value:0}, uRoof:{value:null}, uBounds:{value:new THREE.Vector4(campus.left,campus.far,
      1/(campus.right-campus.left),1/(campus.far-campus.near))},
    uBuses:{value:Array.from({length:3},()=>new THREE.Vector4(9999,9999,1,0))},
    uBusHeight:{value:new THREE.Vector3()}
  };

  // A single top-down pass records the highest exposed surface from the actual
  // meshes, including eaves, shelters, bridges, terraces and roof equipment.
  // Red/green store height in millimetre-scale increments. Blue describes water,
  // porous ground or paving for the impact shader. Foliage cards stay permeable.
  function captureSurfaces(scene,renderer,sky) {
    const W = AG.World, width=campus.right-campus.left, depth=campus.far-campus.near;
    const target = new THREE.WebGLRenderTarget(1024,768,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,
      format:THREE.RGBAFormat,depthBuffer:true,stencilBuffer:false,generateMipmaps:false});
    const cam = new THREE.OrthographicCamera(-width/2,width/2,depth/2,-depth/2,.1,144);
    const cx=(campus.left+campus.right)/2, cz=(campus.near+campus.far)/2;
    cam.position.set(cx,128,cz);cam.up.set(0,0,-1);cam.lookAt(cx,0,cz);cam.layers.set(27);
    const material = type => new THREE.ShaderMaterial({
      side:THREE.DoubleSide, uniforms:{uType:{value:type}},
      vertexShader:`
        varying float vY;
        void main(){
          vec4 p=vec4(position,1.);
          #ifdef USE_INSTANCING
          p=instanceMatrix*p;
          #endif
          p=modelMatrix*p;vY=p.y;gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        varying float vY;uniform float uType;
        void main(){
          float h=clamp((vY+8.)/128.,0.,.99998)*255.;
          gl_FragColor=vec4(floor(h)/255.,fract(h),uType,1.);
        }`
    });
    const hard=material(.55), green=material(.04), water=material(1);
    const excluded = new Set([sky.dome,...AG.Vehicles.cars,...W.trees.map(t=>t.inst),
      ...(W.lowPlantings||[]),...(W.flags||[]),...(W.turbines||[]),W.snowCover?.group,W.reflectionGroup]);
    const swapped=[];
    function include(obj) {
      if(!obj.visible || excluded.has(obj)) return;
      if(obj.isMesh){
        const mat=obj.material;
        const m=Array.isArray(mat)?mat[0]:mat;
        if(m?.visible && !m.isShaderMaterial && !m.alphaTest && !(m.transparent && m.opacity<.08)){
          swapped.push([obj,mat,obj.layers.mask]);
          obj.material=m===W.water?water:m===W.M.grass || m===W.M.lawn?green:hard;
          obj.layers.enable(27);
        }
      }
      for(const child of obj.children)include(child);
    }
    const oldTarget=renderer.getRenderTarget(), oldClear=renderer.getClearColor(new THREE.Color());
    const oldAlpha=renderer.getClearAlpha(),oldShadows=renderer.shadowMap.enabled;
    try {
      include(scene);
      renderer.shadowMap.enabled=false;
      renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();
      renderer.render(scene,cam);
    } finally {
      renderer.setRenderTarget(oldTarget);renderer.setClearColor(oldClear,oldAlpha);
      renderer.shadowMap.enabled=oldShadows;
      for(const [obj,mat,mask] of swapped){obj.material=mat;obj.layers.mask=mask;}
      hard.dispose();green.dispose();water.dispose();
    }
    shared.uRoof.value=target.texture;
    return target;
  }


  // Sample the same roof map as the particles. Only a compact height buffer is
  // retained on the CPU and only the first rainy walk needs a GPU readback.
  let roofHeights=null;
  WE.coverHeightAt=function(x,z){
    const atlas=WE.surfaceMap;
    if(!atlas || x<campus.left || x>=campus.right || z<=campus.near || z>campus.far)return -8;
    if(!roofHeights){
      const pixels=new Uint8Array(atlas.width*atlas.height*4);
      WE.renderer.readRenderTargetPixels(atlas,0,0,atlas.width,atlas.height,pixels);
      roofHeights=new Uint16Array(atlas.width*atlas.height);
      for(let i=0;i<roofHeights.length;i++){
        const j=i*4;
        if(pixels[j+3]) roofHeights[i]=pixels[j]*255+pixels[j+1];
      }
    }
    const u=Math.floor((x-campus.left)*atlas.width/(campus.right-campus.left));
    const v=Math.floor((campus.far-z)*atlas.height/(campus.far-campus.near));
    return roofHeights[v*atlas.width+u]*(128/65025)-8;
  };
  const field = `
    uniform sampler2D uRoof,uLamps;uniform float uLightsOn;
    uniform vec4 uBounds,uBuses[3];
    uniform vec3 uBusHeight;
    uniform vec2 uAnchor,uWind,uTravel;
    uniform float uTime,uAltitude,uNight,uPixelScale,uDensity;
    vec3 lampLight(vec3 p){
      if(uLightsOn<.01 || p.y>11.) return vec3(0.);
      vec2 uv=vec2((p.x+432.)/704.,1.-(p.z+224.)/480.);
      return texture2D(uLamps,uv).rgb*(1.-smoothstep(6.,11.,p.y))*.83;
    }
    vec2 surfaceAt(vec2 p){
      vec2 uv=(p-uBounds.xy)*vec2(uBounds.z,-uBounds.w);
      vec4 texel=texture2D(uRoof,clamp(uv,0.,1.));
      float valid=step(0.,min(uv.x,uv.y))*step(max(uv.x,uv.y),1.)*texel.a;
      float height=mix(0.,dot(texel.rg,vec2(128.,128./255.))-8.,valid);
      for(int i=0;i<3;i++){
        vec4 bus=uBuses[i];vec2 d=p-bus.xy;
        vec2 local=abs(vec2(dot(d,vec2(bus.z,-bus.w)),dot(d,bus.wz)));
        if(local.x<5.32 && local.y<1.24) height=max(height,uBusHeight[i]);
      }
      return vec2(height,texel.b*valid);
    }
    vec2 wrapAt(vec2 base, vec2 span) {
      return mod(base-uAnchor+.5*span,span)+uAnchor-.5*span;
    }`;

  function seeds(count) {
    const points=new Float32Array(count*3),extra=new Float32Array(count*4);
    for(let i=0;i<count;i++){
      const x=random(),y=random(),z=random(),speed=random(),size=random(),phase=random(),far=i%4===0?1:0;
      points.set([x,y,z],i*3);extra.set([speed,size,phase,far],i*4);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(points,3));
    g.setAttribute('aDrop',new THREE.BufferAttribute(extra,4));
    return g;
  }

  const flight = `
    attribute vec4 aDrop;
    varying float vAlpha,vSeed;
    varying vec3 vTint;
    vec2 spanFor(float farLayer) {
      float aerial=smoothstep(18.,160.,uAltitude);
      return mix(vec2(55.+aerial*124.,52.+aerial*116.),vec2(195.+aerial*340.,185.+aerial*226.),farLayer);
    }
    float distanceFade(float dist){
      return exp(-pow(dist*max(.0018,uDensity)*.90,2.));
    }`;

  function buildRain(scene){
    const count=AG.compactGPU?4800:9200,seeding=seeds(count);
    const g=new THREE.InstancedBufferGeometry();
    g.setIndex([0,1,2,0,2,3]);
    g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));
    g.setAttribute('aStart',new THREE.InstancedBufferAttribute(seeding.attributes.position.array,3));
    g.setAttribute('aDrop',new THREE.InstancedBufferAttribute(seeding.attributes.aDrop.array,4));
    g.instanceCount=count;
    const mat=new THREE.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,side:THREE.DoubleSide,
      vertexShader:field+flight+`
        attribute vec3 aStart;uniform float uStrength;
        varying vec2 vStreak;
        void main(){
          float farLayer=aDrop.w,speed=14.+9.*aDrop.x+4.*uStrength;
          float height=mix(38.+min(uAltitude*.25,24.),83.,farLayer);
          float drop=mod(aStart.y*height-uTime*speed,height);
          vec2 span=spanFor(farLayer);
          vec2 xz=wrapAt(aStart.xz*span+uWind*((height-drop)/speed),span);
          float streak=(.12+.24*aDrop.y+.11*uStrength)*(1.+farLayer*.28);
          vec3 travel=vec3(-uWind.x/speed,1.,-uWind.y/speed);
          vec3 p=vec3(xz.x,drop-3.,xz.y)+position.y*travel*streak;
          vec2 surface=surfaceAt(p.xz);
          vec4 mv=viewMatrix*vec4(p,1.);
          vec3 viewFlight=mat3(viewMatrix)*travel;
          vec2 axis=viewFlight.xy+mv.xy*viewFlight.z/max(-mv.z,.50);
          axis/=max(.001,length(axis));
          float halfWidth=clamp(.57+.013*uPixelScale/max(-mv.z,.5),.6,1.45);
          mv.xy+=vec2(-axis.y,axis.x)*position.x*halfWidth*max(-mv.z,.5)/uPixelScale;
          vAlpha=smoothstep(surface.x-.025,surface.x+.11,p.y)*smoothstep(0.,.42,drop)*
            (1.-smoothstep(height-2.,height,drop))*distanceFade(-mv.z);
          vAlpha*=smoothstep(.82,2.6,-mv.z)*(.57+.43*aDrop.z)*(.86+.14*uStrength);
          vTint=mix(vec3(.51,.60,.65),vec3(.12,.17,.23)+lampLight(p),uNight);
          vStreak=position.xy;
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`varying float vAlpha;varying vec3 vTint;varying vec2 vStreak;
        void main(){
          float crossfade=1.-smoothstep(.04,1.,abs(vStreak.x));
          float taper=smoothstep(0.,.13,vStreak.y)*(1.-smoothstep(.38,1.,vStreak.y));
          gl_FragColor=vec4(vTint,vAlpha*crossfade*taper*.65);
        }`});
    const mesh=new THREE.Mesh(g,mat);
    mesh.frustumCulled=false;mesh.renderOrder=8;mesh.visible=false;scene.add(mesh);
    return {mesh,mat,count};
  }
  function buildDrift(scene,leaf){
    const count=leaf?(AG.compactGPU?380:760):(AG.compactGPU?2700:5400), g=seeds(count);
    const mat=new THREE.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,
      defines:leaf?{LEAF:1}:{},vertexShader:field+flight+`
        uniform float uSpring;
        void main(){
          vec2 span=spanFor(aDrop.w);float height=mix(32.+min(uAltitude*.23,25.),77.,aDrop.w);
          float speed=.82+aDrop.x*1.35,swirl=.25+.55*aDrop.y;
          #ifdef LEAF
            span*=1.16;height=mix(11.,17.,aDrop.w);speed=.52+aDrop.x*.59;swirl=.73;
          #endif
          float drop=mod(position.y*height-uTime*speed,height);
          float phase=uTime*(.58+.33*aDrop.x)+aDrop.z*41.;
          vec2 xz=wrapAt(position.xz*span+uTravel*(.57+aDrop.x*.28)+
            swirl*vec2(sin(phase)+.32*cos(2.7*phase),cos(phase*1.13)),span);
          vec3 p=vec3(xz.x,drop-2.,xz.y);
          vec4 mv=viewMatrix*vec4(p,1.);
          float size=.030+.062*aDrop.y;
          #ifdef LEAF
            size=.070+.068*aDrop.y;
          #endif
          gl_PointSize=clamp(size*uPixelScale/max(-mv.z,.5),.9,14.);
          float footprint=min(1.,size*uPixelScale/max(-mv.z,.5));
          float roofHeight=surfaceAt(p.xz).x;
          vAlpha=smoothstep(roofHeight,roofHeight+.26,p.y)*
            (1.-smoothstep(height-2.,height,drop))*smoothstep(.39,1.35,-mv.z)*distanceFade(-mv.z);
          vAlpha*=mix(.42,.95,footprint)*(.66+.30*abs(sin(phase*.8)));
          vTint=mix(vec3(.85,.90,.91),vec3(.25,.31,.41)+lampLight(p),uNight);
          #ifdef LEAF
            vTint=mix(vec3(.50,.20,.044),vec3(.91,.55,.65),uSpring)*(.73+.43*aDrop.y)*(1.-uNight*.66);
          #endif
          vSeed=phase;gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying float vAlpha,vSeed;varying vec3 vTint;
        void main(){
          vec2 uv=2.*gl_PointCoord-1.;
          #ifdef LEAF
            float a=vSeed*.61;uv=mat2(cos(a),sin(a),-sin(a),cos(a))*uv;
            uv.x*=1.55+.78*abs(sin(vSeed));
          #else
            uv.y*=1.03+.22*sin(vSeed);
          #endif
          float d=dot(uv,uv);
          float alpha=(1.-smoothstep(.13,1.,d))*vAlpha;
          gl_FragColor=vec4(vTint,alpha);
        }`});
    const mesh=new THREE.Points(g,mat);
    mesh.frustumCulled=false;mesh.renderOrder=9;mesh.visible=false;scene.add(mesh);
    return {mesh,mat,count};
  }

  function buildSplashes(scene){
    const count=AG.compactGPU?240:480;
    const g=new THREE.InstancedBufferGeometry(), verts=[],uv=[],kind=[],idx=[];
    for(let part=-1;part<3;part++){
      const n=verts.length/3;
      verts.push(-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0);uv.push(0,0,1,0,1,1,0,1);
      kind.push(part,part,part,part);idx.push(n,n+1,n+2,n,n+2,n+3);
    }
    g.setIndex(idx);g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setAttribute('aPart',new THREE.Float32BufferAttribute(kind,1));
    const seed=new Float32Array(count*4);
    for(let i=0;i<seed.length;i++)seed[i]=random();
    g.setAttribute('aImpact',new THREE.InstancedBufferAttribute(seed,4));g.instanceCount=count;
    const mat=new THREE.ShaderMaterial({uniforms:shared,depthWrite:false,transparent:true,side:THREE.DoubleSide,
      vertexShader:field+`
        attribute vec4 aImpact;attribute float aPart;
        uniform float uStrength;varying vec2 vUV;varying float vAge,vType,vA,vPart;
        void main(){
          float t=uTime*(.95+.64*aImpact.w)+aImpact.z;
          float age=fract(t),cycle=mod(floor(t),137.);
          float width=mix(29.,57.,smoothstep(5.,42.,uAltitude));
          vec2 span=vec2(width,width*.92);
          vec2 xz=wrapAt((aImpact.xy+cycle*vec2(.618,.414))*span,span);
          vec2 surface=surfaceAt(xz);
          vec3 p=vec3(xz.x,surface.x+.025,xz.y);vUV=uv;vType=surface.y;vPart=aPart;
          float diameter=(.095+age*(.25+.14*aImpact.z))*(1.+.64*step(.85,surface.y));
          vec4 mv;
          if(aPart<0.){
            p.xz+=position.xy*diameter;mv=viewMatrix*vec4(p,1.);
          }else{
            float phase=aPart*2.40+aImpact.w*20.+cycle*.26;
            float radius=(.05+.09*aImpact.z)*age;
            p.xz+=vec2(cos(phase),sin(phase))*radius;
            p.y+=max(0.,age*(1.-age*2.))*(.58+.27*aImpact.y);
            mv=viewMatrix*vec4(p,1.);mv.xy+=position.xy*vec2(.027,.053)*(1.-age*.6);
          }
          vA=(1.-smoothstep(15.,56.,-mv.z))*(1.-smoothstep(55.,102.,uAltitude));
          vAge=age;gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying vec2 vUV;varying float vAge,vType,vA,vPart;uniform float uNight;
        void main(){
          float r=length(vUV-.5)*2.;
          float rim=(1.-smoothstep(.048,.145+min(.18,fwidth(r)*.5),abs(r-.75)))*.43;
          rim+=.19*(1.-smoothstep(.03,.14,abs(r-.41)))*smoothstep(.14,.37,vAge);
          float alpha=vPart<0.?rim*(1.-vAge)*smoothstep(.13,.54,vType):
            (1.-smoothstep(.15,1.,r))*(1.-smoothstep(.13,.46,vAge));
          gl_FragColor=vec4(mix(vec3(.66,.72,.75),vec3(.18,.23,.28),uNight),alpha*vA*.61);
        }`});
    const mesh=new THREE.Mesh(g,mat);mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=7;scene.add(mesh);
    return {inst:mesh,mat,count};
  }

  function buildMist(scene,sky){
    const W=AG.World, centers=[];
    // Cool air collects over the canal, reflecting basin and low sports fields.
    for(let z=-198;z<183;z+=26){
      centers.push([W.canal.x(z)+(random()-.5)*10,z,39+random()*16,4.+random()*3.2]);
    }
    for(const [x,z] of [[-32,-9],[0,-8],[38,-11],[-237,86],[-219,-22],[-219,-130],[-344,138],[115,102]]){
      centers.push([x,z,48+random()*26,4.4+random()*3.4]);
    }
    const g=new THREE.InstancedBufferGeometry(),quad=new THREE.PlaneGeometry(1,1);
    g.index=quad.index;g.setAttribute('position',quad.attributes.position);g.setAttribute('uv',quad.attributes.uv);
    g.setAttribute('aBank',new THREE.InstancedBufferAttribute(new Float32Array(centers.flat()),4));
    g.instanceCount=centers.length;
    const uniforms={uMap:sky.uniforms.uCloudNoise,uTime:shared.uTime,uColor:{value:new THREE.Color()},uAmount:{value:0}};
    const mat=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,transparent:true,depthWrite:false,
      vertexShader:`attribute vec4 aBank;uniform float uTime;varying vec2 vUV;varying float vFade,vSeed;
        void main(){
          float seed=aBank.x*.241+aBank.y*.061;vec2 mid=aBank.xy+vec2(1.32,.60)*sin(seed+uTime*.052);
          vec2 right=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0])+vec2(.00001));
          vec2 xz=mid+right*position.x*aBank.z;
          vec3 world=vec3(xz.x,uv.y*aBank.w-.38,xz.y);
          vec4 mv=viewMatrix*vec4(world,1.);
          vUV=uv;vSeed=seed;vFade=smoothstep(8.,29.,-mv.z)*(1.-smoothstep(32.,76.,cameraPosition.y));
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`uniform sampler2D uMap;uniform float uTime,uAmount;uniform vec3 uColor;
        varying vec2 vUV;varying float vFade,vSeed;
        void main(){
          vec2 uv=vUV;float detail=texture2D(uMap,vec2(uv.x*.69+vSeed-uTime*.0019,uv.y*.31+vSeed*.14)).r;
          float crest=.33+detail*.47;
          float density=smoothstep(0.,.26,uv.y)*(1.-smoothstep(.20,crest,uv.y));
          density*=smoothstep(0.,.28,uv.x)*smoothstep(0.,.28,1.-uv.x)*smoothstep(.21,.61,detail);
          gl_FragColor=vec4(uColor,density*vFade*uAmount);
        }`});
    const mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=6;scene.add(mesh);
    return {mesh,uniforms};
  }

  WE.build=function(scene,renderer,sky){
    WE.sky=sky;WE.renderer=renderer;
    WE.surfaceMap=captureSurfaces(scene,renderer,sky);
    shared.uStrength={value:0};shared.uSpring={value:0};
    shared.uLamps.value=AG.World.streetIrradiance||null;
    WE.mist=buildMist(scene,sky);
    WE.rain=buildRain(scene);WE.snow=buildDrift(scene,false);WE.leaf=buildDrift(scene,true);WE.splash=buildSplashes(scene);
  };

  function show(field,on,fraction){
    field.mesh.visible=on;
    if(!on)return;
    const geo=field.mesh.geometry,count=Math.ceil(field.count*fraction);
    if(geo.isInstancedBufferGeometry)geo.instanceCount=count;else geo.setDrawRange(0,count);
  }

  WE.update=function(dt,t){
    const st=AG.state,w=st.weather,amount=U.sat(st.rain);
    const storm=w==='storm',rain=w==='rain'||storm,snow=w==='snow';
    const outside=!AG.Interiors?.active && !AG.RoomView?.active;
    const fraction=Math.pow(amount,.72), precip=outside && amount>.001;
    const leaf=outside && !snow && (st.season==='autumn'||st.season==='spring');
    show(WE.rain,precip&&rain,fraction);show(WE.snow,precip&&snow,fraction);show(WE.leaf,leaf,1);
    WE.splash.inst.visible=precip&&rain;
    if(WE.splash.inst.visible)WE.splash.inst.geometry.instanceCount=Math.ceil(WE.splash.count*fraction);
    const windBase=storm?5.9:rain?2.35:snow?1.38:w==='overcast'?1.75:w==='fog'?.42:1.04;
    const gust=windBase*(.86+.16*Math.sin(t*.24)+.10*Math.sin(t*.57+.8));
    WE.wind.set(gust,gust*(.36+.21*Math.sin(t*.19+1.2)));
    windTravel.addScaledVector(WE.wind,dt);
    shared.uTime.value=t;
    const mist=w==='fog'?.46:w==='storm'?.19:w==='rain'?.13:snow?.16:0;
    WE.mist.mesh.visible=outside && mist>0 && AG.camera.position.y<76;
    if(WE.mist.mesh.visible){
      WE.mist.uniforms.uColor.value.copy(WE.sky.scene.fog.color);
      WE.mist.uniforms.uAmount.value=mist;
    }
    if(WE.rain.mesh.visible || WE.snow.mesh.visible || leaf){
      const cam=AG.camera,p=cam.position;
      cam.getWorldDirection(forward);
      const reach=Math.min(280,Math.max(7,p.y/Math.max(.28,-forward.y)));
      anchor.set(p.x+forward.x*reach,p.z+forward.z*reach);
      shared.uLightsOn.value=st.neon && WE.sky.night>.2 && shared.uLamps.value?1:0;
      shared.uAltitude.value=p.y;shared.uNight.value=WE.sky.night;
      shared.uDensity.value=WE.sky.scene.fog.density;shared.uStrength.value=storm?1:amount*.48;
      shared.uSpring.value=st.season==='spring'?1:0;
      shared.uPixelScale.value=WE.renderer.domElement.height*.5/Math.tan(THREE.MathUtils.degToRad(cam.fov*.5));
      const buses=AG.Transit?.buses||[];
      for(let i=0;i<3;i++){
        const b=buses[i],data=shared.uBuses.value[i];
        if(b?.visible){data.set(b.position.x,b.position.z,Math.cos(b.rotation.y),Math.sin(b.rotation.y));
          shared.uBusHeight.value.setComponent(i,b.position.y+3.075);}
        else data.set(9999,9999,1,0);
      }
    }
    if(storm){
      WE.stormTimer-=dt;
      if(WE.stormTimer<=0){
        WE.stormTimer=4.8+Math.random()*6.1;
        if(!WE.reducedMotion.matches){WE.flash=.70;WE.sky.flash(.65);}
        if(AG.Audio?.thunder)AG.Audio.thunder(.6+Math.random()*.5);
      }
      WE.flash=U.damp(WE.flash,0,5.5,dt);
    }else{WE.flash=0;WE.stormTimer=Math.max(2.2,WE.stormTimer);}
  };
  WE.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  AG.Weather=WE;
})(window.AG);

