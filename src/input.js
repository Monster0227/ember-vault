  const picks={Digit1:0,Digit2:1,Digit3:2,Numpad1:0,Numpad2:1,Numpad3:2},buys=Object.assign({Digit4:3,Numpad4:3,Digit5:4,Numpad5:4,Digit6:5,Numpad6:5,Digit7:6,Numpad7:6},picks);
  // 按键都查 BIND（设置里可以改）；改键时下一个按下的键直接记下来
  addEventListener('keydown',e=>{padMode(false);unlockAudio();const act=codeAct[e.code];
    if(rebinding){e.preventDefault();if(!e.repeat)finishRebind(e.code);return;}
    if(awaitingFirstStage&&paused){if(!e.repeat){if(e.code==='Escape'){e.preventDefault();togglePause();}else menuKey(e);}return;}
    if(awaitingFirstStage&&talk&&(e.code==='Tab'||((e.code==='Enter'||e.code==='Space')&&(e.target===prologueExit||e.target?.id==='talk-skip'))))return;
    if(panelView==='settings'&&e.target?.type==='range'&&/^Arrow/.test(e.code))return;
    if(act||e.code==='Escape'||e.code==='Space')e.preventDefault();
    if(credits){if(!e.repeat)endCredits();return;}
    if(talk){if(!e.repeat){if(e.code==='Escape')skipTalk();else if(e.code==='Space'||e.code==='Enter'||act==='interact'||act==='attack'||act==='jump'){e.preventDefault();talkNext();}}return;}
    if(state==='cine'){if(!e.repeat&&cine&&(e.code==='Escape'||e.code==='Enter'))cine.skip=true;return;}
    if(state==='win'||state==='dead'){if(!e.repeat){if(relay&&e.code==='Escape')showMenu();else if(trial&&e.code==='Escape')trialBack();else menuKey(e);}return;}
    if(state==='menu'||(paused&&panelView!=='pause')){if(!e.repeat)menuKey(e);return;}
    if(state==='map'||state==='bag'){if(!e.repeat)bookKey(e,act);return;}
    if(state==='chest')return;
    if(state==='shop'){
      if(e.repeat)return;
      if(buys[e.code]!=null)buy(SHOP[buys[e.code]].id);
      else if(e.code==='Escape'||act==='interact')closeShop();
      else menuKey(e);
      return;
    }
    if(state==='upgrade'){if(!e.repeat){if(picks[e.code]!=null)pickOffer(picks[e.code]);else menuKey(e);}return;}
    if(e.code==='Escape'&&!e.repeat){togglePause();return;}if(paused){if(!e.repeat)menuKey(e);return;}if(e.repeat)return;keys[e.code]=true;if(act)action(act);});
  // 松开跳跃键时还在上升，就把上升速度砍掉一半：轻点是小跳，按住是大跳
  function jumpRelease(){if(!p||state!=='play')return;if(secretRoom){const b=secretRoom.body;if(b.buffer>0)b.cut=true;else if(!secretRoom.wind)b.vy=Math.max(b.vy,-393);return;}if(p.buffer>0)p.cutQueued=true;else if(p.jumpRising&&p.vy<-320)p.vy=-320;p.jumpRising=false;}
  addEventListener('keyup',e=>{delete keys[e.code];if(codeAct[e.code]==='jump'&&!isKey('jump')&&!down('jump'))jumpRelease();});
  function pauseOnFocusLoss(){keys={};clearHeld();releaseController(true);if((state==='play'||awaitingFirstStage)&&!paused)togglePause();}
  addEventListener('blur',pauseOnFocusLoss);
  addEventListener('pagehide',saveActiveJourney);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopDialogueCue();saveActiveJourney();pauseOnFocusLoss();if(fileMusic)silenceLocal();if(ac){const r=ac.suspend();if(r&&r.catch)r.catch(()=>{});}}else if(ac&&!muted){const r=ac.resume();if(r&&r.catch)r.catch(()=>{});}});
  document.addEventListener('pointerdown',()=>padMode(false),true);
  ['pointerdown','touchend','click'].forEach(n=>document.addEventListener(n,unlockAudio,true));
  // 微信 / iOS：不许整页拖动回弹、双指缩放、长按弹菜单（面板本身可以滚动）
  document.addEventListener('touchmove',e=>{if(!(e.target&&e.target.closest&&e.target.closest('.veil')))e.preventDefault();},{passive:false});
  document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('contextmenu',e=>e.preventDefault());
  document.querySelectorAll('[data-action]').forEach(b=>{if(b===itemBtn)return;b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch(err){}held[e.pointerId]=b.dataset.action;b.classList.add('held');action(b.dataset.action);});const release=e=>{const was=held[e.pointerId];delete held[e.pointerId];if(was==='jump'&&!isKey('jump')&&!down('jump'))jumpRelease();b.classList.remove('held');};b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);});
  itemBtn.addEventListener('pointerdown',e=>{
    if(itemGesture||state!=='play'||paused||passage||secretRoom||e.button!==0)return;
    e.preventDefault();itemBtn.setPointerCapture(e.pointerId);
    itemGesture={id:e.pointerId,x:e.clientX,y:e.clientY,dragged:false};itemBtn.classList.add('held');
  });
  itemBtn.addEventListener('pointermove',e=>{
    if(itemGesture?.id===e.pointerId&&Math.hypot(e.clientX-itemGesture.x,e.clientY-itemGesture.y)>14)itemGesture.dragged=true;
  });
  function endItemGesture(e){
    if(itemGesture?.id!==e.pointerId)return;
    const gesture=itemGesture;itemGesture=null;itemBtn.classList.remove('held');
    if(e.type!=='pointerup'||state!=='play'||paused||passage||secretRoom)return;
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if(Math.abs(dx)>=22&&Math.abs(dx)>Math.abs(dy)*1.25)cycleItem(dx<0?1:-1);
    else if(!gesture.dragged&&Math.hypot(dx,dy)<=14)action('use');
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])itemBtn.addEventListener(event,endItemGesture);
  // 摇杆：左右移动；往上 / 往下推着挥刀 = 上挑 / 下劈。手指滑出摇杆也继续跟手
  const knob=document.getElementById('knob');let stickId=null;
  function stickMove(e){const r=pad.getBoundingClientRect();if(r.width<=0||r.height<=0){stickEnd();return;}const rx=r.width/2,ry=r.height/2;let x=(e.clientX-r.left-rx)/rx,y=(e.clientY-r.top-ry)/ry;const d=Math.hypot(x,y);if(d>1){x/=d;y/=d;}if(d<FEEL.dead){x=0;y=0;}stick.x=x;stick.y=y;knob.style.transform='translate('+(x*(pad.clientWidth||r.width)*.25).toFixed(1)+'px,'+(y*(pad.clientHeight||r.height)*.25).toFixed(1)+'px)';}
  function stickEnd(){stickId=null;stick.x=0;stick.y=0;knob.style.transform='';}
  pad.addEventListener('pointerdown',e=>{e.preventDefault();if(stickId!==null)return;try{pad.setPointerCapture(e.pointerId);}catch(err){}stickId=e.pointerId;stickMove(e);});
  pad.addEventListener('pointermove',e=>{if(e.pointerId===stickId)stickMove(e);});
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>pad.addEventListener(n,e=>{if(e.pointerId===stickId)stickEnd();}));
  // Change screens on the completed tap so its release cannot activate a newly exposed menu button.
  document.getElementById('talk-skip').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();skipTalk();});talkBox.addEventListener('click',()=>talkNext());canvas.addEventListener('click',()=>{if(credits)endCredits();else if(talk)talkNext();});
  document.getElementById('quick-item').onclick=()=>openBag();
  document.getElementById('bag-btn').onclick=()=>{if(state==='bag')closeBag();else openBag();};
  {const mb=document.getElementById('map-btn');if(mb)mb.onclick=()=>{if(state==='map')closeMap();else openMap();};}
  document.getElementById('pause').onclick=togglePause;muteBtn.onclick=()=>setMuted(!muted);
  prologueExit.onclick=showMenu;
  function togglePause(){
    if(state!=='play'&&!awaitingFirstStage)return;
    paused=!paused;keys={};clearHeld();
    if(awaitingFirstStage){
      prologueExit.hidden=paused;talkBox.hidden=paused||!talk;
      if(paused){
        panelView='pause';
        showPanel('序章已暂停','进入第一关时会保存新旅程。','继续序章',togglePause,[{label:'返回主菜单',fn:showMenu}]);
        focusFirst();return;
      }
    }
    if(paused)showPause();else{hidePanel();panelView='';rebinding=null;}
  }
  function showPause(){panel.classList.remove('late');panelView='pause';if(secretRoom){pauseVault();return;}if(relay){pausePost();return;}if(trial){pauseTrial();return;}const alts=[{label:'自由选关',fn:renderChapters},{label:'设置',fn:()=>renderSettings('pause')},{label:'回到开始界面',fn:()=>{saveRun();showMenu();}}];if(run.guided&&stage===0&&!coachDone&&!run.coachSkip)alts.push({label:'关闭沿途操作提示',fn:()=>{coachDone=true;run.coachSkip=true;try{localStorage.setItem('ember:coach','1');}catch(e){}showPause();}});if(L.tutorial)alts.unshift({label:loadSave()?'结束练习':'进入第一关',fn:()=>{paused=false;finishTutorial();}});
    if(coarse()){
      alts.push({label:muted?'开启声音':'静音',fn:()=>{setMuted(!muted);showPause();}});
      if(tall&&window.screen&&screen.orientation&&screen.orientation.lock)alts.push({label:'切换到横屏',fn:enterLandscape});
    }
    showPanel('余火未熄',L.tutorial?'这里是焚炉底层的教程，随时可以跳过。':storageHint()||'歇一会儿，再继续前行。','继续探索',()=>{paused=false;hidePanel();panelView='';},alts);focusFirst();}
  // ---- 开始界面：继续旅程 / 新的旅程（选角色和周目）/ 教程 / 章节挑战 / 图鉴与传说 / 设置 ----
