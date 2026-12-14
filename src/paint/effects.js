  function drawHazards(){for(const h of hazards){
      if(h.k==='rock'){if(h.delay>0)continue;ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.r);ctx.scale(h.s,h.s);poly([-11,-6,-4,-12,8,-10,12,-2,7,9,-6,10,-12,3],'#7d776c',OL,1.6);poly([-6,-8,4,-9,6,-3,-4,-2],'#a39c8e');ctx.restore();continue;}
      if(h.k==='pool'){const k=clamp(h.life/.5,0,1),ww=h.w*(.6+.4*Math.min(1,(h.max-h.life)*6)),fire=h.fire;ctx.globalAlpha=k;ctx.fillStyle=fire?'rgba(255,140,50,.75)':'rgba(120,210,70,.75)';ctx.beginPath();ctx.ellipse(h.x,FLOOR+1,ww/2,4,0,0,TAU);ctx.fill();ctx.fillStyle=fire?'rgba(255,226,160,.9)':'rgba(215,255,170,.85)';for(let i=0;i<3;i++){const tt=(time*(fire?2.2:1.4)+i*.33)%1;ctx.globalAlpha=k*(1-tt);ctx.beginPath();ctx.arc(h.x-ww/3+i*ww/3,FLOOR-tt*(fire?14:8),1+tt*1.8,0,TAU);ctx.fill();}ctx.globalAlpha=1;if(fire)for(let i=-1;i<=1;i++)fl(h.x+i*ww/3,FLOOR,.42*k+.05*Math.sin(time*12+i));addLight(h.x-cam,FLOOR,ww,fire?'#ffb347':'#9be36a',.28*k);continue;}
      if(h.k==='spear'){if(h.delay>0){const k=1-clamp(h.delay/.5,0,1);ctx.strokeStyle='rgba(24,12,34,'+(.35+.45*k).toFixed(2)+')';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(h.x-14*k,FLOOR+1);ctx.lineTo(h.x-4,FLOOR-1);ctx.lineTo(h.x+3,FLOOR+1);ctx.lineTo(h.x+12*k,FLOOR);ctx.stroke();continue;}
        const tt=h.t||0,rise=Math.min(1,tt/.08),fade=clamp(h.life/.25,0,1),H=96*rise,c=h.warm?['rgba(200,90,30,.25)','rgba(255,180,100,.85)','rgba(255,244,220,.95)']:['rgba(140,80,200,.25)','rgba(200,150,255,.85)','rgba(250,238,255,.95)'];ctx.save();ctx.globalAlpha=fade;ctx.globalCompositeOperation='lighter';shape(()=>{ctx.moveTo(h.x-8,FLOOR);ctx.lineTo(h.x-4,FLOOR-H+18);ctx.lineTo(h.x,FLOOR-H);ctx.lineTo(h.x+4,FLOOR-H+18);ctx.lineTo(h.x+8,FLOOR);ctx.closePath();},lg(0,FLOOR,0,FLOOR-H-1,c[0],c[1],c[2]));ctx.restore();addLight(h.x-cam,FLOOR-50,70,h.warm?'#ffb04a':'#c58bff',.4*fade);}}}
  // 得到的东西：画成图，先弹起来再飞进主角怀里
  function drawLoot(){for(const o of loot){const k=Math.min(1,o.t/.15+.3),s=30+8*Math.sin(Math.min(1,o.t*2.5)*Math.PI);ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35*k;circle(o.x,o.y,s*.62,'#ffe2a8');ctx.restore();drawArt(o.id,o.x,o.y,s,k);}}
  // 开箱：盖子掀开后，三样奖励从箱子里浮起来，选的时候一直悬在箱子上方
  function drawReveal(){const c=revealC||(state==='chest'?chestC:null);if(!c||!offers.length)return;const k=state==='chest'?clamp((c.openT-.45)/.55,0,1):1;if(k<=0)return;const e=1-Math.pow(1-k,3);
    offers.forEach((o,i)=>{const x=c.x+(i-1)*46*e,y=c.y-34-58*e+Math.sin(time*2+i*2)*3;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.45*e;circle(x,y,24,'#ffd9a0');ctx.restore();drawArt(o.id,x,y,42*e,e);});addLight(c.x-cam,c.y-80,130,'#ffd38a',.45*e);}
  function drawParticles(){for(const f of particles){if(f.glow||f.streak)continue;ctx.globalAlpha=clamp(f.life/f.max,0,1)*(f.soft?.5:1);ctx.fillStyle=f.color;if(f.soft){ctx.beginPath();ctx.arc(f.x,f.y,f.size,0,TAU);ctx.fill();}else ctx.fillRect(f.x,f.y,f.size,f.size);}
    ctx.globalCompositeOperation='lighter';ctx.lineCap='round';for(const f of particles){if(f.streak){ctx.globalAlpha=clamp(f.life/f.max,0,1);ctx.strokeStyle=f.color;ctx.lineWidth=f.size;ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.lineTo(f.x-f.vx*.035,f.y-f.vy*.035);ctx.stroke();continue;}if(!f.glow)continue;const a=clamp(f.life/f.max,0,1);ctx.globalAlpha=a;ctx.fillStyle=f.color;ctx.beginPath();ctx.arc(f.x,f.y,f.size,0,TAU);ctx.fill();ctx.globalAlpha=a*.22;ctx.beginPath();ctx.arc(f.x,f.y,f.size*3.2,0,TAU);ctx.fill();}
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;}
  function drawOrbs(){if(!orbs.length)return;ctx.globalCompositeOperation='lighter';for(const o of orbs){ctx.globalAlpha=.35;ctx.fillStyle='#ff9a3a';ctx.beginPath();ctx.arc(o.x,o.y,6,0,TAU);ctx.fill();ctx.globalAlpha=1;ctx.fillStyle='#ffe1a6';ctx.beginPath();ctx.arc(o.x,o.y,2.2,0,TAU);ctx.fill();}ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;}
  // 伤害数字先弹大再回落，重劈的更大
  function drawFloats(){if(bossCardT>0)return;for(const f of floats){ctx.globalAlpha=clamp(f.life/.35,0,1);if(f.art){const k=f.life/1.2,sz=28*(k>.85?1+(k-.85)*2.2:1);drawArt(f.art,f.x-(f.t?11:0),f.y-4,sz);if(f.t)text(f.t,f.x+5,f.y+2,15,f.c,'left',true);continue;}const k=f.life/.75,s=(f.big?23:17)*(k>.82?1+(k-.82)*2.5:1);text(f.t,f.x,f.y,Math.round(s),f.c,'center',true);}ctx.globalAlpha=1;}
  // 斩痕：沿刀势的一道细长亮光，先拉长再变细消失；星芒：命中点一闪；冲击波：重劈和击杀时扩散的圆环
  // Contact silhouettes are the last world-space layer so haze cannot erase a successful hit.
  function drawAimMark(){
    const e=p&&p.aimTarget;
    if(!e||e.dead||state!=='play'||paused||passage||p.roll>0||p.dash>0||bossShielded(e)||!onScreen(e))return;
    const x=e.x+e.w/2-cam,y=e.y-(e.ward?21:29),ready=p.aimReady;
    ctx.save();ctx.globalAlpha=ready?.96:.68;
    line([x-5,y-3,x,y+1,x+5,y-3],ready?2:1.25,ready?'#ffe4a4':'#a8c4be','#26343b');ctx.restore();
  }
  function drawContacts(){
    for(const f of fx){
      if(f.k!=='contact')continue;
      const u=1-f.life/f.max,k=1-u,arrow=f.kind==='arrow',dark='#382638';
      let x=f.x,y=f.y;
      if((arrow&&!f.heavy||f.kind==='flare')&&f.target&&!f.target.dead){x=f.target.x+f.dx;y=f.target.y+f.dy;}
      if(x<cam-65||x>cam+W+65)continue;
      ctx.save();ctx.translate(x-cam,y);ctx.rotate(f.a);
      ctx.globalAlpha=Math.min(1,k*2.8);
      if(f.kind==='block'){
        const rim=12+12*u;
        shape(()=>ctx.arc(0,0,rim,-1.12,1.12),null,'#203749',5*k+2);
        shape(()=>ctx.arc(0,0,rim,-1.12,1.12),null,'#a2e6ff',2*k+1);
        for(const d of [-1,1])line([rim-3,d*10,rim+7+7*u,d*(16+6*u)],2*k+1,'#e4fbff',dark);
      }else if(f.kind==='flare'){
        const r=4+u*8;
        shape(()=>ctx.arc(0,0,r,-1.1,1.1),null,'#395951',3*k+1.2);
        shape(()=>ctx.arc(0,0,r,-1.1,1.1),null,'#a9f5dc',1.8*k+.7);
        sparkle2(2+5*u,-2-5*u,2+4*k,'#fff1b0');
      }else if(arrow){
        // A loose arrow briefly vibrates in the target. A piercing shot leaves an exit spray.
        if(!f.heavy){
          ctx.save();ctx.rotate(Math.sin(u*24)*.14*k);
          line([-26,0,1,0],2.3,'#e8be7c',dark);
          poly([-27,-4,-20,-3,-16,0,-20,3,-27,4,-24,0],'#b7e1dd',dark,1);ctx.restore();
        }
        const reach=4+u*(f.heavy?22:9);
        for(const d of [-1,1])poly([reach,0,reach+9,d*(6+u*4),reach+3,d*2],'#ddf9ed',dark,1);
      }else if(f.kind==='blade'){
        const l=(f.heavy?39:28)*(1+.24*u);
        poly([-l*.7,2,-4,-4,l,-1,5,1,-1,5],'#fff0ad',dark,1.8);
        line([-6,2,l*.77,-1],1.5,'#fff9e8');
        const n=9+15*u;
        poly([0,-n,3,-n-7,5,-n+3],'#ffb76c',dark,1);
        poly([10,n,14,n+5,9,n+3],'#ffb76c',dark,1);
      }else{
        const r=(f.kind==='hammer'?14:10)+u*16;
        shape(()=>ctx.arc(-4,0,r,-1.18,1.18),null,dark,5*k+2);
        shape(()=>ctx.arc(-4,0,r,-1.18,1.18),null,'#ffd589',3*k+1);
        for(const d of [-1,1])poly([r*.52,d*(r-2),r*.78+5,d*(r+5),r*.7,d*(r+1)],'#fff0c7',dark,1.2);
      }
      if(f.open&&u<.7){ctx.globalAlpha*=1-u/.7;circle(0,0,3+u*7,'#fff5c5',dark,1.3);}
      ctx.restore();
    }
  }
  function drawFlareRelease(f,u){
    ctx.rotate(f.a);ctx.translate(12,0);
    const fade=1-u,spread=8+15*u;
    ctx.globalAlpha=fade;
    // The two halves of the string light up along the shot axis, then peel away.
    for(const side of [-1,1]){
      shape(()=>{ctx.moveTo(-7,side*spread);ctx.quadraticCurveTo(5,side*spread*.58,11+9*u,0);
        ctx.quadraticCurveTo(1,side*spread*.33,-7,side*spread);},side>0?'#e1aa5e':'#80d8bb');
    }
    sparkle2(6,0,8*fade,'#fff2bd');addLight(f.x-cam,f.y,38,'#f6bb72',fade*.27);
  }
  function drawFlareBurst(f,u){
    const wave=Math.min(1,u/.52),radius=8+(f.r-8)*(1-(1-wave)*(1-wave));
    ctx.globalCompositeOperation='source-over';
    // The shock front opens first, leaving a clear center around the struck enemy.
    if(wave<1){
      ctx.save();ctx.rotate(f.a-.18);ctx.globalAlpha=.86*(1-wave);
      for(let offset=f.blocked?Math.PI:0;offset<=Math.PI;offset+=Math.PI){
        shape(()=>ctx.arc(0,0,radius,offset-.88,offset+.65),null,'#ffbf70',2.6*(1-wave)+.7);
        shape(()=>ctx.arc(0,0,radius*.88,offset+.68,offset+1.45),null,'#a5efd4',1.6);
      }
      const hot=Math.max(0,1-u/.30);
      if(hot>0){
        ctx.scale(1.6,.8);sparkle2(0,0,18*hot,'#ffe9a4');
        bloom(0,0,22*hot,'#ffb750',.42*hot);
      }
      ctx.restore();
    }
    // Torn ribbons of flame carry the eye from the impact to the first flying embers.
    if(u<.55){
      const burn=u/.55,open=1-(1-burn)*(1-burn),base=3+open*19;
      ctx.save();ctx.globalAlpha=(1-burn)*.96;
      const tongues=lowFx?3:5;
      for(let i=0;i<tongues;i++){
        ctx.save();ctx.rotate(f.a+(f.blocked?Math.PI+Math.sin(i*2.4)*1.10:i*TAU/tongues-.58));
        const tip=base+(12+24*open)*(i%2?.72:1),mid=(base+tip)*.5;
        shape(()=>{ctx.moveTo(base,0);ctx.quadraticCurveTo(mid,-10,tip,-6);
          ctx.quadraticCurveTo(mid+6,-3,mid+4,0);ctx.quadraticCurveTo(mid,5,base,0);},
          i%2?'#56c6a7':'#eea153',i%2?'#3a7a70':'#b86d3a',.9);
        shape(()=>{ctx.moveTo(base+2,0);ctx.quadraticCurveTo(mid,-4,tip-2,-6);ctx.quadraticCurveTo(mid,-1,base+2,0);},'#fff1ba');
        ctx.restore();
      }
      ctx.restore();
    }
    // Short amber comets open into drifting jade fireflies. Gravity stays in world space.
    const count=lowFx?4:8,travel=1-(1-u)*(1-u),trail=Math.max(0,travel-.18*(1-u));
    const lift=22*u*u,fade=Math.min(1,(1-u)*2.5);
    for(let i=0;i<count;i++){
      const a=f.a+(f.blocked?Math.PI+1.12*Math.sin(i*2.4+.22):i*2.4+.22);
      const reach=f.r*(.54+(i%3)*.15),bend=(i%2?1:-1)*16;
      const dx=Math.cos(a),dy=Math.sin(a),curve=bend*travel*travel,tailCurve=bend*trail*trail;
      const x=dx*reach*travel-dy*curve,y=dy*reach*travel+dx*curve;
      const tx=dx*reach*trail-dy*tailCurve,ty=dy*reach*trail+dx*tailCurve,wing=Math.sin(u*18+i)*2.5;
      ctx.globalAlpha=fade;
      ctx.strokeStyle=i%3?'#f2b55f':'#5db99e';ctx.lineWidth=1.1+1.9*(1-u);
      ctx.beginPath();ctx.moveTo(tx,ty-lift+2);ctx.quadraticCurveTo((tx+x)*.5,(ty+y)*.5-lift+wing,x,y-lift);ctx.stroke();
      if(!lowFx&&u>.22){ctx.globalAlpha=fade*.60;
        oval(x-2,y-lift-1.5,2.5,1.1,'#93dbc6');oval(x+1,y-lift-2+wing*.4,1.3,2,'#bddfc9');}
      ctx.globalAlpha=fade;circle(x,y-lift,1.6+1.1*(1-u),i%3?'#ffe2a4':'#c9ffe4',i%3?'#bb834d':'#548d76',.7);
    }
    addLight(f.x-cam,f.y,48+30*(1-wave),'#ffbc70',.42*(1-u));
  }
  function drawFx(){if(!fx.length)return;ctx.save();ctx.globalCompositeOperation='lighter';
    for(const f of fx){if(f.k==='icon'||f.k==='contact')continue;const k=f.life/f.max,u=1-k;ctx.save();ctx.translate(f.x,f.y);
      if(f.k==='kindle'){const px=(f.toX-f.x)*u,py=(f.toY-f.y)*u-Math.sin(u*Math.PI)*16;
        ctx.globalAlpha=Math.sin(u*Math.PI);line([px-6,py+2,px,py],2,f.c);circle(px,py,3,f.c);}
      else if(f.k==='star'){ctx.rotate(f.a);const r=f.r*(.6+u*.8);ctx.globalAlpha=k;ctx.fillStyle='#fff6dc';ctx.beginPath();for(let i=0;i<8;i++){const rr=i%2?r*.22:r,t=i*Math.PI/4;ctx.lineTo(Math.cos(t)*rr,Math.sin(t)*rr);}ctx.closePath();ctx.fill();ctx.globalAlpha=k*.5;ctx.beginPath();ctx.arc(0,0,r*.45,0,TAU);ctx.fill();addLight(f.x-cam,f.y,f.r*3,'#ffd27a',.6*k);}
      else if(f.k==='flareRelease')drawFlareRelease(f,u);
      else if(f.k==='flareBloom')drawFlareBurst(f,u);
      else if(f.k==='frost'||f.k==='mend'||f.k==='oilBurst'||f.k==='knifeHit'||f.k==='itemCast')drawItemFx(f,u);
      else{ctx.globalAlpha=k*.8;ctx.strokeStyle='#ffe2a8';ctx.lineWidth=3*k+1;ctx.beginPath();ctx.arc(0,0,f.r*(.3+u*.9),0,TAU);ctx.stroke();}
      ctx.restore();}
    ctx.restore();
    // 用掉的道具在主角头顶晃一下（比如摇响的寒霜铃）
    for(const f of fx){if(f.k!=='icon')continue;const k=f.life/f.max;ctx.save();ctx.translate(f.x,f.y-(1-k)*12);ctx.rotate(Math.sin((1-k)*26)*.35*k);drawArt(f.id,0,0,32,Math.min(1,k*2));ctx.restore();}}
  // 发光陶罐：裂缝里透出的光就是里面的东西（金色余烬、绿色疗伤、蓝色飞刀）
  function drawRoadGate(){
    const gate=L.roadGate;
    if(!gate||gate.x<cam-100||gate.x>cam+W+100)return;
    const opened=!!run.found?.['latch'+stage];
    const progress=opened?(flags.latchOpenedAt==null?1:clamp((time-flags.latchOpenedAt)/.42,0,1)):0;
    const lift=progress*progress*(3-2*progress),timber=L.theme==='prison'||L.theme==='ramparts';
    const frame=T.ledge[0],edge=T.top[1],iron='#313a40',bronze='#bb925d';
    ctx.save();ctx.translate(gate.x,FLOOR);
    // The pulley and counterweight stay in the room after its gate has opened.
    box(35,-157,8,157,iron);box(36,-156,2,152,edge);
    poly([31,0,32,-8,45,-8,49,0],frame,OL,1.5);
    poly([-10,-154,-10,-166,46,-166,51,-160,46,-154],frame,OL,2);
    line([-7,-164,44,-164],2,edge);poly([28,-153,35,-141,35,-153],bronze,OL,1.3);
    const weightY=-115+lift*84;
    line([2,-151,2,-161,38,-161,47,-151,47,weightY],1.7,bronze);
    poly([43,weightY,51,weightY,53,weightY+15,41,weightY+15],iron,bronze,1.2);
    if(lift<1){
      ctx.save();ctx.beginPath();ctx.rect(-5,-154,40,154);ctx.clip();ctx.translate(0,-lift*158);
      for(let i=0;i<3;i++){
        const x=i*11;
        poly([x,-155,x+8,-155,x+8,-8,x+4,-1,x,-8],timber?'#634b37':iron,OL,1.3);
        line([x+2,-151,x+2,-11],1.4,timber?'#a37c52':edge);
      }
      for(const y of [-125,-76,-35]){
        box(-2,y,35,6,frame);line([-1,y,31,y],1,bronze);
        circle(2,y+3,1.2,bronze);circle(29,y+3,1.2,bronze);
      }
      if(timber)line([3,-40,28,-120],3,'#8a6546',OL);
      ctx.restore();
    }
    gear(3,-160,6,8,lift*7,bronze);circle(3,-160,2.4,iron);
    if(!opened){
      line([-31,-22,1,-35],5,bronze,OL);line([-30,-24,0,-36],1.3,'#ffe2a8');circle(1,-35,5,'#734a2c','#ffd188',1.4);box(-38,-18,14,17,frame);
      circle(-31,-22,8.5,'#815b34',bronze,2);
      line([-36,-16,-27,-28],2.7,'#ffe4a1');
      addLight(gate.x-31-cam,FLOOR-22,28,'#efbc73',.19);
      if(Math.abs(p.x-gate.x)<166&&p.y+p.h>FLOOR-83)text((coarse()?'攻击':K('attack'))+' · 击落铜栓',20,-180,13,'#ffe1ac','center',true);
    }
    ctx.restore();
  }
  function drawCaches(){drawRoadGate();for(const b of breakables){if(b.gate||b.broken||b.x<cam-40||b.x>cam+W+40)continue;const color=['#ffc070','#8fe0b8','#a8d8f0'][b.kind],x=b.x,y=b.y,g=.6+.4*Math.sin(time*3+b.x);ctx.save();ctx.translate(x,y);
    shape(()=>ctx.arc(-11,-16,4.5,Math.PI*.5,Math.PI*1.5),null,OL,2.6);shape(()=>ctx.arc(11,-16,4.5,-Math.PI*.5,Math.PI*.5),null,OL,2.6);
    shape(()=>{ctx.moveTo(-10,0);ctx.quadraticCurveTo(-16,-12,-9,-22);ctx.lineTo(-6,-26);ctx.lineTo(6,-26);ctx.lineTo(9,-22);ctx.quadraticCurveTo(16,-12,10,0);ctx.closePath();},lg(-14,0,14,0,'#3a3030','#76645a','#3a3030'),OL,1.8);shape(()=>ctx.rect(-7,-29,14,4),'#8a7468',OL,1.4);line([-11,-12,11,-12],1.2,'rgba(255,230,200,.18)');
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=g;line([-4,-21,0,-14,-3,-8,1,-2],1.9,color);circle(0,-14,2.2,color);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.restore();addLight(x-cam,y-14,34,color,.14+.1*g);}}
  // 扔出去的东西也是画出来的：旋转的火油罐（布条在烧）、飞刀、魂火弹（拖着尾巴的青色火）
  function drawFlareFlight(o){
    ctx.rotate(o.r);
    const tail=Math.min(104,o.t*Math.hypot(o.vx,o.vy)),wobble=Math.sin(o.t*25)*3;
    ctx.save();
    if(tail>4){
      const width=Math.min(1,tail/48);
      // Keep colored silhouettes on sunlit stone as well as over the black of a pit.
      shape(()=>{ctx.moveTo(0,0);ctx.bezierCurveTo(-tail*.28,-11*width,-tail*.70,7*width,-tail,-2*width);
        ctx.bezierCurveTo(-tail*.66,11*width,-tail*.35,-1*width,0,3*width);},'rgba(36,115,105,.77)');
      for(const side of [-1,1]){
        const curve=side*(8+wobble)*width;
        shape(()=>{ctx.moveTo(0,0);ctx.bezierCurveTo(-tail*.29,curve*2,-tail*.63,-curve,-tail,curve*.60);
          ctx.bezierCurveTo(-tail*.67,-curve*.15,-tail*.30,curve*.1,0,0);},side>0?'#f1ae61':'#68d4b9');
      }
      shape(()=>{ctx.moveTo(-3,0);ctx.quadraticCurveTo(-tail*.42,-3*width,-tail*.78,2*width);},null,'#ffedb0',1.5);
      if(!lowFx)for(let i=0;i<3;i++){
        const age=(o.t*4+i/3)%1;
        circle(-tail*age,Math.sin(age*8+i)*4*age,1.8-age,rgba('#ffe5a1',1-age));
      }
    }
    ctx.restore();
    // The brass point meets the simulated contact point in every direction.
    ctx.translate(-21,0);ctx.scale(.82,.82);flareArrowArt();
    shape(()=>{ctx.moveTo(14,-5);ctx.quadraticCurveTo(20,-5,29,0);ctx.quadraticCurveTo(20,4,14,5);ctx.lineTo(19,0);},'#ffe195','#bb824a',1);
    sparkle2(23,-1,4.2,'#fff4bd');
    addLight(o.x-cam,o.y,45,'#efb362',.38);
  }
  // Oil fire stays aligned to the actual deck, including moving platforms.
  // Keep silhouettes legible. Heat is brightest at the foot, not over a face.
