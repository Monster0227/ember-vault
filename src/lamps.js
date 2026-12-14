  const patrolHP=56;
  let ward=null;
  const wickArt={
    prison:['#ed7947','#ffd488'],sewers:['#37ad9d','#bcffbf'],ramparts:['#f28355','#ffe3a0'],
    ossuary:['#ac78eb','#f3d3ff'],tower:['#5daedd','#d0f5ff']
  };
  const wickReachY=wick=>wick.y<FLOOR?26:48;
  function followEmber(dt,snap=false){
    const cx=p.x+p.w/2,cy=p.y+5,side=p.face||1;
    const targetX=cx-side*(19+Math.min(5,Math.abs(p.vx)*.018));
    const targetY=cy-8+(p.roll>0?14:0);
    const blend=snap?1:1-Math.exp(-dt*24);
    run.guideX=clamp((run.guideX??targetX)+(targetX-(run.guideX??targetX))*blend,cx-35,cx+35);
    run.guideY=clamp((run.guideY??targetY)+(targetY-(run.guideY??targetY))*blend,cy-23,cy+18);
  }
  function wardCycle(e,phase,duration){
    e.phaseName=phase;e.age=0;e.span=duration;e.fromX=e.x;e.fromY=e.y;
  }
  function raiseWard(wick){
    const scout=wick.sentry==='scout',side=wick.door?-1:1;
    const from=clamp(wick.x+side*116,18,L.exit-32);
    const e=enemy(from,wick.y-(scout?60:0),'guard');
    Object.assign(e,{ward:true,wick,slot:0,scout,hp:run.wardParty[0],max:patrolHP,side:-side,trainingPace:1});
    wardCycle(e,'approach',.85);
    enemies.push(e);ward=e;
    say(scout?'守灯哨举起了火盏 · 留意弹道':'铜甲守灯卫 · 避开冲锋后反击',2.2);
  }
  function moveWard(e,dt){
    const w=e.wick,cx=p.x+p.w/2;
    if(Math.abs(cx-w.x)>430)return;
    e.age+=dt;
    const k=clamp(e.age/e.span,0,1),ease=k*k*(3-2*k);
    if(e.phaseName==='approach'||e.phaseName==='circle'){
      const offset=e.phaseName==='approach'?(e.scout?42:-18):e.side*(w.door?56:70);
      const tx=clamp(w.x+offset-e.w/2,16,L.exit-42);
      e.x=e.fromX+(tx-e.fromX)*ease;
      const arc=e.scout?24:34;
      e.y=e.fromY+(w.y-e.h-8-e.fromY)*ease-Math.sin(k*Math.PI)*arc;
      e.face=cx>e.x+e.w/2?1:-1;
      if(k===1){wardCycle(e,'aim',.83);e.aimX=clamp(cx-e.w/2,w.x-90,Math.min(w.x+90,L.exit-42));e.aimY=p.y+p.h/2;}
    }else if(e.phaseName==='aim'){
      e.y=e.fromY-Math.sin(k*Math.PI)*3;
      if(k===1){
        if(e.scout){
          const x=e.x+e.w/2,y=e.y+e.h/2,dx=e.aimX+e.w/2-x,dy=e.aimY-y,len=Math.hypot(dx,dy)||1;
          emit_shots('wisp',x,y,dx/len*200,dy/len*200,0,1.3,12,0,0,0,false,wickArt[L.theme][1],0);
          wardCycle(e,'open',2.5);
        }else wardCycle(e,'strike',.34);
      }
    }else if(e.phaseName==='strike'){
      e.x=e.fromX+(e.aimX-e.fromX)*ease;e.y=e.fromY+Math.sin(k*Math.PI)*6;
      if(!e.struck&&Math.abs(cx-e.x-e.w/2)<24&&Math.abs(p.y+p.h/2-e.y-e.h/2)<34){
        e.struck=true;if(!dodging()&&p.dash<=0&&p.domeT<=0)hurt(12,e.x,false,'被守灯卫冲锋击中');
      }
      if(k===1){wardCycle(e,'open',2.5);e.struck=false;}
    }else if(k===1){e.side=-e.side;wardCycle(e,'circle',1.85);}
    e.floor=e.y+e.h;
  }
  function hitWard(e,dmg,dir,heavy,hx,hy,ang,kind){
    if(e.dead)return;
    const open=e.phaseName==='open',glanced=kind==='hood';
    const multiplier=open ? 2 : (glanced ? .23 : 1);
    const damage=Math.max(1,Math.round(dmg*multiplier));
    const dealt=Math.min(e.hp,damage);e.hpBeforeHit=e.hp;e.hp-=dealt;run.wardParty[e.slot]=e.hp;e.flash=.13;
    e.hoodFlash=glanced;
    const color=glanced?'#c6d8dd':open?wickArt[L.theme][1]:'#e6ded4';
    burst(hx,hy,color,open?12:5);
    e.hitT=.2;e.hitDir=dir;
    if(kind!=='pulse'){
      contactMark(e,hx,hy,ang,glanced?'arrow':kind,heavy,open);
      hitstop=Math.max(hitstop,(open||heavy?2:1)/60);impactSound(heavy||open);
    }
    if(settings.nums)pop(e.x+e.w/2,e.y-23,(glanced?'擦甲 ':open?'破绽 ':'')+'−'+dealt,color,open);
    if(e.hp===0){killEnemy(e);ward=enemies.find(other=>other.ward&&!other.dead)||null;}
    else if(open){e.side=-e.side;wardCycle(e,'circle',1.85);}
    saveRun();
  }
  const bridgeScenes={
    prison:['灯芯一亮，木桥落稳。靠你这头的新板上，还印着石匠半个灰手印。','你踩了踩新板。脚下结结实实，管道里又传来两声轻响。'],
    sewers:['铁栅从水里升起来，夹在格子间的小鱼扑腾了两下。','你蹲下来，把它拨回渠里。水下亮了一道银线，转眼游到桥那头。'],
    ramparts:['吊索绷紧，桥板贴住垛口。风把一张信纸吹进两块木板之间。','你俯身把纸角掖进桥边的绳圈。跑信的人回来，一眼就能看见。'],
    ossuary:['木桥合拢时，搁在桥头的小碗歪了一下。你伸手接住，上面还扣着一只小碗。','你把两只碗叠好，往石壁里挪了挪。后面的人可以放心过了。'],
    tower:['大轮转了半圈，铁桥滑进对岸的齿槽。最后一齿格外响，梁上的灰落了你一肩。','你把耳朵贴上栏杆。轮轴的余震沿着铁梁一直传到楼上，那口钟还在等。']
  };
  function extendRoadBridge(animate){
    const bridge=L.roadBridge;
    if(!bridge||flags.roadBridge||run.litWicks<=bridge.wickIndex)return;
    platforms.push({x:bridge.x-8,y:FLOOR,w:bridge.w+16,h:18,deck:bridge.deck,opened:animate?time:null});
    flags.roadBridge=true;
  }
  function guideTick(dt){
    followEmber(dt);
    if(!L.wicks)return;
    extendRoadBridge(false);
    const wick=L.wicks[run.litWicks];
    if(!wick){run.doorLift=Math.min(1,run.doorLift+dt*2.4);return;}
    if(L.lesson.door&&!run['les'+stage])return;
    const dx=Math.abs(p.x+p.w/2-wick.x);
    if(wick.sentry){
      if(!run.wardParty)run.wardParty=[patrolHP];
      if(run.wardParty[0]>0){
        if(!ward&&dx<205)raiseWard(wick);
        return;
      }
    }
    if(dx>68||Math.abs(p.y+p.h-wick.y)>wickReachY(wick))return;
    lightWick(wick);
  }
  function lightWick(wick,relay){
    run.litWicks++;run.wardParty=null;
    if(!wick.door){
      p.checkX=wick.x;L.checkpoint=wick.x;checkpoint=true;
      p.hp=p.max;p.potions=Math.max(p.potions,1);p.soul=3;
    }
    const colors=wickArt[L.theme];
    fx.push({k:'kindle',x:relay?relay.x:run.guideX,y:relay?relay.y-24:run.guideY,toX:wick.x-(wick.door?36:0),toY:wick.y-38,c:colors[1],life:.36,max:.36});
    burst(wick.x,wick.y-44,colors[1],20);beep(wick.door?880:560+45*run.litWicks,.22);
    if(wick.mechanism){
      extendRoadBridge(true);
      if(!run.found?.['bridge'+stage]){
        rememberDiscovery('bridge'+stage,true);
        startTalk(bridgeScenes[L.theme].map(line=>['',line]),null,false,{auto:true});
      }
    }
    say(relay?'引火匣把火送到了第一盏灯 · 钟火已记录':wick.mechanism?'桥灯已亮 · 栈桥落下':wick.door?'门灯已续 · 机关启动':'续火 '+run.litWicks+' / '+L.wicks.length+' · 已记录钟火',2.6);saveRun();
  }
  function guideGoal(){
    const wick=L.wicks[run.litWicks];
    if(!wick)return run.doorLift<1?openingDoorText():'东门已开 · 向右通过 →';
    const dx=wick.x-p.x-p.w/2,count=run.litWicks+'/'+L.wicks.length+' · ';
    if(dx< -185)return count+'← '+currentBand(wick.x)[1]+' · 第'+(run.litWicks+1)+'盏';
    if(dx>185)return count+(wick.mechanism?'前往石阶上的桥灯 →':wick.door?'前往东门续火 →':'带火种前往灯台 →');
    if(ward)return count+(ward.scout?'守灯哨 ':'守灯卫 ')+ward.hp+'/'+ward.max+(ward.phaseName==='open'?' · 亮芯双倍伤害':ward.phaseName==='aim'?(ward.scout?' · 避开灵火':' · 避开冲锋'):' · 攻击削甲');
    if(Math.abs(dx)>68)return count+(dx<0?'← 靠近灯盏':'靠近灯盏 →');
    const height=p.y+p.h-wick.y,reach=wickReachY(wick);
    if(height>reach)return count+'跳上灯台续火 ↑';
    if(height< -reach)return count+'回到下方灯台续火 ↓';
    return count+'靠近灯芯续火';
  }
  function openingDoorText(){
    return L.theme==='ramparts'||L.theme==='ossuary'?'门扇开启中':'闸门升起中';
  }
  function exitDoorLabel(){
    const wick=L.wicks[run.litWicks];
    if(!wick)return run.doorLift<1?openingDoorText():'通往 '+STAGES[stage+1].name+' →';
    if(wick.door)return wick.sentry&&(run.wardParty?.[0]??1)>0?'门灯 · 击退守卫':'门灯 · 靠近续火';
    return '← '+currentBand(wick.x)[1]+' · 第'+(run.litWicks+1)+'盏待续';
  }
  // Draw the moving seed and the stationary wicks with the same wind-bent flame.
  function livingFlame(x,y,size,palette,phase){
    const t=time*4+phase,lean=Math.sin(t)*2.7;
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);
    bloom(0,-8,24,palette[0],.36);
    shape(()=>{ctx.moveTo(0,2);ctx.bezierCurveTo(-11,0,-9,-9,-5,-17);ctx.quadraticCurveTo(-5,-9,-2,-11);
      ctx.quadraticCurveTo(lean+4,-19,lean-1,-27);ctx.bezierCurveTo(12,-20,12,-5,4,0);ctx.closePath();},lg(0,-26,0,2,palette[1],palette[0],palette[0]));
    shape(()=>{ctx.moveTo(0,0);ctx.bezierCurveTo(-5,-2,-4,-9,lean+1,-16);ctx.quadraticCurveTo(9,-4,1,0);ctx.closePath();},palette[1]);
    circle(1,-3,2.6,'#fff6d6');
    for(let i=0;i<3;i++){const k=(time*.62+i/3+phase)%1;circle(lean+Math.sin(k*5+i)*5,-14-k*20,1.4-k,palette[1]);}
    ctx.restore();
  }
  function drawWick(wick,index){
    const x=wick.x+(wick.door?-36:0),y=wick.y;
    if(x<cam-70||x>cam+W+70)return;
    const lit=index<run.litWicks,ready=index===run.litWicks,colors=wickArt[L.theme];
    ctx.save();ctx.translate(x,y);
    poly([-18,0,-14,-6,-6,-8,-4,-27,4,-27,6,-8,14,-6,18,0],'#303c43','#1a242d',2);
    poly([-17,-1,-12,-6,12,-6,17,-1],lg(-17,0,17,0,'#6e594d','#d1a771','#72563a'));
    poly([-3,-8,-2,-25,2,-25,3,-8],lg(-3,0,3,0,'#4d3d32','#c3ab7d','#69513b'));
    poly([0,-15,2.5,-12,0,-9,-2.5,-12],lit?colors[1]:'#787884');
    poly([-13,-31,-10,-38,10,-38,13,-31,7,-25,-7,-25],lg(-13,0,13,0,'#74503b','#c49b65','#604e46'),'#211f21',2);
    for(const side of [-1,1]){
      const d=side;line([d*6,-25,d*14,-34,d*16,-50,d*11,-57],2.5,lit?'#e8c082':'#998269');
      poly([d*13,-41,d*21,-47,d*17,-39,d*12,-35],lit?'#d19a58':'#746958');
    }
    poly([-12,-33,0,-29,12,-33,0,-36],lit?'#ffdf9a':'#b19873');
    if(L.theme==='ossuary'){circle(0,-19,5.5,'#d9cbb9');circle(-2,-20,1.3,'#3c3041');circle(2,-20,1.3,'#3c3041');}
    if(lit){livingFlame(0,-34,.83,colors,index);addLight(x-cam,y-43,87,colors[0],.53);}
    else{
      line([-2,-34,0,-40,2,-37],2,'#333238');
      if(ready){const pulse=.5+.5*Math.sin(time*3);ctx.globalAlpha=.4+.4*pulse;
        ctx.beginPath();ctx.ellipse(0,-44,20+pulse*2,6,0,0,TAU);ctx.strokeStyle=colors[1];ctx.lineWidth=1.5;ctx.stroke();ctx.globalAlpha=1;
        poly([0,-63,3,-60,0,-56,-3,-60],colors[1]);}
    }
    ctx.restore();
  }
  function drawGuide(){
    const colors=wickArt[L.theme]||wickArt.prison;
    const x=run.guideX,y=run.guideY+Math.sin(time*3.3)*3;
    if(!Number.isFinite(y)||x<cam-50||x>cam+W+50)return;
    addLight(x-cam,y-6,92,colors[0],.59);
    ctx.save();ctx.translate(x,y);
    for(let i=3;i>=1;i--){ctx.globalAlpha=(4-i)*.16;circle(-p.face*i*7,Math.sin(time*3-i*.6)*3-4,3-i*.45,colors[1]);}
    ctx.globalAlpha=1;livingFlame(0,0,.82,colors,0);
    line([-13,-9,-9,0,0,5,9,0,14,-12],1.7,'#d2b786');
    for(const side of [-1,1])poly([side*9,-1,side*16,-5,side*17,-13,side*13,-9],colors[1],'#8c6946',.8);
    poly([0,2,3,5,0,9,-3,5],colors[1],'#977246',.8);ctx.restore();
  }
  function startTip(){return coarse()?'向右推摇杆，带上身边的火种，续亮每一盏灯，东门就会打开。':'按 '+K('right')+' 向东走，带火种续亮每一盏灯，东门就会打开。';}
  // 进入第 n 段（地图或驿站）：带着现在的属性进门，进门时的属性记下来，倒下后可以从这一层重来
  // n = -1 是教程（焚炉底层）。地图里还有：会动的平台（movers）、会塌的平台（crumbles）、各区域的机关（traps）
  function layGround(){
    for(const t of L.trenches||[]){
      for(let i=platforms.length-1;i>=0;i--){
        const a=platforms[i];if(a.solid||a.mv||a.cr||a.h<100)continue;
        const x0=Math.max(a.x,t[0]),x1=Math.min(a.x+a.w,t[0]+t[1]);if(x1-x0<4)continue;
        const left=x0-a.x,right=a.x+a.w-x1,y=a.y,h=a.h;platforms.splice(i,1);
        if(left>2)platforms.push({x:a.x,y:y,w:left,h:h,groundBlock:true});
        platforms.push({x:x0,y:y+t[2],w:x1-x0,h:h,trench:true,groundBlock:true});
        // Small solid lips let single-jump bearers climb out instead of slipping beneath the one-way ground.
        const lip=Math.min(20,(x1-x0)/3),rise=t[2]/2;
        platforms.push({x:x0,y:y+rise,w:lip,h:rise,solid:true},{x:x1-lip,y:y+rise,w:lip,h:rise,solid:true});
        if(right>2)platforms.push({x:x1,y:y,w:right,h:h,groundBlock:true});
      }
    }
    for(const s of L.steps||[])platforms.push({x:s[0],y:s[1],w:s[2],h:Math.max(8,FLOOR-s[1]),solid:true,step:true});
  }
