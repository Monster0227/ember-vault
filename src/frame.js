  function frame(now){
    requestAnimationFrame(frame);
    if(!canvas.width)resize();
    const raw=last?clamp((now-last)/1000,0,.05):1/60;
    last=now;
    if(document.hidden){simAcc=0;return;}
    readController(now);
    simAcc+=raw;
    const t0=performance.now();let steps=0;
    while(simAcc+1e-9>=1/60&&steps<3){step(1/60);simAcc-=1/60;steps++;}
    if(state==='menu'&&panelView==='menu'){
      lastPaintMode='home';window.EmberTitle?.paint(now);return;
    }
    window.EmberTitle?.unmount();
    const mode=state+'-'+panelView+'-'+paused;
    const dirty=mode!==lastPaintMode||canvas.width!==lastPaintWidth||canvas.height!==lastPaintHeight;
    const still=paused||state==='map'||state==='shop'||state==='bag'||state==='upgrade';
    if(!dirty&&(!steps||now-lastMenuPaint<(still?125:state==='menu'?32:0)))return;
    lastMenuPaint=now;lastPaintMode=mode;lastPaintWidth=canvas.width;lastPaintHeight=canvas.height;
    draw();paintTalkFace();
    if(panelView==='trials'&&!lowFx)paintTrialPortrait();
    if(state==='play'&&!paused&&settings.fx==='auto'){
      // Judge the cost of a world frame, not the monitor interval or battery
      // saver refresh rate. Recovery takes much longer than reduction.
      const cost=performance.now()-t0,elapsed=steps/60;
      if(!lowFx){
        slowT=cost>11?slowT+elapsed:Math.max(0,slowT-elapsed*.5);
        if(slowT>=2){lowFx=true;fastT=slowT=0;}
      }else{
        fastT=cost<6?fastT+elapsed:Math.max(0,fastT-elapsed*3);
        if(fastT>=12){lowFx=false;fastT=slowT=0;}
      }
    }
  }

  async function enterLandscape(){try{if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();}catch(e){}try{if(window.screen&&screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape');}catch(e){}resize();}
