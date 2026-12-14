# 余烬地牢 6.3 开发说明

## 运行结构

网页由 `dist/index.html`、`dist/css/ember.css`、`dist/js/title-scene.js` 和 `dist/js/ember.js` 组成。游戏使用 Canvas 2D 呈现场景和角色，界面使用原生 DOM。资源地址经统一的 `asset` 和 `sceneSrc` 解析。没有 CDN 或运行时依赖。

`src/order.json` 给出加载顺序。新增模块时登记一次。`tools/integrate-engine.cjs` 逐一核对源文件，注入软件包版本，在同一个严格模式闭包中拼接和解析脚本，生成 `dist/js/ember.js`。在 `engine-core.js` 或 `src/` 里修改代码后运行 `npm run sync:engine`。构建时会检查遗漏和重复的文件。运行时没有模块下载，双击也能用。

| 入口 | 用途 |
| --- | --- |
| `engine-core.js` | 对象池、输入队列、角色动作状态机、连续碰撞检测 |
| `src/session.js`、`preferences.js` | 存储回退、全局状态与改键 |
| `src/input.js`、`gamepad.js`、`panels.js` | 键盘、触控、手柄、焦点与对话框隔离 |
| `src/roads.js`、`terrain.js`、`vaults.js` | 主线地图、地形、密室进度和解谜 |
| `src/collection.js`、`journal.js`、`inventory.js` | 跨局传说、单次旅程手记和行囊 |
| `src/player.js`、`combat.js`、`skills.js`、`items.js` | 输入缓冲、打击判定、技能与道具跟踪 |
| `src/roster.js`、`courier.js`、`trials.js` | 同伴解锁、逐风邮路与试炼 |
| `src/archive.js`、`journey-save.js`、`menu.js` | 导入、导出、场景快照、旧存档迁移与恢复 |
| `src/audio.js`、`dialogue.js`、`story.js`、`ending.js` | 分轨混音、对话音型、场景过渡和结局 |
| `src/paint/`、`frame.js`、`boot.js` | 画面、固定步长更新与启动 |
| `src/offline.js`、`tools/site.cjs` | 离线副本、应用清单及离线缓存版本 |

正式页面公开的 `window.EmberGame` 只含冻结的版本号。页面没有展览模式、跳关接口或可写的玩家对象。离线游戏的代码和本地存档仍在玩家设备上。版本隔离不防止玩家主动修改本地文件。

- `STAGES` 是主线关卡顺序。练习场和独立跑酷使用独立配置。探索区由地形、灯台、巡逻敌人、机关、宝箱、暗室、路人和背景组成。
- `step` 每秒执行 60 次。一次刷新最多追赶三步。高刷新率屏幕不会重复绘制同一世界状态。切换房间、分辨率或界面时仍立即重绘。暂停页和静止菜单降低绘制频率。
- `draw` 按背景、地形、实体、前景和提示分层绘制。场景基于已有插画、程序化角色及按区域缓存的建筑细节。片尾、字幕和结算延续同一组镜头。按是否送回灯罩、是否修好粥车，展示不同的河湾情景。
- `showTrialReport` 汇总单场时间、累计时间、受伤与闪避。计时不含倒计时、暂停、转场或战后选择。试炼不写主线和选关记录。

- `postCourse` 定义三段邮路，普通跳跃、二段跳、移动台、塌板与主线共用物理。`postStep` 按落地平台激活绿旗并单独记成绩，主线和选关存档均不写入。`layRafters` 为五张探索地图增加可选高路，奖励与领取标记同步写入。
- `itemLock` 为火油罐和飞刀选择目标。`advanceOil` 处理地面油火、附着燃烧和持续伤害。新加的冰轮、回火和迎风跃分别见 `rime`、`rekindle`、`gust`。

## 密室和主路地形

- `shapeCrossing` 从桥灯左侧的固定基点生成阶梯、升降台、碎板和高处入口支路。灯台与宝箱使用实际台面高度。旧存档按灯序、箱位及密室索引恢复，保留主路长度和原来的检查点坐标。
- `CHAMBERS` 定义房间、平台、机关序列和藏品。`vaultBuild` 从该层的暗门创建局部运动状态。`updateSecretRoom` 使用同一物理引擎，处理跳跃、机关、落脚点和跌落恢复。进入密室时主路上的角色、敌人和投掷物暂停，旅程时间继续计算。暂停或读图会同时冻结密室。
- `run.found` 中的 `s层号:门号` 沿用旧版的 open 和 true 两种状态，分别对应已发现和已领取。`vault层号:门号` 保存完成步骤数，`paired层号` 记录整层追加奖励。每次改变同时写入入口快照。重新进入时从入口复位，落脚点和机械相位只在室内临时保存。

