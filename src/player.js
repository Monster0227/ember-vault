  function action(a){if(relay&&a!=='jump'&&a!=='roll')return;if(state!=='play'||paused||passage||trial?.ready>0)return;if(secretRoom&&a!=='bag'&&a!=='map'){secretAction(a);return;}if(a==='jump'){p.buffer=FEEL.buffer;p.cutQueued=false;}if(a==='attack'){
    if(p.char==='bow'&&attackDirection(dirs())==='side')attack();
    else {inputQueue.push(1);if(p.atkCd<=0&&p.roll<=0&&p.dash<=0){inputQueue.take(1);attack();}}
  }if(a==='roll'){const d=dirs();p.nextRollDir=d.l===d.r?p.face:(d.r?1:-1);inputQueue.push(2);if(p.rollCd<=0&&(p.attack<=0||heroFSM.canCancel())){inputQueue.take(2);roll();}}if(a==='interact')interact();if(a==='use')useItem();if(a==='cast')castSoul();if(a==='skill1')useSkill(1);if(a==='skill2')useSkill(2);if(a==='skill3')useSkill(3);if(a==='cycle')cycleItem();if(a==='map')openMap();if(a==='bag')openBag();if(a==='heal')drinkPotion();}
  function drinkPotion(){
    if(p.hp>=p.max){say('生命已满，无需治疗。',1.8);return;}
    if(!p.potions){say('药瓶已用完，到篝火驿站可以补充。',2);return;}
    const h=Math.min(p.max-p.hp,(3+p.skills.vigor)*LIFE);
    if(!L.tutorial)p.potions--;
    p.hp+=h;fx.push({k:'mend',x:p.x+13,y:p.y+24,life:.72,max:.72});burst(p.x,p.y,'#91d6bd',16);pop(p.x+13,p.y-6,'+'+(h/LIFE),'#9be3c8');
    say('恢复 '+(h/LIFE)+' 个小幽灵 · '+(L.tutorial?'练习场无限使用':'剩 '+p.potions+' 瓶药'),2.2);beep(550,.25);syncHud();
  }
  function dirs(){return{l:!!(isKey('left')||stick.x<-FEEL.dead||down('left')),r:!!(isKey('right')||stick.x>FEEL.dead||down('right')),u:!!(isKey('up')||stick.y<-FEEL.dead),d:!!(isKey('down')||stick.y>FEEL.dead)};}
  // 挥刀（参考空洞骑士）：按住上 = 上挑；空中按住下 = 下劈，打中会弹起来；否则朝面向或按住的左右侧劈，侧劈第三下是重劈
  // 拾灯弓手横向按住连射，明确向上或向下则拔刀。摇杆横向移动时容许手指略微倾斜。
  function attackDirection(d){
    if(p.char==='bow'){
      if(isKey('up'))return 'up';
      if(isKey('down'))return 'down';
      if(Math.abs(stick.y)<Math.abs(stick.x))return 'side';
      return d.u?'up':d.d?'down':'side';
    }
    return d.u?'up':d.d&&!p.ground?'down':'side';
  }
  function nextCombo(){return p.comboT>0?(p.combo+1)%3:1;}
  // The bronze arm runs from the little floor bolt to the bottom rail.
  // When flush against a closed gate the pivot sits behind the player.
  function latchArm(b,face){
    if(!b.gate||b.broken||face<0)return false;
    const center=p.x+p.w/2,feet=p.y+p.h;
    return center>=b.x-16&&center<b.gate.x&&feet>=b.y-51&&feet<=b.y+3;
  }
  function facingBreakable(area,face){
    const cx=p.x+p.w/2,inFront=x=>(x-cx)*face>=0&&(x-cx)*face<=64;
    return secrets.some(s=>!s.open&&inFront(s.x)&&inArea(area,s.x-30,s.y-84,s.x+30,s.y))||
      breakables.some(b=>latchArm(b,face)||(!b.broken&&inFront(b.x)&&inArea(area,b.x-13,b.y-31,b.x+13,b.y)))||
      traps.some(t=>t.k==='ballista'&&!t.broken&&inFront(t.x)&&inArea(area,t.x-28,t.y-46,t.x+28,t.y));
  }
  function bowTargetY(e,x,y){
    const weakY=e.y+16;
    if(e.weak>0&&!arrowBlocked(x,y,e.x+e.w/2-x,weakY-y))return weakY;
    return e.y+e.h*.48;
  }
  function chooseAim(slash,combo,face){
    const bow=p.char==='bow'&&slash==='side',x=p.x+p.w/2,y=p.y+22;
    let target=null,ready=false,best=Infinity;
    const forward=slashArea(face,slash,combo);
    if(state==='play'&&!secretRoom&&!passage&&!(slash==='side'&&facingBreakable(forward,face))){
      const back=slashArea(-face,slash,combo);
      for(const e of enemies){
        if(e.dead||e.hp<=0||bossShielded(e)||!onScreen(e)||e.y+e.h<=viewY||e.y>=viewY+H)continue;
        const dx=e.x+e.w/2-x,dy=(bow?bowTargetY(e,x,y):e.y+e.h*.48)-y,side=dx<0?-1:dx>0?1:face;
        const distance=Math.hypot(dx,dy);
        if(distance>(bow?520:224)+(!bow?e.w*.5:0))continue;
        const area=side===face?forward:back;
        const reachable=bow||inArea(area,e.x,e.y,e.x+e.w,e.y+e.h);
        if(!reachable&&(slash!=='side'||y<e.y-22||y>e.y+e.h+22))continue;
        const score=distance+(side===face?0:7)-(p.aimTarget===e?24:0)+(reachable?0:1000);
        if(score>=best||arrowBlocked(x,y,dx,dy))continue;
        best=score;target=e;ready=reachable;
      }
    }
    p.aimTarget=target;p.aimReady=ready;
    return target;
  }
  function aimAttack(slash,combo,face){
    const e=chooseAim(slash,combo,face),x=p.x+p.w/2,y=p.y+22;
    const dx=e?e.x+e.w/2-x:0;
    p.atkFace=e&&Math.abs(dx)>1?Math.sign(dx):face;
    if(p.char==='bow'&&slash==='side'){
      p.bowAngle=e?Math.atan2(bowTargetY(e,x,y)-y,dx):face>0?0:Math.PI;
    }
  }
  const COUNTER_TIME=1.25;
  // Only a connected normal hit consumes the counter. Hitting a shield,
  // missing the target, spending soul or striking scenery does not.
  function counterDamage(dmg,e,hx,hy){
    if(!(p.counter>0)||e.dead||bossShielded(e))return dmg;
    p.counter=0;
    const x=hx??e.x+e.w/2,y=hy??e.y+e.h/2;
    fx.push({k:'ring',x,y,life:.3,max:.3,r:42},{k:'star',x,y,a:.45,life:.18,max:.18,r:39});
    burst(x,y,'#c3ffe7',lowFx?5:13);pop(x,y-33,'回击 ×1.5','#b5ffe3',true);
    beep(850,.12,'triangle',.023);beep(1275,.2,'sine',.018);
    hitstop=Math.max(hitstop,.065);return dmg*1.5;
  }
  function drawCounter(){
    if(!(p.counter>0)||state!=='play')return;
    const x=p.x+p.w/2,y=p.y+p.h/2,ratio=p.counter/COUNTER_TIME;
    ctx.save();ctx.translate(x,y);ctx.lineCap='round';
    const start=time*5;
    for(let i=0;i<2;i++){
      const a=i*Math.PI+start,end=a+Math.PI*.85*ratio;
      ctx.beginPath();ctx.arc(0,0,32,a,end);ctx.strokeStyle='rgba(16,50,56,.8)';ctx.lineWidth=4;ctx.stroke();
      ctx.strokeStyle=i?'#86f1cd':'#fff1bf';ctx.lineWidth=1.6;ctx.stroke();
      const sx=Math.cos(end)*32,sy=Math.sin(end)*32;
      poly([sx-3,sy,sx,sy-5,sx+3,sy,sx,sy+5],'#e4fff1','#24504f',.8);
    }
    ctx.restore();
  }
  function quickSwing(C){return C.swing-clamp(p.skills.swift||0,0,3)/60;}
  function arrowInterval(){return BOW_INTERVAL-clamp(p.skills.swift||0,0,3)/60;}

  function attack(){
    if(p.atkCd>0||p.roll>0||p.dash>0)return;
    const C=CHARS[p.char],d=dirs();
    if(d.l!==d.r)p.face=d.r?1:-1;
    p.slash=attackDirection(d);
    const combo=p.slash==='side'?nextCombo():p.combo;
    aimAttack(p.slash,combo,p.face);
    if(p.slash==='side'){
      p.combo=combo;p.comboT=1.2;
      if(p.char==='bow'){fireBowArrow(combo===0);return;}
    }
    p.attack=quickSwing(C);p.atkCd=C.atkCd-clamp(p.skills.swift||0,0,3)/60;p.hit.clear();p.pogo=false;heroFSM.enter('attack','combat',p.attack);
  }
  function fireBowArrow(powered){
    const dmg=Math.round(p.damage*(powered?2.4:1)*(relics.hunter&&p.hp/p.max>.7?1.3:1));
    const x=p.x+p.w/2,y=p.y+22,speed=powered?1040:900;
    const c=Math.cos(p.bowAngle),s=p.bowAngle===Math.PI?0:Math.sin(p.bowAngle);
    // Start at the grip for a point-blank shot or if the nose of the arrow would enter cover.
    const e=p.aimTarget,near=e&&Math.hypot(e.x+e.w/2-x,bowTargetY(e,x,y)-y)<42;
    const offset=near||arrowBlocked(x,y,c*14,s*14)?0:14;
    const latch=breakables.find(b=>latchArm(b,p.atkFace));
    if(latch)breakCache(latch);
    else thrown.push({k:'arrow',basicArrow:true,x:x+c*offset,y:y+s*offset,vx:c*speed,vy:s*speed,t:0,r:0,dmg,soul:true,heavy:powered,pierce:powered?6:0,hits:powered?new Set():null});
    p.bowRecoil=BOW_RECOIL;p.bowDraw=0;p.atkCd=arrowInterval();beep(powered?480:720,.07,'triangle');
  }
  function attackEvent(){
    if(p.char==='bell'&&p.slash==='side'&&p.combo===0&&p.ground)thrown.push({k:'pwave',x:p.x+p.w/2+p.atkFace*34,y:p.y+p.h,vx:0,vy:0,dir:p.atkFace,t:0,r:0,life:.5,hits:new Set(),dmg:p.damage*.5});
    swingSound();}
  // 挥刀判定区是一个椭圆，画面上的刀光正好画在它的外缘里：侧劈在身前，上挑在头顶，下劈在脚下，重劈大一圈
  function slashArea(f=p.atkFace,slash=p.slash,combo=p.combo){
    const cx=p.x+p.w/2,cy=p.y+p.h/2,k=(1+p.skills.reach*.12)*(p.char==='bell'?1.25:p.char==='bow'?.8:1);
    if(slash==='up')return{x:cx+f*4,y:cy-46,rx:32*k,ry:40*k};
    if(slash==='down'){
      if(p.char==='bow'&&p.ground)return{x:cx+f*22,y:cy+12,rx:30*k,ry:22*k};
      return{x:cx,y:cy+46,rx:30*k,ry:38*k};
    }
    const big=combo===0?1.15:1;
    return{x:cx+f*(42+(big-1)*30),y:cy-6,rx:44*big*k,ry:30*big*k};
  }
  function inArea(A,x0,y0,x1,y1){const dx=(clamp(A.x,x0,x1)-A.x)/A.rx,dy=(clamp(A.y,y0,y1)-A.y)/A.ry;return dx*dx+dy*dy<=1;}
  // 翻滚：朝按住的方向滚（没按就朝面向），先快后慢，全程无敌；画面上缩成一团正好转一圈
  function deckUnderfoot(){
    return platforms.find(a=>!a.solid&&!a.groundBlock&&!a.off&&Math.abs(p.y+p.h-a.y)<3&&p.x+p.w>a.x&&p.x<a.x+a.w);
  }
  function dropThroughDeck(deck){
    p.drop=deck;p.y+=3;p.vy=65;p.jumpRising=false;p.ground=false;p.coyote=0;p.jumps=1;p.buffer=0;p.on=null;
  }
  function roll(){
    if(p.rollCd>0)return;
    p.aimTarget=null;p.aimReady=false;p.bowDraw=0;p.bowRecoil=0;p.perfect=false;
    p.face=p.nextRollDir;p.rollFromGround=p.ground;p.roll=ROLL;p.rollDir=p.face;
    p.rollCd=(relics.feather?.48:FEEL.dodgeCd)*(1-p.skills.dash*.13);
    p.inv=Math.max(p.inv,FEEL.dodge);p.attack=0;p.trail=[];p.trailT=0;
    const downRoll=(isKey('down')&&!isKey('up'))||(stick.y>.5&&stick.y>=Math.abs(stick.x));
    if(p.ground&&downRoll){
      const deck=deckUnderfoot(),centre=p.x+p.w/2;
      if(deck&&platforms.some(a=>!a.off&&a.y>deck.y+3&&centre>=a.x&&centre<a.x+a.w))dropThroughDeck(deck);
    }
    dust(p.x+13,p.y+p.h,6,-p.rollDir);beep(190,.1);
  }
