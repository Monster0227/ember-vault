  const roadPlans={
    prison:{cuts:[1875,2255],lengths:[1350,1800],v8Lengths:[2460,3100],gate:'木栅',deck:'timber',foes:['guard','crawler','guard','spear'],hazard:'tspike'},
    sewers:{cuts:[1210,3370],lengths:[1420,1910],v8Lengths:[2800,3350],gate:'水闸',deck:'grate',foes:['crawler','shield','bomber','guard'],hazard:'spout'},
    ramparts:{cuts:[1440,2920],lengths:[1480,1920],v8Lengths:[2950,3500],gate:'吊桥栅',deck:'timber',foes:['spear','guard','shield','archer'],hazard:'wind'},
    ossuary:{cuts:[1695,3000],lengths:[1510,1930],v8Lengths:[3100,3600],gate:'骨门',deck:'timber',foes:['guard','caster','crawler','spear'],hazard:'jet'},
    tower:{cuts:[1630,3570],lengths:[1570,1990],v8Lengths:[3200,3650],gate:'齿闸',deck:'grate',foes:['shield','guard','spear','bomber'],hazard:'piston'}
  };
  function roadX(room,x){
    const layout=roadPlans[room.theme];
    let result=x;
    for(let i=0;i<layout.cuts.length;i++)if(x>=layout.cuts[i])result+=layout.lengths[i];
    return result;
  }
  // The upper path begins on the winch. Single-jump travelers can follow it too.
  function layRafters(room,gate,deck){
    const layout={
      prison:['晾衣索道','#ffbf6f','bomb',[[122,249,129],[303,194,122],[484,232,128],[670,183,146]]],
      sewers:['水车栈道','#7de8cb','frost',[[128,256,121],[293,216,119,'y'],[460,174,122],[640,213,148]]],
      ramparts:['风旗长廊','#ffae7f','knife',[[130,249,129],[302,198,112,'cr'],[472,162,117,'cr'],[652,215,138]]],
      ossuary:['祈灯回廊','#acdcff','frost',[[134,246,117],[314,183,122],[476,207,108,'x'],[656,155,142]]],
      tower:['报时横梁','#ffdd8e','bomb',[[130,247,117],[292,211,110,'y'],[460,163,103,'cr'],[609,204,112,'x'],[788,150,144]]]
    }[room.theme];
    const [name,c,item,rows]=layout,steps=[];
    for(const [offset,y,w,k] of rows){
      const x=gate+offset;steps.push({x,y,w,k});
      if(k==='cr')(room.crumbles??=[]).push([x,y,w]);
      else if(k)(room.movers??=[]).push([x,y,w,k==='x'?29:0,k==='y'?-29:0,3.1,.2]);
      else room.plats.push([x,y,w,deck]);
    }
    const a=steps[steps.length-1];room.rafters={name,c,item,steps,x:a.x+a.w*.53,y:a.y};
  }
  function checkRafters(){
    const q=L.rafters;if(!q||run.found?.['beam'+stage])return;
    if(!flags.sawBeam&&p.y+p.h<=321&&Math.abs(L.roadGate.x-p.x)<80&&p.ground){
      flags.sawBeam=true;say(q.name+' · 沿金色燕尾旗走，有人留下了补给',2.1);
    }
    if(!p.ground||Math.abs(q.x-p.x-13)>45||Math.abs(p.y+p.h-q.y)>6)return;
    const n=q.item==='knife'?3:1;
    rememberDiscovery('beam'+stage,true);embers+=45;gain(q.item,n,true);
    if(entry){entry.embers+=45;entry.bag[q.item]=(entry.bag[q.item]||0)+n;}
    burst(q.x,q.y-24,q.c,24);beep(659,.22,'sine',.04);
    say(q.name+' · 余烬 +45　'+ITEMS[q.item].name+' +'+n,2.8);saveRun();
  }
