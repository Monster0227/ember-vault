'use strict';
const assert=require('node:assert/strict');
const {chromium,opts,session,url}=require('./browser-lab.cjs');

function verify(s){
  assert.deepEqual(s.errors,[]);assert.deepEqual(s.issues,[]);
  if(url.startsWith('file:'))assert.deepEqual(s.network,[]);
  else assert(s.network.every(u=>new URL(u).origin===new URL(url).origin));
}
async function keyboard(b){
  const s=await session(b,1280,720),{page,ev,step,key,click,visit,shot}=s;
  try{
    assert.equal(await ev(()=>document.activeElement.dataset.menu),'new');
    await key('Enter');
    assert.equal(await page.locator('[data-char]').count(),6);
    assert.deepEqual(await page.locator('[data-char]:not(.locked)').evaluateAll(cards=>cards.map(b=>b.dataset.char)),['lamp']);
    for(const id of ['bell','bow','iris','moth']){
      await click('[data-char='+id+']');assert(await page.locator('#go').isDisabled(),id);
    }
    await click('[data-char=kite]');assert.match(await page.locator('#go').innerText(),/逐风跑酷/);
    await shot('locked');await key('Escape');await click('[data-menu=settings]');
    await page.locator('[data-slider=vol]').focus();await key('ArrowLeft');
    assert.equal(await ev(()=>Number(document.querySelector('[data-slider=vol]').value)),95,'range keyboard handling');
    const bind='[data-bind=jump][data-slot="1"]';
    await click(bind);
    const pos=()=>ev(()=>[document.querySelector('.modal-body').scrollTop,document.activeElement.dataset.bind]);
    const start=await pos();assert(start[0]>50);assert.equal(start[1],'jump');
    await key('j');assert.match(await ev(()=>document.querySelector('.bind-error').innerText),/备用键/);
    assert(Math.abs((await pos())[0]-start[0])<10);
    await shot('conflict');await click(bind);await key('x');
    assert.equal(await ev(()=>document.activeElement.innerText),'X');
    await visit();await key('Enter');await click('#go');await key('Escape');await step(70);
    assert.equal(await ev(()=>EmberGame.state),'play');
    const startingX=await ev(()=>EmberGame.player.x);
    await page.keyboard.down('d');await key('x');await step(12);
    assert(await ev(x=>EmberGame.player.x>x+24&&EmberGame.player.jumps===1,startingX));
    await ev(()=>window.dispatchEvent(new Event('blur')));
    assert(await ev(()=>EmberGame.paused));const atPause=await ev(()=>EmberGame.player.x);
    await step(120);assert.equal(await ev(()=>EmberGame.player.x),atPause);
    await page.keyboard.up('d');await key('Escape');await step(4);assert(!await ev(()=>EmberGame.paused));
    await key('Tab');assert.equal(await ev(()=>EmberGame.state),'bag');
    await key('ArrowRight');await shot('codex');await key('m');assert.equal(await ev(()=>EmberGame.state),'map');
    await shot('map');await key('ArrowRight');await shot('world');await key('ArrowRight');
    assert(await page.locator('.travel-book').count());await shot('journal');await key('Enter');
    assert.equal(await ev(()=>JSON.parse(localStorage.getItem('ember:save')).run.marker),'chest:0:0');
    await step(75);await shot('marker');
    await click('#pause');await click('#alt-1');await click('#keys-reset');await key('Escape');
    assert(await ev(()=>EmberGame.paused));await key('Escape');assert(!await ev(()=>EmberGame.paused));
    assert.equal(await ev(()=>JSON.parse(localStorage.getItem('ember:settings')).keys.jump.length),1);
    verify(s);console.log('PASS keyboard navigation, binding conflicts, slider, pause, map, codex and keyboard reset');
  }finally{await s.close()}
}
async function controls(s,where){
  const result=await s.ev(()=>{
    const boxes=[],problems=[];
    for(const el of document.querySelectorAll('#touch button,#pad,#map-btn,#pause,#bag-btn')){
      const r=el.getBoundingClientRect();
      if(!r.width||!r.height||getComputedStyle(el).visibility==='hidden')continue;
      const name=el.id||el.dataset.action;
      if(r.left<-.6||r.top<-.6||r.right>innerWidth+.6||r.bottom>innerHeight+.6)problems.push([name,'clipped',r.toJSON()]);
      const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      if(!el.contains(hit))problems.push([name,'covered by',hit?.id||hit?.className]);
      for(const b of boxes){
        const w=Math.min(r.right,b.right)-Math.max(r.left,b.left),h=Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top);
        if(w>0&&h>0&&(w*h)>.23*Math.min(r.width*r.height,b.width*b.height))problems.push([name,b.name,'overlap',w,h]);
      }
      boxes.push({...r.toJSON(),name});
    }
    return {problems,count:boxes.length};
  });
  assert.deepEqual(result.problems,[],where+': '+JSON.stringify(result.problems));assert(result.count>=8,where);
}
async function touch(b,w,h,dpr){
  const s=await session(b,w,h,true,true,{deviceScaleFactor:dpr}),{page,ctx,ev,step,click,shot,visit}=s;
  const cdp=await ctx.newCDPSession(page);
  const finger=async (selector,id,dx=.5)=>{
    const rect=await page.locator(selector).boundingBox();assert(rect,selector);
    return {id,x:Math.round(rect.x+rect.width*dx),y:Math.round(rect.y+rect.height/2),radiusX:3,radiusY:3};
  };
  const send=(type,points=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  const move=async()=>{
    const pad=await finger('#pad',1,.82),jump=await finger('.actions .jump',2),attack=await finger('.actions .attack',3);
    const start=await ev(()=>[EmberGame.player.x,EmberGame.player.y]);
    await send('touchStart',[pad]);await step(4);await send('touchStart',[pad,jump]);await step(4);
    await send('touchStart',[pad,jump,attack]);await step(4);
    const now=await ev(()=>{const p=EmberGame.player;return [p.x,p.y,p.attack,p.jumps,document.querySelectorAll('#touch .held').length]});
    assert(now[0]>start[0]+15&&now[1]<start[1]-20&&now[2]>0&&now[3]===1&&now[4]===2,JSON.stringify({w,h,start,now}));
    await send('touchEnd');await step(65);
    assert.deepEqual(await ev(()=>[document.querySelectorAll('#touch .held').length,document.getElementById('knob').style.transform,EmberGame.player.ground]),[0,'',true]);
    await send('touchStart',[pad]);await step(6);await send('touchCancel');await step(30);
    assert.equal(await ev(()=>EmberGame.player.vx),0,'cancel releases the stick');
  };
  try{
    await shot('home');await s.begin();await s.skip();await step(25);
    await controls(s,w+' intro');await move();await shot('intro');
    await click('#map-btn');await shot('map');await click('[data-mtab=world]');await shot('world');await click('[data-mtab=journal]');
    await shot('journal');assert(await ev(()=>[...document.querySelectorAll('.travel-book,.road-entry,.map-tools')].every(el=>el.scrollWidth<=el.clientWidth+1)));
    await click('#map-close');
    const before=await ev(()=>[EmberGame.stage,EmberGame.player.hp,EmberGame.player.char]);
    await page.setViewportSize({width:h,height:w});await page.waitForTimeout(200);await step(5);
    assert.deepEqual(await ev(()=>[EmberGame.stage,EmberGame.player.hp,EmberGame.player.char]),before);
    await controls(s,w+' rotated');await shot('rotated');
    await click('#pause');assert(await ev(()=>EmberGame.paused));await click('#main-action');await step(5);
    assert(!await ev(()=>EmberGame.paused));
    await page.setViewportSize({width:w,height:h});await visit();
    const save=await ev(()=>localStorage.getItem('ember:save'));assert(save);
    await ev(()=>{localStorage.setItem('ember:clears','2');localStorage.setItem('ember:boons',JSON.stringify(['flask','skin']));});
    await visit();await click('[data-menu=trials]');
    assert.deepEqual(await page.locator('[data-bearer]').evaluateAll(cards=>cards.map(b=>b.dataset.bearer)),['lamp','bell','bow']);
    await click('[data-duel="4"]');await click('[data-bearer=bow]');await shot('trials');
    await click('#duel-go');await step(104);await shot('battle');
    assert.deepEqual(await ev(()=>[EmberGame.state,EmberGame.stage,EmberGame.player.char]),['play',1,'bow']);
    await controls(s,w+' trial');await click('#pause');await step(2);await shot('trial-pause');
    assert(await ev(()=>EmberGame.paused));await visit();assert.equal(await ev(()=>localStorage.getItem('ember:save')),save);
    await click('[data-menu=continue]');await step(5);assert.equal(await ev(()=>EmberGame.player.char),'lamp');
    verify(s);console.log('PASS',w+'x'+h,'@'+dpr,'multi-touch, cancellation, rotation, control targets, trial and preserved journey');
  }finally{await s.close()}
}
(async()=>{
  const b=await chromium.launch(opts);
  try{
    if(!process.env.TOUCH_ONLY)await keyboard(b);
    for(const [w,h,dpr] of [[390,844,2],[844,390,1],[568,320,1],[320,568,1],[768,1024,1]]){
      if(!process.env.ONLY_WIDTH||w===Number(process.env.ONLY_WIDTH))await touch(b,w,h,dpr);
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
