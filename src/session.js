  // Keep a playable, exportable copy if a browser denies storage or runs out
  // of space. Imports to a writable profile are atomic, including on quota errors.
  let temporaryStorage=false,importInProgress=false;
  function gameStorage(){
    const pending=new Map();
    let real;
    {
      try{
        real=window.localStorage;
        if(!real)throw Error('localStorage');
        const probe='ember:write-probe';
        if(real.getItem(probe)==null){real.setItem(probe,'1');real.removeItem(probe);}
      }catch(e){temporaryStorage=true;}
    }
    function write(key,value){
      if(real&&!temporaryStorage){
        try{if(value===null)real.removeItem(key);else real.setItem(key,value);return;}
        catch(err){
          if(importInProgress)throw err;
          temporaryStorage=true;
          if(typeof notice!=='undefined'&&notice)say('本次进度临时保存，退出前请在主菜单设置中导出存档。',5);
        }
      }
      pending.set(key,value);
    }
    return {
      getItem(key){
        if(pending.has(key))return pending.get(key);
        try{return real?.getItem(key)??null;}catch(e){temporaryStorage=true;return null;}
      },
      setItem:(k,v)=>write(k,String(v)),removeItem:k=>write(k,null)
    };
  }
  function storageHint(){
    return temporaryStorage?'当前浏览器仅临时保存，关闭前请到「设置 · 旅程存档」导出。':'';
  }
  function readCount(key,fallback=0,max=1000000000){
    const n=Number(localStorage.getItem(key));
    return Number.isSafeInteger(n)&&n>=fallback&&n<=max?n:fallback;
  }

  const localStorage=gameStorage();

  const asset=window.emberAsset||(path=>path.includes('?')?path:path+'?v='+VERSION);
  const sceneSrc=key=>asset('assets/images/scenes/'+key+'.webp');
  const canvas=document.getElementById('world');let ctx=canvas.getContext('2d');   // 图鉴画敌人头像时会临时换成离屏画布
  const panel=document.getElementById('panel'),hud=document.getElementById('hud'),touch=document.getElementById('touch'),notice=document.getElementById('notice');
  const prologueExit=document.getElementById('prologue-exit');
  let awaitingFirstStage=false;
  const pad=document.getElementById('pad'),chestBtn=document.getElementById('chest-btn'),healBtn=document.getElementById('heal-btn'),muteBtn=document.getElementById('mute');
  const talkBox=document.getElementById('talk'),talkWho=document.getElementById('talk-who'),talkText=document.getElementById('talk-text'),talkFace=document.getElementById('talk-face'),itemBtn=document.getElementById('item-btn');
  const gainBox=document.getElementById('gain'),gainArt=document.getElementById('gain-art'),gainName=document.getElementById('gain-name'),gainInfo=document.getElementById('gain-info');
  const itemBelt=document.getElementById('item-switch');
  let beltTime=0,itemGesture=null;
  const BOW_INTERVAL=.35, BOW_RECOIL=.17;
  const LIFE=20,FLOOR=480,CHECKPOINT=3560,ROLL=.22,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  // 手感起步值，实机可调。攻击 4 帧前摇 / 3 帧判定 / 7 帧后摇，按 60fps。
  const FEEL={coyote:.14,buffer:.16,jumpSpeed:536,grav:1320,fall:1.48,accel:.08,brake:.06,hitStop:3/60,hurtStop:6/60,shakeHit:2,shakeHurt:4,shakeDur:.1,kb:200,kbTime:.15,kbBoss:.35,hurtInv:1,dodge:.2,dodgeCd:.8,dead:.1,swing:14/60};
  let WORLD=4400,stage=0,L=null,T=null,PAL=null,decor=null,embers=0,entry=null,titleT=0,nearKind='';
  let W=1100,H=620,scale=1,viewY=0,tall=false,cam=0,time=0,last=0,state='menu',paused=false,lowFx=false,slowT=0;
  let p,enemies=[],shots=[],waves=[],breakables=[],particles=[],floats=[],orbs=[],fx=[],chunks=[],platforms=[],chests=[],kills=0,shake=0,hitstop=0,checkpoint=false,nearChest=false,bellRing=0;
  let hazards=[],loot=[],gateK=0,sealK=0,bossCardT=0,gainT=0,revealC=null,sceneA='',sceneB='',sceneT=0,traps=[],signs={},panelView='menu',lastWrittenSave=null,secrets=[],arm={};   // 首领的落石 / 腐水 / 灵枪；飞向主角的道具图；铁闸；首领名号卡；获得提示；开箱时浮起的奖励；插画；静止机关的预警计时
  let keys={},held={},score=0,messageT=0,ac=null,best=0,muted=false,hudKey='',unlocked=1,deathWhy='受到了攻击',shakeT=0,coachDone=false;
  try{coachDone=localStorage.getItem('ember:coach')==='1';}catch(e){}
  let bag={bomb:0,knife:0,frost:0},relics={},keepsakes={},sel='bomb',thrown=[],offers=[],chestC=null,talk=null,flags={},run={},runSeed=1,shopRelic='',bagTab='bag',introSeen=false;
  let codex={seen:{},kills:{},items:{},lore:{},blue:{}};   // 图鉴跨局保存
  const stick={x:0,y:0};   // 触屏摇杆，-1~1
  // ---- 设置（存在 ember:settings）：音乐 / 音效音量、特效、震屏、伤害数字、文字速度、自动播放对话、按键 ----
