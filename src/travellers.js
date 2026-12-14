  function nearSecretDoor(){return secrets.find(s=>s.open&&Math.abs(p.x+p.w/2-s.x)<54&&Math.abs(p.y+p.h-s.y)<52);}
  function rememberDiscovery(key,value){
    (run.found||(run.found={}))[key]=value;
    // The floor snapshot and the current journey must agree after a retry or reload.
    if(entry)(entry.found||(entry.found={}))[key]=value;
  }
  function rememberSecret(s,value){rememberDiscovery('s'+stage+':'+secrets.indexOf(s),value);}
  function nearbyWayfarer(){
    const npc=L.wayfarer;
    if(npc&&Math.abs(p.x+p.w/2-npc.x)<82&&Math.abs(p.y+p.h-npc.y)<52)return npc;
    return null;
  }
  function speakWayfarer(npc){
    enemies.forEach(e=>{if(!e.dead&&Math.abs(e.x-p.x)<220){e.wind=0;e.cd=Math.max(e.cd,.8);}});
    const key='road:'+npc.id;
    const visited=!!run.found?.[key];
    if(npc.id==='runner'&&keepsakes.shade&&!run.found?.shadeCord){
      startTalk([
        [npc.name,'阿苓！那封信就是她塞给我的：「爹，给我留碗汤。」我还欠她这一趟腿呢。'],
        [npc.name,'灯提梁断了。我拆一截封信的红线，给你打个双扣。下个驿站卖汤的就是她爹，替我把那句话也捎去。']
      ],()=>{
        if(run.found?.shadeCord)return;
        rememberDiscovery(key,true);rememberDiscovery('shadeCord',true);saveRun();
        say('灯罩系上了红线 · 带去驿站汤摊右边的矮钩。',4);
      });return;
    }
    let story=visited?[npc.again]:npc.lines;
    if(npc.id==='runner'&&run.found?.shadeCord)story=[run.found.shadeHome?'这趟信送到了。等她回来，我问问那碗汤咸不咸。':'双扣拴住了，不会掉。汤摊右边有只矮钩，走过去就瞧见了。'];
    if(!visited&&npc.id==='ferrier'&&run.found?.['road:mason']){
      story=['桥头的石匠让你来的？你看船头，这个空灯罩就是他捞的。底下的「苓」字太浅，我用炭描过一遍。',...story.slice(1)];
    }
    const fitCartBell=npc.id==='ringer'&&run.found?.shadeHome&&!run.found?.supperCart;
    if(fitCartBell)story=[...story,'阿苓家的灯挂好了？那我得把车拾掇出来。她小的时候，一听见车铃就端着碗跑出来。',
      '搭把手，按住车把。好，铃铛拧牢了。等城里的窗一开，我就把第一锅粥推到她家去。'];
    else if(npc.id==='ringer'&&run.found?.supperCart)story=['这铃不怎么脆了。也好。天没亮时，别把整条街都吵醒。'];
    const lines=story.map(text=>[npc.name,text]);
    if(fitCartBell)lines[lines.length-1][3]='fitCartBell';
    notice.style.opacity=0;messageT=0;
    startTalk(lines,()=>{
      const fitted=fitCartBell&&!run.found?.supperCart;
      if(fitted)rememberDiscovery('supperCart',true);
      if(visited||run.found?.[key]){if(fitted)saveRun();return;}
      rememberDiscovery(key,true);
      if(npc.id==='mason')note('lore','knocks');
      if(npc.gift){
        const [id,count]=npc.gift;
        gain(id,count);
        entry.bag[id]=(entry.bag[id]||0)+count;
      }
      saveRun();
    });
  }
  // Hidden rooms have independent clocks and colliders. The actors, attacks and
  // projectiles outside the door never enter this simulation.
  // Rows are [left, surface, width, type, amplitude, period, phase].
