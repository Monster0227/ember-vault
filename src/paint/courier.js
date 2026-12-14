  function postalFlag(x,y,lit,finish=false){
    const h=finish?126:79,f=Math.sin(time*4+x*.1)*5;
    line([x,y,x,y-h],5,'#50362d',OL);line([x-1,y-3,x-1,y-h],1.4,'#eac48a');
    const c=finish?'#df7042':lit?'#3abb98':'#437769';
    poly([x+1,y-h+5,x+28,y-h+6+f*.42,x+61,y-h+f,x+48,y-h+17+f,x+60,y-h+29+f,x+28,y-h+33+f*.42,x+1,y-h+32],c,'#153d46',1.6);
    poly([x+11,y-h+11,x+29,y-h+19,x+11,y-h+26,x+17,y-h+19],'#f9edb9');
    circle(x,y-h-2,5,lit?'#fcfbbd':'#b8bd96',OL,1.1);if(lit)bloom(x,y-h,26,'#c2ffbd',.56);
  }
  function drawPost(){
    ctx.setTransform(scale,0,0,scale,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.imageSmoothingEnabled=true;
    const pct=clamp(cam/(WORLD-W||1),0,1);
    const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#2d456c');sky.addColorStop(.68,'#e5ac76');sky.addColorStop(1,'#7a98a9');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const art=['ramparts','tower','dawn-valley'];
    for(let i=0;i<3;i++){
      const fade=i?clamp((p.x-L.stops[i*2].x+295)/590,0,1):1;
      if(!fade)continue;
      const pic=scenePainting(art[i]);if(!pic)continue;
      ctx.save();ctx.globalAlpha=fade;paintBackdrop(pic,-6,H+12,.13+pct*.73,1.15);ctx.restore();
    }
    ctx.fillStyle='rgba(12,28,49,.18)';ctx.fillRect(0,0,W,H);
    // Far viaduct and windmills recede independently of the landing surfaces.
    ctx.save();ctx.translate(-cam*.23,0);ctx.globalAlpha=.55;
    for(let x=0;x<WORLD*.25+W;x+=360){
      if(x<cam*.23-400||x>cam*.23+W+150)continue;
      const y=H*.59+Math.sin(x*.03)*37;
      box(x-25,y,50,H,'#152539');box(x-31,y-12,62,14,'#213445');
      ctx.beginPath();ctx.moveTo(x+26,y+115);ctx.bezierCurveTo(x+30,y-19,x+330,y-19,x+335,y+115);ctx.strokeStyle='#1a2a39';ctx.lineWidth=17;ctx.stroke();
      if(x%720===0){
        poly([x-13,y,x-6,y-117,x+6,y-117,x+13,y],'#203042');
        ctx.save();ctx.translate(x,y-107);ctx.rotate(time*.32+x*.05);for(let j=0;j<4;j++){ctx.rotate(Math.PI/2);line([0,0,0,-87],3,'#1c2531');poly([0,-21,14,-29,19,-84,0,-84],'#d5be8b','#463e3a',1.3);}circle(0,0,7,'#dfb871',OL,2);ctx.restore();
      }
    }
    ctx.restore();
    const mist=ctx.createLinearGradient(0,H*.55,0,H);mist.addColorStop(0,'rgba(105,129,160,0)');mist.addColorStop(.7,'rgba(104,143,165,.55)');mist.addColorStop(1,'rgba(22,38,60,.85)');ctx.fillStyle=mist;ctx.fillRect(0,H*.55,W,H*.45);
    if(!lowFx)for(let i=0;i<20;i++){
      const xx=((i*281+time*92-cam*.45)%(W+130)+W+130)%(W+130)-60;
      const yy=(i*131%H)+Math.sin(time+i)*7;line([xx,yy,xx+12+i%7*6,yy-2],1,'rgba(255,236,191,.35)');
    }
    ctx.save();ctx.translate(-cam,-viewY);
    for(const a of platforms){
      if(a.off||a.x+a.w<cam-100||a.x>cam+W+80)continue;
      const x=a.x,y=a.y,w=a.w;
      const timber=a.cr?'#bd6350':a.mv?'#5098b1':'#b99268',light=a.cr?'#ffae73':a.mv?'#91edff':'#f8e1a6';
      if(a.groundBlock){
        box(x,y+5,w,Math.max(180,H),'#202c39');for(let j=30;j<w;j+=90){box(x+j,y+17,54,135,'#111b2b');box(x+j-4,y+8,62,8,'#6c6259');}
      }else if(a.mv){
        for(const xx of [x+16,x+w-16]){line([xx,y,xx,viewY-10],2,'#423c42');circle(xx,y-5,5,light,OL,1.3);}
        poly([x+w*.5-18,y+20,x+w*.5,y+35,x+w*.5+18,y+20],'#436b7a',OL,1.5);circle(x+w/2,y+24,4,'#adfbff');
      }else{
        for(const xx of [x+11,x+w-11]){const s=xx<x+w/2?1:-1;poly([xx,y+13,xx+s*32,y+14,xx+s*5,y+40],'#5a4640',OL,1.3);}
      }
      box(x,y,w,18,'#302835');box(x+1,y+2,w-2,11,timber);box(x,y,w,3,light);
      for(let j=12;j<w-3;j+=23){line([x+j,y+3,x+j-2,y+13],1.5,'#70504a');circle(x+j+4,y+7,1.35,'#40383b');}
      if(a.cr){for(let j=8;j<w-3;j+=28)line([x+j,y,x+j+4,y+7,x+j-2,y+13],2,OL);if(a.cr.st)box(x,y+13,w*clamp(a.cr.t*2,0,1),4,'#ffc282');}
      else for(const dx of [5,w-10]){box(x+dx,y-3,6,21,'#4b4341');box(x+dx+1,y-4,4,4,light);}
    }
    for(const s of L.seals)if(!s.pl.off&&s.pl.x>cam-150&&s.pl.x<cam+W)stamp(s.pl.x+s.w/2,s.pl.y-42,s.claimed);
    for(const a of L.stops)if(a.x>cam-100&&a.x<cam+W)postalFlag(a.x-38,a.y,a.x<=relay.stop.x);
    postalFlag(L.exit,FLOOR,true,true);text('终点 · 投递',L.exit,FLOOR-144,18,'#fff4d5','center',true);
    drawHero();drawParticles();drawFloats();drawChunks();ctx.restore();
    if(relay.timer>0){ctx.fillStyle='rgba(255,237,185,'+(relay.timer*.5)+')';ctx.fillRect(0,0,W,H);}
  }
