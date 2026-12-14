'use strict';
// Browser input run. The driver reads level geometry from the same JS as the
// test suite. In the browser it observes the HUD, player and visible enemies.
// No code injection into game logic, teleportation, HP or inventory edits.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium,opts,file}=require('./browser-lab.cjs');
const hero=process.env.EMBER_HERO||'lamp',order=['lamp','bell','bow','iris','moth'];
const clears=hero==='kite'?0:order.indexOf(hero);
assert(clears>=0,'Unknown hero '+hero);
const data={rooms:JSON.parse(JSON.stringify(require('./harness.cjs')().t.STAGES))};
function drive({rooms,lantern,returned,cinema}){
 const g=window.EmberGame;
 if(cinema){window.storyLines=new Map();window.speechFrames=window.cinemaFrames=0;}
 const down=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));
 const up=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true,cancelable:true}));
 const tap=code=>{down(code);up(code)};
 let last=-1,frames=0,queuedJump=false,stuck=0,px=0,rested=false,shopped=false,until=0,deaths=0,wins=0,doors=0;
 const seen=new Set(),music=new Set(),milestones=new Set();
 let fieldLog='';
 function tick(){
   if(g.stage!==last){last=g.stage;frames=0;rested=shopped=false;until=0;seen.add(last);px=0;stuck=0;}
   const room=rooms[g.stage],p=g.player;
   music.add(g.music);frames++;
   if(frames>60*(cinema?400:190))throw Error('Blocked '+JSON.stringify([g.stage,g.state,p.x,p.y,p.hp,document.querySelector('#zone').innerText,g.talking,fieldLog]));
   if(g.talking){
     if(!cinema)tap('Escape');
     else{
       window.speechFrames++;
       const panel=document.getElementById('talk');
       if(!panel.hidden&&window.speechFrames%12===0&&!panel.classList.contains('typing')){
         const line=document.getElementById('talk-text').innerText;
         if(line&&!window.storyLines.has(line))window.storyLines.set(line,panel.outerHTML);
       }
     }
     until=0;return;
   }
   if(g.state==='win'){if(document.querySelector('#ng'))return 'done';if(cinema)window.cinemaFrames++;else tap('Enter');return;}
   if(g.state==='dead'){deaths++;document.querySelector('#main-action').click();return;}
   if(g.state==='cine'){if(cinema)window.cinemaFrames++;else if(frames%50===0)tap('Enter');return;}
   if(g.state==='upgrade'){tap('Digit1');return;}
   if(g.state==='shop'){tap('Digit2');tap('Escape');shopped=true;return;}
   if(g.state!=='play'||g.paused||(cinema&&last===0&&!localStorage.getItem('ember:save')))return;
   if(queuedJump&&p.vy>=0){up('Space');queuedJump=false;}
   const x=p.x+p.w/2,feet=p.y+p.h;
   const s=JSON.parse(localStorage.getItem('ember:save')),found=s?.run?.found||{};
   if(lantern){
     for(const k of ['road:mason','road:ferrier','shadeCord','shadeHome','road:tender','supperCart'])if(found[k])milestones.add(k);
     if(s?.e?.keep?.shade)milestones.add('shade');
   }
   if(room.rest){
     down('KeyD');
     if(!rested&&Math.abs(x-room.fire)<40){tap('KeyE');rested=true;}
     else if(!shopped&&Math.abs(x-room.shop)<40)tap('KeyE');
     if(lantern&&room.restNo===2&&!found.shadeHome&&Math.abs(x-room.shop-155)<28)tap('KeyE');
     return;
   }
   if(p.hp<=p.max-40&&p.potions)tap('KeyL');
   const boss=g.enemies.find(e=>e.type==='boss'&&!e.dead);
   if(room.arena){
     if(!boss||p.x<room.trigger&&!g.talking&&frames<175){up('KeyA');down('KeyD');return;}
     down('KeyJ');const dx=boss.x+boss.w/2-x,d=Math.abs(dx),toward=dx>0?'KeyD':'KeyA';
     up(dx>0?'KeyA':'KeyD');if(d>boss.w/2+(p.char==='bow'?150:30))down(toward);else up(toward);
     if(boss.wind>0&&boss.wind<.15&&d<230&&p.rollCd<=0)tap('KeyK');
     if(p.soul>=2&&p.castCd<=0&&d<260&&!(boss.phaseInv>0)&&!(p.ringT>0)&&!(p.domeT>0))tap('Digit2');
     if(boss.y+boss.h<p.y+10&&p.ground&&p.char!=='bow'){down('Space');queuedJump=true;}
     return;
   }
   down('KeyJ');const wick=room.wicks[s.run.litWicks];
   if(s.stage!==last)throw Error('unexpected save slot');
   const ward=g.enemies.find(e=>e.ward&&!e.dead);
   let target=wick?(wick.door?wick.x-p.w/2:wick.x+15):room.exit+55;
   if(ward)target=Math.max(wick.x-65,Math.min(wick.x+36,ward.x-36));
   const person=returned&&room.wayfarer?.id==='ringer'?null:room.wayfarer;
   const side=lantern&&!ward&&(person&&!found['road:'+person.id]?person:
     room.lore?.id==='shade'&&!s.e.keep?.shade?{x:room.lore.x,y:480}:null);
   const stop=side&&(side.x<=(wick?.x||room.exit)+25);
   if(stop){
     target=side.x-p.w/2;
     if(Math.abs(side.x-x)<30&&Math.abs(feet-side.y)<48){
       tap('KeyE');if(g.talking)return;
     }
   }
   fieldLog=[target,wick?.x,stop&&[side.x,side.y],x,feet,p.ground,[...milestones]];
   const move=Math.abs(target-p.x)>13;
   if(move&&target>p.x){up('KeyA');down('KeyD');}
   else if(move){up('KeyD');down('KeyA');}else{up('KeyA');up('KeyD');}
   const gap=room.gaps.some(([a,b])=>p.x+26>=a-38&&p.x<b);
   const wall=room.terrain?.some(([a,w,y])=>a>p.x&&a<p.x+55&&feet>y+4);
   const aim=stop?side:wick,near=aim&&Math.abs(x-aim.x)<75;
   const descend=near&&feet<aim.y-(stop?46:wick.y<480?26:48);
   const climb=near&&feet>aim.y+(stop?46:wick.y<480?26:48);
   if(descend&&(p.ground||p.vy>0))down('KeyS');else up('KeyS');
   if(p.ground&&(climb||descend||move&&(gap||wall||stuck>4&&Math.abs(target-p.x)>75)||ward?.phaseName==='aim'&&ward.age>ward.span-.19)){
     down('Space');queuedJump=true;
   }else if(p.char==='lamp'&&!p.ground&&p.vy>0&&p.jumps<2&&(gap||wall)){down('Space');queuedJump=true;}
   const foe=g.enemies.find(e=>!e.dead&&Math.abs(e.x-p.x)<130&&Math.abs(p.y-e.y)<80);
   if(foe){
     if(p.soul>=2&&p.castCd<=0&&(!s.run.guided||s.run.awakened>=2)&&!p.ringT&&!p.domeT)tap('Digit2');
     if(foe.wind>0&&foe.wind<.15&&p.rollCd<=0)tap('KeyK');
   }
   stuck=Math.abs(p.x-px)<.1?stuck+1:0;px=p.x;
 }
 window.runChunk=frames=>{
   const initial=g.stage;
   for(let i=0;i<frames;i++){
     const result=tick();if(result==='done')return {done:true,seen:[...seen],music:[...music],deaths,milestones:[...milestones]};
     window.advanceFrame();if(g.stage!==initial)break;
   }
   return {stage:g.stage,state:g.state,name:g.stageName,x:Math.round(g.player.x),hp:g.player.hp};
 };
}
(async()=>{
 const b=await chromium.launch(opts);
 try{
   const page=await b.newPage({viewport:{width:1100,height:620}}),errors=[],network=[];
   page.on('pageerror',e=>{errors.push(e.message);console.error('browser',e.message)});
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});
   page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
   await page.context().setOffline(true);
   await page.addInitScript(()=>{
     let clock=200,q=[];
     window.requestAnimationFrame=f=>q.push(f);
     window.advanceFrame=()=>{const callbacks=q;q=[];clock+=1000/60;callbacks.forEach(f=>f(clock))};
   });
   await page.goto(pathToFileURL(file).href);
   // Set up only the profile needed to select this hero. Lamp starts on a clean profile.
   if(clears||hero==='kite'){
     await page.evaluate(({clears,hero})=>{
       if(clears){
         localStorage.setItem('ember:clears',String(clears));
         localStorage.setItem('ember:boons',JSON.stringify(['flask','skin','hunter'].slice(0,clears)));
       }
       if(hero==='kite')localStorage.setItem('ember:relay-post',JSON.stringify({seals:18,time:91.5,falls:2}));
     },{clears,hero});
     await page.reload();
   }
   await page.evaluate(()=>advanceFrame());
   const click=async selector=>{const button=page.locator(selector);await button.scrollIntoViewIfNeeded({timeout:3200});const box=await button.boundingBox();assert(box,selector);await page.mouse.click(box.x+box.width/2,box.y+box.height/2)};
   const roster=()=>page.locator('[data-char]:not(.locked)').evaluateAll(cards=>cards.map(b=>b.dataset.char));
   const expected=n=>order.slice(0,n+1).concat(hero==='kite'?['kite']:[]);
   await click('[data-menu=new]');assert.deepEqual(await roster(),expected(clears));
   const next=order[clears+1],nextName=next&&await page.locator('[data-char='+next+'] b').innerText();
   await click('[data-char='+hero+']');assert(await page.locator('#go').isEnabled());await click('#go');
   const cinema=process.argv.includes('--cinema');
   if(!cinema){await page.keyboard.press('Escape');await page.evaluate(()=>{for(let n=0;n<65;n++)advanceFrame()});}
   const returned=process.argv.includes('--returned'),lantern=returned||process.argv.includes('--lantern');
   await page.evaluate(drive,{rooms:data.rooms,lantern,returned,cinema});let result,last=-1;
   for(let n=0;n<(cinema?575:360);n++){
     result=await page.evaluate(()=>runChunk(210));
     if(errors.length)throw Error(JSON.stringify(errors.slice(0,3)));
     if(result.done)break;
     if(last!==result.stage){console.log(n,result.name);last=result.stage;}
     if(process.env.SHOTS&&n%6===1)await page.screenshot({path:path.join(process.env.SHOTS,'stage-'+last+'-'+n+'.png')});
   }
   assert(result?.done);assert.equal(result.seen.length,13);assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
   assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('ember:save'),localStorage.getItem('ember:clears')]),[null,String(clears+1)]);
   if(next)assert((await page.locator('.dawn-next').innerText()).includes(nextName));
   if(lantern){
     assert.deepEqual(result.milestones,['road:mason','road:ferrier','shade','shadeCord','shadeHome','road:tender',...(returned?[]:['supperCart'])]);
     assert.match(await page.locator('.dawn-art p').innerText(),returned?/矮钩/:/修钟匠/);
   }else assert.match(await page.locator('.dawn-art p').innerText(),/石阶上/);
   const stats=await page.locator('.dawn-score b').allTextContents();
   assert.equal(stats.length,6);assert.match(stats[3],/\/ 15$/);assert.match(stats[4],/\/ 10$/);
   if(process.env.SHOTS){
     const original=page.viewportSize();
     for(const [width,height] of [[1440,810],[844,390],[390,844],[568,320],[320,568]]){
       await page.setViewportSize({width,height});
       await page.evaluate(()=>{for(let n=0;n<3;n++)advanceFrame()});
       await page.waitForTimeout(150);
       await page.screenshot({path:path.join(process.env.SHOTS,'win-'+width+'.png'),animations:'disabled'});
     }
     await page.setViewportSize(original);
   }
   await click('#ng');assert(await page.evaluate(()=>EmberGame.talking));
   await page.keyboard.press('Escape');await page.evaluate(()=>{for(let n=0;n<70;n++)advanceFrame()});
   const renewed=await page.evaluate(()=>JSON.parse(localStorage.getItem('ember:save')));
   assert.equal(renewed.stage,0);assert.equal(renewed.cycle,1);assert.equal(renewed.char,hero);
   assert.equal(renewed.e.potions,renewed.char==='lamp'?2:3);assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
   if(hero==='kite')assert.equal(renewed.e.embers,120);
   if(cinema)await require('./check-dialogue.cjs')(page);
   await page.reload();await page.evaluate(()=>advanceFrame());await click('[data-menu=new]');
   assert.deepEqual(await roster(),expected(clears+1));
   if(next){
     await click('[data-char='+next+']');assert(await page.locator('#go').isEnabled());
     if(hero==='lamp'){
       await click('#go');await click('#replace-journey');await page.keyboard.press('Escape');
       await page.evaluate(()=>{for(let n=0;n<70;n++)advanceFrame()});
       assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ember:save')).char),'bell');
       console.log('PASS first clear unlocked bell, selected and started after reload');
     }
   }
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
   console.log('PASS offline story, all 13 stages, ending, new cycle',JSON.stringify(result));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
