'use strict';
// Usage: node tests/browser-upgrade.cjs <previous-dist> [new-dist-or-single-file]
// Real browser profile, temporary loopback origin. Switch the server's in-memory
// package only, keeping the browser and its save slots open across the upgrade.
const path=require('node:path'),assert=require('node:assert/strict');
const {version}=require('../tools/integrate-engine.cjs');
const {loadGame,createServer,listen}=require('../tools/serve-local.cjs');
(async()=>{
  const source=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'../dist');
  const target=process.argv[3]?path.resolve(process.argv[3]):path.resolve(__dirname,'../dist');
  const routes=loadGame(source),next=loadGame(target);
  const server=createServer(routes),url=await listen(server,0);process.env.TEST_URL=url+'?v=37';
  let b;
  try{
    const {session,chromium,opts,trackFirstFloor}=require('./browser-kit.cjs');b=await chromium.launch(opts);
    const s=await session(b,1280,760),{page,visit,click,ev,step,shot}=s;
    const slots=()=>ev(()=>['ember:save','ember:selected-save'].map(k=>localStorage.getItem(k)));
    const old=await ev(()=>EmberGame.version);
    await page.addInitScript(trackFirstFloor);
    if(old==='6.1'||old==='6.2'||old===version){
      await ev(()=>{localStorage.setItem('ember:clears','1');localStorage.setItem('ember:boons',JSON.stringify(['flask']));});
      await visit();
    }
    await s.begin('bell');await s.skip();
    const oldState=await ev(()=>{
      const here=()=>floorX==null?0:837-floorX;
      const saved=()=>JSON.parse(localStorage.getItem('ember:save'));
      const key=(code,held)=>window.dispatchEvent(new KeyboardEvent(held?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
      let jumpAt=-1,assist=0;
      for(let n=0;n<700;n++){
        if(!document.getElementById('talk').hidden){key('Escape',true);key('Escape',false);tick(1);continue;}
        key('KeyD',true);key('KeyJ',true);
        if(jumpAt===-1&&here()>604){jumpAt=n;key('Space',true);}
        if(jumpAt>=0&&n-jumpAt===25)key('Space',false);
        if(saved()?.checkX!=null)break;
        tick(1);assist++;
      }
      for(const code of ['KeyD','KeyJ','Space'])key(code,false);
      tick(6);return {x:here(),jumpAt,check:saved()?.checkX,assist};
    });
    assert(oldState.check!=null,JSON.stringify(oldState));
    await click('#pause');await click('#alt-2');
    assert(await page.locator('[data-menu=new]').isVisible());
    const [main]=await slots();assert(main);const m=JSON.parse(main);assert.equal(m.char,'bell');assert.equal(m.stage,0);
    await click('[data-menu=chapters]');await click('[data-level="2"]');await step(80);await visit();
    const [journey,selected]=await slots();assert.equal(journey,main);const route=JSON.parse(selected);assert.equal(route.stage,6);
    routes.clear();for(const [k,v] of next)routes.set(k,v);
    await visit();assert.equal(await ev(()=>EmberGame.version),version);assert.deepEqual(await slots(),[main,selected]);
    // Re-read the roster written during migration on a second, cold page load.
    await visit();assert.deepEqual(await slots(),[main,selected]);
    await shot('migrated');
    // A pre-gate journey must remain playable without unlocking unrelated heroes.
    await click('[data-menu=new]');
    assert.deepEqual(await page.locator('[data-char]:not(.locked)').evaluateAll(cards=>cards.map(b=>b.dataset.char)),['lamp','bell']);
    await click('[data-char=bell]');assert(await page.locator('#go').isEnabled());await s.key('Escape');
    await click('[data-menu=continue]');await step(18);
    assert(await page.locator('#hud').isVisible());assert.match(await page.locator('#zone').textContent(),/沉钟监牢/);
    const x=await ev(()=>837-floorX);assert(Math.abs(x-m.checkX-20)<2,'resumed at '+x);
    assert.equal(JSON.parse((await slots())[0]).char,'bell');
    assert.equal((await slots())[1],selected);
    await click('#pause');await click('#alt-2');const after=(await slots())[0];
    await click('[data-menu=chapters]');await click('[data-resume-level]');await step(4);
    assert.match(await page.locator('#zone').textContent(),/落日城墙/);assert.equal((await slots())[0],after);
    assert.deepEqual(s.errors,[]);assert(s.network.every(src=>src.startsWith(url)));
    assert.equal((await fetch(url+'?v=37',{method:'HEAD'})).status,200);
    assert.equal((await fetch(url+'README.md')).status,404);
    assert.equal((await fetch(url,{method:'POST'})).status,405);
    console.log('PASS same-origin browser upgrade',old,'to',version,'checkpoint',m.checkX,'lit',m.run.litWicks,
      'main and free-selection resume, read-only server on loopback');
  }finally{if(b)await b.close();server.closeAllConnections();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
