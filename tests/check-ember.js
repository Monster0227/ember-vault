'use strict';
const vm=require('node:vm'),assert=require('node:assert');
const {t,sandbox,code,storage,node,nodes,noop,canvasNode,listeners,routeCheck,campaign}=require('./harness.cjs')();
function advance(seconds) { for(let i=0;i<Math.ceil(seconds*120);i++)t.step(1/120); }
function press(code) { listeners.keydown({code,repeat:false,preventDefault:noop}); }
function release(code) { listeners.keyup({code}); }
function finishTalk() { for(let i=0;i<60&&t.state==='talk';i++)press('KeyE'); }
function finishCine() { for(let i=0;i<600&&t.state==='cine';i++)t.step(1/60); }
function assertGateStory(stage,lineCount){
  assert.equal(t.stage,stage,'subtitles play before changing rooms');
  assert.equal(t.state,'talk');assert.equal(t.talk.lines.length,lineCount);
  assert(t.talk.coda&&t.talk.auto);assert(!t.sceneArt,'the original room remains on screen');
}
const FINAL=t.STAGES.length-1, stageOf=theme=>t.STAGES.findIndex(s=>s.theme===theme&&!s.arena&&!s.rest),firstRest=()=>t.STAGES.findIndex(s=>s.rest&&s.restNo===0);
if (routeCheck||campaign) {
  const snapshots=new Set(),write=sandbox.localStorage.setItem;
  if(campaign)sandbox.localStorage.setItem=(key,value)=>{
    if(key==='ember:save'||key==='ember:selected-save')snapshots.add(value);
    return write(key,value);
  };
  require('./check-routes.cjs')({t,press,release,stageOf,finishTalk,storage,campaign,nodes,listeners});
  if(campaign){
    const base=t.exportProfile();
    for(const text of snapshots){
      const journey=JSON.parse(text);
      assert(t.validRecord(journey),'unreadable snapshot '+text);
      assert(t.decodeProfile(JSON.stringify({...base,journey})),'invalid archive at '+journey.stage);
    }
    if(process.argv.includes('--duels')){
      assert.equal(snapshots.size,0,'trials must not write to either adventure slot');
      console.log('PASS trials never write to either adventure slot');
    }else{
      assert(snapshots.size>0,'a campaign must save');
      console.log('PASS '+snapshots.size+' distinct journey snapshots and archive round trips');
    }
  }
  return;
}
let passed=0;
function test(name,fn) { t.reset();fn();passed++;console.log('PASS '+name); }
test('movement, landing, double jump and no third jump',()=>{
  press('KeyD');advance(.4);release('KeyD');assert(t.player.x>190);
  t.action('jump');advance(.08);assert(t.player.y<428);assert.equal(t.player.jumps,1);
  t.action('jump');advance(.08);assert.equal(t.player.jumps,2);
  const vy=t.player.vy;t.action('jump');advance(.02);assert(t.player.vy>vy);
  advance(1.3);assert(t.player.ground);assert.equal(t.player.jumps,0);
});
test('the ember follows both shoulders, jumps and ground rolls',()=>{
  const p=t.player;
  const attached=()=>{assert(Math.abs(t.run.guideX-(p.x+p.w/2))<=35.01);assert(Math.abs(t.run.guideY-(p.y+5))<=23.01);};
  press('KeyD');advance(.6);attached();assert(t.run.guideX<p.x);
  t.action('jump');advance(.2);attached();assert(t.run.guideY<385);
  release('KeyD');press('KeyA');advance(.6);attached();assert(t.run.guideX>p.x+p.w);
  advance(.3);t.action('roll');advance(.11);attached();release('KeyA');
});
test('a quick jump tap between ticks makes a short hop and a held jump clears a lamp shelf',()=>{
  advance(.05);const p=t.player, floor=p.y;
  press('Space');release('Space');advance(.15);const tap=floor-p.y;assert(tap>5&&tap<30);
  advance(.6);press('Space');advance(.28);release('Space');assert(floor-p.y>80);
  t.reset(true,'bell');Object.assign(t.player,{y:200,ground:false,coyote:0,jumps:0,vy:60});
  t.action('jump');advance(.02);assert(t.player.vy>0,'the bell cannot jump in midair after grace expires');t.reset(true,'lamp');
});
test('platform collision and landing above ground',()=>{
  t.player.x=520;t.player.y=280;t.player.vy=0;advance(.5);
  assert.equal(t.player.y,370-t.player.h);assert(t.player.ground);
});
test('one hit per enemy per swing, combo and kill reward',()=>{
  const e=t.enemies.find(e=>e.type==='guard'&&e.max===72);assert(e);e.cd=99;t.player.y=e.floor-t.player.h;t.player.inv=100;t.player.face=1;const dmg=t.player.damage;
  t.player.x=e.x-40;t.action('attack');advance(.15);assert.equal(e.hp,72-dmg);
  t.player.x=e.x-40;advance(.15);t.action('attack');advance(.2);assert.equal(e.hp,72-dmg*2);
  let n=2;while(!e.dead&&n<8){t.player.x=e.x-40;t.player.face=1;advance(.2);t.action('attack');advance(.2);n++;}
  assert(e.dead);assert(n>3,'the agile knife does not fell a guard in three hits');assert.equal(t.score,25);
});
test('attack recovery delays the next input without extending the melee swing',()=>{
  for(const hero of ['lamp','bell']){
    t.reset(true,hero);t.action('attack');
    assert.equal(t.player.attack,14/60);assert.equal(t.player.atkCd,16/60);
    advance(.245);assert.equal(t.player.attack,0);assert(t.player.atkCd>0);
    assert(!t.fx.some(f=>f.k==='contact'),'a missed swing draws no contact');
    t.action('attack');advance(.055);assert(t.player.attack>0,'buffered follow-up fires after recovery');
  }
  t.reset(true,'lamp');
});
// The open stretch isolates targeting from the authored room's enemies and ledges.
function aimPractice(hero,offsets){
  t.reset(true,hero);
  const p=t.player,guards=t.enemies.filter(e=>e.type==='guard').slice(0,offsets.length);
  assert.equal(guards.length,offsets.length);
  t.enemies.splice(0,t.enemies.length,...guards);
  t.platforms.splice(0,t.platforms.length,{x:0,y:480,w:2000,h:120,groundBlock:true});
  Object.assign(p,{x:260,y:480-p.h,face:1,ground:true,inv:10});
  guards.forEach((e,i)=>Object.assign(e,{x:p.x+p.w/2+offsets[i]-e.w/2,y:480-e.h,floor:480,waitingForHit:true,cd:60}));
  return {p,guards};
}
test('all three heroes turn their attack toward a target behind them, while retreat and roll keep their direction',()=>{
  for(const hero of ['lamp','bell','bow']){
    const {p,guards:[enemy]}=aimPractice(hero,[-50]);advance(.05);
    assert.strictEqual(p.aimTarget,enemy);assert.equal(p.face,1,'idle targeting must not turn the player');
    const x=p.x;press('KeyD');advance(.04);assert(p.x>x,'can walk away from the target');
    release('KeyD');press('KeyJ');assert.equal(p.atkFace,-1);advance(.04);release('KeyJ');advance(.13);
    assert(enemy.hp<enemy.max,hero+' connects behind the original facing');
    press('KeyD');t.action('roll');release('KeyD');advance(.04);
    assert.equal(p.rollDir,1,'roll follows retreat input instead of the enemy');assert(p.roll>0);
  }
});
test('melee can mark an approaching enemy before reaching it, then prefers a hittable enemy',()=>{
  const {p,guards:[far,near]}=aimPractice('lamp',[160,-48]);
  const closeX=near.x;near.x=p.x+600;advance(.05);assert.strictEqual(p.aimTarget,far);assert.equal(p.aimReady,false);
  t.action('attack');advance(.29);assert.equal(far.hp,far.max,'the target marker must not stretch a swing');
  near.x=closeX;advance(.05);assert.strictEqual(p.aimTarget,near);assert.equal(p.aimReady,true);
  t.action('attack');advance(.13);assert(near.hp<near.max);assert.equal(far.hp,far.max);
});
test('target selection resists small distance changes, switches to a clearly closer enemy and drops blocked or dead targets',()=>{
  const {p,guards:[left,right]}=aimPractice('bow',[-96,185]);advance(.06);assert.strictEqual(p.aimTarget,left);
  right.x=p.x+p.w/2+93-right.w/2;advance(.12);assert.strictEqual(p.aimTarget,left,'near-equal choices should not flicker');
  right.x=p.x+p.w/2+37-right.w/2;advance(.1);assert.strictEqual(p.aimTarget,right);
  right.dead=true;advance(.1);assert.strictEqual(p.aimTarget,left);
  const wall={x:p.x-44,y:370,w:9,h:110,solid:true};t.platforms.push(wall);advance(.1);
  assert.strictEqual(p.aimTarget,null,'opaque wall breaks the lock');
  wall.off=true;advance(.1);assert.strictEqual(p.aimTarget,left,'collapsed wall no longer blocks sight');
  left.x=p.x+625;advance(.1);assert.strictEqual(p.aimTarget,null,'a distant enemy is out of bow range');
  p.face=-1;press('KeyJ');release('KeyJ');t.step(1/120);
  const arrow=t.thrown.find(a=>a.k==='arrow');assert.equal(p.atkFace,-1);assert(arrow.vx<0);assert(Math.abs(arrow.vy)<1e-9);
  left.x=p.x+p.w/2-96-left.w/2;wall.off=false;advance(.20);
  assert(!t.thrown.includes(arrow));assert.equal(left.hp,left.max,'new cover stops an arrow already in flight');
});
test('untriggered, submerged and phase-invulnerable bosses do not draw a target marker',()=>{
  t.reset(true,'bow');t.loadStage(FINAL);
  const b=t.enemies.find(e=>e.type==='boss'),p=t.player;
  Object.assign(p,{x:170,y:428,ground:true,inv:20});
  Object.assign(b,{x:280,y:480-b.h,floor:480,frozen:30,cd:60});advance(.05);assert.strictEqual(p.aimTarget,null);
  t.flags.boss=true;b.under=1;advance(.05);assert.strictEqual(p.aimTarget,null);
  b.under=0;b.phaseInv=2;advance(.05);assert.strictEqual(p.aimTarget,null);
  b.phaseInv=0;advance(.05);assert.strictEqual(p.aimTarget,b);
});
test('basic bow shots chip an approaching patrol shutter, flank it or hit the bright core',()=>{
  for(const [face,phase,expected] of [[-1,'approach',4],[1,'approach',17],[-1,'open',34]]){
    const {guards:[e]}=aimPractice('bow',[74]);
    Object.assign(e,{ward:true,slot:0,phaseName:phase,face,frozen:5,hp:100,max:100,wick:t.L.wicks[0]});
    t.run.wardParty=[100];
    press('KeyJ');advance(.04);release('KeyJ');advance(.25);
    assert.equal(100-e.hp,expected,phase+' seen from '+face);
    assert.equal(t.run.wardParty[0],e.hp);
  }
});
test('the bow flare aims behind the bearer and bursts once across two nearby enemies',()=>{
  const {p,guards}=aimPractice('bow',[-95,-135]);
  guards.forEach(e=>{e.hp=e.max=100;});p.soul=3;t.action('skill2');
  const arrow=t.thrown.find(o=>o.k==='flareArrow');
  assert(arrow&&arrow.vx<0);assert.equal(p.soul,1);assert.equal(p.face,1);
  assert.equal(t.fx.filter(f=>f.k==='flareRelease'&&f.a===arrow.r).length,1);
  advance(.32);assert(!t.thrown.includes(arrow));
  guards.forEach(e=>assert.equal(100-e.hp,Math.round(40+p.damage*.8)));
  assert.equal(t.fx.filter(f=>f.k==='flareBloom'&&!f.blocked).length,1);
  assert(guards.every(e=>t.fx.some(f=>f.kind==='flare'&&f.target===e)));
});
test('fan and piercing skills shoot toward the elevated lock without turning the runner',()=>{
  for(const slot of [1,3]){
    const {p,guards:[enemy]}=aimPractice('bow',[-158]);
    enemy.floor-=60;enemy.y=enemy.floor-enemy.h;enemy.hp=enemy.max=500;
    p.soul=3;t.action('skill'+slot);
    const shots=t.thrown.filter(o=>slot===1?o.fan:o.k==='bigarrow');
    assert.equal(shots.length,slot===1?5:1);
    const center=shots[Math.floor(shots.length/2)];assert(center.vx<0&&center.vy<0);
    assert.equal(p.face,1);assert.equal(p.atkFace,-1);assert(p.bowRecoil>0);
    advance(.36);assert(enemy.hp<500);assert.equal(p.soul,3-slot);
  }
  const {p,guards:[enemy]}=aimPractice('bow',[125]);
  t.platforms.push({x:p.x+58,y:335,w:24,h:145,solid:true});
  p.soul=1;t.action('skill1');advance(.4);assert.equal(enemy.hp,enemy.max);
});
test('a locked bow arrow strikes the marked upper weak point during the flag bearer opening',()=>{
  t.reset(true,'bow');t.loadStage(t.STAGES.findIndex(s=>s.bossKind==='standard'));
  const p=t.player,b=t.enemies.find(e=>e.type==='boss');
  Object.assign(p,{x:560,y:480-p.h,ground:true,inv:9});
  Object.assign(b,{x:806,y:480-b.h,weak:1.5,frozen:4});
  t.flags.boss=true;press('KeyJ');advance(.04);release('KeyJ');advance(.4);
  assert.equal(b.max-b.hp,Math.round(p.damage*2.2));assert.equal(p.soul,1);
});
test('a fan volley gives each target one full hit and halves follow-up hits until the next volley',()=>{
  const {p,guards:[e]}=aimPractice('bow',[30]);
  e.hp=e.max=500;e.frozen=4;p.soul=3;
  const expected=Math.round(p.damage*.9)+4*Math.round(p.damage*.45);
  for(let n=1;n<=2;n++){
    Object.assign(e,{x:p.x+p.w/2+30-e.w/2,y:480-e.h,kb:0,kbT:0});
    t.action('skill1');advance(.5);assert.equal(e.max-e.hp,n*expected);
  }
});
test('a flare fired without a lock stops on cover and the blast cannot damage a guard through it',()=>{
  const {p,guards:[guard]}=aimPractice('bow',[108]);
  t.platforms.push({x:p.x+60,y:355,w:12,h:125,solid:true});
  p.soul=2;t.action('skill2');const arrow=t.thrown.find(o=>o.k==='flareArrow');
  assert(arrow&&arrow.vx>0);assert.equal(p.aimTarget,null);
  advance(.25);assert(!t.thrown.includes(arrow));assert.equal(guard.hp,guard.max);
  assert(t.fx.some(f=>f.k==='flareBloom'&&f.blocked));
  p.soul=1;p.castCd=0;t.action('skill2');assert(!t.thrown.length);assert.equal(p.soul,1);
});


