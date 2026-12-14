  const oilPools=[];
  function clearItemEffects(){
    oilPools.length=0;
    for(const e of enemies){e.oilT=e.oilTick=0;}
  }
  function itemPathBlocked(x,y,dx,dy,lob){
    const gate=L.lesson?.door;
    if(gate&&!run['les'+stage]&&((x<gate)!==(x+dx<gate)))return true;
    arrowProbe.x=x-1;arrowProbe.y=y-1;
    for(const a of platforms){
      if(a.off||Math.max(x,x+dx)<a.x-1||Math.min(x,x+dx)>a.x+a.w+1)continue;
      if(a.roadGate)return true;
      if(lob&&!a.solid&&!a.groundBlock&&(dy<=0||y>a.y+1))continue;
      if((x>a.x&&x<a.x+a.w&&y>a.y&&y<a.y+a.h)||EmberCore.sweepAABB(arrowProbe,dx,dy,a,arrowWallHit))return true;
    }
    return false;
  }
  function itemArc(x,y,dx,dy,height){
    let ox=x,oy=y;
    for(let i=1;i<=12;i++){
      const u=i/12,nx=x+dx*u,ny=y+dy*u-4*height*u*(1-u);
      if(itemPathBlocked(ox,oy,nx-ox,ny-oy,true))return false;
      ox=nx;oy=ny;
    }
    return true;
  }
  function itemLock(kind,x,y){
    const bomb=kind==='bomb';
    let best=null,budget=Infinity;
    for(const e of enemies){
      if(e.dead||e.hp<=0||bossShielded(e)||!onScreen(e)||e.y>=viewY+H||e.y+e.h<=viewY)continue;
      const dx=e.x+e.w*.5-x,dy=e.y+e.h*.49-y,d=Math.hypot(dx,dy);
      if(d>(bomb?465:555)+e.w*.35)continue;
      const score=d+(dx*p.face<0?78:0)-(e===p.aimTarget?18:0);
      if(score>=budget)continue;
      let lift=0;
      if(bomb){
        const arch=clamp(d*.25-dy*.12,26,110);
        lift=[arch,arch*.43,arch+55,9].find(h=>itemArc(x,y,dx,dy,h));
        if(lift==null)continue;
      }else if(itemPathBlocked(x,y,dx,dy,false))continue;
      best={e,lift,d};budget=score;
    }
    return best;
  }
  function castItem(kind,x,y){
    const oil=kind==='bomb',lock=itemLock(kind,x,y),target=lock?.e;
    const dir=target?(target.x+target.w/2<x?-1:1):p.face;
    const o={k:kind,x,y,t:0,r:0,target,vx:oil?dir*330+p.vx*.3:dir*700,vy:oil?-300:0};
    if(target){
      const tx=target.x+target.w*.5,ty=target.y+target.h*.49;
      if(oil){
        const span=clamp(.19+lock.d/745,.23,.86);
        // Integrate the parabola exactly. Correct the remaining landing point a
        // little each step, so a walking target can still be caught mid-stride.
        o.span=span;o.g=8*lock.lift/(span*span);
        o.vx=(tx-x)/span;o.vy=(ty-y-4*lock.lift)/span;
      }else{
        const d=Math.max(.01,lock.d);
        o.vx=(tx-x)*740/d;o.vy=(ty-y)*740/d;
      }
    }
    thrown.push(o);
    fx.push({k:'itemCast',x,y,dir,oil,life:.23,max:.23});
    beep(oil?285:750,oil?.095:.063,'triangle',.038);
    return !!target;
  }
  function advanceItem(o,dt){
    const oil=o.k==='bomb',g=oil?(o.g||900):0;
    const e=o.target;
    if(e){
      if(e.dead||bossShielded(e)||!onScreen(e)||!enemies.includes(e))o.target=null;
      else{
        const ex=e.x+e.w/2-o.x,ey=e.y+e.h*.49-o.y;
        if(oil){
          const left=Math.max(.06,o.span-o.t+dt),cap=2200*dt;
          o.vx+=clamp(ex/left-o.vx,-cap,cap);
          o.vy+=clamp(ey/left-.5*g*left-o.vy,-cap,cap);
        }else{
          const sp=740/Math.max(.001,Math.hypot(ex,ey));o.vx=ex*sp;o.vy=ey*sp;
        }
      }
    }
    const dx=o.vx*dt,dy=(o.vy+.5*g*dt)*dt;
    const r=oil?5:3,probe={x:o.x-r,y:o.y-r,w:r*2,h:r*2},hit={};
    let first=1,enemyHit=null;
    for(const q of enemies){
      if(q.dead||bossShielded(q))continue;
      const inside=o.x>=q.x-r&&o.x<=q.x+q.w+r&&o.y>=q.y-r&&o.y<=q.y+q.h+r;
      if(!inside&&!EmberCore.sweepAABB(probe,dx,dy,q,hit))continue;
      const f=inside?0:hit.time;
      if(f<=first){first=f;enemyHit=q;}
    }
    const blocked=itemPathBlocked(o.x,o.y,dx*first,dy*first,oil);
    if(blocked){
      let lo=0,hi=first;
      for(let i=0;i<6;i++){const m=(lo+hi)/2;if(itemPathBlocked(o.x,o.y,dx*m,dy*m,oil))hi=m;else lo=m;}
      first=lo;enemyHit=null;
    }
    o.x+=dx*first;o.y+=dy*first;o.vy+=g*dt;
    if(oil){
      o.r+=dt*9*Math.sign(o.vx||1);
      if(blocked||enemyHit||o.t>1.8)explode(o);
      else if(o.x<0||o.x>WORLD||o.y>FLOOR+130)o.dead=true;
      return;
    }
    const dir=o.vx<0?-1:1;
    if(enemyHit||blocked){
      o.dead=true;
      if(!enemyHit||blocks(enemyHit,dir,0)){clang(o.x,o.y,enemyHit?.face||-dir);return;}
      const a=Math.atan2(o.vy,o.vx);
      hitEnemy(enemyHit,30,dir,false,clamp(o.x,enemyHit.x,enemyHit.x+enemyHit.w),o.y,a,'blade');
      fx.push({k:'knifeHit',x:o.x,y:o.y,a,life:.26,max:.26});
    }
    if(o.t>1||o.x<0||o.x>WORLD)o.dead=true;
  }
  function igniteEnemy(e,seconds){
    if(e.dead||bossShielded(e))return;
    if(!(e.oilT>0))e.oilTick=.5;
    e.oilT=Math.max(seconds,e.oilT||0);
  }
  function spillOil(o){
    let deck=null;
    for(const a of platforms){
      if(a.off||a.roadGate||o.x<a.x||o.x>a.x+a.w||a.y<o.y-2||a.y-o.y>265)continue;
      if(!deck||a.y<deck.y)deck=a;
    }
    if(!deck)return;
    let from=Math.max(0,o.x-deck.x-81),to=Math.min(deck.w,o.x-deck.x+81);
    // Fire can spread along a deck, never beyond a closed gate or a raised wall.
    for(const wall of platforms){
      if(wall===deck||wall.off||!wall.solid||wall.y>=deck.y||wall.y+wall.h<deck.y-2)continue;
      if(wall.x>o.x)to=Math.min(to,wall.x-deck.x);
      else if(wall.x+wall.w<o.x)from=Math.max(from,wall.x+wall.w-deck.x);
    }
    if(to-from<5)return;
    const old=oilPools.find(pool=>pool.deck===deck&&Math.abs(pool.from-from)+Math.abs(pool.to-to)<60);
    const pool=old||{};
    Object.assign(pool,{deck,from,to,t:0,life:3.2});
    if(!old){if(oilPools.length>=7)oilPools.shift();oilPools.push(pool);}
  }
  function advanceOil(dt){
    for(let i=oilPools.length-1;i>=0;i--){
      const f=oilPools[i],a=f.deck;
      if((f.life-=dt)<=0||a.off||!platforms.includes(a)){oilPools.splice(i,1);continue;}
      f.t+=dt;
      const l=a.x+f.from,r=a.x+f.to;
      for(const e of enemies){
        if(e.dead||e.x+e.w<l||e.x>r||e.y>a.y+3||e.y+e.h<a.y-24)continue;
        const x=clamp(e.x+e.w/2,l,r),origin=(l+r)*.5;
        if(!itemPathBlocked(origin,a.y-4,x-origin,0,true))igniteEnemy(e,.72);
      }
    }
    // One timer per foe prevents stacked flasks from multiplying damage or
    // interrupting attacks every tick. Boss phase shields consume time normally.
    for(const e of enemies){
      if(e.dead||!(e.oilT>0))continue;
      const elapsed=Math.min(dt,e.oilT);
      e.oilT=Math.max(0,e.oilT-dt);e.oilTick-=elapsed;
      if(e.oilTick>1e-6)continue;
      e.oilTick+=.5;
      if(bossShielded(e))continue;
      if(e.ward){hitWard(e,6,0,false,e.x+e.w/2,e.y+e.h*.65,0,'pulse');continue;}
      e.hpBeforeHit=e.hp;e.hp=Math.max(e.type==='dummy'?1:0,e.hp-6);e.waitingForHit=false;
      if(settings.nums)pop(e.x+e.w*.5,e.y-8,'6','#ffae5e',false);
      if(!lowFx)ember(e.x+e.w*.5,e.y+e.h*.63,3,'#ff944b');
      if(e.hp===0){killEnemy(e);if(state!=='play')return;}
    }
  }
  function explode(o){
    o.dead=true;
    const R=78,area={x:o.x,y:o.y,rx:R,ry:R};
    blastSecrets(o.x,o.y,R);spillOil(o);
    for(const e of enemies){
      if(e.dead||bossShielded(e)||!inArea(area,e.x,e.y,e.x+e.w,e.y+e.h))continue;
      const x=clamp(o.x,e.x,e.x+e.w),y=clamp(o.y,e.y,e.y+e.h),dir=e.x+e.w/2<o.x?-1:1;
      if(itemPathBlocked(o.x,o.y,x-o.x,y-o.y,true))continue;
      hitEnemy(e,55,dir,true,x,y,dir<0?Math.PI:0,'flare');igniteEnemy(e,3.1);
    }
    fx.push({k:'oilBurst',x:o.x,y:o.y,life:.45,max:.45,r:R},{k:'star',x:o.x,y:o.y,a:0,life:.16,max:.16,r:46});
    for(let i=0;i<(lowFx?8:20);i++){
      const a=Math.random()*TAU,v=120+Math.random()*220;
      emit_particles(o.x,o.y,Math.cos(a)*v,Math.sin(a)*v-80,.3+Math.random()*.4,.7,i%2?'#ffb347':'#e2612c',2+Math.random()*3,.5,true,undefined,undefined,undefined);
    }
    dust(o.x,o.y,6,0);shake=Math.max(shake,5);hitstop=Math.max(hitstop,.04);beep(92,.28,'triangle',.065);
  }
  function frostRing(x,y){enemies.forEach(e=>{if(!e.dead&&!(e.under>.5)&&!bossShielded(e)&&Math.hypot(e.x+e.w/2-x,e.y+e.h/2-y)<190){e.frozen=e.type==='boss'?1.5:3;e.wind=0;e.spell=false;e.kb=0;if(e.type==='boss'){e.move='';e.act=0;e.vx=0;e.stun=false;if(e.lift){e.lift=0;e.y=e.floor-e.h;}}}});fx.push({k:'frost',x:x,y:y,life:.5,max:.5,r:190},{k:'icon',id:'frost',x:x,y:y-34,life:.8,max:.8});
    for(let i=0;i<26;i++){const a=Math.random()*TAU,v=60+Math.random()*170;emit_particles(x,y,Math.cos(a)*v,Math.sin(a)*v,.5+Math.random()*.5,1,'#d8f2ff',1.5+Math.random()*2,-.05,true,undefined,undefined,undefined);}beep(660,.24,'sine',.042);beep(990,.31,'sine',.026);}
  // Each bearer has three skills with escalating soul costs.
