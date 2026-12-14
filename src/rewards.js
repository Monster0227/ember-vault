  const toastQ=[];
  let currentToast='';
  function updateItemReceipt(){
    if(gainBox.hidden||ITEMS[currentToast]?.kind!=='use')return;
    const info=ITEMS[currentToast].info+'\n'+itemStock(currentToast)+' · '+itemHowTo(currentToast);
    if(gainInfo.textContent!==info)gainInfo.textContent=info;
  }
  function dismissItemReceipt(id){
    for(let i=toastQ.length-1;i>=0;i--)if(toastQ[i].art===id)toastQ.splice(i,1);
    if(currentToast===id&&gainT>0){
      gainT=0;gainBox.hidden=true;currentToast='';
      if(toastQ.length)toastNow(toastQ.shift());
    }
  }
  function toastNow(q){
    currentToast=q.art;gainArt.src=artURL(q.art);gainName.textContent=q.name;
    gainInfo.textContent=q.info||'';
    gainBox.hidden=false;gainT=q.duration||2.8;updateItemReceipt();gainBox.classList.remove('pop');
    try{void gainBox.offsetWidth;}catch(e){}gainBox.classList.add('pop');
  }
  function toast(art,name,info,duration){const q={art,name,info,duration};if(gainT>.6)toastQ.push(q);else toastNow(q);}
  function gainShard(x,y){p.shards=(p.shards||0)+1;note('items','shard');loot.push({id:'shard',x:x,y:y,vx:0,vy:-260,t:0});
    if(p.shards%3===0){p.max+=LIFE;p.hp=p.max;fx.push({k:'ring',x:p.x+13,y:p.y+26,life:.6,max:.6,r:90});beep(660,.3,'sine');beep(990,.5,'sine');toast('shard','魂灯碎片 · 3 / 3','三片拼成一盏小灯：生命上限 +1 个小幽灵，并回满');}
    else{beep(880,.2,'sine');toast('shard','魂灯碎片 · '+(p.shards%3)+' / 3','集齐三片，生命上限 +1 个小幽灵');}hudKey='';}
  function gainBlueprint(x,y){const id=BLUEPRINTS.find(b=>!codex.blue[b]);if(!id){const n=Math.round(30*L.hpK);embers+=n;popArt('ember','+'+n,x,y-10);hudKey='';return;}
    codex.blue[id]=1;note('items','blueprint');saveCodex();loot.push({id:'blueprint',x:x,y:y,vx:0,vy:-260,t:0});beep(740,.2,'triangle');beep(1110,.3,'sine');toast('blueprint','图纸 · '+ITEMS[id].name,ITEMS[id].info+' 以后会出现在烛叟的货摊和宝箱里。');}
  // 精英第一次必掉一张图纸，之后精英 35%、持盾狱卒 / 骨巫 / 投弹手 12%
  function maybeBlueprint(e){if(!BLUEPRINTS.some(b=>!codex.blue[b]))return;const ch=e.elite?(run.firstElite?.35:1):.12;if(e.elite)run.firstElite=true;if(Math.random()<ch)gainBlueprint(e.x+e.w/2,e.y);}
