'use strict';
const assert=require('node:assert/strict');
// No relocation, direct damage, invulnerability, or forced room changes. Drive
// the same inputs as a player and let the fixed-step world resolve encounters.
module.exports=function campaign({t,press,release,finishTalk,storage,traverse,nodes}){
 const step=(n=1)=>{for(let i=0;i<n;i++)t.step(1/60)};
 const tap=k=>{press(k);release(k)};
 function fight(index,hero){
   let frames=0,attempts=0,battling=false,attacks=new Set(),intro=false,damaged=0,nextItem=0;
   const stage=t.stage,isTrial=!!t.trial;
   const clear=()=>['KeyA','KeyD','KeyJ','KeyS','KeyW'].forEach(release);
   clear();
   while(t.stage===stage&&frames++<60*240){
     const boss=t.enemies.find(e=>e.type==='boss'),p=t.player;
     if(t.state==='talk'){finishTalk();battling=false;continue;}
     if(t.trial?.ready>0){step();continue;}
     if(t.state==='dead'){
       clear();if(isTrial){console.log('  defeated on',index);return false;}
       assert(++attempts<12,'boss attempts exceeded: '+[hero,index,t.L.name,t.cycle,boss?.hp,boss?.max].join(' '));
       nodes['main-action'].onclick();battling=false;continue;
     }
     if(t.state==='cine'||t.state==='win'||t.credits){step();if(t.credits)tap('Enter');if(t.state==='win'&&!t.credits&&!t.talk)break;continue;}
     if(!boss||boss.dead||!t.flags.boss){clear();press('KeyD');step();continue;}
     if(!battling){press('KeyJ');battling=true;intro=true;}
     const dx=boss.x+boss.w/2-p.x-p.w/2,dist=Math.abs(dx),dir=dx>0?'KeyD':'KeyA',other=dx>0?'KeyA':'KeyD';
     release(other);
     if(dist>boss.w/2+(hero==='bow'?195:29)||p.face*dx<0&&dist>12)press(dir);else release(dir);
     if(boss.move)attacks.add(boss.move);
     if((p.hp<=p.max-60||p.hp<=40)&&p.potions)t.action('heal');
     const cx=p.x+p.w/2;
     const wave=high=>t.waves.some(q=>(q.k==='toll')===high&&(cx-q.x)*q.dir>0&&Math.abs(cx-q.x)<(high?52:83));
     // A rising gust or dodge can land on a side ledge. Drop back to the
     // arena floor instead of swinging horizontally over the boss forever.
     const above=p.ground&&p.y+p.h<boss.y+boss.h-60;
     if(above)press('KeyS');else release('KeyS');
     if(p.ground&&p.roll<=0&&(above||(boss.move==='slam'&&boss.wind>0&&boss.wind<.23)||wave(false)))t.action('jump');
     const danger=boss.wind>0&&boss.wind<.14&&dist<230&&!['summon','expose'].includes(boss.move)
       ||boss.move==='charge'&&boss.act>0&&dist<boss.w/2+78&&boss.face*dx<0
       ||wave(true)||t.shots.some(q=>Math.hypot(q.x-cx,q.y-p.y-24)<40);
     if(danger&&p.inv<.08&&p.roll<=0&&p.rollCd<=0)t.action('roll');
     const exposed=!(boss.under>.5)&&!(boss.phaseInv>0);
     // Use the equipped consumable only when in reach. Shop purchases, stock,
     // targeting and damage all flow through the same controls as live play.
     const item=t.sel;
     if(!isTrial&&exposed&&frames>=nextItem&&t.bag[item]&&dist<240&&
        (item==='frost'||t.itemLock(item,cx,p.y+(item==='knife'?22:18))?.e===boss)){
       const count=t.bag[item];t.action('use');assert.equal(t.bag[item],count-1);
       nextItem=frames+(item==='bomb'?150:48);
     }
     const learned=!t.run.guided?3:t.run.awakened;
     if(learned>=2&&p.soul>=2&&exposed&&dist<270){
       if((hero==='lamp'||hero==='kite')&&!(p.ringT>0)&&dist<95)t.action('skill2');
       else if(hero==='bell'&&!(p.domeT>0)&&dist<125)t.action('skill2');
       else if(hero==='bow'||hero==='iris'&&dist<206||hero==='moth'&&dist<226)t.action('skill2');
       else if(p.soul===3&&learned>=3&&hero!=='bow'&&dist>boss.w/2&&p.face*dx>0)t.action('skill3');
     }else if(learned>=1&&p.soul&&exposed&&dist<210&&
       (learned===1||danger&&p.rollCd>0&&p.inv<.08&&['lamp','moth','kite'].includes(hero)))t.action('skill1');
     if(boss.y+boss.h<p.y+12&&p.ground&&hero!=='bow')t.action('jump');
     const hp=p.hp;step();if(hp>p.hp)damaged++;
   }
   clear();
   assert(intro&&frames<60*240,'battle blocked at '+stage+' '+hero+' '+JSON.stringify([t.state,t.player.x,t.player.hp,t.enemies[0]?.hp,t.enemies[0]?.move,t.enemies[0]?.phase]));
   console.log('  '+t.STAGES[index].name,hero,(frames/60).toFixed(1)+'s including scenes',damaged,'hits',attempts,'revivals',Array.from(attacks).join('/'));
   if(isTrial){assert.equal(t.state,'win');clear();return true;}
   if(index===12){assert.equal(t.state,'win');assert(nodes.panel.innerHTML.includes('id="ng"'));return;}
   assert.equal(t.stage,index+1);step(60);
 }
 function station(){
   const index=t.stage;let rested=false,bought=false;
   press('KeyD');
   for(let i=0;t.stage===index&&i<60*18;i++){
     if(!rested&&Math.abs(t.player.x+13-t.L.fire)<48){t.action('interact');rested=true;}
     if(!bought&&Math.abs(t.player.x+13-t.L.shop)<40){
       t.action('interact');finishTalk();assert.equal(t.state,'shop');
       for(const [key,price,stock,qty] of [['Digit2',60,()=>t.player.potions,1],['Digit3',50,()=>t.bag.bomb,2]]){
         const before=t.embers,count=stock(),cost=Math.round(price*t.STAGES[index-1].hpK/5)*5;
         const affordable=before>=cost;
         tap(key);
         assert.equal(t.embers,before-(affordable?cost:0));assert.equal(stock(),count+(affordable?qty:0));
       }
       tap('Escape');assert.equal(t.state,'play');bought=true;press('KeyD');
     }
     step();
   }
   release('KeyD');assert(rested&&bought);assert.equal(t.stage,index+1);step(65);finishTalk();
 }
 const roster=['lamp','bell','bow','iris','moth','kite'];
 assert.deepEqual(Object.keys(t.CHARS).sort(),roster.slice().sort(),'uncovered hero');
 const heroes=process.env.EMBER_HERO?[process.env.EMBER_HERO]:roster;
 assert(heroes.every(hero=>roster.includes(hero)),'unknown EMBER_HERO');
 const arenas=Array.from(t.STAGES, (room,i)=>room.arena?i:-1).filter(i=>i>=0);
 assert.equal(arenas.length,4);
 const cycle=Number(process.env.EMBER_CYCLE||0);
 assert(Number.isInteger(cycle)&&cycle>=0&&cycle<=4,'invalid EMBER_CYCLE');
 // Import only the minimum unlocks for a selected cycle or a standalone
 // challenge. The full first-cycle run earns the next four heroes in play.
 function prepare(hero,required){
   const profile=t.exportProfile();
   const clears=Math.max(profile.clears,required,hero==='kite'?0:roster.indexOf(hero));
   const post=hero==='kite'&&!profile.post?{seals:12,falls:1,time:49.5}:profile.post;
   if(clears!==profile.clears||post!==profile.post){
     const save=t.decodeProfile(JSON.stringify({...profile,clears,unlocked:clears?4:profile.unlocked,post}));
     assert(save&&t.installProfile(save),'valid profile fixture');
   }
   for(const [i,id] of roster.entries())assert.equal(t.charOpen(id),id==='kite'?!!t.postBest:i<=t.clears,'roster '+id);
   assert(t.charOpen(hero));
 }
 if(process.argv.includes('--duels')){
   let completed=0;
   for(const hero of heroes){
     prepare(hero,0);
     const progress=t.clears,journal=JSON.stringify(t.codex);
     for(const mode of [0,1,2,3,4]){
       t.showMenu();t.trialHero=hero;t.trialPick=mode;t.renderTrials();
       assert(nodes.panel.innerHTML.includes('data-bearer="'+hero+'" aria-pressed="true"'));
       assert.equal(t.getTrialRecord(),null,'independent personal best per hero and mode');
       nodes['duel-go'].onclick();
       let fought=0,attempt=1;
       const rush=mode===4;
       while(fought<(rush?4:1)){
         const s=t.trial,slot=rush?fought:mode;
         assert.equal(s.rush,rush);assert.equal(s.index,slot);assert.equal(s.cleared,fought);
         assert.equal(t.player.char,hero);assert.equal(t.stage,arenas[slot]);assert.equal(t.cycle,0);
         assert.equal(t.player.damage,t.CHARS[hero].dmg+slot*5+s.edge);
         assert.equal(t.player.soul,3);assert.equal(s.split,s.seconds);
         if(!fought){
           assert.equal(s.seconds,0);assert.equal(s.hits,0);assert.equal(s.edge,0);assert.equal(s.splits.length,0);
           assert.equal(t.player.hp,(t.CHARS[hero].hp+1)*20);assert.equal(t.player.potions,rush?2:1);
         }
         if(!fight(t.stage,hero)){
           assert.equal(t.state,'dead');assert.equal(t.getTrialRecord(),null);
           assert(++attempt<=16,'trial retry limit '+hero+' '+mode);
           nodes['main-action'].onclick();assert.notEqual(t.trial,s);fought=0;continue;
         }
         fought++;assert.equal(s.cleared,fought);assert(s.splits[slot]>0);
         assert(Math.abs(s.splits.reduce((a,b)=>a+b,0)-s.seconds)<1e-6);
         if(!rush||fought===4)break;
         assert.equal(t.getTrialRecord(),null,'partial relay must not count');
         const {potions,hp,max}=t.player,{edge}=s;
         const soup=hp<=40&&hp+40<max;
         if(soup)assert(nodes.panel.innerHTML.includes('温汤'));
         nodes[soup?'alt-0':'main-action'].onclick();
         assert.equal(t.trial,s);assert.equal(t.player.potions,potions);
         assert.equal(t.player.hp,Math.min(max,hp+(soup?80:40)));
         assert.equal(s.edge,edge+(soup?0:6));
       }
       const best=t.getTrialRecord();assert(best&&best.time>0);assert.equal(best.time,t.trial.seconds);
       assert.equal(best.perfect,t.trial.hits===0);
       assert.equal(t.clears,progress);assert.equal(JSON.stringify(t.codex),journal);
       completed++;
       console.log('PASS trial',hero,mode,Math.round(t.trial.seconds)+'s',t.trial.hits+' hits',t.trial.dodges+' dodges',attempt+' attempts');
     }
   }
   assert.equal(completed,heroes.length*5);
   const archive=t.decodeProfile(JSON.stringify(t.exportProfile()));
   assert(archive);assert.equal(Object.keys(archive.records).length,completed);
   // Repeat the relay, win the first bout, then release all controls. A loss
   // on the second bell must end the run without erasing the existing record.
   const hero=heroes[0];
   t.showMenu();t.trialHero=hero;t.trialPick=4;t.startTrial();
   assert(fight(arenas[0],hero),'opening bout of the retry check');
   nodes['main-action'].onclick();
   const failed=t.trial;
   assert.equal(failed.index,1);assert.equal(failed.cleared,1);
   for(let frame=0;t.state==='play'&&frame<90*60;frame++)step();
   assert.equal(t.state,'dead');assert.equal(failed.cleared,1);
   nodes['main-action'].onclick();
   assert.notEqual(t.trial,failed);assert.equal(t.stage,arenas[0]);
   assert.equal(t.trial.index,0);assert.equal(t.trial.cleared,0);assert.equal(t.trial.edge,0);
   assert.equal(t.trial.seconds,0);assert.equal(t.trial.hits,0);assert.equal(t.trial.splits.length,0);
   assert.equal(t.player.hp,t.player.max);assert.equal(t.player.potions,2);
   assert.deepEqual(t.exportProfile().records,archive.records);
   console.log('PASS one-life relay loss resets the whole run and preserves every record');
   return;
 }
 assert.deepEqual(roster.filter(id=>t.charOpen(id)),['lamp'],'a new profile only has one hero');
 for(const hero of heroes){
   t.showMenu();
   prepare(hero,cycle);
   const old=t.clears,side=storage['ember:selected-save'];
   t.startJourney(hero,cycle);finishTalk();step(65);assert.equal(t.cycle,cycle);
   const walk=[];
   for(let i=0;i<t.STAGES.length;i++){
     assert.equal(t.stage,i);assert.equal(t.player.char,hero);walk.push(t.L.name);
     if(t.L.wicks)traverse(t.L.theme,hero,'story');
     else if(t.L.arena)fight(i,hero);
     else if(t.L.rest)station();
     else assert.fail(t.L.name);
   }
   assert.equal(walk.length,13);assert.equal(t.clears,old+1);assert.equal(storage['ember:save'],undefined);
   if(old<4)assert(t.charOpen(roster[old+1]),'next hero unlocked at the credits');
   assert.equal(t.charOpen('kite'),!!t.postBest,'courier only earned by parkour');
   assert.equal(storage['ember:selected-save'],side);assert(t.keepsakes.chain);assert(t.score>0);
   console.log('PASS',hero,'entire story through credits',Math.round(t.run.time)+'s active',t.run.deaths,'deaths',t.kills,'kills',t.score,'score');
 }
};
