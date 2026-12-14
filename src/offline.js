  // Local files are already offline. A hosted copy can opt in to caching
  // this edition. Never register a worker from the single-file distribution.
  function webEdition(){
    try{return !window.emberAsset&&window.isSecureContext&&/^https?:$/.test(window.location.protocol)&&!!navigator.serviceWorker&&!!window.caches;}
    catch(_){return false;}
  }
  let installPending=null,offlineBusy=false,offlineNote='';
  if(webEdition()){
    for(const name of ['beforeinstallprompt','appinstalled'])window.addEventListener(name,e=>{
      if(name==='beforeinstallprompt')installPending=e;
      else {installPending=null;saveForOffline();}
      updateOfflineControls();
    });
    const installed=window.matchMedia?.('(display-mode: standalone), (display-mode: fullscreen)').matches||window.navigator?.standalone;
    if(installed){
      // A player can remove the cache without uninstalling the shortcut.
      try{if(!localStorage.getItem('ember:skip-offline:'+copyScope()))saveForOffline();}catch(_){}
    }
  }
  function offlineControls(){
    if(!webEdition())return '';
    return '<section class="local-copy"><h3>离线游玩</h3><p role="status" id="offline-note">本机可保存完整画面与音乐，约 14 MB。</p>'+
      '<div><button class="secondary" id="cache-game">保存离线副本</button><button class="secondary" id="install-game" hidden>安装到设备</button></div></section>';
  }
  function copyScope(){return new URL('./',window.location.href).href;}
  async function ownRegistration(){
    const registration=await navigator.serviceWorker.getRegistration(copyScope());
    if(!registration||registration.scope!==copyScope())return null;
    const script=registration.active||registration.installing||registration.waiting;
    if(!script||new URL(script.scriptURL).pathname!==new URL('offline.js',copyScope()).pathname)return null;
    return registration;
  }
  async function updateOfflineControls(){
    const btn=panel.querySelector?.('#cache-game');
    if(!btn||!webEdition())return;
    const note=panel.querySelector('#offline-note'),add=panel.querySelector('#install-game');
    add.hidden=!installPending;add.onclick=async()=>{
      const request=installPending;installPending=null;add.hidden=true;
      try{await request?.prompt();}catch(_){note.textContent='可在浏览器菜单选择「添加到主屏幕」。';}
    };
    btn.disabled=true;
    if(offlineBusy){note.textContent='正在保存画面和配乐，请稍候。';return;}
    try{
      const installed=!!(await ownRegistration())?.active;
      if(!btn.isConnected||offlineBusy)return;
      btn.disabled=false;
      btn.textContent=installed?'移除离线副本':'保存离线副本';
      note.textContent=offlineNote||(installed?'已保存到本机，移除副本会保留旅程存档。':'下载约 14 MB。保存后可在本浏览器断网游玩。');
      btn.onclick=installed?removeOfflineCopy:saveForOffline;
    }catch(_){note.textContent='当前浏览器不允许保存离线副本。';}
  }
  async function saveForOffline(){
    if(offlineBusy||!webEdition())return;
    offlineBusy=true;updateOfflineControls();
    try{
      const scope=copyScope();
      const prior=await navigator.serviceWorker.getRegistration(scope);
      if(prior?.scope===scope&&!await ownRegistration())throw Error('occupied');
      const registration=await navigator.serviceWorker.register('offline.js?v='+VERSION,{scope,updateViaCache:'none'});
      const worker=registration.installing||registration.waiting||registration.active;
      if(!worker)throw Error('registration');
      if(worker.state!=='activated')await new Promise((resolve,reject)=>{
        const done=()=>{
          if(worker.state==='activated'||worker.state==='redundant'){
            worker.removeEventListener('statechange',done);
            if(worker.state==='activated')resolve();else reject(Error('install'));
          }
        };
        worker.addEventListener('statechange',done);done();
      });
      try{localStorage.removeItem('ember:skip-offline:'+scope);}catch(_){}
      offlineNote='画面和音乐已保存到本机。可从浏览器菜单添加到主屏幕。';
    }catch(_){offlineNote='保存未完成，请检查网络和可用空间后重试。';}
    finally{offlineBusy=false;updateOfflineControls();}
  }
  async function removeOfflineCopy(){
    if(offlineBusy)return;
    offlineBusy=true;
    try{
      const reg=await ownRegistration();
      if(reg)await reg.unregister();
      const prefix='ember-vault:'+copyScope()+':';
      for(const key of await caches.keys())if(key.startsWith(prefix))await caches.delete(key);
      try{localStorage.setItem('ember:skip-offline:'+copyScope(),'1');}catch(_){}
      offlineNote='离线副本已移除，旅程存档已保留。';
    }catch(_){offlineNote='移除未完成，请在浏览器设置中查看站点存储。';}
    finally{offlineBusy=false;updateOfflineControls();}
  }
