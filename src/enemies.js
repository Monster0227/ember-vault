  function startAct(e,t){e.act=e.at=t;e.struck=false;}
  function recover(e,r,cd){e.rec=e.rt=r;e.cd=Math.max(1.2,cd==null?1.2:cd);}
  function overlapP(x0,y0,x1,y1){return p.x+p.w>Math.min(x0,x1)&&p.x<Math.max(x0,x1)&&p.y+p.h>y0&&p.y<y1;}
  // 极限闪避（参考死亡细胞）：翻滚刚开始的 0.15 秒里被攻击擦过——时间放慢、白圈一闪、补一格魂火（每次翻滚一次）
  let slowMo=0;
  function dodging(){return p.roll>0&&p.roll>=ROLL-FEEL.dodge;}
  function perfectDodge(x){if(p.perfect||p.roll<ROLL-.15||state!=='play')return;p.perfect=true;p.counter=COUNTER_TIME;if(trial)trial.dodges++;slowMo=.45;p.soul=Math.min(3,p.soul+1);hudKey='';fx.push({k:'ring',x:p.x+13,y:p.y+26,life:.45,max:.45,r:70},{k:'star',x:p.x+13,y:p.y+20,a:0,life:.16,max:.16,r:30});pop(p.x+13,p.y-14,'闪避','#cfefff',true);beep(1180,.18,'sine',.03);beep(1770,.25,'sine',.02);if(!run.dodgeTip){run.dodgeTip=true;say('极限闪避 · 光环消失前，下一次普攻命中造成 1.5 倍伤害',2.6);}}  function strike(e,x0,y0,x1,y1,d){if(e.struck||state!=='play'||!overlapP(x0,y0,x1,y1))return false;if(p.inv>0||dodging()){perfectDodge(e.x+e.w/2);return false;}e.struck=true;hurt(Math.round(d*L.dmgK),e.x+e.w/2,d>=28,'被'+((e.kind&&BOSSES[e.kind]&&BOSSES[e.kind].name)||'首领')+'击中');return true;}
  function bossWalk(e,dir,sp,dt){const B=bounds(e);e.x=clamp(e.x+dir*sp*dt,B[0],B[1]);}
  function rocks(n){for(let i=0;i<n;i++)hazards.push({k:'rock',x:L.gate+70+Math.random()*(L.seal-L.gate-140),y:36,vy:0,delay:.5+Math.random()*.7,life:3,r:Math.random()*TAU,s:.8+Math.random()*.5,d:Math.round(14*L.dmgK)});}
  function spear(x,delay){if(x>L.gate+16&&x<L.seal-16)hazards.push({k:'spear',x:x,delay:delay,life:.55,max:.55,d:Math.round(18*L.dmgK)});}
  // 守锁兽甩锁链：锁头从身后高处抡过头顶，砸到身前地面
  function lashHead(e){const f=e.face,ax=e.x+e.w/2+f*80,ay=FLOOR-30,k=e.wind>0?0:e.act>0&&e.at?1-e.act/e.at:1,th=-2.5+2.7*(1-Math.pow(1-k,2));return[ax+f*Math.cos(th)*190,Math.min(FLOOR-14,ay+Math.sin(th)*190)];}
  function splash(x,y){for(let i=0;i<12;i++){const a=-Math.PI*Math.random(),v=80+Math.random()*160;emit_particles(x,y,Math.cos(a)*v,Math.sin(a)*v,.35+Math.random()*.3,.6,i%2?'#b8f08a':'#6fb84a',2+Math.random()*2.5,1,undefined,undefined,undefined,undefined);}beep(200,.08,'sine');}
  // 刀光砍中飞来的东西：箭被砍断；典狱长的魂火被放走，还你一格魂火
  function cutShot(s){if(s.k==='flame'){p.soul=Math.min(3,p.soul+1);hudKey='';burst(s.x,s.y,'#bff5ea',14);ember(s.x,s.y,8,'#8be1ce');fx.push({k:'ring',x:s.x,y:s.y,life:.3,max:.3,r:30});beep(980,.12,'sine');beep(1470,.18,'sine');}
    else if(s.k==='moth'){burst(s.x,s.y,'#cfffb0',10);beep(760,.06,'triangle');}else if(s.k==='glob')splash(s.x,s.y);else{burst(s.x,s.y,'#ffe6b0',6);beep(700,.05);}}
  const BOSS_AI={
    // 守锁兽：冲撞（撞墙会晕、震落碎石）、人立砸地、甩锁链；二阶段连撞两次，砸地带冲击波
    lock:{roar:1.1,
      idle(e,dt,dist){if(dist>190)bossWalk(e,e.face,e.rage?112:84,dt);},
      choose(e,dist){if((e.phase>=1||cycle>=3)&&(e.summonCd||0)<=0){begin(e,'summon',.65);e.summonCd=7;return;}if(dist<160)begin(e,'slam',e.rage?.42:.55);else if(dist<340&&Math.random()<.62)begin(e,'lash',e.rage?.48:.62);else{begin(e,'charge',e.rage?.5:.72);e.combo=e.rage?2:1;}},
      tick(e,dt){const ec=e.x+e.w/2;if(e.move==='charge'&&Math.random()<dt*22){emit_particles(ec-e.face*(18+Math.random()*16),e.y-4,(Math.random()-.5)*30,-70-Math.random()*50,.7,.7,'#e4ebee',3+Math.random()*4,-.12,undefined,undefined,undefined,true);if(Math.random()<.35)dust(ec+e.face*44,FLOOR,2,-e.face);}},
      release(e){const f=e.face,ec=e.x+e.w/2;
        if(e.move==='summon'){for(let i=0;i<2;i++)enemies.push(enemy(clamp(ec+(i?100:-120),L.gate+20,L.seal-70),FLOOR,'crawler'));say('守锁兽召来了爬虫',1.4);recover(e,.55,1.4);return;}
        if(e.move==='slam'){strike(e,ec,FLOOR-110,ec+f*156,FLOOR,28);dust(ec+f*70,FLOOR,14,0);burst(ec+f*80,FLOOR-6,'#c9a865',10);punchShake(4);beep(66,.32,'sawtooth');if(e.rage){waves.push({x:ec-20,dir:-1,life:1.8},{x:ec+20,dir:1,life:1.8});bellRing=Math.max(bellRing,.6);}recover(e,.62,e.rage?.65:.95);}
        else if(e.move==='lash'){startAct(e,.38);beep(240,.18,'sawtooth');}
        else{startAct(e,1.9);e.vx=f*(e.rage?650:560);beep(90,.4,'sawtooth');}},
      active(e,dt){const f=e.face;
        if(e.move==='lash'){const h=lashHead(e);strike(e,h[0]-20,h[1]-20,h[0]+20,h[1]+20,24);if(e.act<=.07&&!e.slapped){e.slapped=true;dust(h[0],FLOOR,9,0);burst(h[0],FLOOR-8,'#c9a865',8);shake=Math.max(shake,5);beep(80,.2,'square');if(e.rage)waves.push({x:h[0],dir:f,life:1.2});}return;}
        const B=bounds(e);e.x+=e.vx*dt;if(Math.random()<dt*30)dust(e.x+e.w/2-f*44,FLOOR,1,-f);strike(e,e.x+4,e.y+8,e.x+e.w-4,FLOOR,22);
        if(e.x<=B[0]||e.x>=B[1]){e.x=clamp(e.x,B[0],B[1]);e.act=0;e.vx=0;const wx=f>0?e.x+e.w+10:e.x-10;shake=Math.max(shake,13);hitstop=Math.max(hitstop,.06);burst(wx,FLOOR-40,'#ffd08a',18);dust(wx,FLOOR,12,-f);beep(55,.45,'square');rocks(e.rage?5:3);
          if(--e.combo>0){e.face=-f;begin(e,'charge',.42);}else{e.stun=true;recover(e,e.rage?.95:1.35,.5);}}},
      finish(e){if(e.move==='lash')recover(e,.5,e.rage?.7:1);else recover(e,.45,.8);}},
    // 溺灯：浮在水面保持距离；灯门一开喷出抛物线腐潮弹（落地留腐水）；触须横扫；沉进水里追到你脚下再冒出；二阶段放灯蛾
    brood:{roar:1,
      idle(e,dt,dist){const pc=p.x+p.w/2,ec=e.x+e.w/2,want=pc+(ec>pc?1:-1)*230;if(Math.abs(want-ec)>24)bossWalk(e,want>ec?1:-1,e.rage?96:70,dt);
        if(e.spellCd<=0){begin(e,'dive',.5);e.spellCd=e.rage?3.8:5.4;}else if(e.rage&&(e.mothCd-=dt)<=0){begin(e,'moths',.5);e.mothCd=6.2;}},
      choose(e,dist){if((e.phase>=1||cycle>=3)&&(e.zoneCd||0)<=0){begin(e,'zones',.7);e.zoneCd=7.5;return;}if(dist<180)begin(e,'sweep',e.rage?.42:.52);else begin(e,'spit',e.rage?.52:.7);},
      tick(e,dt){if(e.move==='dive')e.under=Math.min(1,e.under+dt/e.wt);else if(e.move==='spit'&&Math.random()<dt*20)emit_particles(e.x+e.w/2+e.face*20+(Math.random()-.5)*20,e.y+40,(Math.random()-.5)*30,-30-Math.random()*40,.5,.5,'#cfffb0',1.5+Math.random()*2,-.2,true,undefined,undefined,undefined);},
      release(e){const f=e.face,ec=e.x+e.w/2,pc=p.x+p.w/2;
        if(e.move==='zones'){hazards.push({k:'pool',x:L.gate+180,w:240,life:3.4,max:3.4,d:Math.round(10*L.dmgK)},{k:'pool',x:L.seal-180,w:240,life:3.4,max:3.4,d:Math.round(10*L.dmgK)});say('左右是腐水，站到中间',1.6);recover(e,.6,1.5);return;}
        if(e.move==='spit'){const n=e.rage?5:3;for(let i=0;i<n;i++){const o=i-(n-1)/2,sx=ec+f*24,sy=e.y+44,tx=clamp(pc+o*74,L.gate+20,L.seal-20),T=.8+Math.abs(o)*.07,g=780;emit_shots('glob',sx,sy,(tx-sx)/T,(FLOOR-8-sy)/T-.5*g*T,g,3,Math.round(13*L.dmgK),e.rage?3:2.2,undefined,undefined,undefined,undefined,undefined,undefined);}burst(ec+f*24,e.y+44,'#b8f08a',12);beep(170,.3,'sawtooth');recover(e,.55,e.rage?.85:1.2);}
        else if(e.move==='sweep'){startAct(e,.32);beep(130,.2,'sawtooth');}
        else if(e.move==='moths'){for(let i=0;i<3;i++)emit_shots('moth',ec+(i-1)*30,e.y+30,(i-1)*70,-90,undefined,7,Math.round(10*L.dmgK),undefined,1,100,undefined,undefined,undefined,undefined);beep(900,.2,'sine');recover(e,.45,.6);}
        else{startAct(e,1.3);e.under=1;}},
      active(e,dt){const f=e.face,ec=e.x+e.w/2,pc=p.x+p.w/2;
        if(e.move==='sweep'){strike(e,ec,FLOOR-64,ec+f*215,FLOOR,22);return;}
        if(e.act>.42)bossWalk(e,pc>ec?1:-1,Math.min(300,Math.abs(pc-ec)*4),dt);   // 在水下追到你脚下：跟着气泡走；气泡停下的那一下就是该躲的时候
        if(Math.random()<dt*28)emit_particles(ec+(Math.random()-.5)*46,FLOOR-2,(Math.random()-.5)*20,-40-Math.random()*60,.5,.5,'#cfffb0',1.5+Math.random()*2.5,-.2,true,undefined,undefined,undefined);},
      finish(e){const ec=e.x+e.w/2;
        if(e.move==='dive'){e.surfacing=true;e.struck=false;strike(e,ec-58,FLOOR-180,ec+58,FLOOR,24);for(let i=0;i<34;i++){const a=-Math.PI/2+(Math.random()-.5)*1.4,v=160+Math.random()*320;emit_particles(ec+(Math.random()-.5)*50,FLOOR-4,Math.cos(a)*v,Math.sin(a)*v,.5+Math.random()*.4,.9,i%3?'#7fbf5a':'#d8ffb0',2+Math.random()*3,1,undefined,undefined,undefined,undefined);}shake=Math.max(shake,8);beep(90,.4,'sawtooth');recover(e,.85,.7);}
        else recover(e,.55,.9);}},
    // 无名旗手：收枪突刺、立旗召出一路灵枪、挥旗卷起贴地的风、近身横扫；二阶段跃起从头顶坠下
    standard:{roar:1,
      idle(e,dt,dist){if(dist>190)bossWalk(e,e.face,e.rage?124:96,dt);else if(dist<70)bossWalk(e,-e.face,80,dt);
        if(e.spellCd<=0&&dist<580){begin(e,'plant',e.rage?.5:.68);e.spellCd=e.rage?4.4:5.8;}},
      choose(e,dist){if((e.phase>=1||cycle>=3)&&(e.weakCd||0)<=0){begin(e,'expose',.6);e.weakCd=6.5;return;}if(e.rage&&dist>120&&Math.random()<.5)begin(e,'leap',.36);else if(dist<140)begin(e,'sweep',e.rage?.32:.4);else if(dist<460&&Math.random()<.7)begin(e,'thrust',e.rage?.38:.48);else begin(e,'gust',e.rage?.42:.55);},
      tick(e,dt){if(e.move==='plant'&&Math.random()<dt*24)emit_particles(e.x+e.w/2+(Math.random()-.5)*30,e.y-40+Math.random()*30,(Math.random()-.5)*20,-40-Math.random()*30,.6,.6,'#d8b3ff',1.5+Math.random()*2,-.15,true,undefined,undefined,undefined);},
      release(e){const f=e.face,ec=e.x+e.w/2;
        if(e.move==='expose'){e.weak=1.5;say('旗帜露出破绽，打高处那一点',1.6);fx.push({k:'ring',x:ec,y:e.y+16,life:.4,max:.4,r:40});recover(e,.4,1.3);return;}
        if(e.move==='sweep'){startAct(e,.24);beep(260,.12,'sawtooth');}
        else if(e.move==='thrust'){startAct(e,.34);e.vx=f*860;beep(300,.18,'sawtooth');}
        else if(e.move==='gust'){waves.push({x:ec+f*40,dir:f,life:1.8,k:'gust',h:46,v:300,d:16,push:300});beep(180,.35,'triangle');recover(e,.5,e.rage?.7:1);}
        else if(e.move==='plant'){for(let i=1;i<=6;i++){spear(ec+f*(48+i*92),.22+i*.17);if(e.rage&&i<=4)spear(ec-f*(48+i*92),.22+i*.17);}dust(ec+f*34,FLOOR,10,0);shake=Math.max(shake,6);beep(100,.4,'square');recover(e,1.25,.8);}
        else{startAct(e,1.1);beep(200,.2,'triangle');}},
      active(e,dt){const f=e.face,ec=e.x+e.w/2,B=bounds(e);
        if(e.move==='sweep'){strike(e,ec,FLOOR-96,ec+f*145,FLOOR-10,24);return;}
        if(e.move==='thrust'){e.x=clamp(e.x+e.vx*dt,B[0],B[1]);e.vx*=Math.pow(.05,dt);if(!strike(e,ec+f*(e.w/2+30),FLOOR-84,ec+f*(e.w/2+120),FLOOR-30,24))strike(e,e.x,e.y,e.x+e.w,FLOOR,18);return;}
        // 跃击：跳起 → 悬在你头顶 → 连人带枪坠下，落地震出冲击波
        const el=e.at-e.act,pc=p.x+p.w/2;
        if(el<.34){e.lift=260*Math.sin(el/.34*Math.PI/2);e.x=clamp(e.x+(pc-ec)*Math.min(1,dt*4),B[0],B[1]);}
        else if(el<.6){e.lift=260;e.x=clamp(e.x+(pc-ec)*Math.min(1,dt*2.5),B[0],B[1]);}
        else if(e.lift>0){e.lift=Math.max(0,e.lift-dt*1500);if(!e.lift){strike(e,ec-72,FLOOR-130,ec+72,FLOOR,26);dust(ec,FLOOR,16,0);shake=Math.max(shake,11);beep(60,.45,'square');waves.push({x:ec-24,dir:-1,life:1.4},{x:ec+24,dir:1,life:1.4});}}
        e.y=e.floor-e.h-e.lift;},
      finish(e){e.lift=0;e.y=e.floor-e.h;if(e.move==='leap')recover(e,.7,.8);else if(e.move==='thrust')recover(e,.55,e.rage?.7:.95);else recover(e,.45,.85);}},
    // 沉钟典狱长：举锤砸地（二阶段带两道冲击波）、高举魂灯放出魂火、魂灯横扫；二阶段敲响头顶的钟，钟声只能翻滚穿过
    warden:{roar:.9,
      idle(e,dt,dist){if(dist>150)bossWalk(e,e.face,e.rage?110:82,dt);
        if(e.spellCd<=0&&dist>130&&dist<600){begin(e,'lantern',.72);e.spellCd=e.rage?2.8:4;}
        else if(e.rage&&(e.tollCd-=dt)<=0&&dist<680){begin(e,'toll',.5);e.tollCd=5.2;}},
      choose(e,dist){if((e.phase>=2||cycle>=3)&&(e.chaseCd||0)<=0){begin(e,'chase',.62);e.chaseCd=6;return;}if(dist<155)begin(e,'slam',e.rage?.42:.55);else if(dist<280)begin(e,'sweep',.48);else begin(e,'slam',.78);},
      tick(e,dt){if(e.move==='lantern'&&Math.random()<dt*26)emit_particles(e.x+e.w/2-e.face*14+(Math.random()-.5)*26,e.y+4+Math.random()*20,(Math.random()-.5)*30,-30-Math.random()*40,.5,.5,'#bff5ea',1.4+Math.random()*2,-.2,true,undefined,undefined,undefined);},
      release(e){const f=e.face,ec=e.x+e.w/2,pc=p.x+p.w/2;
        if(e.move==='chase'){startAct(e,1.15);say('他贴上来了，往旁边走',1.2);beep(90,.2,'sawtooth');return;}
        if(e.move==='slam'){strike(e,ec,FLOOR-120,ec+f*152,FLOOR,28);dust(ec+f*80,FLOOR,12,0);burst(ec+f*90,FLOOR-8,'#e6a575',12);punchShake(4);beep(120,.35,'square');if(e.rage){waves.push({x:ec-12,dir:-1,life:1.8},{x:ec+12,dir:1,life:1.8});bellRing=Math.max(bellRing,.8);}recover(e,.5,e.rage?.8:.95);}
        else if(e.move==='sweep'){startAct(e,.3);beep(220,.15,'sawtooth');}
        else if(e.move==='lantern'){e.spell=false;const bx=ec+f*10,by=e.y+40,ang=Math.atan2(p.y+22-by,pc-bx);(e.rage?[-.2,0,.2]:[0]).forEach(v=>emit_shots('flame',bx,by,Math.cos(ang+v)*260,Math.sin(ang+v)*260,undefined,3,Math.round(13*L.dmgK),undefined,e.rage?.5:0,260,true,'#8be1ce',undefined,undefined));burst(bx,by,'#bff5ea',12);beep(180,.25,'sawtooth');recover(e,.45,1.1);}
        else{waves.push({x:ec-24,dir:-1,life:2,k:'toll',h:150,v:330,d:20},{x:ec+24,dir:1,life:2,k:'toll',h:150,v:330,d:20});bellRing=1.6;shake=Math.max(shake,9);beep(98,.9,'triangle');beep(196,.7,'sine');recover(e,.7,.8);}},
      active(e,dt){if(e.move==='chase'){const pc=p.x+p.w/2,ec=e.x+e.w/2;e.face=pc<ec?-1:1;bossWalk(e,e.face,280,dt);strike(e,e.x-6,e.y,e.x+e.w+6,e.y+e.h,20);return;}const f=e.face,ec=e.x+e.w/2;strike(e,ec+f*20,FLOOR-112,ec+f*175,FLOOR-36,22);},
      finish(e){recover(e,.5,.9);}}};
  // 二阶段的身上特效：守锁兽冒蒸汽和火星、溺灯漏出绿火、旗手的旗燃起灵火、典狱长的魂灯漏光
  function rageFx(e){const ec=e.x+e.w/2,f=e.face,k=e.kind;
    if(k==='lock'){if(Math.random()<.5)emit_particles(ec-f*(18+Math.random()*16),e.y-4,(Math.random()-.5)*20,-50-Math.random()*40,.7,.7,'#e4ebee',3+Math.random()*3,-.12,undefined,undefined,undefined,true);else ember(ec+f*36,e.y+46,1,'#ff9a3a');}
    else if(k==='brood')ember(ec+(Math.random()-.5)*60,e.y+30+Math.random()*40,1,'#b8f08a');
    else if(k==='standard')ember(ec-f*(20+Math.random()*40),e.y-30-Math.random()*50,1,'#d8b3ff');
    else ember(ec-f*20+(Math.random()-.5)*20,e.y+60+Math.random()*20,1,Math.random()<.5?'#8be1ce':'#ff9a50');}
  const PHASE_LINE={lock:['','锁链崩开 · 它会召来爬虫','铜壳裂开，碎石不停往下落'],brood:['','水面分成左右两区，站到中间','灯蛾成群扑出来'],standard:['','旗帜露出破绽，打高处那一点','他跃起来，从头顶砸下'],warden:['','魂灯烧得更旺','他贴上来追，逼你走位']};
  // Each trial phase starts with the keeper's signature move. Its normal
  // distance-based AI takes over once the opening resolves.
  const trialMoves={
    lock:['charge','lash','summon'],brood:['spit','zones','moths'],
    standard:['plant','gust','leap'],warden:['lantern','toll','chase']
  };
  function startSignature(e){
    const phase=e.phase||0;
    if(!trial||e.signature===phase||e.cd>0)return false;
    const move=trialMoves[e.kind][phase];e.signature=phase;
    if(move==='charge')e.combo=1;
    if(move==='plant'||move==='lantern')e.spellCd=4.2;
    if(move==='toll')e.tollCd=5.2;
    if(move==='chase')e.chaseCd=6;
    if(move==='summon')e.summonCd=7;
    if(move==='zones')e.zoneCd=7.5;
    if(move==='moths')e.mothCd=6.2;
    begin(e,move,phase===2?.58:.7);return true;
  }
  function bossAI(e,dt){const A=BOSS_AI[e.kind],pc=p.x+p.w/2,ec=e.x+e.w/2,dist=Math.abs(pc-ec);
    if(e.surfacing){e.under=Math.max(0,e.under-dt/.3);if(!e.under)e.surfacing=false;}
    if(e.phaseInv>0)e.phaseInv=Math.max(0,e.phaseInv-dt);
    if(e.weak>0)e.weak=Math.max(0,e.weak-dt);
    if(e.summonCd>0)e.summonCd-=dt;if(e.zoneCd>0)e.zoneCd-=dt;if(e.weakCd>0)e.weakCd-=dt;if(e.chaseCd>0)e.chaseCd-=dt;
    if(e.rage&&Math.random()<dt*(lowFx?6:14))rageFx(e);
    const ph=e.hp<=e.max*.33?2:e.hp<=e.max*.66?1:0;
    if((e.phase||0)<ph&&!(trial&&(e.wind>0||e.act>0))){if(p.attack>0&&!trial)return;e.phase=ph;e.rage=ph>=1;e.phase3=ph>=2;e.phaseInv=1.5;e.move='';e.wind=e.act=0;e.vx=0;e.spell=false;e.stun=false;if(e.lift){e.lift=0;e.y=e.floor-e.h;}if(e.under)e.surfacing=true;e.roar=true;recover(e,1.5,1.2);if(trial)e.cd=.14;punchShake(6);flashT=Math.max(flashT,.22);bellRing=Math.max(bellRing,1.4);burst(ec,e.y+30,BOSSES[e.kind].color,26);bossCue('rage');say((PHASE_LINE[e.kind]||[])[ph]||BOSSES[e.kind].rage,2.6);saveRun();return;}
    e.spellCd-=dt;
    if(e.wind>0){e.wind-=dt;if(A.tick)A.tick(e,dt);if(e.wind<=0){e.wind=0;A.release(e);}return;}
    if(e.act>0){e.act-=dt;A.active(e,dt);if(e.act<=0&&e.wind<=0&&e.rec<=0){e.act=0;A.finish(e);}return;}
    if(e.rec>0){e.rec-=dt;if(e.rec<=0){e.stun=false;e.roar=false;}return;}
    e.move='';e.face=pc<ec?-1:1;if(startSignature(e))return;A.idle(e,dt,dist);if(e.move)return;if(e.cd<=0)A.choose(e,dist);}
  // ---- 新敌人的行动：飞蝠俯冲、骨巫施法和闪现、投弹手抛罐。出手前只有动作预兆（扬翅后仰、举杖聚光、手臂后摆），不画警示 ----
  const bossShielded=e=>e.type==='boss'&&((L.arena&&!flags.boss)||e.under>.5||e.phaseInv>0);
  const onScreen=e=>e.x+e.w>cam&&e.x<cam+W;
  function castFoe(e){const ex=e.x+e.w/2+e.face*14,ey=e.y+2;
    if(e.cast===1){for(let i=0;i<3;i++)emit_shots('wisp',ex,ey,e.face*(60+i*40),-150+i*75,undefined,3.4,12,undefined,.9,150,undefined,undefined,0,undefined);beep(660,.15,'sine');beep(990,.2,'sine');}
    else{const px=p.x+p.w/2;[-1,0,1].forEach((o,i)=>hazards.push({k:'spear',x:px+o*50,delay:.6+i*.12,life:.5,max:.5,d:14,warm:L.theme==='tower'}));beep(300,.2,'triangle');}}
  function lob(e){const ex=e.x+e.w/2+e.face*10,ey=e.y+4,tx=p.x+p.w/2+p.vx*.3,T1=.95,g=900,acidy=L.theme==='sewers';emit_shots('glob',ex,ey,(tx-ex)/T1,(FLOOR-6-ey-.5*g*T1*T1)/T1,g,3,12,acidy?2.2:1.6,undefined,undefined,undefined,undefined,0,!acidy);beep(240,.12,'square');}
  const ARCHER_LOCK=.2;
  const arrowProbe={x:0,y:0,w:2,h:2},arrowWallHit={};
  function arrowBlocked(x,y,dx,dy){
    const gate=L.lesson?.door;
    if(gate&&!run['les'+stage]&&((x<gate)!==(x+dx<gate)))return true;
    arrowProbe.x=x-1;arrowProbe.y=y-1;
    for(const a of platforms){
      if(a.off)continue;
      if((x>a.x&&x<a.x+a.w&&y>a.y&&y<a.y+a.h)||EmberCore.sweepAABB(arrowProbe,dx,dy,a,arrowWallHit))return true;
    }
    return false;
  }
  function aimArcher(e,dt){
    const x=e.x+e.w/2,y=e.y+e.h-29,dx=p.x+p.w/2-x,dy=p.y+p.h*.48-y;
    if(e.wind<=0&&e.cd>0){if(!e.swing)e.face=dx<0?-1:1;return;}
    if(!onScreen(e)){e.wind=0;e.cd=.12;return;}
    if(e.wind<=0||e.wind>ARCHER_LOCK){
      if(dx*dx+dy*dy>520*520||arrowBlocked(x,y,dx,dy)){e.wind=0;e.cd=.14;return;}
      e.aimAngle=Math.atan2(dy,dx);e.face=dx<0?-1:1;
      if(e.wind<=0){
        e.wind=e.wt=.54*(1-.08*Math.min(3,cycle))*e.trainingPace;
        return;
      }
    }
    e.wind=Math.max(0,e.wind-dt);
    if(e.wind>0)return;
    const speed=L.theme==='sewers'?250:320;
    const spread=L.theme==='ramparts'?[-.26,0,.26]:L.theme==='tower'||cycle>=4?[-.17,.17]:[0];
    for(const offset of spread){
      const a=e.aimAngle+offset,c=Math.cos(a),s=Math.sin(a);
      if(!arrowBlocked(x,y,c*23,s*23)){
        emit_shots('archerArrow',x+c*23,y+s*23,c*speed,s*speed,undefined,4,Math.round(12*L.dmgK),undefined,undefined,undefined,undefined,L.theme==='sewers'?'#a5e66c':L.theme==='ossuary'?'#d8aaff':'#dfe3e0',0,undefined);
      }
    }
    e.swing=.22;e.cd=1.12*e.trainingPace;beep(290,.08);
  }
  const FOE_AI={
    archer:aimArcher,
    flyer(e,dt,dx){const pc=p.x+p.w/2,ec=e.x+e.w/2,hy=e.floor-150-e.h/2+Math.sin(time*2.2+e.seed)*14,spd=1-.1*Math.min(3,cycle);
      if(e.fly==='dive'){e.x+=e.dvx*dt;e.y+=e.dvy*dt;e.ft-=dt;if(!e.struck&&p.inv<=0&&overlapP(e.x+4,e.y+4,e.x+e.w-4,e.y+e.h-2)){e.struck=true;hurt(12,ec,false,'被囚灯蛾俯冲击中');}if(e.ft<=0||e.y+e.h>=e.floor-4){e.y=Math.min(e.y,e.floor-e.h-4);e.fly='rise';e.cd=1.15*spd;}}
      else if(e.fly==='rise'){e.y+=(hy-e.y)*Math.min(1,dt*2.6);e.x+=(e.hx-e.x)*Math.min(1,dt*.8);if(Math.abs(e.y-hy)<8)e.fly='hover';}
      else if(e.wind>0){e.wind-=dt;e.y-=20*dt;e.x-=e.face*26*dt;if(e.wind<=0){const tx=pc-e.w/2,ty=p.y+p.h*.55-e.h/2,d=Math.hypot(tx-e.x,ty-e.y)||1,sp=560;e.dvx=(tx-e.x)/d*sp;e.dvy=(ty-e.y)/d*sp;e.ft=Math.min(.9,d/sp+.16);e.fly='dive';e.struck=false;beep(520,.1,'triangle');}}
      else{const want=clamp(pc-e.w/2-e.face*110,e.origin-420,e.origin+420);e.hx=want;e.x+=clamp(want-e.x,-140*dt,140*dt);e.y+=(hy-e.y)*Math.min(1,dt*2);
        if(e.cd<=0&&Math.abs(dx)<290&&p.y+p.h>e.y+e.h&&onScreen(e))e.wind=e.wt=.42*spd;}
      e.x=clamp(e.x,e.origin-440,e.origin+440);},
    caster(e,dt,dx){const spd=1-.1*Math.min(3,cycle),B=bounds(e);
      if(e.blink>0){e.blink-=dt;if(e.blink<.25&&!e.moved){e.moved=true;const opts=[e.x+260,e.x-260,e.origin].map(x=>clamp(x,B[0],B[1])).sort((a,b)=>Math.abs(b-p.x)-Math.abs(a-p.x));e.x=opts[0];burst(e.x+e.w/2,e.y+e.h/2,'#c8a8ff',10);}if(e.blink<=0)e.blink=0;return;}
      if(e.wind>0){e.wind-=dt;if(Math.random()<dt*22)ember(e.x+e.w/2+e.face*12,e.y-8,1,e.cast===1?'#9ff3e0':'#d8b3ff');if(e.wind<=0){e.swing=.3;castFoe(e);e.cd=3.2*spd;}return;}
      e.blinkCd=(e.blinkCd||0)-dt;
      if(Math.abs(dx)<128&&e.blinkCd<=0&&Math.abs(p.y+p.h-e.floor)<120){e.blink=.5;e.moved=false;e.blinkCd=4;beep(880,.08,'sine');return;}
      if(e.cd<=0&&Math.abs(dx)<440&&onScreen(e)){e.cast=(e.cast||0)%2+1;e.wind=e.wt=.8*spd;return;}
      const go=Math.abs(dx)<260?-Math.sign(dx):Math.abs(dx)>420?Math.sign(dx):0;if(go&&e.hitT<=0)e.x=clamp(e.x+go*40*dt,B[0],B[1]);},
    bomber(e,dt,dx){const spd=1-.1*Math.min(3,cycle),B=bounds(e);
      if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.swing=.25;lob(e);e.cd=2.6*spd;}return;}
      if(Math.abs(dx)<112&&e.hitT<=0)e.x=clamp(e.x-Math.sign(dx)*72*dt,B[0],B[1]);
      else if(e.cd<=0&&Math.abs(dx)<410&&onScreen(e))e.wind=e.wt=.65*spd;
      else if(Math.abs(dx)>430&&e.hitT<=0)e.x=clamp(e.x+Math.sign(dx)*50*dt,B[0],B[1]);},
    dummy(e,dt){e.idle=e.hitT>0?0:(e.idle||0)+dt;if(e.idle>1.6)e.hp=e.max;},
    crawler(e,dt,dx,dy){const spd=1-.08*Math.min(3,cycle),B=bounds(e);
      if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.swing=.16;e.lunge=.2;e.cd=.8*spd;}return;}
      if(e.lunge>0){e.lunge-=dt;e.x=clamp(e.x+e.face*280*dt,B[0],B[1]);return;}
      if(e.cd<=0&&Math.abs(dx)<132&&dy<70){e.wind=e.wt=.28*spd;return;}
      if(e.hitT<=0)e.x=clamp(e.x+e.face*(Math.abs(dx)<460?100:52)*dt,B[0],B[1]);},
    hanger(e,dt,dx){const spd=1-.08*Math.min(3,cycle);
      if(e.hang==='warn'){e.wind-=dt;e.y+=Math.sin(time*46)*dt*22;if(e.wind<=0){e.hang='drop';e.vy=20;}return;}
      if(e.hang==='drop'){e.vy=(e.vy||0)+1700*dt;e.y+=e.vy*dt;if(e.y+e.h>=e.floor-1){e.y=e.floor-e.h;e.hang='land';e.wait=.45;e.vy=0;dust(e.x+e.w/2,e.floor,5,0);}return;}
      if(e.hang==='land'){e.wait-=dt;if(e.wait<=0)e.hang='rise';return;}
      if(e.hang==='rise'){e.y+=(e.homeY-e.y)*Math.min(1,dt*2.4);if(Math.abs(e.y-e.homeY)<5){e.hang='wait';e.cd=1.05*spd;e.y=e.homeY;}return;}
      e.y=e.homeY+Math.sin(time*2.2+e.seed)*4;
      if((e.cd||0)<=0&&Math.abs(dx)<70&&p.y>e.y+10&&onScreen(e)){e.hang='warn';e.wind=e.wt=.32;}},
    lurker(e,dt,dx,dy){const spd=1-.08*Math.min(3,cycle),B=bounds(e);
      if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.lunge=.16;e.cd=.9*spd;}return;}
      if(e.lunge>0){e.lunge-=dt;e.x=clamp(e.x+e.face*220*dt,B[0],B[1]);if(Math.abs(dx)<46&&dy<48&&dx*e.face>-8){if(p.roll>0)perfectDodge(e.x+e.w/2);else hurt(Math.round(12*L.dmgK),e.x,false,'被伏灯扑中');e.lunge=0;}return;}
      if(e.cd<=0&&Math.abs(dx)<96&&dy<64){e.wind=e.wt=.3*spd;return;}
      if(e.hitT<=0&&Math.abs(dx)<240&&Math.abs(dx)>64)e.x=clamp(e.x+e.face*32*dt,B[0],B[1]);},
    spear(e,dt,dx,dy){const spd=1-.08*Math.min(3,cycle),B=bounds(e);
      if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.swing=.26;if(Math.abs(dx)<88&&dy<56&&dx*e.face>-16){if(p.roll>0)perfectDodge(e.x+e.w/2);else hurt(Math.round(14*L.dmgK),e.x,false,'被长矛刺中');}e.cd=1.2*spd;}return;}
      if(e.cd<=0&&Math.abs(dx)<128&&dy<72){e.wind=e.wt=.4*spd;return;}
      if(e.hitT<=0&&Math.abs(dx)<360&&Math.abs(dx)>72)e.x=clamp(e.x+e.face*42*dt,B[0],B[1]);}};
  // 会动的平台跟着正弦来回；站在上面的主角一起被带走。会塌的平台：踩上去抖 0.5 秒后掉下去，过一会儿再长回来
  function updatePlatforms(dt){for(const a of platforms){if(a.mv){const m=a.mv,s=(1-Math.cos(TAU*(time/m.per+m.ph)))/2,nx=m.x0+m.dx*s,ny=m.y0+m.dy*s+(L.theme==='sewers'?Math.sin(time*2.3+m.x0)*2.5:0);a.ddx=nx-a.x;a.ddy=ny-a.y;a.x=nx;a.y=ny;if(p.on===a){p.x+=a.ddx;p.y+=a.ddy;}}
      else if(a.cr){const c=a.cr;if(c.st===1){c.t-=dt;if(c.t<=0){c.st=2;c.t=2.8;c.vy=0;c.fy=0;a.off=true;dust(a.x+a.w/2,a.y+12,8,0);for(let i=0;i<6;i++)chunks.push({x:a.x+Math.random()*a.w,y:a.y+6,vx:(Math.random()-.5)*80,vy:-40-Math.random()*60,r:Math.random()*TAU,vr:(Math.random()-.5)*10,s:4+Math.random()*5,c:T.ledge[1],life:1.2,floor:9999,x0:0,x1:0});beep(120,.16,'square');}}
        else if(c.st===2){c.t-=dt;c.vy+=1300*dt;c.fy+=c.vy*dt;if(c.t<=0){c.st=0;a.off=false;c.fy=0;c.back=.5;}}if(c.back>0)c.back=Math.max(0,c.back-dt);}}}
  // 机关：都有自己的节拍（per 秒一轮），出事前先有动静——地刺先咔哒冒灰、喷泉先冒泡、骷髅眼里先聚火、落锤先停在顶上发抖
  const nearP=(x,y,r)=>{const dx=clamp(x,p.x,p.x+p.w)-x,dy=clamp(y,p.y,p.y+p.h)-y;return dx*dx+dy*dy<r*r;};
  function pistonY(t){const u=t.t/(t.per||3),top=230;if(u<.12)return FLOOR;if(u<.7){const k=(u-.12)/.58;return FLOOR-(FLOOR-top)*(1-Math.pow(1-k,2));}if(u<.86)return top;if(u<.9){const k=(u-.86)/.04;return top+(FLOOR-top)*k*k;}return FLOOR;}
  function updateTraps(dt){const pc=p.x+p.w/2,feet=p.y+p.h,vis=t=>(t.x0!=null?t.x1>cam-100&&t.x0<cam+W+100:t.x>cam-160&&t.x<cam+W+160);
    for(const t of traps){const per=t.per||3,prev=t.t;t.t=(t.t+dt)%per;const u=t.t/per;
      if(t.k==='tspike'){const up=u>=.55&&u<.9,lead=.5/per;t.warn=u>=.55-lead&&u<.55;if(t.warn&&!t.warned){t.warned=true;if(vis(t))beep(640,.08,'square',.04);}if(!t.warn)t.warned=false;if(up&&!t.up&&vis(t)){beep(300,.05,'square',.02);dust(t.x+t.n*10,FLOOR,3,0);}t.up=up;if(up&&!t.harmless&&pc>t.x-2&&pc<t.x+t.n*20+2&&feet>FLOOR-16)hurt(14,t.x+t.n*10,false,'踩中了地刺');}
      else if(t.k==='pendulum'){t.a=t.amp*Math.sin(TAU*u);t.bx=t.x+Math.sin(t.a)*t.len;t.by=t.top+Math.cos(t.a)*t.len;const u2=((t.t+.5)%per)/per,a2=t.amp*Math.sin(TAU*u2),fx=t.x+Math.sin(a2)*t.len,fy=t.top+Math.cos(a2)*t.len,soon=nearP(fx,fy,42)||nearP(t.bx,t.by,36);if(soon)t.arm=(t.arm||0)+dt;else t.arm=0;t.warn=t.arm>0&&t.arm<.5;if(t.warn&&!t.warned){t.warned=true;if(vis(t))beep(520,.06,'square',.03);}if(!t.warn)t.warned=false;if(nearP(t.bx,t.by,24)&&t.arm>=.5)hurt(14,t.bx,false,'被摆刃击中');if(Math.abs(t.a)<.05&&!t.swoosh){t.swoosh=true;if(vis(t))beep(130,.2,'sine',.02);}if(Math.abs(t.a)>.2)t.swoosh=false;}
      else if(t.k==='spout'){const h=t.h||200,on=u>=.62&&u<.9,lead=.5/per;t.warn=u>=.62-lead&&u<.62;if(t.warn&&!t.warned&&vis(t)){t.warned=true;beep(520,.1,'square',.035);}if(!t.warn)t.warned=false;if(on&&!t.on&&vis(t)){if(t.fire)ember(t.x,FLOOR-10,10,'#ffb347');else splash(t.x,FLOOR-6);beep(t.fire?120:180,.25,'sawtooth',.025);}t.on=on;
        if(t.warn&&Math.random()<dt*20)emit_particles(t.x+(Math.random()-.5)*20,FLOOR-3,(Math.random()-.5)*14,-40-Math.random()*50,.45,.45,t.fire?'#ffb347':'#b8f08a',1.6+Math.random()*2,-.1,!!t.fire,undefined,undefined,!t.fire);
        if(on&&Math.abs(pc-t.x)<22&&feet>FLOOR-h&&p.y<FLOOR)hurt(14,t.x,false,t.fire?'被炉火喷到':'被腐水喷到');}
      else if(t.k==='vent'){const h=t.h||200,base=t.y||FLOOR;t.on=u>=.45;if(t.on&&Math.abs(pc-t.x)<(t.w||64)/2&&feet>base-h&&p.y<base&&p.dash<=0){p.vy=Math.max(-470,p.vy-3300*dt);if(p.vy<0){p.ground=false;p.jumps=Math.min(p.jumps,1);p.drop=null;}}}
      else if(t.k==='wind'){const on=u>=.5&&u<.95;t.warn=u>=.38&&u<.5;if(on&&!t.on&&vis(t))beep(160,.6,'sine',.02);t.on=on;if(on&&pc>t.x0&&pc<t.x1&&p.roll<=0&&p.dash<=0)p.x=clamp(p.x+t.dir*(p.ground?115:165)*dt,12,WORLD-45);}
      else if(t.k==='ballista'){if(t.broken)continue;if(t.t<prev&&vis(t)){emit_shots('bolt',t.x+t.dir*30,t.y-24,t.dir*560,0,undefined,t.teach?.42:3.2,14,undefined,undefined,undefined,undefined,undefined,0,undefined);beep(150,.12,'square');beep(900,.05,'triangle');t.kick=.2;}if(t.kick>0)t.kick-=dt;}
      else if(t.k==='jet'){const on=u>=.62&&u<.9,x0=Math.min(t.x,t.x+t.dir*t.len),x1=Math.max(t.x,t.x+t.dir*t.len),lead=.5/per;t.warn=u>=.62-lead&&u<.62;if(t.warn&&!t.warned&&vis(t)){t.warned=true;beep(700,.08,'triangle',.03);}if(!t.warn)t.warned=false;if(on&&!t.on&&vis(t))beep(110,.4,'sawtooth',.02);t.on=on;if(on&&p.x+p.w>x0+4&&p.x<x1&&p.y<t.y+12&&feet>t.y-12)hurt(14,t.x,false,'被喷火击中');if(t.warn&&Math.random()<dt*14)ember(t.x+t.dir*8,t.y,1,'#c58bff');}
      else if(t.k==='piston'){const w=t.w||80,hb=pistonY(t),slam=u>=.86&&u<.92;t.hb=hb;if(u>=.9&&!t.hit0){t.hit0=true;if(vis(t)){shake=Math.max(shake,5);dust(t.x+w/2,FLOOR,10,0);beep(70,.25,'square');}}if(u<.86)t.hit0=false;
        if(p.x+p.w>t.x+2&&p.x<t.x+w-2&&hb>p.y+4){if(slam)hurt(14,t.x+w/2,false,'被落锤砸中');if(pc<t.x+w/2)p.x=t.x-p.w;else p.x=t.x+w;p.vx=0;}}}}
  // 教程石碑：走近就在下方说明（按键跟着设置走），每块石碑把生命补满
