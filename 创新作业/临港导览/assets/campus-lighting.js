/* Shared by the 3D campus and its offline map. */
(() => {
  'use strict';
  const key='suep-campus.light.v1', defaults={hour:15.4,auto:false,dayHour:15.4,dayAuto:false};
  const nightAt=hour=>hour>=19 || hour<6.5;
  function readClock(value) {
    if (!value || !Number.isFinite(value.hour) || value.hour<0 || value.hour>24 ||
        !Number.isFinite(value.dayHour) || value.dayHour<6.5 || value.dayHour>=19) return null;
    return {hour:value.hour,auto:value.auto===true,dayHour:value.dayHour,dayAuto:value.dayAuto===true};
  }
  let clock=null, wrapper=null;
  try {
    if (location.href==='about:srcdoc' && window.frameElement?.id==='campus') wrapper=window.parent;
    const url=new URL(location.href);
    clock=readClock(JSON.parse(url.searchParams.get('viewTime'))) || readClock(wrapper?.campusClock);
    if (!clock) clock=readClock(JSON.parse(localStorage.getItem(key)));
  } catch {}
  clock=clock || {...defaults};
  function paint(hour) {
    const night=nightAt(hour), root=document.documentElement;
    const value=night?'night':'day';
    if (root.dataset.light!==value) {
      root.dataset.light=value;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content',night?'#172429':'#f8faf9');
    }
    const button=document.getElementById('btnNight');
    if (button && button.getAttribute('aria-pressed')!==String(night)) {
      button.setAttribute('aria-pressed',String(night));
      button.title=night?'返回日间场景':'切换至校园夜景';
    }
  }
  function record(hour,auto) {
    clock.hour=hour;clock.auto=auto;
    if (!nightAt(hour)) {clock.dayHour=hour;clock.dayAuto=auto;}
    if (wrapper) wrapper.campusClock={...clock};
    try {localStorage.setItem(key,JSON.stringify(clock));} catch {}
    try {
      const url=new URL(location.href);
      if(url.searchParams.has('viewTime')){
        url.searchParams.set('viewTime',JSON.stringify(clock));
        history.replaceState(history.state,'',url.href);
      }
    } catch {}
    paint(hour);
  }
  function toggle(hour,auto) {
    if(nightAt(hour)) record(clock.dayHour,clock.dayAuto);
    else {
      clock.dayHour=hour;clock.dayAuto=auto;
      record(21,false);
    }
    return clock;
  }
  window.CampusLighting={clock,nightAt,paint,record,toggle};
  paint(clock.hour);
  // Carry the selection between separate file:// pages even when each file has its own storage.
  window.addEventListener('click',event=>{
    const link=event.target.closest?.('a[href]');
    if(!link || !/^(index|plan)\.html(?:[?#]|$)/.test(link.getAttribute('href'))) return;
    if (window.AG?.state) record(AG.state.time,AG.state.autoTime);
    if(wrapper) {wrapper.campusClock={...clock};return;}
    const [page,search='']=link.getAttribute('href').split('?');
    const query=new URLSearchParams(search);
    query.set('viewTime',JSON.stringify(clock));
    link.setAttribute('href',page+'?'+query.toString());
  },true);
})();
