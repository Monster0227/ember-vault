  function weatherTile(g,w,h,key){const r=rng(191+key.split('').reduce((a,c)=>a+c.charCodeAt(0),0)),wet=L.theme==='sewers',bone=L.theme==='ossuary',metal=L.theme==='tower';
    g.save();for(let i=0;i<w*h/14;i++){const x=r()*w,y=r()*h;g.fillStyle=i%3?'rgba(0,0,0,.12)':'rgba(240,228,194,.09)';g.fillRect(x,y,.3+r()*.8,.3+r()*.7);}
    for(let i=0;i<5;i++){const x=r()*w,y=r()*h;g.strokeStyle='rgba(2,6,9,.28)';g.lineWidth=.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+3,y+3);g.lineTo(x+1,y+6);g.lineTo(x+5,y+9);g.stroke();}
    if(wet||bone){for(let i=0;i<12;i++){g.fillStyle=wet?'rgba(95,145,75,.16)':'rgba(195,182,158,.08)';g.beginPath();g.ellipse(r()*w,r()*h,2+r()*5,.6+r()*2,0,0,Math.PI*2);g.fill();}}
    if(metal){g.strokeStyle='rgba(204,157,80,.17)';g.lineWidth=.5;g.beginPath();g.moveTo(0,h-3);g.lineTo(w,h-3);g.stroke();for(let x=8;x<w;x+=24){g.fillStyle='#17191a';g.fillRect(x,3,2,2);g.fillStyle='rgba(229,190,118,.3)';g.fillRect(x,3,1,.6);}}
    g.restore();}
  function tile(k,w,h,paint){if(!cache[k]){const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const g=c.getContext('2d');g.scale(2,2);paint(g,w,h);weatherTile(g,w,h,k);cache[k]=ctx.createPattern(c,'repeat');}return cache[k];}
  function bricks(cols,mortar,bw,bh,seed){return(g,w,h)=>{const r=rng(seed);g.fillStyle=mortar;g.fillRect(0,0,w,h);for(let y=0,row=0;y<h;y+=bh,row++)for(let x=row%2?-bw/2:0;x<w;x+=bw){const v=r(),c=cols[Math.floor(v*cols.length)],put=xx=>{g.fillStyle=c;g.fillRect(xx+1,y+1,bw-2,bh-2);g.fillStyle='rgba(255,255,255,.05)';g.fillRect(xx+1,y+1,bw-2,1.5);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(xx+1,y+bh-2.5,bw-2,1.5);if(v>.88){g.fillStyle='rgba(0,0,0,.32)';g.fillRect(xx+bw*.35,y+3,1.4,bh-6);}};put(x);if(x<0)put(x+w);}};}
  function patRect(pat,x,y,w,h,ax){ctx.save();ctx.translate(ax,0);ctx.scale(.5,.5);ctx.fillStyle=pat;ctx.fillRect((x-ax)*2,y*2,w*2,h*2);ctx.restore();}
  const wallPat=()=>tile('wall'+L.theme,192,80,bricks(T.wall.slice(0,3),tint(T.wall[0],.84),48,20,5));
  const stonePat=()=>tile('stone'+L.theme,96,24,bricks(T.stone.slice(0,3),T.stone[3],24,12,9));
  const floorPat=()=>tile('floor'+L.theme,96,48,bricks(T.floor.slice(0,3),T.floor[3],48,24,13));

  // ---- 远景：天色、钟楼、城堡剪影 / 下水道隧洞 / 落日山脊 / 巨钟表盘、拱窗长廊、光柱 ----
  let skyLayer=null,skyTheme='',skyWidth=0,skyHeight=0;
  // A threshold can warm the next painting while its dialogue plays.
  // The native scenery also renders the first frame when launched from disk.
  const scenePaintings=new Map();
  function scenePainting(name){
    if(typeof Image==='undefined')return null;
    let image=scenePaintings.get(name);
    if(!image){
      image=new Image();
      image.decoding='async';
      scenePaintings.set(name,image);
      image.src=sceneSrc(name);
    }
    return image.complete&&image.naturalWidth>0?image:null;
  }
  function paintBackdrop(image,y,height,pan,zoom){
    const fit=Math.max(W/image.naturalWidth,height/image.naturalHeight)*zoom;
    const width=image.naturalWidth*fit,h=image.naturalHeight*fit;
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(image,(W-width)*pan,y+(height-h)*.52,width,h);
    ctx.restore();
  }
  const ashWallPanels=new Map();
  function drawAshPassage(){
    if(L!==prison||cam>820)return;
    const name=ashPlateName('awaken'),image=scenePainting(name);
    if(image){
      let panel=ashWallPanels.get(name);
      if(!panel){
        panel=document.createElement('canvas');
        panel.width=tall?576:896;panel.height=Math.round(panel.width*image.naturalHeight/image.naturalWidth);
        const g=panel.getContext('2d');g.drawImage(image,0,0,panel.width,panel.height);
        // Let the far wall show through the open eastern arch as the player walks out of the room.
        g.globalCompositeOperation='destination-in';
        const edge=g.createLinearGradient(0,0,panel.width,0);
        edge.addColorStop(0,'#fff');edge.addColorStop(.69,'#fff');edge.addColorStop(.96,'transparent');
        g.fillStyle=edge;g.fillRect(0,0,panel.width,panel.height);
        const roof=g.createLinearGradient(0,0,0,panel.height);
        roof.addColorStop(0,'transparent');roof.addColorStop(.09,'#fff');roof.addColorStop(1,'#fff');
        g.fillStyle=roof;g.fillRect(0,0,panel.width,panel.height);
        ashWallPanels.set(name,panel);
      }
      const width=tall?754:986,height=width*panel.height/panel.width;
      ctx.save();ctx.imageSmoothingEnabled=true;
      ctx.drawImage(panel,-cam-(tall?20:108),FLOOR-height*(tall?.70:.79),width,height);ctx.restore();
    }
    // The speaking pipe comes out of the ash receiver and ends at the mason's bench.
    ctx.save();ctx.translate(-cam,FLOOR);
    const pipe=[22,-99,52,-72,95,-72,124,-47,313,-47,342,-66,377,-66];
    line(pipe,9,'#665951','#332f35');
    line([23,-102,53,-75,96,-75,125,-50,314,-50,343,-69,377,-69],1.8,'#ad8e75');
    for(const x of [60,170,254,355]){
      const y=x===60?-72:x===355?-66:-47;
      box(x-4,y-8,8,16,'#61595a');line([x-4,y-6,x+3,y-6],1.5,'#c7a486');circle(x,y+4,1.5,'#a99473');
    }
    poly([372,-71,384,-78,390,-77,390,-55,383,-55,372,-61],'#77695f','#403a3c',1.8);
    oval(389,-66,4,10,'#3c3438','#ae9480',1.3);
    for(let i=0;i<15;i++){
      const x=54+20*i,fade=1-i/18;
      oval(x,-2+(i%2)*2,8-(i%3),1.2+(i%2)*.4,'rgba(212,205,190,'+(.40*fade)+')');
    }
    ctx.restore();
  }
  function drawMasonBench(){
    const x=WAYFARERS.prison.x+30;
    ctx.save();ctx.translate(x,FLOOR);
    poly([-15,-28,23,-29,27,-24,-16,-22],'#94775d','#363432',1.7);
    line([-10,-23,-12,-2],3.5,'#6f5f50','#373536');line([19,-24,23,-2],3.5,'#6f5f50','#373536');
    line([-10,-9,20,-13],2,'#91785b');
    poly([-7,-29,-4,-34,7,-35,14,-30,12,-28],'#a6a099','#4d4c4c',1.3);
    line([1,-34,7,-42],2.2,'#cbc2aa','#4f4d4b');
    if(!run.found?.['road:mason']){
      for(let i=0;i<2;i++){const dx=10*i;line([1+dx,-27,7+dx,-29],1.7,'#d9e4d4');line([-3+dx,-26,dx,-27],2.6,'#9a6d49');}
    }
    ctx.restore();
  }
  function paintWorldBackdrop(){
    const image=scenePainting(L.theme);
    if(!image)return false;
    const progress=clamp(cam/Math.max(1,WORLD-W),0,1);
    paintBackdrop(image,viewY-5,H+10,.18+.64*progress,1.16);
    ctx.save();ctx.translate(0,viewY);ctx.scale(1,H);
    ctx.fillStyle=vgrad('painted-room-shade',0,1,[[0,'rgba(10,15,24,.5)'],[.25,'rgba(10,15,24,.08)'],[.64,'rgba(10,15,24,.03)'],[1,'rgba(10,15,24,.30)']]);
    ctx.fillRect(0,0,W,1);ctx.restore();
    return true;
  }
  function drawSky(){if(!skyLayer||skyTheme!==L.theme||skyWidth!==Math.ceil(W)||skyHeight!==Math.ceil(H)){skyWidth=Math.ceil(W);skyHeight=Math.ceil(H);skyTheme=L.theme;skyLayer=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(skyWidth,skyHeight):document.createElement('canvas');skyLayer.width=skyWidth;skyLayer.height=skyHeight;const g=skyLayer.getContext('2d'),gradient=g.createLinearGradient(0,0,0,skyHeight);for(let i=0;i<T.sky.length;i++)gradient.addColorStop(T.sky[i][0],T.sky[i][1]);g.fillStyle=gradient;g.fillRect(0,0,skyWidth,skyHeight);}ctx.drawImage(skyLayer,0,viewY,W,H);if(T.outdoor)drawSun();}
  function drawSun(){const x=W*.7-cam*.02,y=212;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.5;ctx.translate(x,y);ctx.scale(300,300);ctx.fillStyle=glowGrad('#ff9a5a');ctx.beginPath();ctx.arc(0,0,1,0,TAU);ctx.fill();ctx.restore();circle(x,y,36,'#ffcf94');circle(x,y,31,'#ffe6c0');
    ctx.fillStyle='rgba(110,52,84,.5)';for(let i=0;i<7;i++){const span=W+500,cx=((i*347-cam*.04-time*3)%span+span)%span-250,cy=80+(i*53)%150;ctx.beginPath();ctx.ellipse(cx,cy,110+(i*29)%90,6+(i%3)*3,0,0,TAU);ctx.fill();}}
  function drawRidges(){[[.04,'#3b2a45',305,70],[.08,'#2f2139',352,48]].forEach((q,j)=>{const off=cam*q[0];ctx.fillStyle=q[1];ctx.beginPath();ctx.moveTo(-10,480);for(let x=-10;x<=W+26;x+=18){const u=x+off;ctx.lineTo(x,q[2]-q[3]*(.55*Math.sin(u*.004+j)+.3*Math.sin(u*.011+j*2)+.15*Math.sin(u*.031)));}ctx.lineTo(W+26,480);ctx.closePath();ctx.fill();});}
  function drawClock(){const x=W*.5+300-cam*.08,y=232;if(x<-260||x>W+260)return;circle(x,y,152,'#160e0b');circle(x,y,136,'#2a1c16');circle(x,y,128,'#35261d');ctx.strokeStyle='#7a5a36';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,128,0,TAU);ctx.stroke();
    for(let i=0;i<12;i++){const a=i*TAU/12;line([x+Math.cos(a)*110,y+Math.sin(a)*110,x+Math.cos(a)*122,y+Math.sin(a)*122],i%3?3:6,'#9a7a4a');}
    const h=time*.01-1.2,m=time*.12-1.5;line([x,y,x+Math.cos(h)*68,y+Math.sin(h)*68],6,'#120a08');line([x,y,x+Math.cos(m)*102,y+Math.sin(m)*102],3.5,'#120a08');circle(x,y,8,'#9a7a4a');addLight(x,y,210,'#ff9a50',.1);}
  function drawTunnels(){const off=cam*.12,r0=Math.floor((off-320)/520),r1=Math.floor((off+W)/520);ctx.fillStyle=T.far;ctx.fillRect(-10,viewY-20,W+20,500-viewY);
    for(let i=r0;i<=r1;i++){const x=i*520-off+60;ctx.fillStyle='#040a07';ctx.beginPath();ctx.moveTo(x,480);ctx.lineTo(x,300);ctx.arc(x+150,300,150,Math.PI,0);ctx.lineTo(x+300,480);ctx.closePath();ctx.fill();
      ctx.fillStyle='rgba(150,230,120,.06)';ctx.beginPath();ctx.moveTo(x+70,480);ctx.lineTo(x+70,340);ctx.arc(x+150,340,80,Math.PI,0);ctx.lineTo(x+230,480);ctx.closePath();ctx.fill();
      ctx.strokeStyle=T.farEdge;ctx.lineWidth=7;ctx.beginPath();ctx.arc(x+150,300,150,Math.PI,0);ctx.stroke();for(let k=0;k<=6;k++){const a=Math.PI+k*Math.PI/6;box(x+150+Math.cos(a)*150-5,300+Math.sin(a)*150-5,10,10,T.farEdge);}}}
  function drawBellTower(z){if(!T.bell)return;const x=W*.72+420-cam*.12;if(x<-160||x>W+160)return;ctx.fillStyle=T.towerC;
    ctx.beginPath();ctx.moveTo(x-58,480);ctx.lineTo(x-46,172);ctx.lineTo(x-56,172);ctx.lineTo(x-56,160);ctx.lineTo(x,62);ctx.lineTo(x+56,160);ctx.lineTo(x+56,172);ctx.lineTo(x+46,172);ctx.lineTo(x+58,480);ctx.closePath();ctx.fill();
    ctx.fillStyle=T.towerIn;ctx.beginPath();ctx.moveTo(x-27,268);ctx.lineTo(x-27,214);ctx.quadraticCurveTo(x,180,x+27,214);ctx.lineTo(x+27,268);ctx.closePath();ctx.fill();
    const sw=Math.sin(time*.7)*.07;ctx.save();ctx.translate(x,208);ctx.rotate(sw);poly([-4,0,4,0,9,9,15,42,-15,42,-9,9],'#5a3e24');box(-16,40,32,4,'#7c5832');ctx.restore();
    ctx.fillStyle='rgba(224,161,98,.25)';for(let i=0;i<4;i++)ctx.fillRect(x-24+i*15,312+(i*29)%52,3,6);
    addLight(x+sw*40,244,100,'#ff9a50',.1+z*.28);}
  function drawFar(){const off=cam*.12,r0=Math.floor((off-160)/1600),r1=Math.floor((off+W)/1600);
    if(T.farKind==='tunnel')drawTunnels();else{if(T.farKind==='ridge')drawRidges();if(T.farKind==='clock')drawClock();
    for(let rep=r0;rep<=r1;rep++){const base=rep*1600-off;for(const b of decor.far){const x=base+b.x;if(x>W||x+b.w<0)continue;const top=440-b.h;ctx.fillStyle=T.far;
      ctx.beginPath();ctx.moveTo(x,480);ctx.lineTo(x,top);
      if(b.roof==='spire'){ctx.lineTo(x+b.w*.18,top);ctx.lineTo(x+b.w*.5,top-b.w*.95);ctx.lineTo(x+b.w*.82,top);}
      else if(b.roof==='dome')ctx.quadraticCurveTo(x+b.w*.5,top-b.w*.8,x+b.w,top);
      ctx.lineTo(x+b.w,top);ctx.lineTo(x+b.w,480);ctx.closePath();ctx.fill();
      if(b.roof==='flat')for(let k=0;k<4;k++)ctx.fillRect(x+k*b.w/4+2,top-7,b.w/8,8);
      ctx.fillStyle=T.farEdge;ctx.fillRect(x+b.w-3,top,3,480-top);
      for(let k=0;k<b.win;k++){ctx.fillStyle=T.winA[(k+rep+b.win)%3?0:1];ctx.fillRect(x+b.w*(.25+.5*((k*.61+b.x*.013)%1)),top+20+k*30,3.5,6);}}}}
    ctx.fillStyle=vgrad('farmist'+L.theme,280,480,[[0,'rgba('+T.mist+',0)'],[1,'rgba('+T.mist+',.92)']]);ctx.fillRect(-10,280,W+20,200);}
  function chain(x,y,len,c){ctx.strokeStyle=c||'#3a434b';ctx.lineWidth=1.6;for(let k=0,i=0;k<len;k+=7,i++){ctx.beginPath();if(i%2)ctx.ellipse(x,y+k+3.5,2.1,3.6,0,0,TAU);else{ctx.moveTo(x,y+k);ctx.lineTo(x,y+k+7);}ctx.stroke();}}
  function drawMid(){if(T.mid==='battle'){drawBattlements();return;}if(T.mid==='gears'){drawGears();return;}const off=cam*.3,r0=Math.floor((off-300)/1300),r1=Math.floor((off+W)/1300),C=T.archC;
    for(let rep=r0;rep<=r1;rep++){const base=rep*1300-off;for(const a of decor.arches){const x=base+a.x;if(x>W+10||x+260<-10)continue;
      ctx.fillStyle=T.arch;ctx.beginPath();ctx.rect(x,104,260,400);ctx.moveTo(x+70,345);ctx.lineTo(x+70,232);ctx.arc(x+130,232,60,Math.PI,0,false);ctx.lineTo(x+190,345);ctx.closePath();ctx.fill('evenodd');
      box(x+8,104,18,400,C[0]);box(x+234,104,18,400,C[0]);box(x+4,104,26,10,C[1]);box(x+230,104,26,10,C[1]);box(x+64,345,132,8,C[2]);
      ctx.fillStyle=C[3];for(let bx=x+82;bx<x+186;bx+=17){const dx=bx+1.5-(x+130),top=232-Math.sqrt(Math.max(0,3600-dx*dx));ctx.fillRect(bx,top,3,345-top);}ctx.fillRect(x+70,282,120,3);
      if(a.chain)chain(x+48,104,120,C[2]);
      if(T.skulls)for(let k=0;k<6;k++){const sx=x+75+k*22;circle(sx,340,5,'#4f4656');circle(sx-1.7,339.4,1.2,'#110d15');circle(sx+1.7,339.4,1.2,'#110d15');}
      if(T.mid==='pipes'){box(x-10,150,280,18,C[1]);box(x-10,150,280,4,C[0]);for(let k=0;k<3;k++)box(x+22+k*100,145,12,28,C[2]);box(x+214,168,16,180,C[1]);}
      shafts.push({x:x+76,y:205,warm:a.warm});}}}
  // 落日城墙的中景：远处的城垛、塔楼和旗子
  function drawBattlements(){const off=cam*.3,C=T.archC,top=250;ctx.fillStyle=T.arch;ctx.fillRect(-10,top,W+20,260);for(let x=-(off%40)-40;x<W+40;x+=40)ctx.fillRect(x,top-16,22,17);
    const r0=Math.floor((off-200)/700),r1=Math.floor((off+W)/700);
    for(let i=r0;i<=r1;i++){const x=i*700-off+250;ctx.fillStyle=T.arch;ctx.fillRect(x,top-150,90,160);for(let k=0;k<4;k++)ctx.fillRect(x-6+k*28,top-170,18,22);box(x+38,top-118,14,30,C[3]);box(x+41,top-112,8,18,'rgba(255,190,120,.55)');
      const sw=Math.sin(time*3+i)*4;line([x+45,top-170,x+45,top-218],2,C[3]);poly([x+45,top-218,x+76+sw,top-209,x+45,top-200],'#7b2f3a');}
    box(-10,top+2,W+20,3,C[1]);}
  // 钟楼的中景：慢慢转动的大齿轮
  function gear(x,y,r,teeth,a,c){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle=c;ctx.beginPath();for(let i=0;i<teeth*2;i++){const rr=i%2?r:r*1.14,t0=i*Math.PI/teeth,t1=t0+Math.PI/teeth;ctx.lineTo(Math.cos(t0)*rr,Math.sin(t0)*rr);ctx.lineTo(Math.cos(t1)*rr,Math.sin(t1)*rr);}ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.arc(0,0,r*.58,0,TAU);ctx.fill();ctx.fillStyle=c;for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.fillRect(-r*.08,0,r*.16,r*.62);}ctx.beginPath();ctx.arc(0,0,r*.2,0,TAU);ctx.fill();ctx.restore();}
  function drawGears(){const off=cam*.3,C=T.archC,r0=Math.floor((off-300)/900),r1=Math.floor((off+W)/900);
    for(let i=r0;i<=r1;i++){const x=i*900-off;box(x+194,0,12,200,C[3]);box(x+634,0,12,150,C[3]);gear(x+200,200,110,14,time*.15,T.arch);gear(x+372,302,64,10,-time*.26,C[0]);gear(x+640,150,80,12,time*.2,T.arch);
      shafts.push({x:x+420,y:205,warm:true});}}
  function drawShafts(){if(lowFx||!shafts.length||!T.shaft)return;const cool=vgrad('shaftC'+L.theme,0,300,[[0,'rgba('+T.shaft[0]+',.9)'],[1,'rgba('+T.shaft[0]+',0)']]),warm=vgrad('shaftW'+L.theme,0,300,[[0,'rgba('+T.shaft[1]+',.9)'],[1,'rgba('+T.shaft[1]+',0)']]);
    ctx.save();ctx.globalCompositeOperation='lighter';for(const s of shafts){ctx.save();ctx.translate(s.x,s.y);ctx.globalAlpha=s.warm?.09:.13;ctx.fillStyle=s.warm?warm:cool;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(108,0);ctx.lineTo(250,300);ctx.lineTo(142,300);ctx.closePath();ctx.fill();ctx.restore();}ctx.restore();}
  // ---- 近景砖墙和墙上的东西 ----
  const FIRE=['#e2612c','#ffb347','#fff1c2'];
  function flame(x,y,s,seed){const t=time*10+seed*31,a=Math.sin(t)*1.6*s,b=Math.cos(t*1.3)*1.2*s,F=T.flame||FIRE;
    poly([x-5*s,y,x+5*s,y,x+3*s+b,y-9*s,x+a,y-17*s,x-3*s+b,y-9*s],F[0]);
    poly([x-3.2*s,y,x+3.2*s,y,x+2*s+a*.5,y-6*s,x+b*.6,y-12*s,x-2*s,y-6*s],F[1]);
    poly([x-1.5*s,y,x+1.5*s,y,x+a*.3,y-6*s],F[2]);}
  // 各层特有的墙饰：下水道的排污管和苔藓、城墙的箭窗和旗杆、墓窟的骷髅龛和烛台、钟楼的墙上齿轮
  function pipe(x,y,s){const r=14+s*8;circle(x,y,r+5,T.stone[1],OL,2);circle(x,y,r,'#07100b');box(x-r-7,y-4,7,8,T.stone[2]);box(x+r,y-4,7,8,T.stone[2]);
    if(s>.35){const len=FLOOR+40-y-r*.4;ctx.fillStyle='rgba(120,200,80,.5)';ctx.fillRect(x-4,y+r*.4,8,len);ctx.fillStyle='rgba(200,255,150,.65)';for(let k=0;k<4;k++)ctx.fillRect(x-2,y+r*.4+(time*90+k*len/4)%len,4,9);addLight(x,y+24,80,'#9be36a',.2);}}
  function moss(x,s){ctx.strokeStyle=T.moss[0];ctx.lineWidth=2;for(let i=0;i<5;i++){const len=30+(i*17+s*40)%50,sw=Math.sin(time*1.2+i+s*5)*3;ctx.beginPath();ctx.moveTo(x+i*7,56);ctx.quadraticCurveTo(x+i*7+sw*.5,56+len*.6,x+i*7+sw,56+len);ctx.stroke();circle(x+i*7+sw,56+len,1.8,T.moss[1]);}}
  function slit(x,y){const g=vgrad('slit'+y,y,y+50,[[0,'#6a3a52'],[1,'#e8a06c']]);box(x-9,y-5,18,60,T.wall[3]);ctx.fillStyle=g;ctx.fillRect(x-4,y,8,50);box(x-14,y+19,28,8,T.wall[3]);ctx.fillStyle=g;ctx.fillRect(x-10,y+21,20,4);addLight(x,y+25,42,'#ffb070',.22);}
  function flag(x,y,s){line([x,y,x,y-96],2.4,'#2a2030');const sw=Math.sin(time*3+s*9);ctx.fillStyle=s<.5?'#8a2f3a':'#2f4f7b';ctx.beginPath();ctx.moveTo(x,y-96);ctx.quadraticCurveTo(x+22,y-100+sw*4,x+46,y-90+sw*6);ctx.quadraticCurveTo(x+24,y-82+sw*3,x,y-74);ctx.closePath();ctx.fill();ctx.strokeStyle=OL;ctx.lineWidth=1.2;ctx.stroke();}
  function candleStick(x,y,h){box(x-1.6,y-h,3.2,h,'#e6dcc4');flame(x,y-h,.42,x);}
  function niche(x,y){ctx.fillStyle=T.wall[3];ctx.beginPath();ctx.moveTo(x-22,y+60);ctx.lineTo(x-22,y+18);ctx.arc(x,y+18,22,Math.PI,0);ctx.lineTo(x+22,y+60);ctx.closePath();ctx.fill();
    for(let r=0;r<3;r++)for(let c=0;c<3-r%2;c++){const sx=x-12+c*12+(r%2)*6,sy=y+52-r*11;circle(sx,sy,5,'#cfc5ad',OL,1);circle(sx-1.7,sy-.6,1.2,'#1a1414');circle(sx+1.8,sy-.6,1.2,'#1a1414');}
    box(x-25,y+60,50,5,T.stone[2]);candleStick(x+17,y+60,9);addLight(x+17,y+44,52,'#ffcf86',.32);}
  function candles(x,y){box(x-15,y,30,4,T.stone[2]);candleStick(x-9,y,12);candleStick(x,y,18);candleStick(x+9,y,9);addLight(x,y-20,72,'#ffcf86',.42);}
  function wallGear(x,y,s){gear(x,y,24+s*14,10,time*(s<.5?.6:-.5),T.stone[1]);circle(x,y,4,T.ledge[0],OL,1.2);}
  function cage(x,y,s){box(x-17,y,34,5,'#3b434b');ctx.strokeStyle='#454e57';ctx.lineWidth=1.6;for(let b=-14;b<=14;b+=7){ctx.beginPath();ctx.moveTo(x+b,y+5);ctx.lineTo(x+b,y+46);ctx.stroke();}box(x-18,y+45,36,5,'#3b434b');
    if(s>.4){circle(x+4,y+30,4,'#b9b09a');box(x+1,y+34,7,9,'#a1987f');line([x+1,y+42,x-5,y+45],1.5,'#a1987f');circle(x+5.4,y+29.4,1,'#1a1414');}}
  function banner(x,y,s){const B=T.banner||['#245459','#5b2427'],c=s<.5?B[0]:B[1],sw=Math.sin(time*1.4+s*10)*2.5,h=120+s*50;box(x-22,y-3,44,4,'#6b5a3a');
    ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x-18,y);ctx.lineTo(x+18,y);ctx.lineTo(x+18+sw,y+h);ctx.lineTo(x+8+sw,y+h-12);ctx.lineTo(x+sw*.5,y+h+2);ctx.lineTo(x-8+sw,y+h-14);ctx.lineTo(x-18+sw,y+h);ctx.closePath();ctx.fill();ctx.strokeStyle=OL;ctx.lineWidth=1.5;ctx.stroke();
    const e=sw*.3;poly([x-6+e,y+52,x+6+e,y+52,x+4+e,y+38,x+e,y+33,x-4+e,y+38],'#c9a35a');box(x-7+e,y+51,14,2,'#e0bd73');}
  function door(x,y){box(x-27,y-6,54,128,'#283540');box(x-21,y,42,122,'#0a1117');ctx.fillStyle='#434d57';for(let b=-17;b<=17;b+=8.5)ctx.fillRect(x+b-1.2,y,2.4,122);ctx.fillRect(x-21,y+40,42,3);ctx.fillRect(x-21,y+86,42,3);}
  function crack(x,y){ctx.strokeStyle='#0b1218';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+8,y+14);ctx.lineTo(x+2,y+27);ctx.lineTo(x+12,y+44);ctx.stroke();circle(x+3,y+47,4,'#284c35');circle(x+9,y+49,3,'#386542');}
  function drawNear(){const off=cam*.55,pat=wallPat(),wy=T.wallTop||56,top=vgrad('nearTop'+wy,wy,wy+184,[[0,'rgba(5,9,13,.45)'],[1,'rgba(5,9,13,0)']]),bot=vgrad('nearBot',360,FLOOR+40,[[0,'rgba(5,9,13,0)'],[1,'rgba(5,9,13,.44)']]);
    for(const s of decor.walls){const x=s.x-off;if(x>W+20||x+s.w<-20)continue;patRect(pat,x,wy,s.w,FLOOR+40-wy,-off);
      if(T.outdoor){for(let k=0;k<s.w-12;k+=40)patRect(pat,x+k,wy-18,22,18,-off);box(x,wy,s.w,3,T.top[1]);}
      else{ctx.fillStyle=T.wall[3];for(let k=0;k<s.w;k+=16){const hh=((k*7+Math.floor(s.x))%5)*3+2;ctx.fillRect(x+k,wy-hh,15,hh);}}
      ctx.fillStyle=top;ctx.fillRect(x,wy,s.w,184);ctx.fillStyle=bot;ctx.fillRect(x,360,s.w,FLOOR+40-360);box(x,wy-6,6,FLOOR+46-wy,'rgba(6,10,14,.55)');box(x+s.w-6,wy-6,6,FLOOR+46-wy,'rgba(6,10,14,.55)');}
    for(const o of decor.props){const x=o.x-off;if(x<-90||x>W+90)continue;const s=o.s;
      if(o.k==='torch'){const y=Math.max(246,wy+40);box(x-2,y,4,24,'#3b2a20');poly([x-7,y+3,x+7,y+3,x+5,y+9,x-5,y+9],'#565c63',OL,1);flame(x,y+2,1,s);addLight(x,y-8,125,T.light,.5+Math.sin(time*9+s*20)*.06);}
      else if(o.k==='cage'){const len=100+s*80;ctx.save();ctx.translate(x,56);ctx.rotate(Math.sin(time*.9+s*9)*.06);chain(0,0,len,'#353e46');cage(0,len,s);ctx.restore();}
      else if(o.k==='banner')banner(x,Math.max(96,wy+12),s);
      else if(o.k==='door')door(x,FLOOR+40-122);
      else if(o.k==='pipe')pipe(x,300+s*70,s);
      else if(o.k==='moss')moss(x,s);
      else if(o.k==='slit')slit(x,wy+34);
      else if(o.k==='flag')flag(x,wy-18,s);
      else if(o.k==='niche')niche(x,250+s*90);
      else if(o.k==='candle')candles(x,300+s*80);
      else if(o.k==='gear')wallGear(x,250+s*110,s);
      else crack(x,Math.max(210,wy+20)+s*(T.outdoor?60:150));}}
  function drawCeiling(){if(T.outdoor)return;const y1=34;patRect(wallPat(),-10,viewY-20,W+20,y1-viewY+20,-cam*.55);box(-10,viewY-20,W+20,y1-viewY+20,'rgba(4,7,10,.72)');box(-10,y1,W+20,4,'#1d2a35');box(-10,y1+4,W+20,3,'#0b1117');}
  // ---- 主场景（跟着镜头走）：石柱、吊灯、地面、平台、机关 ----
  const pillarSprites=new Map();
  function pillar(pl){
    const variant=(pl.broken?2:0)+(pl.moss>.45?1:0);
    const key=L.theme+variant;
    let image=pillarSprites.get(key);
    if(!image){
      image=typeof OffscreenCanvas==='function'?new OffscreenCanvas(64,320):document.createElement('canvas');
      image.width=64;image.height=320;
      const worldContext=ctx;
      try{
        ctx=image.getContext('2d');ctx.translate(8,-164);
        paintPillar({x:0,broken:pl.broken,moss:pl.moss});
      }finally{ctx=worldContext;}
      pillarSprites.set(key,image);
    }
    ctx.drawImage(image,pl.x-8,164);
  }
  function paintPillar(pl){const x=pl.x,top=pl.broken?262:186,w=24,b=FLOOR-18,C=T.pilC,M=T.moss;
    box(x-4,b,w+8,18,C[0]);box(x-4,b,w+8,2,C[1]);box(x,top,w,b-top,T.pil);box(x,top,5,b-top,C[2]);box(x+w-4,top,3,b-top,C[3]);
    for(let y=top+30;y<b-4;y+=34)box(x,y,w,2,C[4]);
    if(pl.broken){ctx.fillStyle=T.pil;ctx.beginPath();ctx.moveTo(x,top+1);ctx.lineTo(x+6,top-10);ctx.lineTo(x+11,top-3);ctx.lineTo(x+17,top-14);ctx.lineTo(x+w,top-4);ctx.lineTo(x+w,top+1);ctx.closePath();ctx.fill();box(x+30,b-7,9,7,C[0]);box(x+42,b-4,6,4,T.pil);}
    else{box(x-5,top-10,w+10,10,C[5]);box(x-5,top-10,w+10,2,C[6]);}
    if(pl.moss>.45){circle(x+3,b-2,5,M[0]);circle(x+9,b-5,4,M[1]);circle(x+16,b-1,4,M[0]);}}
  function lantern(x){const sw=Math.sin(time*1.1+x*.01)*.05,top=Math.min(0,viewY),len=150-top;ctx.save();ctx.translate(x,top);ctx.rotate(sw);chain(0,0,len,'#3c444c');ctx.translate(0,len);
    box(-9,0,18,4,'#4a4f55');box(-7,4,14,20,'#2a2622');flame(0,22,.75,x*.01);ctx.strokeStyle='#4a4f55';ctx.lineWidth=1.5;for(let b=-7;b<=7;b+=7){ctx.beginPath();ctx.moveTo(b,4);ctx.lineTo(b,24);ctx.stroke();}box(-9,24,18,3,'#4a4f55');ctx.restore();
    addLight(x-cam-sw*len,top+len+14,115,T.flame?T.light:'#ffcf86',.48+Math.sin(time*7+x)*.04);}
  function floorProp(d){const x=d.x,y=FLOOR,s=d.s;
    if(d.k==='grass'){ctx.strokeStyle=s<.5?'#4b7a4c':'#5f8f55';ctx.lineWidth=1.4;for(let i=0;i<4;i++){const sw=Math.sin(time*2+x*.07+i)*1.5,h=5+(i*7+s*10)%6;ctx.beginPath();ctx.moveTo(x+i*2.5,y);ctx.quadraticCurveTo(x+i*2.5+sw*.5,y-h*.6,x+i*2.5+sw,y-h);ctx.stroke();}}
    else if(d.k==='stone'){ctx.fillStyle='#3a4a50';ctx.beginPath();ctx.ellipse(x,y,4+s*4,3+s*2,0,Math.PI,0);ctx.fill();box(x-2,y-2-s*2,3,1.5,'#56676d');}
    else if(d.k==='bone'){line([x-6,y-1.5,x+6,y-2.5],1.6,'#cfc5ad');circle(x-6,y-1.5,1.5,'#cfc5ad');circle(x+6,y-2.5,1.5,'#cfc5ad');}
    else if(d.k==='skull'){circle(x,y-4,4,'#d6ccb3',OL,1);box(x-2.5,y-1.5,5,2,'#d6ccb3');circle(x+1.4,y-4.4,1.1,'#1a1414');circle(x-1.2,y-4.4,1,'#1a1414');}
    else if(d.k==='puddle'){ctx.fillStyle='rgba(110,190,70,.55)';ctx.beginPath();ctx.ellipse(x,y+1,9+s*8,2.6,0,0,TAU);ctx.fill();box(x-3+s*4,y,3,1,'rgba(220,255,180,.7)');}
    else if(d.k==='candle'){candleStick(x,y,6+s*8);addLight(x-cam,y-12,34,'#ffcf86',.3);}
    else poly([x-6,y,x+6,y,x+7,y-7,x+3,y-11,x+1,y-8,x-4,y-10,x-7,y-6],'#7a4f35',OL,1);}
  // 地面按段画：城墙的断崖处露出下面的深渊
  // Recognisable large landmarks sit behind the traversable geometry in each biome.
