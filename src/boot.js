  resize();

  if(collectInscriptions(codex,loadSave(),loadSave(true),previousJourney()))saveCodex();
  inheritCompany();reset(true);applySettings();showMenu();cam=220;
  muteBtn.textContent=muted?'静音':'声音';if(muted)muteBtn.classList.add('off');

  requestAnimationFrame(frame);