test('a bow aims above or below and keeps the released trajectory',()=>{
  for(const vertical of [-1,1]){
    const {p,guards:[e]}=aimPractice('bow',[175]);
    if(vertical<0){e.floor=403;e.y=e.floor-e.h;}
    else{p.y-=80;p.ground=false;}
    press('KeyJ');advance(.035);release('KeyJ');t.step(1/120);
    const a=t.thrown.find(o=>o.k==='arrow');assert(a&&a.vx>0&&vertical*a.vy>0,'arrow aims at the target elevation');
    advance(.28);assert(e.hp<e.max,'angled arrow reaches the target');
  }
  const {p,guards:[e]}=aimPractice('bow',[200]);e.floor=407;e.y=e.floor-e.h;
  press('KeyJ');advance(.04);release('KeyJ');t.step(1/120);
  const a=t.thrown.find(o=>o.k==='arrow'),vx=a.vx,vy=a.vy;
  e.floor=275;e.y=e.floor-e.h;advance(.25);
  assert.equal(a.vx,vx);assert.equal(a.vy,vy);assert.equal(e.hp,e.max,'moving away after release dodges the arrow');
});
test('an archer uses the blade above, below and low in front, even with a ranged target available',()=>{
  for(const [key,offset,elevation,air] of [['KeyW',-12,72,false],['KeyS',-37,0,false],['KeyS',0,0,true]]){
    const {p,guards:[close,far]}=aimPractice('bow',[offset,180]);
    if(air){p.y-=62;p.ground=false;}
    close.y-=elevation;close.floor-=elevation;
    press(key);press('KeyJ');release('KeyJ');release(key);
    assert.equal(p.slash,key==='KeyW'?'up':'down');assert(p.attack>0&&!p.bowDraw);
    assert.strictEqual(p.aimTarget,close);if(offset<0)assert.equal(p.atkFace,-1);
    advance(.04);assert.equal(close.hp,close.max,'windup cannot hit');
    advance(.065);assert.equal(close.max-close.hp,p.damage,'blade connects once in its active window');
    assert.equal(p.pogo,air);if(air)assert(p.vy<0,'airborne down slash rebounds');else assert(p.ground);
    advance(.20);assert.equal(close.max-close.hp,p.damage);assert.equal(far.hp,far.max);
    assert(!t.thrown.some(a=>a.k==='arrow'));
  }
  const {p,guards:[far]}=aimPractice('bow',[140]);press('KeyW');press('KeyJ');release('KeyJ');release('KeyW');
  assert.strictEqual(p.aimTarget,null,'a vertical knife cannot lock across the room');
  advance(.23);assert.equal(far.hp,far.max);assert(!t.thrown.some(a=>a.k==='arrow'));
  t.reset(true,'lamp');
});
test('roll immunity, cooldown and damage recovery',()=>{
  t.action('roll');t.hurt(20,200);assert.equal(t.player.hp,100);
  advance(.4);t.hurt(20,200);assert.equal(t.player.hp,80);
  t.hurt(20,200);assert.equal(t.player.hp,80);
  const cd=t.player.rollCd;t.action('roll');assert.equal(t.player.rollCd,cd);
});
test('healing consumes one flask only when injured',()=>{
  t.action('heal');assert.equal(t.player.potions,1);
  t.player.hp=40;t.action('heal');assert.equal(t.player.hp,100);assert.equal(t.player.potions,0);
  t.action('heal');assert.equal(t.player.hp,100);
});
test('chest pops open with a short animation, then offers rewards and stops combat',()=>{
  t.player.x=t.chests[0].x;t.player.y=t.chests[0].y-t.player.h;t.action('interact');assert.equal(t.state,'chest');assert(t.chests[0].open);
  const x=t.player.x,ex=t.enemies[0].x;advance(.4);assert.equal(t.state,'chest');assert(t.chests[0].openT>.3&&t.chests[0].openT<1);assert.equal(t.enemies[0].x,ex,'the world waits');
  advance(.6);assert.equal(t.state,'upgrade');assert.equal(t.offers.length,3);advance(2);assert.equal(t.player.x,x);
});
test('pause freezes actors and resume returns to play',()=>{
  press('Escape');assert(sandbox.EmberGame.paused);const x=t.enemies[0].x;advance(1);assert.equal(t.enemies[0].x,x);
  press('Escape');assert(!sandbox.EmberGame.paused);
});
test('platform enemy stays on its platform',()=>{
  const e=t.enemies[3];t.player.x=1550;t.player.y=318;t.player.inv=100;
  advance(5);assert(e.x>=1650&&e.x+e.w<=1830);
});
test('archer fires projectiles and boss locks exit',()=>{
  t.player.x=800;t.player.y=243;t.player.inv=100;advance(1.65);assert(t.shots.length>0);
  t.loadStage(FINAL);t.flags.boss=true;t.player.x=t.L.seal+30;t.player.y=428;t.player.inv=100;advance(.1);assert.equal(t.state,'play');assert.equal(t.stage,FINAL);assert(t.player.x<=t.L.seal);
});
test('death, restart, victory and best-score storage',()=>{
  t.player.hp=20;t.hurt(200,200);assert.equal(t.state,'dead');t.reset();assert.equal(t.player.hp,100);assert.equal(t.stage,0);
  t.loadStage(FINAL);t.enemies.find(e=>e.type==='boss').dead=true;t.player.x=t.L.seal+30;advance(.1);
  assert.equal(t.state,'cine','the bell rings first');assert.equal(t.score,200);assert.equal(storage['ember:best'],'200');
  advance(4.2);assert.equal(t.state,'win');assert(t.talk&&t.talk.auto,'the ending narration plays by itself');
});
test('archers hold fire while off-screen and shoot once visible',()=>{
  const a=t.enemies.find(e=>e.type==='archer'),p=t.player;
  t.enemies.forEach(e=>{if(e!==a)e.dead=true;});
  const leftEdge=a.x+a.w+3;
  t.cam=leftEdge;p.x=leftEdge+465;p.inv=100;a.cd=0;
  function frame(){p.y=a.y;p.vy=0;t.step(1/60);}
  for(let i=0;i<90;i++){if(i===25)p.face=-1;frame();}
  assert.equal(t.cam,leftEdge);assert(!a.wind&&!t.shots.length);
  press('KeyA');let fired=false;
  try{for(let i=0;i<125&&!fired;i++){frame();fired=t.shots.some(s=>s.k==='archerArrow');}}
  finally{release('KeyA');}
  assert(t.cam<leftEdge-3&&fired,'walking back reveals the archer and gives it time to draw');
});
test('a skeleton archer follows both axes, holds its final aim, and releases a dodgeable straight arrow',()=>{
  const a=t.enemies.find(e=>e.type==='archer'),p=t.player,dt=1/60;
  t.enemies.forEach(e=>{if(e!==a)e.dead=true;});a.cd=0;
  function frame(x,y){Object.assign(p,{x,y,vx:0,vy:0,ground:false,inv:0});t.step(dt);}
  frame(760,170);assert(a.wind>0&&a.face===-1&&Math.sin(a.aimAngle)<0);
  frame(1160,303);assert(a.face===1&&Math.sin(a.aimAngle)>0,'crossing behind changes both bow and elevation');
  for(let i=0;i<90&&a.wind>.2;i++)frame(1160,303);
  assert(a.wind>0&&a.wind<=.2);const angle=a.aimAngle;
  for(let i=0;i<30&&a.wind>0;i++){frame(760,170);assert.equal(a.aimAngle,angle);}
  const arrow=t.shots.find(s=>s.k==='archerArrow');assert(arrow&&arrow.vx>0&&arrow.vy>0);
  assert(Math.abs(Math.atan2(arrow.vy,arrow.vx)-angle)<1e-6);
  const vx=arrow.vx,vy=arrow.vy,hp=p.hp;
  for(let i=0;i<10;i++){frame(748,158);assert.equal(arrow.vx,vx);assert.equal(arrow.vy,vy);}
  assert.equal(p.hp,hp,'moving away after the lock avoids the shot');
});
test('platforms block archer sight, walls stop a flying arrow, and collapsed cover lets the bow draw again',()=>{
  const a=t.enemies.find(e=>e.type==='archer'),p=t.player;
  t.enemies.forEach(e=>{if(e!==a)e.dead=true;});
  function frame(x,y){Object.assign(p,{x,y,vx:0,vy:0,ground:false,inv:0});t.step(1/60);}
  a.cd=0;
  for(let i=0;i<90;i++)frame(a.x,342);
  assert(!a.wind&&!t.shots.length,'no shot through the ledge beneath the archer');
  const wall={x:a.x-62,y:190,w:8,h:100,solid:true};t.platforms.push(wall);
  for(let i=0;i<90;i++)frame(750,226);
  assert(!a.wind&&!t.shots.length,'no shot through a wall');
  wall.off=true;
  for(let i=0;i<120&&!t.shots.some(s=>s.k==='archerArrow');i++)frame(750,226);
  assert(t.shots.some(s=>s.k==='archerArrow'));wall.off=false;
  const hp=p.hp;
  for(let i=0;i<40;i++)frame(750,226);
  assert(!t.shots.some(s=>s.k==='archerArrow'));assert.equal(p.hp,hp);
});
test('boss enrages at half health, roars, then slams out shockwaves that can be jumped or rolled',()=>{
  t.loadStage(FINAL);t.flags.boss=true;const b=t.enemies.find(e=>e.type==='boss');b.hp=b.max/2;b.cd=0;t.player.x=b.x-80;t.player.inv=100;
  advance(.05);assert(b.rage);assert(b.roar,'it roars before phase two');advance(4);assert.equal(t.waves.length,2,'the phase-two slam sends a wave each way');
  t.waves.length=0;b.frozen=99;t.enemies.forEach(e=>{if(e.type!=='boss')e.dead=true;});   // 冻住首领，单独检查冲击波
  const ground=()=>{t.player.x=900;t.player.y=428;t.player.vx=0;t.player.vy=0;t.player.inv=0;t.player.roll=0;t.player.rollCd=0;t.player.hp=100;t.player.face=1;advance(.05);};
  ground();t.waves.push({x:t.player.x+13+90,dir:-1,life:1});advance(.5);assert.equal(t.player.hp,80);
  ground();t.waves.push({x:t.player.x+13+90,dir:-1,life:1});t.action('jump');advance(.5);assert.equal(t.player.hp,100);
  ground();t.waves.push({x:t.player.x+13+60,dir:-1,life:1});t.action('roll');advance(.4);assert.equal(t.player.hp,100);
});
test('checkpoint lights, heals and respawn restarts only the boss fight',()=>{
  t.loadStage(FINAL);t.player.hp=40;t.player.potions=0;t.player.x=t.L.checkpoint+20;t.player.y=428;advance(.05);
  assert(t.checkpoint);assert.equal(t.player.hp,100);assert.equal(t.player.potions,1);
  const b=t.enemies.find(e=>e.type==='boss');b.hp=60;b.rage=true;
  t.player.hp=20;t.player.inv=0;t.hurt(500,0);assert.equal(t.state,'dead');
  t.respawn();assert.equal(t.state,'play');assert.equal(t.player.hp,100);assert(t.player.x>t.L.checkpoint);assert.equal(b.hp,60);assert(b.rage,'the depleted phase stays');
});
test('slain enemies fade out before disappearing',()=>{
  const e=t.enemies[0];e.hp=1;e.cd=99;t.player.x=e.x-40;t.player.face=1;t.player.inv=100;
  t.action('attack');advance(.12);
  assert(e.dead);assert(e.dieT>.3);advance(.55);assert.equal(e.dieT,0);
});
test('the interaction button offers an unopened chest and hides on an empty stretch',()=>{
  t.player.x=t.chests[0].x;t.player.y=t.chests[0].y-t.player.h;t.player.vy=0;advance(.02);assert.equal(nodes['chest-btn'].hidden,false);
  assert.equal(nodes['chest-btn'].textContent,'开箱');
  t.player.x=190;t.player.y=428;advance(.02);assert.equal(nodes['chest-btn'].hidden,true);
});
test('hud text follows health and potions',()=>{
  t.player.inv=0;t.hurt(10,0);advance(.02);assert.equal(nodes.stats.textContent,'4 / 5');assert.equal((nodes.health.innerHTML.match(/life-ghost/g)||[]).length,5);assert.equal((nodes.health.innerHTML.match(/lost/g)||[]).length,1);assert.equal(nodes['potion-count'].textContent,1);
});
test('roll follows the held direction and covers a short dash',()=>{
  for(const hero of ['bow','bell','lamp']){
    t.reset(true,hero);t.player.x=1800;t.player.face=1;press('KeyA');t.action('roll');release('KeyA');assert.equal(t.player.face,-1);
    const x0=t.player.x;advance(.3);const d=x0-t.player.x;assert(d>110&&d<200,'roll distance '+d);
    t.player.face=1;advance(1);const x1=t.player.x;t.action('roll');advance(.3);assert(t.player.x-x1>110,'without input it rolls the way it faces');
  }
});
test('a buffered roll remembers a briefly tapped direction during an attack',()=>{
  t.player.face=1;t.action('attack');press('KeyA');t.action('roll');release('KeyA');
  advance(.17);assert(t.player.roll>0);assert.equal(t.player.rollDir,-1);
});
test('arrows fly over a rolling player but hit a standing one',()=>{
  t.enemies.forEach(e=>e.dead=true);
  t.player.x=1800;t.player.face=-1;advance(.05);
  t.shots.push({x:t.player.x+13-60,y:t.player.y+20,vx:320,life:2});t.action('roll');advance(.2);
  assert.equal(t.player.hp,100);assert.equal(t.shots.length,1);
  advance(1);t.shots.length=0;t.player.inv=0;t.shots.push({x:t.player.x+13-60,y:t.player.y+20,vx:320,life:2});advance(.3);
  assert.equal(t.player.hp,80);assert.equal(t.shots.length,0);
});
test('slain enemies scatter embers that fly into the player',()=>{
  const e=t.enemies[0];e.hp=1;e.cd=99;t.player.x=e.x-40;t.player.face=1;t.player.inv=100;
  t.action('attack');advance(.12);
  assert(e.dead);assert(t.orbs.length>=5);advance(2);assert.equal(t.orbs.length,0);
});
test('chest rewards mix an upgrade, an item and usually a relic, picked with 1 / 2 / 3',()=>{
  const keys=['Digit1','Digit2','Digit3'],open=i=>{t.player.x=t.chests[i].x;t.player.y=t.chests[i].y-t.player.h;t.player.vy=0;t.action('interact');advance(1);assert.equal(t.state,'upgrade');};
  open(0);assert.deepEqual(t.offers.slice(0,2).map(o=>o.kind),['up','use']);
  const u=t.offers[1],before=t.bag[u.id];press(keys[1]);assert.equal(t.state,'play');assert.equal(t.bag[u.id],before+u.n);assert.equal(t.sel,u.id);
  open(1);const up=t.offers[0],stat={blade:'damage',heart:'max',flask:'potions'}[up.id],v=stat?t.player[stat]:t.player.skills[up.id];press('Numpad1');assert((stat?t.player[stat]:t.player.skills[up.id])>v,'upgrade applied');
  open(2);const third=t.offers[2];press('Digit3');assert.equal(t.state,'play');if(third.kind==='relic')assert(t.relics[third.id]);
});
test('holding up turns the swing into an up slash that reaches a guard above',()=>{
  const e=t.enemies[3];t.player.x=e.x+1;t.player.y=428;t.player.vy=0;t.player.face=1;t.player.inv=100;advance(.02);
  press('KeyW');t.action('attack');advance(.12);release('KeyW');assert.equal(e.hp,e.max-t.player.damage);
  advance(.4);t.action('attack');advance(.12);assert.equal(e.hp,e.max-t.player.damage,'a side slash cannot reach the platform above');
});
test('down slash in the air hits a guard below and bounces off it',()=>{
  const e=t.enemies[2];e.cd=99;t.player.x=e.x+1;t.player.y=340;t.player.vy=0;t.player.ground=false;t.player.inv=100;
  press('KeyS');t.action('attack');advance(.12);release('KeyS');assert.equal(e.hp,e.max-t.player.damage);assert(t.player.vy<-300,'bounced, vy='+t.player.vy);
});
test('down slash bounces off spikes instead of landing on them',()=>{
  t.player.x=t.L.spikes[0][0]+30;t.player.y=390;t.player.vy=200;t.player.ground=false;t.player.inv=0;
  press('KeyS');t.action('attack');advance(.12);release('KeyS');assert(t.player.vy<0,'bounced');advance(.2);assert.equal(t.player.hp,100);
});
test('side slash only reaches as far as the drawn arc',()=>{
  const e=t.enemies[0];e.cd=99;t.player.face=1;t.player.inv=100;t.player.y=428;t.player.x=e.x-100-13;t.action('attack');advance(.12);assert.equal(e.hp,e.max,'100 away is out of reach');
  advance(.4);t.player.x=e.x-80-13;t.action('attack');advance(.12);assert(e.hp<e.max,'80 away is inside the arc');
});
test('a slash cuts arrows out of the air',()=>{
  t.enemies.forEach(e=>e.dead=true);
  t.player.x=1800;t.player.y=428;t.player.face=-1;t.player.inv=0;advance(.05);
  t.shots.push({x:t.player.x+13-50,y:t.player.y+20,vx:320,life:2});t.action('attack');advance(.12);
  assert.equal(t.shots.length,0);assert.equal(t.player.hp,100);
});
test('heal is on L now, H does nothing',()=>{
  t.player.hp=40;press('KeyH');release('KeyH');assert.equal(t.player.hp,40);assert.equal(t.player.potions,1);
  press('KeyL');release('KeyL');assert.equal(t.player.hp,100);assert.equal(t.player.potions,0);
});
test('four chapters contain five maps, four dedicated boss arenas and four waystations',()=>{
  const maps=t.STAGES.filter(s=>!s.rest&&!s.arena),rests=t.STAGES.filter(s=>s.rest),arenas=t.STAGES.filter(s=>s.arena);
  assert.equal(maps.length,5);assert.equal(rests.length,4);assert.equal(arenas.length,4);assert.equal(new Set(arenas.map(s=>s.chapter)).size,4);
  for(const map of maps){
    const ground=map.ens.filter(([,y,type])=>y===480&&!['flyer','hanger'].includes(type));
    assert(ground.length>map.ens.length/2,map.name+' has mostly grounded encounters');
    assert(map.ens.every(([x])=>x>=500),map.name+' has an open approach');
    const encounters=[120,...map.ens.map(e=>e[0]).sort((a,b)=>a-b),map.exit];
    assert(map.exit-120<=7500,map.name+' keeps a compact main route');
    assert(encounters.slice(1).every((x,i)=>x-encounters[i]<=725),map.name+' keeps the next encounter close');
    t.loadStage(t.STAGES.indexOf(map));
    for(const e of t.enemies.filter(e=>['crawler','lurker'].includes(e.type))){
      const [left,right]=t.bounds(e),aimY=e.y+e.h*.48;
      assert(!t.platforms.some(a=>!a.off&&a.y<=aimY&&aimY<a.y+a.h&&a.x<=right+e.w/2&&a.x+a.w>left+e.w/2),
        map.name+' low patrol stays visible and targetable along its entire ledge');
    }
    assert(map.wicks.filter(w=>w.sentry).length<=2,map.name+' uses individual sentries sparingly');
    assert(map.wicks.filter(w=>w.y===480&&!w.sentry).length>=Math.ceil(map.wicks.length/2));
    for(const [start] of map.ens)assert(map.ens.filter(([x])=>x>=start&&x<start+550).length<=3);
  }
  t.STAGES.forEach((s,i)=>{t.loadStage(i);assert.equal(t.state,'play');assert.equal(t.player.x,120);
    if(s.rest)assert.equal(t.enemies.length,0);else if(s.arena)assert.equal(t.enemies.filter(e=>e.type==='boss').length,1);else assert(t.enemies.length>=5,s.name+' has regular encounters');
    assert(s.arena?s.seal<s.w-100:s.exit<s.w-100,s.name+' has a way out');
    const floor=t.platforms.filter(a=>a.h>100&&!a.solid).reduce((n,a)=>n+a.w,0),gaps=s.gaps.reduce((n,g)=>n+g[1]-g[0],0);assert.equal(floor+gaps,s.w);});
});
test('each main-map door stays shut until every wick catches in order',()=>{
  for(const room of t.STAGES.filter(s=>s.lesson)){
    const index=t.STAGES.indexOf(room);t.loadStage(index);
    t.player.inv=100;
    for(const [i,wick] of room.wicks.entries()){
      if(!wick.door||wick.sentry){
        Object.assign(t.player,{x:room.exit-38,y:480-t.player.h,vy:0});
        press('KeyD');advance(.5);release('KeyD');
        assert.equal(t.stage,index);assert.equal(t.run.litWicks,i);
        assert(t.player.x+t.player.w<=room.exit-10);
      }
      Object.assign(t.player,{x:wick.x-98,y:480-t.player.h,vy:0});advance(.05);
      const guards=t.enemies.filter(e=>e.ward&&!e.dead);
      assert.equal(guards.length,wick.sentry?1:0,'only marked lamps have one defender');
      for(const ward of guards){
          const hit=()=>t.hitEnemy(ward,10,1,false,ward.x,ward.y,0);
          const hp=ward.hp;hit();assert.equal(ward.hp,hp-10,'an arriving sentry is vulnerable');
          assert.equal(ward.hpBeforeHit,hp);assert(ward.hitT>0&&ward.hitDir===1);
          assert(t.fx.some(f=>f.k==='contact'&&f.target===ward&&!f.open));
          ward.phaseName='open';hit();assert.equal(ward.hp,hp-30,'bright core takes double damage');
          assert(t.fx.some(f=>f.k==='contact'&&f.target===ward&&f.open));
          t.hitEnemy(ward,ward.max,1,false,ward.x,ward.y,0);
          assert(ward.dead);
      }
      Object.assign(t.player,{x:wick.x-98,y:480-t.player.h,vy:0});advance(.25);
      assert(!t.enemies.some(e=>e.ward&&!e.dead),'cleared sentries get no reinforcements');
      if(wick.y<480-48){
        Object.assign(t.player,{x:wick.x-13,y:480-t.player.h,vy:0});advance(.04);
        assert.equal(t.run.litWicks,i,'a raised lamp needs a jump');
      }
      Object.assign(t.player,{x:wick.x-13,y:wick.y-t.player.h,vy:0});advance(.17);
      assert.equal(t.run.litWicks,i+1,room.name+' wick '+i);
      if(wick.mechanism){
        assert(t.flags.roadBridge&&t.platforms.some(a=>a.opened!=null),'lighting the switch lays the bridge');
        assert(t.talk?.auto&&t.talk.lines.length===2);finishTalk();
      }
    }
    advance(.5);assert.equal(t.run.doorLift,1);
    press('KeyD');advance(1.4);release('KeyD');
    if(room.theme==='ramparts'){assertGateStory(index,4);finishTalk();advance(1);}
    assert.equal(t.stage,index+1);
  }
});
test('the gate latch opens the lower route and an elevated bridge fire restores safe footing',()=>{
  const room=t.L,p=t.player,latch=t.breakables.find(b=>b.gate);
  t.enemies.forEach(e=>e.dead=true);
  Object.assign(p,{x:latch.x-45,y:480-p.h,face:1,ground:true});
  t.action('attack');advance(.14);
  assert(latch.broken&&!t.platforms.includes(latch.gate),'a normal swing clears the bars');
  t.showMenu();t.continueRun();
  assert(!t.platforms.some(a=>a.roadGate),'the opened gate persists');
  const wick=room.roadLamp;
  t.run.litWicks=room.wicks.indexOf(wick);t.player.x=wick.x-13;t.player.y=wick.y-t.player.h;advance(.05);finishTalk();
  assert.equal(t.player.checkX,wick.x);
  t.showMenu();t.continueRun();
  const restored=t.player;
  assert.equal(restored.y+restored.h,wick.y);advance(.08);assert(restored.ground);
  assert(t.platforms.some(a=>a.x<room.roadBridge.x&&a.x+a.w>room.roadBridge.x+room.roadBridge.w));
  restored.hp=20;restored.inv=0;t.hurt(1000,restored.x);t.respawn();
  assert.equal(restored.y+restored.h,wick.y);advance(.08);assert(restored.ground);
});
test('each bearer can jump the three upper ledges without striking the lower latch',()=>{
  for(const hero of ['lamp','bell','bow']){
    t.reset(true,hero);t.enemies.forEach(e=>e.dead=true);
    const p=t.player,x=t.L.roadGate.x;
    Object.assign(p,{x:x-330,y:480-p.h,ground:true,vy:0});
    for(const [dx,y] of [[-245,428],[-127,370],[0,310],[118,480]]){
      const end=x+dx;
      for(let frames=0;frames<175;frames++){
        if(p.x<end-7)press('KeyD');else release('KeyD');
        if(p.ground&&p.y+p.h>y+2&&p.x>end-125)t.action('jump');
        t.step(1/60);
        if(p.x>=end-12&&p.ground&&Math.abs(p.y+p.h-y)<1)break;
      }
      assert(p.x>=end-12&&p.ground&&Math.abs(p.y+p.h-y)<1,hero+' reaches the next landing: '+dx);
    }
    release('KeyD');assert(t.platforms.some(a=>a.roadGate),'the lower latch is still intact');
  }
  t.reset(true,'lamp');
});
test('the exit leads to a boss arena, then a waystation and the next chapter with stats kept',()=>{
  t.run.litWicks=t.L.wicks.length;t.run.doorLift=1;t.player.damage=40;t.player.potions=2;t.embers=55;t.player.x=t.L.exit+20;t.player.y=428;advance(1);
  assert(t.L.arena);assert.equal(t.player.damage,40);assert.equal(t.embers,55);
  t.enemies.find(e=>e.type==='boss').dead=true;t.player.x=t.L.seal+20;advance(.1);
  assertGateStory(firstRest()-1,5);finishTalk();advance(1);assert(t.L.rest);
  t.player.x=t.L.exit+20;t.player.y=428;advance(1);finishTalk();assert.equal(t.L.name,'腐水下水道');assert.equal(t.player.potions,2);assert.equal(t.embers,55);
});
test('the merchant sells healing for embers and you can walk away',()=>{
  t.loadStage(firstRest());t.embers=100;t.player.hp=40;t.player.x=t.L.shop-13;t.player.y=428;advance(.02);
  assert.equal(nodes['chest-btn'].hidden,false);assert.equal(nodes['chest-btn'].textContent,'商店');
  t.action('interact');assert.equal(t.state,'talk','he says hello first');finishTalk();assert.equal(t.state,'shop');assert(t.codex.lore.merchant);
  press('Digit1');assert.equal(t.player.hp,t.player.max);assert.equal(t.embers,60);
  assert(nodes['shop-msg'].innerHTML.includes('生命已回满'));
  press('Digit1');assert.equal(t.embers,60,'no charge when already at full health');
  assert(nodes['shop-msg'].innerHTML.includes('生命已满'));
  press('Digit2');assert.equal(t.player.potions,2);assert.equal(t.embers,0);
  press('Digit3');assert.equal(t.bag.bomb,0,'cannot afford it');
  assert(nodes['shop-msg'].innerHTML.includes('还差 50 余烬'));
  const x=t.player.x;advance(.5);assert.equal(t.player.x,x,'the world waits while shopping');
  press('Escape');assert.equal(t.state,'play');assert(!sandbox.EmberGame.paused);
  t.action('interact');assert.equal(t.state,'shop','only one hello per visit');
});
test('kills pay embers, and later maps hit harder with tougher enemies',()=>{
  const e=t.enemies[0];e.hp=1;e.cd=99;t.player.x=e.x-40;t.player.face=1;t.player.inv=100;
  t.action('attack');advance(.12);assert(e.dead);assert.equal(t.embers,25);
  t.loadStage(stageOf('sewers'));assert.equal(t.enemies[0].max,Math.round(72*1.35));
  t.loadStage(stageOf('ramparts'));const el=t.enemies.find(q=>q.elite);assert(el);assert.equal(el.max,Math.round(260*1.7));assert(el.w>30);
  t.player.inv=0;t.player.x=1400;t.shots.push({x:t.player.x+13-60,y:t.player.y+20,vx:320,life:2,d:Math.round(12*t.L.dmgK)});advance(.3);assert.equal(t.player.hp,80);
});
test('falling into a rampart gap hurts and puts you back on solid ground',()=>{
  t.loadStage(stageOf('ramparts'));t.player.x=780;t.player.y=428;advance(.05);
  t.player.x=950;t.player.y=430;t.player.vy=0;t.player.ground=false;advance(.8);
  assert.equal(t.player.hp,80);assert(t.player.x<900-26,'back before the gap');assert.equal(t.player.y,428);
});
test('sewer acid burns and cannot be pogoed off',()=>{
  t.loadStage(stageOf('sewers'));const a=t.L.acid[0];t.player.x=a[0]+40;t.player.y=428;advance(.2);assert.equal(t.player.hp,100,'acid warns before it bites');advance(.4);assert(t.player.hp<100);
  t.player.inv=100;t.player.x=a[0]+40;t.player.y=388;t.player.vy=200;t.player.ground=false;press('KeyS');t.action('attack');advance(.12);release('KeyS');assert(t.player.vy>0,'no bounce off acid');
});
test('dying on a later map retries it with the stats you came in with',()=>{
  t.player.damage=50;t.player.potions=3;t.embers=120;t.loadStage(stageOf('sewers'));
  t.embers=300;t.player.potions=0;t.player.hp=20;t.player.inv=0;t.hurt(999,0);assert.equal(t.state,'dead');
  t.retryStage();assert.equal(t.state,'play');assert.equal(t.stage,stageOf('sewers'));assert.equal(t.embers,120);assert.equal(t.player.potions,3);assert.equal(t.player.damage,50);assert(t.player.hp>=50);
});
test('hits knock enemies back but never off their ledge, with slash marks; kills shatter',()=>{
  const e=t.enemies[3];e.cd=99;e.x=1830-e.w-6;e.hp=e.max=400;t.player.x=e.x-45;t.player.y=318;t.player.vy=0;t.player.face=1;t.player.inv=100;advance(.02);
  t.action('attack');advance(.12);assert(t.fx.some(f=>f.kind==='blade'&&f.target===e),'directional cut on the struck enemy');assert(e.kb>0,'knocked back');
  for(let i=0;i<4;i++){advance(.4);assert(e.x+e.w<=1830&&e.x>=1650,'stays on its ledge');t.player.x=e.x-45;t.player.y=318;t.player.face=1;t.action('attack');advance(.12);}
  e.hp=1;advance(.4);t.player.x=e.x-45;t.player.y=318;t.action('attack');advance(.12);assert(e.dead);assert(t.chunks.length>=8,'shattered');
});
test('the prologue plays on the very first run only',()=>{
  t.introSeen=false;delete storage['ember:intro-v3'];t.reset();assert.equal(t.state,'talk');assert.equal(t.talk.lines,t.TALK.prologue);
  const x=t.enemies[0].x;advance(1);assert.equal(t.enemies[0].x,x,'nothing moves while talking');
  finishTalk();assert.equal(t.state,'play');assert.equal(storage['ember:intro-v3'],'1');assert(t.codex.lore.prologue);
  t.reset();assert.equal(t.state,'play');
});
test('the bellkeeper tells the story and hands over a fire flask',()=>{
  t.player.x=t.L.npc-13;t.player.y=428;advance(.02);assert.equal(nodes['chest-btn'].textContent,'交谈');
  t.action('interact');assert.equal(t.state,'talk');assert.equal(t.talk.lines,t.TALK.keeper);
  press('KeyE');assert.equal(t.talk.i,0,'first press shows the whole line');press('KeyE');assert.equal(t.talk.i,1,'second press turns the page');
  finishTalk();assert.equal(t.state,'play');assert.equal(t.bag.bomb,1);assert(t.codex.lore.keeper);
  t.action('interact');assert.equal(t.talk.lines,t.TALK.keeper2,'afterwards he only says one line');finishTalk();
});
test('each floor hides a keepsake that unlocks a page of lore',()=>{
  const s=t.L.lore;t.player.x=s.x-13;t.player.y=428;advance(.02);assert.equal(nodes['chest-btn'].textContent,'查看');
  t.action('interact');finishTalk();assert(t.keepsakes[s.id]);assert(t.codex.lore[s.id]);assert(t.codex.items[s.id]);assert.equal(t.embers,25,'story discovery rewards exploration');
  advance(.02);assert.equal(nodes['chest-btn'].hidden,true,'nothing left to read here');
});
test('the quick belt skips empty slots, remembers the equipped item and updates after the last use',()=>{
  Object.assign(t.bag,{bomb:1,knife:0,frost:1});t.loadStage(0,true);
  t.action('cycle');assert.equal(t.sel,'frost');assert.equal(t.bag.frost,1);
  assert.equal(nodes['item-switch'].hidden,false);assert(nodes['belt-label'].textContent.includes('寒霜铃'));
  listeners.pagehide();t.showMenu();t.continueRun();assert.equal(t.sel,'frost');
  t.action('use');assert.equal(t.bag.frost,0);assert.equal(t.sel,'bomb');
  assert(nodes['belt-label'].textContent.includes('火油罐'));
  t.action('use');assert.equal(t.bag.bomb,0);assert(nodes['belt-label'].textContent.includes('已用完'));
  advance(2);assert.equal(nodes['item-switch'].hidden,true);
});
test('fire flasks burst on enemies, knives fly on target, the frost bell freezes',()=>{
  const e=t.enemies[0];e.cd=99;t.player.inv=100;t.player.face=1;t.player.x=e.x-240;e.max=e.hp=72;t.bag.bomb=1;t.sel='bomb';press('KeyU');release('KeyU');assert.equal(t.thrown.length,1);assert.equal(t.bag.bomb,0);
  advance(.64);assert.equal(t.thrown.length,0);assert.equal(e.hp,72-55);assert(e.oilT>0);advance(.55);assert(e.hp<72-55);
  t.reset();const g=t.enemies[0];g.cd=99;t.player.inv=100;t.player.face=1;t.player.x=g.x-200;g.max=g.hp=72;t.bag.knife=2;t.sel='knife';press('KeyU');release('KeyU');advance(.4);assert.equal(g.hp,72-30);assert.equal(t.bag.knife,1);
  t.reset();const f=t.enemies[0];t.player.face=1;t.player.x=f.x-60;t.player.inv=0;t.bag.frost=1;t.sel='frost';press('KeyU');release('KeyU');assert(f.frozen>2.5);
  const fx0=f.x;advance(1.5);assert.equal(f.x,fx0,'frozen enemies stand still');assert.equal(t.player.hp,100,'and cannot attack');advance(2);assert.equal(f.frozen,0);
});
function flaskScene(kind,x=408,y=430){
  t.reset(true,'lamp');t.loadStage(0,true);t.cam=0;
  const p=t.player,e=t.enemies[0];
  t.enemies.splice(1);
  Object.assign(e,{x,y,w:34,h:50,floor:y+50,origin:x,cd:99,hp:300,max:300,waitingForHit:true,wind:0});
  Object.assign(p,{x:110,y:428,vx:0,vy:0,face:1,inv:20,ground:true});
  t.platforms.splice(0,t.platforms.length,{x:0,y:480,w:1000,h:160,groundBlock:true});
  t.bag[kind]=3;t.sel=kind;return e;
}
test('oil flask lock follows a crossing enemy and keeps burning after contact',()=>{
  const e=flaskScene('bomb');t.action('use');
  assert.strictEqual(t.thrown[0].target,e);assert(t.thrown[0].vy<0);
  t.drawItemTargets();t.drawThrown();t.drawFx();
  for(let i=0;i<60&&t.thrown.length;i++){e.x+=2.1;t.updateThrown(1/60);}
  assert.equal(t.thrown.length,0);assert.equal(e.hp,245);assert(e.oilT>3);
  assert.equal(t.oilPools.length,1);t.drawOilPools();t.drawBurning(e);t.drawFx();
  e.x+=220;for(let i=0;i<200;i++)t.advanceOil(1/60);
  assert.equal(e.hp,245-6*6,'six half-second ticks while the enemy escapes');assert.equal(t.oilPools.length,0);
});
test('oil carries up to a high platform, stays on the deck and leaves with it',()=>{
  const e=flaskScene('bomb',464,294),deck={x:419,y:344,w:124,h:14};
  t.platforms.push(deck);t.action('use');assert.strictEqual(t.thrown[0].target,e);
  for(let i=0;i<65&&t.thrown.length;i++)t.updateThrown(1/60);
  assert.equal(e.hp,245);assert.strictEqual(t.oilPools[0].deck,deck);
  assert(t.oilPools[0].from>=0&&t.oilPools[0].to<=deck.w);
  deck.off=true;t.advanceOil(1/60);assert(!t.oilPools.length);
});
test('free lob leaves a temporary ground fire which can catch a later enemy without hurting its bearer',()=>{
  const e=flaskScene('bomb',890);const hp=t.player.hp;t.action('use');
  assert(!t.thrown[0].target);for(let i=0;i<65;i++)t.updateThrown(1/60);
  assert.equal(t.oilPools.length,1);const pool=t.oilPools[0];
  e.x=t.player.x=pool.deck.x+(pool.from+pool.to)/2;
  for(let i=0;i<31;i++)t.advanceOil(1/60);
  assert.equal(e.hp,294);assert.equal(t.player.hp,hp);assert(e.oilT>0);
  press('Escape');release('Escape');assert(t.oilPaused);const life=pool.life;
  advance(2);assert.equal(pool.life,life);assert.equal(e.hp,294);
  press('Escape');release('Escape');t.loadStage(0);assert.equal(t.oilPools.length,0);
});
test('several oil spills refresh one timer, cannot farm kills and never leak into a respawn',()=>{
  const e=flaskScene('bomb',300);t.action('use');t.action('use');
  for(let i=0;i<34;i++)t.updateThrown(1/60);
  assert.equal(e.hp,190);assert.equal(t.oilPools.length,1);
  for(let i=0;i<30;i++)t.advanceOil(1/60);
  assert.equal(e.hp,184);assert(e.oilT>0);
  t.player.checkX=900;t.respawn();assert.equal(t.oilPools.length,0);assert(!e.oilT);
  const q=flaskScene('bomb');q.hp=60;const before=t.kills;t.action('use');
  for(let i=0;i<280;i++)t.updateThrown(1/60);
  assert(q.dead);assert.equal(t.kills,before+1);
});
test('knives track elevated targets, prefer an unobstructed aim and retain shield counters',()=>{
  const e=flaskScene('knife',399,255);
  t.action('use');assert.strictEqual(t.thrown[0].target,e);assert(t.thrown[0].vy<0);
  for(let i=0;i<45&&t.thrown.length;i++){e.y+=2.6;t.updateThrown(1/60);}
  assert.equal(e.hp,270);assert(t.fx.some(f=>f.k==='knifeHit'));t.drawFx();
  const q=flaskScene('knife',130);t.player.x=415;t.action('use');assert.strictEqual(t.thrown[0].target,q);
  for(let i=0;i<40;i++)t.updateThrown(1/60);
  assert.equal(q.hp,270);
  const shield=flaskScene('knife',300);Object.assign(shield,{type:'shield',face:-1,wind:0,swing:0});
  t.action('use');for(let i=0;i<40;i++)t.updateThrown(1/60);
  assert.equal(shield.hp,300);
});
test('weapons stay on the player side of a closed gate and ignore offscreen or defeated targets',()=>{
  for(const id of ['knife','bomb']){
    const e=flaskScene(id,310);t.platforms.push({x:278,w:24,y:320,h:160,solid:true,roadGate:true});
    t.action('use');assert(!t.thrown[0].target);
    for(let i=0;i<210;i++)t.updateThrown(1/60);assert.equal(e.hp,300);
    t.platforms.pop();e.dead=true;t.action('use');assert(!t.thrown[0].target);
    e.dead=false;t.cam=780;t.action('use');assert(!t.thrown[1].target);
  }
});
test('boss phase protection suppresses oil damage and frost, then a live target takes normal damage',()=>{
  const arena=t.STAGES.findIndex(a=>a.arena);t.loadStage(arena);t.flags.boss=true;
  const e=t.enemies.find(q=>q.type==='boss');t.player.x=e.x-90;t.player.y=e.y+e.h-52;
  t.bag.bomb=1;t.sel='bomb';t.action('use');
  for(let i=0;i<30;i++)t.updateThrown(1/60);
  assert(e.oilT>0);e.phaseInv=2;const hp=e.hp;
  t.bag.frost=2;t.sel='frost';t.action('use');assert(!(e.frozen>0));assert(!t.itemLock('knife',e.x-90,e.y+22));
  for(let i=0;i<38;i++)t.advanceOil(1/60);assert.equal(e.hp,hp);
  e.phaseInv=0;t.action('use');assert.equal(e.frozen,1.5);
  for(let i=0;i<36;i++)t.advanceOil(1/60);assert(e.hp<hp);
});
test('frost and healing visuals are available to both keyboard and touch actions',()=>{
  const e=flaskScene('frost',240);t.action('use');assert(e.frozen>2);
  assert(t.fx.some(f=>f.k==='frost'));t.player.hp-=20;t.player.potions=1;t.action('heal');
  assert(t.fx.some(f=>f.k==='mend'));t.drawFx();
});
test('relics: the plate blocks every third hit, second wind saves a ghost, and the pendant heals after four kills',()=>{
  t.relics.plate=true;t.hurt(20,0);assert.equal(t.player.hp,80);t.player.inv=0;t.hurt(20,0);assert.equal(t.player.hp,60);t.player.inv=0;t.hurt(20,0);assert.equal(t.player.hp,60);
  t.reset();t.relics.wind=true;t.player.hp=20;t.hurt(50,0);assert.equal(t.player.hp,20);assert.equal(t.state,'play');t.player.inv=0;t.hurt(50,0);assert.equal(t.state,'dead');
  t.reset(false,'bell');t.relics.leech=true;t.player.hp=60;for(const e of t.enemies.slice(0,4))t.killEnemy(e);assert.equal(t.player.hp,80);t.reset(false,'lamp');
});
test('Tab opens inventory, stays within panels, B closes it and M switches to map',()=>{
  const tap=code=>{press(code);release(code);};
  tap('Tab');assert.equal(t.state,'bag');assert(nodes.panel.innerHTML.includes('data-tab="bag" class="on"'));
  listeners.keydown({code:'Tab',repeat:true,preventDefault:noop});assert.equal(t.state,'bag');
  tap('ArrowRight');assert(nodes.panel.innerHTML.includes('data-tab="dex" class="on"'));
  tap('Tab');assert.equal(t.state,'bag');tap('KeyB');assert.equal(t.state,'play');tap('Tab');
  assert(nodes.panel.innerHTML.includes('data-tab="bag" class="on"'));
  tap('KeyM');assert.equal(t.state,'map');tap('Tab');assert.equal(t.state,'map');tap('KeyB');assert.equal(t.state,'bag');
  tap('KeyB');assert.equal(t.state,'play');
});
test('the bag opens with B, and the codex keeps sightings, kills and items across runs',()=>{
  press('KeyB');release('KeyB');assert.equal(t.state,'bag');const x=t.enemies[0].x;advance(1);assert.equal(t.enemies[0].x,x);press('Escape');assert.equal(t.state,'play');
  t.cam=0;advance(.02);assert(t.codex.seen.guard);const k=t.codex.kills.guard||0,e=t.enemies[0];e.hp=1;t.player.x=e.x-45;t.player.face=1;t.player.inv=100;t.action('attack');advance(.12);
  assert.equal(t.codex.kills.guard,k+1);assert(JSON.parse(storage['ember:codex']).kills.guard>=1,'saved to the device');
  t.reset();assert.equal(t.codex.kills.guard,k+1,'a new run keeps the codex');assert.equal(t.bag.bomb,0,'but starts with an empty bag');
});
test('the warden speaks when you enter his hall; after a retry only one line',()=>{
  t.loadStage(FINAL);t.enemies.forEach(e=>{if(e.type!=='boss')e.dead=true;});t.player.x=t.L.trigger+20;t.player.y=428;t.player.inv=0;advance(.02);
  assert.equal(t.state,'talk');assert.equal(t.talk.lines,t.TALK.boss);advance(2);assert.equal(t.player.hp,100,'he waits while talking');finishTalk();assert.equal(t.state,'play');
  t.player.hp=20;t.hurt(999,0);t.retryStage();t.enemies.forEach(e=>{if(e.type!=='boss')e.dead=true;});t.player.x=t.L.trigger+20;t.player.y=428;advance(.02);assert.equal(t.talk.lines,t.TALK.boss2);finishTalk();
  const b=t.enemies.find(e=>e.type==='boss');b.hp=1;t.player.x=b.x-60;t.player.face=1;t.player.inv=100;t.action('attack');advance(.12);assert(b.dead);assert.equal(t.state,'cine','the defeat plays out first');finishCine();assert.equal(t.talk.lines,t.TALK.bossDown);assert(t.talk.auto,'and the lines run by themselves');finishTalk();assert(t.codex.lore.warden);
});
test('the waystation sells items and one relic per visit',()=>{
  t.loadStage(firstRest());t.embers=1000;t.player.x=t.L.shop-13;t.player.y=428;advance(.02);t.action('interact');finishTalk();assert.equal(t.state,'shop');
  press('Digit3');press('Digit4');press('Digit5');assert.deepEqual([t.bag.bomb,t.bag.knife,t.bag.frost],[2,4,1]);
  const before=t.embers;press('Digit6');assert.equal(Object.keys(t.relics).length,1);const after=t.embers;assert(after<before);press('Digit6');assert.equal(t.embers,after,'sold out');
  t.showMenu();t.continueRun();assert.deepEqual([t.bag.bomb,t.bag.knife,t.bag.frost],[2,4,1]);
  assert.equal(t.embers,after);t.player.x=t.L.shop-13;t.action('interact');finishTalk();press('Digit6');
  assert.equal(t.embers,after,'the paid-for goods and the empty shelf both survive a reload');
});
test('soul charges only from melee and casts a damaging projectile at three charges',()=>{
  const e=t.enemies[0];e.hp=e.max=200;e.cd=99;t.player.inv=100;t.player.x=e.x-45;t.player.face=1;
  for(let i=0;i<3;i++){t.player.x=e.x-45;t.action('attack');advance(.4);}
  assert.equal(t.player.soul,3);const hp=e.hp;t.player.x=e.x-190;t.action('cast');assert.equal(t.player.soul,0);assert(t.thrown.some(o=>o.k==='soul'));advance(.4);assert(e.hp<hp);assert.equal(t.player.soul,0,'soul projectile does not recharge itself');
  const inFlight=t.thrown.length;t.action('cast');assert.equal(t.thrown.length,inFlight,'cannot cast without charge');
});
test('campfire restores once per station, and retry restores skills and soul from the entry snapshot',()=>{
  t.player.skills.flame=2;t.player.soul=2;t.loadStage(stageOf('sewers'));t.player.skills.flame=3;t.player.soul=0;t.retryStage();assert.equal(t.player.skills.flame,2);assert.equal(t.player.soul,2);
  t.loadStage(firstRest());t.player.x=t.L.fire-13;t.player.y=428;t.player.hp=12;t.player.potions=0;t.player.soul=0;t.action('interact');assert.equal(t.player.hp,t.player.max);assert.equal(t.player.potions,1);assert.equal(t.player.soul,3);t.player.hp=50;t.action('interact');assert.equal(t.player.hp,50,'campfire is single use');
});
test('soul upgrade increases damage and can pierce multiple enemies',()=>{
  const a=t.enemies[0],b=t.enemies[2];a.cd=b.cd=99;a.hp=a.max=200;b.hp=b.max=200;a.x=a.origin=500;b.x=b.origin=550;a.y=b.y=434;a.floor=b.floor=480;t.player.x=300;t.player.y=428;t.player.face=1;t.player.inv=100;t.player.skills.flame=1;t.player.soul=3;t.action('cast');advance(.5);assert.equal(a.hp,142);assert.equal(b.hp,142);
});
test('breakable urns pay once and are restored on a stage retry',()=>{
  const b=t.breakables[0];assert.equal(b.kind,0);t.player.x=b.x-40;t.player.face=1;t.player.inv=100;t.action('attack');advance(.12);assert(b.broken);assert.equal(t.embers,20);advance(.4);t.action('attack');advance(.12);assert.equal(t.embers,20);t.retryStage();assert(!t.breakables[0].broken);assert.equal(t.embers,0);
});
test('the boss telegraphs and fires an aimed flame at a distant player',()=>{
  t.loadStage(FINAL);t.flags.boss=true;t.enemies.forEach(e=>{if(e.type!=='boss')e.dead=true;});const b=t.enemies.find(e=>e.type==='boss');t.player.x=b.x-300;t.player.y=428;t.player.inv=100;b.spellCd=0;advance(.05);assert(b.spell);assert(b.wind>0);assert.equal(t.shots.length,0);advance(1);assert(t.shots.some(s=>s.flame),'after the warning a flame travels toward the player');
});
test('the merchant sells one attack upgrade per station',()=>{
  t.loadStage(firstRest());t.embers=1000;t.player.x=t.L.shop-13;t.action('interact');finishTalk();const damage=t.player.damage;press('Digit7');assert.equal(t.player.damage,damage+8);const cash=t.embers;press('Digit7');assert.equal(t.player.damage,damage+8);assert.equal(t.embers,cash);
});
test('freezing the warden cancels a queued ranged attack',()=>{
  t.loadStage(FINAL);t.flags.boss=true;t.enemies.forEach(e=>{if(e.type!=='boss')e.dead=true;});const b=t.enemies.find(e=>e.type==='boss');t.player.x=b.x-100;t.player.y=428;t.player.inv=100;b.spell=true;b.wind=.3;b.spellCd=99;t.bag.frost=1;t.sel='frost';t.action('use');assert(!b.spell);assert.equal(b.wind,0);advance(.5);assert.equal(t.shots.length,0);
});
test('new relics reward soul casting, healthy swordplay and repeated kills',()=>{
  t.relics.wick=true;t.player.hp=60;t.player.soul=3;t.action('cast');assert.equal(t.player.hp,80);
  t.reset();t.relics.hunter=true;const e=t.enemies[0];e.hp=100;e.cd=99;t.player.x=e.x-45;t.player.inv=100;t.action('attack');advance(.12);assert.equal(e.hp,100-Math.round(t.player.damage*1.3));
  t.reset();t.relics.salvager=true;for(const foe of t.enemies.slice(0,4))t.killEnemy(foe);assert.equal(t.bag.bomb,1);
});
test('climbing through the prison spring deck still allows ordinary spring landings',()=>{
  const p=t.player;
  const [ropeX]=t.L.climbs[0],[padX,padY,padWidth]=t.L.springs[0];
  assert(t.platforms.some(a=>a.y===padY&&a.x<=ropeX&&a.x+a.w>=ropeX));
  assert(ropeX>=padX&&ropeX<=padX+padWidth,'the ladder meets the spring');
  const floor=t.platforms.find(a=>a.groundBlock&&a.x<=ropeX&&ropeX<a.x+a.w);
  const feet=()=>p.y+p.h;
  Object.assign(p,{x:ropeX-p.w/2,y:padY-p.h-18,vy:0,ground:false,inv:10});

  press('KeyS');advance(.45);
  assert(feet()>padY+15&&p.vy>0,'down climbs through the spring platform');
  advance(2);release('KeyS');
  assert.equal(feet(),floor.y);assert(p.ground,'the solid floor catches the player');

  press('KeyW');
  for(let frame=0;frame<180&&feet()>padY-28;frame++)t.step(1/60);
  release('KeyW');
  assert(feet()<=padY-28&&p.vy<0,'up climbs back past the same platform');
  let falling=false,bounced=false;
  for(let frame=0;frame<120&&!bounced;frame++){
    t.step(1/60);
    if(p.vy>0)falling=true;
    if(falling&&p.vy<0&&Math.abs(feet()-padY)<1)bounced=true;
  }
  assert(bounced,'after letting go the next ordinary landing triggers the spring');
  advance(.12);assert(feet()<padY-55,'the player rises clear of the spring');
});
test('down plus jump drops through only the current suspended platform',()=>{
  t.player.x=520;t.player.y=318;t.player.vy=0;t.player.ground=true;t.player.jumps=0;t.platforms.push({x:460,y:420,w:170,h:22});press('KeyS');press('Space');advance(.3);release('Space');release('KeyS');assert.equal(t.player.y,420-t.player.h);assert(t.player.ground,'landed on the lower platform');
});
test('down plus jump on solid ground or a raised block still jumps',()=>{
  press('KeyS');press('Space');advance(.05);release('Space');release('KeyS');assert(t.player.y<428&&t.player.vy<0,'solid floor does not drop');
  t.reset();const a=t.platforms.find(p=>p.solid);t.player.x=a.x+15;t.player.y=a.y-t.player.h;t.player.ground=true;press('KeyS');press('Space');advance(.05);release('Space');release('KeyS');assert(t.player.y<a.y-t.player.h&&t.player.vy<0,'raised stone is solid');
});
test('raised terrain blocks walking through its side and can be jumped onto',()=>{
  const a=t.platforms.find(p=>p.solid);t.player.inv=100;t.player.x=a.x-t.player.w-5;press('KeyD');advance(.2);release('KeyD');assert(t.player.x+t.player.w<=a.x+.01,'side blocks the player');t.action('jump');press('KeyD');advance(.45);release('KeyD');assert(t.player.x>a.x-t.player.w,'jump passes the ledge');advance(.6);assert(t.player.ground);
});
test('enemies and caches start outside the new solid terrain',()=>{
  for(const i of ['prison','sewers','ramparts','ossuary','tower'].map(stageOf)){t.loadStage(i);for(const e of t.enemies)for(const a of t.platforms.filter(q=>q.solid))assert(!(e.floor>a.y&&e.origin+e.w>a.x&&e.origin<a.x+a.w),t.L.name+' enemy starts inside a solid');for(const b of t.breakables)for(const a of t.platforms.filter(q=>q.solid))assert(!(b.x>a.x-13&&b.x<a.x+a.w+13),t.L.name+' urn starts inside a solid');}
});
test('ground rolls leave a raised platform in either direction when there is a floor below',()=>{
  for(const hero of ['lamp','bell','bow'])for(const direction of [-1,1]){
    t.reset(true,hero);t.enemies.forEach(e=>e.dead=true);
    const p=t.player,deck={x:1900,y:370,w:190,h:22},floor={x:1550,y:480,w:900,h:160,groundBlock:true};
    t.platforms.splice(0,t.platforms.length,deck,floor);
    const x=direction>0?2045:1915;
    Object.assign(p,{x,y:deck.y-p.h,face:direction,ground:true});t.action('roll');advance(.75);
    assert((p.x-x)*direction>95);assert(p.ground&&Math.abs(p.y+p.h-floor.y)<.01);
    const key=direction>0?'KeyD':'KeyA',landedX=p.x;
    press(key);advance(.22);release(key);assert((p.x-landedX)*direction>15);
  }
});
test('a downward roll drops through only the top deck and keeps its footing over a void',()=>{
  for(const below of [true,false]){
    t.reset();t.enemies.forEach(e=>e.dead=true);
    const p=t.player,top={x:1600,y:370,w:750,h:22},lower={...top,y:404,off:!below};
    t.platforms.splice(0,t.platforms.length,top,lower);
    Object.assign(p,{x:1840,y:top.y-p.h,ground:true,face:1});
    press('KeyS');t.action('roll');advance(.7);release('KeyS');
    assert(p.ground);assert.equal(Math.round(p.y+p.h),below?404:370);assert.equal(p.drop,null);
  }
});
test('ground rolls stop at exposed banks and unsupported platform ends in both directions; a jump can leave them',()=>{
  for(const hero of ['lamp','bell','bow'])for(const direction of [-1,1]){
    for(const raised of [false,true]){
      t.reset(true,hero);t.enemies.forEach(e=>e.dead=true);
      const p=t.player,top=raised?370:480;
      const deck={x:1900,y:top,w:240,h:raised?22:160,groundBlock:!raised};
      t.platforms.splice(0,t.platforms.length,deck);
      p.x=direction>0?deck.x+deck.w-p.w-20:deck.x+20;
      p.y=top-p.h;p.ground=true;p.face=direction;
      const start=p.x;t.action('roll');advance(.65);
      assert((p.x-start)*direction>10,'roll advanced');
      assert(p.ground&&Math.abs(p.y+p.h-top)<.01,'still supported');
      assert(p.x+p.w/2>deck.x&&p.x+p.w/2<deck.x+deck.w,'stops over the edge');
      const code=direction>0?'KeyD':'KeyA';press(code);t.action('jump');advance(.65);release(code);
      assert(direction>0?p.x>deck.x+deck.w:p.x+p.w<deck.x,'deliberate jump clears the edge');
    }
  }
});
test('real prison trench has solid banks and can be rolled through from either side',()=>{
  for(const [hero,x,face,direction] of [['lamp',2118,1,1],['bow',2118,1,1],['bell',2242,-1,-1]]){
    t.reset(true,hero);t.enemies.forEach(e=>e.dead=true);
    const p=t.player;Object.assign(p,{x,y:480-p.h,face,ground:true,inv:3});
    t.action('roll');
    for(let i=0;i<72;i++){
      t.step(1/60);
      assert(p.y+p.h<=506.01,'feet never sink below trench floor');
    }
    assert((p.x-x)*direction>90,'crossed the bank');assert(p.ground);
  }
  t.reset(true,'lamp');
});
test('a ground enemy cannot walk into an elevated stone ledge',()=>{
  const e=t.enemies[0],a=t.platforms.find(q=>q.solid);t.player.x=a.x+80;t.player.inv=100;advance(5);assert(e.x+e.w<=a.x+.01);
});
test('a defeated chapter boss unlocks a replay with a balanced fresh loadout',()=>{
  t.reset();const idx=t.STAGES.findIndex(s=>s.bossKind==='lock');t.loadStage(idx);t.killEnemy(t.enemies[0]);assert.equal(storage['ember:unlocked'],'2');assert.equal(nodes['chapter-2'].disabled,false);assert.equal(nodes['chapter-3'].disabled,true);t.startChapter(2);assert.equal(t.L.chapter,2);assert(t.L.chapterStart);assert.equal(t.state,'talk');assert.equal(t.player.damage,23);assert.equal(t.player.hp,120);assert.equal(t.player.potions,2);assert.equal(t.bag.bomb,2);
});
test('all four boss arenas have an intro, a sealed exit and the correct continuation',()=>{
  for(const arena of t.STAGES.filter(s=>s.arena)){
    t.reset();const index=t.STAGES.indexOf(arena);t.loadStage(index);
    t.player.x=arena.trigger+20;t.player.y=428;t.player.inv=100;advance(.03);
    assert.equal(t.state,'talk',arena.name+' has an introduction');assert(t.talk.arena);assert(!t.sceneArt);finishTalk();
    const boss=t.enemies.find(e=>e.type==='boss');t.player.x=arena.seal+20;advance(.03);
    assert.equal(t.state,'play');assert.equal(t.stage,index);assert(t.player.x<=arena.seal);
    t.killEnemy(boss);assert.equal(t.state,'cine',arena.name+' has a defeat scene');finishCine();
    assert.equal(t.state,'talk',arena.name+' has a conclusion');assert(t.talk.arena);assert(!t.sceneArt);
    finishTalk();assert.equal(t.state,'play','the death dialogue leaves the player free to walk');
    t.player.x=arena.seal+20;advance(.1);
    if(arena.bossKind==='warden'){
      assert.equal(t.state,'cine');finishCine();assert.equal(t.state,'win');assert.equal(t.talk.lines,t.TALK.ending);
    }else{
      assertGateStory(index,5);assert.equal(JSON.parse(storage['ember:save']).coda,arena.bossKind);
      finishTalk();advance(1);assert.equal(t.stage,index+1);assert(t.L.rest);
    }
  }
});
test('boss health scales by encounter and cycle and preserves wounded saves at the same fraction',()=>{
  const health={lock:[370,540],brood:[540,800],standard:[840,1210],warden:[1040,1580]};
  for(const [kind,[oldMax,firstMax]] of Object.entries(health)){
    const index=t.STAGES.findIndex(room=>room.bossKind===kind);
    for(const cycle of [0,1,4]){
      t.cycle=cycle;t.loadStage(index);
      const max=Math.round(firstMax*(1+.35*cycle));
      assert.equal(t.enemies[0].max,max);
      const save=JSON.parse(storage['ember:save']);
      const old=Math.round((cycle?330*t.L.hpK:oldMax)*(1+.35*cycle));
      save.boss={hp:Math.round(old*.47),max:old,phase:1,rage:true,phase3:false};
      storage['ember:save']=JSON.stringify(save);
      t.showMenu();t.continueRun();
      const restored=Math.round(max*save.boss.hp/old);
      assert.equal(t.enemies[0].hp,restored);assert.equal(t.enemies[0].phase,1);assert(t.enemies[0].rage);
      t.respawn();t.showMenu();t.continueRun();
      assert.equal(t.enemies[0].hp,restored,'a new save must not apply the change twice');
    }
  }
  t.cycle=0;
});
test('campaign and free selection resume a fallen boss before or after its one-time reward',()=>{
  for(const selected of [false,true]){
    const key=selected?'ember:selected-save':'ember:save';
    for(const arena of t.STAGES.filter(s=>s.arena)){
      t.showMenu();
      if(selected)t.selectLevel(t.STAGES.find(s=>s.chapter===arena.chapter&&!s.arena&&!s.rest));
      else t.reset(true,'lamp');
      finishTalk();
      t.player.shards=2;t.player.soul=1;
      t.loadStage(t.STAGES.indexOf(arena));
      const entryMax=t.player.max,entryCoins=t.embers;
      t.killEnemy(t.enemies.find(e=>e.type==='boss'));
      const coins=t.embers;
      assert(coins>entryCoins);assert.equal(JSON.parse(storage[key]).boss.rewarded,false);
      t.showMenu();t.continueRun(selected);
      assert.equal(t.state,'talk');assert.equal(t.player.shards,2);assert.equal(t.embers,coins);
      assert(t.enemies.find(e=>e.type==='boss').dead);assert(t.talk.arena);
      t.showMenu();t.continueRun(selected);finishTalk();
      assert.equal(t.player.shards,3);assert.equal(t.player.max,entryMax+20);
      assert.equal(JSON.parse(storage[key]).boss.rewarded,true);
      for(let i=0;i<2;i++){
        t.showMenu();t.continueRun(selected);
        assert.equal(t.state,'play');assert.equal(t.player.max,entryMax+20);
        assert.equal(t.player.shards,3);assert.equal(t.embers,coins);
        assert(t.enemies.find(e=>e.type==='boss').dead);
        assert(t.player.x>arena.gate&&t.player.x<arena.seal);
      }
      t.retryStage();assert(!t.enemies.find(e=>e.type==='boss').dead);
      assert.equal(t.player.shards,2);assert.equal(t.player.max,entryMax);assert.equal(t.embers,entryCoins);
    }
  }
  t.showMenu();
});
test('reloading or reviving at every elevated wick places the player on its original deck',()=>{
  for(const room of t.STAGES.filter(room=>room.wicks)){
    for(const wick of room.wicks.filter(wick=>wick.y<480)){
      t.reset(true,'lamp');t.loadStage(t.STAGES.indexOf(room));
      const save=JSON.parse(storage['ember:save']);save.checkX=wick.x;
      save.run.litWicks=room.wicks.indexOf(wick)+1;storage['ember:save']=JSON.stringify(save);
      t.showMenu();t.continueRun();
      assert.equal(t.player.y+t.player.h,wick.y,room.name+' continues on the lamp deck');
      t.respawn();assert.equal(t.player.y+t.player.h,wick.y,room.name+' rekindles on the lamp deck');
      assert(t.platforms.some(a=>a.y===wick.y&&t.player.x>=a.x&&t.player.x<=a.x+a.w));
    }
  }
});
test('later chapters introduce their own story when entered from the waystation',()=>{
  for(const chapter of [2,3,4]){t.reset();const idx=t.STAGES.findIndex(s=>s.chapterStart&&s.chapter===chapter);t.loadStage(idx-1);assert(t.L.rest);t.player.x=t.L.exit+25;t.player.y=428;advance(1);assert.equal(t.stage,idx);assert.equal(t.state,'talk');assert(t.talk.lines.length>=3);finishTalk();assert.equal(t.state,'play');}
});
test('the lock beast charges across its hall, hits the wall, shakes rocks loose and is left dazed',()=>{
  t.loadStage(t.STAGES.findIndex(s=>s.bossKind==='lock'));t.flags.boss=true;const b=t.enemies[0];b.cd=0;t.player.x=b.x-420;t.player.y=428;t.player.inv=100;
  advance(.05);assert.equal(b.move,'charge');assert(b.wind>0,'it scrapes and vents steam before charging');assert.equal(t.shots.length,0,'no projectiles');
  for(let i=0;i<400&&!b.stun;i++)t.step(1/120);
  assert(b.stun,'it crashed');assert(b.x<=t.L.gate+15,'it ran the whole hall');assert.equal(t.hazards.filter(h=>h.k==='rock').length,3,'rocks start to fall');
  advance(.1);const hp=b.hp;t.player.x=b.x+b.w+10;t.player.face=-1;t.action('attack');advance(.12);assert(b.stun&&b.hp<hp,'a dazed beast can be punished');
});
test('the drowned lantern spits arcing globs that leave acid pools, and dives where blades cannot reach',()=>{
  t.loadStage(t.STAGES.findIndex(s=>s.bossKind==='brood'));t.flags.boss=true;const b=t.enemies[0];b.cd=0;b.spellCd=99;t.player.x=b.x-300;t.player.y=428;t.player.inv=100;
  advance(.05);assert.equal(b.move,'spit');advance(.8);const globs=t.shots.filter(s=>s.k==='glob');assert.equal(globs.length,3);assert(globs.every(s=>s.g>0),'they fly in arcs');
  advance(1.2);assert(t.hazards.some(h=>h.k==='pool'),'globs leave pools of acid');
  t.shots.length=0;t.hazards.length=0;Object.assign(b,{move:'',wind:0,act:0,rec:0,cd:0,spellCd:0});advance(.7);assert(b.under>.5,'it sinks');
  const hp=b.hp;t.player.x=b.x;t.player.face=1;t.action('attack');advance(.12);assert.equal(b.hp,hp,'a submerged lantern cannot be cut');
});
test('the standard-bearer plants its banner and spectral spears burst up one after another',()=>{
  t.loadStage(t.STAGES.findIndex(s=>s.bossKind==='standard'));t.flags.boss=true;const b=t.enemies[0];b.spellCd=0;t.player.x=b.x-300;t.player.y=428;t.player.inv=100;
  advance(.05);assert.equal(b.move,'plant');advance(.8);const sp=t.hazards.filter(h=>h.k==='spear');assert(sp.length>=4,'a line of spears');
  assert(sp.every((h,i)=>i===0||h.delay>sp[i-1].delay),'each spear rises a moment after the last');assert(sp.every(h=>h.x<b.x),'they march toward the player');
});
test('the warden tolls his bell in phase two; the ring is too tall to jump but can be rolled through',()=>{
  t.loadStage(FINAL);t.flags.boss=true;t.enemies.forEach(e=>{if(e.type!=='boss')e.dead=true;});const b=t.enemies.find(e=>e.type==='boss');b.rage=true;b.tollCd=0;b.spellCd=99;b.cd=99;t.player.x=b.x-400;t.player.y=428;t.player.inv=100;
  advance(.05);assert.equal(b.move,'toll');advance(.7);assert.equal(t.waves.filter(w=>w.k==='toll').length,2);
  b.frozen=99;t.waves.length=0;const ground=()=>{t.player.x=900;t.player.y=428;t.player.vx=0;t.player.vy=0;t.player.inv=0;t.player.roll=0;t.player.rollCd=0;t.player.hp=100;t.player.face=1;advance(.05);};
  ground();t.waves.push({x:t.player.x+13+90,dir:-1,life:1,k:'toll',h:150,v:330,d:20});t.action('jump');advance(.5);assert(t.player.hp<100,'jumping does not clear the toll');
  ground();t.waves.push({x:t.player.x+13+60,dir:-1,life:1,k:'toll',h:150,v:330,d:20});t.action('roll');advance(.4);assert.equal(t.player.hp,100,'rolling through it does');
});
test('cutting one of the warden\'s soul-flames frees it and gives back a soul charge',()=>{
  t.loadStage(FINAL);t.player.x=t.L.trigger-100;t.player.y=428;t.player.face=1;t.player.inv=100;advance(.02);t.player.soul=0;t.shots.push({k:'flame',flame:true,x:t.player.x+13+50,y:t.player.y+20,vx:-200,vy:0,life:2,d:10});
  t.action('attack');advance(.12);assert.equal(t.shots.length,0);assert.equal(t.player.soul,1);
});
test('an iron gate drops behind you when a boss fight starts and lifts once the boss falls',()=>{
  t.loadStage(t.STAGES.findIndex(s=>s.bossKind==='lock'));t.player.x=t.L.trigger+20;t.player.y=428;t.player.inv=100;advance(.03);finishTalk();advance(.4);assert(t.gateK>.9,'the gate is down');
  t.player.x=t.L.gate-80;advance(.03);assert(t.player.x>=t.L.gate,'cannot leave mid-fight');
  t.killEnemy(t.enemies[0]);finishCine();finishTalk();assert(t.keepsakes.key,'the beast leaves the old key');assert(t.loot.some(o=>o.id==='key'),'it is drawn flying to you');t.player.x=t.L.gate-80;advance(.03);assert(t.player.x<t.L.gate,'free to go back after the fight');
});
test('ringing the bell plays the illustrated ending before the victory panel',()=>{
  t.loadStage(FINAL);t.enemies.find(e=>e.type==='boss').dead=true;t.player.x=t.L.seal+30;advance(.1);
  finishCine();assert.equal(t.state,'win');assert(t.talk&&t.talk.lines===t.TALK.ending,'the ending is narrated');assert(t.TALK.ending.every(l=>l[2]),'every ending line has an illustration');assert(t.TALK.prologue.every(l=>l[2]),'so does the prologue');
  for(let i=0;i<40&&t.talk;i++)press('KeyE');assert(!t.talk);assert(t.credits,'then the credits roll');press('KeyE');assert(!t.credits);assert.equal(nodes.panel.hidden,false,'then the victory panel');assert.equal(storage['ember:clears'],'1','a clear is counted');assert(t.keepsakes.chain,'and you keep the broken lock');
});
test('pickups show up as drawn items with a count, never as written names',()=>{
  const u=t.breakables.find(q=>q.kind===2);t.player.x=u.x-40;t.player.face=1;t.player.inv=100;t.action('attack');advance(.12);
  assert(t.floats.some(f=>f.art==='knife'&&f.t==='×2'),'a drawn knife bundle pops out');assert(!t.floats.some(f=>/飞刀/.test(f.t)),'no written name');assert(t.loot.some(o=>o.id==='knife'),'and flies to you');
  t.reset();t.player.x=t.L.npc-13;t.player.y=428;advance(.02);t.action('interact');finishTalk();assert(t.loot.some(o=>o.id==='bomb'),'the bellkeeper\'s fire flask flies over as a picture');
});
test('the furnace and awakening animate without paintings and dissolve from the last presented frame',()=>{
  const world=nodes.world;
  assert.equal(typeof sandbox.Image,'undefined','exercise the native scenery');
  // Call the painters directly so drawStory's defensive catch cannot hide a broken pose.
    for(const scene of ['furnace','chute','awaken']){
    for(const seconds of [0,.68,1.2,1.64,2.05,3.2,4.8,6.98,8]){
      const before=world.paints;
      t.SCENES[scene](seconds);
      assert(world.paints>before,scene+' must paint at '+seconds+'s');
    }
  }
  assert(t.ashSignal(1.2)>0&&t.ashSignal(2.05)>t.ashSignal(1.2));
  assert.equal(t.ashSignal(1.64),0,'the two hand signals are separated');
  t.startJourney('lamp',0);
  for(let i=0;i<t.TALK.prologue.length&&t.sceneArt!=='furnace';i++){
    press('KeyE');press('KeyE');
  }
  assert.equal(t.sceneArt,'furnace');
  advance(.55);t.drawStory();
  const presented=world.paints;
  press('KeyE');press('KeyE');assert.equal(t.sceneArt,'chute');
  const still=t.talk.ashFade;
  assert(still&&still!==world);
  assert.equal(still.width,world.width);assert.equal(still.height,world.height);
  assert.strictEqual(still.lastImage.source,world);assert.equal(still.lastImage.paints,presented);
  advance(.2);t.drawStory();
  assert.strictEqual(world.lastImage.source,still);
  assert(world.lastImage.alpha>0&&world.lastImage.alpha<1);
  advance(.3);t.drawStory();assert.equal(t.talk.ashFade,null);
  advance(5.6);assert.equal(t.sceneArt,'chute','the landing has time to settle');
  advance(.75);assert.equal(t.sceneArt,'awaken','the slide leads into waking without another tap');
});
test('exploration and boss music differ, and the girl signals once with two chimes',()=>{
  const notes=[];function FakeAudio(){this.state='running';this.currentTime=10;this.destination={};this.suspend=this.resume=()=>Promise.resolve();this.createBuffer=()=>({});this.createBufferSource=()=>({connect:noop,start:noop});this.createGain=()=>({gain:{setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop,disconnect:noop});this.createOscillator=()=>({frequency:{setValueAtTime:v=>notes.push(v),exponentialRampToValueAtTime:noop},connect:noop,start:noop,stop:noop});}
  sandbox.AudioContext=FakeAudio;t.reset();press('KeyD');release('KeyD');advance(.6);assert(notes.length>0,'exploration music starts after gesture');notes.length=0;t.loadStage(t.STAGES.findIndex(s=>s.bossKind==='brood'));t.flags.boss=true;advance(.3);assert(notes.length>=2,'boss theme has multiple layers');assert(notes.some(n=>Math.abs(n-55)<.01),'boss rhythm uses its own bass');
  t.startJourney('lamp',0);notes.length=0;
  press('KeyE');release('KeyE');press('KeyE');release('KeyE');
  assert.equal(t.talk.lines[t.talk.i][0],'青带女孩');
  assert.deepEqual(notes,[587.33,880]);
  press('KeyE');release('KeyE');
  assert.deepEqual(notes,[587.33,880],'revealing the subtitle does not retrigger the chimes');
});
test('boss unlock persists even after gameplay panels replaced the menu',()=>{
  t.reset();t.unlocked=1;t.loadStage(t.STAGES.findIndex(s=>s.bossKind==='lock'));const original=sandbox.document.getElementById;sandbox.document.getElementById=id=>id.indexOf('chapter-')===0?null:original(id);try{t.killEnemy(t.enemies[0]);assert.equal(storage['ember:unlocked'],'2');assert.equal(t.unlocked,2);assert.equal(t.state,'cine');}finally{sandbox.document.getElementById=original;}
});
test('arena bosses remain idle and invulnerable before their introduction',()=>{
  t.loadStage(t.STAGES.findIndex(s=>s.bossKind==='lock'));const b=t.enemies[0],x=b.x,hp=b.hp;t.player.x=t.L.trigger-40;t.player.y=428;t.player.inv=100;advance(2);assert.equal(b.x,x);assert.equal(b.hp,hp);assert.equal(t.shots.length,0);t.player.soul=3;t.action('cast');advance(.8);assert.equal(b.hp,hp);assert.equal(t.state,'play');t.player.x=t.L.trigger+5;advance(.05);assert.equal(t.state,'talk');
});
test('five ordinary hits remove five whole ghosts and a heavy boss strike removes two',()=>{
  for(let i=4;i>=0;i--){t.player.inv=0;t.hurt(12,0);assert.equal(t.player.hp,i*20);}assert.equal(t.state,'dead');
  t.reset();const e={struck:false,x:200,w:40};assert(t.strike(e,100,400,180,480,28));assert.equal(t.player.hp,60,'heavy boss strike costs two ghosts');t.player.inv=0;e.struck=false;t.strike(e,100,400,180,480,22);assert.equal(t.player.hp,40,'ordinary boss strike costs one ghost');
});
test('health upgrades and healing remain whole ghosts and retry restores shield progress',()=>{
  t.player.hp=40;t.player.skills.vigor=1;t.action('heal');assert.equal(t.player.hp,100);
  t.reset();t.player.x=t.chests[0].x;t.player.y=t.chests[0].y-t.player.h;t.action('interact');advance(1);t.offers[0]={kind:'up',id:'heart'};press('Digit1');assert.equal(t.player.max,120);assert.equal(t.player.hp,120);
  t.reset();t.relics.plate=true;t.player.plateHits=2;t.loadStage(stageOf('sewers'));t.player.plateHits=0;t.retryStage();assert.equal(t.player.plateHits,2);t.player.inv=0;t.hurt(10,0);assert.equal(t.player.hp,100);
});
test('held keyboard attack repeats and a delayed strike starts a fresh combo',()=>{
  press('KeyJ');assert.equal(t.player.combo,1);advance(.4);assert.equal(t.player.combo,2,'holding J chains attacks');release('KeyJ');advance(1.4);t.action('attack');assert.equal(t.player.combo,1,'combo expires when the player waits');
});
test('consumable base damage does not silently scale with enemy health by chapter',()=>{
  t.loadStage(stageOf('sewers'));const e=t.enemies[0];e.cd=99;t.player.inv=100;t.player.face=1;t.player.x=e.x-200;t.bag.knife=1;t.sel='knife';const before=e.hp;t.action('use');advance(.45);assert.equal(before-e.hp,30);
});
test('heavy swing damage is rounded consistently and tassel boosts it by forty percent',()=>{
  const e=t.enemies[0];e.hp=e.max=300;e.cd=99;t.player.inv=100;t.player.x=e.x-45;t.player.face=1;t.action('attack');advance(.4);t.player.x=e.x-45;t.action('attack');advance(.4);const before=e.hp;t.player.x=e.x-45;t.action('attack');advance(.12);assert.equal(before-e.hp,Math.round(t.player.damage*1.35));
  t.reset();t.relics.tassel=true;const q=t.enemies[0];q.hp=q.max=300;q.cd=99;t.player.inv=100;t.player.x=q.x-45;t.player.face=1;t.action('attack');advance(.4);t.player.x=q.x-45;t.action('attack');advance(.4);const before2=q.hp;t.player.x=q.x-45;t.action('attack');advance(.12);assert.equal(before2-q.hp,Math.round(t.player.damage*1.89));
});
test('inventory and shop display ghost counts rather than internal life units',()=>{
  t.player.hp=20;t.action('bag');assert(nodes.panel.innerHTML.includes('>1 / 5</b>'));press('Escape');t.loadStage(firstRest());t.player.hp=40;t.player.x=t.L.shop-13;t.action('interact');finishTalk();assert.equal(t.state,'shop');assert(nodes.panel.innerHTML.includes('>2 / 5</b>'));
});
test('first-map skills unlock after the basic actions',()=>{
  t.startJourney('lamp',0);assert.equal(t.talk.lines,t.TALK.prologue);finishTalk();advance(1);finishTalk();assert.equal(t.stage,0);assert(t.run.guided);assert.equal(t.run.awakened,0);
  t.player.soul=3;t.useSkill(1);assert.equal(t.player.soul,3);t.player.x=660;advance(.05);assert.equal(t.run.awakened,0);t.player.x=1460;advance(.05);assert.equal(t.run.awakened,1);
  t.loadStage(stageOf('sewers'));advance(.05);assert.equal(t.run.awakened,2);
  t.loadStage(stageOf('ramparts'));advance(.05);assert.equal(t.run.awakened,3);
});
test('a new skill teaches a real cast, survives a reload, and can be set aside',()=>{
  t.startJourney('lamp',0);finishTalk();advance(1);t.player.x=1460;advance(.05);
  assert.equal(t.run.practiceSlot,1);assert(nodes['practice-name'].textContent.includes('影步斩'));
  assert(nodes['practice-key'].textContent.includes('按 1'));assert(t.player.soul>=1);
  t.showMenu();t.continueRun();advance(.05);assert.equal(t.run.practiceSlot,1);
  t.player.soul=0;press('Digit1');release('Digit1');assert.equal(t.run.practiceSlot,1);
  t.player.soul=1;press('Digit1');release('Digit1');assert(t.player.dash>0);assert.equal(t.run.practiceSlot,0);
  assert.equal(JSON.parse(storage['ember:save']).run.practiceSlot,0);
  t.loadStage(stageOf('sewers'));advance(.05);assert.equal(t.run.practiceSlot,2);
  const soul=t.player.soul;nodes['practice-later'].onclick();assert.equal(t.run.practiceSlot,0);assert.equal(t.player.soul,soul);
});
test('using a consumable reports its count, replacement, and empty inventory',()=>{
  t.bag.knife=2;t.bag.frost=1;t.sel='knife';
  t.action('use');assert.equal(t.bag.knife,1);assert(nodes.notice.textContent.includes('掷出飞刀 · 剩 1 件'));
  t.action('use');assert.equal(t.sel,'frost');assert(nodes.notice.textContent.includes('已换为寒霜铃'));
  t.action('use');assert.equal(t.bag.frost,0);assert(nodes.notice.textContent.includes('最后一件已用完'));
  t.action('use');assert(nodes.notice.textContent.includes('补给'));
});
test('the tutorial cannot kill you and, opened without a saved journey, flows into the first level',()=>{
  delete storage['ember:save'];
  t.startTutorial(true);assert(t.L.tutorial);
  for (const id of ['knife','bomb','frost']) {
    t.sel=id;const before=t.bag[id];assert(before>0);
    t.action('use');t.action('use');assert.equal(t.bag[id],before);
  }
  t.useSkill(1);assert(t.player.dash>0);advance(.25);
  t.useSkill(2);assert(t.player.ringT>0);
  t.useSkill(3);t.useSkill(3);assert.equal(t.thrown.filter(o=>o.k==='soul').length,2);assert.equal(t.player.soul,3);
  t.player.hp=20;t.player.inv=0;t.hurt(10,0);assert.equal(t.player.hp,20,'never below one ghost');assert.equal(t.state,'play');
  t.player.x=t.L.exit+25;t.player.y=428;t.player.vy=0;advance(1);assert.equal(t.stage,0);finishTalk();assert.equal(t.state,'play');
});
test('skills sit on 1 / 2 / 3 and cost one, two or three soul',()=>{
  t.enemies.forEach((e,i)=>{if(i)e.dead=true;});const e=t.enemies[0];e.cd=99;e.hp=e.max=500;t.player.inv=100;t.player.x=e.x-120;t.player.y=428;t.player.face=1;t.player.soul=3;
  press('Digit1');release('Digit1');assert.equal(t.player.soul,2);assert(t.player.dash>0,'a shadow dash');advance(.25);assert(e.hp<500,'the dash cuts through');
  advance(.4);t.player.soul=3;press('Digit2');release('Digit2');assert.equal(t.player.soul,1);assert(t.player.ringT>4,'soul flames circle you');
  advance(.4);t.player.soul=2;press('Digit3');release('Digit3');assert.equal(t.player.soul,2,'not enough for the bolt');
  t.player.soul=3;press('Digit3');release('Digit3');assert.equal(t.player.soul,0);assert(t.thrown.some(o=>o.k==='soul'));
});
test('the bell apprentice hits slow and heavy; the archer shoots arrows that also charge soul',()=>{
  t.reset(false,'bell');assert.equal(t.player.char,'bell');assert.equal(t.player.max,120);const e=t.enemies[0];e.cd=99;e.hp=e.max=500;t.player.inv=100;t.player.x=e.x-50;t.player.face=1;
  t.action('attack');advance(.1);assert.equal(500-e.hp,36);t.player.soul=1;advance(.5);press('Digit1');release('Digit1');assert.equal(t.player.soul,0);assert.equal(t.thrown.filter(o=>o.k==='pwave').length,2,'a quake runs both ways');
  t.reset(false,'bow');assert.equal(t.player.max,80);const a=t.enemies[0];a.cd=99;a.hp=a.max=500;t.player.inv=100;t.player.x=a.x-200;t.player.face=1;t.player.soul=0;
  t.action('attack');advance(.12);assert(t.thrown.some(o=>o.k==='arrow'),'an arrow flies');advance(.5);assert(a.hp<500,'and lands');assert.equal(t.player.soul,1,'arrows charge soul too');
  advance(.4);press('Digit1');release('Digit1');assert.equal(t.thrown.filter(o=>o.k==='arrow').length,5,'a fan of five');
  t.reset(false,'lamp');
});
test('a held bow fires immediately, pierces every third arrow, switches to blades and stops on release',()=>{
  const {p}=aimPractice('bow',[]);
  const arrows=new Set(),when=[];
  function watch(frames){
    for(let i=0;i<frames;i++){
      t.step(1/120);
      for(const a of t.thrown){
        if(a.basicArrow&&!arrows.has(a)){arrows.add(a);when.push(frame);}
      }
      frame++;
    }
  }
  let frame=0;
  press('KeyJ');assert(t.thrown.some(a=>a.basicArrow),'first arrow on keydown');
  watch(150);assert.deepEqual([...arrows].map(a=>a.heavy),[false,false,true,false]);
  assert([...arrows][2].pierce>0);assert(when.slice(1).every((n,i)=>Math.abs(n-when[i]-42)<=1));
  press('KeyW');watch(45);assert.equal(p.slash,'up');assert.equal(arrows.size,4);
  release('KeyW');watch(45);assert(arrows.size>4);const count=arrows.size;
  release('KeyJ');watch(175);assert.equal(arrows.size,count);
  press('KeyJ');release('KeyJ');assert(t.thrown.some(a=>a.basicArrow&&!a.heavy&&!arrows.has(a)),'a new tap starts with one light arrow');
  watch(100);assert.equal(arrows.size,count+1);
  t.reset(true,'lamp');
});
test('keys can be rebound in the settings and work at once',()=>{
  t.rebinding={a:'attack',i:0};t.finishRebind('KeyX');assert.equal(t.BIND.attack[0],'KeyX');assert(JSON.parse(storage['ember:settings']).keys.attack.includes('KeyX'),'saved');
  const e=t.enemies[0];e.cd=99;t.player.inv=100;t.player.x=e.x-45;t.player.face=1;press('KeyX');advance(.12);release('KeyX');assert(e.hp<e.max,'X attacks now');
  t.rebinding={a:'attack',i:0};t.finishRebind('KeyJ');assert.equal(t.BIND.attack[0],'KeyJ');nodes.panel.hidden=true;
});
test('a shield jailer blocks frontal swings until a heavy third swing breaks its guard; its back is open',()=>{
  const s=t.enemies.find(e=>e.type==='shield');t.enemies.forEach(e=>{if(e!==s)e.dead=true;});t.player.x=s.origin-45;t.player.y=428;advance(.02);s.cd=99;s.x=s.origin;s.face=-1;t.player.inv=100;t.player.x=s.x-45;t.player.face=1;
  const hp=s.hp;t.action('attack');advance(.12);assert.equal(s.hp,hp,'blocked');
  assert(t.fx.some(f=>f.kind==='block')&&!t.fx.some(f=>f.target===s),'shield ricochet only');advance(.4);t.action('attack');advance(.45);assert.equal(s.hp,hp,'still blocked');
  t.action('attack');advance(.12);assert(s.brk>0,'guard broken');assert(s.hp<hp);
  advance(.4);s.brk=0;s.face=1;s.turnT=0;const hp2=s.hp;t.player.x=s.x-45;t.action('attack');advance(.12);assert(s.hp<hp2,'hit in the back');
});
test('bats swoop, bone casters blink away and cast, bombers lob flasks that leave pools',()=>{
  const f=t.enemies.find(e=>e.type==='flyer');t.enemies.forEach(e=>{if(e!==f)e.dead=true;});t.player.x=f.origin-150;t.player.y=428;t.player.inv=0;t.cam=f.origin-500;advance(.05);f.cd=0;advance(.05);assert(f.wind>0,'it rears back first');advance(1.4);assert(t.player.hp<100,'then dives into you');
  t.loadStage(stageOf('ossuary'));const c=t.enemies.find(e=>e.type==='caster');t.cam=c.x-500;t.player.x=c.x-100;t.player.y=428;t.player.inv=100;advance(.05);assert(c.blink>0,'it blinks away when you get close');advance(.6);assert(Math.abs(c.x-t.player.x)>150);
  c.blinkCd=99;c.cd=0;t.player.x=c.x-300;advance(.05);assert(c.wind>0,'it raises its staff');advance(1);assert(t.shots.some(s=>s.k==='wisp')||t.hazards.some(h=>h.k==='spear'),'and casts');
  t.loadStage(stageOf('sewers'));const b=t.enemies.find(e=>e.type==='bomber');t.cam=b.x-500;t.player.x=b.x-200;t.player.y=428;t.player.inv=100;b.cd=0;advance(.05);assert(b.wind>0,'it swings its arm back');advance(.7);assert(t.shots.some(s=>s.k==='glob'&&s.g>0),'and lobs');t.player.x-=170;advance(1.6);assert(t.hazards.some(h=>h.k==='pool'),'leaving a pool');
});
test('lifts carry you, crumbling bridges drop away and grow back, vents lift you and spike traps keep time',()=>{
  const lift=t.platforms.find(a=>a.mv);t.player.inv=100;t.player.x=lift.x;advance(.02);t.player.x=lift.x+20;t.player.y=lift.y-t.player.h-1;t.player.vy=0;t.player.inv=100;advance(.1);assert(t.player.ground);const x0=t.player.x,lx=lift.x;advance(.5);assert(Math.abs((t.player.x-x0)-(lift.x-lx))<2,'you ride with the lift');
  t.loadStage(stageOf('ramparts'));const c=t.platforms.find(a=>a.cr);t.player.x=c.x+20;t.player.y=c.y-t.player.h-1;t.player.vy=0;t.player.inv=100;advance(.1);assert.equal(c.cr.st,1,'it cracks under you');advance(.6);assert(c.off,'and falls');advance(3.2);assert(!c.off,'then grows back');
  t.loadStage(stageOf('sewers'));const v=t.traps.find(q=>q.k==='vent');v.t=v.per*.5;t.player.x=v.x-13;t.player.y=428;t.player.vy=0;advance(.4);assert(t.player.y<380,'the steam carries you up');
  t.loadStage(stageOf('prison'));t.enemies.forEach(e=>e.dead=true);const s=t.traps.find(q=>q.k==='tspike'&&!q.teach);t.player.x=s.x+20;t.player.y=428;t.player.inv=0;t.player.hp=t.player.max;s.t=s.per*.2;advance(.1);assert.equal(t.player.hp,100,'spikes down');s.t=s.per*.6;advance(.05);assert(t.player.hp<100,'spikes up');
});
test('five main routes keep their signature obstacles and an accessible exit',()=>{
  const kinds={prison:['tspike','pendulum'],sewers:['spout','vent'],ramparts:['wind','ballista'],ossuary:['jet'],tower:['piston','pendulum','vent']};
  for(const th of Object.keys(kinds)){const s=t.STAGES[stageOf(th)];const gate=s.roadGate,lamp=s.roadLamp,bridge=s.roadBridge;
    assert(gate&&lamp&&bridge&&120<gate.x&&gate.x+32<lamp.x&&lamp.x<bridge.x&&bridge.x+bridge.w<s.exit&&s.exit<s.w,th+' mechanisms lie in order before the door');
    assert(s.plats.some(([x,y,w])=>y<=320&&x<=gate.x&&x+w>gate.x+32),th+' has a top crossing over the gate');
    assert(s.terrain.some(([x,w,y])=>y===lamp.y&&x<=lamp.x&&x+w>=lamp.x+50),th+' supports the bridge lamp and respawn point');
    assert(s.gaps.some(([a,b])=>a===bridge.x&&b===bridge.x+bridge.w),th+' bridge joins the banks of its opening');
    assert(!s.gaps.some(([a,b])=>(bridge.x-5>a&&bridge.x-5<b)||(bridge.x+bridge.w+5>a&&bridge.x+bridge.w+5<b)),th+' both bridge ends meet solid ground');
    assert(s.ens.every(e=>e[0]<s.exit),th+' encounter before exit');const have=new Set(s.traps.map(q=>q.k));kinds[th].forEach(k=>assert(have.has(k),th+' has '+k));}
  assert(t.STAGES[stageOf('prison')].movers.length&&t.STAGES[stageOf('ramparts')].crumbles.length&&t.STAGES[stageOf('ossuary')].dark,'lifts, crumbling bridges and darkness');
  const foes=new Set();t.STAGES.forEach(s=>s.ens.forEach(e=>foes.add(e[2])));['flyer','shield','caster','bomber'].forEach(k=>assert(foes.has(k),k+' appears'));
  ['lock','brood','standard','warden'].forEach(k=>assert(t.SONGS[k]&&t.SONGS[k+'2']&&t.SONGS[k].bpm<t.SONGS[k+'2'].bpm,k+' has a faster second phase theme'));
});
test('a new cycle makes enemies tougher and can start with an unlocked character',()=>{
  t.clears=2;t.startJourney('bow',2);finishTalk();advance(1);assert.equal(t.player.char,'bow');assert.equal(t.cycle,2);assert(!t.L.tutorial);finishTalk();assert.equal(t.enemies[0].max,Math.round(72*(1+.35*2)));assert(t.enemies.some(q=>q.elite),'some jailers are elites now');
  t.cycle=0;t.clears=0;t.reset(false,'lamp');
});
test('the journey is saved at every door and can be continued from the title screen',()=>{
  t.loadStage(stageOf('sewers'));const s=JSON.parse(storage['ember:save']);assert.equal(s.stage,stageOf('sewers'));assert.equal(s.char,'lamp');
  t.showMenu();assert.equal(t.state,'menu');t.continueRun();assert.equal(t.state,'play');assert.equal(t.stage,stageOf('sewers'));
});
test('dialogue waits for the whole line and a reading pause, then returns control and gives the reward',()=>{
  const bombs=t.bag.bomb;
  t.player.x=t.L.npc-13;t.player.y=428;t.action('interact');
  assert.equal(t.state,'talk');
  const line=t.talk.text,comma=line.indexOf('，');
  for(let i=0;i<2000&&t.talk.shown<=comma;i++)t.step(1/120);
  assert.equal(t.talk.shown,comma+1);t.step(.05);assert.equal(t.talk.shown,comma+1,'it pauses after a comma');
  for(let i=0;i<2000&&t.talk.shown<line.length;i++)t.step(1/120);
  assert.equal(t.talk.shown,line.length);advance(.25);
  assert.equal(t.talk.i,0,'the completed subtitle stays on screen to read');
  const pages=new Set(),pageCount=t.talk.lines.length;
  for(let i=0;i<60*90&&t.talk;i++){
    pages.add(t.talk.i);
    assert.equal(t.bag.bomb,bombs,'the gift arrives after the last line');
    t.step(1/60);
  }
  assert.equal(pages.size,pageCount);assert.equal(t.state,'play');assert.equal(t.bag.bomb,bombs+1);
});
test('manual subtitles keep their page, accept reveal and advance, and can skip directly to the gift',()=>{
  const previous=t.settings.subtitleAdvance,knives=t.bag.knife;
  try{
    t.settings.subtitleAdvance='manual';talkToWayfarer();
    press('KeyE');release('KeyE');assert.equal(t.talk.shown,t.talk.text.length);
    advance(20);assert.equal(t.talk.i,0);
    press('KeyE');release('KeyE');assert.equal(t.talk.i,1);assert.equal(t.bag.knife,knives);
    press('Escape');release('Escape');assert.equal(t.state,'play');assert.equal(t.bag.knife,knives+2);
  }finally{t.settings.subtitleAdvance=previous;}
});
test('chapter one challenge does not force the first-run tutorial',()=>{t.startChapter(1);assert.equal(JSON.parse(storage['ember:save']).stage,0);assert.equal(t.stage,0);assert(!t.L.tutorial);assert.equal(t.state,'talk');finishTalk();assert.equal(t.state,'play');});
test('portrait starts playing immediately and rotation preserves the run',()=>{
  const x=t.player.x;t.settings.touch='show';sandbox.innerWidth=375;sandbox.innerHeight=812;listeners.resize();
  press('KeyD');advance(.5);release('KeyD');t.action('attack');assert(t.player.attack>0);assert(t.player.x>x);
  const portraitX=t.player.x;sandbox.innerWidth=812;sandbox.innerHeight=375;listeners.resize();assert.equal(t.player.x,portraitX);
  press('KeyD');advance(.2);release('KeyD');assert(t.player.x>portraitX);
  t.settings.touch='auto';sandbox.innerWidth=1100;sandbox.innerHeight=620;listeners.resize();
});
test('the prologue leads straight into a playable prison with the chosen bearer',()=>{delete storage['ember:tutorial'];t.clears=0;t.startJourney('bow',2);assert.equal(t.player.char,'bow');assert.equal(t.cycle,0);assert.equal(t.talk.lines,t.TALK.prologue);finishTalk();advance(1);assert.equal(t.stage,0);assert(t.run.guided);assert.equal(t.state,'play');assert(!t.L.tutorial);const x=t.player.x;press('KeyD');advance(.25);release('KeyD');assert(t.player.x>x);});
test('existing players keep their prologue and go straight to play too',()=>{storage['ember:tutorial']='1';t.startJourney('lamp',0);assert.equal(t.talk.lines,t.TALK.prologue);finishTalk();advance(1);assert.equal(t.stage,0);assert(!t.L.tutorial);assert.equal(t.state,'play');});
test('cancelling at departure and leaving halfway through the prologue preserve the old journey',()=>{
  t.showMenu();t.reset(true,'bell');const stage=stageOf('ramparts');t.loadStage(stage);
  const old=storage['ember:save'];t.showMenu();t.renderChars();node('go').onclick();
  assert(nodes.panel.innerHTML.includes('确认开始新旅程'));assert.equal(storage['ember:save'],old);
  node('keep-journey').onclick();assert(nodes.panel.innerHTML.includes('谁来引灯'));assert.equal(storage['ember:save'],old);
  node('go').onclick();node('replace-journey').onclick();press('KeyE');press('KeyE');
  assert(t.talk.i>0);listeners.pagehide();node('prologue-exit').onclick();advance(1);
  assert.equal(t.state,'menu');assert.equal(storage['ember:save'],old);
  t.continueRun();assert.equal(t.stage,stage);assert.equal(t.player.char,'bell');
});
test('pausing or abandoning the prologue fade cannot replace the old save',()=>{
  t.showMenu();t.reset(true,'bell');t.loadStage(stageOf('sewers'));const old=storage['ember:save'];t.showMenu();
  for(const event of ['blur','document:visibilitychange']){
    t.startJourney('bow',0);press('Escape');advance(.12);
    if(event==='document:visibilitychange')sandbox.document.hidden=true;
    listeners[event]();advance(1);assert(sandbox.EmberGame.paused);assert.equal(storage['ember:save'],old);
    sandbox.document.hidden=false;node('alt-0').onclick();advance(1);listeners.pagehide();
    assert.equal(t.state,'menu');assert(nodes['scene-fade'].hidden);assert.equal(storage['ember:save'],old);
  }
  t.startJourney('bow',0);press('Escape');advance(.12);listeners.blur();node('main-action').onclick();
  advance(.1);assert.equal(storage['ember:save'],old);advance(.15);
  const saved=JSON.parse(storage['ember:save']);assert.equal(saved.stage,0);assert.equal(saved.char,'bow');assert(saved.run.guided);
});
test('the first journey needs no confirmation and the selected-route slot stays independent',()=>{
  t.showMenu();delete storage['ember:save'];const side=storage['ember:selected-save'];
  t.renderChars();node('go').onclick();assert.equal(t.state,'talk');assert.equal(storage['ember:save'],undefined);
  listeners.pagehide();node('prologue-exit').onclick();assert.equal(storage['ember:save'],undefined);
  t.renderChars();node('go').onclick();finishTalk();advance(1);assert.equal(JSON.parse(storage['ember:save']).stage,0);
  assert.equal(storage['ember:selected-save'],side);
});
test('exploration fills the map and the unattended map stand charges once per floor',()=>{
  advance(.1);assert(t.run.seen&&t.run.seen.s0,'exploration is recorded');const seen0=t.run.seen.s0.reduce((a,b)=>a+b,0);t.player.inv=100;
  t.player.x=1500;t.player.y=428;advance(.8);assert(t.run.seen.s0.reduce((a,b)=>a+b,0)>seen0,'walking reveals more');
  press('KeyM');release('KeyM');assert.equal(t.state,'map');press('Escape');release('Escape');assert.equal(t.state,'play');
  assert(!t.hasMap());t.enemies.forEach(e=>e.dead=true);t.embers=5;t.player.x=t.L.mapStand-13;t.player.y=428;advance(.05);
  assert.equal(nodes['chest-btn'].textContent,'购图');t.action('interact');assert(!t.hasMap());assert.equal(t.embers,5);
  assert(nodes.notice.textContent.includes('还差 15'));assert.equal(t.state,'play');
  t.embers=100;t.action('interact');assert(t.hasMap());assert.equal(t.embers,80);advance(.05);
  assert.equal(nodes['chest-btn'].textContent,'看图');t.action('interact');assert.equal(t.state,'map');assert.equal(t.embers,80);
  press('Escape');release('Escape');t.retryStage();assert(t.hasMap(),'bought map survives a floor retry');
  t.showMenu();t.continueRun();assert(t.hasMap(),'existing map flags survive reload');
});
test('every main floor offers its own full route at the original price',()=>{
  for(const [theme,price] of [['prison',20],['sewers',25],['ramparts',35],['ossuary',40],['tower',50]]){
    t.loadStage(stageOf(theme));t.enemies.forEach(e=>e.dead=true);
    t.embers=100;t.player.x=t.L.mapStand-t.player.w/2;t.player.y=480-t.player.h;advance(.1);
    assert.equal(nodes['chest-btn'].textContent,'购图',theme);t.action('interact');
    assert(t.hasMap(),theme);assert.equal(t.embers,100-price,theme);
  }
});
function talkToWayfarer(){
  const npc=t.L.wayfarer;
  t.player.x=npc.x-t.player.w/2;t.player.y=npc.y-t.player.h;
  t.action('interact');
  assert.equal(t.state,'talk');assert.equal(t.talk.lines[0][0],npc.name);
  return t.talk.lines[0][1];
}
test('walking out of the ash receiver leads to the mason and his clue changes the ferrier conversation',()=>{
  t.startJourney('lamp',0);finishTalk();advance(1);
  assert.equal(t.state,'play');
  assert(t.player.x+180<t.L.wayfarer.x&&t.L.wayfarer.x<t.L.npc);
  const knives=t.bag.knife,wx=t.L.wayfarer.x;
  press('KeyD');
  for(let i=0;i<360&&t.player.x+t.player.w/2<wx-18;i++)advance(1/120);
  release('KeyD');t.action('interact');
  assert.equal(t.talk?.lines[0][0],'补桥石匠');assert.equal(t.player.hp,t.player.max);
  assert.equal(t.bag.knife,knives);finishTalk();
  assert.equal(t.bag.knife,knives+2);assert(t.codex.lore.knocks);
  t.loadStage(stageOf('sewers'));assert(talkToWayfarer().includes('桥头的石匠'));
});
test('roadside gifts arrive only when the first conversation finishes and persist exactly once',()=>{
  for(const [theme,item,count] of [['prison','knife',2],['sewers','frost',1],['tower','bomb',1]]){
    t.loadStage(stageOf(theme));
    const npc=t.L.wayfarer,start=t.bag[item];
    const firstLine=talkToWayfarer();assert(firstLine.length>0);press('KeyE');press('KeyE');
    assert.equal(t.talk.i,1);assert.equal(t.bag[item],start,'the last line is still on screen');
    t.showMenu();t.continueRun();
    assert.equal(t.bag[item],start);assert.equal(talkToWayfarer(),firstLine,'interrupted meeting starts over');
    finishTalk();assert.equal(t.bag[item],start+count);
    function checkRepeatVisit(){
      assert.equal(t.bag[item],start+count);
      assert.equal(talkToWayfarer(),npc.again);finishTalk();assert.equal(t.bag[item],start+count);
    }
    checkRepeatVisit();t.retryStage();checkRepeatVisit();
    t.showMenu();t.continueRun();checkRepeatVisit();
  }
});
test('the flag courier and crypt keeper tell their stories without changing the inventory',()=>{
  const inventory=()=>JSON.stringify([t.bag,t.keepsakes,t.relics,t.player.potions,t.embers]);
  for(const theme of ['ramparts','ossuary']){
    t.loadStage(stageOf(theme));const npc=t.L.wayfarer,before=inventory();
    assert.equal(talkToWayfarer(),npc.lines[0]);finishTalk();assert.equal(inventory(),before);
    assert.equal(talkToWayfarer(),npc.again);finishTalk();assert.equal(inventory(),before);
  }
});
const solveVault=require('./vault-paths.cjs');
function solveHere(i,j,rate=60){
  const key=(code,down)=>down?press(code):release(code);
  return solveVault(i,j,()=>sandbox.EmberGame.chamber,key,n=>{for(let k=0;k<n*rate/60;k++)t.step(1/rate)});
}
test('a cracked wall opens a walk-in side room that preserves the outside route and pays once',()=>{
  const s=t.secrets[0];t.enemies.forEach(e=>e.dead=true);t.player.inv=100;t.player.y=428;t.player.face=1;
  for(let i=0;i<3;i++){t.player.x=s.x-60;t.action('attack');advance(.4);}
  assert(s.open);assert.equal(t.player.shards||0,0,'treasure remains inside');
  const pos=t.player.x,lit=t.run.litWicks;
  press('KeyE');release('KeyE');advance(1);assert.equal(nodes['chest-btn'].textContent,'出暗门');
  assert.equal(t.secretRoom.done,0);solveHere(0,0);
  assert.equal(t.player.shards,1);assert(s.claimed);
  t.action('interact');advance(.92);
  assert(Math.abs(t.player.x-pos)<2);assert.equal(t.run.litWicks,lit);
  t.action('interact');advance(1);const r=t.secretRoom;assert(r.door.claimed);
  Object.assign(r.body,{x:r.prize.x+r.prize.w/2-13,y:r.prize.y-r.body.h,vx:0,vy:0,ground:true,on:r.prize});
  advance(.05);assert.equal(nodes['chest-btn'].textContent,'回主路');
  t.action('interact');advance(.96);assert.equal(t.player.shards,1);
  t.retryStage();assert(t.secrets[0].open&&t.secrets[0].claimed);assert.equal(t.player.shards,1);
  t.continueRun();assert(t.secrets[0].open&&t.secrets[0].claimed);assert.equal(t.player.shards,1);
});
// Each row starts at the foot of the branch, then lists takeoff x, target x
// and target elevation. The ascent itself is one unbroken keyboard run.
function ascend(i,ch,rate=60){
  const steps={
    0:[5970,[5980,6025,452],[6076,6130,371],[6130,6116,280],[6140,6258,197]],
    3:[4442,[4443,4462,421],[4475,4501,355],[4542,4670,245,'spring']],
    6:[6330,[6332,6400,408],[6450,6554,330],[6650,6786,265],[6837,6950,200]],
    8:[6560,[6561,6620,406],[6656,6798,332],[6769,6610,251,'spring']],
    11:[4562,[4566,4600,421],[4628,4690,350],[4720,4802,294],[4802,4924,235]]
  }[i];
  t.showMenu();t.reset(true,ch);t.loadStage(i,true);t.enemies.length=0;
  const p=t.player,held={},key=(k,on)=>{if(!!held[k]!==on){held[k]=on;if(on)press(k);else release(k);}};
  const walk=dx=>{key('KeyA',dx< -3);key('KeyD',dx>3)};
  const tick=()=>t.step(1/rate);
  Object.assign(p,{x:steps[0]-13,y:428,vx:0,vy:0,inv:100});
  const X=()=>p.x+13,Y=()=>p.y+p.h;
  const where=()=>[i,ch,Math.round(X()),Math.round(Y()),p.ground,p.vy|0].join(' ');
  try{
    key('KeyS',true);for(let n=0;n<rate/3;n++)tick();
    for(const [edge,x,y,mech] of steps.slice(1)){
      let took=false,arrived=false;
      for(let n=0;n<2*rate;n++){
        if(!took){
          walk(edge-X());
          if(Math.abs(edge-X())<6&&p.ground){
            key('KeyS',false);key('Space',!mech);walk(x-X());took=true;
          }
        }else{
          if(p.vy>=0){key('Space',false);key('KeyS',y>251)}
          walk(x-X());
          if(p.ground&&Math.abs(Y()-y)<1&&Math.abs(x-X())<13){arrived=true;break}
        }
        tick();
      }
      if(!arrived)throw Error('target '+[edge,x,y]+' reached '+where());
    }
    walk(0);key('KeyS',false);for(let n=0;n<rate/6;n++)tick();
    const d=t.secrets[1];
    if(Math.abs(X()-d.x)>46||Y()!==d.y||!p.ground)throw Error('door '+where());
  }finally{for(const k of Object.keys(held))key(k,false);}
}
const vaultAreas=[0,3,6,8,11],cast62=['lamp','bell','bow','iris','moth','kite'];
function freshVault(i,j,ch='lamp'){
  t.showMenu();t.reset(true,ch);t.loadStage(i,true);
  const s=t.secrets[j];t.openSecret(s,j);t.enterSecretRoom(s);return t.secretRoom;
}
function standInVault(r,a){
  Object.assign(r.body,{x:a.x+a.w/2-13,y:a.y-r.body.h,ground:true,on:a,vy:0,vx:0});advance(.03);
}
test('the five different lamp approaches stay aligned with the lamp, chest and full width of the bridge',()=>{
  const kinds=new Set();
  for(const i of vaultAreas){
    t.loadStage(i,true);const l=t.L,q=l.crossing;const last=q.blocks.at(-1);
    kinds.add(q.kind);assert.equal(last[2],l.roadLamp.y);
    assert(l.roadLamp.x>=q.x+last[0]&&l.roadLamp.x<q.x+last[0]+last[1]);
    assert(t.chests.some(c=>c.x>l.roadLamp.x&&c.x<q.x+last[0]+last[1]&&c.y===last[2]));
    assert(l.gaps.some(g=>g[0]===l.roadBridge.x&&g[1]===l.roadBridge.x+l.roadBridge.w));
  }
  assert.equal(kinds.size,5);
});
test('all six heroes climb every high vault branch by keyboard at both physics rates',()=>{
  for(const ch of cast62)for(const i of vaultAreas)for(const rate of [60,120])ascend(i,ch,rate);
});
test('each of the ten walls can be attacked from either side by every hero at close range',()=>{
  for(const ch of cast62)for(const i of vaultAreas)for(const j of [0,1])for(const dir of [-1,1]){
    t.showMenu();t.reset(true,ch);t.loadStage(i,true);const s=t.secrets[j],p=t.player;t.enemies.length=0;
    Object.assign(p,{x:s.x-13-32*dir,y:s.y-p.h,vx:0,vy:0,inv:100,face:dir});
    press('KeyJ');for(let n=0;n<155&&!s.open;n++)t.step(1/60);release('KeyJ');
    assert(s.open&&!s.claimed,[ch,i,j,dir].join('/'));
  }
});
test('six heroes complete the ten vaults and practice vault with normal inputs and no falls',()=>{
  const names=new Set(),modes=new Set();
  for(const rate of [60,120])for(const ch of cast62)for(const i of [...vaultAreas,-1])for(const j of i===-1?[0]:[0,1]){
    const r=freshVault(i,j,ch),hp=t.player.hp,pos=t.player.x;
    if(i>=0){names.add(r.plan.name);modes.add(r.plan.mode);}
    assert(!r.door.claimed);assert.equal(r.done,0);
    assert(solveHere(i,j,rate)>60);assert.equal(t.player.hp,hp);assert.equal(t.player.x,pos);
    assert.equal(r.fall,0);assert(r.door.claimed);assert.equal(r.done,r.order.length);
    assert.equal(t.secretPlace(),'return');assert.equal(nodes['vault-record'].hidden,false);
    assert(nodes['vault-record'].innerHTML.includes(r.plan.record));
  }
  assert.equal(names.size,10);assert.equal(modes.size,10);
});
test('an unsolved shrine hides the bridge and reaching the sealed prize pays nothing',()=>{
  const r=freshVault(8,0);
  assert(r.tiles.filter(a=>a.k==='veil').every(a=>a.off));
  standInVault(r,r.prize);assert.equal(t.secretPlace(),'locked');
  t.action('interact');assert(!r.door.claimed);assert(!t.player.shards);
  for(const n of r.nodes){standInVault(r,n.a);advance(.28);}
  advance(1.3);assert(r.tiles.filter(a=>a.k==='veil').every(a=>!a.off));assert.equal(r.done,3);
});
test('wrong notes, missed landings and pauses preserve the correct prefix and freeze the outside',()=>{
  const r=freshVault(8,1),hp=t.player.hp,x=t.player.x,enemy=t.enemies[0],ex=enemy.x;
  const note=j=>{standInVault(r,r.nodes[j].a);t.action('interact');};
  note(0);note(1);assert.equal(r.done,1);assert(r.banner.includes('3 号'));
  r.body.y=599;r.body.ground=false;r.body.on=null;advance(.2);
  assert.equal(r.fall,1);assert.equal(r.done,1);assert.equal(r.body.on,r.safe);
  const when=r.clock;
  press('Escape');release('Escape');assert(t.paused);advance(.9);assert.equal(r.clock,when);
  press('Escape');release('Escape');assert(!t.paused);
  t.openMap('vault');advance(.9);assert.equal(r.clock,when);
  assert(nodes.panel.innerHTML.includes('回声礼堂'));assert(nodes.panel.innerHTML.includes('机关 1 / 4'));t.closeMap();
  assert.equal(t.player.hp,hp);assert.equal(t.player.x,x);assert.equal(enemy.x,ex);
  note(2);note(1);note(2);assert.equal(r.done,4);
});
test('a saved partial valve remains turned after cold load and re-entry, with no early prize',()=>{
  const r=freshVault(3,0);standInVault(r,r.nodes[0].a);t.action('interact');assert.equal(r.done,1);
  const record=t.decodeProfile(JSON.stringify(t.exportProfile()));
  assert.equal(record.journey.run.found[r.id],1);assert.equal(record.journey.run.found['s3:0'],'open');
  t.showMenu();t.continueRun();assert(!t.secretRoom);assert(t.secrets[0].open&&!t.secrets[0].claimed);
  t.enterSecretRoom(t.secrets[0]);const room=t.secretRoom;assert.equal(room.done,1);
  assert.equal(t.secretPlace(),'outside');assert(room.water<400);
  standInVault(room,room.nodes[1].a);t.action('interact');advance(1.5);assert(room.water>490);assert(!room.prize.off);
});
test('persistent inscriptions import only collected relics and survive a new journey',()=>{
  const {t:g}=require('./harness.cjs')();
  const q=g.exportProfile();assert.equal(g.relicPages().length,10);
  g.reset(true,'lamp');g.loadStage(0);const loaded=JSON.parse(JSON.stringify(g.exportProfile()));
  loaded.journey.run.found={'s0:0':true,'s0:1':'open'};
  assert(g.installProfile(g.decodeProfile(JSON.stringify(loaded))));
  assert.equal(g.codex.lore.wall_0_0,1);assert(!g.codex.lore.wall_0_1);
  g.reset(true,'lamp');g.loadStage(0);assert(!g.run.found?.['s0:0']);
  assert.equal(g.exportProfile().codex.lore.wall_0_0,1);
  assert(g.installProfile(q));assert(g.codex.lore.wall_0_0);
});
test('the pair bonus is paid once in either order and survives restart, retry and save export',()=>{
  for(const [a,b] of [[0,1],[1,0]]){
    freshVault(0,a);const count=t.player.potions,funds=t.embers;
    solveHere(0,a);assert.equal(t.player.potions,count);t.action('interact');advance(1);
    const door=t.secrets[b];t.openSecret(door,b);t.enterSecretRoom(door);solveHere(0,b);
    const expected=funds+Math.round(40*t.L.hpK)+60;
    const verify=()=>{assert.equal(t.player.potions,count+1);assert.equal(t.embers,expected);assert.equal(t.player.shards,1);assert(t.run.found.paired0);};
    verify();assert(nodes['vault-record'].innerHTML.includes('双室集齐'));t.showMenu();t.continueRun();verify();t.retryStage();verify();
    assert(t.decodeProfile(JSON.stringify(t.exportProfile())).journey.run.found.paired0);
    assert(t.codex.lore.wall_0_0&&t.codex.lore.wall_0_1);
    for(const d of t.secrets){
      assert(d.open&&d.claimed);t.enterSecretRoom(d);const r=t.secretRoom;standInVault(r,r.prize);
      assert.equal(t.secretPlace(),'return');t.action('interact');advance(.95);verify();
    }
  }
});
test('old open and spent flags retain their meanings after an entrance changes altitude',()=>{
  t.run.found={'s6:0':'open','s6:1':true};t.loadStage(6,true);
  assert(t.secrets[0].open&&!t.secrets[0].claimed);const d=t.secrets[1];assert(d.claimed&&d.y===200);
  t.enterSecretRoom(d);const r=t.secretRoom;assert.equal(r.done,3);
  standInVault(r,r.prize);assert.equal(t.secretPlace(),'return');assert(!t.player.shards);
  t.openMap('vault');assert(nodes.panel.innerHTML.includes('残缺的旗谱'));assert(nodes.panel.innerHTML.includes('1 / 10'));t.closeMap();
});


test('three lantern shards raise the life cap by one ghost',()=>{
  const max=t.player.max;t.gainShard(100,300);t.gainShard(100,300);assert.equal(t.player.max,max);t.gainShard(100,300);assert.equal(t.player.max,max+20);assert.equal(t.player.hp,t.player.max);
});
test('elites drop blueprints that add new relics to the shops and chests for good',()=>{
  t.codex.blue={};const e=t.enemies.find(q=>q.type==='guard');e.elite=true;t.killEnemy(e);const ids=Object.keys(t.codex.blue);assert.equal(ids.length,1,'the first elite always drops one');assert(t.relicPool().includes(ids[0]));assert(JSON.parse(storage['ember:codex']).blue[ids[0]],'saved on the device');
  t.codex.blue={};
});
test('blueprint relics: the guard bell blocks a hit, the hunting blade feeds soul, the echo stone refunds every third skill',()=>{
  t.relics.veil=true;t.player.inv=0;t.hurt(10,0);assert.equal(t.player.hp,100,'the bell rings instead');t.player.inv=0;t.hurt(10,0);assert.equal(t.player.hp,80,'only once per floor');
  t.reset();t.relics.hunt=true;t.player.soul=0;t.killEnemy(t.enemies[0]);assert.equal(t.player.soul,1);
  t.reset();t.relics.echo=true;t.enemies.forEach(e=>e.dead=true);t.player.inv=100;for(let i=0;i<3;i++){t.player.soul=3;press('Digit2');release('Digit2');advance(.4);}assert.equal(t.player.soul,3,'the third cast was free');
});
test('tapping jump makes a short hop and holding it makes a full jump',()=>{
  const peak=()=>{let top=t.player.y;for(let i=0;i<90;i++){t.step(1/60);top=Math.min(top,t.player.y);}return 428-top;};
  t.player.inv=100;press('Space');advance(.06);release('Space');const hop=peak();
  t.reset();t.player.inv=100;press('Space');let top=428;for(let i=0;i<60;i++){t.step(1/60);top=Math.min(top,t.player.y);}release('Space');
  assert(428-top>hop+25,'holding goes higher ('+Math.round(428-top)+' vs '+Math.round(hop)+')');
});
test('script lines mark words to glow, wave, shake or stand out without changing what is said',()=>{
  const P=t.parseLine('站住。{b:旗还在}，{w:水}');assert.equal(P.text,'站住。旗还在，水');assert.equal(P.fx.join(''),'bbbw');
  t.player.x=t.L.npc-13;t.player.y=428;advance(.02);t.action('interact');assert.equal(t.talk.text,t.talk.lines[0][1].replace(/\{[gwsb]:|\}/g,''));finishTalk();
});
test('every boss leaves a lantern shard behind',()=>{
  t.loadStage(t.STAGES.findIndex(s=>s.bossKind==='lock'));const before=t.player.shards||0;t.killEnemy(t.enemies[0]);finishCine();finishTalk();assert.equal(t.player.shards,before+1);
});test('rolling through an attack at the last instant slows time and charges soul',()=>{
  const e=t.enemies[0];e.cd=99;t.player.x=e.x-60;t.player.y=428;t.player.soul=0;t.action('roll');assert.equal(t.strike({struck:false,x:e.x,w:30},0,0,9999,9999,14),false);assert.equal(t.player.soul,1,'a perfect dodge feeds soul');assert.equal(t.player.hp,100);
  t.strike({struck:false,x:e.x,w:30},0,0,9999,9999,14);assert.equal(t.player.soul,1,'once per roll');
});
test('a fatal moth dive names the attack in the result panel',()=>{
  const f=t.enemies.find(e=>e.type==='flyer');
  t.enemies.forEach(e=>{if(e!==f)e.dead=true;});
  // Reproduce the dive over the flat starting floor, away from pits on the route.
  Object.assign(f,{x:350,origin:350,hx:350,floor:480,y:310});
  Object.assign(t.player,{x:200,y:480-t.player.h,hp:20,inv:0});t.cam=0;
  advance(.05);f.cd=0;advance(1.5);
  assert.equal(t.state,'dead');assert(nodes.panel.innerHTML.includes('被囚灯蛾俯冲击中'));
});
test('the ramparts shortcut carries a relit ember and a continued run remembers it',()=>{
  t.loadStage(stageOf('ramparts'));const wall=t.L.shortcut;
  t.player.x=wall.open+20;advance(.1);assert(!t.run.shortcut);
  t.run.guideX=wall.dest;advance(.1);assert(!t.run.shortcut);
  t.run.litWicks=t.L.wicks.filter(w=>w.x<=wall.dest).length;t.run.guideX=wall.dest;advance(.1);assert(t.run.shortcut);
  t.retryStage();const kept=t.run.litWicks;assert.equal(kept,wall.wicks);t.player.x=wall.door-13;advance(.05);assert.equal(t.run.litWicks,kept);
  const attached=()=>assert(Math.abs(t.run.guideX-t.player.x-t.player.w/2)<=35);
  assert(t.player.x>=wall.dest-10);attached();
  const wick=t.L.wicks.find((w,i)=>i>=kept&&w.sentry);
  t.run.litWicks=t.L.wicks.indexOf(wick);t.player.x=wick.x-13;t.player.y=wick.y-t.player.h;advance(.05);
  const ward=t.enemies.find(e=>e.ward&&!e.dead);ward.phaseName='open';
  t.hitEnemy(ward,10,1,false,ward.x,ward.y,0);
  const saved=JSON.parse(storage['ember:save']);assert.equal(saved.run.wardParty[ward.slot],ward.max-20);
  t.showMenu();t.continueRun();attached();assert.deepEqual(Array.from(t.run.wardParty),saved.run.wardParty);
  saved.v=6;saved.run.litWicks=wick.oldIndex;saved.checkX=t.L.compactChecks[wick.oldIndex-1];saved.run.wardParty=[0,28,56,56];storage['ember:save']=JSON.stringify(saved);
  t.showMenu();t.continueRun();assert.deepEqual(Array.from(t.run.wardParty),[0],'an already defeated old guard pays for the lamp');
  saved.run.wardParty=[36,56,56];storage['ember:save']=JSON.stringify(saved);
  t.showMenu();t.continueRun();assert.deepEqual(Array.from(t.run.wardParty),[36],'carry partial damage when no guard was defeated');
  saved.v=5;delete saved.run.wardParty;saved.run.wardLeft=1;storage['ember:save']=JSON.stringify(saved);
  t.showMenu();t.continueRun();assert.equal(t.run.wardParty.filter(x=>x>0).length,1);assert.equal(t.run.wardParty.at(-1),ward.max);
  saved.v=4;delete saved.run.wardLeft;delete saved.run.guideX;storage['ember:save']=JSON.stringify(saved);
  t.showMenu();t.continueRun();assert.equal(t.run.litWicks,t.L.wicks.indexOf(wick));attached();
  assert(t.run.guideX<t.L.exit);
  t.player.x=t.L.exit-40;press('KeyD');advance(1.4);release('KeyD');
  assert.equal(t.stage,saved.stage,'the remaining fires still secure the east door');
});
test('the prison starts on an open path and the first guard waits for a hit',()=>{
  const first=t.enemies[0],start=t.run.guideX;
  assert(!t.L.lesson.door);assert(t.L.lesson.practiceX>first.origin);
  assert(t.traps.every(q=>q.x==null||q.x>=t.L.lesson.practiceX));
  press('KeyD');advance(1.3);release('KeyD');
  assert(t.player.x>400);assert(t.run.guideX>start);assert.equal(t.player.hp,t.player.max);
  t.player.x=first.x-28;t.player.y=428;advance(1.7);
  assert(first.waitingForHit);assert.equal(first.wind,0);assert.equal(t.player.hp,t.player.max);
  t.player.face=1;t.action('attack');advance(.13);assert(!first.waitingForHit);
});
test('prison coaching gives one contextual prompt and survives a first-floor restart',()=>{
  delete storage['ember:road-lessons'];
  t.startJourney('bow',0);finishTalk();advance(1);
  assert(nodes.notice.textContent.includes('东门'));
  t.player.x=260;advance(.05);
  assert(nodes.notice.textContent.includes('跳上矮台'));assert.equal(t.run.lessonMask,2);
  t.player.x=500;advance(.05);
  assert(nodes.notice.textContent.includes('轻点射一箭，按住连射'));assert.equal(t.run.lessonMask,6);
  t.reset(false);assert(t.run.guided);assert.equal(t.run.lessonMask,6);
  t.player.x=1140;advance(.05);
  assert(nodes.notice.textContent.includes('翻滚'));assert.equal(t.run.lessonMask,14);
});
test('fresh journeys have safe training spikes and a gradual first patrol',()=>{
  const practice=t.traps.find(q=>q.teach);
  t.player.x=practice.x;t.player.hp=20;advance(2);assert.equal(t.player.hp,20);
  assert.equal(t.enemies[0].max,28,'the sparring guard falls to two light knife hits');
  assert.equal(t.enemies.find(e=>e.origin===1280).max,54,'the second ground guard ramps up');
  assert.equal(t.enemies[0].trainingPace,1.9);
  assert.equal(t.enemies.find(e=>e.origin>=1000&&e.origin<1800).trainingPace,1.4);
  assert.equal(t.enemies.find(e=>e.origin>=1800).trainingPace,1);
  t.loadStage(stageOf('sewers'));assert(t.enemies.every(e=>e.trainingPace===1));
});
test('free selection can enter every map with a new profile and keeps the journey save',()=>{
  t.unlocked=1;t.loadStage(0);
  const journey=storage['ember:save'],beforeClears=t.clears;
  t.showMenu();t.renderChapters();
  assert.equal((nodes.panel.innerHTML.match(/data-level=/g)||[]).length,5);
  assert(!nodes.panel.innerHTML.includes('disabled'));
  for(const theme of ['prison','sewers','ramparts','ossuary','tower']){
    const stage=stageOf(theme);
    t.selectLevel(t.STAGES[stage]);assert.equal(t.stage,stage);
    assert.equal(JSON.parse(storage['ember:selected-save']).stage,stage);
    assert.equal(storage['ember:save'],journey);
  }
  t.showMenu();t.continueRun(true);assert.equal(t.L.theme,'tower');
  t.showWinPanel();assert.equal(t.clears,beforeClears);
  t.showMenu();t.continueRun();assert.equal(t.stage,0);
});
test('optional full practice is available from the title screen and protects the active journey',()=>{
  t.loadStage(stageOf('sewers'));const journey=storage['ember:save'];
  t.startTutorial(true);assert.equal(t.L,t.TUTORIAL);
  assert(t.traps.length>0 && t.L.signs.length>4);
  t.finishTutorial();advance(1);assert.equal(t.state,'menu');assert.equal(storage['ember:save'],journey);
});
test('opening or leaving the title cannot manufacture a journey',()=>{
  delete storage['ember:save'];
  t.showMenu();listeners.pagehide();
  assert.equal(storage['ember:save'],undefined);
  assert(!nodes.panel.innerHTML.includes('data-menu="continue"'));
  storage['ember:save']='{"stage":0}';
  t.showMenu();assert(!nodes.panel.innerHTML.includes('data-menu="continue"'));
  t.startJourney('bell',0);finishTalk();advance(1);
  t.run.guideX=250;listeners.pagehide();
  const own=JSON.parse(storage['ember:save']);
  assert.equal(own.char,'bell');assert.equal(own.run.guideX,250);
  const newer=JSON.stringify({...own,char:'bow'});
  storage['ember:save']=newer;listeners.pagehide();
  assert.equal(storage['ember:save'],newer,'a stale background tab preserves the newer save');
  t.showMenu();assert(nodes.panel.innerHTML.includes('data-menu="continue"'));
});
test('journey and free selection resume their own interrupted gate stories at the first line',()=>{
  const bossStage=firstRest()-1,wallStage=stageOf('ramparts');
  t.startJourney('bell',0);finishTalk();advance(1);t.loadStage(bossStage);
  t.killEnemy(t.enemies.find(e=>e.type==='boss'));finishCine();finishTalk();
  t.bag.frost=4;t.embers=117;t.player.x=t.L.seal+25;advance(.05);
  assertGateStory(bossStage,5);const firstBossLine=t.talk.text;
  press('KeyE');press('KeyE');assert.equal(t.talk.i,1);
  listeners.pagehide();const journey=storage['ember:save'];assert.equal(JSON.parse(journey).coda,'lock');

  t.showMenu();t.selectLevel(t.STAGES[wallStage]);finishTalk();
  t.run.litWicks=t.L.wicks.length;t.run.doorLift=1;t.player.x=t.L.exit+25;advance(.05);
  assertGateStory(wallStage,4);const firstBridgeLine=t.talk.text;assert.notEqual(firstBridgeLine,firstBossLine);
  press('KeyE');press('KeyE');assert.equal(t.talk.i,1);
  listeners.pagehide();const selected=storage['ember:selected-save'];assert.equal(JSON.parse(selected).coda,'ramparts');
  assert.equal(storage['ember:save'],journey,'free selection preserves the interrupted journey');

  t.showMenu();t.continueRun();assertGateStory(bossStage,5);
  assert.equal(t.talk.i,0);assert.equal(t.talk.text,firstBossLine);assert.equal(t.bag.frost,4);assert.equal(t.embers,117);
  advance(45);assert.equal(t.stage,bossStage+1);assert(t.L.rest);assert.equal(t.state,'play');
  assert(!JSON.parse(storage['ember:save']).coda);assert.equal(storage['ember:selected-save'],selected);
  t.showMenu();t.continueRun();assert.equal(t.stage,bossStage+1);assert(!t.talk);

  t.showMenu();t.continueRun(true);assertGateStory(wallStage,4);
  assert.equal(t.talk.i,0);assert.equal(t.talk.text,firstBridgeLine);
  press('Escape');release('Escape');advance(1);assert.equal(t.stage,wallStage+1);assert(t.L.rest);
  assert(!JSON.parse(storage['ember:selected-save']).coda);
  t.showMenu();t.continueRun(true);assert.equal(t.stage,wallStage+1);assert(!t.talk);
  t.showMenu();
});
test('interrupting the last gate replays the bells and ending with the actual loot and a single clear',()=>{
  t.startJourney('lamp',0);finishTalk();advance(1);t.loadStage(FINAL);
  t.killEnemy(t.enemies.find(e=>e.type==='boss'));finishCine();finishTalk();
  const clears=t.clears;t.embers=147;t.bag.knife=7;t.player.x=t.L.seal+25;advance(.05);
  assert.equal(t.state,'cine');assert.equal(JSON.parse(storage['ember:save']).coda,'warden');
  finishCine();assert.equal(t.talk.lines,t.TALK.ending);const score=t.score;
  press('KeyE');press('KeyE');assert.equal(t.talk.i,1);assert.equal(t.clears,clears);
  listeners.pagehide();t.showMenu();t.continueRun();assert.equal(t.state,'cine');assert.equal(t.stage,FINAL);
  finishCine();assert.equal(t.talk.lines,t.TALK.ending);assert.equal(t.talk.i,0);
  assert.equal(t.embers,147);assert.equal(t.bag.knife,7);assert.equal(t.score,score);
  press('Escape');release('Escape');assert(t.credits);assert.equal(t.clears,clears);
  press('KeyE');release('KeyE');assert(!t.credits);assert.equal(t.clears,clears+1);assert(!storage['ember:save']);
  t.showMenu();t.continueRun();assert.equal(t.state,'menu');assert.equal(t.clears,clears+1);
});
function visitLampHook(restNo){
  t.loadStage(t.STAGES.findIndex(s=>s.rest&&s.restNo===restNo));
  t.player.x=t.L.shop+155-t.player.w/2;t.player.y=480-t.player.h;advance(.03);
}
test('the named shade survives a retry, gets a cord from the runner, and stays on its owner’s hook',()=>{
  t.startJourney('lamp',0);finishTalk();advance(1);t.loadStage(stageOf('sewers'));
  t.player.x=t.L.lore.x-t.player.w/2;t.player.y=480-t.player.h;
  const purse=t.embers,reward=Math.round(25*t.L.hpK);
  t.action('interact');finishTalk();assert(t.keepsakes.shade);assert.equal(t.embers,purse+reward);
  t.retryStage();assert(t.keepsakes.shade&&t.flags.lore);assert.equal(t.embers,purse+reward);
  t.showMenu();t.continueRun();assert(t.keepsakes.shade&&t.flags.lore);
  t.loadStage(stageOf('ramparts'));
  assert(talkToWayfarer().includes('阿苓'));assert(!t.run.found?.shadeCord);
  t.showMenu();t.continueRun();
  assert(talkToWayfarer().includes('阿苓'));press('Escape');release('Escape');
  assert(t.run.found.shadeCord);assert(talkToWayfarer().includes('双扣'));finishTalk();
  visitLampHook(2);assert.equal(nodes['chest-btn'].textContent,'挂灯罩');t.action('interact');
  assert(t.keepsakes.shade);assert(t.talk.lines[1][1].includes('汤'));
  t.showMenu();t.continueRun();assert(t.keepsakes.shade&&!t.run.found.shadeHome);
  visitLampHook(2);t.action('interact');press('Escape');release('Escape');
  assert(!t.keepsakes.shade);assert(t.codex.items.shade&&t.codex.lore.shadeHome&&t.run.found.shadeHome);
  t.retryStage();assert(t.run.found.shadeHome&&!t.keepsakes.shade);
  t.showMenu();t.continueRun();visitLampHook(3);assert.equal(nodes['chest-btn'].textContent,'看灯钩');
  const before=t.embers;t.action('interact');assert.equal(t.talk.lines.length,1);finishTalk();assert.equal(t.embers,before);
  t.loadStage(FINAL);t.enemies.find(e=>e.type==='boss').dead=true;t.player.x=t.L.seal+25;advance(.1);finishCine();
  for(let i=0;i<8&&t.talk.i<2;i++)press('KeyE');
  assert(t.talk.text.includes('你挂回去的灯罩亮了'));t.showMenu();
});
test('an old carried shade can be returned directly and the codex alone grants nothing in free selection',()=>{
  t.startJourney('bell',0);finishTalk();advance(1);
  t.keepsakes.shade=true;visitLampHook(3);t.showMenu();t.continueRun();visitLampHook(3);
  assert(!t.run.found?.shadeCord);t.action('interact');assert(t.talk.lines[1][1].includes('勺绳'));finishTalk();
  const journey=storage['ember:save'];assert(t.run.found.shadeHome&&!t.keepsakes.shade);
  t.showMenu();t.selectLevel(t.STAGES[stageOf('ramparts')]);finishTalk();visitLampHook(2);
  assert(t.codex.items.shade&&!t.keepsakes.shade);assert.equal(nodes['chest-btn'].textContent,'看灯钩');
  t.action('interact');finishTalk();assert(!t.run.found?.shadeHome);assert.equal(storage['ember:save'],journey);
  t.showMenu();t.continueRun();assert(t.run.found.shadeHome&&!t.keepsakes.shade);
});
test('the restored lamp leads to a fitted cart bell and a different dawn without a second gift',()=>{
  t.startJourney('bell',0);finishTalk();advance(1);
  t.loadStage(stageOf('tower'));talkToWayfarer();finishTalk();const count=t.bag.bomb;
  t.keepsakes.shade=true;visitLampHook(3);t.action('interact');finishTalk();
  t.loadStage(stageOf('tower'));talkToWayfarer();assert(t.talk.lines.at(-1)[1].includes('拧牢'));
  t.showMenu();t.continueRun();assert(!t.run.found.supperCart);
  talkToWayfarer();press('Escape');release('Escape');assert(t.run.found.supperCart);assert.equal(t.bag.bomb,count);
  t.retryStage();assert(t.run.found.supperCart);assert(talkToWayfarer().includes('天没亮时'));finishTalk();
  t.showMenu();t.continueRun();assert(t.run.found.supperCart);assert.equal(t.bag.bomb,count);
  t.loadStage(FINAL);t.enemies.find(e=>e.type==='boss').dead=true;t.player.x=t.L.seal+25;advance(.1);finishCine();
  for(let i=0;i<18&&t.talk.i<5;i++)press('KeyE');
  assert.equal(t.talk.lines.length,7);assert(t.talk.text.includes('车把上的铜铃'));
  t.showMenu();t.selectLevel(t.STAGES[stageOf('tower')]);finishTalk();assert(!t.run.found?.supperCart);
  t.loadStage(FINAL);t.enemies.find(e=>e.type==='boss').dead=true;t.player.x=t.L.seal+25;advance(.1);finishCine();
  for(let i=0;i<18&&t.talk.i<5;i++)press('KeyE');
  assert(t.talk.text.includes('隔壁也推开了窗'));assert(!t.talk.text.includes('车把上的铜铃'));t.showMenu();
});
test('chapter approach art can paint every page without an image and restores the HUD on departure',()=>{
  t.startJourney('bow',0);finishTalk();advance(1);
  for(const [restNo,scenes] of [[0,['cistern','cistern','cistern','cistern']],[1,['wall','wall','wall','crypt']],[3,['spire','spire','spire','spire']]]){
    t.loadStage(t.STAGES.findIndex(room=>room.rest&&room.restNo===restNo));
    t.player.x=t.L.exit+22;t.player.y=428;advance(1);
    assert.equal(t.state,'talk');assert(nodes.hud.hidden);assert.equal(t.talk.lines.length,scenes.length);
    for(const scene of scenes){
      assert.equal(t.sceneArt,scene);const before=nodes.world.paints;
      t.SCENES[scene](1.5);assert(nodes.world.paints>before,scene+' must render the original chapter action');
      if(t.talk.shown<t.talk.text.length)press('KeyE');press('KeyE');
    }
    assert.equal(t.state,'play');assert(!nodes.hud.hidden);
  }
});
test('older settings start with automatic subtitles and an explicit manual preference survives reload',()=>{
  for(const [saved,expected] of [
    [{autoTalk:false},'auto'],[{autoTalk:true},'auto'],[{subtitleAdvance:'manual',autoTalk:true},'manual']
  ]){
    const profile={'ember:settings':JSON.stringify({...saved,music:.35})};
    const boot={...sandbox,addEventListener:noop,localStorage:{
      getItem:key=>profile[key],setItem:(key,value)=>{profile[key]=value;},removeItem:key=>{delete profile[key];}
    }};
    boot.window=boot;vm.runInNewContext(code,boot);
    const game=boot.test;
    assert.equal(game.settings.music,.35);
    game.startJourney('lamp',0);
    for(let i=0;i<60*18&&game.talk.i===0;i++)game.step(1/60);
    assert.equal(game.talk.i,expected==='auto'?1:0,'first story page in '+JSON.stringify(saved));
  }
});
test('a chest stays available until a choice, then saves its reward once in the active journey',()=>{
  const open=()=>{const c=t.chests[0];t.player.x=c.x;t.player.y=c.y-t.player.h;t.action('interact');advance(1);};
  for(const selected of [false,true]){
    t.reset(true,'lamp');
    if(selected){t.selectLevel(t.STAGES[0]);finishTalk();}
    else {t.startJourney('lamp',0);finishTalk();advance(1);}
    open();assert.equal(t.state,'upgrade');listeners.pagehide();t.showMenu();t.continueRun(selected);
    assert(!t.chests[0].open);open();const skill=t.offers[0].id,level=t.player.skills[skill];
    assert(Number.isInteger(level));press('Digit1');release('Digit1');assert.equal(t.player.skills[skill],level+1);
    t.showMenu();t.continueRun(selected);assert(t.chests[0].open);assert(!t.chests[1].open);
    assert.equal(t.player.skills[skill],level+1);open();assert.equal(t.state,'play');
    t.retryStage();assert(t.chests[0].open);assert.equal(t.player.skills[skill],level+1);
  }
});
test('a lit checkpoint and spent chest supplies survive continue without changing the retry stock',()=>{
  t.startJourney('bow',0);finishTalk();advance(1);const wick=t.L.wicks[0];
  Object.assign(t.player,{x:wick.x-10,y:wick.y-t.player.h,hp:20,potions:0,soul:0});advance(.05);
  assert.equal(t.player.checkX,wick.x);assert.equal(t.player.soul,3);t.showMenu();t.continueRun();
  assert.equal(t.player.hp,t.player.max);assert.equal(t.player.potions,1);assert.equal(t.player.soul,3);
  const chest=t.chests[0];t.player.x=chest.x;t.player.y=chest.y-t.player.h;t.action('interact');advance(1);
  const offer=t.offers[1],prior=t.bag[offer.id];press('Digit2');release('Digit2');assert.equal(t.bag[offer.id],prior+offer.n);
  t.action('use');assert.equal(t.bag[offer.id],prior+offer.n-1);t.player.soul=1;t.player.hp=40;
  press('KeyM');release('KeyM');assert.equal(t.state,'map');listeners.pagehide();t.showMenu();t.continueRun();
  assert.equal(t.player.hp,40);assert.equal(t.player.soul,1);assert.equal(t.bag[offer.id],prior+offer.n-1);
  assert.equal(t.player.checkX,wick.x);assert(t.chests[0].open);t.retryStage();assert.equal(t.bag[offer.id],prior+offer.n);
});
test('each road links its optional chest landings to the first lamp, gate and bridge',()=>{
  const stand=c=>Object.assign(t.player,{x:c.x-t.player.w/2,y:c.y-t.player.h,vy:0,vx:0,ground:true});
  const pick=c=>{stand(c);t.action('interact');assert.equal(t.state,'chest');advance(1);assert.equal(t.offers[0].id,c.upgrade);press('Digit2');release('Digit2');};
  for(const room of t.STAGES.filter(l=>l.wicks)){
    t.reset(true,'bell');const stage=t.STAGES.indexOf(room);t.loadStage(stage);t.run['les'+stage]=true;
    const [relay,winch,bridge]=t.chests;
    assert.deepEqual(Array.from(t.chests,c=>c.kind),['relay','winch','bridge']);
    for(const c of t.chests)assert(t.platforms.some(a=>a.y===c.y&&a.x<=c.x-18&&a.x+a.w>=c.x+18),room.theme+' chest feet on a landing');
    assert(relay.x<room.wicks[0].x&&winch.x<room.roadGate.x&&bridge.x>room.roadLamp.x);
    stand(relay);t.player.y=room.terrain[0][2]-t.player.h;t.action('interact');assert(!relay.open,'the box cannot be opened through the shelf');if(t.state==='talk')finishTalk();
    pick(relay);assert.equal(t.run.litWicks,1);assert.equal(t.player.checkX,room.wicks[0].x);
    const before=t.run.litWicks;pick(winch);assert(t.run.found['latch'+stage]);assert(!t.platforms.some(a=>a.roadGate));assert.equal(t.run.litWicks,before);
    pick(bridge);assert.equal(t.run.litWicks,before,'bridge supplies cannot skip the bridge lamp');
    t.showMenu();t.continueRun();assert(t.chests.every(c=>c.open));assert.equal(t.run.litWicks,before);assert(!t.platforms.some(a=>a.roadGate));
  }
});
test('old final chest claims stay on their replacement and leave newly added winches available',()=>{
  for(const theme of ['ramparts','ossuary']){
    t.reset(true,'lamp');const i=stageOf(theme);
    t.run.found={['chest:'+i+':1']:true};t.loadStage(i);
    assert.deepEqual(Array.from(t.chests,c=>c.open),[false,false,true]);
  }
});
test('chest offers exclude bolt-only upgrades before bolt is available or on non-bolt heroes',()=>{
  t.startJourney('lamp',0);finishTalk();advance(1);
  assert(t.run.guided&&t.run.awakened<3);
  for(let x=100;x<900;x+=17){
    const ids=t.makeOffers({...t.chests[0],x}).map(o=>o.id);
    assert(!ids.includes('flame')&&!ids.includes('wick'),'stage 1 locked bolt offers excluded');
  }
  for(const hero of ['bell','bow']){
    t.reset(true,hero);
    for(let x=100;x<900;x+=17){
      const ids=t.makeOffers({...t.chests[0],x}).map(o=>o.id);
      assert(!ids.includes('flame')&&!ids.includes('wick'),hero+' never rolls bolt-only rewards');
    }
  }
});
test('interact prompts stay contextual after chests open and mason talks within gaze range',()=>{
  t.chests.forEach(c=>c.open=true);
  t.player.x=150;t.player.y=428;advance(.05);
  t.action('interact');
  assert(!nodes.notice.textContent.includes('铜色宝箱'),'no stale chest hint after chests are opened');
  assert.equal(nodes.notice.textContent,'附近没有可互动的对象');
  t.player.x=t.L.wayfarer.x-72;t.player.y=t.L.wayfarer.y-t.player.h;advance(.05);
  t.action('interact');assert.equal(t.state,'talk','mason engages smoothly within standing distance');
  finishTalk();assert.equal(t.state,'play');assert(t.player.inv>=.7,'post-dialogue grace prevents ambush');
});
test('pause freezes visual effect clock and active ring animation',()=>{
  t.reset(true,'lamp');t.player.soul=3;press('Digit2');release('Digit2');assert(t.player.ringT>4);
  press('Escape');assert(sandbox.EmberGame.paused);
  const frozenTime=t.time,frozenRing=t.player.ringT;
  advance(1);
  assert.equal(t.time,frozenTime,'world animation time stays frozen while paused');
  assert.equal(t.player.ringT,frozenRing,'ring duration stays frozen while paused');
  press('Escape');assert(!sandbox.EmberGame.paused);
  advance(.2);assert(t.time>frozenTime,'world time resumes after unpausing');
  t.action('roll');t.strike({struck:false,x:t.player.x,w:30},0,0,9999,9999,14);
  assert(t.player.perfect,'perfect dodge started slow motion');
  press('Escape');advance(1);press('Escape');
  const resumed=t.time;t.step(.1);
  assert(Math.abs(t.time-resumed-.035)<1e-8,'remaining dodge slow motion survives pause');
});
test('HUD key badges, locked skill slots, bag labels, settings clarity and title version render cleanly',()=>{
  t.startJourney('lamp',0);finishTalk();advance(1);
  assert(nodes.chips.innerHTML.includes('>L<'),'heal key badge shown on HUD');
  assert(nodes['quick-item'].innerHTML.includes('>U<'),'quick item key badge shown on HUD');
  assert.equal(nodes.sk1.hidden,false,'desktop HUD shows locked skill placeholder instead of blank bar');
  assert.equal(nodes.tsk1.hidden,true,'touch HUD keeps locked skills hidden');
  t.openBag();
  assert(nodes.panel.innerHTML.includes('尚未觉醒'),'bag shows locked skills rather than empty area');
  assert(nodes.panel.innerHTML.includes('花魂火释放')&&nodes.panel.innerHTML.includes(' / 3 花魂火释放'),'bag skill hint spacing fixed');
  assert(nodes.panel.innerHTML.includes('生命')&&nodes.panel.innerHTML.includes('药瓶')&&nodes.panel.innerHTML.includes('图纸'),'bag stat chips have readable labels');
  t.renderSettings('menu');
  assert(nodes.panel.innerHTML.includes('设备震动'),'haptic setting clearly distinguished from screen shake');
  assert(!nodes.panel.innerHTML.includes('<span class="chapter">设置</span>'),'duplicate settings eyebrow removed');
  assert(nodes.panel.innerHTML.includes('%</b>')&&nodes.panel.innerHTML.includes('px</b>'),'settings sliders show units');
  t.showMenu();
  assert(nodes.panel.innerHTML.includes('v'+sandbox.EmberGame.version),'title screen displays version badge');
});

test('continuing both slots restores earned currency, kills, smashed urns and cleared enemies as one snapshot',()=>{
  for (const selected of [false,true]){
    t.showMenu();
    if(selected)t.selectLevel(t.STAGES[0]);else t.startJourney('bow',0);
    finishTalk();advance(1);
    const e=t.enemies[0],pot=t.breakables.find(b=>b.kind===0&&!b.gate);
    t.killEnemy(e);t.breakCache(pot);t.player.plateHits=2;t.player.leechKills=3;t.player.windUsed=true;t.flags.veil=true;
    const live=[t.embers,t.kills,t.score];assert(live[0]>=45);listeners.pagehide();
    for(let copy=0;copy<2;copy++){
      t.showMenu();t.continueRun(selected);assert.deepEqual([t.embers,t.kills,t.score],live);
      assert(t.enemies[0].dead&&t.breakables.find(b=>b.x===pot.x).broken);
      assert.equal(t.player.plateHits,2);assert.equal(t.player.leechKills,3);assert(t.flags.veil&&t.player.windUsed);
    }
    t.retryStage();assert.equal(t.embers,0);assert.equal(t.kills,0);assert(!t.enemies[0].dead&&!t.breakables.find(b=>b.x===pot.x).broken);assert(!t.flags.veil&&!t.player.windUsed);
  }
  t.showMenu();
});
test('each roadside keepsake and reward survives continue and cannot be collected twice',()=>{
  for(const room of t.STAGES.filter(r=>r.lore&&r.wicks)){
    t.reset(true,'lamp');t.loadStage(t.STAGES.indexOf(room));
    const id=room.lore.id;t.player.x=room.lore.x-t.player.w/2;t.action('interact');finishTalk();
    assert(t.keepsakes[id],id);const earned=t.embers;assert(earned>0);
    t.showMenu();t.continueRun();assert(t.keepsakes[id]&&t.flags.lore);assert.equal(t.embers,earned);
    t.player.x=room.lore.x-t.player.w/2;t.action('interact');finishTalk();assert.equal(t.embers,earned);
    t.retryStage();assert(t.keepsakes[id]&&t.flags.lore);assert.equal(t.embers,earned);
  }
});
test('the keeper gift and a station fire cannot be farmed by reloading',()=>{
  t.reset(true,'lamp');t.loadStage(0);t.player.x=t.L.npc;t.action('interact');finishTalk();assert.equal(t.bag.bomb,1);
  t.showMenu();t.continueRun();assert(t.run.keeper);assert.equal(t.bag.bomb,1);
  t.player.x=t.L.npc;t.action('interact');finishTalk();assert.equal(t.bag.bomb,1);
  t.loadStage(firstRest());t.player.hp=20;t.player.x=t.L.fire;t.action('interact');t.showMenu();t.continueRun();
  assert(t.flags.rested);assert.equal(t.player.hp,t.player.max);t.player.x=t.L.fire;t.player.hp=20;t.action('interact');assert.equal(t.player.hp,20);
});
test('binding into an empty secondary slot cannot strand another action without any key',()=>{
  t.rebinding={a:'jump',i:1};t.finishRebind(t.BIND.attack[0]);assert(t.BIND.attack.length>0);
  const all=Object.values(t.BIND).flat();assert.equal(all.length,new Set(all).size);
});
test('the next cycle keeps its starting bonuses on a retry and practice always has its own difficulty',()=>{
  const prev=storage['ember:boons'];storage['ember:boons']='["flask","hunter"]';t.clears=2;t.startJourney('bell',1);finishTalk();advance(1);
  assert.equal(t.player.potions,3);assert(t.relics.hunter);t.retryStage();assert.equal(t.player.potions,3);assert(t.relics.hunter);
  t.showMenu();t.startTutorial();assert.equal(t.cycle,0);t.showMenu();storage['ember:boons']=prev;
});
test('trials isolate both save slots, earlier records, inventory and codex on a loss, pause and retry',()=>{
  t.showMenu();t.startJourney('bow',0);finishTalk();advance(1);t.loadStage(3);
  t.showMenu();t.selectLevel(t.STAGES[8]);finishTalk();t.showMenu();t.renderTrials();
  const main=storage['ember:save'],side=storage['ember:selected-save'],dex=JSON.stringify(t.codex),old=t.clears;
  assert(main&&side);
  t.trialPick=3;t.trialHero='bell';t.startTrial();assert.equal(t.stage,12);assert.equal(t.player.char,'bell');
  const b=t.enemies[0];t.action('attack');advance(.5);assert.equal(t.trial.seconds,0);assert.equal(b.hp,b.max);
  advance(1.25);press('Escape');release('Escape');const elapsed=t.trial.seconds;advance(2);
  assert.equal(t.trial.seconds,elapsed);listeners.pagehide();press('Escape');release('Escape');advance(.2);
  assert(t.trial.seconds>elapsed);t.player.hp=20;t.player.inv=0;t.hurt(100,0,true);
  assert.equal(t.state,'dead');assert.equal(t.trial.hits,1);nodes['main-action'].onclick();
  assert.equal(t.trial.seconds,0);assert.equal(t.trial.hits,0);assert.equal(t.player.hp,t.player.max);
  t.trialBack();assert.equal(t.state,'menu');assert.equal(t.trial,null);assert.equal(t.clears,old);
  assert.equal(JSON.stringify(t.codex),dex);assert.equal(storage['ember:save'],main);assert.equal(storage['ember:selected-save'],side);
});
test('all four trials and the relay have separate records per hero, carry supplies and grant no journey rewards',()=>{
  t.showMenu();const main=storage['ember:save'],side=storage['ember:selected-save'],dex=JSON.stringify(t.codex),old=t.clears;
  for(const hero of ['lamp','bell','bow'])for(let mode=0;mode<=4;mode++){
    t.trialHero=hero;t.trialPick=mode;t.startTrial();assert.equal(t.getTrialRecord(),null);
    let count=0;
    do{
      const b=t.enemies.find(e=>e.type==='boss');assert(b&&t.flags.boss);
      advance(1.7);if(count===0&&mode===4){t.player.potions=0;t.player.hp=20;}
      if(count===1){assert.equal(t.player.potions,0);assert.equal(t.player.hp,60);assert.equal(t.player.soul,3);}
      t.killEnemy(b);finishCine();assert.equal(t.state,'win');count++;
      if(mode===4&&count<4){assert.equal(t.getTrialRecord(),null);nodes['main-action'].onclick();}else break;
    }while(count<5);
    assert.equal(count,mode===4?4:1);assert(t.getTrialRecord().perfect);assert(t.getTrialRecord().time>0);
    assert.equal(t.clears,old);assert.equal(JSON.stringify(t.codex),dex);t.trialBack();
  }
  assert.equal(storage['ember:save'],main);assert.equal(storage['ember:selected-save'],side);t.showMenu();
});


test('each rank of swift speeds up real attacks and preserves a single strike per swing on every hero',()=>{
  for(const id of ['lamp','bell','bow']){
    const counts=[];
    for(let rank=0;rank<=3;rank++){
      t.reset(true,id);t.player.skills.swift=rank;t.enemies.length=0;let last=0,count=0;
      press('KeyJ');
      for(let frame=0;frame<600;frame++){t.step(1/60);if(t.player.atkCd>last)count++;last=t.player.atkCd;}
      release('KeyJ');counts.push(count);
    }
    assert(counts.every((v,i)=>i===0||v>counts[i-1]),id+' recovery times '+counts);
  }
});
test('a perfect dodge gives one connected counterstrike, including an archer shot, then expires',()=>{
  for(const id of ['lamp','bell','bow']){
    t.reset(true,id);const p=t.player,e=t.enemies[0];
    t.enemies.splice(1);e.hp=e.max=999;e.cd=100;e.x=e.origin=p.x+168;
    t.action('roll');t.strike({struck:false,x:p.x,w:40},0,0,9999,9999,14);assert(p.counter>0);
    advance(.6);p.x=e.x-36;p.face=1;t.action('attack');advance(.25);
    assert.equal(999-e.hp,Math.round(p.damage*1.5),id);assert.equal(p.counter,0);
    advance(.4);p.x=e.x-36;const hp=e.hp;t.action('attack');advance(.25);assert.equal(hp-e.hp,p.damage);
    p.counter=.1;advance(.2);assert.equal(p.counter,0);
  }
});
test('three optional caches pay one shard in any order even across retry and reload',()=>{
  for(const room of t.STAGES.filter(r=>r.wicks)){
    t.reset(true,'bell');t.loadStage(t.STAGES.indexOf(room));t.run['les'+t.stage]=1;
    const max=t.player.max;t.gainShard(0,0);t.gainShard(0,0);
    for(const index of [1,2,0]){
      const c=t.chests[index];Object.assign(t.player,{x:c.x-13,y:c.y-t.player.h});
      t.action('interact');advance(1);assert.equal(t.state,'upgrade');tapOffer();
      if(index!==0)assert.equal(t.player.shards,2);
    }
    function tapOffer(){press('Digit2');release('Digit2');}
    assert.equal(t.player.shards,3);assert.equal(t.player.max,max+20);
    t.showMenu();t.continueRun();assert.equal(t.player.shards,3);assert(t.chests.every(c=>c.open));
    t.retryStage();assert.equal(t.player.shards,3);assert.equal(t.player.max,max+20);
  }
});


test('standing against the closed bars can still strike the latch arm on all five roads with each hero',()=>{
  for(const c of ['lamp','bell','bow'])for(const room of t.STAGES.filter(r=>r.roadGate)){
    t.reset(true,c);t.loadStage(t.STAGES.indexOf(room));t.run['les'+t.stage]=1;
    const b=t.breakables.find(b=>b.gate);t.player.x=b.gate.x-t.player.w;t.player.y=480-t.player.h;t.player.face=1;
    press('KeyD');press('KeyJ');advance(.3);release('KeyJ');release('KeyD');
    assert(b.broken&&!t.platforms.includes(b.gate),room.theme+' '+c+' pressed up against bars');
  }
});
test('leaving after a defeat and reloading preserves the same resources as reviving at the last lamp',()=>{
  t.showMenu();t.cycle=0;t.reset(true,'lamp');t.loadStage(1);
  const p=t.player, boss=t.enemies.find(e=>e.type==='boss');
  p.x=t.L.checkpoint-12;advance(.1);assert(t.checkpoint);
  p.hp=20;p.potions=0;p.soul=0;t.bag.bomb=3;t.embers=67;
  boss.hp=Math.round(.65*boss.max);p.inv=0;t.hurt(1,200);
  assert.equal(t.state,'dead');const dead=storage['ember:save'];
  assert(t.validRecord(JSON.parse(dead)));
  const status=()=>[t.player.max,t.player.hp,t.player.potions,t.player.soul,t.embers,t.bag.bomb,
    t.player.checkX,t.enemies.find(e=>e.type==='boss').hp,t.run.deaths];
  t.respawn();const revived=status();
  t.showMenu();storage['ember:save']=dead;t.continueRun();
  assert.deepEqual(status(),revived);
});
test('a saved road after defeat keeps spent discoveries, fallen enemies and the unused revival flask',()=>{
  t.showMenu();t.reset(true,'lamp');t.loadStage(0);
  const p=t.player;const lamp=t.L.wicks[0];
  p.x=lamp.x-13;p.y=lamp.y-p.h;t.run.litWicks=0;t.run.les0=1;advance(.2);assert(t.checkpoint);
  const enemy=t.enemies[0];t.killEnemy(enemy);
  p.potions=2;p.hp=20;t.embers=145;p.inv=0;t.hurt(1,0);assert.equal(t.state,'dead');
  t.showMenu();t.continueRun();
  assert.equal(t.embers,145);assert.equal(t.player.potions,2);assert(t.enemies[0].dead);
  assert.equal(t.player.hp,t.player.max);assert.equal(t.player.soul,3);assert.equal(t.run.deaths,1);
});
test('profiles reject invalid inventory, out of bounds checkpoints, hostile keys and unreadable trial records',()=>{
  t.showMenu();t.reset(true,'bell');t.loadStage(0);const initial=JSON.stringify(t.exportProfile());
  assert(t.decodeProfile(initial),'fresh export readable');
  for(const change of [
    q=>q.coach=1,q=>q.coach=null,q=>q.roadLessons=-1,q=>q.roadLessons='4',q=>q.roadLessons=16,q=>q.game='other',q=>q.format=2,q=>q.journey.stage=-1,q=>q.journey.char=['lamp'],
    q=>q.journey.checkX=777,q=>q.journey.supplies.hp=-1,q=>q.journey.supplies.bag.bomb='many',
    q=>q.journey.e.skills.reach=4,q=>q.journey.floor.broken=['a'],q=>q.journey.floor.kills=-1,
    q=>q.journey.run.seen.s0=[1,'x'],q=>q.codex.seen.x='<b>',q=>q.journey.run.constructor=true,
    q=>q.records.other={time:11,perfect:false},q=>q.boons.push('bogus')
  ]){const q=JSON.parse(initial);change(q);assert.equal(t.decodeProfile(JSON.stringify(q)),null,String(change));}
  assert.equal(t.decodeProfile(initial+'123'),null);assert.equal(t.decodeProfile('x'.repeat(300001)),null);
  assert.equal(JSON.stringify(t.exportProfile()),initial);
});
test('portable help progress merges with earlier archives without losing later lessons',()=>{
  const {t:game,storage:local}=require('./harness.cjs')();
  const profile=game.exportProfile();assert.equal(profile.roadLessons,0);assert.equal(profile.coach,false);
  delete profile.coach;delete profile.roadLessons;delete profile.exportedBy;
  assert(game.decodeProfile(JSON.stringify(profile)));
  local['ember:road-lessons']='2';assert(game.installProfile({...profile,roadLessons:4,coach:true}));
  assert.equal(local['ember:road-lessons'],'6');assert.equal(local['ember:coach'],'1');
  assert(game.installProfile(profile));assert(game.installProfile({...profile,roadLessons:8,coach:false}));
  assert.equal(game.exportProfile().roadLessons,14);assert.equal(game.exportProfile().coach,true);
});
test('partial storage failures roll back all archive writes without losing the active profile',()=>{
  t.showMenu();t.reset(true,'lamp');t.loadStage(3);
  const old=JSON.stringify(t.exportProfile()),q=JSON.parse(old),prior={...storage};
  q.coach=true;q.roadLessons=12;q.journey.char='bell';q.best+=45;q.clears+=1;q.codex.kills.guard=3911;
  const io=sandbox.localStorage,write=io.setItem;
  let fail=true;
  io.setItem=(key,v)=>{if(fail&&key==='ember:codex'){fail=false;throw Error('quota');}return write(key,v);};
  try{assert.equal(t.installProfile(q),false);assert(!fail);assert.deepEqual(storage,prior);assert.equal(JSON.stringify(t.exportProfile()),old);}
  finally{io.setItem=write;}
  assert(t.installProfile(q));assert.equal(t.exportProfile().journey.char,'bell');assert.equal(t.previousJourney().char,'lamp');
  const next=t.exportProfile();assert.equal(next.best,q.best);assert.equal(next.clears,q.clears);assert.equal(next.codex.kills.guard,3911);
  const empty=JSON.parse(old);empty.journey=empty.route=null;assert(t.installProfile(empty));
  assert.equal(t.exportProfile().journey.char,'bell');assert.equal(t.exportProfile().best,q.best);
});
test('denied persistence falls back to exportable temporary storage without changing the original',()=>{
  const copy={...sandbox,addEventListener:noop,document:{...sandbox.document,addEventListener:noop}};
  Object.defineProperty(copy,'localStorage',{get(){throw Error('denied')}});
  const old={...storage};copy.window=copy;
  vm.runInNewContext(code,copy);
  const q=copy.test;q.showMenu();assert(nodes.panel.innerHTML.includes('临时保存'));
  q.reset(true,'bow');q.loadStage(3);q.embers=31;q.saveRun();q.showMenu();q.continueRun();
  assert.equal(q.player.char,'bow');assert.equal(q.embers,31);
  assert(q.decodeProfile(JSON.stringify(q.exportProfile())));assert.deepEqual(storage,old);
});
test('corrupt keyboard and volume preferences fall back to a valid control scheme and safe labels',()=>{
  const kv={'ember:settings':JSON.stringify({vol:-5,music:'loud',touch:'x',fx:'x',touchX:10000,keys:{attack:['KeyD'],jump:['<bad>'],map:[]}}),
    'ember:best':'Infinity','ember:clears':'-2','ember:codex':'{"kills":"x","lore":[],"seen":{"guard":1}}'};
  const copy={...sandbox,localStorage:{getItem:k=>kv[k],setItem:(k,v)=>kv[k]=v,removeItem:k=>delete kv[k]},addEventListener:noop,document:{...sandbox.document,addEventListener:noop}};
  copy.window=copy;vm.runInNewContext(code,copy);const q=copy.test;
  assert.equal(q.settings.vol,0);assert.equal(q.settings.music,.7);assert.equal(q.settings.touch,'auto');assert.equal(q.settings.touchX,80);
  q.renderSettings('menu');assert(!nodes.panel.innerHTML.includes('<bad>'));assert.equal(q.BIND.attack[0],'KeyJ');
  assert.equal(q.BIND.map[0],'KeyM');assert.equal(q.clears,0);assert.equal(q.codex.seen.guard,1);assert.equal(q.exportProfile().best,0);
});


test('holding down catches the tower spring and jump drops to the enemy below without re-launching',()=>{
  for(const hero of ['lamp','bell','bow']){
    t.reset(true,hero);t.loadStage(stageOf('tower'));
    const p=t.player,[x,y,w]=t.L.springs[0];t.enemies.splice(0);
    Object.assign(p,{x:x+(w-p.w)/2,y:y-p.h-21,vy:20,ground:false,inv:5});advance(.18);
    assert(p.vy<0&&!p.ground,'automatic launch '+hero);
    press('KeyS');advance(1.1);
    assert(p.ground&&Math.abs(p.y+p.h-y)<.01,'hold to stop bouncing '+hero);
    t.action('jump');advance(.55);release('KeyS');
    assert(p.ground&&Math.abs(p.y+p.h-480)<1,'drop to ground '+hero);
  }
});
test('journal only marks discovered caches, persists a marker on reload and removes it once claimed',()=>{
  t.showMenu();t.reset(true,'lamp');t.loadStage(0);
  const target=t.chests[0];t.run.seen={};t.run.maps={};
  assert(!t.knownChest());advance(.2);assert.equal(t.knownChest().key,target.key);
  t.openMap('journal');assert(nodes.panel.innerHTML.includes('旅途手记'));t.toggleMarker();
  assert.equal(t.state,'play');assert.equal(t.trackedChest().key,target.key);
  t.showMenu();t.continueRun();assert.equal(t.trackedChest().key,target.key);
  const c=t.chests[0];Object.assign(t.player,{x:c.x-13,y:c.y-t.player.h,ground:true});
  t.action('interact');advance(1.3);assert.equal(t.state,'upgrade');press('Digit1');release('Digit1');
  assert(!t.trackedChest()&&!t.run.marker);assert.equal(t.journalRows()[0].boxes,1);
  t.showMenu();t.continueRun();assert(!t.trackedChest());assert.equal(t.journalRows()[0].boxes,1);
});
test('the trail journal follows the returned shade without showing future milestones early',()=>{
  t.reset(true,'lamp');t.loadStage(0);
  assert(!t.lampStory().join('').includes('修钟匠'));
  t.loadStage(3);t.keepsakes.shade=true;assert(t.lampStory()[2].includes('旗卒'));
  t.run.found={shadeCord:true};t.loadStage(7);assert(t.lampStory()[1].includes('矮钩')&&t.lampStory()[2].includes('钩子'));
  t.run.found.shadeHome=true;delete t.keepsakes.shade;assert(t.lampStory()[2].includes('修钟匠'));
  t.run.found.supperCart=true;assert(t.lampStory()[1].includes('车铃'));
  t.showMenu();t.startTutorial();t.openMap();assert(!nodes.panel.innerHTML.includes('data-mtab="journal"'));t.closeMap();
});
test('holding a direction or normal attack during trial countdown is respected at the starting bell',()=>{
  t.showMenu();t.trialHero='bell';t.trialPick=0;t.startTrial();
  const x=t.player.x;press('KeyD');press('KeyJ');advance(1);
  assert.equal(t.player.x,x);assert.equal(t.player.attack,0);assert.equal(t.trial.seconds,0);
  advance(.65);assert(t.player.x>x+4);assert(t.player.atkCd>0);
  release('KeyD');release('KeyJ');t.showMenu();
});

function isolatedProfile(kv={}){
  const copy={...sandbox,localStorage:{getItem:k=>kv[k]??null,setItem:(k,v)=>kv[k]=v,removeItem:k=>delete kv[k]},addEventListener:noop,document:{...sandbox.document,addEventListener:noop}};
  copy.window=copy;vm.runInNewContext(code,copy);return copy.test;
}
test('a fresh journey has one bearer and each of four clears unlocks exactly one companion',()=>{
  const order=['lamp','bell','bow','iris','moth'];
  const q=isolatedProfile();
  for(let i=0;i<=5;i++){
    assert.equal(q.clears,i);assert.deepEqual(Object.keys(q.CHARS).filter(id=>q.charOpen(id)),order.slice(0,i+1));
    q.reset(true,'lamp');q.loadStage(FINAL,true);q.showWinPanel();q.showMenu();
  }
  assert(!q.charOpen('kite'));assert(!q.charOpen('__proto__'));
});
test('legacy travelers stay playable through another cold boot and an archive transfer',()=>{
  const kv={'ember:char':'bow'},old=isolatedProfile(kv);
  assert(old.charOpen('bow'));assert(!old.charOpen('bell'));
  old.reset(true,'bow');old.loadStage(0);old.saveRun();
  const cold=isolatedProfile(kv);assert(cold.charOpen('bow'));
  const a=cold.exportProfile();delete a.post;delete a.company;
  const q=isolatedProfile();assert(q.installProfile(q.decodeProfile(JSON.stringify(a))));assert(q.charOpen('bow'));assert(!q.charOpen('kite'));
});
test('post records survive profile merges without mixing maxima and minima or unlocking story heroes',()=>{
  const q=isolatedProfile(),profile=q.exportProfile();
  const add=post=>q.installProfile(q.decodeProfile(JSON.stringify({...profile,post})));
  assert(add({time:91,seals:18,falls:4}));assert(add({time:55,seals:12,falls:1}));
  assert.deepEqual({...q.postBest},{time:55,seals:18,falls:1});
  assert(q.charOpen('kite'));assert(!q.charOpen('bell'));
  const out=q.exportProfile();assert(!q.decodeProfile(JSON.stringify({...out,post:{time:1,seals:19,falls:0}})));
  const next=isolatedProfile();assert(next.installProfile(next.decodeProfile(JSON.stringify(out))));assert(next.charOpen('kite'));
});
test('mail falls reset moving and broken surfaces, preserve stamps and leave the main archive intact',()=>{
  t.showMenu();t.reset(true,'lamp');t.loadStage(0,true);t.saveRun();const saved=storage['ember:save'];
  t.showMenu();t.startPost();
  const r=t.relay,p=t.player,step=t.L.stops[1],s=t.L.seals[0],a=t.platforms.find(o=>o.cr);
  assert.equal(t.L.panels.length,31);assert.equal(t.L.stops.length,6);
  Object.assign(p,{x:s.x+s.w/2-13,y:s.y-p.h,ground:true,vy:0});advance(.08);assert.equal(r.count,1);
  Object.assign(p,{x:step.x-13,y:step.y-p.h,ground:true,vy:0});advance(.08);assert.equal(r.stop.x,step.x);
  a.off=true;a.cr.st=2;a.cr.vy=0;a.cr.t=2;
  Object.assign(p,{x:step.x+154,y:613,ground:false});advance(.03);
  assert.equal(r.falls,1);assert.equal(r.count,1);assert.equal(p.x,r.stop.x-13);assert(!a.off);assert.equal(a.cr.st,0);
  Object.assign(p,{x:t.L.exit,y:480-p.h,ground:true});advance(.05);
  assert.equal(t.state,'win');t.showMenu();assert.equal(storage['ember:save'],saved);
  assert(t.charOpen('kite'));t.startJourney('lamp',0);press('Escape');advance(2);assert.equal(t.embers,60);t.showMenu();
});
function crossBeams(t,idx,press,release){
  t.showMenu();t.reset(true,'bell');t.loadStage(idx,true);
  const p=t.player,q=t.L.rafters,g=t.L.roadGate.x,road=[{x:g-55,w:130,y:310},...q.steps];
  t.enemies.length=0;
  Object.assign(p,{x:g-15,y:310-p.h,vx:0,vy:0,ground:true});
  let j=0,inAir=false,x0=t.embers;
  press('KeyD');
  for(let f=0;f<615;f++){
    const a=road[j];if(!a)break;
    if(p.ground&&inAir){release('Space');j++;inAir=false;}
    else if(p.ground&&p.x+13>=a.x+a.w-13&&!inAir){press('Space');inAir=true;}
    t.step(1/60);
    if(t.run.found?.['beam'+idx]||p.y>305)break;
  }
  release('KeyD');release('Space');
  return [t.embers-x0,Math.round(p.x-g),j,t.state,Math.round(p.y),q.item,t.bag[q.item]];
}
test('all five upper paths can be crossed with single jumps by the slowest hero and pay once on reload',()=>{
  for(const i of [0,3,6,8,11]){
    const [delta,x,j,state,y,id,n]=crossBeams(t,i,press,release);
    assert.equal(delta,45,'single jump on stage '+i+' at '+x+' y '+y);assert.equal(state,'play');assert.equal(n,id==='knife'?3:1);
    const initial=t.embers;t.saveRun();t.showMenu();t.continueRun();
    const q=t.L.rafters,p=t.player;assert(t.run.found['beam'+i]);
    Object.assign(p,{x:q.x-13,y:q.y-p.h,ground:true,vy:0,vx:0});advance(.15);
    assert.equal(t.embers,initial);assert.equal(t.bag[id],n);
  }
  t.showMenu();
});

test('down and jump drop at both outermost pixels of a one-way ledge without bouncing',()=>{
  for(const side of ['left','right']){
    t.showMenu();t.reset(true,'kite');t.loadStage(11,true);t.enemies.length=0;
    const tile=t.platforms.find(a=>a.x===3840&&a.y===370),p=t.player;
    Object.assign(p,{x:side==='left'?tile.x-p.w+.3:tile.x+tile.w-1.57,y:tile.y-p.h-1,vy:140,vx:0,ground:false});
    t.step(1/60);assert(p.ground);assert.equal(p.y+p.h,tile.y);
    press('KeyS');press('Space');t.step(1/60);release('Space');release('KeyS');
    assert(p.vy>0&&p.y+p.h>tile.y);advance(.15);assert(p.y+p.h>tile.y+15);
  }
  t.showMenu();
});

function readyCaster(ch){
  t.showMenu();t.reset(true,ch);t.cycle=0;t.loadStage(0,true);t.run.guided=false;
  const p=t.player;p.hp-=60;p.soul=3;
  const foes=t.enemies.slice(0,2);
  for(const e of foes)Object.assign(e,{hp:400,max:400,x:p.x+80,y:p.y});
  return {p,foes,hp:p.hp};
}
test('ember pulse heals once for a group, and never for an empty pulse',()=>{
  const {p,foes,hp}=readyCaster('moth');t.useSkill(2);
  assert(foes.every(e=>e.hp<400));assert.equal(p.soul,1);assert.equal(p.hp,hp+20);
  p.castCd=0;p.soul=3;t.enemies.length=0;t.useSkill(2);assert.equal(p.hp,hp+20);
});
test('rime surrounds the caster and a second wheel cannot indefinitely freeze the boss',()=>{
  const {p,foes}=readyCaster('iris');foes[0].x=p.x-50;t.useSkill(2);
  assert(foes.every(e=>e.frozen>=2&&e.hp<400));assert.equal(p.soul,1);
  t.loadStage(1,true);const b=t.enemies.find(e=>e.type==='boss');t.flags.boss=true;
  Object.assign(p,{x:b.x-75,y:b.y,soul:3,castCd:0});t.useSkill(2);
  assert(b.frozen>0&&b.frozen<1);assert(b.rimeCd>b.frozen);
  b.frozen=0;p.soul=3;p.castCd=0;t.useSkill(2);assert(!b.frozen);
});
test('courier can rise after the second jump and holding jump slows the descent',()=>{
  const {p,foes}=readyCaster('kite');Object.assign(p,{jumps:2,coyote:0,ground:false,y:285,vy:200});
  press('Space');advance(.05);assert.equal(p.vy,143);release('Space');advance(.08);assert(p.vy>160);
  t.useSkill(1);assert.equal(p.soul,2);assert(p.vy<0);assert(foes.every(e=>e.hp<400));
});
test('old partial boss fights keep their health percentage at the new campaign difficulty',()=>{
  for(const [stage,old,max] of [[1,370,540],[4,540,800],[9,840,1210],[12,1040,1580]]){
    t.showMenu();t.reset(true,'lamp');t.cycle=0;t.loadStage(stage,true);t.saveRun();
    const a=JSON.parse(storage['ember:save']);assert.equal(a.boss.max,max);
    Object.assign(a.boss,{max:old,hp:old/2,phase:1,rage:true});storage['ember:save']=JSON.stringify(a);
    t.showMenu();t.continueRun();const b=t.enemies.find(e=>e.type==='boss');
    assert.equal(b.hp,max/2);assert.equal(b.max,max);assert.equal(b.phase,1);assert(b.rage);
  }
  t.showMenu();
});
console.log('All '+passed+' gameplay checks passed.');
