/* Campus noticeboards and small exhibits, grouped into a single printed surface per floor. */
(function(AG){
  'use strict';
  const editions=[
    ['电从哪里来','ENERGY STUDIES','风从海面吹来，叶片带动发电机。','从近海风场到城市电网','#284c58','#d5a960'],
    ['窗边读书会','READING ROOM','读完一章，留下你最喜欢的一句话。','阅读 · 讨论 · 交换书签','#496258','#e4bc76'],
    ['实验记录簿','LABORATORY','从一次波形采样开始，记录每一个变量。','测量 / 比较 / 复核','#284f65','#79aeb0'],
    ['在这里生活','RESIDENCE','书桌旁的小绿植与楼下的晚风。','公寓共享空间 · 校园生活','#834e40','#c7ac7b'],
    ['一蔬一饭','CAMPUS DINING','时蔬、谷物和一顿热气腾腾的午餐。','按需取餐 · 珍惜粮食','#406954','#d5ab66'],
    ['跑过终点线','CAMPUS SPORTS','热身、呼吸，找到自己的节奏。','田径 · 球类 · 体能','#884d3b','#ddbc81'],
    ['社团招新季','STUDENT LIFE','在校园里，找到愿意和你一起做事的人。','摄影 / 戏剧 / 音乐 / 志愿服务','#405477','#d99973'],
    ['沿河看校园','LINGANG CAMPUS','越过冬涟河，出发去今天的下一站。','校园漫步 · 建筑观察','#365c59','#d4b987']
  ];
  const kindSlot={class:0,library:1,reading:1,stock:1,shelf:1,study:1,dinehall:4,aud:6,lab:2,dorm:3,canteen:4,gym:5,theater:6,hall:7};
  let paper;
  function atlas(){
    if(paper)return paper;
    const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1024;
    const ctx=canvas.getContext('2d'),w=384,h=512;
    function line(x,y,ex,ey){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();}
    function arc(x,y,r,a,b){ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.stroke();}
    editions.forEach(([name,en,body,footer,ink,warm],i)=>{
      ctx.save();ctx.translate(i%4*w,Math.floor(i/4)*h);ctx.fillStyle='#ece9dc';ctx.fillRect(0,0,w,h);
      ctx.fillStyle=ink;ctx.fillRect(0,0,w,42);ctx.fillStyle='#fcf8e9';ctx.font='bold 17px sans-serif';ctx.fillText('临 港 校 园',23,28);
      ctx.font='14px sans-serif';ctx.textAlign='right';ctx.fillText(en,w-22,28);ctx.textAlign='left';
      ctx.fillStyle=ink;ctx.font='bold 47px "Microsoft YaHei",sans-serif';ctx.fillText(name,23,109);
      ctx.fillStyle=ink;ctx.fillRect(22,137,340,223);ctx.save();ctx.beginPath();ctx.rect(22,137,340,223);ctx.clip();
      ctx.strokeStyle=warm;ctx.fillStyle=warm;ctx.lineWidth=3;
      if(i===0){
        for(let j=0;j<3;j++){const x=78+j*108,y=217+12*(j%2),r=42-j*5;line(x,y,x,336);for(let k=0;k<3;k++){const a=k*2*Math.PI/3+.3;line(x,y,x+Math.sin(a)*r,y-Math.cos(a)*r);}}
        for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(20,320+j*8);ctx.bezierCurveTo(120,290+j*8,246,346+j*8,370,302+j*8);ctx.stroke();}
      }else if(i===1){
        for(let j=0;j<9;j++){const x=67+j*30,y=201+(j*17)%48;ctx.fillRect(x,y,15,318-y);ctx.fillStyle=ink;ctx.fillRect(x+3,y+10,9,2);ctx.fillStyle=warm;}line(45,320,335,320);
      }else if(i===2){
        ctx.globalAlpha=.4;for(let x=25;x<362;x+=23)line(x,142,x,355);for(let y=150;y<357;y+=23)line(25,y,360,y);
        ctx.globalAlpha=1;ctx.lineWidth=5;ctx.beginPath();for(let x=27;x<360;x++){const y=250+Math.sin(x*.074)*43+Math.cos(x*.027)*23;if(x===27)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();
      }else if(i===3||i===7){
        for(let j=0;j<7;j++){const x=32+j*51,y=193+(j*29)%62;ctx.strokeRect(x,y,43,325-y);for(let sy=y+12;sy<316;sy+=16)for(let sx=x+6;sx<x+39;sx+=10)ctx.fillRect(sx,sy,4,6);}
        line(25,338,360,338);
      }else if(i===4){
        for(let j=0;j<4;j++){const x=72+j*75;line(x,328,x+17,190);for(let k=0;k<4;k++){const y=217+k*20;ctx.beginPath();ctx.ellipse(x+7,y,7,16,-.63,0,2*Math.PI);ctx.fill();ctx.beginPath();ctx.ellipse(x+24,y-8,7,16,.60,0,2*Math.PI);ctx.fill();}}
      }else if(i===5){
        ctx.lineWidth=5;for(let j=0;j<6;j++){const r=29+j*14;arc(174,246,r,Math.PI*.5,Math.PI*1.5);line(174,246-r,364,246-r);line(174,246+r,364,246+r);}
      }else{
        for(let j=0;j<3;j++){const x=102+j*88,y=230+(j%2)*40;ctx.strokeRect(x-40,y-30,80,60);arc(x,y,18,0,2*Math.PI);ctx.fillRect(x-24,y-39,22,8);}
      }
      ctx.restore();ctx.fillStyle=ink;ctx.font='19px "Microsoft YaHei",sans-serif';ctx.fillText(body,22,398,339);
      ctx.strokeStyle=ink;ctx.lineWidth=1;line(23,435,360,435);ctx.font='16px "Microsoft YaHei",sans-serif';ctx.fillText(footer,23,468,335);
      ctx.restore();
    });
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    paper=new THREE.MeshStandardMaterial({map,roughness:.95,side:THREE.DoubleSide});
    return paper;
  }
  function build(mb,envelope,L,code){
    const verts=[],uv=[];const metal=mb.finish('metal');
    function print(x,y,z,w,h,slot,sign) {
      const a=z-w/2,b=z+w/2,bt=y-h/2,tp=y+h/2;
      const left=sign===-1?a:b,right=sign===-1?b:a;
      verts.push(x,bt,left,x,bt,right,x,tp,right,x,bt,left,x,tp,right,x,tp,left);
      const u=(slot%4+.001)/4,v=1-(Math.floor(slot/4)+.999)/2,U=u+.2495,V=v+.499;
      uv.push(u,v,U,v,U,V,u,v,U,V,u,V);
      metal.box(0x525f59,x-sign*.016,y,z,.03,h+.032,w+.032);
    }
    L.rooms.forEach((r,index)=>{
      if(r.wetUse || r.d<3.1 || r.w<2.3 || (r.kind==='dorm' && index%3!==0))return;
      if(code==='B4' && (r.name==='展厅' || r.name==='社团活动室'))return;
      const side=r.x0>-L.w/2+.25?1:-1,wall=side===1?r.x0:r.x1;
      const x=wall+side*.101,h=Math.min(.94,L.fh*.29),w=h*.75;
      const along=[.44,.60,.31,.76].map(t=>r.z0+r.d*t).find(z=>
        !r.solids?.some(s=>Math.abs(s.x-wall)<s.hw+.25 && Math.abs(s.z-z)<s.hd+w*.55));
      if(along===undefined)return;
      const slot=code==='D3'?5:kindSlot[r.kind]??(code==='B4'?6:7);
      print(x,L.y0+Math.min(1.69,L.fh*.57),along,w,h,slot,side);
    });
    for(const [index,door] of L.doors.entries()){
      const r=door.room;
      if(!r || door.axis!=='x' || r.x1-door.b<1.45)continue;
      const sign=-door.side, z=door.at+sign*.118;
      const span=r.x1-door.b, count=span>4.6?2:1;
      const h=Math.min(.82,L.fh*.26),w=h*.75,y=L.y0+Math.min(1.58,L.fh*.57);
      for(let j=0;j<count;j++){
        const cx=door.b+.41+w/2+j*(w+.10),l=cx-sign*w/2,rt=cx+sign*w/2;
        const bt=y-h/2,tp=y+h/2;
        verts.push(l,bt,z,rt,bt,z,rt,tp,z,l,bt,z,rt,tp,z,l,tp,z);
        const slot=j===0 ? (code==='D3'?5:(kindSlot[r.kind]??7)) : (index+L.f)%8;
        const u=(slot%4+.001)/4,v=1-(Math.floor(slot/4)+.999)/2,U=u+.2495,V=v+.499;
        uv.push(u,v,U,v,U,V,u,v,U,V,u,V);
        metal.box(0x575e53,cx,y,z-sign*.015,w+.036,h+.036,.026);
      }
    }
    if(!verts.length)return;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
    envelope.add(new THREE.Mesh(g,atlas()));
  }
  // u runs along the wall, v runs out toward the aisle. For narrow rooms put
  // the fitting at the far end; wider rooms keep both gallery walls clear.
  function wallFrame(k) {
    const sideWall=k.room.throughRoom || k.w>=3.1, end=k.room.entry?.insideZ===1?1:-1;
    const span=(sideWall?k.d:k.w)-.60;
    function point(u,h,v) {
      if(sideWall)return [k.w/2-.10-v,h,u];
      return [-end*u,h,end*(k.d/2-.10-v)];
    }
    return {
      span, low:k.low,
      box(mat,tone,u,h,v,w,height,d) {
        k.box(mat,tone,...point(u,h,v),sideWall?d:w,height,sideWall?w:d);
      },
      divider(u) {
        const [x,h,z]=point(u,.95,.43), w=sideWall?.76:.06, d=sideWall?.06:.76;
        k.box('plain',0xbacbc4,x,h,z,w,1.60,d);
        if(!k.low)k.room.solids.push({
          x:(k.room.x0+k.room.x1)/2+x, z:(k.room.z0+k.room.z1)/2+z, hw:w/2, hd:d/2
        });
      },
      face(mat,tone,vertices) {
        // Viewed from the aisle, a positive u points toward the right.
        k.face(mat,tone,vertices.map(p=>point(...p)));
      },
      aim() {
        const [x,,z]=point(0,.8,Math.min(sideWall?k.w-.55:k.d-.55,2.8));
        const [tx,,tz]=point(0,1,.24);
        k.view(x,z,tx,tz);
      }
    };
  }
  // Annular faces let the laundry glass and trim share the room's existing batches.
  function frontRing(fr,mat,tone,u,h,v0,v1,outer,inner,begin=0,end=Math.PI*2) {
    const pieces=Math.max(3,Math.ceil(20*(end-begin)/(Math.PI*2)));
    const p=(a,r,v)=>[u+Math.cos(a)*r,h+Math.sin(a)*r,v];
    for(let i=0;i<pieces;i++) {
      const a=begin+i*(end-begin)/pieces,b=begin+(i+1)*(end-begin)/pieces;
      fr.face(mat,tone,[p(a,outer,v0),p(b,outer,v0),p(b,inner,v1),p(a,inner,v1)]);
    }
  }
  function washer(fr,u) {
    fr.box('plain',0xd5d8d3,u,.49,.39,.79,.91,.73);
    fr.box('metal',0x818a87,u,.065,.40,.70,.09,.65);
    if(fr.low)return;
    fr.box('plain',0xb5bcb6,u,.86,.764,.74,.13,.026);
    fr.box('plain',0x4b5e5b,u+.23,.862,.783,.16,.075,.012);
    fr.box('plain',0x9fbba7,u+.23,.868,.791,.089,.014,.009);
    fr.box('metal',0x83918b,u-.21,.861,.785,.19,.035,.026);
    frontRing(fr,'metal',0xadb6af,u,.46,.763,.803,.265,.217);
    frontRing(fr,'plain',0x344647,u,.46,.803,.786,.217,.177);
    frontRing(fr,'plain',0x58757a,u,.46,.786,.79,.177,.001);
    frontRing(fr,'plain',0x9eafb0,u,.46,.792,.795,.148,.125,.89,2.48);
  }
  function lockerBank(fr,start,length,parcel) {
    const count=Math.max(1,Math.min(10,Math.floor(length/(parcel?.55:.44))));
    const pitch=Math.min(parcel?.62:.49,length/count);
    const w=count*pitch, center=start+w/2, depth=parcel?.48:.42;
    fr.box('metal',0x707c75,center,.96,depth/2,w,1.80,depth);
    if(fr.low)return;
    for(let i=0;i<count;i++) {
      const x=start+pitch*(i+.5), rows=parcel?(i%2?4:3):2, step=1.67/rows;
      for(let j=0;j<rows;j++) {
        const h=.14+step*(j+.5), color=[0xb6c6ba,0xc9d0c4,0xaebfb4][(i+2*j)%3];
        fr.box('metal',color,x,h,depth+.012,pitch-.023,step-.022,.023);
        fr.box('plain',0x526761,x+pitch*.32,h+.02,depth+.033,.038,.078,.028);
        if(!parcel) for(let n=0;n<3;n++)
          fr.box('plain',0x85978c,x,h+step*.34+n*.024,depth+.027,pitch*.48,.008,.01);
      }
      if(parcel&&i===Math.floor(count/2)){
        fr.box('metal',0x526661,x,1.38,depth+.053,pitch*.72,.37,.055);
        fr.box('plain',0x99babe,x,1.425,depth+.083,pitch*.53,.158,.012);
        fr.box('plain',0x364c48,x,1.285,depth+.083,.068,.035,.013);
      }
    }
  }
  function shower(fr,u,w) {
    fr.box('plain',0xaebbb5,u,.039,.46,w,.066,.87);
    fr.box('plain',0xd8ded8,u,.076,.46,w-.07,.026,.79);
    fr.box('metal',0x9aa5a2,u,.956,.094,.038,1.68,.041);
    fr.box('metal',0x899993,u,1.79,.204,.035,.038,.26);
    fr.box('metal',0xaebab4,u,1.76,.344,.185,.046,.15);
    if(fr.low)return;
    fr.box('metal',0x677470,u,.982,.13,.26,.065,.106);
    fr.box('metal',0xbac2bf,u+.081,1.027,.174,.09,.09,.051);
    fr.box('metal',0x7c8b84,u,.093,.32,w*.50,.012,.058);
    for(let slot=-2;slot<=2;slot++)
      fr.box('plain',0x4a5f56,u+slot*w*.08,.101,.32,.025,.009,.039);
  }
  // Depth is measured from the wet room's back wall towards its entrance.
  function residenceService(k,privacyDoors) {
    const dir=-(k.room.entry?.insideZ || -1);
    const z=v=>dir*(v-k.d/2), ox=(k.room.x0+k.room.x1)/2, oz=(k.room.z0+k.room.z1)/2;
    const fr={low:k.low,
      box:(mat,color,x,y,v,w,h,d)=>k.box(mat,color,x,y,z(v),w,h,d),
      face:(mat,color,points)=>k.face(mat,color,(dir===1?points:points.slice().reverse()).map(([x,y,v])=>[x,y,z(v)]))
    };
    const box=fr.box;
    function panel(x,v,w,d) {
      const h=k.low?.82:2.22;
      box('plain',0x91a99e,x,.035+h/2,v,w,h,d);
      box('metal',0x586c66,x,.055+h,v,w+.014,.045,d+.014);
      if(!k.low)k.room.solids.push({x:ox+x,z:oz+z(v),hw:w/2,hd:d/2});
    }
    const left=-k.w/2+.17, right=k.w/2-.17;
    if(k.room.wetUse==='bath'){
      const count=Math.min(8,Math.max(2,Math.floor((right-left)/1.62)));
      const pitch=Math.min(1.80,(right-left-.12)/count), start=(left+right-count*pitch)/2;
      const front=2.64, back=.13, doorW=.93;
      box('metal',0x7e9289,0,.013,front+.25,pitch*count-.08,.024,.070);
      if(!k.low)for(let x=start+.08;x<start+pitch*count-.04;x+=.091)
        box('plain',0x4f635e,x,.028,front+.25,.027,.009,.049);
      for(let i=0;i<=count;i++)panel(start+i*pitch,(back+front)/2,.076,front-back+.08);
      for(let i=0;i<count;i++){
        const a=start+i*pitch+.076, b=a+doorW, limit=start+(i+1)*pitch-.04;
        panel((b+limit)/2,front,limit-b,.087);
        // Overlapping door stops on the aisle face close both hinge and latch sightlines.
        for(const post of [a-.006,b])panel(post,front+.057,.13,.065);
        box('plain',0xbbbdb0,a+doorW/2,.035,front-1.41,pitch-.16,.036,1.14);
        const center=start+(i+.5)*pitch;
        box('metal',0x627874,center,1.41,.23,.034,1.50,.052);
        box('metal',0xacb8b2,center,2.14,.365,.037,.048,.31);
        box('metal',0x899d97,center,2.11,.525,.22,.05,.19);
        box('metal',0x788b87,center,1.04,.265,.30,.075,.115);
        box('metal',0xb6c0b9,center+.08,1.095,.318,.084,.065,.059);
        box('metal',0x727f76,center,.064,.49,.64,.014,.072);
        // The dry end has a seat and hook behind its own opaque door.
        box('wood',0xb08c66,limit-.19,.47,front-.51,.32,.078,.53);
        box('metal',0x76817b,limit-.095,.26,front-.51,.10,.38,.30);
        box('metal',0xc3ccc4,limit-.085,1.64,front-.56,.14,.035,.053);
        if(k.low){
          box('plain',0x597c77,(a+b)/2,.45,front,doorW-.043,.81,.052);
        }else{
          box('metal',0x6e8079,(a+b)/2,2.23,front,doorW+.095,.076,.10);
          privacyDoors.push({axis:'x',at:oz+z(front),a:ox+a,b:ox+b,h:2.19,
            side:-dir,room:k.room,stall:i+1,angle:0,target:0,
            inside:{x0:ox+start+i*pitch,x1:ox+start+(i+1)*pitch,z0:oz+Math.min(z(back),z(front)),z1:oz+Math.max(z(back),z(front))}});
        }
      }
      // The screen covers the view cone from the open corridor door to the furthest cubicle.
      const vestibule=1.90, screenEnd=Math.min(right-1.55,
        Math.max(left+3.85,left+2.35+k.w*vestibule/(k.d-front-.14)));
      panel((left+screenEnd)/2,k.d-vestibule,screenEnd-left,.13);
      box('metal',0x6f7e76,(left+screenEnd)/2,1.02,k.d-vestibule-.075,screenEnd-left-.15,.052,.045);
      const rackLength=Math.min(3.4,k.w*.35,screenEnd-left-.42);
      const rackStart=left+.18;
      // Lockers, bench and clothing stay on the shower side of the vestibule screen.
      const lockerFrame={...fr,box:(mat,c,x,y,v,w,h,d)=>box(mat,c,x,y,k.d-vestibule-.10-v,w,h,d)};
      lockerBank(lockerFrame,rackStart,rackLength,false);
      const seatX=rackStart+rackLength/2, seatV=k.d-vestibule-1.28;
      for(const offset of [-.14,0,.14])box('wood',0xae8c61,seatX,.45,seatV+offset,rackLength-.18,.067,.115);
      for(const dx of [-1,1])box('metal',0x53655e,seatX+dx*(rackLength*.5-.36),.22,seatV,.076,.42,.35);
      if(!k.low)k.room.solids.push({x:ox+seatX,z:oz+z(seatV),hw:(rackLength-.18)/2,hd:.20});
      k.view(right-.7,z(Math.min(k.d-3.0,front+3.2)),start+pitch*.9,z(front-.35));
    }else{
      const lobby=1.90, screenV=k.d-lobby, screenEnd=Math.min(right-1.56,
        Math.max(left+3.7,left+2.45+k.w*lobby/(k.d-2.85)));
      panel((left+screenEnd)/2,screenV,screenEnd-left,.13);
      panel(screenEnd,screenV-.40,.11,.84);
      box('wood',0xb19470,(left+screenEnd)/2,1.10,screenV+.085,screenEnd-left-.17,.072,.040);
      const count=Math.min(8,Math.max(4,Math.floor((right-left-.28)/1.08)));
      const pitch=1.03, start=-(count-1)*pitch/2;
      for(let i=0;i<count;i++){
        const x=start+i*pitch, dryer=i>=Math.ceil(count*.60), h=dryer?1.65:1.20;
        const depth=dryer?.96:.91, front=.18+depth, doorH=dryer?.91:.59;
        box('metal',dryer?0xaebbb6:0xd4dad4,x,h/2+.025,.18+depth/2,.91,h,depth);
        box('plain',0x586d69,x,.082,front-.015,.84,.12,.082);
        box('plain',dryer?0x4e6563:0x637d79,x,h-.115,front+.014,.855,.19,.036);
        box('plain',0x253f40,x+.23,h-.112,front+.038,.22,.090,.016);
        box('metal',0xa5b0a8,x-.24,h-.119,front+.040,.24,.093,.034);
        box('plain',0x485b59,x-.24,h-.101,front+.061,.17,.019,.014);
        frontRing(fr,'metal',0xafbcb7,x,doorH,front+.023,front+.085,.324,.265);
        frontRing(fr,'plain',0x374e51,x,doorH,front+.085,front+.051,.265,.222);
        frontRing(fr,'metal',0x7d9290,x,doorH,front+.051,front+.028,.222,.183);
        frontRing(fr,'plain',0x3c5052,x,doorH,front+.028,front+.028,.183,.001);
        if(!k.low){
          // Form the drum, drilled perforations and paddle behind its convex glazed door.
          for(let ring=0;ring<2;ring++)for(let hole=0;hole<11;hole++){
            const angle=(hole+ring*.5)*Math.PI*2/11,radius=ring?.146:.107;
            const xx=x+Math.cos(angle)*radius,yy=doorH+Math.sin(angle)*radius;
            box('plain',0x1f3335,xx,yy,front+.034,.021,.017,.006);
          }
          fr.face('metal',0x90a19b,[[x-.134,doorH-.089,front+.037],[x+.095,doorH-.106,front+.037],
            [x+.135,doorH-.067,front+.039],[x-.083,doorH-.058,front+.039]]);
          frontRing(fr,'glass',0x8babb0,x,doorH,front+.057,front+.080,.220,.115);
          frontRing(fr,'glass',0x93adad,x,doorH,front+.080,front+.089,.115,.001);
          frontRing(fr,'plain',0x93acac,x,doorH,front+.056,front+.058,.185,.162,.64,2.40);
          box('metal',0x526764,x+.288,doorH+.012,front+.099,.044,.166,.048);
          // Power, programme dial, readout and push-start lamp.
          frontRing(fr,'metal',0xc9d0c5,x-.012,h-.116,front+.038,front+.062,.048,.001);
          box('plain',0xe1e4d5,x-.013,h-.087,front+.065,.010,.029,.006);
          for(let digit=0;digit<2;digit++){
            const xx=x+.194+digit*.037;
            for(const dy of [-.017,0,.017])box('plain',0xa9d2bb,xx,h-.112+dy,front+.049,.024,.005,.005);
            box('plain',0xa9d2bb,xx+.010,h-.103,front+.049,.004,.013,.005);
            box('plain',0xa9d2bb,xx-.010,h-.121,front+.049,.004,.013,.005);
          }
          frontRing(fr,'plain',0xa8cfae,x+.367,h-.119,front+.037,front+.048,.026,.001);
          for(let line=0;line<4;line++)box('plain',0x738783,x-.23,.20+line*.034,front+.019,.25,.009,.009);
        }
      }
      // Keep the folding station and hand-washing sink on the shielded side of the entrance.
      const sideX=left+.48, workL=Math.min(3.2,k.d-5.70), workV=2.03+workL/2;
      box('metal',0xbcc9c4,sideX,.895,workV,.76,.085,workL);
      box('plain',0x6b8078,sideX,.28,workV,.63,.068,workL-.12);
      for(const v of [workV-workL/2+.12,workV+workL/2-.12])for(const x of [sideX-.28,sideX+.28])
        box('metal',0x768882,x,.45,v,.06,.86,.06);
      const sinkV=workV+workL/2+.72;
      box('metal',0x81948e,sideX,.66,sinkV,.68,.39,.88);
      box('plain',0x607a76,sideX,.867,sinkV,.58,.029,.73);
      for(const dx of [-.31,.31])box('metal',0xc3cbc2,sideX+dx,.91,sinkV,.074,.075,.89);
      for(const dz of [-.42,.42])box('metal',0xc3cbc2,sideX,.91,sinkV+dz,.67,.075,.062);
      box('metal',0xb7c4bd,sideX-.25,1.08,sinkV,.047,.34,.05);
      box('metal',0xb7c4bd,sideX-.15,1.235,sinkV,.24,.047,.05);
      if(!k.low){
        for(let pile=0;pile<2;pile++)for(let n=0;n<3;n++)
          box('fabric',pile?0x91b4ad:0xd8cbb0,sideX,.964+n*.049,workV+(pile-.5)*.73,.42,.044,.34);
      }
      k.view(k.w*.24,z(Math.min(k.d*.61,5.25)),start+pitch*1.2,z(.84));
    }
  }
  function utilityRoom(k,privacyDoors=[]) {
    if(k.room.wetUse){residenceService(k,privacyDoors);return true;}
    const name=k.room.name;
    if(!/洗衣|快递柜|智能柜|淋浴|更衣/.test(name))return false;
    const fr=wallFrame(k), room=fr.span;
    if(/洗衣/.test(name)){
      const n=Math.max(1,Math.min(5,Math.floor(room/.91)));
      for(let i=0;i<n;i++)washer(fr,(i-(n-1)/2)*.90);
    }else if(/快递柜|智能柜/.test(name)){
      const length=Math.min(room,6.2);
      lockerBank(fr,-length/2,length,true);
    }else{
      const length=Math.min(room,5.8),hasLockers=/更衣/.test(name)&&length>2.2;
      const showerSpan=hasLockers?length*.62:length, count=Math.max(1,Math.min(4,Math.floor(showerSpan/1.02)));
      const w=Math.min(showerSpan/count,1.22),start=-length/2;
      for(let i=0;i<count;i++){
        const u=start+w*(i+.5);
        shower(fr,u,w-.03);
        if(i<count-1)fr.divider(u+w*.5);
      }
      if(hasLockers)lockerBank(fr,start+showerSpan+.09,length-showerSpan-.09,false);
    }
    if(!k.low)fr.aim();
    return true;
  }

  // Small teaching models sit on a shared display plinth, with a clear viewing aisle.
  function exhibit(k) {
    const name=k.room.name;
    const energy=/汽轮机|锅炉模型|动力工程实验中心/.test(name);
    const machining=/金工实习车间|智能制造/.test(name);
    if(!energy&&!machining)return false;
    const fr=wallFrame(k), width=Math.min(fr.span,2.65);
    const length=Math.min(width*.91,2.32);
    fr.box('wood',0x877564,0,.42,.60,width-.18,.76,.69);
    fr.box('plain',0x9aaca5,0,.825,.60,width,.085,.86);
    fr.box('metal',0x697672,0,.912,.60,length,.085,.51);
    if(k.low)return true;
    if(energy){
      // Stylised cutaway rotor, stepped discs and the generator end housing.
      const shaftZ=.60,centerY=1.16,start=-length*.44,delta=length*.69/7;
      fr.box('metal',0x929d96,-length*.10,centerY,shaftZ,length*.84,.075,.07);
      for(let disc=0;disc<7;disc++){
        const pos=start+disc*delta,r=.105+.014*disc,thick=Math.min(.056,delta*.40);
        for(let seg=0;seg<12;seg++){
          const a=seg*Math.PI/6,b=(seg+1)*Math.PI/6;
          const p=(x,t,rad)=>[x,centerY+rad*Math.sin(t),shaftZ+rad*Math.cos(t)];
          fr.face('metal',seg%2?0xbaac7e:0x9d8e63,[p(pos,a,r),p(pos,b,r),p(pos+thick,b,r),p(pos+thick,a,r)]);
          fr.face('metal',0xa09574,[p(pos,a,r),p(pos,a,.038),p(pos,b,.038),p(pos,b,r)]);
          fr.face('metal',0xb4a981,[p(pos+thick,b,r),p(pos+thick,b,.038),p(pos+thick,a,.038),p(pos+thick,a,r)]);
        }
      }
      fr.box('metal',0x5f8280,length*.343,1.10,.60,length*.21,.32,.35);
      for(let i=0;i<4;i++)fr.box('metal',0x75938a,length*(.271+.046*i),1.11,.60,.026,.35,.38);
      fr.box('metal',0x708780,-length*.34,1.01,.60,length*.12,.16,.20);
      if(/锅炉/.test(name)){
        const bx=-length*.37, depth=.335, r=Math.min(length*.105,.19);
        fr.box('metal',0x74796d,bx,.901,depth,r*2.1,.085,r*1.8);
        for(let i=0;i<16;i++){
          const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
          const p=(t,h,rad)=>[bx+Math.cos(t)*rad,h,depth+Math.sin(t)*rad];
          fr.face('metal',i%4===0?0x8b9a98:0x708483,[p(a,.944,r),p(a,1.39,r),p(b,1.39,r),p(b,.944,r)]);
          fr.face('metal',0xa6b0a8,[p(a,1.39,r),p(a,1.46,r*.32),p(b,1.46,r*.32),p(b,1.39,r)]);
        }
        fr.box('metal',0x616c68,bx,1.53,depth,.065,.19,.065);
        fr.box('metal',0xb79f72,bx+r*.62,1.18,depth+r*.88,.018,.28,.018);
      }
    }else{
      // A classroom lathe model: bed, carriage, headstock and handwheel silhouette.
      fr.box('metal',0x5e847b,0,1.04,.61,length*.85,.15,.33);
      for(const v of [.50,.70])fr.box('metal',0xacb7b0,0,1.14,v,length*.77,.035,.036);
      fr.box('metal',0x698f84,-length*.28,1.28,.61,length*.23,.28,.35);
      fr.box('metal',0xb2b7a9,-length*.07,1.29,.61,length*.28,.10,.10);
      fr.box('metal',0x7c9891,length*.22,1.23,.61,length*.14,.22,.23);
      fr.box('metal',0xa2ae9f,.02,1.18,.68,length*.16,.08,.27);
      frontRing(fr,'metal',0x586c65,.02,1.11,.842,.851,.075,.05);
    }
    fr.aim();
    return true;
  }
  AG.Gallery={build,utilityRoom,exhibit};
})(window.AG);
