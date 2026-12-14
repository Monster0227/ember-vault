  function updateCape(dt){const ax=p.x+p.w/2-p.face*11,ay=p.y+p.h-(p.roll>0?16:25);let c=p.cape;
    if(!c||Math.abs(c[0].x-ax)>90||Math.abs(c[0].y-ay)>90){c=p.cape=[];for(let i=0;i<7;i++)c.push({x:ax-p.face*i*4,y:ay+i*3,px:ax-p.face*i*4,py:ay+i*3});}
    c[0].x=ax;c[0].y=ay;const g=520*dt*dt,drift=-p.face*70*dt*dt;
    for(let i=1;i<c.length;i++){const q=c[i],vx=(q.x-q.px)*.9,vy=(q.y-q.py)*.9;q.px=q.x;q.py=q.y;q.x+=vx+drift;q.y+=vy+g;}
    for(let it=0;it<3;it++)for(let i=1;i<c.length;i++){const a=c[i-1],b=c[i],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,k=(d-4)/d;if(i===1){b.x-=dx*k;b.y-=dy*k;}else{a.x+=dx*k*.5;a.y+=dy*k*.5;b.x-=dx*k*.5;b.y-=dy*k*.5;}}
    for(let i=1;i<c.length;i++)if(c[i].y>FLOOR-1&&!inGap(c[i].x))c[i].y=FLOOR-1;}
  // 敌人只在自己的平台（或断崖之间那段地面）上活动，被击退也出不去
  function bounds(e){if(e.type==='boss'&&L.arena)return[L.gate+14,L.seal-e.w-14];if(e.type==='flyer')return[e.origin-440,e.origin+440];const home=platforms.find(a=>a.y===e.floor&&!a.mv&&!a.cr&&e.origin>=a.x&&e.origin<a.x+a.w);let lo=Math.max(e.origin-240,home?home.x:0),hi=Math.min(e.origin+240,home?home.x+home.w-e.w:WORLD);platforms.forEach(a=>{if(!a.solid||e.floor<=a.y)return;if(e.origin+e.w<=a.x)hi=Math.min(hi,a.x-e.w);else if(e.origin>=a.x+a.w)lo=Math.max(lo,a.x+a.w);});return[lo,hi];}
  // 打击感：命中点一道斩痕 + 白色星芒 + 顺着刀势飞出去的火花，重劈多一圈冲击波；顿帧和震屏按轻重区分
  // 刀、火油罐、飞刀都走这里：扣血、击退、打击特效；打死了交给 killEnemy
  // soft：魂灯环这类持续伤害，不顿帧不震屏
  function hitEnemy(e,dmg,dir,heavy,hx,hy,ang,kind='blast'){if(e.dead)return;if(e.ward){hitWard(e,dmg,dir,heavy,hx,hy,ang,kind);return;}const boss=e.type==='boss';if(boss&&((L.arena&&!flags.boss)||e.under>.5||e.phaseInv>0))return;let num='#efe2c8';if(e.weak>0&&hy<e.y+e.h*.45){dmg=Math.round(dmg*2.2);num='#7ec8ff';}else if(heavy)num='#ffd08a';dmg=Math.max(1,Math.round(dmg));e.waitingForHit=false;e.hpBeforeHit=e.hp;e.hp=Math.max(0,e.hp-dmg);e.flash=.1;e.hitT=.2;e.hitDir=dir;if(dir){e.kb=dir*(boss?FEEL.kb*FEEL.kbBoss:FEEL.kb);e.kbT=FEEL.kbTime;}
    if(e.type==='flyer'){if(e.fly==='dive'){e.fly='rise';e.cd=1.2;}e.wind=0;}if(e.type==='caster'&&e.wind>0&&heavy)e.wind=0;if(e.type==='dummy')e.hp=Math.max(1,e.hp);
    hitFx(hx,hy,e,heavy,ang,kind);if(settings.nums)pop(e.x+e.w/2,e.y-8,String(Math.round(dmg)),num,heavy||num!=='#efe2c8');if(e.hp<=0&&!e.dead)killEnemy(e);}
  function killEnemy(e){const boss=e.type==='boss',el=e.elite,g=boss?120:el?80:e.type==='shield'||e.type==='caster'?35:25;e.dead=true;e.dieT=.45;e.frozen=0;e.daze=0;kills++;score+=g;embers+=Math.round(g*L.hpK*(relics.magnet?1.3:1)*(1+.25*cycle));note('kills',boss?(L.bossKind||'warden'):el?'elite':e.type);
    if(relics.salvager&&kills%4===0){gain('bomb',1,!!codex.items.bomb);popArt('bomb','+1',p.x+13,p.y-34);}
    if(!boss&&relics.hunt){p.soul=Math.min(3,p.soul+1);hudKey='';}if(!trial&&!boss&&(el||e.type==='shield'||e.type==='caster'||e.type==='bomber'))maybeBlueprint(e);
    if(relics.leech){p.leechKills++;if(p.leechKills%4===0&&p.hp<p.max){p.hp=Math.min(p.max,p.hp+LIFE);pop(p.x+13,p.y-12,'+1','#9be3c8');hudKey='';}}
    if(!boss)killFx(e);if(p.char==='lamp'&&kills%3===0&&p.hp<p.max){p.hp=Math.min(p.max,p.hp+LIFE);pop(p.x+13,p.y-12,'+1','#9be3c8');hudKey='';}burst(e.x,e.y,'#7ec8be',boss?8:20);ember(e.x+e.w/2,e.y+e.h/2,boss?12:10,'#ffb35c');for(let i=0;i<(boss?16:el?12:6);i++)orbs.push({x:e.x+e.w/2,y:e.y+e.h/2,vx:(Math.random()-.5)*280,vy:-60-Math.random()*220,t:0});
    // 首领：先放 3 秒的倒下过场（慢动作、裂光、魂火飞散、炸开），再自动讲完倒下的对白
    if(boss){e.dieT=9;waves=[];shots=[];shotsPool.clear();hazards=[];e.under=0;e.lift=0;e.surfacing=false;if(L.chapter<4)unlockChapter(L.chapter+1);const k=L.bossKind||'warden';bossCue('victory');bossCardT=0;hitstop=0;flashT=.25;keys={};clearHeld();hud.hidden=true;touch.hidden=true;messageT=0;notice.style.opacity=0;
      cine={k:'boss',e:e,kind:k,t:0,dur:3.1,slow:.8,boom:false,after:()=>trial?trialResult(true):tellBossVictory(e)};state='cine';saveRun();}}
  function tellBossVictory(boss){
    clearItemEffects();
    const kind=L.bossKind||'warden',story=BOSSES[kind];
    note('lore',kind);
    startTalk(story.down,()=>{
      if(boss.rewarded)return;
      boss.rewarded=true;
      const x=boss.x+boss.w/2,y=boss.y+boss.h/2;
      if(kind!=='warden'){
        gain(story.drop);
        loot.push({id:story.drop,x,y,vx:0,vy:-260,t:0});
      }
      gainShard(x,y);saveRun();syncHud();
      say(kind==='warden'?'钟舌已经松开 · 往右走，去敲响沉钟':'铁闸升起了 · 继续向右',4);
    },false,{arena:true,auto:true,delay:.25});
  }
  function contactMark(e,x,y,ang,kind,heavy,open){
    const direction=ang!=null?ang:p.slash==='up'?-Math.PI/2:p.slash==='down'?(p.char==='bow'&&p.ground?(p.atkFace>0?.76:Math.PI-.76):Math.PI/2):p.atkFace>0?0:Math.PI;
    const a=kind==='blade'?direction+(p.combo===2?.65:-.65)*(Math.cos(direction)<0?-1:1):direction;
    const life=kind==='flare'?.32:kind==='arrow'&&!heavy?.29:.21;
    fx.push({k:'contact',kind,x,y,a,heavy,open,life,max:life,target:e,dx:x-e.x,dy:y-e.y});
    return direction;
  }
  function hitFx(x,y,e,heavy,ang,kind){
    if(kind==='pulse'){fx.push({k:'star',x,y,a:0,life:.1,max:.1,r:16});burst(x,y,'#9ff3e0',4);beep(700,.04,'triangle',.02);return;}
    const a=contactMark(e,x,y,ang,kind,heavy,false),bone=e.type==='archer'||e.type==='caster';
    // The center of a flare already has its own burst. Give each victim one attached ember.
    if(kind!=='flare'){
      const count=lowFx?4:heavy?12:8;
      for(let i=0;i<count;i++){const s=a+(Math.random()-.5)*1.1,v=220+Math.random()*(heavy?420:300);emit_particles(x,y,Math.cos(s)*v,Math.sin(s)*v-40,.16+Math.random()*.22,.38,bone?'#e6dcc4':i%3?'#fff1d0':'#ffc46a',1.2+Math.random()*1.4,.7,undefined,true,.03,undefined);}
      burst(x,y,bone?'#cfc5ad':'#f4c98a',heavy?8:4);
    }
    hitstop=Math.max(hitstop,FEEL.hitStop);punchShake(FEEL.shakeHit);impactSound(heavy);
  }
  // 击杀：身体碎成几块（颜色取自它的盔甲 / 斗篷），在地上弹两下再淡出
  function killFx(e){const boss=e.type==='boss',arch=e.type==='archer',P=PAL[e.type]||PAL.guard,home=platforms.find(a=>a.y===e.floor&&e.x+e.w/2>=a.x&&e.x+e.w/2<a.x+a.w);
    const cols=e.type==='crawler'?[P.shell,P.body,P.claw,P.soul]:e.type==='hanger'?[P.cloth,P.chain,P.cage,P.soul]:arch?[P.cloak,P.cloakDark,P.skull,P.bow]:boss?BOSS_CHUNKS[e.kind]:e.type==='flyer'?[P.wing,P.body,P.bone]:e.type==='caster'?[P.robe,P.hood,P.skull,P.staff]:e.type==='bomber'?[P.cloak,P.pack,P.flask]:e.type==='shield'?[P.shield,P.armor,P.helm,P.shieldDark]:e.type==='dummy'?['#c8a860','#6a4a2f']:[P.armor,P.tabard,P.helm,P.armorDark,P.blade];
    for(let i=0;i<(boss?16:e.elite?12:8);i++)chunks.push({x:e.x+e.w*Math.random(),y:e.y+e.h*Math.random(),vx:(Math.random()-.5)*260+p.atkFace*90,vy:-120-Math.random()*260,r:Math.random()*TAU,vr:(Math.random()-.5)*16,s:3+Math.random()*(boss?9:6),c:cols[i%cols.length],life:1.2+Math.random()*.6,floor:e.floor,x0:home?home.x:0,x1:home?home.x+home.w:WORLD});
    fx.push({k:'ring',x:e.x+e.w/2,y:e.y+e.h/2,life:.35,max:.35,r:boss?120:60});if(!boss){hitstop=Math.max(hitstop,FEEL.hitStop);punchShake(FEEL.shakeHit);}}
  // 打碎发光陶罐：金色是余烬、绿色回一个小幽灵、蓝色是两把飞刀
  function breakCache(b){
    if(b.broken)return;
    b.broken=true;
    if(b.gate){
      platforms.splice(platforms.indexOf(b.gate),1);rememberDiscovery('latch'+stage,true);
      flags.latchOpenedAt=time;
      burst(b.x,FLOOR-22,'#ddb978',12);beep(210,.15,'triangle');
      say(L.roadGate.name+'已开启',1.6);saveRun();return;
    }
    burst(b.x,b.y-15,b.kind===0?'#ffd18a':b.kind===1?'#9be3c8':'#a8dce8',12);dust(b.x,b.y,5,0);beep(540,.1);if(b.kind===0){embers+=20;popArt('ember','+20',b.x,b.y-38);for(let i=0;i<5;i++)orbs.push({x:b.x,y:b.y-15,vx:(Math.random()-.5)*220,vy:-80-Math.random()*180,t:0});}else if(b.kind===1){const amount=Math.min(LIFE,p.max-p.hp);p.hp+=amount;popArt('heart',amount?'+'+(amount/LIFE):'',b.x,b.y-38);}else{gain('knife',2);popArt('knife','×2',b.x,b.y-38);loot.push({id:'knife',x:b.x,y:b.y-20,vx:(Math.random()-.5)*80,vy:-260,t:0});}hudKey='';}
  // ---- 首领招式：每位首领一张招式表。出手前通过蓄力条和动作预兆（刨地喷汽、灯门打开、高举旗帜、举锤过顶……），不画警示框 ----
  // e.move 当前招式；e.wind 蓄力剩余，归零时 release 出手；e.act / e.at 出手持续；e.rec 收招硬直（趁机砍）；e.cd 下一招前的间隔
  function begin(e,m,wind){e.move=m;e.wind=e.wt=clamp(wind,.5,.8);e.act=e.at=0;e.rec=0;e.struck=false;e.slapped=false;e.spell=m==='lantern';bossCue('attack');}
