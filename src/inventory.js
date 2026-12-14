  function openBag(){if(state!=='play'||paused)return;panelView='bag';bagTab='bag';state='bag';keys={};clearHeld();renderBag();beep(420,.08);}
  function closeBag(){if(state!=='bag')return;state='play';panelView='';hidePanel();keys={};clearHeld();hudKey='';}
  function cell(id){return'<div class="cell">'+mark(id)+'<b>'+ITEMS[id].name+'</b><small>'+(id==='shade'&&run.found?.shadeCord?'断提梁上系着旗卒的红线。捎到城墙后驿站的汤摊，把口信也交给她爹。':ITEMS[id].info)+'</small></div>';}
  function pips(n){let s='';for(let i=0;i<3;i++)s+='<i class="pip'+(i<n?' on':'')+'"></i>';return s;}
  const LORE_ART={prologue:'fire',keeper:'bell',carving:'carving',lock:'key',merchant:'soup',shade:'shade',shadeHome:'shade',brood:'glass',flag:'flag',aling:'wick',beads:'beads',standard:'ribbon',journal:'journal',warden:'chain',ending:'bell'};
  // 行囊：背包是一格格画出来的道具；图鉴里道具是一面画墙（没得到的只剩剪影），点一下看说明
  function renderBag(fromMenu){let body='';const menuView=state==='menu';if(menuView&&bagTab==='bag')bagTab='dex';
    if(bagTab==='bag'){const own=ALL_RELICS.filter(id=>relics[id]),keep=Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='memento'&&keepsakes[id]),C=CHARS[p.char],awakened=run.guided?(run.awakened||0):3,boltReady=canUseBolt();
      body='<div class="purse">'+chip('heart',(p.hp/LIFE)+' / '+(p.max/LIFE),'生命','生命：'+(p.hp/LIFE)+' / '+(p.max/LIFE)+' 个小幽灵')+chip('blade',p.damage,'攻击','攻击伤害：'+p.damage)+chip('flask',p.potions,'药瓶','治疗药瓶：'+p.potions+' 瓶（'+(coarse()?'点药瓶治疗':'按 '+K('heal')+' 治疗')+'）')+chip('ember',embers,'余烬','余烬：'+embers+'（可在篝火驿站向烛叟购买补给）')+chip('flame',p.soul+' / 3','魂火','魂火：'+p.soul+' / 3（攻击命中积攒，技能消耗）')+chip('shard',((p.shards||0)%3)+' / 3','碎片','魂灯碎片：'+((p.shards||0)%3)+' / 3（集齐 3 片提升 1 点生命上限）')+chip('blueprint',BLUEPRINTS.filter(b=>codex.blue[b]).length+' / '+BLUEPRINTS.length,'图纸','护符图纸：已解锁 '+BLUEPRINTS.filter(b=>codex.blue[b]).length+' / '+BLUEPRINTS.length)+(L.mapStand!=null?chip('map',hasMap()?'✓':'—','路图',hasMap()?'已拥有本层全层路图':'尚未获得本层全层路图'):'')+'</div>'
        +'<h3>道具 <small>'+(coarse()?'点选装备 · 战斗中横滑道具键也可切换':K('use')+' 使用 · '+K('cycle')+' 切换')+'</small></h3><div class="slots">'+USES.map(id=>'<button data-sel="'+id+'" aria-pressed="'+(sel===id&&!!bag[id])+'"'+(bag[id]?'':' disabled')+' class="slot'+(sel===id&&bag[id]?' on':'')+(bag[id]?'':' off')+'"><span class="art">'+artImg(id)+'<i class="qty">'+(L.tutorial?'∞':bag[id])+'</i></span><b>'+ITEMS[id].name+'</b></button>').join('')+'</div><p class="detail">'+ITEMS[sel].info+'</p>'
        +'<h3>'+C.name+'的技能 <small>攻击命中积攒魂火，'+(coarse()?'点右边的技能键':'按 '+K('skill1')+' / '+K('skill2')+' / '+K('skill3'))+' 花魂火释放</small></h3><div class="slots skills">'+C.skills.map((s,i)=>{const unlockedSlot=i<awakened,keyLbl=coarse()?i+1:K('skill'+(i+1));if(!unlockedSlot)return'<div class="slot off locked"><span class="art">'+artImg('sk_'+s,true)+'<i class="qty">'+keyLbl+'</i></span><b>'+SKILLS[s].name+'</b><span class="pips">'+pips(SKILLS[s].cost)+'</span><small>'+SKILLS[s].info+'</small><span class="locked-tag">尚未觉醒 · 继续深入解锁</span></div>';return'<button type="button" data-practice="'+(i+1)+'" class="slot"><span class="art">'+artImg('sk_'+s)+'<i class="qty">'+keyLbl+'</i></span><b>'+SKILLS[s].name+'</b><span class="pips">'+pips(SKILLS[s].cost)+'</span><small>'+SKILLS[s].info+'</small><strong class="practice-link">练习此招 ›</strong></button>';}).join('')+'</div>'
        +'<h3>修炼 <small>宝箱里的强化</small></h3><div class="slots skills">'+Object.keys(p.skills).map(id=>{const u=UPS.find(q=>q.id===id),noteLock=id==='flame'&&!boltReady&&!p.skills.flame?'（需先解锁魂火弹）':'';return'<div class="slot'+(p.skills[id]?'':' off')+'"><span class="art">'+artImg(id)+'</span><b>'+u.name+'</b><span class="pips">'+pips(p.skills[id])+'</span><small>'+u.info.replace(/，最多 3 级$/,'')+noteLock+'</small></div>';}).join('')+'</div>'
        +'<h3>护符</h3>'+(own.length?'<div class="grid">'+own.map(cell).join('')+'</div>':'<p class="empty">还没有护符。宝箱和烛叟那里都能得到。</p>')
        +'<h3>珍藏</h3>'+(keep.length?'<div class="grid">'+keep.map(cell).join('')+'</div>':'<p class="empty">路上有些旧物还泛着光。靠近后'+(coarse()?'点「查看」':'按 '+K('interact')+' 查看')+'。</p>');}
    else body=bagTab==='dex'?dexBody():loreBody();
    setPanel('<div class="sheet wide bagview"><div class="modal-head"><div class="tabs">'+(menuView?[['dex','图鉴'],['lore','传说']]:[['bag','背包'],['dex','图鉴'],['lore','传说']]).map(t=>'<button data-tab="'+t[0]+'"'+(bagTab===t[0]?' class="on"':'')+' aria-pressed="'+(bagTab===t[0])+'">'+t[1]+'</button>').join('')+'</div><button class="secondary modal-close" id="bag-close">'+(menuView?'返回 ↩':'合上行囊')+'</button></div><div class="modal-body book-body" tabindex="0" role="region" aria-label="'+({bag:'随身物品',dex:'敌人与道具',lore:'遗物与往事'})[bagTab]+'">'+body+'</div><div class="modal-foot"><p class="footnote">'+(controller.active?'B 返回 · LB / RB 翻页 · A 确认':coarse()?'':menuView?'Esc 返回 · ← → 切换页签':'Esc 合上 · ← → 翻页 · Tab 选择 · 回车确认')+'</p></div></div>',menuView?'图鉴与传说':'行囊');
    panel.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{bagTab=b.dataset.tab;renderBag();});panel.querySelectorAll('[data-sel]').forEach(b=>b.onclick=()=>{selectItem(b.dataset.sel);renderBag();panel.querySelector?.('[data-sel="'+sel+'"]')?.focus({preventScroll:true});});
    panel.querySelectorAll('[data-practice]').forEach(b=>b.onclick=()=>{closeBag();run.practiceSlot=Number(b.dataset.practice);hudKey='';syncHud();saveRun();});
    panel.querySelectorAll('[data-dex]').forEach(b=>b.onclick=b.onfocus=()=>inspectItem(b));
    document.getElementById('bag-close').onclick=menuView?()=>renderMenu(true):closeBag;
    const first=bagTab==='bag'&&panel.querySelector?.('[data-sel]:not([disabled])')?'[data-sel]:not([disabled])':'.tabs .on';
    focusFirst(bagTab==='bag'&&panel.querySelector?.('[data-sel].on')?'[data-sel].on':first);
  }
  function applyChestUpgrade(stats,id){
    if(id==='blade')stats.damage+=12;
    else if(id==='heart'){stats.max+=LIFE;stats.hp=stats.max;}
    else if(id==='flask')stats.potions+=2;
    else if(stats.skills[id]!=null)stats.skills[id]=Math.min(3,stats.skills[id]+1);
  }
  function pickOffer(i){
    if(state!=='upgrade'||!offers[i]||!revealC)return;
    const o=offers[i];
    if(o.kind==='up'){
      applyChestUpgrade(p,o.id);applyChestUpgrade(entry,o.id);showGain(o.id,1);
    }else{
      if(o.kind==='use'){sel=o.id;entry.bag[o.id]=(entry.bag[o.id]||0)+(o.n||1);}
      else entry.relics[o.id]=true;
      gain(o.id,o.n);
    }
    const cache=revealC;
    rememberDiscovery(cache.key,true);if(run.marker===cache.key)run.marker='';
    if(chests.length===3&&chests.every(c=>run.found[c.key])&&!run.found['trio'+stage]){
      rememberDiscovery('trio'+stage,true);
      const max=p.max;gainShard(cache.x,cache.y-45);entry.shards=p.shards;
      if(p.max>max){entry.max=p.max;entry.hp=entry.max;}
      say('三匣集齐 · 获得一枚魂灯碎片',3);
    }
    loot.push({id:o.id,x:revealC.x+(i-1)*46,y:revealC.y-92,vx:0,vy:-120,t:.3});
    revealC=null;offers=[];state='play';hidePanel();hudKey='';beep(660,.2);
    const first=L.wicks[0];
    if(cache.kind==='relay'&&run.litWicks===0&&!first.sentry&&(!L.lesson.door||run['les'+stage])){
      lightWick(first,cache);
    }else{
      const latch=cache.kind==='winch'&&breakables.find(b=>b.gate&&!b.broken);
      if(latch)breakCache(latch);else saveRun();
    }
  }
