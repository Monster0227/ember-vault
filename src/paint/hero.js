  function ghostPath(t){ctx.beginPath();ctx.moveTo(-14,-12);ctx.lineTo(-14,-31);ctx.arc(0,-31,14,Math.PI,0,false);ctx.lineTo(14,-12);for(let i=0;i<3;i++){const x0=14-i*28/3,x1=x0-28/3,dip=5.5+Math.sin(t+i*1.9)*2.2;ctx.quadraticCurveTo((x0+x1)/2,-12+dip*2,x1,-12);}ctx.closePath();}
  function oval(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fill();}
  function drawGhost(P,t,look){ghostPath(t);ctx.fillStyle=P.body;ctx.fill();ctx.save();ctx.clip();oval(-12,-24,8,26,P.shade);const sheen=ctx.createLinearGradient(-12,-45,12,-8);sheen.addColorStop(0,'rgba(255,255,255,.35)');sheen.addColorStop(.55,'rgba(255,255,255,0)');sheen.addColorStop(1,'rgba(72,135,137,.2)');ctx.fillStyle=sheen;ctx.fillRect(-18,-48,36,46);ctx.fillStyle=P.scarf;ctx.fillRect(-16,-22,32,5);ctx.fillStyle=P.scarfDark;ctx.fillRect(-16,-18,32,1.5);ctx.restore();ghostPath(t);ctx.strokeStyle=OL;ctx.lineWidth=2;ctx.stroke();
    const ey=-33+look,phase=time%4.7,blink=phase>4.48?Math.max(.12,Math.abs(phase-4.59)/.11):1;oval(2.4,ey,2.7,4*blink,P.eye);oval(9.2,ey,2.5,3.8*blink,P.eye);if(blink>.5){circle(3.3,ey-1.5,.85,'#ffffff');circle(10,ey-1.3,.7,'#ffffff');}}
  // 待战动画只参与绘制，不改变人物位置、攻击时序和碰撞。
  function ghostEmber(P,ready){const breath=.5+.5*Math.sin(time*2.8);ctx.save();ghostPath(time*6);ctx.clip();
    const glow=ctx.createRadialGradient(0,-15,0,0,-15,11);glow.addColorStop(0,'rgba(255,212,134,'+(.45+breath*.2)+')');glow.addColorStop(1,'rgba(255,171,75,0)');ctx.fillStyle=glow;ctx.fillRect(-12,-27,24,24);
    ctx.translate(0,-13);ctx.scale(.85+breath*.15,1+breath*.12);shape(()=>{ctx.moveTo(0,1);ctx.bezierCurveTo(-5,-1,-3,-5,0,-9);ctx.bezierCurveTo(-1,-5,5,-3,2,0);ctx.closePath();},'#ffd39a');oval(0,-2,1,2,'#fff5dc');ctx.restore();
    if(ready){ctx.save();ctx.globalAlpha*=.35;const q=(time*.35)%1;circle(-8+Math.sin(time*2)*2,-21-q*21,(1-q)*1.1,'#ffe2aa');ctx.restore();}}
  // 翻滚时蜷成一团：围巾斜裹在身上，下摆从背后露出来
  function ghostBall(P,open=0){
    ribbon(-6,3,-20,-4-open*4,-19-open*8,3-open*6,4.2,1,P.scarf,OL,7);
    circle(0,-1,13.7,P.body,OL,1.8);ctx.save();ctx.beginPath();ctx.arc(0,-1,13,0,TAU);ctx.clip();
    oval(-9,3,9,12,P.shade);ctx.rotate(.37);box(-15,3,30,4.5,P.scarf);ctx.restore();
    oval(4,-4,2,2.7,P.eye);oval(9,-3.6,1.7,2.5,P.eye);circle(4.5,-5,.58,'#fff');
    shape(()=>{ctx.moveTo(-5,9);ctx.quadraticCurveTo(-2,11,4+open*3,8);},null,P.shade,2.8);
  }
  // 刀：a 是画布角度（向前为 0，向下为正）
  function nail(x,y,a,P,len){const dx=Math.cos(a),dy=Math.sin(a),nx=-dy,ny=dx,bx=x+dx*2.5,by=y+dy*2.5,tx=x+dx*len,ty=y+dy*len;line([x-dx*4,y-dy*4,x+dx*1.5,y+dy*1.5],2.4,P.hilt,OL);line([x+dx*1.5+nx*3.5,y+dy*1.5+ny*3.5,x+dx*1.5-nx*3.5,y+dy*1.5-ny*3.5],2,P.hilt,OL);
    poly([bx+nx*1.6,by+ny*1.6,tx+nx*1.1,ty+ny*1.1,tx+dx*2.6,ty+dy*2.6,tx-nx*1.1,ty-ny*1.1,bx-nx*1.6,by-ny*1.6],P.nail,OL,1.2);line([bx+nx*.5,by+ny*.5,tx+nx*.3,ty+ny*.3],.7,P.nailHi);}
  // Weapon and shoulders share one stroke. Contact falls on the existing active frames.
  function strokePose(ch,atk){
    if(ch==='bow'&&atk<0&&(p.bowDraw>0||p.bowRecoil>0)){
      const a=Math.atan2(Math.sin(p.bowAngle),p.atkFace*Math.cos(p.bowAngle));
      const up=Math.max(0,-Math.sin(a)),draw=p.bowDraw||0;
      const release=(p.bowRecoil||0)/BOW_RECOIL;
      return {bow:true,a,hx:Math.cos(a)*(11+draw*3),hy:-30+Math.sin(a)*(11+draw*3),
        pull:draw>0?3+draw*14:Math.sin(release*Math.PI*3)*release*2,
        reach:draw,release,lean:-.06-up*.10-draw*.12+release*.14,
        x:draw*-2-release*2,y:draw};
    }
    if(atk<0)return null;
    const bell=ch==='bell',reverse=p.combo===2,heavy=p.combo===0;
    // Bias the short anticipation and follow-through toward their extreme poses.
    const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
    const wind=smooth(atk/.22)*(1-smooth((atk-.22)/.21));
    const hit=smooth((atk-.22)/.23)*(1-smooth((atk-.56)/.44));
    const up=p.slash==='up',down=p.slash==='down';
    const rest=up?-1.2:down?.7:-.74;
    const windAngle=up?.55:down?-1.95:bell?-2.35:reverse?1.7:heavy?-2.3:-1.55;
    const endAngle=up?-2.25:down?(ch==='bow'&&p.ground?.68:1.52):bell?(heavy?1.16:.65):reverse?-1.1:heavy?.92:.45;
    return {a:rest+(windAngle-rest)*wind+(endAngle-rest)*hit,
      hx:11-(bell?12:6)*wind+(up?-4:down?-2:bell?5:12)*hit,
      hy:-20-(bell?11:5)*wind+(up?-16:down?13:reverse?-5:3)*hit,
      lean:-(bell?.4:.26)*wind+(down?.33:up?-.15:bell?.48:.31)*hit,
      x:-3*wind+(bell?5:7)*hit,y:(bell?5:2)*wind+(up?-3:1)*hit,
      wind,hit};
  }
  // Place the wrist within reach, then intersect the upper-arm and forearm circles.
  function armPose(sx,sy,tx,ty,side,upper=11.5,lower=11){
    const dx=tx-sx,dy=ty-sy,dist=Math.hypot(dx,dy),ux=dist?dx/dist:0,uy=dist?dy/dist:1;
    const reach=clamp(dist,Math.abs(upper-lower)+.08,upper+lower-.08);
    const along=(upper*upper-lower*lower+reach*reach)/(2*reach);
    const cross=Math.sqrt(Math.max(0,upper*upper-along*along))*(side<0?-1:1);
    return {ex:sx+ux*along-uy*cross,ey:sy+uy*along+ux*cross,hx:sx+ux*reach,hy:sy+uy*reach};
  }
  function sleeve(sx,sy,tx,ty,bend,P,far,pose){
    const {ex,ey,hx,hy}=pose||armPose(sx,sy,tx,ty,bend);
    const cloth=far?P.scarfDark:P.scarf;
    const cuffX=sx+(ex-sx)*.77,cuffY=sy+(ey-sy)*.77;
    line([cuffX,cuffY,ex,ey,hx,hy],far?2.7:3.4,far?P.shade:P.body,'#384248');
    ctx.save();ctx.translate(sx,sy);ctx.rotate(Math.atan2(ey-sy,ex-sx));
    const hem=Math.hypot(cuffX-sx,cuffY-sy),width=far?2.35:2.95;
    shape(()=>{ctx.moveTo(0,-width);ctx.quadraticCurveTo(-width*1.35,-width*.82,-width*.82,.55);
      ctx.quadraticCurveTo(-width*.5,width,1,width);ctx.lineTo(hem,width*.70);
      ctx.quadraticCurveTo(hem+1,0,hem,-width*.7);ctx.quadraticCurveTo(hem*.5,-width*1.05,0,-width);},
      cloth,'#364146',1.15);
    ctx.restore();
    circle(hx,hy,far?2.5:3,far?P.shade:P.body,'#384248',1);
  }
  function combatHands(ch,P,q){
    const a=q.a,dx=Math.cos(a),dy=Math.sin(a);
    if(q.bow){
      const grip=armPose(5,-23,q.hx+6*dx,q.hy+6*dy,1);
      const x=grip.hx-6*dx,y=grip.hy-6*dy;
      const back=3+(q.reach>0?q.pull:2+18*q.release);
      sleeve(-2,-23,x-back*dx,y-back*dy,-7,P,true);
      bowW(x,y,a,q.pull);
      sleeve(5,-23,grip.hx,grip.hy,1,P,false,grip);
    }else{
      const grip=armPose(6,-22,q.hx,q.hy,1),x=grip.hx,y=grip.hy;
      const len=(ch==='bow'?24:28)+p.skills.reach*4;
      if(ch==='bell'){
        sleeve(-1,-23,x-3*dx,y-3*dy,1,P,true);
        hammer(x,y,a,len-3);
      }else{
        sleeve(-7,-22,-11+q.wind*4-q.hit*5,-12-q.hit*6,-4,P,true);
        nail(x,y,a,P,len);
        if(p.damage>=44)line([x+dx*5,y+dy*5,x+dx*len,y+dy*len],1.5,p.damage>=64?'#ffc070':'#ffe2b0');
      }
      sleeve(6,-22,x,y,4,P,false,grip);
    }
  }
  function drawScarf(P,bob,f,neck){const c=p.cape;if(!c)return;const cx=p.x+p.w/2,cy=p.y+p.h,n=c.length,pts=[];for(let i=0;i<n;i++)pts.push((c[i].x-cx)*f,c[i].y-cy-bob);
    if(neck&&n>1){const dx=neck[0]-pts[0],dy=neck[1]-pts[1];for(let i=0;i<n;i++){const weight=(1-i/(n-1))**2;pts[i*2]+=dx*weight;pts[i*2+1]+=dy*weight;}}
    const L=[],R=[];for(let i=0;i<n;i++){const i0=Math.max(0,i-1),i1=Math.min(n-1,i+1),dx=pts[i1*2]-pts[i0*2],dy=pts[i1*2+1]-pts[i0*2+1],d=Math.hypot(dx,dy)||1,w=3.4-i*.38,nx=-dy/d*w,ny=dx/d*w;L.push(pts[i*2]+nx,pts[i*2+1]+ny);R.unshift(pts[i*2]-nx,pts[i*2+1]-ny);}
    poly(L.concat(R),P.scarf,OL,1.5);line(pts,1,P.scarfDark);}
  function heroPal(){if(p.hurtT>.18)return GH_HURT;if(newPalette[p.char])return newPalette[p.char];if(p.char==='bell')return GH_BELL;if(p.char==='bow')return GH_BOW;return GH_CHAPTER[clamp((L.chapter||1)-1,0,3)];}
  // 钟锤：木柄 + 喇叭口的铜锤头（像一口小钟）；a 是画布角度（向前为 0）
  function hammer(x,y,a,len){const dx=Math.cos(a),dy=Math.sin(a),hx=x+dx*len,hy=y+dy*len;line([x-dx*4,y-dy*4,hx,hy],2.8,'#7a5634',OL);ctx.save();ctx.translate(hx,hy);ctx.rotate(a);shape(()=>{ctx.moveTo(-6,-8);ctx.lineTo(4,-12);ctx.quadraticCurveTo(10,0,4,12);ctx.lineTo(-6,8);ctx.closePath();},lg(0,-12,0,12,'#f0cf8a','#c49a52','#7a5422'),OL,1.4);line([-2,-9,-2,9],1,'rgba(90,60,20,.7)');circle(7,0,1.6,'#5a3a12');ctx.restore();}
  // 弓：a 是瞄准方向，pull 是弦往后拉了多少（拉着时搭着一支箭）
  function bowW(x,y,a,pull){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.lineCap='round';ctx.strokeStyle=OL;ctx.lineWidth=4.2;ctx.beginPath();ctx.moveTo(-3,-15);ctx.quadraticCurveTo(10,-9,7,0);ctx.quadraticCurveTo(10,9,-3,15);ctx.stroke();ctx.strokeStyle='#8c6b3f';ctx.lineWidth=2.4;ctx.stroke();
    line([-3,-15,-3-pull,0,-3,15],.9,'#ddd6c4');if(pull>2){line([-3-pull,0,17,0],1.3,'#c9b48a');poly([17,-2.4,22,0,17,2.4],'#dfe3e0',OL,1);}ctx.restore();}
  // 角色身上的小东西：钟锤学徒围巾结上的铜铃、弓手的兜帽；箭袋背在身后
  function heroGear(ch){if(newPalette[ch]){newGear(ch);return;}if(ch==='bell'){line([-9,-19,-9,-15],1,'#6a4a22');shape(()=>{ctx.moveTo(-9,-15.5);ctx.bezierCurveTo(-13.5,-15.5,-13,-9.5,-14.5,-7.5);ctx.lineTo(-3.5,-7.5);ctx.bezierCurveTo(-5,-9.5,-4.5,-15.5,-9,-15.5);},'#e6c078',OL,1);circle(-9,-6.4,1.3,'#6a4a22');}
    else if(ch==='bow')shape(()=>{ctx.moveTo(-15,-29);ctx.quadraticCurveTo(-16,-47,0,-47.5);ctx.quadraticCurveTo(14,-47.5,15.5,-35);ctx.quadraticCurveTo(8,-41.5,0,-41.5);ctx.quadraticCurveTo(-10,-41.5,-11.5,-27);ctx.closePath();},'#4f7f40',OL,1.4);}
  function quiver(){ctx.save();ctx.translate(-12,-27);ctx.rotate(-.5);shape(()=>ctx.rect(-4,-12,8,22),'#6a4a2f',OL,1.4);[-2,1.6].forEach(x=>{line([x,-12,x,-18],1.2,'#c9b48a');poly([x-2,-18,x,-23,x+2,-18],'#e8e0cc');});ctx.restore();}
  function heroWeapon(ch,P,pose,air,move){if(pose){combatHands(ch,P,pose);return;}const ready=!air&&move<.08&&p.hurtT<=0&&p.dash<=0;let na=air?.7:move>.2?.75:.6,hx=11,hy=-17;if(ready){na=-.94+Math.sin(time*2.8+.4)*.055;hx=12+Math.sin(time*2.8)*.5;hy=-18+Math.sin(time*2.8+.4)*.65;}if(ch==='bow'){bowW(9,-13,1.05,0);circle(9,-13,3,P.body,OL,1.3);return;}
    const bl=28+p.skills.reach*4;if(ch==='bell')hammer(hx,hy,na,bl-3);
    else{nail(hx,hy,na,P,bl);if(p.damage>=44&&P===GH_CHAPTER[clamp((L.chapter||1)-1,0,3)]){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.3+.12*Math.sin(time*6);line([hx+Math.cos(na)*5,hy+Math.sin(na)*5,hx+Math.cos(na)*(bl+1),hy+Math.sin(na)*(bl+1)],2.6,p.damage>=64?'#ffc070':'#ffe2b0');ctx.restore();}}
    circle(hx,hy,3.3,P.body,OL,1.4);}
  function drawHero(){if(state==='dead'){if(deathT<.5){const k=deathT/.5;ctx.save();ctx.translate(deathX,deathY+26);ctx.scale(p.face*(1+k*.3),1+k*.3);ctx.globalAlpha=1-k;drawGhost(GH_TRAIL,0,0);ctx.strokeStyle='rgba(20,30,40,'+(.8*(1-k)).toFixed(2)+')';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-2,-46);ctx.lineTo(3,-34);ctx.lineTo(-4,-24);ctx.lineTo(2,-14);ctx.moveTo(3,-34);ctx.lineTo(11,-30);ctx.stroke();ctx.restore();addLight(deathX-cam,deathY,120*(1-k)+40,'#cfefff',.5*(1-k));}return;}const P=heroPal(),f=p.roll<=0&&(p.attack>0||p.bowDraw>0||p.bowRecoil>0)?p.atkFace:p.face,cx=p.x+p.w/2,cy=p.y+p.h,D=dirs(),C=CHARS[p.char]||CHARS.lamp,ch=C.id;
    let shadowY=p.ground?cy:Infinity;
    if(!p.ground)for(const a of platforms){
      if(!a.off&&cx>=a.x&&cx<=a.x+a.w&&a.y>=cy-1&&a.y<shadowY)shadowY=a.y;
    }
    const height=clamp((shadowY-cy)/180,0,1);
    if(height<1)footShadow(cx,shadowY-1,(p.roll>0?11:16)*(1-height*.58),.34*(1-height));
    for(const t of p.trail){ctx.save();ctx.globalAlpha=t.life/.2*.32;ctx.translate(t.x,t.y);ctx.scale(t.f,1);ctx.rotate(t.a);ghostBall(GH_TRAIL);ctx.restore();}
    if(p.dtrail)for(const t of p.dtrail){ctx.save();ctx.globalAlpha=t.life/.24*.45;ctx.translate(t.x,t.y-5);ctx.scale(t.f,1);line([-52,-20,-26,-26,12,-28],3,'#abf9ed');line([-36,-12,-18,-16,2,-16],2,'#78bad6');drawGhost(GH_SHADE,time*6,0);ctx.restore();}
    ctx.save();ctx.translate(cx,cy);if(p.inv>0&&p.roll<=0&&p.dash<=0&&p.domeT<=0)ctx.globalAlpha=.78+.2*Math.sin(time*33);
    if(p.roll>0){const k=clamp(1-p.roll/ROLL,0,1),open=clamp(Math.abs(k-.5)*3- .5,0,1);
      ctx.translate(0,-15-2*open);ctx.scale(f,1);ctx.rotate(k*TAU);
      ghostBall(P,open);ctx.restore();addLight(cx-cam,cy-14,46,'#cfefff',.25);return;}
    ctx.scale(f,1);
    const air=!p.ground,atk=p.attack>0?1-p.attack/quickSwing(C):-1,move=clamp(Math.abs(p.vx)/245,0,1),dash=p.dash>0;
    const pose=dash?null:strokePose(ch,atk),stride=p.walk*2.25,land=clamp(p.landT/.12,0,1);
    const ready=!air&&move<.08&&!pose&&p.hurtT<=0&&!dash;
    const bob=air?-2:-1.5-2*Math.abs(Math.sin(stride))*move+4*land+(ready?.45*Math.sin(time*2.8):0);
    let lean=air?clamp(-p.vy/540,-1,1)*.12:move*.15+.19*land;
    if(pose)lean=pose.lean*.86;else if(ready)lean=.018*Math.sin(time*1.4);
    if(p.hurtT>0)lean=-.22;if(dash)lean=.44;
    const shift=pose?pose.x:dash?3:0,pivot=bob+(pose?pose.y:0)-11,cs=Math.cos(lean),sn=Math.sin(lean);
    drawScarf(dash?GH_SHADE:P,0,f,[shift-10*cs+10*sn,pivot-10*sn-10*cs]);
    ctx.save();ctx.translate(shift,pivot);ctx.rotate(lean);ctx.translate(0,11);
    if(ch==='bow')quiver();drawGhost(dash?GH_SHADE:P,time*6+p.walk*1.2,D.u?-1.6:D.d?1.4:0);if(!dash)drawMantle(ch,P);heroGear(ch);if((L.chapter||1)>1){circle(-8,-20,2.2,'#e3bb75',OL,1);if(L.chapter>2)poly([-10,-17,-7,-17,-6,-10,-10,-12],L.chapter>3?'#c898bc':'#a9d7cc',OL,1);}
    if(!dash&&p.hurtT<=.18)ghostEmber(P,ready);if(ready)oval(-10,-18+Math.sin(time*2.8)*.6,3.1,3.6,P.body);
    if(pose?.bow){
      // Keep the arrow aligned with the ballistic aim while both shoulders lean under the draw.
      const dx=pose.hx-shift,dy=pose.hy-pivot;
      combatHands(ch,P,{...pose,hx:cs*dx+sn*dy,hy:-sn*dx+cs*dy-11,a:pose.a-lean});
    }else heroWeapon(ch,dash?GH_SHADE:P,pose,air,move);
    ctx.restore();
    ctx.restore();
    addLight(cx-cam+f*2,cy-28+bob,60,'#ffb062',.26);addLight(cx-cam,cy-26+bob,36,'#cfefff',.16);
    if(p.ringT>0)drawRing();if(p.domeT>0)drawDome();}
  // 魂灯环：三团魂火绕着转，快结束时闪烁
  function drawRing(){const k=p.ringT<.8&&Math.floor(time*12)%2?.4:1;for(let i=0;i<3;i++){const a=time*5+i*TAU/3,ox=p.x+p.w/2+Math.cos(a)*48,oy=p.y+p.h/2-4+Math.sin(a)*38;ctx.save();ctx.globalAlpha=k;ctx.beginPath();ctx.ellipse(p.x+p.w/2,p.y+p.h/2-4,48,38,0,a-.85,a);ctx.strokeStyle='#72cabc';ctx.lineWidth=2;ctx.stroke();fl(ox,oy+8,.72,['#2fa39b','#7fe6d4','#effff9']);ctx.restore();addLight(ox-cam,oy,46,'#76f1d1',.4*k);}}
  // 钟罩：半透明的铜钟罩住主角，边缘一道亮光
  function drawDome(){const cx=p.x+p.w/2,by=p.y+p.h+2,k=Math.min(1,p.domeT/.5);ctx.save();ctx.translate(cx,by);ctx.globalAlpha=.3*k+.05*Math.sin(time*9);ctx.fillStyle=lg(-34,0,34,0,'#ffe6a8','#d8a858','#8a5a22');ctx.beginPath();ctx.moveTo(0,-76);ctx.bezierCurveTo(-24,-76,-27,-42,-29,-15);ctx.quadraticCurveTo(-38,-5,-40,2);ctx.lineTo(40,2);ctx.quadraticCurveTo(38,-5,29,-15);ctx.bezierCurveTo(27,-42,24,-76,0,-76);ctx.closePath();ctx.fill();
    ctx.globalAlpha=.85*k;ctx.strokeStyle='#fff1c2';ctx.lineWidth=2;ctx.stroke();ctx.globalAlpha=.6*k;circle(0,-80,4,null,'#e6c078',2);ctx.restore();addLight(cx-cam,by-36,82,'#ffd27a',.35*k);}
  // 角色头像（选角色、结算解锁用）：同一套画法，静止姿势；没解锁的画成剪影
  // 被锁住的魂火仍是小幽灵的同类；区域身份由容器、制服和遗物表达。
