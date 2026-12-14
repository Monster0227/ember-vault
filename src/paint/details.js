  function drawSecrets(){for(const s of secrets){if(s.x<cam-90||s.x>cam+W+90)continue;const x=s.x,y=s.y,j=s.shake>0?Math.sin(time*80)*2.2*s.shake/.25:0;
      if(s.open){ctx.fillStyle='#07080b';ctx.beginPath();ctx.moveTo(x-26,y);ctx.lineTo(x-26,y-56);ctx.arc(x,y-56,26,Math.PI,0);ctx.lineTo(x+26,y);ctx.closePath();ctx.fill();ctx.strokeStyle=T.pilC[1];ctx.lineWidth=3;ctx.stroke();if(s.t<1){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(1-s.t)*.6;ctx.fillStyle='#ffe2a8';ctx.fill();ctx.restore();}
        box(x-21,y-5,39,3,'#665748');box(x-16,y-9,30,2,'#514b41');
        line([x+13,y-59,x+13,y-43],1.4,'#877252');drawArt('fire',x+13,y-43,13,.8);
        [[-18,7],[14,6],[-3,5]].forEach(q=>poly([x+q[0]-q[1],y,x+q[0],y-q[1]*1.3,x+q[0]+q[1],y],T.stone[0],OL,1));drawVaultLintel(s);continue;}
      ctx.save();ctx.translate(j,0);for(let r=0;r<6;r++)for(let c=0;c<4;c++){const bx=x-30+c*20-(r%2?10:0),by=y-84+r*14;const x0=Math.max(bx,x-30),x1=Math.min(bx+19,x+30);if(x1-x0<3)continue;box(x0+1,by+1,x1-x0-1,12,(r+c)%3===0?T.wall[2]:T.wall[1]);}
      ctx.strokeStyle='rgba(8,6,4,.6)';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(x-5,y-82);ctx.lineTo(x-1,y-62);ctx.lineTo(x-9,y-45);ctx.lineTo(x-1,y-27);ctx.lineTo(x-5,y-5);ctx.moveTo(x-1,y-62);ctx.lineTo(x+9,y-54);ctx.stroke();
      if(s.hp<3){ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(x+12,y-74);ctx.lineTo(x+3,y-52);ctx.lineTo(x+15,y-31);ctx.lineTo(x+6,y-12);ctx.stroke();}
      if(s.hp<2){ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(x-22,y-70);ctx.lineTo(x-11,y-49);ctx.lineTo(x-24,y-24);ctx.moveTo(x-11,y-49);ctx.lineTo(x+3,y-52);ctx.stroke();}
      drawVaultLintel(s);ctx.restore();if(relics.guide){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.16+.09*Math.sin(time*3);ctx.fillStyle='#ffd27a';ctx.fillRect(x-30,y-84,60,84);ctx.restore();addLight(x-cam,y-42,60,'#ffd27a',.18);}}}
  // 天气：每个区域自己的空气——监牢落灰和水滴、下水道孢子和水滴、城墙落叶、墓窟游魂、钟楼火星、焚炉余烬、驿站萤火
  let wx=[],wxTheme='',wxT=0,wxCam=0;
  function drawWeather(){const th=L.rest?'rest':L.theme;if(th!==wxTheme||wx.length===0){wxTheme=th;wx=[];const n=lowFx?16:40;for(let i=0;i<n;i++)wx.push({x:Math.random()*W,y:viewY+Math.random()*H,s:Math.random(),ph:Math.random()*TAU,k:Math.random()});}
    const dt=clamp(time-wxT,0,.05),dc=cam-wxCam;wxT=time;wxCam=cam;const top=viewY-10,bot=Math.min(viewY+H,FLOOR+40);
    for(const q of wx){let vx=0,vy=0,col='',size=1.4,glowy=false;
      if(th==='prison'){if(q.k<.15){vy=520;col='rgba(170,210,230,.55)';}else{vy=12+q.s*14;vx=Math.sin(time*.7+q.ph)*6;col='rgba(200,212,220,.32)';}}
      else if(th==='sewers'){if(q.k<.18){vy=480;col='rgba(160,230,140,.5)';}else{vy=-8-q.s*10;vx=Math.sin(time+q.ph)*8;col='rgba(170,240,140,.4)';size=1.8;glowy=true;}}
      else if(th==='ramparts'){vx=-40-q.s*60;vy=16+Math.sin(time*2+q.ph)*18;col=q.k<.5?'#d88a4a':'#b8604a';size=2.6;}
      else if(th==='ossuary'){vx=Math.sin(time*.6+q.ph)*14;vy=-6-q.s*8;col=q.k<.3?'rgba(214,170,255,.75)':'rgba(190,180,200,.3)';size=q.k<.3?2:1.3;glowy=q.k<.3;}
      else if(th==='tower'||th==='furnace'){vx=Math.sin(time*1.3+q.ph)*10;vy=-30-q.s*40;col=q.k<.5?'rgba(255,170,80,.8)':'rgba(255,214,140,.6)';size=1.5;glowy=true;}
      else{vx=Math.sin(time*.9+q.ph)*10;vy=Math.cos(time*.7+q.ph)*8;col='rgba(220,255,140,'+(.3+.5*Math.max(0,Math.sin(time*3+q.ph))).toFixed(2)+')';size=2;glowy=true;}
      q.x+=vx*dt-dc*(.5+q.s*.7);q.y+=vy*dt;if(q.x<-20)q.x+=W+40;if(q.x>W+20)q.x-=W+40;if(q.y>bot){q.y=top;q.x=Math.random()*W;}if(q.y<top){q.y=bot;q.x=Math.random()*W;}
      ctx.globalAlpha=1;if(glowy){ctx.globalCompositeOperation='lighter';ctx.fillStyle=col;ctx.beginPath();ctx.arc(q.x,q.y,size*2.4,0,TAU);ctx.globalAlpha=.25;ctx.fill();ctx.globalAlpha=1;ctx.beginPath();ctx.arc(q.x,q.y,size,0,TAU);ctx.fill();ctx.globalCompositeOperation='source-over';}
      else if(vy>300){ctx.strokeStyle=col;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x,q.y-10);ctx.stroke();}
      else if(th==='ramparts'){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(time*4+q.ph);ctx.fillStyle=col;ctx.fillRect(-size,-size*.45,size*2,size*.9);ctx.restore();}
      else{ctx.fillStyle=col;ctx.fillRect(q.x,q.y,size,size);}}ctx.globalAlpha=1;}
  // 调色：每个区域盖一层柔光（监牢偏冷蓝、下水道偏绿、城墙偏暖橙、墓窟偏紫、钟楼偏琥珀）
  const GRADE={prison:'#4f6f95',sewers:'#4f8a52',ramparts:'#ff9a5a',ossuary:'#7a54a8',tower:'#c4783a',furnace:'#c8602a',rest:'#c88a4a'};
  function drawGrade(){if(lowFx)return;const c=GRADE[L.rest?'rest':L.theme];if(!c)return;ctx.save();ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.2;ctx.fillStyle=c;ctx.fillRect(0,0,W,H);ctx.restore();}
  // Roadside characters use the same head, clothing and tool animation in the world and the dialogue portrait.
