// Observe model-space transforms without editing rendering function text.
const observePose=(fn,kind,angle=false)=>function(...args){
  window.readPose?.(kind,angle?args[2]:undefined);
  return fn.apply(this,args);
};
drawGhost=observePose(drawGhost,'ghost');
ghostBall=observePose(ghostBall,'roll');
drawStoryGuard=observePose(drawStoryGuard,'guard');
bowW=observePose(bowW,'bow',true);
nail=observePose(nail,'blade',true);
