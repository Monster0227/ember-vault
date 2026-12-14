  function oilTongue(x,y,height,phase){
    const wave=Math.sin(phase)*.21,tip=height*wave;
    const w=Math.min(12,height*.36);
    ctx.save();ctx.translate(x,y);
    shape(()=>{
      ctx.moveTo(-w,0);ctx.bezierCurveTo(-w*1.3,-height*.45,w*.35,-height*.52,tip,-height);
      ctx.quadraticCurveTo(w*.95,-height*.63,w*.44,-height*.35);
      ctx.quadraticCurveTo(w*1.1,-height*.55,w*.88,-height*.72);
      ctx.quadraticCurveTo(w*1.65,-height*.3,w*.68,0);ctx.closePath();
    },lowFx?'#f46e25':lg(0,-height,0,1,'#dc4024','#ff7a20','#ffd45f'));
    shape(()=>{
      ctx.moveTo(-w*.62,0);ctx.quadraticCurveTo(-w*.8,-height*.22,tip*.57,-height*.63);
      ctx.quadraticCurveTo(w*.09,-height*.34,w*.43,-height*.24);
      ctx.quadraticCurveTo(w*.91,-height*.12,w*.44,0);ctx.closePath();
    },'#ffe98e');
    if(!lowFx)oval(-w*.13,-2,w*.40,2.1,'#fff3bc');
    ctx.restore();
  }
  function drawOilPools(){
    if(state==='menu')return;
    for(const oil of oilPools){
      const a=oil.deck,cx=a.x+(oil.from+oil.to)/2,cy=a.y;
      if(a.off||cx<cam-100||cx>cam+W+100)continue;
      const ramp=clamp(oil.life*2.3,0,1)*(cine?.k==='boss'?clamp(1-cine.t*2,0,1):1),size=(oil.to-oil.from)*.5;
      const width=size*(.34+.66*Math.min(1,oil.t*5))*(.68+.32*ramp);
      ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=ramp;
      oval(0,-1,width,5.5,'#682721');oval(0,-2,width*.96,3.6,'#e95b22');oval(0,-3,width*.88,2,'#ffc958');
      const count=clamp(Math.ceil(width/(lowFx?16:8)),2,11);
      for(let i=0;i<count;i++){
        const u=(i+.5)/count*2-1,phase=oil.t*11+i*2.77;
        const height=(31-11*Math.abs(u))*(1+.23*Math.sin(phase*1.36)+.19*Math.sin(phase*.59))*ramp;
        oilTongue(u*width,-2,height,phase);
      }
      if(!lowFx){
        ctx.globalCompositeOperation='lighter';
        for(let i=0;i<15;i++){
          const t=(oil.t*1.1+i*.313)%1,x=width*.91*Math.sin(i*7.49)+t*9;
          ctx.globalAlpha=(1-t)*ramp;
          line([x,-6-t*46,x-1,-3-t*46],1.3,i%2?'#ffce6e':'#ff8240');
        }
      }
      ctx.restore();addLight(cx-cam,cy-12,width+31,'#ff8934',.78*ramp);
    }
  }
  function drawBurning(e){
    const width=e.w*.33,feet=e.y+e.h,cx=e.x+e.w*.5;
    const t=e.oilT,fade=clamp(t*3.5,0,1),height=Math.min(43,e.h*.45),phase=t*14+(e.seed||0);
    ctx.save();ctx.globalAlpha=fade;
    for(const i of [-1,1]){
      const x=cx+i*width,y=feet-e.h*(i<0?.13:.23);
      oilTongue(x,y,Math.max(1,height*(.9+.3*Math.cos(phase+i))*fade),phase+i*3);
      if(!lowFx)for(let k=0;k<3;k++){
        const u=(t*.82+.3*k+1)%1;
        circle(x+i*(1-u)*9,y-height*(1.7-u),.75+u,'#ffd375');
      }
    }
    ctx.restore();addLight(cx-cam,feet-16,width+24,'#ff8234',.55*fade);
  }
  function drawItemMark(e,oil,alpha){
    if(!e||e.dead||bossShielded(e)||!onScreen(e))return;
    const x=e.x+e.w/2,y=e.y+e.h*.47,dy=2*Math.sin(time*10),c=oil?'#ffc568':'#b9ecff';
    ctx.save();ctx.translate(x,y);ctx.globalAlpha=alpha;
    for(const i of [-1,1]){
      const r=i*(e.w*.54+8+dy);
      line([r-i*6,-10,r,-10,r,10,r-i*6,10],2.3,c,'#392d32');
      poly([r+i*3,0,r+i*9,-4,r+i*9,4],c,'#392d32',1);
    }
    ctx.restore();
  }
  function drawItemTargets(){
    if(!p||state!=='play'||talk||paused||passage||secretRoom)return;
    let visible=false;
    for(const o of thrown)if((o.k==='knife'||o.k==='bomb')&&o.target){
      drawItemMark(o.target,o.k==='bomb',1);visible=true;
    }
    if(!visible&&beltTime>0&&sel!=='frost'&&bag[sel]){
      const lock=itemLock(sel,p.x+p.w*.5,p.y+(sel==='bomb'?18:22));
      if(lock)drawItemMark(lock.e,sel==='bomb',Math.min(.9,beltTime*2));
    }
  }
  function drawItemFx(f,u){
    const k=1-u;
    if(f.k==='itemCast'){
      ctx.scale(f.dir,1);ctx.globalAlpha=k*.74;
      shape(()=>ctx.arc(6,0,8+u*21,-1.3,.65),null,f.oil?'#ffbe69':'#ace7ff',2.3*k+.5);
    }else if(f.k==='oilBurst'){
      const r=f.r*(.1+.95*(1-k*k));ctx.globalAlpha=.75*k;
      circle(0,0,r,null,'#ffa74f',k*4+1);
      if(!lowFx)for(let i=0;i<10;i++){
        const theta=i*TAU/10+u*.09;
        ctx.rotate(theta);
        poly([r*.35,0,r*.76,-k*4,r*(.9+.14*Math.sin(i*3)),0,r*.7,k*3],'#fe8942');
        ctx.rotate(-theta);
      }
      addLight(f.x-cam,f.y,135,'#ff954b',k*.88);
    }else if(f.k==='knifeHit'){
      ctx.rotate(f.a);ctx.globalAlpha=k*.86;
      for(const d of [-1,1])poly([-14,u*d*5,2,-d*4,20+u*16,d*(5+u*13),7,d*3],'#adefff');
      line([-22,0,26+u*17,0],2*k+.8,'#e1f5ff');
      addLight(f.x-cam,f.y,42,'#bceaff',.54*k);
    }else if(f.k==='mend'){
      ctx.globalCompositeOperation='source-over';ctx.translate(p.x+p.w*.5-f.x,p.y+p.h-f.y);
      ctx.globalAlpha=Math.sin(Math.PI*u)*.85;
      for(let i=0;i<5;i++){
        const x=24*Math.sin(5*i+1+u*2),y=-6-u*46-(i%3)*9;
        line([x-3,y,x+3,y],1.7,'#a5ffd6');line([x,y-3,x,y+3],1.7,'#a5ffd6');
      }
      oval(0,-4-u*23,20+9*u,4+u*2,'rgba(72,226,173,.18)');
      addLight(p.x+13-cam,p.y+28,57,'#70f6c1',.29*k);
    }else if(f.k==='frost'){
      const r=f.r*(.06+.94*(1-k*k));
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=k*.12;circle(0,0,r,'#9ad8ff');
      ctx.globalAlpha=k*.8;circle(0,0,r,null,'#d8f2ff',3*k+1);
      circle(0,0,r*.76,null,'#7dcaff',2*k+.7);
      for(let i=0;i<12;i++){
        ctx.rotate(TAU/12);
        const h=i%2?10:19;
        poly([r-h,0,r-3,-3*k,r+h*.68,0,r-3,3*k],'#c7f3ff');
        if(!lowFx&&i%2===0){
          line([r*.48,0,r*.86,0],1.3,'#9dccff');
          line([r*.61,-6,r*.68,0,r*.61,6],1.6,'#daf6ff');
        }
      }
      addLight(f.x-cam,f.y,r,'#8cceff',.18*k);
    }
  }
  function drawOilFlight(o){
    const angle=Math.atan2(o.vy,o.vx),length=clamp(o.t*440,1,41);
    ctx.save();ctx.rotate(angle);
    shape(()=>{ctx.moveTo(0,-4);ctx.quadraticCurveTo(-length*.63,-2,-length,4);
      ctx.quadraticCurveTo(-length*.38,2,0,6);ctx.closePath();},'rgba(255,122,39,.74)');
    if(!lowFx)for(let i=0;i<6;i++){
      const age=(o.t*3+i/6)%1;
      circle(-length*age,2+Math.sin(i+o.t*20)*age*8,1.9-1.4*age,'#ffd385');
    }
    ctx.restore();
    ctx.save();ctx.rotate(o.r);drawArt('bomb',0,0,28);ctx.restore();
    oilTongue(-Math.sin(-o.r)*6,-8,10+Math.sin(o.t*27)*3,o.t*20);
    addLight(o.x-cam,o.y-8,41,'#ffb347',.53);
  }
  function drawThrown(){for(const o of thrown){ctx.save();ctx.translate(o.x,o.y);
      if(o.k==='bomb'){drawOilFlight(o);ctx.restore();}
      else if(o.k==='soul'){ctx.scale(o.vx>0?1:-1,1);ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.4;shape(()=>{ctx.moveTo(6,0);ctx.quadraticCurveTo(-12,-11,-44,0);ctx.quadraticCurveTo(-12,11,6,0);},'#62e9d2');ctx.restore();ctx.rotate(-Math.PI/2);fl(0,10,.8+.08*Math.sin(time*30),['#2fa39b','#7fe6d4','#effff9']);ctx.restore();addLight(o.x-cam,o.y,72,'#76f1d1',.6);}
      // 弓手的箭（第三支重箭带青光）、穿云箭、钟锤的地波、萤爆箭
      else if(o.k==='arrow'){
        ctx.rotate(Math.atan2(o.vy,o.vx));
        if(o.fan){
          const length=Math.min(46,o.t*390);
          poly([-12-length,0,-13,-1.9,2,0,-13,1.9],'rgba(142,223,201,.44)');
        }else{ctx.globalAlpha=.3;box(-34,-.6,22,1.2,o.heavy?'#9ff3e0':'#ffe6b0');ctx.globalAlpha=1;}
        line([-12,0,9,0],1.6,'#c9b48a',OL);poly([9,-2.8,15,0,9,2.8],'#e8eef0',OL,1);
        poly([-12,0,-17,-3.4,-14,0,-17,3.4],o.fan?'#9de5d6':'#e8e0cc');ctx.restore();
        if(o.heavy)addLight(o.x-cam,o.y,30,'#9ff3e0',.3);
      }
      else if(o.k==='bigarrow'){
        ctx.rotate(o.r);
        const tail=Math.min(104,16+o.t*620);
        poly([-tail,0,-19,-6,14,0,-19,6],'rgba(236,190,98,.36)');
        line([-tail+8,0,6,0],1.5,'#f8d991');
        if(!lowFx){
          const curl=(o.t*4)%1;
          ctx.beginPath();ctx.ellipse(-16-curl*46,0,3+curl*2,8+curl*4,0,Math.PI*.55,Math.PI*1.45);
          ctx.strokeStyle='rgba(255,230,172,'+(.75*(1-curl))+')';ctx.lineWidth=1.3;ctx.stroke();
        }
        line([-27,0,6,0],3,'#d8aa66',OL);poly([4,-6,20,0,4,6,8,0],'#ffe5a2',OL,1.2);
        poly([7,-4,20,0,9,0],'#fff8d4');poly([-20,0,-32,-6,-27,0,-32,6],'#f5cc83',OL,1);
        ctx.restore();addLight(o.x-cam,o.y,78,'#ffd27a',.48);
      }
      else if(o.k==='pwave'){ctx.scale(o.dir,1);const a=clamp(o.life/.3,0,1);ctx.globalAlpha=a;ctx.globalCompositeOperation='lighter';ctx.strokeStyle='#ffe2a8';for(let i=0;i<3;i++){ctx.lineWidth=4-i;ctx.beginPath();ctx.moveTo(-26-i*8,0);ctx.quadraticCurveTo(-4-i*8,-34+i*8,8-i*8,0);ctx.stroke();}ctx.restore();addLight(o.x-cam,o.y-14,50,'#ffd27a',.3*a);}
      else if(o.k==='flareArrow'){drawFlareFlight(o);ctx.restore();}
      else{ctx.rotate(Math.atan2(o.vy,o.vx));ctx.globalAlpha=.65;poly([-49,0,-8,-2.2,4,0,-8,2.2],'#90d7fc');ctx.globalAlpha=.35;box(-32,-.7,25,1.4,'#dfeaff');ctx.globalAlpha=1;shape(()=>{ctx.moveTo(-6,-2.2);ctx.lineTo(8,-1.2);ctx.lineTo(13,0);ctx.lineTo(8,1.2);ctx.lineTo(-6,2.2);ctx.closePath();},lg(0,-2,0,2,'#ffffff','#b8c8d0','#7f929c'),OL,1);box(-8,-3,2.4,6,'#8a96a0');box(-14,-1.6,6,3.2,'#5a3d27');circle(-16,0,2,null,'#9aa8b0',1.2);ctx.restore();}}}
  // 被冻住的敌人：整套配色混进冰蓝色
  const ICE=new Map();
  function mix(a,b,t){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);let s='#';[16,8,0].forEach(k=>{const c=Math.round((x>>k&255)*(1-t)+(y>>k&255)*t);s+=(c<16?'0':'')+c.toString(16);});return s;}
  function iceOf(P){let q=ICE.get(P);if(!q){q={};Object.keys(P).forEach(k=>{q[k]=mix(P[k],'#a8dcff',.55);});ICE.set(P,q);}return q;}
  function drawChunks(){for(const c of chunks){ctx.save();ctx.globalAlpha=clamp(c.life/.4,0,1);ctx.translate(c.x,c.y);ctx.rotate(c.r);ctx.fillStyle=c.c;ctx.fillRect(-c.s/2,-c.s*.35,c.s,c.s*.7);ctx.strokeStyle=OL;ctx.lineWidth=1;ctx.strokeRect(-c.s/2,-c.s*.35,c.s,c.s*.7);ctx.restore();}}
  // ---- 机关、会动 / 会塌的平台、腐水深潭、灵灯、教程石碑、黑暗、过场和片尾 ----
  // 腐水深潭：一整片发绿光的水面，冒着泡
  function acidLake(x,w){const y=FLOOR+8;ctx.fillStyle='#10220f';ctx.fillRect(x,y,w,viewY+H-y+30);ctx.fillStyle='rgba(110,210,60,.8)';ctx.beginPath();ctx.moveTo(x,y+14);for(let i=0;i<=w;i+=16)ctx.lineTo(x+i,y+Math.sin(time*2.2+i*.06)*2.2);ctx.lineTo(x+w,y+14);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(205,255,160,.75)';for(let i=8;i<w-8;i+=22)ctx.fillRect(x+i,y-1+Math.sin(time*2.2+i*.06)*2.2,9,1.4);
    for(let i=0;i<6;i++){const t=(time*.7+i*.17)%1,n=Math.floor(time*.7+i*.17),bx=x+10+((i*97+n*61)%Math.max(1,w-20));circle(bx,y+6-t*14,1.4+t*2.4,'rgba(205,255,160,'+(.8-t*.8).toFixed(2)+')');}addLight(x+w/2-cam,y,w*.6,'#9be36a',.3);}
  // 会动的平台：监牢是铁链吊着的笼底，下水道是木筏，钟楼是黄铜齿轮台，其它地方是铁吊台
  function moverArt(a){const th=L.theme,x=a.x,y=a.y,w=a.w;
    if(th==='sewers'){for(let i=0;i<w;i+=15){box(x+i,y,Math.min(14,w-i),10,i%30?'#6a4a2f':'#5a3d27');box(x+i,y,Math.min(14,w-i),2,'#8a6a44');}ctx.strokeStyle=OL;ctx.lineWidth=1.2;ctx.strokeRect(x,y,w,10);line([x+8,y+2,x+8,y+9],1.4,'#c9b48a');line([x+w-8,y+2,x+w-8,y+9],1.4,'#c9b48a');line([x+w-16,y,x+w-16,y-16],1.6,'#5a3d27',OL);circle(x+w-16,y-19,3.4,'#ffd27a',OL,1);addLight(x+w-16-cam,y-19,40,'#ffcf86',.3);ctx.fillStyle='rgba(205,255,160,.35)';ctx.fillRect(x-4,y+10,w+8,2);return;}
    if(th==='tower'){gear(x+w/2,y+22,15,10,time*2*(a.mv.dx||a.mv.dy?1:0),'#6a5232');circle(x+w/2,y+22,4,'#3a2a1a');box(x,y,w,12,'#8a6a3a');box(x,y,w,3,'#c49a52');for(let i=4;i<w-4;i+=12)box(x+i,y-3,6,3,'#a7803f');ctx.strokeStyle=OL;ctx.lineWidth=1.2;ctx.strokeRect(x,y,w,12);return;}
    const top=Math.min(viewY,0)-10;chain(x+10,top,y-top,'#3a434c');chain(x+w-10,top,y-top,'#3a434c');box(x,y,w,10,'#4a535a');box(x,y,w,3,'#7a848c');ctx.strokeStyle=OL;ctx.lineWidth=1.2;ctx.strokeRect(x,y,w,10);
    if(th==='prison'){for(let i=6;i<w;i+=14)box(x+i,y-30,2.4,30,'rgba(58,67,76,.85)');box(x,y-32,w,3,'rgba(74,83,90,.9)');}}
  // 会塌的平台：城墙是裂开的石板，墓窟是一排骨头；踩上去先抖，再掉下去，过一会儿慢慢长回来
  function crumbleArt(a){const c=a.cr,bone=L.theme==='ossuary';let x=a.x,y=a.y,al=1;if(c.st===1)x+=Math.sin(time*70)*1.6;if(c.st===2){y+=c.fy;al=c.fy<240?1-c.fy/240:0;if(al<=0)return;}if(c.back>0)al=1-c.back/.5;
    ctx.save();ctx.globalAlpha=al;box(x,y,a.w,a.h,bone?'#8a8070':T.stone[0]);box(x,y,a.w,3,bone?'#d8cfb8':T.ledge[0]);box(x,y+3,a.w,3,bone?'#b5a991':T.ledge[1]);ctx.strokeStyle=OL;ctx.lineWidth=1.2;ctx.strokeRect(x,y,a.w,a.h);
    ctx.strokeStyle='rgba(10,8,6,.6)';ctx.beginPath();ctx.moveTo(x+a.w*.3,y);ctx.lineTo(x+a.w*.36,y+8);ctx.lineTo(x+a.w*.3,y+a.h);ctx.moveTo(x+a.w*.68,y+2);ctx.lineTo(x+a.w*.62,y+11);ctx.stroke();
    if(bone)for(let i=10;i<a.w-6;i+=22){circle(x+i,y+a.h-4,3.4,'#e8dfc8',OL,1);circle(x+i-1.2,y+a.h-4.5,.9,'#2a2420');circle(x+i+1.2,y+a.h-4.5,.9,'#2a2420');}ctx.restore();}
  // 机关分两遍画：back 是底座、刀刃、弩炮（画在主角身后），front 是喷出来的东西、落锤、风（画在主角前面）
