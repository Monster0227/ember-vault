  function qpt(x0,y0,cx,cy,x1,y1,t){const u=1-t;return[u*u*x0+2*u*t*cx+t*t*x1,u*u*y0+2*u*t*cy+t*t*y1];}
  function ribbon(x0,y0,cx,cy,x1,y1,w0,w1,fill,stroke,n){n=n||10;const A=[],B=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t,q=qpt(x0,y0,cx,cy,x1,y1,t),dx=2*u*(cx-x0)+2*t*(x1-cx),dy=2*u*(cy-y0)+2*t*(y1-cy),d=Math.hypot(dx,dy)||1,w=(w0+(w1-w0)*t)/2;A.push(q[0]-dy/d*w,q[1]+dx/d*w);B.unshift(q[0]+dy/d*w,q[1]-dx/d*w);}poly(A.concat(B),fill,stroke,1.6);}
  // 两节手臂的关节位置（肩 → 手）
  function ik(sx,sy,tx,ty,l1,l2,bend){const dx=tx-sx,dy=ty-sy,d=Math.max(1,Math.min(l1+l2-.01,Math.hypot(dx,dy))),a=Math.atan2(dy,dx),b=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1))*(bend||1);return[sx+Math.cos(a-b)*l1,sy+Math.sin(a-b)*l1];}
  function link(x,y,ang,c,rx){ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.strokeStyle=OL;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,rx||4.2,(rx||4.2)*.62,0,0,TAU);ctx.stroke();ctx.strokeStyle=c;ctx.lineWidth=2.2;ctx.stroke();ctx.restore();}
  function padlock(P,broken,s){ctx.save();ctx.scale(s||1,s||1);const sh=broken?()=>ctx.arc(0,4,8,Math.PI,Math.PI*1.55):()=>ctx.arc(0,4,8,Math.PI,0);shape(sh,null,OL,6);shape(sh,null,P.brass,3.4);if(broken){ctx.translate(-6,14);ctx.rotate(.5);ctx.translate(6,-14);}
    shape(()=>{ctx.moveTo(-13,4);ctx.lineTo(13,4);ctx.lineTo(14,26);ctx.quadraticCurveTo(0,32,-14,26);ctx.closePath();},lg(-13,4,13,30,P.brassHi,P.brass,P.brassDark),OL,2.4);circle(0,13,3,OL);poly([-1.6,14,1.6,14,2.4,22,-2.4,22],OL);line([-11,8,11,8],1.2,'rgba(255,240,200,.45)');ctx.restore();}
  const LOCK={shell:'#8a744c',shellHi:'#d0ae6a',shellDark:'#4e3f28',band:'#5f4d31',iron:'#56606b',ironHi:'#909ca8',ironDark:'#2a3139',hide:'#3d3532',hideDark:'#27211f',brass:'#c99a4e',brassHi:'#f2d08a',brassDark:'#7a5a2a',glow:'#ffb04a',core:'#ff8a3a',claw:'#ddd4c0',chain:'#6f7a84',thread:'#2fa39b'};
  const BROOD={glass:'#1f4a33',glassHi:'#7fc89a',frame:'#3a4636',frameHi:'#7d9670',frameDark:'#1f281d',rust:'#7a5232',flame:'#9be36a',flameHi:'#f0ffd0',flameMid:'#c8f08a',pupil:'#14200f',tent:'#2b3b2c',tentHi:'#4f6a47',slime:'#86c060',weed:'#3f6f2f',barn:'#a8b48a',lamp:'#c8b070',lampLit:'#d8ff9a'};
  const STD={bone:'#ddd3bc',boneDark:'#9d927c',cloak:'#4b3462',cloakDark:'#2b1d3b',armor:'#706a7c',armorHi:'#aaa3b6',armorDark:'#3f3a4a',gold:'#c9a35a',goldHi:'#f0d48a',flag:'#7d3150',flagHi:'#a8506f',flagDark:'#4c1a30',pole:'#5d4630',spear:'#dfe4e6',spirit:'#c58bff',eye:'#e6ccff',socket:'#140c1c'};
  const WARDEN={bronze:'#a7803f',bronzeHi:'#ecc87e',bronzeDark:'#5f4321',iron:'#4b5059',ironHi:'#808894',ironDark:'#2a2d33',cape:'#3c1b20',capeDark:'#230e12',slit:'#0b0705',glow:'#ffb04a',soul:'#8be1ce',soulHi:'#effff9',chain:'#7c828a',leather:'#3b2a20',haft:'#4a3626',glass:'#203232'};
  const BOSS_PAL={lock:LOCK,brood:BROOD,standard:STD,warden:WARDEN};[LOCK,BROOD,STD,WARDEN].forEach(o=>Object.keys(o).forEach(k=>{FLASH[k]='#fff2df';}));
  const BOSS_CHUNKS={lock:[LOCK.shell,LOCK.brass,LOCK.iron,LOCK.hide],brood:[BROOD.frame,BROOD.glass,BROOD.tent,BROOD.flame],standard:[STD.bone,STD.armor,STD.flag,STD.cloak],warden:[WARDEN.bronze,WARDEN.iron,WARDEN.cape,WARDEN.soul]};
  // 守锁兽：四足的兽，锁只是项圈上的一小枚。砸地时人立，冲撞时伏低，甩链时身子不动、锁头沿弧线抡出去。
  function drawLock(e,P){const t=time+e.seed,m=e.move,w=e.wind>0?1-e.wind/(e.wt||.5):0,run=m==='charge'&&e.act>0;
    const tellSlam=m==='slam'&&e.wind>0,down=m==='slam'&&e.rec>0,tellCharge=m==='charge'&&e.wind>0;
    const sink=tellCharge?11*w:(run?4:0),rear=tellSlam?-.78*w:(e.roar?-.2:0),pitch=down?.48:0,wag=Math.sin(t*(run?6:2.1))*9;
    ctx.save();ctx.translate(0,sink);ctx.rotate(rear+pitch);
    ribbon(-44,-32,-70,-14+wag,-96,-30+wag,8,2.4,P.hide,OL,7);
    const leg=(x,ph,near,hip)=>{const lift=Math.max(0,Math.sin((e.walk||0)*(run?2:.75)+ph))*(run?15:5),reach=(down&&x>0?26:run?9:3),kx=x+5,ky=hip*.5-lift*.2,fx=x+reach,fy=-lift-sink;
      line([x,hip,kx,ky],near?9:7,near?P.hide:P.hideDark,OL);line([kx,ky,fx,fy],near?7:5.5,P.hideDark,OL);
      poly([fx-3,fy,fx+16,fy-1,fx+14,fy+5,fx-2,fy+5],P.claw,OL,1);for(let i=0;i<3;i++)poly([fx+1+i*4.2,fy,fx+4+i*4.2,fy-6,fx+8+i*4.2,fy],P.claw,OL,.6);};
    leg(-36,.2,false,-28);leg(19,2.5,false,-26);
    shape(()=>{ctx.moveTo(-46,-22);ctx.quadraticCurveTo(-56,-50,-22,-58);ctx.quadraticCurveTo(10,-70,38,-52);ctx.quadraticCurveTo(50,-40,40,-18);ctx.quadraticCurveTo(12,-6,-18,-12);ctx.quadraticCurveTo(-38,-14,-46,-22);ctx.closePath();},lg(-30,-62,18,-10,P.shellHi,P.shell,P.shellDark),OL,2.5);
    shape(()=>{ctx.moveTo(-26,-18);ctx.quadraticCurveTo(6,-6,32,-20);ctx.quadraticCurveTo(8,-4,-24,-14);ctx.closePath();},P.hide,OL,1.1);
    // Three overlapping casts sit on a leather backing. Their lips slide when it braces to charge.
    for(let i=0;i<3;i++){
      const x=-45+i*23,top=-48-6*i,fold=(tellCharge?w:run?.7:0)*i*1.6;
      poly([x,top+7,x+7,top-6,x+23,top-10,x+29,top+4+fold,x+25,-28+fold,x+14,-20+fold,x+5,-28],
        lg(x,top-9,x+18,-22,P.shellHi,P.shell,P.shellDark),OL,1.6);
      line([x+2,top+7,x+8,top-4,x+21,top-8],1.6,P.brassHi);
      line([x+7,-30,x+14,-24,x+24,-31],2,P.band);circle(x+9,-33,2.6,P.ironDark,P.brass,1.1);
    }
    for(let i=0;i<4;i++)poly([i*8,-59,6+i*8,-70-i,11+i*8,-61],P.ironDark,OL,1);
    poly([21,-59,32,-60,44,-35,40,-24,32,-29],lg(23,-61,43,-27,P.ironHi,P.ironDark),OL,1.7);
    circle(32,-49,3,P.brass,P.ironDark,1);line([36,-32,39,-25],2.5,P.chain,OL);
    ctx.save();ctx.translate(39,-23);ctx.rotate(.18+Math.sin(t*2.6)*.12-(run?.34:0));padlock(P,!!e.rage,.67);ctx.restore();
    const neck=tellSlam?-6:0;line([30,-46,48,-60+neck],11,P.hide,OL);
    ctx.save();ctx.translate(52,-66+neck);ctx.rotate(run?.55:(tellCharge?.4*w:(tellSlam?-.5*w:(e.stun?.5:Math.sin(t*1.4)*.05))));
    poly([0,-2,-16,-28,10,-8],P.hideDark,OL,1.2);
    shape(()=>{ctx.moveTo(-16,-2);ctx.quadraticCurveTo(-8,-20,16,-14);ctx.quadraticCurveTo(30,-6,26,8);ctx.quadraticCurveTo(6,16,-14,10);ctx.closePath();},lg(-6,-16,14,10,P.hide,P.hideDark),OL,2.1);
    shape(()=>{ctx.moveTo(8,0);ctx.lineTo(34,-2);ctx.lineTo(36,8);ctx.lineTo(6,9);ctx.closePath();},P.shell,OL,1.5);
    poly([-14,-5,-16,-15,-4,-20,11,-18,19,-10,9,-7,1,-10,-5,-4],lg(-9,-19,16,-5,P.ironHi,P.iron,P.ironDark),OL,1.4);
    line([-13,-14,-4,-18,8,-16],1.1,P.brass);circle(-10,-10,1.5,P.brassHi);
    shape(()=>{ctx.moveTo(20,6);ctx.bezierCurveTo(26,8,32,0,32,-8);ctx.bezierCurveTo(38,5,29,15,21,12);ctx.closePath();},lg(22,-7,35,13,P.claw,P.ironHi),OL,1.3);
    circle(4,-2,3.3,'#140e0a');circle(5.1,-3.2,1.25,(e.rage||e.roar||w>.15)?P.glow:'#ffe7b8');
    const open=!!(e.roar||e.stun||(tellSlam&&w>.3)||tellCharge||run);
    if(open){shape(()=>{ctx.moveTo(12,4);ctx.lineTo(32,3);ctx.lineTo(30,13);ctx.lineTo(10,11);ctx.closePath();},'#24160f',OL,1.1);for(let i=0;i<4;i++)poly([15+i*4,4,16.4+i*4,9,19+i*4,4],'#f4efe6',OL,.5);}
    else line([14,5,30,4],1.4,'#24160f');
    ctx.restore();
    leg(-25,1.2,true,-26);leg(26,3.4,true,-22);
    poly([18,-39,27,-45,37,-39,36,-29,27,-22,18,-28],lg(18,-44,34,-23,P.shellHi,P.shellDark),OL,1.6);
    circle(27,-34,5.4,P.ironDark,P.brass,1.4);circle(27,-34,2,P.brassHi);
    if(tellCharge){ctx.globalAlpha=.5;line([22,2,-6,7],2,'#e7eef2');line([10,4,-18,9],1.6,'#e7eef2');ctx.globalAlpha=1;}
    if(e.stun)for(let i=0;i<3;i++)sparkle2(16+Math.cos(t*4+i)*14,-74,3.4,'#ffe08a');
    ctx.restore();
    if(m==='lash'){const k=e.wind>0?0:(e.act>0&&e.at?1-e.act/e.at:1),th=-2.5+2.7*(1-Math.pow(1-k,2)),hx=80+Math.cos(th)*190,hy=Math.min(-14,-30+Math.sin(th)*190),sx=34,sy=-40;
      for(let i=1;i<=11;i++){const u=i/11;link(sx+(hx-sx)*u,sy+(hy-sy)*u-Math.sin(u*Math.PI)*(e.wind>0?22:5),th+(i%2?0:1.15),P.chain,3.3);}
      ctx.save();ctx.translate(hx,hy);ctx.rotate(th+.5);ctx.scale(.72,.72);padlock(P,false,1);ctx.restore();}}
  // 溺灯：从污水里浮起的巨灯。玻璃灯室里一团绿火，火里有一道竖瞳；灯身缠着锈链、空灯罩和水草，触须垂进水里
  function drawBrood(e,P){const t=time+e.seed,m=e.move,w=e.wind>0?1-e.wind/e.wt:0,a=e.act>0&&e.at?1-e.act/e.at:0,bob=Math.sin(t*1.7)*5,open=m==='spit'?(e.wind>0?w:e.rec>0&&e.rt?e.rec/e.rt:0):0,coil=m==='sweep'&&e.wind>0?w:0,lash=m==='sweep'&&e.act>0?Math.sin(a*Math.PI):0,swell=1+open*.45+(e.rage?.12:0)+(e.roar?.25:0),cy=-86+bob;
    const tent=(i,near)=>{const x0=-26+i*17,sw=Math.sin(t*2.1+i*1.7)*10,dir=x0>=0?1:-1;let tx=x0*1.9+sw-coil*16*dir,ty=-2-coil*40,cx=x0*1.2+sw*.6,cyy=cy+72-coil*24;
      if(near&&lash>0){
        if(i>=2){
          const sweep=lash*(i===3?1:.83);
          tx+=sweep*(i===3?148:110);ty-=sweep*(i===3?2:11);
          cx+=sweep*(i===3?60:32);cyy-=sweep*(i===3?62:12);
        }else{tx-=lash*(22-i*7);cx-=lash*15;cyy+=lash*12;}
      }
      ribbon(x0,cy+30,cx,cyy,tx,ty,near?15:12,3,near?P.tentHi:P.tent,OL,14);
      if(near){
        const ridge=[];
        for(let k=0;k<=6;k++){const q=qpt(x0,cy+30,cx,cyy,tx,ty,k/6);ridge.push(q[0]-1,q[1]);}
        line(ridge,1.15,P.glassHi);
        for(let k=2;k<8;k++){const q=qpt(x0,cy+30,cx,cyy,tx,ty,k/8),r=2.35-k*.13;
          circle(q[0]+2,q[1],r,P.barn,OL,.65);circle(q[0]+2,q[1],r*.48,P.tent);}
        if(i===0){const q=qpt(x0,cy+30,cx,cyy,tx,ty,.66);
          ctx.save();ctx.translate(q[0],q[1]);ctx.rotate(Math.sin(t*1.5+i)*.3);
          poly([-4,0,3,0,4,5,1,9,-3,7],P.lamp,OL,1);ctx.restore();}
      }};
    for(let i=0;i<4;i++)tent(i,false);
    [-16,20].forEach((x,j)=>{const sw=Math.sin(t*1.4+j*2)*8;for(let k=0;k<9;k++){const u=k/8;link(x+sw*u*u,cy+46+u*(-cy-50),k%2?0:Math.PI/2,P.rust,2.6);}});   // 灯底垂下的两根锈链
    ctx.save();ctx.translate(0,cy);ctx.rotate(-open*.06+(e.roar?Math.sin(t*30)*.02:0));
    // Empty lamps hang from hinged gills. The shutters flare just before a volley.
    const flare=open+coil*.45+(m==='moths'&&e.wind>0?w*.8:0);
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);ctx.translate(31,-31);
      ctx.rotate(-.08-.52*flare+Math.sin(t*1.8+side)*.045);
      shape(()=>{ctx.moveTo(-2,7);ctx.quadraticCurveTo(13,-15,34,-12);ctx.lineTo(30,-5);
        ctx.quadraticCurveTo(16,-3,11,13);ctx.lineTo(2,20);ctx.closePath();},lg(0,-13,25,15,P.frameHi,P.frame,P.frameDark),OL,2);
      line([4,5,16,-7,30,-10],1.3,P.rust);circle(3,8,3.5,P.rust,OL,1);
      ctx.translate(28,-8);ctx.rotate(.12+.28*flare+Math.sin(t*1.65+side)*.11);
      line([0,0,1,18,0,24],1.6,P.frameHi,OL);
      shape(()=>{ctx.moveTo(0,18);ctx.bezierCurveTo(13,22,11,44,1,49);ctx.bezierCurveTo(-10,42,-10,25,0,18);},lg(-8,21,8,43,P.glass,P.glassHi,P.glass),OL,1.5);
      line([0,20,-3,30,0,46,3,31,0,20],1.15,P.frameHi);
      circle(0,34,flare>.3?3.6:2.1,flare>.3?P.flameHi:P.lamp);ctx.restore();
    }
    shape(()=>{ctx.moveTo(-38,28);ctx.lineTo(38,28);ctx.lineTo(26,44);ctx.quadraticCurveTo(0,50,-26,44);ctx.closePath();},lg(0,28,0,48,P.frame,P.frameDark),OL,2.4);
    line([-20,32,-16,44],2,P.rust);line([12,31,10,45],2,P.rust);[[-18,48],[4,51],[20,47]].forEach((q,i)=>shape(()=>{ctx.moveTo(q[0]-3,q[1]-4);ctx.quadraticCurveTo(q[0],q[1]+6+Math.sin(t*2+i)*2,q[0]+3,q[1]-4);},P.slime));
    const gw=38,glass=()=>{ctx.moveTo(-gw,30);ctx.quadraticCurveTo(-gw-7,-2,-gw+2,-34);ctx.lineTo(gw-2,-34);ctx.quadraticCurveTo(gw+7,-2,gw,30);ctx.closePath();};
    shape(glass,lg(-gw,0,gw,0,P.glass,P.glassHi,P.glass));
    ctx.save();ctx.beginPath();glass();ctx.clip();circle(0,4,46*swell,rg(0,4,46*swell,'rgba(230,255,170,.55)','rgba(155,227,106,.25)','rgba(80,140,60,0)'));
    const fh=34*swell,fy=24;[[1,P.flame],[.68,P.flameMid],[.38,P.flameHi]].forEach(q=>{const k=q[0],top=fy-fh*k*1.3+Math.sin(t*9+k*3)*2;shape(()=>{ctx.moveTo(0,top);ctx.bezierCurveTo(16*k*swell,fy-fh*k*.6,14*k*swell,fy,0,fy+2);ctx.bezierCurveTo(-14*k*swell,fy,-16*k*swell,fy-fh*k*.6,0,top);},q[1]);});
    shape(()=>ctx.ellipse(5+open*3,2,4.6*(1-open*.3),11-open*3,0,0,TAU),P.pupil);circle(6.5+open*3,-2,1.2,'rgba(255,255,255,.6)');
    shape(()=>{ctx.moveTo(-26,-28);ctx.quadraticCurveTo(-34,0,-28,26);ctx.lineTo(-22,26);ctx.quadraticCurveTo(-28,0,-20,-28);ctx.closePath();},'rgba(255,255,255,.16)');
    if(e.rage)shape(()=>{ctx.moveTo(-30,-20);ctx.lineTo(-18,-8);ctx.lineTo(-24,6);ctx.lineTo(-14,18);ctx.moveTo(-18,-8);ctx.lineTo(-6,-14);ctx.moveTo(22,-26);ctx.lineTo(14,-12);ctx.lineTo(26,2);},null,'rgba(235,255,225,.85)',1.4);
    ctx.restore();shape(glass,null,OL,2.6);
    [-gw+2,-13,13,gw-2].forEach((x,i)=>{const bulge=i===0?-6:i===3?6:0,b=()=>{ctx.moveTo(x,-34);ctx.quadraticCurveTo(x+bulge,-2,x*.98,30);};shape(b,null,OL,6);shape(b,null,P.frame,3.4);});
    if(open>0){ctx.save();ctx.translate(13,-2);ctx.scale(1-open*.85,1);shape(()=>ctx.rect(0,-30,-26,58),'rgba(36,82,56,.85)',OL,2);shape(()=>ctx.rect(-4,-26,-18,50),null,P.frameHi,1.4);ctx.restore();}
    shape(()=>ctx.rect(-gw-4,-38,2*gw+8,6),lg(0,-38,0,-32,P.frameHi,P.frame),OL,2);shape(()=>ctx.rect(-gw-2,26,2*gw+4,5),P.frame,OL,2);
    shape(()=>{ctx.moveTo(-46,-36);ctx.lineTo(46,-36);ctx.quadraticCurveTo(32,-44,28,-56);ctx.lineTo(-28,-56);ctx.quadraticCurveTo(-32,-44,-46,-36);ctx.closePath();},lg(0,-56,0,-36,P.frameHi,P.frame,P.frameDark),OL,2.6);
    for(const side of [-1,1]){
      shape(()=>{ctx.moveTo(side*29,-54);ctx.quadraticCurveTo(side*14,-66,0,-57);
        ctx.quadraticCurveTo(side*10,-51,side*14,-39);ctx.lineTo(side*38,-38);ctx.closePath();},lg(0,-61,side*31,-38,P.glassHi,P.glass,P.frame),OL,1.2);
      line([side*11,-57,side*20,-47,side*23,-40],1.2,P.frameHi);
    }
    line([-26,-52,26,-52],1.4,'rgba(200,230,180,.35)');shape(()=>ctx.rect(-7,-64,14,8),P.frame,OL,1.8);circle(0,-70,6,null,OL,4.4);circle(0,-70,6,null,P.frameHi,2.4);for(let i=1;i<4;i++)link(Math.sin(t+i)*2,-74-i*7,i%2?0:Math.PI/2,P.frameHi,2.8);
    for(let i=0;i<6;i++){const x=-40+i*16,len=22+(i*13)%20,sw=Math.sin(t*1.3+i)*3;ctx.strokeStyle=P.weed;ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(x,-37);ctx.quadraticCurveTo(x+sw,-37+len*.6,x+sw*1.6,-37+len);ctx.stroke();}
    [[-34,22],[-30,-24],[32,14],[36,-18],[-12,40]].forEach(q=>{circle(q[0],q[1],2.6,P.barn,OL,1);circle(q[0],q[1],1,'#4a5440');});
    const lit=e.rage||(m==='moths'&&e.wind>0);[[-47,4,-.5],[43,-18,.6]].forEach(q=>{ctx.save();ctx.translate(q[0],q[1]);ctx.rotate(q[2]);shape(()=>ctx.rect(-5,-7,10,14),lit?P.lampLit:'#3a4a34',OL,1.4);shape(()=>{ctx.moveTo(-7,-7);ctx.lineTo(7,-7);ctx.lineTo(3,-12);ctx.lineTo(-3,-12);ctx.closePath();},P.lamp,OL,1.2);ctx.restore();});
    ctx.restore();for(let i=0;i<4;i++)tent(i,true);}
  // 无名旗手：瘦长的骸骨骑士，残破的胸甲下露出肋骨，半边头盔碎了，双手握着挂旗的长枪
  function drawStandard(e,P){const t=time+e.seed,m=e.move,w=e.wind>0?1-e.wind/e.wt:0,a=e.act>0&&e.at?1-e.act/e.at:0,ph=e.walk*.75,s=Math.sin(ph),c=Math.cos(ph);
    let th=.14,hx=12,hy=-64,lean=0,crouch=0,tuck=0;
    if(m==='thrust'){if(e.wind>0){th=1.5;hx=-12-10*w;hy=-60;lean=-.14*w;}else if(e.act>0){th=1.5;hx=26;hy=-60;lean=.22;}else{th=1.3;hx=16;lean=.08;}}
    else if(m==='plant'){if(e.wind>0){th=-.04;hx=4;hy=-104-12*w;lean=-.08;}else{th=.08;hx=30;hy=-50;lean=.2;crouch=6;}}
    else if(m==='gust'){if(e.wind>0){th=-1.15*w;hx=-2;hy=-82;lean=-.12*w;}else{th=1.3;hx=20;hy=-72;lean=.16;}}
    else if(m==='sweep'){if(e.wind>0){th=.1-.7*w;hx=0;hy=-68;}else if(e.act>0){th=-.6+2.1*a;hx=18;hy=-64;lean=.16;}else{th=1.45;hx=18;hy=-62;}}
    else if(m==='leap'){if(e.wind>0){crouch=14*w;th=.3;hy=-60+14*w;}else{th=Math.PI-.3;hx=14;hy=-46;crouch=4;tuck=1;}}
    if(e.roar){th=-.05;hx=4;hy=-112;lean=-.12;}
    const hipY=-50+crouch+(tuck?0:-Math.abs(s)*1.5),dxp=Math.sin(th),dyp=-Math.cos(th),gx=hx,gy=hy+crouch*.5,bx=gx-dxp*46,by=gy-dyp*46,tx=gx+dxp*112,ty=gy+dyp*112,sh=(x,y)=>[x*Math.cos(lean)-y*Math.sin(lean),hipY+x*Math.sin(lean)+y*Math.cos(lean)];
    // 披风
    const cs=Math.sin(t*1.6)*4+s*3,S0=sh(-10,-40),S1=sh(6,-40);poly([S0[0],S0[1],S1[0],S1[1],4+cs,-14,-6+cs,-6,-14+cs,-14,-22+cs,-4,-30+cs,-12,-34+cs*.6,-30],P.cloakDark,OL,2);
    const legDraw=(x,sg,near)=>{const J=tuck?joint(x,hipY,.9,-1.6,21,21):joint(x,hipY,sg*s*.42,-.1-Math.max(0,sg*c)*.7,21,21);line([x,hipY,J[0],J[1]],near?7.4:6.6,near?P.armor:P.armorDark,OL);line([J[0],J[1],J[2],J[3]],4,near?P.bone:P.boneDark,OL);shape(()=>ctx.rect(J[0]-4,J[1]+3,8,11),near?P.armorHi:P.armor,OL,1.4);poly([J[2]-5,J[3]-4,J[2]+6,J[3]-4,J[2]+10,J[3]+.5,J[2]-5,J[3]+.5],near?P.armorDark:P.ironDark||P.armorDark,OL,1.3);circle(J[0],J[1],3.6,near?P.armorHi:P.armor,OL,1.2);};
    legDraw(-4,-1,false);
    const far=sh(-8,-38),near=sh(8,-38),h2x=gx-dxp*20,h2y=gy-dyp*20,E1=ik(far[0],far[1],h2x,h2y,16,16,-1);line([far[0],far[1],E1[0],E1[1],h2x,h2y],5,P.armorDark,OL);
    // 旗：挂在枪头下的横杆上，随风摆动（二阶段燃起灵火）
    {const g=Math.min(1,Math.abs(Math.sin(th))),fdx=-Math.cos(th)*(1-g),fdy=g,fn=Math.hypot(fdx,fdy)||1,fx=fdx/fn,fy=fdy/fn,A=[gx+dxp*104,gy+dyp*104],B=[gx+dxp*54,gy+dyp*54],pts=[];
      for(let i=0;i<=4;i++){const u=i/4;pts.push(A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u);}
      for(let i=4;i>=0;i--){const u=i/4,ln=58+Math.sin(t*5+i*.9)*4-(i%2)*7,wv=Math.sin(t*4+i*.8)*4;pts.push(A[0]+(B[0]-A[0])*u+fx*ln+dxp*wv,A[1]+(B[1]-A[1])*u+fy*ln+dyp*wv);}
      poly(pts,lg(A[0],A[1],A[0]+fx*58,A[1]+fy*58,P.flagHi,P.flag,P.flagDark),OL,2);line([A[0],A[1],B[0],B[1]],3,P.gold,OL);
      const fly=26+Math.sin(t*4)*3;
      line([A[0]+fx*6,A[1]+fy*6,A[0]+fx*fly+dxp*2,A[1]+fy*fly+dyp*2,pts[18],pts[19]],1.5,P.gold);
      // The narrow swallowtail trails the broken hem, following the pole through its sweep.
      const tipX=pts[18],tipY=pts[19],drift=Math.sin(t*4.3+th)*5;
      poly([tipX-dxp*6,tipY-dyp*6,tipX+fx*21+dxp*drift,tipY+fy*21+dyp*drift,
        tipX+fx*11-dxp*4,tipY+fy*11-dyp*4,tipX+fx*16-dxp*9,tipY+fy*16-dyp*9,tipX-dxp*11,tipY-dyp*11],P.flag,OL,1);
      const mx=(A[0]+B[0])/2+fx*28,my=(A[1]+B[1])/2+fy*28;
      ctx.save();ctx.transform(fx,fy,-dxp,-dyp,mx,my);
      poly([-26,-23,-14,-18,25,-9,9,-16],P.flagDark);
      poly([-25,-6,8,2,24,9,-9,3],P.flagHi);
      // The old city gate is woven into the banner and turns with its hoist.
      poly([-11,7,-11,-6,-8,-6,-8,-9,-5,-9,-5,-5,5,-5,5,-9,8,-9,8,-6,11,-6,11,7,3,7,3,0,0,-2,-3,0,-3,7],P.goldHi,P.flagDark,.9);
      line([-11,9,11,9],1.3,P.gold);ctx.restore();
      if(e.rage)for(let i=0;i<5;i++){const k=pts.length-2-i*2;if(k>=10){ctx.globalAlpha=.75;fl(pts[k],pts[k+1]+2,.55+.15*Math.sin(t*8+i),['#7a3aa8','#c58bff','#f4e6ff']);ctx.globalAlpha=1;}}}
    // 旗杆和枪头
    line([bx,by,tx,ty],4,P.pole,OL);ctx.save();ctx.translate(tx,ty);ctx.rotate(th);poly([-3,0,3,0,5,-12,0,-26,-5,-12],lg(-5,0,5,0,'#ffffff',P.spear,'#8a96a0'),OL,1.6);shape(()=>ctx.rect(-8,-2,16,4),P.gold,OL,1.4);ctx.restore();
    // 身体
    ctx.save();ctx.translate(0,hipY);ctx.rotate(lean);
    shape(()=>{ctx.moveTo(-12,-2);ctx.lineTo(12,-2);ctx.lineTo(15,-38);ctx.lineTo(-15,-38);ctx.closePath();},lg(-15,0,15,0,P.armorDark,P.armor,P.armorHi),OL,2.2);
    shape(()=>{ctx.moveTo(4,-34);ctx.lineTo(10,-26);ctx.lineTo(6,-18);ctx.lineTo(12,-8);ctx.lineTo(14,-34);ctx.closePath();},P.socket,OL,1.2);for(let i=0;i<3;i++)line([6,-30+i*7,13,-32+i*7],1.6,P.bone);
    shape(()=>{ctx.moveTo(-15,-36);ctx.lineTo(-9,-38);ctx.lineTo(13,-6);ctx.lineTo(7,-4);ctx.closePath();},P.flag,OL,1.4);shape(()=>ctx.rect(-13,-5,26,4),P.armorDark,OL,1.4);shape(()=>ctx.rect(-3,-6,6,6),P.gold,OL,1);
    // Split field armour and a torn city surcoat follow the pelvis rather than the spear.
    const hem=Math.sin(t*2.3)*2-tuck*5-lean*24;
    poly([-12,-4,3,-3,6+hem,16,-1+hem,11,-6+hem,23,-12+hem,12],P.flag,OL,1.3);
    line([-9,-2,-8+hem,12],1.3,P.gold);
    for(const side of [-1,1]){ctx.save();ctx.scale(side,1);
      poly([7,-5,14,-6,20,5+side*s*2,15,11+side*s*2,8,6],lg(8,-6,19,10,P.armorHi,P.armorDark),OL,1.2);
      line([10,1,17,3+side*s*2],1,P.gold);ctx.restore();}
    poly([-16,-38,-6,-41,8,-37,15,-39,11,-32,0,-26,-11,-31],lg(-10,-42,9,-28,P.armorHi,P.armorDark),OL,1.4);
    line([-11,-36,0,-30,9,-34],1.4,P.gold);
    poly([-9,-38,9,-38,7,-44,-7,-44],P.armorDark,OL,1.6);
    ctx.save();ctx.translate(2,-54);oval(0,0,9,10,P.bone);ctx.strokeStyle=OL;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,9,10,0,0,TAU);ctx.stroke();
    shape(()=>{ctx.moveTo(-3,7);ctx.lineTo(7,7);ctx.lineTo(6,12);ctx.lineTo(-2,12);ctx.closePath();},P.boneDark,OL,1.4);for(let i=0;i<3;i++)line([-1+i*3,8,-1+i*3,11],.8,OL);
    circle(4,-1,2.8,P.socket);circle(-3,-1,2.4,P.socket);circle(4.4,-1,1.1,P.eye);circle(-2.8,-1,.9,P.eye);
    shape(()=>{ctx.moveTo(-10,2);ctx.quadraticCurveTo(-12,-12,0,-13);ctx.quadraticCurveTo(6,-13,8,-9);ctx.lineTo(3,-6);ctx.lineTo(5,-3);ctx.lineTo(-1,-4);ctx.lineTo(-4,3);ctx.closePath();},lg(0,-13,0,3,P.armorHi,P.armor),OL,1.8);
    poly([-9,-6,-2,-8,9,-7,14,-4,9,-2,7,3,5,-1,-2,-4,-8,3],P.armorDark,OL,1);
    line([-8,-6,-2,-7,9,-6],1.3,P.gold);poly([-9,-2,-5,-1,-5,6,-10,11,-12,6],P.armor,OL,1.2);
    shape(()=>{ctx.moveTo(-4,-12);ctx.bezierCurveTo(-14,-22,-24,-14,-30+Math.sin(t*3)*3,-10);ctx.bezierCurveTo(-22,-10,-14,-8,-8,-8);ctx.closePath();},P.flag,OL,1.4);
    ctx.globalAlpha=.55+.3*Math.sin(t*5);fl(4,-2,.3+(e.rage?.12:0),['#7a3aa8','#c58bff','#f4e6ff']);ctx.globalAlpha=1;ctx.restore();
    ctx.restore();
    legDraw(4,1,true);
    const E2=ik(near[0],near[1],gx,gy,16,16,-1);line([near[0],near[1],E2[0],E2[1]],5.4,P.armor,OL);line([E2[0],E2[1],gx,gy],3.4,P.bone,OL);circle(gx,gy,3.2,P.armorDark,OL,1.2);circle(h2x,h2y,3,P.armorDark,OL,1.2);
    ctx.save();ctx.translate(near[0],near[1]);ctx.rotate(lean);
    poly([-11,2,-9,-6,-1,-11,8,-8,16,-1,12,6,2,9],lg(-9,-10,10,7,P.armorHi,P.armor,P.armorDark),OL,1.6);
    line([-9,-4,-1,-8,8,-5],1.35,P.gold);line([-6,2,3,6,12,3],1.25,P.armorHi);circle(-5,-1,1.6,P.goldHi);ctx.restore();
    if(m==='thrust'&&e.act>0){ctx.save();ctx.globalAlpha=.4;ctx.fillStyle='#f2e6ff';ctx.beginPath();ctx.moveTo(tx,ty-4);ctx.lineTo(tx-90,ty-1);ctx.lineTo(tx-90,ty+1);ctx.lineTo(tx,ty+4);ctx.closePath();ctx.fill();ctx.restore();}}
  // 沉钟典狱长：钟形铜甲、钟形头盔，一手提着装满魂火的灯，一手拎着钟锤
  function drawWarden(e,P){const t=time+e.seed,m=e.move,w=e.wind>0?1-e.wind/e.wt:0,a=e.act>0&&e.at?1-e.act/e.at:0,ph=e.walk*.65,s=Math.sin(ph),c=Math.cos(ph),bob=Math.sin(t*2.2)*.8;
    let ha=1.2,lean=0,lx=-30,ly=-60,lsw=Math.sin(t*1.8)*.25+s*.2;
    if(m==='slam'){if(e.wind>0){ha=1.2-3.55*(1-Math.pow(1-w,2));lean=-.12*w;}else{ha=.42;lean=.16;}}
    else if(m==='toll'){if(e.wind>0){ha=1.2-2.9*w;lean=-.1*w;}else{ha=-1.25;lean=-.04;}}
    else if(m==='lantern'){if(e.wind>0){lx=-16;ly=-118-6*w;lsw=Math.sin(t*6)*.15;}else{lx=26;ly=-88;lsw=.6;}}
    else if(m==='sweep'){if(e.wind>0){lx=-40;ly=-96;lsw=-.9*w;}else if(e.act>0){lx=-30+70*a;ly=-82;lsw=-.6+2*a;}else{lx=32;ly=-78;lsw=.8;}}
    if(e.roar){ha=-1.5;lx=-20;ly=-112;}
    const sx=(x,y)=>[x*Math.cos(lean)-y*Math.sin(lean)+0,x*Math.sin(lean)+y*Math.cos(lean)];
    // 披风
    const cs=Math.sin(t*1.5)*4+s*3;poly([-24,-98+bob,16,-98+bob,14+cs,-4,2+cs,2,-10+cs,-6,-22+cs,2,-36+cs,-4,-48+cs*.6,-34,-40,-80],P.cape,OL,2.4);poly([-24,-98+bob,-10,-98+bob,-30+cs,-4,-48+cs*.6,-34,-40,-80],P.capeDark);line([-24,-98+bob,16,-98+bob],2.4,P.bronzeDark);
    // A riveted bell carriage bears the helmet and pivots with the body during the backswing.
    ctx.save();ctx.translate(0,bob);ctx.rotate(lean);
    for(const side of [-1,1]){ctx.save();ctx.scale(side,1);
      poly([22,-87,29,-91,31,-117,26,-130,18,-137,15,-132,23,-119],lg(18,-134,32,-92,P.ironHi,P.iron,P.ironDark),OL,1.8);
      line([26,-96,28,-116,24,-125],1.5,P.bronze);
      circle(27,-115,3.6,P.ironDark,P.bronze,1.1);ctx.restore();}
    poly([-24,-136,-14,-142,14,-142,23,-136,17,-130,-18,-130],lg(0,-142,0,-130,P.bronzeHi,P.bronzeDark),OL,1.7);
    line([-15,-138,13,-138],1.4,P.ironDark);ctx.restore();
    const legW=(x,sg,near)=>{const J=joint(x,-42,sg*s*.36,-.1-Math.max(0,sg*c)*.55,20,20),col=near?P.iron:P.ironDark;line([x,-42,J[0],J[1],J[2],J[3]],near?11:10,col,OL);circle(J[0],J[1],5.4,near?P.bronze:P.bronzeDark,OL,1.6);poly([J[2]-8,J[3]-8,J[2]+7,J[3]-8,J[2]+13,J[3]-2,J[2]+13,J[3]+.5,J[2]-8.5,J[3]+.5],near?P.ironDark:'#1d2024',OL,1.4);};
    legW(-6,-1,false);
    // 提灯的手（远侧）和魂灯
    const LS=sx(-20,-92+bob),EL=ik(LS[0],LS[1],lx,ly,22,22,1);line([LS[0],LS[1],EL[0],EL[1],lx,ly],7,P.ironDark,OL);circle(lx,ly,4,P.leather,OL,1.4);
    {ctx.save();ctx.translate(lx,ly);ctx.rotate(lsw);for(let i=1;i<=3;i++)link(0,i*5,i%2?0:Math.PI/2,P.chain,2.6);ctx.translate(0,30);
      shape(()=>{ctx.moveTo(-12,-12);ctx.lineTo(12,-12);ctx.lineTo(14,12);ctx.lineTo(-14,12);ctx.closePath();},P.glass,OL,2);
      ctx.save();ctx.beginPath();ctx.rect(-12,-11,24,22);ctx.clip();circle(0,0,16,'rgba(139,225,206,.35)');for(let i=0;i<6;i++){const an=t*(2.4+(m==='lantern'&&e.wind>0?4:0))+i*TAU/6,fx=Math.cos(an)*7,fy=Math.sin(an)*5+2;fl(fx,fy+4,.32,['#2fa39b',P.soul,P.soulHi]);}ctx.restore();
      [-12,-4,4,12].forEach(x=>line([x,-12,x*1.15,12],2,P.bronze,OL));shape(()=>{ctx.moveTo(-15,-12);ctx.lineTo(15,-12);ctx.lineTo(8,-20);ctx.lineTo(-8,-20);ctx.closePath();},lg(0,-20,0,-12,P.bronzeHi,P.bronze),OL,1.8);shape(()=>ctx.rect(-15,12,30,4),P.bronze,OL,1.6);
      if(e.rage)shape(()=>{ctx.moveTo(-8,-8);ctx.lineTo(-2,0);ctx.lineTo(-6,8);},null,'rgba(230,255,250,.9)',1.2);ctx.restore();}
    // 钟形铜甲
    ctx.save();ctx.translate(0,bob);ctx.rotate(lean);
    shape(()=>{ctx.moveTo(-20,-66);ctx.lineTo(20,-66);ctx.quadraticCurveTo(24,-48,33,-36);ctx.quadraticCurveTo(0,-28,-33,-36);ctx.quadraticCurveTo(-24,-48,-20,-66);ctx.closePath();},lg(-33,0,33,0,P.bronzeDark,P.bronze,P.bronzeHi),OL,2.4);
    shape(()=>{ctx.moveTo(-33,-36);ctx.quadraticCurveTo(0,-28,33,-36);},null,P.bronzeHi,2);line([-26,-50,26,-50],1.6,'rgba(70,45,15,.6)');line([-29,-43,29,-43],1.2,'rgba(255,230,170,.35)');
    ctx.save();ctx.translate(16,-46);ctx.rotate(Math.sin(t*2+s)*.2);circle(0,0,5,null,P.ironHi,1.8);for(let i=0;i<4;i++){const kx=-4+i*2.6;line([kx,4,kx,12+i%2*3],1.4,i%2?P.bronzeHi:P.ironHi);}ctx.restore();
    shape(()=>{ctx.moveTo(-22,-64);ctx.lineTo(22,-64);ctx.lineTo(27,-96);ctx.lineTo(-27,-96);ctx.closePath();},lg(-27,0,27,0,P.bronzeDark,P.bronze,P.bronzeHi),OL,2.4);line([0,-94,0,-66],1.6,'rgba(255,230,170,.35)');
    poly([-12,-91,1,-96,14,-89,12,-72,1,-66,-11,-73],P.ironDark,P.bronzeHi,1.5);
    const clapper=Math.sin(t*(m==='toll'?6:2.1))*(m==='toll'?5:1.6);
    ctx.save();ctx.beginPath();ctx.rect(-10,-92,21,21);ctx.clip();
    line([0,-94,clapper,-78],2.6,P.ironHi,OL);circle(clapper,-77,4.3,e.rage?P.glow:P.bronzeHi,P.bronzeDark,1.2);
    ctx.restore();line([-7,-89,-7,-75,0,-71],1.2,P.bronze);
    for(let i=0;i<8;i++)link(-22+i*6.4,-92+i*3.6,i%2?.6:2.2,P.chain,3.4);
    if(e.rage)shape(()=>{ctx.moveTo(-14,-90);ctx.lineTo(-8,-80);ctx.lineTo(-14,-70);ctx.moveTo(12,-86);ctx.lineTo(16,-74);ctx.lineTo(10,-62);ctx.moveTo(-18,-50);ctx.lineTo(-10,-40);},null,'#ff9a50',1.8);
    // 钟形头盔：竖缝里透着火光
    ctx.save();ctx.translate(0,-98);shape(()=>{ctx.moveTo(0,-30);ctx.bezierCurveTo(-13,-30,-14,-12,-15,-4);ctx.quadraticCurveTo(-19,1,-19,4);ctx.lineTo(19,4);ctx.quadraticCurveTo(19,1,15,-4);ctx.bezierCurveTo(14,-12,13,-30,0,-30);},lg(-19,0,19,0,P.bronzeDark,P.bronze,P.bronzeHi),OL,2.4);
    shape(()=>ctx.ellipse(0,4,19,3.4,0,0,TAU),P.bronzeHi,OL,1.6);circle(0,-34,4.6,null,OL,3.6);circle(0,-34,4.6,null,P.bronze,2);
    shape(()=>ctx.rect(4,-24,4.4,20),P.slit);const hot=e.rage||(m==='toll'&&e.wind>0)||e.roar;circle(6.2,-16,hot?2.2:1.6,hot?'#ffe6a0':P.glow);circle(6.2,-9,hot?1.8:1.3,hot?'#ffe6a0':P.glow);
    shape(()=>{ctx.moveTo(-9,-22);ctx.quadraticCurveTo(-12,-12,-12,-4);},null,'rgba(255,240,200,.5)',1.6);ctx.restore();
    // 肩甲（钟沿形）
    [[-22,P.bronzeDark],[22,P.bronze]].forEach(q=>{shape(()=>{ctx.moveTo(q[0]-11,-88);ctx.quadraticCurveTo(q[0],-104,q[0]+11,-88);ctx.quadraticCurveTo(q[0],-84,q[0]-11,-88);ctx.closePath();},q[1],OL,1.8);});
    ctx.restore();
    legW(6,1,true);
    // 钟锤（近侧手）
    const HS=sx(18,-92+bob),hxp=HS[0]+Math.cos(ha)*26,hyp=HS[1]+Math.sin(ha)*26,EH=ik(HS[0],HS[1],hxp,hyp,16,16,1);line([HS[0],HS[1],EH[0],EH[1],hxp,hyp],7.6,P.iron,OL);
    const ex=hxp+Math.cos(ha)*62,ey=hyp+Math.sin(ha)*62;line([hxp-Math.cos(ha)*12,hyp-Math.sin(ha)*12,ex,ey],4,P.haft,OL);circle(hxp,hyp,4.4,P.leather,OL,1.4);
    ctx.save();ctx.translate(ex,ey);ctx.rotate(ha+Math.PI/2);
    poly([-18,-8,-12,-11,8,-8,15,-13,21,-9,21,7,15,11,9,7,-11,10,-18,6],
      lg(0,-12,0,12,P.bronzeHi,P.bronze,P.bronzeDark),OL,2);
    poly([-22,-9,-18,-12,-12,-9,-12,9,-17,13,-22,9],lg(-22,0,-12,0,P.ironHi,P.ironDark),OL,1.6);
    poly([15,-12,21,-10,23,-6,23,6,20,9,15,11,16,5,16,-6],P.iron,P.ironDark,1.4);
    line([-9,-7,8,-5],1.6,P.bronzeHi);circle(0,0,5.5,P.ironDark,P.bronzeHi,1.3);circle(0,0,2.5,P.bronze);
    ctx.restore();
    if(m==='slam'&&e.rec>0&&e.rt&&e.rec>e.rt*.6){ctx.save();ctx.globalAlpha=.5*(e.rec-e.rt*.6)/(e.rt*.4);ctx.strokeStyle='#fff3d6';ctx.lineWidth=8;ctx.beginPath();ctx.arc(HS[0],HS[1],80,-2.4,.42);ctx.stroke();ctx.restore();}}
  function drawBossModel(e,P){const k=e.kind||'warden';if(k==='lock')drawLock(e,P);else if(k==='brood')drawBrood(e,P);else if(k==='standard')drawStandard(e,P);else drawWarden(e,P);}
  // 首领身上的光：守锁兽的钥匙孔眼缝和炉心、溺灯的灯火、旗手的眼窝、典狱长的眼缝和魂灯
  function bossLights(e){const ec=e.x+e.w/2-cam,f=e.face,y0=e.y+e.h,k=e.kind,t=time+e.seed;
    if(k==='lock'){addLight(ec+f*70,y0-50,60,'#ffb04a',.35+(e.wind>0?.3:0));if(e.rage)addLight(ec+f*58,y0-26,90,'#ff8a3a',.5);}
    else if(k==='brood'){const u=1-e.under;addLight(ec,y0-86+Math.sin(t*1.7)*5+e.under*e.h,130,'#9be36a',(.28+(e.move==='spit'&&e.wind>0?.3:0)+(e.rage?.12:0))*Math.max(.25,u));}
    else if(k==='standard'){addLight(ec+f*6,y0-100,46,'#c58bff',.4+(e.rage?.25:0));if(e.rage)addLight(ec-f*30,y0-150,90,'#c58bff',.3);}
    else{addLight(ec+f*6,y0-112,44,'#ffb04a',.35+(e.rage?.3:0));addLight(ec-f*26,y0-34,100,'#8be1ce',.4+(e.move==='lantern'&&e.wind>0?.4:0));}}
  // 被砍中时：先白闪，身体朝受力方向一歪、横向一压再弹回；精英放大一圈，盔上长角、披金边斗篷
  // 出手前没有任何警示框：小怪靠收刀的姿势和刃口一闪，首领靠各自的起手动作
  // ---- 新小怪的样子：出手前的动作就是全部提示 ----
  // 游魂蝠：空心骨头小脑袋，眼窝里一点余火，两片膜翅。蓄力时翅膀高高扬起、身子后仰；俯冲时翅膀收拢、头朝前

  function drawFlyer(e,P,w){const S=foeStyle(e),t=time*12+(e.seed||0),f=e.flash>0?'#fff':e.frozen>0?'#b8eaff':S.fire,flap=e.fly==='dive'?-.65:Math.sin(t)*.55;ctx.save();ctx.translate(0,-12);ctx.rotate(w*-.4+(e.fly==='dive'?.35:0));
    for(let side=-1;side<=1;side+=2){ctx.save();ctx.scale(side,1);ctx.rotate(flap);shape(()=>{ctx.moveTo(0,-3);ctx.quadraticCurveTo(-7,-18,-20,-15);ctx.quadraticCurveTo(-18,-5,-22,3);ctx.lineTo(-13,0);ctx.lineTo(-9,7);ctx.lineTo(-4,2);ctx.closePath();},e.flash>0?'#fff':S.cloth,OL,1.3);line([-3,-3,-17,-12,-13,-1],.8,S.metal);oval(-11,-7,3,2,f);oval(-11,-7,1.3,1.3,S.dark);ctx.restore();}
    soulCage(0,0,Object.assign({},S,{fire:f}),e.flash>0);line([-3,-10,-6,-16],1,S.metal);line([3,-10,7,-15],1,S.metal);line([-2,7,-4,12+Math.sin(t)*2],1.1,f);line([2,7,5,10+Math.cos(t)*2],1.1,f);glint(7,-2,w);ctx.restore();}
  // 持盾狱卒：一面比人还高的塔盾挡在身前，转身很慢；蓄力时盾往后收、身子后仰，然后整个人连盾撞过来。被重击破防时盾歪到一边、人往后踉跄
  function drawShieldFoe(e,P,w,sw){const ph=e.walk,s=Math.sin(ph),c=Math.cos(ph),hip=-21;const L1=joint(-3,hip,s*.35,-.1-Math.max(0,c)*.6,10,11),R1=joint(3,hip,-s*.35,-.1-Math.max(0,-c)*.6,10,11);ctx.translate(0,-Math.max(L1[3],R1[3]));
    line([-3,hip,L1[0],L1[1],L1[2],L1[3]],5.4,P.pantsDark,OL);boot(L1[2],L1[3],P.boot);line([3,hip,R1[0],R1[1],R1[2],R1[3]],6,P.pants,OL);boot(R1[2],R1[3],P.boot);
    const brk=e.brk>0,bash=sw>=0?Math.sin(Math.min(1,sw*1.8)*Math.PI/2):0,back=w>0?w:0;ctx.save();ctx.translate(0,hip);ctx.rotate(brk?-.28+Math.sin(time*20)*.04:-.2*back+.24*bash);
    line([-4,-15,-9,-6,-6,1],3.4,P.armorDark,OL);poly([-9,2,9,2,10,-18,-10,-18],P.armorDark,OL,2);poly([-8,0,8,0,9,-17,-9,-17],P.armor);box(-6,-15,4,6,P.armorHi);poly([-7,0,7,0,6,12,-6,12],P.tabard,OL,1.4);box(-9,-1.5,18,3,P.belt);
    const hy=-25;poly([-7,hy+7,7,hy+7,8,hy-6,0,hy-11,-8,hy-6],P.helm,OL,2);box(-1,hy-8,3,13,P.visor);box(-6,hy-1,13,2.4,P.visor);circle(4.5,hy,1.2,P.eye);
    captiveFace(1,hy,foeStyle(e),e.flash>0);for(let i=-5;i<=5;i+=5)line([i,hy-7,i,hy+5],1.2,P.helm);soulCage(-3,-9,foeStyle(e),e.flash>0);
    const sx=12+bash*10-back*5,sy=-12+(brk?6:0),body=()=>{ctx.moveTo(-5,-22);ctx.lineTo(6,-20);ctx.lineTo(7,15);ctx.quadraticCurveTo(1,25,-5,17);ctx.closePath();};
    ctx.save();ctx.translate(sx,sy);ctx.rotate(brk?.65:-.25*back);shape(body,lg(-5,0,7,0,P.shieldHi,P.shield,P.shieldDark),OL,1.8);line([1,-19,1.5,17],1.2,P.shieldDark);[[-2,-15],[4,-14],[-2,10],[4,11]].forEach(q=>circle(q[0],q[1],1,P.shieldHi));circle(1.5,-1,3.2,P.trim,OL,1);
    line([-3,-17,-3,14],1,P.shieldDark);line([4,-17,4,14],1,P.shieldDark);circle(1,-1,1.3,foeStyle(e).fire);if(e.blockT>0){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=e.blockT/.25;shape(body,'#fff1c2');ctx.restore();}ctx.restore();line([5,-15,9,-10,sx-4,sy],3.6,P.armor,OL);ctx.restore();}
  // 骨巫：长袍下摆飘着，手里一根挂灯的骨杖。施法时把杖举高、灯越来越亮；闪走时整个人淡成一缕烟
  function drawCaster(e,P,w,sw){const t=time*2+e.seed,raise=w>0?w:sw>=0?1-sw:0;if(e.blink>0)ctx.globalAlpha*=Math.max(.06,e.blink>.25?(e.blink-.25)/.25:(.25-e.blink)/.25);ctx.translate(0,Math.sin(t)*2-3);
    shape(()=>{ctx.moveTo(-9,-34);ctx.quadraticCurveTo(-13,-14,-14,0);for(let i=0;i<4;i++){const x0=-14+i*7;ctx.quadraticCurveTo(x0+3.5,4+Math.sin(t*3+i)*2,x0+7,0);}ctx.quadraticCurveTo(13,-14,9,-34);ctx.closePath();},lg(-12,0,12,0,P.robeDark,P.robe,P.robeDark),OL,1.6);
    shape(()=>{ctx.moveTo(-9,-34);ctx.quadraticCurveTo(-10,-50,1,-52);ctx.quadraticCurveTo(11,-50,10,-36);ctx.closePath();},P.hood,OL,1.6);shape(()=>ctx.ellipse(3,-42,4.4,5,0,0,TAU),P.skull,OL,1);circle(4.6,-42.5,1.3,P.socket);circle(1.8,-42.5,1.1,P.socket);circle(4.6,-42.5,.6,P.eye);box(1.6,-39,3.6,.9,P.socket);
    captiveFace(3,-42,foeStyle(e),e.flash>0);for(let i=0;i<7;i++)circle(-8+i*2.8,-31+Math.sin(i*Math.PI/6)*5,1.2,P.skull);poly([-3,-24,3,-24,2,-9,0,-5,-3,-9],P.skull,OL,.8);line([0,-22,0,-12],.8,P.robeDark);
    ctx.save();ctx.translate(9,-26);ctx.rotate(.15-raise*.55);line([0,26,0,-30],2.2,P.staff,OL);soulCage(0,-33,foeStyle(e),e.flash>0);ctx.restore();line([3,-30,9,-23],2.6,P.robe,OL);
    if(raise>0&&!e.dead)addLight(e.x+e.w/2-cam+e.face*12,e.y+e.h-60,40+raise*60,P.glow,.2+raise*.4);}
  // 投弹手：驼背，背一篓罐子；扔之前手臂往后抡，手里的罐子越来越亮
  function drawBomber(e,P,w,sw){const ph=e.walk,s=Math.sin(ph),hip=-18;line([-3,hip,-4+s*3,-8,-4+s*4,0],3,P.legs,OL);line([3,hip,3-s*3,-8,4-s*4,0],3.4,P.legs,OL);
    ctx.save();ctx.translate(0,hip);ctx.rotate(.22-(w>0?.22*w:0)+(sw>=0?.3*(1-sw):0));
    shape(()=>ctx.rect(-17,-22,11,18),P.pack,OL,1.5);[[-14.5,-26],[-9,-28]].forEach(q=>shape(()=>ctx.ellipse(q[0],q[1],2.6,4,0,0,TAU),P.flask,OL,1));
    shape(()=>{ctx.moveTo(-8,1);ctx.quadraticCurveTo(-10,-16,-4,-22);ctx.quadraticCurveTo(4,-26,8,-18);ctx.quadraticCurveTo(10,-8,8,2);ctx.closePath();},P.cloak,OL,1.6);circle(5,-24,5.5,P.mask,OL,1.4);box(4,-26.5,5.5,2.2,P.lens);circle(8.2,-25.4,1.3,P.eye);
    soulCage(-12,-16,foeStyle(e),e.flash>0);captiveFace(5,-24,foeStyle(e),e.flash>0);line([0,-26,10,-26],1.4,P.mask);poly([-3,-32,11,-32,8,-37,0,-38],P.pack,OL,1.2);
    const arm=w>0?.6-3*w:sw>=0?-2.4+3*Math.min(1,sw*2):.6,hx=2+Math.cos(arm)*12,hy=-17+Math.sin(arm)*12;line([2,-17,hx,hy],2.6,P.cloak,OL);
    if(!(sw>=0&&sw<.85)){shape(()=>ctx.ellipse(hx,hy-2,3.4,4.4,0,0,TAU),P.flask,OL,1);ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.3+.6*w;circle(hx,hy-2,5+5*w,P.glow);ctx.restore();}ctx.restore();}
  // 教程的稻草人：木桩绑着草人，麻袋脑袋画着笑脸；挨打会晃
  function drawDummy(e){const k=e.hitT>0?Math.sin(e.hitT*40)*e.hitT*1.4:0;line([0,0,0,-52],3.2,'#6a4a2f',OL);ctx.save();ctx.translate(0,-30);ctx.rotate(k);line([-13,-6,13,-6],3,'#6a4a2f',OL);shape(()=>{ctx.moveTo(-9,-12);ctx.quadraticCurveTo(-12,4,-7,14);ctx.lineTo(7,14);ctx.quadraticCurveTo(12,4,9,-12);ctx.closePath();},'#c8a860',OL,1.4);line([-8,0,8,0],1.4,'#8a6a3a');line([-8,6,8,6],1.2,'#8a6a3a');
    circle(0,-18,7.5,'#d8c49a',OL,1.4);circle(-2.6,-19,1,'#3a2a1a');circle(2.6,-19,1,'#3a2a1a');ctx.strokeStyle='#3a2a1a';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,-17,3,.3,Math.PI-.3);ctx.stroke();ctx.restore();}
  // 首领倒下的过场姿势：守锁兽瘫软、溺灯往水里沉、旗手跪下、典狱长往后仰
  function deathPose(e,k){if(e.kind==='lock'){ctx.translate(0,k*8);ctx.rotate(e.face*.14*k);}else if(e.kind==='brood')ctx.translate(0,k*36);else if(e.kind==='standard'){ctx.translate(0,k*16);ctx.rotate(-e.face*.14*k);}else{ctx.translate(0,k*8);ctx.rotate(-e.face*.12*k);}}
  function drawLurker(e,P,w,sw){const crouch=4+w*7,lunge=sw>=0?sw:0;ctx.save();ctx.translate(lunge*10,crouch);
    shape(()=>{ctx.moveTo(-12,-8);ctx.quadraticCurveTo(-16,-20-w*4,0,-22-w*3);ctx.quadraticCurveTo(14,-18,12,-6);ctx.lineTo(8,2);ctx.quadraticCurveTo(0,6,-8,2);ctx.closePath();},P.cloth,OL,1.4);
    shape(()=>{ctx.moveTo(-8,-16);ctx.quadraticCurveTo(0,-24-w*4,8,-14);ctx.lineTo(6,-8);ctx.quadraticCurveTo(0,-12,-6,-8);ctx.closePath();},P.hood,OL,1.2);
    circle(-3,-15,1.5+w,P.eye);circle(4,-15,1.5+w,P.eye);if(w>0){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35+w*.4;circle(0,-15,8+w*6,P.eye);ctx.restore();}
    line([-10,-2,-16,4+lunge*2],2,P.claw,OL);line([8,-2,16+lunge*8,2],2,P.claw,OL);line([-4,2,-6,8],1.6,P.clothHi);line([3,2,6,8],1.6,P.clothHi);ctx.restore();}
  function drawSpear(e,P,w,sw){const pull=w>0?-10*w:sw>=0?16*(1-sw):0;
    shape(()=>{ctx.moveTo(-7,0);ctx.lineTo(-8,-28);ctx.quadraticCurveTo(0,-40,8,-28);ctx.lineTo(7,0);ctx.closePath();},P.robe,OL,1.4);box(-8,-8,16,3,P.robeHi);
    shape(()=>{ctx.moveTo(-6,-30);ctx.quadraticCurveTo(0,-40,6,-30);ctx.lineTo(4,-24);ctx.lineTo(-4,-24);ctx.closePath();},P.helm,OL,1.2);circle(2,-32,1.3,P.eye);
    ctx.save();ctx.translate(8+pull,-18);ctx.rotate(-.35+ (sw>=0?.5*(1-sw):0));line([0,6,0,-22],2.4,P.haft,OL);poly([0,-22,-3,-16,3,-16],P.tip,OL,1.1);box(-1,4,2,6,P.wrap);ctx.restore();
    line([-5,0,-7,10],2,P.pants);line([4,0,6,10],2,P.pants);}
  function drawLampWard(e){
    const colors=wickArt[L.theme],open=e.phaseName==='open',aim=e.phaseName==='aim',strike=e.phaseName==='strike';
    const t=e.age/e.span,flap=Math.sin(time*3)*2,spread=open?10:aim?-2:1;
    ctx.save();ctx.rotate(strike?.38:aim?-.18:open?.12:0);
    for(const d of [-1,1]){
      const edge=d*(13+spread);
      poly([d*4,-36,edge,-29,edge+d*6,-10+flap,d*9,-17,d*4,-12],lg(0,-38,0,-8,'#5f6974','#303949','#1d2635'),OL,1.5);
      line([d*5,-34,edge,-27,edge+d*4,-14+flap],1.5,'#c39f70');
    }
    poly([-10,-41,-5,-47,3,-45,11,-48,10,-36,3,-29,-7,-32],lg(-9,0,11,0,'#495765','#9a9c91','#394350'),OL,1.4);
    line([1,-38,8,-39],aim?3:2,aim?'#ff9a73':colors[1]);livingFlame(0,-17,open?.73:.33,colors,e.slot);
    if(e.scout){
      for(const d of [-1,1])ribbon(d*7,-28,d*17,-33+flap,d*22,-37-flap,5,.7,colors[1],OL,6);
      circle(0,-36,2.5,aim?'#fff0ab':colors[1]);
    }
    if(e.phaseName==='approach'){
      const edge=e.hoodFlash&&e.flash>0?'#fff4c8':'#c2a37b';
      shape(()=>{ctx.moveTo(3,-31);ctx.quadraticCurveTo(13,-33,17,-27);
        ctx.lineTo(16,-14);ctx.lineTo(9,-8);ctx.quadraticCurveTo(5,-16,3,-31);ctx.closePath();},
        lg(2,-29,17,-15,'#9b825f','#665749','#3d4146'),OL,1.3);
      line([4,-30,13,-29,16,-26,15,-15,9,-9],1.15,edge);
      line([8,-25,13,-23,13,-17],1.1,'#b79b74');circle(8,-27,1.1,edge);
    }
    if(e.flash>0){ctx.save();ctx.globalAlpha=e.flash/.13;line([-8,-39,-3,-44,2,-41,8,-44],2,'#fff7d8');ctx.restore();}
    if(aim||strike){const reach=strike?35:11+8*t;line([6,-24,reach,-22,reach+16,-25],2.7,'#f0bb83',OL);}
    ctx.restore();
    if(aim){const dest=(e.aimX-e.x)*e.face,y=e.scout?e.aimY-e.y-e.h:-2;ctx.save();ctx.globalAlpha=.45+.3*t;line([0,e.scout?-e.h/2:-2,dest,y],2,'#ffab7d');circle(dest,y,3,'#ffe3bd');ctx.restore();}
  }
  function drawEnemy(e){const boss=e.type==='boss',el=e.elite,P0=boss?BOSS_PAL[e.kind]:el?PAL.elite:PAL[e.type]||PAL.guard,inCine=boss&&cine&&cine.e===e&&!cine.boom,P=e.flash>0||(inCine&&Math.floor(cine.t*14)%3===0)?FLASH:e.frozen>0?iceOf(P0):P0,w=e.wind>0&&!e.dead?1-e.wind/(e.wt||.48):0,sw=e.swing>0?1-e.swing/.22:-1;
    if(el&&!e.dead)addLight(e.x+e.w/2-cam,e.y+e.h*.5,70,'#ffc46a',.22+.05*Math.sin(time*6));
    if(inCine)cineRays(e);
    footShadow(e.x+e.w/2,e.type==='hanger'&&e.hang!=='land'?e.floor-2:e.y+e.h-1,Math.max(9,e.w*.42)*(e.type==='hanger'&&e.hang!=='land'?.55:1));
    ctx.save();if(boss&&e.under>0){ctx.beginPath();ctx.rect(e.x-260,viewY-60,e.w+520,FLOOR-viewY+62);ctx.clip();}
    ctx.translate(e.x+e.w/2,e.y+e.h+(boss?e.under*(e.h+40):0));
    if(e.dead){if(inCine){const k=Math.min(1,cine.t/2.1);ctx.translate((Math.random()-.5)*(2+9*k),(Math.random()-.5)*3*k);deathPose(e,k);}else if(boss){const k=Math.min(1,e.dieT/1.6);ctx.globalAlpha=Math.min(1,k*2.2);}else{const k=e.dieT/.45;ctx.globalAlpha=k;ctx.rotate(-e.face*(1-k)*1.15);}}
    if(e.hitT>0&&!e.dead){
      const k=e.hitT/.2*(boss?.4:1),dir=e.hitDir||0;
      ctx.translate(dir*k*3.4,dir?-k*.8:-2.8*k);ctx.rotate(dir*.21*k);
    }
    if(boss&&talk&&talk.arena&&!e.dead){const beat=Math.sin(Math.min(1,sceneT/1.25)*Math.PI);ctx.translate(0,-beat*1.1);ctx.rotate(e.face*beat*(e.kind==='standard'?.07:.035));}ctx.scale(e.face,1);if(el)ctx.scale(1.35,1.35);const t=e.type;
    if(e.ward)drawLampWard(e);else if(boss)drawBossModel(e,P);else if(t==='flyer')drawFlyer(e,P,w);else if(t==='shield')drawShieldFoe(e,P,w,sw);else if(t==='caster')drawCaster(e,P,w,sw);else if(t==='bomber')drawBomber(e,P,w,sw);else if(t==='crawler')drawCrawler(e,P,w,sw);else if(t==='hanger')drawHanger(e,P,w);else if(t==='dummy')drawDummy(e);
    else if(t==='lurker')drawLurker(e,P,w,sw);else if(t==='spear')drawSpear(e,P,w,sw);else if(t==='archer'){if(L.theme==='prison')drawArcher(e,P,w,sw);else drawBiomeArcher(e,P,w,sw);}else drawStoryGuard(e,P,w,sw);
    ctx.restore();
    if(boss&&e.under>0&&!e.dead){const ec=e.x+e.w/2;ctx.strokeStyle='rgba(190,255,160,.5)';ctx.lineWidth=2;for(let i=0;i<3;i++){const r=(time*.9+i/3)%1;ctx.globalAlpha=(1-r)*e.under;ctx.beginPath();ctx.ellipse(ec,FLOOR-2,20+r*50,4+r*6,0,0,TAU);ctx.stroke();}ctx.globalAlpha=1;}
    if(e.dead){if(inCine)addLight(e.x+e.w/2-cam,e.y+e.h/2,140+cine.t*60,BOSSES[e.kind].color,.4+cine.t*.2);return;}
    if(e.frozen>0){for(let i=0;i<3;i++){const ix=e.x+e.w*(.2+.3*i),iy=e.y+e.h*(.3+.3*(i%2));poly([ix,iy-7,ix+3.5,iy,ix,iy+7,ix-3.5,iy],'rgba(230,247,255,.85)');}addLight(e.x+e.w/2-cam,e.y+e.h/2,54,'#a8dcff',.3);}
    if(e.daze>0||e.brk>0){ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const a=time*6+i*TAU/3;sparkle2(e.x+e.w/2+Math.cos(a)*13,e.y-9+Math.sin(a)*4,3.2,'rgba(255,240,180,.9)');}ctx.restore();}
    if(boss)bossLights(e);else if(t!=='dummy')addLight(e.x+e.w/2-cam+e.face*4,t==='flyer'?e.y+10:e.y+e.h-(el?62:t==='caster'?50:46),24,t==='caster'?P0.glow||'#c58bff':'#ff9a4a',.18);
    if(boss&&e.weak>0&&!bossShielded(e)){
      const x=e.x+e.w/2,y=e.y+16,r=6+Math.min(1,e.weak)*2;
      poly([x,y-r,x+r,y,x,y+r,x-r,y],null,'#274758',3);
      poly([x,y-r,x+r,y,x,y+r,x-r,y],null,'#bceeff',1.4);
      sparkle2(x,y,3.4,'#f2fcff');
    }
    if(!boss&&(e.ward||e.hp<e.max)){
      const w=e.ward?42:e.w+12,x=e.x+(e.w-w)/2,y=e.ward?e.y+e.h-55:e.y-20;
      const color=e.ward?(e.phaseName==='open'?'#fff2bc':wickArt[L.theme][1]):el?'#e0b24f':'#d3977c';
      box(x-1,y-1,w+2,5,'#25242a');
      if(e.hitT>0&&e.hpBeforeHit>e.hp)box(x,y,w*(e.hp+(e.hpBeforeHit-e.hp)*Math.min(1,e.hitT/.12))/e.max,3,'#fff2c1');
      box(x,y,w*e.hp/e.max,3,color);
    }}
  // 首领倒下时身上裂出的光柱，慢慢转
  function cineRays(e){const ec=e.x+e.w/2,ey=e.y+e.h/2,k=Math.min(1,cine.t/2.1),c=BOSSES[e.kind].color;ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(ec,ey);for(let i=0;i<9;i++){const a=i/9*TAU+time*.4,len=60+k*260,wd=.05+.03*Math.sin(time*7+i);ctx.globalAlpha=(.15+.35*k)*(.6+.4*Math.sin(time*9+i*2));ctx.fillStyle=i%2?c:'#fff1c2';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a-wd)*len,Math.sin(a-wd)*len);ctx.lineTo(Math.cos(a+wd)*len,Math.sin(a+wd)*len);ctx.closePath();ctx.fill();}ctx.restore();}
  // ---- 特效 ----
  // 飞行物：箭、典狱长的魂火（青白色、拖着尾巴）、溺灯的腐潮弹（绿色黏团）、灯蛾（扑着翅膀的小灯）
  function drawShots(){for(const s of shots){const t=s.t||0;ctx.save();ctx.translate(s.x,s.y);
      if(s.k==='flame'||s.flame){const a=Math.atan2(s.vy||0,s.vx);ctx.rotate(a);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35;shape(()=>{ctx.moveTo(4,0);ctx.quadraticCurveTo(-10,-9,-34,0);ctx.quadraticCurveTo(-10,9,4,0);},'#5fd8c4');ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.rotate(-a);fl(0,8,.62+.08*Math.sin(t*20),['#2fa39b','#8be1ce','#effff9']);circle(-2,-1,1.1,'#0b2a28');circle(2,-1,1.1,'#0b2a28');ctx.restore();addLight(s.x-cam,s.y,52,'#8be1ce',.55);continue;}
      if(s.k==='glob'){const r=7+Math.sin(t*18),d=s.vx>=0?1:-1,c=s.fire?['#ffe6a8','#ff9a3a','#8a2a10']:['#e8ffb8','#8fd65a','#3f7a2a'];circle(-4*d,-r-1,2.6,c[1],OL,1);circle(-8*d,-r-6,1.7,c[1]);circle(0,0,r,rg(-2,-2,r+2,c[0],c[1],c[2]),OL,1.4);circle(-2,-3,1.6,'rgba(255,255,255,.7)');ctx.restore();addLight(s.x-cam,s.y,40,s.fire?'#ffb347':'#9be36a',.45);continue;}
      // 骨巫的魂火（钟楼里是橙色的）、弩炮的重弩箭
      if(s.k==='wisp'){const c=L.theme==='tower'?['#c4501c','#ffb347','#fff1c2']:['#6a3a9a','#c58bff','#f4eaff'];fl(0,8,.55+.06*Math.sin(t*22),c);circle(-2,-1,1,'#1a0a24');circle(2,-1,1,'#1a0a24');ctx.restore();addLight(s.x-cam,s.y,44,c[1],.5);continue;}
      if(s.k==='bolt'){ctx.scale(s.vx>0?1:-1,1);ctx.globalAlpha=.3;box(-48,-1,30,2,'#ffe6b0');ctx.globalAlpha=1;line([-24,0,14,0],3.6,'#7a5634',OL);poly([14,-5,26,0,14,5],'#aab3b8',OL,1.4);poly([-24,0,-31,-6,-27,0,-31,6],'#c9b48a',OL,1);ctx.restore();continue;}
      if(s.k==='moth'){const f=Math.sin(t*30);ctx.scale(s.vx>=0?1:-1,1);ctx.globalAlpha=.6;oval(-5,-5-f*3,7,3.5+f*2,'#dff5cc');oval(5,-5+f*3,7,3.5-f*2,'#dff5cc');ctx.globalAlpha=1;shape(()=>ctx.rect(-4,-5,8,10),'#d8ff9a',OL,1.2);shape(()=>{ctx.moveTo(-5,-5);ctx.lineTo(5,-5);ctx.lineTo(2,-9);ctx.lineTo(-2,-9);ctx.closePath();},'#8a7a50',OL,1);circle(0,0,1.6,'#ffffff');ctx.restore();addLight(s.x-cam,s.y,34,'#c8ff8a',.45);continue;}
      ctx.scale(s.vx>0?1:-1,1);ctx.rotate(Math.atan2(s.vy||0,Math.abs(s.vx)));ctx.globalAlpha=.25;box(-30,-.6,18,1.2,'#ffd9a0');ctx.globalAlpha=1;line([-12,0,8,0],1.5,'#c9b48a',OL);poly([8,-2.6,14,0,8,2.6],s.color||'#dfe3e0',OL,1);poly([-12,0,-16,-3.2,-13.5,0,-16,3.2],'#b9ad94');ctx.restore();}}
  // 冲击波：默认是从地里拱起的一道碎石；旗手的风是贴地的半透明气浪；典狱长的钟声是一圈圈高高的金色声纹
  function drawWaves(){for(const w of waves){const a=clamp(w.life/.4,0,1),t=w.t||0;ctx.save();ctx.globalAlpha=a;ctx.translate(w.x,FLOOR);ctx.scale(w.dir,1);
      if(w.k==='gust'){ctx.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const o=i*12,h=(w.h||46)-i*8;ctx.globalAlpha=a*(.55-i*.13);ctx.strokeStyle=i?'#d8b3ff':'#f4eaff';ctx.lineWidth=5-i;ctx.beginPath();ctx.moveTo(-o-34,-3);ctx.quadraticCurveTo(-o+6,-h,-o+20,-3);ctx.stroke();}for(let i=0;i<4;i++){ctx.globalAlpha=a*.5;line([-50-i*14+Math.sin(t*20+i)*3,-8-i*8,-28-i*14,-8-i*8],1.4,'#e8d8ff');}ctx.restore();addLight(w.x-cam,FLOOR-20,60,'#d8b3ff',.3*a);continue;}
      if(w.k==='toll'){ctx.globalCompositeOperation='lighter';const h=w.h||150;for(let i=0;i<3;i++){ctx.globalAlpha=a*(.75-i*.22);ctx.strokeStyle=i?'#ffd89a':'#fff3d6';ctx.lineWidth=6-i*1.6;ctx.beginPath();ctx.ellipse(-i*14,-h/2,16+i*6+Math.sin(t*30)*1.5,h/2,0,-Math.PI/2,Math.PI/2);ctx.stroke();}ctx.restore();addLight(w.x-cam,FLOOR-70,90,'#ffcf80',.4*a);continue;}
      const j=Math.sin(t*40)*1.5;poly([-24,0,-15,-12+j,-6,-24,4,-16-j,11,-30+j,18,-12,26,0],'#8a7a66',OL,1.4);poly([-9,-6,-1,-19,6,-10],'#b8a68a');poly([8,-8,12,-22,16,-9],'#a8987e');ctx.strokeStyle='rgba(255,226,170,.45)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-28,0);ctx.quadraticCurveTo(0,-36,28,0);ctx.stroke();ctx.restore();addLight(w.x-cam,FLOOR-12,50,'#ffb070',.22*a);}}
  // 首领的机关：落石（先掉灰再砸下）、腐水洼、灵枪（先冒紫烟、地面裂开，再刺出来）
