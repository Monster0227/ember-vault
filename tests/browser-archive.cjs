'use strict';
const {session,chromium,opts}=require('./browser-lab.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
async function open(s){await s.click('[data-menu=settings]');await s.click('#archives')}
(async()=>{
 const b=await chromium.launch(opts);
 try{
 for(const mode of [[1130,700],[390,844,true],[844,390,true]]){
   const s=await session(b,...mode),{page,click,ev,key,shot,step,visit}=s;
   await ev(()=>{localStorage.setItem('ember:clears','2');localStorage.setItem('ember:coach','1');localStorage.setItem('ember:road-lessons','6');localStorage.setItem('ember:boons',JSON.stringify(['flask','skin']));});
   await visit();
   await s.begin('bell');await s.skip();await page.keyboard.down('d');await step(74);await page.keyboard.up('d');await visit();await click('[data-menu=chapters]');await click('[data-level="2"]');await step(65);await visit();
   await click('[data-menu=settings]');await shot('settings');await click('#archives');await shot('archive');
   const [download]=await Promise.all([page.waitForEvent('download',{timeout:5000}),click('#archive-export')]);
   if(!download)throw Error('no file: '+await ev(()=>document.querySelector('#panel').innerText));
   const raw=fs.readFileSync(await download.path(),'utf8'),q=JSON.parse(raw);assert.equal(q.journey.char,'bell');assert.equal(q.route.stage,6);
   assert.match(download.suggestedFilename(),/^余烬地牢-v\d+\.\d+-存档-\d{8}-\d{6}\.json$/);
   assert.equal(q.coach,true);assert.equal(q.roadLessons,6);assert.equal(q.clears,2);assert.deepEqual(q.boons,['flask','skin']);
   const old=await ev(()=>localStorage.getItem('ember:save'));
   await page.setInputFiles('#archive-file',{name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"game":"wrong"}')});
   await page.getByText(/未改动/).waitFor({timeout:3200});assert.match(await ev(()=>document.querySelector('#panel').innerText),/未改动/);assert.equal(await ev(()=>localStorage.getItem('ember:save')),old);
   await ev(()=>{localStorage.removeItem('ember:coach');localStorage.setItem('ember:road-lessons','8')});
   await visit();await click('[data-menu=new]');await click('[data-char=bow]');await click('#go');await click('#replace-journey');await s.skip();await visit();await open(s);
   const load=async()=>{await page.setInputFiles('#archive-file',{name:'slot.json',mimeType:'application/json',buffer:Buffer.from(raw)});await page.waitForSelector('#archive-accept',{timeout:3000});};
   await load();await key('Escape');assert.equal(await ev(()=>JSON.parse(localStorage.getItem('ember:save')).char),'bow');
   await load();await click('#archive-accept');assert.equal(await ev(()=>JSON.parse(localStorage.getItem('ember:save')).char),'bell');assert.equal(await ev(()=>JSON.parse(localStorage.getItem('ember:previous-main')).char),'bow');
   assert.deepEqual(await ev(()=>[localStorage.getItem('ember:coach'),localStorage.getItem('ember:road-lessons')]),['1','14']);
   await click('#archive-restore');await click('#archive-accept');await visit();await click('[data-menu=continue]');assert.equal(await ev(()=>EmberGame.player.char),'bow');
   assert.deepEqual(s.errors,[]);console.log('PASS',mode[0],raw.length,'export, invalid file, cancel, confirm, undo, resume');await s.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
