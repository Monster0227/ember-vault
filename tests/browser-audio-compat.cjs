'use strict';
// Simulate a media-element-only host. Use the real MP3s and the real playback
// clock, even when the first play() attempt is refused by an autoplay policy.
const assert=require('node:assert/strict');
const {session,chromium,opts,url}=require('./browser-kit.cjs');
(async()=>{
 const b=await chromium.launch(opts);
 try{
  for(const policy of ['absent','throws']){
    const s=await session(b,1120,700,false,false);
    const {page,ev,visit,click,key}=s;
    await page.addInitScript(denied=>{
      function Denied(){throw new DOMException('Unavailable','NotSupportedError');}
      Object.defineProperty(window,'AudioContext',{value:denied?Denied:undefined});
      Object.defineProperty(window,'webkitAudioContext',{value:undefined});
      window.mediaStarts=[];window.denyMedia=true;window.attempts=0;
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(...args){
        attempts++;
        if(denyMedia)return Promise.reject(new DOMException('Interact to play','NotAllowedError'));
        mediaStarts.push(this);return play.apply(this,args);
      };
    },policy==='throws');
    await visit();assert.equal(await ev(()=>attempts),0);
    await click('[data-menu=settings]');
    await page.waitForFunction(()=>attempts>=1,null,{timeout:4000});
    assert.match(await page.locator('#sound-status').innerText(),/Web Audio/);
    const tries=await ev(()=>attempts);await page.waitForTimeout(340);
    assert.equal(await ev(()=>attempts),tries,'A denied play must wait for another gesture');
    await ev(()=>{denyMedia=false;});await key('Escape');
    const playing=name=>mediaStarts.some(a=>a.src===emberAsset('assets/music/'+name+'.mp3')&&
      !a.paused&&!a.error&&a.loop&&a.volume>.005&&a.currentTime>.15);
    await page.waitForFunction(playing,'menu',{timeout:6000});
    await s.begin();await key('Escape');
    await page.waitForSelector('#minimap',{state:'visible',timeout:6500});
    await page.waitForFunction(playing,'prison',{timeout:6000});
    await page.waitForSelector('#scene-fade',{state:'hidden',timeout:6000});
    await click('#mute');await page.waitForFunction(()=>mediaStarts.every(a=>a.paused),null,{timeout:3000});
    await click('#mute');await page.waitForFunction(playing,'prison',{timeout:5000});
    await visit();await ev(()=>{denyMedia=false;});
    await click('[data-menu=post]');await click('#post-launch');
    await page.waitForFunction(()=>mediaStarts.some(a=>a.src===emberAsset('assets/music/furnace.mp3')&&
       !a.paused&&a.currentTime>=34.947&&a.volume>.005),null,{timeout:8000});
    if(policy==='absent'){
      // Windows WebKit can reject Blob or non-ASCII file URLs even though
      // the reported MIME type is playable. Link to the tested local host.
      await visit();await ev(()=>{HTMLMediaElement.prototype.play=()=>Promise.reject(new DOMException('Codec','NotSupportedError'));});
      await click('[data-menu=settings]');
      await page.waitForFunction(()=>document.querySelector('#sound-status').textContent.includes('启动本机服务'),null,{timeout:3800});
      console.log('PASS unsupported media shows alternate launch method');
    }
    assert.deepEqual(s.errors,[]);assert.deepEqual(s.issues,[]);
    if(url.startsWith('file:'))assert.deepEqual(s.network,[]);
    await s.close();console.log('PASS media fallback',policy,'autoplay retry, menu, prison, mute, resume and running coda');
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,820));process.exitCode=1});
