/* Room furnishings are built into the floor's shared material batches, in metres. */
(function (AG) {
  'use strict';

  const oak = 0xc29b71, darkOak = 0x986d49, steel = 0x536365, silver = 0x9ca6a5;
  const cloth = 0x597975, linen = 0xd3cbb9, paper = 0xe2dac8;
  const bookColors = [0x7d5144, 0x565d74, 0x778364, 0xb99163, 0x546e72, 0xaf725e];
  let bookMap, boardMap, printMap;
  const campusPrints = [
    ['海风', '#234850', '#ebe3cc', '#e2aa6d'],
    ['岸线', '#964e40', '#f0e2c7', '#455758'],
    ['合奏', '#374b65', '#f2e6cb', '#cf8c70']
  ];
  const printSlots = ['TM','TK','TP','I','page','cover','scope','screen','riceMenu','noodleMenu','kitchen',
    ...campusPrints.map(print=>print[0]),'loadCurve','generation'];

  function printTexture() {
    if(printMap) return printMap;
    printMap=AG.U.tex(1024,512,c=>{
      const rand=AG.U.rng(9325), names=['电工技术','能源与动力','自动化技术','文学'];
      for(let i=0;i<printSlots.length;i++) {
        c.save();c.translate((i%4)*256,Math.floor(i/4)*128);
        c.beginPath();c.rect(0,0,256,128);c.clip();
        if(i<4) {
          c.fillStyle='#ebe5d0';c.fillRect(0,0,256,128);
          c.fillStyle=['#557775','#87725c','#5c7185','#966d60'][i];c.fillRect(0,0,13,128);
          c.fillStyle='#344846';c.font='bold 43px Arial';c.fillText(printSlots[i],29,56);
          c.font='24px Microsoft YaHei, sans-serif';c.fillText(names[i],30,91);
          c.fillStyle='#69766e';c.fillRect(30,105,189,2);
        } else if(i===4) {
          c.fillStyle='#ece6d5';c.fillRect(0,0,256,128);
          c.fillStyle='#706958';c.font='bold 11px serif';c.fillText('交流电路',19,22);
          for(let line=0;line<10;line++)for(let x=19;x<219;x+=4+rand()*5){
            c.fillStyle=rand()>.28?'#8d8777':'#aba491';c.fillRect(x,32+line*7,2+rand()*3.4,1.4);
          }
        } else if(i===5) {
          c.fillStyle='#716656';c.fillRect(0,0,256,128);
          c.fillStyle='#655a4e';c.fillRect(0,0,12,128);c.fillStyle='#d9cba5';
          c.font='bold 20px serif';c.fillText('电路基础',32,45);
          c.fillRect(32,56,104,1.2);c.font='10px serif';c.fillText('FUNDAMENTALS',32,73);
          for(let j=0;j<5;j++){c.beginPath();c.arc(235,150,36+j*15,3.3,5.2);c.strokeStyle='#b4a282';c.lineWidth=1;c.stroke();}
        } else if(i===6) {
          c.fillStyle='#283d43';c.fillRect(0,0,256,128);c.strokeStyle='#536765';c.lineWidth=1;
          for(let x=6;x<250;x+=20){c.beginPath();c.moveTo(x,9);c.lineTo(x,106);c.stroke();}
          for(let y=9;y<110;y+=17){c.beginPath();c.moveTo(6,y);c.lineTo(249,y);c.stroke();}
          c.strokeStyle='#decb6b';c.lineWidth=3;c.beginPath();
          for(let x=6;x<=249;x++){const y=57-24*Math.sin((x-6)*.0785);if(x===6)c.moveTo(x,y);else c.lineTo(x,y);}
          c.stroke();c.fillStyle='#cbd7c3';c.font='10px monospace';c.fillText('CH1    2.0 V/div       5 ms',9,124);
        } else if(i===7) {
          c.fillStyle='#91abae';c.fillRect(0,0,256,128);c.fillStyle='#e3e3d7';c.fillRect(30,15,193,96);
          c.fillStyle='#547771';c.fillRect(30,15,193,13);c.fillStyle='#798985';c.fillRect(42,38,78,5);
          for(let j=0;j<5;j++){c.fillStyle=j%2?'#bdc8be':'#cfd7cb';c.fillRect(42,51+j*10,160,6);}
        } else if(i===14 || i===15){
          c.fillStyle='#233f46';c.fillRect(0,0,256,128);
          c.fillStyle='#ecf0df';c.font='bold 15px "Microsoft YaHei",sans-serif';
          c.fillText(i===14?'日用电负荷':'风光出力',14,22);
          c.strokeStyle='#4c6566';c.lineWidth=1;
          for(let j=0;j<4;j++){c.beginPath();c.moveTo(17,44+j*18);c.lineTo(242,44+j*18);c.stroke();}
          if(i===14){
            const trend=[.21,.19,.18,.23,.39,.65,.72,.61,.74,.83,.79,.86,.68,.51,.47,.36];
            c.strokeStyle='#93cebd';c.lineWidth=3;c.beginPath();
            trend.forEach((n,j)=>{const x=18+j*14.7,y=102-n*67;if(j)c.lineTo(x,y);else c.moveTo(x,y);});c.stroke();
          }else{
            for(let j=0;j<16;j++){
              const solar=Math.max(0,Math.sin((j-3)*Math.PI/12))*47;
              const wind=12+8*(1+Math.cos(j*.78));
              c.fillStyle='#84b8ad';c.fillRect(18+j*14,101-wind,8,wind);
              c.fillStyle='#d9b676';c.fillRect(18+j*14,101-wind-solar,8,solar);
            }
          }
          c.fillStyle='#acbbb4';c.font='9px Arial';c.fillText('00:00',15,118);c.fillText('12:00',111,118);c.fillText('24:00',219,118);
        } else if(i>=11) {
          const [title,ground,ink,accent]=campusPrints[i-11];
          c.fillStyle=ground;c.fillRect(0,0,256,128);
          c.save();c.beginPath();c.rect(106,0,150,128);c.clip();
          c.strokeStyle=ink;c.lineWidth=1.5;
          for(let j=0;j<13;j++){
            c.beginPath();
            for(let u=0;u<=160;u+=2){
              const x=104+u, wave=i===11?Math.sin(u/36+j*.08)*14:i===12?Math.abs(u-76)*.40:
                Math.sin(u/9+j*.17)*(15+Math.sin(u/29)*8);
              const y=15+j*7.5+wave;if(u)c.lineTo(x,y);else c.moveTo(x,y);
            }
            c.stroke();
          }
          c.fillStyle=accent;c.beginPath();c.arc(201,30,15,0,Math.PI*2);c.fill();c.restore();
          c.fillStyle=ink;c.font='bold 29px "Microsoft YaHei",sans-serif';c.fillText(title,13,63);
          c.font='10px "Microsoft YaHei",sans-serif';c.fillText('校园版画习作',14,89);
        } else {
          const note=i===10, noodle=i===9;
          const ink=note?'#566f65':noodle?'#915e4a':'#426858';
          c.fillStyle=note?'#e5e2d1':'#eee4cd';c.fillRect(0,0,256,128);
          c.fillStyle=ink;c.fillRect(0,0,256,18);
          c.font='bold 9px Arial';c.fillStyle='#f6efd9';
          c.fillText(note?'COMMUNITY KITCHEN':'CAMPUS DINING',13,13);
          c.fillStyle=ink;c.font='bold 29px "Microsoft YaHei",sans-serif';
          c.fillText(note?'共享厨房':noodle?'汤面':'时蔬饭',13,57);
          c.font='13px "Microsoft YaHei",sans-serif';
          c.fillText(note?'清洁台面　物归原处':noodle?'细面　青菜　葱花':'米饭　时蔬　汤品',14,82);
          c.fillRect(14,93,127,1);c.font='9px Arial';
          c.fillText(note?'CLEAN AS YOU GO':noodle?'NOODLE BOWL':'RICE & GREENS',14,110);
          c.lineWidth=2.7;c.strokeStyle=ink;c.fillStyle=noodle?'#b88258':'#92a186';
          c.beginPath();c.moveTo(164,70);c.quadraticCurveTo(195,125,226,70);c.closePath();c.fill();
          c.beginPath();c.ellipse(195,69,32,7,0,0,Math.PI*2);c.stroke();
          for(let j=0;j<3;j++){c.beginPath();c.moveTo(184+j*10,61);c.bezierCurveTo(178+j*10,53,193+j*10,49,185+j*10,42);c.stroke();}
        }
        c.restore();
      }
    });
    return printMap;
  }

  function bookTexture() {
    if (bookMap) return bookMap;
    const rand = AG.U.rng(941);
    const colors = ['#796159','#68807a','#8a5948','#535c6a','#aba589','#866451','#54666c','#9c8063','#7c845e','#b39c80'];
    bookMap = AG.U.tex(512, 128, (c, w, h) => {
      c.fillStyle = '#403c36'; c.fillRect(0, 0, w, h);
      for (let x = 0, n = 0; x < w; n++) {
        const width = 7 + Math.floor(rand() * 17);
        const color = colors[Math.floor(rand() * colors.length)];
        c.fillStyle = color; c.fillRect(x + 1, 0, width - 1, h);
        c.fillStyle = 'rgba(255,245,210,0.20)'; c.fillRect(x+2, 0, 1.5, h);
        c.fillStyle = 'rgba(30,26,25,0.23)'; c.fillRect(x+width-2.6, 0, 1.6, h);
        const band = 9 + Math.floor(rand()*15);
        c.fillStyle = 'rgba(232,221,192,0.65)'; c.fillRect(x+2,band,width-4,1.8);
        c.fillRect(x+2,band+3.8,width-4,1);
        c.fillStyle = n % 4 ? '#d9d3bb' : '#999782';
        c.fillRect(x+width*.19, h-33, width*.63, 13);
        c.fillStyle = '#5b5752'; c.fillRect(x+width*.28,h-29,width*.45,1);
        c.fillRect(x+width*.28,h-26,width*.30,1);
        if (width > 11) {
          c.fillStyle = 'rgba(242,226,188,.72)'; c.textAlign = 'center';
          c.font = '8px serif';
          const title = ['电工','文集','图录','工程','力学','设计','能源'][n%7];
          c.fillText(title[0],x+width/2,56); c.fillText(title[1],x+width/2,65);
        }
        x += width;
      }
    }, { repeat: [1.05, 1/0.33] });
    return bookMap;
  }

  function boardTexture() {
    if(boardMap) return boardMap;
    boardMap=AG.U.tex(1024,256,(c,w,h)=>{
      const rand=AG.U.rng(8302);
      c.fillStyle='#395a50'; c.fillRect(0,0,w,h);
      for(let i=0;i<230;i++) {
        c.strokeStyle='rgba(189,202,178,0.032)'; c.lineWidth=3+rand()*11;
        const x=rand()*w,y=rand()*h;
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+44,y-14,x+85,y+4);c.stroke();
      }
      c.fillStyle='#dae0c9'; c.font='29px KaiTi, serif'; c.fillText('正弦交流电',53,49);
      c.font='italic 24px Georgia, serif'; c.fillText('u(t) = Uₘ sin(ωt + φ)',57,105);
      c.font='italic 22px Georgia, serif'; c.fillText('T = 2π / ω',62,159);
      c.strokeStyle='#bdcfc1'; c.lineWidth=2.1;c.lineJoin='round';
      c.beginPath();c.moveTo(565,32);c.lineTo(565,214);c.moveTo(544,131);c.lineTo(969,131);c.stroke();
      c.strokeStyle='#e0d39d'; c.beginPath();
      for(let x=0;x<=380;x+=2) {
        const y=131-57*Math.sin(x*Math.PI/104);
        if(x===0)c.moveTo(565,y);else c.lineTo(565+x,y);
      }
      c.stroke();c.fillStyle='#d0d9c6';c.font='italic 18px Georgia, serif';
      c.fillText('u',544,36);c.fillText('t',970,153);c.fillText('T',766,157);
    });
    return boardMap;
  }

  // Every object in a room uses the same origin, so the near camera and its clear aisle stay aligned.
  function kit(mb, room, y, low) {
    const ox = (room.x0 + room.x1)/2, oz = (room.z0 + room.z1)/2, oy = y + 0.055;
    if (!low) room.solids = [];
    const groups = {};
    for (const name of ['plain','wood','metal','fabric','books','glass']) groups[name] = mb.finish(name);
    return {
      low, w: room.w, d: room.d, room,
      box(type, color, x, h, z, w, height, d) {
        if (!low && h+height/2>0.32 && h-height/2<1.22 && w>=0.32 && d>=0.26) {
          room.solids.push({x:ox+x,z:oz+z,hw:w/2,hd:d/2});
        }
        // Extend the lowest frame feet to the actual finished floor without
        // changing seats, working heights or the outlines used for walking.
        const bottom=oy+h-height*.5, flooring=y+.025;
        if(!low && h-height*.5<=.035 && bottom>flooring && h+height*.5>.040){
          const gap=bottom-flooring;
          h-=gap*.5;height+=gap;
        }
        const batch=groups[type], before=batch.uv?.length;
        batch.box(color,ox+x,oy+h,oz+z,w,height,d);
        if (type!=='wood'||!batch.p||batch.uv.length-before!==48) return;
        for(let i=before;i<batch.uv.length;i+=2) {
          const vertex=i/2, index=vertex*3;
          const nx=Math.abs(batch.n[index]),ny=Math.abs(batch.n[index+1]);
          const px=batch.p[index],py=batch.p[index+1],pz=batch.p[index+2];
          if(ny>.5&&d>w){batch.uv[i]=pz;batch.uv[i+1]=px;}
          else if(ny<.5&&height>(nx>.5?d:w)){batch.uv[i]=py;batch.uv[i+1]=nx>.5?pz:px;}
        }
      },
      face(type, color, points) {
        groups[type].quad(color,points.map(([x,h,z])=>[ox+x,oy+h,oz+z]));
      },
      spines(points, width) {
        const b=groups.books;
        b.quad(0xf1eade,points.map(([x,h,z])=>[ox+x,oy+h,oz+z]));
        const offset=b.uv.length-8, u=(ox+points[0][0])*.71+points[0][1];
        const coords=[u,0,u+width,0,u+width,.33,u,.33];
        for(let i=0;i<8;i++)b.uv[offset+i]=coords[i];
      },
      board(x,h,z,w,height) {
        const b=mb.finish('chalk');
        b.quad(0xffffff,[[ox+x-w/2,oy+h-height/2,oz+z],[ox+x+w/2,oy+h-height/2,oz+z],
          [ox+x+w/2,oy+h+height/2,oz+z],[ox+x-w/2,oy+h+height/2,oz+z]]);
        const uv=[0,0,1,0,1,1,0,1];
        for(let i=0;i<8;i++) b.uv[b.uv.length-8+i]=uv[i];
      },
      print(slot,points) {
        const b=mb.finish('print'), n=printSlots.indexOf(slot);
        b.quad(0xffffff,points.map(([x,h,z])=>[ox+x,oy+h,oz+z]));
        const left=(n%4+.01)/4,right=(n%4+.99)/4;
        const bottom=1-(Math.floor(n/4)+.98)/4,top=1-(Math.floor(n/4)+.02)/4;
        const uv=[left,bottom,right,bottom,right,top,left,top];
        for(let i=0;i<8;i++) b.uv[b.uv.length-8+i]=uv[i];
      },
      plate(color,x,h,z,w,d) { groups.plain.plate(color,ox+x,oy+h,oz+z,w,d); },
      view(x,z,tx,tz) {
        room.eye = {x:ox+x,z:oz+z}; room.look = {x:ox+tx,z:oz+tz};
      }
    };
  }

  // Seats/backrests and table edges are thin profiles; the gaps around their frames remain visible.
  function recordSeat(k,x,z,side,yaw=side>0?Math.PI:0) {
    if (!k.low) {
      const room = k.room;
      (room.seats || (room.seats = [])).push({
        x:(room.x0 + room.x1) / 2 + x, z:(room.z0 + room.z1) / 2 + z,
        yaw
      });
    }
  }

  function chair(k,x,z,side,color=cloth) {
    recordSeat(k,x,z,side);
    k.box('fabric',color,x,.46,z,.46,.08,.43);
    const near = z + side*.15, far = z + side*.23;
    const outline=[[x-.215,.49,near],[x+.215,.49,near],[x+.215,.83,far],[x-.215,.83,far]];
    const reverse=outline.map(([px,py,pz])=>[px,py,pz-.037]);
    k.face('fabric',color,outline); k.face('fabric',color,reverse.slice().reverse());
    for(let i=0;i<4;i++) {
      const j=(i+1)%4; k.face('fabric',color,[outline[i],reverse[i],reverse[j],outline[j]]);
    }
    k.box('metal',steel,x,.419,z,.38,.033,.29);
    for (const sx of [-.17,.17]) {
      k.box('metal',steel,x+sx,.24,z-side*.12,.032,.45,.032);
      k.box('metal',steel,x+sx,.38,z+side*.15,.032,.73,.032);
      k.box('metal',steel,x+sx,.04,z,.035,.035,.34);
    }
  }

  function table(k,x,z,w,d,color=oak, height=.76) {
    k.box('wood',color,x,height-.025,z,w,.05,d);
    k.box('metal',steel,x,height-.087,z,w-.12,.075,Math.min(d*.53,.34));
    for (const end of [-1,1]) {
      const px = x+end*(w/2-.13);
      k.box('metal',steel,px,height*.46,z,.054,height*.90,.11);
      k.box('metal',steel,px,.048,z,.075,.066,d*.81);
    }
  }

  function book(k,x,y,z,i=0) {
    const color = bookColors[i%bookColors.length];
    k.box('plain',color,x,y+.022,z,.245,.044,.32);
    if (!k.low) {
      k.box('plain',paper,x+.009,y+.024,z,.235,.025,.307);
      k.box('plain',color,x,y+.044,z,.247,.009,.322);
      if(i%2===0) k.print('cover',[[x-.123,y+.050,z+.161],[x+.123,y+.050,z+.161],[x+.123,y+.050,z-.161],[x-.123,y+.050,z-.161]]);
    }
  }

  // Pillow hems and round café tables need a softer outline than a box.
  function softTop(k,type,color,x,base,z,w,d,height,curve) {
    const hw=w/2, hd=d/2, r=Math.min(curve,hw,hd);
    const outline=[[-hw+r,-hd],[-hw,-hd+r],[-hw,hd-r],[-hw+r,hd],
      [hw-r,hd],[hw,hd-r],[hw,-hd+r],[hw-r,-hd]];
    const lower=outline.map(([u,v])=>[x+u,base,z+v]);
    const shoulder=outline.map(([u,v])=>[x+u,base+height*.67,z+v]);
    const upper=outline.map(([u,v])=>[x+u*.97,base+height,z+v*.96]);
    for(let i=0;i<8;i++) {
      const j=(i+1)%8;
      k.face(type,color,[lower[i],lower[j],shoulder[j],shoulder[i]]);
      k.face(type,color,[shoulder[i],shoulder[j],upper[j],upper[i]]);
      k.face(type,color,[[x,base+height,z],upper[i],upper[j],upper[j]]);
    }
  }

  // Profiles are specified from the foot to the rim and back into the vessel.
  // They share the existing finish batches with the other worktop objects.
  function turned(k,type,color,x,y,z,profile,segments=10) {
    for(let n=0;n<segments;n++) {
      const a=2*Math.PI*n/segments, b=2*Math.PI*(n+1)/segments;
      const at=(ring,angle)=>[x+ring[0]*Math.cos(angle),y+ring[1],z+ring[0]*Math.sin(angle)];
      for(let j=0;j<profile.length-1;j++){
        k.face(type,color,[at(profile[j],a),at(profile[j+1],a),at(profile[j+1],b),at(profile[j],b)]);
      }
    }
  }

  function lunchSetting(k,x,z,variant) {
    const y=.766;
    softTop(k,'plain',variant%2?0x7a9487:0xa68b75,x,y,z,.39,.28,.014,.046);
    turned(k,'plain',0xe1ddc8,x-.06,y+.014,z,[[.042,0],[.084,.048],[.085,.059],[.074,.060],[.045,.024]]);
    turned(k,'plain',variant%2?0xb59260:0xbdab77,x-.06,y+.014,z,[[.068,.047],[0,.047]]);
    for(const off of [-.011,.011])k.box('wood',0x966c47,x+.101+off,y+.022,z,.008,.009,.215);
  }

  function openBook(k,x,h,z) {
    const left=x-.193, right=x+.193, y=h+.025, edge=h+.061;
    k.print('page',[[left,edge,z+.14],[x,y,z+.14],[x,y,z-.14],[left,edge,z-.14]]);
    k.print('page',[[x,y,z+.14],[right,edge,z+.14],[right,edge,z-.14],[x,y,z-.14]]);
  }

  function monitor(k,x,h,z) {
    k.box('metal',steel,x,h+.018,z,.29,.035,.17);
    k.box('metal',steel,x,h+.13,z,.055,.22,.045);
    k.box('plain',0x3f494b,x,h+.34,z,.57,.33,.042);
    k.box('plain',0x60868d,x,h+.34,z+.023,.53,.29,.009);
    k.print('screen',[[x-.255,h+.204,z+.029],[x+.255,h+.204,z+.029],[x+.255,h+.477,z+.029],[x-.255,h+.477,z+.029]]);
    k.box('plain',0x485554,x,h+.018,z+.20,.39,.028,.13);
  }

  // The room edge nearest +Z remains clear for first-person viewing and the cross aisle.
  function grid(k,xSpan,zMin,zMax,pitchX,pitchZ,maxCols,maxRows,visit) {
    const d=zMax-zMin;
    if (xSpan<.75 || d<.65) return;
    const cols=Math.max(1,Math.min(maxCols,Math.floor(xSpan/pitchX)));
    const rows=Math.max(1,Math.min(maxRows,Math.floor(d/pitchZ)));
    const sx=xSpan/cols, sz=d/rows;
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
      visit(-xSpan/2+(i+.5)*sx,zMin+(j+.5)*sz,sx,sz,i,j);
    }
  }

  function lesson(k,office=false) {
    const front=-k.d/2+.48;
    if (!office) {
      const doorSide=k.room.row>0?Math.min(2.38,k.w*.55):.20;
      const w=Math.min(4.50,k.w-doorSide-.30),x=doorSide*.44;
      const wall=-k.d/2+(k.room.row>0?.139:-.033);
      k.box('metal',silver,x,1.60,wall,w,1.02,.075);
      k.board(x,1.60,wall+.040,w-.09,.93);
      k.box('metal',silver,x,1.075,wall+.071,w,.034,.13);
      k.box('wood',darkOak,x-w*.23,.52,front+.78,Math.min(1.05,k.w*.30),1.04,.57);
      k.box('metal',silver,x+.02*w,1.60,wall+.047,.025,.93,.014);
      k.box('plain',0xbaae92,x+.18,1.116,wall+.085,.13,.044,.052);
    }
    grid(k,k.w-.92,front+(office ? .28 : 1.28),k.d/2-1.02,office?2.45:1.85,office?2.8:1.67,office?4:5,k.low?3:6,(x,z,sx,sz,i,j)=>{
      const w=Math.min(office?1.43:1.24,sx-.28);
      table(k,x,z-.20,w,office?.73:.48);
      chair(k,x,z+.31,1,office?0x627574:0x6e8585);
      if (k.low) return;
      if (office) {
        monitor(k,x+.08,.77,z-.32);
        k.box('wood',darkOak,x-w*.30,.33,z-.22,.30,.60,.42);
      } else if ((i+j*2)%4===0) book(k,x+.15,.76,z-.16,(i+3*j)%6);
    });
    k.view(k.w*.21,k.d/2-.43,0,front+1.1);
  }

  function readingTable(k,x,z,w,i) {
    table(k,x,z,w,.94);
    for(const side of [-1,1]) for(const dx of (w>1.85?[-w*.25,w*.25]:[0])) chair(k,x+dx,z+side*.72,side);
    if (k.low) return;
    k.box('metal',steel,x,.96,z,.035,.40,.035);
    k.box('metal',0x8e997e,x,1.17,z,Math.min(w*.53,.92),.075,.115);
    openBook(k,x-w*.25,.76,z+.23);
    book(k,x+w*.27,.76,z-.19,i%6);
  }

  // One textured quad carries a run of distinct spines. A slight change in height
  // between runs also changes the silhouette when looking across a row.
  function shelf(k,x,z,w,stock=false,category=0) {
    const height=stock?1.80:1.62, d=stock?.63:.55;
    k.box('wood',darkOak,x,.11,z,w-.09,.15,d-.04);
    for(const sx of [-1,1]) k.box(stock?'metal':'wood',stock?steel:oak,x+sx*(w/2-.031),height/2,z,.062,height,d+.04);
    k.box('wood',oak,x,height,z,w+.06,.065,d+.06);
    if(!stock) for(const side of [-1,1]) {
      const px=x+side*(w/2+.003),a=z+side*.175,b=z-side*.175;
      k.print(printSlots[category%4],[[px,1.22,a],[px,1.22,b],[px,1.405,b],[px,1.405,a]]);
    }
    const tiers=k.low?2:4, step=(height-.13)/tiers;
    for(let row=0;row<tiers;row++) {
      const h=.18+row*step;
      k.box('wood',oak,x,h,z,w-.10,.041,d);
      if (stock) {
        const pw=(w-.13)/3;
        for(let i=0;i<3;i++) {
          const bx=x-w/2+.065+pw*(i+.5), bh=Math.min(step-.05,.23+(i+row)%3*.045);
          k.box('plain',[0xad9d83,0xaa957a,0x848e84][(i+row)%3],bx,h+.022+bh/2,z,pw*.85,bh,d*.84);
        }
      } else {
        for(let i=0;i<2;i++) {
          const x0=x-w/2+.08+i*(w-.14)*.5, x1=x0+(w-.14)*(.43+(i+row)%2*.043);
          const bh=Math.min(step-.045,.26+(i+row)%3*.028), bottom=h+.022, top=bottom+bh;
          k.box('plain',paper,(x0+x1)/2,bottom+bh/2,z,x1-x0,bh,d*.85);
          for(const side of [-1,1]) {
            const pz=z+side*(d*.428);
            const a=side>0?x0:x1, b=side>0?x1:x0;
            k.spines([[a,bottom,pz],[b,bottom,pz],[b,top,pz],[a,top,pz]],x1-x0);
          }
        }
      }
    }
  }

  function library(k,stock=false) {
    const width=k.w-1.15, front=-k.d/2+.55, rear=k.d/2-1.00;
    const start=(!stock&&k.d>5)?front+(rear-front)*.30:front;
    grid(k,width,start,rear,2.7,2.15,4,k.low?3:7,(x,z,dx,sz,i,j)=>{
      shelf(k,x,z,Math.min(2.22,dx-.39),stock,i+2*j);
    });
    if(start>front+.95) {
      grid(k,width,front,start,3.35,2.80,3,k.low?1:2,(x,z,dx,sz,i)=>readingTable(k,x,z,Math.min(2.30,dx-.32),i));
    }
    // Look down an actual stack aisle, rather than through shelf end panels.
    const rows=Math.max(1,Math.min(k.low?3:7,Math.floor((rear-start)/2.15)));
    const rowPitch=(rear-start)/rows;
    const aisle=rows>1?start+rowPitch:start+.08;
    if(!stock&&start>front+.95){
      const cols=Math.max(1,Math.min(4,Math.floor(width/2.7)));
      const eyeX=cols>1?-width/2+width/cols:-k.w/2+.48;
      k.view(eyeX,Math.min(rear-.35,start+rowPitch*1.20),-width*.395,front+(start-front)*.63);
    } else k.view(-k.w/2+.37,aisle,k.w*.24,aisle+.25);
  }

  function study(k) {
    grid(k,k.w-1.0,-k.d/2+.55,k.d/2-1.00,3.10,2.85,4,k.low?3:6,
      (x,z,dx,sz,i,j)=>readingTable(k,x,z,Math.min(2.45,dx-.40),i+2*j));
    k.view(-k.w*.29,k.d/2-.40,0,-k.d*.13);
  }

  function benchInstrument(k,kind,x,z) {
    const h=.936;
    if(kind==='printer'){
      k.box('metal',steel,x,h+.055,z,.57,.11,.46);
      for(const dx of [-.244,.244]) for(const dz of [-.193,.193]){
        k.box('metal',silver,x+dx,h+.31,z+dz,.035,.45,.035);
      }
      k.box('metal',steel,x,h+.545,z,.56,.045,.45);
      k.box('metal',silver,x,h+.39,z,.47,.04,.04);
      k.box('plain',0x414e50,x+.04,h+.34,z,.075,.085,.085);
      k.box('plain',0x588f91,x+.04,h+.145,z,.125,.063,.116);
      k.box('glass',0x4c696c,x+.18,h+.065,z+.237,.092,.040,.012);
    }else if(kind==='optics'){
      k.box('metal',steel,x,h+.03,z,1.00,.06,.22);
      for(const [dx,rad] of [[-.30,.092],[.01,.13],[.30,.095]]){
        k.box('metal',silver,x+dx,h+.079,z,.105,.038,.16);
        k.box('metal',silver,x+dx,h+.155,z,.031,.21,.035);
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
          const at=(t,r,offset=0)=>[x+dx+offset,h+.30+Math.cos(t)*r,z+Math.sin(t)*r];
          k.face('metal',0x667e80,[at(a,rad,-.017),at(b,rad,-.017),at(b,rad,.017),at(a,rad,.017)]);
          for(const lip of [-.017,.017])k.face('metal',0x667e80,[at(a,rad,lip),at(b,rad,lip),at(b,rad*.78,lip),at(a,rad*.78,lip)]);
          k.face('glass',0xadbfc1,[at(a,rad*.78),at(b,rad*.78),at(b,.001),at(a,.001)]);
        }
      }
    }else if(kind==='language'){
      monitor(k,x-.21,h,z-.105);
      for(const dx of [-.137,.137]) k.box('fabric',0x394d51,x+.29+dx,h+.108,z+.035,.065,.15,.095);
      for(let i=0;i<12;i++){
        const a=Math.PI*i/12,b=Math.PI*(i+1)/12;
        const at=(t,r)=>[x+.29+r*Math.cos(t),h+.116+r*Math.sin(t),z+.035];
        k.face('metal',steel,[at(a,.148),at(b,.148),at(b,.123),at(a,.123)]);
      }
      k.box('metal',steel,x+.43,h+.075,z+.112,.022,.022,.16);
    }else if(kind==='drawing'){
      const face=[[x-.55,h+.06,z+.29],[x+.55,h+.06,z+.29],[x+.55,h+.26,z-.27],[x-.55,h+.26,z-.27]];
      k.face('wood',oak,face);
      for(const dx of [-.39,.39])k.box('metal',silver,x+dx,h+.105,z-.21,.028,.20,.037);
      const sheet=[[x-.42,h+.079,z+.242],[x+.38,h+.079,z+.242],[x+.38,h+.222,z-.157],[x-.42,h+.222,z-.157]];
      k.face('plain',paper,sheet);
      for(const [offset,width,depth] of [[-.28,.26,.18],[-.11,.12,.11],[.09,.14,.15]]){
        const top=h+.129,zz=z+.106,xx=x+offset;
        k.face('plain',0x91a3a1,[[xx,top,zz],[xx+width,top,zz],[xx+width,top+depth*.357,zz-depth],[xx,top+depth*.357,zz-depth]]);
      }
      k.box('wood',0xa58b63,x,h+.074,z+.297,1.12,.031,.027);
    }else{
      const ink=0x496b7b;
      k.box('metal',steel,x,h+.026,z,.58,.05,.36);
      k.box('plain',0x5b8c7b,x,h+.059,z,.51,.02,.30);
      k.box('metal',silver,x-.125,h+.111,z,.11,.10,.14);
      k.box('plain',ink,x+.012,h+.087,z,.12,.035,.11);
      for(let j=0;j<6;j++)k.box('metal',0xbca783,x+.154,h+.084,z-.10+j*.036,.077,.033,.015);
    }
  }

  function lab(k) {
    if (AG.Gallery.exhibit(k)) return;
    const name=k.room.name;
    const instrument=/3D 打印/.test(name)?'printer':/光学/.test(name)?'optics':
      /语音|听说/.test(name)?'language':/工程制图/.test(name)?'drawing':
      /嵌入式|测控|电力电子|通信原理/.test(name)?'circuits':null;
    const computer=/机房|计算机|录播|电子阅览|软件|数据库|人工智能|统计计算|数学建模|数字媒体|辅助绘图/.test(name);
    const wetLab=/水质|环境工程|化学|仪器分析|污染|固废/.test(k.room.name);
    grid(k,k.w-1.05,-k.d/2+.60,k.d/2-1.10,4.0,2.75,3,k.low?2:5,(x,z,dx,sz,i,j)=>{
      const w=Math.min(3.55,dx-.38);
      k.box('plain',0x505d60,x,.89,z,w,.075,.91);
      for(const s of [-1,1]) {
        const px=x+s*w*.30;
        k.box('metal',0x9eaaa7,px,.45,z,w*.31,.82,.72);
        if (!k.low) {
          k.box('metal',0xc7cdc4,px,.61,z+.369,w*.27,.29,.028);
          k.box('metal',steel,px,.68,z+.394,w*.12,.018,.028);
        }
      }
      chair(k,x,z+.72,1,0x697c78);
      if(k.low) return;
      if(instrument && w>=1.30) benchInstrument(k,instrument,x,z);
      else if(computer) monitor(k,x,.93,z-.12);
      else if(wetLab) {
        const sink=x-w*.18, y=.931;
        k.box('metal',0xbcc7c0,sink,y,z,.48,.025,.36);
        k.plate(0x637b7b,sink,y+.014,z,.39,.265);
        k.box('metal',silver,sink,y+.14,z-.162,.025,.27,.025);
        k.box('metal',silver,sink,y+.267,z-.088,.027,.027,.17);
        k.box('metal',silver,sink,y+.237,z-.014,.025,.064,.025);
        const rack=x+w*.21;
        k.box('wood',0xa28568,rack,y+.031,z,.41,.056,.20);
        for(const offset of [-.12,0,.12]){
          turned(k,'plain',0x9cbdb7,rack+offset,y+.057,z,[[.031,0],[.040,.013],[.040,.150],[.046,.152],[.044,.165],[.033,.164]],8);
          k.box('plain',0xe9e4d0,rack+offset,y+.125,z+.036,.047,.044,.007);
        }
      }
      else {
        k.box('metal',0xb1b1a0,x+w*.22,1.11,z-.13,.54,.36,.37);
        k.box('plain',0x3c6266,x+w*.22-.06,1.12,z+.062,.31,.18,.014);
        const px=x+w*.22-.06, pz=z+.071;
        k.print('scope',[[px-.145,1.037,pz],[px+.145,1.037,pz],[px+.145,1.204,pz],[px-.145,1.204,pz]]);
        k.box('plain',0x394644,x+w*.22+.18,1.14,z+.068,.052,.052,.018);
        k.box('metal',silver,x-w*.25,.972,z+.02,.47,.07,.30);
        k.box('plain',0x677775,x-w*.25,1.009,z+.02,.36,.015,.21);
      }
    });
  }

  function dorm(k) {
    const width=.98, length=2.08;
    // Preserve an entrance vestibule with space to walk around the open door.
    const inward=k.room.entry?.insideZ||-1;
    const gap=Math.min(1.20,Math.max(.14,k.d-2*length-1.82));
    const clearance=(k.d-2*length-gap)/2;
    const shift=inward*Math.max(0,Math.min(1.27-clearance,clearance-.22));
    const room=k.room, cx=(room.x0+room.x1)/2, cz=(room.z0+room.z1)/2;
    const style=Math.floor(Math.abs(room.x0*3+room.z0));
    const quilts=[0x657f8b,0x929b79,0x87829c,0xa57a65];
    const frame=style%2?0x788889:0x676f72;
    for(const end of [-1,1]) for(const side of [-1,1]) {
      const x=side*(k.w/2-.13-width/2), z=shift+end*(length+gap)/2;
      const station=style+(side>0?1:0)+(end>0?2:0);
      const textile=quilts[station%quilts.length];
      const inner=x-side*(width/2-.025);
      const head=z+end*.75, deskZ=z-end*.12, cabinetZ=z+end*.72;
      const deskX=x+side*.12, seatX=x-side*.60;
      k.box('metal',frame,x,1.68,z,width,.10,length);
      k.box('fabric',linen,x,1.795,z,.92,.13,2.02);
      k.box('wood',oak,deskX,.74,deskZ,.65,.055,1.08);
      k.box('wood',darkOak,deskX,.79,cabinetZ,.68,1.54,.55);
      if(k.low) {
        k.box('fabric',textile,x,1.894,z-end*.23,.914,.075,1.45);
        k.box('fabric',0xe1d6c1,x,1.91,head,.67,.10,.34);
        k.box('wood',oak,seatX,.43,deskZ,.35,.05,.34);
        continue;
      }
      // The loft frame is lower than standing headroom, even with its desk pushed in.
      room.solids.push({x:cx+x,z:cz+z,hw:width/2,hd:length/2,fixture:'loftBed'});
      for(const sx of [-1,1]) for(const sz of [-1,1])
        k.box('metal',frame,x+sx*(width/2-.026),1.016,z+sz*(length/2-.026),.052,2.032,.052);
      softTop(k,'fabric',textile,x,1.858,z-end*.22,.928,1.46,.075,.045);
      softTop(k,'fabric',0xe4d9c4,x,1.866,head,.68,.37,.105,.072);
      k.box('fabric',textile,x-side*.453,1.849,z-end*.22,.040,.145,1.40);
      for(const line of [.07,.10])
        k.box('fabric',linen,x,1.935,z+end*(.40-line),.87,.004,.013);
      // The gap in the aisle-side guardrail is directly above the ladder.
      for(const h of [1.985,2.14]){
        k.box('metal',frame,inner,h,z+end*.23,.032,.036,1.56);
        k.box('metal',frame,x,h,z+end*1.01,.91,.036,.036);
      }
      for(const offset of [-.54,.23,.99])
        k.box('metal',frame,inner,1.92,z+end*offset,.034,.47,.034);
      const ladderX=inner-side*.07, ladderZ=z-end*.79;
      for(const offset of [-.20,.20])
        k.box('metal',frame,ladderX,.88,ladderZ+offset,.036,1.76,.037);
      for(let rung=1;rung<=7;rung++)
        k.box('metal',silver,ladderX,rung*.235,ladderZ,.052,.042,.42);
      for(const offset of [-.505,.505])
        k.box('metal',frame,deskX,.37,deskZ+offset,.55,.70,.036);
      const lockerFace=deskX-side*.348;
      k.box('wood',oak,lockerFace,.79,cabinetZ,.024,1.47,.52);
      k.box('metal',silver,lockerFace-side*.029,.94,cabinetZ-end*.17,.038,.15,.022);
      const bookX=deskX+side*.10;
      book(k,bookX,.773,deskZ+end*.20,station%6);
      k.box('wood',oak,deskX+side*.17,1.16,deskZ,.24,.032,.74);
      for(let i=0;i<3;i++){
        const h=.16+.022*((station+i)%3);
        k.box('plain',bookColors[(station+i)%6],bookX+side*.04,1.177+h/2,deskZ+end*(.06+i*.057),.14,h,.047);
      }
      const lampX=deskX+side*.18, lampZ=deskZ-end*.34;
      k.box('plain',0x85958b,lampX,.781,lampZ,.15,.027,.13);
      k.box('metal',steel,lampX,.89,lampZ,.024,.21,.024);
      k.box('plain',0xbbc8b8,lampX-side*.06,1.005,lampZ,.18,.032,.09);
      recordSeat(k,seatX,deskZ,side,side*Math.PI/2);
      k.box('wood',oak,seatX,.432,deskZ,.35,.05,.34);
      for(const sx of [-1,1]) for(const sz of [-1,1])
        k.box('metal',frame,seatX+sx*.125,.205,deskZ+sz*.118,.027,.41,.027);
    }
    k.view(0,-inward*(k.d/2-.52),0,inward*k.d*.24);
  }

  function dining(k) {
    if(/厨房/.test(k.room.name))return sharedKitchen(k);
    if(/咖啡|茶室/.test(k.room.name)) {
      grid(k,k.w-1.02,-k.d/2+.57,k.d/2-1.15,2.70,2.42,4,6,(x,z,sx,sz)=>{
        const diam=Math.min(.96,sx-.66);
        softTop(k,'wood',oak,x,.713,z,diam,diam,.048,diam*.275);
        k.box('metal',steel,x,.362,z,.083,.70,.085);
        k.box('metal',steel,x,.034,z,.38,.045,.38);
        for (const side of [-1,1]) chair(k,x,z+side*(diam*.50+.22),side);
        turned(k,'plain',0xc5c7b3,x+.12,.762,z,[[.034,0],[.044,.079],[.039,.079],[.036,.071]],10);
        turned(k,'plain',0x7c5743,x+.12,.762,z,[[.036,.071],[0,.071]],10);
      });
      return;
    }
    const service=/窗口|取餐|备餐|档口|售饭/.test(k.room.name);
    const counterD=service?Math.min(k.d*.48,2.65):0;
    const southCounter=service && k.room.entry?.insideZ===1;
    if(service) {
      const w=Math.min(Math.max(.52,k.w-1.45),7.3), z=(southCounter?1:-1)*(k.d/2-.61);
      k.box('wood',darkOak,0,.52,z,w,1.00,.82);
      k.box('plain',0xc9c5b7,0,1.05,z,w+.08,.065,.95);
      k.box('metal',silver,0,1.52,z,w*.96,.075,.48);
      for(const side of [-1,1]) k.box('metal',steel,side*w*.45,1.29,z,.036,.47,.036);
      if(!k.low && w>1.45){
        const face=southCounter?-1:1,front=z+face*.206,back=z-face*.29;
        k.face('glass',0xffffff,[[-w*.46,1.155,front],[w*.46,1.155,front],[w*.46,1.485,front],[-w*.46,1.485,front]]);
        const count=Math.max(1,Math.min(3,Math.floor(w/1.6))),panelW=Math.min(1.0,w/count-.20);
        for(let j=0;j<count;j++){
          const px=(j+.5)*w/count-w/2, ph=panelW*.5, py=2.02;
          k.box('metal',steel,px,1.51,back,.038,.91,.038);
          k.box('wood',darkOak,px,py,back,panelW+.035,ph+.035,.055);
          const left=px-face*panelW/2,right=px+face*panelW/2,fz=back+face*.03;
          k.print(j%2||/面/.test(k.room.name)?'noodleMenu':'riceMenu',
            [[left,py-ph/2,fz],[right,py-ph/2,fz],[right,py+ph/2,fz],[left,py+ph/2,fz]]);
        }
      }
      if (!k.low) for(let i=0;i<Math.max(1,Math.floor(w/.70));i++) {
        const n=Math.max(1,Math.floor(w/.70));
        k.box('metal',silver,(i+.5)*w/n-w/2,1.108,z,.44,.055,.33);
      }
    }
    const zMin=-k.d/2+.68+(southCounter?0:counterD), zMax=k.d/2-.68-(southCounter?counterD:0);
    grid(k,k.w-.98,zMin,zMax,2.95,2.72,k.w>22?9:5,k.low?3:6,(x,z,sx,sz,i,j)=>{
      const w=Math.min(1.57,sx-.36);
      table(k,x,z,w,.79,0xd1bc9e);
      for(const s of [-1,1]){
        k.box('wood',0xab906b,x,.475,z+s*.64,w*.89,.063,.31);
        for(const offset of (w>1.35?[-.31,.31]:[0])) recordSeat(k,x+offset,z+s*.64,s);
        for(const side of [-1,1]) k.box('metal',steel,x+side*w*.28,.24,z+s*.64,.058,.44,.17);
      }
      if(!k.low&&(i+j)%3===0) {
        k.box('metal',0x8b9a96,x,.78,z,.25,.018,.14);
        k.box('plain',0xc7b69b,x,.85,z,.15,.13,.074);
      }
      if(!k.low&&(i+j*2)%3===1)lunchSetting(k,x-w*.22,z+.11,i+j);
    });
    if(service){
      const face=southCounter?-1:1, counterZ=(southCounter?1:-1)*(k.d/2-.61);
      k.view(-Math.min(2.65,k.w*.27),counterZ+face*Math.min(3.5,k.d*.63),0,counterZ);
    }else{
      k.view(-Math.min(k.w*.24,5.4),k.d/2-.54,Math.min(.88,k.w*.12),-k.d*.26);
    }
  }

  function sharedKitchen(k) {
    // All worktops run along one side. Leave the full cross-aisle near either gallery door.
    const run=Math.min(5.4,k.d-1.65), x=k.w/2-.49;
    if(run<1.5 || k.w<2.15)return;
    const bays=Math.max(2,Math.round(run/.78)),pitch=run/bays;
    k.box('plain',0x657773,x-.005,.125,0,.56,.24,run-.09);
    k.box('plain',0xd5cfb7,x,.865,0,.72,.065,run+.04);
    for(let j=0;j<bays;j++) {
      const z=-run/2+(j+.5)*pitch;
      k.box('wood',j%2===0?0x9d957a:0xa8a286,x,.505,z,.65,.65,pitch-.023);
      k.box('metal',steel,x-.347,.746,z+.11,.031,.029,.18);
    }
    const sinkZ=-run*.23,hobZ=run*.24;
    k.box('metal',0xb8c4ba,x,.907,sinkZ,.52,.028,.63);
    k.plate(0x647e79,x,.923,sinkZ,.395,.48);
    k.box('metal',silver,x+.225,1.056,sinkZ,.033,.30,.033);
    k.box('metal',silver,x+.135,1.191,sinkZ,.20,.033,.033);
    k.box('metal',silver,x+.045,1.154,sinkZ,.032,.080,.032);
    k.box('plain',0x404a48,x,.914,hobZ,.52,.034,.80);
    for(const offset of [-.18,.18])
      turned(k,'metal',0x798880,x,.933,hobZ+offset,[[.10,0],[.108,.004],[.093,.004],[.092,0]],12);
    k.box('metal',0x9daaa3,x+.063,1.86,hobZ,.57,.14,.93);
    k.box('metal',0xb7bcb1,x+.22,2.09,hobZ,.225,.35,.38);
    k.box('wood',oak,x+.12,1.57,sinkZ,.40,.045,.92);
    for(const offset of [-.22,-.08,.06])turned(k,'plain',0xe4ddcb,x+.10,1.595,sinkZ+offset,[[.035,0],[.041,.083],[.033,.083]],8);
    const noteX=x+.29;
    k.box('wood',darkOak,noteX,1.93,sinkZ,.035,.31,.63);
    k.print('kitchen',[[noteX-.02,1.784,sinkZ-.301],[noteX-.02,1.784,sinkZ+.301],
      [noteX-.02,2.076,sinkZ+.301],[noteX-.02,2.076,sinkZ-.301]]);
    if(k.w>6 && k.d>4.7){
      const island=x-2.29, length=Math.min(2.10,k.d-2.8);
      k.box('wood',0x9c9575,island,.46,0,.73,.83,length-.07);
      k.box('plain',0xd6cdb9,island,.90,0,.90,.07,length);
      k.box('wood',0xa98a64,island,.956,-.29,.31,.025,.39);
      turned(k,'plain',0xb3bbb0,island,.937,.32,[[.080,0],[.125,.068],[.121,.080],[.112,.08],[.083,.023]]);
      if(k.w>9){
        const tx=x-5.17;
        table(k,tx,0,.95,1.46);
        for(const side of [-1,1])chair(k,tx,side*.94,side,0x89947b);
      }
    }
    k.view(Math.max(-k.w/2+.50,x-3.9),k.d/2-.52,x,sinkZ);
  }

  function sofa(k,x,z,w,side) {
    for (const dx of (w>1.48?[-.34,.34]:[0])) recordSeat(k,x+dx,z,side);
    k.box('wood',darkOak,x,.18,z,w*.86,.23,.54);
    k.box('fabric',cloth,x,.40,z,w,.21,.64);
    k.box('fabric',cloth,x,.64,z+side*.27,w,.49,.13);
    for(const s of [-1,1]) k.box('fabric',cloth,x+s*(w/2-.065),.56,z,.13,.25,.62);
  }

  function serviceDesk(k,x,z,w) {
    k.box('wood',oak,x,.49,z,w,.98,.74);
    k.box('plain',0xd5cfbe,x,1.01,z,w+.09,.062,.86);
    k.box('wood',darkOak,x,.15,z+.377,w-.12,.12,.018);
    if (!k.low) {
      for(let sx=-w/2+.25;sx<w/2-.1;sx+=.55)
        k.box('wood',darkOak,x+sx,.58,z+.38,.018,.67,.016);
      monitor(k,x+.08,1.05,z-.09);
    }
  }

  function publicRoom(k) {
    if (AG.Gallery.exhibit(k)) return;
    const r=k.room, front=-k.d/2+.6;
    const service=r.kind==='service'||/借阅大厅|服务|借还|接待/.test(r.name);
    const library=/书|借阅|阅览/.test(r.name);
    if(service) {
      const side=r.entry?.insideZ===1 ? 1 : -1;
      serviceDesk(k,Math.min(.18,k.w*.04),side*(k.d/2-.60),Math.min(4.5,Math.max(.54,k.w-1.45)));
    } else {
      const w=Math.min(1.70,k.w-.95);
      k.box('wood',darkOak,0,.39,front+.67,w,.74,.71);
      k.box('wood',oak,0,.79,front+.67,w+.06,.075,.80);
      if(!k.low) {
        openBook(k,-w*.21,.835,front+.68); book(k,w*.22,.832,front+.64,2);
      }
    }
    if(k.d>6.5){
      if(library) {
        grid(k,k.w-1.12,front+2.70,k.d/2-1.15,3.25,3.18,3,k.low?2:5,(x,z,dx,sz,i,j)=>{
          if(/展/.test(r.name)&&(i+j)%2===0) {
            const w=Math.min(1.75,dx-.30);
            k.box('wood',darkOak,x,.35,z,w*.85,.70,.64);
            k.box('wood',oak,x,.73,z,w,.065,.83);
            if (!k.low) {openBook(k,x-.25,.77,z);book(k,x+.24,.77,z+.12,1);}
          } else readingTable(k,x,z,Math.min(2.12,dx-.40),i+j);
        });
      } else {
        const w=Math.min(1.72,k.w*.60);
        for(const z of [-.11*k.d,.20*k.d]){
          sofa(k,0,z,w,-1);
          if (!k.low) table(k,0,z+.83,w*.61,.42,oak,.36);
        }
      }
    }
    if(k.d>7&&k.w>4) k.view(-k.w/2+.65,front+Math.min(k.d*.32,4.4),.04*k.w,front+1);
  }

  function meeting(k) {
    const w=Math.min(k.w-1.55,Math.max(1.4,k.w*.65),5.3), d=Math.min(k.d*.32,1.28);
    table(k,0,0,w,d);
    const count=Math.max(1,Math.floor(w/.85));
    for(let i=0;i<count;i++) for(const side of [-1,1]){
      const x=(i+.5)*w/count-w/2;
      chair(k,x,(d/2+.32)*side,side);
      if(!k.low&&side>0&&i%2===0) book(k,x,.765,d*.18,i);
    }
  }

  function auditorium(k) {
    const front=-k.d/2+.52, w=Math.min(5.80,k.w*.72);
    k.box('wood',darkOak,0,.16,front+.69,w,.27,1.32);
    k.box('plain',0xd9d7cd,0,1.73,front,Math.min(w,3.6),1.23,.07);
    grid(k,k.w-1.1,front+2.02,k.d/2-1.1,.91,1.06,9,k.low?3:7,(x,z)=>{
      if(k.w>5&&Math.abs(x)<.40)return;
      const ox=x+Math.sign(x)*.07;
      k.box('metal',steel,ox,.24,z,.085,.45,.28);
      k.box('fabric',0x8e6256,ox,.45,z,.51,.13,.44);
      k.box('wood',darkOak,ox,.69,z+.20,.49,.52,.06);
      if (!k.low) k.box('fabric',0x94695c,ox,.68,z+.164,.45,.44,.042);
    });
    k.view(-k.w*.30,k.d/2-.40,0,front+.32);
  }

  function sport(k) {
    if(/乒乓/.test(k.room.name))return tableTennis(k);
    if(/排练|击剑/.test(k.room.name))return practiceStudio(k);
    const w=Math.min(14.0,k.w-1.15), d=Math.min(23.0,k.d-1.1);
    if (w<2 || d<3.0 || /健身|器械|训练室/.test(k.room.name)) {
      grid(k,k.w-.9,-k.d/2+.6,k.d/2-.9,2.45,2.9,4,4,(x,z)=>{
        k.box('metal',steel,x,.22,z,.83,.32,1.68);
        k.box('plain',0x465854,x,.40,z,.66,.04,1.51);
        k.box('metal',silver,x,.77,z-.60,.12,.86,.08);
        k.box('plain',0x637473,x,1.19,z-.57,.72,.19,.19);
      });
      return;
    }
    if(/看台/.test(k.room.name)) {
      const rows=Math.min(4,Math.floor(d/.98));
      for (let i=0;i<rows;i++) {
        const z=-d*.5+.70+i*.95, h=.20+i*.24;
        k.box('plain',0xacaba0,0,h*.5,z,w,h,.93);
        k.box('wood',oak,0,h+.045,z,w,.079,.39);
      }
      return;
    }
    const badminton=/羽毛|排球/.test(k.room.name), fw=badminton?Math.min(6.1,w):w,fd=badminton?Math.min(13.40,d):d;
    k.plate(badminton?0x698572:0xb8956f,0,.005,0,fw,fd);
    for(const side of [-1,1]){
      k.plate(0xf2ede1,side*(fw/2-.08),.014,0,.065,fd-.10);
      k.plate(0xf2ede1,0,.014,side*(fd/2-.10),fw-.10,.065);
    }
    if(badminton) {
      k.plate(0xf2ede1,0,.014,0,.055,fd-.30);
      for(const side of [-1,1]) {
        k.plate(0xf2ede1,0,.014,side*Math.min(fd*.19,1.98),fw-.14,.055);
        k.box('metal',steel,side*(fw/2-.1),.76,0,.068,1.50,.068);
      }
      k.box('fabric',0xdddcca,0,1.5,0,fw-.16,.055,.035);
      if(!k.low) {
        for(let x=-fw/2+.24;x<fw/2-.12;x+=.20) k.box('metal',0x65716c,x,1.26,0,.013,.44,.013);
        for(let h=1.08;h<1.49;h+=.15)k.box('metal',0x65716c,0,h,0,fw-.22,.011,.013);
      }
    } else {
      k.plate(0xf2ede1,0,.014,0,fw-.16,.066);
      for(const side of [-1,1]){
        const z=side*(fd/2-.70);
        k.box('metal',steel,0,1.34,z,.10,2.68,.10);
        k.box('plain',0xdacfc0,0,2.68,z-side*.30,1.28,.67,.065);
        const rz=z-side*.56, rad=.17;
        for(let i=0;i<10;i++){
          const a=2*Math.PI*i/10, b=2*Math.PI*(i+1)/10;
          k.face('metal',0xa95d41,[[rad*Math.cos(a),2.46,rz+rad*Math.sin(a)],[rad*Math.cos(b),2.46,rz+rad*Math.sin(b)],[rad*Math.cos(b),2.49,rz+rad*Math.sin(b)],[rad*Math.cos(a),2.49,rz+rad*Math.sin(a)]]);
        }
      }
    }
  }

  function tableTennis(k) {
    const width=1.525,length=2.74;
    if(k.w<width+1.5 || k.d<length+1.7)return;
    grid(k,k.w-1.35,-k.d/2+.90,k.d/2-.90,4.0,5.6,3,3,(x,z)=>{
      k.box('plain',0x386d77,x,.735,z,width,.055,length);
      k.box('metal',0x394d53,x,.685,z,width-.035,.065,length-.035);
      for(const side of [-1,1]) {
        k.plate(0xe6e4d3,x+side*(width-.022)/2,.765,z,.019,length);
        k.plate(0xe6e4d3,x,.765,z+side*(length-.022)/2,width,.019);
        k.box('metal',steel,x,.29,z+side*.88,width*.75,.037,.048);
        for(const ex of [-1,1]) {
          k.box('metal',0x667779,x+ex*width*.35,.35,z+side*.88,.046,.66,.054);
          k.box('plain',0x414b48,x+ex*width*.35,.046,z+side*.88,.073,.055,.078);
        }
        k.box('metal',steel,x+side*(width/2+.065),.803,z,.028,.26,.030);
      }
      k.plate(0xe6e4d3,x,.765,z,.012,length);
      // A fine two-sided woven plane and bright edge tape read as a net at eye level.
      const half=width/2+.069,bottom=.770,top=.918;
      const net=[[x-half,bottom,z],[x+half,bottom,z],[x+half,top,z],[x-half,top,z]];
      k.face('fabric',0x637a77,net);k.face('fabric',0x637a77,net.slice().reverse());
      k.box('fabric',0xe0decd,x,top,z,2*half,.014,.010);
      softTop(k,'plain',0x96554b,x+width*.20,.767,z+length*.28,.135,.159,.012,.055);
      k.box('wood',oak,x+width*.20,.775,z+length*.28+.106,.032,.016,.105);
      turned(k,'plain',0xece9dc,x+width*.32,.766,z+length*.22,[[.005,0],[.018,.013],[.020,.023],[.016,.032],[.004,.04]],8);
    });
    k.view(-k.w/2+.55,k.d/2-.48,0,-k.d*.15);
  }

  function practiceStudio(k) {
    const dance=k.room.name.includes('排练'), w=k.w-1.2,d=k.d-1.25;
    if(w<1 || d<2)return;
    if(!dance){
      const lanes=Math.max(1,Math.min(4,Math.floor(w/2.5))), pitch=w/lanes;
      for(let n=0;n<lanes;n++){
        const center=(n+.5)*pitch-w/2,strip=Math.min(1.48,pitch*.75);
        k.plate(0x94a19a,center,.008,0,strip,d);
        for(const offset of [0,-.18,.18,-.42,.42])
          k.plate(offset===0?0xf4e4ca:0xd8d2b4,center,.014,offset*d,strip,.038);
      }
    }else{
      const wall=k.w/2-.14,length=k.d-1.8;
      if(length<1.1)return;
      k.box('metal',0x617074,wall,1.56,0,.055,1.35,length);
      const panels=Math.max(1,Math.round(length/1.05));
      for(let j=0;j<panels;j++) k.box('metal',0xa5bcb8,wall-.038,1.56,
        -length/2+(j+.5)*length/panels,.030,1.29,length/panels-.022);
      k.box('wood',oak,wall-.18,1.025,0,.054,.054,length-.13);
      for(let z=-length/2+.3;z<length/2;z+=1.8)k.box('metal',steel,wall-.086,.999,z,.155,.046,.045);
    }
    k.view(-k.w*.28,k.d/2-.47,k.w*.18,-k.d*.23);
  }

  function trackEquipment(k) {
    const steel=0x687b79, enamel=0xc6d2cc, z=-k.d/2+.67;
    const span=Math.min(2.35,k.w*.40), x=-k.w/2+span/2+.36;
    // Stacked training hurdles: weighted feet, two uprights and a striped crossbar.
    for(let row=0;row<3;row++){
      const zz=z+row*.29, h=.86+row*.085;
      for(const sign of [-1,1]){
        const xx=x+sign*(span/2-.09);
        k.box('metal',steel,xx,.095,zz+.16,.11,.18,.56);
        k.box('metal',enamel,xx,h/2,zz,.065,h,.075);
      }
      k.box('wood',0xd3b58b,x,h,zz,span,.105,.085);
      if(!k.low)for(const t of [-.30,.30])k.box('plain',0xa85845,x+t*span,h,zz+.046,.18,.10,.012);
    }
    const rackX=k.w/2-1.2;
    for(const h of [.19,.88,1.51])k.box('wood',0xac8d64,rackX,h,z,1.78,.07,.70);
    for(const side of [-1,1])for(const end of [-1,1])
      k.box('metal',steel,rackX+side*.87,.80,z+end*.32,.05,1.60,.05);
    // Relay batons lie in shallow trays so their round ends remain visible.
    const colors=[0x9b5949,0x638c91,0xccab63];
    for(let i=0;i<6;i++){
      const xx=rackX-.63+i*.25;
      k.box('metal',colors[i%3],xx,.955,z,.075,.07,.37);
      k.box('plain',0x464e4a,xx,.955,z+.187,.048,.042,.008);
    }
    for(const xx of [rackX-.43,rackX+.38]){
      k.box('plain',0x655247,xx,.245,z,.32,.055,.32);
      for(let side=0;side<8;side++) {
        const a=side*Math.PI/4,b=a+Math.PI/4;
        const v=(angle,h,r)=>[xx+Math.cos(angle)*r,h,z+Math.sin(angle)*r];
        k.face('plain',0xb56c48,[v(a,.27,.15),v(a,.57,.032),v(b,.57,.032),v(b,.27,.15)]);
      }
    }
    if(k.w>6){
      const wall=-k.d/2+.37;
      for(const sign of [-1,1]){
        k.box('metal',steel,sign, .90,wall,.05,1.78,.05);
        k.box('metal',steel,sign,.07,wall+.09,.13,.12,.45);
      }
      k.box('wood',0xb9a383,0,1.78,wall,2.12,.15,.12);
      for(const [i,col] of colors.entries()){
        const bx=(i-1)*.66;
        k.box('metal',steel,bx,1.79,wall+.13,.05,.065,.23);
        k.box('wood',0xb19b78,bx,1.65,wall+.19,.35,.045,.03);
        const front=wall+.24;
        const shirt=(dx,h,dz=0)=>[bx+dx,h,front+dz];
        k.face('fabric',col,[shirt(-.20,.98,.025),shirt(.20,.98,.025),shirt(.16,1.52),shirt(-.16,1.52)]);
        for(const side of [-1,1]){
          const strap=[shirt(side*.16,1.52),shirt(side*.20,1.47),shirt(side*.14,1.70),shirt(side*.078,1.70)];
          k.face('fabric',col,side===1?strap:strap.reverse());
        }
        k.face('fabric',0xe6ddc4,[shirt(-.117,1.23,.028),shirt(.117,1.23,.028),shirt(.117,1.38,.028),shirt(-.117,1.38,.028)]);
      }
    }
    k.view(-k.w/2+.52,k.d/2-.42,-k.w*.09,z);
  }

  function studentStage(k) {
    const z=-k.d/2+.60, width=Math.min(8.2,k.w-1.6);
    k.box('wood',darkOak,0,.19,z+1.23,width,.38,2.46);
    k.box('wood',oak,0,.404,z+1.23,width+.04,.047,2.46);
    k.box('plain',0x394549,0,2.30,z,width-.22,3.75,.13);
    k.box('fabric',0xb9ada0,0,2.18,z+.084,width*.63,2.39,.04);
    for(const sign of [-1,1]){
      const x=sign*width*.404, span=width*.18;
      k.box('fabric',0x7f3e3e,x,2.25,z+.22,span,3.63,.14);
      if(!k.low)for(let i=0;i<9;i++){
        const left=x+(i/9-.5)*span,right=left+span/9,mid=(left+right)/2;
        for(const [a,b,za,zb] of [[left,mid,.293,.400],[mid,right,.400,.293]]){
          k.face('fabric',0x994e4b,[[a,.435,z+za],[b,.435,z+zb],[b,4.067,z+zb],[a,4.067,z+za]]);
        }
      }
    }
    const rows=Math.min(5,Math.floor((k.d-5.6)/1.36)),perSide=Math.min(3,Math.floor((k.w-3.4)/1.65));
    for(let row=0;row<rows;row++)for(let i=0;i<perSide;i++)for(const sign of [-1,1]){
      const x=sign*(1.01+i*.86),sz=z+4.55+row*1.36;
      if(k.low)k.box('plain',0x86796d,x,.43,sz,.46,.16,.42);
      else chair(k,x,sz,1,i%2?0x837967:0x706957);
    }
    k.view(0,Math.min(z+5.9,k.d/2-.75),0,z+.2);
  }

  function studentExhibition(k) {
    const wallX=-k.w/2+.29, mount=wallX+.066, spacing=Math.min(3.15,(k.d-2.9)/3);
    for(const [i,art] of campusPrints.entries()){
      const z=(i-1)*spacing;
      k.box('wood',darkOak,wallX,1.48,z,.088,.98,1.70);
      k.box('plain',0xf2e9d9,mount-.013,1.48,z,.022,.90,1.62);
      if(!k.low){
        k.print(art[0],[[mount,1.145,z+.676],[mount,1.145,z-.676],
          [mount,1.821,z-.676],[mount,1.821,z+.676]]);
        k.box('plain',paper,mount,.884,z+.66,.018,.095,.25);
      }
    }
    const seatX=Math.min(k.w*.23,2.4);
    k.box('wood',oak,seatX,.46,0,.60,.095,2.64);
    for(const z of [-.92,.92]) k.box('metal',steel,seatX,.213,z,.48,.42,.10);
    k.view(seatX-.75,2.1,wallX,0);
  }

  function clubWorkshop(k){
    const x=-k.w*.18, span=Math.min(k.w*.54,2.45);
    for(const z of [-k.d*.20,k.d*.13]){
      table(k,x,z,span,1.08);
      for(const sign of [-1,1])for(const side of [-1,1]){
        const sx=x+sign*span*.26,sz=z+side*.84;
        if(k.low)k.box('plain',cloth,sx,.46,sz,.44,.10,.42);
        else chair(k,sx,sz,side);
      }
      if(!k.low){
        k.box('plain',0x5b8377,x,.769,z,.80,.012,.49);
        for(let j=0;j<6;j++)k.box('plain',0x80a295,x-.30+j*.12,.776,z,.006,.002,.39);
        for(let j=0;j<4;j++)k.box('plain',0x80a295,x,.776,z-.15+j*.10,.70,.002,.006);
        k.box('wood',0xbc955b,x+.18,.784,z,.49,.013,.044);
        turned(k,'plain',0xa4765c,x-span*.37,.762,z+.18,[[.067,0],[.082,.14],[.071,.14],[.065,.04]],9);
        for(let p=0;p<3;p++)k.box('wood',bookColors[p],x-span*.37-.035+p*.03,.915,z+.18,.014,.16,.014);
      }
    }
    const boardX=-k.w/2+.145, boardZ=k.d*.05;
    k.box('wood',darkOak,boardX,1.63,boardZ,.078,1.14,2.48);
    k.box('fabric',0xb49a79,boardX+.045,1.63,boardZ,.024,1.065,2.405);
    if(!k.low){
      for(const [i,art] of campusPrints.entries()){
        const z=boardZ+(i-1)*.72,h=1.64+(i%2)*.09,faceX=boardX+.063;
        k.box('plain',paper,faceX,h,z,.013,.46,.64);
        k.print(art[0],[[faceX+.009,h-.135,z+.27],[faceX+.009,h-.135,z-.27],
          [faceX+.009,h+.135,z-.27],[faceX+.009,h+.135,z+.27]]);
        k.box('metal',0x8c534e,faceX+.021,h+.197,z,.018,.033,.034);
      }
    }
    k.view(k.w*.22,k.d*.29,x,-k.d*.11);
  }

  function stageWardrobe(k) {
    const x=-k.w*.20,z=-k.d*.23, span=Math.min(2.42,k.w*.51), dark=0x50595a;
    for(const sign of [-1,1]){
      const xx=x+sign*span/2;
      k.box('metal',steel,xx,.93,z,.055,1.82,.055);
      k.box('metal',dark,xx,.08,z,.12,.11,.71);
    }
    k.box('metal',silver,x,1.82,z,span+.07,.052,.052);
    for(let i=0;i<4;i++){
      const xx=x+(i-1.5)*span*.233,tone=[0x975b4d,0x5f747a,0xc0ab83,0x78806a][i];
      if(!k.low)k.box('metal',silver,xx,1.74,z,.023,.14,.023);
      k.box('wood',oak,xx,1.622,z,.31,.045,.055);
      const hem=[.76,.96,.73,.88][i], point=(u,h,front)=>[xx+u,h,z+front];
      for(const side of [-1,1]){
        const quad=(a,b,c,d)=>k.face('fabric',tone,side===1?[a,b,c,d]:[d,c,b,a]);
        const p=(u,h,v)=>point(u,h,side*v);
        quad(p(-.17,hem,.085),p(.17,hem,.085),p(.151,1.39,.07),p(-.151,1.39,.07));
        quad(p(-.151,1.39,.07),p(.151,1.39,.07),p(.165,1.591,.04),p(-.165,1.591,.04));
        for(const hand of [-1,1]){
          const sleeve=[p(hand*.151,1.39,.07),p(hand*.165,1.591,.04),
            p(hand*.24,1.51,.04),p(hand*.256,i%2?1.36:1.13,.085)];
          if(hand===1)sleeve.reverse();quad(...sleeve);
        }
        if(!k.low){
          quad(p(-.158,1.588,.041),p(.158,1.588,.041),p(.080,1.641,.04),p(-.080,1.641,.04));
          const collar=[p(-.080,1.641,.043),p(.080,1.641,.043),p(.023,1.58,.049),p(-.023,1.58,.049)];
          k.face('fabric',0x514d49,side===1?collar.reverse():collar);
        }
      }
    }
    const cx=k.w*.19,cz=-k.d*.08;
    k.box('plain',dark,cx,.35,cz,1.02,.57,.55);
    k.box('metal',silver,cx,.49,cz,1.033,.035,.564);
    for(const sx of [-.42,.42])for(const sz of [-.19,.19])k.box('metal',dark,cx+sx,.055,cz+sz,.085,.11,.08);
    k.view(0,z+3.8,x,z);
  }

  const activityRooms={'多功能厅':studentStage,'社团活动室':clubWorkshop,'展厅':studentExhibition,'后台':stageWardrobe};

  function clinicRoom(k){
    const x=k.w/2-.65, z=(k.room.entry?.insideZ||-1)*Math.min(.15*k.d,1.12);
    const length=Math.min(1.92,k.d-.95);
    k.box('metal',silver,x,.46,z,.58,.49,length*.70);
    k.box('fabric',0x86aba0,x,.77,z,.71,.15,length);
    softTop(k,'fabric',0xe3e6db,x,.84,z-length*.32,.57,length*.25,.095,.072);
    if(!k.low && k.w>2.7){
      const nearX=x-.54, wheelZ=z+length*.29;
      turned(k,'metal',silver,nearX,0,wheelZ,[[.158,.04],[.048,.055],[.030,.075],[.029,.44]],10);
      softTop(k,'fabric',0x769993,nearX,.42,wheelZ,.34,.34,.066,.115);
      if(k.w>4.25){
        const cartX=x-1.24,cartZ=z-length*.3;
        k.box('metal',silver,cartX,.72,cartZ,.47,.045,.38);
        k.box('metal',silver,cartX,.27,cartZ,.42,.035,.33);
        for(const dx of [-.18,.18])for(const dz of [-.14,.14])k.box('metal',steel,cartX+dx,.38,cartZ+dz,.023,.68,.023);
        k.box('plain',0xdfded3,cartX,.795,cartZ,.27,.080,.17);
      }
    }
    const sign=k.room.entry?.insideZ||-1;
    k.view(Math.max(-k.w/2+.43,x-2.25),z-sign*Math.min(k.d*.29,2.2),x,z);
  }

  function residenceSuite(k) {
    const sign=k.room.entry?.insideZ||-1, width=1.12, length=2.06;
    const x=k.w/2-.22-width/2, z=sign*(k.d/2-.26-length/2);
    k.box('wood',darkOak,x,.25,z,width,.43,length);
    k.box('fabric',linen,x,.545,z,width-.032,.16,length-.022);
    softTop(k,'fabric',0x859b93,x,.62,z-sign*.26,width-.019,1.48,.09,.055);
    softTop(k,'fabric',0xe0d6bf,x,.628,z+sign*.73,.76,.39,.11,.075);
    k.box('wood',oak,x,.54,z+sign*(length/2-.023),width+.035,.95,.066);
    const cabinetX=-k.w/2+.45, cabinetZ=-sign*(k.d/2-1.14);
    k.box('wood',darkOak,cabinetX,.98,cabinetZ,.63,1.93,1.24);
    for(const leaf of [-1,1]){
      k.box('wood',oak,cabinetX+.329,.98,cabinetZ+leaf*.302,.025,1.86,.59);
      if(!k.low)k.box('metal',silver,cabinetX+.37,.98,cabinetZ+leaf*.055,.047,.17,.024);
    }
    const nightX=x-width/2-.32, nightZ=z+sign*.75;
    k.box('wood',oak,nightX,.236,nightZ,.52,.45,.46);
    const deskX=-k.w/2+.80, deskZ=sign*k.d*.21;
    table(k,deskX,deskZ,1.12,.63);
    chair(k,deskX,deskZ-sign*.59,-sign);
    if(!k.low){
      openBook(k,deskX+.17,.77,deskZ);
      k.box('metal',steel,nightX,.485,nightZ,.16,.035,.16);
      k.box('metal',silver,nightX,.626,nightZ,.034,.25,.034);
      turned(k,'fabric',0xd8caaa,nightX,.733,nightZ,[[.17,0],[.12,.17],[0,.17]],12);
      const benchX=k.w/2-.32, benchZ=-sign*(k.d/2-1.52);
      k.box('wood',darkOak,benchX,.21,benchZ,.38,.39,1.05);
      k.box('fabric',0x85978c,benchX,.429,benchZ,.40,.054,1.08);
      k.box('wood',oak,k.w/2-.13,1.57,benchZ,.039,.105,.88);
      for(const offset of [-.29,0,.29])
        k.box('metal',steel,k.w/2-.176,1.57,benchZ+offset,.086,.032,.042);
    }
    k.view(0,-sign*(k.d/2-.52),0,z);
  }

  function planningModel(k){
    const side=k.room.entry?.insideZ||-1;
    const z=side*(k.d/2-.82), w=Math.min(2.9,k.w-.85);
    table(k,0,z,w,.98,0x9d8a6a,.78);
    k.box('plain',0xb0bda3,0,.806,z,w-.08,.044,.87);
    k.plate(0x789898,-w*.11,.834,z,.065,.86);
    k.plate(0xbbb7a4,0,.836,z+.07,w-.12,.050);
    const layout=[[-.33,-.18,.19,.13,.145],[-.32,.23,.15,.10,.155],[.06,-.18,.17,.16,.19],
      [.29,-.18,.16,.17,.19],[.17,.24,.22,.14,.10]];
    for(const [dx,dz,width,depth,h]of layout)k.box('plain',0xe5dfc8,dx*w,.835+h/2,z+dz,width*w,h,depth);
    k.view(-Math.min(k.w*.19,1.34),z-side*Math.min(k.d-1.32,2.75),0,z);
  }

  function controlDesk(k){
    // The middle teaching wing has doors in both end walls. Keep its consoles
    // and display bank on the unbroken side partition.
    const x=k.w/2-.18, width=Math.min(k.d-1.56,4.2);
    const screens=Math.max(1,Math.floor(width/.88)), pitch=width/screens;
    for(let i=0;i<screens;i++){
      const z=(i+.5)*pitch-width/2;
      k.box('metal',steel,x,1.60,z,.085,.74,pitch-.025);
      const surface=x-.047, dz=(pitch-.075)/2;
      k.print(i%2?'generation':'loadCurve',[[surface,1.26,z-dz],[surface,1.26,z+dz],[surface,1.94,z+dz],[surface,1.94,z-dz]]);
    }
    const deskX=x-.38;
    table(k,deskX,0,.62,width-.12,0xaebbb3);
    for(let i=0;i<screens;i++){
      const z=(i+.5)*pitch-width/2;
      k.box('metal',0x536268,deskX,.799,z,.14,.033,.38);
      if(k.w>3.85){
        const seatX=deskX-.66;
        k.box('metal',steel,seatX,.23,z,.10,.41,.11);
        k.box('metal',steel,seatX,.06,z,.44,.045,.40);
        k.box('fabric',cloth,seatX,.45,z,.42,.085,.43);
        k.box('fabric',cloth,seatX-.19,.70,z,.07,.45,.42);
        if(!k.low)(k.room.seats||(k.room.seats=[])).push({x:(k.room.x0+k.room.x1)/2+seatX,z:(k.room.z0+k.room.z1)/2+z,yaw:Math.PI/2});
      }
    }
    k.view(-k.w/2+.43,-Math.min(k.d*.20,1.8),x,0);
  }

  function quietConsultation(k){
    const sign=k.room.entry?.insideZ||-1, z=sign*(k.d/2-.63);
    const w=Math.min(1.42,k.w-.90);
    sofa(k,0,z,w,sign);
    if(k.d>3.8){
      table(k,0,z-sign*.80,Math.min(w*.80,.90),.39,oak,.38);
      if(k.w>3.5)chair(k,w*.62,z-sign*1.28,-sign,0x88938c);
    }
    k.view(-k.w*.22,-sign*(k.d/2-.45),0,z);
  }

  function serviceKiosk(k){
    const x=k.w/2-.46, span=k.d-1.50, count=Math.max(1,Math.min(4,Math.floor(span/.96)));
    for(let i=0;i<count;i++){
      const z=(i-(count-1)/2)*.94;
      k.box('metal',0x70827d,x,.065,z,.62,.12,.76);
      k.box('metal',0xccd7ce,x,.63,z,.49,1.03,.64);
      k.box('metal',0xa6bcb1,x+.07,1.38,z,.32,.57,.64);
      k.box('plain',0x3d5156,x-.101,1.44,z,.032,.35,.48);
      if(k.low)continue;
      const px=x-.118;
      k.print('screen',[[px,1.29,z-.22],[px,1.29,z+.22],[px,1.59,z+.22],[px,1.59,z-.22]]);
      k.box('plain',0x455955,x-.25,.86,z,.019,.055,.35);
      k.box('metal',0x869990,x-.29,.79,z,.12,.030,.38);
    }
    k.view(-k.w/2+.42,-k.d*.12,x,0);
  }

  function recordingRoom(k){
    const sign=k.room.entry?.insideZ||-1;
    const deskZ=sign*(k.d/2-.89),w=Math.min(2.35,k.w-.89);
    table(k,0,deskZ,w,.74);
    monitor(k,0,.77,deskZ-.15);
    if(k.d>3.8)chair(k,0,deskZ-sign*.66,-sign);
    if(k.w>=3.0 && k.d>3.8){
      const x=k.w/2-.62,z=-sign*k.d*.14;
      for(let i=0;i<3;i++){
        const a=i*2*Math.PI/3,bx=x+Math.cos(a)*.31,bz=z+Math.sin(a)*.31;
        k.face('metal',0x586469,[[bx-.027,.04,bz],[bx+.027,.04,bz],[x+.02,1.16,z],[x-.02,1.16,z]]);
        k.face('metal',0x59666a,[[bx,.04,bz+.027],[bx,.04,bz-.027],[x,1.16,z-.02],[x,1.16,z+.02]]);
      }
      k.box('metal',steel,x,1.17,z,.15,.12,.19);
      k.box('plain',0x384347,x,1.33,z,.25,.23,.34);
      k.box('plain',0x243239,x,1.34,z+sign*.205,.18,.17,.13);
      k.box('glass',0x71888a,x,1.34,z+sign*.275,.12,.11,.013);
      if(!k.low)k.room.solids.push({x:(k.room.x0+k.room.x1)/2+x,z:(k.room.z0+k.room.z1)/2+z,hw:.28,hd:.28});
    }
    k.view(-k.w*.31,-sign*(k.d/2-.48),0,deskZ);
  }

  function parcelCounter(k){
    const sign=k.room.entry?.insideZ||-1, z=sign*(k.d/2-.78),w=Math.min(2.5,k.w-.75);
    table(k,0,z,w,.72,oak,.89);
    k.box('metal',silver,-w*.23,.927,z,.36,.065,.29);
    k.box('plain',0xa78a68,-w*.23,1.06,z,.29,.20,.21);
    k.box('plain',0xc2ad89,-w*.23,1.164,z,.060,.008,.22);
    k.box('plain',0x586b68,w*.24,.985,z,.29,.18,.25);
    k.box('plain',paper,w*.24,.926,z+.175,.12,.012,.16);
    k.view(-k.w*.22,-sign*(k.d/2-.46),0,z);
  }

  function draw(mb,room,y,low,code,privacyDoors) {
    const k=kit(mb,room,y,low);
    k.view(-k.w*.30,k.d/2-.42,0,-Math.min(k.d*.20,2.7));
    if (k.w<1.45 || k.d<2.45) return;
    if(code==='C11' && /门诊|处置|观察|理疗/.test(room.name))return clinicRoom(k);
    if(room.kind==='dorm')return /教师|外教|教工/.test(room.name)?residenceSuite(k):dorm(k);
    if(/自助服务区|自助借还/.test(room.name))return serviceKiosk(k);
    if(code==='EXP2' && room.name.includes('寄件'))return parcelCounter(k);
    if(/录播室|录播教室/.test(room.name))return recordingRoom(k);
    if(code==='E1' && room.name.includes('规划展陈'))return planningModel(k);
    if(/能源管理平台|能源监控中心/.test(room.name))return controlDesk(k);
    if(/心理咨询|辅导员工作室/.test(room.name))return quietConsultation(k);
    if(code==='B4' && activityRooms[room.name])return activityRooms[room.name](k);
    if (room.name==='田径器材借用室') return trackEquipment(k);
    if(/后厨|备餐 · 洗碗间/.test(room.name))return sharedKitchen(k);
    if (AG.Gallery.utilityRoom(k,privacyDoors) || (low && AG.Gallery.exhibit(k))) return;
    if (low) return summary(k);
    switch(room.kind) {
      case 'shelf': return library(k);
      case 'study': return study(k);
      case 'lab': return lab(k);
      case 'class': return lesson(k);
      case 'canteen': case 'dinehall': return dining(k);
      case 'meeting': return meeting(k);
      case 'gym': return sport(k);
      case 'hall': case 'service': return publicRoom(k);
      case 'store': return library(k,true);
      case 'aud': return auditorium(k);
      default: return lesson(k,true);
    }
  }

  // The exploded building is viewed from tens of metres away. Keep the furniture
  // footprint and colour on each storey without duplicating its close-up geometry.
  function summary(k) {
    const kind=k.room.kind;
    if(kind==='shelf'||kind==='store') {
      grid(k,k.w-.98,-k.d/2+.54,k.d/2-.6,3.0,2.65,3,4,(x,z,sx)=>{
        const w=Math.min(2.60,sx-.29);
        k.box('plain',kind==='shelf'?0x807862:0x968b76,x,.77,z,w,1.37,.48);
        k.box('plain',oak,x,1.49,z,w+.06,.07,.55);
      });
    } else if(kind==='gym') {
      const w=k.w-.85,d=k.d-1;
      k.plate(0xac987d,0,.009,0,w,d);
      k.plate(0xe8e4d4,0,.018,0,w,.07);
    } else if(kind==='hall'||kind==='service') {
      serviceDesk(k,0,-k.d*.25,Math.min(4.4,k.w-.86));
      k.box('plain',cloth,0,.38,k.d*.19,Math.min(1.92,k.w-.82),.60,.56);
    } else {
      const labRoom=kind==='lab', diningRoom=kind==='canteen'||kind==='dinehall';
      grid(k,k.w-.95,-k.d/2+.44,k.d/2-.75,2.15,2.02,4,4,(x,z,sx)=>{
        const w=Math.min(labRoom?2.17:1.34,sx-.28);
        k.box('plain',labRoom?0x697675:oak,x,.76,z,w,.07,labRoom?.80:.61);
        k.box('plain',labRoom?0x9ba6a0:steel,x,.38,z,w*.55,.72,.27);
        k.box('plain',diningRoom?darkOak:cloth,x,.42,z+.58,.42,.39,.40);
      });
    }
  }

  AG.Furnishings = {draw, bookTexture, boardTexture, printTexture};
})(window.AG);

