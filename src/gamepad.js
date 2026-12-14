  // Standard mapping uses physical positions, including on pads with other
  // button legends. Keep it independent of the user's keyboard remapping.
  const padLabels={left:'←',right:'→',up:'↑',down:'↓',jump:'A',roll:'B',attack:'X',interact:'Y',
    heal:'LB',use:'RB',cycle:'R3',bag:'L3',map:'Select',skill1:'LT+X',skill2:'LT+Y',skill3:'LT+B'};
  const controller={device:null,buttons:0,held:{},blocked:false,repeat:0,dir:0,active:false};
  function padMode(active){
    if(controller.active===active)return;
    controller.active=active;hudKey='';
    document.documentElement?.classList?.toggle?.('using-pad',active);
    if(settings.touch==='auto'&&state==='play')touch.hidden=paused||!coarse();
  }
  function releaseController(block=false){
    controller.held={};controller.dir=0;controller.repeat=0;
    if(block)controller.blocked=true;
  }
  function gamepadRumble(duration=68){
    if(!settings.buzz)return;
    const motor=controller.active&&controller.device?.vibrationActuator;
    try{
      if(motor?.playEffect){
        const work=motor.playEffect('dual-rumble',{startDelay:0,duration,weakMagnitude:.33,strongMagnitude:.18});
        work?.catch?.(()=>{});
      }else if(typeof navigator!=='undefined')navigator.vibrate?.(16);
    }catch(_){/* Optional device feedback must never interrupt play. */}
  }
  function gamepadButtons(device){
    let mask=0;
    for(let i=0;i<16;i++){
      const b=device.buttons?.[i];
      if(b?.pressed||b?.value>.52)mask|=1<<i;
    }
    const [x=0,y=0]=device.axes||[];
    // Hysteresis near the dead zone prevents a slack stick from moving the
    // cursor twice or turning a horizontal attack into a vertical one.
    const axis=(v,bit,edge)=>v>((controller.buttons&(1<<bit))?edge-.13:edge)?1<<bit:0;
    mask|=axis(-x,14,.38)|axis(x,15,.38)|axis(-y,12,.48)|axis(y,13,.48);
    return mask;
  }
  function padMenu(dir,okay,back){
    if(rebinding){if(back)finishRebind('Escape');return;}
    if(back){
      if(state==='map'){closeMap();return;}
      if(state==='bag'){closeBag();return;}
      if(state==='shop'){closeShop();return;}
      if(paused&&panelView==='pause'){togglePause();return;}
      if(state==='win'||state==='dead'){
        if(relay)showMenu();else if(trial)trialBack();else panel.querySelector?.('[data-back]')?.click();
        return;
      }
      menuBack();return;
    }
    const el=document.activeElement;
    if(okay){
      if(!panel.contains?.(el)){focusFirst();return;}
      if(el.matches?.('.sigil.chosen')){
        const go=panel.querySelector('#go:not(:disabled)');
        if(go){go.click();return;}
      }
      if(el.matches?.('button:enabled,summary,a[href],input[type=checkbox]'))el.click();
      return;
    }
    if(!dir)return;
    if(Math.abs(dir)===2){
      const d=dir<0?-1:1;
      if(el?.type==='range'){
        if(d>0)el.stepUp();else el.stepDown();
        el.dispatchEvent(new Event('input',{bubbles:true}));return;
      }
      if(state==='map'){turnMap(d);return;}
      if(state==='bag'||panelView==='codex'){turnBag(d);return;}
      if(panelView==='chars'||panelView==='trials'){
        menuKey({code:d<0?'ArrowLeft':'ArrowRight',preventDefault(){}});return;
      }
    }
    stepFocus(dir>0?1:-1);
  }
  let retryPadAt=0;
  function readController(now){
    if(typeof navigator==='undefined'||now<retryPadAt)return;
    let devices;
    try{
      if(typeof navigator.getGamepads!=='function')return;
      devices=navigator.getGamepads()||[];
    }catch(_){
      // Embedded players can deny access. Release a held direction now,
      // then back off rather than throwing a policy error on every frame.
      devices=[];retryPadAt=now+3000;
    }
    const valid=d=>d?.connected!==false&&d?.mapping==='standard';
    let device=controller.device&&devices[controller.device.index];
    if(controller.device&&(!valid(device)||device.id!==controller.device.id)){
      const wasPlaying=controller.active&&!paused&&(state==='play'||awaitingFirstStage);
      controller.device=null;controller.buttons=0;
      releaseController(true);padMode(false);
      if(wasPlaying)pauseOnFocusLoss();
      return;
    }
    if(!device){
      for(const d of devices)if(valid(d)){device=d;break;}
      if(!device)return;
    }
    let mask=gamepadButtons(device);
    // A second connected pad can take over once the first is idle.
    if(!mask&&devices.length>1){
      for(const other of devices)if(valid(other)&&other.index!==device.index){
        const press=gamepadButtons(other);
        if(press){device=other;mask=press;break;}
      }
    }
    controller.device=device;
    const prev=controller.buttons,edges=mask&~prev;
    controller.buttons=mask;
    if(controller.blocked){
      if(!mask&&(!document.hasFocus||document.hasFocus()))controller.blocked=false;
      return;
    }
    if(!mask&&!prev)return;
    const pressed=i=>!!(edges&(1<<i)),held=i=>!!(mask&(1<<i));
    if(edges){padMode(true);unlockAudio();}
    if(pressed(9)&&(state==='play'||awaitingFirstStage)){
      if(paused&&panelView!=='pause')showPause();else togglePause();
      return;
    }
    if(credits){if(pressed(0)||pressed(9))endCredits();return;}
    if(!paused&&talk){
      if(pressed(1))skipTalk();else if(pressed(0)||pressed(3))talkNext();
      return;
    }
    if(state==='cine'){if(cine&&(pressed(0)||pressed(1)))cine.skip=true;return;}
    if(paused||state!=='play'){
      if(!paused&&(state==='map'||state==='bag')){
        if(pressed(8)){if(state==='map')closeMap();else{closeBag();openMap();}return;}
        if(pressed(10)){if(state==='bag')closeBag();else{closeMap();openBag();}return;}
      }
      if(panel.hidden)return;
      const d=held(12)?-1:held(13)?1:held(14)||held(4)?-2:held(15)||held(5)?2:0;
      let dir=0;
      if(d&&(d!==controller.dir||now>=controller.repeat)){
        dir=d;controller.repeat=now+(d!==controller.dir?365:125);
      }
      controller.dir=d;
      if(dir||pressed(0)||pressed(1))padMenu(dir,pressed(0),pressed(1));
      return;
    }
    if(passage)return;
    const inputs=controller.held;
    inputs.up=held(12);inputs.down=held(13);inputs.left=held(14);inputs.right=held(15);
    if(inputs.jump&&!held(0)){
      inputs.jump=false;
      if(!isKey('jump')&&!down('jump'))jumpRelease();
    }
    // Latch A and X only on their own edges. Releasing LT after a skill must
    // never turn the still-held X into an extra, unintended attack.
    if(!held(2)||held(6))inputs.attack=false;
    if(pressed(8)){action('map');return;}
    if(pressed(10)){action('bag');return;}
    if(pressed(11)||held(6)&&pressed(5))action('cycle');
    else if(pressed(5))action('use');
    if(pressed(4))action('heal');
    if(pressed(0)){inputs.jump=true;action('jump');}
    if(pressed(7))action('roll');
    if(held(6)){
      if(pressed(2))action('skill1');
      else if(pressed(3))action('skill2');
      else if(pressed(1))action('skill3');
    }else{
      if(pressed(2)){inputs.attack=true;action('attack');}
      if(pressed(1)&&!pressed(7))action('roll');
      if(pressed(3))action('interact');
    }
  }
  function controllerHelp(){
    return '<details class="keyboard-options pad-guide"><summary>手柄操作</summary>'+
      '<p>支持标准映射手柄。按键按位置标示，底部为 A，右侧为 B，左侧为 X，顶部为 Y。</p>'+
      '<dl><dt>左摇杆 / 十字键</dt><dd>移动、上挑与下劈，按住向下再跳可穿过薄台</dd>'+
      '<dt>A · X · Y</dt><dd>跳跃、攻击、互动</dd><dt>B 或 RT</dt><dd>翻滚</dd>'+
      '<dt>LB · RB · R3</dt><dd>治疗、使用道具、切换道具</dd><dt>LT + X / Y / B</dt><dd>施放第一、二、三招</dd>'+
      '<dt>L3 · Select · Start</dt><dd>行囊、地图、暂停</dd>'+
      '<dt>菜单与对话</dt><dd>方向键移动，A 确认，B 返回或跳过对话，LB / RB 翻页</dd></dl></details>';
  }
