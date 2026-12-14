'use strict';
// Run after play has finished. Reuse the actual typed lines and their markup
// (portrait, emphasis and button) against the current build's real stylesheet.
const assert=require('node:assert/strict');
const sizes=[[320,568],[375,812],[390,844],[430,932],[568,320],[667,375],[844,390],[1024,600],[1280,720],[1440,900]];
module.exports=async function checkDialogue(page){
 const log=await page.evaluate(()=>({spoken:window.speechFrames,movies:window.cinemaFrames,lines:[...window.storyLines.values()]}));
 assert(log.spoken>60*60&&log.movies>26*59,'Expected automatic conversations and full credits');
 assert(log.lines.length>=90,'Not enough natural dialogue lines');
 await page.addStyleTag({content:'*{transition:none!important;animation:none!important}'});
 for(const [width,height] of sizes){
   await page.setViewportSize({width,height});
   // The viewport changes before the resize event. Wait for the game to
   // resize its stage before taking a measurement on the new screen.
   await page.waitForFunction(([w,h])=>{
     if(window.advanceFrame)window.advanceFrame();
     const stage=document.getElementById('stage').getBoundingClientRect();
     return Math.abs(stage.width-w)<1&&Math.abs(stage.height-h)<1;
   },[width,height],{polling:20,timeout:3200});
   const errors=await page.evaluate(lines=>{
     const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2;
     const inside=r=>r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;
     const errors=[];
     for(const html of lines){
       document.getElementById('talk').outerHTML=html;
       const el=document.getElementById('talk'),p=el.querySelector('p'),skip=el.querySelector('#talk-skip');
       const controls=[skip,el.querySelector('b'),el.querySelector('.auto-tag'),el.querySelector('.more')].map(c=>c.getBoundingClientRect());
       const bad=reason=>errors.push([reason,p.textContent]);
       if(!inside(el.getBoundingClientRect())||!controls.every(inside))bad('outside viewport');
       if(p.scrollHeight>p.clientHeight+4||p.scrollWidth>p.clientWidth+4)bad('overflow');
       if(controls[0].width<44||controls[0].height<44)bad('small skip target');
       if(overlap(controls[0],controls[1]))bad('name and skip target');
       for(const ch of p.querySelectorAll('.ch')){
         const glyph=ch.getBoundingClientRect();
         if(controls.some(c=>overlap(glyph,c))){bad('text and controls');break;}
       }
     }
     return errors;
   },log.lines);
   assert.equal(errors.length,0,width+'×'+height+' '+JSON.stringify(errors.slice(0,3)));
 }
 console.log('PASS full dialogue and credits, '+log.lines.length+' unique lines × '+sizes.length+' viewports, no overlap');
};
