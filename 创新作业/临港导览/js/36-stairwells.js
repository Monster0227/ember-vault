/* A shared, vertically aligned return stair for the floor plans and first-person walk. */
(function (AG) {
  'use strict';
  function plan(w,d,reserve,fh,floors) {
    if(floors<2)return null;
    const center=w/2-reserve*.50;
    const width=Math.min(1.42,(reserve-.56)/2);
    const steps=Math.ceil(fh/(2*.175));
    const run=Math.min(steps*.29,d-.43-1.4-2.4);
    const back=-d/2+.43, turn=back+1.4, front=turn+run;
    return {center,width,steps,run,back,turn,front,fh,floors,
      left:center-width-.08,right:center+width+.08};
  }

  // Leave the same rectangular opening at adjoining levels, independently of room layouts.
  function deck(mb,color,spanX,spanZ,y,depth,hole) {
    function patch(x0,x1,z0,z1) {
      if(x1-x0<.004||z1-z0<.004)return;
      const cx=(x0+x1)/2,cz=(z0+z1)/2;
      if(depth)mb.box(color,cx,y,cz,x1-x0,depth,z1-z0);
      else mb.plate(color,cx,y,cz,x1-x0,z1-z0);
    }
    const l=-spanX/2,r=spanX/2,b=-spanZ/2,f=spanZ/2;
    if(!hole){patch(l,r,b,f);return;}
    patch(l,hole.left,b,f);patch(hole.right,r,b,f);
    patch(hole.left,hole.right,b,hole.back);patch(hole.left,hole.right,hole.front,f);
  }

  function face(batch,color,points,dir) {
    const a=points[0],b=points[1],c=points[2];
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    if((uy*vz-uz*vy)*dir[0]+(uz*vx-ux*vz)*dir[1]+(ux*vy-uy*vx)*dir[2]<0)points.reverse();
    batch.quad(color,points);
  }

  // Handrails run in the y/z plane, with round profiles even at eye level.
  function rail(b,color,x,y1,z1,y2,z2,radius) {
    const dy=y2-y1,dz=z2-z1,len=Math.hypot(dy,dz);
    if(len<.001)return;
    const offsets=[];
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4, q=Math.sin(a)*radius;
      offsets.push([Math.cos(a)*radius,q*dz/len,-q*dy/len]);
    }
    for(let j=0;j<8;j++){
      const u=offsets[j],v=offsets[(j+1)%8];
      face(b,color,[[x+u[0],y1+u[1],z1+u[2]],[x+v[0],y1+v[1],z1+v[2]],
        [x+v[0],y2+v[1],z2+v[2]],[x+u[0],y2+u[1],z2+u[2]]],u);
    }
  }

  function buildFlight(mb,s,base,low) {
    const stone=mb.finish('terrazzo'),paint=mb.finish('paint'),metal=mb.finish('metal');
    const steps=low?Math.min(7,s.steps):s.steps,half=s.fh/2;
    for(const side of [-1,1]){
      const xc=s.center+side*(s.width/2+.08),l=xc-s.width/2,r=xc+s.width/2;
      const start=side<0?s.front:s.turn,end=side<0?s.turn:s.front;
      const yBase=base+(side<0?0:half),dz=(end-start)/steps,rise=half/steps;
      const soffit=.17;
      for(let i=0;i<steps;i++){
        const z0=start+i*dz,z1=z0+dz,lower=yBase+i*rise,top=lower+rise;
        face(stone,0xc9c3b2,[[l,top,z0],[l,top,z1],[r,top,z1],[r,top,z0]],[0,1,0]);
        face(paint,0xa6a295,[[l,lower,z0],[l,top,z0],[r,top,z0],[r,lower,z0]],[0,0,-Math.sign(dz)]);
        for(const [x,n] of [[l,-1],[r,1]]) {
          face(paint,0xb7b4a5,[[x,lower-soffit,z0],[x,top-soffit,z1],[x,top,z1],[x,top,z0]],[n,0,0]);
        }
        if(!low) {
          const lip=z0+Math.sign(dz)*.048;
          mb.plate(0x696b64,xc,top+.003,lip,s.width-.08,.030);
          mb.plate(0x797b72,xc,top+.003,lip+Math.sign(dz)*.039,s.width-.08,.014);
        }
      }
      face(paint,0xb1aea0,[[l,yBase-soffit,start],[l,yBase+half-soffit,end],
        [r,yBase+half-soffit,end],[r,yBase-soffit,start]],[0,-1,0]);
      if(low)continue;
      for(const flank of [-1,1]) {
        const rx=xc+flank*(s.width/2-.055);
        const panels=Math.max(2,Math.ceil(s.run/.98));
        for(let i=0;i<=panels;i++){
          const t=i/panels;
          const h=yBase+half*t,z=start+(end-start)*t;
          metal.box(0x636f6c,rx,h+.52,z,.038,1.035,.042);
          metal.box(0x495855,rx,Math.min(yBase+half,h+rise)+.017,z,.084,.032,.086);
        }
        rail(metal,0xa79678,rx,yBase+1.035,start,yBase+half+1.035,end,.036);
        for(const h of [.38,.69])rail(metal,0x77847e,rx,yBase+h,start,yBase+half+h,end,.015);
      }
    }
    const wid=s.right-s.left,depth=s.turn-s.back,mid=base+half;
    stone.box(0xc9c3b2,s.center,mid-.112,(s.turn+s.back)/2,wid,.224,depth);
    if(!low) {
      for(const x of [s.left+.06,s.right-.06]){
        for(const z of [s.back+.12,s.turn-.40])metal.box(0x646e68,x,mid+.51,z,.038,1.02,.04);
        rail(metal,0xa79678,x,mid+1.035,s.back+.10,mid+1.035,s.turn,.036);
      }
    }
  }

  const boardMaterials=new Map();
  function floorSign(f,between) {
    const key=f+'/'+between;
    if(!boardMaterials.has(key)){
      const canvas=AG.U.canvas(256,144,(ctx,w,h)=>{
        ctx.fillStyle='#254c4b';ctx.fillRect(0,0,w,h);
        ctx.fillStyle='#d5aa71';ctx.fillRect(0,0,9,h);
        ctx.fillStyle='#faf4dd';ctx.font=(between?'600 54px':'600 84px')+' "Segoe UI",sans-serif';
        ctx.fillText(between?String(f).padStart(2,'0')+' / '+String(f+1).padStart(2,'0'):String(f).padStart(2,'0'),21,88);
        ctx.fillStyle='#e1c69c';ctx.font='500 20px "Microsoft YaHei",sans-serif';
        ctx.fillText(between?'层间平台   LANDING':'楼层   FLOOR',21,124);
      });
      const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
      boardMaterials.set(key,new THREE.MeshBasicMaterial({map,color:0xdbd8c7,toneMapped:false}));
    }
    return boardMaterials.get(key);
  }
  function section(mb,g,s,f) {
    const y=(f-1)*s.fh,h=s.fh,w=s.right-s.left,depth=s.front-s.back;
    const paint=mb.finish('paint'),metal=mb.finish('metal'),stone=mb.finish('terrazzo');
    if(f<s.floors)buildFlight(mb,s,y,false);
    // Three enclosed faces frame the well. The common corridor stays open at the landings.
    for(const x of [s.left-.043,s.right+.043]) {
      paint.box(0xd6d1c2,x,y+h/2,(s.back+s.front)/2,.082,h,depth+.12);
    }
    paint.box(0xabb9ac,s.center,y+h/2,s.back-.051,w+.16,h,.10);
    if(f<s.floors)for(const side of [-1,1]){
      const x=side<0?s.left+.006:s.right-.006,from=side<0?s.front:s.turn,to=side<0?s.turn:s.front;
      const bottom=y+(side<0?0:h/2),direction=[-side,0,0],panel=0xb1b9a9;
      const panelHeight=.53, count=Math.max(3,Math.ceil(s.run/1.18));
      for(let i=0;i<count;i++){
        const a=i/count,b=(i+1)/count-.0024;
        const za=from+(to-from)*a,zb=from+(to-from)*b,ya=bottom+h*.5*a,yb=bottom+h*.5*b;
        face(paint,panel,[[x,ya-.12,za],[x,yb-.12,zb],[x,yb+panelHeight,zb],[x,ya+panelHeight,za]],direction);
      }
      const rx=x-side*.014;
      rail(metal,0x7f8778,rx,bottom+panelHeight,from,bottom+h/2+panelHeight,to,.012);
    }
    const landingY=y+h/2;
    paint.box(0x849d8f,s.center,landingY+.52,s.back+.007,w+.018,1.04,.018);
    metal.box(0xb19974,s.center,landingY+1.06,s.back+.023,w+.016,.035,.028);
    // A recessed strip throws a warm line of light over each return landing.
    metal.box(0x5d6860,s.center,landingY+1.47,s.back+.055,w*.74,.087,.10);
    mb.box(0xece1bc,s.center,landingY+1.45,s.back+.113,w*.70,.028,.028);
    stone.box(0xc5beac,s.center,y-.078,s.front+.55,w,.15,1.10);
    for(const side of [-1,1]){
      if((side<0 && f===s.floors)||(side>0 && f===1))continue;
      const xc=s.center+side*(s.width/2+.08);
      stone.plate(0xa29981,xc,y+.037,s.front+.32,s.width-.10,.34);
      for(let n=0;n<4;n++)metal.box(0xb3a284,xc,y+.044,s.front+.207+n*.076,s.width-.17,.011,.022);
    }
    if(f===s.floors) {
      paint.box(0xe1ded1,s.center,y+h-.14,(s.back+s.front)/2,w+.16,.14,depth+.1);
    }
    // Guard the redundant half at the terminal levels, leaving the active flight open.
    if(f===1 || f===s.floors){
      const side=f===1?1:-1,xc=s.center+side*(s.width/2+.08),z=s.front-.008;
      for(const sign of [-1,1])metal.box(0x5c6965,xc+sign*(s.width/2-.06),y+.51,z,.042,1.02,.045);
      for(const yy of [.40,.71,1.03])metal.box(yy>1?0xa79678:0x78837e,xc,y+yy,z,s.width-.06,yy>1?.063:.029,.046);
    }
    if(f<s.floors) {
      const sign=new THREE.Mesh(new THREE.PlaneGeometry(.76,.43),floorSign(f,true));
      sign.position.set(s.center,landingY+.93,s.back+.044);g.add(sign);
    }
    const level=new THREE.Mesh(new THREE.PlaneGeometry(.56,.315),floorSign(f,false));
    level.rotation.y=-Math.PI/2;
    level.position.set(s.right-.013,y+1.55,s.front-.47);g.add(level);
  }

  // -1 is a solid wall/guard, null is the floor, 0..1 is a continuous return flight.
  function profile(s,x,z) {
    if(!s || x<s.left-.16 || x>s.right+.16 || z<s.back-.16 || z>=s.front)return null;
    if(x<s.left+.15 || x>s.right-.15 || z<s.back+.17)return -1;
    if(z<=s.turn-.08)return .5;
    if(Math.abs(x-s.center)<.18)return -1;
    const t=Math.max(0,Math.min(1,(s.front-z)/s.run));
    return x<s.center?t/2:1-t/2;
  }
  AG.Stairwells={plan,deck,buildFlight,section,profile};
})(window.AG);
