/* Shared, offline texture sets. World geometry and interior batches supply UVs in metres. */
(function (AG) {
  'use strict';
  const U=AG.U;
  const scans = new Map(), cache = new Map();
  let anisotropy = 4;

  async function load(renderer) {
    anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), AG.compactGPU ? 4 : 8);
    await Promise.all(Object.entries(AG.surfaceImages).map(async ([name, files]) => {
      const images = {};
      await Promise.all(Object.entries(files).map(async ([channel, uri]) => {
        const img = new Image();
        img.src = uri;
        await img.decode();
        if (AG.compactGPU && img.width > 512) {
          images[channel] = AG.U.canvas(512,512, ctx => ctx.drawImage(img,0,0,512,512));
        } else images[channel] = img;
      }));
      scans.set(name, images);
    }));
    delete AG.surfaceImages;
  }

  function maps(name, repeat) {
    const key = name+'|'+repeat;
    if (cache.has(key)) return cache.get(key);
    const set = {};
    for (const [channel, img] of Object.entries(scans.get(name))) {
      const tex = new THREE.Texture(img);
      tex.colorSpace = channel==='color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(...repeat);
      tex.anisotropy = anisotropy;
      tex.needsUpdate = true;
      set[channel] = tex;
    }
    cache.set(key, set);
    return set;
  }

  function finish(material, name, relief, repeat=[1,1]) {
    const t=maps(name,repeat);
    material.map=t.color;
    material.normalMap=t.normal;
    material.normalScale.setScalar(relief);
    material.roughnessMap=t.rough;
    material.bumpMap=null;
    return material;
  }


  // Rain leaves a film before depressions fill. During a thaw, meltwater feeds
  // the pavement before it dries. Uniforms are shared by every affected draw.
  const wetness={value:0}, snowDepth={value:0}, rainfall={value:0}, surfaceTime={value:0};
  function updateWeather(dt,time,state) {
    const rain=state.weather==='rain' || state.weather==='storm';
    const strength=U.clamp(state.rain,0,1);
    const rate=rain ? Math.pow(strength,.68)*(state.weather==='storm'?1:.78) : 0;
    const falling=state.weather==='snow' ? Math.pow(strength,.62) : 0;
    const resting=state.season==='winter' ? .14 : 0;
    const targetSnow=resting+falling*(1-resting);
    const thaw=Math.max(0,snowDepth.value-targetSnow);
    rainfall.value=U.damp(rainfall.value,rate,2.8,dt);
    const moisture=Math.min(1,rate*1.24+thaw*.62);
    const drying=state.weather==='clear'?.15:.10;
    wetness.value=U.damp(wetness.value,moisture,moisture>wetness.value?.72:drying,dt);
    snowDepth.value=U.damp(snowDepth.value,targetSnow,targetSnow>snowDepth.value?.40:rain?.45:.13,dt);
    surfaceTime.value=time;
    roofAtlas.value=AG.Weather?.surfaceMap?.texture || null;
  }
  // The atlas is installed after buildings and shelters have been constructed.
  const roofAtlas={value:null};
  function outdoorShader(shader,kind) {
    Object.assign(shader.uniforms,{surfaceWetness:wetness,surfaceSnow:snowDepth,surfaceTime,rainfall,roofAtlas});
    shader.fragmentShader='uniform sampler2D roofAtlas; uniform float surfaceWetness, surfaceSnow, surfaceTime, rainfall;\n'+shader.fragmentShader;
    const isGrass=kind==='turf',isRoad=kind==='asphalt';
    const local=`
      vec2 groundXZ=streetPos.xz;
      float patchTone=.5+.25*sin(dot(groundXZ,vec2(.107,.069))+.9*sin(.13*groundXZ.y))
        +.17*cos(dot(groundXZ,vec2(-.041,.082)))+.08*cos(.57*groundXZ.x+.28*groundXZ.y);
      float grit=.5+.23*sin(.98*groundXZ.x+1.53*groundXZ.y)+.20*cos(.49*groundXZ.y-.61*groundXZ.x);
      float dView=distance(streetPos,cameraPosition);
      vec2 roofUV=vec2((groundXZ.x+440.)/720.,(270.-groundXZ.y)/520.);
      float openAir=1.;
      if((surfaceSnow>.001 || surfaceWetness>.001) && all(greaterThanEqual(roofUV,vec2(0.))) && all(lessThanEqual(roofUV,vec2(1.)))){
        vec4 roofSample=texture2D(roofAtlas,roofUV);
        float roofAltitude=dot(roofSample.rg,vec2(128.,128./255.))-8.;
        openAir=1.-smoothstep(.55,1.10,roofAltitude-streetPos.y)*step(.5,roofSample.a);
      }
      float film=surfaceWetness*openAir;
      float hollow=patchTone*.78+grit*.22;
      float pool=film*smoothstep(.80-film*.32,.90-film*.32,hollow)*${kind==='rubber'?'.39':'1.'};
      float powder=surfaceSnow*openAir;
    `;
    const tyreTracks=isRoad?`
      vec4 across=abs(groundXZ.y-vec4(-95.,20.,100.,156.));
      float centreZ=min(min(across.x,across.y),min(across.z,across.w));
      vec3 crossStreet=abs(groundXZ.x-vec3(-200.,166.,215.));
      float centreX=min(min(crossStreet.x,crossStreet.y),crossStreet.z);
      vec4 eastEdge=abs(across-vec4(6.,7.5,6.,6.));
      vec3 northEdge=abs(crossStreet-vec3(6.,5.,6.));
      float curb=min(min(min(eastEdge.x,eastEdge.y),min(eastEdge.z,eastEdge.w)),min(min(northEdge.x,northEdge.y),northEdge.z));
      pool=max(pool,film*(1.-smoothstep(.09,.86,curb))*smoothstep(.39,.69,hollow)*.92);
      float along=centreZ<centreX?groundXZ.x:groundXZ.y;
      float drift=.10*sin(along*.19)+.055*sin(along*.56);
      float lane=min(centreZ,centreX)+drift;
      float rut=1.-smoothstep(.17,.68,min(abs(lane-1.45),abs(lane-3.13)));
      powder*=1.-(.46+.16*grit)*rut;
    `:'';
    const baseColour=isGrass?`
      float cut=.5+.5*sin(groundXZ.x*.61+groundXZ.y*.074);
      diffuseColor.rgb*=mix(vec3(.82,.86,.77),vec3(1.13,1.06,.93),patchTone)*mix(.96,1.04,cut);
      diffuseColor.rgb*=1.-film*.19;
    `:`
      diffuseColor.rgb*=mix(.95,1.05,patchTone)*(1.-film*(.19+.19*hollow));
    `;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>'+local+tyreTracks+baseColour+`
        float cover=smoothstep(.07,.89,powder*${isGrass?'1.38':isRoad?'.85':'1.04'}+(hollow-.56)*.54);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.77,.81)*(.91+grit*.09),cover*.94*step(.001,powder));
      `);
    if(isGrass)return;
    const ref=AG.World.wetReflections;
    Object.assign(shader.uniforms,ref);
    const wetProjection=`
      uniform sampler2D wetLibrary,wetPower;
      uniform vec4 libraryFace,powerFace;
      uniform float wetMirror;
      void pavementElevation(inout vec3 light,sampler2D elevation,vec4 face,vec3 ray,vec3 site,float weight) {
        if(ray.x>-.025 || site.x<=face.x || site.x-face.x>66. || abs(site.z-face.y)>face.z*.85) return;
        float travel=(face.x-site.x)/ray.x;
        if(travel>88.)return;
        vec3 hit=site+ray*travel;
        vec2 at=vec2(.5+(face.y-hit.z)/face.z,hit.y/face.w);
        if(any(lessThan(at,vec2(0.))) || any(greaterThan(at,vec2(1.))))return;
        float wobble=sin(site.x*2.33+site.z*3.11+surfaceTime*.80)*rainfall;
        at+=vec2(.0009*wobble,.0018*wobble);
        vec4 image=texture2D(elevation,at);
        float strength=weight*image.a*(1.-smoothstep(57.,88.,travel));
        light=mix(light,image.rgb*vec3(.72,.79,.83),strength);
      }
    `;
    shader.fragmentShader=shader.fragmentShader.replace('void main() {',wetProjection+'\nvoid main() {');
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(wetMirror>.01 && pool>.04 && cover<.95 && streetPos.y<4.){
        vec3 ray=normalize(streetPos-cameraPosition);ray.y=abs(ray.y);
        float amount=pool*wetMirror*(1.-cover)*(.18+.56*pow(1.-ray.y,2.));
        pavementElevation(outgoingLight,wetPower,powerFace,ray,streetPos,amount);
        pavementElevation(outgoingLight,wetLibrary,libraryFace,ray,streetPos,amount);
      }
      #include <opaque_fragment>
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(max(.46,roughnessFactor),.31,film*.72);
      roughnessFactor=mix(roughnessFactor,.105,pool);
      roughnessFactor=mix(roughnessFactor,.87,cover*step(.001,powder));
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      if(pool>.012){
        normal=normalize(mix(normal,normalize(mat3(viewMatrix)*vec3(0.,1.,0.)),pool*.86));
      }
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      if(pool>.012 && streetLevel>.001){
        vec3 eye=normalize(cameraPosition-streetPos);
        vec2 stretch=eye.xz*min(14.,3./max(eye.y,.12));
        vec2 uv=(streetPos.xz-stretch+vec2(432.,224.))/vec2(704.,480.);
        vec3 lamp=texture2D(streetIrradiance,vec2(uv.x,1.-uv.y)).rgb;
        float breakup=.82+.18*sin(groundXZ.y*9.+groundXZ.x*3.+rainfall*surfaceTime*3.);
        reflectedLight.indirectSpecular+=lamp*pool*streetLevel*pow(1.-abs(eye.y),2.)*.49*mix(1.,breakup,1.-smoothstep(35.,75.,dView));
      }
    `);
  }
  // Snow rests on upward facing stone, roofing and leaf clusters. Trunks,
  // vertical faces, windows, people, buses and furnished rooms retain their finish.
  function snowCaps(shader,foliage=false) {
    shader.uniforms.capSnow=snowDepth;shader.uniforms.capWet=wetness;shader.uniforms.capAtlas=roofAtlas;
    shader.vertexShader='varying float capUp; varying vec3 capPos;\n'+shader.vertexShader
      .replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\ncapUp=inverseTransformDirection(transformedNormal,viewMatrix).y;')
      .replace('#include <project_vertex>',[
        'vec4 capVertex=vec4(transformed,1.);','#ifdef USE_INSTANCING',
        'capVertex=instanceMatrix*capVertex;','#endif',
        'capPos=(modelMatrix*capVertex).xyz;','#include <project_vertex>'].join('\n'));
    shader.fragmentShader='uniform sampler2D capAtlas; uniform float capSnow,capWet; varying float capUp; varying vec3 capPos;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 capCoord=capPos.xz;
        float exposed=smoothstep(.23,.91,capUp);
        ${!foliage?`if((capWet+capSnow)>.015 && exposed>.005){
          vec2 uv=vec2((capPos.x+440.)/720.,(270.-capPos.z)/520.);
          vec4 atlas=texture2D(capAtlas,uv);
          exposed*=1.-step(.5,atlas.a)*smoothstep(.57,1.16,dot(atlas.rg,vec2(128.,128./255.))-8.-capPos.y);
        }`:''}
        float variation=.62+.20*sin(.73*capCoord.x+.22*capCoord.y)+.18*cos(.44*capCoord.y-.2*capCoord.x);
        float dust=smoothstep(.03,.79,capSnow*(.70+variation*.42))*exposed;
        ${foliage?'dust*=step(.061,vMapUv.x)*.77;':''}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.79,.82),dust);
      `).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,max(.33,roughnessFactor*.67),exposed*capWet*(1.-dust));');
  }
  // Recess the view behind each glazed opening. The existing colour atlas still
  // provides the window frame and the night emissive map still selects lit rooms.

  function glassRain(shader) {
    shader.uniforms.glassFilm=wetness;shader.uniforms.glassRainfall=rainfall;shader.uniforms.glassTime=surfaceTime;
    shader.fragmentShader=`
      uniform float glassFilm,glassRainfall,glassTime;
      float campusGlassRunoff(vec2 metres,float dist){
        if(dist>22. || glassFilm<.02) return 0.;
        vec2 grid=metres*vec2(5.1,2.7);
        float column=floor(grid.x);
        float seed=fract(sin(column*78.213)*7417.26);
        grid.y+=seed*3.+glassTime*(.16+seed*.38)*glassRainfall;
        vec2 cell=fract(grid);
        float row=floor(grid.y);
        float randomBay=fract(sin(row*29.1+column*33.47)*1987.3);
        float twist=.05*sin(grid.y*2.7+seed*5.);
        float x=cell.x-.18-.62*seed-twist;
        vec2 shape=vec2(x*1.18,(cell.y-.27)*1.40);
        float drop=length(shape),radius=.034+.015*seed;
        float edge=clamp(.006+dist*.0012,.006,.020);
        float meniscus=1.-smoothstep(.005,.005+edge,abs(drop-radius));
        float glint=smoothstep(-.46,.91,dot(shape/max(drop,.0001),vec2(-.58,.815)));
        float bead=meniscus*(.14+.86*glint);
        float trail=(1.-smoothstep(.003,.010+edge,abs(x)))*smoothstep(.26,.34,cell.y)*(1.-smoothstep(.35,.90,cell.y));
        return max(bead,trail*.54)*smoothstep(.12,.57,randomBay)*glassFilm*(1.-smoothstep(5.,22.,dist));
      }\n`+shader.fragmentShader;
  }
  function windowDepth(shader) {
    glassRain(shader);
    shader.uniforms.facadeGrain={value:maps('terrazzo',[1,1]).color};
    shader.vertexShader='varying vec2 facadeMeters; varying vec3 paneEye;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 wallN=normalize(mat3(modelMatrix)*objectNormal);
      vec3 lateral=cross(vec3(0.,1.,0.),wallN);
      vec3 eye=cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz;
      vec3 worldWall=(modelMatrix*vec4(transformed,1.)).xyz;
      facadeMeters=vec2(dot(worldWall,lateral),worldWall.y);
      paneEye=vec3(dot(eye,lateral),eye.y,dot(eye,wallN));
    `);
    shader.fragmentShader='uniform sampler2D facadeGrain; varying vec2 facadeMeters; varying vec3 paneEye;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 cell=fract(vMapUv*4.);
      vec2 pane=(cell-vec2(24.,22.)/88.)/(vec2(40.,44.)/88.);
      if(any(lessThan(pane,vec2(0.))) || any(greaterThan(pane,vec2(1.)))) {
        float mineral=dot(texture2D(facadeGrain,facadeMeters/1.55).rgb,vec3(.2126,.7152,.0722));
        diffuseColor.rgb*=.86+.36*mineral;
      }
      if(all(greaterThan(pane,vec2(.015))) && all(lessThan(pane,vec2(.985))) && paneEye.z>0. && length(paneEye)<92.){
        vec2 ray=-paneEye.xy / max(paneEye.z,.05)*vec2(.76,.68);
        vec2 edges=(step(vec2(0.),ray)-pane)/(ray+vec2(.00001));
        float wall=min(edges.x,edges.y);
        float t=clamp(min(wall,1.),0.,1.);
        vec2 hit=pane+ray*t;
        float bay=fract(sin(dot(floor(vMapUv*4.),vec2(27.23,38.79)))*19318.);
        float back=step(.999,t);
        float under=step(edges.y,edges.x)*step(ray.y,0.)*(1.-back);
        float upper=step(edges.y,edges.x)*step(0.,ray.y)*(1.-back);
        vec3 room=mix(vec3(.078,.11,.121),vec3(.133,.153,.139),bay);
        room*=.63+.34*t+.24*upper-.22*under;
        // A sill, a desk and the thin ceiling fixture appear at different depths.
        float desk=back*step(.16,hit.x)*step(hit.x,.82)*step(.18,hit.y)*step(hit.y,.245);
        float light=back*step(.24,hit.x)*step(hit.x,.73)*step(.785,hit.y)*step(hit.y,.81);
        room=mix(room,vec3(.077,.075,.062),desk)+light*vec3(.16,.16,.13);
        float frame=smoothstep(.015,.046,abs(pane.x-.5))*smoothstep(.008,.032,abs(pane.y-.71));
        float front=clamp(paneEye.z/max(length(paneEye),.1),0.,1.);
        float blend=(.20+.42*front)*frame*(1.-smoothstep(48.,92.,length(paneEye)));
        diffuseColor.rgb=mix(diffuseColor.rgb,room,blend);
        diffuseColor.rgb+=vec3(.14,.17,.18)*campusGlassRunoff(facadeMeters,length(paneEye))*frame;
      }
    `);
  }
  AG.Surfaces={load,finish,outdoorShader,windowDepth,wetness,snowDepth,rainfall,updateWeather,snowCaps,glassRain};
})(window.AG);
