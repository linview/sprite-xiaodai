# magic-xiaodai 情绪 Sprite + Reaction Bot

[![Live Demo](https://img.shields.io/badge/live%20demo-GitHub%20Pages-brightgreen)](https://linview.github.io/sprite-xiaodai/)
![version](https://img.shields.io/badge/version-3.0.0-0052cc)
![dependencies](https://img.shields.io/badge/dependencies-0-green)
![bundle](https://img.shields.io/badge/min%20bundle-4.7_MB-9cf)
![sprite](https://img.shields.io/badge/sprite-320%C3%97364%20%C2%B7%206%20themes-orange)

> 同一个角色、6 种情绪，每主题一张 32 帧 GIF（5 秒循环直挂）。
> 一个 `<script>`、三行代码，让产品里出现一个「能对消息做出反应」的动画头像——预载零闪白、中英文情绪识别、零依赖单文件。

| 等待中 `waiting` | 工作中 `working` | 问答中 `answering` |
| :---: | :---: | :---: |
| ![waiting](gif/waiting_32.gif) | ![working](gif/working_32.gif) | ![answering](gif/answering_32.gif) |

| 疑惑中 `confused` | 抱歉ing `apologizing` | 崩溃中 `overwhelmed` |
| :---: | :---: | :---: |
| ![confused](gif/confused_32.gif) | ![apologizing](gif/apologizing_32.gif) | ![overwhelmed](gif/overwhelmed_32.gif) |

## 特性

- **GIF 按主题直挂**：每主题一张 `{theme}_32.gif`（320×364，透明背景），浏览器原生循环自播，无 JS 也能挂（`<img src>` 即可用）。
- **预载零闪白**：素材预载完成才算就绪，切换是从缓存原子换 `src`——未预载主题先空 `src` 不发请求，预载完成后落位，首屏与切换全程无白底闪烁。
- **排队后写覆盖**：连续情绪请求按到达顺序排队，后到的覆盖先到的（不交错、不回跳），业务高频触发也稳定。
- **消息情绪识别**：内置中英文规则词表（45 场景实测全命中），`classifier` 可插拔换自己的模型。
- **事件协议**：`emotion` / `error` 事件全程可观测，`reactToMessage` 返回 `{ emotion, matched, score, from }` 四键契约。
- **零依赖、零构建**：运行时只需要 `xiaodai.js` + `gif/` 目录；极简交付包整体 4.5 MB。

## 快速开始

```html
<script src="xiaodai.js"></script>
<div id="avatar"></div>
<script>
  const bot = new XiaodaiReactionBot(document.getElementById('avatar'), {
    basePath: 'gif/',      // 素材目录（约定寻址：{basePath}{theme}_32.gif）
    theme: 'answering'     // 初始情绪
  });

  bot.preloader.warmup();                   // 可选：全主题暖机，切换零等待
  bot.reactToMessage('这是什么意思？');      // 消息驱动 → 识别情绪切主题
  bot.request({ emotion: 'working' });      // 业务事件直接切主题
</script>
```

组件会把 `#avatar` 设为 320×364 并自动开始播放。想先看效果：

**[在线演示](https://linview.github.io/sprite-xiaodai/)** —— 每次 push 到 `main`，GitHub Actions 自动把演示页发布到 GitHub Pages：[首页](https://linview.github.io/sprite-xiaodai/) · [Reaction Bot 演示](https://linview.github.io/sprite-xiaodai/#/bot)

或者本地跑（页面需 HTTP 打开，`file://` 下素材加载受同源策略限制）：

```bash
git clone https://github.com/linview/sprite-xiaodai.git && cd sprite-xiaodai
python3 -m http.server 8000
# http://localhost:8000  首页 + 主题总览     http://localhost:8000/#/bot  Reaction Bot 演示
```

## 获取

| 方式 | 说明 |
|---|---|
| **轻量交付**（推荐） `4.7 MB` | `xiaodai.js` + `gif/` 纯运行时，解压即接：[v3.0.0 min zip](https://github.com/linview/sprite-xiaodai/releases/tag/v3.0.0) |
| **演示交付** `4.9 MB` | min + 两个演示页 + 文档正文，开箱即看 Reaction Bot：[v3.0.0 min-bot zip](https://github.com/linview/sprite-xiaodai/releases/tag/v3.0.0) |
| **标准交付** `34.8 MB` | GIF 素材 + 页面 + 全部文档，一条命令重建：`python3 tools/release.py --zip` |
| **完整工程仓** | `git clone`，含 v2 帧驱动留档素材与插值管线，是唯一事实来源 |

三档差异详见 [docs/发布SOP.md](docs/发布SOP.md)；全部发布档见 [Releases](https://github.com/linview/sprite-xiaodai/releases)。

## API 速览

`xiaodai.js` 是 UMD 单文件：浏览器里挂全局（`XiaodaiReactionBot` / `XiaodaiAgent` / 命名空间 `Xiaodai`），Node / 打包器里走 CommonJS。

### `XiaodaiReactionBot` —— 编排器（大多数场景只需要它）

| 常用方法 | 说明 |
|---|---|
| `reactToMessage(text)` | 识别情绪 → 切主题，返回 `{ emotion, matched, score, from }` |
| `request({ emotion })` | 业务事件直接切主题（排队后写覆盖） |
| `setEmotion(id)` | 手动切主题 |
| `preloader.warmup(cb)` | 全 6 主题暖机，之后切换零等待零闪白 |
| `on(evt, fn)` / `off(evt, fn)` | 事件订阅（`reaction` / `emotion` / `error`） |
| `getState()` / `destroy()` | 状态查询与生命周期 |

### `XiaodaiAgent` —— 播放器

只做一件事：GIF 直挂 + 预载缓存 + 原子换 `src`。适合只要「按主题挂头像」不要识别层的场景。

v2 帧驱动 API（`Planner` / `playPhrase` / `cadence` / `liveliness` / `seed`…）在 v3 不存在，见 [docs/design/system_architecture_v3.0.md](docs/design/system_architecture_v3.0.md) §4。完整选项、事件载荷、React/Vue 接入见 [docs/使用文档.md](docs/使用文档.md)。

## 文档

| 你想做的事 | 打开 |
|---|---|
| 把角色接进自己的产品 | [docs/使用文档.md](docs/使用文档.md) |
| 继续迭代这个包（v3 架构与协议） | [docs/design/system_architecture_v3.0.md](docs/design/system_architecture_v3.0.md) |
| 出一版瘦身交付包 | [docs/发布SOP.md](docs/发布SOP.md) |
| 听研发故事（v1→v4 稳定化踩坑实录） | [docs/研发过程纪实.md](docs/研发过程纪实.md) |

## 项目结构

```
xiaodai-sprite-release/
├── xiaodai.js                  ★ 交付程序：manifest + XiaodaiAgent + XiaodaiReactionBot（单文件）
├── gif/                        ★ 6 张守成 GIF（{theme}_32.gif，320×364，5s 循环）
├── manifest.json               ★ 资源清单（唯一来源，已内联进 xiaodai.js）
├── index.html                  单页 SPA：首页（#/）+ Reaction Bot 演示（#/bot）
├── preview-reaction-bot.html   独立演示页
├── src/                        可迭代源码：xiaodai-agent.js / xiaodai-reaction-bot.js / demo/
├── tools/                      构建 · 发布：build.mjs / release.py / pack_min.py
├── tests/                      回归校验：verify.mjs（运行时逻辑 42 项）/ verify_assets.py（素材门禁 8 项）
├── sheets/                     v2 帧驱动留档素材（WebP 终裁留档 + PNG sheet，不随交付档发布）
├── releases/                   已定版交付包归档（随仓库留档）
└── dist/                       发布产物（tools/release.py 生成，可随时删除重建，不入库）
```

★ = 运行时只需这三样。

## 开发

```bash
node tools/build.mjs            # src/ → xiaodai.js + index.html + preview-reaction-bot.html
node tests/verify.mjs           # 运行时逻辑校验（42 项）
python3 tests/verify_assets.py  # 素材门禁（8 项：尺寸/帧数/时长/透明/sha256 基线）
python3 tools/release.py --zip  # 发布：预检 → 构建 → 组装三档 → 自检 → dist/RELEASE.json
```

- 运行时：**无任何依赖**。
- 构建与校验：Node ≥ 16（无第三方包）；Python 3 + Pillow（仅素材门禁，建议 pyenv 3.11.13）。
- `xiaodai.js` 与两个 HTML 都是生成物，不要手改——改 `src/**` 或 `manifest.json` 后重新 `node tools/build.mjs`。
- v2 素材管线（16 帧稳定化 / sheet 生成）已随守成档封存留档，见 git 历史与 `docs/研发过程纪实.md`。

## 质量保障

- 两条回归校验任一失败即 exit 1，可直接挂 CI：`tests/verify.mjs`（词表 45 场景、守界反例、预载排队协议、可插拔识别器、destroy/error 路径）+ `tests/verify_assets.py`（GIF 尺寸/帧数/逐帧时长/透明索引、sha256 对照 POC 字节基线、WebP 留档自洽）。
- 高危单字消歧铁律：错/累/烦/难/忙/困/急 等歧义单字不进词表，必须双字以上词组收词（ISSUE-20261220-001 后补防误报守界断言）。
- E2E 浏览器实测三入口全通过：消息驱动（`reactToMessage`）/ 主题切换（`request`）/ 无 JS 纯 `img` 直挂；暖机后切换零闪白（18/18）。

## 版本历史

| 版本 | 内容 |
|---|---|
| **v3.0.0** | 守成 GIF 档交付：每主题一张 32 帧 GIF 直挂（5s 循环），响应层工程化（预载零闪白 / 排队后写覆盖 / 事件协议 / 可插拔识别器），45 场景词表全命中闭环 issue #4 情绪辨识度目标；v2 帧驱动 API 退役为留档 |
| v2.0.2 | 工具清理：移除管线死输出与 manifest 幽灵引用，校验脚本集中到 `tests/` |
| v2.0.1 | 修复：`request()`/`reactToMessage()` 情绪切换静默失效（issue #2）、`playPhrase()` 反馈联动窗口期误抛（回归 §9）；归档与 release 资产重建 |
| v2.0 | 交付包重整：单文件 `xiaodai.js`、单页 SPA、透明资产重建、双回归校验、三类文档 |
| v1.3 | 情绪顿挫感：`CADENCE` 语义标注、`setCadence()`、短语 41→46 |
| v1.2 | `XiaodaiReactionBot`：随机短语编排、安全边界切换、情绪识别 |
| v1.1 | 16 帧稳定版（v4）纳入主包 |
| v1.0 | 6 主题 × 8 帧原版 + `XiaodaiAgent` |

v3 设计与协议见 [docs/design/system_architecture_v3.0.md](docs/design/system_architecture_v3.0.md)；v2 完整变更见 [docs/开发文档.md](docs/开发文档.md) 第 13 节。
