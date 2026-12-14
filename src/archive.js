  const EMBLEM='<svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="43"/><path d="M31 59h34l-5-8V37a12 12 0 0 0-24 0v14zM43 64a5 5 0 0 0 10 0M48 19v6M21 48h-7m68 0h-7"/><path class="ember" d="M48 37c-7 8-5 16 0 19 6-3 7-11 0-19z"/></svg>';
  let selectedRoute=false;
  const saveSlot=selected=>selected?'ember:selected-save':'ember:save';
  // Portable saves contain game progress only. No paths, key bindings, browser
  // data or executable content. Validate the complete file before any writes.
  const isRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const owns=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const natural=(x,limit=1e9)=>Number.isSafeInteger(x)&&x>=0&&x<=limit;
  function safeTree(x,depth=0){
    if(depth>10)return false;
    if(x==null||typeof x==='boolean')return true;
    if(typeof x==='number')return Number.isFinite(x)&&Math.abs(x)<=1e10;
    if(typeof x==='string')return /^[\w.:-]{0,90}$/.test(x);
    if(Array.isArray(x))return x.length<=500&&x.every(v=>safeTree(v,depth+1));
    return isRecord(x)&&Object.keys(x).length<500&&Object.entries(x).every(([k,v])=>
      /^[\w.:-]{1,80}$/.test(k)&&!['__proto__','prototype','constructor'].includes(k)&&safeTree(v,depth+1));
  }
  function validKit(e){
    if(!isRecord(e)||!natural(e.max,1000)||e.max<LIFE||!natural(e.hp,e.max)||!natural(e.damage,10000)||!e.damage)return false;
    if(!['potions','embers','score','kills'].every(k=>natural(e[k])))return false;
    if(e.skills&&(!isRecord(e.skills)||!Object.entries(e.skills).every(([k,n])=>['swift','reach','dash','vigor','spring','flame'].includes(k)&&natural(n,3))))return false;
    if(e.bag&&(!isRecord(e.bag)||!Object.entries(e.bag).every(([k,n])=>USES.includes(k)&&natural(n,100000))))return false;
    for(const key of ['relics','keep']){
      if(e[key]&&(!isRecord(e[key])||!Object.keys(e[key]).every(k=>owns(ITEMS,k))))return false;
    }
    return ['plateHits','leechKills','soul','shards'].every(k=>e[k]==null||natural(e[k]));
  }
  function validRecord(s){
    if(!isRecord(s)||!safeTree(s)||!natural(s.stage,STAGES.length-1)||!validKit(s.e))return false;
    if((s.v!=null&&!natural(s.v,9))||(s.char!=null&&(typeof s.char!=='string'||!owns(CHARS,s.char)))||(s.cycle!=null&&!natural(s.cycle,4)))return false;
    if(s.checkX!=null&&(!Number.isFinite(s.checkX)||s.checkX<0||s.checkX>15000))return false;
    if(s.supplies!=null){
      const v=s.supplies;
      if(!isRecord(v)||!natural(v.hp,1000)||!v.hp||!natural(v.potions)||!natural(v.soul,3))return false;
      if(v.bag!=null&&(!isRecord(v.bag)||!Object.entries(v.bag).every(([id,n])=>USES.includes(id)&&natural(n,100000))))return false;
    }
    if(s.floor!=null){
      const f=s.floor;
      if(!isRecord(f)||!['embers','score','kills','plateHits','leechKills'].every(k=>f[k]==null||natural(f[k])))return false;
      if(f.fallen!=null&&(!Array.isArray(f.fallen)||!f.fallen.every(n=>natural(n,255))))return false;
      if(f.broken!=null&&(!Array.isArray(f.broken)||!f.broken.every(n=>Number.isFinite(n)&&n>=0&&n<=15000)))return false;
      if(f.relic&&!(typeof f.relic==='string'&&ITEMS[f.relic]?.kind==='relic'))return false;
    }
    if(s.boss!=null&&(!isRecord(s.boss)||(s.boss.phase!=null&&!natural(s.boss.phase,10))))return false;
    if(s.afterBoss&&!validKit(s.afterBoss))return false;
    const r=s.run;
    if(r!=null){
      if(!isRecord(r))return false;
      for(const key of ['seen','maps','found','visited'])if(r[key]!=null&&!isRecord(r[key]))return false;
      if(r.seen&&!Object.values(r.seen).every(row=>Array.isArray(row)&&row.every(n=>n===0||n===1||typeof n==='boolean')))return false;
      for(const key of ['litWicks','lessonMask','practiceSlot','awakened','deaths'])if(r[key]!=null&&!natural(r[key]))return false;
      if(r.time!=null&&(!Number.isFinite(r.time)||r.time<0))return false;
    }
    if(s.v===9&&s.checkX!=null){
      const room=STAGES[s.stage];
      if(room.arena?s.checkX!==245:!room.checks?.includes(s.checkX))return false;
    }
    return true;
  }
  function readStored(key){
    try{return JSON.parse(localStorage.getItem(key)||'null');}catch(e){return null;}
  }
  const BACKUP_SLOT='ember:previous-main';
  function previousJourney(){
    const old=readStored(BACKUP_SLOT);
    return validRecord(old)?old:null;
  }
  function archiveKeys(){
    return trials.flatMap(kind=>Object.keys(CHARS).map(ch=>'ember:trial:'+kind+':'+ch));
  }
  function lessonsRead(){return readCount('ember:road-lessons',0,15);}
  function exportName(date=new Date()){
    const two=n=>String(n).padStart(2,'0');
    const day=date.getFullYear()+two(date.getMonth()+1)+two(date.getDate());
    const moment=two(date.getHours())+two(date.getMinutes())+two(date.getSeconds());
    return '余烬地牢-v'+VERSION+'-存档-'+day+'-'+moment+'.json';
  }
  function exportProfile(){
    const records={};for(const key of archiveKeys()){const r=readStored(key);if(Number.isFinite(r?.time)&&r.time>0&&r.time<=86400)records[key]={time:r.time,perfect:!!r.perfect};}
    return {game:'ember-vault',format:1,exportedBy:VERSION,coach:coachDone,roadLessons:lessonsRead(),journey:loadSave(),route:loadSave(true),clears,best,unlocked,codex,boons:ownedBoons(),records,company:inherited,post:postBest};
  }
  function decodeProfile(text){
    if(typeof text!=='string'||text.length>300000)return null;
    try{
      const q=JSON.parse(text);
      if(!isRecord(q)||q.game!=='ember-vault'||q.format!==1||!safeTree(q))return null;
      if(owns(q,'coach')&&typeof q.coach!=='boolean'||owns(q,'roadLessons')&&!natural(q.roadLessons,15))return null;
      if(!owns(q,'journey')||!owns(q,'route')||!natural(q.clears)||!natural(q.best)||!natural(q.unlocked,4))return null;
      if(q.journey!==null&&!validRecord(q.journey)||q.route!==null&&!validRecord(q.route))return null;
      if(!isRecord(q.codex)||!isRecord(q.records)||!Array.isArray(q.boons)||!q.boons.every(id=>BOONS.some(b=>b.id===id)))return null;
      for(const k of Object.keys(codex)){
        if(!isRecord(q.codex[k])||!Object.values(q.codex[k]).every(n=>natural(n)||typeof n==='boolean'))return null;
      }
      if(q.company!=null&&(!Array.isArray(q.company)||q.company.length!==rosterList(q.company).length))return null;
      if(q.post!=null&&!postResult(q.post))return null;
      const keys=archiveKeys();
      for(const [k,v] of Object.entries(q.records)){
        if(!keys.includes(k)||!isRecord(v)||!Number.isFinite(v.time)||v.time<=0||v.time>86400||typeof v.perfect!=='boolean')return null;
      }
      return q;
    }catch(e){return null;}
  }
  function installProfile(profile){
    // Empty slots are a no-op. Permanent discoveries only move forward.
    const sets=new Map(),old=loadSave(),merged={};
    const put=(key,value)=>sets.set(key,JSON.stringify(value));
    // Early exports only have the tutorial bits inside the active journey.
    const learned=lessonsRead()|(profile.roadLessons||0)|((profile.journey?.run?.lessonMask||0)&15);
    const complete=coachDone||profile.coach===true||profile.journey?.run?.coach===true;
    if(learned)put('ember:road-lessons',learned);
    if(complete)put('ember:coach',1);
    if(profile.journey){
      if(old)put(BACKUP_SLOT,old);
      put(saveSlot(false),profile.journey);sets.set('ember:char',profile.journey.char||'lamp');
    }
    if(profile.route)put(saveSlot(true),profile.route);
    for(const k of Object.keys(codex)){
      merged[k]={...codex[k]};
      for(const [id,n] of Object.entries(profile.codex[k]))merged[k][id]=Math.max(merged[k][id]||0,+n);
    }
    for(const [key,r] of Object.entries(profile.records)){
      const previous=readStored(key),valid=Number.isFinite(previous?.time)&&previous.time>0&&previous.time<=86400;
      put(key,{time:valid?Math.min(r.time,previous.time):r.time,perfect:r.perfect||!!(valid&&previous.perfect)});
    }
    collectInscriptions(merged,profile.journey,profile.route);
    put('ember:codex',merged);put('ember:boons',[...new Set([...ownedBoons(),...profile.boons])]);
    put('ember:best',Math.max(best,profile.best));put('ember:clears',Math.max(clears,profile.clears));put('ember:unlocked',Math.max(unlocked,profile.unlocked));
    const oldHeroes=[profile.journey?.char,profile.route?.char].filter(k=>k==='bell'||k==='bow');
    const company=rosterList([...inherited,...rosterList(profile.company),...oldHeroes]),post=combinePost(postBest,postResult(profile.post));
    if(company.length)put(ROSTER,company);if(post)put(POST,post);
    const undo=[];importInProgress=true;
    try{
      for(const [k,v] of sets){
        const previous=localStorage.getItem(k);if(previous===v)continue;
        localStorage.setItem(k,v);undo.push([k,previous]);
      }
    }catch(err){
      for(const [key,old] of undo.reverse())try{if(old==null)localStorage.removeItem(key);else localStorage.setItem(key,old);}catch(_){}
      return false;
    }finally{importInProgress=false;}
    inherited=company;postBest=post;coachDone=complete;
    codex=merged;best=Math.max(best,profile.best);clears=Math.max(clears,profile.clears);unlocked=Math.max(unlocked,profile.unlocked);
    lastWrittenSave=null;return true;
  }
  function slotLabel(save){
    if(!save)return '暂无进度';
    const room=STAGES[save.stage];
    return (CHARS[save.char]||CHARS.lamp).name+' · '+room.name+(save.checkX!=null?' · 钟火已点亮':'');
  }
  function archivePreview(profile,recover=false){
    panelView='archive-confirm';
    setPanel('<section class="sheet dialog-panel"><h1>'+(recover?'找回上一段旅程？':'导入存档？')+'</h1><p class="intro">'+
      (profile.journey?'主线将换为 '+slotLabel(profile.journey)+'<br>':'主线保持原样<br>')+
      (profile.route?'选关将换为 '+slotLabel(profile.route)+'<br>':'自由选关保持原样<br>')+
      '<br>图鉴和最佳成绩保留更好的记录。'+(profile.journey&&loadSave()?'当前主线会保留一份备份。':'')+'</p>'+
      '<div class="panel-actions"><button class="secondary" data-back>取消</button><button id="archive-accept" class="primary">确认'+(recover?'找回':'导入')+'</button></div></section>');
    bindBack();focusFirst('[data-back]');
    document.getElementById('archive-accept').onclick=()=>renderArchive(installProfile(profile)?'进度已更新，返回主菜单即可继续。':'写入失败，请检查浏览器的可用存储空间。');
  }
  function renderArchive(message=''){
    panelView='archive';
    const older=previousJourney();
    const mark=(label,value)=>'<p><strong>'+label+'</strong><br>'+value+'</p>';
    setPanel('<section class="sheet dialog-panel archive"><h1>旅程存档</h1>'+(temporaryStorage?'<p class="storage-note">'+storageHint()+'</p>':'')+'<div class="archive-slots">'+
      mark('主线旅程',slotLabel(loadSave()))+mark('自由选关',slotLabel(loadSave(true)))+
      (older?mark('上一份主线',slotLabel(older)):'')+'</div>'+
      '<p role="status" class="intro">'+(message||'主线、选关、图鉴、成绩和教学进度会一起导出。换设备后可在这里导入。')+'</p>'+
      '<div class="panel-actions"><button id="archive-export" class="primary">导出存档</button><button id="archive-import" class="secondary">选择存档文件</button>'+
      (older?'<button class="secondary" id="archive-restore">找回上一份主线</button>':'')+
      '<button class="secondary" data-back>返回设置</button></div><input id="archive-file" type="file" hidden accept=".json,application/json"></section>');
    bindBack();focusFirst('#archive-export');
    const field=document.getElementById('archive-file');
    document.getElementById('archive-export').onclick=()=>{
      try{
        const raw=JSON.stringify(exportProfile());
        if(!decodeProfile(raw)){renderArchive('存档数据异常，请先保留当前游戏文件。');return;}
        const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
        const link=document.createElement('a');link.href=url;link.download=exportName();
        document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),8000);
      }catch(e){renderArchive('当前浏览器无法保存文件。请允许下载后再试。');}
    };
    document.getElementById('archive-import').onclick=()=>field.click();
    field.onchange=async()=>{
      const file=field.files?.[0];field.value='';if(!file)return;
      let profile=null;
      try{if(file.size<=300000)profile=decodeProfile(await file.text());}catch(e){}
      if(panelView!=='archive'||field!==document.getElementById('archive-file'))return;
      if(profile)archivePreview(profile);else renderArchive('文件不完整或版本不兼容。原进度未改动。');
    };
    if(older)document.getElementById('archive-restore').onclick=()=>archivePreview({...exportProfile(),journey:older,route:null},true);
  }
