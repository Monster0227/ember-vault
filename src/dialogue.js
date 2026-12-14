  const PAUSE={'，':.13,'、':.11,'。':.32,'！':.32,'？':.32,'…':.2,'：':.16,'；':.18,'—':.06,'）':.12};
  // 台词里可以给词加效果：{g:发光} {w:飘动} {s:颤抖} {b:加重}；显示前先拆成纯文字 + 每个字的效果
  function parseLine(s){const out=[],fx=[];let i=0;while(i<s.length){if(s.charAt(i)==='{'&&s.charAt(i+2)===':'&&'gwsb'.indexOf(s.charAt(i+1))>=0){const end=s.indexOf('}',i+3);if(end>0){for(let j=i+3;j<end;j++){out.push(s.charAt(j));fx.push(s.charAt(i+1));}i=end+1;continue;}}out.push(s.charAt(i));fx.push('');i++;}return{text:out.join(''),fx:fx};}
  const talkBar=document.getElementById('talk-bar');
  const chapterMarker=document.getElementById('chapter-marker');
  let prisonReveal=null,homecoming=null;
  function copyStoryFrame(){
    if(!canvas.width||!canvas.height)return null;
    const still=document.createElement('canvas');still.width=canvas.width;still.height=canvas.height;
    const backing=still.getContext('2d');
    if(!backing)return null;
    backing.drawImage(canvas,0,0);return still;
  }
  function startTalk(lines,done,keep,opts){opts=opts||{};talk={lines:lines,i:0,n:0,shown:0,wait:opts.delay||0,hold:0,arena:!!opts.arena,scriptedAuto:!!opts.auto,coda:opts.coda,started:time,done:done||null,keep:!!keep,text:'',fx:[],swapT:0};
    const finale=lines===TALK.ending;
    chapterMarker.hidden=!talk.coda&&!finale;
    if(!chapterMarker.hidden){
      const n=finale?4:L.chapter;
      chapterMarker.textContent=talk.coda==='ramparts'?'第三章 · 落日城墙':CHAPTERS[n-1].name.replace('章 ·','章终 ·');
    }
    if(lines===TALK.prologue||keep)hud.hidden=true;
    if(talk.coda||talk.arena||CHAPTERS.some(chapter=>chapter.story===lines)){touch.hidden=true;hud.hidden=true;}
    if(talk.coda)talkBox.classList.add('chapter-dialog');else talkBox.classList.remove('chapter-dialog');
    if(talk.arena)talkBox.classList.add('arena-dialog');else talkBox.classList.remove('arena-dialog');
    if(!keep)state='talk';keys={};clearHeld();talkBox.hidden=false;sceneA='';sceneB='';showLine();}
  function showLine(){
    const l=talk.lines[talk.i],face=FACES[l[0]]||FACE_ART[l[0]];
    const returnedLamp=talk.lines===TALK.ending&&l[2]==='merchant'&&!l[0]&&run.found?.shadeHome;
    let words=l[1];
    if(returnedLamp)words='矮钩轻轻响了两下。你挂回去的灯罩亮了，烛叟把倒扣多年的小碗翻了过来。';
    if(l[3]==='supperCart'&&run.found?.supperCart)words='一户人家为它开了门。接着，车把上的铜铃响了。修钟匠推着头锅粥过了桥。';
    if(talk.lines===TALK.ending){
      const found=run.found||{};
      if(talk.i===3&&found.shadeHome&&found.shadeCord)words='捎来的口信，爹收到了。{g:阿苓}，你那碗汤一直温着呢。';
      if(talk.i===6&&found.supperCart)words='修钟匠把垫碗的白布抽了出来。这一回，没人再拦着那些碗叮叮当当地响。';
      else if(talk.i===6&&found.shadeHome)words='天亮了，汤摊的窗还开着。矮钩上的绿灯晃了两下。你提起自己的灯，回了两下。';
    }
    if(talk.lines===TALK.merchant[1]&&talk.i===2&&keepsakes.shade)words='你带的那只……先替我收着。到城墙后面的摊上，我找根绳把它挂起来。';
    if(talk.lines===TALK.merchant[3]&&talk.i===2&&run.found?.shadeHome)words='这次我就在你挂好的灯罩底下等。第三声响时，我会把它{g:晃两下}。';
    if(talk.lines===TALK.boss&&talk.i===4&&!keepsakes.ribbon)words='城墙那头还有人守着灯。{g:你跟着我走，我领你过桥。}';
    if(talk.lines===TALK.bossDown&&talk.i===0&&!keepsakes.ribbon)words='你说要领我过桥。……别走太快。';
    const P=parseLine(words);
    talk.text=P.text;talk.fx=P.fx;talkWho.textContent=l[0];talkWho.style.color=WHO[l[0]]||'#c9b28a';talkText.textContent='';talk.n=0;talk.shown=0;talk.hold=0;talkBox.classList.add('typing');if(talkBar)talkBar.style.transform='scaleX(0)';if(l[0])talkBox.classList.remove('narrate');else talkBox.classList.add('narrate');
    stopDialogueCue();
    if(!talk.i&&talk.coda)playDialogueCue(talk.coda);
    else if(!talk.i||talk.lines[talk.i-1][0]!==l[0])playDialogueCue(l[0]);
    talk.faceAge=0;talk.facePaint=-1;talkFace.hidden=!face;if(face){talkBox.classList.add('has-face');}else talkBox.classList.remove('has-face');
    // 换了说话人：名牌从左边滑进来，头像弹一下
    if(talk.i===0||talk.lines[talk.i-1][0]!==l[0]){talkBox.classList.remove('swap');try{void talkBox.offsetWidth;}catch(e){}talkBox.classList.add('swap');talk.swapT=.5;}
    if(talk.arena)sceneT=0;
    const sc=talk.arena?'':l[2]!=null?l[2]:(talk.i?sceneA:'');
    const prologue=talk.lines===TALK.prologue;
    const descent=prologue&&(sc==='furnace'||sc==='chute');
    talk.auto=talk.scriptedAuto||descent||settings.subtitleAdvance!=='manual';
    talkBox.classList[talk.auto?'add':'remove']('auto');
    talk.readTime=(descent?1.25:1+P.text.length*.045+(l[2]?1.4:0))/(settings.textSpeed||1);
    // Let the fall, the slide and the answer from the pipe finish before an automatic cut.
    talk.minSceneTime=prologue?({furnace:4.22,chute:6.35,awaken:5.75}[sc]||0):0;
    if(talk.lines===TALK.prologue&&talk.i===0){
      scenePainting(ashPlateName('furnace'));scenePainting(ashPlateName('awaken'));
    }
    if(talk.lines===TALK.ending){
      if(talk.i===0){scenePainting('foundry-bell');scenePainting('tower');}
      if(talk.i===2||sc==='dawn'){scenePainting('dawn-valley');scenePainting('dawn-bridge');scenePainting('dawn-bank');scenePainting('quay-belfry');}
    }
    if(sc!==sceneA){
      // Hold the outgoing pose during the dissolve, including the empty ledge after the fall.
      talk.lastSceneTime=sceneT;
      if(sc&&sceneA)talk.ashFade=copyStoryFrame();
      if(sc==='dawn'&&homecoming)homecoming.dawn=time;
      sceneB=sceneA;sceneA=sc;sceneT=0;
    }
    if(sceneA){talkBox.classList.add('over-art');messageT=0;notice.style.opacity=0;}else talkBox.classList.remove('over-art');}
  const esc=c=>c==='<'?'&lt;':c==='&'?'&amp;':c==='>'?'&gt;':c;
  // 每个字是一个 span：从上方落下来、由虚变实；带效果的字之后一直飘 / 抖 / 发光（delay 错开，像一条波浪）
  function chSpan(i,done){const k=talk.fx[i]||'';return'<span class="ch'+(k?' f'+k:'')+(done?' done':'')+'"'+(k==='w'||k==='s'?' style="animation-delay:0s,'+(-i*.11).toFixed(2)+'s"':'')+'>'+esc(talk.text.charAt(i))+'</span>';}
  function addChar(i){if(talkText.insertAdjacentHTML)talkText.insertAdjacentHTML('beforeend',chSpan(i,false));else talkText.textContent+=talk.text.charAt(i);}
  // Each speaker has an instrumental signature. Pitch and rhythm are fixed
  // to the character, independent of the subtitle text or its length.
  const dialogueCues={
    lock:[{f:392,to:320,wave:'triangle',vol:.037,dur:.13},{f:785,to:704,at:.14,vol:.019,dur:.19}],
    brood:[{f:523.25,to:620,vol:.030,dur:.18},{f:783.99,at:.26,vol:.022,dur:.38}],
    ramparts:[{noise:true,filter:'bandpass',freq:1250,q:1.9,vol:.026,dur:.42},{f:349.23,at:.25,vol:.020,dur:.35}],
    standard:[{f:293.66,wave:'triangle',vol:.031,dur:.29},{f:440,at:.26,vol:.022,dur:.45},{f:587.33,at:.53,vol:.017,dur:.55}],
    '补桥石匠':[{f:196,wave:'triangle',dur:.08,vol:.039},{f:294,at:.10,dur:.07,vol:.026}],
    '渡渠婆婆':[{f:392,dur:.18,vol:.036},{f:587.33,at:.14,dur:.20,vol:.032}],
    '送信旗卒':[{f:349.23,wave:'triangle',dur:.09,vol:.038},{f:523.25,at:.10,dur:.11,vol:.030}],
    '守龛人':[{f:440,dur:.28,vol:.026},{f:660,dur:.11,vol:.013}],
    '修钟匠':[{f:174.61,dur:.29,vol:.044},{f:471,dur:.10,vol:.018}],
    '青带女孩':[{f:587.33,dur:.15,vol:.052},{f:880,at:.18,dur:.24,vol:.048}],
    '守钟人':[{f:196,dur:.36,vol:.054},{f:526,dur:.13,vol:.019}],
    '烛叟':[{f:293.66,wave:'triangle',dur:.17,vol:.035},{f:220,at:.16,dur:.21,vol:.042}],
    '小幽灵':[{f:440,dur:.14,vol:.036},{f:659.25,at:.10,dur:.17,vol:.030}],
    '守锁兽':[{f:110,wave:'triangle',dur:.22,vol:.058},{f:278,dur:.075,vol:.025}],
    '溺灯':[{f:261.63,dur:.32,vol:.045},{f:392,at:.17,dur:.22,vol:.027}],
    '无名旗手':[{f:329.63,wave:'triangle',dur:.14,vol:.041},{f:246.94,at:.12,dur:.15,vol:.038}],
    '沉钟典狱长':[{f:98,dur:.45,vol:.068},{f:271,dur:.19,vol:.029}]
  };
  let dialogueBus=null;
  function stopDialogueCue(){
    if(dialogueBus){dialogueBus.disconnect();dialogueBus=null;}
  }
  function soundAshPipe(){
    if(!ac||muted||settings.sfx<=0)return;
    weighted([{f:248,to:188,wave:'sine',dur:.19,vol:.028},
      {f:364,to:286,wave:'triangle',at:.31,dur:.24,vol:.021}]);
  }
  function playDialogueCue(who){
    const parts=dialogueCues[who];
    if(!parts||!ac||muted||settings.sfx<=0||settings.vol===0)return;
    dialogueBus=ac.createGain();
    dialogueBus.connect(sfxBus||ac.destination);
    weighted(parts,dialogueBus);
  }
  function typeTalk(dt){const s=talk.text,len=s.length,sp=settings.textSpeed||1;if(talk.swapT>0){talk.swapT-=dt;if(talk.swapT<=0)talkBox.classList.remove('swap');}
    if(talk.lines===TALK.prologue){
      // Ring at the first apex of the quay bell. The chain closes after the cut inside.
      const cue=sceneA==='bell'?Math.PI/(2*QUAY_BELL_RATE):sceneA==='warden'?.48:0;
      if(cue && sceneT>=cue && sceneT-dt<cue){
        if(sceneA==='bell')weighted([{f:147,vol:.047,dur:1.45},{f:405,vol:.020,dur:.82},{f:794,vol:.009,dur:.35}]);
        else weighted([{noise:true,filter:'bandpass',freq:1700,q:1.8,vol:.035,dur:.08},{f:940,to:570,wave:'triangle',vol:.018,dur:.13,at:.025}]);
      }
      if(sceneA==='awaken'&&sceneT>=4.6&&sceneT-dt<4.6)soundAshPipe();
    }
    if(talk.shown<len){if(talk.wait>0){talk.wait-=dt;return;}talk.n=Math.min(len,talk.n+dt*24*sp);
      while(talk.shown<Math.floor(talk.n)){const c=s.charAt(talk.shown);addChar(talk.shown++);if(PAUSE[c]&&talk.shown<len){talk.wait=PAUSE[c]/sp;talk.n=talk.shown;break;}}
      if(talk.shown>=len)talkBox.classList.remove('typing');return;}
    // 自动翻页：对话框底边一道细线慢慢走满，走满就翻页
    if(talk.auto){
      talk.hold+=dt;
      const duration=Math.max(talk.readTime,talk.hold+talk.minSceneTime-sceneT);
      if(talkBar)talkBar.style.transform='scaleX('+Math.min(1,talk.hold/duration).toFixed(3)+')';
      if(talk.hold>=talk.readTime&&sceneT>=talk.minSceneTime)talkNext();
    }}
  function talkNext(){if(!talk)return;if(talk.shown<talk.text.length){talk.n=talk.shown=talk.text.length;talk.wait=0;let h='';for(let i=0;i<talk.text.length;i++)h+=chSpan(i,true);talkText.innerHTML=h;if(!talkText.insertAdjacentHTML)talkText.textContent=talk.text;talkBox.classList.remove('typing');return;}talk.i++;if(talk.i<talk.lines.length){showLine();return;}
    if(talk.landInPrison&&sceneA==='awaken'&&sceneT>.1){
      const still=copyStoryFrame();if(still)prisonReveal={still,at:time};
    }
    stopDialogueCue();const wasArena=!!talk.arena,done=talk.done,keep=talk.keep;talk=null;talkBox.hidden=true;talkBox.classList.remove('auto');talkBox.classList.remove('swap');sceneA=sceneB='';if(!keep){hud.hidden=false;touch.hidden=!coarse();state='play';if(!wasArena&&p&&!L?.rest&&!L?.tutorial)p.inv=Math.max(p.inv,.8);}hudKey='';keys={};clearHeld();if(done)done();}
  function skipTalk(){if(!talk)return;talk.i=talk.lines.length-1;talk.n=talk.shown=1e9;talkNext();}
  // 敌人血量随层数变厚；精英是放大一圈的守卫，带光环
  // 首领各有体型：守锁兽又宽又矮、溺灯高高浮着、旗手瘦长、典狱长最高
  const BOSS_SIZE={lock:[104,76],brood:[92,118],standard:[46,104],warden:[56,120]};
  // 新的小怪：游魂蝠（飞着俯冲）、持盾狱卒（正面挡刀，重击破防）、骨巫（远处施法、靠近就闪走）、投弹手（抛罐子）；教程里的稻草人打不坏
  const FOE_SIZE={flyer:[30,24],shield:[32,48],caster:[28,52],bomber:[30,44],dummy:[28,50],crawler:[36,22],hanger:[26,34],lurker:[32,34],spear:[26,54]},FOE_HP={flyer:.55,shield:1.35,caster:.8,bomber:.9,dummy:50,crawler:.72,hanger:.66,lurker:.7,spear:.95};
  function enemy(x,floor,type,o){const b=type==='boss',el=!!(o&&o.elite),kind=b?(L.bossKind||'warden'):'',S=b?BOSS_SIZE[kind]:el?[38,62]:FOE_SIZE[type]||[28,46],baseHp=!cycle&&stage===0&&type==='guard'&&x<1500?(o?.sparring?28:54):72;
    const firstCycleHP=b?BOSSES[kind].hp:(el?260:baseHp*(FOE_HP[type]||1))*L.hpK;
    const hp=Math.round(firstCycleHP*(type==='dummy'?1:1+.35*cycle));
    const trainingPace=stage===0&&cycle===0&&x<1800?(x<1000?1.9:1.4):1;
    const e={trainingPace,waitingForHit:!cycle&&!!o?.sparring,x:x,y:floor-S[1],w:S[0],h:S[1],floor:floor,type:type,kind:kind,elite:el,hp:hp,max:hp,face:-1,cd:.6,wind:0,flash:0,dead:false,dieT:0,rage:false,spell:false,spellCd:3.5,origin:x,walk:0,swing:0,kb:0,hitT:0,seed:Math.random()*TAU};
    if(type==='flyer')Object.assign(e,{y:floor-150-S[1]/2,fly:'hover',hx:x,dvx:0,dvy:0,ft:0,cd:1});
    if(type==='hanger')Object.assign(e,{y:Math.max(90,floor-206),homeY:Math.max(90,floor-206),hang:'wait',vy:0,wait:0});
    if(type==='crawler')e.cd=.35;
    if(b)Object.assign(e,{move:'',act:0,at:0,rec:0,rt:0,vx:0,lift:0,under:0,combo:0,tollCd:3,mothCd:2,struck:false,stun:false,roar:false,surfacing:false});return e;}
  function down(a){return Object.keys(held).some(k=>held[k]===a);}
