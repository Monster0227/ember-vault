  function controlLabel(action){
    if(!coarse())return K(action);
    return {left:'摇杆向左',right:'摇杆向右',up:'摇杆向上',down:'摇杆向下',use:'道具'}[action]||KEY_LABEL[action];
  }
  function practiceSign(x, slot){
    const key='skill'+slot;
    return {x,keys:[key],t:()=>{
      const skill=SKILLS[CHARS[p.char].skills[slot-1]];
      const tips=['面朝木偶，冲过它的身体。','贴近木偶，让绕身的灯火扫中它。','对准前方一排木偶，从远处出手。'];
      return (coarse()?'轻点技能 '+slot:'按 '+K(key))+' · '+skill.name+'\n'+(p.char==='lamp'?tips[slot-1]:skill.info);
    }};
  }
  const TUTORIAL={theme:'furnace',tutorial:true,n:'教程',name:'焚炉底层',en:'The Furnace Below',w:4680,seed:1207,hpK:1,dmgK:1,exit:4520,chapter:1,secrets:[[4410,FLOOR,'embers']],
    plats:[[870,345,150],[1080,262,140],[1250,365,210],[1890,350,130]],terrain:[[690,90,420]],
    ens:[[1660,480,'dummy'],[1780,480,'dummy'],[1950,350,'dummy'],[2980,480,'dummy'],[3100,480,'dummy'],[3370,480,'dummy'],[3850,480,'dummy'],[3940,480,'dummy']],
    chests:[],spikes:[[2140,9]],acid:[],gaps:[],caches:[2880],traps:[{k:'spout',x:2600,per:2.6,ph:0,h:170,fire:true}],
    signs:[{x:250,keys:['left','right'],t:()=>(coarse()?'左右推摇杆移动':K('left')+' / '+K('right')+' 左右移动')+'。这里的药瓶、道具和魂火用不完。'},
      {x:560,keys:['jump'],t:()=>(coarse()?'点「跳跃」':'按 '+K('jump')+' 起跳')+'。'+((p.char==='lamp'||p.char==='kite')?'空中再按一次可以二段跳。':'按得越久，跳得越高。')},
      {x:1330,keys:['down','jump'],t:()=>coarse()?'向下推住摇杆，点「跳跃」穿过木台。下面能落脚时，也可以向下翻滚。':'按住 '+K('down')+'，按 '+K('jump')+' 穿过木台。下面能落脚时，也可按 '+K('roll')+' 向下翻滚。'},
      {x:1530,keys:['attack'],t:()=>p.char==='bow'
        ?'按住'+(coarse()?'「攻击」':' '+K('attack')+' ')+'连续射箭，每第三支能穿透敌人。'+(coarse()?'摇杆朝上或朝下时点攻击':'按住上或下再攻击')+'会挥刀，空中下劈命中能弹起。'
        :'靠近有标记的木桩，'+(coarse()?'点「攻击」出招。上推摇杆可上挑，空中下推可下劈。':'按 '+K('attack')+' 出招。按住 '+K('up')+' 可上挑，空中按住 '+K('down')+' 可下劈。')},
      {x:2040,keys:['down','attack'],t:()=>(coarse()?'空中向下推住摇杆，再点「攻击」。':'空中按住 '+K('down')+' 再按 '+K('attack')+'。')+'\n下劈击中尖刺或敌人就会弹起。'},
      {x:2440,keys:['roll'],t:()=>(coarse()?'点「翻滚」':K('roll')+' 翻滚')+'可以避开伤害，穿过前面的炉火。'},
      practiceSign(2800,1),
      practiceSign(3260,2),
      practiceSign(3670,3),
      {x:4040,keys:['heal','use','cycle'],t:()=>coarse()?'点药瓶治疗。旁边的道具键，轻点使用，向左或向右滑动换道具。':K('heal')+' 喝药治疗 · '+K('use')+' 使用道具 · '+K('cycle')+' 换道具',gift:true},
      {x:4340,keys:['attack','map'],t:()=>'有裂纹的墙可以打破。\n'+(coarse()?'点右上角的地图查看出口。':'按 '+K('map')+' 打开地图。前面就是出口。')}]};
