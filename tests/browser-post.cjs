'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {chromium,opts,session,url}=require('./browser-lab.cjs');
// Read geometry through the same VM module that drives the real course.
const route=JSON.parse(JSON.stringify(require('./harness.cjs')().t.postCourse()));
function runCourse(course,key,step,game,capture){
  const {panels,exit,w}=course,tiles=[{x:0,w:355,y:480},...panels,{x:w-478,y:480,w:478}];
  let index=0,flying=false,input={},frames=0;
  const set=(k,v)=>{if(!!input[k]!==v){key(k,v);input[k]=v}};
  const coords=(p)=>[index,Math.round(p.x),Math.round(p.y),p.jumps,p.ground,game.courier.seals,game.courier.falls];
  while(frames<5400&&game.state==='play'){
    const p=game.player,x=p.x+p.w/2,flight=tiles[index+1];
    if(game.courier.falls)throw Error('Dropped at '+coords(p));
    if(flying&&p.ground){index++;flying=false;if(capture)capture(coords(p));continue;}
    if(!flying&&flight&&p.ground&&x>=tiles[index].x+tiles[index].w-23)flying=true;
    let target=flying?flight.x+flight.w/2+(flight.kind==='x'?22:0):exit+50;
    set('KeyD',x<target-6);set('KeyA',x>target+6);
    set('Space',flying&&(p.ground||p.vy<0||(p.jumps===1&&p.vy>50)));
    step();frames++;
  }
  for(const k of Object.keys(input))set(k,false);
  return {state:game.state,counts:coords(game.player),frames};
}
async function check(b,width,height,touch){
  const s=await session(b,width,height,touch),{ev,click,page,key,step,visit,shot}=s;
  try{
    const unlocked=()=>ev(()=>[...document.querySelectorAll('[data-char]:not(.locked)')].map(a=>a.dataset.char));
    await shot('home');await click('[data-menu=new]');await shot('heroes');assert.deepEqual(await unlocked(),['lamp']);
    await click('[data-char=iris]');assert(await page.locator('#go').isDisabled());
    await click('[data-char=kite]');await click('#go');await shot('post-menu');
    await click('#post-launch');await step(3);await shot('post');
    assert.equal(await ev(()=>EmberGame.courier.seals),0);
    if(touch){
      await click('#touch .jump');await step(6);
      assert(await ev(()=>EmberGame.player.jumps===1));
      await click('#touch .jump');await step(4);
      assert(await ev(()=>EmberGame.player.jumps===2));
      await click('#pause');await step(3);assert(await ev(()=>EmberGame.paused));await click('#alt-2');await step(4);
      assert(await ev(()=>!EmberGame.courier&&EmberGame.state==='menu'));
    }else{
      await page.keyboard.down('d');await step(94);await page.keyboard.up('d');
      assert.equal(await ev(()=>EmberGame.courier.falls),1);
      await ev(()=>window.dispatchEvent(new Event('blur')));const at=await ev(()=>EmberGame.courier.time);await step(90);
      assert.equal(await ev(()=>EmberGame.courier.time),at);
      await click('#alt-2');await step(3);
      await s.begin();await s.skip();await step(40);
      await visit();const before=await ev(()=>localStorage.getItem('ember:save'));assert(before);
      await click('[data-menu=post]');await click('#post-launch');await step(5);
      await page.addScriptTag({content:runCourse.toString()});
      const result=await ev(course=>runCourse(course,(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true})),()=>tick(1),EmberGame),route);
      assert.equal(result.state,'win');assert.deepEqual(result.counts.slice(-2),[18,0]);
      assert.equal(await ev(()=>localStorage.getItem('ember:save')),before);await shot('post-won');
      await click('#post-bearer');assert.deepEqual(await unlocked(),['lamp','kite']);
      assert(await page.locator('[data-char=kite].chosen').count());await shot('courier');
      await visit();await s.begin('kite');await click('#replace-journey');await s.skip();await step(45);
      assert.deepEqual(await ev(()=>[EmberGame.player.char,EmberGame.embers,EmberGame.state]),['kite',120,'play']);
      await shot('kite-play');
    }
    assert.deepEqual(s.errors,[]);assert.deepEqual(s.issues,[]);
    if(url.startsWith('file:'))assert.deepEqual(s.network,[]);
    console.log('PASS',width,height,touch?'touch double jump and return':'full delivery, 18 stamps, no falls, main save preserved, courier and 120 embers');
  }finally{await s.close();}
}
(async()=>{const b=await chromium.launch(opts);try{
  for(const size of [[844,390,true],[320,568,true],[390,844,true],[1280,720,false]])await check(b,...size);
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
