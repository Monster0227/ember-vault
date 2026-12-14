'use strict';
// Keep the first paint small. Each media payload is inert HTML data. Only the
// cover is mounted before the title screen. A requested asset becomes a single
// cached Blob URL, and its original base64 node leaves the DOM immediately.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {root,version,read,production}=require('./integrate-engine.cjs');
const base=path.join(root,'dist'),name='余烬地牢-'+version;
const {mediaFiles,mime:types}=require('./web-assets.cjs');
const text=f=>read('dist/'+f);
const media=mediaFiles(base);
function data(file){
  const type=types[path.extname(file)];
  assert(/^[\w./-]+$/.test(file));
  return '<script type="application/octet-stream" id="media-'+file+'" data-mime="'+type+'">'+
    fs.readFileSync(path.join(base,file)).toString('base64')+'</script>';
}
function mount(vars){
  const urls=new Map();
  function decode(text){
    if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(text);
    // Older WebKit: keep the transient ASCII copy bounded, including for music.
    const padding=text.endsWith('==')?2:text.endsWith('=')?1:0;
    const bytes=new Uint8Array(text.length*3/4-padding),block=32768;
    for(let off=0;off<text.length;off+=block){
      const piece=atob(text.slice(off,off+block)),base=off*3/4;
      for(let n=0;n<piece.length;n++)bytes[base+n]=piece.charCodeAt(n);
    }
    return bytes;
  }
  function address(source){
    const file=source.split('?')[0];
    if(urls.has(file))return urls.get(file);
    const node=document.getElementById('media-'+file);
    if(!node||!node.dataset.mime)throw Error('Missing asset '+file);
    const url=URL.createObjectURL(new Blob([decode(node.textContent)],{type:node.dataset.mime}));
    urls.set(file,url);node.remove();return url;
  }
  Object.defineProperty(window,'emberAsset',{value:address});
  vars.forEach((file,i)=>document.documentElement.style.setProperty('--packed-'+(i+1),'url("'+address(file)+'")'));
}
const script=s=>'<script>\n'+s.replace(/<\/script/ig,'<\\/script')+'\n</script>';
function renderOffline({program}={}){
  const engine=text('js/ember.js');
  assert(engine===production(),'dist/js/ember.js is stale. Run npm run sync:engine');
  const vars=[];
  const css=text('css/ember.css').replace(/url\(["']?\.\.\/(assets\/[^)"'?]+)(?:\?[^)"']+)?["']?\)/g,(_,file)=>{
    assert(media.includes(file),'Image missing: '+file);
    let i=vars.indexOf(file);
    if(i<0)i=vars.push(file)-1;
    return 'var(--packed-'+(i+1)+')';
  });
  assert.deepEqual(vars,['assets/images/bellwatch.webp'],'Only the cover should load at startup');
  const cover=vars.map(data).join('\n')+'\n'+script('('+mount.toString().replace(/\r\n/g,'\n')+')('+JSON.stringify(vars)+');');
  const library=media.filter(file=>!vars.includes(file)).map(data).join('\n');
  const html=text('index.html')
    .replace(/^[ \t]*<(?:link|meta|script) data-web-only\b.*\n/gm,'')
    .replace(/<link rel="stylesheet"[^>]+>/,()=>'<style>\n'+css+'\n</style>')
    .replace(/<link rel="preload"[^>]+>\n?/g,'')
    .replace(/<script src="([^"?]+)[^"]*"><\/script>/g,(_,src)=>{
      if(src==='js/title-scene.js')return cover+'\n'+script(text(src));
      if(src==='js/ember.js')return library+'\n'+script(program||engine);
      throw Error('Unpacked script '+src);
    });
  assert(!/<script src=|<link rel="(?:stylesheet|preload|manifest|apple-touch-icon)"|data-web-only/.test(html));
  assert(html.indexOf('<body>')>0&&html.indexOf('<body>')<150000&&html.indexOf('application/octet-stream')>html.indexOf('</main>'));
  return html;
}
function pack(output=path.join(root,name+'.html')){
  const html=renderOffline();
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,html,'utf8');
  console.log(path.basename(output),media.length+' media assets',Buffer.byteLength(html)+' bytes');
  return output;
}
module.exports={pack,renderOffline,media,name};
if(require.main===module)pack(process.argv[2]?path.resolve(process.argv[2]):undefined);
