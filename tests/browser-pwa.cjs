'use strict';
// Real, unmodified dist in an ephemeral profile. Verify that a cold page can
// still start, decode the full soundtrack and reach the first stage offline.
const assert=require('node:assert/strict');
const {loadGame,createServer,listen}=require('../tools/serve-local.cjs');
const {session,chromium,opts}=require('./browser-kit.cjs');
const {version}=require('../tools/integrate-engine.cjs');
(async()=>{
 const routes=loadGame(),server=createServer(routes),url=await listen(server,0);
 let b;
 try{
  b=await chromium.launch(opts);
  const s=await session(b,1100,730,false,true,{},url);
  const {ctx,page,ev,click,shot}=s;
  const state=await ev(async()=>{
   const manifest=await (await fetch(document.querySelector('link[rel=manifest]').href)).json();
   const icon=async src=>{const img=new Image();img.src=src;await img.decode();return [img.naturalWidth,img.naturalHeight]};
   const apple=await icon(document.querySelector('link[rel=apple-touch-icon]').href);
   const social=await icon(document.querySelector('[property="og:image"]').content);
   return [EmberGame.version,manifest.display,manifest.orientation,apple,social,
    await Promise.all(manifest.icons.map(a=>icon(a.src))),(await navigator.serviceWorker.getRegistrations()).length];
  });
  assert.deepEqual(state.slice(0,4),[version,'fullscreen','landscape',[180,180]]);
  assert(state[4][0]>1000);assert.deepEqual(state.slice(5),[[[192,192],[512,512]],0]);
  await ev(async()=>{await caches.open('not-ember');localStorage.setItem('ember:road-lessons','6');});
  await click('[data-menu=settings]');
  // A failed installation leaves no partial cache and can be retried in place.
  const missing='/assets/music/warden2.mp3',entry=routes.get(missing);assert(entry);routes.delete(missing);
  await page.waitForSelector('#cache-game:enabled');await click('#cache-game');
  await page.waitForFunction(()=>/未完成/.test(document.querySelector('#offline-note').textContent),null,{timeout:12000,polling:60});
  assert.deepEqual(await ev(async()=>[await caches.keys(),!!navigator.serviceWorker.controller,localStorage.getItem('ember:road-lessons')]),[['not-ember'],false,'6']);
  routes.set(missing,entry);console.log('PASS interrupted download rolls back without losing progress');
  await page.waitForSelector('#cache-game:enabled');await click('#cache-game');
  await page.waitForFunction(()=>/已保存/.test(document.querySelector('#offline-note').textContent)&&!!navigator.serviceWorker.controller,
    null,{timeout:14000,polling:60});
  const files=await ev(async()=>{
    const cache=(await caches.keys()).find(n=>n.startsWith('ember-vault:'));
    return (await (await caches.open(cache)).keys()).map(req=>new URL(req.url).pathname).sort();
  });
  assert.deepEqual(files,[...routes.keys()].filter(k=>k!=='/'&&k!=='/offline.js').sort());
  await shot('stored');console.log('PASS PWA icon sizes, manual opt-in and',files.length,'cached files');
  await ctx.setOffline(true);await page.close();
  const cold=await ctx.newPage(),errors=[];cold.on('pageerror',e=>errors.push(e.message));
  cold.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))});
  const response=await cold.goto(url+'?offline=1');
  assert(response.fromServiceWorker());assert.equal(await cold.evaluate(()=>EmberGame.version),version);
  const hit=sel=>cold.locator(sel).first().click({timeout:5500});
  await hit('[data-menu=new]');await hit('#go');await hit('#talk-skip');await cold.locator('#minimap').waitFor({state:'visible',timeout:6500});
  assert(await cold.locator('#hud').isVisible());
  await cold.waitForFunction(()=>!document.querySelector('#scene-fade:not([hidden])')&&JSON.parse(localStorage.getItem('ember:save'))?.stage===0,null,{timeout:6000});
  const audio=await cold.evaluate(async version=>{
    const f=await fetch('assets/music/furnace.mp3?v='+version+'&part=run');
    return (await new OfflineAudioContext(2,48000,48000).decodeAudioData(await f.arrayBuffer())).duration;
  },version);
  const ranges=await cold.evaluate(async version=>{
    const result=[];
    for(const value of ['bytes=21-27','bytes=-5']){
      const response=await fetch('assets/music/furnace.mp3?v='+version,{headers:{Range:value}});
      result.push([response.status,response.headers.get('content-range'),Array.from(new Uint8Array(await response.arrayBuffer()))]);
    }
    return result;
  },version);
  const song=routes.get('/assets/music/furnace.mp3').data,n=song.length;
  assert.deepEqual(ranges,[[206,'bytes 21-27/'+n,[...song.subarray(21,28)]],[206,'bytes '+(n-5)+'-'+(n-1)+'/'+n,[...song.subarray(-5)]]]);
  console.log('PASS offline MP3 seeking, suffix and closed intervals');
  assert(audio>35);assert.deepEqual(errors,[]);
  assert.equal(await cold.evaluate(()=>localStorage.getItem('ember:road-lessons')),'6');
  console.log('PASS offline cold page, prologue, prison, MP3 decode and stored preferences');
  await ctx.setOffline(false);await cold.goto(url);await hit('[data-menu=settings]');
  await cold.waitForFunction(()=>document.querySelector('#cache-game')?.textContent.includes('移除'),null,{polling:60,timeout:4000});
  const original=await cold.evaluate(()=>localStorage.getItem('ember:save'));
  assert.equal(JSON.parse(original)?.stage,0);
  await hit('#cache-game');
  await cold.waitForFunction(()=>document.querySelector('#offline-note')?.textContent.includes('已移除'),null,{polling:60,timeout:5000});
  const left=await cold.evaluate(async()=>[(await navigator.serviceWorker.getRegistrations()).length,
    (await caches.keys()).filter(key=>key.startsWith('ember-vault:')).length,await caches.has('not-ember'),localStorage.getItem('ember:save')]);
  assert.deepEqual(left.slice(0,3),[0,0,true]);assert(left[3]===original,'offline removal changed the main save');assert.deepEqual(errors,[]);assert.deepEqual(s.errors,[]);
  // Even a request from the still-controlled document must leave it removed.
  await cold.evaluate(v=>fetch('assets/music/furnace.mp3?v='+v),version);
  assert.deepEqual(await cold.evaluate(()=>caches.keys()),['not-ember']);
  await cold.addInitScript(()=>{
    const orig=window.matchMedia.bind(window);
    window.matchMedia=s=>s.includes('display-mode: fullscreen')?{matches:true}:orig(s);
  });
  await cold.goto(url);await hit('[data-menu=settings]');
  await cold.waitForFunction(()=>document.querySelector('#cache-game:enabled')?.textContent.includes('保存'),null,{timeout:6500,polling:70});
  assert.deepEqual(await cold.evaluate(async()=>[await caches.keys(),!!navigator.serviceWorker.controller,localStorage.getItem('ember:save')]),[['not-ember'],false,original]);
  assert.deepEqual(errors,[]);
  await ctx.close();console.log('PASS removal preserves the save and unrelated caches');
 }finally{if(b)await b.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e.stack?.slice(0,780));process.exitCode=1});
