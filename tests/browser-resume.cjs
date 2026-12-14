'use strict';
// A fresh, isolated user-data directory is shared between the test launches only.
const {chromium,opts,url}=require('./browser-lab.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const real=path.resolve(process.env.EMBER_TEST_TEMP||path.join(__dirname,'../work'),'storage-restart');
fs.mkdirSync(real,{recursive:true});const folder=fs.mkdtempSync(path.join(real,'qa-'));
const ownRoot=fs.realpathSync(real),ownFolder=fs.realpathSync(folder);
let errors=[],network=[];
async function open(denied=false,w=1270,h=690){
 const ctx=await chromium.launchPersistentContext(folder,{...opts,viewport:{width:w,height:h},offline:true,acceptDownloads:true});
 try{
   const page=ctx.pages()[0]||await ctx.newPage();
   page.setDefaultTimeout(8000);
   page.on('pageerror',x=>errors.push(x.message));
   page.on('request',x=>{if(/^https?:/.test(x.url()))network.push(x.url())});
   if(denied)await page.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new DOMException('disabled','SecurityError')}})});
   await page.goto(url);await page.waitForSelector('[data-menu=new]');
   const click=sel=>page.locator(sel).first().click(),ev=fn=>page.evaluate(fn);
   const enter=async char=>{
     await click('[data-menu=new]');await click('[data-char='+char+']');await click('#go');
     if(await page.locator('#replace-journey').count())await click('#replace-journey');
     await click('#talk-skip');await page.waitForFunction(()=>EmberGame.state==='play'&&!EmberGame.talking);
     await page.waitForSelector('#scene-fade',{state:'hidden'});
   };
   const back=async()=>{await click('#pause');await click('#alt-2');await page.waitForSelector('[data-menu=continue]')};
   return {ctx,page,close:()=>ctx.close(),ev,click,enter,back};
 }catch(e){await ctx.close();throw e}
}
(async()=>{
 let s=await open(),current,active;
 try{
   await s.ev(()=>{localStorage.setItem('ember:clears','1');localStorage.setItem('ember:boons',JSON.stringify(['flask']));});
   await s.page.reload();
   await s.enter('bell');await s.page.keyboard.down('d');await s.page.keyboard.down('j');await s.page.waitForFunction(()=>EmberGame.player.x>363);await s.page.keyboard.up('d');await s.page.keyboard.up('j');
   await s.page.keyboard.press('m');await s.page.keyboard.press('ArrowRight');await s.page.keyboard.press('ArrowRight');await s.page.keyboard.press('Enter');
   await s.page.waitForFunction(()=>JSON.parse(localStorage.getItem('ember:save')).run.marker==='chest:0:0');
   current=await s.ev(()=>JSON.parse(localStorage.getItem('ember:save')));
   assert(current.char==='bell'&&current.stage===0);
 }finally{await s.close()}
 s=await open();try{
   active=await s.ev(()=>localStorage.getItem('ember:save'));assert(active);
   let after=JSON.parse(active);assert.equal(after.char,current.char);assert.equal(after.run.marker,current.run.marker);
   assert(after.run.time>=current.run.time);await s.click('[data-menu=continue]');await s.page.waitForFunction(()=>EmberGame.state==='play'&&EmberGame.player.char==='bell');
   await s.back();active=await s.ev(()=>localStorage.getItem('ember:save'));
   console.log('PASS explicit browser shutdown and cold resume preserved main, hero and chest marker',after.run.time);
 }finally{await s.close()}
 for(const [w,h] of [[320,568],[844,390]]){
   s=await open(true,w,h);
   try{
     assert.match(await s.page.locator('.storage-note').first().innerText(),/临时保存/);
     await s.enter('lamp');await s.back();await s.click('[data-menu=settings]');await s.click('#archives');
     const [d]=await Promise.all([s.page.waitForEvent('download',{timeout:5500}),s.click('#archive-export')]);
     const archive=JSON.parse(fs.readFileSync(await d.path(),'utf8'));
     assert.equal(archive.journey.char,'lamp');assert.equal(archive.journey.stage,0);assert.equal(archive.clears,0);
     console.log('PASS disabled storage warning and download temporary run',w,h);
   }finally{await s.close()}
 }
 s=await open();try{
   assert.equal(await s.ev(()=>localStorage.getItem('ember:save')),active);
   console.log('PASS temporarily isolated run did not overwrite persisted save');
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 }finally{await s.close()}
})().finally(()=>{
 // Only the profile this invocation just created, never a supplied path.
 if(fs.realpathSync(folder)===ownFolder&&path.dirname(ownFolder)===ownRoot&&path.basename(ownFolder).startsWith('qa-')){
   fs.rmSync(ownFolder,{recursive:true,maxRetries:4,retryDelay:180});
 }
}).catch(error=>{console.error(error);process.exitCode=1});
