# magic-xiaodai 情绪 Sprite + Reaction Bot

同一角色、6 种情绪（等待中 / 工作中 / 问答中 / 疑惑中 / 抱歉ing / 崩溃中）、每组 16 帧稳定版素材，
封装成**零依赖、单文件**的前端 JS 包：46 条动作短语随机编排，逐帧连续不跳帧，带情绪顿挫感。

```html
<script src="xiaodai.js"></script>
<div id="avatar"></div>
<script>
  const bot = new XiaodaiReactionBot(document.getElementById('avatar'), { theme: 'answering' });
  bot.reactToMessage('这是什么意思？');   // 识别情绪 → 切主题 → 播放 reaction 短语
</script>
```

## 先看哪里

| 你想做的事 | 打开 |
|---|---|
| 看效果、调参数 | [`index.html`](index.html)（首页 + 演示）或 [`preview-reaction-bot.html`](preview-reaction-bot.html)（纯演示） |
| 接进自己的产品 | [docs/使用文档.md](docs/使用文档.md) |
| 继续迭代这个包 | [docs/开发文档.md](docs/开发文档.md) |
| 出一版瘦身交付包 | [docs/发布SOP.md](docs/发布SOP.md)（一键：`python3 tools/release.py --zip`） |
| 听研发故事 | [docs/研发过程纪实.md](docs/研发过程纪实.md) |

## 包内容

| 路径 | 内容 | 运行时必需 |
|---|---|---|
| `xiaodai.js` | 程序：资源清单 + `XiaodaiAgent` + `XiaodaiReactionBot` | ✅ |
| `sheets/` | 24 张 sprite sheet（6 主题 × {8 帧, 16 帧} × {opaque, alpha}） | ✅（默认用 alpha） |
| `manifest.json` | 资源清单（`xiaodai.js` 已内联，这份是唯一来源） | — |
| `index.html` | 单页 SPA：首页（`#/`）+ Reaction Bot 演示（`#/bot`） | — |
| `preview-reaction-bot.html` | 独立保留的演示页，与 `index.html` 互相引用 | — |
| `frames/` `frames_alpha/` | 8 帧原版单帧（48 + 48） | — |
| `frames16/` `frames16_alpha/` | 16 帧稳定版单帧（96 + 96） | — |
| `gif/` | 预览 GIF / WebP（bot 运行时不使用） | — |
| `raw/` | 8 帧上游：6 张 4×2 网格原图 | — |
| `interp-experiment/` | 16 帧上游原图（49 张）、v4 稳定化脚本、报告、v4 GIF | — |
| `build.py` `enhance.py` `promote16.py` | 素材管线（Python） | — |
| `src/` | 可迭代源码：`xiaodai-agent.js`、`xiaodai-reaction-bot.js`、`demo/` 页面片段 | — |
| `tools/` | `build.mjs`（构建）、`make_gif16.py`、`fix_alpha.py`、`pack_min.py`（WebP 精简包）、`release.py`（发布流水线）、`verify.mjs`、`verify_assets.py` | — |
| `dist/` | **发布产物**（三档 + zip + `RELEASE.json`），由 `tools/release.py` 生成，可随时删除重建 | — |
| `docs/` | 三类文档 + `images/` 配图 | — |

## 常用命令

```bash
node tools/build.mjs            # src/ → xiaodai.js + index.html + preview-reaction-bot.html
node tools/verify.mjs           # 运行时逻辑校验（24 项）
python3 tools/verify_assets.py  # 素材像素级校验（9 项）

# 发布：预检 → 构建 → 组装三档 → 自检 → dist/RELEASE.json（加 --zip 顺带打包）
python3 tools/release.py --zip

# 素材管线（改了原图或稳定化脚本才需要）
python3 build.py && python3 enhance.py
python3 interp-experiment/build16_stable_v4.py && python3 tools/make_gif16.py
python3 promote16.py && python3 tools/fix_alpha.py
```

依赖：Node ≥ 16（构建与逻辑校验，无第三方包）；Python 3 + Pillow / numpy / scipy（素材管线与素材校验）。
运行 `xiaodai.js` 本身**不需要任何依赖**。

## 版本

v2.0 —— 单文件 `xiaodai.js`、单页 SPA、透明资产重建（`tools/fix_alpha.py`）、回归校验脚本、三类文档。
完整变更见 [docs/开发文档.md](docs/开发文档.md) 第 13 节。
