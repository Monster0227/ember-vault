# 《渡灯谣》与《两下灯影》游戏配乐

以下 22 段器乐为《余烬地牢》编曲和合成，随游戏提供。旋律、弦乐、木管、拨弦、鼓声与房间回响均由乐谱和合成器渲染。本清单仅涵盖当前包中的 22 首录音和所附乐谱。项目署名沿用 Monster0227，音乐资料与代码来源列在[素材记录](../../../CREDITS.md)。

本包供项目接收方在本地随游戏播放、重制和验收。配乐及其源文件的权利由各自权利人保留。未附独立再发行、提取后使用、公开直播、实况视频或商业授权。涉及这些用途时，先核对项目已有协议。详见[项目权利与使用说明](../../../LICENSE)。

| 场景 | 曲目 | 文件 |
|---|---|---|
| 主页 | 两下灯影 | menu.mp3 |
| 序幕 · 石桥灯坊 | 河湾晚钟 | quay-bell.mp3 |
| 序幕 · 桥上的孩子 | 两下灯影的应答 | quay-procession.mp3 |
| 序幕 · 钟舌上锁 | 锁链的影 | quay-warden.mp3 |
| 序幕 · 焚炉、灰道与苏醒 | 灰下的回音 | quay-furnace.mp3 |
| 焚炉教学、跑酷 | 灰里的早晨、越过风口 | furnace.mp3 |
| 沉钟监牢 | 钥匙夜巡 | prison.mp3 |
| 腐水下水道 | 木桨分水 | sewers.mp3 |
| 落日城墙 | 垛口来风 | ramparts.mp3 |
| 骸骨墓窟 | 石龛长明 | ossuary.mp3 |
| 沉钟之巅 | 五拍登楼 | tower.mp3 |
| 篝火驿站 | 温着的汤 | rest.mp3 |
| 首领入场 | 门后的呼吸 | arena.mp3 |
| 守锁兽 | 铜锁与回锤 | lock.mp3、lock2.mp3 |
| 溺灯 | 水底合唱 | brood.mp3、brood2.mp3 |
| 无名旗手 | 风中的断旗 | standard.mp3、standard2.mp3 |
| 沉钟典狱长 | 放开钟舌 | epic-boss.mp3、warden2.mp3 |
| 结尾与字幕 | 还有一盏 | ending.mp3 |


所有配乐为 24 kHz 双声道 MP3。游戏直接播放打包好的音乐，不需要联网或安装音频工具。

## 灯火组曲

本版保留旧旋律的主题，加入独立谱写的转调乐段、问答乐句和尾声。监牢从 G 小调转到降 B 大调，末段用 G 多利亚调式。城墙由六拍芦管换成四拍圆号。钟楼在钟琴声中穿插拨弦，第二段由木管应答。片尾从河湾晚钟的动机写到破晓，约 88 秒。

篝火驿站分别从 0、20、42.326 和 62.326 秒开始。跑酷从焚炉曲的 34.947 秒进入《越过风口》，后两段共 32 小节，组合六拍与四拍。上次播放位置只在本次页面内保留。替换这些曲子时，请同时更新游戏脚本的入口时间。

全曲按乐句保留强弱起伏，用 FFmpeg 的 EBU R128 测量整体响度后统一调整增益。随包 22 首曲目总时长约 21 分 14 秒，每首整体响度在 -24.6 至 -22.1 LUFS 之间，最高真峰值为 -8.6 dBTP。

## 重建配乐

编辑和重建配乐需要 Python 3、NumPy 和带有 libmp3lame、ebur128 的 FFmpeg。可让 FFmpeg 位于 PATH 中，或把环境变量 FFMPEG 设为该可执行文件的完整路径。可设置 EMBER_MUSIC_OUT 将文件写到另一个目录。

在项目根目录运行以下命令，省略曲名可重建全套音乐。

```sh
python -m pip install -r tools/requirements.txt
python tools/compose_quay_score.py --list
python tools/compose_quay_score.py --check
python tools/compose_quay_score.py --out work/music prison sewers ramparts ossuary tower
```

基础旋律保存在 compose_quay_score.py 和各地区的 score_*.py 中。score_lantern_variations.py 包含新版配器、转调乐段、跑酷乐谱和混音实现。
不指定输出目录时将更新游戏内的 MP3。建议先渲染到独立目录检查。每一首曲目编码完成后才会替换目标文件，更新游戏内曲目后运行 `npm run build` 同步离线清单和单文件。