## 保存与恢复

浏览器中 `ember:save` 与 `ember:selected-save` 分别保存主线和选关，`ember:previous-main` 保留上一份主线。继续游戏先迁移旧地图坐标与探索网格，再恢复楼层、补给、已领收益、首领阶段及路标。v9 中的 `e` 是楼层入口快照，`supplies` 与可选的 `floor` 描述继续时的现场。关卡重试与钟火复活使用不同的恢复策略。

导出包格式为 `ember-vault` 第 1 版。只导入规定的游戏字段。解析时校验体积、值类型、角色、技能、道具、坐标和试炼记录。用户确认后批量写入，出现存储错误会尝试逆序回滚。禁用存储时使用当前标签页的临时副本。导入导出都在本机完成。

角色通过累计通关数、旧档已用同伴和邮路纪录派生。新字段 `company`、`post` 可省略。对应浏览器键为 `ember:bearers` 和 `ember:relay-post`。导入取最快、最少跌落和最多信印，旧成绩不会覆盖更好的新成绩。6.0 主线、选关、试炼和旧角色选择会在初始化时参与兼容处理。

`coach`、`roadLessons` 和 `exportedBy` 是导出格式 1 的可选字段。教学标记按逻辑或、位掩码按位或合并。写入过程中遇到配额不足会回滚已写字段。`codex.lore.wall_层号_门号` 跨周目记录已读的密室遗物。迁移和导入只从实际领取过的记录推导收藏，打开暗门或操作机关不会提前解锁。

## 构建与离线使用

`npm run build` 生成 `余烬地牢-6.3.html`。也可在同步后运行 `node tools/pack-offline.cjs 目标文件.html` 指定路径。打包脚本会拒绝未同步的引擎。页面把 25 张 WebP 和 22 首 MP3 放在主体末尾的非执行数据块中。启动只转出一张封面。后续按需生成 Blob URL，移除对应节点，并复用已有地址。优先使用 `Uint8Array.fromBase64`，旧浏览器分块回退。

单文件的 Blob 和 HTTP 资源使用 Web Audio 播放。单独打开 `dist/index.html` 走音频元素路径，以适应磁盘文件读取限制。后者受系统音量和媒体进度回调频率影响。跑酷循环从 34.947 秒开始。页面关闭后释放播放和媒体缓存。

本地服务只监听 `127.0.0.1`。默认端口 8844，可通过 `PORT` 调整。端口不同会使用不同的浏览器存储。`node tools/serve-local.cjs 余烬地牢-6.3.html` 可测试单文件。服务器限制 Host、资源名单和 GET / HEAD，提供单段字节范围、ETag 校验、CSP 及 MIME 嗅探保护。单文件的可执行内联脚本通过 SHA-256 摘要授权。

应用图标、网页清单和离线工作线程仅供托管的目录版使用。缓存名由作用域和内容摘要组成。安装完成再清理同一作用域的老缓存。入口导航优先联网检查，断网时读缓存。删除离线副本不清空存档。静态部署时需把完整 `dist/` 放到同一站点下的专用目录，使用 HTTPS。部署后应将分享图片的相对地址换成该站点的绝对地址，再同步清单。此包没有配置对外发布地址。

`tools/web-assets.cjs` 是运行时资源名单。`npm run verify` 核对交付清单。`npm run release` 依次同步脚本、生成清单并输出 HTML 与 UTF-8 ZIP。ZIP 中保留两个 Unix 启动脚本的执行位。`SOURCE_DATE_EPOCH` 可指定 ZIP 的统一日期。把 `release/`、`work/`、浏览器缓存、开发依赖和历史原型排除在交付包之外。

## 回归测试

`tests/instrument.cjs` 使用相同的源文件列表和专门的测试尾段生成 VM 脚本。`tests/fixture.cjs` 先将指定的 HTML 和当前正式打包结果做完整字节比较，再另写临时测试页。测试接口不会追加到 `dist/` 或正式 HTML，也不需要用字符串定位或截断游戏脚本。

