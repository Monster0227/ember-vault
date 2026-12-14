  const wayfarerPalettes={
    mason:{coat:'#9e6351',hem:'#68443d',edge:'#dcb188',skin:'#ead7ba',shade:'#ba9b84',scarf:'#b77c51',scarfDark:'#704c3b',body:'#e7cfaf'},
    ferrier:{coat:'#567e7d',hem:'#304e5a',edge:'#b7c49c',skin:'#dcd6bb',shade:'#a4ac9d',scarf:'#6c9189',scarfDark:'#37565d',body:'#d6cfb7'},
    runner:{coat:'#a85d56',hem:'#683f49',edge:'#edc383',skin:'#f1dec2',shade:'#bca595',scarf:'#ce945a',scarfDark:'#724c48',body:'#edd8b9'},
    tender:{coat:'#827998',hem:'#51475f',edge:'#d6c6b4',skin:'#dfd8cf',shade:'#b4a4ab',scarf:'#a49ab1',scarfDark:'#655b76',body:'#e1d6cb'},
    ringer:{coat:'#587b8c',hem:'#38495b',edge:'#ddb57c',skin:'#dfcfad',shade:'#a8967e',scarf:'#8e9a9b',scarfDark:'#435765',body:'#dfc8a1'}
  };
  function wayfarerHead(id,P,t,speaking,look){
    const nod=Math.sin(t*1.7)*.55+speaking*.8;
    ctx.save();ctx.translate(1+look*1.2,-43+nod-Math.abs(look)*1.9);ctx.rotate(look*.07);
    if(id==='tender'){
      shape(()=>{ctx.moveTo(-14,1);ctx.quadraticCurveTo(-17,-11,-5,-19);ctx.quadraticCurveTo(3,-15,11,-7);ctx.lineTo(13,9);ctx.lineTo(-12,12);ctx.closePath();},P.hem,OL,1.4);
    }
    shape(()=>{ctx.moveTo(-10,-3);ctx.quadraticCurveTo(-10,-13,0,-13);ctx.quadraticCurveTo(12,-14,13,-3);ctx.quadraticCurveTo(17,2,12,4);ctx.quadraticCurveTo(11,11,1,11);ctx.quadraticCurveTo(-11,10,-10,-3);},lg(-8,-5,11,8,P.shade,P.skin,P.skin),OL,1.45);
    const blink=clamp(Math.abs((t%4.6)-4.3)*10,.12,1);
    if(id==='ferrier'){
      oval(-9,-2,6,7,'#c6c6ba');
      poly([-19,-8,-3,-23,2,-24,20,-11,17,-8,0,-9], '#a38a65',OL,1.45);
      line([-16,-9,1,-14,16,-10],1.6,'#e1bf81');
      line([-9,-12,-2,-19,1,-21],.9,'#d0ac78');
      line([-8,-7,-4,-8,3,-8],2.3,'#e3e0c9');line([-9,-2,-12,1,-11,3],1.1,'#8e9689');
      line([8,4,11,3],.9,'#9d897d');line([-4,4,-1,5],.9,'#a69c8b');
    }else if(id==='mason'){
      poly([-13,-4,-11,-13,-6,-16,3,-17,12,-12,14,-7,3,-8,-6,-5],P.hem,OL,1.4);
      line([-11,-6,-6,-9,5,-11,12,-9],2.6,P.edge);poly([-10,-7,-17,-3,-16,1,-10,-2],P.coat,OL,1);
      line([-1,-4,3,-4],1.5,'#68564c');line([7,-4,10,-5],1.4,'#68564c');
      for(let j=0;j<3;j++)line([-4+j*3,7.5,-5+j*3,9],.85,'#9b816e');
    }else if(id==='runner'){
      poly([-12,-6,-11,-12,-4,-17,3,-16,11,-12,15,-10,10,-7,-3,-9],P.hem,OL,1.2);
      ribbon(-9,-8,-15,-6,-22,-9+2*Math.sin(t*3),4,1,P.coat,OL,6);
      line([-10,-7,0,-10,12,-8],2,P.edge);
      oval(-2,4,2.3,1.2,'#d7af93');
    }else if(id==='tender'){
      shape(()=>{ctx.moveTo(-13,6);ctx.quadraticCurveTo(-15,-9,-5,-17);ctx.quadraticCurveTo(7,-16,14,-7);ctx.quadraticCurveTo(6,-10,-1,-8);ctx.quadraticCurveTo(-6,-3,-6,7);ctx.lineTo(-12,10);ctx.closePath();},P.coat,OL,1.2);
      line([-8,4,-6,-3,-3,-8,3,-11,9,-9],1.1,P.edge);
    }else{
      poly([-13,-5,-10,-13,-5,-17,6,-16,12,-11,13,-6,2,-8],P.hem,OL,1.5);
      line([-11,-7,-3,-11,11,-9],2.8,'#b28b50');circle(3,-11,4.7,'#b59a69',OL,1.2);circle(4,-11,2.65,'#dce8d8');line([3,-12,5,-13],1,'#fff4ca');
    }
    const gaze=look<0?look*7.2:look*1.6;
    oval(2+gaze,0,1.35,2.5*blink,'#24252a');oval(9+gaze,-.8,1.5,2.6*blink,'#24252a');
    const mouth=5+gaze*.7;
    if(speaking>.18)oval(mouth,5.5,2.2-speaking*.65,.5+speaking*1.65,'#795d51');
    else line([mouth-2.5,5,mouth,5.6,mouth+2.4,5.1],.95,'#8b7367');
    ctx.restore();
  }
  function wayfarerModel(id,t,speaking=0,look=0){
    const P=wayfarerPalettes[id],breath=Math.sin(t*2.2),sway=Math.sin(t*1.4);
    const mason=id==='mason',ferrier=id==='ferrier',runner=id==='runner',tender=id==='tender';
    const attention=Math.abs(look),workStroke=(1+Math.sin(t*2.5))*.5;
    const stroke=workStroke+(.96-workStroke)*attention;
    if(mason){
      poly([16,-1,14,-9,20,-15,35,-14,38,-7,34,0],'#646976',OL,1.4);line([17,-10,24,-13,34,-12],1.5,'#b9b1a6');
      line([23,-12,26,-23],2.2,'#b7b9ad',OL);
    }else if(runner){
      line([-9,-16,-15,-64],2.5,'#a97e56',OL);
      ribbon(-15,-60,-22,-58,-34,-54+sway*4,10,3,'#bd6762',OL,7);
      ribbon(-17,-59,-22,-59,-27,-57+sway*2,2.3,1,'#f2c789',null,5);
    }else if(!ferrier&&!tender){
      circle(-16,-26,10.3,'#6a5948',OL,1.5);
      for(let k=0;k<8;k++){const a=k*Math.PI/4;line([-16+Math.cos(a)*8,-26+Math.sin(a)*8,-16+Math.cos(a)*11,-26+Math.sin(a)*11],3,'#c09c66');}
      circle(-16,-26,6.8,P.hem,OL,1.2);circle(-16,-26,2,'#d2b589');
    }
    oval(-6,-2,6.4,2.5,'#443c39');oval(7,-2.1,6.8,2.6,'#56483e');
    ctx.save();ctx.translate(0,breath*.6);
    const w=mason?15:ferrier?14:runner?10.5:13;
    shape(()=>{ctx.moveTo(-7,-35);ctx.quadraticCurveTo(-w,-34,-w-1,-22);ctx.lineTo(-w-3,-7);ctx.quadraticCurveTo(-7,-3,0,-6);ctx.quadraticCurveTo(7,-2,w+2,-5);ctx.lineTo(w-1,-23);ctx.quadraticCurveTo(10,-33,5,-35);ctx.closePath();},lg(-w,-28,w,-10,P.hem,P.coat,P.coat),OL,1.6);
    line([-w,-8,-5,-6,1,-8,7,-5,w,-6],1,P.edge);
    line([-w+5,-21,-w+2,-11],1.1,P.hem);
    if(mason){poly([-7,-30,6,-31,10,-9,-8,-10],'#805942',OL,.9);line([-3,-18,4,-18],1.3,P.edge);}
    if(ferrier){poly([-12,-29,-4,-35,8,-34,15,-26,6,-22,-5,-23],P.hem,OL,1);line([-10,-27,-2,-24,6,-24,13,-27],1,P.edge);}
    if(runner){line([-7,-31,7,-12],3.2,'#e2bd88',OL);poly([2,-17,13,-18,15,-9,4,-7],'#8b6445',OL,1);}
    if(tender){line([-6,-31,-2,-24,4,-22,9,-30],1.3,'#a48b67');for(let j=0;j<3;j++)circle(-3+3.6*j,-24+Math.sin(j*1.6)*2,1.4,'#d4b78c');}
    if(id==='ringer'){line([-7,-31,-9,-9],2.4,P.edge);line([5,-30,7,-20],2.2,P.edge);}
    wayfarerHead(id,P,t,speaking,look);
    let hx=15,hy=-25;
    if(mason){
      hx=12+3*stroke;hy=-32+6*stroke;
      // A short stone mallet meets the chisel at the bottom of the stroke.
      ctx.save();ctx.translate(hx,hy);ctx.rotate(-1.25+1.7*stroke);
      line([0,1,12,0],2.3,'#aa8058',OL);poly([10,-6,16,-6,18,-4,17,4,10,5],'#787a79',OL,1.2);line([11,-5,15,-5],1.4,'#d7cbb2');ctx.restore();
      sleeve(5,-31,24,-22,3,P,true);
    }else if(ferrier){
      const top=18+4*sway*(1-attention)+4*attention;hx=23+(top-23)*.47;hy=-31;
      line([23,-2,top,-65],2.4,'#bd9668',OL);
      poly([23,-1,19,-2,16,-15,19,-19,23,-12,26,-4],'#af855c',OL,1);line([20,-12,23,-4],1,'#e4c18a');
      sleeve(3,-29,top+(23-top)*.68,-22,1,P,true);
    }else if(runner){
      hx=15+sway*2+speaking*2;hy=-29+breath*1.3-attention*2;
      ctx.save();ctx.translate(hx,hy);ctx.rotate(-.18+.08*sway);
      poly([-2,-8,12,-8,12,0,-1,2],'#ead7a6',OL,1);line([-1,-7,5,-3,11,-7],1,'#9a7956');circle(5,-3,1.45,'#ad4f45');ctx.restore();
      sleeve(-7,-29,-9,-17,-3,P,true);
    }else if(tender){
      hx=15;hy=-32+breath*1.4;sleeve(-7,-29,3,-20,0,P,true);
      ctx.save();ctx.translate(hx,hy);ctx.rotate(.07*sway);
      line([0,0,0,5,-4,9,5,9,0,5],1.1,'#ceb88e');
      poly([-5,9,5,9,6,16,1,20,-5,17],'#a9825e',OL,1.3);poly([-2,10,2,10,3,15,0,17,-2,15],'#ffe6a6');
      bloom(0,14,17,'#ffbc65',.28);ctx.restore();
    }else{
      hx=14+1.3*sway;hy=-29+2*breath;
      ctx.save();ctx.translate(hx,hy);ctx.rotate(.13+sway*.24);
      line([0,1,5,-13],3,'#c0b092',OL);
      poly([2,-12,1,-16,3,-20,5,-17,8,-16,11,-19,11,-15,9,-12,6,-11],'#cac2a6',OL,1);ctx.restore();
      sleeve(-7,-29,-10,-20,-2,P,true);
    }
    sleeve(5,-29,hx,hy,3,P,false);ctx.restore();
  }
  function drawWayfarer(npc){
    ctx.save();ctx.translate(npc.x,npc.y);ctx.scale(npc.face||1,1);
    oval(0,-.7,17,2.7,'rgba(15,16,20,.42)');
    const dx=p.x+p.w/2-npc.x,dy=Math.abs(p.y+p.h-npc.y);
    const inTalk=talk?.lines[talk.i]?.[0]===npc.name;
    // Turn the eyes and head first. The stone, oar and workbench stay where they were.
    const near=clamp((94-Math.abs(dx))/46,0,1)*clamp((62-dy)/28,0,1);
    const gaze=Math.abs(dx)<8?-p.face:Math.sign(dx);
    const look=(npc.face||1)*gaze*(inTalk?1:near);
    wayfarerModel(npc.id,time+npc.x*.013,inTalk?talkMouth():0,look);ctx.restore();
  }
  function wayfarerPortrait(id,t,speaking){
    ctx.translate(76,176);ctx.scale(2.35,2.35);wayfarerModel(id,t,speaking,.45);
  }
  const FACES={
    '补桥石匠':(t,v)=>wayfarerPortrait('mason',t,v),'渡渠婆婆':(t,v)=>wayfarerPortrait('ferrier',t,v),
    '送信旗卒':(t,v)=>wayfarerPortrait('runner',t,v),'守龛人':(t,v)=>wayfarerPortrait('tender',t,v),
    '修钟匠':(t,v)=>wayfarerPortrait('ringer',t,v),
    '青带女孩':(t,voice)=>{storySpirit('child',74,184,3.5,1,t,null,true,lanternSignal(t),voice);},
    '守钟人':(t,voice)=>{ctx.translate(80,80+46*2.5);ctx.scale(2.5,2.5);ctx.translate(-5,0);keeperModel(t,voice);},
    '烛叟':(t,voice)=>{ctx.translate(80,82+62*2.3);ctx.scale(2.3,2.3);ctx.translate(-2,0);merchantModel(t,undefined,voice);},
    '小幽灵':(t,voice)=>{ctx.translate(80,84+30*3);ctx.scale(3,3);ctx.translate(-4,0);storySpirit('hero',0,voice*.8,1,1,t,heroPal(),true);},
    '守锁兽':()=>{ctx.translate(80,80+44*1.7);ctx.scale(1.7,1.7);ctx.translate(-66,0);drawLock(fakeFoe('lock'),LOCK);},
    '溺灯':()=>{ctx.translate(80,80+86*1.05);ctx.scale(1.05,1.05);drawBrood(fakeFoe('brood'),BROOD);},
    '无名旗手':()=>{ctx.translate(80,80+104*2.1);ctx.scale(2.1,2.1);ctx.translate(-2,0);drawStandard(fakeFoe('standard'),STD);},
    '沉钟典狱长':()=>{ctx.translate(80,80+112*1.9);ctx.scale(1.9,1.9);drawWarden(fakeFoe('warden'),WARDEN);},
  };
  const FACE_ART={'墙上的刻痕':'carving','旗手的遗骸':'flag','典狱长的手记':'journal','祷文':'beads'};
  function talkMouth(){
    if(talk.wait>0||talk.shown>=talk.text.length)return 0;
    return Math.abs(Math.sin(talk.faceAge*13))*(.5+.5*Math.sin(talk.faceAge*4));
  }
  function paintTalkFace(){
    if(!talk||talkFace.hidden)return;
    const name=talk.lines[talk.i][0],f=FACES[name],age=talk.faceAge;
    if(talk.facePaint>=0&&(!f||age-talk.facePaint<1/24))return;
    talk.facePaint=age;
    const keep=ctx,faceCtx=talkFace.getContext('2d');
    if(!faceCtx)return;
    const col=WHO[name]||'#c9b28a',voice=talkMouth();
    ctx=faceCtx;ctx.save();
    try{
      ctx.clearRect(0,0,160,160);ctx.beginPath();ctx.arc(80,80,76,0,TAU);ctx.clip();
      ctx.fillStyle=rg(80,64,112,tint(col,.42),'#0d1117');ctx.fillRect(0,0,160,160);
      if(f)f(time,voice);else{const art=artCanvas(FACE_ART[name]);if(art)ctx.drawImage(art,20,20,120,120);}
    }finally{faceCtx.restore();ctx=keep;}
    faceCtx.beginPath();faceCtx.arc(80,80,76,0,TAU);faceCtx.strokeStyle=col;faceCtx.lineWidth=3;faceCtx.stroke();
  }
  // ---- 剧情插画：开场与结局的旁白画面，全部现场绘制（舞台坐标 ±550 × ±310，居中缩放） ----
  function stageIn(){const s=tall?Math.min(W/700,H/620):Math.min(W/1100,H/620),z=1+Math.min(.05,Math.max(0,sceneT)*.012);ctx.translate(W/2+Math.sin(time*.22)*16,H/2+Math.cos(time*.16)*8);ctx.scale(s*z,s*z);}   // 竖屏时放大一些；旁白镜头会慢慢推近、轻轻摇
  function staged(t,o){stageIn();stageFill(o.sky);ctx.fillStyle=o.wall;ctx.fillRect(-980,-80,1960,460);
    for(let i=0;i<8;i++){ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(-700+i*200+Math.sin(t*.4+i)*6,-380,16,560);}
    const lx=-150+Math.sin(t*.65)*46;bloom(lx,-10,260,o.glow,.42+.1*Math.sin(time*2.4));fl(lx,-4,.7,o.flame||['#c4501c','#ffb347','#fff1c2']);
    ctx.fillStyle=o.floor;ctx.beginPath();ctx.moveTo(-980,128);ctx.quadraticCurveTo(0,o.dip||86,980,128);ctx.lineTo(980,420);ctx.lineTo(-980,420);ctx.fill();
    if(o.water){ctx.strokeStyle=o.water;ctx.globalAlpha=.6;ctx.beginPath();for(let x=-760;x<=760;x+=14)ctx.lineTo(x,168+Math.sin(x*.03+time*1.8)*4);ctx.stroke();ctx.globalAlpha=1;}
    ghostAt(-24+Math.sin(t*.9)*10,136,2.05,o.face||1,GH,true);
    if(o.keeper){ctx.save();ctx.translate(168,158);ctx.scale(1.65,1.65);keeperModel(t);ctx.restore();}
    if(o.child)storySpirit('child',-230+Math.min(70,t*14),142,1.25,1,t+1);
    if(o.warden)storySpirit('warden',250,150,2.2,-1,t);
    ctx.fillStyle='#04060a';ctx.fillRect(-980,-520,86,1040);ctx.fillRect(894,-520,86,1040);
    for(let i=0;i<16;i++){const u=(time*.16+i*.061)%1;ctx.globalAlpha=(1-u)*.75;circle(-280+(i*83)%560,240-u*340,1.3,o.mote||'#ffe0b0');}ctx.globalAlpha=1;}
  function stageFill(stops){const g=ctx.createLinearGradient(0,-360,0,360);stops.forEach(q=>g.addColorStop(q[0],q[1]));ctx.fillStyle=g;ctx.fillRect(-3000,-2000,6000,4000);}
  function storyInterior(name,stops,shade){
    const image=scenePainting(name);
    if(image){
      paintBackdrop(image,0,H,.51+Math.sin(sceneT*.16)*.025,1.07);
      ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
    }
    stageIn();
    if(!image)stageFill(stops);
  }
  function ashPlateName(scene){
    return (scene==='furnace'?'ash-gallery':'ash-vault')+(H>W?'-tall':'');
  }
  function ashRoomPlate(scene,t){
    const hot=scene==='furnace',portrait=H>W;
    const width=portrait?700:1100,height=width*(portrait?16/9:9/16);
    const drift=1-Math.exp(-Math.max(0,t)*.39);
    const scaleToRoom=Math.max(W/width,H/height)*(1.045+.035*drift);
    // Both the stonework and the actors use the same lens; props stay registered to the painted floor.
    ctx.translate(W/2+(hot?-6:-9)*drift*scaleToRoom,H/2+(hot?-7:8)*drift*scaleToRoom);
    ctx.scale(scaleToRoom,scaleToRoom);
    const image=scenePainting(ashPlateName(scene));
    if(image){
      ctx.save();ctx.imageSmoothingEnabled=true;
      ctx.drawImage(image,-width/2,-height/2,width,height);ctx.restore();
    }else{
      stageFill(hot?[[0,'#172533'],[.61,'#67463e'],[1,'#443133']]:[[0,'#223249'],[.66,'#526074'],[1,'#373847']]);
      for(let row=0;row<13;row++)for(let col=-5;col<6;col++){
        const x=col*124+(row%2)*62,y=-height/2+row*height/13;
        ctx.strokeStyle=hot?'#543c36':'#384553';ctx.lineWidth=2;ctx.strokeRect(x,y,123,height/13-1);
      }
      if(hot){
        const x=portrait?-222:-310;
        shape(()=>{ctx.moveTo(x-90,78);ctx.lineTo(x-90,-12);ctx.arc(x,-12,90,Math.PI,0);ctx.lineTo(x+90,78);ctx.closePath();},lg(0,-100,0,80,'#492e31','#ef9251'),'#574343',13);
        for(let i=0;i<6;i++)fl(x-60+24*i,70,.75+.3*Math.sin(t*3+i));
        poly([-width/2,88,176,75,176,94,-width/2,118],'#584b45','#302d30',3);
        line([175,80,284,270],9,'#69554e');
      }else{
        const wx=width*.22,wy=portrait?-170:-108;
        ctx.save();ctx.beginPath();ctx.moveTo(wx-64,wy+59);ctx.lineTo(wx-64,wy-16);ctx.arc(wx,wy-16,64,Math.PI,0);ctx.lineTo(wx+64,wy+59);ctx.closePath();ctx.clip();
        box(wx-66,wy-85,132,155,lg(0,wy-85,0,wy+59,'#6e8ead','#e7c8a8'));
        quayBell(wx+14,wy+64,.45,t,false);
        for(let i=-1;i<=1;i++)line([wx+i*34,wy-85,wx+i*34-4,wy+66],3.5,'#42414b');
        ctx.restore();
        shape(()=>{ctx.moveTo(-width/2,195);ctx.quadraticCurveTo(-135,68,32,160);ctx.lineTo(width/2,240);ctx.lineTo(width/2,height);ctx.lineTo(-width/2,height);ctx.closePath();},lg(0,112,0,270,'#7d7883','#414453'));
      }
    }
    if(portrait&&hot){ctx.translate(0,29);ctx.scale(.80,.80);}
    if(!hot)ctx.translate(0,portrait?73:36);
  }
  function ashVaultAir(t){
    const portrait=H>W;
    const x=portrait?-164:-272,y=portrait?-119:-108;
    // Grit left in the chute settles first. Fine dust drifts a little longer through the window light.
    for(let i=0;i<(lowFx?8:18);i++){
      const u=(Math.max(0,t)*.24+i*.073)%1;
      const life=Math.max(0,1-t/5)*Math.sin(Math.PI*u);
      if(life>0)oval(x+(i*17)%56-24+u*16,y+u*u*217,1.4+(i%3)*.55,1+(i%2)*.6,'rgba(176,171,180,'+(.54*life)+')');
    }
    for(let i=0;i<(lowFx?9:19);i++){
      const u=(t*.075+i*.173)%1;
      const px=(portrait?145:218)-u*238+((i*31)%93)-46;
      const py=(portrait?-147:-114)+u*214+((i*17)%64)-32;
      circle(px,py,.7+(i%3)*.37,'rgba(230,223,206,'+(.43*Math.sin(Math.PI*u))+')');
    }
    const signal=ashSignal(t);
    if(signal>0){
      ctx.save();ctx.translate(-25,103);ctx.scale(1,.21);bloom(0,0,96,'#b8d796',signal*.34);ctx.restore();
    }
  }
  function stageStars(n,seed,a){const r=rng(seed);ctx.fillStyle='#e8f0ff';for(let i=0;i<n;i++){const x=-760+r()*1520,y=-340+r()*300,s=.6+r()*1.6;ctx.globalAlpha=a*(.35+.65*Math.abs(Math.sin(time*1.3+i*1.7)));ctx.fillRect(x,y,s,s);}ctx.globalAlpha=1;}
  function bloom(x,y,r,c,a){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,Math.max(0,a));ctx.translate(x,y);ctx.scale(r,r);ctx.fillStyle=glowGrad(c);ctx.beginPath();ctx.arc(0,0,1,0,TAU);ctx.fill();ctx.restore();}
  function soulAt(x,y,s,a){if(a<=0)return;bloom(x,y,22*s,'#8be1ce',.35*a);ctx.globalAlpha=Math.min(1,a);fl(x,y+7*s,.45*s,['#2fa39b','#8be1ce','#effff9']);ctx.globalAlpha=1;}
  function ghostAt(x,y,size,facing,P,lamp){
    storySpirit('hero',x,y,size,facing,time+x*.013,P===GH?heroPal():P,lamp);
  }
  function towerSil(x,y,s,c,bell){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-58,420);ctx.lineTo(-46,110);ctx.lineTo(-56,110);ctx.lineTo(-56,98);ctx.lineTo(0,0);ctx.lineTo(56,98);ctx.lineTo(56,110);ctx.lineTo(46,110);ctx.lineTo(58,420);ctx.closePath();ctx.fill();ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.moveTo(-27,206);ctx.lineTo(-27,152);ctx.quadraticCurveTo(0,118,27,152);ctx.lineTo(27,206);ctx.closePath();ctx.fill();
    if(bell){ctx.save();ctx.translate(0,150);ctx.rotate(Math.sin(time*1.6)*.12*bell);shape(()=>{ctx.moveTo(0,0);ctx.bezierCurveTo(-11,0,-12,26,-16,40);ctx.lineTo(16,40);ctx.bezierCurveTo(12,26,11,0,0,0);},'#e6c078',OL,1.4);ctx.restore();}ctx.restore();if(bell)bloom(x,y+172*s,90*s,'#ffcf80',.45*bell);}
  function tollingBell(t){
    const phase=t*1.8,swing=Math.sin(phase)*.16;
    const plate=scenePainting('foundry-bell');
    ctx.save();ctx.translate(-46,-163);
    // The fixed bearing holds the swinging timber. The rope follows the wheel rim.
    for(const x of [-124,125]){
      line([x-25,-148,x-9,-38,x,-1],14,'#4b392e','#2c2725');
      line([x-29,-148,x-13,-38,x-4,-4],2,'#a48056');
      circle(x,0,8,'#504840','#a28562',2);
    }
    ctx.save();ctx.rotate(swing);
    shape(()=>ctx.ellipse(98,-3,19,67,-.04,0,TAU),null,'#3e302a',7);
    shape(()=>ctx.ellipse(98,-3,19,67,-.04,0,TAU),null,'#bd9b68',2);
    for(let i=0;i<6;i++){const a=i*TAU/6;line([98,-3,98+Math.cos(a)*18,-3+Math.sin(a)*63],2.5,'#806345');}
    shape(()=>{ctx.moveTo(117,-2);ctx.quadraticCurveTo(124,99,114+Math.sin(phase)*17,186);ctx.quadraticCurveTo(109,231,116,254);},null,'#ac8958',3);
    poly([-126,-10,120,-11,124,1,116,9,-122,9],lg(0,-10,0,10,'#a07d54','#644630','#46322b'),'#3f312b',2);
    for(const x of [-61,-25,18,64]){box(x,-11,6,21,'#413d37');line([x+1,-9,x+1,8],1,'#af9876');circle(x+3,-2,1.5,'#d1aa74');}
    const h=238,w=plate?h*plate.naturalWidth/plate.naturalHeight:278;
    // The casting is a fixed proportion. Its dark interior receives a separately suspended clapper.
    if(plate){ctx.imageSmoothingEnabled=true;ctx.drawImage(plate,-w/2,-2,w,h);}
    else{ctx.save();ctx.scale(1.26,.96);bigBell('#534331','#a38355');oval(0,230,104,10,'#372e29');ctx.restore();}
    const dx=Math.sin(phase-.92)*29,mouth=h*.917;
    ctx.save();ctx.translate(dx*.7,mouth);ctx.rotate(-dx*.0045);
    line([0,-1,1,24],6,'#48382b');line([-1,0,0,20],1.5,'#a0835c');
    oval(1,25,9.4,11.5,rg(-2,21,15,'#bc915f','#785839','#332c29'));
    line([1,34,2,40],4,'#564433');ctx.restore();
    ctx.restore();
    // A broken arc appears after each strike and decays into the timberwork.
    const u=(phase+Math.PI*.5)%Math.PI/Math.PI;
    if(u<.72){const r=118+u*230;
      ctx.strokeStyle=rgba('#edc48c',.23*(1-u/.72));ctx.lineWidth=1.9-u;
      for(const a of [.08,Math.PI+.08]){ctx.beginPath();ctx.ellipse(0,160,r,r*.66,0,a,a+.85);ctx.stroke();}
    }
    ctx.restore();
  }
  function bigBell(c0,c1){shape(()=>{ctx.moveTo(-30,0);ctx.quadraticCurveTo(-52,8,-58,70);ctx.quadraticCurveTo(-64,160,-104,230);ctx.lineTo(104,230);ctx.quadraticCurveTo(64,160,58,70);ctx.quadraticCurveTo(52,8,30,0);ctx.closePath();},lg(-104,0,104,0,c0,c1,c0),OL,3);}
  // 剪影配色：把典狱长画成黑影，只留眼缝和灯里的魂火亮着

  // Cast members share the hero's scalloped spirit body. Props stay attached
  // in local coordinates so the long shot and close-up use the same design.
