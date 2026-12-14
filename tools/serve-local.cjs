'use strict';
// Read-only loopback server. Reuse the original address so old saves are still
// available in the same browser profile. No files outside the runtime list.
if(Number(process.versions.node.split('.')[0])<18){
  console.error('本地服务需要 Node.js 18 或更高版本。离线游玩可直接打开 dist/index.html。');
  process.exit(1);
}
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const crypto=require('node:crypto'),{gameFiles,mime}=require('./web-assets.cjs');
const host='127.0.0.1';
const hash=b=>crypto.createHash('sha256').update(b).digest('base64');
function policy(html=''){
  // Offline HTML has three inline programs. Authorize their exact hashes, not
  // arbitrary inline scripts. The large inert application/octet-stream nodes
  // are asset data and never execute.
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)]
    .map(m=>"'sha256-"+hash(m[1].replace(/\r\n?/g,'\n'))+"'");
  return ["default-src 'none'","base-uri 'none'","form-action 'none'","object-src 'none'",
    "frame-ancestors 'self'","worker-src 'self'","manifest-src 'self'","connect-src 'self' blob:",
    "img-src 'self' data: blob:","media-src 'self' blob:","style-src 'self' 'unsafe-inline'",
    ["script-src 'self'",...scripts].join(' ')].join('; ');
}
const basicPolicy=policy();
function loadGame(target=path.resolve(__dirname,'../dist')){
  const routes=new Map();
  const add=(name,file)=>{
    const ext=path.extname(file);
    if(!mime[ext]||!fs.lstatSync(file).isFile())throw Error('未知的游戏文件 '+name);
    const data=fs.readFileSync(file);
    routes.set('/'+name,{type:mime[ext],data,etag:'"'+hash(data)+'"',
      csp:ext==='.html'?policy(data.toString('utf8')):basicPolicy});
  };
  if(fs.statSync(target).isFile()){
    if(path.extname(target)!=='.html')throw Error('请指定单文件 HTML 或 dist 目录。');
    add('index.html',target);
  }else for(const name of gameFiles(target))add(name,path.join(target,name));
  routes.set('/',routes.get('/index.html'));
  return routes;
}
// Single byte range, including open-ended and suffix requests. A server can
// ignore unsupported multipart units and return the full entity.
function rangeOf(header,size){
  if(!header||header.includes(',')||!/^bytes=/i.test(header))return null;
  const m=/^bytes=(\d*)-(\d*)$/i.exec(header);
  if(!m||!(m[1]||m[2])||!size)return false;
  const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
  const end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
  if(!Number.isSafeInteger(start)||start>end||start>=size)return false;
  return [start,end];
}
function createServer(routes,minutes=0){
  let timer;
  const server=http.createServer((req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('X-Frame-Options','SAMEORIGIN');
    res.setHeader('Content-Security-Policy',basicPolicy);
    const end=(status,extra={})=>{res.writeHead(status,extra);res.end();};
    const port=server.address().port,authority=req.headers.host;
    if(![host+':'+port,'localhost:'+port].includes(authority))return end(403);
    if(!['GET','HEAD'].includes(req.method))return end(405,{Allow:'GET, HEAD'});
    const [key,query]=req.url.split('?');
    if(key==='/favicon.ico')return end(204);
    const entry=routes.get(key);
    if(!entry)return end(404);
    if(timer)timer.refresh();
    const {etag,data,type,csp}=entry,n=data.length;
    const versioned=key.startsWith('/assets/')&&new URLSearchParams(query).has('v');
    res.setHeader('Content-Security-Policy',csp);
    res.setHeader('Cache-Control',versioned?'private, max-age=3600':'private, no-cache');
    res.setHeader('ETag',etag);
    res.setHeader('Accept-Ranges','bytes');
    const matches=req.headers['if-none-match']?.split(',').some(value=>{
      value=value.trim();return value==='*'||value.replace(/^W\//,'')===etag;
    });
    if(matches)return end(304);
    const tag=req.headers['if-range'];
    const range=tag&&tag!==etag?null:rangeOf(req.headers.range,n);
    if(range===false)return end(416,{'Content-Range':'bytes */'+n});
    const part=range?data.subarray(range[0],range[1]+1):data;
    if(range)res.setHeader('Content-Range','bytes '+range.join('-')+'/'+n);
    res.writeHead(range?206:200,{'Content-Type':type,'Content-Length':part.length});
    res.end(req.method==='HEAD'?undefined:part);
  });
  if(minutes>0){
    timer=setTimeout(()=>server.close(),minutes*60000);timer.unref();
    server.on('close',()=>clearTimeout(timer));
  }
  return server;
}
function listen(server,port){
  return new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(port,host,()=>{server.off('error',reject);resolve('http://'+host+':'+server.address().port+'/')});
  });
}
function launchArgs(platform,url){
  if(platform==='win32')return ['rundll32.exe',['url.dll,FileProtocolHandler',url]];
  return [platform==='darwin'?'open':'xdg-open',[url]];
}
function openBrowser(url){
  const [program,args]=launchArgs(process.platform,url);
  const child=require('node:child_process').spawn(program,args,{windowsHide:true,stdio:'ignore',shell:false});
  const hint=()=>console.log('请在浏览器手动打开 '+url);
  child.once('error',hint);child.once('exit',code=>{if(code)hint()});child.unref();
}
module.exports={loadGame,createServer,listen,rangeOf,launchArgs};
if(require.main===module){
  const port=Number(process.env.PORT||8844),idle=Number(process.env.EMBER_IDLE_MINUTES||0);
  if(!Number.isInteger(port)||port<0||port>65535||!Number.isFinite(idle)||idle<0||idle>30000){
    console.error('端口号或自动退出时间无效。');process.exit(1);
  }
  const open=process.argv.includes('--open');
  const file=process.argv.slice(2).find(a=>a!=='--open');
  const server=createServer(loadGame(file?path.resolve(file):undefined),idle);
  listen(server,port).then(url=>{
    console.log('余烬地牢 '+require('./integrate-engine.cjs').version+'   '+url);
    if(open){
      console.log('请用上次游玩时的浏览器和用户资料访问。');
      openBrowser(url);
    }
    console.log('仅限本机。按 Ctrl+C 关闭本地服务。');
  }).catch(err=>{
    console.error(err.code==='EADDRINUSE'?'此端口正在使用，请先检查原来的游戏服务。':err.message);
    process.exitCode=1;server.close();
  });
}
