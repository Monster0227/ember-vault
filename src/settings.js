  function renderSettings(from,error=''){
    const scroll=from?0:(panel.querySelector?.('.modal-body')?.scrollTop||0);
    const origin=!from&&document.activeElement,prior=origin?.dataset||{};
    const target=rebinding||prior.bind&&{a:prior.bind,i:prior.slot};
    const focus=target?'[data-bind="'+target.a+'"][data-slot="'+target.i+'"]':
      prior.opt?'[data-opt="'+prior.opt+'"][data-v="'+prior.v+'"]':origin?.id==='keys-reset'?'#keys-reset':null;
    const keymapOpen=!from&&panel.querySelector?.('.keyboard-options:not(.pad-guide)')?.open;panelView='settings';if(from)menuFrom=from;const opt=(k,label,vals)=>'<div class="opt"><span>'+label+'</span>'+vals.map(v=>'<button data-opt="'+k+'" data-v="'+v[0]+'"'+(String(settings[k])===String(v[0])?' class="on"':'')+'>'+v[1]+'</button>').join('')+'</div>',sl=(k,label)=>'<label class="slider"><span>'+label+'</span><input type="range" min="0" max="100" step="5" value="'+Math.round(settings[k]*100)+'" data-slider="'+k+'"><b>'+Math.round(settings[k]*100)+'%</b></label>',touchActive=coarse();
    const rows=KEY_ORDER.map(a=>'<div class="keyrow"><span>'+KEY_LABEL[a]+'</span>'+[0,1].map(i=>{const w=rebinding&&rebinding.a===a&&rebinding.i===i;return'<button data-bind="'+a+'" data-slot="'+i+'"'+(w?' class="wait"':'')+'>'+(w?'按下新按键…':keyName(BIND[a][i]))+'</button>';}).join('')+'</div>').join('');
    setPanel('<div class="sheet wide settings"><div class="modal-head"><div><span class="chapter">偏好与按键</span><h1>设置</h1></div>'+(menuFrom==='menu'?'<button id="archives" class="secondary modal-close">旅程存档</button>':'')+'<button class="secondary modal-close" data-back>返回 ↩</button></div><div class="modal-body"><h3>声音</h3><p class="sound-status" id="sound-status" role="status">'+soundStatus()+'</p>'+sl('vol','总音量')+sl('music','音乐')+sl('sfx','音效')+'<h3>画面</h3>'+opt('fx','特效',[['auto','自动'],['high','全开'],['low','省电']])+opt('shake','屏幕震动',[[true,'开'],[false,'关']])+opt('nums','伤害数字',[[true,'显示'],[false,'隐藏']])+opt('minimap','小地图',[[true,'显示'],[false,'隐藏']])+'<h3>对话</h3>'+opt('textSpeed','文字速度',[[.6,'慢'],[1,'中'],[1.7,'快']])+opt('subtitleAdvance','字幕翻页',[['auto','自动'],['manual','手动']])+(menuFrom==='menu'?offlineControls():'')+'<h3>操作</h3>'+opt('buzz','设备震动',[[true,'开'],[false,'关']])+opt('touch','屏幕按键',[['auto','自动'],['show','显示'],['hide','隐藏']])+'<div class="touch-sliders'+(touchActive?'':' is-inactive')+'">'+(touchActive?'':'<p class="touch-sliders-note">当前未启用屏幕按键；选择「显示」或在触屏上游玩时生效。</p>')+sl('touchA','按键透明度')+'<label class="slider"><span>按键左右</span><input type="range" min="-80" max="80" step="4" value="'+(settings.touchX||0)+'" data-px="touchX"><b>'+(settings.touchX||0)+'px</b></label><label class="slider"><span>按键上下</span><input type="range" min="-60" max="40" step="4" value="'+(settings.touchY||0)+'" data-px="touchY"><b>'+(settings.touchY||0)+'px</b></label></div>'+controllerHelp()+'<details class="keyboard-options"'+(keymapOpen||rebinding||(!coarse()&&from)?' open':'')+'><summary>键盘按键</summary><p>选中一个动作，再按要使用的键。Esc 取消。</p><div class="keymap">'+rows+'</div><button class="secondary" id="keys-reset">恢复默认按键</button></details></div><div class="modal-foot"><p class="footnote">'+(error?'<span class="bind-error" role="alert">'+error+'</span>':controller.active?'B 返回 · 左右调节':coarse()?'':'Esc 返回')+'</p><button class="primary" data-back>返回 <span>↩</span></button></div></div>');

    if(menuFrom==='menu')updateOfflineControls();
    if(menuFrom==='menu')document.getElementById('archives').onclick=()=>renderArchive();
    panel.querySelectorAll('[data-opt]').forEach(b=>b.onclick=()=>{const k=b.dataset.opt,v=b.dataset.v;settings[k]=v==='true'?true:v==='false'?false:isNaN(+v)?v:+v;applySettings();saveSettings();beep(600,.04,'sine');renderSettings();});
    panel.querySelectorAll('[data-slider]').forEach(r=>{r.oninput=()=>{settings[r.dataset.slider]=r.value/100;r.nextElementSibling.textContent=r.value+'%';applySettings();saveSettings();};r.onchange=()=>beep(660,.06,'sine');});
    panel.querySelectorAll('[data-px]').forEach(r=>{r.oninput=()=>{settings[r.dataset.px]=+r.value;r.nextElementSibling.textContent=r.value+'px';applySettings();saveSettings();};});
    panel.querySelectorAll('[data-bind]').forEach(b=>b.onclick=()=>{rebinding={a:b.dataset.bind,i:+b.dataset.slot};renderSettings();});
    document.getElementById('keys-reset').onclick=()=>{BIND=JSON.parse(JSON.stringify(DEFAULT_KEYS));rebinding=null;rebuildKeys();saveSettings();renderSettings();};bindBack();
    const body=panel.querySelector?.('.modal-body');
    if(body)body.scrollTop=scroll;
    if(focus)panel.querySelector?.(focus)?.focus({preventScroll:true});
    else if(from)focusFirst();
  }
  function applySettings(){buses();resize();touch.hidden=!coarse()||state!=='play';if(lastFxSetting!==settings.fx){fastT=slowT=0;lastFxSetting=settings.fx;lowFx=false;}if(settings.fx!=='auto')lowFx=settings.fx==='low';const root=document.documentElement;if(root&&root.style){root.style.setProperty('--touch-a',String(settings.touchA==null?1:settings.touchA));root.style.setProperty('--touch-x',(settings.touchX||0)+'px');root.style.setProperty('--touch-y',(settings.touchY||0)+'px');}}
  // 改键：同一个键原来属于别的动作就互换，免得两个动作抢一个键
  function finishRebind(code){
    const r=rebinding;rebinding=null;
    if(r&&code!=='Escape'){
      if(!bindable(code)){renderSettings(null,'这个按键由系统保留，请换一个。');return;}
      const old=BIND[r.a][r.i],owner=codeAct[code];
      if(!old&&owner&&owner!==r.a&&BIND[owner].length===1){
        renderSettings(null,'「'+KEY_LABEL[owner]+'」只有一个按键，请先为它设置备用键。');return;
      }
      KEY_ORDER.forEach(a=>{if(a===r.a)return;const j=BIND[a].indexOf(code);if(j>=0){if(old)BIND[a][j]=old;else BIND[a].splice(j,1);}});const j2=BIND[r.a].indexOf(code);if(j2>=0&&j2!==r.i)BIND[r.a][j2]=old;BIND[r.a][r.i]=code;BIND[r.a]=BIND[r.a].filter(Boolean);rebuildKeys();saveSettings();beep(700,.06,'sine');}renderSettings();}
  // 菜单里用方向键 / Tab 选，空格或回车确定，Esc 返回
