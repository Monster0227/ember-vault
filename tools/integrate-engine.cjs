'use strict';
// Keep plain, file://-compatible scripts. Only this explicit source list can
// enter the release closure. An unregistered source must fail a clean build.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),src=path.join(root,'src');
const pkg=require('../package.json');
const version=pkg.version.replace(/\.0$/,'');
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n');
const order=JSON.parse(read('src/order.json'));
function sources(dir,prefix=''){
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
    if(entry.isDirectory())return sources(path.join(dir,entry.name),prefix+entry.name+'/');
    return entry.isFile()&&entry.name.endsWith('.js')?[prefix+entry.name]:[];
  });
}
const publish="Object.defineProperty(window,'EmberGame',{value:Object.freeze({version:VERSION}),enumerable:true});";
function assemble(epilogue){
  assert.deepEqual([...order].sort(),sources(src).sort(),'src/order.json must list every .js module exactly once');
  assert.equal(order.at(-1),'boot.js');
  const parts=['/* Generated from engine-core.js and src/order.json. Run npm run sync:engine. */',
    "(function(){\n  'use strict';",read('engine-core.js').trimEnd(),
    '  const VERSION='+JSON.stringify(version)+';'];
  for(const name of order)parts.push('\n// src/'+name,read('src/'+name).trimEnd());
  parts.push(epilogue.trimEnd(), '})();','');
  const script=parts.join('\n');
  new vm.Script(script,{filename:'ember.js'});
  return script;
}
function production(){return assemble(publish);}
function write(file,contents){
  const where=path.join(root,file);
  if(!fs.existsSync(where)||fs.readFileSync(where,'utf8')!==contents)fs.writeFileSync(where,contents);
}
function sync(){
  const result=production();write('dist/js/ember.js',result);
  const {manifest,worker}=require('./site.cjs');
  for(const file of ['dist/index.html','dist/css/ember.css','dist/js/title-scene.js']){
    const current=read(file).replace(/\?v=[\w.-]+/g,'?v='+version);
    write(file,current);
  }
  write('dist/manifest.webmanifest',manifest(version));
  write('dist/offline.js',worker(path.join(root,'dist'),version));
  console.log('Synchronized engine and '+order.length+' game modules, v'+version);
}
module.exports={root,version,read,write,assemble,production,sync};
if(require.main===module)sync();
