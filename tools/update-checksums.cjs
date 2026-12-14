'use strict';
// Only ship inputs for the game, its docs, reproducible builds and tests.
// Never add a generated archive, QA captures, a browser profile or .git files.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const {root}=require('./integrate-engine.cjs');
const {gameFiles}=require('./web-assets.cjs');
const sums='SHA256SUMS.txt';
const top=['.gitattributes','.gitignore','LICENSE','CREDITS.md','README.md','ARCHITECTURE.md',
  'package.json','package-lock.json','engine-core.js','check-core.cjs','integrate-engine.cjs',
  '启动旧地址.cmd','启动旧地址.sh','启动旧地址.command'];
function walk(rel){
  const list=[];
  for(const item of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){
    if(['__pycache__','.DS_Store','Thumbs.db'].includes(item.name))continue;
    const file=rel+'/'+item.name;
    if(item.isDirectory())list.push(...walk(file));
    else if(item.isFile())list.push(file);
    else throw Error('Symlinks are not shipped: '+file);
  }
  return list.sort();
}
function files(){
  const client=gameFiles(path.join(root,'dist')).map(n=>'dist/'+n);
  client.push('dist/assets/images/logo.svg','dist/assets/music/LICENSE.md');
  assert.deepEqual(walk('dist'),client.sort(),'Unexpected dist files');
  const dev=[...walk('src'),...walk('tools'),...walk('tests')];
  for(const f of dev){
    assert(/^(?:src\/(?:paint\/)?[\w-]+\.js|src\/order\.json|tests\/[\w-]+\.(?:js|cjs|py)|tools\/[\w-]+\.(?:py|cjs)|tools\/requirements\.txt)$/.test(f),'Unexpected source file '+f);
  }
  const list=[...top,...client,...dev].sort();
  for(const f of list)assert(fs.lstatSync(path.join(root,f)).isFile(),'Unexpected file '+f);
  return list;
}
function check(update=false){
  const list=files(),where=path.join(root,sums);
  const expected=list.map(file=>{
    const digest=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
    return digest+'  '+file+'\n';
  });
  if(update)fs.writeFileSync(where,expected.join(''));
  else{
    const actual=fs.readFileSync(where,'utf8').replace(/\r\n/g,'\n').trimEnd().split('\n');
    const prior=new Map(actual.map(s=>[s.slice(66),s.slice(0,64)]));
    const errors=expected.filter(s=>prior.get(s.slice(66,-1))!==s.slice(0,64)).map(s=>s.slice(66,-1));
    assert(!errors.length,'Changed, missing or unrecorded files: '+errors.join(', '));
    assert(expected.join('')===actual.join('\n')+'\n','Unexpected checksum entries or order');
  }
  console.log(update?'Wrote':'Verified',list.length,'SHA-256 entries');
  return [...list,sums];
}
module.exports={files,check};
if(require.main===module)check(!process.argv.includes('--verify'));
