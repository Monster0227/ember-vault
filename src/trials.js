  const arenas=STAGES.map((r,i)=>r.arena?i:-1).filter(i=>i>=0);
  const trials=arenas.map(i=>STAGES[i].bossKind).concat('rush');
  const trialNames=['守锁兽','溺灯','无名旗手','沉钟典狱长','四钟连战'];
  const trialNotes=[
    '避开冲锋，等它撞上铁闸。铜壳失去平衡时，贴身反击。',
    '拉开距离避开腐水。灯罩沉下去时，留意脚下的涟漪。',
    '横移躲过依次升起的灵枪。旗芯发亮时，跳起来攻击高处。',
    '跃过地波，翻滚穿过高大的钟声。挥击可以斩断飞来的魂火。',
    '依次迎战四位守钟者。共两瓶药。每场胜利回复两格生命、补满魂火，再选强化或治疗。'
  ];
  let trial=null,trialPick=0,trialHero='lamp',trialPortrait=null;
  function trialTime(seconds){
    const ticks=Math.max(0,Math.round(seconds*100));
    return String(Math.floor(ticks/6000)).padStart(2,'0')+':'+String(Math.floor(ticks/100)%60).padStart(2,'0')+'.'+String(ticks%100).padStart(2,'0');
  }
  function getTrialRecord(){
    try{
      const r=JSON.parse(localStorage.getItem('ember:trial:'+trials[trialPick]+':'+trialHero));
      if(r&&Number.isFinite(r.time)&&r.time>0&&r.time<=86400)return r;
    }catch(e){}
    return null;
  }
  function renderTrials(focus){
    const i=trialPick,kind=trials[i],rush=i===4;
    const room=STAGES[arenas[rush?3:i]],bestRun=getTrialRecord();
    const hero=CHARS[trialHero],color=rush?'#ffda8d':BOSSES[kind].color;
    panelView='trials';
    const list=trialNames.map((name,j)=>
      '<button data-duel="'+j+'" aria-pressed="'+(j===i)+'">'+
        (j===4?EMBLEM:'<img alt="" src="'+portrait(trials[j])+'">')+
        '<span>'+name+'</span></button>').join('');
    const heroes=Object.values(CHARS).filter(c=>charOpen(c.id)).map(c=>'<button data-bearer="'+c.id+'" aria-pressed="'+(trialHero===c.id)+'">'+c.name+'</button>').join('');
    setPanel('<div class="sheet duel" style="--brass:'+color+'">'+
      '<div class="duel-head"><h1>守钟试炼</h1><button class="secondary" data-back>返回</button></div>'+
      '<div class="duel-body"><div class="duel-art" style="background-image:url('+sceneSrc(room.theme)+')">'+
      '<canvas width="800" height="540" id="duel-pose" aria-hidden="true"></canvas>'+
      '<div class="duel-caption"><h2>'+trialNames[i]+'</h2><p>'+trialNotes[i]+'</p></div></div>'+
      '<div class="duel-choices" role="group" aria-label="选择试炼">'+list+'</div></div>'+
      '<div class="duel-bottom"><div class="duel-party"><div role="group" aria-label="选择角色">'+heroes+'</div>'+
      '<div class="duel-record" aria-live="polite">'+(bestRun?'最佳 '+trialTime(bestRun.time)+(bestRun.perfect?'　无伤达成':''):'固定装备 · '+(hero.hp+1)+' 格生命 · 全技能')+'</div></div>'+
      '<button id="duel-go" class="primary">开始试炼 <span>↗</span></button></div>'+
      '<p class="duel-foot">单独计时，不影响主线和自由选关。'+(controller.active?'　LB / RB 切换首领　A 确认':coarse()?'':'　← → 切换首领　↑ ↓ 选择　回车确认')+'</p></div>');
    bindBack();
    panel.querySelectorAll('[data-duel]').forEach(b=>b.onclick=()=>{trialPick=+b.dataset.duel;beep(400+60*trialPick,.075,'sine');renderTrials('[data-duel][aria-pressed="true"]');});
    panel.querySelectorAll('[data-bearer]').forEach(b=>b.onclick=()=>{trialHero=b.dataset.bearer;beep(540,.05,'sine');renderTrials('[data-bearer][aria-pressed="true"]');});
    document.getElementById('duel-go').onclick=startTrial;
    trialPortrait=document.getElementById('duel-pose');paintTrialPortrait();
    focusFirst(focus||'#duel-go');
  }
  function paintTrialPortrait(){
    if(!trialPortrait||panelView!=='trials')return;
    const original=ctx;
    try{
      ctx=trialPortrait.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,800,540);
      const single=trialPick!==4;
      const drawOne=(k,x,y,h,mirror)=>{
        const actor=fakeFoe(k),size=BOSS_SIZE[k],s=h/size[1];
        actor.face=mirror?-1:1;
        ctx.save();ctx.translate(x,y);ctx.scale(mirror?-s:s,s);
        const halo=ctx.createRadialGradient(0,-size[1]*.52,0,0,-size[1]*.52,size[1]);
        halo.addColorStop(0,BOSSES[k].color+'99');halo.addColorStop(1,BOSSES[k].color+'00');
        ctx.fillStyle=halo;ctx.fillRect(-size[1]*1.2,-size[1]*1.6,size[1]*2.4,size[1]*2.2);
        ctx.fillStyle='#0b131bcc';ctx.beginPath();ctx.ellipse(0,0,size[0]*.64,5,0,0,TAU);ctx.fill();
        drawBossModel(actor,BOSS_PAL[k]);ctx.restore();
      };
      if(single)drawOne(trials[trialPick],395,356,[207,236,211,246][trialPick],false);
      else{drawOne('brood',254,315,169,false);drawOne('standard',538,336,157,true);drawOne('warden',404,342,240,false);drawOne('lock',175,358,121,false);}
    }finally{ctx=original;}
  }
  function startTrial(){
    unlockAudio();cancelPassage();trialPortrait=null;lastWrittenSave=null;
    const rush=trialPick===4;
    trial={rush,index:rush?0:trialPick,seconds:0,hits:0,dodges:0,cleared:0,edge:0,ready:0,split:0,splits:[]};
    cycle=0;selectedRoute=false;reset(true,trialHero);
    p.max=p.hp=(CHARS[trialHero].hp+1)*LIFE;p.potions=rush?2:1;
    nextTrialFight();
  }
  function nextTrialFight(){
    const index=trial.index;
    p.damage=CHARS[p.char].dmg+index*5+trial.edge;p.soul=3;
    loadStage(arenas[index],true);const b=enemies.find(e=>e.type==='boss');
    trial.ready=1.5;trial.split=trial.seconds;
    Object.assign(p,{x:514,safeX:514,face:1,castCd:0});
    flags.boss=true;gateK=sealK=1;checkpoint=false;
    b.max=b.hp=Math.round(b.max*[1.49,1.4,1.31,1.28][index]);b.cd=.36;b.signature=-1;titleT=0;bossCardT=0;messageT=0;notice.style.opacity=0;gainBox.hidden=true;gainT=0;toastQ.length=0;
    cam=clamp(674-W*.5,0,Math.max(0,WORLD-W));followEmber(0,true);
    hudKey='';syncHud();bossCue('enter');
  }
  function trialBack(){
    showMenu();renderTrials();
  }
  function pauseTrial(){
    showPanel('试炼暂停',trialNames[trial.index]+'　'+trialTime(trial.seconds),'继续试炼',togglePause,[
      {label:'重新挑战',fn:startTrial},{label:'选择试炼',fn:trialBack},{label:'设置',fn:()=>renderSettings('pause')},{label:'回到开始界面',fn:showMenu}
    ]);focusFirst();
  }
  function showTrialReport(s,won,title,note,label,proceed,alts){
    const color=BOSSES[trials[s.index]].color;
    const board=s.rush?'<div class="bout-splits" aria-label="四场用时">'+trials.slice(0,4).map((id,i)=>{
      const done=i<s.cleared,active=i===s.index;
      return '<div class="'+(done?'cleared':active?'lost':'')+'"><img alt="" src="'+portrait(id)+'">'+
        '<small>'+trialNames[i]+'</small><b>'+(done?trialTime(s.splits[i]):active?'未通过':'—')+'</b></div>';
    }).join('')+'</div>':'';
    const image=sceneSrc(STAGES[arenas[s.index]].theme);
    const selection=alts.map((a,i)=>'<button class="secondary'+(alts.length>2&&i===0?' soup':'')+'" id="alt-'+i+'">'+a.label+'</button>').join('');
    setPanel('<section class="sheet dialog-panel bout" style="--accent:'+color+'">'+
      '<div class="bout-scene'+(won?'':' defeat')+'" style="background-image:url('+image+')">'+
      '<img alt="" src="'+portrait(trials[s.index])+'"><div><small>'+CHARS[p.char].name+' · '+trialNames[trialPick]+'</small>'+
      '<h1>'+title+'</h1><b class="trial-clock">'+trialTime(s.seconds)+'</b></div></div>'+
      '<div class="bout-page">'+board+
      '<div class="bout-counts"><span>受伤 <b>'+s.hits+'</b> 次</span><span>极限闪避 <b>'+s.dodges+'</b> 次</span></div>'+
      '<p class="bout-note">'+note+'</p><div class="bout-choices">'+
      '<button class="primary" id="main-action">'+label+' <span>↗</span></button>'+selection+'</div></div></section>');
    document.getElementById('main-action').onclick=proceed;
    alts.forEach((item,i)=>document.getElementById('alt-'+i).onclick=item.fn);focusFirst();
  }

  function trialResult(won){
    const s=trial;if(!s)return;
    if(won){s.splits[s.index]=Math.max(0,s.seconds-s.split);s.cleared++;}
    const finished=won&&(!s.rush||s.cleared===4);
    let title=won?['第一钟响','第二钟响','第三钟响','第四钟响'][s.index]:'灯火将熄',note='',fresh=false;
    if(finished){
      const last=getTrialRecord();fresh=!last||s.seconds<last.time;
      const record={time:fresh?s.seconds:last.time,perfect:s.hits===0||!!last?.perfect};
      try{localStorage.setItem('ember:trial:'+trials[trialPick]+':'+trialHero,JSON.stringify(record));}catch(e){}
      title=s.hits===0?'无伤胜利':s.rush?'四钟齐鸣':'试炼完成';
      note=fresh?(last?'刷新个人最佳 · 快了 '+trialTime(last.time-record.time):'初次告捷 · 已记下最佳用时'):'个人最佳 · '+trialTime(record.time);
      if(temporaryStorage)note+='。当前为临时存档，退出前请导出。';
    }else if(won)note='下一战 · '+trialNames[s.index+1]+'　生命 '+Math.min(p.max,p.hp+2*LIFE)/LIFE+' / '+p.max/LIFE+'<br>已计入战后恢复的两格生命。';
    else note=deathWhy+'。'+(s.rush?' 已通过 '+s.cleared+' / 4 场。':'');
    panelView='trial-result';state=won?'win':'dead';paused=false;
    hud.hidden=touch.hidden=chestBtn.hidden=gainBox.hidden=true;notice.style.opacity=0;keys={};clearHeld();
    const next=(power)=>{
      if(state!=='win'||!trial||trial!==s||s.index>=3)return;
      s.index++;if(power)s.edge+=6;
      p.hp=Math.min(p.max,p.hp+(power?2:4)*LIFE);nextTrialFight();
    };
    const extras=[{label:'选择试炼',fn:trialBack},{label:'回到开始界面',fn:showMenu}];
    if(won&&!finished&&p.hp+2*LIFE<p.max)extras.unshift({label:'温汤 · 额外恢复两格生命',fn:()=>next(false)});
    showTrialReport(s,won,title,note,won&&!finished?'淬火 · 余下战斗攻击 +6':'再试一次',
      won&&!finished?()=>next(true):startTrial,extras);
  }
  function trialTick(dt){
    if(!trial||state!=='play')return false;
    if(trial.ready>0){
      const old=trial.ready;trial.ready=Math.max(0,trial.ready-dt);
      if(old>.75&&trial.ready<=.75)beep(560,.12,'sine');
      // Direction and sustained attack may already be physically held. A tap
      // during the count-in is ignored, but holding must not require a re-press.
      if(!trial.ready)beep(940,.2,'sine');
      return true;
    }
    trial.seconds+=dt;return false;
  }
  function paintTrialTime(){
    if(!trial||state!=='play')return;
    const b=BOSSES[L.bossKind],y=tall?H*.205:(coarse()?H*.14:72);
    const label=(trial.rush?(trial.index+1)+' / 4　':'')+trialTime(trial.seconds);
    ctx.save();const unit=combatTypeScale();
    ctx.translate(W/2,y);ctx.scale(unit,unit);ctx.translate(-W/2,-y);
    ctx.font='bold 17px Consolas,monospace';ctx.textAlign='center';ctx.textBaseline='middle';
    const tw=Math.max(98,ctx.measureText(label).width+30);
    box(W/2-tw/2,y-14,tw,28,'rgba(6,14,22,.84)');box(W/2-tw/2,y+13,tw,1,b.color);
    ctx.fillStyle='#fff1d2';ctx.fillText(label,W/2,y);
    if(trial.ready>0){
      const y0=y+((tall?H*.37:H*.44)-y)/unit;
      const title=trial.ready>.48?trialNames[trial.index]:'交锋';
      ctx.font='bold 32px "KaiTi","STKaiti",serif';ctx.fillStyle=b.color;
      ctx.shadowColor='#000';ctx.shadowBlur=6;ctx.fillText(title,W/2,y0);
    }
    ctx.restore();
  }
