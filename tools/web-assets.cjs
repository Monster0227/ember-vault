'use strict';
// Explicit runtime allowlist shared by the offline pack, local server and PWA.
const fs=require('node:fs'),path=require('node:path');
const folders=['assets/images','assets/images/characters','assets/images/scenes','assets/music'];
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg',
  '.png':'image/png','.webmanifest':'application/manifest+json; charset=utf-8'};
const basics=['index.html','css/ember.css','js/ember.js','js/title-scene.js'];
const site=['manifest.webmanifest',...['180','192','512'].map(size=>'assets/icons/bell-'+size+'.png')];
function mediaFiles(base){
  return folders.flatMap(dir=>fs.readdirSync(path.join(base,dir),{withFileTypes:true})
    .filter(item=>item.isFile()&&/^[\w-]+\.(webp|mp3|jpg)$/.test(item.name))
    .map(item=>dir+'/'+item.name).sort());
}
function gameFiles(base,{worker=true}={}){
  const files=[...basics,...mediaFiles(base)];
  // Classic editions predate the installable release. They are supported by
  // the migration tester and do not contain the web manifest or worker.
  if(fs.existsSync(path.join(base,'manifest.webmanifest'))){
    files.push(...site);if(worker)files.push('offline.js');
  }
  return files;
}
module.exports={mediaFiles,gameFiles,mime};
