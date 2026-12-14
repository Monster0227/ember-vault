  // The route book tracks a single journey. Its ten inscriptions also belong
  // to the permanent collection. Only a claimed treasure can unlock a page.
  function relicPages(){
    return STAGES.flatMap((room,i)=>room.wicks?CHAMBERS[room.theme].map((plan,j)=>({
      room,plan,door:'s'+i+':'+j,id:'wall_'+i+'_'+j
    })):[]);
  }
  function collectInscriptions(book,...journeys){
    let added=false;
    for(const entry of relicPages()){
      if(!book.lore[entry.id]&&journeys.some(s=>s?.run?.found?.[entry.door]===true)){
        book.lore[entry.id]=1;added=true;
      }
    }
    return added;
  }
  function recordInscription(room){
    if(trial||stage<0||!L.wicks)return;
    const key='wall_'+stage+'_'+secrets.indexOf(room.door);
    if(!codex.lore[key]){codex.lore[key]=1;saveCodex();}
  }
  function loreBody(){
    const pages=relicPages(),found=pages.filter(r=>codex.lore[r.id]),complete=found.length===pages.length;
    const stories=LORE.filter(l=>codex.lore[l.id]);
    const title=complete?'河湾的第十盏灯':'墙后的十件遗物';
    const line=complete?
      '阿苓把那只表拨快了一刻钟。天还没亮，她就沿着河岸挨家敲门。这回，第十扇窗也亮了。':
      found.length?'纸上的灰已经擦净。带回来的字迹会一直留在这里。':'墙缝里漏出的金光，照出一截旧门闩。击开裂墙，解开机关，就能读到当年留下的字。';
    const lights=pages.map(r=>'<i'+(codex.lore[r.id]?' class="lit"':'')+'></i>').join('');
    const records=found.map(({plan,room})=>'<article><small>'+room.name+' · '+plan.name+'</small>'+
      '<h3>'+plan.record+'</h3><p>'+plan.line+'</p></article>').join('');
    const words=stories.map(l=>'<p>'+mark(LORE_ART[l.id]||'bell')+'<b>'+l.title+'</b>'+l.text+'</p>').join('');
    return '<section class="letters"><header><img src="'+sceneSrc(complete?'dawn-valley':'quay')+'" alt="">'+
      '<small>密室遗物　'+found.length+' / '+pages.length+'</small><h2>'+title+'</h2><p>'+line+'</p>'+
      '<span class="lit-pages" aria-hidden="true">'+lights+'</span></header>'+
      (records?'<div class="letters-sheets">'+records+'</div>':'')+
      '<h3>河湾往事 <small>'+stories.length+' / '+LORE.length+'</small></h3>'+
      '<div class="lore">'+(words||'<p class="empty">从序章听起，沿着旧灰管寻找两下敲击声。</p>')+'</div></section>';
  }
  function dexBody(){
    const seen=FOES.filter(d=>codex.seen[d.id]),items=Object.keys(ITEMS);
    const entries=seen.map(d=>{
      const img=portrait(d.id);
      return '<div class="cell foe">'+(img?'<img alt="" src="'+img+'">':'')+
        '<b>'+d.name+'</b><small>'+d.info+'</small><em>已击倒 '+(codex.kills[d.id]||0)+'</em></div>';
    }).join('');
    const gallery=items.map((id,i)=>{
      const found=codex.items[id],label=found?ITEMS[id].name:'未收集的道具 '+(i+1);
      return '<button class="pic'+(found?'':' off')+'" aria-label="'+label+'" aria-pressed="false" data-dex="'+id+'">'+
        '<span class="art">'+artImg(id,!found)+'</span><b>'+(found?label:'未收集')+'</b></button>';
    }).join('');
    return '<h3>敌人 <small>'+seen.length+' / '+FOES.length+'</small></h3>'+
      (entries?'<div class="grid foe-list">'+entries+'</div>':'<p class="empty">遇见守卫后，图鉴会记下他们出手前的动作。</p>')+
      '<h3>道具 <small>'+items.filter(id=>codex.items[id]).length+' / '+items.length+' · 选择查看说明</small></h3>'+
      '<div class="dex-wall"><aside id="dex-detail" role="status" aria-live="polite" aria-atomic="true">'+
      '<b>沿途拾取</b><p>选中一件道具，查看它的用法。</p></aside><div class="gallery">'+gallery+'</div></div>';
  }
  function inspectItem(button){
    const id=button.dataset.dex,found=codex.items[id],detail=document.getElementById('dex-detail');
    if(button.getAttribute('aria-pressed')==='true')return;
    panel.querySelector('[data-dex][aria-pressed=true]')?.setAttribute('aria-pressed','false');
    button.setAttribute('aria-pressed','true');
    const discovery={use:'打开沿途的宝箱，或者带着余烬去找烛叟。',relic:'留意驿站的货架和墙后的密室。',memento:'和路上的人聊聊，看看他们留下了什么。'};
    detail.innerHTML='<span class="art">'+artImg(id,!found)+'</span><div><b>'+(found?ITEMS[id].name:'还没得到这件道具')+
      '</b><p>'+(found?ITEMS[id].info:(discovery[ITEMS[id].kind]||'沿着钟火向前，记得看看高处和角落。'))+'</p></div>';
  }
