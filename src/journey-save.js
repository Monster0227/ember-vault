  function loadSave(selected=false){
    try{
      const save=JSON.parse(localStorage.getItem(saveSlot(selected)));
      if(validRecord(save))return save;
    }catch(e){}
    return null;
  }
  function bossSnap(){
    const b=enemies.find(e=>e.type==='boss');
    if(!b)return null;
    if(b.dead)return {defeated:true,rewarded:!!b.rewarded};
    return {hp:b.hp,max:b.max,phase:b.phase||0,rage:!!b.rage,phase3:!!b.phase3};
  }
  function journeySnapshot(){
    return {hp:p.hp,max:p.max,damage:p.damage,potions:p.potions,embers:embers,score:score,kills:kills,bag:Object.assign({},bag),relics:Object.assign({},relics),keep:Object.assign({},keepsakes),skills:Object.assign({},p.skills),soul:p.soul,plateHits:p.plateHits,leechKills:p.leechKills,shards:p.shards||0,found:Object.assign({},run.found||{}),maps:Object.assign({},run.maps||{})};
  }
  // The floor entry is a retry point. The live floor is a separate, optional
  // v9 extension. Keep payouts and their sources in one atomic storage write.
  function floorProgress(){
    return {
      embers,score,kills,plateHits:p.plateHits,leechKills:p.leechKills,
      windUsed:!!p.windUsed,veil:!!flags.veil,rested:!!flags.rested,met:!!flags.met,
      lesson:!!run['les'+stage],bossMet:!!run['bossMet_'+L.bossKind],
      fallen:enemies.flatMap((e,i)=>i<L.ens.length&&e.dead&&e.type!=='boss'?[i]:[]),
      broken:breakables.filter(b=>!b.gate&&b.broken).map(b=>b.x),
      relic:L.rest?shopRelic:null
    };
  }
  function restoreFloor(f){
    if(!f)return;
    if(Number.isSafeInteger(f.embers)&&f.embers>=0)embers=f.embers;
    if(Number.isSafeInteger(f.score)&&f.score>=0)score=f.score;
    if(Number.isSafeInteger(f.kills)&&f.kills>=0)kills=f.kills;
    for(const key of ['plateHits','leechKills'])if(Number.isSafeInteger(f[key]))p[key]=f[key];
    p.windUsed=!!f.windUsed;flags.veil=!!f.veil;flags.rested=!!f.rested;flags.met=!!f.met;
    if(f.lesson)run['les'+stage]=1;
    if(f.bossMet&&L.bossKind)run['bossMet_'+L.bossKind]=true;
    if(L.rest&&ITEMS[f.relic]?.kind==='relic')shopRelic=f.relic;
    if(Array.isArray(f.fallen))for(const i of f.fallen){
      if(!Number.isInteger(i)||!enemies[i]||enemies[i].type==='boss')continue;
      Object.assign(enemies[i],{dead:true,hp:0,dieT:0});
    }
    if(Array.isArray(f.broken))for(const b of breakables)if(!b.gate&&f.broken.includes(b.x))b.broken=true;
  }
  function saveRun(coda){if(trial||awaitingFirstStage||!L||!p||L.tutorial||state==='menu'||!entry)return;try{const boss=bossSnap();
    // Returning to the menu at the defeat screen must be equivalent to
    // reviving at that lamp. An explicit floor retry still starts at entry.
    const revive=!coda&&checkpoint&&p.checkX!=null&&p.hp<=0;
    const resume=!coda&&(p.hp>0||revive);
    const supplies=resume&&!boss?.defeated?{
      hp:revive?p.max:p.hp,potions:revive?Math.max(1,p.potions):p.potions,soul:revive?3:p.soul,bag
    }:undefined;
    const record=JSON.stringify({v:9,stage:stage,char:p.char,cycle:cycle,selectedItem:sel,checkX:p.checkX,boss,supplies,floor:resume?floorProgress():undefined,afterBoss:boss?.defeated&&!coda?journeySnapshot():undefined,coda:coda,e:coda?journeySnapshot():entry,run:{marker:run.marker||undefined,guideX:Math.floor(run.guideX),litWicks:run.litWicks,wardParty:run.wardParty,guided:!!run.guided,awakened:run.awakened||0,practiceSlot:run.practiceSlot||0,lessonMask:run.lessonMask||0,keeper:!!run.keeper,c2:!!run.chapter2,c3:!!run.chapter3,c4:!!run.chapter4,seen:run.seen||{},maps:run.maps||{},found:run.found||{},visited:run.visited||{},firstElite:!!run.firstElite,time:run.time||0,deaths:run.deaths||0,shortcut:!!run.shortcut,coach:!!run.coachSkip}});localStorage.setItem(saveSlot(selectedRoute),record);lastWrittenSave=record;}catch(e){}}
  // A title screen, practice room or stale background tab must never create a journey.
  function saveActiveJourney(){
    if(!['play','bag','map','shop','chest','upgrade'].includes(state)||passage||L.tutorial||!lastWrittenSave)return;
    try{if(localStorage.getItem(saveSlot(selectedRoute))===lastWrittenSave)saveRun();}catch(e){}
  }
  function clearSave(){if(trial||awaitingFirstStage)return;lastWrittenSave=null;try{localStorage.removeItem(saveSlot(selectedRoute));}catch(e){}}
