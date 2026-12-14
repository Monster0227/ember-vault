  function drawDoorPassage(r,h,glow,open){
    box(-r,-170,r*2,174,lg(-r,0,r,0,'#181e22','#0e151d','#354048'));
    const vanX=10,vanY=-47;
    poly([-r,doorSpring,-r,0,vanX-7,vanY+1,vanX-7,vanY-18],lg(-r,0,vanX-7,0,'#313a3f','#151f26'));
    poly([r,doorSpring,r,0,vanX+8,vanY+1,vanX+8,vanY-22],lg(vanX+8,0,r,0,'#1e2a2f','#494b44'));
    poly([-r,0,vanX-9,vanY,r*.56,vanY,r,0],lg(0,vanY,0,1,'#3a4145','#61615c'));
    for(const inset of [.32,.58,.83]){
      const dx=vanX*(1-inset),s=vanY+(doorSpring-vanY)*inset;
      const rib=()=>{ctx.moveTo(dx-r*inset,vanY*(1-inset));ctx.lineTo(dx-r*inset,s);ctx.ellipse(dx,s,r*inset,h*inset,0,Math.PI,TAU);ctx.lineTo(dx+r*inset,vanY*(1-inset));};
      shape(rib,null,'#1e272b',inset*7);shape(rib,null,lg(dx-r*inset,0,dx+r*inset,0,'#596061','#394044','#737166'),inset*2.4);
      for(const y of [-61,-47])line([dx+r*inset-2,y,dx+r*inset+2.5,y-1],1,'#858074');
    }
    for(const dist of [.16,.36,.63,.93]){
      const yy=vanY*(1-dist);
      line([vanX-r*dist,yy,r*dist+vanX*(1-dist),yy],1.3,'#252d32');
    }
    line([vanX,vanY,-17,0],1,'#323b40');line([vanX+3,vanY,32,0],1,'#333e41');
    line([26,-65,25,-61,20,-62,20,-67],1.5,'#a18c6e');
    poly([18,-72,22,-72,22,-67,20,-65,18,-67],'#e4bc83','#665a48',.8);
    circle(20,-70,1.5,'#fff3c7');bloom(20,-70,16+open*8,glow,.24+open*.32);
  }
  function drawDoorLeaves(theme,r,h,open,D){
    if(open>=1)return;
    ctx.save();
    if(theme==='ramparts'||theme==='ossuary'){
      for(const side of [-1,1]){
        ctx.save();ctx.translate(side*r,0);ctx.scale(-side*(theme==='ramparts'?1-open:1),1);
        if(theme==='ossuary')ctx.translate(-r*open,0);
        box(-1,-166,r+1,168,theme==='ramparts'?lg(0,0,r,0,'#47372f','#705443','#4c3b33'):lg(0,0,r,0,D.shade,D.face,'#43404f'));
        if(theme==='ramparts'){
          for(let b=4;b<r;b+=8){line([b,-160,b,0],1.4,'#382d28');line([b+2,-130,b+2,-7],.8,'#98765a');}
          line([3,-12,r-4,-75],5,'#86705a','#3b3532');
          for(const y of [-95,-51,-15]){
            poly([0,y-3,r-8,y-3,r-3,y,r-8,y+3,0,y+3],'#3d4242','#232427',1);
            for(const x of [6,r-12])circle(x,y,1.5,'#b7a183');
          }
        }else{
          const mid=r*.5;
          line([5,-119,5,-14,r-5,-14,r-5,-124],1.7,D.edge);
          shape(()=>{ctx.moveTo(mid,-111);ctx.quadraticCurveTo(mid-22,-77,mid,-56);ctx.quadraticCurveTo(mid+22,-79,mid,-111);},'#393b4b',D.edge,1);
          line([mid,-101,mid,-43,mid-6,-35,mid,-40,mid+6,-35],1.4,D.metal);
          poly([mid,-35,mid+4,-30,mid,-25,mid-4,-30],D.metal);
        }
        box(r-2,-154,2,154,'#20252a');ctx.restore();
      }
    }else{
      ctx.translate(0,-(h-doorSpring+9)*open);
      if(theme==='prison'){
        box(-r,-155,r*2,153,'rgba(16,22,26,.34)');
        for(let b=-r+6;b<r;b+=12){
          box(b-2.7,-159,5.4,152,'#434c50');box(b-2,-155,1.3,146,'#a1aaa2');
          poly([b-4,-11,b+4,-11,b+2,-5,b,0,b-2,-5],'#777e79','#32373a',.8);
        }
        for(const y of [-86,-40]){box(-r,y,r*2,6,'#434b4d');box(-r,y,r*2,1,D.edge);
          for(let b=-r+6;b<r;b+=24)circle(b,y+3,1.2,'#b0a68d');}
      }else{
        box(-r,-165,r*2,164,theme==='sewers'?'#3b5554':'#45515c');
        for(let y=-146;y<0;y+=23){
          box(-r,y,r*2,20,lg(0,y,0,y+20,theme==='sewers'?'#71877a':'#7b8785',D.shade));
          line([-r,y,r,y],1,D.edge);
          for(const x of [-r+5,0,r-5])circle(x,y+4,1.5,D.metal);
        }
        if(theme==='tower'){
          for(const side of [-1,1])line([side*(r-4),-119,side*8,-64,side*(r-4),-10],3,D.metal,'#394247');
          gear(0,-65,11,10,0,D.metal);circle(0,-65,3,'#39464c');
        }else{
          for(const side of [-1,1]){box(side*r*.57-2.5,-130,5,125,'#385354');box(side*r*.57-2,-127,1,120,D.edge);}
          box(-r,-7,r*2,6,'#403b33');
        }
      }
    }
    ctx.restore();
  }
  function paintDoorSurround(D){
    const {r,h,shade,face,edge}=D;
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      // The broken return wall recedes into the ground behind the dressed jamb.
      poly([r+10,0,r+10,-93,r+23,-88,r+23,-70,r+34,-66,r+34,-38,r+47,-33,r+47,-14,r+56,-10,r+58,0],shade);
      for(const [y,w] of [[-64,33],[-38,44],[-14,53]])line([r+17,y,r+w,y+1],1.7,'rgba(12,16,19,.55)');
      for(const [y,w] of [[-66,32],[-36,42],[-12,51]])line([r+23,y,r+w,y+1],1.2,face);
      for(let j=0;j<4;j++){
        const y=doorSpring+21*j,w=j===3?22:18+(j%2)*2;
        poly([r,y,r+w,y-1,r+w+1,y+19,r,y+20],lg(r,y,r+w,y+9,face,shade),'#25292b',1);
        line([r+1,y+2,r+w-2,y+1],1.4,edge);
        if((j+side)%2===0){line([r+w*.56,y+2,r+w*.46,y+5,r+w*.50,y+9],1,'rgba(22,26,28,.55)');line([r+3,y+14,r+7,y+13],.7,edge);}
      }
      poly([r-2,-7,r+21,-8,r+25,-4,r+25,1,r-3,1],face,'#25292b',1);
      box(r-3,doorSpring-4,26,6,face);box(r-3,doorSpring-4,26,1.8,edge);
      ctx.restore();
    }
    for(let i=0;i<11;i++){
      const a=Math.PI+i*Math.PI/11,b=a+Math.PI/11,extra=i===5?7:0;
      const point=(angle,rx,ry)=>[Math.cos(angle)*rx,doorSpring+Math.sin(angle)*ry];
      const left=point(a,r+17,h+15+extra),right=point(b,r+17,h+15+extra);
      poly([...point(a,r+1,h+1),...left,...right,...point(b,r+1,h+1)],i%3===0?lg(left[0],left[1],left[0]+5,left[1]+20,edge,face):lg(left[0],left[1],left[0]+4,left[1]+17,face,shade),'#262a2c',1.2);
      line([...left,...right],1.5,edge);
    }
  }
  const doorSurroundSprites=new Map();
  function drawDoorMasonry(theme,D,open){
    // The cut stones do not move. Paint once at 2x and animate just the hardware on top.
    let sprite=doorSurroundSprites.get(D);
    if(!sprite){
      sprite=typeof OffscreenCanvas==='function'?new OffscreenCanvas(448,364):document.createElement('canvas');
      sprite.width=448;sprite.height=364;
      const worldContext=ctx;
      try{
        ctx=sprite.getContext('2d');ctx.setTransform(2,0,0,2,224,356);paintDoorSurround(D);
      }finally{ctx=worldContext;}
      doorSurroundSprites.set(D,sprite);
    }
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(sprite,-112,-178,224,182);ctx.restore();
    const {r,h,shade,face,edge,metal}=D;
    const crown=doorSpring-h-17;
    if(theme==='sewers'){
      // Iron feed pipe and the handwheel of the old sluice.
      line([r+49,-23,r+36,-23,r+36,-63,r+18,-63],7,'#666956','#293937');
      for(const y of [-36,-52])box(r+31,y,10,3,metal);
      const wx=r+23,wy=-65;
      circle(wx,wy,12,'#334440',metal,2.5);
      for(let j=0;j<3;j++){const a=j*TAU/3+open*2.8;line([wx,wy,wx+10*Math.cos(a),wy+10*Math.sin(a)],2,metal);}
      circle(wx,wy,3,'#b09a72');
    }else if(theme==='prison'){
      const px=r+14,py=doorSpring-22;
      line([px-5,py,px-5,-22],1.7,'#343b3d');line([px+5,py,px+5,-42-open*22],1.4,metal);
      circle(px,py,8,'#303a3d',metal,2);const a=.5+open*5;line([px-5*Math.cos(a),py-5*Math.sin(a),px+5*Math.cos(a),py+5*Math.sin(a)],2,edge);
      box(px+2,-43-open*22,7,13,metal);
    }else if(theme==='ramparts'){
      for(const side of [-1,1]){const x=side*(r+14);
        poly([x-6,-87,x-6,-120,x+6,-120,x+6,-94],shade,face,1);
        poly([x-4,-121,x+5,-121,x+5,-103,x+1,-107,x-4,-102],'#97564a');box(x-7,-123,14,3,metal);}
    }else if(theme==='ossuary'){
      for(const side of [-1,1]){const x=side*(r+14);
        poly([x-5,-88,x-4,-116,x,-129,x+4,-116,x+5,-88],face,shade,1);
        line([x,-122,x,-94],1,edge);}
      poly([-7,crown+4,0,crown-9,7,crown+4,0,crown+9],metal,shade,1);
    }else if(theme==='tower'){
      gear(r+10,-97,12,11,open*3.1,metal);gear(r+23,-84,6,8,-open*5.6,'#897654');
      circle(0,crown+7,14,'#38444b',metal,2);
      for(let i=0;i<8;i++){const a=i*TAU/8;line([10*Math.sin(a),crown+7-10*Math.cos(a),12*Math.sin(a),crown+7-12*Math.cos(a)],1,edge);}
      const a=-.8+open*1.7;line([0,crown+7,8*Math.sin(a),crown+7-8*Math.cos(a)],1.8,'#e4cea1');circle(0,crown+7,2,metal);
    }
  }
  function drawChapterDoor(x){
    const theme=L.theme,D=doorStonework[theme],{r,h}=D,colors=wickArt[theme];
    const t=clamp(run.doorLift,0,1),open=t*t*(3-2*t),charged=run.litWicks===L.wicks.length;
    ctx.save();ctx.translate(x,FLOOR);
    oval(0,1,r+66,5,'rgba(14,18,21,.43)');
    ctx.save();doorwayClip(r+1,h+1);drawDoorPassage(r,h,colors[1],open);drawDoorLeaves(theme,r,h,open,D);ctx.restore();
    drawDoorMasonry(theme,D,open);
    const groove=[-36,-31,-r-8,-26,-r-8,doorSpring+3];
    line(groove,3.5,'#252d30');line(groove,1.4,charged?colors[1]:D.metal);
    for(let i=0;i<L.wicks.length;i++){
      const angle=Math.PI*(1.13+.74*(i+.5)/L.wicks.length);
      const sx=Math.cos(angle)*(r+8),sy=doorSpring+Math.sin(angle)*(h+7),lit=i<run.litWicks;
      circle(sx,sy,3.8,'#242d30',D.metal,1.1);circle(sx,sy,lit?2.25:1.35,lit?colors[1]:'#6c6b67');
      if(lit)bloom(sx,sy,8,colors[0],.34);
    }
    poly([-r-6,-3,r+6,-3,r+13,1,r-9,3,-r-12,2],lg(0,-3,0,3,D.edge,D.shade),'#313133',.7);
    if(open>0){ctx.save();ctx.globalAlpha=open*.22;poly([-r+3,-3,r-3,-3,r+17,2,-r-21,2],colors[1]);ctx.restore();}
    ctx.restore();
    if(!talk?.coda)text(exitDoorLabel(),x,FLOOR+doorSpring-h-36,14,'#e6dcc4','center',true);
    addLight(x-cam,FLOOR-54,100+28*open,colors[1],.11+open*.22);
  }
  // The waystation and the practice furnace are open passages.
  function exitDoor(x){if(L.wicks){drawChapterDoor(x);return;}
    const D=L.rest?doorStonework.ramparts:doorStonework.prison,r=D.r,h=D.h,glow=L.rest?'#ffd39b':'#efab78';
    ctx.save();ctx.translate(x,FLOOR);oval(0,1,r+52,4,'rgba(15,16,19,.45)');
    ctx.save();doorwayClip(r+1,h+1);drawDoorPassage(r,h,glow,1);ctx.restore();drawDoorMasonry(L.theme,D,1);
    if(L.rest){
      for(const side of [-1,1]){
        const sx=side*(r+12);
        line([sx,-9,sx,-118],6,'#795740','#423936');line([sx-1,-12,sx-1,-107],1.2,'#b18a66');
        line([sx,-87,side*(r-5),-125],4.5,'#89674d','#473c36');
        poly([sx-5,-13,sx+5,-13,sx+6,-4,sx-6,-4],'#5f625d');
      }
      poly([-r-26,-111,-r-23,-118,-2,-152,14,-154,r+24,-122,r+28,-114,12,-142,-1,-140],'#624b42','#3c3434',1.5);
      line([-r-23,-118,-2,-152,14,-154,r+24,-122],2,'#b08d71');
      const lx=r+15;line([lx,-110,lx,-98],1.2,'#514d42');
      poly([lx-3,-98,lx+3,-98,lx+4,-94,lx+3,-85,lx-3,-85,lx-4,-94],'#f2c681','#64533e',1);
      line([lx-3,-93,lx+3,-93],1,'#8d704d');bloom(lx,-91,18,glow,.45);
    }else{
      for(let i=0;i<=8;i++){
        const a=Math.PI+i*Math.PI/8,qx=Math.cos(a)*(r+8),qy=doorSpring+Math.sin(a)*(h+7);
        circle(qx,qy,2.1,'#aea48f','#41413d',.9);
      }
      for(const side of [-1,1]){
        const qx=side*(r+9);box(qx-2,-75,4,64,'#72685b');for(const y of [-68,-24])circle(qx,y,1.5,'#c5ad8c');
      }
    }
    poly([-r-7,-3,r+7,-3,r+13,1,r-8,3,-r-12,2],lg(0,-3,0,3,D.edge,D.shade));ctx.restore();
    const label=(L.tutorial?'走出焚炉 · ':'')+'通往 '+STAGES[stage+1].name;
    if(!talk?.coda)text(label,x,FLOOR-172,14,'#e6dcc4','center',true);addLight(x-cam,FLOOR-64,120,glow,.30);}
  // 守钟人：被铁链锁在牢门口的老幽灵，佝偻着，长须垂到胸前，拄着挂小钟的拐杖；身后一口裂开的小钟
  const KEEP={robe:'#5a6670',robeDark:'#3a444c',robeHi:'#7d8a94',face:'#c4d0d6',beard:'#eef3f5',eye:'#8be1ce',staff:'#6a4a2a',bell:'#a7803f',bellHi:'#e6c078'};
  function keeperModel(t,voice=0){const b=Math.sin(t*1.5),K=KEEP;
    ctx.save();ctx.translate(-34,0);ctx.rotate(-.12);shape(()=>{ctx.moveTo(0,-30);ctx.bezierCurveTo(-11,-30,-12,-12,-14,-4);ctx.lineTo(14,-4);ctx.bezierCurveTo(12,-12,11,-30,0,-30);},lg(-14,0,14,0,'#5a4020',K.bell,K.bellHi),OL,1.8);shape(()=>ctx.ellipse(0,-4,14,3,0,0,TAU),K.bellHi,OL,1.4);shape(()=>{ctx.moveTo(-3,-24);ctx.lineTo(1,-16);ctx.lineTo(-2,-8);},null,'#2a1a0a',1.4);ctx.restore();
    circle(-30,-74,4.4,null,'#4a4f55',2.4);for(let i=1;i<=8;i++){const u=i/9;link(-30+24*u,-70+66*u+Math.sin(u*Math.PI)*14,i%2?.4:2,'#4a4f55',2.6);}
    shape(()=>{ctx.moveTo(-17,0);ctx.quadraticCurveTo(-20,-24,-12,-38+b);ctx.quadraticCurveTo(0,-48+b,12,-40+b);ctx.quadraticCurveTo(20,-22,16,0);ctx.quadraticCurveTo(8,-4,4,0);ctx.quadraticCurveTo(-4,-5,-9,0);ctx.quadraticCurveTo(-13,-4,-17,0);ctx.closePath();},lg(-18,0,18,0,K.robeDark,K.robe,K.robeHi),OL,1.8);
    box(-15,-10,30,3,K.robeDark);
    ctx.save();ctx.translate(4,-46+b+voice*.8);ctx.rotate(.06*Math.sin(t*1.7)+voice*.10);shape(()=>{ctx.moveTo(-14,8);ctx.quadraticCurveTo(-16,-12,-2,-15);ctx.quadraticCurveTo(13,-15,14,2);ctx.quadraticCurveTo(10,10,2,10);ctx.closePath();},lg(0,-15,0,10,K.robeHi,K.robe),OL,1.8);
    oval(3,1,8.5,8,K.face);shape(()=>{ctx.moveTo(-3,4);ctx.quadraticCurveTo(3,8,9,4);ctx.quadraticCurveTo(10,16,4,30+Math.sin(t*2)*2+voice*2);ctx.quadraticCurveTo(-1,16,-3,4);},K.beard,OL,1.2);
    const blink=clamp(Math.abs(t%4.2-3.8)*9,.15,1);oval(1,-1,1.6,1.6*blink,K.eye);oval(7,-1,1.6,1.6*blink,K.eye);oval(4,6,1.4,.35+voice,K.face);line([-1,-4.5,3,-4],1,'#eef3f5');line([5,-4,9,-4.5],1,'#eef3f5');ctx.restore();
    line([16,0,20,-66],2.6,K.staff,OL);line([20,-66,27,-64],2,K.staff);ctx.save();ctx.translate(27,-58);ctx.rotate(Math.sin(t*1.7)*.15);shape(()=>{ctx.moveTo(0,-6);ctx.bezierCurveTo(-4,-6,-5,0,-6,4);ctx.lineTo(6,4);ctx.bezierCurveTo(5,0,4,-6,0,-6);},K.bell,OL,1.2);circle(0,6,1.4,K.bellHi);ctx.restore();
    line([6,-31+b,10,-22+b,17,-26+b+voice*2],4,K.robeHi,OL);circle(17,-26+b+voice*2,2.5,K.face,OL,1);}
  function talkBubble(x,baseY){
    const y=baseY+Math.sin(time*3)*2;
    shape(()=>{ctx.moveTo(x-12,y-9);ctx.quadraticCurveTo(x-12,y-18,x,y-18);ctx.quadraticCurveTo(x+12,y-18,x+12,y-9);ctx.quadraticCurveTo(x+12,y,x+2,y);ctx.lineTo(x-4,y+6);ctx.lineTo(x-4,y);ctx.quadraticCurveTo(x-12,y,x-12,y-9);},'rgba(230,236,240,.92)',OL,1.4);
    for(let i=-1;i<=1;i++)circle(x+i*5,y-9,1.5,'#3a444c');
  }
  function keeper(x){ctx.save();ctx.translate(x,FLOOR);keeperModel(time);ctx.restore();addLight(x-cam+4,FLOOR-46,62,'#8be1ce',.24);
    if(!run.keeper)talkBubble(x,FLOOR-80);}
  // 每层的遗物点：墙上的刻痕、冲上岸的灯罩、旗手遗骸、骨龛、典狱长的手记；没看过时上方有一颗闪烁的星
  function sparkle(x,y,s){poly([x,y-s,x+s*.28,y-s*.28,x+s,y,x+s*.28,y+s*.28,x,y+s,x-s*.28,y+s*.28,x-s,y,x-s*.28,y-s*.28],'#eaf6ff');}
  function loreSpot(s){const x=s.x,y=FLOOR,id=s.id,read=flags.lore;
    if(id==='carving'){box(x-28,y-122,56,74,'rgba(0,0,0,.22)');ctx.strokeStyle='#8a9aa4';ctx.lineWidth=1.3;for(let i=0;i<15;i++){const cx=x-22+(i%5)*9,cy=y-114+Math.floor(i/5)*22;ctx.beginPath();if(i%5===4){ctx.moveTo(cx-38,cy+4);ctx.lineTo(cx+2,cy+14);}else{ctx.moveTo(cx,cy);ctx.lineTo(cx+1,cy+18);}ctx.stroke();}if(!read)line([x+20,y-58,x+28,y-72],2,'#c9d2d6',OL);}
    else if(id==='shade'){line([x-23,y,x-28,y-21],3,'#766355','#352f32');ribbon(x-27,y-18,x-19,y-8,x-3,y-3,1.6,1.1,'#88ada3',null,7);
      if(!read){ctx.save();ctx.translate(x+5,y-17);ctx.rotate(-.94);drawAlingShade(0,0,.85,false,0);ctx.restore();}}
    else if(id==='flag'){line([x+8,y,x+14,y-110],2.4,'#4a3a2a');poly([x+14,y-110,x+50,y-104,x+44,y-92,x+52,y-80,x+14,y-84],'#8a2f3a',OL,1.2);
      circle(x-4,y-31,6,'#d8cfb8',OL,1.2);line([x-4,y-25,x-2,y-8],2.4,'#d8cfb8');line([x-2,y-8,x+11,y-2],2,'#d8cfb8');line([x-3,y-18,x+10,y-26],1.8,'#d8cfb8');circle(x-6,y-32,1.2,'#1a1414');circle(x-2,y-32,1.2,'#1a1414');}
    else if(id==='beads'){box(x-20,y-34,40,34,T.stone[1]);box(x-24,y-38,48,5,T.stone[2]);ctx.fillStyle='#08060c';ctx.beginPath();ctx.arc(x,y-14,10,Math.PI,0);ctx.lineTo(x+10,y-2);ctx.lineTo(x-10,y-2);ctx.closePath();ctx.fill();
      if(!read)for(let i=0;i<7;i++){const a=Math.PI*.15+i*Math.PI*.7/6;circle(x+Math.cos(a)*7,y-13+Math.sin(a)*7,1.8,'#d8cfb8');}candleStick(x-16,y-38,8);candleStick(x+16,y-38,11);addLight(x-cam,y-48,60,'#ffcf86',.35);}
    else{line([x,y,x,y-36],4,'#4a3322',OL);poly([x-18,y-40,x+18,y-40,x+14,y-34,x-14,y-34],'#5a3d27',OL,1.2);if(!read){poly([x-16,y-43,x,y-40,x,y-36,x-15,y-38],'#e6dcc4',OL,1);poly([x+16,y-43,x,y-40,x,y-36,x+15,y-38],'#d8cfb8',OL,1);}}
    if(!read){const g=.5+.5*Math.sin(time*3);addLight(x-cam,y-40,80,'#cfefff',.12+.2*g);ctx.globalAlpha=.4+.6*g;sparkle(x,y-(id==='carving'?134:id==='flag'?124:62)+Math.sin(time*2)*3,4+2*g);ctx.globalAlpha=1;}}
  // 篝火驿站：营火 + 吊锅（商人卖的热汤就在这锅里）
  function campfire(x){const y=FLOOR;box(x-86,y-12,42,12,'#4a3322');box(x+44,y-12,42,12,'#4a3322');ctx.strokeStyle=OL;ctx.lineWidth=1.2;ctx.strokeRect(x-86,y-12,42,12);ctx.strokeRect(x+44,y-12,42,12);
    line([x-22,y,x,y-50],2,'#3a3a3a');line([x+22,y,x,y-50],2,'#3a3a3a');line([x,y-50,x,y-36],1,'#222');circle(x,y-29,8,'#2a2a2a',OL,1.2);box(x-8,y-34,16,3,'#3a3a3a');
    line([x-17,y-3,x+15,y-13],5,'#5a3d27',OL);line([x+17,y-3,x-15,y-13],5,'#6a4a2f',OL);for(let i=-3;i<=3;i++)circle(x+i*8,y-3,4.4,'#565c63',OL,1);
    flame(x,y-8,1.9,1);flame(x-8,y-6,1.2,2);flame(x+8,y-6,1.3,3);
    for(let i=0;i<4;i++){const t=(time*.35+i/4)%1;ctx.globalAlpha=.18*(1-t);circle(x+Math.sin(time+i*2)*8,y-50-t*110,5+t*14,'#9a9a9a');}ctx.globalAlpha=1;
    addLight(x-cam,y-30,230,'#ffa040',.62+Math.sin(time*11)*.05);}
  // 烛叟：帽檐上插着一圈小蜡烛的行脚商人，背着堆成小山的货，拐杖上挂着灯；货摊上摆的就是他卖的东西（都画出来）
  const MER={coat:'#3b3346',coatDark:'#28222f',coatHi:'#5a4e66',hat:'#4a3a2a',hatHi:'#6a5440',face:'#120e14',eye:'#ffd27a',beard:'#e8e0d0',pack:'#6a4a2f',packHi:'#8a6a44',cloth:'#7b2f2f',staff:'#5a3d27'};
  function merchantModel(t,homeLight,voice=0){const M=MER,bob=Math.sin(t*2)*.8;
    ctx.save();ctx.translate(-14,-34+bob);line([-28,-40,-30,10],2.4,'#4a3322',OL);shape(()=>ctx.rect(-26,-30,30,44),lg(-26,0,4,0,M.pack,M.packHi),OL,1.8);line([-26,-16,4,-16],1.4,'#4a3322');shape(()=>ctx.ellipse(-12,-34,16,7,0,0,TAU),lg(0,-41,0,-27,'#9a8a6a','#6a5a40'),OL,1.6);
    circle(-31,0,6,'#8a5a3a',OL,1.4);circle(-31,-2,2,'#b07a4a');shape(()=>ctx.rect(-6,-46,9,12),'#2a2622',OL,1.2);fl(-1.5,-36,.4);shape(()=>{ctx.moveTo(-26,6);ctx.lineTo(4,6);ctx.lineTo(4,14);ctx.lineTo(-26,14);ctx.closePath();},M.cloth,OL,1.4);shape(()=>ctx.rect(-24,-26,10,12),'#c8b890',OL,1);ctx.restore();
    shape(()=>{ctx.moveTo(-14,0);ctx.lineTo(-11,-50+bob);ctx.quadraticCurveTo(0,-58+bob,11,-50+bob);ctx.lineTo(15,0);ctx.quadraticCurveTo(8,-3,2,0);ctx.quadraticCurveTo(-6,-3,-14,0);ctx.closePath();},lg(-14,0,15,0,M.coatDark,M.coat,M.coatHi),OL,1.8);
    box(-12,-24+bob,25,4,'#5a3d27');circle(8,-19+bob,3.4,'#8a6a3e',OL,1);line([6,-44+bob,14,-30+bob,19,-37+bob],4,M.coat,OL);circle(19,-37+bob,2.6,'#c8a888',OL,1);
    line([20,0,22,-90],2.6,M.staff,OL);line([22,-90,30,-86],2,M.staff);ctx.save();ctx.translate(30,-84);
    const home=homeLight>=1.35;ctx.rotate(home?lanternSignal(homeLight-1.35)*.45:Math.sin(t*1.3)*.08);line([0,0,0,4],1.2,'#2a2622');
    shape(()=>ctx.rect(-5,4,10,13),'#2a2622',OL,1.2);fl(0,15,.5,home?['#3f9a3a','#9be36a','#eaffc8']:undefined);ctx.restore();
    ctx.save();ctx.translate(2,-62+bob);ctx.rotate(.075*Math.sin(t*1.6)-voice*.11);oval(0,0,9,9,M.face);shape(()=>{ctx.moveTo(-7,3);ctx.quadraticCurveTo(0,8,7,3);ctx.quadraticCurveTo(6,14,0,20+Math.sin(t*2)*1.5);ctx.quadraticCurveTo(-6,14,-7,3);},M.beard,OL,1.2);const blink=clamp(Math.abs(t%3.8-3.3)*9,.15,1);oval(-2.5,-1,1.4,1.4*blink,M.eye);oval(3.5,-1,1.4,1.4*blink,M.eye);oval(1,6,1.7,.4+voice,M.face);
    shape(()=>ctx.ellipse(0,-6,19,4.4,0,0,TAU),lg(0,-10,0,-2,M.hatHi,M.hat),OL,1.6);shape(()=>{ctx.moveTo(-9,-7);ctx.quadraticCurveTo(-9,-19,0,-20);ctx.quadraticCurveTo(9,-19,9,-7);ctx.closePath();},lg(0,-20,0,-7,M.hatHi,M.hat),OL,1.6);
    [-15,-6,7,15].forEach((cx,i)=>{const h=4+(i%2)*2;box(cx-1.2,-8-h,2.4,h,'#efe6d0');fl(cx,-8-h,.22);});ctx.restore();}
  function drawAlingShade(x,y,size,red,light){
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);
    const string=red?'#b65f55':'#ac956e';
    shape(()=>{ctx.moveTo(-8,10);ctx.quadraticCurveTo(-4,2,0,0);ctx.quadraticCurveTo(4,2,8,10);},null,string,1.6);
    shape(()=>{ctx.moveTo(-9,10);ctx.quadraticCurveTo(-11,17,-7,24);
      ctx.quadraticCurveTo(-1,28,6,24);ctx.quadraticCurveTo(11,17,9,10);ctx.closePath();},
      lg(-9,15,9,19,'#506466',light?'#d2e4a4':'#a5b8a6','#677b70'),'#414646',1.1);
    line([-8,10,8,10],2.3,'#b69a71');line([-6,24,6,24],2,'#796853');
    for(const side of [-1,1])line([5*side,11,6*side,17,4*side,23],.8,'#6b7263');
    line([-2,18,1,19,0,21],.72,'#68715d');line([3,17.5,3.8,18.4],.75,'#68715d');
    if(red){line([7,10,9,9,11,11],1.3,string);line([9,10,11,15],1.3,string);}
    if(light>0){bloom(0,18,21,'#a1d581',.43*light);ctx.save();ctx.globalAlpha*=light;
      fl(0,22,.44,['#6da772','#c1eaa0','#faf5c8']);ctx.restore();}
    ctx.restore();
  }
  function drawShadeHook(x,y,size,t,light){
    const home=!!run.found?.shadeHome;
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);
    oval(0,0,23,2.5,'rgba(37,29,30,.34)');
    poly([-13,0,-9,-42,-8,-79,-3,-80,-3,-46,-6,0],'#6e5a4a','#39343a',1.4);
    line([-7,-72,-7,-55],1,'#b19370');line([-7,-70,7,-71,10,-75],2.3,'#a6977f','#484148');
    ctx.save();ctx.translate(7,-71);ctx.rotate(-.13+.03*Math.sin(t*1.4));
    line([0,0,3,20],2,'#aa8d6e');oval(3,22,3.7,5.2,'#837764');oval(3.3,21,2.1,3,'#585555');ctx.restore();
    line([-6,-46,12,-46,15,-50],2.4,'#b39c78','#4b4240');circle(-5,-46,1.7,'#d3b18a');
    if(home){
      ctx.save();ctx.translate(13,-47);ctx.rotate(light?lanternSignal(t-1.35)*.17:.025*Math.sin(t*1.5));
      drawAlingShade(0,0,1,!!run.found.shadeCord,light);ctx.restore();
    }else if(keepsakes.shade){sparkle(15,-50,2+.75*Math.sin(t*4));}
    box(4,-7,18,4,'#655349');line([6,-3,5,-.5],2,'#5d4b43');line([20,-3,21,-.5],2,'#5d4b43');
    shape(()=>{ctx.moveTo(6,-8);ctx.quadraticCurveTo(8,-15,13,-15);ctx.quadraticCurveTo(19,-15,21,-8);
      ctx.closePath();},'#b0a28b','#575456',1);
    ctx.restore();
  }
  function drawRunnerCord(x,y,t){
    const used=!!run.found?.shadeCord;
    ctx.save();ctx.translate(x,y);ctx.rotate(.08);
    poly([-10,-16,8,-17,10,-5,-6,-1,-11,-4],'#875b48','#483d3b',1.2);
    line([-8,-13,-2,-8,8,-13],1.1,'#c39870');line([-6,-17,-2,-23,4,-18],1.4,'#805b48');
    const turns=used?2:5;
    for(let i=0;i<turns;i++){shape(()=>ctx.ellipse(2,-7-i*1.08,4,1.3,-.14,0,TAU),null,'#cc7566',1);}
    shape(()=>{ctx.moveTo(5,-7);ctx.quadraticCurveTo(10,-4+Math.sin(t*1.7),used?8:15,-1);},null,'#c37568',1);ctx.restore();
  }
  const stallPositions={soup:[37,-70,20],flask:[64,-70,20],frost:[91,-70,20],bomb:[24,-46,19],knife:[47,-47,22],relic:[75,-47,22],whetstone:[99,-46,20]};
  function merchant(x){
    ctx.save();ctx.translate(x,FLOOR);
    oval(55,0,81,4,'rgba(12,9,7,.35)');
    for(const post of [10,116]){
      box(post,-104,6,104,'#533e30');line([post+1,-103,post+1,-2],1.5,'#ac8a60');
      line([post+2,-80,post+(post===10?19:-14),-98],3,'#846c4c',OL);
    }
    // A rear shelf keeps the wares legible above the cloth, even beside the player.
    poly([22,-61,107,-61,113,-65,28,-65],'#a38460',OL,1);
    box(22,-60,85,4,'#60503e');
    for(const foot of [14,107]){
      poly([foot,-34,foot+7,-34,foot+6,-1,foot,-1],'#68503a',OL,1);
      box(foot,-5,6,3,'#a1845a');
    }
    box(32,-20,54,18,'#594536');line([34,-13,82,-13],1,'#9a7855');
    box(43,-20,3,18,'#383837');box(72,-20,3,18,'#383837');
    poly([10,-35,109,-35,120,-41,20,-41],'#bc986a',OL,1.5);
    box(10,-35,100,6,'#654934');
    poly([23,-35,72,-35,70,-16,45,-12,23,-16],'#813f3a',OL,1.2);
    line([25,-18,45,-15,68,-19],1.4,'#c1a775');
    for(const offer of SHOP){
      const reason=unavailable(offer);
      if(reason==='本站售罄')continue;
      const [sx,sy,size]=stallPositions[offer.id];
      drawArt(goodArt(offer),sx,sy,size,reason ? .34 : 1);
    }
    const sway=Math.sin(time*1.3)*1.2;
    for(let i=0;i<6;i++){
      const back=10+i*18.7,front=i*22;
      poly([back,-112,back+18.7,-112,front+22+sway,-91,front+sway,-91],i%2?'#a98f6c':'#93534b',OL,.8);
      poly([front+sway,-91,front+22+sway,-91,front+20+sway,-84,front+10+sway,-82,front+sway,-85],i%2?'#b7a080':'#793f3b',OL,1);
    }
    line([8,-113,124,-113],2,'#c5a877');line([0+sway,-91,132+sway,-91],1.4,'#d4af77');
    line([115,-85,115,-71],1.5,'#856848');
    poly([109,-70,115,-75,121,-70,119,-59,111,-59],'#e5b779','#473b2f',1.6);
    line([110,-69,120,-69],1.5,'#614f35');line([115,-69,115,-60],1,'#816743');
    ctx.restore();
    ctx.save();ctx.translate(x-20,FLOOR);ctx.scale(-1,1);merchantModel(time);ctx.restore();
    addLight(x+115-cam,FLOOR-66,57,'#ffd28b',.38);addLight(x-31-cam,FLOOR-82,80,'#ffcf86',.4);
  }
  // 供沿路人取用的铜扣木匣。架上的纸卷与地图标记形状一致。
  function drawMapStand(x){
    const y=FLOOR,owned=hasMap();
    ctx.save();ctx.translate(x,y);
    oval(2,0,27,3,'rgba(3,8,11,.35)');
    box(-19,-26,5,26,'#655243');box(13,-26,5,26,'#4a4139');
    poly([-22,-31,14,-31,22,-37,-14,-37],'#a78661',OL,1.2);
    poly([-22,-31,14,-31,14,-12,-22,-12],'#6f5343',OL,1.4);
    poly([14,-31,22,-37,22,-18,14,-12],'#443c36',OL,1.2);
    box(-20,-24,30,2,'#422f29');box(-7,-28,7,9,'#ba9869');
    box(-5,-26,3,3,'#564333');
    poly([-14,-32,-11,-42,-3,-42,5,-39,13,-41,10,-30,3,-27,-5,-30],'#e2d2a9','#685648',1);
    line([-10,-38,-4,-35,2,-37,7,-34],1.2,'#517778');
    line([-4,-40,-6,-31,1,-29],.6,'#b8a67d');
    oval(-12,-39,2.1,4.8,'#d1ba88','#685648',.8);
    if(!owned&&Math.abs(p.x-x)<170)text('路图匣 · '+mapPrice()+' 余烬',0,-55,11,'#f1dfb4','center',true);
    ctx.restore();
  }
  // Bronze dials and pierced brass hubs also appear on the working machinery outside.
