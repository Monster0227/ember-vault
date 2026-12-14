  // Own modal semantics, keyboard scope and focus at the same boundary where
  // the view changes. This also covers overlays that replace another overlay.
  let returnFocus=null;
  function focusFirst(selector='button:not([disabled])'){
    const el=panel.querySelector?.(selector);
    if(el?.getClientRects().length)el.focus({preventScroll:true});
    else panel.focus?.({preventScroll:true});
  }
  function isolateBackground(active){
    const stageRoot=document.getElementById('stage');
    for(const el of stageRoot.children||[hud,touch])if(el!==panel)el.inert=active;
  }
  function setPanel(markup,label='',modal=true){
    const from=document.activeElement;
    if(panel.hidden&&from&&from!==document.body&&!panel.contains?.(from))returnFocus=from;
    if(!modal)returnFocus=null;
    panel.innerHTML=markup;panel.hidden=false;
    panel.setAttribute?.('role',modal?'dialog':'region');
    panel.setAttribute?.('tabindex','-1');
    const title=panel.querySelector?.('h1,h2');
    panel.setAttribute?.('aria-label',label||title?.textContent?.trim()||'余烬地牢');
    if(modal)panel.setAttribute?.('aria-modal','true');
    else panel.removeAttribute?.('aria-modal');
    if(panel.querySelector?.('#replace-note'))panel.setAttribute?.('aria-describedby','replace-note');
    else panel.removeAttribute?.('aria-describedby');
    isolateBackground(modal);
    panel.scrollTop=0;
    // Focus is moved before the next frame, including text-only result pages.
    // Renderers can subsequently pick a more specific primary action.
    if(modal)focusFirst('.primary:not([disabled]),button:not([disabled])');
  }
  function hidePanel(){
    if(panel.hidden)return;
    const restore=returnFocus;returnFocus=null;
    const hadFocus=panel.contains?.(document.activeElement);
    panel.hidden=true;
    panel.removeAttribute?.('aria-modal');
    isolateBackground(false);
    if(hadFocus){
      const target=restore?.isConnected&&!restore.disabled&&restore.getClientRects?.().length?restore:canvas;
      target.focus?.({preventScroll:true});
    }
  }
  function panelControls(){
    return Array.from(panel.querySelectorAll('button:not([disabled]),input:not([disabled]),summary,a[href],[tabindex="0"]'))
      .filter(b=>!b.closest('[hidden],[inert]')&&b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden');
  }
  function scrollBook(dir,page=false){
    const body=panel.querySelector?.('.book-body');
    if(!body||body.scrollHeight<=body.clientHeight)return false;
    const y=body.scrollTop,amount=page?body.clientHeight*.8:Math.min(108,body.clientHeight*.55);
    body.scrollTop=clamp(y+dir*amount,0,body.scrollHeight-body.clientHeight);
    return Math.abs(body.scrollTop-y)>.5;
  }
  function stepFocus(dir,walk=true){
    if(walk&&document.activeElement?.matches?.('.book-body')&&scrollBook(dir))return;
    const btns=panelControls(),index=btns.indexOf(document.activeElement);
    if(!btns.length){panel.focus?.();return;}
    const next=btns[index<0?(dir>0?0:btns.length-1):(index+dir+btns.length)%btns.length];
    next.focus({preventScroll:true});next.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function turnBag(dir){
    const tabs=state==='menu'?['dex','lore']:['bag','dex','lore'];
    bagTab=tabs[(tabs.indexOf(bagTab)+dir+tabs.length)%tabs.length];
    renderBag();
  }
  function menuKey(e){
    const code=e.code,act=codeAct[code];
    const dir=code==='ArrowLeft'?-1:code==='ArrowRight'?1:0;
    if(code==='Tab'){
      e.preventDefault();stepFocus(e.shiftKey?-1:1,false);return;
    }
    if(code==='PageDown'||code==='PageUp'){
      if(scrollBook(code==='PageDown'?1:-1,true))e.preventDefault();return;
    }
    if(dir&&panelView==='chars'){
      e.preventDefault();
      if(document.activeElement?.matches?.('[data-cycle]')){
        const count=Math.min(clears,4)+1;pickCycle=(pickCycle+dir+count)%count;
        renderChars(true,true);return;
      }
      const ids=Object.keys(CHARS);
      pickChar=ids[(ids.indexOf(pickChar)+dir+ids.length)%ids.length];
      renderChars(true);return;
    }
    if(dir&&panelView==='trials'){
      e.preventDefault();trialPick=(trialPick+dir+5)%5;renderTrials();return;
    }
    if(dir&&panelView==='codex'){e.preventDefault();turnBag(dir);return;}
    if(code==='ArrowDown'||act==='down'){e.preventDefault();stepFocus(1);return;}
    if(code==='ArrowUp'||act==='up'){e.preventDefault();stepFocus(-1);return;}
    if(code==='Escape'){
      if(state==='menu'&&panelView==='menu')return;
      e.preventDefault();menuBack();return;
    }
    if(code==='Enter'||code==='NumpadEnter'||code==='Space'){
      const el=document.activeElement;
      if(code!=='Space'&&el?.matches?.('.sigil.chosen')){
        const go=panel.querySelector?.('#go:not(:disabled)');
        if(go){e.preventDefault();go.click();return;}
      }
      if(el&&panel.contains?.(el)&&el.matches?.('button:not(:disabled),summary,a[href],input[type=checkbox]')){
        e.preventDefault();el.click();
      }
    }
  }
  function bookKey(e,act){
    if(e.code==='Tab'){menuKey(e);return;}
    const map=state==='map';
    if(e.code==='Escape'||act===(map?'map':'bag')){
      e.preventDefault();if(map)closeMap();else closeBag();return;
    }
    if(map&&act==='bag'){closeMap();openBag();return;}
    if(!map&&act==='map'){closeBag();openMap();return;}
    const dir=e.code==='ArrowLeft'||act==='left'?-1:e.code==='ArrowRight'||act==='right'?1:0;
    if(dir){e.preventDefault();if(map)turnMap(dir);else turnBag(dir);return;}
    menuKey(e);
  }

  function showPanel(title,t,label,fn,alts){alts=alts||[];setPanel('<div class="sheet dialog-panel"><span class="chapter">余烬地牢 · '+(L.rest?L.name:L.n+' · '+L.name)+'</span><h1>'+title+'</h1><p class="intro">'+t+'</p><div class="panel-actions"><button class="primary" id="main-action">'+label+' <span>↗</span></button>'+alts.map((a,i)=>'<button class="secondary" id="alt-'+i+'">'+a.label+'</button>').join('')+'</div><p class="keys">击败 '+kills+'　·　得分 '+score+'　·　最高 '+best+'</p></div>');document.getElementById('main-action').onclick=fn;alts.forEach((a,i)=>{document.getElementById('alt-'+i).onclick=a.fn;});}
  // 第六格供应护符，集齐护符后供应磨刀石。第六与第七格每站各限一次。
  // 价格跟着刚走出来的那一层涨（后面几层掉的余烬也更多）
