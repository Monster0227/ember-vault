  function loadStage(n,quiet){slowMo=0;p.counter=0;p.dtrail=[];stage=n;L=n<0?(relay?.road||TUTORIAL):STAGES[n];ward=null;run.wardParty=null;run.litWicks=0;run.doorLift=0;T=THEMES[L.theme];prep(T);WORLD=L.w;decor=makeDecor();PAL={guard:Object.assign({},GUARD,T.guard),archer:Object.assign({},ARCHER,T.archer)};PAL.elite=Object.assign({},PAL.guard,ELITE_TINT);{const F=FOE_THEME[L.theme]||{};PAL.flyer=Object.assign({},FLYER,F.flyer);PAL.shield=Object.assign({},PAL.guard,SHIELDP,F.shield);PAL.caster=Object.assign({},CASTER,F.caster);PAL.bomber=Object.assign({},BOMBER,F.bomber);PAL.crawler=Object.assign({},CRAWLER,F.crawler);PAL.hanger=Object.assign({},HANGER,F.hanger);PAL.lurker=LURKER;PAL.spear=SPEAR;}
    itemBelt.hidden=true;beltTime=0;
    if(!bag[sel])sel=USES.find(id=>bag[id])||sel;
    clearSecretRoom();
    platforms=[];let x0=0;L.gaps.concat([[L.w,L.w]]).forEach(g=>{platforms.push({x:x0,y:FLOOR,w:g[0]-x0,h:160,groundBlock:true});x0=g[1];});
    L.plats.forEach(([x,y,w,deck])=>platforms.push({x,y,w,h:22,deck}));(L.terrain||[]).forEach(a=>platforms.push({x:a[0],y:a[2],w:a[1],h:FLOOR-a[2],solid:true}));layGround();
    (L.movers||[]).forEach(m=>platforms.push({x:m[0],y:m[1],w:m[2],h:16,ddx:0,ddy:0,mv:{x0:m[0],y0:m[1],dx:m[3],dy:m[4],per:m[5],ph:m[6]||0}}));(L.crumbles||[]).forEach(c=>platforms.push({x:c[0],y:c[1],w:c[2],h:18,cr:{st:0,t:0,y0:c[1]}}));
    const caches={prison:[360,1560,3330],sewers:[560,1750,3520],ramparts:[680,2240,3850],ossuary:[610,1720,3860],tower:[620,1820,3370]};breakables=(L.arena?[]:(L.caches||caches[L.theme]||[]).concat(L.moreCaches||[])).map((x,i)=>({x:x,y:FLOOR,kind:((i+stage)%3+3)%3,broken:false}));
    if(L.roadGate&&!run.found?.['latch'+stage]){
      const gate={x:L.roadGate.x,y:320,w:32,h:160,solid:true,roadGate:true};
      platforms.push(gate);
      breakables.push({x:gate.x-31,y:FLOOR,kind:0,gate,broken:false});
    }
    // 二周目起，每三个狱卒里有一个换成精英
    let guardIndex=0;enemies=L.ens.map(a=>enemy(a[0],a[1],a[2],cycle&&a[2]==='guard'&&guardIndex++%3===1?Object.assign({},a[3],{elite:true}):a[3]));
    chests=L.chests.map(cache=>{
      const key='chest:'+n+':'+cache.slot;
      return {...cache,key,open:!!run.found?.[key]};
    });
    if(run.marker&&!chests.some(c=>c.key===run.marker&&!c.open))run.marker='';
    traps=(L.traps||[]).map(t=>{const o=Object.assign({},t,{t:((t.ph||0)+(cycle?cycle*.17%1:0))*(t.per||3)});if(!cycle&&L.lesson&&!t.teach&&o.per){const pace=routePace[L.theme].trapPeriod;o.per*=pace;o.t*=pace;}if(cycle>0&&!L.arena){const shift=Math.min(140,22*cycle);if(o.per)o.per=Math.max(1.35,o.per*(1-.05*Math.min(cycle,8)));if(o.x!=null&&!o.teach)o.x+=shift;if(o.x0!=null){o.x0+=shift;o.x1+=shift;}}return o;});signAt=-1;secrets=(L.secrets||[]).map((a,i)=>({x:a[0],y:a[1]||FLOOR,reward:a[2],hp:3,claimed:run.found?.['s'+n+':'+i]===true,open:!!(run.found&&run.found['s'+n+':'+i]),t:1,shake:0}));
    Object.assign(p,{x:120,y:FLOOR-p.h,vx:0,vy:0,face:1,jumps:0,ground:true,coyote:FEEL.coyote,buffer:0,cutQueued:false,jumpRising:false,roll:0,rollFromGround:false,rollCd:0,attack:0,atkCd:0,combo:0,comboT:0,castCd:0,drop:null,inv:0,hit:new Set(),hurtT:0,landT:0,trail:[],cape:null,safeX:120,safeY:FLOOR-p.h,dash:0,ringT:0,domeT:0,on:null,checkX:null,bowDraw:0,bowRecoil:0,aimTarget:null,aimReady:false,bowAngle:0,kbT:0});
    shots=[];shotsPool.clear();waves=[];particles=[];particlesPool.clear();floats=[];floatsPool.clear();orbs=[];fx=[];chunks=[];hazards=[];loot=[];gateK=0;sealK=L.arena?1:0;bossCardT=0;revealC=null;keys={};clearHeld();cam=0;shake=0;hitstop=0;paused=false;checkpoint=false;nearChest=false;nearKind='';hudKey='';bellRing=0;
    viewY=verticalBase;
    flags={};if(L.lore&&(keepsakes[L.lore.id]||(L.lore.id==='shade'&&run.found?.shadeHome)))flags.lore=true;
    p.windUsed=false;thrown=[];clearItemEffects();offers=[];chestC=null;talk=null;talkBox.hidden=true;cine=null;credits=null;flashT=0;bandId='';arm={};delete run['les'+stage];run.lessonSaid=-1;
    if(L.rest){
      const free=relicPool().filter(id=>!relics[id]),r=rng(runSeed+n*131),stock=run.found?.['stall'+n];
      shopRelic=stock&&(stock.relic===''||ITEMS[stock.relic]?.kind==='relic')?stock.relic:free.length?free[Math.floor(r()*free.length)]:'';
      flags.sold=!!stock?.sold;flags.sharpened=!!stock?.sharpened;
    }
    entry=journeySnapshot();
    followEmber(0,true);state='play';hidePanel();panel.classList.remove('late');panelView='';hud.hidden=false;touch.hidden=!coarse();chestBtn.hidden=true;titleT=2.6;if(!quiet)saveRun();syncHud();}
  function updateChapterButtons(){for(let i=1;i<=4;i++){const b=document.getElementById('chapter-'+i);if(b)b.disabled=i>unlocked;}}
  function unlockChapter(n){if(trial||selectedRoute||n<=unlocked)return;unlocked=Math.min(4,n);try{localStorage.setItem('ember:unlocked',String(unlocked));}catch(e){}updateChapterButtons();}
  function startChapter(n,room,ch=lastChar()){if(!room&&n>unlocked)return;const C=CHARS[ch];if(n===1){reset(true,ch);run.chapter1=true;saveRun();startTalk(CHAPTERS[0].story);return;}reset(true,ch);p.damage=C.dmg+(n-1)*9;p.max=(C.hp+n-1)*LIFE;p.hp=p.max;p.potions=2;p.soul=3;gain('bomb',2,true);gain('knife',2,true);['key','glass','ribbon'].slice(0,n-1).forEach(id=>gain(id,1,true));sel='bomb';const idx=room?STAGES.indexOf(room):STAGES.findIndex(q=>q.chapterStart&&q.chapter===n);loadStage(idx);run['chapter'+n]=true;if(L.chapterStart)startTalk(CHAPTERS[n-1].story);}
  let passage=null;
  function scenePass(fn){if(passage)return;keys={};clearHeld();passage={t:0,changed:false,fn:fn};document.getElementById('scene-fade').hidden=false;}
  function cancelPassage(){passage=null;const fade=document.getElementById('scene-fade');fade.hidden=true;fade.style.opacity=0;}
  function exitStory(room){
    return room===ramparts?'ramparts':room.bossKind;
  }
  function playExitStory(id){
    Object.assign(p,{face:1,vx:0,vy:0,roll:0,dash:0,attack:0,bowDraw:0,hurtT:0,bowRecoil:0});
    if(id==='warden'){finish(true);return;}
    messageT=0;notice.style.opacity=0;titleT=0;shake=0;
    gainBox.hidden=true;gainT=0;toastQ.length=0;chestBtn.hidden=true;
    startTalk(CHAPTER_CODAS[id],()=>scenePass(enterNextStage),false,{auto:true,coda:id,delay:.4});
  }
  function nextStage(){
    if(passage||talk||state!=='play')return;
    if(STAGES[stage+1])scenePainting(STAGES[stage+1].theme);
    const id=exitStory(L);
    if(!id){scenePass(enterNextStage);return;}
    // Bank the actual gear at the threshold. Reloading here resumes the story before entering the next room.
    saveRun(id);playExitStory(id);
  }
  function finishTutorial(){scenePass(completeTutorial);}
  function passageTick(dt){const q=passage;q.t+=dt;const a=q.t<.32?q.t/.32:q.t<.46?1:Math.max(0,1-(q.t-.46)/.42);document.getElementById('scene-fade').style.opacity=a;if(!q.changed&&q.t>=.32){q.changed=true;q.fn();keys={};clearHeld();}if(q.t>=.88)cancelPassage();}
  function enterNextStage(){if(L.tutorial){completeTutorial();return;}if(stage>=STAGES.length-1)return;loadStage(stage+1);beep(440,.3);if(L.chapterStart&&L.chapter>1&&!run['chapter'+L.chapter]){run['chapter'+L.chapter]=true;startTalk(CHAPTERS[L.chapter-1].story);return;}
    say(L.rest?'篝火补给，烛叟卖货。穿过右侧的门继续。':L.intro||L.name,3);}
  function retryStage(){
    const keptWicks=L.shortcut&&run.shortcut?Math.min(run.litWicks,L.shortcut.wicks):0;
    const s=entry;p.shards=s.shards||0;run.found=Object.assign({},s.found||{});run.maps=Object.assign({},s.maps||{});p.max=s.max;p.hp=Math.max(s.hp,Math.ceil(s.max/(2*LIFE))*LIFE);p.plateHits=s.plateHits;p.leechKills=s.leechKills;p.damage=s.damage;p.potions=s.potions;p.skills=Object.assign({},s.skills);p.soul=s.soul;embers=s.embers;score=s.score;kills=s.kills;bag=Object.assign({},s.bag);relics=Object.assign({},s.relics);keepsakes=Object.assign({},s.keep);loadStage(stage,true);
    if(keptWicks)run.litWicks=keptWicks;
    saveRun();say(L.name+' · 再来一次',2.5);}
  // ---- 对话：底部对话框，逐字显示；E / 空格 / J / 回车 / 点一下：先显示整句，再翻到下一句；Esc 跳过 ----
  // keep：不切到 talk 状态（结局旁白在 win 状态下播放）。说话人有头像就显示在对话框左边；句子带场景时铺插画
  // 文本按标点停顿，自动翻页留出阅读时间。
