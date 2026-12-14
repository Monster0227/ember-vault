'use strict';
// Exercise both decoding routes on the shipping file. The compatibility run
// disables only a recent platform primitive, without touching the game.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const path=require('node:path'),fs=require('node:fs');
const {chromium,opts,url}=require('./browser-kit.cjs');
const {media}=require('../tools/pack-offline.cjs');
const {mime}=require('../tools/web-assets.cjs');
const dist=path.join(__dirname,'../dist');
const expected=media.map(file=>[file,mime[path.extname(file)],
  crypto.createHash('sha256').update(fs.readFileSync(path.join(dist,file))).digest('hex')]);
(async()=>{
 const browser=await chromium.launch(opts);
 try{
   for(const compatibility of [false,true]){
     const ctx=await browser.newContext({offline:true,viewport:{width:1152,height:648}});
     const page=await ctx.newPage(),errors=[];
     page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
     page.on('pageerror',e=>errors.push(e.message));
     await page.addInitScript(compat=>{
       window.blocks=[];
       if(compat)Object.defineProperty(Uint8Array,'fromBase64',{value:undefined});
       const decode=window.atob;
       window.atob=function(data){blocks.push(data.length);return decode.call(window,data);};
     },compatibility);
     await page.goto(url);
     const stats=await page.evaluate(async files=>{
       const count=()=>document.querySelectorAll('script[type="application/octet-stream"]').length;
       const before=count(),result=[];
       for(const file of files){
         const address=window.emberAsset(file);
         if(address!==window.emberAsset(file+'?v=test'))throw Error('Unstable URL '+file);
         const response=await fetch(address);
         const hash=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
         const hex=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
         result.push([file,response.headers.get('Content-Type'),hex]);
       }
       return {before,result,after:count(),native:typeof Uint8Array.fromBase64==='function',
               max:Math.max(0,...blocks),chunks:blocks.length};
     },media);
     assert.deepEqual(stats.result,expected);
     assert.equal(stats.before,media.length-1,'Only one cover should be prepared on boot');
     assert.equal(stats.after,0,'Decoded payloads should be released');
     if(!stats.native||compatibility){
       assert(!stats.native&&stats.max===32768&&stats.chunks>media.length);
     }else assert.equal(stats.chunks,0);
     assert.deepEqual(errors,[]);
     console.log('PASS byte-identical embedded assets',media.length,
       stats.native?'native':'atob fallback',stats.chunks,'chunks, max',stats.max);
     await ctx.close();
   }
 }finally{await browser.close();}
})().catch(error=>{console.error(error.stack?.slice(0,900));process.exitCode=1;});
