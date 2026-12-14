  const SCENES={
    bell:quayWide,
    procession:quayCrossing,
    warden(t){storyInterior('tower',[[0,'#293341'],[.44,'#645654'],[1,'#211c23']],'rgba(21,19,28,.38)');
      // From inside the timber frame, the same wheel is visible beside the bell.
      for(let k=-2;k<=2;k++){const x=k*336;
        poly([x-14,-400,x+10,-400,x+17,185,x-16,184],'#372e32');
        line([x+10,-182,x+120,-306,x+201,-316],9,'#69564b');
        line([x-9,-107,x-10,145],2,'#715c50');}
      poly([-950,133,950,148,950,420,-950,420],lg(0,140,0,400,'#52413a','#211b22'));
      for(let i=-5;i<=5;i++)line([i*105,141,i*182,340],1.5,'#73594b');
      ctx.save();ctx.translate(-150,-180);
      shape(()=>ctx.ellipse(96,0,24,72,0,0,TAU),null,'#755c47',9);
      shape(()=>ctx.ellipse(96,0,24,72,0,0,TAU),null,'#b59c79',1.4);
      for(let i=0;i<6;i++){const a=i*Math.PI/3;line([96,0,96+Math.cos(a)*22,Math.sin(a)*68],3,'#937654');}
      line([120,-3,123,185,127,318],3,'#a58b6c');
      line([-186,-9,151,-9],14,'#51392e');line([-185,-15,150,-15],2,'#b08b62');
      for(const x of [-17,17]){shape(()=>{ctx.moveTo(x-8,5);ctx.lineTo(x-8,-10);ctx.quadraticCurveTo(x,-22,x+8,-10);ctx.lineTo(x+8,5);},null,'#b29572',5);}
      for(const x of [-63,49]){box(x,-24,12,26,'#514e4e');circle(x+6,-11,3.1,'#b29a79');}
      oval(0,221,95,12,'#2e2528');line([1,199,3,239],7,'#695444');circle(3,240,10,'#a98762');
      bigBell('#584436','#bd9463');
      for(const [y,w] of [[36,50],[58,55],[204,90],[219,97]]){
        shape(()=>{ctx.moveTo(-w,y);ctx.quadraticCurveTo(0,y+7,w,y);},null,y>200?'#e1b77b':'#a98660',y>200?3:2);
      }
      poly([-10,106,0,92,10,106,0,120],'#96734d','#d6af75',1.8);
      shape(()=>{ctx.moveTo(-99,228);ctx.quadraticCurveTo(-5,242,99,228);},null,'#72563e',6);
      // The locking chain pins the clapper to a staple on the right post.
      for(let i=0;i<16;i++){const u=i/15;link(3+145*u,240-32*u+15*Math.sin(u*Math.PI),i%2?.30:1.9,'#a4a7a1',4.7);}
      circle(150,206,8,'#584c42','#97806a',2);ctx.save();ctx.translate(56,250);padlock(LOCK,false,1.35);ctx.restore();ctx.restore();
      storySpirit('warden',270,192,3.6,-1,t);const lx=270-27*3.6,ly=192-15*3.6;bloom(lx,ly,110,'#8be1ce',.55);
      for(let i=0;i<7;i++){const u=(t*.18+i/7)%1,x=-480+u*(lx+480),y=-40+u*(ly+40)-Math.sin(u*Math.PI)*110+Math.sin(time*3+i)*10;soulAt(x,y,1-u*.4,Math.min(1,u*4)*(1-u*.6));}},
    furnace:furnaceFall,
    chute:drawAshSlide,
    // 灰烬里，那团火又跳动起来
    ember(t){stageIn();stageFill([[0,'#030305'],[1,'#0b0a0c']]);const g=Math.min(1,t/5),pulse=.6+.4*Math.sin(time*3);
      shape(()=>{ctx.moveTo(-460,330);ctx.quadraticCurveTo(-220,130,0,118);ctx.quadraticCurveTo(240,130,460,330);ctx.closePath();},lg(0,118,0,330,'#3a3634','#1a1818'));{const r=rng(911);for(let i=0;i<90;i++){const x=-360+r()*720,y=130+r()*180,s=1+r()*2.4;if(y>128+Math.abs(x)*.5)circle(x,y,s,'rgba(120,112,104,.6)');}}
      bloom(0,110,90+160*g,'#ff9a3a',(.35+.4*g)*pulse);fl(0,122,.6+.9*g*pulse,['#c8401a','#ffb347','#fff1c2']);
      for(let i=0;i<14;i++){const u=(time*.22+i*.071)%1;circle(Math.sin(i*2.3+time)*30*u,110-u*320,1.2+u*1.4,'rgba(255,190,110,'+(g*(1-u)).toFixed(2)+')');}},
    // Ash still falls from the same chute. The second pulse wakes the bearer beneath the bell window.
    awaken(t){
      ashRoomPlate('awaken',t);
      ashVaultAir(t);
      drawAshAwakening(t);
    },
    // 结局一：钟响了。巨钟摆起来，金色的钟声一圈圈荡开；地上是典狱长碎掉的灯
    ring(t){storyInterior('tower',[[0,'#1a1008'],[.6,'#3a2412'],[1,'#1a1008']],'rgba(39,33,35,.18)');
      tollingBell(t);
      // The broken keeper's lantern rests on the gallery sill.
      poly([-1100,237,-246,183,-177,194,-1100,278],lg(0,180,0,246,'#74583b','#3c322b','#211e20'));
      line([-1000,236,-246,184,-180,194],1.8,'#9d8056');
      ctx.save();ctx.translate(-317,172);ctx.rotate(-.51);
      poly([-27,-22,1,-32,26,-21,24,16,-3,26,-27,14],lg(-22,-15,24,13,'#536460','#252f31','#493b2f'),'#332f2b',2);
      poly([-21,-17,-4,-22,-4,17,-19,12],'#536864');
      poly([1,-22,19,-17,18,11,1,17],'#384948');
      line([-25,-20,-3,-27,24,-19,23,15,-3,24,-25,14,-25,-19],3,'#a08352','#453a2e');
      line([-3,-25,-3,23],3,'#957344');line([8,-20,3,-9,11,-1,5,7],1.6,'#b7c7b5');
      poly([-29,-20,-22,-34,-4,-41,16,-33,28,-20,0,-27],'#785b3f','#493c31',1.5);
      shape(()=>ctx.arc(-4,-41,6,Math.PI,TAU),null,'#b29769',2.2);
      bloom(-6,-10,30,'#95cbbb',.18+.05*Math.sin(t*2.4));ctx.restore();
      poly([-287,187,-271,182,-281,189],'#78928b');poly([-278,191,-267,187,-263,190],'#a5aaa0');
      for(let i=0;i<10;i++){const u=(time*.15+i*.1)%1;soulAt(-330+Math.sin(i*1.7+time)*60*u,150-u*520,1,1-u);}},
    // 阿苓的两点火在河心会合。岸边的信号把她引向驿站。
    rise(t){
      storyInterior('quay',[[0,'#f4b878'],[.25,'#8a5a78'],[.6,'#2a2a48'],[1,'#10142a']],'rgba(18,23,48,.38)');
      const r=rng(4242);
      for(let i=0;i<25;i++){
        const sp=.05+r()*.04,ph=r(),x0=-580+r()*1160,sz=.7+r()*.7,u=(time*sp+ph)%1;
        soulAt(x0+Math.sin(t+i)*20,325-u*680,sz,Math.sin(u*Math.PI)*.74);
      }
      const room=tall?254:390,join=pageMotion(1,1,t,1.52),turn=pageMotion(1,1,t,2.6,1.73);
      const x=-56+(room+56)*turn,y=-42+(1-join)*133-85*Math.sin(turn*Math.PI)+55*turn;
      const pulse=Math.max(0,lanternSignal(t-1.42));
      const fire=(x,y,scale)=>{
        bloom(x,y,82*scale,'#8af5c2',.69);
        fl(x,y+14*scale,1.16*scale,['#338e69','#9be9a1','#faffd4']);
      };
      bloom(room,12,34+50*pulse,'#ffeeb0',.38+.48*pulse);fl(room,22,.42+.45*pulse);
      for(let j=0;j<18;j++){
        const k=j/18,u=pageMotion(1,1,t-.62*k,2.6,1.73);
        const px=-56+(room+56)*u,py=-42-85*Math.sin(u*Math.PI)+55*u+4*Math.sin(j*3+t*6);
        if(u>0&&u<1)circle(px,py,2.2-k,rgba('#eaffc4',(1-k)*.8));
      }
      if(join<1)fire(x+187*(1-join),y-66*(1-join),.86);
      fire(x-178*(1-join),y,.82+.48*join-.78*turn);
    },
    // 同一扇暖窗。两只碗、两下灯影，停在父女相认的这一拍。
    merchant(t){
      storyInterior('rest',[[0,'#1c1410'],[.7,'#2a1c12'],[1,'#120c08']],'rgba(35,16,11,.23)');
      const returned=!!run.found?.shadeHome;
      ctx.translate(0,-67);ctx.scale(1.14,1.14);
      footShadow(-143,179,122,.32);footShadow(134,178,83,.44);
      ctx.save();ctx.translate(-200,176);ctx.scale(1.62,1.62);
      line([-26,0,22,-14],5,'#5a3d27',OL);line([26,0,-22,-14],5,'#6a4a2f',OL);
      fl(0,-6,1.9);fl(-8,-4,1.2);fl(8,-4,1.3);ctx.restore();
      bloom(-200,149,204,'#ffa040',.55+.04*Math.sin(time*9));
      const here=pageMotion(1,1,t,1.75,1.55);
      if(here>0){
        bloom(-127,96,98,'#96f6b1',.26*here);
        ctx.save();ctx.globalAlpha=here*.84;storySpirit('child',-131,169,1.96,1,t,null,true,lanternSignal(t-2.75));ctx.restore();
      }
      ctx.save();ctx.translate(130,176);ctx.scale(-2.3,2.3);merchantModel(time,returned?undefined:t);ctx.restore();
      box(-35,152,86,7,'#6a4a33');box(-28,159,7,17,'#513927');box(36,159,7,17,'#513927');
      line([-35,152,51,152],1.4,'#db9654');
      for(const x of [-10,25]){
        drawArt('soup',x,141,28);
        for(let i=0;i<5;i++){
          const u=(t*.43+i*.2)%1;const xx=x+Math.sin(t*1.8+i)*3;
          circle(xx,135-u*33,1+u*4,rgba('#ffe6c4',.22*(1-u)));
        }
      }
      const landing=clamp(t/1.35,0,1),distance=(1-landing)*(1-landing);
      if(returned)drawShadeHook(-59,176,2.15,t,clamp((t-1.0)/.35,0,1));
      const gx=(returned?-59+13*2.15:130-30*2.3)-235*distance+lanternSignal(t-1.35)*(returned?4:15);
      const gy=176-(returned?29*2.15:70*2.3)-95*distance;
      bloom(gx,gy,70,'#9be36a',.48);if(landing<1)fl(gx,gy+8,.55,['#3f9a3a','#9be36a','#eaffc8']);
    },
    // 黎明只搭一次。镜头沿桥移至钟楼，字幕和结算沿用同一个时间轴。
    dawn(t){
      const page=talk?.lines===TALK.ending?talk.i:7,age=talk?.faceAge??t;
      const light=.12+.25*pageMotion(page,5,age,3)+.63*pageMotion(page,6,age,2.2);
      const reveal=homecoming?.report==null?0:pageMotion(1,1,time-homecoming.report,1.12);
      const short=!tall&&coarse(),settled=pageMotion(1,1,t,9);
      const valley=scenePainting('dawn-valley'),lift=tall?H*.21*reveal:0;
      if(valley)paintBackdrop(valley,-lift,H+lift,.47+.035*settled+.09*reveal,1.075-.052*settled);
      else box(0,0,W,H,lg(0,0,0,H,'#535e70','#ecb482','#51656a'));
      box(0,0,W,H,rgba('#1a233c',.48*(1-light)));
      bloom(W*(tall?.23:.18),H*.17,H*.36,'#ffcc88',.29*light);
      const tx=W*(tall?.824-.14*pageMotion(page,5,age,4.2)-.106*reveal:.744-.37*reveal);
      const ty=H*(tall?.442-.205*reveal:short?.411:.47);
      const s=(tall?Math.min(W/735,H/1120):H/(short?758:675))*(1+.026*(1-settled));
      ctx.translate(tx,ty);ctx.scale(s,s);ctx.translate(-226,0);
      const leftBound=226-W*(tall?.824:.744)/s,rightBound=226+(W-tx)/s;
      const doorway=drawDawnBridge(page,age,t,leftBound);
      if(doorway){
        const u=pageMotion(page,4,age,4.5,.25),reach=pageMotion(page,5,age,1.15);
        const x=203+(doorway.x-203)*u,y=-54+u*(doorway.y+54)-105*Math.sin(u*Math.PI);
        if(reach<1){
          const size=(1-reach)*(1.6+.21*Math.sin(t*4));
          bloom(x,y,36*size,'#ffe7ad',.48);fl(x,y+6*size,.45*size);
        }
      }
      const bank=scenePainting('dawn-bank'),tower=scenePainting('quay-belfry'),towerH=492,towerW=tower?towerH*tower.naturalWidth/tower.naturalHeight:246;
      const towerX=226-towerW*.5,towerY=-244;
      if(bank){
        const bankW=Math.max(658,(W/s*(tall?.43:.256)+36)/.56),bankH=bankW*bank.naturalHeight/bank.naturalWidth;
        const bx=226-bankW*.44,by=towerY+towerH-bankH*.534;
        ctx.imageSmoothingEnabled=true;
        // The tree line continues off screen as the camera tracks to the east.
        if(bx+bankW<rightBound+2){
          ctx.save();ctx.translate(bx+bankW-1,by);ctx.scale(-1,1);
          ctx.drawImage(bank,-Math.max(bankW,(rightBound-bx-bankW+4)*2),0,Math.max(bankW,(rightBound-bx-bankW+4)*2),bankH);
          ctx.restore();
        }
        ctx.drawImage(bank,bx,by,bankW,bankH);
        footShadow(225,towerY+towerH-2,102,.26);
      }

      if(tower){ctx.imageSmoothingEnabled=true;ctx.drawImage(tower,towerX,towerY,towerW,towerH);}
      else{towerSil(226,-250,1.03,'#49444a',.7);}
      const sw=Math.sin(time*2.4),pal=heroPal();
      ctx.save();ctx.translate(231,-14);ctx.scale(.74,.74);ctx.translate(-240,30);
      ribbon(252,-76,290,-90+sw*9,326,-78+sw*15,11,3.4,pal.scarf,OL,12);
      // As the last echo fades, the torn standard turns its embroidered door toward the city.
      ctx.save();ctx.translate(252,-75);ctx.rotate(-.19+sw*.075);
      const turn=clamp((t-.28)/1.25,0,1),fold=Math.cos(turn*Math.PI);
      ctx.scale(1,.18+.82*Math.abs(fold));
      poly([0,-2,23,-6,51,-8+sw*2,45,0,51,9+sw*2,21,10,0,2],fold>0?'#684558':'#945267','#463044',1.6);
      if(fold<0)stitchHouse(33,0,1.18,'#e2b162');
      ctx.restore();ghostAt(240,-30,2.2,-1,pal,true);ctx.restore();
      // The near balustrade sits in front of the bearer's hem.
      if(tower){const y=Math.floor(tower.naturalHeight*.453);
        ctx.drawImage(tower,0,y,tower.naturalWidth,tower.naturalHeight-y,towerX,towerY+towerH*y/tower.naturalHeight,towerW,towerH*(1-y/tower.naturalHeight));}

    },
    cells(t){staged(t,{sky:[[0,'#071018'],[.55,'#163044'],[1,'#0c161e']],wall:'#121c26',floor:'#1c2c36',glow:'#9fd4ff',keeper:true,child:true,mote:'#d5e8f4',flame:['#2f6a88','#9fd4ff','#f4fbff']});},
    well(t){staged(t,{sky:[[0,'#070b10'],[.6,'#121820'],[1,'#070b10']],wall:'#10161c',floor:'#182026',glow:'#d7e4ee',keeper:true,dip:110,mote:'#e4eef4',flame:['#4a5a64','#d7e4ee','#ffffff']});for(let i=0;i<3;i++){ctx.strokeStyle='rgba(190,200,210,.45)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(-40+i*90,-150+Math.sin(time+i)*6,28+i*4,0,TAU);ctx.stroke();}},
    chapel(t){staged(t,{sky:[[0,'#1a100c'],[.6,'#3a2418'],[1,'#140e0c']],wall:'#2a1c16',floor:'#3a2a20',glow:'#ffb060',keeper:true,mote:'#ffd7a8'});},
    cistern(t){if(talk?.lines===CHAPTERS[1].story)return chapterApproach('sewers',t);
      staged(t,{sky:[[0,'#06110c'],[.6,'#123024'],[1,'#07140e']],wall:'#102018',floor:'#163028',glow:'#9be36a',water:'rgba(170,240,140,.7)',mote:'#dff8c8',flame:['#2f6a32','#9be36a','#f4ffe8'],dip:150});},
    nest(t){staged(t,{sky:[[0,'#07140c'],[1,'#102418']],wall:'#143022',floor:'#1c3828',glow:'#b6f08a',water:'rgba(180,255,150,.55)',mote:'#eaffc8',flame:['#3f7a32','#c8f08a','#f4ffe4']});},
    wall(t){if(talk?.lines===CHAPTERS[2].story)return chapterApproach('ramparts',t);
      staged(t,{sky:[[0,'#2a1840'],[.35,'#c86858'],[.7,'#ffc48a'],[1,'#ffd9a0']],wall:'#3a2844',floor:'#4a3848',glow:'#ffb070',mote:'#ffe0c0',face:-1});},
    crypt(t){if(talk?.lines===CHAPTERS[2].story)return chapterApproach('ossuary',t);
      staged(t,{sky:[[0,'#100818'],[.6,'#241430'],[1,'#0c0812']],wall:'#1c1424',floor:'#2a2030',glow:'#d8b3ff',mote:'#f0e0ff',flame:['#5a3a78','#d8b3ff','#f8f0ff']});},
    gate(t){staged(t,{sky:[[0,'#241428'],[.4,'#a85048'],[1,'#ffd0a0']],wall:'#342430',floor:'#403038',glow:'#ffc080',mote:'#ffe4c4'});},
    banner(t){staged(t,{sky:[[0,'#1a1028'],[.5,'#4a2858'],[1,'#120c18']],wall:'#241830',floor:'#2c2038',glow:'#e0c0ff',mote:'#f4e8ff',flame:['#6a4078','#e0c0ff','#fff8ff']});},
    beast(t){staged(t,{sky:[[0,'#101820'],[.6,'#243848'],[1,'#101820']],wall:'#182430',floor:'#243440',glow:'#e2ad6b',keeper:true,mote:'#f0d8b0',flame:['#8a5a28','#e2ad6b','#fff0d0']});},
    spire(t){if(talk?.lines===CHAPTERS[3].story)return chapterApproach('tower',t);
      staged(t,{sky:[[0,'#140c0a'],[.55,'#3a2018'],[1,'#120c0a']],wall:'#2a1814',floor:'#3a241c',glow:'#ffb060',warden:true,mote:'#ffd8b0'});towerSil(0,-280,.8,'#1a100e',.6);}};
