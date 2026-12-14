'use strict';
// Waypoints index real landing surfaces. A controller only sends the ordinary
// movement, jump and interact bindings. No warps, state writes or extra jumps.
function solveVault(stage,door,read,key,tick,log){
  const plans={
    '0:0':[1,'e',2,3,'e',4,5],
    '0:1':[1,2,'e',3,4,'e',5,6],
    '3:0':[1,'e',2,3,4,'e',5,6],
    '3:1':[1,2,3,4,5,6,7],
    '6:0':[1,2,3,4,5,6],
    '6:1':[1,2,'e',1,'e',2,3,'e',4,5,6],
    '8:0':[1,'pad',2,'pad',3,'pad',4,5,6,7],
    '8:1':[1,'e',2,3,'e',2,'e',3,'e',4,5],
    '11:0':[1,'e',2,3,'e',4,5,'e',6,7],
    '11:1':[1,2,'e',3,4,'e',5,6,'e',7,8,'e',9],
    '-1:0':[1,'e',2,3]
  };
  const course=plans[stage+':'+door],held={},origin=read().falls;
  const set=(k,v)=>{if(!!held[k]!==v){held[k]=v;key(k,v)}};
  const walk=v=>{set('KeyA',v===-1);set('KeyD',v===1)};
  const stop=()=>{walk(0);set('Space',false)};
  const snap=()=>{const r=read();return r?[r.name,'seals',r.done,r.total,'x,y,vy',Math.round(r.x),Math.round(r.feet),Math.round(r.vy),'on',r.on,'falls',r.falls].join(' '):'outside'};
  const tap=()=>{set('KeyE',true);set('KeyE',false);tick(2)};
  let here=0,frames=0;
  for(const next of course){
    if(typeof next!=='number'){
      if(next==='e')tap();else tick(20);
      continue;
    }
    const r0=read(),a0=r0.tiles[here],a1=r0.tiles[next];
    const dir=a0.x<a1.x?1:-1;
    let jumped=r0.on===-1,arrived=false;
    for(let i=0;i<410;i++){
      const r=read(),a=r.tiles[here],b=r.tiles[next],dx=b.x+b.w/2-r.x;
      if(r.falls!==origin)throw Error('Fell '+here+' -> '+next+' '+snap());
      if(r.on===next||stage===6&&door===0&&[1,4].includes(next)&&r.vy< -620&&r.x>=b.x-15){
        if(Math.abs(dx)<12||r.on<0){stop();arrived=true;break;}
        walk(Math.sign(dx));set('Space',false);
      }else if(jumped){
        if(r.vy>=0)set('Space',false);walk(Math.abs(dx)>6?Math.sign(dx):0);
      }else{
        const left=dir>0?a.x+a.w-r.x:r.x-a.x;
        if(b.off||a.y-b.y>86){
          const ideal=a.x+a.w/2;walk(Math.abs(r.x-ideal)>7?Math.sign(ideal-r.x):0);
        }else{
          walk(dir);
          if(left<13&&r.on===here){set('Space',true);jumped=true;}
        }
      }
      tick(1);frames++;
    }
    if(!arrived)throw Error('No arrival '+here+' -> '+next+' '+snap());
    if(log)log(next,snap());
    here=next;
  }
  stop();if(read().done!==read().total)throw Error('Incomplete '+snap());
  tap();if(!read().prize)throw Error('Missing prize '+snap());
  return frames;
}
module.exports=solveVault;
