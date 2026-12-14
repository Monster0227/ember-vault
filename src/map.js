  function paintMap(){if(mapTab==='journal'||mapTab==='vault')return;const cv=document.getElementById('map-canvas');if(!cv||!cv.getContext)return;
    const cw=Math.max(1,cv.clientWidth||860),vh=window.visualViewport?.height||innerHeight||620;
    const short=coarse()&&vh<450&&cw>vh,maxHeight=short?Math.max(150,vh-(cw<520?146:122)):Math.max(218,Math.min(410,vh*.52));
    const chh=Math.round(clamp(cw*.41,Math.min(218,maxHeight),maxHeight)),d=Math.min(devicePixelRatio||1,2);
    cv.width=Math.round(cw*d);cv.height=Math.round(chh*d);if(cv.style)cv.style.height=chh+'px';
    const keep=ctx;try{ctx=cv.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.lineCap='round';ctx.lineJoin='round';if(mapTab==='area')drawAreaMap(cw,chh);else drawWorldMap(cw,chh);}catch(e){}ctx=keep;}
  // 羊皮纸：渐变底色、墨点、四角发暗、双线边框
  function parchment(cw,ch){const g=ctx.createLinearGradient(0,0,0,ch);g.addColorStop(0,'#eadbb4');g.addColorStop(1,'#cbb282');ctx.fillStyle=g;ctx.fillRect(0,0,cw,ch);const r=rng(97);ctx.fillStyle='rgba(90,64,30,.09)';for(let i=0;i<260;i++)ctx.fillRect(r()*cw,r()*ch,1+r()*2,1+r()*2);
    const v=ctx.createRadialGradient(cw/2,ch/2,Math.min(cw,ch)*.3,cw/2,ch/2,Math.max(cw,ch)*.72);v.addColorStop(0,'rgba(60,40,20,0)');v.addColorStop(1,'rgba(80,59,33,.17)');ctx.fillStyle=v;ctx.fillRect(0,0,cw,ch);ctx.strokeStyle='rgba(60,42,22,.65)';ctx.lineWidth=1.5;ctx.strokeRect(6.5,6.5,cw-13,ch-13);ctx.strokeStyle='rgba(60,42,22,.3)';ctx.strokeRect(10.5,10.5,cw-21,ch-21);}
  const INK='#2c2116';
  // 地图上的小图标（墨线画）
  function glyph(k,x,y,a){ctx.save();ctx.globalAlpha*=a==null?1:a;ctx.translate(x,y);ctx.strokeStyle=INK;ctx.fillStyle=INK;ctx.lineWidth=1.4;ctx.lineCap='round';ctx.lineJoin='round';
    if(k==='exit'||k==='shutGate'){ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(-5,-8);ctx.arc(0,-8,5,Math.PI,0);ctx.lineTo(5,0);ctx.stroke();ctx.beginPath();if(k==='shutGate'){for(const post of [-2,2]){ctx.moveTo(post,-9);ctx.lineTo(post,0);}ctx.moveTo(-5,-5);ctx.lineTo(5,-5);}else{ctx.moveTo(-1,-5);ctx.lineTo(2,-3);ctx.lineTo(-1,-1);}ctx.stroke();}
    else if(k==='shortcut'){
      ctx.fillStyle='#33635e';ctx.fillRect(-7,-9,14,10);ctx.strokeRect(-7,-9,14,10);
      ctx.strokeStyle='#efe6c9';ctx.beginPath();
      for(const x of [-4,0]){ctx.moveTo(x,-7);ctx.lineTo(x+3,-4);ctx.lineTo(x,-1);}ctx.stroke();
    }
    else if(k==='chest'||k==='chestOpen'){if(k==='chest'){ctx.fillStyle='#a86a2c';ctx.fillRect(-5,-7,10,7);}ctx.strokeRect(-5,-7,10,7);ctx.beginPath();ctx.moveTo(-5,-4.5);ctx.lineTo(5,-4.5);ctx.stroke();}
    else if(k==='lore'){ctx.beginPath();ctx.moveTo(-5,1);ctx.quadraticCurveTo(0,-4,5,-10);ctx.quadraticCurveTo(1,-3,-5,1);ctx.fill();}
    else if(k==='npc'){ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(-4,-6);ctx.arc(0,-6,4,Math.PI,0);ctx.lineTo(4,0);ctx.closePath();ctx.stroke();ctx.fillRect(-2,-7,1.2,1.6);ctx.fillRect(1,-7,1.2,1.6);}
    else if(k==='mapStand'){ctx.strokeRect(-6,-7,12,7);ctx.strokeRect(-1,-5,2,2);ctx.beginPath();ctx.moveTo(-5,-7);ctx.lineTo(-3,-10);ctx.lineTo(5,-10);ctx.lineTo(4,-7);ctx.stroke();}
    else if(k==='fire'){ctx.fillStyle='#b8501c';ctx.beginPath();ctx.moveTo(0,-10);ctx.quadraticCurveTo(5,-4,3,0);ctx.lineTo(-3,0);ctx.quadraticCurveTo(-5,-4,0,-10);ctx.fill();}
    else if(k==='shop'){ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(-4,-7);ctx.lineTo(4,-7);ctx.lineTo(5,0);ctx.closePath();ctx.stroke();ctx.beginPath();ctx.arc(0,-7,2.5,Math.PI,0);ctx.stroke();}
    else if(k==='boss'){ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(-6,-6);ctx.lineTo(-3,-3);ctx.lineTo(0,-9);ctx.lineTo(3,-3);ctx.lineTo(6,-6);ctx.lineTo(6,0);ctx.closePath();ctx.fillStyle='#7a2f2f';ctx.fill();ctx.stroke();}
    else if(k==='nextWick'){
      ctx.translate(0,-11);ctx.fillStyle='#773d27';ctx.strokeStyle='#492f20';
      ctx.beginPath();ctx.moveTo(0,10);ctx.lineTo(-6,2);ctx.quadraticCurveTo(-10,-8,0,-9);
      ctx.quadraticCurveTo(10,-8,6,2);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#fff1ad';ctx.beginPath();ctx.moveTo(0,-6);
      ctx.quadraticCurveTo(-6,0,-1,2);ctx.quadraticCurveTo(5,3,0,-6);ctx.fill();
    }
    else if(k==='lamp'||k==='lampOff'){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-6);ctx.stroke();ctx.beginPath();ctx.arc(0,-8,2.6,0,TAU);if(k==='lamp'){ctx.fillStyle='#7a4ab0';ctx.fill();}ctx.stroke();}
    else if(k==='secret'){ctx.font='bold 11px serif';ctx.textAlign='center';ctx.fillText('?',0,0);}
    else if(k==='found'){ctx.beginPath();for(let i=0;i<8;i++){const r=i%2?2:5.5,t=i*Math.PI/4-Math.PI/2;ctx.lineTo(Math.cos(t)*r,Math.sin(t)*r-5);}ctx.closePath();ctx.fillStyle='#c08a2a';ctx.fill();ctx.stroke();}
    else if(k==='you'){const k2=.5+.5*Math.sin(time*5);ctx.strokeStyle='rgba(40,110,120,'+(.8-k2*.6)+')';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,-6,6+k2*6,0,TAU);ctx.stroke();ctx.fillStyle='#f6fbff';ctx.strokeStyle=INK;ctx.beginPath();ctx.moveTo(-4.5,0);ctx.lineTo(-4.5,-7);ctx.arc(0,-7,4.5,Math.PI,0);ctx.lineTo(4.5,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#2fa39b';ctx.fillRect(-4.5,-4.5,9,1.6);}
    ctx.restore();}
  // 地图的标题框和罗盘：像一张真正的手绘地图
  function mapCartouche(cw,title,sub){ctx.save();ctx.font='bold 18px "Songti SC","STSong","Noto Serif SC","SimSun",serif';const w=ctx.measureText(title).width+56;ctx.fillStyle='rgba(236,222,186,.9)';ctx.strokeStyle='rgba(60,42,22,.7)';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(22,16);ctx.lineTo(22+w,16);ctx.quadraticCurveTo(30+w,30,22+w,44);ctx.lineTo(22,44);ctx.quadraticCurveTo(30,30,22,16);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText(title,48,37);if(sub&&cw>480){ctx.font='12px "Kaiti SC","STKaiti","KaiTi","Songti SC",serif';ctx.fillStyle='rgba(44,33,22,.7)';ctx.fillText(sub,w+40,36);}
    const cx=cw-46,cy=34;ctx.strokeStyle='rgba(44,33,22,.7)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,16,0,TAU);ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,11,0,TAU);ctx.stroke();ctx.fillStyle=INK;[[0,-1],[1,0],[0,1],[-1,0]].forEach((d,i)=>{ctx.beginPath();ctx.moveTo(cx+d[0]*20,cy+d[1]*20);ctx.lineTo(cx+d[1]*4,cy-d[0]*4);ctx.lineTo(cx-d[1]*4,cy+d[0]*4);ctx.closePath();ctx.globalAlpha=i===1?1:.55;ctx.fill();});ctx.globalAlpha=1;ctx.font='bold 10px serif';ctx.textAlign='center';ctx.fillText('东',cx+28,cy+4);ctx.restore();}
  // Etched town skyline in the margin of a survey sheet. A private seeded
  // generator keeps reopening the map independent of combat and loot rolls.
  function drawSurveyMargin(w,h,head){
    if(w<435||h<210)return;
    const dest=ctx,layer=document.createElement('canvas');
    layer.width=Math.ceil(w*2);layer.height=Math.ceil((head+135)*2);
    try{
      ctx=layer.getContext('2d');ctx.scale(2,2);inkSkyline(w,h,head);
    }finally{ctx=dest;}
    ctx.drawImage(layer,0,0,layer.width/2,layer.height/2);
  }
  function inkSkyline(w,h,head){
    const height=Math.min(126,(h-head)*.42),width=w-40,r=rng(115+stage*13);
    ctx.save();ctx.translate(20,head);
    ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();
    const ink='#6b4a26',faint='#a68a56';
    const pen=(points,width=.8)=>line(points,width,ink);
    const arc=(x,y,r,a=0,b=TAU)=>{
      ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.stroke();
    };
    ctx.strokeStyle=ink;ctx.fillStyle=faint;ctx.lineWidth=1;
    // Almanac sun, the skyline of this section of town and flying swifts.
    const sun=width*.74,sy=height*.48,rad=height*.25;
    ctx.globalAlpha=.25;arc(sun,sy,rad);arc(sun,sy,rad-3);
    for(let j=0;j<36;j++){
      const a=TAU*j/36,c=Math.cos(a),s=Math.sin(a),tip=rad+(j%3?5:13);
      pen([sun+c*(rad+2),sy+s*(rad+2),sun+c*tip,sy+s*tip],.7);
    }
    ctx.globalAlpha=.22;
    for(let i=0;i<6;i++){
      const x=width*(.22+r()*.22),y=height*(.14+r()*.31),s=3+r()*5;
      ctx.beginPath();ctx.moveTo(x-s,y);ctx.quadraticCurveTo(x-s*.4,y-2,x,y+2);
      ctx.quadraticCurveTo(x+s*.4,y-3,x+s,y-3);ctx.stroke();
    }
    for(let layer=0;layer<2;layer++){
      ctx.globalAlpha=layer?.12:.1;
      ctx.beginPath();ctx.moveTo(-1,height);
      for(let x=-1;x<=width+18;x+=14){
        const y=height*(.48+.19*layer+.08*Math.sin(x*.015+stage)+.08*Math.sin(x*.037+layer)+.14*r());
        ctx.lineTo(x,y);
      }
      ctx.lineTo(width,height);ctx.closePath();ctx.fill();ctx.stroke();
    }
    const base=height*.84,scale=height/105,center=width*(L.theme==='tower'?.56:.615);
    function spire(x,high,v,clock){
      const y=base-high;
      ctx.fillStyle='#aa8856';ctx.globalAlpha=.19;ctx.fillRect(x-v*.5,y,v,high);
      ctx.globalAlpha=.31;ctx.strokeRect(x-v*.5,y,v,high);
      pen([x-v*.65,y+2,x+v*.65,y+2,x+v*.52,y-3,x-v*.52,y-3,x-v*.65,y+2]);
      pen([x-v*.46,y-3,x,y-v*.88,x+v*.46,y-3],1.15);
      pen([x,y-v*.88,x,y-v*1.06]);pen([x-v*.36,y+6,x-v*.36,base],.55);
      if(clock){
        arc(x,y+v*.65,v*.31);pen([x-v*.15,y+v*.54,x,y+v*.65,x+v*.04,y+v*.44]);
        for(const dx of [-.25,0,.25])pen([x+v*dx,y+v*1.25,x+v*dx,y+v*1.6],1.6);
      }else pen([x,y+6,x,y+10],1.4);
      ctx.globalAlpha=.16;
      for(let a=y+4;a<base-5;a+=5)pen([x+v*.24,a+3,x+v*.48,a],.6);
    }
    for(let i=-3;i<=3;i++){
      const x=center+i*22*scale;
      spire(x,i===0?height*.59:height*(.17+r()*.16),i===0?scale*20:scale*(7+r()*8),i===0);
    }
    for(const frac of [.12,.86])spire(frac*width,height*(frac===.12?.39:.28),scale*14,false);
    ctx.globalAlpha=.21;
    const bridge=Math.max(14,24*scale);
    for(let x=bridge;x<width;x+=bridge*2.4){
      arc(x,base+bridge*.8,bridge,Math.PI,TAU);
      arc(x,base+bridge*.8,bridge-2,Math.PI,TAU);
    }
    pen([0,base-bridge*.35,width,base-bridge*.35],1.2);
    pen([0,base-bridge*.47,width,base-bridge*.47],.6);
    const g=ctx.createLinearGradient(0,height*.36,0,height);
    g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');ctx.globalCompositeOperation='destination-in';
    ctx.globalAlpha=1;ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
    ctx.restore();
  }
  function lampItinerary(w){
    if(!L.wicks||w<226)return;
    const narrow=w<500;
    const total=L.wicks.length,step=Math.min(44,(w-(narrow?98:366))/(total-1)),right=w-(narrow?42:113),y=narrow?63:31;
    if(narrow){
      ctx.save();ctx.font='bold 12px SimSun,serif';ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText('灯路',22,67);ctx.restore();
    }
    if(step<14)return;
    const first=right-step*(total-1);
    ctx.save();ctx.globalAlpha=.65;line([first,y,right,y],1,'#6b5332');
    ctx.globalAlpha=1;
    for(const [i,wick] of L.wicks.entries()){
      const x=first+step*i,lit=i<run.litWicks,active=i===run.litWicks;
      ctx.save();ctx.translate(x,y);
      ctx.fillStyle=lit?'#367066':active?'#a24b28':'#ead8ae';ctx.strokeStyle=active?'#703619':'#644a2d';
      ctx.lineWidth=active?1.4:1;
      ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(0,-6);ctx.lineTo(5,0);ctx.lineTo(0,6);ctx.closePath();ctx.fill();ctx.stroke();
      if(lit)line([-2,-.3,-.35,1.8,2.6,-2],1.4,'#fff5d6');
      if(active){ctx.beginPath();ctx.arc(0,0,9,0,TAU);ctx.stroke();}
      if(wick.door){line([9,-7,9,7],1,INK);line([12,-7,12,7],1,INK);}
      ctx.restore();
    }
    ctx.restore();
  }
  function drawMapBearing(width,x0,x1,y){
    if(!L.wicks)return;
    const target=clamp(x1,22,width-22),dir=Math.sign(target-x0);
    if(Math.abs(target-x0)<35)return;
    ctx.save();ctx.globalAlpha=.9;ctx.setLineDash([3,4]);
    line([x0,y,target-dir*5,y],1.5,'#965028');ctx.setLineDash([]);
    line([target-dir*6,y-3,target,y,target-dir*6,y+3],1.7,'#7d3921');ctx.restore();
  }

  function drawAreaMap(cw,ch){
    if(secretRoom){drawVaultMap(cw,ch);return;}
    parchment(cw,ch);
    const pad=24,head=cw<500&&L.wicks?82:ch<196?49:56,legH=cw<340?64:cw<520?52:36;
    const cells=(run.seen&&run.seen['s'+stage])||[];
    let left=0,right=L.w;
    if(!hasMap()&&L.mapStand!=null&&!relics.guide){
      // Keep previously explored ground on the sheet while making the first stretch legible.
      let first=p.x,last=p.x;
      cells.forEach((seen,i)=>{if(seen){first=Math.min(first,i*100);last=Math.max(last,(i+1)*100);}});
      const span=Math.min(L.w,Math.max(1500,last-first+550));
      left=clamp(first-220,0,L.w-span);right=left+span;
    }
    const sx=(cw-pad*2)/(right-left),avail=ch-head-legH,sy=Math.min(avail/(FLOOR+30-150),sx*3.4);
    const strip=(FLOOR+30-150)*sy,top=head+(avail-strip)/2,bot=top+strip;
    const X=x=>pad+(x-left)*sx,Y=y=>top+(Math.max(150,y)-150)*sy,lv=x=>mapLevel(x),al=v=>v===2?1:.42,guide=!!relics.guide;
    drawSurveyMargin(cw,ch,head);lampItinerary(cw);
    mapCartouche(cw,left>0||right<L.w?'已探索路段':'全层路线',hasMap()?(L.mapStand!=null?'路图匣藏图':''):'沿途手记');
    ctx.save();ctx.beginPath();ctx.rect(pad-10,head-8,cw-2*pad+20,ch-head-legH+16);ctx.clip();
    // 地面：每 100 一列，走过的列墨色深，地图上有但没走过的淡
    const segs=platforms.filter(a=>a.h>100&&!a.solid);for(let i=0;i*100<L.w;i++){const v=lv(i*100+50);if(!v)continue;const x0=i*100,x1=Math.min(L.w,x0+100);ctx.globalAlpha=al(v);
      segs.forEach(a=>{const s0=Math.max(a.x,x0),s1=Math.min(a.x+a.w,x1);if(s1>s0){const y=Y(a.y);ctx.fillStyle='rgba(60,42,22,.13)';ctx.fillRect(X(s0),y,(s1-s0)*sx,bot-y+10);line([X(s0),y,X(s1),y],2.6,INK);}});
      L.gaps.forEach(g=>{const s0=Math.max(g[0],x0),s1=Math.min(g[1],x1);if(s1>s0&&g[2]==='acid'){ctx.strokeStyle='rgba(50,110,40,.85)';ctx.lineWidth=1.4;ctx.beginPath();for(let x=s0;x<=s1;x+=6)ctx.lineTo(X(x),Y(FLOOR)+5+Math.sin(x*.08)*1.5);ctx.stroke();}});
      L.acid.forEach(q=>{const s0=Math.max(q[0],x0),s1=Math.min(q[0]+q[1],x1);if(s1>s0){ctx.strokeStyle='rgba(50,110,40,.9)';ctx.lineWidth=2;ctx.beginPath();for(let x=s0;x<=s1;x+=5)ctx.lineTo(X(x),Y(FLOOR)-2+Math.sin(x*.1)*1.2);ctx.stroke();}});
      L.spikes.forEach(q=>{const s0=Math.max(q[0],x0),s1=Math.min(q[0]+q[1]*20,x1);if(s1>s0){ctx.strokeStyle=INK;ctx.lineWidth=1;ctx.beginPath();for(let x=s0;x<s1;x+=8){ctx.lineTo(X(x),Y(FLOOR));ctx.lineTo(X(x+4),Y(FLOOR)-4);}ctx.stroke();}});}
    ctx.globalAlpha=1;
    for(const a of platforms){if(a.h>100&&!a.solid)continue;const v=lv(a.x+a.w/2);if(!v)continue;ctx.globalAlpha=al(v);
      if(a.solid){
        const w=a.w*sx,h=Y(a.y+a.h)-Y(a.y),x=X(a.x),y=Y(a.y);
        ctx.fillStyle='rgba(66,46,25,.64)';ctx.fillRect(x,y,w,h);line([x,y+h,x,y,x+w,y,x+w,y+h],1.2,INK);
        if(w>12&&h>9){
          for(let i=0;i<h-2;i+=6){
            line([x,y+i,x+w,y+i],.65,'#99835c');
            for(let j=(i%12?6:12);j<w-2;j+=12)line([x+j,y+i,x+j,y+Math.min(h,i+6)],.65,'#99835c');
          }
        }
      }
      else if(a.mv){const m=a.mv;ctx.setLineDash([3,3]);ctx.strokeStyle='rgba(44,33,22,.7)';ctx.lineWidth=1;ctx.strokeRect(X(Math.min(m.x0,m.x0+m.dx)),Y(Math.min(m.y0,m.y0+m.dy))-1,(Math.abs(m.dx)+a.w)*sx,Math.abs(m.dy)*sy+2);ctx.setLineDash([]);line([X(a.x),Y(a.y),X(a.x+a.w),Y(a.y)],2.2,INK);}
      else if(a.cr){ctx.setLineDash([2,3]);line([X(a.x),Y(a.cr.y0),X(a.x+a.w),Y(a.cr.y0)],2,INK);ctx.setLineDash([]);}
      else {
        const lo=X(a.x),hi=X(a.x+a.w),y=Y(a.y);
        line([lo,y,hi,y],1.8,INK);
        if(hi-lo>28&&ch>205){
          ctx.globalAlpha=al(v)*.46;
          line([lo+3,y+3,hi-3,y+3],.8,INK);
          for(let i=lo+6;i<hi-4;i+=6)line([i,y+.3,i-2,y+3],.7,INK);
        }
      }}
    ctx.globalAlpha=1;
    // 机关画成小记号
    for(const t of traps){const x=t.x0!=null?(t.x0+t.x1)/2:t.x,v=lv(x);if(!v)continue;ctx.globalAlpha=al(v)*.85;ctx.strokeStyle=INK;ctx.lineWidth=1.1;
      if(t.k==='pendulum'){const by=Y(t.top+t.len);ctx.beginPath();ctx.moveTo(X(t.x),by-14);ctx.lineTo(X(t.x),by-5);ctx.stroke();ctx.beginPath();ctx.arc(X(t.x),by-14,6,.35*Math.PI,.65*Math.PI);ctx.stroke();ctx.beginPath();ctx.arc(X(t.x),by-3,4,0,Math.PI);ctx.stroke();}
      else if(t.k==='spout'||t.k==='vent'){ctx.strokeStyle=t.k==='spout'?(t.fire?'#a0441c':'#3f7a2a'):INK;ctx.beginPath();ctx.moveTo(X(t.x),Y(FLOOR)-1);ctx.lineTo(X(t.x),Y(FLOOR)-14);ctx.moveTo(X(t.x)-3,Y(FLOOR)-10);ctx.lineTo(X(t.x),Y(FLOOR)-14);ctx.lineTo(X(t.x)+3,Y(FLOOR)-10);ctx.stroke();}
      else if(t.k==='wind'){for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(X(t.x0+(t.x1-t.x0)*(.2+i*.25)),Y(300+i*30));ctx.quadraticCurveTo(X(t.x0+(t.x1-t.x0)*(.3+i*.25)),Y(290+i*30),X(t.x0+(t.x1-t.x0)*(.38+i*.25)),Y(300+i*30));ctx.stroke();}}
      else if(t.k==='tspike'){ctx.beginPath();for(let x2=t.x;x2<t.x+t.n*20;x2+=10){ctx.lineTo(X(x2),Y(FLOOR));ctx.lineTo(X(x2+5),Y(FLOOR)-5);}ctx.stroke();}
      else if(t.k==='piston'){ctx.strokeRect(X(t.x),Y(250),(t.w||80)*sx,8);}
      else if(t.k==='ballista'||t.k==='jet'){ctx.beginPath();ctx.moveTo(X(t.x),Y(t.y)-6);ctx.lineTo(X(t.x)+t.dir*10,Y(t.y)-6);ctx.stroke();}}
    ctx.globalAlpha=1;
    // 要紧的地方：出口、宝箱、遗物、守钟人、路图匣、篝火和烛叟、首领、灵灯、暗格
    const symbols=new Set(['you']);
    const pin=(k,x,y,force)=>{
      if(x<left||x>right)return;
      const v=force?Math.max(lv(x),1):lv(x);
      if(v){glyph(k,X(x),Y(y),al(v));symbols.add(k==='chestOpen'?'chest':k);}
    };
    if(L.wayfarer)pin('npc',L.wayfarer.x,L.wayfarer.y);if(hasShadeHook())pin('lore',L.shop+155,FLOOR);
    if(L.exit)pin(L.wicks&&run.doorLift<1?'shutGate':'exit',L.exit,FLOOR);
    if(L.seal)pin(enemies.some(e=>e.type==='boss'&&!e.dead)?'shutGate':'exit',L.seal+44,FLOOR);
    if(L.shortcut&&run.shortcut){
      pin('shortcut',L.shortcut.door,FLOOR);
      pin('shortcut',L.shortcut.dest,FLOOR);
    }
    chests.forEach(c=>pin(c.open?'chestOpen':'chest',c.x,c.y,guide));
    const tracked=trackedChest();
    if(tracked&&tracked.x>=left&&tracked.x<=right){
      ctx.strokeStyle='#a64520';ctx.lineWidth=2;ctx.beginPath();ctx.arc(X(tracked.x),Y(tracked.y)-4,10,0,TAU);ctx.stroke();
    }
    if(L.lore&&!flags.lore)pin('lore',L.lore.x,FLOOR);if(L.npc!=null)pin('npc',L.npc,FLOOR);if(L.mapStand!=null)pin('mapStand',L.mapStand,FLOOR);
    if(L.rest){pin('fire',L.fire,FLOOR);pin('shop',L.shop,FLOOR);}if(L.wicks){L.wicks.forEach((wick,i)=>{if(i===run.litWicks)pin('nextWick',wick.x,wick.y);else if(!wick.door)pin(i<run.litWicks?'fire':'lampOff',wick.x,wick.y);});}else if(L.checkpoint!=null)pin('fire',L.checkpoint,FLOOR);
    enemies.forEach(e=>{if(e.type==='boss'&&!e.dead)pin('boss',e.origin+e.w/2,FLOOR);});
    secrets.forEach(s=>{if(s.open)pin('found',s.x,s.y);else if(guide)pin('secret',s.x,s.y-4,true);});
    drawMapBearing(cw,X(p.x+p.w/2),X(L.wicks?.[run.litWicks]?.x??L.exit),Y(FLOOR)+9);
    glyph('you',X(p.x+p.w/2),Y(p.y+p.h));
    ctx.restore();
    const legend=[['you','你'],['nextWick','下一盏'],['exit','出口'],['shutGate','闭门'],['shortcut','捷径'],['boss','首领'],['chest','宝箱'],['npc','人物'],['shop','货摊'],['lore','遗物'],['secret','裂痕'],['found','暗室'],['mapStand','路图匣'],['lampOff','待续'],['fire','钟火']];
    ctx.font='12px "Microsoft YaHei",sans-serif';ctx.textAlign='left';ctx.fillStyle=INK;
    let lx=pad,ly=ch-legH+17;
    for(const [kind,label] of legend){
      if(!symbols.has(kind))continue;
      const width=26+ctx.measureText(label).width;
      if(lx+width>cw-pad){lx=pad;ly+=18;}
      glyph(kind,lx+6,ly);ctx.fillText(label,lx+16,ly);lx+=width;
    }
  }
  // 五关分行绘制，淡线标路线，深色墨迹保留已经走过的路段。
  function drawWorldMap(cw,ch){
    parchment(cw,ch);
    const left=cw<480?96:132,right=cw-26,row=(ch-64)/mainLevels.length;
    for(const [index,level] of mainLevels.entries()){
      const rooms=STAGES.filter(s=>s.levelNo===level.levelNo),width=right-left;
      const total=rooms.reduce((sum,s)=>sum+s.w,0),y=20+(index+.5)*row;
      const current=L.levelNo===level.levelNo&&!L.tutorial;
      if(current){ctx.fillStyle='rgba(64,115,108,.12)';ctx.fillRect(15,y-row*.43,cw-30,row*.86);}
      ctx.fillStyle=current?'#235952':INK;ctx.textAlign='left';ctx.font=(current?'bold ':'')+'13px "Microsoft YaHei",sans-serif';
      ctx.fillText(level.name,24,y+4,left-36);
      ctx.strokeStyle='rgba(71,54,35,.25)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
      let x=left;
      for(const room of rooms){
        const i=STAGES.indexOf(room),w=width*room.w/total,visited=i===stage||!!(run.visited&&run.visited[i]);
        const cells=(run.seen&&run.seen['s'+i])||[],count=Math.ceil(room.w/100);
        ctx.fillStyle=room.arena?'#a46b53':room.rest?'#74855b':'#527e79';
        if(visited){
          for(let j=0;j<count;j++)if(cells[j]||(i===stage&&Math.abs(j*100-p.x)<120))ctx.fillRect(x+w*j/count,y-2,w/count+.5,4);
        }
        if(room.rest||room.arena)glyph(room.rest?'fire':'boss',x+w/2,y-2,visited?1:.4);
        if(i===stage)glyph('you',x+w*clamp((p.x+p.w/2)/room.w,0,1),y+7);
        x+=w;
      }
    }
    ctx.font='12px "Microsoft YaHei",sans-serif';ctx.textAlign='left';ctx.fillStyle=INK;
    for(const [i,kind,label] of [[0,'you','你'],[1,'boss','首领房'],[2,'fire','驿站']]){
      const x=30+i*75;glyph(kind,x,ch-19);ctx.fillText(label,x+12,ch-18);
    }
  }
  // 小地图（参考死亡细胞）：右上角一条，显示身边 ±800 的地形、出口、宝箱和敌人
  function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
  function drawMinimap(){const cv=mmCanvas||(mmCanvas=document.getElementById('minimap'));if(!cv||!cv.getContext)return;const on=settings.minimap!==false&&state==='play'&&!L.tutorial;if(cv.hidden!==!on)cv.hidden=!on;if(!on||cv.clientWidth===0||cv.clientHeight===0)return;
    const d=Math.min(devicePixelRatio||1,2),cw=cv.clientWidth||200,chh=cv.clientHeight||66;if(cv.width!==Math.round(cw*d)||cv.height!==Math.round(chh*d)){cv.width=Math.round(cw*d);cv.height=Math.round(chh*d);}
    const keep=ctx;try{ctx=cv.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,cw,chh);rr(.5,.5,cw-1,chh-1,8);ctx.fillStyle='rgba(10,12,18,.66)';ctx.fill();ctx.strokeStyle='rgba(219,188,135,.5)';ctx.lineWidth=1;ctx.stroke();ctx.save();rr(1,1,cw-2,chh-2,7);ctx.clip();
      const span=1700,x0=p.x+13-span/2,sx=cw/span,X=x=>(x-x0)*sx,sy=(chh-14)/(FLOOR+24-150),Y=y=>7+(Math.max(150,y)-150)*sy,ok=x=>mapLevel(x)>0,inView=a=>a.x+a.w>x0&&a.x<x0+span;
      for(const a of platforms){if(!inView(a)||a.off)continue;const cx=clamp(a.x+a.w/2,x0,x0+span);if(!ok(cx))continue;ctx.globalAlpha=mapLevel(cx)===2?1:.45;if(a.h>100&&!a.solid){const y=Y(a.y);ctx.fillStyle='rgba(217,196,154,.28)';ctx.fillRect(X(a.x),y,a.w*sx,chh);ctx.fillStyle='#d9c49a';ctx.fillRect(X(a.x),y-1,a.w*sx,2);}else if(a.solid){ctx.fillStyle='rgba(217,196,154,.55)';ctx.fillRect(X(a.x),Y(a.y),a.w*sx,Y(a.y+a.h)-Y(a.y));}else{ctx.fillStyle='#d9c49a';ctx.fillRect(X(a.x),Y(a.y)-.5,a.w*sx,1.6);}}
      ctx.globalAlpha=1;const dot=(x,y,c,r)=>{if(x<x0||x>x0+span||!ok(x))return;ctx.fillStyle=c;ctx.beginPath();ctx.arc(X(x),Y(y),r,0,TAU);ctx.fill();};
      if(L.exit)dot(L.exit,FLOOR-10,L.wicks&&run.doorLift<1?'#9c9386':'#8be1ce',3.2);
      chests.forEach(c=>{if(!c.open)dot(c.x,c.y-6,'#ffcf6a',2.6);});
      if(L.mapStand!=null)dot(L.mapStand,FLOOR-8,'#a9cfe8',2.6);
      if(L.npc!=null)dot(L.npc,FLOOR-8,'#8be1ce',2.4);
      if(L.wicks)L.wicks.forEach((w,i)=>{
        if(i===run.litWicks&&w.x>=x0&&w.x<=x0+span&&ok(w.x)){
          const px=X(w.x),py=Y(w.y-28);
          poly([px,py-5,px+4,py,px,py+5,px-4,py],'#ffe19a','#604229',1);
        }else if(!w.door)dot(w.x,w.y-28,i<run.litWicks?wickArt[L.theme][1]:'#9b9290',2.2);
      });
      secrets.forEach(s=>{if(s.open||relics.guide)dot(s.x,s.y-30,s.open?'#e0b860':'rgba(255,214,120,.5)',2.2);});
      if(L.wayfarer)dot(L.wayfarer.x,L.wayfarer.y-8,'#8be1ce',2.4);
      enemies.forEach(e=>{if(!e.dead)dot(e.x+e.w/2,e.y+e.h/2,e.type==='boss'?'#ffb070':'rgba(255,176,112,.85)',e.type==='boss'?3.6:1.8);});
      ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(X(p.x+13),Y(p.y+p.h/2),3,0,TAU);ctx.fill();ctx.strokeStyle='#2fa39b';ctx.lineWidth=1.4;ctx.stroke();ctx.restore();}catch(e){}ctx=keep;}
  // ---- 行囊：背包 / 图鉴 / 传说三页；打开时世界停住 ----
  // 图鉴里的敌人：出手前的动作就是提示，读一读就知道怎么躲
  const FOES=[{id:'guard',name:'狱卒',info:'被抽走魂火的看守，只剩执行命令的躯壳。出刀前会把兵器往后一收，刃口闪一下光。'},{id:'archer',name:'骸骨弓手',info:'会举弓跟瞄你的高低。箭头亮定后就不再跟你转；这时侧移或翻滚，石墙和平台也能挡箭。'},{id:'elite',name:'精英狱卒',info:'被典狱长多分了一盏火的狱卒：头盔长角、披着金边斗篷，个头更大，出手更重。'},
    {id:'flyer',name:'囚灯蛾',info:'被锁进小灯笼的残魂，借破布蛾翼追逐活火。翅膀扬起、身子后仰时就要俯冲——翻滚避开，或等它扑空后上挑。'},
    {id:'shield',name:'持盾狱卒',info:'塔盾挡住正面的横斩和飞刀。它转身很慢：翻滚绕到背后，或者从头顶下劈；连砍的第三下重劈、钟锤都能把盾砸开。盾往后一收，就要连人带盾撞过来。'},
    {id:'caster',name:'守龛引灯者',info:'曾替死者点灯的人，如今把名字缝在胸前、将亡魂锁进杖灯。举灯施法会放出追魂火或灵枪；你靠近时它会化烟闪走。'},
    {id:'bomber',name:'运灰灯仆',info:'焚炉的运灰工，背上的笼灯囚着自己的余火。如今仍在搬运火油与腐水，抡臂后抛出罐子，落地留下危险区域；贴近会让它后退。'},
    {id:'crawler',name:'灯壳爬虫',info:'贴地的空灯壳，里面还蜷着一团不肯熄的火。身子压低时就要扑过来——跳起来就能从它背上过去。碰到任何敌人的身体都会受伤，受伤后有短暂的闪避。'},
    {id:'hanger',name:'吊灯残魂',info:'倒挂在梁上的破灯。你走到正下方，它会先摇两下，再落下来。落地后会自己爬回去。'},
    {id:'lurker',name:'伏灯',info:'贴着墙根的残火。身子压低、眼睛发亮，就要短扑。扑得不远，等它扑空再砍。'},
    {id:'spear',name:'矛卒',info:'瘦高的持矛卒。矛往后一收再刺出，比刀稍远，走得很慢。看它收矛就翻滚。'},
    {id:'lock',name:'守锁兽 · 铜壳',info:'刨地、背上喷出蒸汽，就要冲撞了——撞上墙会晕一会儿，头顶落石。贴身时它人立而起砸地；稍远会甩出锁链。半血后胸口巨锁崩开，会连撞两次。'},
    {id:'brood',name:'溺灯 · 腐潮母巢',info:'灯门一开就要喷腐潮弹，落地留下一滩腐水。沉进水里时，盯着冒出的气泡——它会从你脚下钻出来。触须蜷起是要横扫。半血后放出灯蛾，挥刀能打散。'},
    {id:'standard',name:'无名旗手 · 归骨',info:'收枪后突刺；高举旗帜后插进地里，灵枪会一根接一根从地下冒出；挥旗卷起的风贴地而来，跳过去。半血后会跃起，从你头顶坠下。'},
    {id:'warden',name:'沉钟典狱长',info:'举锤过顶就要砸地，半血后砸地带出冲击波；高举魂灯时魂火会飞出来，砍中魂火能放走它、补回魂火。半血后敲响头上的钟，钟声跳不过，只能翻滚穿过。'}];
  const portraits={},PORTRAIT_FIT={lock:[.38,26,52],brood:[.33,28,54],standard:[.3,24,54],warden:[.3,26,54]};
  function fakeFoe(kind){return{walk:0,seed:0,face:1,rage:false,elite:kind==='elite',kind:kind,move:'',wind:0,wt:1,act:0,at:1,rec:0,rt:1,lift:0,under:0,stun:false,roar:false,dead:false,hp:1,max:1};}
  function portrait(id){if(portraits[id]!=null)return portraits[id];let url='';const keep=ctx;try{const c=document.createElement('canvas');const density=BOSS_SIZE[id]?6:2;c.width=c.height=56*density;ctx=c.getContext('2d');ctx.scale(density,density);const e=fakeFoe(id);
      if(BOSS_SIZE[id]){const f=PORTRAIT_FIT[id];ctx.translate(f[1],f[2]);ctx.scale(f[0],f[0]);drawBossModel(e,BOSS_PAL[id]);}
      else{ctx.translate(28,id==='flyer'?40:52);const s=id==='elite'?.95:id==='flyer'?1.2:1.05;ctx.scale(s,s);if(id==='archer')drawArcher(e,ARCHER,0,-1);else if(id==='flyer')drawFlyer(e,FLYER,0);else if(id==='shield')drawShieldFoe(e,Object.assign({},GUARD,SHIELDP),0,-1);else if(id==='caster')drawCaster(e,CASTER,0,-1);else if(id==='bomber')drawBomber(e,BOMBER,0,-1);else if(id==='crawler')drawCrawler(e,CRAWLER,0,-1);else if(id==='hanger')drawHanger(e,HANGER,0);else if(id==='lurker')drawLurker(e,LURKER,0,-1);else if(id==='spear')drawSpear(e,SPEAR,0,-1);else drawGuard(e,id==='elite'?ELITE:GUARD,0,-1);}url=c.toDataURL();}catch(err){url='';}ctx=keep;portraits[id]=url;return url;}
  const ICONS={bomb:'<path d="M22 14h4l2 5c6 3 9 9 7 15-2 8-19 8-22 0-2-6 1-12 7-15z" fill="#d65b30"/><path d="M22 14v-4h5v4M26 10q1-5 5-5"/><path d="M20 27q4-4 7-5-1 5 3 7-2 5-6 5-5-1-4-7z" fill="#ffd477"/>',knife:'<path d="M8 36 29 12 39 7 35 18 14 39z" fill="#c5dce4"/><path d="m10 31 7 7M12 34l-4 5"/>',frost:'<path d="M14 31q5-5 5-13a5 5 0 0 1 10 0q0 8 5 13z" fill="#85d5ee"/><path d="M21 34q3 5 6 0M24 20v9m-4-7 8 5m0-5-8 5"/>',leech:'<path d="M24 7q-14 8-8 20l8 11 8-11Q38 15 24 7z" fill="#bf668e"/><circle cx="24" cy="22" r="5" fill="#ffe4f3"/>',plate:'<path d="M9 11 24 6 39 11v12q-1 10-15 17Q10 34 9 23z" fill="#91a8b6"/><path d="M24 9v27M13 17l11 4 11-4"/>',feather:'<path d="M10 38Q10 13 38 7 35 34 10 38z" fill="#89d4ba"/><path d="M10 38 31 15M19 28l-1-7m7 1 7 1"/>',magnet:'<path d="M12 10v15a12 12 0 0 0 24 0V10h-8v15a4 4 0 0 1-8 0V10z" fill="#e78a58"/><path d="M12 16h8m8 0h8"/>',tassel:'<path d="M24 6v13m-5-8h10m-9 8h8l4 18-8-5-8 5z" fill="#e4c56b"/><path d="M24 21v10"/>',wind:'<path d="M7 19q18-18 30-4 4 6-4 8m-24 5q12-8 24-3 8 4 1 10M10 35h12" stroke="#b8e4f5" fill="none" stroke-width="3"/>',carving:'<path d="M13 37 31 10l7-3-2 8-18 26z" fill="#c5b695"/>',shade:'<path d="M12 19 24 8l12 11-4 18H16z" fill="#a7dc79"/><path d="M18 26q6-8 12 0-1 7-6 7t-6-7z" fill="#f0ffc1"/>',flag:'<path d="M13 40V7m1 3q10-5 21 1l-4 8 4 8q-12-5-21 1" fill="#bc5262"/>',beads:'<circle cx="24" cy="24" r="14" fill="none" stroke="#d8cfb8" stroke-width="6" stroke-dasharray="2 4"/><path d="M24 38v5m-3-2h6"/>',journal:'<path d="M11 9q7-4 13 1 6-5 13-1v28q-7-4-13 1-6-5-13-1z" fill="#b99059"/><path d="M24 10v28M15 17h5m8 0h5m-18 5h5m8 0h5"/>',blade:'<path d="M11 38 32 9l7-3-3 8-21 28z" fill="#dce7e8"/>',heart:'<path d="M24 38 11 25Q4 14 14 11q6-2 10 5 4-7 10-5 10 3 3 14z" fill="#e88776"/>',flask:'<path d="M20 8h8v7l6 6v16H14V21l6-6z" fill="#92d6ba"/><path d="M19 27h10m-5-5v10"/>',swift:'<path d="M7 16h15M5 23h13M8 30h12M23 36l9-27 7 1-10 28z" fill="#ddd9a2"/>',reach:'<path d="M7 37 32 9l7-3-3 8-25 27z" fill="#c6e9ed"/><path d="M5 14q12-10 25-8" fill="none"/>',dash:'<path d="M9 32q6-19 15-12l10 8-2 7H12z" fill="#99cdd5"/><path d="M6 21h11M4 27h9M9 15h11"/>',vigor:'<path d="M24 6q-5 9-9 14-8 13 9 20 17-7 9-20-4-5-9-14z" fill="#95d6b5"/><path d="M24 19v12m-6-6h12"/>',wick:'<path d="M14 19h20l-3 19H17z" fill="#83cbbb"/><path d="M24 6q-7 7 0 14 7-7 0-14z" fill="#e9ffdc"/>',hunter:'<path d="M24 5 39 13 35 31 24 40 13 31 9 13z" fill="#c4a25f"/><path d="M24 13v19M16 24h16"/>',salvager:'<path d="M13 17h22v22H13z" fill="#bd8f67"/><path d="M18 17v-4q6-7 12 0v4M13 24h22M22 22h4v6h-4z"/>',flame:'<path d="M24 5q-3 10-10 17-8 14 10 19 18-5 10-19-4-7-10-17z" fill="#78d9c8"/><path d="M24 24q-5 5 0 10 6-4 0-10z" fill="#eaffee"/>',spring:'<path d="M9 32q10-2 17-17l8 3-6 11 9 4v5H10z" fill="#a9d8d0"/><path d="m13 18 6-7 6 7M19 11v12" fill="none"/>'};
  function icon(id){return '<svg viewBox="0 0 48 48" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g stroke="#302d35" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+(ICONS[id]||ICONS.blade)+'</g></svg>';}
  function mark(id,off){const u=artURL(id,off);return '<i class="mark'+(off?' q':'')+'">'+(u?'<img alt="" src="'+u+'">':off?'?':icon(id))+'</i>';}
