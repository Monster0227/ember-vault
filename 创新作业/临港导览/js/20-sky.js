/* ============================================================
   20 · sky — 天空球 / 日月 / 大气 / 时间轴光照 / 环境反射
   ============================================================ */
(function (AG) {
  'use strict';
  const U = AG.U;

  // Three periodic noise bands share one offline texture. Soft mips keep the
  // cloud deck stable near the horizon on phones and at steep viewing angles.
  function cloudNoise(){
    const n=256, grid=256, table=new Float32Array(grid*grid), rnd=U.rng(883413);
    for(let i=0;i<table.length;i++)table[i]=rnd();
    function noise(x,y,period){
      const ix=Math.floor(x),iy=Math.floor(y),mask=period-1;
      let fx=x-ix,fy=y-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
      const a=(iy&mask)*grid,b=((iy+1)&mask)*grid,l=ix&mask,r=(ix+1)&mask;
      return U.lerp(U.lerp(table[a+l],table[a+r],fx),U.lerp(table[b+l],table[b+r],fx),fy);
    }
    const pixels=new Uint8Array(n*n*4);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      let u=x/n,v=y/n;
      const warpX=noise(u*4+9,v*4+5,4)-.5,warpY=noise(u*4+2.1,v*4+1.3,4)-.5;
      u+=warpX*.125;v+=warpY*.125;
      const large=noise(u*4+.8,v*4+3,4),mid=noise(u*8+1,v*8+.7,8);
      const fine=noise(u*16+2.1,v*16,16),curl=noise(u*32,v*32+11,32);
      const grain=noise(u*64+13,v*64+2,64),i=(y*n+x)*4;
      pixels[i]=Math.round((large*.39+mid*.31+fine*.18+curl*.085+grain*.035)*255);
      pixels[i+1]=Math.round((fine*.48+curl*.31+grain*.21)*255);
      pixels[i+2]=Math.round((large*.72+mid*.28)*255);pixels[i+3]=255;
    }
    const texture=new THREE.DataTexture(pixels,n,n,THREE.RGBAFormat);
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;texture.needsUpdate=true;
    return texture;
  }

  const SKY_FRAG = `
    varying vec3 vDir;
    uniform vec3 uTop,uHorizon,uBottom,uSunDir,uSunColor,uMoonDir,uCloudColor;
    uniform float uNight,uStars,uCloud,uTime,uStorm,uFlash,uCeiling,uMist;
    uniform sampler2D uCloudNoise;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){
      vec3 d=normalize(vDir);
      float h=clamp(d.y,-1.,1.),upper=max(0.,h);
      vec3 col=mix(uHorizon,uTop,pow(upper,.59));
      col=mix(col,uBottom,smoothstep(.0,.075,-h));
      float sun=max(dot(d,uSunDir),0.),moon=max(dot(d,uMoonDir),0.);
      float cloud=0.;
      if(h>-.01){
        vec2 wind=vec2(.00066,.00022)*uTime;
        vec2 p=d.xz/(upper+.13)*.295+wind+vec2(.53,.15);
        vec3 layer=texture2D(uCloudNoise,p).rgb;
        vec2 streak=d.xz/(upper+.23)*.16;
        vec2 highUV=vec2(streak.x*.69+streak.y*.43,streak.y*2.8)+.44*wind;
        float high=texture2D(uCloudNoise,highUV+vec2(.31,-.19)).r;
        float veil=smoothstep(.43,.70,high)*(.14+.22*uCeiling)*(1.-uMist*.60)*smoothstep(.008,.22,upper);
        col=mix(col,uCloudColor*1.05,veil);
        float detail=texture2D(uCloudNoise,p*2.17+vec2(.69,.37)-.23*wind).g;
        float mass=layer.r*.68+layer.b*.17+layer.g*.09+detail*.06;
        float edge=mix(.65,.295,uCloud);
        float body=smoothstep(edge-.025,edge+.139,mass);
        vec2 sunlight=normalize(uSunDir.xz+vec2(.0001));
        vec3 lit=texture2D(uCloudNoise,p+sunlight*.023).rgb;
        float slope=clamp((mass-(lit.r*.71+lit.b*.19+lit.g*.10))*4.6,-.51,.54);
        float rim=max(slope,0.)*(1.-.52*body)*(.64+.46*sun);
        float below=mix(.73,1.08,smoothstep(.46,.67,mass))+.44*slope+.19*(detail-.5);
        float depth=clamp(.60+.32*layer.b,0.,1.);
        float ceilingCloud=uCeiling*(.65+.32*depth);
        cloud=mix(body,1.,ceilingCloud)*smoothstep(-.01,.105,upper)*(1.-.78*uMist);
        float occlusion=clamp((.55-mass)*1.8+.22,-.22,.40);
        vec3 shade=uCloudColor*mix(below,clamp(.87+.56*slope-occlusion,.53,1.21),uCeiling);
        shade+=uSunColor*rim*.43*(1.-uCeiling)*(1.-uMist);
        col=mix(col,shade,cloud);
        float horizonMist=(.08+.32*uCeiling+.41*uMist)*exp(-upper*(4.8-2.*uMist));
        col=mix(col,uHorizon,horizonMist);
      }
      if(uStars>.001 && h>.07){
        vec2 cells=vec2(atan(d.x,d.z)*23.87324,asin(clamp(h,0.,1.))*24.);
        vec2 cell=floor(cells),offset=vec2(hash(cell+4.1),hash(cell-5.7))*.6+.2;
        float point=1.-smoothstep(.03,.15,length(fract(cells)-offset));
        col+=vec3(.28,.34,.43)*step(.994,hash(cell))*point*uStars*(1.-cloud)*smoothstep(.13,.55,h);
      }
      float moonLight=uNight*(1.-cloud*.99)*(1.-.96*uCeiling)*(1.-.92*uMist);
      col+=vec3(.97,.93,.82)*(2.2*smoothstep(.999951,.999981,moon)+.24*pow(moon,2600.))*moonLight;
      col+=vec3(.34,.43,.59)*pow(moon,130.)*.075*moonLight;
      col+=vec3(.0065,.0041,.0026)*exp(-9.*upper)*uNight;
      float direct=(1.-cloud*.993)*(1.-.98*uCeiling)*(1.-.97*uMist);
      col+=uSunColor*(pow(sun,2100.)*6.4+pow(sun,90.)*.42)*direct;
      col+=uSunColor*(pow(sun,17.)*.28+pow(sun,4.)*.055)*(1.-.85*uCeiling)*(1.-.78*uMist);
      col+=uFlash*vec3(.38,.46,.65)*(.5+.5*uStorm);
      gl_FragColor=vec4(min(col,vec3(24.)),1.);
    }
  `;
  
  // Colour targets approach the local night palette after sunset, so a daytime
  // shower can never turn the sky blue-white at midnight.
  const atmosphere = {
    clear:    {cover:.23,ceiling:.00,mist:.00,tint:0,   top:0x4380b0,hor:0xc2ced3,night:0x152033,cloud:0xf1efe5,low:0x647186,sun:.74,moon:1,  hemi:1,   fog:.80},
    overcast: {cover:.82,ceiling:.62,mist:.04,tint:.91, top:0x8496a6,hor:0xc5caca,night:0x253243,cloud:0xcbd0ce,low:0x4b5868,sun:.23,moon:.45,hemi:1.16,fog:1.12},
    fog:      {cover:.61,ceiling:.57,mist:.91,tint:.96, top:0xbac7c8,hor:0xc3cdca,night:0x343d45,cloud:0xcdd3ce,low:0x606972,sun:.18,moon:.34,hemi:1.22,fog:3.62},
    rain:     {cover:.88,ceiling:.69,mist:.15,tint:.90, top:0x526674,hor:0x98a8ac,night:0x1e2936,cloud:0xa8b5bd,low:0x414f5f,sun:.20,moon:.42,hemi:1.03,fog:1.68},
    storm:    {cover:.98,ceiling:.81,mist:.25,tint:.96, top:0x344555,hor:0x78888f,night:0x17212e,cloud:0x838e9a,low:0x394758,sun:.11,moon:.35,hemi:.89, fog:2.30},
    snow:     {cover:.79,ceiling:.69,mist:.33,tint:.92, top:0x93a5b5,hor:0xcbd3d5,night:0x303b4a,cloud:0xd6dce0,low:0x667385,sun:.24,moon:.52,hemi:1.27,fog:1.97}
  };
  for(const profile of Object.values(atmosphere))
    for(const key of ['top','hor','night','cloud','low'])profile[key]=new THREE.Color(profile[key]);
  /* 时间轴调色板 */
  const PAL = [
    { h: 0.0, top: 0x05070f, hor: 0x0a1220, fog: 0x0a1119, sun: 0x8ea8ff, sunI: 0.42, hemi: 0x2b3a55, hemiG: 0x0a0c10, hemiI: 0.40, amb: 0.16, stars: 1.0, cloud: 0.0 },
    { h: 4.6, top: 0x070b16, hor: 0x0f1828, fog: 0x0c131d, sun: 0x8ea8ff, sunI: 0.38, hemi: 0x2b3a55, hemiG: 0x0a0c10, hemiI: 0.38, amb: 0.15, stars: 0.9, cloud: 0.0 },
    { h: 6.2, top: 0x18243c, hor: 0x4b4a62, fog: 0x2a2f40, sun: 0xffb27a, sunI: 0.55, hemi: 0x4b5a78, hemiG: 0x14161c, hemiI: 0.52, amb: 0.16, stars: 0.25, cloud: 0.15 },
    { h: 7.4, top: 0x2c4a72, hor: 0xc08a76, fog: 0x6a6a78, sun: 0xffc08a, sunI: 1.55, hemi: 0x7d93b4, hemiG: 0x24262c, hemiI: 0.75, amb: 0.22, stars: 0, cloud: 0.1 },
    { h: 9.5, top: 0x2f6aa8, hor: 0x8fb4cc, fog: 0x93a4b4, sun: 0xfff0d6, sunI: 2.55, hemi: 0x9fb6d2, hemiG: 0x2e3138, hemiI: 0.95, amb: 0.28, stars: 0, cloud: 0.08 },
    { h: 12.5, top: 0x2a6cb4, hor: 0x9dc0d8, fog: 0xa8b8c6, sun: 0xffffff, sunI: 3.05, hemi: 0xa8c0da, hemiG: 0x33363c, hemiI: 1.05, amb: 0.32, stars: 0, cloud: 0.1 },
    { h: 16.0, top: 0x3470a8, hor: 0xa9c0cc, fog: 0x9c9a96, sun: 0xffe3b8, sunI: 2.45, hemi: 0x9fb0c4, hemiG: 0x2f3034, hemiI: 0.9, amb: 0.26, stars: 0, cloud: 0.05 },
    { h: 17.8, top: 0x38507e, hor: 0xd8875c, fog: 0x8a6f66, sun: 0xffa45c, sunI: 1.85, hemi: 0x8b7f90, hemiG: 0x2a2628, hemiI: 0.72, amb: 0.22, stars: 0, cloud: 0.18 },
    { h: 19.0, top: 0x1d2544, hor: 0x7a4a52, fog: 0x3a3140, sun: 0xff7a52, sunI: 0.75, hemi: 0x4a4356, hemiG: 0x14141a, hemiI: 0.48, amb: 0.15, stars: 0.15, cloud: 0.2 },
    { h: 20.2, top: 0x0b1224, hor: 0x22283c, fog: 0x141a26, sun: 0x9db4ff, sunI: 0.45, hemi: 0x2f3d58, hemiG: 0x0b0d12, hemiI: 0.40, amb: 0.15, stars: 0.8, cloud: 0.05 },
    { h: 22.5, top: 0x050810, hor: 0x0d1624, fog: 0x0b1119, sun: 0x8ea8ff, sunI: 0.42, hemi: 0x2b3a55, hemiG: 0x0a0c10, hemiI: 0.40, amb: 0.16, stars: 1.0, cloud: 0.0 },
    { h: 24.0, top: 0x05070f, hor: 0x0a1220, fog: 0x0a1119, sun: 0x8ea8ff, sunI: 0.42, hemi: 0x2b3a55, hemiG: 0x0a0c10, hemiI: 0.40, amb: 0.16, stars: 1.0, cloud: 0.0 }
  ].map((k) => ({
    h: k.h,
    top: new THREE.Color(k.top), hor: new THREE.Color(k.hor), fog: new THREE.Color(k.fog),
    sun: new THREE.Color(k.sun), hemi: new THREE.Color(k.hemi), hemiG: new THREE.Color(k.hemiG),
    sunI: k.sunI, hemiI: k.hemiI, amb: k.amb, stars: k.stars, cloud: k.cloud
  }));

  class Sky {
    constructor(scene) {
      this.scene = scene;

      this.uniforms = {
        uTop: { value: new THREE.Color(0x05101f) },
        uHorizon: { value: new THREE.Color(0x12202e) },
        uBottom: { value: new THREE.Color(0x05070b) },
        uSunDir: { value: new THREE.Vector3(0, -1, -1) },
        uSunColor: { value: new THREE.Color(0xffd9a0) },
        uMoonDir: { value: new THREE.Vector3(0.3, 0.5, -1).normalize() },
        uNight: { value: 1 },
        uStars: { value: 0.8 },
        uCloud: { value: 0.1 },
        uCloudColor: { value: new THREE.Color(0x1a2436) },
        uTime: { value: 0 },
        uCloudNoise: { value: cloudNoise() }, uCeiling: { value: 0 }, uMist: { value: 0 },
        uStorm: { value: 0 },
        uFlash: { value: 0 }
      };

      this.dome = new THREE.Mesh(
        new THREE.SphereGeometry(420, 32, 24),
        new THREE.ShaderMaterial({
          vertexShader: `
            varying vec3 vDir;
            void main(){
              vDir = position;
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              gl_Position = projectionMatrix * mv;
              gl_Position.z = gl_Position.w;
            }`,
          fragmentShader: SKY_FRAG,
          uniforms: this.uniforms,
          side: THREE.BackSide,
          depthWrite: false,
          fog: false
        })
      );
      this.dome.frustumCulled = false;
      this.dome.renderOrder = -10;
      scene.add(this.dome);

      /* 灯光 */
      this.hemi = new THREE.HemisphereLight(0x2b3a55, 0x0a0c10, 0.4);
      scene.add(this.hemi);

      this.amb = new THREE.AmbientLight(0x8ea8ff, 0.16);
      scene.add(this.amb);

      this.sun = new THREE.DirectionalLight(0x9fb8ff, 0.5);
      this.sun.castShadow = true;
      const mapSize = AG.compactGPU ? 1024 : 2048;
      this.sun.shadow.mapSize.set(mapSize, mapSize);
      const sc = this.sun.shadow.camera;
      sc.left = -360; sc.right = 360; sc.top = 295; sc.bottom = -295;
      sc.near = 5; sc.far = 1200;
      this.sun.shadow.bias = -0.0008;
      this.sun.shadow.normalBias = 0.08;
      this.sun.target.position.set(0, 2, -18);
      scene.add(this.sun);
      scene.add(this.sun.target);

      /* 夜间补光：从相机一侧打亮立面，避免建筑变成黑块 */
      this.fill = new THREE.DirectionalLight(0x93aacb, 0);
      this.fill.castShadow = false;
      scene.add(this.fill);
      scene.add(this.fill.target);

      this.scene.fog = new THREE.FogExp2(0xa8b8c6, 0.00045);

      this.sunDir = new THREE.Vector3(0, 1, 0.3);
      this.lightDir = new THREE.Vector3();
      this.shadowCenter = new THREE.Vector3();
      this.shadowRight = new THREE.Vector3();
      this.shadowUp = new THREE.Vector3();
      this.viewDirection = new THREE.Vector3();
      this.night = 1;
      this.flashAmount = 0;
      this.horizon = new THREE.Color(0x0a1220);
      this.envTint = new THREE.Color(0x2b3a55);
      this.weatherTone = new THREE.Color();
      this.paletteTone = new THREE.Color();
      this.envCube = null;
    }

    palette(h) {
      h = ((h % 24) + 24) % 24;
      let a = PAL[0], b = PAL[PAL.length - 1];
      for (let i = 0; i < PAL.length - 1; i++) {
        if (h >= PAL[i].h && h <= PAL[i + 1].h) { a = PAL[i]; b = PAL[i + 1]; break; }
      }
      const t = b.h === a.h ? 0 : (h - a.h) / (b.h - a.h);
      return { a: a, b: b, t: U.sat(t) };
    }

    // Keep the shadow texels on a fixed grid as the visitor pans or walks.
    frameView(camera, ui) {
      this.dome.position.copy(camera.position);
      const rig = ui.rig;
      const center = this.shadowCenter.copy(rig.target);
      let radius = U.clamp(rig.r * 0.72 + 25, 68, 405);
      const indoors = AG.Interiors.active;
      if (indoors) {
        if (AG.RoomView.active) center.copy(camera.position);
        radius = AG.RoomView.active ? 14 : U.clamp(rig.r * 0.48, 12, 110);
      } else if (ui.mode === 'walk' || ui.mode === 'tour') {
        camera.getWorldDirection(this.viewDirection);
        center.copy(camera.position).addScaledVector(this.viewDirection, ui.mode === 'walk' ? 35 : 60);
        radius = ui.mode === 'walk' ? 76 : 155;
      } else if (rig.atHome && radius >= 395) {
        center.set(-72, 0, 0);
      }
      if (!indoors) center.y = 4;
      this.sun.shadow.normalBias = indoors ? 0.016 : 0.055;
      this.sun.shadow.bias = indoors ? -0.000025 : -0.00028;
      const range = indoors ? 164 : 1200;
      if (this.sun.shadow.camera.far !== range) {
        this.sun.shadow.camera.far = range;
        this.sun.shadow.camera.updateProjectionMatrix();
      }
      const width = Math.ceil(radius / 4) * 4;
      const sc = this.sun.shadow.camera;
      if (sc.right !== width) {
        sc.left = sc.bottom = -width;
        sc.right = sc.top = width;
        sc.updateProjectionMatrix();
      }
      const texel = 2 * width / this.sun.shadow.mapSize.x;
      this.shadowRight.crossVectors(camera.up, this.lightDir).normalize();
      this.shadowUp.crossVectors(this.lightDir, this.shadowRight).normalize();
      for (const axis of [this.shadowRight, this.shadowUp]) {
        const offset = center.dot(axis);
        center.addScaledVector(axis, Math.round(offset / texel) * texel - offset);
      }
      this.sun.target.position.copy(center);
      this.sun.position.copy(center).addScaledVector(this.lightDir, indoors ? 82 : 595);
      this.sun.target.updateMatrixWorld();
    }

    flash(amount) {
      this.flashAmount = Math.max(this.flashAmount, amount || 1);
    }

    // A continuous panorama gives rough stone and smooth glass the same horizon.
    // MeshStandardMaterial prefilters this map for each material's roughness.
    buildEnv() {
      const key = Math.floor(AG.state.time) + '/' + AG.state.weather;
      if (this.envKey === key) return;
      const width = 256, height = 128;
      const pixels = new Uint8Array(width * height * 4);
      const top = this.uniforms.uTop.value, horizon = this.horizon;
      const sun = this.uniforms.uSunColor.value;
      const day = 1 - this.night;
      const ground = new THREE.Color().setRGB(0.12*day+0.007, 0.13*day+0.009, 0.115*day+0.013);
      const color = new THREE.Color();
      const azimuth = Array.from({length:width}, (_, x) => {
        const a = ((x + 0.5) / width - 0.5) * Math.PI * 2;
        return [Math.cos(a), Math.sin(a)];
      });
      for (let y = 0; y < height; y++) {
        const latitude = ((y + 0.5) / height - 0.5) * Math.PI;
        const up = Math.sin(latitude), side = Math.cos(latitude);
        for (let x = 0; x < width; x++) {
          const [c,s] = azimuth[x];
          const alignment = Math.max(0, this.sunDir.x*c*side + this.sunDir.z*s*side + this.sunDir.y*up);
          const haze = Math.pow(alignment, 18) * (AG.state.weather === 'clear' ? 0.22 : 0.055) * day;
          if (up >= 0) {
            color.copy(horizon).lerp(top, Math.pow(up, 0.62));
            color.setRGB(color.r + sun.r*haze, color.g + sun.g*haze, color.b + sun.b*haze);
          } else {
            color.copy(horizon).lerp(ground, Math.min(1, -up * 6));
          }
          color.multiplyScalar(0.76).convertLinearToSRGB();
          const i = (y * width + x) * 4;
          pixels[i] = Math.round(Math.min(1,color.r)*255);
          pixels[i+1] = Math.round(Math.min(1,color.g)*255);
          pixels[i+2] = Math.round(Math.min(1,color.b)*255);
          pixels[i+3] = 255;
        }
      }
      const panorama = new THREE.DataTexture(pixels, width, height);
      panorama.mapping = THREE.EquirectangularReflectionMapping;
      panorama.colorSpace = THREE.SRGBColorSpace;
      panorama.magFilter = panorama.minFilter = THREE.LinearFilter;
      panorama.needsUpdate = true;
      this.scene.environment = panorama;
      if (this.envCube) this.envCube.dispose();
      this.envCube = panorama;
      this.envKey = key;
    }


    update(dt,t,weather) {
      const h=AG.state.time,{a,b,t:blend}=this.palette(h);
      const number=key=>U.lerp(a[key],b[key],blend);
      const colour=(target,key)=>target.lerpColors(a[key],b[key],blend);
      const day=U.smoothstep(6,8,h)*(1-U.smoothstep(17.6,19.6,h));
      const twilight=U.smoothstep(5.3,7.7,h)*(1-U.smoothstep(17.9,20,h));
      this.night=1-day;
      const night=this.night, cfg=atmosphere[weather]||atmosphere.clear;
      const u=this.uniforms, tint=this.weatherTone, fog=this.scene.fog.color;

      colour(u.uTop.value,'top').lerp(tint.lerpColors(cfg.night,cfg.top,twilight),cfg.tint);
      colour(this.horizon,'hor').lerp(tint.lerpColors(cfg.night,cfg.hor,twilight),cfg.tint*.91);
      colour(fog,'fog').lerp(tint.lerpColors(cfg.night,cfg.hor,twilight),cfg.tint);
      this.horizon.lerp(fog,cfg.mist*.67);
      u.uHorizon.value.copy(this.horizon);
      u.uBottom.value.copy(fog);
      u.uTime.value=t;u.uNight.value=night;u.uStorm.value=weather==='storm'?1:0;
      const cover=cfg.cover+(weather==='clear'?number('cloud')+day*.08:0);
      const start=this.weatherReady?dt:5;
      u.uCloud.value=U.damp(u.uCloud.value,cover,3.2,start);
      u.uCeiling.value=U.damp(u.uCeiling.value,cfg.ceiling,3.2,start);
      u.uMist.value=U.damp(u.uMist.value,cfg.mist,2.7,start);
      this.weatherReady=true;
      u.uStars.value=number('stars')*(1-cfg.ceiling)*(1-cfg.mist);
      u.uCloudColor.value.lerpColors(cfg.low,cfg.cloud,twilight).multiplyScalar(.32+.66*twilight);
      const warm=U.smoothstep(5.6,6.4,h)*(1-U.smoothstep(7,9,h))+
        U.smoothstep(15.2,17.8,h)*(1-U.smoothstep(18.6,19.6,h));
      u.uCloudColor.value.lerp(colour(this.paletteTone,'sun'),warm*(1.-cfg.ceiling)*.28);
      const phase=U.clamp((h-5.6)/13.2,0,1),angle=Math.sin(phase*Math.PI)*1.15;
      const azimuth=U.lerp(.45,2.62,phase);
      this.sunDir.set(Math.cos(azimuth)*Math.cos(angle),Math.sin(angle),Math.sin(azimuth)*Math.cos(angle)).normalize();
      const moonDir=u.uMoonDir.value.set(-.34,.42,-.84).normalize();
      u.uSunDir.value.copy(this.sunDir);
      colour(u.uSunColor.value,'sun').multiplyScalar(U.smoothstep(5.1,6.6,h)*(1-U.smoothstep(18.4,19.8,h)));
      // Ease the shadow direction through dawn and dusk. Both the lunar and
      // solar directions stay above the horizon, including during interpolation.
      const sunShare=U.smoothstep(.008,.52,day);
      this.lightDir.copy(this.sunDir);this.lightDir.y=Math.max(this.lightDir.y,.14);this.lightDir.normalize();
      if(sunShare===0)this.lightDir.copy(moonDir);
      else if(sunShare<1){
        const separation=this.lightDir.angleTo(moonDir),arc=Math.max(.0001,Math.sin(separation));
        this.lightDir.multiplyScalar(Math.sin(sunShare*separation)/arc)
          .addScaledVector(moonDir,Math.sin((1-sunShare)*separation)/arc).normalize();
      }
      this.sun.color.set(0xb9c8e4).lerp(colour(this.paletteTone,'sun'),sunShare);
      this.sun.intensity=U.lerp(.42*cfg.moon,number('sunI')*day*cfg.sun,sunShare);
      colour(this.hemi.color,'hemi').lerp(cfg.cloud,cfg.tint*(.32-.18*night));
      colour(this.hemi.groundColor,'hemiG');
      this.hemi.intensity=number('hemiI')*cfg.hemi*(1+night*.85);
      colour(this.amb.color,'hemi').lerp(tint.setRGB(1,1,1),.30);
      this.amb.intensity=number('amb')*(.95+cfg.ceiling*.15)*(1+night*.45);
      this.envTint.copy(this.hemi.color);

      // At street level visibility has a physical distance. Pulling the orbit
      // camera out compresses haze gradually so the overview remains navigable.
      const exterior=!(AG.Interiors?.active || AG.RoomView?.active);
      const rig=AG.UI?.rig,street=AG.UI?.mode==='walk'||AG.UI?.mode==='tour';
      const base=street ? .00243 : U.clamp(.84/(2.2*Math.max(rig?.r||50,20)+70),.00026,.00305);
      const density=exterior?base*cfg.fog*(1-night*.09):.00048;
      this.scene.fog.density=U.damp(this.scene.fog.density,density,2.65,dt);
      this.fill.intensity=U.damp(this.fill.intensity,.62*night*(.72+.28*cfg.moon),3,dt);
      this.fill.color.setHex(0xcfc7b8);this.fill.position.set(70,130,210);
      this.fill.target.position.set(0,0,-10);this.fill.target.updateMatrixWorld();

      if(weather!=='storm'){this.flashAmount=0;u.uFlash.value=0;}
      else{
        u.uFlash.value=U.damp(u.uFlash.value,this.flashAmount*(.71+.29*Math.sin(t*17.)),15,dt);
        this.flashAmount=U.damp(this.flashAmount,0,5.4,dt);
      }
    }
  }

  AG.Sky = Sky;
})(window.AG);
