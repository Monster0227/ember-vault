  const STORY_SPIRITS={
    smith:{body:'#acd1ce',shade:'#618589',scarf:'#b97b47',scarfDark:'#67432d',eye:'#253238',w:1.24,h:.91},
    bearer:{body:'#dcd4ec',shade:'#978baa',scarf:'#aa5261',scarfDark:'#623b50',eye:'#332d43',w:.90,h:1.19},
    child:{body:'#fff1cb',shade:'#dbbc91',scarf:'#65cabe',scarfDark:'#388e93',eye:'#443c49',w:.95,h:.83},
    warden:{body:'#637082',shade:'#33394b',scarf:'#796579',scarfDark:'#473d51',eye:'#ffca87',w:1.38,h:1.12}
  };
  function storySpirit(role,x,y,size,facing,t,palette,lantern,signal=0,voice=0){
    const P=palette||STORY_SPIRITS[role]||GH;
    const breath=Math.sin(t*2.1),sway=Math.sin(t*1.5+.3);
    const smith=role==='smith',bearer=role==='bearer',child=role==='child',warden=role==='warden';
    const blow=smith?Math.pow((1+Math.sin(t*3.3))*.5,3):0;
    const lift=child?signal*.65+.25+.18*sway:warden?.5+.45*sway:.42+.33*sway;
    ctx.save();ctx.translate(x,y);ctx.scale(size*facing*(P.w||1),size*(P.h||1));
    const lean=smith?-.16+.36*blow:child?.08+.065*lift:warden?-.07+.04*sway:.06*sway;
    ctx.translate(0,-9+breath);ctx.rotate(lean);ctx.translate(0,9);
    const scarfTip=-30+4*Math.sin(t*2.6);
    ribbon(-8,-22,-16,-25+sway*4,scarfTip,-20+Math.sin(t*2.6-.7)*5,6,1,P.scarf,OL,8);
    // Weighted folds stay close to the feet while the shoulders and head turn.
    shape(()=>{ctx.moveTo(-8,-30);ctx.quadraticCurveTo(-14,-26,-16,-8);
      ctx.quadraticCurveTo(-11,-10,-10,-4);ctx.quadraticCurveTo(-5,-3,-3,-8);
      ctx.quadraticCurveTo(2,1,6,-6);ctx.quadraticCurveTo(12,-2,15,-8);
      ctx.quadraticCurveTo(13,-25,7,-29);ctx.closePath();},lg(-16,0,14,0,P.shade,P.body,P.shade),OL,1.6);
    line([-9,-21,-11,-11,-10,-8],1.3,P.shade);line([5,-19,8,-12,8,-8],1,P.shade);
    if(smith){poly([-8,-24,9,-23,11,-7,-8,-8], '#83604a',OL,1);line([-6,-19,8,-18],1,'#d5ad78');}
    if(warden){for(let i=0;i<5;i++)link(-9+i*4,-23+Math.sin(i*.75)*3,i%2?.4:2,'#b29980',1.4);}
    const hx=2+sway*1.3,hy=-33+breath*.65+voice*.75+(smith?blow*2:0);
    ctx.save();ctx.translate(hx,hy);ctx.rotate((child?-.13*lift:smith?.17*blow:warden?.085:.06)*sway);
    shape(()=>{ctx.moveTo(-13,4);ctx.bezierCurveTo(-16,-3,-12,-15,-1,-16);
      ctx.bezierCurveTo(10,-17,15,-9,14,0);ctx.quadraticCurveTo(16,8,5,10);
      ctx.quadraticCurveTo(-8,13,-13,4);ctx.closePath();},lg(-12,-12,13,7,P.shade,P.body,P.body),OL,1.7);
    // The far cheek is in shadow; the lantern warms the lower edge of the near cheek.
    shape(()=>{ctx.moveTo(-12,-7);ctx.quadraticCurveTo(-14,4,-7,8);ctx.quadraticCurveTo(-1,11,6,8);
      ctx.quadraticCurveTo(-7,8,-12,-7);},P.shade);
    line([8,7,11,5,12,2],.85,child?'#ffdf9d':'#ffeac1');
    if(child){
      shape(()=>{ctx.moveTo(-13,-3);ctx.quadraticCurveTo(-15,-15,-3,-16);
        ctx.quadraticCurveTo(6,-18,11,-11);ctx.quadraticCurveTo(6,-13,4,-8);
        ctx.quadraticCurveTo(3,-12,1,-10);ctx.quadraticCurveTo(-4,-10,-8,-3);
        ctx.quadraticCurveTo(-11,2,-13,1);ctx.closePath();},'#ac855c','#68553f',.9);
      poly([-10,-8,-15,-15,-19,-14,-17,-9,-12,-7,-17,-4,-15,-2,-9,-6],P.scarf,OL,.85);
      circle(-11,-7,1.8,'#afe4cc');oval(8,2.5,2.3,1.2,'#edc19a');
    }
    if(smith){poly([-14,-7,-11,-14,-2,-17,9,-14,14,-9,12,-7,-3,-11],'#947650',OL,1.3);
      line([-9,-13,5,-14],1,'#d5b17e');}
    if(warden){poly([-14,-8,-17,-20,-8,-14,0,-23,8,-14,16,-20,13,-7],'#363948','#b99a73',1.3);}
    const blink=clamp(Math.abs((t%4.1+4.1)%4.1-3.8)*9,.12,1),gaze=sway*1.3;
    oval(2+gaze,-2,2.2,3.5*blink,P.eye);oval(9+gaze,-2.5,1.9,3.1*blink,P.eye);
    if(child&&!voice&&talk?.lines[talk.i][0]==='青带女孩'&&talk.shown<talk.text.length&&talk.wait<=0)voice=.6*Math.abs(Math.sin(t*13));
    if(child||voice>0)oval(7,4,1.8,.4+voice*1.5,P.scarfDark);
    if(blink>.5&&!warden){circle(2.6+gaze,-3,.7,'#fff');circle(9.4+gaze,-3.5,.6,'#fff');}
    ctx.restore();
    ribbon(-12,-24,-1,-18,10,-23,4,3,P.scarf,OL,8);
    let handX=16+lift*3,handY=-17-lift*8;
    if(lantern&&!child&&!warden){handX=20+lift*3;handY=-35-lift*9;}
    if(smith){handX=9+14*blow;handY=-35+24*blow;}
    if(bearer){handX=6+sway*1.5;handY=-29;}
    const hand=armPose(6,-23,handX,handY,1);
    handX=hand.hx;handY=hand.hy;
    sleeve(-7,-23,-10+sway*2,-12-breath*1.3,-3,P,true);
    if(bearer){ctx.save();ctx.translate(handX,handY);ctx.rotate(-.12+sway*.06);
      line([0,27,0,-40],2.3,'#cfaf81',OL);ribbon(0,-36,-14,-42+sway*4,-32,-33+breath*4,12,7,'#a75667',OL,8);ctx.restore();}
    if(smith)hammer(handX,handY,-2.3+2.85*blow,17);
    if(child||warden||lantern){
      ctx.save();ctx.translate(handX,handY);ctx.rotate(.13*sway-(child?signal*.25:0));
      line([0,0,-4,6,5,6,0,0],1.2,'#c5a67c');
      poly([-4,6,5,6,6,15,1,18,-5,15],'#293432','#bb9970',1);
      fl(0,15,.36,child?['#438754','#98db85','#f3ffe6']:warden?['#458f89','#98e8d1','#f2ffe5']:undefined);
      bloom(0,13,18,child?'#a4e78c':warden?'#8be1ce':'#ffcd85',.35);ctx.restore();
    }
    sleeve(6,-23,handX,handY,3.2,P,false,hand);
    line([handX-1.1,handY+1.8,handX+1.3,handY+1],.7,P.shade);
    circle((6+handX)*.5+2,(-23+handY)*.5+4,.8,'#c3ab7d');
    ctx.restore();
  }
  // 阿苓叫门的暗号：两次短摆，中间有一个清楚的停顿。
  function lanternSignal(t){
    const beat=(Math.max(0,t)%4.2)-.35;
    if(beat<0||beat>1.7)return 0;
    const swing=beat<.9?beat:beat-.9;
    return swing<.8?Math.sin(swing/.8*TAU)*Math.sin(swing/.8*Math.PI):0;
  }
  // The works, the crossing and the bell form one place. The same tower can
  // be seen across the water, from the bridge and through the prison window.
  const QUAY_BELL_RATE=1.65;
  function hangingQuayBell(t,ringing){
    const angle=ringing?Math.sin(t*QUAY_BELL_RATE)*.19:0;
    ctx.save();ctx.rotate(angle);
    shape(()=>ctx.ellipse(16,0,6.5,15,0,0,TAU),null,'#81674e',2);
    line([16,-13,16,13,11,1,21,-3],1.2,'#967752');
    line([21,-1,24+Math.sin(angle)*12,46],1.1,'#bc9a71');
    line([-19,0,18,0],4,'#4a3734');
    line([-2,23,-4,39],2,'#47352e');circle(-4,39,2.6,'#d5aa7a');
    ctx.save();ctx.translate(-2,2);ctx.scale(.15,.145);bigBell('#62472f','#d2a069');ctx.restore();
    oval(-2,35,16,2.7,'#654a38');line([-16,33,-5,34,11,33],1.3,'#eac799');
    ctx.restore();
  }
  function quayBell(x,y,scale,t,ringing){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    const painting=scenePainting('quay-belfry');
    if(painting){
      const width=242*painting.naturalWidth/painting.naturalHeight;
      ctx.imageSmoothingEnabled=true;ctx.drawImage(painting,-width/2,-242,width,242);
      ctx.translate(0,-165);ctx.scale(.72,.72);hangingQuayBell(t,ringing);
      ctx.restore();return;
    }
    const mortar='#494953',sun='#887968',timber='#4a3734';
    poly([-32,0,-24,-109,21,-111,33,0],lg(-32,0,24,0,mortar,sun));
    poly([21,-111,42,-121,50,-7,33,0],'#46474d');
    for(let row=0;row<6;row++){
      const yy=-12-row*15;
      line([-26,yy,23,yy-2,43,yy-9],1,'#525052');
      poly([-25,yy,-16,yy-1,-15,yy-13,-24,yy-13],row%2?'#8b8276':'#908777');
      poly([15,yy-3,23,yy-3,22,yy-15,14,yy-14],row%2?'#7d7269':'#8c7f70');
      for(let j=0;j<2;j++){const xx=-17+j*23+(row%2)*6;line([xx,yy-2,xx+1,yy-13],.9,'#5c5757');}
    }
    poly([-37,1,-29,-65,-21,-67,-23,0],'#ada08a');poly([24,0,21,-66,27,-64,37,0],'#665e57');
    shape(()=>{ctx.moveTo(-9,0);ctx.lineTo(-9,-33);ctx.quadraticCurveTo(0,-53,9,-34);ctx.lineTo(9,0);},'#302c32','#a2937b',2);
    poly([-32,-103,25,-104,47,-114,42,-119,24,-111,-32,-111],'#a48a70');
    poly([24,-106,43,-115,43,-177,24,-171],'#443b3f');
    line([41,-118,40,-174,24,-114],4,'#826e60');
    // The bell hangs on a timber axle. A rope winds around its side wheel.
    ctx.save();ctx.translate(-1,-161);hangingQuayBell(t,ringing);ctx.restore();
    for(const px of [-28,22]){box(px,-174,5,69,timber);line([px+1,-170,px+1,-109],1.1,'#bc9872');}
    line([-27,-145,-13,-170,9,-170,24,-149],4,'#785c49');line([-31,-173,26,-173],5,'#9d7c5d');
    poly([-41,-173,-14,-194,-4,-219,1,-228,9,-204,34,-178,27,-173],lg(-25,-211,21,-173,'#718286','#3b525b'));
    poly([1,-228,21,-219,30,-198,51,-187,34,-178,9,-204],'#35434d');
    line([4,-218,13,-200,31,-181],1,'#859593');line([-18,-190,7,-193,18,-190],.9,'#87948c');
    line([-41,-173,-13,-193,-1,-222],1.5,'#bec2ac');
    line([-40,-172,30,-174,50,-185],3,'#9e8667');line([1,-224,1,-241,4,-244],1.7,'#726553');circle(1,-230,2.1,'#e2b17b');
    ctx.restore();
  }
  function quayHills(t){
    stageFill([[0,'#182a44'],[.32,'#5f7385'],[.52,'#cd9e8c'],[.65,'#e6b58a'],[1,'#304752']]);
    stageStars(25,14,.44);bloom(-210,-177,66,'#ffddba',.33);circle(-210,-177,9,'#ffdfb3');
    for(let i=0;i<5;i++){
      const x=-400+i*165+Math.sin(t*.06)*3,y=-155-(i*37)%112;
      shape(()=>{ctx.moveTo(x-35,y+6);ctx.quadraticCurveTo(x-12,y+4,x+9,y-2);ctx.quadraticCurveTo(x+29,y-4,x+68,y-5);ctx.quadraticCurveTo(x+23,y-1,x+5,y+3);ctx.closePath();},'rgba(243,203,172,.18)');
    }
    for(let band=0;band<2;band++){
      const base=band?-10:-42;
      shape(()=>{ctx.moveTo(-940,160);for(let x=-940;x<=940;x+=16){
        const ridge=18*Math.sin(x*.011+band*2)+13*Math.cos(x*.026+band)+4*Math.sin(x*.061);
        ctx.lineTo(x,base-ridge-(band?5*Math.abs(Math.sin(x*.41)):0));}
        ctx.lineTo(940,160);},band?'#586774':'#85828a');
    }
    const grove=rng(704);
    for(let i=0;i<74;i++){
      const x=grove()*1040-520,w=2+grove()*4,h=w*(2+grove());
      const y=-8-18*Math.sin(x*.011+2)-13*Math.cos(x*.026+1)-4*Math.sin(x*.061);
      poly([x-w,y+2,x-w*.36,y-h*.38,x-w*.65,y-h*.35,x,y-h,x+w*.56,y-h*.4,x+w*.35,y-h*.38,x+w,y+2],'#54646f');
    }
    box(-1000,16,2000,400,lg(0,16,0,195,'#91a1a2','#567981','#263b4b'));
    shape(()=>{ctx.moveTo(-880,16);ctx.lineTo(870,16);ctx.lineTo(870,21);for(let x=870;x>=-880;x-=21)ctx.lineTo(x,20+Math.sin(x*.014)*2+Math.cos(x*.038)*1.4);},'#697c83');
    for(let i=0;i<39;i++){
      const x=-650+(i*179)%1291,y=24+(i*31)%155,d=4+(i%5)*4;
      line([x+Math.sin(t*.7+i)*2,y,x+d,y-.7],.85,i%3?'rgba(201,211,201,.38)':'rgba(255,210,161,.58)');
    }
  }
  function lampWorks(t){
    ctx.save();ctx.translate(-122,27);
    const painting=scenePainting('lampworks');
    if(painting){
      const width=202,height=width*painting.naturalHeight/painting.naturalWidth;
      ctx.imageSmoothingEnabled=true;ctx.drawImage(painting,-109,4-height,width,height);
      for(let i=0;i<6;i++){
        const u=(t*.17+i/6)%1;
        oval(-67+u*20,6-height-u*25,1+u*6,1+u*3,'rgba(212,199,183,'+(.19*(1-u))+')');
      }
      bloom(-68,-23,17,'#ffa35a',.25+.04*Math.sin(t*5));
      storySpirit('smith',-15,0,.63,1,t);ctx.restore();return;
    }
    // The chimney stands on the kiln side of the roof, with a wind-bent plume.
    for(let i=0;i<7;i++){
      const u=(t*.15+i/7)%1;
      oval(-42+u*29,-123-u*32,2+u*9,1.6+u*4,'rgba(212,199,183,'+(.22*(1-u))+')');
    }
    poly([-48,-82,-48,-122,-39,-122,-38,-83],'#71605b');
    box(-50,-125,13,5,'#9b8171');line([-47,-113,-39,-113],1,'#aa8874');
    // Cutaway of an open lamp-making bay under a roof with a visible return.
    poly([-85,-69,31,-67,32,2,-85,0],lg(-85,0,28,-45,'#625345','#ad8964'));
    poly([31,-67,65,-83,65,-7,31,2],'#534846');
    poly([-90,-67,-53,-105,38,-106,67,-83,31,-66],'#2e4149');
    poly([-91,-68,-54,-108,35,-111,3,-73],lg(-70,-109,-35,-67,'#718083','#3a5058'));
    poly([3,-73,35,-111,71,-84,33,-64],'#8a7363');
    poly([14,-75,35,-101,57,-85,33,-73],'#776252');
    line([15,-74,33,-77,35,-101,37,-79,57,-85],2,'#554c41');
    for(let i=0;i<3;i++)line([-82+i*9,-79-i*9,11+i*8,-83-i*8],1.1,'#88918b');
    for(let i=0;i<5;i++)line([-77+i*17,-80,-68+i*17,-91],.8,'#45555d');
    line([-92,-67,5,-71,34,-64,71,-83],3,'#bea388');
    poly([-76,-59,12,-62,12,-5,-76,-5],lg(-75,-36,13,-36,'#483a36','#946744','#423637'));
    // Refractory brick surrounds the little furnace and glows onto the bench.
    shape(()=>{ctx.moveTo(-67,-6);ctx.lineTo(-67,-37);ctx.quadraticCurveTo(-53,-64,-40,-38);ctx.lineTo(-40,-6);},'#4d3a36','#b18665',4);
    for(let i=0;i<6;i++){const a=Math.PI*(1+i/5);line([-53+14*Math.cos(a),-37+14*Math.sin(a),-53+18*Math.cos(a),-37+18*Math.sin(a)],1.3,'#72584c');}
    bloom(-53,-25,31,'#ffac67',.58);fl(-54,-16,.85,['#be5d39','#ff9d57','#ffe3a2']);
    for(let i=0;i<3;i++){const x=-23+i*12,yy=-44+(i%2)*5;
      line([x,-59,x,yy],.8,'#c2a17a');
      poly([x-3,yy,x+3,yy,x+4,yy+6,x,yy+9,x-4,yy+6],i===1?'#ffd48a':'#be9a65','#573e36',1);}
    storySpirit('smith',-13,0,.71,1,t);
    poly([-7,-15,18,-16,24,-13,-2,-12],'#d7ad78');line([-2,-12,-3,0,1,0],2.5,'#705440');line([17,-13,17,-1],2.5,'#705440');
    line([-79,0,-79,-63,16,-66,17,0],4,'#463c38');line([-78,-47,-67,-62],3,'#8e6d54');
    line([36,-63,64,-77,64,-7],3,'#b29374');line([39,-13,61,-70],2.5,'#796657');
    // Stacked fuel and two iron hoops are readable even in the wide shot.
    for(let k=0;k<5;k++){const xx=40+(k%3)*6+(k>2?3:0),yy=-4-(k>2?6:0);
      poly([xx,yy-5,xx+9,yy-10,xx+13,yy-7,xx+3,yy+1],'#534537');
      oval(xx+1,yy-2,3.3,2.6,'#b08e61');}
    line([-87,-58,-87,-6,-94,-2],1.6,'#6c6258');
    poly([-94,0,30,2,69,-9,71,-3,30,9,-94,8],'#ab9a85');
    ctx.restore();
  }
  function quayBridge(){
    // Join each arch to the deck with a single silhouette. Water shows
    // through the openings, and each stone joint points to the arch centre.
    const centers=[-253,-135,-17,101,219,337],r=47,ry=50,foot=123;
    shape(()=>{ctx.moveTo(-850,47);ctx.quadraticCurveTo(-15,30,790,49);ctx.lineTo(790,foot);
      for(let i=centers.length-1;i>=0;i--){const x=centers[i];ctx.lineTo(x+r+7,foot);ctx.ellipse(x,foot,r+7,ry+7,0,0,Math.PI,true);}
      ctx.lineTo(-850,foot);ctx.closePath();},lg(0,34,0,foot,'#9d9182','#716e69','#4d585e'));
    centers.forEach(x=>{
      shape(()=>ctx.ellipse(x,foot,r+7,ry+7,0,Math.PI,TAU),null,'#5d5c5a',3);
      shape(()=>ctx.ellipse(x,foot,r+8,ry+8,0,Math.PI,TAU),null,'#b8a58c',2);
      for(let i=1;i<12;i++){const a=Math.PI+i*Math.PI/12,c=Math.cos(a),sn=Math.sin(a);
        line([x+(r+8)*c,foot+(ry+8)*sn,x+(r+15)*c,foot+(ry+16)*sn],1.4,'#726e68');}
      const px=x+r+10;
      poly([px-5,foot+1,px+1,foot-27,px+7,foot-31,px+12,foot-1,px+4,foot+4],'#696e6b');
      line([px+1,foot-25,px+3,foot],1.2,'#b39f88');
    });
    shape(()=>{ctx.moveTo(-850,42);ctx.quadraticCurveTo(-15,19,790,42);ctx.lineTo(790,50);ctx.quadraticCurveTo(-15,32,-850,50);ctx.closePath();},'#c0ae94');
    shape(()=>{ctx.moveTo(-850,49);ctx.quadraticCurveTo(-15,31,790,49);},null,'#545c60',2);
    for(let i=-8;i<=8;i++){
      const x=i*44+6*(i%2),y=42+Math.pow(x/300,2);line([x,y,x-2,y+6,x-15,y+7],1,'#78746e');
      if(i%3)line([x+7,y+12,x+23,y+12,x+25,y+8],1,'#868079');
    }
    for(let i=-7;i<=7;i++){
      const x=i*64,y=29+Math.pow(x/190,2)*.55;
      poly([x-3,y-19,x+2,y-20,x+3,y-1,x-3,y],'#50585b');line([x-3,y-20,x+2,y-21],1.3,'#ccb99c');
      shape(()=>{ctx.moveTo(x+2,y-16);ctx.quadraticCurveTo(x+29,y-9,x+62,y-16);},null,'#665b53',1.3);
    }
  }
  function quayBoat(x,y,s,t){
    ctx.save();ctx.translate(x,y+Math.sin(t*.8)*1.3);ctx.scale(s,s);
    oval(0,6,38,3,'rgba(37,57,65,.36)');
    shape(()=>{ctx.moveTo(-42,-10);ctx.quadraticCurveTo(-13,-1,28,-8);ctx.lineTo(40,-16);
      ctx.quadraticCurveTo(32,5,11,6);ctx.quadraticCurveTo(-26,8,-42,-10);},'#494643','#9b8b75',1.6);
    line([-33,-5,-9,0,16,-1,32,-7],1.3,'#7e6d5a');line([-17,-3,13,-10,24,-13],1.8,'#9f8469');
    line([31,-8,48,-16,71,-32],.95,'#625b52');ctx.restore();
  }
  function quayWide(t){
    const image=scenePainting('quay');
    if(image)paintBackdrop(image,0,H,.48+Math.min(t,8)*.002,1.025);
    const s=(tall?Math.min(W/440,H/475):Math.min(W/785,H/479))*(1+Math.min(t,6)*.002);
    ctx.translate(W*.5,H*(tall?.53:.585));ctx.scale(s,s);
    if(!image)quayHills(t);
    quayBell(135,25,.98,t,true);lampWorks(t);quayBridge();
    quayBoat(tall?7:-222,139,.96,t);
    // Contact shadows place both guides on the bridge surface.
    oval(53,32,8,1.7,'#666360');storySpirit('bearer',53,33,.54,-1,t+.6);
    oval(-51,32,12,2,'#666360');oval(7,32,14,2,'#666360');
    storySpirit('child',-51,34,.74,1,t+1.3,null,true,lanternSignal(t));
    storySpirit('hero',7,34,.86,-1,t,heroPal(),true);
  }
  function porridgeCart(x,y,size,travel,covered,bell,pusher,sit=0){
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);
    if(pusher){
      const step=Math.sin(travel*.24);
      line([-41,-15+sit*9,-43+sit*8,-7+sit*2,-43+step*4+sit*11,-1],3.7,'#625458');
      line([-38,-15+sit*9,-38+sit*9,-8,-38-step*4+sit*10,-1],3.5,'#4c444e');
      ctx.save();ctx.translate(-40,-13+sit*9);ctx.rotate(sit*.14);ctx.translate(40,13);
      poly([-46,-13,-46,-26,-41,-30,-35,-27,-32,-13],'#8f7970','#4c454c',1.4);
      circle(-39,-32,4.8,'#ccab88','#62545a',1);line([-45,-32,-43,-36,-39,-37,-35,-34],2.7,'#736066');
      line([-37,-24,-32,-19,-24,-20],2.7,'#b09579');ctx.restore();
    }
    line([-28,-20,16,-8],3,'#8b6950',OL);
    poly([-16,-18,22,-18,17,-7,-11,-7],'#a18064','#57474a',1.6);
    for(let i=0;i<3;i++)line([-7+i*9,-15,-6+i*9,-9],1,'#775e50');
    ctx.save();ctx.translate(5,-7);ctx.rotate(travel/7);
    circle(0,0,6.7,'#5e5557','#c8ab85',1.7);
    for(let i=0;i<3;i++){const a=i*Math.PI/3;line([Math.cos(a)*5,Math.sin(a)*5,-Math.cos(a)*5,-Math.sin(a)*5],1.2,'#b39675');}
    circle(0,0,1.5,'#e6cba9');ctx.restore();
    shape(()=>{ctx.moveTo(-13,-27);ctx.quadraticCurveTo(-16,-16,-5,-17);ctx.quadraticCurveTo(5,-17,1,-27);ctx.closePath();},'#866b55','#493e42',1.4);
    oval(-6,-27,8.4,2.4,'#c6a57b');line([-10,-29,-4,-30,-1,-29],1.4,'#7d634f');
    for(let i=0;i<3;i++){const y=-20-i*2.8;oval(11,y,7.1,2.6,'#bea596');line([5,y-1,16,y-1],1,'#e3cdb4');}
    if(covered>0){
      const xx=2+12*(1-covered);poly([xx,-30,19,-28,22,-17,16,-19,13,-23,xx,-25],'#e6dbba','#9f9180',1);
      line([13,-28,17,-21],.9,'#b6aa95');
    }
    if(bell){
      ctx.save();ctx.translate(-23,-18);ctx.rotate(Math.sin(travel*.15)*.32);
      line([0,-2,0,2],1,'#deb98a');poly([-1,1,2,1,4,6,-3,6],'#d4ac6e','#715b51',.9);circle(.5,7,1,'#eed29b');ctx.restore();
    }
    ctx.restore();
  }
  const chapterPalettes={
      sewers:['#122b2e','#385352','#101e24','#98856b','#504e47'],
      ramparts:['#634252','#c57f63','#59485c','#b69379','#705c61'],
      ossuary:['#312a3d','#51485c','#272131','#91818d','#544a58'],
      tower:['#3b2d30','#705346','#231e25','#b79871','#675047']
  };
  function chapterApproach(theme,t){
    const [sky,horizon,dark,lip,face]=chapterPalettes[theme];
    storyInterior(theme,[[0,sky],[.7,horizon],[1,dark]],'rgba(22,24,32,.19)');
    const sewer=theme==='sewers',timber=theme==='tower',end=sewer?12:880;
    if(!timber){
      poly([-880,96,end-6,96,end-11,135,end-31,150,end-48,176,end-48,350,-880,350],lg(0,96,0,255,face,dark));
      for(let x=-640;x<end-45;x+=86){
        for(let row=0;row<3;row++){const y=119+19*row,left=x+(row%2)*31;
          if(left+36<end-44)line([left,y,left+36,y-1,left+39,y+10],1.25,'rgba(25,27,30,.48)');}
      }
    }
    poly([-880,85,end,85,end-7,97,end-26,115,-880,120],face,'#3f3940',2.1);
    line([-880,85,end,85,end-7,97],3,lip);
    for(let x=-650;x<end-43;x+=timber?79:53){
      line([x,86,x-4,92,x+2,95],1.3,lip);
      if(!timber)line([x-2,96,x+18,96,x+22,104],1.15,'#4d454b');
    }
    if(timber)for(const x of [-255,-45,175,395]){line([x,113,x+2,230],12,'#5c473d',OL);line([x+4,174,x+66,111],9,'#795e4a',OL);}
    if(sewer){
      const u=pageMotion(talk.i,1,talk.faceAge,1.8),x=53+69*u,y=102+Math.sin(t*2.4)*1.9;
      for(let i=0;i<6;i++){const k=i*28;line([22+k,109+Math.sin(t+i)*2,37+k,108+Math.sin(t+i+.4)*2],1.6,'#9eb5a1');}
      line([-55,61,39+13*Math.sin(Math.PI*u),99-14*u],4.3,'#a78b68',OL);
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI*(1-u)+.07*Math.sin(t*2));
      poly([-15,-16,-1,-23,14,-16,9,-2,-7,0],'#d4c9a3','#555b4f',1.6);line([-14,-15,0,-11,13,-15],1.5,'#948861');line([0,-11,0,-2],1.2,'#948861');ctx.restore();
    }else if(theme==='ramparts'){
      ctx.save();ctx.translate(16,150);drawBridgeReply(2,talk.i<2?0:talk.faceAge,t);ctx.restore();
      line([89,84,89,-33],5,'#897460',OL);circle(89,-37,4.4,'#bf9c77');for(let k=0;k<4;k++)shape(()=>ctx.ellipse(90,38+k*3,7,12,-.27,0,TAU),null,'#c9ab80',1.7);
    }else if(timber){
      ctx.save();ctx.translate(142,-51);
      // A working inspection window is set in a narrow masonry pier from the floor to the roof beam.
      poly([-89,-200,-80,-208,75,-208,80,138,-90,138],lg(-90,0,81,0,'#53413e','#66514a','#403536'),'#3a3032',2);
      for(let row=-5;row<=4;row++){const y=row*25,offset=row%2?17:0;
        line([-84,y,77,y-2],1.3,'#765e52');
        for(let x=-71+offset;x<76;x+=36)line([x,y,x-2,y+23],1.1,'#4c3e3c');
      }
      shape(()=>{ctx.moveTo(-71,41);ctx.lineTo(-71,-39);ctx.quadraticCurveTo(-63,-65,-17,-68);
        ctx.quadraticCurveTo(41,-71,61,-40);ctx.lineTo(61,40);ctx.closePath();},lg(0,-67,0,40,'#6d5c61','#987a72','#74656a'),'#604e47',7);
      for(let i=0;i<7;i++){const a=Math.PI*(1+i/6),x=-5+67*Math.cos(a),y=-37+33*Math.sin(a);
        line([x,y,x+6*Math.cos(a),y+7*Math.sin(a)],1.4,'#a48872');}
      poly([-68,5,-46,0,-30,7,-11,-2,22,-10,58,-2,58,36,-68,38],'#71646a');
      poly([-69,16,58,4,58,14,-69,26],'#a38979');line([-67,16,57,5],1.8,'#cab99a');
      const sit=pageMotion(talk.i,1,talk.faceAge,1.4);
      porridgeCart(5,10,.82,0,sit,false,true,sit);
      poly([-76,38,64,36,69,44,-78,47],'#866954','#4c4141',1.7);ctx.restore();
    }else{
      line([86,82,86,-49],4,'#837267',OL);
      const drift=Math.sin(t*1.7)*4;
      poly([87,-45,119,-42,127+drift,-47,122+drift,-28,115,-17,85,-22],'#955d65','#5c464e',1.6);stitchHouse(101,-32,.9,'#e3b87d');
    }
    const hx=sewer?-67:-57;
    oval(hx,85,18,3,'rgba(28,26,32,.55)');
    storySpirit('hero',hx,85,1.42,sewer||timber?1:-1,t,heroPal(),true);
  }
  function drawDawnBridge(page,age,t,leftBound=-550){
    const bridge=scenePainting('dawn-bridge');
    if(bridge){
      // Coordinates follow the painted lintels, roadway and waterline of the bridge plate.
      const w=tall?601:clamp((226-leftBound)*.8,641,910),h=w*bridge.naturalHeight/bridge.naturalWidth;
      const left=195-w,road=93,top=road-h*.552,water=top+h*.941;
      const bank=scenePainting('dawn-bank');
      if(bank){const bankW=Math.max(305,(left+w*.12-leftBound+42)),bankH=bankW*bank.naturalHeight/bank.naturalWidth;
        ctx.save();ctx.translate(left+w*.12,road-bankH*.51);ctx.scale(-1,1);
        ctx.imageSmoothingEnabled=true;ctx.drawImage(bank,0,0,bankW,bankH);ctx.restore();}
      ctx.save();ctx.translate(left,top);ctx.scale(w/2172,h/724);ctx.imageSmoothingEnabled=true;
      ctx.save();ctx.translate(0,681);ctx.scale(1,-.41);ctx.globalAlpha=.23;ctx.drawImage(bridge,0,-681,2172,724);ctx.restore();
      ctx.drawImage(bridge,0,0,2172,724);
      for(const [i,x,y] of [[0,264,223],[1,470,214],[2,756,319],[3,954,226]]){
        const open=pageMotion(page,5,age,.84,.46*i);
        if(open<=0)continue;
        const width=i===2?28:25,height=i===2?35:37;
        box(x-width/2,y-height/2,width*open,height,lg(x,y-height*.5,x,y+height*.5,'#ad7341','#ffe4a1'));
        line([x,y-height*.5,x,y+height*.5],3,'#725139');line([x-width*.5,y+1,x+width*.5,y+1],3,'#725139');
        bloom(x,y,52,'#ffbf6d',.48*open);fl(x+4,y+height*.36,.46*open);
      }
      const arrive=pageMotion(page,5,age,4.4,.75),travel=arrive*1015;
      porridgeCart(865+travel,402,2.1,travel/2.1,1,!!run.found?.supperCart,true,1-pageMotion(page,5,age,.65));
      ctx.restore();
      for(let i=0;i<9;i++){
        const x=left+w*(.07+i*.105),ripple=3+2*Math.sin(t*.88+i);
        line([x-ripple,water+2+i%3,x+ripple,water+2+i%3],.7,'rgba(242,207,152,.42)');
      }
      // Chimney smoke and swallows give the valley a different rhythm from the cart.
      for(let i=0;i<3;i++){const u=(t*.10+i/3)%1,x=left+w*.24+u*15,y=top+h*.034-u*23;
        shape(()=>{ctx.moveTo(x-2,y+3);ctx.quadraticCurveTo(x+8,y-3,x+4,y-10);},null,rgba('#e7dbcb',.32*(1-u)),1+u*3);}
      for(let i=0;i<3;i++){const x=((t*7+i*19)%750)-460,y=-114-i*9+Math.sin(t*.48+i)*3,wing=Math.sin(t*4.7+i)*2;
        line([x-4,y+wing,x,y+1,x+4,y+wing],1.2,'#525862');}
      for(const pier of [.071,.282,.498,.716,.932]){
        const bx=left+w*pier;footShadow(bx,water,17,.17);
        for(let j=0;j<4;j++){const q=6+Math.sin(t*1.8+j)*3,b=bx+8*Math.sin(j*5+t*.48);
          line([b-q,water+2+j*3,b+q,water+2+j*3],.78,rgba('#ffe3b5',.37-.06*j));}
      }
      return {x:left+w*.122,y:top+h*.308};
    }
    const arrive=pageMotion(page,5,age,3.4,.55),roll=arrive*205;
    ctx.save();ctx.translate(-42,37);
    // The road descends from the houses to the mountain rest stop. The piers go down into the valley.
    for(let i=0;i<3;i++){
      const x=-207+i*81,y=15+i*5;
      shape(()=>{ctx.moveTo(x,y);ctx.lineTo(x+82,y+5);ctx.lineTo(x+82,168);
        ctx.lineTo(x+73,168);ctx.lineTo(x+73,y+27);ctx.bezierCurveTo(x+68,y+3,x+16,y+1,x+12,y+24);
        ctx.lineTo(x+12,168);ctx.lineTo(x,168);ctx.closePath();},'#594651');
    }
    for(const [i,x,h] of [[0,-202,28],[1,-163,40],[2,-116,29],[3,-81,35]]){
      const base=11+(x+202)*.065,w=i%2?35:30,roof=base-h;
      poly([x,roof,x+w,roof+2,x+w,base+4,x,base+2],i%2?'#987971':'#91706b');
      poly([x+w-7,roof+3,x+w+2,roof-3,x+w+2,base-1,x+w-7,base+4],'#70565a');
      if(i!==2){box(x+5,roof-14,4,10,'#81645e');box(x+4,roof-15,6,2,'#aa8a75');}
      poly([x-4,roof,x+w*.30,roof-11-i%2*5,x+w*.65,roof-12-i%2*5,x+w+5,roof-2,x+w-7,roof+4],i%2?'#674e55':'#755958');
      line([x+1,roof-1,x+w*.31,roof-11-i%2*5,x+w*.63,roof-12-i%2*5],1.4,'#b49483');
      line([x+2,roof,x+w-3,roof+2],1.3,'#b79678');
      line([x+3,base-1,x+3,roof+3,x+5,roof+3],1.5,'#b49681');box(x+w-12,base-11,5,12,'#674f52');
      const open=pageMotion(page,5,age,.7,.33*i),wx=x+w*.47,wy=base-15;
      box(wx-5,wy-5,10,12,'#433942');box(wx-4,wy-4,8*open,10,'#f6d28e');
      line([wx-6,wy+7,wx+5,wy+7],1.4,'#bb9d87');
      if(open>.05){box(wx-6-3*open,wy-5,3*open,13,'#654f50');bloom(wx,wy+1,14,'#f1bd7b',open*.43);}
    }
    poly([-226,13,53,28,67,34,-226,21],'#997d72');
    line([-226,14,52,30,69,34],1.7,'#c9aa8e');
    for(let i=0;i<17;i++){const x=-217+i*16,y=15+i*.88;line([x,y,x-2,y+3],1,'#715c60');}
    const cx=-165+roll,cy=17+(cx+165)*.058;
    porridgeCart(cx,cy,.62,roll,1,!!run.found?.supperCart,true,1-pageMotion(page,5,age,.53));
    poly([49,17,82,15,83,40,49,37],'#655158','#4e404c',1.4);
    poly([43,18,60,3,81,5,89,16,84,19],'#51434c');
    box(56,24,9,12,'#51434b');box(70,20,7,8,'#f1ca88');
    const lanternY=23+Math.sin(t*2.1)*.5;
    line([47,18,44,lanternY],1.2,'#b89771');fl(44,lanternY+4,.23,['#a26d4f','#edbb70','#ffe4ab']);bloom(44,lanternY+1,13,'#ffce86',.38);
    ctx.restore();
  }
  function quayCrossing(t){
    const image=scenePainting('quay');
    if(image)paintBackdrop(image,0,H,.65-Math.min(t,8)*.003,1.13);
    const s=tall?Math.min(W/300,H/400):Math.min(W/680,H/390);
    ctx.translate(W*.5,H*(tall?.54:.59));ctx.scale(s,s);
    // This reverse angle is from the deck, above the far bank's waterline.
    if(!image){ctx.save();ctx.translate(0,-42);quayHills(t);ctx.restore();}
    ctx.save();ctx.translate(tall?42:120,-36);ctx.scale(.5,.5);
    // The far quay sits beneath the two buildings, tapering into the water.
    for(const x of [-248,-180,-113,-46,21,88,155,222]){
      poly([x,43,x+9,42,x+7,206,x+1,215],'#4f4a44');
      line([x+5,54,x+66,122],3,'#69604e');
    }
    poly([-365,39,-237,27,-151,26,-26,29,73,24,146,21,210,24,257,35,309,41,345,49,302,50,247,55,178,59,89,62,30,69,-38,73,-117,67,-182,65,-246,53,-294,51],'#626d6b');
    poly([-236,28,-82,31,28,33,146,23,196,25,176,49,-55,59,-199,49],'#7c7971');
    for(let i=0;i<8;i++){const xx=-180+i*44,yy=39-Math.max(0,i-4);line([xx,yy,xx+22,yy-1,xx+23,yy+3],1.3,'#666965');}
    lampWorks(t);quayBell(135,25,.98,t,true);
    quayBoat(99,70,.55,t);ctx.restore();
    const deck=39,drift=Math.min(t,5)*2;
    poly([-1200,deck+2,1200,deck+2,1200,400,-1200,400],lg(0,deck,0,220,'#a39485','#635f60','#383e47'));
    for(let i=-7;i<=7;i++){const x=i*76-drift;
      line([x,deck+3,x-55,190],1.25,'#827a73');
      poly([x-4,deck-27,x+2,deck-29,x+4,deck-3,x-4,deck-2],'#4c5557');
      shape(()=>{ctx.moveTo(x+3,deck-23);ctx.quadraticCurveTo(x+37,deck-15,x+72,deck-23);},null,'#60615c',1.6);
    }
    line([-900,deck,900,deck],2.5,'#cbbb9c');
    const pullAside=pageMotion(talk?.i??1,2,talk?.faceAge??t,1.8);
    porridgeCart((tall?110:173)+pullAside*18,deck-1,.78,pullAside*22,pullAside,false,true);
    const childX=-94+Math.min(1,t/4)*23,heroX=60;
    oval(heroX,50,28,3,'rgba(38,39,42,.35)');oval(childX,50,20,2.5,'rgba(38,39,42,.35)');
    storySpirit('hero',heroX,52,1.74,-1,t,heroPal(),true);
    storySpirit('child',childX,52,1.58,1,t+2.4,null,true,lanternSignal(t));
  }

  // The window light and the light in the palm share these two beats.
  function ashPulse(t,center,width){
    const x=clamp(1-Math.abs(t-center)/width,0,1);
    return x*x*(3-2*x);
  }
  function ashSignal(t){
    return .78*ashPulse(t,1.20,.31)+ashPulse(t,2.05,.36);
  }
