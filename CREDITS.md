# 项目署名与素材来源

工程沿用 **Monster0227** 的项目署名。最早可见的提交 `7ac9b13` 使用这一作者名。此后的开发记录包含 Codex 辅助实现的游戏逻辑、剧情、界面、试验工具和内容制作。提交者信息只能说明工程收录过程，无法据此确定每项作品的最终权利人。许可状态见同目录的 [LICENSE](LICENSE)。

## 25 张游戏插画

下列路径相对 `dist/assets/images/`。编号只是来源记录，完整清单和素材本身都在交付包内。

| 用途 | 文件 | 收录与本次处理 |
| --- | --- | --- |
| 钟楼标题画 | `bellwatch.webp` | 旧项目随 `7ac9b13` 收录的 JPEG。本版按原尺寸转为 WebP |
| 第一批引灯人 | `characters/lamp.webp`、`bell.webp`、`bow.webp` | `4bf5437` 收录。保留卡面上方的头像，去掉下方旧属性文字 |
| 第二批引灯人 | `characters/iris.webp`、`moth.webp`、`kite.webp` | 本版以旧版引灯人的角色造型和灯火纹章为参考，使用 OpenAI 图像生成工具分别制作霜灯织女、赤羽巡夜人和逐风信使，再转为方形 WebP |
| 序章、驿站与五片地牢 | `scenes/furnace.webp`、`lampworks.webp`、`ossuary.webp`、`prison.webp`、`quay-belfry.webp`、`quay.webp`、`ramparts.webp`、`rest.webp`、`sewers.webp`、`tower.webp` | `b1aca54` 收录，沿用原文件 |
| 灰道横竖屏 | `scenes/ash-gallery.webp`、`ash-gallery-tall.webp`、`ash-vault.webp`、`ash-vault-tall.webp` | `701fdf5` 收录。本版按原尺寸重编码 |
| 铸钟与归途 | `scenes/dawn-bank.webp`、`dawn-bridge.webp`、`dawn-valley.webp`、`foundry-bell.webp` | `c5fd020` 收录。本版重编码，保留透明通道 |

旧版插画的原作者、生成记录或外部分发授权文件没有随 6.2 项目一起提供。上表保留了可查到的文件来源。公开发行前需要另行核实这些材料，以及产品和实况所需的授权范围。

## 其余画面与声音

- 本版为安装图标绘制了带火种的铜钟，矢量源文件为 `dist/assets/images/logo.svg`。三个 PNG 尺寸位于 `dist/assets/icons/`。场景、主角动作、敌人、道具和密室的实时图形由 `src/paint/` 等模块在 Canvas 绘制。
- [22 首器乐曲目与文件名](dist/assets/music/LICENSE.md) 随游戏提供。作曲数据和合成代码由项目的 `tools/compose_quay_score.py`、`score_waterways.py`、`score_wall_and_crypt.py`、`score_clocktower.py` 和 `score_lantern_variations.py` 构成。歌曲均能从所附乐谱重新渲染。短音效由浏览器现场合成。
- 画面与菜单使用系统字库。游戏运行无需外部字体、统计服务或远程素材。浏览器回归只在开发时使用 Playwright Core。
