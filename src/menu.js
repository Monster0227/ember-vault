  function showMenu(){relay=null;document.getElementById('stage').classList.remove('mail-run');trial=null;trialPortrait=null;cancelPassage();awaitingFirstStage=false;prologueExit.hidden=true;prisonReveal=null;stopDialogueCue();clearSecretRoom();selectedRoute=false;panel.classList.remove('late');state='menu';paused=false;talk=null;talkBox.hidden=true;credits=null;cine=null;rebinding=null;hud.hidden=true;touch.hidden=true;gainBox.hidden=true;gainT=0;toastQ.length=0;notice.style.opacity=0;messageT=0;titleT=0;sceneA=sceneB='';keys={};clearHeld();if(homecoming){homecoming=null;resize();}renderMenu();}
  let menuAnchor='';
  function bindBack(){panel.querySelectorAll('[data-back]').forEach(b=>b.onclick=menuBack);}
  function menuBack(){rebinding=null;if(panelView==='archive-confirm'){renderArchive();return;}if(panelView==='archive'){renderSettings('menu');return;}if(panelView==='confirm-journey'){renderChars(true);return;}if(panelView==='chapters'&&paused){showPause();return;}beep(420,.05,'sine');if(panelView==='settings'&&menuFrom==='pause'&&state==='play'){showPause();return;}if(state==='menu')renderMenu(true);}
  function renderMenu(returning=false){panelView='menu';const s=loadSave(),sv=s?STAGES[s.stage]:null,items=[];
    if(sv)items.push(['continue','继续旅程',(sv.rest?sv.name:sv.n+' · '+sv.name)+' · '+(CHARS[s.char]||CHARS.lamp).name+(s.cycle?' · 第 '+(s.cycle+1)+' 周目':'')]);
    items.push(['new','新的旅程','选择引灯人'],['chapters','自由选关','五张地图任选'],['post','逐风跑酷',postBest?'最佳 '+trialTime(postBest.time):'解锁逐风信使']);
    const journeys=items.map(([id,label,detail])=>
      '<button class="journey-link" data-menu="'+id+'"><b>'+label+'</b><small>'+detail+'</small></button>'
    ).join('');
    const library=[['trials','守钟试炼'],['prologue','序章回放'],['tutorial','操作练习'],['codex','图鉴与传说'],['settings','设置']];
    const tools=library.map(([id,label])=>'<button data-menu="'+id+'">'+label+'</button>').join('');
    setPanel('<div class="home-scene" aria-hidden="true"><canvas></canvas></div><div class="home-menu"><div class="home-wordmark"><span class="home-seal" aria-hidden="true">'+EMBLEM+'</span><span lang="en">Ember Vault</span></div>'
      +'<h1>余烬地牢</h1><nav class="home-journeys" aria-label="开始游玩">'+journeys+'</nav>'
      +'<nav class="home-tools" aria-label="其他选项">'+tools+'</nav>'
      +(best||clears?'<p class="home-record">'+(clears?'通关 '+clears+' 次　':'')+'最高 '+best+' 分</p>':'')
      +(temporaryStorage?'<p role="status" class="storage-note">'+storageHint()+'</p>':'')
      +'<p class="home-version"><span class="pad-copy">手柄　A 确认　B 返回　·　</span>v'+VERSION+'</p></div>','余烬地牢主菜单',false);
    window.EmberTitle?.mount(panel.querySelector('.home-scene canvas'));panel.querySelectorAll('[data-menu]').forEach(b=>b.onclick=()=>menuPick(b.dataset.menu));
    const anchor=returning&&menuAnchor?'[data-menu="'+menuAnchor+'"]':null;
    if(anchor&&panel.querySelector?.(anchor))focusFirst(anchor);else focusFirst();
  }
  function menuPick(id){menuAnchor=id;unlockAudio();beep(620,.05,'sine');if(id==='continue')continueRun();else if(id==='new'){pickChar=lastChar();pickCycle=0;renderChars();}else if(id==='post')showPost();else if(id==='trials'){trialHero=lastChar();renderTrials();}else if(id==='prologue'){hidePanel();startTalk(TALK.prologue,showMenu);}else if(id==='tutorial')startTutorial();else if(id==='chapters')renderChapters();else if(id==='codex'){panelView='codex';bagTab='dex';renderBag(true);}else if(id==='settings')renderSettings('menu');}
  // In v8 the same gate and lamp stood farther apart. The stairs and bridge keep their original widths.
  function v8RoadPosition(room){
    const {cuts,lengths,v8Lengths}=roadPlans[room.theme];
    function landmarks([first,second],stairFraction){
      const approach=cuts[1]+first,stair=approach+Math.round(second*stairFraction);
      return [0,cuts[0],cuts[0]+Math.round(first*.55),cuts[0]+first,approach,
        stair,stair+1077,approach+second,room.compactExit+180+first+second];
    }
    const old=landmarks(v8Lengths,.52),now=landmarks(lengths,.25);
    return x=>{
      const i=old.findIndex((end,j)=>j>0&&x<=end);
      if(i<0)return now[now.length-1];
      return now[i-1]+clamp((x-old[i-1])/(old[i]-old[i-1]),0,1)*(now[i]-now[i-1]);
    };
  }
  // v2 through v7 stored checkpoints on earlier, compact layouts.
  function migrateRouteSave(s){
    if(s.v>=9)return;
    const room=STAGES[s.stage],journey=s.run||(s.run={});
    if(s.v===8){
      STAGES.forEach((stage,index)=>{
        if(!stage.lesson)return;
        const remap=v8RoadPosition(stage),key='s'+index,old=journey.seen?.[key];
        if(index===s.stage){
          if(Number.isFinite(s.checkX))s.checkX=Math.round(remap(s.checkX));
          if(Number.isFinite(journey.guideX))journey.guideX=Math.round(remap(journey.guideX));
        }
        if(!Array.isArray(old))return;
        const cells=Array(Math.ceil(stage.w/100)).fill(0);
        old.forEach((seen,i)=>{
          if(seen)cells.fill(1,Math.floor(remap(i*100)/100),Math.ceil(remap((i+1)*100)/100));
        });
        journey.seen[key]=cells;
      });
      return;
    }
    if(room.lesson){
      const compact=x=>s.v>=3?x:Math.round(120+clamp((x-120)/(routePace[room.theme].oldExit-120),0,1)*(room.compactExit-120));
      const oldX=compact(Number.isFinite(journey.guideX)?journey.guideX:(s.checkX||120));
      const oldWicks=[...room.compactChecks,room.compactExit];
      const oldCount=s.v>=4?clamp(Math.trunc(journey.litWicks||0),0,oldWicks.length):oldWicks.filter(x=>x<=oldX).length;
      journey.litWicks=oldCount===oldWicks.length?room.wicks.length:room.wicks.findIndex(w=>w.oldIndex===oldCount);
      journey.guideX=roadX(room,oldX);
      if(Number.isFinite(s.checkX)){
        const at=compact(s.checkX);
        const checkpoint=room.compactChecks.reduce((best,x)=>Math.abs(x-at)<Math.abs(best-at)?x:best);
        s.checkX=roadX(room,checkpoint);
      }
    }
    if(journey.seen)STAGES.forEach((stage,index)=>{
      const key='s'+index,old=journey.seen[key],count=Math.ceil(stage.w/100);
      if(!Array.isArray(old)||old.length===count||!old.length)return;
      const cells=Array(count).fill(0),compactWidth=stage.lesson?stage.compactExit+180:stage.w,plan=stage.lesson&&roadPlans[stage.theme];
      for(let i=0;i<count;i++){
        let x=Math.min(stage.w-.01,(i+.5)*100);
        if(plan)for(let j=plan.cuts.length-1;j>=0;j--){
          const start=plan.cuts[j]+plan.lengths.slice(0,j).reduce((a,b)=>a+b,0);
          if(x>=start+plan.lengths[j])x-=plan.lengths[j];else if(x>=start){x=-1;break;}
        }
        if(x>=0)cells[i]=old[Math.min(old.length-1,i===count-1?old.length-1:Math.floor(x*old.length/compactWidth))]?1:0;
      }
      journey.seen[key]=cells;
    });
  }
  function continueRun(selected=false){const s=loadSave(selected);if(!s)return;migrateRouteSave(s);selectedRoute=selected;cycle=s.cycle||0;reset(true,s.char);const e=(!s.coda&&s.boss?.defeated&&s.afterBoss)||s.e;Object.assign(p,{max:e.max,hp:e.hp,damage:e.damage,potions:e.potions,soul:e.soul||0,shards:e.shards||0,plateHits:e.plateHits||0,leechKills:e.leechKills||0,skills:Object.assign({},p.skills,e.skills)});embers=e.embers;score=e.score;kills=e.kills;bag=Object.assign({bomb:0,knife:0,frost:0},e.bag);relics=Object.assign({},e.relics);keepsakes=Object.assign({},e.keep);
    if(USES.includes(s.selectedItem))sel=s.selectedItem;
    if(s.run){run.guided=!!s.run.guided;run.awakened=s.run.awakened||0;const slot=s.run.practiceSlot;run.practiceSlot=Number.isInteger(slot)&&slot>0&&slot<=(run.guided?run.awakened:3)&&slot<=3?slot:0;run.lessonMask=lessonsRead()|((s.run.lessonMask||0)&15);run.marker=typeof s.run.marker==='string'?s.run.marker:'';['seen','maps','found','visited'].forEach(k=>{if(s.run[k])run[k]=s.run[k];});run.firstElite=!!s.run.firstElite;run.keeper=s.run.keeper;run.time=s.run.time||0;run.deaths=s.run.deaths||0;run.shortcut=!!s.run.shortcut;run.coachSkip=!!s.run.coach;['2','3','4'].forEach(n=>{if(s.run['c'+n])run['chapter'+n]=true;});}introSeen=true;loadStage(s.stage,true);restoreFloor(s.floor);
    if(L.wicks){
      const previous=Math.trunc(s.run?.litWicks||0);
      run.litWicks=clamp(previous,0,L.wicks.length);
      if(L.wicks[run.litWicks]?.sentry){
        const party=s.run?.wardParty;
        if(s.v>=6&&Array.isArray(party)&&party.length&&party.every(Number.isInteger)){
          // A defeated member of a former wave already pays for today's single guard.
          run.wardParty=[clamp(Math.min(...party),0,patrolHP)];
        }else if(s.v===5&&Number.isInteger(s.run?.wardLeft)){
          run.wardParty=[s.run.wardLeft>0?patrolHP:0];
        }
      }
      run.doorLift=run.litWicks===L.wicks.length?1:0;
      extendRoadBridge(false);
    }
    if(s.checkX!=null){p.checkX=s.checkX;checkpoint=true;L.checkpoint=s.checkX;p.x=s.checkX+20;p.y=checkpointFeet(s.checkX)-p.h;p.safeX=p.x;p.safeY=p.y;cam=clamp(p.x-W*.46,0,Math.max(0,WORLD-W));}
    if(s.boss&&Number.isFinite(s.boss.hp)){
      const b=enemies.find(e=>e.type==='boss'&&!e.dead);
      if(b){
        const oldMax=s.boss.max;
        const remaining=Number.isFinite(oldMax)&&oldMax>0?b.max*s.boss.hp/oldMax:s.boss.hp;
        b.hp=clamp(Math.round(remaining),1,b.max);b.phase=s.boss.phase||0;b.rage=!!s.boss.rage;b.phase3=!!s.boss.phase3;
      }
    }
    if(s.coda&&s.coda===exitStory(L)){
      const boss=enemies.find(e=>e.type==='boss');
      if(boss){boss.dead=true;boss.dieT=0;sealK=gateK=0;}
      p.x=(L.seal||L.exit)+18;cam=clamp(p.x-W*.54,0,Math.max(0,WORLD-W));
      followEmber(0,true);playExitStory(s.coda);return;
    }
    if(s.boss?.defeated&&L.arena){
      const b=enemies.find(enemy=>enemy.type==='boss');
      if(b){
        entry=s.e;
        Object.assign(b,{dead:true,hp:0,dieT:0,rewarded:!!s.boss.rewarded});
        flags.boss=true;sealK=gateK=0;
        p.x=clamp(b.origin,L.gate+40,L.seal-100);p.y=b.floor-p.h;
        p.safeX=p.x;p.safeY=p.y;cam=clamp(p.x-W*.5,0,Math.max(0,WORLD-W));
        followEmber(0,true);saveRun();syncHud();
        if(b.rewarded)say('首领已击败 · 从东侧铁闸继续 →',3);
        else tellBossVictory(b);
        return;
      }
    }
    // Continue restores the supplies in hand. An explicit floor retry still uses entry.
    const supplies=s.supplies;
    if(supplies){
      if(Number.isFinite(supplies.hp)&&supplies.hp>0)p.hp=Math.min(p.max,supplies.hp);
      if(Number.isInteger(supplies.potions)&&supplies.potions>=0)p.potions=supplies.potions;
      if(Number.isInteger(supplies.soul))p.soul=clamp(supplies.soul,0,3);
      for(const id of USES){const count=supplies.bag?.[id];if(Number.isInteger(count)&&count>=0)bag[id]=count;}
    }
    if(!bag[sel])sel=USES.find(id=>bag[id])||sel;
    followEmber(0,true);saveRun();syncHud();say('继续上次的旅程 · '+(checkpoint?'从钟火':'')+(L.rest?L.name:L.n+' · '+L.name),3);}
  function startJourney(ch,cyc){
    selectedRoute=false;prisonReveal=null;if(!clears)cyc=0;if(!CHARS[ch])ch='lamp';
    cycle=cyc||0;reset(true,ch);lastWrittenSave=null;awaitingFirstStage=true;prologueExit.hidden=false;
    introSeen=true;
    startTalk(TALK.prologue,()=>{
      note('lore','prologue');
      if(prisonReveal)beginPrisonJourney();else scenePass(beginPrisonJourney);
    });
    talk.landInPrison=true;
  }
  function confirmJourney(ch,cyc){
    if(!charOpen(ch)){renderChars();return;}
    const old=loadSave();
    if(!old){startJourney(ch,cyc);return;}
    const room=STAGES[old.stage],hero=CHARS[old.char]||CHARS.lamp;
    panelView='confirm-journey';
    setPanel('<div class="sheet dialog-panel"><h1 id="replace-title">开始新的旅程？</h1>'
      +'<p class="intro" id="replace-note">当前主线存档是「'+room.name+'」的'+hero.name+'。进入第一关时才会覆盖它，序章中途退出仍可继续旧旅程。</p>'
      +'<div class="panel-actions"><button class="secondary" id="keep-journey">取消，返回选角</button><button class="primary" id="replace-journey">确认开始新旅程</button></div></div>');
    document.getElementById('keep-journey').onclick=()=>renderChars(true);
    document.getElementById('replace-journey').onclick=()=>startJourney(ch,cyc);focusFirst('#keep-journey');
  }
  function selectLevel(room){
    // Bank the active journey before changing slots. Keep the chosen bearer and use the new chapter's supplies.
    const ch=paused?p.char:lastChar();
    if(paused)saveRun();
    selectedRoute=true;cycle=0;unlockAudio();
    startChapter(room.chapter,room,ch);
  }
  // 守钟试炼只读角色与首领数据，不读取或写入旅程进度。
