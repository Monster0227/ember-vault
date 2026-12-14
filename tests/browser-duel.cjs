'use strict';
const {session,opts,chromium,url}=require('./browser-lab.cjs');
const assert=require('node:assert/strict');
// Relay playthrough with keyboard input only. A real loss/retry is tested first.
// No mutable game fields are written by the test driver.
function duel(){
  const g=window.EmberGame;
  const key=(code,on=true)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
  const tap=k=>{key(k);key(k,false)};
  const hold=['KeyA','KeyD','KeyJ','Space'];
  const release=()=>hold.forEach(k=>key(k,false));
  release();const seen=new Set();
  for(let n=0;n<60*115&&g.state==='play';n++){
    const boss=g.enemies.find(e=>e.type==='boss'),p=g.player;
    const dx=boss.x+boss.w/2-p.x-p.w/2,d=Math.abs(dx),dir=dx>0?'KeyD':'KeyA';
    key('KeyJ');key(dx>0?'KeyA':'KeyD',false);key(dir,d>boss.w/2+29);
    if(boss.move)seen.add(boss.move);
    if(p.hp<=p.max-60&&p.potions)tap('KeyL');
    if(p.ground&&!p.roll&&((boss.move==='slam'&&boss.wind>0&&boss.wind<.23)||
        g.waves.some(q=>q.k!=='toll'&&Math.abs(q.x-p.x)<83)))key('Space');
    if(p.vy>0)key('Space',false);
    if(p.rollCd<=0&&(g.waves.some(q=>q.k==='toll'&&(p.x-q.x)*q.dir>0&&Math.abs(q.x-p.x)<52)||
       boss.wind>0&&boss.wind<.14&&d<230))tap('KeyK');
    if(p.soul>=2&&boss.under!==1&&!(boss.phaseInv>0)&&d<270&&!p.domeT)tap('Digit2');
    if(boss.y+boss.h<p.y+12&&p.ground)key('Space');
    tick(1);
  }
  release();
  for(let n=0;n<60*10&&g.state==='cine';n++)tick(1);
  return {stage:g.stage,state:g.state,moves:[...seen],hp:g.player.hp,damage:g.player.damage,
    time:document.querySelector('.trial-clock')?.innerText};
}
(async()=>{
 const b=await chromium.launch(opts);
 try{
   const s=await session(b,1180,700),{ev,step,visit,click,shot}=s;
   const eligible=()=>s.page.locator('[data-bearer]').evaluateAll(cards=>cards.map(b=>b.dataset.bearer));
   await click('[data-menu=trials]');assert.deepEqual(await eligible(),['lamp']);
   await ev(()=>{localStorage.setItem('ember:clears','1');localStorage.setItem('ember:boons',JSON.stringify(['flask']));});
   await visit();
   const read=()=>ev(()=>['ember:save','ember:selected-save','ember:codex','ember:clears','ember:best'].map(k=>localStorage.getItem(k)));
   await s.begin('lamp');await s.skip();await visit();await click('[data-menu=chapters]');await click('[data-level="1"]');
   await step(65);await visit();const saved=await read();assert(saved[0]&&saved[1]);
   await click('[data-menu=trials]');assert.deepEqual(await eligible(),['lamp','bell']);
   await click('[data-duel="4"]');await click('[data-bearer=bell]');await click('#duel-go');
   await ev(()=>{for(let i=0;i<60*180&&EmberGame.state==='play';i++)tick(1)});
   assert.equal(await ev(()=>EmberGame.state),'dead');await shot('lost');assert.deepEqual(await read(),saved);
   await click('#main-action');
   const rooms=[1,4,9,12];let attempts=1;
   for(let i=0;i<rooms.length;i++){
     const result=await ev(duel);
     assert.equal(result.stage,rooms[i]);assert(result.moves.length>=2);
     if(result.state==='dead'&&attempts++<6){await click('#main-action');i=-1;continue;}
     assert.equal(result.state,'win');assert(result.time);
     await shot('win-'+i);console.log('PASS relay',JSON.stringify(result));
     assert.deepEqual(await read(),saved);
     if(i<3)await click('#main-action');
   }
   const splits=await s.page.locator('.bout-splits .cleared b').allTextContents();
   assert.equal(splits.length,4);
   const seconds=q=>{const [mins,rest]=q.split(':');return Number(mins)*60+Number(rest);};
   const sum=splits.map(seconds).reduce((x,y)=>x+y,0);
   assert(Math.abs(sum-seconds(await s.page.locator('.trial-clock').innerText()))<.03);
   if(process.env.SHOTS)for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
     await s.page.setViewportSize({width,height});await s.step(8);await shot('final-'+width);
   }
   await s.page.setViewportSize({width:1180,height:700});
   const record=await ev(()=>JSON.parse(localStorage.getItem('ember:trial:rush:bell')));
   assert(record&&record.time>10&&typeof record.perfect==='boolean');
   await visit();await click('[data-menu=trials]');await click('[data-duel="4"]');await click('[data-bearer=bell]');
   const time=await ev(()=>document.querySelector('#panel').innerText);
   assert.match(time,/\d{2}:\d{2}\.\d{2}/);await shot('best');
   assert.deepEqual(await read(),saved);assert.deepEqual(s.errors,[]);
   if(url.startsWith('file:'))assert.deepEqual(s.network,[]);
   console.log('PASS loss, retry, relay, record after reload and both save slots unchanged');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
