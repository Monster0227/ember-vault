'use strict';
const {execFile}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const heroes=['lamp','bell','bow','iris','moth','kite'];
const themes=['prison','sewers','ramparts','ossuary','tower'];
const modes=['routes','trial','cycle'];

// A zero exit code alone also passes if a flag is ignored, a loop is empty or
// a filtered hero was inadvertently left in the environment. Check identities.
function coverage(type,stdout){
  const stories=Array.from(stdout.matchAll(/^PASS (\w+) entire story through credits /gm),m=>m[1]);
  const trials=Array.from(stdout.matchAll(/^PASS trial (\w+) (\d+) /gm),m=>m[1]+'-'+m[2]);
  const saves=Number(stdout.match(/^PASS (\d+) distinct journey snapshots and archive round trips/m)?.[1]||0);
  const same=(actual,expected)=>expected.length===actual.length&&expected.every(id=>actual.includes(id));
  let reason;
  if(type==='cycle'){
    if(!same(stories,heroes))reason='Incomplete campaign roster: '+stories.join(', ');
    else if(!saves)reason='Missing adventure save round trips';
  }else if(type==='trial'){
    if(!same(trials,heroes.flatMap(hero=>[0,1,2,3,4].map(i=>hero+'-'+i))))reason='Incomplete trial roster: '+trials.join(', ');
    else if(!stdout.includes('PASS one-life relay loss resets the whole run and preserves every record'))reason='Missing relay restart check';
    else if(!stdout.includes('PASS trials never write to either adventure slot'))reason='Missing trial save isolation check';
  }else if(type==='routes'){
    const lines=stdout.split(/\r?\n/);
    for(const theme of themes){
      if(!lines.some(line=>line.startsWith(theme+' ')&&line.endsWith('saves migrated')))reason='Missing save migrations for '+theme;
      for(const mode of ['fast','combat'])if(!lines.some(line=>line.startsWith(theme+' lamp '+mode+' ')))reason='Missing '+mode+' traversal of '+theme;
    }
  }else reason='Unknown simulation type';
  return {saves,stories:stories.length,trials:trials.length,...(reason?{reason}:{})};
}

async function main(){
  const only=process.env.ONLY;
  assert(!only||modes.includes(only),'ONLY must be routes, trial or cycle');
  const seeds=(process.env.SEEDS||'3571,1,689,25161,42226,3735769').split(',').map(s=>s.trim());
  assert(seeds.every(s=>/^[1-9]\d*$/.test(s)&&Number(s)<=0xffffffff),'SEEDS must be positive 32-bit integers');
  assert.equal(new Set(seeds).size,seeds.length,'duplicate seeds');
  const jobs=Number(process.env.MATRIX_JOBS||Math.min(4,os.availableParallelism?.()||os.cpus().length));
  assert(Number.isInteger(jobs)&&jobs>=1&&jobs<=16,'MATRIX_JOBS must be between 1 and 16');
  const dir=path.resolve(root,process.env.MATRIX_OUT||'work/matrix');
  fs.mkdirSync(dir,{recursive:true});
  const queue=[];
  for(const seed of seeds)for(const type of modes){
    if(only&&only!==type)continue;
    for(let cycle=0;cycle<(type==='cycle'?5:1);cycle++)queue.push({type,seed,cycle});
  }
  const results=new Array(queue.length);
  let cursor=0,finished=0;
  async function worker(){
    while(cursor<queue.length){
      const index=cursor++,{type,seed,cycle}=queue[index];
      const params=type==='routes'?['--routes']:type==='trial'?['--campaign','--duels']:['--campaign'];
      const name=[type,seed,cycle].join('-');
      const env={...process.env,EMBER_HERO:'',EMBER_SEED:seed,EMBER_CYCLE:String(cycle)};
      const {error,stdout,stderr}=await new Promise(resolve=>{
        execFile(process.execPath,['tests/check-ember.js',...params],
          {cwd:root,env,timeout:180000,windowsHide:true,encoding:'utf8'},
          (error,stdout,stderr)=>resolve({error,stdout,stderr}));
      });
      const summary=coverage(type,stdout);
      const reason=error?(stderr.split(/\r?\n/).find(x=>/^\w*Error\b/.test(x))||error.message).slice(0,300):summary.reason;
      const log=stdout+stderr+(reason?'\nFAIL '+reason+'\n':'');
      fs.writeFileSync(path.join(dir,name+'.log'),log);
      results[index]={name,ok:!reason,...summary,...(reason?{reason}:{})};
      fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify(results.filter(Boolean),null,2));
      console.log('['+(++finished)+'/'+queue.length+']',reason?'FAIL':'PASS',name,reason||'');
    }
  }
  await Promise.all(Array.from({length:Math.min(jobs,queue.length)},worker));
  const failures=results.filter(r=>!r.ok).length;
  const sum=key=>results.reduce((n,r)=>n+r[key],0);
  console.log('SUMMARY',results.length-failures,failures,'|',sum('stories'),'stories,',sum('trials'),'trials,',sum('saves'),'snapshots');
  process.exitCode=Number(failures>0);
}
module.exports={coverage};
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1;});
