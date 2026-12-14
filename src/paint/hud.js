  function drawTraps(front){for(const t of traps){const x0=t.x0!=null?t.x0:t.x-220,x1=t.x1!=null?t.x1:t.x+220;if(x1<cam-80||x0>cam+W+80)continue;const u=t.t/(t.per||3);
    if(t.k==='tspike'){if(front)continue;const n=t.n,warn=!!t.warn,h=u<.55-0.5/(t.per||3)?0:warn?3+Math.sin(time*46)*2.4:u<.6?18*(u-.55)/.05:u<.85?18:u<.9?18*(1-(u-.85)/.05):0,wob=warn?Math.sin(time*42)*2.4:0,c0=warn?'#ffb35c':T.spikeC[0],c1=warn?'#ff6a3a':T.spikeC[1];box(t.x-3+wob,FLOOR-3,n*20+2,4,warn?'#6a3a22':'#2a3036');if(warn){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55;circle(t.x+n*10,FLOOR-8,28+Math.sin(time*30)*6,'#ffb35c');ctx.restore();text('！',t.x+n*10,FLOOR-28-Math.abs(Math.sin(time*20))*6,16,'#ffd2a0','center',true);}for(let k=0;k<n;k++){const sx=t.x+k*20+wob;box(sx+3,FLOOR-2,10,2,'#14181c');if(h>.5){poly([sx+1,FLOOR-2,sx+8,FLOOR-2-h,sx+15,FLOOR-2],c0,OL,1.1);poly([sx+8,FLOOR-2-h,sx+15,FLOOR-2,sx+10,FLOOR-2],c1);}}continue;}
    if(t.k==='pendulum'){if(!front)continue;const a=t.a!=null?t.a:t.amp*Math.sin(TAU*u),warn=!!t.warn,jx=warn?Math.sin(time*42)*2.6:0,bx=t.x+Math.sin(a)*t.len+jx,by=t.top+Math.cos(a)*t.len;box(t.x-16,t.top-10,32,10,warn?'#6a3a22':'#3a3028');circle(t.x,t.top,5,warn?'#ffb35c':'#6a5a48',OL,1.4);
      ctx.strokeStyle='#2c343b';ctx.lineWidth=3.4;ctx.beginPath();ctx.moveTo(t.x,t.top);ctx.lineTo(bx,by);ctx.stroke();ctx.strokeStyle='rgba(150,160,170,.5)';ctx.lineWidth=1;ctx.stroke();
      ctx.save();ctx.translate(bx,by);ctx.rotate(-a);shape(()=>{ctx.moveTo(-28,-6);ctx.quadraticCurveTo(0,31,28,-6);ctx.quadraticCurveTo(0,9,-28,-6);ctx.closePath();},warn?lg(0,-6,0,24,'#ffe0b0','#ff8a3a','#c4501c'):lg(0,-6,0,24,'#e8eef0','#9aa8b0','#5a646c'),OL,1.6);line([-23,-3,0,17,23,-3],1,'rgba(255,255,255,.75)');box(-4,-15,8,11,warn?'#ffb35c':'#4a4038');if(warn){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.45;circle(0,6,18,'#ffb35c');}ctx.restore();continue;}
    if(t.k==='spout'){const fire=t.fire,h=t.h||200;if(!front){box(t.x-16,FLOOR-4,32,5,fire?'#3a2a20':'#2a3a2a');for(let i=-12;i<=10;i+=6)box(t.x+i,FLOOR-3,3,3,'#0e140e');if(t.warn){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.25+.2*Math.sin(time*30);circle(t.x,FLOOR-4,14,fire?'#ffb347':'#9be36a');ctx.restore();}continue;}
      if(t.on){const k=Math.min(1,(u-.62)/.04),hh=h*k,fade=u>.86?clamp((.9-u)/.04,0,1):1,c=fire?['rgba(196,80,28,.85)','rgba(255,170,70,.9)','rgba(255,241,194,.95)']:['rgba(60,140,40,.85)','rgba(130,220,70,.9)','rgba(220,255,180,.95)'];ctx.save();ctx.globalAlpha=fade;if(fire)ctx.globalCompositeOperation='lighter';
        shape(()=>{ctx.moveTo(t.x-14,FLOOR);for(let y=0;y<=hh;y+=20)ctx.lineTo(t.x-12-Math.sin(time*18+y*.1)*4+y*.02,FLOOR-y);ctx.lineTo(t.x,FLOOR-hh-10);for(let y=Math.floor(hh/20)*20;y>=0;y-=20)ctx.lineTo(t.x+12+Math.sin(time*16+y*.12)*4-y*.02,FLOOR-y);ctx.closePath();},lg(0,FLOOR,0,FLOOR-hh-1,c[0],c[1],c[2]));
        for(let i=0;i<4;i++){const q=time*6+i*1.7;circle(t.x+Math.cos(q)*14,FLOOR-hh+Math.sin(q*1.3)*6,3,c[2]);}ctx.restore();addLight(t.x-cam,FLOOR-hh/2,hh*.7,fire?'#ffb347':'#9be36a',.4);}continue;}
    if(t.k==='vent'){const base=t.y||FLOOR,w=t.w||64,h=t.h||200;if(!front){box(t.x-w/2,base-5,w,6,'#4a4f55');for(let i=-w/2+5;i<w/2-4;i+=8)box(t.x+i,base-4,4,4,'#1a1e22');continue;}
      const k=t.on?1:u>.3?(u-.3)/.15*.3:0;if(k>0){ctx.save();for(let i=0;i<10;i++){const q=(time*(t.on?1.6:.6)+i/10)%1;ctx.globalAlpha=k*(1-q)*.42;circle(t.x+Math.sin(i*2.3+time*2)*w*.3,base-q*h,8+q*16,'#e8eef0');}if(t.on&&!lowFx){ctx.globalAlpha=.1;ctx.fillStyle='#ffffff';ctx.fillRect(t.x-w/2+6,base-h,w-12,h);}ctx.restore();}continue;}
    if(t.k==='wind'){if(!front||(!t.on&&!t.warn))continue;const k=t.on?1:.35,span=t.x1-t.x0;ctx.save();ctx.strokeStyle='rgba(255,236,210,.55)';ctx.lineWidth=1.6;for(let i=0;i<14;i++){const q=((time*(t.on?1.1:.4)*t.dir+i*.137)%1+1)%1,px=t.x0+q*span,py=230+(i*67)%230;ctx.globalAlpha=k*.6*Math.sin(q*Math.PI);ctx.beginPath();ctx.moveTo(px,py);ctx.quadraticCurveTo(px-t.dir*20,py-4,px-t.dir*46,py+2);ctx.stroke();}
      for(let i=0;i<6;i++){const q=((time*.8*t.dir+i*.19)%1+1)%1,px=t.x0+q*span,py=300+(i*41)%150+Math.sin(time*5+i)*12;ctx.globalAlpha=k*Math.sin(q*Math.PI);ctx.save();ctx.translate(px,py);ctx.rotate(time*6+i);poly([-4,0,0,-2,4,0,0,2],i%2?'#c4a44a':'#9a6a3a');ctx.restore();}ctx.restore();continue;}
    if(t.k==='ballista'){if(front)continue;const x=t.x,y=t.y,d=t.dir;if(t.broken){poly([x-26,y,x-14,y-10,x+4,y-6,x+22,y-12,x+28,y],'#5a3d27',OL,1.4);line([x-18,y-4,x+12,y-16],3,'#6a4a2f',OL);continue;}
      const pull=Math.min(1,u*1.25)*14,kick=t.kick>0?t.kick*30:0;box(x-22,y-16,44,16,'#5a5f66');box(x-22,y-16,44,3,'#7a838b');ctx.strokeStyle=OL;ctx.lineWidth=1.2;ctx.strokeRect(x-22,y-16,44,16);
      ctx.save();ctx.translate(x-d*kick*.3,y-24);ctx.scale(d,1);line([-24,6,-18,0,22,0],5,'#6a4a2f',OL);ctx.strokeStyle=OL;ctx.lineWidth=4.4;ctx.beginPath();ctx.moveTo(10,-18);ctx.quadraticCurveTo(22,0,10,18);ctx.stroke();ctx.strokeStyle='#8a6a44';ctx.lineWidth=2.6;ctx.stroke();
      line([10,-18,10-pull,0,10,18],1,'#ddd6c4');if(u>.2){line([10-pull,0,30,0],2.4,'#7a5634',OL);poly([30,-4,38,0,30,4],'#aab3b8',OL,1);}ctx.restore();continue;}
    if(t.k==='jet'){const d=t.dir;if(!front){ctx.save();ctx.translate(t.x,t.y);ctx.scale(d,1);shape(()=>ctx.ellipse(2,0,9,10,0,0,TAU),'#d8cfb8',OL,1.4);const eg=t.warn?.5+.5*Math.sin(time*30):t.on?1:.15;circle(3,-3,2.4,'#1a1420');circle(-2,-3,2,'#1a1420');ctx.globalCompositeOperation='lighter';ctx.globalAlpha=eg;circle(3,-3,2.2,'#d8a8ff');circle(-2,-3,1.8,'#d8a8ff');ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';box(-1,3,8,3,'#1a1420');ctx.restore();if(t.warn)addLight(t.x-cam,t.y,30,'#c58bff',.3);continue;}
      if(t.on){const k=Math.min(1,(u-.62)/.04),len=t.len*k,fade=u>.86?clamp((.9-u)/.04,0,1):1;ctx.save();ctx.translate(t.x,t.y);ctx.scale(d,1);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=fade;['rgba(140,80,200,.55)','rgba(200,150,255,.6)','rgba(250,238,255,.7)'].forEach((c,i)=>{const wv=Math.sin(time*30+i)*2;shape(()=>{ctx.moveTo(8,-1);ctx.quadraticCurveTo(len*.5,-14+i*4+wv,len,-2+wv);ctx.quadraticCurveTo(len*.5,14-i*4-wv,8,5);ctx.closePath();},c);});ctx.restore();addLight(t.x+d*t.len/2-cam,t.y,t.len*.7,'#c58bff',.45);}continue;}
    if(t.k==='piston'){if(!front)continue;const w=t.w||80,hb=t.hb||pistonY(t),top=Math.min(viewY,0)-20;box(t.x+w/2-7,top,14,hb-50-top,'#3a3028');box(t.x+w/2-7,top,4,hb-50-top,'#5a4a3a');for(let y=hb-60;y>top;y-=26)box(t.x+w/2-9,y,18,4,'#2a221c');
      box(t.x,hb-50,w,50,'#5a5f66');box(t.x,hb-50,w,5,'#8a939a');box(t.x,hb-8,w,8,'#3a4048');ctx.strokeStyle=OL;ctx.lineWidth=1.4;ctx.strokeRect(t.x,hb-50,w,50);for(let i=10;i<w;i+=20){circle(t.x+i,hb-40,2,'#aab3b8');circle(t.x+i,hb-16,2,'#aab3b8');}
      if(u>=.7&&u<.86){ctx.save();ctx.globalAlpha=.35;for(let i=0;i<3;i++)circle(t.x+10+Math.random()*(w-20),hb+3+Math.random()*8,1.5,'#cfc8b8');ctx.restore();}}}}
  // 教程石碑：刻着要按的键（键盘显示改过的键位，触屏显示按钮名）
  const TOUCH_LABEL={left:'←',right:'→',up:'↑',down:'↓',jump:'跳',attack:'攻',roll:'滚',skill1:'技1',skill2:'技2',skill3:'技3',heal:'药',use:'物',cycle:'换',interact:'互',bag:'囊',map:'图'};
  function keycap(kx,ky,kw,lab,lit){shape(()=>{ctx.moveTo(kx-kw/2+3,ky-9);ctx.lineTo(kx+kw/2-3,ky-9);ctx.quadraticCurveTo(kx+kw/2,ky-9,kx+kw/2,ky-6);ctx.lineTo(kx+kw/2,ky+6);ctx.quadraticCurveTo(kx+kw/2,ky+9,kx+kw/2-3,ky+9);ctx.lineTo(kx-kw/2+3,ky+9);ctx.quadraticCurveTo(kx-kw/2,ky+9,kx-kw/2,ky+6);ctx.lineTo(kx-kw/2,ky-6);ctx.quadraticCurveTo(kx-kw/2,ky-9,kx-kw/2+3,ky-9);ctx.closePath();},lit?'#f2e3c4':'#c8b89a',OL,1.2);box(kx-kw/2+2,ky+5,kw-4,2,'rgba(60,40,20,.35)');text(lab,kx,ky+3.5,lab.length>2?7:lab.length>1?8:10,'#2a2420','center');}
  function drawSigns(){L.signs.forEach((s,i)=>{if(s.x<cam-80||s.x>cam+W+80)return;const x=s.x,y=FLOOR,near=i===signAt,n=s.keys.length,kw=n>2?15:18;
    shape(()=>{ctx.moveTo(x-28,y);ctx.lineTo(x-28,y-52);ctx.quadraticCurveTo(x-28,y-66,x-15,y-68);ctx.lineTo(x+15,y-68);ctx.quadraticCurveTo(x+28,y-66,x+28,y-52);ctx.lineTo(x+28,y);ctx.closePath();},lg(x-28,0,x+28,0,'#4a4038','#5e5248','#3a322c'),OL,1.6);ctx.strokeStyle='rgba(255,210,150,.25)';ctx.lineWidth=1;ctx.strokeRect(x-21,y-60,42,54);
    s.keys.forEach((a,j)=>{const lab=coarse()?TOUCH_LABEL[a]:K(a);keycap(x-(n-1)*(kw+3)/2+j*(kw+3),y-40,lab.length>2&&!coarse()?kw+6:kw,lab.length>4?lab.slice(0,4):lab,near);});
    if(near){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.22+.12*Math.sin(time*4);circle(x,y-40,32,'#ffb35c');ctx.restore();}addLight(x-cam,y-40,near?90:50,'#ffb35c',near?.45:.2);});}
  // 墓窟的黑暗：只有主角身边、点亮的灵灯、飞着的魂火能照亮；黑暗里看得见敌人的眼睛
  let darkC=null;
  function drawDark(){const D=L.dark,k=clamp((p.x-D[0])/300,0,1)*clamp((D[1]-p.x)/200,0,1);if(k<=0||state==='menu')return;
    try{if(!darkC)darkC=document.createElement('canvas');const cw=Math.ceil(W/2),ch=Math.ceil(H/2);if(darkC.width!==cw||darkC.height!==ch){darkC.width=cw;darkC.height=ch;}
      const g=darkC.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,cw,ch);g.fillStyle='rgba(4,3,9,'+(.73*k).toFixed(3)+')';g.fillRect(0,0,cw,ch);g.globalCompositeOperation='destination-out';
      const hole=(x,y,r)=>{const sx=(x-cam)/2,sy=(y-viewY)/2,R=r/2;if(sx<-R||sx>cw+R)return;const gr=g.createRadialGradient(sx,sy,R*.2,sx,sy,R);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.6,'rgba(0,0,0,.7)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(sx,sy,R,0,TAU);g.fill();};
      hole(p.x+p.w/2,p.y+p.h/2-10,250);for(let i=0;i<run.litWicks;i++){const w=L.wicks[i];hole(w.x,w.y-55,330);}for(const o of thrown)hole(o.x,o.y,130);for(const s of shots)hole(s.x,s.y,90);for(const t of traps)if((t.k==='jet'||t.k==='spout')&&(t.on||t.warn))hole(t.x,t.y||FLOOR-40,t.on?280:100);for(const h of hazards)if(h.k==='spear'||h.k==='pool')hole(h.x,FLOOR-30,120);
      ctx.drawImage(darkC,0,viewY,W,H);}catch(e){}
    ctx.save();ctx.globalCompositeOperation='lighter';for(const e of enemies){if(e.dead||e.x<cam-40||e.x>cam+W+40)continue;const ex=e.x+e.w/2-cam+e.face*4,ey=e.type==='flyer'?e.y+10:e.y+8;ctx.globalAlpha=.85*k;circle(ex,ey,2.2,'#d8a8ff');ctx.globalAlpha=.25*k;circle(ex,ey,7,'#d8a8ff');}ctx.restore();}
  // 出口的道具保留世界坐标。每页只推进相应动作，玩家停读时仍能看见风、水和余摆。
  function stitchHouse(x,y,size,door){
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);
    line([-5,0,0,-4,5,0,4,0,4,6,-4,6,-4,0],1.15,'#e7c895');
    line([-1,5,-1,2,1.5,2,1.5,5],1.4,door);ctx.restore();
  }
  function pageMotion(page,from,age,duration=1.6,delay=0){
    const u=page>from?1:page<from?0:clamp((age-delay)/duration,0,1);
    return u*u*(3-2*u);
  }
  function drawServingHatch(page,age){
    const open=pageMotion(page,2,age,1.45),wedge=pageMotion(page,2,age,.72,.75);
    ctx.save();ctx.translate(-174,-159);
    box(-4,-39,78,46,'#202a31');box(-1,-36,72,40,'#121b22');
    poly([0,2,69,2,86,15,-16,15],'#817965','#2b3030',2);line([-16,15,86,15],2,'#b2a18c');
    ctx.save();ctx.beginPath();ctx.rect(0,-36,68,38);ctx.clip();
    box(0,-29,68,33,'#52483e');bloom(39,-9,34,'#dda66a',.34*open);
    const shutter=-open*27;
    box(0,-39+shutter,68,40,'#45535c');box(0,-3+shutter,68,5,'#788187');
    for(const x of [5,32,63])circle(x,shutter,1.3,'#c5ab80');ctx.restore();
    if(wedge>0)poly([54-wedge*8,2,68-wedge*8,-21*wedge,72-wedge*8,2],'#c59962','#463b31',1.4);
    if(page>=3)for(let i=0;i<3;i++){
      const out=pageMotion(page,3,age,1.05,i*.68);
      if(!out)continue;
      const x=11+21*i,y=-5+out*10;
      ctx.save();ctx.translate(x,y);ctx.scale(.70+.25*out,.50+.45*out);
      shape(()=>{ctx.moveTo(-9,-2);ctx.quadraticCurveTo(-6,7,0,7);ctx.quadraticCurveTo(6,7,9,-2);ctx.closePath();},i===2?'#8eacab':'#d0cbc0','#373e3e',1.4);
      oval(0,-2,9,2.3,'#718580');line([-6,-3,4,-3],1,'#eee0bd');ctx.restore();
    }
    ctx.restore();
  }
  function drawChannelNet(page,age,t){
    const lift=pageMotion(page,3,age),current=pageMotion(page,4,age,2.4);
    const left=12,top=-42,bottom=-9-25*lift;
    line([left-2,top-5,left,1],2.8,'#736b51',OL);
    for(let i=0;i<4;i++){
      const x=left+i*11;
      line([x,top+2+i,x+2,bottom+i*.55],1.4,'#aa9872');
    }
    for(const k of [0,.38,.70,1])line([left,top+(bottom-top)*k,left+17,top+4+(bottom-top)*k,left+35,top+3+(bottom-top)*k],1.4,'#baac82');
    if(page<3)return;
    for(let i=0;i<2;i++){
      const follow=pageMotion(page,4,age,2.25,i*.42),x=-32-i*26+follow*(110+i*8),y=-9+Math.sin(t*2.4+i)*1.6;
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*1.8+i)*.08);
      poly([-8,-9,1,-13,9,-8,6,-1,-4,0],i?'#d9b997':'#dad5a5','#534e45',1.2);
      line([-7,-8,1,-5,8,-8],1,'#8e8063');line([1,-5,1,-1],1,'#8e8063');
      ctx.restore();
    }
    if(page>=4){
      const a=Math.sin(current*Math.PI);
      line([130,-55,97-a*14,-10+a*3],2.9,'#ac9167',OL);
      line([97-a*14,-10+a*3,91-a*13,-1+a*3],4,'#b6a680');
    }
  }
  function drawBridgeReply(page,age,t){
    if(page<2)return;
    ctx.save();ctx.translate(-209,-184);
    // The crossing is beyond the battlements, supported by stone abutments and timber trestles.
    poly([-19,4,-8,3,3,7,-1,33,-8,47,-17,51],'#89655d');
    poly([81,3,121,2,125,8,129,34,136,51,126,54,118,48,111,49,98,36,88,36],'#856362');
    for(const [x,y] of [[-15,12],[88,13],[97,20],[109,35]])line([x,y,x+7,y-1,x+10,y+1],1,'#a48071');
    poly([-14,1,101,1,101,9,-13,9],'#795d54','#483e44',1.4);
    for(let i=0;i<6;i++)line([-10+i*20,7,-9+i*20,0],1.1,'#b58f73');
    for(const x of [-7,37,81]){
      line([x,8,x-1,40],3.1,'#735f62');line([x+1,19,x+12,8],2.1,'#887168');
      line([x+1,10,x+13,21],1.3,'#856b67');
    }
    const open=pageMotion(page,2,age,.65);
    poly([79,-38,88,-47,108,-49,122,-38,117,-36,117,4,81,4],'#53505a','#463e48',1.5);
    poly([79,-38,87,-47,109,-50,124,-38,118,-35,104,-43,88,-35],'#755a5a','#57494e',1.2);
    line([88,-47,109,-50,123,-39],1.2,'#b28c75');line([113,-34,114,1],1.5,'#846d64');
    box(88,-31,20,22,'#322f39');
    box(89,-30,18*open,20,'#c18d61');
    poly([88,-31,88+15*(1-open),-31,88+15*(1-open),-9,88,-8],'#7c6760','#524950',1);
    const sway=page===2?Math.sin(clamp((age-.55)/1.9,0,1)*Math.PI*4)*4:0;
    const x=98+sway;line([x,-26,x,-18],1.3,'#786752');box(x-3,-18,6,7,'#f7d786');bloom(x,-14,15,'#ffce82',.48*open);
    if(page>=3){
      const u=pageMotion(page,3,age,3),walk=Math.sin(u*Math.PI*9),cx=-7+u*98,cy=-1-Math.abs(walk);
      ctx.save();ctx.translate(cx,cy);
      line([-2,-9,-3-walk*2,0],2.8,'#423946');line([2,-9,2+walk*3,0],2.6,'#61505b');
      poly([-7,-9,-3,-19,3,-20,6,-8],'#83716e','#514752',1.2);
      circle(2,-21,3.8,'#c9ad87','#65565a',1);line([-1,-23,3,-25,6,-23],1.4,'#dbc8aa');
      const cane=9+walk*2;
      line([4,-16,7,-12,cane,-12],1.8,'#b69c7d');line([cane,-13,cane+1,0],1.4,'#d4b587');ctx.restore();
    }
    ctx.restore();
  }
  function drawOpenDoorStitch(page,age,t){
    if(page<2)return;
    const revealed=pageMotion(page,2,age,.85),sewn=pageMotion(page,3,age,2.15);
    ctx.save();ctx.translate(-16,24);ctx.rotate(-.14+Math.sin(t*1.7)*.025);
    line([13,-17,10,-2],1.5,'#b6a383');
    ctx.scale(1,.18+.82*revealed);
    poly([-40,0,14,-3,17,28,-36,32],'#c5ab8b','#705849',1.5);
    line([-32,16,-16,4,1,14],2,'#815951');
    line([-29,15,-28,24,-3,23,-3,15],1.4,'#8e6961');
    const path=[[-22,24],[-22,15],[-12,15],[-12,23]];
    for(let i=0;i<3;i++){
      const k=clamp(3*sewn-i,0,1);if(!k)break;
      const [ax,ay]=path[i],[bx,by]=path[i+1];line([ax,ay,ax+(bx-ax)*k,ay+(by-ay)*k],2.2,'#347e7c');
    }
    if(page>=3){
      const r=Math.min(2,Math.floor(sewn*3)),f=clamp(sewn*3-r,0,1),a=path[r],b=path[r+1],nx=a[0]+(b[0]-a[0])*f,ny=a[1]+(b[1]-a[1])*f;
      shape(()=>{ctx.moveTo(nx,ny);ctx.quadraticCurveTo(nx+8,ny-13+Math.sin(t*3)*2,9,7);},null,'#66a9a4',1.3);
      line([nx-2,ny+1,nx+7,ny-5],1.2,'#eee2c7');
      if(sewn>.70){fl(-17,23,.3,['#bf804f','#efcc7a','#ffefc5']);bloom(-17,21,13,'#edc882',(sewn-.7)*1.3);}
    }
    ctx.restore();
  }
  function drawChapterCoda(id,t,lineIndex){
    const gate=(id==='ramparts'?L.exit:L.seal+44)-cam,ground=FLOOR-viewY;
    const age=talk?.faceAge??t;
    ctx.save();
    ctx.translate(gate,ground);
    if(id==='lock'){
      if(lineIndex>=2)drawServingHatch(lineIndex,age);
      ctx.translate(-19,-210);
      const drop=Math.max(0,t-.6);
      // 链节逐节转动，脱钩的一端先下坠，整条链的长度保持不变。
      let x=-45,y=-13;
      circle(x,y,8,'#45515b',OL,2);
      circle(x,y,3,'#cdb68d');
      shape(()=>{ctx.moveTo(40,-14);ctx.quadraticCurveTo(43,-2,34,-3);},null,'#b8a080',4);
      for(let i=0;i<10;i++){
        const swing=Math.max(0,drop-(9-i)*.034);
        const angle=.12+1.45*(1-Math.exp(-swing*2.05)*Math.cos(swing*5.1))+.016*Math.sin(t*1.8-i*.16);
        const dx=Math.cos(angle)*8.3,dy=Math.sin(angle)*8.3;
        link(x+dx*.5,y+dy*.5,angle+(i%2?.21:-.14),i%2?'#929fa8':'#cdb487',5.5);
        x+=dx;y+=dy;
      }
      circle(x,y,6.7,null,'#322f2f',4.8);
      circle(x,y,6.7,null,'#d9ae6f',2.4);
    }else if(id==='brood'){
      ctx.translate(-94,-140);
      const release=1-Math.exp(-Math.max(0,t-.55)*.34),water=2.2*Math.sin(t*1.55);
      // 引水槽嵌在门侧，水从缺口落下，纸灯从淤泥里脱出后随水流漂行。
      for(const x of [-47,77]){
        poly([x-4,6,x+15,6,x-4,24],'#34413c','#192c28',1.3);
        circle(x-1,16,1.6,'#a39876');
      }
      shape(()=>{ctx.moveTo(-71,-32);ctx.lineTo(-64,-32);ctx.quadraticCurveTo(-57,-32,-57,-24);},null,'#586959',5);
      line([-57,-24,-57,-15,-56,-9],1.8,'#a9d3bd');
      poly([-70,-5,-52,-13,109,-13,118,-7,109,10,-61,10],'#324b46','#182b29',2.2);
      poly([-67,-5,-51,-10,106,-10,99,-4,-60,0],'#729d85');
      for(let i=0;i<(lowFx?3:6);i++){
        const flow=(t*18+i*29)%142;
        line([-53+flow,-5+Math.sin(i+t)*1.2,-45+flow,-5+Math.sin(i+t+.7)*1.2],1.6,'#b9dbba');
      }
      shape(()=>{ctx.moveTo(97,-5);ctx.quadraticCurveTo(108,1,105+water,18);ctx.quadraticCurveTo(104+water,35,109,46);},null,'#7fafa0',3);
      drawChannelNet(lineIndex,age,t);
      const boat=-47+release*137;
      ctx.save();ctx.translate(boat,-9+water*.55);ctx.rotate((1-release)*.25+Math.sin(t*1.55)*.07);
      // 半圈转动时先见窄边，随后露出纸灯背面的竹骨。
      const turn=Math.cos(release*Math.PI);
      ctx.scale(.40+.60*Math.abs(turn),1);
      shape(()=>{ctx.moveTo(-8,-19);ctx.quadraticCurveTo(-5,-34,3,-31);ctx.quadraticCurveTo(9,-28,9,-20);},null,'#b6a776',1.7);
      poly([-17,-19,-8,-23,12,-22,16,-17,11,-2,-8,0,-15,-6],'#d1caa1','#504e3c',1.8);
      poly([2,-21,13,-20,16,-16,10,-3,2,-2],lineIndex>=2?'#a9e3a8':'#8da98c');
      line([-16,-17,-4,-14,15,-17],1.8,'#786d4e');
      line([-4,-14,-3,-2],1.4,'#857d58');
      if(lineIndex>=2){ctx.globalAlpha=clamp(age*1.5,0,1)*.85;oval(4,-10,4.5,6,'#cff5b3');}
      ctx.restore();
      if(lineIndex>=2){
        ctx.save();ctx.globalAlpha=clamp(age*1.5,0,1);
        oval(boat+2,-3,10+water,1.7,'#afe7a9');ctx.restore();
      }
    }else if(id==='ramparts'){
      drawBridgeReply(lineIndex,age,t);
      ctx.translate(-47,-173);
      const lift=pageMotion(lineIndex,1,age,1.4);
      line([0,61,0,-54],4.4,'#776249',OL);
      for(const y of [50,59]){box(-5,y,10,2.3,'#ad9268');circle(3,y+1,.9,'#45372a');}
      circle(0,-57,5.2,'#c3a069',OL,1.6);
      const top=21-70*lift,sway=Math.sin(t*2+.4);
      line([4,37,4,-50,7,top],1.1,'#c4af7e');
      ctx.save();ctx.translate(6,top);
      const spread=23+lift*25+3*sway,fold=10-7*lift;
      shape(()=>{ctx.moveTo(0,0);ctx.bezierCurveTo(12,-5,21,9,spread,fold+sway*4);
        ctx.lineTo(spread-11,fold+9);ctx.lineTo(spread+2,fold+17+sway*4);
        ctx.quadraticCurveTo(24,fold+22,0,19);ctx.closePath();},'#a3494a','#4a3030',1.8);
      shape(()=>{ctx.moveTo(1,2);ctx.quadraticCurveTo(12,-2,23,5);},null,'#e3a077',1.6);
      circle(9,10,3,'#e6bf85');
      ctx.restore();
      // 纸条仍系在绳结上，只随风翘起一个角。
      link(3,36,-.5,'#c5a06b',4.2);
      poly([4,37,22,36+sway,30,45+sway*2,9,50],'#e3cea0','#775e46',1.2);
      line([11,42,21,40+sway],1.1,'#79664f');
    }else if(id==='standard'){
      const calm=1-pageMotion(lineIndex,4,age,1.6);
      const breeze=calm*(.72+.28*Math.sin(t*2.15));
      ctx.save();ctx.translate(-83,-218);
      line([-12,-4,59,-4],4.5,'#816853',OL);
      const point=(u,v)=>[u*47+breeze*(v*v*25+Math.sin(v*5-t*2)*v*6),v*74+u*v*4+breeze*Math.sin(u*4+v*3-t*2)*v*5];
      const cloth=[];for(let i=0;i<=6;i++)cloth.push(...point(0,i/6));
      for(let i=1;i<=8;i++)cloth.push(...point(i/8,i%2?.95:1));
      for(let i=5;i>=0;i--)cloth.push(...point(1,i/6));
      poly(cloth,'#743e53','#352737',1.9);
      for(const u of [.21,.60]){const seam=[];for(let i=0;i<=6;i++)seam.push(...point(u,i/6));line(seam,2.6,'#98596b');}
      for(const u of [.12,.87]){const [x,y]=point(u,0);link(x,y-3,-1.35,'#bd987c',4);}
      ['#b0bb9b','#e2b162','#95b5c8'].forEach((door,i)=>{
        const [x,y]=point(.18+i*.32,.77);stitchHouse(x,y,1,door);
      });
      drawOpenDoorStitch(lineIndex,age,t);
      ctx.restore();
      ctx.translate(p.x+p.w/2-cam-gate-8,p.y+p.h-viewY-ground-20);
      const tail=-16-13*breeze,edge=5-15*breeze;
      poly([0,-2,tail*.55,edge-5,tail,edge-4,tail+1,edge+7,tail*.48,edge+4,0,2],'#945267','#463044',1.2);
      stitchHouse(tail+5,edge,.56,'#e2b162');
    }
    ctx.restore();
  }
  // 过场的上下黑边、首领倒下后的「安息」字样、最终钟声里越来越亮的晨光、闪白
