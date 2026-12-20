---
title: "magic-xiaodai 情绪 Sprite + Reaction Bot 系统架构"
version: "v1.0"
status: "✅ 设计完成"
created: "2026-12-20"
version_notes:
  - "v1.0 首次成文：对交付版本 2.0.1 的 as-built（按现状如实描摹）架构描述，覆盖程序链路 / 素材链路 / 运行时 / 发布 / 质量保障五个视角"
version_history:
  - "v1.0 初始版本（as-built，对应交付版本 2.0.1）"
---

# magic-xiaodai 情绪 Sprite + Reaction Bot · 系统架构 v1.0

## 目录

- [1. 架构概述](#1-架构概述)
- [2. 总体架构](#2-总体架构)
- [3. 数据模型：manifest](#3-数据模型manifest)
- [4. 帧位模型与三条不变量](#4-帧位模型与三条不变量)
- [5. 运行时设计](#5-运行时设计)
- [6. 素材管线设计](#6-素材管线设计)
- [7. 构建与发布架构](#7-构建与发布架构)
- [8. 质量保障架构](#8-质量保障架构)
- [9. 已知限制与演进方向](#9-已知限制与演进方向)
- [10. 术语表](#10-术语表)

---

## 📋 文档概述

本文档是 magic-xiaodai 情绪 Sprite + Reaction Bot 的**系统架构方案**，描述当前（交付版本 2.0.1）的实际架构，即 as-built 文档：系统如何分成素材与程序两条构建链路、运行时如何分层、数据如何建模、质量如何保障。它回答「为什么这样设计、各部分如何协作」，逐文件的接口与操作细节见 [开发文档](../开发文档.md)，接入方法见 [使用文档](../使用文档.md)，发布流程见 [发布 SOP](../发布SOP.md)。

阅读本文档前，先记住三条**不可违反的不变量**（见 [第 4 章](#4-帧位模型与三条不变量)），它们是全部架构决策的边界条件。

---

## 1. 架构概述

### 1.1 系统定位

同一角色的 6 种情绪主题（waiting / working / answering / confused / apologizing / overwhelmed），封装成**零依赖、单文件**的前端 JS 包：一个 `<script>` 引入 `xiaodai.js`，配 `sheets/` 目录，产品里即可出现一个「会呼吸、有顿挫、能对消息做出反应」的动画头像。

两类使用者、两份消费面：

| 使用者 | 消费面 |
|---|---|
| 接入方（前端工程师） | `xiaodai.js` + `sheets/`（运行时仅此两样） |
| 迭代者（本仓库程序员 / AI） | `src/` 源码、`manifest.json`、素材管线、构建与校验工具 |

### 1.2 设计约束

架构由四条约束塑形，后续演进不得破坏：

1. **零依赖**：运行时不引入任何第三方库、不需要构建工具；`xiaodai.js` 是 UMD 单文件（浏览器挂全局、Node / 打包器走 CommonJS）。
2. **永不跳帧**：任何时刻相邻两帧索引差 ≤ 1（含 16↔1 环接）。这是视觉可信度的底线，由帧位模型 + 短语展开算法 + 安全边界切换共同保证。
3. **manifest 单一事实来源**：`manifest.json` 是素材与主题的唯一权威描述，`xiaodai.js` 内联的就是它；改清单必须重新构建。
4. **工程仓不做破坏性瘦身**：上游原图、插值管线、单帧图、预览 GIF、源码、校验脚本在仓库内全量保留；瘦身只发生在发布产物（`dist/`）里，随时可删可重建。

### 1.3 交付形态

| 档位 | 目录 / 获取方式 | 体积 | 内容 |
|---|---|---|---|
| 标准交付 | `dist/release-full/` | 38 MB | PNG sheet（12 主题 × opaque/alpha）+ 页面 + 文档 |
| 轻量交付 | `dist/release-min/` | 2.6 MB | WebP sheet（12 主题）+ 页面 + 文档 |
| 极简交付 | `dist/release-min-bot/` | 1.7 MB | 仅 6 张 16 帧 WebP 透明 sheet + `xiaodai.js`，无页面 |
| 在线演示 | GitHub Pages（CI 自动发布轻量档） | — | 首页 + Reaction Bot 演示 |
| 完整工程仓 | `git clone` | 153 MB | 唯一事实来源 |

---

## 2. 总体架构

### 2.1 架构总图

系统由「素材链路」与「程序链路」两条独立构建链路汇合到 `manifest.json` 这一事实来源，再经发布流水线投影出三档交付：

```mermaid
flowchart LR
  subgraph 素材链路["素材链路（Python）"]
    A1["raw/ 网格原图<br/>6 张 4×2（AI 生成）"] --> A2["build.py ①切帧/去背"]
    A2 --> A3["enhance.py ②ping-pong"]
    A4["interp-experiment/raw/<br/>49 张 halfway 中间帧"] --> A5["build16_stable_v4 ③<br/>v4 稳定化"]
    A5 --> A6["make_gif16 ④ / promote16 ⑤"]
    A6 --> A7["fix_alpha ⑥<br/>透明资产重建"]
  end
  subgraph 程序链路["程序链路（Node ≥16）"]
    B1["src/xiaodai-agent.js<br/>XiaodaiAgent 播放器"] --> B3["tools/build.mjs"]
    B2["src/xiaodai-reaction-bot.js<br/>XiaodaiReactionBot 编排器"] --> B3
    B4["src/demo/* 页面片段"] --> B3
  end
  A7 --> M[("manifest.json<br/>+ sheets/ 等资产")]
  M --> B3
  B3 --> C1["xiaodai.js（UMD 单文件）<br/>index.html / preview 页"]
  C1 --> D["tools/release.py<br/>预检→构建→组装→自检"]
  D --> E1["release-full 38MB"]
  D --> E2["release-min 2.6MB"]
  D --> E3["release-min-bot 1.7MB"]
  D --> F["GitHub Pages 在线演示"]
```

图 2-1 总体架构：两条链路汇合于 manifest，经发布流水线投影成交付档

要点：

- **素材链路吃上游原图，产出资产与清单**；程序链路吃清单与源码，产出单文件程序与演示页。两条链路唯一交汇点是 `manifest.json`。
- ① 会**重写** manifest（丢掉 16 帧主题），因此 ① 之后 ②③④⑤⑥ 必须整链重跑——这是管线排序为强制序列的原因。
- 发布流水线把「工程完整性」与「交付体积」解耦：工程仓全量保留，瘦身只发生在 `dist/`。

### 2.2 运行时分层

```mermaid
flowchart TB
  U["接入方代码"] --> R["XiaodaiReactionBot（编排器）<br/>短语抽取 · 顿挫 · 识别 · 边界切换"]
  R -->|"agent.show(index)"| P["XiaodaiAgent（播放器）<br/>background-position 显示第 N 格"]
  P --> B["el.style<br/>backgroundImage / backgroundSize / backgroundPosition"]
  R -.->|"frame 事件转发 + 自有事件"| U
  M2[("XIAODAI_MANIFEST<br/>（内联于 xiaodai.js）")] --> R
  M2 --> P
  S[("sheets/*.png|webp<br/>sprite sheet")] --> B
```

图 2-2 运行时分层：编排器驱动播放器，播放器只操作一个元素样式

分层职责单一：播放器不理解情绪语义，编排器不理解像素渲染；两者只通过 `show(index)` 与 `frame` 事件交互。

---

## 3. 数据模型：manifest

`manifest.json` 是唯一事实来源，`xiaodai.js` 构建时原样内联为 `XIAODAI_MANIFEST`。路径全部相对包根。

### 3.1 顶层结构

| 字段 | 说明 |
|---|---|
| `frame` | 帧几何：`{ width:320, height:364, count:8, variants:{ '8':2560, '16':5120 } }` |
| `character_lock` | 角色锁定描述，生成中间帧时原样带进 prompt |
| `usage` | 使用约定（step 播放、ping-pong 说明、组件、变体切换） |
| `interpolation` | 插值纪律：`required_method:'stabilized'`、参考脚本、6 个获批 `_16` 主题 |
| `themes[]` | 12 个主题：6 个 8 帧（id=`<id>`）+ 6 个 16 帧（id=`<id>_16`，带 `base_id` 回指） |

### 3.2 主题条目

8 帧主题与 16 帧主题的字段差异：

| 字段 | 8 帧主题 | 16 帧主题 |
|---|---|---|
| `frames[i]` | `{ index, id, label, duration_ms, png, alpha }` | 同左 + `kind` ∈ keyframe / interpolated / reinterpolated |
| `pingpong_order` | 有（`[0..7,6..1]`，14 帧） | 无（`recommended_playback:'loop'`） |
| `continuity` | `adjacent_mae / loop_seam_mae / max_step` | — |
| `stabilization` | — | v4 稳定化指标（见 6.2） |
| `source_8f` | — | 对应 8 帧原版资源回指 |

两套主题并存的理由：8 帧是素材源头与降级路径（更小体积），16 帧是 Reaction Bot 的唯一素材（插值帧让动作连贯）。`apologizing_16` 第 11 帧是特例：`kind=reinterpolated`（重插值帧，替代原 k6），仍在关键帧槽位上。

### 3.3 交付态裁剪

交付档的清单**不允许引用本档没有打包的文件**（防演示页裂图）：`tools/release.py::trim_manifest` 会裁掉 `gif / webp_alpha / loop_gif / loop_webp_alpha / frames[].png|alpha / sheet_opaque`（按档位），并用裁剪后的清单在档内重新构建 `xiaodai.js`。发布自检逐条核对路径存在性。

---

## 4. 帧位模型与三条不变量

### 4.1 帧位模型

16 帧 sheet 的槽位角色（帧位 = 一帧在序列中的角色：关键帧还是插值帧）：

```
帧号(1-based):     1    2    3    4    5    6    7    8    9   10   11   12   13   14   15   16
类型:              k1   h1   k2   h2   k3   h3   k4   h4   k5   h5   k6   h6   k7   h7   k8   h8
逻辑关键帧编号:     0    -    1    -    2    -    3    -    4    -    5    -    6    -    7    -
内部索引(0-based):  0    1    2    3    4    5    6    7    8    9   10   11   12   13   14   15
```

换算纯函数（`Planner` 导出，可独立单测）：

```js
isKeyFrame(i)  = i % 2 === 0          // 偶数位（0-based）是关键帧
keyOfFrame(i)  = floor(i / 2) % 8     // 这一帧「属于」哪个关键帧
beatOfFrame(i) = ceil(i / 2) % 8      // 这一帧「正在走向」哪个关键帧（顿挫感用）
```

**拍（beat）**取 `beatOfFrame`：插值帧归属它正在走向的关键帧的拍（h1 属于 k2 的拍），顿挫感因此可以「提前进入、正常退出」。环接：第 16 帧（h8）的下一帧是第 1 帧（k1），展开算法用取模环绕。

### 4.2 三条不可违反的不变量

| # | 不变量 | 内容 | 机器保证 |
|---|---|---|---|
| 1 | 帧序 | 任何两条短语拼接、任何时刻切主题，相邻两帧索引差 ≤ 1（含 16↔1 环接） | `expandKeys()` 构造性保证 + 校验 §4/§8 枚举验证 |
| 2 | 帧位 | 偶数位（0-based）是关键帧、奇数位是插值帧；短语 `keys` 只用关键帧编号 0..7，收尾必须落在关键帧 | 校验 §2（帧位类型自洽）+ §4（收尾关键帧） |
| 3 | 素材 | 任何新的 8→16 / 8→32 插值必须先过 v4 稳定化，再过 `tools/fix_alpha.py`，才能进主包 | `verify_assets.py` §6（v4 指标门禁）+ manifest `interpolation.required_method` |

不变量 1 是其余一切的锚：顿挫感只改帧时长不改帧序，因此它对不变量 1 零影响——这是「顿挫」能安全存在的结构性原因。

---

## 5. 运行时设计

### 5.1 组件职责

**`XiaodaiAgent`（播放器，`src/xiaodai-agent.js`）** 只做一件事：把 sheet 的第 N 格显示出来。

- `show(index)`：`background-position = -(index × 320 × scale)px 0`，并发 `frame` 事件；
- `_initStyle()` 按当前主题帧数自适应 `background-size`（8 帧 2560px、16 帧 5120px，不写死宽度）；
- `setEmotion(id)` 预加载全部主题 sheet（切换不闪白）、重置到序列首帧——**立即切换**，可能视觉跳变；
- `seq / pos` 支持 loop（`0..n-1`）与 ping-pong（8 帧主题的 `pingpong_order`，规避 8↔1 硬循环接缝）。

**`XiaodaiReactionBot`（编排器，`src/xiaodai-reaction-bot.js`）** 内部创建并驱动一个 Agent（`playback:'loop'`、`autoplay:false`），也可通过 `options.agent` 注入已有实例。核心状态：`queue`（待播帧步骤）、`pending`（等待关键帧边界的一次性请求，单槽位）、`currentIndex / currentKey`、`currentPhrase / lastPhraseName`、`rng`、`cadence`、`persona`。

### 5.2 编排主循环

```
_tick()
  ├─ queue 空 → _nextPhrase()
  │    ├─ pending 存在 → _applyPending()
  │    ├─ 当前不在关键帧 → return（等下一拍）
  │    ├─ 停在 rest 关键帧且概率命中 → 插入 breath_pause（260~880ms 单帧呼吸停顿）
  │    └─ 否则加权抽一条 ambient 短语 → _enqueuePhrase()
  ├─ shift 一帧 → agent.show(index) → 发 cadence 事件
  └─ setTimeout(durationMs / speed)
        └─ 回调：pending 且当前在关键帧 → _applyPending()；再 _tick()
```

短语入队前会把「当前所在关键帧」拼在短语 `keys` 前再展开，真实轨迹以前置帧开始，任意两条短语的连接因此天然连续。

### 5.3 安全边界切换

业务切换情绪必须走 `request({ emotion })` / `reactToMessage()`：请求写入单槽 `pending`，**只在关键帧边界落地**（不跳帧、不回第 1 帧）；四个检查点全部用 `isKeyFrame(currentIndex)` 判定：

```mermaid
sequenceDiagram
  participant U as 接入方
  participant B as Bot
  participant A as Agent
  U->>B: request({emotion:'confused'})
  Note over B: 解析短语 → 写入 pending（单槽，后写覆盖先写）
  alt 当前恰在关键帧
    B->>B: 立即 _applyPending()
  else 在插值帧
    Note over B: 保持 pending，等定时器到点
  end
  Note over B: 每帧结束时检查：落在关键帧 → _applyPending()
  B->>B: _applyPending(): emotion ≠ baseId → setEmotion(保持当前帧号)
  B->>A: agent.show(同帧号，新主题 sheet)
  B-->>U: emotion 事件（切换完成）
  B->>B: 播放 reaction 短语
```

图 5-1 `request()` 安全边界切换时序

两个已修复的缺陷回归（校验 §8/§9 固化）：

- **issue #1**：`request()` 内提前改写 `baseId` 会让 `_applyPending()` 的对比恒为假，主题永不切换。现在 `baseId` 只由 `setEmotion()` 在落地时写入。
- **issue #2**：同 tick 内 `request(A)` → `playPhrase(B主题短语)` 会按旧主题抛「未知动作短语」。现在 `playPhrase()` 感知 `pending.emotion`（窗口期目标情绪）。

`setEmotion()` 是立即切换（默认回第 1 帧），保留为调试 / 初始化用途；业务路径一律走 `request()`。

### 5.4 顿挫感模型

顿挫感 = 给不同语义的帧施加不同的时长倍率，只改时长、不改帧序：

| 帧语义 | 类型 | 关键帧倍率 | 插值帧倍率 |
|---|---|---|---|
| 眨眼 / 偷看 / 微颔首（稍纵即逝的微表情） | micro | 0.50 ~ 0.80 | 0.55 ~ 0.85 |
| 由衷赞许 / 衷心道歉 / 叹气无奈（需要被确认的状态） | confirm | 1.25 ~ 2.00 | 1.10 ~ 1.35 |
| confirm 且短语 `intent` 与状态语义吻合 | intentBoost | 1.55 ~ 2.00 | 同 confirm 插值帧 |

语义标注存于 `CADENCE[baseId][beat]`（6 主题 × 8 拍）；`cadenceInfo()` 算区间，`sampleCadence()` 区间内均匀采样。与「关键帧随机停留」互斥（顿挫倍率非 1 时不再叠加随机停留），保证语义倍率不被冲出区间。

### 5.5 随机性

全部随机来自同一个 mulberry32（`makeRng(seed)`）：number 直接取整、string 走 FNV-1a 哈希、空值用当前时间。随机只作用在 7 个位置（抽短语 / 方向平局 / 呼吸停顿与否 / 停顿时长 / 帧时长抖动 / 关键帧停留 / 顿挫采样），**不做随机跳帧**。同一个 seed + 同一串调用顺序 = 完全相同的编排，支撑调试与 A/B 对照。

### 5.6 情绪识别

内置中英文规则识别（正则 + 优先级计分），可用 `persona.classifier` 替换为外部模型。`reactToMessage(text)` = 识别 → `request({ emotion })` → 播 reaction 短语，返回命中词与分数供埋点。

---

## 6. 素材管线设计

### 6.1 管线全貌

```mermaid
flowchart TD
  R1["raw/*.png<br/>6 张 4×2 网格原图"] -->|"① build.py<br/>切帧/去背/水印裁切"| F8["frames/ frames_alpha/<br/>sheets/(8f) gif/ manifest"]
  F8 -->|"② enhance.py"| PP["ping-pong 资源<br/>loop GIF/WebP + order"]
  R2["interp-experiment/raw/<br/>49 张 halfway 原图"] -->|"③ build16_stable_v4.py<br/>v4 稳定化"| V4["v4 sheet + report<br/>（中间产物）"]
  V4 -->|"④ make_gif16.py"| G16["v4 预览 GIF"]
  V4 -->|"⑤ promote16.py"| S16["sheets/(16f) frames16/<br/>manifest _16 主题"]
  S16 -->|"⑥ fix_alpha.py（必须最后）"| FA["透明资产重建<br/>alpha sheet / 单帧 / WebP"]
```

图 6-1 素材管线：① 重写 manifest 后 ②—⑥ 必须整链重跑

当前仓库只保留**上游输入**（`raw/` 6 张网格图、`interp-experiment/raw/` 49 张 halfway 图）与**被 manifest 引用的报告**（6 份 v4 report）；③④ 的中间产物（v4 sheet / GIF / check 图）已清理，重跑从 ③ 开始。管线确定性已实测：干净副本从上游输入跑完 ①→⑥，403 个资产文件与交付包逐字节一致。

### 6.2 v4 稳定化（现行版本）

AI 生成的中间帧存在人物缩放漂移、位移、光影不一致。稳定化版本演进（每一版都是被逐帧指出的问题逼出来的）：v1 质心配准 → v2 头宽归一 + 头顶锚定 → v3 双锚点非等比仿射 → **v4 分区等比 + 前景光影匹配**。v4 三步：

1. **分区变换**：颈部以上等比缩放（只按头宽归一，人脸绝不非等比拉伸）；颈部以下独立纵向缩放，保证底部锚定 y=363 不露背景色带；x 方向上下同 scale 同头中心，接缝连续。
2. **前景光影匹配**：以主题首帧为基准，对前景（alpha > 0.55）逐通道匹配均值 / 方差。效果：前景平均 RGB 偏差从 v3 的 9~12 降到 < 1.7。
3. **透明层重去背**：从最终 RGB 重新 `cutout()`，保证与光影调整后的画面一致。

报告关键指标（`verify_assets.py` §6 门禁）：头顶锚 y=62、底部 y=363、`body_bottoms` 全 363、人脸缩放 ∈ [0.90, 1.10]、光影增益偏差 < 0.15。

脚本依赖链（改动任何一个都要整链重跑）：`build16_stable_v4.py` → `build16_stable_v3.py`（`body_bottom`）→ `build16_stable.py`（`measure / clamp`）→ `build16.py`（`load_theme / alpha_of / composite_bg`）→ `build.py`（`cutout`）。历史脚本不是死代码，是 v4 的 import 依赖。

### 6.3 去背与透明资产

`cutout()`（`build.py`）：只用上部 35% 的左右边缘估计背景色（下部会被袖子污染）→ 水平插值建背景模型 → 色差 / 冷色判定 → 连通域 + 填洞 → 高斯软化。不重绘人物像素，因此不会形变。

`tools/fix_alpha.py`（幂等、必须最后跑）从干净 opaque sheet 重建全部透明资产，修复四类历史缺陷：alpha 平方、透明区 RGB 变黑（缩放暗边）、最外圈背景残留（竖线 / 横线）、轮廓外沿背景色污染（浅色描边）。

---

## 7. 构建与发布架构

### 7.1 bundle 组装（`tools/build.mjs`）

`xiaodai.js` = 外层 IIFE 内联三段内容 + 两个 shim：

- `window` shim：Node 下内部模块的 `typeof window` 探测指向 `globalThis`；
- `module` shim：三个模块各自 `module.exports` 到同一个 shim，互不覆盖；
- 尾部聚合导出 `Xiaodai = { version, manifest, XiaodaiAgent, XiaodaiReactionBot, Planner, createAgent, createBot }`，浏览器挂全局、CommonJS 走 `__nodeModule.exports`。

参数化：`--manifest=<path>`（供交付档用裁剪清单重建）、`--out=<dir>`、`--skip-demo`。

### 7.2 演示页组装

`src/demo/*` 模板占位符（`{{CSS_*}} / {{HTML_*}} / {{JS_*}}`）替换生成 `index.html`（单页 SPA：`#/` 首页 + `#/bot` 演示）与 `preview-reaction-bot.html`（独立页，三处改写）。首页 / 演示页 CSS 由 `scopeCss()` 自动加 `#view-home` / `#view-bot` 作用域（逐字符扫描，`:root/body/html` 替换为作用域本身，`@media` 内递归），两个视图同文档不互相污染。

### 7.3 发布流水线与 CI

`tools/release.py` 五阶段：预检（双校验全绿，失败即终止）→ 构建 → 组装三档 → 自检（边界干净 / 清单无悬空引用 / Node 冒烟）→ 写 `dist/RELEASE.json`（含各档 `xiaodai.js` sha256）。

CI（`.github/workflows/deploy-pages.yml`）：push main → 双校验 → `pack_min.py` 组装轻量档 → 发布 GitHub Pages。校验失败不部署，形成发布门禁。

---

## 8. 质量保障架构

### 8.1 双层校验

| 层 | 脚本 | 规模 | 覆盖 |
|---|---|---|---|
| 运行时逻辑 | `tests/verify.mjs`（Node） | 29 项 | bundle 导出、manifest 结构与路径、帧位模型、短语帧序（46 条 × 3 seed + 200 次随机拼接）、顿挫区间、识别样例、RNG 可复现、bot 实跑 2 秒相邻帧约束、主题切换排队回归（issue #1/#2） |
| 素材像素 | `tests/verify_assets.py`（Python） | 9 项 | 尺寸与路径、sheet 切片与单帧逐像素 diff=0、alpha 边缘洁净（2px 环 / 底部支撑）、透明区 RGB 非黑、GIF 帧数、v4 稳定化指标门禁 |

两脚本任一失败即 exit 1，是 CI 部署门禁与发布预检。测试资产的分层归类与集中管理见 [tests/README.md](../../tests/README.md)。

### 8.2 不变量 ↔ 检查者对照

| 不变量 | 检查者 |
|---|---|
| 相邻帧差 ≤ 1（含 16↔1） | 运行时校验 §4（短语展开）、§8（bot 实跑帧流） |
| 短语收尾落在关键帧 | 运行时校验 §4 |
| 帧位类型自洽 | 运行时校验 §2 |
| 顿挫倍率区间 | 运行时校验 §5（遍历全部短语 × 全部帧） |
| 主题切换排队语义 | 运行时校验 §9（issue #1/#2 回归） |
| 素材逐像素一致 | 素材校验 §2 |
| 透明边缘洁净 | 素材校验 §3 / §4 |
| v4 稳定化纪律 | 素材校验 §6 + manifest `interpolation` |

### 8.3 改动后的最小回归

| 改了什么 | 要跑什么 |
|---|---|
| `src/**` 或 `manifest.json` | `node tools/build.mjs && node tests/verify.mjs` |
| 素材（任何一步 Python） | 再加 `python3 tests/verify_assets.py` |
| 短语 / 顿挫 / 识别 | 必须跑运行时校验（§4、§5、§6 会直接失败） |

---

## 9. 已知限制与演进方向

当前限制（有意接受的边界）：

- 帧数固定 16：`XiaodaiReactionBot` 写死 `FRAME_COUNT=16`，8 帧主题只能通过 `XiaodaiAgent` 播放；
- 情绪识别是规则：复杂语义需 `persona.classifier` 接外部模型；
- 单实例单舞台：一个 bot 驱动一个 agent，多头像需要多实例（各自独立 RNG）；
- 素材是固定角色：换角色需重跑整条素材管线。

演进方向（按版本策略）：

- **32 帧实验**（major）：帧位模型重写（逻辑关键帧仍 8 个、插值帧 1→3 张）、`expandKeys` 的 halfSteps、校验脚本写死常量、素材体积翻倍的浏览器上限评估；
- **更多情绪**（minor）：开心 / 思考，走「新增主题」管线；
- **`prefers-reduced-motion` 降级**（patch~minor）：无障碍策略；
- **CDN 子集化**（minor）：只打包用到的情绪主题。

---

## 10. 术语表

| 术语 | 直白含义 |
|---|---|
| 帧位 | 一帧在 16 帧序列中的槽位角色：偶数位（0-based）关键帧 / 奇数位插值帧 |
| 关键帧（k1..k8） | 8 个原始动作帧，短语的描述单位（逻辑编号 0..7） |
| 插值帧（h1..h8） | 相邻关键帧之间的 AI 生成过渡帧，经 v4 稳定化 |
| 重插值帧（r11） | 不合格关键帧的双参考重生成替代帧（当前仅 apologizing 第 11 帧） |
| 拍（beat） | 顿挫感的归属单位；插值帧归属它正在走向的关键帧的拍 |
| 顿挫感（cadence） | 按帧语义调整时长倍率的机制：微表情压缩、确认状态拉长 |
| 安全边界切换 | 情绪切换只在关键帧边界落地的调度策略，保证不跳帧 |
| 短语（phrase） | 用关键帧编号序列描述的一段动作，如 `{ keys:[0,1,0] }` |
| ping-pong | 8 帧主题的 `1..8,7..2` 往复播放，规避 8↔1 硬循环接缝 |
| v4 稳定化 | 分区等比变换 + 前景光影匹配的中间帧几何 / 光照归一流程 |
| 交付档 | 发布流水线投影出的三种瘦身包：full / min / min-bot |
| as-built | 按实际建成的系统如实描摹（区别于前瞻性设计） |
