  function draw(){if(relay&&L.parkour){drawPost();return;}if(secretRoom){drawSecretRoom();return;}if(credits){drawCredits();return;}if(homecoming?.report!=null&&state==='win'){drawMorning();return;}if(talk&&SCENES[sceneA]){drawStory();return;}ctx.setTransform(scale,0,0,scale,0,0);ctx.imageSmoothingEnabled=false;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';lights=[];shafts=[];const z=L.arena?clamp((cam-180)/500,0,1):0;
    ctx.save();ctx.translate(0,-viewY);if(shake&&settings.shake)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
    if(cine&&cine.k==='boss'&&cine.e){const zz=1+.07*Math.min(1,cine.t/1.6),fx=cine.e.x+cine.e.w/2-cam,fy=cine.e.y+cine.e.h/2;ctx.translate(fx,fy);ctx.scale(zz,zz);ctx.translate(-fx,-fy);}
    if(!paintWorldBackdrop()){
      drawSky();drawBellTower(z);drawFar();drawMid();drawNear();drawCeiling();
    }else if(T.mid==='gears'){
      ctx.save();ctx.globalAlpha*=.35;drawGears();ctx.restore();
    }
    drawAshPassage();
    drawShafts();
    // Mist sits behind the playable plane so distant masonry recedes without muting traps or enemies.
    if(L.lesson){
      ctx.fillStyle=vgrad('horizon'+L.theme,FLOOR-390,FLOOR+28,[[0,'rgba('+T.fog+',0)'],[.65,'rgba('+T.fog+',.11)'],[1,'rgba('+T.fog+',.045)']]);
      ctx.fillRect(0,FLOOR-390,W,418);
    }
    ctx.save();ctx.translate(-cam,0);
    if(L.arena)drawBossArena();
    if(L.bell&&cam+W>L.bell-100&&cam<L.bell+100)greatBell();
    if(!T.outdoor)for(const pl of decor.pillars){
      if(L===prison&&pl.x<550)continue;
      if(pl.x>cam-60&&pl.x<cam+W+20)pillar(pl);
    }
    if(T.lantern)for(let x=230;x<WORLD;x+=460)if(x>cam-40&&x<cam+W+40)lantern(x);
    drawWorldLandmark();crossingBackdrop();drawRafters();drawFloor();lessonDoor();drawTerrain();crossingFaces();for(const a of platforms)if(!a.solid&&a.h<100&&a.x<cam+W+30&&a.x+a.w>cam-30){if(a.mv)moverArt(a);else if(a.cr)crumbleArt(a);else ledge(a);}
    drawClimbs();drawSprings();drawBandDress();drawVaultTrail();
    for(const s of L.spikes)if(cam<s[0]+s[1]*20+20&&cam+W>s[0]-20)spikes(s);
    drawTraps(false);if(L.signs)drawSigns();if(secrets.length)drawSecrets();
    const traveler=L.wayfarer;
    if(L===prison&&cam<traveler.x+65)drawMasonBench();
    if(traveler&&traveler.x>cam-80&&traveler.x<cam+W+80){
      if(traveler.id==='runner')drawRunnerCord(traveler.x-24,traveler.y,time);
      if(traveler.id==='ringer'&&run.found?.shadeHome){
        const fitting=talk?.lines[talk.i]?.[3]==='fitCartBell';
        const cx=traveler.x+53,cy=traveler.y-67;
        line([cx-21,cy+4,cx-25,traveler.y],4,'#77604d',OL);
        line([cx+24,cy+4,cx+28,traveler.y],4,'#77604d',OL);
        line([cx-22,cy+29,cx+22,cy+7],3,'#9a7d5d');line([cx-27,cy+2,cx+29,cy+2],5,'#a68a6d',OL);
        porridgeCart(cx,cy,1.12,0,1,!!run.found.supperCart||(fitting&&talk.faceAge>1),false);
      }
      drawWayfarer(traveler);
      if(state==='play'){
        if(nearbyWayfarer()){
          const label=coarse()?traveler.name:traveler.name+' · '+K('interact')+' 交谈';
          text(label,traveler.x,traveler.y-72,16,'#fff1cf','center',true);
        }else if(!run.found?.['road:'+traveler.id])talkBubble(traveler.x,traveler.y-67);
      }
    }
    if(L.rest){if(Math.abs(L.fire-cam-W/2)<W)campfire(L.fire);if(Math.abs(L.shop-cam-W/2)<W)merchant(L.shop);if(hasShadeHook())drawShadeHook(L.shop+155,FLOOR,1,time,0);}
    if(L.exit&&L.exit>cam-120&&L.exit<cam+W+120)exitDoor(L.exit);
    if(L.npc!=null&&L.npc<cam+W+80)keeper(L.npc);if(L.mapStand!=null&&L.mapStand>cam-120&&L.mapStand<cam+W+120)drawMapStand(L.mapStand);if(L.lore&&L.lore.x>cam-120&&L.lore.x<cam+W+120)loreSpot(L.lore);
    drawCaches();for(const c of chests){drawChestLink(c);if(c.x>cam-60&&c.x<cam+W+60)chest(c);}
    if(L.wicks)L.wicks.forEach(drawWick);else if(L.checkpoint!=null&&L.checkpoint>cam-80&&L.checkpoint<cam+W+80)brazier(L.checkpoint,checkpoint);
    if(L.shortcut&&L.shortcut.door>cam-52&&L.shortcut.door<cam+W+52)drawSallyPort(L.shortcut.door,run.shortcut);
    if(L.arena){if(L.gate>cam-60&&L.gate<cam+W+60)portcullis(L.gate,gateK);if(L.seal+44>cam-60&&L.seal+44<cam+W+60)portcullis(L.seal+44,sealK);}
    if(!talk?.coda)drawOilPools();
    drawChunks();for(const e of enemies)if((!e.dead||e.dieT>0)&&e.x>cam-160&&e.x<cam+W+160)drawEnemy(e);
    if(!talk?.coda)for(const e of enemies)if(e.oilT>0&&!e.dead&&onScreen(e)&&!bossShielded(e))drawBurning(e);
    if(state!=='menu'){drawGuide();drawTrackedChest();}
    if(p&&state!=='menu'){drawSigils();drawHero();drawCounter();}
    if(state==='play'&&beltTime>1.24&&bag[sel]&&p.roll<=0){
      const t=clamp((1.8-beltTime)/.56,0,1),lift=lowFx?1:Math.min(1,t*3);
      drawArt(sel,p.x+p.w/2+p.face*(19+lift*5),p.y+22-lift*13,23,Math.min(1,(1-t)*4));
    }
    drawTraps(true);
    if(L.arena&&L.bossKind==='brood')drawWater();
    // The threshold scene pauses combat. Keep the animated scenery visible while stored combat effects wait offscreen.
    if(!talk?.coda){drawReveal();drawSlash();drawShots();drawItemTargets();drawThrown();drawWaves();drawHazards();drawFx();drawParticles();drawOrbs();drawLoot();drawFloats();}
    if(state==='play'&&!paused&&titleT<=0){
      const cache=chests.find(c=>!c.open&&c.x>=cam&&c.x<=cam+W&&Math.abs(c.x-p.x-p.w/2)<265&&Math.abs(c.y-p.y-p.h)<175);
      if(cache&&!(coarse()&&innerWidth>innerHeight&&innerHeight<510&&messageT>0))drawChestPreview(cache);
    }
    ctx.restore();
    drawFore();drawMotes(z);drawWeather();
    ctx.save();ctx.globalCompositeOperation='lighter';const n=lowFx?Math.min(6,lights.length):lights.length;for(let i=0;i<n;i++)glow(lights[i]);ctx.restore();
    drawFog();if(L.dark)drawDark();drawContacts();drawAimMark();ctx.restore();drawVignette(z);drawGrade();drawBandWash();drawCineOverlay();
    if(talk?.coda)drawChapterCoda(talk.coda,time-talk.started,talk.i);
    if(state==='play'){const boss=enemies.find(e=>e.type==='boss'&&!e.dead);if(boss&&L.arena&&(flags.boss||p.x>L.trigger-120)&&bossCardT<=0)drawBossBar(boss);drawBossCard();paintTrialTime();
      if(!coarse()&&W>880&&!L.arena&&!L.tutorial&&(!run.guided||stage>0)&&titleT>0&&p.x<340)text(controller.active?'左摇杆 移动　A 跳　X 攻击　B 翻滚　Y 互动　LB 治疗　RB 道具　LT + X / Y / B 技能　L3 行囊　Select 地图　Start 暂停':K('left')+' / '+K('right')+' 移动　'+K('jump')+' 跳　'+K('attack')+' 攻击　'+K('up')+' / '+K('down')+' + '+K('attack')+' 上挑 / 下劈　'+K('roll')+' 翻滚　'+K('skill1')+' '+K('skill2')+' '+K('skill3')+' 技能　'+K('heal')+' 治疗　'+K('use')+' 道具　'+K('interact')+' 互动　'+K('bag')+' 行囊　'+K('map')+' 地图　Esc 暂停',W/2,H-34,12,'#a9b8c0','center',true);}
    drawTitle();drawStory();
    if(prisonReveal){
      const {still,at}=prisonReveal,alpha=1-(time-at)/.62;
      if(alpha>0&&L===prison&&state==='play'&&still.width===canvas.width&&still.height===canvas.height){
        ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=Math.min(1,alpha);ctx.drawImage(still,0,0);ctx.restore();
      }else prisonReveal=null;
    }
    frameN++;if(frameN%6===0)drawMinimap();}
  // 溺灯的蓄水池：脚下一层浅浅的污水，挡住脚踝
  function drawWater(){const x0=Math.max(L.gate-40,cam-20),x1=Math.min(L.seal+80,cam+W+20);if(x1<=x0)return;ctx.fillStyle='rgba(60,120,70,.34)';ctx.fillRect(x0,FLOOR-7,x1-x0,9);ctx.strokeStyle='rgba(190,255,170,.42)';ctx.lineWidth=1.4;ctx.beginPath();for(let x=x0;x<=x1;x+=12)ctx.lineTo(x,FLOOR-7+Math.sin(x*.05+time*2)*1.2);ctx.stroke();}
  // 首领血条：带端饰的细框，颜色跟首领走，中间一道刻度是二阶段
  function combatTypeScale(){
    // Keep a minimum readable type size in CSS pixels on short canvases.
    return clamp(.86*Math.min(devicePixelRatio||1,2)/Math.max(.1,scale),1,2.25);
  }
  const bossAttacks={
    charge:'冲撞',slam:'重砸',summon:'召唤',lash:'甩锁',dive:'潜水',moths:'灯蛾',
    zones:'毒潭',sweep:'横扫',spit:'吐息',plant:'立旗',expose:'展旗',leap:'跃击',
    thrust:'突刺',gust:'阵风',lantern:'魂火',toll:'钟波',chase:'追击'
  };
  function drawBossBar(boss){
    const B=BOSSES[L.bossKind],unit=combatTypeScale();
    const narrow=coarse()&&!tall&&innerWidth<740;
    const bw=Math.min(narrow?355:460,W*(tall?.84:narrow?.60:.65)/unit),bx=(W-bw)/2;
    const by=tall?H*.31:narrow?H*.34:H-(coarse()?37:52),k=clamp(boss.hp/boss.max,0,1),phase=boss.phase||0;
    ctx.save();ctx.translate(W/2,by);ctx.scale(unit,unit);ctx.translate(-W/2,-by);
    box(bx-6,by-24,bw+12,36,'rgba(5,8,12,.82)');ctx.strokeStyle=phase>=2?'#ffb35c':'rgba(220,200,160,.55)';ctx.lineWidth=1.2;ctx.strokeRect(bx-6.5,by-4.5,bw+13,16);
    box(bx,by,bw,7,'#221a26');
    if(boss.hitT>0&&boss.hpBeforeHit>boss.hp){
      const lost=(boss.hpBeforeHit-boss.hp)/boss.max*Math.min(1,boss.hitT/.12);
      box(bx+bw*k,by,bw*lost,7,'#f3daab');
    }
    const g=ctx.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,tint(B.color,.5));g.addColorStop(1,phase>=2?'#ffd2a8':phase>=1?tint(B.color,1.2):B.color);ctx.fillStyle=g;ctx.fillRect(bx,by,bw*k,7);box(bx,by,bw*k,2,'rgba(255,255,255,.28)');
    const shielded=bossShielded(boss);
    if(shielded){
      ctx.save();ctx.beginPath();ctx.rect(bx,by,bw*k,7);ctx.clip();
      ctx.fillStyle='rgba(34,47,58,.55)';ctx.fillRect(bx,by,bw*k,7);
      ctx.beginPath();ctx.strokeStyle='#ccd7d6';ctx.lineWidth=1.2;
      for(let x=bx-6;x<bx+bw*k;x+=10){ctx.moveTo(x,by+7);ctx.lineTo(x+6,by);}
      ctx.stroke();ctx.restore();
    }
    [.66,.33].forEach(m=>box(bx+bw*m-1,by-2,2,11,'rgba(240,225,190,.9)'));
    let status=phase>=2?'终相':phase>=1?'二相':'初相';
    if(shielded)status=boss.phaseInv>0?'换相护身':boss.under>.5?'潜入水下':'尚未交锋';
    else if(boss.weak>0)status='旗上弱点已露';
    else if(boss.stun&&boss.rec>0)status='撞晕 · 可反击';
    const tell=!shielded&&boss.wind>0&&bossAttacks[boss.move];
    if(tell){
      status=tell;
      const fraction=clamp(1-boss.wind/Math.max(.001,boss.wt),0,1);
      box(bx-5,by+14,bw+10,3,'#24171b');
      box(bx-5,by+14,(bw+10)*fraction,3,fraction>.72?'#ffebe4':'#ff955d');
    }
    const name=bw<310?B.name.split(' · ')[0]:B.name;
    text(name+' · '+status,bx,by-10,14,tell?'#ffbe80':shielded?'#cbd8d9':boss.weak>0||boss.stun?'#ffdf9b':'#e9dcc0','left',true);
    text(Math.ceil(boss.hp)+' / '+boss.max,bx+bw,by-10,14,'#f2e2c3','right',true);ctx.restore();}
  // 首领名号卡：登场对白结束后淡入，小字是名号，大字是名字
  function drawBossCard(){if(bossCardT<=0||!L.arena)return;const B=BOSSES[L.bossKind],t=2.05-bossCardT,a=clamp(t/.25,0,1)*clamp(bossCardT/.45,0,1);if(a<=.01)return;const y=tall?H*.28:coarse()?H*.32:H*.2;
    ctx.save();ctx.globalAlpha=a;ctx.fillStyle='rgba(5,8,12,'+(.72*a).toFixed(3)+')';ctx.fillRect(0,y-28,W,78);
    ctx.fillStyle=B.color;ctx.fillRect(0,y-28,W,2);ctx.fillRect(0,y+48,W,2);
    text(B.sub,W/2,y-6,13,'#d9c7a6','center',true);
    ctx.font='bold 36px "SimSun","Songti SC",Georgia,serif';ctx.textAlign='center';ctx.fillStyle=B.color;ctx.fillText(B.title,W/2,y+32);ctx.restore();}
  // 进入新地图时的标题卡：先从黑场淡入，章节的纹章、层名停留一会儿再淡出
  const CH_ART=['carving','shade','flag','bell'];
  function drawTitle(){if(titleT<=0||(L&&L.arena)||state==='menu'||state==='cine'||state==='upgrade'||state==='chest'||state==='shop'||state==='bag'||state==='win'||state==='dead'||(talk&&talk.lines!==TALK.prologue)||sceneA)return;const a=clamp((titleT-1.9)/.7,0,1),b=clamp(titleT/.6,0,1)*clamp((2.6-titleT)/.35,0,1);
    if(a>0){ctx.fillStyle='rgba(4,6,10,'+a.toFixed(3)+')';ctx.fillRect(0,0,W,H);}
    if(b>0){const y=tall?H*.37:H*.45;ctx.globalAlpha=b;drawArt(L.rest?'fire':CH_ART[clamp((L.chapter||1)-1,0,3)],W/2,y-72,48);box(W/2-150,y-14,300,1,'rgba(219,188,135,.45)');text(L.rest?'歇 脚':L.n,W/2,y-24,14,'#c9b28a','center',true);text(L.name,W/2,y+26,34,'#f2e3c4','center',true);text(L.en,W/2,y+50,13,'#b6a58c','center',true);box(W/2-150,y+62,300,1,'rgba(219,188,135,.45)');ctx.globalAlpha=1;}}
  // 剧情插画：旁白的句子带着场景名时铺满画面，换场景时从黑场淡入
  function drawStory(){if(!talk||!sceneA||!SCENES[sceneA])return;ctx.save();ctx.setTransform(scale,0,0,scale,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    const blend=sceneB?clamp(sceneT/(talk.lines===TALK.ending?.95:.45),0,1):1;
    const still=talk.ashFade;
    if(!still&&blend<1&&SCENES[sceneB]){ctx.save();try{SCENES[sceneB]((talk.lastSceneTime||0)+sceneT);}catch(e){}ctx.restore();}
    ctx.save();ctx.globalAlpha=still?1:blend;try{SCENES[sceneA](sceneT);}catch(e){}ctx.restore();ctx.restore();
    ctx.setTransform(scale,0,0,scale,0,0);const bar=Math.max(26,Math.min(62,H*.072));ctx.fillStyle='#05070b';ctx.fillRect(0,0,W,bar);ctx.fillRect(0,H-bar,W,bar);ctx.fillStyle='rgba(232,214,176,.85)';ctx.fillRect(0,bar-1.5,W,1.5);ctx.fillRect(0,H-bar,W,1.5);
    ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<22;i++){const q=(time*.07+i*.053)%1;ctx.globalAlpha=Math.sin(q*Math.PI)*.45;circle((i*149.3)%W,H*q,1.2+(i%3)*.4,i%4?'#ffc98a':'#9ff3e0');}ctx.restore();
    const vg=ctx.createRadialGradient(W/2,H*.45,Math.min(W,H)*.18,W/2,H*.45,Math.max(W,H)*.62);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.58)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    if(still){
      if(blend<1&&still.width===canvas.width&&still.height===canvas.height){
        ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1-blend;ctx.drawImage(still,0,0);ctx.restore();
      }else talk.ashFade=null;
    }
    if(talk.lines===TALK.ending&&sceneA==='ring'&&sceneT<.85)box(0,0,W,H,rgba('#fff8e8',1-sceneT/.85));
  }
  // 每帧的计算 + 绘制累计 2 秒都超过 11ms（手机一帧预算的 2/3）就自动关掉光柱、雾、前景剪影，减少光源和飘尘。
  // 按实际耗时判断，不按帧间隔：iOS 省电模式之类把刷新率限在 30 帧时并不需要降特效
  // Simulation, animation, attack windows and input buffering share one fixed
  // clock. Faster monitors should not rerender a world that hasn't changed.
  let lastMenuPaint=-Infinity,lastPaintMode='',lastPaintWidth=0,lastPaintHeight=0;
  let simAcc=0,fastT=0,lastFxSetting=settings.fx;