- `browser-release.cjs`、`browser-payload.cjs`、`browser-media.cjs`、`browser-audio-compat.cjs`、`browser-books.cjs`、`browser-upgrade.cjs` 和 `browser-pwa.cjs` 使用实际交付页面。逐项覆盖不可变版本句柄、键盘焦点和无脚本提示、首屏、两种解码路径下的 47 份原始资源、音频循环、缺少 Web Audio 或播放被拦截时的恢复、窄屏、升级、缓存中断重试和断网重开。
- `browser-gamepad.cjs` 在正式页面注入模拟 Gamepad 输入，然后在临时测试页核对运动和三组技能。`browser-ui.cjs`、`browser-resume.cjs`、`browser-story.cjs` 等需要观察角色或关卡内部状态的用例均使用测试页。设置 `PREVIOUS_HTML` 可以增加旧档 JSON 导入回归。

常规测试由 `tools/test-all.cjs` 汇总。直接运行 `node tests/check-ember.js` 可单独检查玩法。添加 `--routes` 测试探索与旧档，添加 `--campaign` 测试连续主线，添加 `--campaign --duels` 测试全部单场与连战。引擎测试里通过 VM 暴露内部函数，完整路线用普通移动、战斗和交互输入推进。

- 密室回归通过 `tests/vault-paths.cjs` 的键盘控制器完成，检查主路五处高台、十间密室和练习间。控制器通过正常按键操作，测试可直接设置房间起点。在 60 和 120 次每秒两种模拟步长下检查六位同伴。
- `node tests/browser-vault.cjs 游戏文件.html` 将角色放在各面裂墙前并隔离外敌，实际开墙、进门、切换地图、解谜、领取和返回。四种触屏窗口另验交互、跳跃与地图，房间内的连续走跳使用键盘控制器。
- `EMBER_HERO` 可选 `lamp`、`bell`、`bow`、`iris`、`moth` 或 `kite`。主线驱动的 `EMBER_CYCLE` 取 0 至 4。用 `EMBER_SEED` 固定随机种子。
- `BROWSER_PATH` 可指定 Chrome 或 Edge 可执行文件。设置 `SHOTS` 可保留验收截图。设置 `PREVIOUS_DIST` 可从另一版本的 dist 读入旧版网页，进行同源升级测试。
- `node tools/test-browsers.cjs 游戏文件.html` 验证指定的交付文件。浏览器测试中使用隔离配置，文件模式断网运行。战斗和主线使用可控的动画时钟，声音、静音及刷新回调另用真实时间检查。
- `node tests/browser-story.cjs 游戏文件.html --lantern --cinema` 让支线、对白和字幕自动完整播放。通关后提取实际显示过的独立对白，在十种窗口尺寸下逐字检查正文、姓名和按钮之间是否重叠。
- `node tests/browser-items.cjs 游戏文件.html` 在有补给的测试场景中，用键盘和触控释放道具，检查火区、暂停、飞刀、冻结和回血。
- `node tests/browser-post.cjs 游戏文件.html` 检查触控二段跳、跌落、暂停、全程 18 枚信印、信使解锁、奖励和主线存档隔离。
- `node tests/browser-resume.cjs 游戏文件.html` 用新建的隔离配置完全关闭并重启浏览器，核对进度和路标。另在禁用存储的页面中导出临时存档，验证原存档保持不变。结束后清理这次测试专用的浏览器配置。
- `node tests/browser-vault-transfer.cjs 旧版6.2.html 余烬地牢-6.3.html` 在两个临时浏览器配置间实际导出、导入旅程。检查已取与仅开门两种状态、升级后集齐一对的奖励和读档后的返回位置。
- `node tests/browser-upgrade.cjs 旧版目录 新版文件.html` 使用随机空闲端口，仅在进程内切换网页版本。测试结束关闭本机服务，不接触日常浏览器配置。

触屏输入、屏幕尺寸和手柄由浏览器模拟。仍需在实体手机和应用内置浏览器上分别核验音频、手势、持续帧率和下载行为。
## 可选的配乐检查

从根目录运行 `python tests/check-music.py`，可检查曲名、缺失依赖提示和失败时的目录保护。加上 `--render-all` 可以在临时目录重制全部曲目并逐首比对 SHA-256。编码器、系统和数值库不同，输出字节可能不同。测试不会替换游戏资源。环境准备见[曲目与重制说明](dist/assets/music/LICENSE.md)。
