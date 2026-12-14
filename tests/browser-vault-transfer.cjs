'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {session,chromium,opts}=require('./browser-kit.cjs');
// Use independent, temporary browser profiles and the real JSON export and import controls.
assert(process.argv[2]&&process.argv[3],'Pass the legacy 6.1 or 6.2 HTML, then the packed current HTML');
const current=pathToFileURL(require('./fixture.cjs').fixture(process.argv[3])).href;
const solver=require('./vault-paths.cjs');
const stand=(s,x,y)=>s.ev(([x,y])=>{const g=EmberGame;g.enemies.length=0;Object.assign(g.player,{x:x-45,y:y-52,vx:0,vy:0,inv:100,face:1});tick(84)},[x,y]);
const press=async(s,k,n)=>{await s.page.keyboard.down(k);await s.step(n);await s.page.keyboard.up(k);await s.step(18)};
const enter=async s=>{await s.key('e');await s.step(64)};
(async()=>{
 const b=await chromium.launch(opts);
 try{
   const legacy=await session(b,1160,680);
   const prior=await legacy.ev(()=>EmberGame.version);assert(['6.1','6.2'].includes(prior));
   await legacy.begin();await legacy.skip();await legacy.step(25);
   await stand(legacy,1630,480);await press(legacy,'j',82);await enter(legacy);
   if(prior==='6.1'){
     await press(legacy,'d',82);await enter(legacy);await press(legacy,'a',105);await enter(legacy);
   }else{
     await legacy.page.addScriptTag({content:solver.toString()});
     await legacy.ev(()=>solveVault(0,0,()=>EmberGame.chamber,(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true})),n=>tick(n)));
     await enter(legacy);
   }
   assert.equal(await legacy.ev(()=>EmberGame.player.shards),1);
   await stand(legacy,6265,197);await press(legacy,'j',82);await legacy.step(38);await legacy.visit();
   await legacy.click('[data-menu=settings]');await legacy.click('#archives');
   const [download]=await Promise.all([legacy.page.waitForEvent('download',{timeout:8000}),legacy.click('#archive-export')]);
   const raw=fs.readFileSync(await download.path(),'utf8'),q=JSON.parse(raw);
   assert.equal(q.journey.run.found['s0:0'],true);assert.equal(q.journey.run.found['s0:1'],'open');
   console.log('PASS legacy export',q.journey.run.found);assert.deepEqual(legacy.errors,[]);await legacy.close();
   const s=await session(b,1080,630);await s.visit(current);
   assert.equal(await s.ev(()=>EmberGame.version),require('../tools/integrate-engine.cjs').version);
   await s.click('[data-menu=settings]');await s.click('#archives');
   await s.page.setInputFiles('#archive-file',{name:'previous.json',mimeType:'application/json',buffer:Buffer.from(raw)});
   await s.page.waitForSelector('#archive-accept',{timeout:5000});await s.click('#archive-accept');
   const cold=async()=>{await s.visit(current);await s.click('[data-menu=continue]');await s.step(12);};
   await cold();await stand(s,1630,480);await enter(s);
   const check=()=>s.ev(()=>{let c=EmberGame.chamber;return [c?.name,c?.done,c?.prize,EmberGame.player.shards]});
   assert.deepEqual(await check(),['留灯牢房',2,true,1]);await enter(s);
   await stand(s,6265,197);await enter(s);assert.deepEqual(await check(),['绞盘夹层',0,false,1]);
   await s.page.addScriptTag({content:solver.toString()});
   const result=await s.ev(()=>{
     const read=()=>EmberGame.chamber,key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
     const before=EmberGame.player.potions;solveVault(0,1,read,key,n=>tick(n));
     const save=JSON.parse(localStorage.getItem('ember:save'));return [save.run.found.paired0,save.supplies.potions-before,save.floor.embers,EmberGame.chamber.prize];
   });
   assert.equal(result[0],true);assert.equal(result[1],1);assert(result[2]>=100);assert.equal(result[3],true);
   console.log('PASS new chamber collected and pair bonus',result);
   await cold();await stand(s,6265,197);await enter(s);assert.deepEqual(await check(),['绞盘夹层',2,true,1]);
   await s.click('#pause');await s.click('#alt-0');await s.step(78);
   assert(await s.ev(()=>!EmberGame.chamber&&EmberGame.state==='play'&&Math.abs(EmberGame.player.x-6220)<2));
   assert.deepEqual(s.errors,[]);assert.deepEqual(s.network,[]);console.log('PASS reload, preserved rewards and pause exit');await s.close();
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,570));process.exitCode=1});
