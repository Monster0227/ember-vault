'use strict';
const assert=require('node:assert/strict');
const {session,chromium,opts}=require('./browser-lab.cjs');
// A controlled two-actor encounter checks damage over time, freeze and healing on real input.
(async()=>{
 const b=await chromium.launch(opts);
 try{
 for (const [w,h,touch] of [[1100,620,false],[844,390,true],[390,844,true],[568,320,true],[320,568,true]]){
   const s=await session(b,w,h,touch),{ev,page,click,key,step,shot}=s;
   const use=touch?()=>click('#item-btn'):()=>key('u');
   const health=()=>ev(()=>{const e=EmberGame.enemies[0];return {t:e.oilT,hp:e.hp,x:e.x,bag:{...EmberGame.bag},f:e.frozen}});
   try{
     await s.begin('lamp');await s.skip();await step(80);
     await ev(()=>{
       const g=EmberGame,p=g.player,e=g.enemies[0];
       Object.assign(p,{x:172,vx:0,inv:80,face:1});Object.assign(e,{hp:320,max:320,x:458,origin:458,cd:99,waitingForHit:true});
       g.enemies.splice(1);
       Object.assign(g.bag,{bomb:1,knife:1,frost:1});
     });
     await step(9);await use();await step(11);await shot('flask');
     await step(33);await shot('burst');const first=await health();
     assert.equal(first.bag.bomb,0);assert(first.hp<=265&&first.t>0,JSON.stringify(first));
     await step(45);await shot('fire');
     const after=await health();assert(after.hp<first.hp&&after.t>0);
     await click('#pause');const cold=await health();await step(95);assert.deepEqual(await health(),cold);await click('#main-action');
     await use();await step(8);await shot('knife');
     await step(18);await shot('knife-hit');const nick=await health();
     assert.equal(nick.bag.knife,0);assert(nick.hp<=after.hp-30,JSON.stringify(nick));
     await ev(()=>{EmberGame.player.x=EmberGame.enemies[0].x-106;EmberGame.player.hp-=25;});
     await step(5);await use();await step(8);await shot('frost');
     assert((await health()).f>1);assert.equal((await health()).bag.frost,0);
     if(touch)await click('#heal-btn');else await key('l');
     await step(13);await shot('heal');assert(await ev(()=>EmberGame.player.hp===EmberGame.player.max));
     assert.deepEqual(s.network,[]);assert.deepEqual(s.errors,[]);assert.deepEqual(s.issues,[]);
     console.log('PASS',w,h,touch?'touch':'keyboard',first.hp,after.hp,nick.hp);
   }finally{await s.close()}
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
