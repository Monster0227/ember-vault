/* Eye-level inspection of the same geometry shown in the floor cutaway. */
(function (AG) {
  'use strict';
  const eye = new THREE.Vector3();
  const angles = new THREE.Euler(0, 0, 0, 'YXZ');
  const u = {
    roomLights: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
    roomUp: { value: new THREE.Vector3() },roomTint:{value:new THREE.Color()},
    roomWeights:{value:new THREE.Vector3()},
    roomPower: { value: 0 }, roomRange: { value: 18 }, roomBounce: { value: 0 }
  };
  const litMaterials = new WeakSet();
  let litFloor;

  // Apply the ceiling fixtures only to indoor finishes. The campus outside the
  // windows keeps its own daylight/night lighting. The fixtures use the same
  // microfacet response as Three's direct lights on wood, metal and cloth.
  function lightFinish(mesh) {
    const material = mesh.material;
    if (!material?.isMeshStandardMaterial || litMaterials.has(material)) return;
    litMaterials.add(material);
    if(material.userData.exteriorWindow)material.customProgramCacheKey=()=>'visitor-exterior-glass-rain';
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, u);
      shader.fragmentShader = 'uniform vec3 roomLights[3],roomUp,roomTint,roomWeights; uniform float roomPower,roomRange,roomBounce;\n' +
        shader.fragmentShader.replace('#include <lights_fragment_end>', `
          irradiance += roomBounce * mix(vec3(0.53,0.47,0.41),vec3(1.0,0.94,0.83),
            0.5 + 0.5*dot(geometryNormal,roomUp));
          for (int lamp=0; lamp<3; lamp++) {
            vec3 offset = roomLights[lamp] - geometryPosition;
            float dist = max(length(offset),0.04);
            directLight.direction = offset/dist;
            float cone = smoothstep(0.18,0.61,dot(directLight.direction,roomUp));
            float fade = clamp(1.0-pow(dist/roomRange,4.0),0.0,1.0);
            float illuminance = min(2.1, roomPower/max(dist*dist,1.0));
            directLight.color = roomTint * roomWeights[lamp] * illuminance*cone*fade*fade;
            directLight.visible = true;
            RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
          }
          #include <lights_fragment_end>
        `);
      if(material.userData.exteriorWindow){
        // Use the same outdoor runoff and drying rate on the pane seen from inside.
        // Table guards and the vision panels in interior doors use their dry finish.
        AG.Surfaces.glassRain(shader);
        shader.vertexShader='varying vec2 roomGlassMetres;\n'+shader.vertexShader.replace('#include <uv_vertex>',
          '#include <uv_vertex>\nroomGlassMetres=uv;');
        shader.fragmentShader='varying vec2 roomGlassMetres;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          float paneDistance=length(vViewPosition);
          float bead=campusGlassRunoff(roomGlassMetres,paneDistance);
          float shade=campusGlassRunoff(roomGlassMetres+vec2(.0045,-.0035),paneDistance);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.29,.32),shade*.74);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.87,.87),bead*.73);
          diffuseColor.a=min(.80,diffuseColor.a+.47*max(bead,shade));
        `);
      }
    };
    material.needsUpdate = true;
  }
  const el = id => document.getElementById(id);
  let current = null;
  let floor = null;
  let savedFov = 45;
  let flightBase = null;
  const fixtureTarget=new THREE.Vector3(),nearest=[null,null,null],distances=[0,0,0];
  function switchWalkFloor(rec,f) {
    if(floor.f===f)return;
    floor.cutStair.visible=true;floor.roomEnvelope.visible=false;
    floor=AG.Interiors.walkToFloor(f);
    floor.labels.visible=false;floor.roomEnvelope.visible=true;floor.cutStair.visible=false;
    AG.Interiors.setWalkCore(rec,floor);
    el('roomBuilding').textContent=AG.World.info[rec.code].name+' · '+f+'F · 室内示意';
    AG.app.renderer.shadowMap.needsUpdate=true;
  }

  const view = AG.RoomView = {
    get active() { return !!floor; },
    get room() { return current; },
    get onStairs() { return flightBase!==null; },
    get position() { return eye; },
    get floor() { return floor; },
    lightFinish,

    enter(options = {}) {
      const inside = AG.Interiors.active;
      if (!inside || inside.all || floor) return;
      const ui = AG.UI;
      const rec = AG.Interiors.cache[inside.code];
      floor = rec.floors[inside.floor];
      const index = ui.roomIndex ?? 0;
      const r = options.hall === true ? null : floor.layout.rooms[index];
      if (r) ui.selectRoom(rec.code, index);
      ui.resetWalkInput();
      ui.rig.apply(0);
      current = r;
      const portal = options.portal && floor.layout.doors.find(d=>d.exit===options.portal);
      // Enter just past the doorway actually used, including east-facing entries.
      // A floor change still arrives on the stair landing.
      let gallery=AG.Doors.landing(floor.layout);
      if (portal) {
        const mid=(portal.a+portal.b)/2;
        for(const inset of [1.08,.78,.50,1.45]) {
          const across=portal.at+portal.side*inset;
          const candidate=portal.axis==='x'?{x:mid,z:across}:{x:across,z:mid};
          if(AG.Doors.canStand(floor.layout,candidate.x,candidate.z)){gallery=candidate;break;}
        }
      }
      const start = r ? AG.Doors.freePoint(floor.layout, r.eye || {x:r.x0+r.w*0.2,z:r.z1-0.7},r) : gallery;
      const look = r ? r.look || {x:(r.x0+r.x1)/2,z:r.z0+r.d*0.38} :
        portal && portal.axis==='x' ? {x:start.x-.65,z:start.z+portal.side*4} : {x:start.x-8,z:start.z};
      if (!r) ui.roomIndex = null;
      const height = Math.min(1.56, floor.layout.fh * 0.58);
      const point=AG.World.floorToWorld(rec.bld,start.x,start.z);
      eye.set(point.x, floor.layout.y0 + height, point.z);
      angles.set(-0.055, (rec.bld.frontYaw||0)+Math.atan2(start.x-look.x,start.z-look.z), 0, 'YXZ');
      floor.labels.visible = false;
      floor.cutStair.visible=false;
      flightBase=null;
      AG.Interiors.setWalkCore(rec,floor);
      if (floor.roomEnvelope) floor.roomEnvelope.visible = true;
      rec.shell.visible = rec.edges.visible = false;
      savedFov = AG.app.camera.fov;
      document.body.classList.add('inRoom');
      el('toast').classList.remove('on');
      el('roomBuilding').textContent = AG.World.info[rec.code].name + ' · ' + inside.floor + 'F · 室内示意';
      el('roomName').textContent = r?.name || '公共走廊';
      el('roomBar').hidden = false;
      el('roomBack').focus({preventScroll:true});
      ui.updateViewport();
      view.updateCamera();
      AG.app.renderer.shadowMap.needsUpdate = true;
    },

    leave() {
      if (!floor) return;
      AG.UI.resetWalkInput();
      const lastRoom=current;
      current = null;
      floor.labels.visible = true;
      floor.cutStair.visible=true;
      flightBase=null;
      AG.Interiors.setWalkCore(null);
      if (floor.roomEnvelope) floor.roomEnvelope.visible = false;
      floor = null;
      const inside = AG.Interiors.active;
      if (inside) {
        const rec = AG.Interiors.cache[inside.code];
        rec.shell.visible = rec.edges.visible = !inside.all;
        if(lastRoom && !inside.all) AG.UI.selectRoom(inside.code,AG.UI.roomIndex);
        else {
          AG.UI.roomDetail='';
          AG.UI.showInteriorPanel(inside.code);
        }
      }
      document.body.classList.remove('inRoom');
      el('roomBar').hidden = true;
      AG.app.camera.fov = savedFov;
      AG.app.camera.updateProjectionMatrix();
      AG.UI.updateViewport();
      AG.UI.rig.apply(0);
      AG.app.renderer.shadowMap.needsUpdate = true;
      el('roomEnter').focus({preventScroll:true});
    },

    turn(dx, dy) {
      angles.y -= dx * 0.0045;
      angles.x = AG.U.clamp(angles.x - dy * 0.0045, -1.34, 1.34);
    },

    updateCamera(dt = 0) {
      const walk = AG.UI.WALK, key = walk.keys;
      const forward = Number(!!key.w || walk.held.has('w')) - Number(!!key.s || walk.held.has('s'));
      const side = Number(!!key.d || walk.held.has('d')) - Number(!!key.a || walk.held.has('a'));
      if (dt && (forward || side) && !AG.UI.settingsOpen) {
        const inside = AG.Interiors.active, b = AG.World.bld[inside.code], L = floor.layout;
        const stride = Math.min(dt,0.15)*(key.shift ? 3.65 : 2.55)/Math.hypot(forward,side);
        const steps = Math.max(1,Math.ceil(stride/0.12));
        const yaw=angles.y-(b.frontYaw||0);
        const dx = (side*Math.cos(yaw)-forward*Math.sin(yaw))*stride/steps;
        const dz = -(forward*Math.cos(yaw)+side*Math.sin(yaw))*stride/steps;
        let {x,z}=AG.World.worldToFloor(b,eye.x,eye.z);
        const rec=AG.Interiors.cache[inside.code];
        const s=L.stair;
        const eyeHeight=Math.min(1.56,L.fh*.58);
        function advance(nx,nz){
          if(!AG.Doors.canStand(floor.layout,nx,nz) || AG.NPCs?.seatBlocked(floor,x,z,nx,nz))return;
          const t=AG.Stairwells.profile(s,nx,nz);
          if(t!==null){
            if(flightBase===null){
              if(z<s.front-.15)return;
              const entry=nx<s.center?floor.f:floor.f-1;
              if(entry<1||entry>=s.floors)return;
              flightBase=entry;
            }
            const next=t>.62?flightBase+1:t<.38?flightBase:floor.f;
            switchWalkFloor(rec,next);
            eye.y=(flightBase-1+t)*L.fh+eyeHeight;
          } else {
            if(flightBase!==null){
              if(nz<s.front)return;
              switchWalkFloor(rec,x<s.center?flightBase:flightBase+1);
              flightBase=null;
            }
            eye.y=floor.layout.y0+eyeHeight;
          }
          x=nx;z=nz;
        }
        for(let i=0;i<steps;i++) {
          if(dx)advance(x+dx,z);
          if(dz)advance(x,z+dz);
        }
        const destination=AG.World.floorToWorld(b,x,z);
        eye.x=destination.x;eye.z=destination.z;
        const rooms=floor.layout.rooms;
        const room=rooms.find(r=>x>r.x0 && x<r.x1 && z>r.z0 && z<r.z1) || null;
        if(room!==current) {current=room;AG.UI.roomIndex=room?rooms.indexOf(room):null;}
        const title=room?.name || (flightBase!==null?'公共楼梯':'公共走廊');
        if(el('roomName').textContent!==title)el('roomName').textContent=title;
      }
      const camera = AG.app.camera;
      const fov = camera.aspect < 0.9 ? 72 : 61;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      camera.position.copy(eye);
      camera.quaternion.setFromEuler(angles);
    },

    resize(fov) {
      if (floor) savedFov = fov;
    },

    updateLighting() {
      const inside = AG.Interiors.active;
      if (!inside || inside.all) {
        u.roomPower.value = u.roomBounce.value = 0;
        return;
      }
      const rec = AG.Interiors.cache[inside.code];
      const visibleFloor = rec.floors[inside.floor], layout = visibleFloor.layout;
      AG.Interiors.syncClock(AG.state.time);
      if (litFloor !== visibleFloor) {
        visibleFloor.group.traverse(lightFinish);
        litFloor = visibleFloor;
      }
      const room = floor ? current : layout.rooms[AG.UI.roomIndex];
      const fixtures = room?.fixtures || layout.hallFixtures;
      const h=layout.fh;
      if(floor)fixtureTarget.copy(eye);
      else {
        const center=room?AG.World.floorToWorld(rec.bld,(room.x0+room.x1)/2,(room.z0+room.z1)/2):rec.bld;
        fixtureTarget.set(center.x,layout.y0+1.56,center.z);
      }
      nearest.fill(null);distances.fill(Infinity);
      for(const fixture of fixtures){
        const distance=fixture.distanceToSquared(fixtureTarget);
        for(let slot=0;slot<3;slot++)if(distance<distances[slot]){
          for(let j=2;j>slot;j--){distances[j]=distances[j-1];nearest[j]=nearest[j-1];}
          nearest[slot]=fixture;distances[slot]=distance;break;
        }
      }
      const camera = AG.app.camera;
      camera.updateMatrixWorld();
      const inverse = camera.matrixWorldInverse;
      const bulbs = u.roomLights.value;
      for(let j=0;j<3;j++){
        u.roomWeights.value.setComponent(j,nearest[j]?1:0);
        if(nearest[j])bulbs[j].copy(nearest[j]).applyMatrix4(inverse);
      }
      u.roomUp.value.set(0,1,0).transformDirection(inverse);
      const warm=['dorm','study','shelf','meeting','aud','canteen','dinehall'].includes(room?.kind);
      u.roomTint.value.setRGB(1,warm?.895:.962,warm?.755:.9);
      const night=AG.app.sky.night, overcast=AG.state.weather==='clear'?0:.16;
      u.roomPower.value=(floor?1.29:.88)*h*h*(.76+night*.25+overcast)*(fixtures.length===1?1.16:1);
      u.roomRange.value=Math.max(9,Math.min(24,h*3.35));
      u.roomBounce.value=floor?.43+night*.48+overcast*.33:.14+night*.55;
    }
  };
  el('roomEnter').addEventListener('click', view.enter);
  el('roomBack').addEventListener('click', view.leave);
  // A touch immediately after a pan can end a fling without generating a click.
  // Handle an actual tap on this fixed control and suppress the follow-up mouse event.
  let backTouch;
  el('roomBack').addEventListener('touchstart', event => {
    backTouch = event.touches.length === 1 ? event.changedTouches[0] : null;
  }, {passive:true});
  el('roomBack').addEventListener('touchend', event => {
    const end = event.changedTouches[0];
    if (backTouch && end.identifier === backTouch.identifier &&
        Math.hypot(end.clientX - backTouch.clientX, end.clientY - backTouch.clientY) < 8) {
      event.preventDefault();
      view.leave();
    }
    backTouch = null;
  }, {passive:false});
  el('visitReadingRoom').addEventListener('click', () => {
    AG.UI.showInfo('A0');
    AG.UI.openInterior('A0');
    AG.Interiors.setFloor(2);
    view.enter();
  });
  addEventListener('keydown', event => {
    if (!floor || event.altKey || event.ctrlKey || event.metaKey || AG.UI.settingsOpen) return;
    const delta = { ArrowLeft:[-13,0], ArrowRight:[13,0], ArrowUp:[0,-11], ArrowDown:[0,11] }[event.key];
    if (delta) { event.preventDefault(); view.turn(...delta); }
  });
})(window.AG);
