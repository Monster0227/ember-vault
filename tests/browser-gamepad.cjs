'use strict';
// Browser API mock only. No virtual driver is installed on the host. The first
// pass is the real release. The second reads hero motion in a temporary lab.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium,opts,session,url}=require('./browser-kit.cjs');
const {fixture}=require('./fixture.cjs');
async function setup(browser,where){
 const s=await session(browser,1240,740,false,true,{},where);
 await s.page.addInitScript(()=>{
    window.vibrations=[];window.connected=false;
    const device={id:'Virtual standard controller',index:0,connected:true,mapping:'standard',
      axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false})),
      vibrationActuator:{playEffect(name,options){vibrations.push([name,options]);return Promise.reject(new Error('motor unavailable'))}}};
    Object.defineProperty(navigator,'getGamepads',{value:()=>connected?[device]:[]});
    window.movePad=({buttons=[],axes=[0,0],frames=2,online=true,standard=true})=>{
      window.connected=online;device.mapping=standard?'standard':'';
      device.axes=axes;device.buttons.forEach((b,i)=>{b.pressed=buttons.includes(i);b.value=b.pressed?1:0});
      tick(frames);
    };
 });
 await s.visit();
 const play=(buttons=[],frames=2,axes=[0,0],extra={})=>s.ev(p=>movePad(p),{buttons,frames,axes,...extra});
 const tap=async i=>{await play(Array.isArray(i)?i:[i]);await play()};
 const focus=q=>s.ev(q=>document.activeElement?.matches(q),q);
 return {...s,play,tap,focus};
}
(async()=>{
 const b=await chromium.launch(opts);
 try{
  {
   const s=await setup(b,url);
   const {play,tap,focus,ev,shot,page,step}=s;
   assert.deepEqual(await ev(()=>Object.keys(EmberGame)),['version']);
   await play([0],4,[0,0],{standard:false});
   assert(await focus('[data-menu=new]'),'nonstandard pad incorrectly activated');
   await play([],10,[.11,.32]);assert(await focus('[data-menu=new]'));
   await play([13],12);assert(await focus('[data-menu=chapters]'));
   await play([13],15);assert(await focus('[data-menu=post]'));
   await play();await tap(12);await tap(12);await shot('pad-home');
   assert(await focus('[data-menu=new]'));await tap(0);assert(await focus('[data-char=lamp]'));
   await tap(15);assert(await focus('[data-char=bell]'));assert(await page.locator('#go').isDisabled());
   await tap(14);await tap(0);assert(await page.locator('#talk').isVisible());
   await tap(9);assert(await page.locator('#main-action').isVisible());await tap(9);
   await tap(1);await step(85);assert(await page.locator('#minimap').isVisible());
   await tap(10);assert(await page.locator('#bag-close').isVisible());
   await tap(5);assert(await focus('[data-tab=dex]'));await tap(4);assert(await focus('[data-tab=bag]'));
   await tap(8);assert(await page.locator('#map-close').isVisible());await tap(1);
   await play([],44,[.98,0]);await play([],3,[0,0],{online:false});
   assert(await page.locator('#main-action').isVisible(),'disconnect did not pause');
   await play([9],5);assert(await page.locator('#main-action').isVisible(),'reconnect should wait for neutral');
   await play();await tap(9);assert(!await page.locator('#main-action').isVisible());
   await tap(9);await tap(13);await tap(13);assert(await focus('#alt-1'));await tap(0);
   assert(await page.locator('.settings').isVisible());
   for(let i=0;i<12&&!await focus('[data-slider=vol]');i++)await tap(13);
   assert(await focus('[data-slider=vol]'));await tap(14);
   assert.equal(await page.locator('[data-slider=vol]').inputValue(),'95');
   await tap(1);assert(await page.locator('#main-action').isVisible());
   assert.deepEqual(s.errors,[]);assert.deepEqual(s.issues,[]);await s.close();
   console.log('PASS release controller navigation, remapping isolation, map, bag, sliders, disconnect and reconnect');
  }
  {
   const s=await setup(b,pathToFileURL(fixture(process.argv[2])).href);
   const {ev,play,tap,click,key}=s;
   await click('[data-menu=tutorial]');await play([],25);
   const hero=()=>ev(()=>{const p=EmberGame.player;return {x:p.x,y:p.y,jumps:p.jumps,roll:p.roll,dash:p.dash,ring:p.ringT,souls:EmberGame.flying,attack:p.attack,hp:p.hp,max:p.max}});
   const idle=await hero();await play([],30,[.25,-.24]);assert.equal((await hero()).x,idle.x);
   await play([],22,[.94,0]);assert((await hero()).x>idle.x+30);await play([0],7,[.88,0]);
   const jump=await hero();assert(jump.y<idle.y-16);await play();await play([0],4);
   assert.equal((await hero()).jumps,2);await play([],80);await play([2],3);assert((await hero()).attack>0);
   await play([],45);await play([7],2);assert((await hero()).roll>0);
   await play([],56);await play([1],2);assert((await hero()).roll>0);await play([],65);
   for(const n of [2,3,1]){
     await play([6,n],1);const cast=await hero();assert([0,cast.souls,cast.dash,cast.ring][n]>0,'missing LT combo '+n);assert(cast.roll<=0);
     await play([n],5);assert((await hero()).attack<=0);await play([],140);
   }
   await ev(()=>{EmberGame.player.inv=0;EmberGame.checkHurt()});
   assert(await ev(()=>vibrations.length>0&&vibrations[0][0]==='dual-rumble'));
   await tap(4);assert.equal((await hero()).hp,idle.max);
   const prior=await ev(()=>EmberGame.selection);await tap(11);
   assert.notEqual(await ev(()=>EmberGame.selection),prior);await tap(5);
   const used=await ev(()=>[EmberGame.selection,EmberGame.itemCast,document.querySelector('#notice').textContent]);
   assert.deepEqual(used.slice(0,2),['knife',true],JSON.stringify(used));assert.match(used[2],/掷出/);await key('b');
   assert(!await ev(()=>document.documentElement.classList.contains('using-pad')));
   assert.deepEqual(s.errors,[]);await s.close();
   console.log('PASS lab analog movement, double jump, roll, attack, three chords, item, healing and vibration request');
  }
  {
   const s=await session(b,1024,720,false,true,{},url);
   await s.page.addInitScript(()=>{
     window.padCalls=0;Object.defineProperty(navigator,'getGamepads',{value:()=>{
       padCalls++;throw new DOMException('Denied','SecurityError');
     }});
   });
   await s.visit();await s.step(90);await s.key('Enter');
   assert.equal(await s.ev(()=>padCalls),1);assert(await s.page.locator('#go').isVisible());
   await s.step(112);assert.equal(await s.ev(()=>padCalls),2);assert.deepEqual(s.errors,[]);
   await s.close();console.log('PASS denied gamepad policy, keyboard intact and retries rate limited');
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1});
