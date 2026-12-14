'use strict';
// Load a completed collection into an isolated storage profile. Drive only
// real buttons and keyboard input on the production HTML (no lab epilogue).
const {chromium,opts,session}=require('./browser-kit.cjs');
const assert=require('node:assert/strict');
const {t}=require('./harness.cjs')(),codex={seen:{},kills:{},lore:{},blue:{},items:{}};
t.relicPages().forEach(entry=>codex.lore[entry.id]=1);
t.FOES.forEach(f=>{codex.seen[f.id]=1;codex.kills[f.id]=2});
t.LORE.forEach(l=>codex.lore[l.id]=1);
Object.keys(t.ITEMS).forEach(id=>codex.items[id]=1);
async function readBooks(browser,w,h,mobile){
 const s=await session(browser,w,h,mobile);
 const {page,ev,key,visit,click,shot}=s;
 const checkLayout=async label=>{
   const overflow=await ev(()=>Array.from(document.querySelectorAll('#panel:not([hidden]),.modal-body,.modal-foot,.modal-head,.letters,.gallery,.sigils,.purse,.slots'))
     .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.clientWidth,el.scrollWidth]));
   assert.deepEqual(overflow,[],label+' overflow at '+w+' '+JSON.stringify(overflow));
 };
 try{
   await click('[data-menu=codex]');await key('ArrowRight');await checkLayout('empty');
   assert.equal(await page.locator('.letters-sheets article').count(),0);
   assert(!await ev(()=>document.querySelector('#panel').textContent.includes('停在清晨的表')));
   await ev(c=>{
     localStorage.setItem('ember:codex',JSON.stringify(c));
     localStorage.setItem('ember:clears','4');localStorage.setItem('ember:relay-post',JSON.stringify({time:83,falls:0,seals:18}));
   },codex);await visit();
   await click('[data-menu=new]');await checkLayout('roster');await click('[data-char=moth]');await shot('company');
   await key('Escape');await click('[data-menu=codex]');await key('ArrowRight');await checkLayout('full notes');
   assert.equal(await page.locator('.letters-sheets article').count(),10);
   assert.equal(await page.locator('.letters .lore p').count(),t.LORE.length);
   assert.match(await page.locator('.letters h2').innerText(),/第十盏/);await shot('letters');
   await key('PageDown');assert(await ev(()=>document.querySelector('.book-body').scrollTop>0));
   await key('ArrowLeft');await checkLayout('bestiary');
   assert.equal(await page.locator('.foe-list .foe').count(),t.FOES.length);
   await click('[data-dex=bomb]');await checkLayout('description');await key('Tab');await key('Enter');
   assert(await ev(()=>document.activeElement.matches('[data-dex][aria-pressed=true]')));
   await page.locator('[data-dex]').last().focus();
   await key('Space');await shot('last-item');
   const rects=await ev(()=>['.book-body','#dex-detail','[aria-pressed=true][data-dex]'].map(sel=>{
     const {top,bottom,left,right}=document.querySelector(sel).getBoundingClientRect();return [top,bottom,left,right].map(Math.round);
   }));
   const [[a,b],[c,d,e],[f,g,h0,k]]=rects;
   assert(c>=a-2&&d<=b+2&&f>=a-2&&g<=b+2&&(d<=f+2||k<=e+2),w+' obscured detail '+JSON.stringify(rects));
   await key('Escape');await click('[data-menu=tutorial]');await s.step(14);await key('b');await checkLayout('satchel');await shot('satchel');
   assert.deepEqual(s.errors,[]);assert.deepEqual(s.issues,[]);console.log('PASS reading, sticky descriptions and satchel at',w,h);
 }finally{await s.close()}
}
(async()=>{
 const b=await chromium.launch(opts);
 try{for(const [w,h] of [[1300,768],[844,390],[568,320],[390,844],[320,568],[768,1024]])await readBooks(b,w,h,w<1000)}
 finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1})
