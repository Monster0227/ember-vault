  let clears=0,cycle=0,credits=null,cine=null,flashT=0,menuFrom='',signAt=-1;
  try{clears=readCount('ember:clears');}catch(e){}
  const UPS=[{id:'blade',name:'磨砺刀锋',info:'攻击伤害 +12'},{id:'heart',name:'重铸心火',info:'生命上限 +1 个小幽灵，并回满'},{id:'flask',name:'温热药瓶',info:'获得 2 次治疗'},{id:'swift',name:'迅捷剑术',info:'每级缩短一帧普攻间隔，连射也生效，最多 3 级'},{id:'reach',name:'延展刀锋',info:'挥刀范围扩大，最多 3 级'},{id:'dash',name:'影步',info:'翻滚冷却缩短，最多 3 级'},{id:'vigor',name:'余火疗愈',info:'每级多恢复 1 个小幽灵，最多 3 级'},{id:'spring',name:'轻盈跃动',info:'跳跃更高，最多 3 级'},{id:'flame',name:'魂火共鸣',info:'魂火弹伤害提升，并可穿透更多敌人，最多 3 级'}];
  // 道具：消耗品按 U 使用选中的那种（Q 切换）；护符拿到就一直生效；珍藏是剧情遗物，记在图鉴的传说里。每样东西都有一张手绘图（ART），界面和场景里都画图，不写字
  const ITEMS={
    bomb:{name:'火油罐',kind:'use',info:'自动锁定附近敌人，抛出火油罐。命中后持续灼烧，落地的火油燃烧约 3 秒。'},
    knife:{name:'飞刀',kind:'use',info:'自动追向视野内的敌人。会被实墙和正面的塔盾挡下。'},
    frost:{name:'寒霜铃',kind:'use',info:'摇响后，身边的敌人被冻住 3 秒；首领只冻得住一会儿。'},
    leech:{name:'噬魂坠',kind:'relic',info:'每击倒 4 个敌人，恢复 1 个小幽灵。'},
    plate:{name:'铁壳甲片',kind:'relic',info:'每承受 3 次攻击，抵挡其中 1 格伤害。'},
    feather:{name:'疾风羽',kind:'relic',info:'翻滚冷却缩短 40%。'},
    magnet:{name:'余烬磁石',kind:'relic',info:'击倒敌人时多得 30% 余烬。'},
    tassel:{name:'回响刀穗',kind:'relic',info:'第三刀重劈的伤害再提高 40%。'},
    wind:{name:'第二口气',kind:'relic',info:'每层一次：受到致命伤害时留下 1 个小幽灵。'},
    wick:{name:'长明灯芯',kind:'relic',info:'释放魂火弹时恢复 1 个小幽灵。'},
    hunter:{name:'寻火者徽记',kind:'relic',info:'生命高于七成时，挥刀伤害提高 30%。'},
    salvager:{name:'拾荒者工具包',kind:'relic',info:'每击倒 4 个敌人，获得一罐火油。'},
    carving:{name:'囚徒的刻刀',kind:'memento',info:'刀柄被磨得发亮。墙上三百一十二道刻痕，都是它划的。'},
    shade:{name:'刻着名字的灯罩',kind:'memento',info:'玻璃内侧刻着「阿苓」，最后一点划歪了。提梁只剩半截。'},
    flag:{name:'褪色的旗角',kind:'memento',info:'绣着沉钟纹样的旗角。那时候，钟声还是这座城的骄傲。'},
    beads:{name:'骨制念珠',kind:'memento',info:'每颗珠子上刻着一个名字，都是等钟声的人。'},
    journal:{name:'典狱长的手记',kind:'memento',info:'字迹越往后越潦草：“没有钟声，就没有尽头。”'},
    key:{name:'守钟人的旧钥匙',kind:'memento',info:'守锁兽颈间挂了许多年的钥匙，柄上刻着守钟人的名字。'},
    glass:{name:'溺灯的碎玻璃',kind:'memento',info:'还留着一点温热的绿光，不刺眼，像有人在水底眨眼。'},
    ribbon:{name:'旗手的布条',kind:'memento',info:'从残旗上撕下的一条。风往哪儿吹，它都指着钟楼。'},
    chain:{name:'钟舌的断锁',kind:'memento',info:'锁住钟舌许多年的铜锁。是你亲手把它打开的。'},
    // v5.0：靠图纸解锁的护符（图纸由精英和新敌人掉落、也藏在暗格里，解锁后永久出现在烛叟的货摊和宝箱里）
    veil:{name:'护身铃',kind:'relic',info:'每进一层，挡下第一次受到的伤害。'},
    hunt:{name:'猎魂刃',kind:'relic',info:'每击倒一个敌人，补回 1 格魂火。'},
    echo:{name:'回音石',kind:'relic',info:'每放三次技能，第三次不花魂火。'},
    guide:{name:'引路灯',kind:'relic',info:'暗格的墙会微微发光；地图上标出宝箱和暗格。'},
    // 新的收集品：魂灯碎片（三片 +1 生命上限）、全层路图、图纸
    shard:{name:'魂灯碎片',kind:'shard',info:'藏在暗格里，首领倒下时也会留下一片。集齐三片，生命上限 +1 个小幽灵。'},
    map:{name:'全层路图',kind:'map',info:'从路边的路图匣购得，标有本层的地形、宝箱、暗格线索与出口。'},
    blueprint:{name:'图纸',kind:'blue',info:'精英和新敌人有时会掉落，暗格里也有。每张图纸让一件新护符永久出现在烛叟的货摊和宝箱里。'}};
  const USES=['bomb','knife','frost'],RELICS=['leech','plate','feather','magnet','tassel','wind','wick','hunter','salvager'],BLUEPRINTS=['veil','hunt','echo','guide'],ALL_RELICS=RELICS.concat(BLUEPRINTS);
  const relicPool=()=>RELICS.concat(BLUEPRINTS.filter(id=>codex.blue&&codex.blue[id]));   // 能在货摊和宝箱里出现的护符
  const SHOP=[{id:'soup',name:'篝火热汤',info:'回满生命',price:40},{id:'flask',name:'备用药瓶',info:'药瓶 +1',price:60},{id:'bomb',name:'火油罐 ×2',info:'锁定投掷，落地留火',price:50},{id:'knife',name:'飞刀 ×4',info:'追击移动目标',price:45},{id:'frost',name:'寒霜铃',info:'冻住身边的敌人',price:70},{id:'relic',name:'护符',info:'',price:140},{id:'whetstone',name:'余烬磨石',info:'攻击伤害 +8（每站限一次）',price:90}];
  // 剧情：开场旁白、守钟人、烛叟（每个驿站一段）、每层一处遗物、典狱长；读过的都记进图鉴的“传说”
  const LORE=[
    {id:'prologue',title:'最后的引灯人',text:'你曾是钟楼下为亡魂引路的小引灯人。钟声停后，你为护住一团将熄的魂火，被典狱长连人带灯扔进焚炉；许多年后，那团火把你从灰烬里唤醒。'},
    {id:'knocks',title:'灰槽里的回音',text:'钟停以后，桥工沿着旧灰管传信。有人敲两下，意思是「我还在」。补桥的石匠每夜在管口等一次，今天总算等到了回音。'},
    {id:'keeper',title:'守钟人',text:'守了沉钟一辈子的老人，如今被锁在监牢最深处。他托你一路向上，把钟敲响。'},
    {id:'carving',title:'墙上的刻痕',text:'一个囚徒数了三百一十二天。守钟人告诉过他：只要火还亮着，就不算死。'},
    {id:'lock',title:'守锁兽',text:'守钟人亲手养大的看门兽。典狱长在它胸口挂上巨锁，从此它只记得一件事：门不能开。'},
    {id:'merchant',title:'烛叟',text:'阿苓的父亲。为等女儿过桥，他把汤锅搬到了驿站。后来，整条路上赶夜路的人都来喝他那锅汤。'},
    {id:'shade',title:'空灯罩',text:'典狱长的人把收不走的火倒进污水，只留下空灯。有一只灯罩上刻着“阿苓”。'},
    {id:'shadeHome',title:'门边的矮钩',text:'阿苓小时候够不着灶边的钩，烛叟就又钉了一只矮的。从河里捞起的灯罩，终于挂回了她自己够得到的地方。'},
    {id:'brood',title:'溺灯',text:'被倒进污水的灯和火，在蓄水池底缠成一团。它不想害谁，只想让所有东西都沉下来，再也不被忘记。'},
    {id:'flag',title:'旗手',text:'城墙上的旗手到死都没放下旗。那时，生者听钟声报时，死者随钟声安息。'},
    {id:'aling',title:'阿苓',text:'烛叟的女儿，怕黑，总提着一盏刻着自己名字的小灯。她的火，被收进了典狱长的灯里。'},
    {id:'beads',title:'祷文',text:'“钟啊，请带走我们的火，别让它们在黑暗里发冷。”'},
    {id:'standard',title:'无名旗手',text:'城卫最后的旗手。桥断后，他把等不到家人的住户一户户绣上旗。后来他连自己的名字也忘了。'},
    {id:'journal',title:'典狱长的手记',text:'钟楼的名册里，最后一个待渡的名字是他自己的。他锁住钟舌，把旁人的灯火囚在身边，想多留一晚。'},
    {id:'warden',title:'沉钟典狱长',text:'他替无数人念过渡桥名册。直到自己的名字排在末尾，那把挂在他腰间的锁才第一次用在了钟舌上。'},
    {id:'ending',title:'钟声',text:'钟声再次响彻地牢。魂火顺着钟声向上，回到它们该去的地方。驿站里，烛叟等到了他的女儿。'}];
  // 台词：[说话人, 内容, 插画场景]；说话人为空是旁白。有场景的句子会在画面上铺一张手绘插画（见 SCENES）
  const TALK={
    prologue:[
      ['','河湾的晚钟一响，守钟师父便点亮桥灯。「今晚你领这孩子过桥。别走快，她爹在那头等她。」','bell'],
      ['青带女孩','我跟爹说好啦。晃两下，就是「我到了」。阿爸，你看桥上！','procession'],
      ['','卖粥人拿白布垫住了磕响的碗。这下听清了。对岸那人喊的是「阿苓」。','procession'],
      ['','第三声钟迟迟没响。典狱长合上名册，锁住钟舌。阿苓灯里的绿火被吸进了他的巨灯。','warden'],
      ['','还剩一点火星。你用双手拢住它。典狱长掰不开你的手，连人带火推下了焚炉。','furnace'],
      ['','肩头擦过铁皮。每过一道缝，火光就从指间漏出去一瞬。你把手收紧，滑进最后一弯。','chute'],
      ['','不知过了多少年，冷灰里响起两声轻叩。你用指节敲了敲灰管，掌心的火星也跟着亮了两下。','awaken']
    ],
    keeper:[['守钟人','这盏灯，提梁上还绕着我教你打的结。徒弟，你从灰里回来啦。','cells'],['守钟人','我把阿苓交给你，转眼连你也不见了。这些年，石匠替我夜夜敲那根灰管。'],['守钟人','头一声开门，第二声点灯，第三声送魂过桥。我们还欠她最后那一声。','well'],['守钟人','往上走吧。穿过牢狱、污水和城墙，到钟楼顶上去，{g:把钟敲响}。','spire'],['守钟人','这罐火油拿去。击中空壳就能唤醒魂火，用它使出你的本领。','cells'],['守钟人','牢门后面是守锁兽。它曾替我看门……典狱长在它胸口挂了一把锁。','beast'],['守钟人','{w:别恨它。}它早就忘了自己在守什么。'],['守钟人','路上有个卖汤的烛叟。替我告诉他，你掌心那点火星，还会应他女儿的暗号。','chapel']],
    keeper2:[['守钟人','钟楼还远。别回头，往上走——火在前面等你。']],
    merchant:[[['烛叟','等一下。你手里的火，刚才是不是连着闪了两下？'],['烛叟','……看错了吧。叫我烛叟。我在桥头卖汤，也拿余烬换些赶路的东西。'],['烛叟','火边能歇一回。先把手烤暖，再谈价钱。']],
      [['烛叟','你袖子上都是水。先烤干了，夜里河风硬。'],['烛叟','那晚我也下过水。每捞起一盏空灯，我都把它翻过来，看看底下刻的字。'],['烛叟','一个「苓」字，她练了好久。我闭着眼也认得。']],
      [['烛叟','汤摊搬来搬去，这一高一矮两只钩子总得带上。'],['烛叟','那时候我嫌钟声吵。我闺女阿苓却说，听见钟响，就知道家里有人在等她。'],['烛叟','钟停了以后，我捡了很多年的火。没有一盏是她的。']],
      [['烛叟','再往上，就是钟楼了。'],['烛叟','前两声钟响时，我只顾着喊阿苓的名字。第三声没响，我还在桥头站着。'],['烛叟','这次换我给她引路。你去敲钟，我在这儿把灯{g:晃两下}。'],['烛叟','我在这儿等。你也得回来，听见没有？']]],
    boss:[['沉钟典狱长','你护住的那点火……竟然还亮着。','spire'],['沉钟典狱长','我给他们念了一辈子渡桥名册。那晚只剩两个名字。一个是那孩子，另一个……是我。'],['小幽灵','你为了多留一晚，让她爹在桥头等了多少年？','warden'],['沉钟典狱长','第三声一响，我就得过桥了。那边连一盏等我的灯都没有。'],['小幽灵','旗手给没人来接的留了一间屋。我在旗角上补了三针。{g:你看，门开着。}'],['沉钟典狱长','……别骗我。{b:把火还给我！}','beast']],
    boss2:[['沉钟典狱长','还没熄？那就再来。']],
    bossDown:[['沉钟典狱长','把旗角翻过来，让我看一眼。……那三针，歪得很。'],['','巨灯碎了。最后一缕火绕着你肩上的小门转了一圈，在门檐下停了停。'],['','一把小钥匙落进你手心。典狱长松开了拳头。高处的锁链一节节滑了下来。']],
    ending:[
      ['','第一声开门，第二声点灯。等了这么多年，第三声终于越过城墙。你摊开手。','ring'],
      ['','两点绿光在半空合成一簇。山下，有人把灯晃了两下。它立刻转了个弯。','rise'],
      ['','烛叟还举着灯。灯芯扑地亮了，朝他晃了两下。他把倒扣多年的小碗翻了过来。','merchant'],
      ['烛叟','{g:阿苓}。慢点喝，爹今天放了好多胡椒。','merchant'],
      ['','还有一团火停在你肩头。你把绣着门的旗角朝向河湾。它试探着，朝桥那头飞去。','dawn'],
      ['','第一户人家点了灯，隔壁也推开了窗。那团火在一扇敞开的门前停下。粥车轻轻驶过。','dawn','supperCart'],
      ['','天亮了。你找了根旧灰管，用指节敲了两下。这回，桥头、驿站、监牢，一路都有回音。','dawn']
    ]};
  const SPOT={carving:[['墙上的刻痕','第三百一十二天。钟没有再响过。'],['墙上的刻痕','守钟人说，只要火还亮着，就不算死。我数着日子，等他们来带走我的火。'],['','刻痕旁边插着一把磨亮的刻刀。你把它收了起来。']],
    shade:[['','污水冲上岸的一只灯罩，里面空空的。'],['','内侧刻着两个字：阿苓。'],['','提梁断在一边。你把尖头折进布里，免得它扎手，再把灯罩收好。']],
    flag:[['旗手的遗骸','他到死都没放下这面旗。'],['','旗上绣着沉钟的纹样。那时候，生者听钟声报时，死者随钟声安息。'],['','你撕下一角褪色的旗，收了起来。']],
    beads:[['','骨龛前摆着一串念珠，每颗珠子上都刻着名字。'],['祷文','“钟啊，请带走我们的火，别让它们在黑暗里发冷。”'],['','你把念珠收了起来。']],
    journal:[['典狱长的手记','「这本渡桥名册，我从头念到尾。今晚翻过最后一页，认出了我的名字。」'],['典狱长的手记','「第三声之后，该我走了。我锁上钟舌，从桥上借了一盏火。那孩子还有人在等，我明早就还。」'],['典狱长的手记','「又借了一盏。再多留一晚。」纸上密密麻麻，全是同一句话。']]};
  const WHO={'守钟人':'#8be1ce','烛叟':'#ffcf86','沉钟典狱长':'#ffb16f','小幽灵':'#dfeaff','守锁兽':'#e2ad6b','溺灯':'#a8ec88','无名旗手':'#d8b3ff','墙上的刻痕':'#b8c4ca','旗手的遗骸':'#d8b3ff','典狱长的手记':'#e6c078','祷文':'#d8cfb8'};
  // 五张地图参考死亡细胞的“生态区”：每张有自己的配色、远景、墙饰、机关和敌人涂装；两张之间是篝火驿站，商人用余烬换补给
  const THEMES={
    prison:{sky:[[0,'#070c12'],[.45,'#0e1b27'],[.72,'#13283a'],[1,'#0b141c']],farKind:'town',far:'#10202d',win:'224,161,98',mist:'19,37,50',mid:'arches',arch:'#132230',shaft:['150,210,224','255,200,140'],
      wall:['#1c2a37','#21303e','#192734','#101a22'],stone:['#2e3f4b','#2a3a46','#34464f','#18232c'],floor:['#2b3b47','#26343f','#304250','#16212a'],top:['#6d8274','#3e504b'],ledge:['#7f957f','#4a5c57'],pil:'#273540',moss:['#2f5a3c','#3f7048'],fog:'140,180,190',light:'#ffab5a',
      props:['torch','torch','cage','banner','banner','door','crack'],floorProps:['stone','stone','grass','grass','grass','bone','skull','pot'],fore:['chain','chain','roots'],bell:true,lantern:true},
    rest:{banner:['#5b2427','#6b4a2f'],sky:[[0,'#0b0a0c'],[.5,'#17130f'],[.8,'#221a12'],[1,'#100c09']],farKind:'town',far:'#1a1510',win:'255,180,100',mist:'34,26,18',mid:'arches',arch:'#1f1813',shaft:['255,210,160','255,190,120'],
      wall:['#2a221c','#2f2620','#261e19','#15100c'],stone:['#43372d','#3e3229','#4a3d32','#1f1812'],floor:['#3a2f26','#342a22','#40342a','#1a140f'],top:['#8a7356','#4d3f30'],ledge:['#a08a68','#5a4a38'],pil:'#3a2e25',moss:['#4a5a2c','#5a6a34'],fog:'220,170,120',light:'#ffb35a',
      props:['torch','torch','banner','crack'],floorProps:['stone','grass','pot','pot'],fore:['chain','roots'],lantern:true},
    sewers:{banner:['#2f4a2a','#4a3a22'],sky:[[0,'#050b08'],[.5,'#0b1812'],[.8,'#0f2219'],[1,'#07100c']],farKind:'tunnel',far:'#0b1a13',win:'150,230,120',mist:'12,30,20',mid:'pipes',arch:'#10221a',shaft:['150,230,160','190,240,140'],
      wall:['#192a20','#1e3025','#16261c','#0c1610'],stone:['#2b3c31','#27372d','#314336','#151f18'],floor:['#27372d','#223228','#2d3f33','#121c16'],top:['#5f8a4f','#344f36'],ledge:['#79a165','#43603c'],pil:'#22342a',moss:['#3f6f2f','#5a8f3a'],fog:'110,200,100',light:'#a8f070',
      props:['pipe','pipe','moss','torch','crack','pipe'],floorProps:['stone','grass','puddle','puddle','bone'],fore:['chain','roots','roots'],lantern:true,flame:['#3f9a3a','#9be36a','#eaffc8'],
      guard:{tabard:'#3f5f2f',tabardDark:'#26391c',armor:'#5f6b5a',armorHi:'#8d9a86',helm:'#6b7866'},archer:{cloak:'#3d4a2a',cloakDark:'#29331c',hood:'#4a5a33',eye:'#a6ff6a'}},
    ramparts:{sky:[[0,'#24183a'],[.2,'#4e2a52'],[.34,'#a8505a'],[.44,'#ea9462'],[.56,'#ffc985'],[1,'#ffd99a']],banner:['#8a2f3a','#2f4f7b'],outdoor:true,farKind:'ridge',far:'#2b1f36',win:'255,196,128',mist:'150,84,92',mid:'battle',arch:'#2a1f33',shaft:false,wallTop:318,
      wall:['#3a3446','#413a4d','#352f40','#221d2b'],stone:['#4c4558','#463f52','#524b5e','#26212e'],floor:['#3f3949','#393343','#453f4f','#1f1b27'],top:['#b39276','#5f5062'],ledge:['#c9a98a','#6f5f6b'],pil:'#3a3346',moss:['#4a6a3c','#5d8048'],fog:'255,170,130',light:'#ffb35a',
      props:['banner','slit','torch','slit','flag'],floorProps:['stone','grass','grass','grass','pot'],fore:['roots'],lantern:false,
      guard:{tabard:'#2f4f7b',tabardDark:'#1d3150',armor:'#7a8088',armorHi:'#aab3ba'},archer:{cloak:'#5a3d3a',cloakDark:'#3d2826',hood:'#6a4844'}},
    ossuary:{banner:['#3b2a4f','#5b2440'],sky:[[0,'#0a0710'],[.5,'#150f20'],[.78,'#1e152c'],[1,'#0d0914']],farKind:'town',roofs:['spire','spire','spire','dome'],far:'#161022',win:'205,160,255',mist:'26,18,40',mid:'arches',arch:'#1a1427',skulls:true,shaft:['200,170,255','255,210,170'],
      wall:['#28222f','#2d2635','#241e2b','#14101a'],stone:['#3c3446','#383041','#423a4c','#1c1723'],floor:['#342f3f','#2e2939','#393345','#17131d'],top:['#9a8f7c','#4d4556'],ledge:['#b5a991','#5c5266'],pil:'#2d2738',moss:['#4a3f5a','#5c4f70'],fog:'170,140,215',light:'#ffcf86',spike:'#d8cfb8',
      props:['niche','niche','candle','cage','banner','crack'],floorProps:['bone','bone','skull','skull','candle','stone'],fore:['chain','chain','roots'],lantern:true,
      guard:{tabard:'#4b2f5f',tabardDark:'#2e1c3b',armor:'#6f6878',armorHi:'#a39cae',eye:'#c58bff'},archer:{cloak:'#3c3446',cloakDark:'#28222f',hood:'#4a4056',eye:'#d48bff'}},
    tower:{banner:['#6b2a22','#7b5a2a'],sky:[[0,'#0d0909'],[.45,'#1d1211'],[.72,'#2c1915'],[1,'#140c0a']],farKind:'clock',far:'#1e1411',win:'255,170,90',mist:'44,24,18',mid:'gears',arch:'#1d1310',shaft:['255,190,140','255,160,100'],
      wall:['#2e2420','#342924','#2a201c','#170f0d'],stone:['#46382f','#41342c','#4c3e34','#21170f'],floor:['#3d3029','#372b24','#43352d','#1b120e'],top:['#a7803f','#5a4632'],ledge:['#c79a55','#6a5236'],pil:'#3a2d25',moss:['#5a4a2c','#6a5a34'],fog:'205,125,85',light:'#ffa04a',
      props:['torch','banner','gear','gear','door','crack'],floorProps:['stone','stone','bone','pot','skull'],fore:['chain','chain'],lantern:true,bell:true,
      guard:{tabard:'#7b4a2f',tabardDark:'#4f2c1d'},archer:{cloak:'#4b3a2c',cloakDark:'#33271d',hood:'#5b4634'}}};
  // 关卡数据：平台 [x, y, 宽]，敌人 [x, 脚下高度, 类型, 选项]，宝箱 [x, y]，尖刺 [x, 根数]，毒水 [x, 宽]，断崖 [起, 止]
  const REST={theme:'rest',n:'歇脚',name:'篝火驿站',en:'Campfire Waystation',w:1020,seed:777,rest:true,hpK:1,dmgK:1,exit:720,fire:250,shop:470,plats:[],ens:[],chests:[],spikes:[],acid:[],gaps:[]};
  // Each route has three landmarks. Keep the entrance, one signature obstacle and a short exit approach.
  const mainLevels=[
    {theme:'prison',chapter:1,chapterStart:true,name:'沉钟监牢',en:'Bellward Prison',w:3560,exit:3380,seed:20261101,hpK:1,dmgK:1,
      npc:795,mapStand:1690,lore:{x:3210,id:'carving'},bands:[[0,'监房','cells'],[1250,'钟井','well'],[2480,'祷堂','chapel']],
      plats:[[286,452,112,'timber'],[416,416,102,'timber'],[492,370,178],[800,295,205],[850,446,84,'timber'],
        [930,412,230,'timber'],[1050,494,70,'timber'],[1180,355,270],[1650,370,180],[1900,280,260],
        [2464,450,120,'timber'],[2620,422,122,'timber'],[2778,452,204,'timber'],[2900,280,240],[3070,197,95]],
      terrain:[[690,80,424],[1340,100,432]],steps:[[1900,466,44],[1948,452,44],[1996,438,48],[2048,424,56]],
      trenches:[[2140,90,26]],slopes:[[1900,210,480,424]],broken:[[2124,70]],gaps:[[1050,1120],[2530,2760]],
      movers:[[2540,365,112,118,0,4.6,0]],climbs:[[3060,195,465]],springs:[[3020,280,42]],
      ens:[[590,480,'guard',{sparring:true}],[900,295,'archer'],[1280,480,'guard'],[1740,370,'guard'],
        [2310,480,'shield'],[2830,480,'flyer'],[3225,480,'crawler']],
      traps:[{k:'tspike',x:1810,n:3,per:3,ph:.3},{k:'pendulum',x:2530,top:42,len:346,amp:.36,per:3.8,ph:0}],
      chestPlan:{relay:'spring',bridge:'heart',bridgeSlot:2},caches:[360,1460,2860],secrets:[[1630,FLOOR,'shard'],[3115,197,'embers']],
      spikes:[[2380,3]],acid:[],checks:[900,1550,2280,2910]},
    {theme:'sewers',chapter:2,chapterStart:true,name:'腐水下水道',en:'Rotwater Sewers',w:3730,exit:3550,seed:4242,hpK:1.35,dmgK:1.15,
      intro:'污水漫过旧路 · 看准喷口间歇，借浮台过水',mapStand:980,lore:{x:2100,id:'shade'},bands:[[0,'暗渠','drain'],[1240,'蓄水池','cistern'],[2490,'灯坟','nest']],
      plats:[[380,360,200],[1000,365,180],[1250,385,150],[1450,305,185],[1720,395,135],
        [1950,310,210],[2420,452,156,'grate'],[2842,448,150,'grate'],[3060,355,195],[3170,245,135]],
      terrain:[[710,90,426],[1820,95,430]],steps:[[2240,465,52],[2292,449,54],[2346,436,66]],slopes:[[2240,172,480,436]],
      trenches:[[2110,88,22]],broken:[[2100,108]],gaps:[[2460,2640,'acid'],[2790,2950,'acid']],spikes:[],acid:[[1280,90],[1980,90]],
      movers:[[2510,380,104,120,0,4.8,0],[2720,370,112,122,0,4.8,.5]],climbs:[[3210,244,454]],springs:[[3100,355,42]],
      ens:[[620,480,'guard'],[1140,480,'crawler'],[1500,480,'lurker'],[1690,480,'shield'],[2080,480,'bomber'],
        [2672,480,'guard'],[3260,480,'lurker'],[3410,480,'spear']],
      traps:[{k:'spout',x:1415,per:3.4,ph:.2,h:170},{k:'vent',x:2990,w:65,per:3,ph:0,h:210},{k:'spout',x:3290,per:3.2,ph:.5,h:180}],
      chestPlan:{relay:'dash',bridge:'flask',bridgeSlot:2},caches:[535,1605,3300],secrets:[[1560,FLOOR,'blue'],[3280,245,'shard']],checks:[1060,1930,3030]},
    {theme:'ramparts',chapter:3,chapterStart:true,name:'落日城墙',en:'Sunset Ramparts',w:3930,exit:3750,seed:9090,hpK:1.7,dmgK:1.3,
      intro:'风从城垛间灌进来 · 小心断崖与弩箭',mapStand:1370,lore:{x:3060,id:'flag'},bands:[[0,'城门','gate'],[1390,'城垛','wall'],[2700,'残塔','tower']],
      plats:[[420,360,200],[760,290,200],[886,448,98],[1180,370,205],[1760,360,165],
        [2240,335,120],[2680,355,160],[2780,239,105],[3090,330,190],[3310,265,165]],
      terrain:[[700,90,426],[1510,95,432]],steps:[[1940,465,52],[1992,448,56],[2048,432,68]],slopes:[[1940,176,480,432]],
      trenches:[[2140,72,24]],broken:[[2128,94]],gaps:[[940,1040],[2260,2398],[2524,2630]],spikes:[],acid:[],
      crumbles:[[2238,449,114],[2556,443,118]],climbs:[[2805,238,448]],springs:[[2710,355,42]],
      ens:[[600,480,'guard'],[850,290,'archer'],[1225,480,'spear'],[1830,480,'shield'],
        [2420,480,'crawler'],[2740,355,'archer'],[2970,480,'guard',{elite:true}],[3580,480,'guard']],
      traps:[{k:'wind',x0:2360,x1:2540,dir:-1,per:6,ph:0},{k:'ballista',x:3150,y:330,dir:-1,per:3.6,ph:.5}],
      chestPlan:{relay:'heart',bridge:'blade',bridgeSlot:1},caches:[665,1320,3430],secrets:[[1620,FLOOR,'relic'],[3550,FLOOR,'shard']],
      shortcut:{open:2850,door:520,dest:2690},checks:[1130,1740,2670,3260]},
    {theme:'ossuary',chapter:3,name:'骸骨墓窟',en:'Bone Crypt',w:4000,exit:3820,seed:6161,hpK:2.05,dmgK:1.45,
      intro:'骨龛里的蜡烛仍在燃烧 · 沿灯穿过暗室',mapStand:1620,lore:{x:1310,id:'beads'},bands:[[0,'骨廊','oss'],[1440,'龛室','niche'],[2600,'夜殿','nave']],
      plats:[[400,355,220],[1060,367,160],[1400,300,220],[1780,360,200],[2320,335,170],
        [2514,432,118],[2760,414,158],[3280,332,175],[3380,217,118]],
      terrain:[[650,95,426],[1740,85,434]],steps:[[2110,466,44],[2154,450,53],[2207,436,65]],slopes:[[2110,162,480,436]],
      trenches:[[2300,85,22]],broken:[[2288,106]],gaps:[[2410,2550]],spikes:[[1110,3],[2810,3]],acid:[],dark:[2150,4000],
      crumbles:[[2380,450,110]],climbs:[[3408,216,450]],springs:[[3310,332,42]],
      ens:[[570,480,'guard'],[1175,480,'crawler'],[1460,300,'archer'],[1890,480,'lurker'],
        [2070,480,'spear'],[2670,480,'caster'],[3220,480,'shield'],[3500,480,'guard']],
      traps:[{k:'jet',x:1510,y:FLOOR-24,dir:1,len:105,per:3,ph:0},{k:'jet',x:2700,y:FLOOR-24,dir:1,len:150,per:3,ph:.5},
        {k:'jet',x:3430,y:FLOOR-24,dir:-1,len:150,per:3,ph:0}],
      chestPlan:{relay:'flask',bridge:'heart',bridgeSlot:1},caches:[635,1380,3230],secrets:[[1430,FLOOR,'shard'],[3170,FLOOR,'blue']],checks:[990,1840,2220,2600,3090,3560]},
    {theme:'tower',chapter:4,chapterStart:true,name:'沉钟之巅',en:'Bell Spire',w:4100,exit:3920,seed:3131,hpK:2.4,dmgK:1.6,
      intro:'齿轮在头顶转动 · 找准落锤的节拍',mapStand:1280,lore:{x:3420,id:'journal'},bands:[[0,'齿轮廊','gears'],[1460,'钟腹','belly'],[2800,'钟舌','tongue']],
      plats:[[380,350,200],[980,350,200],[1300,290,220],[1650,360,200],[2010,305,190],
        [2270,370,152],[2415,452,165,'grate'],[2640,422,162,'grate'],[2860,450,140,'grate'],[3100,350,175],
        [3260,235,130]],
      terrain:[[650,100,428],[1510,95,430]],steps:[[2060,464,50],[2110,448,56],[2166,435,62]],slopes:[[2060,168,480,435]],
      trenches:[[2280,86,24]],broken:[[2270,110]],gaps:[[2470,2920]],spikes:[[1130,4],[1940,4]],acid:[],
      movers:[[2510,383,110,0,-64,4.2,0],[2780,350,116,0,-66,4.2,.5]],
      climbs:[[3290,234,455]],springs:[[3130,350,42]],
      ens:[[555,480,'guard'],[1060,480,'crawler'],[1320,290,'archer'],[1920,480,'spear'],
        [2350,370,'archer'],[3010,480,'guard'],[3410,480,'shield']],
      traps:[{k:'piston',x:1420,w:72,per:3.4,ph:0},{k:'piston',x:3020,w:75,per:3.2,ph:.25},
        {k:'vent',x:3220,w:64,per:3,ph:0,h:200},{k:'pendulum',x:3610,top:40,len:360,amp:.42,per:3,ph:0}],
      chestPlan:{relay:'blade',bridge:'flask',bridgeSlot:2},caches:[605,1840,3500],secrets:[[1680,FLOOR,'shard'],[3360,FLOOR,'relic']],checks:[980,1660,2400,3420]}
  ];
  const CHAPTERS=[
    {name:'第一章 · 灰烬囚牢',story:[['守钟人','牢门后面是守锁兽，它守着离开牢狱的路。','cells'],['守钟人','它曾替我看门。别恨它，它早就忘了自己在守什么。']]},
    {name:'第二章 · 沉入腐水',story:[['','旧钥匙打开了水闸。水没过驿站外的石阶，带出许多和阿苓手里一样的纸灯。','cistern'],['','脚边横着半支长篙。你把它往水里一送，一盏倒扣的纸灯翻了过来，顺着渠壁漂走。'],['小幽灵','（灯底都刻着名字。我记得师父拿一张册子念过，一个一个，送他们过桥。）'],['','纸灯忽然逆着水漂了回去。渠底有人叫它的名字。']]},
    {name:'第三章 · 遗忘之城',story:[['','顺着退水露出的石阶爬上城墙，回头还能望见灯队。它们在桥下打转，等着第三声钟。','wall'],['小幽灵','（小时候，师父总让我看城头。旗子上绣着门的那一面朝哪边，就往哪边走。）'],['','驿站的窗上一明一灭。城墙这头的旗绳还盘在钉子上，没人答它。'],['','旗绳另一头通往墓窟。那里埋着最后一位旗手，和他认得的每一户人家。','crypt']]},
    {name:'第四章 · 最后的钟声',story:[['','你把绣着门的旗角系上肩头。走进钟楼，迎面一阵风。旗角朝你身后的河湾扬起来。','spire'],['','窗外的桥头还停着那辆粥车。碗下垫着洗得发白的布，车旁搁了一只修钟的工具匣。'],['小幽灵','（钟楼顶上有一点绿光，隔着厚厚的灯罩，晃了两下。阿苓还在等我。）'],['','你也把灯晃了两下。满楼的齿轮一齐往前走了一格。']]}
  ];
  const CHAPTER_CODAS={
    lock:[
      ['', '闸边最后一截门链从钩上滑落。铜环碰了两声，一高，一低。'],
      ['小幽灵', '你睡吧。这一回，我替你把门留着。'],
      ['', '你扶起旁边送饭的小闸。门缝里递出来半截木楔，你接过来，用鞋跟一下下把它踩紧。'],
      ['', '一只搪瓷饭碗从门缝下推了出来，接着又是一只。里面有人说：「还有老周那只，他手慢。」'],
      ['', '你把旧钥匙裹进围巾。门里传来一声长长的鼻息，你踮着脚跨了过去。']
    ],
    brood:[
      ['', '闸边的石槽淌出一线清水。一盏卡在泥里的纸灯转了半圈，浮起来了。'],
      ['小幽灵', '你问水外面有没有路。看，头一盏已经出去了。'],
      ['', '你举起那片碎玻璃。绿光透过薄薄的灯纸，水面也亮了一小块。'],
      ['', '后面两盏却挤在旧拦网上。你拿玻璃挑开缠死的绳结，把松开的一角搭回石沿。'],
      ['', '两盏灯一前一后钻了过去。下游伸来一支长篙，轻轻一拨，让它们避开了礁石。']
    ],
    ramparts:[
      ['', '垛口挂着一面报信的小旗。你解开缠住它的旗绳，露出一张旧纸条：「有人过桥，请留灯。」'],
      ['小幽灵', '我把旗升上去。驿站那边，还有人等着看它呢。'],
      ['', '桥那边先开了一扇小窗。有人把油灯移到窗台上，朝报信旗晃了两下。'],
      ['', '一根拐杖探出阴影，敲了敲头一块桥板。老人才迈步。你一直攥着旗绳，直到他走进灯底下。']
    ],
    standard:[
      ['', '闸边的旧城旗翻了个面。折边里绣着一排小屋，你肩头的布条上也有一间。'],
      ['小幽灵', '我带这间去钟楼。等钟响了，就把有门的这一面朝着城。'],
      ['', '长旗最末有一间没绣门的小屋。底下夹着张布签：「若无人来认，就歇我这里。」落款也空着。'],
      ['', '你从围巾边抽出一根青线，穿过旗手留下的针。三针，两根门柱，一道门楣。门里亮着一点火。'],
      ['', '最后一阵风过去。闸边的旗垂下来，小屋也轻轻贴回你的肩头。']
    ]
  };
  // 首领：名字、登场 / 倒下对白、名号卡（title 大字、sub 小字）、二阶段提示、场地氛围色 tint、击败后留下的珍藏 drop
  const BOSSES={
    lock:{name:'守锁兽 · 铜壳',hp:540,title:'守 锁 兽',sub:'铜壳 · 牢门最后的看守',color:'#e2ad6b',tint:'40,62,86',drop:'key',rage:'胸口的巨锁崩开了——守锁兽发狂了',
      intro:[['','铁门后传来沉重的呼吸。锁链拖过石板，一步，一步。','beast'],['守锁兽','{s:……门……不能开……}'],['小幽灵','（它胸口挂着一把巨锁。锁下，守钟人的旧钥匙还在晃。）'],['守锁兽','{s:火……}{b:留下！}']],
      again:[['守锁兽','……门……不开……']],
      down:[['守锁兽','……锁……松了……'],['','它伏在地上，像一只终于能睡觉的老狗。旧钥匙从它颈间滑落。'],['','你拾起钥匙。牢门深处，传来久违的水声。']]},
    brood:{name:'腐潮母巢 · 溺灯',hp:800,title:'溺 灯',sub:'腐潮母巢 · 吞下千盏灯的水底之物',color:'#a8ec88',tint:'34,74,40',drop:'glass',rage:'灯罩碎裂——溺灯的火烧得更旺了',
      intro:[['','水面鼓起一个巨大的泡。一盏比房子还大的灯，从污水里浮了上来。','nest'],['溺灯','{w:留下来……水会替你记住……所有名字……}'],['小幽灵','（灯身上缠满被丢弃的灯罩。每一只，都曾有人提着回家。）'],['溺灯','{w:你的火……也沉下来吧……}']],
      again:[['溺灯','……又……浮上来了……']],
      down:[['溺灯','水……之外……还有路吗……'],['','灯罩一只只松开，漂向远处。水退了，露出通往城墙的阶梯。'],['','灯底留下一片碎玻璃，还带着一点温热的绿光。']]},
    standard:{name:'无名旗手 · 归骨',hp:1210,title:'无 名 旗 手',sub:'归骨 · 城卫最后的旗',color:'#d8b3ff',tint:'60,34,92',drop:'ribbon',rage:'残旗燃起了灵火——旗手不再后退',
      intro:[['无名旗手','站住。{b:旗还在，城就没有失守。}','banner'],['小幽灵','（他的盔甲碎了，旗也破了，可握旗的手一点也没松。）'],['无名旗手','我记不得自己守的是谁……但这面旗，不能倒。'],['无名旗手','后退。不然，就倒下。']],
      again:[['无名旗手','你又回来了。很好。']],
      down:[['无名旗手','我想起来了……我守的，是{g:他们回家的路}。'],['无名旗手','钟楼……还在等。替我……把旗带过去。'],['','旗手松开旗杆。你撕下一条布系在围巾上，它朝着钟楼的方向飘。']]},
    warden:{name:'沉钟典狱长',hp:1580,title:'沉钟典狱长',sub:'锁住钟声的人',color:'#ffb16f',tint:'96,48,14',drop:'chain',rage:'典狱长敲响了头顶的钟',intro:TALK.boss,again:TALK.boss2,down:TALK.bossDown}
  };
  // 首领房：钟火在 245，走过 500 触发登场；开打后身后 gate 处落下铁闸、东侧 seal 封住，打倒首领才都打开
  function bossRoom(kind,chapter,theme,hpK,dmgK,seed,name,en){return{theme:theme,n:'第'+['一','二','三','四'][chapter-1]+'章 · 首领',chapter:chapter,arena:true,bossKind:kind,name:name,en:en,w:1500,seed:seed,hpK:hpK,dmgK:dmgK,checkpoint:245,trigger:500,gate:300,seal:1350,bell:kind==='warden'?880:null,plats:[[360,362,130],[1000,362,140]],ens:[[800,480,'boss']],chests:[],spikes:[],acid:[],gaps:[]};}

  const way=i=>Object.assign({},REST,{restNo:i,chapter:Math.min(4,i+1)});
  const [prison,sewers,ramparts,ossuary,tower]=mainLevels;
  const STAGES=[
    prison,bossRoom('lock',1,'prison',1,1,8101,'锁门兽庭','The Gatekeeper'),way(0),
    sewers,bossRoom('brood',2,'sewers',1.35,1.15,8102,'溺灯蓄水池','The Drowned Nest'),way(1),
    ramparts,way(2),ossuary,bossRoom('standard',3,'ossuary',2.05,1.45,8103,'无名者祭场','The Last Standard'),way(3),
    tower,bossRoom('warden',4,'tower',2.4,1.6,8104,'沉钟之心','The Silent Bell')
  ];
  // A lamp normally stands on the lower path. The two raised lamps share the route's existing masonry.
  const lampLevels={
    prison:[{},{},{},{y:452}],
    sewers:[{},{},{sentry:'scout'}],
    ramparts:[{},{},{},{sentry:'guard'}],
    ossuary:[{},{},{y:436},{},{sentry:'guard'},{}],
    tower:[{},{sentry:'scout'},{},{}]
  };
  const WAYFARERS={
    prison:{id:'mason',name:'补桥石匠',x:400,y:480,gift:['knife',2],
      lines:['刚才管子里那两下，是你？我每晚下工敲一遍。钟停这么久，头一回有人应我。',
        '那年桥上有个孩子，也把灯晃了两下给她爹看。水退后，我只捡到一个空灯罩。渡渠的婆婆替她收着。',
        '收下这两把飞刀。顺着木板往东，给门边的灯续上火，就能去渡渠。你要是见着那孩子，跟她说，桥已经补好了。'],
      again:'听。管口现在有回音了。你往东走，我在这头替你听着。'},
    sewers:{id:'ferrier',name:'渡渠婆婆',x:1864,y:430,gift:['frost',1],
      lines:['石匠托我看着的空灯罩还拴在船头。你去右边水道下层看看，提梁上有半截小辫绳。','这只寒霜铃给你。水里的东西围上来时，贴近了再摇，够你脱身。'],
      again:'等河水退些，我就把那些空灯一盏盏送上岸。'},
    ramparts:{id:'runner',name:'送信旗卒',x:1544,y:432,
      lines:['我替人跑了半辈子信。这封最轻，信里只有一句话：「爹，给我留碗汤。」','收信的就在驿站。等这阵风过去，我还得去一趟。纸打湿了，话我记得。'],
      again:'「给我留碗汤。」你听，我一字都没忘。'},
    ossuary:{id:'tender',name:'守龛人',x:928,y:480,
      lines:['每年有人来认领骨灰，我就从这一排取下一只碗。没人来认的，我也给添灯油。','这只小碗是空的。有个做父亲的托我留个位，我答应他，等孩子自己回来拿。'],
      again:'慢点走，小心脚边。这里有些名字只刻在碗底。'},
    tower:{id:'ringer',name:'修钟匠',x:875,y:480,gift:['bomb',1],
      lines:['那辆粥车是我的。白天送粥，晚上修钟。你听，轮轴还在转，有人把钟舌拴死了。','带上这罐火油。我去把轮轴上的锈磨掉。你松开那把锁，剩下的交给我。'],
      again:'敲完别急着走。把手贴在钟壁上，最后一下回声，比耳朵听得久。'}
  };
  // Extend at clear strips of floor. Keep the widths of pits, platforms and encounter arenas intact.
