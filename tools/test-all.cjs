'use strict';
// No downloads. The HTTP checks use an ephemeral loopback port.
const {execFileSync}=require('node:child_process'),path=require('node:path'),fs=require('node:fs');
const assert=require('node:assert/strict');
const {coverage}=require('./check-matrix.cjs');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n');
assert.equal(read('dist/js/ember.js'),require('./integrate-engine.cjs').production(),'Build or sync the current source before running tests');
const {manifest,worker}=require('./site.cjs'),{version}=require('./integrate-engine.cjs');
assert(read('dist/manifest.webmanifest')===manifest(version),'Regenerate manifest with npm run sync:engine');
assert(read('dist/offline.js')===worker(path.join(root,'dist'),version),'Regenerate worker with npm run sync:engine');
const scripts=['dist/offline.js','dist/js/ember.js','dist/js/title-scene.js','engine-core.js'];
for(const dir of ['tools','tests']){
 for(const name of fs.readdirSync(path.join(root,dir)))if(/\.c?js$/.test(name))scripts.push(dir+'/'+name);
}
function run(args,env={},capture=false){
  const options={cwd:root,encoding:'utf8',stdio:capture?['ignore','pipe','inherit']:'inherit',
    env:{...process.env,EMBER_CYCLE:'0',EMBER_HERO:'',...env}};
  try{
    const output=execFileSync(process.execPath,args,options);
    if(capture)process.stdout.write(output);
    return output;
  }catch(error){
    if(capture&&error.stdout)process.stdout.write(error.stdout);
    throw error;
  }
}
function simulate(type,flags,cycle=0){
  const stdout=run(['tests/check-ember.js',...flags],{EMBER_CYCLE:String(cycle)},true);
  const result=coverage(type,stdout);
  assert(!result.reason,result.reason);
  return result;
}
for(const file of scripts)run(['--check',file]);
console.log('PASS syntax and embedded engine consistency');
for(const file of ['check-core.cjs','tests/check-server.cjs','tests/check-viewport.js','tests/check-jump-render.cjs','tests/check-actor-poses.cjs'])run([file]);
run(['tests/check-ember.js']);
simulate('routes',['--routes']);
const count=process.argv.includes('--all-cycles')?5:1;
let stories=0,saves=0;
for(let n=0;n<count;n++){
 console.log('\nCampaign cycle '+(n+1));
 const result=simulate('cycle',['--campaign'],n);
 stories+=result.stories;saves+=result.saves;
}
const {trials}=simulate('trial',['--campaign','--duels']);
console.log('\nPASS all core, gameplay, traversal, campaign, trial and save checks');
console.log(stories+' complete campaigns, '+trials+' challenges including all six one-life relays, '+saves+' journey snapshots');
