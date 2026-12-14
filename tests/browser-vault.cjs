'use strict';
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const {session,opts,chromium}=require('./browser-lab.cjs');
const solve=require('./vault-paths.cjs');
const data={rooms:JSON.stringify(require('./harness.cjs')().t.STAGES)};
const entries=JSON.parse(data.rooms).flatMap((r,i)=>r.wicks?r.secrets.map(([x,y],j)=>[i,j,x,y]):[]);
assert.equal(entries.length,10);

async function check(b,w,h,touch=false){
 const s=await session(b,w,h,touch),{page,shot,step,click,key,ev}=s;
 await s.begin();await s.skip();await step(40);
 await page.addScriptTag({content:solve.toString()});
 try{ for(const [i,j,x,y] of entries){
  if(touch&&!((i===0&&!j)||(i===8&&j)))continue;
  const name=i+'-'+j;
  await ev(({i,x,y})=>{const g=EmberGame;g.start(true,'lamp');g.goto(i,true);g.enemies.length=0;
    Object.assign(g.player,{x:x-45,y:y-52,vx:0,vy:0,inv:100,face:1});tick(96);},{i,x,y});
  if(i===0&&!j)await shot('door');
  await page.keyboard.down('j');await step(78);await page.keyboard.up('j');await step(47);
  if(i===0&&!j)await shot('threshold');
  if(touch)await click('#chest-btn');else await key('e');
  await step(61);
  const info=await ev(()=>[EmberGame.state,EmberGame.player.x,EmberGame.player.y,EmberGame.chamber?.name,document.getElementById('chest-btn').textContent,document.getElementById('notice').textContent]);
  assert(info[3],'Door '+name+' '+JSON.stringify(info));
  assert.equal(info[4],'出暗门');
  if(touch){
    await click('#touch .jump');await step(6);
    assert(await ev(()=>EmberGame.chamber.vy<0),'Touch jump');
    await step(65);
  }
  await shot('inside'+name);
  if(i===8&&j===1||i===0&&!j){
    await click('#map-btn');await step(3);await shot('diagram'+name);
    await click('[data-mtab=vault]');await shot('book');await click('#map-close');await step(3);
  }
  const result=await ev(({i,j})=>{
   const read=()=>EmberGame.chamber,send=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
   try{return solveVault(i,j,read,send,n=>tick(n))}catch(e){return e.stack.slice(0,270)}
  },{i,j});
  assert.equal(typeof result,'number',name+' '+result);
  assert(await ev(()=>EmberGame.chamber.falls===0&&EmberGame.chamber.prize&&!document.getElementById('vault-record').hidden));
  await shot('claim'+name);
  if(touch)await click('#chest-btn');else await key('e');
  await step(72);const out=await ev(()=>[EmberGame.state,EmberGame.chamber?.name,EmberGame.player.x]);
  assert(!out[1]&&Math.abs(out[2]-info[1])<3,JSON.stringify(out));
  console.log('PASS vault',w,name,result,info[3]);
 }
 assert.deepEqual(s.errors,[]);assert.deepEqual(s.issues,[]);
 if(page.url().startsWith('file:'))assert.deepEqual(s.network,[]);
 }finally{await s.close()}
}
(async()=>{const b=await chromium.launch(opts);try{
 for(const v of [[1180,664],[844,390,true],[390,844,true],[320,568,true],[568,320,true]])await check(b,...v);
}finally{await b.close()}})().catch(e=>{console.log(e.stack.slice(0,450));process.exitCode=1})
