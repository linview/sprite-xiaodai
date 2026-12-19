# magic-xiaodai 情绪 Sprite + Reaction Bot

[![Live Demo](https://img.shields.io/badge/live%20demo-GitHub%20Pages-brightgreen)](https://linview.github.io/sprite-xiaodai/)
![version](https://img.shields.io/badge/version-2.0.2-0052cc)
![dependencies](https://img.shields.io/badge/dependencies-0-green)
![bundle](https://img.shields.io/badge/min%20bundle-1.7_MB-9cf)
![sprite](https://img.shields.io/badge/sprite-320%C3%97364%20%C2%B7%206%20themes-orange)

> 同一个角色的 6 种情绪 × 16 帧稳定 sprite，封装成**零依赖、单文件**的前端 JS 包。
> 一个 `<script>`、三行代码，让产品里出现一个「会呼吸、有顿挫、能对消息做出反应」的动画头像。

| 等待中 `waiting` | 工作中 `working` | 问答中 `answering` |
| :---: | :---: | :---: |
| ![waiting](gif/waiting_16_stable.gif) | ![working](gif/working_16_stable.gif) | ![answering](gif/answering_16_stable.gif) |

| 疑惑中 `confused` | 抱歉ing `apologizing` | 崩溃中 `overwhelmed` |
| :---: | :---: | :---: |
| ![confused](gif/confused_16_stable.gif) | ![apologizing](gif/apologizing_16_stable.gif) | ![overwhelmed](gif/overwhelmed_16_stable.gif) |

## 特性

- **6 种情绪主题**：每种 16 帧稳定版素材（8 个关键动作 + 8 张插值过渡帧），帧位模型与稳定化管线全部工程化。
- **不循环、像活人**：46 条「动作短语」加权随机编排，逐帧连续、相邻两帧索引差恒 ≤ 1，切主题只发生在关键帧边界——永不跳帧。
- **情绪顿挫感**：眨眼 / 偷看类微表情压到 ×0.5~0.8，由衷赞许 / 衷心道歉类确认状态拉到 ×1.25~2.0，只改时长、不改帧序。
- **消息情绪识别**：内置中英文规则识别（疑问 → 问答中、道歉 → 抱歉ing……），可用 `persona.classifier` 接自己的模型。
- **可复现的随机**：全部随机来自同一个 mulberry32 种子，同 seed 同编排，方便调试与 A/B 对照。
- **零依赖、零构建**：运行时只需要 `xiaodai.js` + `sheets/`；极简交付包整体 1.7 MB。

## 快速开始

```html
<script src="xiaodai.js"></script>
<div id="avatar"></div>
<script>
  const bot = new XiaodaiReactionBot(document.getElementById('avatar'), {
    theme: 'answering',   // waiting / working / answering / confused / apologizing / overwhelmed
    liveliness: 0.7,      // 活跃度 0~1
    seed: 20261212        // 随机种子，同种子可复现同一套编排
  });

  bot.reactToMessage('这是什么意思？');   // 识别情绪 → 安全切主题 → 播放 reaction 短语
</script>
```

组件会把 `#avatar` 设为 320×364 并自动开始播放空闲微动作。想先看效果：

**[在线演示](https://linview.github.io/sprite-xiaodai/)** —— 每次 push 到 `main`，GitHub Actions 自动把轻量交付包（2.6 MB，与 [releases/](releases/) 同一份产物）发布到 GitHub Pages：[首页](https://linview.github.io/sprite-xiaodai/) · [Reaction Bot 演示](https://linview.github.io/sprite-xiaodai/#/bot)

或者本地跑（演示页需 HTTP 打开，`file://` 下截图画布与 sheet 会被同源策略挡住）：

```bash
git clone https://github.com/linview/sprite-xiaodai.git && cd sprite-xiaodai
python3 -m http.server 8000
# http://localhost:8000  首页 + 总览     http://localhost:8000/#/bot  Reaction Bot 演示
```

## 获取

| 方式 | 说明 |
|---|---|
| **轻量交付**（推荐） `2.6 MB` | WebP sheet（12 主题）+ 演示页 + 文档：`releases/v2.0.1/xiaodai-sprite-min.zip` |
| **极简交付** `1.7 MB` | 只要 Reaction Bot 时用（6 张 16 帧 WebP + `xiaodai.js`，无页面）：`releases/v2.0.1/xiaodai-sprite-min-bot.zip` |
| **标准交付** `38 MB` | PNG sheet（12 主题，opaque + alpha）+ 页面 + 文档，一条命令重建：`python3 tools/release.py --zip` |
| **完整工程仓** `153 MB` | `git clone`，含上游原图、插值管线、单帧图与预览 GIF，是唯一事实来源 |

三档差异（WebP 编码、有无 8 帧主题 / opaque 图层等）详见 [docs/发布SOP.md](docs/发布SOP.md)。

## API 速览

`xiaodai.js` 是 UMD 单文件：浏览器里挂全局（`XiaodaiReactionBot` / `XiaodaiAgent` / 命名空间 `Xiaodai`），Node / 打包器里走 CommonJS。

### `XiaodaiReactionBot` —— 编排器（大多数场景只需要它）

| 常用方法 | 说明 |
|---|---|
| `reactToMessage(text)` | 识别情绪 → 安全边界切主题 → 播 reaction 短语 |
| `request({ emotion, phrase })` | 不跳变地切情绪 / 点播短语（等关键帧边界） |
| `playPhrase(name)` / `pause()` / `start()` / `stop()` | 手动控制 |
| `setLiveliness(v)` / `setSpeed(v)` / `setSeed(s)` | 活跃度 / 播放速度 / 换种子 |
| `setCadence(cfg)` / `setPersona(p)` | 调顿挫区间 / 换人设与自定义识别器 |
| `on(evt, fn)` / `getState()` / `destroy()` | 事件与生命周期 |

事件：`frame` `phrase` `reaction` `emotion` `cadence` `config` `persona` `play` `pause` `stop`。

### `XiaodaiAgent` —— 播放器

只做一件事：把 sprite sheet 的第 N 格显示出来。适合自己编排帧序、播放 8 帧原版主题等场景。

完整选项、事件载荷、React/Vue 接入与 `.d.ts` 风格类型声明见 [docs/使用文档.md](docs/使用文档.md)。

## 文档

| 你想做的事 | 打开 |
|---|---|
| 把角色接进自己的产品 | [docs/使用文档.md](docs/使用文档.md) |
| 继续迭代这个包（架构、不变量、迭代指南） | [docs/开发文档.md](docs/开发文档.md) |
| 出一版瘦身交付包 | [docs/发布SOP.md](docs/发布SOP.md) |
| 听研发故事（v1→v4 稳定化踩坑实录） | [docs/研发过程纪实.md](docs/研发过程纪实.md) |

## 项目结构

```
xiaodai-sprite-release/
├── xiaodai.js                  ★ 交付程序：manifest + XiaodaiAgent + XiaodaiReactionBot（单文件）
├── sheets/                     ★ 24 张 sprite sheet（6 主题 × {8,16} 帧 × {opaque,alpha}）
├── manifest.json               ★ 资源清单（唯一来源，已内联进 xiaodai.js）
├── index.html                  单页 SPA：首页（#/）+ Reaction Bot 演示（#/bot）
├── preview-reaction-bot.html   独立演示页
├── src/                        可迭代源码：xiaodai-agent.js / xiaodai-reaction-bot.js / demo/
├── tools/                      构建 · 发布：build.mjs / release.py / pack_min.py / fix_alpha.py …
├── tests/                      回归校验：verify.mjs（运行时逻辑 29 项）/ verify_assets.py（素材像素 9 项）
├── build.py enhance.py promote16.py      素材管线（Python）
├── raw/  interp-experiment/    上游原图（AI 生成网格图 / 中间帧）与 16 帧稳定化管线
├── frames*/  gif/              单帧图与预览 GIF（可由管线重新生成）
├── releases/                   已定版交付包归档（随仓库留档）
└── dist/                       发布产物（tools/release.py 生成，可随时删除重建，不入库）
```

★ = 运行时只需这三样。

## 开发

```bash
node tools/build.mjs            # src/ → xiaodai.js + index.html + preview-reaction-bot.html
node tests/verify.mjs           # 运行时逻辑校验（29 项）
python3 tests/verify_assets.py  # 素材像素级校验（9 项）
python3 tools/release.py --zip  # 发布：预检 → 构建 → 组装三档 → 自检 → dist/RELEASE.json
```

素材管线（改了原图或稳定化脚本才需要，按序全跑）：

```bash
python3 build.py && python3 enhance.py
python3 interp-experiment/build16_stable_v4.py && python3 tools/make_gif16.py
python3 promote16.py && python3 tools/fix_alpha.py
```

- 运行时：**无任何依赖**。
- 构建与校验：Node ≥ 16（无第三方包）；Python 3 + Pillow / numpy / scipy（仅素材管线）。
- `xiaodai.js` 与两个 HTML 都是生成物，不要手改——改 `src/**` 或 `manifest.json` 后重新 `node tools/build.mjs`。

## 质量保障

- 两条回归校验任一失败即 exit 1，可直接挂 CI：`tests/verify.mjs`（帧序连续性、短语收尾、顿挫区间、识别样例、RNG 可复现、bot 实跑）+ `tests/verify_assets.py`（sheet 与单帧逐像素一致、alpha 边缘残留、v4 稳定化指标）。
- 三条不可违反的不变量：**帧序**（相邻帧索引差 ≤ 1，含 16↔1 环接）、**帧位**（偶数位关键帧 / 奇数位插值帧）、**素材**（新插值必须过 v4 稳定化 + `fix_alpha.py`）。
- 素材管线确定性已实测：干净副本从上游原图跑完全流程，403 个资产文件与交付包逐字节一致。

## 版本历史

| 版本 | 内容 |
|---|---|
| v2.0.2 | 工具清理：移除管线死输出与 manifest 幽灵引用，校验脚本集中到 `tests/` |
| v2.0.1 | 修复：`request()`/`reactToMessage()` 情绪切换静默失效（issue #2）、`playPhrase()` 反馈联动窗口期误抛（回归 §9）；归档与 release 资产重建 |
| v2.0 | 交付包重整：单文件 `xiaodai.js`、单页 SPA、透明资产重建、双回归校验、三类文档 |
| v1.3 | 情绪顿挫感：`CADENCE` 语义标注、`setCadence()`、短语 41→46 |
| v1.2 | `XiaodaiReactionBot`：随机短语编排、安全边界切换、情绪识别 |
| v1.1 | 16 帧稳定版（v4）纳入主包 |
| v1.0 | 6 主题 × 8 帧原版 + `XiaodaiAgent` |

完整变更见 [docs/开发文档.md](docs/开发文档.md) 第 13 节。
