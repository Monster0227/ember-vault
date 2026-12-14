  const CREDITS=[['余烬地牢','title'],['EMBER VAULT','en'],['',''],['— 引灯的人 —','h'],...Object.values(CHARS).flatMap((c,i,all)=>i%3?[]:[[all.slice(i,i+3).map(hero=>hero.name).join('　'),'']]),['',''],['— 路上遇见的 —','h'],['守钟人　烛叟　阿苓',''],['',''],['— 守着门的 —','h'],['守锁兽 · 铜壳',''],['溺灯 · 腐潮母巢',''],['无名旗手 · 归骨',''],['沉钟典狱长',''],['',''],['— 走过的路 —','h'],['焚炉底层　沉钟监牢　腐水下水道',''],['落日城墙　骸骨墓窟　沉钟之巅',''],['',''],['画面、关卡与对白','h'],['原创绘制与编写',''],['— 音乐 —','h'],['《两下灯影》与《渡灯谣》 · 原创配乐',''],['灯坊、五座地牢与四位守钟者',''],['角色提示音 · 灯铃与器乐',''],['',''],['',''],['谢谢你，把每一盏火都送回了家。','end']];
  function startCredits(){if(homecoming&&homecoming.dawn==null)homecoming.dawn=time-10;credits={t:0,dur:26};talkBox.hidden=true;hud.hidden=true;touch.hidden=true;sceneA=sceneB='';}
  function endCredits(){if(!credits)return;credits=null;if(homecoming)homecoming.report=time;showWinPanel();}
  // 结算：计入主线通关次数，可用同一角色进入更高周目。
  const BOONS=[{id:'flask',name:'起始药瓶',info:'下一周目开局多一瓶药'},{id:'skin',name:'余烬刀穗',info:'下一周目刀光换成暖色'},{id:'hunter',name:'寻火词条',info:'下一周目开局带着寻火者徽记'}];
  function ownedBoons(){const data=readStored('ember:boons');return Array.isArray(data)?data.filter(k=>BOONS.some(b=>b.id===k)):[];}
  function grantBoon(){const gift=BOONS[clears-1];if(!gift)return null;const have=ownedBoons();if(have.indexOf(gift.id)<0){have.push(gift.id);try{localStorage.setItem('ember:boons',JSON.stringify(have));}catch(e){}}return gift;}
  function applyBoons(){if(!cycle||!p)return;const have=ownedBoons();if(have.indexOf('flask')>=0)p.potions+=1;if(have.indexOf('hunter')>=0)relics.hunter=true;if(have.indexOf('skin')>=0)p.skin=true;}
  function clockText(t){t=Math.floor(t||0);return Math.floor(t/60)+' 分 '+(t%60)+' 秒';}
  function showWinPanel(){state='win';if(selectedRoute){clearSave();hud.hidden=true;showPanel('钟声已归','你带着火种走到了旅程尽头。','再选一关',()=>{showMenu();renderChapters();},[{label:'回到开始界面',fn:showMenu}]);focusFirst();return;}clears++;try{localStorage.setItem('ember:clears',String(clears));}catch(e){}clearSave();hud.hidden=true;
    const gift=grantBoon(),next=Math.min(cycle+1,4);
    const found=run.found||{},rows=journalRows(),caches=rows.reduce((sum,r)=>sum+r.boxes,0);
    const hidden=rows.reduce((sum,r)=>sum+r.secrets,0);
    const scene=found.supperCart?'dawn-bridge':found.shadeHome?'dawn-bank':'dawn-valley';
    const dawn=found.supperCart?'桥头先响了一声小铃。修钟匠停下粥车，等你赶上那碗热粥。':
      found.shadeHome?'汤摊右边的矮钩上，阿苓的灯罩映着晨光。有人替你留了一个座位。':
      '桥那头，最后一扇窗也亮了。你把灯放在石阶上，听完了最后一声钟响。';
    const total=k=>STAGES.reduce((n,room)=>n+(room[k]?.length||0),0);
    const data=[['用时',clockText(run.time)],['倒下',String(run.deaths||0)+' 次'],['击败',String(kills)],['宝箱',caches+' / '+total('chests')],['发现暗室',hidden+' / '+total('secrets')],['得分',String(score)]];
    const friend=newFriend();
    const boon=gift?'<div class="dawn-gift">'+artImg(gift.id==='skin'?'tassel':gift.id)+'<span><b>'+gift.name+'</b><small>'+gift.info+'</small></span></div>':'';
    setPanel('<section class="sheet win dawn-sheet"><div class="dawn-art" data-scene="'+scene+'">'+
      '<div><span>第 '+(cycle+1)+' 周目 · '+CHARS[p.char].name+'</span><h1>钟声已归</h1><p>'+dawn+'</p></div></div>'+
      '<div class="dawn-book"><div class="dawn-score">'+data.map(([title,value])=>'<div><small>'+title+'</small><b>'+value+'</b></div>').join('')+
      '</div><p class="dawn-best">最高 '+best+' 分　·　已通关 '+clears+' 次</p>'+boon+
      '<button class="primary" id="ng">'+(next===cycle?'再战第 5 周目':'开启第 '+(next+1)+' 周目')+' <span>↗</span></button>'+
      '<div class="dawn-choices"><button class="secondary" id="ng-pick">更换角色</button><button class="secondary" id="to-menu">回到主菜单</button></div>'+
      '<p class="dawn-next">'+(friend?'新同伴 · '+friend.name+' 已解锁，选择「更换角色」即可出发。':next>cycle?'下一周目的敌人更强，会使用新的招式。':'已达最高周目。可在主菜单挑战四钟连战。')+'</p></div></section>');

    const ch=p.char;document.getElementById('ng').onclick=()=>{unlockAudio();showMenu();pickChar=ch;pickCycle=next;confirmJourney(ch,next);};document.getElementById('ng-pick').onclick=()=>{showMenu();pickChar=ch;pickCycle=next;renderChars();};document.getElementById('to-menu').onclick=showMenu;focusFirst();beep(660,.3,'sine');beep(990,.5,'sine');}
  function checkpointFeet(x){
    const wick=L.wicks?.find(w=>w.x===x);
    return wick?wick.y:FLOOR;
  }
  function respawn(){slowMo=0;p.drop=null;p.counter=0;p.dtrail=[];panel.classList.remove('late');const spot=(p.checkX!=null?p.checkX:(L.checkpoint!=null?L.checkpoint:120))+20,kept=enemies.filter(e=>e.type==='boss'&&!e.dead).map(e=>({hp:e.hp,phase:e.phase||0,rage:!!e.rage,phase3:!!e.phase3}));
    Object.assign(p,{x:spot,y:checkpointFeet(p.checkX)-p.h,safeX:spot,safeY:checkpointFeet(p.checkX)-p.h,vx:0,vy:0,face:1,hp:p.max,jumps:0,ground:true,coyote:FEEL.coyote,buffer:0,cutQueued:false,jumpRising:false,roll:0,rollFromGround:false,rollCd:0,attack:0,atkCd:0,inv:1.2,hit:new Set(),hurtT:0,trail:[],cape:null,dash:0,bowDraw:0,bowRecoil:0,aimTarget:null,aimReady:false,bowAngle:0,kbT:0,ringT:0,domeT:0,on:null});p.potions=Math.max(p.potions,1);p.soul=3;p.castCd=0;
    enemies.forEach(e=>{if(e.type!=='boss'||e.dead)return;const k=kept[0];Object.assign(e,{x:e.origin,y:e.floor-e.h,hp:k?k.hp:e.max,phase:k?k.phase:0,rage:k?k.rage:false,phase3:k?k.phase3:false,face:-1,cd:1.2,wind:0,wt:0,flash:0,spell:false,spellCd:3.5,swing:0,kb:0,kbT:0,hitT:0,frozen:0,daze:0,move:'',act:0,at:0,rec:0,rt:0,vx:0,lift:0,under:0,combo:0,tollCd:3,mothCd:2,struck:false,stun:false,roar:false,surfacing:false,phaseInv:0});});
    shots=[];shotsPool.clear();waves=[];floats=[];floatsPool.clear();orbs=[];fx=[];chunks=[];thrown=[];clearItemEffects();hazards=[];loot=[];gateK=0;bossCardT=0;flags.boss=false;keys={};clearHeld();hitstop=0;shake=0;shakeT=0;paused=false;hudKey='';state='play';hidePanel();hud.hidden=false;touch.hidden=!coarse();checkpoint=p.checkX!=null||!!L.checkpoint;
    followEmber(0,true);viewY=verticalBase;cam=clamp(p.x-W*.46,0,Math.max(0,WORLD-W));say(L.arena?'余火重燃 · 已打下的阶段还在':'余火重燃 · 从钟火继续',2.2);syncHud();saveRun();
  }
  // 每帧都会调用：只有数值变了才写 DOM
  // HUD：生命只写数字，药瓶、余烬、道具都用画 + 数量
  const hudView={};
  function hudGoal(){let goal;if(trial)return trial.rush?'四钟连战 · 第 '+(trial.index+1)+' 场':'守钟试炼';if(secretRoom)goal=secretRoom.plan.name+' · '+vaultTask(secretRoom);else if(L.rest)goal=nearShop()?'用余烬换补给':'往右走，进入'+STAGES[stage+1].name;else if(L.seal){const boss=enemies.find(e=>e.type==='boss');goal=boss&&boss.dead?'东侧的铁闸已经升起':p.x>(L.trigger||3620)?'击败 '+BOSSES[L.bossKind].name:'向首领场地前进';}else if(L.lesson)goal=guideGoal();else goal=p.x>L.exit-700?(L.tutorial?'走出焚炉':'走进右侧的大门'):'向东深入';
    return goal;
  }
  function syncHud(){
    if(relay&&L.parkour){renderPostHud();return;}
    const zone=trial?hudGoal():(cycle?'第 '+(cycle+1)+' 周目 · ':'')+(L.rest?L.name:L.n+' · '+L.name)+' · '+hudGoal();
    if(zone!==hudView.zone){document.getElementById('zone').textContent=zone;hudView.zone=zone;}
    const progress=L.rest||L.arena?-1:Math.round(clamp((p.x-120)/((L.exit||L.seal||L.w)-120),0,1)*100);
    if(progress!==hudView.progress){
      const bar=document.getElementById('progress-fill'),box=document.getElementById('progress');
      if(bar&&bar.style)bar.style.width=Math.max(0,progress)+'%';
      if(box)box.hidden=progress<0;
      hudView.progress=progress;
    }
    const skillKeys=K('skill1')+'|'+K('skill2')+'|'+K('skill3');
    const itemKey=sel+'|'+bag.bomb+'|'+bag.knife+'|'+bag.frost+'|'+!!L.tutorial+'|'+K('use')+'|'+K('cycle')+'|'+coarse();
    const skillArt=p.char+'|'+skillKeys+'|'+!!L.tutorial;
    const skillState=skillArt+'|'+p.soul+'|'+!!run.guided+'|'+(run.awakened||0)+'|'+run.practiceSlot;
    const lifeKey=p.hp+'|'+p.max,purseKey=embers+'|'+p.potions+'|'+K('heal')+'|'+coarse();
    const key=lifeKey+'|'+purseKey+'|'+itemKey+'|'+skillState+'|'+coarse()+'|'+!!secretRoom;
    if(key===hudKey)return;
    hudKey=key;renderPractice();updateItemReceipt();
    if(itemKey!==hudView.item){
      const quick=document.getElementById('quick-item'),current=ITEMS[sel].name+' · '+itemStock(sel),qty=L.tutorial?'∞':bag[sel];
      document.getElementById('item-name').innerHTML=artImg(sel);
      quick.innerHTML=artImg(sel)+(coarse()?'':'<kbd class="hud-key">'+K('use')+'</kbd>')+'<b>'+qty+'</b>';quick.title=current+(coarse()?' · 打开行囊选择':' · 按 '+K('use')+' 使用 · '+K('cycle')+' 切换 · 点击打开行囊');
      if(quick.setAttribute)quick.setAttribute('aria-label',quick.title);
      if(itemBtn.setAttribute)itemBtn.setAttribute('aria-label','使用'+current+'，左右滑动切换');
      document.getElementById('item-count').textContent=qty;
      itemBtn.classList[bag[sel]||L.tutorial?'remove':'add']('empty');
      itemBtn.classList[USES.filter(id=>bag[id]>0).length>1?'add':'remove']('switchable');
      hudView.item=itemKey;
    }
    if(p.soul!==hudView.soul){
      const meter=document.getElementById('soul-meter');
      if(meter.setAttribute)meter.setAttribute('aria-label','魂火 '+p.soul+' / 3，攻击命中积攒，技能花掉');
      meter.innerHTML=[0,1,2].map(i=>'<i class="'+(p.soul>i?'filled':'')+(p.soul>=3?' full':'')+'"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5"/><path d="M10 3.6c-1 3-4.1 4.6-4.1 8a4.1 4.1 0 0 0 8.2 0c0-3-2.7-5.2-4.1-8z"/></svg></i>').join('');
      hudView.soul=p.soul;
    }
    if(skillState!==hudView.skills){
      const skills=CHARS[p.char].skills;
      for(let i=1;i<=3;i++){
        const id=skills[i-1],skill=SKILLS[id],locked=!!run.guided&&i>(run.awakened||0),ready=!locked&&p.soul>=skill.cost;
        for(const touchSkill of [false,true]){
          const button=document.getElementById((touchSkill?'tsk':'sk')+i);
          if(!button)continue;
          if(skillArt!==hudView.skillArt){
            const cost=L.tutorial?'∞':'<u></u>'.repeat(skill.cost);
            button.innerHTML=artImg('sk_'+id)+'<i>'+(touchSkill?i:K('skill'+i))+'</i><em>'+cost+'</em>';
          }
          button.title=locked?skill.name+'（尚未觉醒，继续推进旅程后解锁）':skill.name+'（'+skill.cost+' 格魂火）：'+skill.info;
          button.hidden=touchSkill?locked:false;
          button.disabled=locked;
          button.classList[locked?'add':'remove']('locked');
          button.classList[ready?'add':'remove']('ready');
          button.classList[run.practiceSlot===i?'add':'remove']('practicing');
          if(button.setAttribute){
            button.setAttribute('data-soul',locked?0:p.soul);
            button.setAttribute('aria-label',locked?skill.name+'，尚未觉醒':skill.name+'，'+(ready?'可施放':'还差 '+(skill.cost-p.soul)+' 格魂火'));
          }
        }
      }
      hudView.skillArt=skillArt;hudView.skills=skillState;
    }
    if(lifeKey!==hudView.life){
      const life=document.getElementById('health'),count=p.max/LIFE,alive=p.hp/LIFE;
      life.innerHTML=Array.from({length:count},(_,i)=>'<svg class="life-ghost '+(i<alive?'alive':'lost')+'" viewBox="0 0 24 27" aria-hidden="true"><path d="M3 23V11C3 5 6.7 2 12 2s9 3 9 9v12l-3-2-3 3-3-3-3 3-3-3z"/><ellipse cx="9" cy="11" rx="1.3" ry="1.8"/><ellipse cx="15" cy="11" rx="1.3" ry="1.8"/></svg>').join('');
      if(life.setAttribute)life.setAttribute('aria-label','生命 '+alive+' / '+count+' 个小幽灵');
      document.getElementById('stats').textContent=alive+' / '+count;hudView.life=lifeKey;
    }
    if(purseKey!==hudView.purse){
      document.getElementById('chips').innerHTML=chip('flask',p.potions,'',coarse()?'治疗药瓶':'治疗药瓶 · 按 '+K('heal')+' 治疗',coarse()?'':K('heal'))+chip('ember',embers,'','余烬：可在篝火驿站向烛叟购买补给');
      document.getElementById('potion-count').textContent=p.potions;
      healBtn.classList[p.potions?'remove':'add']('empty');hudView.purse=purseKey;
    }
  }
  // 斗篷：7 个点的绳子（Verlet），挂在后颈
