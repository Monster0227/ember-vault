  function drawAshAwakening(t,slide){
    const signal=ashSignal(t);
    const step=(a,b)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x);};
    const P=heroPal(),rise=step(2.85,4.68),gaze=step(4.05,5.27);
    const brace=step(2.56,3.18),wind=step(4.48,5.75),breath=Math.sin(t*2.08);
    const reach=step(.42,1.05),curl=ashPulse(t,.68,.24)+.6*ashPulse(t,1.78,.20);
    const hipX=-9-3*rise,hipY=-8+6*rise;
    const angle=1.39-1.43*rise-.055*brace+breath*(.009+.011*rise);
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const joint=(x,y)=>[hipX+x*cos-y*sin,hipY+x*sin+y*cos];
    const neck=joint(0,-24),head=joint(1,-32-breath*.4),far=joint(-8,-22),near=joint(8,-19);
    const tuck=slide?.tuck||0,trail=slide?.trail||0;
    const wrist=armPose(near[0],near[1],hipX+45+4*reach-21*rise-33*tuck,-3.4-1.7*reach-29*rise+breath*.48*rise-2*tuck,1,13,12.5);
    const palmX=wrist.hx+3,palmY=wrist.hy-1;
    const handTurn=-.10-.16*rise+.18*curl;
    const lightX=palmX+3.5,lightY=palmY-4;
    ctx.save();ctx.translate(-115,105);ctx.scale(2.55,2.55);
    if(!slide){
      oval(hipX+11,1,41-12*rise,3.1,'rgba(19,20,27,.40)');
      oval(hipX+11,0,27-9*rise,1.65,'rgba(17,21,25,.50)');
    }
    // Loose ash under the fingers carries their first movement across the ground.
    for(let i=0;!slide&&i<(lowFx?6:11);i++){
      const slide=step(.48+i*.028,.93+i*.043);
      const x=hipX+38+(i*7)%17+slide*(1.2+(i%3)*.8),y=.1+(i%3)*.48;
      oval(x,y,.6+(i%4)*.29,.34+(i%2)*.22,i%2?'#7c7771':'#565653');
    }
    // The back hand presses into the floor and takes the weight of the torso.
    const propX=hipX+10-25*rise-4*brace+10*tuck;
    const prop=armPose(far[0],far[1],propX,-1.7,-1,13,13);
    sleeve(far[0],far[1],propX,-1.7,-3,P,true,prop);
    oval(prop.hx-1.2,prop.hy+.9,4.1,1.2,P.shade);
    const flatX=hipX-28-20*wind,flatY=-1-rise*4-wind*(13+7*Math.sin(t*3.2-.85));
    const tailX=flatX+trail*(neck[0]+(slide?.tailX||0)-flatX),tailY=flatY+trail*(neck[1]+(slide?.tailY||0)-flatY);
    const foldY=tailY+wind*(11+5*Math.sin(t*3.2+.55));
    const scarfShape=()=>{
      ctx.moveTo(neck[0]-1,neck[1]);
      ctx.bezierCurveTo(neck[0]-14,neck[1]-3,tailX+21,foldY+4,tailX,tailY);
      ctx.quadraticCurveTo(tailX+3,tailY+3,tailX+5,tailY+4.2);
      ctx.bezierCurveTo(tailX+23,foldY+9,neck[0]-12,neck[1]+4,neck[0],neck[1]+4);
      ctx.closePath();
    };
    if(trail>.02){
      const dx=tailX-neck[0],dy=tailY-neck[1],d=Math.max(1,Math.hypot(dx,dy)),w=4.3*Math.sin(slide.phase-.9)*trail;
      const cx=neck[0]+dx*.57-dy/d*w,cy=neck[1]+dy*.57+dx/d*w;
      ribbon(neck[0],neck[1],cx,cy,tailX,tailY,5.5,1.4,P.scarf,'#354448',10);
      shape(()=>{ctx.moveTo(neck[0],neck[1]+.7);ctx.quadraticCurveTo(cx,cy+1.2,tailX,tailY);},null,P.scarfDark,.85);
    }else{
      shape(scarfShape,P.scarfDark,'#303b40',.9);
      shape(()=>{ctx.moveTo(neck[0]-3,neck[1]+1);ctx.bezierCurveTo(neck[0]-14,neck[1]-1,tailX+21,foldY+4,tailX+2,tailY+1);},null,P.scarf,1.35);
    }
    ctx.save();ctx.translate(hipX,hipY);ctx.rotate(angle);
    // The familiar three folds bunch at the grounded hip as the shoulders rise.
    shape(()=>{ctx.moveTo(-8,-29);ctx.bezierCurveTo(-15,-26,-14,-12,-15,-5);
      ctx.quadraticCurveTo(-16,1,-11,1);ctx.quadraticCurveTo(-7,4,-4,-2);
      ctx.quadraticCurveTo(0,7,5,0);ctx.quadraticCurveTo(9,4,13,0);
      ctx.quadraticCurveTo(17,-9,10,-25);ctx.quadraticCurveTo(6,-30,-8,-29);},
      lg(-16,-8,12,-18,'#768487',P.shade,P.body),'#303b40',1.4);
    shape(()=>{ctx.moveTo(-9,-19);ctx.quadraticCurveTo(-8,-7,-12,-3);ctx.quadraticCurveTo(-7,-4,-5,-13);},'#909da0');
    shape(()=>{ctx.moveTo(1,-15);ctx.quadraticCurveTo(3,-7,1,-1);},null,P.shade,1.15);
    ctx.restore();
    ctx.save();ctx.translate(head[0],head[1]-gaze*1.4);
    ctx.rotate(1.16*(1-rise)-.18*gaze+.035*breath);
    const mask=()=>{ctx.moveTo(-13,3.2);ctx.bezierCurveTo(-15,-5,-10,-15,0,-15.5);
      ctx.bezierCurveTo(10,-15.6,15,-8,14.3,.3);ctx.quadraticCurveTo(15,8.6,6,10);
      ctx.quadraticCurveTo(-7,12,-13,3.2);ctx.closePath();};
    shape(mask,lg(-12,7,9,-12,'#818e92',P.shade,P.body),'#303b40',1.45);
    shape(()=>{ctx.moveTo(-11,-6);ctx.quadraticCurveTo(-14,3,-7,7.5);ctx.quadraticCurveTo(-3,10,3,8);
      ctx.quadraticCurveTo(-7,8,-11,-6);},'#99a5a6');
    // One eyelid catches first; only after the second signal does the gaze turn to the window.
    const blink=t>6.6?1-.88*ashPulse(t,6.98+Math.floor((t-6.6)/4.7)*4.7,.13):1;
    const eye=(x,y,open,size)=>{
      const height=Math.max(open,slide?.eyes||0)*blink;
      if(height<.13){
        shape(()=>{ctx.moveTo(x-2,y-.35);ctx.quadraticCurveTo(x,y+1.2,x+2,y-.5);},null,'#485256',1.05);
      }else{
        oval(x+gaze*.8,y-gaze*.9,size*(.8+.2*height),2.95*height,P.eye);
        if(height>.55)circle(x+.4+gaze*.8,y-.8-gaze*.9,.58,'#e3f3ea');
      }
    };
    eye(2,-2,step(2.17,2.71),2.03);eye(9,-2.3,step(2.26,2.78),1.67);
    for(let i=0;i<4;i++)oval(-8+i*2.2,3+(i%2)*1.2,.56,.34,'#867f73');
    if(signal>.01){
      ctx.save();ctx.globalAlpha*=signal;
      shape(()=>{ctx.moveTo(7,8.6);ctx.quadraticCurveTo(12,7.6,13.5,3);},null,'#d9f4c6',1.3);ctx.restore();
    }
    ctx.restore();
    ctx.save();ctx.translate(neck[0],neck[1]);ctx.rotate(angle);
    ribbon(-9,-1,-2,3,10,-.4,4.9,3.8,P.scarf,'#3b4949',7);
    if(p.char==='bell'){circle(-6,2.7,2.1,'#d7a75f','#6f573e',.7);line([-8,3,-4,3],.6,'#77573a');}
    ctx.restore();
    sleeve(near[0],near[1],palmX-3,palmY+1,1,P,false,wrist);
    ctx.save();ctx.translate(palmX,palmY);ctx.rotate(handTurn);
    // The palm opens towards the viewer. Held low, its separated fingers read against the ash.
    shape(()=>{ctx.moveTo(-5,1);ctx.quadraticCurveTo(-4,-1.8,-2,-2.7);
      ctx.quadraticCurveTo(-.7,-3.4,-.7,-1.3);ctx.lineTo(1,-.6);
      ctx.quadraticCurveTo(5,-.8,7,-2.9-curl);ctx.quadraticCurveTo(8,-3.3-curl,8,-1.7-curl);
      ctx.quadraticCurveTo(6,2.5,1.5,3.2);ctx.quadraticCurveTo(-3,3.9,-5,1);ctx.closePath();},P.body,'#4a5657',.9);
    shape(()=>{ctx.moveTo(1.9,.7);ctx.quadraticCurveTo(5,1,6.8,-1.4-curl*.7);},null,'#94a2a0',.62);
    ctx.restore();
    const glint=slide?.glint||0,coal=.09+.21*step(2.38,3.45)+.51*tuck,flame=coal+signal*.85+.47*glint;
    bloom(lightX,lightY,6+signal*15+glint*7,'#b1e598',.12+.44*signal+.30*glint);
    ctx.save();ctx.translate(lightX+signal*1.4,lightY);ctx.rotate(.18*Math.sin(t*5)-.20*signal);
    fl(0,1,.09+flame*.44,['#538e67','#a9df93','#ffefd0']);ctx.restore();
    if(signal>.01){
      ctx.save();ctx.globalAlpha*=signal*.63;
      shape(()=>{ctx.moveTo(palmX-.8,palmY-.45);ctx.quadraticCurveTo(palmX+3,palmY+.3,palmX+6,palmY-2.25);},null,'#d8f4bb',1.05);
      ctx.restore();
    }
    // Ash slips off the lifted shoulder once, then settles into the mound.
    if(slide&&trail>.02){
      for(let i=0;i<5;i++){
        const u=(slide.phase*.12+i*.219)%1,k=(i+1)/7;
        const x=hipX+(neck[0]-hipX)*k+slide.tailX*u*u*.37;
        const y=hipY+(neck[1]-hipY)*k-2+slide.tailY*u*u*.37;
        ctx.save();ctx.globalAlpha*=Math.sin(Math.PI*u)*trail;
        oval(x,y,.7+(i%3)*.22,.42,i%2?'#aa9277':'#756c6b');ctx.restore();
      }
    }
    for(let i=0;!slide&&i<(lowFx?5:10);i++){
      const fall=step(3.03+i*.075,3.57+i*.085),u=(i*7)%9;
      const x=hipX+12-i*1.1-fall*(6+u),y=(-9-i*.9)*(1-fall*fall)-2.5+fall*4;
      oval(x,y,.52+(i%3)*.31,.35+(i%2)*.13,i%2?'#a69c89':'#7b7770');
    }
    ctx.restore();
    return signal;
  }
  function furnaceJailer(x,t,reach,push,stride,weight){
    const P=STORY_SPIRITS.warden,swing=Math.sin(t*2.8)*.075-.10*push;
    ctx.save();ctx.translate(x,88);
    oval(-3,0,44,4,'rgba(31,27,33,.36)');
    for(const side of [-1,1]){
      const phase=(stride+(side<0?.5:0)+8)%1;
      const bootX=side*15+(phase<.5?11-44*phase:-11*Math.cos((phase-.5)*TAU))*weight;
      const bootY=phase<.5?0:-6*Math.sin((phase-.5)*TAU)*weight;
      line([side*13,-22,bootX-3,-11,bootX,bootY-3],7.2,side<0?'#47444c':'#5e5658','#37343b');
      poly([bootX-5,bootY-6,bootX+2,bootY-7,bootX+10,bootY-3,bootX+12,bootY,bootX-6,bootY],'#595256','#39353d',1.5);
    }
    const lean=.055*reach+.10*push,bob=2.1*Math.abs(Math.sin(stride*TAU))*weight;
    ctx.translate(0,-bob);ctx.rotate(lean);
    shape(()=>{ctx.moveTo(-22,-98);ctx.bezierCurveTo(-38,-89,-36,-35,-49,-5);
      ctx.lineTo(-28,-12);ctx.lineTo(-18,-2);ctx.lineTo(0,-10);ctx.lineTo(14,-4);
      ctx.lineTo(25,-15);ctx.lineTo(39,-11);ctx.quadraticCurveTo(34,-57,24,-94);ctx.closePath();},
      lg(-45,-26,25,-65,'#363741',P.shade,'#535360'),'#33303a',2.3);
    shape(()=>{ctx.moveTo(-23,-91);ctx.quadraticCurveTo(-23,-52,-41,-10);
      ctx.lineTo(-29,-16);ctx.quadraticCurveTo(-13,-52,-15,-85);ctx.closePath();},'#53515b');
    shape(()=>{ctx.moveTo(3,-77);ctx.quadraticCurveTo(18,-44,20,-12);
      ctx.lineTo(27,-20);ctx.quadraticCurveTo(24,-56,14,-82);ctx.closePath();},'#41434e');
    line([-16,-79,-24,-47,-31,-18],1.5,'#787078');line([-2,-73,2,-51,9,-20],1.5,'#62606a');
    ctx.save();ctx.translate(2+4*reach,-108+2*Math.sin(t*1.6));ctx.rotate(.12*reach);
    shape(()=>{ctx.moveTo(-29,2);ctx.bezierCurveTo(-33,-19,-19,-33,-2,-33);
      ctx.bezierCurveTo(18,-36,28,-22,28,-2);ctx.quadraticCurveTo(29,19,9,22);ctx.quadraticCurveTo(-18,25,-29,2);ctx.closePath();},
      lg(-25,-15,24,7,'#3c414e',P.body,'#575864'),'#32313a',2);
    shape(()=>{ctx.moveTo(-28,-16);ctx.quadraticCurveTo(-27,9,-13,15);
      ctx.quadraticCurveTo(-6,19,5,19);ctx.quadraticCurveTo(-19,30,-28,10);ctx.closePath();},'#484653');
    poly([-26,-16,-34,-40,-16,-28,-5,-48,7,-29,23,-40,24,-17,13,-22,-1,-17,-11,-22],
      lg(-28,-39,19,-15,'#a6947c','#706860','#514e59'),'#49444b',1.55);
    line([-30,-36,-18,-24,-11,-27],1.6,'#bca584');line([-6,-42,-3,-30],1.1,'#d1bb93');
    line([-18,-17,-4,-12,15,-16,24,-17],2.4,'#49444c');
    line([8,-4,14,-2],3.5,'#e9bd7b');line([20,-4,24,-4],2.6,'#e9bd7b');ctx.restore();
    ribbon(-27,-83,-13,-69,23,-77,11,8,P.scarf,P.scarfDark,9);
    for(let i=0;i<6;i++)link(-19+i*7,-80+4*Math.sin(i*.61),i%2?.25:1.65,'#9e8f80',2.7);
    ribbon(-14,-79,-10,-56,31,-70,16,9,'#4b4b54','#34313b',9);
    poly([24,-75,33,-77,39,-73,36,-66,28,-66],'#7c736d','#3b3438',1.8);
    ctx.translate(34,-69);ctx.rotate(swing);
    shape(()=>{ctx.moveTo(-12,10);ctx.quadraticCurveTo(-5,-13,1,-7);ctx.quadraticCurveTo(6,-10,12,10);},null,'#ac9372',2.6);
    poly([-16,10,-11,5,12,5,17,10,12,38,1,45,-13,38],'#424c4d','#423c3c',2);
    poly([-11,13,-1,12,-1,37,-8,34],lg(-10,10,1,36,'#80a694','#46665e'));
    poly([2,12,12,13,9,34,2,38],'#5c8373');
    fl(0,32,.52,['#66956d','#a5d9a3','#dfefbd']);
    line([13,18,7,24,11,27,6,31],1.5,'#d2d8ad');line([-15,11,15,11],2.7,'#b29678');
    ctx.restore();
    const world=(lx,ly)=>[x+lx*Math.cos(lean)-ly*Math.sin(lean),88-bob+lx*Math.sin(lean)+ly*Math.cos(lean)];
    return {shoulder:world(25,-89),flame:world(34+11*Math.cos(swing)-24*Math.sin(swing),-69+11*Math.sin(swing)+24*Math.cos(swing))};
  }
  function furnaceGauntlet(shoulder,tx,ty,pry,brace,t){
    const [sx,sy]=shoulder,tilt=-.24+.36*pry-.90*brace,glove=.74;
    const wristOffset=17*glove,dx=Math.cos(tilt),dy=Math.sin(tilt);
    const {ex,ey,hx,hy}=armPose(sx,sy,tx-wristOffset*dx,ty-wristOffset*dy,1,36,32);
    const segment=(x0,y0,x1,y1,base,tip,color)=>{
      ribbon(x0,y0,(x0+x1)*.5,(y0+y1)*.5,x1,y1,base,tip,color,'#39363e',4);
    };
    segment(sx,sy,ex,ey,22,16,lg(sx,sy,ex,ey,'#69636a','#4c4851'));
    segment(ex,ey,hx,hy,18,12,lg(ex,ey,hx,hy,'#80756b','#53515a'));
    ctx.save();ctx.translate(sx,sy);ctx.rotate(.14);
    shape(()=>{ctx.moveTo(-16,-3);ctx.quadraticCurveTo(-10,-18,4,-17);
      ctx.quadraticCurveTo(19,-14,23,-3);ctx.lineTo(10,4);ctx.quadraticCurveTo(-5,5,-16,-3);ctx.closePath();},
      lg(-7,-18,8,5,'#a2937e','#706c6a','#504d55'),'#49424a',1.7);
    line([-10,-5,3,-3,17,-5],1.3,'#c2af90');circle(1,-10,1.9,'#d2b997');ctx.restore();
    circle(ex,ey,7.1,'#706a69','#403b45',1.5);circle(ex,ey,2.4,'#ad9980');
    line([ex+(hx-ex)*.22,ey+(hy-ey)*.22-2,ex+(hx-ex)*.85,ey+(hy-ey)*.85-2],1.3,'#c3af94');
    ctx.save();ctx.translate(hx,hy);ctx.rotate(tilt);ctx.scale(glove,glove);ctx.translate(17,0);
    poly([-31,-10,-17,-14,-9,-10,-12,8,-28,11],lg(-28,-11,-14,11,'#4d5057','#827366','#48474c'),'#302b30',2);
    line([-27,-9,-29,7],3,'#af9275');circle(-17,-3,2.2,'#c4a077');
    shape(()=>{ctx.moveTo(-16,-9);ctx.quadraticCurveTo(-7,-15,3,-11);ctx.lineTo(10,-4);
      ctx.lineTo(7,5);ctx.quadraticCurveTo(-5,11,-16,5);ctx.closePath();},'#5f5c60','#302c31',1.8);
    const grip=pry*(.66+.34*Math.sin(t*17));
    for(let i=2;i>=0;i--){
      const knuckle=5+i*1.3,top=-8+i*4.4,tip=17+5*(1-grip)-i*2;
      line([knuckle,top,16-i,top-1,tip,top+2+6*grip],3.7,'#938578','#343038');
      circle(16-i,top-1,1.15,'#c7ae8c');
    }
    line([-1,5,8,11,16-grip*3,8-grip*2],4,'#a39082','#302b30');
    ctx.restore();
  }
  function furnaceBearer(x,y,tilt,t,cup,fall){
    const P=heroPal(),hx=21-11*cup,hy=-15-6*cup,breath=Math.sin(t*3.1);
    ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(-2.48,2.48);
    const tail=-29+18*fall,tailY=-15-36*fall+2.2*Math.sin(t*4);
    ribbon(-5,-24,-22,-27-10*fall,tail,tailY,6.9,1.3,P.scarf,OL,10);
    // Fingers remain on opposite sides of the wick, including during the fall.
    sleeve(3,-22,hx+3-2.2*cup,hy-2,1,P,true);
    shape(()=>{ctx.moveTo(-9,-29);ctx.quadraticCurveTo(-15,-24,-16,-5);
      ctx.quadraticCurveTo(-12,-9,-9,-3);ctx.quadraticCurveTo(-5,0,-2,-6);
      ctx.quadraticCurveTo(3,2,7,-4);ctx.quadraticCurveTo(12,0,14,-6);
      ctx.quadraticCurveTo(14,-22,7,-29);ctx.closePath();},lg(-14,-6,13,-21,'#8b9698',P.shade,'#ebe1ca'),'#43454a',1.08);
    shape(()=>{ctx.moveTo(-10,-20);ctx.quadraticCurveTo(-8,-10,-12,-6);
      ctx.quadraticCurveTo(-7,-6,-5,-16);ctx.closePath();},'#8c9a9e');
    shape(()=>{ctx.moveTo(1,-16);ctx.quadraticCurveTo(4,-9,0,-6);
      ctx.quadraticCurveTo(6,-6,7,-12);ctx.closePath();},'#adbbbc');
    line([-9,-21,-11,-14,-11,-9],.75,'#d2c5b5');line([9,-12,10,-7],.75,'#e7d5bf');
    ctx.save();ctx.translate(1+3*cup,-33+4*cup+breath*.4);ctx.rotate(.13+.32*cup-.18*fall);
    shape(()=>{ctx.moveTo(-13,2);ctx.bezierCurveTo(-16,-6,-10,-16,0,-16);
      ctx.bezierCurveTo(12,-16,16,-6,14,2);ctx.quadraticCurveTo(14,11,3,11);
      ctx.quadraticCurveTo(-8,12,-13,2);ctx.closePath();},lg(-12,8,10,-10,'#88949c',P.shade,P.body),'#41434a',1.17);
    shape(()=>{ctx.moveTo(-12,-4);ctx.quadraticCurveTo(-14,5,-7,8);
      ctx.quadraticCurveTo(-3,10,2,9);ctx.quadraticCurveTo(-8,8,-12,-4);ctx.closePath();},'#adb9b6');
    shape(()=>{ctx.moveTo(7,-13);ctx.quadraticCurveTo(13,-10,13,-5);},null,'#f5e3c6',.8);
    const blink=1-.75*Math.pow(Math.max(0,Math.sin(t*3.1-1.5)),12);
    oval(3,1,2.2,3.1*blink,P.eye);oval(9.3,.8,1.9,2.9*blink,P.eye);
    circle(3.6,1.4,.68,'#e6f7e4');circle(9.8,1,.53,'#e6f7e4');
    line([6,7,9,6.5,11,4.8],1,'#bcddbf');ctx.restore();
    ribbon(-11,-25,0,-20,10,-23,4.4,3,P.scarf,OL,8);
    sleeve(4,-22,hx-3.4,hy+2.4,2.5+6*cup,P,false);
    line([hx-3.5,hy+2.2,hx-1.8,hy+3.2,hx+.8,hy+1.9],1.9,P.body);
    if(t>=1.08){
      bloom(hx,hy-1,16,'#a3e5a0',.22+.10*cup);
      fl(hx,hy+1,.45-.27*cup,['#54a970','#b8edac','#fff9cf']);
    }
    ctx.restore();
  }
  function furnaceFall(t){
    ashRoomPlate('furnace',t);
    const rise=(a,b)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);};
    const catchFire=rise(.18,1.08),cup=rise(1.01,1.60),pry=rise(1.44,1.97)*(1-rise(2.55,2.84));
    const reach=rise(1.44,1.97),shoulder=rise(2.54,2.82),shove=rise(2.82,3.13),withdraw=rise(3.28,4.35);
    const air=Math.max(0,t-3.13),fall=clamp(air*1.8,0,1);
    const x=95+6*pry+75*shove+Math.min(air,1.6)*132,y=78+4*pry-4*shove+16*air+208*air*air;
    const tilt=-.11*catchFire+.13*pry+.37*shove+.66*fall;
    // Loose ash catches on the upper edge of the painted chute and thins where the bearer steps off.
    const jailerX=-113+85*reach+20*shoulder+67*shove-83*withdraw;
    const stepWeight=Math.max(Math.sin(reach*Math.PI),Math.sin(shoulder*Math.PI),Math.sin(shove*Math.PI),Math.sin(withdraw*Math.PI));
    const jailer=furnaceJailer(jailerX,t,reach,shove-withdraw,(jailerX+113)/44,stepWeight);
    ctx.save();ctx.globalAlpha=.8-.27*shove;
    shape(()=>{ctx.moveTo(28,79);ctx.quadraticCurveTo(61,78,86,73);
      ctx.quadraticCurveTo(102,68,117,74);ctx.quadraticCurveTo(144,77,165,72);
      ctx.lineTo(168,76);ctx.quadraticCurveTo(91,81,28,79);ctx.closePath();},lg(0,69,0,81,'#b9aba0','#706962'));
    for(let i=0;i<16;i++){const xx=38+i*8.2,yy=77-3*Math.sin(i*.25);line([xx,yy,xx+3+(i%3),yy-1],1.3,i%3?'#a19486':'#5e5857');}
    ctx.restore();
    if(air<.47){ctx.save();ctx.globalAlpha=.35*(1-fall);oval(x+3,78,22,2.8,'#474043');ctx.restore();}
    if(air<1.45)furnaceBearer(x,y,tilt,t,cup,fall);
    if(catchFire<1){
      const [sx,sy]=jailer.flame,ex=95-21*2.48,ey=78-15*2.48;
      const fx=sx+(ex-sx)*catchFire,fy=sy+(ey-sy)*catchFire-38*Math.sin(Math.PI*catchFire);
      bloom(fx,fy,29,'#9ce995',.55);fl(fx,fy+4,.52,['#4aa465','#b8e9a2','#fffacc']);
    }
    const handX=jailerX+45+37*reach+shoulder+17*shove-45*withdraw;
    const handY=16+15*reach+9*shoulder-4*shove-9*withdraw;
    furnaceGauntlet(jailer.shoulder,handX,handY,pry,shoulder-withdraw,t);
    // At the shove, the coarser pieces tumble off first. Light flakes lag and settle in the chute.
    for(let i=0;i<(lowFx?13:27);i++){
      const age=t-2.97-(i%7)*.055;if(age<0||age>1.65)continue;
      const px=156+(i%5)*4+(45+(i*37)%109)*age;
      const py=75-(15+(i*13)%53)*age+(95+(i*29)%120)*age*age;
      ctx.save();ctx.translate(px,py);ctx.rotate(i+age*(i%2?4:-3));
      const size=1.4+(i%5)*.65;poly([-size,-1,0,-size*.6,size,0,size*.45,size*.6],i%9===0?'#bb8c63':i%3?'#97918a':'#544f4e');
      ctx.restore();
    }
    if(air>.62){
      const reflection=rise(3.71,4.18)*(.48+.26*Math.sin(t*2.7));
      bloom(231,148,43,'#9bd09a',reflection*.55);
      for(let i=0;i<6;i++){const u=(t*.32+i*.17)%1;circle(169+u*53+i*3,77+u*u*65,1+i%2,'rgba(174,167,145,'+(.35*(1-u))+')');}
    }
  }
  const chutePorts=[214,524,875];
  function chuteBed(x){return .61*x+39*Math.sin(x/132)-13*Math.sin(x/71);}
  function chuteInspection(x,number,portrait){
    const y=chuteBed(x)-(portrait?145:135),cool=number===2;
    const image=scenePainting(cool?'ash-vault':'ash-gallery');
    ctx.save();ctx.translate(x,y);ctx.rotate(-.06+number*.026);
    ctx.scale(number===1?1.32:number===2?.82:1,number===1?.86:1);
    const opening=()=>{ctx.moveTo(-24,10);ctx.lineTo(-24,-9);ctx.quadraticCurveTo(-21,-28,0,-28);
      ctx.quadraticCurveTo(22,-29,25,-10);ctx.lineTo(25,10);ctx.closePath();};
    shape(opening,cool?'#95b7c9':'#b67549','#271f27',12);
    ctx.save();ctx.clip();
    if(image){
      const sx=cool?.65:.115,sy=cool?.17:.33;
      ctx.drawImage(image,image.width*sx,image.height*sy,image.width*.18,image.height*.26,-25,-28,51,40);
    }
    for(const dx of [-12,6,20]){line([dx,-30,dx-2,11],3.2,'#413b40');line([dx+1,-24,dx,8],.8,'#c4ae86');}
    ctx.restore();
    shape(opening,null,cool?'#81818a':'#8a7364',3);
    line([-29,13,-8,15,30,11],4,'#453f43');circle(-27,-2,2,'#b19070');circle(28,-3,2,'#b19070');
    if(number===1){
      poly([-22,-12,-49,-15,-49,6,-23,9],'#5c5557','#362e31',2);
      line([-44,-9,-29,-7],2,'#8b7867');circle(-46,1,1.7,'#c2a78c');
    }
    ctx.restore();
    // Each aperture illuminates a different patch of the bed. The hero catches the same light as the ash.
    const grad=ctx.createLinearGradient(x,y,x+35,y+158);
    grad.addColorStop(0,cool?'rgba(164,197,218,.34)':'rgba(242,174,98,.30)');
    grad.addColorStop(1,cool?'rgba(141,178,207,.015)':'rgba(226,152,83,.015)');
    poly([x-19,y+9,x+21,y+8,x+110,chuteBed(x+110),x-5,chuteBed(x-5)],grad);
  }
  function drawChuteLining(s,t,portrait,left,right){
    const hot=scenePainting('ash-gallery'),cold=scenePainting('ash-vault'),span=138;
    const start=Math.floor(left/span)-1,end=Math.ceil(right/span)+1;
    for(let k=start;k<end;k++){
      const x=k*span,bed=chuteBed(x),slope=(chuteBed(x+span)-bed)/span,grain=(k%5+5)%5;
      ctx.save();ctx.transform(1,slope,0,1,x,bed);
      box(0,-1260,span+1,2370,'#3d3639');
      if(hot){
        // Actual fired brick from the gallery lines the upper wall of the shaft.
        for(let row=0;row<5;row++){
          const sx=.426+.035*((grain+row*2)%3),sy=.321+.045*((grain*3+row)%4);
          ctx.save();ctx.globalAlpha=.47;
          ctx.drawImage(hot,hot.width*sx,hot.height*sy,hot.width*.045,hot.height*.097,0,-540+row*108,span+1,109);ctx.restore();
        }
      }
      box(0,-540,span+1,544,lg(0,-440,0,0,'rgba(39,33,37,.37)','rgba(40,40,49,.51)','rgba(37,33,39,.69)'));
      for(const yy of [-322,-216,-108]){
        line([0,yy+3,span,yy+1],1.5,'rgba(34,28,29,.66)');
        line([23+grain*14,yy+2,21+grain*14,yy+62],1.1,'rgba(212,167,132,.20)');
      }
      // Raised cast-iron sides, a polished sliding surface and flanged joints have separate depths.
      box(0,-38,span+1,49,lg(0,-39,0,11,'#4b4243','#6c5e59','#403c41'));
      if(cold){
        ctx.save();ctx.globalAlpha=.44;
        ctx.drawImage(cold,cold.width*(.131+grain*.009),cold.height*.057,cold.width*.071,cold.height*.16,0,-36,span+1,47);
        ctx.restore();
      }
      line([0,-35,span,-35],2,'#9e8773');line([0,-32,span,-32],1.5,'#443b3a');
      box(0,7,span+1,155,lg(0,8,0,160,'#987e68','#53464b','#3a3942'));
      if(hot){
        ctx.save();ctx.globalAlpha=.35;
        ctx.drawImage(hot,hot.width*(.714+grain*.008),hot.height*.688,hot.width*.05,hot.height*.1,0,9,span+1,149);
        ctx.restore();
      }
      box(0,162,span+1,980,lg(0,161,0,420,'#48424a','#262733'));
      if(cold){
        ctx.save();ctx.globalAlpha=.22;
        ctx.drawImage(cold,cold.width*(.41+grain*.021),cold.height*.76,cold.width*.09,cold.height*.11,0,165,span+1,263);
        ctx.restore();
      }
      line([0,302,span+1,302],10,'#37343c');line([0,298,span+1,298],2,'#77685f');
      if(k%2===0){
        poly([0,142,8,144,113,303,101,301],'#51494b','#37323b',1);
        line([8,151,104,294],1.2,'#70625c');circle(6,150,2.4,'#867566');
      }
      line([0,7,span,7],3,'#ac927c');line([0,14,span,14],2,'#584b49');
      line([0,32,span,32],1,'rgba(202,163,130,.6)');
      for(let i=0;i<5;i++){
        const xx=9+((grain*23+i*31)%115),yy=10+((grain*7+i*13)%15);
        line([xx,yy,xx+7+i*2,yy-.2],.7,i%2?'#b19c86':'#514947');
      }
      if(k%2===0){
        poly([-4,-47,5,-48,7,74,-3,77],'#514b4c','#3c363a',1);
        for(const yy of [-37,-10,40,62]){circle(1,yy,2.9,'#a28e78','#453d3b',1);circle(.5,yy-.6,.8,'#d3b895');}
      }
      ctx.restore();
    }
    chutePorts.forEach((x,i)=>{if(x>left-115&&x<right+52)chuteInspection(x,i,portrait);});
    for(let i=0;i<(lowFx?13:31);i++){
      const pos=s-250+(i*67)%640,drift=(t*.7+i*.237)%1;
      const py=chuteBed(pos)-18-((i*31)%133)+drift*28;
      circle(pos-drift*11,py,.7+i%3*.39,i%4?'rgba(189,170,148,.35)':'rgba(230,195,139,.5)');
    }
  }
  function drawAshSlide(t){
    const ease=(a,b)=>{const v=clamp((t-a)/(b-a),0,1);return v*v*(3-2*v);};
    const portrait=H>W,width=portrait?700:1100,height=width*(portrait?16/9:9/16);
    const z=Math.max(W/width,H/height)*1.045,offset=portrait?73:36;
    const outX=portrait?-164:-272,outY=portrait?-119:-108;
    const travel=Math.min(t,3.83),s=30+113*travel+38*travel*travel;
    const pitch=Math.atan((chuteBed(s+4)-chuteBed(s-4))/8),leaving=ease(3.30,3.83);
    const back=.5+.5*Math.sin(t*3.2),hit=ease(.08,.77),curl=1-ease(4.82,5.77);
    const trackX=(portrait?-67:-120)+ease(0,2.8)*(portrait?53:115);
    const trackY=(portrait?-35:-8)+8*Math.sin(t*.85);
    const focusX=trackX+(outX-trackX)*leaving,focusY=trackY+(outY+offset-trackY)*leaving;
    const light=t<3.83?chutePorts.reduce((v,port)=>Math.max(v,clamp(1-Math.abs(s-port-39)/71,0,1)),0):0;
    // Match the chamber's lens exactly at the pipe mouth and keep the moving character in a single layer.
    if(leaving<1){
      ctx.save();ctx.translate(W/2,H/2);ctx.scale(z,z);
      stageFill([[0,'#34313b'],[.62,'#584b48'],[1,'#353743']]);
      ctx.translate(focusX-s,focusY-chuteBed(s)+11);
      drawChuteLining(s,t,portrait,s-focusX-W/(2*z),s-focusX+W/(2*z));
      ctx.save();ctx.translate(s,chuteBed(s)-2);ctx.rotate(pitch);
      oval(15,0,43,3.8,'rgba(36,30,32,.46)');ctx.restore();ctx.restore();
    }
    if(leaving>0){
      ctx.save();ctx.globalAlpha*=leaving;ashRoomPlate('awaken',0);ashVaultAir(t);ctx.restore();
    }
    const release=clamp((t-3.83)/.99,0,1),settle=ease(4.82,5.84),restX=-115-9*2.55,restY=105-8*2.55+offset;
    const landX=restX-(portrait?23:53),landY=restY+1.5;
    const bankAngle=pitch-Math.PI/2+.055*Math.sin(s/68),elbow=ease(2.98,3.83);
    let x=focusX,y=focusY-38*(1-hit),angle=(1.05+(bankAngle-1.05)*hit)*(1-elbow)+1.48*elbow;
    if(t>=3.83){
      x=outX+(landX-outX)*release+(restX-landX)*settle;
      y=outY+offset+(landY-outY-offset)*(.34*release+.66*release*release)+(restY-landY)*settle;
      angle=1.48*(1-release)+1.91*release-.52*settle;
      y-=7*Math.sin(Math.PI*settle)*(1-settle);
    }
    ctx.save();ctx.translate(W/2,H/2);ctx.scale(z,z);
    if(t>=4.40&&t<5.84){
      const ground=ease(4.40,4.91),groundX=x+27;
      ctx.save();ctx.globalAlpha*=ground;oval(groundX,restY+22,63+ground*18,4.8,'rgba(29,26,32,.45)');ctx.restore();
    }
    if(t<5.84){
      const phase=t*7.3-.6*Math.sin(t*2.7),rotation=angle-1.39;
      ctx.save();ctx.translate(x,y);ctx.rotate(rotation);
      const size=.81+.19*ease(3.5,5.42);ctx.scale(size,size);
      ctx.translate(115+9*2.55,-105+8*2.55);
      const lagX=-72-7*Math.sin(phase-.55),lagY=-34+12*Math.sin(phase-.95)-21*release;
      const tailX=(lagX*Math.cos(rotation)+lagY*Math.sin(rotation))/(size*2.55);
      const tailY=(-lagX*Math.sin(rotation)+lagY*Math.cos(rotation))/(size*2.55);
      drawAshAwakening(0,{tuck:curl,trail:curl,phase,tailX,tailY,glint:light*light,eyes:.77*(1-ease(4.40,4.83))});
      ctx.restore();
    }else{
      ctx.save();ctx.translate(0,offset);drawAshAwakening(0);ctx.restore();
    }
    // Heavier clinker bounces once on the ceramic; powder continues past the scarf and settles after the body.
    if(t<3.84){
      for(let i=0;i<(lowFx?11:22);i++){
        const u=(t*(.87+i%3*.10)+i*.271)%1,lag=u*(96+i%4*14);
        const gy=chuteBed(s-lag)-chuteBed(s);
        const xx=focusX-lag-3+Math.sin(i*2.7)*4;
        const yy=focusY+gy+6-4*Math.sin(i*1.7)-Math.sin(Math.PI*u)*(13+i%6*4);
        ctx.save();ctx.translate(xx,yy);ctx.rotate(i+t*(i%2?2:-3));
        const a=1.2+i%3*.8;poly([-a,-1,0,-a*.65,a,.2,a*.4,a*.55],i%5?'#ad9d89':'#d7b58a');ctx.restore();
      }
    }else{
      for(let i=0;i<(lowFx?15:31);i++){
        const a=t-4.70-(i%8)*.041;if(a<0||a>1.62)continue;
        const dx=16+(i*37)%108,dy=10+(i*19)%47;
        const px=landX+(i%2?1:-1)*dx*(1-Math.exp(-2.8*a));
        const py=landY+17-Math.max(0,dy*a*3.8-88*a*a);
        ctx.save();ctx.globalAlpha*=Math.min(1,(1.62-a)*1.65);
        oval(px,py,1.4+i%4*.57,.9+i%3*.44,i%2?'#a8998c':'#727179');ctx.restore();
      }
    }
    if(light>.02)bloom(x+20,y-7,59,s>730?'#c7dcea':'#f6c28d',light*(.13+.04*back)*(1-leaving));
    ctx.restore();
  }
