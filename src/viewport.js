  try{unlocked=readCount('ember:unlocked',1,4);best=readCount('ember:best');muted=localStorage.getItem('ember:muted')==='1';introSeen=localStorage.getItem('ember:intro-v3')==='1';const c=JSON.parse(localStorage.getItem('ember:codex')||'null');if(c)['seen','kills','items','lore','blue'].forEach(k=>{if(c[k]&&typeof c[k]==='object')for(const [id,n] of Object.entries(c[k]))if(/^[a-zA-Z][a-zA-Z0-9_-]{0,49}$/.test(id)&&!Object.hasOwn(Object.prototype,id)&&(typeof n==='boolean'||Number.isSafeInteger(n)&&n>=0&&n<=1e9))codex[k][id]=+n;});if(codex.seen.boss)codex.seen.warden=1;if(codex.kills.boss&&!codex.kills.warden)codex.kills.warden=codex.kills.boss;}catch(e){}
  function saveCodex(){try{localStorage.setItem('ember:codex',JSON.stringify(codex));}catch(e){}}
  // 图鉴记录：第一次见到 / 得到 / 读到时提示一下；击倒数只累加
  function note(kind,id){if(trial)return;const m=codex[kind];if(kind==='kills')m[id]=(m[id]||0)+1;else{if(m[id])return;m[id]=1;if(kind==='lore'){const l=LORE.find(q=>q.id===id);say('图鉴 · 传说「'+(l?l.title:id)+'」已记录',2.2);}}saveCodex();}
  function gain(id,n,quiet){const it=ITEMS[id];if(it.kind==='use'){if(!bag[sel])sel=id;bag[id]+=n||1;if(!itemBelt.hidden)refreshItemBelt();}else if(it.kind==='relic')relics[id]=true;else keepsakes[id]=true;note('items',id);hudKey='';if(!quiet)showGain(id,n);}
  // 获得提示：画面中间偏上浮出那样东西的画，下面一行名字和用处
  function itemHowTo(id){
    if(sel===id)return coarse()?'轻点左侧道具键使用，横滑换道具':'按 '+K('use')+' 使用';
    return coarse()?'横滑左侧道具键切换，轻点使用':'按 '+K('cycle')+' 切换后，按 '+K('use')+' 使用';
  }
  function itemStock(id){return L.tutorial?'练习场无限使用':'持有 '+bag[id]+' 件';}
  function showGain(id,n){
    const it=ITEMS[id]||UPS.find(u=>u.id===id);if(!it)return;
    if(it.kind==='use'){
      toast(id,'获得 '+it.name+' ×'+(n||1),'',4.6);
      return;
    }
    let effect=it.info;
    if(it.kind==='relic')effect+=' 已自动佩戴。';
    else if(it.kind==='memento')effect+=' 已收入行囊。';
    else if(id==='flask')effect+=' · '+(coarse()?'点药瓶治疗':'按 '+K('heal')+' 治疗');
    else if(p.skills[id]!=null)effect+=' · 已自动生效';
    toast(id,'获得 '+it.name,effect);
  }
  function artImg(id,dark){const u=artURL(id,dark);return u?'<img alt="" src="'+u+'">':icon(id);}
  function chip(id,v,label,tip,keyBadge){const t=tip?' title="'+tip+'" aria-label="'+tip+'"':'',lbl=label?'<small class="chip-label">'+label+'</small>':'',kb=keyBadge?'<kbd class="hud-key">'+keyBadge+'</kbd>':'';return'<span class="chip"'+t+'>'+artImg(id)+lbl+'<b>'+v+'</b>'+kb+'</span>';}
  // 场景里冒出来的道具：画 + 数量（不写名字）
  function popArt(id,label,x,y){floats.push({x:x,y:y,art:id,t:label||'',c:'#f6e6c4',life:1.2,big:false});}
  const coarse=()=>settings.touch==='show'||(settings.touch!=='hide'&&!controller.active&&window.matchMedia('(pointer:coarse)').matches);
  // 场景装饰用固定种子生成：每局都一样，不占存档
  function rng(s){return()=>(s=s*16807%2147483647)/2147483647;}
  const inGap=x=>L.gaps.some(g=>x>g[0]-12&&x<g[1]+12);
  function makeDecor(){const r=rng(L.seed),pick=a=>a[Math.floor(r()*a.length)],d={far:[],arches:[],walls:[],props:[],pillars:[],floor:[],fore:[]},ww=L.w;
    const bad=x=>L.spikes.some(s=>x>s[0]-20&&x<s[0]+s[1]*20+15)||L.acid.some(s=>x>s[0]-15&&x<s[0]+s[1]+15)||inGap(x);
    for(let x=0;x<1600;){const w=46+r()*104;d.far.push({x:x,w:w,h:120+r()*190,roof:pick(T.roofs||['spire','spire','flat','dome']),win:1+Math.floor(r()*3)});x+=w+8+r()*46;}
    for(let x=0;x<1300;x+=260)d.arches.push({x:x,warm:r()<.3,chain:r()<.55});
    for(let x=-150;x<ww*.55+2400;){const w=230+r()*270;d.walls.push({x:x,w:w});for(let q=x+70;q<x+w-60;q+=120+r()*150)d.props.push({x:q,k:pick(T.props),s:r()});x+=w+260+r()*280;}
    const landmarks=[L.exit,L.seal,L.mapStand,L.shop,L.wayfarer?.x,L.lore?.x,...(L.wicks||[]).map(w=>w.x)].filter(Number.isFinite);
    const spaceAt=(x,radius)=>landmarks.every(at=>Math.abs(x-at)>radius);
    for(let x=80;x<ww;x+=660){const q={x,broken:r()<.3,moss:r()};if(!inGap(x)&&!inGap(x+24)&&spaceAt(x,145))d.pillars.push(q);}
    for(let x=30;x<ww;x+=84+r()*115){if(bad(x)||!spaceAt(x,82))continue;d.floor.push({x,k:pick(T.floorProps),s:r()});}
    for(let x=680;x<ww*1.12+400;x+=840+r()*610)d.fore.push({x,k:pick(T.fore),s:r()});
    return d;}
  // 由主色推出明暗层次（拱窗、石柱），每个主题只算一次
  function tint(h,k){const n=parseInt(h.slice(1),16);let s='#';[16,8,0].forEach(b=>{const c=Math.max(0,Math.min(255,Math.round((n>>b&255)*k)));s+=(c<16?'0':'')+c.toString(16);});return s;}
  function prep(t){if(t.ready)return;t.ready=true;const a=t.arch,q=t.pil;t.archC=[tint(a,1.2),tint(a,1.45),tint(a,1.32),tint(a,.58)];t.pilC=[tint(q,1.1),tint(q,1.5),tint(q,.72),tint(q,1.42),tint(q,.62),tint(q,1.27),tint(q,1.8)];
    t.farEdge=tint(t.far,1.45);t.towerC=tint(t.far,.82);t.towerIn=tint(t.far,.45);t.winA=['rgba('+t.win+',.22)','rgba('+t.win+',.55)'];t.spikeC=t.spike?[t.spike,tint(t.spike,.7)]:['#9ea4a6','#6b7276'];}
  // 竖屏：视野至少 560 宽，地面放在 60% 高度，下方留给触屏按键；横屏触屏：画面上移，按键只压住地面以下
  let resizePending=false;
  function queueResize(){if(resizePending)return;resizePending=true;requestAnimationFrame(()=>{resizePending=false;resize();});}
  function resize(){const viewport=window.visualViewport,vw=viewport?viewport.width:innerWidth,vh=viewport?viewport.height:innerHeight;if(!Number.isFinite(vw)||!Number.isFinite(vh)||vw<1||vh<1){queueResize();return;}const d=Math.max(1,Math.min(devicePixelRatio||1,2)),playH=homecoming||vh>vw||!coarse()?vh:Math.max(120,vh-(vw>=740?92:104)),cw=Math.max(1,Math.round(vw*d)),ch=Math.max(1,Math.round(playH*d));if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;keys={};clearHeld();}canvas.style.width=vw+'px';canvas.style.height=playH+'px';document.getElementById('stage').style.width=vw+'px';document.getElementById('stage').style.height=vh+'px';ctx.imageSmoothingEnabled=false;tall=vh>vw;document.getElementById('stage').classList[coarse()?'add':'remove']('touch-layout');
    const previousWidth=W,climbOffset=viewY-verticalBase;
    if(tall){
      W=clamp(vw*1.5,560,900);scale=canvas.width/W;H=canvas.height/scale;verticalBase=FLOOR-H*.6;
    }else{
      H=coarse()?420:620;W=H*vw/playH;scale=canvas.height/H;verticalBase=coarse()?FLOOR-H*.8:0;
    }
    viewY=verticalBase+(state==='play'?Math.min(0,climbOffset):0);
    if(p&&state==='play'&&Math.abs(W-previousWidth)>1){
      const center=p.x+p.w/2,fraction=clamp((center-cam)/previousWidth,0,1);
      cam=clamp(center-fraction*W,0,Math.max(0,WORLD-W));
    }
    if(state==='map')paintMap();}
  addEventListener('resize',resize);addEventListener('orientationchange',()=>{queueResize();setTimeout(queueResize,150);setTimeout(queueResize,450);});
  if(window.visualViewport)window.visualViewport.addEventListener('resize',queueResize);
  document.addEventListener('fullscreenchange',queueResize);addEventListener('pageshow',queueResize);
  // 返回渲染逻辑坐标；世界坐标还需加 cam / viewY。每次读取边界，避免旋转后的旧缓存。
  window.mapTouchToCanvas=function(clientX,clientY){const r=canvas.getBoundingClientRect();if(r.width<=0||r.height<=0)return null;return{x:(clientX-r.left)*W/r.width,y:(clientY-r.top)*H/r.height};};

  let secretRoom=null;
  const particlesPool=new EmberCore.ObjectPool(512,()=>({x:undefined,y:undefined,vx:undefined,vy:undefined,life:undefined,max:undefined,color:undefined,size:undefined,g:undefined,glow:undefined,streak:undefined,drag:undefined,soft:undefined}),o=>{});
  const floatsPool=new EmberCore.ObjectPool(128,()=>({x:0,y:0,t:'',c:'#efe2c8',life:0,big:false,art:undefined}),o=>{o.art=undefined;o.t='';o.big=false;});
  function emit_particles(x,y,vx,vy,life,max,color,size,g,glow,streak,drag,soft){const o=particlesPool.acquire();if(!o)return;o.x=x;o.y=y;o.vx=vx;o.vy=vy;o.life=life;o.max=max;o.color=color;o.size=size;o.g=g;o.glow=glow;o.streak=streak;o.drag=drag;o.soft=soft;particles.push(o);}

  const shotsPool=new EmberCore.ObjectPool(256,()=>({k:undefined,x:undefined,y:undefined,vx:undefined,vy:undefined,g:undefined,life:undefined,d:undefined,pool:undefined,home:undefined,sp:undefined,flame:undefined,color:undefined,t:undefined,fire:undefined}),o=>{});
  function emit_shots(k,x,y,vx,vy,g,life,d,pool,home,sp,flame,color,t,fire){const o=shotsPool.acquire();if(!o)return;o.k=k;o.x=x;o.y=y;o.vx=vx;o.vy=vy;o.g=g;o.life=life;o.d=d;o.pool=pool;o.home=home;o.sp=sp;o.flame=flame;o.color=color;o.t=t;o.fire=fire;shots.push(o);}
  const inputQueue=new EmberCore.InputQueue(),physics=new EmberCore.Physics(),heroFSM=new EmberCore.HeroFSM(attackEvent);
  let audioPool=null,verticalBase=0,hitNoise=null,bandId='';
