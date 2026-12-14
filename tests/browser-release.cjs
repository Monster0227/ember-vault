'use strict';
// Exercise the actual player deliverable, without the simulation or browser adapters.
const assert=require('node:assert/strict'),{pathToFileURL,fileURLToPath}=require('node:url'),path=require('node:path');
const {opts,chromium,session,url}=require('./browser-kit.cjs');
const {version}=require('../tools/integrate-engine.cjs');
const {createServer,listen,loadGame}=require('../tools/serve-local.cjs');
const disk=pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href;
async function check(b,where,label){
 const s=await session(b,1300,768,false,true,{},where);
 const {ev,click,step,key,shot,page}=s;
 const controls=async()=>ev(()=>[document.getElementById('panel').getAttribute('role'),
   document.getElementById('panel').getAttribute('aria-modal'),document.getElementById('hud').inert,document.getElementById('touch').inert]);
 const active=sel=>ev(q=>document.activeElement?.matches(q),sel);
 const dialog=async sel=>{
   assert.deepEqual(await controls(),['dialog','true',true,true]);
   assert(await ev(()=>!!document.querySelector('#panel[aria-label]')?.getAttribute('aria-label')?.trim()));
   assert.equal(await page.locator('[role=dialog]').count(),1);
   if(sel)assert(await active(sel),'Expected focus '+sel+', got '+await ev(()=>document.activeElement.outerHTML.slice(0,110)));
 };
 const closed=async()=>assert(await ev(()=>document.querySelector('#panel').hidden&&
     !document.querySelector('#hud').inert&&!document.querySelector('#touch').inert));
 const tabTo=async selector=>{
   for(let n=0;n<80;n++){
     if(await active(selector))return;
     await key('Tab');assert(await active('#panel *'),'lost keyboard focus reaching '+selector);
   }
   throw Error('unreachable '+selector);
 };
 try{
  await page.addInitScript(()=>{window.__EMBER_QA__=true;});
  await s.visit(where.split('?')[0]+'?preview=all');
  assert.deepEqual(await ev(()=>[EmberGame.version,Object.isFrozen(EmberGame),Object.keys(EmberGame),
    typeof window.EmberCore,typeof window.test,typeof window.emberExhibit]),[version,true,['version'],'undefined','undefined','undefined']);
  assert.deepEqual(await controls(),['region',null,false,false]);
  await step(6);await shot('home');await key('Enter');
  await dialog();assert.deepEqual(await page.locator('[data-char]:not(.locked)').evaluateAll(el=>el.map(c=>c.dataset.char)),['lamp']);
  await shot('roster');await key('Escape');assert(await active('[data-menu=new]'));
  await click('[data-menu=codex]');await dialog('[data-tab=dex]');
  await key('ArrowRight');await dialog('[data-tab=lore]');await key('ArrowLeft');await dialog('[data-tab=dex]');
  await key('ArrowDown');await tabTo('[data-dex]');await key('Space');
  assert.match(await page.locator('#dex-detail').innerText(),/没得到|还没|。/);
  await key('Escape');assert(await active('[data-menu=codex]'));await click('[data-menu=settings]');await dialog();
  await click('#archives');await dialog('#archive-export');await key('Escape');await key('Escape');assert(await active('[data-menu=settings]'));
  await click('[data-menu=tutorial]');await step(82);
  if(await page.locator('#talk-skip').isVisible()){await click('#talk-skip');await step(65)}
  await key('Tab');await dialog('[data-sel]:not(:disabled)');await shot('bag');
  await tabTo('[data-sel=knife]');await key('Enter');await dialog('[data-sel=knife]');
  assert.equal(await page.locator('[data-sel=knife]').getAttribute('aria-pressed'),'true');
  await key('ArrowRight');await dialog('[data-tab=dex]');await tabTo('[data-dex]');await key('Enter');
  assert.notEqual(await page.locator('#dex-detail').innerText(),'得到过的东西会画在这面墙上。');
  await key('ArrowLeft');await tabTo('[data-practice="1"]');await key('Space');await step(3);await closed();
  assert(await page.locator('#skill-practice').isVisible());
  await key('m');await dialog('[data-mtab=area]');await key('ArrowRight');await dialog('[data-mtab=world]');
  await key('Tab');assert(await active('#map-close'));await key('Shift+Tab');await dialog('[data-mtab=world]');
  await key('b');await dialog();await key('b');await closed();
  await key('Escape');await dialog();await key('Escape');await closed();
  assert.deepEqual(s.errors,[]);assert.deepEqual(s.issues,[]);
  if(where.startsWith('file:'))assert.deepEqual(s.network,[]);
  else assert(s.network.every(x=>new URL(x).origin===new URL(where).origin));
  console.log('PASS production',label,'immutable API, preview disabled, keyboard, dialogs, practice, touch isolation');
 }finally{await s.close()}
}
(async()=>{
 const browser=await chromium.launch(opts);
 let server;
 try{
  for(const where of new Set([disk,url]))await check(browser,where,where===disk?'dist':'offline HTML');
  server=createServer(loadGame());const address=await listen(server,0);await check(browser,address,'loopback');
  if(url!==disk&&url.startsWith('file:')){
    server.closeAllConnections();server.close();server=createServer(loadGame(fileURLToPath(url)));
    await check(browser,await listen(server,0),'single HTML + CSP');
  }
  const noJS=await browser.newContext({javaScriptEnabled:false});const page=await noJS.newPage();
  for(const where of new Set([disk,url])){
    await page.goto(where);assert(await page.locator('.offline-help').isVisible());assert(!await page.locator('#stage').isVisible());
  }
  await noJS.close();console.log('PASS no-script launch help');
 }finally{await browser.close();server?.close()}
})().catch(e=>{console.error(e.stack?.slice(0,1200));process.exitCode=1});
