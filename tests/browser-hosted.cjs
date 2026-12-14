'use strict';
// Run the same media probe with real HTTP responses. The server must stay in
// an event loop while Chrome/Edge fetches assets from this ephemeral port.
const {spawn}=require('node:child_process'),path=require('node:path');
const {createServer,listen,loadGame}=require('../tools/serve-local.cjs');
(async()=>{
 const server=createServer(loadGame());
 try{
  const url=await listen(server,0);
  await new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,[path.join(__dirname,'browser-media.cjs'),url],
      {env:{...process.env,TEST_URL:''},stdio:'inherit',windowsHide:true});
    child.once('error',reject);child.once('exit',code=>code?reject(Error('HTTP media test failed')):resolve());
  });
 }finally{server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
