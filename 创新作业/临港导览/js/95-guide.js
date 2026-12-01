/* 场景与导览栏同步。读取相机朝向，同一指北针适用于俯瞰、步行与巡航。 */
(function (AG) {
  'use strict';
  const el = id => document.getElementById(id);
  const weather = AG.weatherNames;
  const direction = new THREE.Vector3();
  let elapsed = 1;

  function label(id, text) {
    const node = el(id);
    if (node.textContent !== text) node.textContent = text;
  }

  el('libraryShortcut').addEventListener('click', () => AG.UI.showInfo('A0'));

  el('quickPlaces').addEventListener('click', event => {
    const place = event.target.closest('[data-place]');
    if (place) AG.UI.showInfo(place.dataset.place);
  });

  AG.Guide = {
    update(dt) {
      elapsed += dt;
      if (elapsed < 0.12 || document.hidden) return;
      elapsed = 0;
      const ui = AG.UI;
      const overview = ui.mode === 'orbit' && !AG.Interiors.active && !ui.activeInfo;
      const isHome = overview && ui.rig.atHome;
      el('quickPlaces').hidden = !isHome || !!document.querySelector('.drawer.open');
      el('btnHome').classList.toggle('on', isHome);
      el('btnHome').setAttribute('aria-pressed', String(isHome));
      const name = AG.Transit?.riding ? '公交乘车' : AG.RoomView.active ? '室内步行'
        : AG.Interiors.active ? '楼层示意' : ui.mode === 'walk' ? '步行漫游' : ui.mode === 'tour' ? '自动巡航'
        : ui.activeInfo ? '建筑近景' : isHome ? '全校总览' : '自由视角';
      label('viewName', name);
      label('weatherName', weather[AG.state.weather]);
      const glyph=AG.state.weather==='clear' ? (document.documentElement.dataset.light==='night'?'#i-moon':'#i-sun') : '#i-'+AG.state.weather;
      const weatherIcon=document.querySelector('.weatherIcon use');
      if(weatherIcon.getAttribute('href')!==glyph)weatherIcon.setAttribute('href',glyph);
      AG.app.camera.getWorldDirection(direction);
      const heading = Math.atan2(direction.x, -direction.z);
      el('compassNeedle').style.transform = 'rotate(' + (-heading) + 'rad)';
    }
  };
})(window.AG);
