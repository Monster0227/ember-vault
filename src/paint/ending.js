  function drawCineOverlay(){if(cine){const k=cine.k==='boss'?Math.min(1,cine.t/.35)*(cine.t>cine.dur-.35?Math.max(0,(cine.dur-cine.t)/.35):1):Math.min(1,cine.t/.5),bh=H*.09*k;box(0,0,W,bh,'#000');box(0,H-bh,W,bh,'#000');
      if(cine.k==='boss'&&cine.t>2.15){const B=BOSSES[cine.kind],a=clamp((cine.t-2.15)/.3,0,1)*clamp((cine.dur-cine.t)/.3,0,1),y=tall?H*.36:H*.42;ctx.save();ctx.globalAlpha=a;text(B.name,W/2,y-30,14,'#d9c7a6','center',true);ctx.font='bold 46px "SimSun","Songti SC",Georgia,serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='rgba(5,8,12,.85)';ctx.strokeText('安　息',W/2,y+18);ctx.fillStyle=B.color;ctx.fillText('安　息',W/2,y+18);ctx.restore();}
      if(cine.k==='bell'){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(255,214,150,'+(.4*cine.dawn).toFixed(3)+')');g.addColorStop(1,'rgba(255,170,110,'+(.15*cine.dawn).toFixed(3)+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);if(cine.t>cine.dur-.6){ctx.fillStyle='rgba(255,248,232,'+clamp((cine.t-cine.dur+.6)/.6,0,1).toFixed(3)+')';ctx.fillRect(0,0,W,H);}}}
    if(flashT>0){ctx.fillStyle='rgba(255,250,236,'+Math.min(.85,flashT*2).toFixed(3)+')';ctx.fillRect(0,0,W,H);}}
  // 画面和字幕使用不同的时钟，快进字幕也不会让桥上的行人倒退。
  function drawMorning(){
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    ctx.save();
    SCENES.dawn(homecoming?.dawn==null?10:Math.max(0,time-homecoming.dawn));
    ctx.restore();
  }
  function drawCredits(){
    const t=credits.t,left=credits.dur-t;
    drawMorning();
    const easeIn=pageMotion(1,1,t,1.22),easeOut=pageMotion(1,1,left,1.18);
    const opacity=easeIn*easeOut;
    const gate=Math.max(26,Math.min(62,H*.072))*(1-easeIn);
    if(gate>0){box(0,0,W,gate,'#05070b');box(0,H-gate,W,gate,'#05070b');}
    box(0,0,W,H,rgba('#080e19',.63*opacity));
    ctx.save();
    const row=tall?51:37,top=H+28,span=top+(CREDITS.length-1)*row-H*.48;
    const progress=Math.min(1,t/(credits.dur-2.65));
    const y0=top-progress*span;
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.shadowColor='#07121e';ctx.shadowBlur=5;
    for(let i=0;i<CREDITS.length;i++){
      const [line,kind]=CREDITS[i],y=y0+i*row;
      if(!line||y<-30||y>H+30)continue;
      const last=kind==='end',heading=kind==='h',main=kind==='title';
      const finish=last?1:clamp((1-progress)*9,0,1);
      ctx.globalAlpha=clamp(Math.min(y/96,(H-y)/96),0,1)*opacity*finish;
      const size=(main?42:last?21:heading?15:kind==='en'?13:17)*(tall?1.28:coarse()?1.09:1);
      ctx.font=(main||last?'bold ':'')+size+(main?'px KaiTi,STKaiti,SimSun,serif':'px "Microsoft YaHei","PingFang SC",sans-serif');
      ctx.fillStyle=main||last?'#fff0cb':heading?'#edc68f':'#f0ece2';
      ctx.fillText(line,W*.5,y,W*.89);
    }
    ctx.restore();
    if(t>1.5&&left>1)text(coarse()?'点一下跳过':'按任意键跳过',W-23,H-20,tall?18:13,'rgba(255,240,209,.82)','right');
  }

  function footShadow(x,y,rx,alpha=.34){ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#05080c';ctx.beginPath();ctx.ellipse(x,y,Math.max(4,rx),Math.max(2.2,rx*.32),0,0,TAU);ctx.fill();ctx.restore();}
  function drawCrawler(e,P,w){const step=Math.sin((e.walk||0)+(e.seed||0)),crouch=w>0?.65:e.lunge>0?-.15:0;ctx.save();ctx.translate(0,-7-crouch*5);ctx.rotate(crouch*.35-(e.lunge>0?.25:0));
    line([-11,0,-16+step*4,5],2.6,P.claw,OL);line([9,0,14-step*4,5],2.6,P.claw,OL);line([-4,-2,-8+step*2,4],2,P.claw,OL);line([3,-2,7-step*2,4],2,P.claw,OL);
    shape(()=>{ctx.moveTo(-16,-1);ctx.quadraticCurveTo(-18,-15,0,-17);ctx.quadraticCurveTo(18,-15,16,-1);ctx.quadraticCurveTo(0,5,-16,-1);},lg(-16,-16,16,4,P.shellHi,P.shell,P.body),OL,1.6);
    shape(()=>{ctx.moveTo(-7,-13);ctx.quadraticCurveTo(0,-18,7,-13);ctx.quadraticCurveTo(0,-8,-7,-13);},P.shellHi);fl(0,-7,.32,[P.body,P.soul,'#f6fffb']);circle(-4,-9,1.35,'#120e0a');circle(4,-9,1.35,'#120e0a');circle(-3.6,-9.4,.45,P.eye);circle(4.4,-9.4,.45,P.eye);ctx.restore();}
  function drawHanger(e,P,w){ctx.save();const warn=e.hang==='warn',air=e.hang!=='land';
    if(air){ctx.strokeStyle=P.chain;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-78);ctx.quadraticCurveTo(warn?10:2,-40,Math.sin(time*(warn?18:3))*(warn?5:1.4),-18);ctx.stroke();}
    ctx.translate(warn?Math.sin(time*40)*2:0,0);ctx.rotate(e.hang==='drop'?.35:0);
    shape(()=>{ctx.moveTo(-9,-12);ctx.quadraticCurveTo(-12,2,-7,10);ctx.quadraticCurveTo(0,14,7,10);ctx.quadraticCurveTo(12,2,9,-12);ctx.closePath();},lg(-10,-12,10,10,P.clothHi,P.cloth),OL,1.5);
    shape(()=>ctx.rect(-7,-16,14,7),P.cage,OL,1.2);line([-7,-12,7,-12],1,P.chain);fl(0,-5,.4,[P.cloth,P.soul,'#fff']);circle(-2.2,-7,1.15,'#140e18');circle(2.6,-7,1.15,'#140e18');
    if(w>0||warn){ctx.globalAlpha=.45;line([-8,-18,-12,-26],1.4,P.soul);line([8,-18,12,-26],1.4,P.soul);}ctx.restore();}
  function drawClimbs(){
    if(!L.climbs)return;
    for(const [x,top,bottom] of L.climbs){
      if(x<cam-30||x>cam+W+30)continue;
      const left=x-8,right=x+8;
      line([left-3,top+1,right+10,top+1],4,'#65716b','#292c29');
      circle(right+7,top+1,1.4,'#c0bd9b');
      for(const rail of [left,right]){
        line([rail,top,rail,bottom-2],2.4,'#a28a64','#413c32');
        line([rail-1,top+2,rail+1,top+6],2,'#d0b58c');
      }
      for(let y=top+12;y<bottom-4;y+=16){
        line([left-1,y,right+1,y],3,'#a7855a','#43382d');
        box(left+1,y-1.2,11,1,'#d1b384');
      }
    }
  }
  function drawSprings(){
    if(!L.springs)return;
    for(const [x,y,w] of L.springs){
      if(x+w<cam-30||x>cam+W+30)continue;
      const lift=y-(p.y+p.h);
      const launching=p.vy<-600&&p.x+p.w>x&&p.x<x+w&&lift>=0&&lift<58;
      const top=y-3+(launching?3*(1-lift/58):0),base=y+10;
      box(x+1,y,w-2,11,'#263334');
      for(const mid of [x+w*.26,x+w*.74]){
        const span=base-top-3;
        line([mid-4,base,mid+4,base-span*.25,mid-4,base-span*.5,mid+4,base-span*.75,mid-3,top+3],2,'#a8b9af');
      }
      box(x+1,base,w-2,3,'#576462');
      poly([x,top+1,x+3,top-1,x+w-3,top-1,x+w,top+1,x+w-2,top+4,x+2,top+4],'#997858','#403a32',1);
      box(x+4,top,w-8,1.5,'#d8b77e');
    }
  }
  function drawBandDress(){const b=currentBand();if(!b)return;const id=b[2];
    if(id==='well'||id==='belly'||id==='cistern'||id==='gears'){ctx.save();ctx.strokeStyle='rgba(190,202,210,.32)';ctx.lineWidth=3;for(let x=Math.floor((cam-90)/250)*250;x<cam+W+90;x+=250){ctx.beginPath();ctx.arc(x,112,34,0,TAU);ctx.stroke();line([x,78,x,28],2,'#3c464e');}ctx.restore();}
    if(id==='chapel'||id==='nave'||id==='nest'||id==='tongue'){for(let x=Math.floor(cam/490)*490+70;x<cam+W+20;x+=490){if(inGap(x)||L.wicks?.some(w=>Math.abs(x-w.x)<140))continue;box(x-6,FLOOR-87,12,4,'#73604a');flame(x,FLOOR-87,.48,x);addLight(x-cam,FLOOR-96,76,'#ffcf86',.24);}}
    if(id==='wall'||id==='tower'||id==='gate'){for(let x=Math.floor(cam/510)*510+40;x<cam+W;x+=510){
      if(inGap(x))continue;
      line([x,FLOOR,x,221],2.8,'#574544',OL);circle(x,222,3.2,'#bf9e73');
      const wind=Math.sin(time*2+x)*3;
      poly([x,228,x+24,237+wind,x+20,264+wind,x+9,254,x,257],'#8a3948',OL,1.1);
    }}}
  function drawBandWash(){const b=currentBand();if(!b||state==='menu')return;const wash={cells:'16,28,42',well:'8,12,18',chapel:'52,30,16',drain:'12,28,18',cistern:'14,36,22',nest:'36,48,18',gate:'48,28,36',wall:'72,36,32',tower:'28,18,32',oss:'26,18,36',niche:'22,16,32',nave:'40,26,52',gears:'40,24,16',belly:'32,18,14',tongue:'52,30,18'}[b[2]];if(!wash)return;ctx.save();ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.17;ctx.fillStyle='rgb('+wash+')';ctx.fillRect(0,0,W,H);ctx.restore();}
  // The western entrance looks back towards the rooms the player just left. The prison begins
  // under the ash receiver; the other four journeys arrive from the firelit waystation.
  function paintArrivalMouth(theme,D){
    const ash=theme==='prison',r=ash?30:32,h=ash?27:36,spring=ash?-39:-65;
    const {face,edge,shade,metal}=D;
    // Tie the threshold into the left-hand cut wall. Broken courses taper out on the right.
    poly([-64,0,-64,spring-h-19,-47,spring-h-13,-41,spring-h+2,-27,spring-h+5,-25,0],lg(-61,0,-27,0,shade,face),'#323638',1);
    for(let i=0;i<5;i++){
      const y=-5-i*17;
      line([-63,y-2,-44,y-1,-32,y-2],1.3,shade);line([-57+(i%2)*12,y-2,-57+(i%2)*12,y-16],1.1,shade);
    }
    poly([r+3,0,r+4,spring+7,r+13,spring+9,r+13,spring+22,r+20,spring+24,r+20,-8,r+28,-6,r+29,0],shade);
    const arch=()=>{ctx.moveTo(-r,0);ctx.lineTo(-r,spring);ctx.ellipse(0,spring,r,h,0,Math.PI,TAU);ctx.lineTo(r,0);ctx.closePath();};
    ctx.save();ctx.beginPath();arch();ctx.clip();
    box(-r,-123,r*2,124,lg(-r,0,r,0,'#171d24',ash?'#39424a':'#765d44',shade));
    const back=spring*.64;
    poly([-r,0,-10,back,6,back,r,0],lg(0,back,0,0,ash?'#9da7aa':'#c09a6e',shade));
    for(const y of [.25,.50,.72]){const yy=back*(1-y);line([-10-(r-10)*y,yy,6+(r-6)*y,yy],1,'#49453e');}
    shape(()=>{ctx.moveTo(-17,back);ctx.lineTo(-17,spring+3);ctx.ellipse(-5,spring+3,12,h*.52,0,Math.PI,TAU);ctx.lineTo(7,back);},null,ash?'#626e75':'#b69a77',3);
    if(ash){
      // Ash slides down an iron throat. A raised, hinged grate still shelters its edge.
      poly([-r,-63,r-2,-54,r-7,-40,-r,-48],lg(0,-59,0,-41,'#ad9681','#565251'),'#333b3c',1.3);
      for(let i=0;i<5;i++)line([-27+i*11,-59+i,-23+i*10,-48+i],2.7,'#353c41');
      for(const x of [-25,20])circle(x,-48+x*.12,2.2,metal,'#333e44',.8);
    }else{
      // A staved oak door is pinned against the reveal; the inn's lamp is visible through it.
      poly([r-12,-3,r-13,spring-h*.74,r-1,spring-h*.88,r-1,0],lg(r-13,0,r,0,'#9b7351','#4e4137'),'#322f2d',1.3);
      line([r-8,spring-h*.75,r-7,-3],.9,'#b28d63');
      for(const y of [-58,-23]){
        line([r-12,y-1,r-2,y-4],2.8,'#434645');circle(r-9,y-2,1,'#d1b085');
        box(r-2,y-7,2.5,8,metal);
      }
      line([-11,back-28,-6,back-28,-6,back-24],1.4,'#9a8164');
      box(-8,back-24,4,5,'#f2c27c');bloom(-6,back-22,11,'#e8a75e',.32);
    }
    ctx.restore();
    for(const side of [-1,1]){
      for(let j=0;j<3;j++){const y=spring-j*spring/3;
        poly([side*r,y,side*(r+10),y-1,side*(r+11),y-spring/3-1,side*r,y-spring/3],lg(side*r,0,side*(r+11),0,face,shade),'#363a39',1);
        line([side*(r+1),y,side*(r+9),y-.5],1,edge);
      }
    }
    for(let i=0;i<9;i++){
      const a=Math.PI*(1+i/9),b=a+Math.PI/9;
      const point=(k,offset)=>[Math.cos(k)*(r+offset),spring+Math.sin(k)*(h+offset)];
      poly([...point(a,0),...point(a,10),...point(b,10),...point(b,0)],i%3?face:edge,shade,1);
      line([...point(a,10),...point(b,10)],1.2,edge);
    }
    poly([-r-9,0,-r+1,-3,r,-3,r+15,1,r+8,4,-r-15,3],lg(0,-3,0,4,edge,shade));
  }
  // The cross-gate stands across the route. Its back pier sits upstage, with a deep arch
  // returning to the front masonry, and a real slot for the grille to withdraw into.
  function paintLessonFrame(D){
    const {face,edge,shade,metal}=D;
    for(const side of [-1,1]){
      ctx.save();ctx.translate(side<0?-8:48,0);ctx.scale(side,1);
      poly([-4,0,1,-89,9,-85,11,-68,22,-65,23,-45,33,-43,34,-24,41,-22,45,0],lg(0,-78,43,-22,face,shade),'#2d3333',1.1);
      for(let i=0;i<4;i++){
        const y=-5-i*18,w=40-i*8;
        line([2,y,w,y-2],1.4,shade);line([7+(i%2)*7,y-2,8+(i%2)*7,y-16],1,shade);
        line([w-5,y-5,w-2,y-5.5],1,face);
      }
      ctx.restore();
    }
    poly([27,-164,51,-175,66,-170,66,-14,43,-1,27,-3],shade,'#252c2e',1.5);
    poly([43,-158,65,-170,65,-14,43,-1],lg(43,0,65,0,face,shade));
    for(let j=0;j<7;j++){const y=-150+21*j;line([44,y,64,y-10],1.3,'#343939');}
    // The winch head rests on the rear pier. Its casting carries the load above the arch.
    poly([24,-162,26,-174,51,-185,69,-179,69,-169,45,-157],lg(27,-182,61,-159,edge,face,shade),'#343b3c',1.2);
    line([28,-173,51,-183,66,-179],1.3,edge);
    poly([42,-160,57,-167,57,-143,49,-136,42,-139],'#414645',metal,.9);
    for(const b of [[44,-156],[54,-161],[52,-143]])circle(b[0],b[1],1.2,edge);
    shape(()=>{ctx.moveTo(-8,-107);ctx.bezierCurveTo(-8,-208,46,-205,46,-112);ctx.lineTo(46,-102);ctx.bezierCurveTo(38,-187,10,-176,8,-103);ctx.closePath();},lg(0,-200,25,-104,edge,shade,face),'#272e30',1.4);
    for(const side of [-1,1]){
      const x=side<0?-12:41;
      for(let j=0;j<5;j++){
        const y=-109+j*21.7,dx=j%2;
        poly([x-dx,y,x+10,y-1,x+13,y+18,x-1,y+21],lg(x,y,x+14,y+4,face,shade),'#2b3132',1.2);
        line([x+1,y+1,x+9,y],1.2,edge);
        if(j%2===0)line([x+4,y+2,x+6,y+6,x+5,y+9],.8,shade);
      }
      box(x-3,-112,19,5,face);box(x-3,-112,19,1.5,edge);
      poly([x-1,-8,x+12,-8,x+16,-1,x+15,1,x-4,1],face,'#303535',1);
    }
    const p=(a,r,h)=>[17+r*Math.cos(a),-108+h*Math.sin(a)];
    for(let i=0;i<9;i++){
      const a=Math.PI*(1+i/9),b=a+Math.PI/9,h=i===4?75:71;
      poly([...p(a,24,53),...p(a,35,h),...p(b,35,h),...p(b,24,53)],i%3?face:lg(0,-179,0,-127,edge,face),'#2c3335',1.3);
      line([...p(a,35,h),...p(b,35,h)],1.4,edge);
      const mid=(a+b)*.5;
      line([...p(mid,33,h-1),...p(mid+.04,29,h-6)],.75,shade);
    }
    line([-4,-105,-4,-9],2.1,metal);line([39,-109,39,-9],2,shade);
    box(-4,-4,44,3,'#414440');line([1,-3,37,-3],1,edge);
    if(L.theme==='sewers'){
      line([61,-9,61,-69,56,-73],4.3,'#73745f','#37433f');
      for(const y of [-21,-51])line([58,y,64,y-2],2,'#a09474');
      for(const x of [-17,-10,42,54]){
        line([x,-39,x+1,-23,x-2,-10],1.2,'rgba(105,139,101,.57)');
      }
    }else if(L.theme==='ramparts'){
      poly([-22,-57,-16,-57,-11,-25,-15,-21],'#846950','#453c36',1.2);
      line([-19,-54,-13,-27],1,'#bb9770');circle(-18,-50,1.4,metal);
      line([42,-102,54,-108],3.5,metal,'#403b35');line([42,-61,54,-67],3.5,metal,'#403b35');
    }else if(L.theme==='ossuary'){
      poly([54,-90,60,-102,64,-99,63,-68,55,-59],shade,edge,1.1);
      line([59,-91,58,-73],1.2,metal);line([56,-81,61,-84],1.1,metal);
      for(const x of [-19,-14]){box(x,-18,2,9,'#cab2a4');circle(x+1,-19,1.2,'#ddbb8e');}
    }else{
      gear(59,-118,7,11,.2,metal);circle(59,-118,3,shade);
      line([59,-108,59,-57],2.3,metal);poly([55,-55,62,-58,62,-45,56,-42],metal,shade,1);
    }
  }
  const arrivalStoneSprites=new Map();
  function arrivalStone(x,frame){
    const key=L.theme+(frame?'-gate':'-mouth');let sprite=arrivalStoneSprites.get(key);
    if(!sprite){
      sprite=document.createElement('canvas');sprite.width=332;sprite.height=384;
      const world=ctx;
      try{
        ctx=sprite.getContext('2d');ctx.setTransform(2,0,0,2,124,370);
        if(frame)paintLessonFrame(doorStonework[L.theme]);else paintArrivalMouth(L.theme,doorStonework[L.theme]);
      }finally{ctx=world;}
      arrivalStoneSprites.set(key,sprite);
    }
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(sprite,x-62,FLOOR-185,166,192);ctx.restore();
  }
  function lessonDoor(){
    if(!L.lesson)return;
    if(cam<119)arrivalStone(L===prison?46:48,false);
    const x=L.lesson.door;
    if(!x||x<cam-78||x>cam+W+20)return;
    const opened=!!run['les'+stage],k=flags.lessonLiftAt==null?1:clamp((time-flags.lessonLiftAt)/.34,0,1);
    const lift=opened?1-(1-k)**3:0,D=doorStonework[L.theme];
    ctx.save();ctx.translate(x,FLOOR);
    oval(22,-1,42,4,'rgba(16,19,19,.33)');
    ctx.save();ctx.beginPath();ctx.moveTo(-1,0);ctx.lineTo(-1,-106);ctx.ellipse(17,-106,18,57,0,Math.PI,TAU);ctx.lineTo(35,0);ctx.closePath();ctx.clip();
    ctx.translate(0,-lift*152);
    for(let j=0;j<4;j++){
      const b=j*10;
      poly([b,-170,b+4,-170,b+4,-9,b+2,-2,b,-9],lg(b,0,b+4,0,D.edge,'#444d4c',D.shade),'#303635',.8);
    }
    for(const y of [-129,-86,-27]){box(-2,y,39,5,D.metal);for(const b of [2,12,22,32])circle(b,y+2,1,'#cec0a1');}
    ctx.restore();ctx.restore();
    arrivalStone(x,true);
    ctx.save();ctx.translate(x,FLOOR);
    const weightY=-130+lift*81;
    line([50,-148,50,weightY],1.6,D.metal);
    poly([46,weightY,53,weightY-1,54,weightY+16,46,weightY+18],lg(45,0,54,0,D.edge,D.shade),D.shade,1.2);
    circle(49,-149,7,D.shade,D.metal,1.8);const a=.5+lift*6;
    line([49-Math.cos(a)*4,-149-Math.sin(a)*4,49+Math.cos(a)*4,-149+Math.sin(a)*4],1.4,D.edge);
    ctx.restore();
  }
  function drawSallyPort(x,open){
    const D=doorStonework.ramparts;
    ctx.save();ctx.translate(x,FLOOR);
    // A narrow postern behind the teaching arch opens back onto the rampart stairs.
    poly([-49,0,-47,-29,-34,-32,-34,-55,-23,-55,-21,-78,23,-83,31,-75,31,-38,41,-36,45,0],lg(-41,-78,39,-5,D.face,D.shade),'#413a37',1.3);
    for(const [y,w] of [[-55,31],[-35,35],[-17,41]])line([-w,y,w,y-2],1.7,D.shade);
    poly([-19,0,-19,-65,-10,-78,8,-79,20,-66,20,0],'#292a2c');
    if(open){
      poly([-17,0,-3,-24,4,-24,19,0],lg(0,-25,0,0,'#776859','#a18c71'));
      for(const y of [-17,-11,-5])line([-12-y*.34,y,11+y*.18,y],1.2,'#514945');
      box(5,-49,3,5,'#ffe3a3');bloom(7,-47,14,'#e9ae74',.45);
    }else{
      poly([-15,-2,-15,-63,-7,-73,6,-74,16,-63,16,-2],lg(-16,0,18,0,'#5b4839','#93745a','#584335'),'#3a312c',1);
      for(const b of [-9,0,9])line([b,-65,b,-3],1,'#493d35');
      for(const y of [-50,-19]){
        line([-14,y,13,y-2],3.3,'#434343');circle(-10,y,1,D.edge);circle(9,y-1,1,D.edge);
      }
      circle(8,-32,2.7,null,'#b99a72',1.1);
    }
    for(const side of [-1,1]){
      for(let j=0;j<4;j++){const y=-67+j*17;
        poly([17*side,y,25*side,y-1,26*side,y+14,17*side,y+16],j%2?D.face:D.shade,'#423b38',1);
        line([18*side,y+.5,24*side,y],1,D.edge);
      }
    }
    poly([-29,-69,-17,-87,12,-90,29,-72,23,-67,9,-79,-10,-78,-21,-65],lg(0,-88,0,-66,D.edge,D.face),'#473e3a',1.3);
    if(open||Math.abs(p.x-x)<132)text(open?'捷径已通':'城墙侧门 · 内侧落闩',0,-100,12,'#e5d2b5','center',true);
    ctx.restore();
  }
