  function renderChapters(){
    panelView='chapters';
    const saved=loadSave(true);
    const resume=saved&&!paused?'<button class="secondary" data-resume-level>继续选关 · '+STAGES[saved.stage].name+'</button>':'';
    const choices=mainLevels.map((room,i)=>'<button class="menu-item" data-level="'+i+'"><img alt="" src="'+sceneSrc(room.theme)+'"><b>'+room.n+' · '+room.name+'</b><small>'+routePace[room.theme].brief+'</small></button>').join('');
    const initial=saved?STAGES[saved.stage].theme:mainLevels[0].theme;
    const cover=mainLevels.some(room=>room.theme===initial)?initial:mainLevels[0].theme;
    setPanel('<section class="sheet menu-sub route-atlas"><header class="route-cover"><img id="route-painting" alt="" src="'+sceneSrc(cover)+'"><h1>自由选关</h1><p class="intro">各关备有补给，选关进度单独保存。</p>'+resume+'</header><div class="route-pages"><div class="menu-list">'+choices+'</div><button class="secondary" data-back>返回</button></div></section>');

    const painting=document.getElementById('route-painting');
    panel.querySelectorAll('[data-level]').forEach(button=>{
      const room=mainLevels[Number(button.dataset.level)];
      const preview=()=>{painting.src=sceneSrc(room.theme);};
      button.onfocus=preview;
      button.onpointerenter=e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')preview();};
      button.onclick=()=>selectLevel(room);
    });
    panel.querySelectorAll('[data-resume-level]').forEach(button=>button.onclick=()=>continueRun(true));
    bindBack();focusFirst();
  }
  // 选角色：未解锁的头像偏暗，点选可查看招式与解锁条件；通关过就能挑周目
  // Counts are per finished journey. A record from the previous release
  // grants its own bearer once, even if the new sequence has not reached it.
  const ORDER=['lamp','bell','bow','iris','moth'];
  const ROSTER='ember:bearers',POST='ember:relay-post';
  const epithets={lamp:'二段跳 · 击败三敌回血',bell:'重锤 · 三击震地',bow:'连射 · 第三箭穿透',iris:'霜印 · 控制群敌',moth:'聚焰 · 近身续战',kite:'二段跳 · 乘风滑翔'};
  const newPalette={
    iris:{body:'#f1f9ff',shade:'#99bbdd',eye:'#152846',scarf:'#86ceff',scarfDark:'#355897',nail:'#a6eeff',nailHi:'#ffffff',hilt:'#466bad'},
    moth:{body:'#fff2d2',shade:'#dfa491',eye:'#3a1d24',scarf:'#ee6848',scarfDark:'#992f34',nail:'#ffc173',nailHi:'#fff8ce',hilt:'#8e3523'},
    kite:{body:'#edffee',shade:'#9ad0c1',eye:'#123839',scarf:'#72deae',scarfDark:'#186d69',nail:'#9ef5df',nailHi:'#ffffff',hilt:'#96663c'}
  };
  function postResult(q){
    if(!isRecord(q)||!natural(q.seals,18)||!natural(q.falls)||!Number.isFinite(q.time)||q.time<=0||q.time>86400)return null;
    return {seals:q.seals,falls:q.falls,time:q.time};
  }
  function rosterList(data){
    return Array.isArray(data)?[...new Set(data.filter(k=>typeof k==='string'&&(ORDER.includes(k)||k==='kite')))]:[];
  }
  let postBest=postResult(readStored(POST)),inherited=rosterList(readStored(ROSTER));
  function inheritCompany(){
    if(localStorage.getItem(ROSTER)!=null)return;
    const previous=[localStorage.getItem('ember:char'),loadSave()?.char,loadSave(true)?.char,previousJourney()?.char];
    for(const k of ['bell','bow'])if(archiveKeys().some(key=>key.endsWith(':'+k)&&readStored(key)?.time))previous.push(k);
    inherited=rosterList(previous.filter(k=>k==='bell'||k==='bow'));
    if(inherited.length)localStorage.setItem(ROSTER,JSON.stringify(inherited));
  }
  function charOpen(id){
    return owns(CHARS,id)&&(inherited.includes(id)||(id==='kite'?!!postBest:ORDER.indexOf(id)>=0&&ORDER.indexOf(id)<=clears));
  }
  function condition(id){
    if(id==='kite')return '完成「逐风跑酷」';
    return '主线通关 '+ORDER.indexOf(id)+' 次';
  }
  function newFriend(){
    const next=ORDER[clears];
    return next&&!inherited.includes(next)?CHARS[next]:null;
  }
  function combinePost(a,b){
    if(!a||!b)return a||b;
    return {time:Math.min(a.time,b.time),seals:Math.max(a.seals,b.seals),falls:Math.min(a.falls,b.falls)};
  }
  function portraitTile(id){
    return '<img alt="" draggable="false" src="'+asset('assets/images/characters/'+id+'.webp')+'">';
  }
  let pickChar='lamp',pickCycle=0;
  function renderChars(focusPicked=false,focusCycle=false){
    const detailsOpen=!!panel.querySelector?.('.journey-details')?.open;
    if(!focusPicked||!owns(CHARS,pickChar)){if(!charOpen(pickChar))pickChar=lastChar();}
    panelView='chars';pickCycle=Math.min(pickCycle,Math.min(clears,4));
    const card=id=>{
      const c=CHARS[id],chosen=id===pickChar,open=charOpen(id);
      return '<button class="sigil'+(chosen?' chosen':'')+(open?'':' locked')+'" data-char="'+id+'" aria-pressed="'+chosen+'"><span class="faceplate">'+portraitTile(id)+'</span><span><b>'+c.name+'</b><small>'+(open?epithets[id]:condition(id))+'</small></span></button>';
    };
    const C=CHARS[pickChar],unsealed=charOpen(pickChar);
    const cyc=clears?'<div class="cycle-pick"><span>周目</span>'+Array.from({length:Math.min(clears,4)+1},(_,i)=>'<button data-cycle="'+i+'" aria-pressed="'+(i===pickCycle)+'"'+(i===pickCycle?' class="on"':'')+'>'+(i?'第 '+(i+1)+' 周目':'一周目')+'</button>').join('')+'</div>':'';
    const skillRows=C.skills.map((id,i)=>'<div class="sk-row">'+artImg('sk_'+id)+'<b>'+(i+1)+' · '+SKILLS[id].name+'</b><i>'+'●'.repeat(SKILLS[id].cost)+'</i><small>'+SKILLS[id].info+'</small></div>').join('');
    setPanel('<div class="sheet wide chars company"><div class="modal-head"><div><span class="chapter">同行者　'+Object.keys(CHARS).filter(charOpen).length+' / 6</span><h1>谁来引灯</h1></div><button class="secondary modal-close" data-back>返回 ↩</button></div>'+
    '<div class="modal-body"><div class="sigils">'+Object.keys(CHARS).map(card).join('')+'</div><div class="bearer-bio"><p><b>'+C.name+'</b>　生命 '+C.hp+'　攻击 '+C.dmg+'</p><p>'+C.info+'</p></div>'+cyc+
    '<details class="journey-details"'+(detailsOpen?' open':'')+'><summary>查看三种招式</summary><div class="char-info"><div class="skill-list">'+skillRows+'</div></div></details></div>'+
    '<div class="modal-foot"><div class="journey-actions"><button class="primary" id="go"'+(!unsealed&&C.id!=='kite'?' disabled':'')+'>'+(unsealed?'出发 <span>↗</span>':C.id==='kite'?'前往逐风跑酷 ↗':condition(C.id)+'后解锁')+'</button><button class="secondary" data-back>返回</button></div></div></div>');
    panel.querySelectorAll('[data-char]').forEach(b=>b.onclick=()=>{pickChar=b.dataset.char;beep(490,.05,'sine');renderChars(true);});
    panel.querySelectorAll('[data-cycle]').forEach(b=>b.onclick=()=>{pickCycle=+b.dataset.cycle;renderChars(true,true);});
    document.getElementById('go').onclick=()=>{unlockAudio();if(charOpen(pickChar))confirmJourney(pickChar,pickCycle);else if(pickChar==='kite')showPost();};bindBack();
    focusFirst(focusCycle?'.cycle-pick .on':'.sigil.chosen');
  }

  // 设置：音量滑条、画面 / 对话选项、按键（每个动作两个键位，点一下再按新键）
