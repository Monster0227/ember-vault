/* ============================================================
   70 · ui — 相机 / HUD / 交互拾取 / 音频 / 截图导出
   ============================================================ */
(function (AG) {
  'use strict';
  const U = AG.U;
  const UI = {};

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.prototype.slice.call(document.querySelectorAll(s));

  /* ------------------------------------------------------------
     相机控制器（自定义轨道控制）
     ------------------------------------------------------------ */
  function CameraRig(camera, dom) {
    this.cam = camera;
    this.dom = dom;
    this.target = new THREE.Vector3(-40, 0, 6);
    this.goalTarget = this.target.clone();
    this.r = 660; this.theta = 0.05; this.phi = 0.5;
    this.gr = this.r; this.gtheta = this.theta; this.gphi = this.phi;
    this.pointers = new Map();
    this.atHome = true;
    this._bind();
    this.apply(0);
  }

  CameraRig.prototype._bind = function () {
    const d = this.dom;
    d.style.touchAction = 'none';
    d.addEventListener('contextmenu', (event) => event.preventDefault());
    const pair = () => {
      const [a, b] = this.pointers.values();
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.hypot(a.x - b.x, a.y - b.y) };
    };
    d.addEventListener('pointerdown', (event) => {
      if (event.button > 2) return;
      const x = event.clientX, y = event.clientY;
      this.pointers.set(event.pointerId, { x, y, startX: x, startY: y, tap: event.button === 0, time: performance.now(),
        pan: event.button !== 0 || event.shiftKey });
      if (this.pointers.size > 1) this.pointers.forEach(p => { p.tap = false; });
      d.setPointerCapture(event.pointerId);
      if (WALK.active && event.pointerType === 'mouse' && !document.pointerLockElement && d.requestPointerLock) {
        const lock = d.requestPointerLock();
        if (lock && lock.catch) lock.catch(() => {});
      }
    });
    d.addEventListener('pointermove', (event) => {
      const p = this.pointers.get(event.pointerId);
      if (!p) {
        if (event.pointerType === 'mouse' && !WALK.active && !TOUR.active) this.hover(event);
        return;
      }
      const count = this.pointers.size;
      const before = count === 2 ? pair() : null;
      const dx = event.clientX - p.x, dy = event.clientY - p.y;
      p.x = event.clientX; p.y = event.clientY;
      if (Math.hypot(p.x - p.startX, p.y - p.startY) > (event.pointerType === 'touch' ? 7 : 4)) p.tap = false;
      if (AG.RoomView.active) {
        if (count === 1 && !p.tap) AG.RoomView.turn(dx, dy);
        return;
      }
      if (WALK.active) {
        if (!document.pointerLockElement && count === 1) {
          WALK.yaw -= dx * 0.005;
          WALK.pitch = U.clamp(WALK.pitch - dy * 0.004, -1.35, 1.2);
        }
        return;
      }
      if (TOUR.active || count > 2 || (p.tap && !p.pan)) return;
      this.atHome = false;
      if (count === 2) {
        const after = pair();
        if (before.span > 2 && after.span > 2) this.zoom(before.span / after.span);
        this.pan(after.x - before.x, after.y - before.y);
      } else if (p.pan) {
        this.pan(dx, dy);
      } else {
        this.gtheta -= dx * 0.005;
        this.gphi = U.clamp(this.gphi - dy * 0.004, 0.12, 1.46);
      }
    });
    const end = (event) => {
      const p = this.pointers.get(event.pointerId);
      this.pointers.delete(event.pointerId);
      if (event.type === 'pointerup' && p && p.tap && !this.pointers.size && !TOUR.active &&
          !document.pointerLockElement && performance.now() - p.time < 650) this.click(event);
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(name => d.addEventListener(name, end));
    d.addEventListener('pointerleave', () => { if (UI.tag) UI.tag.classList.remove('on'); });
    d.addEventListener('wheel', (event) => {
      if (UI.mode !== 'orbit') return;
      event.preventDefault();
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? d.clientHeight : 1);
      this.zoom(Math.exp(U.clamp(pixels, -200, 200) * 0.0016));
    }, { passive: false });
  };

  CameraRig.prototype.pan = function (dx, dy) {
    const k = 2 * this.gr * Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)) / Math.max(this.dom.clientHeight, 1);
    const depth = dy / Math.max(0.45, Math.cos(this.gphi));
    const sin = Math.sin(this.gtheta), cos = Math.cos(this.gtheta);
    this.goalTarget.x = U.clamp(this.goalTarget.x - k * (cos * dx + sin * depth), MM.X0, MM.X1);
    this.goalTarget.z = U.clamp(this.goalTarget.z + k * (sin * dx - cos * depth), MM.Z0, MM.Z1);
  };

  CameraRig.prototype.zoom = function (factor) {
    if (AG.RoomView.active) return;
    this.atHome = false;
    this.gr = U.clamp(this.gr * factor, AG.Interiors.active ? 3 : 18, Math.max(1100, (this.homeDistance || 800) * 1.4));
  };

  CameraRig.prototype.apply = function (dt) {
    const k = dt > 0 ? 1 - Math.exp(-9 * dt) : 1;
    this.r = U.lerp(this.r, this.gr, k);
    this.theta = U.lerp(this.theta, this.gtheta, k);
    this.phi = U.lerp(this.phi, this.gphi, k);
    this.target.lerp(this.goalTarget, dt > 0 ? 1 - Math.exp(-7 * dt) : 1);

    const sp = Math.sin(this.phi), cp = Math.cos(this.phi);
    this.cam.position.set(
      this.target.x + this.r * sp * Math.sin(this.theta),
      this.target.y + this.r * cp,
      this.target.z + this.r * sp * Math.cos(this.theta)
    );
    if (!AG.Interiors.active) clearRoofs(this.cam.position);
    this.cam.lookAt(this.target);
  };

  CameraRig.prototype.update = function (dt) {
    this.apply(dt);
  };

  /* ------------------------------------------------------------
     漫游（第一人称）/ 自动巡航 / 楼名标签
     ------------------------------------------------------------ */
  const WALK = {
    active: false, fly: false,
    pos: new THREE.Vector3(0, 1.7, 126),
    yaw: Math.PI, pitch: -0.04,
    keys: {}, bob: 0, t: 0
  };
  UI.WALK = WALK;
  UI.mode = 'orbit';

  const TOUR = { active: false, paused: false, i: 0, t: 0, frames: [] };
  const EYE_HEIGHT = 1.7;
  const pools = [];
  const walkObstacles = [];
  const roofBounds = [];
  let highestRoof = 0;
  function eastGate() {
    return AG.World.mapShapes.find(s => s.name && s.name.replace(/\s+/g, '') === '1号门') || { x: 240, z: 20 };
  }

  function prepareNavigation() {
    const gate = eastGate();
    const frames = [{ name: '1 号门 · 沪城环路', p: [gate.x + 48, 21, gate.z + 11], l: [gate.x, 3.6, gate.z],
      corners: blockCorners({ x: gate.x, z: gate.z, w: 16, d: 42, h: 8 }) }];
    // Use the same live building anchors as the directory so a campus update
    // also moves its tour stop.
    const stops = [['B1', -54, 39], ['B3', -25, 58], ['B4', 16, 59], ['A0', 82, 22],
      ['A9', 32, 74], ['C12', 45, 62], ['B5', -52, 42], ['E2', 60, 24], ['D3', 62, 24],
      ['D2', -29, 65], ['A2', 16, 67], ['C10', 33, 48]];
    for (const [code, dx, dz] of stops) {
      const b = buildingData(code);
      if (b) {
        const pickup = UI.pickBuildings.find(item => item.code === code);
        const bounds = code==='D3' ? pickup.bounds.clone().expandByObject(AG.World.track.standGroup) : pickup.bounds;
        const corners = [];
        for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) {
          for (const z of [bounds.min.z, bounds.max.z]) corners.push(new THREE.Vector3(x, y, z));
        }
        // The computing building is approached along its rotated entrance colonnade.
        const eye = code === 'B3' ? AG.World.floorToWorld(b, dx, dz) : {x:b.x + dx, z:b.z + dz};
        frames.push({ name: AG.World.info[code].name, corners,
          p: [eye.x, Math.max(32, b.h + 9), eye.z], l: [b.x, b.h * 0.45, b.z] });
      }
      if (code === 'C12') {
        frames.push({name:'八号门 · 北区停车场',p:[-91,32,-101],l:[-48,1,-138],
          corners:blockCorners({x:-48,z:-138,w:42,d:48,h:4.5})});
        frames.push({name:'能源特色区 · 风光储展示园',p:[-104,30,-130],l:[-160,7,-176],
          corners:blockCorners({x:-160,z:-176,w:77,d:40,h:22})});
      }
    }
    for (const frame of frames) frame.initial = frame.p.slice();
    TOUR.frames = frames;
    // Use built geometry as well as wall colliders for towers, curved roofs and wings.
    roofBounds.push(...UI.pickBuildings.map(b => b.bounds));
    for (const c of AG.World.colliders) roofBounds.push(new THREE.Box3(
      new THREE.Vector3(c.x - c.hw, 0, c.z - c.hd),
      new THREE.Vector3(c.x + c.hw, c.h + 3.5, c.z + c.hd)
    ));
    highestRoof = Math.max(...roofBounds.map(b => b.max.y));
    walkObstacles.push(...AG.World.colliders);
    const tracked = new Set(walkObstacles.map(c => c.code));
    for (const { code, bounds } of UI.pickBuildings) {
      if (tracked.has(code)) continue;
      walkObstacles.push({
        x: (bounds.min.x + bounds.max.x) / 2, z: (bounds.min.z + bounds.max.z) / 2,
        hw: (bounds.max.x - bounds.min.x) / 2, hd: (bounds.max.z - bounds.min.z) / 2, h: bounds.max.y
      });
    }
    pools.push(...AG.World.mapShapes.filter(s => s.name === '水景'));
  }

  function fitTour() {
    for (const f of TOUR.frames) {
      const target = new THREE.Vector3().fromArray(f.l);
      const offset = new THREE.Vector3().fromArray(f.initial).sub(target);
      const angle = Math.atan2(offset.x, offset.z);
      const tilt = Math.acos(offset.y / offset.length());
      const distance = fitDistance(f.corners, target, angle, tilt, 0.83);
      offset.setLength(Math.max(distance, offset.length())).add(target).toArray(f.p);
    }
  }

  function syncTour() {
    const controls = $('#tourControls');
    if (!controls) return;
    controls.hidden = !TOUR.active;
    if (!TOUR.active) return;
    $('#tourTitle').textContent = TOUR.frames[TOUR.i].name;
    $('#tourCounter').textContent = (TOUR.i + 1) + ' / ' + TOUR.frames.length;
    const play = $('#tourPlay');
    const label = TOUR.paused ? '继续' : '暂停';
    (play.querySelector('span') || play).textContent = label;
    play.setAttribute('aria-label', label + '巡航');
    play.setAttribute('aria-pressed', String(TOUR.paused));
  }

  function stepTour(by) {
    if (!TOUR.active) return;
    const count = TOUR.frames.length;
    TOUR.i = (TOUR.i + by + count) % count;
    TOUR.t = 0;
    syncTour();
    updateTour(0);
  }

  const _camPos = new THREE.Vector3();
  const _camLook = new THREE.Vector3();

  function resetWalkInput() {
    WALK.keys = {};
    WALK.held.clear();
    if (UI.rig) UI.rig.pointers.clear();
    $$('.walkmove .held').forEach(el => el.classList.remove('held'));
  }
  UI.resetWalkInput = resetWalkInput;
  WALK.held = new Map();
  window.addEventListener('blur', resetWalkInput);
  document.addEventListener('visibilitychange', () => { if (document.hidden) resetWalkInput(); });

  function insideCampus(x, z) {
    const points = AG.World.walkBoundary || boundary();
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, az] = points[j], [bx, bz] = points[i];
      if (x >= Math.min(ax, bx) - 0.6 && x <= Math.max(ax, bx) + 0.6 &&
          z >= Math.min(az, bz) - 0.6 && z <= Math.max(az, bz) + 0.6) {
        const dx = bx - ax, dz = bz - az;
        const t = U.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
        if ((x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2 < 0.36) return false;
      }
      if ((az > z) !== (bz > z) && x < ax + (z - az) * (bx - ax) / (bz - az)) inside = !inside;
    }
    return inside;
  }

  // null marks open water or the area outside the campus.
  function walkFloor(x, z, previousFootY) {
    if (!insideCampus(x,z) && !AG.GateLife?.gateApronContains(x,z)) return null;
    const island = AG.World.gateIsland;
    if (island && ((x - island.x) / (island.rx + 0.4)) ** 2 + ((z - island.z) / (island.rz + 0.4)) ** 2 < 1) return null;
    const upper = AG.FoodBridge.heightAt(x,z,previousFootY);
    if (upper !== null) return upper;
    const deck = AG.World.bridgeHeightAt(x, z);
    if (deck !== null) return deck;
    const canal = AG.World.canal;
    if (canal && z >= canal.z0 && z <= canal.z1 &&
        Math.abs((x - canal.x(z)) * Math.cos(canal.at)) <= canal.w / 2 + 1.1) return null;
    for (const p of pools) {
      if (p.t === 'rect' && Math.abs(x - p.x) < p.w / 2 + 0.4 && Math.abs(z - p.z) < p.d / 2 + 0.4) return null;
      if (p.t === 'ellipse' && ((x - p.x + 1) / 12.8) ** 2 + ((z - p.z) / 7.4) ** 2 < 1) return null;
    }
    return AG.World.groundHeightAt?.(x,z,previousFootY) ?? 0;
  }

  function placeWalker(x, z) {
    x = U.clamp(x, MM.X0 + 1, MM.X1 - 1);
    z = U.clamp(z, MM.Z0 + 1, MM.Z1 - 1);
    for (let radius = 0; radius < 85; radius += 2) {
      for (let i = 0; i < (radius ? 12 : 1); i++) {
        const wx = x + Math.sin(i * Math.PI / 6) * radius;
        const wz = z + Math.cos(i * Math.PI / 6) * radius;
        if (spawnAt(wx, wz)) return;
      }
    }
    const gate = eastGate();
    WALK.pos.set(gate.x - 10, EYE_HEIGHT, gate.z + 12);
  }

  const spawnPoint = new THREE.Vector3();
  function spawnAt(x, z) {
    const floor = walkFloor(x, z);
    if (floor === null || blocked(x, z, floor + EYE_HEIGHT) || AG.NPCs?.actorBlocked(x,z,x,z,floor)) return false;
    spawnPoint.set(x, floor + EYE_HEIGHT, z);
    if (UI.pickBuildings.some(b => b.bounds.containsPoint(spawnPoint))) return false;
    WALK.pos.copy(spawnPoint);
    return true;
  }

  function entranceAngle(code) {
    return AG.World.bld[code]?.frontYaw ?? (code === 'A0' || code === 'D3' || AG.World.bld[code]?.eastEntrance ? Math.PI/2 : 0);
  }

  function startAtBuilding(code, b) {
    const door = AG.Doors.entrance(code);
    if (door) {
      for (const distance of [3.2,4.8,6.2,8.2]) {
        const x=door.x+door.nx*distance, z=door.z+door.nz*distance;
        const floor=walkFloor(x,z);
        if (floor !== null && !blocked(x,z,floor+EYE_HEIGHT) && !AG.NPCs?.actorBlocked(x,z,x,z,floor)) { WALK.pos.set(x,floor+EYE_HEIGHT,z); return; }
      }
    }
    const front = entranceAngle(code);
    // Buildings near a fence sometimes have more space on the opposite elevation.
    for (const turn of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
      const angle = front + turn;
      for (const setback of [9, 5]) {
        const x = b.x + Math.sin(angle) * (b.w / 2 + setback);
        const z = b.z + Math.cos(angle) * (b.d / 2 + setback);
        if (spawnAt(x, z)) return;
      }
    }
    placeWalker(b.x + Math.sin(front) * (b.w / 2 + 9), b.z + Math.cos(front) * (b.d / 2 + 9));
  }

  UI.setMode = function (m) {
    if (!UI.rig || UI.mode === m) return;
    AG.Transit?.cancelRide();
    const fromOverview = UI.rig.atHome;
    const selected = UI.activeInfo || AG.Interiors.active?.code;
    const previous = UI.mode;
    resetWalkInput();
    UI.rig.atHome = false;
    if (AG.Interiors && AG.Interiors.active) UI.closeInterior(true);
    if (document.pointerLockElement) document.exitPointerLock();
    if (m === 'walk') {
      WALK.fly = false;
      const target = previous === 'tour' ? UI.rig.target : UI.rig.goalTarget;
      const building = selected && buildingData(selected);
      if (building) {
        startAtBuilding(selected, building);
        const focus = AG.Doors.entrance(selected) || building;
        WALK.yaw = Math.atan2(WALK.pos.x - focus.x, WALK.pos.z - focus.z);
      } else if (fromOverview) {
        const gate = eastGate();
        placeWalker(gate.x - 10, gate.z + 12);
        WALK.yaw = Math.atan2(WALK.pos.x - (gate.x - 80), WALK.pos.z - gate.z);
      } else {
        placeWalker(target.x, target.z);
        const dx = WALK.pos.x - target.x, dz = WALK.pos.z - target.z;
        WALK.yaw = Math.hypot(dx, dz) > 1 ? Math.atan2(dx, dz) : UI.rig.gtheta;
      }
      WALK.pitch = building ? -0.025 : -0.02;
    } else if (m === 'orbit' && previous === 'walk') {
      UI.rig.goalTarget.set(WALK.pos.x, 1.5, WALK.pos.z);
      UI.rig.target.copy(UI.rig.goalTarget);
      UI.rig.gr = UI.rig.r = 75;
      UI.rig.gtheta = UI.rig.theta = WALK.yaw;
      UI.rig.gphi = UI.rig.phi = 0.72;
    } else if (m === 'orbit' && previous === 'tour') {
      UI.rig.goalTarget.copy(UI.rig.target);
      const offset = _camPos.copy(AG.app.camera.position).sub(UI.rig.target);
      const radius = Math.max(1, offset.length());
      UI.rig.gr = UI.rig.r = radius;
      UI.rig.gtheta = UI.rig.theta = Math.atan2(offset.x, offset.z);
      UI.rig.gphi = UI.rig.phi = Math.acos(U.clamp(offset.y / radius, -1, 1));
    }
    UI.mode = m;
    WALK.active = m === 'walk';
    TOUR.active = m === 'tour';
    if (TOUR.active) { TOUR.i = 0; TOUR.t = 0; TOUR.paused = false; }
    if (m !== 'orbit') {
      UI.setListOpen(false);
      UI.hideInfo();
      UI.setSettingsOpen(false);
    }
    UI.syncButtons();
    UI.updateViewport();
    if (TOUR.active) { fitTour(); updateTour(0); }
    if (WALK.active) updateWalk(0);
  };

  function pressed(id, on) {
    const el = $(id);
    if (!el) return;
    el.classList.toggle('on', on);
    el.setAttribute('aria-pressed', String(!!on));
  }

  UI.syncButtons = function () {
    pressed('#btnWalk', UI.mode === 'walk');
    pressed('#btnTour', UI.mode === 'tour');
    pressed('#btnLabels', AG.state.labels);
    pressed('#btnAuto', AG.state.autoTime);
    document.body.classList.toggle('walking', UI.mode === 'walk');
    document.body.dataset.view = UI.mode;
    syncTour();
    const hint = $('#walkHint');
    if (hint) hint.style.display = UI.mode === 'walk' ? 'flex' : 'none';
    for (const id of ['#btnZoomIn', '#btnZoomOut']) {
      const el = $(id);
      if (el) el.disabled = UI.mode !== 'orbit';
    }
  };

  const KEYMAP = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'w', ArrowLeft: 'a', ArrowDown: 's', ArrowRight: 'd',
    ShiftLeft: 'shift', ShiftRight: 'shift', Space: 'up', KeyC: 'down' };
  function editing(event) {
    return event.isComposing || (event.target instanceof Element &&
      (event.target.isContentEditable || event.target.matches('input,textarea,select')));
  }
  document.addEventListener('keyup', e => { if (KEYMAP[e.code]) WALK.keys[KEYMAP[e.code]] = false; });
  document.addEventListener('mousemove', e => {
    if (!WALK.active || !UI.app || document.pointerLockElement !== UI.app.renderer.domElement) return;
    WALK.yaw -= e.movementX * 0.0022;
    WALK.pitch = U.clamp(WALK.pitch - e.movementY * 0.0019, -1.35, 1.2);
  });

  /* 碰撞 */
  function blocked(x, z, y) {
    if (AG.World.sceneryBlocks(x,z,y-EYE_HEIGHT)) return true;
    for (const c of walkObstacles) {
      if (c.h > 0.6 && y > c.h + 1.0) continue;
      if (Math.abs(x - c.x) < c.hw + 0.45 && Math.abs(z - c.z) < c.hd + 0.45) return true;
    }
    return false;
  }

  UI.canStandOutside = function (x,z) {
    const ground = walkFloor(x,z);
    return ground !== null && !blocked(x,z,ground+EYE_HEIGHT);
  };

  function canMove(x, z) {
    if (!WALK.fly && AG.FoodBridge.blocksStep(WALK.pos.x,WALK.pos.z,WALK.pos.y-EYE_HEIGHT,x,z)) return false;
    if (!WALK.fly && AG.GateLife?.blocksWing(x,z)) return false;
    if (AG.NPCs?.actorBlocked(WALK.pos.x,WALK.pos.z,x,z,WALK.pos.y-EYE_HEIGHT)) return false;
    const floor = walkFloor(x,z,WALK.pos.y-EYE_HEIGHT);
    if (floor === null && !(WALK.fly && WALK.pos.y > 3.5 && insideCampus(x, z))) return false;
    if (WALK.fly && roofHeight(x, z, 0) > WALK.pos.y) return false;
    return !blocked(x, z, WALK.fly ? WALK.pos.y : floor + EYE_HEIGHT);
  }

  // A sloped clearance envelope lifts the camera before reaching each roof.
  function roofHeight(x, z, slope) {
    let height = 0;
    for (const box of roofBounds) {
      const dx = Math.max(0, box.min.x - x, x - box.max.x);
      const dz = Math.max(0, box.min.z - z, z - box.max.z);
      if (slope || (dx === 0 && dz === 0)) height = Math.max(height, box.max.y + 1.5 - slope * Math.hypot(dx, dz));
    }
    return height;
  }

  function clearRoofs(position) {
    if (position.y < highestRoof + 3.5) {
      position.y = Math.max(position.y, roofHeight(position.x, position.z, 0.9) + 2);
    }
  }

  function updateWalk(dt) {
    const k = WALK.keys;
    const sprint = k.shift ? 2.1 : 1;
    const speed = 5.0 * sprint * (WALK.fly ? 2.6 : 1);
    const touch = WALK.held;
    const forward = Number(!!k.w || touch.has('w')) - Number(!!k.s || touch.has('s'));
    const side = Number(!!k.d || touch.has('d')) - Number(!!k.a || touch.has('a'));
    const moving = forward !== 0 || side !== 0;

    // 水平移动 + 分轴碰撞
    if (moving) {
      const stride = speed * dt / Math.hypot(forward, side);
      const sine = Math.sin(WALK.yaw), cosine = Math.cos(WALK.yaw);
      const nx = WALK.pos.x + (side * cosine - forward * sine) * stride;
      const nz = WALK.pos.z - (forward * cosine + side * sine) * stride;
      if (canMove(nx, WALK.pos.z)) WALK.pos.x = nx;
      if (canMove(WALK.pos.x, nz)) WALK.pos.z = nz;
    }

    // 垂直
    const floor = walkFloor(WALK.pos.x,WALK.pos.z,WALK.pos.y-EYE_HEIGHT);
    if (WALK.fly) {
      if (k.up) WALK.pos.y += 9 * dt * sprint;
      if (k.down) WALK.pos.y -= 9 * dt * sprint;
      const minEye = Math.max(floor === null ? 3.7 : floor + EYE_HEIGHT, roofHeight(WALK.pos.x, WALK.pos.z, 0));
      WALK.pos.y = U.clamp(WALK.pos.y, minEye, 120);
      if (k.down && floor !== null && WALK.pos.y <= floor + EYE_HEIGHT + 0.01) WALK.fly = false;
    } else {
      WALK.pos.y = (floor ?? 0) + EYE_HEIGHT;
    }

    // 步行起伏
    if (moving && !WALK.fly) WALK.bob += dt * (k.shift ? 13 : 9);
    const bobY = moving && !WALK.fly ? Math.sin(WALK.bob) * 0.045 : 0;

    AG.app.camera.position.set(WALK.pos.x, WALK.pos.y + bobY, WALK.pos.z);
    AG.app.camera.quaternion.setFromEuler(new THREE.Euler(WALK.pitch, WALK.yaw, 0, 'YXZ'));
    UI.rig.target.copy(WALK.pos);
    UI.rig.target.y = 1.5;
  }

  function updateTour(dt) {
    const f = TOUR.frames;
    if (!TOUR.paused && !UI.listOpen && !UI.settingsOpen) TOUR.t += dt / 8;
    if (TOUR.t >= 1) {
      const elapsed = Math.floor(TOUR.t);
      TOUR.t -= elapsed;
      TOUR.i = (TOUR.i + elapsed) % f.length;
      syncTour();
    }
    const a = f[TOUR.i], b = f[(TOUR.i + 1) % f.length];
    // Stop for three seconds before moving to the next landmark.
    const e = U.smoothstep(0.375, 1, TOUR.t);
    _camPos.set(
      U.lerp(a.p[0], b.p[0], e), U.lerp(a.p[1], b.p[1], e) + 12 * Math.sin(Math.PI * e), U.lerp(a.p[2], b.p[2], e)
    );
    _camLook.set(
      U.lerp(a.l[0], b.l[0], e), U.lerp(a.l[1], b.l[1], e), U.lerp(a.l[2], b.l[2], e)
    );
    clearRoofs(_camPos);
    AG.app.camera.position.copy(_camPos);
    AG.app.camera.lookAt(_camLook);
    UI.rig.target.copy(_camLook);
  }

  UI.updateCamera = function (dt) {
    if (AG.RoomView.active) AG.RoomView.updateCamera(dt);
    else if (AG.Transit?.riding) AG.Transit.updateCamera();
    else if (WALK.active) updateWalk(dt);
    else if (TOUR.active) updateTour(dt);
    else UI.rig.update(dt);
    // From several hundred metres up, a 0.5 m near plane loses the depth
    // precision needed to separate roads, stripes, water and turf.
    const camera = AG.app.camera;
    const near = UI.mode === 'orbit' && !AG.Interiors.active
      ? Math.max(0.5, Math.floor((camera.position.y - 110) * 0.45)) : AG.RoomView.active ? 0.06 : 0.35;
    const far = AG.RoomView.active ? 210 : 2200;
    if (camera.near !== near || camera.far !== far) {
      camera.near = near;
      camera.far = far;
      camera.updateProjectionMatrix();
    }
    updateLabels();
  };

  /* 远景只保留少量地标，近景按屏幕像素间距避让。 */
  function labelTex(name) {
    const raw = document.createElement('canvas');
    const type = '600 32px "Microsoft YaHei","PingFang SC",sans-serif';
    const ctx = raw.getContext('2d');
    ctx.font = type;
    raw.width = Math.ceil(ctx.measureText(name).width + 38);
    raw.height = 58;
    ctx.font = type;
    ctx.fillStyle = 'rgba(18,62,91,.95)';
    ctx.fillRect(0, 0, raw.width, 50);
    ctx.beginPath(); ctx.moveTo(raw.width / 2 - 7, 49); ctx.lineTo(raw.width / 2 + 7, 49); ctx.lineTo(raw.width / 2, 57); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(name, raw.width / 2, 26);
    const tex = new THREE.CanvasTexture(raw);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  UI.buildLabels = function () {
    UI.labelGroup = new THREE.Group();
    UI.labelLayer = document.createElement('div');
    UI.labelLayer.className = 'worldLabels';
    UI.labelLayer.setAttribute('aria-hidden', 'true');
    $('#stage').appendChild(UI.labelLayer);
    const buildings = Object.values(AG.World.bld || {});
    (AG.World.labels || []).forEach(l => {
      const b = buildings.find(b => Math.abs(b.x - l.x) < 0.5 && Math.abs(b.z - l.z) < 0.5);
      const code = b ? b.code : /田径场/.test(l.name) ? 'D3' : null;
      const name = l.name.replace(/\s*（.*?）/g, '').replace(/\s*·\s*看台/, '').trim();
      const map = labelTex(name);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
      sp.center.set(0.5, 0);
      sp.position.set(l.x, l.y, l.z);
      sp.renderOrder = 25;
      sp.userData.code = code;
      const label = document.createElement('span');
      label.className = 'worldLabel'; label.textContent = name;
      UI.labelLayer.appendChild(label);
      sp.userData.element = label;
      sp.userData.priority = (['A0', 'D3', 'C10', 'B3', 'A9', 'C12', 'A2'].includes(code) || /^1号门/.test(name)) ? 4 : 0;
      UI.labelGroup.add(sp);
    });
    UI.labelOrder = UI.labelGroup.children.slice();
    // Measure once, before toggling visibility. The screen label stays at native
    // display resolution even if the mobile renderer reduces its pixel ratio.
    for (const sp of UI.labelOrder) {
      const d = sp.userData;
      d.pixelWidth = d.element.offsetWidth;
      d.pixelHeight = d.element.offsetHeight + 4;
      d.element.hidden = true;
    }
  };

  const projected = new THREE.Vector3();
  function updateLabels() {
    if (!UI.labelGroup) return;
    UI.labelGroup.visible = !!AG.state.labels && UI.mode === 'orbit' && !(AG.Interiors && AG.Interiors.active);
    UI.labelLayer.hidden = !UI.labelGroup.visible;
    if (!UI.labelGroup.visible) return;
    const cam = AG.app.camera;
    cam.updateMatrixWorld();
    const view = UI.view;
    const el = UI.app.renderer.domElement, w = el.clientWidth, h = el.clientHeight;
    const factor = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / h;
    const wide = view.width >= 700;
    const far = UI.rig.r > (UI.rig.homeDistance || 600) * 0.60;
    const limit = far ? (wide ? 7 : 4) : (wide ? 14 : 6);
    for (const sp of UI.labelOrder) {
      const data = sp.userData;
      data.depth = -projected.copy(sp.position).applyMatrix4(cam.matrixWorldInverse).z;
      data.score = (UI.activeInfo && UI.activeInfo === data.code ? 10000 : 0) + (far ? data.priority * 300 : 0) - data.depth;
    }
    UI.labelOrder.sort((a,b) => b.userData.score - a.userData.score);
    const placed = [];
    for (const sp of UI.labelOrder) {
      sp.visible = false;
      const d = sp.userData;
      if (UI.activeInfo && d.code !== UI.activeInfo) continue;
      if (placed.length >= limit || d.depth <= 1) continue;
      projected.copy(sp.position).project(cam);
      const px = (projected.x + 1) * w / 2, py = (1 - projected.y) * h / 2;
      const width = d.pixelWidth, height = d.pixelHeight;
      const x = px - width / 2, y = py - height;
      if (x < view.left + 3 || x + width > view.right - 3 || y < view.top || py > view.bottom) continue;
      if (view.controls.some(r => x < r.right + 2 && x + width > r.left - 2 && y < r.bottom + 2 && py > r.top - 2)) continue;
      if (placed.some(r => x < r.x + r.width + 10 && x + width + 10 > r.x && y < r.y + r.height + 11 && py + 11 > r.y)) continue;
      sp.scale.set(width * d.depth * factor, height * d.depth * factor, 1);
      sp.visible = true;
      d.element.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      d.hit = { x, y, width, height };
      placed.push(d.hit);
    }
    for (const sp of UI.labelOrder) {
      if (sp.userData.element.hidden === sp.visible) sp.userData.element.hidden = !sp.visible;
    }
  }

  UI.teleport = function (x, z) {
    AG.Transit?.cancelRide();
    if (AG.Interiors && AG.Interiors.active) UI.closeInterior(true);
    if (TOUR.active) UI.setMode('orbit');
    UI.rig.atHome = false;
    if (WALK.active) {
      placeWalker(x, z);
      WALK.pitch = -0.05;
    } else {
      UI.hideInfo();
      UI.rig.goalTarget.set(x, 0, z);
      UI.rig.gr = Math.min(UI.rig.gr, 230);
    }
  };

  const CARD_GROUP = { A: '教学与科研', B: '学院与交流', C: '学生生活', D: '体育场馆', E: '实训与配套', Z: '学生生活' };
  const guideCodes = { A9: 'P1', C12: 'P2西', C13: 'P2东' };
  const displayCode = code => guideCodes[code] || code;
  function groupFor(code) {
    return code === 'EXP2' ? '学生生活' : (CARD_GROUP[code.charAt(0)] || '校园设施');
  }

  function buildingData(code) {
    if (AG.World.bld[code]) return AG.World.bld[code];
    if (code === 'D3') {
      if (AG.World.track && Number.isFinite(AG.World.track.standX)) return { x: AG.World.track.standX, z: AG.World.track.cz, w: 12, d: AG.World.track.standLength, h: 9 };
      const stand = AG.World.mapShapes.find(s => s.name === '看台');
      if (stand) return Object.assign({ h: 8 }, stand);
    }
    return null;
  }

  function blockCorners(b) {
    const corners = [];
    for (const dx of [-b.w / 2, b.w / 2]) for (const dz of [-b.d / 2, b.d / 2]) {
      corners.push(new THREE.Vector3(b.x + dx, 0, b.z + dz), new THREE.Vector3(b.x + dx, b.h || 0, b.z + dz));
    }
    return corners;
  }
  // Perimeter of the model plinth, including the streets outside the main site.
  function boundary() {
    const outline = AG.World.siteOutline;
    return outline && outline.length >= 3 ? outline : [[-317,-227],[257,-227],[257,207],[-317,207]];
  }
  function campusCorners() {
    const points = boundary().map(([x,z]) => new THREE.Vector3(x, 0, z));
    for (const b of AG.World.colliders) points.push(...blockCorners({ x: b.x, z: b.z, w: b.hw * 2, d: b.hd * 2, h: b.h }));
    for (const s of AG.World.mapShapes) {
      if (s.name && s.w && s.d) points.push(...blockCorners(s));
    }
    for (const l of AG.World.labels) points.push(new THREE.Vector3(l.x, l.y, l.z));
    return points;
  }

  UI.updateViewport = function () {
    const el = UI.app.renderer.domElement;
    const w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight;
    const view = { left: 0, top: 0, right: w, bottom: h };
    if (!$('#hud').classList.contains('hidden') && UI.mode === 'orbit') {
      const header = $('.topbar'), nav = $('.navActions');
      if (header) view.top = Math.min(h * 0.22, header.getBoundingClientRect().bottom);
      if (nav) {
        const r = nav.getBoundingClientRect();
        if (r.height && r.top > h * 0.6) view.bottom = r.top;
      }
      const detail = $('#infoCard.open') || $('#interior.open');
      for (const panel of [$('#infoList.open'), detail]) {
        if (!panel) continue;
        const r = panel.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        if (r.width < w * 0.55) {
          if (r.right < w * 0.58) view.left = Math.max(view.left, r.right + 8);
          else if (r.left > w * 0.42) view.right = Math.min(view.right, r.left - 8);
        } else if (detail === panel && r.top > h * 0.26) {
          view.bottom = Math.min(view.bottom, r.top - 4);
        }
      }
    }
    view.controls = $('#hud').classList.contains('hidden') ? [] : ['.mapTools', '.mini', '.gestureHint', '.viewFoot'].map(s => {
      const node = $(s);
      return node && node.getBoundingClientRect();
    }).filter(r => r && r.width && r.height);
    view.width = Math.max(1, view.right - view.left);
    view.height = Math.max(1, view.bottom - view.top);
    UI.view = view;
    UI.app.camera.setViewOffset(w, h, (w - view.left - view.right) / 2, (h - view.top - view.bottom) / 2, w, h);
  };

  function fitDistance(points, target, theta, phi, fill, center) {
    const cam = UI.app.camera, el = UI.rig.dom;
    const halfY = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const tx = halfY * cam.aspect * UI.view.width / el.clientWidth * fill;
    const ty = halfY * UI.view.height / el.clientHeight * fill;
    const s = Math.sin(theta), c = Math.cos(theta), sp = Math.sin(phi), cp = Math.cos(phi);
    let radius = 22;
    let xMax = -Infinity, xMin = Infinity, yMax = -Infinity, yMin = Infinity;
    for (const p of points) {
      const x = p.x - target.x, y = p.y - target.y, z = p.z - target.z;
      const radial = s * x + c * z;
      const depth = radial * sp + y * cp;
      const rx = c * x - s * z, ry = -radial * cp + y * sp;
      radius = Math.max(radius, depth + Math.abs(rx) / tx, depth + Math.abs(ry) / ty);
      xMax = Math.max(xMax, rx + depth * tx);
      xMin = Math.min(xMin, rx - depth * tx);
      yMax = Math.max(yMax, ry + depth * ty);
      yMin = Math.min(yMin, ry - depth * ty);
    }
    if (!center) return radius;
    // Balance the two limiting edges in camera space; near roofs project larger
    // than the far campus edge. Keep the orbit pivot at its ground-level height.
    let dx = (xMax + xMin) / 2, dy = (yMax + yMin) / 2;
    radius = Math.max(22, (xMax - xMin) / (2 * tx), (yMax - yMin) / (2 * ty));
    // Center the spare screen dimension as well, using the actual perspective
    // depths of its two extremal points.
    for (let pass = 0; pass < 3; pass++) {
      let left = Infinity, right = -Infinity, low = Infinity, high = -Infinity;
      let ld, rd, bd, td;
      for (const p of points) {
        const x = p.x - target.x, y = p.y - target.y, z = p.z - target.z;
        const radial = s * x + c * z;
        const depth = radius - radial * sp - y * cp;
        const rx = (c * x - s * z - dx) / depth, ry = (-radial * cp + y * sp - dy) / depth;
        if (rx < left) { left = rx; ld = depth; }
        if (rx > right) { right = rx; rd = depth; }
        if (ry < low) { low = ry; bd = depth; }
        if (ry > high) { high = ry; td = depth; }
      }
      dx += (left + right) / (1 / ld + 1 / rd);
      dy += (low + high) / (1 / bd + 1 / td);
    }
    const alongRay = -dy * sp / cp;
    target.x += c * dx - s * cp * dy + s * sp * alongRay;
    target.z += -s * dx - c * cp * dy + c * sp * alongRay;
    return radius - alongRay;
  }

  UI.fitHome = function (immediate) {
    const rig = UI.rig;
    UI.updateViewport();
    const view = UI.view;
    const narrow = view.width < view.height * 0.88;
    rig.gtheta = narrow ? 1.48 : -0.16;
    rig.gphi = narrow ? 0.5 : (view.width > view.height * 2.4 ? 0.96 : 0.76);
    const points = UI.campusPoints;
    const box = new THREE.Box3().setFromPoints(points);
    box.getCenter(rig.goalTarget);
    rig.goalTarget.y = Math.min(14, rig.goalTarget.y);
    rig.homeDistance = fitDistance(points, rig.goalTarget, rig.gtheta, rig.gphi, 0.92, true);
    rig.gr = rig.homeDistance;
    rig.atHome = true;
    if (immediate) rig.apply(0);
  };

  UI.home = function () {
    UI.setMode('orbit');
    if (AG.Interiors.active) UI.closeInterior(true);
    UI.hideInfo();
    UI.setSettingsOpen(false);
    if (innerWidth < 1100) UI.setListOpen(false);
    UI.fitHome(false);
  };

  UI.onResize = function () {
    if (!UI.rig) return;
    UI.updateViewport();
    if (UI.mode === 'orbit' && UI.rig.atHome && !AG.Interiors.active) UI.fitHome(true);
    else if (UI.activeInfo && !AG.Interiors.active) focusBuilding(UI.activeInfo);
    else if (TOUR.active) { fitTour(); updateTour(0); }
  };

  function focusBuilding(code) {
    const b = buildingData(code);
    if (!b) return;
    UI.updateViewport();
    const rig = UI.rig;
    rig.atHome = false;
    const group = b.group;
    const bounds = group ? new THREE.Box3().setFromObject(group) : null;
    if(code==='D3' && bounds && UI.buildingView==='overview')bounds.expandByObject(AG.World.track.standGroup);
    const shape = bounds && !bounds.isEmpty() ? {
      x: (bounds.min.x + bounds.max.x) / 2, z: (bounds.min.z + bounds.max.z) / 2,
      w: bounds.max.x - bounds.min.x, d: bounds.max.z - bounds.min.z, h: bounds.max.y
    } : b;
    rig.goalTarget.set(shape.x, shape.h * 0.47, shape.z);
    const overview = UI.buildingView === 'overview';
    rig.gphi = overview ? 0.50 : 1.08;
    // Approach the chemistry building from the wing end so its recessed link stays in view.
    rig.gtheta = entranceAngle(code) + (overview || code === 'B5' ? -0.46 : 0.18);
    rig.gr = Math.max(52, fitDistance(blockCorners(shape), rig.goalTarget, rig.gtheta, rig.gphi, 0.68));
  }

  UI.setBuildingView = function (view) {
    if (!UI.activeInfo || (view !== 'entrance' && view !== 'overview')) return;
    UI.buildingView = view;
    pressed('#viewFront', view === 'entrance');
    pressed('#viewBird', view === 'overview');
    focusBuilding(UI.activeInfo);
  };

  UI.showInfo = function (code) {
    const info = AG.World && AG.World.info ? AG.World.info[code] : null;
    if (!info) return;
    const card = $('#infoCard');
    if (!card) return;
    if (AG.Interiors.active) UI.closeInterior(true);
    UI.setMode('orbit');
    UI.setSettingsOpen(false);
    UI.setListOpen(false);
    $('#icCode').textContent = displayCode(info.code);
    $('#icName').textContent = info.name;
    $('#icSub').textContent = info.sub || '';
    const box = $('#icFloors');
    box.innerHTML = '';
    (info.floors || []).forEach((fr) => {
      const row = document.createElement('div');
      row.className = 'fr';
      const b = document.createElement('b');
      b.textContent = fr.f;
      const s = document.createElement('span');
      s.textContent = fr.t;
      row.appendChild(b); row.appendChild(s);
      box.appendChild(row);
    });
    $('#icNote').textContent = info.note || '';
    $('#btnSkywalk').hidden = code !== 'C10';
    $('#btnNightView').hidden = code !== 'A0' && code !== 'A9';
    card.classList.add('open');
    UI.activeInfo = code;
    UI.setBuildingView('entrance');
    // 楼内资料可用性
    const bi = $('#btnInterior'), hint = $('#icHint');
    const prog = AG.World.program && AG.World.program[code];
    if (bi) {
      bi.disabled = !prog;
      bi.style.opacity = prog ? '1' : '.45';
      bi.style.cursor = prog ? 'pointer' : 'default';
      bi.textContent = prog ? '查看楼层' : '暂无楼层';
    }
    if (hint) {
      hint.textContent = prog ? prog.floors + ' 层 · ' + (FL_KIND[prog.kind] || '') : '';
    }
  };

  const FL_KIND = {
    library: '图书馆', teach: '教学楼', lab: '实验楼', office: '办公楼',
    dorm: '公寓', canteen: '食堂', gym: '场馆', service: '服务中心'
  };
  UI.FL_KIND = FL_KIND;

  const ROOM_KIND = {
    class: '教室', lab: '实验室', office: '办公', meeting: '会议室',
    study: '自习 · 共享空间', shelf: '书库 · 阅览', dorm: '宿舍',
    canteen: '餐厅 · 后厨', gym: '运动场馆', store: '库房 · 设备',
    hall: '大厅 · 报告厅', service: '服务窗口'
  };

  UI.hideInfo = function () {
    const card = $('#infoCard');
    if (card) card.classList.remove('open');
    UI.activeInfo = null;
    if (UI.app) UI.updateViewport();
  };

  const normalize = s => String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  UI.buildInfoList = function () {
    const body = $('#ilBody');
    if (!body) return;
    const search = $('#buildingSearch');
    const query = normalize(search && search.value);
    body.replaceChildren();
    const groups = new Map();
    const entries = Object.values(AG.World.info).sort((a,b) => a.code.localeCompare(b.code, 'en', { numeric: true }));
    for (const info of entries) {
      const group = groupFor(info.code);
      const seq = (info.code.match(/^C([1-9])$/) || [])[1];
      const teaching = (info.code.match(/^A([123])$/) || [])[1];
      const aliases = { A0: '图书馆 图文中心 图文信息楼', C10: '一食堂 第一食堂 1号食堂', A8: '二食堂 第二食堂 2号食堂',
        C12: '宿舍 十号公寓 10号楼 十号楼 十号学生公寓西楼', C13: '宿舍 十号公寓 10号楼 十号楼 十号学生公寓东楼',
        B1: '经管 经济 外语', B3: '电信 计算机 人工智能', B5: '环境 化学 化工', D3: '体育场 操场 跑道 足球场', EXP2:'二号门 2号门 取件 寄件 驿站 快递' };
      const alias = (aliases[info.code] || '') + (seq ? '宿舍 ' + seq + '号楼 ' + seq + '号公寓 ' + '一二三四五六七八九'[seq - 1] + '号公寓' : '') +
        (teaching ? ' 教学' + teaching + '号楼 ' + teaching + '号教学楼 第' + '一二三'[teaching - 1] + '教学楼 ' + '一二三'[teaching - 1] + '教' : '');
      if (query && !normalize([info.name, group, info.code, displayCode(info.code), info.sub, alias].join(' ')).includes(query)) continue;
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(info);
    }
    const empty = $('#listEmpty');
    if (empty) empty.hidden = groups.size > 0;
    for (const [group, items] of groups) {
      const h = document.createElement('div');
      h.className = 'grp'; h.textContent = group;
      body.appendChild(h);
      for (const info of items) {
        const row = document.createElement('button');
        row.type = 'button'; row.className = 'row'; row.dataset.code = info.code;
        const b = document.createElement('b'), s = document.createElement('span');
        b.textContent = displayCode(info.code); s.textContent = info.name;
        row.append(b, s);
        row.addEventListener('click', () => { if (search) search.blur(); UI.showInfo(info.code); });
        body.appendChild(row);
      }
    }
  };

  UI.setListOpen = function (open) {
    if (open && AG.RoomView.active) UI.closeInterior(true);
    UI.listOpen = open;
    $('#infoList').classList.toggle('open', open);
    const btn = $('#btnInfo');
    pressed('#btnInfo', open);
    btn.setAttribute('aria-expanded', String(open));
    if (open) { UI.buildInfoList(); UI.hideInfo(); UI.setSettingsOpen(false); }
    UI.updateViewport();
    if (UI.rig.atHome && UI.campusPoints) UI.fitHome(false);
  };
  UI.toggleInfoList = function () {
    if (AG.Interiors.active) UI.closeInterior(true);
    UI.setListOpen(!$('#infoList').classList.contains('open'));
  };
  UI.setSettingsOpen = function (open) {
    UI.settingsOpen = open;
    $('#panel').classList.toggle('open', open);
    $('#btnSettings').setAttribute('aria-expanded', String(open));
    pressed('#btnSettings', open);
    if (open) { UI.setListOpen(false); UI.hideInfo(); }
    UI.updateViewport();
  };

  /* ------------------------------------------------------------
     楼内剖切视图（36-interiors）
     ------------------------------------------------------------ */
  UI.openInterior = function (code) {
    code = code || UI.activeInfo;
    if (!code || !AG.Interiors) return;
    if (UI.mode !== 'orbit') UI.setMode('orbit');
    UI.roomIndex = null;
    UI.roomDetail = '';
    if (AG.Interiors.open(code)) {
      UI.setListOpen(false);
      UI.hideInfo();
      UI.roomDetail = '';
      UI.rig.atHome = false;
      UI.updateViewport();
      UI.setActiveFloorBtn();
      UI.toast('楼内剖切 · ' + (AG.World.info[code] ? AG.World.info[code].name : code));
    }
  };

  UI.interiorPanelOff = function () {
    const p = $('#interior');
    if (p) p.classList.remove('open');
  };

  UI.closeInterior = function (silent) {
    const code = AG.Interiors && AG.Interiors.active && AG.Interiors.active.code;
    if (AG.Interiors) AG.Interiors.close(true);
    UI.interiorPanelOff();
    UI.roomIndex = null;
    UI.roomDetail = '';
    UI.updateViewport();
    if (!silent && code) UI.showInfo(code);
  };

  UI.showInteriorPanel = function (code) {
    const I = AG.Interiors;
    if (!I || !I.active) return;
    const info = (AG.World.info || {})[code] || {};
    const p = $('#interior');
    if (!p) return;
    $('#ivCode').textContent = displayCode(code);
    $('#ivName').textContent = info.name || code;
    $('#ivSub').textContent = info.sub || '';
    const rec = I.cache[code];
    const floorKey = [code, I.active.floor, I.active.all].join('/');
    if (floorKey !== UI.roomFloorKey) {
      UI.roomIndex = null;
      UI.roomDetail = '';
      UI.roomFloorKey = floorKey;
    }
    $('#roomEnter').disabled = !!I.active.all;
    $('#ivTier').textContent = rec.floorsN + 'F · ' + (FL_KIND[rec.plan.kind] || '');
    $('#ivFloorH').textContent = rec.fh.toFixed(1);
    p.classList.add('open');
    UI.setActiveFloorBtn();

    const d = I.desc(code, I.active.floor);
    const rooms = I.floorList(code, I.active.floor);
    let area = 0;
    rooms.forEach((r) => { area += r.area; });
    $('#ivRoomsN').textContent = rooms.length;
    $('#ivArea').textContent = area;

    const box = $('#ivRoomList');
    box.innerHTML = '';
    rooms.forEach((r, i) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'r';
      row.classList.toggle('act', UI.roomIndex === i);
      const s = document.createElement('span');
      s.textContent = r.name;
      const e = document.createElement('em');
      e.textContent = r.area + ' m²';
      row.appendChild(s); row.appendChild(e);
      row.addEventListener('click', () => UI.selectRoom(code, i));
      box.appendChild(row);
    });

    const det = $('#ivDetail');
    if (UI.roomDetail) {
      det.innerHTML = UI.roomDetail;
      det.classList.add('on');
    } else {
      det.classList.remove('on');
    }
    void d;
  };

  UI.setActiveFloorBtn = function () {
    const I = AG.Interiors;
    if (!I || !I.active) return;
    const rec = I.cache[I.active.code];
    const box = $('#ivFloors');
    if (!box) return;
    if (box.childElementCount !== rec.floorsN + 1) {
      box.innerHTML = '';
      const all = document.createElement('button');
      all.className = 'all';
      all.textContent = '全楼';
      all.addEventListener('click', () => {
        UI.roomDetail = '';
        AG.Interiors.setAll(true);
      });
      box.appendChild(all);
      for (let f = rec.floorsN; f >= 1; f--) {
        const b = document.createElement('button');
        b.textContent = f + 'F';
        b.dataset.f = f;
        b.addEventListener('click', () => {
          AG.Interiors.setFloor(f);
          UI.roomDetail = '';
          UI.showInteriorPanel(I.active.code);
        });
        box.appendChild(b);
      }
    }
    Array.prototype.forEach.call(box.children, (b) => {
      const active = b.dataset.f ? !I.active.all && Number(b.dataset.f) === I.active.floor : !!I.active.all;
      b.classList.toggle('on', active);
      b.setAttribute('aria-pressed', String(active));
    });
  };

  UI.selectRoom = function (code, idx) {
    const I = AG.Interiors;
    if (!I || !I.active) return;
    const rec = I.cache[code];
    if (I.active.all) I.setFloor(I.active.floor);
    const d = I.desc(code, I.active.floor);
    const r = d.layout.rooms[idx];
    if (!r) return;
    UI.roomIndex = idx;
    r.floor = I.active.floor;
    UI.roomDetail = UI.roomHtml(r,d.layout);
    const rows = $('#ivRoomList').children;
    Array.prototype.forEach.call(rows, (el, i) => el.classList.toggle('act', i === idx));
    const det = $('#ivDetail');
    det.innerHTML = UI.roomDetail;
    det.classList.add('on');
    // 视角对准该房间
    UI.updateViewport();
    const center=AG.World.floorToWorld(rec.bld,(r.x0+r.x1)/2,(r.z0+r.z1)/2);
    const swap=!!rec.bld.frontSin;
    const shape={...center,w:swap?r.d:r.w,d:swap?r.w:r.d,h:Math.min(3,d.layout.fh)};
    const rig = UI.rig;
    rig.goalTarget.set(shape.x, d.layout.y0 + shape.h * 0.45, shape.z);
    rig.gphi = 0.67;
    rig.gtheta = (rec.bld.frontYaw||0)+(r.w<r.d?.35:1.12);
    const corners = blockCorners(shape);
    corners.forEach(v => {v.y += d.layout.y0;});
    rig.gr = Math.max(5, fitDistance(corners, rig.goalTarget, rig.gtheta, rig.gphi, 0.83));
  };

  UI.roomHtml = function (r,layout) {
    const kindLabel = ({bath:'淋浴与更衣', laundry:'洗衣与烘干'})[r.wetUse] || ROOM_KIND[r.kind] || '房间';
    const bedCount = r.kind==='dorm' ? r.solids?.filter(s=>s.fixture==='loftBed').length : 0;
    let facilities = '';
    if (bedCount) facilities = bedCount+' 张上铺，每人配书桌、坐凳和衣柜';
    if (r.wetUse==='bath') {
      const stalls=layout?.privacyDoors?.filter(door=>door.room===r).length;
      facilities=(stalls ? stalls+' 个' : '')+'可从内上锁的独立淋浴隔间';
    }
    if (r.wetUse==='laundry') facilities = '滚筒洗衣机、烘干机、清洗池和折衣台';
    return '<b>' + r.name + '</b> · ' + kindLabel +
      '<br>约 ' + Math.round(r.w * r.d) + ' m² · 开间 ' + r.w.toFixed(1) + ' × 进深 ' + r.d.toFixed(1) + ' m' +
        (facilities ? '<br>'+facilities : '') +
        '<br>' + r.floor + 'F · ' + (r.wetUse || r.kind==='dorm' ? '宿舍空间按游览需要设计' : '示意排布（按公开楼层资料归纳）');
  };

  UI.pickRoom = function (e) {
    const I = AG.Interiors;
    if (!I || !I.active) return false;
    const r = I.pick(e.clientX, e.clientY);
    if (!r) return false;
    UI.selectRoom(I.active.code, r.index);
    UI.toast(r.floor + 'F · ' + r.name + ' · 约 ' + r.area + ' m²');
    return true;
  };


  /* ------------------------------------------------------------
     拾取
     ------------------------------------------------------------ */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function prepareBuildingPicking() {
    UI.pickBuildings = [];
    for (const code of Object.keys(AG.World.info)) {
      const b = buildingData(code);
      if (!b) continue;
      const bounds = b.group ? new THREE.Box3().setFromObject(b.group) : new THREE.Box3().setFromPoints(blockCorners(b));
      UI.pickBuildings.push({ code, group: b.group, bounds });
    }
  }

  const intersection = new THREE.Vector3();
  function pickAt(cx, cy) {
    const rect = UI.rig.dom.getBoundingClientRect();
    cx -= rect.left; cy -= rect.top;
    if (UI.labelGroup && UI.labelGroup.visible) {
      for (const sp of UI.labelOrder) {
        const d = sp.userData, r = d.hit;
        if (sp.visible && d.code && r && cx >= r.x && cx <= r.x + r.width && cy >= r.y && cy <= r.y + r.height) {
          return { label: AG.World.info[d.code].name, activate: () => UI.showInfo(d.code) };
        }
      }
    }
    ndc.set(cx / rect.width * 2 - 1, 1 - cy / rect.height * 2);
    raycaster.setFromCamera(ndc, UI.app.camera);
    const ordinary = raycaster.intersectObjects(UI.app.world.interactables, true)[0];
    let best = null, distance = Infinity;
    if (ordinary) {
      let obj = ordinary.object;
      while (obj && !obj.userData.interact) obj = obj.parent;
      if (obj) {
        const interaction = obj.userData.interact;
        best = { label: interaction.label, activate: () => interaction.action(obj) };
        distance = ordinary.distance;
      }
    }
    for (const b of UI.pickBuildings) {
      if (!raycaster.ray.intersectBox(b.bounds, intersection)) continue;
      const entry = intersection.distanceTo(raycaster.ray.origin);
      if (entry > distance + 0.01) continue;
      const hit = b.group ? raycaster.intersectObject(b.group, true)[0] : { distance: entry };
      if (!hit || hit.distance > distance + 0.01) continue;
      distance = hit.distance;
      best = { label: AG.World.info[b.code].name, activate: () => UI.showInfo(b.code) };
    }
    return best;
  }

  /* ------------------------------------------------------------
     音频
     ------------------------------------------------------------ */
  AG.Audio = {
    ctx: null,
    nodes: null,
    enabled: false,
    start() {
      if (this.ctx) { this.ctx.resume(); this.enabled=true; return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;
      AG.audioCtx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);

      // 雨声：白噪声 + 滤波
      const len = ctx.sampleRate * 4;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 340;
      const rainGain = ctx.createGain(); rainGain.gain.value = 0.0;
      src.connect(hp); hp.connect(lp); lp.connect(rainGain); rainGain.connect(master);
      src.start();

      // 城市低频嗡鸣
      const hum = ctx.createGain(); hum.gain.value = 0.035;
      [55, 82.5, 110].forEach((f) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
        const g = ctx.createGain(); g.gain.value = f === 55 ? 0.5 : 0.22;
        o.connect(g); g.connect(hum); o.start();
      });
      hum.connect(master);

      const windFilter=ctx.createBiquadFilter();
      windFilter.type='bandpass';windFilter.frequency.value=285;windFilter.Q.value=.45;
      const windGain=ctx.createGain();windGain.gain.value=0;
      src.connect(windFilter);windFilter.connect(windGain);windGain.connect(master);
      this.nodes={master,rainGain,hum,rainFilter:lp,windGain};
      this.enabled = true;
    },
    stop() {
      if (!this.ctx) return;
      this.ctx.suspend();
      this.enabled = false;
    },
    setRain(v) {
      if (!this.nodes) return;
      const wet = AG.state.weather === 'rain' || AG.state.weather === 'storm';
      const indoors=!!(AG.RoomView?.active || AG.Interiors?.active || AG.Transit?.riding);
      const now=this.ctx.currentTime, wind=Math.min(1,(AG.Weather.wind?.length() || 0)/7);
      this.nodes.rainGain.gain.setTargetAtTime(wet ? (indoors?.036:.14)*Math.pow(v,.77) : 0,now,.46);
      this.nodes.rainFilter.frequency.setTargetAtTime(indoors ? 720 : 3300,now,.32);
      this.nodes.windGain.gain.setTargetAtTime((.008+.073*wind)*(indoors?.20:1),now,.55);
      this.sheltered=indoors;
    },
    thunder(strength) {
      if (!this.ctx || !this.enabled) return;
      const ctx = this.ctx;
      const t0 = ctx.currentTime + 0.1 + Math.random() * 0.5;
      const len = ctx.sampleRate * 2.4;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const k = Math.pow(1 - i / len, 2.2);
        d[i] = (Math.random() * 2 - 1) * k;
      }
      const src = ctx.createBufferSource(); src.buffer = buf;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 0.7;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime((this.sheltered?.19:.46)*strength, t0 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.2);
      src.connect(lp); lp.connect(g); g.connect(this.nodes.master);
      src.onended=()=>{src.disconnect();lp.disconnect();g.disconnect();};
      src.start(t0); src.stop(t0 + 2.4);
    }
  };

  /* ------------------------------------------------------------
     初始化
     ------------------------------------------------------------ */
  UI.init = function (app) {
    UI.app = app;
    UI.rig = new CameraRig(app.camera, app.renderer.domElement);
    UI.campusPoints = campusCorners();
    const box = new THREE.Box3().setFromPoints(UI.campusPoints);
    const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
    const mapScale = Math.max((box.max.x - box.min.x + 14) / MM.w, (box.max.z - box.min.z + 14) / MM.h);
    MM.X0 = cx - MM.w * mapScale / 2; MM.X1 = cx + MM.w * mapScale / 2;
    MM.Z0 = cz - MM.h * mapScale / 2; MM.Z1 = cz + MM.h * mapScale / 2;
    prepareBuildingPicking();
    prepareNavigation();
    UI.updateViewport();
    UI.rig.hover = (e) => UI.doHover(e);
    UI.rig.click = (e) => UI.doClick(e);

    const tag = $('#tag');
    UI.tag = tag;

    // 场景内的 toast 事件
    U.bus.on('toast', (msg) => UI.toast(msg));

    /* 季节 */
    $$('[data-season]').forEach((el) => {
      el.addEventListener('click', () => UI.setSeason(el.dataset.season));
    });
    /* 天气 */
    $$('[data-weather]').forEach((el) => {
      el.addEventListener('click', () => UI.setWeather(el.dataset.weather));
    });

    /* 顶部按钮 */
    $('#btnSettings').addEventListener('click', () => UI.setSettingsOpen(!$('#panel').classList.contains('open')));
    const bind = (id, name, fn) => { const el = $(id); if (el) el.addEventListener(name, fn); };
    bind('#btnSettingsClose', 'click', () => UI.setSettingsOpen(false));
    bind('#btnListClose', 'click', () => UI.setListOpen(false));
    bind('#btnRestore', 'click', () => UI.toggleHUD());
    bind('#btnHome', 'click', () => UI.home());
    bind('#btnEnterBuilding','click',()=>{
      const code=UI.activeInfo;
      if(!code || !AG.World.program[code])return;
      UI.openInterior(code);
      AG.RoomView.enter({hall:true,portal:true});
    });
    bind('#btnWalkHere', 'click', () => UI.setMode('walk'));
    bind('#btnSkywalk', 'click', () => {
      const approach=AG.FoodBridge.approach;
      if (!approach) return;
      UI.setMode('walk');
      UI.teleport(approach.x,approach.z);
      WALK.fly=false; WALK.yaw=Math.PI/2; WALK.pitch=.08;
      UI.updateCamera(0);
    });
    bind('#viewFront', 'click', () => UI.setBuildingView('entrance'));
    bind('#viewBird', 'click', () => UI.setBuildingView('overview'));
    bind('#tourPrev', 'click', () => stepTour(-1));
    bind('#tourNext', 'click', () => stepTour(1));
    bind('#tourPlay', 'click', () => { TOUR.paused = !TOUR.paused; syncTour(); });
    bind('#btnZoomIn', 'click', () => { if (UI.mode === 'orbit') UI.rig.zoom(0.78); });
    bind('#btnZoomOut', 'click', () => { if (UI.mode === 'orbit') UI.rig.zoom(1 / 0.78); });
    bind('#buildingSearch', 'input', () => UI.buildInfoList());
    bind('#timeChip', 'click', () => UI.setSettingsOpen(true));
    function toggleNightScene() {
      const clock=CampusLighting.toggle(AG.state.time,AG.state.autoTime);
      AG.state.time=clock.hour;AG.state.autoTime=clock.auto;
      app.sky.update(0,app.t,AG.state.weather);
      app.sky.buildEnv();
      AG.World.update(0,app.t);
      UI.updateTimeChip();UI.syncButtons();
    }
    bind('#btnNight', 'click', toggleNightScene);
    bind('#btnNightView','click',()=>{
      const code=UI.activeInfo, building=AG.World.bld[code];
      if(!building || (code!=='A0' && code!=='A9')) return;
      if(!CampusLighting.nightAt(AG.state.time)) toggleNightScene();
      const library=code==='A0';
      UI.setMode('walk');
      UI.teleport(building.x+(library?82:52),building.z+(library?-29:3.6));
      const dx=building.x+(library?0:19.5)-WALK.pos.x;
      const dz=building.z+(library?1:4.1)-WALK.pos.z;
      WALK.fly=false;WALK.yaw=Math.atan2(-dx,-dz);
      WALK.pitch=Math.atan2((library?23:10.84)-WALK.pos.y,Math.hypot(dx,dz));
      UI.updateCamera(0);
    });
    $('#btnPath').addEventListener('click', () => {
      const on = !AG.NPCs.debug;
      AG.NPCs.setDebug(on);
      pressed('#btnPath', on);
      UI.toast(on ? '寻路可视化 · 已开启（青色为路网 / 绿色为实时路径）' : '寻路可视化 · 已关闭');
    });
    $('#btnUI').addEventListener('click', () => UI.toggleHUD());
    $('#btnAuto').addEventListener('click', () => {
      AG.state.autoTime = !AG.state.autoTime;
      CampusLighting.record(AG.state.time,AG.state.autoTime);
      pressed('#btnAuto', AG.state.autoTime);
      UI.toast(AG.state.autoTime ? '自动时间 · 24 小时循环' : '自动时间 · 已暂停');
    });
    $('#btnPhoto').addEventListener('click', () => UI.snapshot(false));
    $('#btn4k').addEventListener('click', () => UI.snapshot(true));

    // 漫游 / 巡航 / 楼名
    const bw = $('#btnWalk'); if (bw) bw.addEventListener('click', () => UI.setMode(UI.mode === 'walk' ? 'orbit' : 'walk'));
    const bt = $('#btnTour'); if (bt) bt.addEventListener('click', () => UI.setMode(UI.mode === 'tour' ? 'orbit' : 'tour'));
    const bl = $('#btnLabels');
    if (bl) bl.addEventListener('click', () => {
      AG.state.labels = !AG.state.labels;
      if (UI.labelGroup) UI.labelGroup.visible = AG.state.labels;
      pressed('#btnLabels', AG.state.labels);
      UI.toast(AG.state.labels ? '楼名标签 · 已显示' : '楼名标签 · 已隐藏');
    });
    // 楼宇资料
    const bi = $('#btnInfo');
    if (bi) bi.addEventListener('click', () => UI.toggleInfoList());
    const icc = $('#icClose');
    if (icc) icc.addEventListener('click', () => UI.hideInfo());
    // 楼内剖切
    const bint = $('#btnInterior');
    if (bint) bint.addEventListener('click', () => UI.openInterior(UI.activeInfo));
    const ivc = $('#ivClose');
    if (ivc) ivc.addEventListener('click', () => UI.closeInterior());
    const iv = $('#ivDetail');
    if (iv) iv.innerHTML = '';

    for (const [id, key] of [['#walkFwd', 'w'], ['#walkBack', 's'], ['#walkLeft', 'a'], ['#walkRight', 'd']]) {
      const button = $(id);
      if (!button) continue;
      button.style.touchAction = 'none';
      button.addEventListener('pointerdown', e => {
        if (!WALK.active && !AG.RoomView.active) return;
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        WALK.held.set(key, e.pointerId);
        button.classList.add('held');
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, e => {
        if (WALK.held.get(key) === e.pointerId) { WALK.held.delete(key); button.classList.remove('held'); }
      });
    }

    /* 滑杆 */
    const sTime = $('#sTime'), sRain = $('#sRain'), sExp = $('#sExp'), sBloom = $('#sBloom');
    sTime.addEventListener('input', () => {
      if (!CampusLighting.nightAt(AG.state.time) && CampusLighting.nightAt(Number(sTime.value))) {
        CampusLighting.record(AG.state.time,AG.state.autoTime);
      }
      AG.state.time = parseFloat(sTime.value);
      CampusLighting.paint(AG.state.time);
      AG.state.autoTime = false;
      pressed('#btnAuto', false);
    });
    sRain.addEventListener('input', () => {
      AG.state.rain = parseFloat(sRain.value);
      AG.rememberClimate();
      const pct=Math.round(AG.state.rain*100)+'%';
      $('#vRain').textContent=pct;sRain.setAttribute('aria-valuetext',pct);
      AG.Audio.setRain(AG.state.rain);
    });
    sExp.addEventListener('input', () => {
      AG.state.exposure = parseFloat(sExp.value);
      $('#vExp').textContent = AG.state.exposure.toFixed(2);
      app.fx.param('uExposure', AG.state.exposure);
    });
    sBloom.addEventListener('input', () => {
      AG.state.bloom = parseFloat(sBloom.value);
      $('#vBloom').textContent = AG.state.bloom.toFixed(2);
      app.fx.param('uStrength', AG.state.bloom);
    });

    sTime.addEventListener('change', () => {
      CampusLighting.record(AG.state.time,AG.state.autoTime);
      if (AG.app && AG.app.sky) {
        AG.app.sky.update(0.016, AG.app.t, AG.state.weather);
        AG.app.sky.buildEnv();
      }
    });

    /* 开关 */
    $$('[data-sw]').forEach((el) => {
      el.addEventListener('click', () => {
        const k = el.dataset.sw;
        AG.state[k] = !AG.state[k];
        el.classList.toggle('on', AG.state[k]);
        el.setAttribute('aria-pressed', String(!!AG.state[k]));
        if (k === 'shadows') app.renderer.shadowMap.enabled = AG.state.shadows;
        if (k === 'neon') { AG.World.neonOn = AG.state.neon; }
        if (k === 'audio') {
          if (AG.state.audio) { AG.Audio.start(); AG.Audio.setRain(AG.state.rain); }
          else AG.Audio.stop();
        }
        if (k === 'reflection' && AG.World.reflectionGroup) {
          AG.World.reflectionGroup.visible = AG.state.reflection;
        }
        UI.toast((el.textContent || k) + ' · ' + (AG.state[k] ? '开' : '关'));
      });
    });

    /* 键盘 */
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const k = e.key.toLowerCase();
      if (k === 'escape' && !e.isComposing) {
        if (editing(e)) e.target.blur();
        if ($('#panel').classList.contains('open') && AG.RoomView.active) UI.setSettingsOpen(false);
        else if (AG.RoomView.active) AG.RoomView.leave();
        else if (AG.Interiors.active) UI.closeInterior();
        else if ($('#panel').classList.contains('open')) UI.setSettingsOpen(false);
        else if ($('#infoCard').classList.contains('open')) UI.hideInfo();
        else if ($('#infoList').classList.contains('open')) UI.setListOpen(false);
        else if (UI.mode !== 'orbit') UI.setMode('orbit');
        else if ($('#hud').classList.contains('hidden')) UI.toggleHUD();
        return;
      }
      if (editing(e)) return;
      if (e.code === 'KeyE' && (WALK.active || AG.RoomView.active)) {
        e.preventDefault();
        if (!e.repeat && !AG.Transit?.interact()) AG.Doors.use();
        return;
      }
      if (AG.RoomView.active && /^(Key[WASD]|ShiftLeft|ShiftRight)$/.test(e.code)) {
        e.preventDefault(); WALK.keys[KEYMAP[e.code]] = true; return;
      }
      if (WALK.active && KEYMAP[e.code]) {
        if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        WALK.keys[KEYMAP[e.code]] = true;
        if (e.code === 'Space' || e.code === 'KeyC') WALK.fly = true;
        return;
      }
      if (e.repeat) return;
      if (k === '1') UI.setSeason('spring');
      else if (k === '2') UI.setSeason('summer');
      else if (k === '3') UI.setSeason('autumn');
      else if (k === '4') UI.setSeason('winter');
      else if (k === 'q') UI.setWeather('clear');
      else if (k === 'w') UI.setWeather('rain');
      else if (k === 'e') UI.setWeather('snow');
      else if (k === 'r') UI.setWeather('storm');
      else if (k === 'f') $('#btnWalk').click();
      else if (k === 'v') $('#btnTour').click();
      else if (k === 'l') $('#btnLabels').click();
      else if (k === 'h') UI.toggleHUD();
      else if (k === 'i') UI.toggleInfoList();
      else if (k === 'b') UI.openInterior(UI.activeInfo);
      else if (k === 'p') UI.snapshot(false);
      else if (k === 'd') $('#btnPath').click();
      else if (k === 't') $('#btnAuto').click();
      else if (k === 'home') { e.preventDefault(); UI.home(); }
    });

    /* 状态栏 */
    UI.statusEl = $('#statusTxt');

    UI.setSeason(AG.state.season, true);
    UI.setWeather(AG.state.weather, true);
    UI.updateTimeChip();
    UI.initMinimap();
    UI.buildLabels();
    UI.syncButtons();
    UI.setListOpen(innerWidth >= 1100);
    UI.fitHome(true);
    $$('[data-sw]').forEach(el => {
      el.classList.toggle('on', !!AG.state[el.dataset.sw]);
      el.setAttribute('aria-pressed', String(!!AG.state[el.dataset.sw]));
    });
    if (window.ResizeObserver) {
      const observer = new ResizeObserver(() => {
        if (!UI.rig) return;
        UI.updateViewport();
        if (UI.mode === 'orbit' && UI.rig.atHome && !AG.Interiors.active) UI.fitHome(false);
      });
      for (const el of [$('.topbar'), $('.navActions'), $('#infoCard'), $('#interior'), $('#infoList')]) if (el) observer.observe(el);
    }
  };

  UI.setSeason = function (season, silent) {
    AG.state.season = season;
    $$('[data-season]').forEach(el => { const active = el.dataset.season === season; el.classList.toggle('on', active); el.setAttribute('aria-pressed', String(active)); });
    AG.World.setSeason(season);
    if(!silent) AG.rememberClimate();
    if (AG.app && AG.app.sky) {
      AG.app.sky.update(0.016, AG.app.t, AG.state.weather);
      AG.app.sky.buildEnv();
    }
    if (!silent) {
      const nm = { spring: '春 · 樱花季', summer: '夏 · 梅雨', autumn: '秋 · 落叶', winter: '冬 · 积雪' }[season];
      UI.toast('季节切换 · ' + nm);
    }
  };

  UI.setWeather = function (weather, silent) {
    if (!Object.hasOwn(AG.weatherNames,weather)) return;
    AG.state.weather = weather;
    $$('[data-weather]').forEach(el => { const active = el.dataset.weather === weather; el.classList.toggle('on', active); el.setAttribute('aria-pressed', String(active)); });
    AG.World.setWeather(weather);
    if(!silent) AG.rememberClimate();
    const show=['rain','snow','storm'].includes(weather), slider=$('#sRain');
    $('#precipControls').hidden=!show;
    $('#precipLabel').textContent=weather==='snow'?'降雪强度':'降雨强度';
    slider.value=AG.state.rain;
    const pct=Math.round(AG.state.rain*100)+'%';$('#vRain').textContent=pct;
    slider.setAttribute('aria-valuetext',pct);
    if (AG.app && AG.app.sky) {
      AG.app.sky.update(0.016, AG.app.t, weather);
      AG.app.sky.buildEnv();
    }
    AG.Audio.setRain(AG.state.rain);
    if (!silent) {
      UI.toast('天气切换 · ' + AG.weatherNames[weather]);
    }
  };

  UI.updateTimeChip = function () {
    CampusLighting.paint(AG.state.time);
    const t = U.fmtTime(AG.state.time);
    const el = $('#timeChipTxt');
    if (el) el.textContent = t;
    const v = $('#vTime');
    if (v) v.textContent = t;
    const s = $('#sTime');
    if (s && document.activeElement !== s) s.value = AG.state.time;
  };

  let toastTimer = null;
  UI.toast = function (msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
  };

  UI.toggleHUD = function () {
    const hud = $('#hud');
    const hidden = hud.classList.toggle('hidden');
    hud.inert = hidden;
    if (hidden) resetWalkInput();
    const restore = $('#btnRestore');
    if (restore) { restore.hidden = !hidden; if (hidden) restore.focus(); }
    $('#toast').classList.remove('on');
    UI.updateViewport();
    if (UI.rig.atHome) UI.fitHome(false);
  };

  /* ------------------------------------------------------------
     校园小地图
     ------------------------------------------------------------ */
  const MM = { X0: -312, X1: 252, Z0: -222, Z1: 202, w: 210, h: 158 };

  function mmX(x) { return (x - MM.X0) / (MM.X1 - MM.X0) * MM.w; }
  function mmY(z) { return (z - MM.Z0) / (MM.Z1 - MM.Z0) * MM.h; }

  function drawMiniStatic(c) {
    c.clearRect(0, 0, MM.w, MM.h);
    // 底
    c.fillStyle = '#edf1ef';
    c.fillRect(0, 0, MM.w, MM.h);
    const outline = boundary();
    c.beginPath();
    outline.forEach(([x,z], i) => i ? c.lineTo(mmX(x), mmY(z)) : c.moveTo(mmX(x), mmY(z)));
    c.closePath();
    c.fillStyle = '#d9e6d6'; c.fill();
    c.strokeStyle = '#a4b6ac'; c.lineWidth = 1; c.stroke();

    // 道路
    (AG.World.mapShapes || []).forEach((s) => {
      if (s.t !== 'line') return;
      const water = s.c === '#3f7fa8' || s.kind === 'water';
      c.strokeStyle = water ? '#689cb8' : '#f7f5e8';
      c.lineWidth = Math.max(1.4, (s.w || 4) * 0.35);
      c.beginPath();
      c.moveTo(mmX(s.x1), mmY(s.z1));
      c.lineTo(mmX(s.x2), mmY(s.z2));
      c.stroke();
    });

    // 建筑 / 湖 / 操场
    (AG.World.mapShapes || []).forEach((s) => {
      if (s.t === 'rect') {
        c.fillStyle = s.c || '#aab2ba';
        c.fillRect(mmX(s.x - s.w / 2), mmY(s.z - s.d / 2), Math.max(1.6, (s.w) / (MM.X1 - MM.X0) * MM.w), Math.max(1.6, (s.d) / (MM.Z1 - MM.Z0) * MM.h));
      } else if (s.t === 'ellipse') {
        c.save();
        c.beginPath();
        c.ellipse(mmX(s.x), mmY(s.z), s.w / 2 / (MM.X1 - MM.X0) * MM.w, s.d / 2 / (MM.Z1 - MM.Z0) * MM.h, 0, 0, Math.PI * 2);
        c.fillStyle = s.c || '#3f6f86';
        c.fill();
        c.restore();
      } else if (s.t === 'dot') {
        c.beginPath();
        c.arc(mmX(s.x), mmY(s.z), 1.6, 0, Math.PI * 2);
        c.fillStyle = s.c || '#fff';
        c.fill();
      }
    });

    // 建筑描边（略提亮）
    c.strokeStyle = 'rgba(230,240,250,.18)';
    c.lineWidth = 0.8;
    (AG.World.mapShapes || []).forEach((s) => {
      if (s.t !== 'rect' || !s.name) return;
      c.strokeRect(mmX(s.x - s.w / 2), mmY(s.z - s.d / 2),
        Math.max(1.6, s.w / (MM.X1 - MM.X0) * MM.w), Math.max(1.6, s.d / (MM.Z1 - MM.Z0) * MM.h));
    });

    c.fillStyle = '#183e57';
    c.beginPath(); c.moveTo(MM.w - 12, 7); c.lineTo(MM.w - 8, 19); c.lineTo(MM.w - 16, 19); c.closePath(); c.fill();
    c.font = 'bold 10px sans-serif'; c.textAlign = 'center';
    c.fillText('N', MM.w - 12, 31);
  }

  UI.initMinimap = function () {
    const cv = document.getElementById('minimap');
    if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = MM.w * dpr;
    cv.height = MM.h * dpr;
    cv.style.width = MM.w + 'px';
    cv.style.height = MM.h + 'px';
    UI.mm = cv.getContext('2d');
    UI.mm.scale(dpr, dpr);

    UI.mmStatic = document.createElement('canvas');
    UI.mmStatic.width = MM.w * dpr;
    UI.mmStatic.height = MM.h * dpr;
    const sc = UI.mmStatic.getContext('2d');
    sc.scale(dpr, dpr);
    drawMiniStatic(sc);
    UI.mmReady = true;

    // 点击小地图跳转
    cv.style.cursor = 'pointer';
    cv.addEventListener('click', (e) => {
      const r = cv.getBoundingClientRect();
      const mx = (e.clientX - r.left) / r.width * MM.w;
      const my = (e.clientY - r.top) / r.height * MM.h;
      const wx = MM.X0 + (mx / MM.w) * (MM.X1 - MM.X0);
      const wz = MM.Z0 + (my / MM.h) * (MM.Z1 - MM.Z0);
      UI.teleport(wx, wz);
      UI.toast('已定位到所选位置');
    });
  };

  UI.drawMinimap = function () {
    if (!UI.mmReady) return;
    const c = UI.mm;
    c.clearRect(0, 0, MM.w, MM.h);
    c.drawImage(UI.mmStatic, 0, 0, MM.w, MM.h);

    // 行人
    const pr = AG.state.peds ? AG.NPCs.walkers : [];
    c.fillStyle = '#8fe3ff';
    pr.forEach((w) => {
      c.beginPath();
      c.arc(mmX(w.el.position.x), mmY(w.el.position.z), 1.15, 0, Math.PI * 2);
      c.fill();
    });
    if (AG.state.peds) {
      c.fillStyle = '#6fc9e8';
      AG.NPCs.statics.forEach((p) => {
        c.beginPath();
        c.arc(mmX(p.position.x), mmY(p.position.z), 1.0, 0, Math.PI * 2);
        c.fill();
      });
    }

    // 接驳车
    const sh = AG.Vehicles && AG.Vehicles.shuttles ? AG.Vehicles.shuttles : [];
    c.fillStyle = '#ffd166';
    sh.forEach((v) => {
      c.beginPath();
      c.arc(mmX(v.position.x), mmY(v.position.z), 1.8, 0, Math.PI * 2);
      c.fill();
    });

    // 相机视锥
    const cam = AG.app.camera;
    const tgt = AG.UI.rig.target;
    // 在地图上标出正在看的地点，校外的俯瞰相机不应让指示器消失。
    const focus = WALK.active ? WALK.pos : tgt;
    const cx = mmX(focus.x), cy = mmY(focus.z);
    cam.getWorldDirection(projected);
    const ang = Math.atan2(projected.z, projected.x);
    const half = 0.42;
    c.beginPath();
    c.moveTo(cx, cy);
    c.arc(cx, cy, 26, ang - half, ang + half);
    c.closePath();
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, 26);
    g.addColorStop(0, 'rgba(20,74,120,.42)');
    g.addColorStop(1, 'rgba(20,74,120,0)');
    c.fillStyle = g;
    c.fill();

    c.fillStyle = '#154967';
    c.beginPath();
    c.arc(cx, cy, 3.2, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.8)';
    c.lineWidth = 1;
    c.stroke();
  };

  /* 悬停 / 点击 */
  UI.doHover = function (e) {
    if (AG.RoomView.active) return;
    // 剖切视图中悬停房间
    if (AG.Interiors && AG.Interiors.active) {
      const r = AG.Interiors.pick(e.clientX, e.clientY);
      const tag = UI.tag;
      if (r) {
        tag.textContent = r.name + ' · ' + r.area + ' m²';
        tag.style.left = e.clientX + 'px';
        tag.style.top = e.clientY + 'px';
        tag.classList.add('on');
        document.body.style.cursor = 'pointer';
      } else {
        tag.classList.remove('on');
        document.body.style.cursor = '';
      }
      return;
    }
    const hit = pickAt(e.clientX, e.clientY);
    const tag = UI.tag;
    if (hit) {
      tag.textContent = hit.label;
      tag.style.left = e.clientX + 'px';
      tag.style.top = e.clientY + 'px';
      tag.classList.add('on');
      document.body.style.cursor = 'pointer';
    } else {
      tag.classList.remove('on');
      document.body.style.cursor = '';
    }
  };

  UI.doClick = function (e) {
    if (AG.RoomView.active) return;
    if (AG.Interiors && AG.Interiors.active) {
      UI.pickRoom(e);
      return;
    }
    const hit = pickAt(e.clientX, e.clientY);
    if (hit) hit.activate();
  };

  /* ------------------------------------------------------------
     截图 / 导出
     ------------------------------------------------------------ */
  UI.snapshot = function (hi) {
    const app = UI.app;
    const r = app.renderer, cam = app.camera;
    const hud = $('#hud');
    const wasHidden = hud.classList.contains('hidden');
    if (!hi) hud.classList.add('hidden');
    UI.toast(hi ? '正在渲染 4K 静帧…' : '正在保存照片…');

    const prevPR = r.getPixelRatio();
    const size = r.getSize(new THREE.Vector2());
    const prevAspect = cam.aspect;
    const prevView = cam.view ? { ...cam.view } : null;

    const W = hi ? 3840 : Math.round(size.x * Math.min(window.devicePixelRatio || 1, 2));
    const H = hi ? 2160 : Math.round(size.y * Math.min(window.devicePixelRatio || 1, 2));

    setTimeout(() => {
      r.setPixelRatio(1);
      r.setSize(W, H, false);
      app.fx.setSize(W, H);
      cam.clearViewOffset();
      cam.aspect = W / H;
      cam.updateProjectionMatrix();

      // Keep the labels in an exported frame, independently of the HTML HUD.
      cam.updateMatrixWorld();
      app.scene.add(UI.labelGroup);
      app.renderOnce(1 / 60);
      app.scene.remove(UI.labelGroup);
      console.log('[snapshot] rendered', W + 'x' + H);

      const gl = r.getContext();
      const buf = new Uint8Array(W * H * 4);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      console.log('[snapshot] pixels ok', buf.length);

      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(W, H);
      const row = W * 4;
      for (let y = 0; y < H; y++) {
        const src = (H - 1 - y) * row;
        img.data.set(buf.subarray(src, src + row), y * row);
      }
      ctx.putImageData(img, 0, 0);

      // 还原
      r.setPixelRatio(prevPR);
      r.setSize(size.x, size.y, false);
      app.fx.setSize(Math.round(size.x * prevPR), Math.round(size.y * prevPR));
      if (prevView && prevView.enabled) cam.setViewOffset(prevView.fullWidth, prevView.fullHeight, prevView.offsetX, prevView.offsetY, prevView.width, prevView.height);
      cam.aspect = prevAspect;
      cam.updateProjectionMatrix();
      if (!wasHidden && !hi) hud.classList.remove('hidden');

      c.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = '上电临港校区-' + (hi ? '4k-' : '') + Date.now() + (hi ? '.jpg' : '.png');
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        UI.toast(hi ? '已导出 4K 静帧 3840×2160' : '已保存照片 ' + W + '×' + H);
        console.log('[snapshot] ok', W + 'x' + H, blob.size + 'B');
      }, hi ? 'image/jpeg' : 'image/png', 0.95);
    }, hi ? 260 : 60);
  };

  /* 性能面板 */
  let statTimer = 0;
  UI.updateStats = function (dt) {
    const app = UI.app;
    statTimer += dt;
    if (statTimer < 0.4) return;
    statTimer = 0;
    const info = app.renderer.info;
    const fps = Math.round(1 / Math.max(dt, 1e-4));
    $('#tFps').textContent = fps;
    $('#tCalls').textContent = app.fx.calls || info.render.calls;
    $('#tTris').textContent = ((app.fx.tris || info.render.triangles) / 1000).toFixed(0) + 'k';
    const pr = AG.Weather.rain && AG.Weather.rain.mesh.visible
      ? AG.Weather.rain.mesh.geometry.instanceCount
      : (AG.Weather.snow && AG.Weather.snow.mesh.visible ? AG.Weather.snow.mesh.geometry.drawRange.count : 0);
    $('#tParts').textContent = pr ? pr.toLocaleString() : '—';
    $('#tAgents').textContent = AG.NPCs.population() + ' / ' + (AG.Vehicles.cars.length + AG.Vehicles.parked.length);
    $('#tGraph').textContent = AG.NPCs.nodes.length + ' / ' + (AG.NPCs.nodes.reduce((a, n) => a + n.nb.length, 0) / 2);
    $('#tMeter').style.width = U.clamp(fps / 60 * 100, 4, 100) + '%';

    UI.updateTimeChip();

    const wname = AG.weatherNames[AG.state.weather];
    UI.statusEl.textContent = '校园模拟运行中 · ' + wname + ' · ' + fps + ' FPS';
    UI.drawMinimap();
  };

  AG.UI = UI;
})(window.AG);
