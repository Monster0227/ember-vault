'use strict';
const http=require('node:http'),assert=require('node:assert/strict');
const {loadGame,createServer,listen,launchArgs}=require('../tools/serve-local.cjs');
(async()=>{
 const routes=loadGame(),server=createServer(routes),url=await listen(server,0);
 const call=(name='',headers={},method='GET')=>new Promise((resolve,reject)=>{
   const r=http.request(url+name,{method,headers},res=>{
     const data=[];res.on('data',b=>data.push(b));
     res.on('end',()=>resolve({code:res.statusCode,h:res.headers,b:Buffer.concat(data)}));
   });
   r.once('error',reject);r.end();
 });
 try{
   const p='assets/music/furnace.mp3',full=await call(p+'?v=6.3'),n=full.b.length;
   assert(n>20000);assert.equal(full.code,200);assert.equal(full.h['accept-ranges'],'bytes');
   assert.equal(full.h['content-type'],'audio/mpeg');assert.match(full.h['cache-control'],/max-age=/);
   assert.equal(full.h['x-content-type-options'],'nosniff');
   for(const [range,a,b] of [['0-0',0,0],['214-510',214,510],['-17',n-17,n-1],[(n-23)+'-',n-23,n-1],['4-9999999',4,n-1]]){
     const r=await call(p,{Range:'bytes='+range});
     assert.equal(r.code,206);assert.equal(r.h['content-range'],'bytes '+a+'-'+b+'/'+n);
     assert.equal(+r.h['content-length'],b-a+1);assert(r.b.equals(full.b.subarray(a,b+1)));
   }
   for(const range of ['-0',n+'-','16-12','-','huge']){
     const r=await call(p,{Range:'bytes='+range});assert.equal(r.code,416);
     assert.equal(r.h['content-range'],'bytes */'+n);assert.equal(r.b.length,0);
   }
   const head=await call(p,{},'HEAD');
   assert.equal(head.b.length,0);assert.equal(+head.h['content-length'],n);
   assert.equal((await call(p,{'If-None-Match':full.h.etag})).code,304);
   assert.equal((await call(p,{Range:'bytes=0-10','If-Range':'"old"'})).code,200);
   assert.equal((await call(p,{Range:'bytes=0-10','If-Range':full.h.etag})).code,206);
   assert.equal((await call(p,{Range:'bytes=2-4,10-14'})).code,200);
   const main=await call(),csp=main.h['content-security-policy'];
   assert.equal(main.code,200);assert.match(csp,/script-src 'self'/);assert(!csp.includes('unsafe-eval'));
   assert.match(csp,/media-src 'self' blob:/);assert.match(csp,/object-src 'none'/);
   assert.equal((await call('',{Host:'example.invalid'})).code,403);
   assert.equal((await call('',{},'POST')).code,405);
   for(const name of ['.git/config','README.md','tests/browser-api.js','src/boot.js','assets/music/LICENSE.md','%2e%2e%2fpackage.json'])
     assert.equal((await call(name)).code,404,name);
   assert.deepEqual(launchArgs('darwin',url),['open',[url]]);
   assert.deepEqual(launchArgs('linux',url),['xdg-open',[url]]);
   assert.equal(launchArgs('win32',url)[0],'rundll32.exe');
   console.log('PASS loopback, CSP, GET/HEAD, ranges, revalidation, file allowlist, launcher arguments');
 }finally{server.close();}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1});
