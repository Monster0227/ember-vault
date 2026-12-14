  function crossingBackdrop(){
    const q=L.crossing;
    if(!q||cam+W<q.x-520||cam>q.x+1300)return;
    const {kind,hue}=q,t=time,up=flags.roadBridge,metal='#816344';
    ctx.save();ctx.translate(q.x,0);
    if(kind==='cage'){
      for(const x of [-266,-64,98,374,638]){
        const h=x<0?281:179;
        chain(x,Math.min(0,viewY)-18,h-Math.min(0,viewY)+12,'#27202a');
        wheelwork(x,h,23,t*.18,hue);line([x,h+18,x,h+48],2.4,metal);
        if(x===-64||x===638)continue;
        const y=h+50+5*Math.sin(x+t);
        ctx.save();ctx.translate(x,y);ctx.rotate(.073*Math.sin(t+x));ctx.globalAlpha=.82;
        shape(()=>{ctx.moveTo(-25,3);ctx.lineTo(-25,49);ctx.lineTo(25,49);ctx.lineTo(25,3);ctx.quadraticCurveTo(0,-20,-25,3)},'#132030a8','#211c26',4);
        for(let j=-2;j<=2;j++)line([11*j,-2,11*j,47],2.2,'#613f32','#1b1922');
        for(const yy of [4,46])line([-27,yy,27,yy],4,metal,'#171a25');
        ctx.restore();
      }
      for(let j=0;j<2;j++){
        const x=-26+j*56;
        line([x,0,x,426],4,'#2b2427');line([x+1,0,x+1,426],1,'#a6875c');
      }
    }else if(kind==='sluice'){
      for(const x of [-304,39,305,686]){
        const y=x===305?242:330;
        const g=lg(x-90,y,x+90,y,'#1e3030','#57736a','#132828');
        circle(x,y,90,'#192b31','#132526',6);circle(x,y,81,'#122028',g,13);
        for(let k=-3;k<=3;k++){const d=Math.sqrt(74*74-(k*19)**2);line([x+19*k,y-d,x+19*k,y+d],4,'#354842');}
        for(let k=0;k<13;k++){
          const dx=x-44+k*7,dy=67+(t*97+k*27)%85;
          line([dx,y+55,dx-5,480],6,'rgba(108,199,155,.26)');
          if(y+dy<470)line([dx,y+dy,dx,y+dy+11],1.3,'#a0dfcb94');
        }
        if(x===39||x===686)wheelwork(x,y,70,t*.32,hue);
      }
      const y=127;
      line([-366,8,-366,91,-330,y,589,y,619,164,619,393],17,'#334f49','#132726');
      line([-360,12,-360,90,-330,y-5,592,y-5,625,164,625,341],2,'#8b986f');
      for(let x=-294;x<=577;x+=81){box(x,y-15,8,30,'#16272a');box(x+2,y-13,2,26,metal);}
    }else if(kind==='cliff'){
      for(const x of [-287,-50,294,576,881]){
        const y=132+Math.sin(x)*61;
        ctx.save();ctx.globalAlpha=.63;
        box(x-25,y,50,480-y,'#383443');box(x-28,y,56,5,'#685151');
        for(const u of [-25,-5,15])box(x+u,y-11,10,15,'#383443');
        for(let j=0;j<3;j++)box(x-4,y+20+55*j,8,27,'#211d2d');
        ctx.restore();
        vaultFlag(x+14,y,1.32,x===576?'#c05738':'#8c4b49',t,true);
      }
    }else if(kind==='nave'){
      for(let i=0;i<6;i++){
        const x=-298+i*183,y=394-i*30;
        const sx=x-58,top=y-210;
        shape(()=>{ctx.moveTo(sx,470);ctx.lineTo(sx,top+45);ctx.quadraticCurveTo(sx+6,top-8,x,top-55);ctx.quadraticCurveTo(x+52,top-8,x+58,top+45);ctx.lineTo(x+58,470)},'#16182f88','#494159',10);
        shape(()=>{ctx.moveTo(sx+4,top+42);ctx.quadraticCurveTo(sx+10,top-9,x,top-47);ctx.quadraticCurveTo(x+50,top-5,x+54,top+43)},null,'#8e7b8e',2);
        const cy=top+37;
        circle(x,cy,35,'#2b2945','#b2a398',2);circle(x,cy,29,null,hue,.9);
        for(let j=0;j<6;j++){
          const f=j*Math.PI/3;line([x,y-173,x+29*Math.cos(f),cy+29*Math.sin(f)],1.9,'#7a778a');
        }
        circle(x,cy,7,hue);
        for(let j=-2;j<=2;j++){const xx=x+17*j,yy=y-18+(i*13+j*17)%25;box(xx-3,yy,6,480-yy,'#897a77');fl(xx,yy,.61+Math.sin(t*4+j)*.13,[hue,'#e4dbff','#fff4d4']);}
        bloom(x,y-37,77,hue,.22);
      }
    }else if(kind==='drive'){
      for(const [x,y,r] of [[-300,278,115],[-126,238,62],[46,177,113],[247,209,87],[430,127,98],[702,240,84]]){
        line([x,Math.min(viewY,0),x,480],16,'#3c2b24','#1d1921');
        line([x-6,Math.min(viewY,0),x-6,480],2,'#937048');
        wheelwork(x,y,r,(x%2?1:-1)*(t*12/r),hue,x===430);
      }
      for(const a of platforms)if(a.mv&&a.mv.dy<0&&a.mv.x0>q.x-410&&a.mv.x0<q.x+402){
        const x=vaultX(a)-q.x;
        box(x-18,a.y+10,36,470-a.y,lg(x-18,0,x+18,0,'#513d2f','#ba9765','#463328'));
        box(x-27,a.y+14,54,13,'#504234');box(x-26,a.y+16,52,2,'#d4b16d');
      }
    }
    // The lamp has a backing that can be picked out from the far side of each crossing.
    const lx=528,ly=L.roadLamp.y;
    ctx.save();ctx.translate(lx,ly);
    shape(()=>{ctx.moveTo(-51,0);ctx.lineTo(-51,-66);ctx.quadraticCurveTo(-46,-109,0,-132);
      ctx.quadraticCurveTo(46,-109,51,-66);ctx.lineTo(51,0)},'rgba(14,21,31,.73)',T.pilC[0],8);
    for(const dir of [-1,1]){
      line([dir*49,-3,dir*49,-62,dir*39,-93,0,-131],1.6,up?hue:'#987d55');
      box(dir*49-8,-9,16,9,'#97724c');
    }
    poly([-8,-123,0,-137,8,-123,0,-109],up?hue:'#5c5447',OL,2);
    if(up)bloom(0,-67,97,hue,.27);ctx.restore();
    ctx.restore();
  }
  function crossingFaces(){
    const q=L.crossing;if(!q||cam+W<q.x-34||cam>q.x+1320)return;
    const {kind,hue}=q;
    ctx.save();ctx.translate(q.x,0);
    for(const [x,w,y] of q.blocks){
      const h=FLOOR-y,band=kind==='drive'?'#b28b5a':kind==='sluice'?'#809c85':'#968572';
      box(x,y,w,2,hue);box(x,y+3,w,2,band);box(x,y+7,w,3,'#111f2b9e');
      if(h<50||w<60){
        if(kind==='nave')for(let j=0;j<2;j++){
          const cx=x+6+10*j,cy=y-7-((x+j*4)%9);box(cx-2,cy,4,y-cy,'#e3cba0');fl(cx,cy,.44,[hue,'#e5cfff','#ffffd5']);
        }
        continue;
      }
      for(const dx of [6,w-18]){
        box(x+dx,y+10,12,h-10,'#0b132990');box(x+dx+2,y+10,3,h-10,band+'63');
        for(const yy of [y+13,467]){box(x+dx-1,yy,14,7,'#201f25');circle(x+dx+6,yy+3.5,2.1,band);}
      }
      const cx=x+w*.5,cy=y+(h+10)*.5;
      if(kind==='drive'||kind==='sluice'){
        const r=Math.min(w*.29,(h-31)*.44);
        wheelwork(cx,cy,r,time*(x%2?-.48:.34),hue);
        if(w>200)for(const f of [-1,1])line([cx+f*28,cy-18,cx+f*74,cy-18,cx+f*83,cy-9,cx+f*83,467],6,band,OL);
      }else{
        const count=w>145?3:w>89?2:1,span=(w-44)/count;
        for(let i=0;i<count;i++){
          const u=x+22+span*(i+.5),rad=Math.min(span*.36,19,h*.20);
          const yy=y+24+rad;
          shape(()=>{ctx.moveTo(u-rad,FLOOR-9);ctx.lineTo(u-rad,yy);ctx.arc(u,yy,rad,Math.PI,TAU);ctx.lineTo(u+rad,FLOOR-9);ctx.closePath()},'#101523','#07141a',4);
          shape(()=>{ctx.arc(u,yy,rad+2,Math.PI,TAU)},null,band,1.2);
          if(kind==='cage')for(const d of [-.6,0,.6])line([u+rad*d,yy-rad*.6,u+rad*d,FLOOR-10],2.1,'#495367');
          if(kind==='nave'){const l=FLOOR-32;circle(u,l,8,'#c5bdb1');circle(u-3,l,2,OL);circle(u+3,l,2,OL);box(u-4,l+5,8,4,'#c5bdb1');}
          if(kind==='cliff')for(let j=0;j<3;j++)line([u-rad,yy+8+10*j,u+rad,yy+8+10*j],3,'#4a4341');
        }
      }
    }
    const w=L.roadBridge.w,lit=flags.roadBridge;
    ctx.translate(L.roadBridge.x-q.x,480);
    if(!lit){
      for(const f of [-1,1]){
        const x=f===1?0:w;
        line([x,0,x,-62],7,T.pilC[0],OL);
        circle(x,-56,8,'#7a583a','#c4a171',2);circle(x,-56,3,'#271e23');
        chain(x+f*7,-40,69,'#8f7761');
      }
    }else{
      const a=platforms.find(v=>v.opened!=null&&Math.abs(v.x-L.roadBridge.x)<12);
      const factor=a?clamp((time-a.opened)/.65,.01,1):1;
      if(factor<1){ctx.beginPath();ctx.rect(-18,-165,(w+38)*factor,294);ctx.clip();}
      for(const f of [0,w]){
        line([f,0,f,-108],8,'#3a3332',OL);line([f-2,0,f-2,-108],1.7,'#a3916e');
        circle(f,-107,10,'#856742','#211f2a',2.2);circle(f,-107,5,hue);
        if(kind==='cliff')vaultFlag(f,-110,.65,'#bb6237',time,true);
        else{bloom(f,-107,36,hue,.43);fl(f,-119,.82);}
      }
      for(let i=0;i<2;i++){
        const off=i*9;
        shape(()=>{ctx.moveTo(0,-104+off);ctx.quadraticCurveTo(w/2,16+off,w,-104+off)},null,i?'#503d2f':'#bc9c6c',i?2:3.5);
      }
      for(let j=1;j<12;j++){
        const f=j/12,xx=f*w,cy=-104+240*f*(1-f);
        line([xx,cy+1,xx,0],2,'#514537');
        if(j%3===0){line([xx,12,xx,34],2,'#68584c');poly([xx-6,34,xx,28,xx+6,34,xx+4,47,xx-4,47],hue,OL,1.4);bloom(xx,40,30,hue,.38);}
      }
      shape(()=>{ctx.moveTo(0,100);ctx.bezierCurveTo(12,-3,w-12,-3,w,100)},null,T.pilC[1],11);
    }
    ctx.restore();
  }
  function drawVaultTrail(){
    if(!L.sideway||secrets[1]?.claimed)return;
    for(let i=0;i<L.sideway.length-1;i++){
      const [x,y]=L.sideway[i],[nx,ny]=L.sideway[i+1];
      if(x<cam-110||x>cam+W+120)continue;
      const h=y-14+Math.sin(time*2+i)*2;
      bloom(x,h,24,'#8affed',.46);
      poly([x-6,h,x,h-7,x+6,h,x,h+8],'#83c4bb','#192831',1.5);
      poly([x-3,h,x,h-4,x+3,h,x,h+3],'#ddfffc');
      if(Math.abs(x-p.x)<190){
        for(let k=1;k<=3;k++){
          const f=((k+time*.73)%3)/3;
          ctx.save();ctx.globalAlpha=.8*Math.sin(f*Math.PI);
          circle(x+(nx-x)*f,h+(ny-y)*f-27*Math.sin(f*Math.PI),2,'#b5fff6');ctx.restore();
        }
      }
    }
  }
  function drawVaultLintel(s){
    const x=s.x,y=s.y,lit=s.open,close=Math.abs(x-p.x-13)<188&&Math.abs(y-p.y-p.h)<102;
    const subtle=!lit&&!close&&s.hp===3&&!relics.guide;
    ctx.save();ctx.translate(x,y);if(subtle)ctx.globalAlpha=.48;
    const tint=s.claimed?'#8ec5b1':lit?'#ffdb8a':'#9be9d5';
    for(let i=0;i<9;i++){
      const a=Math.PI+Math.PI*i/9+.007,b=a+Math.PI/9-.017;
      const v=(a,r)=>[Math.cos(a)*r,-56+Math.sin(a)*r];
      poly([...v(a,29),...v(a,38),...v(b,38),...v(b,29)],i===4?'#987c56':T.pilC[i%2?1:0],OL,1.1);
    }
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const xx=side*33-4;
      box(xx,-56+14*i,9,13,T.pilC[i%2?1:0]);box(xx,-56+14*i,9,1.5,'#ac9e8766');
    }
    if(!subtle)bloom(0,-91,27,tint,.29);poly([-6,-91,0,-100,6,-91,0,-83],tint,OL,1.6);
    if(!lit){
      for(let i=-1;i<=1;i++)circle(i*9,-72,2.7,i+1<3-s.hp?'#ffdaa2':'#203637','#afa387',1);
      if(close&&Math.abs(x-p.x-13)<115&&!s.claimed){
        const f=16+(1+Math.sin(time*3))*4;
        for(let i=0;i<3;i++)sparkle2(-5+Math.sin(i*5)*4,-(f+i*18),1.8+.9*Math.sin(time*5+i),tint);
      }
    }else if(s.claimed)line([-6,-63,-1,-57,9,-69],2.6,tint,OL);
    ctx.restore();
  }

  function drawRafters(){
    const q=L.rafters;if(!q||cam>q.x+210||cam+W<L.roadGate.x-20)return;
    const [first,second,third]=q.steps,x=second.x+64,c=q.c,y=second.y+105,wind=Math.sin(2.6*time);
    ctx.save();
    ctx.globalAlpha=.69;
    if(L.theme==='tower'||L.theme==='sewers'){
      // Vanes and a brass clock face share the same hub, but run at different speeds.
      const clock=L.theme==='tower';
      for(let j=0;j<(clock?2:1);j++){
        ctx.save();ctx.translate(x+j*119,y+j*49);if(j)ctx.scale(.6,.6);
        ctx.rotate(time*(clock?(j?.21:-.126):.37));
        circle(0,0,77,'#152430','#593b27',9);circle(0,0,65,'#203140',c,2);
        for(let i=0;i<12;i++){
          ctx.rotate(Math.PI/6);line([0,0,0,65],4,'#987257');
          if(clock)box(-6,76,12,12,'#c4924b');
          else poly([-15,64,13,64,17,85,-18,88],'#977357',OL,2);
          circle(0,69,2.6,c);
        }
        circle(0,0,18,'#af8551',OL,3);circle(0,0,9,'#433428',c,1);
        ctx.restore();
      }
      if(clock){line([x,y-54,x,y,x+37,y-18],4,c,OL);circle(x,y,5,c,OL,1.4);}
      else for(let k=0;k<13;k++){const yy=(time*105+k*45)%115;line([x+63+k*3, y+31+yy,x+64+k*3,y+38+yy],1.6,'#7badac');}
    }else{
      // Cloth dries on the old prison line. Above the ramparts the same cord carries pennants.
      const col=L.theme==='prison'?['#d9c8a2','#965446','#457179']:['#c55f37','#efbf65','#8baab5'];
      const lamp=L.theme==='ossuary',a=first.x+58,b=third.x+42;
      ctx.beginPath();ctx.moveTo(a,first.y+16);ctx.quadraticCurveTo(x,first.y+135,b,third.y+14);ctx.strokeStyle='#423531';ctx.lineWidth=3;ctx.stroke();
      for(let i=1;i<=8;i++){
        const f=i/9,xx=a+(b-a)*f,yy=(first.y+16)*(1-f)**2+2*f*(1-f)*(first.y+135)+(third.y+14)*f*f;
        ctx.save();ctx.translate(xx,yy);ctx.rotate(Math.sin(time*2.2+i*.5)*.12);
        if(lamp){
          const h=15+(i%3)*14;line([0,0,0,h],2,'#ad9468');
          bloom(0,h+12,44,c,.45);poly([-10,h+4,0,h-4,10,h+4,8,h+20,0,h+28,-8,h+20],'#537782',c,1.8);
          circle(0,h+12,4,'#cef6ff');line([0,h+29,0,h+38],2,c);
        }else if(L.theme==='prison'){
          if(i%2)poly([-14,0,12,0,16,37,1,35,0,28,-3,34,-14,39],col[i%3],OL,1.6);
          else poly([-9,0,7,0,19,10,14,20,10,18,10,37,-10,37,-10,18,-16,21,-20,11],col[i%3],OL,1.5);
        }else poly([-17,0,18,0,wind*8,51],col[i%3],OL,1.8);
        ctx.restore();
      }
    }
    ctx.restore();
    for(const a of q.steps){
      if(a.k)continue;const X=a.x+11,Y=a.y;
      line([X,Y-1,X,Y-46],2.7,'#bb925d',OL);
      poly([X,Y-45,X+26,Y-44+wind*2,X+19,Y-37,X+25,Y-29+wind*2,X,Y-30],'#ffd77e','#6c4826',1.5);
    }
    if(run.found?.['beam'+stage])return;
    ctx.save();ctx.translate(q.x,q.y-23+Math.sin(time*3)*3);
    bloom(0,0,56,q.c,.48);
    poly([-17,-9,-10,-16,13,-15,18,-7,17,11,-16,11],'#ab5635','#241d23',2);
    box(-16,-8,33,6,'#f8bf63');box(-3,-15,6,26,'#ffdb8a');circle(0,-3,5,'#77382d','#ffe7a2',1.5);
    for(let j=0;j<3;j++)circle(23*Math.sin(j*2+time),-15-(j*20+time*21)%30,1.6,q.c);
    ctx.restore();
  }

  // Every approach is measured from the old switch. Keep horizontal checkpoint
  // coordinates and chest slots stable while changing the ground underneath.
