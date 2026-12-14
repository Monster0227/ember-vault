  const POST_NAMES=['落日驿道','悬钟索桥','晨风山口'];
  let relay=null;
  function postCourse(){
    const flats=[],slides=[],cracks=[],seals=[],stops=[{x:120,y:480}],panels=[];
    // Each leg has six stamped envelopes, two safety landings and an arrival.
    // Numbers specify clear span, top, width, construction and stamp.
    let cursor=355;
    const routes=[
      [[72,423,177,'',1],[88,360,144,'',1],[94,412,152],[115,322,142,'',1],[116,265,184,'rest'],[128,340,142,'x',1],[110,422,123,'',1],[92,338,150,'',1],[106,389,166]],
      [[92,350,132,'x',1],[118,274,138,'',1],[114,342,100,'cr'],[120,379,145,'y',1],[116,314,174,'rest'],[121,212,122,'cr',1],[124,279,110,'cr'],[127,341,123,'x',1],[116,273,120,'',1],[112,376,125]],
      [[130,294,124,'y',1],[156,205,109,'cr',1],[148,299,100,'cr'],[125,383,155,'rest',1],[140,245,130,'x'],[132,180,125,'',1],[152,262,102,'cr'],[147,353,132,'y',1],[160,246,132,'',1],[155,348,115,'cr']]
    ];
    function add(x,y,w,kind,stamp,leg){
      panels.push({x,y,w,kind,leg});
      if(kind==='cr')cracks.push([x,y,w]);
      else if(kind==='x'||kind==='y')slides.push([x,y,w,kind==='x'?44:0,kind==='y'?-48:0,3.2,.13*leg]);
      else flats.push([x,y,w]);
      if(stamp)seals.push({x,y,w});
      if(kind==='rest')stops.push({x:x+w/2,y});
    }
    for(let i=0;i<routes.length;i++){
      for(const [gap,y,w,k,stamp] of routes[i]){cursor+=gap;add(cursor,y,w,k||'',stamp,i);cursor+=w;}
      if(i<2){cursor+=94;add(cursor,410,284,'rest',false,i);cursor+=284;}
    }
    const end=cursor+122;
    return {theme:'ramparts',chapter:1,hpK:1,dmgK:1,n:'逐风',name:'云桥邮路',w:end+478,exit:end+254,seed:6407,
      tutorial:true,parkour:true,gaps:[[355,end]],plats:flats,movers:slides,crumbles:cracks,ens:[],spikes:[],acid:[],secrets:[],chests:[],caches:[],traps:[],seals,stops,panels};
  }
  function showPost(){
    panelView='post';const has=postBest;
    setPanel('<section class="sheet dispatch"><div class="dispatch-art" style="background-image:linear-gradient(0deg,#11202c 0%,transparent 74%),url('+sceneSrc('dawn-valley')+')">'+
       '<div><small>河湾急件　/　独立跑酷</small><h1>逐风邮路</h1><p>天亮以前，把第一封平安信送到山那头。</p></div></div><div class="dispatch-page">'+
       '<div class="dispatch-gift"><div class="faceplate">'+portraitTile('kite')+'</div><div><b>'+(has?'逐风信使已加入':'跑完全程，解锁逐风信使')+'</b><p>此后新旅程自带 60 余烬。单次集齐 18 枚信印，增至 120 余烬。</p></div></div>'+
       '<p>小引灯人送信，可在空中再跳一次。<br>蓝灯标出移动台，红绳木板落脚后会塌。掉下去从最近的绿旗重来，已收集的信印保留。</p>'+
       '<p class="dispatch-tip">'+(has?'最快 '+trialTime(has.time)+'　最多 '+has.seals+'/18　最少跌落 '+has.falls+' 次':'不限时，不消耗主线道具。'+(coarse()?'摇杆向右，连按两次跳跃。':'按 '+K('right')+' 向右，按住 '+K('jump')+' 跳得更高。'))+'</p>'+
       '<div class="dispatch-actions"><button class="primary" id="post-launch">'+(has?'再次送信':'出发送信')+' ↗</button><button class="secondary" data-back>返回</button></div></div></section>');
    bindBack();document.getElementById('post-launch').onclick=startPost;focusFirst('#post-launch');
  }
  function startPost(){
    cancelPassage();unlockAudio();selectedRoute=false;trial=null;cycle=0;lastWrittenSave=null;relay=null;
    reset(true,'lamp');
    const road=postCourse();
    relay={road,seconds:0,falls:0,leg:0,seen:-1,count:0,started:false,stop:road.stops[0],lastHud:'',timer:0};
    document.getElementById('stage').classList.add('mail-run');
    loadStage(-1,true);run.guided=false;titleT=0;
    for(const s of road.seals)s.pl=platforms.find(a=>a.x===s.x&&a.y===s.y);
    for(const s of road.stops.slice(1))s.pl=platforms.find(a=>a.x+a.w/2===s.x&&a.y===s.y);
    hudKey='';syncHud();
    say(coarse()?'面向右方，起跳后再按一次跳跃':'向右送信 · 长按 '+K('jump')+' 起跳，空中再跳一次',3.5);
  }
  function pausePost(){
    showPanel('邮路歇脚',POST_NAMES[relay.leg]+'　'+trialTime(relay.seconds)+'<br>信印 '+relay.count+' / 18　跌落 '+relay.falls+' 次','继续送信',togglePause,[
      {label:'重新出发',fn:startPost},{label:'设置',fn:()=>renderSettings('pause')},{label:'回到开始界面',fn:showMenu}]);focusFirst();
  }
  function finishPost(){
    const q={seals:relay.count,time:Math.max(.01,Math.min(86400,relay.seconds)),falls:relay.falls},old=postBest;
    postBest=combinePost(postBest,q);localStorage.setItem(POST,JSON.stringify(postBest));
    hud.hidden=true;touch.hidden=true;panelView='post-done';state='win';keys={};clearHeld();notice.style.opacity=0;messageT=0;
    const reward=(!old?'逐风信使已加入。':'')+(postBest.seals===18?'以后每次新旅程都带 120 余烬。':'新旅程自带 60 余烬。收齐 18 枚信印可增至 120。');
    setPanel('<section class="sheet dispatch"><div class="dispatch-art" style="background-image:linear-gradient(0deg,#11202c,transparent 90%),url('+sceneSrc('dawn-valley')+')"><div><small>三段邮路　/　平安信已送达</small><h1>山那边有了回信</h1><p>「桥修好了。下回，一起走回来吧。」</p></div></div><div class="dispatch-page"><div class="dispatch-gift"><div class="faceplate">'+portraitTile('kite')+'</div><div><b>'+(!old?'新同伴 · 逐风信使':q.time<old.time?'刷新最快纪录':'信已送到')+'</b><p>'+reward+'</p></div></div>'+
      '<p class="dispatch-tip">'+trialTime(q.time)+'　信印 '+q.seals+'/18　跌落 '+q.falls+' 次</p>'+
      '<div class="dispatch-actions"><button class="primary" id="post-bearer">选择信使 ↗</button><button class="secondary" id="post-again">再跑一次</button><button class="secondary" id="post-home">主菜单</button></div></div></section>');
    document.getElementById('post-bearer').onclick=()=>{showMenu();pickChar='kite';pickCycle=0;renderChars(true);};
    document.getElementById('post-again').onclick=startPost;document.getElementById('post-home').onclick=showMenu;focusFirst('#post-bearer');beep(782,.35,'sine',.035);
  }
  function postStep(dt,land){
    const r=relay,px=p.x+p.w/2,py=p.y+26;
    if(!r.started&&(Math.abs(p.vx)>1||!p.ground||p.x>130))r.started=true;
    if(r.started)r.seconds+=dt;
    r.timer=Math.max(0,r.timer-dt);
    for(const a of L.stops)if(a.pl&&a.pl===land&&a.x>r.stop.x){
      r.stop=a;burst(a.x,a.y-24,'#99ffdb',18);beep(525,.16,'sine',.035);
      if(a.x===L.stops[2].x||a.x===L.stops[4].x)say(POST_NAMES[a.x===L.stops[2].x?1:2]+' · 已留灯',1.7);
      else say('绿旗已点亮',1.1);
    }
    for(const s of L.seals){
      if(s.claimed||s.pl.off)continue;
      const x=s.pl.x+s.w*.5,y=s.pl.y-42;
      if(Math.abs(x-px)<35&&Math.abs(y-py)<46){
        s.claimed=true;r.count++;burst(x,y,'#ffdf8c',14);pop(x,y-12,'信印 '+r.count,'#fff5ce');
        beep([392,440,523,587,659,784][(r.count-1)%6],.17,'sine',.035);
      }
    }
    if(p.y>FLOOR+115){
      r.falls++;r.timer=.32;
      Object.assign(p,{x:r.stop.x-13,y:r.stop.y-p.h,vx:0,vy:0,ground:true,jumps:0,roll:0,rollFromGround:false,buffer:0,drop:null,on:null,coyote:.13,trail:[],cape:null});
      for(const a of platforms)if(a.cr){a.cr.st=0;a.cr.t=0;a.cr.fy=0;a.off=false;}
      cam=clamp(p.x-W*.31,0,Math.max(0,WORLD-W));viewY=Math.min(verticalBase,p.y-H*.48);
      burst(p.x+13,p.y+36,'#b1ffdf',12);say('信件无损 · 从绿旗继续',1.05);
    }
    const leg=p.x<L.stops[2].x?0:p.x<L.stops[4].x?1:2;r.leg=leg;
    cam=clamp(cam+(p.x+13-W*.32-cam)*(1-Math.exp(-dt*12)),0,Math.max(0,WORLD-W));
    if(p.x+13>=L.exit&&p.ground){finishPost();return;}
    syncHud();
  }
  function renderPostHud(){
    const r=relay;
    const label=(r.leg+1)+'/3　'+POST_NAMES[r.leg]+'　✦ '+r.count+'/18　'+trialTime(r.seconds).slice(0,-1);
    if(label!==r.lastHud){r.lastHud=label;document.getElementById('zone').textContent=label;hudView.zone='';}
    const progress=Math.round(100*clamp((p.x-120)/(L.exit-120),0,1));
    if(progress!==r.seen){r.seen=progress;document.getElementById('progress-fill').style.width=progress+'%';hudView.progress=-2;}
    document.getElementById('progress').hidden=false;
  }
  function stamp(x,y,collected){
    ctx.save();ctx.translate(x,y);
    if(collected){circle(0,0,4,'#5ad0a9','#28483c',1);ctx.restore();return;}
    const y0=Math.sin(time*3.1+x*.14)*3;ctx.translate(0,y0);ctx.rotate(.1*Math.sin(time*2+x*.01));
    bloom(0,0,41,'#ffbd56',.36);
    poly([-14,-10,14,-10,14,10,-14,10],'#ffe7a9','#693a20',1.6);
    poly([-14,-10,14,-10,0,3],'#fff6d4','#ae6930',1.2);
    circle(0,2,4,'#c6492b','#763922',1);circle(1,1,1.3,'#ffe7a5');
    ctx.restore();
  }
