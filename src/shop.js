  const relicSlot=()=>shopRelic?{name:ITEMS[shopRelic].name,info:ITEMS[shopRelic].info.replace(/。$/,'')}:{name:'磨刀石',info:'攻击伤害 +8'};
  const cost=s=>Math.round(s.price*STAGES[Math.max(0,stage-1)].hpK/5)*5;
  function unavailable(s){
    if((s.id==='relic'&&flags.sold)||(s.id==='whetstone'&&flags.sharpened))return '本站售罄';
    if(s.id==='soup'&&p.hp>=p.max)return '生命已满';
    return embers<cost(s)?'还差 '+(cost(s)-embers)+' 余烬':'';
  }
  const nearFire=()=>!!(L.rest&&Math.abs(p.x+p.w/2-L.fire)<65&&p.y+p.h>FLOOR-60&&!flags.rested);
  const nearShop=()=>!!(L.rest&&Math.abs(p.x+p.w/2-L.shop)<95&&p.y+p.h>FLOOR-60);
  const hasShadeHook=()=>L.rest&&L.restNo>=2;
  const nearShadeHook=()=>hasShadeHook()&&Math.abs(p.x+p.w/2-(L.shop+155))<41&&Math.abs(p.y+p.h-FLOOR)<52;
  function inspectShadeHook(){
    if(run.found?.shadeHome){startTalk([['','灯罩在矮钩上轻轻磕了一下。那只矮脚碗已经洗好了，倒扣在锅边。']]);return;}
    if(!keepsakes.shade){startTalk([['烛叟','上头挂汤勺，下头给我闺女留着。她小时候踮起脚，刚好够得着。']]);return;}
    const tied=!!run.found?.shadeCord;
    startTalk([
      ['','你把灯罩递过去。烛叟用拇指抹了抹罩底，那一点浅浅的「苓」字露了出来。'],
      ['烛叟',tied?'她还惦记那碗汤啊。行，给她留着。这红线结得牢，你帮我挂回矮钩上。':'这字是她自己刻的。拿笔还不稳，偏要用我的锥子。来，用我的勺绳穿过去，挂回矮钩上。']
    ],()=>{
      if(!keepsakes.shade||run.found?.shadeHome)return;
      delete keepsakes.shade;if(entry?.keep)delete entry.keep.shade;
      rememberDiscovery('shadeHome',true);note('lore','shadeHome');hudKey='';saveRun();
    });
  }
  const nearNpc=()=>!!(L.npc!=null&&Math.abs(p.x+p.w/2-L.npc)<80&&p.y+p.h>FLOOR-60);
  const nearLore=()=>!!(L.lore&&!flags.lore&&Math.abs(p.x+p.w/2-L.lore.x)<70&&p.y+p.h>FLOOR-60);
  function openShop(){state='shop';keys={};clearHeld();nearChest=false;nearKind='';chestBtn.hidden=true;renderShop();focusFirst('.good:not(.off), #leave');beep(500,.15);}
  const goodArt=s=>s.id==='relic'?(shopRelic||'whetstone'):s.id,goodQty={bomb:'×2',knife:'×4'};
  function shopPurse(){return '<span class="shop-cash">余烬 '+chip('ember',embers)+'</span>'+chip('heart',p.hp/LIFE+' / '+p.max/LIFE)+chip('flask',p.potions);}
  function shopGoods(purchased){
    return SHOP.map((s,i)=>{
      const r=s.id==='relic'?relicSlot():s,reason=unavailable(s),name=r.name.replace(/ ×\d+$/,'');
      return '<button data-buy="'+s.id+'" aria-disabled="'+!!reason+'" aria-label="'+name+'，'+cost(s)+' 余烬'+(reason?'，'+reason:'')+'" class="good'+(reason?' off':'')+(reason==='本站售罄'?' sold':'')+(purchased===s.id?' just-bought':'')+'"><span class="art" id="shop-art-'+s.id+'">'+artImg(goodArt(s))+(goodQty[s.id]?'<i class="qty">'+goodQty[s.id]+'</i>':'')+'</span><span class="shop-description"><strong>'+name+'</strong><small>'+r.info+'</small></span><span class="shop-tag"><span class="price">'+artImg('ember')+cost(s)+'</span><small>'+(reason||'购买')+'</small></span><kbd>'+(i+1)+'</kbd></button>';
    }).join('');
  }
  function renderShop(receipt){
    const markup=shopGoods(receipt?.ok?receipt.id:null);
    if(!receipt){
      setPanel('<section class="sheet shop"><header><div><span class="chapter">篝火驿站</span><h1>烛叟的货摊</h1></div><div class="purse" id="shop-purse">'+shopPurse()+'</div></header><div class="goods" id="shop-goods">'+markup+'</div><footer><div id="shop-msg" role="status" aria-live="polite">'+(coarse()?'点货品购买':'Tab 选货，回车购买 · 1–7 快购')+'</div><button class="secondary" id="leave">离开货摊</button></footer></section>');
      document.getElementById('leave').onclick=closeShop;
    }else{
      const goods=document.getElementById('shop-goods'),scroll=goods.scrollTop,focus=document.activeElement?.dataset?.buy;
      goods.innerHTML=markup;goods.scrollTop=scroll;
      document.getElementById('shop-purse').innerHTML=shopPurse();
      const status=document.getElementById('shop-msg');
      status.innerHTML='<span class="shop-stamp '+(receipt.ok?'paid':'declined')+'">'+artImg(receipt.art)+'</span><span><b>'+receipt.heading+'</b><small>'+receipt.detail+'</small></span>';
      if(focus)goods.querySelector?.('[data-buy="'+focus+'"]')?.focus({preventScroll:true});
    }
    panel.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>buy(b.dataset.buy));
  }
  function handOverPurchase(id){
    const art=document.getElementById('shop-art-'+id)?.firstElementChild;
    if(!art?.animate||lowFx||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const from=art.getBoundingClientRect(),target=document.querySelector('#shop-msg .shop-stamp'),to=target.getBoundingClientRect();
    const shelf=document.getElementById('shop-goods').getBoundingClientRect();
    if(from.bottom<shelf.top||from.top>shelf.bottom)return;
    const token=art.cloneNode(true);token.classList.add('shop-handoff');panel.appendChild(token);
    const x=from.left+from.width/2-14,y=from.top+from.height/2-14,dx=to.left+to.width/2-14,dy=to.top+to.height/2-14;
    const move=(x,y,scale)=>'translate('+x+'px,'+y+'px) scale('+scale+')';
    const anim=token.animate([{transform:move(x,y,1.25),opacity:1},{transform:move((x+dx)/2,(y+dy)/2-26,1.1),opacity:1},{transform:move(dx,dy,.82),opacity:.4}],{duration:400,easing:'ease-out'});
    anim.onfinish=anim.oncancel=()=>token.remove();
  }
  function buy(id){if(state!=='shop')return;const s=SHOP.find(q=>q.id===id);if(!s)return;
    const reason=unavailable(s),art=goodArt(s),name=s.id==='relic'?relicSlot().name:s.name;
    if(reason){renderShop({id,art:'ember',heading:reason,detail:name+' · 余额 '+embers+' 余烬'});beep(222,.09,'triangle',.025);return;}
    embers-=cost(s);
    if(id==='soup')p.hp=p.max;if(id==='flask')p.potions++;if(id==='bomb')gain('bomb',2,true);if(id==='knife')gain('knife',4,true);if(id==='frost')gain('frost',1,true);
    if(id==='relic'){if(shopRelic)gain(shopRelic,1,true);else p.damage+=8;flags.sold=true;}if(id==='whetstone'){p.damage+=8;flags.sharpened=true;}
    rememberDiscovery('stall'+stage,{relic:shopRelic,sold:!!flags.sold,sharpened:!!flags.sharpened});
    entry=journeySnapshot();saveRun();syncHud();
    const result=USES.includes(id)?itemStock(id)+' · '+itemHowTo(id):id==='flask'?'现有 '+p.potions+' 瓶 · '+(coarse()?'点药瓶治疗':'按 '+K('heal')+' 治疗'):id==='soup'?'生命已回满':id==='relic'&&shopRelic?'护符已生效':'攻击提升到 '+p.damage;
    renderShop({id,art,ok:true,heading:name+' · −'+cost(s)+' 余烬',detail:result});
    handOverPurchase(id);
    weighted([{f:659,to:620,wave:'triangle',vol:.026,dur:.09},{f:988,to:970,at:.075,vol:.026,dur:.17}]);
  }
  function closeShop(){if(state!=='shop')return;state='play';hidePanel();keys={};clearHeld();say('一路顺风 · 门在右边',1.8);}
  // 重叠时优先进入暗门或与身边的人交谈。
  function nearbyChest(){
    return chests.find(c=>!c.open&&Math.abs(c.x-p.x-p.w/2)<64&&Math.abs(c.y-p.y-p.h)<34);
  }
  function interact(){
    const door=nearSecretDoor();
    if(door){scenePass(()=>enterSecretRoom(door));return;}
    const wayfarer=nearbyWayfarer();
    if(wayfarer){
      const toward=Math.sign(wayfarer.x-p.x-p.w/2)||p.face;
      p.face=toward;p.atkFace=toward;p.bowDraw=0;p.attack=0;p.bowRecoil=0;
      speakWayfarer(wayfarer);return;
    }
    if(nearShadeHook()){inspectShadeHook();return;}
    if(nearFire()){flags.rested=true;p.hp=p.max;p.potions=Math.max(p.potions,1);p.soul=3;burst(L.fire,FLOOR-30,'#ffd08a',25);say('篝火温暖了你 · 生命、药瓶与魂火已恢复',3);beep(620,.25);hudKey='';saveRun();return;}
    if(nearShop()){if(flags.met)openShop();else{flags.met=true;const v=L.restNo||0;if(v===0)note('lore','merchant');startTalk(TALK.merchant[v],()=>{if(v===3)note('lore','aling');openShop();});}return;}
    if(nearNpc()){if(run.keeper)startTalk(TALK.keeper2);else{startTalk(TALK.keeper,()=>{run.keeper=true;sel='bomb';gain('bomb',1);entry.bag.bomb++;saveRun();note('lore','keeper');loot.push({id:'bomb',x:L.npc+6,y:FLOOR-50,vx:60,vy:-240,t:0});});}return;}
    if(nearLore()){
      flags.lore=true;
      const id=L.lore.id;
      const fromBoat=id==='shade'&&run.found?.['road:ferrier'];
      const lines=fromBoat?[['','船头垂下来一截湿辫绳。你把它从岸桩解开，捧起那只空灯罩。'],...SPOT.shade.slice(1)]:SPOT[id];
      startTalk(lines,()=>{
        gain(id);note('lore',id);
        const reward=Math.round(25*L.hpK);embers+=reward;
        loot.push({id,x:L.lore.x,y:FLOOR-40,vx:0,vy:-260,t:0});popArt('ember','+'+reward,p.x+13,p.y-24);
        for(let i=0;i<6;i++)orbs.push({x:L.lore.x,y:FLOOR-30,vx:(Math.random()-.5)*200,vy:-80-Math.random()*160,t:0});
        hudKey='';
        entry.keep[id]=true;entry.embers+=reward;saveRun();
      });
      return;
    }
    if(nearMapStand()){useMapStand();return;}
    const c=nearbyChest();
    if(!c){
      if(!L.arena){
        const px=p.x+p.w/2,key=K('interact');
        const hint=(button,action)=>coarse()?'点「'+button+'」':'按 '+key+' '+action;
        if(L.rest)say('靠近篝火休息，或走到烛叟身边交易',2);
        else if(L.wayfarer&&Math.abs(L.wayfarer.x-px)<170)say('靠近'+L.wayfarer.name+'，'+hint('交谈','交谈'),2);
        else if(chests.some(box=>!box.open&&Math.abs(box.x-px)<240))say('跳到宝箱旁的平台，'+hint('开箱','开箱'),2);
        else if(L.lore&&!flags.lore&&Math.abs(L.lore.x-px)<180)say('靠近发光的旧物，'+hint('查看','查看'),2);
        else if(L.mapStand!=null&&Math.abs(L.mapStand-px)<180)say('靠近路图匣，'+(hasMap()?hint('看图','看图'):hint('购图','购图')),2);
        else if(L.npc!=null&&Math.abs(L.npc-px)<180)say('靠近守钟人，'+hint('交谈','交谈'),2);
        else say('附近没有可互动的对象',1.6);
      }
      return;
    }
    // 开箱：先播 0.85 秒开盖动画（世界停住），再弹出三选一
    c.open=true;c.openT=0;chestC=c;nearChest=false;nearKind='';chestBtn.hidden=true;state='chest';keys={};clearHeld();offers=makeOffers(c);beep(180,.3,'square');}
  function canUseBolt(){return CHARS[p.char].skills.includes('bolt')&&(!run.guided||(run.awakened||0)>=3);}
  // 宝箱三选一：一项强化、一样道具，第三项多半是还没拿到的护符
  const chestBenefits={spring:'跳得更高',dash:'翻滚冷却缩短',heart:'生命上限 +1',flask:'药瓶 +2',blade:'攻击 +12'};
  function chestUpgrade(c){return p.skills[c.upgrade]>=3?'blade':c.upgrade;}
  function chestTitle(c){
    if(c.kind==='relay')return run.litWicks===0?'引火匣 · 续亮首灯':'引火匣';
    if(c.kind==='winch')return run.found?.['latch'+stage]?'绞盘匣':'绞盘匣 · 升闸';
    return '桥头补给箱';
  }
  function makeOffers(c){
    const r=rng(runSeed+stage*97+Math.round(c.x)),pick=list=>list[Math.floor(r()*list.length)];
    const boltReady=canUseBolt(),free=relicPool().filter(id=>!relics[id]&&(id!=='wick'||boltReady));
    const ups=['blade','heart','flask'].concat(Object.keys(p.skills).filter(id=>p.skills[id]<3&&(id!=='flame'||boltReady)));
    const a=chestUpgrade(c);
    const o=[{kind:'up',id:a},Object.assign({kind:'use'},pick([{id:'bomb',n:2},{id:'knife',n:4},{id:'frost',n:1}]))];
    o.push(free.length&&r()<.8?{kind:'relic',id:pick(free)}:{kind:'up',id:pick(ups.filter(u=>u!==a))});return o;}
  function offerText(o){if(o.kind==='up'){const u=UPS.find(q=>q.id===o.id);return{name:u.name+(p.skills[o.id]!=null?' · '+(p.skills[o.id]+1)+'级':''),info:u.info,tag:p.skills[o.id]!=null?'被动修炼':'强化'};}const it=ITEMS[o.id];return{name:it.name+(o.n>1?' ×'+o.n:''),info:it.info,tag:o.kind==='use'?'道具':'护符'};}
  // 三张卡片：画在前，名字和说明在下；宝箱上方也浮着这三样东西
  function showOffers(){state='upgrade';revealC=chestC;chestC=null;setPanel('<div class="sheet reward"><span class="chapter">'+chestTitle(revealC)+' · 三选一</span><h1>拾起余烬</h1><p class="cache-note">本关第 '+chests.filter(c=>c.open).length+' / 3 匣　·　集齐三匣，额外获得一枚魂灯碎片</p><div class="cards">'+offers.map((o,i)=>{const t=offerText(o);return'<button data-pick="'+i+'" class="card k-'+o.kind+'"><b class="num">'+(i+1)+'</b><span class="art">'+artImg(o.id)+(o.n>1?'<i class="qty">×'+o.n+'</i>':'')+'</span><span class="txt"><em class="tag">'+t.tag+'</em><strong>'+t.name.replace(/ ×\d+$/,'')+'</strong><small>'+t.info+'</small></span></button>';}).join('')+'</div><p class="keys">'+(coarse()?'点选一项':'按 1 / 2 / 3 快速选择')+'</p></div>');panel.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>pickOffer(+b.dataset.pick));focusFirst('[data-pick]');beep(660,.2);}
  // ---- 道具：U 用选中的，Q 换下一种；用完了自动换成还有的那种 ----
  // 近战命中积攒魂火；魂火弹与普通消耗品分开计数。
  function castSoul(){if(run.guided&&run.awakened<3)return;if(p.soul<3||p.castCd>0||p.roll>0){if(p.soul<3)say('挥刀命中敌人，积满三格魂火',1.5);return;}if(!L.tutorial)p.soul-=3;p.castCd=L.tutorial?0:.5;if(relics.wick&&p.hp<p.max){const h=Math.min(LIFE,p.max-p.hp);p.hp+=h;pop(p.x+13,p.y-15,'+'+(h/LIFE),'#9be3c8');}const x=p.x+p.w/2+p.face*20,y=p.y+23;thrown.push({k:'soul',x:x,y:y,vx:p.face*630,vy:0,t:0,r:0,hits:new Set(),pierce:2+p.skills.flame});fx.push({k:'ring',x:x,y:y,life:.25,max:.25,r:38});burst(x,y,'#8fead7',10);beep(480,.14,'sine');beep(720,.2,'sine');hudKey='';if(run.practiceSlot===3&&CHARS[p.char].skills[2]==='bolt')endPractice(true);}
  function refreshItemBelt(){
    document.getElementById('belt-slots').innerHTML=USES.map(id=>'<span class="'+(sel===id?'equipped ':'')+(bag[id]?'':'depleted')+'">'+artImg(id)+'<i>'+(L.tutorial?'∞':bag[id])+'</i></span>').join('');
    document.getElementById('belt-label').textContent=ITEMS[sel].name+' · '+(L.tutorial?'∞':bag[sel]?'余 '+bag[sel]:'已用完');
  }
  function selectItem(id){
    const changed=sel!==id;
    sel=id;hudKey='';beltTime=1.8;
    refreshItemBelt();itemBelt.hidden=false;
    if(!changed)return;
    const pitch={bomb:270,knife:540,frost:830}[id];
    beep(pitch,.075,'triangle',.027);
  }
  function cycleItem(direction=1){
    const i=USES.indexOf(sel);
    for(let k=1;k<=USES.length;k++){
      const id=USES[(i+direction*k+USES.length)%USES.length];if(!bag[id])continue;
      selectItem(id);return;
    }
    say('行囊里没有消耗品。开宝箱或到篝火驿站补给。',2.4);
  }
  function useItem(){if(!bag[sel]){const alt=USES.find(id=>bag[id]);if(!alt){say('消耗品已用完，开宝箱或到篝火驿站补给。',2.4);beep(140,.1,'square');return;}sel=alt;}
    const used=sel;if(!L.tutorial)bag[used]--;hudKey='';
    if(!bag[used])selectItem(USES.find(id=>bag[id])||used);
    else if(!itemBelt.hidden)refreshItemBelt();
    const cx=p.x+p.w/2,cy=p.y+18;
    if(used==='bomb'||used==='knife')castItem(used,cx,cy+(used==='knife'?4:0));
    else frostRing(cx,cy);
    const count=L.tutorial?'练习场无限使用':bag[used]?'剩 '+bag[used]+' 件':sel!==used?'已用完，已换为'+ITEMS[sel].name:'最后一件已用完';
    dismissItemReceipt(used);
    say(({bomb:'抛出',knife:'掷出',frost:'摇响'})[used]+ITEMS[used].name+' · '+count,2.2);
  }
  // Aiming is resolved at release. A target is only eligible on a clear path.
  // Thin, one-way decks can be crossed from below by a lob, but gates stay solid.
