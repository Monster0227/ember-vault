  const SOUL_FOE={prison:{cloth:'#344b5b',dark:'#182733',metal:'#a2b5bb',fire:'#9be5df'},sewers:{cloth:'#40594c',dark:'#1c3432',metal:'#91ad8a',fire:'#c0ed9b'},ramparts:{cloth:'#8b4854',dark:'#382536',metal:'#c9b998',fire:'#ffdb9d'},ossuary:{cloth:'#665274',dark:'#2e263c',metal:'#c7bccd',fire:'#dec0ff'},tower:{cloth:'#796044',dark:'#342b29',metal:'#d8b87a',fire:'#ffcf80'}};
  function foeStyle(e){return SOUL_FOE[e.biome||L.theme]||SOUL_FOE.prison;}
  function captiveFace(x,y,S,flash){ctx.save();ctx.translate(x,y);shape(()=>{ctx.moveTo(-5,5);ctx.quadraticCurveTo(-8,-6,0,-7);ctx.quadraticCurveTo(8,-6,6,4);ctx.lineTo(3,3);ctx.lineTo(1,6);ctx.lineTo(-2,3);ctx.closePath();},flash?'#fff':S.fire,OL,1);oval(0,-1,1,2,'#14262c');oval(3.6,-1,1,2,'#14262c');ctx.restore();}
  function soulCage(x,y,S,flash){ctx.save();ctx.translate(x,y);shape(()=>{ctx.moveTo(-6,6);ctx.lineTo(-6,-5);ctx.quadraticCurveTo(0,-10,6,-5);ctx.lineTo(6,6);ctx.closePath();},flash?'#fff':S.dark,OL,1.3);captiveFace(0,0,S,flash);line([-6,6,6,6],2,S.metal);line([-3,-6,-3,5],1,S.metal);line([3,-6,3,5],1,S.metal);circle(0,-10,2,null,S.metal,1);ctx.restore();}
  function drawStoryGuard(e,P,w,sw,theme){const k=theme||e.biome||L.theme,S=SOUL_FOE[k]||SOUL_FOE.prison,flash=e.flash>0,ice=e.frozen>0,C=flash?'#fff':ice?'#a8dfff':S.cloth,D=flash?'#fff':ice?'#658da6':S.dark,M=flash?'#fff':ice?'#d5f5ff':S.metal,t=time*2+(e.seed||0),walk=Math.sin(e.walk||0),strike=sw>=0?Math.sin(Math.min(1,sw*2)*Math.PI):0;
    ctx.save();ctx.translate(0,Math.sin(t)*.7);ctx.rotate(-w*.16+strike*.12);
    if(k==='ramparts'){line([-7,-35,-12,-55],1.6,M);poly([-12,-54,-27,-50,-22,-43,-29,-37,-10,-42],C,OL,1.2);line([-22,-49,-15,-46],.7,M);}
    if(k==='sewers'){shape(()=>{ctx.moveTo(-12,-35);ctx.quadraticCurveTo(-22,-18,-13,-7);ctx.lineTo(-7,-30);ctx.closePath();},D,OL,1.5);for(let i=0;i<3;i++)line([-15+i*3,-29,-18+i*3+Math.sin(t+i)*2,-13+i*2],1.2,C);}
    line([-4,-14,-6+walk*3,-5,-7+walk*3,0],3.7,D,OL);line([4,-14,5-walk*3,-5,7-walk*3,0],4,C,OL);boot(-7+walk*3,0,M);boot(7-walk*3,0,M);
    shape(()=>{ctx.moveTo(-9,-36);ctx.quadraticCurveTo(-14,-24,-13,-9);ctx.lineTo(-6,-12);ctx.lineTo(-2,-7);ctx.lineTo(3,-11);ctx.lineTo(10,-8);ctx.quadraticCurveTo(12,-25,8,-36);ctx.closePath();},lg(-13,0,12,0,D,C,D),OL,1.8);
    line([-9,-30,-5,-13],1,M);line([8,-30,5,-13],1,M);soulCage(0,-24,S,flash);
    if(k==='prison'||k==='furnace'){shape(()=>{ctx.moveTo(-8,-37);ctx.lineTo(-9,-48);ctx.quadraticCurveTo(0,-56,9,-48);ctx.lineTo(9,-37);ctx.closePath();},D,OL,1.5);captiveFace(0,-43,S,flash);for(let i=-5;i<=5;i+=5)line([i,-50,i,-37],1.4,M);line([-10,-37,10,-37],2,M);line([-12,-28,-16,-17,-12,-13],1.5,M);circle(-12,-11,2,null,M,1.2);}
    else if(k==='sewers'){shape(()=>{ctx.moveTo(-9,-37);ctx.quadraticCurveTo(-12,-53,0,-54);ctx.quadraticCurveTo(12,-53,10,-37);ctx.closePath();},M,OL,1.7);oval(2,-44,6,5,D);captiveFace(2,-43,S,flash);line([-8,-37,10,-37],2,M);for(let i=0;i<3;i++)line([-8+i*6,-50,-10+i*6,-55-i%2*3],1,C);}
    else if(k==='ramparts'){poly([-9,-40,-8,-49,0,-53,9,-48,10,-40],M,OL,1.6);poly([-7,-41,0,-47,7,-41,5,-34,-3,-33],D,OL,1.2);captiveFace(1,-40,S,flash);poly([-7,-49,-14,-55,-17,-54,-13,-46],C,OL,1);}
    else if(k==='ossuary'){shape(()=>{ctx.moveTo(-12,-33);ctx.quadraticCurveTo(-11,-49,0,-56);ctx.quadraticCurveTo(12,-48,12,-33);ctx.lineTo(5,-36);ctx.lineTo(-5,-36);ctx.closePath();},C,OL,1.8);captiveFace(1,-42,S,flash);for(let i=0;i<5;i++)circle(-8+i*4,-33+Math.sin(i*Math.PI/4)*5,1.6,M,OL,.5);poly([-3,-18,3,-18,2,-7,-2,-5],M,OL,.7);}
    else{shape(()=>{ctx.moveTo(-8,-48);ctx.quadraticCurveTo(0,-54,8,-48);ctx.lineTo(10,-37);ctx.lineTo(-10,-37);ctx.closePath();},lg(-10,0,10,0,D,M,D),OL,1.6);line([-10,-37,10,-37],2,M);captiveFace(1,-43,S,flash);circle(-9,-31,4,D,M,1.3);for(let i=0;i<6;i++){const a=t+i*TAU/6;line([-9+Math.cos(a)*3,-31+Math.sin(a)*3,-9+Math.cos(a)*5,-31+Math.sin(a)*5],1.4,M);}line([0,-54,0,-50],2,M);}
    if(e.elite){poly([-10,-35,-20,-19,-16,-8,-8,-16],C,OL,1.3);line([-9,-51,-12,-60,-5,-54],1.7,M);line([7,-51,11,-60,11,-52],1.7,M);}
    const a=sw>=0?-2.2+Math.min(1,sw*2)*3.4:-.1-w*2.1,hx=6+Math.cos(a)*11,hy=-29+Math.sin(a)*11;line([5,-31,hx,hy],4,C,OL);circle(hx,hy,2.4,M,OL,1);
    ctx.save();ctx.translate(hx,hy);ctx.rotate(a);line([-4,0,19,0],2.3,M,OL);
    if(k==='sewers'){shape(()=>{ctx.moveTo(13,-2);ctx.quadraticCurveTo(27,-9,24,5);ctx.lineTo(19,8);ctx.lineTo(20,2);ctx.lineTo(13,2);ctx.closePath();},M,OL,1.3);}
    else if(k==='tower'){shape(()=>ctx.rect(12,-7,10,14),M,OL,1.5);line([15,-5,15,5],1,D);}
    else{poly([9,-2,22,-7,25,-2,19,4,9,2],M,OL,1.3);line([12,-2,22,-5],.8,'#eff7ed');}glint(23,-3,w);ctx.restore();if(sw>=0&&sw<.7)smear(6,-29,14,35,-2.2,a,.35*(1-sw),S.fire);ctx.restore();}
  function drawGuard(e,P,w,sw){drawStoryGuard(e,P,w,sw,'prison');}

  // 出手前刃口 / 箭头上一闪：白色、一闪即逝，是唯一的出手提示
  function glint(x,y,w){if(!(w>0&&w<.5))return;const k=Math.sin(w/.5*Math.PI);ctx.save();ctx.globalCompositeOperation='lighter';sparkle2(x,y,3+6*k,'rgba(255,248,225,'+(.9*k).toFixed(2)+')');ctx.restore();}
  function drawArcher(e,P,w,sw){ctx.rotate(Math.sin(time*2+e.seed)*.035);
    line([-2,-18,-3,-9,-3.5,0],2.6,P.legs,OL);line([2,-18,3,-9,4,0],2.6,P.legs,OL);
    poly([-7,-34,6,-34,9,-12,6,-8,4,-11,1,-7,-2,-11,-5,-7,-8,-11],P.cloak,OL,1.8);poly([-7,-34,-2,-34,-3,-10,-5,-7,-8,-11],P.cloakDark);
    const hy=-38;ctx.beginPath();ctx.moveTo(-6,hy+5);ctx.quadraticCurveTo(-7,hy-7,1,hy-9);ctx.quadraticCurveTo(8,hy-7,7,hy+3);ctx.lineTo(4,hy+6);ctx.closePath();ctx.fillStyle=P.hood;ctx.fill();ctx.strokeStyle=OL;ctx.lineWidth=1.8;ctx.stroke();
    ctx.fillStyle=P.skull;ctx.beginPath();ctx.ellipse(3.2,hy,3.5,4.3,0,0,TAU);ctx.fill();circle(4.6,hy-.6,1.2,P.socket);circle(2,hy-.6,1,P.socket);circle(4.6,hy-.6,.5,P.eye);box(1.6,hy+2.4,3.8,.9,P.socket);
    captiveFace(3,-38,foeStyle(e),e.flash>0);line([-5,-45,-7,-49,-10,-45],1.3,P.bow);soulCage(-5,-20,foeStyle(e),e.flash>0);
    drawEnemyBow(e,P,w,sw);}
  function drawEnemyBow(e,P,w,sw){
    ctx.save();
    if(Number.isFinite(e.aimAngle)&&(e.wind>0||e.swing>0)){
      ctx.translate(0,-29);
      ctx.rotate(Math.atan2(Math.sin(e.aimAngle),e.face*Math.cos(e.aimAngle)));
      ctx.translate(0,29);
    }
    const bx=10,by=-27,pull=sw>=0?-Math.sin(sw*22)*(1-sw)*2:-w*9,sx=bx+1+pull;
    line([1,-31,bx+7,by],2.3,P.cloakDark,OL);
    ctx.strokeStyle=OL;ctx.lineWidth=4.4;ctx.beginPath();ctx.arc(bx-6,by,14,-1.05,1.05);ctx.stroke();ctx.strokeStyle=P.bow;ctx.lineWidth=2.4;ctx.stroke();
    line([bx+1,by-12.1,sx,by,bx+1,by+12.1],.8,P.string);
    if(w>.08&&sw<0){line([sx,by,sx+20,by],1.2,P.arrow);poly([sx+20,by-2.2,sx+24.5,by,sx+20,by+2.2],'#dfe3e0');if(e.wind<=ARCHER_LOCK){
        const tip=sx+24.5,locked=1-e.wind/ARCHER_LOCK;
        line([tip+4,by,tip+10+locked*12,by],1.15,'#ffe5a0');circle(tip,by,1.8+locked,'#fff4cb');
      }else glint(sx+24.5,by,w);}
    line([-1,-30,sx,by],2.3,P.cloak,OL);ctx.restore();}
  // 各区域的守卫各有独立的造型：腐水爬行者、城墙哨兵、墓窟骸兽、钟楼机械守卫。蓄力时都有明显的起手（后仰、举起兵器、人立），出手时往前扑

  // 各区域的弓手：溺水的弓手（披着水藻）、城墙游侠（兜帽面巾、背着箭囊）、长角的骸骨弓手、铜皮机械弓手；拉满弓时箭头一闪
  function drawBiomeArcher(e,P,w,sw){const t=time+e.seed,bob=Math.sin(t*2.8)*1.1,k=L.theme;ctx.save();ctx.translate(0,bob);
    line([-3,-14,-5,0],2.6,P.legs,OL);line([3,-14,5,0],2.6,P.legs,OL);
    shape(()=>{ctx.moveTo(-8,-34);ctx.lineTo(7,-34);ctx.lineTo(10,-12);ctx.lineTo(6,-8);ctx.lineTo(3,-11);ctx.lineTo(0,-6);ctx.lineTo(-3,-11);ctx.lineTo(-6,-7);ctx.lineTo(-9,-12);ctx.closePath();},lg(-9,0,10,0,P.cloakDark,P.cloak),OL,1.8);
    const hy=-39;
    if(k==='sewers'){shape(()=>{ctx.moveTo(-7,hy+6);ctx.quadraticCurveTo(-9,hy-8,1,hy-10);ctx.quadraticCurveTo(9,hy-8,8,hy+4);ctx.lineTo(4,hy+7);ctx.closePath();},P.hood,OL,1.8);for(let i=0;i<4;i++)line([-6+i*3.5,hy+4,-6+i*3.5+Math.sin(t*2+i),hy+12+(i%2)*4],1.3,'#5f8a4f');oval(3,hy+.5,3.6,4.2,P.skull);circle(4.6,hy-.4,1.3,'#0a0e0a');circle(4.6,hy-.4,.7,P.eye);}
    else if(k==='ramparts'){shape(()=>ctx.rect(-12,-34,5,16),'#5a3d27',OL,1.2);for(let i=0;i<3;i++)line([-11+i*1.6,-34,-12+i*1.6,-39],1.2,'#d8c8a8');shape(()=>{ctx.moveTo(-7,hy+6);ctx.quadraticCurveTo(-8,hy-8,1,hy-10);ctx.quadraticCurveTo(9,hy-8,8,hy+4);ctx.lineTo(4,hy+7);ctx.closePath();},P.hood,OL,1.8);oval(3,hy,3.6,4.4,'#1a1214');box(0,hy+1.4,7,3,P.cloakDark);circle(4.4,hy-1,1,'#ffd27a');}
    else if(k==='ossuary'){oval(2,hy,5,5.6,P.skull);ctx.strokeStyle=OL;ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(2,hy,5,5.6,0,0,TAU);ctx.stroke();circle(4,hy-.8,1.6,P.socket);circle(4.3,hy-.8,.8,P.eye);circle(0,hy-.8,1.4,P.socket);
      shape(()=>{ctx.moveTo(-2,hy-4);ctx.quadraticCurveTo(-10,hy-10,-8,hy-2);ctx.quadraticCurveTo(-8,hy-6,-3,hy-2);ctx.closePath();},P.skull,OL,1);for(let i=0;i<3;i++)line([0+i*2,hy+4,0+i*2,hy+6],.8,OL);}
    else{shape(()=>{ctx.moveTo(-7,hy+5);ctx.lineTo(-7,hy-2);ctx.quadraticCurveTo(0,hy-11,7,hy-2);ctx.lineTo(7,hy+5);ctx.closePath();},lg(0,hy-11,0,hy+5,'#d9b070','#8a6a3a'),OL,1.6);circle(3.5,hy,3,'#1a1410',OL,1);circle(3.5,hy,1.6,w>.08?'#fff0c0':P.eye||'#ffb04a');gear(-8,-31,4,7,t*3,'#a7803f');}
    drawEnemyBow(e,P,w,sw);ctx.restore();}
  // ---- 四位首领：各自独立的造型和动作（出招前的姿势就是预兆） ----
  // 渐细的带子（触须、布条）：沿二次贝塞尔取点，左右偏移
