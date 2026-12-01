/* ============================================================
   35 · buildings — 上海电力大学·临港校区
   编号与楼层功能对照官方《校区平面图【临港校区】》，
   房间/楼层细化取自学校公开资料（图书馆、体育馆、学生处、
   基建处、三期工程等公告），其余为按常规校园建筑合理归纳。
   ============================================================ */
(function (AG) {
  'use strict';
  const U = AG.U;

  /* 房间程序：[显示名, 类型, 开间权重]
     类型决定内部家具与配色；权重 1 约等于 8 m 开间，用来排布平面。
     这是楼内三维剖切视图与房间资料卡的数据源。 */
  const STD_TEACH = [
    ['标准教室 60 人', 'class', 2], ['标准教室 90 人', 'class', 2],
    ['标准教室 60 人', 'class', 2], ['教师休息室', 'office', 1]
  ];
  function residenceGround(amenity) {
    return [
      ['公共浴室 · 独立淋浴间', 'service', 5],
      ['公共洗衣房', 'service', 3.8],
      [amenity[0], amenity[1], 1.4],
      ['门厅 · 宿管值班室', 'office', 1.6]
    ];
  }
  const STD_OFFICE = [
    ['办公区', 'office', 2], ['办公区', 'office', 2], ['会议室', 'meeting', 2]
  ];

  function buildAll(W, M) {
    const fn = W.fn;
    const building = fn.building;
    const addSign = fn.addSign;
    const scene = W.scene;
    const mergeColored = fn.mergeColored;
    W.info = W.info || {};
    W.program = W.program || {};

    /* 记录楼栋资料：编号 / 楼层内容 */
    function info(code, name, sub, floors, note) {
      W.info[code] = { code: code, name: name, sub: sub || '', floors: floors || [], note: note || '' };
    }

    /* 记录楼内程序 */
    function prog(code, floors, kind, levels, opt) {
      opt = opt || {};
      W.program[code] = {
        code: code, floors: floors, kind: kind, levels: levels,
        rows: opt.rows || 0,          // 0 = 自动
        open: !!opt.open,             // 中庭 / 大厅式平面
        entrance: opt.entrance === undefined ? 0.7 : opt.entrance
      };
    }

    // Repeated stone piers, window frames and balconies share one draw call per building.
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const finish = { plain: 0, stone: 1, pane: 2, metal: 3, clay: 4 };
    // Two repeatable finishes share one texture. Red stores stone courses, green
    // stores extruded terracotta panels, and blue stores fine aggregate.
    const facadeSwatch = U.tex(256, 256, (ctx, w, h) => {
      const rand = U.rng(764);
      const tiles = Array.from({ length: 64 }, () => rand());
      const image = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = 4 * (y * w + x);
          const shift = (Math.floor(y / 64) % 2) * 32;
          const sample = tiles[(Math.floor((x + shift) / 64) % 4) + 4 * Math.floor(y / 64)];
          const grain = rand();
          const stone = ((x + shift) % 64 < 1 || y % 64 < 1) ? 173 : 219 + sample * 28;
          const panel = tiles[Math.floor(x / 64) + 4 * Math.floor(y / 32)];
          const clay = (x % 64 < 1 || y % 32 < 1) ? 155 : 204 + panel * 39 + Math.cos(x * Math.PI / 2) * 5;
          image.data[i] = stone + grain * 8;
          image.data[i + 1] = clay + grain * 9;
          image.data[i + 2] = 150 + grain * 92;
          image.data[i + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
    }, { linear: true, repeat: [1, 1] });

    const probes = new Map();
    function exteriorMaterial(folded, anchor) {
      if (!probes.has(anchor)) probes.set(anchor, { value: null });
      const panorama = probes.get(anchor);
      const material = new THREE.MeshStandardMaterial({
        roughness: 0.84, metalness: 0.02, vertexColors: !!folded,
        side: folded ? THREE.DoubleSide : THREE.FrontSide
      });
      material.onBeforeCompile = shader => {
        AG.Surfaces.glassRain(shader);
        shader.uniforms.facadeSwatch = { value: facadeSwatch };
        shader.uniforms.facadePanorama = panorama;
        const varyings = 'varying vec2 surfaceUV, paneCoord, faceMeters; varying float finishId, paneVariant;\n';
        shader.vertexShader = 'attribute float surfaceFinish;\n' + varyings + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vec3 bp = position;
          #ifdef USE_INSTANCING
            bp = (instanceMatrix * vec4(position, 1.0)).xyz;
          #endif
          vec3 n = abs(normal);
          surfaceUV = n.y > n.x && n.y > n.z ? bp.xz : (n.x > n.z ? bp.zy : bp.xy);
          paneCoord=vec2(.5);faceMeters=vec2(1.0);paneVariant=.5;
          #ifdef USE_INSTANCING
            vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
            paneCoord=(n.y>.5?position.xz:(n.x>.5?position.zy:position.xy))+.5;
            faceMeters=n.y>.5?size.xz:(n.x>.5?size.zy:size.xy);
            paneVariant=fract(sin(dot(instanceMatrix[3].xyz,vec3(17.1,8.3,2.7)))*1748.31);
          #endif
          finishId = surfaceFinish;
        `);
        shader.fragmentShader = 'uniform sampler2D facadeSwatch, facadePanorama;\n' + varyings + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `
          #include <normal_fragment_maps>
          vec3 glassRay = vec3(0.0);
          if (finishId > 0.5 && finishId < 1.5) {
            vec3 sampleColor = texture2D(facadeSwatch, surfaceUV / vec2(4.8, 2.4)).rgb;
            diffuseColor.rgb *= sampleColor.r;
            roughnessFactor = 0.74 + 0.19 * sampleColor.b;
          } else if (finishId > 1.5 && finishId < 2.5) {
            glassRay = inverseTransformDirection(reflect(normalize(-vViewPosition), normal), viewMatrix);
            float sky = smoothstep(-0.14, 0.36, glassRay.y);
            diffuseColor.rgb *= mix(vec3(0.71, 0.78, 0.78), vec3(1.27, 1.30, 1.32), sky);
            vec2 paneEdge=min(paneCoord,1.0-paneCoord)*faceMeters;
            float seal=smoothstep(.025,.070,min(paneEdge.x,paneEdge.y));
            float reveal=mix(.72,1.,smoothstep(.0,.19,(1.-paneCoord.y)*faceMeters.y));
            diffuseColor.rgb*=mix(.43,reveal,seal)*mix(.86,1.06,paneVariant);
            // Roller shades sit behind the glazing on a fraction of the short window bays.
            if(paneVariant>.61 && faceMeters.x<5.8 && faceMeters.y>1.0 && faceMeters.y<4.1){
              float shade=smoothstep(.0,.09,paneCoord.y-(.89-.50*paneVariant))*seal;
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.25,.21),shade*.40);
            }
            roughnessFactor = mix(.48,.18+.065*paneVariant,seal);
            metalnessFactor = 0.24;
          } else if (finishId > 2.5 && finishId < 3.5) {
            roughnessFactor = .32+.11*texture2D(facadeSwatch,surfaceUV*vec2(.7,2.2)).b;
            metalnessFactor = 0.62;
          } else if (finishId > 3.5) {
            vec3 sampleColor = texture2D(facadeSwatch, surfaceUV / vec2(3.6, 2.4)).rgb;
            diffuseColor.rgb *= vec3(sampleColor.g, sampleColor.g * 0.98, sampleColor.g * 0.96);
            roughnessFactor = 0.82 + 0.12 * sampleColor.b;
          }
        `);
        shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `
          #include <lights_fragment_end>
          if (finishId > 1.5 && finishId < 2.5) {
            vec2 uv = vec2(0.5 + atan(glassRay.x, glassRay.z) * 0.15915494, clamp(0.5 + glassRay.y * 1.25, 0.01, 0.99));
            float grazing = 1.0 - max(dot(normalize(vViewPosition), normal), 0.0);
            float runoff=campusGlassRunoff(paneCoord*faceMeters,length(vViewPosition));
            uv.x+=.0023*runoff;
            reflectedLight.indirectSpecular += texture2D(facadePanorama, uv).rgb * ambientLightColor * (0.58 + grazing * grazing);
            reflectedLight.indirectSpecular+=vec3(.095,.125,.135)*runoff;
          }
        `);
      };
      return material;
    }

    // A small static cylindrical panorama per landmark records the surrounding
    // campus in its glass. The view vector selects the reflection as the camera moves.
    W.buildFacadePanoramas = function () {
      const buildings = Object.values(W.bld);
      const surroundings = buildings.map(b => ({ x: b.x, z: b.z, w: b.w, d: b.d, h: b.h }));
      for (const tree of W.trees) {
        const matrices = tree.inst.instanceMatrix.array;
        for (let i = 0; i < tree.count; i++) {
          const scale = Math.abs(matrices[i * 16 + 5]);
          surroundings.push({ x: matrices[i * 16 + 12], z: matrices[i * 16 + 14], w: 4.4 * scale, h: 5.8 * scale, tree: true });
        }
      }
      for (const [anchor, uniform] of probes) {
        const eye = anchor.getWorldPosition(new THREE.Vector3());
        const owner = buildings.find(b => Math.hypot(b.x - eye.x, b.z - eye.z) < 0.2);
        if (owner?.code === 'A0') eye.x += owner.w * 0.46;
        else if (owner) eye.z += owner.d * 0.42;
        const shapes = surroundings.map(s => {
          const dx = s.x - eye.x, dz = s.z - eye.z, distance = Math.hypot(dx, dz);
          const span = s.tree ? s.w : (s.w * Math.abs(dz) + s.d * Math.abs(dx)) / Math.max(distance, 1);
          return { s, distance, span, angle: Math.atan2(dx, dz) };
        }).filter(o => o.distance > 2 && !(owner && owner.x === o.s.x && owner.z === o.s.z))
          .sort((a, b) => b.distance - a.distance);
        const pano = U.tex(512, 128, (ctx, width, height) => {
          const sky = ctx.createLinearGradient(0, 0, 0, height);
          sky.addColorStop(0.0, '#9bbfcd'); sky.addColorStop(0.49, '#d0dbda');
          sky.addColorStop(0.51, '#888e7e'); sky.addColorStop(1, '#686b61');
          ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
          for (const { s, distance, span, angle } of shapes) {
            const x = (0.5 + angle / (2 * Math.PI)) * width;
            const half = Math.atan2(span * 0.5, distance) * width / (2 * Math.PI);
            const y = h => (0.5 - 1.25 * (h - 4.7) / Math.hypot(distance, h - 4.7)) * height;
            const head = y(s.h), bottom = y(0);
            for (const center of [x - width, x, x + width]) {
              if (center + half < 0 || center - half >= width || half < 0.34) continue;
              if (s.tree) {
                ctx.fillStyle = '#5e7165'; ctx.fillRect(center - half * 0.06, head, half * 0.12, bottom - head);
                ctx.beginPath(); ctx.ellipse(center, (head + y(s.h * 0.34)) / 2, half, (y(s.h * 0.34) - head) / 2, 0, 0, Math.PI * 2); ctx.fill();
              } else {
                ctx.fillStyle = '#a1aaa7'; ctx.fillRect(center - half, head, half * 2, bottom - head);
                ctx.fillStyle = '#647682';
                for (let h = 1; h + 1.5 < s.h; h += 3.6) ctx.fillRect(center - half, y(h + 1.5), half * 2, y(h) - y(h + 1.5));
              }
            }
          }
        });
        pano.wrapS = THREE.RepeatWrapping;
        uniform.value = pano;
      }
    };
    function facadeParts(parent) {
      const entries = [];
      const record = kind => (color, x, y, z, w, h, d, rx = 0, rz = 0) => {
        entries.push({ color, x, y, z, w, h, d, rx, rz, kind });
      };
      return {
        box: record(finish.plain), stone: record(finish.stone), pane: record(finish.pane),
        metal: record(finish.metal), clay: record(finish.clay),
        finish() {
          const geometry = unitBox.clone();
          geometry.setAttribute('surfaceFinish', new THREE.InstancedBufferAttribute(
            Float32Array.from(entries, item => item.kind), 1
          ));
          const mesh = new THREE.InstancedMesh(geometry, exteriorMaterial(false, parent), entries.length);
          const temp = new THREE.Object3D();
          const color = new THREE.Color();
          entries.forEach((p, index) => {
            temp.position.set(p.x, p.y, p.z);
            temp.scale.set(p.w, p.h, p.d);
            temp.rotation.set(p.rx, 0, p.rz);
            temp.updateMatrix();
            mesh.setMatrixAt(index, temp.matrix);
            mesh.setColorAt(index, color.set(p.color));
          });
          mesh.castShadow = mesh.receiveShadow = true;
          parent.add(mesh);
          return mesh;
        }
      };
    }

    // Remove the vestibule from a solid podium or curtain-wall strip. This keeps the
    // glass door transparent even when the landmark behind it is built from deep boxes.
    function portalBlock(draw,color,x,y,z,w,h,d,openings){
      const faceDepth=Math.min(d,1.78),face=z+(d-faceDepth)/2,lower=y-h/2,upper=y+h/2;
      if(d>faceDepth+.02)draw(color,x,y,z-faceDepth/2,w,h,d-faceDepth);
      const ys=[...new Set([lower,upper,...openings.flatMap(a=>[a[1],a[2]]).filter(Y=>Y>lower&&Y<upper)])].sort((a,b)=>a-b);
      for(let row=0;row<ys.length-1;row++){
        const mid=(ys[row]+ys[row+1])/2,height=ys[row+1]-ys[row];
        const cuts=openings.filter(a=>mid>a[1]&&mid<a[2]).map(([cx,,,width])=>[cx-width/2,cx+width/2]).sort((a,b)=>a[0]-b[0]);
        let left=x-w/2;
        for(const [a,b] of [...cuts,[x+w/2,x+w/2]]){
          if(a>left+.01)draw(color,(left+a)/2,mid,face,a-left,height,faceDepth);
          left=Math.max(left,b);
        }
      }
    }
    function glassDoors(parts, x, floor, z, width, height, clear=2.22) {
      const jamb = 0x535c59;
      if(clear){
        const leafHeight=clear>3 ? 3.0 : 2.52, sideWidth=(width-clear)/2;
        for(const side of [-1,1]){
          if(sideWidth>.065)parts.pane(0x839693,x+side*(clear+sideWidth)/2,floor+height/2,z,sideWidth,height,.14);
          parts.metal(jamb,x+side*width/2,floor+height/2,z+.08,.085,height,.16);
        }
        if(height>leafHeight+.12){
          const head=height-leafHeight;
          parts.pane(0x839693,x,floor+leafHeight+head/2,z,clear,head,.14);
        }
        parts.metal(jamb,x,floor+height,z+.09,width+.1,.096,.17);
        return;
      }
      parts.pane(0x90a3a0, x, floor + height / 2, z, width, height, 0.14);
      for (const offset of [-width / 2, 0, width / 2]) {
        parts.metal(jamb, x + offset, floor + height / 2, z + 0.11, 0.13, height, 0.16);
      }
      parts.metal(jamb, x, floor + height, z + 0.12, width + 0.16, 0.15, 0.18);
      for (const offset of [-0.25, 0.25]) {
        parts.metal(0xd3c8b0, x + offset, floor + 1.17, z + 0.23, 0.065, 0.6, 0.09);
      }
    }

    function landmark(code, name, sub, x, z, w, d, h, style, color) {
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      scene.add(group);
      W.bld[code] = { code, x, z, w, d, h, group, style };
      W.colliders.push({ x, z, hw: w / 2, hd: d / 2, h, code });
      W.mapShapes.push({ t: 'rect', x, z, w, d, c: color, name, code });
      W.labels.push({ x, y: h + 3.4, z, name, sub });
      return group;
    }

    // Campus photographs show a recessed dark screen between two pale end bays.
    // Orient the main elevation east, facing the water and the entrance axis.
    (function a0() {
      const grp = building({
        x: -77, z: -15.5, w: 42, d: 43, h: 7.5, style: 'stone', seed: 11, lit: 0.5,
        entrance: false, roofKit: false, label: false, mapColor: '#ded8c9', code: 'A0'
      });
      W.bld.A0.h = 53;
      grp.children[0].children[0].visible=false;
      const face = new THREE.Group();
      face.rotation.y = Math.PI / 2;
      grp.add(face);
      const parts = facadeParts(face);
      const stone = 0xdbcfb7, trim = 0xc1baaa, dark = 0x484c4e, glass = 0x607482;
      const portal=[[0,1.38,4.07,2.29]];
      portalBlock(parts.box,0x615e58,0,4.1,0,43.2,7.5,42.2,portal);
      portalBlock(parts.pane,0x647c83,0,3.45,21.28,31.5,5,.44,portal);
      for (let bay = 0; bay < 11; bay++) {
        if(bay===5)continue;
        parts.metal(0xaab3af, -14.8 + bay * 2.96, 3.5, 21.58, 0.26, 4.95, 0.31);
      }
      parts.stone(stone, 0, 8.2, 0, 44, 1, 43.5);
      for(const side of [-1,1]){
        // Long dark granite joints and the short strip of glass under the podium coping.
        for(let course=0;course<5;course++){
          parts.stone(0x585951,side*21.62,1.35+course*1.15,0,.06,.035,42.12);
          parts.stone(0x585951,side*18.73,1.35+course*1.15,21.13,5.57,.035,.06);
        }
        for(let bay=0;bay<7;bay++){
          const z=-17.0+bay*5.65;
          parts.pane(0x5b6d6e,side*21.64,6.8,z,.1,.83,5.32);
          parts.metal(0x777972,side*21.71,6.86,z,.09,.96,.13);
        }
      }
      // Several reading rooms stay lit after dusk. The bright glazing sits
      // behind the stone reveals and exterior mullions, on both long elevations.
      const roomFaces=[], roomUV=[], roomNormals=[];
      const rnd=U.rng(12091);
      const roomAtlas=U.tex(512,256,(ctx,w,h)=>{
        const colors=[
          ['#d1e7dc','#8da899','#505b53'],['#cce8ec','#87b3b7','#4d6970'],
          ['#e8ddbe','#b4ab8e','#686956'],['#d7e4dc','#9cae9d','#505f5c'],
          ['#e5e2c8','#a4b2a1','#556459'],['#bdd7d4','#779e9c','#465d60'],
          ['#d1e3d9','#8cae9e','#51695d'],['#dce4d9','#a5b6ac','#505d58']
        ];
        for(let i=0;i<8;i++){
          const left=(i%4)*128, top=Math.floor(i/4)*128, tones=colors[i];
          ctx.save();ctx.beginPath();ctx.rect(left,top,128,128);ctx.clip();ctx.translate(left,top);
          const shade=ctx.createLinearGradient(0,0,23,128);
          shade.addColorStop(0,tones[0]);shade.addColorStop(.5,tones[1]);shade.addColorStop(1,tones[2]);
          ctx.fillStyle=shade;ctx.fillRect(0,0,128,128);
          ctx.fillStyle='rgba(36,48,47,.23)';ctx.fillRect(i%2?12:83,13,13+(i%3)*5,115);
          ctx.fillStyle='rgba(46,59,52,.59)';ctx.fillRect(9+i*3,92-(i%4)*6,22,38);
          ctx.fillRect(79,100,30,28);
          ctx.fillStyle='rgba(241,249,224,.84)';ctx.fillRect(3+i%3*8,16,39,2);ctx.fillRect(74,17,36,2);
          if(i%3===0){
            ctx.fillStyle='rgba(70,78,70,.35)';ctx.fillRect(0,0,128,40);
            for(let j=3;j<37;j+=5)ctx.fillRect(0,j,128,1);
          }
          ctx.fillStyle='rgba(47,64,60,.53)';ctx.fillRect(0,34,128,2);
          ctx.restore();
        }
      });
      function roomWindow(x,y,z,w,h,yaw,brightness=.52) {
        if(rnd()>brightness)return;
        const variant=Math.floor(rnd()*8), normalX=Math.sin(yaw), normalZ=Math.cos(yaw);
        const u0=((variant%4)*128+1.3)/512,v1=1-(Math.floor(variant/4)*128+1.3)/256;
        for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
          const dx=(u-.5)*w;
          roomFaces.push(x+normalZ*dx,y+(v-.5)*h,z-normalX*dx);
          roomNormals.push(normalX,0,normalZ);
          roomUV.push(u0+u*125.4/512,v1-(1-v)*125.4/256);
        }
      }

      const floorStep=4.38;
      parts.box(dark,0,29.0,0,25.8,40.8,28.65);
      for(const side of [-1,1]){
        const x=side*17.05;
        // Set the glazing back behind the outer piers. The deep piers keep
        // their shadows and reveal thickness at a diagonal street view.
        parts.stone(stone,x,30.55,0,9.28,44.7,31.96);
        for(const front of [-1,1]){
          const yaw=front===1?0:Math.PI;
          for(let bay=0;bay<=6;bay++){
            const bx=x-4.42+bay*1.47;
            parts.stone(stone,bx,30.52,front*16.57,bay%3===0?.67:.33,44.65,1.38);
          }
          for(let level=0;level<10;level++){
            const y=10.80+level*floorStep;
            parts.stone(stone,x,y+1.98,front*16.53,9.28,.54,1.44);
            for(let bay=0;bay<6;bay++){
              const bx=x-3.69+bay*1.47;
              parts.pane(glass,bx,y,front*16.01,1.15,3.86,.15);
              roomWindow(bx,y,front*16.10,1.08,3.75,yaw,front===1?.42:.3);
              parts.metal(0x596768,bx,y+.98,front*16.15,1.16,.075,.09);
              parts.stone(trim,bx,y-1.91,front*16.62,1.25,.12,1.28);
            }
          }
        }
        for(let level=0;level<10;level++){
          const y=10.8+level*floorStep;
          for(let bay=0;bay<12;bay++){
            const z=-14.3+bay*2.60;
            parts.pane(glass,side*21.75,y,z,.18,3.4,1.45);
            roomWindow(side*21.85,y,z,1.37,3.30,side*Math.PI/2,.31);
            parts.stone(trim,side*21.88,y-1.78,z,.37,.12,1.62);
          }
        }
        parts.stone(stone,x,53.06,0,9.45,.56,34.5);
      }
      for(const front of [-1,1]){
        const yaw=front===1?0:Math.PI;
        for(let level=0;level<9;level++){
          const y=11.0+level*floorStep;
          parts.stone(0x77756b,0,y-1.82,front*14.92,25.8,.65,1.18);
          parts.metal(0x625f56,0,y-1.55,front*15.46,25.8,.11,.3);
          for(let bay=-1;bay<=1;bay++){
            const bx=bay*8.08;
            parts.metal(0x565650,bx,y,front*14.42,7.52,3.37,.24);
            parts.pane(0x64777c,bx,y,front*14.60,6.87,2.94,.23);
            for(let light=0;light<4;light++){
              const lx=bx+(light-1.5)*1.68;
              const inhabited=bay===0&&level%3!==1?.12:.80;
              roomWindow(lx,y,front*14.73,1.60,2.80,yaw,inhabited);
              parts.metal(0x48504c,lx-.84,y,front*14.81,.07,2.99,.22);
            }
            parts.metal(0x566462,bx,y+.71,front*14.84,6.90,.08,.23);
          }
        }
        for(let bay=0;bay<49;bay++){
          const x=-12.28+bay*.512;
          parts.metal(0x625e53,x,28.42,front*15.10,.055,38.88,.32);
        }
        // Two floors of limestone screening wrap the podium beneath the dark recess.
        for(let level=0;level<2;level++){
          const y=10.8+level*floorStep;
          parts.stone(stone,0,y+1.97,front*16.63,25.3,.58,1.16);
          for(let bay=0;bay<16;bay++){
            const x=-11.83+bay*1.57;
            parts.stone(stone,x-.78,y,front*16.60,bay%3===0?.54:.29,3.96,1.17);
            parts.pane(glass,x,y,front*15.88,1.32,3.83,.14);
            roomWindow(x,y,front*15.96,1.24,3.71,yaw,.61);
            parts.metal(0x50605d,x,y+.95,front*16.01,1.3,.085,.10);
          }
        }
      }
      for(const side of [-1,1]){
        for(let bay=0;bay<4;bay++){
          const x=side*(4.0+2.95*bay);
          roomWindow(x,3.55,21.52,2.50,3.22,0,.83);
        }
      }
      const windows=new THREE.BufferGeometry();
      windows.setAttribute('position',new THREE.Float32BufferAttribute(roomFaces,3));
      windows.setAttribute('normal',new THREE.Float32BufferAttribute(roomNormals,3));
      windows.setAttribute('uv',new THREE.Float32BufferAttribute(roomUV,2));
      const windowLight=new THREE.MeshStandardMaterial({map:roomAtlas,emissiveMap:roomAtlas,color:0x819392,
        emissive:0xe4fff5,emissiveIntensity:0,roughness:.32,metalness:.09});
      W.addNightMaterial(windowLight,1.28);
      const readingRooms=new THREE.Mesh(windows,windowLight);
      readingRooms.name='图书馆阅览区窗光';face.add(readingRooms);

      // Brackets bolt the individual roof letters to a frame above the reading rooms.
      parts.metal(0x77776d,0,47.37,15.34,23.4,.14,.24);
      parts.metal(0x73746b,0,48.62,15.32,23.4,.10,.21);
      for(let i=0;i<7;i++){
        const x=-10.4+i*3.43;
        parts.metal(0x74776e,x,47.88,15.30,.11,2.34,.21);
      }
      // The glazed clerestory rises between the taller stone ends.
      parts.pane(0x93a8ac, 0, 50, -1, 25.5, 2.1, 16);
      for (let bay = 0; bay < 12; bay++) {
        parts.metal(0xbcc4bc, -12.1 + bay * 2.2, 50, 7.12, 0.18, 2.2, 0.22);
      }
      parts.box(0xd4d5cd, 0, 51.15, -1, 25.8, 0.32, 16.4);
      parts.stone(stone, 0, 6.15, 22.3, 24, 0.40, 4.1);
      parts.box(0x50585a, 0, 6.74, 24.25, 24, 1.06, 0.22);
      for (let step = 0; step < 4; step++) {
        const height=0.26+step*0.38;
        // The top landing continues to the glass facade. Local +Z faces east.
        const depth=step===3?1.90:1.10;
        const front=25-step*0.92+0.55,center=front-depth/2;
        parts.stone(trim,0,height/2,center,26,height,depth);
        W.registerTread('A0',grp.position.x+center,grp.position.z,depth,26,height,step===3?'sill':'tread');
      }
      const exterior = parts.finish();
      W.addInteract(exterior, '图文信息中心', () => AG.UI.showInfo('A0'));
      // A lightbox medallion and separate white characters are visible above the dark glazing.
      const roofSign=U.tex(1024,160,(ctx,w,h)=>{
        ctx.textAlign='center';ctx.textBaseline='middle';
        const cy=h*.51, radius=h*.335;
        ctx.fillStyle='#e1e6dc';ctx.beginPath();ctx.arc(68,cy,radius,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle='#aebeb4';ctx.lineWidth=2.8;ctx.beginPath();ctx.arc(68,cy,radius-5.1,0,Math.PI*2);ctx.stroke();
        ctx.font='bold 113px KaiTi, STKaiti, "Microsoft YaHei", serif';
        ctx.fillStyle='#f1f0e5';
        Array.from('上海电力大学').forEach((ch,i)=>ctx.fillText(ch,201+i*145,cy));
      });
      const litName=new THREE.MeshStandardMaterial({map:roofSign,emissiveMap:roofSign,emissive:0xf2fff3,
        emissiveIntensity:0,color:0xe5e3d7,roughness:.43,metalness:.13,transparent:true,alphaTest:.18,depthWrite:false});
      W.addNightMaterial(litName,3.25);
      const letters=new THREE.Mesh(new THREE.PlaneGeometry(23.5,3.67),litName);
      letters.name='图书馆楼顶校名';letters.position.set(0,48.33,15.73);face.add(letters);
      addSign(face, '图文信息中心', '', 0, 6.74, 24.38, 11.8, 1.15, {
        color: '#f4f5e9', size: 115, glow: 1.0
      });
      W.labels.push({ name: '图文信息中心', x: grp.position.x, y: 57, z: grp.position.z, sub: 'LIBRARY · A0' });
      info('A0', '图文信息中心', 'LIBRARY & INFORMATION CENTER', [
        { f: '用途', t: '图书借阅、学习交流及学校办公。' },
        { f: '立面', t: '浅色石材双翼之间是内凹的深色阅览区，入夜可从河东望见楼顶校名和分层亮起的窗灯。' },
        { f: '近况', t: '2026 年 9 月 30 日，顶层校名和校徽亮灯。' }
      ], '建筑比例与楼内房间按导览需要简化。');
      prog('A0', 11, 'library', {
        1: [['借阅大厅', 'hall', 5], ['总服务台', 'service', 2], ['U/R 咖啡厅', 'dinehall', 2], ['新书展区', 'hall', 3]],
        2: [['中文图书阅览区', 'shelf', 6], ['自助借还', 'service', 1], ['检索区', 'office', 2]],
        3: [['中文图书阅览区', 'shelf', 6], ['期刊阅览', 'shelf', 3], ['研讨间', 'meeting', 2]],
        4: [['外文图书阅览区', 'shelf', 6], ['电子阅览室', 'lab', 3], ['研讨间', 'meeting', 2]],
        5: [['电子阅览室', 'lab', 4], ['多媒体学习区', 'class', 3], ['研讨间', 'meeting', 2]],
        6: [['工具书阅览', 'shelf', 4], ['古籍特藏', 'store', 2], ['修复室', 'lab', 2]],
        7: [['过刊库', 'store', 5], ['密集书库', 'store', 4]],
        8: [['学术报告厅', 'aud', 5], ['展厅', 'hall', 3], ['会议室', 'meeting', 2]],
        9: [['现代教育技术中心', 'lab', 3], ['马克思主义学院', 'office', 3], ['录播教室', 'class', 2]],
        10: [['组织部 · 宣传部', 'office', 3], ['人事处 · 科研处', 'office', 3], ['纪委 · 审计处', 'office', 2], ['国交处', 'office', 2]],
        11: [['党委办公室', 'office', 3], ['校长办公室', 'office', 3], ['发展规划处', 'office', 2], ['对外联络处', 'office', 2]]
      }, { open: true });
    })();

    /* ================= A6 能机学院（电力大楼） ================= */
    (function a6() {
      const grp = building({
        x: -110, z: -66, w: 50, d: 28, h: 22, roofKit: false, style: 'panel', seed: 13, lit: 0.5,
        name: '能机学院 · 电力大楼', sub: 'ENERGY & POWER BUILDING (A6)', mapColor: '#cfd5db',
        act: () => AG.UI.showInfo('A6'), code: 'A6'
      });
      // Three separate northlights sit behind the parapet. Their opaque sloping
      // backs and vertical glazed faces keep open strips of roof between bays.
      const fittings=facadeParts(grp), plinthY=22.8;
      const profile=new THREE.Shape();
      profile.moveTo(-3.1,0); profile.lineTo(3.1,0); profile.lineTo(3.1,1.75); profile.closePath();
      const wedge=new THREE.ExtrudeGeometry(profile,{depth:12,bevelEnabled:false});
      wedge.rotateY(Math.PI/2); wedge.translate(-6,0,0);
      const zinc=new THREE.MeshStandardMaterial({color:0xa5aaa5,roughness:.62,metalness:.21});
      for(const cx of [-16,0,16]){
        const roof=new THREE.Mesh(wedge,zinc);
        roof.position.set(cx,plinthY,-2.0);roof.castShadow=roof.receiveShadow=true;grp.add(roof);
        fittings.metal(0x697576,cx,plinthY-.09,-2,12.45,.19,6.55);
        fittings.pane(0x688387,cx,plinthY+.90,-5.14,11.85,1.57,.08);
        for(let i=0;i<5;i++) fittings.metal(0x57666b,cx-5.94+i*2.97,plinthY+.87,-5.21,.075,1.75,.10);
        fittings.metal(0xc6ccc8,cx,plinthY+1.74,-5.10,12.26,.13,.25);
      }
      for(const cx of [-17,-12]){
        U.cyl(.62,.68,1.38,M.metal,cx,23.46,8.3,grp,12);
        U.cyl(.78,.72,.17,zinc,cx,24.24,8.3,grp,12);
      }
      fittings.finish();
      info('A6', '能机学院 · 电力大楼', 'ENERGY & MECHANICAL ENGINEERING', [
        { f: '1F', t: '实验大厅 · 动力工程实验中心（汽轮机 / 锅炉模型）· 报告厅' },
        { f: '2F', t: '热工实验室 · 流体力学实验室 · 专业教室' },
        { f: '3F', t: '电气实训中心 · 电机实验室 · 电力电子实验室' },
        { f: '4F', t: '自动化实验室 · 测控实验室 · 研究生工作室' },
        { f: '5F', t: '电气学院 · 自动化学院 · 体育部（学院办公、会议室）' }
      ], '锯齿形采光顶 + 玻璃幕墙，屋顶双冷却塔；5 层为电气学院、自动化学院、体育部');
      prog('A6', 5, 'lab', {
        1: [['实验大厅', 'hall', 4], ['动力工程实验中心', 'lab', 3], ['汽轮机 / 锅炉模型', 'hall', 2], ['报告厅', 'aud', 3]],
        2: [['热工实验室', 'lab', 3], ['流体力学实验室', 'lab', 3], ['专业教室', 'class', 2]],
        3: [['电气实训中心', 'lab', 3], ['电机实验室', 'lab', 2], ['电力电子实验室', 'lab', 2]],
        4: [['自动化实验室', 'lab', 3], ['测控实验室', 'lab', 2], ['研究生工作室', 'office', 2]],
        5: [['电气学院办公', 'office', 2], ['自动化学院办公', 'office', 2], ['体育部', 'office', 2], ['会议室', 'meeting', 1]]
      });
    })();

    /* ================= 北区 ================= */
    (function a7() {
      building({
        wings: [{ ox: 0, oz: -13.5, w: 24, d: 9, h: 9, roofKit: false }],
        x: -54, z: -63, w: 34, d: 20, h: 16, style: 'white', seed: 22, lit: 0.55,
        name: '学术交流及学生事务中心', sub: 'ACADEMIC EXCHANGE & STUDENT AFFAIRS (A7)', mapColor: '#e2e6ea',
        act: () => AG.UI.showInfo('A7'), code: 'A7'
      });
      info('A7', '学术交流及学生事务中心', 'ACADEMIC EXCHANGE & STUDENT AFFAIRS', [
        { f: '1F', t: '学生处（奖助、助学贷款、心理咨询）· 一站式服务大厅 · 117 报告厅' },
        { f: '2F', t: '财务处 · 教务处 · 211 会议室 · 档案室' },
        { f: '3F', t: '学生处 · 研究生处 · 基建处 · 新校区建设办公室 · 后勤处' }
      ], '又称“学术楼”，设有学生事务服务空间与 117 报告厅');
      prog('A7', 3, 'office', {
        1: [['学生处 · 奖助贷', 'office', 2], ['心理咨询室', 'office', 1], ['一站式服务大厅', 'hall', 3], ['117 报告厅', 'aud', 4]],
        2: [['财务处', 'office', 2], ['教务处', 'office', 2], ['211 会议室', 'meeting', 2], ['档案室', 'store', 1]],
        3: [['学生处 · 研究生处', 'office', 2], ['基建处', 'office', 2], ['新校区建设办公室', 'office', 2], ['后勤处', 'office', 2]]
      });
    })();
    (function a8() {
      const grp = building({
        x: -5, z: -59, w: 38, d: 22, h: 14, style: 'stone', seed: 23, lit: 0.66,
        name: '二号食堂', sub: 'CANTEEN NO.2 (A8)', mapColor: '#ded0b8',
        act: () => AG.UI.showInfo('A8'), code: 'A8'
      });
      for (const dx of [-9, -6.5]) {
        U.cyl(0.52, 0.52, 3.2, M.metal, dx, 16.1, -7, grp, 8);
        U.cyl(0.7, 0.7, 0.4, M.roofDark, dx, 17.85, -7, grp, 8);
      }
      info('A8', '二号食堂', 'CANTEEN NO.2', [
        { f: '1F', t: '大灶餐厅 · 面档 · 清真窗口' },
        { f: '2F', t: '小炒 · 砂锅 · 饮品' },
        { f: '3F', t: '工会（教职工活动室）' }
      ], '北区生活配套，靠近 A6、A7');
      prog('A8', 3, 'canteen', {
        1: [['就餐大厅', 'dinehall', 6], ['大灶窗口', 'canteen', 2], ['面档', 'canteen', 1], ['清真窗口', 'canteen', 1], ['备餐 · 洗碗间', 'service', 1], ['餐卡服务台', 'service', 1]],
        2: [['就餐大厅', 'dinehall', 5], ['小炒', 'canteen', 2], ['砂锅', 'canteen', 1], ['饮品 · 烘焙', 'canteen', 1], ['自助称重区', 'canteen', 1]],
        3: [['工会 · 教职工活动室', 'office', 3], ['多功能活动室', 'hall', 3], ['教工餐厅', 'canteen', 2]]
      });
    })();

    /* ================= 教学组团（二号 / 三号为对称组合，中间玻璃中庭） ================= */
    const teach = [
      { x: -166, name: '一号公共教学楼', sub: 'TEACHING BUILDING 1 (A1)', seed: 31, code: 'A1', w: 46 },
      { x: -108.5, name: '二号公共教学楼', sub: 'TEACHING BUILDING 2 (A2)', seed: 32, code: 'A2', w: 46 },
      { x: -52, name: '三号公共教学楼', sub: 'TEACHING BUILDING 3 (A3)', seed: 33, code: 'A3', w: 40 }
    ];
    teach.forEach((b) => {
      const z = 63, depth = 29;
      const grp = new THREE.Group();
      grp.position.set(b.x, 0, z);
      scene.add(grp);
      W.bld[b.code] = { code: b.code, x: b.x, z, w: b.w, d: depth, h: 19, group: grp, style: 'stone' };
      const parts = facadeParts(grp);
      const wall = fn.facadeMat('white', b.seed, 0.35);
      const openInfo = () => AG.UI.showInfo(b.code);
      // Four teaching wings enclose a courtyard, as seen on the campus aerial plan.
      function wing(x, localZ, w, d, height) {
        const mesh = AG.campusFacades.mesh(w,height,d,4.2,3.8,localZ === 11.2,wall,M.frame);
        mesh.position.set(x, 0, localZ);
        mesh.castShadow = mesh.receiveShadow = true;
        grp.add(mesh);
        parts.stone(0xd3d1c8, x, height + 0.12, localZ, w + 0.35, 0.42, d + 0.35);
        parts.box(0xb9bbb2, x, height + 0.36, localZ, w - 0.75, 0.12, d - 0.75);
        W.colliders.push({ x: b.x + x, z: z + localZ, hw: w / 2, hd: d / 2, h: height, code: b.code });
        W.mapShapes.push({ t: 'rect', x: b.x + x, z: z + localZ, w, d, c: '#d3cfc3', name: b.name });
        W.addInteract(mesh, b.name, openInfo);
      }
      wing(0, -10.8, b.w, 7.4, 18.5);
      wing(0, 11.2, b.w, 6.6, 15.8);
      for (const side of [-1, 1]) {
        wing(side * (b.w / 2 - 3.4), 0.4, 6.8, 15.4, 18.6);
        const faceX = side * (b.w / 2 - 2.5);
        parts.stone(0xe8e2d5, faceX, 8.6, 12, 4.8, 17.2, 7.1);
        for (let k = 0; k < 3; k++) {
          parts.pane(0x526775, faceX + (k - 1) * 1.1, 9.2, 15.65, 0.56, 13.3, 0.24);
        }
      }
      for (const side of [-1, 1]) {
        const faceZ = side * 14.65;
        const height = side > 0 ? 15.8 : 18.5;
        for (let f = 1; f < 4; f++) {
          parts.pane(0xaac1c5, 0, f * 3.65 + 1.2, faceZ, b.w - 10, 2.35, 0.2);
        }
        for (let k = 0; k <= 15; k++) {
          parts.stone(0xe7e2d7, -b.w / 2 + 5 + k * (b.w - 10) / 15, height / 2 + 0.3, faceZ + side * 0.23, 0.42, height - 1, 0.62);
        }
      }
      parts.box(0xd9dad1, 0, 0.08, 0.5, b.w - 14, 0.16, 15.6);
      const bedWidth=(b.w-21)/2;
      for(const side of [-1,1]){
        const x=side*(1.05+bedWidth/2);
        parts.stone(0xaca99e,x,.28,.50,bedWidth,.42,9);
        parts.box(0x87977b,x,.495,.50,bedWidth-.36,.035,8.64);
        // Slatted seat caps overhang the stone planter edge and leave the centre aisle open.
        for(const end of [-1,1]){
          const zz=.50+end*4.42;
          for(let j=0;j<4;j++)parts.box(0x927b63,x,.53,zz+end*(j-.5)*.094,bedWidth-.75,.082,.078);
        }
        const blades=U.rng(b.seed+(side+1)*31);
        for(let i=0;i<27;i++){
          const xx=x+(blades()-.5)*(bedWidth-.9),zz=.5+(blades()-.5)*7.25,h=.22+blades()*.35;
          parts.box(i%3?0x82936b:0x718264,xx,.49+h/2,zz,.06,h,.06,0,(blades()-.5)*.48);
        }
        W.colliders.push({code:b.code,x:b.x+x,z:z+.5,hw:bedWidth/2,hd:4.61,h:.56});
      }
      parts.stone(0xeae6dd, 0, 5.1, 15.7, 13, 0.48, 4.2);
      const detail = parts.finish();
      W.addInteract(detail, b.name, openInfo);
      W.labels.push({ name: b.name, x: b.x, y: 22.8, z, sub: b.sub });
      info(b.code, b.name, 'TEACHING BUILDING', [
        { f: '用途', t: '公共课程教学与自习。' },
        { f: '位置', t: '中央教学组团南侧，三栋教学楼沿东西方向排列。' }
      ], '教室门号按二教平面图排列。一教、三教使用同一套相对位置，图上没有的号码不编。');
      // Programme rooms keep the three teaching blocks distinct in the walking tour.
      const teachingStudios = {
        A1: { tutorial:'公共写作研讨室', studio:'公共课程备课室', lab:'外语听说教室' },
        A2: { tutorial:'工程设计研讨室', studio:'工程制图室', lab:'计算机辅助绘图室' },
        A3: { tutorial:'小组协作教室', studio:'课程录播室', lab:'数字媒体编辑室' }
      }[b.code];
      prog(b.code, 5, 'class', {
        1: [['阶梯教室 200 人', 'aud', 5], ['多媒体小教室', 'class', 2], ['自习角', 'study', 2], ['值班室', 'service', 1]],
        2: [['标准教室 90 人', 'class', 3], ['标准教室 60 人', 'class', 3], ['教师休息室', 'office', 1]],
        3: [['多媒体教室', 'class', 3], [teachingStudios.tutorial, 'meeting', 3], ['教师答疑室', 'office', 1]],
        4: [['标准教室 60 人', 'class', 3], ['研讨教室', 'class', 2], ['自习室', 'study', 3]],
        5: [[teachingStudios.studio, b.code==='A1'?'office':'lab', 2], [teachingStudios.lab, 'lab', 2], ['计算机房', 'lab', 3]]
      });
    });
    // 二号与三号之间的连廊中庭
    (function teachLink() {
      const g = new THREE.Group();
      const left=W.bld.A2, right=W.bld.A3;
      const x1=left.x+left.w/2, x2=right.x-right.w/2, span=x2-x1;
      g.position.set((x1+x2)/2,0,left.z);
      const parts = facadeParts(g);
      parts.pane(0x849da6,0,8.5,0,span+.12,3.8,5.8);
      parts.stone(0xdeddd4,0,10.56,0,span+.22,.36,6.3);
      parts.stone(0xe1dfd6,0,6.46,0,span+.22,.36,6.3);
      for (const side of [-1, 1]) {
        for (let x=-span/2+.9;x<span/2;x+=2.38) parts.metal(0x56636a, x, 8.5, side * 2.96, 0.13, 3.7, 0.14);
      }
      parts.finish();
      scene.add(g);
    })();

    /* ================= 东区学院（按官方效果图：分层体量 + 横向石材分缝 + 竖向暗窗） ================= */
    (function b5() {
      const wing={ox:-29.45,oz:0,w:9.3,d:20.2,h:14.7,storey:4.9,style:'stone',roofKit:false};
      const grp = building({
        x: 192, z: -132, w: 46, d: 24, h: 20, storey:5, style: 'lab', seed: 61, lit: 0.5,
        name: '环化楼', sub: 'ENVIRONMENT & CHEMICAL (B5)', mapColor: '#c9d0d7',
        act: () => AG.UI.showInfo('B5'), code: 'B5', wings:[wing]
      });
      W.mapShapes.push({code:'B5',t:'rect',x:grp.position.x+wing.ox,z:grp.position.z,w:wing.w,d:wing.d,c:'#c9c5bc'});
      W.addInteract(grp.children[1].children[0],'环化楼',()=>AG.UI.showInfo('B5'));
      // The lower return meets the taller block through an exposed, setback glazed bay.
      const parts=facadeParts(grp), linkX=-23.88, linkW=2.07, linkD=15.4;
      parts.stone(0xb5b3a9,linkX,.24,0,linkW,.48,linkD);
      parts.pane(0x657b7d,linkX,6.68,0,linkW,12.9,linkD);
      for(const side of [-1,1]) {
        const face=side*(linkD/2+.09);
        parts.metal(0x4b5354,linkX,6.74,face,.09,12.86,.14);
        for(const y of [2.45,4.9,7.35,9.8,12.25])
          parts.metal(0x586465,linkX,y,face,linkW,.092,.18);
      }
      parts.stone(0xaca99f,linkX,13.26,0,linkW+.18,.28,linkD+.20);
      W.colliders.push({code:'B5',x:grp.position.x+linkX,z:grp.position.z,hw:linkW/2,hd:linkD/2,h:13.4});
      for(const f of [5,10,15]) {
        parts.stone(0xb3b0a6,0,f-.16,0,46.26,.12,24.26);
        parts.stone(0xe2ded3,0,f,0,46.55,.18,24.55);
      }
      for(const f of [4.9,9.8]) parts.stone(0xc8c5b9,wing.ox,f,0,wing.w+.28,.16,wing.d+.28);
      // Paired laboratory exhaust cowls and a louvred screen sit back from the parapet.
      parts.metal(0x656e6c,wing.ox,15.58,-2.8,4.2,.32,3.05);
      for(const dx of [-.88,.88]) {
        U.cyl(.29,.34,1.64,M.metal,wing.ox+dx,16.48,-2.8,grp,12);
        U.cyl(.47,.35,.20,M.frame,wing.ox+dx,17.38,-2.8,grp,12);
      }
      for(let i=0;i<6;i++) parts.metal(0x828984,wing.ox+.28,15.45+i*.23,-.92,4.9,.13,.15);
      parts.finish();
      W.orientBuilding('B5',-1);
      info('B5', '环化楼', 'ENVIRONMENT & CHEMICAL ENGINEERING', [
        { f: '用途', t: '环境与化学工程学院教学、实验和办公。' },
        { f: '辨认', t: '高低搭接的浅石色翼楼，入口以柱廊连接。' }
      ], '校方公开资料使用“环化楼”这一楼名。');
      prog('B5', 4, 'lab', {
        1: [['环境工程实验室', 'lab', 4], ['水质分析室', 'lab', 3], ['实验准备室', 'store', 2]],
        2: [['化学工程实验室', 'lab', 4], ['通风橱实验间', 'lab', 3], ['药品库', 'store', 2]],
        3: [['大气污染控制实验室', 'lab', 3], ['固废处理实验室', 'lab', 3], ['仪器分析室', 'lab', 2]],
        4: [['教师办公', 'office', 3], ['研究生工作室', 'office', 3], ['会议室', 'meeting', 2]]
      });
    })();

    (function b3() {
      const wing={ox:4,oz:-17.3,w:21,d:9,h:10,roofKit:false};
      const grp = building({
        wings: [wing],
        x: 98, z: 63, w: 52, d: 26, h: 21, storey:4.2, style: 'lab', seed: 62, lit: 0.55,
        name: '电计楼', sub: 'ELECTRONIC & COMPUTER (B3)', mapColor: '#ccd3da',
        act: () => AG.UI.showInfo('B3'), code: 'B3'
      });
      // The projecting glazed stair bay exposes stacked landings on its west return.
      const parts=facadeParts(grp), steel=0x536269;
      parts.pane(0x7c939a,-24,10.9,7,9,21.8,11);
      W.colliders.push({code:'B3',x:grp.position.x-24,z:grp.position.z+7,hw:4.5,hd:5.5,h:21.8});
      for(const [ox,oz,w,d] of [[wing.ox,wing.oz,wing.w,wing.d],[-24,7,9,11]]) {
        W.mapShapes.push({code:'B3',t:'rect',x:grp.position.x+ox,z:grp.position.z+oz,w,d,c:'#bcc7ca'});
      }
      parts.stone(0xc4c6be,-24,22.06,7,9.62,.32,11.55);
      for(let floor=0;floor<5;floor++){
        const y=.48+floor*4.2;
        parts.metal(steel,-28.58,y,7,.20,.24,11.12);
        parts.metal(steel,-24,y,12.56,9.11,.24,.19);
        parts.metal(0x68767a,-28.58,y+2.1,7,.12,.08,11.12);
      }
      for(const z of [1.56,4.25,7,9.75,12.44])parts.metal(steel,-28.58,10.88,z,.19,21.77,.10);
      for(let f=1;f<5;f++) parts.stone(0xd6d6cb,0,f*4.2,0,52.42,.24,26.42);
      parts.metal(0x596669,0,20.75,0,52.48,.45,26.50);
      // The local +Z canopy faces the pedestrian passage towards the activity centre.
      for(const x of [-6.6,6.6,15.4])parts.stone(0xdcdace,x,4.54,14.6,.64,9.08,.88);
      parts.stone(0xe4e1d8,4.55,9.28,14.0,24.14,.40,3.85);
      for(const x of [-5.1,4.7,8.9,13.1]){
        parts.pane(0x718c92,x,6.51,13.10,3.83,4.15,.24);
        parts.metal(steel,x,6.51,13.26,.09,4.15,.13);
        parts.metal(steel,x,7.51,13.27,3.89,.08,.13);
      }
      parts.finish();
      W.orientBuilding('B3',-1);
      info('B3', '电计楼', 'ELECTRONICS & COMPUTING BUILDING', [
        { f: '用途', t: '电子信息、计算机等方向的教学、实验及办公。2026 年秋季的人工智能学部课程也使用本楼。' },
        { f: '辨认', t: '浅色外墙配深色玻璃入口，长条柱廊限定出入口。' }
      ], '电计楼位于学生活动中心东侧，长边沿南北方向，主入口朝西。');
      prog('B3', 5, 'lab', {
        1: [['通信原理实验室', 'lab', 4], ['网络机房', 'lab', 3], ['门厅', 'hall', 2]],
        2: [['计算机实验中心', 'lab', 4], ['嵌入式实验室', 'lab', 3], ['教师休息室', 'office', 2]],
        3: [['软件工程实验室', 'lab', 3], ['数据库实验室', 'lab', 3], ['创新工坊', 'lab', 2]],
        4: [['人工智能实验室', 'lab', 3], ['研究生工作室', 'office', 3], ['会议室', 'meeting', 2]],
        5: [['学院办公', 'office', 4], ['学术报告厅', 'aud', 4], ['档案室', 'store', 1]]
      });
    })();

    building({
      wings: [{ ox: -23.5, oz: -2.8, w: 11, d: 14.5, h: 11, roofKit: false }],
      x: 192, z: -31, w: 40, d: 24, h: 19, style: 'stone', seed: 64, lit: 0.5,
      name: '经外楼', sub: 'BUSINESS & FOREIGN LANGUAGES (B1)', mapColor: '#d5cfc3',
      act: () => AG.UI.showInfo('B1'), code: 'B1'
    });
    W.orientBuilding('B1',-1);
    info('B1', '经外楼', 'BUSINESS & FOREIGN LANGUAGES', [
      { f: '4F', t: '文科学部教务办公室（B410）' },
      { f: '5F', t: '经济与管理学院教务办公室（A502）' }
    ], '一号门内道路北侧；教务办公室依据本科生院 2026 年 10 月公布的联系表标注。');
    prog('B1', 5, 'office', {
      1: [['保卫处 · 户籍', 'office', 2], ['门禁办理', 'service', 1], ['门厅', 'service', 1]],
      2: [['后勤处', 'office', 3], ['仓库', 'store', 1], ['会议室', 'meeting', 1]],
      3: [['经管类教室', 'class', 3], ['案例讨论室', 'meeting', 2]],
      4: [['经管类教室', 'class', 3], ['语音室', 'lab', 2]],
      5: [['国际交流学院', 'office', 3], ['留学生服务', 'service', 1], ['会议室', 'meeting', 1]]
    });

    building({
      x: 192, z: 63, w: 34, d: 24, h: 19, style: 'lab', seed: 65, lit: 0.5,
      name: '数理楼', sub: 'MATHEMATICS & PHYSICS (B2)', mapColor: '#cfd6dc',
      act: () => AG.UI.showInfo('B2'), code: 'B2'
    });
    W.orientBuilding('B2',-1);
    info('B2', '数理楼', 'MATHEMATICS & PHYSICS', [
      { f: '1F', t: '大学物理实验室（力 / 热 / 光 / 电）' },
      { f: '2F', t: '数学建模实验室 · 统计计算室 · 机房' },
      { f: '3F', t: '物理演示实验室 · 创新实验室' },
      { f: '4F', t: '教师办公 · 研讨室' },
      { f: '5F', t: '学院办公 · 报告厅' }
    ], '东南角，紧邻 7 号公寓与沪城环路');
    prog('B2', 5, 'lab', {
      1: [['大学物理实验室 · 力热', 'lab', 3], ['光学实验室', 'lab', 2], ['电学实验室', 'lab', 2]],
      2: [['数学建模实验室', 'lab', 3], ['统计计算室', 'lab', 2], ['机房', 'lab', 2]],
      3: [['物理演示实验室', 'lab', 3], ['创新实验室', 'lab', 2]],
      4: [['教师办公', 'office', 3], ['研讨室', 'meeting', 2]],
      5: [['学院办公', 'office', 3], ['报告厅', 'aud', 3]]
    });

    (function b4() {
      const group = landmark('B4', '学生活动中心', 'STUDENT ACTIVITY CENTER · B4',
        35, 63, 44, 24, 17.5, 'brick', '#a15745');
      const parts = facadeParts(group);
      const brick = 0xa55342, rib = 0xb3614d, glass = 0x667d80, frame = 0x414d4b;
      const inspect = () => AG.UI.showInfo('B4');
      // The public foyer runs behind the lower ribbon of glass, under the folded hall.
      const panes = [], lamps = [];
      parts.stone(0xd4c9ae, -.5, 3.4, 5.5, 42.1, 6.8, .24);
      parts.stone(0xaba79c, -.3, .26, 7.7, 42.2, .16, 5.35);
      parts.stone(0xd8cfba, -11.8, 3.56, 6.9, 20.3, .20, 7.2);
      parts.stone(0xc1b496, 10.2, 6.52, 7.65, 21.8, .20, 5.6);
      parts.pane(glass, -11.8, 5.1, -.9, 19.85, 9.50, 12.35);
      parts.clay(brick, -11.8, 5.15, 0, 20.4, 2.9, 22.4);
      parts.clay(brick, -11.8, 8.7, 0, 20.4, 2.6, 22.4);
      parts.metal(0x7f6457, -11.8, 10.02, 0, 20.55, .15, 22.55);
      parts.stone(0x91877a, -11.8,10.115,0,20.01,.08,21.98);
      for(const side of [-1,1]){
        parts.metal(0x8d7366,-11.8,10.22,side*11.13,20.43,.26,.22);
        parts.metal(0x8d7366,-11.8+side*10.1,10.22,0,.22,.26,22.25);
      }
      for(let seam=-18;seam< -2;seam+=3.15)parts.box(0x776e62,seam,10.161,0,.036,.014,21.92);
      for (let bay = 0; bay < 7; bay++) {
        const x = -20.52 + bay * 2.9;
        panes.push([x, 1.92, 10.10, 2.84, 3.10, .045]);
        parts.metal(frame, x - 1.45, 1.92, 10.1, .095, 3.23, .15);
        parts.metal(frame, x, 2.94, 10.1, 2.92, .055, .12);
      }
      for (const x of [-18.65, -12.05, -5.45]) {
        parts.pane(0x8b9b99, x, 7.0, 10.29, 4.92, .96, .13);
        parts.metal(frame, x, 7.0, 10.42, .075, 1.06, .14);
        parts.metal(0x837365, x, 6.52, 10.74, 5.1, .09, .81);
      }
      for (const x of [-21.66, -15.34, -8.74, -2.16]) {
        parts.clay(brick, x, 7, 0, 1.4, 1.4, 22.4);
      }
      for (const z of [-9.6, -6.5, -3.4, -.3, 2.8, 5.9, 9.0]) {
        parts.pane(glass, -21.79, 1.89, z, .10, 3.05, 3.0);
        parts.metal(frame, -21.88, 1.89, z - 1.55, .14, 3.1, .09);
      }
      for (let i = 0; i < 46; i++) {
        const x = -21.85 + i * 0.45;
        parts.clay(rib, x, 5.15, 11.23, 0.065, 2.88, 0.12);
        parts.clay(rib, x, 8.7, 11.23, 0.065, 2.58, 0.12);
      }
      // Split the curtain wall at the real automatic doors; keep benches and displays behind it.
      for (const [left, right, count] of [[-1.57, 13.50, 6], [18.30, 21.66, 2]]) {
        const bayW = (right - left) / count;
        for (let i = 0; i < count; i++) {
          const x = left + (i + .5) * bayW;
          panes.push([x, 3.40, 10.31, bayW - .075, 6.10, .046]);
          parts.metal(frame, x - bayW / 2, 3.39, 10.31, .092, 6.18, .15);
          parts.metal(frame, x, 3.08, 10.31, bayW, .075, .15);
        }
      }
      parts.pane(glass, 21.59, 2.58, -.35, .15, 4.6, 21.26);
      for(let z=-9; z<=10; z+=2.7) parts.metal(frame, 21.73, 2.58, z, .14, 4.6, .10);
      parts.metal(frame, 15.9, 3.74, 10.31, 4.96, .13, .21);
      glassDoors(parts, 15.9, 0.32, 10.44, 4.8, 3.35);
      panes.push([15.9, 5.11, 10.31, 4.80, 2.7, .046]);
      parts.stone(0xc3b9a7, 10, 0.17, 11.8, 23.8, 0.34, 5.6);
      W.registerTread('B4',group.position.x+10,group.position.z+11.8,23.8,5.6,.34,'sill');
      // Match the sloped approach to the outdoor pavement and the actual door sill.
      const rampRun=3.36, rampDrop=.27, rampStart=14.60;
      parts.stone(0xb9af9e,15.9,.154,rampStart+rampRun/2,3.15,.10,
        Math.hypot(rampRun,rampDrop),Math.atan2(rampDrop,rampRun));
      for(let i=0;i<8;i++){
        const t=(i+.5)/8;
        W.registerTread('B4',group.position.x+15.9,group.position.z+rampStart+rampRun*t,
          3.15,rampRun/8+.018,.34-rampDrop*t);
      }
      for (const x of [-18.8, -12.6, -6.45, 4.5, 10.2]) {
        parts.metal(frame, x - .72, .52, 7.74, .09, .36, .44);
        parts.metal(frame, x + .72, .52, 7.74, .09, .36, .44);
        for(let slat=0; slat<3; slat++) parts.box(0xa28461, x, .74, 7.56 + .16*slat, 1.83, .085, .137);
      }
      for (const x of [-19.20,-12.8,-6.4, 1.20, 6.8, 12.4, 18.0]) {
        const y = x < 0 ? 3.44 : 6.41;
        parts.metal(frame, x, y, 7.38, 3.34, .09, .215);
        lamps.push([x, y-.054, 7.38, 3.18, .027, .16]);
      }
      // Hang a small student-programme exhibition inside the glazed gallery.
      const artwork=U.tex(768,256,(ctx,w,h)=>{
        const posters=[
          ['#ead7ad','#334e54','版画工坊','PRINT STUDIO'],
          ['#d9bbad','#8e403e','校园合唱','CAMPUS CHOIR'],
          ['#a6bebe','#2f474a','舞蹈排练','DANCE STUDIO']
        ];
        for(let i=0;i<posters.length;i++){
          const [paper,ink,title,subtitle]=posters[i],x=i*256;
          ctx.fillStyle=paper;ctx.fillRect(x,0,256,h);
          ctx.fillStyle=ink;ctx.strokeStyle=ink;ctx.lineWidth=6;
          if(i===0){
            for(let j=0;j<8;j++)ctx.fillRect(x+28+22*j,31+j*3,12,100-j*6);
          }else if(i===1){
            for(let j=0;j<8;j++){ctx.beginPath();ctx.arc(x+130,136,19+j*10,Math.PI,2*Math.PI);ctx.stroke();}
          }else{
            for(let j=0;j<7;j++){ctx.beginPath();ctx.ellipse(x+80+j*11,83-j*2,25,46,-.4,0,Math.PI*2);ctx.stroke();}
          }
          ctx.font='600 34px "Microsoft YaHei", sans-serif';ctx.fillText(title,x+26,184);
          ctx.font='16px Arial, sans-serif';ctx.fillText(subtitle,x+28,215);
        }
      });
      parts.metal(frame,-10.7,1.98,5.70,5.42,1.74,.12);
      const posterMat=new THREE.MeshStandardMaterial({map:artwork,emissive:0xffffff,emissiveMap:artwork,roughness:.89});
      W.addNightMaterial(posterMat,.48,0);
      const posters=new THREE.Mesh(new THREE.PlaneGeometry(5.27,1.60),posterMat);
      posters.position.set(-10.7,1.98,5.775);group.add(posters);
      const foyerWash=U.tex(256,128,(ctx,w,h)=>{
        const glow=ctx.createLinearGradient(0,0,0,h);
        glow.addColorStop(0,'#2e251f');glow.addColorStop(.44,'#835d3c');
        glow.addColorStop(.52,'#d7b58a');glow.addColorStop(.72,'#aa8460');
        glow.addColorStop(1,'#75543c');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
      });
      const lining=new THREE.MeshStandardMaterial({color:0xc5b69d,emissive:0xffdaa4,
        emissiveMap:foyerWash,roughness:.86});
      W.addNightMaterial(lining,.88,0);
      const illuminatedWall=new THREE.Mesh(new THREE.PlaneGeometry(41.7,6.37),lining);
      illuminatedWall.position.set(-.5,3.54,5.633);group.add(illuminatedWall);
      for(const x of [-19,-2.8,.4,7.6,18.7]){
        parts.box(0x9c8163,x,1.78,5.69,.18,2.87,.14);
      }
      const glazing=new THREE.MeshStandardMaterial({color:0xa4c6c6,roughness:.16,metalness:.13,
        transparent:true,opacity:.26,depthWrite:false});
      const luminaire=new THREE.MeshStandardMaterial({color:0xf6e7c9,emissive:0xffdaa0,roughness:.42});
      W.addNightMaterial(luminaire,2.15,0);
      // A warm grazing light along the foyer wall stays below the folded terracotta edge.
      for(const [x,y,z,w] of [[-11.8,3.32,5.82,19.45],[10.3,3.32,5.82,21.15]]){
        parts.metal(frame,x,y+.064,z,w+.12,.09,.16);
        lamps.push([x,y,z,w,.055,.13]);
      }
      for(const [material,instances] of [[glazing,panes],[luminaire,lamps]]){
        const batch=new THREE.InstancedMesh(unitBox,material,instances.length);
        const pose=new THREE.Object3D();
        instances.forEach(([x,y,z,w,h,d],i)=>{
          pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();batch.setMatrixAt(i,pose.matrix);
        });
        batch.receiveShadow=true;group.add(batch);
      }

      // A single triangular skylight climbs to a level ridge. The folded faces share edges.
      const positions = [], colors = [], finishes = [];
      function triangle(color, a, b, c, kind = finish.clay) {
        finishes.push(kind, kind, kind);
        const tint = new THREE.Color(color);
        positions.push(...a, ...b, ...c);
        for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
      }
      function quad(color, a, b, c, d) {
        triangle(color, a, b, c);
        triangle(color, a, c, d);
      }
      const low = [-1.6, 10, 12], right = [21.8, 17.3, 12];
      const leftBack = [-1.6, 17.3, -11.8], far = [21.8, 17.3, -11.8];
      const lowTip = [-1.6, 0.25, 12], highTip = [21.8, 6.9, 12];
      quad(brick, lowTip, highTip, right, low);
      quad(brick, highTip, [21.8, 2.7, -11.8], far, right);
      quad(brick, [-1.6, 3.2, -11.8], leftBack, far, [21.8, 2.7, -11.8]);
      quad(brick, low, leftBack, [-1.6, 4, -11.8], lowTip);
      triangle(0x9eb3b0, low, right, leftBack, finish.pane);
      triangle(0x9b5143, leftBack, right, far);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setAttribute('surfaceFinish', new THREE.Float32BufferAttribute(finishes, 1));
      geometry.computeVertexNormals();
      const folded = new THREE.Mesh(geometry, exteriorMaterial(true, group));
      folded.castShadow = folded.receiveShadow = true;
      group.add(folded);
      W.addInteract(folded, '学生活动中心', inspect);
      for (let i = 0; i <= 48; i++) {
        const t = i / 48, top = 10 + 7.3 * t, foot = 0.25 + 6.65 * t;
        parts.clay(rib, -1.6 + t * 23.4, (top + foot) / 2, 12.025, 0.072, top - foot, 0.13);
      }
      for (let i = 0; i < 10; i++) {
        const t = i / 10, run = 23.8 * (1 - t), rise = 7.3 * (1 - t);
        parts.metal(0xa48678, -1.6 + t * 23.4, 17.42 - rise / 2, 12 - run / 2,
          0.23, 0.24, Math.hypot(run, rise), Math.atan2(rise, run));
      }
      for (let i = 0; i < 8; i++) {
        const t = i / 8, run = 23.4 * (1 - t), rise = 7.3 * (1 - t);
        parts.metal(0xa48678, -1.6 + run / 2, 17.42 - rise / 2, 12 - t * 23.8,
          Math.hypot(run, rise), 0.24, 0.23, 0, Math.atan2(rise, run));
      }
      const incline = Math.atan2(6.65,23.4);
      parts.metal(0x72493f, 10.1, 3.58, 11.72, Math.hypot(23.4,6.65), .12, .68, 0, incline);
      parts.metal(0x9b6a57, 10.1, 13.70, 12.00, Math.hypot(23.4,7.3), .15, .26, 0, Math.atan2(7.3,23.4));
      parts.metal(0x996859, 10.1, 17.36,-11.80, 23.55,.16,.27);
      for(let seam=1;seam<10;seam++){
        const fraction=seam/10, x=-1.6+23.4*fraction;
        parts.clay(0xa55c4a,x,17.34,-11.8+23.8*fraction/2,.075,.07,23.8*fraction);
      }
      addSign(group,'学生活动中心','STUDENT ACTIVITY CENTER',15.2,7.33,12.16,7.65,1.05,
        {size:91,subSize:23,color:'#eee2cd',glow:.38});
      W.addInteract(parts.finish(), '学生活动中心', inspect);
      info('B4', '学生活动中心', 'STUDENT ACTIVITY CENTER', [
        { f: '外观', t: '低翼条窗与主厅的红陶折板相接，三角玻璃采光顶上可见交错的金属压条。' },
        { f: '入口', t: '沿社团展示窗前行，在斜挑红墙下进入玻璃门厅。' }
      ], '外形参考校方二期单体建筑效果图，剖切展示活动空间示意。');
      prog('B4', 2, 'service', {
        1: [['多功能厅', 'hall', 5], ['社团活动室', 'office', 3], ['排练厅', 'gym', 3], ['门厅', 'hall', 3]],
        2: [['报告厅', 'aud', 6], ['展厅', 'hall', 3], ['后台', 'service', 2]]
      }, { open: true });
    })();

    building({
      x: 99, z: -142, w: 44, d: 22, h: 18, style: 'dorm', seed: 66, lit: 0.58,
      name: '留学生 / 教师宿舍', sub: 'INTERNATIONAL & FACULTY (B6)', mapColor: '#d6cdb9',
      act: () => AG.UI.showInfo('B6'), code: 'B6'
    });
    info('B6', '留学生 / 教师宿舍', 'INTERNATIONAL & FACULTY HOUSING', [
      { f: '1F', t: '独立淋浴间 · 公共洗衣房 · 共享厨房 · 宿管值班室' },
      { f: '2–6F', t: '留学生四人寝室 · 教师单人间' }
    ], '位于校内河道东岸、环化楼西北。');
    prog('B6', 6, 'dorm', {
      1: residenceGround(['共享厨房','canteen']),
      std: [['留学生四人寝室', 'dorm', 2], ['教师单人间', 'dorm', 2]]
    }, { rows: 2 });

    /* ================= 南区生活 ================= */
    (function c10() {
      const group = landmark('C10', '一号食堂', 'CANTEEN NO. 1 · C10',
        -64, 128, 46, 24, 16.85, 'panel', '#c9cecd');
      // The glazed ground-floor facade is recessed behind the suspended terrace.
      const shell=W.colliders.find(b=>b.code==='C10');
      shell.z=group.position.z-1.28;shell.hd=10.72;
      const parts = facadeParts(group);
      const panel = 0xc0c6c4, edge = 0xaab2ae, glass = 0x63777c, dark = 0x424d4c;
      const glassTones=[0x74888a,0x839393,0x9f9684,0x677e81,0x82918d,0xaaa08b];
      // 上两层的灰色挂板包住内退玻璃，下层退入形成就餐层与外廊。
      portalBlock(parts.pane,glass,0,7.95,-1.2,44.9,15.6,20.5,[[8.8,.12,2.78,2.28],[-1.2,5.61,8.72,3.81]]);
      for (const face of [-1, 1]) {
        const z = face * 10.9 - 0.5;
        parts.stone(panel, 0, 16.2, z, 46, 1.0, 0.9);
        parts.stone(panel, 0, 11.1, z, 46, 0.83, 0.9);
        parts.metal(edge, 0, 16.77, z+face*.04, 46.44, .14, 1.04);
        if (face < 0) {
          parts.stone(panel, 0, 6.1, z, 46, 1.02, 0.9);
        } else {
          parts.stone(panel, -14.3, 6.1, z, 17.4, 1.02, 0.9);
          parts.metal(edge, 13.35, 6.07, z-.21, 19.3, .34, .43);
        }
        for (let bay = 0; bay < 19; bay++) {
          const x = -22.35 + bay * 2.48;
          if (face > 0 && bay >= 7) {
            parts.stone(panel, x, 13.66, z, 1.28, 5.28, 0.9);
          } else {
            parts.stone(panel, x, 11.1, z, 1.28, 10.4, 0.9);
          }
          if(bay===18)continue;
          const mid=x+1.24, paneZ=face>0?10.32:-11.5;
          for(const y of [8.64,13.61]) {
            if(face>0 && bay>=7 && y<10)continue;
            parts.pane(glassTones[(bay+(y>10?2:0))%6],mid,y,paneZ,1.32,4.03,.12);
            parts.metal(dark,mid,y+1.18,paneZ+face*.09,1.26,.09,.11);
            parts.metal(edge,mid,y-1.96,z,1.27,.10,1.04);
          }
        }
        for (let bay = 0; bay < 17; bay++) {
          parts.box(dark, -21 + bay * 2.6, 2.9, face * 10.29 - 1.2, 0.11, 5.6, 0.19);
        }
      }
      for (const side of [-1, 1]) {
        const x = side * 22.78;
        for (const y of [6.1, 11.1, 16.2]) {
          parts.stone(panel, x, y, -0.5, 0.82, 1.0, 22.5);
        }
        parts.metal(edge,x+side*.05,16.77,-.50,1.03,.14,22.75);
        for (let i = 0; i < 9; i++) {
          parts.stone(panel, x, 11.1, -10.85 + i * 2.57, 0.82, 10.6, 1.35);
          if(i===8)continue;
          const z=-9.565+i*2.57, paneX=side*22.54;
          for(const y of [8.64,13.61]) {
            parts.pane(glassTones[(i*5+(y>10?1:0))%6],paneX,y,z,.10,4.03,1.27);
            for(const edgeZ of [-.59,.59]) parts.metal(dark,paneX+side*.085,y,z+edgeZ,.12,4,.075);
            parts.metal(dark,paneX+side*.09,y+1.16,z,.17,.13,1.18);
            parts.metal(edge,x,y-1.95,z,1.04,.10,1.30);
            if((i+(y>10?1:0))%4===0)for(let l=0;l<5;l++)
              parts.metal(0xaeaa98,paneX+side*.07,y+1.42+l*.109,z,.065,.039,1.08);
          }
        }
        // Two continuous dining-room window bands sit beneath the projecting upper volume.
        const lowerX=side*22.57;
        for(const [y,h] of [[.50,.74],[2.54,.64],[5.04,1.0]]) {
          parts.stone(0x979f9d,lowerX,y,-.62,.29,h,20.95);
          parts.metal(0x707e7b,lowerX+side*.12,y-h/2,-.62,.21,.061,21.05);
        }
        for(let j=0;j<8;j++) {
          const z=-9.75+j*2.60;
          for(const [y,h] of [[1.55,1.23],[3.71,1.56]]) {
            parts.pane(glassTones[(j+2)%6],lowerX,y,z,.12,h,2.55);
            parts.metal(dark,lowerX+side*.12,y,z-1.24,.16,h+.06,.088);
            parts.metal(edge,lowerX+side*.16,y-h*.5,z,.28,.07,2.58);
            if(j%3===1)parts.metal(0xb4b09d,lowerX+side*.082,y+h*.22,z,.071,.12,2.40);
          }
        }
      }
      parts.box(0xb0b9b7, 0, 16.22, -0.5, 45.7, 0.58, 22.15);
      // Stair runs parallel to the facade and meets the upper door at deck level.
      const steps = 24, rise = 5.6, run = 14.4, start = -20;
      for (let i = 0; i < steps; i++) {
        const height = rise * (i + 1) / steps;
        const x=start+(i+0.5)*run/steps, width=run/steps+0.012;
        parts.box(0xbcbfbb,x,height/2,12,width,height,3.8);
        W.registerTread('C10',group.position.x+x,group.position.z+12,width,3.8,height);
      }
      for (const z of [10.25, 13.8]) {
        parts.box(edge, start + run / 2, rise / 2 + 0.68, z, Math.hypot(run, rise),
          1.15, 0.28, 0, Math.atan2(rise, run));
      }
      parts.box(panel, 7.5, 5.38, 11.62, 26.2, 0.44, 4.65);
      W.registerTread('C10',group.position.x+7.5,group.position.z+11.62,26.2,4.65,rise,'upper');
      for (const x of [-5.4, 3, 11.6, 20.4]) {
        parts.box(0x838f8c, x, 2.6, 13.1, 0.45, 5.2, 0.45);
      }
      parts.box(dark, 7.5, 6.65, 13.82, 26.2, 0.12, 0.14);
      for (let i = 0; i < 13; i++) {
        parts.box(edge, -5.45 + i * 2.16, 6.09, 13.82, 0.12, 1.15, 0.13);
      }
      glassDoors(parts, -1.2, 5.61, 9.13, 4.45, 3.48,3.76);
      // The two storeys beside the open-air stair form a recessed, finely framed glass lobby.
      for(let j=0;j<10;j++) {
        const x=-4.81+j*2.78;
        if(Math.abs(x+1.2)>2.75) {
          parts.pane(glassTones[(j+3)%6],x,7.94,9.20,2.68,4.37,.09);
          parts.metal(dark,x-1.34,7.94,9.32,.095,4.41,.15);
          parts.metal(dark,x,8.80,9.32,2.67,.09,.17);
        }
        if(Math.abs(x-8.8)>2.85) {
          parts.pane(glassTones[j%6],x,2.73,9.18,2.68,4.95,.09);
          parts.metal(dark,x-1.34,2.73,9.31,.095,4.95,.15);
          parts.metal(edge,x,3.75,9.31,2.68,.085,.17);
        }
      }
      parts.metal(0x53615e,7.40,9.83,10.23,25.85,.23,2.62);
      parts.metal(0xc7c3b2,7.40,9.69,10.21,25.67,.07,2.48);
      parts.metal(edge,7.40,9.88,11.52,25.89,.17,.11);
      parts.metal(dark,-1.20,9.21,9.39,4.61,.29,.24);
      W.fn.addSign(group,'一 号 食 堂　·　2F','DINING HALL ONE',-1.20,9.26,9.54,3.42,.54,
        {bg:'#344e4a',color:'#f4edde',subColor:'#dfd3b9',size:80,glow:.68});
      glassDoors(parts, 8.8, 0.12, 9.16, 4.45, 3.5);
      parts.stone(edge,8.8,0.06,9.71,4.72,0.12,1.04);
      W.registerTread('C10',group.position.x+8.8,group.position.z+9.71,4.72,1.04,0.12,'sill');
      W.addInteract(parts.finish(), '一号食堂', () => AG.UI.showInfo('C10'));
      info('C10', '一号食堂', 'CANTEEN NO. 1', [
        { f: '楼层', t: '校方资料记载为三层餐饮建筑。' },
        { f: '入口', t: '首层玻璃门厅通往一楼。沿冬涟河东岸的两段楼梯上天桥，可过河进入二楼就餐区。' }
      ], '外形参考校方二期单体建筑效果图，餐饮空间按功能示意。');
      prog('C10', 3, 'canteen', {
        1: [['就餐区', 'dinehall', 6], ['供餐窗口', 'canteen', 4], ['后厨', 'store', 3]],
        2: [['就餐区', 'dinehall', 6], ['供餐窗口', 'canteen', 4]],
        3: [['就餐区', 'dinehall', 6], ['供餐窗口', 'canteen', 4]]
      });
    })();

    building({
      x: 9, z: 128, w: 18, d: 12, h: 10, style: 'white', seed: 42, lit: 0.6,
      name: '卫生所', sub: 'CLINIC (C11)', mapColor: '#e6eaee',
      act: () => AG.UI.showInfo('C11'), code: 'C11'
    });
    info('C11', '卫生所', 'CLINIC', [
      { f: '1F', t: '校内门诊与卫生服务' },
      { f: '2F', t: '校内卫生服务配套' }
    ], '位于生活区河道东岸。服务项目和开放时间以校方最新通知为准。');
    prog('C11', 2, 'office', {
      1: [['全科门诊', 'service', 2], ['处置室', 'service', 1], ['药房', 'store', 1], ['挂号', 'service', 1]],
      2: [['观察室', 'service', 2], ['理疗室', 'service', 1], ['后勤 208 / 216', 'office', 1]]
    });

    // C1–C9
    const dorms = [
      { x: -167, z: 134, w: 41, d: 12, n: 1, h: 20.4, floors: 6, court: 3, end: -1 },
      { x: -115, z: 134, w: 40, d: 12, n: 2, h: 21, floors: 6, court: 5, end: 1 },
      { x: -143, z: 176.4, w: 50, d: 17.2, n: 3, h: 20.1, floors: 6, end: -1 },
      { x: -80, z: 176.4, w: 37, d: 17.2, n: 4, h: 39, floors: 12, end: 1 },
      { x: 1, z: 176.4, w: 32, d: 17.2, n: 5, h: 38.4, floors: 12, end: -1 },
      { x: 57, z: 176.4, w: 29, d: 17.2, n: 6, h: 19.8, floors: 6, end: 1 },
      { x: 99, z: 176.4, w: 31, d: 17.2, n: 7, h: 39.6, floors: 12, end: 1 },
      { x: 48, z: 134, w: 36, d: 12, n: 8, h: 20.7, floors: 6, court: 4, end: 1 },
      { x: 96, z: 134, w: 34, d: 12, n: 9, h: 20.1, floors: 6, court: 3, end: -1 }
    ];
    const dormCol = ['#d8cfbb', '#d2c9b5', '#dcd3bf', '#d4cbb7', '#d9d0bc', '#d3cab6', '#dbd2be', '#d7ceba', '#d5ccb8'];
    dorms.forEach((d, i) => {
      const floors = d.floors;
      const tall = floors === 12;
      const fh = d.h / floors;
      // Campus plans show a second parallel wing at four of the south residences.
      const wings = d.court ? [
        { ox: 0, oz: -20, w: d.w - 1, d: 9, h: d.court * fh, storey: fh, roofKit: false },
        { ox: d.end * (d.w / 2 - 3), oz: -10.75, w: 5, d: 9.5, h: fh * (d.court > 3 ? 2 : 1), storey: fh, roofKit: false }
      ] : [];
      const grp = building({
        x: d.x, z: d.z, w: d.w, d: d.d, h: d.h, wings, style: 'dorm', storey:fh, residenceFront: true, seed: 50 + d.n, lit: 0.6,
        name: d.n + ' 号公寓', sub: 'DORMITORY ' + d.n + ' (C' + d.n + ')', mapColor: dormCol[i],
        act: () => AG.UI.showInfo('C' + d.n), code: 'C' + d.n
      });
      AG.campusFacades.balconyGuards(grp,d.w,d.d,floors,d.h);
      const parts = facadeParts(grp);
      const bays = Math.max(5, Math.round(d.w / 4.7));
      const span = (d.w - 3.2) / bays;
      const stone = d.n % 3 === 0 ? 0xc6baa7 : 0xe0d9c7;
      for (const side of [-1, 1]) {
        const face = side * (d.d / 2 + 0.16);
        for (let f = 1; f < floors; f++) {
          const sill = f * fh + 0.48;
          parts.stone(0xd6d2c3, 0, sill - 0.24, face + side * 0.34, d.w, 0.31, 0.95);
          if (tall && f % 3 === 0) {
            // Deep wrap-around bands divide the towers into groups of three storeys.
            parts.metal(0x475656, 0, sill - 0.22, face + side * 0.80, d.w + 0.55, 0.46, 0.17);
            parts.stone(stone, side * (d.w / 2 + 0.19), sill - 0.22, 0, 0.32, 0.46, d.d + 1.8);
          }
          parts.metal(0x9baca9, 0, sill + 0.8, face + side * 0.72, d.w - 1.5, 0.12, 0.11);
          for (let bay = 0; bay < bays; bay++) {
            const x = (bay + 0.5 - bays / 2) * span;
            parts.stone(0xc6c4b9, x - span / 2, sill + 0.4, face + side * 0.55, 0.15, 0.94, 0.49);
            // Some balconies use solid aprons, interleaved with open metal balustrades.
            // The inset drying rails sit under the overhang, behind the railings.
            const framed = tall ? (bay === (d.end>0 ? bays-1 : 0) || (d.n===5 && Math.abs(x)<span)) :
              d.court ? ((bay+d.n)%3===0) : (bay===0 || bay===bays-1);
            if (framed) {
              parts.stone(stone,x,sill+.15,face+side*.72,span-.21,.66,.15);
              parts.metal(0x56635c,x,sill+.496,face+side*.72,span-.18,.05,.18);
            }
            if (f< floors-1 && (bay+f+d.n)%4===0) {
              for (const hand of [-1,1]) parts.metal(0x676e68,x+hand*span*.24,sill+fh-.55,face+side*.47,.045,.49,.055);
              parts.metal(0x969a90,x,sill+fh-.79,face+side*.47,span*.53,.055,.06);
            }
          }
        }
      }
      for (const [index, wing] of wings.entries()) {
        const name = d.n + ' 号公寓';
        W.mapShapes.push({ t: 'rect', x: d.x + wing.ox, z: d.z + wing.oz, w: wing.w, d: wing.d, c: dormCol[i], code: 'C'+d.n, name });
        W.addInteract(grp.children[index + 1].children[0], name, () => AG.UI.showInfo('C' + d.n));
      }
      if (d.court) {
        const length = d.w - 12;
        parts.stone(0xb4aca0, -d.end * 1.6, 0.16, -10.8, length, 0.3, 3.4);
        parts.box(0x799071, -d.end * 1.6, 0.36, -10.8, length - 0.6, 0.19, 2.8);
        W.colliders.push({ x:d.x-d.end*1.6, z:d.z-10.8, hw:length/2, hd:1.7, h:.46 });
        for (const x of [-0.24, 0.24]) {
          parts.box(0x8c7158, x * d.w, 0.5, -13.3, 3.2, 0.21, 0.65);
          for (const offset of [-1.13,1.13]) parts.metal(0x57615d, x*d.w+offset, .21, -13.3, .12, .42, .51);
          W.colliders.push({ x:d.x+x*d.w, z:d.z-13.3, hw:1.6, hd:.325, h:.61 });
        }
        // Low residential wings turn towards the garden, with a recessed drying gallery.
        const back = wings[0];
        for (let level = 1; level < d.court; level++) {
          const y = level * fh;
          parts.stone(stone, 0, y, -15.28, back.w, 0.27, 1.04);
          parts.metal(0x57635e, 0, y + 1.03, -14.82, back.w - .5, .075, .08);
          for (const raise of [.32,.64]) parts.metal(0x77847c, 0,y+raise,-14.82,back.w-.6,.044,.046);
          for (let k = 0; k <= bays; k++) {
            parts.metal(0x707875, (k / bays - .5) * (back.w - .6), y + .55, -14.82, .09, 1.02, .09);
          }
        }
      }
      // A capped pair of piers gives each end a visible profile above the parapet.
      // The end frame stands outside the room windows and leaves the entrance clear.
      const fins = d.n === 3 ? [-1,1] : [d.end];
      for (const end of fins) {
        const ex = end * (d.w / 2 - .24);
        const crown = tall ? (d.n === 5 ? 2.05 : 1.45) : d.court ? 1.15 : .82;
        const front = d.d / 2 + .48;
        for (const side of [-1,1]) {
          parts.stone(stone, ex, (d.h+crown)/2, side * front, .76, d.h+crown, .61);
        }
        parts.stone(stone, ex, d.h+crown-.19, 0, .76, .38, 2*front+.6);
      }
      if (!d.court && !tall) {
        // The long bar has two roof drying terraces. The shorter bar has one.
        for (const frac of d.n===3 ? [-.28,.28] : [-.24]) {
          const cx=frac*d.w, cz=d.d*.29, width=d.n===3 ? 8.6 : 6.4, base=d.h+.69;
          for (const end of [-1,1]) {
            for (const side of [-1,1]) parts.metal(0x66766f,cx+end*width/2,base+1.06,cz+side*.92,.13,2.12,.13);
            parts.metal(0x66766f,cx,base+2.12,cz+end*.92,width+.34,.14,.15);
          }
          for (let q=0;q<=8;q++) parts.box(0xa18a6d,cx+(q/8-.5)*width,base+2.22,cz,.12,.10,2.15);
        }
      }
      // Brick piers and an inset metal fascia frame the open, road-facing lobby.
      const canopyW=Math.min(d.w*.42,15);
      for (const side of [-1,1]) {
        parts.clay(0xa08167,side*(canopyW/2+.45),1.99,d.d/2+.22,.78,3.98,.56);
      }
      parts.metal(0x64736d,0,4.34,d.d/2+2.94,canopyW,.25,.15);
      parts.finish();
      if (tall) {
        const shaft=AG.campusFacades.mesh(5.4,d.h+2.4,5.4,4.9,fh,false,
          fn.facadeMat('white',180+d.n,.24),M.frame);
        shaft.position.x=d.end*(d.w/2-2.45);
        grp.add(shaft);
        U.box(5.8, 0.6, 5.8, M.white, shaft.position.x, d.h + 2.7, 0, grp);
      }
      if (!d.court) W.orientBuilding('C'+d.n,2);
      const form = d.court ? '六层主楼与' + ['三','四','五'][d.court-3] + '层庭院副翼相连' :
        tall ? '十二层塔楼，楼端收进电梯间，每三层设一道深色挑檐。' :
        d.n === 3 ? '六层长条公寓，两端以石材框架收边。' : '六层短板楼，入口面向校内道路。';
      const sharedRooms=[
        ['快递柜','store'], ['共享厨房','canteen'], ['生活用品借还室','store'],
        ['行李寄存室','store'], ['开水间','service'], ['社区会客室','hall'],
        ['共享厨房','canteen'], ['快递柜','store'], ['行李寄存室','store']
      ];
      info('C' + d.n, d.n + ' 号公寓', floors + ' FLOORS' + (tall ? ' · ELEVATOR' : ''), [
        { f: '1F', t: '宿管门厅、洗衣房、独立淋浴隔间、' + sharedRooms[d.n-1][0] },
        { f: '2F–' + floors + 'F', t: '四人寝室，每人一个床位和书桌' }
      ], form);
      prog('C' + d.n, floors, 'dorm', {
        1: residenceGround(sharedRooms[d.n-1])
      }, { rows: 2 });
    });

    // 一站式学生社区综合服务中心（6 号公寓副楼）
    (function z1() {
      building({
        x: 31.5, z: 176, w: 14, d: 8, h: 6.5, style: 'white', seed: 46, lit: 0.62,
        name: '一站式学生社区', sub: 'ONE-STOP STUDENT SERVICE (C6-B)', mapColor: '#e3e7eb',
        act: () => AG.UI.showInfo('Z1'), code: 'Z1', entrance: true
      });
      W.orientBuilding('Z1',2);
      info('Z1', '一站式学生社区综合服务中心', 'ONE-STOP STUDENT SERVICE CENTER', [
        { f: '1F', t: '事务大厅 · 自助服务区（证明打印、校园卡、报修）' },
        { f: '2F', t: '辅导员工作室 · 社团共享空间' }
      ], '位于 6 号学生公寓副楼，勤工助学等岗位招聘也在此举行');
      prog('Z1', 2, 'service', {
        1: [['事务大厅', 'service', 4], ['自助服务区', 'service', 2]],
        2: [['辅导员工作室', 'office', 2], ['社团共享空间', 'office', 3]]
      }, { rows: 1 });
    })();

    (function southParcelStation() {
      const code='EXP2', name='二号门快递站';
      const group=landmark(code,name,'PARCEL STATION · GATE 2',W.gate2Street.parcel.x,W.gate2Street.parcel.z,17,10,4.0,'panel','#cbbaa5');
      const p=facadeParts(group);
      const cream=0xc5b9a4, enamel=0x315652, trim=0x596760, alloy=0xa0a9a2;
      const opening=[[0,.04,2.64,2.28]];
      portalBlock(p.stone,cream,0,1.72,-.12,16.94,3.44,9.72,opening);
      portalBlock(p.stone,0x989789,0,.20,.02,17.12,.36,10.08,opening);
      // Folds and seams catch daylight on the low pitched roof.
      for(const side of [-1,1]){
        p.metal(0x717f7b,0,3.79,side*2.55,17.54,.16,5.2,side*.115);
        for(let x=-8.5;x<=8.5;x+=.69)p.metal(alloy,x,3.89,side*2.55,.037,.052,5.2,side*.115);
        p.metal(trim,0,3.47,side*5.14,17.58,.20,.13);
      }
      p.metal(alloy,0,4.10,0,17.6,.11,.19);
      p.metal(enamel,0,3.43,5.27,17.20,.80,.18);
      addSign(group,name,'寄件  /  取件',0,3.43,5.373,7.6,.72,{size:113,subSize:27,color:'#f6f1dd',glow:.55});
      p.metal(enamel,-8.54,3.10,0,.12,.73,9.94);
      addSign(group,'校园快递','PARCEL STATION',-8.612,3.12,.02,6.1,.59,{ry:-Math.PI/2,size:96,color:'#f6f1dd',glow:.45});
      // Rack shutters and glazed collection windows flank the central entrance.
      for(const side of [-1,1]){
        const x=side*4.75;
        p.pane(0x78928c,x,1.55,4.89,6.36,2.36,.19);
        p.metal(trim,x,.45,5.045,6.50,.11,.16);
        p.metal(trim,x,2.67,5.045,6.50,.10,.16);
        for(let j=-2;j<=2;j++)p.metal(trim,x+j*1.49,1.55,5.00,.076,2.27,.16);
        p.metal(alloy,x,1.81,5.02,6.28,.045,.14);
        // Short flat canopy with fascia and two brackets over each bank.
        p.metal(0x667872,x,2.74,5.70,6.30,.13,1.65,-.06);
        p.metal(0xc0bba6,x,2.72,6.53,6.32,.11,.08);
        for (const u of [-2.48,2.48])p.metal(alloy,x+u,2.53,5.45,.065,.075,1.10,-.36);
      }
      // Numbered pick-up shelves fill one service window under the awning.
      p.box(0x364a45,4.90,1.47,5.07,5.55,1.95,.16);
      for(const h of [.60,1.12,1.68,2.24]){
        p.metal(0xa0a798,4.9,h,5.29,5.50,.055,.44);
      }
      const paper=[0xb79a76,0xb89d82,0xa78761,0xccae8b];
      for(let row=0;row<3;row++)for(let j=0;j<5;j++){
        if((row+j)%5===3)continue;
        const x=2.76+j*.98,z=5.30,h=.62+row*.55,boxH=.26+((row*3+j)%3)*.058;
        const width=.54+((row+j)%3)*.11;
        p.box(paper[(row+j)%4],x,h+boxH/2,z,width,boxH,.34);
        p.box(0xd5b894,x+.07,h+boxH/2,z+.173,.063,boxH,.007);
        p.box(0xe9e5d8,x-width*.23,h+boxH*.5,z+.176,.14,.092,.008);
      }
      for(const x of [2.12,4.89,7.68])p.metal(0x546458,x,1.41,5.51,.052,1.71,.05);
      glassDoors(p,0,.04,4.99,2.50,2.52);
      // Parcel lockers, labels and the recessed touch panel remain visible from the path.
      for(let col=0;col<6;col++){
        const z=-3.85+col*1.20;
        for(let row=0;row<4;row++){
          const y=.50+row*.51,screen=col===3&&row===2;
          p.metal(screen?0x294748:(col%2?0xabaf9f:0xbac0aa),-8.65,y,z,.24,.482,1.15);
          p.box(0x786e5d,-8.786,y+.10,z+.31,.02,.062,.155);
        }
      }
      W.addInteract(p.finish(),name,()=>AG.UI.showInfo(code));
      W.orientBuilding(code,1);
      info(code,name,'PARCEL STATION · GATE 2',[{f:'1F',t:'取件货架、寄件台、自助取件柜'}],
        '位于二号门道路西侧，东向取件门厅接候取区和西侧人行道，沿路向南可到二号门。');
      prog(code,1,'service',{1:[['取件货架','store',2],['寄件柜台','service',1],['智能柜','store',1]]},{rows:1,open:true});
    })();

    /* ================= 三期工程（2023–2026） ================= */
    (function a9() {
      const x = -168, z = -38;
      const grp = new THREE.Group();
      grp.position.set(x, 0, z);
      scene.add(grp);
      W.bld.A9 = { code: 'A9', x, z, w: 44, d: 75, h: 29, group: grp, style: 'panel' };
      const parts = facadeParts(grp);
      const stone=0xd7d4ca, granite=0xbab9af, graphite=0x394146, glass=0x485961, red=0x832c2d;
      const footprint=(lx,lz,w,d,h)=>W.colliders.push({x:x+lx,z:z+lz,hw:w/2,hd:d/2,h,code:'A9'});
      const plan=(lx,lz,w,d)=>W.mapShapes.push({t:'rect',x:x+lx,z:z+lz,w,d,c:'#b6bdab',name:'电力科技大楼'});

      // On the two street elevations the lamps are recessed in the slab edges.
      // The panels and stone below get a local wash rather than emitting uniformly.
      const batches=new Map();
      function illuminated(name,color,emissive,peak,map) {
        const material=new THREE.MeshStandardMaterial({name,color,emissive,emissiveIntensity:0,
          roughness:.70,metalness:.04,emissiveMap:map||null});
        W.addNightMaterial(material,peak,0);
        batches.set(material,[]);
        return material;
      }
      function member(material,lx,y,lz,w,h,d){
        batches.get(material).push([lx,y,lz,w,h,d]);
      }
      const finWash=U.tex(96,128,(c,w,h)=>{
        const g=c.createLinearGradient(0,0,0,h);
        g.addColorStop(0,'#140e0e');g.addColorStop(.55,'#332124');
        g.addColorStop(.85,'#96706d');g.addColorStop(1,'#f8d3c2');
        c.fillStyle=g;c.fillRect(0,0,w,h);
      });
      const uplight=U.tex(96,160,(c,w,h)=>{
        c.fillStyle='#1c1a19';c.fillRect(0,0,w,h);
        c.save();c.translate(w*.5,h);c.scale(w*.72,h*1.12);
        const g=c.createRadialGradient(0,0,.015,0,0,1);
        g.addColorStop(0,'#feead4');g.addColorStop(.24,'#b5a38e');g.addColorStop(.55,'#615b52');g.addColorStop(1,'#171717');
        c.fillStyle=g;c.fillRect(-1,-1.1,2,1.1);c.restore();
      });
      const stoneCourses=U.tex(96,160,(c,w,h)=>{
        c.fillStyle='#e4e0d7';c.fillRect(0,0,w,h);
        const r=U.rng(903);for(let i=0;i<3700;i++){
          c.fillStyle=r()>.54?'rgba(77,72,60,.095)':'rgba(255,253,245,.26)';
          c.fillRect(r()*w,r()*h,1+r()*1.2,.65);
        }
        c.fillStyle='#afa99e';
        for(let j=23;j<h;j+=25)c.fillRect(0,j,w,.8);
        for(let i=0;i<4;i++)c.fillRect(12+24*i,0,.65,h);
      });
      const trim=illuminated('科技楼 · 线性檐灯',0xe1dac8,0xffe2ae,1.9);
      const ceilingWash=U.tex(96,96,(c,w,h)=>{
        c.fillStyle='#77736d';c.fillRect(0,0,w,h);
        const g=c.createLinearGradient(0,0,w,0);
        g.addColorStop(0,'#bbb7af');g.addColorStop(.18,'#fff9eb');g.addColorStop(.71,'#d0cabe');g.addColorStop(1,'#a29989');
        c.fillStyle=g;c.fillRect(0,0,w,h);
      });
      function labWindow(style){
        return U.tex(160,110,(c,w,h)=>{
          const g=c.createLinearGradient(0,0,0,h);
          g.addColorStop(0,'#747d7b');g.addColorStop(.24,'#bfc9c1');g.addColorStop(.74,'#9ca5a0');g.addColorStop(1,'#586060');
          c.fillStyle=g;c.fillRect(0,0,w,h);
          const polygon=(points,tone)=>{
            c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
            c.fillStyle=tone;c.closePath();c.fill();
          };
          polygon([[0,0],[w,0],[w-17,32],[22,32]],'#8c9996');
          polygon([[0,0],[22,32],[22,84],[0,h]],'#586461');
          polygon([[w,0],[w-17,32],[w-17,84],[w,h]],'#666d69');
          polygon([[0,h],[22,84],[w-17,84],[w,h]],'#68706a');
          c.fillStyle='#e8f2e5';c.fillRect(23,12,49,2);c.fillRect(90,12,41,2);c.fillRect(47,25,53,1);
          if(style===1){
            c.fillStyle='#b2ad9d';c.fillRect(0,0,w,61);
            c.fillStyle='rgba(70,75,65,.24)';for(let y=3;y<60;y+=4)c.fillRect(0,y,w,1);
            c.fillStyle='#73766c';c.fillRect(0,61,w,2);
          }else{
            const desk=style?22:51;
            c.fillStyle='#738079';c.fillRect(93,37,34,28);
            c.fillStyle='#66706a';c.fillRect(desk,78,65,4);c.fillRect(desk+6,82,2,13);c.fillRect(desk+57,82,2,13);
            c.fillStyle='#56605e';c.fillRect(desk+13,62,19,13);c.fillRect(desk+21,72,2,6);
          }
          c.fillStyle='#424c4a';c.fillRect(53,0,2.4,h);c.fillRect(107,0,2.4,h);
        });
      }
      const soffit=illuminated('科技楼 · 反射顶棚',0xd8d5cc,0xffe6bf,.76,ceilingWash);
      const fins=illuminated('科技楼 · 赤陶红遮阳板',red,0xff6850,1.03,finWash);
      const columns=illuminated('科技楼 · 洗墙石材',0xd0c9bd,0xffe4ba,.91,uplight);
      columns.map=stoneCourses;
      const spandrel=illuminated('科技楼 · 檐上传光石墙',0xcdc9be,0xffe5c1,.36,uplight);
      spandrel.map=stoneCourses;
      const towerPanel=illuminated('科技楼 · 塔冠浅石幕墙',0xe4d8bf,0xffdbac,.70,ceilingWash);
      towerPanel.map=stoneCourses;
      const coated=U.tex(128,256,(c,w,h)=>{
        c.fillStyle='#eee9e6';c.fillRect(0,0,w,h);
        for(let j=1;j<5;j++){
          c.fillStyle='#c1b8b3';c.fillRect(0,j*h/5,w,.8);
          c.fillStyle='#f8f3ee';c.fillRect(0,j*h/5+.9,w,.5);
        }
        c.fillStyle='#d4cbc6';c.fillRect(w*.5,0,.65,h);
      });
      const portalCladding=illuminated('科技楼 · 朱红门套内反光',0x9e3638,0xc54e41,.26,ceilingWash);
      portalCladding.map=coated;
      const windowLights=[[0x819097,0xdeedf3,.66],[0x8a887c,0xf2ddc0,.37],[0x6f7e81,0xcddee1,.41]]
        .map(([color,light,power],i)=>{
          const tex=labWindow(i);
          const mat=illuminated('科技楼 · 实验室内窗 '+(i+1),color,light,power,tex);
          mat.map=tex;return mat;
        });
      const office=windowLights[0];
      const entry=illuminated('科技楼 · 门厅灯槽',0xe5e2d3,0xffefd5,2.4);
      const poolMap=U.tex(96,96,(c,w,h)=>{
        const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
        g.addColorStop(0,'#eee0cc');g.addColorStop(.44,'#a39886');g.addColorStop(1,'#000');
        c.fillStyle=g;c.fillRect(0,0,w,h);
      });
      const pavementLight=illuminated('科技楼 · 铺地上的柱灯余光',0x000000,0xffddab,.24,poolMap);
      pavementLight.transparent=true;pavementLight.blending=THREE.AdditiveBlending;pavementLight.depthWrite=false;
      pavementLight.alphaMap=poolMap;pavementLight.roughness=1.0;pavementLight.metalness=0;

      // Tall laboratory bars step up behind the lower, continuous street facade.
      for(const [index,lz] of [-31,-7,16].entries()){
        const top=[26.6,29,27.9][index], towerW=34.6, depth=9.6;
        parts.stone(stone,0,top/2,lz,towerW,top,depth);
        footprint(0,lz,towerW,depth,top);plan(0,lz,towerW,depth);
        parts.box(0x95a084,0,top+.08,lz,towerW-1.05,.23,depth-.85);
        for(const side of [-1,1]) {
          const tz=lz+side*(depth/2+.06);
          parts.pane(glass,0,top*.51,tz,towerW-1.32,top-.98,.17);
          for(let floor=1;floor<8;floor++) {
            const py=floor*3.48;
            if(py>top-1)break;
            parts.stone(stone,0,py,tz+side*.16,towerW-.54,.48,.42);
          }
          for(let bay=-7;bay<=7;bay++){
            parts.metal(0x929590,bay*2.12,top*.51,tz+side*.19,.14,top-.95,.29);
            for(let level=5;level<8;level++)if((index*5+bay+level*3+18)%7===0 && level*3.48+2.4<top)
              member(office,bay*2.12+.50,level*3.48+1.55,tz+side*.115,.81,1.93,.045);
          }
          const tx=side*(towerW/2+.08);
          // In the shaded ground arcade the glazed laboratory ends sit behind
          // stone reveals. Their tall transoms frame the view through the court.
          parts.metal(0x353d3d,tx,3.02,lz,.18,5.92,depth-.40);
          for(let j=-2;j<=2;j++){
            const pz=lz+j*1.71;
            parts.pane(0x46564f,tx+side*.14,2.93,pz,.14,5.65,1.56);
            if((index+j+4)%4===0)member(office,tx+side*.224,3.12,pz,.035,4.88,1.24);
            parts.metal(0x66706c,tx+side*.21,2.95,pz-.76,.18,5.82,.075);
          }
          parts.metal(graphite,tx+side*.23,3.65,lz,.18,.12,depth-.27);
          for(const end of [-1,1])member(columns,tx+side*.21,3.0,lz+end*4.56,.42,5.96,.34);
          const lower=15.73, height=top-lower, mid=(top+lower)/2;
          // Projecting stone blade, recessed orange service strip and a dark
          // window stack share the end wall of each of the transverse bars.
          const glazingZ=lz+2.38, slotZ=lz-.42;
          parts.metal(0x313738,tx,mid,lz,.24,height,depth);
          member(towerPanel,tx+side*.28,mid,lz-3.08,.57,height,3.45);
          member(towerPanel,tx+side*.22,mid,lz+4.68,.44,height,.27);
          member(towerPanel,tx+side*.22,mid,lz+.17,.44,height,.27);
          for(let floor=0;floor<4;floor++){
            const fh=height/4,py=lower+(floor+.5)*fh;
            parts.pane(0x263540,tx+side*.16,py,glazingZ,.12,fh-.32,4.14);
            member(towerPanel,tx+side*.23,py+fh/2-.10,glazingZ,.48,.25,4.45);
            for(let j=-2;j<=2;j++)parts.metal(0x667177,tx+side*.24,py,glazingZ+j*.66,.09,fh-.25,.045);
            parts.clay(0xa1482f,tx+side*.08,py,slotZ-.46,.13,fh-.38,.46);
            if((index+floor)%3!==1)member(office,tx+side*.078,py,slotZ+.07,.09,fh-.51,.47);
            parts.metal(graphite,tx+side*.21,py-fh/2+.19,slotZ,.40,.24,1.17);
          }
          member(trim,0,top+.19,lz+side*(depth/2),towerW+.27,.075,.11);
          member(trim,tx,top+.19,lz,.09,.075,depth);
          parts.metal(graphite,0,top+.06,lz+side*(depth/2),towerW+.30,.20,.21);
          // Fine horizontal lines remain readable against the night sky.
          for(const railY of [top+.62,top+1.01]){
            parts.metal(0x9c9d94,0,railY,lz+side*4.56,towerW-.52,.065,.063);
            parts.metal(0x9c9d94,side*17.0,railY,lz,.063,.065,9.14);
          }
          for(let j=-7;j<=7;j++)parts.metal(0x8c928e,j*2.30,top+.59,lz+side*4.56,.057,.86,.057);
          for(let j=-2;j<=2;j++)parts.metal(0x8c928e,side*17,top+.59,lz+j*2.18,.057,.86,.057);
        }
      }

      // The street-level gallery is open between the laboratory cores and piers.
      // Ground colliders follow each pier, lobby and core independently of the slab above.
      for(const side of [-1,1]){
        parts.stone(stone,side*16.90,10.78,-.1,6.19,9.4,71.9);
        plan(side*17.4,-.2,7.2,73);
        parts.stone(stone,0,10.78,side*32.1,36.7,9.4,7.55);
        plan(0,side*32.1,40.8,8.1);
      }
      parts.box(0x89977c,0,13.74,27.2,30,.35,8.5);
      for(const lx of [-9.9,8.2]){
        parts.stone(granite,lx,14.04,27.4,3.6,.52,1.7);
        parts.box(0x71815d,lx,14.39,27.4,3.19,.26,1.32);
      }

      // Local u follows the facade, v measures distance outward from the glazing.
      for(const long of [true,false])for(const side of [-1,1]){
        const half=long?36.35:20.05, wall=long?20.08:36.00;
        const at=(fn,u,y,v,w,h,d,...tail)=>{
          const out=side*(wall+v);
          if(long)fn(out,y,u,d,h,w,...tail);
          else fn(u,y,out,w,h,d,...tail);
        };
        const solid=(finish,color,...coords)=>at(parts[finish].bind(null,color),...coords);
        const lamp=(mat,...coords)=>at(member.bind(null,mat),...coords);
        const edge=side*(wall+.55);
        scene.add(W.fn.groundPlane(long?6.7:half*2+6.7,long?half*2+6.7:6.7,
          M.path,x+(long?edge:0),z+(long?0:edge),long?.048:.047));
        solid('metal',0x555b55,0,.067,3.62,half*2,.026,.12);
        // End pieces cap the long faces flush, including the inside and outside
        // edges of each overhang. Their undersides meet on a single seam.
        const bandLength=(offset,depth)=>2*(long?36.0+offset-depth/2:20.08+offset+depth/2);
        // A glazed ribbon storey is sandwiched between two projecting soffits.
        for(const [y,projection] of [[6.1,1.23],[9.54,1.52],[15.50,1.58]]){
          solid('metal',graphite,0,y,.25,bandLength(.25,2*projection),.42,2*projection);
          lamp(soffit,0,y-.25,.41,bandLength(.41,2*projection-.17),.085,2*projection-.17);
          lamp(trim,0,y-.145,projection+.21,bandLength(projection+.21,.082),.085,.082);
        }
        solid('pane',glass,0,7.84,.10,half*2-.4,2.83,.21);
        solid('pane',0x444c4e,0,12.53,.10,half*2-.4,5.32,.21);
        const bays=long?29:17, pitch=half*2/bays;
        for(let i=0;i<bays;i++){
          const u=-half+(i+.5)*pitch;
          solid('metal',graphite,u-pitch*.5,7.83,.25,.085,2.89,.15);
          solid('metal',graphite,u-pitch*.5,12.52,.25,.092,5.39,.16);
          if((i+side+3)%6<3)lamp(windowLights[(i+2)%3],u,8.13,.23,pitch-.22,1.66,.045);
          if((i+side+5)%7<4)lamp(windowLights[(i+1)%3],u,12.28,.23,pitch-.19,1.80,.045);
          solid('metal',0x5d6669,u,7.83,.26,.048,2.85,.084);
          solid('metal',0x525c5e,u,12.52,.26,.056,5.37,.12);
          // Red fins occur in groups between projecting pale end bays.
          const endBay=Math.abs(u)>half-4.75;
          const breakBay=long && (Math.abs(u+18.4)<3.95 || Math.abs(u-24.7)<2.55);
          if(!endBay&&!breakBay){
            // Folded sections have a dark return and a bright narrow outer nose.
            // The upper storey repeats the lower sash behind the two-storey fins.
            solid('metal',0x442324,u+.22,12.54,.89,.15,5.43,1.70);
            lamp(fins,u+.09,12.53,.97,.16,5.53,1.82);
            solid('clay',0xa34a3d,u+.11,12.53,1.89,.25,5.51,.13);
            solid('clay',0x8d4036,u+pitch*.46,12.74,.36,pitch-.20,.22,.27);
            if((i+3)%5===1)lamp(office,u+pitch*.49,14.10,.23,pitch-.35,1.47,.047);
          }
          if(endBay||breakBay)
            lamp(spandrel,u,12.55,.54,pitch-.025,5.47,.71);
        }
        solid('metal',graphite,0,8.49,.26,2*half-.35,.105,.16);
        solid('metal',graphite,0,12.81,.26,2*half-.36,.13,.16);
        solid('metal',graphite,0,14.12,.26,2*half-.36,.10,.16);
        solid('stone',stone,0,15.94,-.22,bandLength(-.22,2.09),.47,2.09);
        solid('metal',graphite,0,16.20,-.22,bandLength(-.22,2.18),.08,2.18);
        for(const h of [16.65,17.04])solid('metal',0xa4a59c,0,h,.78,2*half,.059,.073);
        for(let i=0;i<=bays;i++)
          solid('metal',0x8f9995,-half+i*pitch,16.64,.78,.059,.86,.065);

        // The red portal in the photograph has a projecting hood and a fine white return.
        const portal=long?-18.4:0, portalW=long?9.55:8.70;
        for(const edge of [-1,1]){
          const u=portal+edge*(portalW/2);
          lamp(portalCladding,u,3.29,.24,.66,6.5,3.43);
          for(const depth of [1.42,1.83])lamp(entry,u-edge*.34,3.23,depth,.05,6.25,.05);
          const pier=side*(wall+.24);
          footprint(long?pier:u,long?u:pier,long?3.43:.66,long?.66:3.43,6.55);
        }
        lamp(portalCladding,portal,6.45,.52,portalW+.64,.90,3.94);
        for(const depth of [1.42,1.83])lamp(entry,portal,5.988,depth,portalW-.64,.046,.06);
        if(long){
          lamp(portalCladding,portal,10.31,1.17,portalW-.8,1.14,2.52);
          lamp(trim,portal,10.92,2.38,portalW-.63,.065,.12);
          // Recessed glazed lobby on the side portal, leaving the main axial
          // opening between the two taller bars entirely open on both sides.
          solid('pane',0x445354,portal,2.75,-2.58,portalW-.53,5.42,.22);
          for(let j=-2;j<=2;j++){
            const u=portal+j*1.77;
            if(j!==1)lamp(office,u,2.56,-2.435,1.55,4.42,.04);
            solid('metal',graphite,u-.85,2.73,-2.38,.080,5.42,.20);
          }
          solid('metal',graphite,portal,3.60,-2.35,portalW-.48,.12,.20);
          footprint(side*(wall-2.58),portal,.22,portalW-.53,5.45);
          for(const u of [-1.25,10.0]){
            lamp(columns,u,3.0,-6.10,.85,5.95,.94);
            solid('stone',granite,u,.22,-6.10,1.03,.38,1.08);
            footprint(side*(wall-6.10),u,1.08,1.03,6.02);
          }
          lamp(soffit,3.80,6.045,-2.90,10.5,.12,6.41);
          for(const u of [-1.15,8.75])lamp(trim,u,5.965,-2.9,.065,.042,6.20);
        }

        const piers=long?[-32,-26,-10,-1.25,10,19,26,33]:[-16.7,-10.5,10.5,16.7];
        for(const u of piers){
          lamp(columns,u,3.04,-.08,1.0,5.98,1.44);
          solid('stone',granite,u,.21,-.08,1.06,.36,1.49);
          lamp(entry,u,.118,.82,.115,.075,.115);
          lamp(pavementLight,u,.097,.34,2.54,.008,3.5);
          const lx=long?side*(wall-.08):u,lz=long?u:side*(wall-.08);
          footprint(lx,lz,long?1.44:1,long?1:1.44,6.02);
        }
      }

      // A recessed glazed lobby, in exactly the first-floor pedestrian approach.
      const axialDoor=[[0,0,2.69,2.29]];
      portalBlock(parts.stone,granite,0,2.85,29.54,13.85,5.70,4.22,axialDoor);
      footprint(0,29.54,13.85,4.22,5.70);
      portalBlock(parts.pane,0x617676,0,2.71,31.71,13.44,5.30,.15,axialDoor);
      for(let i=-3;i<=3;i++)if(i)parts.metal(graphite,i*1.91,2.72,31.85,.09,5.38,.16);
      parts.metal(graphite,0,3.26,31.84,13.55,.10,.16);
      member(office,0,4.11,31.76,3.54,1.28,.1);
      member(entry,0,5.53,32.01,6.12,.085,.075);

      // The east walk runs from the red side portal past the transverse
      // courtyard. Its striped stone courses, continuous dark drain and
      // underlit planter coping are visible from pedestrian height.
      const court=new THREE.Group();
      court.name='科技楼东侧步庭';court.position.set(x,0,z);scene.add(court);
      const furniture=facadeParts(court);
      const courtObstacle=(kind,lx,lz,w,d,h)=>W.colliders.push({
        code:'A9-COURT',kind,x:x+lx,z:z+lz,hw:w/2,hd:d/2,h});
      const pavingMap=U.tex(512,512,(c,w,h)=>{
        const rand=U.rng(731);
        c.fillStyle='#8a8379';c.fillRect(0,0,w,h);
        const tones=['#c4bcae','#a9a292','#cbc2b5','#8f8a80','#c7beb2','#a7a293','#c8bfb4','#999487'];
        for(let j=0;j<8;j++){
          const offset=(j%2)*32;
          for(let i=-1;i<8;i++){
            const xx=i*64+offset, yy=j*64;
            c.fillStyle=tones[j];c.fillRect(xx+1,yy+1,63,63);
            c.fillStyle=rand()>.5?'rgba(255,255,250,.065)':'rgba(41,35,31,.045)';
            c.fillRect(xx+1,yy+1,63,63);
          }
        }
        for(let n=0;n<26000;n++){
          c.fillStyle=rand()>.53?'rgba(58,50,39,.13)':'rgba(255,255,248,.18)';
          c.fillRect(rand()*w,rand()*h,rand()*1.8+.4,.6+rand());
        }
      },{repeat:[1,16]});
      const striped=W.addNightMaterial(new THREE.MeshStandardMaterial({name:'科技楼 · 交替石带',
        map:pavingMap,bumpMap:pavingMap,bumpScale:.019,roughness:.82,emissive:0xc8b79a,emissiveMap:pavingMap}),.18);
      W.outdoorSurfaces.set(striped,'paving');
      const paving=(lx,lz,w,d,mat,y)=>court.add(fn.groundPlane(w,d,mat,lx,lz,y));
      paving(24.59,0,12.45,74,M.plaza,.066);
      paving(26.96,0,7.56,72,striped,.081);
      paving(1.4,4.09,47.0,7.70,M.plaza,.073);
      // Darker runner and thin border return at either end of the open breezeway.
      furniture.stone(0x807b72,-.25,.085,4.09,46.87,.023,3.30);
      for(const shoulder of [-1,1])
        furniture.stone(0xb9b19e,-.25,.091,4.09+shoulder*1.70,46.87,.017,.085);
      const grateMap=U.tex(80,256,(c,w,h)=>{
        c.fillStyle='#393e3c';c.fillRect(0,0,w,h);
        for(const side of [0,1]){
          c.strokeStyle='#9a9d91';c.lineWidth=3;c.beginPath();
          for(let j=-2;j<=h+2;j++){
            const xx=w*.5+(side?1:-1)*w*.36*Math.sin(2*Math.PI*j/64);
            if(j===-2)c.moveTo(xx,j);else c.lineTo(xx,j);
          }c.stroke();
        }
        c.strokeStyle='#727972';c.lineWidth=3;c.strokeRect(2,2,w-4,h-4);
      },{repeat:[1,74]});
      const grate=W.addNightMaterial(new THREE.MeshStandardMaterial({map:grateMap,metalness:.38,
        roughness:.46,emissiveMap:grateMap,emissive:0xb3b6aa}),.23);
      W.outdoorSurfaces.set(grate,'paving');
      paving(23.03,0,.245,71.9,grate,.087);
      for(const lateral of [22.87,23.19])furniture.metal(0x878781,lateral,.084,0,.048,.022,72);
      W.walkSegments.push({x1:x-23.2,z1:z+4.09,x2:x+27.5,z2:z+4.09,width:3.28,kind:'passage'});
      W.walkSegments.push({x1:x-23.2,z1:z+4.09,x2:-192.3,z2:z+4.09,width:2.2,kind:'passage'});
      paving(-23.8,4.09,2.3,3.0,M.plaza,.062);

      const coping=U.mat.metal(0xbeb5a1,.89,.02);
      const recess=U.mat.metal(0x736b5e,.88,.02);
      const curbLight=W.addNightMaterial(new THREE.MeshStandardMaterial({color:0xcbb38c,emissive:0xffce88,
        roughness:.63}),2.65);
      const glowMap=U.tex(128,8,(c,w,h)=>{
        const gradient=c.createLinearGradient(0,0,w,0);
        gradient.addColorStop(0,'#000');gradient.addColorStop(.34,'#18110c');
        gradient.addColorStop(.78,'#9c714d');gradient.addColorStop(1,'#f0bc83');
        c.fillStyle=gradient;c.fillRect(0,0,w,h);
      });
      // The reflected strip uses the same day/night dimmer as the lanterns.
      const glowFloor=new THREE.MeshStandardMaterial({color:0x000000,emissive:0xffdbaf,emissiveMap:glowMap,
        transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,roughness:1});
      W.addNightMaterial(glowFloor,.55);
      const bedLayer=(cx,cz,w,d,cut,y0,height,mat)=>{
        const shape=new THREE.Shape();
        const hw=w/2,hd=d/2;
        const rim=[[-hw+cut,-hd],[hw-cut,-hd],[hw,-hd+cut],[hw,hd-cut],
          [hw-cut,hd],[-hw+cut,hd],[-hw,hd-cut],[-hw,-hd+cut]];
        rim.forEach(([px,pz],i)=>i?shape.lineTo(px,-pz):shape.moveTo(px,-pz));
        shape.closePath();
        const geo=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,curveSegments:1});
        geo.rotateX(-Math.PI/2);
        const mesh=new THREE.Mesh(geo,mat);mesh.position.set(cx,y0,cz);
        mesh.castShadow=mat!==curbLight;mesh.receiveShadow=true;court.add(mesh);
      };
      const bushes=[],limbs=[];
      const rand=U.rng(6139),up=new THREE.Vector3(0,1,0);
      const limb=(a,b,r,c)=>limbs.push({a,b,r,c});
      function youngTree(tx,tz,height){
        const treeBase=new THREE.Vector3(tx,.40,tz),axis=new THREE.Vector3(tx+.12,height,tz+.1);
        limb(treeBase,axis,.104,0x6d6659);
        for(let i=0;i<11;i++){
          const t=.32+i*.051,angle=i*2.4+tx,spread=(1.16-i*.057)*(.80+rand()*.30);
          const a=treeBase.clone().lerp(axis,t),b=a.clone().add(new THREE.Vector3(Math.cos(angle)*spread,.65+rand()*.56,Math.sin(angle)*spread));
          const twig=b.clone().add(new THREE.Vector3(.36*Math.cos(angle+.8),.58+rand()*.32,.36*Math.sin(angle+.8)));
          limb(a,b,.046-i*.0024,0x736c60);limb(b,twig,.021,0x807563);
          limb(b.clone().lerp(a,.26),b.clone().add(new THREE.Vector3(.34*Math.cos(angle-1),.38,.34*Math.sin(angle-1))),.017,0x847865);
        }
        for(let j=0;j<3;j++){
          const angle=j*2.094+.17;
          limb(new THREE.Vector3(tx+.73*Math.cos(angle),.40,tz+.73*Math.sin(angle)),
            treeBase.clone().lerp(axis,.31),.039,0x83816c);
        }
      }
      function planter(cx,cz,w,d,treeCount){
        const cut=Math.min(.66,w*.21);
        bedLayer(cx,cz,w-.12,d-.12,cut,.083,.12,recess);
        bedLayer(cx,cz,w-.06,d-.06,cut,.203,.046,curbLight);
        bedLayer(cx,cz,w,d,cut,.249,.22,coping);
        bedLayer(cx,cz,w-.32,d-.32,cut-.06,.469,.032,M.lawn);
        courtObstacle('planter',cx,cz,w,d,.50);
        if(cx>25){
          paving(cx-w/2-.64,cz,1.31,d-.90,glowFloor,.094);
        }
        const rows=Math.max(2,Math.round(d/1.12));
        for(let i=0;i<rows;i++)for(let j=0;j<2;j++){
          bushes.push([cx+(j?1:-1)*w*.20+(rand()-.5)*.24,cz+(i+.48+rand()*.10)*((d-.9)/rows)-(d-.9)/2,
            .49+rand()*.25,.22+rand()*.17,.53+rand()*.17]);
        }
        for(let i=0;i<treeCount;i++)youngTree(cx,cz+d*((i+.5)/treeCount-.5),4.4+rand()*.65);
      }
      planter(31.0,-21.0,1.48,24.20,3);
      planter(32.04,20.9,2.78,24.00,3);
      for(const lx of [-10.6,10.6])for(const lz of [-.24,9.17])planter(lx,lz,6.15,1.45,0);
      const transform=new THREE.Object3D(),tint=new THREE.Color();
      const branchColour=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.91});
      const twigs=new THREE.InstancedMesh(new THREE.CylinderGeometry(.42,1,1,6),branchColour,limbs.length);
      limbs.forEach(({a,b,r,c},i)=>{
        const delta=b.clone().sub(a);transform.position.copy(a).lerp(b,.5);
        transform.scale.set(r,delta.length(),r);transform.quaternion.setFromUnitVectors(up,delta.normalize());
        transform.updateMatrix();twigs.setMatrixAt(i,transform.matrix);twigs.setColorAt(i,tint.setHex(c));
      });
      twigs.castShadow=twigs.receiveShadow=true;court.add(twigs);
      const shrubs=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),M.lawn,bushes.length);
      bushes.forEach(([bx,bz,w,h,d],i)=>{
        transform.position.set(bx,.48+h*.38,bz);transform.rotation.set(0,rand()*6,0);
        transform.scale.set(w,h,d);transform.updateMatrix();shrubs.setMatrixAt(i,transform.matrix);
        shrubs.setColorAt(i,tint.setRGB(.59+rand()*.25,.66+rand()*.28,.42+rand()*.20));
      });
      shrubs.castShadow=shrubs.receiveShadow=true;court.add(shrubs);

      for(const [bx,bz] of [[29.73,-9.55],[29.73,9.75],[22.2,-33],[22.2,31.5]]){
        furniture.metal(0x59574d,bx,.28,bz,.30,.42,.32);
        U.box(.25,1.17,.25,curbLight,bx,1.06,bz,court);
        furniture.metal(0x827d72,bx,1.682,bz,.31,.072,.32);
        for(const sx of [-1,1])furniture.metal(0x58584f,bx+sx*.128,1.04,bz,.028,1.2,.29);
        courtObstacle('lantern',bx,bz,.32,.32,1.73);
        W.walkLanterns.push([x+bx,z+bz]);
      }
      furniture.metal(0x34453f,28.85,1.01,7.11,.24,1.88,.69);
      courtObstacle('directory',28.85,7.11,.24,.69,1.99);
      const directory=U.tex(192,384,(c,w,h)=>{
        c.fillStyle='#233a36';c.fillRect(0,0,w,h);
        c.fillStyle='#dbdfc8';c.font='bold 24px sans-serif';c.fillText('电力科技大楼',16,52);
        c.font='12px sans-serif';c.fillStyle='#b3c5b9';c.fillText('POWER TECHNOLOGY',17,75);
        c.fillRect(17,105,156,2);
        c.fillStyle='#f4f1dd';c.font='bold 32px sans-serif';c.fillText('↑',16,156);
        c.font='20px sans-serif';c.fillText('楼间通廊',17,187);
        c.font='bold 32px sans-serif';c.fillText('←',16,257);
        c.font='20px sans-serif';c.fillText('主门厅',17,288);
      });
      const directionMat=W.addNightMaterial(new THREE.MeshStandardMaterial({map:directory,emissive:0xdcf1e7,
        emissiveMap:directory,roughness:.59}),.69);
      for(const side of [-1,1]){
        const face=new THREE.Mesh(new THREE.PlaneGeometry(.65,1.66),directionMat);
        face.rotation.y=side*Math.PI/2;face.position.set(28.85+side*.124,1.03,7.11);court.add(face);
      }
      furniture.finish();
      for(const [material,list] of batches){
        const mesh=new THREE.InstancedMesh(unitBox,material,list.length);
        const transform=new THREE.Object3D();
        list.forEach(([lx,y,lz,w,h,d],i)=>{
          transform.position.set(lx,y,lz);transform.scale.set(w,h,d);transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);
        });
        mesh.castShadow=material===columns||material===fins;
        mesh.receiveShadow=material!==pavementLight;
        mesh.computeBoundingSphere();grp.add(mesh);
      }
      const exterior = parts.finish();
      W.addInteract(exterior, '电力科技大楼', () => AG.UI.showInfo('A9'));
      W.labels.push({ name: '电力科技大楼', x, y: 33, z, sub: 'ENERGY RESEARCH' });
      info('A9', '电力科技大楼', 'POWER TECHNOLOGY BUILDING', [
        { f: '用途', t: '教学、科研与产教融合。D 楼一层设有报告厅。' },
        { f: '启用', t: '2026 年 9 月 30 日交付启用。' },
        { f: '地下', t: '地下车库于 2026 年 11 月 23 日起向校内注册车辆开放。' }
      ], '位于图文信息中心与西侧运动场地之间。塔楼体量参照三期总图，临街红色竖板、架空石柱和檐下照明按现场照片表现。');
      prog('A9', 8, 'lab', {
        1: [['共享中庭', 'hall', 4], ['智慧教室', 'class', 3], ['学术报告厅', 'aud', 5]],
        2: [['清洁能源发电实验平台', 'lab', 4], ['储能实验室', 'lab', 3]],
        3: [['清洁能源发电实验平台', 'lab', 4], ['储能实验室', 'lab', 3]],
        4: [['清洁能源发电实验平台', 'lab', 4], ['燃料电池实验室', 'lab', 3]],
        5: [['智能电网应用实验平台', 'lab', 4], ['电力电子实验室', 'lab', 3]],
        6: [['智能电网应用实验平台', 'lab', 4], ['数据中心', 'lab', 2]],
        7: [['智慧能源管理平台', 'lab', 4], ['研究生工作室', 'office', 2]],
        8: [['共享公共空间', 'study', 4], ['会议中心', 'meeting', 3]]
      });
    })();

    const p3 = [
      { x: -17, z: -195, code: 'C12', side: '西楼' },
      { x: 30, z: -195, code: 'C13', side: '东楼' }
    ];
    p3.forEach((p, index) => {
      const name = '十号学生公寓 · ' + p.side;
      const grp = building({
        x: p.x, z: p.z, w: 38, d: 15, h: 42.5, style: 'white', seed: 102 + index,
        lit: 0.56, roofKit: false, entrance: true, residenceFront: true, name, label: false,
        sub: 'STUDENT RESIDENCE', mapColor: '#dddcd4', code: p.code
      });
      W.labels.push({ name, x: p.x, y: 46, z: p.z, sub: 'STUDENT RESIDENCE' });
      const parts = facadeParts(grp);
      const ivory = 0xeeeae1, rail = 0xb9c1c0, glazing = 0x465762;
      // On both broad elevations, projecting white frames step across dark balconies.
      for (const side of [-1, 1]) {
        const lobbySide=side===1;
        parts.pane(glazing, 0, lobbySide?23.1:21.2, side * 7.58, 37.3, lobbySide?37.4:41.2, .23);
        for (let f = 0; f < 13; f++) {
          const y = 0.9 + f * 3.16;
          if (lobbySide && !f) {
            for (const dir of [-1,1]) parts.box(rail,dir*13.1,y,8.1,11.6,.57,.44);
          } else parts.box(rail, 0, y, side * 8.1, 37.8, .57, .44);
          for (let col = 0; col < 6; col++) {
            const x = -15.7 + col * 6.3;
            if (lobbySide && !f && Math.abs(x)<7) continue;
            parts.pane(0x839198, x, y + 1.55, side * 7.76, 3.5, 2.35, 0.18);
            parts.box(0x645f50, x - 1.9, y + 1.38, side * 7.9, 0.35, 2.5, 0.18);
          }
          if (f % 2 === 0) {
            const offset = (f % 4 === 0 ? 0 : 3.0);
            for (let col = 0; col < 3; col++) {
              const x = -18.5 + col * 12.3 + offset;
              const w = Math.min(10.8, 18.8 - x);
              if (lobbySide && !f && x<7 && x+w>-7) continue;
              parts.stone(ivory, x + w / 2, y + 2.76, side * 8.42, w, 0.7, 0.9);
              parts.stone(ivory, x, y + 1.39, side * 8.42, 0.65, 3.36, 0.9);
            }
          }
        }
        parts.stone(ivory, 0, 42.55, side * 8.1, 39, 0.7, 1.1);
      }
      parts.stone(ivory, -19.1, 21.25, 0, 0.8, 42.5, 16.8);
      parts.stone(ivory, 19.1, 21.25, 0, 0.8, 42.5, 16.8);
      for (const side of [-1, 1]) {
        for (let floor = 0; floor < 13; floor++) {
          parts.pane(glazing, side * 19.56, 2.12 + floor * 3.17, 0, 0.22, 2.05, 3.1);
        }
      }
      if (!index) {
        // The raised glazed link spans the passage between the two residences.
        parts.stone(ivory, 23.5, 3.78, 0, 9.1, .35, 7.1);
        parts.pane(0x758486, 23.5, 5.34, 0, 8.5, 2.8, 6.5);
        parts.stone(ivory, 23.5, 6.90, 0, 9.1, .34, 7.1);
        for(const v of [-3.3,3.3])for(const u of [19.5,21.5,23.5,25.5,27.5])
          parts.metal(0x627778,u,5.35,v,.10,2.86,.10);
      }
      const exterior = parts.finish();
      W.addInteract(exterior, name, () => AG.UI.showInfo(p.code));
      info(p.code, name, 'PHASE III STUDENT RESIDENCE', [
        { f: '1F', t: '独立淋浴间 · 公共洗衣房 · 宿管值班室 · '+(index?'行李寄存室':'共享厨房') },
        { f: '2–13F', t: '四人寝室 · 上床下桌' },
        { f: '启用', t: '2025 年 9 月 1 日交付。两座楼总建筑面积 25,871 平方米，可容纳 2,196 名学生。' }
      ], '位于学术交流及学生事务中心以北、校内河道以西。');
      prog(p.code, 13, 'dorm', {
        1: residenceGround(index?['行李寄存室','store']:['共享厨房','canteen'])
      }, { rows: 2 });
    });

    /* ================= 环路外：西侧 ================= */
    (function d2() {
      const group = landmark('D2', '综合体育馆', 'GYMNASIUM · D2',
        -241, 161, 56, 34, 19.5, 'white', '#b9c0be');
      const parts = facadeParts(group);
      const pale = 0xd9dad4, dark = 0x495256, fins = 0x909897, glass = 0x62767b;
      // 校友刊物《上电校友》临港体育馆实景（第 27 页）：平屋盖、横格栅和浅色端框。
      // 两个高低错落的馆体由内退的玻璃段连接。
      const opening=[[0,.41,3.06,2.28]];
      portalBlock(parts.pane,glass,0,3.1,0,54.8,6,30.6,opening);
      portalBlock(parts.box,0x9ea9a7,0,.65,0,55.4,1.2,31,opening);
      parts.pane(glass, 15.8, 5.5, -2, 5.6, 10.8, 25.2);
      for (const hall of [{ x: -7.1, w: 41.8, depth: 33, top: 19.3 }, { x: 22.7, w: 10.6, depth: 28, top: 14.5 }]) {
        const { x, w, depth, top } = hall, sill = 5.8, span = top - sill;
        parts.box(dark, x, sill + span / 2, 0, w - 0.5, span, depth - 0.6);
        parts.box(0xa3adac, x, top - 0.04, 0, w - 0.7, 0.42, depth - 0.6);
        for(let seam=-w/2+1.55;seam<w/2-.8;seam+=1.23)
          parts.metal(0xaeb7b3,x+seam,top+.186,0,.040,.070,depth-1.08);
        for(const side of [-1,1]){
          const drainZ=side*(depth/2-.63);
          parts.metal(0x7c8884,x,top+.176,drainZ,w-1.55,.044,.25);
        }
        for (const side of [-1, 1]) {
          const z = side * depth / 2;
          parts.stone(pale, x, top - 0.12, z, w, 0.72, 0.62);
          parts.stone(pale, x, sill + 0.12, z, w, 0.85, 0.76);
          for (let i = 0; i < 8; i++) {
            const y = sill + 1.35 + i * (span - 2.5) / 7;
            parts.metal(fins, x, y, z, w - 2, 0.43, 0.7, -0.16 * side);
            if (i % 2 === 0) parts.metal(0xaeb6b2, x + side * w / 2, y, 0, 0.68, 0.58, depth - 2.2);
          }
          for (const end of [-1, 1]) {
            parts.stone(pale, x + end * (w / 2 - 0.95), sill + span / 2, z, 1.9, span, 0.9);
          }
          parts.stone(pale, x + side * w / 2, top - 0.12, 0, 0.64, 0.72, depth);
        }
      }
      // 入口置于大馆下方，退入玻璃门扇和外伸的两道白色水平梁形成阴影。
      parts.stone(pale, -5.8, 6.25, 16.18, 34.8, 1.05, 2.6);
      parts.stone(pale, -5.6, 9.05, 15.95, 34.8, 0.85, 1.72);
      for (const x of [-24, 11.5]) {
        parts.stone(pale, x, 4.7, 16.1, 1.8, 9.5, 2.3, 0, -0.09);
      }
      for (let i = 0; i < 16; i++) {
        parts.box(dark, -25 + i * 3.3, 3.1, 15.4, 0.19, 4.9, 0.24);
      }
      parts.stone(0xc9c9bf, -5.8, 0.21, 16.5, 34.6, 0.42, 3.5);
      W.registerTread('D2',group.position.x-5.8,group.position.z+16.5,34.6,3.5,.42,'sill');
      parts.stone(0xc4c3b9,-5.8,.105,18.58,34.8,.21,.85);
      W.registerTread('D2',group.position.x-5.8,group.position.z+18.58,34.8,.85,.21);
      for (const x of [-11.2, -5.6, 0]) {
        glassDoors(parts, x, 0.41, 15.63, 3.9, 3.45,x===0?2.22:0);
      }
      W.addInteract(parts.finish(), '综合体育馆', () => AG.UI.showInfo('D2'));
      info('D2', '综合体育馆', 'GYMNASIUM', [
        { f: '立面', t: '深色馆体两端由浅色边框包围，水平百叶延伸至主入口上方。' },
        { f: '用途', t: '室内体育教学与训练。' }
      ], '位于田径场南侧；外形参考校方刊物中的建成照片，室内按运动功能示意。');
      prog('D2', 2, 'gym', {
        1: [['击剑房', 'gym', 2], ['乒乓房', 'gym', 2], ['更衣室 · 淋浴', 'service', 2]],
        2: [['篮球馆', 'gym', 5], ['羽毛球馆', 'gym', 4], ['看台', 'gym', 2]]
      }, { open: true });
    })();
    (function d3() {
      // A single-storey public wing abuts the north half of the stand. Its west
      // doors open onto the outer path, leaving the undercroft and cross aisle open.
      const length=24, depth=7, x=-282.94, z=58.5;
      const group=landmark('D3','体育场看台','ATHLETICS · D3',x,z,depth,length,3.75,'stone','#a9aba1');
      const b=W.bld.D3;
      b.localWidth=length; b.localDepth=depth;
      b.frontYaw=group.rotation.y=-Math.PI/2;
      b.frontSin=-1; b.frontCos=0;
      const p=facadeParts(group),stone=0xb5b1a3,steel=0x505e5f;
      p.stone(0x8d918a,0,.15,0,length,.30,depth);
      p.stone(stone,0,1.83,-depth/2+.11,length,3.66,.22);
      for(const side of [-1,1]){
        p.stone(stone,side*(length/2-.11),1.83,0,.22,3.66,depth);
        p.stone(stone,side*6.8,.59,3.40,10.4,.84,.20);
        p.pane(0x668683,side*6.8,1.91,3.38,10.4,1.79,.16);
        p.metal(steel,side*6.8,1.02,3.53,10.4,.08,.22);
        for(let j=0;j<5;j++)p.metal(steel,side*(1.58+j*2.56),1.91,3.52,.11,1.88,.17);
      }
      p.metal(0x58666a,0,3.18,3.41,length,.7,.23);
      p.metal(0x79847f,0,3.62,.16,length+.42,.18,depth+.48);
      p.metal(0x5a6668,0,3.23,3.83,4.55,.18,1.45);
      portalBlock(p.pane,0x536b6c,0,1.37,3.47,2.93,2.72,.12,[[0,.065,2.65,2.22]]);
      for(const side of [-1,1])p.metal(steel,side*1.49,1.40,3.54,.12,2.8,.20);
      glassDoors(p,0,.065,3.55,2.22,2.52);
      p.stone(0xa49f90,0,.035,3.95,4.28,.07,1.78);
      W.addInteract(p.finish(),'看台 · 赛事服务',()=>AG.UI.showInfo('D3'));
      W.fn.addSign(group,'赛事服务','TRACK SERVICES',-7.3,3.18,3.55,5.3,.48,{size:82,subSize:23,glow:.27});
      info('D3', '体育场看台', 'GRANDSTAND', [
        { f: '八排', t: '蓝色分区坐席和中央主席台，下层架空步廊贯通两端。' },
        { f: '1F', t: '西侧的赛事服务入口通往检录接待室与器材借用室。' }
      ], '可在场边登上看台，也可从西侧步道进入一层服务用房。室内按赛事使用情境布置。');
      prog('D3',1,'gym',{1:[['赛事检录接待室','service',3],['田径器材借用室','store',3]]},{open:true,rows:1});
    })();
    building({
      x: -280, z: 15, w: 26, d: 16, h: 10, style: 'white', seed: 82, lit: 0.5,
      name: '建设指挥部', sub: 'CONSTRUCTION HQ (E1)', mapColor: '#e4e7ea',
      act: () => AG.UI.showInfo('E1'), code: 'E1'
    });
    info('E1', '临港新校区建设指挥部', 'CONSTRUCTION HEADQUARTERS', [
      { f: '1F', t: '新校区建设办公室 · 规划展陈' },
      { f: '2F', t: '档案 · 会议室' }
    ], '校园西北角');
    prog('E1', 2, 'office', {
      1: [['建设办公室', 'office', 3], ['规划展陈', 'hall', 2]],
      2: [['工程档案室', 'store', 2], ['项目协调会议室', 'meeting', 2]]
    });
    (function engineeringCenter() {
      const code='E2',name='创新创业工程训练中心',x=-303,z=-28;
      const group=landmark(code,name,'ENGINEERING TRAINING CENTER',x,z,24,40,14,'panel','#c5cbc8');
      W.bld[code].eastEntrance=true;
      const front=new THREE.Group();
      front.rotation.y=Math.PI/2;group.add(front);
      const parts=facadeParts(front), ivory=0xd6d5cd, glazing=0x6b8284;
      const opening=[[0,.54,3.19,2.28]];
      portalBlock(parts.stone,0xb5b6a9,0,6.9,0,39.8,13.8,23.8,opening);
      parts.box(0xa6aea6,0,13.95,0,40.4,.35,24.4);
      for(const s of [-1,1]){
        parts.stone(ivory,0,14.29,s*11.94,40.0,.42,.27);
        parts.stone(ivory,s*19.88,14.29,0,.27,.42,23.65);
      }
      for(let col=0;col<5;col++)for(let row=0;row<2;row++){
        const u=-12.4+col*5.45,v=-6.1+row*3.35;
        parts.metal(0xa5adab,u,14.32,v,5.08,.13,2.44,-.14);
        parts.pane(0x526d79,u,14.4,v,4.92,.12,2.31,-.14);
        parts.metal(0xa0aeaf,u,14.47,v,.055,.08,2.31,-.14);
      }
      for(const face of [-1,1]){
        const faceZ=face*12;
        for(let bay=0;bay<7;bay++){
          const u=-16.8+bay*5.6;
          if(bay!==3 || face<0){
            parts.pane(glazing,u,3.05,faceZ,4.94,4.82,.16);
            parts.metal(0x647470,u,3.05,faceZ+face*.12,.094,4.8,.14);
            parts.metal(0x556d6b,u,3.8,faceZ+face*.12,4.95,.092,.14);
          }
          parts.pane(0x7c8c8b,u,9.1,faceZ,4.94,3.84,.16);
          parts.stone(ivory,u-2.67,6.8,faceZ,0.38,12.7,.56);
          parts.metal(0x677573,u,9.08,faceZ+face*.12,.095,3.86,.15);
          parts.metal(0x6e7875,u,9.24,faceZ+face*.12,4.94,.10,.15);
        }
        parts.stone(ivory,0,5.98,faceZ,40,.60,.80);
        parts.stone(ivory,0,12.65,faceZ,40,.63,.73);
      }
      for(const end of [-1,1])for(let bay=0;bay<4;bay++){
        const v=-8.6+bay*5.6;
        parts.pane(0x748989,end*20,8.86,v,.16,3.6,4.58);
        parts.metal(0x697674,end*20.1,8.86,v,.14,3.67,.11);
      }
      portalBlock(parts.pane,0x516b70,0,2.95,12.04,8.25,4.91,.22,opening);
      glassDoors(parts,0,.54,12.2,3.05,3.12);
      parts.stone(ivory,0,4.85,13.28,12.2,.43,3.86);
      for(const u of [-5.62,5.62])parts.metal(0x747f7c,u,2.17,14.58,.21,4.35,.21);
      for(const [v,depth,h] of [[15.83,.78,.18],[15.06,.78,.36],[13.46,2.43,.54]]) {
        parts.stone(0xc8c6ba,0,h/2,v,11.75,h,depth);
        W.registerTread(code,x+v,z,depth,11.75,h,h===.54?'sill':'tread');
      }
      addSign(front,name,'ENGINEERING TRAINING CENTER',0,6.82,12.44,17.4,1.45,{color:'#f2f1e9',size:98,glow:.78});
      W.addInteract(parts.finish(),name,()=>AG.UI.showInfo(code));
    })();
    info('E2', '创新创业工程训练中心', 'ENGINEERING TRAINING CENTER', [
      { f: '1F', t: '金工实习车间（车、铣、钳、焊）· 材料库' },
      { f: '2F', t: '智能制造 · 3D 打印 · 机器人创新实验室' }
    ], '大一金工实习基地');
    prog('E2', 2, 'lab', {
      1: [['金工实习车间 · 车铣', 'lab', 4], ['钳工 · 焊接', 'lab', 3], ['材料库', 'store', 1]],
      2: [['智能制造', 'lab', 3], ['3D 打印', 'lab', 2], ['机器人创新实验室', 'lab', 2]]
    });
    building({
      x: -295, z: -74, w: 32, d: 22, h: 12, style: 'lab', seed: 84, lit: 0.5,
      name: '能源中心 / 动力馆', sub: 'ENERGY CENTER (E3)', mapColor: '#ccd2d8',
      act: () => AG.UI.showInfo('E3'), code: 'E3'
    });
    info('E3', '能源中心 / 动力馆', 'ENERGY CENTER', [
      { f: '1F', t: '燃气锅炉房 · 变配电所 · 冷热站' },
      { f: '2F', t: '能源监控中心（全校能耗大屏）· 值班室' }
    ], '校园“心脏”，新能源微电网示范项目的一部分（2017 个采集计量点）');
    prog('E3', 2, 'lab', {
      1: [['燃气锅炉房', 'lab', 3], ['变配电所', 'lab', 2], ['冷热站', 'lab', 2]],
      2: [['能源监控中心 · 能耗大屏', 'office', 4], ['值班室', 'office', 1]]
    });

    // Recessed glazed lobbies use an authored threshold rather than a ray into their rear wall.
    for(const [code,x,z,nx,nz] of [
      ['A0',21.76,0,1,0],['A9',0,31.99,0,1],['B4',15.9,10.59,0,1],['C10',8.8,9.32,0,1],['D2',0,15.82,0,1],
      ['D3',0,3.70,0,1],['EXP2',0,5.14,0,1],['E2',12.39,0,1,0]
    ]) W.bld[code].portal={x,z,nx,nz};

    // A roof is a much larger tap target than the facade from a bird's-eye view.
    const roofMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    for (const b of Object.values(W.bld)) {
      if (!W.info[b.code] || b.code === 'A9' || ['A1', 'A2', 'A3'].includes(b.code)) continue;
      const roof = new THREE.Mesh(new THREE.PlaneGeometry(b.localWidth ?? b.w, b.localDepth ?? b.d), roofMaterial);
      roof.rotation.x = -Math.PI / 2;
      roof.position.y = b.h + 0.65;
      roof.visible = false;
      b.group.add(roof);
      W.addInteract(roof, W.info[b.code].name, () => AG.UI.showInfo(b.code));
    }
    console.log('[buildings] 建成', W.colliders.length, '组建筑体块 /',
      Object.keys(W.info).length, '条楼宇资料 /', Object.keys(W.program).length, '套楼内程序');
  }

  AG.Buildings = { buildAll: buildAll };
})(window.AG);
