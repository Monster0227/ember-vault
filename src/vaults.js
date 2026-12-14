  const CHAMBERS={
    prison:[
      {name:'留灯牢房',skin:'bars',art:'ash-gallery',mode:'lamp',c:'#ffbd65',w:1400,
        tiles:[[0,478,245,'bank'],[286,415,163],[500,345,176,'beam'],[732,280,145,'beam'],[917,350,149],[1121,410,279,'bank']],
        nodes:[1,3],prize:5,goal:'点亮两盏旧灯',hint:'跳到灯架旁，逐盏点火。',record:'值夜牌',line:'名字一排排被划掉了。最后一栏还写着「有人回来，就添油」。'},
      {name:'绞盘夹层',skin:'shaft',art:'ash-vault',mode:'lever',c:'#fcaa66',w:1150,
        tiles:[[0,487,260,'bank'],[303,432,181,'beam'],[536,480,207,'bank'],[801,444,183,'hoist',-213,4.3],[574,229,173,'beam'],[367,169,153],[80,212,227]],
        nodes:[2,4],prize:6,goal:'扳动右侧的绞盘',hint:'搭铁笼升到高处，往左找第二只手柄。',record:'打结的麻绳',line:'每一截绳结正好隔着一只手。那一夜，看守把绳子留在了牢门里。'}],
    sewers:[
      {name:'双阀泵站',skin:'pump',art:'sewers',mode:'valve',c:'#7aefc5',w:1510,
        tiles:[[0,413,239,'bank'],[286,342,157,'grate'],[501,276,150,'grate'],[708,336,157,'grate'],[911,292,159],[1128,418,112,'flood'],[1288,472,222,'bank']],
        nodes:[1,4],prize:6,goal:'转动双阀，排空水池',hint:'两只阀轮各管一边。水线下降后再去右下方。',record:'泵工的工单',line:'「河湾还在取水。」本该关死的闸门，让泵工垫进了一枚铜钱。'},
      {name:'漂灯暗渠',skin:'river',art:'sewers',mode:'float',c:'#93f5e7',w:1760,
        tiles:[[0,438,227,'bank'],[272,389,163,'raft',43,3.8],[535,344,147],[736,382,178,'raft',46,4.6,.5],[1015,326,155,'grate'],[1228,275,130,'rise',39,3.7],[1410,337,113],[1572,399,188,'bank']],
        nodes:[1,3,5],prize:7,goal:'接住漂流的灯花',hint:'落到浮台上就能接住灯花，不用按交互。',record:'纸船',line:'纸船底下写着一个地址。水流到哪儿，阿苓就知道该往哪儿找人。'}],
    ramparts:[
      {name:'西风信台',skin:'kites',art:'ramparts',mode:'wind',c:'#ffdf90',w:1640,
        tiles:[[0,480,252,'bank'],[297,423,177,'wind'],[527,242,192,'beam'],[771,315,139,'beam'],[960,407,154,'wind'],[1168,220,143],[1366,291,274,'bank']],
        nodes:[2,3,5],prize:6,goal:'乘风接住三封飞信',hint:'站上风眼，顺风向右。落在信封旁即可收信。',record:'家书',line:'信纸上画了三扇亮着灯的窗。写信的人说，认准中间那一扇。'},
      {name:'断垛旗语',skin:'flags',art:'ramparts',mode:'flag',c:'#f6bd7b',w:1560,sequence:[1,0,2],
        tiles:[[0,424,220,'bank'],[274,367,177,'beam'],[496,302,168],[704,357,168,'beam'],[919,309,130,'crack'],[1106,254,123,'crack'],[1286,307,274,'bank']],
        nodes:[1,2,3],prize:6,goal:'依旗谱升起三面旗',hint:'旗谱从左到右读。挂起中间的旗后，先向左折返。',record:'残缺的旗谱',line:'城墙上的旗终于回了一句。「门外没有敌人。是赶夜路的人。」'}],
    ossuary:[
      {name:'守灵灯阵',skin:'shrine',art:'ossuary',mode:'plate',c:'#c1afff',w:1640,
        tiles:[[0,465,228,'bank'],[276,398,156],[485,325,145],[683,266,147],[893,295,121,'veil'],[1069,234,137,'veil'],[1263,300,124,'veil'],[1430,365,210,'bank']],
        nodes:[1,2,3],prize:7,goal:'踩亮三座灯龛',hint:'在发光的地砖上站稳，等石桥浮起再出发。',record:'半截白烛',line:'烛泪沿着石缝排成了一条路，尽头那一盏，是留给守夜人的。'},
      {name:'回声礼堂',skin:'choir',art:'ossuary',mode:'chime',c:'#a7dfff',w:1350,sequence:[0,2,1,2],
        tiles:[[0,461,207,'bank'],[253,391,164],[461,331,169],[674,391,161],[894,326,153,'veil'],[1104,258,246,'bank']],
        nodes:[1,2,3],prize:5,goal:'按钟谱敲响小钟',hint:'照着数字逐次敲钟。金色标记提示下一音，不用听声也能完成。',record:'木头钟槌',line:'一个低音，两个高音。中间那拍故意放慢，好让孩子们跟得上。'}],
    tower:[
      {name:'擒纵工坊',skin:'drive',art:'foundry-bell',mode:'crank',c:'#ffcc7a',w:1630,
        tiles:[[0,480,220,'bank'],[264,423,156,'grate'],[474,361,140,'rise',-45,3.4],[664,295,167,'grate'],[872,357,142,'rise',40,3.4,.5],[1068,408,155,'grate'],[1260,338,126,'veil'],[1431,268,199,'bank']],
        nodes:[1,3,5],prize:7,goal:'接合三组齿轮',hint:'踏上升降台，到固定的轴台接合齿轮。',record:'铜簧',line:'修钟匠在铜簧上刻了道小小的缺口。凭这道记号，一只手也能把它装回去。'},
      {name:'逆时钟楼',skin:'dial',art:'quay-belfry',mode:'hands',c:'#ffe5a3',w:1340,
        tiles:[[0,488,230,'bank'],[282,421,148,'grate'],[487,475,168,'grate'],[704,445,152],[904,411,151,'grate'],[1108,368,173,'hoist',-178,4.4],[891,174,159,'grate'],[673,218,164],[444,160,170,'grate'],[149,211,227]],
        nodes:[2,4,6,8],prize:9,goal:'下层向右，校准四处钟轴',hint:'底层向右走，搭最右边的铁笼上楼，再沿上层向左。',record:'停在清晨的表',line:'指针动了。那座让全城人等了很久的钟，终于也等到了自己的回音。'}],
    furnace:[{name:'存炭间',skin:'bars',art:'furnace',mode:'lamp',c:'#ffba69',w:855,
      tiles:[[0,455,236,'bank'],[276,392,168],[482,336,144],[661,399,194,'bank']],nodes:[1],prize:3,goal:'点亮旧灯',hint:'跳上石台，在旧灯旁交互。',record:'引火石',line:'火种留给下一位进来的人。'}]
  };
  const vaultPhysics=new EmberCore.Physics();
  const vaultVerbs={lamp:'点灯',lever:'拉杆',valve:'转阀',flag:'升旗',chime:'敲钟',crank:'接合',hands:'校钟'};
  const vaultX=b=>b.x+b.w/2,vaultY=b=>b.y+b.h;
  function vaultLayout(door){return CHAMBERS[L.theme][Math.max(0,secrets.indexOf(door))];}
  function vaultBuild(door){
    const plan=vaultLayout(door),tiles=plan.tiles.map(([x,y,w,k='stone',amp=0,period=1,phase=0],i)=>
      ({x,y,w,k,amp,period,phase,x0:x,y0:y,h:24,i,off:false,breakT:0,opacity:1}));
    const order=plan.sequence||plan.nodes.map((_,i)=>i),id='vault'+stage+':'+secrets.indexOf(door);
    const saved=run.found?.[id],done=door.claimed?order.length:Number.isInteger(saved)?clamp(saved,0,order.length):0;
    const body={x:110,y:tiles[0].y-52,w:26,h:52,vx:0,vy:0,ground:true,jumps:0,coyote:FEEL.coyote,buffer:0,drop:null,face:1,cut:false,on:tiles[0]};
    const r={plan,tiles,door,id,body,order,done,clock:0,motor:0,fall:0,lit:0,stride:0,landing:0,recover:0,safe:tiles[0],waves:[],lastLabel:'',prompt:'',banner:'',wait:0,wind:0};
    r.nodes=plan.nodes.map((index,j)=>({a:tiles[index],j,pulse:0,hold:0}));
    r.prize=tiles[plan.prize];r.motor=done===order.length?1:0;
    return r;
  }
  function vaultDone(r){return r.done>=r.order.length;}
  function vaultLit(r,n){return r.order.slice(0,r.done).includes(n.j);}
  function vaultTarget(r){return vaultDone(r)?r.prize:r.nodes[r.order[r.done]].a;}
  function vaultTask(r){
    const {plan:q,done}=r;
    if(r.door.claimed)return '藏品已收好 · 两端都可返回主路';
    if(vaultDone(r))return (q.mode==='lever'||q.mode==='hands'?'左上方':'右侧')+'的藏品已解封';
    if(q.mode==='lever'&&done)return '乘铁笼上行，向左拉杆';
    if(q.mode==='hands'&&done>=2)return done===2?'乘右侧铁笼上行':'沿上层往左，校准最后一轴';
    return q.goal;
  }
  function vaultMeter(r){
    const {plan:q,order,done}=r;
    if(r.door.claimed)return '已取';
    if(!q.sequence)return done+' / '+order.length;
    return order.map((v,i)=>'<i class="'+(i<done?'hit':i===done?'next':'')+'">'+(v+1)+'</i>').join('');
  }
  function vaultNote(r,message,seconds=2){r.banner=message;r.wait=seconds;}
  function clearSecretRoom(){
    if(!secretRoom)return;
    secretRoom=null;document.getElementById('stage').classList.remove('in-secret');
    document.getElementById('vault-strip').hidden=true;document.getElementById('vault-line').hidden=true;
    document.getElementById('vault-record').hidden=true;chestBtn.hidden=true;nearKind='';hudKey='';
  }
  function enterSecretRoom(door){
    p.aimTarget=null;p.aimReady=false;p.bowDraw=0;
    const r=secretRoom=vaultBuild(door);
    document.getElementById('stage').classList.add('in-secret');
    nearKind='';titleT=0;messageT=0;notice.style.opacity=0;hudKey='';
    gainT=0;gainBox.hidden=true;toastQ.length=0;itemBelt.hidden=true;
    document.getElementById('vault-strip').hidden=false;
    document.getElementById('vault-record').hidden=true;
    document.getElementById('vault-name').textContent=r.plan.name;
    document.getElementById('vault-strip').style.setProperty('--accent',r.plan.c);
    if(!door.claimed)vaultNote(r,r.done?'已保留机关进度 · '+vaultTask(r):r.plan.hint,3.8);
    else vaultNote(r,'这里的遗物已收录在地图的密室页',2.5);
    updateSecretRoom(0);syncHud();
  }
  function leaveVault(){
    if(!secretRoom||passage)return;
    scenePass(()=>{
      clearSecretRoom();p.inv=Math.max(p.inv,1.15);p.buffer=0;
      say('回到'+L.name,1.25);syncHud();
    });
  }
  function pauseVault(){
    const r=secretRoom;
    showPanel(r.plan.name,(r.door.claimed?'藏品已收好。':r.plan.hint)+'<br>离开后保留机关进度。','继续探索',togglePause,[
      {label:'返回主路',fn:()=>{togglePause();leaveVault();}},
      {label:'设置',fn:()=>renderSettings('pause')},
      {label:'回到开始界面',fn:()=>{saveRun();showMenu();}}]);focusFirst();
  }
  function vaultTouch(r,a,w=50){
    const b=r.body;return b.ground&&b.on===a&&Math.abs(vaultX(b)-vaultX(a))<=w;
  }
  function secretPlace(){
    const r=secretRoom,b=r.body;
    if(!b.ground)return '';
    if(b.on===r.tiles[0]&&Math.abs(vaultX(b)-99)<70)return 'outside';
    if(vaultTouch(r,r.prize,68))return r.door.claimed?'return':vaultDone(r)?'treasure':'locked';
    const n=r.nodes.find(n=>vaultTouch(r,n.a,58));
    if(n&&!vaultDone(r)&&vaultVerbs[r.plan.mode]&&(!vaultLit(r,n)||r.plan.sequence))return n;
    return '';
  }
  function vaultWave(r,x,y,col,life=.6){
    r.waves.push({x,y,col,life,max:life});
  }
  function vaultActivate(r,n){
    if(vaultDone(r))return;
    if(r.order[r.done]!==n.j){
      if(!r.plan.sequence&&vaultLit(r,n))return;
      vaultNote(r,r.plan.sequence?'下一处是 '+(r.order[r.done]+1)+' 号，已完成的部分保留':'先去发光的那一处',1.25);
      n.pulse=-.45;beep(165,.13,'sine',.023);return;
    }
    n.pulse=.74;r.done++;r.wait=0;
    vaultWave(r,vaultX(n.a),n.a.y-30,r.plan.c);
    beep([392,494,587,659][n.j%4],.42,'sine',.042);
    if(vaultDone(r)){
      vaultWave(r,vaultX(r.prize),r.prize.y-44,'#ffe09c',1.4);
      vaultNote(r,r.plan.skin==='pump'?'水位下降了 · 沿露出的石阶走':vaultTask(r),2);
    }else if(r.plan.mode==='lever'||r.plan.mode==='hands'&&r.done===2)vaultNote(r,vaultTask(r),2.5);
    rememberDiscovery(r.id,r.done);saveRun();syncHud();
  }
  function vaultTake(r){
    if(r.door.claimed||!vaultDone(r))return;
    r.door.claimed=true;rememberSecret(r.door,true);recordInscription(r);
    const prev=embers,owned=Object.keys(relics),blue=Object.keys(codex.blue),max=p.max;
    giveSecret(r.door);
    const extra=Object.keys(relics).find(k=>!owned.includes(k)),plan=Object.keys(codex.blue).find(k=>!blue.includes(k));
    const reward=extra?ITEMS[extra].name:plan?'图纸 · '+ITEMS[plan].name:embers>prev?'余烬 +'+(embers-prev):r.door.reward==='shard'?(p.max>max?'魂灯完整 · 生命上限 +1':'魂灯碎片 '+(p.shards%3)+' / 3'):'火油罐 ×2';
    const pair=secrets.length===2&&secrets.every(s=>s.claimed)&&!run.found?.['paired'+stage];
    if(pair){
      rememberDiscovery('paired'+stage,true);embers+=60;p.potions++;
      if(entry){entry.embers+=60;entry.potions++;}
    }
    saveRun();syncHud();r.wait=0;
    const paper=document.getElementById('vault-record');
    paper.innerHTML='<small>'+reward+(pair?'　双室集齐 · 余烬 +60，药瓶 +1':'')+'</small><b>'+r.plan.record+'</b><p>'+r.plan.line+'</p>';
    paper.hidden=false;r.recordT=6.2;
    vaultWave(r,vaultX(r.prize),r.prize.y-46,'#ffe0a0',1.1);
    beep(784,.55,'sine',.04);
  }
  function secretAction(a){
    const r=secretRoom,b=r.body;
    if(a==='jump'){
      if(r.wind>0&&b.vy<-FEEL.jumpSpeed)return;
      if(dirs().d&&b.ground&&b.on?.k!=='bank'&&b.on?.k!=='wind'){
        b.drop=b.on;b.y+=4;b.vy=85;b.jumps=1;b.coyote=0;b.buffer=0;b.ground=false;b.on=null;
      }else{b.buffer=FEEL.buffer;b.cut=false;}
    }
    if(a!=='interact')return;
    const here=secretPlace();
    if(here==='outside'||here==='return'){leaveVault();return;}
    if(here==='treasure')vaultTake(r);
    else if(here==='locked')vaultNote(r,'封印还在 · '+vaultTask(r),1.6);
    else if(here)vaultActivate(r,here);
    vaultHud(r);
  }
  function vaultHud(r){
    const here=secretPlace(),label=here==='outside'?'出暗门':here==='return'?'回主路':here==='treasure'?'取藏品':typeof here==='object'?vaultVerbs[r.plan.mode]:'';
    if(label!==r.lastLabel||chestBtn.hidden!==!label){
      r.lastLabel=label;chestBtn.hidden=!label;chestBtn.textContent=label;
    }
    const msg=r.wait>0&&(!here||here==='outside'||r.wait<=1.25&&r.nodes.some(n=>n.pulse<0))?r.banner:here==='locked'?'封印未开 · 跟随金光':label?(coarse()?'点「'+label+'」':K('interact')+'　'+label):'';
    const key=r.done+'|'+r.door.claimed+'|'+msg;
    if(key===r.hud)return;
    r.hud=key;
    document.getElementById('vault-meter').innerHTML=vaultMeter(r);
    document.getElementById('vault-task').textContent=vaultTask(r);
    const bar=document.getElementById('vault-line');bar.hidden=!msg;bar.textContent=msg;
  }
  function vaultMotion(r,dt){
    const b=r.body;
    r.motor=Math.min(1,r.motor+(vaultDone(r)?dt*.84:0));
    for(const a of r.tiles){
      let x=a.x0,y=a.y0;
      const k=a.k,phase=(1-Math.cos(TAU*(r.clock/a.period+a.phase)))/2;
      if(k==='raft')x+=a.amp*phase;
      if(k==='rise')y+=a.amp*phase;
      if(k==='hoist'){
        const running=r.done>=(r.plan.mode==='hands'?2:1);
        if(running&&(b.on===a||a.elapsed))a.elapsed=(a.elapsed||0)+dt;
        y+=a.amp*(.5-.5*Math.cos(TAU*(a.elapsed||0)/a.period));
      }
      if(k==='crack'&&a.breakT>0){
        a.breakT=Math.max(0,a.breakT-dt);a.off=a.breakT>0&&a.breakT<2.3;
      }
      if(k==='veil'||k==='flood'){
        const open=clamp(r.motor*1.45-.08*(a.i%3),0,1);
        a.off=open<.82;a.opacity=.13+.87*open;y+=(1-open)**2*(k==='veil'?42:152);
      }
      if(b.on===a&&!a.off){b.x+=x-a.x;b.y+=y-a.y;}
      a.x=x;a.y=y;
    }
    r.water=r.plan.skin==='pump'?352+r.motor*171:539;
    if(r.plan.skin==='pump')r.prize.off=r.motor<.76;
  }
  function vaultRecover(r){
    const a=r.safe,b=r.body;
    Object.assign(b,{x:vaultX(a)-13,y:a.y-b.h,vx:0,vy:0,ground:true,jumps:0,buffer:0,on:a,coyote:FEEL.coyote,drop:null});
    r.fall++;r.recover=.4;r.wind=0;r.landing=0;
    for(const tile of r.tiles)if(tile.k==='crack'){tile.off=false;tile.breakT=0;}
    vaultWave(r,vaultX(b),vaultY(b)-16,'#86e9e0');
    vaultNote(r,'回到落脚点 · 机关进度保留',1.35);
  }
  function updateSecretRoom(dt){
    const r=secretRoom,b=r.body,D=dirs(),dx=Number(D.r)-Number(D.l);
    r.clock+=dt;r.wait=Math.max(0,r.wait-dt);r.landing=Math.max(0,r.landing-dt);r.recover=Math.max(0,r.recover-dt);
    r.wind=Math.max(0,r.wind-dt);
    if(r.recordT>0&&(r.recordT-=dt)<=0)document.getElementById('vault-record').hidden=true;
    for(const q of r.waves)q.life-=dt;r.waves=r.waves.filter(q=>q.life>0);
    vaultMotion(r,dt);
    if(dt>0){
      const ground=b.ground;
      const speed=({bell:211,lamp:243,kite:253})[p.char]||230;
      b.vx+=clamp(dx*speed-b.vx,-speed*dt/(dx?FEEL.accel:FEEL.brake),speed*dt/(dx?FEEL.accel:FEEL.brake));
      if(dx)b.face=dx;
      b.coyote=b.ground?FEEL.coyote:Math.max(0,b.coyote-dt);
      if(b.buffer>0&&(b.coyote>0||((p.char==='lamp'||p.char==='kite')&&b.jumps<2))){
        b.vy=b.cut?-308:-FEEL.jumpSpeed;b.jumps=b.coyote>0?1:2;b.coyote=0;b.buffer=0;b.ground=false;b.on=null;
        if(b.jumps===2)vaultWave(r,vaultX(b),vaultY(b),'#b0feec',.29);
        beep(339,.067,'sine',.026);
      }
      b.buffer=Math.max(0,b.buffer-dt);
      b.vy+=FEEL.grav*dt*(b.vy>40?FEEL.fall:1);
      if(p.char==='kite'&&b.vy>143&&(isKey('jump')||down('jump'))&&!D.d)b.vy=143;
      vaultPhysics.move(b,b.vx*dt,b.vy*dt,r.tiles,540);b.on=vaultPhysics.landed;
      b.x=clamp(b.x,12,r.plan.w-b.w-12);
      if(b.drop&&b.y>=b.drop.y)b.drop=null;
      if(b.on){
        b.drop=null;b.jumps=0;r.stride+=Math.abs(b.vx)*dt*.067;
        if(!ground){r.landing=.14;beep(180,.06,'sine',.019);}
        if(['bank','stone','grate','beam'].includes(b.on.k)&&!b.on.off&&vaultTouch(r,b.on,b.on.w/2-7))r.safe=b.on;
        if(b.on.k==='crack'&&!b.on.breakT)b.on.breakT=3.05;
        if(b.on.k==='wind'&&!D.d){
          b.vy=-792;b.buffer=0;b.coyote=0;b.jumps=1;b.on=null;b.ground=false;r.wind=.66;
          vaultWave(r,vaultX(b),vaultY(b),'#dafffa');beep(467,.24,'sine',.028);
        }
      }
      if(vaultY(b)>(r.plan.skin==='pump'&&vaultX(b)>1072||r.plan.skin==='river'?r.water+24:565))vaultRecover(r);
    }
    for(const n of r.nodes){
      n.pulse-=Math.sign(n.pulse)*Math.min(Math.abs(n.pulse),dt);
      if(vaultDone(r)||r.order[r.done]!==n.j)continue;
      if(r.plan.mode==='plate'){
        n.hold=vaultTouch(r,n.a,55)?Math.min(.26,n.hold+dt):0;
        if(n.hold>=.24)vaultActivate(r,n);
      }
      if((r.plan.mode==='float'||r.plan.mode==='wind')&&Math.abs(vaultX(n.a)-vaultX(b))<49&&Math.abs(vaultY(b)-n.a.y)<61)vaultActivate(r,n);
    }
    vaultHud(r);
  }

  // Three cuts or a blast uncover the doorway. A legacy true value already includes its reward.
  function hitSecret(s,i){if(s.open)return;s.hp--;s.shake=.25;dust(s.x,s.y,4,0);for(let k=0;k<5;k++)emit_particles(s.x+(Math.random()-.5)*40,s.y-20-Math.random()*50,(Math.random()-.5)*90,-40-Math.random()*60,.5,.5,'#8a8070',2+Math.random()*2,1,undefined,undefined,undefined,undefined);beep(150+s.hp*40,.12,'square',.03);if(s.hp<=0)openSecret(s,i);}
  function openSecret(s,i){if(s.open)return;s.open=true;s.t=0;rememberSecret(s,'open');shake=Math.max(shake,6);burst(s.x,s.y-40,'#d8c8a8',20);
    for(let k=0;k<10;k++)chunks.push({x:s.x+(Math.random()-.5)*50,y:s.y-20-Math.random()*60,vx:(Math.random()-.5)*220,vy:-80-Math.random()*200,r:Math.random()*TAU,vr:(Math.random()-.5)*12,s:4+Math.random()*6,c:k%2?T.wall[0]:T.stone[2],life:1.4,floor:s.y,x0:s.x-300,x1:s.x+300});
    beep(90,.4,'sawtooth',.04);beep(880,.3,'sine',.03);beep(1320,.4,'sine',.025);say('裂墙后露出一道暗门 · '+(coarse()?'靠近后点「进暗门」':'靠近后按 '+K('interact')+' 进入'),3);saveRun();}
  function giveSecret(s){const r=s.reward,x=s.x,y=s.y-40;
    const before={embers,max:p.max,shards:p.shards||0,bag:Object.assign({},bag),relics:Object.assign({},relics)};
    if(r==='shard')gainShard(x,y);else if(r==='blue')gainBlueprint(x,y);
    else if(r==='relic'){const free=relicPool().filter(id=>!relics[id]);if(free.length){const id=free[Math.floor(Math.random()*free.length)];gain(id);loot.push({id:id,x:x,y:y,vx:0,vy:-260,t:0});}else{gain('bomb',2);loot.push({id:'bomb',x:x,y:y,vx:0,vy:-260,t:0});}}
    else{const n=Math.round(40*L.hpK);embers+=n;toast('ember','余烬 +'+n,'可以在篝火旁向烛叟换取补给');}
    if(entry){
      entry.embers+=embers-before.embers;entry.shards=(entry.shards||0)+(p.shards||0)-before.shards;
      if(p.max>before.max){entry.max+=p.max-before.max;entry.hp=entry.max;}
      for(const id of Object.keys(bag))entry.bag[id]=(entry.bag[id]||0)+bag[id]-(before.bag[id]||0);
      for(const id of Object.keys(relics))if(!before.relics[id])entry.relics[id]=true;
    }
    hudKey='';
  }
  function blastSecrets(x,y,R){secrets.forEach((s,i)=>{if(!s.open&&Math.abs(s.x-x)<R+30&&y>s.y-84-R&&y<s.y+R)openSecret(s,i);});}
