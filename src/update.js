  function updateSigns(){if(!L.signs)return;const pc=p.x+p.w/2;let i=-1;L.signs.forEach((s,j)=>{if(Math.abs(pc-s.x)<150)i=j;});if(i<0)return;const s=L.signs[i];
    if(i!==signAt){signAt=i;say(s.t(),5);beep(700,.06,'sine');if(s.soul){p.soul=3;hudKey='';}if(s.gift&&!flags.gift){flags.gift=true;gain('bomb',2);p.potions=Math.max(p.potions,1);}if(p.hp<p.max){p.hp=p.max;hudKey='';}}else if(messageT<.3)say(s.t(),1);}
  // 技能的持续效果：影步斩冲过去砍、魂灯环绕身烧敌并挡下飞来的东西、钟罩把飞来的东西撞碎
  function dashHits(){enemies.forEach(e=>{if(e.dead||p.dashHit.has(e)||bossShielded(e))return;if(p.x+p.w>e.x-8&&p.x<e.x+e.w+8&&p.y+p.h>e.y&&p.y<e.y+e.h){p.dashHit.add(e);hitEnemy(e,p.damage*1.3,p.face,true,e.x+e.w/2,p.y+p.h/2,p.face>0?0:Math.PI);}});
    breakables.forEach(b=>{if(!b.broken&&Math.abs(b.x-p.x-p.w/2)<20&&p.y+p.h>b.y-30)breakCache(b);});}
  function ringHits(dt){p.ringT=Math.max(0,p.ringT-dt);for(let i=0;i<3;i++){const a=time*5+i*TAU/3,ox=p.x+p.w/2+Math.cos(a)*48,oy=p.y+p.h/2-4+Math.sin(a)*38;
      enemies.forEach(e=>{if(e.dead||e.ringCd>time||bossShielded(e))return;if(ox>e.x-10&&ox<e.x+e.w+10&&oy>e.y-10&&oy<e.y+e.h+10){e.ringCd=time+.4;hitEnemy(e,8+p.damage*.4,ox<e.x+e.w/2?1:-1,false,ox,oy,null,'pulse');}});
      shots.forEach(s=>{if(s.life>0&&Math.abs(s.x-ox)<18&&Math.abs(s.y-oy)<18){s.life=0;cutShot(s);}});}}
  function domeBlock(dt){p.domeT=Math.max(0,p.domeT-dt);const cx=p.x+p.w/2,cy=p.y+p.h/2;shots.forEach(s=>{if(s.life>0&&Math.hypot(s.x-cx,s.y-cy)<46){s.life=0;clang(s.x,s.y);}});}
  // 过场：打倒首领后先放慢、首领身上裂出光、魂火往外冒，2 秒后炸开，再自动讲完倒下的对白；最终的钟声是三声钟响 + 满城魂火升起
  function updateCine(dt){const c=cine;c.t+=dt;if(c.skip&&c.t<c.dur-.4)c.t=c.dur-.4;
    if(c.k==='boss'){const e=c.e,ec=e.x+e.w/2,ey=e.y+e.h/2,B=BOSSES[c.kind];
      const worldEnd=Math.max(0,WORLD-W),left=clamp(L.gate-40,0,worldEnd);
      cam+=(clamp(ec-W/2,left,clamp(L.seal+130-W,left,worldEnd))-cam)*Math.min(1,dt*3);
      if(!c.boom){if(Math.random()<dt*(lowFx?20:45)){const a=Math.random()*TAU,r=Math.random();emit_particles(ec+Math.cos(a)*e.w*.45*r,ey+Math.sin(a)*e.h*.45*r,Math.cos(a)*40,-60-Math.random()*140,.9,.9,Math.random()<.5?B.color:'#fff1c2',1.4+Math.random()*2,-.25,true,undefined,undefined,undefined);}
        if(Math.random()<dt*6){fx.push({k:'star',x:ec+(Math.random()-.5)*e.w,y:ey+(Math.random()-.5)*e.h,a:Math.random()*TAU,life:.14,max:.14,r:26});beep(300+Math.random()*500,.06,'triangle',.02);}
        shake=Math.max(shake,2+4*Math.min(1,c.t/2));
        if(c.t>=2.1){c.boom=true;e.dieT=0;killFx(e);flashT=.45;shake=16;fx.push({k:'ring',x:ec,y:ey,life:.6,max:.6,r:260},{k:'ring',x:ec,y:ey,life:.4,max:.4,r:150});
          for(let i=0;i<40;i++){const a=Math.random()*TAU,v=120+Math.random()*380;emit_particles(ec,ey,Math.cos(a)*v,Math.sin(a)*v-120,.6+Math.random()*.8,1.4,i%3?B.color:'#ffffff',2+Math.random()*3,.3,true,undefined,undefined,undefined);}
          for(let i=0;i<26;i++)emit_particles(ec+(Math.random()-.5)*e.w,ey+(Math.random()-.5)*e.h,(Math.random()-.5)*60,-60-Math.random()*120,2+Math.random()*1.5,3.5,'#9ff3e0',2+Math.random()*2,-.35,true,undefined,undefined,undefined);
          beep(55,1.1,'sawtooth',.05);beep(110,.9,'square',.03);}}
      if(c.t>=c.dur){cine=null;state='play';hudKey='';c.after();}}
    else if(c.k==='bell'){const bx=L.bell||1180;cam+=(clamp(bx-W/2,0,Math.max(0,WORLD-W))-cam)*Math.min(1,dt*2);
      [.25,1.35,2.45].forEach((at,i)=>{if(c.t>=at&&c.n===i){c.n++;bellRing=2.2;shake=Math.max(shake,9-i*2);fx.push({k:'ring',x:bx,y:300,life:1.4,max:1.4,r:520+i*120},{k:'ring',x:bx,y:300,life:1,max:1,r:300});bossCue('toll');
        for(let j=0;j<(lowFx?16:36);j++)emit_particles(cam+Math.random()*W,FLOOR-Math.random()*60,(Math.random()-.5)*30,-90-Math.random()*160,2.4+Math.random()*1.4,3.8,j%4?'#9ff3e0':'#ffe2a8',1.6+Math.random()*2.4,-.25,true,undefined,undefined,undefined);}});
      c.dawn=Math.min(1,c.t/3.4);if(c.t>=c.dur){cine=null;state='win';c.after();}}}
  function touchEnemies(){if(p.inv>0||dodging()||p.dash>0||p.domeT>0)return;
    for(const e of enemies){if(e.dead||e.ward||e.type==='dummy'||bossShielded(e)||(e.trainingPace>1&&e.type==='guard'))continue;
      if(p.x+p.w-5>e.x+5&&p.x+5<e.x+e.w-5&&p.y+p.h-4>e.y+6&&p.y+8<e.y+e.h-2){hurt(Math.round(12*(L.dmgK||1)),e.x+e.w/2,false,'撞上了'+(e.type==='boss'?(BOSSES[e.kind]&&BOSSES[e.kind].name)||'首领':'敌人'));return;}}}
  function springPad(holdingDown){
    if(!L.springs||holdingDown)return;
    const feet=p.y+p.h;
    for(const s of L.springs){
      if(feet<=s[1]-8||feet>=s[1]+12||p.x+p.w<=s[0]||p.x>=s[0]+s[2])continue;
      if(!run.springHint&&p.lastSpring===s&&time-p.springAt<1.8){
        say(coarse()?'向下推摇杆停在弹簧上，再点跳跃穿下平台':'按住 '+K('down')+' 停在弹簧上，再按 '+K('jump')+' 穿下平台',3);
        run.springHint=true;
      }
      p.lastSpring=s;p.springAt=time;
      p.jumpRising=false;p.vy=-780-p.skills.spring*24;p.ground=false;p.jumps=1;p.on=null;
      dust(p.x+13,feet,6,0);burst(p.x+13,feet-6,'#ffe2a8',8);
      beep(196,.1,'sine');beep(392,.16,'triangle');break;
    }
  }
  function activeClimb(direction){
    if(!L.climbs||p.dash>0||p.roll>0||direction.u===direction.d)return;
    const feet=p.y+p.h;
    return L.climbs.find(([x,top,bottom])=>p.x+p.w>x-12&&p.x<x+18&&p.y<bottom&&
      (direction.u?feet>top+.5&&!(p.ground&&feet<=top+3):feet>=top-4&&feet<bottom));
  }
  function currentBand(x=p?.x??cam){if(!L||!L.bands)return null;let b=L.bands[0];for(const q of L.bands)if(x>=q[0])b=q;return b;}
  function noteBand(){const b=currentBand();if(!b||state!=='play')return;if(!bandId){bandId=b[2];return;}if(b[2]!==bandId){bandId=b[2];say(b[1],2.2);}}
  function step(dt){if(passage){if(!paused)passageTick(dt);musicTick();return;}const rdt=dt;
    musicTick();
    if(credits){time+=rdt;credits.t+=rdt;if(credits.t>credits.dur)endCredits();return;}
    if(paused||state==='upgrade'||state==='shop'||state==='bag'||state==='map')return;
    if(cine&&cine.slow&&cine.t<cine.slow)dt*=.3;
    if(slowMo>0){slowMo-=rdt;dt*=.35;}
    time+=dt;if(messageT>0){messageT-=rdt;notice.style.opacity=messageT>0?1:0;}if(gainT>0){gainT-=rdt;if(gainT<=0){gainBox.hidden=true;if(toastQ.length)toastNow(toastQ.shift());}}if(flashT>0)flashT=Math.max(0,flashT-rdt);if(state==='dead'&&deathT<9)deathT+=rdt;
    if(!itemBelt.hidden&&state==='play'&&!paused&&(beltTime-=rdt)<=0)itemBelt.hidden=true;
    if(talk){sceneT+=rdt;talk.faceAge+=rdt;if(talk.arena){const boss=enemies.find(e=>e.type==='boss');if(boss){const focus=(p.x+p.w/2+boss.x+boss.w/2)/2;cam+=(clamp(focus-W*.5,0,Math.max(0,WORLD-W))-cam)*Math.min(1,rdt*3.6);if(!boss.dead){boss.face=boss.x>p.x?-1:1;p.face=-boss.face;}}}typeTalk(rdt);if(state==='talk'||passage)return;}else if(state==='talk')return;
    if(secretRoom&&state==='play'){run.time=(run.time||0)+rdt;updateSecretRoom(dt);return;}
    if(trialTick(rdt))return;
    if(state==='play')titleT=Math.max(0,titleT-dt);
    particles.forEach(f=>{f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=250*dt*f.g;if(f.drag){const k=Math.pow(f.drag,dt);f.vx*=k;f.vy*=k;}});{let n=0;for(let i=0;i<particles.length;i++){const o=particles[i];if(o.life>0)particles[n++]=o;else particlesPool.release(o);}particles.length=n;}
    fx.forEach(f=>f.life-=dt);fx=fx.filter(f=>f.life>0);
    chunks.forEach(c=>{c.life-=dt;c.vy+=900*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.r+=c.vr*dt;const fl=c.x>c.x0&&c.x<c.x1?c.floor:inGap(c.x)?9999:FLOOR;if(c.y>fl-c.s*.5&&c.vy>0&&c.y<fl+20){c.y=fl-c.s*.5;c.vy*=-.35;c.vx*=.6;c.vr*=.6;}});chunks=chunks.filter(c=>c.life>0&&c.y<900);
    {let n=0;for(let i=0;i<floats.length;i++){const o=floats[i];o.life-=dt;o.y-=38*dt;if(o.life>0)floats[n++]=o;else if(o._used)floatsPool.release(o);}floats.length=n;}if(shakeT>0){shakeT-=dt;if(shakeT<=0){shakeT=0;shake=0;}}else shake=Math.max(0,shake-35*dt);bellRing=Math.max(0,bellRing-dt*.6);
    // 开箱动画：盖子慢慢掀开，开到一半时金光和火星冒出来，开完弹出三选一
    if(state==='chest'){if(chestC){chestC.openT=Math.min(1,chestC.openT+dt/.85);if(chestC.openT>.42&&!chestC.burst){chestC.burst=true;burst(chestC.x,chestC.y-26,'#ffe2a0',18);ember(chestC.x,chestC.y-22,14,'#ffd38a');shake=3;beep(880,.25,'sine');beep(1320,.3,'sine');}if(chestC.openT>=1)showOffers();}else showOffers();return;}
    if(state==='cine'){updateCine(rdt);return;}
    // 开始界面：镜头沿着第一层慢慢来回，余烬往上飘
    if(state==='menu'){cam=200+Math.max(0,WORLD-W-400)*(1-Math.cos(time*.03))/2;if(Math.random()<rdt*5)ember(cam+Math.random()*W,FLOOR-10-Math.random()*60,1,'#ffb35c');return;}
    if(state!=='play')return;if(hitstop>0){run.time=(run.time||0)+rdt;hitstop-=dt;syncHud();return;}
    inputQueue.tick(dt);p.counter=Math.max(0,(p.counter||0)-dt);p.bowRecoil=Math.max(0,(p.bowRecoil||0)-dt);p.inv=Math.max(0,p.inv-dt);p.rollCd=Math.max(0,p.rollCd-dt);p.atkCd=Math.max(0,p.atkCd-dt);p.attack=Math.max(0,p.attack-dt);p.comboT=Math.max(0,p.comboT-dt);p.buffer=Math.max(0,p.buffer-dt);p.coyote=p.ground?FEEL.coyote:Math.max(0,p.coyote-dt);p.hurtT=Math.max(0,p.hurtT-dt);p.landT=Math.max(0,p.landT-dt);
    heroFSM.tick(dt,p);if(p.rollCd<=0&&(p.attack<=0||heroFSM.canCancel())&&inputQueue.take(2))roll();if(p.atkCd<=0&&p.roll<=0&&p.dash<=0&&inputQueue.take(1))attack();
    updatePlatforms(dt);
    const D=dirs(),l=D.l,r=D.r,wasRolling=p.roll>0;
    if(p.dash>0){p.dash-=dt;p.vx=p.face*960;if((p.trailT-=dt)<=0){p.trailT=.028;(p.dtrail=p.dtrail||[]).push({x:p.x+p.w/2,y:p.y+p.h,f:p.face,life:.24});}dashHits();if(p.dash<=0){p.vx=p.face*245;dust(p.x+13,p.y+p.h,5,p.face);}}
    else if(p.roll>0){p.roll-=dt;const k=Math.max(0,p.roll)/ROLL;p.vx=(p.rollDir||p.face)*(400+520*k);if((p.trailT-=dt)<=0){p.trailT=.035;p.trail.push({x:p.x+p.w/2,y:p.y+p.h-13,a:(1-k)*TAU,f:p.rollDir||p.face,life:.2});}if(p.roll<=0&&p.ground)dust(p.x+13,p.y+p.h,4,p.rollDir||p.face);}
    else{const m=(r?1:0)-(l?1:0),mul=p.char==='bell'?.74:p.char==='lamp'?1.08:p.char==='kite'?1.14:1,vmax=245*mul;
      if(p.kbT>0){p.kbT-=dt;p.vx=p.kbX;}
      else if(m){p.vx+=m*(vmax/FEEL.accel)*dt;p.vx=clamp(p.vx,-vmax,vmax);}else{const s=Math.sign(p.vx);p.vx=s*Math.max(0,Math.abs(p.vx)-(vmax/FEEL.brake)*dt);}
      if(m&&!(p.attack>.1)&&!(p.kbT>0))p.face=m;}
    p.trail.forEach(t=>t.life-=dt);p.trail=p.trail.filter(t=>t.life>0);if(p.dtrail){p.dtrail.forEach(t=>t.life-=dt);p.dtrail=p.dtrail.filter(t=>t.life>0);}
    const attackHeld=isKey('attack')||down('attack');
    if(attackHeld&&!relay)attack();
    // After the string settles, nock the next arrow only while the attack is held.
    p.bowDraw=p.char==='bow'&&attackHeld&&p.atkCd>0&&p.bowRecoil===0&&p.roll<=0&&p.dash<=0&&p.slash==='side'&&attackDirection(D)==='side'
      ?clamp(1-p.atkCd/(arrowInterval()-BOW_RECOIL),0,1):0;
    p.castCd=Math.max(0,p.castCd-dt);const stand=p.buffer>0&&p.ground&&D.d&&deckUnderfoot();
    if(stand){dropThroughDeck(stand);p.rollFromGround=false;dust(p.x+13,p.y+p.h,4,0);}
    else if(p.buffer>0&&(p.coyote>0||((p.char==='lamp'||p.char==='kite')&&p.jumps<2))){p.vy=p.cutQueued?-280:-FEEL.jumpSpeed-p.skills.spring*30;p.jumps=p.coyote>0?1:2;p.jumpRising=!p.cutQueued;p.cutQueued=false;p.ground=false;p.coyote=0;p.buffer=0;p.on=null;if(p.jumps>1)burst(p.x+13,p.y+44,'#9fe0d4',8);else dust(p.x+13,p.y+p.h,5,0);beep(340,.07);}
    const was=p.ground,fall=p.vy;
    if(p.drop&&p.y>=p.drop.y)p.drop=null;if(p.dash>0)p.vy=0;else p.vy+=(p.vy>40?FEEL.grav*FEEL.fall:FEEL.grav)*dt;
    if(p.char==='kite'&&p.vy>143&&(isKey('jump')||down('jump'))&&!D.d)p.vy=143;
    const rope=activeClimb(D);
    let travel=(p.vx+(p.kickX||0))*dt;
    if(rope){
      p.vy=D.u?-220:150;p.ground=false;p.jumps=1;p.jumpRising=false;p.on=null;
      travel+=(rope[0]-8-p.x)*Math.min(1,dt*10);
    }
    if(p.rollFromGround){
      if(p.vy<0||rope||p.dash>0||(!wasRolling&&(l||r||!travel)))p.rollFromGround=false;
      else {
        const safe=physics.limitGroundRoll(p,travel,platforms);
        if(safe!==travel){travel=safe;p.vx=0;p.kickX=0;}
      }
    }
    physics.move(p,travel,p.vy*dt,platforms,FLOOR,rope&&D.d?rope[2]:undefined);p.x=clamp(p.x,12,WORLD-45);lessonTick();guideTick(dt);p.on=null;
    if(p.kickX){p.kickX*=Math.pow(.0001,dt);if(Math.abs(p.kickX)<4)p.kickX=0;}
    if(p.drop&&physics.landed)p.drop=null;
    const landed=physics.landed;if(landed){p.jumpRising=false;const a=landed;if(a.mv||a.cr)p.on=a;if(a.cr&&!a.cr.st){a.cr.st=1;a.cr.t=.5;beep(220,.05,'square',.02);}if(a.w>=120&&!a.mv&&!a.cr){p.safeX=clamp(p.x,a.x+40,a.x+a.w-p.w-40);p.safeY=a.y-p.h;}if(!rope)springPad(D.d&&!D.u);}
    const headroom=Math.min(128,H*.22),screenY=p.y-viewY;
    const cameraTarget=Math.min(verticalBase,viewY+screenY-clamp(screenY,headroom,headroom+75));
    viewY+=(cameraTarget-viewY)*(1-Math.exp(-dt*8));
    if(!was&&p.ground){p.landT=.12;beep(160,.05,'sine',.03);if(fall>360)dust(p.x+13,p.y+p.h,7,0);}
    if(p.ground)p.walk+=Math.abs(p.vx)*dt*.085;
    updateCape(dt);
    if(p.ground&&Math.abs(p.vx)>150&&Math.random()<dt*(lowFx?3:8))ember(p.x+13-p.face*8,p.y+30,1,'#ffb066');
    if(checkpoint&&Math.random()<dt*(lowFx?4:9))ember((L.checkpoint||CHECKPOINT)+(Math.random()-.5)*16,FLOOR-48,1,'#ffb35c');
    if(L.rest&&Math.random()<dt*(lowFx?5:12))ember(L.fire+(Math.random()-.5)*22,FLOOR-26,1,'#ffb35c');
    if(relay){postStep(rdt,landed);return;}
    if(L.crossing&&!flags.approach&&!flags.roadBridge&&p.x>L.crossing.x-377&&p.x<L.crossing.x+260&&!talk&&messageT<=.1){
      flags.approach=true;say(L.crossing.tag+' · 去高处点亮桥灯',1.9);
    }
    if(stage===0&&secrets[0]&&!secrets[0].open&&!flags.crackHint&&Math.abs(p.x+13-secrets[0].x)<146&&Math.abs(p.y+p.h-secrets[0].y)<62&&messageT<=.2){
      flags.crackHint=true;say('裂墙里透出了微光 · 连击三次或投掷火油罐',2.35);
    }
    checkRafters();
    // 掉下断崖：扣血，回到最后站稳的地方；掉进腐水深潭也一样，只是溅起一片绿水
    const pit=L.gaps.find(g=>p.x+p.w/2>g[0]&&p.x+p.w/2<g[1]),acidPit=!!(pit&&pit[2]==='acid');
    if(p.y>(acidPit?FLOOR+24:700)){if(acidPit){splash(p.x+p.w/2,FLOOR+2);burst(p.x+13,FLOOR,'#9be36a',14);}const d=Math.round(20*L.dmgK);p.inv=0;hurt(d,p.x+10,false,acidPit?'跌进了腐水':'跌下了断崖');Object.assign(p,{x:p.safeX,y:p.safeY,vx:0,vy:0,roll:0,rollFromGround:false,dash:0,cape:null,on:null});followEmber(0,true);if(state==='play')say(acidPit?'跌进了腐水':'跌下了断崖',1.5);}
    // 刀的有效判定只在出刀前 0.15 秒；空中下劈碰到尖刺也会弹起来（可以踩着尖刺过去），毒水不行
    const SA=heroFSM.hitbox&&p.attack>0?slashArea():null;
    if(SA&&p.slash==='down'&&!p.pogo&&!p.ground&&(L.spikes.some(s=>inArea(SA,s[0],FLOOR-18,s[0]+s[1]*20-4,FLOOR))||traps.some(t=>t.k==='tspike'&&t.up&&inArea(SA,t.x,FLOOR-18,t.x+t.n*20-4,FLOOR)))){p.pogo=true;p.vy=-470;p.jumps=1;burst(SA.x,FLOOR-16,'#dfe6ea',8);fx.push({k:'star',x:SA.x,y:FLOOR-16,a:0,life:.1,max:.1,r:18});beep(420,.08);}
    if(!run.cacheTip&&breakables.some(b=>!b.broken&&Math.abs(b.x-p.x)<140)){run.cacheTip=true;say('攻击击碎发光的陶罐，可以找到补给',2.5);}
    if(SA)breakables.forEach(b=>{if(!b.broken&&(inArea(SA,b.x-13,b.y-31,b.x+13,b.y)||p.slash==='side'&&latchArm(b,p.atkFace)))breakCache(b);});
    // 暗格的假墙：每刀算一下；墙缝里不时掉灰，提示这面墙不一样
    if(secrets.length){secrets.forEach((s,i)=>{if(s.shake>0)s.shake-=dt;if(s.open){if(s.t<1)s.t+=dt;return;}if(SA&&!p.hit.has(s)&&inArea(SA,s.x-30,s.y-84,s.x+30,s.y)){p.hit.add(s);hitSecret(s,i);}if(Math.random()<dt*(relics.guide?3:1.1)&&Math.abs(s.x-p.x)<W)emit_particles(s.x+(Math.random()-.5)*44,s.y-84+Math.random()*10,(Math.random()-.5)*6,14+Math.random()*12,1.4,1.4,relics.guide?'#ffd27a':'#a49a88',1.2+Math.random(),.06,!!relics.guide,undefined,undefined,true);});}
    // 城墙的弩炮：砍三下就散架
    if(SA)traps.forEach(t=>{if(t.k!=='ballista'||t.broken||p.hit.has(t)||!inArea(SA,t.x-28,t.y-46,t.x+28,t.y))return;p.hit.add(t);t.hp=(t.hp==null?3:t.hp)-1;clang(SA.x,SA.y);t.kick=.15;if(t.hp<=0){t.broken=true;burst(t.x,t.y-20,'#b08a5a',18);dust(t.x,t.y,8,0);for(let i=0;i<8;i++)chunks.push({x:t.x+(Math.random()-.5)*40,y:t.y-20-Math.random()*20,vx:(Math.random()-.5)*240,vy:-120-Math.random()*200,r:Math.random()*TAU,vr:(Math.random()-.5)*14,s:4+Math.random()*6,c:i%2?'#6a4a2f':'#8a6a44',life:1.4,floor:t.y,x0:t.x-400,x1:t.x+400});beep(160,.3,'square');score+=10;}});
    L.spikes.forEach((s,i)=>{const on=p.x>s[0]&&p.x<s[0]+s[1]*20&&p.y+p.h>FLOOR-13,id='sp'+i;if(on){arm[id]=(arm[id]||0)+dt;s.warn=arm[id]<.5;if(arm[id]>=.5)hurt(Math.round(16*L.dmgK),p.x+20,false,'踩中了尖刺');}else{arm[id]=0;s.warn=false;}});
    L.acid.forEach((s,i)=>{const on=p.x+p.w/2>s[0]+4&&p.x+p.w/2<s[0]+s[1]-4&&p.y+p.h>FLOOR-8,id='ac'+i;if(on){arm[id]=(arm[id]||0)+dt;s.warn=arm[id]<.5;if(arm[id]>=.5){if(p.inv<=0)burst(p.x+13,FLOOR-4,'#d6ff6a',12);hurt(Math.round(14*L.dmgK),s[0]+s[1]/2,false,'踩进了腐水');}}else{arm[id]=0;s.warn=false;}});
    updateTraps(dt);updateSigns();teachOnRoad();if(p.ringT>0)ringHits(dt);if(p.domeT>0)domeBlock(dt);if(state!=='play')return;
    const fires=!L.wicks&&L.checkpoint!=null?[L.checkpoint]:[];
    for(const fx of fires){if(p.checkX!=null&&fx<=p.checkX+1)continue;if((Math.abs(p.x+p.w/2-fx)<48&&p.y+p.h>FLOOR-80)){p.checkX=fx;checkpoint=true;L.checkpoint=fx;p.hp=p.max;p.potions=Math.max(p.potions,1);p.soul=3;burst(fx,FLOOR-40,'#f4c27f',26);say('钟火已点燃 · 倒下后从这里回来',2.6);beep(520,.3);saveRun();break;}}
    if(L.hints){const h=L.hints.find(q=>Math.abs(p.x+p.w/2-q.x)<120);if(h&&run.hintAt!==h.x){run.hintAt=h.x;say(h.t,3.2);}}
    if(L.shortcut&&!run.shortcut&&p.x>L.shortcut.open&&run.litWicks>=L.shortcut.wicks){run.shortcut=true;say('城墙捷径开了 · 回到入口的门可以抄近路',2.6);saveRun();}
    if(L.shortcut&&run.shortcut&&Math.abs(p.x+p.w/2-L.shortcut.door)<40&&p.ground&&p.y+p.h>FLOOR-70){p.x=L.shortcut.dest;followEmber(0,true);p.vx=0;say('抄近路',1.2);}
    // 走进首领房：第一次是一段登场对白，倒下再来时只说一句；对白结束亮出名号卡，身后的铁闸落下
    if(L.arena&&!flags.boss&&p.x>L.trigger&&enemies.some(e=>e.type==='boss'&&!e.dead)){flags.boss=true;titleT=0;messageT=0;notice.style.opacity=0;bossCue('enter');const key='bossMet_'+L.bossKind,story=BOSSES[L.bossKind];startTalk(run[key]?story.again:story.intro,()=>{titleT=0;messageT=0;notice.style.opacity=0;bossCardT=2;},false,{arena:true});run[key]=true;return;}
    const bossAlive=enemies.some(e=>e.type==='boss'&&!e.dead),bossOn=!!(L.arena&&flags.boss&&bossAlive);gateK=clamp(gateK+(bossOn?dt:-dt)*3,0,1);if(L.arena)sealK=clamp(sealK+(bossAlive?dt:-dt)*1.6,0,1);if(bossOn&&p.x<L.gate+6){p.x=L.gate+6;if(p.vx<0)p.vx=0;}
    enemies.forEach(e=>{if(e.dead){e.dieT=Math.max(0,e.dieT-dt);e.flash=Math.max(0,e.flash-dt);if(e.type==='boss'&&e.dieT>0&&Math.random()<dt*30)ember(e.x+Math.random()*e.w,e.y+Math.random()*e.h,1,BOSSES[e.kind].color);if(e.type==='flyer')e.y=Math.min(e.floor-e.h,e.y+300*dt);return;}
      e.flash=Math.max(0,e.flash-dt);e.swing=Math.max(0,e.swing-dt);e.hitT=Math.max(0,e.hitT-dt);const boss=e.type==='boss';if(!(boss&&(e.wind>0||e.act>0||e.rec>0)))e.cd-=dt;if(e.blockT>0)e.blockT-=dt;const el=e.elite,dx=p.x-e.x,dy=Math.abs(p.y+p.h-e.floor),ox=e.x,kind=boss?e.kind:el?'elite':e.type,frozen=e.frozen>0,dazed=e.daze>0;
      if(e.type!=='dummy'&&!codex.seen[kind]&&onScreen(e))note('seen',kind);if(e.rimeCd>0)e.rimeCd-=dt;if(frozen)e.frozen=Math.max(0,e.frozen-dt);if(dazed)e.daze=Math.max(0,e.daze-dt);if(e.brk>0)e.brk=Math.max(0,e.brk-dt);
      // 持盾狱卒转身慢：绕到背后半秒内它还转不过来
      if(!frozen&&!dazed&&e.wind<=0&&!boss&&!e.ward&&e.type!=='archer'){const want=dx<0?-1:1;if(e.type==='shield'&&want!==e.face){if(!(e.brk>0)){e.turnT=(e.turnT||0)+dt;if(e.turnT>.5){e.face=want;e.turnT=0;}}}else{e.face=want;e.turnT=0;}}
      if(e.kbT>0){e.kbT-=dt;const B=bounds(e);e.x=clamp(e.x+e.kb*dt,B[0],B[1]);if(e.kbT<=0)e.kb=0;}
      if(el&&Math.random()<dt*(lowFx?4:10))ember(e.x+e.w/2+(Math.random()-.5)*34,e.y+10+Math.random()*44,1,'#ffc46a');
      if(e.ward){if(!frozen&&!dazed)moveWard(e,dt);}
      else if(boss){if(!frozen&&!dazed&&(!L.arena||flags.boss))bossAI(e,dt);}   // 首领在登场对白前不动；冰冻、震晕期间停止行动
      else if(!frozen&&!dazed&&!e.waitingForHit&&!(e.brk>0)){
      if(FOE_AI[e.type])FOE_AI[e.type](e,dt,dx,dy);
      else{const sh=e.type==='shield',spd=(1-.1*Math.min(3,cycle))*e.trainingPace;
      // 小怪：蓄力（动作预兆 + 刃口一闪）→ 出手；不画攻击范围
      if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.swing=.22;if(e.leap){const B=bounds(e);e.x=clamp(e.x+e.face*(130+16*Math.max(0,cycle-2)),B[0],B[1]);e.leap=0;}else if(sh||(!el&&e.type==='guard'&&L.theme==='sewers')){const B=bounds(e);e.x=clamp(e.x+e.face*(sh?60:75),B[0],B[1]);}
          if(Math.abs(p.x-e.x)<(el?102:sh?82:74)&&(p.x-e.x)*e.face>-15&&dy<66)if(p.roll>0)perfectDodge(e.x+e.w/2);else hurt(Math.round((el?22:14)*L.dmgK),e.x,el&&cycle>=2,sh?'被持盾狱卒盾撞击中':el?'被精英狱卒挥砍击中':'被狱卒挥砍击中');
          if(!el&&e.type==='guard'&&L.theme==='ossuary'&&e.floor===FLOOR)waves.push({x:e.x+e.w/2,dir:e.face,life:1.1});if(el){dust(e.x+e.w/2+e.face*40,e.floor,6,0);shake=Math.max(shake,4);}if(sh){dust(e.x+e.w/2+e.face*30,e.floor,5,e.face);beep(180,.08,'square');}e.cd=(el?1.02:sh?1.35:1.12)*e.trainingPace;}}
      else if(Math.abs(dx)<(el?130:sh?114:L.theme==='sewers'?164:110)&&dy<90&&e.cd<=0){const leap=cycle>=2&&e.type==='guard'&&!sh&&!el;e.wind=e.wt=(leap?.62:el?.46:sh?.5:.36)*spd;e.leap=leap?1:0;}
      else if(e.hitT<=0&&Math.abs(dx)<650/e.trainingPace/e.trainingPace&&Math.abs(dx)>55){const B=bounds(e);e.x=clamp(e.x+e.face*(el?84:sh?50:66)*dt,B[0],B[1]);}}}
      // 刀砍中：积一格魂火。持盾狱卒正面挡下横斩和上挑——重劈（连砍第三下）或钟锤能破防，下劈从头顶砍不挡
      if(SA&&!p.hit.has(e)&&!bossShielded(e)&&inArea(SA,e.x,e.y,e.x+e.w,e.y+e.h)){p.hit.add(e);const heavy=p.slash==='side'&&p.combo===0,side=p.x+p.w/2<e.x+e.w/2?1:-1,dmg=p.damage*(heavy?(relics.tassel?1.89:1.35):1)*(relics.hunter&&p.hp/p.max>.7?1.3:1),hx=clamp(SA.x,e.x+4,e.x+e.w-4),hy=clamp(SA.y,e.y+6,e.y+e.h-6);
        if((p.slash!=='down'||p.ground)&&blocks(e,side,0)){if(heavy||p.char==='bell'){e.brk=1.4;e.wind=0;e.swing=0;clang(hx,hy);fx.push({k:'ring',x:hx,y:hy,life:.3,max:.3,r:46});pop(e.x+e.w/2,e.y-24,'破防','#ffe2a8',true);hitEnemy(e,dmg*.6,side,true,hx,hy,null,p.char==='bell'?'hammer':'blade');}else{clang(hx,hy,e.face);e.blockT=.25;p.vx=-side*230;hitstop=.04;if(!run.shieldTip){run.shieldTip=true;say('盾挡住了 · 绕到背后、从上面下劈，或者用重击破防',2.8);}}}
        else{p.soul=Math.min(3,p.soul+1);hudKey='';if(p.soul===3&&!run.soulTip){run.soulTip=true;say('魂火已满 · '+(coarse()?'点右边的技能键':'按 '+K('skill1')+' / '+K('skill2')+' / '+K('skill3')+' 放技能'),2.5);}if(p.slash==='down'&&!p.ground&&!p.pogo){p.pogo=true;p.vy=-470;p.jumps=1;}if(p.slash==='side')p.kickX=-p.atkFace*(p.char==='bell'?40:70);   // 砍中时自己被往后推一点（空洞骑士的刀反冲）
          borneStrike(e,heavy);
          hitEnemy(e,counterDamage(dmg,e,hx,hy),p.slash==='side'?p.atkFace:0,heavy,hx,hy,null,p.char==='bell'?'hammer':'blade');}}
      e.walk+=Math.abs(e.x-ox)*.12;
    });
    touchEnemies();
    // 飞行物：箭、典狱长的魂火（会追人）、溺灯的腐潮弹（抛物线，落地留一滩腐水）、灯蛾（慢慢飘过来）；刀光都能砍掉
    shots.forEach(s=>{
      if(s.k==='archerArrow'&&arrowBlocked(s.x,s.y,s.vx*dt,s.vy*dt)){s.life=0;return;}
      if(s.home){const tx=p.x+p.w/2-s.x,ty=p.y+p.h/2-s.y,d=Math.hypot(tx,ty)||1,k=Math.min(1,dt*1.8*s.home),sp=s.sp||200;s.vx+=(tx/d*sp-s.vx)*k;s.vy+=(ty/d*sp-s.vy)*k;}if(s.g)s.vy+=s.g*dt;s.x+=s.vx*dt;s.y+=(s.vy||0)*dt;s.life-=dt;s.t=(s.t||0)+dt;
      if(SA&&inArea(SA,s.x-10,s.y-(s.k&&s.k!=='archerArrow'?9:2),s.x+10,s.y+(s.k&&s.k!=='archerArrow'?9:2))){s.life=0;cutShot(s);return;}
      if(dodging()&&Math.abs(s.x-p.x-13)<23&&s.y>p.y-5&&s.y<p.y+p.h)perfectDodge(s.x);if(!dodging()&&Math.abs(s.x-p.x-13)<(s.k==='moth'?19:23)&&s.y>p.y-5&&s.y<p.y+p.h){hurt(s.d||12,s.x,false,s.k==='archerArrow'?'被骸骨弓手的箭射中':s.k==='bolt'?'被弩箭射中':s.k==='flame'?'被魂火击中':s.k==='glob'?'被腐潮弹击中':s.k==='wisp'?'被灵火击中':s.k==='moth'?'被灯蛾扑中':'被箭射中');s.life=0;if(s.k==='glob')splash(s.x,s.y);return;}
      if(s.g&&s.vy>0&&s.y>=FLOOR-6){s.life=0;if(s.fire)ember(s.x,FLOOR-6,8,'#ffb347');else splash(s.x,FLOOR-4);if(!inGap(s.x))hazards.push({k:'pool',x:s.x,w:56,life:s.pool||2.2,max:s.pool||2.2,d:Math.round(10*L.dmgK),fire:!!s.fire});}});
    {let n=0;for(let i=0;i<shots.length;i++){const o=shots[i];if(o.life>0&&o.x>0&&o.x<WORLD&&o.y<FLOOR+200)shots[n++]=o;else shotsPool.release(o);}shots.length=n;}updateThrown(dt);
    // 地面冲击波（默认）、旗手的风（矮，跳过去）、典狱长的钟声（高，只能翻滚穿过）
    waves.forEach(w=>{w.x+=w.dir*(w.v||380)*dt;w.life-=dt;w.t=(w.t||0)+dt;if(!w.k&&Math.random()<dt*14)burst(w.x,FLOOR-4,'#cdb58e',1);if(p.inv<=0&&Math.abs(w.x-p.x-p.w/2)<(w.k?26:20)&&p.y+p.h>FLOOR-(w.h||30)){hurt(Math.round((w.d||18)*L.dmgK),w.x,false,w.k==='gust'?'被风卷到':w.k==='toll'?'被钟声击中':'被冲击波击中');if(w.push)p.vx=w.dir*w.push;w.life=0;}});waves=waves.filter(w=>w.life>0&&w.x>0&&w.x<WORLD);
    // 首领留下的机关：落石先往下掉灰、灵枪先冒紫烟——这些就是提示
    hazards.forEach(h=>{const pc=p.x+p.w/2;if(h.delay>0){h.delay-=dt;if(h.k==='rock'&&Math.random()<dt*24)emit_particles(h.x+(Math.random()-.5)*18,38,(Math.random()-.5)*10,40+Math.random()*80,.7,.7,'#a39c8e',1.4+Math.random()*2,1,undefined,undefined,undefined,undefined);else if(h.k==='spear'&&Math.random()<dt*30)emit_particles(h.x+(Math.random()-.5)*20,FLOOR-2,(Math.random()-.5)*16,-30-Math.random()*50,.5,.5,h.warm?'#ffc890':'#cfa8ff',1.5+Math.random()*2,-.1,true,undefined,undefined,undefined);return;}
      h.life-=dt;h.t=(h.t||0)+dt;
      if(h.k==='rock'){h.vy+=1500*dt;h.y+=h.vy*dt;h.r+=dt*6;if(!h.hit&&p.inv<=0&&Math.abs(h.x-pc)<20&&h.y+12>p.y&&h.y-12<p.y+p.h){h.hit=true;hurt(h.d,h.x,false,'被落石砸中');}if(h.y>=FLOOR-12){h.life=0;burst(h.x,FLOOR-8,'#8f887b',10);dust(h.x,FLOOR,5,0);beep(150,.06,'square');}}
      else if(h.k==='pool'){if(p.inv<=0&&Math.abs(pc-h.x)<h.w/2-4&&p.y+p.h>FLOOR-6){burst(pc,FLOOR-4,h.fire?'#ffb347':'#9be36a',8);hurt(h.d,h.x,false,h.fire?'被炉火烫到':'踩进了腐水');}}
      else if(h.k==='spear'){if(!h.up){h.up=true;burst(h.x,FLOOR-10,h.warm?'#ffd0a0':'#d8b3ff',8);beep(520,.06,'triangle');}if(!h.hit&&h.t<.3&&p.inv<=0&&Math.abs(pc-h.x)<p.w/2+14&&p.y+p.h>FLOOR-100){h.hit=true;hurt(h.d,h.x,false,'被灵枪刺中');}}});
    hazards=hazards.filter(h=>h.life>0);
    // 得到的东西画成图飞进主角怀里
    loot.forEach(o=>{o.t+=dt;if(o.t<.45){o.vy+=700*dt;o.vx*=Math.pow(.2,dt);}else{const tx=p.x+p.w/2-o.x,ty=p.y+18-o.y,d=Math.hypot(tx,ty)||1,sp=380+o.t*700;o.vx+=(tx/d*sp-o.vx)*Math.min(1,dt*8);o.vy+=(ty/d*sp-o.vy)*Math.min(1,dt*8);if(d<16){o.t=-1;burst(p.x+p.w/2,p.y+20,'#fff1c2',8);beep(1180,.06,'sine');}}o.x+=o.vx*dt;o.y+=o.vy*dt;});loot=loot.filter(o=>o.t>=0&&o.t<4);
    // 敌人散出的余烬：先四散，再飞向主角
    let got=false;orbs.forEach(o=>{o.t+=dt;if(o.t<.35){o.vx*=Math.pow(.03,dt);o.vy+=420*dt;}else{const dx=p.x+13-o.x,dy=p.y+22-o.y,d=Math.hypot(dx,dy)||1,sp=500+o.t*900;o.vx+=(dx/d*sp-o.vx)*Math.min(1,dt*7);o.vy+=(dy/d*sp-o.vy)*Math.min(1,dt*7);if(d<14){o.t=-1;got=true;}}o.x+=o.vx*dt;o.y+=o.vy*dt;});orbs=orbs.filter(o=>o.t>=0&&o.t<5);if(got)beep(920,.04,'sine');
    const traveler=nearbyWayfarer();
    const kind=nearSecretDoor()?'secret':traveler?'wayfarer':nearShadeHook()?(keepsakes.shade&&!run.found?.shadeHome?'returnShade':'shadeHook'):nearFire()?'fire':nearShop()?'shop':nearNpc()?'npc':nearLore()?'lore':nearMapStand()?(hasMap()?'mapOwned':'mapStand'):nearbyChest()?'chest':'';
    if(kind!==nearKind){nearKind=kind;nearChest=!!kind;chestBtn.hidden=!kind;chestBtn.textContent={secret:'进暗门',wayfarer:'交谈',shadeHook:'看灯钩',returnShade:'挂灯罩',fire:'休息',shop:'商店',npc:'交谈',mapStand:'购图',mapOwned:'看图',lore:'查看'}[kind]||'开箱';}
    if(kind&&messageT<.2){const t=coarse(),E=K('interact');say({wayfarer:traveler?(traveler.name+' · '+(t?'点「交谈」':'按 '+E+' 交谈')):'',shadeHook:t?'点「看灯钩」':'矮灯钩 · 按 '+E+' 查看',returnShade:t?'点「挂灯罩」归还阿苓的灯罩':'阿苓的矮钩 · 按 '+E+' 挂回灯罩',secret:t?'点「进暗门」进入墙后的侧室':'按 '+E+' 进暗门',fire:t?'篝火 · 点「休息」恢复状态':'篝火 · 按 '+E+' 休息（每站一次）',shop:t?'烛叟 · 点「商店」':'烛叟 · 按 '+E+' 交谈、交易',npc:t?'守钟人 · 点「交谈」':'守钟人 · 按 '+E+' 交谈',mapStand:'路图匣 · '+(t?'点「购图」':'按 '+E+' 购图')+'（'+mapPrice()+' 余烬）',mapOwned:'路图匣 · '+(t?'点「看图」':'按 '+E)+' 查看全层路图',lore:t?'有什么东西在发光 · 点「查看」':'有什么东西在发光 · 按 '+E+' 查看',chest:t?'铜色宝箱 · 点「开箱」':'铜色宝箱 · 按 '+E+' 打开'}[kind],.3);}
    if(L.seal){if(p.x>L.seal+10){if(enemies.some(e=>e.type==='boss'&&!e.dead)){p.x=L.seal;say('铁闸紧闭 · 先击败首领',2);}else if(p.ground){nextStage();return;}}}
    else if(L.wicks&&run.doorLift<1){if(p.x+p.w>L.exit-10){p.x=L.exit-10-p.w;p.vx=Math.min(0,p.vx);}}
    else if(p.x+p.w/2>L.exit+20&&p.ground){nextStage();return;}
    // 镜头：首领战时框住铁闸与封印之间的场地
    const worldEnd=Math.max(0,WORLD-W);
    const lo=bossOn?clamp(L.gate-40,0,worldEnd):0;
    const hi=bossOn?clamp(L.seal+130-W,lo,worldEnd):worldEnd;
    // Turning and aiming stay inside the same composition. Only crossing its margins pans the view.
    const screenX=p.x+p.w/2-cam;
    const targetX=clamp(cam+screenX-clamp(screenX,W*.36,W*.56),lo,hi);
    cam=clamp(cam+(targetX-cam)*(1-Math.exp(-dt*9)),lo,hi);
    if(bossCardT>0){bossCardT=Math.max(0,bossCardT-dt);notice.style.opacity=0;}markSeen();
    if(p.roll>0||p.dash>0){p.aimTarget=null;p.aimReady=false;}
    else if(p.bowDraw>0)aimAttack('side',p.combo,p.face);
    else if(p.attack>0)chooseAim(p.slash,p.combo,p.face);
    else chooseAim(attackDirection(D),nextCombo(),p.face);
    if(state==='play')run.time=(run.time||0)+rdt;noteBand();syncHud();
  }

  // ================= 画面 =================
