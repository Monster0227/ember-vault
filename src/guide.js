  function startTutorial(){cycle=0;reset(true,lastChar());for(const id of USES)bag[id]=1;run.guided=false;p.soul=3;loadStage(-1);say(L.signs[0].t(),4);}
  function completeTutorial(){
    if(loadSave()){showMenu();return;}
    reset(true,p.char);beep(440,.3);beginPrisonJourney();
  }
  function beginPrisonJourney(){
    if(awaitingFirstStage){
      const prior=loadSave();if(prior)try{localStorage.setItem(BACKUP_SLOT,JSON.stringify(prior));}catch(e){}
      awaitingFirstStage=false;prologueExit.hidden=true;
      try{localStorage.setItem('ember:char',p.char);}catch(e){}
    }
    if(postBest){embers=postBest.seals===18?120:60;entry=journeySnapshot();}
    run.awakened=0;run.guided=true;hudKey='';run.chapter1=true;try{run.lessonMask=lessonsRead();}catch(e){}saveRun();
    titleT=0;
    say((coarse()?'向右推摇杆':'按 '+K('right')+' 向右走')+'，沿灰管找石匠。续亮沿路的灯，东门就会开。',4);
    if(p.char==='bow'&&bag.knife)showGain('knife',bag.knife);
  }
  const prisonLessons=[
    {x:250,bit:2,action:'jump',tip:'跳上矮台，或沿平地走'},
    {x:480,bit:4,action:'attack',tip:'靠近有标记的守卫，攻击会自动转向它'},
    {x:1130,bit:8,action:'roll',tip:'下一名守卫会主动出招，看到刀光时翻滚'}
  ];
  function teachOnRoad(){
    if(!run.guided||L.tutorial)return;
    if(L===prison&&!flags.heardMason&&!run.found?.['road:mason']&&p.x>=327&&p.x<448){
      flags.heardMason=true;
      soundAshPipe();
      say('补桥石匠放下了小锤。'+(coarse()?'靠近点「交谈」':'靠近按 '+K('interact')+' 交谈'),3);
    }
    const chapter=L.chapter||1;
    const unlocked=Math.min(3,chapter>1?chapter:(stage!==0||p.x>=1430?1:0));
    if(unlocked>run.awakened){
      run.awakened=unlocked;p.soul=Math.max(p.soul,unlocked);
      if(coachDone||run.coachSkip){
        const id=CHARS[p.char].skills[unlocked-1];
        toast('sk_'+id,'习得 · '+SKILLS[id].name,'在行囊里点这个技能可以练习。');
        run.practiceSlot=0;
      }else run.practiceSlot=unlocked;
      hudKey='';saveRun();return;
    }
    if(stage!==0||coachDone||run.coachSkip)return;
    const mask=run.lessonMask||0;
    for(const lesson of prisonLessons){
      if((mask&lesson.bit)||p.x<lesson.x||p.x>lesson.x+145)continue;
      run.lessonMask=mask|lesson.bit;try{localStorage.setItem('ember:road-lessons',String(run.lessonMask));}catch(e){}saveRun();
      const tip=lesson.action==='attack'&&p.char==='bow'?'轻点射一箭，按住连射，每第三箭穿透。'+(coarse()?'摇杆朝上或下时点攻击挥刀':'按住 '+K('up')+' 或 '+K('down')+' 攻击挥刀'):lesson.tip;
      say(controlLabel(lesson.action)+'　'+tip,3);break;
    }
  }
  // 教学房：石门关着，直到这间屋里唯一的机关预警并触发过一次。人已经在门东边（存档、传送）则门算开过。
  function lessonTick(){if(!L||!L.lesson||L.arena||L.rest)return;
    if(L.lesson.practiceX){
      if(run.lessonSaid!==stage&&Math.abs(p.x-L.lesson.practiceX)<110){run.lessonSaid=stage;say(L.lesson.hint,3);}
      return;
    }
    const door=L.lesson.door,trap=traps.find(t=>t.teach);if(p.x>door+48)run['les'+stage]=1;if(run['les'+stage])return;
    if(trap){const u=trap.t/(trap.per||3);if(trap.warn||(trap.k==='ballista'&&u>.45)||(trap.k==='piston'&&u>.7))trap.sawWarn=true;const hot=!!(trap.up||trap.on||(trap.k==='ballista'&&trap.kick>0)||(trap.k==='piston'&&u>=.86&&u<.94));if(trap.sawWarn&&hot){run['les'+stage]=1;flags.lessonLiftAt=time;say('石门开了 · 带上火种向东，靠近灯台续火',4);beep(520,.12,'sine');return;}}
    if(p.x+p.w>door-6&&p.x<door+40){p.x=door-p.w-8;if(p.vx>0)p.vx=0;}if(run.lessonSaid!==stage&&p.x<door){run.lessonSaid=stage;say(L.lesson.hint,4.2);}}
