  function wheelwork(x,y,r,t,accent,dial=false){
    ctx.save();ctx.translate(x,y);ctx.scale(r/60,r/60);
    const metal=lg(-62,-55,60,48,'#dfba79','#82613d','#b19160');
    circle(0,0,57,'rgba(17,22,31,.51)','#302329',5);
    circle(0,0,55,null,metal,5);circle(0,0,46,null,'#bf9256',1.4);
    ctx.save();ctx.rotate(dial?0:t);
    for(let j=0;j<24;j++){
      if(!dial){
        box(-3.6,-63,7.2,6,'#98764e');box(-3.6,-63,7.2,1.5,'#d5b473');
        if(j%4===0)poly([-3,-10,-2,-46,2,-46,3,-10],metal,'#392a24',1.5);
      }else line([0,-50,0,j%2?-45:-39],j%2?1.1:2.5,accent);
      if(j%3===0)circle(0,-55,1.35,'#ffe9be');
      ctx.rotate(TAU/24);
    }
    ctx.restore();
    if(dial){
      ctx.save();ctx.rotate(t);
      poly([-2,12,-1,-33,0,-46,2,-33,2,12],accent,'#49312b',1.1);
      ctx.rotate(-2-t*.88);poly([-3,6,-3,-21,0,-29,3,-21,3,6],'#dba364','#2a2127',1.2);ctx.restore();
    }
    circle(0,0,12,metal,'#302327',2);circle(0,0,8,'#372d2c','#e6bd78',1.25);circle(0,0,4,accent);ctx.restore();
  }
  function vaultFlag(x,y,size,color,t,long){
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);
    const k=Math.sin(t*2+x*.02)*5,tail=long?67:42;
    line([0,0,0,-69],3.4,'#79513d','#2c2531');
    poly([1,-63,23,-61+k*.5,tail,-63+k,tail-11,-51+k,tail,-38+k,22,-37+k*.5,1,-39],color,'#2d2730',1.6);
    line([3,-61,21,-59+k*.5,tail-3,-61+k],1.2,'#ffe1a2');
    poly([8,-51,16,-57,24,-50,16,-43],'#fff0c0');circle(0,-70,4,'#e9bc7e','#472925',1.3);
    ctx.restore();
  }
  function vaultMasonry(r,view){
    const {left,right,top,bottom}=view,{plan:q,clock:t}=r;
    const c=q.c,seed=rng(847+stage*19+secrets.indexOf(r.door));
    const isPump=q.skin==='pump'||q.skin==='river',isWind=L.theme==='ramparts',isChoir=L.theme==='ossuary',isClock=L.theme==='tower';
    ctx.save();ctx.globalAlpha=.68;
    const space=isWind?430:isClock?392:isChoir?272:346;
    for(let j=-1;j<q.w/space+2;j++){
      const x=j*space-25,h=353+Math.round(seed()*98),y=140+Math.round(seed()*47);
      if(x<left-space-90||x>right+260)continue;
      if(isWind){
        const v=y+72+Math.sin(j*5)*83;
        poly([x-32,bottom,x-25,v,x+22,v,x+29,bottom],'#363443');
        for(let i=0;i<3;i++)box(x-27+i*22,v-11,13,16,'#383543');
        for(let n=0;n<3;n++)box(x-5,v+27+n*62,10,29,'#201d2a');
        vaultFlag(x+12,v-8,.9,'#be6340',t,true);
        shape(()=>{ctx.moveTo(x+18,v+30);ctx.quadraticCurveTo(x+space*.5,450,x+space-12,265);},null,'#2b2128',1.5);
      }else if(isPump){
        const tube='#1e3839';
        line([x,top-5,x,y,x+23,y+22,x+space,y+22],18,tube,'#142729');
        line([x-6,top-5,x-6,y,x+15,y+27,x+space,y+27],2,'#738b7c');
        for(let m=0;m<5;m++){box(x+50+m*69,y+7,7,30,'#293c39');box(x+52+m*69,y+8,2,26,'#928561');}
        const ax=x+95,ay=h-42;
        circle(ax,ay,94,'rgba(15,41,47,.82)','#0d1b20',9);circle(ax,ay,84,'#091c24','#52655a',8);
        for(let n=-3;n<=3;n++){const oh=Math.sqrt(78*78-19*19*n*n);line([ax+n*19,ay-oh,ax+n*19,ay+oh],4,'#365456');}
        if(q.skin==='pump')wheelwork(ax,ay,65,t*(.18+r.done*.18),c);
        else for(let n=0;n<11;n++){
          const dx=ax-40+n*8,yy=ay+51+(n*11+t*90)%125;
          line([dx,ay+64,dx+Math.sin(n)*5,540],7,'rgba(97,177,161,.42)');
          line([dx,yy,dx,yy+20],1.4,'#a0d1bb');
        }
      }else if(isClock){
        line([x+42,top-100,x+42,bottom],12,'#2c2529','#19161c');line([x+38,top-60,x+38,bottom],1.5,'#a77b54');
        for(let n=0;n<2;n++)chain(x+133+n*94,Math.floor(top/7)*7,bottom-top+20,'#30222a');
        const cy=h-150;
        wheelwork(x+155,cy,j%2?106:137,t*.13+r.done*1.18,c,q.skin==='dial'&&j%2===0);
        wheelwork(x+290,cy+97,j%2?59:36,-t*.28,c);
      }else{
        const radius=space/2-9;
        const col=lg(x-16,0,x+17,0,'#171c29',T.pilC[1],'#171b25');
        box(x-14,y,28,bottom-y,col);box(x-17,y-9,34,15,'#3b414b');box(x-17,y-9,34,2,T.top[0]);
        shape(()=>{ctx.moveTo(x,y);ctx.quadraticCurveTo(x+9,y-111,x+space/2,y-153);ctx.quadraticCurveTo(x+space-9,y-111,x+space,y)},null,'#161e2d',21);
        shape(()=>{ctx.moveTo(x+5,y+4);ctx.quadraticCurveTo(x+16,y-103,x+space/2,y-144);ctx.quadraticCurveTo(x+space-16,y-103,x+space-5,y+4)},null,'#6b6466',2.5);
        if(isChoir){
          const cx=x+space/2,cy=y+20;
          ctx.save();ctx.translate(cx,cy);ctx.rotate(t*.043);
          circle(0,0,69,'rgba(44,46,88,.68)',c,1.8);circle(0,0,59,null,'#988b94',2);
          for(let n=0;n<12;n++){
            poly([-11,-38,0,-58,11,-38,0,-9],n%2?'#5b689a':'#707198',c,1.3);
            circle(0,-64,1.7,c);ctx.rotate(TAU/12);
          }
          circle(0,0,12,'#594a68',c,2);ctx.restore();
          for(let n=0;n<5;n++){const xx=x+36+n*48,yy=cy+140+(n%2)*22;box(xx-3,yy,6,92,'#7a716a');fl(xx,yy,.47,[c,'#e3ceff','#fff']);}
        }else if(q.skin==='bars'){
          for(let n=-5;n<=5;n++){
            const xx=x+space*.5+n*25,yy=y-135+68*Math.pow((n/5)**2,.7);
            line([xx,yy,xx,bottom],5,'#151e29');line([xx-1.4,yy,xx-1.4,bottom],1,'#5e6971');
          }
          for(const v of [y+9,y+155])line([x+9,v,x+space-8,v],6,'#192635');
        }else{
          wheelwork(x+radius,y+44,74,t*.3,c);
          chain(x+radius-72,y+44,360,'#565055');chain(x+radius+72,y+44,360,'#565055');
        }
        const lp=x+36,ly=y+53+Math.cos(j)*42;
        chain(lp,Math.floor(top/7)*7,ly-top,'#372f32');
        box(lp-6,ly,12,22,'#342624');fl(lp,ly+17,.64);
        bloom(lp,ly+10,57,c,.31);
      }
    }
    ctx.restore();
  }
  function vaultSurface(r,a,view){
    const {x,y,w,k}=a,{plan:q,clock:t}=r;
    if(x+w<view.left-38||x>view.right+38)return;
    if(a.off&&k!=='veil')return;
    const metal=k==='grate'||k==='rise'||k==='hoist',wood=k==='beam'||k==='raft'||k==='crack',glass=k==='veil',bank=k==='bank';
    const top=glass?q.c:k==='crack'?'#ffaf87':metal?'#9fd1c9':wood?'#e9bc80':'#d8c397';
    ctx.save();ctx.globalAlpha=a.opacity;
    if(k==='crack'&&a.breakT>0)ctx.translate(Math.sin(t*56)*1.75,1);
    if(k==='hoist'||k==='rise'){
      for(const xx of [x+11,x+w-11]){
        line([xx,view.top-10,xx,a.y0+Math.max(0,a.amp)+42],4,'#20212a');
        chain(xx,Math.floor(view.top/7)*7+(y%7),y-view.top,'#93704e');
        circle(xx,y-5,7,'#2c2e37','#ba9b65',2);
        circle(xx,y-5,2.5,q.c);
      }
      line([x+9,y-7,x+9,y-27,x+w-9,y-27,x+w-9,y-7],2,'#594738');
    }
    if(bank){
      const hh=view.bottom-y+25;
      box(x,y,w,hh,'#0e1820');patRect(floorPat(),x,y+7,w,Math.min(180,hh),0);
      for(let n=13;n<w-43;n+=63){
        const ax=x+n+22;
        shape(()=>{ctx.moveTo(ax-18,y+149);ctx.lineTo(ax-18,y+61);ctx.arc(ax,y+61,18,Math.PI,0);ctx.lineTo(ax+18,y+149);},'#0e1921','#30373b',3);
        line([ax-16,y+60,ax-16,y+114],1,'#595556');
      }
      box(x,y,w,hh,lg(0,y,0,y+132,'#0b122000','#0a1322'));
    }else if(k==='raft'){
      poly([x-5,y+5,x+9,y+35,x+w-13,y+35,x+w+5,y+4],'#623f2a',OL,2);
      line([x+5,y+20,x+w-5,y+20],2,'#ae804b');oval(x+w/2,y+44,w*.52,3,'rgba(120,229,217,.2)');
      for(const s of [x+18,x+w-23]){box(s-3,y-36,7,38,'#63513b');line([s-6,y-32,s+6,y-32],2,'#d5b67b');}
    }else if(wood||metal){
      for(const s of [1,-1]){
        const xx=x+(s<0?w-14:14);
        poly([xx-5,y+12,xx+s*45,y+12,xx,y+42],metal?'#455057':'#563b33',OL,1.45);
        line([xx+s*8,y+32,xx+s*32,y+16],2,metal?'#858b79':'#936444');circle(xx,y+22,2,'#b8a47b');
      }
    }else{
      poly([x+5,y+13,x+w-6,y+13,x+w-22,y+32,x+w*.64,y+37,x+w*.56,y+47,x+w*.26,y+32,x+11,y+36],glass?'#41425b':T.stone[1],OL,1.5);
      for(let n=0;n<4;n++){
        const f=x+18+n*(w-31)/4,h=18+(n*23+x)%14;
        poly([f,y+20,f+17,y+20,f+7,y+h+14],glass?'#777395':T.stone[0],OL,.8);
      }
    }
    box(x-1,y-1,w+2,22,'#10151e');
    box(x,y+2,w,15,lg(0,y,0,y+22,wood?'#a8794e':metal?'#6c817c':glass?'#7069a1':T.stone[1],wood?'#50322c':T.stone[0]));
    if(!wood&&!metal&&!glass)patRect(stonePat(),x+1,y+4,w-2,14,0);
    box(x,y,w,3,top);box(x,y+3,w,1,'#fffce692');
    for(let n=0;n<w-17;n+=metal?17:wood?28:39){
      const xx=x+n+7;
      if(metal){box(xx,y+7,10,7,'#28343a');line([xx,y+14,xx+10,y+14],1,'#a28960');}
      else{line([xx,y+5,xx-3,y+17],1.3,OL);line([xx+1.5,y+6,xx-1.5,y+16],.8,'#c7c9ad70');}
    }
    for(const dx of [6,w-13]){
      box(x+dx,y-2,8,23,metal?'#745947':'#50403b');circle(x+dx+4,y+7,2,'#e4c384',OL,.8);
    }
    if(k==='crack'){
      for(let u=13;u<w-8;u+=33)line([x+u,y,x+u+5,y+6,x+u-1,y+10,x+u+2,y+17],2,'#331c22');
      line([x+5,y+16,x+w-5,y+16],3,'#cc563e',OL);
      if(a.breakT>0)box(x+4,y+14,(w-8)*clamp((a.breakT-2.3)/.75,0,1),3,'#fff2a6');
    }
    if(k==='wind'){
      const xc=vaultX(a);
      box(xc-55,y-2,110,20,'#263e49');for(let n=-4;n<=4;n++)box(xc+12*n,y-2,6,17,'#8ecac4');
      for(let n=0;n<16;n++){
        const sy=(n*31+t*216)%201,xx=xc-53+(n*13)%112+Math.sin(t*3+n*.3)*9;
        ctx.globalAlpha=.77*(1-sy/223);
        line([xx,y-sy,xx+4,y-sy-23],1.6,'#d7fff3');
      }
      ctx.globalAlpha=.91;for(const off of [34,54,74]){const yy=y-off-(t*40)%20;line([xc-15,yy,xc,yy-11,xc+15,yy],3,'#d3fff0','#2a595a');}
    }
    ctx.restore();
  }
  function vaultFrame(x,y,scaleX,glow,t){
    ctx.save();ctx.translate(x,y);ctx.scale(scaleX,scaleX);
    shape(()=>{ctx.moveTo(-38,0);ctx.lineTo(-38,-72);ctx.arc(0,-72,38,Math.PI,TAU);ctx.lineTo(38,0);ctx.closePath();},lg(0,-104,0,0,'#171e30','#295769','#d89a51'),OL,3);
    for(let i=0;i<11;i++){
      const a=Math.PI+i*Math.PI/11+.01,b=a+Math.PI/11-.018;
      const v=(a,r)=>[Math.cos(a)*r,-72+Math.sin(a)*r];
      poly([...v(a,39),...v(a,55),...v(b,55),...v(b,39)],i===5?'#b59963':T.pilC[i%2?1:0],OL,1.2);
      line([...v(a,40),...v(b,40)],1.6,'#c2b083');
    }
    for(const j of [-1,1]){
      const xx=j*46-8;
      for(let n=0;n<4;n++){box(xx,-72+n*18,16,17,T.pilC[1]);box(xx,-72+n*18,16,2,'#948569');}
      box(xx-3,-79,22,9,'#86694d');box(xx-3,-10,22,10,'#86694d');
    }
    for(let i=0;i<5;i++)line([-22-i*3,-26+i*6,22+i*3,-26+i*6],3,'#948366',OL);
    bloom(0,-65,90,glow,.27);const ox=Math.sin(t*2)*4;
    line([ox+12,-59,ox-11,-59,ox-1,-70],3,'#fff3cf');line([ox-11,-59,ox-1,-49],3,'#fff3cf');ctx.restore();
  }
  function vaultNode(r,n){
    const {plan:q,clock:t}=r,{a,j}=n,x=vaultX(a),y=a.y,k=q.mode;
    const on=vaultLit(r,n),next=r.order[r.done]===j,live=on||next,bronze=on?'#82ebc8':next?'#ffd17a':'#877765',tint=on?'#80ffcd':'#ffe5a2';
    ctx.save();ctx.translate(x,y);if(n.pulse<0)ctx.translate(Math.sin(t*47)*3,0);
    if(live)bloom(0,-36,65,tint,on?.24:.36);
    if(k==='lamp'){
      poly([-18,0,-14,-8,-7,-11,-6,-32,-15,-39,15,-39,6,-32,7,-11,14,-8,18,0],'#504538',OL,2);
      line([-16,-39,16,-39],4,bronze,OL);line([-4,-32,-4,-12],2,'#ceae72');
      if(on){bloom(0,-49,84,'#ffac50',.5);fl(0,-40,1.7+.12*Math.sin(t*5));}
      else {chain(0,-56,15,'#bdab7b');circle(0,-55,5,next?'#ffd581':'#695b4b',OL,1);}
    }else if(k==='float'||k==='wind'){
      if(!on){
        ctx.translate(0,-44+4*Math.sin(t*3+.5*x));
        if(k==='wind'){stamp(0,0,false);}
        else{
          bloom(0,0,45,q.c,.75);poly([-21,1,0,7,23,1,10,13,-9,13],'#96d6bb','#103b41',1);
          fl(0,3,1.12,[q.c,'#c5fff3','#fff8ca']);sparkle2(12,-9,3,'#fff4bc');
        }
      }else sparkle2(0,-7,5,'#a7ffe9');
    }else if(k==='plate'){
      box(-41,-6,82,9,'#38364a');box(-34,-5,68,4,bronze);
      if(!on)box(-34,-5,68*clamp(n.hold/.24,0,1),4,'#fff7d4');
      for(const dx of [-34,34]){
        line([dx,-5,dx,-23],5,'#e3c8aa',OL);
        if(on)fl(dx,-25,.87,[q.c,'#e7dbff','#fff']);
      }
      if(on)bloom(0,-18,65,q.c,.64);
    }else if(k==='chime'){
      for(const dx of [-29,29])line([dx,-2,dx,-65],5,'#654c4c',OL);
      line([-35,-63,35,-63],5,bronze,OL);circle(0,-54,5,null,bronze,2);
      ctx.save();ctx.translate(0,-33);ctx.rotate(Math.sin(n.pulse*21)*Math.max(n.pulse,0)*.47);
      circle(0,15,5,bronze,OL,1.5);ctx.scale(.61,.61);bellArt('#73644c',bronze,'#fff6c4');line([-28,21,27,21],2.4,'#fff9d4');ctx.restore();
    }else if(k==='flag'){
      vaultFlag(-5,0,1,on?'#328c77':next?'#c87538':'#50484e',t,true);
    }else{
      box(-13,-31,26,31,'#3c3433');line([-19,-4,19,-4],5,'#a97a54',OL);
      if(k==='lever'){line([0,-28,on?21:-21,-61],5,'#bb9963',OL);circle(on?21:-21,-61,8,bronze,OL,2);circle(0,-27,12,'#836a4d',OL,1.8);circle(0,-27,5,bronze);}
      else wheelwork(0,-34,26,(on?t*.75:0)+n.pulse*2,bronze,k==='hands');
    }
    if(k!=='float'&&k!=='wind'&&!vaultDone(r)){
      const cy=(k==='plate'?-48:-88)+Math.sin(t*3+j)*2;
      if(q.sequence){
        circle(0,cy,14,'#122631',bronze,2);text(String(j+1),0,cy+5,16,next?'#ffefb8':'#dee0d4','center');
      }
      if(next){
        const h=cy-(q.sequence?24:0);
        poly([-8,h-7,8,h-7,0,h+3],'#ffe2a1','#52361e',1.7);
        sparkle2(0,h-15,6,'#fff7ce');
      }
    }
    ctx.restore();
  }
  function vaultPlinth(r){
    const a=r.prize,x=vaultX(a),y=a.y,c=r.plan.c,on=vaultDone(r),taken=r.door.claimed;
    ctx.save();ctx.translate(x,y);
    if(taken){vaultFrame(0,0,.73,c,r.clock);ctx.restore();return;}
    const bronze=on?'#e2b971':'#6c655e';
    for(const sign of [-1,1]){
      const xx=38*sign;poly([xx-6,0,xx,-82,xx+6,0],'#484348',OL,1.7);
      circle(xx,-70,6,bronze,OL,1.5);if(on)fl(xx,-75,.71);
    }
    for(let i=0;i<3;i++){box(-41+i*6,-7-i*7,82-i*12,7,i%2?T.pilC[0]:T.pilC[1]);box(-41+i*6,-7-i*7,82-i*12,1.8,bronze);}
    box(-20,-35,40,14,T.stone[1]);box(-25,-38,50,6,bronze);
    const icon={shard:'shard',blue:'blueprint',relic:'tassel',embers:'ember'}[r.door.reward];
    const float=-68+Math.sin(r.clock*3)*4;
    if(on){
      bloom(0,float,87,'#ffca78',.67);
      for(let k=0;k<10;k++)sparkle2(Math.sin(k*8+r.clock)*31,-40-(r.clock*33+k*19)%81,2+(k%3),'#ffe9ac');
      drawArt(icon,0,float,45);
    }else{
      drawArt(icon,0,float,36,.62);
      for(const sign of [-1,1])line([-36,-68+sign*20,36,-68-sign*20],3,'#705d4c',OL);
      circle(0,-68,11,'#463b34','#b0925e',2);circle(0,-71,3,'#100f1f');box(-1.8,-71,3.6,8,'#100f1f');
    }
    ctx.restore();
  }
  function vaultTraveler(r){
    const b=r.body,P=heroPal(),x=vaultX(b),y=vaultY(b),f=b.face,t=r.clock;
    const move=Math.abs(b.vx)/250,dy=b.ground?Math.abs(Math.sin(r.stride))*move*2+r.landing*12:-2;
    let shadow=Infinity;
    for(const a of r.tiles)if(!a.off&&x>=a.x&&x<a.x+a.w&&a.y>=y-1)shadow=Math.min(shadow,a.y);
    if(shadow-y<180)footShadow(x,shadow,19,.38*(1-(shadow-y)/180));
    ctx.save();ctx.translate(x,y+dy);ctx.scale(f,1);
    const trail=10+move*14,drift=Math.sin(t*5)*4+clamp(-b.vy*.028,-12,15);
    shape(()=>{ctx.moveTo(-4,-23);ctx.quadraticCurveTo(-17,-18,-trail-21,-26+drift);ctx.lineTo(-trail-14,-27+drift);ctx.lineTo(-trail-21,-33+drift);ctx.quadraticCurveTo(-18,-27,-5,-31);ctx.closePath();},P.scarfDark,OL,1);
    ctx.rotate(b.ground?move*.11:clamp(-b.vy/540,-1,1)*.12);
    if(p.char==='bow')quiver();drawGhost(P,t*6+r.stride,0);drawMantle(p.char,P);heroGear(p.char);
    ghostEmber(P,move<.02);heroWeapon(p.char,P,null,!b.ground,move);ctx.restore();
    const x0=x-f*34,y0=y-54+Math.sin(t*3)*4;
    bloom(x0,y0-3,34,'#ffbc67',.55);fl(x0,y0,.69);
  }
  function drawSecretRoom(){
    const r=secretRoom,q=r.plan,t=r.clock,b=r.body;
    const z=tall?W/522:Math.min(1.5,H/(coarse()?560:519));
    const width=W/z,height=H/z;
    const left=width>=q.w?(q.w-width)*.5:clamp(vaultX(b)-width*.45,0,q.w-width);
    const top0=493-height*(tall?.66:.84),aim=Math.min(top0,b.y-height*(tall?.37:.265));
    if(r.top==null||r.viewH!==height||r.recover>.34)r.top=aim;
    if(r.drawAt!==t){r.top+=(aim-r.top)*(1-Math.exp(-10*Math.min(.1,t-(r.drawAt||0))));r.drawAt=t;}
    const top=r.top,right=left+width,bottom=top+height;r.viewH=height;
    const view={left,right,top,bottom};
    ctx.save();ctx.setTransform(scale,0,0,scale,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.imageSmoothingEnabled=true;
    box(0,0,W,H,lg(0,0,0,H,T.wall[0],T.stone[0],'#0c1420'));
    const art=scenePainting(q.art);
    if(art)paintBackdrop(art,-H*.05,H*1.1,.12+clamp(left/(q.w-width||1),0,1)*.74,1.12);
    box(0,0,W,H,lg(0,0,0,H,'rgba(5,11,22,.5)','rgba(17,22,32,.25)','rgba(8,13,23,.68)'));
    ctx.save();ctx.scale(z,z);ctx.translate(-left*.79,-top*.8);
    vaultMasonry(r,{left:left*.79,right:left*.79+width,top:top*.8,bottom:top*.8+height});ctx.restore();
    if(!lowFx)for(let j=0;j<27;j++){
      const xx=((j*89+t*9-left*.39)%(W+34)+W+34)%(W+34)-16;
      const yy=(j*373+H-t*8%H+Math.sin(t+j)*5)%H;
      ctx.globalAlpha=.4+.36*Math.cos(t*1.7+j);circle(xx,yy,j%4===0?2:1,q.c);
    }
    ctx.globalAlpha=1;
    const vignette=ctx.createRadialGradient(W/2,H*.51,H*.27,W/2,H*.48,Math.hypot(W,H)*.58);
    vignette.addColorStop(0,'rgba(7,13,24,0)');vignette.addColorStop(1,'rgba(4,8,20,.64)');box(0,0,W,H,vignette);
    ctx.save();ctx.scale(z,z);ctx.translate(-left,-top);
    const pump=q.skin==='pump',river=q.skin==='river';
    if(pump||river){
      const ax=pump?1072:left,yy=river?463:r.water;
      box(ax,yy,Math.max(0,right-ax),bottom-yy,lg(0,yy,0,yy+120,'#347573cc','#123d44','#0b1a2c'));
      for(let j=0;j<22&&right>ax;j++){
        const y=yy+j*3,dx=9*Math.sin(t*1.56+j*16);
        line([ax+5+dx+j*89%width,y,ax+dx+j*89%width+33,y],1.3,'#88dac577');
      }
      if(ax<right)line([ax,yy,right,yy],2,'#86ddc5');
    }else box(left,483,width,bottom-483,lg(0,482,0,575,'#101a2900','#081220'));
    for(const a of r.tiles)vaultSurface(r,a,view);
    vaultFrame(99,r.tiles[0].y,.86,q.c,t);
    if(!r.prize.off)vaultPlinth(r);
    for(const n of r.nodes)vaultNode(r,n);
    for(const w of r.waves){
      const f=w.life/w.max;
      ctx.save();ctx.globalAlpha=f;circle(w.x,w.y,8+64*(1-f),null,w.col,2.6*f+.2);
      for(let j=0;j<10;j++)sparkle2(w.x+Math.cos(j*TAU*.1)*72*(1-f),w.y+Math.sin(j*TAU*.1)*52*(1-f)-25*(1-f),4*f,w.col);ctx.restore();
    }
    vaultTraveler(r);
    if(!r.door.claimed){
      const a=vaultTarget(r),x=vaultX(a);
      if(x<left+16||x>right-16){
        const f=x<left?-1:1,ox=f<0?left+27:right-27,oy=clamp(a.y-52,top+height*.35,top+height*.71);
        ctx.save();ctx.translate(ox+f*Math.sin(t*4)*4,oy);ctx.scale(f,1);
        circle(0,0,15,'#162431cc','#f9d28e',1.5);
        line([-3,-6,4,0,-3,6],2.6,'#ffe1af');ctx.restore();
      }
    }
    ctx.restore();
    if(r.recover>.0)box(0,0,W,H,'rgba(163,220,237,'+r.recover*.42+')');
    ctx.restore();
  }

  // 暗格的假墙：比旁边的砖略新的一块墙，一道细裂纹；挨刀以后裂纹变多，塌了以后是一个黑黢黢的拱龛
