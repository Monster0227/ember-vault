'use strict';
// npm ci --ignore-scripts once, then npm run test:browser. The selected browser
// must already exist on this machine. Every test creates a fresh browser context.
const {execFileSync}=require('node:child_process'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..');
const provided=process.argv[2]&&path.resolve(process.argv[2]);
const work=path.join(root,'work');
if(!provided)fs.mkdirSync(work,{recursive:true});
const dir=provided?null:fs.mkdtempSync(path.join(work,'qa-'));
const html=provided||path.join(dir,require('./pack-offline.cjs').name+'.html');
const shots=process.env.SHOTS&&path.resolve(process.env.SHOTS);
function run(name,args=[],opts={}){
 console.log('\n=== '+name+' ===');
 const env={...process.env,TEST_URL:'',TOUCH_ONLY:'',ONLY_WIDTH:'',...opts};
 if(shots)env.SHOTS=path.join(shots,name);
 execFileSync(process.execPath,args,{cwd:root,stdio:'inherit',env});
}
try{
 if(!provided)run('package',['tools/pack-offline.cjs',html]);
 console.log('Production page and offline media checks');
 run('release',['tests/browser-release.cjs',html]);
 run('payload',['tests/browser-payload.cjs',html]);
 run('books',['tests/browser-books.cjs',html]);
 run('gamepad',['tests/browser-gamepad.cjs',html]);
 run('pwa',['tests/browser-pwa.cjs']);
 run('raw',['tests/browser-media.cjs',path.join(root,'dist/index.html')]);
 run('media',['tests/browser-media.cjs',html]);
 run('audio-compat',['tests/browser-audio-compat.cjs',html]);
 run('hosted',['tests/browser-hosted.cjs']);
 if(process.env.PREVIOUS_HTML)run('transfer',['tests/browser-vault-transfer.cjs',path.resolve(process.env.PREVIOUS_HTML),html]);
 console.log('Lab builds compare the release byte for byte, then use a separate test epilogue');
 for(const check of ['ui','archive','duel','resume','post','items','vault'])run(check,['tests/browser-'+check+'.cjs',html]);
 if(process.env.PREVIOUS_DIST)run('upgrade',['tests/browser-upgrade.cjs',path.resolve(process.env.PREVIOUS_DIST),html]);
 run('current',['tests/browser-upgrade.cjs',path.join(root,'dist'),html]);
 for(const hero of ['lamp','bell','bow','iris','moth','kite']){
   const args=['tests/browser-story.cjs',html];
   if(hero==='bow')args.push('--lantern','--cinema');
   if(hero==='bell')args.push('--returned');
   run(hero,args,{EMBER_HERO:hero});
 }
 console.log('PASS browser interaction, upgrade, media, parkour and all six offline campaigns');
}finally{
 if(dir){if(fs.existsSync(html))fs.unlinkSync(html);fs.rmdirSync(dir);}
}
