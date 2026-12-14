  const DEFAULT_KEYS={left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],up:['KeyW','ArrowUp'],down:['KeyS','ArrowDown'],jump:['Space'],attack:['KeyJ'],roll:['KeyK','ShiftLeft'],skill1:['Digit1','Numpad1'],skill2:['Digit2','Numpad2'],skill3:['Digit3','Numpad3'],heal:['KeyL'],use:['KeyU'],cycle:['KeyQ'],interact:['KeyE'],bag:['Tab','KeyB'],map:['KeyM']};
  const KEY_ORDER=['left','right','up','down','jump','attack','roll','skill1','skill2','skill3','heal','use','cycle','interact','bag','map'];
  const KEY_LABEL={left:'向左走',right:'向右走',up:'向上（上挑）',down:'向下（下劈 / 下落）',jump:'跳跃',attack:'攻击',roll:'翻滚',skill1:'技能一',skill2:'技能二',skill3:'技能三',heal:'治疗',use:'使用道具',cycle:'切换道具',interact:'交谈 / 开箱 / 查看',bag:'行囊',map:'地图'};
  let settings={vol:1,music:.7,sfx:.8,fx:'auto',shake:true,nums:true,textSpeed:1,subtitleAdvance:'auto',touch:'auto',minimap:true,buzz:true,touchA:1,touchX:0,touchY:0},BIND=JSON.parse(JSON.stringify(DEFAULT_KEYS)),codeAct={},rebinding=null;
  // Stored preferences are optional. Validate values before they reach DOM
  // labels, audio nodes or the key map. Reject ambiguous key sets as a unit.
  function bindable(c){
    return typeof c==='string'&&/^[A-Z][A-Za-z0-9]{0,30}$/.test(c)&&
      !['Escape','Unidentified','MetaLeft','MetaRight','CapsLock','TabLeft','ContextMenu'].includes(c);
  }
  function preferences(s){
    const ranges={vol:[0,1],music:[0,1],sfx:[0,1],touchA:[0,1],touchX:[-80,80],touchY:[-60,40]};
    const choices={fx:['auto','high','low'],touch:['auto','show','hide'],subtitleAdvance:['auto','manual'],textSpeed:[.6,1,1.7]};
    for(const k of Object.keys(settings)){
      const v=s[k];
      if(ranges[k]){
        if(Number.isFinite(v))settings[k]=Math.max(ranges[k][0],Math.min(ranges[k][1],v));
      }else if(choices[k]?choices[k].includes(v):typeof v==='boolean')settings[k]=v;
    }
  }

  function rebuildKeys(){
    codeAct={};KEY_ORDER.forEach(a=>(BIND[a]||[]).forEach(c=>{if(c&&!codeAct[c])codeAct[c]=a;}));
    for(const [action,label] of [['bag','背包'],['map','地图']]){
      const keys=BIND[action].map(keyName).join(' / ');
      document.getElementById(action+'-btn').title=keys?label+'（'+keys+'）':label;
    }
  }
  try{
    const s=JSON.parse(localStorage.getItem('ember:settings')||'null');
    if(s){
      preferences(s);
      if(s.keys){
        const legacy=s.keyLayout==null;
        if(legacy){BIND.bag=['KeyB'];BIND.map=['KeyM','Tab'];}
        for(const a of KEY_ORDER)if(Array.isArray(s.keys[a]))BIND[a]=s.keys[a].slice(0,2);
        // Former defaults put Tab in the map's secondary slot. Keep explicit rebindings.
        if(legacy&&BIND.map[1]==='Tab'&&BIND.bag.length===1&&!KEY_ORDER.some(a=>a!=='map'&&BIND[a].includes('Tab'))){
          BIND.map.pop();
          if(BIND.bag[0]==='KeyB')BIND.bag.unshift('Tab');else BIND.bag.push('Tab');
        }
      }
    }
  }catch(e){}
  {
    const codes=Object.values(BIND).flat();
    if(KEY_ORDER.some(a=>!BIND[a].length)||!codes.every(bindable)||new Set(codes).size!==codes.length)
      BIND=JSON.parse(JSON.stringify(DEFAULT_KEYS));
  }
  rebuildKeys();
  function saveSettings(){try{localStorage.setItem('ember:settings',JSON.stringify(Object.assign({},settings,{keyLayout:2,keys:BIND})));}catch(e){}}
  function isKey(a){if(controller.held[a])return true;const b=BIND[a];return !!(b&&(keys[b[0]]||(b[1]&&keys[b[1]])));}
  function keyName(c){if(!c)return '—';if(/^Key/.test(c))return c.slice(3);if(/^Digit/.test(c))return c.slice(5);if(/^Numpad\d/.test(c))return '小键盘'+c.slice(6);return {Space:'空格',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',ShiftLeft:'Shift',ShiftRight:'右 Shift',ControlLeft:'Ctrl',ControlRight:'右 Ctrl',AltLeft:'Alt',AltRight:'右 Alt',Enter:'回车',Tab:'Tab',Backspace:'退格',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`',Backslash:'\\'}[c]||c;}
  const K=a=>controller.active&&padLabels[a]||keyName((BIND[a]||[])[0]);   // 提示文字里显示玩家现在用的按键
  // 主线逐次解锁同伴，邮路另有独立奖励。
