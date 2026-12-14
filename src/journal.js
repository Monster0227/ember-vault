  const nearMapStand=()=>L.mapStand!=null&&Math.abs(p.x+p.w/2-L.mapStand)<62&&Math.abs(p.y+p.h-FLOOR)<55;
  const mapPrice=()=>Math.max(20,Math.round(20*L.hpK/5)*5);
  const hasMap=()=>!!(L.rest||L.arena||L.tutorial||(run.maps&&run.maps['s'+stage]));
  function useMapStand(){
    if(hasMap()){openMap('area');return;}
    const price=mapPrice();
    if(embers<price){say('路图需 '+price+' 余烬，还差 '+(price-embers)+'。',2);return;}
    embers-=price;
    run.maps=run.maps||{};run.maps['s'+stage]=true;
    if(entry){
      entry.maps['s'+stage]=true;
      entry.embers=Math.max(0,entry.embers-price);
    }
    note('items','map');loot.push({id:'map',x:L.mapStand,y:FLOOR-50,vx:40,vy:-240,t:0});
    beep(620,.15,'sine');hudKey='';saveRun();
    toast('map',L.name+' · 全层路图',(coarse()?'点右上角地图':K('map')+' 打开地图')+'查看宝箱、暗格线索和出口。');
  }
  // 走过的路自行记录，取到全层路图后也可辨认尚未探索的路段。
  let mapTab='world',mmCanvas=null,frameN=0,deathT=9,deathX=0,deathY=0;
  function markSeen(){if(L.tutorial)return;const key='s'+stage,n=Math.ceil(L.w/100);if(!run.seen)run.seen={};let m=run.seen[key];if(!m||m.length!==n){m=run.seen[key]=[];for(let i=0;i<n;i++)m.push(0);}const a=Math.max(0,Math.floor((cam-80)/100)),b=Math.min(n-1,Math.floor((cam+W+80)/100));for(let i=a;i<=b;i++)m[i]=1;if(!run.visited)run.visited={};run.visited[stage]=1;}
  // 0 = 没见过也没地图，1 = 地图上有但没走过，2 = 走过
  function mapLevel(x){if(L.rest||L.arena||L.tutorial)return 2;const m=run.seen&&run.seen['s'+stage];if(m&&m[clamp(Math.floor(x/100),0,m.length-1)])return 2;return hasMap()?1:0;}
  function exploredPct(){const m=run.seen&&run.seen['s'+stage];return m&&m.length?Math.round(m.reduce((a,b)=>a+b,0)/m.length*100):0;}
  function openMap(tab){if(state!=='play'||paused)return;mapTab=tab||'area';state='map';panelView='map';keys={};clearHeld();renderMap();beep(380,.08,'sine');}
  function closeMap(){if(state!=='map')return;state='play';panelView='';hidePanel();keys={};clearHeld();hudKey='';}
  function journalRows(){
    const seen=run.found||{};
    return STAGES.flatMap((room,i)=>{
      if(!room.wicks)return [];
      const npc=room.wayfarer;
      return [{room,i,here:i===stage,visited:i===stage||!!run.visited?.[i],
        boxes:room.chests.filter(c=>seen['chest:'+i+':'+c.slot]).length,
        secrets:room.secrets.filter((_,j)=>seen['s'+i+':'+j]).length,
        spoke:!!seen['road:'+npc.id],npc:npc.name}];
    });
  }
  function journeyArt(scene){
    const layered=scene==='dawn-bridge'||scene==='dawn-bank';
    const url=key=>'url('+sceneSrc(key)+')';
    return 'data-art="'+scene+'" style="background-image:'+url(scene)+(layered?','+url('dawn-valley'):'')+'"';
  }
  function lampStory(){
    const f=run.found||{};
    if(f.supperCart)return ['dawn-bridge','修好的车铃','修钟匠答应了。等城里的窗亮起来，他就把第一锅粥送上桥。'];
    if(f.shadeHome){
      return ['rest','门边的矮钩',stage===12?'汤摊边的灯罩轻轻响了一声。只差最后一声钟了。':
        '阿苓的灯罩已经挂回汤摊。沉钟之巅的修钟匠也许还记得她。'];
    }
    if(keepsakes.shade){
      if(stage>10)return ['sewers','没能送回的灯罩','驿站的灯火已在身后。下一趟，记得在城墙后的汤摊多停一会儿。'];
      if(hasShadeHook())return ['rest','矮钩就在这里','走到烛叟的摊位右边，找到比汤勺低一截的钩子，把灯罩挂回去。'];
      if(f.shadeCord)return ['ramparts','系了红线的灯罩','旗卒打了一个双扣。城墙后的驿站里，汤摊右边有只挂灯的矮钩。'];
      if(stage>6)return ['rest','带回汤摊','提梁断了，烛叟也许能补好。别错过下一座驿站里汤摊右边的矮钩。'];
      return ['sewers','罩底的「苓」字','落日城墙上有个送信的旗卒。给他看看灯罩，他也许认得这个名字。'];
    }
    if(stage>3)return ['sewers','河水带走的信','这趟没能带回灯罩。下次经过腐水下水道，沿着蓄水池底的石路找一找。'];
    if(stage===3)return ['sewers','船头的小辫绳',f['road:ferrier']?'渡渠婆婆说，船头系着一只空灯罩。到她右手边的水道下层看看。':'留意水道旁的渡渠婆婆。她知道退水时，哪些东西被冲上了岸。'];
    if(f['road:mason'])return ['quay','管道里的回声','石匠捡过一只空灯罩，托渡渠婆婆收着。走过监牢，就能去水道问问。'];
    if(stage===0)return ['quay','桥头的两声轻响','灰管边的石匠似乎在等一句回音。和他聊聊，听听桥下发生过什么。'];
    return ['quay','漂过桥下的灯','水道里的渡渠婆婆，收着不少被水冲来的旧物。'];
  }
  function trackedChest(){
    if(!run.marker||secretRoom||trial)return;
    return chests.find(c=>!c.open&&c.key===run.marker);
  }
  function knownChest(){
    if(!L.wicks||secretRoom||trial)return;
    const x=p.x+p.w*.5;
    return chests.filter(c=>!c.open&&(mapLevel(c.x)||relics.guide))
      .sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
  }
  function toggleMarker(){
    if(state!=='map'||mapTab!=='journal')return;
    const target=trackedChest(),next=knownChest();
    if(!target&&!next)return;
    run.marker=target?'':next.key;
    saveRun();closeMap();
    if(target)say('已收起宝箱路标',1.5);
    else say('金色路标指向'+chestTitle(next).split(' · ')[0]+'，开箱后自动收起。',2.8);
  }
  function renderJournal(){
    const rows=journalRows();
    const sum=field=>rows.reduce((total,r)=>total+(+r[field]),0);
    const [image,title,line]=lampStory();
    const mark=trackedChest(),chest=mark||knownChest(),here=rows.find(r=>r.here);
    const progress=rows.map(r=>{
      const stars=r.boxes===3&&r.secrets===2&&r.spoke;
      return '<div class="road-entry'+(r.here?' here':'')+(!r.visited?' unseen':'')+'">'+
        '<b>'+(r.here?'› ':stars?'✦ ':'')+r.room.name+'</b>'+
        '<span>'+r.boxes+' / '+r.room.chests.length+'</span><span>'+r.secrets+' / '+r.room.secrets.length+'</span>'+
        '<span class="'+(r.spoke?'met':'')+'">'+(r.spoke?'✓ '+r.npc:r.visited?'未交谈':'未到访')+'</span></div>';
    }).join('');
    const caption=here?.boxes===3?'本层三只宝箱已集齐，额外获得一枚魂灯碎片。':
      '每层集齐三只宝箱可多得一枚魂灯碎片。集满三片，增加一格生命。';
    const action=chest?'<button class="secondary" id="journal-mark">'+(mark?'收起宝箱路标':'追踪'+chestTitle(chest).split(' · ')[0])+'<span> ↗</span></button>':
      here&&here.boxes<3?'<small>发现宝箱或买到路图后，可在这里追踪最近的宝箱。</small>':'';
    return '<section class="travel-book"><div class="travel-art" '+journeyArt(image)+'>'+
      '<div><small>沿途见闻</small><h2>'+title+'</h2><p>'+line+'</p></div></div>'+
      '<div class="travel-page"><div class="travel-head"><h2>旅途手记</h2><small>'+CHARS[p.char].name+' · '+
      (selectedRoute?'自由选关':'第 '+(cycle+1)+' 周目')+' · '+clockText(run.time)+'</small></div>'+
      '<div class="road-entry totals"><b>本次旅程</b><span>宝箱 '+sum('boxes')+'</span><span>暗室 '+sum('secrets')+'</span><span>旅人 '+sum('spoke')+'</span></div>'+
      progress+'<div class="travel-note"><span>'+artImg('shard')+'</span><p>'+caption+'</p></div>'+action+'</div></section>';
  }
  function vaultBook(){
    const found=run.found||{};
    const rows=STAGES.flatMap((room,i)=>{
      if(!room.wicks)return [];
      return CHAMBERS[room.theme].map((q,j)=>{
        const state=found['s'+i+':'+j],n=q.sequence?.length||q.nodes.length;
        const complete=state===true,step=clamp(Math.trunc(Number(found['vault'+i+':'+j]))||0,0,n);
        return {q,room,i,complete,state,n,step};
      });
    });
    const n=rows.filter(r=>r.complete).length;
    return '<section class="vault-book"><div class="vb-head"><h2>墙后的十件遗物</h2><strong>'+n+' / 10</strong></div>'+
      '<p>每层取齐两份藏品，再得 60 余烬和一瓶药。打开过的暗门会留在路图上。</p><div class="vb-grid">'+
      rows.map(({room,i,q,state,complete,step,n})=>'<article class="'+(complete?'collected':state?'known':'unknown')+'"><small>'+
        (i===stage?'此层　':'')+room.name+'　'+(complete?'已收藏':state?'机关 '+step+' / '+n:'未发现')+
        '</small><h3>'+(state?q.name:'未探明的裂墙')+'</h3><p>'+(complete?'<strong>'+q.record+'</strong>　'+q.line:state?q.hint:'')+'</p></article>').join('')+'</div></section>';
  }
  function drawVaultMap(cw,ch){
    const r=secretRoom,q=r.plan,b=r.body;
    parchment(cw,ch);
    const X=x=>23+x*(cw-46)/q.w,Y=y=>40+(y-135)*(ch-88)/365;
    const label=(str,x,y,color,size=12)=>{
      ctx.fillStyle=color;ctx.textAlign='center';ctx.font='bold '+size+'px "Microsoft YaHei",sans-serif';ctx.fillText(str,x,y);
    };
    for(const a of r.tiles){
      const y=Y(a.y),x=X(a.x),w=X(a.x+a.w)-x;
      if(a.k==='hoist'||a.k==='rise'){
        ctx.save();ctx.setLineDash([4,4]);line([x+w*.5,Y(a.y0),x+w*.5,Y(a.y0+a.amp)],1.4,'#516f6e');ctx.restore();
      }
      if(a.k==='wind')label('↑',x+w/2,y-8,'#235b5b',19);
      box(x,y,w,5,a.off?'#9a8867':a.k==='crack'?'#963924':a.amp?'#215a62':'#59412f');
    }
    label('出口',X(99),Y(r.tiles[0].y)-9,INK);
    label(r.door.claimed?'归途':'藏品',X(vaultX(r.prize)),Y(r.prize.y)-10,'#763e29');
    for(const n of r.nodes){
      const x=X(vaultX(n.a)),y=Y(n.a.y)-11;
      if(r.order[r.done]===n.j)circle(x,y,11,'#fff8c2','#a66716',1.5);
      circle(x,y,8,vaultLit(r,n)?'#206756':'#644639');
      label(''+(n.j+1),x,y+4,'#fff4cd',11);
    }
    const xx=X(vaultX(b)),yy=Y(vaultY(b));
    poly([xx-6,yy+15,xx,yy+4,xx+6,yy+15],'#fae5ad','#333849',1.7);
    label('▲ 你　 金圈 目标　 青色 已激活',cw/2,ch-18,INK,cw<370?11:13);
  }

  function mapTabs(){return trial||L.tutorial?['area','world']:Object.keys(run.found||{}).some(k=>/^s\d+:[01]$/.test(k))?['area','world','journal','vault']:['area','world','journal'];}
  function turnMap(dir){
    const tabs=mapTabs();
    mapTab=tabs[(tabs.indexOf(mapTab)+dir+tabs.length)%tabs.length];renderMap();
  }
  function drawTrackedChest(){
    const target=trackedChest();
    if(!target||talk||paused||state!=='play'||titleT>0)return;
    const px=p.x+p.w/2,py=p.y-16,dx=target.x-px,dy=target.y-39-py;
    const d=Math.hypot(dx,dy);
    if(d<74)return;
    const k=Math.min(d-38,Math.max(78,Math.min(140,W*.15)));
    const angle=Math.atan2(clamp(dy,-Math.abs(dx)*.7-65,Math.abs(dx)*.7+65),dx);
    ctx.save();ctx.translate(px,py);ctx.rotate(angle);
    for(let i=0;i<5;i++){
      const t=(i+time*1.25)%5/5;
      ctx.globalAlpha=.25+.6*t;
      circle(28+t*(k-34),0,1.4+t,'#ffd17b');
    }
    ctx.translate(k,0);ctx.globalAlpha=.95;
    line([-2,-6,6,0,-2,6],6,'#33271c');
    line([-2,-6,6,0,-2,6],3,'#ffd987');
    ctx.rotate(-angle);ctx.translate(0,-19);
    box(-9,-6,18,12,'#dca055');ctx.strokeStyle='#2d201b';ctx.lineWidth=2;ctx.strokeRect(-9,-6,18,12);
    line([-9,-1,9,-1],2,'#462d22');box(-2,-3,4,5,'#fff3b4');ctx.restore();
  }

  function renderMap(){const has=hasMap(),ch=chests.length,chOpen=chests.filter(c=>c.open).length,sec=secrets.length,secOpen=secrets.filter(s=>s.open).length,mapped=!L.rest&&!L.arena&&!L.tutorial;
    const inside=secretRoom&&mapTab==='area';
    const info=inside?vaultTask(secretRoom):mapTab==='area'?(mapped?'已探索 '+exploredPct()+'%'+' · ':'')+'宝箱 '+chOpen+' / '+ch+(sec?' · 暗室 '+secOpen+' / '+sec:'')+' · 魂灯碎片 '+((p.shards||0)%3)+' / 3'+(L.mapStand!=null?(has?' · 已有全层路图':' · 路图匣可购全层图（'+mapPrice()+' 余烬）'):''):'墨迹标出已探索的路段，白色灯标是你的位置';
    const route=inside?'<div class="map-route"><strong>线索</strong><span>'+secretRoom.plan.hint+'</span></div>':mapTab==='area'&&L.wicks?'<div class="map-route"><strong>'+(!L.wicks[run.litWicks]?'东门':L.wicks[run.litWicks].door?'门灯':'下一盏')+'</strong><span>'+guideGoal()+'</span></div>':'';
    const labels={area:secretRoom?'室内图':'这一层',world:'沉钟地宫',journal:'手记',vault:'密室'};
    const tabs=mapTabs().map(k=>'<button data-mtab="'+k+'" aria-pressed="'+(k===mapTab)+'"'+(mapTab===k?' class="on"':'')+'>'+labels[k]+'</button>').join('');
    const content=mapTab==='vault'?vaultBook():mapTab==='journal'?renderJournal():'<div class="map-head"><b>'+(inside?secretRoom.plan.name:mapTab==='area'?(L.rest?L.name:L.n+' · '+L.name):'沉钟地宫')+'</b><small>'+info+'</small></div>'+route+'<canvas id="map-canvas"></canvas>';
    setPanel('<div class="sheet wide mapview"><div class="map-tools"><div class="tabs">'+tabs+
      '</div><button class="secondary" id="map-close">合上地图</button></div>'+content+
      '<p class="footnote">'+(controller.active?'B 合上 · LB / RB 切换 · A 确认':coarse()?'':K('map')+' / Esc 合上 · ← → 切换'+(mapTab==='journal'&&(trackedChest()||knownChest())?' · 回车切换路标':''))+'</p></div>','地图 · '+labels[mapTab]);

    panel.querySelectorAll('[data-mtab]').forEach(b=>b.onclick=()=>{mapTab=b.dataset.mtab;renderMap();});
    document.getElementById('map-close').onclick=closeMap;
    if(mapTab==='journal'){
      if(trackedChest()||knownChest())document.getElementById('journal-mark').onclick=toggleMarker;
    }else paintMap();
    focusFirst(mapTab==='journal'&&(trackedChest()||knownChest())?'#journal-mark':'.tabs .on');
  }
