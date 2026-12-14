  function shapeCrossing(room,x){
    const q={
      prison:{
        tag:'吊笼井',hue:'#ffc782',kind:'cage',
        blocks:[[0,115,455],[115,156,398],[271,134,341],[405,247,274]],
        boards:[[-439,413,147],[-237,347,130],[32,258,126],[222,202,144],[657,356,133],[844,404,147]],
        lifts:[[-56,355,112,0,-133,5.4]],bridge:'timber'},
      sewers:{
        tag:'分水堰',hue:'#9ce5be',kind:'sluice',
        blocks:[[0,115,422],[115,159,358],[274,94,419],[368,112,364],[480,176,307]],
        boards:[[-365,428,128],[-165,381,155],[280,276,116],[695,391,124],[867,427,165]],
        lifts:[[64,302,136,56,-37,4.3]],bridge:'grate'},
      ramparts:{
        tag:'折翼吊桥',hue:'#ffdca2',kind:'cliff',
        blocks:[[0,96,417],[96,178,355],[360,88,427],[448,211,347]],
        boards:[[-356,412,112],[-192,353,137],[7,285,102],[659,403,145]],
        cracks:[[313,290,108],[472,245,117],[847,335,111],[1030,395,120]],bridge:'timber'},
      ossuary:{
        tag:'白烛长阶',hue:'#d6ccff',kind:'nave',
        blocks:[[0,39,466],[39,39,452],[78,39,438],[117,34,424],[151,120,410],[271,34,394],[305,33,378],[338,32,362],[370,32,346],[402,32,330],[434,34,314],[468,191,298]],
        boards:[[-408,395,100],[-263,315,137],[-64,249,132],[119,206,118],[307,170,142],[678,371,140],[854,416,170]],
        bridge:'bone'},
      tower:{
        tag:'重锤机座',hue:'#ffd684',kind:'drive',
        blocks:[[0,117,457],[117,144,382],[261,150,307],[411,241,232]],
        boards:[[-526,417,128],[-221,287,137],[666,314,134],[860,417,119]],
        lifts:[[-339,383,111,0,-152,4.1],[-31,389,116,0,-207,5.6],[169,245,130,48,-82,3.6],[1026,389,124,0,-79,4.4]],bridge:'grate'}
    }[room.theme];
    q.x=x;room.crossing=q;
    const deck=room.theme==='tower'||room.theme==='sewers'?'grate':'timber';
    for(const [u,w,y] of q.blocks)room.terrain.push([x+u,w,y]);
    for(const [u,y,w] of q.boards)room.plats.push([x+u,y,w,room.theme==='ossuary'?null:deck]);
    for(const [u,y,w,dx,dy,pd] of q.lifts||[])(room.movers??=[]).push([x+u,y,w,dx,dy,pd,0]);
    for(const [u,y,w] of q.cracks||[])(room.crumbles??=[]).push([x+u,y,w]);
    // A second, optional approach to each eastern vault follows blue waylights.
    // Coordinates are fixed within the v9 room so explored map cells remain valid.
    const route={
      prison:{steps:[[6098,371,117,'timber']],trace:[[6018,452],[6152,371],[6141,280],[6265,197]]},
      sewers:{steps:[[4442,421,133,'grate']],trace:[[4452,421],[4541,355],[4700,245]]},
      ramparts:{steps:[[6320,408,154,'timber'],[6896,200,154,'timber']],trace:[[6380,408],[6554,330],[6786,265],[6950,200]]},
      ossuary:{steps:[[6538,406,138],[6542,251,143]],trace:[[6601,406],[6798,332],[6610,251]]},
      tower:{steps:[[4529,421,113,'grate'],[4750,294,111,'grate']],trace:[[4583,421],[4719,350],[4802,294],[4930,235]]}
    }[room.theme];
    // Leave a full standing space on both sides, clear of the parapet and lamp.
    if(room.theme==='ramparts')room.secrets[0][0]=3156;
    if(room.theme==='tower')room.secrets[0][0]=3118;
    room.sideway=route.trace;
    room.plats.push(...route.steps);
    room.secrets[1][1]=route.trace[route.trace.length-1][1];
    return {wick:q.blocks[q.blocks.length-1][2],watch:q.blocks.find(a=>a[0]<=195&&a[0]+a[1]>195)[2],ledge:q.boards.find(a=>a[0]>=650)[1],deck:q.bridge};
  }

  function layOpenRoad(room){
    const layout=roadPlans[room.theme],shift=x=>roadX(room,x);
    room.compactExit=room.exit;room.compactChecks=room.checks.slice();
    for(const key of ['plats','terrain','ens','steps','trenches','slopes','broken','movers','springs','climbs','crumbles','acid','spikes','secrets','bands']){
      for(const row of room[key]||[])row[0]=shift(row[0]);
    }
    for(const gap of room.gaps){gap[0]=shift(gap[0]);gap[1]=shift(gap[1]);}
    for(const trap of room.traps)for(const key of ['x','x0','x1'])if(trap[key]!=null)trap[key]=shift(trap[key]);
    for(const obj of [room.wayfarer,room.lore,...room.wicks])obj.x=shift(obj.x);
    for(const key of ['w','exit','mapStand','npc'])if(room[key]!=null)room[key]=shift(room[key]);
    if(room.dark)room.dark=room.dark.map(shift);
    room.caches=room.caches.map(shift);
    if(room.shortcut)for(const key of ['open','dest','door'])room.shortcut[key]=shift(room.shortcut[key]);

    const [first,second]=[layout.cuts[0],layout.cuts[1]+layout.lengths[0]];
    const gateX=first+Math.round(layout.lengths[0]*.55);
    room.roadGate={x:gateX,name:layout.gate};
    room.plats.push([gateX-300,428,118,layout.deck],[gateX-176,370,114,layout.deck],[gateX-55,310,130,layout.deck]);
    layRafters(room,gateX,layout.deck);
    room.ens.push([first+235,FLOOR,layout.foes[0]],[gateX-180,FLOOR,'crawler'],
      [gateX+210,FLOOR,layout.foes[1]],[first+layout.lengths[0]-105,FLOOR,'guard']);
    room.caches.push(gateX+85);

    // The bridge light and rest point share the top of the local landform.
    const stair=second+Math.round(layout.lengths[1]*.25),lampX=stair+528;
    const crossing=shapeCrossing(room,stair);
    room.roadLamp={x:lampX,y:crossing.wick,mechanism:true};
    room.wicks.push(room.roadLamp);room.wicks.sort((a,b)=>a.x-b.x);
    room.checks=room.wicks.filter(w=>!w.door).map(w=>w.x);
    room.roadBridge={x:stair+812,w:265,deck:crossing.deck,wickIndex:room.wicks.indexOf(room.roadLamp)};
    room.gaps.push([room.roadBridge.x,room.roadBridge.x+room.roadBridge.w]);room.gaps.sort((a,b)=>a[0]-b[0]);
    room.ens.push([second+205,FLOOR,layout.foes[2]],[stair+195,crossing.watch,'crawler'],
      [stair+718,crossing.ledge,'guard'],[second+layout.lengths[1]-140,FLOOR,layout.foes[3]]);
    const hazardX=second+325;
    const hazards={
      tspike:{k:'tspike',x:hazardX,n:3,per:3.1,ph:0},
      spout:{k:'spout',x:hazardX,per:3.4,h:150,ph:.2},
      wind:{k:'wind',x0:hazardX,x1:hazardX+260,dir:-1,per:6,ph:.25},
      jet:{k:'jet',x:hazardX,y:FLOOR-24,dir:1,len:120,per:3.2,ph:0},
      piston:{k:'piston',x:hazardX,w:70,per:3.6,ph:.2}
    };
    room.traps.push(hazards[layout.hazard]);
    room.caches.push(room.roadBridge.x+room.roadBridge.w+55);
    const [stepX,stepWidth,stepY]=room.terrain[0],shelfX=stepX+stepWidth-10,shelfY=stepY-54;
    room.plats.push([shelfX-53,shelfY,110,layout.deck]);
    const plan=room.chestPlan;
    // Keep the saved slot of the old final chest when adding a winch to a two-chest room.
    room.chests=[
      {kind:'relay',slot:0,x:shelfX,y:shelfY,upgrade:plan.relay},
      {kind:'winch',slot:plan.bridgeSlot===2?1:2,x:gateX-113,y:370,upgrade:'blade'},
      {kind:'bridge',slot:plan.bridgeSlot,x:lampX+80,y:room.roadLamp.y,upgrade:plan.bridge}
    ];
  }
  for(const room of mainLevels){
    room.wayfarer=WAYFARERS[room.theme];
    room.wicks=room.checks.map((x,i)=>({x,y:FLOOR,oldIndex:i,...lampLevels[room.theme][i]}));
    room.wicks.push({x:room.exit,y:FLOOR,door:true,oldIndex:room.checks.length,sentry:room.theme==='tower'?'guard':null});
    layOpenRoad(room);
    if(room.shortcut)room.shortcut.wicks=room.wicks.filter(w=>w.x<=room.shortcut.dest).length;
  }
  let currentLevel=0;
  for(const room of STAGES){
    if(mainLevels.includes(room)){currentLevel++;room.n='第'+'一二三四五'[currentLevel-1]+'关';}
    room.levelNo=currentLevel;
  }

  // 第一关从安全步道出发；后续关卡在入口先展示这层的新机关。
  const routePace={
    prison:{oldExit:6000,trapPeriod:1.25,brief:'入门 · 在矮台练跳跃，向守卫试第一击'},
    sewers:{oldExit:6380,trapPeriod:1.16,brief:'起步 · 看准喷口间歇，借浮台过水'},
    ramparts:{oldExit:6590,trapPeriod:1.08,brief:'进阶 · 顶风躲箭，越过会塌的城垛'},
    ossuary:{oldExit:6290,trapPeriod:1,brief:'深入 · 沿灯穿过暗室，留心骨巫的灵枪'},
    tower:{oldExit:6360,trapPeriod:.94,brief:'终关 · 找准落锤节拍，穿过摆刃'}
  };
  {const S=th=>STAGES.find(s=>s.theme===th&&!s.arena&&!s.rest);
    const room=(th,trap,hint)=>{const s=S(th);if(!s)return;s.traps=(s.traps||[]).filter(t=>!t.teach);s.traps.unshift(Object.assign({teach:1},trap));s.lesson={door:400,hint:hint};};
    const prison=S('prison');
    prison.lesson={practiceX:964,hint:'木桥下的练习地刺会先发亮，再弹起。你可以从桥上走过去。'};
    prison.traps.unshift({k:'tspike',x:964,n:3,per:3,ph:0,teach:1,harmless:true});
    room('sewers',{k:'spout',x:268,per:2.6,ph:0,h:150},'这间屋子只有喷口。先冒泡变色，再喷出来。看完一轮，石门打开。');
    room('ramparts',{k:'ballista',x:280,y:210,dir:1,per:2.8,ph:.15},'这间屋子只有弩炮。它朝东射。站在左边看它拉满、射出。石门随后打开。');
    room('ossuary',{k:'jet',x:250,y:FLOOR-24,dir:1,len:90,per:2.6,ph:0},'这间屋子只有喷火骷髅。眼里先聚紫火，再吐火舌。看完一轮，石门打开。');
    room('tower',{k:'piston',x:236,w:64,per:2.8,ph:0},'这间屋子只有落锤。它先在顶上发抖，再砸下来。看完一轮，石门打开。');
  }
  // ---- 教程：焚炉底层。石碑上画着按键（跟着设置里的改键变），走近时下方也会说明 ----
  THEMES.furnace={sky:[[0,'#0d0705'],[.5,'#1d0f09'],[.8,'#2a150b'],[1,'#120905']],farKind:'tunnel',far:'#1f120b',win:'255,150,70',mist:'50,22,10',mid:'arches',arch:'#22140d',shaft:['255,170,100','255,130,60'],banner:['#5b2a1c','#6b4a2f'],
    wall:['#2a1d17','#30211a','#261a14','#140d09'],stone:['#43322a','#3d2d25','#4a382e','#1f150f'],floor:['#3a2a22','#33251e','#3f2f26','#1a110c'],top:['#8a6a4a','#4d3a2a'],ledge:['#a07a54','#5a4232'],pil:'#3a2a20',moss:['#5a3a1c','#6a4a24'],fog:'230,140,80',light:'#ff9a4a',
    props:['torch','torch','crack','door','pipe'],floorProps:['stone','stone','bone','skull','pot'],fore:['chain','chain'],lantern:true};
