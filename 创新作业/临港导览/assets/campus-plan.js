/* Offline, north-up campus map. Map units express relative positions, not surveyed distances. */
(() => {
  'use strict';
  CampusLighting.paint(CampusLighting.clock.hour);
  document.getElementById('btnNight').addEventListener('click',()=>{
    CampusLighting.toggle(CampusLighting.clock.hour,CampusLighting.clock.auto);
  });
  const svg = document.querySelector('#map');
  const places = document.querySelector('#places');
  const stage = svg.parentElement;
  const full = { x: 455, y: 320, width: 920, height: 626 };
  const colors = { academic: '教学科研', housing: '学生公寓', service: '公共服务', sport: '体育场地', gate: '校门' };
  const svgNS = 'http://www.w3.org/2000/svg';
  function add(tag, attrs, parent = svg, text = '') {
    const element = document.createElementNS(svgNS, tag);
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
    if (text) element.textContent = text;
    parent.append(element);
    return element;
  }
  const path = (d, attrs, parent = svg) => add('path', { d, ...attrs }, parent);
  const label = (x, y, content, css, parent = svg, attrs = {}) => add('text', { x, y, class: css, ...attrs }, parent, content);
  const boundaries = 'M252 74 L822 74 Q833 74 833 90 L833 516 Q833 528 822 528 H235 Q218 528 214 545 L198 622 H15Z';
  const mainRoads = [
    'M252 61 H859', 'M850 28 V640', 'M232 533 H858',
    'M252 61 L4 623', 'M226 531 L208 630', 'M5 630 H855'
  ];
  const walks = [
    'M237 344 H565', 'M273 300 H293 M356 300 H359 M415 304 H443 M511 304 H850', 'M415 262 H565 L582 269 H723', 'M359 177 H582 Q605 177 638 190 L674 208 H796',
    'M359 430 H719', 'M350 492 H724', 'M422 177 V430', 'M484 61 V177',
    'M564 202 V275', 'M661 296 V429', 'M723 98 V533', 'M796 118 V489',
    'M359 108 V528', 'M237 186 V365 H147 V302 H237', 'M181 302 V293 H237',
    'M237 264 H287', 'M237 279 H293', 'M237 320 H293', 'M179 331 H237', 'M208 365 V494',
    'M488 112 H720', 'M359 117 H626', 'M281 341 V496',
    'M222 482 H353', 'M610 440 V492', 'M705 449 H723'
  ];
  const bridgeDecks = ['M613 185 L658 194', 'M601 270 H640', 'M575 352 L615 357', 'M548 430 H592', 'M530 495 H576'];
  add('rect', { x:-3000, y:-3000, width:6000, height:6000, fill:'#eaf1e9' });
  path(boundaries, { fill:'#d3e4cc', stroke:'#afc7ad', 'stroke-width':3 });
  // Interrupted rail line at public entrances and where the river leaves the site.
  path('M15 622 L252 74 H473 M495 74 H638 M661 74 H822 Q833 74 833 90 V278 M833 326 V516 Q833 528 822 528 H741 M704 528 H564 M540 528 H370 M340 528 H235 Q218 528 214 545 L198 622 H15',
    {fill:'none',stroke:'#7c9184','stroke-width':1.5,'stroke-dasharray':'4 1.25','pointer-events':'none'});
  path('M239 32 L-20 623', {fill:'none',stroke:'#91c2c6','stroke-width':12});
  for (const road of mainRoads) {
    path(road, { fill:'none', stroke:'#c5d0c3', 'stroke-width':14 });
    path(road, { fill:'none', stroke:'#f3f5e9', 'stroke-width':10 });
  }
  for (const lane of walks) {
    path(lane, { fill:'none', stroke:'#bcc9b7', 'stroke-width':9, 'stroke-linecap':'round' });
    path(lane, { fill:'none', stroke:'#f1f1df', 'stroke-width':6, 'stroke-linecap':'round' });
  }
  for (const lane of [
    'M287 181 H359 M287 181 V325 M287 224 H300 M353 224 H359 M287 264 H359 M339 258 V264 H337 V270 M339 181 V188',
    'M305 181 V116 H359 M331 116 V122 M305 151 H312 M352 151 H359 M333 170 V181',
    'M287 279 H295 M287 300 H295 M287 320 H295 M354 279 H359 M354 320 H359 M325 328 V344',
    'M423 433 V489 M481 433 V489 M650 433 V489',
    'M477 493 V525 M600.2 493 V525 M617.8 493 V525 M653 493 V525',
    'M426 345 V429 M490 345 V429 M657 345 V429',
    'M488 177 V262 M551 181 V262 M443 262 V339 M519 262 V340 M443 332 H519 M453 244 V262 M520 244 V262',
    'M639 270 H653 Q660 270 660 279 Q660 286 654 290 M654 270 C651 248 662 209 678 206 Q688 204 697 210 Q708 213 723 205',
    'M723 176 H752 M723 251 H752 M723 348 H752 M359 156 H462', 'M598 117 V79 H648 V116',
    'M252 480 V522'
  ])path(lane,{fill:'none',stroke:'#f4f1df','stroke-width':2.6,'stroke-linecap':'round'});
  // Planted forecourt east of the canal and the garden loop west of the library.
  const courtGarden=add('g',{'aria-label':'临水庭园与图文中心西庭'});
  path('M431 263 C414 263 414 338 431 338 C449 338 449 263 431 263 Z',
    {fill:'none',stroke:'#f6f2e5','stroke-width':2.8},courtGarden);
  add('rect',{x:653,y:290,width:68,height:26,fill:'#eeeede'},courtGarden);
  for(const [x,width] of [[656,18],[678,15],[697,10],[710,8]])for(const y of [293,305])
    add('rect',{x,y,width,height:7,rx:.5,fill:'#a6c29b',stroke:'#c1c6b1','stroke-width':.6},courtGarden);
  path('M652 303 H723 M653 289 V317',{fill:'none',stroke:'#faf5e5','stroke-width':3},courtGarden);
  const river = 'M694 -35 Q654 134 624 232 Q592 345 567 426 L509 681';
  path(river,{ fill:'none', stroke:'#91bbb3', 'stroke-width':28 });
  path(river,{ fill:'none', stroke:'#8cc8d1', 'stroke-width':22 });
  path('M529 289 H650 V318 H529 Z',{fill:'#8cc8d1',stroke:'none'});
  path('M607 288 H526 V319 H599 M633 288 H652 V319 H625',{fill:'none',stroke:'#faf6e8','stroke-width':2.7});
  for (const bridge of bridgeDecks) {
    path(bridge, { fill:'none', stroke:'#a4afa2', 'stroke-width':9 });
    path(bridge, { fill:'none', stroke:'#f8f4df', 'stroke-width':6 });
  }
  const diningBridge=add('g',{'data-id':'C10'});
  add('title',{},diningBridge,'一号食堂二楼天桥');
  path('M521 480 H582',{fill:'none',stroke:'#788c81','stroke-width':5.5},diningBridge);
  path('M521 480 H582',{fill:'none',stroke:'#e8dcc3','stroke-width':3.5},diningBridge);
  for(let x=571;x<582;x+=2)path('M'+x+' 478.4v3.2',{stroke:'#948b76','stroke-width':.75},diningBridge);
  // North visitor garden and the parking court share the district path network.
  const garden = add('g', {'aria-label':'风光储能源展示园'});
  add('title',{},garden,'能源特色区 · 光伏、风电与储能');
  path('M369 109Q369 99 380 99H452Q462 99 462 110V151H369Z',
    {fill:'#c1d9b7',stroke:'#95b393','stroke-width':.9},garden);
  path('M359 137H377V108H453V145H377V137 M420 108V145 M453 137H466V156',
    {fill:'none',stroke:'#f5efd7','stroke-width':3,'stroke-linejoin':'round'},garden);
  for(const x of [383,394,405])for(const y of [114,125])
    path(shape(x,y,8,6),{fill:'#52768c',stroke:'#e2e8df','stroke-width':.75},garden);
  for(const [x,y] of [[429,116],[443,113]]) {
    path('M'+x+' '+y+'v11m0 -11l-5 3m5 -3l1 -6m-1 6l4 3',
      {fill:'none',stroke:'#6a8982','stroke-width':1.25,'stroke-linecap':'round'},garden);
  }
  for(const x of [428,437])path(shape(x,133,7,6),{fill:'#a8b6ac',stroke:'#7b8f83','stroke-width':.8},garden);
  const parking = add('g', {'aria-label':'北区停车场'});
  add('title',{},parking,'北区停车场 · 含充电位与无障碍车位');
  path('M495 122H545V167H495Z',{fill:'#a9b5ae',stroke:'#82988b','stroke-width':1},parking);
  path('M484 135H544 M484 154H544',{stroke:'#b8c3bb','stroke-width':4},parking);
  path('M497 123H544V127H497 M497 162H544V166H497',
    {fill:'#d4dfca',stroke:'none'},parking);
  for(const x of [500,506,512,518,524,530,536]) {
    path('M'+x+' 128v6m0 6v5m0 3v5m0 3v6',{stroke:'#f7f6e5','stroke-width':.85},parking);
  }
  for(const [x,y,c] of [[502,129,'#72899b'],[514,129,'#e7e6d6'],[532,129,'#aa6e60'],
      [508,140,'#e0ddd0'],[526,140,'#668381'],[520,149,'#798c9c'],[532,156,'#526b75']])
    add('rect',{x,y,width:3.1,height:4.6,rx:.8,fill:c},parking);
  path('M498 156h12v6h-12Z',{fill:'#678eaa',stroke:'#d7e5dd','stroke-width':.65},parking);
  path('M524 155h18v7h-18Z',{fill:'#739294',stroke:'#d5e2d6','stroke-width':.85},parking);
  path('M467 122V156 M470 131v19',{stroke:'#d5ddcf','stroke-width':3.5},parking);
  for(const y of [131,136,141,146,151])path('M468.4 '+y+'h3',{stroke:'#849985','stroke-width':.85},parking);

  const planted = [
    [375,160,42],[365,88,121],[495,90,75],[250,515,91],[370,418,170],
    [380,440,117],[610,416,100],[640,253,66],[777,437,18],[756,513,57],
    [243,603,205],[120,590,62],[446,327,64],[364,199,48],[565,195,29]
  ];
  for (const [x,y,length] of planted) {
    for(let dx=0;dx<length;dx+=9) add('circle',{cx:x+dx,cy:y,r:2.5,fill:'#a7c59a'});
  }
  function shape(x,y,w,h) { return 'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z'; }
  function court(x,y,w,h) { return shape(x,y,w,h)+' '+shape(x+7,y+7,w-14,h-14); }
  function bars(x,y,w,h) {
    return shape(x,y,w,5)+' '+shape(x,y+h-5,w,5)+' '+shape(x+3,y+5,5,h-10);
  }
  const buildings = [
    ['A0','图文信息中心','academic',483,297,shape(457,277,53,42)+' '+shape(468,272,30,5),'位于校园中轴，图书馆设在楼内。东侧水景与冬涟河相接。','图文中心'],
    ['A1','一号公共教学楼','academic',395,375,court(369,359,53,32),'中央教学区西端，西侧是田径场。','一教'],
    ['A2','二号公共教学楼','academic',456,375,court(430,359,49,32),'中央教学区内，位于一教和三教之间。','二教'],
    ['A3','三号公共教学楼','academic',528,375,court(504,359,48,32),'中央教学区东端，靠近冬涟河西岸。','三教'],
    ['A6','能机学院楼','academic',455,227,shape(432,213,47,31),'位于图文信息中心西北、学术楼西侧。','能机楼'],
    ['A7','学术交流及学生事务中心','service',519,229,'M506 205H530V214H540V244H498V214H506Z','位于图文信息中心北侧，北面与三期公寓相望。','学术楼'],
    ['A8','二号食堂','service',579,234,shape(558,216,42,37),'位于学术楼东侧、冬涟河西岸。','二食堂'],
    ['A9','电力科技大楼','academic',392,270,'M370 210H413V321H370Z M375 224V244H408V224Z M375 259V279H408V259Z M375 293V307H408V293Z','三期科研教学建筑，位于球场东侧、图文中心西侧。2026 年 9 月启用，同年 11 月开放地下车库。','科技楼'],
    ['B1','经外楼','academic',767,251,'M758 223H778V230H781V273H752V230H758Z','位于环化楼与数理楼之间，主入口朝西，可沿门前道路向南到二号门。','经外楼'],
    ['B2','数理楼','academic',767,348,shape(752,323,29,50),'位于经外楼以南，主入口朝西，面向二号门道路。','数理楼'],
    ['B3','电计楼','academic',688,355,'M675 329H675.5V326.5H686.5V329H701V348.5H710V369.5H701V381H675Z','位于冬涟河东侧、学生活动中心东面。楼体南北向，西侧主入口接入两楼之间的步道。','电计楼'],
    ['B4','学生活动中心','service',633,350,'M614 332 L627 324 L648 328 L651 358 L641 370 L615 364 Z','位于冬涟河东岸，是沿河的红色建筑。','活动中心'],
    ['B5','环化楼','academic',767,176,'M758 145H779V152H781V200H752V152H758Z','位于经外楼以北，主入口朝西，与经外楼、数理楼共用门前道路。','环化楼'],
    ['B6','留学生及教师公寓','housing',693,156,shape(675,145,39,23),'位于东北组团，靠近冬涟河东岸。','教师公寓'],
    ['C12','十号学生公寓 · 西楼','housing',574,94,shape(555,85,38,17)+' '+shape(593,91,9,5),'十号公寓西楼与东楼并列，位于花柏路南侧、冬涟河西岸。2025 年秋季交付。','十号西楼'],
    ['C13','十号学生公寓 · 东楼','housing',620,94,shape(602,85,37,17),'十号公寓东楼靠近冬涟河，与西楼共属三期学生公寓。','十号东楼'],
    ['C1','一号学生公寓','housing',393,466,bars(371,449,44,33),'南区公寓，位于一教以南。','一号'],
    ['C2','二号学生公寓','housing',452,466,bars(431,449,42,33),'南区公寓，位于一号学生公寓东侧。','二号'],
    ['C3','三号学生公寓','housing',422,511,shape(389,504,66,15),'南区公寓，位于一、二号学生公寓南侧，临玉柏路。','三号'],
    ['C4','四号学生公寓','housing',504,511,shape(482,504,43,15),'南区公寓，位于一号食堂以南。','四号'],
    ['C5','五号学生公寓','housing',584,511,shape(568,504,31,15),'南区公寓，位于冬涟河东岸、玉柏路北侧。','五号'],
    ['C6','六号学生公寓','housing',634,511,shape(619,504,30,15),'南区公寓，位于五号与七号学生公寓之间。','六号'],
    ['C7','七号学生公寓','housing',677,511,shape(661,504,32,15),'南区公寓，位于南侧公寓组团东端。','七号'],
    ['C8','八号学生公寓','housing',629,466,bars(612,449,34,33),'南区公寓，位于六号学生公寓以北。','八号'],
    ['C9','九号学生公寓','housing',672,466,bars(656,449,32,33),'南区公寓，位于八号学生公寓东侧。','九号'],
    ['C10','一号食堂','service',511,465,'M490 449 H537 L528 487 H490 Z','位于冬涟河西岸，二楼平台有天桥通往河东步道。','一食堂'],
    ['C11','卫生所楼','service',588,470,shape(578,458,21,25),'位于冬涟河东岸、八号公寓西侧。此处使用历史平面图楼名。','卫生所'],
    ['Z1','一站式学生社区综合服务中心','service',609,511,shape(602.5,507,13,8),'设在六号学生公寓副楼，楼体沿东西方向展开，主入口朝北。','学生社区'],
    ['D2','综合体育馆','sport',288,497,shape(258,478,60,37),'位于田径场南侧、三号门西北侧。','体育馆'],
    ['EXP2','二号门快递站','service',704,449,shape(697,438,12,22),'位于九号公寓与二号门道路之间。朝北看在道路左侧，站门向东，出站后右转可沿西侧人行道一直到二号门。','二号门快递站'],
    ['D3','体育场看台','sport',282,410,shape(277,367,10,86)+' '+shape(270,374,7,24),'位于田径场西侧。沿看台西侧步道可进入一层赛事服务用房，或沿架空步廊穿过看台。','看台'],
    ['TRACK','田径场','sport',325,414,'M294 390 A31 31 0 0 1 356 390 V440 A31 31 0 0 1 294 440 Z','位于一号教学楼以西，田径跑道环绕中央草坪。','田径场'],
    ['COURTS','篮球场','sport',325,300,shape(294,269,61,61),'位于足球场和田径场之间，与东侧图文中心大致齐平。场地分为五列三排。','篮球场'],
    ['PITCH','足球场','sport',327,224,shape(298,186,56,75),'位于西侧运动区，与能机学院大致齐平。北边是校园横向道路，南侧紧邻篮球场。','足球场'],
    ['TENNIS','网球场','sport',331,145,shape(311,120,42,52),'位于西侧运动区北段，和足球场隔着一条园路。北排三片较大，南排两片较小。','网球场'],
    ['SECOURTS','东南球场','sport',757,509,shape(734,500,48,18),'四块室外球场位于二号门以东，靠近南区公寓。','东南球场'],
    ['E1','建设指挥部楼','service',190,384,shape(171,373,38,22),'西侧工程组团，图上沿用早期平面图建筑名称。','指挥部'],
    ['E2','创新创业工程训练中心','academic',163,330,shape(149,308,28,44),'西侧工程组团，主入口朝东，面向运动区。','工程训练'],
    ['E3','能源中心／动力馆','academic',192,275,shape(173,263,38,24),'西侧工程组团，位于工程训练中心北侧。','动力馆']
  ];
  const gates = [
    ['G1','一号门','gate',831,301,'','沪城环路 1851 号，位于校园东侧的电力大道入口。'],
    ['G2','二号门','gate',723,528,'','位于校园东南侧，玉柏路近沪城环路。'],
    ['G3','三号门','gate',355,528,'','位于校园南侧，玉柏路近水华路。'],
    ['G8','八号门','gate',484,74,'','位于花柏路一侧、十号公寓以西。校方 2026 年 11 月公开示意图标有此门及附近临时停车区域。']
  ];
  const records = new Map([...buildings,...gates].map(entry=>[entry[0],entry]));
  const footprints = new Map();
  const residenceWings = new Set(['C12','C13']);
  const compactNames = { C12:'十号西', C13:'十号东', EXP2:'快递站', Z1:'社区' };
  const codeLabels = add('g', {});
  const shapes = add('g', {});
  const names = add('g', {});
  svg.append(codeLabels);
  buildings.forEach(([id,name,type,x,y,d,description,short])=>{
    const building = add('g', {class:'building '+type,'data-id':id}, shapes);
    add('title',{},building,name);
    path(d,{class:'outline'},building);
    footprints.set(id,building);
    const compactLabel=residenceWings.has(id)||!/^C\d+$/.test(id)||type==='service' ? short : id;
    label(x,y,compactNames[id]||compactLabel,'map-code',codeLabels,{'data-id':id});
    label(x,y,/^C[1-9]$/.test(id)?short+'公寓':(residenceWings.has(id)?compactNames[id]:short),'map-name',names,{'data-id':id});
  });
  for(const [id,x,y,side,length] of [
    ['B5',752,176,'w'],['B1',752,251,'w'],['B2',752,348,'w'],['EXP2',709,449,'e'],
    ['B3',675,355,'w',14],
    ['C1',393,482,'s'],['C2',452,482,'s'],['C8',629,482,'s'],['C9',672,482,'s'],
    ['C3',422,504,'n'],['C4',504,504,'n'],['C5',584,504,'n'],['C6',634,504,'n'],
    ['C7',677,504,'n'],['Z1',609,507,'n',15],['C12',574,102,'s'],['C13',620,102,'s']]) {
    const end = side==='n'?'v-'+(length??12):side==='s'?'v10':side==='w'?'h-'+(length??27):'h13';
    const sill = side==='w'||side==='e'?'m0 -2.7v5.4':'m-2.7 0h5.4';
    const start='M'+x+' '+y;
    const group=footprints.get(id);
    path(start+end,{fill:'none',stroke:'#ede5d1','stroke-width':2.5},group);
    path(start+sill,{fill:'none',stroke:'#526c67','stroke-width':1.8},group);
  }
  path('M479 374h25',{stroke:'#78918b','stroke-width':3.3},shapes);
  for(const x of [437,450,463])path(shape(x,216,9,2.7),{fill:'#88a1a7',stroke:'none'},footprints.get('A6'));
  const track = footprints.get('TRACK');
  path('M289 389 V371 Q289 356 305 356 H345 Q359 356 361 372 V395 M361 402 V446 Q361 473 340 473 H306 Q289 473 289 457 V450',
    {fill:'none',stroke:'#6d897b','stroke-width':1.2,'stroke-dasharray':'2 .8','pointer-events':'none'},track);
  path('M298 390 A27 27 0 0 1 352 390 V440 A27 27 0 0 1 298 440 Z',{fill:'#c68465',stroke:'#b47961','stroke-width':2},track);
  path('M303 391 A22 22 0 0 1 347 391 V439 A22 22 0 0 1 303 439 Z',{fill:'#8fc191',stroke:'#f6ede0','stroke-width':1},track);
  function sportsLines(id, d) { path(d,{fill:'none',stroke:'#f4f8e9','stroke-width':1.4},footprints.get(id)); }
  sportsLines('PITCH','M302 190 H350 V257 H302 Z M302 224 H350 M315 190 V198 H337 V190 M315 257 V249 H337 V257');
  add('circle',{cx:326,cy:224,r:6,fill:'none',stroke:'#f4f8e9','stroke-width':1.4},footprints.get('PITCH'));
  for(let row=0;row<3;row++) for(let col=0;col<5;col++) {
    const x=296+col*11.6, y=270.3+row*20.2;
    sportsLines('COURTS',shape(x,y,10.5,18.5)+' M'+x+' '+(y+9.25)+'h10.5');
  }
  for(const [x,y,w,h] of [[313,122,11.7,27],[326,122,11.7,27],[339,122,11.7,27],[318.5,152.5,9,17.8],[328.5,152.5,9,17.8]]){
    path(shape(x,y,w,h),{fill:'#839ab3',stroke:'none'},footprints.get('TENNIS'));
    sportsLines('TENNIS',shape(x+.7,y+1,w-1.4,h-2)+' M'+x+' '+(y+h/2)+'h'+w);
  }
  for(let i=0;i<4;i++) sportsLines('SECOURTS',shape(735.5+i*11.7,501,10.5,15.8));
  const fenceInk={fill:'none',stroke:'#466d5e','stroke-width':1.1,'stroke-dasharray':'2 .7','pointer-events':'none'};
  function planFence(id,x0,y0,x1,y1,gates,cols=[],rows=[]) {
    const lines=[];
    function span(horizontal,fixed,low,high,openings=[]) {
      let start=low;
      for(const [centre,width] of [...openings,[high,0]]) {
        const end=centre-width/2;
        if(end>start)lines.push(horizontal?'M'+start+' '+fixed+'H'+end:'M'+fixed+' '+start+'V'+end);
        start=centre+width/2;
      }
    }
    span(true,y0,x0,x1,gates.n);span(true,y1,x0,x1,gates.s);
    span(false,x0,y0,y1,gates.w);span(false,x1,y0,y1,gates.e);
    for(const x of cols)span(false,x,y0,y1,gates.e);
    for(const y of rows)span(true,y,x0,x1,gates.n);
    path(lines.join(' '),fenceInk,footprints.get(id));
  }
  planFence('PITCH',297,185,355,262,{n:[[339,3]],s:[[339,3]],w:[[224,4]],e:[[224,4]]});
  const basketSides=[[279.5,3.5],[299.75,3.5],[320,3.5]];
  const basketEnds=[301,313,325,337,349].map(x=>[x,2.5]);
  planFence('COURTS',293,268,356,331,{n:basketEnds,s:basketEnds,w:basketSides,e:basketSides},
    [307,319,331,343],[289.7,309.8]);
  planFence('TENNIS',310,119,354,173,{n:[[318,3],[331,3],[344,3]],s:[[333,3]],w:[[151,3]],e:[[151,3]]});
  planFence('SECOURTS',733,499,783,519,{n:[740,752,764,776].map(x=>[x,3]),w:[[509,3]],e:[[509,3]]},[746,758,770]);
  const route = add('g', {'aria-hidden':'true',display:'none','pointer-events':'none'});
  const routeLine = 'M796 303V215Q796 208 789 208H674L637 188Q605 177 581 177H359V370';
  path(routeLine,{fill:'none',stroke:'#fff7df','stroke-width':6,'stroke-linejoin':'round'},route);
  path(routeLine,{fill:'none',stroke:'#a54a25','stroke-width':3,'stroke-dasharray':'6 3','stroke-linejoin':'round'},route);
  [[359,370,1],[523,177,2],[796,254,3]].forEach(([x,y,n])=>{
    add('circle',{cx:x,cy:y,r:10,fill:'#8e411e',stroke:'#fff7df','stroke-width':2},route);
    label(x,y,n.toString(),'gate-name',route);
  });
  const routeButton=document.querySelector('#shuttle');
  routeButton.onclick=()=>{
    const show=routeButton.getAttribute('aria-pressed')!=='true';
    routeButton.setAttribute('aria-pressed',String(show));
    route.setAttribute('display',show?'inline':'none');
    document.querySelector('#route-stops').hidden=!show;
  };
  const streets = add('g',{});
  label(416,152,'能源特色区','road-name sector-name',streets);
  label(521,145,'北区停车场','road-name sector-name',streets);
  label(482,61,'花柏路','road-name',streets);
  label(448,535,'玉柏路','road-name',streets);
  label(571,629,'申港大道','road-name',streets);
  label(850,420,'沪城环路','road-name',streets,{transform:'rotate(90 850 420)'});
  label(131,324,'塘下公路','road-name',streets,{transform:'rotate(-66 131 324)'});
  label(723,402,'二号门通道','road-name sector-name',streets,{transform:'rotate(-90 723 402)'});
  label(767,303,'电力大道','road-name',streets);
  label(470,177,'尚电环路','road-name',streets);
  label(571,418,'冬涟河','river-name',streets,{transform:'rotate(-74 571 418)'});
  const overview = add('g',{});
  [[482,304,'图文中心'],[597,100,'十号公寓'],[390,258,'科技楼'],[319,402,'运动区'],[667,384,'学院区'],[475,470,'学生公寓'],[199,343,'工程区']].forEach(([x,y,name])=>label(x,y,name,'area-name',overview));
  const gateLayer=add('g',{});
  gates.forEach(([id,name,type,x,y])=>{
    const g=add('g',{class:'map-gate','data-id':id},gateLayer);
    add('title',{},g,name);
    path('M'+x+' '+y+'v12',{stroke:'#18594d','stroke-width':3},g);
    add('rect',{x:x-25,y:y+8,width:50,height:20,rx:5,fill:'#205e52'},g);
    label(x,y+18,name,'gate-name',g);
    footprints.set(id,g);
  });
  Object.entries(colors).forEach(([kind,title])=>{
    const group=document.createElement('optgroup');
    group.label=title;
    records.forEach(([id,name,type])=>{
      if(type!==kind)return;
      const option=document.createElement('option');
      option.value=id;
      const historicalCode = /^[A-E]\d+$/.test(id) && !residenceWings.has(id) && id!=='A9';
      option.textContent=(historicalCode?id+' · ':'')+name;
      group.append(option);
    });
    places.append(group);
  });
  const title=document.querySelector('#place-name');
  const info=document.querySelector('#place-detail');
  const threeLink=document.querySelector('#place-3d');
  const defaultInfo=info.textContent;
  let cx=full.x,cy=full.y,zoom=1,selected='';
  function metrics(){const r=stage.getBoundingClientRect();const w=svg.clientWidth,h=svg.clientHeight;return {w,h,s:Math.min(w/full.width,h/full.height)*zoom,left:r.left+stage.clientLeft,top:r.top+stage.clientTop};}
  function draw(){
    const {w,h,s}=metrics();
    if(!w||!h)return;
    const vw=w/s,vh=h/s;
    const halfX=Math.max(0,(full.width-vw)/2+14), halfY=Math.max(0,(full.height-vh)/2+14);
    cx=Math.max(full.x-halfX,Math.min(full.x+halfX,cx));
    cy=Math.max(full.y-halfY,Math.min(full.y+halfY,cy));
    svg.setAttribute('viewBox',[cx-vw/2,cy-vh/2,vw,vh].join(' '));
    document.querySelector('#zoom-out').disabled=zoom<=1.001;
    document.querySelector('#zoom-in').disabled=zoom>=6.99;
    overview.style.display=s<.77?'':'none';
    overview.setAttribute('font-size',Math.min(32,Math.max(16,12/s)));
    codeLabels.style.display=s>=.77&&s<1.45?'':'none';
    names.style.display=s>=1.45?'':'none';
    streets.style.display=s>=.65?'':'none';
    for(const g of gateLayer.children){
      const entry=records.get(g.dataset.id), k=Math.max(1,Math.min(2.35,.78/s));
      g.setAttribute('transform','translate('+entry[3]+' '+entry[4]+') scale('+k+') translate('+(-entry[3])+' '+(-entry[4])+')');
    }
  }
  function locate(id,center=true){
    if(selected)footprints.get(selected).classList.remove('active');
    selected=id;places.value=id;
    const hasModel=/^[A-E]\d+$/.test(id)||id==='Z1'||id==='EXP2';
    threeLink.hidden=!hasModel;
    if(hasModel) threeLink.setAttribute('href','index.html?place='+encodeURIComponent(id));
    else threeLink.removeAttribute('href');
    if(!id){
      cx=full.x;cy=full.y;zoom=1;
      title.textContent='全校总览';info.textContent=defaultInfo;
    }else{
      const [,name,,x,y,,description]=records.get(id);
      title.textContent=name;info.textContent=description;
      footprints.get(id).classList.add('active');
      if(center){cx=x;cy=y;const m=metrics();zoom=Math.min(7,Math.max(zoom,1.65/(m.s/zoom)));}
    }
    draw();
  }
  function at(clientX,clientY){
    const {w,h,s,left,top}=metrics();
    return {x:cx+(clientX-left-w/2)/s,y:cy+(clientY-top-h/2)/s};
  }
  function anchoredZoom(factor,point,clientX,clientY){
    zoom=Math.min(7,Math.max(1,zoom*factor));
    const cur=at(clientX,clientY);
    cx+=point.x-cur.x;cy+=point.y-cur.y;draw();
  }
  function centeredZoom(factor){zoom=Math.min(7,Math.max(1,zoom*factor));draw();}
  document.querySelector('#zoom-in').onclick=()=>centeredZoom(1.5);
  document.querySelector('#zoom-out').onclick=()=>centeredZoom(1/1.5);
  document.querySelector('#reset').onclick=()=>locate('');
  places.onchange=()=>locate(places.value);
  svg.addEventListener('wheel',e=>{
    e.preventDefault();
    anchoredZoom(Math.exp(-Math.sign(e.deltaY)*.17),at(e.clientX,e.clientY),e.clientX,e.clientY);
  },{passive:false});
  const down=new Map();
  let tap=null, pinch=null;
  function pair(){
    const [a,b]=[...down.values()];
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  svg.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    svg.setPointerCapture(e.pointerId);
    down.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(down.size===1)tap={id:e.target.closest('[data-id]')?.dataset.id,x:e.clientX,y:e.clientY};
    else{tap=null;if(down.size===2)pinch=pair();}
  });
  svg.addEventListener('pointermove',e=>{
    const previous=down.get(e.pointerId);
    if(!previous)return;
    down.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(down.size===2){
      const next=pair();
      if(pinch)anchoredZoom(next.d/pinch.d,at(pinch.x,pinch.y),next.x,next.y);
      pinch=next;return;
    }
    if(down.size!==1)return;
    if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>5)tap=null;
    if(!tap){
      const {s}=metrics();cx-=(e.clientX-previous.x)/s;cy-=(e.clientY-previous.y)/s;draw();
    }
  });
  function release(e){
    if(!down.has(e.pointerId))return;
    const id=tap?.id;
    down.delete(e.pointerId);tap=null;pinch=down.size===2?pair():null;
    if(e.type==='pointerup'&&id)locate(id);
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(event=>svg.addEventListener(event,release));
  svg.addEventListener('keydown',e=>{
    const step=55/metrics().s;
    switch(e.key){
      case '+': case '=':centeredZoom(1.5);break;
      case '-':centeredZoom(1/1.5);break;
      case 'Home':locate('');break;
      case 'ArrowLeft':cx-=step;break;case 'ArrowRight':cx+=step;break;
      case 'ArrowUp':cy-=step;break;case 'ArrowDown':cy+=step;break;
      default:return;
    }
    e.preventDefault();draw();
  });
  const panel=document.querySelector('#source-panel');
  document.querySelector('#sources').onclick=()=>panel.showModal();
  document.querySelector('#close-sources').onclick=()=>panel.close();
  if('ResizeObserver' in window)new ResizeObserver(draw).observe(stage);
  else window.addEventListener('resize',draw);
  draw();
})();
