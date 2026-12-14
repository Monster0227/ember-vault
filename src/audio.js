  // 声音分两路：音乐和音效各有自己的音量（设置里调）
  let musicBus=null,sfxBus=null;
  function buses(){
    if(settings.sfx<=0||settings.vol===0)stopDialogueCue();
    if(!ac)return;
    try{
      if(!sfxBus){
        sfxBus=ac.createGain();
        // Keep several simultaneous impacts from stacking into a single loud transient.
        if(typeof ac.createDynamicsCompressor==='function'){
          const guard=ac.createDynamicsCompressor();guard.threshold.value=-20;guard.ratio.value=3;
          guard.knee.value=9;guard.attack.value=.006;guard.release.value=.16;
          sfxBus.connect(guard);guard.connect(ac.destination);
        }else sfxBus.connect(ac.destination);
        musicBus=ac.createGain();musicBus.connect(ac.destination);
        synthBus=ac.createGain();synthBus.connect(musicBus);synthBus.gain.setValueAtTime(.0001,ac.currentTime);
      }
      const master=settings.vol??1;sfxBus.gain.value=settings.sfx*master*.79;
      musicBus.gain.value=settings.music*master*musicDuck;
    }catch(e){}
  }
  let mediaReady=false;
  function audio(){
    if(muted||!ac&&mediaReady)return null;
    try{
      if(!ac){
        const AudioEngine=window.AudioContext||window.webkitAudioContext;
        if(typeof AudioEngine!=='function'){fileMusic=typeof Audio==='function';return null;}
        ac=new AudioEngine();buses();
      }
      if(ac.state!=='running')ac.resume()?.catch?.(()=>{});
      return ac;
    }catch(_){
      if(!ac)fileMusic=typeof Audio==='function';
      return null;
    }
  }
  function unlockAudio(){
    if(muted||ac?.state==='running'&&(!fileMusic||mediaReady))return;
    const a=audio();
    // Some engines support MP3 playback but lack Web Audio entirely. Start
    // the first element during the gesture, including a retry after denial.
    if(fileMusic&&!mediaReady){mediaReady=true;musicTick();}
    if(!a)return;
    try{
      const s=a.createBufferSource();s.buffer=a.createBuffer(1,1,22050);
      s.connect(a.destination);s.start(0);
    }catch(_){}
  }
  function beep(freq,duration,type,vol){const a=audio();if(!a||settings.sfx<=0)return;try{if(!audioPool)audioPool=new EmberCore.AudioPool(a,sfxBus||a.destination,16);audioPool.play(freq,duration,type,(vol||.032)*(freq>680?.72:.91));}catch(e){}}
  // 刀和命中不再走单音“哔”：一层沉下去的弦乐身体、一层布料破风、一层灯罩似的金属余响。
  function weighted(parts,output){const a=audio();if(!a||settings.sfx<=0)return;const t0=a.currentTime,bus=output||sfxBus||a.destination;
    parts.forEach(part=>{try{const at=t0+(part.at||0),dur=part.dur||.12;
      if(part.noise){if(!hitNoise||hitNoise.sampleRate!==a.sampleRate){hitNoise=a.createBuffer(1,Math.floor(a.sampleRate*.22),a.sampleRate);const ch=hitNoise.getChannelData(0);for(let i=0;i<ch.length;i++){const u=i/ch.length;ch[i]=(Math.random()*2-1)*(1-u)*(1-u);}}
        const s=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();s.buffer=hitNoise;fl.type=part.filter||'lowpass';fl.frequency.value=part.freq||280;fl.Q.value=part.q||.8;g.gain.setValueAtTime(part.vol||.06,at);g.gain.exponentialRampToValueAtTime(.0001,at+dur);s.connect(fl);fl.connect(g);g.connect(bus);s.start(at);s.stop(at+dur+.02);}
      else{const o=a.createOscillator(),g=a.createGain();o.type=part.wave||'sine';o.frequency.setValueAtTime(Math.max(30,part.f),at);if(part.to)o.frequency.exponentialRampToValueAtTime(Math.max(28,part.to),at+dur);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(part.vol||.04,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+dur);o.connect(g);g.connect(bus);o.start(at);o.stop(at+dur+.03);}
    }catch(e){}});}
  function swingSound(){const heavy=p.slash==='side'&&p.combo===0,down=p.slash==='down';weighted([{noise:true,filter:heavy?'lowpass':'bandpass',freq:heavy?150:down?110:460,q:.65,vol:heavy?.11:.05,dur:heavy?.16:.09},{f:heavy?112:down?78:164,to:heavy?42:down?36:54,wave:'sine',vol:heavy?.08:.04,dur:heavy?.18:.11},{f:heavy?520:down?380:860,to:150,wave:'triangle',vol:.016,dur:.05,at:.006}]);}
  function impactSound(heavy){weighted([{noise:true,filter:'lowpass',freq:heavy?170:320,q:1.1,vol:heavy?.14:.07,dur:heavy?.15:.08},{f:heavy?78:108,to:34,wave:'sine',vol:heavy?.12:.055,dur:heavy?.22:.12},{f:heavy?220:340,to:80,wave:'triangle',vol:.03,dur:.07},{f:heavy?680:1120,to:heavy?260:420,wave:'sine',vol:.015,dur:.1,at:.01}]);}
  // 炉火、下坠与苏醒共用一段连续的乐句。对白让出音量，兵器和机关仍走音效总线。
  const MUSIC_TRACKS={
    'quay-bell':.355,'quay-procession':.34,'quay-warden':.33,'quay-furnace':.35,
    menu:.29,furnace:.28,prison:.30,sewers:.30,ramparts:.30,ossuary:.29,tower:.30,rest:.28,
    arena:.26,lock:.34,lock2:.34,brood:.34,brood2:.34,standard:.34,standard2:.34,
    warden:.35,warden2:.35,ending:.31
  };
  const finalPrologueScenes=['furnace','chute','awaken'];
  const prologueFallTrack='assets/music/quay-furnace.mp3';
  const MUSIC_FADE=1.05,musicCache={};
  let fileMusic=typeof Audio==='function'&&window.location?.protocol==='file:'&&!window.emberAsset;
  let localLayers=[],localLast=0,musicDuck=1,lastMixTime=0;
  function updateMusicMix(){
    const now=ac?.currentTime??performance.now()/1000,dt=Math.min(.25,Math.max(0,now-lastMixTime));
    lastMixTime=now;
    const speaking=talk&&!talkBox.hidden;
    const target=speaking ? .70 : 1;
    const timeConstant=target<musicDuck ? .29 : .92;
    musicDuck=target+(musicDuck-target)*Math.exp(-dt/timeConstant);
    if(musicBus)musicBus.gain.value=settings.music*(settings.vol??1)*musicDuck;
  }
  // Carry the playhead over pauses, deaths, menus and repeated visits. The
  // four waystations enter different stanzas, sharing one physical recording.
  // The last two movements of furnace are a continuous 32-bar running suite.
  const passageMarks=new Map(),sprintIn=34.947;
  const codaStart=src=>src.endsWith('&part=run')?sprintIn:0;
  function scoreOffset(src,duration){
    const section=src.match(/&inn=([0-3])$/);
    const start=section?[0,20,42.326,62.326][+section[1]]:codaStart(src);
    const at=passageMarks.get(src)??start;
    return duration>0&&at>=duration?codaStart(src):at;
  }
  function markPosition(src,seconds,duration){
    const first=codaStart(src);
    if(!(seconds>first)||!Number.isFinite(seconds))return;
    const at=duration>first?first+(seconds-first)%(duration-first):seconds;
    passageMarks.set(src,at);
  }
  function dismissMedia(layer){
    const media=layer.media;
    markPosition(layer.src,media.currentTime,media.duration);
    media.onerror=media.ontimeupdate=media.onseeked=media.onloadedmetadata=null;media.pause();
  }
  const unavailableMusic=new Set();
  function soundStatus(){
    if(ac)return '';
    if(unavailableMusic.size)return '当前浏览器无法播放配乐。请用 Chrome、Edge 或 Firefox 打开单文件，或从完整项目启动本机服务。';
    if(fileMusic||!(window.AudioContext||window.webkitAudioContext))return '浏览器缺少 Web Audio，动作音效不可用。音乐将尝试使用浏览器自带的播放器。';
    return '';
  }
  function streamLocal(src,vol){
    const tail=src.includes('/prison.mp3')&&localLayers.some(l=>l.src.startsWith(prologueFallTrack));
    const fade=tail?2.2:MUSIC_FADE;
    const now=performance.now(),step=localLast?clamp((now-localLast)/(1000*fade),0,.2):0;localLast=now;
    if(src&&mediaReady&&!unavailableMusic.has(src)&&!localLayers.some(l=>l.src===src)){
      const media=new Audio(asset(src));media.loop=true;media.volume=0;
      const layer={src,media,level:0,vol};localLayers.push(layer);
      const seek=()=>{try{const offset=scoreOffset(src,media.duration);if(offset>.01)media.currentTime=offset;}catch(e){}};
      if(media.readyState)seek();else media.onloadedmetadata=seek;
      if(codaStart(src))media.onseeked=media.ontimeupdate=()=>{
        if(media.readyState&&media.currentTime<sprintIn-.2)try{media.currentTime=sprintIn;}catch(e){}
      };
      const fail=error=>{
        if(!localLayers.includes(layer))return;
        if(error?.name==='NotAllowedError')mediaReady=false;
        else {
          unavailableMusic.add(src);
          const status=document.getElementById('sound-status');
          if(status)status.textContent=soundStatus();
        }
        media.onerror=null;media.pause();localLayers=localLayers.filter(l=>l!==layer);
      };
      media.onerror=fail;
      try{media.play()?.catch?.(fail);}catch(error){fail(error);}
    }
    for(const l of localLayers){
      const active=l.src===src;l.level=clamp(l.level+(active?step:-step),0,1);
      l.media.volume=muted?0:l.level*l.vol*settings.music*(settings.vol??1)*musicDuck;
      if(!active&&!l.level){dismissMedia(l);localLayers=localLayers.filter(other=>other!==l);}
    }
    return !!src&&!unavailableMusic.has(src);
  }
  function silenceLocal(){
    for(const l of localLayers)dismissMedia(l);
    localLayers=[];localLast=0;
  }
  let synthBus=null,musicDest=null,musicLayers=[],musicTrackId='',musicFadingOut=false;
  function cueOut(){return musicBus||(ac&&ac.destination);}
  function bedOut(){return synthBus||cueOut();}
  function rampGain(node,value,fade){
    if(!node||!ac)return;
    const p=node.gain,now=ac.currentTime,target=Math.max(.0001,value);
    try{if(p.cancelScheduledValues)p.cancelScheduledValues(now);}catch(e){}
    let from=target;
    try{from=typeof p.value==='number'&&isFinite(p.value)?Math.max(.0001,p.value):target;}catch(e){}
    try{
      if(fade>0&&p.linearRampToValueAtTime){p.setValueAtTime(from,now);p.linearRampToValueAtTime(target,now+fade);}
      else if(fade>0&&p.setTargetAtTime){p.setValueAtTime(from,now);p.setTargetAtTime(target,now,Math.max(.04,fade/3));}
      else if(p.setValueAtTime)p.setValueAtTime(target,now);
      else p.value=target;
    }catch(e){try{p.value=target;}catch(e2){}}
  }
  function fadeLayer(layer,fade){
    if(!layer||!ac)return;
    const elapsed=ac.currentTime-layer.started;
    if(Number.isFinite(elapsed))markPosition(layer.src,layer.offset+elapsed,layer.source.buffer.duration);
    rampGain(layer.gain,.0001,fade);
    try{layer.source.stop(ac.currentTime+Math.max(.08,fade)+.12);}catch(e){}
    layer.source.onended=()=>{try{layer.source.disconnect();layer.gain.disconnect();}catch(e){}};
  }
  function stopBattleMusic(fade){
    if(fileMusic&&localLayers.length)streamLocal('',0);
    const f=fade==null?MUSIC_FADE:fade,layers=musicLayers;
    musicLayers=[];musicTrackId='';musicFadingOut=false;
    layers.forEach(layer=>fadeLayer(layer,f));
  }
  let synthAudible=null;
  function setSynthAudible(on,fade){
    if(!ac||!synthBus||on===synthAudible)return;
    synthAudible=on;
    rampGain(synthBus,on ? .46 : .0001,fade==null?MUSIC_FADE:fade);
  }
  function decodeBuffer(data){
    return new Promise((resolve,reject)=>{
      if(!ac||typeof ac.decodeAudioData!=='function'){reject(new Error('decode'));return;}
      const ret=ac.decodeAudioData(data,resolve,reject);
      if(ret&&typeof ret.then==='function')ret.then(resolve,reject);
    });
  }
  function loadTrack(src){
    let slot=musicCache[src];
    if(!slot)slot=musicCache[src]={status:'idle',buffer:null};
    if(slot.status==='ready'||slot.status==='failed'||slot.status==='loading')return slot;
    if(typeof fetch!=='function'||!ac||typeof ac.decodeAudioData!=='function'){slot.status='failed';return slot;}
    slot.status='loading';slot.requestedAt=performance.now();
    fetch(asset(src)).then(r=>{if(!r.ok)throw Error('music');return r.arrayBuffer();}).then(decodeBuffer).then(buf=>{
      slot.buffer=buf;slot.status='ready';
      const old=Object.keys(musicCache).filter(k=>k!==src&&k!==musicTrackId&&musicCache[k].status==='ready');
      while(old.length>1)delete musicCache[old.shift()];
    }).catch(()=>{slot.buffer=null;slot.status='failed';});
    return slot;
  }
  function startRecorded(src,vol,fade){
    const slot=musicCache[src];
    if(!slot||!slot.buffer||!musicBus||!ac)return false;
    try{
      const s=ac.createBufferSource(),g=ac.createGain();
      s.buffer=slot.buffer;s.loop=true;s.connect(g);g.connect(musicBus);
      g.gain.setValueAtTime(.0001,ac.currentTime);
      if(fade>0&&g.gain.linearRampToValueAtTime)g.gain.linearRampToValueAtTime(vol,ac.currentTime+fade);
      else g.gain.setValueAtTime(vol,ac.currentTime);
      const started=ac.currentTime,offset=scoreOffset(src,slot.buffer.duration);
      if(codaStart(src)){s.loopStart=codaStart(src);s.loopEnd=slot.buffer.duration;}
      s.start(started,offset);
      musicLayers.push({source:s,gain:g,src,vol,started,offset});
      musicTrackId=src;musicFadingOut=false;
      return true;
    }catch(e){return false;}
  }
  function externalMusic(mode){
    const volume=MUSIC_TRACKS[mode];
    const part=mode==='furnace'&&L?.parkour?'&part=run':mode==='rest'&&Number.isInteger(L?.restNo)?'&inn='+L.restNo:'';
    const edition=VERSION+part;
    const src=volume?'assets/music/'+(mode==='warden'?'epic-boss':mode)+'.mp3?v='+edition:'';
    if(fileMusic){const active=streamLocal(src,volume);setSynthAudible(!active,MUSIC_FADE);return active;}
    if(!volume){
      if(musicTrackId||musicLayers.length)stopBattleMusic(MUSIC_FADE);
      setSynthAudible(true,MUSIC_FADE);
      return false;
    }
    const slot=loadTrack(src);
    if(slot.status==='failed'){
      if(musicTrackId||musicLayers.length)stopBattleMusic(MUSIC_FADE);
      setSynthAudible(true,MUSIC_FADE);
      return false;
    }
    if(slot.status!=='ready'){
      // Keep the previous phrase over a short load. Synthesize only on a long cold start.
      const waiting=musicLayers.length>0||performance.now()-slot.requestedAt<700;
      setSynthAudible(!waiting,.24);
      return waiting;
    }
    if(musicTrackId===src&&musicLayers.length){setSynthAudible(false,MUSIC_FADE);return true;}
    const prev=musicLayers.slice();musicLayers=[];
    const fade=mode==='prison'&&prev.some(l=>l.src.startsWith(prologueFallTrack))?2.2:MUSIC_FADE;
    prev.forEach(layer=>fadeLayer(layer,fade));
    if(!startRecorded(src,volume,fade)){
      slot.status='failed';setSynthAudible(true,MUSIC_FADE);return false;
    }
    setSynthAudible(false,MUSIC_FADE);
    return true;
  }
  // 曲谱用音阶级数写：0 是主音，7 是高八度，-1 是休止；一步是八分音符。drum 里 k 底鼓、s 军鼓、h 镲、a 铁砧
  const SONGS={
    menu:{bpm:64,root:220,scale:[0,2,3,5,7,8,10],lead:[4,-1,-1,3,2,-1,0,-1,1,-1,2,-1,-1,-1,-1,-1,4,-1,-1,5,4,-1,2,-1,3,-1,1,-1,0,-1,-1,-1],bass:[0,-1,-1,-1,-1,-1,-1,-1,5,-1,-1,-1,-1,-1,-1,-1,3,-1,-1,-1,-1,-1,-1,-1,4,-1,-1,-1,-1,-1,-1,-1],lw:'triangle',lv:.011,ll:2.4,pad:true,bell:32},
    furnace:{bpm:88,root:196,scale:[0,2,3,5,7,8,10],lead:[0,-1,3,-1,4,-1,3,2,0,-1,-1,-1,2,-1,3,-1,4,-1,7,-1,6,-1,4,-1,3,-1,2,-1,0,-1,-1,-1],bass:[0,-1,0,-1,3,-1,4,-1],drum:'k...a...k.k.a...',lw:'triangle',lv:.01},
    prison:{bpm:82,root:196,scale:[0,2,3,5,7,8,10],lead:[0,-1,2,-1,3,-1,4,-1,3,-1,2,-1,0,-1,-1,-1,4,-1,5,-1,4,-1,2,-1,3,-1,1,-1,2,-1,-1,-1],bass:[0,-1,-1,-1,-1,-1,-1,-1,3,-1,-1,-1,-1,-1,-1,-1,5,-1,-1,-1,-1,-1,-1,-1,4,-1,-1,-1,-1,-1,-1,-1],lw:'triangle',lv:.011,ll:1.2,arp:true,av:.004,bell:32},
    sewers:{bpm:74,root:174,scale:[0,2,3,5,7,9,10],lead:[0,-1,-1,2,-1,-1,3,-1,-1,-1,2,-1,-1,-1,-1,-1,4,-1,-1,3,-1,-1,2,-1,-1,-1,0,-1,-1,-1,-1,-1],bass:[0,-1,-1,-1,-1,-1,-1,-1],bl:14,lw:'sine',lv:.013,ll:2.2,fx:'drip'},
    ramparts:{bpm:96,root:233,scale:[0,2,4,5,7,9,10],lead:[4,-1,5,4,2,-1,0,-1,1,-1,2,-1,4,-1,-1,-1,4,-1,5,7,6,-1,4,-1,5,-1,4,2,4,-1,-1,-1],bass:[0,-1,4,-1,0,-1,4,-1,3,-1,0,-1,4,-1,4,-1],drum:'k.......k...h...',lw:'sine',lv:.012,fx:'wind'},
    ossuary:{bpm:62,root:206,scale:[0,1,3,5,6,8,10],lead:[0,-1,-1,-1,1,-1,-1,-1,0,-1,-1,-1,-1,-1,-1,-1,3,-1,-1,-1,2,-1,-1,-1,1,-1,-1,-1,-1,-1,-1,-1],bass:[0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1],bl:14,lw:'triangle',lv:.01,ll:3.6,lc:900,pad:true,pv:.005,bell:32,bellLow:true},
    tower:{bpm:108,root:165,scale:[0,2,3,5,7,8,11],lead:[0,2,4,7,4,2,0,2,1,3,5,8,5,3,1,3,0,2,4,7,4,2,0,2,6,4,2,1,2,4,6,-1],bass:[0,-1,0,-1,0,-1,0,-1,1,-1,1,-1,1,-1,1,-1,0,-1,0,-1,0,-1,0,-1,4,-1,4,-1,6,-1,6,-1],lw:'triangle',lv:.008,ll:.9,fx:'tick',bell:32},
    rest:{bpm:70,root:220,scale:[0,2,4,5,7,9,11],lead:[0,2,4,2,5,4,2,-1,0,2,4,7,4,2,1,-1,3,4,5,4,3,2,1,-1,2,1,0,-1,-1,-1,-1,-1],bass:[0,-1,-1,-1,3,-1,-1,-1,4,-1,-1,-1,0,-1,-1,-1],lw:'triangle',lv:.01,ll:1.1},
    arena:{bpm:60,root:110,scale:[0,1,3,5,7,8,10],lead:[-1],bass:[0,-1,-1,-1,-1,-1,-1,-1],bl:8,drum:'k.k.............',kv:.07},
    ending:{bpm:72,root:262,scale:[0,2,4,5,7,9,11],lead:[4,-1,2,-1,0,-1,2,-1,4,-1,5,-1,4,-1,-1,-1,2,-1,4,-1,5,-1,7,-1,5,-1,4,-1,2,-1,-1,-1],bass:[0,-1,-1,-1,-1,-1,-1,-1,5,-1,-1,-1,-1,-1,-1,-1,3,-1,-1,-1,-1,-1,-1,-1,4,-1,-1,-1,-1,-1,-1,-1],lw:'triangle',lv:.012,ll:2,pad:true,bell:16},
    // 守锁兽：沉重的机械感，弗里几亚调式，锯齿低音一直在推，铁砧敲在反拍
    lock:{bpm:116,root:220,scale:[0,1,3,5,7,8,10],lead:[7,-1,-1,8,-1,-1,7,-1,5,-1,-1,-1,3,-1,1,-1,7,-1,-1,8,-1,-1,10,-1,8,-1,7,-1,5,-1,-1,-1],bass:[0,0,0,1,0,0,3,1,0,0,0,1,5,3,1,0],bw:'sawtooth',bc:420,bv:.028,bl:.9,lw:'square',lv:.009,lc:1400,drum:'k..as.k.k..as.ha',kv:.1},
    lock2:{bpm:132,key:2,root:220,scale:[0,1,3,5,7,8,10],lead:[7,8,7,-1,5,-1,3,-1,7,8,10,-1,8,7,5,-1,12,-1,10,-1,8,-1,7,-1,8,7,5,3,1,-1,0,-1],bass:[0,0,0,1,0,0,3,1,0,0,0,1,5,3,1,0],bw:'sawtooth',bc:520,bv:.03,bl:.8,lw:'square',lv:.01,lc:1600,drum:'k.has.hkk.has.ha',kv:.11},
    // 溺灯：水底的诡异，异域音阶，低音慢慢沉、高处冒泡的琶音
    brood:{bpm:96,root:110,bd:2,scale:[0,1,4,5,7,8,11],lead:[7,-1,-1,-1,8,-1,7,-1,4,-1,-1,-1,5,-1,4,-1,1,-1,-1,-1,4,-1,5,-1,7,-1,-1,-1,-1,-1,-1,-1],bass:[0,-1,-1,-1,-1,-1,0,-1,5,-1,-1,-1,-1,-1,4,-1],bl:3,lw:'sine',lv:.013,ll:2.6,arp:true,arpHi:true,av:.005,drum:'k.......k...s...',kv:.08,fx:'drip'},
    brood2:{bpm:112,key:1,root:110,bd:2,scale:[0,1,4,5,7,8,11],lead:[7,8,7,4,5,4,1,-1,7,8,11,-1,8,7,5,-1,4,5,7,8,7,5,4,-1,1,-1,0,-1,-1,-1,-1,-1],bass:[0,-1,0,-1,-1,-1,0,-1,5,-1,5,-1,-1,-1,4,-1],bl:1.6,lw:'sine',lv:.013,arp:true,arpHi:true,av:.007,drum:'k...s.k.k...s..h',kv:.09,fx:'drip'},
    // 无名旗手：行军鼓，和声小调的号角旋律
    standard:{bpm:128,root:233,scale:[0,2,3,5,7,8,11],lead:[0,-1,0,2,3,-1,4,-1,5,-1,4,3,4,-1,-1,-1,3,-1,3,4,5,-1,7,-1,6,-1,5,4,5,-1,-1,-1],bass:[0,-1,4,-1,0,-1,4,-1,5,-1,2,-1,4,-1,4,-1],bw:'triangle',bv:.032,lw:'sawtooth',lv:.008,lc:1800,drum:'k.s.s.ssk.s.s.hs',sv:.04,kv:.09},
    standard2:{bpm:142,key:2,root:233,scale:[0,2,3,5,7,8,11],lead:[7,-1,7,8,9,-1,10,-1,9,-1,8,7,8,-1,-1,-1,7,-1,7,8,9,-1,11,-1,10,-1,9,8,7,-1,-1,-1],bass:[0,0,4,4,0,0,4,4,5,5,2,2,4,4,4,4],bw:'triangle',bv:.032,bl:.9,lw:'sawtooth',lv:.009,lc:2000,drum:'kss.ssksk.sssshs',sv:.045,kv:.1},
    // 沉钟典狱长：庄严又悲伤，管风琴般的长和弦，每一小节都有钟声；第二段钟声每半小节一响
    warden:{bpm:136,root:165,scale:[0,2,3,5,7,8,10],lead:[7,-1,6,-1,5,-1,4,-1,3,-1,4,-1,5,-1,-1,-1,7,-1,8,-1,9,-1,7,-1,6,-1,5,-1,4,-1,-1,-1],bass:[0,0,0,0,5,5,5,5,3,3,3,3,4,4,4,4],bw:'sawtooth',bc:500,bv:.026,bl:.9,lw:'triangle',lv:.013,ll:1.8,pad:true,pv:.006,drum:'k.h.s.h.k.k.s.h.',kv:.1,bell:16},
    warden2:{bpm:150,key:1,root:165,scale:[0,2,3,5,7,8,10],lead:[7,6,5,4,3,4,5,-1,7,8,9,10,9,7,6,-1,10,-1,9,-1,8,-1,7,-1,6,5,4,3,4,-1,-1,-1],bass:[0,0,0,0,5,5,5,5,3,3,3,3,4,4,4,4],bw:'sawtooth',bc:640,bv:.03,bl:.8,lw:'triangle',lv:.014,ll:1.4,pad:true,pv:.007,drum:'kkh.s.hkk.hks.hs',kv:.11,bell:8}};
  let musicMode='',musicNext=0,musicStep=0,noiseBuf=null;
  // 乐器：普通音符（可加低通、慢起音）、噪声（镲 / 军鼓 / 风声）、底鼓、钟（几个不成整数倍的泛音）
  function mnote(f,d,vol,wave,at,cut,att){if(!ac)return;try{const o=ac.createOscillator(),g=ac.createGain();o.type=wave||'sine';o.frequency.setValueAtTime(Math.max(20,f),at);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+(att||Math.min(.03,d*.3)));g.gain.exponentialRampToValueAtTime(.0001,at+d);let src=o;if(cut&&ac.createBiquadFilter){const fl=ac.createBiquadFilter();fl.type='lowpass';fl.frequency.value=cut;o.connect(fl);src=fl;}src.connect(g);g.connect(musicDest||cueOut());o.start(at);o.stop(at+d+.05);}catch(e){}}
  function mnoise(d,vol,at,type,freq,swell){if(!ac)return;try{if(!noiseBuf){noiseBuf=ac.createBuffer(1,Math.floor(ac.sampleRate*.5),ac.sampleRate);const ch=noiseBuf.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;}const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;s.loop=d>.45;fl.type=type||'highpass';fl.frequency.value=freq||6000;
      if(swell){g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+d*.45);}else g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.0001,at+d);s.connect(fl);fl.connect(g);g.connect(musicDest||cueOut());s.start(at);s.stop(at+d+.02);}catch(e){}}
  function kick(at,vol){if(!ac)return;try{const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(130,at);o.frequency.exponentialRampToValueAtTime(42,at+.14);g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.0001,at+.24);o.connect(g);g.connect(musicDest||cueOut());o.start(at);o.stop(at+.26);}catch(e){}}
  function bellTone(f,at,vol,d){[1,2.76,5.4,8.93].forEach((m,i)=>mnote(f*m,d*(1-i*.18),vol/(1+i*1.7),'sine',at,0,.004));}
  function playStep(S,i,at,sd){const prevDest=musicDest;musicDest=bedOut();try{const n=S.scale.length,deg=d=>{const o=Math.floor(d/n),k=((d%n)+n)%n;return S.root*Math.pow(2,(S.scale[k]+12*o+(S.key||0))/12);};
    const b=S.bass[i%S.bass.length];if(b!==-1)mnote(deg(b)/(S.bd||4),sd*(S.bl||1.8),S.bv||.03,S.bw||'triangle',at,S.bc||800);
    const l=S.lead[i%S.lead.length];if(l>=0)mnote(deg(l),sd*(S.ll||1.6),S.lv||.012,S.lw||'triangle',at,S.lc);
    if(S.arp){const c=[0,2,4,7][i%4]+(S.arpHi?7:0);mnote(deg(c),sd*.9,S.av||.005,'sine',at);}
    if(S.pad&&i%16===0){const r=S.bass[i%S.bass.length]>0?S.bass[i%S.bass.length]:0;[0,2,4].forEach(d=>mnote(deg(d+r)/2,sd*16,S.pv||.006,'sawtooth',at,900,sd*3));}
    const dr=S.drum?S.drum[i%S.drum.length]:'.';if(dr==='k')kick(at,S.kv||.09);else if(dr==='s')mnoise(.12,S.sv||.045,at,'bandpass',1800);else if(dr==='h')mnoise(.04,S.hv||.022,at,'highpass',7000);else if(dr==='a'){mnote(1760,.09,.011,'square',at);mnote(2637,.14,.007,'square',at);}
    if(S.bell&&i%S.bell===0)bellTone(deg(0)*(S.bellLow?.5:1),at,S.bellV||.02,2.8);
    if(S.fx==='drip'&&Math.random()<.18)mnote(1200+Math.random()*1400,.09,.006,'sine',at+Math.random()*sd);
    else if(S.fx==='tick')mnoise(.02,i%2?.008:.014,at,'highpass',9000);
    else if(S.fx==='wind'&&i%32===0)mnoise(sd*28,.018,at,'bandpass',480,true);}finally{musicDest=prevDest;}}
  // 换曲：开始界面 / 教程 / 各区域 / 驿站 / 首领房（开打前只有心跳一样的鼓）/ 首领战（半血换第二段）/ 结局
  function musicTick(){
    if(!ac&&(!fileMusic||!mediaReady))return;
    if(paused||muted||settings.music<=0||state==='dead'||document.hidden){
      stopBattleMusic(.8);setSynthAudible(false,.5);return;
    }
    if(ac&&ac.state!=='running')return;
    let mode,heat=0;
    updateMusicMix();
    if(talk&&talk.lines===TALK.prologue)mode=finalPrologueScenes.includes(sceneA)?'quay-furnace':'quay-'+sceneA;else if(state==='menu')mode='menu';else if(!L)return;else if(state==='win'&&trial)mode='arena';else if(credits||state==='win')mode='ending';else if(state==='cine')mode=cine&&cine.k==='boss'?'':'ending';else if(L.parkour||L.tutorial)mode='furnace';
    else if(L.arena){const b=enemies.find(e=>e.type==='boss'&&!e.dead);heat=b?1-b.hp/Math.max(1,b.max):0;mode=!b?L.theme:flags.boss&&(state==='play'||state==='bag'||state==='map')?L.bossKind+(b.rage?'2':''):'arena';}else mode=L.rest?'rest':L.theme;
    const recorded=externalMusic(mode);
    if(!ac){musicMode=mode;return;}
    if(mode!==musicMode){const phase=/2$/.test(mode)&&musicMode===mode.slice(0,-1);musicMode=mode;musicStep=0;musicNext=ac.currentTime+(phase?.78:.06);}const S=SONGS[mode]||(mode.startsWith('quay-')?SONGS.menu:null);if(!S)return;const sd=60/S.bpm/2;if(musicNext<ac.currentTime-.25)musicNext=ac.currentTime+.05;
    let guard=0;while(musicNext<ac.currentTime+.15&&guard++<8){if(!recorded){playStep(S,musicStep,musicNext,sd);if(heat>.2&&musicStep%4===2)kick(musicNext,.03+heat*.055);if(heat>.45&&musicStep%8===5)mnoise(.1,.012+heat*.02,musicNext,'bandpass',1500);}musicStep++;musicNext+=sd;}}
  function musicTone(f,d,vol,wave,when){if(!ac||muted||ac.state!=='running')return;mnote(f,d,vol*.73,wave==='square'||wave==='sawtooth'?'triangle':wave,ac.currentTime+(when||0),2100,.026);}
  function bossCue(which){if(!ac||muted||ac.state!=='running')return;const k=L&&L.bossKind||'warden',base={lock:92,brood:123,standard:146,warden:110}[k]||110;if(which==='enter'){musicTone(base,.7,.04,'sawtooth');musicTone(base*1.5,.8,.018,'triangle',.12);}else if(which==='rage'){musicTone(base*.8,.6,.045,'sawtooth');musicTone(base*2,.5,.025,'square',.12);musicTone(base*2.5,.6,.02,'triangle',.25);}else if(which==='attack')musicTone(base*3,.2,.025,'triangle');
    else if(which==='toll')bellTone(98,ac.currentTime,.043,3.75);else{[0,4,7,12].forEach((s,i)=>musicTone(base*2*Math.pow(2,s/12),1.2-i*.15,.03,'triangle',i*.12));bellTone(base*2,ac.currentTime+.5,.028,2.8);}}
  function setMuted(m){muted=m;if(m)stopDialogueCue();if(m&&fileMusic)silenceLocal();try{localStorage.setItem('ember:muted',m?'1':'0');}catch(e){}muteBtn.textContent=m?'静音':'声音';if(m)muteBtn.classList.add('off');else muteBtn.classList.remove('off');if(ac){try{const r=m?ac.suspend():ac.resume();if(r&&r.catch)r.catch(()=>{});}catch(e){}}if(!m){unlockAudio();beep(520,.12);}}
