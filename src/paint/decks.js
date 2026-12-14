  function drawDeck({x,y,w,deck}){
    if(deck==='bone'){
      box(x,y,w,15,'#4a4356');box(x,y,w,3,'#eee1c8');
      const n=Math.max(1,Math.floor(w/31)),bw=w/n;
      for(let i=0;i<n;i++){
        const u=x+i*bw;
        box(u+1,y+3,bw-2,9,i%2?'#ada0a2':'#8d8491');
        shape(()=>{ctx.moveTo(u,y+31);ctx.quadraticCurveTo(u+bw*.5,y+1,u+bw,y+31)},null,'#716579',4);
        if(i%2===0)poly([u+bw/2-3,y+7,u+bw/2,y+4,u+bw/2+3,y+7,u+bw/2,y+10],'#e8d9ff');
      }
      return;
    }
    const wood=deck==='timber',frame=wood?'#503c32':'#28363c',rim=wood?'#977152':T.ledge[1],face=wood?'#77563f':'#48595c';
    // Braces sit under the walkable rim so a jump always reads against a clean top edge.
    for(const foot of [x+8,x+w-14]){
      const dir=foot<x+w/2?1:-1;
      poly([foot,y+12,foot+6,y+12,foot+6,y+32,foot,y+34],frame);
      line([foot+3,y+29,foot+dir*18,y+12],4,frame);
    }
    box(x,y,w,14,frame);box(x,y,w,4,rim);box(x,y+4,w,5,face);
    for(let dx=8;dx<w-4;dx+=wood?21:12){
      if(wood)line([x+dx,y+1,x+dx-2,y+8],1.5,frame);
      else line([x+dx,y+5,x+dx-4,y+9],2,frame);
    }
    box(x+2,y,14,2,T.ledge[0]);box(x+w-16,y,14,2,T.ledge[0]);
    for(const joint of [x+6,x+w-8]){box(joint,y+3,3,8,frame);box(joint+1,y+4,2,2,'#aaa895');}
  }
  function ledge(a){if(a.deck){
      if(a.opened!=null&&time-a.opened<.65){
        const amount=clamp((time-a.opened)/.65,.01,1);
        ctx.save();ctx.beginPath();ctx.rect(a.x-4,a.y-8,(a.w+8)*amount,a.h+24);ctx.clip();drawDeck(a);ctx.restore();
      }else drawDeck(a);
      return;
    }const r=rng(a.x+17),b=a.y+a.h;patRect(stonePat(),a.x,a.y+6,a.w,a.h-6,0);
    box(a.x,a.y,a.w,3,T.ledge[0]);box(a.x,a.y+3,a.w,3,T.ledge[1]);box(a.x,b-3,a.w,3,'#141d25');ctx.strokeStyle=OL;ctx.lineWidth=1.2;ctx.strokeRect(a.x,a.y,a.w,a.h);
    const cap=Math.min(16,a.w/4);box(a.x+2,a.y,cap,2,'rgba(250,244,212,.46)');box(a.x+a.w-cap-2,a.y,cap,2,'rgba(250,244,212,.46)');
    poly([a.x+4,b,a.x+20,b,a.x+12,b+11],'#22303b',OL,1);poly([a.x+a.w-20,b,a.x+a.w-4,b,a.x+a.w-12,b+11],'#22303b',OL,1);
    const n=Math.floor(a.w/24);for(let i=0;i<n;i++){const x=a.x+8+r()*(a.w-16),v=r(),q=r();
      if(v<.42){const len=8+q*28,sw=Math.sin(time*1.3+x*.05)*2;ctx.strokeStyle=q<.5?T.moss[0]:T.moss[1];ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(x,b);ctx.quadraticCurveTo(x+sw*.5,b+len*.6,x+sw,b+len);ctx.stroke();if(q>.6)circle(x+sw,b+len,1.6,T.moss[1]);}
      else if(v<.78){circle(x,a.y+.5,2.4+q*2,T.moss[0]);circle(x+3,a.y-.5,1.8+q,T.moss[1]);}
      else if(v<.85){box(x-1.5,a.y-7,3,7,'#d9cfb5');flame(x,a.y-7,.35,x);addLight(x-cam,a.y-10,42,'#ffcf86',.35);}}}
  function spikes(s){const x=s[0],n=s[1],warn=!!s.warn,wob=warn?Math.sin(time*42)*2.4:0,c0=warn?'#ffb35c':T.spikeC[0],c1=warn?'#ff6a3a':T.spikeC[1];box(x-2+wob,FLOOR-3,n*20,3,warn?'#6a3a22':'#3a4148');if(warn){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.5;circle(x+n*10,FLOOR-12,24+Math.sin(time*30)*5,'#ffb35c');ctx.restore();text('！',x+n*10,FLOOR-36-Math.abs(Math.sin(time*20))*6,16,'#ffd2a0','center',true);}for(let k=0;k<n;k++){const sx=x+k*20+wob;poly([sx,FLOOR-2,sx+8,FLOOR-20,sx+16,FLOOR-2],c0,OL,1.2);poly([sx+8,FLOOR-20,sx+16,FLOOR-2,sx+10,FLOOR-2],c1);poly([sx+6.5,FLOOR-15,sx+8,FLOOR-20,sx+9.5,FLOOR-15],'#8a4a3a');}}
  function drawChestLink(c){
    if(c.kind==='bridge')return;
    const winch=c.kind==='winch',target=winch?L.roadGate:L.wicks[0];
    if(target.x<cam-12||c.x>cam+W+12)return;
    const x=c.x+18,y=c.y-16,endX=target.x+(winch?13:0),endY=winch?308:target.y-18;
    const live=winch?run.found?.['latch'+stage]:run.litWicks>0;
    ctx.save();ctx.beginPath();ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+(endX-x)*.42,Math.max(y,endY)+(winch?9:14),endX,endY);
    ctx.lineWidth=3;ctx.strokeStyle='#302c29';ctx.stroke();ctx.lineWidth=1;
    ctx.strokeStyle=live?'#bfa075':'#8d7a60';ctx.stroke();
    if(winch){circle(endX,endY,5,'#51483b','#b59d72',1.5);circle(endX,endY,1.5,'#ccb893');}
    ctx.restore();
  }
  function drawChestMark(c){
    const x=c.x,y=c.y-49;
    line([x-1,y+15,x-1,y+7],2,'#8b7250');
    poly([x-8,y,x,y-9,x+8,y,x,y+8],'#302c28','#c49a60',1.4);
    if(c.kind==='relay'){
      shape(()=>{ctx.moveTo(x-3,y+2);ctx.quadraticCurveTo(x-4,y,x,y-5);ctx.quadraticCurveTo(x+6,y+3,x,y+4);ctx.closePath();},'#ffd284');
    }else if(c.kind==='winch'){
      circle(x,y,3,null,'#e9c17d',1.2);line([x-4,y+3,x+4,y-3,x+5,y-2],1.4,'#e9c17d');
    }else{line([x-4,y,x+4,y],2,'#e5c993');line([x,y-4,x,y+4],2,'#e5c993');}
  }
  function drawChestPreview(c){
    const title=chestTitle(c),benefit='可选 · '+chestBenefits[chestUpgrade(c)];
    const unit=Math.max(1,Math.min(devicePixelRatio||1,2)/scale);
    const width=Math.max(title.length,benefit.length)*13+14;
    const x=clamp(c.x,cam+width*unit/2+6,cam+W-width*unit/2-6);
    const top=Math.max(c.y-64-34*unit,viewY+6);
    ctx.save();ctx.translate(x,top);ctx.scale(unit,unit);
    box(-width/2,0,width,34,'rgba(25,22,20,.91)');box(-width/2,0,2,34,'#d4ac70');
    text(title,0,14,13,'#ffe0a6','center');text(benefit,0,28,12,'#e8e0cb','center');ctx.restore();
  }
  function chest(c){const x=c.x,y=c.y;if(!c.open){drawChestMark(c);addLight(x-cam,y-14,64,'#ffd38a',.32+Math.sin(time*3)*.08);}
    box(x-19,y-24,38,24,'#6a4a2f');box(x-19,y-24,38,4,'#7f5a39');for(let k=-12;k<=12;k+=8)box(x+k,y-20,1.5,18,'#5a3d27');box(x-19,y-14,38,3,'#4a4f55');box(x-15,y-24,3,24,'#4a4f55');box(x+12,y-24,3,24,'#4a4f55');ctx.strokeStyle=OL;ctx.lineWidth=1.5;ctx.strokeRect(x-19,y-24,38,24);
    // 开箱动画：先抖两下，再掀开盖子，金光从缝里射出来
    if(c.open){const k=c.openT==null?1:c.openT,ease=k<.3?0:1-Math.pow(1-(k-.3)/.7,3),ang=-1.15*ease+(k<.3?Math.sin(time*70)*.06*(k/.3):0);
      if(k<1){const a=clamp((k-.25)/.3,0,1);ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a*.5;ctx.fillStyle='#ffd88a';for(let i=0;i<5;i++){const t=-Math.PI/2+(i-2)*.33+Math.sin(time*3+i)*.05,len=50+100*a;ctx.beginPath();ctx.moveTo(x-7,y-25);ctx.lineTo(x+7,y-25);ctx.lineTo(x+Math.cos(t+.07)*len,y-25+Math.sin(t+.07)*len);ctx.lineTo(x+Math.cos(t-.07)*len,y-25+Math.sin(t-.07)*len);ctx.closePath();ctx.fill();}ctx.restore();addLight(x-cam,y-40,40+120*a,'#ffd38a',.2+.6*a);}
      ctx.save();ctx.translate(x-19,y-24);ctx.rotate(ang);box(0,-9,38,9,'#7f5a39');box(0,-6,38,2,'#4a4f55');ctx.strokeStyle=OL;ctx.strokeRect(0,-9,38,9);ctx.restore();box(x-16,y-27,32,3,k<1?'rgba(255,236,180,.8)':'rgba(255,226,160,.25)');}
    else{poly([x-21,y-24,x+21,y-24,x+19,y-34,x-19,y-34],'#86603c',OL,1.5);box(x-21,y-27,42,3,'#4a4f55');box(x-3,y-27,6,8,'#e2bd6e');box(x-1,y-24,2,3,'#3a2a1a');for(let i=0;i<2;i++){const a=time*1.6+i*3.1;circle(x+Math.cos(a)*16,y-30+Math.sin(a*1.3)*8,1.2,'#ffe6a6');}}}
  function brazier(at,lit){const x=at==null?(L.checkpoint||CHECKPOINT):at,y=FLOOR,on=lit!=null?lit:!!checkpoint;box(x-12,y-26,24,26,'#3d454c');box(x-12,y-26,4,26,'#2d343a');box(x-16,y-6,32,6,'#4a535a');poly([x-22,y-32,x+22,y-32,x+16,y-24,x-16,y-24],'#a7803f',OL,1.5);box(x-23,y-34,46,3,'#d7b064');
    if(on){flame(x-7,y-33,1.3,1.3);flame(x+7,y-33,1.15,2.1);flame(x,y-33,1.8,.4);addLight(x-cam,y-48,170,'#ffa040',.62+Math.sin(time*11)*.05);}
    else{circle(x-5,y-34,2,'#7a3a22');circle(x+3,y-34,1.6,'#9a4a2a');addLight(x-cam,y-36,44,'#c0603a',.18);if(p&&Math.abs(p.x-x)<260)text('钟火',x,y-50,13,'#cfd9da','center',true);}}
  // Boss 场地后方吊着的沉钟：典狱长进入二阶段时会被敲响（摇晃 + 裂纹发光）
  function greatBell(){const x=L.bell||3990,top=Math.min(38,viewY),len=150-top,sw=Math.sin(time*.6)*.03+Math.sin(time*7)*.09*bellRing;ctx.save();ctx.translate(x,top);ctx.rotate(sw);
    chain(-26,0,len+4,'#2c343b');chain(26,0,len+4,'#2c343b');ctx.translate(0,len);box(-40,-6,80,10,'#3a2f25');box(-40,-6,80,3,'#5a4632');
    ctx.fillStyle=vgrad('bell',0,150,[[0,'#6e5130'],[.6,'#4a341f'],[1,'#2e2015']]);ctx.beginPath();ctx.moveTo(-18,4);ctx.quadraticCurveTo(-30,8,-34,40);ctx.quadraticCurveTo(-38,100,-62,138);ctx.lineTo(62,138);ctx.quadraticCurveTo(38,100,34,40);ctx.quadraticCurveTo(30,8,18,4);ctx.closePath();ctx.fill();ctx.strokeStyle=OL;ctx.lineWidth=2.5;ctx.stroke();
    box(-36,52,72,6,'#5d4528');box(-64,134,128,10,'#5d4528');box(-64,134,128,3,'#8a6a3e');
    ctx.fillStyle='rgba(255,210,150,.12)';ctx.beginPath();ctx.moveTo(14,10);ctx.quadraticCurveTo(26,40,30,100);ctx.lineTo(40,132);ctx.lineTo(24,132);ctx.quadraticCurveTo(20,80,8,12);ctx.closePath();ctx.fill();
    ctx.strokeStyle=bellRing>0?'rgba(255,140,70,'+(.35+bellRing*.4).toFixed(2)+')':'#1d140c';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-12,60);ctx.lineTo(-20,84);ctx.lineTo(-12,104);ctx.lineTo(-24,130);ctx.moveTo(16,70);ctx.lineTo(22,96);ctx.lineTo(15,118);ctx.stroke();
    circle(Math.sin(time*7)*8*bellRing,146,7,'#2a1d12',OL,1.5);ctx.restore();addLight(x-cam,top+len+80,190,'#ff8a40',.12+bellRing*.35);}
  // ---- 前景剪影、飘尘、雾、暗角 ----
  function drawFore(){if(lowFx)return;const off=cam*1.12;ctx.fillStyle='rgba(4,7,10,.38)';ctx.strokeStyle='rgba(4,7,10,.38)';
    for(const o of decor.fore){const x=o.x-off;if(x<-120||x>W+120)continue;
      if(o.k==='chain'){ctx.lineWidth=3;const end=Math.min(164+o.s*48,viewY+H*.26);for(let y=viewY-10;y<end;y+=14){ctx.beginPath();ctx.ellipse(x,y+7,3.5,7,0,0,TAU);ctx.stroke();}}
      else for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(x+i*9,viewY+H+10);ctx.quadraticCurveTo(x+i*9+6,FLOOR+22,x+i*9+(i%2?14:-6),FLOOR+5-(i*7)%17);ctx.lineTo(x+i*9+5,viewY+H+10);ctx.fill();}}}
  function drawMotes(z){const n=lowFx?14:36;if(motes.length!==n){motes=[];for(let i=0;i<n;i++)motes.push({x:Math.random()*W,y:viewY+Math.random()*H,vx:(Math.random()-.5)*8,vy:-3-Math.random()*8,s:.6+Math.random()*1.3,f:.4+Math.random()*.8,ph:Math.random()*TAU,warm:Math.random()<.3});}
    const dt=clamp(time-motesT,0,.05),dc=cam-motesCam;motesT=time;motesCam=cam;
    for(const m of motes){m.x+=m.vx*dt-dc*m.f;m.y+=(m.vy-(m.warm?z*22:0))*dt;if(m.x<-10)m.x+=W+20;if(m.x>W+10)m.x-=W+20;if(m.y<viewY-10)m.y=viewY+H+5;if(m.y>viewY+H+10)m.y=viewY-5;
      ctx.globalAlpha=.25+.25*Math.sin(time*2+m.ph);ctx.fillStyle=m.warm?'#ffc98a':'#cfe4ea';ctx.fillRect(m.x,m.y,m.s,m.s);}ctx.globalAlpha=1;}
  function drawFog(){if(lowFx)return;ctx.fillStyle=vgrad('fog'+L.theme,FLOOR-120,FLOOR+30,[[0,'rgba('+T.fog+',0)'],[.65,'rgba('+T.fog+',.13)'],[1,'rgba('+T.fog+',0)']]);ctx.globalAlpha=.75+.25*Math.sin(time*.6);ctx.fillRect(-10,FLOOR-120,W+20,150);ctx.globalAlpha=1;}
  function drawVignette(z){const k=Math.round(W)+'x'+Math.round(H);if(k!==vigKey){vigKey=k;const R=Math.max(W,H);vig=ctx.createRadialGradient(W/2,H*.48,R*.28,W/2,H*.48,R*.78);vig.addColorStop(0,'rgba(0,0,0,0)');vig.addColorStop(1,'rgba(2,4,8,.32)');}
    ctx.fillStyle=vig;ctx.fillRect(0,0,W,H);if(z>0){ctx.fillStyle='rgba('+(BOSSES[L.bossKind]?BOSSES[L.bossKind].tint:'60,40,20')+','+(z*.18).toFixed(3)+')';ctx.fillRect(0,0,W,H);}}   // 首领房各有自己的氛围色

  // ---- 角色 ----
  // 刀光：以 (cx,cy) 为圆心、r1~r2 的扇环，从角度 a0 扫到 a1
  function smear(cx,cy,r1,r2,a0,a1,alpha,c){if(alpha<=0)return;const t0=Math.PI/2-a0,t1=Math.PI/2-a1,ccw=t1<t0;ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=c;ctx.beginPath();ctx.arc(cx,cy,r2,t0,t1,ccw);ctx.arc(cx,cy,r1,t1,t0,!ccw);ctx.closePath();ctx.fill();
    ctx.globalAlpha=Math.min(1,alpha*1.8);ctx.strokeStyle='#fffaf0';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(cx,cy,r2,t0+(t1-t0)*.55,t1,ccw);ctx.stroke();ctx.restore();}
  // 主角的刀光：画在挥刀判定椭圆里，外缘就是能砍到的边界。先在单位圆里画月牙，再缩放成椭圆
  function crescent(T,skew){const n=14;ctx.beginPath();for(let i=0;i<=n;i++){const s=-Math.PI/2+Math.PI*i/n;ctx.lineTo(Math.cos(s),Math.sin(s));}for(let i=n;i>=0;i--){const u=i/n,s=-Math.PI/2+Math.PI*u,r=1-T*Math.pow(Math.sin(Math.PI*u),.8)*(1+skew*(u-.5));ctx.lineTo(Math.cos(s)*r,Math.sin(s)*r);}ctx.closePath();ctx.fill();}
  function drawSlash(){
    if(!p||!(p.attack>0)||p.roll>0)return;
    const C=CHARS[p.char]||CHARS.lamp,k=1-p.attack/quickSwing(C);
    if(k<.18||k>.77)return;
    const A=slashArea(),bell=p.char==='bell',heavy=p.slash==='side'&&p.combo===0;
    let th=p.atkFace>0?0:Math.PI;
    if(p.slash==='up')th=-Math.PI/2;
    if(p.slash==='down')th=Math.PI/2-(p.char==='bow'&&p.ground?p.atkFace*.81:0);
    const skew=p.slash==='side'?(p.combo===2?-.6:.6):0,a=Math.min(1,(k-.18)/.13)*Math.min(1,(.77-k)/.39);
    ctx.save();ctx.translate(A.x,A.y);ctx.scale(A.rx,A.ry);ctx.rotate(th);if(th===Math.PI)ctx.scale(1,-1);
    ctx.globalAlpha=a*.55;ctx.fillStyle=p.skin?'#ffb35c':heavy||bell?'#ffd88a':'#dfeaff';crescent(heavy?.5:bell?.46:.42,skew);ctx.globalAlpha=a;ctx.fillStyle=p.skin?'#ffe2a8':heavy?'#fff1cf':bell?'#fff4dc':'#ffffff';crescent(heavy?.2:.16,skew);ctx.restore();}
  function boot(x,y,c){poly([x-3,y-4,x+3,y-4,x+6.5,y-1,x+6.5,y+.5,x-3.5,y+.5],c,OL,1.2);}
  // 小幽灵：圆头 + 三道波浪下摆，大黑眼睛，青色围巾；身体里那团暖光就是“余火”
