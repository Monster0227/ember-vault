  const CHARS={
    lamp:{id:'lamp',name:'小引灯人',title:'敏捷 · 二段跳，攻击最弱，每三杀回一口火',info:'脚步轻，能在半空再跳一次。每打倒三个敌人，余火就能补回一格生命。',hp:5,dmg:14,atkCd:16/60,swing:FEEL.swing,power:.28,speedK:.9,skills:['shade','ring','bolt']},
    bell:{id:'bell',name:'钟锤学徒',title:'近战 · 三连，第三击击退，血厚步慢',info:'连砍三下，第三锤把敌人推开，并震出一道地波。生命多，开局多一瓶药，走得慢，没有二段跳。',hp:6,dmg:36,atkCd:16/60,swing:FEEL.swing,power:.86,speedK:.42,skills:['quake','dome','toll']},
    bow:{id:'bow',name:'拾灯弓手',title:'弓与短刀 · 三箭穿透，上挑下劈',info:'轻点攻击射一箭，按住连续射击，松手停射。连射的第三箭能穿透敌人。向上攻击用短刀上挑，向下攻击用短刀下劈，空中劈中能弹起。生命少，开局多一瓶药和三把飞刀，护身铃每层挡一次伤害。',hp:4,dmg:17,atkCd:16/60,swing:FEEL.swing,power:.46,speedK:.78,skills:['fan','trap','pierce']},
    iris:{id:'iris',name:'霜灯织女',info:'第三次横击会短暂冻住敌人。冰轮能让围上来的敌人停在原地，留出一条退路。',hp:5,dmg:22,atkCd:17/60,swing:FEEL.swing,speedK:.77,skills:['quake','rime','bolt']},
    moth:{id:'moth',name:'赤羽巡夜人',info:'三连击的最后一击额外回复一格魂火。回火击中敌人时回复一格生命，一次施放只回复一次。',hp:5,dmg:26,atkCd:18/60,swing:FEEL.swing,speedK:.74,skills:['shade','rekindle','toll']},
    kite:{id:'kite',name:'逐风信使',info:'可二段跳，下降时按住跳跃可滑翔。迎风跃可再次升空，同时扫开面前的敌人。',hp:4,dmg:19,atkCd:15/60,swing:13/60,speedK:1,skills:['gust','ring','bolt']}};
  const SKILLS={
    gust:{name:'迎风跃',cost:1,info:'借风升空，并对前方的敌人造成伤害。'},
    rime:{name:'冰轮',cost:2,info:'冻住周围的敌人并造成伤害。首领会较快挣脱。'},
    rekindle:{name:'赤羽回火',cost:2,info:'放出一圈赤羽，命中敌人回复一格生命。'},
    shade:{name:'影步斩',cost:1,info:'化作影子向前冲斩一段，冲刺中不会受伤。'},
    ring:{name:'魂灯环',cost:2,info:'三团魂火绕身旋转 5 秒：烧伤碰到的敌人，挡下飞来的东西。'},
    bolt:{name:'魂火弹',cost:3,info:'射出一发穿透的魂火弹（魂火共鸣可以强化它）。'},
    quake:{name:'钟震',cost:1,info:'钟锤砸地，向左右各震出一道地波。'},
    dome:{name:'钟罩',cost:2,info:'铜钟罩住全身 2.5 秒：不会受伤，飞来的东西撞上就碎。'},
    toll:{name:'洪钟',cost:3,info:'敲响铜钟：钟声伤害并震晕身边所有敌人。'},
    fan:{name:'散射',cost:1,info:'向锁定方向射出五支箭。分开命中多个敌人最划算，同一目标受到的后续箭伤减半。'},
    trap:{name:'萤爆箭',cost:2,info:'向锁定的敌人射出火矢，命中时炸伤一小群敌人。没有目标时朝面前射。'},
    pierce:{name:'穿云箭',cost:3,info:'射出一支贯穿整个画面的巨箭。'}};
  function borneStrike(e,heavy){
    if(!heavy||e.dead||e.phaseInv>0||e.under>.5)return;
    if(p.char==='iris'){
      e.frozen=Math.max(e.frozen||0,e.type==='boss'?.16:.72);
      burst(e.x+e.w/2,e.y+e.h*.5,'#9adbff',9);
    }else if(p.char==='moth'){
      p.soul=Math.min(3,p.soul+1);hudKey='';ember(p.x+8,p.y+18,6,'#ff9860');
    }
  }
  function sigilCast(id,cx,cy,f){
    const frost=id==='rime',wing=id==='gust';
    const span=frost?228:wing?205:260;
    if(wing){p.vy=-460;p.jumpRising=false;p.ground=false;p.coyote=0;p.on=null;p.inv=Math.max(p.inv,.27);}
    const origin=cx+(wing?f*96:0),tint=frost?'#b5e9ff':wing?'#b6ffdf':'#ff9354';
    fx.push({k:'company',id,x:origin,y:cy,life:.62,max:.62,r:span,tint});
    let drained=false;
    for(const e of enemies){
      if(e.dead||e.under>.5||e.phaseInv>0||e.type==='boss'&&!flags.boss)continue;
      const x=e.x+e.w/2,y=e.y+e.h/2;
      if(Math.hypot(x-origin,y-cy)>span+e.w*.3)continue;
      hitEnemy(e,wing?18+p.damage*.68:frost?29+p.damage*.85:38+p.damage*1.4,x>cx?1:-1,!wing,x,y);
      if(frost&&!e.dead){if(e.type!=='boss')e.frozen=2.1;else if(!(e.rimeCd>0)){e.frozen=.58;e.rimeCd=3;}}
      if(!wing&&!frost&&e.type!=='dummy'&&!e.ward)drained=true;
      burst(x,y,tint,10);
    }
    if(drained&&p.hp<p.max){p.hp=Math.min(p.max,p.hp+LIFE);pop(cx,cy-33,'回火 +1','#ffc885');}
    beep(wing?485:frost?710:270,.18,'sine',.04);
  }
  function drawSigils(){
    for(const z of fx){
      if(z.k!=='company')continue;
      const t=1-z.life/z.max,r=z.r*(1-(1-t)**3);
      ctx.save();ctx.translate(z.x,z.y);ctx.globalAlpha=(1-t)**.65;
      ctx.scale(1,.7);ctx.lineCap='round';
      for(let i=0;i<12;i++){
        ctx.rotate(TAU/12);
        if(z.id==='rime'){
          const q=i%2?13:28;
          poly([r-q,-4,r+3,0,r-q,4,r-q-12,0],z.tint,'#5282b8',1);
          line([r*.4,0,r-9,0],1.3,z.tint);
        }else{
          const m=z.id==='gust';
          shape(()=>{ctx.moveTo(r-2,0);ctx.quadraticCurveTo(r,24,r-29,40);ctx.quadraticCurveTo(r+8,28,r+6,0);},z.tint);
          if(!m)poly([r-38,-2,r-13,-14,r-22,7,r-43,12],'#ffe195');
        }
      }
      ctx.beginPath();ctx.arc(0,0,Math.max(1,r*.89),0,TAU);ctx.strokeStyle=z.tint;ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
    }
  }
  function newGear(ch){
    if(ch==='iris'){
      poly([-15,-36,-19,-49,-8,-43,-3,-55,2,-44,10,-49,12,-40,2,-41,-8,-39],'#95d5ff',OL,1.2);
      poly([-6,-46,-3,-52,0,-45,-3,-39],'#f3ffff','#467bad',.9);
      circle(-13,-30,3,'#c8f6ff',OL,1);
    }else if(ch==='moth'){
      for(const k of [-1,1]){ctx.save();ctx.scale(k,1);poly([6,-41,14,-49,19,-53,16,-40,13,-34],'#bd4933',OL,1.2);poly([10,-41,16,-49,13,-39],'#ffc682');ctx.restore();}
      line([-12,-36,-9,-40,1,-42,12,-40],2.2,'#f19543');circle(-9,-15,2.9,'#ffba65',OL,1);
    }else if(ch==='kite'){
      const open=p.vy>15&&(isKey('jump')||down('jump'));
      const w=open?34:15;
      poly([-9,-21,-w-8,-(open?34:24),-w,-17,-w-4,-17,-w+3,-11,-13,-10],'#d8fff7','#2a695a',1.3);
      poly([-14,-31,-16,-42,0,-49,10,-45,20,-42,7,-40,-5,-39],'#28846e',OL,1.3);
      poly([-12,-42,-24,-52,-17,-45,-27,-46,-17,-39],'#effed6','#477454',1);circle(2,-43,2.3,'#ffd183',OL,.8);
      box(-17,-24,8,15,'#84542c');box(-17,-24,8,5,'#ffc561');
    }
  }
  function sigilGlyph(id){
    const c=newPalette[id].scarf;
    ctx.save();
    for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);if(id==='iris'){
      line([0,0,0,-37],4,c);line([-11,-26,0,-17,11,-26],3,'#efffff');}
      else shape(()=>{ctx.moveTo(0,-6);ctx.quadraticCurveTo(31,-24,9,-38);ctx.quadraticCurveTo(17,-22,-3,-14);},c,'#ecfbe6',1.2);}
    circle(0,0,7,'#fff6c9');ctx.restore();
  }

  const skillDrills={
    gust:'对着前方敌人跃起。',rime:'接近守卫，用冰轮冻住它。',rekindle:'受伤时靠近敌人，借回火恢复。',
    shade:'面朝守卫出招，从它身上穿过去。',
    ring:'唤出绕身的灯火，再靠近敌人灼烧它。',
    bolt:'面朝前方敌人，射一发穿透的魂火弹。',
    quake:'在地面出招，让两道地波向左右散开。',
    dome:'敌人靠近时撑起钟罩，挡下它的攻击。',
    toll:'等敌人靠近，敲钟震晕身边的敌人。',
    fan:'等两只敌人走到身前，朝它们之间射出一扇箭。',
    trap:'靠近两只站在一起的敌人，等准星出现，再射一箭。',
    pierce:'对准一排敌人，射出贯穿它们的巨箭。'
  };
  let practiceView='';
  function renderPractice(){
    const slot=run.practiceSlot,box=document.getElementById('skill-practice');
    if(!slot||L.arena||L.rest||state!=='play'||paused||secretRoom){box.hidden=true;practiceView='';return;}
    const id=CHARS[p.char].skills[slot-1],skill=SKILLS[id];
    if(!skill){box.hidden=true;return;}
    const missing=Math.max(0,skill.cost-p.soul),trigger=coarse()?'点技能 '+slot:'按 '+K('skill'+slot);
    const detail=secretRoom?'走出暗门后，在主路试招。':missing?'还差 '+missing+' 格魂火，先用普通攻击命中敌人。':trigger+' 试招 · '+(L.tutorial?'练习场无限魂火':'消耗 '+skill.cost+' 格魂火');
    if(practiceView!==id+detail){
      document.getElementById('practice-art').src=artURL('sk_'+id);
      document.getElementById('practice-name').textContent='已习得 · '+skill.name;
      document.getElementById('practice-task').textContent=skillDrills[id];
      document.getElementById('practice-key').textContent=detail;
      practiceView=id+detail;
    }
    box.hidden=false;
  }
  function endPractice(completed){
    const slot=run.practiceSlot;if(!slot)return;
    const id=CHARS[p.char].skills[slot-1];
    run.practiceSlot=0;hudKey='';renderPractice();saveRun();
    if(completed)toast('sk_'+id,'已施放 · '+SKILLS[id].name,'练习完成。普通攻击命中敌人可以补充魂火。');
  }
  document.getElementById('practice-later').onclick=()=>endPractice(false);
  function lastChar(){let c='lamp';try{c=localStorage.getItem('ember:char')||'lamp';}catch(e){}return charOpen(c)?c:'lamp';}
  function useSkill(i){if(state!=='play'||paused||!p)return;if(run.guided&&i>run.awakened){say('该技能尚未觉醒，继续深入即可领悟',1.6);return;}const id=CHARS[p.char].skills[i-1],S=SKILLS[id];if(id==='bolt'){castSoul();return;}if(p.castCd>0||p.roll>0||p.dash>0)return;if(p.soul<S.cost){say('魂火不够（还差 '+(S.cost-p.soul)+' 格）· 攻击命中敌人来积攒',1.4);beep(140,.08,'square');return;}
    if(!L.tutorial)p.soul-=S.cost;p.castCd=L.tutorial?0:.35;hudKey='';if(relics.echo){p.echoN=(p.echoN||0)+1;if(p.echoN%3===0){p.soul=Math.min(3,p.soul+S.cost);pop(p.x+13,p.y-14,'回音','#9ff3e0');beep(990,.2,'sine');}}const f=p.face,cx=p.x+p.w/2,cy=p.y+p.h/2,gy=p.y+p.h;
    if(id==='rime'||id==='rekindle'||id==='gust'){sigilCast(id,cx,cy,f);return;}
    if(id==='shade'){p.dash=.2;p.dashHit=new Set();p.inv=Math.max(p.inv,.3);p.attack=0;beep(300,.12,'sawtooth');beep(620,.1,'sine');}
    else if(id==='ring'){p.ringT=5;beep(520,.2,'sine');beep(780,.25,'sine');}
    else if(id==='quake'){[-1,1].forEach(d=>thrown.push({k:'pwave',x:cx+d*12,y:gy,vx:0,vy:0,dir:d,t:0,r:0,life:.95,hits:new Set(),dmg:20+p.damage*.7}));dust(cx,gy,14,0);shake=Math.max(shake,7);beep(70,.3,'square');}
    else if(id==='dome'){p.domeT=2.5;p.inv=Math.max(p.inv,2.5);beep(330,.5,'triangle');beep(495,.6,'sine');}
    else if(id==='toll'){fx.push({k:'ring',x:cx,y:cy,life:.6,max:.6,r:440},{k:'ring',x:cx,y:cy,life:.45,max:.45,r:300});bellRing=Math.max(bellRing,1.2);shake=Math.max(shake,9);beep(110,.9,'triangle');beep(220,.7,'sine');
      enemies.forEach(e=>{if(e.dead||Math.hypot(e.x+e.w/2-cx,e.y+e.h/2-cy)>420)return;hitEnemy(e,30+p.damage*.9,e.x+e.w/2<cx?-1:1,true,e.x+e.w/2,e.y+e.h/2,Math.atan2(e.y+e.h/2-cy,e.x+e.w/2-cx));if(!e.dead&&!(e.type==='boss'&&L.arena&&!flags.boss))e.daze=e.type==='boss'?.8:1.6;});}
    else if(p.char==='bow'){
      aimAttack('side',p.combo,f);
      const a=p.bowAngle,y=p.y+22;
      if(id==='fan'){
        const volley=new Set();
        for(const spread of [-.32,-.16,0,.16,.32]){
          const angle=a+spread;
          thrown.push({k:'arrow',fan:volley,x:cx,y,vx:Math.cos(angle)*860,vy:Math.sin(angle)*860,t:0,r:angle,dmg:p.damage*.9});
        }
        beep(760,.08,'triangle');beep(900,.08,'triangle');
      }else if(id==='trap'){
        thrown.push({k:'flareArrow',x:cx,y,vx:Math.cos(a)*780,vy:Math.sin(a)*780,t:0,r:a,dmg:40+p.damage*.8});
        fx.push({k:'flareRelease',x:cx,y,a,life:.19,max:.19});
        beep(640,.09,'triangle',.035);
      }else if(id==='pierce'){
        thrown.push({k:'bigarrow',x:cx,y,vx:Math.cos(a)*1150,vy:Math.sin(a)*1150,t:0,r:a,hits:new Set(),dmg:55+p.damage*1.6});
        shake=Math.max(shake,5);beep(180,.3,'sawtooth');beep(1200,.1,'triangle');
      }
      p.bowRecoil=BOW_RECOIL;p.bowDraw=0;p.atkCd=Math.max(p.atkCd,p.bowRecoil);
    }
    if(id!=='trap')fx.push({k:'ring',x:cx,y:cy,life:.25,max:.25,r:34});if(run.practiceSlot===i)endPractice(true);}
  // 盾卫正面挡下横斩和飞来的东西
  function blocks(e,dir,vy){return e.type==='shield'&&!e.dead&&e.wind<=0&&e.swing<=0&&!(e.brk>0)&&!(e.frozen>0||e.daze>0)&&e.face===-dir&&Math.abs(vy||0)<300;}
  function clang(x,y,shieldFace){
    if(shieldFace)fx.push({k:'contact',kind:'block',x,y,a:shieldFace>0?0:Math.PI,life:.2,max:.2});
    for(let i=0;i<8;i++){const a=Math.random()*TAU,v=120+Math.random()*200;emit_particles(x,y,Math.cos(a)*v,Math.sin(a)*v-60,.2+Math.random()*.2,.4,'#fff1c2',1.4,.6,undefined,true,undefined,undefined);}fx.push({k:'star',x:x,y:y,a:Math.random()*TAU,life:.12,max:.12,r:20});beep(1500,.06,'square',.025);beep(900,.08,'triangle',.02);}
  function burstFlareArrow(o,blocked){
    o.dead=true;
    const radius=92;
    blastSecrets(o.x,o.y,radius);
    for(const e of enemies){
      const hx=clamp(o.x,e.x,e.x+e.w),hy=clamp(o.y,e.y,e.y+e.h);
      if(e.dead||Math.hypot(hx-o.x,hy-o.y)>radius||arrowBlocked(o.x,o.y,hx-o.x,hy-o.y))continue;
      const dir=e.x+e.w/2<o.x?-1:1;
      hitEnemy(e,o.dmg,dir,true,hx,hy,Math.atan2(e.y+e.h/2-o.y,e.x+e.w/2-o.x),'flare');
    }
    for(const cache of breakables){
      const dx=cache.x-o.x,dy=cache.y-16-o.y;
      if(!cache.broken&&Math.hypot(dx,dy)<radius&&!arrowBlocked(o.x,o.y,dx,dy))breakCache(cache);
    }
    fx.push({k:'flareBloom',x:o.x,y:o.y,life:.62,max:.62,r:radius,a:o.r,blocked});
    shake=Math.max(shake,3);beep(155,.18,'triangle',.055);
  }
  function advanceFlareArrow(o,dt){
    const dx=o.vx*dt,dy=o.vy*dt,probe={x:o.x-2,y:o.y-2,w:4,h:4},hit={};
    let first=1,contact=false;
    const collide=box=>{
      if(o.x>=box.x-2&&o.x<=box.x+box.w+2&&o.y>=box.y-2&&o.y<=box.y+box.h+2){first=0;contact=true;return;}
      if(EmberCore.sweepAABB(probe,dx,dy,box,hit)&&hit.time<=first){first=hit.time;contact=true;}
    };
    for(const e of enemies)if(!e.dead&&!bossShielded(e))collide(e);
    for(const cache of breakables)if(!cache.broken)collide({x:cache.x-13,y:cache.y-31,w:26,h:31});
    for(const door of secrets)if(!door.open)collide({x:door.x-30,y:door.y-84,w:60,h:84});
    const blocked=arrowBlocked(o.x,o.y,dx*first,dy*first);
    if(blocked){
      // Stop on the near face so the blast and the aiming reticle agree about cover.
      let near=0,far=first;
      for(let i=0;i<5;i++){const mid=(near+far)*.5;if(arrowBlocked(o.x,o.y,dx*mid,dy*mid))far=mid;else near=mid;}
      first=near;contact=true;
    }
    o.x+=dx*first;o.y+=dy*first;
    if(contact||o.t>=.76||o.x<=0||o.x>=WORLD)burstFlareArrow(o,blocked);
  }
  function updatePlayerShot(o,dt){
    if(o.k==='pwave'){o.x+=o.dir*430*dt;o.life-=dt;if(Math.random()<dt*30)dust(o.x,o.y,1,o.dir);enemies.forEach(e=>{if(e.dead||o.hits.has(e))return;if(o.x>e.x-14&&o.x<e.x+e.w+14&&e.y+e.h>o.y-50&&e.y<o.y+4){o.hits.add(e);hitEnemy(e,o.dmg,o.dir,true,clamp(o.x,e.x,e.x+e.w),e.y+e.h-10,o.dir>0?0:Math.PI);}});if(o.life<=0||o.x<0||o.x>WORLD)o.dead=true;return true;}
    if(o.k==='bigarrow'){enemies.forEach(e=>{if(e.dead||o.hits.has(e))return;if(o.x>e.x-20&&o.x<e.x+e.w+20&&o.y>e.y-14&&o.y<e.y+e.h+14){o.hits.add(e);hitEnemy(e,o.dmg,o.vx>0?1:-1,true,clamp(o.x,e.x,e.x+e.w),o.y,o.r,'arrow');}});if(o.t>1.2||o.x<0||o.x>WORLD)o.dead=true;return true;}
    if(o.k==='arrow'){
      const e=enemies.find(q=>!q.dead&&(!o.hits||!o.hits.has(q))&&o.x>q.x-8&&o.x<q.x+q.w+8&&o.y>q.y-8&&o.y<q.y+q.h+8);
      if(e){
        const dir=Math.sign(o.vx);
        if(blocks(e,dir,o.vy)){if(o.pierce)o.hits.add(e);else o.dead=true;clang(o.x,o.y,e.face);return true;}
        const off=bossShielded(e);
        // An arriving patrol holds its bronze shutter forward. Arrows can still chip it or strike the exposed back.
        const glanced=o.basicArrow&&e.ward&&e.phaseName==='approach'&&dir===-e.face;
        const damage=o.fan?.has(e)?o.dmg*.5:o.dmg;
        if(o.fan&&!off)o.fan.add(e);
        if(o.soul&&!off){p.soul=Math.min(3,p.soul+1);hudKey='';}
        hitEnemy(e,o.basicArrow?counterDamage(damage,e,o.x,o.y):damage,dir,!!o.heavy,clamp(o.x,e.x,e.x+e.w),o.y,Math.atan2(o.vy,o.vx),glanced?'hood':'arrow');
        if(o.pierce){(o.hits=o.hits||new Set()).add(e);if(o.hits.size>=o.pierce)o.dead=true;}else o.dead=true;
        return true;
      }
      breakables.forEach(b=>{if(!o.dead&&!b.broken&&o.x>b.x-13&&o.x<b.x+13&&o.y>b.y-31&&o.y<b.y){o.dead=true;breakCache(b);}});secrets.forEach((sc,i)=>{if(!o.dead&&!sc.open&&o.x>sc.x-30&&o.x<sc.x+30&&o.y>sc.y-84&&o.y<sc.y){o.dead=true;hitSecret(sc,i);}});if(o.t>.75||o.x<0||o.x>WORLD||o.y<0)o.dead=true;return true;}
    return false;}
  function updateThrown(dt){
    if(state!=='play')return;
    advanceOil(dt);
    thrown.forEach(o=>{if(state!=='play')return;o.t+=dt;
      if(o.k==='bomb'||o.k==='knife'){advanceItem(o,dt);return;}
      if(o.k==='flareArrow'){advanceFlareArrow(o,dt);return;}
      if((o.basicArrow||o.fan)&&arrowBlocked(o.x,o.y,o.vx*dt,o.vy*dt)){o.dead=true;return;}
      o.x+=o.vx*dt;o.y+=o.vy*dt;if(updatePlayerShot(o,dt))return;
      if(o.k==='soul'){
        const e=enemies.find(q=>!q.dead&&!o.hits.has(q)&&o.x>q.x-12&&o.x<q.x+q.w+12&&o.y>q.y-8&&o.y<q.y+q.h+8);
        if(e){fx.push({k:'star',x:o.x,y:o.y,a:0,r:27,life:.16,max:.16});o.hits.add(e);o.pierce--;if(o.pierce<=0)o.dead=true;hitEnemy(e,40+p.skills.flame*18,o.vx>0?1:-1,true,clamp(o.x,e.x,e.x+e.w),o.y,o.vx>0?0:Math.PI);}
        if(o.t>1.1||o.x<0||o.x>WORLD)o.dead=true;
      }
    });thrown=thrown.filter(o=>!o.dead);
  }
  // ---- v5.0 收集与获取：获得提示排队、魂灯碎片（三片 +1 生命上限）、图纸（永久解锁新护符）、暗格、路图匣 ----
