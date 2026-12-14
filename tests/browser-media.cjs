'use strict';
// Exercise the packaged game's own object URLs, codecs, scene playback and
// mute toggle, then sample real animation callbacks without a synthetic clock.
const assert=require('node:assert/strict');
const {chromium,opts,session,url,trackFirstFloor}=require('./browser-kit.cjs');
const {media:entries}=require('../tools/pack-offline.cjs');
(async()=>{
 const browser=await chromium.launch(opts);
 try{
   const s=await session(browser,1280,720,false,false),{page,ev,visit,click,key}=s;
   await page.addInitScript(trackFirstFloor);
   await page.addInitScript(()=>{
     window.worldPaints=0;window.blobs=[];
     const makeURL=URL.createObjectURL;
     URL.createObjectURL=function(data){blobs.push([data.type,data.size]);return makeURL.call(this,data)};
     window.musicPlays=[];window.bufferPlays=[];window.takes=[];
     const play=HTMLMediaElement.prototype.play,start=AudioBufferSourceNode.prototype.start;
     HTMLMediaElement.prototype.play=function(...args){musicPlays.push(this);return play.apply(this,args)};
     AudioBufferSourceNode.prototype.start=function(...args){
       if(this.buffer?.duration>2){bufferPlays.push(this);takes.push([this.loopStart,this.loopEnd,this.buffer.duration,args[1]]);}return start.apply(this,args);
     };
   });
   await visit();const packed=await ev(()=>typeof window.emberAsset==='function');
   const raw=!packed&&url.startsWith('file:');
   if(packed){
     const boot=await ev(()=>[blobs.map(b=>b[0]),document.querySelectorAll('[data-mime]').length]);
     assert.deepEqual(boot,[['image/webp'],entries.length-1]);console.log('PASS lazy first paint',boot);
   }
   const result=await ev(async entries=>{
     const address=window.emberAsset||(key=>key);
     const audio=new OfflineAudioContext(2,48000,48000);
     let seconds=0,pixels=0,tracks=0,images=0,minPeak=1;
     for(const file of entries){
       const url=address(file);
       if(file.endsWith('.mp3')){
         if(location.protocol==='file:'&&!window.emberAsset){
           const a=new Audio();a.preload='metadata';
           await new Promise((ok,no)=>{a.onloadedmetadata=ok;a.onerror=()=>no(Error(file));a.src=url});
           if(!(a.duration>=2&&Number.isFinite(a.duration)))throw Error(file);
           seconds+=a.duration;tracks++;a.removeAttribute('src');a.load();continue;
         }
         const bytes=await (await fetch(url)).arrayBuffer();
         const b=await audio.decodeAudioData(bytes);const pcm=b.getChannelData(0);let peak=0;
         for(let i=0;i<pcm.length;i+=67)peak=Math.max(peak,Math.abs(pcm[i]));
         if(!(peak>.005&&b.duration>=2))throw Error('Invalid music '+file);
         seconds+=b.duration;minPeak=Math.min(peak,minPeak);tracks++;
       }else{
         const img=new Image();img.src=url;await img.decode();
         if(!img.naturalWidth||!img.naturalHeight)throw Error('Invalid image '+file);
         images++;pixels+=img.naturalWidth*img.naturalHeight;
       }
     }
     return {images,tracks,seconds:Math.round(seconds),megapixels:Math.round(pixels/1e6),minPeak:location.protocol==='file:'&&!window.emberAsset?'metadata only':minPeak.toFixed(3)};
   },entries);
   assert.equal(result.images,25);assert.equal(result.tracks,22);
   console.log(raw?'PASS raw images and music metadata':'PASS decoded pixels and audio samples',result);
   await s.begin('lamp');await key('Escape');
   await page.waitForSelector('#minimap',{state:'visible',timeout:7000});
   const playing=()=>location.protocol==='file:'&&!window.emberAsset?
     musicPlays.some(a=>a.currentTime>.2&&!a.paused&&a.volume>.002&&!a.error&&a.loop):
     bufferPlays.some(a=>a.loop&&a.context.state==='running'&&a.context.currentTime>.35);
   await page.waitForFunction(playing,null,{timeout:6500});
   await page.waitForSelector('#scene-fade',{state:'hidden',timeout:5000});
   await click('#mute');
   await page.waitForFunction(()=>localStorage.getItem('ember:muted')==='1'&&musicPlays.every(a=>a.paused)&&
     bufferPlays.every(a=>a.context.state!=='running'),null,{timeout:3500});
   const plays=await ev(()=>musicPlays.length);await click('#mute');await page.waitForFunction(playing,null,{timeout:4500});
   if(raw)assert(await ev(n=>musicPlays.length>n,plays));else assert.equal(await ev(()=>musicPlays.length),0);
   console.log('PASS audible music source advances, mute suspends it and unmute restarts it');
   await page.keyboard.down('d');await page.keyboard.down('j');
   const frames=await ev(duration=>new Promise(resolve=>{
     const t0=performance.now(),from=floorX,baseline=worldPaints;
     let prev=0;const deltas=[];
     const count=now=>{
       if(prev)deltas.push(now-prev);
       prev=now;
       if(now-t0<duration)return requestAnimationFrame(count);
       deltas.sort((a,b)=>a-b);
       resolve({ms:Math.round(now-t0),worldDraws:worldPaints-baseline,frames:deltas.length,fps:+(1000*deltas.length/(now-t0)).toFixed(2),
         p95ms:+deltas[Math.floor(deltas.length*.95)].toFixed(2),distance:from==null?null:Math.round(from-floorX)});
     };requestAnimationFrame(count);
   }),3200);
   await page.keyboard.up('d');await page.keyboard.up('j');
   console.log('Measured 1280x720 headless browser callbacks, not device FPS',frames);
   assert(frames.distance>110&&frames.frames>25);
   assert(frames.worldDraws>25&&frames.worldDraws<=(frames.ms*.06+4),'redundant or missing world draws');
   await visit();await click('[data-menu=post]');await click('#post-launch');
   if(raw){
     await page.waitForFunction(()=>musicPlays.some(a=>a.src.includes('part=run')&&a.currentTime>=34.94&&!a.paused),null,{timeout:7000});
   }else{
     await page.waitForFunction(()=>takes.some(([start,end,duration,offset])=>Math.abs(start-34.947)<.001&&Math.abs(end-duration)<.001&&Math.abs(offset-start)<.001),null,{timeout:7000});
     assert.equal(await ev(()=>musicPlays.length),0);
   }
   console.log('PASS running suite',raw?'media fallback':'Web Audio loop','from 34.947 s');
   assert.deepEqual(s.errors,[]);assert.deepEqual(s.issues,[]);
   if(url.startsWith('file:'))assert.deepEqual(s.network,[]);
   else assert(s.network.every(u=>new URL(u).origin===new URL(url).origin));
   console.log('PASS movement, real-time callbacks and no requests outside the package');
   await s.close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
