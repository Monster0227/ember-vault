  function drawWorldLandmark(){
    if(L.rest||L.arena)return;
    const x=1850;
    if(x<cam-260||x>cam+W+260)return;
    ctx.save();ctx.translate(x,0);ctx.globalAlpha*=.78;
    if(L.theme==='prison'){
      // The bell well is open to the gallery behind it.
      ctx.strokeStyle='#384953';ctx.lineWidth=10;ctx.beginPath();
      ctx.moveTo(-78,424);ctx.lineTo(-78,320);ctx.arc(0,320,78,Math.PI,TAU);ctx.lineTo(78,424);ctx.stroke();
      for(let i=-2;i<=2;i++){
        const dx=i*25,top=320-Math.sqrt(78*78-dx*dx);
        line([dx,top+4,dx,416],3,'#38454c');
      }
      line([-81,419,81,419],6,'#657078','#303b41');
      for(const dx of [-78,78])for(let y=330;y<=400;y+=28)line([dx-4,y,dx+4,y],2,'#73818a');
    }else if(L.theme==='sewers'){
      line([-105,208,54,208,65,220,65,265],14,'#435c53','#344841');
      for(const dx of [-77,-25,28])line([dx,201,dx,215],3,'#879185');
      oval(65,267,10,4,'#172f29','#7c9282',2);
      for(let i=0;i<3;i++){
        const t=(time*.65+i/3)%1;
        line([65+i*2,270+160*t*t,65+i*2,273+161*t*t],1.5,'rgba(174,205,178,.63)');
      }
    }else if(L.theme==='ramparts'){
      for(const [dx,rows] of [[-134,3],[-92,2],[70,2],[112,4]]){
        for(let row=0;row<rows;row++){
          const bx=dx+(row%2)*2,y=FLOOR-(row+1)*15;
          box(bx,y,41,14,row%2?'#694f53':'#755858');
          box(bx+1,y,39,2,'#a78174');box(bx+(row%2?12:28),y+2,1,12,'#55434a');
        }
      }
      line([128,420,128,306],3,'#8e7768','#55454b');
      const sway=Math.sin(time*1.5)*4;
      poly([129,307,148,311+sway,177,309+sway,161,319+sway,171,324+sway,146,324,129,319],'#954c48','#684449',1);
    }else if(L.theme==='ossuary'){
      for(const [dx,top] of [[-92,391],[-57,411],[64,397],[96,378]]){
        poly([dx-10,FLOOR,dx-8,top+8,dx,top,dx+8,top+8,dx+10,FLOOR],'#58505b','#79717b',1.5);
        line([dx-3,top+17,dx+3,top+17],1.5,'#b19d8c');
      }
      ctx.strokeStyle='#948789';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-92,399);ctx.quadraticCurveTo(4,444,96,388);ctx.stroke();
    }else if(L.theme==='tower'){
      ctx.translate(0,265);ctx.rotate(time*.08);
      ctx.strokeStyle='#7c644e';ctx.lineWidth=9;ctx.beginPath();ctx.arc(0,0,85,0,TAU);ctx.stroke();
      for(let i=0;i<8;i++){
        ctx.rotate(TAU/8);line([9,0,81,0],4,'#a68561');box(85,-5,9,10,'#77604a');
      }
      circle(0,0,10,'#896d50','#5f4d3c',3);
    }
    ctx.restore();
  }
  // 首领房的背景：每位首领一座自己的场地
  function bellShape(x,y,s,fill,stroke,lw){shape(()=>{ctx.moveTo(x,y-10*s);ctx.bezierCurveTo(x-7*s,y-10*s,x-8*s,y,x-9*s,y+6*s);ctx.lineTo(x+9*s,y+6*s);ctx.bezierCurveTo(x+8*s,y,x+7*s,y-10*s,x,y-10*s);},fill,stroke,lw);}
  function drawBossArena(){const k=L.bossKind,cx=1125;if(cx<cam-480||cx>cam+W+480)return;ctx.save();
    if(k==='lock'){   // 锁门兽庭：一扇被锁链交叉封死的巨大铁门，门上挂着更大的一把锁；高窗透进冷光
      box(cx-262,92,524,388,'#121a22');for(const s of [-1,1]){const x0=cx+(s<0?-232:6);shape(()=>ctx.rect(x0,124,226,356),lg(x0,124,x0+226,480,'#2c3a46','#1b2530'),'#0a0e14',3);for(let j=0;j<4;j++)box(x0,168+j*84,226,6,'#3b4a56');for(let i=0;i<4;i++)for(let j=0;j<7;j++)circle(x0+28+i*57,146+j*48,3,'#5d6c78','#0a0e14',1);}
      ctx.strokeStyle='#4a5a66';ctx.lineWidth=22;ctx.beginPath();ctx.moveTo(cx-246,480);ctx.lineTo(cx-246,186);ctx.quadraticCurveTo(cx,30,cx+246,186);ctx.lineTo(cx+246,480);ctx.stroke();ctx.strokeStyle='#2c3a44';ctx.lineWidth=6;ctx.stroke();
      const release=1-sealK;
      if(release>0){
        const gap=9*release;
        box(cx-gap,126,gap*2,354,lg(cx-gap,126,cx+gap,126,'#182530','#9ab9b7','#293a42'));
        poly([cx-gap,478,cx+gap,478,cx+62*release,488,cx-42*release,488],'rgba(179,205,182,.24)');
      }
      for(const s of [-1,1])for(let i=0;i<=46;i++){
        const u=i/46,anchor=cx-s*222;
        const x=anchor+s*444*u*(1-release)+Math.sin(time*1.7+u)*3*u*release;
        const y=Math.min(FLOOR-3,150+u*(240+239*release)+Math.sin(u*Math.PI)*34*(1-release));
        if(y<FLOOR-3)link(x,y,(i%2?.48:2.05)*s+release*s,'#6a7680',5.6);
      }
      ctx.save();ctx.translate(cx-12*release,156+20*release);padlock(LOCK,release>.4,.48);ctx.restore();
      for(const s of [-1,1]){const wx=cx+s*352;box(wx-18,118,36,76,'#0a1016');ctx.fillStyle='rgba(150,200,230,.32)';ctx.fillRect(wx-13,123,26,66);for(let i=-1;i<=1;i++)box(wx+i*9-1,123,2,66,'#2c3a44');addLight(wx-cam,160,100,'#9ac8e0',.25);}
      addLight(cx-cam,270,250,'#8fb0c0',.1);}
    else if(k==='brood'){   // 溺灯蓄水池：圆形池壁、三根往下淌绿水的出水管、远处漂着熄灭的灯
      circle(cx,300,334,'#0c2018');circle(cx,300,302,'#11301f');ctx.strokeStyle='#2c4a36';ctx.lineWidth=10;ctx.beginPath();ctx.arc(cx,300,302,Math.PI,0);ctx.stroke();for(let i=0;i<11;i++){const a=Math.PI+i*Math.PI/10;box(cx+Math.cos(a)*302-7,300+Math.sin(a)*302-7,14,14,'#2c4a36');}
      [-200,0,200].forEach((o,i)=>{const x=cx+o;circle(x,170,30,'#1c3628','#4f7a58',6);circle(x,170,20,'#071009');ctx.fillStyle='rgba(120,210,90,.3)';ctx.fillRect(x-12,176,24,304);ctx.fillStyle='rgba(210,255,170,.5)';for(let j=0;j<5;j++){const yy=180+((time*90+j*60+i*30)%290);ctx.fillRect(x-6+Math.sin(j)*4,yy,3,14);}addLight(x-cam,300,80,'#82d466',.15);});
      ctx.fillStyle='rgba(40,90,50,.5)';ctx.fillRect(cx-332,436,664,44);for(let i=0;i<7;i++){const x=cx-280+i*92+Math.sin(time*.6+i)*6,y=440+Math.sin(time*1.4+i)*2;ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(time+i)*.15);shape(()=>ctx.rect(-6,-14,12,14),i%3===0?'#4a6a40':'#2f3f2c',OL,1.4);shape(()=>{ctx.moveTo(-8,-14);ctx.lineTo(8,-14);ctx.lineTo(3,-19);ctx.lineTo(-3,-19);ctx.closePath();},'#6a5a3a',OL,1.2);ctx.restore();}
      for(let i=0;i<9;i++){const x=cx-320+i*80,len=60+(i*37)%70;ctx.strokeStyle='#2f5a2a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,36);ctx.quadraticCurveTo(x+Math.sin(time+i)*8,36+len*.6,x+Math.sin(time*1.3+i)*12,36+len);ctx.stroke();}
      addLight(cx-cam,330,280,'#8fd76a',.14);}
    else if(k==='standard'){   // 无名者祭场：骨墙、梁上垂下的残旗、绘着沉钟的彩窗、断剑祭坛；二阶段墙边浮现昔日城卫的影子
      box(cx-332,78,664,402,'#191322');for(let r=0;r<4;r++)for(let i=0;i<12;i++){const x=cx-300+i*54+(r%2)*27,y=300+r*40;circle(x,y,7,'#4a4054','#120d18',1.4);circle(x-2.4,y-1,1.6,'#0c0810');circle(x+2.4,y-1,1.6,'#0c0810');}
      ctx.save();ctx.translate(cx,190);shape(()=>{ctx.moveTo(-72,92);ctx.lineTo(-72,-20);ctx.quadraticCurveTo(0,-114,72,-20);ctx.lineTo(72,92);ctx.closePath();},lg(0,-92,0,92,'#6a4a9a','#3a2a5a','#20162e'),'#0c0810',5);ctx.globalAlpha=.85;bellShape(0,10,2.2,'#e8c87a','#0c0810',2);ctx.globalAlpha=1;for(let i=-1;i<=1;i++)line([i*36,-62,i*36,92],3,'#0c0810');line([-72,24,72,24],3,'#0c0810');ctx.restore();addLight(cx-cam,190,170,'#b48aff',.2);
      box(cx-342,66,684,12,'#2a2034');for(let i=0;i<6;i++){const x=cx-290+i*116,sw=Math.sin(time*1.1+i)*5,h=150+(i%2)*40;shape(()=>{ctx.moveTo(x-22,78);ctx.lineTo(x+22,78);ctx.lineTo(x+22+sw,78+h);ctx.lineTo(x+10+sw,78+h-14);ctx.lineTo(x+sw*.5,78+h+4);ctx.lineTo(x-10+sw,78+h-18);ctx.lineTo(x-22+sw,78+h);ctx.closePath();},i%2?'#4c1a30':'#3b2a4f','#0c0810',2);bellShape(x+sw*.3,128,1,null,'#a88a50',1.6);}
      shape(()=>ctx.rect(cx-72,420,144,60),lg(0,420,0,480,'#4a4058','#2a2234'),'#0c0810',2);candleStick(cx-56,420,14);candleStick(cx+56,420,18);candleStick(cx-40,420,10);line([cx+2,420,cx+8,356],4,'#9aa4aa','#0c0810');line([cx-8,392,cx+14,396],3,'#a88a50','#0c0810');
      const b=enemies.find(e=>e.type==='boss');if(b&&b.rage&&!b.dead){ctx.globalAlpha=.16+.06*Math.sin(time*2);for(let i=0;i<8;i++){const x=cx-320+i*92,y=FLOOR;ctx.fillStyle='#c9a8ff';ctx.fillRect(x-7,y-58,14,44);circle(x,y-66,7,'#c9a8ff');line([x+10,y-10,x+10,y-110],2,'#c9a8ff');poly([x+6,y-110,x+14,y-110,x+10,y-124],'#c9a8ff');}ctx.globalAlpha=1;}}
    else{   // 沉钟之心：大表盘、齿轮、一排吊笼里关着魂火（典狱长倒下后笼门打开）
      drawBossClock(cx,236);
      gear(cx-300,150,90,14,time*.2,'#2a1d14');gear(cx+312,320,70,12,-time*.26,'#2a1d14');gear(cx+262,108,50,10,time*.3,'#3a271a');
      const freed=enemies.some(e=>e.type==='boss'&&e.dead);for(let i=0;i<5;i++){const x=cx-264+i*132,len=60+(i%2)*40,sw=Math.sin(time*.8+i)*.05;ctx.save();ctx.translate(x,20);ctx.rotate(sw);chain(0,0,len,'#5a4a3a');ctx.translate(0,len);shape(()=>ctx.rect(-14,0,28,34),'rgba(20,40,40,.7)','#0a0706',2);
        if(!freed){fl(-4,27,.45,['#2fa39b','#8be1ce','#effff9']);fl(5,29,.38,['#2fa39b','#8be1ce','#effff9']);}for(let j=-1;j<=1;j++)line([j*8,0,j*8,34],2,'#8a6a3e');shape(()=>{ctx.moveTo(-17,0);ctx.lineTo(17,0);ctx.lineTo(8,-8);ctx.lineTo(-8,-8);ctx.closePath();},'#8a6a3e','#0a0706',1.6);if(freed)shape(()=>ctx.rect(8,6,12,26),'#8a6a3e','#0a0706',1.2);ctx.restore();if(!freed)addLight(x-cam,20+len+22,40,'#8be1ce',.35);}}
    ctx.restore();}
  // 铁闸：首领战开始时从门楣落下，打倒首领后升起（左边是来路，右边通往下一段）
  function portcullis(x,k){const top=226,y1=top+(FLOOR-top)*k,C=T.pilC;box(x-36,top-28,72,28,C[0]);box(x-36,top-28,72,5,C[1]);box(x-40,top-32,80,6,C[5]);box(x-36,top,9,FLOOR-top,C[2]);box(x+27,top,9,FLOOR-top,C[2]);
    if(y1>top+3){ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(x-27,top,54,y1-top);for(let j=top+20;j<y1-4;j+=34)box(x-27,j,54,3,'#3a434c');for(let i=0;i<5;i++){const bx=x-22+i*11;box(bx-1.6,top,3.2,y1-top,'#3a434c');poly([bx-3,y1,bx+3,y1,bx,y1+8],'#5a646c',OL,1);}}
    else for(let i=0;i<5;i++){const bx=x-22+i*11;poly([bx-3,top,bx+3,top,bx,top+8],'#5a646c',OL,1);}}
  // World-space masonry. The stonework is drawn once per biome. It stays
  // aligned with the floor as the camera moves and clips at every pit edge.
  const vaultTiles=new Map();
  function vaultTile(theme){
    if(vaultTiles.has(theme))return vaultTiles.get(theme);
    const c=document.createElement('canvas'),keep=ctx;
    c.width=1536;c.height=336;
    const stone={
      prison:['#334d5b','#192938','#88a6a8','#dba166'],
      sewers:['#3d5248','#182e30','#92ad88','#9bc58b'],
      ramparts:['#774c43','#372934','#cb9577','#f4be78'],
      ossuary:['#51465e','#231d33','#a496b5','#bb9ad5'],
      tower:['#704c36','#302028','#cd9e6a','#ffc976'],
      rest:['#6e503f','#322533','#c89a6e','#fab963']
    };
    const [face,depth,rim,metal]=stone[theme]||stone.prison;
    try{
      ctx=c.getContext('2d');ctx.scale(2,2);
      const r=rng((theme.length+13)*311+theme.charCodeAt(0));
      function arch(x,y,span){
        const height=span*.72;
        // Recess behind the bridge and voussoirs along its edge.
        ctx.save();ctx.translate(x,y);ctx.scale(1,.76);
        ctx.beginPath();ctx.moveTo(-span,150);ctx.lineTo(-span,0);
        ctx.arc(0,0,span,Math.PI,TAU);ctx.lineTo(span,150);ctx.closePath();
        ctx.fillStyle=lg(0,-span,0,75,'#070d16',depth,'#060b11');ctx.fill();
        ctx.strokeStyle='#060d13';ctx.lineWidth=12;ctx.stroke();
        ctx.save();ctx.clip();
        for(let n=-3;n<=3;n++){
          box(n*14-2,-span,4,195,'#040b12c2');box(n*14-2,-span,1.1,195,rim+'44');
        }
        box(-span,6,span*2,5,'#060b10');box(-span,6,span*2,1,face);
        ctx.restore();
        for(let n=0;n<13;n++){
          const a=Math.PI+n*Math.PI/13+.011,b=a+Math.PI/13-.023;
          ctx.beginPath();ctx.arc(0,0,span+9,a,b);ctx.arc(0,0,span-2,b,a,true);ctx.closePath();
          ctx.fillStyle=n%3===1?face:lg(0,-span,0,0,face,depth);ctx.fill();ctx.strokeStyle='#070d18';ctx.lineWidth=1.3;ctx.stroke();
          ctx.beginPath();ctx.arc(0,0,span+8.5,a,b);ctx.strokeStyle=rim+'70';ctx.lineWidth=.8;ctx.stroke();
        }
        ctx.restore();
        for(const side of [-1,1]){
          const k=x+side*(span+4)-8;
          box(k,y,16,120,depth);box(k+2,y,3,94,face);box(k-4,y-2,24,5,face);box(k-4,y-3,24,1,rim+'88');
        }
        const top=y-height-11;
        poly([x-10,top,x+10,top,x+6,top+20,x-6,top+20],face,'#0c141a',1);
        poly([x,top+4,x+3,top+9,x,top+14,x-3,top+9],metal+'a8');
      }
      for(let k=0;k<4;k++){
        const x=96+k*192;
        arch(x,91,61);
        for(const xx of [x-90,x+83]){
          box(xx,10,7,125,depth);box(xx+1,14,1,87,face);
          box(xx-3,24,13,7,face);box(xx-3,25,13,1,rim+'66');
        }
      }
      // Coping stones have chipped corners and a pale, level walking edge.
      box(0,0,768,13,lg(0,0,0,13,face,depth));
      box(0,12,768,4,'#070d15c0');box(0,15,768,1.5,rim+'6c');
      for(let i=0;i<24;i++){
        const x=i*32;
        box(x,0,31,3,rim+'85');box(x+1,2,30,1.5,face);box(x,4,30,4,face+'90');
        box(x+31,0,1,10,'#0d151cbf');box(x+3,0,7+r()*18,1,'#fff4cd88');
        poly([x+29,8,x+31,4,x+32,11,x+27,10],depth);
        if(r()<.45)line([x+9,1,x+13,4,x+12,7,x+17,10],.7,'#09152099');
        if(i%3===0)circle(x+16,7,1.3,metal+'ab','#141619',.7);
        if(theme==='sewers'||(theme!=='tower'&&r()>.63)){
          let n=3+Math.floor(r()*5);
          for(let j=0;j<n;j++){
            const xx=x+r()*30,len=6+r()*(theme==='sewers'?48:18);
            line([xx,10,xx-1,13+len*.4,xx+1,12+len],.8,theme==='ossuary'?'#8c779877':'#79934d88');
            oval(xx,12+len*.75,1.1,2.6,theme==='sewers'?'#64885a':'#706943');
          }
        }
      }
      if(theme==='tower'||theme==='rest'){
        for(let k=0;k<4;k++){
          const x=k*192+8;
          box(x,14,6,124,'#261b1b');box(x+1,15,3,109,metal+'66');
          for(let q=0;q<3;q++)box(x-2,25+q*33,10,5,'#624532');
        }
      }
      box(0,44,768,124,lg(0,44,0,166,'#050b1400','#060c16a0','#060e17'));
    }finally{ctx=keep;}
    vaultTiles.set(theme,c);return c;
  }
  function drawVaultEdge(x0,x1,top){
    if(lowFx){box(x0,top,x1-x0,1.5,'#fff0c36a');return;}
    const tile=vaultTile(L.rest?'rest':L.theme);
    ctx.save();ctx.beginPath();ctx.rect(x0,top,x1-x0,168);ctx.clip();
    for(let start=Math.floor(x0/768)*768;start<x1;start+=768)ctx.drawImage(tile,start,top,768,168);
    if(p&&Math.abs(p.y+p.h-top)<96&&p.x>x0-100&&p.x<x1+100){
      const x=p.x+p.w/2,y=top-22;
      ctx.globalCompositeOperation='screen';
      box(x-100,y,200,103,rg(x,y,98,'#ffd69048','#ffbd7117','#f0a15200'));
    }
    ctx.restore();
  }
  function drawBossClock(cx,cy){
    ctx.save();ctx.translate(cx,cy);
    circle(0,0,204,'#1a1413','#3f2c23',2);
    circle(0,0,198,null,'#a97a44',1.8);
    circle(0,0,189,rg(0,0,195,'#664329','#34251f','#1b1719'),'#765231',7);
    for(let i=0;i<60;i++){
      const major=i%5===0;
      ctx.rotate(TAU/60);line([0,-178,0,major?-167:-173],major?3:1,major?'#d2a668':'#8d6944');
      if(major)circle(0,-197,3.2,'#c38c52','#371f18',1.2);
    }
    circle(0,0,162,null,'#957448',1);circle(0,0,129,'#1a141168','#936738',2);
    const hours=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    ctx.fillStyle='#dfb16d';ctx.font='bold 19px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';
    hours.forEach((v,i)=>{const a=i*TAU/12;ctx.fillText(v,Math.sin(a)*145,-Math.cos(a)*145);});
    ctx.save();ctx.rotate(time*.022);
    for(let j=0;j<8;j++){
      ctx.rotate(TAU/8);
      poly([0,-122,9,-46,0,-30,-9,-46],'#966c3444','#b78d5270',1.2);
      circle(0,-101,3,'#d2a464');
    }
    ctx.restore();
    circle(0,0,93,null,'#c6934b55',1);circle(0,0,46,null,'#a0773e',1.4);
    for(let i=0;i<2;i++){
      const length=i?133:93;
      ctx.save();ctx.rotate(i?time*.14-1.2:time*.012+.8);
      poly([-4,26,-3,-length+26,-8,-length+24,0,-length,8,-length+24,3,-length+26,4,26],'#b78549','#3d291b',1.5);
      line([0,0,0,-length+12],1,'#ffe3a2');ctx.restore();
    }
    circle(0,0,13,'#815335','#241918',2);circle(0,0,7,'#ffe2a0','#553625',2);
    ctx.restore();
  }
  function drawMantle(ch,P){
    const hood=newPalette[ch]?.scarfDark||null,baseHood=ch==='bell'?'#89512b':ch==='bow'?'#376943':'#236871';
    const light=newPalette[ch]?.scarf||null,baseLight=ch==='bell'?'#d9a65d':ch==='bow'?'#91b85c':'#64b5b5';
    const trim=ch==='lamp'?'#f5d291':'#deb366',drift=Math.sin(time*4+p.walk*.46)*1.7;
    ctx.save();
    shape(()=>{
      ctx.moveTo(-11,-21);ctx.quadraticCurveTo(-15,-14,-17+drift,-3);
      ctx.lineTo(-10+drift,-6);ctx.lineTo(-7,-3);ctx.lineTo(0,-9);ctx.lineTo(6,-6);
      ctx.lineTo(10,-14);ctx.lineTo(9,-20);ctx.closePath();
    },lg(-12,-21,1,-2,light||baseLight,hood||baseHood,'#1b303b'),OL,1.2);
    line([-14+drift,-6,-10+drift,-8,-7,-6,0,-12,6,-9,9,-15],.85,trim);
    line([-10,-20,-8,-15,-11+drift,-8],1,light);
    shape(()=>{ctx.moveTo(-13,-23);ctx.quadraticCurveTo(-4,-18,11,-22);ctx.lineTo(10,-18);ctx.quadraticCurveTo(-4,-14,-13,-18);ctx.closePath();},P.scarf,OL,.85);
    line([-12,-22,-5,-20,7,-21],1,light);
    poly([0,-21,4,-16,0,-10,-4,-16],'#593926',trim,1.1);
    ctx.restore();
  }

  function drawFloor(){const v0=cam-20,v1=cam+W+20,fade=vgrad('floorFade',FLOOR+8,FLOOR+160,[[0,'rgba(10,16,21,0)'],[1,'rgba(10,16,21,.95)']]);
    for(const a of platforms){if(a.h<100||a.solid)continue;const x0=Math.max(a.x,v0),x1=Math.min(a.x+a.w,v1);if(x1<=x0)continue;const top=a.y;
      if(a.trench){ctx.fillStyle='rgba(6,8,12,.9)';ctx.fillRect(x0,FLOOR,x1-x0,top-FLOOR+16);box(a.x,FLOOR,4,top-FLOOR,T.top[1]);box(a.x+a.w-4,FLOOR,4,top-FLOOR,T.top[1]);}
      patRect(floorPat(),x0,top+8,x1-x0,152,0);box(x0,top,x1-x0,4,T.top[0]);box(x0,top+4,x1-x0,4,T.top[1]);ctx.fillStyle=fade;ctx.fillRect(x0,top+8,x1-x0,152);
      drawVaultEdge(x0,x1,top);
      if(viewY+H>FLOOR+158)box(x0,FLOOR+158,x1-x0,viewY+H-FLOOR-156,'#0a1015');
      if(a.x>0){box(a.x,FLOOR,5,150,T.top[1]);poly([a.x,FLOOR+150,a.x+5,FLOOR+150,a.x-4,FLOOR+176],T.top[1]);}if(a.x+a.w<WORLD){box(a.x+a.w-5,FLOOR,5,150,T.top[1]);poly([a.x+a.w,FLOOR+150,a.x+a.w-5,FLOOR+150,a.x+a.w+4,FLOOR+176],T.top[1]);}}
    for(const g of L.gaps)if(g[1]>v0&&g[0]<v1){ctx.fillStyle=vgrad('pit',FLOOR-10,FLOOR+120,[[0,'rgba(8,5,12,.55)'],[.35,'rgba(8,5,12,.93)'],[1,'rgba(8,5,12,.98)']]);ctx.fillRect(g[0],FLOOR-10,g[1]-g[0],viewY+H-FLOOR+30);if(g[2]==='acid')acidLake(g[0],g[1]-g[0]);}
    for(const s of L.acid)if(s[0]+s[1]>v0&&s[0]<v1)acid(s[0],s[1],s.warn);
    for(const d of decor.floor)if(d.x>v0&&d.x<v1)floorProp(d);
    for(const s of L.slopes||[]){if(s[0]+s[1]<v0||s[0]>v1)continue;ctx.beginPath();ctx.moveTo(s[0],FLOOR+6);ctx.lineTo(s[0],s[2]);ctx.lineTo(s[0]+s[1],s[3]);ctx.lineTo(s[0]+s[1],FLOOR+6);ctx.closePath();ctx.fillStyle=T.floor?T.floor[0]:T.top[1];ctx.fill();ctx.strokeStyle=T.top[0];ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(s[0],s[2]);ctx.lineTo(s[0]+s[1],s[3]);ctx.stroke();ctx.strokeStyle=T.top[1];ctx.lineWidth=2;ctx.stroke();}
    for(const b of L.broken||[]){if(b[0]+b[1]<v0||b[0]>v1)continue;for(let x=b[0];x<b[0]+b[1];x+=18){const h=4+(x*7)%9;poly([x,FLOOR,x+10,FLOOR,x+6,FLOOR-h],T.top[0],OL,.8);if((x/18)%3===0)poly([x+4,FLOOR,x+14,FLOOR,x+12,FLOOR+7,x+2,FLOOR+6],'#1a1410');}}}
  function drawTerrain(){for(const a of platforms){if(!a.solid||a.roadGate||a.x+a.w<cam-20||a.x>cam+W+20)continue;patRect(floorPat(),a.x,a.y,a.w,a.h,0);box(a.x,a.y,a.w,5,T.top[0]);box(a.x,a.y+5,a.w,Math.min(4,a.h-5),T.top[1]);box(a.x,a.y,3,a.h,'rgba(8,12,16,.45)');box(a.x+a.w-3,a.y,3,a.h,'rgba(8,12,16,.45)');if(a.h>=24)for(let i=14;i<a.w;i+=31)line([a.x+i,a.y+12,a.x+i-3,a.y+19,a.x+i+2,a.y+24],1,'rgba(6,12,15,.4)');}}
  // 下水道的毒水池：冒泡，发绿光
  function acid(x,w,warn){const y=FLOOR,j=warn?Math.sin(time*40)*2:0;box(x-4+j,y-2,w+8,4,warn?'#6a5a18':T.top[1]);box(x+j,y,w,16,'#163016');ctx.fillStyle=warn?'rgba(230,220,60,.95)':'rgba(120,220,70,.85)';ctx.fillRect(x+j,y+1,w,10);ctx.fillStyle=warn?'rgba(255,236,120,.9)':'rgba(205,255,160,.8)';for(let i=0;i<w-6;i+=14)ctx.fillRect(x+j+i,y+1.5+Math.sin(time*3+i*.4)*1.2,8,1.4);
    for(let i=0;i<4;i++){const t=(time*.8+i*.29)%1,n=Math.floor(time*.8+i*.29),bx=x+4+((i*53+n*37)%Math.max(1,w-8));circle(bx,y+7-t*12,1.4+t*2.2,'rgba(205,255,160,'+(.85-t*.85).toFixed(2)+')');}
    addLight(x+w/2-cam,y,w*.9,'#9be36a',.32);}
  // 主线出口沿用火种灯台的位置。拱圈是承重结构，灯位和传火槽嵌在石面上。
  const doorStonework={
    prison:{r:42,h:51,shade:'#303538',face:'#545b59',edge:'#8a9184',metal:'#8b7e69'},
    sewers:{r:49,h:36,shade:'#293b3b',face:'#455d54',edge:'#869585',metal:'#94734e'},
    ramparts:{r:48,h:53,shade:'#503f3b',face:'#84685a',edge:'#b79e85',metal:'#8f7562'},
    ossuary:{r:41,h:70,shade:'#363544',face:'#59576a',edge:'#9693a3',metal:'#9b829d'},
    tower:{r:44,h:57,shade:'#35434b',face:'#536673',edge:'#93a4a7',metal:'#b79460'}
  };
  const doorSpring=-82;
  function doorwayClip(r,h){
    ctx.beginPath();ctx.moveTo(-r,2);ctx.lineTo(-r,doorSpring);
    ctx.ellipse(0,doorSpring,r,h,0,Math.PI,TAU);ctx.lineTo(r,2);ctx.closePath();ctx.clip();
  }
  // 层层收窄的通道、侧灯和铺地共同交代开门后的去向。
