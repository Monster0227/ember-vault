  function say(t,s){notice.textContent=t;messageT=s||3;notice.style.opacity=1;}
  function clearHeld(){releaseController();inputQueue.clear();held={};itemGesture=null;document.querySelectorAll('[data-action]').forEach(b=>b.classList.remove('held'));stickEnd();}
  // 新的一局：从第一层开始
  // ch：角色（不给就沿用当前角色，默认小引灯人）。第一次玩：开场旁白 → 监牢中的安全练习路段
  function reset(boot,ch){const guideRestart=boot===false&&run&&run.guided;if(passage&&!passage.changed)cancelPassage();awaitingFirstStage=false;prologueExit.hidden=true;const C=CHARS[ch||(p&&p.char)||'lamp']||CHARS.lamp;
    p={x:120,y:FLOOR-52,w:26,h:52,vx:0,vy:0,face:1,hp:C.hp*LIFE,max:C.hp*LIFE,char:C.id,jumps:0,ground:true,coyote:.1,buffer:0,cutQueued:false,jumpRising:false,roll:0,rollFromGround:false,rollCd:0,attack:0,atkCd:0,combo:0,comboT:0,plateHits:0,leechKills:0,slash:'side',atkFace:1,pogo:false,inv:0,damage:C.dmg,hit:new Set(),potions:C.id==='lamp'?1:2,soul:0,castCd:0,drop:null,skills:{swift:0,reach:0,dash:0,vigor:0,spring:0,flame:0},walk:0,hurtT:0,landT:0,trail:[],trailT:0,cape:null,safeX:120,safeY:FLOOR-52,dash:0,dashHit:null,ringT:0,domeT:0,on:null};
    kills=0;score=0;embers=0;bag={bomb:0,knife:C.id==='bow'?3:0,frost:0};relics=C.id==='bow'?{veil:true}:{};keepsakes={};sel=C.id==='bow'?'knife':'bomb';run={time:0,deaths:0};runSeed=1+Math.floor(Math.random()*1e6);applyBoons();loadStage(0,boot===true);
    if(boot===true)return;try{localStorage.setItem('ember:char',C.id);}catch(e){}
    if(!introSeen){introSeen=true;try{localStorage.setItem('ember:intro-v3','1');}catch(e){}startTalk(TALK.prologue,()=>{note('lore','prologue');beginPrisonJourney();});}
    else if(guideRestart)beginPrisonJourney();else say(startTip(),3);
  }
  // The title-screen practice room is optional; new journeys learn on the prison path.
  // The courier's route uses normal gravity, air control, jump buffers,
  // landings, moving platforms and collapsing platforms. No separate physics.
